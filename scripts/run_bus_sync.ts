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
  enabled?: boolean;
}

interface RailStation {
  pref_code?: string | number;
  muni_code?: string | number;
  lat?: number;
  lng?: number;
}

type Position = [number, number]; // [lng, lat]
type PolygonCoords = Position[][];
interface MuniGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: PolygonCoords | PolygonCoords[];
}
interface MuniPolygon {
  code: string;
  pref: string;
  bbox: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  polygons: PolygonCoords[];
}

type SyncState = Record<string, { etag?: string; lastModified?: string; sha256?: string; updatedAt: string }>;

const DEFAULT_MUNI_GEOJSON_URL =
  'https://raw.githubusercontent.com/smartnews-smri/japan-topography/main/data/municipality/geojson/s0010/N03-21_210101.json';

const getArg = (flag: string, fallback: string) => {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
};

function computeBBox(polygons: PolygonCoords[]): [number, number, number, number] {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const rings of polygons) {
    const outer = rings[0];
    if (!outer) continue;
    for (const [lng, lat] of outer) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }
  return [minLng, minLat, maxLng, maxLat];
}

function pointInRing(lng: number, lat: number, ring: Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = (yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygon(lng: number, lat: number, rings: PolygonCoords): boolean {
  if (rings.length === 0 || !pointInRing(lng, lat, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) {
    if (pointInRing(lng, lat, rings[i])) return false;
  }
  return true;
}

function findMuniByPolygon(lng: number, lat: number, byPref: Map<string, MuniPolygon[]>, all: MuniPolygon[], prefCode: string): string | null {
  const checkList = (list: MuniPolygon[]): string | null => {
    for (const m of list) {
      const [minLng, minLat, maxLng, maxLat] = m.bbox;
      if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) continue;
      for (const poly of m.polygons) {
        if (pointInPolygon(lng, lat, poly)) return m.code;
      }
    }
    return null;
  };

  const primary = byPref.get(prefCode.padStart(2, '0'));
  if (primary) {
    const hit = checkList(primary);
    if (hit) return hit;
  }
  return checkList(all);
}

// 全国市区町村 GeoJSON を更新が必要なときだけ1回ロード（ローカル指定または URL 取得）
function createMuniPolygonLoader(muniGeoJsonPath: string) {
  let promise: Promise<{ all: MuniPolygon[]; byPref: Map<string, MuniPolygon[]> }> | null = null;

  return () => {
    if (!promise) {
      promise = (async () => {
        const all: MuniPolygon[] = [];
        const byPref = new Map<string, MuniPolygon[]>();
        try {
          let raw: { features?: Array<{ properties?: Record<string, unknown>; geometry?: MuniGeometry }> };
          if (muniGeoJsonPath && fs.existsSync(muniGeoJsonPath)) {
            console.log(`[Geo] Loading local municipality GeoJSON: ${muniGeoJsonPath}`);
            raw = JSON.parse(fs.readFileSync(muniGeoJsonPath, 'utf8'));
          } else {
            console.log(`[Geo] Fetching municipality GeoJSON for local lookup...`);
            const res = await fetch(DEFAULT_MUNI_GEOJSON_URL, { signal: AbortSignal.timeout(30000) });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            raw = (await res.json()) as typeof raw;
          }

          for (const f of raw.features ?? []) {
            const props = f.properties ?? {};
            const code = String(props.N03_007 ?? props.code ?? '').padStart(5, '0');
            if (!code || code === '00000' || !f.geometry) continue;
            const polygons: PolygonCoords[] =
              f.geometry.type === 'Polygon'
                ? [f.geometry.coordinates as PolygonCoords]
                : f.geometry.type === 'MultiPolygon'
                  ? (f.geometry.coordinates as PolygonCoords[])
                  : [];
            if (polygons.length === 0) continue;

            const entry: MuniPolygon = {
              code,
              pref: code.slice(0, 2),
              bbox: computeBBox(polygons),
              polygons,
            };
            all.push(entry);
            const list = byPref.get(entry.pref) ?? [];
            list.push(entry);
            byPref.set(entry.pref, list);
          }
          console.log(`[Geo] Indexed ${all.length} municipality polygons.`);
        } catch (err) {
          console.warn('[Warn] Failed to load municipality GeoJSON; falling back to GSI API:', err);
        }
        return { all, byPref };
      })();
    }
    return promise;
  };
}

// mlit_stations.json を読み込み、ポリゴン・逆ジオコーダ失敗時の最近傍駅フォールバックを作成
function createStationFallbackLoader(outDir: string) {
  let promise: Promise<(lat: number, lng: number, prefCode: string) => string | null> | null = null;

  return () => {
    if (!promise) {
      promise = (async () => {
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
      })();
    }
    return promise;
  };
}

// ポリゴン外（橋上・埋立地等）のみ GSI 逆ジオコーダ API → 駅フォールバックで補完
function createGsiFallbackResolver(loadStationFallback: () => Promise<(lat: number, lng: number, prefCode: string) => string | null>) {
  const gridCache = new Map<string, { code: string | null; via: 'gsi' | 'station' | 'none' }>();

  return async (lat: number, lng: number, prefCode: string): Promise<{ code: string | null; via: 'gsi' | 'station' | 'none' }> => {
    const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
    const cached = gridCache.get(key);
    if (cached) return cached;

    try {
      const res = await fetch(
        `https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${lat}&lon=${lng}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const json = (await res.json()) as { results?: { muniCd?: string } };
        if (json.results?.muniCd) {
          const result = { code: String(json.results.muniCd).padStart(5, '0'), via: 'gsi' as const };
          gridCache.set(key, result);
          await new Promise((r) => setTimeout(r, 40));
          return result;
        }
      }
      await new Promise((r) => setTimeout(r, 40));
    } catch {
      // タイムアウト・通信失敗時は下の駅フォールバックへ
    }

    const stationFallback = await loadStationFallback();
    const stCode = stationFallback(lat, lng, prefCode);
    const result = { code: stCode, via: stCode ? ('station' as const) : ('none' as const) };
    gridCache.set(key, result);
    return result;
  };
}

async function main() {
  const catalogPath = getArg('--catalog', 'scripts/bus_sources_catalog.json');
  const outDir = getArg('--out-dir', '.data_branch/bus');
  const cacheFile = getArg('--cache-file', path.join(outDir, '_sync_state.json'));
  const muniGeoJsonPath = getArg('--muni-geojson', '');
  const token = process.env.ODPT_ACCESS_TOKEN ?? '';
  const force = process.env.FORCE_UPDATE === 'true';

  const catalog: CatalogItem[] = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const state: SyncState = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
  const loadMuniPolygons = createMuniPolygonLoader(muniGeoJsonPath);
  const loadStationFallback = createStationFallbackLoader(outDir);
  const resolveGsiFallback = createGsiFallbackResolver(loadStationFallback);
  fs.mkdirSync(outDir, { recursive: true });

  let hasError = false;

  for (const item of catalog) {
    if (item.enabled === false) {
      console.log(`[Disabled] ${item.source_id}: disabled in catalog.`);
      continue;
    }
    if (item.requires_odpt_token && !token) {
      console.log(`[Skip] ${item.source_id}: ODPT_ACCESS_TOKEN is not set.`);
      continue;
    }
    const url = item.requires_odpt_token
      ? `${item.gtfs_url}${item.gtfs_url.includes('?') ? '&' : '?'}acl:consumerKey=${encodeURIComponent(token)}`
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
        const k = `${lat},${lng}`;
        if (!uniqueCoords.has(k)) uniqueCoords.set(k, { lat, lng });
      }

      const { all: muniAll, byPref: muniByPref } = await loadMuniPolygons();
      const coordMap = new Map<string, string | null>();
      let polyHits = 0;
      let gsiHits = 0;
      let stationHits = 0;

      for (const [k, pt] of uniqueCoords) {
        const polyCode = muniAll.length > 0 ? findMuniByPolygon(pt.lng, pt.lat, muniByPref, muniAll, item.pref_code) : null;
        if (polyCode) {
          coordMap.set(k, polyCode);
          polyHits++;
          continue;
        }
        const fb = await resolveGsiFallback(pt.lat, pt.lng, item.pref_code);
        coordMap.set(k, fb.code);
        if (fb.via === 'gsi') gsiHits++;
        else if (fb.via === 'station') stationHits++;
      }

      console.log(
        `[Resolve] ${item.source_id}: total=${uniqueCoords.size} (polygon=${polyHits}, gsi_api=${gsiHits}, station_fallback=${stationHits})`
      );

      const rows = convertGtfsToNtf(
        tmpDir,
        item.source_id,
        item.operator_name,
        (lat, lng) => coordMap.get(`${lat},${lng}`) ?? null,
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
