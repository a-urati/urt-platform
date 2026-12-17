import { WorkerEntrypoint } from 'cloudflare:workers';
import { Env, PrefCoverage, MuniCoverage, StopRecord, NearestRailResult } from './types';
import { runScheduledDataSync } from './updater';

type NtfEnv = Env & { ADMIN_TOKEN?: string };

function isValidToken(provided: string | null, expected: string): boolean {
  if (!provided || provided.length !== expected.length) return false;
  const enc = new TextEncoder();
  return crypto.subtle.timingSafeEqual(enc.encode(provided), enc.encode(expected));
}

function checkDebugAuth(request: Request, url: URL, env: NtfEnv): Response | null {
  if (!env.ADMIN_TOKEN) return null;
  const auth = request.headers.get('Authorization');
  const token = (auth?.startsWith('Bearer ') ? auth.slice(7).trim() : null) || url.searchParams.get('token');
  if (!isValidToken(token, env.ADMIN_TOKEN)) {
    return new Response('Unauthorized', { status: 401, headers: { 'WWW-Authenticate': 'Bearer realm="ntf-debug"' } });
  }
  return null;
}

class NtfLogic {
  constructor(private env: Env) {}

  async getPrefectureCoverage(): Promise<PrefCoverage[]> {
    const [{ results: stopStats }, { results: sourceStats }] = await Promise.all([
      this.env.DB.prepare(`
        SELECT pref_code,
          SUM(CASE WHEN type = 'bus' AND is_active = 1 THEN 1 ELSE 0 END) AS active_bus_stops,
          SUM(CASE WHEN type = 'rail' AND is_active = 1 THEN 1 ELSE 0 END) AS active_rail_stations
        FROM stops GROUP BY pref_code
      `).all<{ pref_code: string; active_bus_stops: number; active_rail_stations: number }>(),
      this.env.DB.prepare(`
        SELECT pref_code,
          SUM(CASE WHEN type = 'bus' AND status = 'active' THEN 1 ELSE 0 END) AS active_bus_operators,
          SUM(CASE WHEN type = 'bus' AND status = 'catalog' THEN 1 ELSE 0 END) AS catalog_bus_operators
        FROM data_sources WHERE pref_code != '00' GROUP BY pref_code
      `).all<{ pref_code: string; active_bus_operators: number; catalog_bus_operators: number }>(),
    ]);

    const stopMap = new Map(stopStats.map((s) => [s.pref_code, s]));
    const srcMap = new Map(sourceStats.map((s) => [s.pref_code, s]));

    return Array.from({ length: 47 }, (_, i) => {
      const code = String(i + 1).padStart(2, '0');
      const st = stopMap.get(code);
      const sr = srcMap.get(code);
      const activeBus = st?.active_bus_stops ?? 0;
      const catalogBus = sr?.catalog_bus_operators ?? 0;
      const status: PrefCoverage['status'] =
        activeBus > 0 || (sr?.active_bus_operators ?? 0) > 0 ? 'active' : catalogBus > 0 ? 'requestable' : 'rail_only';
      return {
        pref_code: code,
        active_bus_operators: sr?.active_bus_operators ?? 0,
        catalog_bus_operators: catalogBus,
        active_bus_stops: activeBus,
        active_rail_stations: st?.active_rail_stations ?? 0,
        status,
      };
    });
  }

