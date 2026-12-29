import { computeCorridorMap } from './corridor.ts';
import { Hono } from 'hono';
import { basicAuth } from 'hono/basic-auth';
import { HTTPException } from 'hono/http-exception';
import { CHIHOU_IC_TABLE, KANSEN_IC_TABLE, pairKey } from './fare_rules.ts';
import {
  getAllStations,
  getBundledLines,
  getHubStationIdsSortedByDegree,
  getPairBase,
  getPairBaseFromSssp,
  getSuicaSegmentsForPair,
  getSuicaSegmentsFromSssp,
  getSssp,
  getStationByIndex,
  getStationCount,
  getStationIndex,
  getStationMeta,
  getStaticOverrideFares,
  getStaticVerifiedKeys,
  hasChihouEdges,
  hasStation,
  overlayVerification,
} from './graph.ts';
import {
  runSplitSearch,
  selectDiverseTopCandidates,
  selectPrunedViaStations,
  type ViaStationCandidate,
} from './split_engine.ts';
import { computeLineFareRecommendations } from './line_advisor.ts';
import { renderAppHtml } from './ui.ts';
import {
  buildOfficialLookupUrls,
  extractAdminTokenFromRequest,
  getAllCurrentVerifications,
  getCurrentRevisionOverrideFares,
  getPairDetail,
  getVerificationsForStation,
  isAdminAuthorized,
  submitFareVerification,
} from './verifier.ts';

import {
  DEV_INTERNAL_APP_PHASE,
  MAX_EXPORT_LIMIT,
  MAX_TELEMETRY_BODY_BYTES,
  formatExportPayload,
  ingestTelemetryBatch,
  isLikelyBotUserAgent,
  parseAppPhaseParam,
  parseIsoDateParam,
  queryTelemetryExportRows,
  type TelemetryBatchPayload,
} from './telemetry.ts';

import type { Env, ReachableStation } from './types.ts';

export type { Env, ViaStationCandidate };
export { selectDiverseTopCandidates, selectPrunedViaStations };

const app = new Hono<{ Bindings: Env }>();

function isTruthyQuery(val: string | undefined): boolean {
  return val === '1' || val === 'true';
}

export function parseClampedInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}



