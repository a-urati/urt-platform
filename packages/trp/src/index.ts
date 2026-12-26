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
  getShortestPathTraceFromSssp,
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
  type FareDetail,
  type ShortestPathTrace,
  type SsspResult,
} from './graph.ts';
import { computeSplitTransferTiming, fetchHeadwayLookup } from './headway.ts';
import { renderAppHtml } from './ui.ts';
import {
  buildOfficialLookupUrls,
  extractAdminTokenFromRequest,
  getAllCurrentVerifications,
  getCurrentRevisionOverrideFares,
  getPairDetail,
  getVerificationsAmongStations,
  getVerificationsForStation,
  getVerificationsForStations,
  isAdminAuthorized,
  submitFareVerification,
} from './verifier.ts';

import type { Env, LegDetail, ReachableStation, SplitCandidate } from './types.ts';

export type { Env };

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

export interface ViaStationCandidate {
  id: string;
  fromFare: number;
  toFare: number;
  suicaOk: boolean;
  fromOpKm?: number;
  toOpKm?: number;
  isMajorHub?: boolean;
}

/**
 * 途中下車候補駅を「必須経由駅」＋「優先上位枠（ターゲット・同一運賃・主要拠点・上乗せ少・遠回り少）」＋「距離帯4分割バケット」で
 * 最大48駅（D1バインド上限 48*2+1=97 <= 100）に絞り込み、DFS用に距離（未指定時は fromFare）昇順へ整列して返す。
 */
export function selectPrunedViaStations(params: {
  viaStations: ViaStationCandidate[];
  directFare: number;
  directOpKm?: number;
  targetSet: ReadonlySet<number>;
  suicaOnly: boolean;
  limit?: number;
  pinnedIds?: ReadonlySet<string>;
}): ViaStationCandidate[] {
  const { viaStations, directFare, directOpKm, targetSet, suicaOnly, limit = 48, pinnedIds } = params;
  const pool = suicaOnly ? viaStations.filter((v) => v.suicaOk) : viaStations.slice();
  const sortForDfs = (list: ViaStationCandidate[]): ViaStationCandidate[] => {
    const hasOpKm = list.every((v) => v.fromOpKm !== undefined);
    return list.sort((a, b) =>
      hasOpKm
        ? a.fromOpKm! - b.fromOpKm! || a.fromFare - b.fromFare || b.toFare - a.toFare
        : a.fromFare - b.fromFare || b.toFare - a.toFare
    );
  };
  if (pool.length <= limit) {
    return sortForDfs(pool);
  }

  const priorityScore = (v: ViaStationCandidate): number => {
    let score = 0;
    if (v.suicaOk) {
      if (targetSet.has(v.fromFare)) score += 1000;
      if (targetSet.has(v.toFare)) score += 1000;
      if (v.fromFare === v.toFare) score += 450;
    } else {
      score -= 300;
    }
    if (v.isMajorHub) score += 35;
    const extra = v.fromFare + v.toFare - directFare;
    score -= extra * 3;
    if (
      directOpKm !== undefined &&
      directOpKm > 0 &&
      v.fromOpKm !== undefined &&
      v.toOpKm !== undefined
    ) {
      const detour = Math.max(0, v.fromOpKm + v.toOpKm - directOpKm);
      score -= detour * 15;
    }
    return score;
  };

  const scored = pool
    .map((v) => ({ v, score: priorityScore(v) }))
    .sort((a, b) => b.score - a.score || a.v.fromFare - b.v.fromFare);

  const selected = new Map<string, ViaStationCandidate>();
  if (pinnedIds && pinnedIds.size > 0) {
    for (const item of scored) {
      if (selected.size >= limit) break;
      if (pinnedIds.has(item.v.id)) {
        selected.set(item.v.id, item.v);
      }
    }
  }
  const topQuota = Math.floor(limit / 2);
  for (const item of scored) {
    if (selected.size >= topQuota) break;
    selected.set(item.v.id, item.v);
  }

  const bucketCount = 4;
  const buckets: Array<Array<{ v: ViaStationCandidate; score: number }>> = Array.from(
    { length: bucketCount },
    () => []
  );
  for (const item of scored) {
    if (selected.has(item.v.id)) continue;
    const ratio = directFare > 0 ? item.v.fromFare / directFare : 0.5;
    const bIdx = Math.min(bucketCount - 1, Math.max(0, Math.floor(ratio * bucketCount)));
    buckets[bIdx].push(item);
  }

  const perBucket = Math.ceil((limit - selected.size) / bucketCount);
  for (const bucket of buckets) {
    let taken = 0;
    for (const item of bucket) {
      if (selected.size >= limit || taken >= perBucket) break;
      selected.set(item.v.id, item.v);
      taken += 1;
    }
  }

  for (const item of scored) {
    if (selected.size >= limit) break;
    if (!selected.has(item.v.id)) selected.set(item.v.id, item.v);
  }

  return sortForDfs(Array.from(selected.values()));
}

