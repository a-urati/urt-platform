import overridesJson from '../data/fare_overrides.json' with { type: 'json' };
import edgesJson from '../data/jre_edges.json' with { type: 'json' };
import stationsJson from '../data/jre_stations.json' with { type: 'json' };
import {
  FARE_REVISION,
  SPECIFIC_MAP,
  computeFareFromDistances,
  pairKey,
} from './fare_rules.ts';
import type { SuicaArea, SuicaEligibility, SuicaIneligibleReason, SuicaRouteSegment, TrpEdge, TrpStation, ZoneType } from './types.ts';

interface OverrideEntry {
  fromId: string;
  toId: string;
  officialFare: number;
  verifiedAt?: string;
}

export interface StationMeta {
  station_id: string;
  station_name: string;
  lat: number;
  lng: number;
  zone_type: ZoneType;
  is_major_hub: 0 | 1;
  reentry_minutes: number;
  suica_mask: number;
}

export interface FareDetail {
  from_station_id: string;
  to_station_id: string;
  ic_fare: number;
  fare_category: string;
  is_verified: number;
  verified_at: string | null;
  verification_source: string | null;
  fare_revision: string;
  discrepancy_reports: number;
  suica: SuicaEligibility;
}

export interface D1VerificationRow {
  station_a: string;
  station_b: string;
  override_fare: number | null;
  fare_category: string | null;
  is_verified: number;
  verified_at: string | null;
  verification_source: string | null;
  fare_revision: string;
  discrepancy_reports: number;
}

export interface SsspResult {
  srcIdx: number;
  distTotalOpU: Int32Array;
  distKansenOpU: Int32Array;
  distChihouOpU: Int32Array;
  distChihouPsU: Int32Array;
  suicaAreaMask: Uint8Array;
  prevNode: Int32Array;
  prevEdgeArea: Uint8Array;
  prevEdgeIdx: Int32Array;
}

export interface ShortestPathTrace {
  edgeKeys: number[];
  firstLineName: string | null;
  lastLineName: string | null;
}

export interface SuicaLegCheck {
  ok: boolean;
  has_non_suica: boolean;
  crosses_area: boolean;
  exceeds_200km: boolean;
}

export const SUICA_AREA_BIT: Record<SuicaArea, number> = {
  CAPITAL: 1 << 0,
  SENDAI: 1 << 1,
  NIIGATA: 1 << 2,
  MORIOKA: 1 << 3,
  AKITA: 1 << 4,
  AOMORI: 1 << 5,
  NONE: 1 << 6,
};

const INF = 0x3fffffff;
const MAX_SSSP_CACHE = 64;

const SUICA_AREA_ORDER: readonly SuicaArea[] = [
  'CAPITAL',
  'SENDAI',
  'NIIGATA',
  'MORIOKA',
  'AKITA',
  'AOMORI',
  'NONE',
];

function stationAreasToMask(areas?: readonly SuicaArea[]): number {
  if (!areas || areas.length === 0) return SUICA_AREA_BIT.NONE;
  let mask = 0;
  for (const a of areas) {
    mask |= SUICA_AREA_BIT[a] ?? SUICA_AREA_BIT.NONE;
  }
  return mask === 0 ? SUICA_AREA_BIT.NONE : mask;
}

export function maskToSuicaAreas(areaMask: number): SuicaArea[] {
  const areas: SuicaArea[] = [];
  for (const area of SUICA_AREA_ORDER) {
    if (area === 'NONE') continue;
    if ((areaMask & SUICA_AREA_BIT[area]) !== 0) {
      areas.push(area);
    }
  }
  return areas;
}