async function computeStationFareDistribution(
  db: D1Database,
  from: string,
  includeStationMap: boolean
): Promise<{
  fares: Array<{
    ic_fare: number;
    station_count: number;
    suica_ok_count: number;
    suica_non_count: number;
    suica_area_cross_count: number;
  }>;
  stationFares: Record<string, number>;
}> {
  const srcIdx = getStationIndex(from);
  const sssp = getSssp(from);
  if (!sssp || srcIdx === undefined) {
    return { fares: [], stationFares: {} };
  }

  const verifs = await getVerificationsForStation(db, from);
  const counts = new Map<number, number>();
  const suicaOkCounts = new Map<number, number>();
  const suicaNonCounts = new Map<number, number>();
  const suicaCrossCounts = new Map<number, number>();
  const stationFares: Record<string, number> = {};
  const totalStations = getStationCount();

  for (let i = 0; i < totalStations; i++) {
    if (i === srcIdx) continue;
    const base = getPairBaseFromSssp(sssp, i, false);
    if (!base) continue;
    const resolved = overlayVerification(base, verifs.get(pairKey(from, base.to_station_id)));
    if (includeStationMap) {
      stationFares[base.to_station_id] = resolved.ic_fare;
    }
    counts.set(resolved.ic_fare, (counts.get(resolved.ic_fare) || 0) + 1);
    if (resolved.suica.ok) {
      suicaOkCounts.set(resolved.ic_fare, (suicaOkCounts.get(resolved.ic_fare) || 0) + 1);
    }
    if (resolved.suica.has_non_suica) {
      suicaNonCounts.set(resolved.ic_fare, (suicaNonCounts.get(resolved.ic_fare) || 0) + 1);
    }
    if (resolved.suica.crosses_area) {
      suicaCrossCounts.set(resolved.ic_fare, (suicaCrossCounts.get(resolved.ic_fare) || 0) + 1);
    }
  }

  const fares = Array.from(counts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([ic_fare, station_count]) => ({
      ic_fare,
      station_count,
      suica_ok_count: suicaOkCounts.get(ic_fare) || 0,
      suica_non_count: suicaNonCounts.get(ic_fare) || 0,
      suica_area_cross_count: suicaCrossCounts.get(ic_fare) || 0,
    }));

  return { fares, stationFares };
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

app.get('/', (c) => {
  return c.html(renderAppHtml());
});

// 駅一覧（バンドル済みグラフ参照）
app.get('/api/stations', (c) => {
  return c.json(getAllStations());
});

// 運賃カタログ（東京起点および全体のユニークIC運賃帯）
app.get('/api/fares/catalog', async (c) => {
  const baseId = 'jre_tokyo';
  const tokyoIdx = getStationIndex(baseId);
  const tokyoSssp = getSssp(baseId);
  const tokyoFaresSet = new Set<number>();
  let farIdx = -1;
  let farDist = -1;
  let maxObservedFare = 0;

  if (tokyoSssp && tokyoIdx !== undefined) {
    const tokyoVerifs = await getVerificationsForStation(c.env.DB, baseId);
    const totalStations = getStationCount();
    for (let i = 0; i < totalStations; i++) {
      if (i === tokyoIdx) continue;
      const base = getPairBaseFromSssp(tokyoSssp, i, false);
      if (!base) continue;
      const resolved = overlayVerification(base, tokyoVerifs.get(pairKey(baseId, base.to_station_id)));
      tokyoFaresSet.add(resolved.ic_fare);
      if (resolved.ic_fare > maxObservedFare) maxObservedFare = resolved.ic_fare;
      if (tokyoSssp.distTotalOpU[i] > farDist) {
        farDist = tokyoSssp.distTotalOpU[i];
        farIdx = i;
      }
    }
  }

  const allFaresSet = new Set<number>(tokyoFaresSet);
  if (farIdx >= 0) {
    const farId = getStationByIndex(farIdx).station_id;
    const farSssp = getSssp(farId);
    if (farSssp) {
      const totalStations = getStationCount();
      for (let i = 0; i < totalStations; i++) {
        if (i === farIdx) continue;
        const base = getPairBaseFromSssp(farSssp, i, false);
        if (!base) continue;
        allFaresSet.add(base.ic_fare);
        if (base.ic_fare > maxObservedFare) maxObservedFare = base.ic_fare;
      }
    }
  }

  const applicableTables = hasChihouEdges()
    ? [...KANSEN_IC_TABLE, ...CHIHOU_IC_TABLE]
    : KANSEN_IC_TABLE;
  for (const row of applicableTables) {
    if (row.icFare <= maxObservedFare) allFaresSet.add(row.icFare);
  }
  for (const f of getStaticOverrideFares()) allFaresSet.add(f);
  for (const f of await getCurrentRevisionOverrideFares(c.env.DB)) allFaresSet.add(f);

  const tokyoFares = Array.from(tokyoFaresSet).sort((a, b) => a - b);
  const allFares = Array.from(allFaresSet).sort((a, b) => a - b);
  const tokyoMaxFare =
    tokyoFares.length > 0
      ? tokyoFares[tokyoFares.length - 1]
      : allFares.length > 0
        ? allFares[allFares.length - 1]
        : 0;

  return c.json({
    base_station_id: baseId,
    tokyo_max_fare: tokyoMaxFare,
    tokyo_fares: tokyoFares,
    all_fares: allFares,
  });
});

// バンドル済みグラフから路線別・駅並びを動的生成
app.get('/api/lines', (c) => {
  return c.json({ lines: getBundledLines() });
});

// 現在地から半径3km以内のJR駅（ntf-core RPC優先、未接続時はバンドルグラフにフォールバック）
app.get('/api/nearest', async (c) => {
  const lat = Number(c.req.query('lat'));
  const lng = Number(c.req.query('lng'));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return c.json({ error: 'lat and lng are required' }, 400);
  }

  if (c.env.NTF) {
    try {
      const jrRows = await c.env.NTF.findNearestJrStations(lat, lng, 3.0, 12);
      const seen = new Set<string>();
      const viaNtf: Array<{ station_id: string; name: string; distance_m: number; line_name?: string }> = [];
      for (const r of jrRows) {
        if (!r.trp_station_id || seen.has(r.trp_station_id)) continue;
        const meta = getStationMeta(r.trp_station_id);
        if (!meta) continue;
        seen.add(r.trp_station_id);
        viaNtf.push({
          station_id: meta.station_id,
          name: meta.station_name,
          distance_m: Math.round(r.distance_km * 1000),
          line_name: r.line_name,
        });
        if (viaNtf.length >= 8) break;
      }
      if (viaNtf.length > 0) {
        return c.json({ stations: viaNtf, source: 'ntf' });
      }
    } catch (err) {
      console.warn('NTF findNearestJrStations fallback:', err);
    }
  }

  const nearby = getAllStations()
    .map((s) => ({
      station_id: s.station_id,
      name: s.station_name,
      distance_m: Math.round(haversineMeters(lat, lng, s.lat, s.lng)),
    }))
    .filter((s) => s.distance_m <= 3000)
    .sort((a, b) => a.distance_m - b.distance_m)
    .slice(0, 8);

  return c.json({ stations: nearby, source: 'bundled' });
});

