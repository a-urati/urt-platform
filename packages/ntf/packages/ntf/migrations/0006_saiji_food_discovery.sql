-- 0006_food_saiji_schema.sql
-- 飲食催事特化スキーマ拡張（会場軸 × 店舗・ブランド軸 × ジャンル軸 ＋ 双方向収集台帳）

-- 1. 会場マスタ拡張
ALTER TABLE saiji_venues ADD COLUMN venue_type TEXT NOT NULL DEFAULT 'other'
  CHECK(venue_type IN ('department_store', 'commercial_facility', 'park_outdoor', 'station_concourse', 'other'));
ALTER TABLE saiji_venues ADD COLUMN station_direct INTEGER NOT NULL DEFAULT 0 CHECK(station_direct IN (0, 1));
ALTER TABLE saiji_venues ADD COLUMN floor_note TEXT;
ALTER TABLE saiji_venues ADD COLUMN normalized_name TEXT;

CREATE INDEX IF NOT EXISTS idx_saiji_venues_pref_norm ON saiji_venues(pref_code, normalized_name);

-- 2. 催事マスタ拡張
ALTER TABLE saiji_events ADD COLUMN regular_hours TEXT;
ALTER TABLE saiji_events ADD COLUMN last_day_closing_time TEXT;
ALTER TABLE saiji_events ADD COLUMN has_eat_in INTEGER NOT NULL DEFAULT 0 CHECK(has_eat_in IN (0, 1));
ALTER TABLE saiji_events ADD COLUMN admission_type TEXT NOT NULL DEFAULT 'free'
  CHECK(admission_type IN ('free', 'ticket_required', 'drink_ticket'));
ALTER TABLE saiji_events ADD COLUMN source_type TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE saiji_events ADD COLUMN external_id TEXT;
ALTER TABLE saiji_events ADD COLUMN dedup_hash TEXT;
ALTER TABLE saiji_events ADD COLUMN updated_at TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_saiji_events_source_ext
  ON saiji_events(source_type, external_id) WHERE external_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_saiji_events_dedup ON saiji_events(dedup_hash);

-- 3. 飲食ジャンルマスタ
CREATE TABLE IF NOT EXISTS saiji_genres (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 100
);

CREATE TABLE IF NOT EXISTS saiji_event_genres (
  event_id TEXT NOT NULL,
  genre_id TEXT NOT NULL,
  PRIMARY KEY (event_id, genre_id),
  FOREIGN KEY (event_id) REFERENCES saiji_events(id) ON DELETE CASCADE,
  FOREIGN KEY (genre_id) REFERENCES saiji_genres(id) ON DELETE CASCADE
);