export function evaluateSuicaEligibility(
  srcStationMask: number,
  dstStationMask: number,
  pathAreaMask: number,
  operatingKm: number
): SuicaEligibility {
  const NON = SUICA_AREA_BIT.NONE;
  const srcSuica = srcStationMask & ~NON;
  const dstSuica = dstStationMask & ~NON;
  const pathSuica = pathAreaMask & ~NON;
  const commonAreas = srcSuica & dstSuica;

  const srcNonSuica = srcSuica === 0;
  const dstNonSuica = dstSuica === 0;
  const pathNonSuicaEdge = (pathAreaMask & NON) !== 0;

  let tmp = pathSuica;
  let pathAreaCount = 0;
  while (tmp !== 0) {
    pathAreaCount += tmp & 1;
    tmp >>= 1;
  }

  const crossesArea =
    pathAreaCount > 1 ||
    (srcSuica !== 0 &&
      dstSuica !== 0 &&
      (commonAreas === 0 || (pathSuica & ~commonAreas) !== 0));

  const exceeds200Km = operatingKm > 200;

  const reasons: SuicaIneligibleReason[] = [];
  if (srcNonSuica) reasons.push('SRC_NON_SUICA');
  if (dstNonSuica) reasons.push('DST_NON_SUICA');
  if (pathNonSuicaEdge) reasons.push('PATH_NON_SUICA');
  if (crossesArea) reasons.push('CROSSES_AREA');
  if (exceeds200Km) reasons.push('EXCEEDS_200KM');

  return {
    ok: reasons.length === 0,
    suica_areas: maskToSuicaAreas(pathSuica),
    has_non_suica: srcNonSuica || dstNonSuica || pathNonSuicaEdge,
    crosses_area: crossesArea,
    exceeds_200km: exceeds200Km,
    reasons,
    operating_km: Number(operatingKm.toFixed(1)),
  };
}

export function canonicalPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export function checkSuicaLegEligibility(
  areaMask: number,
  operatingKm: number
): SuicaLegCheck {
  const hasNonSuica = (areaMask & SUICA_AREA_BIT.NONE) !== 0;
  let onlySuica = areaMask & ~SUICA_AREA_BIT.NONE;
  let areaCount = 0;
  while (onlySuica !== 0) {
    areaCount += onlySuica & 1;
    onlySuica >>= 1;
  }
  const crossesArea = areaCount > 1;
  const exceeds200Km = operatingKm > 200;
  return {
    ok: !hasNonSuica && !crossesArea && !exceeds200Km,
    has_non_suica: hasNonSuica,
    crosses_area: crossesArea,
    exceeds_200km: exceeds200Km,
  };
}

// 駅マスタ構築（isolate 起動時に 1 回）
const STATIONS_RAW = stationsJson as TrpStation[];
const EDGES_RAW = edgesJson as TrpEdge[];

export function resolveStationReentryMinutes(
  s: Pick<TrpStation, 'reentry_minutes' | 'is_major_hub'>
): number {
  if (typeof s.reentry_minutes === 'number' && Number.isFinite(s.reentry_minutes) && s.reentry_minutes > 0) {
    return s.reentry_minutes;
  }
  return s.is_major_hub === 1 ? 6 : 3;
}

const stationList: StationMeta[] = [];
const stationIndexMap = new Map<string, number>();

for (const s of STATIONS_RAW) {
  if (stationIndexMap.has(s.station_id)) continue;
  const idx = stationList.length;
  stationIndexMap.set(s.station_id, idx);
  stationList.push({
    station_id: s.station_id,
    station_name: s.station_name,
    lat: s.lat,
    lng: s.lng,
    zone_type: s.zone_type,
    is_major_hub: s.is_major_hub === 1 ? 1 : 0,
    reentry_minutes: resolveStationReentryMinutes(s),
    suica_mask: stationAreasToMask(s.suica_areas),
  });
}

// 静的オーバーライド（グラフ内に両駅が存在するペアのみ登録）
const STATIC_OVERRIDE_MAP = new Map<string, { officialFare: number; verifiedAt: string | null }>();
for (const o of overridesJson as OverrideEntry[]) {
  if (!stationIndexMap.has(o.fromId) || !stationIndexMap.has(o.toId) || o.fromId === o.toId) {
    continue;
  }
  STATIC_OVERRIDE_MAP.set(pairKey(o.fromId, o.toId), {
    officialFare: o.officialFare,
    verifiedAt: o.verifiedAt ?? null,
  });
}