// 指定駅からのIC運賃別・到達可能駅数一覧
app.get('/api/fares', async (c) => {
  const from = (c.req.query('from') || '').trim();
  if (!from) {
    return c.json({ error: 'from is required' }, 400);
  }
  const { fares } = await computeStationFareDistribution(c.env.DB, from, false);
  return c.json({ from, fares });
});

// 路線図の同額ゾーン可視化用（運賃別件数＋駅ID→IC運賃マップを一括返却）
app.get('/api/fares/zone-map', async (c) => {
  const from = (c.req.query('from') || '').trim();
  if (!from) {
    return c.json({ error: 'from is required' }, 400);
  }
  const { fares, stationFares } = await computeStationFareDistribution(c.env.DB, from, true);
  return c.json({ from, fares, station_fares: stationFares });
});

// 手繰りビルダーの目的駅指定フィルタ用（現在地→目的駅の距離・迂回・残りIC運賃を一括返却）
app.get('/api/corridor', async (c) => {
  const from = (c.req.query('from') || '').trim();
  const goal = (c.req.query('goal') || '').trim();
  if (!from || !goal) {
    return c.json({ error: 'from and goal are required' }, 400);
  }
  if (from === goal) {
    return c.json(computeCorridorMap({ fromId: from, goalId: goal }));
  }
  const [fromVerifs, goalVerifs] = await Promise.all([
    getVerificationsForStation(c.env.DB, from),
    getVerificationsForStation(c.env.DB, goal),
  ]);
  return c.json(computeCorridorMap({ fromId: from, goalId: goal, fromVerifs, goalVerifs }));
});

// 指定駅から特定のIC運賃で到達できる駅一覧
app.get('/api/reachable', async (c) => {
  const from = (c.req.query('from') || '').trim();
  const fare = Number(c.req.query('fare'));
  const suicaOnly = isTruthyQuery(c.req.query('suicaOnly'));
  if (!from || !Number.isFinite(fare)) {
    return c.json({ error: 'from and fare are required' }, 400);
  }
  const srcIdx = getStationIndex(from);
  const sssp = getSssp(from);
  if (!sssp || srcIdx === undefined) {
    return c.json({ from, fare, stations: [] });
  }

  const verifs = await getVerificationsForStation(c.env.DB, from);
  const stations: ReachableStation[] = [];

  const totalStations = getStationCount();
  for (let i = 0; i < totalStations; i++) {
    if (i === srcIdx) continue;
    const base = getPairBaseFromSssp(sssp, i, false);
    if (!base) continue;
    const resolved = overlayVerification(base, verifs.get(pairKey(from, base.to_station_id)));
    if (resolved.ic_fare !== fare) continue;
    if (suicaOnly && !resolved.suica.ok) continue;
    const meta = getStationByIndex(i);
    stations.push({
      station_id: meta.station_id,
      station_name: meta.station_name,
      fare_category: resolved.fare_category,
      ic_fare: resolved.ic_fare,
      is_verified: resolved.is_verified,
      verified_at: resolved.verified_at,
      verification_source: resolved.verification_source,
      fare_revision: resolved.fare_revision,
      discrepancy_reports: resolved.discrepancy_reports,
      suica: !resolved.suica.ok
        ? { ...resolved.suica, segments: getSuicaSegmentsFromSssp(sssp, i, false) }
        : resolved.suica,
    });
  }

  stations.sort((a, b) => (a.station_id < b.station_id ? -1 : a.station_id > b.station_id ? 1 : 0));
  return c.json({ from, fare, stations });
});

