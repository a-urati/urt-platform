import { getBundledLines, hasStation } from './graph.ts';

export const CURRENT_APP_PHASE = 'phase4_public_init';
export const DEV_INTERNAL_APP_PHASE = 'dev_internal';
export const MAX_TELEMETRY_BODY_BYTES = 32 * 1024;
export const MAX_EVENTS_PER_BATCH = 20;
export const MAX_STATION_HITS_PER_BATCH = 20;
export const MAX_EXPORT_LIMIT = 5000;

export type DayType = 'weekday' | 'weekend' | 'holiday';
export type TimeBucket =
  | 'late_night'
  | 'early_morning'
  | 'morning_rush'
  | 'daytime'
  | 'evening_rush'
  | 'night';
export type MonthPeriod = 'early' | 'mid' | 'late';
export type MonthlyRidesBand = 'none' | '1_3' | '4_6' | '7_9_reach' | '10_plus';
export type DeviceClass = 'mobile' | 'tablet' | 'desktop' | 'unknown';

export interface JstCoarseTime {
  event_date_jst: string;
  day_type: DayType;
  time_bucket: TimeBucket;
  month_period: MonthPeriod;
  days_left_in_month: number;
}

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SESSION_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const UTM_SAFE_RE = /^[a-zA-Z0-9._-]{1,64}$/;
const DOMAIN_SAFE_RE = /^[a-z0-9.-]{1,128}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const APP_PHASE_RE = /^[a-z0-9][a-z0-9_-]{1,39}$/;

const SELF_REFERRER_HOSTS = new Set(['app.urt-lab.net', 'localhost', '127.0.0.1']);

const MONTHLY_RIDES_BANDS = new Set<MonthlyRidesBand>([
  'none',
  '1_3',
  '4_6',
  '7_9_reach',
  '10_plus',
]);

const FORBIDDEN_PROP_KEYS = new Set([
  'station_id',
  'from_station_id',
  'to_station_id',
  'via_station_id',
  'goal_station_id',
  'station_name',
  'from_name',
  'to_name',
  'via_name',
  'goal_name',
  'from',
  'to',
  'via',
  'goal',
  'origin',
  'dest',
  'destination',
  'lat',
  'lng',
  'latitude',
  'longitude',
  'coords',
  'gps',
  'note',
  'memo',
  'text',
  'query',
  'q',
  'input',
  'url',
  'href',
  'path',
  'email',
  'phone',
  'ip',
  'ua',
  'user_agent',
  'token',
  'admin_token',
  'anon_uid',
]);

const FORBIDDEN_STRING_VALUE_RE = /^(?:st_|jre_|odpt\.)|https?:\/\/|@/i;

type PropValidator =
  | { type: 'boolean' }
  | { type: 'int'; min: number; max: number }
  | { type: 'enum'; values: readonly string[] }
  | { type: 'utm' };

const FARE_BANDS = ['u200', '200_399', '400_599', '600_999', '1000_plus'] as const;
const FARE_BANDS_OPTIONAL = [...FARE_BANDS, 'none'] as const;
const TABS = ['reachable', 'split', 'repeat'] as const;
const CORRIDOR_MODES = ['forward', 'detour', 'all'] as const;
const CORRIDOR_MODES_OPTIONAL = [...CORRIDOR_MODES, 'none'] as const;
const RIDES_BANDS_LIST = ['none', '1_3', '4_6', '7_9_reach', '10_plus'] as const;
const SPLIT_DIFF_BANDS = [
  'save_300_plus',
  'save_100_299',
  'save_1_99',
  'even',
  'extra_1_199',
  'extra_200_plus',
  'none',
] as const;
const STATION_TRIGGER_ROLES = [
  'origin',
  'dest',
  'via',
  'reachable',
  'split_candidate',
  'routemap',
  'journey',
  'other',
] as const;
const NEAREST_REASONS = [
  'ok',
  'unsupported',
  'denied',
  'timeout',
  'unavailable',
  'no_station',
  'api_error',
] as const;

