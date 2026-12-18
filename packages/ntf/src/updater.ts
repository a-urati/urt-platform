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

async function computeRowHash(s: StopRecord): Promise<string> {
  const raw = `${s.name}|${s.line_name}|${s.operator_name ?? ''}|${s.platform_code ?? ''}|${s.pref_code}|${s.muni_code}|${s.lat.toFixed(5)}|${s.lng.toFixed(5)}`;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

export async function runScheduledDataSync(env: Env): Promise<SyncRunResult> {
  const now = new Date().toISOString();
  const promotedAreas = await promoteRequestedSources(env, now);
  const newlyActivatedIds = new Set(promotedAreas.flatMap((a) => a.activated_sources));

  type SrcRow = { source_id: string; type: 'rail' | 'bus'; data_url: string; etag: string | null; last_modified: string | null };
  const { results: regularSources } = await env.DB.prepare(
    `SELECT * FROM data_sources WHERE status = 'active' ORDER BY COALESCE(last_checked_at, '1970-01-01') ASC LIMIT 3`
  ).all<SrcRow>();

  const sourceMap = new Map(regularSources.map((s) => [s.source_id, s]));
  if (newlyActivatedIds.size > 0) {
    const ph = Array.from(newlyActivatedIds).map(() => '?').join(',');
    const { results: prioritySources } = await env.DB.prepare(
      `SELECT * FROM data_sources WHERE source_id IN (${ph})`
    ).bind(...Array.from(newlyActivatedIds)).all<SrcRow>();
    for (const ps of prioritySources) sourceMap.set(ps.source_id, ps);
  }

  const checkedSources: string[] = [];
  const updatedSources: string[] = [];

  for (const src of sourceMap.values()) {
    checkedSources.push(src.source_id);
    try {
      const headRes = await fetch(src.data_url, { method: 'HEAD' });
      if (!headRes.ok) {
        await markChecked(env, src.source_id, now);
        continue;
      }
      const newEtag = headRes.headers.get('etag');
      const newLastMod = headRes.headers.get('last-modified');
      if ((newEtag && newEtag === src.etag) || (!newEtag && newLastMod && newLastMod === src.last_modified)) {
        await markChecked(env, src.source_id, now);
        continue;
      }

      const incomingStops = await fetchAndParseStops(src.source_id, src.type, src.data_url);
      await syncStopsWithDiff(env, src.source_id, incomingStops, now);

      await env.DB.prepare(
        `UPDATE data_sources SET etag = ?, last_modified = ?, last_checked_at = ?, last_updated_at = ? WHERE source_id = ?`
      ).bind(newEtag, newLastMod, now, now, src.source_id).run();
      updatedSources.push(src.source_id);
    } catch (err) {
      console.error(`Error syncing ${src.source_id}:`, err);
      await markChecked(env, src.source_id, now);
    }
  }

  return { executed_at: now, promoted_areas: promotedAreas, checked_sources: checkedSources, updated_sources: updatedSources };
}

const markChecked = (env: Env, sourceId: string, now: string) =>
  env.DB.prepare(`UPDATE data_sources SET last_checked_at = ? WHERE source_id = ?`).bind(now, sourceId).run();

async function promoteRequestedSources(env: Env, now: string): Promise<ActivationRecord[]> {
  const { results: eligible } = await env.DB.prepare(`
    SELECT muni_code, pref_code, vote_count, auto_activate_threshold
    FROM area_requests WHERE vote_count >= auto_activate_threshold AND activated_at IS NULL ORDER BY updated_at ASC
  `).all<{ muni_code: string; pref_code: string; vote_count: number; auto_activate_threshold: number }>();

  if (eligible.length === 0) return [];
  const records: ActivationRecord[] = [];
  const stmts: D1PreparedStatement[] = [];

  for (const area of eligible) {
    const { results: catalogs } = await env.DB.prepare(
      `SELECT source_id FROM data_sources WHERE pref_code = ? AND status = 'catalog'`
    ).bind(area.pref_code).all<{ source_id: string }>();

    const sourceIds = catalogs.map((s) => s.source_id);
    if (sourceIds.length > 0) {
      stmts.push(env.DB.prepare(`UPDATE data_sources SET status = 'active' WHERE pref_code = ? AND status = 'catalog'`).bind(area.pref_code));
    }
    stmts.push(
      env.DB.prepare(`UPDATE area_requests SET status = 'active', timetable_requested = 1, activated_at = ?, updated_at = ? WHERE muni_code = ?`)
        .bind(now, now, area.muni_code)
    );

    const logId = `act_${crypto.randomUUID().slice(0, 8)}`;
    stmts.push(
      env.DB.prepare(`INSERT INTO ntf_activation_logs (id, pref_code, muni_code, vote_count, threshold, activated_sources_json, activated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(logId, area.pref_code, area.muni_code, area.vote_count, area.auto_activate_threshold, JSON.stringify(sourceIds), now)
    );
    records.push({ id: logId, pref_code: area.pref_code, muni_code: area.muni_code, vote_count: area.vote_count, threshold: area.auto_activate_threshold, activated_sources: sourceIds, activated_at: now });
  }

  if (stmts.length > 0) await env.DB.batch(stmts);
  return records;
}

async function syncStopsWithDiff(env: Env, sourceId: string, incoming: StopRecord[], now: string) {
  const { results: existing } = await env.DB.prepare(
    `SELECT stop_id, row_hash FROM stops WHERE source_id = ? AND is_active = 1`
  ).bind(sourceId).all<{ stop_id: string; row_hash: string }>();

  const existingMap = new Map(existing.map((r) => [r.stop_id, r.row_hash]));
  const incomingIds = new Set<string>();
  const stmts: D1PreparedStatement[] = [];

  for (const item of incoming) {
    incomingIds.add(item.stop_id);
    const newHash = await computeRowHash(item);
    if (existingMap.get(item.stop_id) !== newHash) {
      stmts.push(
        env.DB.prepare(`
          INSERT INTO stops (stop_id, source_id, type, name, line_name, operator_name, platform_code, pref_code, muni_code, lat, lng, row_hash, source_type, has_timetable, is_active, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
          ON CONFLICT(stop_id) DO UPDATE SET
            name = excluded.name, line_name = excluded.line_name, operator_name = excluded.operator_name,
            platform_code = excluded.platform_code, pref_code = excluded.pref_code, muni_code = excluded.muni_code,
            lat = excluded.lat, lng = excluded.lng, row_hash = excluded.row_hash, source_type = excluded.source_type,
            has_timetable = MAX(stops.has_timetable, excluded.has_timetable),
            is_active = 1, updated_at = excluded.updated_at
        `).bind(
          item.stop_id, item.source_id, item.type, item.name, item.line_name, item.operator_name ?? '',
          item.platform_code ?? '', item.pref_code, item.muni_code, item.lat, item.lng, newHash,
          item.source_type ?? 'gtfs', item.has_timetable ?? 0, now
        )
      );
    }
  }

  for (const [oldId] of existingMap) {
    if (!incomingIds.has(oldId)) {
      stmts.push(env.DB.prepare(`UPDATE stops SET is_active = 0, updated_at = ? WHERE stop_id = ?`).bind(now, oldId));
    }
  }

  for (let i = 0; i < stmts.length; i += 500) {
    await env.DB.batch(stmts.slice(i, i + 500));
  }
}

async function fetchAndParseStops(sourceId: string, type: 'rail' | 'bus', url: string): Promise<StopRecord[]> {
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as any[];
  return data.map((r) => ({
    stop_id: r.stop_id ?? `${sourceId}_${r.id}`,
    source_id: sourceId,
    type,
    name: r.name,
    line_name: r.line_name ?? '',
    operator_name: r.operator_name ?? '',
    platform_code: r.platform_code ?? '',
    pref_code: r.pref_code,
    muni_code: r.muni_code,
    lat: Number(r.lat),
    lng: Number(r.lng),
    source_type: r.source_type ?? (type === 'bus' ? 'gtfs' : 'p11'),
    has_timetable: r.has_timetable ? 1 : 0,
  }));
}
