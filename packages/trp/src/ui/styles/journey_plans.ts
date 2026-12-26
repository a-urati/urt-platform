export const JOURNEY_PLANS_CSS = `
    /* ===== Phase 1D: マイプラン保存枠 & 1区間ずつ手繰る行程ビルダー ===== */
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

    /* 手繰り行程ビルダーバー */
    .journey-builder-bar {
      border: 2px solid #0b6e4f;
      background: linear-gradient(180deg, #f5fcf8 0%, #ffffff 100%);
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .journey-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }
    .journey-title {
      font-size: 0.88rem;
      font-weight: 900;
      color: var(--primary-dark);
      display: inline-flex;
      align-items: center;
      gap: 5px;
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
      padding: 2px 7px;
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
    .journey-summary {
      font-size: 0.8rem;
      color: #1e293b;
      margin-bottom: 8px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .journey-status {
      margin: 0 0 8px;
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
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 0.76rem;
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

    /* 到達駅カードの1タップ手繰りボタン */
    .ekimei-hop-btn {
      margin-left: 4px;
      padding: 2px 7px;
      font-size: 0.67rem;
      font-weight: 800;
      border-radius: 999px;
      border: 1px solid #0b6e4f;
      background: #eef8f3;
      color: #074f38;
      cursor: pointer;
      vertical-align: middle;
      line-height: 1.3;
    }
    .ekimei-hop-btn:hover {
      background: #0b6e4f;
      color: #ffffff;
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
