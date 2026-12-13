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

export interface EventWithVenueRow {
  id: string;
  title: string;
  category: string;
  venue_id: string;
  start_date: string;
  end_date: string;
  summary: string | null;
  official_url: string | null;
  status: string;
  venue_name: string;
  pref_code: string;
  muni_code: string;
  address: string;
  lat: number;
  lng: number;
  capacity: number | null;
}

export async function listEvents(
  db: D1Database,
  filters: {
    pref?: string;
    category?: string;
    q?: string;
    date?: string;
    limit?: number;
  }
): Promise<EventWithVenueRow[]> {
  const conditions: string[] = ["e.status = 'published'"];
  const params: unknown[] = [];

  if (filters.pref && /^[0-9]{2}$/.test(filters.pref)) {
    conditions.push('v.pref_code = ?');
    params.push(filters.pref);
  }

  if (filters.category && filters.category !== 'all') {
    conditions.push('e.category = ?');
    params.push(filters.category);
  }

  if (filters.date && /^\d{4}-\d{2}-\d{2}$/.test(filters.date)) {
    conditions.push('e.start_date <= ? AND e.end_date >= ?');
    params.push(filters.date, filters.date);
  }

  if (filters.q && filters.q.trim().length > 0) {
    const like = `%${filters.q.trim()}%`;
    conditions.push('(e.title LIKE ? OR e.summary LIKE ? OR v.name LIKE ? OR v.address LIKE ?)');
    params.push(like, like, like, like);
  }

  const limit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
  params.push(limit);

  const sql = `
    SELECT
      e.id, e.title, e.category, e.venue_id, e.start_date, e.end_date,
      e.summary, e.official_url, e.status,
      v.name AS venue_name, v.pref_code, v.muni_code, v.address, v.lat, v.lng, v.capacity
    FROM saiji_events e
    INNER JOIN saiji_venues v ON e.venue_id = v.id
    WHERE ${conditions.join(' AND ')}
    ORDER BY e.start_date ASC, e.id ASC
    LIMIT ?
  `;

  const res = await db.prepare(sql).bind(...params).all<EventWithVenueRow>();
  return res.results ?? [];
}

export async function getEventWithAccess(
  env: SaijiBindings,
  eventId: string,
  radiusKm = 2.0,
  limit = 10
) {
  const sql = `
    SELECT
      e.id, e.title, e.category, e.venue_id, e.start_date, e.end_date,
      e.summary, e.official_url, e.status,
      v.name AS venue_name, v.pref_code, v.muni_code, v.address, v.lat, v.lng, v.capacity
    FROM saiji_events e
    INNER JOIN saiji_venues v ON e.venue_id = v.id
    WHERE e.id = ?
    LIMIT 1
  `;

  const event = await env.DB.prepare(sql).bind(eventId).first<EventWithVenueRow>();
  if (!event) return null;

  let nearestStops: NearestStopResult[] = [];
  try {
    nearestStops = await env.NTF.findNearestStops(event.lat, event.lng, radiusKm, limit);
  } catch (err) {
    console.error('Failed to fetch nearest stops from NTF:', err);
  }

  return {
    event,
    nearest_stops: nearestStops,
  };
}

export async function createEventWithVenue(
  db: D1Database,
  payload: {
    title: string;
    category?: string;
    start_date: string;
    end_date?: string;
    summary?: string;
    official_url?: string;
    venue_id?: string;
    new_venue?: {
      name: string;
      pref_code: string;
      muni_code: string;
      address: string;
      lat: number;
      lng: number;
      capacity?: number;
    };
  }
) {
  let venueId = payload.venue_id;

  if (!venueId && payload.new_venue) {
    const nv = payload.new_venue;
    venueId = `venue_${crypto.randomUUID().slice(0, 8)}`;
    await db
      .prepare(
        `INSERT INTO saiji_venues (id, name, pref_code, muni_code, address, lat, lng, capacity)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        venueId,
        nv.name.trim(),
        nv.pref_code.padStart(2, '0'),
        nv.muni_code.padStart(5, '0'),
        nv.address.trim(),
        Number(nv.lat),
        Number(nv.lng),
        nv.capacity ?? null
      )
      .run();
  }

  if (!venueId) {
    throw new Error('venue_id または new_venue が必要です');
  }

  const eventId = `evt_${crypto.randomUUID().slice(0, 8)}`;
  await db
    .prepare(
      `INSERT INTO saiji_events (id, title, category, venue_id, start_date, end_date, summary, official_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      eventId,
      payload.title.trim(),
      payload.category || 'other',
      venueId,
      payload.start_date,
      payload.end_date || payload.start_date,
      payload.summary?.trim() || null,
      payload.official_url?.trim() || null
    )
    .run();

  return { id: eventId, venue_id: venueId };
}
