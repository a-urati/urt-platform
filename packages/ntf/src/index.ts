import { WorkerEntrypoint } from 'cloudflare:workers';
import { Env, PrefCoverage, MuniCoverage, StopRecord } from './types';
import { runScheduledDataSync } from './updater';

type NtfEnv = Env & {
  ADMIN_TOKEN?: string;
};

/**
 * タイミング攻撃を防ぐ定数時間での文字列比較
 */
function isValidToken(provided: string | null, expected: string): boolean {
  if (!provided || provided.length !== expected.length) {
    return false;
  }
  const encoder = new TextEncoder();
  return crypto.subtle.timingSafeEqual(
    encoder.encode(provided),
    encoder.encode(expected)
  );
}

/**
 * /debug/* エンドポイント用の認証チェック
 */
function checkDebugAuth(request: Request, url: URL, env: NtfEnv): Response | null {
  if (!env.ADMIN_TOKEN) {
    return null;
  }

  const authHeader = request.headers.get('Authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const providedToken = bearerToken || url.searchParams.get('token');

  if (!isValidToken(providedToken, env.ADMIN_TOKEN)) {
    return new Response('Unauthorized', {
      status: 401,
      headers: { 'WWW-Authenticate': 'Bearer realm="ntf-debug"' },
    });
  }

  return null;
}

// 1. 実際のDB検索・集計ロジックを持つ通常クラス
class NtfLogic {
  constructor(private env: Env) {}

  async getPrefectureCoverage(): Promise<PrefCoverage[]> {
    const { results: stopStats } = await this.env.DB.prepare(`
      SELECT 
        pref_code,
        SUM(CASE WHEN type = 'bus' AND is_active = 1 THEN 1 ELSE 0 END) AS active_bus_stops,
        SUM(CASE WHEN type = 'rail' AND is_active = 1 THEN 1 ELSE 0 END) AS active_rail_stations
      FROM stops
      GROUP BY pref_code
    `).all<{ pref_code: string; active_bus_stops: number; active_rail_stations: number }>();

    const { results: sourceStats } = await this.env.DB.prepare(`
      SELECT 
        pref_code,
        SUM(CASE WHEN type = 'bus' AND status = 'active' THEN 1 ELSE 0 END) AS active_bus_operators,
        SUM(CASE WHEN type = 'bus' AND status = 'catalog' THEN 1 ELSE 0 END) AS catalog_bus_operators
      FROM data_sources
      WHERE pref_code != '00'
      GROUP BY pref_code
    `).all<{ pref_code: string; active_bus_operators: number; catalog_bus_operators: number }>();

    const stopMap = new Map(stopStats.map((s) => [s.pref_code, s]));
    const srcMap = new Map(sourceStats.map((s) => [s.pref_code, s]));

    const coverageList: PrefCoverage[] = [];
    for (let i = 1; i <= 47; i++) {
      const code = String(i).padStart(2, '0');
      const st = stopMap.get(code);
      const sr = srcMap.get(code);

      const activeBus = st?.active_bus_stops ?? 0;
      const activeRail = st?.active_rail_stations ?? 0;
      const catalogBus = sr?.catalog_bus_operators ?? 0;

      let status: PrefCoverage['status'] = 'rail_only';
      if (activeBus > 0 || (sr?.active_bus_operators ?? 0) > 0) status = 'active';
      else if (catalogBus > 0) status = 'requestable';

      coverageList.push({
        pref_code: code,
        active_bus_operators: sr?.active_bus_operators ?? 0,
        catalog_bus_operators: catalogBus,
        active_bus_stops: activeBus,
        active_rail_stations: activeRail,
        status,
      });
    }
    return coverageList;
  }

  async getMunicipalityCoverage(prefCode: string): Promise<MuniCoverage[]> {
    const code = prefCode.padStart(2, '0');

    const { results } = await this.env.DB.prepare(`
      SELECT 
        s.muni_code,
        SUM(CASE WHEN s.type = 'bus' AND s.is_active = 1 THEN 1 ELSE 0 END) AS active_bus_stops,
        SUM(CASE WHEN s.type = 'rail' AND s.is_active = 1 THEN 1 ELSE 0 END) AS active_rail_stations,
        GROUP_CONCAT(DISTINCT s.line_name) AS operators_csv,
        COALESCE(r.vote_count, 0) AS vote_count,
        COALESCE(r.auto_activate_threshold, 5) AS threshold
      FROM stops s
      LEFT JOIN area_requests r ON s.muni_code = r.muni_code
      WHERE s.pref_code = ?
      GROUP BY s.muni_code
    `).bind(code).all<{
      muni_code: string;
      active_bus_stops: number;
      active_rail_stations: number;
      operators_csv: string | null;
      vote_count: number;
      threshold: number;
    }>();

    return results.map((row) => ({
      muni_code: row.muni_code,
      active_bus_stops: row.active_bus_stops,
      active_rail_stations: row.active_rail_stations,
      operators: row.operators_csv ? row.operators_csv.split(',') : [],
      vote_count: row.vote_count,
      threshold: row.threshold,
    }));
  }

  async voteMunicipalityRequest(
    prefCode: string,
    muniCode: string,
    _voterHash?: string
  ): Promise<{ vote_count: number; threshold: number }> {
    const now = new Date().toISOString();
    await this.env.DB.prepare(`
      INSERT INTO area_requests (muni_code, pref_code, vote_count, updated_at)
      VALUES (?, ?, 1, ?)
      ON CONFLICT(muni_code) DO UPDATE SET
        vote_count = vote_count + 1,
        updated_at = excluded.updated_at
    `).bind(muniCode, prefCode.padStart(2, '0'), now).run();

    const row = await this.env.DB.prepare(
      `SELECT vote_count, auto_activate_threshold FROM area_requests WHERE muni_code = ?`
    ).bind(muniCode).first<{ vote_count: number; auto_activate_threshold: number }>();

    return {
      vote_count: row?.vote_count ?? 1,
      threshold: row?.auto_activate_threshold ?? 5,
    };
  }

  async findNearestStops(lat: number, lng: number, radiusKm = 2.0, limit = 10): Promise<(StopRecord & { distance_km: number })[]> {
    const latDelta = radiusKm / 111.0;
    const lngDelta = radiusKm / 91.0;

    const { results } = await this.env.DB.prepare(`
      SELECT stop_id, source_id, type, name, line_name, pref_code, muni_code, lat, lng
      FROM stops
      WHERE is_active = 1
        AND lat BETWEEN ? AND ?
        AND lng BETWEEN ? AND ?
    `).bind(lat - latDelta, lat + latDelta, lng - lngDelta, lng + lngDelta).all<StopRecord>();

    return results
      .map((s) => ({
        ...s,
        distance_km: calcHaversineKm(lat, lng, s.lat, s.lng),
      }))
      .filter((s) => s.distance_km <= radiusKm)
      .sort((a, b) => a.distance_km - b.distance_km)
      .slice(0, limit);
  }

  async getRecentActivations(limit = 20) {
    const { results } = await this.env.DB.prepare(`
      SELECT id, pref_code, muni_code, vote_count, threshold, activated_sources_json, activated_at
      FROM ntf_activation_logs
      ORDER BY activated_at DESC
      LIMIT ?
    `).bind(limit).all<{
      id: string;
      pref_code: string;
      muni_code: string;
      vote_count: number;
      threshold: number;
      activated_sources_json: string;
      activated_at: string;
    }>();

    return results.map((r) => ({
      ...r,
      activated_sources: JSON.parse(r.activated_sources_json || '[]'),
    }));
  }
}

// 2. 他のWorker（saiji / hlutn）からRPCで呼び出すための公開窓口
export class NtfService extends WorkerEntrypoint<Env> {
  async getPrefectureCoverage() {
    return new NtfLogic(this.env).getPrefectureCoverage();
  }
  async getMunicipalityCoverage(prefCode: string) {
    return new NtfLogic(this.env).getMunicipalityCoverage(prefCode);
  }
  async voteMunicipalityRequest(prefCode: string, muniCode: string, voterHash?: string) {
    return new NtfLogic(this.env).voteMunicipalityRequest(prefCode, muniCode, voterHash);
  }
  async findNearestStops(lat: number, lng: number, radiusKm = 2.0, limit = 10) {
    return new NtfLogic(this.env).findNearestStops(lat, lng, radiusKm, limit);
  }
  async getRecentActivations(limit = 20) {
    return new NtfLogic(this.env).getRecentActivations(limit);
  }
  async triggerSync() {
    return runScheduledDataSync(this.env);
  }
}

function calcHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// 3. Workers エントリーポイント（Cron定期実行 + 動作確認用HTTPハンドラ）
export default {
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduledDataSync(env));
  },

  async fetch(request: Request, env: NtfEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/debug/')) {
      const authError = checkDebugAuth(request, url, env);
      if (authError) return authError;

      const logic = new NtfLogic(env);

      // 1. 全国47都道府県サマリ（例: /debug/coverage）
      if (url.pathname === '/debug/coverage') {
        const data = await logic.getPrefectureCoverage();
        return Response.json(data);
      }

      // 2. 都道府県内の市区町村ドリルダウン（例: /debug/coverage/13）
      if (url.pathname.startsWith('/debug/coverage/')) {
        const prefCode = url.pathname.split('/').pop() ?? '13';
        const data = await logic.getMunicipalityCoverage(prefCode);
        return Response.json(data);
      }

      // 3. 未対応エリアへの投票テスト（例: /debug/vote?pref=27&muni=27109）
      if (url.pathname === '/debug/vote') {
        const prefCode = url.searchParams.get('pref') ?? '27';
        const muniCode = url.searchParams.get('muni') ?? '27109';
        const res = await logic.voteMunicipalityRequest(prefCode, muniCode);
        return Response.json(res);
      }

      // 4. 最寄り駅・バス停検索テスト（例: /debug/nearest?lat=35.7027&lng=139.5608&radius=1.5）
      if (url.pathname === '/debug/nearest') {
        const lat = Number(url.searchParams.get('lat') ?? '35.7027');
        const lng = Number(url.searchParams.get('lng') ?? '139.5608');
        const radius = Number(url.searchParams.get('radius') ?? '1.5');
        const data = await logic.findNearestStops(lat, lng, radius);
        return Response.json(data);
      }

      // 5. Cronバッチの手動実行テスト（昇格した自治体・同期結果をJSON返却）
      if (url.pathname === '/debug/sync') {
        const summary = await runScheduledDataSync(env);
        return Response.json(summary);
      }

      // 6. 自動有効化履歴の確認（例: /debug/activations）
      if (url.pathname === '/debug/activations') {
        const logs = await logic.getRecentActivations(20);
        return Response.json(logs);
      }

      return new Response('Not Found', { status: 404 });
    }

    return new Response('NTF Core Worker is running.', { status: 200 });
  },
};
