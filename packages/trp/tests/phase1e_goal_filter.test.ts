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

  it('レンダリングされたインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.doesNotThrow(() => new Function(script));
  });
});
