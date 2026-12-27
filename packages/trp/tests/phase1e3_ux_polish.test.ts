import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { JOURNEY_PLANS_SCRIPT } from '../src/ui/scripts/journey_plans.ts';
import { ROUTEMAP_SCRIPT } from '../src/ui/scripts/routemap.ts';
import { STATION_PICKER_SCRIPT } from '../src/ui/scripts/station_picker.ts';
import { BOOTSTRAP_SCRIPT } from '../src/ui/scripts/bootstrap.ts';

function extractInlineScript(html: string): string {
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m, 'インライン<script>が存在すること');
  return m[1];
}

interface MockEl {
  id: string;
  value: string;
  innerHTML: string;
  classList: {
    _set: Set<string>;
    add: (...cls: string[]) => void;
    remove: (...cls: string[]) => void;
    toggle: (cls: string, force?: boolean) => void;
    contains: (cls: string) => boolean;
  };
  querySelector: () => null;
  querySelectorAll: () => never[];
  addEventListener: () => void;
  focus: () => void;
  scrollIntoView: () => void;
  offsetWidth: number;
}

function makeMockEl(id: string, initialValue = ''): MockEl {
  const set = new Set<string>();
  return {
    id,
    value: initialValue,
    innerHTML: '',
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
    addEventListener: () => {},
    focus: () => {},
    scrollIntoView: () => {},
  };
}

function createPhase1E3Sandbox(initialOrigin = '東京') {
  const els = new Map<string, MockEl>();
  for (const id of [
    'r-from',
    'r-from-goal-warn',
    's-from',
    's-to',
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
    'journey-footer-region',
    'saved-plans-shell',
  ]) {
    els.set(id, makeMockEl(id, id === 'r-from' ? initialOrigin : ''));
  }

  const stationsByName = new Map<string, { id: string; name: string }>([
    ['東京', { id: 'jre_tokyo', name: '東京' }],
    ['品川', { id: 'jre_shinagawa', name: '品川' }],
    ['川崎', { id: 'jre_kawasaki', name: '川崎' }],
    ['横浜', { id: 'jre_yokohama', name: '横浜' }],
    ['小田原', { id: 'jre_odawara', name: '小田原' }],
  ]);

  const splitCalls: Array<{
    tab?: string;
    from?: string;
    to?: string;
    targetFare?: unknown;
    mustStops?: Array<{ id: string; name: string }>;
    originGuarded?: boolean;
    searched?: boolean;
  }> = [];
  let curSplitCall: {
    tab?: string;
    from?: string;
    to?: string;
    targetFare?: unknown;
    mustStops?: Array<{ id: string; name: string }>;
    originGuarded?: boolean;
    searched?: boolean;
  } = {};

  const appState: Record<string, unknown> = {
    currentTab: 'reachable',
    lastSearchMode: 'reachable',
    lastReachableFromId: initialOrigin ? 'jre_tokyo' : '',
    lastReachableFromName: initialOrigin,
    lastReachableFare: 209,
    splitMustStops: [],
    maxStops: 2,
    routeFareStationId: '',
    routeFareMapByStationId: new Map<string, number>(),
  };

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
    localStorage: {
      _map: new Map<string, string>(),
      getItem(k: string) {
        return this._map.get(k) ?? null;
      },
      setItem(k: string, v: string) {
        this._map.set(k, String(v));
      },
      removeItem(k: string) {
        this._map.delete(k);
      },
    },
    document: {
      getElementById: (id: string) => els.get(id) ?? null,
      addEventListener: () => {},
      activeElement: null,
    },
    AppState: appState,
    escapeHtml: (s: unknown) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;'),
    findStationByInputValue: (val: string) => stationsByName.get(String(val || '').trim()) ?? null,
    apiGet: async (url: string) => {
      if (url.startsWith('/api/corridor')) {
        const q = new URL('http://localhost' + url).searchParams;
        const from = q.get('from') || '';
        const goal = q.get('goal') || '';
        if (from === goal) {
          return { ok: false, reason: 'same_station', from, goal, direct_km: 0, direct_fare: null, stations: {} };
        }
        return {
          ok: true,
          from,
          goal,
          direct_km: 28.8,
          direct_fare: 483,
          stations: {
            jre_shinagawa: { remaining_fare: 318, detour_ratio: 1.0, is_forward: true },
            jre_yokohama: { remaining_fare: 0, detour_ratio: 1.0, is_forward: true },
          },
        };
      }
      return {};
    },
    getMaxSplitMustStopsLimit: () => 3,
    setSplitMaxStopsUi: (n: number) => {
      appState.maxStops = n;
    },
    renderSplitMustStopChips: () => {},
    sanitizeSplitMustStopsAgainstEndpoints: () => {},
    clearSplitTargetSelection: () => {},
    syncAllAcControls: () => {},
    renderReachableResults: () => {},
    renderRouteMap: () => {},
    switchTab: (tab: string) => {
      curSplitCall = { tab };
      appState.currentTab = tab;
    },
    syncSplitFares: async (_force: boolean, opts?: { initialTargetFare?: unknown }) => {
      curSplitCall.from = els.get('s-from')?.value;
      curSplitCall.to = els.get('s-to')?.value;
      curSplitCall.targetFare = opts?.initialTargetFare ?? null;
      curSplitCall.mustStops = Array.isArray(appState.splitMustStops)
        ? Array.from(appState.splitMustStops as Array<{ id: string; name: string }>, (x) => ({ id: String(x.id), name: String(x.name) }))
        : [];
    },
    syncSplitOriginGuard: () => {
      curSplitCall.originGuarded = true;
    },
    runSplitSearch: async () => {
      curSplitCall.searched = true;
      splitCalls.push({ ...curSplitCall });
    },
    syncReachableFares: async () => {},
    loadReachableStations: async () => {},
  };

  vm.runInNewContext(
    JOURNEY_PLANS_SCRIPT + '\n;this.__JourneyState = JourneyState;',
    sandbox
  );

  return { sandbox, els, appState, splitCalls };
}

