import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { CORE_SCRIPT } from '../src/ui/scripts/core.ts';
import { REPEAT_PROGRESS_SCRIPT } from '../src/ui/scripts/repeat_progress.ts';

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
