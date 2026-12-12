-- 1. 元データソース管理台帳（差分検知・GTFSカタログ兼務）
CREATE TABLE IF NOT EXISTS data_sources (
  source_id TEXT PRIMARY KEY,              -- 例: 'rail_mlit_n02', 'bus_toei', 'bus_odakyu'
  type TEXT NOT NULL CHECK(type IN ('rail', 'bus')),
  operator_name TEXT NOT NULL,             -- 事業者名（例: '東京都交通局', '小田急バス'）
  pref_code TEXT NOT NULL,                 -- 主たる都道府県コード '01'〜'47'
  data_url TEXT NOT NULL,                  -- オープンデータURL（GTFS ZIP または GeoJSON/CSV）
  status TEXT NOT NULL DEFAULT 'catalog'   -- 'catalog'(未同期・リクエスト可) | 'active'(同期済) | 'error'
    CHECK(status IN ('catalog', 'active', 'error')),
  etag TEXT,                               -- HTTP HEAD で取得した前回の ETag
  last_modified TEXT,                      -- HTTP HEAD で取得した前回の Last-Modified
  feed_version TEXT,                       -- GTFS feed_info.txt のバージョン文字列
  last_checked_at TEXT,                    -- 最終チェック日時 (ISO8601)
  last_updated_at TEXT                     -- 実際にデータ更新が走った日時
);

CREATE INDEX idx_sources_status_checked ON data_sources(status, last_checked_at);
CREATE INDEX idx_sources_pref ON data_sources(pref_code, status);

-- 2. 駅・バス停 統合マスタ（地図の市区町村集計 ＆ 最寄り検索用）
CREATE TABLE IF NOT EXISTS stops (
  stop_id TEXT PRIMARY KEY,                -- 例: 'rail_1130201', 'bus_toei_00123'
  source_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('rail', 'bus')),
  name TEXT NOT NULL,                      -- 駅名・停留所名
  line_name TEXT,                          -- 路線名・事業者名
  pref_code TEXT NOT NULL,                 -- 都道府県コード '01'〜'47'
  muni_code TEXT NOT NULL,                 -- 市区町村JISコード5桁（例: '13204' = 三鷹市）
  lat REAL NOT NULL,                       -- 緯度
  lng REAL NOT NULL,                       -- 経度
  row_hash TEXT NOT NULL,                  -- レコード内容のSHA-256先頭16桁（差分更新用）
  is_active INTEGER NOT NULL DEFAULT 1,    -- 1: 有効, 0: 廃止（論理削除）
  updated_at TEXT NOT NULL,
  FOREIGN KEY (source_id) REFERENCES data_sources(source_id)
);

-- 地図集計（都道府県別・市区町村別）を高速化する複合インデックス
CREATE INDEX idx_stops_map_coverage ON stops(pref_code, muni_code, type, is_active);
-- 緯度経度の矩形範囲検索（Bounding Box）用インデックス
CREATE INDEX idx_stops_lat_lng ON stops(is_active, lat, lng);

-- 3. 自治体別・バスデータ有効化リクエスト投票（地図UIの投票ゲージ用）
CREATE TABLE IF NOT EXISTS area_requests (
  muni_code TEXT PRIMARY KEY,              -- 市区町村JISコード5桁
  pref_code TEXT NOT NULL,
  vote_count INTEGER NOT NULL DEFAULT 1,
  auto_activate_threshold INTEGER NOT NULL DEFAULT 5, -- 5票で次回Cron時に自動有効化
  updated_at TEXT NOT NULL
);

-- 4. 初期カタログデータ（サンプル：東京都・大阪府の主要事業者）
INSERT OR IGNORE INTO data_sources (source_id, type, operator_name, pref_code, data_url, status) VALUES
  ('rail_mlit_all', 'rail', '全国鉄道駅マスタ(国土数値情報)', '00', 'https://example.com/mlit_stations.json', 'active'),
  ('bus_toei', 'bus', '都営バス', '13', 'https://api-public.odpt.org/api/v4/files/Toei/data/ToeiBus-GTFS.zip', 'active'),
  ('bus_odakyu', 'bus', '小田急バス', '13', 'https://api-public.odpt.org/api/v4/files/odpt/OdakyuBus/AllLines.zip', 'catalog'),
  ('bus_osaka_city', 'bus', '大阪シティバス', '27', 'https://api-public.odpt.org/api/v4/files/OsakaCityBus/GTFS.zip', 'catalog');