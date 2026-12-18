import fs from 'node:fs';
import path from 'node:path';

interface FareTables {
  revision: string;
  sourceUrl: string;
  monitor?: {
    yakkanUrl: string;
    rules: Record<string, string>;
  };
  kansen: Array<{ maxKm: number; icFare: number }>;
  chihou: Array<{ maxKm: number; icFare: number }>;
}

const DATA_DIR = path.resolve(import.meta.dirname, '../data');
const TABLES_PATH = path.join(DATA_DIR, 'fare_tables.json');
const tables = JSON.parse(fs.readFileSync(TABLES_PATH, 'utf8')) as FareTables;
const syncBaseline = process.argv.includes('--sync-baseline');
const reportArg = process.argv.find((a) => a.startsWith('--report='));
const reportPath = reportArg ? reportArg.slice('--report='.length) : null;

const YAKKAN_URL = tables.monitor?.yakkanUrl || 'https://www.jreast.co.jp/kippu/yakkan/';
const TARGET_RULES = ['旅客営業規則', 'ICカード乗車券取扱規則'];

function extractRuleDates(html: string): Record<string, string> {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');

  const found: Record<string, string> = {};
  for (const name of TARGET_RULES) {
    const re = new RegExp(`${name}[^\\d]{0,30}(\\d{4}年\\d{1,2}月\\d{1,2}日現在)`);
    const m = re.exec(text);
    if (m) found[name] = m[1];
  }
  return found;
}

async function main() {
  const res = await fetch(YAKKAN_URL, {
    headers: { 'User-Agent': 'urt-platform-trp-fare-monitor/1.0' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    console.error(`[ERROR] Failed to fetch ${YAKKAN_URL}: HTTP ${res.status}`);
    process.exit(1);
  }
  const html = await res.text();
  const current = extractRuleDates(html);

  if (syncBaseline) {
    if (Object.keys(current).length !== TARGET_RULES.length) {
      console.error('[ERROR] Could not extract all target rules from yakkan page:', current);
      process.exit(1);
    }
    tables.sourceUrl = YAKKAN_URL;
    tables.monitor = { yakkanUrl: YAKKAN_URL, rules: current };
    fs.writeFileSync(TABLES_PATH, JSON.stringify(tables, null, 2) + '\n', 'utf8');
    console.log('[OK] Synced baseline to fare_tables.json:', current);
    return;
  }

  const alerts: string[] = [];
  const baseline = tables.monitor?.rules || {};
  for (const name of TARGET_RULES) {
    if (!current[name]) {
      alerts.push(`運送約款ページから「${name}」の現在日を抽出できませんでした（HTML構造変更の可能性）`);
    } else if (baseline[name] !== current[name]) {
      alerts.push(`「${name}」が更新されました: ${baseline[name] ?? '未設定'} -> ${current[name]}`);
    }
  }

  const report = {
    checkedAt: new Date().toISOString(),
    revision: tables.revision,
    sourceUrl: YAKKAN_URL,
    status: alerts.length === 0 ? 'ok' : 'alert',
    baseline,
    current,
    alerts,
  };
  if (reportPath) fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

  if (alerts.length > 0) {
    console.warn(`[ALERT] JR East yakkan update detected (revision=${tables.revision}):`);
    for (const a of alerts) console.warn(`  - ${a}`);
    process.exit(2);
  }
  console.log(`[OK] Yakkan rules unchanged (revision=${tables.revision}):`, current);
}

main().catch((err) => {
  console.error('[ERROR]', err);
  process.exit(1);
});
