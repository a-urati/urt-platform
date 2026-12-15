import {
  getTodayJst,
  normalizeEntityName,
  validateVenueEventRecord,
  validateBrandPopupRecord,
  ValidatedVenueInput,
  ValidationIssue,
} from './validator';
import { extractCleanTextFromHtml, extractEventsWithWorkersAi } from './ai_extractor';

export type CardVariant = 'department_fair' | 'brand_popup' | 'outdoor_fes';

const VALID_CARD_VARIANTS = new Set<CardVariant>([
  'department_fair',
  'brand_popup',
  'outdoor_fes',
]);

function resolveCardVariant(rawRecord: unknown, validatedData?: unknown, fallback: CardVariant = 'department_fair'): CardVariant {
  const fromValidated = (validatedData as { card_variant?: unknown } | undefined)?.card_variant;
  if (typeof fromValidated === 'string' && VALID_CARD_VARIANTS.has(fromValidated as CardVariant)) {
    return fromValidated as CardVariant;
  }
  const fromRaw = (rawRecord as { card_variant?: unknown } | null | undefined)?.card_variant;
  if (typeof fromRaw === 'string' && VALID_CARD_VARIANTS.has(fromRaw as CardVariant)) {
    return fromRaw as CardVariant;
  }
  return fallback;
}

export interface QuarantinedRecord {
  index: number;
  issues: ValidationIssue[];
  raw_preview: string;
}

export interface IngestBatchResult {
  source_id: string;
  axis_type: 'venue_official' | 'brand_official';
  status: 'success' | 'partial_error' | 'failed';
  inserted_count: number;
  merged_count: number;
  quarantined_count: number;
  quarantined: QuarantinedRecord[];
}

async function computeDedupHash(title: string, startDate: string, venueId: string): Promise<string> {
  const norm = `${normalizeEntityName(title)}_${startDate}_${venueId}`;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(norm));
  return Array.from(new Uint8Array(buf))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * 会場解決（同一都道府県 × 正規化会場名で名寄せ、未登録時のみ新規作成）
 */
