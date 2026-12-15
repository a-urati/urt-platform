-- 0007_update_bus_sources.sql
-- バスデータソースの参照先を GTFS ZIP から事前変換済み JSON（GitHub data ブランチ）へ切り替え

UPDATE data_sources
SET
  data_url = 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_toei.json',
  etag = NULL,
  last_modified = NULL
WHERE source_id = 'bus_toei';

UPDATE data_sources
SET
  data_url = 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_odakyu.json',
  etag = NULL,
  last_modified = NULL
WHERE source_id = 'bus_odakyu';

UPDATE data_sources
SET
  data_url = 'https://raw.githubusercontent.com/a-urati/urt-platform/data/bus/bus_osaka_city.json',
  etag = NULL,
  last_modified = NULL
WHERE source_id = 'bus_osaka_city';
