export const JOURNEY_PLANS_CSS = `
    /* ===== Phase 1D / 1D-UX / 1E-2: マイプラン保存枠 & 目的駅指定・追従・途中編集対応 行程ビルダー ===== */
    .saved-plans-shell {
      margin-bottom: 10px;
    }
    .saved-plans-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 12px;
      border: 1px solid #cfe3d9;
      background: linear-gradient(180deg, #f8fcf9 0%, #eef7f2 100%);
      font-size: 0.8rem;
      color: var(--text);
    }
    .saved-plans-bar-left {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
    }
    .saved-plans-bar-title {
      font-weight: 800;
      color: var(--primary-dark);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .saved-plans-cap-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 7px;
      border-radius: 999px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      font-size: 0.7rem;
      font-weight: 700;
      color: #334155;
    }
    .saved-plans-toggle-btn {
      padding: 5px 10px;
      border-radius: 8px;
      border: 1px solid #a7dfc0;
      background: #ffffff;
      color: var(--primary-dark);
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
      flex: 0 0 auto;
    }
    .saved-plans-toggle-btn:hover { background: #e6f6ee; }

    .saved-plans-drawer {
      margin-top: 8px;
      padding: 12px;
      border-radius: 12px;
      border: 1px solid #cfe3d9;
      background: #ffffff;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);
    }
    .saved-plans-notice {
      margin-bottom: 8px;
      padding: 7px 10px;
      border-radius: 8px;
      font-size: 0.75rem;
      font-weight: 600;
      background: #eef8f3;
      border: 1px solid #a7dfc0;
      color: #074f38;
    }
    .saved-plans-notice.is-err {
      background: #fef2f2;
      border-color: #f5c2c0;
      color: #b42318;
    }
    .saved-plans-empty {
      font-size: 0.78rem;
      color: var(--muted);
      line-height: 1.5;
      margin: 0;
    }
    .saved-route-group {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px;
      margin-top: 10px;
      background: #fafcfb;
    }
    .saved-route-group:first-child { margin-top: 0; }
    .saved-route-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }
    .saved-route-title {
      font-size: 0.86rem;
      font-weight: 800;
      color: #0f172a;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .saved-route-btns {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .saved-mini-btn {
      padding: 4px 9px;
      border-radius: 7px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1e293b;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
    }
    .saved-mini-btn:hover { border-color: var(--primary); color: var(--primary-dark); background: #eef8f3; }
    .saved-mini-btn.danger { color: #b42318; border-color: #f5c2c0; }
    .saved-mini-btn.danger:hover { background: #fef2f2; }

    .saved-plan-card {
      border-top: 1px dashed #d5e2dc;
      padding-top: 8px;
      margin-top: 8px;
    }
    .saved-plan-card:first-of-type {
      border-top: none;
      padding-top: 0;
      margin-top: 0;
    }
    .saved-plan-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 5px;
      font-size: 0.75rem;
      color: #334155;
    }
    .saved-plan-source {
      display: inline-block;
      font-size: 0.67rem;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 4px;
      background: #e2e8f0;
      color: #334155;
      margin-right: 4px;
    }
    .saved-plan-source.is-journey {
      background: #e0f2fe;
      color: #075985;
    }

    /* 手繰り行程ビルダーバー（路線図と到達駅一覧のあいだ・スクロール追従対応） */
    .journey-builder-bar {
      position: sticky;
      top: 8px;
      z-index: 45;
      border: 2px solid #0b6e4f;
      background: rgba(246, 253, 249, 0.97);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      padding: 10px 12px;
      margin-bottom: 12px;
      box-shadow: 0 6px 20px rgba(11, 110, 79, 0.14);
      transition: box-shadow 0.2s ease, border-color 0.2s ease;
    }
    .journey-builder-bar.is-slim {
      border-width: 1.5px;
      border-color: #93c5ab;
      background: rgba(248, 252, 250, 0.96);
      padding: 8px 11px;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.07);
    }
    .journey-builder-bar.is-editing {
      border-color: #d97706;
      background: rgba(255, 251, 235, 0.98);
      box-shadow: 0 6px 20px rgba(217, 119, 6, 0.18);
    }
    .journey-builder-bar.is-goal-reached {
      border-color: #15803d;
      background: rgba(240, 253, 244, 0.98);
      box-shadow: 0 6px 20px rgba(21, 128, 61, 0.18);
    }
    .journey-builder-bar.is-flash {
      animation: journeyFlash 0.55s ease-out;
    }
    @keyframes journeyFlash {
      0% { box-shadow: 0 0 0 4px rgba(11, 110, 79, 0.35), 0 6px 20px rgba(11, 110, 79, 0.2); }
      100% { box-shadow: 0 6px 20px rgba(11, 110, 79, 0.14); }
    }

    /* Phase 1E-2: 0区間目常駐 目的駅指定＆3モード切替バー */
    .journey-goal-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
    }
    .journey-goal-bar.has-legs {
      padding-bottom: 8px;
      margin-bottom: 8px;
      border-bottom: 1px dashed #b9decb;
    }
    .journey-goal-label {
      font-size: 0.77rem;
      font-weight: 800;
      color: var(--primary-dark);
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .journey-goal-input-group {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex: 1 1 190px;
      min-width: 170px;
      max-width: 280px;
    }
    .journey-goal-input-group .ac-wrap {
      flex: 1 1 auto;
      min-width: 0;
    }
    .journey-goal-input {
      width: 100%;
      padding: 5px 28px 5px 9px !important;
      font-size: 0.82rem !important;
      border-radius: 8px !important;
      border: 1.5px solid #9ecab4 !important;
      background: #ffffff !important;
    }
    .journey-goal-input:focus {
      border-color: var(--primary) !important;
      outline: none;
    }
    .journey-goal-kana-btn {
      padding: 5px 8px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      flex: 0 0 auto;
    }
    .journey-goal-kana-btn:hover { border-color: var(--primary); color: var(--primary-dark); background: #eef8f3; }
    .journey-goal-clear-btn {
      padding: 4px 8px;
      border-radius: 7px;
      border: 1px solid #f5c2c0;
      background: #ffffff;
      color: #b42318;
      font-size: 0.71rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .journey-goal-clear-btn:hover { background: #fef2f2; }
    .journey-corridor-modes {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background: #e6f2ec;
      padding: 2px;
      border-radius: 8px;
      border: 1px solid #c2dfd0;
    }
    .journey-mode-btn {
      padding: 4px 8px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: #334155;
      font-size: 0.71rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .journey-mode-btn:hover { color: #0f172a; background: rgba(255, 255, 255, 0.7); }
    .journey-mode-btn.active {
      background: #0b6e4f;
      color: #ffffff;
      box-shadow: 0 1px 3px rgba(11, 110, 79, 0.25);
    }
    .journey-goal-meta {
      width: 100%;
      font-size: 0.73rem;
      color: #334155;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      line-height: 1.4;
    }
    .journey-goal-reached-banner {
      margin: 6px 0 8px;
      padding: 8px 10px;
      border-radius: 9px;
      border: 1.5px solid #22c55e;
      background: #dcfce7;
      color: #14532d;
      font-size: 0.78rem;
      font-weight: 800;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    /* 目的駅フィルタ0件時のワンタップ緩和バー */
    .corridor-empty-rescue {
      margin: 8px 0 10px;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1.5px solid #f59e0b;
      background: #fffbeb;
      color: #78350f;
      font-size: 0.8rem;
      line-height: 1.5;
    }
    .corridor-empty-rescue-title {
      font-weight: 800;
      margin-bottom: 6px;
    }
    .corridor-empty-rescue-btns {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }
    .corridor-rescue-btn {
      padding: 5px 11px;
      border-radius: 8px;
      border: 1.5px solid #0b6e4f;
      background: #ffffff;
      color: #074f38;
      font-size: 0.76rem;
      font-weight: 800;
      cursor: pointer;
    }
    .corridor-rescue-btn:hover { background: #0b6e4f; color: #ffffff; }
    .corridor-filter-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: 999px;
      background: #eef8f3;
      border: 1px solid #93c5ab;
      color: #074f38;
      font-size: 0.73rem;
      font-weight: 700;
    }

    .journey-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 6px;
    }
    .journey-head-left {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .journey-title {
      font-size: 0.85rem;
      font-weight: 900;
      color: var(--primary-dark);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .journey-current-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      background: #e6f6ee;
      border: 1px solid #84c5ab;
      font-size: 0.72rem;
      font-weight: 800;
      color: #074f38;
    }
    .journey-collapse-btn {
      padding: 3px 8px;
      border-radius: 7px;
      border: 1px solid #a7dfc0;
      background: #ffffff;
      color: #074f38;
      font-size: 0.7rem;
      font-weight: 700;
      cursor: pointer;
    }
    .journey-collapse-btn:hover { background: #e6f6ee; }
    .journey-compact-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 0.76rem;
      color: #1e293b;
    }
    .journey-timeline {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      margin: 6px 0 8px;
    }
    .journey-fare-pill {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 3px 8px;
      border-radius: 999px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      font-size: 0.72rem;
      font-weight: 800;
      color: #1e293b;
    }
    .journey-fare-pill.is-same {
      background: #fdebd0;
      border-color: #f5cba7;
      color: #a04000;
    }
    button.journey-fare-pill {
      cursor: pointer;
      font-family: inherit;
    }
    button.journey-fare-pill:hover {
      border-color: var(--primary);
      background: #e6f6ee;
      color: #074f38;
    }
    button.journey-fare-pill.is-editing-leg {
      background: #fef3c7;
      border-color: #d97706;
      color: #92400e;
      box-shadow: 0 0 0 2px rgba(217, 119, 6, 0.25);
    }
    .journey-edit-banner {
      margin: 6px 0 8px;
      padding: 8px 10px;
      border-radius: 9px;
      border: 1.5px solid #f59e0b;
      background: #fffbeb;
      color: #92400e;
      font-size: 0.75rem;
      line-height: 1.45;
    }
    .journey-edit-banner-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 5px;
      font-weight: 800;
    }
    .journey-edit-mode-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }
    .journey-edit-mode-btn {
      padding: 3px 8px;
      border-radius: 7px;
      border: 1px solid #d97706;
      background: #ffffff;
      color: #92400e;
      font-size: 0.71rem;
      font-weight: 700;
      cursor: pointer;
    }
    .journey-edit-mode-btn.active {
      background: #d97706;
      color: #ffffff;
    }
    .journey-summary {
      font-size: 0.78rem;
      color: #1e293b;
      margin-bottom: 6px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 7px;
    }
    .journey-direct-diff {
      display: inline-flex;
      align-items: center;
      padding: 1px 7px;
      border-radius: 999px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      font-size: 0.71rem;
      font-weight: 700;
      color: #334155;
    }
    .journey-direct-diff.is-save {
      background: #dcfce7;
      border-color: #86efac;
      color: #166534;
    }
    .journey-direct-diff.is-same {
      background: #e0f2fe;
      border-color: #7dd3fc;
      color: #075985;
    }
    .journey-direct-diff.is-extra {
      background: #fff7ed;
      border-color: #fdba74;
      color: #9a3412;
    }
    .journey-status {
      margin: 0 0 7px;
      padding: 6px 9px;
      border-radius: 8px;
      font-size: 0.74rem;
      font-weight: 600;
      background: #eef8f3;
      border: 1px solid #a7dfc0;
      color: #074f38;
    }
    .journey-status.is-err {
      background: #fef2f2;
      border-color: #f5c2c0;
      color: #b42318;
    }
    .journey-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .journey-btn {
      padding: 5px 10px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
    }
    .journey-btn:hover { border-color: var(--primary); background: #eef8f3; color: var(--primary-dark); }
    .journey-btn.primary {
      background: var(--primary);
      border-color: var(--primary);
      color: #ffffff;
    }
    .journey-btn.primary:hover { background: var(--primary-dark); }
    .journey-btn.danger { color: #b42318; border-color: #f5c2c0; }
    .journey-btn.danger:hover { background: #fef2f2; }

    /* 到達駅一覧ヘッダ内のインライン運賃切替セレクタ */
    .result-fare-inline-ctl {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      vertical-align: middle;
      margin: 0 3px;
    }
    .result-fare-step-btn {
      padding: 3px 7px;
      border-radius: 7px;
      border: 1.5px solid #0b6e4f;
      background: #ffffff;
      color: #074f38;
      font-size: 0.74rem;
      font-weight: 800;
      cursor: pointer;
      line-height: 1.2;
    }
    .result-fare-step-btn:hover:not(:disabled) {
      background: #0b6e4f;
      color: #ffffff;
    }
    .result-fare-step-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .result-fare-select {
      padding: 3px 8px;
      border-radius: 8px;
      border: 1.5px solid #0b6e4f;
      background: #eef8f3;
      color: #074f38;
      font-family: inherit;
      font-size: 0.86rem;
      font-weight: 900;
      cursor: pointer;
      max-width: 260px;
    }
    .result-fare-select:focus {
      outline: 2px solid rgba(11, 110, 79, 0.3);
      outline-offset: 1px;
    }
    .reachable-fare-origin-banner {
      margin: 6px 0 8px;
      padding: 6px 10px;
      border-radius: 8px;
      font-size: 0.74rem;
      font-weight: 700;
      background: #eff6ff;
      border: 1px solid #93c5fd;
      color: #1e3a8a;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
    }
    .reachable-fare-origin-banner.is-warn {
      background: #fffbeb;
      border-color: #fcd34d;
      color: #92400e;
    }

    /* 到達駅カードの行程追加ボタン（手繰り操作であることを明示） */
    .ekimei-hop-btn {
      margin-left: 4px;
      padding: 2px 8px;
      font-size: 0.68rem;
      font-weight: 800;
      border-radius: 999px;
      border: 1.5px solid #0b6e4f;
      background: #eef8f3;
      color: #074f38;
      cursor: pointer;
      vertical-align: middle;
      line-height: 1.3;
      white-space: nowrap;
    }
    .ekimei-hop-btn:hover {
      background: #0b6e4f;
      color: #ffffff;
    }
    .ekimei-hop-btn.is-edit {
      border-color: #d97706;
      background: #fef3c7;
      color: #92400e;
    }
    .ekimei-hop-btn.is-edit:hover {
      background: #d97706;
      color: #ffffff;
    }
    .ekimei-hop-btn.is-goal {
      border-color: #15803d;
      background: #dcfce7;
      color: #14532d;
    }
    .ekimei-hop-btn.is-goal:hover {
      background: #15803d;
      color: #ffffff;
    }

    /* 路線図下部の駅名標アクションバー視認性強化 */
    .routemap-action-bar.has-sign {
      border-width: 2px;
      border-color: var(--rm-selected-color, #0b6e4f);
      background: linear-gradient(180deg, #ffffff 0%, #f1f8f5 100%);
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
      padding: 10px 12px;
    }
    .routemap-action-station-meta {
      display: inline-flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 3px;
    }
    .routemap-action-hint {
      font-size: 0.68rem;
      font-weight: 600;
      color: var(--muted);
    }

    /* 分割結果カードの保存・行程読込アクション行 */
    .split-card-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: 7px;
    }
    .split-plan-save-btn,
    .split-plan-journey-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 5px 10px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1e293b;
      font-size: 0.74rem;
      font-weight: 700;
      cursor: pointer;
    }
    .split-plan-save-btn:hover,
    .split-plan-journey-btn:hover {
      border-color: var(--primary);
      color: var(--primary-dark);
      background: #eef8f3;
    }
    .split-plan-save-btn.is-saved {
      background: #fef9c3;
      border-color: #eab308;
      color: #854d0e;
    }
`;
