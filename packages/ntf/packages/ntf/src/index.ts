import { WorkerEntrypoint } from 'cloudflare:workers';
import { Env, MuniCoverage, PrefCoverage, StopRecord } from './types';
import { runScheduledDataSync } from './updater';

type NtfEnv = Env & { BASIC_USER?: string; BASIC_PASS?: string };

const toRad = (deg: number) => (deg * Math.PI) / 180;

function calcHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const enc = new TextEncoder();
  return crypto.subtle.timingSafeEqual(enc.encode(a), enc.encode(b));
}

function checkBasicAuth(request: Request, env: NtfEnv): Response | null {
  if (!env.BASIC_USER || !env.BASIC_PASS) return null;
  const auth = request.headers.get('Authorization') ?? '';
  if (auth.startsWith('Basic ')) {
    try {
      const decoded = atob(auth.slice(6).trim());
      const sep = decoded.indexOf(':');
      if (sep !== -1) {
        const user = decoded.slice(0, sep);
        const pass = decoded.slice(sep + 1);
        if (timingSafeEqualStr(user, env.BASIC_USER) && timingSafeEqualStr(pass, env.BASIC_PASS)) {
          return null;
        }
      }
    } catch {
      // Fall through to 401
    }
  }
  return new Response('Unauthorized', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="urt-ntf-debug"' },
  });
}

export class NtfService extends WorkerEntrypoint<Env> {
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
      const activeOps = sr?.active_bus_operators ?? 0;
      const catalogOps = sr?.catalog_bus_operators ?? 0;
      return {
        pref_code: code,
        active_bus_operators: activeOps,
        catalog_bus_operators: catalogOps,
        active_bus_stops: activeBus,
        active_rail_stations: st?.active_rail_stations ?? 0,
        status: activeBus > 0 || activeOps > 0 ? 'active' : catalogOps > 0 ? 'requestable' : 'rail_only',
      };
    });
  }

  async getMunicipalityCoverage(prefCode: string): Promise<MuniCoverage[]> {
    const code = prefCode.padStart(2, '0');
    const { results } = await this.env.DB.prepare(`
      SELECT
        s.muni_code,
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
      GROUP BY s.muni_code
      UNION ALL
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
    const row = await this.env.DB.prepare(`
      INSERT INTO area_requests (muni_code, pref_code, vote_count, updated_at)
      VALUES (?, ?, 1, ?)
      ON CONFLICT(muni_code) DO UPDATE SET vote_count = vote_count + 1, updated_at = excluded.updated_at
      RETURNING vote_count, auto_activate_threshold
    `).bind(muniCode, prefCode.padStart(2, '0'), now).first<{ vote_count: number; auto_activate_threshold: number }>();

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

  async getRecentActivations(limit = 20) {
    const { results } = await this.env.DB.prepare(`
      SELECT id, pref_code, muni_code, vote_count, threshold, activated_sources_json, activated_at
      FROM ntf_activation_logs ORDER BY activated_at DESC LIMIT ?
    `).bind(limit).all<{
      id: string;
      pref_code: string;
      muni_code: string;
      vote_count: number;
      threshold: number;
      activated_sources_json: string;
      activated_at: string;
    }>();
    return results.map((r) => ({ ...r, activated_sources: JSON.parse(r.activated_sources_json || '[]') }));
  }

  triggerSync() {
    return runScheduledDataSync(this.env);
  }
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduledDataSync(env));
  },

  async fetch(request: Request, env: NtfEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/debug/')) return new Response('NTF Core Worker is running.');

    const authError = checkBasicAuth(request, env);
    if (authError) return authError;

    const svc = new NtfService(ctx, env);
    const p = url.pathname;
    if (p === '/debug/coverage') return Response.json(await svc.getPrefectureCoverage());
    if (p.startsWith('/debug/coverage/')) return Response.json(await svc.getMunicipalityCoverage(p.split('/').pop() ?? '13'));
    if (p === '/debug/vote') {
      return Response.json(await svc.voteMunicipalityRequest(url.searchParams.get('pref') ?? '27', url.searchParams.get('muni') ?? '27109'));
    }
    if (p === '/debug/nearest') {
      return Response.json(await svc.findNearestStops(
        Number(url.searchParams.get('lat') ?? '35.7027'),
        Number(url.searchParams.get('lng') ?? '139.5608'),
        Number(url.searchParams.get('radius') ?? '1.5')
      ));
    }
    if (p === '/debug/sync') return Response.json(await svc.triggerSync());
    if (p === '/debug/activations') return Response.json(await svc.getRecentActivations(20));
    return new Response('Not Found', { status: 404 });
  },
};