const EVENT_PROP_SCHEMAS: Record<string, Record<string, PropValidator>> = {
  session_start: {
    is_returning: { type: 'boolean' },
    entry_tab: { type: 'enum', values: TABS },
    has_utm: { type: 'boolean' },
    has_saved_plans: { type: 'boolean' },
    entry_utm_source: { type: 'utm' },
    entry_utm_campaign: { type: 'utm' },
    entry_utm_content: { type: 'utm' },
  },
  tab_switch: {
    from_tab: { type: 'enum', values: TABS },
    to_tab: { type: 'enum', values: TABS },
  },
  reachable_search: {
    fare_yen: { type: 'int', min: 100, max: 20000 },
    fare_band: { type: 'enum', values: FARE_BANDS },
    result_count: { type: 'int', min: 0, max: 2000 },
    corridor_mode: { type: 'enum', values: CORRIDOR_MODES_OPTIONAL },
    has_goal: { type: 'boolean' },
    is_research: { type: 'boolean' },
    suica_only: { type: 'boolean' },
  },
  reachable_refine: {
    changed_filter: { type: 'enum', values: ['fare', 'line_only', 'corridor_mode', 'suica_only', 'sort'] },
    fare_yen: { type: 'int', min: 0, max: 20000 },
    result_count: { type: 'int', min: 0, max: 2000 },
  },
  split_search: {
    target_fare_yen: { type: 'int', min: 0, max: 20000 },
    target_fare_count: { type: 'int', min: 0, max: 10 },
    fare_band: { type: 'enum', values: FARE_BANDS_OPTIONAL },
    max_stops: { type: 'int', min: 1, max: 5 },
    must_stop_count: { type: 'int', min: 0, max: 5 },
    strict_exact: { type: 'boolean' },
    candidate_count: { type: 'int', min: 0, max: 100 },
    has_same_fare_combo: { type: 'boolean' },
    is_research: { type: 'boolean' },
    min_diff_band: { type: 'enum', values: SPLIT_DIFF_BANDS },
  },
  split_relax: {
    relax_action: { type: 'enum', values: ['disable_strict', 'raise_extra', 'clear_vias', 'increase_stops', 'add_target_fare', 'rerun'] },
  },
  sort_change: {
    scope: { type: 'enum', values: TABS },
    sort_key: {
      type: 'enum',
      values: [
        'avg_overhead',
        'benefit',
        'combo',
        'current_overhead',
        'default',
        'detour',
        'distance',
        'distance_asc',
        'distance_desc',
        'efficiency',
        'extra',
        'extra_asc',
        'fare',
        'fare_asc',
        'fare_desc',
        'hop',
        'kana',
        'km_asc',
        'km_desc',
        'line',
        'line_order',
        'name',
        'saving',
        'score',
        'score_desc',
        'stops',
        'stops_asc',
        'target_hits',
        'total_fare',
        'verified_first',
      ],
    },
  },
  corridor_mode_change: {
    from_mode: { type: 'enum', values: CORRIDOR_MODES },
    to_mode: { type: 'enum', values: CORRIDOR_MODES },
    trigger: { type: 'enum', values: ['toolbar', 'rescue', 'strip'] },
  },
  same_fare_station_switch: {
    fare_yen: { type: 'int', min: 100, max: 20000 },
    fare_band: { type: 'enum', values: FARE_BANDS },
    detour_km_band: { type: 'enum', values: ['0', 'lt2', '2_5', '5_10', '10_plus', 'unknown'] },
    trigger: { type: 'enum', values: ['reachable_item', 'station_sheet', 'journey_hop', 'split_candidate'] },
  },
  line_advisor_open: {
    opened: { type: 'boolean' },
  },
  line_advisor_action: {
    action: { type: 'enum', values: ['select_line', 'refresh', 'pick_fare', 'apply_split'] },
    fare_yen: { type: 'int', min: 0, max: 20000 },
    is_strict: { type: 'boolean' },
  },
  station_sheet_open: {
    trigger_role: { type: 'enum', values: STATION_TRIGGER_ROLES },
    has_amenity_badges: { type: 'boolean' },
  },
  station_sheet_action: {
    action: { type: 'enum', values: ['toggle_must', 'journey_hop', 'set_origin', 'go_split_tab', 'toggle_amenity'] },
  },
  station_ext_link_click: {
    ext_key: { type: 'enum', values: ['jr_official', 'maps_food', 'maps_soba'] },
    trigger_role: { type: 'enum', values: STATION_TRIGGER_ROLES },
  },
  journey_hop_add: {
    leg_count: { type: 'int', min: 1, max: 30 },
    target_fare_yen: { type: 'int', min: 0, max: 20000 },
    has_goal: { type: 'boolean' },
    corridor_mode: { type: 'enum', values: CORRIDOR_MODES },
  },
  journey_compare_split: {
    leg_count: { type: 'int', min: 0, max: 30 },
    carry_via_count: { type: 'int', min: 0, max: 10 },
    with_via: { type: 'boolean' },
  },
  journey_plan_save: {
    leg_count: { type: 'int', min: 1, max: 30 },
    saved_total: { type: 'int', min: 1, max: 50 },
  },
  nearest_station_used: {
    target: { type: 'enum', values: ['reachable', 'split', 'routemap'] },
    success: { type: 'boolean' },
    reason: { type: 'enum', values: NEAREST_REASONS },
  },
  repeat_pair_search: {
    fare_yen: { type: 'int', min: 100, max: 20000 },
    fare_band: { type: 'enum', values: FARE_BANDS },
    candidate_count: { type: 'int', min: 0, max: 200 },
    is_research: { type: 'boolean' },
  },
  ride_log_add: {
    fare_yen: { type: 'int', min: 100, max: 20000 },
    fare_band: { type: 'enum', values: FARE_BANDS },
    new_monthly_count_band: { type: 'enum', values: RIDES_BANDS_LIST },
    source: { type: 'enum', values: ['manual', 'split_result', 'journey_plan', 'repeat_pair'] },
  },
  ride_log_reach_milestone: {
    fare_yen: { type: 'int', min: 100, max: 20000 },
    fare_band: { type: 'enum', values: FARE_BANDS },
    crossed_threshold: { type: 'enum', values: ['4', '7', '10'] },
  },
};

