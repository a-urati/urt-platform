import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { computeCorridorMap } from '../src/corridor.ts';
import { JOURNEY_PLANS_SCRIPT } from '../src/ui/scripts/journey_plans.ts';

function extractInlineScript(html: string): string {
  const matches = [...html.matchAll(/<script(?:\s([^>]*))?>([\s\S]*?)<\/script>/gi)];
  const jsBodies = matches
    .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
    .map((m) => m[2] || '');
  assert.ok(jsBodies.length >= 1, 'インライン<script>が見つかりません');
  return jsBodies.join('\n');
}

function createGoalSandbox() {
  const store = new Map<string, string>();
  let advanceCount = 0;
  const sandbox: Record<string, unknown> = {
    document: { addEventListener: () => {}, getElementById: () => null },
    RankingUnlockPolicy: {
      getMaxSavedSplitRoutes: () => 3,
      getMaxPlansPerSplitRoute: () => 3,
    },
    AppState: {
      currentTab: 'reachable',
      lastReachableFromId: 'jre_tokyo',
      lastReachableFromName: '東京',
      lastReachableFare: 209,
      lastReachableStations: [],
      routeFareStationId: '',
      routeFareMapByStationId: null,
      loadedReachableFares: [],
      lastSplitRenderedCandidates: new Map(),
      selectedTargetFares: new Set(),
      splitMustStopIds: [],
    },
    apiGet: async (url: string) => {
      if (url.startsWith('/api/corridor')) {
        const mFrom = url.match(/from=([^&]+)/);
        const mGoal = url.match(/goal=([^&]+)/);
        return computeCorridorMap({
          fromId: mFrom ? decodeURIComponent(mFrom[1]) : '',
          goalId: mGoal ? decodeURIComponent(mGoal[1]) : '',
        });
      }
      return { station_fares: { jre_yokohama: 483, jre_shinagawa: 178 } };
    },
    syncReachableFares: async () => {
      advanceCount += 1;
      return { chosenFare: 209, matchedPreferred: true };
    },
    escapeHtml: (s: string) => String(s),
    cleanDisplayStation: (s: string) => String(s).replace(/駅$/, '').trim(),
    readStorageJson: (key: string, fb: unknown) => (store.has(key) ? JSON.parse(store.get(key)!) : fb),
    writeStorageJson: (key: string, val: unknown) => {
      store.set(key, JSON.stringify(val));
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(JOURNEY_PLANS_SCRIPT + '\n;this.__JourneyState = JourneyState;', sandbox);
  return { sandbox, store, getAdvanceCount: () => advanceCount };
}

describe('Phase 1E-2 回帰テスト（0区間目目的駅バー・3モード絞り込み・狙い目1手救済・ゴール到達停止）', () => {
  it('HTMLに0区間目常駐の目的駅入力・3モード切替・0件緩和・運賃プルダウン絞込駅数ロジックが出力される', () => {
    const html = renderAppHtml();
    assert.match(html, /id="journey-goal-bar"/);
    assert.match(html, /id="j-goal"/);
    assert.match(html, /data-corridor-mode="forward"/);
    assert.match(html, /data-corridor-mode="detour"/);
    assert.match(html, /data-corridor-mode="all"/);
    assert.match(html, /setupAutocomplete\('j-goal',\s*'ac-j-goal'/);
    assert.match(html, /corridor-empty-rescue/);
    assert.match(html, /絞込/);
    assert.match(html, /journey-endpoint-panel/);
    assert.match(html, /journey-picker-same-warn/);
    assert.match(html, /journey-origin-prompt/);
    assert.match(html, /station-picker-badge/);
    assert.match(html, /id="j-freq-goals"/);
    assert.match(html, /toggle-goal/);
    assert.match(html, /st-goal-badge/);
    assert.match(html, /syncJourneyOriginFromInput/);
  });

  it('発駅＝目的駅の一致警告と、発駅未指定ガイドが状態に応じて描画される', async () => {
    const rendered: Array<{ id: string; html: string }> = [];
    const store = new Map<string, string>();
    const sandbox: Record<string, unknown> = {
      document: {
        addEventListener: () => {},
        getElementById: (id: string) => {
          if (id === 'journey-builder-bar') {
            return {
              classList: { toggle: () => {}, remove: () => {}, add: () => {} },
              offsetWidth: 0,
            };
          }
          if (id === 'journey-goal-bar') {
            return {
              classList: { toggle: () => {}, remove: () => {}, add: () => {} },
            };
          }
          if (id === 'journey-legs-region') {
            return {
              set innerHTML(v: string) { rendered.push({ id, html: v }); },
              get innerHTML() { return rendered.filter((r) => r.id === id).slice(-1)[0]?.html || ''; },
            };
          }
          if (id === 'journey-goal-meta') {
            return {
              classList: { toggle: () => {}, remove: () => {}, add: () => {} },
              set innerHTML(v: string) { rendered.push({ id, html: v }); },
              get innerHTML() { return rendered.filter((r) => r.id === id).slice(-1)[0]?.html || ''; },
            };
          }
          return null;
        },
      },
      RankingUnlockPolicy: { getMaxSavedSplitRoutes: () => 3, getMaxPlansPerSplitRoute: () => 3 },
      AppState: {
        currentTab: 'reachable',
        lastReachableFromId: '',
        lastReachableFromName: '',
        lastReachableFare: null,
        lastReachableStations: [],
        routeFareStationId: '',
        routeFareMapByStationId: null,
        loadedReachableFares: [],
        lastSplitRenderedCandidates: new Map(),
        selectedTargetFares: new Set(),
        splitMustStopIds: [],
      },
      apiGet: async () => ({ ok: true, direct_km: 28.6, direct_fare: 483, stations: {} }),
      escapeHtml: (s: string) => String(s),
      cleanDisplayStation: (s: string) => String(s).replace(/駅$/, '').trim(),
      readStorageJson: (key: string, fb: unknown) => (store.has(key) ? JSON.parse(store.get(key)!) : fb),
      writeStorageJson: (key: string, val: unknown) => { store.set(key, JSON.stringify(val)); },
    };
    const vmMod = await import('node:vm');
    const ctx = vmMod.createContext(sandbox);
    const { JOURNEY_PLANS_SCRIPT } = await import('../src/ui/scripts/journey_plans.ts');
    vmMod.runInContext(JOURNEY_PLANS_SCRIPT + '\n;this.__JourneyState = JourneyState;', ctx);

    const setGoal = sandbox.setJourneyGoalStation as (st: { id: string; name: string }, opts?: Record<string, unknown>) => Promise<void>;
    await setGoal({ id: 'jre_tokyo', name: '東京' }, { skipRenderResults: true });

    const legsHtml = rendered.filter((r) => r.id === 'journey-legs-region').slice(-1)[0]?.html || '';
    assert.match(legsHtml, /journey-origin-prompt/);

    (sandbox.AppState as Record<string, unknown>).lastReachableFromId = 'jre_tokyo';
    (sandbox.AppState as Record<string, unknown>).lastReachableFromName = '東京';
    const renderBar = sandbox.renderJourneyBuilderBar as () => void;
    renderBar();

    const legsHtmlAfter = rendered.filter((r) => r.id === 'journey-legs-region').slice(-1)[0]?.html || '';
    assert.match(legsHtmlAfter, /journey-endpoint-panel is-goal is-same/);
    const metaEntries = rendered.filter((r) => r.id === 'journey-goal-meta');
    assert.ok(metaEntries.length > 0, 'journey-goal-meta が描画されていません');
    const metaHtml = metaEntries.slice(-1)[0]?.html || '';
    assert.match(metaHtml, /journey-picker-same-warn/);
  });

  it('3モード判定: forward は逆方向・既通駅を除外し、detour は+50%超でも狙い目1手ゴール駅を救済する', () => {
    const { sandbox } = createGoalSandbox();
    const evalFn = sandbox.evaluateCorridorCandidate as (
      sid: string,
      cd: unknown,
      mode: string,
      opts?: Record<string, unknown>
    ) => { pass: boolean; rescued: boolean };

    const mockCorridor = {
      ok: true,
      stations: {
        st_goal: { is_goal: true, is_forward: true, detour_ratio: 1, remaining_fare: 0, from_fare: 483, suica_ok: true },
        st_fwd: { is_goal: false, is_forward: true, detour_ratio: 1.05, remaining_fare: 318, from_fare: 178, suica_ok: true },
        st_detour: { is_goal: false, is_forward: true, detour_ratio: 1.38, remaining_fare: 209, from_fare: 209, suica_ok: true },
        st_rescue: { is_goal: false, is_forward: false, detour_ratio: 1.75, remaining_fare: 209, from_fare: 209, suica_ok: true },
        st_far_back: { is_goal: false, is_forward: false, detour_ratio: 1.75, remaining_fare: 318, from_fare: 209, suica_ok: true },
      },
    };

    assert.equal(evalFn('st_goal', mockCorridor, 'forward').pass, true);
    assert.equal(evalFn('st_fwd', mockCorridor, 'forward').pass, true);
    assert.equal(evalFn('st_fwd', mockCorridor, 'forward', { visitedIds: new Set(['st_fwd']) }).pass, false);
    assert.equal(evalFn('st_detour', mockCorridor, 'forward').pass, false);
    assert.equal(evalFn('st_rescue', mockCorridor, 'forward', { targetFare: 209 }).pass, false);

    assert.equal(evalFn('st_detour', mockCorridor, 'detour', { targetFare: 209 }).pass, true);
    const rescuedRes = evalFn('st_rescue', mockCorridor, 'detour', { targetFare: 209 });
    assert.equal(rescuedRes.pass, true);
    assert.equal(rescuedRes.rescued, true);
    assert.equal(evalFn('st_far_back', mockCorridor, 'detour', { targetFare: 209 }).pass, false);

    assert.equal(evalFn('st_far_back', mockCorridor, 'all').pass, true);
  });

  it('目的駅到達時は自動連鎖（次駅検索）を止めて goalReached=true になる', async () => {
    const { sandbox, getAdvanceCount } = createGoalSandbox();
    const setGoal = sandbox.setJourneyGoalStation as (st: { id: string; name: string }) => Promise<void>;
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const state = sandbox.__JourneyState as { goalReached: boolean; legs: Array<{ to_station_id: string }> };

    await setGoal({ id: 'jre_yokohama', name: '横浜' });
    await appendHop('jre_shinagawa', '品川', { fare: 178 });
    assert.equal(state.goalReached, false);
    assert.equal(getAdvanceCount(), 1);

    await appendHop('jre_yokohama', '横浜', { fare: 318 });
    assert.equal(state.goalReached, true);
    assert.equal(state.legs.length, 2);
    assert.equal(getAdvanceCount(), 1, 'ゴール到達時は自動連鎖を発火しないこと');
  });

  it('ゴール到達時は周回誤警告を出さず到達済み表示になり、ピッカー用バッジ判定も状態に応じる', async () => {
    const rendered: Array<{ id: string; html: string }> = [];
    const store = new Map<string, string>();
    const sandbox: Record<string, unknown> = {
      document: {
        addEventListener: () => {},
        getElementById: (id: string) => {
          if (id === 'journey-builder-bar' || id === 'journey-goal-bar') {
            return {
              classList: { toggle: () => {}, remove: () => {}, add: () => {} },
              offsetWidth: 0,
            };
          }
          if (id === 'journey-legs-region' || id === 'journey-goal-meta') {
            return {
              classList: { toggle: () => {}, remove: () => {}, add: () => {} },
              set innerHTML(v: string) { rendered.push({ id, html: v }); },
              get innerHTML() { return rendered.filter((r) => r.id === id).slice(-1)[0]?.html || ''; },
            };
          }
          return null;
        },
      },
      RankingUnlockPolicy: { getMaxSavedSplitRoutes: () => 3, getMaxPlansPerSplitRoute: () => 3 },
      AppState: {
        currentTab: 'reachable',
        lastReachableFromId: 'jre_tokyo',
        lastReachableFromName: '東京',
        lastReachableFare: 209,
        lastReachableStations: [],
        routeFareStationId: '',
        routeFareMapByStationId: null,
        loadedReachableFares: [],
        lastSplitRenderedCandidates: new Map(),
        selectedTargetFares: new Set(),
        splitMustStopIds: [],
      },
      apiGet: async (url: string) => {
        if (url.startsWith('/api/corridor')) {
          const mFrom = url.match(/from=([^&]+)/);
          const mGoal = url.match(/goal=([^&]+)/);
          return computeCorridorMap({
            fromId: mFrom ? decodeURIComponent(mFrom[1]) : '',
            goalId: mGoal ? decodeURIComponent(mGoal[1]) : '',
          });
        }
        return { station_fares: { jre_yokohama: 483, jre_shinagawa: 178 } };
      },
      syncReachableFares: async () => ({ chosenFare: 209, matchedPreferred: true }),
      escapeHtml: (s: string) => String(s),
      cleanDisplayStation: (s: string) => String(s).replace(/駅$/, '').trim(),
      readStorageJson: (key: string, fb: unknown) => (store.has(key) ? JSON.parse(store.get(key)!) : fb),
      writeStorageJson: (key: string, val: unknown) => { store.set(key, JSON.stringify(val)); },
    };
    vm.createContext(sandbox);
    vm.runInContext(JOURNEY_PLANS_SCRIPT + '\n;this.__JourneyState = JourneyState;', sandbox);

    const setGoal = sandbox.setJourneyGoalStation as (st: { id: string; name: string }, opts?: Record<string, unknown>) => Promise<void>;
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const getBadge = sandbox.getJourneyGoalStationBadge as (sid: string) => { label: string; tone?: string } | null;

    await setGoal({ id: 'jre_yokohama', name: '横浜' }, { skipRenderResults: true });
    const bOrigin = getBadge('jre_tokyo');
    assert.equal(bOrigin?.label, '発駅と同じ（周回）');
    assert.equal(bOrigin?.tone, 'warn');
    assert.equal(getBadge('jre_yokohama'), null);

    await appendHop('jre_shinagawa', '品川', { fare: 178 });
    const bCurr = getBadge('jre_shinagawa');
    assert.equal(bCurr?.label, '現在地');
    assert.equal(bCurr?.tone, 'muted');
    const bStart = getBadge('jre_tokyo');
    assert.equal(bStart?.label, '出発駅（周回）');
    assert.equal(bStart?.tone, 'info');

    await appendHop('jre_yokohama', '横浜', { fare: 318 });
    const legsHtmlReached = rendered.filter((r) => r.id === 'journey-legs-region').slice(-1)[0]?.html || '';
    assert.match(legsHtmlReached, /journey-endpoint-panel is-goal is-reached/);
    assert.doesNotMatch(legsHtmlReached, /journey-endpoint-panel is-goal is-same/);
    const metaHtml = rendered.filter((r) => r.id === 'journey-goal-meta').slice(-1)[0]?.html || '';
    assert.match(metaHtml, /に到達済み/);
    assert.doesNotMatch(metaHtml, /journey-picker-same-warn/);
  });

  it('発駅クリア時にcorridorDataを破棄し、発駅変更と途中区間編集キャンセル時に再同期する', async () => {
    const store = new Map<string, string>();
    const rFromEl = { value: '東京' };
    const stationsByName: Record<string, { id: string; name: string }> = {
      '東京': { id: 'jre_tokyo', name: '東京' },
      '新宿': { id: 'jre_shinjuku', name: '新宿' },
      '品川': { id: 'jre_shinagawa', name: '品川' },
      '横浜': { id: 'jre_yokohama', name: '横浜' },
    };
    const sandbox: Record<string, unknown> = {
      document: {
        addEventListener: () => {},
        getElementById: (id: string) => (id === 'r-from' ? rFromEl : null),
      },
      RankingUnlockPolicy: { getMaxSavedSplitRoutes: () => 3, getMaxPlansPerSplitRoute: () => 3 },
      AppState: {
        currentTab: 'reachable',
        lastReachableFromId: 'jre_tokyo',
        lastReachableFromName: '東京',
        lastReachableFare: 209,
        lastReachableStations: [],
        routeFareStationId: '',
        routeFareMapByStationId: null,
        loadedReachableFares: [],
        lastSplitRenderedCandidates: new Map(),
        selectedTargetFares: new Set(),
        splitMustStopIds: [],
      },
      findStationByInputValue: (raw: string) => stationsByName[raw.trim()] || null,
      apiGet: async (url: string) => {
        if (url.startsWith('/api/corridor')) {
          const mFrom = url.match(/from=([^&]+)/);
          const mGoal = url.match(/goal=([^&]+)/);
          return computeCorridorMap({
            fromId: mFrom ? decodeURIComponent(mFrom[1]) : '',
            goalId: mGoal ? decodeURIComponent(mGoal[1]) : '',
          });
        }
        return { station_fares: { jre_yokohama: 483, jre_shinagawa: 178 } };
      },
      syncReachableFares: async () => ({ chosenFare: 209, matchedPreferred: true }),
      escapeHtml: (s: string) => String(s),
      cleanDisplayStation: (s: string) => String(s).replace(/駅$/, '').trim(),
      readStorageJson: (key: string, fb: unknown) => (store.has(key) ? JSON.parse(store.get(key)!) : fb),
      writeStorageJson: (key: string, val: unknown) => { store.set(key, JSON.stringify(val)); },
    };
    vm.createContext(sandbox);
    vm.runInContext(JOURNEY_PLANS_SCRIPT + '\n;this.__JourneyState = JourneyState;', sandbox);

    const setGoal = sandbox.setJourneyGoalStation as (st: { id: string; name: string }, opts?: Record<string, unknown>) => Promise<void>;
    const syncOrigin = sandbox.syncJourneyOriginFromInput as (opts?: Record<string, unknown>) => Promise<unknown>;
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const startEdit = sandbox.startEditingJourneyLeg as (idx: number) => Promise<void>;
    const cancelEdit = sandbox.cancelEditingJourneyLeg as () => Promise<void>;
    const state = sandbox.__JourneyState as { corridorData: unknown; corridorPairKey: string; editingLegIndex: number | null };

    await setGoal({ id: 'jre_yokohama', name: '横浜' }, { skipRenderResults: true });
    assert.equal(state.corridorPairKey, 'jre_tokyo->jre_yokohama');

    rFromEl.value = '';
    await syncOrigin({ skipRenderResults: true });
    assert.equal(state.corridorData, null);
    assert.equal(state.corridorPairKey, '');

    rFromEl.value = '新宿';
    await syncOrigin({ skipRenderResults: true });
    assert.equal(state.corridorPairKey, 'jre_shinjuku->jre_yokohama');

    rFromEl.value = '東京';
    await appendHop('jre_shinagawa', '品川', { fare: 178 });
    await appendHop('jre_yokohama', '横浜', { fare: 318 });
    await startEdit(0);
    assert.equal(state.editingLegIndex, 0);
    assert.equal(rFromEl.value, '東京');

    await cancelEdit();
    assert.equal(state.editingLegIndex, null);
    assert.equal(rFromEl.value, '横浜');
  });

  it('レンダリングされたインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.doesNotThrow(() => new Function(script));
  });
});
