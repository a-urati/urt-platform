export const CORE_SCRIPT = `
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

    function sanitizeCssColor(rawColor, fallback) {
      const hexRe = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
      const varRe = /^var\\(--[A-Za-z0-9_-]+(?:\\s*,\\s*#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8}))?\\)$/;
      const fbRaw = String(fallback || '').trim();
      const safeFallback = hexRe.test(fbRaw) ? fbRaw : '#0b6e4f';
      const raw = String(rawColor || '').trim();
      if (hexRe.test(raw) || varRe.test(raw)) return raw;
      return safeFallback;
    }

    function sanitizeHttpUrl(rawUrl, fallback) {
      const fb = fallback !== undefined ? String(fallback) : '';
      const raw = String(rawUrl || '').trim();
      if (!raw) return fb;
      const lower = raw.toLowerCase();
      if (!lower.startsWith('https://') && !lower.startsWith('http://')) return fb;
      if (/[\\s<>"'\\x00-\\x1f\\x7f]/.test(raw)) return fb;
      if (typeof URL === 'function') {
        try {
          const parsed = new URL(raw);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return fb;
        } catch (_) {
          return fb;
        }
      }
      return raw;
    }

    function renderTrainFaceIconHtml(lineColor, extraClass, variant) {
      const safeColor = sanitizeCssColor(lineColor, '#0b6e4f');
      const cls = extraClass ? ('train-face-icon ' + extraClass) : 'train-face-icon';
      if (variant === 'fav') {
        return '<svg class="' + cls + ' is-fav" viewBox="0 0 24 22" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
          '<rect x="2" y="2" width="20" height="18" rx="4" fill="#fffdf5" stroke="#475569" stroke-width="1.6"/>' +
          '<rect x="5" y="4.5" width="14" height="4.8" rx="1.3" fill="#334155"/>' +
          '<rect x="2.8" y="10.5" width="18.4" height="2.8" fill="' + safeColor + '" stroke="rgba(15,23,42,0.16)" stroke-width="0.4"/>' +
          '<circle cx="5.8" cy="16.9" r="1.05" fill="#64748b"/>' +
          '<circle cx="18.2" cy="16.9" r="1.05" fill="#64748b"/>' +
          '<circle cx="12" cy="16.7" r="2.7" fill="#f59e0b" stroke="#92400e" stroke-width="0.55"/>' +
          '<path d="M12 15.1L13.4 16.7L12 18.3L10.6 16.7Z" fill="#fffbeb"/>' +
        '</svg>';
      }
      return '<svg class="' + cls + '" viewBox="0 0 24 22" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<rect x="2" y="2" width="20" height="18" rx="4" fill="#ffffff" stroke="#1e293b" stroke-width="1.8"/>' +
        '<rect x="5" y="4.8" width="14" height="5.5" rx="1.4" fill="#1e293b"/>' +
        '<rect x="2.9" y="11.7" width="18.2" height="3.2" fill="' + safeColor + '" stroke="rgba(15,23,42,0.18)" stroke-width="0.4"/>' +
        '<circle cx="6.8" cy="17.2" r="1.2" fill="#475569"/>' +
        '<circle cx="17.2" cy="17.2" r="1.2" fill="#475569"/>' +
      '</svg>';
    }

    const PINNED_FARES_STORAGE_KEY = 'trp_pinned_fares_v1';
    const STATION_USAGE_STORAGE_KEY = 'trp_station_usage_v1';
    const PINNED_ORIGINS_STORAGE_KEY = 'trp_pinned_origins_v1';
    const SHOW_ZERO_FARES_STORAGE_KEY = 'trp_show_zero_fares_v1';
    const PICKER_GROUP_BY_LINE_STORAGE_KEY = 'trp_picker_group_by_line_v1';
    const AC_SECTIONS_STORAGE_KEY = 'trp_ac_sections_v1';
    const QUICK_CHIP_STYLE_STORAGE_KEY = 'trp_quick_chip_style_v1';
    const FARE_CATALOG_OPEN_STORAGE_KEY = 'trp_fare_catalog_open_v1';
    const HISTORY_ENABLED_STORAGE_KEY = 'trp_history_enabled_v1';
    const FOLD_DEFAULT_STORAGE_KEY = 'trp_routemap_fold_default_v1';
    const REPEAT_PROGRESS_STORAGE_KEY = 'trp_repeat_progress_v1';
    const REPEAT_UI_STYLE_STORAGE_KEY = 'trp_repeat_ui_style_v1';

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



    function readStorage(key, fallback) {
      try {
        const val = localStorage.getItem(key);
        return val === null ? fallback : val;
      } catch (_) {
        return fallback;
      }
    }
    let storageProbeOk = null;
    let storageWriteFailed = false;
    let storageErrorKind = '';
    function classifyStorageError(e) {
      const name = e && e.name ? String(e.name) : '';
      if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') return 'quota';
      return 'blocked';
    }
    function getStorageIssue() {
      if (storageWriteFailed) return storageErrorKind || 'blocked';
      if (storageProbeOk === null) {
        try {
          const probeKey = '__trp_storage_probe__';
          localStorage.setItem(probeKey, '1');
          localStorage.removeItem(probeKey);
          storageProbeOk = true;
        } catch (e) {
          storageProbeOk = false;
          storageErrorKind = classifyStorageError(e);
        }
      }
      return storageProbeOk ? '' : (storageErrorKind || 'blocked');
    }
    function writeStorage(key, value) {
      try {
        localStorage.setItem(key, value);
        storageProbeOk = true;
        storageWriteFailed = false;
        storageErrorKind = '';
        return true;
      } catch (e) {
        storageWriteFailed = true;
        storageErrorKind = classifyStorageError(e);
        console.warn('[TRP] localStorageへの書き込みに失敗:', key, e);
        return false;
      }
    }
    function removeStorage(key) {
      try {
        localStorage.removeItem(key);
        if (storageErrorKind === 'quota') {
          storageWriteFailed = false;
          storageErrorKind = '';
        }
        return true;
      } catch (e) {
        console.warn('[TRP] localStorageからの削除に失敗:', key, e);
        return false;
      }
    }
    function readStorageBool(key, defaultTrue) {
      const raw = readStorage(key, defaultTrue ? '1' : '0');
      return !(raw === '0' || raw === 'false');
    }
    function writeStorageBool(key, enabled) {
      return writeStorage(key, enabled ? '1' : '0');
    }
    function readStorageJson(key, fallback) {
      const raw = readStorage(key, null);
      if (!raw) return fallback;
      try { return JSON.parse(raw); } catch (_) { return fallback; }
    }
    function writeStorageJson(key, value) {
      try {
        return writeStorage(key, JSON.stringify(value));
      } catch (e) {
        console.warn('[TRP] JSON直列化に失敗:', key, e);
        return false;
      }
    }

    // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:POLICY_REGISTRY]
    // ランキング／貢献ポイントによる枠拡張・機能開放の差し替え窓口。
    // 現状は全員に初期値を返す。各UIは上限・解放可否を必ずこの窓口経由で参照し、
    // 機能整理で上限チェックや拡張スロットを削除しないこと。
    const RankingUnlockPolicy = {
      getMaxPinnedOrigins: () => 8,       // 固定始点駅の上限（将来: ランクに応じて 8 → 12 → 20）
      getMaxSavedLines: () => 0,          // お気に入り路線の上限（0=無制限。将来: 基本枠＋拡張枠）
      getMaxPinnedFares: () => 0,         // 狙い目運賃の上限（0=無制限。将来: 基本枠＋拡張枠）
      getMaxSplitStops: () => 3,          // 分割途中下車の最大回数（将来: 3回/4分割の開放枠候補）
      getMaxSplitExtra: () => 500,        // UI上の許容上乗せ上限（API上限500円に同期済。将来: ランク別開放枠候補）
      getMaxSplitMustStops: () => 3,      // 必須途中下車駅の上限（現行3駅。将来: 手繰りプランナー・貢献ランク連携枠）
      getMaxSavedSplitRoutes: () => 3,    // 保存できる発着ルート（発駅→着駅）の上限（初期3区間。将来: ランクアップで段階解放）
      getMaxPlansPerSplitRoute: () => 3,  // 1発着ルートあたり保存できる分割下車プラン案の上限（初期3案。将来: ランクアップで段階解放）
      canUseSplitModeSwitch: () => false, // バックエンド休眠パラメータ mode='saving'|'recovery' 切替
      canUseAuditMissionBoard: () => false // 休眠API /api/fares/audit 接続用
    };

    function loadShowZeroFares() {
      return readStorageBool(SHOW_ZERO_FARES_STORAGE_KEY, true);
    }
    function saveShowZeroFares(show) {
      writeStorageBool(SHOW_ZERO_FARES_STORAGE_KEY, show);
    }
    function loadPickerGroupByLine() {
      return readStorageBool(PICKER_GROUP_BY_LINE_STORAGE_KEY, true);
    }
    function savePickerGroupByLine(enabled) {
      writeStorageBool(PICKER_GROUP_BY_LINE_STORAGE_KEY, enabled);
    }
    function loadAcSectionStates() {
      const defaults = { pinned: true, history: true, quick: false };
      const parsed = readStorageJson(AC_SECTIONS_STORAGE_KEY, null);
      if (!parsed || typeof parsed !== 'object') return defaults;
      return {
        pinned: typeof parsed.pinned === 'boolean' ? parsed.pinned : defaults.pinned,
        history: typeof parsed.history === 'boolean' ? parsed.history : defaults.history,
        quick: typeof parsed.quick === 'boolean' ? parsed.quick : defaults.quick
      };
    }
    function saveAcSectionStates(states) {
      writeStorageJson(AC_SECTIONS_STORAGE_KEY, {
        pinned: Boolean(states && states.pinned),
        history: Boolean(states && states.history),
        quick: Boolean(states && states.quick)
      });
    }
    function loadQuickChipStyle() {
      const raw = readStorage(QUICK_CHIP_STYLE_STORAGE_KEY, 'dots');
      return raw === 'count' ? 'count' : 'dots';
    }
    function saveQuickChipStyle(style) {
      writeStorage(QUICK_CHIP_STYLE_STORAGE_KEY, style === 'count' ? 'count' : 'dots');
    }
    function loadRouteMapFoldDefault() {
      return readStorageBool(FOLD_DEFAULT_STORAGE_KEY, true);
    }
    function saveRouteMapFoldDefault(enabled) {
      writeStorageBool(FOLD_DEFAULT_STORAGE_KEY, enabled);
    }
    function loadRepeatUiStyle() {
      const raw = readStorage(REPEAT_UI_STYLE_STORAGE_KEY, 'bar');
      return raw === 'modal' ? 'modal' : 'bar';
    }
    function saveRepeatUiStyle(style) {
      writeStorage(REPEAT_UI_STYLE_STORAGE_KEY, style === 'modal' ? 'modal' : 'bar');
    }
    function isHistoryEnabled() {
      return readStorageBool(HISTORY_ENABLED_STORAGE_KEY, true);
    }
    function setHistoryEnabled(enabled) {
      writeStorageBool(HISTORY_ENABLED_STORAGE_KEY, enabled);
      renderFrequentOriginsChips();
    }

    const StationRegistry = {
      allStations: [],
      byId: new Map(),
      byNormName: new Map(),
      byKana: new Map(),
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
      splitAllowBacktrack: false,
      splitStrictTargetOnly: false,
      lineAdvisorSeq: 0,
      lineAdvisorOpen: false,
      selectedTargetFares: new Set(),
      maxStops: 2,
      maxExtra: 100,
      splitMustStops: [],
      pinnedFares: [],
      savedNearLines: [],
      showZeroFares: loadShowZeroFares(),
      fareCatalogOpen: null,
      cockpitDraftFare: null,
      cockpitDraftOriginId: null,
      loadedReachableFares: [],
      loadedReachableStationDisplay: '',
      routeFareOverlayEnabled: true,
      routeFareOverlayFare: null,
      routeFareMapByStationId: null,
      routeFareStationId: '',
      routeFareSeq: 0,
      openRouteAreas: new Set(),
      openZeroRouteAreas: new Set(),
      lastSplitData: null,
      lastSplitFromStation: null,
      lastSplitToStation: null,
      lastSplitQuery: null,
      lastSplitAltSwapMap: new Map(),
      acGroupByLine: loadPickerGroupByLine(),
      acSectionStates: loadAcSectionStates(),
      quickChipStyle: loadQuickChipStyle(),
      routeMapCollapseIntermediate: loadRouteMapFoldDefault(),
      toggledFoldKeys: new Set(),
      expandedFoldContextKey: '',
      routeMapPendingStation: null,
      previousReachableOrigin: null,
      routeMapBrowseDir: null,
      routeMapDirLineName: '',
      routeMapAutoScrollUntil: 0,
      routeMapWatchersBound: false,
      routeLineHitCache: null,
      reachableActiveLineOnly: false,
      nearLineCandidates: [],
      highFareOpen: null,
      highFareRemember: null,
      highFareSuicaOnly: false,
      lastSplitRenderedCandidates: new Map(),
      routeLineStepList: [],
      routeLineTabsOpen: false,
      routeMapCollapsed: true,
      splitCarriedFromJourney: null,
      journeyMiniDockScrollBound: false,
      repeatUiStyle: loadRepeatUiStyle(),
      repeatModalOpen: false,
      repeatActiveMonth: '',
      repeatPrevEditEnabled: false,
      repeatLastUndo: null
    };

    function getSplitMustStopIds() {
      return Array.isArray(AppState.splitMustStops)
        ? AppState.splitMustStops
            .map((x) => (x && typeof x === 'object' ? String(x.id || '') : String(x || '')))
            .filter(Boolean)
        : [];
    }

    function resetReachableSearchState(opts) {
      const o = opts || {};
      AppState.loadedReachableStationId = '';
      AppState.loadedReachableFares = [];
      AppState.loadedReachableStationDisplay = '';
      AppState.selectedReachableFare = null;
      if (!o.keepDraft) {
        AppState.cockpitDraftFare = null;
        AppState.cockpitDraftOriginId = null;
      }
      AppState.routeFareOverlayFare = null;
      AppState.lastReachableFromId = '';
      AppState.lastReachableFromName = '';
      AppState.lastReachableFare = null;
      AppState.lastReachableStations = [];
      AppState.lastReachableHeader = '';
      if (AppState.lastSearchMode === 'reachable') {
        AppState.lastSearchMode = '';
        const resBox = document.getElementById('results');
        if (resBox) resBox.classList.add('hidden');
      }
    }

    function resetSplitSearchState(opts) {
      const o = opts || {};
      if (o.clearStation) AppState.loadedSplitStationId = '';
      if (o.clearTargetSelection && typeof clearSplitTargetSelection === 'function') {
        clearSplitTargetSelection({ silent: true });
      }
      AppState.lastSplitData = null;
      if (o.clearFromStation) AppState.lastSplitFromStation = null;
      AppState.lastSplitToStation = null;
      AppState.lastSplitQuery = null;
      if (AppState.lastSplitAltSwapMap && typeof AppState.lastSplitAltSwapMap.clear === 'function') {
        AppState.lastSplitAltSwapMap.clear();
      }
      if (AppState.lastSplitRenderedCandidates instanceof Map) {
        AppState.lastSplitRenderedCandidates.clear();
      }
      if (AppState.lastSearchMode === 'split') {
        AppState.lastSearchMode = '';
        const resBox = document.getElementById('results');
        if (resBox) resBox.classList.add('hidden');
      }
      if (typeof syncSplitSearchButtonDirty === 'function') syncSplitSearchButtonDirty(false);
    }
    function loadStationUsage() {
      const parsed = readStorageJson(STATION_USAGE_STORAGE_KEY, {});
      return parsed && typeof parsed === 'object' ? parsed : {};
    }
    function clearStationUsage() {
      removeStorage(STATION_USAGE_STORAGE_KEY);
      renderFrequentOriginsChips();
    }
    function recordStationUsage(stationId, stationName, isOrigin) {
      if (!isHistoryEnabled()) return;
      if (!stationId || !stationName) return;
      const countAsOrigin = isOrigin !== false;
      try {
        const usage = loadStationUsage();
        const nowTs = Date.now();
        const prev = usage[stationId] || { name: stationName, count: 0, originCount: 0, lastUsed: 0 };
        const prevOrigin = prev.originCount != null ? Number(prev.originCount || 0) : Number(prev.count || 0);
        const isBurstDup = Number(prev.count || 0) > 0 && Number(prev.lastUsed || 0) > 0 && (nowTs - Number(prev.lastUsed || 0)) < 2500;
        usage[stationId] = {
          name: cleanDisplayStation(stationName),
          count: Number(prev.count || 0) + (isBurstDup ? 0 : 1),
          originCount: prevOrigin + (countAsOrigin && !isBurstDup ? 1 : 0),
          lastUsed: nowTs
        };
        const saved = writeStorageJson(STATION_USAGE_STORAGE_KEY, usage);
        if (!saved) {
          console.warn('[TRP] 検索履歴をlocalStorageに保存できませんでした（プライベート閲覧または容量制限の可能性があります）');
        }
        renderFrequentOriginsChips();
      } catch (e) {
        console.warn('[TRP] 検索履歴の保存処理で例外:', e);
      }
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


    function getSavedNearLinesSafe() {
      if (typeof loadSavedNearLines === 'function') return loadSavedNearLines();
      return Array.isArray(AppState.savedNearLines) ? AppState.savedNearLines : [];
    }

    function getPriorityRouteContext() {
      const activeLine = AppState.activeRouteLine || '';
      const rawFavs = getSavedNearLinesSafe();
      const allFavLines = rawFavs.filter(Boolean);
      const allFavSet = new Set(allFavLines);
      const isActiveFav = Boolean(activeLine && allFavSet.has(activeLine));
      const favLines = allFavLines.filter((ln) => ln !== activeLine);
      const favSet = new Set(favLines);
      const favOrder = new Map();
      favLines.forEach((ln, idx) => favOrder.set(ln, idx));
      return { activeLine, isActiveFav, allFavLines, allFavSet, favLines, favSet, favOrder };
    }

    function getOrderedStationLines(stationNameOrObj, opts) {
      const lines = getStationLines(stationNameOrObj);
      if (!lines || lines.length <= 1) return lines ? lines.slice() : [];
      const prio = (opts && opts.prioritizeActiveAndFav) ? getPriorityRouteContext() : null;
      const tierOf = (ln) => {
        if (!prio) return 2;
        if (prio.activeLine && ln === prio.activeLine) return 0;
        if (prio.favSet.has(ln)) return 1;
        return 2;
      };
      return lines.slice().sort((a, b) => {
        if (prio) {
          const ta = tierOf(a);
          const tb = tierOf(b);
          if (ta !== tb) return ta - tb;
          if (ta === 1) return (prio.favOrder.get(a) ?? 999) - (prio.favOrder.get(b) ?? 999);
        }
        const ra = capitalLineRank(a);
        const rb = capitalLineRank(b);
        if (ra !== rb) return ra - rb;
        return a.localeCompare(b, 'ja');
      });
    }

    function getStationPreferredLine(stationId, opts) {
      const ordered = getOrderedStationLines({ station_id: stationId }, opts);
      return ordered.length > 0 ? ordered[0] : 'その他路線';
    }

    function groupStationsByPreferredLine(stations, opts) {
      const prio = (opts && opts.prioritizeActiveAndFav) ? getPriorityRouteContext() : null;
      const groups = new Map();
      for (const st of stations) {
        const sid = st.id || st.station_id;
        const lineName = getStationPreferredLine(sid, opts);
        let bucket = groups.get(lineName);
        if (!bucket) { bucket = []; groups.set(lineName, bucket); }
        bucket.push(st);
      }
      const areaOrder = { CAPITAL: 0, KANTO_SUB: 1, KOSHIN_NORTH: 2, TOHOKU: 3 };
      const getPriorityTier = (ln) => {
        if (!prio) return 2;
        if (prio.activeLine && ln === prio.activeLine) return 0;
        if (prio.favSet.has(ln)) return 1;
        return 2;
      };
      return Array.from(groups.entries()).sort((a, b) => {
        if (prio) {
          const pa = getPriorityTier(a[0]);
          const pb = getPriorityTier(b[0]);
          if (pa !== pb) return pa - pb;
          if (pa === 1 && pb === 1) {
            return (prio.favOrder.get(a[0]) ?? 999) - (prio.favOrder.get(b[0]) ?? 999);
          }
        }
        const ra = capitalLineRank(a[0]);
        const rb = capitalLineRank(b[0]);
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

    function parseNullableFiniteNumber(raw) {
      if (raw === null || raw === undefined || raw === '') return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : null;
    }

    function escapeHtml(raw) {
      return String(raw == null ? '' : raw)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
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

    function normalizeStationKey(raw) {
      return cleanDisplayStation(raw).replaceAll('ヶ', 'ケ');
    }

    function getStationLines(stationNameOrObj) {
      if (stationNameOrObj && typeof stationNameOrObj === 'object') {
        const sid = stationNameOrObj.station_id || stationNameOrObj.id || '';
        if (sid) {
          return StationRegistry.linesByStationId.get(String(sid)) || [];
        }
      }
      const key = normalizeStationKey(stationNameOrObj);
      return StationRegistry.linesByNormName.get(key) || [];
    }

    function getPrimaryLineColor(stationNameOrObj) {
      const lines = getOrderedStationLines(stationNameOrObj);
      return lines.length > 0 ? getLineColor(lines[0]) : '#0b6e4f';
    }

    function formatLinesLabel(stationNameOrObj, maxCount) {
      const limit = maxCount || 2;
      const lines = getOrderedStationLines(stationNameOrObj).map(shortLineName);
      if (lines.length === 0) return '';
      const uniqueShort = [];
      for (const ln of lines) {
        if (!uniqueShort.includes(ln)) uniqueShort.push(ln);
      }
      const shown = uniqueShort.slice(0, limit).join('・');
      const extra = uniqueShort.length > limit ? '+' + (uniqueShort.length - limit) : '';
      return shown + extra;
    }

    function formatDistanceKm(stationObj) {
      if (!stationObj) return '';
      if (stationObj.distance_km != null && stationObj.distance_km !== '') {
        const km = Number(stationObj.distance_km);
        if (Number.isFinite(km) && km >= 0) return km < 1 ? Math.round(km * 1000) + 'm' : km.toFixed(1) + 'km';
      }
      if (stationObj.distance_m != null && stationObj.distance_m !== '') {
        const m = Number(stationObj.distance_m);
        if (Number.isFinite(m) && m >= 0) return m < 1000 ? Math.round(m) + 'm' : (m / 1000).toFixed(1) + 'km';
      }
      return '';
    }

    function normalizeNearestStation(s) {
      const id = String((s && (s.station_id || s.trp_station_id)) || '');
      const name = cleanDisplayStation((s && (s.station_name || s.name)) || '');
      return { id, name, distText: formatDistanceKm(s) };
    }

    const API_BASE = (window.location.pathname === '/trp' || window.location.pathname.startsWith('/trp/')) ? '/trp' : '';
    function apiUrl(path) {
      const p = String(path || '');
      return API_BASE + (p.startsWith('/') ? p : '/' + p);
    }

    async function apiJson(path, options) {
      const res = await fetch(apiUrl(path), options);
      const text = await res.text();
      let data = {};
      if (text) {
        try {
          data = JSON.parse(text);
        } catch (e) {
          if (!res.ok) throw new Error('HTTPエラー ' + res.status);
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

    function apiGet(path, options) {
      return apiJson(path, options);
    }

    const StationBinding = (() => {
      const PREF_NAME_MAP = {
        '01': '北海道', '02': '青森県', '03': '岩手県', '04': '宮城県', '05': '秋田県',
        '06': '山形県', '07': '福島県', '08': '茨城県', '09': '栃木県', '10': '群馬県',
        '11': '埼玉県', '12': '千葉県', '13': '東京都', '14': '神奈川県', '15': '新潟県',
        '16': '富山県', '17': '石川県', '18': '福井県', '19': '山梨県', '20': '長野県',
        '21': '岐阜県', '22': '静岡県', '23': '愛知県', '24': '三重県', '25': '滋賀県',
        '26': '京都府', '27': '大阪府', '28': '兵庫県', '29': '奈良県', '30': '和歌山県',
        '31': '鳥取県', '32': '島根県', '33': '岡山県', '34': '広島県', '35': '山口県',
        '36': '徳島県', '37': '香川県', '38': '愛媛県', '39': '高知県', '40': '福岡県',
        '41': '佐賀県', '42': '長崎県', '43': '熊本県', '44': '大分県', '45': '宮崎県',
        '46': '鹿児島県', '47': '沖縄県'
      };
      const SUICA_AREA_LABEL = {
        TOKYO: '首都圏',
        SENDAI: '仙台圏',
        NIIGATA: '新潟圏'
      };

      function safeClean(raw) {
        if (typeof cleanDisplayStation === 'function') return cleanDisplayStation(raw);
        return String(raw || '').trim();
      }

      function safeNorm(raw) {
        if (typeof normalizeStationKey === 'function') return normalizeStationKey(raw);
        return safeClean(raw).replaceAll('ヶ', 'ケ');
      }

      function safeHiragana(raw) {
        if (typeof toHiragana === 'function') return toHiragana(String(raw || '').trim());
        const s = String(raw || '').trim();
        let out = '';
        for (let i = 0; i < s.length; i += 1) {
          const c = s.charCodeAt(i);
          if (c >= 0x30a1 && c <= 0x30f6) out += String.fromCharCode(c - 0x60);
          else if (c !== 0x20 && c !== 0x3000) out += s.charAt(i);
        }
        return out;
      }

      function getReg() {
        return (typeof StationRegistry !== 'undefined' && StationRegistry) ? StationRegistry : null;
      }

      function pickStr(a, b) {
        const sa = (a !== undefined && a !== null) ? String(a).trim() : '';
        if (sa) return sa;
        const sb = (b !== undefined && b !== null) ? String(b).trim() : '';
        return sb;
      }

      function pickNum(a, b) {
        if (typeof a === 'number' && Number.isFinite(a)) return a;
        if (typeof b === 'number' && Number.isFinite(b)) return b;
        return null;
      }

      function toRef(raw) {
        if (!raw) return null;
        const id = raw.id ? String(raw.id).trim() : (raw.station_id ? String(raw.station_id).trim() : '');
        const reg = getReg();
        const stored = (id && reg && reg.byId && typeof reg.byId.get === 'function') ? reg.byId.get(id) : null;
        const name = safeClean(pickStr(stored ? (stored.name || stored.station_name) : '', raw.name || raw.station_name) || id);
        if (!id && !name) return null;
        const prefRaw = pickStr(stored ? stored.pref : '', raw.pref);
        const pref = prefRaw ? prefRaw.padStart(2, '0') : '';
        const prefName = pickStr(stored ? stored.prefName : '', raw.pref_name || raw.prefName) || (PREF_NAME_MAP[pref] || '');
        const suicaArea = pickStr(stored ? stored.suicaArea : '', raw.suicaArea || raw.suica_area);
        const lines = [];
        const seen = new Set();
        function pushLine(ln) {
          const s = String(ln || '').trim();
          if (s && !seen.has(s)) {
            seen.add(s);
            lines.push(s);
          }
        }
        if (id && reg && reg.linesByStationId && typeof reg.linesByStationId.get === 'function') {
          const regLines = reg.linesByStationId.get(id);
          if (Array.isArray(regLines)) regLines.forEach(pushLine);
        }
        if (stored && Array.isArray(stored.lines)) stored.lines.forEach(pushLine);
        if (Array.isArray(raw.lines)) raw.lines.forEach(pushLine);
        if (raw.line_name) pushLine(raw.line_name);
        return {
          id,
          name,
          kana: pickStr(stored ? stored.kana : '', raw.kana),
          isMajorHub: Boolean((stored && stored.isMajorHub) || raw.isMajorHub),
          suicaArea,
          pref,
          prefName,
          muni: pickStr(stored ? stored.muni : '', raw.muni),
          lines,
          lat: pickNum(stored ? stored.lat : null, raw.lat),
          lng: pickNum(stored ? stored.lng : null, raw.lng)
        };
      }

      function formatDisambigTag(ref) {
        const r = toRef(ref);
        if (!r) return '';
        const parts = [];
        if (r.lines.length > 0) parts.push(r.lines[0]);
        if (r.prefName) parts.push(r.prefName);
        else if (SUICA_AREA_LABEL[r.suicaArea]) parts.push(SUICA_AREA_LABEL[r.suicaArea]);
        if (parts.length === 0 && r.id) parts.push(r.id);
        return parts.join('・');
      }

      function formatDisambigLabel(ref) {
        const r = toRef(ref);
        if (!r) return '';
        const tag = formatDisambigTag(r);
        return tag ? (r.name + '（' + tag + '）') : r.name;
      }

      function buildDisambigLabels(candidates) {
        const refs = candidates.map((c) => toRef(c)).filter(Boolean);
        const labels = refs.map((r) => formatDisambigLabel(r));
        function countMap(arr) {
          const m = new Map();
          arr.forEach((k) => m.set(k, (m.get(k) || 0) + 1));
          return m;
        }
        let counts = countMap(labels);
        for (let i = 0; i < refs.length; i += 1) {
          if ((counts.get(labels[i]) || 0) > 1 && refs[i].lines.length > 1) {
            const extra = [refs[i].lines.slice(0, 2).join('/')];
            if (refs[i].prefName) extra.push(refs[i].prefName);
            else if (SUICA_AREA_LABEL[refs[i].suicaArea]) extra.push(SUICA_AREA_LABEL[refs[i].suicaArea]);
            labels[i] = refs[i].name + '（' + extra.join('・') + '）';
          }
        }
        counts = countMap(labels);
        for (let i = 0; i < refs.length; i += 1) {
          if ((counts.get(labels[i]) || 0) > 1) {
            const parts = [];
            if (refs[i].lines.length > 0) parts.push(refs[i].lines[0]);
            if (refs[i].prefName) parts.push(refs[i].prefName);
            parts.push(refs[i].muni ? ('市区町村:' + refs[i].muni) : refs[i].id);
            labels[i] = refs[i].name + '（' + parts.join('・') + '）';
          }
        }
        counts = countMap(labels);
        for (let i = 0; i < refs.length; i += 1) {
          if ((counts.get(labels[i]) || 0) > 1) {
            const base = labels[i];
            if (base.endsWith('）')) {
              labels[i] = base.slice(0, -1) + '・' + refs[i].id + '）';
            } else {
              labels[i] = refs[i].name + '（' + refs[i].id + '）';
            }
          }
        }
        return refs.map((ref, idx) => ({ ref, label: labels[idx] }));
      }

      function rebuildLabelIndex() {
        const reg = getReg();
        if (!reg || !reg.byNormNameList) return;
        if (!reg.byDisambigLabel) reg.byDisambigLabel = new Map();
        if (!reg.disambigLabelById) reg.disambigLabelById = new Map();
        reg.byDisambigLabel.clear();
        reg.disambigLabelById.clear();
        reg.byNormNameList.forEach((peers) => {
          if (!Array.isArray(peers) || peers.length < 2) return;
          const entries = buildDisambigLabels(peers);
          const labelCounts = new Map();
          const stdCounts = new Map();
          entries.forEach((entry) => {
            labelCounts.set(entry.label, (labelCounts.get(entry.label) || 0) + 1);
            const std = formatDisambigLabel(entry.ref);
            if (std) stdCounts.set(std, (stdCounts.get(std) || 0) + 1);
          });
          entries.forEach((entry) => {
            if (entry.ref && entry.ref.id && entry.label) {
              reg.disambigLabelById.set(entry.ref.id, entry.label);
            }
            if ((labelCounts.get(entry.label) || 0) === 1) {
              reg.byDisambigLabel.set(entry.label, entry.ref.id);
            }
            const std = formatDisambigLabel(entry.ref);
            if (std && (stdCounts.get(std) || 0) === 1 && !reg.byDisambigLabel.has(std)) {
              reg.byDisambigLabel.set(std, entry.ref.id);
            }
          });
        });
      }

      function getPeersByNormName(nameOrRaw) {
        const reg = getReg();
        const norm = safeNorm(nameOrRaw);
        if (!reg || !norm) return [];
        if (reg.byNormNameList && typeof reg.byNormNameList.get === 'function') {
          return (reg.byNormNameList.get(norm) || []).map((st) => toRef(st)).filter(Boolean);
        }
        const out = [];
        if (reg.byId && typeof reg.byId.forEach === 'function') {
          reg.byId.forEach((st) => {
            const r = toRef(st);
            if (r && safeNorm(r.name) === norm) out.push(r);
          });
        }
        return out;
      }

      function isAmbiguousName(name) {
        return getPeersByNormName(name).length >= 2;
      }

      function hasParenChar(text) {
        const s = String(text || '');
        return s.indexOf('（') !== -1 || s.indexOf('(') !== -1 || s.indexOf('）') !== -1 || s.indexOf(')') !== -1;
      }

      function splitTrailingParen(text) {
        const s = String(text || '').trim();
        if (!s) return null;
        const last = s.charAt(s.length - 1);
        if (last !== '）' && last !== ')') return null;
        const openChar = last === '）' ? '（' : '(';
        const closeChar = last;
        let depth = 0;
        let openIdx = -1;
        for (let i = s.length - 1; i >= 0; i -= 1) {
          const ch = s.charAt(i);
          if (ch === closeChar) depth += 1;
          else if (ch === openChar) {
            depth -= 1;
            if (depth === 0) {
              openIdx = i;
              break;
            }
          }
        }
        if (openIdx <= 0) {
          const altOpen = openChar === '（' ? '(' : '（';
          const altIdx = s.lastIndexOf(altOpen);
          if (altIdx > 0) {
            const innerMixed = s.slice(altIdx + 1, -1).trim();
            const baseMixed = s.slice(0, altIdx).trim();
            if (baseMixed && !hasParenChar(baseMixed) && innerMixed && !hasParenChar(innerMixed)) {
              return { base: baseMixed, inner: innerMixed };
            }
          }
          return null;
        }
        const basePart = s.slice(0, openIdx).trim();
        const innerPart = s.slice(openIdx + 1, -1).trim();
        if (!basePart || hasParenChar(basePart)) return null;
        return { base: basePart, inner: innerPart };
      }

      function resolveDisambigLabelId(rawText, reg) {
        if (!reg || !reg.byDisambigLabel) return '';
        const raw = String(rawText || '').trim();
        if (!raw) return '';
        if (reg.byDisambigLabel.has(raw)) return String(reg.byDisambigLabel.get(raw) || '');
        const parenParts = splitTrailingParen(raw);
        if (parenParts && parenParts.base && parenParts.inner) {
          const fullKey = parenParts.base + '（' + parenParts.inner + '）';
          if (reg.byDisambigLabel.has(fullKey)) return String(reg.byDisambigLabel.get(fullKey) || '');
        }
        return '';
      }

      let inResolveSyncFallback = false;

      function resolveSyncUnique(rawInput, opts) {
        const raw = String(rawInput || '').trim();
        if (!raw) return null;
        const reg = getReg();
        const hasRegData = Boolean(reg && (reg.loaded || (reg.byNormNameList && reg.byNormNameList.size > 0)));
        if (!hasRegData) return null;
        const labelId = resolveDisambigLabelId(raw, reg);
        if (labelId && reg.byId && reg.byId.get(labelId)) {
          return reg.byId.get(labelId);
        }
        if (hasParenChar(raw)) {
          const parenParts = splitTrailingParen(raw);
          if (!parenParts || !parenParts.base) return null;
          const basePeers = getPeersByNormName(parenParts.base);
          if (basePeers.length === 1) {
            return (reg.byId && reg.byId.get(basePeers[0].id)) || basePeers[0];
          }
          return null;
        }
        const exact = getPeersByNormName(raw);
        if (exact.length === 1) {
          return (reg.byId && reg.byId.get(exact[0].id)) || exact[0];
        }
        if (exact.length >= 2) return null;
        const o = opts || {};
        if (o.allowKana !== false && reg.byKana && typeof reg.byKana.get === 'function' && typeof toHiragana === 'function') {
          const kanaKey = toHiragana(safeNorm(raw));
          const kanaMatches = kanaKey ? reg.byKana.get(kanaKey) : null;
          if (Array.isArray(kanaMatches) && kanaMatches.length === 1) {
            const kRef = toRef(kanaMatches[0]);
            if (kRef && kRef.id && kRef.name && getPeersByNormName(kRef.name).length < 2) {
              return (reg.byId && reg.byId.get(kRef.id)) || kRef;
            }
          }
        }
        if (!inResolveSyncFallback && typeof o.fallback === 'function') {
          let fb = null;
          try {
            inResolveSyncFallback = true;
            fb = o.fallback(raw);
          } finally {
            inResolveSyncFallback = false;
          }
          if (fb && fb.id && fb.name && getPeersByNormName(fb.name).length < 2) {
            return (reg.byId && reg.byId.get(String(fb.id))) || fb;
          }
        }
        return null;
      }

      function resolveInputSync(el, opts) {
        if (!el) return null;
        const bound = read(el);
        if (bound && bound.id) {
          const reg = getReg();
          return (reg && reg.byId && reg.byId.get(bound.id)) || bound;
        }
        const raw = String(el.value || '').trim();
        if (!raw) return null;
        return resolveSyncUnique(raw, opts);
      }

      function getUniqueDisambigLabel(ref) {
        if (!ref || !ref.id || !isAmbiguousName(ref.name)) return '';
        const reg = getReg();
        if (reg && reg.disambigLabelById && reg.disambigLabelById.has(ref.id)) {
          return reg.disambigLabelById.get(ref.id);
        }
        const peers = getPeersByNormName(ref.name);
        if (peers.length >= 2) {
          const hit = buildDisambigLabels(peers).find((e) => e.ref && e.ref.id === ref.id);
          if (hit && hit.label) return hit.label;
        }
        return formatDisambigLabel(ref);
      }

      function extractLabelTag(label, fallbackRef) {
        if (label) {
          const open = (fallbackRef && fallbackRef.name && label.startsWith(fallbackRef.name + '（'))
            ? fallbackRef.name.length
            : label.lastIndexOf('（');
          if (open >= 0 && label.endsWith('）')) {
            return label.slice(open + 1, -1);
          }
        }
        return fallbackRef ? formatDisambigTag(fallbackRef) : '';
      }

      function syncDisambigSlot(el, ref) {
        if (!el) return;
        const label = getUniqueDisambigLabel(ref);
        const tag = label ? extractLabelTag(label, ref) : '';
        if (el.setAttribute && el.removeAttribute) {
          if (label) {
            el.setAttribute('data-station-label', label);
            el.setAttribute('title', '選択中: ' + label);
          } else {
            el.removeAttribute('data-station-label');
            el.removeAttribute('title');
          }
        }
        if (typeof document === 'undefined' || typeof document.querySelector !== 'function' || !el.id) return;
        const slot = document.querySelector('[data-disambig-slot-for="' + el.id + '"]');
        if (!slot) return;
        slot.textContent = tag;
        if (slot.classList && typeof slot.classList.toggle === 'function') {
          slot.classList.toggle('hidden', !tag);
        }
      }

      function clear(el) {
        if (!el) return;
        if (el.dataset) {
          delete el.dataset.stationId;
          delete el.dataset.stationName;
          delete el.dataset.stationRaw;
        }
        syncDisambigSlot(el, null);
      }

      function setUnbound(el, rawText) {
        if (!el) return;
        clear(el);
        el.value = String(rawText || '');
      }

      function bind(el, stationObj, opts) {
        const ref = toRef(stationObj);
        if (!el || !ref || !ref.id) {
          if (el) clear(el);
          return null;
        }
        const o = opts || {};
        if (!o.keepValue) el.value = ref.name;
        const rawNow = String(el.value || '').trim();
        if (el.dataset) {
          el.dataset.stationId = ref.id;
          el.dataset.stationName = ref.name;
          el.dataset.stationRaw = rawNow || ref.name;
        }
        syncDisambigSlot(el, ref);
        return ref;
      }

      function read(el) {
        if (!el) return null;
        const rawVal = String(el.value || '').trim();
        if (!rawVal) {
          clear(el);
          return null;
        }
        const boundId = el.dataset && el.dataset.stationId ? String(el.dataset.stationId).trim() : '';
        const boundRaw = el.dataset && el.dataset.stationRaw
          ? String(el.dataset.stationRaw).trim()
          : (el.dataset && el.dataset.stationName ? String(el.dataset.stationName).trim() : '');
        if (!boundId || !boundRaw) return null;
        if (rawVal !== boundRaw) {
          clear(el);
          return null;
        }
        const reg = getReg();
        if (reg && reg.byId && reg.byId.get(boundId)) return toRef(reg.byId.get(boundId));
        return toRef({ id: boundId, name: (el.dataset && el.dataset.stationName) || rawVal });
      }

      function attachInputGuard(el) {
        if (!el || !el.dataset || el.dataset.stationGuardBound === '1') return;
        el.dataset.stationGuardBound = '1';
        el.addEventListener('input', () => {
          const boundRaw = el.dataset.stationRaw ? String(el.dataset.stationRaw).trim() : '';
          if (boundRaw && String(el.value || '').trim() !== boundRaw) {
            clear(el);
          }
        });
      }

      function sortCandidates(candidates, contextStation, secondaryContext) {
        const ctxList = [toRef(contextStation), toRef(secondaryContext)].filter(Boolean);
        function score(ref) {
          let sameLine = 0;
          let sameArea = 0;
          let dist = 1e12;
          ctxList.forEach((ctx) => {
            const ctxLines = new Set(ctx.lines);
            if (ctxLines.size > 0 && ref.lines.some((ln) => ctxLines.has(ln))) sameLine = -1;
            if (ctx.suicaArea && ref.suicaArea && ctx.suicaArea === ref.suicaArea) sameArea = -1;
            if (ctx.lat !== null && ctx.lng !== null && ref.lat !== null && ref.lng !== null) {
              const dLat = ref.lat - ctx.lat;
              const dLng = (ref.lng - ctx.lng) * Math.cos((ctx.lat * Math.PI) / 180);
              const d = dLat * dLat + dLng * dLng;
              if (d < dist) dist = d;
            }
          });
          const tokyoRank = ref.suicaArea === 'TOKYO' ? -1 : 0;
          const hubRank = ref.isMajorHub ? -1 : 0;
          return { sameLine, sameArea, dist, tokyoRank, hubRank, id: ref.id };
        }
        return candidates.slice().sort((a, b) => {
          const sa = score(a);
          const sb = score(b);
          if (sa.sameLine !== sb.sameLine) return sa.sameLine - sb.sameLine;
          if (sa.sameArea !== sb.sameArea) return sa.sameArea - sb.sameArea;
          if (ctxList.length > 0 && sa.dist !== sb.dist) return sa.dist - sb.dist;
          if (sa.tokyoRank !== sb.tokyoRank) return sa.tokyoRank - sb.tokyoRank;
          if (sa.hubRank !== sb.hubRank) return sa.hubRank - sb.hubRank;
          return sa.id < sb.id ? -1 : (sa.id > sb.id ? 1 : 0);
        });
      }

      async function resolveForInput(el, opts) {
        const o = opts || {};
        const bound = read(el);
        if (bound && bound.id) {
          return { status: 'ok', source: 'bound', station: bound, unverifiedUniqueness: false };
        }
        const raw = el ? String(el.value || '').trim() : String(o.rawInput || '').trim();
        if (!raw) return { status: 'empty' };

        const loader = typeof o.ensureRegistryLoaded === 'function'
          ? o.ensureRegistryLoaded
          : (typeof ensureStationsLoaded === 'function' ? ensureStationsLoaded : null);
        let reg = getReg();
        if ((!reg || !reg.loaded || !reg.byId || reg.byId.size === 0) && loader) {
          try { await loader(); } catch (e) {}
          reg = getReg();
        }
        const regReady = Boolean(reg && reg.byId && reg.byId.size > 0);

        if (regReady) {
          if (reg.byId.get(raw)) {
            const idRef = toRef(reg.byId.get(raw));
            if (el) bind(el, idRef);
            return { status: 'ok', source: 'id', station: idRef, unverifiedUniqueness: false };
          }
          const labelId = resolveDisambigLabelId(raw, reg);
          if (labelId) {
            const labelRef = toRef(reg.byId.get(labelId));
            if (labelRef) {
              if (el) bind(el, labelRef);
              return { status: 'ok', source: 'label', station: labelRef, unverifiedUniqueness: false };
            }
          }
          if (hasParenChar(raw)) {
            const parenParts = splitTrailingParen(raw);
            if (!parenParts || !parenParts.base) {
              return { status: 'not_found', query: raw };
            }
            const basePeers = getPeersByNormName(parenParts.base);
            if (basePeers.length === 1) {
              if (el) bind(el, basePeers[0]);
              return { status: 'ok', source: 'exact', station: basePeers[0], unverifiedUniqueness: false };
            }
            if (basePeers.length >= 2) {
              return { status: 'ambiguous', query: parenParts.base, candidates: sortCandidates(basePeers, o.contextStation, o.secondaryContext) };
            }
            return { status: 'not_found', query: raw };
          }
          const exact = getPeersByNormName(raw);
          if (exact.length === 1) {
            if (el) bind(el, exact[0]);
            return { status: 'ok', source: 'exact', station: exact[0], unverifiedUniqueness: false };
          }
          if (exact.length >= 2) {
            return { status: 'ambiguous', query: raw, candidates: sortCandidates(exact, o.contextStation, o.secondaryContext) };
          }
          const kanaKey = safeHiragana(safeNorm(raw));
          if (kanaKey && reg.byKana && typeof reg.byKana.get === 'function') {
            const kanaHits = (reg.byKana.get(kanaKey) || []).map((st) => toRef(st)).filter(Boolean);
            if (kanaHits.length === 1) {
              if (el) bind(el, kanaHits[0]);
              return { status: 'ok', source: 'kana', station: kanaHits[0], unverifiedUniqueness: false };
            }
            if (kanaHits.length >= 2) {
              return { status: 'ambiguous', query: raw, candidates: sortCandidates(kanaHits, o.contextStation, o.secondaryContext) };
            }
          }
        }

        if (typeof o.resolveFallback === 'function') {
          const fb = await o.resolveFallback(raw);
          if (fb && fb.id) {
            const fbRef = toRef(fb);
            if (regReady) {
              const peers = getPeersByNormName(fbRef.name);
              if (peers.length >= 2 && raw !== fbRef.id) {
                return { status: 'ambiguous', query: raw, candidates: sortCandidates(peers, o.contextStation, o.secondaryContext) };
              }
              if (el) bind(el, fbRef);
              return { status: 'ok', source: 'fallback', station: fbRef, unverifiedUniqueness: false };
            }
            if (el && o.bindWhenUnverified !== false) bind(el, fbRef);
            return { status: 'ok', source: 'fallback', station: fbRef, unverifiedUniqueness: true };
          }
        }
        return { status: 'not_found', query: raw };
      }

      function syncAllSlots() {
        if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
        ['s-from', 's-to', 'r-from', 'j-goal'].forEach((id) => {
          const el = document.getElementById(id);
          if (!el) return;
          const ref = read(el);
          syncDisambigSlot(el, ref);
        });
      }

      function renderDisambigBox(container, roleLabel, query, candidates, onPick) {
        if (!container || !Array.isArray(candidates) || candidates.length === 0) return;
        if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
        if (container.classList && typeof container.classList.remove === 'function') {
          container.classList.remove('hidden');
        }
        container.innerHTML = '';
        const wrap = document.createElement('div');
        wrap.className = 'caution-banner';
        wrap.setAttribute('role', 'group');
        wrap.setAttribute('aria-label', roleLabel + 'の同名駅を選択');
        const msg = document.createElement('div');
        msg.textContent = roleLabel + '「' + safeClean(query) + '」は同名駅が' + candidates.length + '件あります。利用する駅を選択してください。';
        wrap.appendChild(msg);
        const list = document.createElement('div');
        list.style.display = 'flex';
        list.style.flexWrap = 'wrap';
        list.style.gap = '6px';
        list.style.marginTop = '8px';
        buildDisambigLabels(candidates).forEach((entry) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chip';
          btn.textContent = entry.label;
          btn.addEventListener('click', () => {
            if (typeof onPick === 'function') onPick(entry.ref);
          });
          list.appendChild(btn);
        });
        wrap.appendChild(list);
        container.appendChild(wrap);
      }

      return { resolveInputSync, resolveSyncUnique,
        toRef,
        formatDisambigTag,
        formatDisambigLabel,
        buildDisambigLabels,
        rebuildLabelIndex,
        getPeersByNormName,
        isAmbiguousName,
        bind,
        read,
        clear,
        setUnbound,
        attachInputGuard,
        sortCandidates,
        syncAllSlots,
        resolveForInput,
        renderDisambigBox
      };
    })();

    function initStationBindingGuards() {
      if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
      ['s-from', 's-to', 'r-from', 'j-goal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) StationBinding.attachInputGuard(el);
      });
    }
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
        document.addEventListener('DOMContentLoaded', initStationBindingGuards);
      } else {
        initStationBindingGuards();
      }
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
          if (!StationRegistry.byNormNameList) StationRegistry.byNormNameList = new Map();
          StationRegistry.byNormNameList.clear();
          if (!StationRegistry.byDisambigLabel) StationRegistry.byDisambigLabel = new Map();
          StationRegistry.byDisambigLabel.clear();
          StationRegistry.byKana.clear();
          StationRegistry.linesByStationId.clear();
          StationRegistry.linesByNormName.clear();

          for (const s of stations) {
            if (!s || !s.station_id || !s.station_name) continue;
            const display = cleanDisplayStation(s.station_name);
            const normKey = normalizeStationKey(display);
            const kana = toHiragana(s.station_kana || s.kana || s.reading || s.yomi || '');
            const latNum = (s.lat !== undefined && s.lat !== null && s.lat !== '') ? Number(s.lat) : null;
            const lngNum = (s.lng !== undefined && s.lng !== null && s.lng !== '') ? Number(s.lng) : null;
            const entry = {
              id: String(s.station_id),
              name: display,
              kana: kana,
              isMajorHub: Number(s.is_major_hub || 0) === 1,
              reentryMinutes: parseNullableFiniteNumber(s.reentry_minutes),
              suicaArea: s.suica_area ? String(s.suica_area) : '',
              pref: s.pref ? String(s.pref) : (s.pref_code ? String(s.pref_code) : ''),
              prefName: s.pref_name ? String(s.pref_name) : '',
              muni: s.muni ? String(s.muni) : '',
              lat: (latNum !== null && Number.isFinite(latNum)) ? latNum : null,
              lng: (lngNum !== null && Number.isFinite(lngNum)) ? lngNum : null
            };
            StationRegistry.allStations.push(entry);
            StationRegistry.byId.set(entry.id, entry);
            const dupList = StationRegistry.byNormNameList.get(normKey) || [];
            dupList.push(entry);
            StationRegistry.byNormNameList.set(normKey, dupList);
            const curRep = StationRegistry.byNormName.get(normKey);
            if (!curRep) {
              StationRegistry.byNormName.set(normKey, entry);
            } else {
              const areaRank = (a) => (a === 'TOKYO' ? 4 : (a === 'SENDAI' || a === 'NIIGATA' ? 1 : 0));
              const curScore = areaRank(curRep.suicaArea) + (curRep.isMajorHub ? 2 : 0);
              const nextScore = areaRank(entry.suicaArea) + (entry.isMajorHub ? 2 : 0);
              if (nextScore > curScore || (nextScore === curScore && entry.id < curRep.id)) {
                StationRegistry.byNormName.set(normKey, entry);
              }
            }
            if (kana) {
              const arr = StationRegistry.byKana.get(kana) || [];
              arr.push(entry);
              StationRegistry.byKana.set(kana, arr);
            }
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
          if (typeof StationBinding !== 'undefined' && StationBinding) {
            if (typeof StationBinding.rebuildLabelIndex === 'function') StationBinding.rebuildLabelIndex();
            if (typeof StationBinding.syncAllSlots === 'function') StationBinding.syncAllSlots();
          }

          if (!AppState.activeRouteLine || !linesPayload.some((l) => l.line_name === AppState.activeRouteLine)) {
            const savedLine = (Array.isArray(AppState.savedNearLines) ? AppState.savedNearLines : [])
              .find((ln) => linesPayload.some((l) => l.line_name === ln));
            const yamanote = linesPayload.find((l) => l.line_name === '山手線');
            const preferredCapital = CAPITAL_LINE_ORDER.map((name) => linesPayload.find((l) => l.line_name === name)).find(Boolean);
            AppState.activeRouteLine = savedLine
              || (yamanote ? yamanote.line_name : '')
              || (preferredCapital ? preferredCapital.line_name : '')
              || (linesPayload.length > 0 ? linesPayload[0].line_name : '');
          }
          StationRegistry.loaded = true;
        } catch (e) {
          StationRegistry.loadError = e.message || String(e);
          StationRegistry.loadPromise = null;
          console.error('ensureStationsLoaded error:', e);
        }
        renderRouteMap(false);
      })();

      return StationRegistry.loadPromise;
    }

    function findStationByInputValue(val) {
      if (typeof StationBinding !== 'undefined' && StationBinding && typeof StationBinding.resolveSyncUnique === 'function') {
        return StationBinding.resolveSyncUnique(val);
      }
      const norm = normalizeStationKey(val);
      if (!norm) return null;
      if (StationRegistry.byNormNameList && typeof StationRegistry.byNormNameList.get === 'function') {
        const list = StationRegistry.byNormNameList.get(norm);
        if (Array.isArray(list)) {
          if (list.length === 1) return list[0];
          if (list.length >= 2) return null;
        }
      }
      const byName = StationRegistry.byNormName.get(norm);
      if (byName) return byName;
      const kanaKey = toHiragana(norm);
      const kanaMatches = kanaKey ? StationRegistry.byKana.get(kanaKey) : null;
      return (kanaMatches && kanaMatches.length === 1) ? kanaMatches[0] : null;
    }

    async function resolveStation(inputVal) {
      await ensureStationsLoaded();
      return findStationByInputValue(inputVal);
    }

    function isKnownStationInput(inputVal, el) {
      if (el && typeof StationBinding !== 'undefined' && StationBinding) {
        const bound = StationBinding.read(el);
        if (bound && bound.id) return true;
      }
      const norm = normalizeStationKey(inputVal);
      if (norm && StationRegistry.byNormNameList && StationRegistry.byNormNameList.has(norm)) {
        return true;
      }
      return Boolean(findStationByInputValue(inputVal));
    }

    function getActiveFromStation() {
      const el = document.getElementById(AppState.currentTab === 'split' ? 's-from' : 'r-from');
      if (!el) return null;
      if (typeof StationBinding !== 'undefined' && StationBinding && typeof StationBinding.resolveInputSync === 'function') {
        return StationBinding.resolveInputSync(el);
      }
      return findStationByInputValue(el.value);
    }

    function resolveStoredStation(item) {
      if (!item) return null;
      const sid = item.id ? String(item.id).trim() : '';
      if (sid) {
        return StationRegistry.byId.has(sid) ? StationRegistry.byId.get(sid) : null;
      }
      return findStationByInputValue(item.name || '');
    }

    function syncRouteMapToStation(stationEntry, focusSelector) {
      if (!stationEntry) return;
      const ordered = getOrderedStationLines({ station_id: stationEntry.id }, { prioritizeActiveAndFav: true });
      const lines = ordered.length > 0 ? ordered : getOrderedStationLines(stationEntry.name, { prioritizeActiveAndFav: true });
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


    function capitalLineRank(lineName) {
      const idx = CAPITAL_LINE_ORDER.indexOf(lineName);
      return idx === -1 ? 999 : idx;
    }

    function compareByCapitalLineOrder(a, b) {
      return capitalLineRank(a) - capitalLineRank(b);
    }

    function activateRouteLine(lineName, shouldScroll, focusSelector) {
      if (!lineName) return;
      AppState.activeRouteLine = lineName;
      const area = classifyRouteArea(lineName);
      if (area !== 'CAPITAL') AppState.openRouteAreas.add(area);
      renderRouteMap(shouldScroll, focusSelector);
      if (AppState.currentTab === 'reachable' && AppState.lastReachableStations && AppState.lastReachableStations.length > 0) {
        if (AppState.selectedLineFilter !== 'ALL') AppState.selectedLineFilter = 'ALL';
        renderReachableResults();
      }
    }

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

    function classifySuicaDisplayKind(suica) {
      if (!suica || suica.ok !== false) return 'ok';
      if (suica.has_non_suica) return 'paper';
      if (suica.exceeds_200km) return 'over200';
      if (suica.crosses_area) return 'area_cross';
      return 'paper';
    }

    function formatSuicaSegmentsText(suica) {
      if (!suica || !Array.isArray(suica.segments) || suica.segments.length === 0) return '';
      return suica.segments.map((seg) => {
        const tag = seg.kind === 'paper'
          ? '紙のきっぷ'
          : ((SUICA_AREA_LABELS[seg.area] || seg.area) + 'IC');
        return tag + '(' + seg.from_station_name + '〜' + seg.to_station_name + ')';
      }).join(' ｜ ');
    }

    const IC_CARD_ICON_SVG =
      '<svg class="ic-inline-ico" viewBox="0 0 18 14" width="15" height="12" fill="none" aria-hidden="true">' +
        '<rect x="1" y="1" width="16" height="12" rx="2.2" stroke="currentColor" stroke-width="1.5"/>' +
        '<rect x="3.4" y="3.8" width="4.4" height="3.2" rx="0.7" fill="currentColor" opacity="0.28" stroke="currentColor" stroke-width="0.9"/>' +
        '<path d="M10.4 5.1c.7.9.7 2.9 0 3.8M12.6 3.8c1.3 1.6 1.3 4.8 0 6.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>' +
      '</svg>';

    const TICKET_GATE_ICON_SVG =
      '<svg class="ic-inline-ico" viewBox="0 0 18 14" width="15" height="12" fill="none" aria-hidden="true">' +
        '<path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h1.7a.8.8 0 0 1 .8.8V12a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V2.5Z" fill="currentColor"/>' +
        '<path d="M13 1.8a.8.8 0 0 1 .8-.8h1.7A1.5 1.5 0 0 1 17 2.5V12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V1.8Z" fill="currentColor"/>' +
        '<path d="M5 7h1.1M11.9 7H13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M7.4 11.4V3.2M5.8 4.8 7.4 3.2 9 4.8M10.6 2.6v8.2M9 9.2l1.6 1.6 1.6-1.6" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';

    const PAPER_TICKET_ICON_SVG =
      '<svg class="ic-inline-ico" viewBox="0 0 18 14" width="15" height="12" fill="none" aria-hidden="true">' +
        '<path d="M1.2 2.4A1.2 1.2 0 0 1 2.4 1.2h13.2a1.2 1.2 0 0 1 1.2 1.2v3.1a1.5 1.5 0 0 0 0 3v3.1a1.2 1.2 0 0 1-1.2 1.2H2.4a1.2 1.2 0 0 1-1.2-1.2V8.5a1.5 1.5 0 0 0 0-3V2.4Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>' +
        '<path d="M12.2 2.2v1.6M12.2 6.2v1.6M12.2 10.2v1.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M4.2 5.2h5.4M4.2 8.6h3.6" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>' +
      '</svg>';

    function renderSuicaRouteBar(suica, opts) {
      if (!suica || suica.ok !== false) return '';
      const o = opts || {};
      const segs = Array.isArray(suica.segments) ? suica.segments : [];
      const kind = classifySuicaDisplayKind(suica);
      const compactCls = o.compact ? ' is-compact' : '';
      const accentCls = o.accentKind === 'area'
        ? ' is-accent-area'
        : (o.accentKind === 'paper' ? ' is-accent-paper' : '');
      const headRightHtml = o.headRightHtml
        ? '<span class="ic-route-head-right">' + o.headRightHtml + '</span>'
        : '';
      const headHtml = (o.label || headRightHtml)
        ? '<div class="ic-route-head">' +
            '<span class="ic-route-head-lbl">' + escapeHtml(o.label || '') + '</span>' +
            headRightHtml +
          '</div>'
        : '';

      let trackInner = '';
      if (segs.length === 1 && segs[0].kind === 'ic' && suica.exceeds_200km) {
        const s0 = segs[0];
        const kmStr = typeof suica.operating_km === 'number' ? '・' + suica.operating_km + 'km' : '';
        trackInner =
          '<div class="ic-seg is-paper">' +
            '<span class="ic-seg-tag">' + PAPER_TICKET_ICON_SVG + '<span>紙のきっぷ（200km超' + escapeHtml(kmStr) + '）</span></span>' +
            '<span class="ic-seg-range">' + escapeHtml(s0.from_station_name) + ' → ' + escapeHtml(s0.to_station_name) + '</span>' +
          '</div>';
      } else if (segs.length > 0) {
        const parts = [];
        segs.forEach((seg, i) => {
          if (i > 0) {
            const prev = segs[i - 1];
            const isAreaCross = prev.kind === 'ic' && seg.kind === 'ic' && prev.area !== seg.area;
            const bndCls = isAreaCross ? 'is-area-cross' : 'is-ticket-switch';
            const bndLbl = isAreaCross ? '要・改札出・入（境界）' : '要・改札出・入';
            const bndTitle = isAreaCross
              ? (seg.from_station_name + '（エリア境界：改札出・入して切替、または通し紙きっぷ）')
              : (seg.from_station_name + '（改札出・入して切替、または通し紙きっぷ）');
            parts.push(
              '<div class="ic-seg-boundary ' + bndCls + '" title="' + escapeHtml(bndTitle) + '">' +
                '<span class="ic-bnd-lbl">' + TICKET_GATE_ICON_SVG + '<span>' + escapeHtml(bndLbl) + '</span></span>' +
                '<span class="ic-bnd-st">' + escapeHtml(seg.from_station_name) + '</span>' +
              '</div>'
            );
          }
          if (seg.kind === 'ic') {
            const areaLbl = (SUICA_AREA_LABELS[seg.area] || seg.area) + 'IC';
            parts.push(
              '<div class="ic-seg is-ic" title="' + escapeHtml(areaLbl + 'エリア: ' + seg.from_station_name + '〜' + seg.to_station_name) + '">' +
                '<span class="ic-seg-tag">' + IC_CARD_ICON_SVG + '<span>' + escapeHtml(areaLbl) + '</span></span>' +
                '<span class="ic-seg-range">' + escapeHtml(seg.from_station_name) + ' → ' + escapeHtml(seg.to_station_name) + '</span>' +
              '</div>'
            );
          } else {
            const stopLbl = seg.stop_count > 1 ? '（' + seg.stop_count + '駅間）' : '';
            parts.push(
              '<div class="ic-seg is-paper" title="' + escapeHtml('紙のきっぷ（磁気券）区間: ' + seg.from_station_name + '〜' + seg.to_station_name + stopLbl) + '">' +
                '<span class="ic-seg-tag">' + PAPER_TICKET_ICON_SVG + '<span>紙のきっぷ（磁気券）' + escapeHtml(stopLbl) + '</span></span>' +
                '<span class="ic-seg-range">' + escapeHtml(seg.from_station_name) + ' → ' + escapeHtml(seg.to_station_name) + '</span>' +
              '</div>'
            );
          }
        });
        trackInner = parts.join('');
      } else if (kind === 'area_cross') {
        const aLbl = formatSuicaAreas(suica.suica_areas);
        trackInner =
          '<div class="ic-seg-boundary is-area-cross is-standalone">' +
            '<span class="ic-bnd-lbl">' + TICKET_GATE_ICON_SVG + '<span>要・改札出・入（エリア境界）または通し券</span></span>' +
            '<span class="ic-bnd-st">別エリア跨ぎ' + (aLbl ? '（' + escapeHtml(aLbl) + '）' : '') + '</span>' +
          '</div>';
      } else if (kind === 'over200') {
        const kmStr = typeof suica.operating_km === 'number' ? '（' + suica.operating_km + 'km）' : '';
        trackInner =
          '<div class="ic-seg is-paper">' +
            '<span class="ic-seg-tag">' + PAPER_TICKET_ICON_SVG + '<span>紙のきっぷ（200km超' + escapeHtml(kmStr) + '）</span></span>' +
            '<span class="ic-seg-range">Suica通し利用不可</span>' +
          '</div>';
      } else {
        trackInner =
          '<div class="ic-seg is-paper">' +
            '<span class="ic-seg-tag">' + PAPER_TICKET_ICON_SVG + '<span>紙のきっぷ（磁気券）</span></span>' +
            '<span class="ic-seg-range">' + escapeHtml(formatSuicaReasons(suica) || 'IC非対応区間あり') + '</span>' +
          '</div>';
      }

      const noteHtml = o.showNote === false
        ? ''
        : '<div class="ic-route-note">※買い方: <strong>① 境界駅で改札出・入</strong>して区間きっぷを使う ／ <strong>② 発〜着の通し紙きっぷ1枚</strong>（指定席券売機・みどりの窓口等）。' +
          (o.splitHint ? '<strong>通し紙きっぷの方が安い場合があります。</strong>' : '') +
          '</div>';

      return '<div class="ic-route-bar' + compactCls + accentCls + '">' +
        headHtml +
        '<div class="ic-route-track">' + trackInner + '</div>' +
        noteHtml +
      '</div>';
    }


    function getMonthlyFareCounts() {
      if (typeof window !== 'undefined' && window.TrpRideLog && typeof window.TrpRideLog.getCurrentMonthCounts === 'function') {
        try {
          const c = window.TrpRideLog.getCurrentMonthCounts();
          if (c && typeof c === 'object') return c;
        } catch (e) {}
      }
      if (typeof RepeatProgressStore !== 'undefined' && RepeatProgressStore && typeof RepeatProgressStore.getCounts === 'function') {
        try {
          const c = RepeatProgressStore.getCounts();
          if (c && typeof c === 'object') return c;
        } catch (e) {}
      }
      return {};
    }

    function evaluateRepeatBenefit(cand, directFare, monthlyCounts) {
      const counts = (monthlyCounts && typeof monthlyCounts === 'object') ? monthlyCounts : {};
      const legs = Array.isArray(cand && cand.legs) ? cand.legs : [];
      const fareAdds = new Map();
      let suicaLegCount = 0;
      let hitCount = 0;

      for (const leg of legs) {
        if (!leg || !leg.suica || leg.suica.ok !== true) continue;
        suicaLegCount += 1;
        const f = Number(leg.fare);
        if (!Number.isFinite(f) || f <= 0) continue;
        fareAdds.set(f, (fareAdds.get(f) || 0) + 1);
        if (leg.is_target_hit) hitCount += 1;
      }

      let confirmedPoints = 0;
      const reachesTenFares = [];
      const nearTenFares = [];
      let maxSameSuica = 0;

      fareAdds.forEach((addCnt, fare) => {
        if (addCnt > maxSameSuica) maxSameSuica = addCnt;
        const prev = Math.max(0, Math.floor(Number(counts[String(fare)] || 0)));
        for (let k = 1; k <= addCnt; k++) {
          const n = prev + k;
          if (n === 10) confirmedPoints += fare;
          else if (n >= 11) confirmedPoints += Math.floor(fare * 0.1);
        }
        const after = prev + addCnt;
        if (prev < 10 && after >= 10) {
          reachesTenFares.push({ fare, prev, after });
        } else if (prev > 0 && after >= 8 && after < 10) {
          nearTenFares.push({ fare, prev, after, remain: 10 - after });
        }
      });

      const totalSplit = Number(cand && cand.total_split_fare || 0);
      const baseDirect = Number(directFare || 0);
      const potentialPoints = suicaLegCount > 0 ? Math.max(0, Math.round(Number(cand && cand.repeat_bonus_equivalent || 0))) : 0;
      const potentialNetFare = totalSplit - potentialPoints;
      const potentialNetDiff = baseDirect > 0 ? (potentialNetFare - baseDirect) : 0;
      const confirmedNetFare = totalSplit - confirmedPoints;
      const confirmedNetDiff = baseDirect > 0 ? (confirmedNetFare - baseDirect) : 0;
      const stampCount = hitCount > 0 ? hitCount : (maxSameSuica >= 2 ? maxSameSuica : 0);

      return {
        hasConfirmed: confirmedPoints > 0,
        confirmedPoints,
        confirmedNetFare,
        confirmedNetDiff,
        reachesTenFares,
        nearTenFares,
        potentialPoints,
        potentialNetFare,
        potentialNetDiff,
        suicaLegCount,
        stampCount
      };
    }

`;