const STATIC_VERIFIED_KEYS = new Set<string>(STATIC_OVERRIDE_MAP.keys());
for (const k of SPECIFIC_MAP.keys()) {
  const [a, b] = k.split('::');
  if (stationIndexMap.has(a) && stationIndexMap.has(b) && a !== b) {
    STATIC_VERIFIED_KEYS.add(k);
  }
}

const stationCount = stationList.length;
const degrees = new Int32Array(stationCount);
let chihouEdgeExists = false;

const validEdges: Array<{
  u: number;
  v: number;
  opU: number;
  psU: number;
  isChihou: 0 | 1;
  areaBit: number;
}> = [];

const validEdgeLines: string[] = [];

for (const e of EDGES_RAW) {
  const u = stationIndexMap.get(e.from_station_id);
  const v = stationIndexMap.get(e.to_station_id);
  if (u === undefined || v === undefined || u === v) continue;
  const opKm = Number(e.operating_km);
  if (!Number.isFinite(opKm) || opKm <= 0) continue;
  const psKm =
    Number.isFinite(Number(e.pseudo_km)) && Number(e.pseudo_km) > 0
      ? Number(e.pseudo_km)
      : opKm;

  const isChihou: 0 | 1 =
    e.line_category === 'CHIHOU'
      ? 1
      : e.line_category === 'KANSEN'
        ? 0
        : stationList[u].zone_type === 'CHIHOU' || stationList[v].zone_type === 'CHIHOU'
          ? 1
          : 0;

  if (isChihou === 1) chihouEdgeExists = true;

  const areaKey: SuicaArea = e.suica_area ?? 'CAPITAL';
  const areaBit = SUICA_AREA_BIT[areaKey] ?? SUICA_AREA_BIT.NONE;

  validEdges.push({
    u,
    v,
    opU: Math.max(1, Math.round(opKm * 100)),
    psU: Math.max(1, Math.round(psKm * 100)),
    isChihou,
    areaBit,
  });
  validEdgeLines.push(e.line_name || '');
  degrees[u] += 1;
  degrees[v] += 1;
}

const dirEdgeCount = validEdges.length * 2;
const head = new Int32Array(stationCount).fill(-1);
const next = new Int32Array(dirEdgeCount);
const to = new Int32Array(dirEdgeCount);
const edgeOpU = new Int32Array(dirEdgeCount);
const edgePsU = new Int32Array(dirEdgeCount);
const edgeIsChihou = new Uint8Array(dirEdgeCount);
const edgeAreaMask = new Uint8Array(dirEdgeCount);
const edgeLineName = new Array<string>(dirEdgeCount);

let writePtr = 0;
const addDirEdge = (
  u: number,
  v: number,
  opU: number,
  psU: number,
  isChihou: 0 | 1,
  areaBit: number,
  lineName: string
) => {
  to[writePtr] = v;
  edgeOpU[writePtr] = opU;
  edgePsU[writePtr] = psU;
  edgeIsChihou[writePtr] = isChihou;
  edgeAreaMask[writePtr] = areaBit;
  edgeLineName[writePtr] = lineName;
  next[writePtr] = head[u];
  head[u] = writePtr;
  writePtr++;
};

for (let i = 0; i < validEdges.length; i++) {
  const e = validEdges[i];
  const ln = validEdgeLines[i] || '';
  addDirEdge(e.u, e.v, e.opU, e.psU, e.isChihou, e.areaBit, ln);
  addDirEdge(e.v, e.u, e.opU, e.psU, e.isChihou, e.areaBit, ln);
}

// 同期実行専用の最小ヒープ作業バッファ（最大 push 数は dirEdgeCount + 1）
const heapCap = Math.max(256, dirEdgeCount + stationCount + 16);
const heapNode = new Int32Array(heapCap);
const heapDist = new Int32Array(heapCap);
let heapSize = 0;

function heapPush(node: number, dist: number): void {
  let i = heapSize++;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heapDist[parent] <= dist) break;
    heapNode[i] = heapNode[parent];
    heapDist[i] = heapDist[parent];
    i = parent;
  }
  heapNode[i] = node;
  heapDist[i] = dist;
}

