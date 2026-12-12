export interface Env {
  DB: D1Database;
}

export interface StopRecord {
  stop_id: string;
  source_id: string;
  type: 'rail' | 'bus';
  name: string;
  line_name: string;
  pref_code: string;
  muni_code: string;
  lat: number;
  lng: number;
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
  vote_count: number;
  threshold: number;
}