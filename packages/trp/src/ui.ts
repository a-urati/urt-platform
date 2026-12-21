export function renderAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TRP | Suica同一運賃・分割ルート計算ナビ</title>
  <style>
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
      flex: 1;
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

    .selected-fare-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      padding: 7px 10px;
      margin-bottom: 7px;
      border-radius: 8px;
      background: linear-gradient(135deg, #e8f5ee 0%, #f0fdf4 100%);
      border: 1.5px solid #0b6e4f;
      box-shadow: 0 1px 4px rgba(11, 110, 79, 0.1);
    }
    .selected-fare-banner.hidden { display: none; }
    .selected-fare-origin {
      font-size: 0.76rem;
      font-weight: 700;
      color: #1e293b;
    }
    .selected-fare-arrow {
      font-size: 0.76rem;
      font-weight: 800;
      color: #0b6e4f;
    }
    .selected-fare-amount {
      display: inline-flex;
      align-items: center;
      padding: 2px 10px;
      border-radius: 999px;
      background: #0b6e4f;
      color: #fff;
      font-size: 0.96rem;
      font-weight: 800;
      letter-spacing: 0.02em;
      font-variant-numeric: tabular-nums;
    }
    .selected-fare-count {
      font-size: 0.76rem;
      font-weight: 800;
      color: #0b6e4f;
      background: #fff;
      border: 1px solid #b7d8ca;
      padding: 1px 8px;
      border-radius: 999px;
    }
    .selected-fare-sync {
      margin-left: auto;
      font-size: 0.68rem;
      font-weight: 600;
      color: #475569;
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
    .line-tag {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 0.72rem;
      font-weight: 600;
      color: #2f3e37;
      background: #f1f5f3;
      border: 1px solid #d5e0db;
      padding: 1px 7px;
      border-radius: 4px;
      margin-left: 5px;
      vertical-align: middle;
    }
    .routemap-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 8px;
    }
    .routemap-title {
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
    .badge-suica-ok { background: #e8f8f0; color: #0a6e3d; border: 1px solid #b8e6cd; }
    .badge-suica-ng { background: #fff1f0; color: #b42318; border: 1px solid #f5c2c0; }
    .leg-arrow-btn.non-suica { border-style: dashed; border-color: #d9534f; }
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
    .leg-arrow-btn { border: none; background: transparent; padding: 2px 6px; border-radius: 6px; font: inherit; cursor: pointer; transition: background 0.15s; }
    .leg-arrow-btn:hover { background: rgba(11, 110, 79, 0.12); }
    .leg-arrow-btn.unverified { outline: 1px dashed #d97706; }
    .leg-arrow-btn.flagged { outline: 1px solid #b42318; background: #fef2f2; }
    .verify-modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 9999; }
    .verify-modal-backdrop.hidden { display: none; }
    .verify-modal { width: 100%; max-width: 520px; max-height: 90vh; overflow-y: auto; background: #fff; border-radius: 14px; padding: 18px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25); color: #1e293b; }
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
    .verify-row input { flex: 1; min-width: min(100%, 7.5rem); padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.88rem; }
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

    .fare-selector-box { border: 1px solid #d7e5de; border-radius: 10px; background: #f9fcfa; padding: 9px 10px 10px; margin-top: 4px; }
    .fare-selector-box .chips-hint { margin: 0 0 6px; font-size: 0.78rem; font-weight: 700; color: #1e293b; }
    .fare-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 8px; margin: 0 0 8px; padding: 6px 8px; border-radius: 8px; background: #eef6f2; border: 1px solid #dcebe3; }
    .fare-tool-btn { display: inline-flex; align-items: center; gap: 6px; padding: 4px 6px 4px 11px; font-size: 12px; font-weight: 600; border-radius: 999px; border: 1px solid #cbd5e1; background: #fff; color: #334155; cursor: pointer; white-space: nowrap; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
    .fare-tool-btn:hover { background: #f8fafc; border-color: #94a3b8; }
    .fare-tool-btn.has-items { border-color: #0b6e4f; background: #f0fdf4; color: #0b6e4f; }
    .fare-tool-btn.has-items:hover { background: #dcfce7; border-color: #0b6e4f; }
    .fare-tool-btn.open, .fare-tool-btn.active { border-color: #0b6e4f; background: #0b6e4f; color: #fff; }
    .fare-tool-btn.open:hover, .fare-tool-btn.active:hover { background: #095a40; border-color: #095a40; color: #fff; }
    .fare-tool-sub { display: inline-flex; align-items: center; gap: 2px; padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #f1f5f9; color: #475569; }
    .fare-tool-btn.has-items .fare-tool-sub { background: #dcfce7; color: #0b6e4f; }
    .fare-tool-btn.open .fare-tool-sub, .fare-tool-btn.active .fare-tool-sub { background: rgba(255, 255, 255, 0.22); color: #fff; }
    .fare-tool-chevron { width: 12px; height: 12px; display: inline-block; flex-shrink: 0; transition: transform 0.18s ease; }
    .fare-tool-btn[aria-expanded="true"] .fare-tool-chevron { transform: rotate(180deg); }
    .fare-zero-group { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; max-width: 100%; }
    .fare-zero-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; font-size: 12px; font-weight: 600; border-radius: 999px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; cursor: pointer; user-select: none; box-sizing: border-box; max-width: 100%; flex-shrink: 0; }
    .fare-zero-toggle > span { white-space: nowrap; }
    .fare-zero-note { font-size: 11px; color: var(--muted); line-height: 1.35; flex: 1 1 auto; min-width: 0; }
    .fare-zero-toggle input { margin: 0; accent-color: #0b6e4f; cursor: pointer; }
    .fare-zero-toggle.active { border-color: #0b6e4f; background: #e8f5ee; color: #0b6e4f; }
    .fare-pin-panel { border: 1px solid #0b6e4f; border-radius: 10px; background: #f8fafc; padding: 10px; margin: 0 0 8px; box-shadow: 0 2px 6px rgba(11, 110, 79, 0.08); }
    .fare-pin-panel.hidden { display: none; }
    .fare-pin-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .fare-pin-input { flex: 1 1 150px; min-width: 120px; padding: 6px 10px; font-size: 13px; border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; }
    .fare-pin-action { padding: 6px 12px; font-size: 12px; font-weight: 600; border-radius: 8px; border: 1px solid #0b6e4f; background: #0b6e4f; color: #fff; cursor: pointer; }
    .fare-pin-action.secondary { border-color: #cbd5e1; background: #fff; color: #475569; }
    .fare-pin-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .fare-pin-tag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; font-size: 12px; font-weight: 600; border-radius: 999px; border: 1px solid #0b6e4f; background: #e8f5ee; color: #0b6e4f; }
    .fare-pin-tag button { border: none; background: transparent; color: #0b6e4f; font-size: 13px; line-height: 1; cursor: pointer; padding: 0 2px; }
    .fare-pin-msg { font-size: 11px; color: #b91c1c; margin-top: 4px; line-height: 1.45; }
    .fare-pin-msg.ok { color: #0b6e4f; }
    .fare-pin-suggest { margin-top: 6px; display: flex; flex-direction: column; gap: 6px; }
    .fare-pin-suggest.hidden { display: none; }
    .fare-pin-suggest-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 11px; color: #334155; }
    .fare-pin-suggest-label { font-weight: 700; color: #475569; }
    .fare-pin-suggest-btn { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; font-size: 12px; font-weight: 600; border-radius: 999px; border: 1px solid #cbd5e1; background: #fff; color: #1e293b; cursor: pointer; }
    .fare-pin-suggest-btn:hover { border-color: #0b6e4f; background: #f0fdf4; color: #0b6e4f; }
    .fare-pin-suggest-btn.closest { border-color: #0b6e4f; background: #f0fdf4; color: #0b6e4f; font-weight: 700; }
    .fare-pin-suggest-btn.added { border-color: #cbd5e1; background: #f1f5f9; color: #64748b; cursor: default; font-weight: 600; }
    .fare-pin-suggest-meta { font-size: 10px; font-weight: 600; color: #64748b; }
    .fare-pin-suggest-btn.closest .fare-pin-suggest-meta { color: #0b6e4f; opacity: 0.85; }
    .fare-pin-suggest-zero { font-size: 10px; font-weight: 600; color: #94a3b8; }
    .ac-item.ac-exact { background: #f0fdf4; font-weight: 700; }
    .chip.chip-pinned { border-color: #0b6e4f; font-weight: 700; }
    .chip.chip-empty { background: #f1f5f9 !important; border-color: #e2e8f0 !important; color: #94a3b8 !important; cursor: not-allowed; box-shadow: none; }
    .chip.chip-pinned.chip-empty { border-style: dashed; border-color: #94a3b8 !important; }
    .fare-chip-divider { display: inline-block; width: 1px; height: 22px; background: #cbd5e1; margin: 0 4px; align-self: center; }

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
    .routemap-collapse-btn { padding: 4px 10px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #cbd5e1; background: #fff; color: #334155; cursor: pointer; }
    .routemap-collapse-btn:hover { border-color: var(--primary); color: var(--primary-dark); background: #f0fdf4; }
    #routemap-panel.is-collapsed { border-left: 4px solid var(--rm-line-color, var(--primary)); padding-bottom: 10px; }
    #routemap-panel.is-collapsed .routemap-header { margin-bottom: 6px; cursor: pointer; }
    #routemap-panel.is-collapsed .routemap-collapse-btn { border-color: var(--primary); background: #e8f5ee; color: var(--primary-dark); }
    #routemap-panel.is-collapsed .routemap-collapse-btn:hover { background: #d1fae5; }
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
    .reachable-results-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
    .reachable-results-head h3 { margin: 0; flex: 1 1 220px; min-width: 0; }
    .suica-seg-group { display: inline-flex; flex-wrap: wrap; align-items: center; max-width: 100%; padding: 2px; border-radius: 12px; background: #eef2f6; border: 1px solid #cbd5e1; gap: 2px; }
    .suica-seg-btn { border: none; background: transparent; color: #475569; font-size: 0.72rem; font-weight: 700; padding: 4px 10px; border-radius: 9px; cursor: pointer; white-space: normal; text-align: center; transition: background 0.12s ease, color 0.12s ease; }
    .suica-seg-btn:hover { color: #0f172a; }
    .suica-seg-btn.active { background: #0b6e4f; color: #fff; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12); }
    .zone-clear-inline { margin-left: 5px; padding: 0 5px; border: none; border-radius: 999px; background: rgba(255,255,255,0.28); color: inherit; font-size: 0.68rem; font-weight: 800; cursor: pointer; line-height: 1.35; }
    .zone-clear-inline:hover { background: rgba(255,255,255,0.46); }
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
    .ekimei-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 10rem), 1fr)); gap: 8px; }
    @media (min-width: 640px) { .ekimei-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 12.5rem), 1fr)); } }
    .ekimei-board { display: flex; flex-direction: column; justify-content: space-between; border-radius: 9px; border: 1px solid #cbd5e1; background: #fff; overflow: hidden; cursor: pointer; transition: transform 0.1s ease, border-color 0.12s ease, box-shadow 0.12s ease; }
    .ekimei-board:hover { border-color: var(--primary); box-shadow: 0 2px 8px rgba(11, 110, 79, 0.12); transform: translateY(-1px); }
    .ekimei-board:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
    .ekimei-board.is-discrepancy { border-color: #fca5a5; background: #fffafa; }
    .ekimei-board.is-suica-ng { border-color: #fecaca; }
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
    .routemap-actions { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .btn-near-line { padding: 4px 9px; font-size: 0.74rem; font-weight: 700; border-radius: 7px; border: 1px solid #b7d8ca; background: #eef7f3; color: var(--primary-dark); cursor: pointer; }
    .btn-near-line:hover { background: #dcf0e6; }
    .freq-origins-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 6px; font-size: 0.74rem; }
    .freq-origins-label { color: var(--muted); font-weight: 700; white-space: nowrap; }
    .btn-pin-origin { padding: 3px 9px; font-size: 0.72rem; font-weight: 700; border-radius: 999px; border: 1px solid #0b6e4f; background: #fff; color: #0b6e4f; cursor: pointer; white-space: nowrap; }
    .btn-pin-origin:hover:not(:disabled) { border-color: var(--primary); background: #eef7f3; color: var(--primary-dark); }
    .btn-pin-origin.pinned, .btn-pin-origin:disabled { border-color: #b7d8ca; background: #e8f5ee; color: #0b6e4f; cursor: default; opacity: 0.92; }
    .chip-origin-pinned { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--primary); background: #e8f5ee; color: var(--primary-dark); font-weight: 700; }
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

    /* Combobox & Line-grouped station pickers */
    .ac-combo-shell { position: relative; display: flex; align-items: center; flex: 1 1 auto; min-width: 0; }
    .ac-combo-shell > input { width: 100%; padding-right: 32px !important; box-sizing: border-box; }
    .ac-combo-btn { position: absolute; right: 3px; top: 50%; transform: translateY(-50%); width: 26px; height: 26px; border: none; border-radius: 6px; background: transparent; color: #475569; font-size: 0.86rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; }
    .ac-combo-btn:hover { background: #eef5f1; color: var(--primary-dark); }
    .ac-head-bar { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 10px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 0.72rem; color: var(--muted); position: sticky; top: 0; z-index: 2; }
    .ac-group-toggle { border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 999px; padding: 2px 8px; font-size: 0.7rem; font-weight: 700; cursor: pointer; }
    .ac-group-toggle.active { border-color: var(--primary); background: #e8f5ee; color: var(--primary-dark); }
    .ac-section-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 4px 10px; background: #f1f5f9; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; font-size: 0.71rem; font-weight: 700; color: #334155; }
    .ac-section-head-left { display: inline-flex; align-items: center; gap: 5px; }
    .ac-section-badge { font-size: 0.66rem; font-weight: 700; color: var(--primary-dark); background: #e8f5ee; border-radius: 999px; padding: 0 6px; }
    .ac-history-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 10px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 0.72rem; color: #334155; }
    .ac-history-clear { border: 1px solid #fecaca; background: #fff5f5; color: #b91c1c; border-radius: 6px; padding: 2px 8px; font-size: 0.7rem; font-weight: 700; cursor: pointer; }
    .ac-history-clear:hover:not(:disabled) { background: #fee2e2; }
    .ac-history-clear:disabled { opacity: 0.45; cursor: not-allowed; }
    .ac-history-switch { display: inline-flex; align-items: center; gap: 5px; border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 999px; padding: 2px 9px; font-size: 0.7rem; font-weight: 700; cursor: pointer; }
    .ac-history-switch[aria-checked="true"] { border-color: var(--primary); background: #e8f5ee; color: var(--primary-dark); }
    .ac-history-switch-dot { width: 7px; height: 7px; border-radius: 50%; background: #94a3b8; display: inline-block; }
    .ac-history-switch[aria-checked="true"] .ac-history-switch-dot { background: var(--primary); }
    .ac-item { position: relative; gap: 8px; }
    .ac-station { min-width: 0; flex-wrap: wrap; row-gap: 2px; }
    .ac-meta-tag { display: inline-block; margin-left: 4px; padding: 0 5px; border-radius: 999px; background: #e2e8f0; color: #334155; font-size: 0.65rem; font-weight: 700; line-height: 1.45; }
    .ac-item.ac-exact { background: #edf8f2; box-shadow: inset 3px 0 0 var(--primary); }
    .ac-item.ac-exact:hover { background: #e1f3ea; }
    .ac-item.ac-exact .line-dot { box-shadow: 0 0 0 2px #fff, 0 0 0 3.5px var(--primary); }
    .ac-item.ac-exact::after { content: '完全一致'; position: absolute; right: 8px; bottom: 2px; font-size: 0.6rem; font-weight: 800; letter-spacing: 0.04em; color: rgba(11, 110, 79, 0.24); pointer-events: none; }
    @media (max-width: 520px) {
      .ac-item { flex-direction: column; align-items: flex-start; gap: 2px; padding-top: 7px; padding-bottom: 7px; }
      .ac-lines { font-size: 0.68rem; max-width: 100%; padding-left: 14px; text-align: left; white-space: normal; }
    }
    .kana-picker-head-actions { display: inline-flex; align-items: center; gap: 6px; }
    .kana-line-groups { display: flex; flex-direction: column; gap: 8px; width: 100%; }
    .kana-line-group { border: 1px solid #dce6e1; border-radius: 8px; padding: 6px 8px; background: #fbfdfb; }
    .kana-line-group-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 5px; font-size: 0.74rem; font-weight: 700; color: #1f2d26; }
    .kana-line-group-list { display: flex; flex-wrap: wrap; gap: 5px; }

    /* Route map complementary zone window & intermediate folding */
    #routemap-current-line-title { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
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
    .rm-act-btn.undo { border-color: #94a3b8; background: #fff; color: #334155; }
    .rm-act-btn.close { padding: 4px 8px; border-color: transparent; background: transparent; color: #64748b; font-size: 0.86rem; }
    .rm-act-btn.close:hover { background: rgba(15, 23, 42, 0.06); color: #0f172a; }
    .rm-act-btn:disabled { opacity: 0.55; cursor: wait; }
    .st-stop.same-fare .st-circle { background: #fef3c7; border-color: #d97706 !important; box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.25); }
    .st-stop.same-fare .st-label { color: #92400e; background: #fef3c7; border-radius: 4px; padding: 1px 4px; }
    .st-fare-tag { margin-top: 2px; font-size: 0.65rem; font-weight: 700; color: #92400e; background: #fef3c7; border: 1px solid #fcd34d; border-radius: 999px; padding: 0 4px; line-height: 1.3; }
    .st-stop.dim-fare { opacity: 0.55; }

    /* Phase 2: Grouped equivalent split candidates */
    .split-alt-details { margin-top: 6px; font-size: 0.78rem; color: #334155; }
    .split-alt-details > summary { cursor: pointer; font-weight: 700; color: var(--primary-dark); }
    .split-alt-list { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
    .split-alt-chip { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px; background: #eef5f1; border: 1px solid #c5ddd1; font-size: 0.74rem; color: #1f2d26; }

    /* Phase 1: Unified pin drawer & list tap-to-pin */
    .fare-toolbar { align-items: flex-start; }
    .fare-pin-wrap { display: inline-flex; flex-direction: column; max-width: 100%; }
    .fare-pin-wrap.open { flex: 1 1 100%; width: 100%; }
    .fare-pin-wrap.open .fare-tool-btn { width: 100%; justify-content: space-between; border-radius: 10px 10px 0 0; padding: 7px 10px 7px 12px; }
    .fare-pin-wrap .fare-pin-panel { margin: 0; border-top: none; border-radius: 0 0 10px 10px; }
    .fare-pin-row { flex-wrap: nowrap; }
    .fare-pin-input { flex: 1 1 90px; min-width: 0; max-width: 170px; padding: 6px 8px; }
    .fare-pin-action { white-space: nowrap; flex-shrink: 0; padding: 6px 10px; }
    .fare-pin-tap-hint { margin-top: 6px; font-size: 11px; color: #0b6e4f; background: #ecfdf5; border: 1px dashed #6ee7b7; border-radius: 6px; padding: 4px 8px; line-height: 1.4; }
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
    .fare-pin-selected-btn.is-pinned {
      border-color: #b7d8ca;
      background: #f0fdf4;
      color: #0b6e4f;
    }
    .fare-lane-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 5px 8px;
      margin: 0;
    }
    .fare-lane-head-left {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      min-width: 0;
    }
    .fare-lane-controls {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .fare-pin-select {
      max-width: 210px;
      min-width: 145px;
      padding: 3px 8px;
      font-size: 0.74rem;
      font-weight: 600;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #fff;
      color: #1e293b;
      cursor: pointer;
    }
    .fare-pin-select:focus { outline: none; border-color: #0b6e4f; }
    .fare-edit-toggle {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 9px;
      font-size: 0.74rem;
      font-weight: 700;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #fff;
      color: #334155;
      cursor: pointer;
      white-space: nowrap;
    }
    .fare-edit-toggle.active {
      border-color: #0b6e4f;
      background: #0b6e4f;
      color: #fff;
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
    .fare-lane {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 2px;
      width: 100%;
      min-width: 0;
    }
    .fare-lane + .fare-lane {
      padding-top: 6px;
      border-top: 1px dashed #dcebe3;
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
      .fare-pin-select { max-width: 170px; min-width: 125px; font-size: 0.7rem; }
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
      align-items: center;
      gap: 6px;
      padding-top: 6px;
      border-top: 1px solid #cce6da;
      min-width: 0;
    }
    .fare-cockpit-pinned .fare-lane-tag.is-stacked {
      display: inline-flex;
      flex-direction: column;
      align-items: flex-end;
      justify-content: center;
      gap: 1px;
      flex: 0 0 auto;
      padding: 2px 7px 2px 1px;
      background: transparent;
      border: none;
      border-right: 1px solid #cce6da;
      border-radius: 0;
      user-select: none;
    }
    .fare-lane-tag-main {
      font-size: 0.68rem;
      font-weight: 800;
      line-height: 1.15;
      color: #1b5e43;
      white-space: nowrap;
    }
    .fare-lane-tag-sub {
      font-size: 0.62rem;
      font-weight: 700;
      line-height: 1.1;
      color: #64748b;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .fare-cockpit-pinned .fare-lane-scroll {
      padding: 3px 4px 5px;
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
    .fare-pinned-quick-bar {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
      min-width: 0;
    }
    .fare-pinned-quick-bar.hidden { display: none; }
    .fare-quick-origin {
      font-size: 0.76rem;
      font-weight: 700;
      color: #0b6e4f;
      white-space: nowrap;
    }
    .fare-quick-btn {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 2px 9px;
      border-radius: 999px;
      border: 1.5px solid #0b6e4f;
      background: #fff;
      color: #0b6e4f;
      font-size: 0.75rem;
      font-weight: 700;
      line-height: 1.35;
      cursor: pointer;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
      transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
    }
    .fare-quick-btn:hover:not(:disabled) { background: #e8f5ee; }
    .fare-quick-btn.active {
      background: #0b6e4f;
      color: #fff;
      border-color: #0b6e4f;
      box-shadow: 0 1px 3px rgba(11, 110, 79, 0.24);
    }
    .fare-quick-btn.active::before {
      content: '✓ ';
      font-weight: 800;
    }
    .fare-quick-btn:disabled {
      border-style: dashed;
      border-color: #94a3b8;
      background: #f8fafc;
      color: #94a3b8;
      cursor: not-allowed;
    }
    .fare-quick-cnt {
      font-size: 0.66rem;
      font-weight: 600;
      opacity: 0.82;
    }

    /* Phase 1: Kana autocomplete & 50-on station picker */
    .btn-kana { padding: 8px 10px; font-size: 0.82rem; white-space: nowrap; flex-shrink: 0; }
    .btn-kana.active { background: var(--primary); color: #fff; border-color: var(--primary); }
    .ac-kana { font-size: 0.72rem; color: var(--muted); font-weight: 400; margin-left: 4px; }
    .ac-footer { padding: 7px 10px; border-top: 1px solid #e2e8f0; background: #f8fafc; font-size: 0.78rem; color: var(--primary); font-weight: 700; text-align: center; cursor: pointer; }
    .ac-footer:hover { background: #eef7f3; }
    .kana-picker { margin-top: 8px; border: 1px solid #b7d8ca; border-radius: 10px; background: #f8fbf9; padding: 8px; }
    .kana-picker.hidden { display: none; }
    .kana-picker-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px; }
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
    .kana-st-btn { display: inline-flex; align-items: center; gap: 4px; border: 1px solid #d5e0db; background: #fff; color: var(--text); border-radius: 999px; padding: 4px 9px; font-size: 0.78rem; font-weight: 600; cursor: pointer; }
    .kana-st-btn:hover { border-color: var(--primary); background: #eef7f3; }
    .kana-st-btn small { font-size: 0.68rem; color: var(--muted); font-weight: 400; }
  </style>
</head>
<body>
  <header>
    <div class="header-inner">
      <div class="header-title-wrap">
        <svg width="46" height="40" viewBox="0 0 46 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect x="2" y="8" width="26" height="22" rx="4" fill="#ffffff" fill-opacity="0.16" stroke="#ffffff" stroke-width="1.6"/>
          <rect x="5" y="12" width="20" height="7" rx="1.5" fill="#d7f3e7"/>
          <rect x="2" y="21" width="26" height="3" fill="#6ee7b7"/>
          <circle cx="8" cy="27" r="1.6" fill="#ffffff"/>
          <circle cx="22" cy="27" r="1.6" fill="#ffffff"/>
          <rect x="27" y="13" width="15" height="11" rx="2.5" fill="#fbbf24" stroke="#ffffff" stroke-width="1.4"/>
          <path d="M31 17.5H38" stroke="#78350f" stroke-width="1.4" stroke-linecap="round"/>
          <circle class="ic-wave" cx="36" cy="20" r="8" stroke="#a7f3d0" stroke-width="1.5"/>
        </svg>
        <div>
          <h1>TRP — Suica同一運賃・分割ナビ</h1>
          <p>JR東日本SuicaエリアのIC実運賃逆引き＆多段途中下車パズル計算</p>
        </div>
      </div>
          <button type="button" id="ios-font-toggle" class="ios-font-toggle hidden" aria-label="文字サイズを切り替え（iOS用）" title="文字サイズを切り替え（標準 / 大 / 特大）">文字 標準</button>
    </div>
  </header>
  <main>
    <div class="tabs">
      <button class="tab-btn active" id="tab-reachable" type="button">◯円で行ける駅を探す</button>
      <button class="tab-btn" id="tab-split" type="button">途中下車・分割ルート</button>
    </div>

    <section id="panel-reachable" class="card">
      <div class="field">
        <label>1. 出発駅（漢字・読み仮名入力 / 50音 / 路線図から選択）</label>
        <div class="row">
          <div class="input-wrap">
            <input id="r-from" autocomplete="off" placeholder="例: 東京 / とうきょう / 新宿" />
            <div class="ac-dropdown hidden" id="ac-r-from"></div>
          </div>
          <button class="btn btn-sub btn-kana" id="btn-r-from-kana" type="button" aria-expanded="false" aria-controls="kp-r-from">50音</button>
          <button class="btn btn-sub" id="btn-r-nearest" type="button">現在地</button>
        </div>
        <div class="kana-picker hidden" id="kp-r-from"></div>
        <div class="freq-origins-bar hidden" id="r-freq-origins"></div>
        <div class="chips hidden" id="r-nearest-chips"></div>
      </div>
      <div class="field">
        <div class="fare-field-head">
          <label class="fare-field-label">2. 行きたいIC運賃</label>
          <span class="fare-head-status hidden" id="r-fare-status" aria-live="polite"></span>
          <div class="fare-pinned-quick-bar hidden" id="r-pinned-quick-bar" aria-label="狙い目固定運賃のクイック選択"></div>
        </div>
        <div class="fare-selector-box">
          <div class="selected-fare-banner hidden" id="r-selected-fare-banner" aria-live="polite"></div>
          <div class="chips-hint" id="r-fares-hint">※出発駅を選ぶと、その駅から実際に行ける全IC運賃の一覧が表示されます</div>
          <div class="chips" id="r-fare-chips"></div>
        </div>
      </div>
    </section>

    <section id="panel-split" class="card hidden">
      <div class="field">
        <label>出発駅</label>
        <div class="row">
          <div class="input-wrap">
            <input id="s-from" autocomplete="off" placeholder="例: 東京 / とうきょう / 大宮" />
            <div class="ac-dropdown hidden" id="ac-s-from"></div>
          </div>
          <button class="btn btn-sub btn-kana" id="btn-s-from-kana" type="button" aria-expanded="false" aria-controls="kp-s-from">50音</button>
          <button class="btn btn-sub" id="btn-s-nearest" type="button">現在地</button>
        </div>
        <div class="kana-picker hidden" id="kp-s-from"></div>
        <div class="freq-origins-bar hidden" id="s-freq-origins"></div>
        <div class="chips hidden" id="s-nearest-chips"></div>
      </div>
      <div class="field">
        <label>到着駅</label>
        <div class="row">
          <div class="input-wrap">
            <input id="s-to" autocomplete="off" placeholder="例: 横浜 / よこはま / 八王子" />
            <div class="ac-dropdown hidden" id="ac-s-to"></div>
          </div>
          <button class="btn btn-sub btn-kana" id="btn-s-to-kana" type="button" aria-expanded="false" aria-controls="kp-s-to">50音</button>
        </div>
        <div class="kana-picker hidden" id="kp-s-to"></div>
      </div>
      <div class="field">
        <label>回収したいIC運賃（複数タップ可・未選択ならゾロ目/節約を自動探索）</label>
        <div class="chips-hint" id="s-target-hint">※出発駅を選ぶと、利用可能なIC運賃チップが表示されます（直接入力も可）</div>
        <div class="chips" id="s-target-chips"></div>
        <input id="s-target-custom" type="text" placeholder="直接指定（カンマ区切り可 例: 155, 199, 209）" style="margin-top:6px; font-size:0.88rem; padding:8px 10px;" />
      </div>
      <div class="field">
        <label>途中下車の最大回数</label>
        <div class="seg-group" id="seg-stops">
          <button type="button" class="seg-btn" data-val="1">1回まで（2分割）</button>
          <button type="button" class="seg-btn active" data-val="2">2回まで（3分割）</button>
          <button type="button" class="seg-btn" data-val="3">3回まで（4分割）</button>
        </div>
      </div>
      <div class="field">
        <label>通し運賃からの許容上乗せ額</label>
        <div class="seg-group" id="seg-extra">
          <button type="button" class="seg-btn" data-val="0">同額以下のみ</button>
          <button type="button" class="seg-btn active" data-val="100">+100円まで許容</button>
          <button type="button" class="seg-btn" data-val="250">+250円まで許容</button>
        </div>
      </div>
      <div class="field">
        <label>Suica利用可否フィルタ</label>
        <div class="seg-group" id="seg-split-suica">
          <button type="button" class="seg-btn active" data-val="0">すべて表示（非対応含む）</button>
          <button type="button" class="seg-btn" data-val="1">Suica利用可能ルートのみ</button>
        </div>
      </div>
      <button class="btn" id="btn-s-search" type="button" style="width:100%">分割ルートを探索</button>
    </section>

    <section id="routemap-panel" class="card">
      <div class="routemap-header" id="routemap-header">
        <div class="routemap-title-wrap">
          <h2 class="routemap-title" id="routemap-title">🗺 路線図から駅をタップして選択</h2>
          <select class="routemap-header-near-select hidden" id="routemap-header-near-select" aria-label="お気に入り・現在地路線を切り替え" title="お気に入り・現在地路線を切り替え"></select>
        </div>
        <div class="routemap-actions">
          <button type="button" class="routemap-collapse-btn" id="btn-routemap-collapse" aria-expanded="true">路線図を畳む ▴</button>
          <button type="button" class="btn-near-line" id="btn-routemap-near-line" title="現在地周辺の路線を一時的に表示">📍 現在地付近</button>
          <div class="target-toggle hidden" id="routemap-split-target">
            <button type="button" class="active" data-target="from">出発駅にセット</button>
            <button type="button" data-target="to">到着駅にセット</button>
          </div>
        </div>
      </div>
      <div class="routemap-collapsed-bar" id="routemap-collapsed-bar" role="button" tabindex="0" aria-label="路線図を開く">
        <div class="routemap-collapsed-meta" id="routemap-collapsed-meta">路線図を開く</div>
        <div class="routemap-mini-rail" aria-hidden="true">
          <span class="routemap-mini-dot"></span>
          <span class="routemap-mini-dot"></span>
          <span class="routemap-mini-dot is-origin"></span>
          <span class="routemap-mini-dot"></span>
          <span class="routemap-mini-dot"></span>
        </div>
      </div>
      <div class="routemap-body" id="routemap-body">
        <div class="routemap-saved-bar" id="routemap-saved-bar"></div>
        <div class="routemap-near-bar hidden" id="routemap-near-bar"></div>
        <div class="routemap-line-picker-bar" id="routemap-line-picker-bar">
          <div class="routemap-line-picker-cur" id="routemap-line-picker-cur">路線を読み込み中...</div>
          <div class="routemap-line-picker-actions">
            <button type="button" class="routemap-save-line-btn" id="btn-routemap-save-line" title="表示中の路線をお気に入り路線に登録／解除">＋ お気に入り</button>
            <button type="button" class="routemap-tabs-toggle" id="btn-routemap-tabs-toggle" aria-expanded="false" aria-controls="routemap-line-tabs">路線を切替 ▾</button>
          </div>
        </div>
        <div class="routemap-groups collapsed" id="routemap-line-tabs"></div>
        <div class="routemap-track">
          <div class="routemap-line-title" id="routemap-current-line-title"></div>
          <div class="routemap-other-hits hidden" id="routemap-other-hits" aria-label="該当駅がある他路線へのショートカット"></div>
          <div class="routemap-viewport" id="routemap-viewport">
            <div class="routemap-float-bar" id="routemap-float-bar">
              <div class="routemap-float-left" id="routemap-float-left"></div>
              <div class="routemap-float-right" id="routemap-float-right"></div>
            </div>
            <div class="routemap-scroller" id="routemap-scroller">
              <div class="station-nodes" id="routemap-station-nodes"></div>
            </div>
          </div>
        </div>
        <div class="chips-hint">※駅ノードをタップすると上の入力欄に反映されます（下の小ドットは乗換路線カラー）</div>
      </div>
    </section>

    <section id="results" class="card hidden"></section>
  </main>
  <footer>
    ※本ツールはJR東日本SuicaエリアのIC運賃計算用ユーティリティです。定期券区間内の乗車はリピートポイント集計対象外となります。
  </footer>

  <script>
    const LINE_STYLE_RULES = [
      { match: '総武快速', color: '#0070b9' },
      { match: '横須賀', color: '#0070b9' },
      { match: '中央・総武', color: '#ffd400' },
      { match: '総武', color: '#ffd400' },
      { match: '南武', color: '#ffd400' },
      { match: '山手', color: '#80c241' },
      { match: '横浜', color: '#7fc342' },
      { match: '京浜東北', color: '#00b2e5' },
      { match: '埼京', color: '#00ac9a' },
      { match: '常磐', color: '#00b261' },
      { match: '東海道', color: '#f68b1e' },
      { match: '宇都宮', color: '#f68b1e' },
      { match: '高崎', color: '#f68b1e' },
      { match: '中央', color: '#f15a22' },
      { match: '武蔵野', color: '#f15a22' },
      { match: '青梅', color: '#f15a22' },
      { match: '川越', color: '#a8a39d' },
      { match: '八高', color: '#a8a39d' }
    ];

    const EVIDENCE_SOURCES = [
      { key: 'ic_gate', label: '実改札・IC履歴' },
      { key: 'jre_official', label: 'JR東日本公式' },
      { key: 'transit_app', label: '乗換案内（Yahoo・ジョルダン等）' },
      { key: 'station_board', label: '駅の運賃表' },
      { key: 'other', label: 'その他' }
    ];

    function getLineColor(lineName) {
      const s = String(lineName || '');
      for (const r of LINE_STYLE_RULES) {
        if (s.includes(r.match)) return r.color;
      }
      return '#0b6e4f';
    }

    function getContrastTextColor(hex) {
      const h = String(hex || '#0b6e4f').replace('#', '');
      if (h.length !== 6) return '#ffffff';
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum > 175 ? '#1b2420' : '#ffffff';
    }

    function shortLineName(lineName) {
      const s = String(lineName || '');
      const idx = s.indexOf('（');
      return idx > 0 ? s.slice(0, idx) : s;
    }

    const StationRegistry = {
      allStations: [],
      byId: new Map(),
      byNormName: new Map(),
      lines: [],
      linesByStationId: new Map(),
      linesByNormName: new Map(),
      loaded: false,
      loadError: '',
      loadPromise: null
    };

    const AppState = {
      currentTab: 'reachable',
      splitPickTarget: 'from',
      activeRouteLine: '',
      reachableSeq: 0,
      splitFaresSeq: 0,
      searchSeq: 0,
      loadedReachableStationId: '',
      loadedSplitStationId: '',
      selectedReachableFare: null,
      lastSearchMode: '',
      lastReachableFromId: '',
      lastReachableFromName: '',
      lastReachableFare: null,
      lastReachableStations: [],
      lastReachableHeader: '',
      selectedLineFilter: 'ALL',
      reachableSuicaOnly: false,
      splitSuicaOnly: false,
      selectedTargetFares: new Set(),
      maxStops: 2,
      maxExtra: 100,
      pinnedFares: [],
      showZeroFares: true,
      fareCatalogOpen: null,
      cockpitDraftFare: null,
      cockpitDraftOriginId: null,
      pinEditorOpen: false,
      loadedReachableFares: [],
      loadedReachableStationDisplay: '',
      lastPinSuggestUnknowns: [],
      routeFareOverlayEnabled: true,
      routeFareOverlayFare: null,
      routeFareMapByStationId: null,
      routeFareStationId: '',
      routeFareSeq: 0,
      openRouteAreas: new Set()
    };

    const PINNED_FARES_STORAGE_KEY = 'trp_pinned_fares_v1';
    const STATION_USAGE_STORAGE_KEY = 'trp_station_usage_v1';
    const PINNED_ORIGINS_STORAGE_KEY = 'trp_pinned_origins_v1';
    function loadPinnedOrigins() {
      try {
        const raw = localStorage.getItem(PINNED_ORIGINS_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed
          .map((item) => ({
            id: item && item.id ? String(item.id) : '',
            name: item && item.name ? cleanDisplayStation(item.name) : ''
          }))
          .filter((item) => item.name);
      } catch (e) {
        return [];
      }
    }
    function savePinnedOrigins(list) {
      try {
        localStorage.setItem(PINNED_ORIGINS_STORAGE_KEY, JSON.stringify(list));
      } catch (e) {}
    }
    function isPinnedOrigin(stationId, stationName) {
      const norm = normalizeStationKey(stationName);
      return loadPinnedOrigins().some((item) => (stationId && item.id === stationId) || (norm && normalizeStationKey(item.name) === norm));
    }
    function togglePinnedOrigin(stationId, stationName) {
      const cleanName = cleanDisplayStation(stationName);
      const norm = normalizeStationKey(cleanName);
      if (!norm) return false;
      const list = loadPinnedOrigins();
      const exists = list.some((item) => (stationId && item.id === stationId) || normalizeStationKey(item.name) === norm);
      const next = exists
        ? list.filter((item) => !((stationId && item.id === stationId) || normalizeStationKey(item.name) === norm))
        : [{ id: stationId || '', name: cleanName }].concat(list).slice(0, 8);
      savePinnedOrigins(next);
      renderFrequentOriginsChips();
      return !exists;
    }
    const HISTORY_ENABLED_STORAGE_KEY = 'trp_history_enabled_v1';
    const FOLD_DEFAULT_STORAGE_KEY = 'trp_routemap_fold_default_v1';
    function loadRouteMapFoldDefault() {
      try {
        const raw = localStorage.getItem(FOLD_DEFAULT_STORAGE_KEY);
        if (raw === '0' || raw === 'false') return false;
        return true;
      } catch (e) {
        return true;
      }
    }
    function saveRouteMapFoldDefault(enabled) {
      try {
        localStorage.setItem(FOLD_DEFAULT_STORAGE_KEY, enabled ? '1' : '0');
      } catch (e) {}
    }
    function isHistoryEnabled() {
      try {
        const raw = localStorage.getItem(HISTORY_ENABLED_STORAGE_KEY);
        if (raw === '0' || raw === 'false') return false;
        return true;
      } catch (e) {
        return true;
      }
    }
    function setHistoryEnabled(enabled) {
      try {
        localStorage.setItem(HISTORY_ENABLED_STORAGE_KEY, enabled ? '1' : '0');
      } catch (e) {}
      renderFrequentOriginsChips();
    }
    function loadStationUsage() {
      try {
        const raw = localStorage.getItem(STATION_USAGE_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (e) {
        return {};
      }
    }
    function clearStationUsage() {
      try {
        localStorage.removeItem(STATION_USAGE_STORAGE_KEY);
      } catch (e) {}
      renderFrequentOriginsChips();
    }
    function recordStationUsage(stationId, stationName, isOrigin) {
      if (!isHistoryEnabled()) return;
      if (!stationId || !stationName) return;
      const countAsOrigin = isOrigin !== false;
      try {
        const usage = loadStationUsage();
        const prev = usage[stationId] || { name: stationName, count: 0, originCount: 0, lastUsed: 0 };
        const prevOrigin = prev.originCount != null ? Number(prev.originCount || 0) : Number(prev.count || 0);
        usage[stationId] = {
          name: cleanDisplayStation(stationName),
          count: Number(prev.count || 0) + 1,
          originCount: prevOrigin + (countAsOrigin ? 1 : 0),
          lastUsed: Date.now()
        };
        localStorage.setItem(STATION_USAGE_STORAGE_KEY, JSON.stringify(usage));
        renderFrequentOriginsChips();
      } catch (e) {}
    }
    function getFrequentOrigins(limit) {
      const usage = loadStationUsage();
      return Object.entries(usage)
        .map(([id, v]) => {
          const cnt = v && v.originCount != null ? Number(v.originCount || 0) : Number(v && v.count || 0);
          return { id, name: v && v.name ? String(v.name) : '', count: cnt, lastUsed: Number(v && v.lastUsed || 0) };
        })
        .filter((x) => x.name && x.count > 0)
        .sort((a, b) => (b.count - a.count) || (b.lastUsed - a.lastUsed))
        .slice(0, limit || 5);
    }
    function getRecentStationHistory(limit) {
      const usage = loadStationUsage();
      return Object.entries(usage)
        .map(([id, v]) => ({
          id,
          name: v && v.name ? String(v.name) : '',
          count: Number(v && v.count || 0),
          lastUsed: Number(v && v.lastUsed || 0)
        }))
        .filter((x) => x.name && x.count > 0)
        .sort((a, b) => (b.lastUsed - a.lastUsed) || (b.count - a.count))
        .slice(0, limit || 10);
    }
    const SHORT_DISTANCE_MAX_FARE = 1500;
    function isShortDistanceFare(fareVal) {
      const n = Number(fareVal);
      return Number.isFinite(n) && n > 0 && n <= SHORT_DISTANCE_MAX_FARE;
    }
    const FareCatalog = {
      loaded: false,
      tokyoMaxFare: 0,
      tokyoFares: [],
      allFares: [],
      loadError: '',
      loadPromise: null
    };

    function loadPinnedFares() {
      try {
        const raw = localStorage.getItem(PINNED_FARES_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return Array.from(new Set(
          parsed.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n >= 100 && n <= 30000)
        )).sort((a, b) => a - b);
      } catch (e) {
        return [];
      }
    }

    function savePinnedFares() {
      try {
        localStorage.setItem(PINNED_FARES_STORAGE_KEY, JSON.stringify(AppState.pinnedFares));
      } catch (e) {}
    }

    AppState.pinnedFares = loadPinnedFares();
    AppState.acGroupByLine = true;
    AppState.routeMapCollapseIntermediate = loadRouteMapFoldDefault();
    AppState.toggledFoldKeys = new Set();
    AppState.expandedFoldContextKey = '';
    AppState.routeMapPendingStation = null;
    AppState.previousReachableOrigin = null;
    AppState.routeMapBrowseDir = null;
    AppState.routeMapDirLineName = '';
    AppState.routeMapAutoScrollUntil = 0;
    AppState.routeMapWatchersBound = false;
    AppState.routeLineHitCache = null;
    AppState.openZeroRouteAreas = new Set();
    AppState.reachableActiveLineOnly = false;
    AppState.nearLineCandidates = [];
    const SAVED_NEAR_LINES_STORAGE_KEY = 'trp_saved_near_lines_v1';
    function loadSavedNearLines() {
      try {
        const raw = localStorage.getItem(SAVED_NEAR_LINES_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const seen = new Set();
        const out = [];
        for (const item of parsed) {
          const name = typeof item === 'string' ? item.trim() : '';
          if (!name || seen.has(name)) continue;
          seen.add(name);
          out.push(name);
        }
        return out;
      } catch (_) {
        return [];
      }
    }
    AppState.savedNearLines = loadSavedNearLines();

    function saveSavedNearLines(nextList) {
      const seen = new Set();
      const cleaned = [];
      for (const item of (Array.isArray(nextList) ? nextList : [])) {
        const name = typeof item === 'string' ? item.trim() : '';
        if (!name || seen.has(name)) continue;
        seen.add(name);
        cleaned.push(name);
      }
      AppState.savedNearLines = cleaned;
      try { localStorage.setItem(SAVED_NEAR_LINES_STORAGE_KEY, JSON.stringify(cleaned)); } catch (_) {}
      if (typeof renderSavedNearLinesBar === 'function') renderSavedNearLinesBar();
      if (typeof renderNearCandidatesBar === 'function') renderNearCandidatesBar();
      if (typeof syncNearLineHeaderSelect === 'function') syncNearLineHeaderSelect();
    }

    function isSavedNearLine(lineName) {
      return Boolean(lineName && Array.isArray(AppState.savedNearLines) && AppState.savedNearLines.includes(lineName));
    }

    function addSavedNearLine(lineName) {
      const name = typeof lineName === 'string' ? lineName.trim() : '';
      if (!name || isSavedNearLine(name)) return;
      saveSavedNearLines(AppState.savedNearLines.concat([name]));
    }

    function removeSavedNearLine(lineName) {
      const name = typeof lineName === 'string' ? lineName.trim() : '';
      if (!name || !isSavedNearLine(name)) return;
      saveSavedNearLines(AppState.savedNearLines.filter((ln) => ln !== name));
    }

    function toggleSavedNearLine(lineName) {
      if (isSavedNearLine(lineName)) removeSavedNearLine(lineName);
      else addSavedNearLine(lineName);
    }
    const ROUTEMAP_TABS_OPEN_KEY = 'trp_routemap_tabs_open_v1';
    AppState.routeLineTabsOpen = (() => {
      try { return localStorage.getItem(ROUTEMAP_TABS_OPEN_KEY) === '1'; } catch (_) { return false; }
    })();

    function setRouteLineTabsOpen(open) {
      AppState.routeLineTabsOpen = Boolean(open);
      try { localStorage.setItem(ROUTEMAP_TABS_OPEN_KEY, AppState.routeLineTabsOpen ? '1' : '0'); } catch (_) {}
      const tabsEl = document.getElementById('routemap-line-tabs');
      const toggleBtn = document.getElementById('btn-routemap-tabs-toggle');
      if (tabsEl) tabsEl.classList.toggle('collapsed', !AppState.routeLineTabsOpen);
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', String(AppState.routeLineTabsOpen));
        toggleBtn.textContent = AppState.routeLineTabsOpen ? '路線一覧を閉じる ▴' : '路線を切替 ▾';
      }
    }

    const ROUTEMAP_COLLAPSED_KEY = 'trp_routemap_collapsed_v1';
    // 初回表示は常に折りたたみ状態で開始し、ヘッダー内の最寄り路線プルダウンから即操作できるようにする
    AppState.routeMapCollapsed = true;

    function setRouteMapCollapsed(collapsed, shouldRender) {
      AppState.routeMapCollapsed = Boolean(collapsed);
      try { localStorage.setItem(ROUTEMAP_COLLAPSED_KEY, AppState.routeMapCollapsed ? '1' : '0'); } catch (_) {}
      const panelEl = document.getElementById('routemap-panel');
      const bodyEl = document.getElementById('routemap-body');
      const btnEl = document.getElementById('btn-routemap-collapse');
      const titleEl = document.getElementById('routemap-title');
      if (panelEl) panelEl.classList.toggle('is-collapsed', AppState.routeMapCollapsed);
      if (bodyEl) bodyEl.classList.toggle('collapsed', AppState.routeMapCollapsed);
      if (titleEl) {
        titleEl.textContent = AppState.routeMapCollapsed ? '🗺 路線図（折りたたみ中）' : '🗺 路線図から駅をタップして選択';
      }
      if (btnEl) {
        btnEl.textContent = AppState.routeMapCollapsed ? '路線図を開く ▾' : '路線図を畳む ▴';
        btnEl.setAttribute('aria-expanded', String(!AppState.routeMapCollapsed));
      }
      if (shouldRender && !AppState.routeMapCollapsed) {
        renderRouteMap(true);
      }
    }

    (() => {
      const bindCollapse = () => {
        setRouteMapCollapsed(AppState.routeMapCollapsed, false);
        setRouteLineTabsOpen(AppState.routeLineTabsOpen);
        const btnEl = document.getElementById('btn-routemap-collapse');
        if (btnEl && !btnEl.dataset.bound) {
          btnEl.dataset.bound = '1';
          btnEl.addEventListener('click', (ev) => {
            ev.stopPropagation();
            setRouteMapCollapsed(!AppState.routeMapCollapsed, true);
          });
        }
        const collapsedBar = document.getElementById('routemap-collapsed-bar');
        if (collapsedBar && !collapsedBar.dataset.bound) {
          collapsedBar.dataset.bound = '1';
          collapsedBar.addEventListener('click', () => setRouteMapCollapsed(false, true));
          collapsedBar.addEventListener('keydown', (ev) => {
            if (ev.key !== 'Enter' && ev.key !== ' ') return;
            ev.preventDefault();
            setRouteMapCollapsed(false, true);
          });
        }
        const headerNearSel = document.getElementById('routemap-header-near-select');
        if (headerNearSel && !headerNearSel.dataset.bound) {
          headerNearSel.dataset.bound = '1';
          headerNearSel.addEventListener('click', (ev) => ev.stopPropagation());
          headerNearSel.addEventListener('change', () => {
            const val = headerNearSel.value;
            if (!val) return;
            if (val === '__clear_near__') {
              clearNearLineCandidates();
              return;
            }
            const found = (AppState.nearLineCandidates || []).find((c) => c.lineName === val);
            applyNearLineCandidate(found || { lineName: val, stationId: '', stationName: '', distText: '' });
          });
        }
        const saveLineBtn = document.getElementById('btn-routemap-save-line');
        if (saveLineBtn && !saveLineBtn.dataset.bound) {
          saveLineBtn.dataset.bound = '1';
          saveLineBtn.addEventListener('click', () => {
            if (!AppState.activeRouteLine) return;
            toggleSavedNearLine(AppState.activeRouteLine);
          });
        }
        const headerEl = document.getElementById('routemap-header');
        if (headerEl && !headerEl.dataset.bound) {
          headerEl.dataset.bound = '1';
          headerEl.addEventListener('click', (ev) => {
            if (!AppState.routeMapCollapsed) return;
            if (ev.target && ev.target.closest && ev.target.closest('button, select, option, label')) return;
            setRouteMapCollapsed(false, true);
          });
        }
        const tabsBtn = document.getElementById('btn-routemap-tabs-toggle');
        if (tabsBtn && !tabsBtn.dataset.bound) {
          tabsBtn.dataset.bound = '1';
          tabsBtn.addEventListener('click', () => setRouteLineTabsOpen(!AppState.routeLineTabsOpen));
        }
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindCollapse);
      else bindCollapse();
    })();

    function getRouteMapScroller() {
      const explicitScroller = document.getElementById('routemap-scroller');
      if (explicitScroller) return explicitScroller;
      const nodesBox = document.getElementById('routemap-station-nodes');
      if (!nodesBox) return null;
      const cs = window.getComputedStyle ? window.getComputedStyle(nodesBox) : null;
      if (cs && (cs.overflowX === 'auto' || cs.overflowX === 'scroll')) return nodesBox;
      if (nodesBox.scrollWidth > nodesBox.clientWidth + 2) return nodesBox;
      const parent = nodesBox.parentElement;
      if (parent) {
        const pcs = window.getComputedStyle ? window.getComputedStyle(parent) : null;
        if (pcs && (pcs.overflowX === 'auto' || pcs.overflowX === 'scroll')) return parent;
        if (parent.scrollWidth > parent.clientWidth + 2) return parent;
      }
      return parent || nodesBox;
    }

    function getElementOffsetInScroller(scroller, el) {
      const sRect = scroller.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      return {
        left: (eRect.left - sRect.left) + scroller.scrollLeft,
        right: (eRect.right - sRect.left) + scroller.scrollLeft,
        width: eRect.width
      };
    }

    function recordRouteMapDirectionFromElement(el) {
      const nodesBox = document.getElementById('routemap-station-nodes');
      const scroller = getRouteMapScroller();
      if (!nodesBox || !scroller || !el) return;
      const fromEl = nodesBox.querySelector('.st-stop.selected-from');
      if (!fromEl || fromEl === el) return;
      const fromPos = getElementOffsetInScroller(scroller, fromEl);
      const elPos = getElementOffsetInScroller(scroller, el);
      const fromCenter = fromPos.left + fromPos.width / 2;
      const elCenter = elPos.left + elPos.width / 2;
      if (elCenter > fromCenter + 6) AppState.routeMapBrowseDir = 'right';
      else if (elCenter < fromCenter - 6) AppState.routeMapBrowseDir = 'left';
    }

    function updateRouteMapOriginIndicator(allowDirUpdate) {
      const nodesBox = document.getElementById('routemap-station-nodes');
      const scroller = getRouteMapScroller();
      const backBtn = document.getElementById('btn-routemap-back-origin');
      if (!nodesBox || !scroller) return;
      const fromEl = nodesBox.querySelector('.st-stop.selected-from, .st-virtual-origin-wrap');
      if (!fromEl) {
        if (backBtn) backBtn.classList.add('hidden');
        return;
      }
      const fromPos = getElementOffsetInScroller(scroller, fromEl);
      const fromCenter = fromPos.left + fromPos.width / 2;
      const viewLeft = scroller.scrollLeft;
      const viewRight = viewLeft + scroller.clientWidth;
      const viewCenter = viewLeft + scroller.clientWidth / 2;

      if (allowDirUpdate && Date.now() > AppState.routeMapAutoScrollUntil) {
        if (viewCenter > fromCenter + 28) AppState.routeMapBrowseDir = 'right';
        else if (viewCenter < fromCenter - 28) AppState.routeMapBrowseDir = 'left';
      }

      if (!backBtn) return;
      const floatLeft = document.getElementById('routemap-float-left');
      const floatRight = document.getElementById('routemap-float-right');
      const hiddenLeft = fromPos.right < viewLeft + 8;
      const hiddenRight = fromPos.left > viewRight - 8;
      if (hiddenLeft) {
        if (floatLeft && backBtn.parentElement !== floatLeft) floatLeft.appendChild(backBtn);
        backBtn.classList.remove('hidden');
        backBtn.dataset.snapDir = 'right';
        backBtn.textContent = '← 発駅へ';
        backBtn.title = '発駅を左端に配置して表示';
      } else if (hiddenRight) {
        if (floatRight && backBtn.parentElement !== floatRight) floatRight.appendChild(backBtn);
        backBtn.classList.remove('hidden');
        backBtn.dataset.snapDir = 'left';
        backBtn.textContent = '発駅へ →';
        backBtn.title = '発駅を右端に配置して表示';
      } else {
        backBtn.classList.add('hidden');
      }
    }

    function snapRouteMapToOrigin(behavior, explicitDir) {
      const nodesBox = document.getElementById('routemap-station-nodes');
      const scroller = getRouteMapScroller();
      if (!nodesBox || !scroller || typeof scroller.scrollTo !== 'function') return false;
      const fromEl = nodesBox.querySelector('.st-stop.selected-from, .st-virtual-origin-wrap');
      if (!fromEl) return false;

      const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      if (maxScroll <= 2) {
        updateRouteMapOriginIndicator(false);
        return false;
      }

      const fromPos = getElementOffsetInScroller(scroller, fromEl);
      const fromCenter = fromPos.left + fromPos.width / 2;

      let dir = explicitDir || AppState.routeMapBrowseDir;
      if (!dir) {
        const zones = Array.from(nodesBox.querySelectorAll('.st-zone-window'));
        let hasLeft = false;
        let hasRight = false;
        for (const z of zones) {
          const zPos = getElementOffsetInScroller(scroller, z);
          const zCenter = zPos.left + zPos.width / 2;
          if (zCenter < fromCenter - 8) hasLeft = true;
          else if (zCenter > fromCenter + 8) hasRight = true;
        }
        if (hasRight && !hasLeft) dir = 'right';
        else if (hasLeft && !hasRight) dir = 'left';
      }

      const pad = 12;
      let targetLeft;
      if (dir === 'right') {
        targetLeft = fromPos.left - pad;
      } else if (dir === 'left') {
        targetLeft = fromPos.right - scroller.clientWidth + pad;
      } else {
        targetLeft = fromCenter - scroller.clientWidth / 2;
      }

      targetLeft = Math.max(0, Math.min(maxScroll, Math.round(targetLeft)));
      const useSmooth = behavior !== 'auto';
      AppState.routeMapAutoScrollUntil = Date.now() + (useSmooth ? 520 : 120);
      scroller.scrollTo({ left: targetLeft, behavior: useSmooth ? 'smooth' : 'auto' });
      requestAnimationFrame(() => updateRouteMapOriginIndicator(false));
      return true;
    }

    function isRouteMapVisibleInViewport() {
      const scroller = getRouteMapScroller();
      if (!scroller) return false;
      const rect = scroller.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < (window.innerHeight || document.documentElement.clientHeight);
    }

    function bindRouteMapViewportWatchers() {
      if (AppState.routeMapWatchersBound) return;
      const scroller = getRouteMapScroller();
      if (!scroller) return;
      AppState.routeMapWatchersBound = true;

      let rafPending = false;
      scroller.addEventListener('scroll', () => {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
          rafPending = false;
          updateRouteMapOriginIndicator(true);
        });
      }, { passive: true });

      let leftAt = 0;
      let lastReturnSnapAt = 0;
      const tryReturnSnap = (minAwayMs) => {
        const now = Date.now();
        if (!leftAt || now - leftAt < (minAwayMs || 300)) return;
        leftAt = 0;
        if (now - lastReturnSnapAt < 400) return;
        if (!isRouteMapVisibleInViewport()) return;
        lastReturnSnapAt = now;
        requestAnimationFrame(() => snapRouteMapToOrigin('smooth'));
      };

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) leftAt = Date.now();
        else tryReturnSnap(300);
      });
      window.addEventListener('blur', () => {
        if (!leftAt) leftAt = Date.now();
      });
      window.addEventListener('focus', () => {
        tryReturnSnap(300);
      });
      window.addEventListener('resize', () => {
        updateRouteMapOriginIndicator(false);
      });

      if (typeof window.IntersectionObserver === 'function') {
        let outOfViewAt = 0;
        const obs = new IntersectionObserver((entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (!entry.isIntersecting) {
            if (!outOfViewAt) outOfViewAt = Date.now();
          } else if (outOfViewAt) {
            const awayMs = Date.now() - outOfViewAt;
            outOfViewAt = 0;
            if (awayMs >= 400 && AppState.routeMapBrowseDir) {
              requestAnimationFrame(() => snapRouteMapToOrigin('smooth'));
            }
          }
        }, { threshold: 0.1 });
        obs.observe(scroller);
      }
    }

    function ensureRouteMapActionBar() {
      let bar = document.getElementById('routemap-action-bar');
      if (bar) return bar;
      const nodesBox = document.getElementById('routemap-station-nodes');
      const lineTitleBox = document.getElementById('routemap-current-line-title');
      if (!nodesBox) return null;
      bar = document.createElement('div');
      bar.id = 'routemap-action-bar';
      bar.className = 'routemap-action-bar hidden';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', '路線図の駅アクション');
      const trackEl = nodesBox.closest ? nodesBox.closest('.routemap-track') : null;
      let anchor = trackEl || nodesBox;
      if (!trackEl && lineTitleBox && nodesBox.parentElement && nodesBox.parentElement !== lineTitleBox.parentElement) {
        anchor = nodesBox.parentElement;
      }
      anchor.insertAdjacentElement('afterend', bar);
      return bar;
    }

    function renderRouteMapActionBar(fromEntry, selectedFromNorm, overlayFare, currentLineName) {
      const bar = ensureRouteMapActionBar();
      if (!bar) return;

      if (AppState.currentTab !== 'reachable') {
        AppState.routeMapPendingStation = null;
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      if (AppState.routeMapPendingStation) {
        const pNorm = normalizeStationKey(AppState.routeMapPendingStation.name);
        if (!selectedFromNorm || pNorm === selectedFromNorm ||
            (AppState.routeMapPendingStation.lineName && AppState.routeMapPendingStation.lineName !== currentLineName)) {
          AppState.routeMapPendingStation = null;
        }
      }

      if (AppState.previousReachableOrigin) {
        const prevNorm = normalizeStationKey(AppState.previousReachableOrigin.name);
        if (!prevNorm || prevNorm === selectedFromNorm) {
          AppState.previousReachableOrigin = null;
        }
      }

      const pending = AppState.routeMapPendingStation;
      const prevOrigin = AppState.previousReachableOrigin;
      const rFromInput = document.getElementById('r-from');
      const currentFromName = fromEntry ? fromEntry.name : cleanDisplayStation(rFromInput ? rFromInput.value : '');

      if (!pending && !prevOrigin) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      bar.classList.remove('hidden');
      bar.classList.toggle('undo-only', !pending && Boolean(prevOrigin));
      bar.innerHTML = '';

      const infoEl = document.createElement('div');
      infoEl.className = 'routemap-action-info';
      const btnsEl = document.createElement('div');
      btnsEl.className = 'routemap-action-btns';

      const appendUndoBtn = () => {
        if (!prevOrigin) return;
        const undoBtn = document.createElement('button');
        undoBtn.type = 'button';
        undoBtn.className = 'rm-act-btn undo';
        undoBtn.textContent = '↩ ' + prevOrigin.name + 'に戻す';
        undoBtn.addEventListener('click', async () => {
          const targetPrev = AppState.previousReachableOrigin;
          if (!targetPrev) return;
          AppState.previousReachableOrigin = null;
          AppState.routeMapPendingStation = null;
          if (rFromInput) rFromInput.value = targetPrev.name;
          const prevSt = (targetPrev.id && StationRegistry.byId.get(String(targetPrev.id)))
            || StationRegistry.byNormName.get(normalizeStationKey(targetPrev.name));
          if (prevSt) syncRouteMapToStation(prevSt, '.st-stop.selected-from');
          else renderRouteMap(true, '.st-stop.selected-from');
          await syncReachableFares(true);
        });
        btnsEl.appendChild(undoBtn);
      };

      if (pending) {
        const fareKnown = typeof pending.fare === 'number' && pending.fare > 0;
        const fareChipHtml = fareKnown
          ? '<span class="routemap-action-fare">' + escapeHtml(currentFromName || '出発駅') + 'から IC ' + pending.fare + '円</span>'
          : '';
        const matchBadgeHtml = (overlayFare != null && pending.fare === overlayFare)
          ? '<span class="badge badge-hit">🎯 目標運賃</span>'
          : '';
        infoEl.innerHTML = '<span>📍 ' + escapeHtml(pending.name) + '</span>' + fareChipHtml + matchBadgeHtml;

        const splitBtn = document.createElement('button');
        splitBtn.type = 'button';
        splitBtn.className = 'rm-act-btn primary';
        splitBtn.textContent = overlayFare != null
          ? '✂️ ' + overlayFare + '円回収で分割プラン'
          : '✂️ ここまでの分割プランを見る';
        splitBtn.addEventListener('click', async () => {
          if (splitBtn.disabled) return;
          splitBtn.disabled = true;
          splitBtn.textContent = '探索中...';
          const fromName = currentFromName;
          const toName = pending.name;
          const targetOverlay = overlayFare;
          AppState.routeMapPendingStation = null;
          switchTab('split');
          const sFromEl = document.getElementById('s-from');
          const sToEl = document.getElementById('s-to');
          if (sFromEl && fromName) sFromEl.value = fromName;
          if (sToEl) sToEl.value = toName;
          await syncSplitFares(true);
          if (targetOverlay != null) {
            const targetChip = document.querySelector('#s-target-chips .chip-target[data-fare="' + String(targetOverlay) + '"]');
            if (targetChip) {
              if (!targetChip.classList.contains('active')) targetChip.click();
            } else if (AppState.selectedTargetFares instanceof Set) {
              AppState.selectedTargetFares.add(targetOverlay);
            } else if (Array.isArray(AppState.selectedTargetFares)) {
              if (!AppState.selectedTargetFares.includes(targetOverlay)) AppState.selectedTargetFares.push(targetOverlay);
            }
          }
          await runSplitSearch();
          const resBox = document.getElementById('results');
          if (resBox && resBox.scrollIntoView) {
            resBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });

        const switchBtn = document.createElement('button');
        switchBtn.type = 'button';
        switchBtn.className = 'rm-act-btn';
        switchBtn.textContent = '🚉 出発駅をここに切替';
        switchBtn.addEventListener('click', async () => {
          if (currentFromName) {
            AppState.previousReachableOrigin = {
              id: fromEntry ? fromEntry.id : '',
              name: currentFromName
            };
          }
          const nextName = pending.name;
          AppState.routeMapPendingStation = null;
          if (rFromInput) rFromInput.value = nextName;
          renderRouteMap(true, '.st-stop.selected-from');
          await syncReachableFares(true);
        });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'rm-act-btn close';
        closeBtn.setAttribute('aria-label', '閉じる');
        closeBtn.title = '閉じる';
        closeBtn.textContent = '×';
        closeBtn.addEventListener('click', () => {
          AppState.routeMapPendingStation = null;
          renderRouteMap(false);
        });

        btnsEl.appendChild(splitBtn);
        btnsEl.appendChild(switchBtn);
        appendUndoBtn();
        btnsEl.appendChild(closeBtn);
      } else if (prevOrigin) {
        infoEl.innerHTML = '<span>🚉 出発駅を「' + escapeHtml(currentFromName) + '」に切替中</span>';
        appendUndoBtn();
        const dismissBtn = document.createElement('button');
        dismissBtn.type = 'button';
        dismissBtn.className = 'rm-act-btn close';
        dismissBtn.setAttribute('aria-label', '通知を閉じる');
        dismissBtn.title = '閉じる';
        dismissBtn.textContent = '×';
        dismissBtn.addEventListener('click', () => {
          AppState.previousReachableOrigin = null;
          renderRouteMapActionBar(fromEntry, selectedFromNorm, overlayFare, currentLineName);
        });
        btnsEl.appendChild(dismissBtn);
      }

      bar.appendChild(infoEl);
      bar.appendChild(btnsEl);
    }

    function getStationPreferredLine(stationId) {
      const lines = getStationLines({ station_id: stationId });
      if (!lines || lines.length === 0) return 'その他路線';
      let bestLine = lines[0];
      let bestRank = 999999;
      for (const ln of lines) {
        const capIdx = CAPITAL_LINE_ORDER.indexOf(ln);
        const rank = capIdx !== -1 ? capIdx : 10000;
        if (rank < bestRank || (rank === bestRank && ln.localeCompare(bestLine, 'ja') < 0)) {
          bestRank = rank;
          bestLine = ln;
        }
      }
      return bestLine;
    }

    function groupStationsByPreferredLine(stations) {
      const groups = new Map();
      for (const st of stations) {
        const sid = st.id || st.station_id;
        const lineName = getStationPreferredLine(sid);
        let bucket = groups.get(lineName);
        if (!bucket) { bucket = []; groups.set(lineName, bucket); }
        bucket.push(st);
      }
      const areaOrder = { CAPITAL: 0, KANTO_SUB: 1, KOSHIN_NORTH: 2, TOHOKU: 3 };
      return Array.from(groups.entries()).sort((a, b) => {
        const ia = CAPITAL_LINE_ORDER.indexOf(a[0]);
        const ib = CAPITAL_LINE_ORDER.indexOf(b[0]);
        const ra = ia === -1 ? 9999 : ia;
        const rb = ib === -1 ? 9999 : ib;
        if (ra !== rb) return ra - rb;
        const aa = areaOrder[classifyRouteArea(a[0])] ?? 9;
        const ab = areaOrder[classifyRouteArea(b[0])] ?? 9;
        if (aa !== ab) return aa - ab;
        return a[0].localeCompare(b[0], 'ja');
      });
    }

    function getComplementaryAccent(hexColor) {
      const raw = String(hexColor || '').trim().replace('#', '');
      let r = 11, g = 110, b = 79;
      if (/^[0-9a-fA-F]{6}$/.test(raw)) {
        r = parseInt(raw.slice(0, 2), 16);
        g = parseInt(raw.slice(2, 4), 16);
        b = parseInt(raw.slice(4, 6), 16);
      } else if (/^[0-9a-fA-F]{3}$/.test(raw)) {
        r = parseInt(raw[0] + raw[0], 16);
        g = parseInt(raw[1] + raw[1], 16);
        b = parseInt(raw[2] + raw[2], 16);
      }
      const rn = r / 255, gn = g / 255, bn = b / 255;
      const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
      const d = max - min;
      let h = 0;
      const l = (max + min) / 2;
      const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
      if (d !== 0) {
        if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
        else if (max === gn) h = ((bn - rn) / d + 2) * 60;
        else h = ((rn - gn) / d + 4) * 60;
      }
      let compH = s < 0.14 ? 22 : (h + 180) % 360;
      if (compH >= 42 && compH <= 72) compH = compH < 57 ? 28 : 225;
      const compS = 82;
      const compL = (compH >= 185 && compH <= 255) ? 42 : 44;
      const hr = Math.round(compH);
      return {
        border: 'hsl(' + hr + ', ' + compS + '%, ' + compL + '%)',
        bg: 'hsla(' + hr + ', ' + compS + '%, 52%, 0.11)',
        shadow: 'hsla(' + hr + ', ' + compS + '%, 45%, 0.24)'
      };
    }

    function escapeHtml(raw) {
      return String(raw == null ? '' : raw)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
    }

    function normalizeStationKey(raw) {
      let s = String(raw || '').trim();
      const p1 = s.indexOf('（');
      if (p1 > 0) s = s.slice(0, p1).trim();
      const p2 = s.indexOf('(');
      if (p2 > 0) s = s.slice(0, p2).trim();
      if (s.length > 1 && s.endsWith('駅')) s = s.slice(0, -1);
      return s.replaceAll('ヶ', 'ケ');
    }

    function cleanDisplayStation(raw) {
      let s = String(raw || '').trim();
      const p1 = s.indexOf('（');
      if (p1 > 0) s = s.slice(0, p1).trim();
      const p2 = s.indexOf('(');
      if (p2 > 0) s = s.slice(0, p2).trim();
      if (s.length > 1 && s.endsWith('駅')) s = s.slice(0, -1);
      return s;
    }

    function getStationLines(stationNameOrObj) {
      if (stationNameOrObj && typeof stationNameOrObj === 'object' && stationNameOrObj.station_id) {
        return StationRegistry.linesByStationId.get(stationNameOrObj.station_id) || [];
      }
      const key = normalizeStationKey(stationNameOrObj);
      return StationRegistry.linesByNormName.get(key) || [];
    }

    function getPrimaryLineColor(stationNameOrObj) {
      const lines = getStationLines(stationNameOrObj);
      return lines.length > 0 ? getLineColor(lines[0]) : '#0b6e4f';
    }

    function formatLinesLabel(stationNameOrObj, maxCount) {
      const limit = maxCount || 2;
      const lines = getStationLines(stationNameOrObj).map(shortLineName);
      if (lines.length === 0) return '';
      const shown = lines.slice(0, limit).join('・');
      const extra = lines.length > limit ? '+' + (lines.length - limit) : '';
      return shown + extra;
    }

    function formatDistanceKm(stationObj) {
      const num = Number(stationObj && stationObj.distance_m);
      if (!Number.isFinite(num) || num <= 0) return '';
      return (num / 1000).toFixed(1) + 'km';
    }

    const API_BASE = (window.location.pathname === '/trp' || window.location.pathname.startsWith('/trp/')) ? '/trp' : '';
    function apiUrl(path) {
      const p = String(path || '');
      return API_BASE + (p.startsWith('/') ? p : '/' + p);
    }

    async function apiGet(path) {
      const res = await fetch(apiUrl(path));
      const text = await res.text();
      let data = {};
      if (text) {
        try {
          data = JSON.parse(text);
        } catch (e) {
          throw new Error('API応答の解析に失敗しました (HTTP ' + res.status + ')');
        }
      }
      if (!res.ok) {
        const msg = (data && (data.error || data.message)) || ('HTTPエラー ' + res.status);
        throw new Error(msg);
      }
      if (data && typeof data === 'object' && data.error) {
        throw new Error(String(data.error));
      }
      return data;
    }

    async function ensureStationsLoaded() {
      if (StationRegistry.loaded) return;
      if (StationRegistry.loadPromise) return StationRegistry.loadPromise;

      StationRegistry.loadPromise = (async () => {
        StationRegistry.loadError = '';
        try {
          const results = await Promise.all([
            apiGet('/api/stations'),
            apiGet('/api/lines')
          ]);
          const stations = Array.isArray(results[0]) ? results[0] : [];
          const linesPayload = results[1] && Array.isArray(results[1].lines) ? results[1].lines : [];

          StationRegistry.allStations = [];
          StationRegistry.byId.clear();
          StationRegistry.byNormName.clear();
          StationRegistry.linesByStationId.clear();
          StationRegistry.linesByNormName.clear();

          for (const s of stations) {
            if (!s || !s.station_id || !s.station_name) continue;
            const display = cleanDisplayStation(s.station_name);
            const normKey = normalizeStationKey(display);
            const kana = toHiragana(s.station_kana || s.kana || s.reading || s.yomi || '');
            const entry = { id: String(s.station_id), name: display, kana: kana };
            StationRegistry.allStations.push(entry);
            StationRegistry.byId.set(entry.id, entry);
            StationRegistry.byNormName.set(normKey, entry);
          }

          StationRegistry.lines = linesPayload;
          for (const line of linesPayload) {
            const lineName = String(line.line_name || '');
            const lineStations = Array.isArray(line.stations) ? line.stations : [];
            for (const st of lineStations) {
              const sid = String(st.station_id || '');
              const norm = normalizeStationKey(st.station_name || '');
              if (sid) {
                const arr = StationRegistry.linesByStationId.get(sid) || [];
                if (!arr.includes(lineName)) arr.push(lineName);
                StationRegistry.linesByStationId.set(sid, arr);
              }
              if (norm) {
                const arr2 = StationRegistry.linesByNormName.get(norm) || [];
                if (!arr2.includes(lineName)) arr2.push(lineName);
                StationRegistry.linesByNormName.set(norm, arr2);
              }
            }
          }

          if (!AppState.activeRouteLine || !linesPayload.some((l) => l.line_name === AppState.activeRouteLine)) {
            const yamanote = linesPayload.find((l) => l.line_name === '山手線');
            const preferredCapital = CAPITAL_LINE_ORDER.map((name) => linesPayload.find((l) => l.line_name === name)).find(Boolean);
            AppState.activeRouteLine = yamanote
              ? yamanote.line_name
              : (preferredCapital ? preferredCapital.line_name : (linesPayload.length > 0 ? linesPayload[0].line_name : ''));
          }
          StationRegistry.loaded = true;
        } catch (e) {
          StationRegistry.loadError = e.message || String(e);
          console.error('ensureStationsLoaded error:', e);
        }
        renderRouteMap(false);
      })();

      return StationRegistry.loadPromise;
    }

    async function resolveStation(inputVal) {
      await ensureStationsLoaded();
      const normKey = normalizeStationKey(inputVal);
      if (!normKey) return null;
      return StationRegistry.byNormName.get(normKey) || null;
    }

    function isKnownStationInput(inputVal) {
      const normKey = normalizeStationKey(inputVal);
      return Boolean(normKey && StationRegistry.byNormName.has(normKey));
    }

    function syncRouteMapToStation(stationEntry, focusSelector) {
      if (!stationEntry) return;
      const lines = StationRegistry.linesByStationId.get(stationEntry.id) ||
        StationRegistry.linesByNormName.get(normalizeStationKey(stationEntry.name)) || [];
      if (lines.length > 0 && !lines.includes(AppState.activeRouteLine)) {
        AppState.activeRouteLine = lines[0];
      }
      renderRouteMap(true, focusSelector || '.st-stop.selected-from');
    }

    function normalizeFareInputText(rawText) {
      const s = String(rawText || '');
      let out = '';
      for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        if (code >= 0xff10 && code <= 0xff19) {
          out += String.fromCharCode(code - 0xfee0);
        } else {
          const ch = s[i];
          if (ch === '円' || ch === '¥' || ch === '￥') continue;
          if (ch === '．' || ch === '。') out += '.';
          else if (ch === 'ー' || ch === '−' || ch === '―' || ch === '‐' || ch === '－') out += '-';
          else if (ch === '、' || ch === '，' || ch === '・' || ch === ',' || ch.trim() === '') out += ',';
          else out += ch;
        }
      }
      return out.replace(/,+/g, ',').replace(/^,+|,+$/g, '');
    }

    function parseFareEntries(rawText) {
      const normalized = normalizeFareInputText(rawText);
      const nums = [];
      const invalid = [];
      if (!normalized) return { nums, invalid };
      for (const part of normalized.split(',')) {
        const t = part.trim();
        if (!t) continue;
        if (!/^[0-9]+$/.test(t)) {
          invalid.push(t);
          continue;
        }
        const n = Number(t);
        if (Number.isSafeInteger(n) && n > 0) nums.push(n);
        else invalid.push(t);
      }
      return { nums, invalid };
    }

    function toHiragana(raw) {
      const s = String(raw || '').trim();
      let out = '';
      for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        if (code >= 0x30a1 && code <= 0x30f6) {
          out += String.fromCharCode(code - 0x60);
        } else {
          out += s[i];
        }
      }
      return out;
    }

    const KANA_ROWS = [
      { key: 'あ', chars: ['あ', 'い', 'う', 'え', 'お'] },
      { key: 'か', chars: ['か', 'き', 'く', 'け', 'こ'] },
      { key: 'さ', chars: ['さ', 'し', 'す', 'せ', 'そ'] },
      { key: 'た', chars: ['た', 'ち', 'つ', 'て', 'と'] },
      { key: 'な', chars: ['な', 'に', 'ぬ', 'ね', 'の'] },
      { key: 'は', chars: ['は', 'ひ', 'ふ', 'へ', 'ほ'] },
      { key: 'ま', chars: ['ま', 'み', 'む', 'め', 'も'] },
      { key: 'や', chars: ['や', 'ゆ', 'よ'] },
      { key: 'ら', chars: ['ら', 'り', 'る', 'れ', 'ろ'] },
      { key: 'わ', chars: ['わ', 'を', 'ん'] }
    ];

    const KANA_CHAR_LABELS = {
      'か': 'か/が', 'き': 'き/ぎ', 'く': 'く/ぐ', 'け': 'け/げ', 'こ': 'こ/ご',
      'さ': 'さ/ざ', 'し': 'し/じ', 'す': 'す/ず', 'せ': 'せ/ぜ', 'そ': 'そ/ぞ',
      'た': 'た/だ', 'ち': 'ち/ぢ', 'つ': 'つ/づ', 'て': 'て/で', 'と': 'と/ど',
      'は': 'は/ば/ぱ', 'ひ': 'ひ/び/ぴ', 'ふ': 'ふ/ぶ/ぷ', 'へ': 'へ/べ/ぺ', 'ほ': 'ほ/ぼ/ぽ'
    };

    const KANA_BASE_MAP = {
      'ぁ': 'あ', 'ぃ': 'い', 'ぅ': 'う', 'ぇ': 'え', 'ぉ': 'お',
      'が': 'か', 'ぎ': 'き', 'ぐ': 'く', 'げ': 'け', 'ご': 'こ',
      'ざ': 'さ', 'じ': 'し', 'ず': 'す', 'ぜ': 'せ', 'ぞ': 'そ',
      'だ': 'た', 'ぢ': 'ち', 'っ': 'つ', 'づ': 'つ', 'で': 'て', 'ど': 'と',
      'ば': 'は', 'び': 'ひ', 'ぶ': 'ふ', 'べ': 'へ', 'ぼ': 'ほ',
      'ぱ': 'は', 'ぴ': 'ひ', 'ぷ': 'ふ', 'ぺ': 'へ', 'ぽ': 'ほ',
      'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ', 'ゎ': 'わ', 'ゔ': 'う'
    };

    function getBaseKanaChar(str) {
      const h = toHiragana(str || '');
      if (!h) return '';
      const ch = h.charAt(0);
      return KANA_BASE_MAP[ch] || ch;
    }

    function findKanaRowForChar(baseChar) {
      for (const row of KANA_ROWS) {
        if (row.chars.includes(baseChar)) return row;
      }
      return null;
    }

    const KanaPickerControllers = new Map();

    function closeAllKanaPickers(exceptInputId) {
      KanaPickerControllers.forEach((ctrl, key) => {
        if (exceptInputId && key === exceptInputId) return;
        ctrl.close();
      });
    }

    function setupKanaPicker(inputId, btnId, panelId, onSelectCallback, focusSelector) {
      const inputEl = document.getElementById(inputId);
      const btnEl = document.getElementById(btnId);
      const panelEl = document.getElementById(panelId);
      if (!inputEl || !btnEl || !panelEl) return;

      const state = {
        open: false,
        rowKey: 'あ',
        charKey: 'あ',
        groupByLine: true
      };

      function syncSelectionFromInput() {
        const base = getBaseKanaChar(inputEl.value);
        const foundRow = findKanaRowForChar(base);
        if (foundRow) {
          state.rowKey = foundRow.key;
          state.charKey = base;
        }
      }

      function renderPicker() {
        if (!state.open) {
          panelEl.classList.add('hidden');
          btnEl.classList.remove('active');
          btnEl.setAttribute('aria-expanded', 'false');
          return;
        }
        panelEl.classList.remove('hidden');
        btnEl.classList.add('active');
        btnEl.setAttribute('aria-expanded', 'true');

        if (!StationRegistry.loaded) {
          panelEl.innerHTML = '<div class="meta">駅データを読み込み中...</div>';
          return;
        }

        const currentRow = KANA_ROWS.find((r) => r.key === state.rowKey) || KANA_ROWS[0];
        if (!currentRow.chars.includes(state.charKey)) {
          state.charKey = currentRow.chars[0];
        }

        const byChar = new Map();
        for (const ch of currentRow.chars) byChar.set(ch, []);
        for (const st of StationRegistry.allStations) {
          const base = getBaseKanaChar(st.kana || '');
          if (byChar.has(base)) {
            byChar.get(base).push(st);
          }
        }
        byChar.forEach((arr) => {
          arr.sort((a, b) => (a.kana || a.name).localeCompare(b.kana || b.name, 'ja'));
        });

        const selectedList = byChar.get(state.charKey) || [];
        const charLabel = KANA_CHAR_LABELS[state.charKey] || state.charKey;

        const rowBtnsHtml = KANA_ROWS.map((r) =>
          '<button type="button" class="kana-row-btn' + (r.key === currentRow.key ? ' active' : '') + '" data-kana-row="' + r.key + '">' + r.key + '</button>'
        ).join('');

        const charBtnsHtml = currentRow.chars.map((ch) => {
          const cnt = (byChar.get(ch) || []).length;
          const lbl = KANA_CHAR_LABELS[ch] || ch;
          return '<button type="button" class="kana-char-btn' + (ch === state.charKey ? ' active' : '') + '" data-kana-char="' + ch + '">' + lbl + '<small>(' + cnt + ')</small></button>';
        }).join('');

        const totalKanaCount = StationRegistry.allStations.filter((x) => x.kana).length;
        const renderKanaStationBtn = (st) => {
          const color = getPrimaryLineColor({ station_id: st.id });
          const lineHint = formatLinesLabel({ station_id: st.id }, 2);
          const titleAttr = lineHint ? st.name + '（' + st.kana + ' / ' + lineHint + '）' : st.name + '（' + st.kana + '）';
          return '<button type="button" class="kana-st-btn" data-kana-station-id="' + escapeHtml(st.id) + '" title="' + escapeHtml(titleAttr) + '">' +
            '<span class="line-dot" style="background:' + color + '"></span>' +
            escapeHtml(st.name) +
            (st.kana ? ' <small>' + escapeHtml(st.kana) + '</small>' : '') +
          '</button>';
        };

        let stationsHtml = '';
        if (selectedList.length === 0) {
          stationsHtml = totalKanaCount === 0
            ? '<span class="meta">駅APIに読み仮名（station_kana）が未反映のため50音分類できません</span>'
            : '<span class="meta">該当する収録駅はありません</span>';
        } else if (state.groupByLine) {
          const grouped = groupStationsByPreferredLine(selectedList);
          stationsHtml = '<div class="kana-line-groups">' + grouped.map(([lineName, sts]) => {
            const dotColor = getLineColor(lineName);
            const isCap = classifyRouteArea(lineName) === 'CAPITAL';
            return '<div class="kana-line-group">' +
              '<div class="kana-line-group-head">' +
                '<span class="ac-section-head-left"><span class="line-dot" style="background:' + dotColor + '"></span>' + escapeHtml(lineName) +
                  (isCap ? ' <span class="ac-section-badge">首都圏</span>' : '') +
                '</span>' +
                '<span class="meta">' + sts.length + '駅</span>' +
              '</div>' +
              '<div class="kana-line-group-list">' + sts.map(renderKanaStationBtn).join('') + '</div>' +
            '</div>';
          }).join('') + '</div>';
        } else {
          stationsHtml = selectedList.map(renderKanaStationBtn).join('');
        }

        panelEl.innerHTML =
          '<div class="kana-picker-head">' +
            '<span class="kana-picker-title">50音から駅を選択（' + escapeHtml(charLabel) + '：' + selectedList.length + '駅）</span>' +
            '<span class="kana-picker-head-actions">' +
              '<button type="button" class="ac-group-toggle' + (state.groupByLine ? ' active' : '') + '" data-kana-toggle-group="1">' +
                (state.groupByLine ? '路線別: ON' : '路線別: OFF') +
              '</button>' +
              '<button type="button" class="kana-picker-close" data-kana-close="1">閉じる</button>' +
            '</span>' +
          '</div>' +
          '<div class="kana-rows">' + rowBtnsHtml + '</div>' +
          '<div class="kana-chars">' + charBtnsHtml + '</div>' +
          '<div class="kana-stations">' + stationsHtml + '</div>';
      }

      async function open(useInputKana) {
        closeAllKanaPickers(inputId);
        const acEl = document.getElementById('ac-' + inputId);
        if (acEl) acEl.classList.add('hidden');
        if (useInputKana) syncSelectionFromInput();
        state.open = true;
        renderPicker();
        if (!StationRegistry.loaded) {
          await ensureStationsLoaded();
          if (state.open) renderPicker();
        }
      }

      function close() {
        if (!state.open) return;
        state.open = false;
        renderPicker();
      }

      btnEl.addEventListener('click', () => {
        if (state.open) close();
        else open(true);
      });

      panelEl.addEventListener('click', (ev) => {
        const target = ev.target && ev.target.closest ? ev.target : null;
        if (!target) return;
        if (target.closest('[data-kana-close]')) {
          close();
          return;
        }
        if (target.closest('[data-kana-toggle-group]')) {
          state.groupByLine = !state.groupByLine;
          renderPicker();
          return;
        }
        const rowBtn = target.closest('[data-kana-row]');
        if (rowBtn) {
          const rk = rowBtn.getAttribute('data-kana-row');
          const found = KANA_ROWS.find((r) => r.key === rk);
          if (found) {
            state.rowKey = found.key;
            state.charKey = found.chars[0];
            renderPicker();
          }
          return;
        }
        const charBtn = target.closest('[data-kana-char]');
        if (charBtn) {
          state.charKey = charBtn.getAttribute('data-kana-char') || state.charKey;
          renderPicker();
          return;
        }
        const stBtn = target.closest('[data-kana-station-id]');
        if (stBtn) {
          const sid = stBtn.getAttribute('data-kana-station-id');
          const st = sid ? StationRegistry.byId.get(sid) : null;
          if (st) {
            inputEl.value = st.name;
            close();
            syncRouteMapToStation(st, focusSelector);
            if (onSelectCallback) onSelectCallback(true);
          }
        }
      });

      KanaPickerControllers.set(inputId, { open, close, isOpen: () => state.open });
    }

    function setupAutocomplete(inputId, dropdownId, onSelectCallback, focusSelector) {
      const inputEl = document.getElementById(inputId);
      const dropEl = document.getElementById(dropdownId);
      if (!inputEl || !dropEl) return;

      // Wrap input with combobox toggle button
      if (!inputEl.parentElement || !inputEl.parentElement.classList.contains('ac-combo-shell')) {
        const shell = document.createElement('span');
        shell.className = 'ac-combo-shell';
        inputEl.parentNode.insertBefore(shell, inputEl);
        shell.appendChild(inputEl);
        const comboBtn = document.createElement('button');
        comboBtn.type = 'button';
        comboBtn.className = 'ac-combo-btn';
        comboBtn.setAttribute('aria-label', '候補・検索履歴を開く');
        comboBtn.title = '候補・検索履歴を開く';
        comboBtn.textContent = '▾';
        comboBtn.addEventListener('mousedown', async (e) => {
          e.preventDefault();
          const isHidden = dropEl.classList.contains('hidden');
          if (!isHidden) {
            dropEl.classList.add('hidden');
            return;
          }
          closeAllKanaPickers();
          inputEl.focus();
          if (!StationRegistry.loaded) await ensureStationsLoaded();
          renderDropdown(true);
        });
        shell.appendChild(comboBtn);
      }

      let lastBrowseMode = false;
      let blurTimer = null;

      dropEl.addEventListener('mousedown', (e) => {
        e.preventDefault();
        if (blurTimer) {
          clearTimeout(blurTimer);
          blurTimer = null;
        }
      });

      function appendSectionHeader(titleText, badgeText, dotColor) {
        const hd = document.createElement('div');
        hd.className = 'ac-section-head';
        const dotHtml = dotColor ? '<span class="line-dot" style="background:' + dotColor + '"></span>' : '';
        const badgeHtml = badgeText ? '<span class="ac-section-badge">' + escapeHtml(badgeText) + '</span>' : '';
        hd.innerHTML = '<span class="ac-section-head-left">' + dotHtml + escapeHtml(titleText) + '</span>' + badgeHtml;
        dropEl.appendChild(hd);
      }

      function appendStationRow(st, opts) {
        const row = document.createElement('div');
        const isExact = Boolean(opts && opts.isExact);
        row.className = 'ac-item' + (isExact ? ' ac-exact' : '');
        if (isExact) row.title = '完全一致: ' + st.name;
        const color = getPrimaryLineColor({ station_id: st.id });
        const lineLabel = formatLinesLabel({ station_id: st.id }, 2);
        const extraTag = opts && opts.tagText ? '<span class="ac-meta-tag">' + escapeHtml(opts.tagText) + '</span>' : '';
        const kanaHtml = st.kana ? '<span class="ac-kana">' + escapeHtml(st.kana) + '</span>' : '';
        row.innerHTML =
          '<span class="ac-station"><span class="line-dot" style="background:' + color + '"></span>' + escapeHtml(st.name) + kanaHtml + extraTag + '</span>' +
          '<span class="ac-lines">' + escapeHtml(lineLabel) + '</span>';
        row.addEventListener('mousedown', (e) => {
          e.preventDefault();
          inputEl.value = st.name;
          dropEl.classList.add('hidden');
          closeAllKanaPickers();
          syncRouteMapToStation(st, focusSelector);
          renderFrequentOriginsChips();
          if (onSelectCallback) onSelectCallback(true);
        });
        dropEl.appendChild(row);
      }

      function resolveStoredStation(item) {
        if (!item) return null;
        if (item.id && StationRegistry.byId.has(String(item.id))) {
          return StationRegistry.byId.get(String(item.id));
        }
        const norm = normalizeStationKey(item.name || '');
        if (norm && StationRegistry.byNormName.has(norm)) {
          return StationRegistry.byNormName.get(norm);
        }
        return null;
      }

      function renderDropdown(browseMode) {
        lastBrowseMode = Boolean(browseMode);
        const qNorm = normalizeStationKey(inputEl.value);
        const isExactInput = Boolean(qNorm && StationRegistry.byNormName.has(qNorm));
        const showBrowseSections = !qNorm || (lastBrowseMode && isExactInput);

        dropEl.innerHTML = '';

        // Top sticky bar with line-grouping toggle
        const headBar = document.createElement('div');
        headBar.className = 'ac-head-bar';
        const headLabel = document.createElement('span');
        headLabel.textContent = showBrowseSections ? '固定駅・検索履歴・候補' : '駅名候補';
        const grpBtn = document.createElement('button');
        grpBtn.type = 'button';
        grpBtn.className = 'ac-group-toggle' + (AppState.acGroupByLine ? ' active' : '');
        grpBtn.textContent = AppState.acGroupByLine ? '路線別: ON' : '路線別: OFF';
        grpBtn.addEventListener('mousedown', (e) => {
          e.preventDefault();
          AppState.acGroupByLine = !AppState.acGroupByLine;
          renderDropdown(lastBrowseMode);
        });
        headBar.appendChild(headLabel);
        headBar.appendChild(grpBtn);
        dropEl.appendChild(headBar);

        let allMatchedCount = 0;
        let shownMatchedCount = 0;

        if (showBrowseSections) {
          const seenIds = new Set();
          const pinnedResolved = loadPinnedOrigins()
            .map((p) => resolveStoredStation(p))
            .filter((st) => st && !seenIds.has(st.id) && (seenIds.add(st.id), true));

          if (pinnedResolved.length > 0) {
            appendSectionHeader('📌 固定駅', pinnedResolved.length + '駅', '');
            for (const st of pinnedResolved) {
              appendStationRow(st, { tagText: '固定' });
            }
          }

          const historyItems = getRecentStationHistory(10)
            .map((h) => ({ st: resolveStoredStation(h), count: h.count }))
            .filter((x) => x.st && !seenIds.has(x.st.id) && (seenIds.add(x.st.id), true));

          if (historyItems.length > 0) {
            appendSectionHeader('🕒 検索履歴', historyItems.length + '駅', '');
            if (AppState.acGroupByLine && historyItems.length >= 3) {
              const countById = new Map(historyItems.map((x) => [x.st.id, x.count]));
              const groupedHist = groupStationsByPreferredLine(historyItems.map((x) => x.st));
              for (const [lineName, sts] of groupedHist) {
                appendSectionHeader(lineName, sts.length + '駅', getLineColor(lineName));
                for (const st of sts) {
                  const cnt = countById.get(st.id) || 0;
                  appendStationRow(st, { tagText: cnt > 1 ? cnt + '回' : '' });
                }
              }
            } else {
              for (const item of historyItems) {
                appendStationRow(item.st, { tagText: item.count > 1 ? item.count + '回' : '' });
              }
            }
          }

          if (pinnedResolved.length === 0 && historyItems.length === 0) {
            const quickNames = ['東京', '新宿', '品川', '渋谷', '池袋', '上野', '大宮', '横浜'];
            const quickStations = quickNames
              .map((nm) => StationRegistry.byNormName.get(normalizeStationKey(nm)))
              .filter(Boolean);
            if (quickStations.length > 0) {
              appendSectionHeader('首都圏主要駅（クイック選択）', quickStations.length + '駅', '#80c241');
              for (const st of quickStations) appendStationRow(st, {});
            } else {
              const emptyEl = document.createElement('div');
              emptyEl.className = 'ac-item';
              emptyEl.style.color = 'var(--muted)';
              emptyEl.style.cursor = 'default';
              emptyEl.textContent = '駅名を入力するか、下の50音一覧から選択できます';
              dropEl.appendChild(emptyEl);
            }
          }
        } else {
          const qKana = toHiragana(qNorm);
          const exactMatches = [];
          const prefixMatches = [];
          const partialMatches = [];
          for (const st of StationRegistry.allStations) {
            const candNorm = normalizeStationKey(st.name);
            const candKana = st.kana || '';
            if (candNorm === qNorm || (candKana && candKana === qKana)) {
              exactMatches.push(st);
            } else if (candNorm.startsWith(qNorm) || (candKana && candKana.startsWith(qKana))) {
              prefixMatches.push(st);
            } else if (candNorm.includes(qNorm) || (candKana && candKana.includes(qKana))) {
              partialMatches.push(st);
            }
          }
          const sortByKana = (a, b) => (a.kana || a.name).localeCompare(b.kana || b.name, 'ja');
          prefixMatches.sort(sortByKana);
          partialMatches.sort(sortByKana);

          const allMatched = exactMatches.concat(prefixMatches, partialMatches);
          allMatchedCount = allMatched.length;
          const cap = AppState.acGroupByLine ? 36 : 20;
          const candidates = allMatched.slice(0, cap);
          shownMatchedCount = candidates.length;

          if (candidates.length === 0) {
            const emptyEl = document.createElement('div');
            emptyEl.className = 'ac-item';
            emptyEl.style.color = 'var(--muted)';
            emptyEl.style.cursor = 'default';
            emptyEl.textContent = '収録対象駅に一致がありません';
            dropEl.appendChild(emptyEl);
          } else if (AppState.acGroupByLine) {
            const exactIds = new Set(exactMatches.map((s) => s.id));
            if (exactMatches.length > 0) {
              appendSectionHeader('完全一致', exactMatches.length + '駅', '');
              for (const st of exactMatches) {
                appendStationRow(st, { isExact: true });
              }
            }
            const rest = candidates.filter((st) => !exactIds.has(st.id));
            const grouped = groupStationsByPreferredLine(rest);
            for (const [lineName, sts] of grouped) {
              const isCap = classifyRouteArea(lineName) === 'CAPITAL';
              appendSectionHeader(lineName, (isCap ? '首都圏 ' : '') + sts.length + '駅', getLineColor(lineName));
              for (const st of sts) {
                appendStationRow(st, { isExact: false });
              }
            }
          } else {
            for (const st of candidates) {
              const isExact = normalizeStationKey(st.name) === qNorm || (st.kana && st.kana === qKana);
              appendStationRow(st, { isExact });
            }
          }
        }

        // History recording ON/OFF & Clear controls
        const histCount = getRecentStationHistory(50).length;
        const histEnabled = isHistoryEnabled();
        const histBar = document.createElement('div');
        histBar.className = 'ac-history-bar';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'ac-history-switch';
        toggleBtn.setAttribute('role', 'switch');
        toggleBtn.setAttribute('aria-checked', histEnabled ? 'true' : 'false');
        toggleBtn.innerHTML = '<span class="ac-history-switch-dot"></span><span>' + (histEnabled ? '履歴記録: ON' : '履歴記録: OFF') + '</span>';
        toggleBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          setHistoryEnabled(!isHistoryEnabled());
          renderDropdown(lastBrowseMode);
        });

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'ac-history-clear';
        clearBtn.disabled = histCount === 0;
        clearBtn.textContent = histCount > 0 ? '履歴クリア (' + histCount + ')' : '履歴なし';
        clearBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (clearBtn.disabled) return;
          clearStationUsage();
          renderDropdown(lastBrowseMode);
        });

        histBar.appendChild(toggleBtn);
        histBar.appendChild(clearBtn);
        dropEl.appendChild(histBar);

        if (KanaPickerControllers.has(inputId)) {
          const footer = document.createElement('div');
          footer.className = 'ac-footer';
          const moreText = allMatchedCount > shownMatchedCount ? '（他' + (allMatchedCount - shownMatchedCount) + '駅）' : '';
          footer.textContent = '50音一覧から駅を選ぶ' + moreText;
          footer.addEventListener('mousedown', (e) => {
            e.preventDefault();
            dropEl.classList.add('hidden');
            const ctrl = KanaPickerControllers.get(inputId);
            if (ctrl) ctrl.open(true);
          });
          dropEl.appendChild(footer);
        }
        dropEl.classList.remove('hidden');
      }

      inputEl.addEventListener('input', () => {
        if (!inputEl.value.trim()) {
          renderDropdown(true);
        } else {
          renderDropdown(false);
        }
        const exact = StationRegistry.byNormName.get(normalizeStationKey(inputEl.value));
        if (exact) syncRouteMapToStation(exact, focusSelector);
        else renderRouteMap(false);
        if (onSelectCallback) onSelectCallback(false);
      });
      inputEl.addEventListener('focus', async () => {
        if (!StationRegistry.loaded) await ensureStationsLoaded();
        if (inputEl.value.trim()) {
          renderDropdown(false);
        } else if (loadPinnedOrigins().length > 0 || getRecentStationHistory(1).length > 0) {
          renderDropdown(true);
        }
      });
      inputEl.addEventListener('blur', () => {
        if (blurTimer) clearTimeout(blurTimer);
        blurTimer = setTimeout(() => {
          dropEl.classList.add('hidden');
          blurTimer = null;
        }, 160);
      });
    }

    function switchTab(mode) {
      const prevMode = AppState.currentTab;
      AppState.currentTab = mode;
      document.getElementById('tab-reachable').classList.toggle('active', mode === 'reachable');
      document.getElementById('tab-split').classList.toggle('active', mode === 'split');
      document.getElementById('panel-reachable').classList.toggle('hidden', mode !== 'reachable');
      document.getElementById('panel-split').classList.toggle('hidden', mode !== 'split');
      document.getElementById('routemap-split-target').classList.toggle('hidden', mode !== 'split');
      document.getElementById('results').classList.add('hidden');
      closeAllKanaPickers();

      syncPinnedFaresAcrossViews();
      if (prevMode !== mode) {
        const rFromEl = document.getElementById('r-from');
        const sFromEl = document.getElementById('s-from');
        if (mode === 'split') {
          const srcVal = rFromEl ? rFromEl.value.trim() : '';
          if (srcVal && sFromEl) {
            const changed = normalizeStationKey(sFromEl.value) !== normalizeStationKey(srcVal);
            if (changed) {
              sFromEl.value = srcVal;
              syncSplitFares(true);
            } else if (!AppState.loadedSplitStationId) {
              syncSplitFares(false);
            }
          }
        } else if (mode === 'reachable') {
          const srcVal = sFromEl ? sFromEl.value.trim() : '';
          if (srcVal && rFromEl) {
            const changed = normalizeStationKey(rFromEl.value) !== normalizeStationKey(srcVal);
            if (changed) {
              rFromEl.value = srcVal;
              syncReachableFares(true);
            } else if (!AppState.loadedReachableStationId) {
              syncReachableFares(false);
            }
          }
        }
      }

      const activeFromVal = mode === 'reachable'
        ? (document.getElementById('r-from').value || '')
        : (document.getElementById('s-from').value || '');
      const activeSt = StationRegistry.byNormName.get(normalizeStationKey(activeFromVal));
      if (activeSt) syncRouteMapToStation(activeSt, '.st-stop.selected-from');
      else renderRouteMap(false);
    }

    const CAPITAL_LINE_ORDER = [
      '山手線',
      '中央線（東京〜高尾）',
      '京浜東北線（大宮〜横浜）',
      '東海道線（東京〜大船）',
      '東海道線（大船〜熱海）',
      '横須賀線（東京〜久里浜）',
      '総武快速線（東京〜錦糸町）',
      '総武線（御茶ノ水〜千葉）',
      '埼京線（大崎〜大宮）',
      '宇都宮線・尾久支線（日暮里〜尾久〜赤羽）',
      '宇都宮線（大宮〜黒磯）',
      '高崎線（大宮〜高崎）',
      '常磐線（上野〜取手）',
      '京葉線（東京〜蘇我）',
      '武蔵野線（府中本町〜西船橋）',
      '南武線（川崎〜立川）',
      '横浜線（東神奈川〜八王子）',
      '根岸線（横浜〜大船）'
    ];

    function classifyRouteArea(lineName) {
      const s = String(lineName || '');
      if (CAPITAL_LINE_ORDER.includes(s)) return 'CAPITAL';
      if (
        s.startsWith('中央本線') || s.startsWith('五日市線') || s.startsWith('青梅線') ||
        s.startsWith('八高線') || s.startsWith('川越線') || s.startsWith('相模線') ||
        s.startsWith('伊東線') || s.startsWith('内房線') || s.startsWith('外房線') ||
        s.startsWith('成田線') || s.startsWith('総武本線') || s.startsWith('東金線') ||
        s.startsWith('久留里線') || s.startsWith('鹿島線') || s.startsWith('京葉線・') ||
        s.startsWith('南武線・') || s.startsWith('鶴見線')
      ) return 'KANTO_SUB';
      if (
        s.startsWith('両毛線') || s.startsWith('上越線') || s.startsWith('吾妻線') ||
        s.startsWith('水戸線') || s.startsWith('水郡線') || s.startsWith('烏山線') ||
        s.startsWith('日光線') || s.startsWith('信越本線') || s.startsWith('篠ノ井線') ||
        s.startsWith('大糸線') || s.startsWith('小海線') || s.startsWith('飯山線') ||
        s.startsWith('越後線') || s.startsWith('弥彦線') || s.startsWith('白新線') ||
        s.startsWith('羽越本線') || s.startsWith('常磐線（取手') || s.startsWith('常磐線（大津港') ||
        s.startsWith('東北本線（黒磯')
      ) return 'KOSHIN_NORTH';
      return 'TOHOKU';
    }

    const ROUTE_AREA_META = [
      { key: 'KANTO_SUB', label: '首都圏近郊・房総・支線' },
      { key: 'KOSHIN_NORTH', label: '北関東・甲信越・常磐北' },
      { key: 'TOHOKU', label: '東北・南東北' }
    ];

    async function ensureRouteFareOverlay(stationEntry) {
      if (!stationEntry || !stationEntry.id) {
        AppState.routeFareStationId = '';
        AppState.routeFareMapByStationId = null;
        return;
      }
      if (AppState.routeFareStationId === stationEntry.id && AppState.routeFareMapByStationId) {
        return;
      }
      const seq = ++AppState.routeFareSeq;
      try {
        const data = await apiGet('/api/fares/zone-map?from=' + encodeURIComponent(stationEntry.id));
        if (seq !== AppState.routeFareSeq) return;
        const map = new Map();
        map.set(stationEntry.id, 0);
        const stationFares = (data && data.station_fares && typeof data.station_fares === 'object') ? data.station_fares : {};
        for (const [sid, fareVal] of Object.entries(stationFares)) {
          const num = Number(fareVal);
          if (Number.isFinite(num)) map.set(String(sid), num);
        }
        AppState.routeFareStationId = stationEntry.id;
        AppState.routeFareMapByStationId = map;
        if (AppState.routeFareOverlayFare == null && AppState.selectedReachableFare != null) {
          AppState.routeFareOverlayFare = AppState.selectedReachableFare;
        }
        renderRouteMap(false);
      } catch (_) {}
    }

    function getActiveRouteOverlayFare(fromEntry) {
      if (!fromEntry || !AppState.routeFareOverlayEnabled) return null;
      if (AppState.routeFareOverlayFare != null) return AppState.routeFareOverlayFare;
      return AppState.selectedReachableFare != null ? AppState.selectedReachableFare : null;
    }

    function getRouteLineHitSummary(fromEntry, overlayFare) {
      if (!fromEntry || overlayFare == null || overlayFare <= 0 || !AppState.routeFareMapByStationId || AppState.routeFareStationId !== fromEntry.id) {
        return null;
      }
      const fareMap = AppState.routeFareMapByStationId;
      const cacheKey = fromEntry.id + '|' + overlayFare + '|' + StationRegistry.lines.length + '|' + fareMap.size;
      if (AppState.routeLineHitCache && AppState.routeLineHitCache.key === cacheKey) {
        return AppState.routeLineHitCache;
      }

      const byLine = new Map();
      const areaStations = new Map();
      const areaHitLines = new Map();

      for (const line of StationRegistry.lines) {
        const seenLine = new Set();
        const area = classifyRouteArea(line.line_name);
        let areaSet = areaStations.get(area);
        if (!areaSet) {
          areaSet = new Set();
          areaStations.set(area, areaSet);
        }
        const stations = Array.isArray(line.stations) ? line.stations : [];
        for (const st of stations) {
          const sid = String(st.station_id);
          if (sid === fromEntry.id) continue;
          if (fareMap.get(sid) === overlayFare) {
            seenLine.add(sid);
            areaSet.add(sid);
          }
        }
        const cnt = seenLine.size;
        byLine.set(line.line_name, cnt);
        if (cnt > 0) {
          areaHitLines.set(area, (areaHitLines.get(area) || 0) + 1);
        }
      }

      const byArea = new Map();
      areaStations.forEach((set, area) => {
        byArea.set(area, { stationCount: set.size, hitLineCount: areaHitLines.get(area) || 0 });
      });

      const summary = { key: cacheKey, byLine, byArea };
      AppState.routeLineHitCache = summary;
      return summary;
    }


    function renderRouteMap(shouldScroll, focusSelector) {
      const lineTabsBox = document.getElementById('routemap-line-tabs');
      const lineTitleBox = document.getElementById('routemap-current-line-title');
      const nodesBox = document.getElementById('routemap-station-nodes');

      lineTabsBox.innerHTML = '';
      if (StationRegistry.loadError) {
        lineTitleBox.innerHTML = '<span class="error-banner" style="margin:0;">路線データの取得に失敗しました: ' + escapeHtml(StationRegistry.loadError) + '</span>';
        nodesBox.innerHTML = '';
        return;
      }
      if (!StationRegistry.loaded) {
        lineTitleBox.textContent = '路線データを読み込み中...';
        nodesBox.innerHTML = '';
        return;
      }
      if (StationRegistry.lines.length === 0) {
        lineTitleBox.textContent = '収録路線データがありません';
        nodesBox.innerHTML = '';
        return;
      }

      const currentLine = StationRegistry.lines.find((l) => l.line_name === AppState.activeRouteLine) || StationRegistry.lines[0];
      AppState.activeRouteLine = currentLine.line_name;
      const lineColor = getLineColor(currentLine.line_name);
      const stations = Array.isArray(currentLine.stations) ? currentLine.stations : [];

      const selectedFromNorm = AppState.currentTab === 'reachable'
        ? normalizeStationKey(document.getElementById('r-from').value)
        : normalizeStationKey(document.getElementById('s-from').value);
      const selectedToNorm = AppState.currentTab === 'split'
        ? normalizeStationKey(document.getElementById('s-to').value)
        : '';
      const fromEntry = selectedFromNorm ? StationRegistry.byNormName.get(selectedFromNorm) : null;
      if (fromEntry && AppState.routeFareStationId !== fromEntry.id) {
        ensureRouteFareOverlay(fromEntry);
      }

      const fareMapActive = (fromEntry && AppState.routeFareMapByStationId && AppState.routeFareStationId === fromEntry.id)
        ? AppState.routeFareMapByStationId
        : null;
      const rawOverlayFare = getActiveRouteOverlayFare(fromEntry);
      const overlayFare = (fareMapActive && rawOverlayFare != null) ? rawOverlayFare : null;
      const hitSummary = getRouteLineHitSummary(fromEntry, overlayFare);
      const getFareForStop = (st) => fareMapActive ? fareMapActive.get(String(st.station_id)) : undefined;

      const activeArea = classifyRouteArea(AppState.activeRouteLine);
      const capitalLines = [];
      const areaBuckets = { KANTO_SUB: [], KOSHIN_NORTH: [], TOHOKU: [] };

      for (const line of StationRegistry.lines) {
        const area = classifyRouteArea(line.line_name);
        if (area === 'CAPITAL') capitalLines.push(line);
        else areaBuckets[area].push(line);
      }
      capitalLines.sort((a, b) => {
        const ia = CAPITAL_LINE_ORDER.indexOf(a.line_name);
        const ib = CAPITAL_LINE_ORDER.indexOf(b.line_name);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });

      const baseNameCounts = new Map();
      for (const line of StationRegistry.lines) {
        const base = shortLineName(line.line_name);
        baseNameCounts.set(base, (baseNameCounts.get(base) || 0) + 1);
      }
      const getRouteSectionSubtitle = (line) => {
        const ln = String(line.line_name || '');
        const base = shortLineName(ln);
        if ((baseNameCounts.get(base) || 0) <= 1) return '';
        const m = ln.match(/（([^）]+)）$/);
        if (m && m[1]) return m[1];
        const sts = Array.isArray(line.stations) ? line.stations : [];
        if (sts.length >= 2) {
          return cleanDisplayStation(sts[0].station_name) + '〜' + cleanDisplayStation(sts[sts.length - 1].station_name);
        }
        return '';
      };

      const pickerCurEl = document.getElementById('routemap-line-picker-cur');
      if (pickerCurEl) {
        let hitLineTotal = 0;
        let hitStationTotal = 0;
        if (hitSummary) {
          for (const [, cnt] of hitSummary.byLine.entries()) {
            if (cnt > 0) { hitLineTotal++; hitStationTotal += cnt; }
          }
        }
        const pickerMetaHtml = hitSummary
          ? (hitLineTotal > 0
            ? '<span class="routemap-line-picker-meta">' + overlayFare + '円該当: ' + hitLineTotal + '路線</span>'
            : '<span class="routemap-line-picker-meta zero">' + overlayFare + '円該当: 0路線</span>')
          : '<span class="routemap-line-picker-meta zero">全' + StationRegistry.lines.length + '路線</span>';
        pickerCurEl.innerHTML =
          '<span class="line-dot" style="background:' + lineColor + ';width:10px;height:10px;"></span>' +
          '<span>' + escapeHtml(currentLine.line_name) + '</span>' +
          pickerMetaHtml;
      }

      const panelEl = document.getElementById('routemap-panel');
      if (panelEl) panelEl.style.setProperty('--rm-line-color', lineColor);

      const collapsedMetaEl = document.getElementById('routemap-collapsed-meta');
      if (collapsedMetaEl) {
        const lineHitCnt = hitSummary ? (hitSummary.byLine.get(currentLine.line_name) || 0) : null;
        const zonePill = overlayFare != null
          ? '<span class="routemap-collapsed-pill' + (lineHitCnt === 0 ? ' zero' : '') + '">' + overlayFare + '円ゾーン: ' + (lineHitCnt || 0) + '駅</span>'
          : '';
        const originPill = fromEntry
          ? '<span class="routemap-collapsed-pill origin">発駅: ' + escapeHtml(fromEntry.name) + '</span>'
          : '';
        collapsedMetaEl.innerHTML =
          '<span class="routemap-collapsed-line"><span class="line-dot" style="background:' + lineColor + ';width:9px;height:9px;"></span>' + escapeHtml(currentLine.line_name) + '</span>' +
          originPill +
          zonePill +
          '<span class="routemap-collapsed-hint">タップで路線図を展開 ▾</span>';
      }
      if (typeof syncNearLineHeaderSelect === 'function') syncNearLineHeaderSelect();
      if (typeof renderSavedNearLinesBar === 'function') renderSavedNearLinesBar();

      const makeLineChip = (line) => {
        const ln = line.line_name;
        const color = getLineColor(ln);
        const isActive = ln === AppState.activeRouteLine;
        const hitCount = hitSummary ? (hitSummary.byLine.get(ln) || 0) : null;
        const isZero = hitCount === 0;
        const subSection = getRouteSectionSubtitle(line);
        const chip = document.createElement('span');
        chip.className = 'chip chip-line' + (isActive ? ' active' : '') + (isZero ? ' chip-line-zero' : '');
        chip.title = hitCount != null ? (ln + '（' + overlayFare + '円: ' + hitCount + '駅）') : ln;
        if (isActive) {
          chip.style.background = color;
          chip.style.borderColor = color;
          chip.style.color = getContrastTextColor(color);
        }
        const countBadgeHtml = hitCount != null
          ? '<span class="line-hit-cnt' + (isZero ? ' zero' : '') + '">' + hitCount + '</span>'
          : '';
        const labelHtml = subSection
          ? '<span class="chip-line-stack"><span>' + escapeHtml(shortLineName(ln)) + '</span><span class="chip-line-sub">' + escapeHtml(subSection) + '</span></span>'
          : escapeHtml(shortLineName(ln));
        chip.innerHTML =
          '<span class="line-dot" style="background:' + (isActive ? getContrastTextColor(color) : color) + '"></span>' +
          labelHtml +
          countBadgeHtml;
        chip.addEventListener('click', () => {
          AppState.activeRouteLine = ln;
          renderRouteMap(false);
          if (AppState.currentTab === 'reachable' && AppState.lastReachableStations && AppState.lastReachableStations.length > 0) {
            if (AppState.selectedLineFilter !== 'ALL') AppState.selectedLineFilter = 'ALL';
            renderReachableResults();
          }
        });
        return chip;
      };

      const primaryRow = document.createElement('div');
      primaryRow.className = 'routemap-primary-row';
      for (const line of capitalLines) primaryRow.appendChild(makeLineChip(line));
      lineTabsBox.appendChild(primaryRow);

      for (const meta of ROUTE_AREA_META) {
        const list = areaBuckets[meta.key] || [];
        if (list.length === 0) continue;
        const areaInfo = hitSummary ? (hitSummary.byArea.get(meta.key) || { stationCount: 0, hitLineCount: 0 }) : null;
        const areaZero = Boolean(areaInfo && areaInfo.stationCount === 0);

        const details = document.createElement('details');
        details.className = 'routemap-area-details' + (areaZero ? ' area-zero' : '');
        const shouldOpen = activeArea === meta.key || AppState.openRouteAreas.has(meta.key);
        if (shouldOpen) details.open = true;

        const summary = document.createElement('summary');
        const areaPillHtml = areaInfo
          ? (areaInfo.stationCount > 0
            ? '<span class="routemap-area-hit-pill">' + overlayFare + '円: ' + areaInfo.hitLineCount + '路線 / ' + areaInfo.stationCount + '駅</span>'
            : '<span class="routemap-area-hit-pill zero">該当0駅</span>')
          : '';
        summary.innerHTML =
          '<span class="routemap-area-summary-main">' +
            '<span>' + escapeHtml(meta.label) + '（' + list.length + '路線）</span>' +
            areaPillHtml +
          '</span>';
        details.appendChild(summary);

        if (hitSummary && areaInfo && areaInfo.hitLineCount > 0 && areaInfo.hitLineCount < list.length) {
          const hitLines = list.filter((line) => (hitSummary.byLine.get(line.line_name) || 0) > 0);
          const zeroLines = list.filter((line) => (hitSummary.byLine.get(line.line_name) || 0) === 0);

          const hitWrap = document.createElement('div');
          hitWrap.className = 'chips';
          for (const line of hitLines) hitWrap.appendChild(makeLineChip(line));
          details.appendChild(hitWrap);

          const zeroDetails = document.createElement('details');
          zeroDetails.className = 'routemap-zero-details';
          const activeInZero = zeroLines.some((line) => line.line_name === AppState.activeRouteLine);
          if (activeInZero || AppState.openZeroRouteAreas.has(meta.key)) {
            zeroDetails.open = true;
          }
          const zeroSummary = document.createElement('summary');
          zeroSummary.textContent = '不到達路線（' + zeroLines.length + '路線・0駅）';
          zeroDetails.appendChild(zeroSummary);

          const zeroWrap = document.createElement('div');
          zeroWrap.className = 'chips';
          for (const line of zeroLines) zeroWrap.appendChild(makeLineChip(line));
          zeroDetails.appendChild(zeroWrap);

          zeroDetails.addEventListener('toggle', () => {
            if (zeroDetails.open) AppState.openZeroRouteAreas.add(meta.key);
            else AppState.openZeroRouteAreas.delete(meta.key);
          });
          details.appendChild(zeroDetails);
        } else {
          const chipsWrap = document.createElement('div');
          chipsWrap.className = 'chips';
          for (const line of list) chipsWrap.appendChild(makeLineChip(line));
          details.appendChild(chipsWrap);
        }

        details.addEventListener('toggle', () => {
          if (details.open) AppState.openRouteAreas.add(meta.key);
          else AppState.openRouteAreas.delete(meta.key);
        });
        lineTabsBox.appendChild(details);
      }

      const currentLineHitCount = hitSummary ? (hitSummary.byLine.get(currentLine.line_name) || 0) : 0;
      const hasTargetOnLine = currentLineHitCount > 0;

      const foldCtxKey = currentLine.line_name + '|' + (fromEntry ? fromEntry.id : '') + '|' + String(overlayFare);
      const foldContextChanged = AppState.expandedFoldContextKey !== foldCtxKey;
      if (foldContextChanged) {
        AppState.expandedFoldContextKey = foldCtxKey;
        AppState.toggledFoldKeys = new Set();
      }

      const originOnCurrentLine = Boolean(
        selectedFromNorm && stations.some((st) => normalizeStationKey(cleanDisplayStation(st.station_name)) === selectedFromNorm)
      );

      let transferOriginInfo = null;
      if (fromEntry && !originOnCurrentLine && stations.length > 0) {
        const originLinesArr = getStationLines({ station_id: fromEntry.id });
        const originLinesSet = new Set(originLinesArr);
        const hopMap = computeLineTransferHops(fromEntry.id);
        const curLineHop = hopMap.has(currentLine.line_name) ? hopMap.get(currentLine.line_name) : null;

        const targetIndices = [];
        if (overlayFare != null) {
          stations.forEach((st, idx) => {
            if (getFareForStop(st) === overlayFare) targetIndices.push(idx);
          });
        }
        const targetAvgIdx = targetIndices.length > 0
          ? targetIndices.reduce((acc, v) => acc + v, 0) / targetIndices.length
          : null;

        let candidates = [];
        // 1) 直接乗換駅（発駅の所属路線と共有）
        stations.forEach((st, idx) => {
          const stLines = getStationLines({ station_id: st.station_id });
          const shared = stLines.filter((ln) => originLinesSet.has(ln));
          if (shared.length > 0) {
            const bestShared = shared.slice().sort((a, b) => {
              const ia = CAPITAL_LINE_ORDER.indexOf(a);
              const ib = CAPITAL_LINE_ORDER.indexOf(b);
              return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
            })[0];
            candidates.push({ idx, st, viaLine: bestShared, hop: 1, lineCount: stLines.length });
          }
        });

        // 2) 2回以上乗換の場合：よりホップ数が少ない路線へ接続するゲートウェイ駅
        if (candidates.length === 0 && curLineHop != null && curLineHop > 1) {
          let minNeighborHop = Infinity;
          const gateways = [];
          stations.forEach((st, idx) => {
            const stLines = getStationLines({ station_id: st.station_id });
            let bestH = Infinity;
            let bestVia = '';
            for (const ln of stLines) {
              if (ln === currentLine.line_name) continue;
              const h = hopMap.has(ln) ? hopMap.get(ln) : Infinity;
              if (h < bestH) { bestH = h; bestVia = ln; }
            }
            if (bestH < curLineHop) {
              if (bestH < minNeighborHop) minNeighborHop = bestH;
              gateways.push({ idx, st, viaLine: bestVia, neighborHop: bestH, hop: curLineHop, lineCount: stLines.length });
            }
          });
          candidates = gateways.filter((g) => g.neighborHop === minNeighborHop);
        }

        // 3) フォールバック：運賃マップ上でもっとも発駅に近い駅
        if (candidates.length === 0 && fareMapActive) {
          stations.forEach((st, idx) => {
            const fv = getFareForStop(st);
            if (fv !== undefined && fv > 0) {
              candidates.push({ idx, st, viaLine: originLinesArr[0] || '', hop: curLineHop || 0, lineCount: getStationLines({ station_id: st.station_id }).length });
            }
          });
        }

        if (candidates.length > 0) {
          candidates.sort((a, b) => {
            const fa = getFareForStop(a.st);
            const fb = getFareForStop(b.st);
            const va = (fa !== undefined && fa > 0) ? fa : 999999;
            const vb = (fb !== undefined && fb > 0) ? fb : 999999;
            if (va !== vb) return va - vb;
            if (targetAvgIdx != null) {
              const da = Math.abs(a.idx - targetAvgIdx);
              const db = Math.abs(b.idx - targetAvgIdx);
              if (da !== db) return da - db;
            }
            if (b.lineCount !== a.lineCount) return b.lineCount - a.lineCount;
            return a.idx - b.idx;
          });

          const picked = candidates[0];
          let side = 'left';
          if (picked.idx === 0) {
            side = 'left';
          } else if (picked.idx === stations.length - 1) {
            side = 'right';
          } else if (targetAvgIdx != null) {
            side = targetAvgIdx >= picked.idx ? 'left' : 'right';
          } else {
            side = picked.idx <= (stations.length - 1) / 2 ? 'left' : 'right';
          }

          const originPrimaryLine = originLinesArr.slice().sort((a, b) => {
            const ia = CAPITAL_LINE_ORDER.indexOf(a);
            const ib = CAPITAL_LINE_ORDER.indexOf(b);
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
          })[0] || '';
          const returnLine = (picked.hop === 1 && picked.viaLine) ? picked.viaLine : originPrimaryLine;
          const viaLabel = picked.hop === 1 && picked.viaLine
            ? shortLineName(picked.viaLine)
            : (picked.hop >= 2 ? '乗換' + picked.hop + '回' : '乗換');

          transferOriginInfo = {
            idx: picked.idx,
            station: picked.st,
            side,
            viaLabel,
            returnLine,
            originColor: returnLine ? getLineColor(returnLine) : getPrimaryLineColor({ station_id: fromEntry.id })
          };
        }
      }

      const buildVirtualOriginElement = (info) => {
        const wrap = document.createElement('div');
        wrap.className = 'st-virtual-origin-wrap side-' + info.side;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'st-virtual-origin-btn';
        btn.style.setProperty('--line-color', info.originColor || '#0b6e4f');
        btn.title = info.returnLine
          ? ('発駅: ' + fromEntry.name + '（タップで ' + info.returnLine + ' へ移動）')
          : ('発駅: ' + fromEntry.name);
        const railLeftCls = info.side === 'left' ? ' empty' : '';
        const railRightCls = info.side === 'right' ? ' empty' : '';
        btn.innerHTML =
          '<div class="st-rail-row">' +
            '<div class="st-virtual-rail-dash' + railLeftCls + '"></div>' +
            '<div class="st-virtual-origin-dot"></div>' +
            '<div class="st-virtual-rail-dash' + railRightCls + '"></div>' +
          '</div>' +
          '<div class="st-origin-board">' +
            '<span class="st-origin-badge">発駅</span>' +
            '<div class="st-origin-name">' + escapeHtml(fromEntry.name) + '</div>' +
            '<div class="st-origin-stripe"></div>' +
          '</div>';
        btn.addEventListener('click', () => {
          if (info.returnLine && StationRegistry.lines.some((l) => l.line_name === info.returnLine)) {
            AppState.activeRouteLine = info.returnLine;
            const area = classifyRouteArea(info.returnLine);
            if (area !== 'CAPITAL') AppState.openRouteAreas.add(area);
            renderRouteMap(true);
            if (AppState.currentTab === 'reachable' && AppState.lastReachableStations && AppState.lastReachableStations.length > 0) {
              if (AppState.selectedLineFilter !== 'ALL') AppState.selectedLineFilter = 'ALL';
              renderReachableResults();
            }
          }
        });

        const conn = document.createElement('div');
        conn.className = 'st-virtual-conn';
        const arrowHtml = info.side === 'left'
          ? '<span class="st-virtual-conn-line"></span><span class="st-virtual-conn-arrow" aria-hidden="true">▸</span>'
          : '<span class="st-virtual-conn-arrow" aria-hidden="true">◂</span><span class="st-virtual-conn-line"></span>';
        conn.innerHTML =
          '<div class="st-virtual-conn-rail">' + arrowHtml + '</div>' +
          '<div class="st-virtual-via" title="' + escapeHtml(info.viaLabel) + '経由">' + escapeHtml(info.viaLabel) + '</div>';

        if (info.side === 'left') {
          wrap.appendChild(btn);
          wrap.appendChild(conn);
        } else {
          wrap.appendChild(conn);
          wrap.appendChild(btn);
        }
        return wrap;
      };

      const hasLowerOnLine = overlayFare != null && stations.some((st, idx) => {
        if (idx === 0 || idx === stations.length - 1) return false;
        if (transferOriginInfo && idx === transferOriginInfo.idx) return false;
        const stNorm = normalizeStationKey(cleanDisplayStation(st.station_name));
        const fv = getFareForStop(st);
        return stNorm !== selectedFromNorm && stNorm !== selectedToNorm && fv !== undefined && fv > 0 && fv < overlayFare;
      });
      const canCollapseIntermediate = Boolean(hasTargetOnLine && hasLowerOnLine && AppState.routeMapCollapseIntermediate);
      const zoneAccent = getComplementaryAccent(lineColor);

      if (AppState.routeMapDirLineName !== currentLine.line_name) {
        AppState.routeMapDirLineName = currentLine.line_name;
        AppState.routeMapBrowseDir = null;
      }

      const foldToggleHtml =
        '<button type="button" class="btn-fold-toggle' +
        (AppState.routeMapCollapseIntermediate ? ' active' : '') +
        (hasTargetOnLine ? '' : ' standby') +
        '" id="btn-routemap-fold-toggle" title="' +
        (hasTargetOnLine
          ? '既定モードを保存して切替（個別の運賃帯開閉は別検索でリセットされます）'
          : '既定モードを保存して切替（該当運賃ゾーンがある路線で適用されます）') +
        '">' +
          (AppState.routeMapCollapseIntermediate ? '既定: 手前を畳む' : '既定: 全駅表示') +
        '</button>';
      const foldResetHtml = (hasTargetOnLine && AppState.toggledFoldKeys.size > 0)
        ? '<button type="button" class="btn-fold-reset" id="btn-routemap-fold-reset" title="個別に開閉した運賃帯を既定状態へ戻す">一時開閉を戻す</button>'
        : '';
      const backOriginHtml = '<button type="button" class="btn-back-origin hidden" id="btn-routemap-back-origin">← 発駅へ</button>';

      const zoneOptionsMap = new Map();
      const currentLineFareCounts = new Map();
      if (fareMapActive) {
        for (const [, fVal] of fareMapActive.entries()) {
          const fn = Number(fVal);
          if (Number.isFinite(fn) && fn > 0 && isShortDistanceFare(fn)) {
            zoneOptionsMap.set(fn, (zoneOptionsMap.get(fn) || 0) + 1);
          }
        }
        for (const st of stations) {
          const fn = Number(getFareForStop(st));
          if (Number.isFinite(fn) && fn > 0) {
            currentLineFareCounts.set(fn, (currentLineFareCounts.get(fn) || 0) + 1);
          }
        }
      }
      if (overlayFare != null && !zoneOptionsMap.has(Number(overlayFare))) {
        zoneOptionsMap.set(Number(overlayFare), 0);
      }
      const zonePinnedSet = new Set((AppState.pinnedFares || []).map((f) => Number(f)));
      const sortedZoneFares = Array.from(zoneOptionsMap.keys()).sort((a, b) => a - b);

      let zoneBadgeHtml = '';
      if (fromEntry && sortedZoneFares.length > 0) {
        const selCls = overlayFare != null
          ? (hasTargetOnLine ? 'routemap-zone-select is-active' : 'routemap-zone-select is-zero')
          : 'routemap-zone-select';
        const selStyle = (overlayFare != null && hasTargetOnLine)
          ? (' style="--zone-accent:' + zoneAccent.border + ';"')
          : '';
        const firstOptLabel = overlayFare != null ? '✕ ゾーン表示を解除' : '🎯 運賃ゾーンを表示...';
        const optHtml = ['<option value="">' + firstOptLabel + '</option>'];
        const hitOnLineOpts = [];
        const otherLineOpts = [];
        for (const fn of sortedZoneFares) {
          const lineCnt = currentLineFareCounts.get(fn) || 0;
          const totalCnt = zoneOptionsMap.get(fn) || 0;
          const isPin = zonePinnedSet.has(fn);
          const selectedAttr = (overlayFare != null && Number(overlayFare) === fn) ? ' selected' : '';
          if (lineCnt > 0) {
            const mark = isPin ? '🎯 ' : '';
            const baseLabel = fn + '円ゾーン（この路線' + lineCnt + '駅 / 全' + totalCnt + '駅）';
            hitOnLineOpts.push(
              '<option value="' + fn + '" data-zero-line="0" data-base-label="' + escapeHtml(baseLabel) + '"' + selectedAttr + '>' +
                mark + baseLabel +
              '</option>'
            );
          } else {
            const mark = isPin ? '🎯⊘ ' : '⊘ ';
            const cntLabel = totalCnt > 0 ? ('他路線 ' + totalCnt + '駅') : '0駅';
            const baseLabel = fn + '円（' + cntLabel + '）';
            otherLineOpts.push(
              '<option value="' + fn + '" data-zero-line="1" data-base-label="' + escapeHtml(baseLabel) + '"' + selectedAttr + '>' +
                mark + baseLabel +
              '</option>'
            );
          }
        }
        if (hitOnLineOpts.length > 0) {
          optHtml.push('<optgroup label="この路線に該当あり（' + hitOnLineOpts.length + '段階）">' + hitOnLineOpts.join('') + '</optgroup>');
        }
        if (otherLineOpts.length > 0) {
          optHtml.push('<optgroup label="他路線のみ（この路線0駅・' + otherLineOpts.length + '段階）">' + otherLineOpts.join('') + '</optgroup>');
        }
        zoneBadgeHtml =
          '<select id="sel-routemap-zone" class="' + selCls + '"' + selStyle +
          ' aria-label="路線図に表示する運賃ゾーンを切り替え・解除" title="別の運賃ゾーンへ切替（先頭で解除）">' +
            optHtml.join('') +
          '</select>';
      }

      lineTitleBox.innerHTML =
        '<span class="routemap-line-heading">' +
          '<span class="line-dot" style="background:' + lineColor + '; width:11px; height:11px;"></span>' +
          '<span>' + escapeHtml(currentLine.line_name) + '（収録' + stations.length + '駅）</span>' +
          zoneBadgeHtml +
        '</span>' +
        '<span class="routemap-line-controls">' +
          foldResetHtml +
          foldToggleHtml +
        '</span>';

      const otherHitsBox = document.getElementById('routemap-other-hits');
      if (otherHitsBox) {
        const otherHitLines = [];
        if (overlayFare != null && !hasTargetOnLine && hitSummary) {
          const originLineSet = fromEntry && typeof getStationLines === 'function'
            ? new Set(getStationLines({ station_id: fromEntry.id }))
            : new Set();
          for (const lineObj of StationRegistry.lines) {
            const ln = lineObj.line_name;
            if (ln === currentLine.line_name) continue;
            const cnt = hitSummary.byLine.get(ln) || 0;
            if (cnt > 0) {
              otherHitLines.push({
                lineObj,
                ln,
                cnt,
                isOriginLine: originLineSet.has(ln),
                capOrder: CAPITAL_LINE_ORDER.indexOf(ln)
              });
            }
          }
          otherHitLines.sort((a, b) => {
            if (a.isOriginLine !== b.isOriginLine) return a.isOriginLine ? -1 : 1;
            if (b.cnt !== a.cnt) return b.cnt - a.cnt;
            const ca = a.capOrder === -1 ? 999 : a.capOrder;
            const cb = b.capOrder === -1 ? 999 : b.capOrder;
            if (ca !== cb) return ca - cb;
            return a.ln.localeCompare(b.ln, 'ja');
          });
        }
        otherHitsBox.innerHTML = '';
        if (otherHitLines.length > 0) {
          otherHitsBox.classList.remove('hidden');
          const lbl = document.createElement('span');
          lbl.className = 'routemap-other-hits-label';
          lbl.textContent = overlayFare + '円該当（' + otherHitLines.length + '路線）:';
          otherHitsBox.appendChild(lbl);
          for (const item of otherHitLines) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'routemap-other-hit-btn';
            const sub = getRouteSectionSubtitle(item.lineObj);
            const nameText = sub ? (shortLineName(item.ln) + '（' + sub + '）') : shortLineName(item.ln);
            btn.title = item.ln + '（' + overlayFare + '円該当 ' + item.cnt + '駅）へ切り替え';
            btn.innerHTML =
              '<span class="line-dot" style="background:' + getLineColor(item.ln) + ';width:8px;height:8px;"></span>' +
              '<span>' + escapeHtml(nameText) + '</span>' +
              '<span class="routemap-other-hit-cnt">' + item.cnt + '駅</span>';
            btn.addEventListener('click', () => {
              AppState.activeRouteLine = item.ln;
              renderRouteMap(true);
              if (AppState.currentTab === 'reachable' && AppState.lastReachableStations && AppState.lastReachableStations.length > 0) {
                if (AppState.selectedLineFilter !== 'ALL') AppState.selectedLineFilter = 'ALL';
                renderReachableResults();
              }
            });
            otherHitsBox.appendChild(btn);
          }
        } else {
          otherHitsBox.classList.add('hidden');
        }
      }

      const floatLeft = document.getElementById('routemap-float-left');
      const floatRight = document.getElementById('routemap-float-right');
      const scrollerEl = getRouteMapScroller();
      if (floatLeft) floatLeft.innerHTML = '';
      if (floatRight) floatRight.innerHTML = backOriginHtml;
      if (scrollerEl) {
        scrollerEl.classList.toggle('has-float-controls', Boolean(selectedFromNorm));
      }

      const zoneSelectEl = document.getElementById('sel-routemap-zone');
      if (zoneSelectEl) {
        zoneSelectEl.addEventListener('change', () => {
          const raw = zoneSelectEl.value;
          if (!raw) {
            AppState.routeFareOverlayEnabled = false;
            AppState.routeFareOverlayFare = null;
            renderRouteMap(false);
            return;
          }
          const nextFare = Number(raw);
          if (!Number.isFinite(nextFare) || nextFare <= 0) return;
          AppState.routeFareOverlayEnabled = true;
          AppState.routeFareOverlayFare = nextFare;
          if (
            AppState.currentTab === 'reachable' &&
            fromEntry &&
            String(AppState.loadedReachableStationId || '') === String(fromEntry.id) &&
            typeof selectAndSearchReachableFare === 'function'
          ) {
            selectAndSearchReachableFare(nextFare);
          } else {
            renderRouteMap(true);
          }
        });
      }
      const foldToggleBtn = document.getElementById('btn-routemap-fold-toggle');
      if (foldToggleBtn) {
        foldToggleBtn.addEventListener('click', () => {
          AppState.routeMapCollapseIntermediate = !AppState.routeMapCollapseIntermediate;
          saveRouteMapFoldDefault(AppState.routeMapCollapseIntermediate);
          AppState.toggledFoldKeys = new Set();
          renderRouteMap(true);
        });
      }
      const foldResetBtn = document.getElementById('btn-routemap-fold-reset');
      if (foldResetBtn) {
        foldResetBtn.addEventListener('click', () => {
          AppState.toggledFoldKeys = new Set();
          renderRouteMap(true);
        });
      }
      const backOriginBtn = document.getElementById('btn-routemap-back-origin');
      if (backOriginBtn) {
        backOriginBtn.addEventListener('click', () => {
          const dir = backOriginBtn.dataset.snapDir || AppState.routeMapBrowseDir;
          if (dir) AppState.routeMapBrowseDir = dir;
          snapRouteMapToOrigin('smooth', dir);
        });
      }

      const buildStopElement = (st, idx) => {
        const stName = cleanDisplayStation(st.station_name);
        const stNorm = normalizeStationKey(stName);
        const stopEl = document.createElement('div');
        let cls = 'st-stop';
        if (stNorm === selectedFromNorm) cls += ' selected-from';
        if (stNorm === selectedToNorm) cls += ' selected-to';
        const pendingNorm = (AppState.currentTab === 'reachable' && AppState.routeMapPendingStation)
          ? normalizeStationKey(AppState.routeMapPendingStation.name)
          : '';
        if (pendingNorm && stNorm === pendingNorm) cls += ' pending-pick';

        const fareVal = getFareForStop(st);
        const isSameFare = overlayFare != null && fareVal === overlayFare && stNorm !== selectedFromNorm;
        if (isSameFare) cls += ' same-fare';
        else if (overlayFare != null && fareVal !== undefined && stNorm !== selectedFromNorm) {
          cls += fareVal > overlayFare ? ' beyond-fare' : ' dim-fare';
        }

        const isLeftEnd = idx === 0;
        const isRightEnd = idx === stations.length - 1;
        const isTransferAnchor = Boolean(transferOriginInfo && idx === transferOriginInfo.idx);
        if (isLeftEnd) cls += ' is-endpoint is-endpoint-left';
        if (isRightEnd) cls += ' is-endpoint is-endpoint-right';
        if (isTransferAnchor) cls += ' is-transfer-anchor';

        stopEl.className = cls;
        stopEl.style.setProperty('--line-color', lineColor);
        if (st.station_id) stopEl.dataset.stationId = String(st.station_id);

        const leftEmpty = isLeftEnd ? ' empty' : '';
        const rightEmpty = isRightEnd ? ' empty' : '';

        const otherLines = getStationLines({ station_id: st.station_id }).filter((l) => l !== currentLine.line_name);
        const xferDots = otherLines.slice(0, 4).map((ol) =>
          '<span class="st-xfer-dot" style="background:' + getLineColor(ol) + '" title="' + escapeHtml(ol) + '"></span>'
        ).join('');

        const fareTag = (fareVal !== undefined && fareVal > 0 && overlayFare != null)
          ? '<div class="st-fare-tag">' + fareVal + '円</div>'
          : '';

        const isOriginStop = stNorm === selectedFromNorm;
        const labelBlockHtml = isOriginStop
          ? '<div class="st-origin-board">' +
              '<span class="st-origin-badge">発駅</span>' +
              '<div class="st-origin-name">' + escapeHtml(stName) + '</div>' +
              '<div class="st-origin-stripe"></div>' +
            '</div>'
          : '<div class="st-label">' + escapeHtml(stName) + '</div>';

        const xferAnchorTag = (isTransferAnchor && !isOriginStop)
          ? '<div class="st-xfer-anchor-badge">乗換</div>'
          : '';

        stopEl.innerHTML =
          '<div class="st-rail-row">' +
            '<div class="st-rail-seg' + leftEmpty + '" style="background:' + lineColor + '"></div>' +
            '<div class="st-circle" style="border-color:' + lineColor + '"></div>' +
            '<div class="st-rail-seg' + rightEmpty + '" style="background:' + lineColor + '"></div>' +
          '</div>' +
          labelBlockHtml +
          xferAnchorTag +
          fareTag +
          '<div class="st-xfer-dots">' + xferDots + '</div>';

        stopEl.addEventListener('click', async () => {
          if (AppState.currentTab === 'reachable') {
            if (!selectedFromNorm) {
              AppState.routeMapPendingStation = null;
              document.getElementById('r-from').value = stName;
              renderRouteMap(false);
              await syncReachableFares(true);
              return;
            }
            if (stNorm === selectedFromNorm) {
              AppState.routeMapPendingStation = null;
              renderRouteMap(false);
              return;
            }
            recordRouteMapDirectionFromElement(stopEl);
            AppState.routeMapPendingStation = {
              id: String(st.station_id || ''),
              name: stName,
              fare: fareVal,
              lineName: currentLine.line_name
            };
            renderRouteMap(false);
            // アクションバー表示時の縦ジャンプは抑制
          } else if (AppState.splitPickTarget === 'from') {
            AppState.routeMapPendingStation = null;
            document.getElementById('s-from').value = stName;
            renderRouteMap(false);
            await syncSplitFares(true);
          } else {
            AppState.routeMapPendingStation = null;
            document.getElementById('s-to').value = stName;
            renderRouteMap(false);
          }
        });
        return stopEl;
      };

      nodesBox.innerHTML = '';

      // Build visual segments:
      // - zone: target fare runs (complementary rounded window)
      // - band (lower): fare < overlayFare (auto-folded by default, user can expand/re-fold)
      // - band (higher): fare > overlayFare (expanded by default, 2+ stations collapsible as a fare band)
      const segments = [];
      let i = 0;
      while (i < stations.length) {
        const st = stations[i];
        const stNorm = normalizeStationKey(cleanDisplayStation(st.station_name));
        const fareVal = getFareForStop(st);
        const isFrom = stNorm === selectedFromNorm;
        const isTo = stNorm === selectedToNorm;
        const isEndpoint = i === 0 || i === stations.length - 1;
        const isTransferAnchorSeg = Boolean(transferOriginInfo && i === transferOriginInfo.idx);
        const isTarget = overlayFare != null && !isFrom && fareVal === overlayFare;
        const isBandCandidate = overlayFare != null && !isFrom && !isTo && !isEndpoint && !isTransferAnchorSeg && fareVal !== undefined && fareVal > 0 && fareVal !== overlayFare;

        if (isTarget) {
          const items = [];
          const startIdx = i;
          while (i < stations.length) {
            const s2 = stations[i];
            const n2 = normalizeStationKey(cleanDisplayStation(s2.station_name));
            const f2 = getFareForStop(s2);
            if (n2 !== selectedFromNorm && f2 === overlayFare) {
              items.push({ st: s2, idx: i });
              i++;
            } else {
              break;
            }
          }
          segments.push({ type: 'zone', items, startIdx, endIdx: i - 1 });
        } else if (isBandCandidate) {
          const tier = fareVal < overlayFare ? 'lower' : 'higher';
          const items = [];
          const startIdx = i;
          while (i < stations.length) {
            const isEnd2 = i === 0 || i === stations.length - 1;
            const isXfer2 = Boolean(transferOriginInfo && i === transferOriginInfo.idx);
            const s2 = stations[i];
            const n2 = normalizeStationKey(cleanDisplayStation(s2.station_name));
            const f2 = getFareForStop(s2);
            if (!isEnd2 && !isXfer2 && n2 !== selectedFromNorm && n2 !== selectedToNorm && f2 === fareVal) {
              items.push({ st: s2, idx: i });
              i++;
            } else {
              break;
            }
          }
          const foldKey = startIdx + '-' + (i - 1) + '-' + String(fareVal);
          segments.push({ type: 'band', tier, items, fareVal, foldKey, startIdx, endIdx: i - 1 });
        } else {
          segments.push({ type: 'stop', st, idx: i });
          i++;
        }
      }

      const toggleFoldKey = (key, sourceEl, fareVal) => {
        if (sourceEl) recordRouteMapDirectionFromElement(sourceEl);
        const scroller = getRouteMapScroller();
        const beforeRelLeft = (sourceEl && scroller)
          ? (sourceEl.getBoundingClientRect().left - scroller.getBoundingClientRect().left)
          : null;

        const clickedSeg = segments.find((s) => s.type === 'band' && s.foldKey === key);
        const clickedDef = clickedSeg ? (clickedSeg.tier === 'lower' && canCollapseIntermediate) : false;
        const wasCollapsed = AppState.toggledFoldKeys.has(key) ? !clickedDef : clickedDef;
        const nextCollapsed = !wasCollapsed;

        // 上り・下りの同一運賃ゾーンを同時に開閉
        const syncedSegs = (fareVal != null && Number.isFinite(Number(fareVal)))
          ? segments.filter((s) => s.type === 'band' && Number(s.fareVal) === Number(fareVal))
          : (clickedSeg ? [clickedSeg] : []);
        for (const s of syncedSegs) {
          const defCol = s.tier === 'lower' && canCollapseIntermediate;
          if (nextCollapsed !== defCol) AppState.toggledFoldKeys.add(s.foldKey);
          else AppState.toggledFoldKeys.delete(s.foldKey);
        }

        renderRouteMap(false);

        // 反対側の同時開閉で横幅が変わってもタップした帯の画面内位置が飛ばないよう補正
        if (beforeRelLeft !== null && scroller) {
          const afterEl = nodesBox.querySelector('[data-fold-key="' + key + '"]');
          if (afterEl) {
            const afterRelLeft = afterEl.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
            const delta = afterRelLeft - beforeRelLeft;
            if (Math.abs(delta) > 1) {
              scroller.scrollLeft = Math.max(0, scroller.scrollLeft + delta);
            }
          }
        }
      };

      const hasFramedSegment = segments.some((seg) =>
        seg.type === 'zone' || (seg.type === 'band' && (seg.tier === 'lower' || seg.items.length >= 2))
      );
      nodesBox.classList.toggle('has-zone-window', hasFramedSegment);

      for (const seg of segments) {
        if (seg.type === 'zone') {
          const winEl = document.createElement('div');
          winEl.className = 'st-zone-window';
          winEl.style.setProperty('--zone-accent', zoneAccent.border);
          winEl.style.setProperty('--zone-bg', zoneAccent.bg);
          winEl.style.setProperty('--zone-shadow', zoneAccent.shadow);

          const labelEl = document.createElement('div');
          labelEl.className = 'st-zone-label';
          labelEl.textContent = '🎯 ' + overlayFare + '円区間' + (seg.items.length > 1 ? '（' + seg.items.length + '駅）' : '');
          winEl.appendChild(labelEl);

          const stopsRow = document.createElement('div');
          stopsRow.className = 'st-zone-stops';
          for (const item of seg.items) {
            stopsRow.appendChild(buildStopElement(item.st, item.idx));
          }
          winEl.appendChild(stopsRow);
          const xferInZone = Boolean(transferOriginInfo && seg.startIdx <= transferOriginInfo.idx && transferOriginInfo.idx <= seg.endIdx);
          if (xferInZone && transferOriginInfo.side === 'left') {
            nodesBox.appendChild(buildVirtualOriginElement(transferOriginInfo));
          }
          nodesBox.appendChild(winEl);
          if (xferInZone && transferOriginInfo.side === 'right') {
            nodesBox.appendChild(buildVirtualOriginElement(transferOriginInfo));
          }
        } else if (seg.type === 'band') {
          const defaultCollapsed = seg.tier === 'lower' && canCollapseIntermediate;
          const isCollapsed = AppState.toggledFoldKeys.has(seg.foldKey) ? !defaultCollapsed : defaultCollapsed;
          const canWrapCollapsible = seg.tier === 'lower' || seg.items.length >= 2;

          if (isCollapsed) {
            const pillEl = document.createElement('button');
            pillEl.type = 'button';
            pillEl.className = 'st-fold-pill';
            pillEl.dataset.foldKey = seg.foldKey;
            const leftEmpty = seg.startIdx === 0 ? ' empty' : '';
            const rightEmpty = seg.endIdx === stations.length - 1 ? ' empty' : '';
            const previewNames = seg.items.slice(0, 6).map((x) => cleanDisplayStation(x.st.station_name)).join('・') +
              (seg.items.length > 6 ? ' ほか' : '');
            pillEl.title = seg.fareVal + '円帯（' + seg.items.length + '駅）をタップして展開: ' + previewNames;
            pillEl.innerHTML =
              '<div class="st-rail-row">' +
                '<div class="st-rail-seg' + leftEmpty + '" style="background:' + lineColor + '"></div>' +
                '<span class="st-fold-node" aria-hidden="true">▸</span>' +
                '<div class="st-rail-seg' + rightEmpty + '" style="background:' + lineColor + '"></div>' +
              '</div>' +
              '<div class="st-fold-stack">' +
                '<span class="st-fold-yen">' + escapeHtml(String(seg.fareVal)) + '<small>円</small></span>' +
                '<span class="st-fold-count">' + seg.items.length + '駅</span>' +
              '</div>';
            pillEl.addEventListener('click', () => toggleFoldKey(seg.foldKey, pillEl, seg.fareVal));
            nodesBox.appendChild(pillEl);
          } else if (canWrapCollapsible) {
            const bandEl = document.createElement('div');
            bandEl.className = 'st-fare-band';
            bandEl.dataset.foldKey = seg.foldKey;
            const collapseBtn = document.createElement('button');
            collapseBtn.type = 'button';
            collapseBtn.className = 'st-fare-band-btn';
            collapseBtn.title = seg.fareVal + '円帯（' + seg.items.length + '駅）を折りたたむ';
            collapseBtn.textContent = seg.fareVal + '円帯' + (seg.items.length > 1 ? '(' + seg.items.length + ')' : '') + ' ▴ 畳む';
            collapseBtn.addEventListener('click', () => toggleFoldKey(seg.foldKey, bandEl, seg.fareVal));
            bandEl.appendChild(collapseBtn);

            const stopsRow = document.createElement('div');
            stopsRow.className = 'st-fare-band-stops';
            for (const item of seg.items) {
              stopsRow.appendChild(buildStopElement(item.st, item.idx));
            }
            bandEl.appendChild(stopsRow);
            nodesBox.appendChild(bandEl);
          } else {
            for (const item of seg.items) {
              nodesBox.appendChild(buildStopElement(item.st, item.idx));
            }
          }
        } else {
          const isXferStop = Boolean(transferOriginInfo && seg.idx === transferOriginInfo.idx);
          if (isXferStop && transferOriginInfo.side === 'left') {
            nodesBox.appendChild(buildVirtualOriginElement(transferOriginInfo));
          }
          nodesBox.appendChild(buildStopElement(seg.st, seg.idx));
          if (isXferStop && transferOriginInfo.side === 'right') {
            nodesBox.appendChild(buildVirtualOriginElement(transferOriginInfo));
          }
        }
      }

      renderRouteMapActionBar(fromEntry, selectedFromNorm, overlayFare, currentLine.line_name);
      renderFrequentOriginsChips();
      bindRouteMapViewportWatchers();

      if (shouldScroll || (foldContextChanged && hasTargetOnLine)) {
        const isExplicitNonOrigin = Boolean(focusSelector && focusSelector !== '.st-stop.selected-from');
        if (!isExplicitNonOrigin && snapRouteMapToOrigin('smooth')) {
          // Snapped according to browse direction / target zone side
        } else {
          const target = nodesBox.querySelector(focusSelector || (hasTargetOnLine ? '.st-zone-window' : '.st-stop.selected-from, .st-virtual-origin-wrap'));
          const scroller = getRouteMapScroller();
          if (target && scroller && scroller.clientWidth > 0) {
            const tRect = target.getBoundingClientRect();
            const sRect = scroller.getBoundingClientRect();
            const targetCenter = (tRect.left - sRect.left) + scroller.scrollLeft + (tRect.width / 2);
            const maxLeft = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
            const nextLeft = Math.max(0, Math.min(maxLeft, Math.round(targetCenter - (scroller.clientWidth / 2))));
            AppState.routeMapAutoScrollUntil = Date.now() + 520;
            scroller.scrollTo({ left: nextLeft, behavior: 'smooth' });
          }
        }
      }
      requestAnimationFrame(() => updateRouteMapOriginIndicator(false));
    }

    async function fetchStationFares(stationId) {
      const data = await apiGet('/api/fares?from=' + encodeURIComponent(stationId));
      const list = Array.isArray(data.fares) ? data.fares : [];
      return list
        .map((row) => ({ ic_fare: Number(row.ic_fare), station_count: Number(row.station_count) }))
        .filter((row) => Number.isFinite(row.ic_fare) && row.ic_fare > 0)
        .sort((a, b) => a.ic_fare - b.ic_fare);
    }

    async function ensureFareCatalogLoaded() {
      if (FareCatalog.loaded) return FareCatalog;
      if (FareCatalog.loadPromise) return FareCatalog.loadPromise;
      FareCatalog.loadPromise = (async () => {
        try {
          const data = await apiGet('/api/fares/catalog');
          FareCatalog.allFares = Array.isArray(data.all_fares)
            ? data.all_fares.map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b)
            : [];
          FareCatalog.tokyoFares = Array.isArray(data.tokyo_fares)
            ? data.tokyo_fares.map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b)
            : [];
          FareCatalog.tokyoMaxFare = Number(data.tokyo_max_fare) ||
            (FareCatalog.allFares.length > 0 ? FareCatalog.allFares[FareCatalog.allFares.length - 1] : 0);
          FareCatalog.loadError = '';
          FareCatalog.loaded = true;
        } catch (err) {
          FareCatalog.loadError = err.message || String(err);
          FareCatalog.loadPromise = null;
        }
        return FareCatalog;
      })();
      return FareCatalog.loadPromise;
    }

    function updateFareToolbarUI() {
      const pinWrap = document.getElementById('r-pin-wrap');
      const pinBtn = document.getElementById('r-pin-toggle-btn');
      const pinPanel = document.getElementById('r-pin-panel');
      const pinTags = document.getElementById('r-pin-tags');
      const zeroLabel = document.getElementById('r-zero-toggle-label');
      const zeroInput = document.getElementById('r-zero-toggle');

      if (pinBtn) {
        const cnt = AppState.pinnedFares.length;
        const isOpen = Boolean(AppState.pinEditorOpen);
        const mainText = cnt > 0 ? '🎯 狙い目固定 (' + cnt + ')' : '🎯 狙い目固定';
        const subText = isOpen ? '閉じる' : (cnt > 0 ? '編集' : '登録');
        const chevron = '<svg class="fare-tool-chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8L9.5 4.5"/></svg>';
        pinBtn.innerHTML = mainText + ' <span class="fare-tool-sub">' + subText + chevron + '</span>';
        pinBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        pinBtn.setAttribute('aria-controls', 'r-pin-panel');
        pinBtn.title = isOpen ? '狙い目運賃の入力欄を閉じる' : 'クリックして狙い目運賃の入力欄を開く';
        pinBtn.classList.toggle('open', isOpen);
        pinBtn.classList.toggle('has-items', !isOpen && cnt > 0);
        pinBtn.classList.remove('active');
      }
      if (pinWrap) {
        pinWrap.classList.toggle('open', Boolean(AppState.pinEditorOpen));
      }
      if (pinPanel) {
        pinPanel.classList.toggle('hidden', !AppState.pinEditorOpen);
      }
      if (pinTags) {
        if (AppState.pinnedFares.length === 0) {
          pinTags.innerHTML = '<span class="chips-hint" style="margin:0;">まだ固定された運賃はありません（例: 155, 199, 209）</span>';
        } else {
          pinTags.innerHTML = AppState.pinnedFares.map((f) =>
            '<span class="fare-pin-tag">' + f + '円<button type="button" data-remove-pin="' + f + '" aria-label="' + f + '円を解除">×</button></span>'
          ).join('');
        }
      }
      if (zeroInput) zeroInput.checked = AppState.showZeroFares;
      if (zeroLabel) zeroLabel.classList.toggle('active', AppState.showZeroFares);
      if (typeof renderPinnedQuickBar === 'function') renderPinnedQuickBar();
    }

    function findNearestValidFares(target) {
      let lower = null;
      let upper = null;
      for (const f of FareCatalog.allFares) {
        if (f < target) lower = f;
        else if (f > target) {
          upper = f;
          break;
        }
      }
      return [lower, upper].filter((v) => v !== null);
    }

    function clearPinSuggestions() {
      AppState.lastPinSuggestUnknowns = [];
      const box = document.getElementById('r-pin-suggest');
      if (!box) return;
      box.innerHTML = '';
      box.classList.add('hidden');
    }

    function renderPinSuggestions(unknownFares) {
      const box = document.getElementById('r-pin-suggest');
      if (!box) return;
      const list = Array.isArray(unknownFares) ? unknownFares.slice(0, 3) : [];
      if (list.length === 0 || !FareCatalog.loaded || FareCatalog.allFares.length === 0) {
        clearPinSuggestions();
        return;
      }

      AppState.lastPinSuggestUnknowns = list;
      const pinnedSet = new Set(AppState.pinnedFares);
      const hasOrigin = Boolean(AppState.loadedReachableStationId && AppState.loadedReachableFares.length > 0);
      const countMap = new Map();
      if (hasOrigin) {
        for (const r of AppState.loadedReachableFares) {
          countMap.set(r.ic_fare, r.station_count);
        }
      }

      const rowsHtml = list.map((target) => {
        const near = findNearestValidFares(target);
        if (near.length === 0) return '';
        const minAbs = Math.min.apply(null, near.map((x) => Math.abs(x - target)));
        const btns = near.map((f) => {
          const diff = f - target;
          const diffLabel = (diff > 0 ? '+' : '') + diff + '円';
          const isClosest = Math.abs(f - target) === minAbs;
          const isAdded = pinnedSet.has(f);
          const cnt = hasOrigin ? (countMap.get(f) || 0) : null;
          const cntHtml = hasOrigin
            ? (cnt > 0
                ? '<span class="fare-pin-suggest-meta">・' + cnt + '駅</span>'
                : '<span class="fare-pin-suggest-zero">・収録内0</span>')
            : '';
          if (isAdded) {
            return '<button type="button" class="fare-pin-suggest-btn added" disabled>' +
              '✓ ' + f + '円 追加済 <span class="fare-pin-suggest-meta">(' + diffLabel + ')</span>' + cntHtml +
              '</button>';
          }
          return '<button type="button" class="fare-pin-suggest-btn' + (isClosest ? ' closest' : '') +
            '" data-add-pin="' + f + '" data-for-target="' + target + '" title="' + f + '円を固定運賃に追加">' +
            '+ ' + f + '円 <span class="fare-pin-suggest-meta">(' + diffLabel + ')</span>' + cntHtml +
            '</button>';
        }).join('');
        return '<div class="fare-pin-suggest-row">' +
          '<span class="fare-pin-suggest-label">' + target + '円に近い設定額:</span>' +
          btns +
          '</div>';
      }).filter(Boolean).join('');

      if (!rowsHtml) {
        clearPinSuggestions();
        return;
      }
      box.innerHTML = rowsHtml;
      box.classList.remove('hidden');
    }

    function addSinglePinnedFare(rawVal, rawTarget) {
      const f = Number(rawVal);
      if (!Number.isInteger(f) || !FareCatalog.allFares.includes(f)) return;
      if (!AppState.pinnedFares.includes(f)) {
        AppState.pinnedFares = AppState.pinnedFares.concat([f]).sort((a, b) => a - b);
        savePinnedFares();
      }
      const targetNum = Number(rawTarget);
      const hasTarget = rawTarget !== null && rawTarget !== '' && Number.isFinite(targetNum);
      if (hasTarget) {
        AppState.lastPinSuggestUnknowns = AppState.lastPinSuggestUnknowns.filter((t) => t !== targetNum);
      } else {
        AppState.lastPinSuggestUnknowns = [];
      }
      updateFareToolbarUI();
      renderReachableFareChips();
      if (AppState.lastPinSuggestUnknowns.length > 0) {
        renderPinSuggestions(AppState.lastPinSuggestUnknowns);
      } else {
        clearPinSuggestions();
      }
      setPinMsg(hasTarget ? (targetNum + '円の代わりに ' + f + '円を固定運賃に追加しました。') : (f + '円を固定運賃に追加しました。'), true);
    }

    function setPinMsg(msg, isOk) {
      const box = document.getElementById('r-pin-msg');
      if (!box) return;
      box.textContent = msg || '';
      box.className = 'fare-pin-msg' + (isOk ? ' ok' : '') + (msg ? '' : ' hidden');
    }

    async function preloadFareCatalogAndCleanPins() {
      const cat = await ensureFareCatalogLoaded();
      if (!cat.loaded || cat.allFares.length === 0) return;
      const validSet = new Set(cat.allFares);
      const before = AppState.pinnedFares.slice();
      const cleaned = before.filter((f) => validSet.has(f));
      if (cleaned.length !== before.length) {
        const removed = before.filter((f) => !validSet.has(f));
        AppState.pinnedFares = cleaned;
        savePinnedFares();
        updateFareToolbarUI();
        renderReachableFareChips();
        setPinMsg('収録路線に設定のない固定運賃を除外しました: ' + removed.map((v) => v + '円').join('・'), false);
      }
    }

    async function addPinnedFaresFromInput() {
      const inputEl = document.getElementById('r-pin-input');
      if (!inputEl) return;

      const submittedRaw = inputEl.value;
      const parsed = parseFareEntries(submittedRaw);
      if (parsed.nums.length === 0 && parsed.invalid.length === 0) {
        clearPinSuggestions();
        setPinMsg('金額を半角または全角数字で入力してください（カンマ区切り可 例: 155, 199, 209）', false);
        return;
      }

      if (!FareCatalog.loaded) {
        setPinMsg('設定運賃一覧を確認中...', true);
        await ensureFareCatalogLoaded();
      }
      if (!FareCatalog.loaded || FareCatalog.allFares.length === 0) {
        setPinMsg('設定運賃一覧を取得できなかったため検証できませんでした。少し待ってから再試行してください。', false);
        return;
      }

      const validSet = new Set(FareCatalog.allFares);
      const existingSet = new Set(AppState.pinnedFares);
      const added = [];
      const already = [];
      const unknown = [];
      const seenNum = new Set();

      for (const n of parsed.nums) {
        if (seenNum.has(n)) continue;
        seenNum.add(n);
        if (!validSet.has(n)) unknown.push(n);
        else if (existingSet.has(n)) already.push(n);
        else {
          existingSet.add(n);
          added.push(n);
        }
      }

      if (added.length > 0) {
        AppState.pinnedFares = Array.from(existingSet).sort((a, b) => a - b);
        savePinnedFares();
        updateFareToolbarUI();
        renderReachableFareChips();
      }

      const invalidUnique = Array.from(new Set(parsed.invalid));
      if (inputEl.value === submittedRaw) {
        inputEl.value = '';
      }

      const msgs = [];
      if (added.length > 0) msgs.push('追加しました: ' + added.map((v) => v + '円').join('・'));
      if (already.length > 0) msgs.push('追加済み: ' + already.map((v) => v + '円').join('・'));
      if (unknown.length > 0) {
        const extra = unknown.length > 3 ? ' 他' + (unknown.length - 3) + '件' : '';
        msgs.push('収録路線に設定されていない運賃のため追加できません: ' + unknown.slice(0, 3).map((v) => v + '円').join('・') + extra + '（下の候補をクリックして追加できます）');
        renderPinSuggestions(unknown);
      } else {
        clearPinSuggestions();
      }
      if (invalidUnique.length > 0) {
        msgs.push('整数として解釈できない入力: ' + invalidUnique.slice(0, 3).join('・'));
      }

      const hasError = unknown.length > 0 || invalidUnique.length > 0;
      setPinMsg(msgs.join(' / '), !hasError);
    }

    function ensureReachableToolbarMounted() {
      const legacy = document.getElementById('r-fare-toolbar');
      if (legacy && legacy.parentNode) legacy.parentNode.removeChild(legacy);
    }

    function renderSplitPinnedSummary() {
      const targetChips = document.getElementById('s-target-chips');
      const hint = document.getElementById('s-target-hint');
      if (!targetChips || !hint) return;
      if (!AppState.loadedSplitStationId) return;

      const pinnedSet = new Set(AppState.pinnedFares);
      const chips = Array.from(targetChips.querySelectorAll('.chip-target'));
      if (chips.length === 0) return;

      const shortChips = chips.filter((el) => {
        const fv = Number(el.dataset.fare);
        return isShortDistanceFare(fv) || pinnedSet.has(fv);
      });
      chips.forEach((el) => {
        const fv = Number(el.dataset.fare);
        const keep = isShortDistanceFare(fv) || pinnedSet.has(fv);
        el.classList.toggle('hidden', !keep);
        const isPin = pinnedSet.has(fv);
        el.classList.toggle('chip-pinned', isPin);
        el.textContent = (isPin ? '🎯 ' : '') + fv + '円';
      });
      shortChips.sort((a, b) => {
        const fa = Number(a.dataset.fare);
        const fb = Number(b.dataset.fare);
        const pa = pinnedSet.has(fa) ? 0 : 1;
        const pb = pinnedSet.has(fb) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return fa - fb;
      });
      shortChips.forEach((el) => targetChips.appendChild(el));

      const pinNote = AppState.pinnedFares.length > 0
        ? ' / 狙い目固定: ' + AppState.pinnedFares.map((f) => f + '円').join('・')
        : '';
      hint.className = 'chips-hint';
      hint.textContent = '近距離（〜' + SHORT_DISTANCE_MAX_FARE + '円）のIC運賃を表示中・複数タップで回収指定' + pinNote;
    }

    function renderFrequentOriginsFor(barId, inputId, onPicked) {
      const bar = document.getElementById(barId);
      const inputEl = document.getElementById(inputId);
      if (!bar || !inputEl) return;

      const pinned = loadPinnedOrigins();
      const usageMap = loadStationUsage();
      const freq = getFrequentOrigins(5);
      const merged = [];
      const seenNorm = new Set();

      for (const p of pinned) {
        const norm = normalizeStationKey(p.name);
        if (!norm || seenNorm.has(norm)) continue;
        const resolved = (p.id && StationRegistry.byId.get(String(p.id))) || StationRegistry.byNormName.get(norm);
        if (StationRegistry.loaded && !resolved) continue;
        seenNorm.add(norm);
        const sid = resolved ? resolved.id : p.id;
        const displayName = resolved ? resolved.name : p.name;
        const u = (sid && usageMap[sid]) || Object.values(usageMap).find((v) => normalizeStationKey(v && v.name) === norm);
        merged.push({
          id: sid || '',
          name: displayName,
          count: u ? Number(u.count || 0) : 0,
          pinned: true
        });
      }
      for (const f of freq) {
        const norm = normalizeStationKey(f.name);
        if (!norm || seenNorm.has(norm)) continue;
        const resolved = (f.id && StationRegistry.byId.get(String(f.id))) || StationRegistry.byNormName.get(norm);
        if (StationRegistry.loaded && !resolved) continue;
        seenNorm.add(norm);
        merged.push({
          id: resolved ? resolved.id : f.id,
          name: resolved ? resolved.name : f.name,
          count: f.count,
          pinned: false
        });
      }

      const rawCurrent = (inputEl.value || '').trim();
      const currentSt = rawCurrent ? StationRegistry.byNormName.get(normalizeStationKey(rawCurrent)) : null;
      const currentId = currentSt ? currentSt.id : '';
      const currentName = currentSt ? currentSt.name : '';
      const currentPinned = currentName ? isPinnedOrigin(currentId, currentName) : false;

      const renderSig = [
        currentId,
        currentName,
        currentPinned ? '1' : '0',
        merged.slice(0, 7).map((x) => (x.pinned ? 'P:' : 'F:') + x.name + ':' + x.count).join(',')
      ].join('|');
      if (bar.dataset.renderSig === renderSig) return;
      bar.dataset.renderSig = renderSig;

      if (merged.length === 0 && !currentName) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      bar.classList.remove('hidden');
      const pinBtnHtml = currentName
        ? '<button type="button" class="btn-pin-origin' + (currentPinned ? ' pinned' : '') + '" data-pin-current-origin="1"' +
            (currentPinned ? ' disabled title="' + escapeHtml(currentName) + 'は固定済みです（チップ右端の×で解除できます）"' : ' title="' + escapeHtml(currentName) + 'をよく使う始点に固定"') + '>' +
            (currentPinned ? '✓ ' + escapeHtml(currentName) + ' 固定済' : '📌 ' + escapeHtml(currentName) + 'を固定') +
          '</button>'
        : '';
      const chipsHtml = merged.slice(0, 7).map((item) => {
        if (item.pinned) {
          return '<span class="chip chip-origin-pinned chip-pinned-removable" role="button" tabindex="0" data-freq-station="' + escapeHtml(item.name) + '" title="' + escapeHtml(item.name) + 'を出発駅に選択／右の×で固定解除">' +
            '📌 ' + escapeHtml(item.name) + (item.count > 0 ? ' <small>(' + item.count + ')</small>' : '') +
            '<button type="button" class="chip-pin-remove" data-unpin-origin-id="' + escapeHtml(item.id || '') + '" data-unpin-origin-name="' + escapeHtml(item.name) + '" aria-label="' + escapeHtml(item.name) + 'の始点固定を解除" title="' + escapeHtml(item.name) + 'の固定を解除">×</button>' +
          '</span>';
        }
        return '<button type="button" class="chip chip-near" data-freq-station="' + escapeHtml(item.name) + '" title="検索 ' + item.count + ' 回">' +
          escapeHtml(item.name) + (item.count > 0 ? ' <small>(' + item.count + ')</small>' : '') +
        '</button>';
      }).join('');

      bar.innerHTML = '<span class="freq-origins-label">よく使う始点:</span>' + pinBtnHtml + chipsHtml;

      bar.onclick = async (ev) => {
        const target = ev.target && ev.target.closest ? ev.target : null;
        if (!target) return;
        const unpinBtn = target.closest('[data-unpin-origin-name]');
        if (unpinBtn) {
          ev.stopPropagation();
          const uid = unpinBtn.getAttribute('data-unpin-origin-id') || '';
          const uname = unpinBtn.getAttribute('data-unpin-origin-name') || '';
          if (uname && isPinnedOrigin(uid, uname)) {
            togglePinnedOrigin(uid, uname);
          }
          return;
        }
        if (target.closest('[data-pin-current-origin]')) {
          await ensureStationsLoaded();
          const latestRaw = (inputEl.value || '').trim();
          const latestSt = latestRaw ? StationRegistry.byNormName.get(normalizeStationKey(latestRaw)) : null;
          if (!latestSt) return;
          if (!isPinnedOrigin(latestSt.id, latestSt.name)) {
            togglePinnedOrigin(latestSt.id, latestSt.name);
          }
          return;
        }
        const btn = target.closest('[data-freq-station]');
        if (!btn) return;
        const name = btn.getAttribute('data-freq-station') || '';
        if (!name) return;
        inputEl.value = name;
        await ensureStationsLoaded();
        const st = StationRegistry.byNormName.get(normalizeStationKey(name));
        if (st) syncRouteMapToStation(st, '.st-stop.selected-from');
        renderFrequentOriginsChips();
        if (onPicked) await onPicked(true);
      };
    }

    function renderFrequentOriginsChips() {
      renderFrequentOriginsFor('r-freq-origins', 'r-from', syncReachableFares);
      renderFrequentOriginsFor('s-freq-origins', 's-from', syncSplitFares);
    }

    function getAvailableLineNamesSet() {
      const set = new Set();
      if (StationRegistry && Array.isArray(StationRegistry.lines)) {
        for (const l of StationRegistry.lines) {
          if (l && l.line_name) set.add(l.line_name);
        }
      }
      return set;
    }

    function clearNearLineCandidates() {
      AppState.nearLineCandidates = [];
      renderNearCandidatesBar();
      syncNearLineHeaderSelect();
    }

    function renderSavedNearLinesBar() {
      const curBtn = document.getElementById('btn-routemap-save-line');
      if (curBtn) {
        const curLine = AppState.activeRouteLine || '';
        const savedCur = isSavedNearLine(curLine);
        curBtn.disabled = !curLine;
        curBtn.classList.toggle('saved', savedCur);
        curBtn.textContent = savedCur ? '★ お気に入り済（解除）' : '＋ お気に入り';
        curBtn.title = curLine
          ? (savedCur ? (curLine + ' をお気に入り路線から削除') : (curLine + ' をお気に入り路線に登録'))
          : '路線を選択してください';
      }

      const bar = document.getElementById('routemap-saved-bar');
      if (!bar) return;

      const availableSet = getAvailableLineNamesSet();
      const hasRegistry = availableSet.size > 0;
      const savedList = (Array.isArray(AppState.savedNearLines) ? AppState.savedNearLines : [])
        .filter((ln) => !hasRegistry || availableSet.has(ln));

      const baseCounts = new Map();
      for (const ln of savedList) {
        const bn = shortLineName(ln);
        baseCounts.set(bn, (baseCounts.get(bn) || 0) + 1);
      }

      const chipsHtml = savedList.length > 0
        ? savedList.map((ln) => {
            const color = getLineColor(ln);
            const bn = shortLineName(ln);
            const label = (baseCounts.get(bn) || 0) > 1 ? ln : bn;
            const isAct = ln === AppState.activeRouteLine;
            const dotColor = isAct ? getContrastTextColor(color) : color;
            return '<span class="routemap-saved-chip' + (isAct ? ' active' : '') + '">' +
              '<button type="button" class="routemap-saved-pick" data-saved-pick="' + escapeHtml(ln) + '" title="' + escapeHtml(ln) + ' を表示">' +
                '<span class="line-dot" style="background:' + dotColor + '"></span>' +
                '<span>' + escapeHtml(label) + '</span>' +
              '</button>' +
              '<button type="button" class="routemap-saved-del" data-saved-del="' + escapeHtml(ln) + '" aria-label="' + escapeHtml(ln) + ' を削除" title="' + escapeHtml(ln) + ' をお気に入り路線から削除">×</button>' +
            '</span>';
          }).join('')
        : '<span class="routemap-saved-empty">未登録（右から追加、または現在路線の「＋ お気に入り」で追加できます）</span>';

      const allLines = hasRegistry ? StationRegistry.lines.map((l) => l.line_name) : [];
      const addable = allLines.filter((ln) => !savedList.includes(ln));

      const groupedAddable = new Map();
      const capitalAddable = [];
      for (const ln of addable) {
        const area = classifyRouteArea(ln);
        if (area === 'CAPITAL') capitalAddable.push(ln);
        else {
          if (!groupedAddable.has(area)) groupedAddable.set(area, []);
          groupedAddable.get(area).push(ln);
        }
      }
      capitalAddable.sort((a, b) => {
        const ia = CAPITAL_LINE_ORDER.indexOf(a);
        const ib = CAPITAL_LINE_ORDER.indexOf(b);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib) || a.localeCompare(b, 'ja');
      });

      let addOptionsHtml = '<option value="">＋ 路線を追加...</option>';
      if (capitalAddable.length > 0) {
        addOptionsHtml += '<optgroup label="首都圏・主要路線">' +
          capitalAddable.map((ln) => '<option value="' + escapeHtml(ln) + '">' + escapeHtml(ln) + '</option>').join('') +
        '</optgroup>';
      }
      for (const meta of ROUTE_AREA_META) {
        const list = groupedAddable.get(meta.key) || [];
        if (list.length === 0) continue;
        list.sort((a, b) => a.localeCompare(b, 'ja'));
        addOptionsHtml += '<optgroup label="' + escapeHtml(meta.label) + '">' +
          list.map((ln) => '<option value="' + escapeHtml(ln) + '">' + escapeHtml(ln) + '</option>').join('') +
        '</optgroup>';
      }

      bar.innerHTML =
        '<span class="routemap-saved-label">★ お気に入り路線' + (savedList.length > 0 ? '（' + savedList.length + '）' : '') + ':</span>' +
        '<div class="routemap-saved-chips">' + chipsHtml + '</div>' +
        '<div class="routemap-saved-add">' +
          '<select class="routemap-saved-add-select" id="routemap-saved-add-select" aria-label="お気に入り路線に追加する路線を選択"' + (addable.length === 0 ? ' disabled' : '') + '>' +
            addOptionsHtml +
          '</select>' +
          '<button type="button" class="routemap-saved-add-btn" id="btn-routemap-saved-add" disabled>追加</button>' +
        '</div>';

      bar.querySelectorAll('[data-saved-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ln = btn.getAttribute('data-saved-pick');
          if (!ln) return;
          const found = (AppState.nearLineCandidates || []).find((c) => c.lineName === ln);
          applyNearLineCandidate(found || { lineName: ln, stationId: '', stationName: '', distText: '' });
        });
      });

      bar.querySelectorAll('[data-saved-del]').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const ln = btn.getAttribute('data-saved-del');
          if (ln) removeSavedNearLine(ln);
        });
      });

      const addSel = document.getElementById('routemap-saved-add-select');
      const addBtn = document.getElementById('btn-routemap-saved-add');
      if (addSel && addBtn) {
        addSel.addEventListener('change', () => {
          addBtn.disabled = !addSel.value;
        });
        addBtn.addEventListener('click', () => {
          const ln = addSel.value;
          if (!ln) return;
          addSavedNearLine(ln);
        });
      }
    }

    function renderNearCandidatesBar() {
      const nearBar = document.getElementById('routemap-near-bar');
      if (!nearBar) return;
      const nearCandidates = Array.isArray(AppState.nearLineCandidates) ? AppState.nearLineCandidates : [];
      if (nearCandidates.length === 0) {
        nearBar.classList.add('hidden');
        nearBar.innerHTML = '';
        return;
      }
      const firstSt = nearCandidates[0].stationName;
      nearBar.innerHTML =
        '<span class="routemap-near-label">📍 現在地付近・一時（' + escapeHtml(firstSt) + '周辺）:</span>' +
        '<div class="routemap-near-chips">' +
          nearCandidates.slice(0, 8).map((c) => {
            const color = getLineColor(c.lineName);
            const sub = c.stationName + (c.distText ? '・' + c.distText : '');
            const isAct = c.lineName === AppState.activeRouteLine;
            const isSav = isSavedNearLine(c.lineName);
            const dotColor = isAct ? getContrastTextColor(color) : color;
            return '<span class="routemap-near-item' + (isAct ? ' active' : '') + '">' +
              '<button type="button" class="routemap-near-chip' + (isAct ? ' active' : '') + '" data-line-name="' + escapeHtml(c.lineName) + '">' +
                '<span class="line-dot" style="background:' + dotColor + '"></span>' +
                '<span>' + escapeHtml(shortLineName(c.lineName)) + '</span>' +
                '<span class="routemap-near-sub">(' + escapeHtml(sub) + ')</span>' +
              '</button>' +
              '<button type="button" class="routemap-near-save' + (isSav ? ' saved' : '') + '" data-near-save="' + escapeHtml(c.lineName) + '" title="' + (isSav ? 'お気に入り路線から解除' : 'お気に入り路線に登録') + '">' + (isSav ? '★' : '＋') + '</button>' +
            '</span>';
          }).join('') +
        '</div>' +
        '<button type="button" class="routemap-near-close" id="btn-routemap-near-close" title="現在地付近の候補をクリアして閉じる">✕</button>';
      nearBar.classList.remove('hidden');
      nearBar.querySelectorAll('.routemap-near-chip').forEach((ch) => {
        ch.addEventListener('click', () => {
          const found = nearCandidates.find((c) => c.lineName === ch.dataset.lineName);
          if (found) applyNearLineCandidate(found);
        });
      });
      nearBar.querySelectorAll('[data-near-save]').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const ln = btn.getAttribute('data-near-save');
          if (ln) toggleSavedNearLine(ln);
        });
      });
      const closeBtn = document.getElementById('btn-routemap-near-close');
      if (closeBtn) closeBtn.addEventListener('click', () => clearNearLineCandidates());
    }

    function syncNearLineHeaderSelect() {
      const sel = document.getElementById('routemap-header-near-select');
      if (!sel) return;

      const availableSet = getAvailableLineNamesSet();
      const hasRegistry = availableSet.size > 0;
      const savedLines = (Array.isArray(AppState.savedNearLines) ? AppState.savedNearLines : [])
        .filter((ln) => !hasRegistry || availableSet.has(ln));
      const gpsAll = (Array.isArray(AppState.nearLineCandidates) ? AppState.nearLineCandidates : []).slice(0, 8);
      const gpsByLine = new Map(gpsAll.map((c) => [c.lineName, c]));
      const savedSet = new Set(savedLines);
      const gpsOnly = gpsAll.filter((c) => !savedSet.has(c.lineName));

      let fallbackLines = [];
      if (savedLines.length === 0 && gpsOnly.length === 0) {
        const seenFb = new Set();
        const pushFb = (ln) => {
          if (!ln || seenFb.has(ln)) return;
          if (hasRegistry && !availableSet.has(ln)) return;
          seenFb.add(ln);
          fallbackLines.push(ln);
        };
        const fromInput = document.getElementById(AppState.currentTab === 'split' ? 's-from' : 'r-from');
        const fromNorm = fromInput ? normalizeStationKey(fromInput.value) : '';
        const fromEntry = fromNorm && StationRegistry ? StationRegistry.byNormName.get(fromNorm) : null;
        if (fromEntry) {
          for (const ln of getStationLines({ station_id: fromEntry.id })) pushFb(ln);
        }
        if (AppState.activeRouteLine) pushFb(AppState.activeRouteLine);
        for (const ln of CAPITAL_LINE_ORDER) {
          if (fallbackLines.length >= 12) break;
          pushFb(ln);
        }
        if (fallbackLines.length === 0 && hasRegistry) {
          for (const l of StationRegistry.lines.slice(0, 10)) pushFb(l.line_name);
        }
      }

      const allOptionLineNames = savedLines.concat(gpsOnly.map((c) => c.lineName), fallbackLines);
      if (allOptionLineNames.length === 0) {
        sel.classList.remove('hidden');
        sel.innerHTML = '<option value="">路線を読み込み中...</option>';
        return;
      }

      sel.classList.remove('hidden');
      const baseCounts = new Map();
      for (const ln of allOptionLineNames) {
        const bn = shortLineName(ln);
        baseCounts.set(bn, (baseCounts.get(bn) || 0) + 1);
      }
      const formatLineLabel = (ln) => {
        const bn = shortLineName(ln);
        return (baseCounts.get(bn) || 0) > 1 ? ln : bn;
      };

      sel.innerHTML = '';
      const hasActive = allOptionLineNames.includes(AppState.activeRouteLine);
      if (!hasActive) {
        const ph = document.createElement('option');
        ph.value = '';
        ph.textContent = savedLines.length > 0
          ? ('★ お気に入り路線（' + savedLines.length + '路線）')
          : (gpsOnly.length > 0 ? ('📍 現在地付近・一時（' + gpsOnly.length + '路線）') : '路線を選択...');
        sel.appendChild(ph);
      }

      const appendSavedOptions = (parent) => {
        for (const ln of savedLines) {
          const opt = document.createElement('option');
          opt.value = ln;
          const gps = gpsByLine.get(ln);
          const sub = gps ? ('（' + gps.stationName + (gps.distText ? '・' + gps.distText : '') + '）') : '';
          opt.textContent = '★ ' + formatLineLabel(ln) + sub;
          parent.appendChild(opt);
        }
      };

      const appendGpsOptions = (parent) => {
        for (const c of gpsOnly) {
          const opt = document.createElement('option');
          opt.value = c.lineName;
          const sub = c.stationName + (c.distText ? '・' + c.distText : '');
          opt.textContent = '📍 ' + formatLineLabel(c.lineName) + '（' + sub + '）';
          parent.appendChild(opt);
        }
      };

      if (savedLines.length > 0) {
        const g1 = document.createElement('optgroup');
        g1.label = '★ お気に入り路線';
        appendSavedOptions(g1);
        sel.appendChild(g1);
      }
      if (gpsOnly.length > 0) {
        const g2 = document.createElement('optgroup');
        g2.label = '📍 現在地付近（一時）';
        appendGpsOptions(g2);
        sel.appendChild(g2);
      }
      if (gpsAll.length > 0) {
        const gClear = document.createElement('optgroup');
        gClear.label = '現在地候補の操作';
        const clrOpt = document.createElement('option');
        clrOpt.value = '__clear_near__';
        clrOpt.textContent = '✕ 現在地付近（一時）をクリア';
        gClear.appendChild(clrOpt);
        sel.appendChild(gClear);
      }
      if (savedLines.length === 0 && gpsOnly.length === 0) {
        const gFb = document.createElement('optgroup');
        gFb.label = '主要路線（路線図を開いてお気に入り登録可）';
        for (const ln of fallbackLines) {
          const opt = document.createElement('option');
          opt.value = ln;
          opt.textContent = formatLineLabel(ln);
          gFb.appendChild(opt);
        }
        sel.appendChild(gFb);
      }

      sel.value = hasActive ? AppState.activeRouteLine : '';
    }

    function applyNearLineCandidate(cand) {
      if (!cand || !cand.lineName) return;
      const keepCollapsed = Boolean(AppState.routeMapCollapsed);
      AppState.activeRouteLine = cand.lineName;
      const area = classifyRouteArea(cand.lineName);
      if (area !== 'CAPITAL') AppState.openRouteAreas.add(area);
      const safeId = cand.stationId
        ? ((window.CSS && typeof window.CSS.escape === 'function') ? window.CSS.escape(cand.stationId) : cand.stationId)
        : '';
      const focusSel = safeId ? '.st-stop[data-station-id="' + safeId + '"]' : '.st-stop.selected-from';
      renderRouteMap(!keepCollapsed, keepCollapsed ? undefined : focusSel);
      if (AppState.currentTab === 'reachable' && AppState.lastReachableStations && AppState.lastReachableStations.length > 0) {
        if (AppState.selectedLineFilter !== 'ALL') AppState.selectedLineFilter = 'ALL';
        renderReachableResults();
      }
      renderNearCandidatesBar();
      renderSavedNearLinesBar();
      syncNearLineHeaderSelect();
    }

    async function switchToNearestRouteLine() {
      const btn = document.getElementById('btn-routemap-near-line');
      if (btn && btn.disabled) return;
      if (!navigator.geolocation) {
        alert('このブラウザでは位置情報が利用できません');
        return;
      }
      const defaultLabel = '📍 現在地付近';
      if (btn) {
        btn.disabled = true;
        btn.textContent = '測位中...';
      }
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          const data = await apiGet('/api/nearest?lat=' + encodeURIComponent(pos.coords.latitude) + '&lng=' + encodeURIComponent(pos.coords.longitude) + '&limit=5');
          const stations = Array.isArray(data.stations) ? data.stations : [];
          await ensureStationsLoaded();
          const nearCandidates = [];
          const seenNearLines = new Set();
          for (const s of stations) {
            const rawName = cleanDisplayStation(s.station_name || s.name || '');
            const norm = normalizeStationKey(rawName);
            const sid = s.station_id || s.trp_station_id;
            const entry = (sid && StationRegistry.byId.get(String(sid))) || StationRegistry.byNormName.get(norm);
            const lines = entry ? getStationLines({ station_id: entry.id }) : getStationLines(norm);
            const distText = typeof s.distance_km === 'number'
              ? (s.distance_km < 1 ? Math.round(s.distance_km * 1000) + 'm' : s.distance_km.toFixed(1) + 'km')
              : (typeof s.distance_m === 'number'
                ? (s.distance_m < 1000 ? Math.round(s.distance_m) + 'm' : (s.distance_m / 1000).toFixed(1) + 'km')
                : '');
            const orderedLines = lines.slice().sort((a, b) => {
              const ia = CAPITAL_LINE_ORDER.indexOf(a);
              const ib = CAPITAL_LINE_ORDER.indexOf(b);
              return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
            });
            for (const ln of orderedLines) {
              if (seenNearLines.has(ln)) continue;
              seenNearLines.add(ln);
              nearCandidates.push({
                lineName: ln,
                stationId: entry ? String(entry.id) : '',
                stationName: entry ? entry.name : rawName,
                distText
              });
            }
          }

          if (nearCandidates.length > 0) {
            AppState.nearLineCandidates = nearCandidates;
            renderNearCandidatesBar();
            applyNearLineCandidate(nearCandidates[0]);
          } else {
            alert('現在地付近に収録路線が見つかりませんでした');
          }
        } catch (e) {
          alert('現在地付近の路線取得に失敗しました: ' + (e.message || e));
        } finally {
          if (btn) {
            btn.disabled = false;
            btn.textContent = defaultLabel;
          }
        }
      }, (err) => {
        if (btn) {
          btn.disabled = false;
          btn.textContent = defaultLabel;
        }
        const code = err && typeof err.code === 'number' ? err.code : 0;
        if (code === 1) alert('位置情報の取得が許可されませんでした');
        else if (code === 3) alert('位置情報の取得がタイムアウトしました');
        else alert('現在地を取得できませんでした');
      }, { enableHighAccuracy: false, timeout: 8000 });
    }

    function syncPinnedFaresAcrossViews() {
      updateFareToolbarUI();
      renderReachableFareChips();
      renderSplitPinnedSummary();
    }

    function syncRouteMapZoneSelectPinnedMarks() {
      const sel = document.getElementById('sel-routemap-zone');
      if (!sel) return;
      const pinnedSet = new Set((AppState.pinnedFares || []).map((f) => Number(f)));
      for (const opt of Array.from(sel.options)) {
        const fn = Number(opt.value);
        if (!Number.isFinite(fn) || fn <= 0) continue;
        const base = opt.getAttribute('data-base-label');
        if (!base) continue;
        const isZeroLine = opt.getAttribute('data-zero-line') === '1';
        const isPin = pinnedSet.has(fn);
        const prefix = isZeroLine ? (isPin ? '🎯⊘ ' : '⊘ ') : (isPin ? '🎯 ' : '');
        opt.textContent = prefix + base;
      }
    }

    function addPinnedFare(fareVal) {
      const n = Number(fareVal);
      if (!Number.isInteger(n) || n <= 0) return;
      if (AppState.pinnedFares.includes(n)) return;
      AppState.pinnedFares = Array.from(new Set(AppState.pinnedFares.concat([n]))).sort((a, b) => a - b);
      if (typeof setPinMsg === 'function') setPinMsg(n + '円を狙い目に固定しました', true);
      if (typeof savePinnedFares === 'function') savePinnedFares();
      if (typeof syncPinnedFaresAcrossViews === 'function') {
        syncPinnedFaresAcrossViews();
      } else {
        if (typeof updateFareToolbarUI === 'function') updateFareToolbarUI();
        if (typeof renderReachableFareChips === 'function') renderReachableFareChips();
      }
      syncRouteMapZoneSelectPinnedMarks();
      if (AppState.lastPinSuggestUnknowns && AppState.lastPinSuggestUnknowns.length > 0 && typeof renderPinSuggestions === 'function') {
        renderPinSuggestions(AppState.lastPinSuggestUnknowns);
      }
    }

    function removePinnedFare(fareVal) {
      const n = Number(fareVal);
      if (!Number.isInteger(n) || n <= 0) return;
      if (!AppState.pinnedFares.includes(n)) return;
      AppState.pinnedFares = AppState.pinnedFares.filter((f) => f !== n);
      if (typeof setPinMsg === 'function') setPinMsg(n + '円を狙い目から解除しました', true);
      if (typeof savePinnedFares === 'function') savePinnedFares();
      if (typeof syncPinnedFaresAcrossViews === 'function') {
        syncPinnedFaresAcrossViews();
      } else {
        if (typeof updateFareToolbarUI === 'function') updateFareToolbarUI();
        if (typeof renderReachableFareChips === 'function') renderReachableFareChips();
      }
      syncRouteMapZoneSelectPinnedMarks();
      if (AppState.lastPinSuggestUnknowns && AppState.lastPinSuggestUnknowns.length > 0 && typeof renderPinSuggestions === 'function') {
        renderPinSuggestions(AppState.lastPinSuggestUnknowns);
      }
    }

    function togglePinnedFareFromList(fareVal) {
      const n = Number(fareVal);
      if (!Number.isInteger(n) || n <= 0) return;
      const exists = AppState.pinnedFares.includes(n);
      if (exists) {
        AppState.pinnedFares = AppState.pinnedFares.filter((f) => f !== n);
        setPinMsg(n + '円を狙い目から解除しました', true);
      } else {
        AppState.pinnedFares = Array.from(new Set(AppState.pinnedFares.concat([n]))).sort((a, b) => a - b);
        setPinMsg(n + '円を狙い目に固定しました', true);
      }
      savePinnedFares();
      syncPinnedFaresAcrossViews();
      if (AppState.lastPinSuggestUnknowns.length > 0) {
        renderPinSuggestions(AppState.lastPinSuggestUnknowns);
      }
    }

    function makeReachableFareChip(fareVal, count, isPinned, laneRole) {
      const isEmpty = count <= 0;
      const isPinnedLane = laneRole === 'pinned';
      const chip = document.createElement('span');
      let cls = 'chip';
      if (isPinnedLane && isPinned) cls += ' chip-pinned chip-pinned-removable chip-pinned-tile';
      else if (isPinned) cls += ' chip-catalog-pinned';
      if (isEmpty) cls += ' chip-empty';
      if (isPinnedLane && isPinned && isEmpty) cls += ' chip-empty-pin';
      if (!isEmpty && fareVal === AppState.selectedReachableFare) cls += ' active';
      chip.className = cls;
      chip.dataset.fare = String(fareVal);

      const bindTapIfNotDragged = (el, handler, stopProp) => {
        let startX = 0, startY = 0, moved = false;
        el.addEventListener('pointerdown', (ev) => {
          if (stopProp) ev.stopPropagation();
          startX = ev.clientX;
          startY = ev.clientY;
          moved = false;
        }, { passive: true });
        el.addEventListener('pointermove', (ev) => {
          if (Math.abs(ev.clientX - startX) > 8 || Math.abs(ev.clientY - startY) > 8) moved = true;
        }, { passive: true });
        el.addEventListener('click', (ev) => {
          if (stopProp) ev.stopPropagation();
          if (moved) { moved = false; return; }
          handler(ev);
        });
      };

      // コックピット内「狙い目」レーン：左2段タイル（本体タップ＝検索、0駅非発火）＋右端縦中央×＝解除
      if (isPinnedLane && isPinned) {
        const mainSpan = document.createElement('span');
        mainSpan.className = 'fare-pinned-tile-main';
        if (isEmpty) {
          chip.setAttribute('aria-disabled', 'true');
          chip.title = fareVal + '円は現在の出発駅から0駅（検索なし）。右の×で解除できます';
          mainSpan.innerHTML =
            '<span class="fare-pinned-tile-yen">🎯' + fareVal + '円</span>' +
            '<span class="fare-pinned-tile-cnt">0駅</span>';
        } else {
          chip.title = fareVal + '円（' + count + '駅）を検索／右の×で狙い目解除';
          mainSpan.innerHTML =
            '<span class="fare-pinned-tile-yen">🎯' + fareVal + '円</span>' +
            '<span class="fare-pinned-tile-cnt">' + count + '駅</span>';
          bindTapIfNotDragged(chip, () => {
            AppState.cockpitDraftFare = null;
            selectAndSearchReachableFare(fareVal);
          }, false);
        }
        chip.appendChild(mainSpan);
        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'chip-pin-remove';
        rmBtn.setAttribute('aria-label', fareVal + '円を狙い目から解除');
        rmBtn.title = fareVal + '円を狙い目から解除';
        rmBtn.textContent = '×';
        bindTapIfNotDragged(rmBtn, () => {
          removePinnedFare(fareVal);
        }, true);
        chip.appendChild(rmBtn);
        return chip;
      }

      // 下部「JR運賃一覧」パネル：2段タイルボタン（狙い目も並び順維持・🎯マーク識別・タップで検索＆自動クローズ）
      const prefix = isPinned ? '🎯' : '';
      const yenHtml = '<span class="fare-tile-yen">' + prefix + fareVal + '円</span>';
      if (isEmpty) {
        chip.setAttribute('aria-disabled', 'true');
        chip.title = fareVal + '円はこの発駅から収録路線内に該当駅なし（0駅）。上のプルダウンから狙い目固定は可能です';
        chip.innerHTML = yenHtml + '<span class="fare-tile-cnt">0駅</span>';
      } else {
        chip.title = fareVal + '円（' + count + '駅）を検索' + (isPinned ? '（狙い目固定中）' : '');
        chip.innerHTML = yenHtml + '<span class="fare-tile-cnt">' + count + '駅</span>';
        bindTapIfNotDragged(chip, () => {
          AppState.cockpitDraftFare = null;
          selectAndSearchReachableFare(fareVal);
        }, false);
      }
      return chip;
    }

    function updatePinSelectedButton() {
      const btn = document.getElementById('r-pin-selected-btn');
      if (!btn) return;
      const targetFare = Number(AppState.cockpitDraftFare || AppState.selectedReachableFare);
      const pinnedSet = new Set((AppState.pinnedFares || []).map((f) => Number(f)));
      btn.classList.remove('is-pinned');
      if (!Number.isInteger(targetFare) || targetFare <= 0) {
        btn.disabled = true;
        btn.textContent = '🎯 固定';
        btn.title = 'プルダウンや運賃一覧で金額を選ぶと狙い目に固定できます';
      } else if (pinnedSet.has(targetFare)) {
        btn.disabled = true;
        btn.classList.add('is-pinned');
        btn.textContent = '✓ ' + targetFare + '円 固定済';
        btn.title = targetFare + '円はすでに狙い目に固定されています（下の×で解除できます）';
      } else {
        btn.disabled = false;
        btn.textContent = '🎯 ' + targetFare + '円を固定';
        btn.title = targetFare + '円を狙い目に固定します';
      }
      if (typeof syncRouteMapZoneSelectPinnedMarks === 'function') {
        syncRouteMapZoneSelectPinnedMarks();
      }
    }

    function isFareCatalogOpen() {
      if (typeof AppState.fareCatalogOpen === 'boolean') return AppState.fareCatalogOpen;
      try {
        const saved = localStorage.getItem('trp_fare_catalog_open_v1');
        if (saved === '1' || saved === '0') {
          AppState.fareCatalogOpen = saved === '1';
          return AppState.fareCatalogOpen;
        }
      } catch (_) {}
      AppState.fareCatalogOpen = !(Array.isArray(AppState.pinnedFares) && AppState.pinnedFares.length > 0);
      return AppState.fareCatalogOpen;
    }

    function setFareCatalogOpen(open) {
      AppState.fareCatalogOpen = Boolean(open);
      try {
        localStorage.setItem('trp_fare_catalog_open_v1', AppState.fareCatalogOpen ? '1' : '0');
      } catch (_) {}
      renderReachableFareChips();
    }

    function renderReachableFareChips() {
      const hint = document.getElementById('r-fares-hint');
      const container = document.getElementById('r-fare-chips');
      if (!hint || !container) return;

      ensureReachableToolbarMounted();

      if (!AppState.loadedReachableStationId || AppState.loadedReachableFares.length === 0) {
        hint.classList.remove('hidden');
        updateSelectedFareBanner();
        return;
      }

      if (AppState.cockpitDraftOriginId !== AppState.loadedReachableStationId) {
        AppState.cockpitDraftOriginId = AppState.loadedReachableStationId;
        AppState.cockpitDraftFare = null;
      }

      if (!FareCatalog.loaded && !FareCatalog.loadPromise && !FareCatalog.loadError && typeof ensureFareCatalogLoaded === 'function') {
        ensureFareCatalogLoaded().then(() => {
          if (FareCatalog.loaded) renderReachableFareChips();
        });
      }

      const countMap = new Map();
      for (const row of AppState.loadedReachableFares) {
        countMap.set(Number(row.ic_fare), Number(row.station_count) || 0);
      }

      const pinnedSet = new Set((AppState.pinnedFares || []).map((f) => Number(f)));
      const pinnedFares = Array.from(pinnedSet).sort((a, b) => a - b);

      const catalogSet = new Set();
      if (FareCatalog.loaded && Array.isArray(FareCatalog.allFares) && FareCatalog.allFares.length > 0) {
        const cap = FareCatalog.tokyoMaxFare > 0 ? Math.min(FareCatalog.tokyoMaxFare, SHORT_DISTANCE_MAX_FARE) : SHORT_DISTANCE_MAX_FARE;
        for (const f of FareCatalog.allFares) {
          if (Number(f) <= cap) catalogSet.add(Number(f));
        }
      }
      for (const row of AppState.loadedReachableFares) {
        if (isShortDistanceFare(row.ic_fare)) catalogSet.add(Number(row.ic_fare));
      }

      const fullCatalogFares = Array.from(new Set([...catalogSet, ...pinnedSet])).sort((a, b) => a - b);
      const reachableShortFares = AppState.loadedReachableFares
        .map((r) => Number(r.ic_fare))
        .filter((f) => isShortDistanceFare(f))
        .sort((a, b) => a - b);

      // 狙い目運賃も含め、JRの設定運賃を抜け漏れなく階段順で並べる（0駅を隠すON時のみ到達駅ありへ絞る）
      const catalogFares = AppState.showZeroFares
        ? fullCatalogFares
        : reachableShortFares;

      const stationDisplay = AppState.loadedReachableStationDisplay || '選択駅';
      const catalogOpen = isFareCatalogOpen();

      container.innerHTML = '';
      hint.classList.add('hidden');

      // 1. コックピット枠（上段: 発駅＋運賃指定プルダウン＋固定ボタン / 下段: 狙い目横スクロール1行）
      const cockpit = document.createElement('div');
      cockpit.className = 'fare-cockpit';

      const topRow = document.createElement('div');
      topRow.className = 'fare-cockpit-top';

      const originEl = document.createElement('span');
      originEl.className = 'fare-cockpit-origin';
      originEl.innerHTML = escapeHtml(stationDisplay) + '発<span class="fare-cockpit-origin-arrow" aria-hidden="true">→</span>';
      topRow.appendChild(originEl);

      const controls = document.createElement('div');
      controls.className = 'fare-cockpit-controls';

      const jumpSelect = document.createElement('select');
      jumpSelect.id = 'r-fare-jump-select';
      jumpSelect.className = 'fare-cockpit-select';
      jumpSelect.setAttribute('aria-label', '検索または固定するIC運賃を選択');

      const ph = document.createElement('option');
      ph.value = '';
      ph.textContent = 'IC運賃を選択...';
      jumpSelect.appendChild(ph);

      for (const f of fullCatalogFares) {
        const opt = document.createElement('option');
        opt.value = String(f);
        const cnt = countMap.get(f) || 0;
        const isPin = pinnedSet.has(f);
        if (cnt > 0) {
          opt.textContent = (isPin ? '🎯 ' : '') + 'IC ' + f + '円（' + cnt + '駅）';
        } else {
          opt.textContent = (isPin ? '🎯⊘ ' : '⊘ ') + 'IC ' + f + '円（0駅' + (isPin ? '' : '・固定可') + '）';
        }
        jumpSelect.appendChild(opt);
      }

      const activeSelectVal = AppState.cockpitDraftFare || AppState.selectedReachableFare;
      if (activeSelectVal != null && fullCatalogFares.includes(Number(activeSelectVal))) {
        jumpSelect.value = String(activeSelectVal);
      }

      jumpSelect.addEventListener('change', () => {
        const val = Number(jumpSelect.value);
        if (!Number.isFinite(val) || val <= 0) {
          AppState.cockpitDraftFare = null;
          updateSelectedFareBanner();
          return;
        }
        const cnt = countMap.get(val) || 0;
        if (cnt > 0) {
          AppState.cockpitDraftFare = null;
          selectAndSearchReachableFare(val);
        } else {
          AppState.cockpitDraftFare = val;
          updateSelectedFareBanner();
        }
      });
      controls.appendChild(jumpSelect);

      const pinSelBtn = document.createElement('button');
      pinSelBtn.type = 'button';
      pinSelBtn.id = 'r-pin-selected-btn';
      pinSelBtn.className = 'fare-pin-selected-btn';
      pinSelBtn.addEventListener('click', () => {
        const targetFare = Number(AppState.cockpitDraftFare || AppState.selectedReachableFare);
        if (!Number.isInteger(targetFare) || targetFare <= 0) return;
        AppState.cockpitDraftFare = null;
        addPinnedFare(targetFare);
      });
      controls.appendChild(pinSelBtn);

      topRow.appendChild(controls);
      cockpit.appendChild(topRow);

      // 0駅運賃をプルダウンで仮選択したときだけ出すガイド
      const draftNote = document.createElement('div');
      draftNote.id = 'r-cockpit-draft-note';
      draftNote.className = 'fare-cockpit-draft-note hidden';
      cockpit.appendChild(draftNote);

      // 狙い目1行レーン
      const pinnedRow = document.createElement('div');
      pinnedRow.className = 'fare-cockpit-pinned';

      const tagPinned = document.createElement('span');
      if (pinnedFares.length > 0) {
        tagPinned.className = 'fare-lane-tag is-stacked';
        tagPinned.innerHTML =
          '<span class="fare-lane-tag-main">🎯狙い目</span>' +
          '<span class="fare-lane-tag-sub">' + pinnedFares.length + '件</span>';
      } else {
        tagPinned.className = 'fare-lane-tag';
        tagPinned.textContent = '🎯 狙い目';
      }
      pinnedRow.appendChild(tagPinned);

      if (pinnedFares.length > 0) {
        const scrollPinned = document.createElement('div');
        scrollPinned.className = 'fare-lane-scroll';
        for (const f of pinnedFares) {
          scrollPinned.appendChild(makeReachableFareChip(f, countMap.get(f) || 0, true, 'pinned'));
        }
        pinnedRow.appendChild(scrollPinned);
      } else {
        const emptyMsg = document.createElement('span');
        emptyMsg.className = 'fare-pinned-empty';
        emptyMsg.textContent = '運賃を選んで上の「🎯 固定」を押すと、ここに並びます';
        pinnedRow.appendChild(emptyMsg);
      }
      cockpit.appendChild(pinnedRow);
      container.appendChild(cockpit);

      // 2. 折りたたみ式「JR運賃一覧」（デフォルトで0駅も通覧・候補駅0を隠すトグル付き）
      const accordion = document.createElement('div');
      accordion.className = 'fare-catalog-accordion';

      const accHead = document.createElement('div');
      accHead.className = 'fare-catalog-head';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'fare-catalog-toggle-btn';
      toggleBtn.setAttribute('aria-expanded', catalogOpen ? 'true' : 'false');
      toggleBtn.innerHTML =
        '<span class="fare-catalog-chevron" aria-hidden="true">' + (catalogOpen ? '▾' : '▸') + '</span>' +
        '<span class="fare-lane-tag catalog">JR運賃一覧</span>' +
        '<span class="fare-lane-meta">到達' + reachableShortFares.length + ' / 全' + fullCatalogFares.length + '段階</span>';
      toggleBtn.addEventListener('click', () => setFareCatalogOpen(!catalogOpen));
      accHead.appendChild(toggleBtn);

      const headRight = document.createElement('div');
      headRight.className = 'fare-catalog-head-right';

      const hideZeroLbl = document.createElement('label');
      hideZeroLbl.className = 'fare-zero-inline';
      hideZeroLbl.title = 'チェックすると、この発駅から到達駅がない（0駅）運賃を一覧から隠します';
      const hideZeroCb = document.createElement('input');
      hideZeroCb.type = 'checkbox';
      hideZeroCb.checked = !AppState.showZeroFares;
      hideZeroCb.addEventListener('change', () => {
        AppState.showZeroFares = !hideZeroCb.checked;
        if (!isFareCatalogOpen()) {
          AppState.fareCatalogOpen = true;
          try { localStorage.setItem('trp_fare_catalog_open_v1', '1'); } catch (_) {}
        }
        if (AppState.showZeroFares && !FareCatalog.loaded && typeof ensureFareCatalogLoaded === 'function') {
          ensureFareCatalogLoaded().then(() => renderReachableFareChips());
        } else {
          renderReachableFareChips();
        }
      });
      hideZeroLbl.appendChild(hideZeroCb);
      hideZeroLbl.appendChild(document.createTextNode('候補駅0を隠す'));
      headRight.appendChild(hideZeroLbl);

      const openPill = document.createElement('button');
      openPill.type = 'button';
      openPill.className = 'fare-catalog-open-pill';
      openPill.setAttribute('aria-expanded', catalogOpen ? 'true' : 'false');
      openPill.textContent = catalogOpen ? '閉じる ▴' : '開く ▾';
      openPill.addEventListener('click', () => setFareCatalogOpen(!catalogOpen));
      headRight.appendChild(openPill);

      accHead.appendChild(headRight);
      accordion.appendChild(accHead);

      const accBody = document.createElement('div');
      accBody.className = 'fare-catalog-body' + (catalogOpen ? '' : ' hidden');
      if (catalogFares.length > 0) {
        const gridCatalog = document.createElement('div');
        gridCatalog.className = 'fare-catalog-grid';
        for (const f of catalogFares) {
          gridCatalog.appendChild(makeReachableFareChip(f, countMap.get(f) || 0, pinnedSet.has(f), 'catalog'));
        }
        accBody.appendChild(gridCatalog);
      }
      accordion.appendChild(accBody);
      container.appendChild(accordion);

      updateSelectedFareBanner();
      renderPinnedQuickBar();
    }

    function renderPinnedQuickBar() {
      const bar = document.getElementById('r-pinned-quick-bar');
      if (!bar) return;
      bar.classList.add('hidden');
      bar.innerHTML = '';
    }

    function updateSelectedFareBanner() {
      const legacyBanner = document.getElementById('r-selected-fare-banner');
      if (legacyBanner) {
        legacyBanner.classList.add('hidden');
        legacyBanner.innerHTML = '';
      }

      const statusEl = document.getElementById('r-fare-status');
      const fare = AppState.selectedReachableFare;
      const hasValidFare = fare != null && Number.isFinite(Number(fare)) && Number(fare) > 0;
      if (statusEl) {
        if (!hasValidFare) {
          statusEl.classList.add('hidden');
          statusEl.textContent = '';
        } else {
          const fareNum = Number(fare);
          const foundRow = (AppState.loadedReachableFares || []).find((r) => Number(r.ic_fare) === fareNum);
          const countNum = foundRow
            ? Number(foundRow.station_count)
            : (AppState.lastReachableFare === fareNum && Array.isArray(AppState.lastReachableStations) ? AppState.lastReachableStations.length : null);
          statusEl.classList.remove('hidden');
          statusEl.textContent = (countNum != null ? ('到達 ' + countNum + '駅 · ') : '') + '路線図連動中';
        }
      }

      const jumpSelect = document.getElementById('r-fare-jump-select');
      if (jumpSelect) {
        const targetVal = AppState.cockpitDraftFare || (hasValidFare ? Number(fare) : null);
        const valStr = targetVal ? String(targetVal) : '';
        if (Array.from(jumpSelect.options).some((o) => o.value === valStr)) {
          jumpSelect.value = valStr;
        } else {
          jumpSelect.value = '';
        }
      }

      const draftNote = document.getElementById('r-cockpit-draft-note');
      if (draftNote) {
        const draftVal = Number(AppState.cockpitDraftFare);
        if (Number.isInteger(draftVal) && draftVal > 0) {
          draftNote.classList.remove('hidden');
          draftNote.innerHTML =
            '<span>' + draftVal + '円はこの駅から0駅のため検索せず、固定登録のみ行えます</span>' +
            '<button type="button" class="fare-cockpit-draft-clear" id="r-cockpit-draft-clear">戻す</button>';
          const clr = document.getElementById('r-cockpit-draft-clear');
          if (clr) {
            clr.addEventListener('click', () => {
              AppState.cockpitDraftFare = null;
              updateSelectedFareBanner();
            });
          }
        } else {
          draftNote.classList.add('hidden');
          draftNote.innerHTML = '';
        }
      }

      updatePinSelectedButton();
    }

    function selectAndSearchReachableFare(fareVal) {
      const num = Number(fareVal);
      if (!Number.isFinite(num) || num <= 0) return;
      AppState.selectedReachableFare = num;
      AppState.routeFareOverlayEnabled = true;
      AppState.routeFareOverlayFare = num;
      highlightReachableChip();
      renderRouteMap(true);
      runReachableSearch(num);
    }

    function highlightReachableChip() {
      AppState.cockpitDraftFare = null;
      document.querySelectorAll('#r-fare-chips .chip').forEach((el) => {
        if (el.classList.contains('chip-empty')) {
          el.classList.remove('active');
          return;
        }
        const isAct = Number(el.dataset.fare) === Number(AppState.selectedReachableFare);
        el.classList.toggle('active', isAct);
      });
      document.querySelectorAll('#r-fare-chips .fare-lane-scroll').forEach((scroller) => {
        const act = scroller.querySelector('.chip.active');
        if (!act || scroller.scrollWidth <= scroller.clientWidth + 4) return;
        const sRect = scroller.getBoundingClientRect();
        const aRect = act.getBoundingClientRect();
        const targetLeft = scroller.scrollLeft + (aRect.left - sRect.left) - (scroller.clientWidth - aRect.width) / 2;
        scroller.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      });
      updateSelectedFareBanner();
      if (typeof renderPinnedQuickBar === 'function') renderPinnedQuickBar();
    }

    async function syncReachableFares(forceReload) {
      const rawInput = document.getElementById('r-from').value;
      const hint = document.getElementById('r-fares-hint');
      const container = document.getElementById('r-fare-chips');

      if (!rawInput.trim()) {
        AppState.loadedReachableStationId = '';
        AppState.loadedReachableFares = [];
        AppState.loadedReachableStationDisplay = '';
        container.innerHTML = '';
        hint.className = 'chips-hint';
        hint.textContent = '※出発駅を選ぶと、その駅から実際に行ける全IC運賃の一覧が表示されます';
        if (typeof renderPinnedQuickBar === 'function') renderPinnedQuickBar();
        return;
      }

      if (!forceReload && !isKnownStationInput(rawInput)) {
        return;
      }

      const seq = ++AppState.reachableSeq;
      const station = await resolveStation(rawInput);
      if (seq !== AppState.reachableSeq) return;

      if (!station) {
        AppState.loadedReachableStationId = '';
        AppState.loadedReachableFares = [];
        AppState.loadedReachableStationDisplay = '';
        container.innerHTML = '';
        hint.className = 'error-banner';
        hint.textContent = '「' + cleanDisplayStation(rawInput) + '」は現在の収録駅マスタに含まれていません。候補リストまたは下の路線図から選択してください。';
        return;
      }

      if (!forceReload && station.id === AppState.loadedReachableStationId) return;

      AppState.loadedReachableStationId = station.id;
      AppState.loadedReachableFares = [];
      AppState.selectedReachableFare = null;
      const lineLabel = formatLinesLabel({ station_id: station.id }, 2);
      const stationDisplay = lineLabel ? station.name + '（' + lineLabel + '）' : station.name;
      AppState.loadedReachableStationDisplay = stationDisplay;

      hint.className = 'chips-hint';
      hint.textContent = stationDisplay + '駅のIC運賃データを取得中...';
      container.innerHTML = '';

      try {
        const promises = [fetchStationFares(station.id)];
        if (AppState.showZeroFares && !FareCatalog.loaded) {
          promises.push(ensureFareCatalogLoaded());
        }
        const results = await Promise.all(promises);
        const faresList = results[0];
        if (seq !== AppState.reachableSeq) return;

        if (faresList.length === 0) {
          hint.className = 'error-banner';
          hint.textContent = stationDisplay + '駅の運賃データがまだ登録されていません。';
          return;
        }

        AppState.loadedReachableFares = faresList;
        const countMap = new Map(faresList.map((f) => [f.ic_fare, f.station_count]));
        const firstPinnedHit = AppState.pinnedFares.find((f) => (countMap.get(f) || 0) > 0);
        const initialFare = firstPinnedHit != null ? firstPinnedHit : faresList[0].ic_fare;
        AppState.selectedReachableFare = initialFare;
        AppState.routeFareOverlayEnabled = true;
        AppState.routeFareOverlayFare = initialFare;

        renderReachableFareChips();
        renderRouteMap(true);
        await runReachableSearch(initialFare);
      } catch (err) {
        if (seq !== AppState.reachableSeq) return;
        AppState.loadedReachableStationId = '';
        AppState.loadedReachableFares = [];
        hint.className = 'error-banner';
        hint.textContent = '運賃データの取得に失敗しました（' + station.name + '）: ' + err.message;
      }
    }

    async function syncSplitFares(forceReload) {
      const rawInput = document.getElementById('s-from').value;
      const hint = document.getElementById('s-target-hint');
      const container = document.getElementById('s-target-chips');

      if (!rawInput.trim()) {
        AppState.loadedSplitStationId = '';
        container.innerHTML = '';
        hint.className = 'chips-hint';
        hint.textContent = '※出発駅を選ぶと、利用可能なIC運賃チップが表示されます（直接入力も可）';
        return;
      }

      if (!forceReload && !isKnownStationInput(rawInput)) {
        return;
      }

      const seq = ++AppState.splitFaresSeq;
      const station = await resolveStation(rawInput);
      if (seq !== AppState.splitFaresSeq) return;

      if (!station) {
        AppState.loadedSplitStationId = '';
        container.innerHTML = '';
        hint.className = 'error-banner';
        hint.textContent = '「' + cleanDisplayStation(rawInput) + '」は現在の収録駅マスタに含まれていません。候補リストまたは下の路線図から選択してください。';
        return;
      }

      if (!forceReload && station.id === AppState.loadedSplitStationId) return;

      AppState.loadedSplitStationId = station.id;
      hint.className = 'chips-hint';
      hint.textContent = station.name + '駅のIC運賃を取得中...';
      container.innerHTML = '';

      try {
        const faresList = await fetchStationFares(station.id);
        if (seq !== AppState.splitFaresSeq) return;

        if (faresList.length === 0) {
          hint.className = 'error-banner';
          hint.textContent = station.name + '駅の運賃データがまだ登録されていません。';
          return;
        }

        hint.className = 'chips-hint';
        hint.textContent = station.name + '発のIC運賃（近距離〜' + SHORT_DISTANCE_MAX_FARE + '円・複数タップで回収指定）';
        for (const f of faresList) {
          const fareVal = f.ic_fare;
          const chip = document.createElement('span');
          chip.className = 'chip chip-target' + (AppState.selectedTargetFares.has(fareVal) ? ' active' : '');
          chip.dataset.fare = String(fareVal);
          chip.textContent = fareVal + '円';
          chip.addEventListener('click', () => {
            if (AppState.selectedTargetFares.has(fareVal)) {
              AppState.selectedTargetFares.delete(fareVal);
              chip.classList.remove('active');
            } else {
              AppState.selectedTargetFares.add(fareVal);
              chip.classList.add('active');
            }
          });
          container.appendChild(chip);
        }
        renderSplitPinnedSummary();
      } catch (err) {
        if (seq !== AppState.splitFaresSeq) return;
        AppState.loadedSplitStationId = '';
        hint.className = 'error-banner';
        hint.textContent = '運賃データの取得に失敗しました（' + station.name + '）: ' + err.message;
      }
    }

    async function loadNearestStations(inputId, chipBoxId) {
      if (!navigator.geolocation) return alert('位置情報が利用できません');
      const chipBox = document.getElementById(chipBoxId);
      chipBox.classList.remove('hidden');
      chipBox.innerHTML = '<span class="chips-hint">現在地周辺のJR駅を検索中...</span>';

      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          await ensureStationsLoaded();
          const data = await apiGet('/api/nearest?lat=' + pos.coords.latitude + '&lng=' + pos.coords.longitude);
          if (!data.stations || data.stations.length === 0) {
            chipBox.innerHTML = '<span class="chips-hint">半径3km以内に収録済みのJR駅が見つかりませんでした</span>';
            return;
          }
          chipBox.innerHTML = '';
          const selectStation = async (stObj) => {
            const stName = cleanDisplayStation(stObj.name);
            document.getElementById(inputId).value = stName;
            chipBox.querySelectorAll('.chip').forEach((el) => {
              el.classList.toggle('active', el.dataset.stationId === stObj.station_id);
            });
            const regEntry = StationRegistry.byId.get(stObj.station_id) || { id: stObj.station_id, name: stName };
            syncRouteMapToStation(regEntry, '.st-stop.selected-from');
            if (inputId === 'r-from') await syncReachableFares(true);
            else if (inputId === 's-from') await syncSplitFares(true);
          };

          data.stations.forEach((s, idx) => {
            const stName = cleanDisplayStation(s.name || '');
            const distText = formatDistanceKm(s);
            const lineText = formatLinesLabel({ station_id: s.station_id }, 2);
            const color = getPrimaryLineColor({ station_id: s.station_id });
            const chip = document.createElement('span');
            chip.className = 'chip chip-near' + (idx === 0 ? ' active' : '');
            chip.dataset.stationId = s.station_id;
            chip.innerHTML = '<span class="line-dot" style="background:' + color + '"></span>' +
              escapeHtml(stName) +
              (lineText ? ' <small>[' + escapeHtml(lineText) + ']</small>' : '') +
              (distText ? ' <small>(' + escapeHtml(distText) + ')</small>' : '');
            chip.addEventListener('click', () => selectStation(s));
            chipBox.appendChild(chip);
          });

          await selectStation(data.stations[0]);
        } catch (err) {
          chipBox.innerHTML = '<div class="error-banner">周辺駅の取得に失敗しました: ' + escapeHtml(err.message) + '</div>';
        }
      }, () => {
        chipBox.innerHTML = '<span class="chips-hint">位置情報の取得が許可されませんでした</span>';
      });
    }

    function formatCategoryLabel(cat) {
      const map = {
        KANSEN: '幹線',
        CHIHOU: '地方交通線',
        OVERRIDE: '実運賃・継続特定区間',
        SPECIFIC: '特定区間',
        YAMANOTE: '幹線（旧山手線内）',
        DENSHA: '幹線（旧電車特定区間）'
      };
      return map[cat] || cat || 'IC運賃';
    }

    function verifyBadge(v, discrepancyReports) {
      const reports = Number(discrepancyReports || 0);
      if (reports > 0) {
        return '<span class="badge badge-danger">⚠ 差異報告あり(' + reports + '件・改札注意)</span>';
      }
      return Number(v) === 1
        ? '<span class="badge badge-ok">✓ 実運賃確認済</span>'
        : '<span class="badge badge-warn">理論値（未検定）</span>';
    }

    const SUICA_AREA_LABELS = {
      CAPITAL: '首都圏',
      SENDAI: '仙台',
      NIIGATA: '新潟',
      MORIOKA: '盛岡',
      AKITA: '秋田',
      AOMORI: '青森'
    };

    const SUICA_REASON_LABELS = {
      SRC_NON_SUICA: '発駅非対応',
      DST_NON_SUICA: '着駅非対応',
      PATH_NON_SUICA: '非対応区間あり',
      CROSSES_AREA: 'エリア跨ぎ',
      EXCEEDS_200KM: '200km超'
    };

    function formatSuicaAreas(areas) {
      if (!Array.isArray(areas) || areas.length === 0) return '';
      return areas.map((a) => SUICA_AREA_LABELS[a] || a).join('・');
    }

    function formatSuicaReasons(suica) {
      if (!suica) return '';
      const reasons = Array.isArray(suica.reasons) ? suica.reasons : [];
      if (reasons.length > 0) {
        return reasons.map((r) => SUICA_REASON_LABELS[r] || r).join('・');
      }
      if (suica.exceeds_200km) return '200km超';
      if (suica.crosses_area) return 'エリア跨ぎ';
      if (suica.has_non_suica) return '非対応区間あり';
      return 'IC対象外';
    }

    function suicaBadge(suica) {
      if (!suica) return '';
      if (suica.ok) {
        const areaLabel = formatSuicaAreas(suica.suica_areas);
        return '<span class="badge badge-suica-ok">Suica可' + (areaLabel ? '・' + escapeHtml(areaLabel) : '') + '</span>';
      }
      return '<span class="badge badge-suica-ng">✕ Suica不可（' + escapeHtml(formatSuicaReasons(suica)) + '）</span>';
    }

    function renderVerifyTriggerButton(fromId, toId, isVerified, discrepancyReports, customLabel) {
      const reports = Number(discrepancyReports || 0);
      const cls = reports > 0 ? ' danger' : (Number(isVerified) === 1 ? '' : ' warn');
      const label = customLabel || (reports > 0 ? '差異を確認・検定' : (Number(isVerified) === 1 ? '検定詳細' : '今すぐ検定'));
      return '<button type="button" class="verify-inline-btn' + cls + ' js-open-verify" data-from-id="' +
        escapeHtml(fromId) + '" data-to-id="' + escapeHtml(toId) + '">' + escapeHtml(label) + '</button>';
    }

    function renderStampCard(filledCount) {
      const count = Math.min(10, Math.max(1, filledCount));
      let dots = '';
      for (let i = 1; i <= 10; i++) {
        const cls = i <= count ? 'stamp-dot filled' : (i === 10 ? 'stamp-dot goal' : 'stamp-dot');
        dots += '<span class="' + cls + '"></span>';
      }
      return '<div class="stamp-bar">リピート進捗イメージ: ' + dots + ' <span>(+' + count + '/10回)</span></div>';
    }

    let cachedLineAdjKey = '';
    let cachedLineAdj = null;
    let cachedLineOrderMaps = null;

    function ensureLineGraphCaches() {
      const lines = StationRegistry.lines || [];
      const key = String(lines.length) + ':' + (lines[0] ? lines[0].line_name : '');
      if (cachedLineAdj && cachedLineAdjKey === key) return;

      const stationToLines = new Map();
      const orderMaps = new Map();
      for (const line of lines) {
        const ln = String(line.line_name || '');
        const idxMap = new Map();
        const sts = Array.isArray(line.stations) ? line.stations : [];
        sts.forEach((st, idx) => {
          if (!st || !st.station_id) return;
          const sid = String(st.station_id);
          if (!idxMap.has(sid)) idxMap.set(sid, idx);
          let arr = stationToLines.get(sid);
          if (!arr) { arr = []; stationToLines.set(sid, arr); }
          if (!arr.includes(ln)) arr.push(ln);
        });
        orderMaps.set(ln, idxMap);
      }

      const adj = new Map();
      stationToLines.forEach((lns) => {
        if (lns.length < 2) return;
        for (let i = 0; i < lns.length; i++) {
          let aSet = adj.get(lns[i]);
          if (!aSet) { aSet = new Set(); adj.set(lns[i], aSet); }
          for (let j = 0; j < lns.length; j++) {
            if (i !== j) aSet.add(lns[j]);
          }
        }
      });

      cachedLineAdjKey = key;
      cachedLineAdj = adj;
      cachedLineOrderMaps = orderMaps;
    }

    function computeLineTransferHops(originStationId) {
      const hops = new Map();
      if (!originStationId) return hops;
      const originLines = new Set(getStationLines({ station_id: originStationId }));
      if (originLines.size === 0) return hops;

      ensureLineGraphCaches();
      const adj = cachedLineAdj || new Map();

      const queue = [];
      originLines.forEach((ln) => {
        hops.set(ln, 0);
        queue.push(ln);
      });

      let head = 0;
      while (head < queue.length) {
        const cur = queue[head++];
        const curHop = hops.get(cur) ?? 0;
        const neighbors = adj.get(cur);
        if (!neighbors) continue;
        neighbors.forEach((nxt) => {
          if (!hops.has(nxt)) {
            hops.set(nxt, curHop + 1);
            queue.push(nxt);
          }
        });
      }
      return hops;
    }

    function getLineStationOrderMap(lineName) {
      ensureLineGraphCaches();
      return (cachedLineOrderMaps && cachedLineOrderMaps.get(lineName)) || null;
    }

    function formatHopBadge(hop) {
      if (hop === 0) return '<span class="xfer-hop-badge hop-0">同路線・直通目安</span>';
      if (hop === 1) return '<span class="xfer-hop-badge hop-1">乗換1回目安</span>';
      if (hop < 99) return '<span class="xfer-hop-badge">乗換' + hop + '回目安</span>';
      return '<span class="xfer-hop-badge">乗換回数未算出</span>';
    }

    function renderReachableResults() {
      const box = document.getElementById('results');
      box.classList.remove('hidden');

      if (!AppState.lastReachableStations || AppState.lastReachableStations.length === 0) {
        box.innerHTML = '<h3>' + escapeHtml(AppState.lastReachableHeader) + '</h3><p>該当する駅が見つかりませんでした。</p>';
        return;
      }

      const fromId = AppState.lastReachableFromId || '';
      const fromNameShort = cleanDisplayStation(AppState.lastReachableFromName || '');
      const hopMap = computeLineTransferHops(fromId);

      const suicaOkTotal = AppState.lastReachableStations.filter((s) => !s.suica || s.suica.ok).length;
      const nonSuicaTotal = AppState.lastReachableStations.length - suicaOkTotal;
      const baseStations = AppState.reachableSuicaOnly
        ? AppState.lastReachableStations.filter((s) => !s.suica || s.suica.ok)
        : AppState.lastReachableStations;

      const lineCounts = new Map();
      const shortLineMinHop = new Map();
      const shortLineCapital = new Map();
      let unverifiedTotal = 0;
      let flaggedTotal = 0;
      for (const s of baseStations) {
        if (Number(s.is_verified) !== 1) unverifiedTotal++;
        if (Number(s.discrepancy_reports || 0) > 0) flaggedTotal++;
        const seenShort = new Set();
        for (const ln of getStationLines({ station_id: s.station_id })) {
          const shortLn = shortLineName(ln);
          if (!seenShort.has(shortLn)) {
            seenShort.add(shortLn);
            lineCounts.set(shortLn, (lineCounts.get(shortLn) || 0) + 1);
          }
          const hop = hopMap.has(ln) ? hopMap.get(ln) : 99;
          if (!shortLineMinHop.has(shortLn) || hop < shortLineMinHop.get(shortLn)) {
            shortLineMinHop.set(shortLn, hop);
          }
          if (CAPITAL_LINE_ORDER.includes(ln)) {
            shortLineCapital.set(shortLn, true);
          }
        }
      }
      if (AppState.selectedLineFilter !== 'ALL' && !lineCounts.has(AppState.selectedLineFilter)) {
        AppState.selectedLineFilter = 'ALL';
      }

      const filtered = AppState.selectedLineFilter === 'ALL'
        ? baseStations
        : baseStations.filter((s) =>
            getStationLines({ station_id: s.station_id }).map(shortLineName).includes(AppState.selectedLineFilter)
          );

      let noticeHtml = '';
      if (flaggedTotal > 0) {
        noticeHtml = '<div class="caution-banner danger">⚠ 差異報告がある区間が含まれます（' + flaggedTotal + '駅）。改札通過前に各駅の「差異を確認・検定」から実運賃をご確認ください。</div>';
      } else if (unverifiedTotal > 0) {
        noticeHtml = '<div class="caution-banner">理論値（未検定）の区間が ' + unverifiedTotal + ' 駅あります。必要に応じて「今すぐ検定」から公式運賃を照合・記録できます。</div>';
      }
      if (nonSuicaTotal > 0 && !AppState.reachableSuicaOnly) {
        noticeHtml += '<div class="caution-banner danger">✕ Suica利用不可（非対応駅・区間／200km超など）の駅が ' + nonSuicaTotal + ' 駅含まれます。「Suica可のみ」で絞り込めます。</div>';
      }

      const suicaFilterHtml =
        '<div class="suica-seg-group" id="result-suica-chips" role="group" aria-label="Suica利用可否フィルタ">' +
        '<button type="button" class="suica-seg-btn' + (!AppState.reachableSuicaOnly ? ' active' : '') + '" data-suica-only="0" aria-pressed="' + String(!AppState.reachableSuicaOnly) + '">すべて (' + AppState.lastReachableStations.length + ')</button>' +
        '<button type="button" class="suica-seg-btn' + (AppState.reachableSuicaOnly ? ' active' : '') + '" data-suica-only="1" aria-pressed="' + String(Boolean(AppState.reachableSuicaOnly)) + '">Suica可のみ (' + suicaOkTotal + ')</button>' +
        '</div>';

      let filterHtml = '';
      if (lineCounts.size > 1) {
        const sortedLineChips = Array.from(lineCounts.entries()).sort((a, b) => {
          const hopA = shortLineMinHop.has(a[0]) ? shortLineMinHop.get(a[0]) : 99;
          const hopB = shortLineMinHop.has(b[0]) ? shortLineMinHop.get(b[0]) : 99;
          if (hopA !== hopB) return hopA - hopB;
          const capA = shortLineCapital.get(a[0]) ? 0 : 1;
          const capB = shortLineCapital.get(b[0]) ? 0 : 1;
          if (capA !== capB) return capA - capB;
          return b[1] - a[1] || a[0].localeCompare(b[0], 'ja');
        });
        const chips = [
          '<span class="chip chip-line' + (AppState.selectedLineFilter === 'ALL' ? ' active' : '') + '" data-line="ALL">全路線 (' + baseStations.length + ')</span>'
        ];
        for (const [ln, cnt] of sortedLineChips) {
          const dotColor = getLineColor(ln);
          chips.push(
            '<span class="chip chip-line' + (AppState.selectedLineFilter === ln ? ' active' : '') + '" data-line="' + escapeHtml(ln) + '">' +
            '<span class="line-dot" style="background:' + dotColor + '"></span>' + escapeHtml(ln) + ' (' + cnt + ')</span>'
          );
        }
        filterHtml = '<div class="chips" id="result-line-chips" style="margin-bottom:10px">' + chips.join('') + '</div>';
      }

      const renderStationItem = (s, groupLineName, groupLineColor, orderMap, fromOrd) => {
        const stName = cleanDisplayStation(s.station_name || '');
        const disc = Number(s.discrepancy_reports || 0) > 0;
        const ver = Number(s.is_verified) === 1;
        const suicaNg = Boolean(s.suica && s.suica.ok === false);
        const verCls = disc ? 'ng' : (ver ? 'ok' : 'warn');
        const verIcon = disc ? '⚠' : (ver ? '✓' : '△');
        const verLabel = disc ? '差異報告あり' : (ver ? '実運賃 確認済' : '理論値（未検定）');
        const kmText = s.suica && typeof s.suica.operating_km === 'number' ? s.suica.operating_km + 'km' : '';
        const suicaNgHtml = suicaNg
          ? '<span class="ekimei-suica-ng" title="' + escapeHtml(s.suica.reason || 'Suica利用不可') + '">Suica不可</span>'
          : '';
        const xferLines = getStationLines({ station_id: s.station_id }).filter((ln) => ln !== groupLineName);
        const dotsHtml = xferLines.slice(0, 4).map((ln) =>
          '<span class="ekimei-dot" style="background:' + getLineColor(ln) + '" title="乗換: ' + escapeHtml(ln) + '"></span>'
        ).join('');
        const verifyBtn = fromId
          ? renderVerifyTriggerButton(fromId, s.station_id, s.is_verified, s.discrepancy_reports)
          : '';
        const catText = formatCategoryLabel(s.fare_category);
        const verifiedDateNote = s.verified_at ? ' / 確認日: ' + String(s.verified_at).slice(0, 10) : '';

        const destOrd = orderMap && orderMap.has(String(s.station_id)) ? orderMap.get(String(s.station_id)) : null;
        let dir = 'transfer';
        if (fromOrd !== null && destOrd !== null && destOrd !== fromOrd) {
          dir = destOrd < fromOrd ? 'left' : 'right';
        }

        let originHtml = '';
        let dirNote = '';
        if (fromNameShort) {
          if (dir === 'left') {
            dirNote = ' / ' + fromNameShort + 'より左方面';
            originHtml = '<span class="ekimei-origin" title="' + escapeHtml(fromNameShort) + 'から左方面（起点側）">' +
              '<span class="ekimei-origin-name">' + escapeHtml(fromNameShort) + '</span>' +
            '</span>';
          } else if (dir === 'right') {
            dirNote = ' / ' + fromNameShort + 'より右方面';
            originHtml = '<span class="ekimei-origin" title="' + escapeHtml(fromNameShort) + 'から右方面（終点側）">' +
              '<span class="ekimei-origin-name">' + escapeHtml(fromNameShort) + '</span>' +
            '</span>';
          } else {
            dirNote = ' / ' + fromNameShort + 'から乗換';
            originHtml = '<span class="ekimei-origin is-xfer" title="' + escapeHtml(fromNameShort) + 'から乗換経由">' +
              '<span class="ekimei-origin-name">⇄ ' + escapeHtml(fromNameShort) + '</span>' +
            '</span>';
          }
        }

        const titleText = stName + '（' + groupLineName + dirNote + (kmText ? ' / ' + kmText : '') + ' / ' + verLabel + verifiedDateNote + '）';
        return '<div class="ekimei-board' + (disc ? ' is-discrepancy' : '') + (suicaNg ? ' is-suica-ng' : '') +
          '" style="--line-color:' + groupLineColor + ';" role="button" tabindex="0"' +
          ' data-station-id="' + escapeHtml(s.station_id) + '"' +
          ' data-station-name="' + escapeHtml(stName) + '"' +
          ' data-line-name="' + escapeHtml(groupLineName) + '"' +
          ' title="' + escapeHtml(titleText) + '">' +
          '<div class="ekimei-top">' +
            '<span class="ekimei-top-icons">' +
              (dotsHtml ? '<span class="ekimei-dots">' + dotsHtml + '</span>' : '') +
              suicaNgHtml +
              '<span class="ekimei-verify-icon ' + verCls + '" title="' + escapeHtml(verLabel) + '" aria-label="' + escapeHtml(verLabel) + '">' + verIcon + '</span>' +
            '</span>' +
          '</div>' +
          '<div class="ekimei-name">' + escapeHtml(stName) + '</div>' +
          '<div class="ekimei-stripe-wrap">' +
            '<div class="ekimei-stripe dir-' + dir + '">' +
              '<span class="ekimei-stripe-mark" aria-hidden="true"></span>' +
            '</div>' +
          '</div>' +
          '<div class="ekimei-foot dir-' + dir + '">' +
            originHtml +
            '<span class="ekimei-meta-side">' +
              (kmText ? '<span class="ekimei-km">' + escapeHtml(kmText) + '</span>' : '') +
              (catText ? '<span class="ekimei-cat" title="' + escapeHtml(catText) + '">' + escapeHtml(catText) + '</span>' : '') +
              verifyBtn +
            '</span>' +
          '</div>' +
        '</div>';
      };

      const pickBestLine = (stLines) => {
        if (!stLines || stLines.length === 0) return 'その他路線';
        const pool = AppState.selectedLineFilter !== 'ALL'
          ? stLines.filter((ln) => shortLineName(ln) === AppState.selectedLineFilter)
          : stLines;
        const candidates = pool.length > 0 ? pool : stLines;
        return candidates.slice().sort((a, b) => {
          const hopA = hopMap.has(a) ? hopMap.get(a) : 99;
          const hopB = hopMap.has(b) ? hopMap.get(b) : 99;
          if (hopA !== hopB) return hopA - hopB;
          const idxA = CAPITAL_LINE_ORDER.indexOf(a);
          const idxB = CAPITAL_LINE_ORDER.indexOf(b);
          const rankA = idxA === -1 ? 999 : idxA;
          const rankB = idxB === -1 ? 999 : idxB;
          if (rankA !== rankB) return rankA - rankB;
          return a.localeCompare(b, 'ja');
        })[0];
      };

      let listHtml = '';
      if (filtered.length === 0) {
        listHtml = '<p class="meta">条件に一致する駅がありません（「すべて」に切り替えると非対応駅も含めて表示されます）。</p>';
      } else {
        const activeRouteLine = AppState.activeRouteLine || '';
        const shouldPinActiveLine = AppState.selectedLineFilter === 'ALL' && Boolean(activeRouteLine);
        const activeLineStations = shouldPinActiveLine
          ? filtered.filter((s) => getStationLines({ station_id: s.station_id }).includes(activeRouteLine))
          : [];
        const hasPinnedActive = activeLineStations.length > 0;
        const pinnedStationIds = new Set(hasPinnedActive ? activeLineStations.map((s) => String(s.station_id)) : []);
        const otherStationsCount = hasPinnedActive ? (filtered.length - activeLineStations.length) : 0;
        const activeOnlyMode = hasPinnedActive && otherStationsCount > 0 && Boolean(AppState.reachableActiveLineOnly);

        const groups = new Map();
        if (!activeOnlyMode) {
          for (const s of filtered) {
            if (pinnedStationIds.has(String(s.station_id))) continue;
            const stLines = getStationLines({ station_id: s.station_id });
            const primaryLine = pickBestLine(stLines);
            let bucket = groups.get(primaryLine);
            if (!bucket) { bucket = []; groups.set(primaryLine, bucket); }
            bucket.push(s);
          }
        }

        const sortedGroups = Array.from(groups.entries()).sort((a, b) => {
          const hopA = hopMap.has(a[0]) ? hopMap.get(a[0]) : 99;
          const hopB = hopMap.has(b[0]) ? hopMap.get(b[0]) : 99;
          if (hopA !== hopB) return hopA - hopB;
          const idxA = CAPITAL_LINE_ORDER.indexOf(a[0]);
          const idxB = CAPITAL_LINE_ORDER.indexOf(b[0]);
          const rankA = idxA === -1 ? 999 : idxA;
          const rankB = idxB === -1 ? 999 : idxB;
          if (rankA !== rankB) return rankA - rankB;
          return b[1].length - a[1].length || a[0].localeCompare(b[0], 'ja');
        });

        const orderedGroups = (hasPinnedActive ? [[activeRouteLine, activeLineStations, true]] : [])
          .concat(sortedGroups.map(([ln, sts]) => [ln, sts, false]));

        listHtml = '<div class="reachable-line-groups">' + orderedGroups.map(([lineName, stationsInGroup, isPinnedRouteMap]) => {
          const hop = hopMap.has(lineName) ? hopMap.get(lineName) : 99;
          const dotColor = getLineColor(lineName);
          const orderMap = getLineStationOrderMap(lineName);
          const fromOrd = orderMap && fromId && orderMap.has(String(fromId)) ? orderMap.get(String(fromId)) : null;
          const sortedStations = stationsInGroup.slice().sort((a, b) => {
            const ordA = orderMap && orderMap.has(String(a.station_id)) ? orderMap.get(String(a.station_id)) : 99999;
            const ordB = orderMap && orderMap.has(String(b.station_id)) ? orderMap.get(String(b.station_id)) : 99999;
            if (ordA !== ordB) return ordA - ordB;
            const kmA = a.suica && typeof a.suica.operating_km === 'number' ? a.suica.operating_km : 99999;
            const kmB = b.suica && typeof b.suica.operating_km === 'number' ? b.suica.operating_km : 99999;
            if (kmA !== kmB) return kmA - kmB;
            const regA = StationRegistry.byId.get(String(a.station_id));
            const regB = StationRegistry.byId.get(String(b.station_id));
            const keyA = (regA && regA.kana) || cleanDisplayStation(a.station_name || '');
            const keyB = (regB && regB.kana) || cleanDisplayStation(b.station_name || '');
            return keyA.localeCompare(keyB, 'ja');
          });
          const rmBadgeHtml = isPinnedRouteMap ? '<span class="reachable-rm-badge">🗺 路線図で表示中</span>' : '';
          const onlyToggleHtml = (isPinnedRouteMap && otherStationsCount > 0)
            ? '<button type="button" class="btn-active-line-only' + (activeOnlyMode ? ' active' : '') + '" id="btn-reachable-active-line-only">' +
                (activeOnlyMode ? ('全路線を表示（他' + otherStationsCount + '駅）') : 'この路線のみ表示') +
              '</button>'
            : '';
          return '<section class="reachable-line-group' + (isPinnedRouteMap ? ' is-active-routemap' : '') + '">' +
            '<div class="reachable-line-head">' +
              '<span>' + rmBadgeHtml + '<span class="line-dot" style="background:' + dotColor + ';margin-right:5px;"></span>' + escapeHtml(lineName) + '</span>' +
              '<span class="reachable-line-meta">' + formatHopBadge(hop) + '<span>' + sortedStations.length + '駅</span>' + onlyToggleHtml + '</span>' +
            '</div>' +
            '<div class="ekimei-grid">' +
              sortedStations.map((st) => renderStationItem(st, lineName, dotColor, orderMap, fromOrd)).join('') +
            '</div>' +
          '</section>';
        }).join('') + '</div>';
      }

      const rawHeaderEsc = escapeHtml(AppState.lastReachableHeader);
      const headerHtml = AppState.lastReachableFare != null
        ? rawHeaderEsc.replace(
            'IC ' + escapeHtml(String(AppState.lastReachableFare)) + '円',
            '<span class="result-fare-pill">IC ' + escapeHtml(String(AppState.lastReachableFare)) + '円</span>'
          )
        : rawHeaderEsc;

      box.innerHTML = '<div class="reachable-results-head">' +
          '<h3>' + headerHtml + '</h3>' +
          suicaFilterHtml +
        '</div>' +
        noticeHtml +
        filterHtml +
        listHtml;

      updateSelectedFareBanner();

      const onlyBtn = document.getElementById('btn-reachable-active-line-only');
      if (onlyBtn) {
        onlyBtn.addEventListener('click', () => {
          AppState.reachableActiveLineOnly = !AppState.reachableActiveLineOnly;
          renderReachableResults();
        });
      }

      document.querySelectorAll('#result-suica-chips [data-suica-only]').forEach((el) => {
        el.addEventListener('click', () => {
          AppState.reachableSuicaOnly = el.dataset.suicaOnly === '1';
          renderReachableResults();
        });
      });

      document.querySelectorAll('#result-line-chips .chip').forEach((el) => {
        el.addEventListener('click', () => {
          AppState.reachableActiveLineOnly = false;
          AppState.selectedLineFilter = el.dataset.line || 'ALL';
          renderReachableResults();
        });
      });

      const activateEkimeiBoard = (el) => {
        const stId = el.dataset.stationId || '';
        const stName = el.dataset.stationName || '';
        const ln = el.dataset.lineName || '';
        if (!stName) return;
        if (ln && StationRegistry.lines.some((l) => l.line_name === ln)) {
          AppState.activeRouteLine = ln;
        }
        AppState.routeMapPendingStation = {
          id: stId,
          name: stName,
          fare: AppState.lastReachableFare,
          lineName: AppState.activeRouteLine
        };
        if (AppState.routeMapCollapsed) {
          setRouteMapCollapsed(false, false);
        }
        renderRouteMap(false);
      };

      box.querySelectorAll('.ekimei-board').forEach((el) => {
        el.addEventListener('click', (ev) => {
          if (ev.target && ev.target.closest && ev.target.closest('.js-open-verify')) return;
          activateEkimeiBoard(el);
        });
        el.addEventListener('keydown', (ev) => {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          if (ev.target && ev.target.closest && ev.target.closest('.js-open-verify')) return;
          ev.preventDefault();
          activateEkimeiBoard(el);
        });
      });
    }

    async function runReachableSearch(fareVal) {
      const rawInput = document.getElementById('r-from').value;
      if (!rawInput.trim() || !fareVal) return;

      const seq = ++AppState.searchSeq;
      const box = document.getElementById('results');
      box.classList.remove('hidden');
      box.innerHTML = '<p class="meta">到達可能駅を検索中...</p>';

      try {
        const station = await resolveStation(rawInput);
        if (seq !== AppState.searchSeq) return;
        if (!station) {
          box.innerHTML = '<div class="error-banner">「' + escapeHtml(cleanDisplayStation(rawInput)) + '」は収録駅マスタに含まれていません。</div>';
          return;
        }

        const data = await apiGet('/api/reachable?from=' + encodeURIComponent(station.id) + '&fare=' + encodeURIComponent(fareVal));
        if (seq !== AppState.searchSeq) return;

        const list = Array.isArray(data.stations) ? data.stations : [];
        AppState.lastSearchMode = 'reachable';
        recordStationUsage(station.id, station.name);
        AppState.lastReachableFromId = station.id;
        AppState.lastReachableFromName = station.name;
        AppState.lastReachableFare = fareVal;
        AppState.lastReachableStations = list;
        AppState.selectedLineFilter = 'ALL';

        const fromLine = formatLinesLabel({ station_id: station.id }, 2);
        const fromLabel = fromLine ? station.name + '（' + fromLine + '）' : station.name;
        AppState.reachableActiveLineOnly = false;
        AppState.lastReachableHeader = fromLabel + '駅から IC ' + fareVal + '円 で到達できる駅（' + list.length + '駅）';
        renderReachableResults();
      } catch (err) {
        if (seq !== AppState.searchSeq) return;
        box.innerHTML = '<div class="error-banner">到達可能駅の検索中にエラーが発生しました: ' + escapeHtml(err.message) + '</div>';
      }
    }

    async function runSplitSearch() {
      const fromInput = document.getElementById('s-from').value;
      const toInput = document.getElementById('s-to').value;
      if (!fromInput.trim() || !toInput.trim()) {
        return alert('出発駅と到着駅を入力してください');
      }

      const seq = ++AppState.searchSeq;
      const box = document.getElementById('results');
      box.classList.remove('hidden');
      box.innerHTML = '<p class="meta">多段分割ルートを探索中...</p>';

      try {
        const fromSt = await resolveStation(fromInput);
        const toSt = await resolveStation(toInput);
        if (seq !== AppState.searchSeq) return;
        if (!fromSt || !toSt) {
          const missing = !fromSt ? fromInput : toInput;
          box.innerHTML = '<div class="error-banner">「' + escapeHtml(cleanDisplayStation(missing)) + '」は現在の収録駅マスタに含まれていません。候補リストまたは下の路線図から選択してください。</div>';
          return;
        }
        if (fromSt.id === toSt.id) {
          box.innerHTML = '<div class="error-banner">出発駅と到着駅に異なる駅を選択してください。</div>';
          return;
        }

        recordStationUsage(fromSt.id, fromSt.name, true);
        recordStationUsage(toSt.id, toSt.name, false);
        AppState.lastSearchMode = 'split';
        syncRouteMapToStation(fromSt, '.st-stop.selected-from');

        const combinedTargets = new Set(AppState.selectedTargetFares);
        const customInputEl = document.getElementById('s-target-custom');
        const customRaw = (customInputEl ? customInputEl.value : '').trim();
        if (customRaw) {
          const customParsed = parseFareEntries(customRaw);
          for (const n of customParsed.nums) {
            combinedTargets.add(n);
          }
          if (customInputEl && customParsed.invalid.length === 0) {
            customInputEl.value = customParsed.nums.join(', ');
          }
        }

        const qs = new URLSearchParams({
          from: fromSt.id,
          to: toSt.id,
          maxStops: String(AppState.maxStops),
          maxExtra: String(AppState.maxExtra),
          mode: 'recovery'
        });
        if (combinedTargets.size > 0) {
          qs.set('targetFares', Array.from(combinedTargets).join(','));
        }
        if (AppState.splitSuicaOnly) {
          qs.set('suicaOnly', '1');
        }

        const data = await apiGet('/api/split?' + qs.toString());
        if (seq !== AppState.searchSeq) return;

        if (!data.candidates || data.candidates.length === 0) {
          const extraHint = AppState.splitSuicaOnly
            ? '許容上乗せ額を広げるか、Suicaフィルタを「すべて表示」に切り替えると候補が増えます。'
            : '許容上乗せ額を広げると候補が増えます。';
          box.innerHTML = '<p>条件に一致する分割ルートが見つかりませんでした（' + extraHint + '）。</p>';
          return;
        }

        const directBadge = verifyBadge(data.directVerified, data.directDiscrepancyReports);
        const directSuicaHtml = suicaBadge(data.directSuica);
        const directKm = data.directSuica && typeof data.directSuica.operating_km === 'number'
          ? ' / 営業キロ ' + data.directSuica.operating_km + 'km'
          : '';
        const directBtn = renderVerifyTriggerButton(
          fromSt.id,
          toSt.id,
          data.directVerified,
          data.directDiscrepancyReports,
          '通し運賃を検定'
        );
        const revLabel = data.fareRevision ? ' / 改定版: ' + escapeHtml(data.fareRevision) : '';
        const suicaModeLabel = AppState.splitSuicaOnly ? ' / Suica可のみ' : '';
        const header = data.directFare
          ? '<p class="meta">通しIC運賃: <strong>' + data.directFare + '円</strong> ' + directSuicaHtml + directBadge + directBtn +
            '<br>（最大' + AppState.maxStops + '回途中下車 / 上乗せ許容 +' + AppState.maxExtra + '円まで' + suicaModeLabel + directKm + revLabel + '）</p>'
          : '';

        const groupedMap = new Map();
        for (const cand of data.candidates) {
          const fareSeq = (cand.legs || []).map((l) => l.fare).join('-');
          const key = [
            cand.stop_count,
            fareSeq,
            cand.total_split_fare,
            cand.target_hits,
            cand.all_suica_ok ? 1 : 0,
            cand.unverified_count || 0
          ].join('|');
          let g = groupedMap.get(key);
          if (!g) {
            g = { representative: cand, alternatives: [] };
            groupedMap.set(key, g);
          } else {
            g.alternatives.push(cand);
          }
        }
        const groupedList = Array.from(groupedMap.values());

        box.innerHTML = '<h3>途中下車・多段分割候補（' + groupedList.length + '案 / 元' + data.candidates.length + '件）</h3>' + header +
          groupedList.map((grp) => {
            const c = grp.representative;
            const badges = [];
            if (c.target_hits >= 2) {
              badges.push('<span class="badge badge-hit">🎯 指定運賃 ×' + c.target_hits + '回回収</span>');
            } else if (c.target_hits === 1) {
              badges.push('<span class="badge badge-hit">🎯 指定運賃一致</span>');
            }
            if (c.dominant_same_count >= 2 && c.dominant_same_fare) {
              badges.push('<span class="badge badge-combo">🔥 同一運賃 ' + c.dominant_same_fare + '円×' + c.dominant_same_count + '回</span>');
            }
            if (c.effective_net_diff < 0) {
              badges.push('<span class="badge badge-save">実質 ' + Math.abs(c.effective_net_diff) + '円お得</span>');
            }

            const unverifiedCount = typeof c.unverified_count === 'number'
              ? c.unverified_count
              : c.legs.filter((l) => Number(l.is_verified) !== 1).length;
            const hasDiscrepancy = Boolean(c.has_discrepancy || c.legs.some((l) => Number(l.discrepancy_reports || 0) > 0));

            if (c.all_suica_ok === true) {
              badges.push('<span class="badge badge-suica-ok">✓ 全区間Suica可</span>');
            } else if (c.all_suica_ok === false) {
              const ngParts = [];
              if (Number(c.non_suica_leg_count || 0) > 0) ngParts.push('非対応 ' + c.non_suica_leg_count + '区間');
              if (Number(c.suica_area_cross_leg_count || 0) > 0) ngParts.push('エリア跨ぎ ' + c.suica_area_cross_leg_count + '区間');
              if (c.legs.some((l) => l.suica && l.suica.exceeds_200km)) ngParts.push('200km超あり');
              badges.push('<span class="badge badge-suica-ng">✕ Suica不可区間あり' + (ngParts.length ? '（' + escapeHtml(ngParts.join('・')) + '）' : '') + '</span>');
            }

            if (hasDiscrepancy) {
              badges.push('<span class="badge badge-danger">⚠ 差異報告区間あり</span>');
            } else if (unverifiedCount === 0) {
              badges.push('<span class="badge badge-ok">✓ 全区間 実運賃確認済</span>');
            } else {
              badges.push('<span class="badge badge-warn">未検定区間あり (' + unverifiedCount + '/' + c.legs.length + ')</span>');
            }

            const timelineParts = [];
            c.legs.forEach((leg, idx) => {
              if (idx === 0) {
                timelineParts.push('<span class="st-node">' + escapeHtml(leg.from_station_name) + '</span>');
              }
              const hitMark = leg.is_target_hit ? ' 🎯' : '';
              const legFlagged = Number(leg.discrepancy_reports || 0) > 0;
              const legVerified = Number(leg.is_verified) === 1;
              const legSuicaNg = Boolean(leg.suica && !leg.suica.ok);
              const legMark = legFlagged ? ' ⚠' : (legVerified ? ' ✓' : ' ?');
              const legSuicaMark = legSuicaNg ? ' ✕IC不可' : '';
              const legStateCls = (legFlagged ? ' flagged' : (legVerified ? '' : ' unverified')) + (legSuicaNg ? ' non-suica' : '');
              const legTitle = legSuicaNg
                ? 'Suica不可（' + formatSuicaReasons(leg.suica) + '） / クリックして実運賃を検定'
                : 'クリックしてこの区間の実運賃を検定';
              timelineParts.push(
                '<button type="button" class="leg-arrow leg-arrow-btn' + (leg.is_target_hit ? ' hit' : '') + legStateCls +
                ' js-open-verify" data-from-id="' + escapeHtml(leg.from_station_id) + '" data-to-id="' + escapeHtml(leg.to_station_id) +
                '" title="' + escapeHtml(legTitle) + '">─ ' + leg.fare + '円' + hitMark + legMark + legSuicaMark + ' →</button>'
              );
              const isLast = idx === c.legs.length - 1;
              if (isLast) {
                timelineParts.push('<span class="st-node">' + escapeHtml(leg.to_station_name) + '</span>');
              } else {
                const viaLine = formatLinesLabel({ station_id: leg.to_station_id }, 1);
                const viaColor = getPrimaryLineColor({ station_id: leg.to_station_id });
                timelineParts.push('<span class="st-via"><span class="line-dot" style="background:' + viaColor + '; margin-right:3px;"></span>' + escapeHtml(leg.to_station_name) + (viaLine ? ' <small>(' + escapeHtml(viaLine) + ')</small>' : '') + '</span>');
              }
            });

            const diffStr = c.diff_from_direct === 0
              ? '通し同額'
              : (c.diff_from_direct > 0 ? '+' + c.diff_from_direct + '円' : c.diff_from_direct + '円');

            const earnedCount = c.target_hits > 0 ? c.target_hits : (c.dominant_same_count >= 2 ? c.dominant_same_count : 1);
            const reentryText = typeof c.total_reentry_minutes === 'number' && c.total_reentry_minutes > 0
              ? ' / 改札タッチ目安 約' + c.total_reentry_minutes + '分'
              : '';

            let routeNotice = '';
            if (c.all_suica_ok === false) {
              routeNotice += '<div class="caution-banner danger">✕ Suica利用不可の区間を含みます（きっぷ等の利用が必要です）。各運賃ボタンから理由を確認できます。</div>';
            }
            if (hasDiscrepancy) {
              routeNotice += '<div class="caution-banner danger">⚠ 差異報告が出ている区間を含みます。上の「⚠」付き運賃をタップして実運賃を確認してください。</div>';
            } else if (unverifiedCount > 0) {
              routeNotice += '<div class="caution-banner">未検定区間（?）を含むため改札額と差が出る可能性があります。各運賃をタップすると公式照合・検定できます。</div>';
            }

            return '<div class="result-item">' +
              '<div>' + badges.join('') + '</div>' +
              '<div class="timeline">' + timelineParts.join('') + '</div>' +
              routeNotice +
              '<div>分割合計: <strong>' + c.total_split_fare + '円</strong>（' + diffStr + ' / 途中下車' + c.stop_count + '回' + reentryText + '）</div>' +
              renderStampCard(earnedCount) +
              '<div class="meta">10回還元加味の実質負担目安: 約<strong>' + c.effective_net_fare + '円</strong>（還元相当 約' + c.repeat_bonus_equivalent + '円）</div>' +
              (grp.alternatives.length > 0
                ? '<details class="split-alt-details"><summary>他 ' + grp.alternatives.length + ' 駅の途中下車でも同額（代表案に集約）</summary><div class="split-alt-list">' +
                  grp.alternatives.map((alt) => {
                    const vias = (alt.legs || []).slice(0, -1).map((l) => l.to_station_name).join('・');
                    return '<span class="split-alt-chip">' + escapeHtml(vias || '別経路') + '</span>';
                  }).join('') +
                  '</div></details>'
                : '') +
              '</div>';
          }).join('');
      } catch (err) {
        if (seq !== AppState.searchSeq) return;
        box.innerHTML = '<div class="error-banner">分割ルートの探索中にエラーが発生しました: ' + escapeHtml(err.message) + '</div>';
      }
    }

    function bindSegmentGroup(groupId, onChange) {
      document.querySelectorAll('#' + groupId + ' .seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#' + groupId + ' .seg-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          onChange(Number(btn.dataset.val));
        });
      });
    }

    bindSegmentGroup('seg-stops', (val) => { AppState.maxStops = val; });
    bindSegmentGroup('seg-extra', (val) => { AppState.maxExtra = val; });
    bindSegmentGroup('seg-split-suica', (val) => { AppState.splitSuicaOnly = val === 1; });

    document.querySelectorAll('#routemap-split-target button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#routemap-split-target button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        AppState.splitPickTarget = btn.dataset.target || 'from';
      });
    });

    document.getElementById('tab-reachable').addEventListener('click', () => {
      switchTab('reachable');
      requestAnimationFrame(() => snapRouteMapToOrigin('smooth'));
    });
    document.getElementById('tab-split').addEventListener('click', () => {
      switchTab('split');
      requestAnimationFrame(() => snapRouteMapToOrigin('smooth'));
    });

    setupKanaPicker('r-from', 'btn-r-from-kana', 'kp-r-from', syncReachableFares, '.st-stop.selected-from');
    setupKanaPicker('s-from', 'btn-s-from-kana', 'kp-s-from', syncSplitFares, '.st-stop.selected-from');
    setupKanaPicker('s-to', 'btn-s-to-kana', 'kp-s-to', null, '.st-stop.selected-to');

    document.getElementById('r-from').addEventListener('input', () => renderFrequentOriginsFor('r-freq-origins', 'r-from', syncReachableFares));
    document.getElementById('s-from').addEventListener('input', () => renderFrequentOriginsFor('s-freq-origins', 's-from', syncSplitFares));
    setupAutocomplete('r-from', 'ac-r-from', syncReachableFares, '.st-stop.selected-from');
    setupAutocomplete('s-from', 'ac-s-from', syncSplitFares, '.st-stop.selected-from');
    setupAutocomplete('s-to', 'ac-s-to', null, '.st-stop.selected-to');

    document.getElementById('btn-r-nearest').addEventListener('click', () => loadNearestStations('r-from', 'r-nearest-chips'));
    document.getElementById('btn-s-nearest').addEventListener('click', () => loadNearestStations('s-from', 's-nearest-chips'));
    document.getElementById('btn-s-search').addEventListener('click', runSplitSearch);

    const VerifyModalState = {
      fromId: '',
      toId: '',
      fromName: '',
      toName: '',
      currentFare: 0,
      selectedSource: ''
    };

    function renderSourceChips() {
      const box = document.getElementById('verify-source-chips');
      if (!box) return;
      box.innerHTML = EVIDENCE_SOURCES.map((src) =>
        '<button type="button" class="verify-source-chip' + (VerifyModalState.selectedSource === src.key ? ' active' : '') +
        '" data-source-key="' + escapeHtml(src.key) + '">' + escapeHtml(src.label) + '</button>'
      ).join('');
    }

    function setSelectedSource(key) {
      VerifyModalState.selectedSource = key || '';
      renderSourceChips();
    }

    async function copyStationName(btnEl, text) {
      if (!text) return;
      const orig = btnEl.textContent;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        btnEl.textContent = '✓ コピー済: ' + text;
        setTimeout(() => { btnEl.textContent = orig; }, 1400);
      } catch (e) {
        btnEl.textContent = 'コピー不可';
        setTimeout(() => { btnEl.textContent = orig; }, 1400);
      }
    }

    function closeVerifyModal() {
      const el = document.getElementById('verify-modal');
      if (el) el.classList.add('hidden');
    }

    function setVerifyStatus(msg, isError) {
      const box = document.getElementById('verify-modal-status');
      if (!box) return;
      if (!msg) {
        box.className = 'verify-status-msg hidden';
        box.textContent = '';
        return;
      }
      box.className = 'verify-status-msg ' + (isError ? 'err' : 'ok');
      box.textContent = msg;
    }

    async function refreshActiveSearchAfterVerify() {
      try {
        if (AppState.lastSearchMode === 'reachable' && AppState.lastReachableFare) {
          await runReachableSearch(AppState.lastReachableFare);
        } else if (AppState.lastSearchMode === 'split') {
          await runSplitSearch();
        }
      } catch (e) {
        console.warn('Auto refresh after verify failed:', e);
      }
    }

    async function openVerifyModal(fromId, toId) {
      const modal = document.getElementById('verify-modal');
      const pairBox = document.getElementById('verify-modal-pair');
      const linksBox = document.getElementById('verify-modal-links');
      const historyBox = document.getElementById('verify-modal-history');
      const obsInput = document.getElementById('verify-observed-fare');
      const noteInput = document.getElementById('verify-note');
      const tokenInput = document.getElementById('verify-admin-token');
      if (!modal || !pairBox) return;

      VerifyModalState.fromId = fromId;
      VerifyModalState.toId = toId;
      VerifyModalState.fromName = '';
      VerifyModalState.toName = '';
      VerifyModalState.selectedSource = '';
      renderSourceChips();
      setVerifyStatus('', false);
      if (obsInput) obsInput.value = '';
      if (noteInput) noteInput.value = '';
      if (tokenInput) {
        try { tokenInput.value = sessionStorage.getItem('trp_admin_token') || ''; } catch (e) {}
      }

      pairBox.innerHTML = '<div class="meta">区間情報を読み込み中...</div>';
      if (linksBox) linksBox.innerHTML = '';
      if (historyBox) historyBox.innerHTML = '';
      modal.classList.remove('hidden');

      try {
        const data = await apiGet('/api/fares/check?from=' + encodeURIComponent(fromId) + '&to=' + encodeURIComponent(toId));
        const p = data.pair;
        VerifyModalState.fromName = data.from_station_name;
        VerifyModalState.toName = data.to_station_name;
        VerifyModalState.currentFare = p.ic_fare;

        const verifiedText = p.verified_at
          ? '確認日: ' + escapeHtml(String(p.verified_at).slice(0, 16)) + ' (' + escapeHtml(p.verification_source || 'verified') + ')'
          : '未検定（理論計算値）';

        const opKmText = p.suica && typeof p.suica.operating_km === 'number'
          ? ' / 営業キロ: ' + p.suica.operating_km + 'km'
          : '';
        const suicaCautionHtml = p.suica && !p.suica.ok
          ? '<div class="caution-banner danger">✕ この区間はSuica利用不可です（理由: ' + escapeHtml(formatSuicaReasons(p.suica)) + '）。改札ではICカードを利用できないため、きっぷ等をご利用ください。</div>'
          : '';

        pairBox.innerHTML =
          '<div><strong>' + escapeHtml(data.from_station_name) + ' ⇔ ' + escapeHtml(data.to_station_name) + '</strong></div>' +
          '<div class="verify-pair-fare">IC ' + p.ic_fare + '円 ' + suicaBadge(p.suica) + verifyBadge(p.is_verified, p.discrepancy_reports) + '</div>' +
          '<div class="meta">区分: ' + escapeHtml(formatCategoryLabel(p.fare_category)) + opKmText + ' / 改定版: ' + escapeHtml(p.fare_revision || '-') + ' / ' + verifiedText + '</div>' +
          suicaCautionHtml +
          '<div class="verify-copy-row">' +
            '<button type="button" class="verify-copy-btn js-copy-station" data-copy="' + escapeHtml(data.from_station_name) + '">📋 発駅コピー（' + escapeHtml(data.from_station_name) + '）</button>' +
            '<button type="button" class="verify-copy-btn js-copy-station" data-copy="' + escapeHtml(data.to_station_name) + '">📋 着駅コピー（' + escapeHtml(data.to_station_name) + '）</button>' +
          '</div>';

        if (obsInput) obsInput.placeholder = '例: ' + p.ic_fare;

        if (linksBox && Array.isArray(data.lookup_links)) {
          linksBox.innerHTML = data.lookup_links.map((lk) => {
            const urlStr = String(lk.url || '');
            let autoSrc = '';
            if (urlStr.includes('jreast.co.jp')) autoSrc = 'jre_official';
            else if (urlStr.includes('yahoo.co.jp') || urlStr.includes('jorudan.co.jp')) autoSrc = 'transit_app';
            return '<a class="verify-link-btn js-lookup-link" data-auto-source="' + autoSrc + '" href="' +
              escapeHtml(urlStr) + '" target="_blank" rel="noopener noreferrer">🔗 ' + escapeHtml(lk.label) + '</a>';
          }).join('');
        }

        if (historyBox) {
          const reports = Array.isArray(data.recent_reports) ? data.recent_reports : [];
          if (reports.length === 0) {
            historyBox.innerHTML = '<div>最近の検定・報告履歴はありません。</div>';
          } else {
            historyBox.innerHTML = '<div><strong>最近の履歴（最大10件）</strong></div>' + reports.map((r) => {
              const tag = r.report_type === 'CONFIRM' ? '一致確認' : ('差異報告: ' + r.reported_fare + '円');
              const memo = r.note ? ' / ' + escapeHtml(r.note) : '';
              return '<div>・' + escapeHtml(String(r.created_at).slice(0, 16)) + ' ' + escapeHtml(tag) + memo + '</div>';
            }).join('');
          }
        }
      } catch (err) {
        pairBox.innerHTML = '<div class="error-banner">区間の読み込みに失敗しました: ' + escapeHtml(err.message) + '</div>';
      }
    }

    async function submitVerifyAction(action) {
      const obsInput = document.getElementById('verify-observed-fare');
      const noteInput = document.getElementById('verify-note');
      const tokenInput = document.getElementById('verify-admin-token');

      const payload = {
        from_station_id: VerifyModalState.fromId,
        to_station_id: VerifyModalState.toId,
        action: action,
        evidence_source: VerifyModalState.selectedSource || undefined,
        note: noteInput ? noteInput.value.trim() : ''
      };

      if (action === 'DISCREPANCY') {
        const val = Number(obsInput ? obsInput.value : '');
        if (!Number.isInteger(val) || val < 100 || val > 30000) {
          setVerifyStatus('実際のIC運賃を100〜30000の整数で入力してください。', true);
          return;
        }
        payload.observed_fare = val;
      }

      const token = tokenInput ? tokenInput.value.trim() : '';
      if (token) {
        payload.admin_token = token;
        try { sessionStorage.setItem('trp_admin_token', token); } catch (e) {}
      }

      setVerifyStatus('送信中...', false);
      try {
        const res = await fetch(apiUrl('/api/fares/verify'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) {
          setVerifyStatus('送信エラー: ' + (data.error || res.status), true);
          return;
        }

        const msgMap = {
          admin_verified: '✓ 管理者権限で「実運賃確認済」へ即時更新しました。',
          admin_override: '✓ 管理者権限で実運賃 ' + (data.pair ? data.pair.ic_fare : '') + '円 へ上書き確定しました（変更前: ' + data.previous_fare + '円）。',
          user_discrepancy_flagged: '⚠ 差異報告を記録し、この区間に改札注意バッジを点灯しました。',
          user_confirm_logged: '✓ 一致確認を記録しました（この改定版での確認件数: ' + (data.confirm_count || 1) + '件）。'
        };
        const doneMsg = msgMap[data.applied_mode] || '記録しました。';

        await openVerifyModal(VerifyModalState.fromId, VerifyModalState.toId);
        setVerifyStatus(doneMsg, false);
        await refreshActiveSearchAfterVerify();
      } catch (err) {
        setVerifyStatus('通信エラー: ' + err.message, true);
      }
    }

    document.addEventListener('click', (ev) => {
      const targetEl = ev.target && ev.target.closest ? ev.target : null;
      if (!targetEl) return;

      const openBtn = targetEl.closest('.js-open-verify');
      if (openBtn) {
        ev.preventDefault();
        const f = openBtn.getAttribute('data-from-id');
        const t = openBtn.getAttribute('data-to-id');
        if (f && t) openVerifyModal(f, t);
        return;
      }

      const copyBtn = targetEl.closest('.js-copy-station');
      if (copyBtn) {
        ev.preventDefault();
        copyStationName(copyBtn, copyBtn.getAttribute('data-copy') || '');
        return;
      }

      const srcChip = targetEl.closest('.verify-source-chip');
      if (srcChip) {
        ev.preventDefault();
        const k = srcChip.getAttribute('data-source-key') || '';
        setSelectedSource(VerifyModalState.selectedSource === k ? '' : k);
        return;
      }

      const lookupLink = targetEl.closest('.js-lookup-link');
      if (lookupLink) {
        const autoSrc = lookupLink.getAttribute('data-auto-source') || '';
        if (autoSrc && !VerifyModalState.selectedSource) setSelectedSource(autoSrc);
        return;
      }

      if (ev.target && ev.target.id === 'verify-modal') {
        closeVerifyModal();
      }
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') closeVerifyModal();
    });

    const nearLineBtn = document.getElementById('btn-routemap-near-line');
    if (nearLineBtn) nearLineBtn.addEventListener('click', switchToNearestRouteLine);
    renderFrequentOriginsChips();
    syncNearLineHeaderSelect();
    renderSavedNearLinesBar();
    ensureStationsLoaded().then(() => {
      if (!AppState.activeRouteLine && Array.isArray(AppState.savedNearLines) && AppState.savedNearLines.length > 0) {
        const firstSaved = AppState.savedNearLines.find((ln) => StationRegistry.lines.some((l) => l.line_name === ln));
        if (firstSaved) AppState.activeRouteLine = firstSaved;
      }
      renderRouteMap(false);
    }).catch(() => {});
    ensureReachableToolbarMounted();
    renderSourceChips();
    renderRouteMap(false);
    ensureStationsLoaded();
    preloadFareCatalogAndCleanPins();
  
    (function initIosFontScaleToggle() {
      const btn = document.getElementById('ios-font-toggle');
      if (!btn) return;
      const ua = navigator.userAgent || '';
      const isIOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
      if (!isIOS) return;

      const STORAGE_KEY = 'trp_ios_font_scale_v1';
      const LEVELS = [
        { pct: 100, label: '文字 標準' },
        { pct: 125, label: '文字 大' },
        { pct: 150, label: '文字 特大' },
      ];
      let idx = 0;
      try {
        const saved = Number(localStorage.getItem(STORAGE_KEY));
        const found = LEVELS.findIndex((lv) => lv.pct === saved);
        if (found >= 0) idx = found;
      } catch (_) {}

      const applyLevel = () => {
        const lv = LEVELS[idx] || LEVELS[0];
        document.documentElement.style.fontSize = lv.pct === 100 ? '' : (lv.pct + '%');
        btn.textContent = lv.label;
        btn.classList.toggle('is-scaled', lv.pct > 100);
        btn.setAttribute('aria-pressed', lv.pct > 100 ? 'true' : 'false');
      };

      btn.classList.remove('hidden');
      applyLevel();
      btn.addEventListener('click', () => {
        idx = (idx + 1) % LEVELS.length;
        try { localStorage.setItem(STORAGE_KEY, String(LEVELS[idx].pct)); } catch (_) {}
        applyLevel();
      });
    })();
</script>

  <div id="verify-modal" class="verify-modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="verify-modal-title">
    <div class="verify-modal">
      <div class="verify-modal-header">
        <h3 id="verify-modal-title">実運賃の公式照合・検定</h3>
        <button type="button" class="verify-modal-close" onclick="closeVerifyModal()">✕</button>
      </div>
      <div id="verify-modal-pair" class="verify-pair-box"></div>
      <div class="meta">1. 下のリンクから一次情報（IC運賃）を確認してください</div>
      <div id="verify-modal-links" class="verify-links"></div>

      <div class="meta">2. 確認元を選んでください（任意・リンクを開くことでも自動選択されます）</div>
      <div id="verify-source-chips" class="verify-source-chips"></div>

      <div class="verify-action-card">
        <h4>3A. 表示額と実運賃が一致している場合</h4>
        <button type="button" class="verify-submit-ok" onclick="submitVerifyAction('CONFIRM')">表示通り一致を確認して記録</button>
      </div>

      <div class="verify-action-card">
        <h4>3B. 実際のIC運賃と異なる場合（差異報告・補正）</h4>
        <div class="verify-row" style="margin-bottom:8px;">
          <input id="verify-observed-fare" type="number" min="100" max="30000" step="1" placeholder="実際のIC運賃（円）">
          <button type="button" class="verify-submit-diff" onclick="submitVerifyAction('DISCREPANCY')">差異を報告</button>
        </div>
        <div class="verify-row">
          <input id="verify-note" type="text" maxlength="200" placeholder="メモ（任意：特定区間・改札表示額など）">
        </div>
      </div>

      <details class="verify-admin-details">
        <summary>管理者モード（即時確定・金額上書き用）</summary>
        <div class="verify-row" style="margin-top:6px;">
          <input id="verify-admin-token" type="password" placeholder="ADMIN_TOKEN を入力（任意・タブ内保持）">
        </div>
      </details>

      <div id="verify-modal-status" class="verify-status-msg hidden"></div>
      <div id="verify-modal-history" class="verify-history"></div>
    </div>
  </div>
</body>
</html>`;
}
