import { AiBinding, extractSaijiFromHtml } from './ai_extractor';
import { RawSaijiCandidate, validateSaijiCandidate } from './validator';

export interface IngestSummary {
  source_id: string;
  axis_type: 'venue_official' | 'brand_official';
  status: 'success' | 'partial_error' | 'failed';
  inserted: number;
  merged: number;
  quarantined: number;
  errors: string[];
}

export const normalizeEntityName = (name: string): string =>
  name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s　・･\-‐‑‒–—―()（）「」『』【】\[\]店本店支店]+/g, '')
    .trim();

export async function computeDedupHash(venueNorm: string, startDate: string, endDate: string, titleNorm: string): Promise<string> {
  const raw = `${venueNorm}|${startDate}|${endDate}|${titleNorm.slice(0, 12)}`;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 20);
}

async function resolveOrCreateVenue(db: D1Database, item: RawSaijiCandidate, defaultVenueId?: string | null): Promise<string> {
  if (defaultVenueId) return defaultVenueId;
  if (item.venue_id) {
    const byId = await db.prepare(`SELECT id FROM saiji_venues WHERE id = ?`).bind(item.venue_id).first<{ id: string }>();
    if (byId) return byId.id;
  }

  const venueName = (item.venue_name ?? '特設会場').trim();
  const norm = normalizeEntityName(venueName);
  const existing = await db.prepare(
    `SELECT id FROM saiji_venues WHERE normalized_name = ? OR normalized_name LIKE ? LIMIT 1`
  ).bind(norm, `%${norm}%`).first<{ id: string }>();
  if (existing) return existing.id;

  const newId = `venue_${crypto.randomUUID().slice(0, 10)}`;
  await db.prepare(`
    INSERT INTO saiji_venues (id, name, normalized_name, pref_code, muni_code, address, lat, lng, venue_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'commercial_facility')
  `).bind(newId, venueName, norm, item.pref_code ?? '13', item.muni_code ?? '13101', item.address ?? '', item.lat ?? 35.6812, item.lng ?? 139.7671).run();
  return newId;
}

async function resolveOrCreateBrand(db: D1Database, brandName: string, originPref?: string, genreId?: string): Promise<string> {
  const norm = normalizeEntityName(brandName);
  const existing = await db.prepare(`SELECT id FROM saiji_brands WHERE normalized_name = ?`).bind(norm).first<{ id: string }>();
  if (existing) return existing.id;

  const newId = `brand_${crypto.randomUUID().slice(0, 10)}`;
  await db.prepare(`
    INSERT INTO saiji_brands (id, name, normalized_name, origin_pref, primary_genre_id)
    VALUES (?, ?, ?, ?, ?)
  `).bind(newId, brandName.trim(), norm, originPref ?? null, genreId ?? null).run();
  return newId;
}

