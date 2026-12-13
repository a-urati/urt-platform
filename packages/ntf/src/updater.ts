import { Env, StopRecord } from './types';

export interface ActivationRecord {
  id: string;
  pref_code: string;
  muni_code: string;
  vote_count: number;
  threshold: number;
  activated_sources: string[];
  activated_at: string;
}

export interface SyncRunResult {
  executed_at: string;
  promoted_areas: ActivationRecord[];
  checked_sources: string[];
  updated_sources: string[];
}

// 文字列からSHA-256ハッシュの先頭16文字を生成（Workers標準のWeb Crypto APIを使用）
async function computeRowHash(stop: StopRecord): Promise<string> {
  const raw = `${stop.name}|${stop.line_name}|${stop.pref_code}|${stop.muni_code}|${stop.lat.toFixed(5)}|${stop.lng.toFixed(5)}`;
  const msgUint8 = new TextEncoder().encode(raw);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

/**
 * 深夜Cronおよび手動トリガーで実行される自動有効化＆ローテーション更新処理
 */
export async function runScheduledDataSync(env: Env): Promise<SyncRunResult> {
  const now = new Date().toISOString();

  // 1. 投票数が閾値に達した市区町村を検知し、該当都道府県のカタログソースを 'active' に昇格＋履歴記録
  const promotedAreas = await promoteRequestedSources(env, now);
  const newlyActivatedSourceIds = new Set<string>(
    promotedAreas.flatMap((a) => a.activated_sources)
  );

  // 2. active なデータソースを取得（新規昇格ソースを最優先し、それ以外は最も長くチェックしていない最大3件）
  const { results: regularSources } = await env.DB.prepare(`
    SELECT * FROM data_sources
    WHERE status = 'active'
    ORDER BY COALESCE(last_checked_at, '1970-01-01') ASC
    LIMIT 3
  `).all<{
    source_id: string;
    type: 'rail' | 'bus';
    data_url: string;
    etag: string | null;
    last_modified: string | null;
  }>();

  const sourceMap = new Map(regularSources.map((s) => [s.source_id, s]));

  // 新規昇格したソースが LIMIT 3 の枠外にあれば優先的に追加
  if (newlyActivatedSourceIds.size > 0) {
    const placeholders = Array.from(newlyActivatedSourceIds).map(() => '?').join(',');
    const { results: prioritySources } = await env.DB.prepare(`
      SELECT * FROM data_sources WHERE source_id IN (${placeholders})
    `).bind(...Array.from(newlyActivatedSourceIds)).all<{
      source_id: string;
      type: 'rail' | 'bus';
      data_url: string;
      etag: string | null;
      last_modified: string | null;
    }>();
    for (const ps of prioritySources) {
      sourceMap.set(ps.source_id, ps);
    }
  }

  const checkedSources: string[] = [];
  const updatedSources: string[] = [];

  for (const src of sourceMap.values()) {
    checkedSources.push(src.source_id);
    try {
      // 第1段階：HTTP HEAD でメタデータのみ確認（本体はダウンロードしない）
      const headRes = await fetch(src.data_url, { method: 'HEAD' });
      if (!headRes.ok) {
        console.warn(`HEAD failed for ${src.source_id}: ${headRes.status}`);
        await markChecked(env, src.source_id, now);
        continue;
      }

      const newEtag = headRes.headers.get('etag');
      const newLastMod = headRes.headers.get('last-modified');

      // ETag と Last-Modified が前回と同じなら「改版なし」として即スキップ
      if (
        (newEtag && newEtag === src.etag) ||
        (!newEtag && newLastMod && newLastMod === src.last_modified)
      ) {
        console.log(`[Skip] No updates for ${src.source_id}`);
        await markChecked(env, src.source_id, now);
        continue;
      }

      // 第2段階：改版検知時のみ本体を取得してパース
      console.log(`[Update Detected] Fetching ${src.source_id}...`);
      const incomingStops = await fetchAndParseStops(src.source_id, src.type, src.data_url);

      // 第3段階：レコード単位のハッシュ比較で差分のみ D1 へ書き込み
      await syncStopsWithDiff(env, src.source_id, incomingStops, now);

      // 管理台帳の ETag / Last-Modified を更新
      await env.DB.prepare(`
        UPDATE data_sources
        SET etag = ?, last_modified = ?, last_checked_at = ?, last_updated_at = ?
        WHERE source_id = ?
      `).bind(newEtag, newLastMod, now, now, src.source_id).run();

      updatedSources.push(src.source_id);
    } catch (err) {
      console.error(`Error syncing ${src.source_id}:`, err);
      await markChecked(env, src.source_id, now);
    }
  }

  return {
    executed_at: now,
    promoted_areas: promotedAreas,
    checked_sources: checkedSources,
    updated_sources: updatedSources,
  };
}

async function markChecked(env: Env, sourceId: string, now: string) {
  await env.DB.prepare(`UPDATE data_sources SET last_checked_at = ? WHERE source_id = ?`)
    .bind(now, sourceId)
    .run();
}

/**
 * 投票数が閾値を超えた地域のバスデータを自動で有効化し、監査ログへ記録する
 */
async function promoteRequestedSources(env: Env, now: string): Promise<ActivationRecord[]> {
  // 閾値到達済み かつ まだ有効化日時が記録されていないリクエストを取得
  const { results: eligibleAreas } = await env.DB.prepare(`
    SELECT muni_code, pref_code, vote_count, auto_activate_threshold
    FROM area_requests
    WHERE vote_count >= auto_activate_threshold
      AND activated_at IS NULL
    ORDER BY updated_at ASC
  `).all<{
    muni_code: string;
    pref_code: string;
    vote_count: number;
    auto_activate_threshold: number;
  }>();

  if (eligibleAreas.length === 0) {
    return [];
  }

  const records: ActivationRecord[] = [];
  const statements: D1PreparedStatement[] = [];

  for (const area of eligibleAreas) {
    // 該当都道府県に紐づく 'catalog' 状態のバスソースを検索
    const { results: catalogSources } = await env.DB.prepare(`
      SELECT source_id FROM data_sources
      WHERE pref_code = ? AND status = 'catalog'
    `).bind(area.pref_code).all<{ source_id: string }>();

    const sourceIds = catalogSources.map((s) => s.source_id);

    if (sourceIds.length > 0) {
      statements.push(
        env.DB.prepare(`
          UPDATE data_sources
          SET status = 'active'
          WHERE pref_code = ? AND status = 'catalog'
        `).bind(area.pref_code)
      );
    }

    // リクエスト側に有効化日時をスタンプ（二重処理防止）
    statements.push(
      env.DB.prepare(`
        UPDATE area_requests
        SET activated_at = ?, updated_at = ?
        WHERE muni_code = ?
      `).bind(now, now, area.muni_code)
    );

    const logId = `act_${crypto.randomUUID().slice(0, 8)}`;
    statements.push(
      env.DB.prepare(`
        INSERT INTO ntf_activation_logs (id, pref_code, muni_code, vote_count, threshold, activated_sources_json, activated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).bind(
        logId,
        area.pref_code,
        area.muni_code,
        area.vote_count,
        area.auto_activate_threshold,
        JSON.stringify(sourceIds),
        now
      )
    );

    records.push({
      id: logId,
      pref_code: area.pref_code,
      muni_code: area.muni_code,
      vote_count: area.vote_count,
      threshold: area.auto_activate_threshold,
      activated_sources: sourceIds,
      activated_at: now,
    });
  }

  if (statements.length > 0) {
    await env.DB.batch(statements);
    console.log(`[Auto-Activated] ${records.length} area(s) promoted.`);
  }

  return records;
}

// 差分比較とD1バッチ更新
async function syncStopsWithDiff(
  env: Env,
  sourceId: string,
  incoming: StopRecord[],
  now: string
) {
  const { results: existingRows } = await env.DB.prepare(
    `SELECT stop_id, row_hash FROM stops WHERE source_id = ? AND is_active = 1`
  ).bind(sourceId).all<{ stop_id: string; row_hash: string }>();

  const existingMap = new Map(existingRows.map((r) => [r.stop_id, r.row_hash]));
  const incomingIds = new Set<string>();
  const statements: D1PreparedStatement[] = [];

  for (const item of incoming) {
    incomingIds.add(item.stop_id);
    const newHash = await computeRowHash(item);
    const oldHash = existingMap.get(item.stop_id);

    if (oldHash !== newHash) {
      statements.push(
        env.DB.prepare(`
          INSERT INTO stops (stop_id, source_id, type, name, line_name, pref_code, muni_code, lat, lng, row_hash, is_active, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
          ON CONFLICT(stop_id) DO UPDATE SET
            name = excluded.name,
            line_name = excluded.line_name,
            pref_code = excluded.pref_code,
            muni_code = excluded.muni_code,
            lat = excluded.lat,
            lng = excluded.lng,
            row_hash = excluded.row_hash,
            is_active = 1,
            updated_at = excluded.updated_at
        `).bind(
          item.stop_id, item.source_id, item.type, item.name, item.line_name,
          item.pref_code, item.muni_code, item.lat, item.lng, newHash, now
        )
      );
    }
  }

  for (const [oldId] of existingMap) {
    if (!incomingIds.has(oldId)) {
      statements.push(
        env.DB.prepare(`UPDATE stops SET is_active = 0, updated_at = ? WHERE stop_id = ?`)
          .bind(now, oldId)
      );
    }
  }

  if (statements.length > 0) {
    for (let i = 0; i < statements.length; i += 500) {
      await env.DB.batch(statements.slice(i, i + 500));
    }
    console.log(`[Diff Applied] ${statements.length} rows updated for ${sourceId}`);
  }
}

// パーサーのプレースホルダ（GTFS stops.txt または事前変換JSONの読み込み）
async function fetchAndParseStops(
  sourceId: string,
  type: 'rail' | 'bus',
  url: string
): Promise<StopRecord[]> {
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as any[];
  return data.map((row) => ({
    stop_id: `${sourceId}_${row.id}`,
    source_id: sourceId,
    type,
    name: row.name,
    line_name: row.line_name ?? '',
    pref_code: row.pref_code,
    muni_code: row.muni_code,
    lat: Number(row.lat),
    lng: Number(row.lng),
  }));
}
