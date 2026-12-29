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
      min-height: 30px;
      padding: 4px 11px;
      border-radius: 999px;
      border: 1.5px solid #0b6e4f;
      background: #0b6e4f;
      color: #ffffff;
      font-size: 0.74rem;
      font-weight: 800;
      cursor: pointer;
      flex: 0 0 auto;
      box-shadow: 0 1px 2px rgba(7, 79, 56, 0.16);
      white-space: nowrap;
    }
    .saved-plans-toggle-btn:hover { background: #074f38; border-color: #074f38; color: #ffffff; }
    .saved-plans-toggle-btn[aria-expanded="true"] {
      background: #e6f4ee;
      color: #074f38;
      border-color: #0b6e4f;
    }
    .saved-plans-toggle-btn[aria-expanded="true"]:hover {
      background: #d1ece0;
      color: #053d2b;
    }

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

    /* Phase 1E-4: ヘッダー開閉・発駅/目的駅一体型パネル・目的駅エディタ＆頻用駅 */
    .journey-builder-bar.is-collapsed {
      padding: 7px 11px;
    }
    .journey-builder-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      padding-bottom: 7px;
      margin-bottom: 8px;
      border-bottom: 1px solid #d7ece1;
    }
    .journey-builder-bar.is-collapsed .journey-builder-header {
      padding-bottom: 0;
      margin-bottom: 0;
      border-bottom: none;
    }
    .journey-collapsed-summary {
      font-size: 0.78rem;
      color: #1e293b;
      line-height: 1.35;
    }
    .journey-current-pill.is-muted {
      background: #f1f5f9;
      border-color: #cbd5e1;
      color: #475569;
    }
    .journey-current-pill.is-warn {
      background: #fffbeb;
      border-color: #f59e0b;
      color: #92400e;
    }
    .journey-editing-badge {
      display: inline-flex;
      align-items: center;
      padding: 3px 8px;
      border-radius: 7px;
      background: #fef3c7;
      border: 1px solid #d97706;
      color: #92400e;
      font-size: 0.71rem;
      font-weight: 800;
    }
    .journey-collapse-btn.is-collapsed {
      background: #0b6e4f;
      border-color: #0b6e4f;
      color: #ffffff;
    }
    .journey-collapse-btn.is-collapsed:hover {
      background: #074f38;
      color: #ffffff;
    }
    .journey-route-stage {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin: 2px 0 8px;
    }
    .journey-route-stage.is-zero-leg {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      grid-template-areas:
        "status status status"
        "origin arrow goal";
      align-items: stretch;
      gap: 6px 5px;
    }
    .journey-route-stage.is-zero-leg .journey-stage-connector {
      grid-area: status;
      display: flex;
      justify-content: center;
      width: 100%;
    }
    .journey-route-stage.is-zero-leg .journey-endpoint-panel.is-origin {
      grid-area: origin;
      min-width: 0;
      width: 100%;
      padding: 7px 8px;
    }
    .journey-route-stage.is-zero-leg .journey-endpoint-panel.is-goal {
      grid-area: goal;
      min-width: 0;
      width: 100%;
      padding: 7px 8px;
    }
    .journey-route-stage.is-zero-leg .journey-panel-head {
      flex-wrap: wrap;
      gap: 3px 6px;
    }
    .journey-route-stage.is-zero-leg .journey-panel-station {
      font-size: clamp(0.84rem, 3.6vw, 0.98rem);
      white-space: normal;
      overflow-wrap: anywhere;
    }
    .journey-route-stage.is-zero-leg .journey-panel-empty-cta {
      font-size: clamp(0.72rem, 3.1vw, 0.8rem);
      white-space: normal;
      line-height: 1.25;
    }
    .journey-stage-mid-arrow {
      grid-area: arrow;
      align-self: center;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.82rem;
      font-weight: 900;
      color: #0b6e4f;
      padding: 0 1px;
      user-select: none;
    }
    .journey-fare-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px 8px;
      padding: 6px 9px;
      margin: 0 0 8px;
      border-radius: 9px;
      border: 1px solid #cce3d6;
      background: #f5fbf8;
    }
    .journey-fare-bar.hidden {
      display: none;
    }
    .journey-fare-bar-label {
      font-size: 0.72rem;
      font-weight: 800;
      color: #074f38;
      white-space: nowrap;
    }
    .journey-fare-bar-ctl {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex: 1 1 170px;
      min-width: 0;
      justify-content: flex-end;
    }
    .journey-fare-select {
      flex: 1 1 auto;
      min-width: 0;
      max-width: 240px;
      padding: 4px 8px;
      border-radius: 8px;
      border: 1.5px solid #0b6e4f;
      background: #ffffff;
      color: #074f38;
      font-family: inherit;
      font-size: 0.8rem;
      font-weight: 800;
      cursor: pointer;
    }
    .journey-fare-select:focus {
      outline: 2px solid rgba(11, 110, 79, 0.28);
      outline-offset: 1px;
    }
    .journey-endpoint-panel {
      display: inline-flex;
      flex-direction: column;
      align-items: stretch;
      justify-content: center;
      gap: 3px;
      min-width: 132px;
      padding: 7px 11px;
      border-radius: 11px;
      border: 2px solid #0b6e4f;
      background: #ffffff;
      color: #0f172a;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06);
      text-align: left;
      font-family: inherit;
    }
    .journey-endpoint-panel.is-origin {
      border-color: #0b6e4f;
      background: linear-gradient(180deg, #ffffff 0%, #effaf4 100%);
    }
    .journey-endpoint-panel.is-goal {
      border-color: #15803d;
      background: linear-gradient(180deg, #ffffff 0%, #f0fdf4 100%);
    }
    .journey-endpoint-panel.is-goal.is-ghost {
      border-style: dashed;
      background: #f7fef9;
    }
    .journey-endpoint-panel.is-goal.is-reached {
      border-color: #15803d;
      background: #dcfce7;
      box-shadow: 0 2px 8px rgba(21, 128, 61, 0.16);
    }
    .journey-endpoint-panel.is-goal.is-same {
      border-color: #d97706;
      background: #fffbeb;
    }
    button.journey-endpoint-panel.is-empty {
      border-style: dashed;
      border-color: #94a3b8;
      background: #f8fafc;
      color: #334155;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    button.journey-endpoint-panel.is-empty:hover {
      border-color: #0b6e4f;
      background: #eef8f3;
      color: #074f38;
    }
    .journey-panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .journey-panel-tag {
      font-size: 0.67rem;
      font-weight: 800;
      color: #074f38;
      white-space: nowrap;
    }
    .journey-endpoint-panel.is-goal.is-same .journey-panel-tag {
      color: #92400e;
    }
    .journey-panel-actions {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .journey-panel-btn {
      padding: 1px 6px;
      border-radius: 5px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      font-size: 0.65rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .journey-panel-btn:hover {
      border-color: #0b6e4f;
      color: #074f38;
      background: #eef8f3;
    }
    .journey-panel-btn.is-danger {
      border-color: #f5c2c0;
      color: #b42318;
    }
    .journey-panel-btn.is-danger:hover {
      background: #fef2f2;
      border-color: #ef4444;
    }
    .journey-panel-btn.is-active {
      border-color: #0b6e4f;
      background: #0b6e4f;
      color: #ffffff;
    }
    .journey-endpoint-panel.is-goal.is-editor-open {
      border-style: solid;
      border-color: #0b6e4f;
      background: #eef8f3;
      box-shadow: 0 0 0 2px rgba(11, 110, 79, 0.14);
    }
    .journey-panel-station {
      font-size: 0.98rem;
      font-weight: 900;
      color: #0f172a;
      line-height: 1.25;
      white-space: nowrap;
    }
    .journey-panel-empty-cta {
      font-size: 0.8rem;
      font-weight: 800;
      color: #074f38;
      white-space: nowrap;
    }
    .journey-stage-connector {
      flex: 0 1 auto;
    }
    .journey-stage-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 9px;
      border-radius: 999px;
      border: 1px dashed #86c5a3;
      background: #f0fdf4;
      color: #074f38;
      font-size: 0.72rem;
      font-weight: 800;
      white-space: nowrap;
    }
    .journey-stage-pill.is-warn {
      border-color: #f59e0b;
      background: #fffbeb;
      color: #92400e;
    }
    .journey-goal-bar {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .journey-goal-bar.has-legs {
      padding-bottom: 8px;
      margin-bottom: 8px;
      border-bottom: 1px dashed #b9decb;
    }
    .journey-goal-editor {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 10px;
      border-radius: 9px;
      border: 1px solid #cde5d8;
      background: #ffffff;
    }
    .journey-goal-editor-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
    }
    .journey-goal-cancel-btn {
      padding: 5px 8px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #334155;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .journey-goal-cancel-btn:hover { background: #e2e8f0; }
    .journey-corridor-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 10px;
    }
    .journey-freq-goals {
      margin-top: 0 !important;
      padding-top: 4px;
      border-top: 1px dashed #e2e8f0;
    }
    .journey-freq-goal-list {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
    }
    .chip.is-same-origin-chip {
      opacity: 0.62;
      border-style: dashed;
    }
    .chip.is-same-origin-chip:hover {
      opacity: 0.92;
    }
    .chip.is-current-goal-chip {
      border-color: #15803d;
      background: #dcfce7;
      color: #14532d;
    }
    .freq-chip-role-tag {
      display: inline-block;
      margin-left: 2px;
      padding: 0 4px;
      border-radius: 4px;
      background: #fef3c7;
      color: #92400e;
      font-size: 0.62rem;
      font-weight: 800;
    }
    .freq-chip-role-tag.is-goal {
      background: #15803d;
      color: #ffffff;
    }
    @media (max-width: 640px) {
      .journey-endpoint-panel {
        min-width: 112px;
        padding: 6px 9px;
      }
      .journey-panel-station {
        font-size: 0.9rem;
      }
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
    .journey-goal-input-group .input-wrap,
    .journey-goal-input-group .ac-wrap {
      position: relative;
      flex: 1 1 auto;
      min-width: 0;
      width: auto;
    }
    .journey-goal-editor > .kana-picker:not(.is-sheet-open) {
      width: 100%;
    }
    .journey-goal-input {
      width: 100%;
      padding-top: 6px;
      padding-bottom: 6px;
      padding-left: 10px;
      font-size: 0.86rem;
      border-radius: 8px;
      border: 1.5px solid #9ecab4;
      background: #ffffff;
    }
    .journey-goal-input:focus {
      border-color: var(--primary);
      outline: none;
    }
    .journey-goal-kana-btn {
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      font-size: 0.76rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      flex: 0 0 auto;
    }
    .journey-goal-kana-btn:hover { border-color: var(--primary); color: var(--primary-dark); background: #eef8f3; }
    .journey-goal-kana-btn.active { border-color: var(--primary); background: var(--primary); color: #ffffff; }
    @media (max-width: 640px) {
      .journey-goal-input-group {
        max-width: none;
      }
      .journey-goal-input {
        font-size: 1rem;
        min-height: 38px;
      }
      .journey-goal-kana-btn {
        min-height: 38px;
        padding: 6px 11px;
        font-size: 0.8rem;
      }
    }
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
    .corridor-rescue-btn.is-split {
      border-color: #1d4ed8;
      background: #eff6ff;
      color: #1e40af;
    }
    .corridor-rescue-btn.is-split:hover { background: #1d4ed8; color: #ffffff; }
    .journey-origin-same-warn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 6px;
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid #f59e0b;
      background: #fffbeb;
      color: #92400e;
      font-size: 0.76rem;
      font-weight: 700;
    }
    .journey-inline-clear-btn {
      padding: 2px 8px;
      border-radius: 6px;
      border: 1px solid #d97706;
      background: #ffffff;
      color: #92400e;
      font-size: 0.72rem;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .journey-inline-clear-btn:hover { background: #fef3c7; }
    .journey-endpoint-pick-btn {
      display: inline-flex;
      align-items: center;
      padding: 1px 7px;
      border-radius: 999px;
      border: 1px dashed #0b6e4f;
      background: #ffffff;
      color: #074f38;
      font-size: 0.72rem;
      font-weight: 800;
      cursor: pointer;
    }
    .journey-endpoint-pick-btn:hover { background: #ecfdf5; }
    .leg-hop.is-goal-ghost { opacity: 0.88; }
    .leg-conn.is-dashed {
      border-top: 2px dashed #15803d;
      background: transparent;
      height: 0;
    }
    .journey-ghost-pill {
      display: inline-flex;
      align-items: center;
      padding: 1px 7px;
      border-radius: 999px;
      border: 1px dashed #22c55e;
      background: #f0fdf4;
      color: #166534;
      font-size: 0.68rem;
      font-weight: 800;
      white-space: nowrap;
    }
    .journey-ghost-goal-node {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 3px 9px;
      border-radius: 8px;
      border: 1.5px dashed #15803d;
      background: #f0fdf4;
      color: #14532d;
      font-size: 0.76rem;
      font-weight: 800;
      white-space: nowrap;
    }
    .corridor-active-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin: 6px 0 8px;
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid #86efac;
      background: #f0fdf4;
      color: #14532d;
      font-size: 0.76rem;
      font-weight: 700;
    }
    .corridor-active-strip-btns {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }
    .corridor-strip-btn {
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid #15803d;
      background: #ffffff;
      color: #14532d;
      font-size: 0.71rem;
      font-weight: 800;
      cursor: pointer;
    }
    .corridor-strip-btn:hover { background: #15803d; color: #ffffff; }
    .corridor-hint-help {
      margin: 6px 0 8px;
      padding: 9px 12px;
      border-radius: 10px;
      border: 1px solid #f59e0b;
      background: #fffbeb;
      color: #78350f;
      font-size: 0.77rem;
    }
    .corridor-hint-help-title { font-weight: 800; }
    .journey-picker-same-warn {
      padding: 6px 10px;
      margin-bottom: 6px;
      border-radius: 8px;
      border: 1px solid #f59e0b;
      background: #fffbeb;
      color: #92400e;
      font-size: 0.74rem;
      font-weight: 700;
    }
    .journey-goal-endpoint {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      padding: 3px 9px;
      border-radius: 999px;
      border: 1.5px solid #15803d;
      background: #f0fdf4;
      color: #14532d;
      font-size: 0.73rem;
      font-weight: 800;
    }
    .journey-goal-endpoint.is-same {
      border-color: #d97706;
      background: #fffbeb;
      color: #92400e;
    }
    .journey-goal-endpoint.is-reached {
      border-color: #15803d;
      background: #dcfce7;
      color: #14532d;
    }
    .station-picker-badge {
      display: inline-flex;
      align-items: center;
      margin-left: 5px;
      padding: 1px 6px;
      border-radius: 999px;
      font-size: 0.64rem;
      font-weight: 700;
      line-height: 1.3;
      white-space: nowrap;
      vertical-align: middle;
    }
    .station-picker-badge.is-warn {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #f59e0b;
    }
    .station-picker-badge.is-info {
      background: #e0f2fe;
      color: #075985;
      border: 1px solid #7dd3fc;
    }
    .station-picker-badge.is-muted {
      background: #f1f5f9;
      color: #475569;
      border: 1px solid #cbd5e1;
    }
    .journey-origin-prompt {
      margin-top: 6px;
      padding: 8px 10px;
      border-radius: 9px;
      border: 1px dashed #0b6e4f;
      background: #f0fdf4;
      color: #074f38;
      font-size: 0.76rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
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
    .journey-builder-header {
      cursor: pointer;
    }
    .journey-collapse-btn {
      min-height: 30px;
      padding: 4px 11px;
      border-radius: 999px;
      border: 1.5px solid #0b6e4f;
      background: #e6f4ee;
      color: #074f38;
      font-size: 0.74rem;
      font-weight: 800;
      cursor: pointer;
      flex-shrink: 0;
      box-shadow: 0 1px 2px rgba(7, 79, 56, 0.14);
      white-space: nowrap;
    }
    .journey-collapse-btn:hover { background: #d1ece0; color: #053d2b; }
    .journey-collapse-btn.is-collapsed {
      background: #0b6e4f;
      border-color: #0b6e4f;
      color: #ffffff;
    }
    .journey-collapse-btn.is-collapsed:hover {
      background: #074f38;
      border-color: #074f38;
      color: #ffffff;
    }
    .split-journey-carry-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px 10px;
      padding: 7px 10px;
      margin: 0 0 8px;
      border-radius: 9px;
      border: 1px solid #a7d7c5;
      background: #eef8f3;
      color: #074f38;
      font-size: 0.78rem;
      font-weight: 700;
    }
    .split-carry-relax-btn {
      padding: 4px 10px;
      border-radius: 999px;
      border: 1.5px solid #0b6e4f;
      background: #ffffff;
      color: #074f38;
      font-size: 0.74rem;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .split-carry-relax-btn:hover {
      background: #e6f4ee;
    }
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
    /* Phase 1F-1: 1区間以上ステージの横スクロール1行化・モバイル展開時非sticky・極薄ボトムミニドック */
    .journey-route-stage.has-legs {
      flex-wrap: nowrap;
      overflow-x: auto;
      overflow-y: hidden;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
      padding: 2px 2px 5px;
    }
    .journey-route-stage.has-legs > * {
      flex: 0 0 auto;
    }
    @media (max-width: 768px) {
      .journey-builder-bar:not(.is-collapsed) {
        position: static;
        top: auto;
        z-index: auto;
        padding: 8px 10px;
      }
      .journey-builder-bar:not(.is-collapsed) .journey-builder-header {
        padding-bottom: 5px;
      }
      .journey-builder-bar:not(.is-collapsed) .journey-actions {
        gap: 5px;
      }
      .journey-builder-bar:not(.is-collapsed) .journey-btn {
        padding: 5px 8px;
        font-size: 0.72rem;
      }
    }
    body.has-journey-mini-dock {
      padding-bottom: calc(64px + env(safe-area-inset-bottom, 0px));
    }
    .journey-mini-dock {
      position: fixed;
      left: 8px;
      right: 8px;
      bottom: max(8px, env(safe-area-inset-bottom, 0px));
      z-index: 65;
      max-width: 900px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 6px 8px 6px 10px;
      border-radius: 12px;
      border: 1.5px solid #0b6e4f;
      background: rgba(246, 253, 249, 0.97);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      box-shadow: 0 6px 22px rgba(7, 79, 56, 0.24);
      font-size: 0.75rem;
      color: #0f172a;
    }
    .journey-mini-dock.is-editing {
      border-color: #d97706;
      background: rgba(255, 251, 235, 0.98);
    }
    .journey-mini-dock.hidden {
      display: none;
    }
    .journey-mini-dock-summary {
      flex: 1 1 auto;
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 5px;
      border: none;
      background: transparent;
      padding: 2px 0;
      text-align: left;
      font: inherit;
      color: #0f172a;
      cursor: pointer;
      overflow: hidden;
    }
    .journey-mini-dock-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 700;
    }
    .journey-mini-dock-actions {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .journey-mini-dock-fare {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 1px 3px;
      border-radius: 999px;
      border: 1px solid #a7d7c5;
      background: #ffffff;
    }
    .journey-mini-dock-fare-val {
      font-size: 0.71rem;
      font-weight: 800;
      color: #074f38;
      padding: 0 2px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .journey-mini-dock-btn {
      min-height: 28px;
      padding: 3px 8px;
      border-radius: 999px;
      border: 1.5px solid #0b6e4f;
      background: #e6f4ee;
      color: #074f38;
      font-size: 0.71rem;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .journey-mini-dock-btn.is-primary {
      background: #0b6e4f;
      color: #ffffff;
    }

    /* Phase 1F-2/3: 残目安タップ＆1区間ブレイクダウンのインライン分割提案パネル */
    .journey-ghost-pill.is-actionable,
    .journey-stage-pill.is-actionable {
      cursor: pointer;
      min-height: 28px;
      padding: 3px 9px;
      font-size: 0.72rem;
      font-family: inherit;
      touch-action: manipulation;
      border: 1.5px solid #0b6e4f;
      background: #e6f4ee;
      color: #074f38;
      font-weight: 800;
      box-shadow: 0 1px 2px rgba(7, 79, 56, 0.14);
      transition: background 0.14s ease, transform 0.12s ease;
    }
    .journey-ghost-pill.is-actionable:hover,
    .journey-stage-pill.is-actionable:hover {
      background: #d1ece0;
      color: #053d2b;
    }
    .journey-ghost-pill.is-actionable:active,
    .journey-stage-pill.is-actionable:active {
      transform: scale(0.97);
    }
    .journey-edit-banner-actions {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
    }
    .journey-btn.is-split-leg {
      border-color: #0b6e4f;
      background: #e6f4ee;
      color: #074f38;
    }
    .journey-btn.is-split-leg:hover {
      background: #d1ece0;
      color: #053d2b;
    }
    .journey-mini-split-panel {
      margin: 8px 0;
      padding: 9px 10px;
      border-radius: 10px;
      border: 1.5px solid #0b6e4f;
      background: #ffffff;
      box-shadow: 0 4px 14px rgba(7, 79, 56, 0.12);
    }
    .journey-mini-split-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 7px;
      font-size: 0.78rem;
      font-weight: 800;
      color: #074f38;
    }
    .journey-mini-split-direct {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
      padding: 6px 8px;
      margin-bottom: 7px;
      border-radius: 8px;
      border: 1px dashed #93c5ab;
      background: #f4fbf7;
      font-size: 0.75rem;
      color: #0f172a;
    }
    .journey-mini-split-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .journey-mini-split-card {
      padding: 7px 8px;
      border-radius: 8px;
      border: 1px solid #d7e7df;
      background: #f9fcfa;
    }
    .journey-mini-split-path {
      font-size: 0.76rem;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.45;
      margin-bottom: 4px;
      word-break: keep-all;
    }
    .journey-mini-split-fare-hit {
      display: inline-block;
      padding: 0 5px;
      border-radius: 999px;
      background: #fef3c7;
      border: 1px solid #f59e0b;
      color: #92400e;
      font-weight: 800;
    }
    .journey-mini-split-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 0.73rem;
      color: #334155;
    }
    .journey-mini-split-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 7px;
      padding-top: 6px;
      border-top: 1px solid #e2ece7;
      font-size: 0.72rem;
      color: #475569;
    }
    .journey-fare-suggest-row {
      flex: 1 1 100%;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 5px;
      padding-top: 5px;
      border-top: 1px dashed #cce3d6;
    }
    .journey-fare-suggest-label {
      font-size: 0.68rem;
      font-weight: 700;
      color: #475569;
      white-space: nowrap;
    }
    .journey-fare-suggest-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid #b8d8c8;
      background: #ffffff;
      color: #074f38;
      font-size: 0.7rem;
      font-weight: 800;
      cursor: pointer;
    }
    .journey-fare-suggest-chip.is-adv {
      border-color: #0b6e4f;
      background: #edf8f3;
    }
    .journey-fare-suggest-chip.is-exact2 {
      border-color: #0b6e4f;
      background: #e6f6ee;
      color: #064e3b;
    }
    .journey-fare-suggest-chip.is-goal-direct {
      border-color: #d97706;
      background: #fffbeb;
      color: #92400e;
    }
    .journey-fare-suggest-chip.is-active {
      background: #0b6e4f;
      border-color: #0b6e4f;
      color: #ffffff;
    }
    .journey-fare-suggest-cnt {
      font-size: 0.64rem;
      font-weight: 700;
      opacity: 0.8;
    }
    .journey-mini-split-section-label {
      font-size: 0.7rem;
      font-weight: 700;
      color: #065f46;
      margin: 2px 0 4px;
    }
    .journey-mini-split-card.is-exact {
      border-color: #86efac;
      background: #f4fbf7;
    }
    .journey-mini-split-badge-pref {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 999px;
      background: #dbeafe;
      color: #1e40af;
      border: 1px solid #93c5fd;
      font-size: 0.66rem;
      font-weight: 700;
      vertical-align: middle;
    }
    .journey-mini-split-empty,
    .journey-mini-split-revisit-note {
      font-size: 0.74rem;
      color: #475569;
      padding: 6px 8px;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      border-radius: 6px;
    }
    .journey-mini-split-revisit-note {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 6px;
    }
    .journey-mini-split-exact {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 999px;
      background: #e6f5ee;
      color: #065f46;
      border: 1px solid #9fd7bf;
      font-size: 0.66rem;
      font-weight: 800;
      vertical-align: middle;
    }

`;
