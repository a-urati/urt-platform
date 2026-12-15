ALTER TABLE saiji_events ADD COLUMN card_variant TEXT NOT NULL DEFAULT 'department_fair'
  CHECK(card_variant IN ('department_fair', 'brand_popup', 'outdoor_fes'));

UPDATE saiji_events SET card_variant = 'brand_popup' WHERE id = 'evt_2026_isetan_sweets_salon';
UPDATE saiji_events SET card_variant = 'outdoor_fes' WHERE id IN ('evt_2026_yoyogi_winter_beer', 'evt_2026_mitaka_winter_marche');
