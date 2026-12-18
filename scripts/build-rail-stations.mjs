// scripts/build-rail-stations.mjs
// 国土数値情報（N02）の鉄道駅GeoJSONから、NTF用の軽量JSONを生成する本番用スクリプト
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [stationGeoJsonPath, muniGeoJsonPath, outputJsonPath] = process.argv.slice(2);

if (!stationGeoJsonPath || !outputJsonPath) {
  console.error('Usage: node build-rail-stations.mjs <N02_Station.geojson> <municipalities.geojson|none> <output.json>');
  process.exit(1);
}

// 1. 市区町村ポリゴン（オプション）の読み込み（高速化のためバウンディングボックスを事前計算）
let muniIndex = [];
if (muniGeoJsonPath && muniGeoJsonPath !== 'none' && fs.existsSync(muniGeoJsonPath)) {
  console.log('Loading municipality boundaries for spatial lookup...');
  const muniRaw = JSON.parse(fs.readFileSync(muniGeoJsonPath, 'utf-8'));
  muniIndex = muniRaw.features
    .map((f) => {
      const code = String(f.properties.N03_007 || f.properties.code || '').padStart(5, '0');
      if (!code || code === '00000') return null;
      const bbox = computeBBox(f.geometry);
      return { code, pref: code.slice(0, 2), bbox, geometry: f.geometry };
    })
    .filter(Boolean);
}

// 2. 国土数値情報 N02 Station GeoJSON の読み込み
console.log(`Reading station GeoJSON: ${stationGeoJsonPath}`);
const rawStations = JSON.parse(fs.readFileSync(stationGeoJsonPath, 'utf-8'));

// 同一運営会社・路線名・駅名の複数ホーム（線分）を1駅に集約するためのMap
const stationMap = new Map();

for (const feature of rawStations.features) {
  const props = feature.properties || {};
  // N02の標準プロパティ名（年度により N02_003:路線名, N02_004:運営会社, N02_005:駅名）
  const lineName = String(props.N02_003 || props.路線名 || '').trim();
  const operatorName = String(props.N02_004 || props.運営会社 || '').trim();
  const stationName = String(props.N02_005 || props.駅名 || '').trim();
  const groupCode = String(props.N02_005g || props.駅コード || '').trim();

  if (!stationName) continue;

  // 線分（LineString / MultiLineString）の代表点（中点）を算出
  const center = getGeometryCenter(feature.geometry);
  if (!center) continue;

  // 一意キー（駅コードがあれば優先、なければ運営会社+路線+駅名）
  const uniqueKey = groupCode
    ? `g_${groupCode}_${lineName}`
    : `${operatorName}_${lineName}_${stationName}`;

  if (!stationMap.has(uniqueKey)) {
    stationMap.set(uniqueKey, {
      uniqueKey,
      stationName,
      lineName: lineName || operatorName,
      operatorName,
      coords: [center],
    });
  } else {
    stationMap.get(uniqueKey).coords.push(center);
  }
}

// 3. 全駅の平均座標・都道府県コード・市区町村コードを確定して配列化
const outputRecords = [];
for (const entry of stationMap.values()) {
  const avgLat = entry.coords.reduce((sum, c) => sum + c.lat, 0) / entry.coords.length;
  const avgLng = entry.coords.reduce((sum, c) => sum + c.lng, 0) / entry.coords.length;

  // 安定ID（SHA-256先頭12桁）を生成（改版時も同じ駅なら同じIDになる）
  const stableId = crypto
    .createHash('sha256')
    .update(entry.uniqueKey)
    .digest('hex')
    .slice(0, 12);

  // 市区町村コードの空間検索（見つからない場合は '00000' フォールバック）
  const muniCode = findMunicipalityCode(avgLng, avgLat, muniIndex);
  const prefCode = muniCode.slice(0, 2);

  outputRecords.push({
    id: stableId,
    name: entry.stationName,
    line_name: entry.lineName,
    operator_name: entry.operatorName,
    pref_code: prefCode,
    muni_code: muniCode,
    lat: Number(avgLat.toFixed(6)),
    lng: Number(avgLng.toFixed(6)),
  });
}

// ID順でソート（差分比較の安定化）
outputRecords.sort((a, b) => a.id.localeCompare(b.id));

fs.mkdirSync(path.dirname(outputJsonPath), { recursive: true });
fs.writeFileSync(outputJsonPath, JSON.stringify(outputRecords), 'utf-8');
console.log(`Successfully built ${outputRecords.length} stations -> ${outputJsonPath}`);

// --- 空間計算ヘルパー関数 ---

function getGeometryCenter(geometry) {
  if (!geometry || !geometry.coordinates) return null;
  let points = [];
  if (geometry.type === 'Point') {
    points = [geometry.coordinates];
  } else if (geometry.type === 'LineString') {
    points = geometry.coordinates;
  } else if (geometry.type === 'MultiLineString') {
    points = geometry.coordinates.flat();
  }
  if (points.length === 0) return null;
  const mid = points[Math.floor(points.length / 2)];
  return { lng: mid[0], lat: mid[1] };
}

function computeBBox(geometry) {
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  const walk = (coords) => {
    if (typeof coords[0] === 'number') {
      if (coords[0] < minLng) minLng = coords[0];
      if (coords[0] > maxLng) maxLng = coords[0];
      if (coords[1] < minLat) minLat = coords[1];
      if (coords[1] > maxLat) maxLat = coords[1];
    } else {
      for (const c of coords) walk(c);
    }
  };
  walk(geometry.coordinates);
  return { minLng, minLat, maxLng, maxLat };
}

// Ray-Casting法によるポリゴン内包判定（外部ライブラリ不要）
function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInGeometry(lng, lat, geometry) {
  if (geometry.type === 'Polygon') {
    return pointInRing(lng, lat, geometry.coordinates[0]);
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((poly) => pointInRing(lng, lat, poly[0]));
  }
  return false;
}

function findMunicipalityCode(lng, lat, index) {
  for (const item of index) {
    const { minLng, minLat, maxLng, maxLat } = item.bbox;
    if (lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat) {
      if (pointInGeometry(lng, lat, item.geometry)) {
        return item.code;
      }
    }
  }
  return '00000';
}