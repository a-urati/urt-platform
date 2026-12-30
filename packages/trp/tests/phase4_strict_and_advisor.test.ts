import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.ts';
import { renderAppHtml } from '../src/ui.ts';
import { computeLineFareRecommendations } from '../src/line_advisor.ts';
import { getBundledLines } from '../src/graph.ts';

function createEmptyMockDb(): D1Database {
  const emptyStmt = {
    bind: () => emptyStmt,
    all: async () => ({ results: [] }),
    first: async () => null,
    run: async () => ({ success: true }),
    raw: async () => [],
  };
  return {
    prepare: () => emptyStmt,
    batch: async () => [],
    exec: async () => ({ count: 0, duration: 0 }),
    dump: async () => new ArrayBuffer(0),
  } as unknown as D1Database;
}

describe('Phase 4 新機能回帰テスト（厳密分割チェック・路線運賃帯アドバイザー）', () => {
  it('/api/split strictTargetOnly=1 成立ケース: 全候補の全区間運賃が指定運賃帯のみで構成される', async () => {
    const db = createEmptyMockDb();
    const stations = getBundledLines().flatMap((l) => l.stations);
    const kichijoji = stations.find((s) => s.station_name === '吉祥寺');
    const yokohama = stations.find((s) => s.station_name === '横浜');
    assert.ok(kichijoji && yokohama, '吉祥寺・横浜がマスタに存在すること');

    const req = new Request(
      `http://localhost/api/split?from=${encodeURIComponent(kichijoji.station_id)}&to=${encodeURIComponent(yokohama.station_id)}&targetFares=528&maxStops=2&maxExtra=500&strictTargetOnly=1`
    );
    const res = await worker.fetch(req, { DB: db });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      strictTargetOnly?: boolean;
      candidates: Array<{ legs: Array<{ fare: number }> }>;
    };
    assert.equal(body.strictTargetOnly, true);
    assert.ok(body.candidates.length >= 1, '528円全区間一致の成立候補が返ること');
    for (const cand of body.candidates) {
      assert.ok(
        cand.legs.every((leg) => leg.fare === 528),
        '厳密モードの候補は全区間が528円に一致すること'
      );
    }
  });

  it('/api/split strictTargetOnly=1 不成立ケース: 候補0件＋不成立時は惜しい候補ヒントまたは空候補を安全に返す', async () => {
    const db = createEmptyMockDb();
    const stations = getBundledLines().flatMap((l) => l.stations);
    const tokyo = stations.find((s) => s.station_name === '東京');
    const yokohama = stations.find((s) => s.station_name === '横浜');
    assert.ok(tokyo && yokohama);

    const req = new Request(
      `http://localhost/api/split?from=${encodeURIComponent(tokyo.station_id)}&to=${encodeURIComponent(yokohama.station_id)}&targetFares=146&maxStops=1&maxExtra=100&strictTargetOnly=1`
    );
    const res = await worker.fetch(req, { DB: db });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      strictTargetOnly?: boolean;
      candidates: Array<{ legs: Array<{ fare: number }> }>;
      strictRelaxedHints?: Array<{ non_target_fares: number[]; legs: Array<{ fare: number }> }>;
    };
    assert.equal(body.strictTargetOnly, true);
    assert.equal(body.candidates.length, 0, '146円×2回のみで東京→横浜は組めないため0件になること');
    if (body.strictRelaxedHints) {
      assert.ok(body.strictRelaxedHints.length <= 3);
      for (const h of body.strictRelaxedHints) {
        assert.ok(h.non_target_fares.length >= 1);
      }
    }
  });

  it('computeLineFareRecommendations と /api/line-fare-advisor が矛盾のない集計値と実分割コースを返す', async () => {
    const db = createEmptyMockDb();
    const lines = getBundledLines();
    const yamanote = lines.find((l) => l.line_name.includes('山手線')) || lines[0]!;
    const res = await computeLineFareRecommendations({
      db,
      lineName: yamanote.line_name,
      limit: 5,
    });
    assert.ok(res, '路線アドバイザー結果が取得できること');
    assert.ok(res.recommendations.length >= 3 && res.recommendations.length <= 5);

    for (const item of res.recommendations) {
      assert.ok(item.fare > 0);
      assert.ok(item.pair_count >= 1);
      assert.ok(item.suica_ok_pair_count <= item.pair_count, 'Suica可区間数が総区間数を超えないこと');
      assert.ok(item.verified_pair_count <= item.pair_count, '検定済区間数が総区間数を超えないこと');
      assert.ok(item.suica_ok_ratio >= 0 && item.suica_ok_ratio <= 1, 'Suica可率が0〜1の範囲内であること');
      assert.ok(item.anchor_reachable_count <= res.total_stations_on_line);
      if (item.suggested_course) {
        assert.equal(
          item.suggested_course.leg_fares.length,
          item.suggested_course.stop_count + 1,
          '分割コースの区間数と途中下車回数が一致すること'
        );
        assert.ok(item.suggested_course.target_hits >= 1);
      }
    }

    const okRes = await worker.fetch(
      new Request(`http://localhost/api/line-fare-advisor?line=${encodeURIComponent(yamanote.line_name)}&limit=4`),
      { DB: db }
    );
    assert.equal(okRes.status, 200);
    const okJson = (await okRes.json()) as { recommendations: unknown[] };
    assert.ok(okJson.recommendations.length >= 1 && okJson.recommendations.length <= 4);

    const badRes = await worker.fetch(new Request('http://localhost/api/line-fare-advisor'), { DB: db });
    assert.equal(badRes.status, 400);

    const nfRes = await worker.fetch(
      new Request('http://localhost/api/line-fare-advisor?line=__NOT_EXIST_LINE__'),
      { DB: db }
    );
    assert.equal(nfRes.status, 404);
  });

  it('UI配置・厳密モード制御・画面文言・インラインJS構文が既存規約を満たす', () => {
    const html = renderAppHtml();
    assert.ok(html.includes('id="s-strict-target-only"'));
    assert.ok(html.includes('id="line-advisor-panel"'));
    assert.ok(html.includes('id="btn-line-advisor-toggle"'));
    assert.ok(html.includes('getEffectiveStrictTargetOnly()'), 'dirty誤発火防止ヘルパーが含まれること');

    const advisorPos = html.indexOf('id="line-advisor-panel"');
    const routeMapPos = html.indexOf('id="routemap-panel"');
    const journeyPos = html.indexOf('id="journey-builder-bar"');
    assert.ok(advisorPos > 0 && routeMapPos > advisorPos && journeyPos > routeMapPos);

    const visibleHtml = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '');
    assert.doesNotMatch(visibleHtml, /ゾロ目/);

    const scriptMatches = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
    const script = scriptMatches
      .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
      .map((m) => m[2] || '')
      .join('\n');
    assert.doesNotThrow(() => new Function(script));
  });

  it('単一運賃=同一運賃回収／複数運賃=指定運賃のみで構成の出し分けが実実行で正しく切り替わる', () => {
    const html = renderAppHtml();
    const visibleHtml = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '');
    assert.doesNotMatch(visibleHtml, /厳密|通常モード/, '旧文言が画面テキストに残っていないこと');

    const script = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
      .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
      .map((m) => m[2] || '')
      .join('\n');

    const extractFn = (src: string, fnName: string): string => {
      const start = src.indexOf('function ' + fnName + '(');
      assert.ok(start >= 0, fnName + " が見つかること");
      let i = src.indexOf('{', start);
      assert.ok(i >= 0);
      let depth = 0;
      let quote: string | null = null;
      let inLine = false;
      let inBlock = false;
      for (; i < src.length; i++) {
        const ch = src[i];
        const nx = src[i + 1] || '';
        if (inLine) { if (ch === '\n') inLine = false; continue; }
        if (inBlock) { if (ch === '*' && nx === '/') { inBlock = false; i++; } continue; }
        if (quote) { if (ch === '\\') { i++; continue; } if (ch === quote) quote = null; continue; }
        if (ch === '/' && nx === '/') { inLine = true; i++; continue; }
        if (ch === '/' && nx === '*') { inBlock = true; i++; continue; }
        if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
        if (ch === '{') depth++;
        else if (ch === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
      }
      throw new Error(fnName + ' の終端が見つかりません');
    };

    const makeEl = () => {
      const classes = new Set<string>();
      const attrs: Record<string, string> = {};
      return {
        checked: false,
        disabled: false,
        textContent: '',
        value: '',
        innerHTML: '',
        classes,
        classList: {
          toggle(c: string, force?: boolean) {
            if (force === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); }
            else if (force) classes.add(c); else classes.delete(c);
          }
        },
        getAttribute(k: string) { return k in attrs ? attrs[k] : null; },
        setAttribute(k: string, v: string) { attrs[k] = String(v); }
      };
    };

    const els: Record<string, ReturnType<typeof makeEl>> = {
      's-strict-target-only': makeEl(),
      's-strict-row': makeEl(),
      's-strict-note': makeEl(),
      's-strict-label': makeEl(),
      's-target-custom': makeEl()
    };
    const AppState = { selectedTargetFares: new Set<number>(), splitStrictTargetOnly: false };
    const fnSrc = extractFn(script, 'syncSplitStrictToggleUi');
    const parseFareEntries = (raw: string) => ({
      nums: raw.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0)
    });
    const syncStrict = new Function('AppState', 'document', 'parseFareEntries', fnSrc + '\nreturn syncSplitStrictToggleUi;')(AppState, {
      getElementById: (id: string) => els[id] || null
    }, parseFareEntries) as () => void;

    syncStrict();
    assert.equal(els['s-strict-label'].textContent, '選択した運賃のみで構成（全区間一致）');
    assert.equal(els['s-strict-row'].classes.has('is-active'), false);
    assert.equal(els['s-strict-row'].classes.has('is-armed'), false);
    assert.equal(els['s-strict-row'].classes.has('is-empty'), true);

    AppState.splitStrictTargetOnly = true;
    syncStrict();
    assert.equal(els['s-strict-row'].classes.has('is-armed'), true);
    assert.equal(els['s-strict-row'].classes.has('is-empty'), false);
    assert.match(els['s-strict-note'].textContent, /予約中/);

    AppState.selectedTargetFares = new Set([167]);
    els['s-target-custom'].value = '167, 167';
    AppState.splitStrictTargetOnly = true;
    syncStrict();
    assert.equal(els['s-strict-label'].textContent, '167円のみ（同一運賃回収）');
    assert.match(els['s-strict-note'].textContent, /IC 167円 のみ/);
    assert.equal(els['s-strict-row'].classes.has('is-active'), true);
    assert.equal(els['s-strict-row'].classes.has('is-empty'), false);

    els['s-target-custom'].value = '';
    AppState.selectedTargetFares = new Set([167, 209]);
    syncStrict();
    assert.equal(els['s-strict-label'].textContent, '指定運賃（2種類）のみで構成');
    assert.match(els['s-strict-note'].textContent, /2種類/);
  });

  it('路線図→アドバイザー連動の非発火制御・300msデバウンス・Suica別キャッシュが正しく動く', () => {
    const html = renderAppHtml();
    const script = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
      .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
      .map((m) => m[2] || '')
      .join('\n');

    const advStart = script.indexOf('const LineAdvisorCache = new Map();');
    const advEnd = script.indexOf('function setLineAdvisorOpen(');
    assert.ok(advStart >= 0 && advEnd > advStart);

    const attrs: Record<string, string> = {};
    const selEl = { value: '', innerHTML: '', getAttribute: (k: string) => (k in attrs ? attrs[k] : null), setAttribute: (k: string, v: string) => { attrs[k] = String(v); } };
    const metaEl = { textContent: '' };
    const AppState = {
      activeRouteLine: '山手線',
      savedNearLines: [] as string[],
      lineAdvisorOpen: false,
      currentTab: 'reachable',
      reachableSuicaOnly: false
    };
    const syncCalls: Array<{ preferredLine?: string }> = [];
    let pendingTimer: (() => void) | null = null;
    const mod = new Function(
      'AppState', 'CAPITAL_LINE_ORDER', 'StationRegistry', 'escapeHtml', 'document', 'setTimeout', 'clearTimeout', 'syncLineAdvisorPanel',
      script.slice(advStart, advEnd) +
        '\nreturn { LineAdvisorCache, notifyAdvisorRouteLineChanged, getLineAdvisorCachedFaresForAnchor };'
    )(
      AppState,
      ['山手線', '京浜東北線', '中央線'],
      { lines: [{ line_name: '山手線' }, { line_name: '京浜東北線' }, { line_name: '中央線' }, { line_name: '仙石線' }] },
      (v: unknown) => String(v ?? ''),
      { getElementById: (id: string) => (id === 'line-advisor-select' ? selEl : (id === 'line-advisor-meta' ? metaEl : null)) },
      (fn: () => void) => { pendingTimer = fn; return 1; },
      () => { pendingTimer = null; },
      (opts?: { preferredLine?: string }) => { syncCalls.push(opts || {}); }
    ) as {
      LineAdvisorCache: Map<string, { recommendations: Array<{ fare: number }> }>;
      notifyAdvisorRouteLineChanged: (ln: string) => void;
      getLineAdvisorCachedFaresForAnchor: (anchorId: string) => number[] | null;
    };

    mod.notifyAdvisorRouteLineChanged('仙石線');
    assert.equal(selEl.value, '仙石線');
    assert.match(metaEl.textContent, /仙石線.*路線図と連動中/);
    assert.equal(syncCalls.length, 0);
    assert.equal(pendingTimer, null);

    AppState.lineAdvisorOpen = true;
    AppState.currentTab = 'split';
    mod.notifyAdvisorRouteLineChanged('京浜東北線');
    assert.equal(selEl.value, '京浜東北線');
    assert.equal(pendingTimer, null, "分割タブでは裏APIタイマーを起動しないこと");

    AppState.currentTab = 'reachable';
    mod.notifyAdvisorRouteLineChanged('山手線');
    mod.notifyAdvisorRouteLineChanged('中央線');
    assert.equal(syncCalls.length, 0);
    assert.ok(pendingTimer !== null);
    (pendingTimer as () => void)();
    assert.equal(syncCalls.length, 1);
    assert.equal(syncCalls[0].preferredLine, '中央線');

    AppState.activeRouteLine = '中央線';
    mod.LineAdvisorCache.set('中央線|S_TOKYO|0', { recommendations: [{ fare: 167 }, { fare: 209 }] });
    assert.deepEqual(mod.getLineAdvisorCachedFaresForAnchor('S_TOKYO'), [167, 209]);
    AppState.reachableSuicaOnly = true;
    assert.equal(mod.getLineAdvisorCachedFaresForAnchor('S_TOKYO'), null);
  });

  it('ビルダーサジェスト・ミニ分割同一運賃バッジ・履歴クリア2段階確認が仕様通り組み込まれている', () => {
    const html = renderAppHtml();
    assert.ok(html.includes('通常探索へ緩和して再検索'));
    assert.ok(html.includes('✓ 同一運賃を分割タブで検討'));
    assert.ok(!html.includes('line-advisor-exact-badge'), '静的バッジがアクションボタンへ統合されていること');
    assert.ok(html.includes('courseMatchesUserOrigin'), '発駅指定時に別発駅コースを勝手に表示しない制御があること');
    assert.ok(html.includes('data-journey-action="pick-suggest-fare"'));
    assert.ok(html.includes('const editingLeg = isEditing ? JourneyState.legs[JourneyState.editingLegIndex] : null;'));
    assert.ok(html.includes('journey-mini-split-exact'));
    assert.ok(!html.includes('ms._exactCandCount'), '描画関数からStateへ直接プロパティを汚染しないこと');
    assert.ok(html.includes('全履歴クリア ('));
    assert.ok(html.includes('もう一度タップで消去'));
    assert.ok(html.includes('button.ac-history-clear.is-armed'));
    assert.ok(!html.includes('getJourneyPreviousStationId'), '未定義関数名の誤呼び出しが残っていないこと');
  });

  it('国分寺→武蔵浦和の実データで253円（東所沢・-22円）が2分割抽出され大回り高額案や既通・Suica不可駅が除外される', async () => {
    const { computeCorridorMap } = await import('../src/corridor.ts');
    const corridor = computeCorridorMap({ fromId: 'jre_kokubunji', goalId: 'jre_musashiurawa' });
    assert.equal(corridor.ok, true);
    const hTokorozawa = corridor.stations['jre_higashitokorozawa'];
    assert.ok(hTokorozawa);
    assert.equal(hTokorozawa.from_fare, 253);
    assert.equal(hTokorozawa.remaining_fare, 253);
    assert.equal(hTokorozawa.remaining_suica_ok, true);

    const html = renderAppHtml();
    const script = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
      .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
      .map((m) => m[2] || '')
      .join('\n');
    const extractFn = (name: string): string => {
      const fnStart = script.indexOf(`function ${name}(`);
      assert.ok(fnStart >= 0, `${name} が見つかること`);
      let i = script.indexOf('{', fnStart);
      let depth = 0;
      let quote: string | null = null;
      let inLine = false;
      let inBlock = false;
      for (; i < script.length; i++) {
        const ch = script[i];
        const nx = script[i + 1] || '';
        if (inLine) { if (ch === '\n') inLine = false; continue; }
        if (inBlock) { if (ch === '*' && nx === '/') { inBlock = false; i++; } continue; }
        if (quote) { if (ch === '\\') { i++; continue; } if (ch === quote) quote = null; continue; }
        if (ch === '/' && nx === '/') { inLine = true; i++; continue; }
        if (ch === '/' && nx === '*') { inBlock = true; i++; continue; }
        if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
        if (ch === '{') depth++;
        else if (ch === '}') { depth--; if (depth === 0) return script.slice(fnStart, i + 1); }
      }
      assert.fail(`${name} の閉じ括弧が見つかりません`);
    };
    const exact2HelperSrc = extractFn('isCorridorExact2RelayStation');
    const computeExact2 = new Function(
      'sanitizeCorridorMode', 'getJourneyVisitedStationIds', 'getJourneyImmediatePrevStationId', 'parseNullablePositiveFare',
      'CORRIDOR_FORWARD_MAX_RATIO', 'CORRIDOR_DETOUR_MAX_RATIO', 'CORRIDOR_EXACT2_MAX_EXTRA_FARE',
      exact2HelperSrc + '\n' + extractFn('computeCorridorExact2SplitMap') + '\nreturn computeCorridorExact2SplitMap;'
    )(
      (m: string) => (m === 'forward' || m === 'all' ? m : 'detour'),
      () => new Set<string>(),
      () => '',
      (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; },
      1.2, 1.5, 250
    ) as (c: typeof corridor, mode: string, opts?: Record<string, unknown>) => Map<number, { fare: number; count: number; minDetourRatio: number; diffFromDirect: number | null }>;

    const detourRes = computeExact2(corridor, 'detour', { suicaOnly: true });
    assert.equal(detourRes.has(253), true, "253円（東所沢）が2分割候補に抽出されること");
    assert.equal(detourRes.get(253)?.diffFromDirect, -22);
    assert.equal(detourRes.has(440), false, "大回り440円×2(+352円)が除外されること");
    assert.equal(detourRes.has(528), false, "大回り528円×2(+528円)が除外されること");

    const fwdRes = computeExact2(corridor, 'forward', { suicaOnly: true });
    assert.equal(fwdRes.has(253), true, "forwardモードでも東所沢253円が抽出されること");

    const visitedRes = computeExact2(corridor, 'detour', { visitedIds: new Set(['jre_higashitokorozawa']) });
    assert.equal(visitedRes.has(253), false, "既通駅はdetourモードでも2分割候補から除外されること");

    const isExact2 = new Function(
      'sanitizeCorridorMode', 'getJourneyVisitedStationIds', 'getJourneyImmediatePrevStationId', 'parseNullablePositiveFare',
      'CORRIDOR_FORWARD_MAX_RATIO', 'CORRIDOR_DETOUR_MAX_RATIO', 'CORRIDOR_EXACT2_MAX_EXTRA_FARE',
      exact2HelperSrc + '\nreturn isCorridorExact2RelayStation;'
    )(
      (m: string) => (m === 'forward' || m === 'all' ? m : 'detour'),
      () => new Set<string>(),
      () => '',
      (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; },
      1.2, 1.5, 250
    ) as (sid: string, c: typeof corridor, mode: string, opts?: Record<string, unknown>) => { fare: number; ratio: number; diffFromDirect: number | null } | null;

    assert.equal(isExact2('jre_higashitokorozawa', corridor, 'detour', { expectedFare: 253 })?.fare, 253);
    assert.equal(isExact2('jre_higashitokorozawa', corridor, 'detour', { expectedFare: 209 }), null, 'from_fareと不一致のexpectedFareを除外すること');
    const fakePlus100 = {
      ok: true,
      direct_fare: 400,
      stations: {
        s1: { is_goal: false, is_forward: true, from_fare: 250, remaining_fare: 250, detour_ratio: 1.0, suica_ok: true, remaining_suica_ok: true }
      }
    };
    assert.equal(isExact2('s1', fakePlus100 as unknown as typeof corridor, 'detour', { maxExtraFare: 0 }), null, 'maxExtraFare=0は厳格に適用されること');
    assert.equal(isExact2('s1', fakePlus100 as unknown as typeof corridor, 'detour', { maxExtraFare: null })?.diffFromDirect, 100, 'maxExtraFare=nullは既定250円へフォールバックすること');
    assert.equal(isExact2('s1', fakePlus100 as unknown as typeof corridor, 'detour', { maxExtraFare: '' })?.diffFromDirect, 100, 'maxExtraFare=空文字は既定250円へフォールバックすること');
    const fakeMismatch = {
      ok: true,
      direct_fare: 500,
      stations: {
        s2: { is_goal: false, is_forward: true, from_fare: 209, remaining_fare: 253, detour_ratio: 1.0, suica_ok: true, remaining_suica_ok: true }
      }
    };
    assert.equal(isExact2('s2', fakeMismatch as unknown as typeof corridor, 'detour', { expectedFare: 253 }), null, 'from_fare!==remaining_fareのズレを弾くこと');

    const prevRes = computeExact2(corridor, 'detour', { prevStationId: 'jre_higashitokorozawa' });
    assert.equal(prevRes.has(253), false, "直前駅は2分割候補から除外されること");

    const nonSuicaCorridor = {
      ...corridor,
      stations: {
        jre_higashitokorozawa: { ...hTokorozawa, remaining_suica_ok: false }
      }
    };
    const suicaBlocked = computeExact2(nonSuicaCorridor, 'detour', { suicaOnly: true });
    assert.equal(suicaBlocked.has(253), false, "2区間目がSuica不可の中継駅はsuicaOnly時に除外されること");

    assert.ok(html.includes('isCorridorExact2RelayStation'), '到達駅カードとビルダーで2分割中継判定が共通化されていること');
    assert.ok(html.includes('is-exact2-relay'), '2分割中継駅カードの強調クラスが組み込まれていること');
    assert.ok(html.includes('exactGoalFinishFare'), '2手目ゴール最優先は狙い目運賃一致時のみに限定されていること');
    assert.ok(html.includes('ekimei-exact2-badge'), '到達駅カードに2分割中継バッジが組み込まれていること');
    assert.ok(html.includes('is-goal-direct'), '2手目以降のゴール直行サジェストチップが組み込まれていること');
    assert.ok(html.includes('originFaresAligned'), '発駅切替直後の非同期ズレ抑止ガードが組み込まれていること');
    assert.ok(html.includes("qs.set('suicaOnly', '1')"), 'ミニ分割がSuica限定フィルタを引き継ぐこと');
    assert.ok(html.includes('もう一度タップすると固定駅以外の検索履歴をすべて消去します'), '履歴クリア2段階確認のaria-label更新が組み込まれていること');
  });

  it('Step 1.5 回帰: computeExact2境界値・路線外発駅の空探索抑止・目的駅先頭＆下部帯UIが整合する', async () => {
    const db = createEmptyMockDb();
    const lines = getBundledLines();
    const yamanote = lines.find((l) => l.line_name.includes('山手線')) || lines[0]!;
    const offLineRes = await computeLineFareRecommendations({
      db,
      lineName: yamanote.line_name,
      anchorStationId: 'jre_kokubunji',
      limit: 3,
    });
    assert.ok(offLineRes);
    assert.equal(offLineRes.anchor_on_line, false);
    assert.ok(
      offLineRes.recommendations.every((r) => r.suggested_course === null),
      "路線外の発駅指定時は代表駅ベースでの無駄な分割探索を抑止すること"
    );

    const html = renderAppHtml();
    assert.ok(html.includes('ekimei-exact2-row'), '2分割中継バッジがカード下部帯へ配置されていること');
    assert.ok(html.includes('const goalIdStr ='), '目的駅本人を2分割中継駅より先頭に固定する制御があること');
    assert.ok(html.includes('singleCommittedFare'), '残りミニ分割で1区間確定済み運賃が閲覧運賃より優先されること');
    assert.ok(html.includes('自発駅で逆引き'), '路線外発駅時の逆引きボタン起点が明示されていること');
    assert.ok(!html.includes('suggestItems[2] = directGoalEntry'), 'exact2の3枠目を無言上書きするハックが撤去されていること');
    assert.ok(html.includes('const contTgtDiff ='), '3分割以上でも進行中の狙い目運賃がサジェスト上位に残ること');

    const script = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
      .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
      .map((m) => m[2] || '')
      .join('\n');
    const extractFn = (name: string): string => {
      const fnStart = script.indexOf(`function ${name}(`);
      assert.ok(fnStart >= 0);
      let i = script.indexOf('{', fnStart);
      let depth = 0;
      let quote: string | null = null;
      let inLine = false;
      let inBlock = false;
      for (; i < script.length; i++) {
        const ch = script[i];
        const nx = script[i + 1] || '';
        if (inLine) { if (ch === '\n') inLine = false; continue; }
        if (inBlock) { if (ch === '*' && nx === '/') { inBlock = false; i++; } continue; }
        if (quote) { if (ch === '\\') { i++; continue; } if (ch === quote) quote = null; continue; }
        if (ch === '/' && nx === '/') { inLine = true; i++; continue; }
        if (ch === '/' && nx === '*') { inBlock = true; i++; continue; }
        if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
        if (ch === '{') depth++;
        else if (ch === '}') { depth--; if (depth === 0) return script.slice(fnStart, i + 1); }
      }
      assert.fail(`${name} の閉じ括弧が見つかりません`);
    };
    const helpers = new Function(
      'sanitizeCorridorMode', 'getJourneyVisitedStationIds', 'getJourneyImmediatePrevStationId', 'parseNullablePositiveFare',
      'CORRIDOR_FORWARD_MAX_RATIO', 'CORRIDOR_DETOUR_MAX_RATIO', 'CORRIDOR_EXACT2_MAX_EXTRA_FARE',
      extractFn('isCorridorExact2RelayStation') + '\n' + extractFn('computeCorridorExact2SplitMap') + '\nreturn { isCorridorExact2RelayStation, computeCorridorExact2SplitMap };'
    )(
      (m: string) => (m === 'forward' || m === 'all' ? m : 'detour'),
      () => new Set<string>(),
      () => '',
      (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; },
      1.2, 1.5, 250
    ) as {
      isCorridorExact2RelayStation: (sid: string, c: unknown, mode: string, opts?: Record<string, unknown>) => { fare: number; diffFromDirect: number | null } | null;
      computeCorridorExact2SplitMap: (c: unknown, mode: string, opts?: Record<string, unknown>) => Map<number, { fare: number; diffFromDirect: number | null }>;
    };
    const fakePlus100 = {
      ok: true,
      direct_fare: 400,
      stations: {
        s1: { is_goal: false, is_forward: true, from_fare: 250, remaining_fare: 250, detour_ratio: 1.0, suica_ok: true, remaining_suica_ok: true }
      }
    };
    assert.equal(helpers.computeCorridorExact2SplitMap(fakePlus100, 'detour', { maxExtraFare: null }).get(250)?.diffFromDirect, 100, 'computeExact2経由でもnullが既定250円にフォールバックすること');
    assert.equal(helpers.computeCorridorExact2SplitMap(fakePlus100, 'detour', { maxExtraFare: '' }).get(250)?.diffFromDirect, 100, 'computeExact2経由でも空文字が既定250円にフォールバックすること');
    assert.equal(helpers.computeCorridorExact2SplitMap(fakePlus100, 'detour', { maxExtraFare: '   ' }).get(250)?.diffFromDirect, 100, 'computeExact2経由でも空白文字列が既定250円にフォールバックすること');
    assert.equal(helpers.computeCorridorExact2SplitMap(fakePlus100, 'detour', { maxExtraFare: 0 }).has(250), false, 'computeExact2経由でも0は厳格適用されること');
    assert.equal(helpers.isCorridorExact2RelayStation('s1', fakePlus100, 'detour', { expectedFare: true }), null, 'booleanのexpectedFareを安全に拒否すること');
    assert.equal(helpers.isCorridorExact2RelayStation('s1', fakePlus100, 'detour', { expectedFare: '   ' })?.fare, 250, '空白expectedFareは未指定扱いになること');
  });
  it('Step 2A: /api/split includeExactOptions=1 が同一運賃回収案（Suica対応・is_preferred・差額検算）を返却し strictTargetOnly=1 では排他される', async () => {
    const db = createEmptyMockDb();
    const stations = getBundledLines().flatMap((l) => l.stations);
    const kichijoji = stations.find((s) => s.station_name === '吉祥寺');
    const yokohama = stations.find((s) => s.station_name === '横浜');
    assert.ok(kichijoji && yokohama, '吉祥寺・横浜がマスタに存在すること');

    const res = await worker.fetch(
      new Request(
        `http://localhost/api/split?from=${encodeURIComponent(kichijoji.station_id)}&to=${encodeURIComponent(yokohama.station_id)}&targetFares=528&maxStops=2&maxExtra=500&includeExactOptions=1`
      ),
      { DB: db }
    );
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      directFare: number;
      exactOptions?: Array<{
        fare: number;
        hit_count: number;
        stop_count: number;
        total_split_fare: number;
        diff_from_direct: number;
        is_preferred: boolean;
        candidate: { all_suica_ok: boolean; legs: Array<{ fare: number; suica: { ok: boolean } }> };
      }>;
    };
    assert.ok(Array.isArray(body.exactOptions) && body.exactOptions.length >= 1, 'exactOptions が1件以上返ること');
    assert.ok(
      body.exactOptions!.some((o) => o.fare === 528 && o.is_preferred),
      '指定運賃 528円の exactOption が is_preferred=true で含まれること'
    );
    const seenFares = new Set<number>();
    for (const opt of body.exactOptions!) {
      assert.ok(!seenFares.has(opt.fare), '同一 fare が重複しないこと');
      seenFares.add(opt.fare);
      assert.ok(opt.candidate.legs.length >= 2, '2区間以上であること');
      assert.equal(opt.candidate.all_suica_ok, true, '全区間 Suica 対応であること');
      assert.ok(opt.candidate.legs.every((l) => l.suica.ok), '各区間が Suica 対応であること');
      assert.equal(opt.hit_count, opt.candidate.legs.length);
      assert.equal(opt.stop_count, opt.candidate.legs.length - 1);
      assert.equal(opt.total_split_fare, opt.fare * opt.hit_count);
      assert.equal(opt.diff_from_direct, opt.total_split_fare - body.directFare, '直行差額が検算と一致すること');
      assert.ok(opt.diff_from_direct <= 500, 'maxExtra以内であること');
      assert.ok(opt.candidate.legs.every((l) => l.fare === opt.fare), '全区間が opt.fare と一致すること');
      assert.equal(opt.is_preferred, opt.fare === 528, 'is_preferred が targetFares と一致すること');
    }

    const strictRes = await worker.fetch(
      new Request(
        `http://localhost/api/split?from=${encodeURIComponent(kichijoji.station_id)}&to=${encodeURIComponent(yokohama.station_id)}&targetFares=528&maxStops=2&maxExtra=500&strictTargetOnly=1&includeExactOptions=1`
      ),
      { DB: db }
    );
    assert.equal(strictRes.status, 200);
    const strictBody = (await strictRes.json()) as { exactOptions?: unknown[] };
    assert.equal(strictBody.exactOptions, undefined, 'strictTargetOnly=1 時は exactOptions を返さないこと');
  });

  it('Step 2A: /api/split excludeStationIds が途中下車駅・折り返しピボットを除外し mustStopIds 優先および有効直近30駅保持で動作する', async () => {
    const db = createEmptyMockDb();
    const stations = getBundledLines().flatMap((l) => l.stations);
    const tokyo = stations.find((s) => s.station_name === '東京');
    const yokohama = stations.find((s) => s.station_name === '横浜');
    assert.ok(tokyo && yokohama, '東京・横浜がマスタに存在すること');

    const baseRes = await worker.fetch(
      new Request(
        `http://localhost/api/split?from=${encodeURIComponent(tokyo.station_id)}&to=${encodeURIComponent(yokohama.station_id)}&maxStops=2&maxExtra=250&includeExactOptions=1`
      ),
      { DB: db }
    );
    assert.equal(baseRes.status, 200);
    const baseBody = (await baseRes.json()) as {
      candidates: Array<{ legs: Array<{ from_station_id: string; to_station_id: string }> }>;
    };
    assert.ok(baseBody.candidates.length >= 1, '基準候補が1件以上あること');
    const firstMidStop = baseBody.candidates[0].legs[0].to_station_id;

    // 通常探索＋exactOptions からの除外確認
    const exRes = await worker.fetch(
      new Request(
        `http://localhost/api/split?from=${encodeURIComponent(tokyo.station_id)}&to=${encodeURIComponent(yokohama.station_id)}&maxStops=2&maxExtra=250&includeExactOptions=1&excludeStationIds=${encodeURIComponent(firstMidStop)}`
      ),
      { DB: db }
    );
    assert.equal(exRes.status, 200);
    const exBody = (await exRes.json()) as {
      candidates: Array<{ legs: Array<{ to_station_id: string }> }>;
      exactOptions?: Array<{ candidate: { legs: Array<{ to_station_id: string }> } }>;
      excludeStationIds?: string[];
    };
    assert.deepEqual(exBody.excludeStationIds, [firstMidStop]);
    for (const cand of exBody.candidates) {
      const midIds = cand.legs.slice(0, -1).map((l) => l.to_station_id);
      assert.ok(!midIds.includes(firstMidStop), '通常候補の途中下車駅に除外駅が出ないこと');
    }
    for (const opt of exBody.exactOptions || []) {
      const midIds = opt.candidate.legs.slice(0, -1).map((l) => l.to_station_id);
      assert.ok(!midIds.includes(firstMidStop), 'exactOptions の途中下車駅に除外駅が出ないこと');
    }

    // allowBacktrack=1 でも折り返しピボット含め除外されること
    const btRes = await worker.fetch(
      new Request(
        `http://localhost/api/split?from=${encodeURIComponent(tokyo.station_id)}&to=${encodeURIComponent(yokohama.station_id)}&maxStops=2&maxExtra=250&allowBacktrack=1&excludeStationIds=${encodeURIComponent(firstMidStop)}`
      ),
      { DB: db }
    );
    assert.equal(btRes.status, 200);
    const btBody = (await btRes.json()) as {
      candidates: Array<{ legs: Array<{ to_station_id: string }> }>;
    };
    for (const cand of btBody.candidates) {
      const midIds = cand.legs.slice(0, -1).map((l) => l.to_station_id);
      assert.ok(!midIds.includes(firstMidStop), 'allowBacktrack=1 でも除外駅が途中下車駅に出ないこと');
    }

    // mustStopIds 重複時は除外より優先され、実際の返却経路に必須駅が含まれること
    const conflictRes = await worker.fetch(
      new Request(
        `http://localhost/api/split?from=${encodeURIComponent(tokyo.station_id)}&to=${encodeURIComponent(yokohama.station_id)}&maxStops=2&maxExtra=250&mustStopIds=${encodeURIComponent(firstMidStop)}&excludeStationIds=${encodeURIComponent(firstMidStop)}`
      ),
      { DB: db }
    );
    assert.equal(conflictRes.status, 200);
    const conflictBody = (await conflictRes.json()) as {
      excludeStationIds?: string[];
      candidates: Array<{ legs: Array<{ to_station_id: string }> }>;
    };
    assert.equal(conflictBody.excludeStationIds, undefined, 'mustStopIds 重複時は除外リストから落とされること');
    assert.ok(conflictBody.candidates.length >= 1, 'mustStopIds 優先で候補が返ること');
    for (const cand of conflictBody.candidates) {
      const midIds = cand.legs.slice(0, -1).map((l) => l.to_station_id);
      assert.ok(midIds.includes(firstMidStop), '返却経路に mustStopIds の駅が含まれること');
    }

    // 末尾に from/to/無効ID が混ざっていてもフィルタ後に有効直近30駅を保持すること
    const validIds = stations
      .map((s) => s.station_id)
      .filter((id, idx, arr) => id !== tokyo.station_id && id !== yokohama.station_id && arr.indexOf(id) === idx)
      .slice(0, 35);
    assert.equal(validIds.length, 35, 'テスト用35駅が取得できること');
    const noisyExcludes = [...validIds, tokyo.station_id, yokohama.station_id, '__INVALID_ST_ID__'];
    const capRes = await worker.fetch(
      new Request(
        `http://localhost/api/split?from=${encodeURIComponent(tokyo.station_id)}&to=${encodeURIComponent(yokohama.station_id)}&maxStops=1&maxExtra=250&excludeStationIds=${encodeURIComponent(noisyExcludes.join(','))}`
      ),
      { DB: db }
    );
    assert.equal(capRes.status, 200);
    const capBody = (await capRes.json()) as { excludeStationIds?: string[] };
    assert.deepEqual(capBody.excludeStationIds, validIds.slice(-30), '無効ID・発着駅除外後に有効直近30駅が保持されること');
  });

  it('Step 2A: UIスクリプト契約（1往復統合・閲覧バイアス撤廃・明示選択維持・再探索導線）', () => {
    const html = renderAppHtml();
    assert.ok(html.includes("includeExactOptions: '1'"), 'ミニ分割が includeExactOptions=1 を送ること');
    assert.ok(html.includes('data-journey-mini-apply-exact'), '同一運賃案の適用ボタンがあること');
    assert.ok(html.includes('mini-split-retry-with-revisit'), '再下車を含めた再探索導線があること');
    assert.ok(html.includes('mini-split-restore-excludes'), '再下車除外へ戻す導線があること');
    assert.ok(html.includes("targetFareOrigin = 'explicit'"), '明示選択の targetFareOrigin が記録されること');
    assert.ok(html.includes('directMatchesTarget'), '直行行が directMatchesTarget を参照すること');
    const startIdx = html.indexOf('async function openJourneyMiniSplit(opts)');
    const endIdx = html.indexOf('async function applyJourneyMiniSplitCandidate(candIdx)');
    assert.ok(startIdx > 0 && endIdx > startIdx);
    const fnBody = html.slice(startIdx, endIdx);
    assert.ok(!fnBody.includes('AppState.selectedReachableFare'), 'openJourneyMiniSplit から selectedReachableFare 暗黙参照が撤廃されていること');
  });
  it('Step 2B: 分割ボタン表記直感化・行程クリア元発駅復帰・ぴったり運賃クリック時のミニ分割自動展開', async () => {
    const html = renderAppHtml();
    const inlineJs = html.slice(html.indexOf('<script>') + '<script>'.length, html.lastIndexOf('</script>'));
    assert.doesNotThrow(() => new Function(inlineJs), 'Step 2B 改修後もインラインJS構文エラーゼロであること');

    const { JOURNEY_PLANS_SCRIPT } = await import('../src/ui/scripts/journey_plans.ts');
    const makeEl = (id: string) => {
      const classes = new Set<string>();
      return {
        id,
        value: '',
        innerHTML: '',
        textContent: '',
        disabled: false,
        classList: {
          add: (...c: string[]) => c.forEach((x) => classes.add(x)),
          remove: (...c: string[]) => c.forEach((x) => classes.delete(x)),
          toggle: (c: string, f?: boolean) => (f === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (f ? classes.add(c) : classes.delete(c))),
          contains: (c: string) => classes.has(c),
        },
        addEventListener: () => {},
        querySelector: () => null,
        querySelectorAll: () => [],
        getBoundingClientRect: () => ({ height: 0, bottom: 100 }),
      };
    };
    const els: Record<string, ReturnType<typeof makeEl>> = {};
    for (const id of [
      'r-from', 'j-goal', 's-from', 's-to',
      'journey-builder-bar', 'journey-builder-header', 'journey-builder-body',
      'journey-legs-region', 'journey-footer-region', 'journey-fare-bar',
      'journey-goal-bar', 'journey-goal-editor', 'btn-j-goal-cancel-edit',
      'journey-mini-dock', 'saved-plans-shell',
    ]) {
      els[id] = makeEl(id);
    }
    els['r-from'].value = '国分寺';

    const stations: Record<string, { id: string; name: string }> = {
      jre_kokubunji: { id: 'jre_kokubunji', name: '国分寺' },
      jre_higashi_tokorozawa: { id: 'jre_higashi_tokorozawa', name: '東所沢' },
      jre_musashi_urawa: { id: 'jre_musashi_urawa', name: '武蔵浦和' },
    };
    const findStation = (val: string) =>
      Object.values(stations).find((st) => st.name === String(val || '').trim()) || null;

    const splitUrls: string[] = [];
    const syncedOrigins: Array<{ id: string; name: string; fare: number | null }> = [];
    const splitTabTransfers: Array<{ from: string; to: string; targetFare: number | null }> = [];
    let routeMapRenders = 0;

    const AppState: Record<string, unknown> = {
      currentTab: 'reachable',
      lastSearchMode: 'reachable',
      selectedReachableFare: 178,
      lastReachableFare: 178,
      lastReachableFromId: 'jre_kokubunji',
      lastReachableFromName: '国分寺',
      loadedReachableStationId: 'jre_kokubunji',
      loadedReachableFares: [
        { ic_fare: 253, station_count: 8, suica_station_count: 8 },
        { ic_fare: 484, station_count: 5, suica_station_count: 5 },
      ],
      reachableSuicaOnly: false,
      routeFareOverlayEnabled: false,
      routeFareOverlayFare: null,
      cockpitDraftFare: null,
      splitMustStops: [],
      splitCarriedFromJourney: null,
      maxStops: 2,
    };

    const mockApiGet = async (url: string) => {
      const u = String(url);
      if (u.includes('/api/corridor')) {
        const isFromHigashi = u.includes('from=jre_higashi_tokorozawa');
        if (isFromHigashi) {
          return {
            ok: true,
            from_station_id: 'jre_higashi_tokorozawa',
            to_station_id: 'jre_musashi_urawa',
            direct_fare: 253,
            direct_km: 12.0,
            stations: {
              jre_musashi_urawa: {
                from_fare: 253,
                remaining_fare: 0,
                is_goal: true,
                is_forward: true,
                detour_ratio: 1.0,
                suica_ok: true,
                remaining_suica_ok: true,
              },
            },
          };
        }
        return {
          ok: true,
          from_station_id: 'jre_kokubunji',
          to_station_id: 'jre_musashi_urawa',
          direct_fare: 484,
          direct_km: 23.1,
          stations: {
            jre_higashi_tokorozawa: {
              from_fare: 253,
              remaining_fare: 253,
              is_goal: false,
              is_forward: true,
              detour_ratio: 1.05,
              suica_ok: true,
              remaining_suica_ok: true,
            },
            jre_musashi_urawa: {
              from_fare: 484,
              remaining_fare: 0,
              is_goal: true,
              is_forward: true,
              detour_ratio: 1.0,
              suica_ok: true,
              remaining_suica_ok: true,
            },
          },
        };
      }
      if (u.includes('/api/split')) {
        splitUrls.push(u);
        return {
          directFare: 484,
          directMatchesTarget: false,
          excludeStationIds: [],
          candidates: [{
            total_fare: 506,
            diff_from_direct: 22,
            target_hits: 2,
            legs: [
              { from_station_id: 'jre_kokubunji', from_station_name: '国分寺', to_station_id: 'jre_higashi_tokorozawa', to_station_name: '東所沢', fare: 253, line_name: '武蔵野線', suica_ok: true },
              { from_station_id: 'jre_higashi_tokorozawa', from_station_name: '東所沢', to_station_id: 'jre_musashi_urawa', to_station_name: '武蔵浦和', fare: 253, line_name: '武蔵野線', suica_ok: true },
            ],
          }],
          exactOptions: [{
            fare: 253,
            diff_from_direct: 22,
            is_preferred: true,
            candidate: {
              total_fare: 506,
              diff_from_direct: 22,
              target_hits: 2,
              legs: [
                { from_station_id: 'jre_kokubunji', from_station_name: '国分寺', to_station_id: 'jre_higashi_tokorozawa', to_station_name: '東所沢', fare: 253, line_name: '武蔵野線', suica_ok: true },
                { from_station_id: 'jre_higashi_tokorozawa', from_station_name: '東所沢', to_station_id: 'jre_musashi_urawa', to_station_name: '武蔵浦和', fare: 253, line_name: '武蔵野線', suica_ok: true },
              ],
            },
          }],
        };
      }
      return {};
    };

    const sandbox: Record<string, unknown> = {
      console,
      URLSearchParams,
      AppState,
      document: {
        getElementById: (id: string) => els[id] || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {},
      },
      window: { addEventListener: () => {}, innerWidth: 1024 },
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      escapeHtml: (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
      findStationByInputValue: findStation,
      getStationEntryByIdOrName: (id: string, name: string) => {
        if (id && stations[id]) return stations[id];
        return findStation(name);
      },
      formatLinesLabel: () => '中央線',
      syncAllAcControls: () => {},
      renderReachableFareChips: () => {},
      renderReachableResults: () => {},
      renderRouteMap: () => { routeMapRenders += 1; },
      runReachableSearch: async (fare: number) => { AppState.lastReachableFare = fare; },
      syncReachableFares: async (_force: boolean, opts?: { preferredFare?: number | null }) => {
        const cur = findStation(els['r-from'].value);
        if (cur) {
          AppState.loadedReachableStationId = cur.id;
          AppState.lastReachableFromId = cur.id;
          AppState.lastReachableFromName = cur.name;
          syncedOrigins.push({ id: cur.id, name: cur.name, fare: opts?.preferredFare ?? null });
        }
        return { chosenFare: opts?.preferredFare ?? 253, matchedPreferred: Boolean(opts?.preferredFare) };
      },
      switchTab: (tab: string) => { AppState.currentTab = tab; },
      renderSplitMustStopChips: () => {},
      clearSplitTargetSelection: () => {},
      syncSplitFares: async (_f: boolean, opts?: { initialTargetFare?: number | null }) => {
        splitTabTransfers.push({
          from: els['s-from'].value,
          to: els['s-to'].value,
          targetFare: opts?.initialTargetFare ?? null,
        });
      },
      syncSplitOriginGuard: () => {},
      runSplitSearch: async () => {},
      apiGet: mockApiGet,
      fetch: async (url: string) => ({ ok: true, json: async () => mockApiGet(url) }),
    };

    const vm = await import('node:vm');
    vm.createContext(sandbox);
    vm.runInContext(
      JOURNEY_PLANS_SCRIPT +
      '\nthis.__JourneyState = JourneyState;' +
      '\nthis.__syncCorridor = syncJourneyCorridor;' +
      '\nthis.__renderBar = renderJourneyBuilderBar;' +
      '\nthis.__applyInlineFare = applyJourneyInlineFare;' +
      '\nthis.__openMini = openJourneyMiniSplit;' +
      '\nthis.__applyMiniExact = applyJourneyMiniSplitExactOption;' +
      '\nthis.__openMiniInTab = openJourneyMiniSplitInTab;' +
      '\nthis.__clearDraft = clearJourneyDraft;' +
      '\nthis.__popHop = popJourneyHop;' +
      '\nthis.__clearGoal = clearJourneyGoalStation;',
      sandbox
    );

    const state = sandbox.__JourneyState as Record<string, unknown>;
    const syncCorridor = sandbox.__syncCorridor as () => Promise<unknown>;
    const renderBar = sandbox.__renderBar as () => void;
    const applyInlineFare = sandbox.__applyInlineFare as (f: number, o?: Record<string, unknown>) => Promise<void>;
    const applyMiniExact = sandbox.__applyMiniExact as (i: number) => Promise<boolean>;
    const openMiniInTab = sandbox.__openMiniInTab as () => Promise<void>;
    const clearDraft = sandbox.__clearDraft as () => Promise<void>;
    const popHop = sandbox.__popHop as () => Promise<void>;
    const clearGoal = sandbox.__clearGoal as () => Promise<void>;

    // 1) 0区間目ボタン表記と 2分割サジェストの data-suggest-kind（0区間目直行は normal）
    state.collapsed = false;
    state.goalStation = { id: 'jre_musashi_urawa', name: '武蔵浦和' };
    await syncCorridor();
    renderBar();
    assert.match(els['journey-legs-region'].innerHTML, /✂️ 分割案を見る（直行 484円）/);
    assert.match(els['journey-fare-bar'].innerHTML, /data-fare="253" data-suggest-kind="exact2"/);
    assert.match(els['journey-fare-bar'].innerHTML, /data-fare="484" data-suggest-kind="normal"/);

    // 2) 2分割運賃クリック → ミニ分割自動展開 & targetFares=253 / includeExactOptions=1
    await applyInlineFare(253, { autoOpenMiniSplit: true });
    assert.ok(splitUrls.some((u) => u.includes('targetFares=253') && u.includes('includeExactOptions=1')));
    assert.equal((state.miniSplit as { open?: boolean; targetFare?: number })?.open, true);
    assert.equal((state.miniSplit as { targetFare?: number })?.targetFare, 253);

    // 3) ミニ分割展開中に別運賃へ切替 → 追従再探索
    await applyInlineFare(484);
    assert.ok(splitUrls.some((u) => u.includes('targetFares=484')));

    // 4) exactOption 合体でゴール到達 → #r-from は元発駅のまま維持
    await applyInlineFare(253, { autoOpenMiniSplit: true });
    const merged = await applyMiniExact(0);
    assert.equal(merged, true);
    assert.equal((state.legs as unknown[]).length, 2);
    assert.equal(state.goalReached, true);
    assert.equal(els['r-from'].value, '国分寺', 'ゴール到達合体時は #r-from を目的駅へ誤書換しないこと');

    // 5) 1区間戻す → 残り区間の分割ボタン表記が「残りを分割（直行 253円）」になり、253円が goal-direct になる
    await popHop();
    assert.equal(state.miniSplit, null);
    assert.equal(els['r-from'].value, '東所沢');
    renderBar();
    assert.match(els['journey-legs-region'].innerHTML, /✂️ 残りを分割（直行 253円）/);
    assert.match(els['journey-fare-bar'].innerHTML, /data-fare="253" data-suggest-kind="goal-direct"/);

    // 6) 行程クリア → 元の出発駅（国分寺）へ復帰・到達駅再同期・路線図再描画・完全リセット
    state.miniSplit = { open: true, mode: 'remaining', fromId: 'jre_higashi_tokorozawa', toId: 'jre_musashi_urawa' };
    state.targetFareOrigin = 'explicit';
    const beforeMapRenders = routeMapRenders;
    await clearDraft();
    assert.equal((state.legs as unknown[]).length, 0);
    assert.equal(state.miniSplit, null);
    assert.equal(state.targetFare, null);
    assert.equal(state.targetFareOrigin, null);
    assert.equal(state.goalReached, false);
    assert.equal(els['r-from'].value, '国分寺', 'クリア後に元の出発駅へ戻ること');
    assert.ok(syncedOrigins.some((x) => x.id === 'jre_kokubunji' && x.fare === null), '到達駅一覧も元発駅で再同期されること');
    assert.ok(routeMapRenders > beforeMapRenders, 'クリア時に路線図が再描画されること');

    // 7) 分割タブ遷移で exactOptions[0].fare を引き継ぎ & 目的駅解除で miniSplit を破棄
    state.miniSplit = {
      open: true,
      mode: 'remaining',
      fromId: 'jre_kokubunji',
      fromName: '国分寺',
      toId: 'jre_musashi_urawa',
      toName: '武蔵浦和',
      targetFare: null,
      exactOptions: [{ fare: 253 }],
    };
    await openMiniInTab();
    assert.equal(splitTabTransfers[0]?.targetFare, 253);

    state.miniSplit = { open: true, mode: 'remaining' };
    await clearGoal();
    assert.equal(state.miniSplit, null);
  });

});
