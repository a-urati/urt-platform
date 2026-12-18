ALTER TABLE stops ADD COLUMN operator_name TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_stops_operator_type ON stops(operator_name, type, is_active);
