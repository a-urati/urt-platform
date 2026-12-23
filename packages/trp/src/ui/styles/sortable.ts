export const SORTABLE_CSS = `
    /* Unified Sortable & Favorites UI + Split Transfer Timing */
    .trp-sort-toolbar {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 5px;
      font-size: 0.72rem;
    }
    .trp-sort-select {
      padding: 3px 8px;
      font-size: 0.72rem;
      font-weight: 700;
      border-radius: 999px;
      border: 1px solid #b7d8ca;
      background: #ffffff;
      color: var(--primary-dark);
      cursor: pointer;
    }
    .trp-sort-select:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: 1px;
    }
    .trp-reorder-toggle {
      padding: 3px 9px;
      font-size: 0.71rem;
      font-weight: 700;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      cursor: pointer;
      white-space: nowrap;
    }
    .trp-reorder-toggle:hover {
      border-color: var(--primary);
      color: var(--primary-dark);
      background: #eef7f3;
    }
    .trp-reorder-toggle.active {
      border-color: var(--primary);
      background: var(--primary);
      color: #ffffff;
    }
    .trp-reorder-list.is-reordering [data-sortable-key] {
      cursor: grab;
      box-shadow: 0 0 0 1.5px rgba(11, 110, 79, 0.35);
    }
    .trp-reorder-list.is-reordering [data-sortable-key].is-dragging {
      opacity: 0.45;
      cursor: grabbing;
    }
    .trp-reorder-list.is-reordering [data-sortable-key].is-drop-target {
      outline: 2px dashed var(--accent);
      outline-offset: 2px;
    }
    .trp-drag-handle {
      display: inline-flex;
      align-items: center;
      padding: 0 3px 0 5px;
      font-size: 0.72rem;
      color: var(--muted);
      cursor: grab;
      user-select: none;
    }
    .trp-move-btns {
      display: inline-flex;
      align-items: center;
      gap: 1px;
      margin-left: 2px;
      padding-left: 3px;
      border-left: 1px solid rgba(15, 23, 42, 0.14);
    }
    .trp-move-btn {
      border: none;
      background: transparent;
      color: inherit;
      font-size: 0.68rem;
      font-weight: 800;
      padding: 1px 4px;
      border-radius: 4px;
      cursor: pointer;
      line-height: 1.1;
    }
    .trp-move-btn:hover:not(:disabled) {
      background: rgba(11, 110, 79, 0.14);
    }
    .trp-move-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
    .split-results-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 6px;
    }
    .split-results-head h3 {
      margin: 0;
    }
    .reachable-head-controls {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .split-timing-box {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin: 5px 0 3px;
      padding: 5px 8px;
      border-radius: 8px;
      background: #f4faf7;
      border: 1px solid #d5e8df;
      font-size: 0.74rem;
      color: #1e293b;
    }
    .split-timing-now {
      font-weight: 800;
      color: var(--primary-dark);
    }
    .split-timing-slots {
      color: #475569;
      font-variant-numeric: tabular-nums;
    }
    .split-timing-src {
      font-size: 0.66rem;
      padding: 1px 6px;
      border-radius: 999px;
      background: #e2e8f0;
      color: #475569;
      font-weight: 700;
      margin-left: auto;
    }
    .split-timing-src.is-timetable {
      background: #dcfce7;
      color: #166534;
    }
    .fare-pinned-toolbar {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-left: auto;
      flex-shrink: 0;
    }

    /* Phase C: Tap target floor */
    @media (max-width: 640px), (pointer: coarse) {
      .trp-move-btn {
        min-width: max(30px, 1.85rem);
        min-height: max(32px, 1.9rem);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .trp-reorder-toggle,
      .trp-sort-select {
        min-height: max(32px, 1.9rem);
      }
    }
`;