function heapPop(): void {
  heapSize--;
  if (heapSize === 0) return;
  const node = heapNode[heapSize];
  const dist = heapDist[heapSize];
  let i = 0;
  const half = heapSize >> 1;
  while (i < half) {
    let child = (i << 1) + 1;
    const right = child + 1;
    if (right < heapSize && heapDist[right] < heapDist[child]) {
      child = right;
    }
    if (dist <= heapDist[child]) break;
    heapNode[i] = heapNode[child];
    heapDist[i] = heapDist[child];
    i = child;
  }
  heapNode[i] = node;
  heapDist[i] = dist;
}

function runSssp(srcIdx: number): SsspResult {
  const distTotalOpU = new Int32Array(stationCount).fill(INF);
  const distCalcU = new Int32Array(stationCount).fill(0x3fffffff);
  const distKansenOpU = new Int32Array(stationCount);
  const distChihouOpU = new Int32Array(stationCount);
  const distChihouPsU = new Int32Array(stationCount);
  const suicaAreaMask = new Uint8Array(stationCount);
  const prevNode = new Int32Array(stationCount).fill(-1);
  const prevEdgeArea = new Uint8Array(stationCount);
  const prevEdgeIdx = new Int32Array(stationCount).fill(-1);
  const settled = new Uint8Array(stationCount);

  heapSize = 0;
  distCalcU[srcIdx] = 0;
  distTotalOpU[srcIdx] = 0;
  heapPush(srcIdx, 0);

  while (heapSize > 0) {
    const u = heapNode[0];
    const d = heapDist[0];
    heapPop();
    if (settled[u] === 1 || d > distCalcU[u]) continue;
    settled[u] = 1;

    const curOp = distTotalOpU[u];
    const curK = distKansenOpU[u];
    const curCO = distChihouOpU[u];
    const curCP = distChihouPsU[u];
    const curMask = suicaAreaMask[u];

    for (let ei = head[u]; ei !== -1; ei = next[ei]) {
      const v = to[ei];
      if (settled[v] === 1) continue;

      const candCalc = d + (edgeIsChihou[ei] === 1 ? edgePsU[ei] : edgeOpU[ei]);
      const bestCalc = distCalcU[v];
      if (candCalc > bestCalc) continue;

      const candOp = curOp + edgeOpU[ei];
      const candK = edgeIsChihou[ei] === 1 ? curK : curK + edgeOpU[ei];
      const candCO = edgeIsChihou[ei] === 1 ? curCO + edgeOpU[ei] : curCO;
      const candCP = edgeIsChihou[ei] === 1 ? curCP + edgePsU[ei] : curCP;
      const candMask = curMask | edgeAreaMask[ei];

      if (candCalc === bestCalc) {
        // 運賃計算キロが完全一致する場合は営業キロが短い方、さらに同じなら Suica 対応経路を優先
        const bestOp = distTotalOpU[v];
        if (candOp > bestOp) continue;
        if (candOp === bestOp) {
          const candNonSuica = (candMask & SUICA_AREA_BIT.NONE) !== 0 ? 1 : 0;
          const bestNonSuica = (suicaAreaMask[v] & SUICA_AREA_BIT.NONE) !== 0 ? 1 : 0;
          if (candNonSuica >= bestNonSuica) continue;
        }
      }

      distCalcU[v] = candCalc;
      distTotalOpU[v] = candOp;
      distKansenOpU[v] = candK;
      distChihouOpU[v] = candCO;
      distChihouPsU[v] = candCP;
      suicaAreaMask[v] = candMask;
      prevNode[v] = u;
      prevEdgeArea[v] = edgeAreaMask[ei];
      prevEdgeIdx[v] = ei;
      heapPush(v, candCalc);
    }
  }

  return { srcIdx, distTotalOpU, distKansenOpU, distChihouOpU, distChihouPsU, suicaAreaMask, prevNode, prevEdgeArea, prevEdgeIdx };
}

const ssspCache = new Map<number, SsspResult>();

export function getStationCount(): number {
  return stationCount;
}

