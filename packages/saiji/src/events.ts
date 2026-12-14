import {
  getTodayJst,
  isValidIsoDate,
  isValidJapanCoordinate,
  normalizePrefCode,
  sanitizeSearchText,
  VALID_GENRE_IDS,
} from './validator';
import { ingestVenueEvents } from './ingest';

export interface NearestStopResult {
  id?: string;
  name: string;
  type: 'rail' | 'bus';
  line_name: string;
  operator_name?: string;
  distance_km: number;
}

export interface NtfRpcService {
  getPrefectureCoverage(): Promise<unknown[]>;
  getMunicipalityCoverage(prefCode: string): Promise<unknown[]>;
  voteMunicipalityRequest(
    prefCode: string,
    muniCode: string,
    voterHash?: string
  ): Promise<{ vote_count: number; threshold: number; already_voted?: boolean }>;
  findNearestStops(
    lat: number,
    lng: number,
    radiusKm?: number,
    limit?: number
  ): Promise<NearestStopResult[]>;
  triggerSync(): Promise<unknown>;
  getRecentActivations(limit?: number): Promise<unknown[]>;
}

export interface SaijiBindings {
  DB: D1Database;
  NTF: NtfRpcService;
  ADMIN_TOKEN?: string;
}

export interface GenreRow {
  id: string;
  name: string;
  icon: string;
  sort_order: number;
  event_count?: number;
}

export interface ExhibitorPreview {
  brand_id: string;
  brand_name: string;
  origin_pref: string | null;
  source_origin: string;
  serving_style: string;
  featured_menu: string | null;
  exhibit_start_date: string | null;
  exhibit_end_date: string | null;
}

export interface DiscoverEventItem {
  id: string;
  title: string;
  category: string;
  venue_id: string;
  start_date: string;
  end_date: string;
  is_ongoing: boolean;
  summary: string | null;
  official_url: string | null;
  regular_hours: string | null;
  last_day_closing_time: string | null;
  has_eat_in: number;
  source_type: string;
  venue_name: string;
  venue_type: string;
  station_direct: number;
  floor_note: string | null;
  pref_code: string;
  muni_code: string;
  address: string;
  lat: number;
  lng: number;
  distance_km: number | null;
  genres: { id: string; name: string; icon: string }[];
  exhibitors: ExhibitorPreview[];
}

export interface DiscoverVenueItem {
  id: string;
  name: string;
  venue_type: string;
  station_direct: number;
  floor_note: string | null;
  pref_code: string;
  muni_code: string;
  address: string;
  lat: number;
  lng: number;
  distance_km: number | null;
  events: {
    id: string;
    title: string;
    start_date: string;
    end_date: string;
    is_ongoing: boolean;
    last_day_closing_time: string | null;
    has_eat_in: number;
    genre_icons: string[];
  }[];
}

export interface DiscoverBrandItem {
  id: string;
  name: string;
  origin_pref: string | null;
  primary_genre_id: string | null;
  genre_name: string | null;
  genre_icon: string | null;
  summary: string | null;
  official_url: string | null;
  social_url: string | null;
  nearest_distance_km: number | null;
  exhibits: {
    event_id: string;
    event_title: string;
    venue_id: string;
    venue_name: string;
    pref_code: string;
    address: string;
    lat: number;
    lng: number;
    distance_km: number | null;
    start_date: string;
    end_date: string;
    is_ongoing: boolean;
    last_day_closing_time: string | null;
    serving_style: string;
    featured_menu: string | null;
    source_origin: string;
  }[];
}

function calcDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export async function listGenres(db: D1Database): Promise<GenreRow[]> {
  const sql = `
    SELECT
      g.id, g.name, g.icon, g.sort_order,
      COUNT(DISTINCT CASE WHEN e.status = 'published' THEN eg.event_id END) AS event_count
    FROM saiji_genres g
    LEFT JOIN saiji_event_genres eg ON g.id = eg.genre_id
    LEFT JOIN saiji_events e ON eg.event_id = e.id
    GROUP BY g.id
    ORDER BY g.sort_order ASC
  `;
  const res = await db.prepare(sql).all<GenreRow>();
  return res.results ?? [];
}

export interface DiscoverQueryParams {
  lat?: number;
  lng?: number;
  radiusKm?: number;
  prefCode?: string;
  genreId?: string;
  venueId?: string;
  brandId?: string;
  targetDate?: string;
  q?: string;
  eatInOnly?: boolean;
  stationDirectOnly?: boolean;
  ongoingOnly?: boolean;
}

