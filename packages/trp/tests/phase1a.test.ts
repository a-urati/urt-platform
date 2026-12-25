import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estimateLineHeadway } from '../src/headway.ts';
import rootApp, { selectDiverseTopCandidates } from '../src/index.ts';
import type { Env, SplitCandidate } from '../src/types.ts';

function createMockEnv(): Env {
  const mockStmt = {
    bind() {
      return this;
    },
    async all() {
      return { results: [], success: true, meta: {} };
    },
    async first() {
      return null;
    },
    async run() {
      return { success: true, meta: {} };
    },
  };
  return {
    DB: {
      prepare() {
        return mockStmt;
      },
    } as unknown as D1Database,
  };
}

function makeDummyCandidate(overrides: Partial<SplitCandidate> & { key: string }): SplitCandidate {
  const { key, ...rest } = overrides;
  return {
    legs: [
      {
        from_station_id: 'jre_tokyo',
        from_station_name: '東京',
        to_station_id: key,
        to_station_name: key,
        fare: 200,
        fare_category: 'KANSEN',
        is_verified: 1,
        verified_at: null,
        verification_source: null,
        discrepancy_reports: 0,
        is_target_hit: false,
        suica: {
          ok: true,
          suica_areas: ['CAPITAL'],
          has_non_suica: false,
          crosses_area: false,
          exceeds_200km: false,
          reasons: [],
          operating_km: 10,
        },
      },
    ],
    stop_count: 2,
    target_hits: 0,
    same_fare_pairs: 0,
    dominant_same_fare: null,
    dominant_same_count: 1,
    total_split_fare: 600,
    diff_from_direct: 100,
    repeat_bonus_equivalent: 0,
    effective_net_fare: 600,
    effective_net_diff: 100,
    all_verified: true,
    unverified_count: 0,
    has_discrepancy: false,
    all_suica_ok: true,
    non_suica_leg_count: 0,
    suica_area_cross_leg_count: 0,
    total_reentry_minutes: 8,
    total_operating_km: 30,
    detour_km: 5,
    is_backtrack: false,
    score: 100,
    ...rest,
  };
}

describe('Phase 1A 回帰テスト（経路選定・往復オプション・多軸プーリング・headway）', () => {
  it('/api/split 通常モード: 行きつ戻りつ経路が除外され全候補 is_backtrack=false・迂回上限内になる', async () => {
    const res = await rootApp.fetch(
      new Request(
        'https://example.com/api/split?from=jre_tokyo&to=jre_yokohama&maxStops=2&maxExtra=150&targetFares=253'
      ),
      createMockEnv()
    );
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      directOperatingKm: number;
      allowBacktrack: boolean;
      candidates: SplitCandidate[];
    };
    assert.equal(data.allowBacktrack, false);
    assert.ok(data.directOperatingKm > 20);
    assert.ok(data.candidates.length > 0, '通常分割候補が1件以上見つかること');

    const maxAllowedKm = data.directOperatingKm * 1.15 + 3.05;
    for (const cand of data.candidates) {
      assert.equal(cand.is_backtrack, false, '通常モードに折り返し候補が混入しないこと');
      assert.ok(
        cand.total_operating_km <= maxAllowedKm,
        `迂回上限超過: ${cand.total_operating_km}km > ${maxAllowedKm}km`
      );
    }
  });

  it('/api/split allowBacktrack=1: 同一区間往復などの乗車回数稼ぎ候補（is_backtrack=true）が生成される', async () => {
    const res = await rootApp.fetch(
      new Request(
        'https://example.com/api/split?from=jre_tokyo&to=jre_yokohama&maxStops=2&maxExtra=350&targetFares=155&allowBacktrack=1'
      ),
      createMockEnv()
    );
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      allowBacktrack: boolean;
      candidates: SplitCandidate[];
    };
    assert.equal(data.allowBacktrack, true);
    const backtracks = data.candidates.filter((c) => c.is_backtrack);
    assert.ok(backtracks.length > 0, 'allowBacktrack=1 で往復・折り返し候補が生成されること');
    assert.ok(
      backtracks.some((c) => c.legs.length >= 3 && c.legs[0].from_station_id === c.legs[1].to_station_id),
      '発駅近傍の1往復ルート（A→P→A→B）が含まれること'
    );
  });

  it('selectDiverseTopCandidates: おすすめスコアで60位圏外でも節約1位・遠回り最小1位・乗換最小1位を残す', () => {
    const pool: SplitCandidate[] = Array.from({ length: 80 }, (_, i) =>
      makeDummyCandidate({
        key: `mid_${i}`,
        score: 1000 - i,
        effective_net_diff: 80 + i,
        total_split_fare: 600 + i,
        detour_km: 4 + i * 0.2,
        stop_count: 2,
        total_reentry_minutes: 10 + i,
      })
    );
    pool.push(
      makeDummyCandidate({ key: 'best_saving', score: 10, effective_net_diff: -120 }),
      makeDummyCandidate({ key: 'best_detour', score: 9, detour_km: 0 }),
      makeDummyCandidate({ key: 'best_stops', score: 8, stop_count: 1 })
    );

    const picked = selectDiverseTopCandidates(pool, 60);
    const ids = new Set(picked.map((c) => c.legs[0].to_station_id));
    assert.equal(picked.length, 60);
    assert.ok(ids.has('best_saving'), '節約1位が保持されること');
    assert.ok(ids.has('best_detour'), '遠回り最小1位が保持されること');
    assert.ok(ids.has('best_stops'), '乗換最小1位が保持されること');
  });

  it('estimateLineHeadway: 鶴見線・常磐線郊外区間・仙石線・ローカル支線の本数差を正しく識別する', () => {
    const tsurumiMain = estimateLineHeadway('鶴見線（鶴見〜扇町）', 'DENSHA', 'weekday');
    const tsurumiOkawa = estimateLineHeadway('鶴見線・大川支線（安善〜大川）', 'DENSHA', 'weekday');
    const jobanUrban = estimateLineHeadway('常磐線（上野〜取手）', 'DENSHA', 'weekday');
    const jobanNorth = estimateLineHeadway('常磐線（大津港〜岩沼）', 'KANSEN', 'weekday');
    const senseki = estimateLineHeadway('仙石線（あおば通〜石巻）', 'KANSEN', 'weekday');

    assert.equal(tsurumiMain.daytime, 20);
    assert.equal(tsurumiOkawa.daytime, 60);
    assert.equal(jobanUrban.daytime, 8);
    assert.equal(jobanNorth.daytime, 60);
    assert.equal(senseki.daytime, 18);
  });
});