export function hasChihouEdges(): boolean {
  return chihouEdgeExists;
}

export function getStationIndex(stationId: string): number | undefined {
  return stationIndexMap.get(stationId);
}

export function getStationByIndex(idx: number): StationMeta {
  return stationList[idx];
}

export function getStationMeta(stationId: string): StationMeta | undefined {
  const idx = stationIndexMap.get(stationId);
  return idx === undefined ? undefined : stationList[idx];
}

export function hasStation(stationId: string): boolean {
  return stationIndexMap.has(stationId);
}

export function getSssp(stationId: string): SsspResult | null {
  const srcIdx = stationIndexMap.get(stationId);
  if (srcIdx === undefined) return null;

  const hit = ssspCache.get(srcIdx);
  if (hit) {
    ssspCache.delete(srcIdx);
    ssspCache.set(srcIdx, hit);
    return hit;
  }

  const res = runSssp(srcIdx);
  if (ssspCache.size >= MAX_SSSP_CACHE) {
    const oldest = ssspCache.keys().next().value;
    if (oldest !== undefined) ssspCache.delete(oldest);
  }
  ssspCache.set(srcIdx, res);
  return res;
}

/**
 * SSSP 結果から (sssp.srcIdx <-> dstIdx) の基本運賃を算出する
 * - reverseDirection=false: from=sssp.srcIdx, to=dstIdx
 * - reverseDirection=true : from=dstIdx, to=sssp.srcIdx（無向グラフ対称性を利用）
 */
export function getPairBaseFromSssp(
  sssp: SsspResult,
  dstIdx: number,
  reverseDirection = false
): FareDetail | null {
  const srcIdx = sssp.srcIdx;
  if (srcIdx === dstIdx || dstIdx < 0 || dstIdx >= stationCount) return null;
  if (sssp.distTotalOpU[dstIdx] >= INF) return null;

  const fromIdx = reverseDirection ? dstIdx : srcIdx;
  const toIdx = reverseDirection ? srcIdx : dstIdx;
  const fromId = stationList[fromIdx].station_id;
  const toId = stationList[toIdx].station_id;
  const key = pairKey(fromId, toId);
  const suica = evaluateSuicaEligibility(
    stationList[fromIdx].suica_mask,
    stationList[toIdx].suica_mask,
    sssp.suicaAreaMask[dstIdx],
    sssp.distTotalOpU[dstIdx] / 100
  );

  const ov = STATIC_OVERRIDE_MAP.get(key);
  if (ov !== undefined) {
    return {
      from_station_id: fromId,
      to_station_id: toId,
      ic_fare: ov.officialFare,
      fare_category: 'OVERRIDE',
      is_verified: 1,
      verified_at: ov.verifiedAt,
      verification_source: 'override_json',
      fare_revision: FARE_REVISION,
      discrepancy_reports: 0,
      suica,
    };
  }

  const sp = SPECIFIC_MAP.get(key);
  if (sp !== undefined) {
    return {
      from_station_id: fromId,
      to_station_id: toId,
      ic_fare: sp,
      fare_category: 'SPECIFIC',
      is_verified: 1,
      verified_at: null,
      verification_source: 'specific_rule',
      fare_revision: FARE_REVISION,
      discrepancy_reports: 0,
      suica,
    };
  }

  const computed = computeFareFromDistances({
    kansenOpKm: sssp.distKansenOpU[dstIdx] / 100,
    chihouOpKm: sssp.distChihouOpU[dstIdx] / 100,
    chihouPseudoKm: sssp.distChihouPsU[dstIdx] / 100,
  });

  return {
    from_station_id: fromId,
    to_station_id: toId,
    ic_fare: computed.icFare,
    fare_category: computed.category,
    is_verified: 0,
    verified_at: null,
    verification_source: null,
    fare_revision: FARE_REVISION,
    discrepancy_reports: 0,
    suica,
  };
}

function bitToSuicaArea(bit: number): SuicaArea {
  if (bit === 0 || (bit & SUICA_AREA_BIT.NONE) !== 0) return 'NONE';
  for (const area of SUICA_AREA_ORDER) {
    if ((bit & SUICA_AREA_BIT[area]) !== 0) return area;
  }
  return 'NONE';
}

