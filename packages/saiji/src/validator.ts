export const VALID_GENRE_IDS = [
  'sweets_bakery',
  'bussanten',
  'beer_garden',
  'sake_wine',
  'ramen_noodles',
  'meat_gourmet',
] as const;

export type GenreId = (typeof VALID_GENRE_IDS)[number];

export const VALID_CARD_VARIANTS = [
  'department_fair',
  'brand_popup',
  'outdoor_fes',
] as const;

export type CardVariant = (typeof VALID_CARD_VARIANTS)[number];

export const VALID_VENUE_TYPES = [
  'department_store',
  'commercial_facility',
  'park_outdoor',
  'station_concourse',
  'other',
] as const;

export type VenueType = (typeof VALID_VENUE_TYPES)[number];

export const VALID_SERVING_STYLES = ['eat_in', 'takeout', 'packaged'] as const;
export type ServingStyle = (typeof VALID_SERVING_STYLES)[number];

export const VALID_ADMISSION_TYPES = ['free', 'ticket_required', 'drink_ticket'] as const;
export type AdmissionType = (typeof VALID_ADMISSION_TYPES)[number];

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface ValidatedVenueInput {
  name: string;
  normalized_name: string;
  pref_code: string;
  muni_code: string;
  address: string;
  lat: number;
  lng: number;
  venue_type: VenueType;
  station_direct: 0 | 1;
  floor_note: string | null;
}

export interface ValidatedExhibitorInput {
  brand_name: string;
  normalized_brand_name: string;
  origin_pref: string | null;
  primary_genre_id: GenreId | null;
  serving_style: ServingStyle;
  featured_menu: string | null;
  exhibit_start_date: string | null;
  exhibit_end_date: string | null;
  source_url: string | null;
}

export interface ValidatedIngestEventRecord {
  external_id: string | null;
  title: string;
  category: GenreId;
  genre_ids: GenreId[];
  card_variant: CardVariant;
  start_date: string;
  end_date: string;
  regular_hours: string | null;
  last_day_closing_time: string | null;
  has_eat_in: 0 | 1;
  admission_type: AdmissionType;
  summary: string | null;
  official_url: string | null;
  venue_id: string | null;
  venue: ValidatedVenueInput | null;
  exhibitors: ValidatedExhibitorInput[];
}

export interface ValidatedBrandPopupRecord {
  external_id: string | null;
  brand_name: string;
  normalized_brand_name: string;
  origin_pref: string | null;
  primary_genre_id: GenreId;
  card_variant: CardVariant;
  brand_summary: string | null;
  brand_official_url: string | null;
  brand_social_url: string | null;
  venue_name: string;
  normalized_venue_name: string;
  pref_code: string;
  muni_code: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  start_date: string;
  end_date: string;
  serving_style: ServingStyle;
  featured_menu: string | null;
  source_url: string | null;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * 日本標準時（JST）の今日の日付を YYYY-MM-DD 形式で返す
 */
export function getTodayJst(): string {
  const jst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 10);
}

/**
 * 店舗名・会場名の表記ゆれ吸収（全角英数→半角、記号・空白除去、法人格除去）
 */
export function normalizeEntityName(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[\s ・･\-‐‑‒–—―/／()（）【】「」『』\[\]]+/g, '')
    .replace(/(株式会社|有限会社|合同会社|合資会社|\(株\)|（株）|\(有\)|（有）)/g, '')
    .toLowerCase();
}

export function isValidIsoDate(val: unknown): val is string {
  if (typeof val !== 'string' || !ISO_DATE_RE.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isValidTimeHHMM(val: unknown): val is string {
  return typeof val === 'string' && HHMM_RE.test(val.trim());
}

/**
 * 日本国内の妥当な緯度経度範囲チェック（与那国島〜択捉島、沖ノ鳥島〜宗谷岬）
 */
export function isValidJapanCoordinate(lat: unknown, lng: unknown): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= 20.0 && lat <= 46.0 && lng >= 122.0 && lng <= 154.0;
}

export function normalizePrefCode(raw: unknown): string | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const digits = String(raw).replace(/[^0-9]/g, '');
  if (!digits) return null;
  const code = digits.padStart(2, '0');
  const num = Number(code);
  if (num < 1 || num > 47) return null;
  return code;
}

export function normalizeMuniCode(raw: unknown): string | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const digits = String(raw).replace(/[^0-9]/g, '');
  if (digits.length < 5) return null;
  const code5 = digits.slice(0, 5);
  const pref = normalizePrefCode(code5.slice(0, 2));
  if (!pref) return null;
  return code5;
}