// 1区間の検定状態・報告履歴・一次情報照合リンクを取得
app.get('/api/fares/check', async (c) => {
  const from = (c.req.query('from') || '').trim();
  const to = (c.req.query('to') || '').trim();
  if (!from || !to || from === to) {
    return c.json({ error: 'valid from and to are required' }, 400);
  }

  const pair = await getPairDetail(c.env.DB, from, to);
  if (!pair) {
    return c.json({ error: 'fare pair not found' }, 404);
  }

  const fromName = getStationMeta(from)?.station_name || from;
  const toName = getStationMeta(to)?.station_name || to;

  const { results: recentReports } = await c.env.DB.prepare(
    `SELECT id, report_type, reported_fare, current_db_fare, note, created_at
     FROM trp_fare_reports
     WHERE ((from_station_id = ? AND to_station_id = ?) OR (from_station_id = ? AND to_station_id = ?))
       AND fare_revision = ?
     ORDER BY created_at DESC LIMIT 10`
  )
    .bind(from, to, to, from, pair.fare_revision)
    .all();

  const pairOut = !pair.suica.ok
    ? {
        ...pair,
        suica: {
          ...pair.suica,
          segments: getSuicaSegmentsForPair(from, to),
        },
      }
    : pair;

  return c.json({
    from_station_id: from,
    from_station_name: fromName,
    to_station_id: to,
    to_station_name: toName,
    pair: pairOut,
    lookup_links: buildOfficialLookupUrls(fromName, toName, { icEligible: pair.suica.ok }),
    recent_reports: recentReports,
  });
});

// 手動検定・差異報告の送信（管理者認証ありなら即時確定、一般ユーザーは差異警告・一致ログ）
// 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:VERIFY_EVENT_SOURCE]
// 一般ユーザーの CONFIRM / DISCREPANCY 送信は D1 `trp_fare_reports` に履歴が蓄積される設計。
// 将来、ユーザー識別子（匿名ID/ログインID）カラムを追加して承認済み検定件数を集計すれば、
// 「実運賃検定ランキング」や「貢献数に応じた機能開放」の直接のイベント供給源として再利用できる。
app.post('/api/fares/verify', async (c) => {
  let body: {
    from_station_id?: string;
    to_station_id?: string;
    action?: 'CONFIRM' | 'DISCREPANCY';
    observed_fare?: number;
    evidence_source?: string;
    note?: string;
  };

  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'invalid JSON body' }, 400);
  }

  const fromId = (body.from_station_id || '').trim();
  const toId = (body.to_station_id || '').trim();
  const action = body.action;

  if (!fromId || !toId || fromId === toId) {
    return c.json({ error: 'valid from_station_id and to_station_id are required' }, 400);
  }
  if (action !== 'CONFIRM' && action !== 'DISCREPANCY') {
    return c.json({ error: 'action must be CONFIRM or DISCREPANCY' }, 400);
  }

  const suppliedAdminToken = extractAdminTokenFromRequest(c.req.raw);
  let isAdmin = false;
  if (suppliedAdminToken) {
    const cache = getDefaultCache();
    const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'local-dev';
    const ua = c.req.header('User-Agent') || 'unknown';
    const hash = await computeClientHash(ip, ua, 'urt-trp-admin-rl-v1');
    const rlKey = new Request(`https://admin-rl.urt-lab.internal/${hash}`);

    let failCount = 0;
    if (cache) {
      try {
        const hit = await cache.match(rlKey);
        if (hit) {
          failCount = Number(await hit.text()) || 0;
          if (failCount >= 10) {
            return c.json(
              { error: '管理者認証の試行回数が上限を超えました。10分後に再試行してください。' },
              429
            );
          }
        }
      } catch {
        // キャッシュ読取失敗時は認証処理を継続
      }
    }

    isAdmin = await isAdminAuthorized(c.req.raw, c.env);
    if (!isAdmin) {
      if (cache) {
        try {
          await cache.put(
            rlKey,
            new Response(String(failCount + 1), {
              headers: { 'Cache-Control': 'public, max-age=600' },
            })
          );
        } catch {
          // キャッシュ書込失敗時は403返却のみ継続
        }
      }
      return c.json({ error: '管理者トークンが正しくありません' }, 403);
    }
  }
  const result = await submitFareVerification({
    db: c.env.DB,
    fromId,
    toId,
    action,
    observedFare: body.observed_fare,
    evidenceSource: body.evidence_source,
    note: body.note,
    isAdmin,
  });

  if (!result.ok) {
    return c.json({ error: result.error }, result.status as 400 | 404);
  }

  return c.json(result);
});

