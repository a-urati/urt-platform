import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { KANTO_ADDITIONAL_JR_LINES } from '../data/areas/kanto_lines.ts';
import { KANTO_UPGRADED_JR_LINES } from '../data/areas/kanto_upgraded_lines.ts';
import { KANTO_PHASE2_JR_LINES } from '../data/areas/kanto_phase2_lines.ts';
import { KANTO_PHASE3_JR_LINES } from '../data/areas/kanto_phase3_lines.ts';
import { KANTO_PHASE4A1_JR_LINES } from '../data/areas/kanto_phase4a1_lines.ts';
import { KANTO_PHASE4A2_JR_LINES } from '../data/areas/kanto_phase4a2_lines.ts';
import { KANTO_PHASE4B_JR_LINES } from '../data/areas/kanto_phase4b_lines.ts';
import { NAGANO_PHASE5A_JR_LINES } from '../data/areas/nagano_phase5a_lines.ts';
import { NIIGATA_PHASE5B_JR_LINES } from '../data/areas/niigata_phase5b_lines.ts';
import { NIIGATA_PHASE5C_JR_LINES } from '../data/areas/niigata_phase5c_lines.ts';
import { TOHOKU_PHASE6A_JR_LINES } from '../data/areas/tohoku_phase6a_lines.ts';
import { TOHOKU_PHASE6B_JR_LINES } from '../data/areas/tohoku_phase6b_lines.ts';
import { TOHOKU_PHASE6C_JR_LINES } from '../data/areas/tohoku_phase6c_lines.ts';
import { TOHOKU_PHASE7A_JR_LINES } from '../data/areas/tohoku_phase7a_lines.ts';
import { TOHOKU_PHASE7B_JR_LINES } from '../data/areas/tohoku_phase7b_lines.ts';
import { TOKYO_METRO_JR_LINES } from '../src/metro_seed_data.ts';
import type { TrpEdge, TrpStation, SuicaArea } from '../src/types.ts';

const ROOT_DIR = path.resolve(import.meta.dirname, '../../..');
const DATA_DIR = path.resolve(import.meta.dirname, '../data');

const JR_EAST_OPERATOR = '東日本旅客鉄道';
const JR_EAST_FORMAL_LINE_NAMES = new Set([
  '山手線', '中央線', '東海道線', '東北線', '総武線', '武蔵野線', '南武線',
  '赤羽線', '常磐線', '横浜線', '根岸線', '川越線', '横須賀線', '京葉線',
  '高崎線', '青梅線', '五日市線', '八高線', '相模線', '鶴見線', '外房線',
  '内房線', '成田線', '東金線', '久留里線', '鹿島線', '両毛線', '水戸線',
  '日光線', '烏山線', '吾妻線', '上越線', '伊東線',
]);

interface MlitStationRow {
  id: string;
  name: string;
  line_name: string;
  operator_name?: string;
  pref_code: string;
  muni_code: string;
  lat: number;
  lng: number;
}

interface StopMappingRow {
  ntf_stop_id: string;
  trp_station_id: string;
  line_name: string;
}

function normName(name: string): string {
  return name.replace(/駅$/, '').replace(/[ヶケ]/g, 'ケ').replace(/[ノの]/g, 'ノ').trim();
}

const JR_EAST_BOUNDARY_STATIONS = new Set([
  '20|大糸線|南小谷', // JR東日本管理の会社境界駅（MLIT上はJR西日本名義のみ収録）
]);

function isJrEastConventional(row: MlitStationRow): boolean {
  if (/新幹線/.test(row.line_name)) return false;
  if (JR_EAST_BOUNDARY_STATIONS.has(`${row.pref_code}|${row.line_name}|${row.name}`)) return true;
  if (row.operator_name && row.operator_name.trim() !== '') {
    return row.operator_name.trim() === JR_EAST_OPERATOR;
  }
  return JR_EAST_FORMAL_LINE_NAMES.has(row.line_name);
}

