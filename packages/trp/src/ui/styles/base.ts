export const BASE_CSS = `
    :root {
      --bg: #f2f5f3;
      --surface: #ffffff;
      --primary: #0b6e4f;
      --primary-dark: #074f38;
      --accent: #d96b14;
      --text: #1b2420;
      --muted: #5c6b64;
      --border: #d7e0dc;
      --verified-bg: #e6f4ee;
      --verified-fg: #0b6e4f;
      --warn-bg: #fff6e6;
      --warn-fg: #9a5b00;
      --err-bg: #fdecea;
      --err-fg: #a61d24;
    }
    * { box-sizing: border-box; }
    html {
      -webkit-text-size-adjust: 100%;
      text-size-adjust: 100%;
    }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      padding-bottom: env(safe-area-inset-bottom);
    }
    body.trp-sheet-open {
      overflow: hidden;
    }
    button, .chip, .ac-item, .kana-st-btn {
      touch-action: manipulation;
    }
    header {
      background: linear-gradient(135deg, #0b6e4f 0%, #08543c 100%);
      color: #fff;
      padding: 14px 16px;
      position: relative;
      overflow: hidden;
    }
    .header-inner {
      max-width: 720px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 12px;
    }
    .ios-font-toggle {
      flex: 0 0 auto;
      margin-left: auto;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.36);
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
      font-size: 0.72rem;
      font-weight: 700;
      line-height: 1.3;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .ios-font-toggle:hover { background: rgba(255, 255, 255, 0.24); }
    .ios-font-toggle.is-scaled {
      background: rgba(255, 255, 255, 0.94);
      color: #08543c;
      border-color: #fff;
    }
    .ios-font-toggle.hidden { display: none; }
    .header-title-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    header h1 {
      margin: 0;
      font-size: 1.05rem;
      letter-spacing: 0.02em;
    }
    header p {
      margin: 3px 0 0;
      font-size: 0.76rem;
      opacity: 0.92;
    }
    @keyframes pulseRing {
      0% { transform: scale(0.85); opacity: 0.85; }
      70% { transform: scale(1.28); opacity: 0; }
      100% { transform: scale(1.28); opacity: 0; }
    }
    .ic-wave {
      transform-origin: 36px 20px;
      animation: pulseRing 2.4s infinite ease-out;
    }
    main {
      max-width: 720px;
      margin: 0 auto;
      padding: 14px;
    }
    .tabs {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr));
      gap: 6px;
      margin-bottom: 12px;
    }
    .tab-btn {
      padding: 10px 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
      font-weight: 700;
      font-size: 0.85rem;
      border-radius: 8px;
      cursor: pointer;
    }
    .tab-btn.active {
      background: var(--primary);
      color: #fff;
      border-color: var(--primary);
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 14px;
      margin-bottom: 12px;
      box-shadow: 0 1px 3px rgba(11, 110, 79, 0.05);
    }
    .field {
      margin-bottom: 12px;
      position: relative;
    }
    .field:last-child { margin-bottom: 0; }
    .field label {
      display: block;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--muted);
      margin-bottom: 4px;
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      position: relative;
    }
    .input-wrap {
      position: relative;
      flex: 1 1 10rem;
      min-width: min(100%, 9.5rem);
      width: 100%;
    }
    input {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 1rem;
      background: #fff;
    }
    input:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 2px rgba(11, 110, 79, 0.15);
    }
    .ac-dropdown {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      background: #ffffff;
      border: 1px solid #b8cbc2;
      border-radius: 8px;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.14);
      max-height: 220px;
      overflow-y: auto;
      z-index: 1000;
    }
    .ac-item {
      padding: 9px 12px;
      border-bottom: 1px solid #eef3f0;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.92rem;
    }
    .ac-item:last-child { border-bottom: none; }
    .ac-item:hover { background: #eaf5f0; }
    .ac-station {
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .ac-lines {
      font-size: 0.72rem;
      color: var(--muted);
    }
    .btn {
      padding: 10px 14px;
      border: none;
      border-radius: 8px;
      background: var(--primary);
      color: #fff;
      font-weight: 700;
      font-size: 0.92rem;
      cursor: pointer;
      white-space: nowrap;
    }
    .btn:hover { background: var(--primary-dark); }
    .btn-sub {
      background: #eef3f0;
      color: var(--primary-dark);
      border: 1px solid var(--border);
    }
    .seg-group {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 6.5rem), 1fr));
      gap: 6px;
    }
    #seg-extra {
      grid-template-columns: repeat(2, 1fr);
    }
    @media (min-width: 520px) {
      #seg-extra {
        grid-template-columns: repeat(4, 1fr);
      }
    }
    .split-must-stop-count {
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--primary-dark);
      background: #e8f5ee;
      border: 1px solid #b7d8ca;
      border-radius: 999px;
      padding: 1px 8px;
      white-space: nowrap;
    }
    .split-must-stop-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }
    .split-must-stop-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 8px 4px 10px;
      border-radius: 999px;
      background: #e8f5ee;
      border: 1px solid #7fc3a5;
      color: #0b4f3a;
      font-size: 0.78rem;
      font-weight: 700;
    }
    .split-must-stop-remove {
      border: none;
      background: rgba(11, 110, 79, 0.14);
      color: #0b4f3a;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      font-size: 0.75rem;
      line-height: 1;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
    }
    .split-must-stop-remove:hover {
      background: var(--primary);
      color: #fff;
    }
    .st-via.is-must-stop {
      background: #e8f5ee;
      border-color: #0b6e4f;
      color: #0b4f3a;
      box-shadow: 0 0 0 1px rgba(11, 110, 79, 0.18);
    }
    .seg-btn {
      padding: 7px 6px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: #f6f9f7;
      color: var(--muted);
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      text-align: center;
    }
    .seg-btn.active {
      background: var(--primary);
      color: #fff;
      border-color: var(--primary);
    }
    .chips-hint {
      font-size: 0.75rem;
      color: var(--muted);
      margin-top: 4px;
    }
    .error-banner {
      padding: 9px 12px;
      border-radius: 8px;
      background: var(--err-bg);
      color: var(--err-fg);
      font-size: 0.82rem;
      font-weight: 600;
      margin-top: 6px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
      max-height: 200px;
      overflow-y: auto;
    }
    .chip {
      padding: 6px 11px;
      border-radius: 999px;
      background: #eef3f0;
      border: 1px solid var(--border);
      font-size: 0.8rem;
      cursor: pointer;
      user-select: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .chip:hover { border-color: var(--primary); }
    .chip.active {
      background: var(--primary);
      color: #fff;
      border-color: var(--primary);
      font-weight: 700;
    }
    .chip-target.active {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
    }
    #r-fare-chips .chip.active {
      position: relative;
      z-index: 2;
      box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--primary);
      transform: none;
    }
    #r-fare-chips .chip.chip-target.active {
      box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--accent);
    }
    #r-fare-chips .chip.active::before {
      content: '✓ ';
      font-weight: 800;
    }

    .result-fare-pill {
      display: inline-block;
      padding: 1px 9px;
      margin: 0 3px;
      border-radius: 999px;
      background: #0b6e4f;
      color: #fff;
      font-size: 0.94em;
      font-weight: 800;
      vertical-align: baseline;
      font-variant-numeric: tabular-nums;
    }
    .chip-near {
      background: #eef7f3;
      border-color: #b7d8ca;
      color: var(--primary-dark);
    }
    .chip-line {
      background: #f5f7f6;
      border-color: #cfd9d4;
      color: #2f3e37;
      font-size: 0.75rem;
      padding: 5px 10px;
    }
    .chip small {
      opacity: 0.85;
      font-size: 0.7rem;
    }
    .line-dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    /* Train face mini icon */
    .train-face-icon {
      display: inline-block;
      width: 1.28em;
      height: 1.17em;
      vertical-align: -0.18em;
      flex-shrink: 0;
    }
    .routemap-title-icon {
      width: 1.38em;
      height: 1.26em;
      vertical-align: 0;
    }
`;
