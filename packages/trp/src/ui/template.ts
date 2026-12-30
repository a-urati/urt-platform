export const APP_BODY_HTML = `
<body>
  <header>
    <div class="header-inner">
      <div class="header-title-wrap">
        <svg width="46" height="40" viewBox="0 0 46 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect x="2" y="8" width="26" height="22" rx="4" fill="#ffffff" fill-opacity="0.16" stroke="#ffffff" stroke-width="1.6"/>
          <rect x="5" y="12" width="20" height="7" rx="1.5" fill="#d7f3e7"/>
          <rect x="2" y="21" width="26" height="3" fill="#6ee7b7"/>
          <circle cx="8" cy="27" r="1.6" fill="#ffffff"/>
          <circle cx="22" cy="27" r="1.6" fill="#ffffff"/>
          <rect x="27" y="13" width="15" height="11" rx="2.5" fill="#fbbf24" stroke="#ffffff" stroke-width="1.4"/>
          <path d="M31 17.5H38" stroke="#78350f" stroke-width="1.4" stroke-linecap="round"/>
          <circle class="ic-wave" cx="36" cy="20" r="8" stroke="#a7f3d0" stroke-width="1.5"/>
        </svg>
        <div>
          <h1>TRP — Suica同一運賃・分割ナビ</h1>
          <p>JR東日本SuicaエリアのIC実運賃逆引き＆多段途中下車パズル計算</p>
        </div>
      </div>
      <div class="header-actions">
        <button type="button" id="btn-open-repeat-modal" class="header-repeat-btn" aria-haspopup="dialog" aria-controls="repeat-modal" title="今月のリピートポイント乗車回数を管理">🔄 進捗</button>
        <button type="button" id="ios-font-toggle" class="ios-font-toggle hidden" aria-label="文字サイズを切り替え（iOS用）" title="文字サイズを切り替え（標準 / 大 / 特大）">文字 標準</button>
      </div>
    </div>
  </header>
  <main>
    <div class="tabs">
      <button class="tab-btn active" id="tab-reachable" type="button">IC運賃から駅を逆引き</button>
      <button class="tab-btn" id="tab-split" type="button">途中下車・分割ルート</button>
    </div>

    <section id="repeat-mini-bar" class="repeat-mini-bar hidden" aria-label="今月のリピートポイント進捗"></section>
    <section id="saved-plans-shell" class="saved-plans-shell" aria-label="保存済みマイプラン"></section>

    <section id="panel-reachable" class="card">
      <div class="field">
        <label>1. 出発駅（漢字・読み仮名入力 / 50音 / 路線図から選択）</label>
        <div class="row">
          <div class="input-wrap">
            <input id="r-from" autocomplete="off" placeholder="例: 東京 / とうきょう / 新宿" />
            <div class="ac-dropdown hidden" id="ac-r-from"></div>
          </div>
          <button class="btn btn-sub btn-kana" id="btn-r-from-kana" type="button" aria-expanded="false" aria-controls="kp-r-from">50音</button>
          <button class="btn btn-sub" id="btn-r-nearest" type="button">現在地</button>
        </div>
        <div class="journey-origin-same-warn hidden" id="r-from-goal-warn" role="status"></div>
        <div class="kana-picker hidden" id="kp-r-from"></div>
        <div class="freq-origins-bar hidden" id="r-freq-origins"></div>
        <div class="chips hidden" id="r-nearest-chips"></div>
      </div>
      <div class="field">
        <div class="fare-field-head">
          <label class="fare-field-label">2. 押さえたいIC運賃（額面ちょうど）</label>
          <span class="fare-head-status hidden" id="r-fare-status" aria-live="polite"></span>
        </div>
        <div class="fare-selector-box">
          <div class="chips-hint" id="r-fares-hint">※出発駅を選ぶと、その駅から実際に行ける全IC運賃の一覧が表示されます</div>
          <div class="chips" id="r-fare-chips"></div>
        </div>
      </div>
    </section>

    <section id="panel-split" class="card hidden">
      <div class="field">
        <label>出発駅</label>
        <div class="row">
          <div class="input-wrap">
            <input id="s-from" autocomplete="off" placeholder="例: 東京 / とうきょう / 大宮" />
            <div class="ac-dropdown hidden" id="ac-s-from"></div>
          </div>
          <button class="btn btn-sub btn-kana" id="btn-s-from-kana" type="button" aria-expanded="false" aria-controls="kp-s-from">50音</button>
          <button class="btn btn-sub" id="btn-s-nearest" type="button">現在地</button>
        </div>
        <div class="kana-picker hidden" id="kp-s-from"></div>
        <div class="freq-origins-bar hidden" id="s-freq-origins"></div>
        <div class="chips hidden" id="s-nearest-chips"></div>
      </div>
      <div class="split-swap-row">
        <button class="btn-swap-stations" id="btn-s-swap" type="button" disabled title="出発駅と到着駅の両方を入力すると入れ替えできます">⇅ 出発駅と到着駅を入れ替え</button>
      </div>
      <div class="field" id="s-to-field">
        <div class="split-field-head">
          <label for="s-to" id="s-to-label">到着駅</label>
          <span class="split-origin-hint hidden" id="s-to-origin-hint" role="note" title="先に出発駅を選択すると、到着駅を入力できます"><span class="split-origin-hint-lamp" aria-hidden="true"></span><span>発駅指定待ち</span></span>
        </div>
        <div class="row">
          <div class="input-wrap">
            <input id="s-to" autocomplete="off" placeholder="例: 横浜 / よこはま / 八王子" />
            <div class="ac-dropdown hidden" id="ac-s-to"></div>
          </div>
          <button class="btn btn-sub btn-kana" id="btn-s-to-kana" type="button" aria-expanded="false" aria-controls="kp-s-to">50音</button>
        </div>
        <div class="kana-picker hidden" id="kp-s-to"></div>
      </div>
      <div class="field" id="s-must-stops-field">
        <div class="split-field-head">
          <label for="s-must-stop-input" id="s-must-stop-label">必ず途中下車する駅（任意・最大3駅・順不同）</label>
          <span class="split-must-stop-count" id="s-must-stop-count">0 / 3駅</span>
        </div>
        <div class="row">
          <div class="input-wrap">
            <input id="s-must-stop-input" autocomplete="off" placeholder="例: 品川 / 大宮 / 中野（追加して複数指定可）" />
            <div class="ac-dropdown hidden" id="ac-s-must-stop"></div>
          </div>
          <button class="btn btn-sub btn-kana" id="btn-s-must-stop-kana" type="button" aria-expanded="false" aria-controls="kp-s-must-stop">50音</button>
        </div>
        <div class="kana-picker hidden" id="kp-s-must-stop"></div>
        <div class="split-must-stop-chips hidden" id="s-must-stop-chips" role="list" aria-label="指定中の必須途中下車駅"></div>
        <div class="chips-hint hidden" id="s-must-stop-notice" role="status" aria-live="polite"></div>
      </div>
      <div class="field">
        <label>回収したいIC運賃（複数タップ可・未選択なら同一運賃/節約を自動探索）</label>
        <div class="chips-hint" id="s-target-hint">※出発駅を選ぶと、利用可能なIC運賃チップが表示されます（直接入力も可）</div>
        <div class="split-target-selected-bar hidden" id="s-target-selected-bar" role="status" aria-live="polite"></div>
        <div class="chips" id="s-target-chips"></div>
        <input id="s-target-custom" type="text" placeholder="直接指定（カンマ区切り可 例: 155, 199, 209）" style="margin-top:6px; padding:9px 10px;" />
        <div class="split-strict-row is-empty" id="s-strict-row">
          <span class="split-strict-subhead">└ 選択運賃の適用条件（サブオプション）</span>
          <label class="split-strict-toggle">
            <input type="checkbox" id="s-strict-target-only" />
            <span id="s-strict-label">選択した運賃のみで構成（全区間一致）</span>
          </label>
          <span class="split-strict-note" id="s-strict-note">※上で回収したいIC運賃を1つ以上選ぶと有効になります（チップ・直接入力の両方に対応）</span>
        </div>
      </div>
      <div class="field">
        <label>途中下車の最大回数</label>
        <div class="seg-group" id="seg-stops">
          <button type="button" class="seg-btn" data-val="1">1回まで（2分割）</button>
          <button type="button" class="seg-btn active" data-val="2">2回まで（3分割）</button>
          <button type="button" class="seg-btn" data-val="3">3回まで（4分割）</button>
        </div>
      </div>
      <div class="field">
        <label>通し運賃からの許容上乗せ額</label>
        <div class="seg-group" id="seg-extra">
          <button type="button" class="seg-btn" data-val="0">同額以下のみ</button>
          <button type="button" class="seg-btn active" data-val="100">+100円まで許容</button>
          <button type="button" class="seg-btn" data-val="250">+250円まで許容</button>
          <button type="button" class="seg-btn" data-val="500">+500円まで許容</button>
        </div>
      </div>
      <div class="field">
        <label>Suica利用可否フィルタ</label>
        <div class="seg-group" id="seg-split-suica">
          <button type="button" class="seg-btn active" data-val="0">すべて表示（非対応含む）</button>
          <button type="button" class="seg-btn" data-val="1">Suica利用可能ルートのみ</button>
        </div>
      </div>
      <div class="field">
        <label>折り返し・往復ルート</label>
        <div class="seg-group" id="seg-split-backtrack">
          <button type="button" class="seg-btn active" data-val="0">避ける（通常・おすすめ）</button>
          <button type="button" class="seg-btn" data-val="1">往復も含める（回数稼ぎ）</button>
        </div>
      </div>
      <button class="btn" id="btn-s-search" type="button" style="width:100%">分割ルートを探索</button>
    </section>
    <section id="line-advisor-panel" class="card line-advisor-panel" aria-label="よく使う路線の回収しやすい運賃帯アドバイザー">
      <div class="line-advisor-head">
        <div class="line-advisor-title-wrap">
          <h2 class="line-advisor-title">よく使う路線の回収しやすい運賃帯（上位3〜5件）</h2>
          <p class="meta line-advisor-meta" id="line-advisor-meta">路線ごとの回収しやすいIC運賃帯と分割コース候補を確認できます</p>
        </div>
        <button type="button" class="btn btn-sub line-advisor-toggle-btn" id="btn-line-advisor-toggle" aria-expanded="false" aria-controls="line-advisor-body">開く</button>
      </div>
      <div id="line-advisor-body" class="line-advisor-body hidden">
        <div class="line-advisor-controls">
          <select id="line-advisor-select" class="line-advisor-select" aria-label="分析する路線を選択"></select>
          <button type="button" class="btn btn-sub line-advisor-refresh-btn" id="btn-line-advisor-refresh">再集計</button>
        </div>
        <div id="line-advisor-list" class="line-advisor-list"></div>
      </div>
    </section>


    <section id="routemap-panel" class="card">
      <div class="routemap-header" id="routemap-header">
        <div class="routemap-title-wrap">
          <h2 class="routemap-title" id="routemap-title"><svg class="train-face-icon routemap-title-icon" viewBox="0 0 24 22" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="2" y="2" width="20" height="18" rx="4" fill="#ffffff" stroke="#1e293b" stroke-width="1.8"/><rect x="5" y="4.8" width="14" height="5.5" rx="1.4" fill="#1e293b"/><rect x="2.9" y="11.7" width="18.2" height="3.2" fill="var(--rm-line-color, #0b6e4f)" stroke="rgba(15,23,42,0.18)" stroke-width="0.4"/><circle cx="6.8" cy="17.2" r="1.2" fill="#475569"/><circle cx="17.2" cy="17.2" r="1.2" fill="#475569"/></svg><span id="routemap-title-text">路線図から駅をタップして選択</span></h2>
          <select class="routemap-header-near-select hidden" id="routemap-header-near-select" aria-label="お気に入り・現在地路線を切り替え" title="お気に入り・現在地路線を切り替え"></select>
        </div>
        <div class="routemap-actions">
          <button type="button" class="routemap-collapse-btn" id="btn-routemap-collapse" aria-expanded="true">路線図を畳む ▴</button>
          <button type="button" class="btn-near-line" id="btn-routemap-near-line" title="現在地周辺の路線を一時的に表示">📍 現在地付近</button>
          <div class="target-toggle hidden" id="routemap-split-target">
            <button type="button" class="active" data-target="from">出発駅にセット</button>
            <button type="button" data-target="to">到着駅にセット</button>
            <button type="button" data-target="via">途中下車に追加</button>
          </div>
        </div>
      </div>
      <div class="routemap-collapsed-bar" id="routemap-collapsed-bar" role="button" tabindex="0" aria-label="路線図を開く">
        <div class="routemap-collapsed-meta" id="routemap-collapsed-meta">路線図を開く</div>
        <div class="routemap-mini-rail" aria-hidden="true">
          <span class="routemap-mini-dot"></span>
          <span class="routemap-mini-dot"></span>
          <span class="routemap-mini-dot is-origin"></span>
          <span class="routemap-mini-dot"></span>
          <span class="routemap-mini-dot"></span>
        </div>
      </div>
      <div class="routemap-body" id="routemap-body">
        <div class="routemap-saved-bar" id="routemap-saved-bar"></div>
        <div class="routemap-near-bar hidden" id="routemap-near-bar"></div>
        <div class="routemap-line-picker-bar" id="routemap-line-picker-bar">
          <div class="routemap-line-picker-cur" id="routemap-line-picker-cur">路線を読み込み中...</div>
          <div class="routemap-line-picker-actions">
            <span class="routemap-line-step-group" role="group" aria-label="前後の路線に切り替え">
              <button type="button" class="routemap-line-step-btn" id="btn-routemap-line-prev" aria-label="前の路線へ" title="前の路線へ">‹</button>
              <button type="button" class="routemap-line-step-btn" id="btn-routemap-line-next" aria-label="次の路線へ" title="次の路線へ">›</button>
            </span>
            <button type="button" class="routemap-save-line-btn" id="btn-routemap-save-line" title="表示中の路線をお気に入り路線に登録／解除">＋ お気に入り</button>
            <button type="button" class="routemap-tabs-toggle" id="btn-routemap-tabs-toggle" aria-expanded="false" aria-controls="routemap-line-tabs">路線を切替 ▾</button>
          </div>
        </div>
        <div class="routemap-groups collapsed" id="routemap-line-tabs"></div>
        <div class="routemap-track">
          <div class="routemap-line-title" id="routemap-current-line-title"></div>
          <div class="routemap-other-hits hidden" id="routemap-other-hits" aria-label="該当駅がある他路線へのショートカット"></div>
          <div class="routemap-viewport" id="routemap-viewport">
            <div class="routemap-float-bar" id="routemap-float-bar">
              <div class="routemap-float-left" id="routemap-float-left"></div>
              <div class="routemap-float-right" id="routemap-float-right"></div>
            </div>
            <div class="routemap-scroller" id="routemap-scroller">
              <div class="station-nodes" id="routemap-station-nodes"></div>
            </div>
          </div>
        </div>
        <div class="chips-hint">※駅ノードをタップすると上の入力欄に反映されます（下の小ドットは乗換路線カラー）</div>
      </div>
    </section>

    <section id="journey-builder-bar" class="card journey-builder-bar is-slim" aria-label="手繰り行程ビルダー">
      <div id="journey-builder-header" class="journey-builder-header"></div>
      <div id="journey-builder-body" class="journey-builder-body hidden">
        <div id="journey-legs-region"></div>
        <div id="journey-fare-bar" class="journey-fare-bar"></div>
        <div id="journey-goal-bar" class="journey-goal-bar hidden">
          <div id="journey-goal-editor" class="journey-goal-editor hidden">
            <div class="journey-goal-editor-row">
              <span id="journey-goal-editor-label" class="journey-goal-label">🏁 目的駅を設定</span>
              <div class="journey-goal-input-group">
                <div class="input-wrap ac-wrap">
                  <input id="j-goal" class="journey-goal-input" type="text" autocomplete="off" placeholder="例: 横浜（経路上の駅に絞込）" aria-label="手繰りビルダーの目的駅（任意）" />
                  <div id="ac-j-goal" class="ac-dropdown hidden"></div>
                </div>
                <button type="button" id="btn-j-goal-kana" class="journey-goal-kana-btn" aria-expanded="false" aria-controls="kp-j-goal" title="50音から目的駅を選ぶ">50音</button>
                <button type="button" id="btn-j-goal-cancel-edit" class="journey-goal-cancel-btn hidden" data-journey-action="close-goal-editor" title="目的駅の変更フォームを閉じる">閉じる</button>
              </div>
            </div>
            <div id="kp-j-goal" class="kana-picker hidden"></div>
            <div id="j-freq-goals" class="freq-origins-bar journey-freq-goals hidden"></div>
          </div>
          <div id="journey-corridor-bar" class="journey-corridor-bar hidden">
            <div id="journey-corridor-modes" class="journey-corridor-modes" role="group" aria-label="目的駅への抽出モード">
              <button type="button" class="journey-mode-btn" data-corridor-mode="forward" aria-pressed="false" title="目的駅に近づく駅のみ（迂回+20%以内・折り返し除外）">🎯 前進のみ</button>
              <button type="button" class="journey-mode-btn active" data-corridor-mode="detour" aria-pressed="true" title="並行路線・軽い回り道（+50%以内）と次1手で同額ゴールできる駅を表示">🔀 回り道あり</button>
              <button type="button" class="journey-mode-btn" data-corridor-mode="all" aria-pressed="false" title="絞り込みをオフにして全到達駅を表示">🌐 全駅</button>
            </div>
            <div id="journey-goal-meta" class="journey-goal-meta hidden"></div>
          </div>
        </div>
        <div id="journey-footer-region"></div>
      </div>
    </section>
    <section id="results" class="card hidden"></section>
    <div id="journey-mini-dock" class="journey-mini-dock hidden" role="region" aria-label="手繰り行程クイックバー"></div>
  </main>
  <footer>
    <div>※本ツールはJR東日本SuicaエリアのIC運賃計算用ユーティリティです。定期券区間内の乗車はリピートポイント集計対象外となります。</div>
    <div class="footer-meta-row">
      <button type="button" id="btn-open-telemetry-modal" class="footer-privacy-link">研究協力・匿名データ収集について（ON/OFF設定）</button>
      <span id="footer-telemetry-badge" class="footer-telemetry-badge hidden" aria-live="polite"></span>
    </div>
  </footer>

`;