async function resolveOrCreateVenue(db: D1Database, v: ValidatedVenueInput): Promise<string> {
  const existing = await db
    .prepare(
      `SELECT id FROM saiji_venues
       WHERE pref_code = ? AND (normalized_name = ? OR name = ?)
       LIMIT 1`
    )
    .bind(v.pref_code, v.normalized_name, v.name)
    .first<{ id: string }>();

  if (existing?.id) {
    return existing.id;
  }

  const newId = `venue_${crypto.randomUUID().slice(0, 8)}`;
  await db
    .prepare(
      `INSERT INTO saiji_venues (
        id, name, normalized_name, pref_code, muni_code, address, lat, lng,
        venue_type, station_direct, floor_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      newId,
      v.name,
      v.normalized_name,
      v.pref_code,
      v.muni_code,
      v.address,
      v.lat,
      v.lng,
      v.venue_type,
      v.station_direct,
      v.floor_note
    )
    .run();

  return newId;
}

/**
 * ブランド解決（正規化ブランド名で名寄せ、未登録時のみ新規作成）
 */
async function resolveOrCreateBrand(
  db: D1Database,
  params: {
    brand_name: string;
    normalized_brand_name: string;
    origin_pref: string | null;
    primary_genre_id: string | null;
    summary?: string | null;
    official_url?: string | null;
    social_url?: string | null;
  }
): Promise<string> {
  const existing = await db
    .prepare(`SELECT id FROM saiji_brands WHERE normalized_name = ? LIMIT 1`)
    .bind(params.normalized_brand_name)
    .first<{ id: string }>();

  if (existing?.id) {
    if (params.summary || params.official_url || params.social_url) {
      await db
        .prepare(
          `UPDATE saiji_brands
           SET summary = COALESCE(?, summary),
               official_url = COALESCE(?, official_url),
               social_url = COALESCE(?, social_url),
               updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(params.summary ?? null, params.official_url ?? null, params.social_url ?? null, existing.id)
        .run();
    }
    return existing.id;
  }

  const newId = `brand_${crypto.randomUUID().slice(0, 8)}`;
  await db
    .prepare(
      `INSERT INTO saiji_brands (
        id, name, normalized_name, origin_pref, primary_genre_id, summary, official_url, social_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      newId,
      params.brand_name,
      params.normalized_brand_name,
      params.origin_pref,
      params.primary_genre_id,
      params.summary ?? null,
      params.official_url ?? null,
      params.social_url ?? null
    )
    .run();

  return newId;
}

/**
 * 軸A：会場・商業施設発の催事データ一括取り込み（厳格検証＋自動マージ）
 */
export async function ingestVenueEvents(
  db: D1Database,
  sourceId: string,
  records: unknown[]
): Promise<IngestBatchResult> {
  let insertedCount = 0;
  let mergedCount = 0;
  const quarantined: QuarantinedRecord[] = [];

  for (let i = 0; i < records.length; i++) {
    const validated = validateVenueEventRecord(records[i]);
    if (!validated.ok) {
      quarantined.push({
        index: i,
        issues: validated.issues,
        raw_preview: JSON.stringify(records[i]).slice(0, 240),
      });
      continue;
    }

    const rec = validated.data;
    const cardVariant = resolveCardVariant(records[i], rec, 'department_fair');

    let venueId = rec.venue_id;
    if (venueId) {
      const checkVenue = await db
        .prepare(`SELECT id FROM saiji_venues WHERE id = ?`)
        .bind(venueId)
        .first<{ id: string }>();
      if (!checkVenue) {
        quarantined.push({
          index: i,
          issues: [{ field: 'venue_id', message: `指定された venue_id(${venueId}) がマスタに存在しません` }],
          raw_preview: JSON.stringify(records[i]).slice(0, 240),
        });
        continue;
      }
    } else if (rec.venue) {
      venueId = await resolveOrCreateVenue(db, rec.venue);
    }

    if (!venueId) continue;

    const dedupHash = await computeDedupHash(rec.title, rec.start_date, venueId);

    // 既存催事の検索（external_id または dedup_hash または 同一会場×日程重複）
    let existingEvent = rec.external_id
      ? await db
          .prepare(`SELECT id, source_type FROM saiji_events WHERE source_type = ? AND external_id = ? LIMIT 1`)
          .bind(sourceId, rec.external_id)
          .first<{ id: string; source_type: string }>()
      : null;

    if (!existingEvent) {
      existingEvent = await db
        .prepare(
          `SELECT id, source_type FROM saiji_events
           WHERE dedup_hash = ?
              OR (venue_id = ? AND start_date <= ? AND end_date >= ? AND status = 'published')
           LIMIT 1`
        )
        .bind(dedupHash, venueId, rec.end_date, rec.start_date)
        .first<{ id: string; source_type: string }>();
    }

    let eventId: string;
    if (existingEvent) {
      eventId = existingEvent.id;
      const mergedSourceType =
        existingEvent.source_type === 'brand_official' ? 'both' : existingEvent.source_type;
      await db
        .prepare(
          `UPDATE saiji_events
           SET title = ?,
               category = ?,
               card_variant = ?,
               end_date = CASE WHEN ? > end_date THEN ? ELSE end_date END,
               regular_hours = COALESCE(?, regular_hours),
               last_day_closing_time = COALESCE(?, last_day_closing_time),
               has_eat_in = CASE WHEN ? = 1 THEN 1 ELSE has_eat_in END,
               summary = COALESCE(?, summary),
               official_url = COALESCE(?, official_url),
               source_type = ?,
               updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(
          rec.title,
          rec.category,
          cardVariant,
          rec.end_date,
          rec.end_date,
          rec.regular_hours,
          rec.last_day_closing_time,
          rec.has_eat_in,
          rec.summary,
          rec.official_url,
          mergedSourceType,
          eventId
        )
        .run();
      mergedCount++;
    } else {
      eventId = `evt_${crypto.randomUUID().slice(0, 8)}`;
      await db
        .prepare(
          `INSERT INTO saiji_events (
            id, title, category, card_variant, venue_id, start_date, end_date, summary, official_url,
            regular_hours, last_day_closing_time, has_eat_in, admission_type,
            source_type, external_id, dedup_hash, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
        )
        .bind(
          eventId,
          rec.title,
          rec.category,
          cardVariant,
          venueId,
          rec.start_date,
          rec.end_date,
          rec.summary,
          rec.official_url,
          rec.regular_hours,
          rec.last_day_closing_time,
          rec.has_eat_in,
          rec.admission_type,
          sourceId,
          rec.external_id,
          dedupHash
        )
        .run();
      insertedCount++;
    }

    for (const gid of rec.genre_ids) {
      await db
        .prepare(`INSERT OR IGNORE INTO saiji_event_genres (event_id, genre_id) VALUES (?, ?)`)
        .bind(eventId, gid)
        .run();
    }

    for (const ex of rec.exhibitors) {
      const brandId = await resolveOrCreateBrand(db, {
        brand_name: ex.brand_name,
        normalized_brand_name: ex.normalized_brand_name,
        origin_pref: ex.origin_pref,
        primary_genre_id: ex.primary_genre_id,
      });

      await db
        .prepare(
          `INSERT INTO saiji_event_exhibitors (
            event_id, brand_id, source_origin, serving_style, featured_menu,
            exhibit_start_date, exhibit_end_date, source_url, updated_at
          ) VALUES (?, ?, 'venue_official', ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(event_id, brand_id) DO UPDATE SET
            source_origin = CASE
              WHEN saiji_event_exhibitors.source_origin = 'brand_official' THEN 'both'
              ELSE saiji_event_exhibitors.source_origin
            END,
            featured_menu = COALESCE(excluded.featured_menu, saiji_event_exhibitors.featured_menu),
            exhibit_start_date = COALESCE(excluded.exhibit_start_date, saiji_event_exhibitors.exhibit_start_date),
            exhibit_end_date = COALESCE(excluded.exhibit_end_date, saiji_event_exhibitors.exhibit_end_date),
            updated_at = datetime('now')`
        )
        .bind(
          eventId,
          brandId,
          ex.serving_style,
          ex.featured_menu,
          ex.exhibit_start_date,
          ex.exhibit_end_date,
          ex.source_url
        )
        .run();
    }
  }

  const status =
    quarantined.length === 0 ? 'success' : insertedCount + mergedCount > 0 ? 'partial_error' : 'failed';

  await recordIngestLog(db, {
    source_id: sourceId,
    axis_type: 'venue_official',
    status,
    inserted_count: insertedCount,
    merged_count: mergedCount,
    quarantined,
  });

  return {
    source_id: sourceId,
    axis_type: 'venue_official',
    status,
    inserted_count: insertedCount,
    merged_count: mergedCount,
    quarantined_count: quarantined.length,
    quarantined,
  };
}

/**
 * 軸B：店舗・ブランド発の出店告知データ一括取り込み（既存会場催事への自動紐付け / 単独POP-UP生成）
 */
export async function ingestBrandPopups(
  db: D1Database,
  sourceId: string,
  records: unknown[]
): Promise<IngestBatchResult> {
  let insertedCount = 0;
  let mergedCount = 0;
  const quarantined: QuarantinedRecord[] = [];

  for (let i = 0; i < records.length; i++) {
    const validated = validateBrandPopupRecord(records[i]);
    if (!validated.ok) {
      quarantined.push({
        index: i,
        issues: validated.issues,
        raw_preview: JSON.stringify(records[i]).slice(0, 240),
      });
      continue;
    }

    const rec = validated.data;
    const cardVariant = resolveCardVariant(records[i], rec, 'brand_popup');

    // 1. 出店先会場の解決（同一都道府県 × 正規化会場名）
    const existingVenue = await db
      .prepare(
        `SELECT id FROM saiji_venues
         WHERE pref_code = ? AND (normalized_name = ? OR name = ?)
         LIMIT 1`
      )
      .bind(rec.pref_code, rec.normalized_venue_name, rec.venue_name)
      .first<{ id: string }>();

    let venueId = existingVenue?.id ?? null;
    if (!venueId) {
      if (rec.lat !== null && rec.lng !== null && rec.muni_code && rec.address) {
        venueId = await resolveOrCreateVenue(db, {
          name: rec.venue_name,
          normalized_name: rec.normalized_venue_name,
          pref_code: rec.pref_code,
          muni_code: rec.muni_code,
          address: rec.address,
          lat: rec.lat,
          lng: rec.lng,
          venue_type: 'other',
          station_direct: 0,
          floor_note: null,
        });
      } else {
        quarantined.push({
          index: i,
          issues: [
            {
              field: 'venue_name',
              message: `未登録会場「${rec.venue_name}」を新規登録するには muni_code・address・lat・lng が必要です`,
            },
          ],
          raw_preview: JSON.stringify(records[i]).slice(0, 240),
        });
        continue;
      }
    }

    // 2. ブランドの解決
    const brandId = await resolveOrCreateBrand(db, {
      brand_name: rec.brand_name,
      normalized_brand_name: rec.normalized_brand_name,
      origin_pref: rec.origin_pref,
      primary_genre_id: rec.primary_genre_id,
      summary: rec.brand_summary,
      official_url: rec.brand_official_url,
      social_url: rec.brand_social_url,
    });

    // 3. 同一会場 × 日程重複する既存催事があれば紐付け、なければ単独POP-UP催事を作成
    const hostEvent = await db
      .prepare(
        `SELECT id, source_type FROM saiji_events
         WHERE venue_id = ? AND status = 'published' AND start_date <= ? AND end_date >= ?
         ORDER BY start_date ASC LIMIT 1`
      )
      .bind(venueId, rec.end_date, rec.start_date)
      .first<{ id: string; source_type: string }>();

    let eventId: string;
    if (hostEvent) {
      eventId = hostEvent.id;
      const nextSourceType = hostEvent.source_type === 'venue_official' ? 'both' : hostEvent.source_type;
      await db
        .prepare(
          `UPDATE saiji_events
           SET source_type = ?,
               has_eat_in = CASE WHEN ? = 'eat_in' THEN 1 ELSE has_eat_in END,
               updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(nextSourceType, rec.serving_style, eventId)
        .run();
      mergedCount++;
    } else {
      eventId = `evt_${crypto.randomUUID().slice(0, 8)}`;
      const popupTitle = `${rec.brand_name} 期間限定POP-UP（${rec.venue_name}）`;
      const dedupHash = await computeDedupHash(popupTitle, rec.start_date, venueId);
      await db
        .prepare(
          `INSERT INTO saiji_events (
            id, title, category, card_variant, venue_id, start_date, end_date, summary, official_url,
            has_eat_in, admission_type, source_type, external_id, dedup_hash, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'free', 'brand_official', ?, ?, datetime('now'))`
        )
        .bind(
          eventId,
          popupTitle,
          rec.primary_genre_id,
          cardVariant,
          venueId,
          rec.start_date,
          rec.end_date,
          rec.featured_menu ?? `${rec.brand_name}の期間限定催事出店。`,
          rec.source_url ?? rec.brand_official_url,
          rec.serving_style === 'eat_in' ? 1 : 0,
          rec.external_id,
          dedupHash
        )
        .run();
      insertedCount++;
    }

    await db
      .prepare(`INSERT OR IGNORE INTO saiji_event_genres (event_id, genre_id) VALUES (?, ?)`)
      .bind(eventId, rec.primary_genre_id)
      .run();

    await db
      .prepare(
        `INSERT INTO saiji_event_exhibitors (
          event_id, brand_id, source_origin, serving_style, featured_menu,
          exhibit_start_date, exhibit_end_date, source_url, updated_at
        ) VALUES (?, ?, 'brand_official', ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(event_id, brand_id) DO UPDATE SET
          source_origin = CASE
            WHEN saiji_event_exhibitors.source_origin = 'venue_official' THEN 'both'
            ELSE saiji_event_exhibitors.source_origin
          END,
          serving_style = excluded.serving_style,
          featured_menu = COALESCE(excluded.featured_menu, saiji_event_exhibitors.featured_menu),
          exhibit_start_date = excluded.exhibit_start_date,
          exhibit_end_date = excluded.exhibit_end_date,
          source_url = COALESCE(excluded.source_url, saiji_event_exhibitors.source_url),
          updated_at = datetime('now')`
      )
      .bind(
        eventId,
        brandId,
        rec.serving_style,
        rec.featured_menu,
        rec.start_date,
        rec.end_date,
        rec.source_url
      )
      .run();
  }

  const status =
    quarantined.length === 0 ? 'success' : insertedCount + mergedCount > 0 ? 'partial_error' : 'failed';

  await recordIngestLog(db, {
    source_id: sourceId,
    axis_type: 'brand_official',
    status,
    inserted_count: insertedCount,
    merged_count: mergedCount,
    quarantined,
  });

  return {
    source_id: sourceId,
    axis_type: 'brand_official',
    status,
    inserted_count: insertedCount,
    merged_count: mergedCount,
    quarantined_count: quarantined.length,
    quarantined,
  };
}

