import { pairKey } from './fare_rules.ts';
import {
  getBundledLines,
  getPairBase,
  getStationMeta,
  hasStation,
  overlayVerification,
  type D1VerificationRow,
} from './graph.ts';
import { fetchHeadwayLookup } from './headway.ts';
import { runSplitSearch } from './split_engine.ts';
import { getVerificationsAmongStations } from './verifier.ts';

import type { NtfRpcStub } from './types.ts';

export interface LineAdvisorSuggestedCourse {
  origin_id: string;
  origin_name: string;
  suggested_goal_id: string;
  suggested_goal_name: string;
  direct_fare: number;
  total_split_fare: number;
  diff_from_direct: number;
  stop_count: number;
  target_hits: number;
  is_strict_exact: boolean;
  via_station_names: string[];
  leg_fares: number[];
  overhead_minutes_current: number;
  note: string;
}

export interface LineFareAdvisorItem {
  fare: number;
  pair_count: number;
  station_count: number;
  anchor_reachable_count: number;
  suica_ok_pair_count: number;
  verified_pair_count: number;
  suica_ok_ratio: number;
  verified_ratio: number;
  sample_station_ids: string[];
  sample_station_names: string[];
  sample_pairs: Array<{
    from_station_id: string;
    from_station_name: string;
    to_station_id: string;
    to_station_name: string;
  }>;
  advisor_score: number;
  suggested_course: LineAdvisorSuggestedCourse | null;
}

export interface LineFareAdvisorResult {
  line_name: string;
  anchor_station_id: string;
  anchor_station_name: string;
  anchor_on_line: boolean;
  total_stations_on_line: number;
  sampled_stations_count: number;
  evaluated_pairs: number;
  suica_only: boolean;
  recommendations: LineFareAdvisorItem[];
}

export interface LineFareAdvisorParams {
  db?: D1Database;
  ntf?: NtfRpcStub;
  lineName: string;
  anchorStationId?: string;
  suicaOnly?: boolean;
  limit?: number;
  maxStops?: number;
  maxExtra?: number;
  includeCourses?: boolean;
}

interface LineStationRef {
  station_id: string;
  station_name: string;
}

function sampleRepresentativeStations(
  stations: LineStationRef[],
  anchorStationId: string,
  maxCount = 38
): LineStationRef[] {
  if (stations.length <= maxCount) return stations.slice();
  const chosenIdx = new Set<number>();
  chosenIdx.add(0);
  chosenIdx.add(stations.length - 1);

  const anchorIdx = stations.findIndex((s) => s.station_id === anchorStationId);
  if (anchorIdx >= 0) chosenIdx.add(anchorIdx);

  for (let i = 0; i < stations.length && chosenIdx.size < Math.floor(maxCount * 0.65); i++) {
    if (getStationMeta(stations[i]!.station_id)?.is_major_hub === 1) {
      chosenIdx.add(i);
    }
  }

  const remaining = maxCount - chosenIdx.size;
  if (remaining > 0) {
    const step = (stations.length - 1) / (remaining + 1);
    for (let k = 1; k <= remaining * 2 && chosenIdx.size < maxCount; k++) {
      const idx = Math.min(stations.length - 1, Math.max(0, Math.round(step * k)));
      chosenIdx.add(idx);
    }
  }
  for (let i = 0; i < stations.length && chosenIdx.size < maxCount; i++) {
    chosenIdx.add(i);
  }

  return Array.from(chosenIdx)
    .sort((a, b) => a - b)
    .map((idx) => stations[idx]!);
}

function createNoopD1(): D1Database {
  const emptyStmt = {
    bind: () => emptyStmt,
    all: async () => ({ results: [] }),
    first: async () => null,
    run: async () => ({ success: true }),
    raw: async () => [],
  };
  return {
    prepare: () => emptyStmt,
    batch: async () => [],
    exec: async () => ({ count: 0, duration: 0 }),
    dump: async () => new ArrayBuffer(0),
  } as unknown as D1Database;
}