export function sanitizeOptionalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const trimmed = raw.trim();
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function normalizeGenreId(raw: unknown, fallback: GenreId = 'bussanten'): GenreId {
  if (typeof raw === 'string' && (VALID_GENRE_IDS as readonly string[]).includes(raw)) {
    return raw as GenreId;
  }
  return fallback;
}

export function normalizeCardVariant(raw: unknown, fallback: CardVariant = 'department_fair'): CardVariant {
  if (typeof raw === 'string' && (VALID_CARD_VARIANTS as readonly string[]).includes(raw)) {
    return raw as CardVariant;
  }
  return fallback;
}

export function normalizeServingStyle(raw: unknown): ServingStyle {
  if (typeof raw === 'string' && (VALID_SERVING_STYLES as readonly string[]).includes(raw)) {
    return raw as ServingStyle;
  }
  return 'takeout';
}

export function validateVenueInput(
  raw: unknown
): { ok: true; data: ValidatedVenueInput } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  if (!raw || typeof raw !== 'object') {
    return { ok: false, issues: [{ field: 'venue', message: '会場オブジェクトが不正です' }] };
  }
  const obj = raw as Record<string, unknown>;

  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (name.length < 2 || name.length > 120) {
    issues.push({ field: 'venue.name', message: '会場名は2〜120文字で指定してください' });
  }

  const prefCode = normalizePrefCode(obj.pref_code);
  if (!prefCode) {
    issues.push({ field: 'venue.pref_code', message: '都道府県コード（01〜47）が不正です' });
  }

  const muniCode = normalizeMuniCode(obj.muni_code);
  if (!muniCode) {
    issues.push({ field: 'venue.muni_code', message: '市区町村JISコード（5桁）が不正です' });
  } else if (prefCode && !muniCode.startsWith(prefCode)) {
    issues.push({
      field: 'venue.muni_code',
      message: `都道府県コード(${prefCode})と市区町村コード(${muniCode})の先頭2桁が一致しません`,
    });
  }

  const address = typeof obj.address === 'string' ? obj.address.trim() : '';
  if (address.length < 4 || address.length > 200) {
    issues.push({ field: 'venue.address', message: '住所は4〜200文字で指定してください' });
  }

  const lat = Number(obj.lat);
  const lng = Number(obj.lng);
  if (!isValidJapanCoordinate(lat, lng)) {
    issues.push({
      field: 'venue.lat_lng',
      message: `日本国内の有効な緯度経度範囲外です (lat=${obj.lat}, lng=${obj.lng})`,
    });
  }

  const venueType: VenueType =
    typeof obj.venue_type === 'string' && (VALID_VENUE_TYPES as readonly string[]).includes(obj.venue_type)
      ? (obj.venue_type as VenueType)
      : 'other';

  const stationDirect: 0 | 1 = obj.station_direct === true || obj.station_direct === 1 ? 1 : 0;
  const floorNote =
    typeof obj.floor_note === 'string' && obj.floor_note.trim() ? obj.floor_note.trim().slice(0, 120) : null;

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    data: {
      name,
      normalized_name: normalizeEntityName(name),
      pref_code: prefCode!,
      muni_code: muniCode!,
      address,
      lat,
      lng,
      venue_type: venueType,
      station_direct: stationDirect,
      floor_note: floorNote,
    },
  };
}

/**
 * 軸A（会場発イベントレコード）の厳格バリデーション
 */
