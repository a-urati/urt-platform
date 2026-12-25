import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderAppHtml } from '../src/ui.ts';

describe('Phase 1C-1 回帰テスト（逆引き文言統一・到達駅スワイプ復旧・50音操作感統一）', () => {
  const html = renderAppHtml();

  it('タブ名とIC運賃ラベルが確定文言に更新されている', () => {
    assert.ok(html.includes('>IC運賃から駅を逆引き</button>'), '左タブ名が更新されていること');
    assert.ok(!html.includes('◯円で行ける駅を探す'), '旧タブ名が残っていないこと');
    assert.ok(
      html.includes('>2. 押さえたいIC運賃（額面ちょうど）</label>'),
      '運賃入力ラベルがA案に更新されていること'
    );
    assert.ok(!html.includes('2. 行きたいIC運賃'), '旧運賃ラベルが残っていないこと');
  });

  it('到達駅の路線フィルタ・スワイプ配線とステップ操作が揃っている', () => {
    assert.ok(html.includes('id="reachable-swipe-region"'), 'スワイプ領域が出力されること');
    assert.ok(html.includes('box._reachableFilterOrder = filterOrder;'), '路線フィルタ順がDOMに紐付くこと');
    assert.ok(html.includes('bindReachableSwipe(box);'), 'スワイプリスナがバインドされること');
    assert.ok(
      html.includes("target.closest('#reachable-swipe-region, .reachable-filter-nav')"),
      'ナビバー上とリスト領域の両方でスワイプを受け付けること'
    );
    assert.ok(
      html.includes("box.querySelectorAll('[data-reachable-line-step]')"),
      '前後ステップボタンのクリック配線があること'
    );
    assert.ok(html.includes('filterNavHtml +'), '路線フィルタナビが結果DOMに挿入されること');
    assert.match(
      html,
      /\.reachable-filter-nav,\s*\.reachable-swipe-region\s*\{\s*touch-action:\s*pan-y;\s*\}/,
      'モバイルの縦スクロール共存設定がナビとリスト双方にあること'
    );
  });

  it('50音パネルのスライド演出とtouch-actionが到達駅側と統一されている', () => {
    assert.ok(
      html.includes('class="kana-stations kana-swipe-body'),
      '50音リストにkana-swipe-bodyクラスが付与されスライド演出が有効化されること'
    );
    assert.match(
      html,
      /\.kana-swipe-nav,\s*\.kana-swipe-body\s*\{\s*touch-action:\s*pan-y;\s*\}/,
      '50音パネルでもナビとリスト双方にtouch-action: pan-yが効くこと'
    );
  });

  it('インライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map((m) => m[1]);
    assert.ok(scripts.length >= 1, '<script>ブロックが抽出できること');
    for (let i = 0; i < scripts.length; i++) {
      assert.doesNotThrow(() => {
        new Function(scripts[i]);
      }, `インラインscript[${i}]にJavaScript構文エラーがないこと`);
    }
  });
});
