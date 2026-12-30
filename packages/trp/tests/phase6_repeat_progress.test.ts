import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { CORE_SCRIPT } from '../src/ui/scripts/core.ts';
import { REPEAT_PROGRESS_SCRIPT } from '../src/ui/scripts/repeat_progress.ts';
import { FARES_SCRIPT } from '../src/ui/scripts/fares.ts';
import { SEARCH_RESULTS_SCRIPT } from '../src/ui/scripts/search_results.ts';
import { FAVORITES_SCRIPT } from '../src/ui/scripts/favorites.ts';
import { SORTABLE_LIST_SCRIPT } from '../src/ui/scripts/sortable_list.ts';

function createRepeatVm(initialStorage: Record<string, string> = {}, initialPinned: number[] = []) {
  const store = new Map<string, string>(Object.entries(initialStorage));
  let pinned = [...initialPinned];

  const syncPinnedToAppState = () => {
    const appState = sandbox.__AppState as Record<string, unknown> | undefined;
    if (appState) appState.pinnedFares = [...pinned];
  };

  const sandbox: Record<string, unknown> = {
    console,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    JSON,
    RegExp,
    URL,
    window: {
      location: { pathname: '/trp', search: '', href: 'https://example.com/trp' },
      addEventListener: () => {},
    },
    document: {
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
    },
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => { store.set(k, String(v)); },
      removeItem: (k: string) => { store.delete(k); },
    },
    PinnedFaresFav: {
      getRawItems: () => [...pinned],
      add: (v: number) => {
        if (!pinned.includes(v)) pinned.push(v);
        syncPinnedToAppState();
      },
      remove: (k: string) => {
        const n = Number(k);
        pinned = pinned.filter((x) => x !== n);
        syncPinnedToAppState();
      },
      setAll: (arr: number[]) => {
        pinned = Array.from(arr);
        syncPinnedToAppState();
      },
    },
    setPinnedFareIncluded: (fareVal: number, include: boolean) => {
      if (include) {
        if (!pinned.includes(fareVal)) pinned.push(fareVal);
      } else {
        pinned = pinned.filter((x) => x !== fareVal);
      }
      syncPinnedToAppState();
    },
  };

  vm.createContext(sandbox);
  vm.runInContext(
    CORE_SCRIPT +
      '\n' +
      REPEAT_PROGRESS_SCRIPT +
      '\nthis.__Store = RepeatProgressStore;\nthis.__AppState = AppState;',
    sandbox
  );
  syncPinnedToAppState();

  return {
    Store: sandbox.__Store as Record<string, (...args: any[]) => any>,
    AppState: sandbox.__AppState as Record<string, any>,
    storage: store,
    getPinned: () => [...pinned],
  };
}

