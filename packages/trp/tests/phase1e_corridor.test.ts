import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeCorridorMap } from '../src/corridor.ts';

describe('Phase 1E-1 回帰テスト（/api/corridor 距離・迂回・残り運賃エンジン）', () => {
  it('東京→横浜: 品川・川崎は前進＆直行沿い、上野・大宮は逆方向(is_forward=false)と判定される', () => {
    const res = computeCorridorMap({ fromId: 'jre_tokyo', goalId: 'jre_yokohama' });
    assert.equal(res.ok, true);
    assert.ok(res.direct_km > 25 && res.direct_km < 32, `direct_km=${res.direct_km}`);
    assert.ok(res.direct_fare != null && res.direct_fare > 400, `direct_fare=${res.direct_fare}`);

    const yokohama = res.stations['jre_yokohama'];
    assert.ok(yokohama);
    assert.equal(yokohama.is_goal, true);
    assert.equal(yokohama.remaining_km, 0);
    assert.equal(yokohama.remaining_fare, 0);
    assert.equal(yokohama.detour_ratio, 1);

    const shinagawa = res.stations['jre_shinagawa'];
    assert.ok(shinagawa);
    assert.equal(shinagawa.is_forward, true);
    assert.equal(shinagawa.detour_km, 0);
    assert.ok(shinagawa.remaining_fare > 0 && shinagawa.from_fare > 0);

    const kawasaki = res.stations['jre_kawasaki'];
    assert.ok(kawasaki);
    assert.equal(kawasaki.is_forward, true);
    assert.ok(kawasaki.detour_ratio <= 1.05);

    const ueno = res.stations['jre_ueno'];
    assert.ok(ueno);
    assert.equal(ueno.is_forward, false);
    assert.ok(ueno.detour_km > 5);
  });

  it('武蔵小杉→吉祥寺: 中野・新宿など並行・経由候補に remaining_fare と detour_ratio が返る', () => {
    const res = computeCorridorMap({ fromId: 'jre_musashikosugi', goalId: 'jre_kichijoji' });
    assert.equal(res.ok, true);
    const shinjuku = res.stations['jre_shinjuku'];
    const nakano = res.stations['jre_nakano'];
    assert.ok(shinjuku && nakano);
    assert.equal(shinjuku.is_forward, true);
    assert.equal(nakano.is_forward, true);
    assert.ok(nakano.remaining_km < shinjuku.remaining_km);
    assert.ok(nakano.remaining_fare > 0);
  });

  it('周回（発駅＝目的駅）および未収録駅IDで安全に ok=false を返す', () => {
    const same = computeCorridorMap({ fromId: 'jre_tokyo', goalId: 'jre_tokyo' });
    assert.equal(same.ok, false);
    assert.equal(same.reason, 'same_station');

    const missing = computeCorridorMap({ fromId: 'jre_tokyo', goalId: 'jre_unknown_station_999' });
    assert.equal(missing.ok, false);
    assert.equal(missing.reason, 'station_not_found');
  });
});
