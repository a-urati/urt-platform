import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderAppHtml } from '../src/ui.ts';

describe('Phase 1B 回帰テスト（往復UI・並び替え軸・発駅先決め・JS構文）', () => {
  const html = renderAppHtml();

  it('折り返し・往復トグルと発駅先決めガイドがHTMLに出力される', () => {
    assert.ok(html.includes('id="seg-split-backtrack"'), '往復切替セグメントが存在すること');
    assert.ok(html.includes('避ける（通常・おすすめ）'), 'デフォルト選択肢が存在すること');
    assert.ok(html.includes('往復も含める（回数稼ぎ）'), '往復選択肢が存在すること');
    assert.ok(html.includes('id="s-to-origin-hint"'), '発駅先決めガイドが存在すること');
    assert.ok(html.includes('badge-backtrack'), '折り返し・往復バッジのスタイルと描画が存在すること');
  });

  it('並び替え軸に「支払運賃が安い順」と「遠回りが少ない順」が追加されている', () => {
    assert.ok(html.includes("key: 'total_fare'"), 'total_fare ソート軸が存在すること');
    assert.ok(html.includes('支払運賃が安い順'), '支払運賃が安い順ラベルが存在すること');
    assert.ok(html.includes("key: 'detour'"), 'detour ソート軸が存在すること');
    assert.ok(html.includes('遠回りが少ない順'), '遠回りが少ない順ラベルが存在すること');
  });

  it('非同期レース制御（AbortController）と発駅先決めガード（syncSplitOriginGuard）が含まれる', () => {
    assert.ok(html.includes('reachableSearchAbortCtrl'), '到達可能駅検索にAbortControllerがあること');
    assert.ok(html.includes('function syncSplitOriginGuard()'), '発駅先決めガード関数があること');
    assert.ok(html.includes("qs.set('allowBacktrack', '1')"), 'allowBacktrackクエリ送信があること');
  });

  it('レンダリングされたインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map((m) => m[1]);
    assert.ok(scripts.length >= 1, '<script>ブロックが抽出できること');
    for (let i = 0; i < scripts.length; i++) {
      assert.doesNotThrow(() => {
        new Function(scripts[i]);
      }, `インラインscript[${i}]にJavaScript構文エラーがないこと`);
    }
  });
});
