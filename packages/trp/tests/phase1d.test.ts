import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { JOURNEY_PLANS_SCRIPT } from '../src/ui/scripts/journey_plans.ts';

function extractInlineScript(html: string): string {
  const matches = [...html.matchAll(/<script(?:\s([^>]*))?>([\s\S]*?)<\/script>/gi)];
  const jsBodies = matches
    .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
    .map((m) => m[2] || '');
  assert.ok(jsBodies.length >= 1, 'インライン<script>が見つかりません');
  return jsBodies.join('\n');
}

function createJourneySandbox() {
  const store = new Map<string, string>();
  const sandbox: Record<string, unknown> = {
    document: {
      addEventListener: () => {},
      getElementById: () => null,
    },
    RankingUnlockPolicy: {
      getMaxSavedSplitRoutes: () => 3,
      getMaxPlansPerSplitRoute: () => 3,
    },
    AppState: {
      currentTab: 'reachable',
      lastReachableFromId: 'jre_tokyo',
      lastReachableFromName: '東京',
      lastReachableFare: 209,
      lastReachableStations: [{ station_id: 'jre_shinjuku' }],
      routeFareStationId: 'jre_tokyo',
      routeFareMapByStationId: new Map([['jre_shinjuku', 209], ['jre_shinagawa', 178]]),
      loadedReachableFares: [],
      lastSplitRenderedCandidates: new Map(),
      selectedTargetFares: new Set(),
      splitMustStopIds: [],
    },
    escapeHtml: (s: string) => String(s),
    cleanDisplayStation: (s: string) => String(s).replace(/駅$/, '').trim(),
    readStorageJson: (key: string, fb: unknown) => {
      if (!store.has(key)) return fb;
      return JSON.parse(store.get(key)!);
    },
    writeStorageJson: (key: string, val: unknown) => {
      store.set(key, JSON.stringify(val));
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(JOURNEY_PLANS_SCRIPT + '\n;this.__JourneyState = JourneyState;', sandbox);
  return { sandbox, store };
}

describe('Phase 1D 回帰テスト（マイプラン3×3保存枠管理・1区間ずつ手繰る行程ビルダー）', () => {
  it('renderAppHtml: saved-plans-shell と journey-builder-bar と関連UI/CSSが出力される', () => {
    const html = renderAppHtml();
    assert.match(html, /id="saved-plans-shell"/);
    assert.match(html, /id="journey-builder-bar"/);
    assert.match(html, /\.saved-plans-bar\s*\{/);
    assert.match(html, /\.journey-builder-bar\s*\{/);
    assert.match(html, /js-journey-hop/);
    assert.match(html, /js-save-split-plan/);
    assert.match(html, /🧭 ここで下車→次を手繰る/);
  });

  it('マイプラン保存枠が 3発着ルート × 各3プラン を厳密に制御し、削除後に再保存できる', () => {
    const { sandbox } = createJourneySandbox();
    const savePlan = sandbox.saveSplitPlanRecord as (p: Record<string, unknown>) => {
      ok: boolean;
      action?: string;
      reason?: string;
      limit?: number;
      routeKey?: string;
      planId?: string;
    };
    const removePlan = sandbox.removeSavedSplitPlan as (rk: string, pid: string) => boolean;
    const removeRoute = sandbox.removeSavedSplitRoute as (rk: string) => boolean;
    const getStats = sandbox.getSavedSplitPlansStats as () => {
      routeCount: number;
      maxRoutes: number;
      totalPlans: number;
      maxPerRoute: number;
    };

    const mkLeg = (fId: string, fName: string, tId: string, tName: string, fare: number) => ({
      from_station_id: fId,
      from_station_name: fName,
      to_station_id: tId,
      to_station_name: tName,
      fare,
    });

    // ルート1に3プラン保存 → 4件目は plan_limit
    const r1p1 = savePlan({ legs: [mkLeg('a', 'A', 'x1', 'X1', 200), mkLeg('x1', 'X1', 'b', 'B', 200)], directFare: 400 });
    const r1p2 = savePlan({ legs: [mkLeg('a', 'A', 'x2', 'X2', 200), mkLeg('x2', 'X2', 'b', 'B', 200)], directFare: 400 });
    const r1p3 = savePlan({ legs: [mkLeg('a', 'A', 'x3', 'X3', 200), mkLeg('x3', 'X3', 'b', 'B', 200)], directFare: 400 });
    const r1p4 = savePlan({ legs: [mkLeg('a', 'A', 'x4', 'X4', 200), mkLeg('x4', 'X4', 'b', 'B', 200)], directFare: 400 });
    assert.equal(r1p1.ok, true);
    assert.equal(r1p2.ok, true);
    assert.equal(r1p3.ok, true);
    assert.equal(r1p4.ok, false);
    assert.equal(r1p4.reason, 'plan_limit');
    assert.equal(r1p4.limit, 3);

    // ルート2・ルート3は保存可 → ルート4は route_limit
    assert.equal(savePlan({ legs: [mkLeg('c', 'C', 'd', 'D', 300)] }).ok, true);
    assert.equal(savePlan({ legs: [mkLeg('e', 'E', 'f', 'F', 300)] }).ok, true);
    const r4 = savePlan({ legs: [mkLeg('g', 'G', 'h', 'H', 300)] });
    assert.equal(r4.ok, false);
    assert.equal(r4.reason, 'route_limit');
    assert.equal(r4.limit, 3);
    assert.deepEqual({ ...getStats() }, { routeCount: 3, maxRoutes: 3, totalPlans: 5, maxPerRoute: 3 });

    // ルート1のプランを1件削除すれば4件目が保存でき、ルート削除すればルート4も保存できる
    assert.equal(removePlan(r1p1.routeKey!, r1p1.planId!), true);
    assert.equal(savePlan({ legs: [mkLeg('a', 'A', 'x4', 'X4', 200), mkLeg('x4', 'X4', 'b', 'B', 200)] }).ok, true);
    assert.equal(removeRoute('c->d'), true);
    assert.equal(savePlan({ legs: [mkLeg('g', 'G', 'h', 'H', 300)] }).ok, true);
  });

  it('手繰り行程ビルダーが区間連鎖・同一運賃集計・1区間戻す・マイプラン保存を正しく処理する', async () => {
    const { sandbox } = createJourneySandbox();
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const popHop = sandbox.popJourneyHop as () => Promise<void>;
    const saveJourney = sandbox.saveCurrentJourneyAsPlan as () => Promise<{ ok: boolean; action?: string }>;
    const summarize = sandbox.summarizeLegsStats as (legs: unknown[]) => {
      totalFare: number;
      stopCount: number;
      dominantFare: number | null;
      dominantCount: number;
    };
    const state = sandbox.__JourneyState as { legs: Array<{ from_station_id: string; to_station_id: string; fare: number }> };

    const ok1 = await appendHop('jre_shinjuku', '新宿', { fare: 209, autoAdvance: false });
    const ok2 = await appendHop('jre_kichijoji', '吉祥寺', { fare: 209, autoAdvance: false });
    assert.equal(ok1, true);
    assert.equal(ok2, true);
    assert.equal(state.legs.length, 2);
    assert.equal(state.legs[0].from_station_id, 'jre_tokyo');
    assert.equal(state.legs[0].to_station_id, 'jre_shinjuku');
    assert.equal(state.legs[1].from_station_id, 'jre_shinjuku');
    assert.equal(state.legs[1].to_station_id, 'jre_kichijoji');

    const stats = summarize(state.legs);
    assert.equal(stats.totalFare, 418);
    assert.equal(stats.stopCount, 1);
    assert.equal(stats.dominantFare, 209);
    assert.equal(stats.dominantCount, 2);

    const saved = await saveJourney();
    assert.equal(saved.ok, true);
    assert.equal(saved.action, 'saved');

    await popHop();
    assert.equal(state.legs.length, 1);
    assert.equal(state.legs[0].to_station_id, 'jre_shinjuku');
  });

  it('レンダリングされたインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.doesNotThrow(() => new Function(script));
  });
});
