export const ROUTEMAP_CSS = `
    .routemap-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 8px;
    }
    .routemap-title {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      font-size: 0.92rem;
      font-weight: 700;
      color: var(--primary-dark);
      margin: 0;
    }
    .target-toggle {
      display: inline-flex;
      border: 1px solid var(--border);
      border-radius: 7px;
      overflow: hidden;
    }
    .target-toggle button {
      border: none;
      background: #f4f7f5;
      color: var(--muted);
      font-size: 0.74rem;
      font-weight: 700;
      padding: 5px 10px;
      cursor: pointer;
    }
    .target-toggle button.active {
      background: var(--primary);
      color: #fff;
    }
    .routemap-track {
      margin-top: 10px;
      padding: 10px 10px 12px;
      background: #f8fbf9;
      border: 1px solid #dce6e1;
      border-radius: 8px;
      overflow: hidden;
    }
    .routemap-line-title {
      font-size: 0.8rem;
      font-weight: 700;
      margin-bottom: 6px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px 10px;
    }
    .routemap-line-heading {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .routemap-line-controls {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
      margin-left: auto;
    }
    .btn-fold-toggle.standby {
      opacity: 0.62;
    }
    .btn-fold-toggle.standby:hover {
      opacity: 1;
    }
    .routemap-viewport {
      position: relative;
    }
    .routemap-float-bar {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 6px;
      pointer-events: none;
      z-index: 12;
    }
    .routemap-float-left,
    .routemap-float-right {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .routemap-float-right {
      margin-left: auto;
    }
    .routemap-float-bar button {
      pointer-events: auto;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14);
      backdrop-filter: blur(4px);
    }
    .routemap-scroller {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      padding-top: 2px;
    }
    .routemap-scroller.has-float-controls {
      padding-top: 28px;
    }
    .station-nodes {
      display: flex;
      align-items: flex-start;
      gap: 0;
      min-width: max-content;
      padding-bottom: 4px;
    }
    .st-stop {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 68px;
      cursor: pointer;
      user-select: none;
      position: relative;
    }
    .st-rail-row {
      display: flex;
      align-items: center;
      width: 100%;
      height: 22px;
    }
    .st-rail-seg {
      flex: 1;
      height: 5px;
    }
    .st-rail-seg.empty {
      background: transparent !important;
      position: relative;
    }
    .st-stop.is-endpoint-left .st-rail-seg.empty::after,
    .st-stop.is-endpoint-right .st-rail-seg.empty::before {
      content: '';
      position: absolute;
      top: 50%;
      width: 3px;
      height: 12px;
      border-radius: 2px;
      background: var(--line-color, #64748b);
      opacity: 0.55;
      transform: translateY(-50%);
    }
    .st-stop.is-endpoint-left .st-rail-seg.empty::after { right: 4px; }
    .st-stop.is-endpoint-right .st-rail-seg.empty::before { left: 4px; }
    .st-stop.selected-from {
      width: auto;
      min-width: 86px;
      max-width: 118px;
      padding: 0 3px;
    }
    .st-stop.selected-from .st-circle {
      width: 16px;
      height: 16px;
      box-shadow: 0 0 0 3px rgba(11, 110, 79, 0.22);
    }
    .st-origin-board {
      margin-top: 4px;
      min-width: 76px;
      max-width: 112px;
      border-radius: 7px;
      border: 1.5px solid var(--primary);
      background: #ffffff;
      box-shadow: 0 2px 7px rgba(11, 110, 79, 0.16);
      overflow: hidden;
      text-align: center;
    }
    .st-origin-badge {
      display: block;
      padding: 1px 4px;
      font-size: 0.58rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      background: var(--primary);
      color: #ffffff;
      line-height: 1.3;
    }
    .st-origin-name {
      padding: 2px 6px 3px;
      font-size: 0.82rem;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .st-origin-stripe {
      height: 5px;
      background: var(--line-color, #0b6e4f);
    }
    .st-virtual-origin-wrap {
      display: inline-flex;
      align-items: flex-start;
      flex-shrink: 0;
      user-select: none;
    }
    .station-nodes.has-zone-window > .st-virtual-origin-wrap {
      padding-top: 22px;
    }
    .st-virtual-origin-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 84px;
      max-width: 116px;
      padding: 0 2px;
      border: none;
      background: transparent;
      cursor: pointer;
      font: inherit;
    }
    .st-virtual-origin-btn:hover .st-origin-board {
      transform: translateY(-1px);
      box-shadow: 0 3px 9px rgba(11, 110, 79, 0.24);
    }
    .st-virtual-origin-btn .st-origin-board {
      border-style: dashed;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    .st-virtual-origin-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: var(--primary);
      border: 3px solid var(--primary-dark);
      box-shadow: 0 0 0 3px rgba(11, 110, 79, 0.18);
      z-index: 2;
      flex-shrink: 0;
    }
    .st-virtual-rail-dash {
      flex: 1;
      height: 0;
      border-top: 3px dashed #0b6e4f;
      opacity: 0.72;
    }
    .st-virtual-rail-dash.empty {
      border-top-color: transparent;
    }
    .st-virtual-conn {
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 58px;
      max-width: 92px;
      flex-shrink: 0;
    }
    .st-virtual-conn-rail {
      display: flex;
      align-items: center;
      width: 100%;
      height: 22px;
    }
    .st-virtual-conn-line {
      flex: 1;
      height: 0;
      border-top: 3px dashed #0b6e4f;
      opacity: 0.75;
    }
    .st-virtual-conn-arrow {
      font-size: 0.72rem;
      font-weight: 800;
      color: #0b6e4f;
      line-height: 1;
      padding: 0 1px;
    }
    .st-virtual-via {
      margin-top: 4px;
      padding: 1px 6px;
      border-radius: 999px;
      background: #e8f5ee;
      border: 1px dashed #68b596;
      color: #0b6e4f;
      font-size: 0.62rem;
      font-weight: 700;
      white-space: nowrap;
      max-width: 88px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .st-stop.is-transfer-anchor .st-circle {
      box-shadow: 0 0 0 3px rgba(11, 110, 79, 0.2);
    }
    .st-xfer-anchor-badge {
      margin-top: 2px;
      padding: 0 5px;
      border-radius: 999px;
      background: #e8f5ee;
      border: 1px solid #9ad3b8;
      color: #0b6e4f;
      font-size: 0.58rem;
      font-weight: 800;
      line-height: 1.35;
      white-space: nowrap;
    }
    .st-circle {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #ffffff;
      border: 3px solid #0b6e4f;
      z-index: 2;
      transition: transform 0.12s ease;
    }
    .st-stop:hover .st-circle { transform: scale(1.25); }
    .st-stop.selected-from .st-circle {
      background: var(--primary);
      border-color: var(--primary-dark);
      transform: scale(1.3);
    }
    .st-stop.selected-to .st-circle {
      background: var(--accent);
      border-color: #9a4706;
      transform: scale(1.3);
    }
    .st-label {
      margin-top: 5px;
      font-size: 0.74rem;
      font-weight: 700;
      text-align: center;
      line-height: 1.2;
      color: var(--text);
      word-break: keep-all;
    }
    .st-stop.selected-from .st-label {
      color: var(--primary);
      text-decoration: underline;
    }
    .st-stop.selected-to .st-label {
      color: var(--accent);
      text-decoration: underline;
    }
    .st-stop.selected-via .st-dot {
      background: #0b6e4f;
      border-color: #fff;
      box-shadow: 0 0 0 2px #0b6e4f;
    }
    .st-stop.selected-via .st-label {
      color: #0b6e4f;
      font-weight: 800;
      text-decoration: underline;
      text-decoration-style: dotted;
    }
    .st-xfer-dots {
      display: flex;
      gap: 2px;
      margin-top: 3px;
      height: 6px;
    }
    .st-xfer-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
    }

    /* Phase 2: Route selector grouping & same-fare visualization */
    .routemap-groups { display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px; }
    .routemap-primary-row { display: flex; flex-wrap: wrap; gap: 6px; }
    .routemap-area-details { border: 1px solid #dce6e1; border-radius: 8px; background: #f8fbf9; padding: 4px 8px; }
    .routemap-area-details > summary { font-size: 0.76rem; font-weight: 700; color: var(--primary-dark); cursor: pointer; list-style: none; display: flex; align-items: center; justify-content: space-between; user-select: none; }
    .routemap-area-details > summary::-webkit-details-marker { display: none; }
    .routemap-area-details > summary::after { content: '＋'; font-size: 0.8rem; color: var(--muted); }
    .routemap-area-details[open] > summary::after { content: '－'; }
    .routemap-area-details .chips { margin-top: 6px; }
    .routemap-area-details.area-zero { background: #f8fafc; border-color: #e2e8f0; }
    .routemap-area-details.area-zero > summary { color: #64748b; }
    .routemap-area-summary-main { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .routemap-area-hit-pill { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 999px; font-size: 0.68rem; font-weight: 800; background: #e8f5ee; color: #0b6e4f; border: 1px solid #9ad3b8; }
    .routemap-area-hit-pill.zero { background: #f1f5f9; color: #94a3b8; border-color: #e2e8f0; font-weight: 600; }
    .routemap-zero-details { margin-top: 6px; padding-top: 5px; border-top: 1px dashed #d5e2dc; }
    .routemap-zero-details > summary { font-size: 0.71rem; font-weight: 600; color: #64748b; cursor: pointer; list-style: none; display: inline-flex; align-items: center; gap: 4px; user-select: none; }
    .routemap-zero-details > summary::-webkit-details-marker { display: none; }
    .routemap-zero-details > summary::before { content: '▸'; font-size: 0.72rem; }
    .routemap-zero-details[open] > summary::before { content: '▾'; }
    .chip-line.chip-line-zero:not(.active) { background: #f8fafc; border-color: #e2e8f0; color: #94a3b8; }
    .chip-line.chip-line-zero:not(.active) .line-dot { opacity: 0.45; }
    .chip-line.chip-line-zero:not(.active):hover { background: #f1f5f9; color: #475569; border-color: #cbd5e1; }
    .line-hit-cnt { display: inline-flex; align-items: center; justify-content: center; min-width: 1.5em; min-height: 1.45em; padding: 0 0.35em; margin-left: 4px; border-radius: 999px; font-size: 0.66rem; font-weight: 800; background: #0b6e4f; color: #fff; line-height: 1; }
    .line-hit-cnt.zero { background: #e2e8f0; color: #64748b; font-weight: 600; }
    .chip-line.active .line-hit-cnt { background: rgba(255, 255, 255, 0.28); color: inherit; border: 1px solid currentColor; }
    .routemap-collapse-btn {
      min-height: 30px;
      padding: 4px 11px;
      font-size: 0.74rem;
      font-weight: 800;
      border-radius: 999px;
      border: 1.5px solid #0b6e4f;
      background: #e6f4ee;
      color: #074f38;
      cursor: pointer;
      white-space: nowrap;
      box-shadow: 0 1px 2px rgba(7, 79, 56, 0.14);
    }
    .routemap-collapse-btn:hover { border-color: #074f38; color: #053d2b; background: #d1ece0; }
    #routemap-panel.is-collapsed { border-left: 4px solid var(--rm-line-color, var(--primary)); padding-bottom: 10px; }
    #routemap-panel.is-collapsed .routemap-header { margin-bottom: 6px; cursor: pointer; }
    #routemap-panel.is-collapsed .routemap-collapse-btn { border-color: #0b6e4f; background: #0b6e4f; color: #ffffff; }
    #routemap-panel.is-collapsed .routemap-collapse-btn:hover { border-color: #074f38; background: #074f38; color: #ffffff; }
    #routemap-panel.is-collapsed #routemap-split-target { display: none; }
    .routemap-title-wrap { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; flex: 1 1 auto; }
    .routemap-header-near-select {
      max-width: min(220px, 100%);
      min-width: 132px;
      padding: 4px 8px;
      font-size: 0.74rem;
      font-weight: 700;
      border-radius: 7px;
      border: 1.5px solid var(--rm-line-color, #0b6e4f);
      background: #fff;
      color: #0f172a;
      cursor: pointer;
    }
    .routemap-header-near-select:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
    .routemap-header-near-select.hidden,
    #routemap-panel:not(.is-collapsed) .routemap-header-near-select { display: none; }
    .routemap-collapsed-bar { display: none; cursor: pointer; padding: 6px 9px 7px; border-radius: 8px; background: #f6faf8; border: 1px solid #d7e5de; transition: border-color 0.12s ease, background 0.12s ease; }
    .routemap-collapsed-bar:hover { border-color: var(--primary); background: #eff8f3; }
    .routemap-collapsed-bar:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
    #routemap-panel.is-collapsed .routemap-collapsed-bar { display: block; }
    .routemap-collapsed-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 0.76rem; color: #1e293b; }
    .routemap-collapsed-line { display: inline-flex; align-items: center; gap: 5px; font-weight: 800; color: #0f172a; }
    .routemap-collapsed-pill { font-size: 0.69rem; font-weight: 700; padding: 1px 7px; border-radius: 999px; background: #e8f5ee; color: #0b6e4f; white-space: nowrap; }
    .routemap-collapsed-pill.zero { background: #e2e8f0; color: #64748b; }
    .routemap-collapsed-pill.origin { background: #fff; border: 1px solid #cbd5e1; color: #334155; }
    .routemap-collapsed-hint { margin-left: auto; font-size: 0.68rem; color: var(--muted); white-space: nowrap; }
    /* 折りたたみバー下辺の薄い路線図装飾（不要時は display:none で解除可） */
    .routemap-mini-rail { position: relative; display: flex; align-items: center; justify-content: space-between; height: 10px; margin-top: 6px; padding: 0 12px; }
    .routemap-mini-rail::before { content: ''; position: absolute; left: 8px; right: 8px; top: 50%; height: 2px; border-radius: 2px; background: var(--rm-line-color, #0b6e4f); opacity: 0.28; transform: translateY(-50%); }
    .routemap-mini-dot { position: relative; z-index: 1; width: 6px; height: 6px; border-radius: 50%; background: #fff; border: 1.5px solid var(--rm-line-color, #0b6e4f); opacity: 0.52; }
    .routemap-mini-dot.is-origin { width: 8px; height: 8px; background: var(--rm-line-color, #0b6e4f); border-color: #fff; box-shadow: 0 0 0 1.5px var(--rm-line-color, #0b6e4f); opacity: 0.82; }
    .routemap-near-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 7px 9px; margin-bottom: 8px; border-radius: 8px; background: #eef7f3; border: 1px solid #b7d8ca; font-size: 0.74rem; }
    .routemap-near-bar.hidden { display: none; }
    .routemap-near-label { font-weight: 700; color: var(--primary-dark); white-space: nowrap; }
    .routemap-near-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; flex: 1 1 auto; }
    .routemap-near-chip { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; border: 1px solid #b7d8ca; background: #fff; color: #1e293b; font-size: 0.72rem; font-weight: 700; cursor: pointer; }
    .routemap-near-chip:hover { border-color: var(--primary); background: #f0fdf4; }
    .routemap-near-chip.active { background: var(--primary); border-color: var(--primary); color: #fff; }
    .routemap-near-sub { font-size: 0.65rem; font-weight: 600; opacity: 0.78; }
    .routemap-near-close { border: none; background: transparent; color: var(--muted); font-size: 0.8rem; font-weight: 800; cursor: pointer; padding: 2px 5px; margin-left: auto; border-radius: 4px; }
    .routemap-near-close:hover { background: rgba(15, 23, 42, 0.08); color: #0f172a; }
    .routemap-body.collapsed { display: none; }
    .routemap-saved-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 7px 9px; margin-bottom: 8px; border-radius: 8px; background: #f8fbf9; border: 1px solid #cfe3d8; font-size: 0.74rem; }
    .routemap-saved-label { font-weight: 800; color: var(--primary-dark); white-space: nowrap; }
    .routemap-saved-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; flex: 1 1 180px; min-width: 0; }
    .routemap-saved-empty { font-size: 0.7rem; color: var(--muted); }
    .routemap-saved-chip { display: inline-flex; align-items: center; border-radius: 999px; border: 1px solid #b7d8ca; background: #fff; overflow: hidden; }
    .routemap-saved-chip.active { border-color: var(--primary); background: var(--primary); color: #fff; }
    .routemap-saved-pick { display: inline-flex; align-items: center; gap: 4px; padding: 3px 7px 3px 9px; border: none; background: transparent; color: inherit; font-size: 0.72rem; font-weight: 700; cursor: pointer; }
    .routemap-saved-pick:hover { background: rgba(11, 110, 79, 0.08); }
    .routemap-saved-chip.active .routemap-saved-pick:hover { background: rgba(255, 255, 255, 0.14); }
    .routemap-saved-del { border: none; border-left: 1px solid rgba(15, 23, 42, 0.12); background: transparent; color: #64748b; padding: 3px 7px 3px 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer; line-height: 1.2; }
    .routemap-saved-del:hover { background: #fee2e2; color: #b91c1c; }
    .routemap-saved-chip.active .routemap-saved-del { border-left-color: rgba(255, 255, 255, 0.28); color: rgba(255, 255, 255, 0.9); }
    .routemap-saved-chip.active .routemap-saved-del:hover { background: rgba(185, 28, 28, 0.85); color: #fff; }
    .routemap-saved-add { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; max-width: 100%; }
    .routemap-saved-add-select { max-width: 185px; min-width: 120px; padding: 3px 7px; font-size: 0.72rem; font-weight: 600; border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; color: #0f172a; }
    .routemap-saved-add-btn { padding: 3px 9px; font-size: 0.72rem; font-weight: 700; border-radius: 6px; border: 1px solid var(--primary); background: var(--primary); color: #fff; cursor: pointer; white-space: nowrap; }
    .routemap-saved-add-btn:hover { background: var(--primary-dark); }
    .routemap-saved-add-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .routemap-near-item { display: inline-flex; align-items: center; border-radius: 999px; border: 1px solid #b7d8ca; background: #fff; overflow: hidden; }
    .routemap-near-item.active { border-color: var(--primary); background: var(--primary); color: #fff; }
    .routemap-near-item .routemap-near-chip { border: none; border-radius: 0; background: transparent; color: inherit; padding: 3px 7px 3px 9px; }
    .routemap-near-item .routemap-near-chip.active { background: transparent; }
    .routemap-near-save { border: none; border-left: 1px solid rgba(15, 23, 42, 0.12); background: transparent; color: var(--primary-dark); padding: 3px 7px 3px 6px; font-size: 0.7rem; font-weight: 800; cursor: pointer; white-space: nowrap; }
    .routemap-near-save:hover { background: #dcfce7; }
    .routemap-near-save.saved { color: #b45309; background: #fef3c7; }
    .routemap-near-item.active .routemap-near-save { border-left-color: rgba(255, 255, 255, 0.28); color: #fff; background: transparent; }
    .routemap-near-item.active .routemap-near-save.saved { color: #fde68a; background: rgba(0, 0, 0, 0.14); }
    .routemap-line-picker-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 6px 9px; margin-bottom: 8px; border-radius: 8px; background: #f4f8f6; border: 1px solid #d7e5de; }
    .routemap-line-picker-actions { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; flex-wrap: wrap; }
    .routemap-line-picker-actions .routemap-tabs-toggle { margin-left: 0; }
    .routemap-save-line-btn { display: inline-flex; align-items: center; gap: 3px; padding: 4px 9px; font-size: 0.72rem; font-weight: 700; border-radius: 999px; border: 1px solid #cbd5e1; background: #fff; color: #334155; cursor: pointer; white-space: nowrap; }
    .routemap-save-line-btn:hover { border-color: var(--primary); color: var(--primary-dark); background: #eef7f3; }
    .routemap-save-line-btn.saved { border-color: #d97706; background: #fffbeb; color: #92400e; }
    .routemap-line-picker-cur { display: inline-flex; align-items: center; gap: 6px; min-width: 0; font-size: 0.8rem; font-weight: 700; color: #0f172a; flex-wrap: wrap; }
    .routemap-line-picker-meta { font-size: 0.7rem; font-weight: 700; padding: 1px 7px; border-radius: 999px; background: #e8f5ee; color: #0b6e4f; white-space: nowrap; }
    .routemap-line-picker-meta.zero { background: #e2e8f0; color: #64748b; }
    .routemap-tabs-toggle { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; font-size: 0.74rem; font-weight: 700; border-radius: 999px; border: 1px solid #0b6e4f; background: #fff; color: #0b6e4f; cursor: pointer; white-space: nowrap; margin-left: auto; }
    .routemap-tabs-toggle:hover { background: #e8f5ee; }
    .routemap-tabs-toggle[aria-expanded="true"] { background: #0b6e4f; color: #fff; }
    .routemap-groups.collapsed { display: none; }
    .chip-line-stack { display: inline-flex; flex-direction: column; align-items: flex-start; line-height: 1.15; }
    .chip-line-sub { font-size: 0.61rem; font-weight: 600; opacity: 0.82; letter-spacing: 0.01em; }
    .reachable-results-head {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: start;
      gap: 8px 12px;
      margin-bottom: 8px;
    }
    .reachable-results-head h3 {
      margin: 0;
      min-width: 0;
      line-height: 1.55;
      overflow-wrap: anywhere;
    }
    .reachable-head-controls {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
      align-self: start;
      justify-self: end;
      min-width: 0;
      max-width: 100%;
      flex-shrink: 0;
    }
    .result-fare-inline-ctl {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      max-width: 100%;
      vertical-align: middle;
    }
    .result-fare-select {
      min-width: 0;
      max-width: calc(100% - 56px);
    }
    @media (max-width: 640px) {
      .reachable-results-head {
        grid-template-columns: minmax(0, 1fr);
        gap: 6px;
      }
      .reachable-head-controls {
        width: 100%;
        justify-content: flex-end;
      }
    }
    .suica-seg-group { display: inline-flex; flex-wrap: wrap; align-items: center; max-width: 100%; padding: 2px; border-radius: 12px; background: #eef2f6; border: 1px solid #cbd5e1; gap: 2px; }
    .suica-seg-btn { border: none; background: transparent; color: #475569; font-size: 0.72rem; font-weight: 700; padding: 4px 10px; border-radius: 9px; cursor: pointer; white-space: normal; text-align: center; transition: background 0.12s ease, color 0.12s ease; }
    .suica-seg-btn:hover { color: #0f172a; }
    .suica-seg-btn.active { background: #0b6e4f; color: #fff; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12); }
    .routemap-zone-select {
      max-width: 100%;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1.5px solid #cbd5e1;
      background: #f8fafc;
      color: #334155;
      font-size: 0.72rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      vertical-align: middle;
    }
    .routemap-zone-select.is-active {
      border-color: var(--zone-accent, #7c2ae8);
      background: var(--zone-accent, #7c2ae8);
      color: #fff;
    }
    .routemap-zone-select.is-zero {
      border-color: #94a3b8;
      background: #e2e8f0;
      color: #334155;
    }
    .routemap-zone-select optgroup {
      background: #fff;
      color: #475569;
      font-weight: 700;
    }
    .routemap-zone-select option {
      background: #fff;
      color: #0f172a;
      font-weight: 600;
    }
    .routemap-other-hits {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 6px 0 4px;
      padding: 5px 8px;
      border-radius: 8px;
      background: #f4f9f6;
      border: 1px dashed #b7d8ca;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
    }
    .routemap-other-hits.hidden { display: none; }
    .routemap-other-hits-label {
      flex: 0 0 auto;
      font-size: 0.7rem;
      font-weight: 700;
      color: #475569;
      white-space: nowrap;
    }
    .routemap-other-hit-btn {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #fff;
      color: #1e293b;
      font-size: 0.72rem;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
    }
    .routemap-other-hit-btn:hover {
      border-color: var(--primary);
      background: #eef7f3;
      color: var(--primary-dark);
    }
    .routemap-other-hit-cnt {
      font-size: 0.66rem;
      font-weight: 800;
      color: #0b6e4f;
      font-variant-numeric: tabular-nums;
    }

    .routemap-actions { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .btn-near-line { padding: 4px 9px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #b7d8ca; background: #eef7f3; color: var(--primary-dark); cursor: pointer; }
    .btn-near-line:hover { background: #dcf0e6; }
    .freq-origins-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 6px; font-size: 0.74rem; }
    .freq-origins-label { color: var(--muted); font-weight: 700; white-space: nowrap; }
    .btn-pin-origin { padding: 3px 9px; font-size: 0.72rem; font-weight: 700; border-radius: 999px; border: 1px solid #0b6e4f; background: #fff; color: #0b6e4f; cursor: pointer; white-space: nowrap; }
    .btn-pin-origin:hover:not(:disabled) { border-color: var(--primary); background: #eef7f3; color: var(--primary-dark); }
    .btn-pin-origin.pinned, .btn-pin-origin:disabled { border-color: #b7d8ca; background: #e8f5ee; color: #0b6e4f; cursor: default; opacity: 0.92; }
    .btn-pin-origin.is-limit { border-color: #f59e0b; background: #fffbeb; color: #92400e; }
    .btn-pin-origin.is-limit:hover { border-color: #d97706; background: #fef3c7; color: #78350f; }
    .freq-origin-notice { flex-basis: 100%; font-size: 0.72rem; font-weight: 700; color: #92400e; background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px; padding: 3px 8px; }
    .chip-origin-pinned { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--primary); background: #e8f5ee; color: var(--primary-dark); font-weight: 700; }

    /* Route map complementary zone window & intermediate folding */
    #routemap-current-line-title { gap: 6px; }
    .btn-fold-toggle { padding: 2px 9px; font-size: 0.72rem; font-weight: 700; border-radius: 999px; border: 1px solid #94a3b8; background: #fff; color: #334155; cursor: pointer; }
    .btn-fold-toggle.active { border-color: var(--primary); background: #e8f5ee; color: var(--primary-dark); }
    .btn-fold-reset { padding: 2px 8px; font-size: 0.7rem; font-weight: 700; border-radius: 999px; border: 1px dashed #94a3b8; background: #fff; color: #475569; cursor: pointer; }
    .btn-fold-reset:hover { border-style: solid; border-color: var(--primary); color: var(--primary-dark); }
    .btn-back-origin { padding: 2px 9px; font-size: 0.72rem; font-weight: 800; border-radius: 999px; border: 1px solid var(--primary); background: #e8f5ee; color: var(--primary-dark); cursor: pointer; white-space: nowrap; }
    .btn-back-origin:hover { background: var(--primary); color: #fff; }
    #routemap-station-nodes.has-zone-window { padding-top: 22px; padding-bottom: 8px; align-items: flex-start; }
    .st-zone-window { position: relative; display: inline-flex; flex-direction: column; align-items: stretch; border: 2.5px solid var(--zone-accent, #7c2ae8); background: var(--zone-bg, rgba(124, 42, 232, 0.1)); border-radius: 14px; padding: 8px 6px 6px; margin: -10.5px 3px 0; box-shadow: 0 3px 10px var(--zone-shadow, rgba(124, 42, 232, 0.2)); min-width: 102px; flex-shrink: 0; }
    .st-zone-label { position: absolute; top: -11px; left: 50%; transform: translateX(-50%); background: var(--zone-accent, #7c2ae8); color: #fff; font-size: 0.67rem; font-weight: 800; padding: 1px 8px; border-radius: 999px; white-space: nowrap; letter-spacing: 0.02em; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18); pointer-events: none; }
    .st-zone-stops { display: inline-flex; align-items: flex-start; justify-content: center; }
    .st-zone-window .st-stop.same-fare .st-circle { background: #fff; border-color: var(--zone-accent, #7c2ae8) !important; box-shadow: 0 0 0 3px var(--zone-shadow, rgba(124, 42, 232, 0.22)); }
    .st-zone-window .st-stop.same-fare .st-label { color: #111827; background: rgba(255, 255, 255, 0.9); font-weight: 800; border-radius: 4px; padding: 1px 4px; }
    .st-zone-window .st-fare-tag { background: var(--zone-accent, #7c2ae8); color: #fff; border-color: var(--zone-accent, #7c2ae8); }
    .st-fold-pill { display: inline-flex; flex-direction: column; align-items: center; min-width: 2.5rem; max-width: 4.5rem; flex-shrink: 0; border: none; background: transparent; padding: 0; margin: 0; cursor: pointer; font: inherit; color: inherit; }
    .st-fold-pill .st-rail-row { width: 100%; }
    .st-fold-node { display: inline-flex; align-items: center; justify-content: center; min-width: 1.5em; min-height: 1.5em; padding: 0 0.2em; border-radius: 999px; border: 1.5px dashed #64748b; background: #f8fafc; color: #475569; font-size: 0.58rem; font-weight: 800; line-height: 1; flex-shrink: 0; }
    .st-fold-stack { margin-top: 3px; display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-width: 34px; padding: 3px 3px 2px; border-radius: 7px; border: 1.5px dashed #94a3b8; background: #f8fafc; color: #334155; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); }
    .st-fold-yen { font-size: 0.64rem; font-weight: 800; line-height: 1.05; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .st-fold-yen small { font-size: 0.52rem; font-weight: 700; }
    .st-fold-count { font-size: 0.56rem; font-weight: 700; line-height: 1.1; color: var(--muted); white-space: nowrap; }
    .st-fold-pill:hover .st-fold-node, .st-fold-pill:hover .st-fold-stack { border-style: solid; border-color: var(--primary); background: #eef7f3; color: var(--primary-dark); }
    .st-stop.beyond-fare { opacity: 0.94; }
    .st-fare-band { position: relative; display: inline-flex; flex-direction: column; align-items: stretch; border: 1.5px dashed #cbd5e1; background: rgba(248, 250, 252, 0.72); border-radius: 12px; padding: 9px 4px 5px; margin: -10.5px 2px 0; flex-shrink: 0; }
    .st-fare-band:hover { border-color: #94a3b8; }
    .st-fare-band-btn { position: absolute; top: -10px; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 3px; border: 1px solid #cbd5e1; background: #fff; color: #475569; font-size: 0.64rem; font-weight: 700; padding: 1px 7px; border-radius: 999px; white-space: nowrap; cursor: pointer; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06); }
    .st-fare-band-btn:hover { border-color: var(--primary); background: #eef7f3; color: var(--primary-dark); }
    .st-fare-band-stops { display: inline-flex; align-items: flex-start; justify-content: center; }
    .st-stop.pending-pick .st-circle { background: #eff6ff; border-color: #2563eb !important; box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.24); transform: scale(1.12); }
    .st-stop.pending-pick .st-label { color: #1d4ed8; background: #dbeafe; border-radius: 4px; padding: 1px 5px; font-weight: 800; }
    .routemap-action-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: 8px; padding: 8px 10px; border-radius: 10px; border: 1.5px solid #93c5fd; background: #eff6ff; font-size: 0.78rem; color: #1e293b; }
    .routemap-action-bar.undo-only { border-color: #cbd5e1; background: #f8fafc; }
    .routemap-action-info { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; font-weight: 700; min-width: 0; }
    .routemap-action-fare { font-size: 0.73rem; font-weight: 600; color: #334155; background: #fff; border: 1px solid #cbd5e1; border-radius: 999px; padding: 1px 7px; white-space: nowrap; }
    .routemap-action-btns { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .rm-act-btn { padding: 5px 10px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #1e293b; font-size: 0.74rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .rm-act-btn:hover:not(:disabled) { border-color: var(--primary); background: #eef7f3; color: var(--primary-dark); }
    .rm-act-btn.primary { border-color: var(--primary); background: var(--primary); color: #fff; }
    .rm-act-btn.primary:hover:not(:disabled) { background: var(--primary-dark); color: #fff; }
    .rm-act-btn.goal { border-color: #15803d; background: #f0fdf4; color: #14532d; }
    .rm-act-btn.goal:hover:not(:disabled) { border-color: #15803d; background: #15803d; color: #fff; }
    .rm-act-btn.goal.is-active { border-color: #15803d; background: #15803d; color: #fff; }
    .rm-act-btn.goal.is-active:hover:not(:disabled) { background: #166534; border-color: #166534; color: #fff; }
    .badge-goal { background: #dcfce7; color: #14532d; border: 1px solid #86efac; }
    .st-goal-badge { margin-top: 2px; font-size: 0.63rem; font-weight: 800; color: #14532d; background: #dcfce7; border: 1px solid #22c55e; border-radius: 999px; padding: 0 5px; line-height: 1.35; white-space: nowrap; }
    .st-stop.is-goal-stop .st-circle { background: #dcfce7; border-color: #15803d !important; box-shadow: 0 0 0 3px rgba(21, 128, 61, 0.25); }
    .rm-act-btn.undo { border-color: #94a3b8; background: #fff; color: #334155; }
    .rm-act-btn.close { padding: 4px 8px; border-color: transparent; background: transparent; color: #64748b; font-size: 0.86rem; }
    .rm-act-btn.close:hover { background: rgba(15, 23, 42, 0.06); color: #0f172a; }
    .rm-act-btn:disabled { opacity: 0.55; cursor: wait; }
    .st-stop.same-fare .st-circle { background: #fef3c7; border-color: #d97706 !important; box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.25); }
    .st-stop.same-fare .st-label { color: #92400e; background: #fef3c7; border-radius: 4px; padding: 1px 4px; }
    .st-fare-tag { margin-top: 2px; font-size: 0.65rem; font-weight: 700; color: #92400e; background: #fef3c7; border: 1px solid #fcd34d; border-radius: 999px; padding: 0 4px; line-height: 1.3; }
    .st-stop.dim-fare { opacity: 0.55; }


    /* Route map prev/next line buttons */
    .routemap-line-step-group {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      max-width: 100%;
    }
    .routemap-line-step-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: max(30px, 1.85rem);
      min-height: max(28px, 1.75rem);
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid #86c5a8;
      background: #fff;
      color: #0b6e4f;
      font-size: 0.9rem;
      font-weight: 800;
      line-height: 1;
      cursor: pointer;
    }
    .routemap-line-step-btn:hover:not(:disabled) {
      background: #e8f5ee;
      border-color: #0b6e4f;
    }
    .routemap-line-step-btn:disabled {
      opacity: 0.36;
      cursor: not-allowed;
      border-color: #cbd5e1;
      color: #94a3b8;
    }
    @media (max-width: 640px) {
      .routemap-line-step-btn {
        min-width: max(34px, 2rem);
        min-height: max(32px, 1.9rem);
      }
    }

    /* Phase A/B/C: Ekimei signboard line picker, zone stepper, unified fav/near bars & tap targets */
    .routemap-line-picker-bar {
      container-type: inline-size;
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 0;
      padding: 0;
      margin-bottom: 8px;
      border-radius: 9px;
      background: #fff;
      border: 1px solid #b8c9c1;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
      overflow: hidden;
    }
    .routemap-line-picker-grid {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "prev status next";
      align-items: stretch;
      gap: 0;
      border-bottom: 1px solid #d5e2dc;
    }
    .routemap-line-step-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 2px;
      min-height: max(38px, 2.25rem);
      padding: 4px 10px;
      border: none;
      border-radius: 0;
      background: #f3f8f5;
      color: var(--primary-dark);
      font-size: 0.78rem;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.12s ease;
    }
    .routemap-line-step-prev {
      grid-area: prev;
      justify-self: stretch;
      border-right: 1px solid #d5e2dc;
    }
    .routemap-line-step-next {
      grid-area: next;
      justify-self: stretch;
      border-left: 1px solid #d5e2dc;
    }
    .routemap-line-step-btn:hover:not(:disabled),
    .routemap-line-step-btn:active:not(:disabled) {
      background: #e1f2e9;
    }
    .routemap-line-step-btn:disabled {
      opacity: 0.38;
      cursor: not-allowed;
    }
    .routemap-line-step-btn:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: -2px;
    }
    .routemap-line-picker-cur {
      position: relative;
      grid-area: status;
      justify-self: stretch;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 2px 6px;
      min-height: max(38px, 2.25rem);
      min-width: 0;
      padding: 6px 9px 15px;
      background: #fff;
      font-size: 0.84rem;
      font-weight: 800;
      color: #0f172a;
      text-align: center;
    }
    .routemap-line-picker-cur::before {
      content: '';
      position: absolute;
      left: 8px;
      right: 8px;
      bottom: 4px;
      height: 7px;
      background: var(--rm-line-color, var(--primary));
      clip-path: polygon(0 50%, 7px 0, calc(100% - 7px) 0, 100% 50%, calc(100% - 7px) 100%, 7px 100%);
      filter: drop-shadow(0 0 0.5px rgba(15, 23, 42, 0.35));
    }
    .routemap-line-picker-cur::after {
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
    .routemap-line-picker-meta {
      font-size: 0.69rem;
      font-weight: 700;
      padding: 1px 7px;
      border-radius: 999px;
      background: #e8f5ee;
      color: #0b6e4f;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .routemap-line-picker-meta.zero {
      background: #e2e8f0;
      color: #475569;
    }
    .routemap-line-picker-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: stretch;
      gap: 0;
      margin-left: 0;
      width: 100%;
    }
    .routemap-save-line-btn,
    .routemap-line-picker-actions .routemap-tabs-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      width: 100%;
      min-height: max(38px, 2.25rem);
      padding: 5px 8px;
      margin-left: 0;
      border: none;
      border-radius: 0;
      font-size: 0.75rem;
      font-weight: 800;
      line-height: 1.2;
      white-space: normal;
      text-align: center;
      cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease;
    }
    .routemap-save-line-btn {
      background: #f8fbf9;
      color: #334155;
      border-right: 1px solid #d5e2dc;
    }
    .routemap-save-line-btn:hover {
      background: #eef7f3;
      color: var(--primary-dark);
    }
    .routemap-save-line-btn.saved {
      background: #f6f3ea;
      color: #074f38;
      border: 2px solid #0b6e4f;
      padding: 3px 6px;
      z-index: 1;
    }
    .routemap-save-line-btn.saved:hover {
      background: #efeadd;
    }
    .routemap-line-picker-actions .routemap-tabs-toggle {
      background: #fff;
      color: #0b6e4f;
    }
    .routemap-line-picker-actions .routemap-tabs-toggle:hover {
      background: #e8f5ee;
    }
    .routemap-line-picker-actions .routemap-tabs-toggle[aria-expanded="true"] {
      background: #0b6e4f;
      color: #fff;
    }
    .routemap-save-line-btn:focus-visible,
    .routemap-line-picker-actions .routemap-tabs-toggle:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: -2px;
      z-index: 2;
    }
    @container (max-width: 19.5rem) {
      .routemap-line-picker-grid {
        grid-template-columns: 1fr 1fr;
        grid-template-areas:
          "status status"
          "prev next";
      }
      .routemap-line-picker-grid .routemap-line-picker-cur {
        width: 100%;
        padding: 6px 10px 16px;
        border-bottom: 1px solid #d5e2dc;
      }
      .routemap-line-step-prev {
        border-right: 1px solid #d5e2dc;
      }
      .routemap-line-step-next {
        border-left: none;
      }
      .routemap-line-step-btn {
        min-height: max(36px, 2.1rem);
        width: 100%;
      }
    }

    /* Phase B: Zone mini stepper (no signboard stripe) */
    .routemap-zone-stepper {
      display: inline-flex;
      align-items: stretch;
      max-width: 100%;
      min-height: max(36px, 2.1rem);
      border-radius: 9px;
      border: 1.5px solid #cbd5e1;
      background: #f8fafc;
      overflow: hidden;
      vertical-align: middle;
    }
    .routemap-zone-stepper.is-active {
      border-color: var(--zone-accent, #7c2ae8);
      background: #fff;
    }
    .routemap-zone-stepper.is-zero {
      border-color: #94a3b8;
      background: #e2e8f0;
    }
    .routemap-zone-step-btn {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: max(32px, 1.95rem);
      min-height: max(34px, 2rem);
      padding: 0 6px;
      border: none;
      background: #f3f8f5;
      color: var(--primary-dark);
      font-size: 0.95rem;
      font-weight: 800;
      line-height: 1;
      cursor: pointer;
      transition: background 0.12s ease;
    }
    .routemap-zone-step-prev {
      border-right: 1px solid rgba(15, 23, 42, 0.14);
    }
    .routemap-zone-step-next {
      border-left: 1px solid rgba(15, 23, 42, 0.14);
    }
    .routemap-zone-step-btn:hover:not(:disabled) {
      background: #e1f2e9;
    }
    .routemap-zone-step-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .routemap-zone-step-btn:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: -2px;
    }
    .routemap-zone-stepper .routemap-zone-select {
      flex: 0 1 auto;
      min-width: 0;
      max-width: 100%;
      border: none;
      border-radius: 0;
      min-height: max(34px, 2rem);
      padding: 3px 8px;
      vertical-align: baseline;
    }
    .routemap-zone-stepper .routemap-zone-select:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: -2px;
    }

    /* Phase B: Unified saved & near line bars (champagne + deep green active) */
    .routemap-saved-label {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .routemap-saved-chip {
      border-color: #ded5bd;
      background: #f6f3ea;
      color: #524630;
      min-height: max(34px, 2.05rem);
    }
    .routemap-saved-chip.active {
      border: 2px solid #0b6e4f;
      background: #f6f3ea;
      color: #074f38;
      box-shadow: 0 1px 2px rgba(11, 110, 79, 0.12);
    }
    .routemap-saved-pick {
      min-height: max(32px, 1.95rem);
      padding: 4px 8px 4px 10px;
    }
    .routemap-saved-pick:hover {
      background: rgba(11, 110, 79, 0.08);
    }
    .routemap-saved-chip.active .routemap-saved-pick:hover {
      background: rgba(11, 110, 79, 0.08);
    }
    .routemap-saved-del {
      min-width: 2rem;
      min-height: max(32px, 1.95rem);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 3px 7px;
      border-left-color: rgba(82, 70, 48, 0.18);
      color: #6b5e46;
    }
    .routemap-saved-chip.active .routemap-saved-del {
      border-left-color: rgba(11, 110, 79, 0.28);
      color: #074f38;
    }
    .routemap-saved-chip.active .routemap-saved-del:hover {
      background: #fee2e2;
      color: #b91c1c;
    }
    .routemap-saved-add-select,
    .routemap-saved-add-btn {
      min-height: max(34px, 2rem);
    }
    .routemap-near-item {
      min-height: max(34px, 2.05rem);
    }
    .routemap-near-item.active.is-fav {
      border: 2px solid #0b6e4f;
      background: #f6f3ea;
      color: #074f38;
    }
    .routemap-near-item .routemap-near-chip {
      min-height: max(32px, 1.95rem);
      padding: 4px 8px 4px 10px;
    }
    .routemap-near-save {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 2.05rem;
      min-height: max(32px, 1.95rem);
      padding: 3px 7px;
    }
    .routemap-near-save.saved {
      background: #f6f3ea;
      color: #074f38;
    }
    .routemap-near-item.active.is-fav .routemap-near-save.saved {
      border-left-color: rgba(11, 110, 79, 0.28);
      background: rgba(11, 110, 79, 0.08);
      color: #074f38;
    }
    .routemap-near-close {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 32px;
      min-height: 32px;
    }

    /* Phase C: Tap target floor */
    @media (max-width: 640px), (pointer: coarse) {
      .routemap-other-hit-btn {
        min-height: max(34px, 2.05rem);
        padding: 4px 10px;
      }
      .routemap-collapse-btn,
      .btn-near-line {
        min-height: max(34px, 2rem);
      }
      .routemap-saved-chip,
      .routemap-near-item {
        min-height: max(36px, 2.15rem);
      }
      .routemap-saved-pick,
      .routemap-saved-del,
      .routemap-near-item .routemap-near-chip,
      .routemap-near-save {
        min-height: max(34px, 2.05rem);
      }
      .routemap-zone-stepper {
        min-height: max(38px, 2.2rem);
      }
      .routemap-zone-step-btn,
      .routemap-zone-stepper .routemap-zone-select {
        min-height: max(36px, 2.1rem);
      }
    }

    .st-rail-seg.is-paper-rail:not(.empty) {
      background: repeating-linear-gradient(
        90deg,
        #0284c7 0,
        #0284c7 5px,
        #e0f2fe 5px,
        #e0f2fe 9px
      ) !important;
      box-shadow: inset 0 1px 0 rgba(12, 74, 110, 0.28), inset 0 -1px 0 rgba(12, 74, 110, 0.28);
    }
    .st-stop.is-non-suica-stop .st-circle {
      background: #f0f9ff;
      border-style: dashed;
    }
    .st-stop.is-pass-only-stop .st-circle {
      background: #fff;
      box-shadow: 0 0 0 2px #7dd3fc;
    }
    .st-ic-boundary {
      display: inline-flex;
      align-items: center;
      margin-top: 2px;
      border-radius: 4px;
      overflow: hidden;
      border: 1px solid #cbd5e1;
      font-size: 0.56rem;
      font-weight: 800;
      line-height: 1.25;
      white-space: nowrap;
    }
    .st-ic-boundary .bnd-side { padding: 0 3px; }
    .st-ic-boundary .bnd-side.is-ic { background: #e8f5ee; color: #074f38; }
    .st-ic-boundary .bnd-side.is-paper { background: #e0f2fe; color: #0c4a6e; }
    .st-ic-boundary .bnd-sep { background: #fef3c7; color: #92400e; padding: 0 1px; font-weight: 700; }
    .st-ic-pass-tag {
      margin-top: 2px;
      padding: 0 3px;
      border-radius: 3px;
      background: #e0f2fe;
      color: #0c4a6e;
      border: 1px dashed #38bdf8;
      font-size: 0.52rem;
      font-weight: 700;
      line-height: 1.25;
      white-space: nowrap;
    }

`;
