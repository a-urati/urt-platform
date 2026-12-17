-- 0010_trp_jr_east_fares.sql
-- TRP (Train Repeat Point) JR東日本 Suicaエリア IC運賃逆引き・分割探索用スキーマ

-- 1. 統合駅マスタ（ntf-core の stops にある路線別レコードを「駅単位」に集約）
CREATE TABLE IF NOT EXISTS trp_stations (
  station_id TEXT PRIMARY KEY,          -- 例: 'jre_shinjuku'
  station_name TEXT NOT NULL,           -- 例: '新宿'
  station_kana TEXT NOT NULL DEFAULT '',
  pref_code TEXT NOT NULL,
  muni_code TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  zone_type TEXT NOT NULL DEFAULT 'DENSHA'
    CHECK (zone_type IN ('YAMANOTE', 'DENSHA', 'KANSEN', 'CHIHOU')),
  is_major_hub INTEGER NOT NULL DEFAULT 0 CHECK (is_major_hub IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_trp_stations_name ON trp_stations(station_name);
CREATE INDEX IF NOT EXISTS idx_trp_stations_hub ON trp_stations(is_major_hub);

-- 2. ntf-core の stops.stop_id と統合駅IDの紐付けテーブル
CREATE TABLE IF NOT EXISTS trp_stop_mappings (
  ntf_stop_id TEXT PRIMARY KEY,
  trp_station_id TEXT NOT NULL,
  line_name TEXT NOT NULL,
  FOREIGN KEY (trp_station_id) REFERENCES trp_stations(station_id)
);

CREATE INDEX IF NOT EXISTS idx_trp_stop_mappings_station ON trp_stop_mappings(trp_station_id);

-- 3. 隣接駅グラフ（途中下車候補の列挙・最短経路探索用）
CREATE TABLE IF NOT EXISTS trp_edges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_station_id TEXT NOT NULL,
  to_station_id TEXT NOT NULL,
  line_name TEXT NOT NULL,
  operating_km REAL NOT NULL,
  pseudo_km REAL NOT NULL,
  FOREIGN KEY (from_station_id) REFERENCES trp_stations(station_id),
  FOREIGN KEY (to_station_id) REFERENCES trp_stations(station_id)
);

CREATE INDEX IF NOT EXISTS idx_trp_edges_from ON trp_edges(from_station_id);

-- 4. 駅間IC実運賃マトリクス（事前計算＆検算済み確定データ）
CREATE TABLE IF NOT EXISTS trp_fare_matrix (
  from_station_id TEXT NOT NULL,
  to_station_id TEXT NOT NULL,
  ic_fare INTEGER NOT NULL,
  fare_category TEXT NOT NULL
    CHECK (fare_category IN ('YAMANOTE', 'DENSHA', 'KANSEN', 'CHIHOU', 'SPECIFIC', 'OVERRIDE')),
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  PRIMARY KEY (from_station_id, to_station_id)
);

-- 「この駅から◯円で行ける駅」を数ミリ秒で引くための複合インデックス
CREATE INDEX IF NOT EXISTS idx_trp_fares_by_amount ON trp_fare_matrix(from_station_id, ic_fare);
