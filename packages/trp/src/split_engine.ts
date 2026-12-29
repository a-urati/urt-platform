import { pairKey } from './fare_rules.ts';
import {
  getBundledLines,
  getPairBaseFromSssp,
  getShortestPathTraceFromSssp,
  getSuicaSegmentsForPair,
  getSssp,
  getStationByIndex,
  getStationCount,
  getStationIndex,
  getStationMeta,
  hasStation,
  overlayVerification,
  type FareDetail,
  type ShortestPathTrace,
  type SsspResult,
} from './graph.ts';
import {
  computeSplitTransferTiming,
  fetchHeadwayLookup,
  type HeadwayLookup,
} from './headway.ts';
import {
  getVerificationsAmongStations,
  getVerificationsForStations,
} from './verifier.ts';

import type { LegDetail, NtfRpcStub, SplitCandidate, SuicaEligibility } from './types.ts';

export interface ViaStationCandidate {
  id: string;
  fromFare: number;
  toFare: number;
  suicaOk: boolean;
  fromOpKm?: number;
  toOpKm?: number;
  isMajorHub?: boolean;
}

export interface StrictRelaxedHint {
  stop_count: number;
  total_split_fare: number;
  diff_from_direct: number;
  target_hits: number;
  non_target_fares: number[];
  total_overhead_minutes_current: number;
  legs: Array<{
    from_station_id: string;
    from_station_name: string;
    to_station_id: string;
    to_station_name: string;
    fare: number;
    is_target_hit: boolean;
  }>;
}

export interface SplitSearchParams {
  db: D1Database;
  ntf?: NtfRpcStub;
  from: string;
  to: string;
  targetFares: number[];
  strictTargetOnly?: boolean;
  mustStopIds?: string[];
  maxStops?: number;
  maxExtra?: number;
  mode?: string;
  suicaOnly?: boolean;
  allowBacktrack?: boolean;
  sharedHeadwayLookup?: HeadwayLookup;
  candidateLimit?: number;
  includeStrictHints?: boolean;
  excludeStationIds?: string[];
  includeExactOptions?: boolean;
}

export interface ExactFareSplitOption {
  fare: number;
  hit_count: number;
  stop_count: number;
  total_split_fare: number;
  diff_from_direct: number;
  is_preferred: boolean;
  candidate: SplitCandidate;
}