describe('Phase 6 Step 1A: リピートポイント乗車回数ストア・優先度・引き継ぎ基盤', () => {
  it('renderAppHtml: REPEAT_PROGRESS_SCRIPT を含めてインラインJS構文エラーゼロ・通信/直接localStorage参照ゼロ', () => {
    const html = renderAppHtml();
    assert.ok(html.includes('const RepeatProgressStore ='), 'RepeatProgressStore がHTMLに含まれること');
    const inlineJs = html.slice(html.indexOf('<script>') + '<script>'.length, html.lastIndexOf('</script>'));
    assert.doesNotThrow(() => new Function(inlineJs), 'インラインJS全体が構文エラーゼロであること');

    assert.ok(!REPEAT_PROGRESS_SCRIPT.includes('localStorage.'), 'repeat_progress.ts に直接 localStorage 参照がないこと');
    assert.ok(!REPEAT_PROGRESS_SCRIPT.includes('fetch('), 'repeat_progress.ts がネットワーク送信を行わないこと');
    assert.ok(!REPEAT_PROGRESS_SCRIPT.includes('trp_telemetry_anon_id_v1'), 'テレメトリ匿名IDと完全分離されていること');
  });

  it('JST基準の月跨ぎ判定・残日数計算・直近3ヶ月自動保持が正確である', () => {
    const { Store } = createRepeatVm();

    const decEnd = new Date('2026-12-31T14:59:59.000Z');
    const janStart = new Date('2026-12-31T15:00:00.000Z');

    assert.equal(Store.getMonthKeyJst(decEnd), '2026-12');
    assert.equal(Store.getPrevMonthKeyJst(decEnd), '2026-11');
    assert.equal(Store.getJstParts(decEnd).remainingDaysInclusive, 1);
    assert.equal(Store.getJstParts(decEnd).remainingDaysAfterToday, 0);

    assert.equal(Store.getMonthKeyJst(janStart), '2027-01');
    assert.equal(Store.getPrevMonthKeyJst(janStart), '2026-12');
    assert.equal(Store.getJstParts(janStart).remainingDaysInclusive, 31);

    Store.setCount(209, 5, { monthKey: '2026-11', now: janStart });
    Store.setCount(209, 10, { monthKey: '2026-12', now: janStart });
    Store.setCount(209, 2, { monthKey: '2027-01', now: janStart });
    Store.setCount(209, 8, { monthKey: '2026-10', now: janStart });

    assert.equal(Store.getCount(209, '2027-01', janStart), 2);
    assert.equal(Store.getCount(209, '2026-12', janStart), 10);
    assert.equal(Store.getCount(209, '2026-11', janStart), 5);
    assert.equal(Store.getCount(209, '2026-10', janStart), 0);
  });

  it('JREポイント概算集計（10回で1回分・11回目以降10%）と月別サマリーが正確である', () => {
    const { Store } = createRepeatVm();
    const now = new Date('2026-12-20T03:00:00.000Z');

    assert.equal(Store.estimateFareRepeatPoints(209, 9), 0);
    assert.equal(Store.estimateFareRepeatPoints(209, 10), 209);
    assert.equal(Store.estimateFareRepeatPoints(209, 11), 229);
    assert.equal(Store.estimateFareRepeatPoints(209, 12), 249);
    assert.equal(Store.estimateFareRepeatPoints(253, 10), 253);

    Store.setCount(209, 12, { monthKey: '2026-11', now });
    Store.setCount(253, 7, { monthKey: '2026-11', now });
    const summary = Store.estimateMonthSummary('2026-11', now);
    assert.equal(summary.monthLabel, '2026年11月');
    assert.equal(summary.totalRides, 19);
    assert.equal(summary.achievedFareCount, 1);
    assert.equal(summary.inProgressFareCount, 1);
    assert.equal(summary.estimatedPoints, 249);
  });

  it('運賃優先度: 1〜9回(追い込み) ＞ 10回以上(達成済) ＞ ピン留め0回 ＞ 未利用 の順になり、往復到達判定も機能する', () => {
    const now = new Date('2026-12-20T03:00:00.000Z');
    const { Store } = createRepeatVm({}, [178, 319]);

    Store.setCount(209, 8, { now });
    Store.setCount(253, 4, { now });
    Store.setCount(178, 12, { now });

    const meta209 = Store.getFarePriorityMeta(209, { now, addRidesOneWay: 1 });
    const meta178 = Store.getFarePriorityMeta(178, { now });
    const meta319 = Store.getFarePriorityMeta(319, { now });
    const meta418 = Store.getFarePriorityMeta(418, { now });

    assert.equal(meta209.status, 'in_progress');
    assert.equal(meta209.tier, 1);
    assert.equal(meta209.reaches10OneWay, false);
    assert.equal(meta209.reaches10RoundTrip, true);

    assert.equal(meta178.status, 'achieved');
    assert.equal(meta178.tier, 2);

    assert.equal(meta319.status, 'pinned_zero');
    assert.equal(meta319.tier, 3);

    assert.equal(meta418.status, 'unused');
    assert.equal(meta418.tier, 4);

    const sorted = [418, 319, 178, 253, 209].sort((a, b) =>
      Store.compareFaresByRepeatPriority(a, b, { now, addRidesOneWay: 1 })
    );
    assert.deepEqual(sorted, [209, 253, 178, 319, 418]);
  });

  it('ピン留め連動: 今月一覧には0回の固定運賃が含まれ、先月一覧は固定解除済でも先月実績を保持する', () => {
    const now = new Date('2026-12-20T03:00:00.000Z');
    const { Store, getPinned } = createRepeatVm({}, [178, 253]);

    Store.setCount(209, 10, { monthKey: '2026-11', now });
    Store.setCount(253, 3, { monthKey: '2026-12', now });

    const curRows = Store.getMonthFareRows('2026-12', { now });
    assert.equal(curRows.isCurrentMonth, true);
    assert.deepEqual(Array.from(curRows.inProgress).map((x: any) => x.fare), [253]);
    assert.deepEqual(Array.from(curRows.pinnedZero).map((x: any) => x.fare), [178]);

    const prevRows = Store.getMonthFareRows('2026-11', { now });
    assert.equal(prevRows.isCurrentMonth, false);
    assert.deepEqual(Array.from(prevRows.achieved).map((x: any) => x.fare), [209]);
    assert.deepEqual(Array.from(prevRows.pinnedZero), [], '先月タブに今月の0回固定運賃が混入しないこと');

    assert.equal(Store.togglePinnedFare(209), true);
    assert.ok(getPinned().includes(209));
    assert.equal(Store.togglePinnedFare(178), false);
    assert.ok(!getPinned().includes(178));
  });

  it('applyLegs（片道/往復・複数運賃混在）と undoLastAction で正確に巻き戻せる', () => {
    const now = new Date('2026-12-20T03:00:00.000Z');
    const { Store, AppState } = createRepeatVm();
    Store.setCount(253, 8, { now });

    const res = Store.applyLegs(
      [{ fare: 253 }, { fare: 253 }, { fare: 178 }],
      2,
      { now }
    );
    assert.equal(res.ok, true);
    assert.equal(res.totalAdded, 6);
    assert.equal(Store.getCount(253, '2026-12', now), 12);
    assert.equal(Store.getCount(178, '2026-12', now), 2);
    assert.equal(Array.from(res.applied).find((x: any) => x.fare === 253).justAchieved, true);
    assert.ok(AppState.repeatLastUndo && AppState.repeatLastUndo.id === res.undoId);

    const undone = Store.undoLastAction(res.undoId, { now });
    assert.equal(undone.ok, true);
    assert.equal(Store.getCount(253, '2026-12', now), 8);
    assert.equal(Store.getCount(178, '2026-12', now), 0);
    assert.equal(AppState.repeatLastUndo, null);
  });

  it('機種変更引き継ぎJSON: 書き出し・プレビュー検証・不正データ拒否・replace/merge復元が正しく動作する', () => {
    const now = new Date('2026-12-20T03:00:00.000Z');
    const src = createRepeatVm({}, [178, 253]);
    src.Store.setCount(253, 6, { monthKey: '2026-12', now });
    src.Store.setCount(209, 11, { monthKey: '2026-11', now });
    src.Store.setUiStyle('modal');

    const json = src.Store.exportBackupJson({ now });
    const parsed = JSON.parse(json);
    assert.equal(parsed.serverStored, false);
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(parsed.uiStyle, 'modal');

    assert.equal(src.Store.inspectBackupJson('{bad json', { now }).ok, false);
    assert.equal(src.Store.inspectBackupJson(JSON.stringify({ app: 'other', schemaVersion: 1 }), { now }).ok, false);
    assert.equal(src.Store.inspectBackupJson(JSON.stringify({ app: 'trp_repeat_backup', schemaVersion: 99 }), { now }).ok, false);

    const dst = createRepeatVm({}, [999]);
    dst.Store.setCount(319, 4, { monthKey: '2026-12', now });
    const preview = dst.Store.inspectBackupJson(json, { now });
    assert.equal(preview.ok, true);
    assert.equal(preview.preview.months.length, 2);
    assert.equal(preview.preview.pinnedFaresCount, 2);

    const restored = dst.Store.restoreBackupJson(json, { now, mode: 'replace' });
    assert.equal(restored.ok, true);
    assert.equal(dst.Store.getCount(253, '2026-12', now), 6);
    assert.equal(dst.Store.getCount(209, '2026-11', now), 11);
    assert.equal(dst.Store.getCount(319, '2026-12', now), 0);
    assert.deepEqual(dst.getPinned(), [178, 253]);
    assert.equal(dst.Store.getUiStyle(), 'modal');

    dst.Store.setCount(253, 9, { monthKey: '2026-12', now });
    dst.Store.setCount(319, 2, { monthKey: '2026-12', now });
    const merged = dst.Store.restoreBackupJson(json, { now, mode: 'merge' });
    assert.equal(merged.ok, true);
    assert.equal(dst.Store.getCount(253, '2026-12', now), 9);
    assert.equal(dst.Store.getCount(319, '2026-12', now), 2);
    assert.equal(dst.Store.getCount(209, '2026-11', now), 11);
  });
});

