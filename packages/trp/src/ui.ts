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
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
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
      grid-template-columns: 1fr 1fr;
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
      grid-template-columns: repeat(3, 1fr);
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
      padding: 12px 10px;
      background: #f8fbf9;
      border: 1px solid #dce6e1;
      border-radius: 8px;
      overflow-x: auto;
    }
    .routemap-line-title {
      font-size: 0.8rem;
      font-weight: 700;
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      gap: 6px;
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
    .caution-banner { margin: 8px 0; padding: 8px 10px; border-radius: 8px; font-size: 12px; line-height: 1.5; background: #fff7e6; border: 1px solid #ffd591; color: #874d00; }
    .caution-banner.danger { background: #fdecea; border-color: #f5c2c0; color: #912018; }
    .verify-inline-btn { margin-left: 8px; padding: 3px 9px; font-size: 11px; font-weight: 600; border-radius: 999px; border: 1px solid #0b6e4f; background: #fff; color: #0b6e4f; cursor: pointer; vertical-align: middle; }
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
    .verify-modal-header h3 { margin: 0; font-size: 16px; }
    .verify-modal-close { border: none; background: #f1f5f9; color: #334155; border-radius: 8px; padding: 6px 10px; cursor: pointer; font-weight: 700; }
    .verify-pair-box { padding: 12px; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; margin-bottom: 12px; }
    .verify-pair-fare { font-size: 22px; font-weight: 800; color: #0b6e4f; margin: 4px 0; }
    .verify-links { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 14px; }
    .verify-link-btn { display: inline-block; padding: 7px 11px; font-size: 12px; font-weight: 600; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #0f172a; text-decoration: none; }
    .verify-link-btn:hover { background: #f1f5f9; }
    .verify-action-card { padding: 12px; border-radius: 10px; border: 1px solid #e2e8f0; margin-bottom: 10px; }
    .verify-action-card h4 { margin: 0 0 8px; font-size: 13px; }
    .verify-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .verify-row input { flex: 1; min-width: 120px; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; }
    .verify-submit-ok { width: 100%; padding: 10px 12px; border: none; border-radius: 8px; background: #0b6e4f; color: #fff; font-weight: 700; cursor: pointer; }
    .verify-submit-diff { padding: 9px 14px; border: none; border-radius: 8px; background: #b42318; color: #fff; font-weight: 700; cursor: pointer; }
    .verify-status-msg { margin-top: 10px; padding: 10px; border-radius: 8px; font-size: 13px; line-height: 1.5; }
    .verify-status-msg.ok { background: #ecfdf3; color: #067647; border: 1px solid #abefc6; }
    .verify-status-msg.err { background: #fdecea; color: #b42318; border: 1px solid #f5c2c0; }
    .verify-admin-details { margin-top: 10px; font-size: 12px; color: #475569; }
    .verify-admin-details summary { cursor: pointer; font-weight: 600; }
    .verify-history { margin-top: 12px; font-size: 12px; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 10px; }

    .verify-copy-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .verify-copy-btn { padding: 4px 10px; font-size: 11px; font-weight: 600; border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; color: #334155; cursor: pointer; }
    .verify-copy-btn:hover { background: #f1f5f9; }
    .verify-source-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 12px; }
    .verify-source-chip { padding: 5px 10px; font-size: 12px; font-weight: 600; border-radius: 999px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; cursor: pointer; }
    .verify-source-chip.active { background: #0b6e4f; border-color: #0b6e4f; color: #fff; }

    .fare-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin: 8px 0 6px; }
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
    .fare-zero-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; font-size: 12px; font-weight: 600; border-radius: 999px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; cursor: pointer; user-select: none; }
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
    .ac-exact-tag { display: inline-block; margin-left: 6px; padding: 1px 6px; font-size: 10px; font-weight: 700; border-radius: 999px; background: #e8f5ee; color: #0b6e4f; border: 1px solid #0b6e4f; vertical-align: middle; }
    .chip.chip-pinned { border-color: #0b6e4f; font-weight: 700; }
    .chip.chip-empty { background: #f1f5f9 !important; border-color: #e2e8f0 !important; color: #94a3b8 !important; cursor: not-allowed; box-shadow: none; }
    .chip.chip-pinned.chip-empty { border-style: dashed; border-color: #94a3b8 !important; }
    .fare-chip-divider { display: inline-block; width: 1px; height: 22px; background: #cbd5e1; margin: 0 4px; align-self: center; }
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
    </div>
  </header>
  <main>
    <div class="tabs">
      <button class="tab-btn active" id="tab-reachable" type="button">◯円で行ける駅を探す</button>
      <button class="tab-btn" id="tab-split" type="button">途中下車・分割ルート</button>
    </div>

    <section id="panel-reachable" class="card">
      <div class="field">
        <label>1. 出発駅（文字入力 または 下の路線図からタップ）</label>
        <div class="row">
          <div class="input-wrap">
            <input id="r-from" autocomplete="off" placeholder="例: 東京 / 新宿 / 横浜" />
            <div class="ac-dropdown hidden" id="ac-r-from"></div>
          </div>
          <button class="btn btn-sub" id="btn-r-nearest" type="button">現在地</button>
        </div>
        <div class="chips hidden" id="r-nearest-chips"></div>
      </div>
      <div class="field">
        <label>2. 行きたいIC運賃をタップ（即検索）</label>
        <div class="chips-hint" id="r-fares-hint">※出発駅を選ぶと、その駅から実際に行ける全IC運賃の一覧が表示されます</div>
        <div class="chips" id="r-fare-chips"></div>
      </div>
    </section>

    <section id="panel-split" class="card hidden">
      <div class="field">
        <label>出発駅</label>
        <div class="row">
          <div class="input-wrap">
            <input id="s-from" autocomplete="off" placeholder="例: 東京 / 新宿 / 大宮" />
            <div class="ac-dropdown hidden" id="ac-s-from"></div>
          </div>
          <button class="btn btn-sub" id="btn-s-nearest" type="button">現在地</button>
        </div>
        <div class="chips hidden" id="s-nearest-chips"></div>
      </div>
      <div class="field">
        <label>到着駅</label>
        <div class="input-wrap">
          <input id="s-to" autocomplete="off" placeholder="例: 横浜 / 大宮 / 八王子" />
          <div class="ac-dropdown hidden" id="ac-s-to"></div>
        </div>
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

    <section id="results" class="card hidden"></section>

    <section id="routemap-panel" class="card">
      <div class="routemap-header">
        <h2 class="routemap-title">路線図から駅をタップして選択</h2>
        <div class="target-toggle hidden" id="routemap-split-target">
          <button type="button" class="active" data-target="from">出発駅にセット</button>
          <button type="button" data-target="to">到着駅にセット</button>
        </div>
      </div>
      <div class="chips" id="routemap-line-tabs"></div>
      <div class="routemap-track">
        <div class="routemap-line-title" id="routemap-current-line-title"></div>
        <div class="station-nodes" id="routemap-station-nodes"></div>
      </div>
      <div class="chips-hint">※駅ノードをタップすると上の入力欄に反映されます（下の小ドットは乗換路線カラー）</div>
    </section>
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
      showZeroFares: false,
      pinEditorOpen: false,
      loadedReachableFares: [],
      loadedReachableStationDisplay: '',
      lastPinSuggestUnknowns: []
    };

    const PINNED_FARES_STORAGE_KEY = 'trp_pinned_fares_v1';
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
            const entry = { id: String(s.station_id), name: display };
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
            AppState.activeRouteLine = linesPayload.length > 0 ? linesPayload[0].line_name : '';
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

    function parseFareNumbers(rawText) {
      return parseFareEntries(rawText).nums;
    }

    function setupAutocomplete(inputId, dropdownId, onSelectCallback, focusSelector) {
      const inputEl = document.getElementById(inputId);
      const dropEl = document.getElementById(dropdownId);

      function renderDropdown() {
        const qNorm = normalizeStationKey(inputEl.value);
        if (!qNorm) {
          dropEl.classList.add('hidden');
          return;
        }
        const exactMatches = [];
        const prefixMatches = [];
        const partialMatches = [];
        for (const st of StationRegistry.allStations) {
          const candNorm = normalizeStationKey(st.name);
          if (candNorm === qNorm) exactMatches.push(st);
          else if (candNorm.startsWith(qNorm)) prefixMatches.push(st);
          else if (candNorm.includes(qNorm)) partialMatches.push(st);
        }
        const candidates = exactMatches.concat(prefixMatches, partialMatches).slice(0, 12);
        if (candidates.length === 0) {
          dropEl.innerHTML = '<div class="ac-item" style="color:var(--muted);cursor:default;">収録対象駅に一致がありません</div>';
          dropEl.classList.remove('hidden');
          return;
        }
        dropEl.innerHTML = '';
        for (const st of candidates) {
          const row = document.createElement('div');
          const isExact = normalizeStationKey(st.name) === qNorm;
          row.className = 'ac-item' + (isExact ? ' ac-exact' : '');
          const color = getPrimaryLineColor({ station_id: st.id });
          const lineLabel = formatLinesLabel({ station_id: st.id }, 2);
          const exactTag = isExact ? '<span class="ac-exact-tag">完全一致</span>' : '';
          row.innerHTML =
            '<span class="ac-station"><span class="line-dot" style="background:' + color + '"></span>' + escapeHtml(st.name) + exactTag + '</span>' +
            '<span class="ac-lines">' + escapeHtml(lineLabel) + '</span>';
          row.addEventListener('mousedown', (e) => {
            e.preventDefault();
            inputEl.value = st.name;
            dropEl.classList.add('hidden');
            syncRouteMapToStation(st, focusSelector);
            if (onSelectCallback) onSelectCallback(true);
          });
          dropEl.appendChild(row);
        }
        dropEl.classList.remove('hidden');
      }

      inputEl.addEventListener('input', () => {
        renderDropdown();
        const exact = StationRegistry.byNormName.get(normalizeStationKey(inputEl.value));
        if (exact) syncRouteMapToStation(exact, focusSelector);
        else renderRouteMap(false);
        if (onSelectCallback) onSelectCallback(false);
      });
      inputEl.addEventListener('focus', () => {
        if (inputEl.value.trim()) renderDropdown();
      });
      inputEl.addEventListener('blur', () => {
        setTimeout(() => dropEl.classList.add('hidden'), 150);
      });
    }

    function switchTab(mode) {
      AppState.currentTab = mode;
      document.getElementById('tab-reachable').classList.toggle('active', mode === 'reachable');
      document.getElementById('tab-split').classList.toggle('active', mode === 'split');
      document.getElementById('panel-reachable').classList.toggle('hidden', mode !== 'reachable');
      document.getElementById('panel-split').classList.toggle('hidden', mode !== 'split');
      document.getElementById('routemap-split-target').classList.toggle('hidden', mode !== 'split');
      document.getElementById('results').classList.add('hidden');
      renderRouteMap(false);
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

      for (const line of StationRegistry.lines) {
        const ln = line.line_name;
        const color = getLineColor(ln);
        const isActive = ln === AppState.activeRouteLine;
        const chip = document.createElement('span');
        chip.className = 'chip chip-line' + (isActive ? ' active' : '');
        chip.title = ln;
        if (isActive) {
          chip.style.background = color;
          chip.style.borderColor = color;
          chip.style.color = getContrastTextColor(color);
        }
        chip.innerHTML = '<span class="line-dot" style="background:' + (isActive ? getContrastTextColor(color) : color) + '"></span>' + escapeHtml(shortLineName(ln));
        chip.addEventListener('click', () => {
          AppState.activeRouteLine = ln;
          renderRouteMap(false);
        });
        lineTabsBox.appendChild(chip);
      }

      const currentLine = StationRegistry.lines.find((l) => l.line_name === AppState.activeRouteLine) || StationRegistry.lines[0];
      AppState.activeRouteLine = currentLine.line_name;
      const lineColor = getLineColor(currentLine.line_name);
      const stations = Array.isArray(currentLine.stations) ? currentLine.stations : [];

      lineTitleBox.innerHTML =
        '<span class="line-dot" style="background:' + lineColor + '; width:11px; height:11px;"></span>' +
        '<span>' + escapeHtml(currentLine.line_name) + '（収録' + stations.length + '駅）</span>';

      const selectedFromNorm = AppState.currentTab === 'reachable'
        ? normalizeStationKey(document.getElementById('r-from').value)
        : normalizeStationKey(document.getElementById('s-from').value);
      const selectedToNorm = AppState.currentTab === 'split'
        ? normalizeStationKey(document.getElementById('s-to').value)
        : '';

      nodesBox.innerHTML = '';
      stations.forEach((st, idx) => {
        const stName = cleanDisplayStation(st.station_name);
        const stNorm = normalizeStationKey(stName);
        const stopEl = document.createElement('div');
        let cls = 'st-stop';
        if (stNorm === selectedFromNorm) cls += ' selected-from';
        if (stNorm === selectedToNorm) cls += ' selected-to';
        stopEl.className = cls;

        const leftEmpty = idx === 0 ? ' empty' : '';
        const rightEmpty = idx === stations.length - 1 ? ' empty' : '';

        const otherLines = getStationLines({ station_id: st.station_id }).filter((l) => l !== currentLine.line_name);
        const xferDots = otherLines.slice(0, 4).map((ol) =>
          '<span class="st-xfer-dot" style="background:' + getLineColor(ol) + '" title="' + escapeHtml(ol) + '"></span>'
        ).join('');

        stopEl.innerHTML =
          '<div class="st-rail-row">' +
            '<div class="st-rail-seg' + leftEmpty + '" style="background:' + lineColor + '"></div>' +
            '<div class="st-circle" style="border-color:' + lineColor + '"></div>' +
            '<div class="st-rail-seg' + rightEmpty + '" style="background:' + lineColor + '"></div>' +
          '</div>' +
          '<div class="st-label">' + escapeHtml(stName) + '</div>' +
          '<div class="st-xfer-dots">' + xferDots + '</div>';

        stopEl.addEventListener('click', async () => {
          if (AppState.currentTab === 'reachable') {
            document.getElementById('r-from').value = stName;
            renderRouteMap(false);
            await syncReachableFares(true);
            document.getElementById('panel-reachable').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } else if (AppState.splitPickTarget === 'from') {
            document.getElementById('s-from').value = stName;
            renderRouteMap(false);
            await syncSplitFares(true);
          } else {
            document.getElementById('s-to').value = stName;
            renderRouteMap(false);
          }
        });

        nodesBox.appendChild(stopEl);
      });

      if (shouldScroll) {
        const target = nodesBox.querySelector(focusSelector || '.st-stop.selected-from');
        if (target && target.scrollIntoView) {
          target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      }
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
      if (document.getElementById('r-fare-toolbar')) return;
      const hint = document.getElementById('r-fares-hint');
      if (!hint || !hint.parentNode) return;

      const toolbar = document.createElement('div');
      toolbar.id = 'r-fare-toolbar';
      toolbar.className = 'fare-toolbar';
      toolbar.innerHTML =
        '<button type="button" id="r-pin-toggle-btn" class="fare-tool-btn" aria-expanded="false" aria-controls="r-pin-panel">🎯 狙い目固定 <span class="fare-tool-sub">登録<svg class="fare-tool-chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8L9.5 4.5"/></svg></span></button>' +
        '<label id="r-zero-toggle-label" class="fare-zero-toggle">' +
          '<input type="checkbox" id="r-zero-toggle">' +
          '<span>0件も表示（東京圏）</span>' +
        '</label>';

      const pinPanel = document.createElement('div');
      pinPanel.id = 'r-pin-panel';
      pinPanel.className = 'fare-pin-panel hidden';
      pinPanel.innerHTML =
        '<div class="fare-pin-row">' +
          '<input type="text" id="r-pin-input" class="fare-pin-input" placeholder="先頭固定するIC運賃（全角可 例: 155, 199, 209）">' +
          '<button type="button" id="r-pin-add-btn" class="fare-pin-action">追加</button>' +
          '<button type="button" id="r-pin-clear-btn" class="fare-pin-action secondary">全解除</button>' +
        '</div>' +
        '<div id="r-pin-msg" class="fare-pin-msg hidden"></div>' +
        '<div id="r-pin-suggest" class="fare-pin-suggest hidden"></div>' +
        '<div id="r-pin-tags" class="fare-pin-tags"></div>';

      hint.parentNode.insertBefore(toolbar, hint);
      hint.parentNode.insertBefore(pinPanel, hint);

      document.getElementById('r-pin-toggle-btn').addEventListener('click', () => {
        AppState.pinEditorOpen = !AppState.pinEditorOpen;
        setPinMsg('');
        updateFareToolbarUI();
        if (AppState.pinEditorOpen) {
          if (!FareCatalog.loaded) preloadFareCatalogAndCleanPins();
          const inp = document.getElementById('r-pin-input');
          if (inp) inp.focus();
        }
      });

      document.getElementById('r-pin-add-btn').addEventListener('click', addPinnedFaresFromInput);
      const pinInputEl = document.getElementById('r-pin-input');
      let pinComposing = false;
      let pinLastCompEnd = 0;
      pinInputEl.addEventListener('compositionstart', () => {
        pinComposing = true;
      });
      pinInputEl.addEventListener('compositionend', () => {
        pinComposing = false;
        pinLastCompEnd = Date.now();
      });
      pinInputEl.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter') return;
        if (ev.isComposing || pinComposing || ev.keyCode === 229 || (Date.now() - pinLastCompEnd < 50)) {
          return;
        }
        ev.preventDefault();
        addPinnedFaresFromInput();
      });

      document.getElementById('r-pin-clear-btn').addEventListener('click', () => {
        AppState.pinnedFares = [];
        savePinnedFares();
        clearPinSuggestions();
        setPinMsg('');
        updateFareToolbarUI();
        renderReachableFareChips();
      });

      pinPanel.addEventListener('click', (ev) => {
        const addBtn = ev.target && ev.target.closest ? ev.target.closest('button[data-add-pin]') : null;
        if (addBtn) {
          addSinglePinnedFare(addBtn.getAttribute('data-add-pin'), addBtn.getAttribute('data-for-target'));
          return;
        }
        const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-remove-pin]') : null;
        if (!btn) return;
        const val = Number(btn.getAttribute('data-remove-pin'));
        AppState.pinnedFares = AppState.pinnedFares.filter((f) => f !== val);
        savePinnedFares();
        updateFareToolbarUI();
        renderReachableFareChips();
        if (AppState.lastPinSuggestUnknowns.length > 0) {
          renderPinSuggestions(AppState.lastPinSuggestUnknowns);
        }
      });

      document.getElementById('r-zero-toggle').addEventListener('change', async (ev) => {
        AppState.showZeroFares = Boolean(ev.target.checked);
        updateFareToolbarUI();
        if (AppState.showZeroFares && !FareCatalog.loaded) {
          const hintEl = document.getElementById('r-fares-hint');
          if (hintEl && AppState.loadedReachableFares.length > 0) {
            hintEl.textContent = '東京圏の設定運賃カタログを読み込み中...';
          }
          await ensureFareCatalogLoaded();
        }
        renderReachableFareChips();
      });

      updateFareToolbarUI();
    }

    function makeReachableFareChip(fareVal, count, isPinned) {
      const isEmpty = count <= 0;
      const chip = document.createElement('span');
      let cls = 'chip';
      if (isPinned) cls += ' chip-pinned';
      if (isEmpty) cls += ' chip-empty';
      if (!isEmpty && fareVal === AppState.selectedReachableFare) cls += ' active';
      chip.className = cls;
      chip.dataset.fare = String(fareVal);

      if (isEmpty) {
        chip.setAttribute('aria-disabled', 'true');
        chip.title = '現在の収録路線（DB）内に該当駅がありません';
        chip.innerHTML = (isPinned ? '🎯 ' : '') + fareVal + '円 <small>(収録内0)</small>';
      } else {
        chip.innerHTML = (isPinned ? '🎯 ' : '') + fareVal + '円 <small>(' + count + '駅)</small>';
        chip.addEventListener('click', () => {
          AppState.selectedReachableFare = fareVal;
          highlightReachableChip();
          runReachableSearch(fareVal);
        });
      }
      return chip;
    }

    function renderReachableFareChips() {
      const hint = document.getElementById('r-fares-hint');
      const container = document.getElementById('r-fare-chips');
      if (!hint || !container) return;

      if (!AppState.loadedReachableStationId || AppState.loadedReachableFares.length === 0) {
        return;
      }

      const countMap = new Map();
      for (const row of AppState.loadedReachableFares) {
        countMap.set(row.ic_fare, row.station_count);
      }

      const pinnedSet = new Set(AppState.pinnedFares);
      const pinnedFares = AppState.pinnedFares.slice().sort((a, b) => a - b);

      let otherFares = [];
      if (AppState.showZeroFares && FareCatalog.loaded && FareCatalog.allFares.length > 0) {
        const cap = FareCatalog.tokyoMaxFare > 0 ? FareCatalog.tokyoMaxFare : Infinity;
        const merged = new Set();
        for (const f of FareCatalog.allFares) {
          if (f <= cap) merged.add(f);
        }
        for (const row of AppState.loadedReachableFares) {
          merged.add(row.ic_fare);
        }
        otherFares = Array.from(merged).filter((f) => !pinnedSet.has(f)).sort((a, b) => a - b);
      } else {
        otherFares = AppState.loadedReachableFares
          .map((r) => r.ic_fare)
          .filter((f) => !pinnedSet.has(f))
          .sort((a, b) => a - b);
      }

      container.innerHTML = '';
      for (const pf of pinnedFares) {
        container.appendChild(makeReachableFareChip(pf, countMap.get(pf) || 0, true));
      }
      if (pinnedFares.length > 0 && otherFares.length > 0) {
        const divider = document.createElement('span');
        divider.className = 'fare-chip-divider';
        divider.setAttribute('aria-hidden', 'true');
        container.appendChild(divider);
      }
      for (const ofare of otherFares) {
        container.appendChild(makeReachableFareChip(ofare, countMap.get(ofare) || 0, false));
      }

      const displayTotal = pinnedFares.length + otherFares.length;
      const stationDisplay = AppState.loadedReachableStationDisplay || '選択駅';
      hint.className = 'chips-hint';
      if (AppState.showZeroFares && FareCatalog.loaded && FareCatalog.allFares.length > 0) {
        const capLabel = FareCatalog.tokyoMaxFare > 0 ? ' / 東京駅圏 〜' + FareCatalog.tokyoMaxFare + '円' : '';
        hint.textContent = stationDisplay + 'のIC運賃（到達' + AppState.loadedReachableFares.length + ' / 表示' + displayTotal + '段階・※収録路線内の設定運賃基準' + capLabel + '）';
      } else if (AppState.showZeroFares && FareCatalog.loadError) {
        hint.textContent = stationDisplay + '駅から行けるIC運賃（全' + AppState.loadedReachableFares.length + '段階・※設定運賃一覧の取得に失敗したため到達可能分のみ表示）';
      } else {
        hint.textContent = stationDisplay + '駅から行けるIC運賃（全' + AppState.loadedReachableFares.length + '段階・タップで即検索）';
      }
      if (AppState.lastPinSuggestUnknowns.length > 0) {
        renderPinSuggestions(AppState.lastPinSuggestUnknowns);
      }
    }

    function highlightReachableChip() {
      document.querySelectorAll('#r-fare-chips .chip').forEach((el) => {
        if (el.classList.contains('chip-empty')) {
          el.classList.remove('active');
          return;
        }
        el.classList.toggle('active', Number(el.dataset.fare) === AppState.selectedReachableFare);
      });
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

        renderReachableFareChips();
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
        hint.textContent = station.name + '発のIC運賃（全' + faresList.length + '段階・複数タップで回収指定）';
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

    function renderReachableResults() {
      const box = document.getElementById('results');
      box.classList.remove('hidden');

      if (!AppState.lastReachableStations || AppState.lastReachableStations.length === 0) {
        box.innerHTML = '<h3>' + escapeHtml(AppState.lastReachableHeader) + '</h3><p>該当する駅が見つかりませんでした。</p>';
        return;
      }

      const suicaOkTotal = AppState.lastReachableStations.filter((s) => !s.suica || s.suica.ok).length;
      const nonSuicaTotal = AppState.lastReachableStations.length - suicaOkTotal;
      const baseStations = AppState.reachableSuicaOnly
        ? AppState.lastReachableStations.filter((s) => !s.suica || s.suica.ok)
        : AppState.lastReachableStations;

      const lineCounts = new Map();
      let unverifiedTotal = 0;
      let flaggedTotal = 0;
      for (const s of baseStations) {
        if (Number(s.is_verified) !== 1) unverifiedTotal++;
        if (Number(s.discrepancy_reports || 0) > 0) flaggedTotal++;
        for (const ln of getStationLines({ station_id: s.station_id })) {
          const shortLn = shortLineName(ln);
          lineCounts.set(shortLn, (lineCounts.get(shortLn) || 0) + 1);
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
        noticeHtml += '<div class="caution-banner danger">✕ Suica利用不可（非対応駅・区間／200km超など）の駅が ' + nonSuicaTotal + ' 駅含まれます。下の「Suica可のみ」で絞り込めます。</div>';
      }

      const suicaFilterHtml =
        '<div class="chips" id="result-suica-chips" style="margin-bottom:8px">' +
        '<span class="chip' + (!AppState.reachableSuicaOnly ? ' active' : '') + '" data-suica-only="0">すべて (' + AppState.lastReachableStations.length + ')</span>' +
        '<span class="chip' + (AppState.reachableSuicaOnly ? ' active' : '') + '" data-suica-only="1">Suica可のみ (' + suicaOkTotal + ')</span>' +
        '</div>';

      let filterHtml = '';
      if (lineCounts.size > 1) {
        const chips = [
          '<span class="chip chip-line' + (AppState.selectedLineFilter === 'ALL' ? ' active' : '') + '" data-line="ALL">全路線 (' + baseStations.length + ')</span>'
        ];
        for (const [ln, cnt] of lineCounts.entries()) {
          const dotColor = getLineColor(ln);
          chips.push(
            '<span class="chip chip-line' + (AppState.selectedLineFilter === ln ? ' active' : '') + '" data-line="' + escapeHtml(ln) + '">' +
            '<span class="line-dot" style="background:' + dotColor + '"></span>' + escapeHtml(ln) + ' (' + cnt + ')</span>'
          );
        }
        filterHtml = '<div class="chips" id="result-line-chips" style="margin-bottom:10px">' + chips.join('') + '</div>';
      }

      const fromId = AppState.lastReachableFromId || '';
      const listHtml = filtered.length === 0
        ? '<p class="meta">条件に一致する駅がありません（「すべて」に切り替えると非対応駅も含めて表示されます）。</p>'
        : filtered.map((s) => {
            const stName = cleanDisplayStation(s.station_name || '');
            const lineText = formatLinesLabel({ station_id: s.station_id }, 3);
            const color = getPrimaryLineColor({ station_id: s.station_id });
            const lineBadge = lineText
              ? '<span class="line-tag"><span class="line-dot" style="background:' + color + '"></span>' + escapeHtml(lineText) + '</span>'
              : '';
            const verifyBtn = fromId
              ? renderVerifyTriggerButton(fromId, s.station_id, s.is_verified, s.discrepancy_reports)
              : '';
            const opKmMeta = s.suica && typeof s.suica.operating_km === 'number' ? ' / 営業キロ: ' + s.suica.operating_km + 'km' : '';
            const verifiedDateMeta = s.verified_at ? ' / 確認日: ' + escapeHtml(String(s.verified_at).slice(0, 10)) : '';
            return '<div class="result-item"><strong>' + escapeHtml(stName) + '</strong>' + lineBadge + ' ' +
              suicaBadge(s.suica) + verifyBadge(s.is_verified, s.discrepancy_reports) + verifyBtn +
              '<div class="meta">区分: ' + escapeHtml(formatCategoryLabel(s.fare_category)) + opKmMeta + verifiedDateMeta + '</div></div>';
          }).join('');

      box.innerHTML = '<h3>' + escapeHtml(AppState.lastReachableHeader) + '</h3>' +
        noticeHtml +
        suicaFilterHtml +
        filterHtml +
        listHtml;

      document.querySelectorAll('#result-suica-chips .chip').forEach((el) => {
        el.addEventListener('click', () => {
          AppState.reachableSuicaOnly = el.dataset.suicaOnly === '1';
          renderReachableResults();
        });
      });

      document.querySelectorAll('#result-line-chips .chip').forEach((el) => {
        el.addEventListener('click', () => {
          AppState.selectedLineFilter = el.dataset.line || 'ALL';
          renderReachableResults();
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
        AppState.lastReachableFromId = station.id;
        AppState.lastReachableFromName = station.name;
        AppState.lastReachableFare = fareVal;
        AppState.lastReachableStations = list;
        AppState.selectedLineFilter = 'ALL';

        const fromLine = formatLinesLabel({ station_id: station.id }, 2);
        const fromLabel = fromLine ? station.name + '（' + fromLine + '）' : station.name;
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

        box.innerHTML = '<h3>途中下車・多段分割候補（' + data.candidates.length + '件）</h3>' + header +
          data.candidates.map((c) => {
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

    document.getElementById('tab-reachable').addEventListener('click', () => switchTab('reachable'));
    document.getElementById('tab-split').addEventListener('click', () => switchTab('split'));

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

    ensureReachableToolbarMounted();
    renderSourceChips();
    renderRouteMap(false);
    ensureStationsLoaded();
    preloadFareCatalogAndCleanPins();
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
