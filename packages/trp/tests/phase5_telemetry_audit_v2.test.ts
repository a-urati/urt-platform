import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { sanitizeEventProps } from '../src/telemetry.ts';
import * as telemetryUiMod from '../src/ui/scripts/telemetry.ts';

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

    const onlyBtnIdx = searchSrc.indexOf("getElementById('btn-reachable-active-line-only')");
    const nextBlockIdx = searchSrc.indexOf("querySelectorAll('#result-suica-chips", onlyBtnIdx);
    assert.ok(onlyBtnIdx > 0 && nextBlockIdx > onlyBtnIdx);
    assert.equal(searchSrc.slice(onlyBtnIdx, nextBlockIdx).includes("Telemetry.track('reachable_search'"), false);

    assert.ok(searchSrc.includes("Telemetry.track('reachable_refine'"));
    assert.ok(searchSrc.includes("Telemetry.track('split_relax'"));
    assert.ok(searchSrc.includes('min_diff_band: minDiffBand'));
    assert.ok(searchSrc.includes("telemetryContext: viaRole === 'via' ? 'split_candidate' : 'via'"));
    assert.ok(modalSrc.includes('data-telemetry-role='));
    assert.ok(modalSrc.includes("from: 'origin'"));
    assert.ok(journeySrc.includes("Telemetry.track('journey_hop_add'"));
    assert.ok(pickerSrc.includes("Telemetry.track('nearest_station_used'"));
    assert.ok(rmSrc.includes("Telemetry.track('nearest_station_used'"));

    assert.ok(pickerSrc.indexOf("trackNearest(true, 'ok')") < pickerSrc.indexOf('await selectStation(normalized[0])'));
    assert.ok(rmSrc.indexOf("trackNearestRm(true, 'ok')") < rmSrc.indexOf('applyNearLineCandidate(nearCandidates[0])'));

    assert.ok(searchSrc.includes("if (changed) trackReachableRefine('line_only');"));
    assert.ok(searchSrc.includes('box._reachableVisibleCount = Array.isArray(filtered) ? filtered.length : 0;'));
    assert.equal(searchSrc.includes('.js-open-station-info[data-station-role="reachable"]'), false);
    assert.ok(journeySrc.includes("telemetryContext: 'journey'"));
    assert.ok(rmSrc.includes("telemetryContext: 'routemap'"));
  });

  it('クライアントVM実実行: session_start のリロード重複抑止・別UTM再送・resetAnonId後再送・禁止UTM破棄が正しく動く', () => {
    const scriptText = Object.values(telemetryUiMod).find((v) => typeof v === 'string');
    assert.equal(typeof scriptText, 'string');

    const localMap = new Map<string, string>();
    const sessionMap = new Map<string, string>();
    const sentPayloads: any[] = [];
    const mkStorage = (m: Map<string, string>) => ({
      getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
      setItem: (k: string, v: string) => { m.set(k, String(v)); },
      removeItem: (k: string) => { m.delete(k); },
    });

    const bootPage = (search: string) => {
      const loc = {
        href: 'https://app.urt-lab.net/trp/' + search,
        pathname: '/trp/',
        search,
        hash: '',
        hostname: 'app.urt-lab.net',
      };
      const ctx: any = {
        URL,
        URLSearchParams,
        Math,
        Date,
        JSON,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Set,
        Map,
        RegExp,
        console,
        crypto: globalThis.crypto,
        setTimeout: () => 1,
        clearTimeout: () => {},
        localStorage: mkStorage(localMap),
        sessionStorage: mkStorage(sessionMap),
        readStorage: (k: string) => (localMap.has(k) ? localMap.get(k)! : null),
        writeStorage: (k: string, v: string) => { localMap.set(k, String(v)); },
        removeStorage: (k: string) => { localMap.delete(k); },
        navigator: { userAgent: 'Mozilla/5.0', sendBeacon: undefined },
        document: {
          referrer: '',
          visibilityState: 'visible',
          getElementById: () => null,
          querySelectorAll: () => [],
          addEventListener: () => {},
        },
        fetch: (_url: string, init: any) => {
          if (init && init.body) sentPayloads.push(JSON.parse(init.body));
          return Promise.resolve({ ok: true, status: 202 });
        },
      };
      ctx.window = {
        location: loc,
        history: { replaceState: () => {} },
        addEventListener: () => {},
        localStorage: ctx.localStorage,
        sessionStorage: ctx.sessionStorage,
        navigator: ctx.navigator,
        setTimeout: ctx.setTimeout,
        clearTimeout: ctx.clearTimeout,
      };
      ctx.globalThis = ctx;
      vm.runInNewContext(scriptText + '\n;globalThis.__T = Telemetry;', ctx);
      return ctx.__T;
    };

    const getSessionStarts = () =>
      sentPayloads.flatMap((p) => p.events || []).filter((e: any) => e.event_name === 'session_start');

    // 1) 初回起動: entry_utm_source/campaign 受理、st_ 始まりの entry_utm_content は破棄
    const t1 = bootPage('?utm_source=X&utm_campaign=launch_1&utm_content=st_forbidden');
    t1.init();
    t1.flush(true);
    assert.equal(getSessionStarts().length, 1);
    assert.equal(getSessionStarts()[0].props.entry_utm_source, 'x');
    assert.equal(getSessionStarts()[0].props.entry_utm_campaign, 'launch_1');
    assert.equal(getSessionStarts()[0].props.entry_utm_content, undefined);

    // 2) 同一セッション・同一UTMでページリロード → 重複送信されない
    const t2 = bootPage('?utm_source=X&utm_campaign=launch_1&utm_content=st_forbidden');
    t2.init();
    t2.flush(true);
    assert.equal(getSessionStarts().length, 1);

    // 3) 同一セッションで別UTMのURLから再訪問 → Session-Touch として再送される
    const t3 = bootPage('?utm_source=note&utm_campaign=launch_2&utm_content=walk_guide');
    t3.init();
    t3.flush(true);
    assert.equal(getSessionStarts().length, 2);
    assert.equal(getSessionStarts()[1].props.entry_utm_source, 'note');
    assert.equal(getSessionStarts()[1].props.entry_utm_content, 'walk_guide');

    // 4) resetAnonId() 後に UTM なし URL でリロード → 新セッションで確実に session_start が送られる
    t3.resetAnonId();
    const t4 = bootPage('');
    t4.init();
    t4.flush(true);
    assert.equal(getSessionStarts().length, 3);
    assert.notEqual(getSessionStarts()[2].session_id, getSessionStarts()[1].session_id);
    assert.equal(getSessionStarts()[2].props.entry_utm_source, undefined);
  });
});