export const ALLOWED_STATION_METRICS = new Set([
  'origin_pick',
  'dest_pick',
  'goal_pick',
  'via_pick',
  'station_sheet_open',
  'ext_link_jr_official',
  'ext_link_maps_food',
  'ext_link_maps_soba',
  'line_advisor_select',
  'repeat_pair_pick',
]);

let cachedValidLineNames: Set<string> | null = null;
function getValidLineNames(): Set<string> {
  if (!cachedValidLineNames) {
    cachedValidLineNames = new Set(getBundledLines().map((l) => l.line_name));
  }
  return cachedValidLineNames;
}

const holidayCache = new Map<number, Set<string>>();

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatYmd(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function nthWeekdayOfMonth(year: number, month: number, weekday: number, nth: number): number {
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const offset = (weekday - firstDow + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
}

function getJapaneseHolidaySet(year: number): Set<string> {
  const hit = holidayCache.get(year);
  if (hit) return hit;

  const base = new Set<string>();
  const addBase = (m: number, d: number) => base.add(formatYmd(year, m, d));

  addBase(1, 1);
  addBase(2, 11);
  addBase(2, 23);
  addBase(4, 29);
  addBase(5, 3);
  addBase(5, 4);
  addBase(5, 5);
  addBase(8, 11);
  addBase(11, 3);
  addBase(11, 23);

  addBase(1, nthWeekdayOfMonth(year, 1, 1, 2));
  addBase(7, nthWeekdayOfMonth(year, 7, 1, 3));
  addBase(9, nthWeekdayOfMonth(year, 9, 1, 3));
  addBase(10, nthWeekdayOfMonth(year, 10, 1, 2));

  if (year >= 1980 && year <= 2099) {
    const vernal = Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
    const autumnal = Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
    addBase(3, vernal);
    addBase(9, autumnal);
  }

  const all = new Set<string>(base);

  for (const ymd of base) {
    const parts = ymd.split('-');
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCDay() === 0) {
      let cur = new Date(dt.getTime() + 86400000);
      while (true) {
        const curYmd = formatYmd(cur.getUTCFullYear(), cur.getUTCMonth() + 1, cur.getUTCDate());
        if (!base.has(curYmd)) {
          all.add(curYmd);
          break;
        }
        cur = new Date(cur.getTime() + 86400000);
      }
    }
  }

  for (const ymd of base) {
    const parts = ymd.split('-');
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    const t0 = Date.UTC(y, m - 1, d);
    const dPlus2 = new Date(t0 + 2 * 86400000);
    const ymdPlus2 = formatYmd(dPlus2.getUTCFullYear(), dPlus2.getUTCMonth() + 1, dPlus2.getUTCDate());
    if (base.has(ymdPlus2)) {
      const dPlus1 = new Date(t0 + 86400000);
      const ymdPlus1 = formatYmd(dPlus1.getUTCFullYear(), dPlus1.getUTCMonth() + 1, dPlus1.getUTCDate());
      if (dPlus1.getUTCDay() !== 0 && !all.has(ymdPlus1)) {
        all.add(ymdPlus1);
      }
    }
  }

  holidayCache.set(year, all);
  return all;
}

export function isJapaneseNationalHoliday(year: number, month: number, day: number): boolean {
  return getJapaneseHolidaySet(year).has(formatYmd(year, month, day));
}

export function computeJstCoarseTime(nowMs: number = Date.now()): JstCoarseTime {
  const jst = new Date(nowMs + 9 * 3600 * 1000);
  const year = jst.getUTCFullYear();
  const month = jst.getUTCMonth() + 1;
  const day = jst.getUTCDate();
  const dow = jst.getUTCDay();
  const hour = jst.getUTCHours();

  const event_date_jst = formatYmd(year, month, day);
  let day_type: DayType;
  if (isJapaneseNationalHoliday(year, month, day)) {
    day_type = 'holiday';
  } else if (dow === 0 || dow === 6) {
    day_type = 'weekend';
  } else {
    day_type = 'weekday';
  }

  let time_bucket: TimeBucket;
  if (hour <= 4) time_bucket = 'late_night';
  else if (hour <= 6) time_bucket = 'early_morning';
  else if (hour <= 9) time_bucket = 'morning_rush';
  else if (hour <= 15) time_bucket = 'daytime';
  else if (hour <= 19) time_bucket = 'evening_rush';
  else time_bucket = 'night';

  const month_period: MonthPeriod = day <= 10 ? 'early' : day <= 20 ? 'mid' : 'late';
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const days_left_in_month = Math.max(0, daysInMonth - day);

  return {
    event_date_jst,
    day_type,
    time_bucket,
    month_period,
    days_left_in_month,
  };
}

const BOT_UA_RE =
  /bot|crawl|spider|slurp|mediapartners|bingpreview|facebookexternalhit|twitterbot|line-poker|slackbot|discordbot|whatsapp|applebot|bytespider|gptbot|claudebot|headlesschrome|lighthouse|pagespeed|curl\/|wget\/|python-requests|go-http-client|uptime|pingdom|datadog/i;

export function isLikelyBotUserAgent(ua: string | undefined | null): boolean {
  if (!ua) return false;
  return BOT_UA_RE.test(ua);
}

export function classifyDeviceClass(ua: string | undefined | null): DeviceClass {
  if (!ua) return 'unknown';
  const s = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(s) || (/android/.test(s) && !/mobile/.test(s))) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|windows phone|android.*mobile/.test(s)) {
    return 'mobile';
  }
  if (/mozilla\/|windows|macintosh|linux|x11|cros/.test(s)) {
    return 'desktop';
  }
  return 'unknown';
}

