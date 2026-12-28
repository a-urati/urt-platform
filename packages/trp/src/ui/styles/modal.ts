export const MODAL_CSS = `
    .verify-modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; padding: 16px 12px max(16px, env(safe-area-inset-bottom)); z-index: 9999; }
    .verify-modal-backdrop.hidden { display: none; }
    .verify-modal { width: 100%; max-width: 520px; max-height: 90vh; max-height: 90dvh; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; background: #fff; border-radius: 14px; padding: 18px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25); color: #1e293b; }
    .verify-modal-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 12px; }
    .verify-modal-header h3 { margin: 0; font-size: 1rem; }
    .verify-modal-close { border: none; background: #f1f5f9; color: #334155; border-radius: 8px; padding: 6px 10px; cursor: pointer; font-weight: 700; font-size: 0.85rem; }
    .verify-pair-box { padding: 12px; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; margin-bottom: 12px; }
    .verify-pair-fare { font-size: 1.38rem; font-weight: 800; color: #0b6e4f; margin: 4px 0; }
    .verify-links { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 14px; }
    .verify-link-btn { display: inline-block; padding: 7px 11px; font-size: 0.75rem; font-weight: 600; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #0f172a; text-decoration: none; }
    .verify-link-btn:hover { background: #f1f5f9; }
    .verify-action-card { padding: 12px; border-radius: 10px; border: 1px solid #e2e8f0; margin-bottom: 10px; }
    .verify-action-card h4 { margin: 0 0 8px; font-size: 0.82rem; }
    .verify-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .verify-row input { flex: 1; min-width: min(100%, 7.5rem); padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 1rem; }
    .verify-submit-ok { width: 100%; padding: 10px 12px; border: none; border-radius: 8px; background: #0b6e4f; color: #fff; font-weight: 700; font-size: 0.88rem; cursor: pointer; }
    .verify-submit-diff { padding: 9px 14px; border: none; border-radius: 8px; background: #b42318; color: #fff; font-weight: 700; font-size: 0.85rem; cursor: pointer; }
    .verify-status-msg { margin-top: 10px; padding: 10px; border-radius: 8px; font-size: 0.82rem; line-height: 1.5; }
    .verify-status-msg.ok { background: #ecfdf3; color: #067647; border: 1px solid #abefc6; }
    .verify-status-msg.err { background: #fdecea; color: #b42318; border: 1px solid #f5c2c0; }
    .verify-admin-details { margin-top: 10px; font-size: 0.75rem; color: #475569; }
    .verify-admin-details summary { cursor: pointer; font-weight: 600; }
    .verify-history { margin-top: 12px; font-size: 0.75rem; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 10px; }

    .verify-copy-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .verify-copy-btn { padding: 4px 10px; font-size: 0.69rem; font-weight: 600; border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; color: #334155; cursor: pointer; }
    .verify-copy-btn:hover { background: #f1f5f9; }
    .verify-source-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 12px; }
    .verify-source-chip { padding: 5px 10px; font-size: 0.75rem; font-weight: 600; border-radius: 999px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; cursor: pointer; }
    .verify-source-chip.active { background: #0b6e4f; border-color: #0b6e4f; color: #fff; }


    /* Combobox & Line-grouped station pickers */
    .ac-combo-shell { position: relative; display: flex; align-items: center; flex: 1 1 auto; min-width: 0; }
    .ac-combo-shell > input { width: 100%; padding-right: 32px !important; box-sizing: border-box; }
    .ac-combo-shell.has-clear > input { padding-right: 58px !important; }
    .ac-input-clear-btn { position: absolute; right: 30px; top: 50%; transform: translateY(-50%); width: 24px; height: 24px; border: none; border-radius: 999px; background: #e2e8f0; color: #475569; font-size: 0.9rem; font-weight: 700; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; }
    .ac-input-clear-btn:hover:not(:disabled) { background: #cbd5e1; color: #0f172a; }
    .ac-input-clear-btn:disabled { opacity: 0.4; cursor: not-allowed; pointer-events: none; }
    .ac-combo-btn { position: absolute; right: 3px; top: 50%; transform: translateY(-50%); width: 26px; height: 26px; border: none; border-radius: 6px; background: transparent; color: #475569; font-size: 0.86rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; }
    .ac-combo-btn:hover:not(:disabled) { background: #eef5f1; color: var(--primary-dark); }
    .ac-combo-btn:disabled { opacity: 0.35; cursor: not-allowed; pointer-events: none; }
    .ac-head-bar { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 10px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 0.72rem; color: var(--muted); position: sticky; top: 0; z-index: 2; }
    .ac-group-toggle { border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 999px; padding: 2px 8px; font-size: 0.7rem; font-weight: 700; cursor: pointer; }
    .ac-group-toggle.active { border-color: var(--primary); background: #e8f5ee; color: var(--primary-dark); }
    .ac-section-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 4px 10px; background: #f1f5f9; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; font-size: 0.71rem; font-weight: 700; color: #334155; }
    .ac-section-toggle { width: 100%; border-left: none; border-right: none; text-align: left; cursor: pointer; font-family: inherit; }
    .ac-section-toggle:hover { background: #e8f1ec; color: var(--primary-dark); }
    .ac-section-head-left { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
    .ac-section-head-right { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .ac-section-chev { display: inline-block; width: 0.85em; font-size: 0.76rem; color: #475569; text-align: center; }
    .ac-section-closed-hint { font-size: 0.65rem; font-weight: 600; color: #64748b; }
    .ac-section-badge { font-size: 0.66rem; font-weight: 700; color: var(--primary-dark); background: #e8f5ee; border-radius: 999px; padding: 0 6px; }
    .ac-notice-bar { padding: 5px 10px; background: #fffbeb; border-bottom: 1px solid #fcd34d; color: #92400e; font-size: 0.71rem; font-weight: 700; line-height: 1.35; }
    .ac-empty-hint { padding: 7px 10px; font-size: 0.73rem; color: var(--muted); line-height: 1.4; }
    .ac-quick-panel { background: #fbfdfb; border-bottom: 1px solid #eef3f0; }
    .ac-quick-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 5px 10px 0; font-size: 0.67rem; color: #64748b; }
    .ac-quick-toolbar-label { font-weight: 700; white-space: nowrap; }
    .ac-quick-seg { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: 999px; background: #eef2f6; border: 1px solid #cbd5e1; }
    .ac-quick-seg-btn { border: none; background: transparent; color: #475569; font-size: 0.66rem; font-weight: 700; padding: 2px 7px; border-radius: 999px; cursor: pointer; font-family: inherit; line-height: 1.3; white-space: nowrap; }
    .ac-quick-seg-btn:hover { color: #0f172a; }
    .ac-quick-seg-btn.active { background: var(--primary); color: #ffffff; }
    .ac-quick-chips { display: flex; flex-wrap: wrap; gap: 5px; padding: 6px 10px 8px; }
    .ac-quick-dots { display: inline-flex; align-items: center; gap: 0; flex-shrink: 0; }
    .ac-quick-dot { width: 7px; height: 7px; border-radius: 50%; border: 1px solid #ffffff; box-sizing: content-box; display: inline-block; }
    .ac-quick-dot + .ac-quick-dot { margin-left: -2px; }
    .ac-quick-count { font-size: 0.64rem; font-weight: 800; color: #475569; background: #eef2f6; border-radius: 999px; padding: 0 4px; line-height: 1.4; font-variant-numeric: tabular-nums; }
    .ac-quick-chip.is-pinned .ac-quick-count { background: #d5efe2; color: var(--primary-dark); }
    .ac-quick-chip { display: inline-flex; align-items: stretch; max-width: 100%; border: 1px solid #cbd5e1; border-radius: 999px; background: #ffffff; overflow: hidden; }
    .ac-quick-chip:hover { border-color: var(--primary); }
    .ac-quick-chip.is-pinned { border-color: var(--primary); background: #edf8f2; }
    .ac-quick-chip-select { display: inline-flex; align-items: center; gap: 4px; border: none; background: transparent; color: var(--text); font-size: 0.76rem; font-weight: 700; padding: 4px 7px 4px 9px; cursor: pointer; font-family: inherit; }
    .ac-quick-chip-select:hover { background: #eaf5f0; }
    .ac-quick-chip-pin { display: inline-flex; align-items: center; justify-content: center; border: none; border-left: 1px solid #e2e8f0; background: transparent; padding: 0 7px 0 6px; font-size: 0.72rem; line-height: 1; cursor: pointer; opacity: 0.45; }
    .ac-quick-chip-pin:hover { opacity: 1; background: #e8f5ee; }
    .ac-quick-chip-pin.is-pinned { opacity: 1; background: #dcfce7; border-left-color: #b7d8ca; }
    .ac-quick-chip-pin.is-limit { opacity: 0.35; }
    .ac-history-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 10px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 0.72rem; color: #334155; }
    .ac-history-clear { border: 1px solid #fecaca; background: #fff5f5; color: #b91c1c; border-radius: 6px; padding: 2px 8px; font-size: 0.7rem; font-weight: 700; cursor: pointer; }
    .ac-history-clear:hover:not(:disabled) { background: #fee2e2; }
    .ac-history-clear:disabled { opacity: 0.45; cursor: not-allowed; }
    .ac-history-switch { display: inline-flex; align-items: center; gap: 5px; border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 999px; padding: 2px 9px; font-size: 0.7rem; font-weight: 700; cursor: pointer; }
    .ac-history-switch[aria-checked="true"] { border-color: var(--primary); background: #e8f5ee; color: var(--primary-dark); }
    .ac-history-switch-dot { width: 7px; height: 7px; border-radius: 50%; background: #94a3b8; display: inline-block; }
    .ac-history-switch[aria-checked="true"] .ac-history-switch-dot { background: var(--primary); }
    .ac-history-switch:disabled { opacity: 0.6; cursor: not-allowed; }
    .ac-history-storage-note { flex-basis: 100%; margin-top: 1px; font-size: 0.66rem; line-height: 1.35; color: #64748b; }
    .ac-item { position: relative; gap: 8px; }
    .ac-item-main { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex: 1 1 auto; min-width: 0; }
    .ac-station { min-width: 0; flex-wrap: wrap; row-gap: 2px; }
    .ac-pin-btn { flex: 0 0 auto; width: 28px; height: 28px; border: 1px solid transparent; border-radius: 7px; background: transparent; font-size: 0.8rem; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; opacity: 0.42; padding: 0; }
    .ac-item:hover .ac-pin-btn { opacity: 0.78; }
    .ac-pin-btn:hover { opacity: 1 !important; border-color: #b7d8ca; background: #ffffff; }
    .ac-pin-btn.is-pinned { opacity: 1; border-color: #86c5a8; background: #dcfce7; }
    .ac-pin-btn.is-pinned:hover { border-color: #fca5a5; background: #fee2e2; }
    .ac-pin-btn.is-limit { opacity: 0.3; }
    .ac-meta-tag { display: inline-block; margin-left: 4px; padding: 0 5px; border-radius: 999px; background: #e2e8f0; color: #334155; font-size: 0.65rem; font-weight: 700; line-height: 1.45; }
    .ac-item.ac-exact { background: #edf8f2; font-weight: 700; box-shadow: inset 3px 0 0 var(--primary); }
    .ac-item.ac-exact:hover { background: #e1f3ea; }
    .ac-item.ac-exact .line-dot { box-shadow: 0 0 0 2px #fff, 0 0 0 3.5px var(--primary); }
    .ac-item.ac-exact::after { content: '完全一致'; position: absolute; right: 44px; bottom: 2px; font-size: 0.6rem; font-weight: 800; letter-spacing: 0.04em; color: rgba(11, 110, 79, 0.24); pointer-events: none; }
    @media (max-width: 520px) {
      .ac-item { padding-top: 7px; padding-bottom: 7px; }
      .ac-item-main { flex-direction: column; align-items: flex-start; gap: 2px; }
      .ac-lines { font-size: 0.68rem; max-width: 100%; padding-left: 14px; text-align: left; white-space: normal; }
    }
    .kana-picker-head-actions { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: 100%; }
    .kana-line-groups { display: flex; flex-direction: column; gap: 8px; width: 100%; }
    .kana-line-group { border: 1px solid #dce6e1; border-radius: 8px; padding: 6px 8px; background: #fbfdfb; }
    .kana-line-group-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 5px; font-size: 0.74rem; font-weight: 700; color: #1f2d26; }
    .kana-line-group-list { display: flex; flex-wrap: wrap; gap: 5px; }


    /* Phase 1: Kana autocomplete & 50-on station picker */
    .btn-kana { padding: 8px 10px; font-size: 0.82rem; white-space: nowrap; flex-shrink: 0; }
    .btn-kana.active { background: var(--primary); color: #fff; border-color: var(--primary); }
    .ac-kana { font-size: 0.72rem; color: var(--muted); font-weight: 400; margin-left: 4px; }
    .ac-footer { padding: 7px 10px; border-top: 1px solid #e2e8f0; background: #f8fafc; font-size: 0.78rem; color: var(--primary); font-weight: 700; text-align: center; cursor: pointer; }
    .ac-footer:hover { background: #eef7f3; }
    .kana-picker { margin-top: 8px; border: 1px solid #b7d8ca; border-radius: 10px; background: #f8fbf9; padding: 8px; }
    .kana-picker.hidden { display: none; }
    .kana-picker-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px; }
    .kana-picker-title { font-size: 0.76rem; font-weight: 700; color: var(--primary-dark); }
    .kana-picker-close { border: 1px solid #cbd5e1; background: #fff; color: #475569; border-radius: 6px; font-size: 0.74rem; font-weight: 700; padding: 2px 8px; cursor: pointer; }
    .kana-rows { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 2.3rem), 1fr)); gap: 4px; margin-bottom: 6px; }
    .kana-row-btn { border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 6px; padding: 5px 2px; font-size: 0.8rem; font-weight: 700; cursor: pointer; text-align: center; }
    .kana-row-btn.active { background: var(--primary); border-color: var(--primary); color: #fff; }
    .kana-chars { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 7px; }
    .kana-char-btn { border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 999px; padding: 3px 9px; font-size: 0.74rem; font-weight: 600; cursor: pointer; }
    .kana-char-btn.active { background: #e8f5ee; border-color: var(--primary); color: var(--primary-dark); font-weight: 700; }
    .kana-char-btn small { opacity: 0.75; margin-left: 2px; }
    .kana-stations { display: flex; flex-wrap: wrap; gap: 5px; max-height: 185px; overflow-y: auto; padding-top: 2px; }
    .kana-st-btn { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px; max-width: 100%; border: 1px solid #d5e0db; background: #fff; color: var(--text); border-radius: 999px; padding: 4px 9px; font-size: 0.78rem; font-weight: 600; cursor: pointer; }
    .kana-st-btn:hover { border-color: var(--primary); background: #eef7f3; }
    .kana-st-btn small { font-size: 0.68rem; color: var(--muted); font-weight: 400; }
    .kana-priority-box { width: 100%; border: 1px solid #9ad3b8; border-radius: 8px; padding: 6px 8px; background: #eef8f3; margin-bottom: 6px; }
    .kana-priority-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; font-size: 0.72rem; font-weight: 700; color: var(--primary-dark); margin-bottom: 5px; }
    .kana-priority-list { display: flex; flex-wrap: wrap; gap: 5px; }
    .kana-priority-tag { font-size: 0.63rem; font-weight: 700; padding: 1px 5px; border-radius: 999px; background: #fef3c7; color: #92400e; margin-left: 2px; white-space: nowrap; }
    .kana-priority-tag.is-active-line { background: #dcfce7; color: #166534; }
    .kana-priority-more { border: 1px solid #86c5a8; background: #fff; color: var(--primary-dark); border-radius: 999px; padding: 1px 8px; font-size: 0.68rem; font-weight: 700; cursor: pointer; }
    .ac-section-badge.is-rm { background: #0b6e4f; color: #fff; }
    .ac-section-badge.is-fav { background: #fef3c7; color: #92400e; }

    /* Mobile sheet picker (Option 2: <= 640px, large-font safe) */
    .trp-picker-sheet-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.48);
      z-index: 2900;
    }
    .trp-picker-sheet-backdrop.hidden { display: none; }
    @media (min-width: 641px) {
      .trp-picker-sheet-backdrop { display: none !important; }
    }
    @media (max-width: 640px) {
      .ac-combo-shell > input { padding-right: max(40px, 2.5rem) !important; }
      .ac-combo-shell.has-clear > input { padding-right: max(74px, 4.5rem) !important; }
      .ac-input-clear-btn { width: max(30px, 1.85rem); height: max(30px, 1.85rem); right: max(38px, 2.3rem); font-size: 1rem; }
      .ac-combo-btn { width: max(36px, 2.2rem); height: max(36px, 2.2rem); right: 2px; font-size: 0.96rem; }

      .ac-dropdown.is-sheet-open {
        position: fixed;
        left: 8px;
        right: 8px;
        top: 8px;
        bottom: auto;
        width: auto;
        max-height: calc(100dvh - 16px - env(safe-area-inset-bottom));
        display: block;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        border-radius: 14px;
        border: 1px solid #b8cbc2;
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.34);
        z-index: 3000;
      }
      .ac-dropdown.is-sheet-open.hidden,
      .kana-picker.is-sheet-open.hidden {
        display: none !important;
      }
      .ac-sheet-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px 8px;
        padding: 10px 12px 8px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
      }
      .ac-sheet-title {
        font-size: 0.88rem;
        font-weight: 800;
        color: var(--primary-dark);
      }
      .ac-sheet-head-actions {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        max-width: 100%;
      }
      .ac-sheet-close {
        border: 1px solid #cbd5e1;
        background: #fff;
        color: #334155;
        border-radius: 8px;
        padding: 5px 10px;
        font-size: 0.78rem;
        font-weight: 700;
        cursor: pointer;
      }
      .ac-sheet-search-bar {
        position: sticky;
        top: 0;
        z-index: 3;
        padding: 8px 12px;
        background: #fff;
        border-bottom: 1px solid #e2e8f0;
      }
      .ac-sheet-search-input {
        width: 100%;
        padding: 0.55rem max(40px, 2.5rem) 0.55rem 0.75rem;
        border: 1px solid #94a3b8;
        border-radius: 9px;
        font-size: 1rem;
        background: #f8fafc;
        color: var(--text);
        -webkit-appearance: none;
        appearance: none;
      }
      .ac-sheet-search-input:focus {
        background: #fff;
        border-color: var(--primary);
        box-shadow: 0 0 0 2px rgba(11, 110, 79, 0.16);
        outline: none;
      }
      .ac-sheet-clear-btn {
        position: absolute;
        right: 16px;
        top: 50%;
        transform: translateY(-50%);
        width: max(28px, 1.75rem);
        height: max(28px, 1.75rem);
        border: none;
        border-radius: 999px;
        background: #e2e8f0;
        color: #334155;
        font-size: 0.92rem;
        font-weight: 700;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
      }
      .ac-sheet-clear-btn.hidden { display: none; }
      .ac-sheet-body {
        padding-bottom: max(8px, env(safe-area-inset-bottom));
      }
      .ac-dropdown.is-sheet-open .ac-item {
        padding: 10px 12px;
        min-height: 44px;
      }
      .ac-dropdown.is-sheet-open .ac-pin-btn {
        width: max(34px, 2.1rem);
        height: max(34px, 2.1rem);
        font-size: 0.9rem;
      }
      .ac-dropdown.is-sheet-open .ac-item.ac-exact::after {
        right: max(50px, 3rem);
      }
      .ac-dropdown.is-sheet-open .ac-section-head {
        flex-wrap: wrap;
        padding: 7px 12px;
        font-size: 0.76rem;
      }
      .ac-dropdown.is-sheet-open .ac-quick-chip-select {
        padding: 6px 8px 6px 10px;
        font-size: 0.82rem;
        flex-wrap: wrap;
      }
      .ac-dropdown.is-sheet-open .ac-quick-chip-pin {
        padding: 0 9px 0 8px;
        font-size: 0.8rem;
      }
      .ac-dropdown.is-sheet-open .ac-footer {
        padding: 11px 12px;
        font-size: 0.84rem;
      }

      .kana-picker.is-sheet-open {
        position: fixed;
        left: 8px;
        right: 8px;
        top: 8px;
        bottom: auto;
        margin-top: 0;
        z-index: 3000;
        display: block;
        max-height: calc(100dvh - 16px - env(safe-area-inset-bottom));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        border-radius: 14px;
        border: 1px solid #b7d8ca;
        background: #f8fbf9;
        padding: 12px 12px max(12px, env(safe-area-inset-bottom));
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.34);
      }
      .kana-picker.is-sheet-open .kana-picker-head { margin-bottom: 8px; }
      .kana-picker.is-sheet-open .kana-picker-title { font-size: 0.84rem; }
      .kana-picker.is-sheet-open .kana-picker-close { padding: 5px 10px; font-size: 0.78rem; border-radius: 8px; }
      .kana-picker.is-sheet-open .kana-rows {
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 2.6rem), 1fr));
        gap: 5px;
        margin-bottom: 8px;
      }
      .kana-picker.is-sheet-open .kana-row-btn { padding: 8px 2px; font-size: 0.88rem; }
      .kana-picker.is-sheet-open .kana-chars { gap: 5px; margin-bottom: 8px; }
      .kana-picker.is-sheet-open .kana-char-btn { padding: 5px 11px; font-size: 0.8rem; }
      .kana-picker.is-sheet-open .kana-stations {
        max-height: none;
        overflow-y: visible;
        align-content: flex-start;
        gap: 6px;
      }
      .kana-picker.is-sheet-open .kana-st-btn { padding: 6px 11px; font-size: 0.84rem; }
    }

    /* Kana picker swipe & step navigation */
    .kana-priority-title {
      display: inline-flex;
      align-items: center;
      gap: 3px 4px;
      flex-wrap: wrap;
    }
    .kana-priority-legend {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      white-space: nowrap;
    }
    .kana-priority-sep {
      color: #64748b;
      font-weight: 600;
    }
    .kana-priority-note {
      font-size: 0.67rem;
      font-weight: 600;
      color: #3d5a4c;
    }
    .kana-priority-tag.is-active-line,
    .kana-priority-tag.is-fav-line {
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }
    .kana-priority-tag.is-active-line {
      background: #dcfce7;
      color: #166534;
      border: 1px solid #a7f3d0;
    }
    .kana-priority-tag.is-fav-line {
      background: #f6f3ea;
      color: #524630;
      border: 1px solid #ded5bd;
    }
    .kana-priority-tag.is-active-line.is-fav-line {
      background: #f6f3ea;
      color: #074f38;
      border: 1.5px solid #0b6e4f;
      font-weight: 800;
      box-shadow: 0 0 0 0.5px rgba(11, 110, 79, 0.14);
    }
    .ac-section-badge.is-rm {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 1px 6px;
      background: #0b6e4f;
      color: #fff;
      white-space: nowrap;
    }
    .ac-section-badge.is-fav {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 1px 6px;
      background: #f6f3ea;
      color: #524630;
      border: 1px solid #ded5bd;
      white-space: nowrap;
    }
    .ac-section-badge.is-rm.is-fav {
      background: #f6f3ea;
      color: #074f38;
      border: 2px solid #0b6e4f;
      padding: 0 6px;
    }
    .kana-swipe-nav {
      container-type: inline-size;
      padding: 0;
      margin-bottom: 7px;
      border-radius: 9px;
      background: #fff;
      border: 1px solid #b8c9c1;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
      overflow: hidden;
    }
    .kana-swipe-nav-grid {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "prev status next";
      align-items: stretch;
      gap: 0;
    }
    .kana-step-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 2px;
      min-height: max(38px, 2.25rem);
      padding: 4px 9px;
      border: none;
      border-radius: 0;
      background: #f3f8f5;
      color: var(--primary-dark);
      font-size: 0.78rem;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
      max-width: 100%;
      transition: background 0.12s ease;
    }
    .kana-step-prev {
      grid-area: prev;
      justify-self: stretch;
      border-right: 1px solid #d5e2dc;
    }
    .kana-step-next {
      grid-area: next;
      justify-self: stretch;
      border-left: 1px solid #d5e2dc;
    }
    .kana-step-btn:hover,
    .kana-step-btn:active { background: #e1f2e9; }
    .kana-step-btn:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
    .kana-swipe-status {
      position: relative;
      grid-area: status;
      justify-self: stretch;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 1px 5px;
      min-height: max(38px, 2.25rem);
      padding: 5px 8px 15px;
      background: #fff;
      font-size: 0.8rem;
      color: #0f172a;
      text-align: center;
      min-width: 0;
      max-width: 100%;
    }
    .kana-swipe-status::before {
      content: '';
      position: absolute;
      left: 8px;
      right: 8px;
      bottom: 4px;
      height: 7px;
      background: var(--nav-stripe-color, var(--primary));
      clip-path: polygon(0 50%, 7px 0, calc(100% - 7px) 0, 100% 50%, calc(100% - 7px) 100%, 7px 100%);
      filter: drop-shadow(0 0 0.5px rgba(15, 23, 42, 0.35));
    }
    .kana-swipe-status::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: 5px;
      width: 11px;
      height: 5px;
      border-radius: 1.5px;
      background: #fff;
      box-shadow: 0 0 0 0.75px rgba(15, 23, 42, 0.24);
      transform: translateX(-50%);
    }
    .kana-swipe-status-main {
      display: inline-flex;
      align-items: baseline;
      gap: 1px;
      white-space: nowrap;
    }
    .kana-swipe-status strong { font-weight: 800; color: #0f172a; letter-spacing: 0.03em; }
    .kana-swipe-status small { font-size: 0.7rem; color: #3d5a4c; font-weight: 600; }
    .kana-swipe-hint {
      display: none;
      font-size: 0.62rem;
      font-weight: 700;
      color: #2f5544;
      background: #f1f7f4;
      border: 1px solid #c5dad0;
      border-radius: 999px;
      padding: 0 5px;
      line-height: 1.45;
      white-space: nowrap;
    }
    @container (max-width: 15.6rem) {
      .kana-swipe-nav-grid {
        grid-template-columns: 1fr 1fr;
        grid-template-areas:
          "status status"
          "prev next";
        gap: 0;
      }
      .kana-swipe-nav-grid .kana-swipe-status {
        width: 100%;
        padding: 6px 10px 16px;
        border-bottom: 1px solid #d5e2dc;
      }
      .kana-step-prev { border-right: 1px solid #d5e2dc; }
      .kana-step-next { border-left: none; }
      .kana-step-prev,
      .kana-step-next {
        min-height: max(36px, 2.1rem);
        width: 100%;
      }
    }
    @keyframes kanaSlideNext {
      from { opacity: 0.35; transform: translateX(18px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes kanaSlidePrev {
      from { opacity: 0.35; transform: translateX(-18px); }
      to { opacity: 1; transform: translateX(0); }
    }
    .kana-swipe-body.is-slide-next { animation: kanaSlideNext 0.16s ease-out; }
    .kana-swipe-body.is-slide-prev { animation: kanaSlidePrev 0.16s ease-out; }
    @media (prefers-reduced-motion: reduce) {
      .kana-swipe-body.is-slide-next,
      .kana-swipe-body.is-slide-prev { animation: none; }
    }
    @media (max-width: 640px), (pointer: coarse) {
      .kana-swipe-hint { display: inline-block; }
      .kana-swipe-nav,
      .kana-swipe-body { touch-action: pan-y; }
      .kana-step-btn {
        min-height: max(38px, 2.2rem);
        padding: 4px 9px;
        font-size: 0.8rem;
      }
      .kana-swipe-status { min-height: max(38px, 2.2rem); }
    }

    /* Phase C: Tap target floor */
    @media (max-width: 640px), (pointer: coarse) {
      .kana-picker-close {
        min-height: max(32px, 1.9rem);
        padding: 4px 10px;
      }
    }

    .footer-meta-row { margin-top: 6px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; }
    .footer-privacy-link { background: transparent; border: 1px solid #cbd5e1; color: #334155; border-radius: 999px; padding: 4px 10px; font-size: 0.78rem; cursor: pointer; font-weight: 600; }
    .footer-privacy-link:hover { background: #f1f5f9; color: #0f172a; }
    .footer-telemetry-badge { display: inline-block; font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
    .footer-telemetry-badge.hidden { display: none; }
    .telemetry-modal { font-size: 0.88rem; line-height: 1.55; }
    .telemetry-lead { margin: 0 0 10px; color: #334155; }
    .telemetry-state-banner { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 8px 10px; font-weight: 700; font-size: 0.84rem; color: #0f172a; margin-bottom: 10px; }
    .telemetry-toggle-card { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; }
    .telemetry-toggle-label { display: flex; align-items: flex-start; gap: 8px; cursor: pointer; font-size: 0.88rem; color: #0f172a; }
    .telemetry-toggle-label input { margin-top: 3px; width: 16px; height: 16px; flex: 0 0 auto; }
    .telemetry-toggle-note { margin-top: 6px; font-size: 0.76rem; color: #475569; line-height: 1.45; }
    .telemetry-section { margin-bottom: 10px; }
    .telemetry-section h4 { margin: 0 0 4px; font-size: 0.86rem; color: #0f172a; }
    .telemetry-section ul { margin: 0; padding-left: 18px; color: #334155; font-size: 0.82rem; }
    .telemetry-section li { margin-bottom: 4px; }
    .telemetry-reset-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; margin-top: 8px; }
    .telemetry-anon-row { display: flex; align-items: center; gap: 6px; font-size: 0.8rem; color: #475569; margin-bottom: 8px; flex-wrap: wrap; }
    .telemetry-reset-btn { border: 1px solid #cbd5e1; background: #fff; color: #1e293b; border-radius: 8px; padding: 6px 10px; font-size: 0.8rem; font-weight: 700; cursor: pointer; }
    .telemetry-reset-btn:hover { background: #f1f5f9; }
`;