function loadMlitStations(): MlitStationRow[] {
  const fileArgIdx = process.argv.indexOf('--mlit-file');
  if (fileArgIdx >= 0 && process.argv[fileArgIdx + 1]) {
    const p = path.resolve(process.cwd(), process.argv[fileArgIdx + 1]);
    return JSON.parse(fs.readFileSync(p, 'utf8')) as MlitStationRow[];
  }
  const raw = execFileSync('git', ['show', 'origin/data:rail/mlit_stations.json'], {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const parsed = JSON.parse(raw) as MlitStationRow[];
  if (!Array.isArray(parsed) || parsed.length < 1000) {
    throw new Error(`Invalid mlit_stations.json loaded (count=${parsed?.length ?? 0})`);
  }
  return parsed;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function sqlStr(v: string): string {
  return `'${v.replace(/'/g, "''")}'`;
}

function main() {
  const allMlit = loadMlitStations();
  const jrMlit = allMlit.filter(isJrEastConventional);
  const hasOperatorName = allMlit.some((r) => Boolean(r.operator_name));
  console.log(
    `[INFO] Loaded mlit_stations.json: total=${allMlit.length}, jr_east_conventional=${jrMlit.length}, operator_name=${hasOperatorName ? 'present' : 'fallback_line_whitelist'}`
  );

  const stationMap = new Map<string, TrpStation>();
  const edgeSet = new Set<string>();
  const edges: TrpEdge[] = [];

  const areaLines = [...KANTO_UPGRADED_JR_LINES, ...KANTO_ADDITIONAL_JR_LINES, ...KANTO_PHASE2_JR_LINES, ...KANTO_PHASE3_JR_LINES, ...KANTO_PHASE4A1_JR_LINES, ...KANTO_PHASE4A2_JR_LINES, ...KANTO_PHASE4B_JR_LINES, ...NAGANO_PHASE5A_JR_LINES, ...NIIGATA_PHASE5B_JR_LINES, ...NIIGATA_PHASE5C_JR_LINES, ...TOHOKU_PHASE6A_JR_LINES, ...TOHOKU_PHASE6B_JR_LINES, ...TOHOKU_PHASE6C_JR_LINES, ...TOHOKU_PHASE7A_JR_LINES, ...TOHOKU_PHASE7B_JR_LINES];
  const replacedLineNames = new Set(
    areaLines.map((l) => l.replacesLineName).filter((n): n is string => Boolean(n))
  );

  const SUICA_AREA_ORDER: readonly SuicaArea[] = ['CAPITAL', 'SENDAI', 'NIIGATA', 'MORIOKA', 'AKITA', 'AOMORI', 'NONE'];
  const VALID_SUICA_AREAS = new Set<string>(SUICA_AREA_ORDER);
  const VALID_LINE_CATEGORIES = new Set<string>(['KANSEN', 'CHIHOU']);
  const stationSuicaSets = new Map<string, Set<SuicaArea>>();
  const addStationSuica = (stationId: string, areas: readonly SuicaArea[]) => {
    let set = stationSuicaSets.get(stationId);
    if (!set) {
      set = new Set<SuicaArea>();
      stationSuicaSets.set(stationId, set);
    }
    for (const a of areas) set.add(a);
  };

  for (const line of TOKYO_METRO_JR_LINES) {
    const skipEdges = replacedLineNames.has(line.lineName);
    for (let i = 0; i < line.stations.length; i++) {
      const node = line.stations[i];
      addStationSuica(node.id, ['CAPITAL']);
      if (!stationMap.has(node.id)) {
        stationMap.set(node.id, {
          station_id: node.id,
          station_name: node.name,
          station_kana: node.kana,
          pref_code: node.pref,
          muni_code: node.muni,
          lat: node.lat,
          lng: node.lng,
          zone_type: node.zone,
          is_major_hub: node.hub ?? 0,
          fare_category: 'KANSEN',
          reentry_minutes: node.hub ? 5 : 4,
          suica_areas: ['CAPITAL'],
          suburban_area: 'TOKYO',
        });
      }
      if (!skipEdges && i > 0) {
        const prev = line.stations[i - 1];
        const edgeKey = prev.id < node.id ? `${prev.id}::${node.id}::${line.lineName}` : `${node.id}::${prev.id}::${line.lineName}`;
        if (!edgeSet.has(edgeKey) && node.kmFromPrev > 0) {
          edgeSet.add(edgeKey);
          edges.push({
            from_station_id: prev.id,
            to_station_id: node.id,
            line_name: line.lineName,
            operating_km: node.kmFromPrev,
            pseudo_km: node.kmFromPrev,
            line_category: 'KANSEN',
            suica_area: 'CAPITAL',
          });
        }
      }
    }
  }

  for (const line of areaLines) {
    const lineCategory = line.lineCategory ?? 'KANSEN';
    const suicaArea = line.suicaArea ?? 'CAPITAL';
    if (!VALID_LINE_CATEGORIES.has(lineCategory)) {
      throw new Error(`Invalid lineCategory "${lineCategory}" on ${line.lineName}`);
    }
    if (!VALID_SUICA_AREAS.has(suicaArea)) {
      throw new Error(`Invalid suicaArea "${suicaArea}" on ${line.lineName}`);
    }
    let lineTotalKm = 0;
    for (let i = 0; i < line.stations.length; i++) {
      const node = line.stations[i];
      const nodeSuicaAreas = node.suicaAreas && node.suicaAreas.length > 0 ? node.suicaAreas : [suicaArea];
      for (const a of nodeSuicaAreas) {
        if (!VALID_SUICA_AREAS.has(a)) {
          throw new Error(`Invalid node suicaArea "${a}" on ${line.lineName} / ${node.id}`);
        }
      }
      if (node.suicaAreaFromPrev && !VALID_SUICA_AREAS.has(node.suicaAreaFromPrev)) {
        throw new Error(`Invalid suicaAreaFromPrev "${node.suicaAreaFromPrev}" on ${line.lineName} / ${node.id}`);
      }
      addStationSuica(node.id, nodeSuicaAreas);
      const existingSt = stationMap.get(node.id);
      if (existingSt) {
        if (normName(existingSt.station_name) !== normName(node.name) || existingSt.pref_code !== node.pref) {
          throw new Error(
            `Station ID collision on ${node.id}: existing="${existingSt.station_name}"(pref=${existingSt.pref_code}) vs new="${node.name}"(pref=${node.pref}) in ${line.lineName}`
          );
        }
      } else {
        let lat = node.lat;
        let lng = node.lng;
        let muni = node.muni;
        if (lat === undefined || lng === undefined || !muni) {
          const targetName = normName(node.name);
          const matches = jrMlit.filter(
            (r) =>
              normName(r.name) === targetName &&
              r.pref_code === node.pref &&
              line.mlitLines.includes(r.line_name)
          );
          if (matches.length === 0) {
            throw new Error(`MLIT station not found for ${node.id} (${node.name}, pref=${node.pref}, lines=${line.mlitLines.join('/')})`);
          }
          const avgLat = matches.reduce((s, m) => s + Number(m.lat), 0) / matches.length;
          const avgLng = matches.reduce((s, m) => s + Number(m.lng), 0) / matches.length;
          lat = Number(avgLat.toFixed(6));
          lng = Number(avgLng.toFixed(6));
          muni = matches[0].muni_code;
        }
        stationMap.set(node.id, {
          station_id: node.id,
          station_name: node.name,
          station_kana: node.kana,
          pref_code: node.pref,
          muni_code: muni,
          lat,
          lng,
          zone_type: node.zone ?? (lineCategory === 'CHIHOU' ? 'CHIHOU' : 'KANSEN'),
          is_major_hub: node.hub ?? 0,
          fare_category: lineCategory,
          reentry_minutes: node.reentryMinutes ?? (node.hub ? 5 : 4),
          suica_areas: [suicaArea],
          suburban_area: 'TOKYO',
        });
      }
      if (i > 0) {
        const prev = line.stations[i - 1];
        const edgeKey = prev.id < node.id ? `${prev.id}::${node.id}::${line.lineName}` : `${node.id}::${prev.id}::${line.lineName}`;
        lineTotalKm += node.kmFromPrev;
        const resolvedPseudoKm = node.pseudoKmFromPrev ?? node.kmFromPrev;
        if (lineCategory === 'CHIHOU') {
          const expectedPseudo = Number((node.kmFromPrev * 1.1).toFixed(2));
          if (Math.abs(resolvedPseudoKm - expectedPseudo) > 0.05) {
            throw new Error(
              `CHIHOU pseudoKm mismatch on ${line.lineName} (${prev.name}->${node.name}): op=${node.kmFromPrev}, pseudo=${resolvedPseudoKm}, expected~${expectedPseudo}`
            );
          }
        }
        if (!edgeSet.has(edgeKey) && node.kmFromPrev > 0) {
          edgeSet.add(edgeKey);
          edges.push({
            from_station_id: prev.id,
            to_station_id: node.id,
            line_name: line.lineName,
            operating_km: node.kmFromPrev,
            pseudo_km: resolvedPseudoKm,
            line_category: lineCategory,
            suica_area: node.suicaAreaFromPrev ?? suicaArea,
          });
        }
      }
    }
    if (line.expectedTotalKm !== undefined && Math.abs(lineTotalKm - line.expectedTotalKm) > 0.05) {
      throw new Error(
        `Total operating km mismatch on ${line.lineName}: sum=${lineTotalKm.toFixed(1)}km vs expected=${line.expectedTotalKm}km`
      );
    }
  }

  for (const st of stationMap.values()) {
    const raw = stationSuicaSets.get(st.station_id);
    const merged = raw ? SUICA_AREA_ORDER.filter((a) => a !== 'NONE' && raw.has(a)) : [];
    st.suica_areas = merged.length > 0 ? merged : ['NONE'];
  }

  const stations = Array.from(stationMap.values());
  const byNormName = new Map<string, TrpStation[]>();
  for (const st of stations) {
    const key = normName(st.station_name);
    const arr = byNormName.get(key) ?? [];
    arr.push(st);
    byNormName.set(key, arr);
  }

  for (const group of byNormName.values()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (a.pref_code === b.pref_code) {
          const dist = haversineKm(a.lat, a.lng, b.lat, b.lng);
          if (dist <= 1.0) {
            throw new Error(
              `Duplicate nearby station with different IDs: ${a.station_name} (${a.station_id} vs ${b.station_id}, dist=${dist.toFixed(3)}km)`
            );
          }
        }
      }
    }
  }

  const mappings: StopMappingRow[] = [];
  const mappedStations = new Set<string>();

  for (const row of jrMlit) {
    const candidates = byNormName.get(normName(row.name));
    if (!candidates) continue;

    let best: TrpStation | null = null;
    let bestDist = Infinity;
    for (const st of candidates) {
      if (st.pref_code !== row.pref_code) continue;
      const d = haversineKm(row.lat, row.lng, st.lat, st.lng);
      if (d <= 0.8 && d < bestDist) {
        bestDist = d;
        best = st;
      }
    }
    if (best) {
      mappings.push({
        ntf_stop_id: `rail_mlit_all_${row.id}`,
        trp_station_id: best.station_id,
        line_name: row.line_name,
      });
      mappedStations.add(best.station_id);
    }
  }

  mappings.sort((a, b) => a.ntf_stop_id.localeCompare(b.ntf_stop_id));

  const unmapped = stations.filter((s) => !mappedStations.has(s.station_id));
  if (unmapped.length > 0) {
    console.error(`[ERROR] Unmapped stations (${unmapped.length}):`);
    for (const u of unmapped) {
      console.error(`  - ${u.station_id} (${u.station_name}, pref=${u.pref_code}, lat=${u.lat}, lng=${u.lng})`);
    }
    process.exit(1);
  }

  const sqlLines: string[] = [
    '-- Generated by packages/trp/scripts/import_from_ntf_stops.ts',
    '-- Syncs trp_stations and active rail_mlit_all_* trp_stop_mappings',
  ];

  for (const s of stations) {
    sqlLines.push(
      `INSERT INTO trp_stations (station_id, station_name, station_kana, pref_code, muni_code, lat, lng, zone_type, is_major_hub, fare_category, reentry_minutes, updated_at) ` +
        `VALUES (${sqlStr(s.station_id)}, ${sqlStr(s.station_name)}, ${sqlStr(s.station_kana)}, ${sqlStr(s.pref_code)}, ${sqlStr(s.muni_code)}, ${s.lat}, ${s.lng}, ${sqlStr(s.zone_type)}, ${s.is_major_hub}, ${sqlStr(s.fare_category ?? 'KANSEN')}, ${s.reentry_minutes ?? 4}, datetime('now')) ` +
        `ON CONFLICT(station_id) DO UPDATE SET station_name=excluded.station_name, station_kana=excluded.station_kana, pref_code=excluded.pref_code, muni_code=excluded.muni_code, lat=excluded.lat, lng=excluded.lng, zone_type=excluded.zone_type, is_major_hub=excluded.is_major_hub, fare_category=excluded.fare_category, reentry_minutes=excluded.reentry_minutes, updated_at=datetime('now') ` +
        `WHERE trp_stations.station_name IS NOT excluded.station_name OR trp_stations.station_kana IS NOT excluded.station_kana OR trp_stations.pref_code IS NOT excluded.pref_code OR trp_stations.muni_code IS NOT excluded.muni_code OR trp_stations.lat IS NOT excluded.lat OR trp_stations.lng IS NOT excluded.lng OR trp_stations.zone_type IS NOT excluded.zone_type OR trp_stations.is_major_hub IS NOT excluded.is_major_hub OR trp_stations.fare_category IS NOT excluded.fare_category OR trp_stations.reentry_minutes IS NOT excluded.reentry_minutes;`
    );
  }

  for (const m of mappings) {
    sqlLines.push(
      `INSERT INTO trp_stop_mappings (ntf_stop_id, trp_station_id, line_name) VALUES (${sqlStr(m.ntf_stop_id)}, ${sqlStr(m.trp_station_id)}, ${sqlStr(m.line_name)}) ` +
        `ON CONFLICT(ntf_stop_id) DO UPDATE SET trp_station_id=excluded.trp_station_id, line_name=excluded.line_name ` +
        `WHERE trp_stop_mappings.trp_station_id IS NOT excluded.trp_station_id OR trp_stop_mappings.line_name IS NOT excluded.line_name;`
    );
  }
  const activeMappingIds = mappings.map((m) => sqlStr(m.ntf_stop_id)).join(', ');
  if (activeMappingIds.length > 0) {
    sqlLines.push(`DELETE FROM trp_stop_mappings WHERE ntf_stop_id NOT IN (${activeMappingIds});`);
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(DATA_DIR, 'jre_stations.json'), JSON.stringify(stations, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(DATA_DIR, 'jre_edges.json'), JSON.stringify(edges, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(DATA_DIR, 'jre_stop_mappings.json'), JSON.stringify(mappings, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(DATA_DIR, 'sync_trp_catalog.sql'), sqlLines.join('\n') + '\n', 'utf8');

  console.log(
    `[OK] Stations: ${stations.length}, Edges: ${edges.length}, NTF Mappings: ${mappings.length} (100% station coverage)`
  );
}

main();
