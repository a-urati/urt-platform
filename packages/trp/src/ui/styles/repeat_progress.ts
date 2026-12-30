export const REPEAT_PROGRESS_CSS = `
    /* =========================================================================
       リピートポイント進捗UI（ヘッダー入口・ミニバー・管理モーダル）
       ========================================================================= */
    .header-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-left: auto;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .header-actions .ios-font-toggle {
      margin-left: 0;
    }
    .header-repeat-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.42);
      background: rgba(255, 255, 255, 0.16);
      color: #ffffff;
      font-size: 0.74rem;
      font-weight: 700;
      line-height: 1.3;
      cursor: pointer;
      white-space: nowrap;
      font-family: inherit;
      transition: background 0.15s ease, border-color 0.15s ease;
    }
    .header-repeat-btn:hover {
      background: rgba(255, 255, 255, 0.28);
      border-color: rgba(255, 255, 255, 0.7);
    }
    .header-repeat-btn.is-hot {
      background: #fef3c7;
      color: #92400e;
      border-color: #fcd34d;
    }
    .header-repeat-btn.is-achieved {
      background: #dcfce7;
      color: #065f46;
      border-color: #86efac;
    }
    .header-repeat-pill {
      display: inline-flex;
      align-items: center;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.16);
      font-size: 0.68rem;
      font-variant-numeric: tabular-nums;
    }
    .header-repeat-btn.is-hot .header-repeat-pill {
      background: rgba(180, 83, 9, 0.14);
      color: #78350f;
    }
    .header-repeat-btn.is-achieved .header-repeat-pill {
      background: rgba(6, 95, 70, 0.12);
      color: #065f46;
    }

    /* 進捗ミニバー */
    .repeat-mini-bar {
      background: var(--surface);
      border: 1px solid #cde2d8;
      border-radius: 12px;
      padding: 8px 10px;
      margin-bottom: 10px;
      box-shadow: 0 1px 3px rgba(11, 110, 79, 0.06);
    }
    .repeat-mini-bar.hidden {
      display: none;
    }
    .repeat-mini-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 6px;
    }
    .repeat-mini-title-wrap {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      font-size: 0.78rem;
      font-weight: 800;
      color: #08543c;
    }
    .repeat-mini-meta {
      font-size: 0.7rem;
      font-weight: 700;
      color: #475569;
      background: #f1f5f9;
      border-radius: 999px;
      padding: 1px 7px;
      font-variant-numeric: tabular-nums;
    }
    .repeat-mini-meta.is-pts {
      background: #ecfdf3;
      color: #067647;
    }
    .repeat-mini-actions {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-left: auto;
    }
    .repeat-mini-open-btn {
      border: 1px solid #b7d8ca;
      background: #f2faf6;
      color: #0b6e4f;
      border-radius: 999px;
      padding: 3px 9px;
      font-size: 0.71rem;
      font-weight: 700;
      cursor: pointer;
      font-family: inherit;
      white-space: nowrap;
    }
    .repeat-mini-open-btn:hover {
      background: #e1f4ea;
    }
    .repeat-mini-chips {
      display: flex;
      flex-wrap: nowrap;
      gap: 6px;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      padding-bottom: 2px;
      scrollbar-width: thin;
    }
    .repeat-mini-chip {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      padding: 3px 4px 3px 9px;
      font-size: 0.74rem;
      font-weight: 700;
      color: #1e293b;
      font-variant-numeric: tabular-nums;
    }
    .repeat-mini-chip.is-progress {
      border-color: #f59e0b;
      background: #fffbeb;
      color: #92400e;
    }
    .repeat-mini-chip.is-achieved {
      border-color: #34d399;
      background: #ecfdf5;
      color: #065f46;
    }
    .repeat-mini-chip.is-pinned-zero {
      border-color: #cbd5e1;
      background: #f8fafc;
      color: #475569;
    }
    .repeat-mini-chip-main {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border: none;
      background: transparent;
      color: inherit;
      font: inherit;
      padding: 0;
      cursor: pointer;
    }
    .repeat-mini-chip-sub {
      font-size: 0.67rem;
      font-weight: 700;
      opacity: 0.88;
    }
    .repeat-mini-plus-btn {
      border: 1px solid rgba(15, 23, 42, 0.14);
      background: #ffffff;
      color: #0b6e4f;
      border-radius: 999px;
      padding: 1px 7px;
      font-size: 0.7rem;
      font-weight: 800;
      cursor: pointer;
      line-height: 1.4;
      font-family: inherit;
    }
    .repeat-mini-plus-btn:hover {
      background: #0b6e4f;
      color: #ffffff;
      border-color: #0b6e4f;
    }
    .repeat-mini-empty {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 0.74rem;
      color: #475569;
    }
    .repeat-undo-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 6px;
      padding: 6px 9px;
      border-radius: 8px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      font-size: 0.73rem;
      color: #1e3a8a;
    }
    .repeat-undo-banner.hidden {
      display: none;
    }
    .repeat-undo-btn {
      border: 1px solid #93c5fd;
      background: #ffffff;
      color: #1d4ed8;
      border-radius: 6px;
      padding: 3px 9px;
      font-size: 0.71rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      font-family: inherit;
    }

    /* 管理モーダル本体 */
    .repeat-modal {
      max-width: 560px;
    }
    .repeat-privacy-note {
      padding: 8px 10px;
      border-radius: 9px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      color: #166534;
      font-size: 0.74rem;
      line-height: 1.45;
      margin-bottom: 10px;
    }
    .repeat-month-tabs {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      margin-bottom: 10px;
    }
    .repeat-month-tab {
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #334155;
      border-radius: 9px;
      padding: 7px 6px;
      font-size: 0.76rem;
      font-weight: 700;
      cursor: pointer;
      font-family: inherit;
      text-align: center;
      line-height: 1.25;
    }
    .repeat-month-tab small {
      display: block;
      font-size: 0.66rem;
      font-weight: 600;
      opacity: 0.8;
      margin-top: 2px;
    }
    .repeat-month-tab.active {
      border-color: var(--primary);
      background: #e8f5ee;
      color: var(--primary-dark);
    }
    .repeat-summary-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 7px;
      margin-bottom: 10px;
    }
    .repeat-summary-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 9px;
      padding: 7px 8px;
      text-align: center;
    }
    .repeat-summary-label {
      font-size: 0.67rem;
      color: #64748b;
      font-weight: 700;
    }
    .repeat-summary-val {
      font-size: 0.96rem;
      font-weight: 800;
      color: #0f172a;
      margin-top: 2px;
      font-variant-numeric: tabular-nums;
    }
    .repeat-summary-val.is-primary {
      color: var(--primary);
    }
    .repeat-past-lock-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      padding: 8px 10px;
      border-radius: 9px;
      background: #fff7ed;
      border: 1px solid #fed7aa;
      color: #9a3412;
      font-size: 0.74rem;
      margin-bottom: 10px;
    }
    .repeat-past-lock-bar.hidden {
      display: none;
    }
    .repeat-past-lock-bar label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 700;
      cursor: pointer;
      margin: 0;
    }
    .repeat-sec-head {
      font-size: 0.73rem;
      font-weight: 800;
      color: #334155;
      margin: 10px 0 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .repeat-fare-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .repeat-fare-row {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 9px 10px;
      background: #ffffff;
    }
    .repeat-fare-row.is-progress {
      border-color: #fcd34d;
      background: #fffdf5;
    }
    .repeat-fare-row.is-achieved {
      border-color: #86efac;
      background: #f4fdf7;
    }
    .repeat-fare-row-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .repeat-fare-title {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .repeat-fare-yen {
      font-size: 0.96rem;
      font-weight: 800;
      color: #0f172a;
      font-variant-numeric: tabular-nums;
    }
    .repeat-fare-badge {
      font-size: 0.68rem;
      font-weight: 800;
      border-radius: 999px;
      padding: 2px 7px;
      font-variant-numeric: tabular-nums;
    }
    .repeat-fare-badge.is-progress {
      background: #fef3c7;
      color: #92400e;
    }
    .repeat-fare-badge.is-achieved {
      background: #dcfce7;
      color: #065f46;
    }
    .repeat-fare-badge.is-zero {
      background: #f1f5f9;
      color: #475569;
    }
    .repeat-pin-btn {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #475569;
      border-radius: 999px;
      padding: 2px 8px;
      font-size: 0.7rem;
      font-weight: 700;
      cursor: pointer;
      font-family: inherit;
    }
    .repeat-pin-btn.is-pinned {
      border-color: var(--primary);
      background: #e8f5ee;
      color: var(--primary-dark);
    }
    .repeat-bar-track {
      height: 6px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;
      margin: 7px 0;
    }
    .repeat-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: #f59e0b;
      transition: width 0.2s ease;
    }
    .repeat-bar-fill.is-achieved {
      background: #0b6e4f;
    }
    .repeat-fare-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
    }
    .repeat-step-group {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .repeat-step-btn {
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #0f172a;
      border-radius: 7px;
      padding: 4px 9px;
      font-size: 0.76rem;
      font-weight: 800;
      cursor: pointer;
      font-family: inherit;
      font-variant-numeric: tabular-nums;
    }
    .repeat-step-btn:hover:not(:disabled) {
      background: #e8f5ee;
      border-color: var(--primary);
      color: var(--primary-dark);
    }
    .repeat-step-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .repeat-count-input {
      width: 54px;
      padding: 4px 6px;
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      text-align: center;
      font-size: 0.85rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      color: #0f172a;
      background: #ffffff;
    }
    .repeat-count-input:disabled {
      background: #f1f5f9;
      color: #64748b;
    }
    .repeat-pts-note {
      font-size: 0.71rem;
      color: #475569;
      font-variant-numeric: tabular-nums;
    }
    .repeat-add-box {
      margin-top: 12px;
      padding: 10px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
    }
    .repeat-add-box.hidden {
      display: none;
    }
    .repeat-add-row {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      align-items: center;
      margin-top: 6px;
    }
    .repeat-add-row input {
      padding: 7px 9px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.9rem;
      background: #ffffff;
    }
    .repeat-add-fare-input {
      flex: 1 1 120px;
      min-width: 110px;
    }
    .repeat-add-cnt-input {
      width: 78px;
    }
    .repeat-add-submit {
      border: none;
      background: var(--primary);
      color: #ffffff;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      font-family: inherit;
    }
    .repeat-settings-box {
      margin-top: 12px;
      padding: 10px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
    }
    .repeat-style-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .repeat-style-seg {
      display: inline-flex;
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      padding: 2px;
      background: #f1f5f9;
      gap: 2px;
    }
    .repeat-style-btn {
      border: none;
      background: transparent;
      color: #475569;
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
      font-family: inherit;
    }
    .repeat-style-btn.active {
      background: var(--primary);
      color: #ffffff;
    }
    .repeat-clear-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid #eef2f6;
      font-size: 0.73rem;
      color: #475569;
    }
    .repeat-danger-btn {
      border: 1px solid #fecaca;
      background: #fff5f5;
      color: #b91c1c;
      border-radius: 8px;
      padding: 5px 10px;
      font-size: 0.73rem;
      font-weight: 700;
      cursor: pointer;
      font-family: inherit;
    }
    .repeat-danger-btn.is-armed {
      background: #b91c1c;
      border-color: #b91c1c;
      color: #ffffff;
    }
    .repeat-danger-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .repeat-backup-details {
      margin-top: 12px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 9px 10px;
      background: #f8fafc;
      font-size: 0.76rem;
    }
    .repeat-backup-details summary {
      cursor: pointer;
      font-weight: 800;
      color: #334155;
    }
    .repeat-backup-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }
    .repeat-backup-btn {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 0.74rem;
      font-weight: 700;
      cursor: pointer;
      font-family: inherit;
    }
    .repeat-backup-btn.is-primary {
      background: var(--primary);
      border-color: var(--primary);
      color: #ffffff;
    }
    .repeat-backup-textarea {
      width: 100%;
      min-height: 78px;
      margin-top: 8px;
      padding: 8px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.72rem;
      background: #ffffff;
      color: #0f172a;
    }
    .repeat-backup-preview {
      margin-top: 8px;
      padding: 8px 10px;
      border-radius: 8px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      font-size: 0.74rem;
      color: #1e3a8a;
      line-height: 1.45;
    }
    .repeat-backup-preview.hidden {
      display: none;
    }
    .repeat-empty-state {
      padding: 14px 10px;
      border-radius: 10px;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      text-align: center;
      font-size: 0.78rem;
      color: #64748b;
      line-height: 1.5;
    }

    /* 運賃チップ・路線アドバイザー進捗連動 */
    .chip.chip-repeat-hot:not(.active):not(.chip-empty) {
      border-color: #f59e0b;
      background: #fffbeb;
    }
    .chip.chip-repeat-achieved:not(.active):not(.chip-empty) {
      border-color: #34d399;
      background: #ecfdf5;
    }
    .chip-repeat-pill,
    .fare-tile-repeat {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      vertical-align: middle;
    }
    .chip-repeat-pill {
      margin-left: 4px;
      padding: 0 5px;
      font-size: 0.64rem;
      line-height: 1.45;
    }
    .fare-tile-repeat {
      margin-left: 3px;
      padding: 0 4px;
      font-size: 0.6rem;
      line-height: 1.35;
    }
    .chip-repeat-pill.is-hot {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fcd34d;
    }
    .chip-repeat-pill.is-achieved {
      background: #dcfce7;
      color: #065f46;
      border: 1px solid #86efac;
    }
    .fare-tile-repeat.is-hot {
      background: #fef3c7;
      color: #92400e;
    }
    .fare-tile-repeat.is-achieved {
      background: #dcfce7;
      color: #065f46;
    }
    .chip.active .chip-repeat-pill.is-hot,
    .chip.active .fare-tile-repeat.is-hot {
      background: rgba(254, 243, 199, 0.96);
      color: #92400e;
      border-color: transparent;
    }
    .chip.active .chip-repeat-pill.is-achieved,
    .chip.active .fare-tile-repeat.is-achieved {
      background: rgba(220, 252, 231, 0.96);
      color: #065f46;
      border-color: transparent;
    }
    .line-advisor-row.is-repeat-hot {
      border-color: #fcd34d;
      background: #fffdf4;
    }
    .line-advisor-row.is-repeat-achieved {
      border-color: #86efac;
      background: #f4fdf7;
    }
    .line-advisor-repeat-badge {
      display: inline-flex;
      align-items: center;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 0.68rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
    }
    .line-advisor-repeat-badge.is-hot {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fcd34d;
    }
    .line-advisor-repeat-badge.is-achieved {
      background: #dcfce7;
      color: #065f46;
      border: 1px solid #86efac;
    }
    /* Step 2B: ワンタップ乗車記録ボタン・共通フロートUndoトースト */
    .split-plan-repeat-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 5px 10px;
      border-radius: 8px;
      border: 1px solid #93c5fd;
      background: #eff6ff;
      color: #1d4ed8;
      font-size: 0.74rem;
      font-weight: 700;
      cursor: pointer;
    }
    .split-plan-repeat-btn:hover {
      border-color: #2563eb;
      background: #dbeafe;
      color: #1e40af;
    }
    .split-plan-repeat-btn.is-roundtrip {
      border-color: #86efac;
      background: #ecfdf5;
      color: #065f46;
    }
    .split-plan-repeat-btn.is-roundtrip:hover {
      border-color: #10b981;
      background: #d1fae5;
      color: #064e3b;
    }
    .journey-btn.repeat {
      border-color: #93c5fd;
      background: #eff6ff;
      color: #1d4ed8;
    }
    .journey-btn.repeat:hover {
      border-color: #2563eb;
      background: #dbeafe;
      color: #1e40af;
    }
    .journey-btn.repeat.is-roundtrip {
      border-color: #86efac;
      background: #ecfdf5;
      color: #065f46;
    }
    .journey-btn.repeat.is-roundtrip:hover {
      border-color: #10b981;
      background: #d1fae5;
      color: #064e3b;
    }
    .saved-mini-btn.repeat {
      border-color: #93c5fd;
      background: #eff6ff;
      color: #1d4ed8;
    }
    .saved-mini-btn.repeat:hover {
      border-color: #2563eb;
      background: #dbeafe;
    }
    .saved-mini-btn.repeat.is-roundtrip {
      border-color: #86efac;
      background: #ecfdf5;
      color: #065f46;
    }
    .saved-mini-btn.repeat.is-roundtrip:hover {
      border-color: #10b981;
      background: #d1fae5;
    }
    .repeat-action-toast {
      position: fixed;
      left: 50%;
      bottom: max(18px, env(safe-area-inset-bottom));
      transform: translateX(-50%);
      z-index: 1200;
      display: flex;
      align-items: center;
      gap: 8px;
      width: max-content;
      max-width: min(560px, calc(100vw - 24px));
      padding: 10px 12px;
      border-radius: 12px;
      background: #0f172a;
      color: #f8fafc;
      border: 1px solid rgba(148, 163, 184, 0.35);
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.32);
      font-size: 0.78rem;
      line-height: 1.4;
    }
    .repeat-action-toast.hidden {
      display: none;
    }
    .repeat-action-toast.is-achieved {
      background: #064e3b;
      border-color: #34d399;
      color: #ecfdf5;
    }
    .repeat-action-toast.is-warn {
      background: #78350f;
      border-color: #fbbf24;
      color: #fffbeb;
    }
    .repeat-toast-msg {
      flex: 1 1 auto;
      min-width: 0;
      font-weight: 700;
    }
    .repeat-toast-undo-btn {
      flex: 0 0 auto;
      border: 1px solid rgba(255, 255, 255, 0.45);
      background: rgba(255, 255, 255, 0.16);
      color: #ffffff;
      border-radius: 7px;
      padding: 4px 10px;
      font-size: 0.74rem;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .repeat-toast-undo-btn:hover {
      background: rgba(255, 255, 255, 0.28);
    }
    .repeat-toast-close-btn {
      flex: 0 0 auto;
      border: none;
      background: transparent;
      color: rgba(255, 255, 255, 0.75);
      font-size: 0.82rem;
      font-weight: 700;
      padding: 2px 4px;
      cursor: pointer;
      line-height: 1;
    }
    .repeat-toast-close-btn:hover {
      color: #ffffff;
    }
`;