describe('Phase 1E-3 UX 仕上げ回帰テスト（同駅警告波及・ゴースト終端・3択ヘルプ・分割引き継ぎ）', () => {
  it('HTMLに必要なDOM・クラス・ヘルパーが出力され、他タブ汚染や「ゾロ目」文言が残っていない', () => {
    const html = renderAppHtml();
    assert.match(html, /id="r-from-goal-warn"/);
    assert.match(html, /data-goal-ghost="1"/);
    assert.match(html, /corridor-active-strip/);
    assert.match(html, /corridor-hint-help/);
    assert.match(html, /getActiveGoalStationSafe/);
    assert.match(html, /getReachableOriginStationBadge/);
    assert.match(html, /syncSameStationNotice/);
    assert.match(html, /getJourneyCarryableViaStations/);
    assert.doesNotMatch(html, /ゾロ目/, '画面文言に「ゾロ目」を使わず「同一運賃」に統一すること');

    // 分割タブのオートコンプリート／50音には originPickerOpts / goalPickerOpts を渡さないこと
    assert.match(BOOTSTRAP_SCRIPT, /setupAutocomplete\('r-from',\s*'ac-r-from',\s*onReachableFromPicked,\s*'\.st-stop\.selected-from',\s*originPickerOpts\)/);
    assert.match(BOOTSTRAP_SCRIPT, /setupAutocomplete\('s-from',\s*'ac-s-from',\s*onSplitFromPicked,\s*'\.st-stop\.selected-from'\);/);
    assert.match(BOOTSTRAP_SCRIPT, /setupAutocomplete\('s-to',\s*'ac-s-to',\s*onSplitToPicked,\s*'\.st-stop\.selected-to'\);/);
    assert.match(BOOTSTRAP_SCRIPT, /setupAutocomplete\('s-must-stop-input',\s*'ac-s-must-stop',\s*onSplitMustStopPicked,\s*'\.st-stop\.selected-via'\);/);
  });

  it('同駅警告（#r-from-goal-warn）は0区間目同駅のみ表示され、ゴール到達時や周回行程では誤発火しない', async () => {
    const { sandbox, els } = createPhase1E3Sandbox('東京');
    const setGoal = sandbox.setJourneyGoalStation as (st: { id: string; name: string }) => Promise<void>;
    const clearGoal = sandbox.clearJourneyGoalStation as () => Promise<void>;
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const getOriginBadge = sandbox.getReachableOriginStationBadge as (id: string) => { label: string; tone: string } | null;

    // 0区間目・発駅＝目的駅 → #r-from-goal-warn 表示 & #r-from 側バッジ付与
    await setGoal({ id: 'jre_tokyo', name: '東京' });
    const warnEl = els.get('r-from-goal-warn')!;
    assert.equal(warnEl.classList.contains('hidden'), false);
    assert.match(warnEl.innerHTML, /発駅と目的駅が同じ「東京」/);
    assert.match(warnEl.innerHTML, /data-journey-action="clear-goal"/);
    assert.equal(getOriginBadge('jre_tokyo')?.label, '🏁 目的駅（同駅）');

    // 1区間進行（東京→品川）で目的駅＝東京（周回行程）→ 0区間目警告は非表示＆発駅バッジも解除
    await appendHop('jre_shinagawa', '品川', { fare: 178 });
    assert.equal(warnEl.classList.contains('hidden'), true);
    assert.equal(getOriginBadge('jre_tokyo'), null);

    // ゴール到達（品川→東京）→ 誤警告は出ない
    await appendHop('jre_tokyo', '東京', { fare: 178 });
    assert.equal(warnEl.classList.contains('hidden'), true);

    await clearGoal();
    assert.equal(warnEl.classList.contains('hidden'), true);
  });

  it('0区間目発駅未指定時のクリック可能プレビューと、1区間以上未到達時のゴースト終端（到達後は非表示）が正しく描画される', async () => {
    const { sandbox, els } = createPhase1E3Sandbox('');
    const setGoal = sandbox.setJourneyGoalStation as (st: { id: string; name: string }) => Promise<void>;
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const state = sandbox.__JourneyState as { goalReached: boolean };

    // 0区間目・発駅未指定
    await setGoal({ id: 'jre_yokohama', name: '横浜' });
    const legsEl = els.get('journey-legs-region')!;
    const footerEl = els.get('journey-footer-region')!;
    assert.match(legsEl.innerHTML, /data-journey-action="focus-origin"/);
    assert.match(legsEl.innerHTML, /📍 出発駅を選択/);
    assert.match(footerEl.innerHTML, /横浜」方向への候補に絞り込まれます/);

    // 発駅セット → 1区間追加（未到達）→ ゴースト終端が描画され、編集属性は付かない
    els.get('r-from')!.value = '東京';
    await appendHop('jre_shinagawa', '品川', { fare: 178 });
    assert.equal(state.goalReached, false);
    assert.match(legsEl.innerHTML, /data-goal-ghost="1"/);
    assert.match(legsEl.innerHTML, /journey-endpoint-panel is-goal is-ghost/);
    assert.match(legsEl.innerHTML, /横浜/);
    assert.doesNotMatch(legsEl.innerHTML, /data-goal-ghost="1"[^>]*data-journey-edit-leg/);

    // 目的駅到達 → ゴースト終端が消えて二重表示にならない
    await appendHop('jre_yokohama', '横浜', { fare: 318 });
    assert.equal(state.goalReached, true);
    assert.doesNotMatch(legsEl.innerHTML, /data-goal-ghost="1"/);
  });

  it('openJourneyInSplitCompare は0区間目・同駅ガード・デフォルト途中駅全引き継ぎ・任意白紙比較・自動折り畳みを正しく制御する', async () => {
    const { sandbox, els, appState, splitCalls } = createPhase1E3Sandbox('東京');
    const setGoal = sandbox.setJourneyGoalStation as (st: { id: string; name: string }) => Promise<void>;
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const openSplit = sandbox.openJourneyInSplitCompare as (opts?: { includeVias?: boolean }) => Promise<void>;
    const state = sandbox.__JourneyState as { statusIsErr: boolean; statusMsg: string };

    // 0区間目・同駅はガードして空走しない
    await setGoal({ id: 'jre_tokyo', name: '東京' });
    await openSplit();
    assert.equal(splitCalls.length, 0);
    assert.equal(state.statusIsErr, true);

    // 0区間目・東京→横浜 → 分割探索へレース安全に引き継ぎ（mustStops空）
    await setGoal({ id: 'jre_yokohama', name: '横浜' });
    await openSplit();
    assert.equal(splitCalls.length, 1);
    assert.equal(splitCalls[0].from, '東京');
    assert.equal(splitCalls[0].to, '横浜');
    assert.equal(splitCalls[0].targetFare, 209);
    assert.deepEqual(splitCalls[0].mustStops, []);
    assert.equal(splitCalls[0].originGuarded, true);
    assert.equal(splitCalls[0].searched, true);

    // 3区間（東京→品川→川崎→横浜、目的駅＝小田原）でデフォルト vs includeVias:true を検証
    appState.currentTab = 'reachable';
    els.get('r-from')!.value = '東京';
    await setGoal({ id: 'jre_odawara', name: '小田原' });
    await appendHop('jre_shinagawa', '品川', { fare: 178 });
    await appendHop('jre_kawasaki', '川崎', { fare: 230 });
    await appendHop('jre_yokohama', '横浜', { fare: 178 });

    await openSplit();
    assert.deepEqual(splitCalls[1].mustStops?.map((s) => s.id), ['jre_shinagawa', 'jre_kawasaki', 'jre_yokohama'], 'デフォルトで目的駅までの組みかけ途中駅すべてを引き継ぐこと');
    assert.equal(splitCalls[1].targetFare, 178);

    assert.equal((sandbox.__JourneyState as { collapsed: boolean }).collapsed, true, '分割比較遷移時はビルダーが自動で畳まれること');

    await openSplit({ includeVias: false });
    assert.deepEqual(splitCalls[2].mustStops, [], 'includeVias:false 指定時は発着のみで白紙比較できること');
  });

  it('JourneyState 未定義の node:vm 単体環境でも ROUTEMAP / STATION_PICKER スクリプトが ReferenceError を起こさず評価できる', () => {
    assert.doesNotThrow(() => new Function(ROUTEMAP_SCRIPT));
    assert.doesNotThrow(() => new Function(STATION_PICKER_SCRIPT));
    const script = extractInlineScript(renderAppHtml());
    assert.doesNotThrow(() => new Function(script));
  });
});
