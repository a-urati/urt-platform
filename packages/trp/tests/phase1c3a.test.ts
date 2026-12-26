import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/index.ts';
import { getAllStations } from '../src/graph.ts';
import type { SplitCandidate } from '../src/types.ts';
import { renderAppHtml } from '../src/ui.ts';

const dummyDb = {
  prepare() {
    return {
      bind() {
        return {
          all: async () => ({ results: [] }),
          first: async () => null,
        };
      },
      all: async () => ({ results: [] }),
      first: async () => null,
    };
  },
};

function stationIdByName(name: string): string {
  const hit = getAllStations().find((s) => s.station_name === name);
  assert.ok(hit, `駅が見つかりません: ${name}`);
  return hit.station_id;
}

function extractInlineScript(html: string): string {
  const matches = [...html.matchAll(/<script(?:\s([^>]*))?>([\s\S]*?)<\/script>/gi)];
  const jsBodies = matches
    .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
    .map((m) => m[2] || '');
  assert.ok(jsBodies.length >= 1, 'インライン<script>が見つかりません');
  return jsBodies.join('\n');
}

describe('Phase 1C-3A 回帰テスト（必須途中下車駅 mustStopIds・順不同・路線図連携UI）', () => {
  it('/api/split 実データ: mustStopIds 1駅指定（東京->横浜で品川指定）で全候補が品川を経由する', async () => {
    const tokyoId = stationIdByName('東京');
    const yokohamaId = stationIdByName('横浜');
    const shinagawaId = stationIdByName('品川');
    const qs = new URLSearchParams({
      from: tokyoId,
      to: yokohamaId,
      mustStopIds: shinagawaId,
      maxStops: '2',
      maxExtra: '250',
    });
    const res = await app.fetch(new Request(`http://localhost/api/split?${qs}`), { DB: dummyDb as never });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { mustStopIds: string[]; candidates: SplitCandidate[] };
    assert.deepEqual(data.mustStopIds, [shinagawaId]);
    assert.ok(data.candidates.length > 0, '品川経由の候補が1件以上返ること');
    for (const cand of data.candidates) {
      const viaIds = cand.legs.slice(0, -1).map((l) => l.to_station_id);
      assert.ok(viaIds.includes(shinagawaId), `全候補の途中下車駅に品川が含まれること: ${viaIds.join(',')}`);
    }
  });

  it('/api/split 実データ: mustStopIds 2駅を逆順指定＋maxStops=1でも自動引き上げ＆順不同で探索できる', async () => {
    const tokyoId = stationIdByName('東京');
    const ofunaId = stationIdByName('大船');
    const shinagawaId = stationIdByName('品川');
    const yokohamaId = stationIdByName('横浜');
    const qs = new URLSearchParams({
      from: tokyoId,
      to: ofunaId,
      mustStopIds: [yokohamaId, shinagawaId, tokyoId, yokohamaId].join(','),
      maxStops: '1',
      maxExtra: '250',
    });
    const res = await app.fetch(new Request(`http://localhost/api/split?${qs}`), { DB: dummyDb as never });
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      maxStops: number;
      mustStopIds: string[];
      candidates: SplitCandidate[];
    };
    assert.equal(data.maxStops, 2, '必須2駅に対してmaxStopsが自動で2へ引き上げられること');
    assert.deepEqual(data.mustStopIds, [yokohamaId, shinagawaId], '重複と発着駅が除外されること');
    assert.ok(data.candidates.length > 0, '逆順入力でも品川・横浜経由の候補が返ること');
    for (const cand of data.candidates) {
      const viaIds = cand.legs.slice(0, -1).map((l) => l.to_station_id);
      assert.ok(
        viaIds.includes(shinagawaId) && viaIds.includes(yokohamaId),
        `品川と横浜の両方が途中下車駅に含まれること: ${viaIds.join(',')}`
      );
    }
  });

  it('必須途中下車駅の入力UI・路線図「途中下車に追加」トグル・保存枠ポリシーが出力される', () => {
    const html = renderAppHtml();
    assert.match(html, /id="s-must-stops-field"/);
    assert.match(html, /id="s-must-stop-input"/);
    assert.match(html, /id="s-must-stop-chips"/);
    assert.match(html, /id="btn-s-must-stop-kana"/);
    assert.match(html, /data-target="via">途中下車に追加<\/button>/);

    const script = extractInlineScript(html);
    assert.match(script, /getMaxSplitMustStops:\s*\(\)\s*=>\s*3\b/);
    assert.match(script, /getMaxSavedSplitRoutes:\s*\(\)\s*=>\s*3\b/);
    assert.match(script, /getMaxPlansPerSplitRoute:\s*\(\)\s*=>\s*3\b/);
    assert.match(script, /function addSplitMustStopStation\(/);
    assert.match(script, /function removeSplitMustStopStation\(/);
    assert.match(script, /qs\.set\('mustStopIds',/);
  });

  it('レンダリングされたインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.doesNotThrow(() => new Function(script));
  });
});
