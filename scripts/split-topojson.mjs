// scripts/split-topojson.mjs
// 使い方: node scripts/split-topojson.mjs ./raw-japan-cities.geojson ./packages/saiji/public/maps/municipalities
import fs from 'node:fs';
import path from 'node:path';

const [inputFile, outputDir] = process.argv.slice(2);
if (!inputFile || !outputDir) {
  console.error('Usage: node split-topojson.mjs <input.geojson> <outputDir>');
  process.exit(1);
}

fs.mkdirSync(outputDir, { recursive: true });
const rawData = JSON.parse(fs.readFileSync(inputFile, 'utf-8'));

// 都道府県コード（JISコードの上2桁: "01"〜"47"）ごとにフィーチャーを振り分け
const byPref = {};
for (const feature of rawData.features) {
  // N03_007 (国土数値情報の行政区域コード5桁) 等から上2桁を取得
  const muniCode = String(feature.properties.N03_007 || feature.properties.code || '').padStart(5, '0');
  const prefCode = muniCode.slice(0, 2);
  if (!prefCode || prefCode === '00') continue;

  if (!byPref[prefCode]) {
    byPref[prefCode] = { type: 'FeatureCollection', features: [] };
  }
  // 軽量化のため必要なプロパティだけ残す
  byPref[prefCode].features.push({
    type: 'Feature',
    properties: {
      code: muniCode,
      name: feature.properties.N03_004 || feature.properties.name || '',
    },
    geometry: feature.geometry,
  });
}

for (const [prefCode, geojson] of Object.entries(byPref)) {
  const outPath = path.join(outputDir, `${prefCode}.json`);
  fs.writeFileSync(outPath, JSON.stringify(geojson));
  console.log(`Generated ${outPath} (${geojson.features.length} municipalities)`);
}