class FakeClassList {
  private set: Set<string>;
  constructor(initial: string[] = []) {
    this.set = new Set(initial);
  }
  add(...names: string[]) { names.forEach((n) => this.set.add(n)); }
  remove(...names: string[]) { names.forEach((n) => this.set.delete(n)); }
  toggle(name: string, force?: boolean) {
    if (force === undefined) {
      if (this.set.has(name)) { this.set.delete(name); return false; }
      this.set.add(name); return true;
    }
    if (force) { this.set.add(name); return true; }
    this.set.delete(name); return false;
  }
  contains(name: string) { return this.set.has(name); }
}

class FakeElement {
  id: string;
  innerHTML = '';
  textContent = '';
  value = '';
  checked = false;
  disabled = false;
  classList: FakeClassList;
  attrs = new Map<string, string>();
  listeners = new Map<string, Array<(e: any) => void>>();
  constructor(id: string, classes: string[] = []) {
    this.id = id;
    this.classList = new FakeClassList(classes);
  }
  setAttribute(k: string, v: string) { this.attrs.set(k, String(v)); }
  getAttribute(k: string) { return this.attrs.has(k) ? this.attrs.get(k)! : null; }
  hasAttribute(k: string) { return this.attrs.has(k); }
  addEventListener(type: string, fn: (e: any) => void) {
    const arr = this.listeners.get(type) || [];
    arr.push(fn);
    this.listeners.set(type, arr);
  }
  dispatch(type: string, eventObj: any = {}) {
    (this.listeners.get(type) || []).forEach((fn) => fn(eventObj));
  }
  querySelectorAll() { return []; }
  closest() { return null; }
}

describe('Phase 6 Step 1B: 進捗ミニバー・管理モーダル・UIスタイル切替・引き継ぎUI', () => {
  it('renderAppHtml: ヘッダー進捗ボタン・進捗ミニバー・リピート管理モーダルが<script>前に出力されJS構文エラーゼロである', () => {
    const html = renderAppHtml();
    const scriptPos = html.indexOf('<script>');
    const modalPos = html.indexOf('id="repeat-modal"');
    const barPos = html.indexOf('id="repeat-mini-bar"');
    const btnPos = html.indexOf('id="btn-open-repeat-modal"');

    assert.ok(btnPos > 0 && btnPos < scriptPos, 'ヘッダー進捗ボタンが存在すること');
    assert.ok(barPos > 0 && barPos < scriptPos, '進捗ミニバーが存在すること');
    assert.ok(modalPos > 0 && modalPos < scriptPos, 'リピート管理モーダルが<script>より前に存在すること');
    assert.ok(html.includes('お使いのブラウザ内にのみ保存され、サーバーへは一切送信されません'), '端末内保存のみの明記があること');
    assert.ok(html.includes('btn-repeat-export-copy') && html.includes('btn-repeat-restore-merge'), '引き継ぎUIが含まれること');
    assert.ok(html.includes('const RepeatProgressUI ='), 'RepeatProgressUI スクリプトが含まれること');
    assert.equal((html.match(/<\/body>/g) || []).length, 1, '</body> が1回だけ閉じること');

    const inlineJs = html.slice(scriptPos + '<script>'.length, html.lastIndexOf('</script>'));
    assert.doesNotThrow(() => new Function(inlineJs), 'Step 1B 組み込み後もインラインJS構文エラーゼロであること');
  });

  it('RepeatProgressUI VM実実行: bar/modal切替・ヘッダーバッジ更新・過去月ロック・引き継ぎプレビュー復元が動作する', () => {
    const ids = [
      'btn-open-repeat-modal', 'repeat-mini-bar', 'repeat-modal',
      'repeat-month-tabs', 'repeat-summary-grid', 'repeat-past-lock-bar',
      'repeat-past-edit-toggle', 'repeat-modal-undo-banner', 'repeat-fare-list-region',
      'repeat-add-box', 'repeat-add-fare', 'repeat-add-count', 'btn-repeat-add-fare',
      'repeat-add-msg', 'btn-repeat-clear-month', 'repeat-clear-hint',
      'btn-repeat-export-copy', 'btn-repeat-export-download', 'btn-repeat-import-file',
      'repeat-import-file-input', 'repeat-backup-textarea', 'btn-repeat-inspect-backup',
      'btn-repeat-restore-replace', 'btn-repeat-restore-merge', 'repeat-backup-preview',
      'repeat-backup-status',
    ];
    const domMap = new Map<string, FakeElement>();
    ids.forEach((id) => domMap.set(id, new FakeElement(id, id === 'repeat-modal' ? ['hidden'] : [])));
    const bodyEl = new FakeElement('body');
    const store = new Map<string, string>();
    let pinned: number[] = [178];

    const sandbox: Record<string, unknown> = {
      console, Date, Math, Number, String, Array, Object, Set, Map, JSON, RegExp, URL,
      setTimeout, clearTimeout,
      window: {
        location: { pathname: '/trp', search: '', href: 'https://example.com/trp' },
        addEventListener: () => {},
      },
      document: {
        body: bodyEl,
        getElementById: (id: string) => domMap.get(id) || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {},
      },
      localStorage: {
        getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
        setItem: (k: string, v: string) => { store.set(k, String(v)); },
        removeItem: (k: string) => { store.delete(k); },
      },
      PinnedFaresFav: {
        getRawItems: () => [...pinned],
        add: (v: number) => { if (!pinned.includes(v)) pinned.push(v); },
        remove: (k: string) => { pinned = pinned.filter((x) => x !== Number(k)); },
        setAll: (arr: number[]) => { pinned = Array.from(arr); },
      },
    };
    vm.createContext(sandbox);
    vm.runInContext(
      CORE_SCRIPT + '\n' + REPEAT_PROGRESS_SCRIPT + '\nthis.__Store = RepeatProgressStore;\nthis.__UI = RepeatProgressUI;\nthis.__AppState = AppState;',
      sandbox
    );
    const Store = sandbox.__Store as Record<string, (...args: any[]) => any>;
    const UI = sandbox.__UI as Record<string, (...args: any[]) => any>;
    const AppState = sandbox.__AppState as Record<string, any>;

    UI.init();

    // デフォルト bar モードではミニバーが表示され固定運賃(178円)が出る
    assert.equal(domMap.get('repeat-mini-bar')!.classList.contains('hidden'), false);
    assert.ok(domMap.get('repeat-mini-bar')!.innerHTML.includes('178円'));

    // 追い込み中(8回)を追加するとヘッダーバッジが is-hot になり「あと2回」表示になる
    Store.setCount(209, 8);
    assert.equal(domMap.get('btn-open-repeat-modal')!.classList.contains('is-hot'), true);
    assert.ok(domMap.get('btn-open-repeat-modal')!.innerHTML.includes('209円 あと2回'));

    // modal モードへ切り替えるとミニバーが非表示になる
    Store.setUiStyle('modal');
    assert.equal(domMap.get('repeat-mini-bar')!.classList.contains('hidden'), true);
    Store.setUiStyle('bar');
    assert.equal(domMap.get('repeat-mini-bar')!.classList.contains('hidden'), false);

    // モーダルを開いて先月タブへ切り替えると過去月ロックバーが表示され追加フォームが隠れる
    UI.openModal();
    assert.equal(AppState.repeatModalOpen, true);
    assert.equal(domMap.get('repeat-modal')!.classList.contains('hidden'), false);
    const prevKey = Store.getPrevMonthKeyJst();
    UI.setActiveMonthKey(prevKey);
    assert.equal(domMap.get('repeat-past-lock-bar')!.classList.contains('hidden'), false);
    assert.equal(domMap.get('repeat-add-box')!.classList.contains('hidden'), true);

    // 引き継ぎJSON書き出し → プレビュー検証 → 復元
    const exported = Store.exportBackupJson();
    Store.setCount(209, 0);
    const previewRes = UI.renderBackupPreview(exported);
    assert.equal(previewRes.ok, true);
    assert.equal(domMap.get('btn-repeat-restore-replace')!.classList.contains('hidden'), false);
    const restoreRes = UI.handleRestore('replace');
    assert.equal(restoreRes.ok, true);
    assert.equal(Store.getCount(209), 8);

    UI.closeModal();
    assert.equal(AppState.repeatModalOpen, false);
    assert.equal(domMap.get('repeat-modal')!.classList.contains('hidden'), true);
  });
});

