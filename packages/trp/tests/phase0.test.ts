import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeFareFromDistances, lookupBaseIcFare } from '../src/fare_rules.ts';
import { getAllStations, getPairBase } from '../src/graph.ts';
import { parseClampedInt, selectPrunedViaStations } from '../src/index.ts';
import { renderAppHtml } from '../src/ui.ts';
import { isAdminAuthorized } from '../src/verifier.ts';

const stationIdByName = (name: string): string => {
  const hit = getAllStations().find((s) => s.station_name === name);
  assert.ok(hit, `駅が見つかりません: ${name}`);
  return hit.station_id;
};

describe('Phase 0 回帰テスト', () => {
  it('parseClampedInt: NaN・空文字・範囲外を安全にフォールバック／クランプする', () => {
    assert.equal(parseClampedInt('abc', 100, 0, 500), 100);
    assert.equal(parseClampedInt('NaN', 2, 1, 3), 2);
    assert.equal(parseClampedInt('', 100, 0, 500), 100);
    assert.equal(parseClampedInt('-50', 100, 0, 500), 0);
    assert.equal(parseClampedInt('999', 100, 0, 500), 500);
    assert.equal(parseClampedInt('2.9', 2, 1, 3), 2);
  });

  it('selectPrunedViaStations: 候補が48駅を超えても中盤・着駅側の狙い目ヒット駅を残す', () => {
    const via = Array.from({ length: 80 }, (_, i) => ({
      id: `st_${i}`,
      fromFare: i < 50 ? 155 + (i % 5) * 10 : 500 + (i - 50) * 10,
      toFare: i < 50 ? 850 : 341,
      suicaOk: true,
    }));
    via.push({ id: 'st_target_far', fromFare: 680, toFare: 341, suicaOk: true });

    const pruned = selectPrunedViaStations({
      viaStations: via,
      directFare: 1000,
      targetSet: new Set([341]),
      suicaOnly: true,
      limit: 48,
    });

    assert.equal(pruned.length, 48);
    assert.ok(pruned.some((v) => v.id === 'st_target_far'));
    for (let i = 1; i < pruned.length; i++) {
      assert.ok(pruned[i - 1].fromFare <= pruned[i].fromFare);
    }
  });

  it('lookupBaseIcFare: 地方交通線単独で computeFareFromDistances と完全一致する', () => {
    for (const km of [2.5, 8.0, 15.2, 31.1, 92.0]) {
      const fromLookup = lookupBaseIcFare('CHIHOU', km, km * 1.1);
      const fromDist = computeFareFromDistances({
        kansenOpKm: 0,
        chihouOpKm: km,
        chihouPseudoKm: km * 1.1,
      }).icFare;
      assert.equal(fromLookup, fromDist, `mismatch at ${km}km`);
    }
  });

  it('renderAppHtml: verify-modal が <script> より前に描画され </body> が1回だけ閉じる', () => {
    const html = renderAppHtml();
    const modalIdx = html.indexOf('id="verify-modal"');
    const scriptIdx = html.indexOf('<script>');
    const closeBodyMatches = html.match(/<\/body>/g) ?? [];
    assert.ok(modalIdx > 0 && scriptIdx > 0 && modalIdx < scriptIdx);
    assert.equal(closeBodyMatches.length, 1);
  });

  it('isAdminAuthorized: ヘッダ一致のみ許可し、不一致・空を拒否する', async () => {
    const env = { DB: {} as D1Database, ADMIN_TOKEN: 'secret-token-123' };
    const okReq = new Request('https://example.com/api/fares/verify', {
      method: 'POST',
      headers: { 'x-admin-token': 'secret-token-123' },
    });
    const ngReq = new Request('https://example.com/api/fares/verify', {
      method: 'POST',
      headers: { 'x-admin-token': 'secret-token-124' },
    });
    const emptyReq = new Request('https://example.com/api/fares/verify', { method: 'POST' });

    assert.equal(await isAdminAuthorized(okReq, env), true);
    assert.equal(await isAdminAuthorized(ngReq, env), false);
    assert.equal(await isAdminAuthorized(emptyReq, env), false);
  });

  it('継続特定区間オーバーライド: 渋谷-横浜(440)・渋谷-吉祥寺(281)・品川-逗子(803)・横浜-逗子(440) が正しく適用される', () => {
    const cases: Array<[string, string, number]> = [
      ['渋谷', '横浜', 440],
      ['渋谷', '東神奈川', 440],
      ['渋谷', '新子安', 440],
      ['恵比寿', '横浜', 440],
      ['恵比寿', '東神奈川', 440],
      ['目黒', '横浜', 440],
      ['渋谷', '吉祥寺', 281],
      ['新宿', '中神', 528],
      ['品川', '逗子', 803],
      ['横浜', '逗子', 440],
      ['高輪ゲートウェイ', '逗子', 902],
    ];
    for (const [a, b, expected] of cases) {
      const detail = getPairBase(stationIdByName(a), stationIdByName(b));
      assert.ok(detail, `ペア取得失敗: ${a}-${b}`);
      assert.equal(detail.ic_fare, expected, `${a}-${b} のIC運賃不一致`);
      assert.equal(detail.fare_category, 'OVERRIDE');
      assert.equal(detail.is_verified, 1);
    }
  });
});
