export interface NearestStop {
  stop_id: string;
  source_id: string;
  type: 'rail' | 'bus';
  name: string;
  line_name: string;
  platform_code?: string;
  pref_code: string;
  muni_code: string;
  lat: number;
  lng: number;
  source_type?: 'gtfs' | 'p11';
  has_timetable?: 0 | 1;
  distance_km: number;
}

export interface ExhibitorSummary {
  brand_id: string;
  brand_name: string;
  origin_pref: string | null;
  serving_style: 'eat_in' | 'takeout' | 'packaged';
  featured_menu: string | null;
  exhibit_start_date: string | null;
  exhibit_end_date: string | null;
  source_origin: 'venue_official' | 'brand_official' | 'both';
}

export interface SaijiEventItem {
  id: string;
  title: string;
  category: string;
  card_variant: 'department_fair' | 'brand_popup' | 'outdoor_fes';
  start_date: string;
  end_date: string;
  regular_hours: string | null;
  last_day_closing_time: string | null;
  has_eat_in: number;
  admission_type: string;
  source_type: string;
  summary: string | null;
  official_url: string | null;
  is_ongoing_today: boolean;
  genres: Array<{ id: string; name: string; icon: string }>;
  exhibitors: ExhibitorSummary[];
  venue: {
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
  };
  distance_km?: number;
  nearest_rail: NearestStop[];
  nearest_bus: NearestStop[];
}

export interface DiscoveryResponse {
  center?: { lat: number; lng: number; radius_km: number };
  today_jst: string;
  genres: Array<{ id: string; name: string; icon: string; event_count: number }>;
  events: SaijiEventItem[];
  venues: Array<{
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
    distance_km?: number;
    active_event_count: number;
    upcoming_events: Array<{ id: string; title: string; start_date: string; end_date: string; category: string }>;
    nearest_rail: NearestStop[];
    nearest_bus: NearestStop[];
  }>;
  brands: Array<{
    id: string;
    name: string;
    origin_pref: string | null;
    primary_genre_id: string | null;
    summary: string | null;
    official_url: string | null;
    appearances: Array<{
      event_id: string;
      event_title: string;
      venue_id: string;
      venue_name: string;
      pref_code: string;
      address: string;
      lat: number;
      lng: number;
      distance_km?: number;
      exhibit_start_date: string;
      exhibit_end_date: string;
      serving_style: string;
      featured_menu: string | null;
      source_origin: string;
    }>;
  }>;
}

export interface NtfBinding {
  findNearestStops(lat: number, lng: number, radiusKm?: number, limit?: number): Promise<NearestStop[]>;
}

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function calcHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function safeJsonArray<T>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

export const getTodayJst = (): string => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

async function attachNearestStops(ntf: NtfBinding, lat: number, lng: number) {
  try {
    const stops = await ntf.findNearestStops(lat, lng, 2.0, 16);
    return {
      nearest_rail: stops.filter((s) => s.type === 'rail').slice(0, 3),
      nearest_bus: stops.filter((s) => s.type === 'bus').slice(0, 4),
    };
  } catch {
    return { nearest_rail: [], nearest_bus: [] };
  }
}

