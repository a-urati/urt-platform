-- 会場マスタ（緯度経度・自治体コード・都道府県コードを保持）
CREATE TABLE IF NOT EXISTS saiji_venues (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  pref_code TEXT NOT NULL,
  muni_code TEXT NOT NULL,
  address TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  capacity INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_saiji_venues_pref ON saiji_venues(pref_code);

-- 催事・イベントマスタ
CREATE TABLE IF NOT EXISTS saiji_events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  venue_id TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  summary TEXT,
  official_url TEXT,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (venue_id) REFERENCES saiji_venues(id)
);

CREATE INDEX IF NOT EXISTS idx_saiji_events_dates ON saiji_events(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_saiji_events_venue ON saiji_events(venue_id);
CREATE INDEX IF NOT EXISTS idx_saiji_events_category ON saiji_events(category);

-- 動作確認用の初期会場データ
INSERT OR IGNORE INTO saiji_venues (id, name, pref_code, muni_code, address, lat, lng, capacity) VALUES
  ('venue_tokyo_big_sight', '東京ビッグサイト（東京国際展示場）', '13', '13108', '東京都江東区有明3-11-1', 35.6301, 139.7945, 80000),
  ('venue_makuhari_messe', '幕張メッセ', '12', '12101', '千葉県千葉市美浜区中瀬2-1', 35.6483, 140.0347, 70000),
  ('venue_intex_osaka', 'インテックス大阪', '27', '27109', '大阪府大阪市住之江区南港北1-5-102', 34.6377, 135.4184, 50000),
  ('venue_port_messe_nagoya', 'ポートメッセなごや', '23', '23111', '愛知県名古屋市港区金城ふ頭2-2', 35.0484, 136.8469, 40000),
  ('venue_marine_messe_fukuoka', 'マリンメッセ福岡', '40', '40132', '福岡県福岡市博多区沖浜町7-1', 33.6042, 130.4027, 15000),
  ('venue_sapporo_dome', '大和ハウス プレミストドーム（札幌ドーム）', '01', '01105', '北海道札幌市豊平区羊ケ丘1', 43.0151, 141.4098, 53000),
  ('venue_inokashira_park', '井の頭恩賜公園 野外ステージ・西園', '13', '13203', '東京都三鷹市下連雀1-1', 35.6976, 139.5744, 3000);

-- 動作確認用の初期催事イベントデータ
INSERT OR IGNORE INTO saiji_events (id, title, category, venue_id, start_date, end_date, summary, official_url) VALUES
  ('evt_2026_winter_design_expo', 'ジャパン・デザイン＆クラフト見本市 2026', 'exhibition', 'venue_tokyo_big_sight', '2026-12-18', '2026-12-20', '全国の伝統工芸・プロダクトデザイナーが集結する大型展示即売会。', 'https://example.com/design-expo'),
  ('evt_2026_kansai_indie_market', '関西クリエイターズ・マーケット Winter', 'market', 'venue_intex_osaka', '2026-12-19', '2026-12-20', '雑貨・アート・ZINEなど約1,200ブースが出展するハンドメイド＆アート催事。', 'https://example.com/kansai-market'),
  ('evt_2026_tokai_mobility_show', '東海モビリティ＆スマートシティ展', 'exhibition', 'venue_port_messe_nagoya', '2026-12-21', '2026-12-23', '次世代モビリティと地域公共交通の実証展示イベント。', 'https://example.com/tokai-mobility'),
  ('evt_2026_fukuoka_year_end_fes', 'FUKUOKA YEAR-END MUSIC FES 2026', 'music', 'venue_marine_messe_fukuoka', '2026-12-27', '2026-12-28', '九州最大級の年末屋内音楽フェスティバル。', 'https://example.com/fukuoka-fes'),
  ('evt_2026_mitaka_winter_marche', '三鷹・井の頭 冬の森マルシェ', 'market', 'venue_inokashira_park', '2026-12-19', '2026-12-20', '地元農産物・クラフトビール・キッチンカーが並ぶ週末マルシェ。', 'https://example.com/mitaka-marche');