function isStationNonSuicaMask(mask: number): boolean {
  return mask === 0 || (mask & SUICA_AREA_BIT.NONE) !== 0;
}

export function getSuicaSegmentsFromSssp(
  sssp: SsspResult,
  dstIdx: number,
  reverseDirection = false
): SuicaRouteSegment[] | undefined {
  const srcIdx = sssp.srcIdx;
  if (srcIdx === dstIdx || dstIdx < 0 || dstIdx >= stationCount) return undefined;
  if (sssp.distTotalOpU[dstIdx] >= INF) return undefined;

  const revNodes: number[] = [];
  const revAreaBits: number[] = [];
  let cur = dstIdx;
  let guard = 0;
  while (cur !== srcIdx) {
    const p = sssp.prevNode[cur];
    if (p < 0 || guard++ > stationCount) return undefined;
    revNodes.push(cur);
    revAreaBits.push(sssp.prevEdgeArea[cur]);
    cur = p;
  }
  revNodes.push(srcIdx);
  if (revAreaBits.length === 0) return undefined;

  const nodes = reverseDirection ? revNodes : revNodes.reverse();
  const edgeAreas: SuicaArea[] = (reverseDirection ? revAreaBits : revAreaBits.reverse()).map(bitToSuicaArea);

  // 発駅がIC非対応駅の場合、最初のIC対応駅までのエッジを紙のきっぷ区間に寄せる
  if (isStationNonSuicaMask(stationList[nodes[0]].suica_mask)) {
    for (let i = 0; i < edgeAreas.length; i++) {
      if (!isStationNonSuicaMask(stationList[nodes[i]].suica_mask)) break;
      edgeAreas[i] = 'NONE';
    }
  }
  // 着駅がIC非対応駅の場合、最後のIC対応駅から着駅までのエッジを紙のきっぷ区間に寄せる
  if (isStationNonSuicaMask(stationList[nodes[nodes.length - 1]].suica_mask)) {
    for (let i = edgeAreas.length - 1; i >= 0; i--) {
      if (!isStationNonSuicaMask(stationList[nodes[i + 1]].suica_mask)) break;
      edgeAreas[i] = 'NONE';
    }
  }

  const segments: SuicaRouteSegment[] = [];
  let segStart = 0;
  let segArea = edgeAreas[0];

  const pushSeg = (startEdge: number, endEdgeExclusive: number, area: SuicaArea) => {
    const fromMeta = stationList[nodes[startEdge]];
    const toMeta = stationList[nodes[endEdgeExclusive]];
    const isPaper = area === 'NONE';
    segments.push({
      kind: isPaper ? 'paper' : 'ic',
      area,
      ...(isPaper ? { reason: 'non_suica' as const } : {}),
      from_station_id: fromMeta.station_id,
      from_station_name: fromMeta.station_name,
      to_station_id: toMeta.station_id,
      to_station_name: toMeta.station_name,
      stop_count: endEdgeExclusive - startEdge,
    });
  };

  for (let i = 1; i < edgeAreas.length; i++) {
    if (edgeAreas[i] !== segArea) {
      pushSeg(segStart, i, segArea);
      segStart = i;
      segArea = edgeAreas[i];
    }
  }
  pushSeg(segStart, edgeAreas.length, segArea);
  return segments;
}

