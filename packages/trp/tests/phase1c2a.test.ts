import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import app, { selectDiverseTopCandidates, selectPrunedViaStations } from '../src/index.ts';
import { getAllStations } from '../src/graph.ts';
import type { SplitCandidate } from '../src/types.ts';

const stationIdByName = (name: string): string => {
  const hit = getAllStations().find((s) => s.station_name === name);
  assert.ok(hit, `駅が見つかりません: ${name}`);
  return hit.station_id;
};

const dummyDb = {
  prepare: () => ({
    bind: () => ({
      all: async () => ({ results: [] }),
      first: async () => null,
    }),
  }),
};

const makeCand = (id: string, overrides: Partial<SplitCandidate>): SplitCandidate => ({
  legs: [
    {
      from_station_id: 'A',
      from_station_name: 'A',
      to_station_id: id,
      to_station_name: id,
      fare: 209,
      fare_category: 'KANSEN',
      is_verified: 1,
      verified_at: null,
      verification_source: null,
      discrepancy_reports: 0,
      is_target_hit: true,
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
    {
      from_station_id: id,
      from_station_name: id,
      to_station_id: 'B',
      to_station_name: 'B',
      fare: 209,
      fare_category: 'KANSEN',
      is_verified: 1,
      verified_at: null,
      verification_source: null,
      discrepancy_reports: 0,
      is_target_hit: true,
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
  stop_count: 1,
  target_hits: 0,
  same_fare_pairs: 2,
  dominant_same_fare: 209,
  dominant_same_count: 2,
  total_split_fare: 418,
  diff_from_direct: 0,
  repeat_bonus_equivalent: 42,
  effective_net_fare: 376,
  effective_net_diff: -42,
  all_verified: true,
  unverified_count: 0,
  has_discrepancy: false,
  all_suica_ok: true,
  non_suica_leg_count: 0,
  suica_area_cross_leg_count: 0,
  total_reentry_minutes: 4,
  total_operating_km: 20,
  detour_km: 0,
  is_backtrack: false,
  score: 1000,
  ...overrides,
});

describe('Phase 1C-2A 回帰テスト（枝刈り距離順・多様性プーリング・実例2件）', () => {
  it('selectPrunedViaStations: pinnedIdsを最優先確保し、fromOpKm指定時は距離昇順で整列する', () => {
    const via = Array.from({ length: 60 }, (_, i) => ({
      id: `v_${i}`,
      fromFare: 209,
      toFare: 341,
      suicaOk: true,
      fromOpKm: 10 - (i % 10) * 0.5,
      toOpKm: 20 + (i % 10) * 0.5,
    }));
    via.push({
      id: 'pinned_far',
      fromFare: 500,
      toFare: 500,
      suicaOk: true,
      fromOpKm: 18,
      toOpKm: 18,
    });

    const pruned = selectPrunedViaStations({
      viaStations: via,
      directFare: 600,
      directOpKm: 30,
      targetSet: new Set([209]),
      suicaOnly: true,
      limit: 48,
      pinnedIds: new Set(['pinned_far']),
    });

    assert.equal(pruned.length, 48);
    assert.ok(pruned.some((v) => v.id === 'pinned_far'), 'pinnedIds指定駅が必ず残ること');
    for (let i = 1; i < pruned.length; i++) {
      assert.ok((pruned[i - 1].fromOpKm ?? 0) <= (pruned[i].fromOpKm ?? 0), 'fromOpKm昇順であること');
    }
  });

  it('selectDiverseTopCandidates: 同一運賃パターンが大量にあってもtarget_hits上位や別パターンを落とさず、同点時は低ロス優先', () => {
    const samePatternFiller = Array.from({ length: 80 }, (_, i) =>
      makeCand(`fill_${i}`, {
        score: 1500 - i,
        target_hits: 1,
        total_split_fare: 671,
      })
    );
    const highHitRare = makeCand('rare_hit', {
      score: 900,
      target_hits: 3,
      total_split_fare: 759,
      diff_from_direct: 143,
    });
    const slowSame = makeCand('slow_same', {
      score: 1500,
      target_hits: 2,
      total_reentry_minutes: 12,
    });
    const fastSame = makeCand('fast_same', {
      score: 1500,
      target_hits: 2,
      total_reentry_minutes: 5,
    });

    const out = selectDiverseTopCandidates([...samePatternFiller, highHitRare, slowSame, fastSame], 60);
    assert.equal(out.length, 60);
    assert.ok(
      out.some((c) => c.legs[0].to_station_id === 'rare_hit'),
      'target_hits上位の別パターンが60枠に残ること'
    );
    const fastIdx = out.findIndex((c) => c.legs[0].to_station_id === 'fast_same');
    const slowIdx = out.findIndex((c) => c.legs[0].to_station_id === 'slow_same');
    assert.ok(fastIdx >= 0 && slowIdx >= 0 && fastIdx < slowIdx, '同スコア時は所要ロスが短い候補が先に来ること');
  });

  it('/api/split 実データ: 武蔵小杉->吉祥寺(209円)で中野経由が同運賃列内で東中野より先に並ぶ', async () => {
    const qs = new URLSearchParams({
      from: stationIdByName('武蔵小杉'),
      to: stationIdByName('吉祥寺'),
      targetFares: '209',
      maxStops: '2',
      maxExtra: '250',
    });
    const res = await app.fetch(new Request(`http://localhost/api/split?${qs}`), { DB: dummyDb as never });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { candidates: SplitCandidate[] };
    const nakanoIdx = data.candidates.findIndex(
      (c) =>
        c.legs.map((l) => l.fare).join('-') === '209-253-209' &&
        c.legs.some((l) => l.to_station_name === '中野')
    );
    const higashiNakanoIdx = data.candidates.findIndex(
      (c) =>
        c.legs.map((l) => l.fare).join('-') === '209-253-209' &&
        c.legs.some((l) => l.to_station_name === '東中野')
    );
    assert.ok(nakanoIdx >= 0, '品川・中野経由(209-253-209)が含まれること');
    if (higashiNakanoIdx >= 0) {
      assert.ok(nakanoIdx < higashiNakanoIdx, '同運賃列では主要拠点・低ロスの中野が東中野より先に出ること');
    }
  });

  it('/api/split 実データ: 吉祥寺->横浜(528円, +500円)で浜松町経由(528円×2回)が最上位になる', async () => {
    const qs = new URLSearchParams({
      from: stationIdByName('吉祥寺'),
      to: stationIdByName('横浜'),
      targetFares: '528',
      maxStops: '2',
      maxExtra: '500',
    });
    const res = await app.fetch(new Request(`http://localhost/api/split?${qs}`), { DB: dummyDb as never });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { candidates: SplitCandidate[] };
    assert.ok(data.candidates.length > 0);
    const top = data.candidates[0];
    assert.equal(top.target_hits, 2);
    assert.ok(
      top.legs.some((l) => l.to_station_name === '浜松町'),
      '1位候補に浜松町経由が含まれること'
    );
  });
});
