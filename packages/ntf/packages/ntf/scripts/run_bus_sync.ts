import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { computeStopRowHash, exportArtifacts, mergeP11Fallback, NtfStopJson, parseCsv, PRIORITY_MUNIS } from './build_bus_json';

interface CatalogEntry {
  source_id: string;
  operator_name: string;
  pref_code: string;
  odpt_operator_id: string;
  static_gtfs_url: string;
  p11_fallback_operator?: string;
  priority_area: boolean;
}

const OUT_DIR = path.resolve('data/bus');
const TMP_DIR = path.resolve('.tmp_gtfs');

const resolveApproxMuni = (lat: number, lng: number): string | null => {
  if (lat >= 35.42 && lat <= 35.52 && lng >= 139.58 && lng <= 139.68) return '14103';
  if (lat >= 35.63 && lat <= 35.76 && lng >= 139.25 && lng <= 139.60) return '13201';
  if (lat >= 35.53 && lat <= 35.82 && lng >= 139.60 && lng <= 139.92) return '13101';
  return null;
};

async function fetchOdptGtfsUrl(entry: CatalogEntry, apiKey?: string): Promise<string> {
  if (!apiKey) return entry.static_gtfs_url;
  try {
    const api = `https://api.odpt.org/api/v4/files/odpt/Bus?odpt:operator=${encodeURIComponent(entry.odpt_operator_id)}&acl:consumerKey=${encodeURIComponent(apiKey)}`;
    const res = await fetch(api, { signal: AbortSignal.timeout(15000) });
    if (res.ok) {
      const files = (await res.json()) as Array<{ '@id'?: string; 'dc:date'?: string }>;
      const latest = files.sort((a, b) => (b['dc:date'] ?? '').localeCompare(a['dc:date'] ?? ''))[0];
      if (latest?.['@id']) return `${latest['@id']}?acl:consumerKey=${encodeURIComponent(apiKey)}`;
    }
  } catch (e) {
    console.warn(`[${entry.source_id}] ODPT lookup fallback:`, (e as Error).message);
  }
  return entry.static_gtfs_url;
}

async function processOperator(entry: CatalogEntry, apiKey?: string): Promise<NtfStopJson[]> {
  const opDir = path.join(TMP_DIR, entry.source_id);
  fs.rmSync(opDir, { recursive: true, force: true });
  fs.mkdirSync(opDir, { recursive: true });

  const gtfsUrl = await fetchOdptGtfsUrl(entry, apiKey);
  const zipPath = path.join(opDir, 'gtfs.zip');
  let rows: NtfStopJson[] = [];

  try {
    const res = await fetch(gtfsUrl, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fs.writeFileSync(zipPath, Buffer.from(await res.arrayBuffer()));
    execFileSync('unzip', ['-qo', zipPath, '-d', opDir]);

    const stops = parseCsv(fs.readFileSync(path.join(opDir, 'stops.txt'), 'utf8'));
    const routes = fs.existsSync(path.join(opDir, 'routes.txt'))
      ? parseCsv(fs.readFileSync(path.join(opDir, 'routes.txt'), 'utf8'))
      : [];
    const sample = routes.slice(0, 5).map((r) => r.route_short_name || r.route_long_name).filter(Boolean).join('・');
    const line_name = sample ? `${entry.operator_name}（${sample}ほか）` : entry.operator_name;

    rows = stops.flatMap((s) => {
      if (s.location_type && s.location_type !== '0') return [];
      const lat = Number(s.stop_lat);
      const lng = Number(s.stop_lon);
      const muni_code = resolveApproxMuni(lat, lng);
      if (!muni_code || (entry.priority_area && !PRIORITY_MUNIS.has(muni_code))) return [];
      const pref_code = muni_code.slice(0, 2);
      const platform_code = s.platform_code || s.stop_desc || '';
      const base = { name: s.stop_name, line_name, platform_code, pref_code, muni_code, lat, lng };
      return [{
        id: s.stop_id,
        stop_id: `${entry.source_id}_${s.stop_id}`,
        source_id: entry.source_id,
        type: 'bus',
        ...base,
        row_hash: computeStopRowHash(base),
        source_type: 'gtfs',
        has_timetable: 0,
      }];
    });
  } catch (err) {
    console.warn(`[${entry.source_id}] GTFS download failed (${(err as Error).message}), checking P11 fallback.`);
  }

  const p11Path = path.resolve('data/raw/p11_bus_stops.geojson');
  if (fs.existsSync(p11Path)) {
    rows = mergeP11Fallback(p11Path, entry.source_id, rows, entry.priority_area);
  }
  return rows;
}

async function main(): Promise<void> {
  const catalogPath = path.resolve('scripts/bus_sources_catalog.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as CatalogEntry[];
  const apiKey = process.env.ODPT_API_KEY;
  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const entry of catalog) {
    const outJson = path.join(OUT_DIR, `${entry.source_id}.json`);
    const rows = await processOperator(entry, apiKey);
    if (rows.length > 0) {
      exportArtifacts(rows, outJson);
      console.log(`[${entry.source_id}] Exported ${rows.length} stops.`);
    } else if (!fs.existsSync(outJson)) {
      exportArtifacts([], outJson);
      console.log(`[${entry.source_id}] Initialized empty placeholder.`);
    } else {
      console.log(`[${entry.source_id}] Kept existing JSON (no new rows fetched).`);
    }
  }
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