function sanitizeUtm(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !UTM_SAFE_RE.test(trimmed)) return null;
  if (FORBIDDEN_STRING_VALUE_RE.test(trimmed)) return null;
  return trimmed.toLowerCase();
}

function sanitizeReferrerDomain(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let host = raw.trim().toLowerCase();
  if (!host) return null;
  if (host.includes('://')) {
    try {
      host = new URL(host).hostname.toLowerCase();
    } catch {
      return null;
    }
  }
  host = host.replace(/:\d+$/, '');
  if (!DOMAIN_SAFE_RE.test(host) || !host.includes('.')) return null;
  if (SELF_REFERRER_HOSTS.has(host)) return null;
  return host;
}

export function sanitizeEventProps(
  eventName: string,
  rawProps: unknown
): Record<string, string | number | boolean> | null {
  if (!Object.prototype.hasOwnProperty.call(EVENT_PROP_SCHEMAS, eventName)) {
    return null;
  }
  const schema = EVENT_PROP_SCHEMAS[eventName];
  if (!schema) return null;
  const out: Record<string, string | number | boolean> = {};
  if (!rawProps || typeof rawProps !== 'object' || Array.isArray(rawProps)) {
    return out;
  }

  for (const [rawKey, rawVal] of Object.entries(rawProps as Record<string, unknown>)) {
    const keyLower = rawKey.toLowerCase();
    if (FORBIDDEN_PROP_KEYS.has(keyLower)) continue;
    if (!Object.prototype.hasOwnProperty.call(schema, rawKey)) continue;
    const rule = schema[rawKey];
    if (!rule) continue;

    if (rule.type === 'boolean') {
      if (typeof rawVal === 'boolean') out[rawKey] = rawVal;
    } else if (rule.type === 'int') {
      if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
        const n = Math.trunc(rawVal);
        if (n >= rule.min && n <= rule.max) out[rawKey] = n;
      }
    } else if (rule.type === 'enum') {
      if (typeof rawVal === 'string' && !FORBIDDEN_STRING_VALUE_RE.test(rawVal) && rule.values.includes(rawVal)) {
        out[rawKey] = rawVal;
      }
    } else if (rule.type === 'utm') {
      const cleanedUtm = sanitizeUtm(rawVal);
      if (cleanedUtm) out[rawKey] = cleanedUtm;
    }
  }
  return out;
}

