import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { convertGtfsToNtf, exportArtifacts } from './build_bus_json';

interface CatalogItem {
  source_id: string;
  operator_name: string;
  pref_code: string;
  gtfs_url: string;
  requires_odpt_token?: boolean;
}

type SyncState = Record<string, { etag?: string; lastModified?: string; sha256?: string; updatedAt: string }>;

const getArg = (flag: string, fallback: string) => {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
};

// 国土地理院 逆ジオコーダによる5桁自治体コード解決（座標丸めキャッシュ付き）
const buildMuniResolver = () => {
  const cache = new Map<string, string | null>();
  return async (lat: number, lng: number): Promise<string | null> => {
    const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
    if (cache.has(key)) return cache.get(key) ?? null;
    try {
      const res = await fetch(`https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${lat}&lon=${lng}`);
      if (!res.ok) return null;
      const json = (await res.json()) as { results?: { muniCd?: string } };
      const code = json.results?.muniCd ? String(json.results.muniCd).padStart(5, '0') : null;
      cache.set(key, code);
      await new Promise((r) => setTimeout(r, 40));
      return code;
    } catch {
      return null;
    }
  };
};

async function main() {
  const catalogPath = getArg('--catalog', 'scripts/bus_sources_catalog.json');
  const outDir = getArg('--out-dir', '.data_branch/bus');
  const cacheFile = getArg('--cache-file', path.join(outDir, '_sync_state.json'));
  const token = process.env.ODPT_ACCESS_TOKEN ?? '';
  const force = process.env.FORCE_UPDATE === 'true';

  const catalog: CatalogItem[] = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const state: SyncState = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
  const resolveMuniAsync = buildMuniResolver();
  fs.mkdirSync(outDir, { recursive: true });

  for (const item of catalog) {
    if (item.requires_odpt_token && !token) {
      console.log(`[Skip] ${item.source_id}: ODPT_ACCESS_TOKEN is not set.`);
      continue;
    }
    const url = item.requires_odpt_token ? `${item.gtfs_url}?acl:consumerKey=${encodeURIComponent(token)}` : item.gtfs_url;
    const prev = state[item.source_id];

    try {
      const head = await fetch(url, { method: 'HEAD' });
      const etag = head.headers.get('etag') ?? undefined;
      const lastModified = head.headers.get('last-modified') ?? undefined;
      if (!force && prev && ((etag && etag === prev.etag) || (!etag && lastModified && lastModified === prev.lastModified))) {
        console.log(`[Unchanged] ${item.source_id} (header matched)`);
        continue;
      }

      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`[Warn] ${item.source_id}: HTTP ${res.status}`);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
      if (!force && prev?.sha256 === sha256) {
        state[item.source_id] = { ...prev, etag, lastModified, updatedAt: new Date().toISOString() };
        console.log(`[Unchanged] ${item.source_id} (zip sha256 matched)`);
        continue;
      }

      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `${item.source_id}_`));
      const zipPath = path.join(tmpDir, 'gtfs.zip');
      fs.writeFileSync(zipPath, buf);
      execFileSync('unzip', ['-oq', zipPath, 'stops.txt', 'routes.txt', '-d', tmpDir]);

      // 座標ごとの自治体コードを事前に非同期解決してから同期変換を実行
      const stopsRaw = fs.readFileSync(path.join(tmpDir, 'stops.txt'), 'utf8');
      const coordMap = new Map<string, string | null>();
      for (const line of stopsRaw.split(/?
/).slice(1)) {
        const m = line.match(/(3[0-9]\.\d+),(13[0-9]\.\d+|14[0-9]\.\d+)/);
        if (m) {
          const lat = Number(m[1]);
          const lng = Number(m[2]);
          const k = `${lat.toFixed(5)},${lng.toFixed(5)}`;
          if (!coordMap.has(k)) coordMap.set(k, await resolveMuniAsync(lat, lng));
        }
      }

      const rows = convertGtfsToNtf(
        tmpDir,
        item.source_id,
        item.operator_name,
        (lat, lng) => coordMap.get(`${lat.toFixed(5)},${lng.toFixed(5)}`) ?? null,
        true
      );
      exportArtifacts(rows, path.join(outDir, `${item.source_id}.json`));
      state[item.source_id] = { etag, lastModified, sha256, updatedAt: new Date().toISOString() };
      fs.rmSync(tmpDir, { recursive: true, force: true });
      console.log(`[Updated] ${item.source_id}: ${rows.length} stops exported.`);
    } catch (err) {
      console.error(`[Error] ${item.source_id}:`, err);
    }
  }

  fs.writeFileSync(cacheFile, JSON.stringify(state, null, 2) + '
', 'utf8');
}

main();
