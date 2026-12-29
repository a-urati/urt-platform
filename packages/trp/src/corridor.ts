import { pairKey } from './fare_rules.ts';
import {
  getPairBaseFromSssp,
  getSssp,
  getStationByIndex,
  getStationCount,
  getStationIndex,
  overlayVerification,
  type D1VerificationRow,
} from './graph.ts';

export interface CorridorStationEntry {
  remaining_km: number;
  detour_km: number;
  detour_ratio: number;
  remaining_fare: number;
  from_fare: number;
  suica_ok: boolean;
  remaining_suica_ok: boolean;
  is_forward: boolean;
  is_goal: boolean;
}

export interface CorridorResponse {
  ok: boolean;
  reason?: 'same_station' | 'station_not_found' | 'unreachable';
  from: string;
  goal: string;
  direct_km: number;
  direct_fare: number | null;
  stations: Record<string, CorridorStationEntry>;
}

/**
 * 現在地(fromId) → 目的駅(goalId) に対する全収録駅の距離・迂回・残りIC運賃を一括算出する。
 * 運賃フィルタを含めない契約とし、フロント側での運賃プルダウン切替・モード切替時に再通信せず再利用する。
 */
export function computeCorridorMap(params: {
  fromId: string;
  goalId: string;
  fromVerifs?: Map<string, D1VerificationRow>;
  goalVerifs?: Map<string, D1VerificationRow>;
}): CorridorResponse {
  const fromId = params.fromId.trim();
  const goalId = params.goalId.trim();
  if (!fromId || !goalId) {
    return {
      ok: false,
      reason: 'station_not_found',
      from: fromId,
      goal: goalId,
      direct_km: 0,
      direct_fare: null,
      stations: {},
    };
  }
  if (fromId === goalId) {
    return {
      ok: false,
      reason: 'same_station',
      from: fromId,
      goal: goalId,
      direct_km: 0,
      direct_fare: null,
      stations: {},
    };
  }

  const fromIdx = getStationIndex(fromId);
  const goalIdx = getStationIndex(goalId);
  const fromSssp = getSssp(fromId);
  const goalSssp = getSssp(goalId);
  if (fromIdx === undefined || goalIdx === undefined || !fromSssp || !goalSssp) {
    return {
      ok: false,
      reason: 'station_not_found',
      from: fromId,
      goal: goalId,
      direct_km: 0,
      direct_fare: null,
      stations: {},
    };
  }

  const directBase = getPairBaseFromSssp(fromSssp, goalIdx, false);
  const directOpU = fromSssp.distTotalOpU[goalIdx];
  if (!directBase || !Number.isFinite(directOpU) || directOpU <= 0) {
    return {
      ok: false,
      reason: 'unreachable',
      from: fromId,
      goal: goalId,
      direct_km: 0,
      direct_fare: null,
      stations: {},
    };
  }

  const directResolved = overlayVerification(
    directBase,
    params.fromVerifs?.get(pairKey(fromId, goalId))
  );
  const directFare = directResolved.ic_fare;
  const directKm = Math.round(directOpU / 10) / 10;

  const stations: Record<string, CorridorStationEntry> = {};
  const totalStations = getStationCount();

  for (let i = 0; i < totalStations; i++) {
    if (i === fromIdx) continue;
    const meta = getStationByIndex(i);
    if (i === goalIdx) {
      stations[meta.station_id] = {
        remaining_km: 0,
        detour_km: 0,
        detour_ratio: 1,
        remaining_fare: 0,
        from_fare: directFare,
        suica_ok: directResolved.suica.ok,
        remaining_suica_ok: true,
        is_forward: true,
        is_goal: true,
      };
      continue;
    }

    const axBase = getPairBaseFromSssp(fromSssp, i, false);
    const xgBase = getPairBaseFromSssp(goalSssp, i, true);
    if (!axBase || !xgBase) continue;

    const dAX_u = fromSssp.distTotalOpU[i];
    const dXG_u = goalSssp.distTotalOpU[i];
    if (!Number.isFinite(dAX_u) || !Number.isFinite(dXG_u)) continue;

    const axResolved = overlayVerification(
      axBase,
      params.fromVerifs?.get(pairKey(fromId, meta.station_id))
    );
    const xgResolved = overlayVerification(
      xgBase,
      params.goalVerifs?.get(pairKey(meta.station_id, goalId))
    );

    const detourU = Math.max(0, dAX_u + dXG_u - directOpU);
    stations[meta.station_id] = {
      remaining_km: Math.round(dXG_u / 10) / 10,
      detour_km: Math.round(detourU / 10) / 10,
      detour_ratio: Math.round(((dAX_u + dXG_u) / directOpU) * 1000) / 1000,
      remaining_fare: xgResolved.ic_fare,
      from_fare: axResolved.ic_fare,
      suica_ok: axResolved.suica.ok,
      remaining_suica_ok: xgResolved.suica.ok,
      is_forward: dXG_u < directOpU,
      is_goal: false,
    };
  }

  return {
    ok: true,
    from: fromId,
    goal: goalId,
    direct_km: directKm,
    direct_fare: directFare,
    stations,
  };
}
