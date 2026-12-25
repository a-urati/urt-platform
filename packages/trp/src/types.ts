export type ZoneType = 'YAMANOTE' | 'DENSHA' | 'KANSEN' | 'CHIHOU';
export type FareCategory = ZoneType | 'SPECIFIC' | 'OVERRIDE';
export type LineCategory = 'KANSEN' | 'CHIHOU';
export type SuicaArea =
  | 'CAPITAL'
  | 'SENDAI'
  | 'NIIGATA'
  | 'MORIOKA'
  | 'AKITA'
  | 'AOMORI'
  | 'NONE';

/** 時間帯区分（JST・平日／土休日） */
export type TimeSlot = 'morning' | 'daytime' | 'night';

export interface StationHeadwayStat {
  trp_station_id: string;
  line_name: string;
  day_type: 'weekday' | 'holiday';
  headway_minutes: {
    morning: number | null;
    daytime: number | null;
    night: number | null;
    /** 呼び出し時刻（JST）の前後1時間平均 */
    current: number | null;
  };
  source: 'timetable' | 'estimated';
}

export interface NtfRpcStub {
  findNearestJrStations(
    lat: number,
    lng: number,
    radiusKm?: number,
    limit?: number
  ): Promise<Array<{
    ntf_stop_id: string;
    trp_station_id: string | null;
    name: string;
    line_name: string;
    lat: number;
    lng: number;
    distance_km: number;
  }>>;

  /**
   * 将来拡張（Phase 2）: packages/ntf に時刻表が取り込まれた際に実装予定のRPC。
   * 途中下車候補駅（最大32駅程度）の事前集計済み運行間隔（分）を一括返却する。
   * 未実装・障害時は trp 側 headway.ts の路線推定テーブルへ自動フォールバックする。
   */
  getStationHeadways?(
    stationIds: string[],
    opts?: { nowIso?: string; dayType?: 'weekday' | 'holiday' }
  ): Promise<StationHeadwayStat[]>;
}

export interface Env {
  DB: D1Database;
  NTF?: NtfRpcStub;
  PREVIEW_USER?: string;
  PREVIEW_PASS?: string;
  ADMIN_TOKEN?: string;
}

export interface TrpStation {
  station_id: string;
  station_name: string;
  station_kana: string;
  pref_code: string;
  muni_code: string;
  lat: number;
  lng: number;
  zone_type: ZoneType;
  /**
   * 【将来のランキング／ミッション構想の名残】[FUTURE_RANKING_HOOK:AUDIT_MISSION_BOARD]
   * 現在の index.ts / ui.ts からは未参照（graph.ts のハブ選定用途）。
   * 将来「主要ハブ駅の未検定区間を埋める」「改札往復時間を実測登録する」ミッションや
   * 重点チェック対象バッジを実装する際のフィルタ軸として再利用できる。
   */
  is_major_hub: 0 | 1;
  fare_category?: FareCategory;
  /**
   * 【将来のランキング／機能開放構想の名残】[FUTURE_RANKING_HOOK:REENTRY_COMMUNITY]
   * 途中下車時の「改札出場→再入場」の往復所要時間（分）。未設定時は index.ts / headway.ts で一律 4 分扱い。
   * 現在はユーザー登録UI・投稿APIは未実装。将来ユーザー実測値の投稿・承認フローを追加し、
   * 貢献スコア／ランキング集計・機能開放条件へ接続する際の格納先候補。
   */
  reentry_minutes?: number;
  suica_areas?: SuicaArea[];
  suburban_area?: 'TOKYO' | 'SENDAI' | 'NIIGATA' | 'NONE';
}

export interface TrpEdge {
  from_station_id: string;
  to_station_id: string;
  line_name: string;
  operating_km: number;
  pseudo_km: number;
  line_category?: LineCategory;
  suica_area?: SuicaArea;
}

export interface ReachableStation {
  station_id: string;
  station_name: string;
  fare_category: string;
  ic_fare: number;
  is_verified: number;
  verified_at: string | null;
  verification_source: string | null;
  fare_revision: string;
  discrepancy_reports: number;
  suica: SuicaEligibility;
}

export interface LegDetail {
  from_station_id: string;
  from_station_name: string;
  to_station_id: string;
  to_station_name: string;
  fare: number;
  fare_category: string;
  is_verified: number;
  verified_at: string | null;
  verification_source: string | null;
  discrepancy_reports: number;
  is_target_hit: boolean;
  suica: SuicaEligibility;
}

/** 途中下車による「改札往復＋次発待ち時間」の内訳 */
export interface SplitTransferTiming {
  current_slot: TimeSlot | 'off_hours';
  day_type: 'weekday' | 'holiday';
  /** 改札出入り往復時間の合計（total_reentry_minutes と一致） */
  reentry_minutes: number;
  /** 改札通過後にホームで待つ平均時間（分） */
  wait_minutes: {
    morning: number;
    daytime: number;
    night: number;
    current: number;
    avg_all_day: number;
  };
  /** 途中下車による総ロス時間（改札往復＋待ち時間・分） */
  total_overhead_minutes: {
    morning: number;
    daytime: number;
    night: number;
    current: number;
    avg_all_day: number;
  };
  source: 'ntf_timetable' | 'estimated' | 'mixed';
}

export interface SplitCandidate {
  legs: LegDetail[];
  stop_count: number;
  target_hits: number;
  same_fare_pairs: number;
  dominant_same_fare: number | null;
  dominant_same_count: number;
  total_split_fare: number;
  diff_from_direct: number;
  repeat_bonus_equivalent: number;
  effective_net_fare: number;
  effective_net_diff: number;
  all_verified: boolean;
  unverified_count: number;
  has_discrepancy: boolean;
  all_suica_ok: boolean;
  non_suica_leg_count: number;
  suica_area_cross_leg_count: number;
  total_reentry_minutes: number;
  total_operating_km: number;
  detour_km: number;
  is_backtrack: boolean;
  transfer_timing?: SplitTransferTiming;
  score: number;
}

export type SuicaIneligibleReason =
  | 'SRC_NON_SUICA'
  | 'DST_NON_SUICA'
  | 'PATH_NON_SUICA'
  | 'CROSSES_AREA'
  | 'EXCEEDS_200KM';

export interface SuicaRouteSegment {
  kind: 'ic' | 'paper';
  area: SuicaArea;
  reason?: 'non_suica';
  from_station_id: string;
  from_station_name: string;
  to_station_id: string;
  to_station_name: string;
  stop_count: number;
}

export interface SuicaEligibility {
  ok: boolean;
  suica_areas: SuicaArea[];
  has_non_suica: boolean;
  crosses_area: boolean;
  exceeds_200km: boolean;
  reasons: SuicaIneligibleReason[];
  operating_km: number;
  segments?: SuicaRouteSegment[];
}
