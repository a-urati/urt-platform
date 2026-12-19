import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

interface StationRecord {
  station_id?: string;
  id?: string;
  station_name?: string;
  name?: string;
  lat: number | null;
  lng: number | null;
}

interface EdgeRecord {
  from_station_id: string;
  to_station_id: string;
  line_name: string;
  operating_km: number;
  pseudo_km: number;
  line_category: string;
  suica_area: string;
}

interface StopMappingRecord {
  ntf_stop_id?: string;
  stop_id?: string;
  station_id?: string;
  trp_station_id?: string;
  line_name?: string;
}

interface MlitStation {
  id: string;
  name: string;
  operator_name?: string;
  line_name: string;
  pref_code: string;
  lat?: number;
  lng?: number;
  lon?: number;
}

interface VerifiedSegmentEntry {
  edge_key: string;
  verified_operating_km: number;
  verified_straight_km: number;
  verified_at: string;
  source: string;
  reason: string;
}

interface StationCoordOffsetEntry {
  station_id: string;
  baseline_mlit_lat: number;
  baseline_mlit_lng: number;
  verified_at: string;
  reason: string;
}

interface VerifiedSegmentsFile {
  schemaVersion: number;
  segments: VerifiedSegmentEntry[];
  station_coord_offsets?: StationCoordOffsetEntry[];
}

interface YakkanReport {
  checkedAt: string;
  revision: string;
  sourceUrl: string;
  status: string;
  baseline: Record<string, string>;
  current: Record<string, string>;
  alerts: string[];
}

interface KmWarning {
  kind: 'short' | 'high_ratio';
  edgeKey: string;
  lineName: string;
  fromName: string;
  toName: string;
  cumKm: number;
  opKm: number;
  straightKm: number;
  diffKm: number;
  ratio: number;
  lineCategory: string;
  areaFile: string;
  staleWhitelistNote: string | null;
}

interface MlitRelocation {
  stationId: string;
  stationName: string;
  lineNames: string[];
  distanceMeters: number;
  currentCoord: [number, number];
  mlitCoord: [number, number];
}

const SCRIPTS_DIR = import.meta.dirname;
const PKG_DIR = path.resolve(SCRIPTS_DIR, '..');
const DATA_DIR = path.join(PKG_DIR, 'data');
const AREAS_DIR = path.join(DATA_DIR, 'areas');
const ROOT_DIR = path.resolve(PKG_DIR, '../..');

const INTENTIONAL_MLIT_EXCLUSIONS: Record<string, string> = {
  rail_mlit_all_c435836c5f3a: 'ガーラ湯沢（新幹線専用・冬季臨時駅）',
  rail_mlit_all_d351d5556392: '猪苗代湖畔（2007年より通年休止）',
  rail_mlit_all_e3ecfe31723d: '羽沢横浜国大（相鉄・JR直通線の貨物支線：意図的除外）',
};

const SHORT_DIFF_THRESHOLD_KM = -0.30;
const HIGH_RATIO_MIN_STRAIGHT_KM = 0.8;
const HIGH_RATIO_THRESHOLD = 1.65;
const SHIFT_SINGLE_THRESHOLD_KM = 0.35;
const SHIFT_MULTI_THRESHOLD_KM = 0.40;

function parseArg(prefix: string): string | null {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function sha256Short(payload: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 16);
}

function buildLineToAreaFileMap(): Map<string, string> {
  const map = new Map<string, string>();
  if (!fs.existsSync(AREAS_DIR)) return map;
  for (const file of fs.readdirSync(AREAS_DIR).sort()) {
    if (!file.endsWith('.ts')) continue;
    const content = fs.readFileSync(path.join(AREAS_DIR, file), 'utf8');
    const re = /"lineName"\s*:\s*"([^"]+)"|lineName\s*:\s*'([^']+)'|lineName\s*:\s*"([^"]+)"/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(content)) !== null) {
      const name = m[1] || m[2] || m[3];
      if (name && !map.has(name)) map.set(name, `packages/trp/data/areas/${file}`);
    }
  }
  return map;
}

function formatJstNow(): string {
  const jst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return jst.toISOString().replace('T', ' ').slice(0, 19) + ' JST';
}