  async getMunicipalityCoverage(prefCode: string): Promise<MuniCoverage[]> {
    const code = prefCode.padStart(2, '0');
    const { results } = await this.env.DB.prepare(`
      SELECT
        COALESCE(s.muni_code, r.muni_code) AS muni_code,
        SUM(CASE WHEN s.type = 'bus' AND s.is_active = 1 THEN 1 ELSE 0 END) AS active_bus_stops,
        SUM(CASE WHEN s.type = 'rail' AND s.is_active = 1 THEN 1 ELSE 0 END) AS active_rail_stations,
        GROUP_CONCAT(DISTINCT s.line_name) AS operators_csv,
        COALESCE(r.status, 'requestable') AS area_status,
        COALESCE(r.hlutn_status, 'requestable') AS hlutn_status,
        COALESCE(r.timetable_requested, 0) AS timetable_requested,
        COALESCE(r.vote_count, 0) AS vote_count,
        COALESCE(r.auto_activate_threshold, 5) AS threshold
      FROM stops s
      LEFT JOIN area_requests r ON s.muni_code = r.muni_code
      WHERE s.pref_code = ?
      GROUP BY COALESCE(s.muni_code, r.muni_code)
      UNION
      SELECT
        r.muni_code, 0, 0, NULL,
        r.status, r.hlutn_status, r.timetable_requested, r.vote_count, r.auto_activate_threshold
      FROM area_requests r
      WHERE r.pref_code = ? AND NOT EXISTS (SELECT 1 FROM stops s WHERE s.muni_code = r.muni_code)
    `).bind(code, code).all<{
      muni_code: string;
      active_bus_stops: number;
      active_rail_stations: number;
      operators_csv: string | null;
      area_status: 'active' | 'requestable';
      hlutn_status: 'active' | 'requestable';
      timetable_requested: number;
      vote_count: number;
      threshold: number;
    }>();

    return results.map((row) => ({
      muni_code: row.muni_code,
      active_bus_stops: row.active_bus_stops,
      active_rail_stations: row.active_rail_stations,
      operators: row.operators_csv ? row.operators_csv.split(',') : [],
      status: row.active_bus_stops > 0 || row.area_status === 'active' ? 'active' : 'requestable',
      hlutn_status: row.hlutn_status,
      timetable_requested: row.timetable_requested,
      vote_count: row.vote_count,
      threshold: row.threshold,
    }));
  }

  async voteMunicipalityRequest(prefCode: string, muniCode: string): Promise<{ vote_count: number; threshold: number }> {
    const now = new Date().toISOString();
    await this.env.DB.prepare(`
      INSERT INTO area_requests (muni_code, pref_code, vote_count, updated_at)
      VALUES (?, ?, 1, ?)
      ON CONFLICT(muni_code) DO UPDATE SET vote_count = vote_count + 1, updated_at = excluded.updated_at
    `).bind(muniCode, prefCode.padStart(2, '0'), now).run();

    const row = await this.env.DB.prepare(
      `SELECT vote_count, auto_activate_threshold FROM area_requests WHERE muni_code = ?`
    ).bind(muniCode).first<{ vote_count: number; auto_activate_threshold: number }>();

    return { vote_count: row?.vote_count ?? 1, threshold: row?.auto_activate_threshold ?? 5 };
  }

  async findNearestStops(lat: number, lng: number, radiusKm = 2.0, limit = 10): Promise<(StopRecord & { distance_km: number })[]> {
    const latDelta = radiusKm / 111.0;
    const lngDelta = radiusKm / 91.0;
    const { results } = await this.env.DB.prepare(`
      SELECT stop_id, source_id, type, name, line_name, platform_code, pref_code, muni_code, lat, lng, source_type, has_timetable
      FROM stops
      WHERE is_active = 1 AND lat BETWEEN ? AND ? AND lng BETWEEN ? AND ?
    `).bind(lat - latDelta, lat + latDelta, lng - lngDelta, lng + lngDelta).all<StopRecord>();

    return results
      .map((s) => ({ ...s, distance_km: calcHaversineKm(lat, lng, s.lat, s.lng) }))
      .filter((s) => s.distance_km <= radiusKm)
      .sort((a, b) => a.distance_km - b.distance_km)
      .slice(0, limit);
  }