export function validateVenueEventRecord(
  raw: unknown
): { ok: true; data: ValidatedIngestEventRecord } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  if (!raw || typeof raw !== 'object') {
    return { ok: false, issues: [{ field: 'record', message: 'レコード形式がオブジェクトではありません' }] };
  }
  const obj = raw as Record<string, unknown>;

  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (title.length < 2 || title.length > 160) {
    issues.push({ field: 'title', message: '催事タイトルは2〜160文字で必須です' });
  }

  if (!isValidIsoDate(obj.start_date)) {
    issues.push({ field: 'start_date', message: 'start_date は YYYY-MM-DD 形式の有効な日付が必要です' });
  }
  const rawEnd = obj.end_date ?? obj.start_date;
  if (!isValidIsoDate(rawEnd)) {
    issues.push({ field: 'end_date', message: 'end_date は YYYY-MM-DD 形式の有効な日付が必要です' });
  }
  if (isValidIsoDate(obj.start_date) && isValidIsoDate(rawEnd) && rawEnd < obj.start_date) {
    issues.push({
      field: 'date_range',
      message: `終了日(${rawEnd})が開始日(${obj.start_date})より前になっています`,
    });
  }

  let lastDayClosingTime: string | null = null;
  if (obj.last_day_closing_time !== undefined && obj.last_day_closing_time !== null && obj.last_day_closing_time !== '') {
    if (!isValidTimeHHMM(obj.last_day_closing_time)) {
      issues.push({
        field: 'last_day_closing_time',
        message: '最終日閉場時刻は HH:MM（例: 17:00）形式で指定してください',
      });
    } else {
      lastDayClosingTime = obj.last_day_closing_time.trim();
    }
  }

  const venueId = typeof obj.venue_id === 'string' && obj.venue_id.trim() ? obj.venue_id.trim() : null;
  let validatedVenue: ValidatedVenueInput | null = null;
  if (!venueId) {
    const vRes = validateVenueInput(obj.venue ?? obj.new_venue);
    if (!vRes.ok) {
      issues.push(...vRes.issues);
    } else {
      validatedVenue = vRes.data;
    }
  }

  const category = normalizeGenreId(obj.category, 'bussanten');
  const rawGenres = Array.isArray(obj.genre_ids) ? obj.genre_ids : [category];
  const genreIds = Array.from(
    new Set(
      rawGenres
        .filter((g): g is string => typeof g === 'string' && (VALID_GENRE_IDS as readonly string[]).includes(g))
        .concat(category)
    )
  ) as GenreId[];

  const defaultVariant: CardVariant =
    validatedVenue?.venue_type === 'park_outdoor' ? 'outdoor_fes' : 'department_fair';
  const cardVariant = normalizeCardVariant(obj.card_variant, defaultVariant);

  const admissionType: AdmissionType =
    typeof obj.admission_type === 'string' &&
    (VALID_ADMISSION_TYPES as readonly string[]).includes(obj.admission_type)
      ? (obj.admission_type as AdmissionType)
      : 'free';

  const exhibitors: ValidatedExhibitorInput[] = [];
  if (Array.isArray(obj.exhibitors)) {
    obj.exhibitors.forEach((item, idx) => {
      if (!item || typeof item !== 'object') {
        issues.push({ field: `exhibitors[${idx}]`, message: '出店者データがオブジェクトではありません' });
        return;
      }
      const ex = item as Record<string, unknown>;
      const brandName = typeof ex.brand_name === 'string' ? ex.brand_name.trim() : '';
      if (brandName.length < 1 || brandName.length > 100) {
        issues.push({ field: `exhibitors[${idx}].brand_name`, message: '出店ブランド名が不正です' });
        return;
      }

      const exStart = ex.exhibit_start_date ? String(ex.exhibit_start_date) : null;
      const exEnd = ex.exhibit_end_date ? String(ex.exhibit_end_date) : null;
      if (exStart && !isValidIsoDate(exStart)) {
        issues.push({ field: `exhibitors[${idx}].exhibit_start_date`, message: '出店開始日が不正です' });
        return;
      }
      if (exEnd && !isValidIsoDate(exEnd)) {
        issues.push({ field: `exhibitors[${idx}].exhibit_end_date`, message: '出店終了日が不正です' });
        return;
      }
      if (exStart && exEnd && exEnd < exStart) {
        issues.push({ field: `exhibitors[${idx}].date_range`, message: '出店終了日が開始日より前です' });
        return;
      }
      // 親催事期間外への逸脱チェック
      if (isValidIsoDate(obj.start_date) && isValidIsoDate(rawEnd)) {
        if ((exStart && exStart < obj.start_date) || (exEnd && exEnd > rawEnd)) {
          issues.push({
            field: `exhibitors[${idx}].period`,
            message: `個別出店期間(${exStart}〜${exEnd})が催事会期(${obj.start_date}〜${rawEnd})の範囲外です`,
          });
          return;
        }
      }

      exhibitors.push({
        brand_name: brandName,
        normalized_brand_name: normalizeEntityName(brandName),
        origin_pref: normalizePrefCode(ex.origin_pref),
        primary_genre_id: ex.primary_genre_id ? normalizeGenreId(ex.primary_genre_id, category) : category,
        serving_style: normalizeServingStyle(ex.serving_style),
        featured_menu:
          typeof ex.featured_menu === 'string' && ex.featured_menu.trim()
            ? ex.featured_menu.trim().slice(0, 200)
            : null,
        exhibit_start_date: exStart,
        exhibit_end_date: exEnd,
        source_url: sanitizeOptionalUrl(ex.source_url),
      });
    });
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  const hasEatIn: 0 | 1 =
    obj.has_eat_in === true ||
    obj.has_eat_in === 1 ||
    exhibitors.some((e) => e.serving_style === 'eat_in')
      ? 1
      : 0;

  return {
    ok: true,
    data: {
      external_id:
        typeof obj.external_id === 'string' && obj.external_id.trim() ? obj.external_id.trim().slice(0, 120) : null,
      title,
      category,
      genre_ids: genreIds,
      card_variant: cardVariant,
      start_date: obj.start_date as string,
      end_date: rawEnd as string,
      regular_hours:
        typeof obj.regular_hours === 'string' && obj.regular_hours.trim()
          ? obj.regular_hours.trim().slice(0, 80)
          : null,
      last_day_closing_time: lastDayClosingTime,
      has_eat_in: hasEatIn,
      admission_type: admissionType,
      summary:
        typeof obj.summary === 'string' && obj.summary.trim() ? obj.summary.trim().slice(0, 600) : null,
      official_url: sanitizeOptionalUrl(obj.official_url),
      venue_id: venueId,
      venue: validatedVenue,
      exhibitors,
    },
  };
}