export const VERIFY_MODAL_HTML = `
  <div id="verify-modal" class="verify-modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="verify-modal-title">
    <div class="verify-modal">
      <div class="verify-modal-header">
        <h3 id="verify-modal-title">実運賃の公式照合・検定</h3>
        <button type="button" class="verify-modal-close" data-verify-close="1">✕</button>
      </div>
      <div id="verify-modal-pair" class="verify-pair-box"></div>
      <div class="meta">1. 下のリンクから一次情報（IC運賃）を確認してください</div>
      <div id="verify-modal-links" class="verify-links"></div>

      <div class="meta">2. 確認元を選んでください（任意・リンクを開くことでも自動選択されます）</div>
      <div id="verify-source-chips" class="verify-source-chips"></div>

      <div class="verify-action-card">
        <h4>3A. 表示額と実運賃が一致している場合</h4>
        <button type="button" class="verify-submit-ok" data-verify-action="CONFIRM">表示通り一致を確認して記録</button>
      </div>

      <div class="verify-action-card">
        <h4>3B. 実際のIC運賃と異なる場合（差異報告・補正）</h4>
        <div class="verify-row" style="margin-bottom:8px;">
          <input id="verify-observed-fare" type="number" min="100" max="30000" step="1" placeholder="実際のIC運賃（円）">
          <button type="button" class="verify-submit-diff" data-verify-action="DISCREPANCY">差異を報告</button>
        </div>
        <div class="verify-row">
          <input id="verify-note" type="text" maxlength="200" placeholder="メモ（任意：特定区間・改札表示額など）">
        </div>
      </div>

      <details class="verify-admin-details">
        <summary>管理者モード（即時確定・金額上書き用）</summary>
        <div class="verify-row" style="margin-top:6px;">
          <input id="verify-admin-token" type="password" placeholder="ADMIN_TOKEN を入力（任意・タブ内保持）">
        </div>
      </details>

      <div id="verify-modal-status" class="verify-status-msg hidden"></div>
      <div id="verify-modal-history" class="verify-history"></div>
    </div>
  </div>
`;

