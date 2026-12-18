export interface Env {
  DB: D1Database;
}

export interface StopRecord {
  stop_id: string;
  source_id: string;
  type: 'rail' | 'bus';
  name: string;
  line_name: string;
  operator_name?: string;
  platform_code?: string;
  pref_code: string;
  muni_code: string;
  lat: number;
  lng: number;
  source_type?: 'gtfs' | 'p11';
  has_timetable?: 0 | 1;
}

export interface PrefCoverage {
  pref_code: string;
  active_bus_operators: number;
  catalog_bus_operators: number;
  active_bus_stops: number;
  active_rail_stations: number;
  status: 'active' | 'requestable' | 'rail_only';
}

export interface MuniCoverage {
  muni_code: string;
  active_bus_stops: number;
  active_rail_stations: number;
  operators: string[];
  status: 'active' | 'requestable';
  hlutn_status: 'active' | 'requestable';
  timetable_requested: number;
  vote_count: number;
  threshold: number;
}

export interface NearestRailResult {
  ntf_stop_id: string;
  trp_station_id: string | null;
  name: string;
  line_name: string;
  operator_name?: string;
  lines?: string[];
  lat: number;
  lng: number;
  distance_km: number;
}