async function recordIngestLog(
  db: D1Database,
  params: {
    source_id: string;
    axis_type: string;
    status: 'success' | 'partial_error' | 'failed';
    inserted_count: number;
    merged_count: number;
    quarantined: QuarantinedRecord[];
  }
) {
  const logId = `ing_${crypto.randomUUID().slice(0, 12)}`;
  await db
    .prepare(
      `INSERT INTO saiji_ingest_logs (
        id, source_id, axis_type, status, inserted_count, merged_count, quarantined_count, error_details_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      logId,
      params.source_id,
      params.axis_type,
      params.status,
      params.inserted_count,
      params.merged_count,
      params.quarantined.length,
      params.quarantined.length > 0 ? JSON.stringify(params.quarantined.slice(0, 20)) : null
    )
    .run();
}

/**
 * Cron Trigger からの定期収集・ステータス更新バッチ（JSONフィード・HTML＋Workers AI両対応）
 */
export async function runScheduledSaijiSync(
  db: D1Database,
  ai?: Ai
): Promise<{
  archived_count: number;
  synced_sources: IngestBatchResult[];
}> {
  // 1. 終了日が昨日以前の催事を自動的に archived へ更新（JST基準）
  const todayJst = getTodayJst();

  const archiveRes = await db
    .prepare(
      `UPDATE saiji_events
       SET status = 'archived', updated_at = datetime('now')
       WHERE status = 'published' AND end_date < ?`
    )
    .bind(todayJst)
    .run();

  // 2. アクティブな外部データソースを古い順に最大5件巡回
  const sources = await db
    .prepare(
      `SELECT source_id, axis_type, feed_url, default_venue_id, etag
       FROM saiji_data_sources
       WHERE status = 'active'
       ORDER BY COALESCE(last_checked_at, '1970-01-01') ASC
       LIMIT 5`
    )
    .all<{
      source_id: string;
      axis_type: 'venue_official' | 'brand_official';
      feed_url: string;
      default_venue_id: string | null;
      etag: string | null;
    }>();

  const syncedSources: IngestBatchResult[] = [];

  for (const src of sources.results ?? []) {
    try {
      const headers: Record<string, string> = {
        'User-Agent': 'URT-Saiji-Ingest/1.0',
        Accept: 'application/json, text/html;q=0.9, */*;q=0.8',
      };
      if (src.etag) headers['If-None-Match'] = src.etag;

      const res = await fetch(src.feed_url, { headers });
      if (res.status === 304) {
        await db
          .prepare(`UPDATE saiji_data_sources SET last_checked_at = datetime('now') WHERE source_id = ?`)
          .bind(src.source_id)
          .run();
        continue;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }

      const contentType = (res.headers.get('Content-Type') ?? '').toLowerCase();
      let records: unknown[] | null = null;

      if (contentType.includes('text/html') || contentType.includes('application/xhtml+xml')) {
        if (!ai) {
          throw new Error('HTMLソースの解析には env.AI バインディングが必要です');
        }
        const html = await res.text();
        const pageText = await extractCleanTextFromHtml(html);
        records = await extractEventsWithWorkersAi(ai, {
          pageText,
          sourceUrl: src.feed_url,
          defaultVenueId: src.default_venue_id,
          todayJst,
        });
      } else {
        const payload = await res.json<{ records?: unknown[] } | unknown[]>();
        records = Array.isArray(payload) ? payload : Array.isArray(payload?.records) ? payload.records : null;
      }

      if (!records) {
        throw new Error('データソースから有効な records 配列を取得できませんでした');
      }

      const batchRes =
        src.axis_type === 'venue_official'
          ? await ingestVenueEvents(db, src.source_id, records)
          : await ingestBrandPopups(db, src.source_id, records);

      syncedSources.push(batchRes);

      const newEtag = res.headers.get('ETag');
      await db
        .prepare(
          `UPDATE saiji_data_sources
           SET last_checked_at = datetime('now'),
               last_success_at = datetime('now'),
               etag = COALESCE(?, etag),
               error_count = 0,
               last_error = NULL
           WHERE source_id = ?`
        )
        .bind(newEtag, src.source_id)
        .run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await db
        .prepare(
          `UPDATE saiji_data_sources
           SET last_checked_at = datetime('now'),
               error_count = error_count + 1,
               status = CASE WHEN error_count + 1 >= 5 THEN 'error' ELSE status END,
               last_error = ?
           WHERE source_id = ?`
        )
        .bind(msg.slice(0, 300), src.source_id)
        .run();
    }
  }

  return {
    archived_count: archiveRes.meta?.changes ?? 0,
    synced_sources: syncedSources,
  };
}