export function getShortestPathTraceFromSssp(
  sssp: SsspResult,
  dstIdx: number,
  reverseDirection = false
): ShortestPathTrace | null {
  const srcIdx = sssp.srcIdx;
  if (srcIdx === dstIdx || dstIdx < 0 || dstIdx >= stationCount) return null;
  if (sssp.distTotalOpU[dstIdx] >= INF) return null;

  const edgeKeys: number[] = [];
  let nearDstLine: string | null = null;
  let nearSrcLine: string | null = null;

  let cur = dstIdx;
  let guard = 0;
  while (cur !== srcIdx) {
    const p = sssp.prevNode[cur];
    const ei = sssp.prevEdgeIdx[cur];
    if (p < 0 || ei < 0 || guard++ > stationCount) return null;
    const lo = p < cur ? p : cur;
    const hi = p < cur ? cur : p;
    edgeKeys.push(lo * stationCount + hi);
    const ln = edgeLineName[ei] || null;
    if (nearDstLine === null) nearDstLine = ln;
    nearSrcLine = ln;
    cur = p;
  }

  return {
    edgeKeys,
    firstLineName: reverseDirection ? nearDstLine : nearSrcLine,
    lastLineName: reverseDirection ? nearSrcLine : nearDstLine,
  };
}

export function getSuicaSegmentsForPair(
  fromId: string,
  toId: string
): SuicaRouteSegment[] | undefined {
  if (fromId === toId) return undefined;
  const dstIdx = stationIndexMap.get(toId);
  if (dstIdx === undefined) return undefined;
  const sssp = getSssp(fromId);
  if (!sssp) return undefined;
  return getSuicaSegmentsFromSssp(sssp, dstIdx, false);
}

export function getPairBase(fromId: string, toId: string): FareDetail | null {
  if (fromId === toId) return null;
  const dstIdx = stationIndexMap.get(toId);
  if (dstIdx === undefined) return null;
  const sssp = getSssp(fromId);
  if (!sssp) return null;
  return getPairBaseFromSssp(sssp, dstIdx, false);
}

export function overlayVerification(
  base: FareDetail,
  d1Row?: D1VerificationRow | null
): FareDetail {
  if (!d1Row || d1Row.fare_revision !== FARE_REVISION) {
    return base;
  }
  const hasOverride = d1Row.override_fare !== null && Number.isFinite(d1Row.override_fare);
  const verified = d1Row.is_verified === 1;
  return {
    ...base,
    ic_fare: hasOverride ? Number(d1Row.override_fare) : base.ic_fare,
    fare_category: hasOverride ? (d1Row.fare_category || 'OVERRIDE') : base.fare_category,
    is_verified: verified ? 1 : base.is_verified,
    verified_at: verified ? (d1Row.verified_at ?? base.verified_at) : base.verified_at,
    verification_source: verified
      ? (d1Row.verification_source ?? base.verification_source)
      : base.verification_source,
    discrepancy_reports: d1Row.discrepancy_reports ?? 0,
  };
}

export function getStaticVerifiedKeys(): Set<string> {
  return new Set(STATIC_VERIFIED_KEYS);
}

export function getStaticOverrideFares(): number[] {
  return [
    ...Array.from(STATIC_OVERRIDE_MAP.values()).map((v) => v.officialFare),
    ...Array.from(SPECIFIC_MAP.values()),
  ];
}

export function getHubStationIdsSortedByDegree(limit = 50): string[] {
  const hubs: Array<{ id: string; deg: number }> = [];
  for (let i = 0; i < stationList.length; i++) {
    if (stationList[i].is_major_hub === 1) {
      hubs.push({ id: stationList[i].station_id, deg: degrees[i] });
    }
  }
  hubs.sort((a, b) => b.deg - a.deg || (a.id < b.id ? -1 : 1));
  return hubs.slice(0, limit).map((h) => h.id);
}
export interface BundledStationSummary {
  station_id: string;
  station_name: string;
  station_kana: string;
  lat: number;
  lng: number;
  fare_category: string;
  reentry_minutes: number;
}

export interface BundledLineGroup {
  line_name: string;
  stations: Array<{ station_id: string; station_name: string; suica_area?: SuicaArea }>;
  edge_areas?: Record<string, SuicaArea>;
}

let cachedStationsSummary: BundledStationSummary[] | null = null;
let cachedBundledLines: BundledLineGroup[] | null = null;

export function getAllStations(): BundledStationSummary[] {
  if (cachedStationsSummary) return cachedStationsSummary;
  cachedStationsSummary = (stationsJson as TrpStation[])
    .map((s) => ({
      station_id: s.station_id,
      station_name: s.station_name,
      station_kana: s.station_kana ?? '',
      lat: s.lat,
      lng: s.lng,
      fare_category: s.fare_category ?? 'KANSEN',
      reentry_minutes: resolveStationReentryMinutes(s),
    }))
    .sort((a, b) => a.station_id.localeCompare(b.station_id));
  return cachedStationsSummary;
}

