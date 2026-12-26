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

function createUxSandbox(zoneMapByFrom: Record<string, Record<string, number>>) {
  const store = new Map<string, string>();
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
      const m = url.match(/from=([^&]+)/);
      const fromId = m ? decodeURIComponent(m[1]) : '';
      return { station_fares: zoneMapByFrom[fromId] || {} };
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
  return { sandbox, store };
}

describe('Phase 1D-UX 回帰テスト（追従ビルダー配置・路線図駅名標・インライン運賃切替・途中区間再編集・通し差額バグ修正）', () => {
  it('手繰り行程ビルダーが #routemap-panel と #results の間に配置され sticky CSS・インライン運賃切替・駅名標バーが揃う', () => {
    const html = renderAppHtml();
    const rmIdx = html.indexOf('id="routemap-panel"');
    const jbIdx = html.indexOf('id="journey-builder-bar"');
    const resIdx = html.indexOf('id="results"');
    assert.ok(rmIdx > 0 && jbIdx > rmIdx && resIdx > jbIdx, 'routemap -> journey-builder -> results の順であること');
    assert.match(html, /\.journey-builder-bar\s*\{[\s\S]*position:\s*sticky/);
    assert.match(html, /id="reachable-inline-fare-select"/);
    assert.match(html, /data-reachable-fare-step="-1"/);
    assert.match(html, /🧭 行程に追加/);
    assert.match(html, /駅名標タップで駅情報・駅ナカ飲食を開く/);
  });

  it('マイプラン保存時: directFare が null の旧データでも通し同額誤表記にならず、新規手繰り保存は発駅→着駅の実測通し運賃で差額算出する', async () => {
    const { sandbox, store } = createUxSandbox({
      jre_tokyo: { jre_shinjuku: 209, jre_kichijoji: 318 },
      jre_shinjuku: { jre_kichijoji: 209 },
    });

    store.set('trp_saved_split_plans_v1', JSON.stringify({
      routes: [{
        routeKey: 'jre_tokyo->jre_kichijoji',
        fromId: 'jre_tokyo',
        fromName: '東京',
        toId: 'jre_kichijoji',
        toName: '吉祥寺',
        plans: [{
          planId: 'legacy_bug',
          source: 'journey',
          totalFare: 418,
          directFare: null,
          diffFromDirect: 0,
          legs: [
            { from_station_id: 'jre_tokyo', from_station_name: '東京', to_station_id: 'jre_shinjuku', to_station_name: '新宿', fare: 209 },
            { from_station_id: 'jre_shinjuku', from_station_name: '新宿', to_station_id: 'jre_kichijoji', to_station_name: '吉祥寺', fare: 209 },
          ],
        }],
      }],
    }));

    const loadSaved = sandbox.loadSavedSplitPlansData as () => {
      routes: Array<{ plans: Array<{ directFare: number | null; diffFromDirect: number | null }> }>;
    };
    const repaired = loadSaved();
    assert.equal(repaired.routes[0].plans[0].directFare, null);
    assert.equal(repaired.routes[0].plans[0].diffFromDirect, null);

    store.clear();
    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const saveJourney = sandbox.saveCurrentJourneyAsPlan as () => Promise<{ ok: boolean }>;
    await appendHop('jre_shinjuku', '新宿', { fare: 209, autoAdvance: false });
    await appendHop('jre_kichijoji', '吉祥寺', { fare: 209, autoAdvance: false });
    const res = await saveJourney();
    assert.equal(res.ok, true);

    const saved = loadSaved();
    const p = saved.routes[0].plans[0];
    assert.equal(p.directFare, 318);
    assert.equal(p.diffFromDirect, 100);
  });

  it('途中区間の作り直し（spliceモード）で第1区間を変更すると第2区間運賃が自動再計算され全やり直し不要になる', async () => {
    const { sandbox } = createUxSandbox({
      jre_tokyo: { jre_shinjuku: 209, jre_shinagawa: 178, jre_kichijoji: 318 },
      jre_shinjuku: { jre_kichijoji: 209 },
      jre_shinagawa: { jre_kichijoji: 318 },
    });

    const appendHop = sandbox.appendJourneyHop as (id: string, name: string, opts?: Record<string, unknown>) => Promise<boolean>;
    const state = sandbox.__JourneyState as {
      legs: Array<{ from_station_id: string; to_station_id: string; fare: number }>;
      editingLegIndex: number | null;
      editReplaceMode: string;
    };

    await appendHop('jre_shinjuku', '新宿', { fare: 209, autoAdvance: false });
    await appendHop('jre_kichijoji', '吉祥寺', { fare: 209, autoAdvance: false });

    state.editingLegIndex = 0;
    state.editReplaceMode = 'splice';
    const ok = await appendHop('jre_shinagawa', '品川', { fare: 178, autoAdvance: false });
    assert.equal(ok, true);
    assert.equal(state.editingLegIndex, null);
    assert.equal(state.legs.length, 2);
    assert.equal(state.legs[0].to_station_id, 'jre_shinagawa');
    assert.equal(state.legs[0].fare, 178);
    assert.equal(state.legs[1].from_station_id, 'jre_shinagawa');
    assert.equal(state.legs[1].to_station_id, 'jre_kichijoji');
    assert.equal(state.legs[1].fare, 318);
  });

  it('レンダリングされたインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.doesNotThrow(() => new Function(script));
  });
});
