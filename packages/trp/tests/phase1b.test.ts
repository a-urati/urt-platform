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

  it('発着入れ替えボタン・入力クリアボタン・disabled多層ガード・履歴focus統一・回収運賃選択サマリが含まれる', () => {
    const html = renderAppHtml();
    assert.ok(html.includes('id="btn-s-swap"'), '発着入れ替えボタンが出力されること');
    assert.ok(html.includes('function swapSplitStations()'), '発着入れ替え関数が含まれること');
    assert.ok(html.includes('ac-input-clear-btn'), '入力欄の一発クリアボタンが含まれること');
    assert.ok(html.includes('if (inputEl.disabled || comboBtn.disabled) return;'), 'comboBtnのdisabledガードが含まれること');
    assert.ok(html.includes('if (inputEl.disabled || btnEl.disabled) return;'), '50音ボタンのdisabledガードが含まれること');
    assert.ok(html.includes('id="s-target-selected-bar"'), '回収運賃の選択中サマリ＆すべて解除バーが含まれること');
    assert.ok(html.includes('function clearSplitTargetSelection('), '回収運賃一括リセット関数が含まれること');
    assert.ok(html.includes('const curExact = Boolean(curVal && findStationByInputValue(curVal));'), 'デスクトップfocusでも確定駅名・空欄時に検索履歴プルダウンが開くこと');
  });

  it('入れ替えボタン左寄せ・履歴整合と保存検知・レース安全な回収運賃引き継ぎが含まれる', () => {
    const html = renderAppHtml();
    assert.ok(html.includes('justify-content: flex-start;'), '発着入れ替え行が左寄せであること');
    assert.ok(!html.includes('pendingSplitTargetFare'), '残留リークの原因になるグローバル一時スロットが存在しないこと');
    assert.ok(html.includes("switchTab('split', { skipAutoSync: true })"), '路線図からの分割遷移で二重通信と旧結果フラッシュを防ぐこと');
    assert.ok(html.includes('async function syncSplitFares(forceReload, opts)'), '回収運賃がsyncSplitFaresの引数で安全に渡されること');
    assert.ok(!html.includes('? pending.fare'), '通し運賃pending.fareが回収運賃に誤フォールバックしないこと');
    assert.ok(html.includes('const fareVal = Number(f.ic_fare);'), '回収運賃チップが数値正規化されること');
    assert.ok(html.includes('上の「📌 固定駅」に含まれています'), '固定駅重複時に履歴の案内文が出ること');
    assert.ok(html.includes('[TRP] localStorageへの書き込みに失敗:'), 'localStorage書き込み失敗が握りつぶされず検知できること');
    assert.ok(html.includes('function getStorageIssue()'), 'localStorage利用可否のプローブ関数が含まれること');
    assert.ok(html.includes('ac-history-storage-note'), '保存不可時の控えめなインライン案内スタイルと描画が含まれること');
  });

  it('到着駅ラベル行の鉄道風バッジ化と探索ボタンdirtyパルスが含まれる', () => {
    assert.ok(html.includes('id="s-to-field"'), '到着駅フィールドに状態管理用idがあること');
    assert.ok(html.includes('class="split-field-head"'), '到着駅ラベル行ラッパーが存在すること');
    assert.ok(html.includes('発駅指定待ち'), '鉄道風の控えめな待機バッジ文言が含まれること');
    assert.ok(html.includes('function syncSplitSearchButtonDirty('), '探索ボタンのdirty同期関数が含まれること');
    assert.ok(html.includes('splitDirtyBtnPulse'), '探索ボタンの1回パルスアニメーションが含まれること');
    assert.ok(html.includes('変更した条件で再探索'), '条件変更時のボタン文言が含まれること');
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