export async function searchFoodDiscovery(
  db: D1Database,
  ntf: NtfBinding,
  opts: {
    lat?: number;
    lng?: number;
    radiusKm?: number;
    prefCode?: string;
    muniCode?: string;
    genreId?: string;
    keyword?: string;
    ongoingOnly?: boolean;
    limit?: number;
  }
): Promise<DiscoveryResponse> {
  const todayJst = getTodayJst();
  const radiusKm = opts.radiusKm ?? 15;
  const limit = Math.min(opts.limit ?? 40, 100);
  const hasCenter = opts.lat !== undefined && opts.lng !== undefined && !Number.isNaN(opts.lat) && !Number.isNaN(opts.lng);

  const [{ results: genreRows }, { results: eventRows }] = await Promise.all([
    db.prepare(`
      SELECT g.id, g.name, g.icon, COUNT(DISTINCT eg.event_id) AS event_count
      FROM saiji_genres g
      LEFT JOIN saiji_event_genres eg ON g.id = eg.genre_id
      LEFT JOIN saiji_events e ON eg.event_id = e.id AND e.status = 'published' AND e.end_date >= ?
      GROUP BY g.id ORDER BY g.sort_order ASC
    `).bind(todayJst).all<{ id: string; name: string; icon: string; event_count: number }>(),
    db.prepare(`
      SELECT
        e.id, e.title, e.category, e.card_variant, e.start_date, e.end_date, e.regular_hours, e.last_day_closing_time,
        e.has_eat_in, e.admission_type, e.source_type, e.summary, e.official_url,
        v.id AS venue_id, v.name AS venue_name, v.venue_type, v.station_direct, v.floor_note,
        v.pref_code, v.muni_code, v.address, v.lat, v.lng,
        (
          SELECT json_group_array(json_object('id', g.id, 'name', g.name, 'icon', g.icon))
          FROM saiji_event_genres eg JOIN saiji_genres g ON eg.genre_id = g.id WHERE eg.event_id = e.id
        ) AS genres_json,
        (
          SELECT json_group_array(json_object(
            'brand_id', b.id, 'brand_name', b.name, 'origin_pref', b.origin_pref,
            'serving_style', ex.serving_style, 'featured_menu', ex.featured_menu,
            'exhibit_start_date', ex.exhibit_start_date, 'exhibit_end_date', ex.exhibit_end_date,
            'source_origin', ex.source_origin
          ))
          FROM saiji_event_exhibitors ex JOIN saiji_brands b ON ex.brand_id = b.id WHERE ex.event_id = e.id
        ) AS exhibitors_json
      FROM saiji_events e
      JOIN saiji_venues v ON e.venue_id = v.id
      WHERE e.status = 'published' AND e.end_date >= ?
    `).bind(todayJst).all<any>(),
  ]);

  const kw = (opts.keyword ?? '').trim().toLowerCase();
  const filtered: Array<SaijiEventItem & { _dist: number }> = [];

  for (const r of eventRows) {
    if (opts.prefCode && r.pref_code !== opts.prefCode.padStart(2, '0')) continue;
    if (opts.muniCode && r.muni_code !== opts.muniCode) continue;

    const isOngoingToday = r.start_date <= todayJst && r.end_date >= todayJst;
    if (opts.ongoingOnly && !isOngoingToday) continue;

    const genres = safeJsonArray<{ id: string; name: string; icon: string }>(r.genres_json);
    if (opts.genreId && opts.genreId !== 'all' && !genres.some((g) => g.id === opts.genreId) && r.category !== opts.genreId) continue;

    const exhibitors = safeJsonArray<ExhibitorSummary>(r.exhibitors_json);
    if (kw) {
      const haystack = [r.title, r.summary, r.venue_name, r.address, ...exhibitors.map((x) => `${x.brand_name} ${x.featured_menu ?? ''}`)]
        .join(' ').toLowerCase();
      if (!haystack.includes(kw)) continue;
    }

    const dist = hasCenter ? calcHaversineKm(opts.lat!, opts.lng!, r.lat, r.lng) : 0;
    if (hasCenter && dist > radiusKm) continue;

    filtered.push({
      id: r.id,
      title: r.title,
      category: r.category,
      card_variant: r.card_variant ?? 'department_fair',
      start_date: r.start_date,
      end_date: r.end_date,
      regular_hours: r.regular_hours,
      last_day_closing_time: r.last_day_closing_time,
      has_eat_in: r.has_eat_in ?? 0,
      admission_type: r.admission_type ?? 'free',
      source_type: r.source_type ?? 'manual',
      summary: r.summary,
      official_url: r.official_url,
      is_ongoing_today: isOngoingToday,
      genres,
      exhibitors,
      venue: {
        id: r.venue_id,
        name: r.venue_name,
        venue_type: r.venue_type ?? 'other',
        station_direct: r.station_direct ?? 0,
        floor_note: r.floor_note,
        pref_code: r.pref_code,
        muni_code: r.muni_code,
        address: r.address,
        lat: r.lat,
        lng: r.lng,
      },
      distance_km: hasCenter ? Number(dist.toFixed(2)) : undefined,
      nearest_rail: [],
      nearest_bus: [],
      _dist: dist,
    });
  }

  filtered.sort((a, b) =>
    hasCenter
      ? a._dist - b._dist || Number(b.is_ongoing_today) - Number(a.is_ongoing_today)
      : Number(b.is_ongoing_today) - Number(a.is_ongoing_today) || a.start_date.localeCompare(b.start_date)
  );

  const sliced = filtered.slice(0, limit);
  const venueStopsCache = new Map<string, { nearest_rail: NearestStop[]; nearest_bus: NearestStop[] }>();
  for (const ev of sliced) {
    let stops = venueStopsCache.get(ev.venue.id);
    if (!stops) {
      stops = await attachNearestStops(ntf, ev.venue.lat, ev.venue.lng);
      venueStopsCache.set(ev.venue.id, stops);
    }
    ev.nearest_rail = stops.nearest_rail;
    ev.nearest_bus = stops.nearest_bus;
  }

  const venueMap = new Map<string, DiscoveryResponse['venues'][number]>();
  for (const ev of sliced) {
    let vEntry = venueMap.get(ev.venue.id);
    if (!vEntry) {
      vEntry = {
        ...ev.venue,
        distance_km: ev.distance_km,
        active_event_count: 0,
        upcoming_events: [],
        nearest_rail: ev.nearest_rail,
        nearest_bus: ev.nearest_bus,
      };
      venueMap.set(ev.venue.id, vEntry);
    }
    vEntry.active_event_count++;
    vEntry.upcoming_events.push({ id: ev.id, title: ev.title, start_date: ev.start_date, end_date: ev.end_date, category: ev.category });
  }

  const brandIds = Array.from(new Set(sliced.flatMap((ev) => ev.exhibitors.map((x) => x.brand_id))));
  const brandMetaMap = new Map<string, { origin_pref: string | null; primary_genre_id: string | null; summary: string | null; official_url: string | null }>();
  if (brandIds.length) {
    const { results: bRows } = await db.prepare(
      `SELECT id, origin_pref, primary_genre_id, summary, official_url FROM saiji_brands WHERE id IN (${brandIds.map(() => '?').join(',')})`
    ).bind(...brandIds).all<any>();
    for (const b of bRows) brandMetaMap.set(b.id, b);
  }

  const brandMap = new Map<string, DiscoveryResponse['brands'][number]>();
  for (const ev of sliced) {
    for (const ex of ev.exhibitors) {
      let bEntry = brandMap.get(ex.brand_id);
      if (!bEntry) {
        const meta = brandMetaMap.get(ex.brand_id);
        bEntry = {
          id: ex.brand_id,
          name: ex.brand_name,
          origin_pref: ex.origin_pref ?? meta?.origin_pref ?? null,
          primary_genre_id: meta?.primary_genre_id ?? null,
          summary: meta?.summary ?? null,
          official_url: meta?.official_url ?? null,
          appearances: [],
        };
        brandMap.set(ex.brand_id, bEntry);
      }
      bEntry.appearances.push({
        event_id: ev.id,
        event_title: ev.title,
        venue_id: ev.venue.id,
        venue_name: ev.venue.name,
        pref_code: ev.venue.pref_code,
        address: ev.venue.address,
        lat: ev.venue.lat,
        lng: ev.venue.lng,
        distance_km: ev.distance_km,
        exhibit_start_date: ex.exhibit_start_date ?? ev.start_date,
        exhibit_end_date: ex.exhibit_end_date ?? ev.end_date,
        serving_style: ex.serving_style,
        featured_menu: ex.featured_menu,
        source_origin: ex.source_origin,
      });
    }
  }

  return {
    center: hasCenter ? { lat: opts.lat!, lng: opts.lng!, radius_km: radiusKm } : undefined,
    today_jst: todayJst,
    genres: genreRows,
    events: sliced.map(({ _dist, ...rest }) => rest),
    venues: Array.from(venueMap.values()),
    brands: Array.from(brandMap.values()),
  };
}