// 検定進捗・差異報告・未検定ハブ区間の監査サマリー
// 【将来のランキング／機能開放構想メモ（現在はフロント未接続の休眠API）】[FUTURE_RANKING_HOOK:AUDIT_MISSION_BOARD]
// 全ペア検定率・差異報告上位30件・未検定の主要ハブ駅ペア上位25件（priority_unverified_hub_pairs）を返す。
// 将来「未検定の主要区間を埋めるミッション一覧」や「コミュニティ検定進捗ダッシュボード」を作る際、
// このAPIをフロントから呼ぶだけでタスク供給と進捗表示の土台としてそのまま活用できる。
app.get('/api/fares/audit', async (c) => {
  const totalStations = getStationCount();
  const totalPairs = totalStations * (totalStations - 1);

  const d1Verifs = await getAllCurrentVerifications(c.env.DB);
  const verifiedKeySet = getStaticVerifiedKeys();
  const flaggedRows: Array<{
    station_a: string;
    station_b: string;
    override_fare: number | null;
    is_verified: number;
    discrepancy_reports: number;
    fare_revision: string;
  }> = [];

  for (const [k, row] of d1Verifs.entries()) {
    if (!hasStation(row.station_a) || !hasStation(row.station_b)) continue;
    if (row.is_verified === 1) {
      verifiedKeySet.add(k);
    }
    if (row.discrepancy_reports > 0) {
      flaggedRows.push(row);
    }
  }

  const verifiedPairs = Math.min(totalPairs, verifiedKeySet.size * 2);
  const unverifiedPairs = totalPairs - verifiedPairs;
  const discrepancyPairs = flaggedRows.length * 2;

  flaggedRows.sort((a, b) => b.discrepancy_reports - a.discrepancy_reports);
  const flaggedPairs = flaggedRows.slice(0, 30).map((r) => {
    const base = getPairBase(r.station_a, r.station_b);
    return {
      from_station_id: r.station_a,
      from_name: getStationMeta(r.station_a)?.station_name ?? r.station_a,
      to_station_id: r.station_b,
      to_name: getStationMeta(r.station_b)?.station_name ?? r.station_b,
      ic_fare: r.override_fare !== null ? r.override_fare : (base?.ic_fare ?? 0),
      is_verified: r.is_verified,
      discrepancy_reports: r.discrepancy_reports,
      fare_revision: r.fare_revision,
    };
  });

  const hubIds = getHubStationIdsSortedByDegree(50);
  const priorityHubCandidates: Array<{
    from_station_id: string;
    from_name: string;
    to_station_id: string;
    to_name: string;
    ic_fare: number;
    fare_category: string;
  }> = [];

  for (let i = 0; i < hubIds.length; i++) {
    const a = hubIds[i];
    const ssspA = getSssp(a);
    if (!ssspA) continue;
    for (let j = i + 1; j < hubIds.length; j++) {
      const b = hubIds[j];
      const [sa, sb] = a < b ? [a, b] : [b, a];
      if (verifiedKeySet.has(`${sa}::${sb}`)) continue;
      const bIdx = getStationIndex(b);
      if (bIdx === undefined) continue;
      const base = getPairBaseFromSssp(ssspA, bIdx, false);
      if (!base) continue;
      priorityHubCandidates.push({
        from_station_id: sa,
        from_name: getStationMeta(sa)?.station_name ?? sa,
        to_station_id: sb,
        to_name: getStationMeta(sb)?.station_name ?? sb,
        ic_fare: base.ic_fare,
        fare_category: base.fare_category,
      });
    }
  }

  priorityHubCandidates.sort(
    (a, b) =>
      a.ic_fare - b.ic_fare ||
      (a.from_station_id < b.from_station_id
        ? -1
        : a.from_station_id > b.from_station_id
          ? 1
          : a.to_station_id < b.to_station_id
            ? -1
            : a.to_station_id > b.to_station_id
              ? 1
              : 0)
  );

  return c.json({
    summary: {
      total_pairs: totalPairs,
      verified_pairs: verifiedPairs,
      unverified_pairs: unverifiedPairs,
      discrepancy_pairs: discrepancyPairs,
    },
    flagged_pairs: flaggedPairs,
    priority_unverified_hub_pairs: priorityHubCandidates.slice(0, 25),
  });
});

