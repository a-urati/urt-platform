import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { convertGtfsToNtf, exportArtifacts, parseCsv } from '../packages/ntf/src/build_bus_json.ts';

interface CatalogItem {
  source_id: string;
  operator_name: string;
  pref_code: string;
  gtfs_url: string;
  requires_odpt_token?: boolean;
}

interface RailStation {
  pref_code?: string | number;
  muni_code?: string | number;
  lat?: number;
  lng?: number;
}

type SyncState = Record<string, { etag?: string; lastModified?: string; sha256?: string; updatedAt: string }>;

const getArg = (flag: string, fallback: string) => {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
};

// mlit_stations.json を読み込み、逆ジオコーダ失敗時の最近傍駅フォールバックを作成
async function loadStationFallback(outDir: string): Promise<(lat: number, lng: number, prefCode: string) => string | null> {
  const localPath = path.resolve(outDir, '../rail/mlit_stations.json');
  const remoteUrl = 'https://raw.githubusercontent.com/a-urati/urt-platform/data/rail/mlit_stations.json';
  let stations: RailStation[] = [];

  try {
    if (fs.existsSync(localPath)) {
      stations = JSON.parse(fs.readFileSync(localPath, 'utf8'));
    } else {
      const res = await fetch(remoteUrl, { signal: AbortSignal.timeout(15000) });
      if (res.ok) stations = (await res.json()) as RailStation[];
    }
  } catch (err) {
    console.warn('[Warn] Failed to load mlit_stations.json fallback:', err);
  }

  const byPref = new Map<string, { lat: number; lng: number; muni: string }[]>();
  for (const s of stations) {
    const pref = String(s.pref_code ?? '').padStart(2, '0');
    const muni = s.muni_code ? String(s.muni_code).padStart(5, '0') : '';
    const lat = Number(s.lat);
    const lng = Number(s.lng);
    if (!pref || !muni || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const list = byPref.get(pref) ?? [];
    list.push({ lat, lng, muni });
    byPref.set(pref, list);
  }

  return (lat: number, lng: number, prefCode: string): string | null => {
    const candidates = byPref.get(prefCode.padStart(2, '0')) ?? [];
    if (candidates.length === 0) return null;
    let bestMuni: string | null = null;
    let bestDistSq = Infinity;
    for (const st of candidates) {
      const dLat = lat - st.lat;
      const dLng = (lng - st.lng) * 0.82;
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestMuni = st.muni;
      }
    }
    return bestMuni;
  };
}

// 国土地理院 逆ジオコーダによる5桁自治体コード解決（約100mメッシュキャッシュ＋駅フォールバック）
const buildMuniResolver = (stationFallback: (lat: number, lng: number, prefCode: string) => string | null) => {
  const cache = new Map<string, string | null>();
  return async (lat: number, lng: number, prefCode: string): Promise<string | null> => {
    const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
    if (cache.has(key)) return cache.get(key) ?? null;

    let code: string | null = null;
    try {
      const res = await fetch(
        `https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${lat}&lon=${lng}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const json = (await res.json()) as { results?: { muniCd?: string } };
        if (json.results?.muniCd) {
          code = String(json.results.muniCd).padStart(5, '0');
        }
      }
      await new Promise((r) => setTimeout(r, 40));
    } catch {
      // タイムアウト・通信失敗時は下のフォールバックへ
    }

    if (!code) {
      code = stationFallback(lat, lng, prefCode);
    }
    cache.set(key, code);
    return code;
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
  const stationFallback = await loadStationFallback(outDir);
  const resolveMuniAsync = buildMuniResolver(stationFallback);
  fs.mkdirSync(outDir, { recursive: true });

  let hasError = false;

  for (const item of catalog) {
    if (item.requires_odpt_token && !token) {
      console.log(`[Skip] ${item.source_id}: ODPT_ACCESS_TOKEN is not set.`);
      continue;
    }
    const url = item.requires_odpt_token
      ? `${item.gtfs_url}${item.gtfs_url.includes("?") ? "&" : "?"}acl:consumerKey=${encodeURIComponent(token)}`
      : item.gtfs_url;
    const prev = state[item.source_id];
    let tmpDir: string | null = null;

    try {
      const head = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15000) });
      const etag = head.headers.get('etag') ?? undefined;
      const lastModified = head.headers.get('last-modified') ?? undefined;
      if (!force && prev && ((etag && etag === prev.etag) || (!etag && lastModified && lastModified === prev.lastModified))) {
        console.log(`[Unchanged] ${item.source_id} (header matched)`);
        continue;
      }

      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (!res.ok) {
        console.error(`[Error] ${item.source_id}: HTTP ${res.status}`);
        hasError = true;
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
      if (!force && prev?.sha256 === sha256) {
        state[item.source_id] = { ...prev, etag, lastModified, updatedAt: new Date().toISOString() };
        console.log(`[Unchanged] ${item.source_id} (zip sha256 matched)`);
        continue;
      }

      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `${item.source_id}_`));
      const zipPath = path.join(tmpDir, 'gtfs.zip');
      fs.writeFileSync(zipPath, buf);
      execFileSync('unzip', ['-oq', zipPath, 'stops.txt', '-d', tmpDir]);
      try {
        execFileSync('unzip', ['-oq', zipPath, 'routes.txt', '-d', tmpDir]);
      } catch {
        // routes.txt は任意扱い
      }

      const stopsParsed = parseCsv(fs.readFileSync(path.join(tmpDir, 'stops.txt'), 'utf8'));
      const uniqueCoords = new Map<string, { lat: number; lng: number }>();
      for (const s of stopsParsed) {
        if (s.location_type && s.location_type !== '0') continue;
        const lat = Number(s.stop_lat);
        const lng = Number(s.stop_lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) continue;
        const k = `${lat.toFixed(3)},${lng.toFixed(3)}`;
        if (!uniqueCoords.has(k)) uniqueCoords.set(k, { lat, lng });
      }

      console.log(`[Resolve] ${item.source_id}: ${uniqueCoords.size} unique grid cells...`);
      const coordMap = new Map<string, string | null>();
      let processed = 0;
      for (const [k, pt] of uniqueCoords) {
        coordMap.set(k, await resolveMuniAsync(pt.lat, pt.lng, item.pref_code));
        processed++;
        if (processed % 500 === 0) {
          console.log(`  ... ${item.source_id}: ${processed}/${uniqueCoords.size}`);
        }
      }

      const rows = convertGtfsToNtf(
        tmpDir,
        item.source_id,
        item.operator_name,
        (lat, lng) => coordMap.get(`${lat.toFixed(3)},${lng.toFixed(3)}`) ?? null,
        true
      );
      if (rows.length === 0) {
        console.error(`[Error] ${item.source_id}: 0 stops converted (aborted overwrite).`);
        hasError = true;
        continue;
      }

      exportArtifacts(rows, path.join(outDir, `${item.source_id}.json`));
      state[item.source_id] = { etag, lastModified, sha256, updatedAt: new Date().toISOString() };
      console.log(`[Updated] ${item.source_id}: ${rows.length} stops exported.`);
    } catch (err) {
      console.error(`[Error] ${item.source_id}:`, err);
      hasError = true;
    } finally {
      if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  fs.writeFileSync(cacheFile, JSON.stringify(state, null, 2) + '\n', 'utf8');
  if (hasError) {
    process.exitCode = 1;
  }
}

main();
