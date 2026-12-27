import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { JOURNEY_PLANS_SCRIPT } from '../src/ui/scripts/journey_plans.ts';

function makeFakeElement(id: string) {
  const classes = new Set<string>();
  const attrs = new Map<string, string>();
  let rectBottom = 120;
  let rectHeight = 220;
  return {
    id,
    value: '',
    innerHTML: '',
    textContent: '',
    scrollLeft: 0,
    scrollWidth: 600,
    clientWidth: 320,
    dataset: {} as Record<string, string>,
    classList: {
      add: (...cs: string[]) => cs.forEach((c) => classes.add(c)),
      remove: (...cs: string[]) => cs.forEach((c) => classes.delete(c)),
      toggle: (c: string, force?: boolean) => {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
          return classes.has(c);
        }
        if (force) classes.add(c);
        else classes.delete(c);
        return force;
      },
      contains: (c: string) => classes.has(c),
    },
    setAttribute: (k: string, v: string) => attrs.set(k, String(v)),
    getAttribute: (k: string) => attrs.get(k) ?? null,
    getBoundingClientRect: () => ({ top: rectBottom - rectHeight, bottom: rectBottom, height: rectHeight }),
    __setRect: (bottom: number, height = 220) => {
      rectBottom = bottom;
      rectHeight = height;
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    focus: () => {},
    scrollIntoView: () => {},
  };
}

function createPhase1FSandbox() {
  const els: Record<string, ReturnType<typeof makeFakeElement>> = {
    'journey-builder-bar': makeFakeElement('journey-builder-bar'),
    'journey-builder-header': makeFakeElement('journey-builder-header'),
    'journey-builder-body': makeFakeElement('journey-builder-body'),
    'journey-legs-region': makeFakeElement('journey-legs-region'),
    'journey-fare-bar': makeFakeElement('journey-fare-bar'),
    'journey-goal-bar': makeFakeElement('journey-goal-bar'),
    'journey-goal-editor': makeFakeElement('journey-goal-editor'),
    'journey-goal-editor-label': makeFakeElement('journey-goal-editor-label'),
    'journey-corridor-bar': makeFakeElement('journey-corridor-bar'),
    'journey-goal-meta': makeFakeElement('journey-goal-meta'),
    'journey-footer-region': makeFakeElement('journey-footer-region'),
    'journey-mini-dock': makeFakeElement('journey-mini-dock'),
    'saved-plans-shell': makeFakeElement('saved-plans-shell'),
    'r-from': makeFakeElement('r-from'),
    'j-goal': makeFakeElement('j-goal'),
    's-from': makeFakeElement('s-from'),
    's-to': makeFakeElement('s-to'),
  };
  els['journey-mini-dock'].classList.add('hidden');
  els['r-from'].value = '東京';

  const bodyClasses = new Set<string>();
  const stations: Record<string, { id: string; name: string }> = {
    '東京': { id: 'jre_tokyo', name: '東京' },
    '品川': { id: 'jre_shinagawa', name: '品川' },
    '川崎': { id: 'jre_kawasaki', name: '川崎' },
    '横浜': { id: 'jre_yokohama', name: '横浜' },
    '戸塚': { id: 'jre_totsuka', name: '戸塚' },
    '小田原': { id: 'jre_odawara', name: '小田原' },
  };
  const apiCalls: string[] = [];

  const appState: Record<string, unknown> = {
    currentTab: 'reachable',
    lastReachableFare: 178,
    selectedReachableFare: 178,
    splitMustStops: [],
    maxStops: 2,
  };

  const sandbox: Record<string, unknown> = {
    console,
    URLSearchParams,
    Map,
    Set,
    Math,
    Number,
    String,
    Array,
    Object,
    JSON,
    Date,
    Boolean,
    AppState: appState,
    window: {
      addEventListener: () => {},
      innerWidth: 390,
    },
    document: {
      body: {
        classList: {
          toggle: (c: string, f?: boolean) => (f ? bodyClasses.add(c) : bodyClasses.delete(c)),
          contains: (c: string) => bodyClasses.has(c),
        },
      },
      getElementById: (id: string) => els[id] || null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
    },
    escapeHtml: (v: unknown) => String(v ?? ''),
    readStorage: (_k: string, d: string) => d,
    writeStorage: () => {},
    removeStorage: () => {},
    findStationByInputValue: (val: string) => stations[String(val || '').trim()] || null,
    getMaxSplitMustStopsLimit: () => 3,
    apiGet: async (url: string) => {
      apiCalls.push(url);
      if (url.startsWith('/api/split?')) {
        const qs = new URLSearchParams(url.split('?')[1]);
        const from = qs.get('from');
        const to = qs.get('to');
        if (from === 'jre_kawasaki' && to === 'jre_odawara') {
          return {
            directFare: 1166,
            candidates: [
              {
                total_split_fare: 950,
                target_hits: 2,
                legs: [
                  { from_station_id: 'jre_kawasaki', from_station_name: '川崎', to_station_id: 'jre_yokohama', to_station_name: '横浜', fare: 178 },
                  { from_station_id: 'jre_yokohama', from_station_name: '横浜', to_station_id: 'jre_odawara', to_station_name: '小田原', fare: 772 },
                ],
              },
            ],
          };
        }
        if (from === 'jre_tokyo' && to === 'jre_yokohama') {
          return {
            directFare: 483,
            candidates: [
              {
                total_split_fare: 356,
                target_hits: 2,
                legs: [
                  { from_station_id: 'jre_tokyo', from_station_name: '東京', to_station_id: 'jre_kawasaki', to_station_name: '川崎', fare: 178 },
                  { from_station_id: 'jre_kawasaki', from_station_name: '川崎', to_station_id: 'jre_yokohama', to_station_name: '横浜', fare: 178 },
                ],
              },
            ],
          };
        }
      }
      if (url.startsWith('/api/fares/zone-map?')) {
        return { ok: true, station_fares: { jre_odawara: 772, jre_yokohama: 483 } };
      }
      return { ok: true, candidates: [] };
    },
  };

  vm.createContext(sandbox);
  vm.runInContext(
    JOURNEY_PLANS_SCRIPT +
      ';\nthis.__JourneyState = JourneyState;\n' +
      'this.__syncJourneyMiniDockVisibility = syncJourneyMiniDockVisibility;\n' +
      'this.__openJourneyMiniSplit = openJourneyMiniSplit;\n' +
      'this.__applyJourneyMiniSplitCandidate = applyJourneyMiniSplitCandidate;\n' +
      'this.__finishJourneyDirectToGoal = finishJourneyDirectToGoal;\n' +
      'this.__renderJourneyBuilderBar = renderJourneyBuilderBar;\n',
    sandbox
  );

  return { sandbox, els, appState, apiCalls, bodyClasses };
}