export interface TelemetryEventInput {
  anon_id?: unknown;
  session_id?: unknown;
  seq_no?: unknown;
  utm_source?: unknown;
  utm_campaign?: unknown;
  utm_content?: unknown;
  referrer_domain?: unknown;
  monthly_rides_band?: unknown;
  event_name?: unknown;
  props?: unknown;
}

export interface StationHitInput {
  station_id?: unknown;
  line_name?: unknown;
  metric_type?: unknown;
  count?: unknown;
}

export interface TelemetryBatchPayload {
  events?: unknown;
  station_hits?: unknown;
}

export interface IngestResult {
  ok: true;
  app_phase: string;
  accepted_events: number;
  accepted_station_hits: number;
  dropped_events: number;
  dropped_station_hits: number;
}

export async function ingestTelemetryBatch(
  db: D1Database,
  payload: TelemetryBatchPayload,
  opts: { userAgent?: string | null; nowMs?: number; appPhase?: string } = {}
): Promise<IngestResult> {
  const coarse = computeJstCoarseTime(opts.nowMs);
  const deviceClass = classifyDeviceClass(opts.userAgent);
  const appPhase =
    opts.appPhase && APP_PHASE_RE.test(opts.appPhase) ? opts.appPhase : CURRENT_APP_PHASE;

  const statements: D1PreparedStatement[] = [];
  let acceptedEvents = 0;
  let droppedEvents = 0;
  let acceptedStationHits = 0;
  let droppedStationHits = 0;

  if (Array.isArray(payload.events)) {
    const slice = payload.events.slice(0, MAX_EVENTS_PER_BATCH);
    droppedEvents += Math.max(0, payload.events.length - slice.length);

    for (const item of slice) {
      if (!item || typeof item !== 'object') {
        droppedEvents += 1;
        continue;
      }
      const ev = item as TelemetryEventInput;
      const anonId = typeof ev.anon_id === 'string' ? ev.anon_id.trim().toLowerCase() : '';
      const sessionId = typeof ev.session_id === 'string' ? ev.session_id.trim() : '';
      const seqNo = typeof ev.seq_no === 'number' && Number.isFinite(ev.seq_no) ? Math.trunc(ev.seq_no) : -1;
      const eventName = typeof ev.event_name === 'string' ? ev.event_name.trim() : '';

      if (!UUID_V4_RE.test(anonId) || !SESSION_ID_RE.test(sessionId) || seqNo < 0 || seqNo > 100000) {
        droppedEvents += 1;
        continue;
      }

      const cleanProps = sanitizeEventProps(eventName, ev.props);
      if (!cleanProps) {
        droppedEvents += 1;
        continue;
      }

      const rawBand = typeof ev.monthly_rides_band === 'string' ? ev.monthly_rides_band.trim() : 'none';
      const monthlyRidesBand: MonthlyRidesBand = MONTHLY_RIDES_BANDS.has(rawBand as MonthlyRidesBand)
        ? (rawBand as MonthlyRidesBand)
        : 'none';

      statements.push(
        db
          .prepare(
            `INSERT INTO trp_telemetry_events (
              anon_id, session_id, seq_no, app_phase,
              event_date_jst, day_type, time_bucket, month_period, days_left_in_month,
              utm_source, utm_campaign, utm_content, referrer_domain,
              monthly_rides_band, device_class, event_name, props_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            anonId,
            sessionId,
            seqNo,
            appPhase,
            coarse.event_date_jst,
            coarse.day_type,
            coarse.time_bucket,
            coarse.month_period,
            coarse.days_left_in_month,
            sanitizeUtm(ev.utm_source),
            sanitizeUtm(ev.utm_campaign),
            sanitizeUtm(ev.utm_content),
            sanitizeReferrerDomain(ev.referrer_domain),
            monthlyRidesBand,
            deviceClass,
            eventName,
            JSON.stringify(cleanProps)
          )
      );
      acceptedEvents += 1;
    }
  }

  if (Array.isArray(payload.station_hits)) {
    const validLines = getValidLineNames();
    const slice = payload.station_hits.slice(0, MAX_STATION_HITS_PER_BATCH);
    droppedStationHits += Math.max(0, payload.station_hits.length - slice.length);

    const aggregated = new Map<string, { stationId: string; lineName: string; metricType: string; delta: number }>();

    for (const item of slice) {
      if (!item || typeof item !== 'object') {
        droppedStationHits += 1;
        continue;
      }
      const hit = item as StationHitInput;
      const metricType = typeof hit.metric_type === 'string' ? hit.metric_type.trim() : '';
      if (!ALLOWED_STATION_METRICS.has(metricType)) {
        droppedStationHits += 1;
        continue;
      }

      const rawStationId = typeof hit.station_id === 'string' ? hit.station_id.trim() : '';
      const rawLineName = typeof hit.line_name === 'string' ? hit.line_name.trim() : '';

      const stationId = rawStationId && hasStation(rawStationId) ? rawStationId : '';
      const lineName = rawLineName && validLines.has(rawLineName) ? rawLineName : '';

      if ((rawStationId && !stationId) || (rawLineName && !lineName) || (!stationId && !lineName)) {
        droppedStationHits += 1;
        continue;
      }

      const deltaRaw = typeof hit.count === 'number' && Number.isFinite(hit.count) ? Math.trunc(hit.count) : 1;
      const delta = Math.min(5, Math.max(1, deltaRaw));
      const key = `${stationId}\u0000${lineName}\u0000${metricType}`;
      const existing = aggregated.get(key);
      if (existing) {
        existing.delta = Math.min(10, existing.delta + delta);
      } else {
        aggregated.set(key, { stationId, lineName, metricType, delta });
      }
      acceptedStationHits += 1;
    }

    for (const row of aggregated.values()) {
      statements.push(
        db
          .prepare(
            `INSERT INTO trp_station_interest_daily (
              event_date_jst, day_type, app_phase, station_id, line_name, metric_type, hit_count
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (event_date_jst, day_type, app_phase, station_id, line_name, metric_type)
            DO UPDATE SET hit_count = trp_station_interest_daily.hit_count + excluded.hit_count`
          )
          .bind(
            coarse.event_date_jst,
            coarse.day_type,
            appPhase,
            row.stationId,
            row.lineName,
            row.metricType,
            row.delta
          )
      );
    }
  }

  if (statements.length > 0) {
    await db.batch(statements);
  }

  return {
    ok: true,
    app_phase: appPhase,
    accepted_events: acceptedEvents,
    accepted_station_hits: acceptedStationHits,
    dropped_events: droppedEvents,
    dropped_station_hits: droppedStationHits,
  };
}

export interface ExportQueryOptions {
  table: 'events' | 'station_interest';
  format: 'ndjson' | 'csv';
  from?: string;
  to?: string;
  appPhase?: string;
  minCount?: number;
  limit: number;
  offset: number;
}

export function parseIsoDateParam(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return ISO_DATE_RE.test(trimmed) ? trimmed : undefined;
}

export function parseAppPhaseParam(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return APP_PHASE_RE.test(trimmed) ? trimmed : undefined;
}

const EVENTS_COLUMNS = [
  'id',
  'anon_id',
  'session_id',
  'seq_no',
  'app_phase',
  'event_date_jst',
  'day_type',
  'time_bucket',
  'month_period',
  'days_left_in_month',
  'utm_source',
  'utm_campaign',
  'utm_content',
  'referrer_domain',
  'monthly_rides_band',
  'device_class',
  'event_name',
  'props_json',
] as const;

const STATION_INTEREST_COLUMNS = [
  'event_date_jst',
  'day_type',
  'app_phase',
  'station_id',
  'line_name',
  'metric_type',
  'hit_count',
] as const;

export function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  let s = String(val);
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  if (/[",\r\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function formatExportPayload(
  table: 'events' | 'station_interest',
  format: 'ndjson' | 'csv',
  rows: Record<string, unknown>[]
): { body: string; contentType: string; ext: string } {
  if (format === 'ndjson') {
    const body = rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length > 0 ? '\n' : '');
    return {
      body,
      contentType: 'application/x-ndjson; charset=utf-8',
      ext: 'ndjson',
    };
  }

  const cols = table === 'events' ? EVENTS_COLUMNS : STATION_INTEREST_COLUMNS;
  const lines = [cols.join(',')];
  for (const row of rows) {
    lines.push(cols.map((col) => escapeCsvCell(row[col])).join(','));
  }
  return {
    body: lines.join('\r\n') + '\r\n',
    contentType: 'text/csv; charset=utf-8',
    ext: 'csv',
  };
}

export async function queryTelemetryExportRows(
  db: D1Database,
  opts: ExportQueryOptions
): Promise<Record<string, unknown>[]> {
  const where: string[] = [];
  const params: unknown[] = [];

  if (opts.from) {
    where.push('event_date_jst >= ?');
    params.push(opts.from);
  }
  if (opts.to) {
    where.push('event_date_jst <= ?');
    params.push(opts.to);
  }
  if (opts.appPhase) {
    where.push('app_phase = ?');
    params.push(opts.appPhase);
  }
  if (opts.table === 'station_interest' && opts.minCount && opts.minCount > 1) {
    where.push('hit_count >= ?');
    params.push(opts.minCount);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const sql =
    opts.table === 'events'
      ? `SELECT ${EVENTS_COLUMNS.join(', ')}
         FROM trp_telemetry_events
         ${whereSql}
         ORDER BY id ASC
         LIMIT ? OFFSET ?`
      : `SELECT ${STATION_INTEREST_COLUMNS.join(', ')}
         FROM trp_station_interest_daily
         ${whereSql}
         ORDER BY event_date_jst ASC, station_id ASC, line_name ASC, metric_type ASC
         LIMIT ? OFFSET ?`;

  params.push(opts.limit, opts.offset);
  const { results } = await db.prepare(sql).bind(...params).all<Record<string, unknown>>();
  return Array.isArray(results) ? results : [];
}