// 多段分割・複数ターゲット運賃・ゾロ目回収・指定運賃帯のみ厳密モード対応の途中下車パズル探索API
app.get('/api/split', async (c) => {
  const from = (c.req.query('from') || '').trim();
  const to = (c.req.query('to') || '').trim();
  if (!from || !to || from === to) {
    return c.json({ error: 'valid from and to are required' }, 400);
  }

  const rawTargets = [
    c.req.query('targetFares') || '',
    c.req.query('targetFare') || '',
  ]
    .join(',')
    .split(',')
    .map((v) => Number(v.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);

  const rawMustStopIds = (c.req.query('mustStopIds') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const maxStops = parseClampedInt(c.req.query('maxStops'), 2, 1, 3);
  const maxExtra = parseClampedInt(c.req.query('maxExtra'), 100, 0, 500);
  // 【休眠パラメータメモ】[FUTURE_RANKING_HOOK:SPLIT_MODE_SWITCH] バックエンドは 'recovery'（狙い目・ゾロ目優先）と 'saving'（実質節約額優先）の
  // 2モードに対応済みだが、現行UIからは 'recovery' 固定送信＋フロント側ソートで並び替えている。
  // 将来、探索スコア自体を切り替える詳細モード（またはランキング解放機能）として復活可能。
  const mode = (c.req.query('mode') || 'recovery').trim();
  const suicaOnly = isTruthyQuery(c.req.query('suicaOnly'));
  const allowBacktrack = isTruthyQuery(c.req.query('allowBacktrack'));
  const strictTargetOnly = isTruthyQuery(c.req.query('strictTargetOnly'));
  const rawExcludeStationIds = (c.req.query('excludeStationIds') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(-120);
  const includeExactOptions = isTruthyQuery(c.req.query('includeExactOptions'));

  const result = await runSplitSearch({
    db: c.env.DB,
    ntf: c.env.NTF,
    from,
    to,
    targetFares: rawTargets,
    strictTargetOnly,
    mustStopIds: rawMustStopIds,
    maxStops,
    maxExtra,
    mode,
    suicaOnly,
    allowBacktrack,
    excludeStationIds: rawExcludeStationIds,
    includeExactOptions,
  });

  if (result.notFound) {
    return c.json({ error: 'station not found' }, 404);
  }

  const { notFound: _ignored, ...payload } = result;
  return c.json(payload);
});

// よく使う路線の回収しやすい運賃帯 上位3〜5件＆分割コース検討API
app.get('/api/line-fare-advisor', async (c) => {
  const lineName = (c.req.query('line') || '').trim();
  if (!lineName) {
    return c.json({ error: 'line query is required' }, 400);
  }
  const anchorStationId = (c.req.query('anchor') || '').trim() || undefined;
  const suicaOnly = isTruthyQuery(c.req.query('suicaOnly'));
  const limit = parseClampedInt(c.req.query('limit'), 5, 3, 5);
  const maxStops = parseClampedInt(c.req.query('maxStops'), 2, 1, 3);
  const maxExtra = parseClampedInt(c.req.query('maxExtra'), 100, 0, 500);
  const includeCourses = c.req.query('includeCourses') !== '0';

  const advisor = await computeLineFareRecommendations({
    db: c.env.DB,
    ntf: c.env.NTF,
    lineName,
    anchorStationId,
    suicaOnly,
    limit,
    maxStops,
    maxExtra,
    includeCourses,
  });
  if (!advisor) {
    return c.json({ error: 'line not found' }, 404);
  }
  return c.json(advisor);
});

function isPreviewEnv(env: Env): boolean {
  const previewUser = typeof env.PREVIEW_USER === 'string' ? env.PREVIEW_USER.trim() : '';
  const previewPass = typeof env.PREVIEW_PASS === 'string' ? env.PREVIEW_PASS.trim() : '';
  return previewUser.length > 0 && previewPass.length > 0;
}

async function verifyAdminWithRateLimit(
  req: Request,
  env: Env
): Promise<{ ok: true } | { ok: false; status: 403 | 429; error: string }> {
  const cache = getDefaultCache();
  const ip = req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For') || 'local-dev';
  const ua = req.headers.get('User-Agent') || 'unknown';
  const hash = await computeClientHash(ip, ua, 'urt-trp-admin-rl-v1');
  const rlKey = new Request(`https://admin-rl.urt-lab.internal/${hash}`);

  let failCount = 0;
  if (cache) {
    try {
      const hit = await cache.match(rlKey);
      if (hit) {
        failCount = Number(await hit.text()) || 0;
        if (failCount >= 10) {
          return {
            ok: false,
            status: 429,
            error: '管理者認証の試行回数が上限を超えました。10分後に再試行してください。',
          };
        }
      }
    } catch {
      // キャッシュ読取失敗時は認証処理を継続
    }
  }

  const authorized = await isAdminAuthorized(req, env);
  if (!authorized) {
    if (cache) {
      try {
        await cache.put(
          rlKey,
          new Response(String(failCount + 1), {
            headers: { 'Cache-Control': 'public, max-age=600' },
          })
        );
      } catch {
        // キャッシュ書込失敗時は403返却のみ継続
      }
    }
    return { ok: false, status: 403, error: '管理者トークンが正しくありません' };
  }

  return { ok: true };
}

// 匿名テレメトリ受信（2テーブル分離・ホワイトリスト検証・プレビュー/Bot/管理者除外・管理者dev確認モード）
app.post('/api/telemetry', async (c) => {
  const telemetryMode = (c.req.header('X-Telemetry-Mode') || '').trim().toLowerCase();
  const hasAdminCredential = extractAdminTokenFromRequest(c.req.raw).length > 0;
  let forcedAppPhase: string | undefined;

  if (telemetryMode === 'dev') {
    const auth = await verifyAdminWithRateLimit(c.req.raw, c.env);
    if (!auth.ok) {
      return c.json({ error: auth.error }, auth.status);
    }
    forcedAppPhase = DEV_INTERNAL_APP_PHASE;
  } else if (hasAdminCredential) {
    return c.json({ ok: true, ignored: 'admin' }, 202);
  }

  if (!forcedAppPhase && isPreviewEnv(c.env)) {
    return c.json({ ok: true, ignored: 'preview' }, 202);
  }

  const ua = c.req.header('User-Agent') || '';
  if (!forcedAppPhase && isLikelyBotUserAgent(ua)) {
    return c.json({ ok: true, ignored: 'bot' }, 202);
  }

  const contentLength = Number(c.req.header('Content-Length') || '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_TELEMETRY_BODY_BYTES) {
    return c.json({ error: 'payload too large' }, 413);
  }

  const cache = getDefaultCache();
  if (cache) {
    try {
      const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'local-dev';
      const minuteBucket = Math.floor(Date.now() / 60000);
      const hash = await computeClientHash(ip, ua || 'unknown', 'urt-trp-telemetry-rl-v1');
      const rlKey = new Request(`https://telemetry-rl.urt-lab.internal/${minuteBucket}/${hash}`);
      const hit = await cache.match(rlKey);
      const count = hit ? Number(await hit.text()) || 0 : 0;
      if (count >= 60) {
        return c.json({ ok: true, ignored: 'rate_limited' }, 202);
      }
      await cache.put(
        rlKey,
        new Response(String(count + 1), {
          headers: { 'Cache-Control': 'public, max-age=60' },
        })
      );
    } catch {
      // キャッシュ失敗時はテレメトリ受信を継続
    }
  }

  const rawText = await c.req.text();
  if (rawText.length > MAX_TELEMETRY_BODY_BYTES) {
    return c.json({ error: 'payload too large' }, 413);
  }

  let body: TelemetryBatchPayload;
  try {
    body = JSON.parse(rawText) as TelemetryBatchPayload;
  } catch {
    return c.json({ error: 'invalid JSON body' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return c.json({ error: 'invalid payload' }, 400);
  }

  const result = await ingestTelemetryBatch(c.env.DB, body, {
    userAgent: ua,
    appPhase: forcedAppPhase,
  });
  return c.json(result, 202);
});

// 管理者向け匿名テレメトリエクスポート（CSV / NDJSON）
app.get('/api/admin/telemetry/export', async (c) => {
  const auth = await verifyAdminWithRateLimit(c.req.raw, c.env);
  if (!auth.ok) {
    return c.json({ error: auth.error }, auth.status);
  }

  const tableRaw = (c.req.query('table') || '').trim();
  if (tableRaw !== 'events' && tableRaw !== 'station_interest') {
    return c.json({ error: 'table must be events or station_interest' }, 400);
  }

  const formatRaw = (c.req.query('format') || 'ndjson').trim().toLowerCase();
  if (formatRaw !== 'ndjson' && formatRaw !== 'csv') {
    return c.json({ error: 'format must be ndjson or csv' }, 400);
  }

  const from = parseIsoDateParam(c.req.query('from'));
  const to = parseIsoDateParam(c.req.query('to'));
  if ((c.req.query('from') && !from) || (c.req.query('to') && !to)) {
    return c.json({ error: 'from and to must be YYYY-MM-DD' }, 400);
  }

  const appPhase = parseAppPhaseParam(c.req.query('app_phase'));
  const minCount = parseClampedInt(c.req.query('min_count'), 1, 1, 10000);
  const limit = parseClampedInt(c.req.query('limit'), 1000, 1, MAX_EXPORT_LIMIT);
  const offset = parseClampedInt(c.req.query('offset'), 0, 0, 1000000);

  const rows = await queryTelemetryExportRows(c.env.DB, {
    table: tableRaw,
    format: formatRaw,
    from,
    to,
    appPhase,
    minCount,
    limit,
    offset,
  });

  const formatted = formatExportPayload(tableRaw, formatRaw, rows);
  const datePart = `${from || 'all'}_${to || 'all'}`;
  const filename = `trp_${tableRaw}_${datePart}.${formatted.ext}`;

  return new Response(formatted.body, {
    status: 200,
    headers: {
      'Content-Type': formatted.contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
});

function getDefaultCache(): Cache | null {
  try {
    const cacheStorage = caches as unknown as { default?: Cache };
    return cacheStorage?.default ?? null;
  } catch {
    return null;
  }
}

async function computeClientHash(ip: string, ua: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${ip}:${ua}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const rootApp = new Hono<{ Bindings: Env }>({ strict: false });

rootApp.onError((err, c) => {
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  console.error('Unhandled TRP API Error:', err);
  return c.json({ error: 'サーバー内部処理でエラーが発生しました' }, 500);
});

rootApp.use('*', async (c, next) => {
  const previewUser = typeof c.env.PREVIEW_USER === 'string' ? c.env.PREVIEW_USER.trim() : '';
  const previewPass = typeof c.env.PREVIEW_PASS === 'string' ? c.env.PREVIEW_PASS.trim() : '';
  if (!previewUser || !previewPass) {
    return next();
  }

  const cache = getDefaultCache();
  const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'local-dev';
  const ua = c.req.header('User-Agent') || 'unknown';
  const clientHash = await computeClientHash(ip, ua, 'urt-trp-auth-rl-v1');
  const failKey = new Request(`https://auth-rl.urt-lab.internal/${clientHash}`);

  let failCount = 0;
  if (cache) {
    try {
      const hit = await cache.match(failKey);
      if (hit) {
        failCount = Number(await hit.text()) || 0;
        if (failCount >= 20) {
          return c.text('Too Many Failed Attempts. Please wait 10 minutes.', 429, {
            'Retry-After': '600',
          });
        }
      }
    } catch {
      // キャッシュ読み取りエラー時は認証処理を継続
    }
  }

  const auth = basicAuth({
    username: previewUser,
    password: previewPass,
    realm: 'u-app_preview',
  });

  try {
    await auth(c, next);
  } catch (err) {
    if (err instanceof HTTPException && err.status === 401 && cache) {
      try {
        await cache.put(
          failKey,
          new Response(String(failCount + 1), {
            headers: { 'Cache-Control': 'public, max-age=600' },
          })
        );
      } catch {
        // キャッシュ書き込みエラー時はそのまま401応答を返却
      }
    }
    throw err;
  }
});

rootApp.route('/trp', app);
rootApp.route('/', app);

export default rootApp;