/**
 * 軸B（店舗・ブランド側発の出店告知レコード）の厳格バリデーション
 */
export function validateBrandPopupRecord(
  raw: unknown
): { ok: true; data: ValidatedBrandPopupRecord } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  if (!raw || typeof raw !== 'object') {
    return { ok: false, issues: [{ field: 'record', message: 'レコード形式がオブジェクトではありません' }] };
  }
  const obj = raw as Record<string, unknown>;

  const brandName = typeof obj.brand_name === 'string' ? obj.brand_name.trim() : '';
  if (brandName.length < 1 || brandName.length > 100) {
    issues.push({ field: 'brand_name', message: 'ブランド・店舗名は1〜100文字で必須です' });
  }

  const venueName = typeof obj.venue_name === 'string' ? obj.venue_name.trim() : '';
  if (venueName.length < 2 || venueName.length > 120) {
    issues.push({ field: 'venue_name', message: '出店先会場名は2〜120文字で必須です' });
  }

  const prefCode = normalizePrefCode(obj.pref_code);
  if (!prefCode) {
    issues.push({ field: 'pref_code', message: '誤マージ防止のため出店先都道府県コード（01〜47）が必須です' });
  }

  if (!isValidIsoDate(obj.start_date)) {
    issues.push({ field: 'start_date', message: 'start_date は YYYY-MM-DD 形式の有効な日付が必要です' });
  }
  const rawEnd = obj.end_date ?? obj.start_date;
  if (!isValidIsoDate(rawEnd)) {
    issues.push({ field: 'end_date', message: 'end_date は YYYY-MM-DD 形式の有効な日付が必要です' });
  }
  if (isValidIsoDate(obj.start_date) && isValidIsoDate(rawEnd) && rawEnd < obj.start_date) {
    issues.push({
      field: 'date_range',
      message: `出店終了日(${rawEnd})が開始日(${obj.start_date})より前になっています`,
    });
  }

  let lat: number | null = null;
  let lng: number | null = null;
  if (obj.lat !== undefined && obj.lat !== null && obj.lng !== undefined && obj.lng !== null) {
    const nLat = Number(obj.lat);
    const nLng = Number(obj.lng);
    if (!isValidJapanCoordinate(nLat, nLng)) {
      issues.push({ field: 'lat_lng', message: '新規会場登録時の緯度経度が日本国内の有効範囲外です' });
    } else {
      lat = nLat;
      lng = nLng;
    }
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    data: {
      external_id:
        typeof obj.external_id === 'string' && obj.external_id.trim() ? obj.external_id.trim().slice(0, 120) : null,
      brand_name: brandName,
      normalized_brand_name: normalizeEntityName(brandName),
      origin_pref: normalizePrefCode(obj.origin_pref),
      primary_genre_id: normalizeGenreId(obj.primary_genre_id, 'sweets_bakery'),
      card_variant: normalizeCardVariant(obj.card_variant, 'brand_popup'),
      brand_summary:
        typeof obj.brand_summary === 'string' && obj.brand_summary.trim()
          ? obj.brand_summary.trim().slice(0, 400)
          : null,
      brand_official_url: sanitizeOptionalUrl(obj.brand_official_url),
      brand_social_url: sanitizeOptionalUrl(obj.brand_social_url),
      venue_name: venueName,
      normalized_venue_name: normalizeEntityName(venueName),
      pref_code: prefCode!,
      muni_code: normalizeMuniCode(obj.muni_code),
      address: typeof obj.address === 'string' && obj.address.trim() ? obj.address.trim().slice(0, 200) : null,
      lat,
      lng,
      start_date: obj.start_date as string,
      end_date: rawEnd as string,
      serving_style: normalizeServingStyle(obj.serving_style),
      featured_menu:
        typeof obj.featured_menu === 'string' && obj.featured_menu.trim()
          ? obj.featured_menu.trim().slice(0, 200)
          : null,
      source_url: sanitizeOptionalUrl(obj.source_url),
    },
  };
}

/**
 * 文字列クエリパラメータの安全化（制御文字除去・最大長制限）
 */
export function sanitizeSearchText(raw: unknown, maxLen = 80): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, maxLen);
}