export const STATION_INFO_MODAL_HTML = `
  <div id="station-info-modal" class="station-modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="station-info-modal-title">
    <div class="station-modal">
      <div class="station-modal-top">
        <h3 id="station-info-modal-title" class="station-modal-title">駅情報・途中下車ガイド</h3>
        <button type="button" class="station-modal-close" data-station-info-close="1" aria-label="閉じる">✕</button>
      </div>
      <div id="station-info-hero"></div>
      <div id="station-info-actions" class="station-sheet-actions"></div>
      <div id="station-info-status" class="station-sheet-status hidden"></div>

      <div class="station-sheet-section">
        <h4>🍽 駅ナカ・駅近グルメ ＆ 公式駅情報</h4>
        <div id="station-info-links" class="station-sheet-links"></div>
      </div>

      <div class="station-sheet-section">
        <h4>🏷 マイ飲食タグ（この端末に保存・駅名標にアイコン表示）</h4>
        <div id="station-info-amenities" class="station-amenity-chips"></div>
        <div class="station-future-note">※設定したタグは分割結果・到達駅の駅名標にアイコン表示されます（今後、みんなの駅ナカ飲食投稿や周辺祭事情報の表示にも対応予定です）。</div>
      </div>
    </div>
  </div>
`;

export const TELEMETRY_MODAL_HTML = `
  <div id="telemetry-modal" class="verify-modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="telemetry-modal-title">
    <div class="verify-modal telemetry-modal">
      <div class="verify-modal-header">
        <h3 id="telemetry-modal-title">研究協力・匿名データ収集について</h3>
        <button type="button" class="verify-modal-close" data-telemetry-close="1" aria-label="閉じる">✕</button>
      </div>

      <p class="telemetry-lead">
        本ツール（TRP）では、UI改善および情報社会学・観光社会学の研究（移動のゲーミフィケーション、途中下車・周遊行動の誘発効果等）のため、個人を特定できない匿名利用データを収集しています。
      </p>

      <div id="telemetry-current-state" class="telemetry-state-banner">現在：確認中...</div>

      <div class="telemetry-toggle-card">
        <label class="telemetry-toggle-label" for="telemetry-optin-toggle">
          <input type="checkbox" id="telemetry-optin-toggle" checked />
          <span><strong>匿名利用データの送信に協力する</strong>（いつでもOFFに変更できます）</span>
        </label>
        <div class="telemetry-toggle-note">※設定はこのブラウザ内に保存されます。OFFにした場合、以降の操作はサーバーへ一切送信されません。</div>
      </div>

      <div class="telemetry-section">
        <h4>送信される情報（2系統に完全分離して記録）</h4>
        <ul>
          <li><strong>行動イベント（匿名IDと紐づくが駅名は含まない）：</strong>ランダム生成の匿名UUID・タブ内セッションID・操作順、JST日付・曜日区分（平日/土休日）・時間帯区分・月内区分、初回流入元（UTM・参照元ドメイン）、月間乗車回数帯、運賃帯・並び替え・絞り込み等の探索条件属性、端末区分（スマホ/タブレット/PC）。</li>
          <li><strong>駅・路線別の日別カウント（匿名IDと完全に切り離して加算）：</strong>駅・路線ごとの日別選択回数、駅情報シート開封数、公式・グルメ等外部リンク押下数のみ。</li>
        </ul>
      </div>

      <div class="telemetry-section">
        <h4>送信・保存しない情報</h4>
        <ul>
          <li>氏名・メールアドレス等の個人情報、IPアドレス、GPS位置情報、分秒単位の時刻、詳細なブラウザ文字列（フルUA）、自由入力テキスト。</li>
          <li>匿名IDと具体的な利用駅・発着駅を結び付ける履歴データ。</li>
        </ul>
      </div>

      <div class="telemetry-section">
        <h4>利用目的・送信先・管理主体</h4>
        <ul>
          <li><strong>運営・研究主体：</strong>吉田 達（URT Lab 運営者）</li>
          <li><strong>送信先：</strong>運営者が管理するサーバー（app.urt-lab.net）</li>
          <li><strong>利用目的：</strong>本ツールの機能改善、および統計的処理を施した学術論文・研究発表・技術報告への活用（個人が特定される形で公表することはありません）。</li>
        </ul>
      </div>

      <div class="telemetry-reset-box">
        <div class="telemetry-anon-row">
          <span>現在の匿名ID：</span>
          <code id="telemetry-anon-id-preview">-</code>
        </div>
        <button type="button" id="btn-telemetry-reset-anon" class="telemetry-reset-btn">匿名IDをリセット（新しいIDを再発行）</button>
        <div class="telemetry-toggle-note">※リセット後の操作は過去の記録と切り離されます。送信済みの匿名記録は個人を特定できない設計のため、さかのぼって個別削除することはできません。</div>
      </div>

      <details class="verify-admin-details" style="margin-top:10px;">
        <summary>運営者向け：dev確認モード（本番データ非汚染）</summary>
        <div class="verify-row" style="margin-top:6px;">
          <input id="telemetry-dev-admin-token" type="password" placeholder="ADMIN_TOKEN（任意）" />
          <button type="button" id="btn-telemetry-dev-ping" class="telemetry-reset-btn">dev疎通テスト</button>
        </div>
      </details>

      <div id="telemetry-modal-status" class="verify-status-msg hidden"></div>
    </div>
  </div>
`;

