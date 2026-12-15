-- 0009_bus_priority_and_hlutn.sql
-- 大都市圏バス先行登録エリア拡張 ＆ HLUTN（時刻データ補填フラグ）統合マイグレーション

-- 1. stops テーブル拡張（のりば標柱・データソース種別・時刻表有無フラグ）
ALTER TABLE stops ADD COLUMN platform_code TEXT NOT NULL DEFAULT '';
ALTER TABLE stops ADD COLUMN source_type TEXT NOT NULL DEFAULT 'gtfs' CHECK (source_type IN ('gtfs', 'p11'));
ALTER TABLE stops ADD COLUMN has_timetable INTEGER NOT NULL DEFAULT 0 CHECK (has_timetable IN (0, 1));

CREATE INDEX IF NOT EXISTS idx_stops_hlutn_ready ON stops(type, muni_code, has_timetable, is_active);

-- 2. area_requests テーブル拡張（HLUTN側の時刻補填要求フラグ＆投票カウンタ統合）
ALTER TABLE area_requests ADD COLUMN status TEXT NOT NULL DEFAULT 'requestable' CHECK (status IN ('active', 'requestable'));
ALTER TABLE area_requests ADD COLUMN hlutn_status TEXT NOT NULL DEFAULT 'requestable' CHECK (hlutn_status IN ('active', 'requestable'));
ALTER TABLE area_requests ADD COLUMN hlutn_vote_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE area_requests ADD COLUMN timetable_requested INTEGER NOT NULL DEFAULT 0 CHECK (timetable_requested IN (0, 1));

-- 3. 大都市圏主要バス事業者のデータソース登録（東京都23区・多摩市部・横浜中心区対応）
INSERT OR IGNORE INTO data_sources (source_id, type, operator_name, pref_code, data_url, status) VALUES
  ('bus_tokyu', 'bus', '東急バス', '13', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_tokyu.json', 'active'),
  ('bus_keio', 'bus', '京王バス', '13', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_keio.json', 'active'),
  ('bus_seibu', 'bus', '西武バス', '13', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_seibu.json', 'active'),
  ('bus_kanto', 'bus', '関東バス', '13', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_kanto.json', 'active'),
  ('bus_kokusai_kogyo', 'bus', '国際興業バス', '13', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_kokusai_kogyo.json', 'active'),
  ('bus_tachikawa', 'bus', '立川バス', '13', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_tachikawa.json', 'active'),
  ('bus_nishitokyo', 'bus', '西東京バス', '13', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_nishitokyo.json', 'active'),
  ('bus_kanachu', 'bus', '神奈川中央交通', '14', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_kanachu.json', 'active'),
  ('bus_yokohama_city', 'bus', '横浜市営バス', '14', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_yokohama_city.json', 'active'),
  ('bus_sotetsu', 'bus', '相鉄バス', '14', 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_sotetsu.json', 'active');

UPDATE data_sources SET status = 'active' WHERE source_id IN ('bus_toei', 'bus_odakyu');

-- 4. 先行登録自治体（東京都23区＋多摩26市・横浜中心3区）を催事側active / HLUTN側timetable_requested=1で初期登録
WITH priority_munis(muni_code, pref_code) AS (
  VALUES
    ('13101','13'),('13102','13'),('13103','13'),('13104','13'),('13105','13'),('13106','13'),('13107','13'),('13108','13'),
    ('13109','13'),('13110','13'),('13111','13'),('13112','13'),('13113','13'),('13114','13'),('13115','13'),('13116','13'),
    ('13117','13'),('13118','13'),('13119','13'),('13120','13'),('13121','13'),('13122','13'),('13123','13'),
    ('13201','13'),('13202','13'),('13203','13'),('13204','13'),('13205','13'),('13206','13'),('13207','13'),('13208','13'),
    ('13209','13'),('13210','13'),('13211','13'),('13212','13'),('13213','13'),('13214','13'),('13215','13'),('13218','13'),
    ('13219','13'),('13220','13'),('13221','13'),('13222','13'),('13223','13'),('13224','13'),('13225','13'),('13227','13'),
    ('13228','13'),('13229','13'),('14103','14'),('14104','14'),('14109','14')
)
INSERT INTO area_requests (muni_code, pref_code, vote_count, status, hlutn_status, timetable_requested, activated_at, updated_at)
SELECT muni_code, pref_code, 0, 'active', 'requestable', 1, datetime('now'), datetime('now')
FROM priority_munis
WHERE true
ON CONFLICT(muni_code) DO UPDATE SET
  status = 'active',
  timetable_requested = 1,
  activated_at = COALESCE(area_requests.activated_at, datetime('now')),
  updated_at = datetime('now');