export function getBundledLines(): BundledLineGroup[] {
  if (cachedBundledLines) return cachedBundledLines;
  const stationNames = new Map((stationsJson as TrpStation[]).map((s) => [s.station_id, s.station_name]));
  const stationAreas = new Map(
    (stationsJson as TrpStation[]).map((s) => [
      s.station_id,
      (s.suica_areas && s.suica_areas.length > 0 ? s.suica_areas[0] : 'NONE') as SuicaArea,
    ])
  );
  const grouped = new Map<
    string,
    {
      edgeCount: number;
      adj: Map<string, string[]>;
      names: Map<string, string>;
      order: string[];
      edgeAreas: Map<string, SuicaArea>;
    }
  >();

  for (const e of edgesJson as TrpEdge[]) {
    let g = grouped.get(e.line_name);
    if (!g) {
      g = { edgeCount: 0, adj: new Map(), names: new Map(), order: [], edgeAreas: new Map() };
      grouped.set(e.line_name, g);
    }
    g.edgeCount += 1;
    const ek =
      e.from_station_id < e.to_station_id
        ? e.from_station_id + '|' + e.to_station_id
        : e.to_station_id + '|' + e.from_station_id;
    const eArea: SuicaArea = e.suica_area ?? 'CAPITAL';
    if (!g.edgeAreas.has(ek) || (g.edgeAreas.get(ek) === 'NONE' && eArea !== 'NONE')) {
      g.edgeAreas.set(ek, eArea);
    }
    if (!g.names.has(e.from_station_id)) {
      g.names.set(e.from_station_id, stationNames.get(e.from_station_id) ?? e.from_station_id);
      g.order.push(e.from_station_id);
      g.adj.set(e.from_station_id, []);
    }
    if (!g.names.has(e.to_station_id)) {
      g.names.set(e.to_station_id, stationNames.get(e.to_station_id) ?? e.to_station_id);
      g.order.push(e.to_station_id);
      g.adj.set(e.to_station_id, []);
    }
    const fa = g.adj.get(e.from_station_id)!;
    if (!fa.includes(e.to_station_id)) fa.push(e.to_station_id);
    const ta = g.adj.get(e.to_station_id)!;
    if (!ta.includes(e.from_station_id)) ta.push(e.from_station_id);
  }

  cachedBundledLines = Array.from(grouped.entries())
    .sort((a, b) => b[1].edgeCount - a[1].edgeCount)
    .map(([lineName, g]) => {
      const visited = new Set<string>();
      const orderedIds: string[] = [];
      const walkFrom = (startId: string) => {
        const stack = [startId];
        while (stack.length > 0) {
          const cur = stack.pop()!;
          if (visited.has(cur)) continue;
          visited.add(cur);
          orderedIds.push(cur);
          const nexts = g.adj.get(cur) || [];
          for (let i = nexts.length - 1; i >= 0; i--) {
            if (!visited.has(nexts[i])) stack.push(nexts[i]);
          }
        }
      };
      const firstEndpoint = g.order.find((id) => (g.adj.get(id) || []).length === 1);
      if (firstEndpoint) walkFrom(firstEndpoint);
      else if (g.order.length > 0) walkFrom(g.order[0]);
      for (const id of g.order) {
        if (!visited.has(id) && (g.adj.get(id) || []).length <= 1) walkFrom(id);
      }
      for (const id of g.order) {
        if (!visited.has(id)) walkFrom(id);
      }
      return {
        line_name: lineName,
        stations: orderedIds.map((id) => ({
          station_id: id,
          station_name: g.names.get(id) || id,
          suica_area: stationAreas.get(id) || 'NONE',
        })),
        edge_areas: Object.fromEntries(g.edgeAreas.entries()),
      };
    });

  return cachedBundledLines;
}
