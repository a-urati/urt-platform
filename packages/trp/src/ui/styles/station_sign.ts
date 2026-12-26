export const STATION_SIGN_CSS = `
    /* ===== Phase 1C-3B: 統一駅名標ファミリー & 共通駅情報シート ===== */
    .ekimei-mini {
      display: inline-flex;
      flex-direction: column;
      align-items: stretch;
      justify-content: center;
      min-width: 58px;
      max-width: 170px;
      padding: 4px 8px 3px;
      border-radius: 7px;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      color: var(--text);
      font-family: inherit;
      font-size: 0.82rem;
      line-height: 1.15;
      cursor: pointer;
      vertical-align: middle;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
      transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
      text-align: center;
    }
    .ekimei-mini:hover {
      border-color: var(--line-color, var(--primary));
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.12);
      transform: translateY(-1px);
    }
    .ekimei-mini:active { transform: translateY(0); }
    .ekimei-mini.role-from,
    .ekimei-mini.role-to {
      background: #f8fafc;
      border-color: #94a3b8;
    }
    .ekimei-mini.role-via {
      background: #f2fbf7;
      border-color: #84c5ab;
    }
    .ekimei-mini.role-must {
      background: #e6f6ee;
      border-color: var(--primary);
      box-shadow: 0 0 0 1.5px rgba(11, 110, 79, 0.18);
    }
    .ekimei-mini-top {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      font-weight: 800;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ekimei-mini-pin {
      font-size: 0.72rem;
      line-height: 1;
      flex: 0 0 auto;
    }
    .ekimei-mini-name {
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ekimei-mini-icons {
      display: inline-flex;
      align-items: center;
      gap: 1px;
      font-size: 0.68rem;
      line-height: 1;
      flex: 0 0 auto;
    }
    .ekimei-mini-bar {
      display: block;
      height: 4px;
      margin-top: 3px;
      border-radius: 2px;
      background: var(--line-color, #0b6e4f);
      position: relative;
      overflow: hidden;
    }
    .ekimei-mini-bar::after {
      content: '';
      position: absolute;
      left: 50%;
      top: 0;
      width: 10px;
      height: 100%;
      transform: translateX(-50%);
      background: rgba(255, 255, 255, 0.82);
      border-radius: 1px;
    }
    .ekimei-mini-sub {
      display: block;
      margin-top: 2px;
      font-size: 0.63rem;
      font-weight: 600;
      color: var(--muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* 到達駅カード内のスポットアイコン・駅情報ボタン */
    .ekimei-spot-icons {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      margin-right: 2px;
    }
    .ekimei-spot-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.72rem;
      line-height: 1;
    }
    .ekimei-info-btn {
      margin-left: 4px;
      padding: 2px 7px;
      font-size: 0.67rem;
      font-weight: 700;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      cursor: pointer;
      vertical-align: middle;
      line-height: 1.3;
    }
    .ekimei-info-btn:hover {
      border-color: var(--primary);
      color: var(--primary-dark);
      background: #eef8f3;
    }

    /* 必須途中下車チップを駅情報シート起動対応に */
    .must-stop-chip { cursor: pointer; }
    .must-stop-chip:hover {
      border-color: var(--primary);
      box-shadow: 0 1px 4px rgba(11, 110, 79, 0.16);
    }

    /* 共通 駅情報シートモーダル */
    .station-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 950;
      background: rgba(15, 23, 42, 0.56);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 12px;
    }
    .station-modal-backdrop.hidden { display: none; }
    @media (min-width: 641px) {
      .station-modal-backdrop { align-items: center; }
    }
    .station-modal {
      width: 100%;
      max-width: 520px;
      max-height: 88vh;
      overflow-y: auto;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 18px 42px rgba(15, 23, 42, 0.28);
      padding: 14px 16px 18px;
      position: relative;
    }
    .station-modal-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }
    .station-modal-title {
      margin: 0;
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--muted);
      letter-spacing: 0.03em;
    }
    .station-modal-close {
      border: 1px solid var(--border);
      background: #f8fafc;
      color: var(--text);
      border-radius: 8px;
      width: 32px;
      height: 32px;
      font-size: 1rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .station-modal-close:hover { background: #e2e8f0; }

    /* 大判JR駅名標ヘッダ */
    .ekimei-hero {
      border: 2px solid #1e293b;
      border-radius: 12px;
      background: #ffffff;
      padding: 12px 14px 10px;
      text-align: center;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.08);
      margin-bottom: 12px;
    }
    .ekimei-hero-kana {
      font-size: 0.74rem;
      font-weight: 700;
      color: #475569;
      letter-spacing: 0.08em;
      min-height: 1.05em;
    }
    .ekimei-hero-name {
      font-size: 1.52rem;
      font-weight: 900;
      color: #0f172a;
      letter-spacing: 0.08em;
      line-height: 1.2;
      margin: 2px 0 8px;
    }
    .ekimei-hero-stripe {
      height: 10px;
      border-radius: 5px;
      background: var(--line-color, #0b6e4f);
      position: relative;
      margin: 0 auto 8px;
    }
    .ekimei-hero-stripe::after {
      content: '';
      position: absolute;
      left: 50%;
      top: 0;
      width: 28px;
      height: 100%;
      transform: translateX(-50%);
      background: #ffffff;
      border-left: 2px solid rgba(15, 23, 42, 0.16);
      border-right: 2px solid rgba(15, 23, 42, 0.16);
    }
    .ekimei-hero-lines {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 5px;
      margin-bottom: 6px;
    }
    .ekimei-hero-line-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 0.7rem;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      background: #f1f5f9;
      color: #1e293b;
      border: 1px solid #e2e8f0;
    }
    .ekimei-hero-meta {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 6px;
      font-size: 0.73rem;
      color: var(--muted);
    }
    .ekimei-hero-meta-badge {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 2px 8px;
      border-radius: 6px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #334155;
      font-weight: 700;
    }
    .ekimei-hero-meta-badge.is-hub {
      background: #eef8f3;
      border-color: #a7dfc0;
      color: #074f38;
    }

    .station-sheet-section {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--border);
    }
    .station-sheet-section h4 {
      margin: 0 0 8px;
      font-size: 0.8rem;
      font-weight: 800;
      color: #1e293b;
    }
    .station-sheet-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .station-sheet-btn {
      flex: 1 1 180px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      padding: 9px 12px;
      border-radius: 10px;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
    }
    .station-sheet-btn:hover { background: #f8fafc; border-color: var(--primary); }
    .station-sheet-btn.primary {
      background: var(--primary);
      border-color: var(--primary);
      color: #ffffff;
    }
    .station-sheet-btn.primary:hover { background: var(--primary-dark); }
    .station-sheet-btn.active {
      background: #e6f6ee;
      border-color: var(--primary);
      color: var(--primary-dark);
    }
    .station-sheet-links {
      display: grid;
      grid-template-columns: 1fr;
      gap: 7px;
    }
    .station-ext-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 9px 12px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #0f172a;
      text-decoration: none;
      font-size: 0.82rem;
      font-weight: 700;
    }
    .station-ext-link:hover {
      border-color: var(--primary);
      background: #eef8f3;
      color: var(--primary-dark);
    }
    .station-ext-link small {
      display: block;
      font-size: 0.7rem;
      font-weight: 500;
      color: var(--muted);
    }
    .station-ext-arrow {
      font-size: 0.85rem;
      color: var(--muted);
      flex: 0 0 auto;
    }
    .station-amenity-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .station-amenity-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      font-size: 0.76rem;
      font-weight: 700;
      cursor: pointer;
    }
    .station-amenity-chip:hover { border-color: var(--primary); }
    .station-amenity-chip.active {
      background: #eef8f3;
      border-color: var(--primary);
      color: var(--primary-dark);
    }
    .station-sheet-status {
      margin-top: 8px;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 0.76rem;
      font-weight: 600;
      background: #eef8f3;
      border: 1px solid #a7dfc0;
      color: #074f38;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .station-sheet-status.hidden { display: none; }
    .station-sheet-status.is-err {
      background: #fef2f2;
      border-color: #f5c2c0;
      color: #b42318;
    }
    .station-future-note {
      margin-top: 8px;
      font-size: 0.71rem;
      color: var(--muted);
      line-height: 1.45;
    }
`;