export function parseAndValidateDiscoverParams(urlSearchParams: URLSearchParams):
  | { ok: true; params: DiscoverQueryParams }
  | { ok: false; error: string } {
  const latRaw = urlSearchParams.get('lat');
  const lngRaw = urlSearchParams.get('lng');

  let lat: number | undefined;
  let lng: number | undefined;

  if ((latRaw !== null && latRaw !== '') || (lngRaw !== null && lngRaw !== '')) {
    const nLat = Number(latRaw);
    const nLng = Number(lngRaw);
    if (!isValidJapanCoordinate(nLat, nLng)) {
      return { ok: false, error: '緯度・経度が日本国内の有効範囲外です' };
    }
    lat = nLat;
    lng = nLng;
  }

  const radiusRaw = urlSearchParams.get('radius');
  let radiusKm = 15;
  if (radiusRaw !== null && radiusRaw !== '') {
    const r = Number(radiusRaw);
    if (!Number.isFinite(r) || r <= 0 || r > 5000) {
      return { ok: false, error: 'radius は 0 より大きく 5000 以下の数値で指定してください' };
    }
    radiusKm = r;
  }

  const prefRaw = urlSearchParams.get('pref');
  let prefCode: string | undefined;
  if (prefRaw !== null && prefRaw !== '') {
    const p = normalizePrefCode(prefRaw);
    if (!p) {
      return { ok: false, error: 'pref は 01〜47 の都道府県コードで指定してください' };
    }
    prefCode = p;
  }

  const genreRaw = urlSearchParams.get('genre');
  let genreId: string | undefined;
  if (genreRaw && genreRaw !== 'all') {
    if (!(VALID_GENRE_IDS as readonly string[]).includes(genreRaw)) {
      return { ok: false, error: `不正なジャンルIDが指定されました: ${genreRaw}` };
    }
    genreId = genreRaw;
  }

  const dateRaw = urlSearchParams.get('date');
  let targetDate: string | undefined;
  if (dateRaw !== null && dateRaw !== '') {
    if (!isValidIsoDate(dateRaw)) {
      return { ok: false, error: 'date は YYYY-MM-DD 形式で指定してください' };
    }
    targetDate = dateRaw;
  }

  const cleanVenue = sanitizeSearchText(urlSearchParams.get('venue'), 64);
  const cleanBrand = sanitizeSearchText(urlSearchParams.get('brand'), 64);
  const cleanQ = sanitizeSearchText(urlSearchParams.get('q'), 80);

  return {
    ok: true,
    params: {
      lat,
      lng,
      radiusKm,
      prefCode,
      genreId,
      venueId: typeof cleanVenue === 'string' && cleanVenue ? cleanVenue : undefined,
      brandId: typeof cleanBrand === 'string' && cleanBrand ? cleanBrand : undefined,
      targetDate,
      q: typeof cleanQ === 'string' && cleanQ ? cleanQ : undefined,
      eatInOnly: urlSearchParams.get('eat_in') === '1',
      stationDirectOnly: urlSearchParams.get('station_direct') === '1',
      ongoingOnly: urlSearchParams.get('ongoing') === '1',
    },
  };
}

