CREATE TABLE IF NOT EXISTS trp_fare_verifications (
  station_a TEXT NOT NULL,
  station_b TEXT NOT NULL,
  override_fare INTEGER,
  fare_category TEXT,
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  verified_at TEXT,
  verification_source TEXT,
  fare_revision TEXT NOT NULL,
  discrepancy_reports INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (station_a, station_b),
  CHECK (station_a < station_b)
);

CREATE INDEX IF NOT EXISTS idx_trp_verif_rev_a
  ON trp_fare_verifications (fare_revision, station_a);

CREATE INDEX IF NOT EXISTS idx_trp_verif_rev_b
  ON trp_fare_verifications (fare_revision, station_b);

CREATE INDEX IF NOT EXISTS idx_trp_verif_discrepancy
  ON trp_fare_verifications (discrepancy_reports)
  WHERE discrepancy_reports > 0;

-- 既存 trp_fare_matrix の検定済・差異報告ありレコードだけを引き継ぎ
INSERT OR IGNORE INTO trp_fare_verifications (
  station_a, station_b, override_fare, fare_category,
  is_verified, verified_at, verification_source, fare_revision, discrepancy_reports
)
SELECT
  station_a,
  station_b,
  MAX(override_fare),
  MAX(override_cat),
  COALESCE(MAX(is_verified), 0),
  MAX(verified_at),
  MAX(verification_source),
  COALESCE(MAX(fare_revision), '2026-03-14'),
  COALESCE(MAX(discrepancy_reports), 0)
FROM (
  SELECT
    CASE WHEN from_station_id < to_station_id THEN from_station_id ELSE to_station_id END AS station_a,
    CASE WHEN from_station_id < to_station_id THEN to_station_id ELSE from_station_id END AS station_b,
    CASE WHEN fare_category = 'OVERRIDE' THEN ic_fare ELSE NULL END AS override_fare,
    CASE WHEN fare_category = 'OVERRIDE' THEN 'OVERRIDE' ELSE NULL END AS override_cat,
    is_verified,
    verified_at,
    verification_source,
    fare_revision,
    discrepancy_reports
  FROM trp_fare_matrix
  WHERE from_station_id != to_station_id
    AND (is_verified = 1 OR discrepancy_reports > 0)
)
GROUP BY station_a, station_b;