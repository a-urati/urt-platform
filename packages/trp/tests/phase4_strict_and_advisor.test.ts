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
});
