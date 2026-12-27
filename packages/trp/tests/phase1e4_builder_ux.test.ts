import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { JOURNEY_PLANS_SCRIPT } from '../src/ui/scripts/journey_plans.ts';
import { STATION_PICKER_SCRIPT } from '../src/ui/scripts/station_picker.ts';

function extractInlineScript(html: string): string {
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m, 'インライン<script>が存在すること');
  return m[1];
}

interface MockEl {
  id: string;
  value: string;
  innerHTML: string;
  dataset: Record<string, string>;
  listeners: Record<string, Array<(ev: unknown) => unknown>>;
  classList: {
    _set: Set<string>;
    add: (...cls: string[]) => void;
    remove: (...cls: string[]) => void;
    toggle: (cls: string, force?: boolean) => void;
    contains: (cls: string) => boolean;
  };
  querySelector: () => null;
  querySelectorAll: () => never[];
  addEventListener: (ev: string, fn: (e: unknown) => unknown) => void;
  focus: () => void;
  select: () => void;
  scrollIntoView: () => void;
  offsetWidth: number;
}

function makeMockEl(id: string, initialValue = ''): MockEl {
  const set = new Set<string>();
  const listeners: Record<string, Array<(ev: unknown) => unknown>> = {};
  return {
    id,
    value: initialValue,
    innerHTML: '',
    dataset: {},
    listeners,
    offsetWidth: 0,
    classList: {
      _set: set,
      add: (...cls: string[]) => cls.forEach((c) => set.add(c)),
      remove: (...cls: string[]) => cls.forEach((c) => set.delete(c)),
      toggle: (cls: string, force?: boolean) => {
        if (force === undefined) {
          if (set.has(cls)) set.delete(cls);
          else set.add(cls);
        } else if (force) {
          set.add(cls);
        } else {
          set.delete(cls);
        }
      },
      contains: (cls: string) => set.has(cls),
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: (ev: string, fn: (e: unknown) => unknown) => {
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(fn);
    },
    focus: () => {},
    select: () => {},
    scrollIntoView: () => {},
  };
}

function createPhase1E4Sandbox(opts?: {
  initialOrigin?: string;
  seedStorage?: Record<string, string>;
}) {
  const initialOrigin = opts?.initialOrigin ?? '東京';
  const els = new Map<string, MockEl>();
  for (const id of [
    'r-from',
    'r-from-goal-warn',
    'j-goal',
    'j-freq-goals',
    'btn-j-goal-cancel-edit',
    'journey-builder-bar',
    'journey-builder-header',
    'journey-builder-body',
    'journey-goal-bar',
    'journey-goal-editor',
    'journey-corridor-bar',
    'journey-corridor-modes',
    'journey-goal-meta',
    'journey-legs-region',
    'journey-fare-bar',
    'journey-footer-region',
    'saved-plans-shell',
  ]) {
    els.set(id, makeMockEl(id, id === 'r-from' ? initialOrigin : ''));
  }

  const storageMap = new Map<string, string>(Object.entries(opts?.seedStorage || {}));
  const stations = [
    { id: 'jre_tokyo', name: '東京', kana: 'とうきょう' },
    { id: 'jre_shinagawa', name: '品川', kana: 'しながわ' },
    { id: 'jre_yokohama', name: '横浜', kana: 'よこはま' },
    { id: 'jre_shinjuku', name: '新宿', kana: 'しんじゅく' },
  ];
  const byId = new Map(stations.map((s) => [s.id, s]));
  const byName = new Map(stations.map((s) => [s.name, s]));
  const usageCalls: Array<{ id: string; name: string; isOrigin: boolean }> = [];

  const sandbox: Record<string, unknown> = {
    console,
    setTimeout,
    clearTimeout,
    Map,
    Set,
    Array,
    Number,
    String,
    Boolean,
    Object,
    Promise,
    JSON,
    Math,
    Date,
    encodeURIComponent,
    window: { matchMedia: () => ({ matches: false }), addEventListener: () => {} },
    localStorage: {
      getItem: (k: string) => storageMap.get(k) ?? null,
      setItem: (k: string, v: string) => { storageMap.set(k, String(v)); },
      removeItem: (k: string) => { storageMap.delete(k); },
    },
    readStorageJson: (k: string, fb: unknown) => (storageMap.has(k) ? JSON.parse(storageMap.get(k)!) : fb),
    writeStorageJson: (k: string, v: unknown) => { storageMap.set(k, JSON.stringify(v)); },
    document: {
      getElementById: (id: string) => els.get(id) ?? null,
      addEventListener: () => {},
      querySelectorAll: () => [],
      activeElement: null,
      body: { classList: { remove: () => {}, add: () => {} }, appendChild: () => {} },
    },
    AppState: {
      currentTab: 'reachable',
      lastSearchMode: 'reachable',
      lastReachableFromId: initialOrigin ? 'jre_tokyo' : '',
      lastReachableFromName: initialOrigin,
      lastReachableFare: 209,
      routeFareStationId: '',
      routeFareMapByStationId: new Map<string, number>(),
      lastSplitRenderedCandidates: new Map(),
      selectedTargetFares: new Set(),
      splitMustStops: [],
    },
    StationRegistry: { loaded: true, allStations: stations, byId },
    toHiragana: (s: string) => String(s || ''),
    normalizeStationKey: (s: string) => String(s || '').replace(/駅$/, '').trim(),
    cleanDisplayStation: (s: string) => String(s || '').replace(/駅$/, '').trim(),
    escapeHtml: (s: unknown) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;'),
    findStationByInputValue: (val: string) => byName.get(String(val || '').trim()) ?? null,
    resolveStoredStation: (entry: { id?: string; name?: string }) =>
      (entry.id && byId.get(entry.id)) || (entry.name && byName.get(entry.name)) || null,
    ensureStationsLoaded: async () => {},
    loadPinnedOrigins: () => [{ id: 'jre_tokyo', name: '東京' }],
    loadStationUsage: () => ({
      jre_tokyo: { id: 'jre_tokyo', name: '東京', count: 5, originCount: 5 },
      jre_yokohama: { id: 'jre_yokohama', name: '横浜', count: 3, originCount: 3 },
    }),
    getFrequentOrigins: () => [
      { id: 'jre_tokyo', name: '東京', count: 5 },
      { id: 'jre_yokohama', name: '横浜', count: 3 },
    ],
    recordStationUsage: (id: string, name: string, isOrigin: boolean) => {
      usageCalls.push({ id, name, isOrigin: Boolean(isOrigin) });
    },
    syncAllAcControls: () => {},
    syncRouteMapToStation: () => {},
    renderReachableResults: () => {},
    renderRouteMap: () => {},
    syncReachableFares: async () => {},
    apiGet: async (url: string) => {
      if (url.startsWith('/api/corridor')) {
        const q = new URL('http://localhost' + url).searchParams;
        const from = q.get('from') || '';
        const goal = q.get('goal') || '';
        if (from === goal) {
          return { ok: false, reason: 'same_station', from, goal, direct_km: 0, direct_fare: null, stations: {} };
        }
        return { ok: true, from, goal, direct_km: 28.8, direct_fare: 483, stations: {} };
      }
      return { station_fares: { jre_yokohama: 483, jre_shinagawa: 178 } };
    },
  };

  vm.runInNewContext(
    STATION_PICKER_SCRIPT + '\n' + JOURNEY_PLANS_SCRIPT + '\n;this.__JourneyState = JourneyState;',
    sandbox
  );

  return { sandbox, els, storageMap, usageCalls };
}

describe('Phase 1E-4 回帰テスト（リロード初期化・開閉と解除の分離・発駅目的駅パネル・頻用駅共用）', () => {
  it('起動時に旧ドラフト(trp_journey_draft_v1)を削除して初期化し、操作後もドラフトをlocalStorageへ書き込まない（マイプランは維持）', async () => {
    const legacyPlans = JSON.stringify({
      routes: [{ routeKey: 'jre_tokyo->jre_yokohama', fromId: 'jre_tokyo', fromName: '東京', toId: 'jre_yokohama', toName: '横浜', plans: [] }],
    });
    const legacyDraft = JSON.stringify({
      legs: [{ from_station_id: 'jre_tokyo', from_station_name: '東京', to_station_id: 'jre_shinagawa', to_station_name: '品川', fare: 178 }],
      goalStation: { id: 'jre_yokohama', name: '横浜' },
      corridorMode: 'forward',
    });

    const { sandbox, storageMap } = createPhase1E4Sandbox({
      seedStorage: {
        trp_journey_draft_v1: legacyDraft,
        trp_saved_split_plans_v1: legacyPlans,
      },
    });
    const state = sandbox.__JourneyState as { legs: unknown[]; goalStation: unknown; corridorMode: string };
    assert.equal(state.legs.length, 0, 'リロード時は組み立て中ルートが空に初期化されること');
    assert.equal(state.goalStation, null, 'リロード時は目的駅が初期化されること');
    assert.equal(state.corridorMode, 'detour');
    assert.equal(storageMap.has('trp_journey_draft_v1'), false, '旧ドラフトキーが掃除されていること');
    assert.equal(storageMap.get('trp_saved_split_plans_v1'), legacyPlans, 'マイプランは消えないこと');

    const setGoal = sandbox.setJourneyGoalStation as (st: { id: string; name: string }) => Promise<void>;
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    await setGoal({ id: 'jre_yokohama', name: '横浜' });
    await appendHop('jre_shinagawa', '品川', { fare: 178, autoAdvance: false });
    assert.equal(storageMap.has('trp_journey_draft_v1'), false, '操作後もドラフトはlocalStorageへ保存されないこと');
  });

  it('ヘッダー開閉・目的駅パネル内の変更/解除・フッターの行程クリアが責務分離されている', async () => {
    const { sandbox, els } = createPhase1E4Sandbox({ initialOrigin: '東京' });
    const setGoal = sandbox.setJourneyGoalStation as (st: { id: string; name: string }) => Promise<void>;
    const clearGoal = sandbox.clearJourneyGoalStation as () => Promise<void>;
    const clearDraft = sandbox.clearJourneyDraft as () => void;
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const renderBar = sandbox.renderJourneyBuilderBar as () => void;
    const state = sandbox.__JourneyState as { collapsed: boolean; goalEditorOpen: boolean; goalStation: { id: string } | null; legs: unknown[] };

    const headerEl = els.get('journey-builder-header')!;
    const bodyEl = els.get('journey-builder-body')!;
    const editorEl = els.get('journey-goal-editor')!;
    const cancelBtn = els.get('btn-j-goal-cancel-edit')!;
    const legsEl = els.get('journey-legs-region')!;
    const footerEl = els.get('journey-footer-region')!;

    const goalBarEl = els.get('journey-goal-bar')!;
    assert.equal(state.collapsed, true, 'ページロード初期状態は手繰り行程ビルダーが畳まれていること');
    assert.equal(bodyEl.classList.contains('hidden'), true);
    assert.match(headerEl.innerHTML, /開く ▾/);

    state.collapsed = false;
    renderBar();
    assert.equal(bodyEl.classList.contains('hidden'), false);
    assert.equal(editorEl.classList.contains('hidden'), true, '未設定時は二重提示を避けるため目的駅フォームをデフォルト非表示にすること');
    assert.equal(goalBarEl.classList.contains('hidden'), true, '未設定かつフォーム閉じ時は空のゴールバー領域を隠すこと');
    assert.equal(cancelBtn.classList.contains('hidden'), true);
    assert.match(headerEl.innerHTML, /畳む ▴/);
    assert.match(legsEl.innerHTML, /journey-endpoint-panel is-origin/);
    assert.match(legsEl.innerHTML, /＋ 目的駅を設定/);
    assert.match(legsEl.innerHTML, /journey-stage-mid-arrow/);
    const fareBarEl = els.get('journey-fare-bar')!;
    assert.match(fareBarEl.innerHTML, /id="j-fare-select"/);
    const applyFare = sandbox.applyJourneyInlineFare as (f: number) => Promise<void>;
    await applyFare(209);
    assert.equal((sandbox.__JourneyState as { targetFare: number | null }).targetFare, 209);

    state.goalEditorOpen = true;
    renderBar();
    assert.equal(editorEl.classList.contains('hidden'), false, '＋目的駅を設定タップ時はフォームが展開されること');
    assert.equal(goalBarEl.classList.contains('hidden'), false);
    assert.equal(cancelBtn.classList.contains('hidden'), false, '未設定から開いたフォームも閉じるボタンで閉じられること');
    assert.match(legsEl.innerHTML, /✕ 入力を閉じる/);

    await setGoal({ id: 'jre_yokohama', name: '横浜' });
    assert.equal(editorEl.classList.contains('hidden'), true);
    assert.match(legsEl.innerHTML, /data-journey-action="open-goal-editor"/);
    assert.match(legsEl.innerHTML, /data-journey-action="clear-goal"/);

    state.goalEditorOpen = true;
    renderBar();
    assert.equal(editorEl.classList.contains('hidden'), false);
    assert.equal(cancelBtn.classList.contains('hidden'), false);
    const jGoalEl = els.get('j-goal')!;
    jGoalEl.value = '';
    for (const fn of jGoalEl.listeners.input || []) fn({});
    assert.equal(state.goalStation?.id, 'jre_yokohama', '変更モード中に入力クリアしても目的駅は維持されること');

    await appendHop('jre_shinagawa', '品川', { fare: 178, autoAdvance: false });
    assert.match(footerEl.innerHTML, /行程をクリア/);
    assert.doesNotMatch(footerEl.innerHTML, /✕ クリア/);

    state.collapsed = true;
    renderBar();
    assert.equal(bodyEl.classList.contains('hidden'), true);
    assert.match(headerEl.innerHTML, /開く ▾/);
    assert.match(headerEl.innerHTML, /🏁 横浜/);

    state.collapsed = false;
    renderBar();
    assert.equal(bodyEl.classList.contains('hidden'), false);

    clearDraft();
    assert.equal(state.legs.length, 0);
    assert.equal(state.goalStation?.id, 'jre_yokohama', '行程クリアで目的駅は消えないこと');

    await appendHop('jre_shinagawa', '品川', { fare: 178, autoAdvance: false });
    await clearGoal();
    assert.equal(state.goalStation, null);
    assert.equal(state.legs.length, 1, '目的駅解除で組み立て済み区間は消えないこと');
  });

  it('目的駅の頻用駅バー(#j-freq-goals)が共用履歴を表示し、0区間目の発駅一致チップに発駅タグを付ける', async () => {
    const { sandbox, els, usageCalls } = createPhase1E4Sandbox({ initialOrigin: '東京' });
    const freqBar = els.get('j-freq-goals')!;
    assert.equal(freqBar.classList.contains('hidden'), false);
    assert.match(freqBar.innerHTML, /よく使う駅:/);
    assert.match(freqBar.innerHTML, /is-same-origin-chip/);
    assert.match(freqBar.innerHTML, /発駅/);
    assert.match(freqBar.innerHTML, /data-freq-goal-name="横浜"/);

    const clickHandlers = freqBar.listeners.click || [];
    assert.ok(clickHandlers.length >= 1);
    const fakeBtn = {
      closest: (sel: string) => (sel === '[data-freq-goal-name]' ? fakeBtn : null),
      getAttribute: (attr: string) => (attr === 'data-freq-goal-id' ? 'jre_yokohama' : (attr === 'data-freq-goal-name' ? '横浜' : '')),
    };
    await clickHandlers[0]({ target: fakeBtn });

    const state = sandbox.__JourneyState as { goalStation: { id: string; name: string } | null };
    assert.equal(state.goalStation?.id, 'jre_yokohama');
    assert.equal(usageCalls.some((u) => u.id === 'jre_yokohama' && u.isOrigin === true), true);
  });

  it('レンダリングされたインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.doesNotThrow(() => new Function(script));
  });
});