export async function ingestSaijiCandidates(
  db: D1Database,
  sourceId: string,
  axisType: 'venue_official' | 'brand_official',
  candidates: RawSaijiCandidate[],
  defaults: { venueId?: string | null; brandId?: string | null } = {}
): Promise<IngestSummary> {
  let inserted = 0;
  let merged = 0;
  let quarantined = 0;
  const errors: string[] = [];
  const now = new Date().toISOString();

  for (let idx = 0; idx < candidates.length; idx++) {
    const check = validateSaijiCandidate(candidates[idx], axisType);
    if (!check.valid || !check.sanitized) {
      quarantined++;
      errors.push(`[item#${idx}] ${check.errors.join('; ')}`);
      continue;
    }

    const item = check.sanitized;
    const venueId = await resolveOrCreateVenue(db, item, defaults.venueId);
    const venueRow = await db.prepare(`SELECT normalized_name, name FROM saiji_venues WHERE id = ?`)
      .bind(venueId).first<{ normalized_name: string | null; name: string }>();
    const venueNorm = venueRow?.normalized_name || normalizeEntityName(venueRow?.name ?? item.venue_name ?? '');
    const dedupHash = await computeDedupHash(venueNorm, item.start_date, item.end_date, normalizeEntityName(item.title));

    let existingEvent = item.external_id
      ? await db.prepare(`SELECT id, source_type, summary, regular_hours, last_day_closing_time FROM saiji_events WHERE source_type = ? AND external_id = ?`)
          .bind(axisType, item.external_id).first<any>()
      : null;

    if (!existingEvent) {
      existingEvent = await db.prepare(
        `SELECT id, source_type, summary, regular_hours, last_day_closing_time FROM saiji_events WHERE dedup_hash = ? LIMIT 1`
      ).bind(dedupHash).first<any>();
    }

    let eventId: string;
    if (existingEvent) {
      eventId = existingEvent.id;
      const nextSource = existingEvent.source_type !== axisType && existingEvent.source_type !== 'manual' ? 'both' : existingEvent.source_type;
      await db.prepare(`
        UPDATE saiji_events
        SET source_type = ?,
            summary = COALESCE(NULLIF(?, ''), summary),
            regular_hours = COALESCE(NULLIF(?, ''), regular_hours),
            last_day_closing_time = COALESCE(NULLIF(?, ''), last_day_closing_time),
            has_eat_in = MAX(has_eat_in, ?),
            updated_at = ?
        WHERE id = ?
      `).bind(nextSource, item.summary ?? '', item.regular_hours ?? '', item.last_day_closing_time ?? '', item.has_eat_in ? 1 : 0, now, eventId).run();
      merged++;
    } else {
      eventId = `evt_${crypto.randomUUID().slice(0, 12)}`;
      await db.prepare(`
        INSERT INTO saiji_events (
          id, title, category, venue_id, start_date, end_date, summary, official_url,
          regular_hours, last_day_closing_time, has_eat_in, admission_type, source_type, external_id, dedup_hash, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        eventId, item.title, item.category, venueId, item.start_date, item.end_date,
        item.summary ?? '', item.official_url ?? '', item.regular_hours ?? '', item.last_day_closing_time ?? '',
        item.has_eat_in ? 1 : 0, item.admission_type ?? 'free', axisType, item.external_id ?? null, dedupHash, now
      ).run();
      inserted++;
    }

    for (const gId of new Set([item.category, ...(item.genres ?? [])])) {
      await db.prepare(`INSERT OR IGNORE INTO saiji_event_genres (event_id, genre_id) VALUES (?, ?)`).bind(eventId, gId).run();
    }

    const exhibitors = [...(item.exhibitors ?? [])];
    if (!exhibitors.length && defaults.brandId) {
      const bRow = await db.prepare(`SELECT name FROM saiji_brands WHERE id = ?`).bind(defaults.brandId).first<{ name: string }>();
      if (bRow) exhibitors.push({ brand_name: bRow.name, brand_id: defaults.brandId });
    }

    for (const ex of exhibitors) {
      const brandId = ex.brand_id ?? (await resolveOrCreateBrand(db, ex.brand_name, ex.origin_pref, item.category));
      await db.prepare(`
        INSERT INTO saiji_event_exhibitors (
          event_id, brand_id, source_origin, serving_style, featured_menu, exhibit_start_date, exhibit_end_date, source_url, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(event_id, brand_id) DO UPDATE SET
          source_origin = CASE WHEN saiji_event_exhibitors.source_origin != excluded.source_origin THEN 'both' ELSE saiji_event_exhibitors.source_origin END,
          featured_menu = COALESCE(NULLIF(excluded.featured_menu, ''), saiji_event_exhibitors.featured_menu),
          exhibit_start_date = COALESCE(excluded.exhibit_start_date, saiji_event_exhibitors.exhibit_start_date),
          exhibit_end_date = COALESCE(excluded.exhibit_end_date, saiji_event_exhibitors.exhibit_end_date),
          source_url = COALESCE(NULLIF(excluded.source_url, ''), saiji_event_exhibitors.source_url),
          updated_at = excluded.updated_at
      `).bind(
        eventId, brandId, axisType, ex.serving_style ?? 'takeout', ex.featured_menu ?? '',
        ex.exhibit_start_date ?? item.start_date, ex.exhibit_end_date ?? item.end_date, ex.source_url ?? item.official_url ?? '', now
      ).run();
    }
  }

  const status: IngestSummary['status'] =
    quarantined > 0 && inserted + merged === 0 ? 'failed' : quarantined > 0 ? 'partial_error' : 'success';

  await db.prepare(`
    INSERT INTO saiji_ingest_logs (id, source_id, axis_type, status, inserted_count, merged_count, quarantined_count, error_details_json, executed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(`ing_${crypto.randomUUID().slice(0, 10)}`, sourceId, axisType, status, inserted, merged, quarantined, errors.length ? JSON.stringify(errors) : null, now).run();

  return { source_id: sourceId, axis_type: axisType, status, inserted, merged, quarantined, errors };
}

export async function runScheduledSaijiSync(db: D1Database, ai?: AiBinding): Promise<IngestSummary[]> {
  const { results: sources } = await db.prepare(
    `SELECT source_id, axis_type, name, feed_url, default_venue_id, default_brand_id, etag FROM saiji_data_sources WHERE status = 'active' ORDER BY COALESCE(last_checked_at, '1970-01-01') ASC LIMIT 4`
  ).all<{
    source_id: string;
    axis_type: 'venue_official' | 'brand_official';
    name: string;
    feed_url: string;
    default_venue_id: string | null;
    default_brand_id: string | null;
    etag: string | null;
  }>();

  const summaries: IngestSummary[] = [];
  const now = new Date().toISOString();

  for (const src of sources) {
    try {
      const headers: Record<string, string> = { 'User-Agent': 'SaijiFoodDiscoveryBot/1.0' };
      if (src.etag) headers['If-None-Match'] = src.etag;
      const res = await fetch(src.feed_url, { headers });

      if (res.status === 304) {
        await db.prepare(`UPDATE saiji_data_sources SET last_checked_at = ? WHERE source_id = ?`).bind(now, src.source_id).run();
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const contentType = res.headers.get('content-type') ?? '';
      const rawBody = await res.text();
      let items: RawSaijiCandidate[] = [];

      if (contentType.includes('application/json') || rawBody.trim().startsWith('{') || rawBody.trim().startsWith('[')) {
        const payload = JSON.parse(rawBody);
        items = Array.isArray(payload) ? payload : payload.events ?? [];
      } else {
        if (!ai) throw new Error('HTML source requires Workers AI binding (env.AI)');
        const vRow = src.default_venue_id
          ? await db.prepare(`SELECT name, pref_code FROM saiji_venues WHERE id = ?`).bind(src.default_venue_id).first<{ name: string; pref_code: string }>()
          : null;
        const bRow = src.default_brand_id
          ? await db.prepare(`SELECT name FROM saiji_brands WHERE id = ?`).bind(src.default_brand_id).first<{ name: string }>()
          : null;
        items = await extractSaijiFromHtml(ai, rawBody, src.feed_url, {
          venueName: vRow?.name ?? (src.axis_type === 'venue_official' ? src.name : undefined),
          prefCode: vRow?.pref_code,
          brandName: bRow?.name ?? (src.axis_type === 'brand_official' ? src.name : undefined),
        });
      }

      const summary = await ingestSaijiCandidates(db, src.source_id, src.axis_type, items, {
        venueId: src.default_venue_id,
        brandId: src.default_brand_id,
      });
      summaries.push(summary);

      await db.prepare(
        `UPDATE saiji_data_sources SET etag = ?, last_checked_at = ?, last_success_at = ?, error_count = 0, last_error = NULL WHERE source_id = ?`
      ).bind(res.headers.get('etag'), now, now, src.source_id).run();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await db.prepare(
        `UPDATE saiji_data_sources SET last_checked_at = ?, error_count = error_count + 1, last_error = ? WHERE source_id = ?`
      ).bind(now, msg, src.source_id).run();
      summaries.push({ source_id: src.source_id, axis_type: src.axis_type, status: 'failed', inserted: 0, merged: 0, quarantined: 0, errors: [msg] });
    }
  }
  return summaries;
}
