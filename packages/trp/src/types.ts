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
}

export interface Env {
  DB: D1Database;
  NTF: NtfRpcStub;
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
  is_major_hub: 0 | 1;
  fare_category?: FareCategory;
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
  pref_code: string;
  lat: number;
  lng: number;
  ic_fare: number;
  fare_category: FareCategory;
  is_verified: 0 | 1;
  verified_at?: string | null;
  verification_source?: string | null;
  fare_revision?: string;
  discrepancy_reports?: number;
}

export interface SplitCandidate {
  via_station_id: string;
  via_station_name: string;
  via_is_major_hub: 0 | 1;
  via_reentry_minutes?: number;
  leg1_fare: number;
  leg1_category: FareCategory;
  leg1_verified: 0 | 1;
  leg1_discrepancy_reports?: number;
  leg2_fare: number;
  leg2_category: FareCategory;
  leg2_verified: 0 | 1;
  leg2_discrepancy_reports?: number;
  total_split_fare: number;
  direct_fare: number;
  diff_from_direct: number;
  matches_target: boolean;
  repeat_bonus_equivalent: number;
  effective_net_fare: number;
}

export type SuicaIneligibleReason =
  | 'SRC_NON_SUICA'
  | 'DST_NON_SUICA'
  | 'PATH_NON_SUICA'
  | 'CROSSES_AREA'
  | 'EXCEEDS_200KM';

export interface SuicaEligibility {
  ok: boolean;
  suica_areas: SuicaArea[];
  has_non_suica: boolean;
  crosses_area: boolean;
  exceeds_200km: boolean;
  reasons: SuicaIneligibleReason[];
  operating_km: number;
}
