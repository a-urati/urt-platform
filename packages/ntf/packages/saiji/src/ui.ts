export function renderSaijiPage(): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>飲食催事・POP-UP＆会場アクセス検索 | Saiji × NTF</title>
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" />
<script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
<style>
  :root {
    --bg: #f6f7f9;
    --card: #ffffff;
    --text: #111827;
    --muted: #6b7280;
    --accent: #e11d48;
    --accent-soft: #ffe4e6;
    --blue: #2563eb;
    --teal: #0d9488;
    --amber: #d97706;
    --border: #e5e7eb;
    --shadow-sm: 0 2px 10px rgba(17,24,39,.05);
    --shadow-md: 0 10px 26px rgba(17,24,39,.1);
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif; background: var(--bg); color: var(--text); }
  header {
    background: linear-gradient(135deg, #111827 0%, #374151 100%);
    color: #fff; padding: 14px 20px; display: flex; flex-wrap: wrap;
    justify-content: space-between; align-items: center; gap: 10px;
  }
  header h1 { margin: 0; font-size: 1.08rem; letter-spacing: .02em; }
  header p { margin: 2px 0 0; font-size: .78rem; color: #d1d5db; }
  .pill { font-size: .74rem; padding: 4px 10px; border-radius: 999px; background: rgba(255,255,255,.15); color: #fff; }
  .shell { max-width: 1280px; margin: 14px auto; padding: 0 14px; display: grid; grid-template-columns: 380px 1fr; gap: 14px; }
  @media (max-width: 960px) { .shell { grid-template-columns: 1fr; } }
  .panel { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 14px; box-shadow: var(--shadow-sm); }
  .panel h2 { margin: 0 0 10px; font-size: .92rem; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 16px; box-shadow: var(--shadow-sm); transition: transform .16s ease, box-shadow .16s ease; }
  .card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
  .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .input { flex: 1; min-width: 120px; border: 1px solid #d1d5db; border-radius: 9px; padding: 8px 10px; font-size: .85rem; background: #fff; }
  .btn { border: none; border-radius: 9px; padding: 8px 12px; font-size: .82rem; font-weight: 700; cursor: pointer; background: var(--accent); color: #fff; white-space: nowrap; }
  .btn.secondary { background: #1f2937; }
  .btn.ghost { background: #f3f4f6; color: #1f2937; border: 1px solid var(--border); }
  .btn.sm { padding: 5px 9px; font-size: .76rem; }
  .btn:disabled { opacity: .55; cursor: not-allowed; }
  .saved-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .saved-chip { display: inline-flex; align-items: center; gap: 4px; background: #f3f4f6; border: 1px solid var(--border); border-radius: 999px; padding: 3px 9px; font-size: .75rem; cursor: pointer; }
  .saved-chip.active { background: var(--accent-soft); border-color: #fda4af; color: #be123c; font-weight: 700; }
  .saved-chip .del { color: #9ca3af; font-weight: 700; padding-left: 3px; }
  .rank-bar { margin-top: 8px; padding: 7px 10px; border-radius: 9px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: .75rem; color: #475569; display: flex; justify-content: space-between; align-items: center; gap: 6px; }
  .map-mode-switch { display: inline-flex; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
  .map-mode-switch button { border: none; background: #f9fafb; padding: 4px 8px; font-size: .73rem; font-weight: 700; cursor: pointer; color: #4b5563; }
  .map-mode-switch button.active { background: #111827; color: #fff; }
  #vector-map-wrap { position: relative; width: 100%; height: 390px; border-radius: 12px; overflow: hidden; border: 1px solid var(--border); }
  #vector-map { width: 100%; height: 100%; }
  .map-hint-badge { position: absolute; bottom: 8px; left: 8px; right: 8px; z-index: 5; background: rgba(17,24,39,.82); color: #fff; font-size: .71rem; padding: 5px 9px; border-radius: 8px; pointer-events: none; }
  .ctx-menu { position: fixed; z-index: 9999; background: #fff; border: 1px solid #d1d5db; border-radius: 11px; box-shadow: 0 12px 28px rgba(0,0,0,.18); padding: 5px; min-width: 215px; display: none; }
  .ctx-menu button { display: block; width: 100%; text-align: left; border: none; background: transparent; padding: 8px 10px; font-size: .8rem; border-radius: 7px; cursor: pointer; color: #111827; }
  .ctx-menu button:hover { background: #f3f4f6; }
  .ctx-menu .ctx-head { font-size: .7rem; color: #6b7280; padding: 4px 10px 6px; border-bottom: 1px solid #f3f4f6; margin-bottom: 3px; }
  .japan-map-wrap { display: none; width: 100%; background: #eef2ff; border-radius: 12px; padding: 8px; }
  svg.japan-svg { width: 100%; height: auto; display: block; }
  .pref-tile { cursor: pointer; transition: opacity .15s; stroke: #fff; stroke-width: 1.5; }
  .pref-tile:hover { opacity: .82; }
  .pref-label { font-size: 9px; font-weight: 700; fill: #fff; pointer-events: none; text-anchor: middle; dominant-baseline: central; }
  .legend { display: flex; gap: 10px; flex-wrap: wrap; font-size: .73rem; color: var(--muted); margin-top: 8px; }
  .dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; margin-right: 4px; vertical-align: middle; }
  .genre-bar { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 10px; }
  .genre-chip { border: 1px solid var(--border); background: #fff; border-radius: 999px; padding: 6px 11px; font-size: .8rem; cursor: pointer; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; }
  .genre-chip.active { background: #111827; color: #fff; border-color: #111827; font-weight: 700; }
  .tabs { display: flex; gap: 6px; border-bottom: 1px solid var(--border); padding-bottom: 8px; margin-bottom: 12px; }
  .tab { border: none; background: #f3f4f6; color: #374151; border-radius: 8px; padding: 7px 12px; font-size: .82rem; font-weight: 700; cursor: pointer; }
  .tab.active { background: var(--accent); color: #fff; }
  .card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px; }
  .biz-card { position: relative; border-radius: 14px; overflow: hidden; border: 1px solid var(--border); background: #fff; cursor: pointer; display: flex; flex-direction: column; justify-content: space-between; min-height: 215px; transition: transform .16s ease, box-shadow .16s ease; }
  .biz-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
  .biz-card.variant-department_fair { border-top: 5px solid #b45309; background: linear-gradient(180deg, #fffbeb 0%, #ffffff 36%); }
  .biz-card.variant-brand_popup { border-top: 5px solid #e11d48; background: linear-gradient(180deg, #fff1f2 0%, #ffffff 36%); }
  .biz-card.variant-outdoor_fes { border-top: 5px solid #0d9488; background: linear-gradient(180deg, #f0fdfa 0%, #ffffff 36%); }
  .biz-body { padding: 13px 14px 10px; }
  .biz-meta { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: .72rem; color: var(--muted); margin-bottom: 5px; }
  .biz-title { margin: 0 0 6px; font-size: .98rem; line-height: 1.35; font-weight: 800; color: #111827; }
  .biz-venue { font-size: .8rem; color: #374151; font-weight: 600; margin-bottom: 6px; }
  .biz-brands { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
  .brand-tag { font-size: .72rem; padding: 2px 7px; border-radius: 6px; background: #f3f4f6; color: #1f2937; border: 1px solid #e5e7eb; }
  .biz-footer { padding: 8px 14px; background: #f9fafb; border-top: 1px solid #f3f4f6; display: flex; justify-content: space-between; align-items: center; font-size: .74rem; color: #4b5563; }
  .badge { font-size: .7rem; padding: 2px 7px; border-radius: 6px; font-weight: 700; display: inline-block; }
  .badge.live { background: #dcfce7; color: #15803d; }
  .badge.upcoming { background: #fef3c7; color: #b45309; }
  .badge.both { background: #dbeafe; color: #1d4ed8; }
  .badge.direct { background: #ede9fe; color: #6d28d9; }
  .stop-box { margin-top: 8px; padding: 9px 11px; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: .79rem; }
  .stop-row { display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px dashed #e2e8f0; }
  .stop-row:last-child { border-bottom: none; }
  .vote-banner { margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: #fffbeb; border: 1px solid #fde68a; display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: .8rem; }
  .modal-backdrop { position: fixed; inset: 0; background: rgba(17,24,39,.55); z-index: 9000; display: none; align-items: center; justify-content: center; padding: 14px; }
  .modal-card { background: #fff; border-radius: 16px; max-width: 680px; width: 100%; max-height: 88vh; overflow-y: auto; padding: 20px; box-shadow: 0 24px 48px rgba(0,0,0,.25); }
  .empty { text-align: center; padding: 28px 12px; color: var(--muted); font-size: .86rem; }
</style>
</head>
<body>
<header>
  <div>
    <h1>🍰 飲食催事・POP-UP＆会場アクセス検索</h1>
    <p>百貨店物産展・期間限定スイーツ・屋外グルメフェスの出店店舗＆最寄り鉄道・バス停を一括検索</p>
  </div>
  <span class="pill" id="today-badge">JST基準日読込中...</span>
</header>

<div class="shell">
  <aside class="panel">
    <h2>📍 郵便番号・駅名・エリアで探す</h2>
    <div class="row">
      <input id="postal-input" class="input" placeholder="郵便番号(160-0022) / 駅名 / 市区町村" />
      <button class="btn" id="postal-btn">検索</button>
      <button class="btn ghost" id="gps-btn" title="現在地から探す">現在地</button>
    </div>
    <div class="row" style="margin-top:8px;">
      <select id="radius-select" class="input" style="max-width:115px;">
        <option value="5">半径 5km</option>
        <option value="15" selected>半径 15km</option>
        <option value="30">半径 30km</option>
        <option value="80">半径 80km</option>
      </select>
      <button class="btn secondary" id="save-place-btn">＋ 拠点保存</button>
      <button class="btn ghost" id="nationwide-btn">全国一覧</button>
    </div>
    <div class="saved-list" id="saved-places"></div>
    <div class="rank-bar">
      <span id="rank-status">ランク: <b>ビギナー</b>（保存枠 0/3）</span>
      <span id="center-label">指定なし（全国）</span>
    </div>

    <hr style="border:none;border-top:1px solid var(--border);margin:12px 0;" />

    <h2>
      <span>🗺️ 地図・バス停カバー状況</span>
      <span class="map-mode-switch">
        <button id="mode-vector" class="active">詳細地図</button>
        <button id="mode-pref">都道府県</button>
      </span>
    </h2>

    <div id="vector-map-wrap">
      <div id="vector-map"></div>
      <div class="map-hint-badge">💡 地図を右クリック（スマホは長押し）で「この地点で催事検索」「マイ拠点保存」</div>
    </div>

    <div id="japan-map-wrap" class="japan-map-wrap">
      <svg id="japan-svg" class="japan-svg" viewBox="0 0 360 360"></svg>
    </div>

    <div class="legend">
      <span><i class="dot" style="background:#0d9488"></i>バス停＋鉄道対応</span>
      <span><i class="dot" style="background:#f59e0b"></i>リクエスト受付中</span>
      <span><i class="dot" style="background:#9ca3af"></i>鉄道のみ（バス投票可）</span>
    </div>
  </aside>

  <main>
    <div class="card" style="margin-bottom:12px;">
      <div class="genre-bar" id="genre-bar"></div>
      <div class="row">
        <input id="kw-input" class="input" placeholder="店舗名（ルタオ・一幻・獺祭）、メニュー（ラーメン・IPA）、百貨店名で絞り込み..." />
        <label style="font-size:.8rem;display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
          <input type="checkbox" id="ongoing-chk" /> 本日開催中のみ
        </label>
        <button class="btn" id="search-btn">絞り込み</button>
      </div>
    </div>

    <div class="card">
      <div class="tabs">
        <button class="tab active" data-tab="events">🎪 開催中の催事 (<span id="cnt-events">0</span>)</button>
        <button class="tab" data-tab="venues">🏬 会場別 (<span id="cnt-venues">0</span>)</button>
        <button class="tab" data-tab="brands">🏪 出店ブランド別 (<span id="cnt-brands">0</span>)</button>
      </div>
      <div id="result-container"></div>
    </div>
  </main>
</div>

<div id="ctx-menu" class="ctx-menu">
  <div class="ctx-head" id="ctx-coords">緯度経度</div>
  <button id="ctx-search-here">🔍 この地点の周辺で催事を検索</button>
  <button id="ctx-save-here">📍 この地点をマイ拠点に保存</button>
</div>

<div id="detail-modal" class="modal-backdrop">
  <div class="modal-card" id="detail-body"></div>
</div>

<script>
const PREF_GRID = [
  ['01','北海道',13,0],['02','青森',12,2],['03','岩手',13,3],['04','宮城',13,4],['05','秋田',12,3],['06','山形',12,4],['07','福島',12,5],
  ['08','茨城',13,6],['09','栃木',12,6],['10','群馬',11,6],['11','埼玉',11,7],['12','千葉',13,7],['13','東京',12,7],['14','神奈川',11,8],
  ['15','新潟',11,5],['16','富山',9,6],['17','石川',8,6],['18','福井',8,7],['19','山梨',10,7],['20','長野',10,6],['21','岐阜',9,7],
  ['22','静岡',10,8],['23','愛知',9,8],['24','三重',8,8],['25','滋賀',7,7],['26','京都',6,7],['27','大阪',6,8],['28','兵庫',5,7],
  ['29','奈良',7,8],['30','和歌山',6,9],['31','鳥取',4,7],['32','島根',3,7],['33','岡山',4,8],['34','広島',3,8],['35','山口',2,8],
  ['36','徳島',4,10],['37','香川',4,9],['38','愛媛',3,9],['39','高知',3,10],['40','福岡',1,9],['41','佐賀',0,9],['42','長崎',0,10],
  ['43','熊本',1,10],['44','大分',2,9],['45','宮崎',2,10],['46','鹿児島',1,11],['47','沖縄',0,13]
];

const state = {
  lat: 35.6909, lng: 139.7003, radius: 15, label: '新宿駅周辺（初期）',
  pref: '', genre: 'all', keyword: '', ongoing: false, activeTab: 'events',
  data: null, coverage: [], map: null, markers: [], ctxLngLat: null
};

const STORE_KEY = 'saiji_saved_places_v1';
const VOTE_KEY = 'saiji_vote_points_v1';
const $ = (id) => document.getElementById(id);

const getSavedPlaces = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); } catch { return []; } };
const setSavedPlaces = (list) => localStorage.setItem(STORE_KEY, JSON.stringify(list));
const getVotePoints = () => Number(localStorage.getItem(VOTE_KEY) || '0');
const addVotePoints = (pts) => localStorage.setItem(VOTE_KEY, String(getVotePoints() + pts));

function getUserRankInfo() {
  const pts = getVotePoints();
  if (pts >= 10) return { name: 'マスター探索者', maxSlots: 10, pts };
  if (pts >= 3) return { name: 'サポーター', maxSlots: 6, pts };
  return { name: 'ビギナー', maxSlots: 3, pts };
}

function renderSavedPlaces() {
  const list = getSavedPlaces();
  const rank = getUserRankInfo();
  $('rank-status').innerHTML = \`ランク: <b>\${rank.name}</b>（保存枠 \${list.length}/\${rank.maxSlots}）\`;
  $('saved-places').innerHTML = list.map((p, idx) => \`
    <span class="saved-chip \${state.label === p.label ? 'active' : ''}" data-idx="\${idx}">
      📌 \${p.label} <span class="del" data-del="\${idx}">×</span>
    </span>
  \`).join('');
  document.querySelectorAll('.saved-chip').forEach((el) => {
    el.onclick = (e) => {
      if (e.target.dataset.del !== undefined) {
        const next = getSavedPlaces();
        next.splice(Number(e.target.dataset.del), 1);
        setSavedPlaces(next);
        renderSavedPlaces();
        return;
      }
      const p = getSavedPlaces()[Number(el.dataset.idx)];
      if (p) applyLocation(p.lat, p.lng, p.label);
    };
  });
}

function saveCurrentPlace(customLabel) {
  if (state.lat == null || state.lng == null) return alert('先に郵便番号・駅名または地図から地点を選択してください。');
  const list = getSavedPlaces();
  const rank = getUserRankInfo();
  if (list.length >= rank.maxSlots) {
    return alert(\`現在のランク（\${rank.name}）の保存上限（\${rank.maxSlots}件）に達しています。バス停追加リクエスト投票で枠が拡張されます！\`);
  }
  const label = customLabel || prompt('保存する拠点名を入力してください', state.label || 'マイ拠点');
  if (!label) return;
  list.push({ label: label.trim(), lat: state.lat, lng: state.lng });
  setSavedPlaces(list);
  renderSavedPlaces();
}

function initVectorMap() {
  if (!window.maplibregl) return;
  const map = new maplibregl.Map({
    container: 'vector-map',
    style: 'https://tiles.openfreemap.org/styles/liberty',
    center: [state.lng, state.lat],
    zoom: 12.2
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

  const openCtx = (lngLat, point) => {
    state.ctxLngLat = lngLat;
    $('ctx-coords').textContent = \`\${lngLat.lat.toFixed(4)}, \${lngLat.lng.toFixed(4)}\`;
    const menu = $('ctx-menu');
    menu.style.display = 'block';
    menu.style.left = Math.min(point.x, window.innerWidth - 230) + 'px';
    menu.style.top = Math.min(point.y, window.innerHeight - 110) + 'px';
  };

  map.on('contextmenu', (e) => {
    e.preventDefault();
    openCtx(e.lngLat, { x: e.originalEvent.clientX, y: e.originalEvent.clientY });
  });

  let pressTimer = null;
  map.on('touchstart', (e) => {
    if (e.points.length !== 1) return;
    const touch = e.originalEvent.touches[0];
    pressTimer = setTimeout(() => openCtx(e.lngLat, { x: touch.clientX, y: touch.clientY }), 550);
  });
  ['touchend', 'touchmove'].forEach((ev) => map.on(ev, () => clearTimeout(pressTimer)));
  window.addEventListener('click', (e) => { if (!e.target.closest('#ctx-menu')) $('ctx-menu').style.display = 'none'; });

  $('ctx-search-here').onclick = () => {
    if (!state.ctxLngLat) return;
    $('ctx-menu').style.display = 'none';
    applyLocation(state.ctxLngLat.lat, state.ctxLngLat.lng, \`地図指定 (\${state.ctxLngLat.lat.toFixed(3)}, \${state.ctxLngLat.lng.toFixed(3)})\`);
  };
  $('ctx-save-here').onclick = () => {
    if (!state.ctxLngLat) return;
    $('ctx-menu').style.display = 'none';
    state.lat = state.ctxLngLat.lat;
    state.lng = state.ctxLngLat.lng;
    saveCurrentPlace();
  };

  state.map = map;
}

function syncMapMarkers() {
  if (!state.map || !state.data) return;
  state.markers.forEach((m) => m.remove());
  state.markers = [];

  if (state.lat != null && state.lng != null) {
    state.markers.push(new maplibregl.Marker({ color: '#111827' }).setLngLat([state.lng, state.lat]).addTo(state.map));
    state.map.flyTo({ center: [state.lng, state.lat], zoom: state.radius <= 10 ? 12.6 : 11.2, essential: true });
  }

  (state.data.venues || []).forEach((v) => {
    const el = document.createElement('div');
    el.style.cssText = 'background:#e11d48;color:#fff;font-size:11px;font-weight:700;padding:3px 7px;border-radius:999px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);cursor:pointer;';
    el.textContent = \`🎪 \${v.name.slice(0, 8)}\`;
    el.onclick = () => openVenueDetail(v);
    state.markers.push(new maplibregl.Marker({ element: el }).setLngLat([v.lng, v.lat]).addTo(state.map));
  });
}

function renderPrefMap() {
  const covMap = new Map((state.coverage || []).map((c) => [c.pref_code, c]));
  $('japan-svg').innerHTML = PREF_GRID.map(([code, name, col, row]) => {
    const c = covMap.get(code);
    const fill = c?.status === 'active' ? '#0d9488' : c?.status === 'requestable' ? '#f59e0b' : '#9ca3af';
    const x = col * 24 + 8, y = row * 24 + 8;
    return \`<g class="pref-tile" data-pref="\${code}" data-name="\${name}">
      <rect x="\${x}" y="\${y}" width="22" height="22" rx="4" fill="\${fill}" />
      <text x="\${x + 11}" y="\${y + 11}" class="pref-label">\${name.slice(0, 2)}</text>
    </g>\`;
  }).join('');

  document.querySelectorAll('.pref-tile').forEach((g) => {
    g.onclick = () => {
      state.pref = g.dataset.pref;
      state.lat = null;
      state.lng = null;
      state.label = g.dataset.name;
      $('center-label').textContent = \`都道府県: \${g.dataset.name}\`;
      fetchDiscovery();
    };
  });
}

function applyLocation(lat, lng, label) {
  state.lat = lat;
  state.lng = lng;
  state.pref = '';
  state.label = label;
  $('center-label').textContent = \`\${label}（\${state.radius}km圏）\`;
  renderSavedPlaces();
  fetchDiscovery();
}

async function fetchDiscovery() {
  const params = new URLSearchParams();
  if (state.lat != null && state.lng != null) {
    params.set('lat', String(state.lat));
    params.set('lng', String(state.lng));
    params.set('radius', String(state.radius));
  }
  if (state.pref) params.set('pref', state.pref);
  if (state.genre && state.genre !== 'all') params.set('genre', state.genre);
  if (state.keyword) params.set('q', state.keyword);
  if (state.ongoing) params.set('ongoing', '1');

  const res = await fetch('/saiji/api/discover?' + params.toString());
  state.data = await res.json();
  $('today-badge').textContent = \`基準日(JST): \${state.data.today_jst}\`;
  renderGenres();
  renderResults();
  syncMapMarkers();
}

function renderGenres() {
  const genres = [{ id: 'all', name: 'すべて', icon: '🍽️', event_count: '' }, ...(state.data?.genres || [])];
  $('genre-bar').innerHTML = genres.map((g) => \`
    <button class="genre-chip \${state.genre === g.id ? 'active' : ''}" data-genre="\${g.id}">
      <span>\${g.icon}</span><span>\${g.name}</span>\${g.event_count !== '' ? \`<small>(\${g.event_count})</small>\` : ''}
    </button>
  \`).join('');
  document.querySelectorAll('.genre-chip').forEach((b) => {
    b.onclick = () => { state.genre = b.dataset.genre; fetchDiscovery(); };
  });
}

function renderStopAccess(rail, bus, prefCode, muniCode) {
  const railHtml = (rail || []).map((s) =>
    \`<div class="stop-row"><span>🚃 \${s.name}（\${s.line_name}）</span><b>\${s.distance_km.toFixed(2)}km</b></div>\`
  ).join('') || '<div class="stop-row" style="color:#9ca3af;">近隣の鉄道駅データなし</div>';

  const busHtml = (bus || []).map((s) =>
    \`<div class="stop-row"><span>🚌 \${s.name}\${s.platform_code ? ' [' + s.platform_code + ']' : ''}（\${s.line_name}）</span><b>\${s.distance_km.toFixed(2)}km</b></div>\`
  ).join('');

  return \`
    <div class="stop-box">
      <div style="font-weight:700;margin-bottom:4px;">🚉 会場アクセス（鉄道・路線バス）</div>
      \${railHtml}
      \${busHtml || \`<div class="vote-banner">
        <span>🚌 この自治体のバス停データは未登録です</span>
        <button class="btn sm" data-vote-pref="\${prefCode}" data-vote-muni="\${muniCode}">＋ バス停追加を投票</button>
      </div>\`}
    </div>
  \`;
}

function bindVoteButtons() {
  document.querySelectorAll('[data-vote-pref]').forEach((btn) => {
    btn.onclick = async () => {
      btn.disabled = true;
      const res = await fetch('/saiji/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pref_code: btn.dataset.votePref, muni_code: btn.dataset.voteMuni })
      });
      const data = await res.json();
      addVotePoints(1);
      renderSavedPlaces();
      btn.textContent = \`投票完了 (\${data.vote_count}/\${data.threshold})\`;
    };
  });
}

function renderResults() {
  if (!state.data) return;
  const { events = [], venues = [], brands = [] } = state.data;
  $('cnt-events').textContent = String(events.length);
  $('cnt-venues').textContent = String(venues.length);
  $('cnt-brands').textContent = String(brands.length);

  const box = $('result-container');
  if (state.activeTab === 'events') {
    if (!events.length) {
      box.innerHTML = '<div class="empty">条件に一致する開催予定の飲食催事が見つかりませんでした。半径を広げるか「全国一覧」をお試しください。</div>';
      return;
    }
    box.innerHTML = \`<div class="card-grid">\${events.map((ev, i) => \`
      <article class="biz-card variant-\${ev.card_variant || 'department_fair'}" data-ev-idx="\${i}">
        <div class="biz-body">
          <div class="biz-meta">
            <span>\${ev.is_ongoing_today ? '<span class="badge live">本日開催中</span>' : '<span class="badge upcoming">開催予定</span>'} \${ev.source_type === 'both' ? '<span class="badge both">公式×店舗照合済</span>' : ''}</span>
            <span>\${ev.distance_km != null ? \`約 \${ev.distance_km} km\` : ''}</span>
          </div>
          <h3 class="biz-title">\${ev.title}</h3>
          <div class="biz-venue">📍 \${ev.venue.name} \${ev.venue.station_direct ? '<span class="badge direct">駅直結</span>' : ''}</div>
          <div style="font-size:.77rem;color:#4b5563;">🗓️ \${ev.start_date} 〜 \${ev.end_date}\${ev.last_day_closing_time ? \`（最終日 \${ev.last_day_closing_time}閉場）\` : ''}</div>
          <div class="biz-brands">
            \${ev.exhibitors.slice(0, 4).map((x) => \`<span class="brand-tag">🍴 \${x.brand_name}</span>\`).join('')}
            \${ev.exhibitors.length > 4 ? \`<span class="brand-tag">+\${ev.exhibitors.length - 4}店</span>\` : ''}
          </div>
        </div>
        <div class="biz-footer">
          <span>\${ev.nearest_rail[0] ? \`🚃 \${ev.nearest_rail[0].name} (\${ev.nearest_rail[0].distance_km.toFixed(1)}km)\` : '会場アクセス詳細'}</span>
          <span>\${ev.nearest_bus[0] ? \`🚌 \${ev.nearest_bus[0].name}\` : '詳細を見る →'}</span>
        </div>
      </article>
    \`).join('')}</div>\`;

    document.querySelectorAll('[data-ev-idx]').forEach((el) => {
      el.onclick = () => openEventDetail(events[Number(el.dataset.evIdx)]);
    });
  } else if (state.activeTab === 'venues') {
    box.innerHTML = venues.length
      ? \`<div class="card-grid">\${venues.map((v, i) => \`
          <article class="biz-card variant-department_fair" data-v-idx="\${i}">
            <div class="biz-body">
              <div class="biz-meta"><span>🏬 開催予定 \${v.active_event_count}件</span><span>\${v.distance_km != null ? \`約 \${v.distance_km} km\` : ''}</span></div>
              <h3 class="biz-title">\${v.name}</h3>
              <div class="biz-venue">\${v.address}</div>
              <div style="font-size:.76rem;color:#6b7280;">\${v.floor_note || ''}</div>
              <div class="biz-brands">\${v.upcoming_events.map((e) => \`<span class="brand-tag">\${e.title}</span>\`).join('')}</div>
            </div>
            <div class="biz-footer"><span>\${v.nearest_rail[0] ? \`🚃 \${v.nearest_rail[0].name}\` : ''}</span><span>会場詳細 →</span></div>
          </article>
        \`).join('')}</div>\`
      : '<div class="empty">該当する会場がありません。</div>';
    document.querySelectorAll('[data-v-idx]').forEach((el) => {
      el.onclick = () => openVenueDetail(venues[Number(el.dataset.vIdx)]);
    });
  } else {
    box.innerHTML = brands.length
      ? \`<div class="card-grid">\${brands.map((b) => \`
          <article class="biz-card variant-brand_popup">
            <div class="biz-body">
              <div class="biz-meta"><span>🏪 出店スケジュール \${b.appearances.length}件</span></div>
              <h3 class="biz-title">\${b.name}</h3>
              <p style="font-size:.78rem;color:#4b5563;margin:4px 0 8px;">\${b.summary || ''}</p>
              \${b.appearances.map((a) => \`
                <div style="padding:6px 8px;border-radius:8px;background:#fff1f2;margin-bottom:5px;font-size:.76rem;">
                  <b>📍 \${a.venue_name}</b>（\${a.exhibit_start_date}〜\${a.exhibit_end_date}）<br/>
                  <span>\${a.featured_menu || a.event_title}</span>
                </div>
              \`).join('')}
            </div>
            <div class="biz-footer"><span>\${b.official_url ? \`<a href="\${b.official_url}" target="_blank" rel="noopener">公式サイト ↗</a>\` : ''}</span><span></span></div>
          </article>
        \`).join('')}</div>\`
      : '<div class="empty">該当する出店ブランドがありません。</div>';
  }
}

function openModal(html) {
  $('detail-body').innerHTML = html;
  $('detail-modal').style.display = 'flex';
  const closeBtn = $('modal-close-btn');
  if (closeBtn) closeBtn.onclick = () => { $('detail-modal').style.display = 'none'; };
  bindVoteButtons();
}

function openEventDetail(ev) {
  openModal(\`
    <div style="display:flex;justify-content:space-between;align-items:start;gap:10px;">
      <div>
        <span class="badge \${ev.is_ongoing_today ? 'live' : 'upcoming'}">\${ev.is_ongoing_today ? '本日開催中' : '開催予定'}</span>
        <h2 style="margin:6px 0 4px;font-size:1.15rem;">\${ev.title}</h2>
        <div style="font-size:.82rem;color:#4b5563;">📍 \${ev.venue.name}（\${ev.venue.address}）</div>
      </div>
      <button id="modal-close-btn" class="btn ghost sm">閉じる</button>
    </div>
    <p style="font-size:.84rem;line-height:1.55;margin:10px 0;">\${ev.summary || ''}</p>
    <div style="font-size:.8rem;background:#f9fafb;padding:9px 11px;border-radius:9px;">
      🗓️ <b>会期:</b> \${ev.start_date} 〜 \${ev.end_date} ／ <b>営業時間:</b> \${ev.regular_hours || '施設準拠'}\${ev.last_day_closing_time ? \`（最終日 \${ev.last_day_closing_time}閉場）\` : ''}<br/>
      🍴 <b>イートイン:</b> \${ev.has_eat_in ? 'あり' : 'テイクアウト中心'} ／ <b>入場:</b> \${ev.admission_type === 'free' ? '無料' : 'チケット制'}
      \${ev.official_url ? \` ／ <a href="\${ev.official_url}" target="_blank" rel="noopener">公式案内ページ ↗</a>\` : ''}
    </div>
    <h3 style="font-size:.9rem;margin:12px 0 6px;">🏪 注目出店ブランド・限定メニュー（\${ev.exhibitors.length}店）</h3>
    \${ev.exhibitors.map((x) => \`
      <div style="padding:8px 10px;border:1px solid var(--border);border-radius:9px;margin-bottom:6px;font-size:.8rem;">
        <b>\${x.brand_name}</b> <span class="badge upcoming">\${x.serving_style === 'eat_in' ? 'イートイン' : x.serving_style === 'packaged' ? '物販・土産' : '実演・テイクアウト'}</span>
        <span style="color:#6b7280;font-size:.74rem;">（\${x.exhibit_start_date}〜\${x.exhibit_end_date}）</span><br/>
        <span>\${x.featured_menu || ''}</span>
      </div>
    \`).join('') || '<div style="font-size:.8rem;color:#6b7280;">出店店舗情報は順次更新されます。</div>'}
    \${renderStopAccess(ev.nearest_rail, ev.nearest_bus, ev.venue.pref_code, ev.venue.muni_code)}
  \`);
}

function openVenueDetail(v) {
  openModal(\`
    <div style="display:flex;justify-content:space-between;align-items:start;">
      <div>
        <h2 style="margin:0 0 4px;font-size:1.12rem;">🏬 \${v.name}</h2>
        <div style="font-size:.82rem;color:#4b5563;">\${v.address} \${v.floor_note ? '／ ' + v.floor_note : ''}</div>
      </div>
      <button id="modal-close-btn" class="btn ghost sm">閉じる</button>
    </div>
    <h3 style="font-size:.9rem;margin:12px 0 6px;">🎪 開催・予定催事</h3>
    \${v.upcoming_events.map((e) => \`<div style="padding:7px 9px;border:1px solid var(--border);border-radius:8px;margin-bottom:5px;font-size:.8rem;"><b>\${e.title}</b>（\${e.start_date}〜\${e.end_date}）</div>\`).join('')}
    \${renderStopAccess(v.nearest_rail, v.nearest_bus, v.pref_code, v.muni_code)}
  \`);
}

$('detail-modal').onclick = (e) => { if (e.target === $('detail-modal')) $('detail-modal').style.display = 'none'; };

$('postal-btn').onclick = async () => {
  const q = $('postal-input').value.trim();
  if (!q) return;
  const res = await fetch('/saiji/api/postal?q=' + encodeURIComponent(q));
  const data = await res.json();
  if (!res.ok) return alert(data.error || '地点が見つかりませんでした');
  applyLocation(data.lat, data.lng, data.label || q);
};
$('postal-input').onkeydown = (e) => { if (e.key === 'Enter') $('postal-btn').click(); };

$('gps-btn').onclick = () => {
  if (!navigator.geolocation) return alert('お使いのブラウザは位置情報に対応していません');
  navigator.geolocation.getCurrentPosition(
    (pos) => applyLocation(pos.coords.latitude, pos.coords.longitude, '現在地'),
    () => alert('現在地を取得できませんでした')
  );
};

$('radius-select').onchange = (e) => {
  state.radius = Number(e.target.value);
  if (state.lat != null) applyLocation(state.lat, state.lng, state.label);
};
$('save-place-btn').onclick = () => saveCurrentPlace();
$('nationwide-btn').onclick = () => {
  state.lat = null;
  state.lng = null;
  state.pref = '';
  state.label = '全国';
  $('center-label').textContent = '指定なし（全国）';
  renderSavedPlaces();
  fetchDiscovery();
};

$('search-btn').onclick = () => {
  state.keyword = $('kw-input').value.trim();
  state.ongoing = $('ongoing-chk').checked;
  fetchDiscovery();
};
$('kw-input').onkeydown = (e) => { if (e.key === 'Enter') $('search-btn').click(); };
$('ongoing-chk').onchange = () => $('search-btn').click();

document.querySelectorAll('.tab').forEach((t) => {
  t.onclick = () => {
    document.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
    t.classList.add('active');
    state.activeTab = t.dataset.tab;
    renderResults();
  };
});

$('mode-vector').onclick = () => {
  $('mode-vector').classList.add('active');
  $('mode-pref').classList.remove('active');
  $('vector-map-wrap').style.display = 'block';
  $('japan-map-wrap').style.display = 'none';
  if (state.map) state.map.resize();
};
$('mode-pref').onclick = () => {
  $('mode-pref').classList.add('active');
  $('mode-vector').classList.remove('active');
  $('vector-map-wrap').style.display = 'none';
  $('japan-map-wrap').style.display = 'block';
};

(async () => {
  renderSavedPlaces();
  initVectorMap();
  try {
    const covRes = await fetch('/saiji/api/coverage');
    state.coverage = await covRes.json();
    renderPrefMap();
  } catch {}
  await fetchDiscovery();
})();
</script>
</body>
</html>`;
}
