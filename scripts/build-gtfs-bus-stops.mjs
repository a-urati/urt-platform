#!/usr/bin/env node
/**
 * GTFS ZIP から NTF 用の統一バス停 JSON を生成するスクリプト
 *
 * 使い方:
 *   node scripts/build-gtfs-bus-stops.mjs \
 *     --source-id bus_toei \
 *     --operator "都営バス" \
 *     --pref 13 \
 *     --url "https://api-public.odpt.org/api/v4/files/Toei/data/ToeiBus-GTFS.zip" \
 *     --stations-url "https://raw.githubusercontent.com/a-urati/urt-platform/data/rail/mlit_stations.json" \
 *     --out "data/bus/bus_toei.json"
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    if (key.startsWith('--')) {
      args[key.slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

// RFC4180 準拠の軽量 CSV パーサー（ダブルクォート・BOM対応）
function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows
    .slice(1)
    .filter((r) => r.length > 1 || (r.length === 1 && r[0].trim() !== ''))
    .map((r) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = (r[idx] ?? '').trim();
      });
      return obj;
    });
}

// 同一都道府県の駅座標から最近傍の市区町村コード（5桁JIS）を推定
function buildMuniResolver(stations, prefCode) {
  const candidates = stations.filter(
    (s) => String(s.pref_code).padStart(2, '0') === prefCode && s.muni_code && s.lat && s.lng
  );

  // 万一該当都道府県の駅が見つからない場合のフォールバック（県庁所在地コード）
  const fallbackMuni = `${prefCode}101`;

  return (lat, lng) => {
    if (candidates.length === 0) return fallbackMuni;
    let bestMuni = fallbackMuni;
    let bestDistSq = Infinity;
    for (const st of candidates) {
      const dLat = lat - Number(st.lat);
      const dLng = (lng - Number(st.lng)) * 0.82; // 日本付近の緯度経度スケール補正
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestMuni = String(st.muni_code).padStart(5, '0');
      }
    }
    return bestMuni;
  };
}

async function main() {
  const args = parseArgs(process.argv);
  const sourceId = args['source-id'];
  const operatorName = args['operator'] || '';
  const prefCode = String(args['pref'] || '').padStart(2, '0');
  const gtfsUrl = args['url'];
  const stationsUrl =
    args['stations-url'] ||
    'https://raw.githubusercontent.com/a-urati/urt-platform/data/rail/mlit_stations.json';
  const outPath = args['out'];

  if (!sourceId || !prefCode || !gtfsUrl || !outPath) {
    console.error('Missing required args: --source-id, --pref, --url, --out');
    process.exit(1);
  }

  console.log(`[1/4] Fetching reference stations for muni_code mapping...`);
  let stations = [];
  try {
    const stRes = await fetch(stationsUrl);
    if (stRes.ok) {
      stations = await stRes.json();
    }
  } catch (e) {
    console.warn(`Warning: Failed to fetch stations JSON (${e.message}). Using fallback muni_code.`);
  }
  const resolveMuni = buildMuniResolver(stations, prefCode);

  console.log(`[2/4] Downloading GTFS ZIP from ${gtfsUrl}...`);
  const zipRes = await fetch(gtfsUrl, {
    headers: { 'User-Agent': 'urt-ntf-gtfs-builder/1.0' },
  });
  if (!zipRes.ok) {
    throw new Error(`Failed to fetch GTFS ZIP: ${zipRes.status} ${zipRes.statusText}`);
  }
  const zipBuf = Buffer.from(await zipRes.arrayBuffer());

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `ntf-${sourceId}-`));
  const zipPath = path.join(tmpDir, 'gtfs.zip');
  fs.writeFileSync(zipPath, zipBuf);

  console.log(`[3/4] Extracting stops.txt...`);
  const stopsCsv = execFileSync('unzip', ['-p', zipPath, 'stops.txt'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

  const rawStops = parseCsv(stopsCsv);
  const seenIds = new Set();
  const normalized = [];

  for (const row of rawStops) {
    // location_type が '1'(駅/バスターミナル親) や '2'(出入口) の場合は標準停留所('0'または空)を優先
    if (row.location_type && row.location_type !== '0' && row.location_type !== '') {
      continue;
    }
    const id = row.stop_id;
    const name = row.stop_name;
    const lat = Number(row.stop_lat);
    const lng = Number(row.stop_lon);

    if (!id || !name || !Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) {
      continue;
    }
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    normalized.push({
      id,
      name,
      line_name: operatorName,
      pref_code: prefCode,
      muni_code: resolveMuni(lat, lng),
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    });
  }

  // 差分検知が安定するよう id 順でソート
  normalized.sort((a, b) => a.id.localeCompare(b.id));

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(normalized, null, 2) + '\n', 'utf8');

  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log(`[4/4] Done! Wrote ${normalized.length} stops to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});