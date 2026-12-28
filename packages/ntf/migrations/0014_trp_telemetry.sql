-- 0014_trp_telemetry.sql
-- TRP 匿名テレメトリ基盤（2テーブル分離による再識別防止・分秒/IP/GPS/フルUA非保存）
-- 重要制約: trp_telemetry_events.anon_id は trp_fare_reports.anon_uid と絶対に共有・結合しないこと。

-- 1. 行動シーケンス用（駅ID・駅名・自由入力・座標・分秒は一切保存しない）
CREATE TABLE IF NOT EXISTS trp_telemetry_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  anon_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  seq_no INTEGER NOT NULL CHECK (seq_no >= 0),
  app_phase TEXT NOT NULL,
  event_date_jst TEXT NOT NULL,
  day_type TEXT NOT NULL CHECK (day_type IN ('weekday', 'weekend', 'holiday')),
  time_bucket TEXT NOT NULL CHECK (time_bucket IN ('late_night', 'early_morning', 'morning_rush', 'daytime', 'evening_rush', 'night')),
  month_period TEXT NOT NULL CHECK (month_period IN ('early', 'mid', 'late')),
  days_left_in_month INTEGER NOT NULL CHECK (days_left_in_month >= 0 AND days_left_in_month <= 31),
  utm_source TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  referrer_domain TEXT,
  monthly_rides_band TEXT NOT NULL DEFAULT 'none' CHECK (monthly_rides_band IN ('none', '1_3', '4_6', '7_9_reach', '10_plus')),
  device_class TEXT NOT NULL DEFAULT 'unknown' CHECK (device_class IN ('mobile', 'tablet', 'desktop', 'unknown')),
  event_name TEXT NOT NULL,
  props_json TEXT NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_trp_te_date_event
  ON trp_telemetry_events (event_date_jst, event_name);
CREATE INDEX IF NOT EXISTS idx_trp_te_anon_session
  ON trp_telemetry_events (anon_id, session_id, seq_no);
CREATE INDEX IF NOT EXISTS idx_trp_te_phase_date
  ON trp_telemetry_events (app_phase, event_date_jst);

-- 2. 駅・路線関心の日別集計用（anon_id / session_id / 時間帯を切り離し、UPSERT加算のみ）
CREATE TABLE IF NOT EXISTS trp_station_interest_daily (
  event_date_jst TEXT NOT NULL,
  day_type TEXT NOT NULL CHECK (day_type IN ('weekday', 'weekend', 'holiday')),
  app_phase TEXT NOT NULL,
  station_id TEXT NOT NULL DEFAULT '',
  line_name TEXT NOT NULL DEFAULT '',
  metric_type TEXT NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0 CHECK (hit_count >= 0),
  PRIMARY KEY (event_date_jst, day_type, app_phase, station_id, line_name, metric_type)
);

CREATE INDEX IF NOT EXISTS idx_trp_sid_station
  ON trp_station_interest_daily (station_id, event_date_jst);
CREATE INDEX IF NOT EXISTS idx_trp_sid_metric
  ON trp_station_interest_daily (metric_type, event_date_jst);