export async function computeLineFareRecommendations(
  params: LineFareAdvisorParams
): Promise<LineFareAdvisorResult | null> {
  const lines = getBundledLines();
  const targetLine = lines.find((l) => l.line_name === params.lineName);
  if (!targetLine || targetLine.stations.length < 2) {
    return null;
  }

  const suicaOnly = Boolean(params.suicaOnly);
  const limit = Math.min(5, Math.max(3, Math.trunc(params.limit ?? 5)));
  const maxStops = Math.min(3, Math.max(1, Math.trunc(params.maxStops ?? 2)));
  const maxExtra = Math.min(500, Math.max(0, Math.trunc(params.maxExtra ?? 100)));
  const includeCourses = params.includeCourses !== false;

  const lineStations: LineStationRef[] = [];
  const seenIds = new Set<string>();
  for (const s of targetLine.stations) {
    if (!hasStation(s.station_id) || seenIds.has(s.station_id)) continue;
    seenIds.add(s.station_id);
    lineStations.push({ station_id: s.station_id, station_name: s.station_name });
  }
  if (lineStations.length < 2) {
    return null;
  }

  const requestedAnchor = (params.anchorStationId || '').trim();
  const anchorOnLineIdx = requestedAnchor
    ? lineStations.findIndex((s) => s.station_id === requestedAnchor)
    : -1;
  const anchorOnLine = anchorOnLineIdx >= 0;

  let anchor: LineStationRef;
  if (anchorOnLine) {
    anchor = lineStations[anchorOnLineIdx]!;
  } else {
    const firstHub = lineStations.find((s) => getStationMeta(s.station_id)?.is_major_hub === 1);
    anchor = firstHub ?? lineStations[0]!;
  }

  const evalStations = sampleRepresentativeStations(lineStations, anchor.station_id, 38);
  const verifMap: Map<string, D1VerificationRow> = params.db
    ? await getVerificationsAmongStations(
        params.db,
        evalStations.map((s) => s.station_id)
      )
    : new Map();

  interface FareBucket {
    fare: number;
    pairCount: number;
    suicaOkPairCount: number;
    verifiedPairCount: number;
    anchorReachableIds: Set<string>;
    uniqueStationIds: Set<string>;
    sampleAnchorStations: LineStationRef[];
    samplePairs: Array<{
      from_station_id: string;
      from_station_name: string;
      to_station_id: string;
      to_station_name: string;
    }>;
  }

  const buckets = new Map<number, FareBucket>();
  const getOrCreateBucket = (fare: number): FareBucket => {
    let b = buckets.get(fare);
    if (!b) {
      b = {
        fare,
        pairCount: 0,
        suicaOkPairCount: 0,
        verifiedPairCount: 0,
        anchorReachableIds: new Set<string>(),
        uniqueStationIds: new Set<string>(),
        sampleAnchorStations: [],
        samplePairs: [],
      };
      buckets.set(fare, b);
    }
    return b;
  };

  let evaluatedPairs = 0;
  for (let i = 0; i < evalStations.length; i++) {
    const a = evalStations[i]!;
    for (let j = i + 1; j < evalStations.length; j++) {
      const b = evalStations[j]!;
      const base = getPairBase(a.station_id, b.station_id);
      if (!base || !Number.isFinite(base.ic_fare) || base.ic_fare <= 0) continue;
      const detail = overlayVerification(base, verifMap.get(pairKey(a.station_id, b.station_id)));
      if (suicaOnly && !detail.suica.ok) continue;

      evaluatedPairs += 1;
      const bucket = getOrCreateBucket(detail.ic_fare);
      bucket.pairCount += 1;
      if (detail.suica.ok) bucket.suicaOkPairCount += 1;
      if (detail.is_verified === 1) bucket.verifiedPairCount += 1;
      bucket.uniqueStationIds.add(a.station_id);
      bucket.uniqueStationIds.add(b.station_id);

      if (bucket.samplePairs.length < 3) {
        bucket.samplePairs.push({
          from_station_id: a.station_id,
          from_station_name: a.station_name,
          to_station_id: b.station_id,
          to_station_name: b.station_name,
        });
      }
      if (a.station_id === anchor.station_id || b.station_id === anchor.station_id) {
        const other = a.station_id === anchor.station_id ? b : a;
        if (!bucket.anchorReachableIds.has(other.station_id)) {
          bucket.anchorReachableIds.add(other.station_id);
          if (bucket.sampleAnchorStations.length < 4) {
            bucket.sampleAnchorStations.push(other);
          }
        }
      }
    }
  }

  for (const dst of lineStations) {
    if (dst.station_id === anchor.station_id) continue;
    const base = getPairBase(anchor.station_id, dst.station_id);
    if (!base || !Number.isFinite(base.ic_fare) || base.ic_fare <= 0) continue;
    const detail = overlayVerification(base, verifMap.get(pairKey(anchor.station_id, dst.station_id)));
    if (suicaOnly && !detail.suica.ok) continue;
    const bucket = getOrCreateBucket(detail.ic_fare);
    if (!bucket.anchorReachableIds.has(dst.station_id)) {
      bucket.anchorReachableIds.add(dst.station_id);
      if (bucket.sampleAnchorStations.length < 4) {
        bucket.sampleAnchorStations.push(dst);
      }
    }
    if (bucket.pairCount === 0) {
      evaluatedPairs += 1;
      bucket.pairCount = 1;
      if (detail.suica.ok) bucket.suicaOkPairCount = 1;
      if (detail.is_verified === 1) bucket.verifiedPairCount = 1;
      bucket.uniqueStationIds.add(anchor.station_id);
      bucket.uniqueStationIds.add(dst.station_id);
      bucket.samplePairs.push({
        from_station_id: anchor.station_id,
        from_station_name: anchor.station_name,
        to_station_id: dst.station_id,
        to_station_name: dst.station_name,
      });
    }
  }

  const rankedBuckets = Array.from(buckets.values())
    .map((b) => {
      const suicaRatio = b.pairCount > 0 ? b.suicaOkPairCount / b.pairCount : 0;
      const verifiedRatio = b.pairCount > 0 ? b.verifiedPairCount / b.pairCount : 0;
      const anchorCount = b.anchorReachableIds.size;
      const fareBandBonus =
        b.fare >= 140 && b.fare <= 550
          ? 24
          : b.fare > 550 && b.fare <= 900
            ? 8
            : -12;
      const repeatSuitability =
        Math.log2(b.pairCount + 1) * 26 +
        b.uniqueStationIds.size * 2.2 +
        anchorCount * (anchorOnLine ? 12 : 5) +
        suicaRatio * 30 +
        verifiedRatio * 8 +
        fareBandBonus -
        (b.suicaOkPairCount === 0 ? 120 : 0);

      return {
        bucket: b,
        suicaRatio,
        verifiedRatio,
        score: Math.round(repeatSuitability * 10) / 10,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.bucket.pairCount - a.bucket.pairCount ||
        a.bucket.fare - b.bucket.fare
    )
    .slice(0, limit);

  const courseMap = new Map<number, LineAdvisorSuggestedCourse | null>();
  const skipOffLineCourses = Boolean(requestedAnchor && !anchorOnLine);
  if (includeCourses && !skipOffLineCourses && rankedBuckets.length > 0) {
    const dbForSearch = params.db ?? createNoopD1();
    const sharedHeadwayLookup = await fetchHeadwayLookup({
      ntf: params.ntf,
      stationIds: evalStations.map((s) => s.station_id),
      lines,
    });

    const anchorDirectList: Array<{ st: LineStationRef; fare: number; suicaOk: boolean }> = [];
    for (const st of evalStations) {
      if (st.station_id === anchor.station_id) continue;
      const base = getPairBase(anchor.station_id, st.station_id);
      if (!base || base.ic_fare <= 0) continue;
      if (suicaOnly && !base.suica.ok) continue;
      anchorDirectList.push({ st, fare: base.ic_fare, suicaOk: base.suica.ok });
    }

    for (const { bucket } of rankedBuckets) {
      const targetFare = bucket.fare;
      const goalCandidates = anchorDirectList
        .filter((x) => x.fare >= Math.round(targetFare * 1.45))
        .sort((a, b) => {
          const ideal = targetFare * 2.1;
          const da = Math.abs(a.fare - ideal) - (getStationMeta(a.st.station_id)?.is_major_hub === 1 ? 40 : 0);
          const db = Math.abs(b.fare - ideal) - (getStationMeta(b.st.station_id)?.is_major_hub === 1 ? 40 : 0);
          return da - db;
        })
        .slice(0, 2);

      let bestCourse: LineAdvisorSuggestedCourse | null = null;
      for (const goal of goalCandidates) {
        const strictRes = await runSplitSearch({
          db: dbForSearch,
          ntf: params.ntf,
          from: anchor.station_id,
          to: goal.st.station_id,
          targetFares: [targetFare],
          strictTargetOnly: true,
          maxStops,
          maxExtra,
          suicaOnly,
          sharedHeadwayLookup,
          candidateLimit: 3,
          includeStrictHints: false,
        });

        let picked = strictRes.candidates[0] ?? null;
        let isStrictExact = Boolean(picked);
        let directFareUsed = strictRes.directFare ?? goal.fare;

        if (!picked) {
          const relaxedRes = await runSplitSearch({
            db: dbForSearch,
            ntf: params.ntf,
            from: anchor.station_id,
            to: goal.st.station_id,
            targetFares: [targetFare],
            strictTargetOnly: false,
            maxStops,
            maxExtra,
            suicaOnly,
            sharedHeadwayLookup,
            candidateLimit: 3,
            includeStrictHints: false,
          });
          const hitCand = relaxedRes.candidates.find((c) => c.target_hits >= 1);
          if (hitCand) {
            picked = hitCand;
            isStrictExact = hitCand.legs.every((l) => l.fare === targetFare);
            directFareUsed = relaxedRes.directFare ?? goal.fare;
          }
        }

        if (picked) {
          const viaNames = picked.legs.slice(0, -1).map((l) => l.to_station_name);
          const legFares = picked.legs.map((l) => l.fare);
          const overhead = picked.transfer_timing
            ? picked.transfer_timing.total_overhead_minutes.current
            : picked.total_reentry_minutes;
          const diffStr =
            picked.diff_from_direct === 0
              ? '通し同額'
              : picked.diff_from_direct > 0
                ? `+${picked.diff_from_direct}円`
                : `${picked.diff_from_direct}円`;
          const course: LineAdvisorSuggestedCourse = {
            origin_id: anchor.station_id,
            origin_name: anchor.station_name,
            suggested_goal_id: goal.st.station_id,
            suggested_goal_name: goal.st.station_name,
            direct_fare: directFareUsed,
            total_split_fare: picked.total_split_fare,
            diff_from_direct: picked.diff_from_direct,
            stop_count: picked.stop_count,
            target_hits: picked.target_hits,
            is_strict_exact: isStrictExact,
            via_station_names: viaNames,
            leg_fares: legFares,
            overhead_minutes_current: overhead,
            note: isStrictExact
              ? `全${picked.legs.length}区間を${targetFare}円のみで達成（${diffStr}）`
              : `${targetFare}円を${picked.target_hits}回回収（${diffStr}）`,
          };
          if (
            !bestCourse ||
            (course.is_strict_exact && !bestCourse.is_strict_exact) ||
            (course.is_strict_exact === bestCourse.is_strict_exact &&
              (course.target_hits > bestCourse.target_hits ||
                (course.target_hits === bestCourse.target_hits &&
                  course.diff_from_direct < bestCourse.diff_from_direct)))
          ) {
            bestCourse = course;
          }
          if (bestCourse.is_strict_exact && bestCourse.diff_from_direct <= 0) {
            break;
          }
        }
      }
      courseMap.set(targetFare, bestCourse);
    }
  }

  const recommendations: LineFareAdvisorItem[] = rankedBuckets.map(
    ({ bucket, suicaRatio, verifiedRatio, score }) => {
      const sampleStations =
        bucket.sampleAnchorStations.length > 0
          ? bucket.sampleAnchorStations.slice(0, 3)
          : bucket.samplePairs.slice(0, 3).map((p) => ({
              station_id: p.to_station_id,
              station_name: p.to_station_name,
            }));

      return {
        fare: bucket.fare,
        pair_count: bucket.pairCount,
        station_count: bucket.uniqueStationIds.size,
        anchor_reachable_count: bucket.anchorReachableIds.size,
        suica_ok_pair_count: bucket.suicaOkPairCount,
        verified_pair_count: bucket.verifiedPairCount,
        suica_ok_ratio: Math.round(suicaRatio * 1000) / 1000,
        verified_ratio: Math.round(verifiedRatio * 1000) / 1000,
        sample_station_ids: sampleStations.map((s) => s.station_id),
        sample_station_names: sampleStations.map((s) => s.station_name),
        sample_pairs: bucket.samplePairs,
        advisor_score: score,
        suggested_course: courseMap.get(bucket.fare) ?? null,
      };
    }
  );

  return {
    line_name: targetLine.line_name,
    anchor_station_id: anchor.station_id,
    anchor_station_name: anchor.station_name,
    anchor_on_line: anchorOnLine,
    total_stations_on_line: lineStations.length,
    sampled_stations_count: evalStations.length,
    evaluated_pairs: evaluatedPairs,
    suica_only: suicaOnly,
    recommendations,
  };
}