function main(): void {
  const reportOut = parseArg('--report-out=');
  const jsonOut = parseArg('--json-out=');
  const skipNetwork = process.argv.includes('--skip-network');

  const fareTables = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'fare_tables.json'), 'utf8')) as {
    revision: string;
    sourceUrl?: string;
  };
  const stations = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'jre_stations.json'), 'utf8')) as StationRecord[];
  const edges = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'jre_edges.json'), 'utf8')) as EdgeRecord[];
  const mappings = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'jre_stop_mappings.json'), 'utf8')) as StopMappingRecord[];

  const verifiedPath = path.join(DATA_DIR, 'audit_verified_segments.json');
  const verifiedData: VerifiedSegmentsFile = fs.existsSync(verifiedPath)
    ? (JSON.parse(fs.readFileSync(verifiedPath, 'utf8')) as VerifiedSegmentsFile)
    : { schemaVersion: 1, segments: [] };
  const verifiedMap = new Map<string, VerifiedSegmentEntry>(
    (verifiedData.segments || []).map((s) => [s.edge_key, s])
  );
  const coordOffsetMap = new Map<string, StationCoordOffsetEntry>(
    (verifiedData.station_coord_offsets || []).map((s) => [s.station_id, s])
  );

  // 1. Core Graph & Fare Audit (verify_jre_fares.ts)
  const verifyRun = spawnSync(process.execPath, [path.join(SCRIPTS_DIR, 'verify_jre_fares.ts')], {
    cwd: PKG_DIR,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  const verifyOk = verifyRun.status === 0;
  const verifyLines = `${verifyRun.stdout || ''}\n${verifyRun.stderr || ''}`
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const verifySummaryLine =
    verifyLines.find((l) => l.startsWith('[OK]')) ||
    verifyLines.find((l) => l.startsWith('[FAIL]') || l.startsWith('[ERROR]')) ||
    `exit=${verifyRun.status ?? 'unknown'}`;

  // 2. Yakkan / Fare Revision Check (check_fare_revision.ts)
  let yakkanStatus: 'ok' | 'alert' | 'error' | 'skipped' = 'skipped';
  let yakkanAlerts: string[] = [];
  let yakkanReport: YakkanReport | null = null;
  if (!skipNetwork) {
    const tmpRev = path.join(os.tmpdir(), `trp_rev_${process.pid}.json`);
    const revRun = spawnSync(
      process.execPath,
      [path.join(SCRIPTS_DIR, 'check_fare_revision.ts'), `--report=${tmpRev}`],
      { cwd: PKG_DIR, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 }
    );
    if (fs.existsSync(tmpRev)) {
      try {
        yakkanReport = JSON.parse(fs.readFileSync(tmpRev, 'utf8')) as YakkanReport;
      } catch {
        yakkanReport = null;
      }
      fs.rmSync(tmpRev, { force: true });
    }
    if (revRun.status === 0) {
      yakkanStatus = 'ok';
    } else if (revRun.status === 2) {
      yakkanStatus = 'alert';
      yakkanAlerts = yakkanReport?.alerts?.length
        ? yakkanReport.alerts
        : ['約款ページの更新または抽出不能を検知しました'];
    } else {
      yakkanStatus = 'error';
      const errMsg = (revRun.stderr || revRun.stdout || '').trim().split('\n').slice(-3).join(' / ');
      yakkanAlerts = [`約款監視スクリプトの取得に失敗しました (exit=${revRun.status ?? 'null'}): ${errMsg}`];
    }
  }

  // 3. MLIT Diff & Station Relocation Check
  const stationMap = new Map<string, { id: string; name: string; lat: number | null; lng: number | null }>();
  for (const s of stations) {
    const id = s.station_id ?? s.id ?? '';
    if (!id) continue;
    stationMap.set(id, {
      id,
      name: s.station_name ?? s.name ?? id,
      lat: typeof s.lat === 'number' ? s.lat : null,
      lng: typeof s.lng === 'number' ? s.lng : null,
    });
  }

  let mlitAvailable = false;
  const mlitNewStations: string[] = [];
  const mlitVanishedMappings: string[] = [];
  const mlitRelocations: MlitRelocation[] = [];
  let mlitCoverageText = 'origin/data 未取得';

  try {
    const rawMlit = execFileSync('git', ['show', 'origin/data:rail/mlit_stations.json'], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const mlitAll = JSON.parse(rawMlit) as MlitStation[];
    mlitAvailable = true;

    const mlitByStopId = new Map<string, MlitStation>();
    for (const r of mlitAll) {
      mlitByStopId.set(`rail_mlit_all_${r.id}`, r);
    }

    const mappedStopIds = new Set<string>();
    const stationToMlitStops = new Map<string, MlitStation[]>();
    for (const m of mappings) {
      const stopId = m.ntf_stop_id ?? m.stop_id ?? '';
      const stationId = m.station_id ?? m.trp_station_id ?? '';
      if (!stopId) continue;
      mappedStopIds.add(stopId);
      const found = mlitByStopId.get(stopId);
      if (!found) {
        const stName = stationMap.get(stationId)?.name ?? stationId;
        mlitVanishedMappings.push(`${stName} (${stationId} / ${stopId} / ${m.line_name ?? ''})`);
      } else if (stationId) {
        const list = stationToMlitStops.get(stationId) ?? [];
        list.push(found);
        stationToMlitStops.set(stationId, list);
      }
    }

    const jrMlit = mlitAll.filter((r) => r.operator_name === '東日本旅客鉄道' && !/新幹線/.test(r.line_name));
    let mappedCount = 0;
    let excludedCount = 0;
    for (const r of jrMlit) {
      const stopId = `rail_mlit_all_${r.id}`;
      if (mappedStopIds.has(stopId)) {
        mappedCount++;
      } else if (INTENTIONAL_MLIT_EXCLUSIONS[stopId]) {
        excludedCount++;
      } else {
        mlitNewStations.push(`${r.line_name} / ${r.name} (pref=${r.pref_code}, ${stopId})`);
      }
    }
    const denom = jrMlit.length - excludedCount;
    const pct = denom > 0 ? ((mappedCount / denom) * 100).toFixed(1) : '0.0';
    mlitCoverageText = `${mappedCount}/${denom} (${pct}%, 除外${excludedCount})`;

    for (const [stationId, mlitStops] of stationToMlitStops.entries()) {
      const st = stationMap.get(stationId);
      if (!st || st.lat === null || st.lng === null) continue;
      const validCoords = mlitStops
        .map((r) => ({
          lat: typeof r.lat === 'number' ? r.lat : Number.NaN,
          lng: typeof r.lng === 'number' ? r.lng : typeof r.lon === 'number' ? r.lon : Number.NaN,
          lineName: r.line_name,
        }))
        .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng));
      if (validCoords.length === 0) continue;

      let closest = validCoords[0];
      let minDistKm = haversineKm(st.lat, st.lng, closest.lat, closest.lng);
      for (const c of validCoords.slice(1)) {
        const d = haversineKm(st.lat, st.lng, c.lat, c.lng);
        if (d < minDistKm) {
          minDistKm = d;
          closest = c;
        }
      }
      const thresholdKm = validCoords.length === 1 ? SHIFT_SINGLE_THRESHOLD_KM : SHIFT_MULTI_THRESHOLD_KM;
      const knownOffset = coordOffsetMap.get(stationId);
      const shiftedFromBaseline = knownOffset
        ? haversineKm(knownOffset.baseline_mlit_lat, knownOffset.baseline_mlit_lng, closest.lat, closest.lng) >= 0.15
        : true;
      if (minDistKm >= thresholdKm && shiftedFromBaseline) {
        mlitRelocations.push({
          stationId,
          stationName: st.name,
          lineNames: Array.from(new Set(validCoords.map((c) => c.lineName))),
          distanceMeters: Math.round(minDistKm * 1000),
          currentCoord: [Number(st.lat.toFixed(5)), Number(st.lng.toFixed(5))],
          mlitCoord: [Number(closest.lat.toFixed(5)), Number(closest.lng.toFixed(5))],
        });
      }
    }
    mlitRelocations.sort((a, b) => b.distanceMeters - a.distanceMeters);
  } catch {
    mlitAvailable = false;
  }

  // 4. Operating Km Precision Warnings
  const lineToAreaFile = buildLineToAreaFileMap();
  const seenEdgeKeys = new Set<string>();
  const lineCumKm = new Map<string, number>();
  const kmWarnings: KmWarning[] = [];
  let kmVerifiedSuppressed = 0;

  for (const e of edges) {
    const edgeKey = `${e.from_station_id}::${e.to_station_id}::${e.line_name}`;
    if (seenEdgeKeys.has(edgeKey)) continue;
    seenEdgeKeys.add(edgeKey);

    const cumKm = Number(((lineCumKm.get(e.line_name) ?? 0) + e.operating_km).toFixed(1));
    lineCumKm.set(e.line_name, cumKm);

    const fromSt = stationMap.get(e.from_station_id);
    const toSt = stationMap.get(e.to_station_id);
    if (!fromSt || !toSt || fromSt.lat === null || fromSt.lng === null || toSt.lat === null || toSt.lng === null) {
      continue;
    }

    const straightKm = haversineKm(fromSt.lat, fromSt.lng, toSt.lat, toSt.lng);
    const diffKm = e.operating_km - straightKm;
    const ratio = straightKm > 0 ? e.operating_km / straightKm : 1;

    let kind: 'short' | 'high_ratio' | null = null;
    if (diffKm < SHORT_DIFF_THRESHOLD_KM) {
      kind = 'short';
    } else if (straightKm >= HIGH_RATIO_MIN_STRAIGHT_KM && ratio > HIGH_RATIO_THRESHOLD) {
      kind = 'high_ratio';
    }
    if (!kind) continue;

    const verified = verifiedMap.get(edgeKey);
    let staleWhitelistNote: string | null = null;
    if (verified) {
      const sameOp = Math.abs(verified.verified_operating_km - e.operating_km) < 0.01;
      const sameStraight = Math.abs(verified.verified_straight_km - straightKm) < 0.15;
      if (sameOp && sameStraight) {
        kmVerifiedSuppressed++;
        continue;
      }
      staleWhitelistNote = `ホワイトリスト失効(登録時 op=${verified.verified_operating_km}, straight=${verified.verified_straight_km})`;
    }

    kmWarnings.push({
      kind,
      edgeKey,
      lineName: e.line_name,
      fromName: fromSt.name,
      toName: toSt.name,
      cumKm,
      opKm: e.operating_km,
      straightKm: Number(straightKm.toFixed(2)),
      diffKm: Number(diffKm.toFixed(2)),
      ratio: Number(ratio.toFixed(2)),
      lineCategory: e.line_category,
      areaFile: lineToAreaFile.get(e.line_name) ?? '(エリア定義ファイル要確認)',
      staleWhitelistNote,
    });
  }

  const shortWarnings = kmWarnings.filter((w) => w.kind === 'short').sort((a, b) => a.diffKm - b.diffKm);
  const ratioWarnings = kmWarnings.filter((w) => w.kind === 'high_ratio').sort((a, b) => b.ratio - a.ratio);

  const urgentItemsCount =
    (verifyOk ? 0 : 1) +
    yakkanAlerts.length +
    mlitNewStations.length +
    mlitVanishedMappings.length +
    mlitRelocations.length;
  const hasUrgent = urgentItemsCount > 0;
  const hasActionRequired = hasUrgent || kmWarnings.length > 0 || !mlitAvailable;

  const urgentFingerprint = sha256Short({
    verifyOk,
    yakkanStatus,
    yakkanAlerts,
    mlitNewStations,
    mlitVanishedMappings,
    mlitRelocations: mlitRelocations.map((r) => [r.stationId, r.distanceMeters]),
  });
  const monthlyFingerprint = sha256Short({
    urgentFingerprint,
    mlitAvailable,
    kmWarnings: kmWarnings.map((w) => [w.edgeKey, w.opKm, w.straightKm]),
  });

  // Build Markdown Report
  const yakkanIcon =
    yakkanStatus === 'ok' ? '🟢 異常なし' : yakkanStatus === 'skipped' ? '⚪ スキップ' : '🔴 緊急対応';
  const yakkanSummaryText =
    yakkanStatus === 'ok'
      ? `revision=${fareTables.revision} / 変更なし`
      : yakkanStatus === 'skipped'
        ? '--skip-network 指定により省略'
        : `${yakkanAlerts.length} 件の検知あり`;

  const graphIcon = verifyOk ? '🟢 異常なし' : '🔴 緊急対応';
  const mlitUrgentCount = mlitNewStations.length + mlitVanishedMappings.length + mlitRelocations.length;
  const mlitIcon = !mlitAvailable ? '🟡 未取得' : mlitUrgentCount > 0 ? '🔴 緊急対応' : '🟢 異常なし';
  const mlitText = !mlitAvailable
    ? 'origin/data 未取得のためスキップ'
    : mlitUrgentCount > 0
      ? `新駅 ${mlitNewStations.length} / 消滅 ${mlitVanishedMappings.length} / 移転疑い ${mlitRelocations.length}`
      : `網羅 ${mlitCoverageText}・移転/消滅 0件`;

  const kmIcon = kmWarnings.length > 0 ? '🟡 要確認' : '🟢 異常なし';
  const kmText =
    kmWarnings.length > 0
      ? `未確認 ${kmWarnings.length} 件（短すぎ ${shortWarnings.length} / 高比率 ${ratioWarnings.length}・確認済除外 ${kmVerifiedSuppressed} 件）`
      : `未確認 0 件（確認済除外 ${kmVerifiedSuppressed} 件）`;

  const md: string[] = [
    `## TRP メンテナンス監査レポート`,
    '',
    `- **実行日時**: ${formatJstNow()}`,
    `- **運賃基準**: \`${fareTables.revision}\` / **対象規模**: ${stations.length} 駅・${edges.length} エッジ`,
    '',
    '| 監視項目 | 状態 | 概要 |',
    '|---|---|---|',
    `| 約款・運賃改定 | ${yakkanIcon} | ${yakkanSummaryText} |`,
    `| グラフ・運賃ベンチマーク | ${graphIcon} | ${verifySummaryLine} |`,
    `| MLIT 差分・駅移転 | ${mlitIcon} | ${mlitText} |`,
    `| 営業キロ精密警告 | ${kmIcon} | ${kmText} |`,
    '',
  ];

  if (hasUrgent) {
    md.push('---', '', '### 🚨 緊急対応が必要な検知事項', '');

    if (!verifyOk) {
      md.push('#### 1. グラフ・運賃監査エラー (`verify_jre_fares.ts`)');
      md.push('```text', ...verifyLines.slice(-20), '```', '');
    }

    if (yakkanAlerts.length > 0) {
      md.push(`#### 2. JR東日本 運送約款・運賃改定の検知 (${yakkanReport?.sourceUrl ?? fareTables.sourceUrl ?? ''})`);
      for (const a of yakkanAlerts) md.push(`- ${a}`);
      md.push(
        '',
        '**対応手順**',
        '- [ ] JR東日本公式サイトで改定内容（普通運賃・特定区間・Suicaエリア・施行日）を確認する',
        '- [ ] `packages/trp/data/fare_tables.json` の運賃表・`revision` を更新し、`node packages/trp/scripts/check_fare_revision.ts --sync-baseline` を実行する',
        '- [ ] `npm run verify:trp-fares` を通過させ、`npm run deploy:trp` で本番反映する',
        ''
      );
    }

    if (mlitUrgentCount > 0) {
      md.push('#### 3. MLIT 鉄道データの構造変化（新駅・廃止・駅移転の兆候）');
      if (mlitNewStations.length > 0) {
        md.push('', `**未収録の JR 東日本在来線駅（新駅候補: ${mlitNewStations.length}件）**`);
        for (const item of mlitNewStations.slice(0, 30)) md.push(`- ${item}`);
      }
      if (mlitVanishedMappings.length > 0) {
        md.push('', `**最新 MLIT から消滅したマッピング（廃駅/ID変更候補: ${mlitVanishedMappings.length}件）**`);
        for (const item of mlitVanishedMappings.slice(0, 30)) md.push(`- ${item}`);
      }
      if (mlitRelocations.length > 0) {
        md.push('', `**座標が大きく移動した駅（駅移転候補: ${mlitRelocations.length}件）**`, '');
        md.push('| 駅名 | station_id | 路線 | 移動距離 | 現行座標 | MLIT最新座標 |');
        md.push('|---|---|---|---:|---|---|');
        for (const r of mlitRelocations.slice(0, 30)) {
          md.push(
            `| ${r.stationName} | \`${r.stationId}\` | ${r.lineNames.join(' / ')} | ${r.distanceMeters} m | ${r.currentCoord.join(', ')} | ${r.mlitCoord.join(', ')} |`
          );
        }
      }
      md.push(
        '',
        '**対応手順**',
        '- [ ] 該当駅の開業・廃止・移転（営業キロ変更の有無）を JR 東日本公式情報で確認する',
        '- [ ] 該当エリア定義（`packages/trp/data/areas/*.ts`）を更新し、`npm run import:trp-stops && npm run verify:trp-fares` を実行する',
        '- [ ] 意図的除外対象であれば `verify_jre_fares.ts` と `audit_trp_maintenance.ts` の `INTENTIONAL_MLIT_EXCLUSIONS` へ追記する',
        '- [ ] `sync_trp_catalog.sql` に差分があれば本番 D1 同期後に `npm run deploy:trp` を実行する',
        ''
      );
    }
  }

  if (kmWarnings.length > 0) {
    md.push('---', '', `### ⚠️ 営業キロ精密警告（未確認 ${kmWarnings.length} 件 / 確認済除外 ${kmVerifiedSuppressed} 件）`, '');
    const renderTable = (rows: KmWarning[]) => {
      const lines = [
        '| 路線 | 区間 | 累計(参考) | 現行 op | 直線 | 差分 / 比率 | 定義ファイル | `edge_key` |',
        '|---|---|---:|---:|---:|---:|---|---|',
      ];
      for (const w of rows) {
        const note = w.staleWhitelistNote ? ` (${w.staleWhitelistNote})` : '';
        lines.push(
          `| ${w.lineName} | ${w.fromName} → ${w.toName}${note} | ${w.cumKm.toFixed(1)} | ${w.opKm.toFixed(1)} | ${w.straightKm.toFixed(2)} | ${w.diffKm >= 0 ? '+' : ''}${w.diffKm.toFixed(2)} / ${w.ratio.toFixed(2)} | \`${path.basename(w.areaFile)}\` | \`${w.edgeKey}\` |`
        );
      }
      return lines;
    };

    if (shortWarnings.length > 0) {
      md.push(`#### 優先度高：営業キロが直線距離を 0.30 km 超下回る区間（${shortWarnings.length} 件）`, '');
      md.push(...renderTable(shortWarnings.slice(0, 40)), '');
      if (shortWarnings.length > 40) md.push(`※ 残り ${shortWarnings.length - 40} 件省略`, '');
    }

    if (ratioWarnings.length > 0) {
      md.push(`#### 確認候補：営業キロ / 直線距離 が 1.65 超の区間（${ratioWarnings.length} 件・曲線迂回または旧距離残存）`, '');
      if (ratioWarnings.length > 20) {
        md.push('<details>', `<summary>一覧を展開する（${ratioWarnings.length} 件）</summary>`, '');
        md.push(...renderTable(ratioWarnings.slice(0, 60)), '', '</details>', '');
      } else {
        md.push(...renderTable(ratioWarnings), '');
      }
    }

    md.push(
      '**目視確認・反映手順**',
      '- [ ] 『JR時刻表』または JR 東日本公式サイトで対象路線の**起点からの累計営業キロ**を確認する',
      '- [ ] ズレがある場合：対象ファイルの `kmFromPrev` を修正する（`CHIHOU` 路線は `pseudoKmFromPrev = Number((km * 1.1).toFixed(2))` も連動更新）',
      '- [ ] 現行値が公式と一致する場合：`packages/trp/data/audit_verified_segments.json` の `segments` に `edge_key`・`verified_operating_km`・`verified_straight_km`・確認日・根拠を追記する',
      '- [ ] 検証コマンドを実行する：`npm run import:trp-stops && npx tsc --noEmit -p packages/trp/tsconfig.json && npm run verify:trp-fares`',
      '- [ ] `git status -s packages/trp/` を確認し、`sync_trp_catalog.sql` に差分がなければ `npm run deploy:trp` のみで反映してコミットする',
      ''
    );
  }

  md.push(`<!-- trp-urgent-fp:${urgentFingerprint} -->`, `<!-- trp-monthly-fp:${monthlyFingerprint} -->`);

  const reportMarkdown = md.join('\n') + '\n';
  const summary = {
    checkedAt: new Date().toISOString(),
    revision: fareTables.revision,
    hasUrgent,
    hasActionRequired,
    urgentFingerprint,
    monthlyFingerprint,
    counts: {
      graphErrors: verifyOk ? 0 : 1,
      yakkanAlerts: yakkanAlerts.length,
      mlitNew: mlitNewStations.length,
      mlitVanished: mlitVanishedMappings.length,
      mlitShifted: mlitRelocations.length,
      kmWarnings: kmWarnings.length,
      kmShortWarnings: shortWarnings.length,
      kmRatioWarnings: ratioWarnings.length,
      kmVerifiedSuppressed,
    },
    mlitAvailable,
    verifySummaryLine,
  };

  if (reportOut) fs.writeFileSync(reportOut, reportMarkdown, 'utf8');
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(summary, null, 2) + '\n', 'utf8');

  console.log(
    `[AUDIT] urgent=${hasUrgent} actionRequired=${hasActionRequired} (graphErr=${summary.counts.graphErrors}, yakkan=${summary.counts.yakkanAlerts}, mlitDiff=${mlitUrgentCount}, kmWarn=${kmWarnings.length}, suppressed=${kmVerifiedSuppressed})`
  );
}

main();