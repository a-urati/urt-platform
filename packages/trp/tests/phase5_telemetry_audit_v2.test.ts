import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sanitizeEventProps } from '../src/telemetry.ts';

describe('Phase 5-2: 匿名テレメトリ監査改修・研究補強テスト', () => {
  it('session_start の entry_utm_* が正常値のみ受理し禁止値・PII・駅ID接頭辞を拒否する', () => {
    const ok = sanitizeEventProps('session_start', {
      is_returning: true,
      entry_tab: 'reachable',
      has_utm: true,
      has_saved_plans: false,
      entry_utm_source: 'X',
      entry_utm_campaign: 'Launch_2026',
      entry_utm_content: 'walk_guide_01',
    });
    assert.deepEqual(ok, {
      is_returning: true,
      entry_tab: 'reachable',
      has_utm: true,
      has_saved_plans: false,
      entry_utm_source: 'x',
      entry_utm_campaign: 'launch_2026',
      entry_utm_content: 'walk_guide_01',
    });

    const bad = sanitizeEventProps('session_start', {
      entry_utm_source: 'st_tokyo',
      entry_utm_campaign: 'https://evil.example/a',
      entry_utm_content: 'user@example.com',
      station_id: 'jre_0001',
    });
    assert.deepEqual(bad, {});
  });

  it('split_search の min_diff_band と split_relax の add_target_fare が正しく検証される', () => {
    for (const band of ['save_300_plus', 'save_100_299', 'save_1_99', 'even', 'extra_1_199', 'extra_200_plus', 'none']) {
      const clean = sanitizeEventProps('split_search', { min_diff_band: band });
      assert.equal(clean?.min_diff_band, band);
    }
    assert.deepEqual(sanitizeEventProps('split_search', { min_diff_band: 'invalid_band' }), {});

    const relax = sanitizeEventProps('split_relax', { relax_action: 'add_target_fare' });
    assert.deepEqual(relax, { relax_action: 'add_target_fare' });
  });

  it('station_sheet_open と station_ext_link_click の両方で split_candidate が受理される', () => {
    assert.deepEqual(
      sanitizeEventProps('station_sheet_open', { trigger_role: 'split_candidate', has_amenity_badges: true }),
      { trigger_role: 'split_candidate', has_amenity_badges: true }
    );
    assert.deepEqual(
      sanitizeEventProps('station_ext_link_click', { ext_key: 'maps_soba', trigger_role: 'split_candidate' }),
      { ext_key: 'maps_soba', trigger_role: 'split_candidate' }
    );
  });

  it('nearest_station_used が reason 内訳を受理し、誤混入した座標・駅IDを確実に除去する', () => {
    for (const reason of ['ok', 'unsupported', 'denied', 'timeout', 'unavailable', 'no_station', 'api_error']) {
      const clean = sanitizeEventProps('nearest_station_used', {
        target: 'reachable',
        success: reason === 'ok',
        reason,
        lat: 35.6812,
        lng: 139.7671,
        station_id: 'st_tokyo',
      });
      assert.deepEqual(clean, { target: 'reachable', success: reason === 'ok', reason });
    }
  });

  it('UIスクリプトのエンバグ再発防止・未配線4イベント接続・既存属性非破壊が維持されている', () => {
    const searchSrc = fs.readFileSync(new URL('../src/ui/scripts/search_results.ts', import.meta.url), 'utf8');
    const modalSrc = fs.readFileSync(new URL('../src/ui/scripts/station_info_modal.ts', import.meta.url), 'utf8');
    const journeySrc = fs.readFileSync(new URL('../src/ui/scripts/journey_plans.ts', import.meta.url), 'utf8');
    const pickerSrc = fs.readFileSync(new URL('../src/ui/scripts/station_picker.ts', import.meta.url), 'utf8');
    const rmSrc = fs.readFileSync(new URL('../src/ui/scripts/routemap.ts', import.meta.url), 'utf8');

    // Phase 1 エンバグ再発防止: #btn-reachable-active-line-only 内に reachable_search が混入していないこと
    const onlyBtnIdx = searchSrc.indexOf("getElementById('btn-reachable-active-line-only')");
    const nextBlockIdx = searchSrc.indexOf("querySelectorAll('#result-suica-chips", onlyBtnIdx);
    assert.ok(onlyBtnIdx > 0 && nextBlockIdx > onlyBtnIdx);
    assert.equal(searchSrc.slice(onlyBtnIdx, nextBlockIdx).includes("Telemetry.track('reachable_search'"), false);

    // Phase 2 接続確認
    assert.ok(searchSrc.includes("Telemetry.track('reachable_refine'"));
    assert.ok(searchSrc.includes("Telemetry.track('split_relax'"));
    assert.ok(searchSrc.includes("min_diff_band: minDiffBand"));
    assert.ok(searchSrc.includes("telemetryContext: viaRole === 'via' ? 'split_candidate' : 'via'"));
    assert.ok(modalSrc.includes('data-telemetry-role='));
    assert.ok(modalSrc.includes("from: 'origin'"));
    assert.ok(journeySrc.includes("Telemetry.track('journey_hop_add'"));
    assert.ok(pickerSrc.includes("Telemetry.track('nearest_station_used'"));
    assert.ok(rmSrc.includes("Telemetry.track('nearest_station_used'"));

    // nearest_station_used の成功記録が後続処理（selectStation / applyNearLineCandidate）より前にあること
    assert.ok(pickerSrc.indexOf("trackNearest(true, 'ok')") < pickerSrc.indexOf('await selectStation(normalized[0])'));
    assert.ok(rmSrc.indexOf("trackNearestRm(true, 'ok')") < rmSrc.indexOf('applyNearLineCandidate(nearCandidates[0])'));
  });
});