describe('Phase 1F 回帰テスト（iPhoneスクロール解放・ミニドック・残目安分割合体・直行ゴール・1区間分割）', () => {
  it('HTML/CSSにミニドック・モバイル展開時非sticky・1区間横スクロール・ミニ分割パネルが含まれJS構文エラーゼロである', () => {
    const html = renderAppHtml();
    assert.match(html, /id="journey-mini-dock"/);
    assert.match(html, /\.journey-builder-bar:not\(\.is-collapsed\)\s*\{\s*position:\s*static;/);
    assert.match(html, /\.journey-route-stage\.has-legs\s*\{[\s\S]*?overflow-x:\s*auto;/);
    assert.match(html, /\.journey-mini-split-panel\s*\{/);
    assert.match(html, /data-journey-action="mini-split-remaining"/);
    assert.match(html, /data-journey-action="mini-split-leg"/);
    const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    assert.ok(scriptMatches.length > 0);
    for (const m of scriptMatches) {
      new Function(m[1]);
    }
  });

  it('ミニドックは展開中かつ画面上端を通過した時だけ表示され、畳み時や分割タブでは非表示になる', () => {
    const { sandbox, els, appState, bodyClasses } = createPhase1FSandbox();
    const state = sandbox.__JourneyState as { collapsed: boolean };
    const syncDock = sandbox.__syncJourneyMiniDockVisibility as () => void;
    const renderBar = sandbox.__renderJourneyBuilderBar as () => void;

    els['journey-builder-bar'].__setRect(-40, 200);
    syncDock();
    assert.equal(els['journey-mini-dock'].classList.contains('hidden'), true);

    state.collapsed = false;
    els['journey-builder-bar'].__setRect(180, 260);
    renderBar();
    assert.equal(els['journey-mini-dock'].classList.contains('hidden'), true);

    els['journey-builder-bar'].__setRect(10, 260);
    syncDock();
    assert.equal(els['journey-mini-dock'].classList.contains('hidden'), false);
    assert.equal(bodyClasses.has('has-journey-mini-dock'), true);

    appState.currentTab = 'split';
    syncDock();
    assert.equal(els['journey-mini-dock'].classList.contains('hidden'), true);
    assert.equal(bodyClasses.has('has-journey-mini-dock'), false);
  });

  it('残目安タップで残り区間分割提案を取得し、1タップ合体で目的駅まで自動完成できる（案A）', async () => {
    const { sandbox, els, apiCalls } = createPhase1FSandbox();
    const state = sandbox.__JourneyState as {
      collapsed: boolean;
      goalStation: { id: string; name: string } | null;
      goalReached: boolean;
      legs: Array<{ from_station_id: string; to_station_id: string; fare: number }>;
    };
    const openMini = sandbox.__openJourneyMiniSplit as (o: Record<string, unknown>) => Promise<boolean>;
    const applyMini = sandbox.__applyJourneyMiniSplitCandidate as (idx: number) => Promise<boolean>;
    const renderBar = sandbox.__renderJourneyBuilderBar as () => void;

    state.collapsed = false;
    state.goalStation = { id: 'jre_odawara', name: '小田原' };
    state.legs = [
      { from_station_id: 'jre_tokyo', to_station_id: 'jre_kawasaki', fare: 318 } as never,
    ];
    (state.legs[0] as unknown as Record<string, unknown>).from_station_name = '東京';
    (state.legs[0] as unknown as Record<string, unknown>).to_station_name = '川崎';

    // 1区間選択済みの実描画ステージ上にクリック可能な残目安ボタンが出力されること
    renderBar();
    assert.match(
      els['journey-legs-region'].innerHTML,
      /<button[^>]+class="journey-ghost-pill is-actionable"[^>]+data-journey-action="mini-split-remaining"[^>]*>/
    );

    const ok = await openMini({ mode: 'remaining' });
    assert.equal(ok, true);
    assert.ok(apiCalls.some((u) => u.includes('from=jre_kawasaki') && u.includes('to=jre_odawara')));
    assert.match(els['journey-footer-region'].innerHTML, /残り区間の分割提案/);
    assert.match(els['journey-footer-region'].innerHTML, /この続きを行程に合体/);
    assert.match(els['journey-footer-region'].innerHTML, /直行でゴール確定/);

    const applied = await applyMini(0);
    assert.equal(applied, true);
    assert.equal(state.legs.length, 3);
    assert.equal(state.legs[2].to_station_id, 'jre_odawara');
    assert.equal(state.goalReached, true);
  });

  it('直行でゴール確定（案C）と1区間ブレイクダウン分割置換（案D）が正しく動作する', async () => {
    const { sandbox } = createPhase1FSandbox();
    const state = sandbox.__JourneyState as {
      collapsed: boolean;
      goalStation: { id: string; name: string } | null;
      goalReached: boolean;
      legs: Array<{ from_station_id: string; from_station_name: string; to_station_id: string; to_station_name: string; fare: number }>;
    };
    const openMini = sandbox.__openJourneyMiniSplit as (o: Record<string, unknown>) => Promise<boolean>;
    const applyMini = sandbox.__applyJourneyMiniSplitCandidate as (idx: number) => Promise<boolean>;
    const directFinish = sandbox.__finishJourneyDirectToGoal as () => Promise<boolean>;

    state.collapsed = false;
    state.legs = [
      { from_station_id: 'jre_tokyo', from_station_name: '東京', to_station_id: 'jre_yokohama', to_station_name: '横浜', fare: 483 },
      { from_station_id: 'jre_yokohama', from_station_name: '横浜', to_station_id: 'jre_totsuka', to_station_name: '戸塚', fare: 230 },
    ];
    const okLeg = await openMini({ mode: 'leg', legIndex: 0 });
    assert.equal(okLeg, true);
    const appliedLeg = await applyMini(0);
    assert.equal(appliedLeg, true);
    assert.equal(state.legs.length, 3);
    assert.equal(state.legs[0].to_station_id, 'jre_kawasaki');
    assert.equal(state.legs[1].to_station_id, 'jre_yokohama');
    assert.equal(state.legs[2].to_station_id, 'jre_totsuka', '後続区間が維持されること');

    state.goalStation = { id: 'jre_odawara', name: '小田原' };
    state.goalReached = false;
    const finished = await directFinish();
    assert.equal(finished, true);
    assert.equal(state.legs[state.legs.length - 1].to_station_id, 'jre_odawara');
    assert.equal(state.goalReached, true);
  });
});
