import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface NtfStopJson {
  id: string;
  stop_id: string;
  source_id: string;
  type: 'bus';
  name: string;
  line_name: string;
  platform_code: string;
  pref_code: string;
  muni_code: string;
  lat: number;
  lng: number;
  row_hash: string;
  source_type: 'gtfs' | 'p11';
  has_timetable: 0 | 1;
}

export const PRIORITY_MUNIS = new Set([
  '13101','13102','13103','13104','13105','13106','13107','13108','13109','13110','13111','13112',
  '13113','13114','13115','13116','13117','13118','13119','13120','13121','13122','13123',
  '13201','13202','13203','13204','13205','13206','13207','13208','13209','13210','13211','13212',
  '13213','13214','13215','13218','13219','13220','13221','13222','13223','13224','13225','13227',
  '13228','13229','14103','14104','14109',
]);

export const sha16 = (s: string) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

export const computeStopRowHash = (s: Pick<NtfStopJson, 'name' | 'line_name' | 'platform_code' | 'pref_code' | 'muni_code' | 'lat' | 'lng'>) =>
  sha16(`${s.name}|${s.line_name}|${s.platform_code}|${s.pref_code}|${s.muni_code}|${s.lat.toFixed(5)}|${s.lng.toFixed(5)}`);

export const parseCsv = (raw: string): Record<string, string>[] => {
  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const split = (l: string) =>
    (l.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) ?? []).map((v) => v.replace(/^"|"$/g, '').trim());
  const headers = split(lines[0]);
  return lines.slice(1).map((l) => Object.fromEntries(headers.map((h, i) => [h, split(l)[i] ?? ''])));
};

export const convertGtfsToNtf = (
  gtfsDir: string,
  sourceId: string,
  operatorName: string,
  resolveMuni: (lat: number, lng: number) => string | null,
  filterPriorityOnly = true
): NtfStopJson[] => {
  const stops = parseCsv(fs.readFileSync(path.join(gtfsDir, 'stops.txt'), 'utf8'));
  const routes = fs.existsSync(path.join(gtfsDir, 'routes.txt'))
    ? parseCsv(fs.readFileSync(path.join(gtfsDir, 'routes.txt'), 'utf8'))
    : [];
  const routeSample = routes.slice(0, 5).map((r) => r.route_short_name || r.route_long_name).filter(Boolean).join('・');
  const line_name = routeSample ? `${operatorName}（${routeSample}ほか）` : operatorName;

  return stops.flatMap((s) => {
    if (s.location_type && s.location_type !== '0') return [];
    const lat = Number(s.stop_lat);
    const lng = Number(s.stop_lon);
    const muni_code = resolveMuni(lat, lng);
    if (!muni_code || (filterPriorityOnly && !PRIORITY_MUNIS.has(muni_code))) return [];
    const pref_code = muni_code.slice(0, 2);
    const platform_code = s.platform_code || s.stop_desc || '';
    const base = { name: s.stop_name, line_name, platform_code, pref_code, muni_code, lat, lng };
    return [{
      id: s.stop_id,
      stop_id: `${sourceId}_${s.stop_id}`,
      source_id: sourceId,
      type: 'bus',
      ...base,
      row_hash: computeStopRowHash(base),
      source_type: 'gtfs',
      has_timetable: 0,
    }];
  });
};

export const mergeP11Fallback = (
  p11GeoJsonPath: string,
  sourceId: string,
  existing: NtfStopJson[],
  filterPriorityOnly = true
): NtfStopJson[] => {
  const seen = new Set(existing.map((r) => `${r.muni_code}:${r.name}`));
  const fc = JSON.parse(fs.readFileSync(p11GeoJsonPath, 'utf8'));
  const fallback = (fc.features ?? []).flatMap((f: any, idx: number): NtfStopJson[] => {
    const p = f.properties ?? {};
    const [rawLng, rawLat] = f.geometry?.coordinates ?? [];
    const muni_code = String(p.P11_002 ?? '');
    const name = String(p.P11_001 ?? '');
    if (!muni_code || !name || seen.has(`${muni_code}:${name}`)) return [];
    if (filterPriorityOnly && !PRIORITY_MUNIS.has(muni_code)) return [];
    const pref_code = muni_code.slice(0, 2);
    const line_name = [p.P11_003, p.P11_004].filter(Boolean).join(' ') || '路線バス';
    const rawId = `${muni_code}_${idx}`;
    const lat = Number(rawLat);
    const lng = Number(rawLng);
    const base = { name, line_name, platform_code: '', pref_code, muni_code, lat, lng };
    return [{
      id: rawId,
      stop_id: `p11_${rawId}`,
      source_id: sourceId,
      type: 'bus',
      ...base,
      row_hash: computeStopRowHash(base),
      source_type: 'p11',
      has_timetable: 0,
    }];
  });
  return [...existing, ...fallback];
};

export const exportArtifacts = (rows: NtfStopJson[], outJsonPath: string, outSqlPath?: string): void => {
  fs.mkdirSync(path.dirname(outJsonPath), { recursive: true });
  fs.writeFileSync(outJsonPath, JSON.stringify(rows, null, 2), 'utf8');
  if (!outSqlPath) return;

  const esc = (v: string) => `'${v.replace(/'/g, "''")}'`;
  const stmts = rows.map(
    (r) =>
      `INSERT INTO stops (stop_id,source_id,type,name,line_name,platform_code,pref_code,muni_code,lat,lng,row_hash,source_type,has_timetable,is_active,updated_at) VALUES (${esc(r.stop_id)},${esc(r.source_id)},'bus',${esc(r.name)},${esc(r.line_name)},${esc(r.platform_code)},${esc(r.pref_code)},${esc(r.muni_code)},${r.lat},${r.lng},${esc(r.row_hash)},${esc(r.source_type)},${r.has_timetable},1,datetime('now')) ON CONFLICT(stop_id) DO UPDATE SET name=excluded.name,line_name=excluded.line_name,platform_code=excluded.platform_code,row_hash=excluded.row_hash,has_timetable=MAX(stops.has_timetable,excluded.has_timetable),is_active=1,updated_at=datetime('now');`
  );
  fs.mkdirSync(path.dirname(outSqlPath), { recursive: true });
  fs.writeFileSync(outSqlPath, ['BEGIN TRANSACTION;', ...stmts, 'COMMIT;', ''].join('\n'), 'utf8');
};
