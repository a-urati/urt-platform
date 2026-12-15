export function renderSaijiHtml(): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>飲食催事・POP-UP＆会場アクセス検索 | urt-lab</title>
  <style>
    :root {
      --bg: #0f172a; --panel: #1e293b; --panel-sub: #0b1222; --border: #334155;
      --text: #f8fafc; --muted: #94a3b8; --active: #10b981; --requestable: #f59e0b;
      --rail: #3b82f6; --accent: #f97316; --danger: #ef4444;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Yu Gothic', sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }
    header { padding: 14px 24px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: var(--panel-sub); }
    header h1 { font-size: 1.15rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
    .header-right, .legend { display: flex; align-items: center; flex-wrap: wrap; }
    .header-right { gap: 14px; }
    .legend { gap: 12px; font-size: 0.78rem; color: var(--muted); }
    .legend span { display: flex; align-items: center; gap: 5px; }
    .dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
    .rank-pill-btn {
      display: inline-flex; align-items: center; gap: 6px;
      background: linear-gradient(135deg, rgba(245,158,11,0.18), rgba(249,115,22,0.18));
      border: 1px solid rgba(245,158,11,0.55); color: #fde68a; border-radius: 999px;
      padding: 5px 12px; font-size: 0.78rem; font-weight: 700; cursor: pointer; transition: all 0.15s;
    }
    .rank-pill-btn:hover { background: rgba(245,158,11,0.28); border-color: #fbbf24; color: #fff; }

    .page-wrap { max-width: 1440px; margin: 0 auto; padding: 16px 24px; display: flex; flex-direction: column; gap: 18px; }
    .card { background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 16px 18px; }
    .error-banner { display: none; background: rgba(239,68,68,0.16); border: 1px solid var(--danger); color: #fca5a5; padding: 10px 14px; border-radius: 8px; font-size: 0.84rem; margin-bottom: 12px; }

    /* 上部コックピット */
    .cockpit-grid { display: grid; grid-template-columns: 1.0fr 1.15fr; gap: 16px; align-items: stretch; }
    .cockpit-grid.map-expanded { grid-template-columns: 1fr; }
    @media (max-width: 1024px) { .cockpit-grid { grid-template-columns: 1fr; } }
    .cockpit-left { display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
    .cockpit-right { background: var(--panel-sub); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 8px; min-height: 430px; }
    .cockpit-grid.map-expanded .cockpit-right { min-height: 560px; }

    /* スマートロケーションバー */
    .location-box { background: var(--panel-sub); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
    .loc-row-top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
    .loc-chips-wrap, .loc-action-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .loc-group-divider { width: 1px; height: 18px; background: var(--border); margin: 0 2px; }
    .loc-sub-label { font-size: 0.74rem; color: var(--muted); font-weight: 700; margin-right: 2px; }
    .loc-btn, .inline-select {
      display: inline-flex; align-items: center; gap: 5px; background: var(--panel); color: #cbd5e1;
      border: 1px solid #475569; border-radius: 999px; padding: 5px 11px; font-size: 0.79rem; cursor: pointer; transition: all 0.15s;
    }
    .inline-select { padding: 4px 10px; max-width: 185px; }
    .loc-btn:hover, .inline-select:hover { border-color: var(--muted); color: #fff; }
    .loc-btn.active, .inline-select.active { background: var(--rail); border-color: var(--rail); color: #fff; font-weight: 700; box-shadow: 0 0 0 2px rgba(59,130,246,0.25); }
    .loc-btn.fav-btn { border-color: rgba(245,158,11,0.45); }
    .loc-btn.fav-btn.active { background: #d97706; border-color: var(--requestable); box-shadow: 0 0 0 2px rgba(245,158,11,0.25); }
    .loc-del-x { display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; border-radius: 50%; background: rgba(15,23,42,0.45); color: #e2e8f0; font-size: 0.68rem; margin-left: 2px; }
    .loc-del-x:hover { background: var(--danger); color: #fff; }
    .loc-pop-cnt { font-size: 0.7rem; background: rgba(15,23,42,0.55); padding: 0 6px; border-radius: 999px; color: #fdba74; font-weight: 700; }
    .loc-btn.active .loc-pop-cnt { background: rgba(255,255,255,0.22); color: #fff; }

    .btn-area-search { background: rgba(59,130,246,0.16); border: 1px solid rgba(59,130,246,0.55); color: #93c5fd; border-radius: 999px; padding: 5px 11px; font-size: 0.76rem; font-weight: 700; cursor: pointer; }
    .btn-area-search:hover, .btn-area-search.open { background: rgba(59,130,246,0.28); color: #fff; }
    .btn-add-fav { background: rgba(245,158,11,0.14); border: 1px dashed rgba(245,158,11,0.6); color: #fcd34d; border-radius: 999px; padding: 5px 11px; font-size: 0.76rem; font-weight: 700; cursor: pointer; }
    .btn-add-fav:hover { background: rgba(245,158,11,0.26); color: #fff; }
    .btn-add-fav.is-full { background: rgba(148,163,184,0.12); border-color: #475569; color: #cbd5e1; }

    .loc-row-scope { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding-top: 8px; border-top: 1px solid rgba(51,65,85,0.65); font-size: 0.8rem; }
    .scope-phrase { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; color: #cbd5e1; }
    .scope-origin-badge { display: inline-flex; align-items: center; gap: 4px; background: rgba(59,130,246,0.18); border: 1px solid rgba(59,130,246,0.45); color: #93c5fd; font-weight: 700; padding: 2px 9px; border-radius: 6px; }
    .radius-select, .map-ctrl-select { background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: 6px; padding: 4px 8px; font-size: 0.78rem; }

    /* エリア探索・マイ拠点共通ドロワー */
    .spot-drawer { display: none; flex-direction: column; gap: 9px; background: #131c31; border: 1px solid rgba(59,130,246,0.45); border-radius: 8px; padding: 11px 13px; }
    .spot-drawer.open { display: flex; }
    .spot-drawer.mode-fav { border-color: rgba(245,158,11,0.5); }
    .spot-drawer-row { display: flex; gap: 7px; align-items: center; flex-wrap: wrap; }
    .spot-drawer input, .spot-drawer select { background: var(--bg); color: var(--text); border: 1px solid #475569; border-radius: 6px; padding: 6px 9px; font-size: 0.79rem; }
    .postal-cand-item { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 6px 9px; background: var(--panel); border: 1px solid var(--border); border-radius: 6px; margin-top: 5px; }
    .postal-cand-item:hover { border-color: var(--rail); }

    /* 右側：連動日本地図パネル */
    .map-panel-header { display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap; }
    .map-panel-title { font-size: 0.85rem; font-weight: 700; color: #e2e8f0; display: flex; align-items: center; gap: 5px; }
    .map-header-actions { display: flex; align-items: center; gap: 5px; }
    .map-reset-btn { background: var(--panel); border: 1px solid #475569; color: #cbd5e1; border-radius: 6px; padding: 3px 8px; font-size: 0.73rem; cursor: pointer; }
    .map-reset-btn:hover { border-color: var(--muted); color: #fff; }
    .map-mode-switch { display: inline-flex; background: #070d19; border: 1px solid #475569; border-radius: 6px; padding: 2px; gap: 2px; }
    .map-mode-btn { background: transparent; border: none; color: #94a3b8; border-radius: 4px; padding: 2px 8px; font-size: 0.72rem; font-weight: 700; cursor: pointer; transition: all 0.14s; white-space: nowrap; }
    .map-mode-btn:hover { color: #f8fafc; }
    .map-mode-btn.active { background: var(--rail); color: #fff; }

    .map-viewport-stack { position: relative; width: 100%; flex: 1; min-height: 350px; border: 1px solid var(--panel); border-radius: 8px; overflow: hidden; background: #070d19; transition: min-height 0.2s ease; }
    .cockpit-grid.map-expanded .map-viewport-stack { min-height: 480px; }
    #svg-map-wrap { width: 100%; height: 100%; background: #070d19; overflow: hidden; position: relative; touch-action: none; cursor: grab; user-select: none; }
    #svg-map-wrap:active { cursor: grabbing; }
    #svg-map-wrap svg { width: 100%; height: 100%; display: block; }
    #svg-map-wrap .prefecture { cursor: pointer; stroke: var(--bg); stroke-width: 1.2; transition: opacity 0.15s, filter 0.15s; }
    #svg-map-wrap .prefecture:hover { filter: brightness(1.25); stroke: #fff; stroke-width: 2; }
    #svg-map-wrap .prefecture.selected { stroke: #fff; stroke-width: 2.6; filter: brightness(1.22); }
    #svg-map-wrap .prefecture.has-fav-base { stroke: #fbbf24; stroke-width: 2.2; }
    #svg-map-wrap .prefecture.status-active, #svg-map-wrap .prefecture.status-active path, #svg-map-wrap .prefecture.status-active polygon { fill: var(--active) !important; }
    #svg-map-wrap .prefecture.status-requestable, #svg-map-wrap .prefecture.status-requestable path, #svg-map-wrap .prefecture.status-requestable polygon { fill: var(--requestable) !important; }
    #svg-map-wrap .prefecture.status-rail_only, #svg-map-wrap .prefecture.status-rail_only path, #svg-map-wrap .prefecture.status-rail_only polygon { fill: var(--rail) !important; fill-opacity: 0.55; }
    #svg-map-wrap line, #svg-map-wrap polyline, #svg-map-wrap rect.boundary { stroke: #64748b !important; stroke-dasharray: 4 3; }

    #detail-map-wrap { display: none; width: 100%; height: 100%; position: relative; background: #0b1222; -webkit-touch-callout: none; }
    #detail-map-wrap.active { display: block; }
    .gl-event-pin { width: 28px; height: 34px; cursor: pointer; display: flex; align-items: center; justify-content: center; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.65)); transition: transform 0.12s ease; }
    .gl-event-pin:hover, .gl-event-pin.selected { transform: scale(1.18); z-index: 10; }
    .gl-focus-dot { width: 22px; height: 22px; border-radius: 50%; background: rgba(59,130,246,0.28); border: 2px solid #60a5fa; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    .gl-focus-dot::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #3b82f6; border: 2px solid #fff; }
    .maplibregl-ctrl-attrib { font-size: 9px !important; background: rgba(15,23,42,0.72) !important; color: #94a3b8 !important; }
    .maplibregl-ctrl-attrib a { color: #cbd5e1 !important; }

    /* 詳細地図上の右クリック／長押しコンテキストメニュー */
    .map-ctx-menu { display: none; position: absolute; z-index: 30; min-width: 215px; max-width: 270px; background: rgba(15,23,42,0.97); border: 1px solid #60a5fa; border-radius: 10px; box-shadow: 0 12px 28px rgba(0,0,0,0.75); padding: 8px; color: #f8fafc; backdrop-filter: blur(6px); }
    .map-ctx-menu.open { display: block; animation: fadeSlideIn 0.12s ease-out; }
    .map-ctx-header { font-size: 0.75rem; font-weight: 700; color: #93c5fd; padding: 3px 6px 6px; margin-bottom: 5px; border-bottom: 1px solid rgba(51,65,85,0.85); display: flex; justify-content: space-between; align-items: center; gap: 6px; }
    .map-ctx-place { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .map-ctx-close { background: transparent; border: none; color: #94a3b8; font-size: 0.85rem; cursor: pointer; padding: 2px 5px; line-height: 1; }
    .map-ctx-close:hover { color: #fff; }
    .map-ctx-item { width: 100%; text-align: left; background: transparent; border: none; color: #f8fafc; font-size: 0.8rem; font-weight: 600; padding: 9px 10px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 6px; transition: background 0.12s; }
    .map-ctx-item:hover, .map-ctx-item:active { background: rgba(59,130,246,0.24); }
    .map-ctx-item.fav-act { color: #fde68a; }
    .map-ctx-item.fav-act:hover, .map-ctx-item.fav-act:active { background: rgba(245,158,11,0.22); }
    .map-ctx-sub { font-size: 0.69rem; color: #94a3b8; font-weight: 500; }
    .map-ctx-quick-roles { display: flex; gap: 4px; padding: 4px 6px 2px; flex-wrap: wrap; }
    .map-ctx-role-chip { flex: 1; min-width: 58px; background: rgba(245,158,11,0.16); border: 1px solid rgba(245,158,11,0.45); color: #fde68a; border-radius: 6px; padding: 6px 4px; font-size: 0.72rem; font-weight: 700; cursor: pointer; text-align: center; }
    .map-ctx-role-chip:hover, .map-ctx-role-chip:active { background: #d97706; border-color: #fbbf24; color: #fff; }

    .event-pin-group { cursor: pointer; transition: transform 0.12s ease; }
    .event-pin-group:hover .pin-body, .event-pin-group.selected .pin-body { fill: #fbbf24; stroke: #fff; stroke-width: 2.5; }
    .pin-preview-bar { display: none; position: absolute; left: 8px; right: 8px; bottom: 8px; z-index: 15; background: rgba(15,23,42,0.95); border: 1px solid #f59e0b; border-radius: 8px; padding: 8px 10px; box-shadow: 0 8px 20px rgba(0,0,0,0.65); align-items: center; justify-content: space-between; gap: 8px; }
    .pin-preview-bar.open { display: flex; }
    .map-status-bar { display: flex; justify-content: space-between; align-items: center; gap: 8px; background: #131c31; border: 1px solid var(--border); border-radius: 7px; padding: 6px 10px; font-size: 0.76rem; flex-wrap: wrap; }

    /* 3軸タブ＆ジャンル・検索フィルタ */
    .axis-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    @media (max-width: 720px) { .axis-tabs { grid-template-columns: 1fr; } }
    .axis-tab { background: var(--bg); border: 1px solid var(--border); color: var(--muted); border-radius: 8px; padding: 9px 12px; font-size: 0.88rem; font-weight: 700; cursor: pointer; text-align: center; transition: all 0.15s; }
    .axis-tab:hover { border-color: #64748b; color: var(--text); }
    .axis-tab.active { background: rgba(59,130,246,0.18); border-color: var(--rail); color: #fff; }
    .genre-strip { display: flex; gap: 7px; overflow-x: auto; padding-bottom: 4px; }
    .genre-chip { background: var(--bg); border: 1px solid var(--border); color: #e2e8f0; border-radius: 999px; padding: 5px 12px; font-size: 0.8rem; white-space: nowrap; cursor: pointer; }
    .genre-chip.active { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 700; }
    .search-filter-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .search-filter-row input[type='text'] { flex: 1; min-width: 210px; background: var(--bg); border: 1px solid var(--border); color: #fff; padding: 8px 12px; border-radius: 6px; font-size: 0.84rem; }
    .toggle-pill { display: inline-flex; align-items: center; gap: 5px; background: var(--bg); border: 1px solid var(--border); padding: 6px 10px; border-radius: 6px; font-size: 0.79rem; cursor: pointer; user-select: none; }

    /* 全幅・名刺カードグリッド */
    .list-meta-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 0.82rem; color: var(--muted); flex-wrap: wrap; gap: 8px; }
    .biz-card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 15px; }
    .biz-card {
      --paper-top: #fdfcf9; --paper-bottom: #f3efe6; --card-accent: #0284c7; --card-ink: #1e293b; --card-sub-ink: #475569; --emboss-shadow: rgba(120,108,88,0.34);
      position: relative; display: flex; flex-direction: column; justify-content: space-between; min-height: 196px;
      background: radial-gradient(circle at 16% 12%, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 58%), linear-gradient(155deg, var(--paper-top) 0%, var(--paper-bottom) 100%);
      color: var(--card-ink); border: 1px solid rgba(255,255,255,0.72); border-left: 12px solid var(--card-accent);
      border-radius: 8px; padding: 14px 15px 12px 14px; cursor: pointer; transition: transform 0.16s ease, box-shadow 0.16s ease;
      box-shadow: 0 4px 10px rgba(2,6,23,0.45), 0 1px 2px rgba(2,6,23,0.3), inset 0 1px 0 rgba(255,255,255,0.95); overflow: hidden;
    }
    .biz-card::before {
      content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 0;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.045'/%3E%3C/svg%3E");
    }
    .biz-card:hover { transform: translateY(-3px) rotate(-0.3deg); box-shadow: 0 12px 24px rgba(2,6,23,0.62); }
    .biz-card[data-genre="sweets_bakery"] { --paper-top: #fff8fb; --paper-bottom: #fcecf3; --card-accent: #e11d48; --emboss-shadow: rgba(157,23,77,0.32); }
    .biz-card[data-genre="bussanten"] { --paper-top: #fffaf3; --paper-bottom: #f9eedc; --card-accent: #d97706; --emboss-shadow: rgba(146,64,14,0.34); }
    .biz-card[data-genre="ramen_noodles"] { --paper-top: #fefdf5; --paper-bottom: #f6f0d6; --card-accent: #ca8a04; --emboss-shadow: rgba(133,77,14,0.34); }
    .biz-card[data-genre="beer_garden"] { --paper-top: #f5fcf8; --paper-bottom: #e3f4eb; --card-accent: #059669; --emboss-shadow: rgba(6,95,70,0.32); }
    .biz-card[data-genre="sake_wine"] { --paper-top: #faf8ff; --paper-bottom: #ede8fa; --card-accent: #7c3aed; --emboss-shadow: rgba(91,33,182,0.32); }
    .biz-card[data-genre="meat_gourmet"] { --paper-top: #fff8f7; --paper-bottom: #fbe7e4; --card-accent: #dc2626; --emboss-shadow: rgba(153,27,27,0.32); }
    .biz-card[data-variant="brand_popup"] { border-radius: 4px; border-right: 1px dashed rgba(100,116,139,0.35); }
    .biz-card[data-variant="outdoor_fes"] { border-radius: 14px; }
    .biz-card-emboss {
      position: absolute; right: 12px; bottom: 8px; font-size: 3.15rem; line-height: 1; pointer-events: none; user-select: none; z-index: 0; opacity: 0.38;
      filter: grayscale(0.22) brightness(1.24) contrast(0.72) drop-shadow(-1.8px -1.8px 0.8px rgba(255,255,255,0.98)) drop-shadow(2.2px 2.5px 2.4px var(--emboss-shadow));
      transform: rotate(-6deg);
    }
    .biz-card-header, .biz-card-body, .biz-card-footer { position: relative; z-index: 1; }
    .biz-card-header { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 8px; flex-wrap: wrap; }
    .variant-pill { font-size: 0.68rem; font-weight: 800; letter-spacing: 0.04em; padding: 2px 8px; border-radius: 3px; background: rgba(255,255,255,0.82); border: 1px solid var(--card-accent); color: var(--card-accent); }
    .biz-card-body { margin-bottom: 9px; padding-right: 28px; }
    .biz-card-title { font-size: 0.98rem; font-weight: 800; color: var(--bg); line-height: 1.36; margin-bottom: 5px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .biz-card-venue { font-size: 0.8rem; font-weight: 600; color: var(--border); margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .biz-card-venue .link-btn { color: #0369a1; font-weight: 700; }
    .biz-card-date { font-size: 0.76rem; color: var(--card-sub-ink); font-weight: 500; }
    .biz-card-footer { border-top: 1px solid rgba(15,23,42,0.12); padding-top: 7px; display: flex; flex-direction: column; gap: 5px; }
    .card-open-hint { font-size: 0.72rem; font-weight: 700; color: var(--card-accent); text-align: right; margin-top: 2px; }
    .badges, .brand-tag-row { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
    .badge { font-size: 0.7rem; padding: 1px 6px; border-radius: 4px; font-weight: 700; background: rgba(15,23,42,0.08); border: 1px solid rgba(15,23,42,0.12); color: var(--border); }

    .rubber-stamp { position: absolute; top: 11px; right: 12px; z-index: 2; display: inline-block; padding: 2px 8px; font-size: 0.72rem; font-weight: 900; letter-spacing: 0.12em; color: #c81e1e; border: 2px solid #c81e1e; border-radius: 4px; box-shadow: inset 0 0 0 1px rgba(200,30,30,0.35); background: rgba(255,255,255,0.45); transform: rotate(-7deg); pointer-events: none; }
    .biz-card.is-ongoing .biz-card-header { padding-right: 68px; }
    .biz-card.is-ongoing .biz-card-body { padding-right: 54px; }
    .biz-card.is-last-day { border-color: rgba(217,119,6,0.65); padding-bottom: 0; }
    .biz-card.is-last-day .biz-card-footer { border-top: 1.5px dashed rgba(180,83,9,0.45); padding-bottom: 9px; }
    .last-day-strip { position: relative; z-index: 1; margin: 0 -15px 0 -14px; padding: 5px 14px; background: repeating-linear-gradient(-45deg, #b45309, #b45309 8px, #92400e 8px, #92400e 16px); color: #fef3c7; font-size: 0.74rem; font-weight: 800; display: flex; justify-content: space-between; align-items: center; }

    .badge-ongoing { background: #dc2626; border-color: #b91c1c; color: #fff; }
    .badge-eatin { background: rgba(5,150,105,0.14); color: #065f46; border: 1px solid rgba(5,150,105,0.28); }
    .badge-direct { background: rgba(2,132,199,0.14); color: #075985; border: 1px solid rgba(2,132,199,0.28); }
    .badge-source { background: rgba(168,85,247,0.22); border-color: rgba(168,85,247,0.35); color: #d8b4fe; }
    .dist-pill { font-size: 0.74rem; font-weight: 800; color: #0369a1; background: rgba(255,255,255,0.85); border: 1px solid rgba(3,105,161,0.22); padding: 1px 7px; border-radius: 999px; white-space: nowrap; }
    .brand-tag { font-size: 0.71rem; font-weight: 600; background: rgba(255,255,255,0.88); border: 1px solid rgba(15,23,42,0.2); color: #1e293b; padding: 1px 7px; border-radius: 999px; cursor: pointer; }
    .brand-tag:hover { background: var(--card-accent); border-color: var(--card-accent); color: #fff; }

    /* 詳細ビュー */
    .detail-view-wrap { display: none; animation: fadeSlideIn 0.18s ease-out; }
    .detail-view-wrap.active { display: block; }
    @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    .detail-nav-bar { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; padding-bottom: 14px; margin-bottom: 16px; border-bottom: 1px solid var(--border); }
    .btn-back-list { display: inline-flex; align-items: center; gap: 6px; background: var(--bg); border: 1px solid #475569; color: var(--text); border-radius: 8px; padding: 8px 14px; font-size: 0.84rem; font-weight: 700; cursor: pointer; }
    .btn-back-list:hover { border-color: var(--rail); background: rgba(59,130,246,0.18); }
    .detail-pager { display: flex; align-items: center; gap: 6px; }
    .detail-hero { background: var(--panel-sub); border: 1px solid var(--border); border-radius: 10px; padding: 18px 20px; margin-bottom: 16px; }
    .detail-hero h2 { font-size: 1.28rem; color: var(--text); line-height: 1.4; margin: 6px 0 8px; }
    .detail-body-grid { display: grid; grid-template-columns: 1.25fr 0.95fr; gap: 18px; align-items: start; }
    @media (max-width: 920px) { .detail-body-grid { grid-template-columns: 1fr; } }
    .detail-col-box { background: var(--panel-sub); border: 1px solid var(--border); border-radius: 10px; padding: 16px; }
    .detail-section-title { font-size: 0.9rem; font-weight: 700; color: var(--text); margin-bottom: 12px; display: flex; align-items: center; gap: 6px; }
    .exhibitor-box { background: rgba(30,41,59,0.8); border: 1px solid var(--border); border-radius: 8px; padding: 11px 13px; margin-bottom: 9px; }
    .stop-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 11px; border-radius: 7px; background: rgba(30,41,59,0.72); border: 1px solid var(--border); margin-bottom: 7px; font-size: 0.85rem; }
    .stop-tag-rail, .stop-tag-bus { padding: 2px 7px; border-radius: 4px; font-size: 0.74rem; font-weight: 700; margin-right: 6px; }
    .stop-tag-rail { background: rgba(59,130,246,0.25); color: #93c5fd; }
    .stop-tag-bus { background: rgba(16,185,129,0.25); color: #6ee7b7; }
    .bus-vote-callout { margin-top: 10px; padding: 10px 12px; background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.4); border-radius: 8px; font-size: 0.8rem; color: #fde68a; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }

    #map-tooltip { position: fixed; pointer-events: none; background: rgba(15,23,42,0.96); border: 1px solid #64748b; color: var(--text); padding: 8px 12px; border-radius: 6px; font-size: 0.82rem; z-index: 60; display: none; box-shadow: 0 4px 12px rgba(0,0,0,0.5); }
    .btn-primary { background: var(--rail); color: #fff; border: none; border-radius: 6px; padding: 7px 13px; font-weight: 600; font-size: 0.8rem; cursor: pointer; }
    .btn-secondary { background: var(--border); color: #e2e8f0; border: 1px solid #475569; border-radius: 6px; padding: 6px 11px; font-size: 0.78rem; cursor: pointer; }
    .btn-secondary:disabled { opacity: 0.45; cursor: default; }
    .btn-amber { background: #d97706; color: #fff; border: none; border-radius: 6px; padding: 6px 11px; font-size: 0.78rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .btn-amber:hover:not(:disabled) { background: #b45309; }
    .btn-amber:disabled { opacity: 0.6; cursor: default; }
    .link-btn { color: #38bdf8; text-decoration: none; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
    .link-btn:hover { text-decoration: underline; }

    .ad-slot-banner { margin-top: 16px; padding: 10px 14px; background: rgba(11,18,34,0.7); border: 1px dashed var(--border); border-radius: 8px; text-align: center; font-size: 0.75rem; color: var(--muted); }
    .site-footer { max-width: 1440px; margin: 0 auto 28px; padding: 16px 24px; border-top: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; font-size: 0.8rem; color: var(--muted); }
    .tip-btn { display: inline-flex; align-items: center; gap: 6px; background: rgba(16,185,129,0.14); border: 1px solid rgba(16,185,129,0.45); color: #6ee7b7; padding: 6px 13px; border-radius: 999px; font-weight: 700; font-size: 0.78rem; cursor: pointer; }
    .tip-btn:hover { background: rgba(16,185,129,0.25); color: #fff; }

    .modal-backdrop { display: none; position: fixed; inset: 0; background: rgba(2,6,23,0.78); z-index: 100; align-items: center; justify-content: center; padding: 16px; }
    .modal-backdrop.open { display: flex; }
    .modal-card { background: var(--panel); border: 1px solid #475569; border-radius: 12px; max-width: 560px; width: 100%; padding: 20px 22px; color: var(--text); box-shadow: 0 20px 40px rgba(0,0,0,0.6); max-height: 90vh; overflow-y: auto; }
    .modal-box { background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 11px 13px; margin-top: 10px; font-size: 0.82rem; }
  </style>
  <link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" crossorigin="anonymous" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js" crossorigin="anonymous"></script>
</head>
<body>
  <header>
    <h1>🍽️ 飲食催事・POP-UP＆会場アクセス検索</h1>
    <div class="header-right">
      <div class="legend">
        <span><i class="dot" style="background:var(--active)"></i>バス・鉄道対応</span>
        <span><i class="dot" style="background:var(--requestable)"></i>バスリクエスト受付中</span>
        <span><i class="dot" style="background:var(--rail)"></i>全国鉄道網対応</span>
      </div>
      <button class="rank-pill-btn" id="header-rank-btn" onclick="openMemberModal()">🏅 レギュラー会員 (拠点3枠)</button>
    </div>
  </header>
  <div id="map-tooltip"></div>

  <div class="page-wrap">
    <section class="card">
      <div id="discover-error-banner" class="error-banner"></div>
      <div class="cockpit-grid" id="cockpit-grid">
        <div class="cockpit-left">
          <div class="location-box">
            <div class="loc-row-top">
              <div class="loc-chips-wrap" id="location-chips-bar"></div>
              <div class="loc-action-group">
                <button class="btn-area-search" id="btn-toggle-area-drawer" onclick="openSpotDrawer('search')">📮 郵便番号・駅名でエリア指定</button>
                <button class="btn-add-fav" id="btn-toggle-fav-drawer" onclick="openSpotDrawer('fav')">＋ 拠点を登録 (無料あと3枠)</button>
              </div>
            </div>

            <div class="spot-drawer" id="spot-drawer">
              <div class="spot-drawer-row">
                <span id="spot-drawer-title" style="font-size:0.78rem; color:#93c5fd; font-weight:700;">📮 郵便番号・駅名・地名でエリア指定:</span>
                <select id="fav-preset-label" style="display:none;" onchange="document.getElementById('fav-custom-name').style.display = this.value === 'custom' ? 'inline-block' : 'none'">
                  <option value="自宅">🏠 自宅</option>
                  <option value="職場">💼 職場</option>
                  <option value="よく使う駅">🚉 よく使う駅</option>
                  <option value="custom">✏️ 自由ラベル...</option>
                </select>
                <input type="text" id="fav-custom-name" placeholder="ラベル名（例: 実家）" style="width:120px; display:none;" />
                <input type="text" id="spot-postal-input" placeholder="郵便番号7桁 または 駅名・地名（例: 1858502 / 国分寺駅 / 梅田）" style="flex:1; min-width:220px;" onkeydown="if(event.key==='Enter')searchPostalOrKeyword()" />
                <button class="btn-primary" onclick="searchPostalOrKeyword()">🔍 検索</button>
                <button class="btn-secondary" id="btn-save-current-loc" onclick="saveCurrentLocationDirectly()" style="display:none;">📍 現在の選択地点を登録</button>
                <button class="btn-secondary" onclick="closeSpotDrawer()">閉じる</button>
              </div>
              <div id="postal-search-result" style="display:none;"></div>
            </div>

            <div class="loc-row-scope">
              <div class="scope-phrase">
                <span>探索範囲:</span>
                <span class="scope-origin-badge" id="scope-origin-text">🌏 全国すべて</span>
                <span id="scope-radius-wrap" style="display:none; align-items:center; gap:6px;">
                  <span>から</span>
                  <select id="radius-select" class="radius-select" onchange="runDiscover()" title="拠点からの半径">
                    <option value="5">半径 5km以内</option>
                    <option value="15" selected>半径 15km以内</option>
                    <option value="30">半径 30km以内</option>
                    <option value="100">半径 100km以内</option>
                  </select>
                </span>
              </div>
              <span style="color:var(--muted); font-size:0.75rem;">💡 都道府県・駅・郵便番号を選ぶと地図がその中心へ拡大します</span>
            </div>
          </div>

          <div class="axis-tabs">
            <button class="axis-tab active" id="tab-events" onclick="switchAxis('events')">🍰 ジャンル・催事 (<span id="cnt-events">0</span>)</button>
            <button class="axis-tab" id="tab-venues" onclick="switchAxis('venues')">🏢 会場 (<span id="cnt-venues">0</span>)</button>
            <button class="axis-tab" id="tab-brands" onclick="switchAxis('brands')">🏷️ ブランド (<span id="cnt-brands">0</span>)</button>
          </div>

          <div id="genre-strip" class="genre-strip"></div>

          <div class="search-filter-row">
            <input type="text" id="discover-q" placeholder="店名（ルタオ・うちゅう・一幻等）、メニュー、百貨店名、駅名で検索..." onkeydown="if(event.key==='Enter')runDiscover()" />
            <label class="toggle-pill"><input type="checkbox" id="chk-ongoing" onchange="runDiscover()" /> 本日開催中</label>
            <label class="toggle-pill"><input type="checkbox" id="chk-eatin" onchange="runDiscover()" /> 🍴 イートイン</label>
            <label class="toggle-pill"><input type="checkbox" id="chk-direct" onchange="runDiscover()" /> ☂️ 駅直結</label>
            <button class="btn-primary" style="padding:8px 14px; font-size:0.84rem;" onclick="runDiscover()">検索</button>
          </div>
        </div>

        <div class="cockpit-right">
          <div class="map-panel-header">
            <div class="map-panel-title">
              <span>🗺️ エリアマップ</span>
              <div class="map-mode-switch" role="group" aria-label="地図表示モード切り替え">
                <button type="button" class="map-mode-btn active" id="btn-map-mode-svg" onclick="switchMapMode('svg')">🗾 白地図</button>
                <button type="button" class="map-mode-btn" id="btn-map-mode-detail" onclick="switchMapMode('detail')">🗺️ 詳細地図</button>
              </div>
            </div>
            <div class="map-header-actions">
              <select id="pin-limit-select" class="map-ctrl-select" style="display:none;" onchange="renderEventPinsOnMap()" title="地図上の人気催事ピン表示数">
                <option value="3">📌 上位3件</option>
                <option value="5" selected>📌 上位5件</option>
                <option value="10">📌 上位10件</option>
                <option value="0">📌 非表示</option>
              </select>
              <button class="map-reset-btn" id="btn-reset-zoom" onclick="resetMapToJapan()" style="display:none;">🗾 全国表示</button>
              <button class="map-reset-btn" id="btn-toggle-map-expand" onclick="toggleMapExpand()" title="地図プロットエリアを広く表示">⤢ 拡大</button>
            </div>
          </div>

          <div class="map-viewport-stack" id="map-viewport-stack">
            <div id="svg-map-wrap">白地図を読み込み中...</div>
            <div id="detail-map-wrap"></div>
            <div class="map-ctx-menu" id="map-ctx-menu" role="menu"></div>
            <div class="pin-preview-bar" id="pin-preview-bar"></div>
          </div>

          <div class="map-status-bar">
            <span id="map-selected-status" style="color:#cbd5e1;">🌏 全国表示中（エリアを選択すると中心へ拡大ズームします）</span>
          </div>
        </div>
      </div>
    </section>

    <main class="card" id="main-content-card">
      <div id="discover-list-view">
        <div class="list-meta-bar">
          <span id="list-result-summary">読み込み中...</span>
          <span style="font-size:0.76rem;">💡 カードをクリックすると限定メニュー・会場アクセス詳細画面へ移動します</span>
        </div>
        <div id="discover-list" class="biz-card-grid">読み込み中...</div>
        <div class="ad-slot-banner">SPONSORED / 広告枠（基本機能の無料提供を支えるバナー掲載スペース）</div>
      </div>

      <div id="discover-detail-view" class="detail-view-wrap">
        <div class="detail-nav-bar">
          <button class="btn-back-list" onclick="switchViewMode('list')">← 検索結果一覧に戻る</button>
          <div class="detail-pager">
            <button class="btn-secondary" id="btn-prev-item" onclick="navigateDetailOffset(-1)">‹ 前へ</button>
            <span id="detail-pager-pos" style="font-size:0.78rem; color:var(--muted); padding:0 6px;">1 / 1</span>
            <button class="btn-secondary" id="btn-next-item" onclick="navigateDetailOffset(1)">次へ ›</button>
          </div>
        </div>
        <div id="discover-detail-body"></div>
      </div>
    </main>
  </div>

  <footer class="site-footer">
    <div>個人開発・運営の飲食催事＆交通アクセス検索サービスです。基本機能はすべて無料でご利用いただけます。</div>
    <button class="tip-btn" onclick="openMemberModal()">☕ LINE通知・サーバー維持費をお布施で応援する</button>
  </footer>

  <div class="modal-backdrop" id="member-modal" onclick="if(event.target===this)closeMemberModal()">
    <div class="modal-card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <h3>🏅 会員ランク＆サービス運営について</h3>
        <button class="btn-secondary" onclick="closeMemberModal()">✕</button>
      </div>
      <p style="font-size:0.82rem; color:#cbd5e1;">このサービスは<strong>全員「基本無料」</strong>でご利用いただけます。閲覧やアクセスリクエスト投票に応じて会員ランクが上がります。</p>
      <div class="modal-box">
        <div style="font-weight:700; color:#fde68a; margin-bottom:4px;">現在のステータス: <span id="modal-rank-name">レギュラー会員</span>（アクションPt: <span id="modal-rank-pts">0</span>pt）</div>
        <ul style="padding-left:18px; color:#cbd5e1; line-height:1.6;">
          <li><strong>お気に入り探索拠点（無料3枠）</strong>：「自宅」「職場」「よく使う駅」まで完全無料で登録可能</li>
          <li><strong>ランクアップ特典</strong>：閲覧・アクセス要望投票でランクが上がると、4枠目以降の拠点枠が解放</li>
        </ul>
      </div>
      <div class="modal-box" style="border-color: rgba(16,185,129,0.45);">
        <div style="font-weight:700; color:#6ee7b7; margin-bottom:4px;">☕ 運営維持費・LINE通知コストへのお布施支援</div>
        <p style="color:#cbd5e1; line-height:1.6;">基本機能の運営はバナー広告収益で継続し、LINE通知配信やサーバー維持にかかる実費はお布施（任意チップ）で賄う方針で運営しています。</p>
      </div>
    </div>
  </div>

  <script>
    const PREF_META = {
      '01':{ja:'北海道',lat:43.064,lng:141.347},'02':{ja:'青森県',lat:40.824,lng:140.740},'03':{ja:'岩手県',lat:39.704,lng:141.153},
      '04':{ja:'宮城県',lat:38.269,lng:140.872},'05':{ja:'秋田県',lat:39.719,lng:140.102},'06':{ja:'山形県',lat:38.240,lng:140.363},
      '07':{ja:'福島県',lat:37.750,lng:140.468},'08':{ja:'茨城県',lat:36.342,lng:140.447},'09':{ja:'栃木県',lat:36.566,lng:139.884},
      '10':{ja:'群馬県',lat:36.391,lng:139.060},'11':{ja:'埼玉県',lat:35.857,lng:139.649},'12':{ja:'千葉県',lat:35.605,lng:140.123},
      '13':{ja:'東京都',lat:35.690,lng:139.692},'14':{ja:'神奈川県',lat:35.448,lng:139.643},'15':{ja:'新潟県',lat:37.902,lng:139.023},
      '16':{ja:'富山県',lat:36.695,lng:137.211},'17':{ja:'石川県',lat:36.594,lng:136.626},'18':{ja:'福井県',lat:36.065,lng:136.222},
      '19':{ja:'山梨県',lat:35.664,lng:138.568},'20':{ja:'長野県',lat:36.651,lng:138.181},'21':{ja:'岐阜県',lat:35.391,lng:136.722},
      '22':{ja:'静岡県',lat:34.977,lng:138.383},'23':{ja:'愛知県',lat:35.180,lng:136.907},'24':{ja:'三重県',lat:34.730,lng:136.509},
      '25':{ja:'滋賀県',lat:35.004,lng:135.869},'26':{ja:'京都府',lat:35.021,lng:135.756},'27':{ja:'大阪府',lat:34.686,lng:135.520},
      '28':{ja:'兵庫県',lat:34.691,lng:135.183},'29':{ja:'奈良県',lat:34.685,lng:135.833},'30':{ja:'和歌山県',lat:34.226,lng:135.168},
      '31':{ja:'鳥取県',lat:35.504,lng:134.238},'32':{ja:'島根県',lat:35.472,lng:133.051},'33':{ja:'岡山県',lat:34.662,lng:133.935},
      '34':{ja:'広島県',lat:34.397,lng:132.460},'35':{ja:'山口県',lat:34.186,lng:131.471},'36':{ja:'徳島県',lat:34.066,lng:134.559},
      '37':{ja:'香川県',lat:34.340,lng:134.043},'38':{ja:'愛媛県',lat:33.842,lng:132.766},'39':{ja:'高知県',lat:33.560,lng:133.531},
      '40':{ja:'福岡県',lat:33.606,lng:130.418},'41':{ja:'佐賀県',lat:33.249,lng:130.299},'42':{ja:'長崎県',lat:32.745,lng:129.874},
      '43':{ja:'熊本県',lat:32.790,lng:130.742},'44':{ja:'大分県',lat:33.238,lng:131.613},'45':{ja:'宮崎県',lat:31.911,lng:131.424},
      '46':{ja:'鹿児島県',lat:31.560,lng:130.558},'47':{ja:'沖縄県',lat:26.212,lng:127.681}
    };
    const GENRE_THEME = {
      sweets_bakery: { icon: '🍰', label: 'スイーツ・パン' },
      bussanten: { icon: '🦀', label: '全国物産展' },
      beer_garden: { icon: '🍺', label: 'クラフトビール' },
      sake_wine: { icon: '🍶', label: '日本酒・ワイン' },
      ramen_noodles: { icon: '🍜', label: 'ラーメン・麺類' },
      meat_gourmet: { icon: '🍖', label: '肉グルメ・屋台' }
    };
    const VARIANT_META = {
      department_fair: { label: '🏬 百貨店・施設催事' },
      brand_popup: { label: '✨ 限定POP-UP' },
      outdoor_fes: { label: '🎪 屋外フェス・マルシェ' }
    };
    const MAINLAND_GEO_BOUNDS = {
      '13': { minLng: 138.94, maxLng: 139.92, minLat: 35.50, maxLat: 35.90 },
      '47': { minLng: 127.63, maxLng: 128.34, minLat: 26.07, maxLat: 26.88 },
      '46': { minLng: 130.10, maxLng: 131.20, minLat: 30.99, maxLat: 32.22 },
      '42': { minLng: 129.55, maxLng: 130.40, minLat: 32.55, maxLat: 33.45 }
    };
    const DETAIL_MAP_STYLE = {
      version: 8,
      sources: { openfreemap: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#070d19' } },
        { id: 'water', type: 'fill', source: 'openfreemap', 'source-layer': 'water', paint: { 'fill-color': '#0c192e' } },
        { id: 'landcover-park', type: 'fill', source: 'openfreemap', 'source-layer': 'park', paint: { 'fill-color': '#0f2326', 'fill-opacity': 0.7 } },
        { id: 'landuse-res', type: 'fill', source: 'openfreemap', 'source-layer': 'landuse', paint: { 'fill-color': '#111a2e', 'fill-opacity': 0.55 } },
        { id: 'building', type: 'fill', source: 'openfreemap', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': '#1b2842', 'fill-opacity': 0.7 } },
        { id: 'boundary-pref', type: 'line', source: 'openfreemap', 'source-layer': 'boundary', filter: ['==', ['get', 'admin_level'], 4], paint: { 'line-color': '#475569', 'line-width': 1.2, 'line-dasharray': [3, 2] } },
        { id: 'road-minor', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'tertiary', 'secondary']]], paint: { 'line-color': '#23324d', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 15, 2.4] } },
        { id: 'road-major', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['primary', 'trunk', 'motorway']]], paint: { 'line-color': '#334a6e', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.7, 14, 3.2] } },
        { id: 'railway', type: 'line', source: 'openfreemap', 'source-layer': 'transportation', minzoom: 9, filter: ['==', ['get', 'class'], 'rail'], paint: { 'line-color': '#3b82f6', 'line-opacity': 0.65, 'line-width': 1.4, 'line-dasharray': [2, 2] } },
        {
          id: 'poi-station', type: 'symbol', source: 'openfreemap', 'source-layer': 'poi', minzoom: 11,
          filter: ['in', ['get', 'class'], ['literal', ['railway', 'bus']]],
          layout: { 'text-field': ['coalesce', ['get', 'name:ja'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, 0.6] },
          paint: { 'text-color': '#93c5fd', 'text-halo-color': '#070d19', 'text-halo-width': 1.5 }
        },
        {
          id: 'place-label', type: 'symbol', source: 'openfreemap', 'source-layer': 'place',
          layout: { 'text-field': ['coalesce', ['get', 'name:ja'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 10, 10, 13, 14, 15] },
          paint: { 'text-color': '#e2e8f0', 'text-halo-color': '#070d19', 'text-halo-width': 1.6 }
        }
      ]
    };
    const STORAGE_KEYS = { voted: 'urt_saiji_voted_munis_v1', favs: 'urt_saiji_fav_locs_v1', pts: 'urt_saiji_activity_pts_v1' };
    const FREE_FAV_LIMIT = 3;
    const VENUE_SUFFIX_RE = /(百貨店|本店|店|ビル|パーク|公園|催事場).*$/;

    const state = {
      viewMode: 'list', savedScrollY: 0, axis: 'events', locKey: 'all',
      lat: null, lng: null, locLabel: '🌏 全国すべて', prefCode: '', stationSpotKey: '',
      genreId: 'all', selectedId: null, drawerMode: null,
      data: { events: [], venues: [], brands: [] }, allVenues: [], popularSpots: [], genres: []
    };
    let lastPostalResult = null;
    let coverageMap = new Map();
    let prefEventCounts = new Map();

    const mapCtrl = {
      mode: 'svg', svg: null,
      baseVb: { x: 0, y: 0, w: 1000, h: 1000 }, curVb: { x: 0, y: 0, w: 1000, h: 1000 },
      animId: null, pointers: new Map(), lastPinchDist: 0, dragMoved: false,
      geoCalib: null, selectedPinEventId: null,
      glMap: null, glReady: false, glMarkers: [], glFocusMarker: null, glTempMarker: null,
      ctxTarget: null, longPressTimer: null, longPressStartPt: null,
      lastViewTarget: { type: 'japan', lat: 36.2, lng: 137.9, zoom: 4.3, prefCode: '' }
    };

    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const getStore = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fallback; } catch { return fallback; } };
    const setStore = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
    const shortVenueName = (name) => String(name || '').replace(VENUE_SUFFIX_RE, '') || String(name || '');
    const getActivePrefCode = () => state.prefCode || (state.lat !== null && state.lng !== null ? findNearestPrefCode(state.lat, state.lng) : '');

    function showPinTooltip(e, idx, ev) {
      if (e.pointerType === 'touch') return;
      const tip = $('map-tooltip');
      tip.style.display = 'block';
      tip.style.left = (e.clientX + 14) + 'px';
      tip.style.top = (e.clientY + 14) + 'px';
      tip.innerHTML = '<strong>📌 #' + (idx + 1) + ' ' + esc(ev.title) + '</strong><br/>🏢 ' + esc(ev.venue_name) + '<br/>📅 ' + esc(ev.start_date.slice(5)) + '〜' + esc(ev.end_date.slice(5));
    }
    const hideMapTooltip = () => { $('map-tooltip').style.display = 'none'; };

    /* 会員ランク管理 */
    function getRankInfo() {
      const pts = Number(localStorage.getItem(STORAGE_KEYS.pts) || '0') || 0;
      if (pts >= 50) return { name: '美食マイスター', maxSlots: 5, pts };
      if (pts >= 20) return { name: '催事ハンター', maxSlots: 4, pts };
      if (pts >= 8) return { name: 'グルメ通', maxSlots: 4, pts };
      return { name: 'レギュラー会員', maxSlots: FREE_FAV_LIMIT, pts };
    }
    function addActivityPts(pts) {
      const next = (Number(localStorage.getItem(STORAGE_KEYS.pts) || '0') || 0) + pts;
      try { localStorage.setItem(STORAGE_KEYS.pts, String(next)); } catch {}
      const info = getRankInfo();
      const btn = $('header-rank-btn');
      if (btn) btn.textContent = '🏅 ' + info.name + ' (拠点' + info.maxSlots + '枠)';
    }
    function openMemberModal() {
      const info = getRankInfo();
      $('modal-rank-name').textContent = info.name;
      $('modal-rank-pts').textContent = String(info.pts);
      $('member-modal').classList.add('open');
    }
    const closeMemberModal = () => $('member-modal').classList.remove('open');

    /* エリア探索 ＆ お気に入り拠点 共通ドロワー制御 */
    const getFavLocations = () => Array.isArray(getStore(STORAGE_KEYS.favs, [])) ? getStore(STORAGE_KEYS.favs, []) : [];
    const saveFavLocations = (list) => setStore(STORAGE_KEYS.favs, list);

    function addFavoriteAndActivate(label, lat, lng) {
      const favs = getFavLocations();
      if (favs.length >= getRankInfo().maxSlots) { openMemberModal(); return false; }
      const id = 'fav_' + Date.now();
      favs.push({ id, label, lat: Number(lat), lng: Number(lng) });
      saveFavLocations(favs);
      addActivityPts(2);
      syncFavPrefsOnMap();
      setActiveLocation(id, Number(lat), Number(lng), '★ ' + label);
      return true;
    }

    function openSpotDrawer(mode) {
      const drawer = $('spot-drawer');
      if (state.drawerMode === mode && drawer.classList.contains('open')) { closeSpotDrawer(); return; }
      if (mode === 'fav' && getFavLocations().length >= getRankInfo().maxSlots) { openMemberModal(); return; }
      state.drawerMode = mode;
      drawer.classList.add('open');
      drawer.classList.toggle('mode-fav', mode === 'fav');

      const isFav = mode === 'fav';
      const titleEl = $('spot-drawer-title');
      titleEl.textContent = isFav ? '★ マイ拠点に登録:' : '📮 郵便番号・駅名・地名でエリア指定:';
      titleEl.style.color = isFav ? '#fde68a' : '#93c5fd';
      $('fav-preset-label').style.display = isFav ? 'inline-block' : 'none';
      $('fav-custom-name').style.display = (isFav && $('fav-preset-label').value === 'custom') ? 'inline-block' : 'none';
      $('btn-save-current-loc').style.display = (isFav && state.lat !== null && state.lng !== null) ? 'inline-block' : 'none';
      $('btn-toggle-area-drawer').classList.toggle('open', mode === 'search');
      if (lastPostalResult) renderPostalCandidates();
      $('spot-postal-input').focus();
    }
    function closeSpotDrawer() {
      state.drawerMode = null;
      $('spot-drawer').classList.remove('open');
      $('btn-toggle-area-drawer').classList.remove('open');
    }

    function commitFavoriteLocation(placeName, lat, lng) {
      const preset = $('fav-preset-label').value;
      const role = preset === 'custom' ? ($('fav-custom-name').value.trim() || 'マイ拠点') : preset;
      const label = placeName && placeName !== role ? role + '(' + placeName + ')' : role;
      if (!addFavoriteAndActivate(label, lat, lng)) return;
      $('postal-search-result').style.display = 'none';
      $('spot-postal-input').value = '';
      lastPostalResult = null;
      closeSpotDrawer();
    }
    function saveCurrentLocationDirectly() {
      if (state.lat === null || state.lng === null) return;
      commitFavoriteLocation(state.locLabel.replace(/^[^\s]+\s/, ''), state.lat, state.lng);
    }
    function removeFavoriteLocation(id, ev) {
      if (ev) ev.stopPropagation();
      saveFavLocations(getFavLocations().filter(item => item.id !== id));
      syncFavPrefsOnMap();
      if (state.locKey === id) resetToAllJapan();
      else renderLocationBar();
    }

    async function searchPostalOrKeyword() {
      const raw = $('spot-postal-input').value.trim();
      const box = $('postal-search-result');
      box.style.display = 'block';
      if (!raw) { box.innerHTML = '<span style="color:#fca5a5;">⚠️ 郵便番号または駅名・地名を入力してください</span>'; return; }
      box.innerHTML = '<span style="color:var(--muted);">🔍 地点と周辺の駅・バス停を検索中...</span>';
      try {
        const res = await fetch('/saiji/api/postal?q=' + encodeURIComponent(raw));
        const body = await res.json();
        if (!res.ok) { box.innerHTML = '<span style="color:#fca5a5;">⚠️ ' + esc(body.error || '該当なし') + '</span>'; return; }
        lastPostalResult = body;
        renderPostalCandidates();
      } catch {
        box.innerHTML = '<span style="color:#fca5a5;">⚠️ 通信エラーが発生しました。</span>';
      }
    }

    function renderPostalCandidates() {
      const box = $('postal-search-result');
      if (!lastPostalResult || !box) return;
      const isFav = state.drawerMode === 'fav';
      const btnCls = isFav ? 'btn-amber' : 'btn-primary';
      const actLabel = isFav ? 'この地点で登録' : 'この周辺を表示';
      const stops = Array.isArray(lastPostalResult.nearby_stops) ? lastPostalResult.nearby_stops : [];

      let html = '<div style="font-weight:700; color:#93c5fd; margin-bottom:4px;">' +
        (lastPostalResult.postal_code ? '📮 〒' + esc(lastPostalResult.postal_code) + ' ' : '📍 ') +
        esc(lastPostalResult.area_name) + ' の候補</div>' +
        '<div class="postal-cand-item"><div><strong>📍 ' + esc(lastPostalResult.area_name) + '</strong></div>' +
        '<button class="' + btnCls + '" onclick="applyPostalCandidate(-1)">' + actLabel + '</button></div>';

      stops.slice(0, 5).forEach((s, idx) => {
        const isRail = s.type === 'rail';
        const stopBtnLabel = isFav ? (isRail ? 'この駅で登録' : 'このバス停で登録') : 'この周辺を表示';
        html += '<div class="postal-cand-item"><div><strong>' + (isRail ? '🚉 ' : '🚌 ') + esc(s.name) + '</strong> ' +
          '<span style="color:var(--muted); font-size:0.75rem;">' + esc(s.line_name || '') + '</span></div>' +
          '<button class="' + btnCls + '" onclick="applyPostalCandidate(' + idx + ')">' + stopBtnLabel + '</button></div>';
      });
      box.style.display = 'block';
      box.innerHTML = html;
    }

    function applyPostalCandidate(idx) {
      if (!lastPostalResult) return;
      let name = lastPostalResult.area_name;
      let lat = Number(lastPostalResult.lat);
      let lng = Number(lastPostalResult.lng);
      let icon = lastPostalResult.postal_code ? '📮 ' : '📍 ';
      if (idx >= 0) {
        const stop = (lastPostalResult.nearby_stops || [])[idx];
        if (!stop) return;
        name = stop.name;
        if (Number.isFinite(Number(stop.lat))) lat = Number(stop.lat);
        if (Number.isFinite(Number(stop.lng))) lng = Number(stop.lng);
        icon = stop.type === 'rail' ? '🚉 ' : '🚌 ';
      }
      if (state.drawerMode === 'fav') {
        commitFavoriteLocation(name, lat, lng);
      } else {
        closeSpotDrawer();
        setActiveLocation('search_' + Date.now(), lat, lng, icon + name + '周辺');
      }
    }

    /* ロケーションバー */
    function buildPrefOptionsHtml() {
      return '<option value="">🗾 都道府県: すべて</option>' +
        Object.keys(PREF_META).sort().map(c => '<option value="' + c + '"' + (state.prefCode === c ? ' selected' : '') + '>' + PREF_META[c].ja + '</option>').join('');
    }
    function buildStationOptionsHtml() {
      const seen = new Set();
      const spots = [];
      state.allVenues.filter(v => !state.prefCode || v.pref_code === state.prefCode).forEach(v => {
        const shortName = shortVenueName(v.name);
        const key = v.pref_code + ':' + shortName;
        if (seen.has(key)) return;
        seen.add(key);
        const label = state.prefCode ? (shortName + '周辺') : ((PREF_META[v.pref_code]?.ja || '') + '・' + shortName + '周辺');
        spots.push({ key: v.id, label });
      });
      const placeholder = state.prefCode ? '🚉 ' + PREF_META[state.prefCode].ja + 'の主要会場・駅' : '🚉 主要駅・会場エリア';
      return '<option value="">' + placeholder + '</option>' +
        spots.map(s => '<option value="' + esc(s.key) + '"' + (state.stationSpotKey === s.key ? ' selected' : '') + '>' + esc(s.label) + '</option>').join('');
    }

    function renderLocationBar() {
      const bar = $('location-chips-bar');
      const favs = getFavLocations();
      const rank = getRankInfo();
      const remaining = Math.max(0, rank.maxSlots - favs.length);
      const isAllActive = state.locKey === 'all' && !state.prefCode && !state.stationSpotKey;

      let html =
        '<button class="loc-btn' + (isAllActive ? ' active' : '') + '" onclick="resetToAllJapan()">🌏 全国すべて</button>' +
        '<select id="pref-filter-select" class="inline-select' + (state.prefCode ? ' active' : '') + '" onchange="onPrefDropdownChange(this.value)" title="都道府県を選択">' + buildPrefOptionsHtml() + '</select>' +
        '<select id="station-combo-select" class="inline-select' + (state.stationSpotKey ? ' active' : '') + '" onchange="onStationComboChange(this.value)" title="主要駅・会場周辺で絞り込み">' + buildStationOptionsHtml() + '</select>' +
        '<button class="loc-btn' + (state.locKey === 'gps' ? ' active' : '') + '" onclick="useGpsLocation()">📍 現在地</button>';

      if (favs.length > 0) {
        html += '<span class="loc-group-divider"></span><span class="loc-sub-label">★ マイ拠点:</span>';
        favs.forEach(f => {
          html += '<button class="loc-btn fav-btn' + (state.locKey === f.id ? ' active' : '') + '" data-loc-id="' + esc(f.id) + '" data-lat="' + f.lat + '" data-lng="' + f.lng + '" data-label="★ ' + esc(f.label) + '" onclick="onLocChipClick(this)">' +
            '★ ' + esc(f.label) + '<span class="loc-del-x" title="削除" onclick="removeFavoriteLocation(this.parentElement.dataset.locId, event)">✕</span></button>';
        });
      }
      if (state.popularSpots.length > 0) {
        html += '<span class="loc-group-divider"></span><span class="loc-sub-label">🔥 人気:</span>';
        state.popularSpots.forEach(p => {
          html += '<button class="loc-btn' + (state.locKey === p.key ? ' active' : '') + '" data-loc-id="' + esc(p.key) + '" data-lat="' + p.lat + '" data-lng="' + p.lng + '" data-label="🔥 ' + esc(p.name) + '周辺" onclick="onLocChipClick(this)">' +
            esc(p.name) + ' <span class="loc-pop-cnt">' + p.count + '件</span></button>';
        });
      }
      bar.innerHTML = html;

      const addBtn = $('btn-toggle-fav-drawer');
      if (addBtn) {
        addBtn.classList.toggle('is-full', remaining === 0);
        addBtn.textContent = remaining > 0 ? '＋ 拠点を登録 (無料あと' + remaining + '枠)' : '🏅 拠点枠上限 (' + favs.length + '/' + rank.maxSlots + '枠)';
      }
      $('scope-origin-text').textContent = state.locLabel;
      $('scope-radius-wrap').style.display = (state.lat !== null && state.lng !== null) ? 'inline-flex' : 'none';
    }

    function onLocChipClick(btn) {
      setActiveLocation(btn.dataset.locId, Number(btn.dataset.lat), Number(btn.dataset.lng), btn.dataset.label);
    }

    function resetToAllJapan() {
      Object.assign(state, { locKey: 'all', lat: null, lng: null, prefCode: '', stationSpotKey: '', locLabel: '🌏 全国すべて' });
      resetMapToJapan();
      renderLocationBar();
      if (state.viewMode === 'detail') switchViewMode('list');
      runDiscover();
    }
    function onPrefDropdownChange(prefCode) {
      if (!prefCode) { resetToAllJapan(); return; }
      Object.assign(state, { prefCode, stationSpotKey: '', locKey: 'pref_' + prefCode, lat: null, lng: null, locLabel: '🗾 ' + PREF_META[prefCode].ja + '全域' });
      zoomToPrefecture(prefCode);
      renderLocationBar();
      if (state.viewMode === 'detail') switchViewMode('list');
      runDiscover();
    }
    function onStationComboChange(venueId) {
      if (!venueId) { state.prefCode ? onPrefDropdownChange(state.prefCode) : resetToAllJapan(); return; }
      const v = state.allVenues.find(item => item.id === venueId);
      if (!v) return;
      Object.assign(state, { stationSpotKey: venueId, prefCode: v.pref_code, locKey: 'station_' + venueId, lat: v.lat, lng: v.lng, locLabel: '🚉 ' + shortVenueName(v.name) + '周辺' });
      zoomToLatLng(v.lat, v.lng, v.pref_code, 0.22);
      renderLocationBar();
      if (state.viewMode === 'detail') switchViewMode('list');
      runDiscover();
    }
    function setActiveLocation(key, lat, lng, label) {
      Object.assign(state, { locKey: key, lat, lng, locLabel: label, prefCode: '', stationSpotKey: '' });
      if (lat !== null && lng !== null) zoomToLatLng(lat, lng, findNearestPrefCode(lat, lng), 0.24);
      renderLocationBar();
      if (state.viewMode === 'detail') switchViewMode('list');
      runDiscover();
    }
    function useGpsLocation() {
      if (!navigator.geolocation) { showDiscoverError('お使いのブラウザは位置情報に対応していません。'); return; }
      $('scope-origin-text').textContent = '📍 現在地を取得中...';
      navigator.geolocation.getCurrentPosition(
        (pos) => { showDiscoverError(''); setActiveLocation('gps', pos.coords.latitude, pos.coords.longitude, '📍 現在地周辺'); },
        () => { showDiscoverError('位置情報の取得が許可されませんでした。'); resetToAllJapan(); },
        { timeout: 8000 }
      );
    }
    function findNearestPrefCode(lat, lng) {
      let best = null, minD = Infinity;
      for (const [code, m] of Object.entries(PREF_META)) {
        const d = Math.hypot(m.lat - lat, m.lng - lng);
        if (d < minD) { minD = d; best = code; }
      }
      return best;
    }

    /* 地図ズーム・パン・ピンチ操作 ＆ 人気催事ピン描画 */
    function getMapAspect() {
      const wrap = $('svg-map-wrap');
      return (wrap?.clientWidth || 540) / Math.max(1, wrap?.clientHeight || 350);
    }
    function syncMapContainersOnResize() {
      if (mapCtrl.svg) {
        const cx = mapCtrl.curVb.x + mapCtrl.curVb.w / 2;
        const cy = mapCtrl.curVb.y + mapCtrl.curVb.h / 2;
        setMapViewBox(computeCenteredViewBox(cx, cy, mapCtrl.curVb.w, mapCtrl.curVb.h));
      }
      if (mapCtrl.glMap) mapCtrl.glMap.resize();
    }
    function toggleMapExpand() {
      const grid = $('cockpit-grid');
      const btn = $('btn-toggle-map-expand');
      if (!grid || !btn) return;
      const expanded = grid.classList.toggle('map-expanded');
      btn.textContent = expanded ? '⤡ 標準サイズ' : '⤢ 拡大';
      btn.title = expanded ? '元のレイアウト幅に戻す' : '地図プロットエリアを広く表示';
      setTimeout(syncMapContainersOnResize, 220);
    }
    function computeCenteredViewBox(cx, cy, targetW, targetH) {
      const aspect = getMapAspect();
      let w = Math.max(45, targetW);
      let h = Math.max(45, targetH);
      if (w / h > aspect) h = w / aspect;
      else w = h * aspect;
      return { x: cx - w / 2, y: cy - h / 2, w, h };
    }
    function setMapViewBox(vb) {
      if (!mapCtrl.svg) return;
      mapCtrl.curVb = { ...vb };
      mapCtrl.svg.setAttribute('viewBox', vb.x.toFixed(2) + ' ' + vb.y.toFixed(2) + ' ' + vb.w.toFixed(2) + ' ' + vb.h.toFixed(2));
      updatePinScales();
    }
    function animateMapViewBox(targetVb, duration = 320) {
      if (!mapCtrl.svg) return;
      if (mapCtrl.animId) cancelAnimationFrame(mapCtrl.animId);
      const startVb = { ...mapCtrl.curVb };
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        setMapViewBox({
          x: startVb.x + (targetVb.x - startVb.x) * ease,
          y: startVb.y + (targetVb.y - startVb.y) * ease,
          w: startVb.w + (targetVb.w - startVb.w) * ease,
          h: startVb.h + (targetVb.h - startVb.h) * ease
        });
        if (t < 1) mapCtrl.animId = requestAnimationFrame(step);
      };
      mapCtrl.animId = requestAnimationFrame(step);
    }

    function getElToRootMatrix(el) {
      const rootCtm = mapCtrl.svg?.getCTM();
      const elCtm = el.getCTM();
      return (rootCtm && elCtm) ? rootCtm.inverse().multiply(elCtm) : null;
    }
    function transformBoxToRoot(b, rel) {
      if (!rel) return b;
      const pts = [
        new DOMPoint(b.x, b.y).matrixTransform(rel),
        new DOMPoint(b.x + b.width, b.y).matrixTransform(rel),
        new DOMPoint(b.x, b.y + b.height).matrixTransform(rel),
        new DOMPoint(b.x + b.width, b.y + b.height).matrixTransform(rel)
      ];
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
      return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
    }
    function getRootBBox(el) { return transformBoxToRoot(el.getBBox(), getElToRootMatrix(el)); }

    function extractSubPathBoxes(shapeEl) {
      const rel = getElToRootMatrix(shapeEl);
      const tag = shapeEl.tagName.toLowerCase();
      if (tag === 'polygon' || tag === 'polyline') {
        const nums = (shapeEl.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number).filter(n => Number.isFinite(n));
        if (nums.length >= 4) {
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          for (let i = 0; i + 1 < nums.length; i += 2) {
            const pt = rel ? new DOMPoint(nums[i], nums[i + 1]).matrixTransform(rel) : { x: nums[i], y: nums[i + 1] };
            if (pt.x < minX) minX = pt.x; if (pt.x > maxX) maxX = pt.x;
            if (pt.y < minY) minY = pt.y; if (pt.y > maxY) maxY = pt.y;
          }
          return [{ x: minX, y: minY, width: maxX - minX, height: maxY - minY }];
        }
      }
      if (tag === 'path') {
        const subPaths = (shapeEl.getAttribute('d') || '').split(/(?=[Mm])/).map(s => s.trim()).filter(Boolean);
        if (subPaths.length > 1) {
          const boxes = [];
          const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          shapeEl.parentNode.appendChild(tmp);
          for (const sp of subPaths) {
            tmp.setAttribute('d', sp);
            try { const b = tmp.getBBox(); if (b.width > 0 || b.height > 0) boxes.push(transformBoxToRoot(b, rel)); } catch {}
          }
          tmp.remove();
          if (boxes.length) return boxes;
        }
      }
      return [transformBoxToRoot(shapeEl.getBBox(), rel)];
    }
    function getMainlandBBox(prefEl) {
      const shapes = Array.from(prefEl.querySelectorAll('polygon, path'));
      if (!shapes.length) return getRootBBox(prefEl);
      let bestBox = null, maxArea = -1;
      for (const sh of shapes) {
        for (const rb of extractSubPathBoxes(sh)) {
          const area = rb.width * rb.height;
          if (area > maxArea) { maxArea = area; bestBox = rb; }
        }
      }
      return bestBox || getRootBBox(prefEl);
    }

    function initDetailMapIfNeeded() {
      if (mapCtrl.glMap || typeof maplibregl === 'undefined') return;
      const container = $('detail-map-wrap');
      if (!container) return;
      const t = mapCtrl.lastViewTarget;
      mapCtrl.glMap = new maplibregl.Map({ container, style: DETAIL_MAP_STYLE, center: [t.lng, t.lat], zoom: t.zoom, attributionControl: true });
      mapCtrl.glMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      mapCtrl.glMap.on('load', () => { mapCtrl.glReady = true; syncDetailMapView(false); renderEventPinsOnMap(); });
      mapCtrl.glMap.on('contextmenu', (e) => { if (e.originalEvent) e.originalEvent.preventDefault(); openDetailMapContextMenu(e.point, e.lngLat); });
      mapCtrl.glMap.on('movestart', closeDetailMapContextMenu);
      mapCtrl.glMap.on('click', closeDetailMapContextMenu);

      const cancelLongPress = () => { clearTimeout(mapCtrl.longPressTimer); mapCtrl.longPressTimer = null; };
      container.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) { cancelLongPress(); return; }
        const rect = container.getBoundingClientRect();
        const x = e.touches[0].clientX - rect.left;
        const y = e.touches[0].clientY - rect.top;
        mapCtrl.longPressStartPt = { x, y };
        cancelLongPress();
        mapCtrl.longPressTimer = setTimeout(() => {
          if (!mapCtrl.glMap) return;
          if (navigator.vibrate) { try { navigator.vibrate(25); } catch {} }
          openDetailMapContextMenu({ x, y }, mapCtrl.glMap.unproject([x, y]));
        }, 500);
      }, { passive: true });
      container.addEventListener('touchmove', (e) => {
        if (!mapCtrl.longPressTimer || !mapCtrl.longPressStartPt || e.touches.length !== 1) return;
        const rect = container.getBoundingClientRect();
        const dx = (e.touches[0].clientX - rect.left) - mapCtrl.longPressStartPt.x;
        const dy = (e.touches[0].clientY - rect.top) - mapCtrl.longPressStartPt.y;
        if (Math.hypot(dx, dy) > 10) cancelLongPress();
      }, { passive: true });
      container.addEventListener('touchend', cancelLongPress, { passive: true });
      container.addEventListener('touchcancel', cancelLongPress, { passive: true });
    }

    function resolvePlaceNameAtPoint(point, lngLat) {
      if (mapCtrl.glMap && mapCtrl.glReady) {
        try {
          const features = mapCtrl.glMap.queryRenderedFeatures(
            [[Math.max(0, point.x - 18), Math.max(0, point.y - 18)], [point.x + 18, point.y + 18]],
            { layers: ['poi-station', 'place-label'] }
          );
          for (const f of features) {
            const p = f.properties || {};
            const name = p['name:ja'] || p.name;
            if (name && String(name).trim()) return String(name).trim();
          }
        } catch {}
      }
      const prefCode = findNearestPrefCode(lngLat.lat, lngLat.lng);
      const prefJa = prefCode && PREF_META[prefCode] ? PREF_META[prefCode].ja : '';
      return (prefJa ? prefJa + ' ' : '') + Number(lngLat.lat).toFixed(4) + ', ' + Number(lngLat.lng).toFixed(4);
    }

    function openDetailMapContextMenu(point, lngLat) {
      const menu = $('map-ctx-menu');
      const stack = $('map-viewport-stack');
      if (!menu || !stack || !mapCtrl.glMap) return;
      closePinPreview();
      if (mapCtrl.glTempMarker) { mapCtrl.glTempMarker.remove(); mapCtrl.glTempMarker = null; }

      const lat = Number(lngLat.lat), lng = Number(lngLat.lng);
      const placeName = resolvePlaceNameAtPoint(point, lngLat);
      mapCtrl.ctxTarget = { lat, lng, placeName };

      if (typeof maplibregl !== 'undefined') {
        const dot = document.createElement('div');
        dot.className = 'gl-focus-dot';
        dot.style.borderColor = '#fbbf24';
        dot.style.background = 'rgba(245,158,11,0.32)';
        mapCtrl.glTempMarker = new maplibregl.Marker({ element: dot, anchor: 'center' }).setLngLat([lng, lat]).addTo(mapCtrl.glMap);
      }

      const favs = getFavLocations();
      const remaining = Math.max(0, getRankInfo().maxSlots - favs.length);
      const favHtml = remaining > 0
        ? '<div style="padding:4px 6px 2px; font-size:0.72rem; color:#fde68a; font-weight:700;">★ マイ拠点に登録 (あと' + remaining + '枠):</div>' +
          '<div class="map-ctx-quick-roles">' +
            '<button type="button" class="map-ctx-role-chip" data-role="自宅" onclick="registerCtxFavorite(this.dataset.role)">🏠 自宅</button>' +
            '<button type="button" class="map-ctx-role-chip" data-role="職場" onclick="registerCtxFavorite(this.dataset.role)">💼 職場</button>' +
            '<button type="button" class="map-ctx-role-chip" data-role="よく使う駅" onclick="registerCtxFavorite(this.dataset.role)">🚉 駅</button>' +
          '</div>' +
          '<button type="button" class="map-ctx-item fav-act" data-role="" onclick="registerCtxFavorite(this.dataset.role)"><span>★ 地点名でそのまま登録</span><span class="map-ctx-sub">無料</span></button>'
        : '<button type="button" class="map-ctx-item fav-act" onclick="closeDetailMapContextMenu(); openMemberModal();"><span>🏅 拠点枠の上限です (' + favs.length + '/' + getRankInfo().maxSlots + '枠)</span><span class="map-ctx-sub">枠確認 ›</span></button>';

      menu.innerHTML =
        '<div class="map-ctx-header"><span class="map-ctx-place">📍 ' + esc(placeName) + '</span><button type="button" class="map-ctx-close" onclick="closeDetailMapContextMenu()" aria-label="閉じる">✕</button></div>' +
        favHtml +
        '<button type="button" class="map-ctx-item" onclick="searchCtxLocation()"><span>🔍 この場所の周辺を検索</span><span class="map-ctx-sub">中心移動</span></button>';
      menu.classList.add('open');

      const sw = stack.clientWidth || 320, sh = stack.clientHeight || 350;
      const mw = menu.offsetWidth || 235, mh = menu.offsetHeight || 175;
      menu.style.left = Math.max(8, Math.min(sw - mw - 8, point.x)) + 'px';
      menu.style.top = Math.max(8, Math.min(sh - mh - 8, point.y)) + 'px';
    }
    function closeDetailMapContextMenu() {
      $('map-ctx-menu')?.classList.remove('open');
      if (mapCtrl.glTempMarker) { mapCtrl.glTempMarker.remove(); mapCtrl.glTempMarker = null; }
    }
    function registerCtxFavorite(rolePrefix) {
      const target = mapCtrl.ctxTarget;
      if (!target) return;
      const cleanPlace = target.placeName;
      const label = rolePrefix ? (cleanPlace && !cleanPlace.includes(',') ? rolePrefix + '(' + cleanPlace + ')' : rolePrefix) : (cleanPlace || 'マイ拠点');
      closeDetailMapContextMenu();
      addFavoriteAndActivate(label, target.lat, target.lng);
    }
    function searchCtxLocation() {
      const target = mapCtrl.ctxTarget;
      if (!target) return;
      closeDetailMapContextMenu();
      setActiveLocation('pin_' + Date.now(), target.lat, target.lng, '📍 ' + target.placeName + '周辺');
    }

    function switchMapMode(mode) {
      if (mode !== 'svg' && mode !== 'detail') return;
      mapCtrl.mode = mode;
      const svgWrap = $('svg-map-wrap');
      const detailWrap = $('detail-map-wrap');
      $('btn-map-mode-svg')?.classList.toggle('active', mode === 'svg');
      $('btn-map-mode-detail')?.classList.toggle('active', mode === 'detail');
      closePinPreview();
      closeDetailMapContextMenu();

      if (mode === 'detail') {
        svgWrap.style.display = 'none';
        detailWrap.classList.add('active');
        initDetailMapIfNeeded();
        if (mapCtrl.glMap) { mapCtrl.glMap.resize(); syncDetailMapView(false); renderEventPinsOnMap(); }
      } else {
        detailWrap.classList.remove('active');
        svgWrap.style.display = 'block';
        renderEventPinsOnMap();
      }
      updateMapStatusText(getActivePrefCode());
    }

    function syncDetailMapView(animate = true) {
      if (!mapCtrl.glMap) return;
      const t = mapCtrl.lastViewTarget;
      const opts = { center: [t.lng, t.lat], zoom: t.zoom };
      animate ? mapCtrl.glMap.flyTo({ ...opts, duration: 480 }) : mapCtrl.glMap.jumpTo(opts);
      if (mapCtrl.glFocusMarker) { mapCtrl.glFocusMarker.remove(); mapCtrl.glFocusMarker = null; }
      if (t.type === 'point' && typeof maplibregl !== 'undefined') {
        const el = document.createElement('div');
        el.className = 'gl-focus-dot';
        mapCtrl.glFocusMarker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([t.lng, t.lat]).addTo(mapCtrl.glMap);
      }
    }

    function zoomToPrefecture(prefCode) {
      document.querySelectorAll('#svg-map-wrap .prefecture').forEach(el => el.classList.toggle('selected', el.dataset.prefCode === prefCode));
      const meta = PREF_META[prefCode];
      if (meta) {
        const prefZoom = prefCode === '01' ? 6.4 : (prefCode === '13' || prefCode === '27' ? 9.6 : 8.2);
        mapCtrl.lastViewTarget = { type: 'pref', lat: meta.lat, lng: meta.lng, zoom: prefZoom, prefCode };
      }
      const targetEl = mapCtrl.svg?.querySelector('.prefecture[data-pref-code="' + prefCode + '"]');
      if (targetEl) {
        const bbox = getMainlandBBox(targetEl);
        const pad = Math.max(bbox.width, bbox.height) * 0.28;
        clearFocusMarker();
        animateMapViewBox(computeCenteredViewBox(bbox.x + bbox.width / 2, bbox.y + bbox.height / 2, bbox.width + pad * 2, bbox.height + pad * 2));
      }
      if (mapCtrl.glMap) syncDetailMapView(true);
      $('btn-reset-zoom').style.display = 'inline-block';
      $('pin-limit-select').style.display = 'inline-block';
      closePinPreview();
      updateMapStatusText(prefCode);
    }

    function zoomToLatLng(lat, lng, prefCode, zoomFactor = 0.24) {
      const code = prefCode || findNearestPrefCode(lat, lng);
      document.querySelectorAll('#svg-map-wrap .prefecture').forEach(el => el.classList.toggle('selected', el.dataset.prefCode === code));
      mapCtrl.lastViewTarget = { type: 'point', lat, lng, zoom: zoomFactor <= 0.22 ? 13.0 : 12.2, prefCode: code || '' };

      if (mapCtrl.svg) {
        const pt = projectLatLngToSvg(lat, lng, code);
        if (pt) {
          renderFocusMarker(pt.x, pt.y);
          animateMapViewBox(computeCenteredViewBox(pt.x, pt.y, mapCtrl.baseVb.w * zoomFactor, mapCtrl.baseVb.h * zoomFactor));
        } else if (code) zoomToPrefecture(code);
      }
      if (mapCtrl.glMap) syncDetailMapView(true);
      $('btn-reset-zoom').style.display = 'inline-block';
      $('pin-limit-select').style.display = 'inline-block';
      closePinPreview();
      updateMapStatusText(code);
    }

    function renderFocusMarker(x, y) {
      const layer = mapCtrl.svg?.getElementById('focus-marker-layer');
      if (!layer) return;
      layer.innerHTML = '<g id="focus-origin-marker" data-x="' + x + '" data-y="' + y + '"><circle cx="0" cy="0" r="14" fill="rgba(59,130,246,0.28)" stroke="#60a5fa" stroke-width="2" /><circle cx="0" cy="0" r="5" fill="#3b82f6" stroke="#fff" stroke-width="2" /></g>';
      updatePinScales();
    }
    const clearFocusMarker = () => { const l = mapCtrl.svg?.getElementById('focus-marker-layer'); if (l) l.innerHTML = ''; };

    function resetMapToJapan() {
      document.querySelectorAll('#svg-map-wrap .prefecture').forEach(el => el.classList.remove('selected'));
      mapCtrl.lastViewTarget = { type: 'japan', lat: 36.2, lng: 137.9, zoom: 4.3, prefCode: '' };
      if (mapCtrl.svg) {
        animateMapViewBox(computeCenteredViewBox(mapCtrl.baseVb.x + mapCtrl.baseVb.w / 2, mapCtrl.baseVb.y + mapCtrl.baseVb.h / 2, mapCtrl.baseVb.w, mapCtrl.baseVb.h));
      }
      if (mapCtrl.glMap) syncDetailMapView(true);
      $('btn-reset-zoom').style.display = 'none';
      $('pin-limit-select').style.display = 'none';
      closePinPreview();
      clearEventPinsOnMap();
      clearFocusMarker();
      updateMapStatusText('');
    }

    function updateMapStatusText(prefCode) {
      const statusEl = $('map-selected-status');
      if (!statusEl) return;
      const isDetail = mapCtrl.mode === 'detail';
      const detailTip = isDetail ? ' <span style="color:#93c5fd;">｜💡 地図上の右クリック／長押しで拠点登録</span>' : '';
      if (!prefCode || !PREF_META[prefCode]) {
        statusEl.innerHTML = isDetail ? '🗺️ 詳細地図表示中（右クリック／長押しでマイ拠点に登録できます）' : '🌏 全国表示中（エリアを選択すると中心へ拡大ズームします）';
        return;
      }
      const cov = coverageMap.get(prefCode);
      const evCnt = prefEventCounts.get(prefCode) || 0;
      statusEl.innerHTML = '<strong>' + esc(PREF_META[prefCode].ja) + '</strong>：催事 ' + evCnt + '件' +
        (cov ? '（鉄道 ' + cov.active_rail_stations + '駅 / バス停 ' + cov.active_bus_stops + '箇所）' : '') + detailTip;
    }

    function calibrateGeoProjection() {
      if (!mapCtrl.svg) return;
      const pts = [], prefCenters = {};
      Object.keys(PREF_META).forEach(code => {
        const el = mapCtrl.svg.querySelector('.prefecture[data-pref-code="' + code + '"]');
        if (!el || !PREF_META[code]) return;
        const b = getMainlandBBox(el);
        const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
        prefCenters[code] = { x: cx, y: cy, box: b };
        if (code !== '47') pts.push({ lat: PREF_META[code].lat, lng: PREF_META[code].lng, x: cx, y: cy });
      });
      if (pts.length >= 2) {
        const n = pts.length;
        const meanLng = pts.reduce((s, p) => s + p.lng, 0) / n;
        const meanLat = pts.reduce((s, p) => s + p.lat, 0) / n;
        const meanX = pts.reduce((s, p) => s + p.x, 0) / n;
        const meanY = pts.reduce((s, p) => s + p.y, 0) / n;
        const scaleX = pts.reduce((s, p) => s + (p.lng - meanLng) * (p.x - meanX), 0) / pts.reduce((s, p) => s + Math.pow(p.lng - meanLng, 2), 0);
        const scaleY = pts.reduce((s, p) => s + (p.lat - meanLat) * (p.y - meanY), 0) / pts.reduce((s, p) => s + Math.pow(p.lat - meanLat, 2), 0);
        mapCtrl.geoCalib = { meanLng, meanLat, meanX, meanY, scaleX, scaleY, prefCenters };
      }
    }

    function projectLatLngToSvg(lat, lng, prefCode) {
      if (!mapCtrl.geoCalib) return null;
      const c = mapCtrl.geoCalib;
      const anchorCode = prefCode && c.prefCenters[prefCode] ? prefCode : findNearestPrefCode(lat, lng);
      if (anchorCode && MAINLAND_GEO_BOUNDS[anchorCode] && c.prefCenters[anchorCode]) {
        const gb = MAINLAND_GEO_BOUNDS[anchorCode];
        const box = c.prefCenters[anchorCode].box;
        const nx = Math.max(0.05, Math.min(0.95, (lng - gb.minLng) / (gb.maxLng - gb.minLng)));
        const ny = Math.max(0.05, Math.min(0.95, 1 - (lat - gb.minLat) / (gb.maxLat - gb.minLat)));
        return { x: box.x + box.width * nx, y: box.y + box.height * ny };
      }
      const anchorMeta = anchorCode ? PREF_META[anchorCode] : null;
      const anchorSvg = anchorCode ? c.prefCenters[anchorCode] : null;
      return (anchorMeta && anchorSvg)
        ? { x: anchorSvg.x + (lng - anchorMeta.lng) * c.scaleX, y: anchorSvg.y + (lat - anchorMeta.lat) * c.scaleY }
        : { x: c.meanX + (lng - c.meanLng) * c.scaleX, y: c.meanY + (lat - c.meanLat) * c.scaleY };
    }

    function clearEventPinsOnMap() {
      const layer = mapCtrl.svg?.getElementById('event-pins-layer');
      if (layer) layer.innerHTML = '';
      mapCtrl.glMarkers.forEach(m => m.remove());
      mapCtrl.glMarkers = [];
    }

    function handleEventPinClick(ev, rankNo, checkDrag) {
      if (checkDrag && mapCtrl.dragMoved) return;
      if (window.matchMedia('(pointer: coarse)').matches && mapCtrl.selectedPinEventId !== ev.id) {
        showPinPreview(ev, rankNo);
      } else {
        hideMapTooltip();
        openEventDetail(ev.id);
      }
    }

    function renderEventPinsOnMap() {
      clearEventPinsOnMap();
      const activePref = getActivePrefCode();
      if (!activePref) return;
      const limit = Number($('pin-limit-select')?.value ?? 5);
      if (limit <= 0) return;

      const ranked = (state.data.events || [])
        .filter(ev => (state.lat !== null ? true : ev.pref_code === activePref) && Number.isFinite(ev.lat) && Number.isFinite(ev.lng))
        .map(ev => ({ ev, score: (ev.is_ongoing ? 100 : 0) + (ev.exhibitors?.length || 0) * 10 + (ev.has_eat_in ? 5 : 0) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      const layer = mapCtrl.svg?.getElementById('event-pins-layer');
      if (layer) {
        ranked.forEach(({ ev }, idx) => {
          const pt = projectLatLngToSvg(ev.lat, ev.lng, ev.pref_code);
          if (!pt) return;
          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          g.setAttribute('class', 'event-pin-group' + (mapCtrl.selectedPinEventId === ev.id ? ' selected' : ''));
          g.dataset.x = String(pt.x);
          g.dataset.y = String(pt.y);
          g.dataset.eventId = ev.id;
          g.innerHTML = '<path class="pin-body" d="M0,-24 C-8,-24 -14,-18 -14,-10 C-14,-2 0,10 0,10 C0,10 14,-2 14,-10 C14,-18 8,-24 0,-24 Z" fill="#f97316" stroke="#0f172a" stroke-width="2" /><text x="0" y="-8" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">' + (idx + 1) + '</text>';
          g.addEventListener('mousemove', (e) => showPinTooltip(e, idx, ev));
          g.addEventListener('mouseleave', hideMapTooltip);
          g.addEventListener('click', (e) => { e.stopPropagation(); handleEventPinClick(ev, idx + 1, true); });
          layer.appendChild(g);
        });
        updatePinScales();
      }

      if (mapCtrl.glMap && typeof maplibregl !== 'undefined') {
        ranked.forEach(({ ev }, idx) => {
          const el = document.createElement('div');
          el.className = 'gl-event-pin' + (mapCtrl.selectedPinEventId === ev.id ? ' selected' : '');
          el.dataset.eventId = ev.id;
          el.innerHTML = '<svg width="28" height="34" viewBox="-14 -24 28 34" aria-hidden="true"><path class="pin-body" d="M0,-24 C-8,-24 -14,-18 -14,-10 C-14,-2 0,10 0,10 C0,10 14,-2 14,-10 C14,-18 8,-24 0,-24 Z" fill="' + (mapCtrl.selectedPinEventId === ev.id ? '#fbbf24' : '#f97316') + '" stroke="#0f172a" stroke-width="2" /><text x="0" y="-8" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">' + (idx + 1) + '</text></svg>';
          el.addEventListener('mousemove', (e) => showPinTooltip(e, idx, ev));
          el.addEventListener('mouseleave', hideMapTooltip);
          el.addEventListener('click', (e) => { e.stopPropagation(); handleEventPinClick(ev, idx + 1, false); });
          mapCtrl.glMarkers.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([ev.lng, ev.lat]).addTo(mapCtrl.glMap));
        });
      }
    }

    function updatePinScales() {
      if (!mapCtrl.svg) return;
      const scale = Math.max(0.16, Math.min(1.2, mapCtrl.curVb.w / mapCtrl.baseVb.w)).toFixed(4);
      mapCtrl.svg.querySelectorAll('.event-pin-group').forEach(g => g.setAttribute('transform', 'translate(' + g.dataset.x + ',' + g.dataset.y + ') scale(' + scale + ')'));
      const focusEl = mapCtrl.svg.getElementById('focus-origin-marker');
      if (focusEl) focusEl.setAttribute('transform', 'translate(' + focusEl.dataset.x + ',' + focusEl.dataset.y + ') scale(' + scale + ')');
    }

    function syncPinHighlight(selectedId) {
      mapCtrl.selectedPinEventId = selectedId;
      mapCtrl.svg?.querySelectorAll('.event-pin-group').forEach(g => g.classList.toggle('selected', g.dataset.eventId === selectedId));
      mapCtrl.glMarkers.forEach(m => {
        const el = m.getElement();
        const isSel = el.dataset.eventId === selectedId;
        el.classList.toggle('selected', isSel);
        el.querySelector('.pin-body')?.setAttribute('fill', isSel ? '#fbbf24' : '#f97316');
      });
    }
    function showPinPreview(ev, rankNo) {
      syncPinHighlight(ev.id);
      const bar = $('pin-preview-bar');
      bar.innerHTML =
        '<div style="min-width:0; flex:1;"><div style="font-size:0.78rem; font-weight:800; color:#fde68a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">📌 #' + rankNo + ' ' + esc(ev.title) + '</div>' +
        '<div style="font-size:0.71rem; color:#cbd5e1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">🏢 ' + esc(ev.venue_name) + '（' + esc(ev.start_date.slice(5)) + '〜' + esc(ev.end_date.slice(5)) + '）</div></div>' +
        '<button class="btn-amber" style="padding:4px 9px; font-size:0.73rem;" data-ev-id="' + esc(ev.id) + '" onclick="openEventDetail(this.dataset.evId)">詳細を見る ›</button>';
      bar.classList.add('open');
    }
    function closePinPreview() {
      syncPinHighlight(null);
      $('pin-preview-bar')?.classList.remove('open');
    }

    function bindPanAndPinch() {
      const wrap = $('svg-map-wrap');
      wrap.addEventListener('pointerdown', (e) => {
        if (e.target.closest('#pin-preview-bar')) return;
        mapCtrl.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        mapCtrl.dragMoved = false;
        if (mapCtrl.pointers.size === 2) {
          const [p1, p2] = Array.from(mapCtrl.pointers.values());
          mapCtrl.lastPinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        }
      });
      wrap.addEventListener('pointermove', (e) => {
        if (!mapCtrl.pointers.has(e.pointerId) || !mapCtrl.svg) return;
        const prev = mapCtrl.pointers.get(e.pointerId);
        mapCtrl.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (mapCtrl.pointers.size === 1) {
          const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
          if (Math.hypot(dx, dy) > 4) mapCtrl.dragMoved = true;
          if (!mapCtrl.dragMoved) return;
          setMapViewBox({
            x: mapCtrl.curVb.x - dx * (mapCtrl.curVb.w / wrap.clientWidth),
            y: mapCtrl.curVb.y - dy * (mapCtrl.curVb.h / wrap.clientHeight),
            w: mapCtrl.curVb.w, h: mapCtrl.curVb.h
          });
        } else if (mapCtrl.pointers.size === 2) {
          mapCtrl.dragMoved = true;
          const [p1, p2] = Array.from(mapCtrl.pointers.values());
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          if (mapCtrl.lastPinchDist > 0 && dist > 0) zoomAtScreenPoint(mapCtrl.lastPinchDist / dist, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
          mapCtrl.lastPinchDist = dist;
        }
      });
      const endPtr = (e) => { mapCtrl.pointers.delete(e.pointerId); if (mapCtrl.pointers.size < 2) mapCtrl.lastPinchDist = 0; };
      wrap.addEventListener('pointerup', endPtr);
      wrap.addEventListener('pointercancel', endPtr);
      wrap.addEventListener('wheel', (e) => { e.preventDefault(); zoomAtScreenPoint(e.deltaY > 0 ? 1.15 : 0.87, e.clientX, e.clientY); }, { passive: false });
    }

    function zoomAtScreenPoint(ratio, clientX, clientY) {
      const rect = $('svg-map-wrap').getBoundingClientRect();
      const nx = (clientX - rect.left) / rect.width, ny = (clientY - rect.top) / rect.height;
      const newW = Math.max(45, Math.min(mapCtrl.baseVb.w * 1.2, mapCtrl.curVb.w * ratio));
      const newH = Math.max(45, Math.min(mapCtrl.baseVb.h * 1.2, mapCtrl.curVb.h * ratio));
      setMapViewBox({ x: mapCtrl.curVb.x + (mapCtrl.curVb.w - newW) * nx, y: mapCtrl.curVb.y + (mapCtrl.curVb.h - newH) * ny, w: newW, h: newH });
      $('btn-reset-zoom').style.display = newW < mapCtrl.baseVb.w * 0.92 ? 'inline-block' : 'none';
    }

    function syncFavPrefsOnMap() {
      const favPrefs = new Set(getFavLocations().map(f => findNearestPrefCode(f.lat, f.lng)).filter(Boolean));
      document.querySelectorAll('#svg-map-wrap .prefecture').forEach(el => el.classList.toggle('has-fav-base', favPrefs.has(el.dataset.prefCode)));
    }

    function bindSvgInteractions() {
      mapCtrl.svg = document.querySelector('#svg-map-wrap svg');
      if (!mapCtrl.svg) return;
      mapCtrl.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      const vbAttr = (mapCtrl.svg.getAttribute('viewBox') || '0 0 1000 1000').split(/\s+/).map(Number);
      mapCtrl.baseVb = { x: vbAttr[0] || 0, y: vbAttr[1] || 0, w: vbAttr[2] || 1000, h: vbAttr[3] || 1000 };
      mapCtrl.curVb = computeCenteredViewBox(mapCtrl.baseVb.x + mapCtrl.baseVb.w / 2, mapCtrl.baseVb.y + mapCtrl.baseVb.h / 2, mapCtrl.baseVb.w, mapCtrl.baseVb.h);
      setMapViewBox(mapCtrl.curVb);

      ['focus-marker-layer', 'event-pins-layer'].forEach(id => {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('id', id);
        mapCtrl.svg.appendChild(g);
      });

      document.querySelectorAll('#svg-map-wrap .prefecture').forEach(el => {
        const code = (el.getAttribute('data-code') || '').padStart(2, '0');
        const data = coverageMap.get(code) || { status: 'rail_only', active_rail_stations: 0, active_bus_stops: 0 };
        el.classList.add('status-' + data.status);
        el.dataset.prefCode = code;
        el.addEventListener('click', () => { if (!mapCtrl.dragMoved) { closePinPreview(); onPrefDropdownChange(code); } });
        el.addEventListener('mousemove', (e) => {
          if (e.pointerType === 'touch') return;
          const tip = $('map-tooltip');
          tip.style.display = 'block';
          tip.style.left = (e.clientX + 14) + 'px';
          tip.style.top = (e.clientY + 14) + 'px';
          tip.innerHTML = '<strong>' + esc(PREF_META[code]?.ja || code) + '</strong><br/>鉄道: ' + data.active_rail_stations + '駅 / バス停: ' + data.active_bus_stops + '箇所<br/><span style="color:#fdba74; font-weight:700;">🍽️ 条件一致の催事: ' + (prefEventCounts.get(code) || 0) + '件</span>';
        });
        el.addEventListener('mouseleave', hideMapTooltip);
      });

      calibrateGeoProjection();
      bindPanAndPinch();
      syncFavPrefsOnMap();
      window.addEventListener('resize', syncMapContainersOnResize);
    }

    /* 一覧 ⇄ 詳細ビュー遷移 */
    function switchViewMode(mode, skipHistory = false) {
      state.viewMode = mode;
      const listView = $('discover-list-view');
      const detailView = $('discover-detail-view');
      if (mode === 'detail') {
        state.savedScrollY = window.scrollY;
        listView.style.display = 'none';
        detailView.classList.add('active');
        const top = ($('main-content-card')?.getBoundingClientRect().top || 0) + window.scrollY - 12;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        if (!skipHistory && state.selectedId) {
          try { history.pushState({ viewMode: 'detail', axis: state.axis, id: state.selectedId }, '', '#' + state.axis + '/' + encodeURIComponent(state.selectedId)); } catch {}
        }
      } else {
        detailView.classList.remove('active');
        listView.style.display = 'block';
        if (!skipHistory) {
          try { history.pushState({ viewMode: 'list' }, '', window.location.pathname + window.location.search); } catch {}
        }
        window.scrollTo({ top: state.savedScrollY, behavior: 'auto' });
      }
    }

    const getCurrentAxisItems = () => state.axis === 'venues' ? state.data.venues : (state.axis === 'brands' ? state.data.brands : state.data.events);
    function updateDetailPager() {
      const items = getCurrentAxisItems();
      const idx = items.findIndex(item => item.id === state.selectedId);
      $('detail-pager-pos').textContent = idx < 0 ? '-' : (idx + 1) + ' / ' + items.length;
      $('btn-prev-item').disabled = idx <= 0;
      $('btn-next-item').disabled = idx < 0 || idx >= items.length - 1;
    }
    function navigateDetailOffset(delta) {
      const items = getCurrentAxisItems();
      const nextItem = items[items.findIndex(i => i.id === state.selectedId) + delta];
      if (!nextItem) return;
      if (state.axis === 'venues') openVenueDetail(nextItem.id);
      else if (state.axis === 'brands') openBrandDetail(nextItem.id);
      else openEventDetail(nextItem.id);
    }
    window.addEventListener('popstate', (ev) => {
      const st = ev.state;
      if (st?.viewMode === 'detail' && st.id) {
        state.axis = st.axis || 'events';
        if (state.axis === 'venues') openVenueDetail(st.id, true);
        else if (state.axis === 'brands') openBrandDetail(st.id, true);
        else openEventDetail(st.id, true);
      } else if (state.viewMode === 'detail') switchViewMode('list', true);
    });

    function showDiscoverError(msg) {
      const el = $('discover-error-banner');
      if (el) { el.style.display = msg ? 'block' : 'none'; el.textContent = msg ? '⚠️ ' + msg : ''; }
    }
    function switchAxis(axis, keepDetail = false) {
      state.axis = axis;
      ['events', 'venues', 'brands'].forEach(a => $('tab-' + a).classList.toggle('active', a === axis));
      if (!keepDetail && state.viewMode === 'detail') switchViewMode('list');
      renderDiscoverList();
    }
    function selectGenre(genreId) {
      state.genreId = genreId;
      renderGenreStrip();
      if (state.viewMode === 'detail') switchViewMode('list');
      runDiscover();
    }
    function renderGenreStrip() {
      $('genre-strip').innerHTML = '<button class="genre-chip' + (state.genreId === 'all' ? ' active' : '') + '" data-genre-id="all" onclick="selectGenre(this.dataset.genreId)">🍽️ すべて</button>' +
        state.genres.map(g => '<button class="genre-chip' + (state.genreId === g.id ? ' active' : '') + '" data-genre-id="' + esc(g.id) + '" onclick="selectGenre(this.dataset.genreId)">' + esc(g.icon) + ' ' + esc(g.name) + ' (' + (g.event_count ?? 0) + ')</button>').join('');
    }
    async function loadGenres() {
      try {
        const res = await fetch('/saiji/api/genres');
        if (res.ok) { state.genres = await res.json(); renderGenreStrip(); }
      } catch { showDiscoverError('ジャンルマスタの読み込みに失敗しました。'); }
    }

    async function runDiscover() {
      showDiscoverError('');
      const params = new URLSearchParams();
      if (state.lat !== null && state.lng !== null) {
        params.set('lat', String(state.lat));
        params.set('lng', String(state.lng));
        params.set('radius', $('radius-select').value);
      }
      if (state.prefCode) params.set('pref', state.prefCode);
      if (state.genreId !== 'all') params.set('genre', state.genreId);
      const q = $('discover-q').value.trim();
      if (q) params.set('q', q);
      if ($('chk-ongoing').checked) params.set('ongoing', '1');
      if ($('chk-eatin').checked) params.set('eat_in', '1');
      if ($('chk-direct').checked) params.set('station_direct', '1');

      try {
        const res = await fetch('/saiji/api/discover?' + params.toString());
        const body = await res.json();
        if (!res.ok) { showDiscoverError(body.error || '検索条件が不正です'); return; }
        state.data = body;

        if (!state.allVenues.length && Array.isArray(body.venues) && body.venues.length) state.allVenues = body.venues;
        if (!state.popularSpots.length && Array.isArray(body.events) && body.events.length) {
          const map = new Map();
          body.events.forEach(ev => {
            if (!ev.venue_id || ev.lat == null) return;
            const shortName = shortVenueName(ev.venue_name);
            const cur = map.get(shortName) || { key: 'pop_' + ev.venue_id, name: shortName, lat: Number(ev.lat), lng: Number(ev.lng), count: 0 };
            cur.count += 1;
            map.set(shortName, cur);
          });
          state.popularSpots = Array.from(map.values()).sort((a, b) => b.count - a.count).slice(0, 3);
          renderLocationBar();
        }

        prefEventCounts = new Map();
        (body.events || []).forEach(ev => { if (ev.pref_code) prefEventCounts.set(ev.pref_code, (prefEventCounts.get(ev.pref_code) || 0) + 1); });

        $('cnt-events').textContent = state.data.events.length;
        $('cnt-venues').textContent = state.data.venues.length;
        $('cnt-brands').textContent = state.data.brands.length;
        renderDiscoverList();
        if (getActivePrefCode()) {
          updateMapStatusText(getActivePrefCode());
          renderEventPinsOnMap();
        }
      } catch {
        showDiscoverError('催事データの取得中に通信エラーが発生しました。');
      }
    }

    function renderDiscoverList() {
      const listEl = $('discover-list');
      const summaryEl = $('list-result-summary');
      const todayJst = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);

      if (state.axis === 'events') {
        const items = state.data.events;
        summaryEl.textContent = '🍰 該当する飲食催事・POP-UP：' + items.length + '件';
        if (!items.length) { listEl.innerHTML = '<p style="color:var(--muted);font-size:0.88rem;grid-column:1/-1;">条件に一致する飲食催事が見つかりません。</p>'; return; }
        listEl.innerHTML = items.map(ev => {
          const primaryGenre = ev.category || ev.genres?.[0]?.id || 'bussanten';
          const theme = GENRE_THEME[primaryGenre] || { icon: '🍽️' };
          const variant = ev.venue_type === 'park_outdoor' ? 'outdoor_fes' : (ev.source_type === 'brand_official' || ev.title?.includes('POP-UP') ? 'brand_popup' : 'department_fair');
          const isLastDay = ev.end_date === todayJst;
          const brandTags = (ev.exhibitors || []).slice(0, 3).map(ex => '<span class="brand-tag" data-brand-id="' + esc(ex.brand_id) + '" onclick="event.stopPropagation(); jumpToBrand(this.dataset.brandId)">🏷️ ' + esc(ex.brand_name) + '</span>').join('');
          return '<article class="biz-card' + (ev.is_ongoing ? ' is-ongoing' : '') + (isLastDay ? ' is-last-day' : '') + '" data-genre="' + esc(primaryGenre) + '" data-variant="' + variant + '" data-ev-id="' + esc(ev.id) + '" onclick="openEventDetail(this.dataset.evId)">' +
            (ev.is_ongoing ? '<div class="rubber-stamp">開催中</div>' : '') +
            '<div class="biz-card-emboss">' + theme.icon + '</div>' +
            '<div>' +
              '<div class="biz-card-header"><div class="badges"><span class="variant-pill">' + VARIANT_META[variant].label + '</span></div>' + (ev.distance_km !== null ? '<span class="dist-pill">📍 ' + ev.distance_km.toFixed(1) + 'km</span>' : '') + '</div>' +
              '<div class="biz-card-body">' +
                '<div class="biz-card-title">' + esc(ev.title) + '</div>' +
                '<div class="biz-card-venue">🏢 <span class="link-btn" data-venue-id="' + esc(ev.venue_id) + '" onclick="event.stopPropagation(); jumpToVenue(this.dataset.venueId)">' + esc(ev.venue_name) + '</span>' + (ev.floor_note ? ' / ' + esc(ev.floor_note) : '') + '</div>' +
                '<div class="biz-card-date">📅 ' + esc(ev.start_date.slice(5)) + ' 〜 ' + esc(ev.end_date.slice(5)) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="biz-card-footer">' +
              '<div class="badges">' + (ev.genres || []).map(g => '<span class="badge">' + esc(g.icon) + ' ' + esc(g.name) + '</span>').join('') + (ev.has_eat_in ? '<span class="badge badge-eatin">🍴 イートイン</span>' : '') + (ev.station_direct ? '<span class="badge badge-direct">☂️ 駅直結</span>' : '') + '</div>' +
              (brandTags ? '<div class="brand-tag-row">' + brandTags + '</div>' : '') +
              '<div class="card-open-hint">詳細・最寄り駅を見る →</div>' +
            '</div>' +
            (isLastDay ? '<div class="last-day-strip"><span>本日最終日</span><strong>' + esc(ev.last_day_closing_time || '本日終了') + '</strong></div>' : '') +
          '</article>';
        }).join('');
      } else if (state.axis === 'venues') {
        const items = state.data.venues;
        summaryEl.textContent = '🏢 該当する開催会場：' + items.length + '件';
        if (!items.length) { listEl.innerHTML = '<p style="color:var(--muted);font-size:0.88rem;grid-column:1/-1;">一致する会場が見つかりません。</p>'; return; }
        listEl.innerHTML = items.map(v =>
          '<article class="biz-card" data-genre="bussanten" data-variant="' + (v.venue_type === 'park_outdoor' ? 'outdoor_fes' : 'department_fair') + '" data-venue-id="' + esc(v.id) + '" onclick="openVenueDetail(this.dataset.venueId)">' +
            '<div class="biz-card-emboss">🏢</div>' +
            '<div><div class="biz-card-header"><div class="badges"><span class="variant-pill">🏢 開催会場</span><span class="badge">催事 ' + v.events.length + '件</span></div>' + (v.distance_km !== null ? '<span class="dist-pill">📍 ' + v.distance_km.toFixed(1) + 'km</span>' : '') + '</div>' +
            '<div class="biz-card-body"><div class="biz-card-title">' + esc(v.name) + '</div><div class="biz-card-venue">' + esc(v.address) + '</div></div></div>' +
            '<div class="biz-card-footer"><div class="card-open-hint">会場詳細・アクセスを見る →</div></div>' +
          '</article>'
        ).join('');
      } else {
        const items = state.data.brands;
        summaryEl.textContent = '🏷️ 該当する店舗・ブランド：' + items.length + '件';
        if (!items.length) { listEl.innerHTML = '<p style="color:var(--muted);font-size:0.88rem;grid-column:1/-1;">一致する店舗・ブランドが見つかりません。</p>'; return; }
        listEl.innerHTML = items.map(b => {
          const nearest = b.exhibits[0];
          const primaryGenre = b.primary_genre_id || 'sweets_bakery';
          return '<article class="biz-card' + (nearest?.is_ongoing ? ' is-ongoing' : '') + '" data-genre="' + esc(primaryGenre) + '" data-variant="brand_popup" data-brand-id="' + esc(b.id) + '" onclick="openBrandDetail(this.dataset.brandId)">' +
            (nearest?.is_ongoing ? '<div class="rubber-stamp">出店中</div>' : '') +
            '<div class="biz-card-emboss">' + (GENRE_THEME[primaryGenre]?.icon || '🏷️') + '</div>' +
            '<div><div class="biz-card-header"><div class="badges"><span class="variant-pill">🏷️ 出店ブランド</span></div>' + (nearest?.distance_km != null ? '<span class="dist-pill">📍 ' + nearest.distance_km.toFixed(1) + 'km</span>' : '') + '</div>' +
            '<div class="biz-card-body"><div class="biz-card-title">' + esc(b.name) + '</div><div class="biz-card-date">' + esc(b.summary || '') + '</div></div></div>' +
            '<div class="biz-card-footer"><div class="card-open-hint">出店スケジュールを見る →</div></div>' +
          '</article>';
        }).join('');
      }
    }

    const jumpToEvent = (id) => { switchAxis('events', true); openEventDetail(id); };
    const jumpToVenue = (id) => { switchAxis('venues', true); openVenueDetail(id); };
    const jumpToBrand = (id) => { switchAxis('brands', true); openBrandDetail(id); };

    /* 会場アクセス欄＆バス停未登録時の文脈ワンクリック投票 */
    function renderStopsListHtml(stops, prefCode, muniCode) {
      const hasBus = (stops || []).some(s => s.type === 'bus');
      const canVote = prefCode && muniCode && !hasBus;
      const isVoted = canVote && new Set(getStore(STORAGE_KEYS.voted, [])).has(muniCode);
      const voteCallout = canVote
        ? '<div class="bus-vote-callout"><span>🚌 この会場周辺（2km以内）のバス停データは現在リクエスト受付中です</span>' +
          '<button class="btn-amber" ' + (isVoted ? 'disabled' : '') + ' data-pref="' + esc(prefCode) + '" data-muni="' + esc(muniCode) + '" onclick="voteVenueBusAccess(this, this.dataset.pref, this.dataset.muni)">' +
          (isVoted ? '✓ バスデータ追加リクエスト済' : '🚌 バス路線データ追加を希望する') + '</button></div>'
        : '';

      if (!stops || !stops.length) return '<p style="color:var(--muted); font-size:0.84rem;">半径2km以内に登録された駅・バス停が見つかりませんでした。</p>' + voteCallout;
      return stops.slice(0, 8).map(s => {
        const tag = s.type === 'rail' ? '<span class="stop-tag-rail">鉄道</span>' : '<span class="stop-tag-bus">バス</span>';
        const walkMin = Math.max(1, Math.round((s.distance_km * 1000) / 80));
        return '<div class="stop-row"><div>' + tag + '<strong>' + esc(s.name) + '</strong><div style="font-size:0.76rem;color:var(--muted);margin-top:2px;">' + esc(s.line_name || '') + '</div></div><div style="text-align:right;font-size:0.82rem;white-space:nowrap;">約' + s.distance_km.toFixed(2) + 'km<div style="font-size:0.74rem;color:var(--muted)">徒歩約' + walkMin + '分</div></div></div>';
      }).join('') + voteCallout;
    }

    async function voteVenueBusAccess(btn, prefCode, muniCode) {
      if (btn.disabled) return;
      btn.disabled = true;
      try {
        const res = await fetch('/saiji/api/vote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefCode, muniCode }) });
        if (!res.ok) throw new Error();
        const data = await res.json();
        const voted = new Set(getStore(STORAGE_KEYS.voted, []));
        voted.add(muniCode);
        setStore(STORAGE_KEYS.voted, Array.from(voted));
        addActivityPts(5);
        btn.textContent = '✓ リクエスト済 (' + data.vote_count + '/' + data.threshold + ')';
      } catch { btn.disabled = false; }
    }

    async function openEventDetail(eventId, skipHistory = false) {
      state.selectedId = eventId;
      switchViewMode('detail', skipHistory);
      updateDetailPager();
      addActivityPts(1);
      const bodyEl = $('discover-detail-body');
      bodyEl.innerHTML = '<p style="color:var(--muted); padding:20px 0;">読み込み中...</p>';
      try {
        const res = await fetch('/saiji/api/events/' + encodeURIComponent(eventId) + '?radius=2.0');
        if (!res.ok) { bodyEl.innerHTML = '<p style="color:#f87171;">取得に失敗しました。</p>'; return; }
        const { event: ev, nearest_stops: stops = [] } = await res.json();
        const exList = ev.exhibitors ?? [];
        const exHtml = exList.length ? exList.map(ex =>
          '<div class="exhibitor-box"><div style="display:flex; justify-content:space-between;"><strong style="color:#93c5fd; cursor:pointer;" data-brand-id="' + esc(ex.brand_id) + '" onclick="jumpToBrand(this.dataset.brandId)">' + esc(ex.brand_name) + ' ›</strong><span class="badge badge-source">' + (ex.source_origin === 'both' ? '会場＆店舗公式' : '公式掲載') + '</span></div>' +
          (ex.featured_menu ? '<div style="font-size:0.84rem; color:#fdba74; margin-top:4px;">✨ ' + esc(ex.featured_menu) + '</div>' : '') + '</div>'
        ).join('') : '<p style="color:var(--muted); font-size:0.85rem;">個別出店ブランドはまだ登録されていません。</p>';

        bodyEl.innerHTML =
          '<div class="detail-hero">' +
            '<div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;"><div class="badges">' + (ev.is_ongoing ? '<span class="badge badge-ongoing">開催中</span>' : '') + (ev.station_direct ? '<span class="badge badge-direct">☂️ 駅直結</span>' : '') + '</div>' + (ev.official_url ? '<a class="link-btn" href="' + esc(ev.official_url) + '" target="_blank" rel="noopener noreferrer">公式ページ ↗</a>' : '') + '</div>' +
            '<h2>' + esc(ev.title) + '</h2>' +
            '<div style="font-size:0.86rem; color:#cbd5e1;">🏢 <span class="link-btn" data-venue-id="' + esc(ev.venue_id) + '" onclick="jumpToVenue(this.dataset.venueId)">' + esc(ev.venue_name) + '</span>（' + esc(ev.address) + '）</div>' +
            '<div style="font-size:0.83rem; color:var(--muted); margin-top:3px;">📅 ' + esc(ev.start_date) + ' 〜 ' + esc(ev.end_date) + '</div>' +
          '</div>' +
          '<div class="detail-body-grid">' +
            '<div class="detail-col-box"><div class="detail-section-title">🏷️ 出店ブランド・限定メニュー（' + exList.length + '件）</div>' + exHtml + '</div>' +
            '<div class="detail-col-box"><div class="detail-section-title">🚉 会場の最寄り駅・バス停（半径2km以内）</div>' + renderStopsListHtml(stops, ev.pref_code, ev.muni_code) + '</div>' +
          '</div>';
      } catch { bodyEl.innerHTML = '<p style="color:#f87171;">通信エラーが発生しました。</p>'; }
    }

    async function openVenueDetail(venueId, skipHistory = false) {
      state.selectedId = venueId;
      switchViewMode('detail', skipHistory);
      updateDetailPager();
      const v = state.data.venues.find(item => item.id === venueId) || state.allVenues.find(item => item.id === venueId);
      const bodyEl = $('discover-detail-body');
      if (!v) return;
      bodyEl.innerHTML = '<p style="color:var(--muted); padding:20px 0;">読み込み中...</p>';
      let stops = [];
      try { const r = await fetch('/saiji/api/nearest?lat=' + v.lat + '&lng=' + v.lng + '&radius=2.0'); if (r.ok) stops = await r.json(); } catch {}
      bodyEl.innerHTML =
        '<div class="detail-hero"><h2>' + esc(v.name) + '</h2><div style="font-size:0.86rem; color:#cbd5e1;">' + esc(v.address) + '</div></div>' +
        '<div class="detail-col-box"><div class="detail-section-title">🚉 会場の最寄り駅・バス停（半径2km以内）</div>' + renderStopsListHtml(stops, v.pref_code, v.muni_code) + '</div>';
    }

    function openBrandDetail(brandId, skipHistory = false) {
      state.selectedId = brandId;
      switchViewMode('detail', skipHistory);
      updateDetailPager();
      const b = state.data.brands.find(item => item.id === brandId);
      if (!b) return;
      $('discover-detail-body').innerHTML =
        '<div class="detail-hero"><h2>' + esc(b.name) + '</h2><p style="font-size:0.86rem; color:#e2e8f0;">' + esc(b.summary || '') + '</p></div>' +
        '<div class="detail-col-box"><div class="detail-section-title">📍 出店スケジュール（' + b.exhibits.length + '件）</div>' +
          b.exhibits.map(ex => '<div class="exhibitor-box" style="cursor:pointer;" data-ev-id="' + esc(ex.event_id) + '" onclick="jumpToEvent(this.dataset.evId)"><strong>🏢 ' + esc(ex.venue_name) + ' ›</strong><div style="font-size:0.82rem; color:var(--muted);">' + esc(ex.event_title) + '（' + esc(ex.start_date) + '〜' + esc(ex.end_date) + '）</div></div>').join('') +
        '</div>';
    }

    async function init() {
      addActivityPts(1);
      renderLocationBar();
      await loadGenres();
      await runDiscover();
      renderLocationBar();
      try {
        const [covRes, svgRes] = await Promise.all([
          fetch('/saiji/api/coverage'),
          fetch('https://raw.githubusercontent.com/geolonia/japanese-prefectures/master/map-full.svg')
        ]);
        coverageMap = new Map((await covRes.json()).map(item => [item.pref_code, item]));
        const wrap = $('svg-map-wrap');
        wrap.innerHTML = await svgRes.text();
        wrap.querySelectorAll('title').forEach(t => t.remove());
        bindSvgInteractions();
      } catch {
        $('svg-map-wrap').textContent = '地図の読み込みに失敗しました。';
      }
    }
    init();
  </script>
</body>
</html>`;
}