  async findNearestJrStations(lat: number, lng: number, radiusKm = 3.0, limit = 5): Promise<NearestRailResult[]> {
    const latDelta = radiusKm / 111.0;
    const lngDelta = radiusKm / 91.0;
    const { results } = await this.env.DB.prepare(`
      SELECT s.stop_id AS ntf_stop_id, m.trp_station_id, s.name, s.line_name, s.lat, s.lng
      FROM stops s
      LEFT JOIN trp_stop_mappings m ON s.stop_id = m.ntf_stop_id
      WHERE s.is_active = 1 AND s.type = 'rail'
        AND s.lat BETWEEN ? AND ? AND s.lng BETWEEN ? AND ?
        AND (m.trp_station_id IS NOT NULL OR s.line_name LIKE '%JR%' OR s.line_name LIKE '%東日本%')
    `).bind(lat - latDelta, lat + latDelta, lng - lngDelta, lng + lngDelta).all<Omit<NearestRailResult, 'distance_km'>>();

    return results
      .map((s) => ({ ...s, distance_km: calcHaversineKm(lat, lng, s.lat, s.lng) }))
      .filter((s) => s.distance_km <= radiusKm)
      .sort((a, b) => a.distance_km - b.distance_km)
      .slice(0, limit);
  }

  async getRecentActivations(limit = 20) {
    const { results } = await this.env.DB.prepare(`
      SELECT id, pref_code, muni_code, vote_count, threshold, activated_sources_json, activated_at
      FROM ntf_activation_logs ORDER BY activated_at DESC LIMIT ?
    `).bind(limit).all<{
      id: string; pref_code: string; muni_code: string; vote_count: number;
      threshold: number; activated_sources_json: string; activated_at: string;
    }>();
    return results.map((r) => ({ ...r, activated_sources: JSON.parse(r.activated_sources_json || '[]') }));
  }
}

export class NtfService extends WorkerEntrypoint<Env> {
  getPrefectureCoverage() { return new NtfLogic(this.env).getPrefectureCoverage(); }
  getMunicipalityCoverage(prefCode: string) { return new NtfLogic(this.env).getMunicipalityCoverage(prefCode); }
  voteMunicipalityRequest(prefCode: string, muniCode: string) { return new NtfLogic(this.env).voteMunicipalityRequest(prefCode, muniCode); }
  findNearestStops(lat: number, lng: number, radiusKm = 2.0, limit = 10) { return new NtfLogic(this.env).findNearestStops(lat, lng, radiusKm, limit); }
  findNearestJrStations(lat: number, lng: number, radiusKm = 3.0, limit = 5) { return new NtfLogic(this.env).findNearestJrStations(lat, lng, radiusKm, limit); }
  getRecentActivations(limit = 20) { return new NtfLogic(this.env).getRecentActivations(limit); }
  triggerSync() { return runScheduledDataSync(this.env); }
}

function calcHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduledDataSync(env));
  },
  async fetch(request: Request, env: NtfEnv): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/debug/')) return new Response('NTF Core Worker is running.', { status: 200 });

    const authError = checkDebugAuth(request, url, env);
    if (authError) return authError;

    const logic = new NtfLogic(env);
    if (url.pathname === '/debug/coverage') return Response.json(await logic.getPrefectureCoverage());
    if (url.pathname.startsWith('/debug/coverage/')) {
      return Response.json(await logic.getMunicipalityCoverage(url.pathname.split('/').pop() ?? '13'));
    }
    if (url.pathname === '/debug/vote') {
      return Response.json(await logic.voteMunicipalityRequest(url.searchParams.get('pref') ?? '27', url.searchParams.get('muni') ?? '27109'));
    }
    if (url.pathname === '/debug/nearest') {
      return Response.json(await logic.findNearestStops(
        Number(url.searchParams.get('lat') ?? '35.7027'),
        Number(url.searchParams.get('lng') ?? '139.5608'),
        Number(url.searchParams.get('radius') ?? '1.5')
      ));
    }
    if (url.pathname === '/debug/sync') return Response.json(await runScheduledDataSync(env));
    if (url.pathname === '/debug/activations') return Response.json(await logic.getRecentActivations(20));
    return new Response('Not Found', { status: 404 });
  },
};