describe('Phase 6 Step 2A: 運賃チップ・路線図プルダウン・路線アドバイザー進捗連動', () => {
  const createMockNode = (tag = 'div'): any => {
    const classSet = new Set<string>();
    const attrs = new Map<string, string>();
    const children: any[] = [];
    const node: any = {
      tagName: tag.toUpperCase(),
      dataset: {} as Record<string, string>,
      innerHTML: '',
      textContent: '',
      title: '',
      value: '',
      children,
      parentNode: null,
      appendCount: 0,
      get nextSibling() {
        if (!this.parentNode) return null;
        const idx = this.parentNode.children.indexOf(this);
        return idx >= 0 && idx + 1 < this.parentNode.children.length ? this.parentNode.children[idx + 1] : null;
      },
      get className() {
        return Array.from(classSet).join(' ');
      },
      set className(val: string) {
        classSet.clear();
        String(val || '').split(/\s+/).filter(Boolean).forEach((c) => classSet.add(c));
      },
      classList: {
        add: (...cs: string[]) => cs.filter(Boolean).forEach((c) => classSet.add(c)),
        remove: (...cs: string[]) => cs.forEach((c) => classSet.delete(c)),
        contains: (c: string) => classSet.has(c),
        toggle: (c: string, force?: boolean) => {
          const next = force !== undefined ? Boolean(force) : !classSet.has(c);
          if (next) classSet.add(c); else classSet.delete(c);
          return next;
        },
      },
      setAttribute: (k: string, v: string) => { attrs.set(k, String(v)); },
      getAttribute: (k: string) => (attrs.has(k) ? attrs.get(k)! : null),
      addEventListener: () => {},
      appendChild: (ch: any) => {
        node.appendCount += 1;
        if (ch.parentNode) {
          const prev = ch.parentNode.children.indexOf(ch);
          if (prev >= 0) ch.parentNode.children.splice(prev, 1);
        }
        ch.parentNode = node;
        children.push(ch);
        return ch;
      },
      insertBefore: (ch: any, ref: any) => {
        if (ch.parentNode) {
          const prev = ch.parentNode.children.indexOf(ch);
          if (prev >= 0) ch.parentNode.children.splice(prev, 1);
        }
        ch.parentNode = node;
        const idx = ref ? children.indexOf(ref) : -1;
        if (idx >= 0) children.splice(idx, 0, ch);
        else children.push(ch);
        return ch;
      },
      remove: () => {
        if (!node.parentNode) return;
        const idx = node.parentNode.children.indexOf(node);
        if (idx >= 0) node.parentNode.children.splice(idx, 1);
        node.parentNode = null;
      },
      querySelector: (sel: string): any => {
        const cls = sel.startsWith('.') ? sel.slice(1) : '';
        for (const ch of children) {
          if (cls && ch.classList.contains(cls)) return ch;
          const found = ch.querySelector(sel);
          if (found) return found;
        }
        return null;
      },
      querySelectorAll: (sel: string): any[] => {
        const res: any[] = [];
        for (const ch of children) {
          if (sel === '.line-advisor-row[data-fare]') {
            if (ch.classList.contains('line-advisor-row') && ch.getAttribute('data-fare') !== null) res.push(ch);
          } else if (sel.startsWith('.') && ch.classList.contains(sel.slice(1))) {
            res.push(ch);
          }
          res.push(...ch.querySelectorAll(sel));
        }
        return res;
      },
    };
    return node;
  };

  it('分割チップ・逆引きチップ・路線図プルダウン: 逆転バグ解消・遠距離選択分離・N+1排除・状態クラス整合が成立する', () => {
    const store = new Map<string, string>();
    let getItemCalls = 0;

    const makeChipEl = (fare: number) => {
      const el = createMockNode('span');
      el.className = 'chip chip-target';
      el.dataset = { fare: String(fare) };
      return el;
    };
    // 1694円(遠距離・8回), 209円(6回), 319円(12回・未固定), 418円(10回・固定),
    // 178円(0回・固定), 2310円(遠距離・0回・選択中), 2420円(遠距離・0回・未選択), 155円(通常)
    const chipList = [155, 178, 209, 319, 418, 1694, 2310, 2420].map(makeChipEl);
    const targetChipsEl = createMockNode('div');
    targetChipsEl.querySelectorAll = () => chipList;
    const hintEl = createMockNode('div');

    const makeOpt = (fare: number, label: string) => {
      const o = createMockNode('option');
      o.value = String(fare);
      o.setAttribute('data-base-label', label);
      return o;
    };
    const opt209 = makeOpt(209, '209円帯（10駅）');
    const opt319 = makeOpt(319, '319円帯（8駅）');
    const opt155 = makeOpt(155, '155円帯（5駅）');
    const selZoneEl = createMockNode('select');
    selZoneEl.options = [opt155, opt209, opt319];

    const sandbox: Record<string, unknown> = {
      console, Date, Math, Number, String, Array, Object, Set, Map, JSON, RegExp, URL,
      setTimeout, clearTimeout,
      window: { location: { pathname: '/trp', search: '', href: 'https://example.com/trp' }, addEventListener: () => {} },
      document: {
        body: createMockNode('body'),
        createElement: (tag: string) => createMockNode(tag),
        getElementById: (id: string) => {
          if (id === 's-target-chips') return targetChipsEl;
          if (id === 's-target-hint') return hintEl;
          if (id === 'sel-routemap-zone') return selZoneEl;
          return null;
        },
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {},
      },
      localStorage: {
        getItem: (k: string) => { getItemCalls += 1; return store.has(k) ? store.get(k)! : null; },
        setItem: (k: string, v: string) => { store.set(k, String(v)); },
        removeItem: (k: string) => { store.delete(k); },
      },
      PinnedFaresFav: {
        getRawItems: () => [178, 418],
        add: () => {},
        remove: () => {},
        setAll: () => {},
      },
    };
    vm.createContext(sandbox);
    vm.runInContext(
      CORE_SCRIPT + '\n' + REPEAT_PROGRESS_SCRIPT + '\n' + FARES_SCRIPT +
      '\nthis.__Store = RepeatProgressStore;\nthis.__AppState = AppState;' +
      '\nthis.__renderSplit = renderSplitPinnedSummary;\nthis.__syncZone = syncRouteMapZoneSelectPinnedMarks;' +
      '\nthis.__makeReachChip = makeReachableFareChip;\nthis.__createCtx = createRepeatFareContext;',
      sandbox
    );

    const Store = sandbox.__Store as Record<string, (...args: any[]) => any>;
    const AppState = sandbox.__AppState as Record<string, any>;
    AppState.loadedSplitStationId = 'st_tokyo';
    AppState.pinnedFares = [178, 418];
    AppState.selectedTargetFares = new Set([2310]);

    Store.setCount(1694, 8);
    Store.setCount(209, 6);
    Store.setCount(319, 12);
    Store.setCount(418, 10);

    // 達成済の逆転バグ解消: 12回(未固定) > 10回(固定)
    const m319 = Store.getFarePriorityMeta(319, { pinnedFares: [178, 418] });
    const m418 = Store.getFarePriorityMeta(418, { pinnedFares: [178, 418] });
    assert.ok(Store.comparePriorityMeta(m319, m418) < 0, '達成済12回(未固定)が10回(固定)より優先されること');

    // createRepeatFareContext 引数省略時は PinnedFaresFav/AppState へフォールバックすること
    AppState.pinnedFares = [];
    const fallbackCtx = (sandbox.__createCtx as () => any)();
    assert.deepEqual(fallbackCtx.pinnedFares, [178, 418]);
    AppState.pinnedFares = [178, 418];

    // 1) 分割タブ運賃チップ: 並び順 & N+1排除（getItem === 1）
    getItemCalls = 0;
    (sandbox.__renderSplit as () => void)();
    assert.equal(getItemCalls, 1, '分割チップ描画のlocalStorage読み出しは1回に集約されること');
    assert.deepEqual(
      targetChipsEl.children.map((el: any) => Number(el.dataset.fare)),
      [1694, 209, 319, 418, 178, 2310, 155]
    );
    assert.equal(chipList[5].classList.contains('hidden'), false, '遠距離(1694円)でも進捗ありなら表示されること');
    assert.equal(chipList[6].classList.contains('hidden'), false, '遠距離(2310円)選択中は表示されること');
    assert.equal(chipList[6].classList.contains('chip-pinned'), false, '選択中の遠距離未固定運賃にpinned偽装が漏れないこと');
    assert.equal(chipList[7].classList.contains('hidden'), true, '遠距離(2420円)進捗0回・未選択は非表示であること');

    // 2) 路線図プルダウン: バッジ反映 & N+1排除（getItem === 1）
    getItemCalls = 0;
    (sandbox.__syncZone as () => void)();
    assert.equal(getItemCalls, 1, '路線図プルダウン更新のlocalStorage読み出しは1回に集約されること');
    assert.ok(opt209.textContent.includes('[6/10]'));
    assert.ok(opt319.textContent.includes('[12回✓]'));
    assert.equal(opt155.textContent, '155円帯（5駅）');

    // 3) 逆引きチップ: repeatCtx渡しでgetItem === 0、hot/achieved/emptyクラスが整合する
    getItemCalls = 0;
    const ctx = (sandbox.__createCtx as (s: Set<number>) => any)(new Set([178, 418]));
    assert.equal(getItemCalls, 1);
    const hotChip = (sandbox.__makeReachChip as (...args: any[]) => any)(209, 5, false, 'catalog', ctx);
    const hotEmptyChip = (sandbox.__makeReachChip as (...args: any[]) => any)(209, 0, false, 'catalog', ctx);
    const achChip = (sandbox.__makeReachChip as (...args: any[]) => any)(319, 4, false, 'catalog', ctx);
    assert.equal(getItemCalls, 1, 'repeatCtx渡し時はチップ生成ごとにlocalStorageを読み直さないこと');
    assert.equal(hotChip.classList.contains('chip-repeat-hot'), true);
    assert.ok(hotChip.innerHTML.includes('fare-tile-repeat is-hot'));
    assert.ok(hotChip.innerHTML.includes('6/10'));
    assert.equal(hotEmptyChip.classList.contains('chip-empty'), true);
    assert.equal(achChip.classList.contains('chip-repeat-achieved'), true);
    assert.ok(achChip.innerHTML.includes('12回✓'));
  });

  it('路線アドバイザー同期更新: 通信/タイマー無しでバッジ反映・並び替え・無用DOM移動抑止・0回復帰が動作する', () => {
    const html = renderAppHtml();
    assert.ok(html.includes('.chip.chip-repeat-hot:not(.active):not(.chip-empty)'), '0駅チップを除外した追い込みCSSであること');
    assert.ok(html.includes('.chip.chip-repeat-achieved:not(.active):not(.chip-empty)'), '0駅チップを除外した達成CSSであること');
    assert.ok(html.includes('.chip.active .fare-tile-repeat.is-hot'), '選択中の追い込みバッジがアンバー色を維持すること');
    assert.ok(html.includes('.chip.active .fare-tile-repeat.is-achieved'), '選択中の達成バッジが緑色になること');
    assert.ok(html.includes('RepeatProgressStore.comparePriorityMeta'), '共通メタ比較APIを使用していること');
    assert.ok(!html.includes('advisorSyncTimer'), '旧120msデバウンスタイマーが撤去されていること');
    assert.ok(!html.includes('priorityPinnedList'), 'pinnedFares偽装コードが撤去されていること');
    assert.ok(!html.includes('RepeatProgressStore.getFarePriority('), '存在しない旧メソッド名の参照が残っていないこと');

    const scriptPos = html.indexOf('<script>');
    const inlineJs = html.slice(scriptPos + '<script>'.length, html.lastIndexOf('</script>'));
    assert.doesNotThrow(() => new Function(inlineJs));

    // 関数境界ベースで resolveAdvisorPinnedFares + refreshLineAdvisorRepeatView を安全に抽出
    const fnStart = inlineJs.indexOf('function resolveAdvisorPinnedFares() {');
    const fnEnd = inlineJs.indexOf('\n    function setLineAdvisorOpen(', fnStart);
    assert.ok(fnStart >= 0 && fnEnd > fnStart, 'resolveAdvisorPinnedFares / refreshLineAdvisorRepeatView が抽出できること');
    const fnSrc = inlineJs.slice(fnStart, fnEnd);

    const store = new Map<string, string>();
    let getItemCalls = 0;
    const listEl = createMockNode('div');
    const makeAdvRow = (fare: number, baseIdx: number) => {
      const row = createMockNode('div');
      row.className = 'line-advisor-row';
      row.setAttribute('data-fare', String(fare));
      row.setAttribute('data-base-idx', String(baseIdx));
      const main = createMockNode('div');
      main.className = 'line-advisor-row-main';
      const top = createMockNode('div');
      top.className = 'line-advisor-row-top';
      const fareSpan = createMockNode('span');
      fareSpan.className = 'line-advisor-fare';
      fareSpan.textContent = fare + '円帯';
      const metaSpan = createMockNode('span');
      metaSpan.className = 'meta';
      top.appendChild(fareSpan);
      top.appendChild(metaSpan);
      main.appendChild(top);
      row.appendChild(main);
      return row;
    };
    listEl.appendChild(makeAdvRow(155, 0));
    listEl.appendChild(makeAdvRow(209, 1));
    listEl.appendChild(makeAdvRow(319, 2));

    const sandbox: Record<string, unknown> = {
      console, Date, Math, Number, String, Array, Object, Set, Map, JSON, RegExp, URL,
      window: { location: { pathname: '/trp', search: '', href: 'https://example.com/trp' }, addEventListener: () => {} },
      document: {
        createElement: (tag: string) => createMockNode(tag),
        getElementById: (id: string) => (id === 'line-advisor-list' ? listEl : null),
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {},
      },
      localStorage: {
        getItem: (k: string) => { getItemCalls += 1; return store.has(k) ? store.get(k)! : null; },
        setItem: (k: string, v: string) => { store.set(k, String(v)); },
        removeItem: (k: string) => { store.delete(k); },
      },
      PinnedFaresFav: { getRawItems: () => [319], add: () => {}, remove: () => {}, setAll: () => {} },
    };
    vm.createContext(sandbox);
    vm.runInContext(
      CORE_SCRIPT + '\n' + REPEAT_PROGRESS_SCRIPT + '\n' + fnSrc +
      '\nthis.__Store = RepeatProgressStore;\nthis.__AppState = AppState;\nthis.__refresh = refreshLineAdvisorRepeatView;',
      sandbox
    );
    const Store = sandbox.__Store as Record<string, (...args: any[]) => any>;
    const AppState = sandbox.__AppState as Record<string, any>;
    const refresh = sandbox.__refresh as () => void;
    AppState.lineAdvisorOpen = true;
    AppState.pinnedFares = [];

    Store.setCount(319, 10);
    Store.setCount(209, 7);
    getItemCalls = 0;
    listEl.appendCount = 0;
    refresh();
    assert.equal(getItemCalls, 1, 'アドバイザー更新のlocalStorage読み出しは1回に集約されること');
    assert.equal(listEl.appendCount, 3, '順位変化時は行が再配置されること');
    assert.deepEqual(
      listEl.children.map((el: any) => Number(el.getAttribute('data-fare'))),
      [209, 319, 155]
    );
    assert.equal(listEl.children[0].classList.contains('is-repeat-hot'), true);
    assert.ok(listEl.children[0].querySelector('.line-advisor-repeat-badge').textContent.includes('7/10回'));
    assert.equal(listEl.children[1].classList.contains('is-repeat-achieved'), true);
    assert.ok(listEl.children[1].querySelector('.line-advisor-repeat-badge').textContent.includes('10回達成'));

    // 順位が変わらない +1 更新（7→8回）では DOM 再アペンドが走らずバッジ文言だけ更新されること
    Store.setCount(209, 8);
    listEl.appendCount = 0;
    refresh();
    assert.equal(listEl.appendCount, 0, '順位不変時は不要なDOM再アペンドを抑止すること');
    assert.ok(listEl.children[0].querySelector('.line-advisor-repeat-badge').textContent.includes('8/10回'));

    // 実績をすべて0へ戻すと data-base-idx の元順位へ復帰しバッジも消える
    Store.setCount(209, 0);
    Store.setCount(319, 0);
    refresh();
    assert.deepEqual(
      listEl.children.map((el: any) => Number(el.getAttribute('data-fare'))),
      [155, 209, 319]
    );
    assert.equal(listEl.children[1].querySelector('.line-advisor-repeat-badge'), null);
    assert.equal(listEl.children[2].querySelector('.line-advisor-repeat-badge'), null);
  });
});