export const REPEAT_MODAL_HTML = `
  <div id="repeat-modal" class="verify-modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="repeat-modal-title">
    <div class="verify-modal repeat-modal">
      <div class="verify-modal-header">
        <h3 id="repeat-modal-title">リピートポイント乗車回数メモ</h3>
        <button type="button" class="verify-modal-close" data-repeat-close="1" aria-label="閉じる">✕</button>
      </div>

      <div class="repeat-privacy-note">
        🔒 <strong>端末内保存のみ：</strong>この乗車回数メモはお使いのブラウザ内にのみ保存され、サーバーへは一切送信されません（直近3ヶ月分を自動保持・JST毎月1日切替）。
      </div>

      <div id="repeat-month-tabs" class="repeat-month-tabs" role="tablist" aria-label="表示月の切替"></div>
      <div id="repeat-summary-grid" class="repeat-summary-grid"></div>

      <div id="repeat-past-lock-bar" class="repeat-past-lock-bar hidden">
        <span>過去月の振り返り表示中です（誤操作防止のためロック中）</span>
        <label for="repeat-past-edit-toggle">
          <input type="checkbox" id="repeat-past-edit-toggle" />
          <span>過去月の記録を修正する</span>
        </label>
      </div>

      <div id="repeat-modal-undo-banner" class="repeat-undo-banner hidden" role="status" aria-live="polite"></div>
      <div id="repeat-fare-list-region"></div>

      <div id="repeat-add-box" class="repeat-add-box">
        <div style="font-size:0.76rem; font-weight:800; color:#334155;">＋ 運賃帯を追加して記録</div>
        <div class="repeat-add-row">
          <input id="repeat-add-fare" class="repeat-add-fare-input" type="number" min="100" max="30000" step="1" inputmode="numeric" placeholder="IC運賃（例: 209）" aria-label="追加するIC運賃（円）" />
          <input id="repeat-add-count" class="repeat-add-cnt-input" type="number" min="1" max="999" step="1" inputmode="numeric" value="1" aria-label="追加する乗車回数" />
          <button type="button" id="btn-repeat-add-fare" class="repeat-add-submit">追加</button>
        </div>
        <div id="repeat-add-msg" class="verify-status-msg hidden" role="status" aria-live="polite"></div>
      </div>

      <div class="repeat-settings-box">
        <div class="repeat-style-row">
          <span style="font-size:0.75rem; font-weight:800; color:#334155;">画面上部の表示スタイル</span>
          <div class="repeat-style-seg" role="group" aria-label="進捗表示スタイル">
            <button type="button" class="repeat-style-btn" data-repeat-style="bar">ミニバー常設</button>
            <button type="button" class="repeat-style-btn" data-repeat-style="modal">ヘッダーのみ</button>
          </div>
        </div>
        <div class="repeat-clear-row">
          <span id="repeat-clear-hint">表示中の月の乗車回数をリセットできます</span>
          <button type="button" id="btn-repeat-clear-month" class="repeat-danger-btn">この月の記録をクリア</button>
        </div>
      </div>

      <details id="repeat-backup-details" class="repeat-backup-details">
        <summary>📱 機種変更・バックアップ（引き継ぎデータ書き出し / 復元）</summary>
        <div style="margin-top:6px; color:#475569; line-height:1.45;">
          端末変更時やブラウザ削除前に、乗車回数メモと固定運賃をJSON形式で保存・復元できます（サーバー非保持）。
        </div>
        <div class="repeat-backup-actions">
          <button type="button" id="btn-repeat-export-copy" class="repeat-backup-btn is-primary">引き継ぎデータをコピー</button>
          <button type="button" id="btn-repeat-export-download" class="repeat-backup-btn">JSONファイル保存</button>
          <button type="button" id="btn-repeat-import-file" class="repeat-backup-btn">JSONファイル読込</button>
          <input type="file" id="repeat-import-file-input" accept="application/json,.json" class="hidden" />
        </div>
        <textarea id="repeat-backup-textarea" class="repeat-backup-textarea" placeholder="復元する場合はここに引き継ぎJSONを貼り付けて「内容を確認」を押してください"></textarea>
        <div class="repeat-backup-actions">
          <button type="button" id="btn-repeat-inspect-backup" class="repeat-backup-btn">内容を確認（プレビュー）</button>
          <button type="button" id="btn-repeat-restore-replace" class="repeat-backup-btn is-primary hidden">上書き復元する</button>
          <button type="button" id="btn-repeat-restore-merge" class="repeat-backup-btn hidden">多い回数で統合する</button>
        </div>
        <div id="repeat-backup-preview" class="repeat-backup-preview hidden"></div>
        <div id="repeat-backup-status" class="verify-status-msg hidden" role="status" aria-live="polite"></div>
      </details>
    </div>
  </div>

  <div id="repeat-action-toast" class="repeat-action-toast hidden" role="status" aria-live="polite" data-toast-undo-id=""></div>
`;
