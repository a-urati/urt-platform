// scripts/seed-ntf-stops.mjs
// 使い方:
//   1. 内蔵の実在駅・バス停テストデータをSQL出力:
//      node scripts/seed-ntf-stops.mjs
//   2. 外部の全国鉄道JSONファイルを指定してSQL出力:
//      node scripts/seed-ntf-stops.mjs ./raw-stations.json

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const externalInputPath = process.argv[2];
const outputSqlPath = path.resolve('packages/ntf/migrations/0002_seed_stops.sql');
const now = new Date().toISOString();

// レコード単位のSHA-256先頭16桁を生成（updater.ts と同一ロジック）
function computeRowHash(stop) {
  const raw = `${stop.name}|${stop.line_name}|${stop.pref_code}|${stop.muni_code}|${Number(stop.lat).toFixed(5)}|${Number(stop.lng).toFixed(5)}`;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

function escapeSql(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

// テスト用：実在する鉄道駅・バス停データ（東京都心・多摩エリア・大阪エリア）
const BUILTIN_REAL_STOPS = [
  // --- 鉄道駅（東京都・大阪府の実在座標） ---
  { id: '1130201', source_id: 'rail_mlit_all', type: 'rail', name: '東京', line_name: 'JR山手線', pref_code: '13', muni_code: '13101', lat: 35.681236, lng: 139.767125 },
  { id: '1130208', source_id: 'rail_mlit_all', type: 'rail', name: '新宿', line_name: 'JR中央線', pref_code: '13', muni_code: '13104', lat: 35.690921, lng: 139.700258 },
  { id: '1130205', source_id: 'rail_mlit_all', type: 'rail', name: '渋谷', line_name: 'JR山手線', pref_code: '13', muni_code: '13113', lat: 35.658034, lng: 139.701636 },
  { id: '1131105', source_id: 'rail_mlit_all', type: 'rail', name: '吉祥寺', line_name: 'JR中央線', pref_code: '13', muni_code: '13203', lat: 35.703119, lng: 139.579753 },
  { id: '1131106', source_id: 'rail_mlit_all', type: 'rail', name: '三鷹', line_name: 'JR中央線', pref_code: '13', muni_code: '13204', lat: 35.702708, lng: 139.560831 },
  { id: '1131107', source_id: 'rail_mlit_all', type: 'rail', name: '武蔵境', line_name: 'JR中央線', pref_code: '13', muni_code: '13203', lat: 35.702104, lng: 139.543915 },
  { id: '1160201', source_id: 'rail_mlit_all', type: 'rail', name: '大阪', line_name: 'JR大阪環状線', pref_code: '27', muni_code: '27127', lat: 34.702485, lng: 135.495951 },
  { id: '2800101', source_id: 'rail_mlit_all', type: 'rail', name: '難波', line_name: 'Osaka Metro御堂筋線', pref_code: '27', muni_code: '27128', lat: 34.666692, lng: 135.500323 },

  // --- バス停（都営バス：千代田区・新宿区・渋谷区） ---
  { id: 'toei_0001', source_id: 'bus_toei', type: 'bus', name: '東京駅丸の内南口', line_name: '都営バス', pref_code: '13', muni_code: '13101', lat: 35.679540, lng: 139.765110 },
  { id: 'toei_0002', source_id: 'bus_toei', type: 'bus', name: '新宿駅西口', line_name: '都営バス', pref_code: '13', muni_code: '13104', lat: 35.691820, lng: 139.698910 },
  { id: 'toei_0003', source_id: 'bus_toei', type: 'bus', name: '渋谷駅前', line_name: '都営バス', pref_code: '13', muni_code: '13113', lat: 35.658890, lng: 139.701120 },

  // --- バス停（小田急バス：三鷹市・武蔵野市周辺） ---
  { id: 'odakyu_0101', source_id: 'bus_odakyu', type: 'bus', name: '三鷹駅南口', line_name: '小田急バス', pref_code: '13', muni_code: '13204', lat: 35.701950, lng: 139.560910 },
  { id: 'odakyu_0102', source_id: 'bus_odakyu', type: 'bus', name: '三鷹市役所前', line_name: '小田急バス', pref_code: '13', muni_code: '13204', lat: 35.683610, lng: 139.559420 },
  { id: 'odakyu_0103', source_id: 'bus_odakyu', type: 'bus', name: '三鷹の森ジブリ美術館', line_name: '小田急バス', pref_code: '13', muni_code: '13204', lat: 35.696238, lng: 139.570432 },
  { id: 'odakyu_0104', source_id: 'bus_odakyu', type: 'bus', name: '吉祥寺駅公園口', line_name: '小田急バス', pref_code: '13', muni_code: '13203', lat: 35.702150, lng: 139.579920 },
];

const records = [...BUILTIN_REAL_STOPS];

// 外部JSONファイルが指定された場合は追加で読み込む
if (externalInputPath) {
  const resolved = path.resolve(externalInputPath);
  if (!fs.existsSync(resolved)) {
    console.error(`Error: File not found -> ${resolved}`);
    process.exit(1);
  }
  const externalRaw = JSON.parse(fs.readFileSync(resolved, 'utf-8'));
  for (const item of externalRaw) {
    records.push({
      id: String(item.id || item.station_cd),
      source_id: item.source_id || 'rail_mlit_all',
      type: item.type || 'rail',
      name: item.name || item.station_name,
      line_name: item.line_name || '',
      pref_code: String(item.pref_code).padStart(2, '0'),
      muni_code: String(item.muni_code).padStart(5, '0'),
      lat: Number(item.lat),
      lng: Number(item.lng),
    });
  }
}

// SQL文の組み立て
const sqlLines = [
  '-- Auto-generated seed data for NTF stops',
  `-- Generated at: ${now}`,
  '',
  "-- テスト用に小田急バスも 'active' に更新して東京都多摩エリアの塗り分けを確認可能にする",
  "UPDATE data_sources SET status = 'active' WHERE source_id = 'bus_odakyu';",
  '',
];

for (const r of records) {
  const stopId = `${r.type}_${r.id}`;
  const rowHash = computeRowHash(r);
  sqlLines.push(
    `INSERT OR IGNORE INTO stops (stop_id, source_id, type, name, line_name, pref_code, muni_code, lat, lng, row_hash, is_active, updated_at) VALUES (` +
    `${escapeSql(stopId)}, ${escapeSql(r.source_id)}, ${escapeSql(r.type)}, ${escapeSql(r.name)}, ${escapeSql(r.line_name)}, ` +
    `${escapeSql(r.pref_code)}, ${escapeSql(r.muni_code)}, ${r.lat}, ${r.lng}, ${escapeSql(rowHash)}, 1, ${escapeSql(now)});`
  );
}

fs.mkdirSync(path.dirname(outputSqlPath), { recursive: true });
fs.writeFileSync(outputSqlPath, `${sqlLines.join('\n')}\n`, 'utf-8');
console.log(`Generated ${outputSqlPath} with ${records.length} records.`);