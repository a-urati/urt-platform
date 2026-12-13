-- area_requests に有効化済み日時カラムを追加
ALTER TABLE area_requests ADD COLUMN activated_at TEXT;

-- 自動有効化バッチの実行履歴テーブル
CREATE TABLE IF NOT EXISTS ntf_activation_logs (
  id TEXT PRIMARY KEY,
  pref_code TEXT NOT NULL,
  muni_code TEXT NOT NULL,
  vote_count INTEGER NOT NULL,
  threshold INTEGER NOT NULL,
  activated_sources_json TEXT NOT NULL, -- 有効化された source_id のJSON配列
  activated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ntf_activation_logs_pref ON ntf_activation_logs(pref_code, activated_at DESC);