describe('Phase 6 Step 2B: getMonthlyFareCounts直結・ワンタップ乗車記録・Undoトースト・分割カード進捗連動', () => {
  const createMockEl = (tag = 'div'): any => {
    const attrs = new Map<string, string>();
    const listeners = new Map<string, Array<(ev: any) => void>>();
    const classSet = new Set<string>();
    const el: any = {
      tagName: tag.toUpperCase(),
      innerHTML: '',
      textContent: '',
      value: '',
      disabled: false,
      style: {},
      dataset: {},
      classList: {
        add: (...cs: string[]) => cs.filter(Boolean).forEach((c) => classSet.add(c)),
        remove: (...cs: string[]) => cs.forEach((c) => classSet.delete(c)),
        contains: (c: string) => classSet.has(c),
        toggle: (c: string, force?: boolean) => {
          const next = force !== undefined ? Boolean(force) : !classSet.has(c);
          if (next) classSet.add(c); else classSet.delete(c);
          return next;
        },
      },
      get className() { return Array.from(classSet).join(' '); },
      set className(v: string) {
        classSet.clear();
        String(v || '').split(/\s+/).filter(Boolean).forEach((c) => classSet.add(c));
      },
      setAttribute: (k: string, v: string) => { attrs.set(k, String(v)); },
      getAttribute: (k: string) => (attrs.has(k) ? attrs.get(k)! : null),
      addEventListener: (ev: string, fn: (e: any) => void) => {
        if (!listeners.has(ev)) listeners.set(ev, []);
        listeners.get(ev)!.push(fn);
      },
      dispatch: (ev: string, payload: any) => {
        for (const fn of (listeners.get(ev) || [])) fn(payload);
      },
      querySelector: () => null,
      querySelectorAll: () => [],
    };
    return el;
  };

  it('HTML/CSS/JS契約: #repeat-action-toastと3箇所の片道/往復記録導線が出力されJS構文エラーゼロ', () => {
    const html = renderAppHtml();
    assert.ok(html.includes('id="repeat-action-toast"'), 'フロートUndoトーストDOMが出力されること');
    assert.ok(html.indexOf('id="repeat-action-toast"') < html.indexOf('<script>'), 'トーストDOMが<script>より前に配置されること');
    assert.ok(html.includes('js-record-split-repeat'), '分割カード記録ボタンのクラスが含まれること');
    assert.ok(html.includes('data-journey-action="record-repeat-oneway"'), '行程ビルダー片道記録ボタンが含まれること');
    assert.ok(html.includes('data-journey-action="record-repeat-roundtrip"'), '行程ビルダー往復記録ボタンが含まれること');
    assert.ok(html.includes('data-saved-plans-action="record-plan-oneway"'), 'マイプラン片道記録ボタンが含まれること');
    assert.ok(html.includes('data-saved-plans-action="record-plan-roundtrip"'), 'マイプラン往復記録ボタンが含まれること');
    const scriptPos = html.indexOf('<script>');
    const inlineJs = html.slice(scriptPos + '<script>'.length, html.lastIndexOf('</script>'));
    assert.doesNotThrow(() => new Function(inlineJs));
  });

  it('getMonthlyFareCounts直結・端数統一(Math.floor)・TrpRideLog優先予約・分割カードN+1排除が動作する', () => {
    const store = new Map<string, string>();
    let repeatGetItemCalls = 0;
    const resultsEl = createMockEl('div');
    const splitSearchBtn = createMockEl('button');
    const sandbox: Record<string, unknown> = {
      console, Date, Math, Number, String, Array, Object, Set, Map, JSON, RegExp, URL,
      setTimeout, clearTimeout,
      window: { location: { pathname: '/trp', search: '', href: 'https://example.com/trp' }, addEventListener: () => {} },
      document: {
        body: createMockEl('body'),
        createElement: (tag: string) => createMockEl(tag),
        getElementById: (id: string) => {
          if (id === 'results') return resultsEl;
          if (id === 'btn-split-search') return splitSearchBtn;
          return null;
        },
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {},
      },
      localStorage: {
        getItem: (k: string) => {
          if (k === 'trp_repeat_progress_v1') repeatGetItemCalls += 1;
          return store.has(k) ? store.get(k)! : null;
        },
        setItem: (k: string, v: string) => { store.set(k, String(v)); },
        removeItem: (k: string) => { store.delete(k); },
      },
      isSplitPlanSaved: () => false,
    };
    vm.createContext(sandbox);
    vm.runInContext(
      CORE_SCRIPT + '\n' + SORTABLE_LIST_SCRIPT + '\n' + FAVORITES_SCRIPT + '\n' +
      REPEAT_PROGRESS_SCRIPT + '\n' + FARES_SCRIPT + '\n' + SEARCH_RESULTS_SCRIPT +
      '\nthis.__Store = RepeatProgressStore;\nthis.__AppState = AppState;' +
      '\nthis.__getMonthly = getMonthlyFareCounts;\nthis.__evalRepeat = evaluateRepeatBenefit;' +
      '\nthis.__renderSplit = renderSplitResults;',
      sandbox
    );

    const Store = sandbox.__Store as Record<string, (...args: any[]) => any>;
    const AppState = sandbox.__AppState as Record<string, any>;
    const getMonthly = sandbox.__getMonthly as () => Record<string, number>;
    const evalRepeat = sandbox.__evalRepeat as (...args: any[]) => any;

    Store.setCount(209, 9);
    Store.setCount(178, 10);
    assert.deepEqual({ ...getMonthly() }, { '209': 9, '178': 10 });

    // 11回目以降の還元端数が Math.floor(178 * 0.1) === 17pt で estimateFareRepeatPoints と一致すること
    const benefit = evalRepeat({
      total_split_fare: 387,
      repeat_bonus_equivalent: 38,
      legs: [
        { fare: 209, suica: { ok: true }, is_target_hit: true },
        { fare: 178, suica: { ok: true }, is_target_hit: false },
      ]
    }, 418, getMonthly());
    assert.equal(benefit.confirmedPoints, 209 + 17, '10回目(209pt) + 11回目切り捨て(17pt) = 226pt になること');
    assert.equal(benefit.reachesTenFares.length, 1);
    assert.equal(benefit.reachesTenFares[0].fare, 209);
    assert.equal(Store.estimateFareRepeatPoints(178, 11) - Store.estimateFareRepeatPoints(178, 10), 17);

    // 外部予約ポイント window.TrpRideLog が定義されていればそちらを優先すること
    (sandbox.window as any).TrpRideLog = { getCurrentMonthCounts: () => ({ '155': 7 }) };
    assert.deepEqual({ ...getMonthly() }, { '155': 7 });
    delete (sandbox.window as any).TrpRideLog;

    // renderSplitResults: 2候補（Suica可1件＋Suica全不可1件）でも進捗ストア読み出しは1回に集約
    AppState.lastSearchMode = 'split';
    AppState.lastSplitFromStation = { id: 'st_a', name: '東京' };
    AppState.lastSplitToStation = { id: 'st_c', name: '横浜' };
    AppState.lastSplitQuery = { targets: [209], maxStops: 1, maxExtra: 100 };
    AppState.lastSplitData = {
      directFare: 418,
      candidates: [
        {
          total_split_fare: 387,
          diff_from_direct: -31,
          stop_count: 1,
          target_hits: 1,
          all_suica_ok: true,
          repeat_bonus_equivalent: 38,
          legs: [
            { from_station_id: 'st_a', from_station_name: '東京', to_station_id: 'st_b', to_station_name: '品川', fare: 209, is_verified: 1, is_target_hit: true, suica: { ok: true } },
            { from_station_id: 'st_b', from_station_name: '品川', to_station_id: 'st_c', to_station_name: '横浜', fare: 178, is_verified: 1, is_target_hit: false, suica: { ok: true } },
          ]
        },
        {
          total_split_fare: 500,
          diff_from_direct: 82,
          stop_count: 1,
          target_hits: 0,
          all_suica_ok: false,
          non_suica_leg_count: 2,
          repeat_bonus_equivalent: 0,
          legs: [
            { from_station_id: 'st_a', from_station_name: '東京', to_station_id: 'st_x', to_station_name: '非対応駅', fare: 250, is_verified: 1, is_target_hit: false, suica: { ok: false } },
            { from_station_id: 'st_x', from_station_name: '非対応駅', to_station_id: 'st_c', to_station_name: '横浜', fare: 250, is_verified: 1, is_target_hit: false, suica: { ok: false } },
          ]
        }
      ]
    };
    repeatGetItemCalls = 0;
    (sandbox.__renderSplit as () => void)();
    assert.equal(repeatGetItemCalls, 1, '複数候補を描画しても月間カウント読み出しがN+1にならないこと');
    assert.ok(resultsEl.innerHTML.includes('🎉 今回で10回達成（209円）'), '10回達成バッジが出力されること');
    assert.ok(resultsEl.innerHTML.includes('確定還元 +226pt') || resultsEl.innerHTML.includes('確定還元込 実質'), '確定還元バッジが出力されること');
    assert.equal((resultsEl.innerHTML.match(/js-record-split-repeat/g) || []).length, 2, 'Suica可候補のみ片道/往復の2ボタンが出力され全不可候補には出ないこと');
  });

  it('RepeatProgressUI.recordRouteLegs: 片道/往復記録・Suica対象外除外・10回祝福トースト・Undo復元・分割再描画連動', () => {
    const store = new Map<string, string>();
    const toastEl = createMockEl('div');
    toastEl.className = 'repeat-action-toast hidden';
    let splitRerenderCount = 0;
    const timers: Array<{ fn: () => void; ms: number; cleared: boolean }> = [];

    const sandbox: Record<string, unknown> = {
      console, Date, Math, Number, String, Array, Object, Set, Map, JSON, RegExp, URL,
      setTimeout: (fn: () => void, ms: number) => {
        const t = { fn, ms, cleared: false };
        timers.push(t);
        return t;
      },
      clearTimeout: (t: any) => { if (t) t.cleared = true; },
      window: { location: { pathname: '/trp', search: '', href: 'https://example.com/trp' }, addEventListener: () => {} },
      document: {
        body: createMockEl('body'),
        createElement: (tag: string) => createMockEl(tag),
        getElementById: (id: string) => (id === 'repeat-action-toast' ? toastEl : null),
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {},
      },
      localStorage: {
        getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
        setItem: (k: string, v: string) => { store.set(k, String(v)); },
        removeItem: (k: string) => { store.delete(k); },
      },
      PinnedFaresFav: { getRawItems: () => [], add: () => {}, remove: () => {}, setAll: () => {} },
      renderSplitResults: () => { splitRerenderCount += 1; },
    };
    vm.createContext(sandbox);
    vm.runInContext(
      CORE_SCRIPT + '\n' + REPEAT_PROGRESS_SCRIPT +
      '\nthis.__Store = RepeatProgressStore;\nthis.__UI = RepeatProgressUI;\nthis.__AppState = AppState;',
      sandbox
    );

    const Store = sandbox.__Store as Record<string, (...args: any[]) => any>;
    const UI = sandbox.__UI as Record<string, (...args: any[]) => any>;
    const AppState = sandbox.__AppState as Record<string, any>;
    AppState.lastSearchMode = 'split';
    AppState.lastSplitData = { directFare: 418, candidates: [] };
    UI.init();

    // 1) 全区間Suica対象外 → 記録されず警告トースト
    const ngRes = UI.recordRouteLegs([{ fare: 330, suica: { ok: false } }], 1);
    assert.equal(ngRes.ok, false);
    assert.equal(ngRes.skippedNonSuica, 1);
    assert.equal(toastEl.classList.contains('is-warn'), true);
    assert.equal(toastEl.getAttribute('data-toast-undo-id'), '');

    // 2) Suica可(209円×1) + 対象外(330円) の混在ルートを往復(×2)記録 → 8回→10回達成！
    Store.setCount(209, 8);
    splitRerenderCount = 0;
    const okRes = UI.recordRouteLegs([
      { fare: 209, suica: { ok: true } },
      { fare: 330, suica: { ok: false } }
    ], 2);
    assert.equal(okRes.ok, true);
    assert.equal(okRes.skippedNonSuica, 1);
    assert.equal(Store.getCounts()['209'], 10);
    assert.equal(Store.getCounts()['330'], undefined, 'Suica対象外区間はカウントされないこと');
    assert.equal(splitRerenderCount, 1, '記録後に表示中の分割結果が自動再描画されること');
    assert.equal(toastEl.classList.contains('hidden'), false);
    assert.equal(toastEl.classList.contains('is-achieved'), true, '10回達成時は祝福トーストになること');
    assert.ok(toastEl.innerHTML.includes('209円+2') && toastEl.innerHTML.includes('10回達成') && toastEl.innerHTML.includes('対象外 1区間は除外'));
    assert.equal(toastEl.getAttribute('data-toast-undo-id'), okRes.undoId);

    // 3) トースト内の「元に戻す」クリック → 8回へ完全復元＆確認トースト表示
    toastEl.dispatch('click', {
      target: {
        closest: (sel: string) => sel === '[data-repeat-undo-id]'
          ? { getAttribute: () => okRes.undoId }
          : null
      }
    });
    assert.equal(Store.getCounts()['209'], 8, 'Undoクリックで直前の8回へ戻ること');
    assert.equal(splitRerenderCount, 2, 'Undo後も分割結果が自動再描画されること');
    assert.ok(toastEl.innerHTML.includes('元に戻しました'));
    assert.equal(toastEl.getAttribute('data-toast-undo-id'), '');

    // 4) ミニバー等から別ルートでUndoされた場合もトーストの古いUndoボタンが自動消去されること
    const okRes2 = UI.recordRouteLegs([{ fare: 209 }], 1);
    assert.equal(Store.getCounts()['209'], 9);
    assert.equal(toastEl.getAttribute('data-toast-undo-id'), okRes2.undoId);
    Store.undoLastAction(okRes2.undoId);
    assert.equal(toastEl.classList.contains('hidden'), true, '別経路のUndo後にトーストが自動非表示になること');
  });
});
