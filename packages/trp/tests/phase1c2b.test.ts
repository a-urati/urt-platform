import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';

function extractInlineScript(html: string): string {
  const matches = [...html.matchAll(/<script(?:\s([^>]*))?>([\s\S]*?)<\/script>/gi)];
  const jsBodies = matches
    .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
    .map((m) => m[2] || '');
  assert.ok(jsBodies.length >= 1, 'インライン<script>が見つかりません');
  return jsBodies.join('\n');
}

describe('Phase 1C-2B 回帰テスト（+500円拡張・同一運賃表記統一・ソート同点判定揃え）', () => {
  it('#seg-extra に +500円まで許容 が追加され、既存0/100/250円と初期active(100円)および2列/4列CSSが揃う', () => {
    const html = renderAppHtml();
    const segMatch = html.match(/<div class="seg-group" id="seg-extra">[\s\S]*?<\/div>/);
    assert.ok(segMatch, '#seg-extra がHTMLに見つかりません');
    const seg = segMatch[0];
    assert.match(seg, /data-val="0">同額以下のみ<\/button>/);
    assert.match(seg, /class="seg-btn active" data-val="100">\+100円まで許容<\/button>/);
    assert.match(seg, /data-val="250">\+250円まで許容<\/button>/);
    assert.match(seg, /data-val="500">\+500円まで許容<\/button>/);
    assert.match(html, /#seg-extra\s*\{\s*grid-template-columns:\s*repeat\(2,\s*1fr\);/);
    assert.match(html, /@media\s*\(min-width:\s*520px\)\s*\{\s*#seg-extra\s*\{\s*grid-template-columns:\s*repeat\(4,\s*1fr\);/);
  });

  it('UI文言が「同一運賃」に統一され、画面テキストに「ゾロ目」が残っていない', () => {
    const html = renderAppHtml();
    const visibleHtml = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '');
    assert.match(visibleHtml, /未選択なら同一運賃\/節約を自動探索/);
    assert.doesNotMatch(visibleHtml, /ゾロ目/);
  });

  it('RankingUnlockPolicy.getMaxSplitExtra() が 500 を返し、seg-extra バインドが上限を参照する', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.match(script, /getMaxSplitExtra:\s*\(\)\s*=>\s*500\b/);
    assert.match(script, /bindSegmentGroup\('seg-extra',[\s\S]*?getMaxSplitExtra\(\)/);
  });

  it('SplitResultsSort が同点時に 所要ロス → 遠回り → 支払運賃 で整列する', () => {
    const script = extractInlineScript(renderAppHtml());
    const startIdx = script.indexOf('function getSplitOverheadMinutes(c)');
    assert.ok(startIdx >= 0, 'getSplitOverheadMinutes が見つかりません');
    const endIdx = script.indexOf('onChange: () => {', startIdx);
    assert.ok(endIdx > startIdx, 'SplitResultsSort の終端が見つかりません');

    const snippet = script.slice(startIdx, endIdx) + '\n      onChange: () => {}\n    });\nresult = SplitResultsSort;';
    const ctx: {
      createSortController: (cfg: unknown) => unknown;
      result: { sortModes: Array<{ key: string; compare: (a: Record<string, unknown>, b: Record<string, unknown>) => number }> } | null;
    } = {
      createSortController: (cfg) => cfg,
      result: null,
    };
    vm.runInNewContext(snippet, ctx);
    assert.ok(ctx.result);

    const byKey = new Map(ctx.result.sortModes.map((m) => [m.key, m.compare]));
    const scoreCmp = byKey.get('score');
    const hitsCmp = byKey.get('target_hits');
    const savingCmp = byKey.get('saving');
    assert.ok(scoreCmp && hitsCmp && savingCmp);

    const slow = {
      score: 100,
      target_hits: 2,
      dominant_same_count: 2,
      effective_net_diff: 0,
      total_split_fare: 418,
      detour_km: 1.8,
      stop_count: 1,
      transfer_timing: { total_overhead_minutes: { current: 15, avg_all_day: 16 } },
      total_reentry_minutes: 6,
    };
    const fast = {
      score: 100,
      target_hits: 2,
      dominant_same_count: 2,
      effective_net_diff: 0,
      total_split_fare: 418,
      detour_km: 1.8,
      stop_count: 1,
      transfer_timing: { total_overhead_minutes: { current: 9, avg_all_day: 10 } },
      total_reentry_minutes: 6,
    };
    const shorter = {
      ...fast,
      detour_km: 0.3,
    };

    assert.ok(scoreCmp(fast, slow) < 0, 'score同点時は所要ロスが短い候補を優先する');
    assert.ok(scoreCmp(shorter, fast) < 0, 'score・所要ロス同点時は遠回りが少ない候補を優先する');
    assert.ok(hitsCmp(fast, slow) < 0, 'target_hits同点時も所要ロスが短い候補を優先する');
    assert.ok(savingCmp(fast, slow) < 0, 'saving同点時も所要ロスが短い候補を優先する');
  });

  it('レンダリングされたインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.doesNotThrow(() => new Function(script));
  });
});
