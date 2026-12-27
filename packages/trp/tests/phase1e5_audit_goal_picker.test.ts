import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { STATION_PICKER_SCRIPT } from '../src/ui/scripts/station_picker.ts';
import { JOURNEY_PLANS_SCRIPT } from '../src/ui/scripts/journey_plans.ts';

function createMiniDom(isMobileInitial: boolean) {
  let isMobile = isMobileInitial;
  const byId = new Map<string, any>();

  class ClassList {
    set = new Set<string>();
    constructor(initial = '') {
      initial.split(/\s+/).filter(Boolean).forEach((c) => this.set.add(c));
    }
    add(...cls: string[]) { cls.forEach((c) => c && this.set.add(c)); }
    remove(...cls: string[]) { cls.forEach((c) => this.set.delete(c)); }
    toggle(c: string, force?: boolean) {
      if (force === undefined) {
        if (this.set.has(c)) { this.set.delete(c); return false; }
        this.set.add(c); return true;
      }
      if (force) this.set.add(c); else this.set.delete(c);
      return force;
    }
    contains(c: string) { return this.set.has(c); }
  }

  function makeNode(tagName: string, nodeType = 1, id = '', cls = '') {
    const attrs = new Map<string, string>();
    const listeners = new Map<string, Array<(ev: any) => void>>();
    const node: any = {
      tagName: tagName.toUpperCase(),
      nodeType,
      id,
      value: '',
      disabled: false,
      placeholder: '',
      textContent: '',
      style: {} as Record<string, string>,
      dataset: {} as Record<string, string>,
      classList: new ClassList(cls),
      parentNode: null as any,
      children: [] as any[],
      get parentElement() { return this.parentNode; },
      get className() { return Array.from(this.classList.set).join(' '); },
      set className(v: string) { this.classList = new ClassList(String(v || '')); },
      set innerHTML(v: string) { this._html = String(v || ''); this.children = []; },
      get innerHTML() { return this._html || ''; },
      setAttribute(k: string, v: string) { attrs.set(k, String(v)); if (k === 'id') { this.id = String(v); byId.set(this.id, this); } },
      getAttribute(k: string) { return attrs.has(k) ? attrs.get(k) : null; },
      appendChild(child: any) {
        if (child.parentNode && child.parentNode.children) {
          const i = child.parentNode.children.indexOf(child);
          if (i >= 0) child.parentNode.children.splice(i, 1);
        }
        child.parentNode = this;
        this.children.push(child);
        if (child.id) byId.set(child.id, child);
        return child;
      },
      insertBefore(newChild: any, refChild: any) {
        if (newChild.parentNode && newChild.parentNode.children) {
          const oldIdx = newChild.parentNode.children.indexOf(newChild);
          if (oldIdx >= 0) newChild.parentNode.children.splice(oldIdx, 1);
        }
        newChild.parentNode = this;
        const idx = refChild ? this.children.indexOf(refChild) : -1;
        if (idx >= 0) this.children.splice(idx, 0, newChild);
        else this.children.push(newChild);
        if (newChild.id) byId.set(newChild.id, newChild);
        return newChild;
      },
      removeChild(child: any) {
        const i = this.children.indexOf(child);
        if (i >= 0) this.children.splice(i, 1);
        child.parentNode = null;
        return child;
      },
      remove() {
        if (this.parentNode && typeof this.parentNode.removeChild === 'function') {
          this.parentNode.removeChild(this);
        }
      },
      addEventListener(type: string, fn: (ev: any) => void) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type)!.push(fn);
      },
      dispatchEvent(ev: any) {
        const list = listeners.get(ev.type) || [];
        for (const fn of list) fn(ev);
      },
      focus() { doc.activeElement = this; this.dispatchEvent({ type: 'focus', target: this }); },
      blur() { if (doc.activeElement === this) doc.activeElement = null; },
      closest(sel: string) {
        if (sel.startsWith('.') && this.classList.contains(sel.slice(1))) return this;
        if (sel.startsWith('#') && this.id === sel.slice(1)) return this;
        return this.parentNode && this.parentNode.closest ? this.parentNode.closest(sel) : null;
      },
      querySelector(sel: string): any {
        return walk(this).find((el) => matchesSelector(el, sel)) || null;
      },
      querySelectorAll(sel: string): any[] {
        return walk(this).filter((el) => matchesSelector(el, sel));
      }
    };
    if (id) byId.set(id, node);
    return node;
  }

  function walk(root: any): any[] {
    const out: any[] = [];
    for (const ch of root.children || []) {
      if (ch.nodeType === 1) out.push(ch);
      out.push(...walk(ch));
    }
    return out;
  }

  function matchesSingle(el: any, part: string): boolean {
    if (!el || el.nodeType !== 1) return false;
    const notHidden = part.includes(':not(.hidden)');
    const clean = part.replace(':not(.hidden)', '').trim();
    if (notHidden && el.classList.contains('hidden')) return false;
    const classes = clean.split('.').filter(Boolean);
    return classes.every((c) => el.classList.contains(c));
  }

  function matchesSelector(el: any, sel: string): boolean {
    return sel.split(',').some((p) => matchesSingle(el, p.trim()));
  }

  const body = makeNode('body');
  const doc: any = {
    body,
    activeElement: null,
    documentElement: { clientWidth: 375 },
    getElementById: (id: string) => byId.get(id) || null,
    createElement: (tag: string) => makeNode(tag, 1),
    createComment: (txt: string) => {
      const comment: any = {
        nodeType: 8,
        textContent: txt,
        parentNode: null,
        remove() {
          if (this.parentNode && typeof this.parentNode.removeChild === 'function') {
            this.parentNode.removeChild(this);
          }
        }
      };
      return comment;
    },
    querySelector: (sel: string) => body.querySelector(sel),
    querySelectorAll: (sel: string) => body.querySelectorAll(sel),
    addEventListener: () => {}
  };

  const winListeners = new Map<string, Array<() => void>>();
  const win: any = {
    innerWidth: 375,
    innerHeight: 667,
    visualViewport: { offsetTop: 0, height: 667, addEventListener: () => {} },
    matchMedia: (q: string) => ({ matches: q.includes('640px') ? isMobile : false }),
    addEventListener: (t: string, fn: () => void) => {
      if (!winListeners.has(t)) winListeners.set(t, []);
      winListeners.get(t)!.push(fn);
    },
    setMobile(flag: boolean) {
      isMobile = flag;
      (winListeners.get('resize') || []).forEach((fn) => fn());
    }
  };

  return { doc, win, makeNode };
}

