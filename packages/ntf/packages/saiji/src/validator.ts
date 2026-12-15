export interface RawSaijiCandidate {
  external_id?: string;
  title?: string;
  category?: string;
  venue_name?: string;
  venue_id?: string;
  pref_code?: string;
  muni_code?: string;
  address?: string;
  lat?: number;
  lng?: number;
  start_date?: string;
  end_date?: string;
  regular_hours?: string;
  last_day_closing_time?: string;
  has_eat_in?: boolean | number;
  admission_type?: 'free' | 'ticket_required' | 'drink_ticket';
  summary?: string;
  official_url?: string;
  genres?: string[];
  exhibitors?: Array<{
    brand_name: string;
    brand_id?: string;
    origin_pref?: string;
    serving_style?: 'eat_in' | 'takeout' | 'packaged';
    featured_menu?: string;
    exhibit_start_date?: string;
    exhibit_end_date?: string;
    source_url?: string;
  }>;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: Required<Pick<RawSaijiCandidate, 'title' | 'category' | 'start_date' | 'end_date'>> & RawSaijiCandidate;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_CATEGORIES = new Set(['sweets_bakery', 'bussanten', 'beer_garden', 'sake_wine', 'ramen_noodles', 'meat_gourmet']);
const ALLOWED_SERVING = new Set(['eat_in', 'takeout', 'packaged']);

export function normalizeDate(raw: unknown): string | undefined {
  if (!raw) return undefined;
  const s = String(raw).trim().replace(/[/.年]/g, '-').replace(/月/g, '-').replace(/日/g, '');
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : undefined;
}

const isSafeUrl = (u?: string): boolean => !u || /^https?:\/\//i.test(u.trim());

export function validateSaijiCandidate(raw: RawSaijiCandidate, axisType: 'venue_official' | 'brand_official'): ValidationResult {
  const errors: string[] = [];
  const title = (raw.title ?? '').trim();
  const startDate = normalizeDate(raw.start_date) ?? '';
  const endDate = normalizeDate(raw.end_date) ?? '';

  if (title.length < 2 || title.length > 120) errors.push('title must be 2..120 chars');
  if (!ISO_DATE_RE.test(startDate)) errors.push(`invalid start_date: ${raw.start_date}`);
  if (!ISO_DATE_RE.test(endDate)) errors.push(`invalid end_date: ${raw.end_date}`);
  if (ISO_DATE_RE.test(startDate) && ISO_DATE_RE.test(endDate) && startDate > endDate) {
    errors.push(`start_date (${startDate}) > end_date (${endDate})`);
  }
  if (!raw.venue_id && !(raw.venue_name ?? '').trim()) errors.push('venue_id or venue_name is required');
  if (raw.lat !== undefined && (raw.lat < 20 || raw.lat > 46)) errors.push(`lat out of Japan bounds: ${raw.lat}`);
  if (raw.lng !== undefined && (raw.lng < 122 || raw.lng > 154)) errors.push(`lng out of Japan bounds: ${raw.lng}`);
  if (!isSafeUrl(raw.official_url)) errors.push(`unsafe official_url: ${raw.official_url}`);

  const exhibitors = (raw.exhibitors ?? []).filter((ex) => (ex.brand_name ?? '').trim().length > 0);
  if (axisType === 'brand_official' && !exhibitors.length) errors.push('brand_official feed requires at least 1 exhibitor');

  for (const ex of exhibitors) {
    if (ex.serving_style && !ALLOWED_SERVING.has(ex.serving_style)) errors.push(`invalid serving_style: ${ex.serving_style}`);
    if (!isSafeUrl(ex.source_url)) errors.push(`unsafe exhibitor source_url: ${ex.source_url}`);
  }

  const category = raw.category && ALLOWED_CATEGORIES.has(raw.category) ? raw.category : 'bussanten';
  if (errors.length) return { valid: false, errors };

  return {
    valid: true,
    errors: [],
    sanitized: {
      ...raw,
      title,
      category,
      start_date: startDate,
      end_date: endDate,
      venue_name: raw.venue_name?.trim(),
      address: raw.address?.trim(),
      summary: raw.summary?.trim()?.slice(0, 600),
      official_url: raw.official_url?.trim(),
      has_eat_in: raw.has_eat_in ? 1 : 0,
      admission_type: raw.admission_type ?? 'free',
      genres: (raw.genres ?? []).filter((g) => ALLOWED_CATEGORIES.has(g)),
      exhibitors: exhibitors.map((ex) => ({
        ...ex,
        brand_name: ex.brand_name.trim(),
        serving_style: ex.serving_style ?? 'takeout',
        featured_menu: ex.featured_menu?.trim()?.slice(0, 200),
        exhibit_start_date: normalizeDate(ex.exhibit_start_date) ?? startDate,
        exhibit_end_date: normalizeDate(ex.exhibit_end_date) ?? endDate,
        source_url: ex.source_url?.trim(),
      })),
    },
  };
}