-- 4. 店舗・ブランドマスタ
CREATE TABLE IF NOT EXISTS saiji_brands (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  origin_pref TEXT,
  primary_genre_id TEXT,
  summary TEXT,
  official_url TEXT,
  social_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (primary_genre_id) REFERENCES saiji_genres(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_saiji_brands_norm ON saiji_brands(normalized_name);

-- 5. 催事 × 出店ブランド中間テーブル（双方向名寄せ・前後半日程管理）
CREATE TABLE IF NOT EXISTS saiji_event_exhibitors (
  event_id TEXT NOT NULL,
  brand_id TEXT NOT NULL,
  source_origin TEXT NOT NULL DEFAULT 'venue_official'
    CHECK(source_origin IN ('venue_official', 'brand_official', 'both')),
  serving_style TEXT NOT NULL DEFAULT 'takeout'
    CHECK(serving_style IN ('eat_in', 'takeout', 'packaged')),
  featured_menu TEXT,
  exhibit_start_date TEXT,
  exhibit_end_date TEXT,
  source_url TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (event_id, brand_id),
  FOREIGN KEY (event_id) REFERENCES saiji_events(id) ON DELETE CASCADE,
  FOREIGN KEY (brand_id) REFERENCES saiji_brands(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_saiji_exhibitors_brand ON saiji_event_exhibitors(brand_id);

-- 6. 飲食催事データソース管理台帳（会場HP・店舗公式JSON/RSSフィード）
CREATE TABLE IF NOT EXISTS saiji_data_sources (
  source_id TEXT PRIMARY KEY,
  axis_type TEXT NOT NULL CHECK(axis_type IN ('venue_official', 'brand_official')),
  name TEXT NOT NULL,
  feed_url TEXT NOT NULL,
  default_venue_id TEXT,
  default_brand_id TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'paused', 'error')),
  etag TEXT,
  last_checked_at TEXT,
  last_success_at TEXT,
  error_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT
);

-- 7. バリデーション隔離・インジェスト監査ログ
CREATE TABLE IF NOT EXISTS saiji_ingest_logs (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  axis_type TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('success', 'partial_error', 'failed')),
  inserted_count INTEGER NOT NULL DEFAULT 0,
  merged_count INTEGER NOT NULL DEFAULT 0,
  quarantined_count INTEGER NOT NULL DEFAULT 0,
  error_details_json TEXT,
  executed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_saiji_ingest_logs_exec ON saiji_ingest_logs(executed_at DESC);

-- =====================================================================
-- 初期マスタ・飲食催事シードデータ（動作確認・近傍探索用）
-- =====================================================================

-- 既存の非飲食サンプル催事をアーカイブ状態へ移行
UPDATE saiji_events
SET status = 'archived'
WHERE id IN (
  'evt_2026_winter_design_expo',
  'evt_2026_kansai_indie_market',
  'evt_2026_tokai_mobility_show',
  'evt_2026_fukuoka_year_end_fes'
);

-- 既存会場の正規化名更新
UPDATE saiji_venues SET normalized_name = '東京ビッグサイト', venue_type = 'commercial_facility' WHERE id = 'venue_tokyo_big_sight';
UPDATE saiji_venues SET normalized_name = '幕張メッセ', venue_type = 'commercial_facility' WHERE id = 'venue_makuhari_messe';
UPDATE saiji_venues SET normalized_name = 'インテックス大阪', venue_type = 'commercial_facility' WHERE id = 'venue_intex_osaka';
UPDATE saiji_venues SET normalized_name = '井の頭恩賜公園', venue_type = 'park_outdoor', floor_note = '野外ステージ・西園広場' WHERE id = 'venue_inokashira_park';

-- ジャンルマスタ
INSERT OR IGNORE INTO saiji_genres (id, name, icon, sort_order) VALUES
  ('sweets_bakery', 'スイーツ・パン', '🍰', 10),
  ('bussanten', '全国物産展・ご当地', '🦀', 20),
  ('beer_garden', 'ビアガーデン・クラフトビール', '🍺', 30),
  ('sake_wine', '日本酒・ワイン・焼酎', '🍶', 40),
  ('ramen_noodles', 'ラーメン・麺類', '🍜', 50),
  ('meat_gourmet', '肉フェス・カレー・屋台', '🍖', 60);

-- 百貨店・商業施設・公園会場マスタ
INSERT OR IGNORE INTO saiji_venues (id, name, normalized_name, pref_code, muni_code, address, lat, lng, venue_type, station_direct, floor_note) VALUES
  ('venue_isetan_shinjuku', '伊勢丹新宿店', '伊勢丹新宿店', '13', '13104', '東京都新宿区新宿3-14-1', 35.6916, 139.7046, 'department_store', 1, '本館6階 催物場・地下1階 フードコレクション'),
  ('venue_keio_shinjuku', '京王百貨店 新宿店', '京王百貨店新宿店', '13', '13104', '東京都新宿区西新宿1-1-4', 35.6901, 139.6991, 'department_store', 1, '7階 大催場'),
  ('venue_hankyu_umeda', '阪急うめだ本店', '阪急うめだ本店', '27', '27127', '大阪府大阪市北区角田町8-7', 34.7026, 135.4988, 'department_store', 1, '9階 催場・祝祭広場'),
  ('venue_sogo_yokohama', 'そごう横浜店', 'そごう横浜店', '14', '14103', '神奈川県横浜市西区高島2-18-1', 35.4653, 139.6248, 'department_store', 1, '8階 催会場'),
  ('venue_yoyogi_park', '代々木公園 イベント広場', '代々木公園', '13', '13113', '東京都渋谷区神南2-3', 35.6695, 139.6956, 'park_outdoor', 0, '野外ステージ前広場');

-- 人気店舗・ブランドマスタ
INSERT OR IGNORE INTO saiji_brands (id, name, normalized_name, origin_pref, primary_genre_id, summary, official_url) VALUES
  ('brand_letao', '小樽洋菓子舗ルタオ', '小樽洋菓子舗ルタオ', '01', 'sweets_bakery', '北海道小樽発の洋菓子ブランド。催事限定の生ドゥーブルや実演サンデーが人気。', 'https://www.letao.jp/'),
  ('brand_uchubrewing', 'うちゅうブルーイング', 'うちゅうブルーイング', '19', 'beer_garden', '山梨県北杜市のクラフトビールブルワリー。限定IPAのタップ提供・缶販売を実施。', 'https://uchubrewing.com/'),
  ('brand_ebisoba_ichigen', 'えびそば一幻', 'えびそば一幻', '01', 'ramen_noodles', '札幌・総本店の甘エビ濃厚スープラーメン。物産展イートインの定番。', 'https://www.ebisoba.com/'),
  ('brand_dassai', '旭酒造（獺祭）', '旭酒造獺祭', '35', 'sake_wine', '山口県岩国市の日本酒蔵。催事限定の搾りたて生酒・有料試飲バーを展開。', 'https://www.asahishuzo.ne.jp/'),
  ('brand_rokkatei', '六花亭', '六花亭', '01', 'sweets_bakery', '帯広発の老舗菓子舗。催事限定のマルセイバターサンド生ブルーベリー等を出品。', 'https://www.rokkatei.co.jp/');

-- 飲食催事イベントデータ（2026年12月〜2027年1月）
INSERT OR IGNORE INTO saiji_events (
  id, title, category, venue_id, start_date, end_date, summary, official_url,
  regular_hours, last_day_closing_time, has_eat_in, admission_type, source_type
) VALUES
  (
    'evt_2026_shinjuku_hokkaido',
    '冬の大北海道展 2026（新宿京王）',
    'bussanten',
    'venue_keio_shinjuku',
    '2026-12-12',
    '2026-12-23',
    '北海道の海鮮弁当・イートインラーメン・人気スイーツ約70店舗が集結。最終日は17時閉場。',
    'https://example.com/keio-hokkaido-2026',
    '10:00〜20:00',
    '17:00',
    1,
    'free',
    'venue_official'
  ),
  (
    'evt_2026_isetan_sweets_salon',
    'ノエル・ド・スイーツ＆ショコラ POP-UP',
    'sweets_bakery',
    'venue_isetan_shinjuku',
    '2026-12-14',
    '2026-12-25',
    '国内外のパティスリー＆北海道スイーツのクリスマス限定生菓子コレクション。',
    'https://example.com/isetan-noel-sweets',
    '10:00〜20:00',
    '18:00',
    1,
    'free',
    'both'
  ),
  (
    'evt_2026_yoyogi_winter_beer',
    '東京クラフトビール＆冬グルメフェス 2026',
    'beer_garden',
    'venue_yoyogi_park',
    '2026-12-18',
    '2026-12-20',
    '全国25ブルワリーの冬限定ヘイジーIPA・スタウトと熱々肉料理の屋外ビアフェス。',
    'https://example.com/yoyogi-craft-beer',
    '11:00〜20:00',
    '19:00',
    1,
    'free',
    'both'
  ),
  (
    'evt_2026_hankyu_sake_craft',
    '阪急 冬の銘酒蔵元まつり＆ペアリング横丁',
    'sake_wine',
    'venue_hankyu_umeda',
    '2026-12-16',
    '2026-12-22',
    '全国30蔵の冬季限定しぼりたて生酒の立ち飲みバー＆おつまみ実演販売。',
    'https://example.com/hankyu-sake-2026',
    '10:00〜20:00',
    '18:00',
    1,
    'free',
    'venue_official'
  ),
  (
    'evt_2026_yokohama_hokkaido',
    'そごう横浜 冬の北海道物産と観光展',
    'bussanten',
    'venue_sogo_yokohama',
    '2026-12-15',
    '2026-12-24',
    '札幌ラーメン茶屋イートインと限定バタースイーツが揃う年末恒例物産展。',
    'https://example.com/sogo-yokohama-hokkaido',
    '10:00〜20:00',
    '17:00',
    1,
    'free',
    'venue_official'
  );

-- 既存「三鷹・井の頭 冬の森マルシェ」にも飲食属性を付与
UPDATE saiji_events
SET category = 'beer_garden', regular_hours = '10:00〜16:00', last_day_closing_time = '16:00', has_eat_in = 1
WHERE id = 'evt_2026_mitaka_winter_marche';

-- 催事 × ジャンル紐付け
INSERT OR IGNORE INTO saiji_event_genres (event_id, genre_id) VALUES
  ('evt_2026_shinjuku_hokkaido', 'bussanten'),
  ('evt_2026_shinjuku_hokkaido', 'ramen_noodles'),
  ('evt_2026_shinjuku_hokkaido', 'sweets_bakery'),
  ('evt_2026_isetan_sweets_salon', 'sweets_bakery'),
  ('evt_2026_yoyogi_winter_beer', 'beer_garden'),
  ('evt_2026_yoyogi_winter_beer', 'meat_gourmet'),
  ('evt_2026_hankyu_sake_craft', 'sake_wine'),
  ('evt_2026_yokohama_hokkaido', 'bussanten'),
  ('evt_2026_yokohama_hokkaido', 'sweets_bakery'),
  ('evt_2026_mitaka_winter_marche', 'beer_garden'),
  ('evt_2026_mitaka_winter_marche', 'meat_gourmet');

-- 催事 × 出店ブランド紐付け（双方向ソース確認済みデータ含む）
INSERT OR IGNORE INTO saiji_event_exhibitors (
  event_id, brand_id, source_origin, serving_style, featured_menu, exhibit_start_date, exhibit_end_date
) VALUES
  ('evt_2026_shinjuku_hokkaido', 'brand_ebisoba_ichigen', 'both', 'eat_in', '【イートイン】えびみそ・えびしお（前半週限定出店）', '2026-12-12', '2026-12-17'),
  ('evt_2026_shinjuku_hokkaido', 'brand_letao', 'both', 'takeout', '新宿京王限定 苺とピスタチオのクリスマスドゥーブル', '2026-12-12', '2026-12-23'),
  ('evt_2026_isetan_sweets_salon', 'brand_rokkatei', 'brand_official', 'packaged', '【数量限定】マルセイバターサンド生ブルーベリー・雪やこんこ', '2026-12-14', '2026-12-20'),
  ('evt_2026_isetan_sweets_salon', 'brand_letao', 'both', 'eat_in', '会場実演 黄金のチーズソフト＆ショコラサンデー', '2026-12-14', '2026-12-25'),
  ('evt_2026_yoyogi_winter_beer', 'brand_uchubrewing', 'both', 'eat_in', '【生樽開栓】宇宙IPA・冬限定インペリアルスタウト', '2026-12-18', '2026-12-20'),
  ('evt_2026_hankyu_sake_craft', 'brand_dassai', 'both', 'eat_in', '【有料試飲】獺祭 純米大吟醸 磨き二割三分 遠心分離＆生酒ボトル', '2026-12-16', '2026-12-22'),
  ('evt_2026_yokohama_hokkaido', 'brand_rokkatei', 'venue_official', 'packaged', 'マルセイバターケーキ・霜だたみ詰め合わせ', '2026-12-15', '2026-12-24'),
  ('evt_2026_yokohama_hokkaido', 'brand_ebisoba_ichigen', 'brand_official', 'eat_in', '【後半週イートイン】濃厚えびみそラーメン', '2026-12-18', '2026-12-24');