describe('Phase 1E-5 監査改修回帰テスト（モバイルシートポータル・目的駅かな入力・重複/死にコード撤廃）', () => {
  it('HTML/CSSが統一仕様を満たし、インラインwidth:100%・!important衝突・死にコードが撤廃されている', () => {
    const html = renderAppHtml();
    assert.match(html, /<div class="input-wrap ac-wrap">[\s\S]*?<input id="j-goal"/);
    assert.match(html, /id="btn-j-goal-kana"[^>]*aria-expanded="false"[^>]*aria-controls="kp-j-goal"[^>]*>50音<\/button>/);
    assert.doesNotMatch(html, /id="kp-j-goal"[^>]*style="width:100%;"/);
    assert.doesNotMatch(html, /\.journey-goal-clear-btn\s*\{/);
    assert.doesNotMatch(html, /closest\('#btn-j-goal-clear'\)/);
    assert.match(html, /function portalSheetToBody\(/);
    assert.match(html, /function restoreSheetFromBody\(/);
    assert.match(html, /function buildMergedFrequentStations\(/);
    assert.match(html, /function shouldRecordAsOriginUsage\(/);
  });

  it('モバイル幅で目的駅の50音/オートコンプリートがdocument.bodyへポータル移設され、閉鎖・PC幅切替で元親へ復元される', async () => {
    const { doc, win, makeNode } = createMiniDom(true);
    const builderBar = makeNode('section', 1, 'journey-builder-bar', 'journey-builder-bar');
    const goalEditor = makeNode('div', 1, 'journey-goal-editor', 'journey-goal-editor');
    const inputWrap = makeNode('div', 1, '', 'input-wrap ac-wrap');
    const jGoal = makeNode('input', 1, 'j-goal', 'journey-goal-input');
    const acGoal = makeNode('div', 1, 'ac-j-goal', 'ac-dropdown hidden');
    const btnKana = makeNode('button', 1, 'btn-j-goal-kana', 'journey-goal-kana-btn');
    const kpGoal = makeNode('div', 1, 'kp-j-goal', 'kana-picker hidden');

    inputWrap.appendChild(jGoal);
    inputWrap.appendChild(acGoal);
    goalEditor.appendChild(inputWrap);
    goalEditor.appendChild(btnKana);
    goalEditor.appendChild(kpGoal);
    builderBar.appendChild(goalEditor);
    doc.body.appendChild(builderBar);

    const stList = [
      { id: 'S_CHIBA', name: '千葉', kana: 'ちば' },
      { id: 'S_CHIBAMINATO', name: '千葉みなと', kana: 'ちばみなと' }
    ];
    const ctx: any = {
      document: doc,
      window: win,
      navigator: {},
      setTimeout,
      clearTimeout,
      AppState: { acGroupByLine: false, acSectionStates: { pinned: true, history: true, quick: true }, quickChipStyle: 'dots' },
      StationRegistry: {
        loaded: true,
        allStations: stList,
        byId: new Map(stList.map((s) => [s.id, s])),
        byNormName: new Map(stList.map((s) => [s.name, s]))
      },
      PinnedOriginsFav: { getMaxItems: () => 5, isAtLimit: () => false, getKey: (x: any) => x.name, getSortMode: () => 'manual', isReordering: () => false },
      SortableUI: { supportsPointerDrag: () => false, renderSortSelectHtml: () => '', renderReorderToggleHtml: () => '', renderItemMoveControlsHtml: () => '', bindSortSelect: () => {}, bindReorderToggle: () => {}, attachReorderHandlers: () => {} },
      RankingUnlockPolicy: { getMaxPinnedOrigins: () => 5 },
      normalizeStationKey: (v: string) => String(v || '').trim(),
      toHiragana: (v: string) => String(v || ''),
      escapeHtml: (v: string) => String(v || ''),
      findStationByInputValue: (v: string) => stList.find((s) => s.name === v || s.kana === v) || null,
      ensureStationsLoaded: async () => {},
      getPrimaryLineColor: () => '#0b6e4f',
      getLineColor: () => '#0b6e4f',
      getOrderedStationLines: () => [],
      shortLineName: (x: string) => x,
      formatLinesLabel: () => '総武線',
      groupStationsByPreferredLine: (arr: any[]) => [['総武線', arr]],
      classifyRouteArea: () => 'CAPITAL',
      loadPinnedOrigins: () => [],
      loadStationUsage: () => ({}),
      getFrequentOrigins: () => [],
      getRecentStationHistory: () => [],
      resolveStoredStation: (x: any) => x,
      isPinnedOrigin: () => false,
      togglePinnedOrigin: () => {},
      loadAcSectionStates: () => ({ pinned: true, history: true, quick: true }),
      saveAcSectionStates: () => {},
      loadQuickChipStyle: () => 'dots',
      saveQuickChipStyle: () => {},
      savePickerGroupByLine: () => {},
      isHistoryEnabled: () => true,
      setHistoryEnabled: () => {},
      clearStationUsage: () => {},
      getStorageIssue: () => '',
      syncRouteMapToStation: () => {},
      renderRouteMap: () => {},
      recordStationUsage: () => {},
      syncSplitOriginGuard: () => {},
      syncReachableFares: async () => {},
      syncSplitFares: async () => {},
      normalizeNearestStation: (x: any) => x,
      apiGet: async () => ({ stations: [] })
    };

    vm.runInNewContext(STATION_PICKER_SCRIPT + '\nthis.__KanaPickerControllers = KanaPickerControllers;\nthis.__AutocompleteControllers = AutocompleteControllers;', ctx);
    ctx.setupKanaPicker('j-goal', 'btn-j-goal-kana', 'kp-j-goal', () => {}, '.st-stop.selected-to');
    ctx.setupAutocomplete('j-goal', 'ac-j-goal', () => {}, '.st-stop.selected-to');

    btnKana.dispatchEvent({ type: 'click', target: btnKana, preventDefault() {}, stopPropagation() {} });
    assert.equal(kpGoal.parentNode, doc.body);
    assert.equal(kpGoal.classList.contains('is-sheet-open'), true);
    const bd = doc.getElementById('trp-picker-sheet-backdrop');
    assert.ok(bd);
    assert.equal(bd.classList.contains('hidden'), false);

    ctx.__KanaPickerControllers.get('j-goal').close();
    assert.equal(kpGoal.parentNode, goalEditor);
    assert.equal(kpGoal.classList.contains('is-sheet-open'), false);
    assert.equal(bd.classList.contains('hidden'), true);

    jGoal.focus();
    assert.equal(acGoal.parentNode, doc.body);
    assert.equal(acGoal.classList.contains('is-sheet-open'), true);
    win.setMobile(false);
    assert.equal(acGoal.parentNode, inputWrap);
    assert.equal(acGoal.classList.contains('is-sheet-open'), false);
  });

  it('onJourneyGoalPicked(false)はかな入力途中や検索クリアでエディタ/シートを強制閉鎖せず、明示選択(true)のみ確定・解除する', async () => {
    const { doc, win, makeNode } = createMiniDom(true);
    const jGoal = makeNode('input', 1, 'j-goal');
    doc.body.appendChild(jGoal);
    let closeCalls = 0;

    const stList = [
      { id: 'S_YOKOHAMA', name: '横浜', kana: 'よこはま' },
      { id: 'S_CHIBA', name: '千葉', kana: 'ちば' },
      { id: 'S_CHIBAMINATO', name: '千葉みなと', kana: 'ちばみなと' }
    ];
    const storage = new Map<string, string>();
    const ctx: any = {
      document: doc,
      window: win,
      localStorage: {
        getItem: (k: string) => (storage.has(k) ? storage.get(k) : null),
        setItem: (k: string, v: string) => storage.set(k, String(v)),
        removeItem: (k: string) => storage.delete(k)
      },
      setTimeout,
      clearTimeout,
      AppState: { currentTab: 'reachable', lastSearchMode: '' },
      StationRegistry: { loaded: true, allStations: stList, byId: new Map(stList.map((s) => [s.id, s])) },
      KanaPickerControllers: new Map([['j-goal', { close: () => { closeCalls += 1; } }]]),
      AutocompleteControllers: new Map([['j-goal', { close: () => { closeCalls += 1; } }]]),
      escapeHtml: (v: string) => String(v || ''),
      findStationByInputValue: (v: string) => stList.find((s) => s.name === v || s.kana === v) || null,
      resolveStation: async (v: string) => stList.find((s) => s.name === v || s.kana === v) || null,
      apiGet: async () => ({ ok: false }),
      getPrimaryLineColor: () => '#0b6e4f',
      formatLinesLabel: () => '',
      renderRouteMap: () => {},
      renderReachableResults: () => {},
      syncAllAcControls: () => {},
      renderFrequentOriginsChips: () => {},
      recordStationUsage: () => {}
    };

    vm.runInNewContext(JOURNEY_PLANS_SCRIPT + '\nthis.__JourneyState = JourneyState;', ctx);
    ctx.__JourneyState.goalStation = { id: 'S_YOKOHAMA', name: '横浜' };
    ctx.__JourneyState.goalEditorOpen = true;

    jGoal.value = '';
    await ctx.onJourneyGoalPicked(false);
    assert.equal(ctx.__JourneyState.goalStation.id, 'S_YOKOHAMA');
    assert.equal(ctx.__JourneyState.goalEditorOpen, true);
    assert.equal(closeCalls, 0);

    jGoal.value = 'ちば';
    await ctx.onJourneyGoalPicked(false);
    assert.equal(ctx.__JourneyState.goalStation.id, 'S_YOKOHAMA');
    assert.equal(ctx.__JourneyState.goalEditorOpen, true);
    assert.equal(closeCalls, 0);

    jGoal.value = '千葉みなと';
    await ctx.onJourneyGoalPicked(true);
    assert.equal(ctx.__JourneyState.goalStation.id, 'S_CHIBAMINATO');
    assert.equal(ctx.__JourneyState.goalEditorOpen, false);
    assert.ok(closeCalls > 0);

    jGoal.value = '';
    await ctx.onJourneyGoalPicked(true);
    assert.equal(ctx.__JourneyState.goalStation, null);
  });

  it('改修後のインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const html = renderAppHtml();
    const m = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(m && m[1]);
    assert.doesNotThrow(() => new vm.Script(m[1]));
  });
});