export async function discoverNearby(
  db: D1Database,
  params: DiscoverQueryParams
): Promise<{
  events: DiscoverEventItem[];
  venues: DiscoverVenueItem[];
  brands: DiscoverBrandItem[];
}> {
  const hasOrigin = typeof params.lat === 'number' && typeof params.lng === 'number';
  const radiusKm = params.radiusKm && params.radiusKm > 0 ? params.radiusKm : 15;
  const todayJst = getTodayJst();

  const eventRows = await db
    .prepare(
      `SELECT
        e.id, e.title, e.category, e.venue_id, e.start_date, e.end_date,
        e.summary, e.official_url, e.regular_hours, e.last_day_closing_time,
        e.has_eat_in, e.source_type,
        v.name AS venue_name, v.venue_type, v.station_direct, v.floor_note,
        v.pref_code, v.muni_code, v.address, v.lat, v.lng
      FROM saiji_events e
      INNER JOIN saiji_venues v ON e.venue_id = v.id
      WHERE e.status = 'published'
      ORDER BY e.start_date ASC`
    )
    .all<Omit<DiscoverEventItem, 'distance_km' | 'genres' | 'exhibitors' | 'is_ongoing'>>();

  const egRows = await db
    .prepare(
      `SELECT eg.event_id, g.id, g.name, g.icon
       FROM saiji_event_genres eg
       INNER JOIN saiji_genres g ON eg.genre_id = g.id
       ORDER BY g.sort_order ASC`
    )
    .all<{ event_id: string; id: string; name: string; icon: string }>();

  const eventGenreMap = new Map<string, { id: string; name: string; icon: string }[]>();
  for (const r of egRows.results ?? []) {
    const arr = eventGenreMap.get(r.event_id) ?? [];
    arr.push({ id: r.id, name: r.name, icon: r.icon });
    eventGenreMap.set(r.event_id, arr);
  }

  const exRows = await db
    .prepare(
      `SELECT
        ex.event_id, ex.brand_id, b.name AS brand_name, b.origin_pref,
        ex.source_origin, ex.serving_style, ex.featured_menu,
        ex.exhibit_start_date, ex.exhibit_end_date
       FROM saiji_event_exhibitors ex
       INNER JOIN saiji_brands b ON ex.brand_id = b.id`
    )
    .all<ExhibitorPreview & { event_id: string }>();

  const eventExhibitorMap = new Map<string, ExhibitorPreview[]>();
  for (const r of exRows.results ?? []) {
    const arr = eventExhibitorMap.get(r.event_id) ?? [];
    arr.push({
      brand_id: r.brand_id,
      brand_name: r.brand_name,
      origin_pref: r.origin_pref,
      source_origin: r.source_origin,
      serving_style: r.serving_style,
      featured_menu: r.featured_menu,
      exhibit_start_date: r.exhibit_start_date,
      exhibit_end_date: r.exhibit_end_date,
    });
    eventExhibitorMap.set(r.event_id, arr);
  }

  const keyword = typeof params.q === 'string' ? params.q.trim().toLowerCase() : '';

  const allEvents: DiscoverEventItem[] = (eventRows.results ?? []).map((ev) => {
    const latNum = Number(ev.lat);
    const lngNum = Number(ev.lng);
    const dist =
      hasOrigin && Number.isFinite(latNum) && Number.isFinite(lngNum)
        ? calcDistanceKm(params.lat!, params.lng!, latNum, lngNum)
        : null;
    const genres = eventGenreMap.get(ev.id) ?? [];
    const exhibitors = eventExhibitorMap.get(ev.id) ?? [];
    const startStr = String(ev.start_date ?? '');
    const endStr = String(ev.end_date ?? '');
    const isOngoing = startStr <= todayJst && endStr >= todayJst;
    return {
      ...ev,
      lat: latNum,
      lng: lngNum,
      has_eat_in: Number(ev.has_eat_in ?? 0),
      station_direct: Number(ev.station_direct ?? 0),
      is_ongoing: isOngoing,
      distance_km: dist,
      genres,
      exhibitors,
    };
  });

  // 1. 催事・ジャンル軸フィルタ
  const filteredEvents = allEvents
    .filter((ev) => {
      if (hasOrigin && ev.distance_km !== null && ev.distance_km > radiusKm) return false;
      if (params.prefCode && ev.pref_code !== params.prefCode) return false;
      if (params.genreId) {
        const hitGenre = ev.genres.some((g) => g.id === params.genreId) || ev.category === params.genreId;
        if (!hitGenre) return false;
      }
      if (params.venueId && ev.venue_id !== params.venueId) return false;
      if (params.brandId && !ev.exhibitors.some((ex) => ex.brand_id === params.brandId)) return false;
      if (params.eatInOnly && ev.has_eat_in !== 1) return false;
      if (params.stationDirectOnly && ev.station_direct !== 1) return false;
      if (params.ongoingOnly && !ev.is_ongoing) return false;
      if (params.targetDate && (ev.start_date > params.targetDate || ev.end_date < params.targetDate)) {
        return false;
      }
      if (keyword) {
        const hayParts = [
          ev.title ?? '',
          ev.summary ?? '',
          ev.venue_name ?? '',
          ev.address ?? '',
          ...ev.genres.map((g) => g.name ?? ''),
          ...ev.exhibitors.map((ex) => `${ex.brand_name ?? ''} ${ex.featured_menu ?? ''}`),
        ];
        if (!hayParts.join(' ').toLowerCase().includes(keyword)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (hasOrigin && a.distance_km !== null && b.distance_km !== null) {
        if (Math.abs(a.distance_km - b.distance_km) > 0.25) {
          return a.distance_km - b.distance_km;
        }
      }
      if (a.is_ongoing !== b.is_ongoing) return a.is_ongoing ? -1 : 1;
      return String(a.start_date).localeCompare(String(b.start_date));
    });

  // 2. 会場軸フィルタ
  const venueRows = await db
    .prepare(
      `SELECT id, name, venue_type, station_direct, floor_note, pref_code, muni_code, address, lat, lng
       FROM saiji_venues`
    )
    .all<Omit<DiscoverVenueItem, 'distance_km' | 'events'>>();

  const venues: DiscoverVenueItem[] = (venueRows.results ?? [])
    .map((v) => {
      const latNum = Number(v.lat);
      const lngNum = Number(v.lng);
      const dist =
        hasOrigin && Number.isFinite(latNum) && Number.isFinite(lngNum)
          ? calcDistanceKm(params.lat!, params.lng!, latNum, lngNum)
          : null;
      const vEvents = allEvents
        .filter((ev) => ev.venue_id === v.id)
        .filter((ev) => {
          if (params.genreId && !ev.genres.some((g) => g.id === params.genreId) && ev.category !== params.genreId) {
            return false;
          }
          if (params.eatInOnly && ev.has_eat_in !== 1) return false;
          if (params.ongoingOnly && !ev.is_ongoing) return false;
          if (params.targetDate && (ev.start_date > params.targetDate || ev.end_date < params.targetDate)) {
            return false;
          }
          return true;
        })
        .map((ev) => ({
          id: ev.id,
          title: ev.title,
          start_date: ev.start_date,
          end_date: ev.end_date,
          is_ongoing: ev.is_ongoing,
          last_day_closing_time: ev.last_day_closing_time,
          has_eat_in: ev.has_eat_in,
          genre_icons: ev.genres.map((g) => g.icon),
        }));
      return {
        ...v,
        lat: latNum,
        lng: lngNum,
        station_direct: Number(v.station_direct ?? 0),
        distance_km: dist,
        events: vEvents,
      };
    })
    .filter((v) => {
      if (hasOrigin && v.distance_km !== null && v.distance_km > radiusKm) return false;
      if (params.prefCode && v.pref_code !== params.prefCode) return false;
      if (params.stationDirectOnly && v.station_direct !== 1) return false;
      if ((params.genreId || params.eatInOnly || params.ongoingOnly || params.targetDate) && v.events.length === 0) {
        return false;
      }
      if (keyword) {
        const hay = `${v.name ?? ''} ${v.address ?? ''} ${v.events.map((e) => e.title ?? '').join(' ')}`.toLowerCase();
        if (!hay.includes(keyword)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (hasOrigin && a.distance_km !== null && b.distance_km !== null) {
        return a.distance_km - b.distance_km;
      }
      return b.events.length - a.events.length;
    });

  // 3. 店舗・ブランド軸フィルタ
  const brandRows = await db
    .prepare(
      `SELECT
        b.id, b.name, b.origin_pref, b.primary_genre_id,
        g.name AS genre_name, g.icon AS genre_icon,
        b.summary, b.official_url, b.social_url
       FROM saiji_brands b
       LEFT JOIN saiji_genres g ON b.primary_genre_id = g.id`
    )
    .all<Omit<DiscoverBrandItem, 'nearest_distance_km' | 'exhibits'>>();

  const brands: DiscoverBrandItem[] = (brandRows.results ?? [])
    .map((b) => {
      const exhibits: DiscoverBrandItem['exhibits'] = [];
      for (const ev of allEvents) {
        if (params.prefCode && ev.pref_code !== params.prefCode) continue;
        if (params.stationDirectOnly && ev.station_direct !== 1) continue;
        const hit = ev.exhibitors.find((ex) => ex.brand_id === b.id);
        if (hit) {
          const startDate = hit.exhibit_start_date ?? ev.start_date;
          const endDate = hit.exhibit_end_date ?? ev.end_date;
          const isOngoing = startDate <= todayJst && endDate >= todayJst;
          if (params.ongoingOnly && !isOngoing) continue;
          if (params.eatInOnly && hit.serving_style !== 'eat_in') continue;
          if (params.targetDate && (startDate > params.targetDate || endDate < params.targetDate)) continue;

          exhibits.push({
            event_id: ev.id,
            event_title: ev.title,
            venue_id: ev.venue_id,
            venue_name: ev.venue_name,
            pref_code: ev.pref_code,
            address: ev.address,
            lat: ev.lat,
            lng: ev.lng,
            distance_km: ev.distance_km,
            start_date: startDate,
            end_date: endDate,
            is_ongoing: isOngoing,
            last_day_closing_time: ev.last_day_closing_time,
            serving_style: hit.serving_style,
            featured_menu: hit.featured_menu,
            source_origin: hit.source_origin,
          });
        }
      }
      exhibits.sort((a, b) => {
        if (hasOrigin && a.distance_km !== null && b.distance_km !== null) {
          return a.distance_km - b.distance_km;
        }
        return String(a.start_date).localeCompare(String(b.start_date));
      });
      const nearestDist = exhibits.length > 0 ? exhibits[0].distance_km : null;
      return {
        ...b,
        nearest_distance_km: nearestDist,
        exhibits,
      };
    })
    .filter((b) => {
      if (params.genreId && b.primary_genre_id !== params.genreId) {
        return false;
      }
      if (hasOrigin) {
        if (b.nearest_distance_km === null || b.nearest_distance_km > radiusKm) return false;
      }
      if ((params.prefCode || params.ongoingOnly || params.eatInOnly || params.stationDirectOnly || params.targetDate) && b.exhibits.length === 0) {
        return false;
      }
      if (keyword) {
        const exText = b.exhibits.map((e) => `${e.venue_name ?? ''} ${e.featured_menu ?? ''}`).join(' ');
        const hay = `${b.name ?? ''} ${b.summary ?? ''} ${exText}`.toLowerCase();
        if (!hay.includes(keyword)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (hasOrigin && a.nearest_distance_km !== null && b.nearest_distance_km !== null) {
        return a.nearest_distance_km - b.nearest_distance_km;
      }
      return String(a.name ?? '').localeCompare(String(b.name ?? ''), 'ja');
    });

  return { events: filteredEvents, venues, brands };
}

export async function getEventWithAccess(
  env: SaijiBindings,
  eventId: string,
  radiusKm = 2.0,
  limit = 10
) {
  const safeId = sanitizeSearchText(eventId, 64);
  if (!safeId) return null;

  const evRow = await env.DB.prepare(
    `SELECT
      e.id, e.title, e.category, e.venue_id, e.start_date, e.end_date,
      e.summary, e.official_url, e.regular_hours, e.last_day_closing_time,
      e.has_eat_in, e.source_type,
      v.name AS venue_name, v.venue_type, v.station_direct, v.floor_note,
      v.pref_code, v.muni_code, v.address, v.lat, v.lng
     FROM saiji_events e
     INNER JOIN saiji_venues v ON e.venue_id = v.id
     WHERE e.id = ? AND e.status = 'published'
     LIMIT 1`
  )
    .bind(safeId)
    .first<Omit<DiscoverEventItem, 'distance_km' | 'genres' | 'exhibitors' | 'is_ongoing'>>();

  if (!evRow) return null;

  const [egRes, exRes] = await Promise.all([
    env.DB.prepare(
      `SELECT g.id, g.name, g.icon
       FROM saiji_event_genres eg
       INNER JOIN saiji_genres g ON eg.genre_id = g.id
       WHERE eg.event_id = ?
       ORDER BY g.sort_order ASC`
    )
      .bind(safeId)
      .all<{ id: string; name: string; icon: string }>(),
    env.DB.prepare(
      `SELECT
        ex.brand_id, b.name AS brand_name, b.origin_pref,
        ex.source_origin, ex.serving_style, ex.featured_menu,
        ex.exhibit_start_date, ex.exhibit_end_date
       FROM saiji_event_exhibitors ex
       INNER JOIN saiji_brands b ON ex.brand_id = b.id
       WHERE ex.event_id = ?`
    )
      .bind(safeId)
      .all<ExhibitorPreview>(),
  ]);

  const todayJst = getTodayJst();
  const latNum = Number(evRow.lat);
  const lngNum = Number(evRow.lng);
  const startStr = String(evRow.start_date ?? '');
  const endStr = String(evRow.end_date ?? '');

  const event: DiscoverEventItem = {
    ...evRow,
    lat: latNum,
    lng: lngNum,
    has_eat_in: Number(evRow.has_eat_in ?? 0),
    station_direct: Number(evRow.station_direct ?? 0),
    is_ongoing: startStr <= todayJst && endStr >= todayJst,
    distance_km: null,
    genres: egRes.results ?? [],
    exhibitors: exRes.results ?? [],
  };

  let nearestStops: NearestStopResult[] = [];
  let ntfStatus: 'ok' | 'degraded' = 'ok';
  try {
    nearestStops = await env.NTF.findNearestStops(event.lat, event.lng, radiusKm, limit);
  } catch (err) {
    ntfStatus = 'degraded';
    console.error('Failed to fetch nearest stops from NTF:', err);
  }

  return {
    event,
    nearest_stops: nearestStops,
    ntf_status: ntfStatus,
  };
}

export async function createEventWithVenue(db: D1Database, payload: unknown) {
  const res = await ingestVenueEvents(db, 'manual_admin', [payload]);
  if (res.quarantined_count > 0) {
    const detail = res.quarantined[0]?.issues.map((i) => `${i.field}: ${i.message}`).join('; ');
    throw new Error(detail || '入力バリデーションエラー');
  }
  return {
    inserted_count: res.inserted_count,
    merged_count: res.merged_count,
  };
}