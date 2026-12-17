import fs from 'node:fs';
import path from 'node:path';
import {
  FARE_REVISION,
  normalizeFareCategory,
  pairKey,
  resolvePairFare,
} from '../src/fare_rules.ts';
import type { TrpEdge, TrpStation, ZoneType } from '../src/types.ts';

/**
 * ローカル実行用: 駅・隣接エッジ・マッピングJSONとオーバーライドJSONから全ペアIC運賃SQLを生成する
 * 実行例: npm run build:trp-data --prefix packages/trp
 */

const DATA_DIR = path.resolve(import.meta.dirname, '../data');
const OUT_SQL = path.join(DATA_DIR, 'seed_trp_fares.sql');

interface OverrideEntry {
  fromId: string;
  toId: string;
  officialFare: number;
  verifiedAt?: string;
}

interface StopMappingEntry {
  ntf_stop_id: string;
  trp_station_id: string;
  line_name: string;
}

function loadJsonOrDefault<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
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
  const stations = loadJsonOrDefault<TrpStation[]>(path.join(DATA_DIR, 'jre_stations.json'), []);
  const edges = loadJsonOrDefault<TrpEdge[]>(path.join(DATA_DIR, 'jre_edges.json'), []);
  const mappings = loadJsonOrDefault<StopMappingEntry[]>(path.join(DATA_DIR, 'jre_stop_mappings.json'), []);
  const overridesRaw = loadJsonOrDefault<OverrideEntry[]>(path.join(DATA_DIR, 'fare_overrides.json'), []);

  if (stations.length === 0 || edges.length === 0) {
    console.error('[ERROR] 先に npm run import:trp-stops を実行して駅・路線データを生成してください。');
    process.exit(1);
  }

  const overrides = new Map<string, { officialFare: number; verifiedAt?: string }>(
    overridesRaw.map((o) => [
      pairKey(o.fromId, o.toId),
      { officialFare: o.officialFare, verifiedAt: o.verifiedAt },
    ])
  );

  const stationMap = new Map(stations.map((s) => [s.station_id, s]));
  const adj = new Map<string, Array<{ to: string; opKm: number; psKm: number }>>();
  for (const e of edges) {
    if (!adj.has(e.from_station_id)) adj.set(e.from_station_id, []);
    if (!adj.has(e.to_station_id)) adj.set(e.to_station_id, []);
    adj.get(e.from_station_id)!.push({ to: e.to_station_id, opKm: e.operating_km, psKm: e.pseudo_km });
    adj.get(e.to_station_id)!.push({ to: e.from_station_id, opKm: e.operating_km, psKm: e.pseudo_km });
  }

  const esc = (v: string) => `'${v.replace(/'/g, "''")}'`;
  const escOrNull = (v: string | null) => (v === null ? 'NULL' : esc(v));
  const sqlLines: string[] = [
    `-- Generated for JR East fare revision: ${FARE_REVISION}`,
    'DELETE FROM trp_edges;',
  ];

  for (const s of stations) {
    const fareCat = normalizeFareCategory(s.zone_type);
    const reentryMin = s.reentry_minutes ?? (s.is_major_hub === 1 ? 6 : 3);
    sqlLines.push(
      `INSERT INTO trp_stations (station_id, station_name, station_kana, pref_code, muni_code, lat, lng, zone_type, fare_category, is_major_hub, reentry_minutes, updated_at) ` +
      `VALUES (${esc(s.station_id)}, ${esc(s.station_name)}, ${esc(s.station_kana)}, ${esc(s.pref_code)}, ${esc(s.muni_code)}, ${s.lat}, ${s.lng}, ${esc(s.zone_type)}, ${esc(fareCat)}, ${s.is_major_hub}, ${reentryMin}, datetime('now')) ` +
      `ON CONFLICT(station_id) DO UPDATE SET station_name=excluded.station_name, station_kana=excluded.station_kana, zone_type=excluded.zone_type, fare_category=excluded.fare_category, is_major_hub=excluded.is_major_hub, updated_at=datetime('now');`
    );
  }

  for (const m of mappings) {
    sqlLines.push(
      `INSERT INTO trp_stop_mappings (ntf_stop_id, trp_station_id, line_name) ` +
      `VALUES (${esc(m.ntf_stop_id)}, ${esc(m.trp_station_id)}, ${esc(m.line_name)}) ` +
      `ON CONFLICT(ntf_stop_id) DO UPDATE SET trp_station_id=excluded.trp_station_id, line_name=excluded.line_name;`
    );
  }

  for (const e of edges) {
    sqlLines.push(
      `INSERT INTO trp_edges (from_station_id, to_station_id, line_name, operating_km, pseudo_km) ` +
      `VALUES (${esc(e.from_station_id)}, ${esc(e.to_station_id)}, ${esc(e.line_name)}, ${e.operating_km}, ${e.pseudo_km});`
    );
  }

  // 全駅ペア最短経路（Dijkstra）で営業キロ・換算キロ・適用運賃区分を算出
  let pairCount = 0;
  for (const src of stations) {
    const distOp = new Map<string, number>([[src.station_id, 0]]);
    const distPs = new Map<string, number>([[src.station_id, 0]]);
    const pathZone = new Map<string, ZoneType>([[src.station_id, src.zone_type]]);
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
      visited.add(cur);

      const curZone = pathZone.get(cur)!;
      const curPs = distPs.get(cur)!;

      for (const nextEdge of adj.get(cur) ?? []) {
        if (visited.has(nextEdge.to)) continue;
        const nextSt = stationMap.get(nextEdge.to);
        if (!nextSt) continue;

        const candOp = best + nextEdge.opKm;
        if (candOp < (distOp.get(nextEdge.to) ?? Infinity)) {
          distOp.set(nextEdge.to, candOp);
          distPs.set(nextEdge.to, curPs + nextEdge.psKm);
          pathZone.set(nextEdge.to, mergeZone(curZone, nextSt.zone_type));
        }
      }
    }

    for (const dst of stations) {
      if (src.station_id === dst.station_id) continue;
      const opKm = distOp.get(dst.station_id);
      const psKm = distPs.get(dst.station_id);
      const zone = pathZone.get(dst.station_id);
      if (opKm === undefined || psKm === undefined || !zone) continue;

      const resolved = resolvePairFare({
        fromId: src.station_id,
        toId: dst.station_id,
        zone,
        operatingKm: opKm,
        pseudoKm: psKm,
        overrides,
      });

      const ov = overrides.get(pairKey(src.station_id, dst.station_id));
      const verifiedAtExpr =
        resolved.isVerified === 1
          ? (ov?.verifiedAt ? esc(ov.verifiedAt) : "datetime('now')")
          : 'NULL';

      sqlLines.push(
        `INSERT INTO trp_fare_matrix (from_station_id, to_station_id, ic_fare, fare_category, is_verified, verified_at, verification_source, fare_revision) ` +
        `VALUES (${esc(src.station_id)}, ${esc(dst.station_id)}, ${resolved.icFare}, ${esc(resolved.category)}, ${resolved.isVerified}, ${verifiedAtExpr}, ${escOrNull(resolved.verificationSource)}, ${esc(resolved.fareRevision)}) ` +
        `ON CONFLICT(from_station_id, to_station_id) DO UPDATE SET ` +
        `ic_fare=excluded.ic_fare, fare_category=excluded.fare_category, is_verified=excluded.is_verified, ` +
        `verified_at=excluded.verified_at, verification_source=excluded.verification_source, fare_revision=excluded.fare_revision, ` +
        `discrepancy_reports=CASE WHEN trp_fare_matrix.fare_revision != excluded.fare_revision THEN 0 ELSE trp_fare_matrix.discrepancy_reports END ` +
        `WHERE trp_fare_matrix.fare_revision != excluded.fare_revision OR trp_fare_matrix.is_verified = 0 OR excluded.is_verified = 1;`
      );
      pairCount++;
    }
  }

  fs.mkdirSync(path.dirname(OUT_SQL), { recursive: true });
  fs.writeFileSync(OUT_SQL, sqlLines.join('\n') + '\n', 'utf8');
  console.log(`[OK] Revision ${FARE_REVISION}: Generated ${stations.length} stations, ${edges.length} edges, ${pairCount} pairs -> ${OUT_SQL}`);
}

main();
