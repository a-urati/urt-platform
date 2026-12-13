UPDATE data_sources
SET 
  data_url = 'https://raw.githubusercontent.com/a-urati/urt-platform/data/rail/mlit_stations.json',
  status = 'active',
  etag = NULL,
  last_modified = NULL
WHERE source_id = 'rail_mlit_all';