export interface SplitSearchResult {
  notFound?: boolean;
  from: string;
  to: string;
  directFare: number | null;
  directOperatingKm?: number;
  directVerified?: number;
  directVerifiedAt?: string | null;
  directDiscrepancyReports?: number;
  directSuica?: SuicaEligibility;
  directMatchesTarget?: boolean;
  suicaOnly?: boolean;
  allowBacktrack?: boolean;
  strictTargetOnly?: boolean;
  fareRevision?: string;
  targetFares?: number[];
  mustStopIds?: string[];
  excludeStationIds?: string[];
  maxStops?: number;
  maxExtra?: number;
  exactOptions?: ExactFareSplitOption[];
  candidates: SplitCandidate[];
  strictRelaxedHints?: StrictRelaxedHint[];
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
  strictTargetOnly?: boolean;
}): ViaStationCandidate[] {
  const {
    viaStations,
    directFare,
    directOpKm,
    targetSet,
    suicaOnly,
    limit = 48,
    pinnedIds,
    strictTargetOnly = false,
  } = params;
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
    const fromHit = targetSet.has(v.fromFare);
    const toHit = targetSet.has(v.toFare);
    if (v.suicaOk) {
      if (strictTargetOnly && targetSet.size > 0) {
        if (fromHit && toHit) score += 3000;
        else if (fromHit || toHit) score += 1400;
      } else {
        if (fromHit) score += 1000;
        if (toHit) score += 1000;
      }
      if (v.fromFare === v.toFare) score += 450;
    } else {
      if (strictTargetOnly && targetSet.size > 0) {
        if (fromHit && toHit) score += 1800;
        else if (fromHit || toHit) score += 600;
      }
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

/**
 * 多段分割・複数ターゲット運賃・ゾロ目回収・指定運賃帯のみ厳密モード対応の分割探索エンジン。
 * /api/split および路線運賃帯分析から共通利用する。
 */
export async function runSplitSearch(params: SplitSearchParams): Promise<SplitSearchResult> {
  const {
    db,
    ntf,
    from,
    to,
    mode = 'recovery',
    suicaOnly = false,
    allowBacktrack = false,
    sharedHeadwayLookup,
    candidateLimit = 60,
    includeStrictHints = true,
    includeExactOptions = false,
  } = params;

  const targetSet = new Set<number>(
    params.targetFares.filter((n) => Number.isFinite(n) && n > 0)
  );
  const strictTargetOnly = Boolean(params.strictTargetOnly) && targetSet.size > 0;

  // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:SPLIT_EXTRA_AND_STOPS]
  // APIは最大3回途中下車・許容上乗せ+500円まで対応済（UI上限は RankingUnlockPolicy で管理）。
  const rawMustStopIds = (params.mustStopIds || []).filter(
    (s) => Boolean(s) && s !== from && s !== to && hasStation(s)
  );
  const mustStopIds = Array.from(new Set(rawMustStopIds)).slice(0, 3);
  const mustStopSet = new Set<string>(mustStopIds);
  const rawExcludeIds = (params.excludeStationIds || [])
    .map((s) => (typeof s === 'string' ? s.trim() : ''))
    .filter((s) => Boolean(s) && s !== from && s !== to && !mustStopSet.has(s) && hasStation(s));
  const excludeIdsRev: string[] = [];
  const excludeSeen = new Set<string>();
  for (let i = rawExcludeIds.length - 1; i >= 0 && excludeIdsRev.length < 30; i--) {
    const sid = rawExcludeIds[i];
    if (!excludeSeen.has(sid)) {
      excludeSeen.add(sid);
      excludeIdsRev.push(sid);
    }
  }
  const excludeStationIds = excludeIdsRev.reverse();
  const excludeSet = new Set<string>(excludeStationIds);
  const shouldBuildExactOptions = Boolean(includeExactOptions) && !strictTargetOnly;
  const requestedMaxStops = Math.min(3, Math.max(1, Math.trunc(params.maxStops ?? 2)));
  const maxStops = Math.max(requestedMaxStops, mustStopIds.length);
  const maxExtra = Math.min(500, Math.max(0, Math.trunc(params.maxExtra ?? 100)));

  if (!hasStation(from) || !hasStation(to)) {
    return { notFound: true, from, to, directFare: null, candidates: [] };
  }

  const fromIdx = getStationIndex(from)!;
  const toIdx = getStationIndex(to)!;
  const fromSssp = getSssp(from);
  const toSssp = getSssp(to);
  if (!fromSssp || !toSssp) {
    return { from, to, directFare: null, candidates: [] };
  }

  const directBase = getPairBaseFromSssp(fromSssp, toIdx, false);
  if (!directBase) {
    return { from, to, directFare: null, candidates: [] };
  }

  const endpointVerifs = await getVerificationsForStations(db, [from, to]);
  const directRow = overlayVerification(directBase, endpointVerifs.get(pairKey(from, to)));
  const directFare = directRow.ic_fare;
  const directMatchesTarget =
    targetSet.size > 0 && targetSet.has(directFare) && (!suicaOnly || directRow.suica.ok);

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
  const strictExactPins = new Set<string>();
  const exact2ByFare = new Map<number, Array<{ id: string; opKmSum: number; isHub: boolean }>>();
  const exactBudget = directFare + maxExtra;
  for (const [sid, rStart] of fareFromStart.entries()) {
    if (sid === from || sid === to) continue;
    const rGoal = fareToGoal.get(sid);
    if (!rGoal) continue;
    const isMustStop = mustStopSet.has(sid);
    if (excludeSet.has(sid) && !isMustStop) continue;
    if (!isMustStop && rStart.ic_fare + rGoal.ic_fare > exactBudget) continue;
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
    const isHub = getStationMeta(sid)?.is_major_hub === 1;
    const bothSuicaOk = rStart.suica.ok && rGoal.suica.ok;
    if (
      shouldBuildExactOptions &&
      mustStopSet.size === 0 &&
      bothSuicaOk &&
      rStart.ic_fare === rGoal.ic_fare &&
      rStart.ic_fare * 2 <= exactBudget
    ) {
      const list = exact2ByFare.get(rStart.ic_fare) || [];
      list.push({ id: sid, opKmSum: fromOpKm + toOpKm, isHub });
      exact2ByFare.set(rStart.ic_fare, list);
    }
    if (
      strictTargetOnly &&
      strictExactPins.size < 20 &&
      targetSet.has(rStart.ic_fare) &&
      targetSet.has(rGoal.ic_fare) &&
      (!suicaOnly || bothSuicaOk)
    ) {
      strictExactPins.add(sid);
    }
    viaStations.push({
      id: sid,
      fromFare: rStart.ic_fare,
      toFare: rGoal.ic_fare,
      suicaOk: bothSuicaOk,
      fromOpKm,
      toOpKm,
      isMajorHub: isHub,
    });
  }

  const combinedPins =
    mustStopSet.size > 0 || strictExactPins.size > 0
      ? new Set<string>([...mustStopSet, ...strictExactPins])
      : undefined;

  const prunedVia = selectPrunedViaStations({
    viaStations,
    directFare,
    directOpKm,
    targetSet,
    suicaOnly,
    limit: 48,
    pinnedIds: combinedPins,
    strictTargetOnly,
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
      if (strictTargetOnly && !targetSet.has(detail.ic_fare)) continue;
      if (detail.ic_fare * 2 > maxPivotFare) continue;
      if (detail.suica.operating_km > 25) continue;
      const hitBonus = detail.suica.ok && targetSet.has(detail.ic_fare) ? 1000 : 0;
      const score = hitBonus - detail.ic_fare * 2 - detail.suica.operating_km * 10;
      list.push({ id: sid, score, opKm: detail.suica.operating_km });
    }
    list.sort((a, b) => b.score - a.score || a.opKm - b.opKm);
    return list.slice(0, 6).map((x) => x.id);
  };

  const pivotExcludeSet = new Set<string>([from, to, ...excludeSet]);
  const startRoundTripPivots = pickRoundTripPivots(fareFromStart, pivotExcludeSet, maxExtra);
  const goalRoundTripPivots = pickRoundTripPivots(fareToGoal, pivotExcludeSet, maxExtra);

  const prunedViaIdSet = new Set<string>(prunedVia.map((v) => v.id));
  const exact2SeedEntries: Array<{ fare: number; id: string }> = [];
  if (shouldBuildExactOptions && mustStopSet.size === 0 && exact2ByFare.size > 0) {
    const rankedExact2 = Array.from(exact2ByFare.entries())
      .map(([fare, list]) => {
        const sorted = list
          .slice()
          .sort((a, b) => (a.opKmSum - (a.isHub ? 0.5 : 0)) - (b.opKmSum - (b.isHub ? 0.5 : 0)));
        return { fare, nodes: sorted };
      })
      .sort((a, b) => {
        const aPref = targetSet.has(a.fare) ? 1 : 0;
        const bPref = targetSet.has(b.fare) ? 1 : 0;
        if (aPref !== bPref) return bPref - aPref;
        const aNet = a.fare * 2 - Math.round((a.fare / 10) * 2);
        const bNet = b.fare * 2 - Math.round((b.fare / 10) * 2);
        if (aNet !== bNet) return aNet - bNet;
        return a.nodes[0].opKmSum - b.nodes[0].opKmSum;
      });
    for (const entry of rankedExact2.slice(0, 8)) {
      const keep = targetSet.has(entry.fare) ? 3 : 2;
      for (const node of entry.nodes.slice(0, keep)) {
        exact2SeedEntries.push({ fare: entry.fare, id: node.id });
      }
    }
  }

  // 2区間予算で足切りしない 3区間（F×3）同一運賃シード（順方向コリドー＋単調進行＋運賃別クォータ）
  const exact3PairPlan: Array<{ fare: number; s1: string; s2: string }> = [];
  const exact3ExtraVerifIds = new Set<string>();
  if (shouldBuildExactOptions && mustStopSet.size === 0 && maxStops >= 2) {
    type CorridorNode = { id: string; fromOpKm: number; toOpKm: number; isHub: boolean };
    const fromByFare = new Map<number, CorridorNode[]>();
    const toByFare = new Map<number, CorridorNode[]>();
    for (const [sid, rStart] of fareFromStart.entries()) {
      if (sid === from || sid === to || excludeSet.has(sid)) continue;
      const rGoal = fareToGoal.get(sid);
      if (!rGoal) continue;
      const fromOpKm = rStart.suica.operating_km;
      const toOpKm = rGoal.suica.operating_km;
      if (!allowBacktrack) {
        if (fromOpKm >= directOpKm || toOpKm >= directOpKm) continue;
        if (fromOpKm + toOpKm > maxNormalTotalOpKm) continue;
      } else if (fromOpKm + toOpKm > maxBacktrackTotalOpKm) {
        continue;
      }
      const isHub = getStationMeta(sid)?.is_major_hub === 1;
      const node: CorridorNode = { id: sid, fromOpKm, toOpKm, isHub };
      if (
        rStart.suica.ok &&
        rStart.ic_fare * 3 <= exactBudget &&
        (allowBacktrack || rStart.ic_fare <= directFare)
      ) {
        const list = fromByFare.get(rStart.ic_fare) || [];
        list.push(node);
        fromByFare.set(rStart.ic_fare, list);
      }
      if (
        rGoal.suica.ok &&
        rGoal.ic_fare * 3 <= exactBudget &&
        (allowBacktrack || rGoal.ic_fare <= directFare)
      ) {
        const list = toByFare.get(rGoal.ic_fare) || [];
        list.push(node);
        toByFare.set(rGoal.ic_fare, list);
      }
    }

    const commonFares = Array.from(fromByFare.keys())
      .filter((f) => {
        const goalsAll = toByFare.get(f);
        if (!goalsAll || goalsAll.length === 0) return false;
        if (allowBacktrack) return true;
        const startsAll = fromByFare.get(f)!;
        let maxS1 = 0;
        for (const n of startsAll) if (n.fromOpKm > maxS1) maxS1 = n.fromOpKm;
        let maxS2 = 0;
        for (const n of goalsAll) if (n.toOpKm > maxS2) maxS2 = n.toOpKm;
        return maxS1 + maxS2 + Math.max(maxS1, maxS2) * 1.25 >= directOpKm;
      })
      .sort((a, b) => {
        const aPref = targetSet.has(a) ? 1 : 0;
        const bPref = targetSet.has(b) ? 1 : 0;
        if (aPref !== bPref) return bPref - aPref;
        return a - b;
      });

    const idealLegKm = directOpKm / 3;
    const opKmLimit = allowBacktrack ? maxBacktrackTotalOpKm : maxNormalTotalOpKm;
    const pickStarts = (list: CorridorNode[], count: number) =>
      list
        .slice()
        .sort((a, b) => (Math.abs(a.fromOpKm - idealLegKm) - (a.isHub ? 0.5 : 0)) - (Math.abs(b.fromOpKm - idealLegKm) - (b.isHub ? 0.5 : 0)))
        .slice(0, count);
    const pickGoals = (list: CorridorNode[], count: number) =>
      list
        .slice()
        .sort((a, b) => (Math.abs(a.toOpKm - idealLegKm) - (a.isHub ? 0.5 : 0)) - (Math.abs(b.toOpKm - idealLegKm) - (b.isHub ? 0.5 : 0)))
        .slice(0, count);

    for (const f of commonFares.slice(0, 3)) {
      const starts = pickStarts(fromByFare.get(f)!, 3);
      const goals = pickGoals(toByFare.get(f)!, 3);
      for (const s1Node of starts) {
        for (const s2Node of goals) {
          if (s1Node.id === s2Node.id) continue;
          if (!allowBacktrack) {
            if (s1Node.fromOpKm >= s2Node.fromOpKm || s1Node.toOpKm <= s2Node.toOpKm) continue;
            if (s1Node.fromOpKm + s2Node.toOpKm >= opKmLimit * 0.9) continue;
          } else if (s1Node.fromOpKm + s2Node.toOpKm >= opKmLimit) {
            continue;
          }
          if (!prunedViaIdSet.has(s1Node.id) || !prunedViaIdSet.has(s2Node.id)) {
            const need1 = exact3ExtraVerifIds.has(s1Node.id) ? 0 : 1;
            const need2 = exact3ExtraVerifIds.has(s2Node.id) ? 0 : 1;
            if (exact3ExtraVerifIds.size + need1 + need2 > 24) continue;
            exact3ExtraVerifIds.add(s1Node.id);
            exact3ExtraVerifIds.add(s2Node.id);
          }
          exact3PairPlan.push({ fare: f, s1: s1Node.id, s2: s2Node.id });
        }
      }
    }
  }

  const subVerifMap =
    maxStops >= 2 && prunedVia.length > 1
      ? await getVerificationsAmongStations(db, prunedVia.map((v) => v.id))
      : new Map();
  if (exact3ExtraVerifIds.size >= 2) {
    const extraVerifMap = await getVerificationsAmongStations(db, Array.from(exact3ExtraVerifIds));
    for (const [k, v] of extraVerifMap.entries()) {
      subVerifMap.set(k, v);
    }
  }

  const exactSeedStationIds: string[] = [
    ...exact2SeedEntries.map((x) => x.id),
    ...exact3PairPlan.flatMap((p) => [p.s1, p.s2]),
  ];

  const headwayStationIds = Array.from(
    new Set([
      ...prunedVia.map((v) => v.id),
      ...exactSeedStationIds,
      ...(allowBacktrack ? [from, to, ...startRoundTripPivots, ...goalRoundTripPivots] : []),
    ])
  );

  // 途中下車候補駅の運行間隔を一括取得（Phase 2: NTF RPC 実時刻表 / Phase 1: 路線別推定フォールバック）
  const headwayLookup =
    sharedHeadwayLookup ??
    (await fetchHeadwayLookup({
      ntf,
      stationIds: headwayStationIds,
      lines: getBundledLines(),
    }));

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

  const runSearchPass = (
    maxNonTargetLegs: number | null,
    passOpts?: { onlyExactPaths?: string[][] }
  ): SplitCandidate[] => {
    const passCandidates: SplitCandidate[] = [];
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
      let nonTargetLegs = 0;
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
        const matchesFare = targetSet.has(edge.ic_fare);
        if (maxNonTargetLegs !== null) {
          const legQualified = suicaOnly ? isHit : matchesFare;
          if (!legQualified) {
            nonTargetLegs += 1;
            if (nonTargetLegs > maxNonTargetLegs) return;
          }
        }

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

      // 緩和ヒント時は少なくとも1区間は指定運賃帯ヒットを要求
      if (maxNonTargetLegs !== null && maxNonTargetLegs > 0 && targetHits === 0) return;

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

      passCandidates.push({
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
      prevGoalOpKm: number,
      usedNonTargetLegs: number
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
        let nextNonTarget = usedNonTargetLegs;
        if (maxNonTargetLegs !== null) {
          const edgeQualified = suicaOnly
            ? edge.suica.ok && targetSet.has(edge.ic_fare)
            : targetSet.has(edge.ic_fare);
          if (!edgeQualified) {
            nextNonTarget += 1;
            if (nextNonTarget > maxNonTargetLegs) continue;
          }
        }
        if (accFare + edge.ic_fare + nextNode.toFare > directFare + maxExtra) continue;

        pathIds.push(nextNode.id);
        dfs(
          nextIdx,
          pathIds,
          accFare + edge.ic_fare,
          nextNode.toFare,
          nextFromKm,
          nextGoalKm,
          nextNonTarget
        );
        pathIds.pop();
      }
    }

    if (passOpts?.onlyExactPaths) {
      for (const pathIds of passOpts.onlyExactPaths) {
        evaluatePath(pathIds);
      }
      return passCandidates;
    }

    dfs(-1, [from], 0, directFare, 0, directOpKm, 0);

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

    return passCandidates;
  };

  const candidates = runSearchPass(strictTargetOnly ? 0 : null);
  let strictRelaxedHints: StrictRelaxedHint[] | undefined;

  if (strictTargetOnly && candidates.length === 0 && includeStrictHints) {
    const relaxedPool = runSearchPass(1);
    if (relaxedPool.length > 0) {
      const topRelaxed = selectDiverseTopCandidates(relaxedPool, 3);
      strictRelaxedHints = topRelaxed.map((c) => ({
        stop_count: c.stop_count,
        total_split_fare: c.total_split_fare,
        diff_from_direct: c.diff_from_direct,
        target_hits: c.target_hits,
        non_target_fares: c.legs
          .filter((l) => !targetSet.has(l.fare))
          .map((l) => l.fare),
        total_overhead_minutes_current: c.transfer_timing
          ? c.transfer_timing.total_overhead_minutes.current
          : c.total_reentry_minutes,
        legs: c.legs.map((l) => ({
          from_station_id: l.from_station_id,
          from_station_name: l.from_station_name,
          to_station_id: l.to_station_id,
          to_station_name: l.to_station_name,
          fare: l.fare,
          is_target_hit: l.is_target_hit,
        })),
      }));
    }
  }

  let exactOptions: ExactFareSplitOption[] | undefined;
  if (shouldBuildExactOptions) {
    const isExactCandidate = (cand: SplitCandidate): boolean => {
      if (cand.legs.length < 2) return false;
      if (!cand.all_suica_ok) return false;
      const f0 = cand.legs[0].fare;
      if (!(f0 > 0)) return false;
      return cand.legs.every((l) => l.fare === f0);
    };
    const existingKeys = new Set<string>(
      candidates.map((cand) => [from, ...cand.legs.map((l) => l.to_station_id)].join('>'))
    );
    const extraExactPaths: string[][] = [];
    const seenExtraKeys = new Set<string>();
    const enqueueExactPath = (pathIds: string[]) => {
      const key = pathIds.join('>');
      if (existingKeys.has(key) || seenExtraKeys.has(key)) return;
      seenExtraKeys.add(key);
      extraExactPaths.push(pathIds);
    };
    for (const e2 of exact2SeedEntries) {
      enqueueExactPath([from, e2.id, to]);
    }
    for (const p3 of exact3PairPlan) {
      enqueueExactPath([from, p3.s1, p3.s2, to]);
    }
    const extraExactCandidates =
      extraExactPaths.length > 0
        ? runSearchPass(null, { onlyExactPaths: extraExactPaths })
        : [];
    const getOverhead = (cand: SplitCandidate) =>
      cand.transfer_timing ? cand.transfer_timing.total_overhead_minutes.current : cand.total_reentry_minutes;
    const getExactNetDiff = (cand: SplitCandidate) =>
      cand.total_split_fare - Math.round((cand.legs[0].fare / 10) * cand.legs.length) - directFare;
    const isBetterExact = (next: SplitCandidate, prev: SplitCandidate): boolean => {
      const nextNet = getExactNetDiff(next);
      const prevNet = getExactNetDiff(prev);
      if (nextNet !== prevNet) return nextNet < prevNet;
      if (next.legs.length !== prev.legs.length) return next.legs.length > prev.legs.length;
      if (next.total_operating_km !== prev.total_operating_km) return next.total_operating_km < prev.total_operating_km;
      return getOverhead(next) < getOverhead(prev);
    };
    const exactByFare = new Map<number, SplitCandidate>();
    for (const cand of [...candidates, ...extraExactCandidates]) {
      if (!isExactCandidate(cand)) continue;
      const f = cand.legs[0].fare;
      const prev = exactByFare.get(f);
      if (!prev || isBetterExact(cand, prev)) {
        exactByFare.set(f, cand);
      }
    }
    exactOptions = Array.from(exactByFare.entries())
      .map(([fare, candidate]) => ({
        fare,
        hit_count: candidate.legs.length,
        stop_count: candidate.stop_count,
        total_split_fare: candidate.total_split_fare,
        diff_from_direct: candidate.diff_from_direct,
        is_preferred: targetSet.has(fare),
        candidate,
      }))
      .sort((a, b) => {
        if (a.is_preferred !== b.is_preferred) return a.is_preferred ? -1 : 1;
        const aNet = getExactNetDiff(a.candidate);
        const bNet = getExactNetDiff(b.candidate);
        if (aNet !== bNet) return aNet - bNet;
        if (a.hit_count !== b.hit_count) return b.hit_count - a.hit_count;
        return a.candidate.total_operating_km - b.candidate.total_operating_km;
      })
      .slice(0, 6);
  }

  const topCandidates = selectDiverseTopCandidates(candidates, candidateLimit);
  const segCache = new Map<string, ReturnType<typeof getSuicaSegmentsForPair>>();
  const getCachedSegments = (a: string, b: string) => {
    const k = a + '>' + b;
    if (segCache.has(k)) return segCache.get(k);
    const segs = getSuicaSegmentsForPair(a, b);
    segCache.set(k, segs);
    return segs;
  };
  const attachSuicaSegments = (cand: SplitCandidate) => {
    if (cand.all_suica_ok) return;
    cand.legs = cand.legs.map((leg) => {
      if (leg.suica.ok) return leg;
      const segs = getCachedSegments(leg.from_station_id, leg.to_station_id);
      return segs && segs.length > 0
        ? { ...leg, suica: { ...leg.suica, segments: segs } }
        : leg;
    });
  };
  for (const cand of topCandidates) {
    attachSuicaSegments(cand);
  }
  if (exactOptions) {
    for (const opt of exactOptions) {
      attachSuicaSegments(opt.candidate);
    }
  }
  const directSuicaOut = !directRow.suica.ok
    ? { ...directRow.suica, segments: getCachedSegments(from, to) }
    : directRow.suica;

  return {
    from,
    to,
    directFare,
    directOperatingKm: Math.round(directOpKm * 10) / 10,
    directVerified: directRow.is_verified,
    directVerifiedAt: directRow.verified_at,
    directDiscrepancyReports: directRow.discrepancy_reports,
    directSuica: directSuicaOut,
    directMatchesTarget,
    suicaOnly,
    allowBacktrack,
    strictTargetOnly,
    fareRevision: directRow.fare_revision,
    targetFares: Array.from(targetSet),
    mustStopIds,
    ...(excludeStationIds.length > 0 ? { excludeStationIds } : {}),
    maxStops,
    maxExtra,
    candidates: topCandidates,
    ...(exactOptions ? { exactOptions } : {}),
    ...(strictRelaxedHints && strictRelaxedHints.length > 0 ? { strictRelaxedHints } : {}),
  };
}
