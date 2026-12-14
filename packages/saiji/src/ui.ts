import { MUNI_MASTER } from './muni-master';

export function renderSaijiHtml(): string {
  const muniMasterJson = JSON.stringify(MUNI_MASTER);

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>飲食催事・POP-UP＆会場アクセス検索 | urt-lab</title>
  <style>
    :root {
      --bg: #0f172a;
      --panel: #1e293b;
      --panel-sub: #0b1222;
      --border: #334155;
      --text: #f8fafc;
      --muted: #94a3b8;
      --active: #10b981;
      --requestable: #f59e0b;
      --rail: #3b82f6;
      --accent: #f97316;
      --danger: #ef4444;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Yu Gothic', sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    header {
      padding: 14px 24px;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      background: #0b1222;
    }
    header h1 { font-size: 1.15rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
    .legend { display: flex; gap: 14px; font-size: 0.8rem; color: var(--muted); flex-wrap: wrap; }
    .legend span { display: flex; align-items: center; gap: 5px; }
    .dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
    .page-wrap {
      max-width: 1400px;
      margin: 0 auto;
      padding: 18px 24px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
    }
    .error-banner {
      display: none;
      background: rgba(239, 68, 68, 0.16);
      border: 1px solid var(--danger);
      color: #fca5a5;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 0.84rem;
      margin-bottom: 12px;
    }
    .location-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      background: var(--panel-sub);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 14px;
      margin-bottom: 14px;
    }
    .loc-presets { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .loc-btn {
      background: #1e293b;
      color: #cbd5e1;
      border: 1px solid #475569;
      border-radius: 999px;
      padding: 5px 12px;
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.15s;
    }
    .loc-btn:hover { border-color: #94a3b8; color: #fff; }
    .loc-btn.active { background: var(--rail); border-color: var(--rail); color: #fff; font-weight: 700; }
    .radius-select, .pref-select {
      background: #0f172a;
      color: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 5px 8px;
      font-size: 0.8rem;
    }
    .axis-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 14px;
    }
    .axis-tab {
      background: #0f172a;
      border: 1px solid var(--border);
      color: var(--muted);
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
      text-align: center;
      transition: all 0.15s;
    }
    .axis-tab:hover { border-color: #64748b; color: #f8fafc; }
    .axis-tab.active {
      background: rgba(59, 130, 246, 0.18);
      border-color: var(--rail);
      color: #fff;
    }
    .genre-strip {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 6px;
      margin-bottom: 12px;
    }
    .genre-chip {
      background: #0f172a;
      border: 1px solid var(--border);
      color: #e2e8f0;
      border-radius: 999px;
      padding: 6px 13px;
      font-size: 0.82rem;
      white-space: nowrap;
      cursor: pointer;
    }
    .genre-chip.active {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
      font-weight: 700;
    }
    .search-filter-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      align-items: center;
      margin-bottom: 14px;
    }
    .search-filter-row input[type='text'] {
      flex: 1;
      min-width: 220px;
      background: #0f172a;
      border: 1px solid var(--border);
      color: #fff;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 0.85rem;
    }
    .toggle-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #0f172a;
      border: 1px solid var(--border);
      padding: 6px 11px;
      border-radius: 6px;
      font-size: 0.8rem;
      cursor: pointer;
      user-select: none;
    }
    .discover-split {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 16px;
      align-items: start;
    }
    @media (max-width: 920px) {
      .discover-split { grid-template-columns: 1fr; }
      .axis-tabs { grid-template-columns: 1fr; }
    }
    .item-list {
      max-height: 540px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding-right: 2px;
    }
    .item-card {
      background: rgba(15, 23, 42, 0.72);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 12px 14px;
      cursor: pointer;
      transition: border-color 0.15s, background 0.15s;
    }
    .item-card:hover { border-color: #64748b; background: rgba(15, 23, 42, 0.95); }
    .item-card.active { border-color: var(--rail); background: rgba(59, 130, 246, 0.14); }
    .card-top-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 5px;
      flex-wrap: wrap;
    }
    .badges { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; }
    .badge {
      font-size: 0.73rem;
      padding: 2px 7px;
      border-radius: 4px;
      font-weight: 600;
      background: #334155;
      color: #e2e8f0;
    }
    .badge-ongoing { background: rgba(239, 68, 68, 0.25); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.45); }
    .badge-eatin { background: rgba(16, 185, 129, 0.22); color: #6ee7b7; }
    .badge-direct { background: rgba(59, 130, 246, 0.22); color: #93c5fd; }
    .badge-warn { background: rgba(245, 158, 11, 0.22); color: #fcd34d; }
    .badge-source { background: rgba(168, 85, 247, 0.22); color: #d8b4fe; }
    .dist-pill {
      font-size: 0.78rem;
      font-weight: 700;
      color: #38bdf8;
      white-space: nowrap;
    }
    .item-title { font-size: 0.98rem; font-weight: 700; color: #f8fafc; margin-bottom: 4px; }
    .item-sub { font-size: 0.82rem; color: #cbd5e1; margin-bottom: 3px; }
    .item-meta { font-size: 0.78rem; color: var(--muted); }
    .brand-tag-row { display: flex; gap: 5px; flex-wrap: wrap; margin-top: 7px; }
    .brand-tag {
      font-size: 0.74rem;
      background: #1e293b;
      border: 1px solid #475569;
      color: #f1f5f9;
      padding: 2px 8px;
      border-radius: 999px;
      cursor: pointer;
    }
    .brand-tag:hover { border-color: var(--accent); color: #fdba74; }
    .inspector-panel {
      background: var(--panel-sub);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px;
      min-height: 320px;
    }
    .inspector-panel h3 { font-size: 1.04rem; color: #f8fafc; margin-bottom: 6px; }
    .inspector-section { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); }
    .inspector-section-title { font-size: 0.82rem; font-weight: 700; color: #e2e8f0; margin-bottom: 8px; }
    .exhibitor-box {
      background: rgba(30, 41, 59, 0.75);
      border: 1px solid #334155;
      border-radius: 7px;
      padding: 9px 11px;
      margin-bottom: 7px;
    }
    .stop-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding: 7px 10px;
      border-radius: 6px;
      background: rgba(30, 41, 59, 0.65);
      border: 1px solid #1e293b;
      margin-bottom: 6px;
      font-size: 0.83rem;
    }
    .stop-tag-rail { padding: 1px 6px; border-radius: 4px; background: rgba(59,130,246,0.25); color: #93c5fd; font-size: 0.73rem; font-weight: 700; margin-right: 6px; }
    .stop-tag-bus { padding: 1px 6px; border-radius: 4px; background: rgba(16,185,129,0.25); color: #6ee7b7; font-size: 0.73rem; font-weight: 700; margin-right: 6px; }
    .container { display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; }
    @media (max-width: 900px) { .container { grid-template-columns: 1fr; } }
    #svg-map-wrap { width: 100%; aspect-ratio: 4 / 3; background: #0b1222; border: 1px solid var(--border); border-radius: 10px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    #svg-map-wrap svg { width: 100%; height: 100%; display: block; }
    #svg-map-wrap .prefecture { cursor: pointer; stroke: #0f172a; stroke-width: 1.2; transition: opacity 0.15s, filter 0.15s; }
    #svg-map-wrap .prefecture:hover { filter: brightness(1.25); stroke: #ffffff; stroke-width: 2; }
    #svg-map-wrap .prefecture.selected { stroke: #ffffff; stroke-width: 2.5; filter: brightness(1.2); }
    #svg-map-wrap .prefecture.status-active, #svg-map-wrap .prefecture.status-active path, #svg-map-wrap .prefecture.status-active polygon { fill: #10b981 !important; }
    #svg-map-wrap .prefecture.status-requestable, #svg-map-wrap .prefecture.status-requestable path, #svg-map-wrap .prefecture.status-requestable polygon { fill: #f59e0b !important; }
    #svg-map-wrap .prefecture.status-rail_only, #svg-map-wrap .prefecture.status-rail_only path, #svg-map-wrap .prefecture.status-rail_only polygon { fill: #3b82f6 !important; fill-opacity: 0.55; }
    #svg-map-wrap line, #svg-map-wrap polyline, #svg-map-wrap rect.boundary { stroke: #64748b !important; stroke-dasharray: 4 3; }
    #map-tooltip { position: fixed; pointer-events: none; background: rgba(15,23,42,0.95); border: 1px solid #64748b; color: #f8fafc; padding: 8px 12px; border-radius: 6px; font-size: 0.85rem; z-index: 50; display: none; box-shadow: 0 4px 12px rgba(0,0,0,0.5); }
    .en-sub { color: var(--muted); font-weight: 400; font-size: 0.8em; }
    .detail-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--border); gap: 8px; flex-wrap: wrap; }
    .detail-controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .sep-control { display: inline-flex; align-items: center; gap: 4px; font-size: 0.75rem; color: var(--muted); }
    .sep-control select { background: #0f172a; color: #e2e8f0; border: 1px solid var(--border); border-radius: 4px; padding: 2px 6px; font-size: 0.75rem; cursor: pointer; }
    .muni-list { max-height: 480px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
    .muni-item { background: rgba(15,23,42,0.6); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .muni-title { font-size: 0.95rem; font-weight: 700; color: #f8fafc; }
    .ward-sep { color: var(--muted); font-weight: 400; margin: 0 5px; font-size: 0.9em; }
    .ward-sep-tight { color: var(--muted); font-weight: 400; margin: 0 1px; }
    .muni-meta { font-size: 0.8rem; color: var(--muted); margin-top: 2px; }
    .btn-vote { background: #334155; color: #fff; border: 1px solid #475569; border-radius: 6px; padding: 6px 10px; font-size: 0.78rem; cursor: pointer; white-space: nowrap; }
    .btn-vote:hover:not(:disabled) { background: var(--requestable); color: #0f172a; border-color: var(--requestable); }
    .btn-vote:disabled { opacity: 0.55; cursor: default; }
    .btn-primary { background: var(--rail); color: #fff; border: none; border-radius: 6px; padding: 8px 14px; font-weight: 600; cursor: pointer; }
    .link-btn { color: #38bdf8; text-decoration: none; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
    .link-btn:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <header>
    <h1>🍽️ 飲食催事・POP-UP＆会場アクセス検索</h1>
    <div class="legend">
      <span><i class="dot" style="background:var(--active)"></i>バス・鉄道対応</span>
      <span><i class="dot" style="background:var(--requestable)"></i>バスリクエスト受付中</span>
      <span><i class="dot" style="background:var(--rail)"></i>全国鉄道網対応</span>
    </div>
  </header>
  <div id="map-tooltip"></div>
  <div class="page-wrap">
    <section class="card">
      <div id="discover-error-banner" class="error-banner"></div>
      <div class="location-bar">
        <div class="loc-presets">
          <span style="font-size:0.8rem; color:var(--muted); font-weight:700;">探索拠点:</span>
          <button class="loc-btn" id="loc-gps" onclick="useGpsLocation()">📍 現在地 (GPS)</button>
          <button class="loc-btn active" id="loc-all" onclick="setPresetLocation('all', null, null, '全国（距離制限なし）')">🌏 全国すべて</button>
          <button class="loc-btn" id="loc-shinjuku" onclick="setPresetLocation('shinjuku', 35.6909, 139.7003, '新宿駅周辺')">🚉 新宿駅</button>
          <button class="loc-btn" id="loc-umeda" onclick="setPresetLocation('umeda', 34.7025, 135.4959, '梅田・大阪駅周辺')">🚉 梅田・大阪駅</button>
          <button class="loc-btn" id="loc-yokohama" onclick="setPresetLocation('yokohama', 35.4658, 139.6223, '横浜駅周辺')">🚉 横浜駅</button>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span id="active-loc-label" style="font-size:0.8rem; color:#93c5fd;">基準: 全国すべて</span>
          <select id="pref-filter-select" class="pref-select" onchange="runDiscover()" title="都道府県で絞り込み">
            <option value="">都道府県: すべて</option>
          </select>
          <select id="radius-select" class="radius-select" onchange="runDiscover()" title="拠点からの半径">
            <option value="5">半径 5km以内</option>
            <option value="15" selected>半径 15km以内</option>
            <option value="30">半径 30km以内</option>
            <option value="100">半径 100km以内</option>
          </select>
        </div>
      </div>
      <div class="axis-tabs">
        <button class="axis-tab active" id="tab-events" onclick="switchAxis('events')">🍰 ジャンル・催事から探す (<span id="cnt-events">0</span>)</button>
        <button class="axis-tab" id="tab-venues" onclick="switchAxis('venues')">🏢 会場（百貨店・公園）から探す (<span id="cnt-venues">0</span>)</button>
        <button class="axis-tab" id="tab-brands" onclick="switchAxis('brands')">🏷️ 店舗・ブランドから探す (<span id="cnt-brands">0</span>)</button>
      </div>
      <div id="genre-strip" class="genre-strip"></div>
      <div class="search-filter-row">
        <input type="text" id="discover-q" placeholder="店名（ルタオ・うちゅう・一幻等）、メニュー、百貨店名、駅名で横断検索..." onkeydown="if(event.key==='Enter')runDiscover()" />
        <label class="toggle-pill"><input type="checkbox" id="chk-ongoing" onchange="runDiscover()" /> 🔥 本日開催中のみ</label>
        <label class="toggle-pill"><input type="checkbox" id="chk-eatin" onchange="runDiscover()" /> 🍴 イートインあり</label>
        <label class="toggle-pill"><input type="checkbox" id="chk-direct" onchange="runDiscover()" /> ☂️ 駅直結・屋内</label>
        <button class="btn-primary" onclick="runDiscover()">検索</button>
      </div>
      <div class="discover-split">
        <div id="discover-list" class="item-list">読み込み中...</div>
        <div id="discover-inspector" class="inspector-panel">
          <p style="color:var(--muted); font-size:0.9rem;">左の一覧から催事・会場・ブランドを選択すると、出店限定メニューや会場の最寄り駅・バス停が表示されます。</p>
        </div>
      </div>
    </section>
    <main class="container">
      <section class="card">
        <h2 style="font-size:0.98rem; margin-bottom:12px;">全国交通データ対応マップ（都道府県クリックでエリア・催事を連動表示）</h2>
        <div id="svg-map-wrap">白地図を読み込み中...</div>
      </section>
      <section class="card">
        <div class="detail-header">
          <h2 id="detail-title" style="font-size:0.98rem; margin:0;">都道府県を選択してください</h2>
          <div class="detail-controls">
            <span id="detail-summary" style="font-size:0.78rem; color:var(--muted);"></span>
            <label class="sep-control" title="政令指定都市の市名と区名の区切り表示を変更">
              <span>区切り:</span>
              <select id="ward-sep-select" onchange="changeWardSeparator(this.value)">
                <option value="chevron">›（大阪市 › 中央区）</option>
                <option value="triangle">▸（大阪市 ▸ 中央区）</option>
                <option value="dot">・（大阪市・中央区）</option>
                <option value="slash">/（大阪市 / 中央区）</option>
                <option value="none">なし（大阪市中央区）</option>
              </select>
            </label>
          </div>
        </div>
        <div id="muni-list" class="muni-list">
          <p style="color:var(--muted); font-size:0.9rem;">左の日本地図から都道府県をクリックすると、市区町村ごとの登録駅数・バス停数と対応リクエスト状況が表示されます。</p>
        </div>
      </section>
    </main>
  </div>
  <script>
    const PREF_META = {
      '01':{ja:'北海道',en:'Hokkaido'},'02':{ja:'青森県',en:'Aomori'},'03':{ja:'岩手県',en:'Iwate'},
      '04':{ja:'宮城県',en:'Miyagi'},'05':{ja:'秋田県',en:'Akita'},'06':{ja:'山形県',en:'Yamagata'},
      '07':{ja:'福島県',en:'Fukushima'},'08':{ja:'茨城県',en:'Ibaraki'},'09':{ja:'栃木県',en:'Tochigi'},
      '10':{ja:'群馬県',en:'Gunma'},'11':{ja:'埼玉県',en:'Saitama'},'12':{ja:'千葉県',en:'Chiba'},
      '13':{ja:'東京都',en:'Tokyo'},'14':{ja:'神奈川県',en:'Kanagawa'},'15':{ja:'新潟県',en:'Niigata'},
      '16':{ja:'富山県',en:'Toyama'},'17':{ja:'石川県',en:'Ishikawa'},'18':{ja:'福井県',en:'Fukui'},
      '19':{ja:'山梨県',en:'Yamanashi'},'20':{ja:'長野県',en:'Nagano'},'21':{ja:'岐阜県',en:'Gifu'},
      '22':{ja:'静岡県',en:'Shizuoka'},'23':{ja:'愛知県',en:'Aichi'},'24':{ja:'三重県',en:'Mie'},
      '25':{ja:'滋賀県',en:'Shiga'},'26':{ja:'京都府',en:'Kyoto'},'27':{ja:'大阪府',en:'Osaka'},
      '28':{ja:'兵庫県',en:'Hyogo'},'29':{ja:'奈良県',en:'Nara'},'30':{ja:'和歌山県',en:'Wakayama'},
      '31':{ja:'鳥取県',en:'Tottori'},'32':{ja:'島根県',en:'Shimane'},'33':{ja:'岡山県',en:'Okayama'},
      '34':{ja:'広島県',en:'Hiroshima'},'35':{ja:'山口県',en:'Yamaguchi'},'36':{ja:'徳島県',en:'Tokushima'},
      '37':{ja:'香川県',en:'Kagawa'},'38':{ja:'愛媛県',en:'Ehime'},'39':{ja:'高知県',en:'Kochi'},
      '40':{ja:'福岡県',en:'Fukuoka'},'41':{ja:'佐賀県',en:'Saga'},'42':{ja:'長崎県',en:'Nagasaki'},
      '43':{ja:'熊本県',en:'Kumamoto'},'44':{ja:'大分県',en:'Oita'},'45':{ja:'宮崎県',en:'Miyazaki'},
      '46':{ja:'鹿児島県',en:'Kagoshima'},'47':{ja:'沖縄県',en:'Okinawa'}
    };
    const MUNI_MASTER = ${muniMasterJson};
    const VOTED_STORAGE_KEY = 'urt_saiji_voted_munis_v1';
    const WARD_SEP_STORAGE_KEY = 'urt_saiji_ward_sep_v1';

    let state = {
      axis: 'events',
      lat: null,
      lng: null,
      locLabel: '全国すべて',
      genreId: 'all',
      selectedId: null,
      data: { events: [], venues: [], brands: [] },
      genres: []
    };
    let coverageMap = new Map();
    let selectedPref = null;
    let currentEnrichedMunis = [];
    let wardSepMode = 'chevron';

    function esc(s) {
      return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function showDiscoverError(msg) {
      const el = document.getElementById('discover-error-banner');
      if (!el) return;
      if (!msg) {
        el.style.display = 'none';
        el.textContent = '';
      } else {
        el.style.display = 'block';
        el.textContent = '⚠️ ' + msg;
      }
    }

    function populatePrefFilter() {
      const sel = document.getElementById('pref-filter-select');
      if (!sel) return;
      Object.keys(PREF_META).sort().forEach(code => {
        const opt = document.createElement('option');
        opt.value = code;
        opt.textContent = PREF_META[code].ja;
        sel.appendChild(opt);
      });
    }

    function setPresetLocation(key, lat, lng, label) {
      state.lat = lat;
      state.lng = lng;
      state.locLabel = label;
      document.querySelectorAll('.loc-btn').forEach(b => b.classList.remove('active'));
      const btn = document.getElementById('loc-' + key);
      if (btn) btn.classList.add('active');
      document.getElementById('active-loc-label').textContent = '基準: ' + label;
      runDiscover();
    }

    function useGpsLocation() {
      if (!navigator.geolocation) {
        showDiscoverError('お使いのブラウザは位置情報に対応していません。駅ボタンから選択してください。');
        return;
      }
      document.getElementById('active-loc-label').textContent = '現在地を取得中...';
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          showDiscoverError('');
          setPresetLocation('gps', pos.coords.latitude, pos.coords.longitude, '現在地周辺');
        },
        () => {
          showDiscoverError('位置情報の取得が許可されませんでした。駅ボタンまたは都道府県から選択できます。');
          setPresetLocation('all', null, null, '全国すべて');
        },
        { timeout: 8000 }
      );
    }

    function switchAxis(axis, keepSelection = false) {
      state.axis = axis;
      if (!keepSelection) state.selectedId = null;
      ['events', 'venues', 'brands'].forEach(a => {
        document.getElementById('tab-' + a).classList.toggle('active', a === axis);
      });
      renderDiscoverList();
    }

    function selectGenre(genreId) {
      state.genreId = genreId;
      state.selectedId = null;
      renderGenreStrip();
      runDiscover();
    }

    function renderGenreStrip() {
      const el = document.getElementById('genre-strip');
      const allChip = '<button class="genre-chip' + (state.genreId === 'all' ? ' active' : '') + '" onclick="selectGenre(\\'all\\')">🍽️ すべて</button>';
      const chips = state.genres.map(g =>
        '<button class="genre-chip' + (state.genreId === g.id ? ' active' : '') + '" onclick="selectGenre(\\'' + esc(g.id) + '\\')">' +
          esc(g.icon) + ' ' + esc(g.name) + ' (' + (g.event_count ?? 0) + ')' +
        '</button>'
      ).join('');
      el.innerHTML = allChip + chips;
    }

    async function loadGenres() {
      try {
        const res = await fetch('/saiji/api/genres');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        state.genres = await res.json();
        renderGenreStrip();
      } catch (err) {
        console.error('Failed to load genres:', err);
        showDiscoverError('ジャンルマスタの読み込みに失敗しました。D1マイグレーション 0006 が適用されているか確認してください。');
      }
    }

    async function runDiscover() {
      showDiscoverError('');
      const params = new URLSearchParams();
      if (state.lat !== null && state.lng !== null) {
        params.set('lat', String(state.lat));
        params.set('lng', String(state.lng));
        params.set('radius', document.getElementById('radius-select').value);
      }
      const prefVal = document.getElementById('pref-filter-select').value;
      if (prefVal) params.set('pref', prefVal);
      if (state.genreId && state.genreId !== 'all') params.set('genre', state.genreId);
      const q = document.getElementById('discover-q').value.trim();
      if (q) params.set('q', q);
      if (document.getElementById('chk-ongoing').checked) params.set('ongoing', '1');
      if (document.getElementById('chk-eatin').checked) params.set('eat_in', '1');
      if (document.getElementById('chk-direct').checked) params.set('station_direct', '1');

      try {
        const res = await fetch('/saiji/api/discover?' + params.toString());
        const body = await res.json();
        if (!res.ok) {
          showDiscoverError(body.error || '検索条件が不正です');
          return;
        }
        state.data = body;
        document.getElementById('cnt-events').textContent = state.data.events.length;
        document.getElementById('cnt-venues').textContent = state.data.venues.length;
        document.getElementById('cnt-brands').textContent = state.data.brands.length;
        renderDiscoverList();
      } catch (err) {
        console.error('Discover failed:', err);
        showDiscoverError('催事データの取得中に通信エラーが発生しました。');
      }
    }

    function renderDiscoverList() {
      const listEl = document.getElementById('discover-list');
      if (state.axis === 'events') {
        const items = state.data.events;
        if (!items.length) {
          listEl.innerHTML = '<p style="color:var(--muted);font-size:0.88rem;">条件に一致する飲食催事が見つかりません。探索拠点を「全国すべて」にするか半径を広げてください。</p>';
          return;
        }
        listEl.innerHTML = items.map(ev => {
          const ongoingBadge = ev.is_ongoing ? '<span class="badge badge-ongoing">🔥 開催中</span>' : '';
          const genreBadges = ev.genres.map(g => '<span class="badge">' + esc(g.icon) + ' ' + esc(g.name) + '</span>').join('');
          const eatinBadge = ev.has_eat_in ? '<span class="badge badge-eatin">🍴 イートイン</span>' : '';
          const directBadge = ev.station_direct ? '<span class="badge badge-direct">☂️ 駅直結</span>' : '';
          const lastDayBadge = ev.last_day_closing_time ? '<span class="badge badge-warn">⚠️ 最終日' + esc(ev.last_day_closing_time) + '閉場</span>' : '';
          const distHtml = ev.distance_km !== null ? '<span class="dist-pill">📍 ' + ev.distance_km.toFixed(1) + 'km</span>' : '';
          const brandTags = ev.exhibitors.map(ex =>
            '<span class="brand-tag" onclick="event.stopPropagation(); jumpToBrand(\\'' + esc(ex.brand_id) + '\\')">🏷️ ' + esc(ex.brand_name) + '</span>'
          ).join('');
          const activeCls = state.selectedId === ev.id ? ' active' : '';
          return '<div class="item-card' + activeCls + '" data-id="' + esc(ev.id) + '" onclick="inspectEvent(\\'' + esc(ev.id) + '\\')">' +
            '<div class="card-top-row"><div class="badges">' + ongoingBadge + genreBadges + eatinBadge + directBadge + lastDayBadge + '</div>' + distHtml + '</div>' +
            '<div class="item-title">' + esc(ev.title) + '</div>' +
            '<div class="item-sub">🏢 <span class="link-btn" onclick="event.stopPropagation(); jumpToVenue(\\'' + esc(ev.venue_id) + '\\')">' + esc(ev.venue_name) + '</span>' + (ev.floor_note ? '（' + esc(ev.floor_note) + '）' : '') + '</div>' +
            '<div class="item-meta">📅 ' + esc(ev.start_date) + ' 〜 ' + esc(ev.end_date) + (ev.regular_hours ? ' / ' + esc(ev.regular_hours) : '') + '</div>' +
            (brandTags ? '<div class="brand-tag-row">' + brandTags + '</div>' : '') +
          '</div>';
        }).join('');
        const targetId = items.some(i => i.id === state.selectedId) ? state.selectedId : items[0].id;
        inspectEvent(targetId);
      } else if (state.axis === 'venues') {
        const items = state.data.venues;
        if (!items.length) {
          listEl.innerHTML = '<p style="color:var(--muted);font-size:0.88rem;">近傍に一致する会場が見つかりません。</p>';
          return;
        }
        listEl.innerHTML = items.map(v => {
          const distHtml = v.distance_km !== null ? '<span class="dist-pill">📍 ' + v.distance_km.toFixed(1) + 'km</span>' : '';
          const directBadge = v.station_direct ? '<span class="badge badge-direct">☂️ 駅直結</span>' : '';
          const activeCls = state.selectedId === v.id ? ' active' : '';
          const evChips = v.events.map(e => {
            const icon = (e.genre_icons && e.genre_icons[0]) ? e.genre_icons[0] : '🎪';
            return '<span class="brand-tag" onclick="event.stopPropagation(); jumpToEvent(\\'' + esc(e.id) + '\\')">' + icon + ' ' + esc(e.title) + '（〜' + esc(e.end_date.slice(5)) + '）</span>';
          }).join('');
          return '<div class="item-card' + activeCls + '" data-id="' + esc(v.id) + '" onclick="inspectVenue(\\'' + esc(v.id) + '\\')">' +
            '<div class="card-top-row"><div class="badges"><span class="badge">開催・予定 ' + v.events.length + '件</span>' + directBadge + '</div>' + distHtml + '</div>' +
            '<div class="item-title">🏢 ' + esc(v.name) + '</div>' +
            '<div class="item-meta">' + esc(v.address) + (v.floor_note ? ' / ' + esc(v.floor_note) : '') + '</div>' +
            (evChips ? '<div class="brand-tag-row">' + evChips + '</div>' : '') +
          '</div>';
        }).join('');
        const targetId = items.some(i => i.id === state.selectedId) ? state.selectedId : items[0].id;
        inspectVenue(targetId);
      } else if (state.axis === 'brands') {
        const items = state.data.brands;
        if (!items.length) {
          listEl.innerHTML = '<p style="color:var(--muted);font-size:0.88rem;">近傍に出店予定の店舗・ブランドが見つかりません。</p>';
          return;
        }
        listEl.innerHTML = items.map(b => {
          const nearest = b.exhibits[0];
          const distHtml = nearest && nearest.distance_km !== null ? '<span class="dist-pill">最寄り 📍 ' + nearest.distance_km.toFixed(1) + 'km</span>' : '';
          const prefJa = b.origin_pref && PREF_META[b.origin_pref] ? PREF_META[b.origin_pref].ja + '発' : '';
          const activeCls = state.selectedId === b.id ? ' active' : '';
          const nextHtml = nearest
            ? '<div style="margin-top:6px; padding:7px 9px; background:#0f172a; border-radius:6px; border:1px solid #334155; font-size:0.8rem;">' +
                (nearest.is_ongoing ? '<span class="badge badge-ongoing" style="margin-right:5px;">🔥 開催中</span>' : '') +
                '<strong>出店先:</strong> ' + esc(nearest.venue_name) + '（' + esc(nearest.start_date.slice(5)) + '〜' + esc(nearest.end_date.slice(5)) + '）' +
                (nearest.featured_menu ? '<div style="color:#fdba74; margin-top:2px;">✨ ' + esc(nearest.featured_menu) + '</div>' : '') +
              '</div>'
            : '<div class="item-meta" style="margin-top:4px;">現在予定されている催事出店はありません</div>';
          return '<div class="item-card' + activeCls + '" data-id="' + esc(b.id) + '" onclick="inspectBrand(\\'' + esc(b.id) + '\\')">' +
            '<div class="card-top-row"><div class="badges"><span class="badge">' + esc(b.genre_icon ?? '🏷️') + ' ' + esc(b.genre_name ?? 'グルメ') + '</span>' + (prefJa ? '<span class="badge">' + esc(prefJa) + '</span>' : '') + '</div>' + distHtml + '</div>' +
            '<div class="item-title">' + esc(b.name) + '</div>' +
            (b.summary ? '<div class="item-meta">' + esc(b.summary) + '</div>' : '') +
            nextHtml +
          '</div>';
        }).join('');
        const targetId = items.some(i => i.id === state.selectedId) ? state.selectedId : items[0].id;
        inspectBrand(targetId);
      }
    }

    function highlightActiveCard(id) {
      state.selectedId = id;
      document.querySelectorAll('#discover-list .item-card').forEach(el => {
        el.classList.toggle('active', el.dataset.id === id);
      });
    }

    function jumpToEvent(eventId) {
      switchAxis('events', true);
      inspectEvent(eventId);
    }

    function jumpToVenue(venueId) {
      switchAxis('venues', true);
      inspectVenue(venueId);
    }

    function jumpToBrand(brandId) {
      switchAxis('brands', true);
      inspectBrand(brandId);
    }

    async function fetchStopsHtml(lat, lng, prefCode) {
      try {
        const res = await fetch('/saiji/api/nearest?lat=' + lat + '&lng=' + lng + '&radius=2.0');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const stops = await res.json();
        if (!stops.length) {
          return '<p style="color:var(--muted); font-size:0.82rem;">半径2km以内に登録された駅・バス停が見つかりませんでした。下の地図から' +
            '<span class="link-btn" onclick="selectPrefecture(\\'' + esc(prefCode) + '\\', false)">該当都道府県のバス追加希望を投票</span>できます。</p>';
        }
        return stops.slice(0, 6).map(s => {
          const isRail = s.type === 'rail';
          const tagHtml = isRail ? '<span class="stop-tag-rail">鉄道</span>' : '<span class="stop-tag-bus">バス</span>';
          const walkMin = Math.max(1, Math.round((s.distance_km * 1000) / 80));
          return '<div class="stop-row">' +
            '<div>' + tagHtml + '<strong>' + esc(s.name) + '</strong><div style="font-size:0.75rem;color:var(--muted)">' + esc(s.line_name || '') + '</div></div>' +
            '<div style="text-align:right;font-size:0.8rem;white-space:nowrap;">約' + s.distance_km.toFixed(2) + 'km<div style="font-size:0.73rem;color:var(--muted)">徒歩約' + walkMin + '分</div></div>' +
          '</div>';
        }).join('');
      } catch (err) {
        console.error('Stops fetch error:', err);
        return '<p style="color:#fcd34d; font-size:0.82rem;">⚠️ 交通アクセス情報の取得が一時的に遅延しています（催事・出店情報は正常に閲覧できます）。</p>';
      }
    }

    async function inspectEvent(eventId) {
      highlightActiveCard(eventId);
      const panel = document.getElementById('discover-inspector');
      panel.innerHTML = '<p style="color:var(--muted); font-size:0.88rem;">催事詳細と最寄り交通機関を読み込み中...</p>';
      try {
        const res = await fetch('/saiji/api/events/' + encodeURIComponent(eventId) + '?radius=2.0');
        if (!res.ok) {
          panel.innerHTML = '<p style="color:#f87171; font-size:0.88rem;">催事詳細の取得に失敗しました。</p>';
          return;
        }
        const payload = await res.json();
        const ev = payload.event;
        const stops = payload.nearest_stops ?? [];
        const exList = ev.exhibitors ?? [];

        const exHtml = exList.length
          ? exList.map(ex => {
              const srcLabel = ex.source_origin === 'both' ? '会場＆店舗公式確認済' : (ex.source_origin === 'brand_official' ? '店舗公式告知' : '会場公式掲載');
              const styleLabel = ex.serving_style === 'eat_in' ? '🍴 イートイン' : (ex.serving_style === 'packaged' ? '🎁 物販・お土産' : '🥡 テイクアウト');
              const periodNote = (ex.exhibit_start_date && ex.exhibit_end_date && (ex.exhibit_start_date !== ev.start_date || ex.exhibit_end_date !== ev.end_date))
                ? ' / ⚠️ 出店期間: ' + esc(ex.exhibit_start_date.slice(5)) + '〜' + esc(ex.exhibit_end_date.slice(5))
                : '';
              return '<div class="exhibitor-box">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">' +
                  '<strong style="font-size:0.9rem; cursor:pointer; color:#93c5fd;" onclick="jumpToBrand(\\'' + esc(ex.brand_id) + '\\')">' + esc(ex.brand_name) + ' ›</strong>' +
                  '<span class="badge badge-source">' + srcLabel + '</span>' +
                '</div>' +
                '<div style="font-size:0.77rem; color:var(--muted); margin-top:2px;">' + styleLabel + periodNote + '</div>' +
                (ex.featured_menu ? '<div style="font-size:0.82rem; color:#fdba74; margin-top:4px;">✨ ' + esc(ex.featured_menu) + '</div>' : '') +
              '</div>';
            }).join('')
          : '<p style="color:var(--muted); font-size:0.82rem;">個別出店ブランドはまだ登録されていません。</p>';

        const stopsHtml = stops.length
          ? stops.slice(0, 6).map(s => {
              const isRail = s.type === 'rail';
              const tagHtml = isRail ? '<span class="stop-tag-rail">鉄道</span>' : '<span class="stop-tag-bus">バス</span>';
              const walkMin = Math.max(1, Math.round((s.distance_km * 1000) / 80));
              return '<div class="stop-row">' +
                '<div>' + tagHtml + '<strong>' + esc(s.name) + '</strong><div style="font-size:0.75rem;color:var(--muted)">' + esc(s.line_name || '') + '</div></div>' +
                '<div style="text-align:right;font-size:0.8rem;white-space:nowrap;">約' + s.distance_km.toFixed(2) + 'km<div style="font-size:0.73rem;color:var(--muted)">徒歩約' + walkMin + '分</div></div>' +
              '</div>';
            }).join('')
          : '<p style="color:var(--muted); font-size:0.82rem;">半径2km以内に登録された駅・バス停が見つかりませんでした。</p>';

        panel.innerHTML =
          '<div style="display:flex; justify-content:space-between; align-items:start; gap:8px;">' +
            '<h3>' + esc(ev.title) + '</h3>' +
            (ev.official_url ? '<a class="link-btn" href="' + esc(ev.official_url) + '" target="_blank" rel="noopener noreferrer">公式ページ ↗</a>' : '') +
          '</div>' +
          '<div style="font-size:0.82rem; color:#cbd5e1; margin-bottom:4px;">🏢 <span class="link-btn" onclick="jumpToVenue(\\'' + esc(ev.venue_id) + '\\')">' + esc(ev.venue_name) + '</span>（' + esc(ev.address) + '）</div>' +
          '<div style="font-size:0.8rem; color:var(--muted); margin-bottom:6px;">📅 ' + esc(ev.start_date) + ' 〜 ' + esc(ev.end_date) +
            (ev.regular_hours ? ' / 営業時間: ' + esc(ev.regular_hours) : '') +
            (ev.last_day_closing_time ? ' <span style="color:#fcd34d;font-weight:700;">（⚠️ 最終日 ' + esc(ev.last_day_closing_time) + ' 閉場）</span>' : '') +
          '</div>' +
          (ev.summary ? '<p style="font-size:0.82rem; color:#e2e8f0; margin-top:6px;">' + esc(ev.summary) + '</p>' : '') +
          '<div class="inspector-section">' +
            '<div class="inspector-section-title">🏷️ 注目出店ブランド・会場限定メニュー（' + exList.length + '件）</div>' +
            exHtml +
          '</div>' +
          '<div class="inspector-section">' +
            '<div class="inspector-section-title">🚉 会場の最寄り駅・バス停（半径2km以内）</div>' +
            stopsHtml +
          '</div>';
      } catch (err) {
        console.error(err);
        panel.innerHTML = '<p style="color:#f87171; font-size:0.88rem;">通信エラーが発生しました。</p>';
      }
    }

    async function inspectVenue(venueId) {
      highlightActiveCard(venueId);
      const v = state.data.venues.find(item => item.id === venueId);
      const panel = document.getElementById('discover-inspector');
      if (!v) return;

      panel.innerHTML = '<p style="color:var(--muted); font-size:0.88rem;">会場情報と周辺交通アクセスを読み込み中...</p>';
      const stopsHtml = await fetchStopsHtml(v.lat, v.lng, v.pref_code);

      const evHtml = v.events.length
        ? v.events.map(e =>
            '<div class="exhibitor-box" style="cursor:pointer;" onclick="jumpToEvent(\\'' + esc(e.id) + '\\')">' +
              '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">' +
                '<strong style="font-size:0.88rem; color:#93c5fd;">' + esc(e.title) + ' ›</strong>' +
                (e.is_ongoing ? '<span class="badge badge-ongoing">🔥 開催中</span>' : '') +
              '</div>' +
              '<div style="font-size:0.78rem; color:var(--muted); margin-top:3px;">📅 ' + esc(e.start_date) + ' 〜 ' + esc(e.end_date) +
                (e.last_day_closing_time ? ' / ⚠️ 最終日' + esc(e.last_day_closing_time) + '閉場' : '') +
              '</div>' +
            '</div>'
          ).join('')
        : '<p style="color:var(--muted); font-size:0.82rem;">現在この会場で予定されている飲食催事はありません。</p>';

      panel.innerHTML =
        '<h3>🏢 ' + esc(v.name) + '</h3>' +
        '<div style="font-size:0.82rem; color:#cbd5e1; margin-bottom:4px;">' + esc(v.address) + (v.floor_note ? '（' + esc(v.floor_note) + '）' : '') + '</div>' +
        '<div style="font-size:0.78rem; color:var(--muted);">緯度: ' + v.lat + ', 経度: ' + v.lng + (v.station_direct ? ' / ☂️ 駅直結・屋内アクセス' : '') + '</div>' +
        '<div class="inspector-section">' +
          '<div class="inspector-section-title">🎪 この会場で開催中・予定の飲食催事（' + v.events.length + '件）</div>' +
          evHtml +
        '</div>' +
        '<div class="inspector-section">' +
          '<div class="inspector-section-title">🚉 会場の最寄り駅・バス停（半径2km以内）</div>' +
          stopsHtml +
        '</div>';
    }

    function inspectBrand(brandId) {
      highlightActiveCard(brandId);
      const b = state.data.brands.find(item => item.id === brandId);
      const panel = document.getElementById('discover-inspector');
      if (!b) return;

      const prefJa = b.origin_pref && PREF_META[b.origin_pref] ? PREF_META[b.origin_pref].ja : '';
      const exHtml = b.exhibits.length
        ? b.exhibits.map(ex => {
            const srcLabel = ex.source_origin === 'both' ? '会場＆店舗公式確認済' : (ex.source_origin === 'brand_official' ? '店舗公式告知' : '会場公式掲載');
            const distLabel = ex.distance_km !== null ? '📍 ' + ex.distance_km.toFixed(1) + 'km' : '';
            return '<div class="exhibitor-box" style="cursor:pointer;" onclick="jumpToEvent(\\'' + esc(ex.event_id) + '\\')">' +
              '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">' +
                '<strong style="font-size:0.9rem; color:#93c5fd;">🏢 ' + esc(ex.venue_name) + ' ›</strong>' +
                '<span class="dist-pill">' + distLabel + '</span>' +
              '</div>' +
              '<div style="font-size:0.8rem; color:#e2e8f0; margin-top:2px;">催事: ' + esc(ex.event_title) + '</div>' +
              '<div style="font-size:0.77rem; color:var(--muted); margin-top:2px;">📅 ' + esc(ex.start_date) + ' 〜 ' + esc(ex.end_date) +
                ' <span class="badge badge-source" style="margin-left:4px;">' + srcLabel + '</span>' +
              '</div>' +
              (ex.featured_menu ? '<div style="font-size:0.82rem; color:#fdba74; margin-top:4px;">✨ ' + esc(ex.featured_menu) + '</div>' : '') +
            '</div>';
          }).join('')
        : '<p style="color:var(--muted); font-size:0.82rem;">現在登録されている催事出店スケジュールはありません。</p>';

      panel.innerHTML =
        '<div style="display:flex; justify-content:space-between; align-items:start; gap:8px;">' +
          '<h3>🏷️ ' + esc(b.name) + '</h3>' +
          (b.official_url ? '<a class="link-btn" href="' + esc(b.official_url) + '" target="_blank" rel="noopener noreferrer">ブランド公式 ↗</a>' : '') +
        '</div>' +
        '<div style="font-size:0.8rem; color:var(--muted); margin-bottom:6px;">' +
          (prefJa ? '本拠地: ' + esc(prefJa) + ' / ' : '') +
          'ジャンル: ' + esc(b.genre_icon ?? '') + ' ' + esc(b.genre_name ?? 'グルメ') +
        '</div>' +
        (b.summary ? '<p style="font-size:0.82rem; color:#e2e8f0; margin-bottom:8px;">' + esc(b.summary) + '</p>' : '') +
        '<div class="inspector-section">' +
          '<div class="inspector-section-title">📍 近傍・全国の催事出店スケジュール（' + b.exhibits.length + '件）</div>' +
          exHtml +
        '</div>';
    }

    /* ================= 地図SVG・市区町村投票ロジック ================= */
    function loadWardSepPreference() {
      try {
        const saved = localStorage.getItem(WARD_SEP_STORAGE_KEY);
        if (saved && ['chevron', 'triangle', 'dot', 'slash', 'none'].includes(saved)) {
          wardSepMode = saved;
        }
      } catch {}
      const sel = document.getElementById('ward-sep-select');
      if (sel) sel.value = wardSepMode;
    }

    function changeWardSeparator(mode) {
      wardSepMode = mode;
      try {
        localStorage.setItem(WARD_SEP_STORAGE_KEY, mode);
      } catch {}
      if (selectedPref && currentEnrichedMunis.length > 0) {
        renderMuniList(selectedPref, currentEnrichedMunis);
      }
    }

    function formatCityWardHtml(cityName, wardName) {
      if (!wardName) return cityName;
      switch (wardSepMode) {
        case 'triangle':
          return cityName + '<span class="ward-sep">▸&#xFE0E;</span>' + wardName;
        case 'dot':
          return cityName + '<span class="ward-sep-tight">・</span>' + wardName;
        case 'slash':
          return cityName + '<span class="ward-sep">/</span>' + wardName;
        case 'none':
          return cityName + wardName;
        case 'chevron':
        default:
          return cityName + '<span class="ward-sep">›</span>' + wardName;
      }
    }

    function getVotedSet() {
      try {
        const raw = localStorage.getItem(VOTED_STORAGE_KEY);
        return new Set(raw ? JSON.parse(raw) : []);
      } catch {
        return new Set();
      }
    }

    function markVoted(code5) {
      try {
        const set = getVotedSet();
        set.add(code5);
        localStorage.setItem(VOTED_STORAGE_KEY, JSON.stringify(Array.from(set)));
      } catch {}
    }

    function normalizeCode5(rawCode) {
      const digits = String(rawCode || '').replace(/[^0-9]/g, '');
      if (!digits) return '';
      if (digits.length >= 6) return digits.slice(0, 5);
      return digits.padStart(5, '0');
    }

    function formatMuniLabel(muniCode) {
      const code5 = normalizeCode5(muniCode);
      return MUNI_MASTER[code5] || 'その他のエリア';
    }

    function getCityGroupInfo(label, code5) {
      const match = label.match(/^(.+?市)(.+区)$/);
      if (match && !code5.startsWith('131')) {
        return { groupKey: match[1], isWard: true, cityName: match[1], wardName: match[2] };
      }
      return { groupKey: label + '_' + code5, isWard: false, cityName: label, wardName: '' };
    }

    function bindSvgInteractions() {
      const tooltip = document.getElementById('map-tooltip');
      const prefEls = document.querySelectorAll('#svg-map-wrap .prefecture');
      prefEls.forEach(el => {
        const rawCode = el.getAttribute('data-code') || '';
        const code = rawCode.padStart(2, '0');
        const data = coverageMap.get(code) || { status: 'rail_only', active_rail_stations: 0, active_bus_stops: 0 };
        el.classList.add('status-' + data.status);
        el.dataset.prefCode = code;
        el.addEventListener('click', () => selectPrefecture(code, true));
        el.addEventListener('mousemove', (e) => {
          const meta = PREF_META[code] || { ja: code, en: '' };
          tooltip.style.display = 'block';
          tooltip.style.left = (e.clientX + 14) + 'px';
          tooltip.style.top = (e.clientY + 14) + 'px';
          tooltip.innerHTML =
            '<strong>' + esc(meta.ja) + '</strong><small class="en-sub">（' + esc(meta.en) + '）</small>' +
            '<br/>鉄道: ' + data.active_rail_stations + '駅 / バス停: ' + data.active_bus_stops + '箇所';
        });
        el.addEventListener('mouseleave', () => {
          tooltip.style.display = 'none';
        });
      });
    }

    function renderMuniList(prefCode, enriched) {
      const listEl = document.getElementById('muni-list');
      const votedSet = getVotedSet();
      listEl.innerHTML = enriched.map(m => {
        const ops = (m.operators || []).filter(Boolean).slice(0, 4).join(' / ') || '事業者情報なし';
        const isVoted = votedSet.has(m.code5);
        const btnLabel = isVoted
          ? '投票済 (' + m.vote_count + '/' + m.threshold + ')'
          : 'バス追加希望 (' + m.vote_count + '/' + m.threshold + ')';
        const titleHtml = formatCityWardHtml(m.cityName, m.wardName);
        const borderStyle = m.isWard ? ' style="border-left-width:3px;border-left-color:#64748b"' : '';
        const disabledAttr = isVoted ? ' disabled' : '';
        return '<div class="muni-item"' + borderStyle + '>' +
          '<div>' +
            '<div class="muni-title">' + titleHtml + '</div>' +
            '<div class="muni-meta">鉄道: ' + m.active_rail_stations + '駅・バス停: ' + m.active_bus_stops + '箇所</div>' +
            '<div class="muni-meta">路線・事業者: ' + esc(ops) + '</div>' +
          '</div>' +
          '<button class="btn-vote" data-pref="' + esc(prefCode) + '" data-muni="' + esc(m.muni_code) + '" data-code5="' + esc(m.code5) + '"' + disabledAttr + ' onclick="voteMuni(this)">' +
            esc(btnLabel) +
          '</button>' +
        '</div>';
      }).join('');
    }

    async function selectPrefecture(prefCode, syncDiscoverPref = true) {
      selectedPref = prefCode;
      document.querySelectorAll('#svg-map-wrap .prefecture').forEach(el => {
        el.classList.toggle('selected', el.dataset.prefCode === prefCode);
      });
      if (syncDiscoverPref) {
        const prefSel = document.getElementById('pref-filter-select');
        if (prefSel) {
          prefSel.value = prefCode;
          runDiscover();
        }
      }
      const meta = PREF_META[prefCode] || { ja: prefCode, en: '' };
      const summary = coverageMap.get(prefCode);
      document.getElementById('detail-title').innerHTML =
        esc(meta.ja) + '<small class="en-sub">（' + esc(meta.en) + '）</small>の交通データ詳細';
      document.getElementById('detail-summary').textContent =
        summary ? '鉄道: ' + summary.active_rail_stations + '駅 / バス停: ' + summary.active_bus_stops + '箇所' : '';
      const listEl = document.getElementById('muni-list');
      listEl.innerHTML = '<p style="color:var(--muted)">市区町村データを取得中...</p>';
      currentEnrichedMunis = [];

      try {
        const res = await fetch('/saiji/api/coverage/' + encodeURIComponent(prefCode));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const munis = await res.json();
        if (!munis.length) {
          listEl.innerHTML = '<p style="color:var(--muted)">該当データがありません。</p>';
          return;
        }
        const groupTotals = new Map();
        const enriched = munis.map(m => {
          const code5 = normalizeCode5(m.muni_code);
          const label = formatMuniLabel(m.muni_code);
          const { groupKey, isWard, cityName, wardName } = getCityGroupInfo(label, code5);
          const count = (m.active_rail_stations || 0) + (m.active_bus_stops || 0);
          groupTotals.set(groupKey, (groupTotals.get(groupKey) || 0) + count);
          return { ...m, code5, label, groupKey, isWard, cityName, wardName };
        });
        enriched.sort((a, b) => {
          const diffGroup = (groupTotals.get(b.groupKey) || 0) - (groupTotals.get(a.groupKey) || 0);
          if (diffGroup !== 0) return diffGroup;
          if (a.groupKey !== b.groupKey) return a.groupKey.localeCompare(b.groupKey, 'ja');
          return a.code5.localeCompare(b.code5);
        });
        currentEnrichedMunis = enriched;
        renderMuniList(prefCode, enriched);
      } catch (err) {
        console.error(err);
        listEl.innerHTML = '<p style="color:#f87171">市区町村データの取得に失敗しました。</p>';
      }
    }

    async function voteMuni(btn) {
      if (btn.disabled) return;
      btn.disabled = true;
      const prefCode = btn.dataset.pref;
      const muniCode = btn.dataset.muni;
      const code5 = btn.dataset.code5 || normalizeCode5(muniCode);
      try {
        const res = await fetch('/saiji/api/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefCode, muniCode })
        });
        if (!res.ok) throw new Error('Vote failed');
        const data = await res.json();
        markVoted(code5);
        btn.textContent = '投票済 (' + data.vote_count + '/' + data.threshold + ')';
        const target = currentEnrichedMunis.find(item => item.code5 === code5);
        if (target) target.vote_count = data.vote_count;
      } catch (err) {
        console.error(err);
        btn.disabled = false;
      }
    }

    async function init() {
      loadWardSepPreference();
      populatePrefFilter();
      await loadGenres();
      await runDiscover();
      try {
        const [covRes, svgRes] = await Promise.all([
          fetch('/saiji/api/coverage'),
          fetch('https://raw.githubusercontent.com/geolonia/japanese-prefectures/master/map-full.svg')
        ]);
        const list = await covRes.json();
        coverageMap = new Map(list.map(item => [item.pref_code, item]));
        const svgText = await svgRes.text();
        const wrap = document.getElementById('svg-map-wrap');
        wrap.innerHTML = svgText;
        wrap.querySelectorAll('title').forEach(t => t.remove());
        bindSvgInteractions();
        selectPrefecture('13', false);
      } catch (err) {
        console.error(err);
        document.getElementById('svg-map-wrap').textContent = '地図の読み込みに失敗しました。';
      }
    }

    init();
  </script>
</body>
</html>`;
}