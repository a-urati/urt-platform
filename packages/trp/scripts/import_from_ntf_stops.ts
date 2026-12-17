import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { TOKYO_METRO_JR_LINES } from '../src/metro_seed_data.ts';
import type { TrpEdge, TrpStation } from '../src/types.ts';

/**
 * 首都圏JR東日本 統合駅マスタ・隣接グラフ・ntf-db stops マッピング構築スクリプト
 * 1. TOKYO_METRO_JR_LINES から重複排除した統合駅マスタ(jre_stations.json)と隣接エッジ(jre_edges.json)を生成
 * 2. ローカルの ntf-db (stops テーブル type='rail') を参照し、JR東日本駅との stop_id マッピング(jre_stop_mappings.json)を自動生成
 */

const ROOT_DIR = path.resolve(import.meta.dirname, '../../..');
const DATA_DIR = path.resolve(import.meta.dirname, '../data');

interface NtfRailStopRow {
  stop_id: string;
  name: string;
  line_name: string;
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

function queryLocalNtfRailStops(): NtfRailStopRow[] {
  try {
    const sql = `SELECT stop_id, name, line_name, pref_code, muni_code, lat, lng FROM stops WHERE type = 'rail' AND is_active = 1;`;
    const out = execFileSync(
      'npx',
      [
        'wrangler',
        'd1',
        'execute',
        'ntf-db',
        '--local',
        '--json',
        '--command',
        sql,
        '--config',
        'packages/ntf/wrangler.jsonc',
        '--persist-to',
        '.wrangler/state',
      ],
      { cwd: ROOT_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    const parsed = JSON.parse(out);
    return (parsed?.[0]?.results ?? []) as NtfRailStopRow[];
  } catch {
    return [];
  }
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

function main() {
  const stationMap = new Map<string, TrpStation>();
  const edgeSet = new Set<string>();
  const edges: TrpEdge[] = [];

  for (const line of TOKYO_METRO_JR_LINES) {
    for (let i = 0; i < line.stations.length; i++) {
      const node = line.stations[i];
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
        });
      }

      if (i > 0) {
        const prev = line.stations[i - 1];
        const edgeKey =
          prev.id < node.id
            ? `${prev.id}::${node.id}::${line.lineName}`
            : `${node.id}::${prev.id}::${line.lineName}`;
        if (!edgeSet.has(edgeKey) && node.kmFromPrev > 0) {
          edgeSet.add(edgeKey);
          edges.push({
            from_station_id: prev.id,
            to_station_id: node.id,
            line_name: line.lineName,
            operating_km: node.kmFromPrev,
            pseudo_km: node.kmFromPrev,
          });
        }
      }
    }
  }

  const stations = Array.from(stationMap.values());

  // ntf-db の stops テーブルと駅名＋座標近接（1.0km以内）で自動名寄せ
  const ntfRails = queryLocalNtfRailStops();
  const mappings: StopMappingRow[] = [];

  for (const stop of ntfRails) {
    const cleanName = stop.name.replace(/駅$/, '').trim();
    const isJrLine = /JR|東日本|山手|中央|京浜東北|東海道|総武|武蔵野|南武|埼京|常磐|横浜線/.test(stop.line_name);
    if (!isJrLine) continue;

    let bestStation: TrpStation | null = null;
    let bestDist = Infinity;
    for (const st of stations) {
      if (st.station_name !== cleanName) continue;
      const d = haversineKm(stop.lat, stop.lng, st.lat, st.lng);
      if (d < 1.2 && d < bestDist) {
        bestDist = d;
        bestStation = st;
      }
    }

    if (bestStation) {
      mappings.push({
        ntf_stop_id: stop.stop_id,
        trp_station_id: bestStation.station_id,
        line_name: stop.line_name,
      });
    }
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(DATA_DIR, 'jre_stations.json'), JSON.stringify(stations, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(DATA_DIR, 'jre_edges.json'), JSON.stringify(edges, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(DATA_DIR, 'jre_stop_mappings.json'), JSON.stringify(mappings, null, 2) + '\n', 'utf8');

  console.log(`[OK] Stations: ${stations.length}, Edges: ${edges.length}, NTF Mappings: ${mappings.length}`);
}

main();