/**
 * 複数ソート軸（おすすめ／狙い目ヒット／実質節約／合計運賃／遠回り最小／乗換最小／所要ロス最小）の
 * 各上位候補をバランスよくプーリングして最大 limit 件へ絞り込む。
 * フロント側で並び順を切り替えた際の優良候補取りこぼしを防止する。
 */
export function selectDiverseTopCandidates(
  candidates: SplitCandidate[],
  limit = 60
): SplitCandidate[] {
  const overheadOf = (c: SplitCandidate): number =>
    c.transfer_timing ? c.transfer_timing.total_overhead_minutes.avg_all_day : c.total_reentry_minutes;
  const compareByScore = (a: SplitCandidate, b: SplitCandidate): number =>
    b.score - a.score ||
    overheadOf(a) - overheadOf(b) ||
    a.detour_km - b.detour_km ||
    a.total_split_fare - b.total_split_fare;

  if (candidates.length <= limit) {
    return candidates.slice().sort(compareByScore);
  }

  const keyOf = (c: SplitCandidate): string => {
    if (c.legs.length === 0) return '';
    return (
      c.legs.map((l) => l.from_station_id).join('>') +
      '>' +
      c.legs[c.legs.length - 1].to_station_id
    );
  };
  const patternKeyOf = (c: SplitCandidate): string =>
    [
      c.stop_count,
      c.legs.map((l) => l.fare).join('-'),
      c.total_split_fare,
      c.target_hits,
      c.all_suica_ok ? 1 : 0,
      c.is_backtrack ? 1 : 0,
    ].join('|');

  const selected = new Map<string, SplitCandidate>();
  const takeFrom = (
    sorted: SplitCandidate[],
    quota: number,
    maxPerPattern = Number.POSITIVE_INFINITY
  ) => {
    let added = 0;
    const patternCounts = new Map<string, number>();
    const pass = (enforceCap: boolean) => {
      for (const cand of sorted) {
        if (selected.size >= limit || added >= quota) break;
        const k = keyOf(cand);
        if (selected.has(k)) continue;
        const pk = patternKeyOf(cand);
        const cnt = patternCounts.get(pk) || 0;
        if (enforceCap && cnt >= maxPerPattern) continue;
        selected.set(k, cand);
        patternCounts.set(pk, cnt + 1);
        added += 1;
      }
    };
    pass(Number.isFinite(maxPerPattern));
    if (added < quota && selected.size < limit && Number.isFinite(maxPerPattern)) {
      pass(false);
    }
  };

  const byScore = candidates.slice().sort(compareByScore);
  const hasTargetHits = candidates.some((c) => c.target_hits > 0);
  const byTargetHits = hasTargetHits
    ? candidates
        .slice()
        .sort(
          (a, b) =>
            b.target_hits - a.target_hits ||
            b.dominant_same_count - a.dominant_same_count ||
            compareByScore(a, b)
        )
    : [];
  const bySaving = candidates
    .slice()
    .sort((a, b) => a.effective_net_diff - b.effective_net_diff || a.total_split_fare - b.total_split_fare);
  const byTotalFare = candidates
    .slice()
    .sort((a, b) => a.total_split_fare - b.total_split_fare || a.effective_net_diff - b.effective_net_diff);
  const byDetour = candidates
    .slice()
    .sort((a, b) => a.detour_km - b.detour_km || b.score - a.score);
  const byStops = candidates
    .slice()
    .sort((a, b) => a.stop_count - b.stop_count || b.score - a.score);
  const byOverhead = candidates
    .slice()
    .sort((a, b) => {
      const oa = a.transfer_timing ? a.transfer_timing.total_overhead_minutes.current : a.total_reentry_minutes;
      const ob = b.transfer_timing ? b.transfer_timing.total_overhead_minutes.current : b.total_reentry_minutes;
      return oa - ob || b.score - a.score;
    });

  const q = (ratio: number) => Math.max(1, Math.round(limit * ratio));
  takeFrom(byScore, q(hasTargetHits ? 0.3 : 0.4), 2);
  if (hasTargetHits) {
    takeFrom(byTargetHits, q(0.18), 2);
  }
  takeFrom(bySaving, q(0.14), 2);
  takeFrom(byTotalFare, q(0.1), 2);
  takeFrom(byDetour, q(0.1), 2);
  takeFrom(byStops, q(0.08), 2);
  takeFrom(byOverhead, q(0.08), 2);
  takeFrom(byScore, limit - selected.size);

  return Array.from(selected.values()).sort(compareByScore);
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
    admin_token?: string;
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

// 多段分割・複数ターゲット運賃・ゾロ目回収対応の途中下車パズル探索API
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
  const targetSet = new Set<number>(rawTargets);

  // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:SPLIT_EXTRA_AND_STOPS]
  // APIは最大3回途中下車・許容上乗せ+500円まで対応済（UI上限は RankingUnlockPolicy で管理）。
  const rawMustStopIds = (c.req.query('mustStopIds') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => Boolean(s) && s !== from && s !== to && hasStation(s));
  const mustStopIds = Array.from(new Set(rawMustStopIds)).slice(0, 3);
  const mustStopSet = new Set<string>(mustStopIds);
  const requestedMaxStops = parseClampedInt(c.req.query('maxStops'), 2, 1, 3);
  const maxStops = Math.max(requestedMaxStops, mustStopIds.length);
  const maxExtra = parseClampedInt(c.req.query('maxExtra'), 100, 0, 500);
  // 【休眠パラメータメモ】[FUTURE_RANKING_HOOK:SPLIT_MODE_SWITCH] バックエンドは 'recovery'（狙い目・ゾロ目優先）と 'saving'（実質節約額優先）の
  // 2モードに対応済みだが、現行UIからは 'recovery' 固定送信＋フロント側ソートで並び替えている。
  // 将来、探索スコア自体を切り替える詳細モード（またはランキング解放機能）として復活可能。
  const mode = (c.req.query('mode') || 'recovery').trim();
  const suicaOnly = isTruthyQuery(c.req.query('suicaOnly'));
  const allowBacktrack = isTruthyQuery(c.req.query('allowBacktrack'));

  if (!hasStation(from) || !hasStation(to)) {
    return c.json({ error: 'station not found' }, 404);
  }

  const fromIdx = getStationIndex(from)!;
  const toIdx = getStationIndex(to)!;
  const fromSssp = getSssp(from);
  const toSssp = getSssp(to);
  if (!fromSssp || !toSssp) {
    return c.json({ directFare: null, candidates: [] });
  }

  const directBase = getPairBaseFromSssp(fromSssp, toIdx, false);
  if (!directBase) {
    return c.json({ directFare: null, candidates: [] });
  }

  const endpointVerifs = await getVerificationsForStations(c.env.DB, [from, to]);
  const directRow = overlayVerification(directBase, endpointVerifs.get(pairKey(from, to)));
  const directFare = directRow.ic_fare;

  const fareFromStart = new Map<string, FareDetail>();
  const fareToGoal = new Map<string, FareDetail>();
  const totalStations = getStationCount();

  for (let i = 0; i < totalStations; i++) {
    const sid = getStationByIndex(i).station_id;
    if (i !== fromIdx) {
      const bStart = getPairBaseFromSssp(fromSssp, i, false);
      if (bStart) {
        fareFromStart.set(sid, overlayVerification(bStart, endpointVerifs.get(pairKey(from, sid))));
      }
    }
    if (i !== toIdx) {
      const bGoal = getPairBaseFromSssp(toSssp, i, true);
      if (bGoal) {
        fareToGoal.set(sid, overlayVerification(bGoal, endpointVerifs.get(pairKey(sid, to))));
      }
    }
  }

  const directOpKm = directRow.suica.operating_km;
  const maxNormalTotalOpKm =
    mustStopSet.size > 0
      ? Math.max(directOpKm * 1.15 + 3.0, directOpKm * 1.6 + 15.0)
      : directOpKm * 1.15 + 3.0;
  const maxBacktrackTotalOpKm = directOpKm * 3.0 + 30.0;

  const viaStations: ViaStationCandidate[] = [];
  for (const [sid, rStart] of fareFromStart.entries()) {
    if (sid === from || sid === to) continue;
    const rGoal = fareToGoal.get(sid);
    if (!rGoal) continue;
    const isMustStop = mustStopSet.has(sid);
    if (!isMustStop && rStart.ic_fare + rGoal.ic_fare > directFare + maxExtra) continue;
    const fromOpKm = rStart.suica.operating_km;
    const toOpKm = rGoal.suica.operating_km;
    if (!isMustStop) {
      if (!allowBacktrack) {
        if (rStart.ic_fare > directFare || rGoal.ic_fare > directFare) continue;
        if (fromOpKm >= directOpKm || toOpKm >= directOpKm) continue;
        if (fromOpKm + toOpKm > maxNormalTotalOpKm) continue;
      } else {
        if (fromOpKm + toOpKm > maxBacktrackTotalOpKm) continue;
      }
    }
    viaStations.push({
      id: sid,
      fromFare: rStart.ic_fare,
      toFare: rGoal.ic_fare,
      suicaOk: rStart.suica.ok && rGoal.suica.ok,
      fromOpKm,
      toOpKm,
      isMajorHub: getStationMeta(sid)?.is_major_hub === 1,
    });
  }

  const prunedVia = selectPrunedViaStations({
    viaStations,
    directFare,
    directOpKm,
    targetSet,
    suicaOnly,
    limit: 48,
    pinnedIds: mustStopSet.size > 0 ? mustStopSet : undefined,
  });

  // 往復オプション有効時：発駅／着駅近傍の乗車回数稼ぎ用折り返し候補を抽出
  const pickRoundTripPivots = (
    fareMap: Map<string, FareDetail>,
    excludeIds: ReadonlySet<string>,
    maxPivotFare: number
  ): string[] => {
    if (!allowBacktrack || maxStops < 2 || maxPivotFare <= 0) return [];
    const list: Array<{ id: string; score: number; opKm: number }> = [];
    for (const [sid, detail] of fareMap.entries()) {
      if (excludeIds.has(sid)) continue;
      if (suicaOnly && !detail.suica.ok) continue;
      if (detail.ic_fare * 2 > maxPivotFare) continue;
      if (detail.suica.operating_km > 25) continue;
      const hitBonus = detail.suica.ok && targetSet.has(detail.ic_fare) ? 1000 : 0;
      const score = hitBonus - detail.ic_fare * 2 - detail.suica.operating_km * 10;
      list.push({ id: sid, score, opKm: detail.suica.operating_km });
    }
    list.sort((a, b) => b.score - a.score || a.opKm - b.opKm);
    return list.slice(0, 6).map((x) => x.id);
  };

  const startRoundTripPivots = pickRoundTripPivots(fareFromStart, new Set([from, to]), maxExtra);
  const goalRoundTripPivots = pickRoundTripPivots(fareToGoal, new Set([from, to]), maxExtra);

  const subVerifMap =
    maxStops >= 2 && prunedVia.length > 1
      ? await getVerificationsAmongStations(c.env.DB, prunedVia.map((v) => v.id))
      : new Map();

  const headwayStationIds = Array.from(
    new Set([
      ...prunedVia.map((v) => v.id),
      ...(allowBacktrack ? [from, to, ...startRoundTripPivots, ...goalRoundTripPivots] : []),
    ])
  );

  // 途中下車候補駅の運行間隔を一括取得（Phase 2: NTF RPC 実時刻表 / Phase 1: 路線別推定フォールバック）
  const headwayLookup = await fetchHeadwayLookup({
    ntf: c.env.NTF,
    stationIds: headwayStationIds,
    lines: getBundledLines(),
  });

  const localSsspMemo = new Map<string, SsspResult>();
  const legMemo = new Map<string, FareDetail | null>();
  const traceMemo = new Map<string, ShortestPathTrace | null>();

  const resolveLeg = (a: string, b: string): FareDetail | null => {
    if (a === b) return null;
    if (a === from) return fareFromStart.get(b) ?? null;
    if (b === to) return fareToGoal.get(a) ?? null;
    if (b === from) {
      const rev = fareFromStart.get(a);
      return rev ? { ...rev, from_station_id: a, to_station_id: b } : null;
    }
    if (a === to) {
      const rev = fareToGoal.get(b);
      return rev ? { ...rev, from_station_id: a, to_station_id: b } : null;
    }

    const dirKey = `${a}->${b}`;
    let cached = legMemo.get(dirKey);
    if (cached === undefined) {
      let ssspA = localSsspMemo.get(a);
      if (!ssspA) {
        const computed = getSssp(a);
        if (computed) {
          ssspA = computed;
          localSsspMemo.set(a, computed);
        }
      }
      const bIdx = getStationIndex(b);
      const base = ssspA && bIdx !== undefined ? getPairBaseFromSssp(ssspA, bIdx, false) : null;
      cached = base ? overlayVerification(base, subVerifMap.get(pairKey(a, b))) : null;
      legMemo.set(dirKey, cached);
    }
    return cached;
  };

  const resolveLegTrace = (a: string, b: string): ShortestPathTrace | null => {
    if (a === b) return null;
    const key = `${a}->${b}`;
    const cached = traceMemo.get(key);
    if (cached !== undefined) return cached;

    let tr: ShortestPathTrace | null = null;
    const aIdx = getStationIndex(a);
    const bIdx = getStationIndex(b);
    if (aIdx !== undefined && bIdx !== undefined) {
      if (a === from) {
        tr = getShortestPathTraceFromSssp(fromSssp, bIdx, false);
      } else if (b === to) {
        tr = getShortestPathTraceFromSssp(toSssp, aIdx, true);
      } else if (b === from) {
        tr = getShortestPathTraceFromSssp(fromSssp, aIdx, true);
      } else if (a === to) {
        tr = getShortestPathTraceFromSssp(toSssp, bIdx, false);
      } else {
        let ssspA = localSsspMemo.get(a);
        if (!ssspA) {
          const computed = getSssp(a);
          if (computed) {
            ssspA = computed;
            localSsspMemo.set(a, computed);
          }
        }
        if (ssspA) {
          tr = getShortestPathTraceFromSssp(ssspA, bIdx, false);
        }
      }
    }
    traceMemo.set(key, tr);
    return tr;
  };

  const resolveEdgeLine = (a: string, b: string, end: 'enter' | 'exit'): string | null => {
    const tr = resolveLegTrace(a, b);
    return tr ? (end === 'enter' ? tr.firstLineName : tr.lastLineName) : null;
  };

  const candidates: SplitCandidate[] = [];
  const seenPathKeys = new Set<string>();

  function evaluatePath(pathIds: string[]) {
    const pathKey = pathIds.join('>');
    if (seenPathKeys.has(pathKey)) return;
    seenPathKeys.add(pathKey);

    if (mustStopSet.size > 0) {
      for (const mId of mustStopSet) {
        let found = false;
        for (let i = 1; i < pathIds.length - 1; i++) {
          if (pathIds[i] === mId) {
            found = true;
            break;
          }
        }
        if (!found) return;
      }
    }

    const legs: LegDetail[] = [];
    let totalFare = 0;
    let totalOpKm = 0;
    let hasEdgeOverlap = false;
    let hasStationRevisit = false;
    const usedEdgeKeys = new Set<number>();
    const visitedStations = new Set<string>([pathIds[0]]);
    let targetHits = 0;
    let targetBonusSum = 0;
    let unverifiedCount = 0;
    let hasDiscrepancy = false;
    let allSuicaOk = true;
    let nonSuicaLegCount = 0;
    let suicaAreaCrossLegCount = 0;
    let totalReentryMinutes = 0;
    const fareFreq = new Map<number, number>();

    for (let i = 0; i < pathIds.length - 1; i++) {
      const a = pathIds[i];
      const b = pathIds[i + 1];
      const edge = resolveLeg(a, b);
      if (!edge) return;
      if (suicaOnly && !edge.suica.ok) return;

      const isHit = edge.suica.ok && targetSet.has(edge.ic_fare);
      if (isHit) {
        targetHits += 1;
        targetBonusSum += edge.ic_fare / 10;
      }
      if (edge.is_verified !== 1) unverifiedCount += 1;
      if (edge.discrepancy_reports > 0) hasDiscrepancy = true;
      if (!edge.suica.ok) allSuicaOk = false;
      if (edge.suica.has_non_suica) nonSuicaLegCount += 1;
      if (edge.suica.crosses_area) suicaAreaCrossLegCount += 1;

      if (i > 0) {
        // 【将来のランキング構想の名残】[FUTURE_RANKING_HOOK:REENTRY_COMMUNITY] 駅ごとの改札往復時間（reentry_minutes、未登録時は一律4分）
        totalReentryMinutes += getStationMeta(a)?.reentry_minutes ?? 4;
      }

      if (edge.suica.ok) {
        fareFreq.set(edge.ic_fare, (fareFreq.get(edge.ic_fare) || 0) + 1);
      }
      if (visitedStations.has(b)) hasStationRevisit = true;
      visitedStations.add(b);

      const trace = resolveLegTrace(a, b);
      if (trace) {
        for (const ek of trace.edgeKeys) {
          if (usedEdgeKeys.has(ek)) {
            hasEdgeOverlap = true;
          } else {
            usedEdgeKeys.add(ek);
          }
        }
      }

      totalOpKm += edge.suica.operating_km;
      totalFare += edge.ic_fare;

      legs.push({
        from_station_id: a,
        from_station_name: getStationMeta(a)?.station_name || a,
        to_station_id: b,
        to_station_name: getStationMeta(b)?.station_name || b,
        fare: edge.ic_fare,
        fare_category: edge.fare_category,
        is_verified: edge.is_verified,
        verified_at: edge.verified_at,
        verification_source: edge.verification_source,
        discrepancy_reports: edge.discrepancy_reports,
        is_target_hit: isHit,
        suica: edge.suica,
      });
    }

    const diffFromDirect = totalFare - directFare;
    if (diffFromDirect > maxExtra) return;

    const roundedTotalOpKm = Math.round(totalOpKm * 10) / 10;
    const detourKm = Math.round(Math.max(0, totalOpKm - directOpKm) * 10) / 10;
    const isBacktrack = hasEdgeOverlap || hasStationRevisit || totalOpKm > maxNormalTotalOpKm;
    if (!allowBacktrack && isBacktrack) return;
    if (allowBacktrack && totalOpKm > maxBacktrackTotalOpKm) return;

    let dominantSameFare: number | null = null;
    let dominantSameCount = 1;
    let sameBonusSum = 0;
    for (const [f, cnt] of fareFreq.entries()) {
      if (cnt >= 2) {
        sameBonusSum += (f / 10) * cnt;
        if (cnt > dominantSameCount || (cnt === dominantSameCount && f > (dominantSameFare || 0))) {
          dominantSameCount = cnt;
          dominantSameFare = f;
        }
      }
    }

    const bonusEquivalent = Math.round(
      targetSet.size > 0 ? targetBonusSum : dominantSameCount >= 2 ? sameBonusSum : 0
    );
    const effectiveNetFare = totalFare - bonusEquivalent;
    const effectiveNetDiff = effectiveNetFare - directFare;

    let viaHubCount = 0;
    for (let i = 1; i < pathIds.length - 1; i++) {
      if (getStationMeta(pathIds[i])?.is_major_hub === 1) viaHubCount += 1;
    }
    const transferTiming = computeSplitTransferTiming({
      pathIds,
      lookup: headwayLookup,
      getStationMeta,
      resolveEdgeLine,
    });
    const hubTieBreak = viaHubCount * 2;

    let score = 0;
    const detourPenalty = Math.round(detourKm * 2);
    if (mode === 'saving') {
      score =
        -effectiveNetDiff * 10 +
        targetHits * 40 +
        (dominantSameCount >= 2 ? dominantSameCount * 15 : 0) -
        (legs.length - 1) * 5 -
        detourPenalty +
        hubTieBreak;
    } else {
      score =
        targetHits * 1000 +
        (dominantSameCount >= 2 ? dominantSameCount * 220 : 0) -
        effectiveNetDiff * 4 -
        (legs.length - 1) * 12 -
        detourPenalty +
        hubTieBreak;
    }

    candidates.push({
      legs,
      stop_count: legs.length - 1,
      target_hits: targetHits,
      same_fare_pairs: dominantSameCount >= 2 ? dominantSameCount : 0,
      dominant_same_fare: dominantSameFare,
      dominant_same_count: dominantSameCount,
      total_split_fare: totalFare,
      diff_from_direct: diffFromDirect,
      repeat_bonus_equivalent: bonusEquivalent,
      effective_net_fare: effectiveNetFare,
      effective_net_diff: effectiveNetDiff,
      all_verified: unverifiedCount === 0,
      unverified_count: unverifiedCount,
      has_discrepancy: hasDiscrepancy,
      all_suica_ok: allSuicaOk,
      non_suica_leg_count: nonSuicaLegCount,
      suica_area_cross_leg_count: suicaAreaCrossLegCount,
      total_reentry_minutes: totalReentryMinutes,
      total_operating_km: roundedTotalOpKm,
      detour_km: detourKm,
      is_backtrack: isBacktrack,
      transfer_timing: transferTiming,
      score,
    });
  }

  function dfs(
    currentIdx: number,
    pathIds: string[],
    accFare: number,
    prevGoalFare: number,
    prevFromOpKm: number,
    prevGoalOpKm: number
  ) {
    if (pathIds.length >= 2) {
      evaluatePath([...pathIds, to]);
    }
    const usedStops = pathIds.length - 1;
    if (usedStops >= maxStops) return;
    if (mustStopSet.size > 0) {
      let remainingMust = 0;
      for (const mId of mustStopSet) {
        if (!pathIds.includes(mId)) remainingMust += 1;
      }
      if (remainingMust > maxStops - usedStops) return;
    }

    const prevId = pathIds[pathIds.length - 1];
    for (let nextIdx = currentIdx + 1; nextIdx < prunedVia.length; nextIdx++) {
      const nextNode = prunedVia[nextIdx];
      const nextFromKm = nextNode.fromOpKm ?? 0;
      const nextGoalKm = nextNode.toOpKm ?? 0;
      const involvesMustStop = mustStopSet.has(nextNode.id) || mustStopSet.has(prevId);
      if (!involvesMustStop) {
        if (!allowBacktrack) {
          if (nextNode.toFare > prevGoalFare) continue;
          if (nextGoalKm >= prevGoalOpKm || nextFromKm <= prevFromOpKm) continue;
        } else {
          if (nextNode.toFare > prevGoalFare) continue;
        }
      }
      const edge = resolveLeg(prevId, nextNode.id);
      if (!edge) continue;
      if (suicaOnly && !edge.suica.ok) continue;
      if (accFare + edge.ic_fare + nextNode.toFare > directFare + maxExtra) continue;

      pathIds.push(nextNode.id);
      dfs(nextIdx, pathIds, accFare + edge.ic_fare, nextNode.toFare, nextFromKm, nextGoalKm);
      pathIds.pop();
    }
  }

  dfs(-1, [from], 0, directFare, 0, directOpKm);

  // 必須途中下車駅の順不同保証：必須駅のみの全順列（最大3!=6通り）を直接評価
  if (mustStopIds.length >= 1) {
    const permuteMustStops = (items: string[]): string[][] => {
      if (items.length <= 1) return [items];
      const out: string[][] = [];
      for (let i = 0; i < items.length; i++) {
        const rest = items.filter((_, idx) => idx !== i);
        for (const p of permuteMustStops(rest)) {
          out.push([items[i], ...p]);
        }
      }
      return out;
    };
    for (const perm of permuteMustStops(mustStopIds)) {
      evaluatePath([from, ...perm, to]);
    }
  }

  // 往復オプション有効時：同一区間往復を組み込んだ乗車回数稼ぎ候補を追加生成
  if (allowBacktrack && maxStops >= 2) {
    for (const pId of startRoundTripPivots) {
      evaluatePath([from, pId, from, to]);
    }
    for (const qId of goalRoundTripPivots) {
      evaluatePath([from, to, qId, to]);
    }
    if (maxStops >= 3 && startRoundTripPivots.length > 0) {
      const singleStopSeed = prunedVia
        .filter((v) => v.fromFare + v.toFare < directFare + maxExtra)
        .slice(0, 4);
      for (const pId of startRoundTripPivots.slice(0, 3)) {
        for (const mid of singleStopSeed) {
          if (mid.id === pId) continue;
          evaluatePath([from, pId, from, mid.id, to]);
        }
      }
    }
  }

  const topCandidates = selectDiverseTopCandidates(candidates, 60);
  const segCache = new Map<string, ReturnType<typeof getSuicaSegmentsForPair>>();
  const getCachedSegments = (a: string, b: string) => {
    const k = a + '>' + b;
    if (segCache.has(k)) return segCache.get(k);
    const segs = getSuicaSegmentsForPair(a, b);
    segCache.set(k, segs);
    return segs;
  };
  for (const cand of topCandidates) {
    if (cand.all_suica_ok) continue;
    cand.legs = cand.legs.map((leg) => {
      if (leg.suica.ok) return leg;
      const segs = getCachedSegments(leg.from_station_id, leg.to_station_id);
      return segs && segs.length > 0
        ? { ...leg, suica: { ...leg.suica, segments: segs } }
        : leg;
    });
  }
  const directSuicaOut = !directRow.suica.ok
    ? { ...directRow.suica, segments: getCachedSegments(from, to) }
    : directRow.suica;

  return c.json({
    from,
    to,
    directFare,
    directOperatingKm: Math.round(directOpKm * 10) / 10,
    directVerified: directRow.is_verified,
    directVerifiedAt: directRow.verified_at,
    directDiscrepancyReports: directRow.discrepancy_reports,
    directSuica: directSuicaOut,
    suicaOnly,
    allowBacktrack,
    fareRevision: directRow.fare_revision,
    targetFares: Array.from(targetSet),
    mustStopIds,
    maxStops,
    maxExtra,
    candidates: topCandidates,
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