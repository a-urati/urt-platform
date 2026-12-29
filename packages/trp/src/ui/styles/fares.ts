export const FARES_CSS = `
    .fare-selector-box { border: 1px solid #d7e5de; border-radius: 10px; background: #f9fcfa; padding: 9px 10px 10px; margin-top: 4px; }
    .fare-selector-box .chips-hint { margin: 0 0 6px; font-size: 0.78rem; font-weight: 700; color: #1e293b; }
    .chip.chip-pinned { border-color: #0b6e4f; font-weight: 700; }
    .chip.chip-empty { background: #f1f5f9 !important; border-color: #e2e8f0 !important; color: #94a3b8 !important; cursor: not-allowed; box-shadow: none; }
    .chip.chip-pinned.chip-empty { border-style: dashed; border-color: #94a3b8 !important; }


    .fare-pin-selected-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 10px;
      font-size: 0.74rem;
      font-weight: 700;
      border-radius: 999px;
      border: 1px solid #0b6e4f;
      background: #e8f5ee;
      color: #0b6e4f;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
    }
    .fare-pin-selected-btn:hover:not(:disabled) {
      background: #0b6e4f;
      color: #fff;
    }
    .fare-pin-selected-btn:disabled {
      border-color: #cbd5e1;
      background: #f8fafc;
      color: #94a3b8;
      cursor: default;
    }
    .fare-pin-selected-btn.is-pinned:hover {
      background: #fdecea;
      border-color: #f5c2c0;
      color: #912018;
    }
    .fare-pin-selected-btn.is-pinned {
      cursor: pointer;
      border-color: #b7d8ca;
      background: #f0fdf4;
      color: #0b6e4f;
    }

    .fare-zero-inline {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.74rem;
      font-weight: 700;
      color: #334155;
      cursor: pointer;
      user-select: none;
    }
    .fare-zero-inline input { margin: 0; cursor: pointer; }
    .fare-lane-meta {
      font-size: 0.7rem;
      color: #64748b;
      font-variant-numeric: tabular-nums;
    }
    #r-fare-chips {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: stretch;
      flex-wrap: nowrap;
      gap: 7px;
      padding: 4px 2px 2px;
      margin-top: 2px;
      max-height: none;
      overflow: visible;
    }
    .fare-lane-tag {
      flex: 0 0 auto;
      font-size: 0.69rem;
      font-weight: 800;
      color: #0b6e4f;
      background: #e8f5ee;
      border: 1px solid #b7d8ca;
      border-radius: 6px;
      padding: 2px 6px;
      white-space: nowrap;
    }
    .fare-lane-tag.catalog {
      color: #475569;
      background: #f1f5f9;
      border-color: #cbd5e1;
    }
    .fare-lane-scroll {
      display: flex;
      flex-wrap: nowrap;
      align-items: center;
      gap: 6px;
      flex: 1 1 auto;
      min-width: 0;
      overflow-x: auto;
      overflow-y: visible;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
      padding: 6px 6px 8px;
      touch-action: pan-x;
    }
    .fare-lane-scroll > .chip {
      flex: 0 0 auto;
      touch-action: manipulation;
    }
    .chip.chip-pinned-removable {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding-right: 4px;
    }
    .chip.chip-empty-pin {
      cursor: default;
      opacity: 0.92;
    }
    .chip-pin-remove {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 1.65em;
      min-height: 1.65em;
      padding: 0 0.2em;
      margin-left: 2px;
      border: none;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.08);
      color: #334155;
      font-size: 0.78rem;
      font-weight: 800;
      line-height: 1;
      cursor: pointer;
      touch-action: manipulation;
    }
    .chip-pin-remove:hover {
      background: #fee2e2;
      color: #b91c1c;
    }
    .chip.active .chip-pin-remove {
      background: rgba(255, 255, 255, 0.22);
      color: #fff;
    }
    .chip.active .chip-pin-remove:hover {
      background: #fee2e2;
      color: #b91c1c;
    }
    @media (max-width: 640px) {
      #r-fare-chips { gap: 5px; padding: 2px 0 0; }
      .fare-lane-scroll { padding: 6px 6px 8px; gap: 5px; }
      .fare-pin-selected-btn { padding: 3px 8px; font-size: 0.7rem; }
    }
    .fare-field-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 4px 10px;
      margin-bottom: 5px;
    }
    .fare-head-status {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.72rem;
      font-weight: 700;
      color: #0b6e4f;
      background: #e8f5ee;
      border: 1px solid #b7d8ca;
      border-radius: 999px;
      padding: 1px 8px;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .fare-head-status.hidden { display: none; }
    .fare-cockpit {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 9px 7px;
      border-radius: 9px;
      background: linear-gradient(135deg, #e8f5ee 0%, #f3fbf6 100%);
      border: 1.5px solid #0b6e4f;
      box-shadow: 0 1px 4px rgba(11, 110, 79, 0.08);
    }
    .fare-cockpit-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      min-width: 0;
    }
    .fare-cockpit-origin {
      font-size: 0.78rem;
      font-weight: 800;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }
    .fare-cockpit-origin-arrow {
      color: #0b6e4f;
      margin-left: 3px;
    }
    .fare-cockpit-controls {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      flex: 1 1 13rem;
      min-width: 0;
      max-width: 100%;
    }
    .fare-cockpit-select {
      flex: 1 1 9.5rem;
      min-width: min(100%, 8.5rem);
      max-width: 100%;
      padding: 5px 8px;
      border-radius: 7px;
      border: 1.5px solid #0b6e4f;
      background: #fff;
      color: #0f172a;
      font-size: 0.8rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
    }
    .fare-cockpit-select:focus-visible {
      outline: 2px solid #0b6e4f;
      outline-offset: 1px;
    }
    .fare-cockpit-draft-note {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 3px 8px;
      border-radius: 6px;
      background: #fffbeb;
      border: 1px solid #fde68a;
      color: #92400e;
      font-size: 0.7rem;
      font-weight: 700;
    }
    .fare-cockpit-draft-note.hidden { display: none; }
    .fare-cockpit-draft-clear {
      border: none;
      background: transparent;
      color: #92400e;
      font-size: 0.7rem;
      font-weight: 800;
      text-decoration: underline;
      cursor: pointer;
      padding: 0 2px;
      white-space: nowrap;
    }
    .fare-cockpit-pinned {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 4px;
      padding-top: 6px;
      border-top: 1px solid #cce6da;
      min-width: 0;
    }
    .fare-cockpit-pinned.is-empty {
      flex-direction: row;
      align-items: center;
      gap: 6px;
    }
    .fare-cockpit-pinned-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
      min-width: 0;
    }
    .fare-cockpit-pinned .fare-lane-tag.is-inline {
      display: inline-flex;
      flex-direction: row;
      align-items: baseline;
      gap: 5px;
      flex: 0 0 auto;
      padding: 1px 2px;
      background: transparent;
      border: none;
      border-radius: 0;
      user-select: none;
    }
    .fare-lane-tag-main {
      font-size: 0.72rem;
      font-weight: 800;
      line-height: 1.2;
      color: #1b5e43;
      white-space: nowrap;
    }
    .fare-lane-tag-sub {
      font-size: 0.66rem;
      font-weight: 700;
      line-height: 1.1;
      color: #64748b;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .fare-cockpit-pinned .fare-lane-scroll {
      width: 100%;
      padding: 2px 2px 4px;
      gap: 6px;
    }
    #r-fare-chips .fare-cockpit-pinned .chip.chip-pinned-tile {
      display: inline-flex;
      align-items: stretch;
      gap: 0;
      padding: 0;
      border-radius: 9px;
      overflow: hidden;
      line-height: 1.15;
      white-space: nowrap;
      min-height: 2.35rem;
    }
    #r-fare-chips .fare-cockpit-pinned .chip.chip-pinned-tile.active::before {
      content: none;
    }
    .fare-pinned-tile-main {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      padding: 3px 7px 3px 8px;
      min-width: 3.7em;
    }
    .fare-pinned-tile-yen {
      font-size: 0.8rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.01em;
    }
    .fare-pinned-tile-cnt {
      font-size: 0.64rem;
      font-weight: 700;
      opacity: 0.84;
      font-variant-numeric: tabular-nums;
    }
    #r-fare-chips .fare-cockpit-pinned .chip.chip-pinned-tile.active .fare-pinned-tile-cnt {
      opacity: 0.96;
    }
    #r-fare-chips .fare-cockpit-pinned .chip.chip-pinned-tile .chip-pin-remove {
      align-self: stretch;
      min-width: 1.65em;
      min-height: 0;
      margin: 0;
      padding: 0 0.35em;
      border-radius: 0;
      border-left: 1px solid rgba(15, 23, 42, 0.12);
      background: rgba(15, 23, 42, 0.04);
      font-size: 0.82rem;
    }
    #r-fare-chips .fare-cockpit-pinned .chip.chip-pinned-tile .chip-pin-remove:hover {
      background: #fee2e2;
      color: #b91c1c;
    }
    #r-fare-chips .fare-cockpit-pinned .chip.chip-pinned-tile.active .chip-pin-remove {
      border-left-color: rgba(255, 255, 255, 0.28);
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
    }
    #r-fare-chips .fare-cockpit-pinned .chip.chip-pinned-tile.active .chip-pin-remove:hover {
      background: rgba(220, 38, 38, 0.88);
      color: #fff;
    }
    .fare-pinned-empty {
      font-size: 0.72rem;
      color: #475569;
      line-height: 1.35;
    }
    .fare-catalog-accordion {
      border: 1px solid #d7e5de;
      border-radius: 8px;
      background: #fff;
      overflow: hidden;
    }
    .fare-catalog-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 5px 8px;
      padding: 6px 8px;
      background: #f8fbf9;
    }
    .fare-catalog-toggle-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: none;
      background: transparent;
      padding: 2px 0;
      font: inherit;
      color: #1e293b;
      cursor: pointer;
      text-align: left;
    }
    .fare-catalog-toggle-btn:hover .fare-lane-tag.catalog {
      border-color: #0b6e4f;
      color: #0b6e4f;
    }
    .fare-catalog-chevron {
      font-size: 0.72rem;
      font-weight: 800;
      color: #475569;
      width: 10px;
      display: inline-block;
      text-align: center;
    }
    .fare-catalog-head-right {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-left: auto;
    }
    .fare-catalog-open-pill {
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #fff;
      color: #334155;
      font-size: 0.69rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .fare-catalog-open-pill:hover {
      border-color: #0b6e4f;
      color: #0b6e4f;
      background: #eef7f3;
    }
    .fare-catalog-body {
      border-top: 1px solid #e6f0eb;
      padding: 8px;
      background: #fbfdfb;
    }
    .fare-catalog-body.hidden { display: none; }
    .fare-catalog-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 5.4rem), 1fr));
      gap: 6px;
    }
    .fare-catalog-grid > .chip {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      width: 100%;
      min-height: 2.75rem;
      padding: 5px 4px;
      border-radius: 8px;
      text-align: center;
      line-height: 1.2;
      white-space: normal;
      touch-action: manipulation;
    }
    #r-fare-chips .fare-catalog-grid > .chip.active::before {
      content: none;
    }
    .fare-tile-yen {
      font-size: 0.84rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.01em;
    }
    .fare-tile-cnt {
      font-size: 0.66rem;
      font-weight: 600;
      opacity: 0.84;
      font-variant-numeric: tabular-nums;
    }
    .fare-catalog-grid > .chip.active .fare-tile-cnt {
      opacity: 0.95;
    }
    .chip.chip-catalog-pinned:not(.active) {
      border-color: #86c5a8;
      background: #f0faf5;
      color: #0b6e4f;
    }
    .chip.chip-catalog-pinned.chip-empty:not(.active) {
      border-style: dashed;
      border-color: #94b8a8;
      background: #f8fbf9;
      color: #4b7060;
    }
    @media (max-width: 640px) {
      .fare-cockpit { padding: 7px 8px 6px; gap: 5px; }
      .fare-cockpit-select { font-size: 0.76rem; padding: 4px 6px; }
      .fare-catalog-head { padding: 5px 7px; }
    }
    .fare-field-head .fare-field-label {
      margin: 0;
      flex: 0 0 auto;
    }
    .fare-catalog-grid > .chip.chip-empty,
    .chip-pinned-tile.chip-empty {
      cursor: pointer;
    }

    .fare-fallback-note {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      margin: 6px 0 2px;
      padding: 6px 10px;
      box-sizing: border-box;
      border-radius: 8px;
      border: 1px solid #fcd34d;
      background: #fffbeb;
      color: #92400e;
      font-size: 0.78rem;
      font-weight: 700;
      line-height: 1.4;
    }
    .fare-fallback-close {
      flex: 0 0 auto;
      border: none;
      background: transparent;
      color: #92400e;
      font-size: 0.95rem;
      font-weight: 700;
      line-height: 1;
      padding: 0 2px;
      cursor: pointer;
      opacity: 0.7;
    }
    .fare-fallback-close:hover {
      opacity: 1;
    }


    /* Cockpit fare step buttons */
    .fare-cockpit-stepper {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex: 1 1 11rem;
      min-width: min(100%, 10rem);
      max-width: 100%;
    }
    .fare-cockpit-stepper .fare-cockpit-select {
      flex: 1 1 6rem;
      min-width: 0;
    }
    .fare-step-btn {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: max(32px, 1.9rem);
      min-height: max(32px, 1.9rem);
      padding: 0 0.45rem;
      border-radius: 7px;
      border: 1.5px solid #0b6e4f;
      background: #fff;
      color: #0b6e4f;
      font-size: 0.96rem;
      font-weight: 800;
      line-height: 1;
      cursor: pointer;
    }
    .fare-step-btn:hover:not(:disabled) {
      background: #e8f5ee;
    }
    .fare-step-btn:disabled {
      opacity: 0.36;
      cursor: not-allowed;
      border-color: #cbd5e1;
      color: #94a3b8;
    }
    @media (max-width: 640px) {
      .fare-step-btn {
        min-width: max(36px, 2rem);
        min-height: max(36px, 2rem);
      }
    }

    /* Phase B/C: Fare cockpit mini stepper & tap targets */
    .fare-cockpit-stepper {
      display: inline-flex;
      align-items: stretch;
      flex: 1 1 12.5rem;
      min-width: min(100%, 11rem);
      max-width: 100%;
      min-height: max(38px, 2.25rem);
      border-radius: 9px;
      border: 1.5px solid #0b6e4f;
      background: #fff;
      overflow: hidden;
    }
    .fare-cockpit-step-btn {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: max(34px, 2.1rem);
      min-height: max(36px, 2.15rem);
      padding: 0 6px;
      border: none;
      background: #f3f8f5;
      color: #074f38;
      font-size: 1rem;
      font-weight: 800;
      line-height: 1;
      cursor: pointer;
      transition: background 0.12s ease;
    }
    .fare-cockpit-step-prev {
      border-right: 1px solid #cce0d7;
    }
    .fare-cockpit-step-next {
      border-left: 1px solid #cce0d7;
    }
    .fare-cockpit-step-btn:hover:not(:disabled) {
      background: #e1f2e9;
    }
    .fare-cockpit-step-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .fare-cockpit-step-btn:focus-visible {
      outline: 2px solid #0b6e4f;
      outline-offset: -2px;
    }
    .fare-cockpit-stepper .fare-cockpit-select {
      flex: 1 1 auto;
      min-width: 0;
      border: none;
      border-radius: 0;
      min-height: max(36px, 2.15rem);
      padding: 4px 8px;
      background: #fff;
    }
    .fare-cockpit-stepper .fare-cockpit-select:focus-visible {
      outline: 2px solid #0b6e4f;
      outline-offset: -2px;
    }
    .fare-pin-selected-btn {
      min-height: max(38px, 2.25rem);
      border-radius: 9px;
      padding: 5px 11px;
    }
    @media (max-width: 640px), (pointer: coarse) {
      .fare-catalog-open-pill {
        min-height: max(32px, 1.9rem);
        padding: 4px 10px;
      }
      .fare-pin-selected-btn {
        min-height: max(38px, 2.25rem);
        padding: 5px 10px;
      }
    }

    /* Phase E: Fix double-border mismatch on .fare-cockpit-stepper & add high-fare expansion UI */
    .fare-cockpit-stepper {
      gap: 0;
    }
    .fare-cockpit-stepper .fare-step-btn {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: max(34px, 2.1rem);
      min-height: max(36px, 2.15rem);
      padding: 0 6px;
      border: none;
      border-radius: 0;
      background: #f3f8f5;
      color: #074f38;
      font-size: 1rem;
      font-weight: 800;
      line-height: 1;
      cursor: pointer;
      transition: background 0.12s ease;
    }
    .fare-cockpit-stepper .fare-step-btn:first-child {
      border-right: 1px solid #cce0d7;
    }
    .fare-cockpit-stepper .fare-step-btn:last-child {
      border-left: 1px solid #cce0d7;
    }
    .fare-cockpit-stepper .fare-step-btn:hover:not(:disabled) {
      background: #e1f2e9;
    }
    .fare-cockpit-stepper .fare-step-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
      border: none;
      color: #94a3b8;
    }

    .fare-high-expand-wrap {
      margin-top: 8px;
    }
    .fare-high-expand-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      width: 100%;
      min-height: max(38px, 2.25rem);
      padding: 6px 12px;
      border-radius: 9px;
      border: 1.5px solid #0b6e4f;
      background: #fff;
      color: #074f38;
      font-size: 0.78rem;
      font-weight: 800;
      line-height: 1.25;
      text-align: center;
      cursor: pointer;
      box-shadow: 0 1px 0 rgba(11, 110, 79, 0.2), 0 1px 2px rgba(15, 23, 42, 0.06);
      transition: background 0.12s ease, border-color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
    }
    .fare-high-expand-btn:hover {
      background: #e8f5ee;
      border-color: #074f38;
    }
    .fare-high-expand-btn:active {
      transform: translateY(1px);
      box-shadow: 0 0 0 rgba(11, 110, 79, 0.16);
    }
    .fare-high-section {
      margin-top: 10px;
      padding-top: 9px;
      border-top: 1.5px dashed #94b8a8;
    }
    .fare-high-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px 8px;
      margin-bottom: 6px;
    }
    .fare-high-title {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
      font-size: 0.74rem;
      font-weight: 800;
      color: #0f172a;
    }
    .fare-high-title-sub {
      font-size: 0.67rem;
      font-weight: 700;
      color: #475569;
    }
    .fare-high-actions {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 10px;
      margin-left: auto;
    }
    .fare-high-close-btn {
      min-height: max(32px, 1.9rem);
      padding: 3px 10px;
      border-radius: 9px;
      border: 1.5px solid #94a3b8;
      background: #fff;
      color: #334155;
      font-size: 0.7rem;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
      box-shadow: 0 1px 0 rgba(71, 85, 105, 0.18);
    }
    .fare-high-close-btn:hover {
      background: #f1f5f9;
      border-color: #475569;
    }
    .fare-high-subbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 5px 10px;
      margin-bottom: 7px;
      padding: 5px 8px;
      border-radius: 7px;
      background: #f4f8f6;
      border: 1px solid #d7e5de;
    }
    .fare-high-legend {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
      font-size: 0.66rem;
      font-weight: 700;
      color: #475569;
    }
    .fare-high-grid {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 6.2rem), 1fr));
    }
    .fare-high-grid > .chip.fare-high-tile {
      min-height: 3.65rem;
      padding: 5px 4px 6px;
      gap: 2px;
    }
    .fare-high-tile.suica-all:not(.active) {
      border-color: #86c5a8;
      background: #fff;
      color: #0f172a;
    }
    .fare-high-tile.suica-partial:not(.active) {
      border-color: #d9a043;
      background: #fffdf5;
      color: #0f172a;
    }
    .fare-high-tile.suica-none:not(.active) {
      border-style: dashed;
      border-color: #94a3b8;
      background: #f8fafc;
      color: #475569;
    }
    .fare-ic-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 1px 6px;
      border-radius: 999px;
      font-size: 0.62rem;
      font-weight: 800;
      line-height: 1.3;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .fare-ic-badge.is-all {
      background: #0b6e4f;
      color: #fff;
    }
    .fare-ic-badge.is-partial {
      background: #fffbeb;
      color: #92400e;
      border: 1px solid #f59e0b;
    }
    .fare-ic-badge.is-none {
      background: #f1f5f9;
      color: #475569;
      border: 1px solid #cbd5e1;
    }
    .chip.active .fare-ic-badge.is-all {
      background: rgba(255, 255, 255, 0.24);
      color: #fff;
    }
    .chip.active .fare-ic-badge.is-partial {
      background: #fef3c7;
      color: #78350f;
      border-color: #fbbf24;
    }
    .chip.active .fare-ic-badge.is-none {
      background: rgba(255, 255, 255, 0.2);
      color: #f8fafc;
      border-color: rgba(255, 255, 255, 0.45);
    }
    .fare-high-empty-note {
      margin: 4px 0 0;
      padding: 8px 10px;
      border-radius: 8px;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      color: #475569;
      font-size: 0.74rem;
      font-weight: 700;
    }
    button.ac-history-clear.is-armed {
      background: #fee2e2;
      border-color: #ef4444;
      color: #991b1b;
      font-weight: 800;
    }
`;
