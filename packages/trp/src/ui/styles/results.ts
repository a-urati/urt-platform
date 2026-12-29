export const RESULTS_CSS = `
    .result-item {
      border-top: 1px solid var(--border);
      padding: 12px 0;
    }
    .result-item:first-child { border-top: none; padding-top: 0; }
    .badge {
      display: inline-block;
      font-size: 0.7rem;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 4px;
      margin-right: 4px;
    }
    .badge-ok { background: var(--verified-bg); color: var(--verified-fg); }
    .badge-warn { background: var(--warn-bg); color: var(--warn-fg); }
    .badge-hit { background: #fdebd0; color: #a04000; }
    .badge-combo { background: #fbeee6; color: #b03a2e; }
    .badge-save { background: #e8f6f3; color: #0e6251; }
    .badge-suica-ok { background: #e8f5ee; color: #074f38; border: 1px solid #a7dfc0; }
    .badge-suica-ng { background: #fff1f0; color: #b42318; border: 1px solid #f5c2c0; }
    .badge-suica-paper { background: #e0f2fe; color: #0c4a6e; border: 1px dashed #0284c7; }
    .badge-suica-area { background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; }
    .timeline {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      margin: 7px 0;
      font-size: 0.88rem;
    }
    .st-node { font-weight: 700; }
    .st-via {
      background: #eef5f1;
      border: 1px solid #c5ddd1;
      padding: 1px 7px;
      border-radius: 6px;
      font-weight: 700;
      color: var(--primary-dark);
    }
    .leg-arrow {
      font-size: 0.78rem;
      color: var(--muted);
      padding: 1px 6px;
      border-radius: 4px;
      background: #f4f6f5;
    }
    .leg-arrow.hit {
      background: #fdebd0;
      color: #a04000;
      font-weight: 700;
      border: 1px solid #f5cba7;
    }
    .stamp-bar {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      margin-top: 4px;
      font-size: 0.72rem;
      color: var(--muted);
    }
    .stamp-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      border: 1px solid #b8c9c1;
      background: #f4f7f5;
      display: inline-block;
    }
    .stamp-dot.filled {
      background: var(--accent);
      border-color: #b85609;
    }
    .stamp-dot.goal {
      border-color: var(--primary);
      background: #d7efe5;
    }
    .meta {
      font-size: 0.78rem;
      color: var(--muted);
      margin-top: 3px;
    }
    .hidden { display: none; }
    footer {
      text-align: center;
      font-size: 0.75rem;
      color: var(--muted);
      padding: 16px;
    }

    .badge-danger { background: #fdecea; color: #b42318; border: 1px solid #f5c2c0; }
    .caution-banner { margin: 8px 0; padding: 8px 10px; border-radius: 8px; font-size: 0.75rem; line-height: 1.5; background: #fff7e6; border: 1px solid #ffd591; color: #874d00; }
    .caution-banner.danger { background: #fdecea; border-color: #f5c2c0; color: #912018; }
    .verify-inline-btn { margin-left: 8px; padding: 3px 9px; font-size: 0.69rem; font-weight: 600; border-radius: 999px; border: 1px solid #0b6e4f; background: #fff; color: #0b6e4f; cursor: pointer; vertical-align: middle; }
    .verify-inline-btn:hover { background: #e8f5ef; }
    .verify-inline-btn.warn { border-color: #d97706; color: #b45309; background: #fffbeb; }
    .verify-inline-btn.danger { border-color: #b42318; color: #b42318; background: #fef2f2; }
    .leg-hop {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      max-width: 100%;
    }
    .leg-conn {
      width: 7px;
      height: 1.5px;
      background: #cbd5e1;
      border-radius: 1px;
      flex: 0 0 auto;
      position: relative;
    }
    .leg-conn.is-arrow {
      width: 9px;
      margin-right: 2px;
    }
    .leg-conn.is-arrow::after {
      content: '';
      position: absolute;
      right: -1px;
      top: 50%;
      margin-top: -3.5px;
      border-top: 3.5px solid transparent;
      border-bottom: 3.5px solid transparent;
      border-left: 5px solid #94a3b8;
    }
    .leg-arrow-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2.5px 7px;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #0f172a;
      font-size: 0.77rem;
      font-weight: 700;
      line-height: 1.25;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
    }
    .leg-arrow-btn:hover { box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1); }
    .leg-arrow-btn.is-compact { padding: 1.5px 6px; font-size: 0.71rem; gap: 3px; }
    .leg-arrow-btn.is-ic {
      background: #f3faf6;
      color: #074f38;
      border: 1px solid #a7dfc0;
    }
    .leg-arrow-btn.is-ic:hover { background: #e3f4ea; border-color: #6ee7b7; }
    .leg-arrow-btn.hit {
      background: #fdebd0;
      color: #9a3412;
      border: 1px solid #f5cba7;
    }
    .leg-arrow-btn.hit:hover { background: #fbdcb0; }
    .leg-arrow-btn.non-suica {
      background: #e0f2fe;
      color: #0c4a6e;
      border: 1px dashed #0284c7;
    }
    .leg-arrow-btn.non-suica:hover { background: #bae6fd; }
    .leg-arrow-btn.area-cross {
      background: #fef3c7;
      color: #78350f;
      border: 1px solid #f59e0b;
    }
    .leg-arrow-btn.area-cross:hover { background: #fde68a; }
    .leg-arrow-btn.flagged {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #f87171;
    }
    .leg-ico {
      display: inline-flex;
      align-items: center;
      flex: 0 0 auto;
    }
    .leg-ico .ic-inline-ico { width: 13px; height: 10px; }
    .hide-fare-type-ico .leg-ico { display: none; }
    .leg-fare-val { font-variant-numeric: tabular-nums; }
    .leg-hit-ico { font-size: 0.72rem; line-height: 1; }
    .leg-sub-tag {
      padding: 0.5px 4px;
      border-radius: 3px;
      background: rgba(12, 74, 110, 0.1);
      font-size: 0.6rem;
      font-weight: 800;
      line-height: 1.15;
    }
    .leg-verify-dot {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 1.38em;
      height: 1.38em;
      padding: 0 0.22em;
      border-radius: 999px;
      font-size: 0.62rem;
      font-weight: 800;
      line-height: 1;
      flex: 0 0 auto;
    }
    .leg-verify-dot.ok { background: #d1fae5; color: #065f46; }
    .leg-verify-dot.warn { background: #fef3c7; color: #92400e; }
    .leg-verify-dot.ng { background: #fee2e2; color: #b91c1c; }

    .ekimei-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 10rem), 1fr)); gap: 8px; }
    @media (min-width: 640px) { .ekimei-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 12.5rem), 1fr)); } }
    .ekimei-board { display: flex; flex-direction: column; justify-content: space-between; border-radius: 9px; border: 1px solid #cbd5e1; background: #fff; overflow: hidden; cursor: pointer; transition: transform 0.1s ease, border-color 0.12s ease, box-shadow 0.12s ease; }
    .ekimei-board:hover { border-color: var(--primary); box-shadow: 0 2px 8px rgba(11, 110, 79, 0.12); transform: translateY(-1px); }
    .ekimei-board:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
    .ekimei-board.is-discrepancy { border-color: #fca5a5; background: #fffafa; }
    .ekimei-board.is-suica-ng { border-color: #fecaca; }
    .ekimei-board.is-exact2-relay { border-color: #34a87d; box-shadow: 0 0 0 1px rgba(11, 110, 79, 0.16); }
    .ekimei-exact2-row { padding: 3px 7px 4px; background: #ecf8f2; border-top: 1px solid #ccebd9; display: flex; align-items: center; justify-content: center; }
    .ekimei-exact2-row .ekimei-exact2-badge { display: inline-flex; align-items: center; gap: 3px; background: transparent; border: none; padding: 0; font-size: 0.68rem; font-weight: 800; color: #065f46; line-height: 1.25; white-space: nowrap; }
    .ekimei-top { display: flex; align-items: center; justify-content: flex-end; gap: 4px; min-height: 18px; padding: 4px 6px 0; }
    .ekimei-top-icons { display: inline-flex; align-items: center; gap: 4px; flex-wrap: nowrap; max-width: 100%; }
    .ekimei-dots { display: inline-flex; align-items: center; gap: 2.5px; flex-shrink: 0; }
    .ekimei-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; box-shadow: 0 0 0 1px rgba(15, 23, 42, 0.22); }
    .ekimei-verify-icon { display: inline-flex; align-items: center; justify-content: center; min-width: 1.55em; min-height: 1.55em; padding: 0.1em 0.35em; border-radius: 999px; font-size: 0.64rem; font-weight: 800; line-height: 1; white-space: nowrap; }
    .ekimei-verify-icon.ok { background: #e8f5ee; color: #0b6e4f; }
    .ekimei-verify-icon.warn { background: #fef3c7; color: #b45309; }
    .ekimei-verify-icon.ng { background: #fee2e2; color: #b91c1c; }
    .ekimei-suica-ng { padding: 0.1em 0.4em; border-radius: 4px; background: #fee2e2; color: #b91c1c; font-size: 0.62rem; font-weight: 800; line-height: 1.2; white-space: nowrap; }
    .ekimei-name { padding: 2px 8px 6px; text-align: center; font-size: 0.96rem; font-weight: 800; color: #0f172a; letter-spacing: 0.04em; line-height: 1.28; word-break: keep-all; overflow-wrap: anywhere; }
    .ekimei-stripe-wrap { padding: 0 7px; }
    .ekimei-stripe { display: flex; align-items: center; justify-content: center; height: 9px; background: var(--line-color, #0b6e4f); position: relative; border-radius: 2px; }
    .ekimei-stripe.dir-left { clip-path: polygon(8px 0, 100% 0, 100% 100%, 8px 100%, 0 50%); border-radius: 0 2px 2px 0; }
    .ekimei-stripe.dir-right { clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%); border-radius: 2px 0 0 2px; }
    .ekimei-stripe.dir-transfer { height: 7px; border-radius: 999px; opacity: 0.92; }
    .ekimei-stripe-mark { width: 11px; height: 5px; border-radius: 1.5px; background: #fff; opacity: 0.95; }
    .ekimei-stripe.dir-transfer .ekimei-stripe-mark { width: 6px; height: 4px; border-radius: 999px; }
    .ekimei-foot { display: flex; align-items: center; justify-content: space-between; gap: 3px 6px; flex-wrap: wrap; padding: 5px 7px 6px; margin-top: 4px; background: #f8fafc; border-top: 1px solid #eef2f6; }
    .ekimei-foot.dir-left { flex-direction: row-reverse; }
    .ekimei-origin { display: inline-flex; align-items: center; gap: 2px; font-size: 0.65rem; font-weight: 700; color: #334155; white-space: nowrap; min-width: 0; max-width: 100%; overflow: hidden; }
    .ekimei-origin-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ekimei-origin.is-xfer { color: #64748b; font-weight: 600; }
    .ekimei-meta-side { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 3px 5px; min-width: 0; max-width: 100%; }
    .ekimei-km { font-size: 0.64rem; font-weight: 700; color: #475569; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .ekimei-cat { font-size: 0.62rem; color: #64748b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 9.5em; min-width: 0; }
    .ekimei-foot .verify-inline-btn { margin-left: 0; flex-shrink: 0; padding: 1px 5px; font-size: 0.62rem; }

    .reachable-line-groups { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; }
    .reachable-line-group { border: 1px solid var(--border); border-radius: 10px; padding: 9px 11px; background: #fbfdfb; }
    .reachable-line-group.is-active-routemap { border: 1.5px solid #0b6e4f; background: #f2faf6; box-shadow: 0 2px 8px rgba(11, 110, 79, 0.08); }
    .reachable-rm-badge { display: inline-flex; align-items: center; gap: 3px; padding: 1px 7px; margin-right: 6px; border-radius: 999px; background: #0b6e4f; color: #fff; font-size: 0.66rem; font-weight: 800; vertical-align: middle; }
    .btn-active-line-only { padding: 2px 8px; border-radius: 999px; border: 1px solid #0b6e4f; background: #fff; color: #0b6e4f; font-size: 0.68rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .btn-active-line-only:hover { background: #e8f5ee; }
    .btn-active-line-only.active { background: #0b6e4f; color: #fff; }
    .reachable-line-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 7px; font-size: 0.84rem; font-weight: 700; color: var(--text); }
    .reachable-line-meta { display: inline-flex; align-items: center; gap: 6px; font-size: 0.72rem; font-weight: 600; color: var(--muted); }
    .xfer-hop-badge { display: inline-block; padding: 1px 7px; border-radius: 999px; font-size: 0.7rem; font-weight: 700; background: #eef5f1; color: var(--primary-dark); border: 1px solid #c5ddd1; }
    .xfer-hop-badge.hop-0 { background: #e8f5ee; color: #0b6e4f; border-color: #9ad3b8; }
    .xfer-hop-badge.hop-1 { background: #fef9ec; color: #92400e; border-color: #fcd34d; }


    /* Phase 2: Grouped equivalent split candidates */
    .split-alt-details { margin-top: 6px; font-size: 0.78rem; color: #334155; }
    .split-alt-details > summary { cursor: pointer; font-weight: 700; color: var(--primary-dark); }
    .split-alt-list { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
    .split-alt-chip { display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 999px; background: #eef5f1; border: 1px solid #c5ddd1; font-size: 0.74rem; color: #1f2d26; cursor: pointer; font-family: inherit; }
    .split-alt-chip:hover { border-color: var(--primary); background: #dff1e8; color: var(--primary-dark); }
    .split-dirty-banner { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; padding: 8px 10px; border-radius: 8px; border: 1px solid #f59e0b; background: #fffbeb; color: #92400e; font-size: 0.78rem; font-weight: 700; }
    .split-dirty-btn { border: 1px solid #d97706; background: #d97706; color: #fff; border-radius: 999px; padding: 4px 10px; font-size: 0.74rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .split-dirty-btn:hover { background: #b45309; border-color: #b45309; }
    #btn-s-search {
      transition: box-shadow 0.2s ease, background-color 0.15s ease;
    }
    #btn-s-search.is-dirty {
      box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.55), 0 0 10px rgba(245, 158, 11, 0.22);
    }
    #btn-s-search.is-dirty:focus-visible {
      outline: 2px solid #d97706;
      outline-offset: 2px;
    }
    @keyframes splitDirtyBtnPulse {
      0% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.62), 0 0 4px rgba(245, 158, 11, 0.18); }
      50% { box-shadow: 0 0 0 5px rgba(245, 158, 11, 0.18), 0 0 12px rgba(245, 158, 11, 0.28); }
      100% { box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.55), 0 0 10px rgba(245, 158, 11, 0.22); }
    }
    #btn-s-search.is-dirty-pulse {
      animation: splitDirtyBtnPulse 0.85s ease-out 1;
    }
    .reachable-pull-note { font-size: 0.7rem; color: var(--muted); padding: 0 2px; margin-top: -4px; }


    /* Reachable line filter swipe & step nav */
    .ekimei-stripe-mark {
      box-shadow: 0 0 0 0.75px rgba(15, 23, 42, 0.22);
    }
    .reachable-line-head > span:first-child {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      row-gap: 3px;
      min-width: 0;
    }
    .reachable-rm-badge {
      white-space: nowrap;
    }
    .reachable-rm-badge.is-fav {
      background: #f6f3ea;
      color: #074f38;
      border: 2px solid #0b6e4f;
      padding: 0 7px;
    }
    .reachable-rm-badge.is-fav-only {
      background: #f6f3ea;
      color: #524630;
      border: 1px solid #ded5bd;
    }
    .reachable-filter-nav {
      container-type: inline-size;
      padding: 0;
      margin-bottom: 8px;
      border-radius: 9px;
      background: #fff;
      border: 1px solid #b8c9c1;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
      overflow: hidden;
    }
    .reachable-filter-nav-grid {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "prev status next";
      align-items: stretch;
      gap: 0;
    }
    .reachable-step-btn {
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
      max-width: 100%;
      transition: background 0.12s ease;
    }
    .reachable-step-prev {
      grid-area: prev;
      justify-self: stretch;
      border-right: 1px solid #d5e2dc;
    }
    .reachable-step-next {
      grid-area: next;
      justify-self: stretch;
      border-left: 1px solid #d5e2dc;
    }
    .reachable-step-btn:hover,
    .reachable-step-btn:active { background: #e1f2e9; }
    .reachable-step-btn:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
    .reachable-filter-status {
      position: relative;
      grid-area: status;
      justify-self: stretch;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 2px 5px;
      min-height: max(38px, 2.25rem);
      padding: 5px 8px 15px;
      background: #fff;
      font-size: 0.78rem;
      color: #0f172a;
      text-align: center;
      min-width: 0;
      max-width: 100%;
    }
    .reachable-filter-status::before {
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
    .reachable-filter-status::after {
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
    .reachable-filter-status strong {
      font-weight: 800;
      color: #0f172a;
      overflow-wrap: anywhere;
    }
    .reachable-filter-status small { font-size: 0.7rem; color: #3d5a4c; font-weight: 600; white-space: nowrap; }
    .reachable-swipe-hint {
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
    @container (max-width: 17.5rem) {
      .reachable-filter-nav-grid {
        grid-template-columns: 1fr 1fr;
        grid-template-areas:
          "status status"
          "prev next";
        gap: 0;
      }
      .reachable-filter-nav-grid .reachable-filter-status {
        width: 100%;
        padding: 6px 10px 16px;
        border-bottom: 1px solid #d5e2dc;
      }
      .reachable-step-prev { border-right: 1px solid #d5e2dc; }
      .reachable-step-next { border-left: none; }
      .reachable-step-prev,
      .reachable-step-next {
        min-height: max(36px, 2.1rem);
        width: 100%;
      }
    }
    @keyframes reachableSlideNext {
      from { opacity: 0.35; transform: translateX(18px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes reachableSlidePrev {
      from { opacity: 0.35; transform: translateX(-18px); }
      to { opacity: 1; transform: translateX(0); }
    }
    .reachable-swipe-region.is-slide-next { animation: reachableSlideNext 0.16s ease-out; }
    .reachable-swipe-region.is-slide-prev { animation: reachableSlidePrev 0.16s ease-out; }
    @media (prefers-reduced-motion: reduce) {
      .reachable-swipe-region.is-slide-next,
      .reachable-swipe-region.is-slide-prev,
      #btn-s-search.is-dirty-pulse { animation: none; }
    }
    @media (max-width: 640px), (pointer: coarse) {
      .reachable-swipe-hint { display: inline-block; }
      .reachable-filter-nav,
      .reachable-swipe-region { touch-action: pan-y; }
      .reachable-step-btn {
        min-height: max(38px, 2.2rem);
        padding: 4px 10px;
        font-size: 0.8rem;
      }
      .reachable-filter-status { min-height: max(38px, 2.2rem); }
    }

    /* Phase C: Tap target floor */
    @media (max-width: 640px), (pointer: coarse) {
      .btn-active-line-only {
        min-height: max(32px, 1.9rem);
        padding: 4px 10px;
      }
    }

    .ekimei-suica-paper { padding: 0.1em 0.4em; border-radius: 4px; background: #e0f2fe; color: #0c4a6e; border: 1px dashed #0284c7; font-size: 0.6rem; font-weight: 800; line-height: 1.2; white-space: nowrap; }
    .ekimei-suica-area { padding: 0.1em 0.4em; border-radius: 4px; background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; font-size: 0.6rem; font-weight: 800; line-height: 1.2; white-space: nowrap; }
    .ekimei-board.is-suica-paper { border-color: #7dd3fc; }
    .ekimei-board.is-suica-area { border-color: #fcd34d; }

    /* IC区間 / 紙のきっぷ（磁気券） / エリア跨ぎ 共通ルートバー */
    .ic-legs-breakdown { display: flex; flex-direction: column; gap: 6px; margin: 6px 0 8px; }
    .ic-route-bar {
      --ic-notch-bg: #f8fafc;
      margin: 6px 0;
      padding: 7px 9px;
      border-radius: 8px;
      background: var(--ic-notch-bg);
      border: 1px solid #e2e8f0;
    }
    .ic-route-bar.is-compact { margin: 2px 0; padding: 6px 8px; }
    .ic-route-bar.is-accent-paper { border-left: 3px solid #38bdf8; }
    .ic-route-bar.is-accent-area { border-left: 3px solid #f59e0b; }
    .ic-route-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 4px 8px;
      font-size: 0.71rem;
      font-weight: 700;
      color: #334155;
      margin-bottom: 5px;
      line-height: 1.25;
    }
    .ic-route-head-lbl { min-width: 0; }
    .ic-route-head-right { display: inline-flex; align-items: center; flex: 0 0 auto; }
    .ic-route-track {
      display: flex;
      flex-wrap: wrap;
      align-items: stretch;
      gap: 5px;
    }
    .ic-seg {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      min-width: 0;
      border-radius: 6px;
      padding: 4px 9px;
      font-size: 0.74rem;
      line-height: 1.25;
    }
    .ic-inline-ico { flex: 0 0 auto; display: block; }
    .ic-seg-tag { display: inline-flex; align-items: center; gap: 3px; font-size: 0.64rem; font-weight: 800; letter-spacing: 0.02em; white-space: nowrap; }
    .ic-seg-range { font-size: 0.76rem; font-weight: 700; word-break: keep-all; overflow-wrap: anywhere; }
    .ic-seg.is-ic {
      overflow: hidden;
      justify-content: flex-start;
      gap: 0;
      padding: 0 0 4px;
      background: #e8f5ee;
      color: #074f38;
      border: 1px solid #86efac;
      border-bottom: 3px solid #0b6e4f;
    }
    .ic-seg.is-ic .ic-seg-tag {
      padding: 4px 10px 3px;
    }
    .ic-seg.is-ic .ic-seg-range {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      padding: 2.5px 10px 3px;
      color: #064e3b;
      background: linear-gradient(90deg, #c2e6d3 0%, #d8f3e5 32%, #ccecd9 68%, #c2e6d3 100%);
      border-top: 1px solid rgba(255, 255, 255, 0.78);
      border-bottom: 1px solid rgba(7, 79, 56, 0.16);
    }
    .ic-seg.is-paper {
      position: relative;
      overflow: hidden;
      justify-content: flex-start;
      gap: 0;
      padding: 0 0 6px;
      background:
        repeating-linear-gradient(
          -45deg,
          rgba(2, 132, 199, 0.055) 0,
          rgba(2, 132, 199, 0.055) 3px,
          transparent 3px,
          transparent 7px
        ),
        #e0f2fe;
      color: #0c4a6e;
      border-top: 1px solid #38bdf8;
      border-bottom: 1px solid #38bdf8;
      border-left: 1.5px dashed #0284c7;
      border-right: 1.5px dashed #0284c7;
      border-radius: 3px;
    }
    .ic-seg.is-paper .ic-seg-tag {
      position: relative;
      z-index: 1;
      padding: 4px 13px 3px;
    }
    .ic-seg.is-paper .ic-seg-range {
      position: relative;
      z-index: 1;
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      padding: 2.5px 13px 3px;
      color: #0f172a;
      background: linear-gradient(90deg, #dce6ee 0%, #f1f5f9 32%, #e6edf3 68%, #dce6ee 100%);
      border-top: 1px solid rgba(255, 255, 255, 0.85);
      border-bottom: 1px solid rgba(100, 116, 139, 0.22);
    }
    .ic-seg.is-paper::before,
    .ic-seg.is-paper::after {
      content: '';
      position: absolute;
      top: 50%;
      width: 9px;
      height: 9px;
      margin-top: -4.5px;
      border-radius: 50%;
      background: var(--ic-notch-bg, #f8fafc);
      border: 1px solid #38bdf8;
      z-index: 2;
      pointer-events: none;
    }
    .ic-seg.is-paper::before { left: -5.5px; }
    .ic-seg.is-paper::after { right: -5.5px; }
    .ic-seg-boundary {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 3px;
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 0.74rem;
      line-height: 1.25;
      text-align: center;
      white-space: nowrap;
    }
    .ic-seg-boundary.is-area-cross {
      background: #fef3c7;
      color: #78350f;
      border: 1px solid #f59e0b;
    }
    .ic-seg-boundary.is-ticket-switch {
      background: #fffbeb;
      color: #78350f;
      border: 1px dashed #f59e0b;
    }
    .ic-seg-boundary.is-standalone { align-items: flex-start; white-space: normal; text-align: left; }
    .ic-bnd-lbl {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      padding: 1.5px 11px 1.5px 6px;
      background: #f59e0b;
      color: #451a03;
      border-radius: 3px 0 0 3px;
      clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 50%, calc(100% - 7px) 100%, 0 100%);
      font-size: 0.61rem;
      font-weight: 800;
      line-height: 1.15;
      letter-spacing: 0.01em;
    }
    .ic-seg-boundary.is-area-cross .ic-bnd-lbl { background: #f59e0b; color: #451a03; }
    .ic-seg-boundary.is-standalone .ic-bnd-lbl { justify-content: flex-start; }
    .ic-bnd-st {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.76rem;
      font-weight: 800;
      line-height: 1.2;
      color: #78350f;
    }
    .ic-seg-boundary.is-standalone .ic-bnd-st { justify-content: flex-start; }
    .ic-route-note {
      margin-top: 5px;
      font-size: 0.7rem;
      line-height: 1.4;
      color: #475569;
    }
    .ic-route-note strong { color: #0f172a; }
    @media (max-width: 480px) {
      .ic-seg { flex: 1 1 auto; }
      .ic-seg-boundary { flex-direction: row; align-items: center; gap: 6px; width: 100%; justify-content: flex-start; padding: 4px 8px; }
      .ic-seg-boundary .ic-bnd-lbl { flex: 0 0 auto; padding: 1.5px 11px 1.5px 6px; }
      .ic-seg-boundary .ic-bnd-st { flex: 1 1 auto; justify-content: flex-start; padding: 0; }
    }


    /* 通し運賃 1行スリムきっぷ／Suica スティッキーバー */
    .split-direct-sticky {
      position: sticky;
      top: 0;
      z-index: 20;
      margin: 6px -14px 4px;
      padding: 5px 14px;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      border-bottom: 1px solid #e2e8f0;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06);
    }
    .split-direct-ticket {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 6px;
      overflow: hidden;
    }
    .split-direct-ticket.is-ic {
      background: #e8f5ee;
      color: #074f38;
      border: 1px solid #86efac;
      border-bottom: 2.5px solid #0b6e4f;
    }
    .split-direct-ticket.is-area {
      background: #fef3c7;
      color: #78350f;
      border: 1px solid #f59e0b;
    }
    .split-direct-ticket.is-paper {
      padding: 5px 13px;
      background:
        repeating-linear-gradient(
          -45deg,
          rgba(2, 132, 199, 0.055) 0,
          rgba(2, 132, 199, 0.055) 3px,
          transparent 3px,
          transparent 7px
        ),
        #e0f2fe;
      color: #0c4a6e;
      border-top: 1px solid #38bdf8;
      border-bottom: 1px solid #38bdf8;
      border-left: 1.5px dashed #0284c7;
      border-right: 1.5px dashed #0284c7;
      border-radius: 3px;
    }
    .split-direct-ticket.is-paper::before,
    .split-direct-ticket.is-paper::after {
      content: '';
      position: absolute;
      top: 50%;
      width: 9px;
      height: 9px;
      margin-top: -4.5px;
      border-radius: 50%;
      background: #fff;
      border: 1px solid #38bdf8;
      z-index: 2;
      pointer-events: none;
    }
    .split-direct-ticket.is-paper::before { left: -5.5px; }
    .split-direct-ticket.is-paper::after { right: -5.5px; }
    .split-direct-sticky-main {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 3px 8px;
      min-width: 0;
      font-size: 0.8rem;
      line-height: 1.25;
    }
    .split-direct-status {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex: 0 0 auto;
      font-size: 0.69rem;
      font-weight: 800;
      letter-spacing: 0.01em;
      white-space: nowrap;
      padding-right: 7px;
      border-right: 1px solid rgba(15, 23, 42, 0.18);
    }
    .split-direct-core {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
      min-width: 0;
    }
    .split-direct-route {
      font-weight: 800;
      font-size: 0.78rem;
      padding-right: 5px;
      border-right: 1px solid rgba(15, 23, 42, 0.2);
    }
    .split-direct-price {
      white-space: nowrap;
      font-weight: 700;
    }
    .split-direct-price strong {
      font-size: 0.94rem;
      color: #0f172a;
    }
    .split-direct-sticky-act {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
    }
    .split-direct-sticky-act .verify-inline-btn {
      padding: 2px 7px;
      font-size: 0.68rem;
      white-space: nowrap;
      background: rgba(255, 255, 255, 0.85);
    }
    .split-direct-reason-row {
      margin: 5px 0 3px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 3px 6px;
      font-size: 0.68rem;
      line-height: 1.3;
      color: #0c4a6e;
    }
    .split-direct-reason-row.is-area { color: #78350f; }
    .split-direct-reason-lbl {
      font-weight: 800;
      opacity: 0.78;
      white-space: nowrap;
    }
    @media (max-width: 520px) {
      .split-direct-sticky-main {
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
      }
      .split-direct-status {
        padding-right: 0;
        border-right: none;
        font-size: 0.65rem;
      }
    }
    .split-direct-submeta { margin-top: 2px; margin-bottom: 6px; }

    /* 自動再探索中のオーバーレイ感（スクロール位置・高さ維持） */
    .split-reloading-bar {
      position: sticky;
      top: 0;
      z-index: 25;
      margin: 0 0 8px;
      padding: 5px 10px;
      border-radius: 6px;
      background: #e8f5ee;
      color: #074f38;
      border: 1px solid #86efac;
      font-size: 0.76rem;
      font-weight: 700;
    }
    #results.is-reloading .split-cand-card { opacity: 0.58; transition: opacity 0.15s ease; }

    /* 分割候補カード＋タイトル帯 */
    .result-item.split-cand-card {
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 0;
      margin: 10px 0;
      background: #fff;
      overflow: hidden;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    .split-card-band {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 5px 8px;
      padding: 6px 10px;
      border-bottom: 1px solid #e2e8f0;
    }
    .split-card-band.is-ic {
      background: #e8f5ee;
      color: #074f38;
      border-bottom-color: #a7dfc0;
    }
    .split-card-band.is-paper {
      background:
        repeating-linear-gradient(
          -45deg,
          rgba(2, 132, 199, 0.055) 0,
          rgba(2, 132, 199, 0.055) 3px,
          transparent 3px,
          transparent 7px
        ),
        #e0f2fe;
      color: #0c4a6e;
      border-bottom: 1.5px dashed #0284c7;
    }
    .split-card-band.is-area {
      background: #fef3c7;
      color: #92400e;
      border-bottom-color: #f59e0b;
    }
    .split-band-kind {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex: 1 1 140px;
      min-width: 0;
      font-size: 0.75rem;
      font-weight: 800;
      line-height: 1.25;
    }
    .split-band-right {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex: 0 0 auto;
      margin-left: auto;
    }
    .split-band-diff {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 800;
      line-height: 1.25;
      white-space: nowrap;
    }
    .split-band-diff.is-cheaper { background: #0b6e4f; color: #fff; }
    .split-band-diff.is-same { background: #e2e8f0; color: #334155; }
    .split-band-diff.is-higher { background: #fee2e2; color: #991b1b; }
    .split-card-body { padding: 8px 11px 10px; }
    .split-card-badges { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 4px; }
    .split-card-badges .badge { margin-right: 0; }
    .split-fare-summary { margin-top: 6px; font-size: 0.88rem; }
    .split-repeat-note { margin-top: 3px; }
    .split-repeat-note.is-confirmed { color: #074f38; font-weight: 700; }


    /* 案A: 紙のきっぷ／エリア跨ぎ 1枚バッジ内の箇条書き記号＆改札アイコン枠 */
    .badge.is-ico-badge {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
      line-height: 1.3;
    }
    .suica-badge-lead {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    }
    .suica-reason-inline {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 2px 7px;
      font-weight: 700;
      font-size: 0.67rem;
    }
    .suica-reason-item {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      white-space: nowrap;
    }
    .suica-reason-dot {
      opacity: 0.55;
      font-weight: 800;
    }
    .suica-reason-gate-ico {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 1.5px 3px;
      border-radius: 3px;
      background: #f59e0b;
      color: #451a03;
      box-shadow: 0 0 0 1px rgba(180, 83, 9, 0.25);
    }
    .suica-reason-gate-ico .ic-inline-ico {
      width: 12px;
      height: 10px;
    }
    .split-band-kind {
      flex-wrap: wrap;
      row-gap: 3px;
      column-gap: 7px;
    }
    .split-band-lead {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      white-space: nowrap;
    }


    /* 分割条件メタ行＋種別アイコンON/OFFトグル（上部・タイトル帯連動） */
    .split-direct-meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 5px 8px;
      margin: 2px 0 6px;
    }
    .split-direct-meta-row .split-direct-submeta { margin: 0; }
    .fare-type-toggle-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      min-height: 26px;
      padding: 3px 4px 3px 8px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #475569;
      font-size: 0.66rem;
      font-weight: 800;
      line-height: 1.15;
      cursor: pointer;
      white-space: nowrap;
      user-select: none;
      transition: background 0.15s, border-color 0.15s, color 0.15s, box-shadow 0.15s;
    }
    .fare-type-toggle-btn * { pointer-events: none; }
    .fare-type-toggle-btn:hover { box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12); }
    .fare-type-toggle-btn.is-on {
      background: #e8f5ee;
      color: #074f38;
      border-color: #86efac;
    }
    .fare-type-toggle-btn.is-in-band {
      background: rgba(255, 255, 255, 0.88);
      color: #334155;
      border-color: rgba(15, 23, 42, 0.18);
      font-size: 0.63rem;
      padding: 2.5px 3.5px 2.5px 7px;
    }
    .fare-type-toggle-btn.is-in-band.is-on {
      background: #fff;
      color: #074f38;
      border-color: rgba(11, 110, 79, 0.35);
    }
    .fare-type-toggle-state {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 26px;
      padding: 1.5px 5px;
      border-radius: 999px;
      background: #64748b;
      color: #fff;
      font-size: 0.58rem;
      font-weight: 800;
      letter-spacing: 0.02em;
    }
    .fare-type-toggle-btn.is-on .fare-type-toggle-state {
      background: #0b6e4f;
      color: #fff;
    }
    @media (max-width: 640px), (pointer: coarse) {
      .fare-type-toggle-btn {
        min-height: 30px;
        padding: 4px 5px 4px 9px;
      }
      .fare-type-toggle-btn.is-in-band {
        min-height: 28px;
        padding: 3px 4px 3px 8px;
      }
    }
    .badge-backtrack {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #f59e0b;
    }
    .split-swap-row {
      display: flex;
      justify-content: flex-start;
      margin: 4px 0 10px;
    }
    .btn-swap-stations {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #0f5132;
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-swap-stations:hover:not(:disabled) {
      background: #e8f5ee;
      border-color: var(--primary);
    }
    .btn-swap-stations:disabled {
      opacity: 0.48;
      color: #64748b;
      cursor: not-allowed;
    }
    .split-target-selected-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px 10px;
      margin: 0 0 6px;
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid #99d5bd;
      background: #edf9f3;
      color: #0b533b;
      font-size: 0.78rem;
      font-weight: 700;
    }
    .split-target-selected-text {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
    }
    .split-target-clear-btn {
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid #0b6e4f;
      background: #ffffff;
      color: #0b6e4f;
      font-size: 0.73rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .split-target-clear-btn:hover {
      background: #0b6e4f;
      color: #ffffff;
    }
    .split-field-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 8px;
      margin-bottom: 4px;
    }
    .split-field-head label {
      margin-bottom: 0;
      transition: color 0.18s ease;
    }
    .field.is-origin-pending .split-field-head label {
      color: #7c8b84;
    }
    .split-origin-hint {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 1px 7px;
      border-radius: 5px;
      border: 1px solid #e6cfa0;
      background: #fffcf2;
      color: #854d0e;
      font-size: 0.69rem;
      font-weight: 700;
      line-height: 1.45;
      letter-spacing: 0.02em;
      white-space: nowrap;
    }
    .split-origin-hint.hidden {
      display: none;
    }
    .split-origin-hint-lamp {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #d97706;
      flex-shrink: 0;
      display: inline-block;
    }
    #s-to:disabled {
      background: #f8fafc;
      border-style: dashed;
      border-color: #cbd5e1;
      opacity: 0.62;
      cursor: not-allowed;
    }
    #btn-s-to-kana:disabled,
    #routemap-split-target button:disabled {
      opacity: 0.52;
      cursor: not-allowed;
    }

    .split-strict-row {
      margin: 6px 0 0 8px;
      padding: 7px 10px;
      border-radius: 8px;
      border: 1px solid var(--border);
      border-left: 3px solid #9fd7bf;
      background: #f8fbf9;
      display: flex;
      flex-direction: column;
      gap: 3px;
      transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
    }
    .split-strict-row.is-empty {
      background: #f8fafc;
      border-left-color: #cbd5e1;
      opacity: 0.86;
    }
    .split-strict-row.is-armed {
      background: #f2fbf7;
      border-color: #86c7ac;
      border-left-color: #0b6e4f;
      opacity: 1;
    }
    .ekimei-exact2-badge {
      display: inline-flex;
      align-items: center;
      padding: 1px 6px;
      border-radius: 999px;
      background: #e6f6ee;
      border: 1px solid #86c7ac;
      color: #065f46;
      font-size: 0.64rem;
      font-weight: 800;
      white-space: nowrap;
      line-height: 1.3;
    }
    .split-strict-row.is-active {
      border-color: #0b6e4f;
      border-left-color: #0b6e4f;
      background: var(--verified-bg);
      opacity: 1;
    }
    .split-strict-subhead {
      font-size: 0.68rem;
      font-weight: 700;
      color: #475569;
      letter-spacing: 0.01em;
    }
    .split-strict-toggle {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--text);
      cursor: pointer;
      margin: 0;
    }
    .split-strict-toggle input[type="checkbox"] {
      width: 16px;
      height: 16px;
      accent-color: var(--primary);
      cursor: pointer;
      flex: 0 0 auto;
    }
    .split-strict-note {
      font-size: 0.72rem;
      color: var(--muted);
      padding-left: 23px;
    }
    .split-strict-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 9px 11px;
      border-radius: 8px;
      margin-bottom: 10px;
      font-size: 0.8rem;
      font-weight: 700;
      border: 1px solid #f0c36d;
      background: var(--warn-bg);
      color: var(--warn-fg);
    }
    .split-strict-banner.is-ok {
      border-color: #9fd3be;
      background: var(--verified-bg);
      color: var(--verified-fg);
    }
    .split-strict-banner.is-direct {
      border-color: #93c5fd;
      background: #eff6ff;
      color: #1e40af;
    }
    .split-strict-hints {
      margin-top: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      display: grid;
      gap: 8px;
    }
    .split-strict-hints-title {
      font-size: 0.8rem;
      font-weight: 800;
      color: var(--text);
    }
    .split-strict-hint-item {
      padding: 8px 10px;
      border-radius: 8px;
      background: var(--surface);
      border: 1px solid #e2e8f0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .split-strict-hint-route {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text);
    }
    .split-strict-hint-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 0.74rem;
      color: var(--muted);
    }
    .split-strict-add-btn {
      padding: 4px 9px;
      border-radius: 999px;
      border: 1px solid var(--primary);
      background: var(--surface);
      color: var(--primary);
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
    }
    .line-advisor-panel {
      padding: 12px 14px;
    }
    .line-advisor-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .line-advisor-title-wrap {
      min-width: 0;
    }
    .line-advisor-title {
      margin: 0;
      font-size: 0.92rem;
      font-weight: 800;
      color: var(--text);
    }
    .line-advisor-meta {
      margin: 2px 0 0;
      font-size: 0.74rem;
    }
    .line-advisor-toggle-btn {
      flex: 0 0 auto;
      padding: 6px 12px;
      font-size: 0.78rem;
    }
    .line-advisor-body {
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid var(--border);
    }
    .line-advisor-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
    }
    .line-advisor-select {
      flex: 1 1 180px;
      min-width: 0;
      padding: 7px 10px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 0.84rem;
    }
    .line-advisor-refresh-btn {
      padding: 7px 12px;
      font-size: 0.78rem;
    }
    .line-advisor-list {
      display: grid;
      gap: 8px;
    }
    .line-advisor-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: #fbfdfb;
    }
    .line-advisor-row-main {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
      flex: 1 1 220px;
    }
    .line-advisor-row-top {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px 8px;
    }
    .line-advisor-fare {
      font-size: 0.96rem;
      font-weight: 800;
      color: var(--primary-dark);
    }
    .line-advisor-course {
      font-size: 0.74rem;
      color: var(--text);
      font-weight: 600;
    }
    .line-advisor-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .line-advisor-actions .btn {
      padding: 6px 10px;
      font-size: 0.75rem;
    }
    .line-advisor-actions .line-advisor-apply-btn.is-exact {
      background: #e6f5ee;
      color: #065f46;
      border-color: #7cc5a6;
      font-weight: 800;
    }
    .line-advisor-actions .line-advisor-apply-btn.is-exact:hover {
      background: #d5efe3;
      border-color: #0b6e4f;
    }
`;
