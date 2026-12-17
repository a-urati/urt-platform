import fs from 'node:fs';
import path from 'node:path';
import { FARE_REVISION, pairKey, resolvePairFare } from '../src/fare_rules.ts';
import type { TrpEdge, TrpStation, ZoneType } from '../src/types.ts';

const DATA_DIR = path.resolve(import.meta.dirname, '../data');
const STATIONS_FILE = path.join(DATA_DIR, 'jre_stations.json');
const EDGES_FILE = path.join(DATA_DIR, 'jre_edges.json');
const OVERRIDES_FILE = path.join(DATA_DIR, 'fare_overrides.json');

interface OverrideEntry {
  fromId: string;
  toId: string;
  fromName?: string;
  toName?: string;
  officialFare: number;
  verifiedAt?: string;
  note?: string;
}

interface BenchmarkCase {
  fromId: string;
  toId: string;
  expectedFare: number;
  memo: string;
}

// 2026年3月14日改定後の主要ベンチマーク（公式資料照合用）
const BENCHMARKS: BenchmarkCase[] = [
  { fromId: 'jre_tokyo', toId: 'jre_kanda', expectedFare: 155, memo: '1-3km 幹線' },
  { fromId: 'jre_shinjuku', toId: 'jre_ikebukuro', expectedFare: 199, memo: '4-6km 幹線' },
  { fromId: 'jre_tokyo', toId: 'jre_shinagawa', expectedFare: 209, memo: '7-10km 幹線' },
  { fromId: 'jre_tokyo', toId: 'jre_shinjuku', expectedFare: 253, memo: '11-15km 幹線' },
  { fromId: 'jre_tokyo', toId: 'jre_ikebukuro', expectedFare: 253, memo: '11-15km 幹線' },
  { fromId: 'jre_kokubunji', toId: 'jre_musashikosugi', expectedFare: 528, memo: '26-30km 幹線' },
  { fromId: 'jre_shinagawa', toId: 'jre_yokohama', expectedFare: 341, memo: '継続特定区間（品川-横浜）' },
  { fromId: 'jre_shinjuku', toId: 'jre_hachioji', expectedFare: 616, memo: '継続特定区間（新宿-八王子）' },
  { fromId: 'jre_tokyo', toId: 'jre_yokohama', expectedFare: 528, memo: '26-30km 幹線' },
  { fromId: 'jre_tokyo', toId: 'jre_tachikawa', expectedFare: 715, memo: '36-40km 幹線（37.5km）' },
  { fromId: 'jre_tokyo', toId: 'jre_hachioji', expectedFare: 902, memo: '46-50km 幹線（47.4km）' },
];

function loadJson<T>(p: string, fallback: T): T {
  if (!fs.existsSync(p)) return fallback;
  return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
}

function zoneRank(z: ZoneType): number {
  if (z === 'YAMANOTE') return 1;
  if (z === 'DENSHA') return 2;
  if (z === 'KANSEN') return 3;
  return 4;
}

function mergeZone(a: ZoneType, b: ZoneType): ZoneType {
  return zoneRank(a) >= zoneRank(b) ? a : b;
}

function main() {
  const stations = loadJson<TrpStation[]>(STATIONS_FILE, []);
  const edges = loadJson<TrpEdge[]>(EDGES_FILE, []);
  const overridesRaw = loadJson<OverrideEntry[]>(OVERRIDES_FILE, []);

  const stationMap = new Map(stations.map((s) => [s.station_id, s]));
  const overrides = new Map(
    overridesRaw.map((o) => [pairKey(o.fromId, o.toId), { officialFare: o.officialFare, verifiedAt: o.verifiedAt }])
  );

  const adj = new Map<string, Array<{ to: string; opKm: number; psKm: number }>>();
  for (const e of edges) {
    if (!adj.has(e.from_station_id)) adj.set(e.from_station_id, []);
    if (!adj.has(e.to_station_id)) adj.set(e.to_station_id, []);
    adj.get(e.from_station_id)!.push({ to: e.to_station_id, opKm: e.operating_km, psKm: e.pseudo_km });
    adj.get(e.to_station_id)!.push({ to: e.from_station_id, opKm: e.operating_km, psKm: e.pseudo_km });
  }

  function shortestPath(srcId: string, dstId: string) {
    const src = stationMap.get(srcId);
    if (!src) return null;
    const distOp = new Map<string, number>([[srcId, 0]]);
    const distPs = new Map<string, number>([[srcId, 0]]);
    const pathZone = new Map<string, ZoneType>([[srcId, src.zone_type]]);
    const visited = new Set<string>();

    while (true) {
      let cur: string | null = null;
      let best = Infinity;
      for (const [id, d] of distOp) {
        if (!visited.has(id) && d < best) {
          best = d;
          cur = id;
        }
      }
      if (!cur) break;
      if (cur === dstId) break;
      visited.add(cur);

      const curZone = pathZone.get(cur)!;
      const curPs = distPs.get(cur)!;
      for (const e of adj.get(cur) ?? []) {
        if (visited.has(e.to)) continue;
        const nextSt = stationMap.get(e.to);
        if (!nextSt) continue;
        const candOp = best + e.opKm;
        if (candOp < (distOp.get(e.to) ?? Infinity)) {
          distOp.set(e.to, candOp);
          distPs.set(e.to, curPs + e.psKm);
          pathZone.set(e.to, mergeZone(curZone, nextSt.zone_type));
        }
      }
    }

    const opKm = distOp.get(dstId);
    const psKm = distPs.get(dstId);
    const zone = pathZone.get(dstId);
    if (opKm === undefined || psKm === undefined || !zone) return null;
    return { opKm, psKm, zone };
  }

  console.log(`=== JR East Fare Benchmark Check (Revision: ${FARE_REVISION}) ===`);
  let mismatchCount = 0;

  for (const b of BENCHMARKS) {
    const fromSt = stationMap.get(b.fromId);
    const toSt = stationMap.get(b.toId);
    if (!fromSt || !toSt) {
      console.log(`[SKIP] ${b.fromId} -> ${b.toId} (駅IDがマスタに未登録)`);
      continue;
    }

    const sp = shortestPath(b.fromId, b.toId);
    if (!sp) {
      console.log(`[NG]   ${fromSt.station_name} -> ${toSt.station_name}: 経路なし`);
      mismatchCount++;
      continue;
    }

    const resolved = resolvePairFare({
      fromId: b.fromId,
      toId: b.toId,
      zone: sp.zone,
      operatingKm: sp.opKm,
      pseudoKm: sp.psKm,
      overrides,
    });

    const ok = resolved.icFare === b.expectedFare;
    if (!ok) mismatchCount++;
    const mark = ok ? '[OK]  ' : '[DIFF]';
    console.log(
      `${mark} ${fromSt.station_name} -> ${toSt.station_name} | 計算=${resolved.icFare}円 (期待=${b.expectedFare}円) | 営業キロ=${sp.opKm.toFixed(1)}km | ${resolved.category} | ${b.memo}`
    );
  }

  console.log(`\n完了: 不一致 ${mismatchCount} 件`);
  if (mismatchCount > 0) {
    console.log('※ [DIFF] が出た区間は営業キロ誤差または継続特定区間です。確認後に jre_edges.json または fare_overrides.json へ反映してください。');
  }
}

main();
