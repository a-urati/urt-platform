-- 0011_trp_verification_schema.sql
-- 2026年3月改定対応・厳格検定メタデータ・同一金額複数回収インデックス・改札タッチ時間予約

-- 1. trp_stations: 現行区分（幹線統合基準）と改札タッチ目安時間（Phase 2用）
ALTER TABLE trp_stations ADD COLUMN fare_category TEXT NOT NULL DEFAULT 'KANSEN';
ALTER TABLE trp_stations ADD COLUMN reentry_minutes INTEGER NOT NULL DEFAULT 4;

-- 2. trp_fare_matrix: 検定メタデータ・改定版・差異報告カウンタ
-- 既存レコードは 'legacy' とし、2026-03-14 改定シード投入時に旧確定データをクリーンに置換する
ALTER TABLE trp_fare_matrix ADD COLUMN verified_at TEXT;
ALTER TABLE trp_fare_matrix ADD COLUMN verification_source TEXT;
ALTER TABLE trp_fare_matrix ADD COLUMN fare_revision TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE trp_fare_matrix ADD COLUMN discrepancy_reports INTEGER NOT NULL DEFAULT 0;

-- 同一金額複数回収（1回・2回分割）を軽量化するための双方向カバリングインデックス
CREATE INDEX IF NOT EXISTS idx_trp_fares_from_fare_to
  ON trp_fare_matrix(from_station_id, ic_fare, to_station_id);
CREATE INDEX IF NOT EXISTS idx_trp_fares_to_fare_from
  ON trp_fare_matrix(to_station_id, ic_fare, from_station_id);
CREATE INDEX IF NOT EXISTS idx_trp_fares_verified
  ON trp_fare_matrix(is_verified, discrepancy_reports);

-- 3. ユーザー検定・差異報告ログ（Step 2 手動検定 & 将来の匿名ランク評価の受け皿）
CREATE TABLE IF NOT EXISTS trp_fare_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_station_id TEXT NOT NULL,
  to_station_id TEXT NOT NULL,
  report_type TEXT NOT NULL CHECK (report_type IN ('CONFIRM', 'DISCREPANCY')),
  reported_fare INTEGER NOT NULL,
  current_db_fare INTEGER NOT NULL,
  fare_revision TEXT NOT NULL DEFAULT '2026-03-14',
  anon_uid TEXT,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_trp_fare_reports_pair
  ON trp_fare_reports(from_station_id, to_station_id, created_at);
