export const JOURNEY_PLANS_SCRIPT = `
    // ===== Phase 1D / 1D-UX / 1E-2: マイプラン保存枠管理 & 目的駅指定・追従・途中編集対応 行程ビルダー =====
    // [FUTURE_RANKING_HOOK:SAVED_PLANS_CAP]
    // RankingUnlockPolicy.getMaxSavedSplitRoutes() / getMaxPlansPerSplitRoute() を参照して上限管理。
    const SAVED_SPLIT_PLANS_STORAGE_KEY = 'trp_saved_split_plans_v1';
    const JOURNEY_DRAFT_STORAGE_KEY = 'trp_journey_draft_v1';

    const CORRIDOR_FORWARD_MAX_RATIO = 1.2;
    const CORRIDOR_DETOUR_MAX_RATIO = 1.5;
    const CORRIDOR_RESCUE_MAX_RATIO = 2.2;
    const CORRIDOR_EXACT2_MAX_EXTRA_FARE = 250;

    const JourneyState = {
      legs: [],
      targetFare: null,
      targetFareOrigin: null, // 'explicit' | 'auto' | null
      directFare: null,
      directFarePairKey: '',
      goalStation: null, // { id, name } | null
      corridorMode: 'detour', // 'forward' | 'detour' | 'all'
      corridorData: null, // /api/corridor response
      corridorPairKey: '',
      corridorSeq: 0,
      goalReached: false,
      goalEditorOpen: false,
      editingLegIndex: null,
      editReplaceMode: 'splice', // 'splice' | 'truncate'
      collapsed: true,
      lastCarriedSplitSig: '',
      miniSplit: null,
      miniSplitSeq: 0,
      statusMsg: '',
      statusIsErr: false,
      fareSourceNote: '',
      fareSourceIsWarn: false,
      savedPanelOpen: false,
      savedNotice: '',
      savedNoticeIsErr: false,
      busy: false
    };

    const JourneyDirectFareCache = new Map();
    const JourneyCorridorCache = new Map();

    function getSavedPlanMaxRoutes() {
      if (typeof RankingUnlockPolicy !== 'undefined' && typeof RankingUnlockPolicy.getMaxSavedSplitRoutes === 'function') {
        const v = Number(RankingUnlockPolicy.getMaxSavedSplitRoutes());
        if (Number.isFinite(v) && v >= 0) return v;
      }
      return 3;
    }

    function getSavedPlanMaxPerRoute() {
      if (typeof RankingUnlockPolicy !== 'undefined' && typeof RankingUnlockPolicy.getMaxPlansPerSplitRoute === 'function') {
        const v = Number(RankingUnlockPolicy.getMaxPlansPerSplitRoute());
        if (Number.isFinite(v) && v >= 0) return v;
      }
      return 3;
    }

    function sanitizeCorridorMode(raw) {
      return (raw === 'forward' || raw === 'detour' || raw === 'all') ? raw : 'detour';
    }

    function sanitizeGoalStation(raw) {
      if (!raw || typeof raw !== 'object') return null;
      const id = String(raw.id || '').trim();
      const name = typeof cleanDisplayStation === 'function'
        ? cleanDisplayStation(raw.name || id)
        : String(raw.name || id).trim();
      if (!id || !name) return null;
      return { id, name };
    }

    function sanitizePlanLeg(raw) {
      if (!raw || typeof raw !== 'object') return null;
      const fromId = String(raw.from_station_id || '');
      const toId = String(raw.to_station_id || '');
      const fromName = typeof cleanDisplayStation === 'function'
        ? cleanDisplayStation(raw.from_station_name || fromId)
        : String(raw.from_station_name || fromId);
      const toName = typeof cleanDisplayStation === 'function'
        ? cleanDisplayStation(raw.to_station_name || toId)
        : String(raw.to_station_name || toId);
      const fare = Number(raw.fare);
      if (!fromId || !toId || !Number.isFinite(fare) || fare <= 0) return null;
      return {
        from_station_id: fromId,
        from_station_name: fromName,
        to_station_id: toId,
        to_station_name: toName,
        fare: Math.round(fare),
        line_name: raw.line_name ? String(raw.line_name) : ''
      };
    }

    function buildPlanSignatureFromLegs(legs) {
      const arr = Array.isArray(legs) ? legs : [];
      return arr.map((l) => String(l.from_station_id) + '>' + String(l.to_station_id) + ':' + Number(l.fare || 0)).join('|');
    }

    function summarizeLegsStats(legs) {
      const arr = Array.isArray(legs) ? legs : [];
      let totalFare = 0;
      const fareCounts = new Map();
      for (const l of arr) {
        const f = Number(l.fare || 0);
        if (f > 0) {
          totalFare += f;
          fareCounts.set(f, (fareCounts.get(f) || 0) + 1);
        }
      }
      let dominantFare = null;
      let dominantCount = 0;
      for (const [f, cnt] of fareCounts.entries()) {
        if (cnt > dominantCount || (cnt === dominantCount && (dominantFare === null || f > dominantFare))) {
          dominantFare = f;
          dominantCount = cnt;
        }
      }
      return {
        totalFare,
        stopCount: Math.max(0, arr.length - 1),
        dominantFare,
        dominantCount,
        fareCounts
      };
    }

    function parseNullablePositiveFare(val) {
      if (val === null || val === undefined || val === '') return null;
      const n = Number(val);
      return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
    }

    function computeDirectDiff(totalFare, directFare, isLoop) {
      if (isLoop) return null;
      const df = parseNullablePositiveFare(directFare);
      if (df === null) return null;
      return Math.round(Number(totalFare || 0) - df);
    }

    function formatDirectDiffLabel(totalFare, directFare, isLoop) {
      if (isLoop) return { text: '周回行程（発着同駅）', cls: '' };
      const df = parseNullablePositiveFare(directFare);
      if (df === null) return { text: '', cls: '' };
      const diff = Math.round(Number(totalFare || 0) - df);
      if (diff === 0) return { text: '通し ' + df + '円と同額', cls: 'is-same' };
      if (diff < 0) return { text: '通し ' + df + '円より ' + Math.abs(diff) + '円おトク', cls: 'is-save' };
      return { text: '通し ' + df + '円より +' + diff + '円', cls: 'is-extra' };
    }

    function getJourneyVisitedStationIds(excludeTail) {
      const set = new Set();
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      const limit = excludeTail ? Math.max(0, legs.length - 1) : legs.length;
      for (let i = 0; i < limit; i++) {
        set.add(String(legs[i].from_station_id));
        set.add(String(legs[i].to_station_id));
      }
      return set;
    }

    function getJourneyImmediatePrevStationId() {
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      if (legs.length === 0) return '';
      if (typeof JourneyState.editingLegIndex === 'number' && JourneyState.editingLegIndex > 0 && legs[JourneyState.editingLegIndex - 1]) {
        return String(legs[JourneyState.editingLegIndex - 1].from_station_id);
      }
      return String(legs[legs.length - 1].from_station_id);
    }

    /**
     * 目的駅フィルタ（3モード: forward / detour / all）の純粋判定関数。
     * 到達駅一覧・0件緩和カウント・インライン運賃プルダウンの絞込駅数計算で共通使用する。
     */
    function evaluateCorridorCandidate(stationId, corridorData, mode, opts) {
      const o = opts || {};
      const m = sanitizeCorridorMode(mode);
      if (m === 'all' || !corridorData || !corridorData.ok || !corridorData.stations) {
        return { pass: true, info: null, rescued: false, isVisited: false, isBacktrack: false };
      }
      const sid = String(stationId || '');
      const info = corridorData.stations[sid] || null;
      if (!info) {
        return { pass: false, info: null, rescued: false, isVisited: false, isBacktrack: false };
      }
      const visitedSet = (o.visitedIds && typeof o.visitedIds.has === 'function') ? o.visitedIds : null;
      const prevId = o.prevStationId ? String(o.prevStationId) : '';
      const isBacktrack = Boolean(prevId && sid === prevId);
      const isVisited = Boolean(visitedSet && visitedSet.has(sid));

      if (info.is_goal) {
        return { pass: true, info, rescued: false, isVisited, isBacktrack };
      }
      if (m === 'forward') {
        const pass = Boolean(info.is_forward)
          && Number(info.detour_ratio) <= CORRIDOR_FORWARD_MAX_RATIO
          && !isBacktrack
          && !isVisited;
        return { pass, info, rescued: false, isVisited, isBacktrack };
      }
      // detour（回り道あり・標準）: 迂回 +50% 以内、または次1手で狙い目運賃ゴールなら救済
      if (Number(info.detour_ratio) <= CORRIDOR_DETOUR_MAX_RATIO) {
        return { pass: true, info, rescued: false, isVisited, isBacktrack };
      }
      const targetFare = parseNullablePositiveFare(o.targetFare);
      if (
        targetFare !== null &&
        Number(info.remaining_fare) === targetFare &&
        Number(info.detour_ratio) <= CORRIDOR_RESCUE_MAX_RATIO
      ) {
        return { pass: true, info, rescued: true, isVisited, isBacktrack };
      }
      return { pass: false, info, rescued: false, isVisited, isBacktrack };
    }

    function getActiveCorridorContextForFrom(fromId) {
      if (!JourneyState.goalStation || !JourneyState.goalStation.id) return null;
      if (!fromId || fromId === JourneyState.goalStation.id) return null;
      const pairKey = fromId + '->' + JourneyState.goalStation.id;
      if (JourneyState.corridorPairKey === pairKey && JourneyState.corridorData && JourneyState.corridorData.ok) {
        return JourneyState.corridorData;
      }
      const cached = JourneyCorridorCache.get(pairKey);
      if (cached && cached.ok) return cached;
      return null;
    }

    function computeCorridorFareCountMap(corridorData, mode, opts) {
      const counts = new Map();
      if (!corridorData || !corridorData.ok || !corridorData.stations) return counts;
      const o = opts || {};
      const suicaOnly = Boolean(o.suicaOnly);
      const visitedIds = (o.visitedIds && typeof o.visitedIds.has === 'function') ? o.visitedIds : getJourneyVisitedStationIds(false);
      const prevStationId = o.prevStationId != null ? o.prevStationId : getJourneyImmediatePrevStationId();
      const targetFare = o.targetFare != null ? o.targetFare : JourneyState.targetFare;

      for (const [sid, info] of Object.entries(corridorData.stations)) {
        if (!info) continue;
        if (suicaOnly && info.suica_ok === false) continue;
        const fare = Number(info.from_fare);
        if (!Number.isFinite(fare) || fare <= 0) continue;
        const evalTarget = targetFare != null ? targetFare : fare;
        const ev = evaluateCorridorCandidate(sid, corridorData, mode, {
          targetFare: evalTarget,
          visitedIds,
          prevStationId
        });
        if (ev.pass) {
          counts.set(fare, (counts.get(fare) || 0) + 1);
        }
      }
      return counts;
    }

    function isCorridorExact2RelayStation(stationId, corridorData, mode, opts) {
      if (!stationId || !corridorData || !corridorData.ok || !corridorData.stations) return null;
      const sid = String(stationId);
      const info = corridorData.stations[sid];
      if (!info || info.is_goal) return null;
      const o = opts || {};
      const m = sanitizeCorridorMode(mode);
      const suicaOnly = Boolean(o.suicaOnly);
      const visitedIds = (o.visitedIds && typeof o.visitedIds.has === 'function') ? o.visitedIds : getJourneyVisitedStationIds(false);
      const prevStationId = o.prevStationId != null ? String(o.prevStationId) : getJourneyImmediatePrevStationId();
      if (prevStationId && sid === prevStationId) return null;
      if (visitedIds && visitedIds.has(sid)) return null;
      if (suicaOnly && (info.suica_ok === false || info.remaining_suica_ok === false)) return null;
      const fromFare = Number(info.from_fare);
      const remFare = Number(info.remaining_fare);
      if (!Number.isFinite(fromFare) || fromFare <= 0 || !Number.isFinite(remFare) || fromFare !== remFare) return null;
      const rawExpected = typeof o.expectedFare === 'string' ? o.expectedFare.trim() : o.expectedFare;
      if (rawExpected != null && rawExpected !== '') {
        if (typeof rawExpected === 'boolean') return null;
        const expFare = Number(rawExpected);
        if (!Number.isFinite(expFare) || expFare !== fromFare) return null;
      }
      const fare = fromFare;
      const ratio = Number(info.detour_ratio);
      if (!Number.isFinite(ratio)) return null;
      if (m === 'forward') {
        if (!info.is_forward || ratio > CORRIDOR_FORWARD_MAX_RATIO) return null;
      } else {
        if (ratio > CORRIDOR_DETOUR_MAX_RATIO) return null;
      }
      const rawMaxExtra = typeof o.maxExtraFare === 'string' ? o.maxExtraFare.trim() : o.maxExtraFare;
      const hasMaxExtra = rawMaxExtra != null && rawMaxExtra !== '' && typeof rawMaxExtra !== 'boolean' && Number.isFinite(Number(rawMaxExtra));
      const maxExtra = hasMaxExtra ? Number(rawMaxExtra) : CORRIDOR_EXACT2_MAX_EXTRA_FARE;
      const directFare = parseNullablePositiveFare(corridorData.direct_fare);
      const diffFromDirect = directFare !== null ? (fare * 2 - directFare) : null;
      if (diffFromDirect !== null && diffFromDirect > maxExtra) return null;
      return { fare, ratio, diffFromDirect };
    }

    function computeCorridorExact2SplitMap(corridorData, mode, opts) {
      const exactMap = new Map();
      if (!corridorData || !corridorData.ok || !corridorData.stations) return exactMap;
      const o = opts || {};
      const evalOpts = {
        suicaOnly: Boolean(o.suicaOnly),
        visitedIds: (o.visitedIds && typeof o.visitedIds.has === 'function') ? o.visitedIds : getJourneyVisitedStationIds(false),
        prevStationId: o.prevStationId != null ? String(o.prevStationId) : getJourneyImmediatePrevStationId(),
        maxExtraFare: o.maxExtraFare
      };

      for (const sid of Object.keys(corridorData.stations)) {
        const match = isCorridorExact2RelayStation(sid, corridorData, mode, evalOpts);
        if (!match) continue;
        const prev = exactMap.get(match.fare);
        if (!prev) {
          exactMap.set(match.fare, {
            fare: match.fare,
            count: 1,
            minDetourRatio: match.ratio,
            diffFromDirect: match.diffFromDirect
          });
        } else {
          prev.count += 1;
          if (match.ratio < prev.minDetourRatio) prev.minDetourRatio = match.ratio;
        }
      }
      return exactMap;
    }

    function loadSavedSplitPlansData() {
      const raw = typeof readStorageJson === 'function'
        ? readStorageJson(SAVED_SPLIT_PLANS_STORAGE_KEY, { routes: [] })
        : { routes: [] };
      const routesRaw = raw && Array.isArray(raw.routes) ? raw.routes : [];
      const routes = [];
      for (const r of routesRaw) {
        if (!r || !r.routeKey || !r.fromId || !r.toId) continue;
        const plansRaw = Array.isArray(r.plans) ? r.plans : [];
        const plans = [];
        for (const p of plansRaw) {
          const cleanLegs = Array.isArray(p && p.legs) ? p.legs.map(sanitizePlanLeg).filter(Boolean) : [];
          if (cleanLegs.length === 0) continue;
          const stats = summarizeLegsStats(cleanLegs);
          const first = cleanLegs[0];
          const last = cleanLegs[cleanLegs.length - 1];
          const isLoop = first.from_station_id === last.to_station_id;
          const totalFare = stats.totalFare;
          const directFare = isLoop ? null : parseNullablePositiveFare(p.directFare);
          const diffFromDirect = computeDirectDiff(totalFare, directFare, isLoop);
          plans.push({
            planId: String(p.planId || buildPlanSignatureFromLegs(cleanLegs)),
            source: p.source === 'journey' ? 'journey' : 'split',
            savedAt: Number(p.savedAt || Date.now()),
            totalFare,
            directFare,
            diffFromDirect,
            isLoop,
            stopCount: stats.stopCount,
            dominantFare: stats.dominantFare,
            dominantCount: stats.dominantCount,
            targetFares: Array.isArray(p.targetFares) ? p.targetFares.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [],
            mustStopIds: Array.isArray(p.mustStopIds) ? p.mustStopIds.map(String).filter(Boolean) : [],
            legs: cleanLegs
          });
        }
        if (plans.length > 0) {
          routes.push({
            routeKey: String(r.routeKey),
            fromId: String(r.fromId),
            fromName: String(r.fromName || plans[0].legs[0].from_station_name),
            toId: String(r.toId),
            toName: String(r.toName || plans[0].legs[plans[0].legs.length - 1].to_station_name),
            updatedAt: Number(r.updatedAt || Date.now()),
            plans
          });
        }
      }
      return { routes };
    }

    function saveSavedSplitPlansData(data) {
      if (typeof writeStorageJson === 'function') {
        writeStorageJson(SAVED_SPLIT_PLANS_STORAGE_KEY, data || { routes: [] });
      }
    }

    function getSavedSplitPlansStats() {
      const data = loadSavedSplitPlansData();
      const totalPlans = data.routes.reduce((sum, r) => sum + r.plans.length, 0);
      return {
        routeCount: data.routes.length,
        maxRoutes: getSavedPlanMaxRoutes(),
        totalPlans,
        maxPerRoute: getSavedPlanMaxPerRoute()
      };
    }

    function isSplitPlanSaved(routeKey, planId) {
      if (!routeKey || !planId) return false;
      const data = loadSavedSplitPlansData();
      const route = data.routes.find((r) => r.routeKey === routeKey);
      return Boolean(route && route.plans.some((p) => p.planId === planId));
    }

    function saveSplitPlanRecord(payload) {
      const cleanLegs = Array.isArray(payload && payload.legs)
        ? payload.legs.map(sanitizePlanLeg).filter(Boolean)
        : [];
      if (cleanLegs.length === 0) return { ok: false, reason: 'invalid' };
      const first = cleanLegs[0];
      const last = cleanLegs[cleanLegs.length - 1];
      const fromId = String((payload && payload.fromId) || first.from_station_id);
      const toId = String((payload && payload.toId) || last.to_station_id);
      const fromName = String((payload && payload.fromName) || first.from_station_name);
      const toName = String((payload && payload.toName) || last.to_station_name);
      const routeKey = fromId + '->' + toId;
      const planId = String((payload && payload.planId) || buildPlanSignatureFromLegs(cleanLegs));
      const stats = summarizeLegsStats(cleanLegs);
      const isLoop = fromId === toId;

      const data = loadSavedSplitPlansData();
      const maxRoutes = getSavedPlanMaxRoutes();
      const maxPerRoute = getSavedPlanMaxPerRoute();
      let route = data.routes.find((r) => r.routeKey === routeKey);

      if (!route) {
        if (maxRoutes > 0 && data.routes.length >= maxRoutes) {
          return { ok: false, reason: 'route_limit', limit: maxRoutes, routeKey, planId };
        }
        route = { routeKey, fromId, fromName, toId, toName, updatedAt: Date.now(), plans: [] };
        data.routes.unshift(route);
      }

      if (route.plans.some((p) => p.planId === planId)) {
        return { ok: true, action: 'exists', routeKey, planId };
      }

      if (maxPerRoute > 0 && route.plans.length >= maxPerRoute) {
        return { ok: false, reason: 'plan_limit', limit: maxPerRoute, routeKey, planId };
      }

      const directFare = isLoop ? null : parseNullablePositiveFare(payload && payload.directFare);
      const diffFromDirect = computeDirectDiff(stats.totalFare, directFare, isLoop);

      route.plans.unshift({
        planId,
        source: payload && payload.source === 'journey' ? 'journey' : 'split',
        savedAt: Date.now(),
        totalFare: stats.totalFare,
        directFare,
        diffFromDirect,
        isLoop,
        stopCount: stats.stopCount,
        dominantFare: stats.dominantFare,
        dominantCount: stats.dominantCount,
        targetFares: Array.isArray(payload && payload.targetFares) ? payload.targetFares.slice() : [],
        mustStopIds: Array.isArray(payload && payload.mustStopIds) ? payload.mustStopIds.slice() : [],
        legs: cleanLegs
      });
      route.updatedAt = Date.now();
      saveSavedSplitPlansData(data);
      return { ok: true, action: 'saved', routeKey, planId };
    }

    function removeSavedSplitPlan(routeKey, planId) {
      const data = loadSavedSplitPlansData();
      const route = data.routes.find((r) => r.routeKey === routeKey);
      if (!route) return false;
      const before = route.plans.length;
      route.plans = route.plans.filter((p) => p.planId !== planId);
      data.routes = data.routes.filter((r) => r.plans.length > 0);
      saveSavedSplitPlansData(data);
      return route.plans.length !== before;
    }

    function removeSavedSplitRoute(routeKey) {
      const data = loadSavedSplitPlansData();
      const before = data.routes.length;
      data.routes = data.routes.filter((r) => r.routeKey !== routeKey);
      saveSavedSplitPlansData(data);
      return data.routes.length !== before;
    }

    function toggleSplitPlanRecord(payload) {
      const cleanLegs = Array.isArray(payload && payload.legs)
        ? payload.legs.map(sanitizePlanLeg).filter(Boolean)
        : [];
      if (cleanLegs.length === 0) return { ok: false, reason: 'invalid' };
      const fromId = String((payload && payload.fromId) || cleanLegs[0].from_station_id);
      const toId = String((payload && payload.toId) || cleanLegs[cleanLegs.length - 1].to_station_id);
      const routeKey = fromId + '->' + toId;
      const planId = String((payload && payload.planId) || buildPlanSignatureFromLegs(cleanLegs));
      if (isSplitPlanSaved(routeKey, planId)) {
        removeSavedSplitPlan(routeKey, planId);
        return { ok: true, action: 'removed', routeKey, planId };
      }
      return saveSplitPlanRecord(payload);
    }

    function clearLegacyJourneyDraftStorage() {
      if (typeof removeStorage === 'function') {
        removeStorage(JOURNEY_DRAFT_STORAGE_KEY);
        return;
      }
      // core.ts 未ロードの単体 VM テスト環境向けフォールバック
      try {
        if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.removeItem === 'function') {
          localStorage.removeItem(JOURNEY_DRAFT_STORAGE_KEY);
        }
      } catch (_) {}
    }

    function loadJourneyDraft() {
      clearLegacyJourneyDraftStorage();
      JourneyState.legs = [];
      JourneyState.targetFare = null;
      JourneyState.targetFareOrigin = null;
      JourneyState.directFare = null;
      JourneyState.directFarePairKey = '';
      JourneyState.goalStation = null;
      JourneyState.corridorMode = 'detour';
      JourneyState.corridorData = null;
      JourneyState.corridorPairKey = '';
      JourneyState.goalReached = false;
      JourneyState.goalEditorOpen = false;
      JourneyState.editingLegIndex = null;
      JourneyState.collapsed = true;
      JourneyState.lastCarriedSplitSig = '';
      JourneyState.miniSplit = null;
      return JourneyState.legs;
    }

    function saveJourneyDraft() {
    }

    async function fetchDirectFareBetween(fromId, toId) {
      const f = String(fromId || '');
      const t = String(toId || '');
      if (!f || !t || f === t) return null;
      const key = f + '->' + t;
      if (JourneyDirectFareCache.has(key)) return JourneyDirectFareCache.get(key);
      if (AppState.routeFareStationId === f && AppState.routeFareMapByStationId instanceof Map) {
        const hit = parseNullablePositiveFare(AppState.routeFareMapByStationId.get(t));
        if (hit !== null) {
          JourneyDirectFareCache.set(key, hit);
          return hit;
        }
      }
      if (typeof apiGet === 'function') {
        try {
          const zm = await apiGet('/api/fares/zone-map?from=' + encodeURIComponent(f));
          const mapObj = zm && zm.station_fares ? zm.station_fares : null;
          if (mapObj && typeof mapObj === 'object') {
            const fareVal = parseNullablePositiveFare(mapObj[t]);
            if (fareVal !== null) {
              JourneyDirectFareCache.set(key, fareVal);
              return fareVal;
            }
          }
        } catch (_) {}
      }
      return null;
    }

    async function syncJourneyCorridor(opts) {
      const o = opts || {};
      const goal = JourneyState.goalStation;
      const origin = o.fromStation || resolveCurrentOriginForJourney();
      if (!goal || !goal.id || !origin || !origin.id) {
        JourneyState.corridorSeq += 1;
        JourneyState.corridorData = null;
        JourneyState.corridorPairKey = '';
        renderJourneyBuilderBar();
        if (!o.skipRenderResults && AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
          renderReachableResults();
        }
        return null;
      }

      if (origin.id === goal.id) {
        JourneyState.corridorData = { ok: false, reason: 'same_station', from: origin.id, goal: goal.id, direct_km: 0, direct_fare: null, stations: {} };
        JourneyState.corridorPairKey = origin.id + '->' + goal.id;
        renderJourneyBuilderBar();
        if (!o.skipRenderResults && AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
          renderReachableResults();
        }
        return JourneyState.corridorData;
      }

      const pairKey = origin.id + '->' + goal.id;
      if (JourneyCorridorCache.has(pairKey)) {
        JourneyState.corridorData = JourneyCorridorCache.get(pairKey);
        JourneyState.corridorPairKey = pairKey;
        if (JourneyState.corridorData && JourneyState.corridorData.ok && JourneyState.corridorData.direct_fare) {
          JourneyDirectFareCache.set(pairKey, JourneyState.corridorData.direct_fare);
        }
        renderJourneyBuilderBar();
        if (!o.skipRenderResults && AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
          renderReachableResults();
        }
        return JourneyState.corridorData;
      }

      if (typeof apiGet !== 'function') return null;
      const seq = ++JourneyState.corridorSeq;
      try {
        const res = await apiGet('/api/corridor?from=' + encodeURIComponent(origin.id) + '&goal=' + encodeURIComponent(goal.id));
        if (seq !== JourneyState.corridorSeq) return null;
        JourneyCorridorCache.set(pairKey, res);
        JourneyState.corridorData = res;
        JourneyState.corridorPairKey = pairKey;
        if (res && res.ok && res.direct_fare) {
          JourneyDirectFareCache.set(pairKey, res.direct_fare);
        }
        renderJourneyBuilderBar();
        if (!o.skipRenderResults && AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
          renderReachableResults();
        }
        return res;
      } catch (_) {
        if (seq !== JourneyState.corridorSeq) return null;
        JourneyState.corridorData = null;
        JourneyState.corridorPairKey = '';
        renderJourneyBuilderBar();
        return null;
      }
    }

    function closeGoalPickersIfOpen() {
      if (typeof KanaPickerControllers !== 'undefined' && KanaPickerControllers && typeof KanaPickerControllers.get === 'function') {
        const ctrl = KanaPickerControllers.get('j-goal');
        if (ctrl && typeof ctrl.close === 'function') ctrl.close();
      }
      if (typeof AutocompleteControllers !== 'undefined' && AutocompleteControllers && typeof AutocompleteControllers.get === 'function') {
        const ac = AutocompleteControllers.get('j-goal');
        if (ac && typeof ac.close === 'function') ac.close();
      }
    }

    function closeGoalEditorAndResetInput() {
      JourneyState.goalEditorOpen = false;
      closeGoalPickersIfOpen();
      const jGoal = document.getElementById('j-goal');
      if (jGoal) {
        if (typeof StationBinding !== 'undefined') {
          if (JourneyState.goalStation && JourneyState.goalStation.id) StationBinding.bind(jGoal, JourneyState.goalStation);
          else StationBinding.setUnbound(jGoal, JourneyState.goalStation ? JourneyState.goalStation.name : '');
        } else {
          jGoal.value = JourneyState.goalStation ? JourneyState.goalStation.name : '';
        }
        if (typeof syncAllAcControls === 'function') syncAllAcControls();
      }
      renderJourneyBuilderBar();
    }

    async function setJourneyGoalStation(stationEntry, opts) {
      const o = opts || {};
      const clean = sanitizeGoalStation(stationEntry);
      JourneyState.goalStation = clean;
      if (clean) JourneyState.collapsed = false;
      JourneyState.goalEditorOpen = false;
      closeGoalPickersIfOpen();
      JourneyState.goalReached = Boolean(
        clean &&
        JourneyState.legs.length > 0 &&
        JourneyState.legs[JourneyState.legs.length - 1].to_station_id === clean.id
      );
      if (clean && JourneyState.legs.length > 0) {
        const first = JourneyState.legs[0];
        if (first.from_station_id !== clean.id) {
          fetchDirectFareBetween(first.from_station_id, clean.id).then((df) => {
            if (df !== null) renderJourneyBuilderBar();
          });
        }
      }
      saveJourneyDraft();
      renderJourneyBuilderBar({ flash: Boolean(clean && !o.silent) });
      await syncJourneyCorridor({ skipRenderResults: Boolean(o.skipRenderResults) });
      if (!o.skipRouteMap && AppState.currentTab === 'reachable' && typeof renderRouteMap === 'function') {
        renderRouteMap(false);
      }
    }

    const JourneyResetCore = (() => {
      function cloneJson(val) {
        if (val === undefined) return undefined;
        if (val === null) return null;
        return JSON.parse(JSON.stringify(val));
      }

      function captureOriginBeforeFirstLeg(state, stationObj) {
        if (!state || !stationObj || !stationObj.id) return;
        const hasLegs = Array.isArray(state.legs) && state.legs.length > 0;
        if (!hasLegs) {
          state.originSnapshot = {
            id: String(stationObj.id),
            name: String(stationObj.name || stationObj.id)
          };
        }
      }

      function invalidateUndo(state) {
        if (!state) return;
        state.resetUndo = null;
        state.resetConfirmOpen = false;
        state.resetConfirmSig = '';
        state.resetKeepSharedOrigin = false;
      }

      function pickRestoreOrigin(state) {
        if (state && state.originSnapshot && state.originSnapshot.id) {
          return {
            id: String(state.originSnapshot.id),
            name: String(state.originSnapshot.name || state.originSnapshot.id)
          };
        }
        if (state && Array.isArray(state.legs) && state.legs.length > 0 && state.legs[0] && state.legs[0].from_station_id) {
          return {
            id: String(state.legs[0].from_station_id),
            name: String(state.legs[0].from_station_name || state.legs[0].from_station_id)
          };
        }
        return null;
      }

      function getResetPromptMode(state, currentOrigin, opts) {
        const o = opts || {};
        const keepShared = Boolean(o.keepSharedOrigin);
        const hasLegs = Boolean(state && Array.isArray(state.legs) && state.legs.length > 0);
        const hasGoal = Boolean(state && state.goalStation && (state.goalStation.id || state.goalStation.name));
        const hasOrigin = Boolean(
          (currentOrigin && (currentOrigin.id || currentOrigin.name)) ||
          (state && state.originSnapshot && state.originSnapshot.id)
        );
        if (hasLegs) {
          if (hasGoal || (!keepShared && hasOrigin)) return 'ask_legs';
          return 'legs_only';
        }
        if (hasGoal && hasOrigin && !keepShared) return 'ask_endpoints';
        if (hasGoal) return 'goal_only';
        if (hasOrigin && !keepShared) return 'clear_all';
        return 'noop';
      }

      function snapshotForUndo(state, extras) {
        const ex = extras || {};
        return {
          createdAt: Date.now(),
          legs: cloneJson(state.legs || []),
          goalStation: cloneJson(state.goalStation || null),
          originSnapshot: cloneJson(state.originSnapshot || null),
          targetFare: state.targetFare !== undefined ? state.targetFare : null,
          targetFareOrigin: state.targetFareOrigin !== undefined ? state.targetFareOrigin : null,
          directFare: state.directFare !== undefined ? state.directFare : null,
          directFarePairKey: state.directFarePairKey || '',
          goalReached: Boolean(state.goalReached),
          lastCarriedSplitSig: state.lastCarriedSplitSig || '',
          editReplaceMode: state.editReplaceMode || 'truncate',
          corridorMode: state.corridorMode !== undefined ? state.corridorMode : null,
          originRef: cloneJson(ex.originRef || null),
          goalInputRef: cloneJson(ex.goalInputRef || null),
          postResetSig: ''
        };
      }

      function bumpSeqs(state) {
        state.originSyncSeq = (Number(state.originSyncSeq) || 0) + 1;
        state.corridorSeq = (Number(state.corridorSeq) || 0) + 1;
        state.miniSplitSeq = (Number(state.miniSplitSeq) || 0) + 1;
      }

      function resetStateAtomic(state, mode, opts) {
        const m = mode || 'legs_only';
        const o = opts || {};
        const keepSharedOrigin = Boolean(o.keepSharedOrigin);
        const effectiveMode = (m === 'clear_all' && keepSharedOrigin) ? 'journey_all' : m;
        const restoreOrigin = (effectiveMode === 'goal_only' || effectiveMode === 'clear_all')
          ? null
          : pickRestoreOrigin(state);

        bumpSeqs(state);
        state.corridorData = null;
        state.corridorPairKey = '';
        state.fareSourceNote = '';
        state.fareSourceIsWarn = false;
        state.miniSplit = null;
        state.statusMsg = '';
        state.statusIsErr = false;
        state.resetConfirmOpen = false;
        state.resetConfirmSig = '';
        state.resetKeepSharedOrigin = false;
        state.directFare = null;
        state.directFarePairKey = '';
        state.goalReached = false;
        state.goalEditorOpen = false;

        if (effectiveMode === 'goal_only') {
          state.goalStation = null;
        } else {
          state.legs = [];
          state.editingLegIndex = null;
          state.editReplaceMode = o.defaultEditReplaceMode || state.editReplaceMode || 'truncate';
          state.targetFare = null;
          state.targetFareOrigin = null;
          state.lastCarriedSplitSig = '';
          state.collapsed = false;
          state.originSnapshot = null;
          if (effectiveMode === 'journey_all' || effectiveMode === 'clear_all') {
            state.goalStation = null;
            if (o.resetCorridorMode && state.corridorMode !== undefined) {
              state.corridorMode = o.resetCorridorMode;
            }
          }
        }

        return {
          mode: effectiveMode,
          originSyncSeq: state.originSyncSeq,
          restoreOrigin,
          clearOriginInput: effectiveMode === 'clear_all',
          clearGoalInput: effectiveMode === 'goal_only' || effectiveMode === 'journey_all' || effectiveMode === 'clear_all'
        };
      }

      function restoreUndoSnapshot(state, snap) {
        if (!state || !snap) return null;
        bumpSeqs(state);
        state.legs = cloneJson(snap.legs || []);
        state.goalStation = cloneJson(snap.goalStation || null);
        state.originSnapshot = cloneJson(snap.originSnapshot || null);
        state.targetFare = snap.targetFare !== undefined ? snap.targetFare : null;
        state.targetFareOrigin = snap.targetFareOrigin !== undefined ? snap.targetFareOrigin : null;
        state.directFare = snap.directFare !== undefined ? snap.directFare : null;
        state.directFarePairKey = snap.directFarePairKey || '';
        state.goalReached = Boolean(snap.goalReached);
        state.goalEditorOpen = false;
        state.lastCarriedSplitSig = snap.lastCarriedSplitSig || '';
        state.editReplaceMode = snap.editReplaceMode || state.editReplaceMode || 'truncate';
        if (snap.corridorMode !== null && snap.corridorMode !== undefined) {
          state.corridorMode = snap.corridorMode;
        }
        state.editingLegIndex = null;
        state.miniSplit = null;
        state.fareSourceNote = '';
        state.fareSourceIsWarn = false;
        state.statusMsg = '';
        state.statusIsErr = false;
        state.resetConfirmOpen = false;
        state.resetConfirmSig = '';
        state.resetKeepSharedOrigin = false;
        state.resetUndo = null;
        return {
          originRef: cloneJson(snap.originRef || null),
          goalInputRef: cloneJson(snap.goalInputRef || null)
        };
      }

      function isSyncCurrent(state, seq) {
        return Boolean(state) && Number(state.originSyncSeq) === Number(seq);
      }

      return {
        captureOriginBeforeFirstLeg,
        invalidateUndo,
        pickRestoreOrigin,
        getResetPromptMode,
        snapshotForUndo,
        resetStateAtomic,
        restoreUndoSnapshot,
        isSyncCurrent
      };
    })();

    function getDocElSafe(id) {
      if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return null;
      return document.getElementById(id);
    }

    function readCurrentJourneyOrigin() {
      if (typeof resolveCurrentOriginForJourney === 'function') {
        const r = resolveCurrentOriginForJourney();
        if (r && (r.id || r.name)) return r;
      }
      const rFromEl = getDocElSafe('r-from');
      if (rFromEl) {
        if (typeof StationBinding !== 'undefined' && StationBinding) {
          const b = StationBinding.read(rFromEl);
          if (b && b.id) return { id: b.id, name: b.name };
        }
        const raw = String(rFromEl.value || '').trim();
        if (raw) {
          const st = typeof findStationByInputValue === 'function' ? findStationByInputValue(raw) : null;
          return st && st.id ? { id: st.id, name: st.name } : { id: '', name: raw };
        }
      }
      if (typeof AppState !== 'undefined' && AppState.loadedReachableStationId) {
        const sid = String(AppState.loadedReachableStationId);
        const st = (typeof StationRegistry !== 'undefined' && StationRegistry.byId) ? StationRegistry.byId.get(sid) : null;
        return { id: sid, name: st ? st.name : sid };
      }
      return null;
    }

    function buildJourneyCoreSigForUndo() {
      const legsSig = Array.isArray(JourneyState.legs)
        ? JourneyState.legs.map((l) => String(l.from_station_id || '') + '>' + String(l.to_station_id || '') + ':' + String(l.fare || '')).join('|')
        : '';
      const goalSig = JourneyState.goalStation ? String(JourneyState.goalStation.id || JourneyState.goalStation.name || '') : '';
      return legsSig + '||' + goalSig;
    }

    function buildJourneyStateSigForUndo() {
      const rFromEl = getDocElSafe('r-from');
      const boundFrom = (rFromEl && typeof StationBinding !== 'undefined') ? StationBinding.read(rFromEl) : null;
      const originSig = boundFrom ? boundFrom.id : (rFromEl ? String(rFromEl.value || '').trim() : '');
      return buildJourneyCoreSigForUndo() + '||' + originSig;
    }

    function syncJourneyResetInlineBarDom() {
      if (typeof document === 'undefined' || typeof document.createElement !== 'function' || typeof document.getElementById !== 'function') return;
      if (JourneyState.resetUndo && JourneyState.resetUndo.postResetSig) {
        if (buildJourneyStateSigForUndo() !== JourneyState.resetUndo.postResetSig) {
          JourneyResetCore.invalidateUndo(JourneyState);
        }
      }
      if (JourneyState.resetConfirmOpen && JourneyState.resetConfirmSig) {
        if (buildJourneyStateSigForUndo() !== JourneyState.resetConfirmSig) {
          JourneyState.resetConfirmOpen = false;
          JourneyState.resetConfirmSig = '';
          JourneyState.resetKeepSharedOrigin = false;
        }
      }
      const oldBar = document.getElementById('journey-reset-inline-bar');
      if (oldBar && typeof oldBar.remove === 'function') oldBar.remove();
      if (typeof AppState !== 'undefined' && AppState.currentTab && AppState.currentTab !== 'reachable') return;
      if (!JourneyState.resetConfirmOpen && !JourneyState.resetUndo) return;
      const host = document.getElementById('journey-builder-bar');
      if (!host) return;

      const bar = document.createElement('div');
      bar.id = 'journey-reset-inline-bar';
      bar.style.display = 'flex';
      bar.style.flexWrap = 'wrap';
      bar.style.alignItems = 'center';
      bar.style.gap = '6px';
      bar.style.marginTop = '6px';
      bar.style.padding = '6px 8px';
      bar.style.borderRadius = '8px';
      bar.style.fontSize = '0.78rem';

      if (JourneyState.resetConfirmOpen) {
        bar.className = 'journey-reset-bar';
        bar.setAttribute('role', 'group');
        bar.setAttribute('aria-label', 'リセット範囲の選択');
        bar.style.border = '1px solid #cbd5e1';
        bar.style.background = '#f8fafc';
        const hasLegs = Array.isArray(JourneyState.legs) && JourneyState.legs.length > 0;
        const hasGoal = Boolean(JourneyState.goalStation && (JourneyState.goalStation.id || JourneyState.goalStation.name));
        const keepShared = Boolean(JourneyState.resetKeepSharedOrigin);
        const btnKeep = document.createElement('button');
        btnKeep.type = 'button';
        btnKeep.className = 'journey-btn is-primary';
        btnKeep.textContent = hasLegs
          ? (hasGoal ? '途中区間だけ消す（発駅・目的駅を残す）' : '途中区間だけ消す（発駅を残す）')
          : '目的駅だけ解除（発駅を残す）';
        btnKeep.addEventListener('click', () => { executeJourneyReset(hasLegs ? 'legs_only' : 'goal_only', { keepSharedOrigin: keepShared }); });

        const btnAll = document.createElement('button');
        btnAll.type = 'button';
        btnAll.className = 'journey-btn danger';
        btnAll.textContent = keepShared
          ? (hasGoal ? '手繰りを全クリア（目的駅も解除）' : '手繰りを全クリア')
          : (hasLegs ? (hasGoal ? 'すべて消す（発駅・目的駅も解除）' : 'すべて消す（発駅も解除）') : '発駅・目的駅ともすべて消す');
        btnAll.addEventListener('click', () => { executeJourneyReset('clear_all', { keepSharedOrigin: keepShared }); });

        const btnCancel = document.createElement('button');
        btnCancel.type = 'button';
        btnCancel.className = 'journey-btn';
        btnCancel.textContent = 'やめる';
        btnCancel.addEventListener('click', () => { JourneyState.resetConfirmOpen = false; JourneyState.resetConfirmSig = ''; JourneyState.resetKeepSharedOrigin = false; syncJourneyResetInlineBarDom(); });

        bar.appendChild(btnKeep);
        bar.appendChild(btnAll);
        bar.appendChild(btnCancel);
      } else if (JourneyState.resetUndo) {
        bar.className = 'journey-reset-bar is-undo';
        bar.setAttribute('role', 'status');
        bar.setAttribute('aria-live', 'polite');
        bar.style.justifyContent = 'space-between';
        bar.style.border = '1px solid #99f6e4';
        bar.style.background = '#f0fdfa';
        bar.style.color = '#0f766e';
        const msg = document.createElement('span');
        msg.textContent = 'リセットしました';
        const actions = document.createElement('span');
        actions.style.display = 'inline-flex';
        actions.style.gap = '6px';
        const btnUndo = document.createElement('button');
        btnUndo.type = 'button';
        btnUndo.className = 'journey-btn';
        btnUndo.textContent = '元に戻す';
        btnUndo.addEventListener('click', () => { handleJourneyResetUndo(); });
        const btnDismiss = document.createElement('button');
        btnDismiss.type = 'button';
        btnDismiss.className = 'journey-btn';
        btnDismiss.setAttribute('aria-label', '閉じる');
        btnDismiss.textContent = '×';
        btnDismiss.addEventListener('click', () => { JourneyResetCore.invalidateUndo(JourneyState); syncJourneyResetInlineBarDom(); });
        actions.appendChild(btnUndo);
        actions.appendChild(btnDismiss);
        bar.appendChild(msg);
        bar.appendChild(actions);
      }

      if (host.classList && host.classList.contains('hidden') && typeof host.insertAdjacentElement === 'function') {
        host.insertAdjacentElement('afterend', bar);
      } else if (typeof host.appendChild === 'function') {
        host.appendChild(bar);
      }
    }

    async function clearReachableOriginSafely() {
      if (typeof reachableSearchAbortCtrl !== 'undefined' && reachableSearchAbortCtrl) {
        try { reachableSearchAbortCtrl.abort(); } catch (e) {}
        reachableSearchAbortCtrl = null;
      }
      AppState.searchSeq = (Number(AppState.searchSeq) || 0) + 1;
      AppState.reachableSeq = (Number(AppState.reachableSeq) || 0) + 1;
      if (typeof clearReachableFallbackNotice === 'function') clearReachableFallbackNotice();
      if (typeof resetReachableSearchState === 'function') {
        resetReachableSearchState();
      } else {
        AppState.loadedReachableStationId = '';
        AppState.lastReachableFromId = '';
        AppState.lastReachableFromName = '';
        AppState.lastReachableStations = [];
        AppState.loadedReachableFares = [];
      }
      AppState.routeMapPendingStation = null;
      const rFromEl = document.getElementById('r-from');
      if (rFromEl) {
        if (typeof StationBinding !== 'undefined') StationBinding.setUnbound(rFromEl, '');
        else rFromEl.value = '';
      }
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      if (typeof syncReachableFares === 'function') {
        await syncReachableFares(true);
      }
    }

    async function clearJourneyGoalStation() {
      JourneyResetCore.invalidateUndo(JourneyState);
      JourneyResetCore.resetStateAtomic(JourneyState, 'goal_only');
      closeGoalPickersIfOpen();
      const inputEl = document.getElementById('j-goal');
      if (inputEl) {
        if (typeof StationBinding !== 'undefined') StationBinding.setUnbound(inputEl, '');
        else inputEl.value = '';
      }
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      saveJourneyDraft();
      renderJourneyBuilderBar();
      syncJourneyResetInlineBarDom();
      if (AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
        renderReachableResults();
      }
      if (AppState.currentTab === 'reachable' && typeof renderRouteMap === 'function') {
        renderRouteMap(false);
      }
    }

    function setJourneyCorridorMode(mode, trigger) {
      const prevMode = JourneyState.corridorMode;
      const next = sanitizeCorridorMode(mode);
      if (prevMode === next) return;
      JourneyState.corridorMode = next;
      const srcTrigger = (trigger === 'rescue' || trigger === 'strip') ? trigger : 'toolbar';
      if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
        Telemetry.track('corridor_mode_change', { from_mode: prevMode, to_mode: next, trigger: srcTrigger });
      }
      saveJourneyDraft();
      renderJourneyBuilderBar();
      if (AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
        renderReachableResults();
      }
    }

    async function onJourneyGoalPicked(isExplicitPick) {
      if (isExplicitPick === false) {
        return;
      }
      const inputEl = document.getElementById('j-goal');
      const raw = inputEl ? inputEl.value.trim() : '';
      if (!raw) {
        await clearJourneyGoalStation();
        return;
      }
      const hasSB = typeof StationBinding !== 'undefined' && StationBinding;
      let st = null;
      if (hasSB) {
        const gRes = await StationBinding.resolveForInput(inputEl, {
          rawInput: raw,
          contextStation: readCurrentJourneyOrigin(),
          resolveFallback: typeof resolveStation === 'function' ? resolveStation : null
        });
        if (gRes.status === 'ambiguous') {
          const disp = typeof cleanDisplayStation === 'function' ? cleanDisplayStation(raw) : raw;
          JourneyState.statusMsg = '目的駅「' + disp + '」に同名駅が複数あります。候補リストまたは路線図から選んでください。';
          JourneyState.statusIsErr = true;
          renderJourneyBuilderBar();
          return;
        }
        st = gRes.status === 'ok' ? gRes.station : null;
      } else {
        st = typeof findStationByInputValue === 'function' ? findStationByInputValue(raw) : null;
        if (!st && typeof resolveStation === 'function') {
          st = await resolveStation(raw);
        }
      }
      if (!st || !st.id) {
        JourneyState.statusMsg = '「' + raw + '」は収録駅マスタに見つかりませんでした。候補から選んでください。';
        JourneyState.statusIsErr = true;
        renderJourneyBuilderBar();
        return;
      }
      if (inputEl) {
        if (hasSB) StationBinding.bind(inputEl, st);
        else inputEl.value = st.name;
      }
      JourneyResetCore.invalidateUndo(JourneyState);
      if (isExplicitPick !== true && typeof recordStationUsage === 'function') {
        recordStationUsage(st.id, st.name, true);
      }
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      if (typeof renderFrequentOriginsChips === 'function') renderFrequentOriginsChips();
      JourneyState.statusMsg = '';
      JourneyState.statusIsErr = false;
      await setJourneyGoalStation({ id: st.id, name: st.name });
    }

    async function refreshJourneyDirectFare() {
      const legs = JourneyState.legs;
      if (!Array.isArray(legs) || legs.length === 0) {
        JourneyState.directFare = null;
        JourneyState.directFarePairKey = '';
        return null;
      }
      const first = legs[0];
      const last = legs[legs.length - 1];
      if (first.from_station_id === last.to_station_id) {
        JourneyState.directFare = null;
        JourneyState.directFarePairKey = first.from_station_id + '->' + last.to_station_id;
        saveJourneyDraft();
        renderJourneyBuilderBar();
        return null;
      }
      if (legs.length === 1) {
        JourneyState.directFare = first.fare;
        JourneyState.directFarePairKey = first.from_station_id + '->' + last.to_station_id;
        saveJourneyDraft();
        renderJourneyBuilderBar();
        return first.fare;
      }
      const pairKey = first.from_station_id + '->' + last.to_station_id;
      if (JourneyState.directFarePairKey === pairKey && JourneyState.directFare !== null) {
        return JourneyState.directFare;
      }
      const fetched = await fetchDirectFareBetween(first.from_station_id, last.to_station_id);
      const curFirst = JourneyState.legs[0];
      const curLast = JourneyState.legs[JourneyState.legs.length - 1];
      if (!curFirst || !curLast || (curFirst.from_station_id + '->' + curLast.to_station_id) !== pairKey) {
        return null;
      }
      JourneyState.directFare = fetched;
      JourneyState.directFarePairKey = pairKey;
      saveJourneyDraft();
      renderJourneyBuilderBar();
      return fetched;
    }

    async function backfillMissingDirectFaresInSavedPlans() {
      const data = loadSavedSplitPlansData();
      let changed = false;
      for (const route of data.routes) {
        if (route.fromId === route.toId) continue;
        const needsFill = route.plans.some((p) => !p.isLoop && p.directFare === null);
        if (!needsFill) continue;
        const df = await fetchDirectFareBetween(route.fromId, route.toId);
        if (df === null) continue;
        for (const p of route.plans) {
          if (!p.isLoop && p.directFare === null) {
            p.directFare = df;
            p.diffFromDirect = computeDirectDiff(p.totalFare, df, false);
            changed = true;
          }
        }
      }
      if (changed) {
        saveSavedSplitPlansData(data);
        renderSavedPlansShell();
      }
    }

    function renderMiniTimelineFromLegs(legs, highlightFare, opts) {
      const o = opts || {};
      const editable = Boolean(o.editable);
      const editingIdx = typeof o.editingLegIndex === 'number' ? o.editingLegIndex : null;
      const arr = Array.isArray(legs) ? legs : [];
      if (arr.length === 0) return '';
      const parts = [];
      arr.forEach((leg, idx) => {
        if (idx === 0) {
          parts.push(
            typeof renderStationSignMiniHtml === 'function'
              ? renderStationSignMiniHtml({
                  stationId: leg.from_station_id,
                  stationName: leg.from_station_name,
                  role: 'from',
                  telemetryContext: 'journey',
                  showLineLabel: false
                })
              : '<span class="st-node">' + escapeHtml(leg.from_station_name) + '</span>'
          );
        }
        const isSame = highlightFare != null && Number(leg.fare) === Number(highlightFare);
        const isEditingThis = editable && editingIdx === idx;
        const fareEl = editable
          ? '<button type="button" class="journey-fare-pill' + (isSame ? ' is-same' : '') + (isEditingThis ? ' is-editing-leg' : '') + '" data-journey-edit-leg="' + idx + '" title="第' + (idx + 1) + '区間（' + escapeHtml(leg.from_station_name) + '→' + escapeHtml(leg.to_station_name) + '）の運賃・下車駅を選び直す">' +
              Number(leg.fare) + '円 ✎' +
            '</button>'
          : '<span class="journey-fare-pill' + (isSame ? ' is-same' : '') + '">' + Number(leg.fare) + '円</span>';
        parts.push(
          '<span class="leg-hop">' +
            '<span class="leg-conn" aria-hidden="true"></span>' +
            fareEl +
            '<span class="leg-conn is-arrow" aria-hidden="true"></span>' +
          '</span>'
        );
        const isLast = idx === arr.length - 1;
        parts.push(
          typeof renderStationSignMiniHtml === 'function'
            ? renderStationSignMiniHtml({
                stationId: leg.to_station_id,
                stationName: leg.to_station_name,
                role: isLast ? 'to' : 'via',
                telemetryContext: 'journey',
                showLineLabel: !isLast
              })
            : '<span class="st-node">' + escapeHtml(leg.to_station_name) + '</span>'
        );
      });
      const ghostGoal = o.ghostGoal && o.ghostGoal.id && o.ghostGoal.name ? o.ghostGoal : null;
      const tailLeg = arr[arr.length - 1];
      if (ghostGoal && (!tailLeg || String(tailLeg.to_station_id) !== String(ghostGoal.id))) {
        const remFare = o.ghostRemainingFare != null && Number(o.ghostRemainingFare) > 0
          ? Number(o.ghostRemainingFare)
          : null;
        const ghostConnLabel = remFare != null ? ('残りを分割（直行 ' + remFare + '円）') : '残りを分割';
        const ghostConnTitle = remFare != null
          ? ('残り区間の直行 ' + remFare + '円 — タップして分割提案を表示・1タップ合体')
          : 'タップして残り区間の分割提案を表示・1タップ合体';
        parts.push(
          '<span class="leg-hop is-goal-ghost" data-goal-ghost="1">' +
            '<span class="leg-conn is-dashed" aria-hidden="true"></span>' +
            '<button type="button" class="journey-ghost-pill is-actionable" data-journey-action="mini-split-remaining" title="' + escapeHtml(ghostConnTitle) + '">✂️ ' + escapeHtml(ghostConnLabel) + '</button>' +
            '<span class="leg-conn is-dashed is-arrow" aria-hidden="true"></span>' +
          '</span>' +
          '<span class="journey-ghost-goal-node" data-goal-ghost="1" title="設定中の目的駅（未到達）">' +
            '🏁 ' + escapeHtml(ghostGoal.name) +
          '</span>'
        );
      }
      return parts.join('');
    }

    function renderSavedPlansShell() {
      const shell = document.getElementById('saved-plans-shell');
      if (!shell) return;
      const data = loadSavedSplitPlansData();
      const stats = getSavedSplitPlansStats();
      const capLabel = stats.maxRoutes > 0
        ? (stats.routeCount + '/' + stats.maxRoutes + 'ルート・計' + stats.totalPlans + '件')
        : ('計' + stats.totalPlans + '件');

      let drawerHtml = '';
      if (JourneyState.savedPanelOpen) {
        const noticeHtml = JourneyState.savedNotice
          ? '<div class="saved-plans-notice' + (JourneyState.savedNoticeIsErr ? ' is-err' : '') + '">' + escapeHtml(JourneyState.savedNotice) + '</div>'
          : '';
        if (data.routes.length === 0) {
          drawerHtml = '<div class="saved-plans-drawer">' + noticeHtml +
            '<p class="saved-plans-empty">保存済みのマイプランはまだありません。分割結果の「☆ 保存」や、逆引きの「🧭 行程開始／追加」で組み立てた行程を最大' + stats.maxRoutes + 'ルート×各' + stats.maxPerRoute + 'プランまで保存・比較できます。</p>' +
          '</div>';
        } else {
          const groupsHtml = data.routes.map((route) => {
            const plansHtml = route.plans.map((p) => {
              const hlFare = p.dominantCount >= 2 ? p.dominantFare : null;
              const srcBadge = p.source === 'journey'
                ? '<span class="saved-plan-source is-journey">🧭 手繰り</span>'
                : '<span class="saved-plan-source">✂️ 分割</span>';
              const directInfo = formatDirectDiffLabel(p.totalFare, p.directFare, p.isLoop);
              const diffTxt = directInfo.text
                ? (' <span class="journey-direct-diff ' + directInfo.cls + '">' + escapeHtml(directInfo.text) + '</span>')
                : '';
              const sameTxt = p.dominantCount >= 2 && p.dominantFare
                ? (' / 同一運賃 ' + p.dominantFare + '円×' + p.dominantCount + '回')
                : '';
              return '<div class="saved-plan-card">' +
                '<div class="journey-timeline">' + renderMiniTimelineFromLegs(p.legs, hlFare, { editable: false }) + '</div>' +
                '<div class="saved-plan-meta">' +
                  '<span>' + srcBadge + '合計 <strong>' + p.totalFare + '円</strong>' + diffTxt + ' / 途中下車' + p.stopCount + '回' + sameTxt + '</span>' +
                  '<span class="saved-route-btns">' +
                    '<button type="button" class="saved-mini-btn repeat" data-saved-plans-action="record-plan-oneway" data-route-key="' + escapeHtml(route.routeKey) + '" data-plan-id="' + escapeHtml(p.planId) + '" title="このマイプランの片道分を今月の乗車回数に記録">🚃 片道</button>' +
                    '<button type="button" class="saved-mini-btn repeat is-roundtrip" data-saved-plans-action="record-plan-roundtrip" data-route-key="' + escapeHtml(route.routeKey) + '" data-plan-id="' + escapeHtml(p.planId) + '" title="このマイプランの往復分を今月の乗車回数に記録">🔁 往復</button>' +
                    '<button type="button" class="saved-mini-btn" data-saved-plans-action="load-plan-journey" data-route-key="' + escapeHtml(route.routeKey) + '" data-plan-id="' + escapeHtml(p.planId) + '">🧭 行程で開く</button>' +
                    '<button type="button" class="saved-mini-btn danger" data-saved-plans-action="delete-plan" data-route-key="' + escapeHtml(route.routeKey) + '" data-plan-id="' + escapeHtml(p.planId) + '">削除</button>' +
                  '</span>' +
                '</div>' +
              '</div>';
            }).join('');

            return '<div class="saved-route-group">' +
              '<div class="saved-route-head">' +
                '<div class="saved-route-title">' +
                  '<span>' + escapeHtml(route.fromName) + ' → ' + escapeHtml(route.toName) + '</span>' +
                  '<span class="saved-plans-cap-pill">' + route.plans.length + '/' + stats.maxPerRoute + 'プラン</span>' +
                '</div>' +
                '<div class="saved-route-btns">' +
                  '<button type="button" class="saved-mini-btn" data-saved-plans-action="restore-route" data-route-key="' + escapeHtml(route.routeKey) + '">✂️ 分割探索で開く</button>' +
                  '<button type="button" class="saved-mini-btn danger" data-saved-plans-action="delete-route" data-route-key="' + escapeHtml(route.routeKey) + '">ルート削除</button>' +
                '</div>' +
              '</div>' +
              plansHtml +
            '</div>';
          }).join('');
          drawerHtml = '<div class="saved-plans-drawer">' + noticeHtml + groupsHtml + '</div>';
        }
      }

      shell.innerHTML =
        '<div class="saved-plans-bar">' +
          '<div class="saved-plans-bar-left">' +
            '<span class="saved-plans-bar-title">★ マイプラン</span>' +
            '<span class="saved-plans-cap-pill">' + escapeHtml(capLabel) + '</span>' +
          '</div>' +
          '<button type="button" class="saved-plans-toggle-btn" data-saved-plans-action="toggle" aria-expanded="' + (JourneyState.savedPanelOpen ? 'true' : 'false') + '">' +
            (JourneyState.savedPanelOpen ? '保存一覧を畳む ▴' : '保存一覧を開く ▾') +
          '</button>' +
        '</div>' +
        drawerHtml;
    }

    function getActiveGoalStationSafe() {
      if (typeof JourneyState === 'undefined' || !JourneyState || !JourneyState.goalStation || !JourneyState.goalStation.id) {
        return null;
      }
      return {
        id: String(JourneyState.goalStation.id),
        name: String(JourneyState.goalStation.name || JourneyState.goalStation.id)
      };
    }

    function getReachableOriginStationBadge(stationId) {
      const sid = String(stationId || '');
      if (!sid) return null;
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      if (legs.length > 0) return null;
      const goal = getActiveGoalStationSafe();
      if (goal && goal.id === sid) {
        return { label: '🏁 目的駅（同駅）', tone: 'warn' };
      }
      return null;
    }

    function syncSameStationNotice() {
      const warnEl = document.getElementById('r-from-goal-warn');
      if (!warnEl) return false;
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      const goal = getActiveGoalStationSafe();
      const origin = legs.length === 0 ? resolveCurrentOriginForJourney() : null;
      const shouldWarn = Boolean(
        legs.length === 0 &&
        !JourneyState.goalReached &&
        origin && origin.id &&
        goal && goal.id &&
        origin.id === goal.id
      );
      if (!shouldWarn) {
        warnEl.classList.add('hidden');
        warnEl.innerHTML = '';
        return false;
      }
      warnEl.classList.remove('hidden');
      warnEl.innerHTML =
        '<span>⚠ 発駅と目的駅が同じ「' + escapeHtml(goal.name) + '」です（周回扱い・方向絞り込み無効）</span>' +
        '<button type="button" class="journey-inline-clear-btn" data-journey-action="clear-goal">目的駅を解除</button>';
      return true;
    }

    function getJourneyGoalStationBadge(stationId) {
      const sid = String(stationId || '');
      if (!sid) return null;
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      if (legs.length === 0) {
        const origin = resolveCurrentOriginForJourney();
        if (origin && origin.id === sid) {
          return { label: '発駅と同じ（周回）', tone: 'warn' };
        }
        return null;
      }
      const lastLeg = legs[legs.length - 1];
      if (lastLeg && String(lastLeg.to_station_id) === sid) {
        return { label: '現在地', tone: 'muted' };
      }
      const firstLeg = legs[0];
      if (firstLeg && String(firstLeg.from_station_id) === sid) {
        return { label: '出発駅（周回）', tone: 'info' };
      }
      return null;
    }

    function renderGoalSameStationNoticeHtml(candidateId) {
      const origin = resolveCurrentOriginForJourney();
      const targetId = String(candidateId || (JourneyState.goalStation && JourneyState.goalStation.id) || '');
      if (!origin || !origin.id || !targetId || origin.id !== targetId) return '';
      return '<div class="journey-picker-same-warn">⚠ 発駅（' + escapeHtml(origin.name) + '）と同じ駅です（周回ルート扱い）</div>';
    }

    function renderGoalEndpointPanelHtml(goal, panelOpts) {
      const po = panelOpts || {};
      const isEditorOpen = Boolean(JourneyState.goalEditorOpen);
      if (!goal || !goal.id || !goal.name) {
        return '<button type="button" class="journey-endpoint-panel is-goal is-empty' + (isEditorOpen ? ' is-editor-open' : '') + '" data-journey-action="open-goal-editor" aria-expanded="' + (isEditorOpen ? 'true' : 'false') + '" title="' + (isEditorOpen ? '目的駅の入力フォームを閉じる' : '目的駅を設定して経路上の駅に絞り込む') + '">' +
          '<span class="journey-panel-tag">🏁 目的駅（任意）</span>' +
          '<span class="journey-panel-empty-cta">' + (isEditorOpen ? '✕ 入力を閉じる' : '＋ 目的駅を設定') + '</span>' +
        '</button>';
      }
      const cls = 'journey-endpoint-panel is-goal'
        + (po.reached ? ' is-reached' : '')
        + (po.ghost ? ' is-ghost' : '')
        + (po.sameAsOrigin ? ' is-same' : '')
        + (isEditorOpen ? ' is-editor-open' : '');
      const ghostAttr = po.ghost ? ' data-goal-ghost="1"' : '';
      const tagText = po.reached ? '🏁 目的駅（到達済）' : '🏁 目的駅';
      const titleText = po.reached ? '目的駅に到達済み' : (po.sameAsOrigin ? '発駅と同じ駅（周回）' : '設定中の目的駅');
      return '<div class="' + cls + '"' + ghostAttr + ' title="' + escapeHtml(titleText) + '">' +
        '<div class="journey-panel-head">' +
          '<span class="journey-panel-tag">' + tagText + '</span>' +
          '<span class="journey-panel-actions">' +
            '<button type="button" class="journey-panel-btn' + (isEditorOpen ? ' is-active' : '') + '" data-journey-action="open-goal-editor" aria-expanded="' + (isEditorOpen ? 'true' : 'false') + '" title="' + (isEditorOpen ? '目的駅の変更フォームを閉じる' : '目的駅を変更') + '">' + (isEditorOpen ? '編集中' : '変更') + '</button>' +
            '<button type="button" class="journey-panel-btn is-danger" data-journey-action="clear-goal" title="目的駅の設定を解除">解除</button>' +
          '</span>' +
        '</div>' +
        '<div class="journey-panel-station">' + escapeHtml(goal.name) + '</div>' +
      '</div>';
    }

    function renderOriginEndpointPanelHtml(origin, opts) {
      const o = opts || {};
      if (!origin || !origin.name) {
        return '<button type="button" class="journey-endpoint-panel is-origin is-empty" data-journey-action="focus-origin" title="出発駅を選択する">' +
          '<span class="journey-panel-tag">📍 発駅</span>' +
          '<span class="journey-panel-empty-cta">📍 出発駅を選択</span>' +
        '</button>';
      }
      return '<div class="journey-endpoint-panel is-origin" title="出発駅">' +
        '<div class="journey-panel-head">' +
          '<span class="journey-panel-tag">📍 発駅</span>' +
          (o.allowChange
            ? '<button type="button" class="journey-panel-btn" data-journey-action="focus-origin" title="出発駅を変更">変更</button>'
            : '') +
        '</div>' +
        '<div class="journey-panel-station">' + escapeHtml(origin.name) + '</div>' +
      '</div>';
    }

    function renderJourneyRouteStageHtml(ctx) {
      const legs = ctx.legs;
      const hasLegs = ctx.hasLegs;
      const goal = ctx.goal;
      const origin = ctx.origin;
      const isGoalReached = ctx.isGoalReached;

      if (!hasLegs) {
        const isSameAsOrigin = Boolean(origin && goal && origin.id === goal.id);
        const cd = (origin && goal) ? getActiveCorridorContextForFrom(origin.id) : null;
        let connText = '1区間ずつ手繰る';
        let connTitle = 'タップしてこの区間の分割提案を表示・1タップ適用';
        let connWarn = false;
        if (isSameAsOrigin) {
          connText = '⚠ 発駅と同駅（周回）';
          connWarn = true;
        } else if (origin && goal && cd && cd.ok) {
          connText = '分割案を見る（直行 ' + cd.direct_fare + '円）';
          connTitle = '直行 ' + cd.direct_fare + '円 / ' + cd.direct_km + 'km — タップして分割提案を表示・1タップ適用';
        } else if (origin && goal) {
          connText = '分割案を見る';
          connTitle = 'タップしてこの区間の分割提案を表示・1タップ適用';
        } else if (!origin && goal) {
          connText = '発駅を選ぶと絞込';
        } else if (origin && !goal) {
          connText = '下の駅から1区間目を追加';
        }
        return '<div class="journey-route-stage is-zero-leg">' +
          '<span class="leg-hop journey-stage-connector">' +
            '<span class="leg-conn is-dashed" aria-hidden="true"></span>' +
            (origin && goal && !isSameAsOrigin && !connWarn
              ? '<button type="button" class="journey-stage-pill is-actionable" data-journey-action="mini-split-remaining" title="' + escapeHtml(connTitle) + '">✂️ ' + escapeHtml(connText) + '</button>'
              : '<span class="journey-stage-pill' + (connWarn ? ' is-warn' : '') + '">' + escapeHtml(connText) + '</span>') +
            '<span class="leg-conn is-dashed is-arrow" aria-hidden="true"></span>' +
          '</span>' +
          renderOriginEndpointPanelHtml(origin, { allowChange: true }) +
          '<span class="journey-stage-mid-arrow" aria-hidden="true">→</span>' +
          renderGoalEndpointPanelHtml(goal, { sameAsOrigin: isSameAsOrigin }) +
        '</div>';
      }

      const hlFare = ctx.hlFare;
      const editingIdx = ctx.editingLegIndex;
      const parts = [];
      parts.push(renderOriginEndpointPanelHtml({
        id: legs[0].from_station_id,
        name: legs[0].from_station_name
      }, { allowChange: false }));

      legs.forEach((leg, idx) => {
        const isSame = hlFare != null && Number(leg.fare) === Number(hlFare);
        const isEditingThis = editingIdx === idx;
        const fareEl =
          '<button type="button" class="journey-fare-pill' + (isSame ? ' is-same' : '') + (isEditingThis ? ' is-editing-leg' : '') + '" data-journey-edit-leg="' + idx + '" title="第' + (idx + 1) + '区間（' + escapeHtml(leg.from_station_name) + '→' + escapeHtml(leg.to_station_name) + '）の運賃・下車駅を選び直す">' +
            Number(leg.fare) + '円 ✎' +
          '</button>';
        parts.push(
          '<span class="leg-hop">' +
            '<span class="leg-conn" aria-hidden="true"></span>' +
            fareEl +
            '<span class="leg-conn is-arrow" aria-hidden="true"></span>' +
          '</span>'
        );
        const isLast = idx === legs.length - 1;
        if (isLast && isGoalReached && goal && String(leg.to_station_id) === String(goal.id)) {
          parts.push(renderGoalEndpointPanelHtml(goal, { reached: true, ghost: false }));
        } else {
          parts.push(
            typeof renderStationSignMiniHtml === 'function'
              ? renderStationSignMiniHtml({
                  stationId: leg.to_station_id,
                  stationName: leg.to_station_name,
                  role: isLast ? 'to' : 'via',
                  telemetryContext: 'journey',
                  showLineLabel: !isLast
                })
              : '<span class="st-node">' + escapeHtml(leg.to_station_name) + '</span>'
          );
        }
      });

      const lastLeg = legs[legs.length - 1];
      const canShowGhostGoal = Boolean(
        goal &&
        !isGoalReached &&
        String(lastLeg.to_station_id) !== String(goal.id)
      );
      if (canShowGhostGoal) {
        const ghostCorridor = getActiveCorridorContextForFrom(lastLeg.to_station_id);
        const remFare = ghostCorridor && ghostCorridor.ok && ghostCorridor.direct_fare
          ? Number(ghostCorridor.direct_fare)
          : null;
        const ghostConnLabel = remFare != null ? ('残りを分割（直行 ' + remFare + '円）') : '残りを分割';
        const ghostConnTitle = remFare != null
          ? ('残り区間の直行 ' + remFare + '円 — タップして分割提案を表示・1タップ合体')
          : 'タップして残り区間の分割提案を表示・1タップ合体';
        parts.push(
          '<span class="leg-hop is-goal-ghost" data-goal-ghost="1">' +
            '<span class="leg-conn is-dashed" aria-hidden="true"></span>' +
            '<button type="button" class="journey-ghost-pill is-actionable" data-journey-action="mini-split-remaining" title="' + escapeHtml(ghostConnTitle) + '">✂️ ' + escapeHtml(ghostConnLabel) + '</button>' +
            '<span class="leg-conn is-dashed is-arrow" aria-hidden="true"></span>' +
          '</span>' +
          renderGoalEndpointPanelHtml(goal, { ghost: true })
        );
      }

      return '<div class="journey-route-stage has-legs">' + parts.join('') + '</div>';
    }

    function renderJourneyBuilderHeaderHtml(ctx) {
      const isCollapsed = ctx.isCollapsed;
      const isEditing = ctx.isEditing;
      const hasLegs = ctx.hasLegs;
      const goal = ctx.goal;
      const origin = ctx.origin;
      const legs = ctx.legs;
      const stats = ctx.stats;

      let leftHtml = '';
      if (isCollapsed) {
        let routeSummary = '';
        if (hasLegs) {
          const firstLeg = legs[0];
          const lastLeg = legs[legs.length - 1];
          if (goal && ctx.isGoalReached) {
            routeSummary = '<strong>' + escapeHtml(firstLeg.from_station_name) + '</strong> ──(' + legs.length + '区間・' + stats.totalFare + '円・到達済)──▶ <strong>🏁 ' + escapeHtml(goal.name) + '</strong>';
          } else if (goal) {
            routeSummary = '<strong>' + escapeHtml(firstLeg.from_station_name) + '</strong> ──(' + legs.length + '区間・現在地:' + escapeHtml(lastLeg.to_station_name) + '・' + stats.totalFare + '円)──▶ <strong>🏁 ' + escapeHtml(goal.name) + '</strong>';
          } else {
            routeSummary = '<strong>' + escapeHtml(firstLeg.from_station_name) + ' → ' + escapeHtml(lastLeg.to_station_name) + '</strong>（' + legs.length + '区間・計' + stats.totalFare + '円）';
          }
        } else if (origin && goal) {
          routeSummary = '<strong>' + escapeHtml(origin.name) + '</strong> ──▶ <strong>🏁 ' + escapeHtml(goal.name) + '</strong>（0区間目）';
        } else if (origin) {
          routeSummary = '発駅: <strong>' + escapeHtml(origin.name) + '</strong>（目的駅未設定）';
        } else if (goal) {
          routeSummary = '発駅未設定 ──▶ <strong>🏁 ' + escapeHtml(goal.name) + '</strong>';
        } else {
          routeSummary = '発駅・目的駅 未設定';
        }
        leftHtml =
          '<div class="journey-head-left">' +
            '<span class="journey-title">🧭 手繰り</span>' +
            '<span class="journey-collapsed-summary">' + routeSummary + '</span>' +
            (ctx.directDiffHtml || '') +
          '</div>';
      } else {
        let pillHtml = '';
        if (hasLegs) {
          const lastLeg = legs[legs.length - 1];
          pillHtml = '<span class="journey-current-pill">現在地: ' + escapeHtml(lastLeg.to_station_name) + '（' + legs.length + '区間・途中下車' + stats.stopCount + '回）</span>';
        } else if (origin && goal) {
          pillHtml = '<span class="journey-current-pill">0区間目・経路絞込ON</span>';
        } else if (origin) {
          pillHtml = '<span class="journey-current-pill is-muted">0区間目・下の駅から手繰り開始</span>';
        } else if (goal) {
          pillHtml = '<span class="journey-current-pill is-warn">発駅未設定</span>';
        } else {
          pillHtml = '<span class="journey-current-pill is-muted">1区間ずつ手繰って行程作成</span>';
        }
        leftHtml =
          '<div class="journey-head-left">' +
            '<span class="journey-title">🧭 手繰り行程ビルダー</span>' +
            pillHtml +
          '</div>';
      }

      const toggleBtnHtml = isEditing
        ? '<span class="journey-editing-badge">✎ 区間編集中</span>'
        : '<button type="button" class="journey-collapse-btn' + (isCollapsed ? ' is-collapsed' : '') + '" data-journey-action="toggle-collapse" aria-expanded="' + (isCollapsed ? 'false' : 'true') + '" title="' + (isCollapsed ? '手繰り行程ビルダーを開く' : '手繰り行程ビルダーを畳む') + '">' +
            (isCollapsed ? '開く ▾' : '畳む ▴') +
          '</button>';

      return leftHtml + toggleBtnHtml;
    }

    function syncGoalBarDom() {
      const goalBar = document.getElementById('journey-goal-bar');
      const hasLegs = Array.isArray(JourneyState.legs) && JourneyState.legs.length > 0;
      const goal = JourneyState.goalStation;
      const showEditor = Boolean(JourneyState.goalEditorOpen);

      if (goalBar) {
        goalBar.classList.toggle('hidden', !showEditor && !goal);
        goalBar.classList.toggle('has-legs', hasLegs);
        goalBar.classList.toggle('has-goal', Boolean(goal));
      }

      const editorEl = document.getElementById('journey-goal-editor');
      if (editorEl) editorEl.classList.toggle('hidden', !showEditor);

      const editorLabel = document.getElementById('journey-goal-editor-label');
      if (editorLabel) {
        editorLabel.textContent = goal ? '🏁 目的駅を変更' : '🏁 目的駅を設定';
      }

      const cancelEditBtn = document.getElementById('btn-j-goal-cancel-edit');
      if (cancelEditBtn) cancelEditBtn.classList.toggle('hidden', !showEditor);

      const inputEl = document.getElementById('j-goal');
      if (inputEl && document.activeElement !== inputEl && !JourneyState.goalEditorOpen) {
        const expected = goal ? goal.name : '';
        const expectedId = (goal && goal.id) ? String(goal.id) : '';
        const hasGoalSyncSB = typeof StationBinding !== 'undefined' && StationBinding;
        const curGoalBound = (hasGoalSyncSB && typeof StationBinding.read === 'function') ? StationBinding.read(inputEl) : null;
        const curGoalId = (curGoalBound && curGoalBound.id) ? String(curGoalBound.id) : '';
        if (hasGoalSyncSB) {
          if (expectedId) {
            if (curGoalId !== expectedId || inputEl.value !== expected) {
              StationBinding.bind(inputEl, { id: expectedId, name: expected });
            }
          } else if (curGoalId || inputEl.value !== expected) {
            StationBinding.setUnbound(inputEl, expected);
          }
        } else if (inputEl.value !== expected) {
          inputEl.value = expected;
        }
      }

      const corridorBar = document.getElementById('journey-corridor-bar');
      if (corridorBar) corridorBar.classList.toggle('hidden', !goal);

      const modesBox = document.getElementById('journey-corridor-modes');
      if (modesBox) {
        modesBox.classList.toggle('hidden', !goal);
        modesBox.querySelectorAll('[data-corridor-mode]').forEach((btn) => {
          const isAct = btn.getAttribute('data-corridor-mode') === JourneyState.corridorMode;
          btn.classList.toggle('active', isAct);
          btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });
      }

      if (typeof renderFrequentGoalsBar === 'function') renderFrequentGoalsBar();
      syncSameStationNotice();

      const metaEl = document.getElementById('journey-goal-meta');
      if (!metaEl) return;
      if (!goal) {
        metaEl.classList.add('hidden');
        metaEl.innerHTML = '';
        return;
      }

      const origin = resolveCurrentOriginForJourney();
      const cd = origin ? getActiveCorridorContextForFrom(origin.id) : null;
      const isGoalReached = Boolean(JourneyState.goalReached);
      const isSameAsOrigin = Boolean(!isGoalReached && !hasLegs && origin && origin.id === goal.id);
      const isEditingSameAsGoal = Boolean(!isGoalReached && hasLegs && origin && origin.id === goal.id);

      let projectionHtml = '';
      if (isGoalReached) {
        projectionHtml = '<span class="journey-direct-diff is-save">🏁 目的駅「' + escapeHtml(goal.name) + '」に到達済み</span>';
      } else if (isSameAsOrigin) {
        projectionHtml = renderGoalSameStationNoticeHtml(goal.id);
      } else if (isEditingSameAsGoal) {
        projectionHtml = '<span class="journey-direct-diff">現在編集中の発駅（' + escapeHtml(origin.name) + '）と目的駅が同じです（周回ルート扱い）</span>';
      } else if (cd && cd.ok) {
        if (!hasLegs) {
          projectionHtml = '<span class="corridor-filter-status-pill">通し IC ' + cd.direct_fare + '円（' + cd.direct_km + 'km）基準で絞込中</span>';
        } else {
          const stats = summarizeLegsStats(JourneyState.legs);
          const estTotal = stats.totalFare + Number(cd.direct_fare || 0);
          const first = JourneyState.legs[0];
          const firstToGoalKey = first.from_station_id + '->' + goal.id;
          const fullDirect = JourneyDirectFareCache.get(firstToGoalKey) || null;
          const diffInfo = formatDirectDiffLabel(estTotal, fullDirect, first.from_station_id === goal.id);
          projectionHtml = '<span>着地見込み: 現在 <strong>' + stats.totalFare + '円</strong> ＋ 残最短 <strong>' + cd.direct_fare + '円</strong> ＝ <strong>' + estTotal + '円</strong>' +
            (diffInfo.text ? ' <span class="journey-direct-diff ' + diffInfo.cls + '">' + escapeHtml(diffInfo.text) + '</span>' : '') +
            '</span>';
        }
      } else if (origin) {
        projectionHtml = '<span>目的駅「' + escapeHtml(goal.name) + '」への経路を計算中...</span>';
      } else {
        projectionHtml = '<span>発駅を選ぶと「' + escapeHtml(goal.name) + '」方向へ絞り込みます</span>';
      }

      metaEl.classList.remove('hidden');
      metaEl.innerHTML = projectionHtml;
    }

    const JOURNEY_DEFAULT_PRESET_FARES = [146, 157, 167, 178, 209, 230, 318, 406, 483, 561, 649, 726, 858, 935];

    function getJourneySelectableFares() {
      const loaded = Array.isArray(AppState.loadedReachableFares) ? AppState.loadedReachableFares : [];
      if (loaded.length > 0) {
        return loaded
          .map((r) => ({ ic_fare: Number(r.ic_fare), station_count: Number(r.station_count || 0) }))
          .filter((r) => Number.isFinite(r.ic_fare) && r.ic_fare > 0)
          .sort((a, b) => a.ic_fare - b.ic_fare);
      }
      const fareSet = new Set(JOURNEY_DEFAULT_PRESET_FARES);
      if (typeof FareCatalog !== 'undefined' && Array.isArray(FareCatalog.allFares)) {
        for (const f of FareCatalog.allFares) {
          const n = Number(f);
          if (Number.isFinite(n) && n > 0 && n <= 1600) fareSet.add(n);
        }
      }
      if (typeof PinnedFaresFav !== 'undefined' && typeof PinnedFaresFav.getRawItems === 'function') {
        for (const f of PinnedFaresFav.getRawItems()) {
          const n = Number(f);
          if (Number.isFinite(n) && n > 0) fareSet.add(n);
        }
      }
      if (JourneyState.targetFare) fareSet.add(Number(JourneyState.targetFare));
      if (AppState.selectedReachableFare) fareSet.add(Number(AppState.selectedReachableFare));
      return Array.from(fareSet)
        .sort((a, b) => a - b)
        .map((f) => ({ ic_fare: f, station_count: null }));
    }

    function renderJourneyFareBar() {
      const el = document.getElementById('journey-fare-bar');
      if (!el) return;
      const isEditing = typeof JourneyState.editingLegIndex === 'number' && Boolean(JourneyState.legs[JourneyState.editingLegIndex]);
      if (JourneyState.collapsed && !isEditing) return;

      const fares = getJourneySelectableFares();
      const rawCur = Number(AppState.selectedReachableFare || AppState.lastReachableFare || JourneyState.targetFare || 0);
      const curFare = Number.isFinite(rawCur) && rawCur > 0 ? rawCur : null;
      const curIdx = curFare != null ? fares.findIndex((r) => r.ic_fare === curFare) : -1;
      const hasLoadedOrigin = Array.isArray(AppState.loadedReachableFares) && AppState.loadedReachableFares.length > 0;

      const pinnedSet = new Set(
        typeof PinnedFaresFav !== 'undefined' && typeof PinnedFaresFav.getRawItems === 'function'
          ? PinnedFaresFav.getRawItems().map(Number)
          : []
      );
      const targetNum = JourneyState.targetFare != null ? Number(JourneyState.targetFare) : null;

      const editingLeg = isEditing ? JourneyState.legs[JourneyState.editingLegIndex] : null;
      const tailLeg = Array.isArray(JourneyState.legs) && JourneyState.legs.length > 0
        ? JourneyState.legs[JourneyState.legs.length - 1]
        : null;
      const curOriginObj = typeof resolveCurrentOriginForJourney === 'function' ? resolveCurrentOriginForJourney() : null;
      const anchorForSuggest = editingLeg
        ? String(editingLeg.from_station_id || '')
        : (tailLeg
            ? String(tailLeg.to_station_id || '')
            : String((curOriginObj && curOriginObj.id) || AppState.loadedReachableStationId || ''));

      const loadedOriginId = AppState.loadedReachableStationId ? String(AppState.loadedReachableStationId) : '';
      const originFaresAligned = !anchorForSuggest || !loadedOriginId || loadedOriginId === anchorForSuggest;

      let corridorFareCounts = null;
      const goal = getActiveGoalStationSafe();
      let activeCorridor = null;
      if (!isEditing && !JourneyState.goalReached && goal && originFaresAligned) {
        if (anchorForSuggest && typeof getActiveCorridorContextForFrom === 'function') {
          activeCorridor = getActiveCorridorContextForFrom(anchorForSuggest);
        }
        if (!activeCorridor && JourneyState.corridorData && JourneyState.corridorData.ok && !JourneyState.corridorPairKey) {
          const cdFrom = JourneyState.corridorData.from ? String(JourneyState.corridorData.from) : '';
          const cdGoal = JourneyState.corridorData.goal ? String(JourneyState.corridorData.goal) : '';
          if ((!cdFrom || !anchorForSuggest || cdFrom === anchorForSuggest) && (!cdGoal || cdGoal === String(goal.id || ''))) {
            activeCorridor = JourneyState.corridorData;
          }
        }
      }
      const corridorMode = sanitizeCorridorMode(JourneyState.corridorMode);
      const visitedIds = typeof getJourneyVisitedStationIds === 'function' ? getJourneyVisitedStationIds(false) : new Set();
      const prevStationId = typeof getJourneyImmediatePrevStationId === 'function' ? getJourneyImmediatePrevStationId() : '';
      if (
        hasLoadedOrigin &&
        originFaresAligned &&
        goal &&
        activeCorridor &&
        corridorMode !== 'all' &&
        !JourneyState.goalReached &&
        typeof computeCorridorFareCountMap === 'function'
      ) {
        corridorFareCounts = computeCorridorFareCountMap(activeCorridor, corridorMode, {
          suicaOnly: Boolean(AppState.reachableSuicaOnly),
          visitedIds,
          prevStationId,
          targetFare: targetNum
        });
      }
      const exact2Map = (
        hasLoadedOrigin &&
        originFaresAligned &&
        goal &&
        activeCorridor &&
        !isEditing &&
        !JourneyState.goalReached &&
        typeof computeCorridorExact2SplitMap === 'function'
      )
        ? computeCorridorExact2SplitMap(activeCorridor, corridorMode, {
            suicaOnly: Boolean(AppState.reachableSuicaOnly),
            visitedIds,
            prevStationId
          })
        : new Map();

      const placeholderOpt = curFare == null
        ? '<option value="" selected>狙い目IC運賃を選択...</option>'
        : '';
      const optsHtml = placeholderOpt + fares.map((r) => {
        const f = r.ic_fare;
        const marks = (targetNum === f ? '🧭' : '') + (pinnedSet.has(f) ? '★' : '');
        let suffix = '';
        if (r.station_count != null) {
          suffix = corridorFareCounts
            ? '（絞込' + (corridorFareCounts.get(f) || 0) + ' / 全' + r.station_count + '駅）'
            : '（' + r.station_count + '駅）';
        }
        const label = (marks ? marks + ' ' : '') + 'IC ' + f + '円' + suffix;
        return '<option value="' + f + '"' + (f === curFare ? ' selected' : '') + '>' + escapeHtml(label) + '</option>';
      }).join('');

      const prevDisabled = curIdx <= 0;
      const nextDisabled = curFare == null ? fares.length === 0 : (curIdx < 0 || curIdx >= fares.length - 1);

      const advFares = (anchorForSuggest && typeof getLineAdvisorCachedFaresForAnchor === 'function')
        ? getLineAdvisorCachedFaresForAnchor(anchorForSuggest)
        : null;
      const advSet = advFares ? new Set(advFares.map(Number)) : new Set();
      const getEffCount = (r) => {
        if (corridorFareCounts) return corridorFareCounts.get(r.ic_fare) || 0;
        return r.station_count != null ? Number(r.station_count) : 0;
      };
      const hasCommittedLegs = Array.isArray(JourneyState.legs) && JourneyState.legs.length > 0;
      const goalEntry = (hasCommittedLegs && goal && activeCorridor && activeCorridor.stations)
        ? (activeCorridor.stations[String(goal.id)] || null)
        : null;
      const directGoalFare = (
        hasCommittedLegs &&
        originFaresAligned &&
        !isEditing &&
        !JourneyState.goalReached &&
        activeCorridor &&
        !(AppState.reachableSuicaOnly && goalEntry && goalEntry.suica_ok === false)
      )
        ? parseNullablePositiveFare(activeCorridor.direct_fare)
        : null;
      const exactGoalFinishFare = (hasCommittedLegs && directGoalFare !== null && targetNum !== null && directGoalFare === targetNum)
        ? directGoalFare
        : null;
      const suggestPool = (hasLoadedOrigin && originFaresAligned && !JourneyState.goalReached)
        ? fares.filter((r) => Number.isFinite(Number(r.ic_fare)) && Number(r.ic_fare) > 0 && getEffCount(r) > 0)
        : [];
      suggestPool.sort((a, b) => {
        const fareA = Number(a.ic_fare);
        const fareB = Number(b.ic_fare);
        const exactGoalDiff = (exactGoalFinishFare !== null && fareB === exactGoalFinishFare ? 1 : 0) - (exactGoalFinishFare !== null && fareA === exactGoalFinishFare ? 1 : 0);
        if (exactGoalDiff !== 0) return exactGoalDiff;
        const exA = exact2Map.get(fareA) || null;
        const exB = exact2Map.get(fareB) || null;
        const exDiff = (exB ? 1 : 0) - (exA ? 1 : 0);
        if (exDiff !== 0) return exDiff;
        if (exA && exB) {
          if (hasCommittedLegs && targetNum !== null) {
            const tgtDiff = (fareB === targetNum ? 1 : 0) - (fareA === targetNum ? 1 : 0);
            if (tgtDiff !== 0) return tgtDiff;
          }
          const diffA = exA.diffFromDirect != null ? exA.diffFromDirect : Number.POSITIVE_INFINITY;
          const diffB = exB.diffFromDirect != null ? exB.diffFromDirect : Number.POSITIVE_INFINITY;
          if (diffA !== diffB) return diffA - diffB;
          if (exA.minDetourRatio !== exB.minDetourRatio) return exA.minDetourRatio - exB.minDetourRatio;
          if (exA.count !== exB.count) return exB.count - exA.count;
          return fareA - fareB;
        }
        if (hasCommittedLegs && targetNum !== null) {
          const contTgtDiff = (fareB === targetNum ? 1 : 0) - (fareA === targetNum ? 1 : 0);
          if (contTgtDiff !== 0) return contTgtDiff;
        }
        if (hasCommittedLegs && directGoalFare !== null) {
          const directDiff = (fareB === directGoalFare ? 1 : 0) - (fareA === directGoalFare ? 1 : 0);
          if (directDiff !== 0) return directDiff;
        }
        const advDiff = (advSet.has(fareB) ? 1 : 0) - (advSet.has(fareA) ? 1 : 0);
        if (advDiff !== 0) return advDiff;
        const cntDiff = getEffCount(b) - getEffCount(a);
        if (cntDiff !== 0) return cntDiff;
        return fareA - fareB;
      });
      const suggestItems = suggestPool.slice(0, 3);
      const hasGoalDirectSuggest = directGoalFare !== null && suggestItems.some((r) => r.ic_fare === directGoalFare);
      const hasExact2Suggest = suggestItems.some((r) => exact2Map.has(r.ic_fare));
      const suggestTitle = (hasGoalDirectSuggest || hasExact2Suggest) ? '目的駅へ回収しやすい運賃' : (corridorFareCounts ? '絞込候補で回収しやすい運賃' : '現在地から回収しやすい運賃');
      const suggestRowHtml = suggestItems.length > 0
        ? '<div class="journey-fare-suggest-row">' +
            '<span class="journey-fare-suggest-label">' + escapeHtml(suggestTitle) + ':</span>' +
            suggestItems.map((r) => {
              const cnt = getEffCount(r);
              const isGoalDirect = directGoalFare !== null && r.ic_fare === directGoalFare;
              const ex2 = !isGoalDirect ? (exact2Map.get(r.ic_fare) || null) : null;
              const isAdv = advSet.has(r.ic_fare);
              const isAct = r.ic_fare === curFare;
              const diffNote = ex2 && ex2.diffFromDirect != null
                ? ('・通し比' + (ex2.diffFromDirect > 0 ? '+' : '') + ex2.diffFromDirect + '円')
                : '';
              const suggestKind = isGoalDirect ? 'goal-direct' : (ex2 ? 'exact2' : 'normal');
              const chipTitle = isGoalDirect
                ? ('タップで目的駅「' + (goal ? goal.name : '目的駅') + '」への直行ゴール補完候補を表示 / 到達可能 ' + cnt + '駅')
                : (ex2
                  ? ('タップで2分割回収ルート（中継' + ex2.count + '駅' + diffNote + '）をビルダーに表示・1タップ補完 / 到達可能 ' + cnt + '駅')
                  : ((isAdv ? '路線アドバイザー推奨 / ' : '') + '到達可能 ' + cnt + '駅'));
              const prefix = isGoalDirect ? '🏁 ' : (ex2 ? '🎯 ' : (isAdv ? '💡 ' : ''));
              const badgeText = isGoalDirect ? 'ゴール' : (ex2 ? '2分割' : (cnt + '駅'));
              const extraCls = isGoalDirect ? ' is-goal-direct' : (ex2 ? ' is-exact2' : (isAdv ? ' is-adv' : ''));
              return '<button type="button" class="journey-fare-suggest-chip' + (isAct ? ' is-active' : '') + extraCls + '" data-journey-action="pick-suggest-fare" data-fare="' + r.ic_fare + '" data-suggest-kind="' + suggestKind + '" title="' + escapeHtml(chipTitle) + '">' +
                prefix + r.ic_fare + '円<span class="journey-fare-suggest-cnt">' + badgeText + '</span>' +
              '</button>';
            }).join('') +
          '</div>'
        : '';

      el.classList.remove('hidden');
      el.innerHTML =
        '<span class="journey-fare-bar-label">🎟 狙い目運賃</span>' +
        '<div class="journey-fare-bar-ctl">' +
          '<button type="button" class="result-fare-step-btn" data-journey-fare-step="-1"' + (prevDisabled ? ' disabled' : '') + ' title="一つ安いIC運賃へ">◀</button>' +
          '<select id="j-fare-select" class="journey-fare-select" aria-label="行程ビルダーの狙い目IC運賃を選択">' + optsHtml + '</select>' +
          '<button type="button" class="result-fare-step-btn" data-journey-fare-step="1"' + (nextDisabled ? ' disabled' : '') + ' title="一つ高いIC運賃へ">▶</button>' +
        '</div>' +
        suggestRowHtml;
    }

    async function applyJourneyInlineFare(nextFare, opts) {
      const o = opts || {};
      const fNum = Number(nextFare);
      if (!Number.isFinite(fNum) || fNum <= 0) return;
      AppState.selectedReachableFare = fNum;
      AppState.cockpitDraftFare = null;
      AppState.routeFareOverlayEnabled = true;
      AppState.routeFareOverlayFare = fNum;
      JourneyState.targetFare = fNum;
      JourneyState.targetFareOrigin = 'explicit';
      JourneyState.fareSourceNote = '行程ビルダーから狙い目 IC ' + fNum + '円 を選択中';
      JourneyState.fareSourceIsWarn = false;
      if (typeof renderReachableFareChips === 'function') renderReachableFareChips();
      renderJourneyFareBar();
      if (typeof renderRouteMap === 'function') renderRouteMap(false);
      const hasOrigin = Boolean(AppState.loadedReachableStationId || resolveCurrentOriginForJourney());
      if (hasOrigin && typeof runReachableSearch === 'function') {
        await runReachableSearch(fNum);
      } else {
        renderJourneyBuilderBar();
      }
      const isEditing = typeof JourneyState.editingLegIndex === 'number' && Boolean(JourneyState.legs[JourneyState.editingLegIndex]);
      const goal = getActiveGoalStationSafe();
      const curMs = JourneyState.miniSplit;
      const shouldAutoOpenForSuggest = Boolean(
        o.autoOpenMiniSplit && goal && !JourneyState.goalReached && !isEditing
      );
      const shouldRefreshOpenMini = Boolean(
        !o.skipMiniSplitRefresh && curMs && curMs.open && curMs.mode === 'remaining' && goal && !JourneyState.goalReached && !isEditing
      );
      if (shouldAutoOpenForSuggest || shouldRefreshOpenMini) {
        await openJourneyMiniSplit({
          mode: 'remaining',
          ignoreExcludes: Boolean(curMs && curMs.open && curMs.ignoreExcludes),
          preferredFareOverride: fNum
        });
      }
    }

    function syncJourneyMiniDockVisibility() {
      const dock = document.getElementById('journey-mini-dock');
      const bar = document.getElementById('journey-builder-bar');
      if (!dock) return;
      const isEditing = Array.isArray(JourneyState.legs) &&
        typeof JourneyState.editingLegIndex === 'number' &&
        Boolean(JourneyState.legs[JourneyState.editingLegIndex]);
      const barVisible = Boolean(bar && !bar.classList.contains('hidden'));
      const isReachable = typeof AppState !== 'undefined' && AppState.currentTab === 'reachable';
      const isExpanded = Boolean(!JourneyState.collapsed || isEditing);
      let scrolledPast = false;
      if (bar && typeof bar.getBoundingClientRect === 'function') {
        const rect = bar.getBoundingClientRect();
        scrolledPast = rect.height > 0 && rect.bottom < 28;
      }
      const shouldShow = Boolean(barVisible && isReachable && isExpanded && scrolledPast);
      dock.classList.toggle('hidden', !shouldShow);
      if (document && document.body && document.body.classList) {
        document.body.classList.toggle('has-journey-mini-dock', shouldShow);
      }
    }

    function renderJourneyMiniDock() {
      const dock = document.getElementById('journey-mini-dock');
      if (!dock) return;
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      const hasLegs = legs.length > 0;
      const isEditing = hasLegs &&
        typeof JourneyState.editingLegIndex === 'number' &&
        Boolean(JourneyState.legs[JourneyState.editingLegIndex]);
      const goal = getActiveGoalStationSafe();
      const origin = hasLegs
        ? { id: legs[0].from_station_id, name: legs[0].from_station_name }
        : resolveCurrentOriginForJourney();
      const stats = hasLegs ? summarizeLegsStats(legs) : { totalFare: 0, stopCount: 0 };

      let summaryTxt = '🧭 手繰り行程ビルダー';
      if (isEditing) {
        summaryTxt = '✎ 第' + (JourneyState.editingLegIndex + 1) + '区間を編集中（下の駅から選択）';
      } else if (hasLegs) {
        const curName = legs[legs.length - 1].to_station_name;
        summaryTxt = '🧭 ' + curName + '（' + legs.length + '区間・' + stats.totalFare + '円）' +
          (goal ? (JourneyState.goalReached ? ' 🏁到達' : ' → 🏁' + goal.name) : '');
      } else if (origin && goal) {
        summaryTxt = '🧭 ' + origin.name + ' → 🏁' + goal.name;
      } else if (origin) {
        summaryTxt = '🧭 発駅: ' + origin.name;
      }

      const fares = typeof getJourneySelectableFares === 'function' ? getJourneySelectableFares() : [];
      const rawCur = Number(AppState.selectedReachableFare || AppState.lastReachableFare || JourneyState.targetFare || 0);
      const curFare = Number.isFinite(rawCur) && rawCur > 0 ? rawCur : null;
      const curIdx = curFare != null ? fares.findIndex((r) => r.ic_fare === curFare) : -1;
      const prevDisabled = curIdx <= 0;
      const nextDisabled = curFare == null ? fares.length === 0 : (curIdx < 0 || curIdx >= fares.length - 1);

      const fareMiniHtml = curFare != null
        ? '<span class="journey-mini-dock-fare">' +
            '<button type="button" class="result-fare-step-btn" data-journey-fare-step="-1"' + (prevDisabled ? ' disabled' : '') + ' aria-label="一つ安いIC運賃へ">◀</button>' +
            '<span class="journey-mini-dock-fare-val">' + curFare + '円</span>' +
            '<button type="button" class="result-fare-step-btn" data-journey-fare-step="1"' + (nextDisabled ? ' disabled' : '') + ' aria-label="一つ高いIC運賃へ">▶</button>' +
          '</span>'
        : '';

      dock.classList.toggle('is-editing', isEditing);
      dock.innerHTML =
        '<button type="button" class="journey-mini-dock-summary" data-journey-action="scroll-to-builder" title="手繰りビルダーへ戻る">' +
          '<span class="journey-mini-dock-text">' + escapeHtml(summaryTxt) + '</span>' +
        '</button>' +
        '<div class="journey-mini-dock-actions">' +
          fareMiniHtml +
          '<button type="button" class="journey-mini-dock-btn is-primary" data-journey-action="scroll-to-builder" title="ビルダー位置へスクロール">▲ 戻る</button>' +
          (!isEditing ? '<button type="button" class="journey-mini-dock-btn" data-journey-action="toggle-collapse" title="手繰りビルダーを畳む">畳む ▴</button>' : '') +
        '</div>';
      syncJourneyMiniDockVisibility();
    }

    function buildJourneyMiniSplitSig(cand) {
      const cLegs = Array.isArray(cand && cand.legs) ? cand.legs : [];
      return cLegs.map((l) => String(l.from_station_id || '') + ':' + String(l.to_station_id || '') + ':' + String(l.fare || '')).join('|');
    }

    function buildJourneyExcludeStationIds(legs, mode, legIndex, fromId, toId) {
      const raw = [];
      for (let i = 0; i < legs.length; i++) {
        if (mode === 'leg' && i === legIndex) continue;
        const lg = legs[i];
        if (!lg) continue;
        if (lg.from_station_id) raw.push(String(lg.from_station_id));
        if (lg.to_station_id) raw.push(String(lg.to_station_id));
      }
      const rev = [];
      const seen = new Set();
      for (let i = raw.length - 1; i >= 0 && rev.length < 30; i--) {
        const sid = raw[i];
        if (!sid || sid === fromId || sid === toId || seen.has(sid)) continue;
        seen.add(sid);
        rev.push(sid);
      }
      return rev.reverse();
    }

    function getJourneyTargetBadgeLabel(source, forDirect) {
      if (source === 'committed_dominant') return forDirect ? '✓ 進行中運賃一致' : '進行中運賃';
      if (source === 'explicit') return forDirect ? '✓ 指定中運賃一致' : '指定中運賃';
      return forDirect ? '✓ 直前区間と同額' : '直前区間と同額';
    }

    function renderJourneyMiniSplitCardHtml(cand, opts) {
      const o = opts || {};
      const cLegs = Array.isArray(cand && cand.legs) ? cand.legs : [];
      const firstCandFare = cLegs.length >= 2 ? Number(cLegs[0].fare || 0) : 0;
      const allSuicaOk = cLegs.length >= 2 && cLegs.every((lg) => !lg || !lg.suica || lg.suica.ok !== false);
      const isAllSameFare = allSuicaOk && firstCandFare > 0 && cLegs.every((lg) => Number(lg.fare || 0) === firstCandFare);
      const isPreferredMatch = Boolean(o.targetFare && o.targetFareSource && allSuicaOk && (
        typeof o.isPreferred === 'boolean'
          ? o.isPreferred
          : (isAllSameFare && firstCandFare === Number(o.targetFare))
      ));
      const pathParts = [];
      cLegs.forEach((lg, li) => {
        if (li === 0) pathParts.push(escapeHtml(lg.from_station_name));
        const fareNum = Number(lg.fare || 0);
        const legSuicaOk = !lg || !lg.suica || lg.suica.ok !== false;
        const isHit = isAllSameFare || (Boolean(o.targetFare) && legSuicaOk && fareNum === Number(o.targetFare));
        pathParts.push(
          ' →(' + (isHit ? '<span class="journey-mini-split-fare-hit">' + fareNum + '円</span>' : (fareNum + '円')) + ')→ ' +
          escapeHtml(lg.to_station_name)
        );
      });
      const total = Number((cand && cand.total_split_fare) || cLegs.reduce((acc, lg) => acc + Number(lg.fare || 0), 0));
      const diff = o.directFare ? (total - Number(o.directFare)) : null;
      const diffTxt = diff == null ? '' : (diff < 0 ? ('通しより ' + Math.abs(diff) + '円お得') : (diff === 0 ? '通し同額' : ('通し+' + diff + '円')));
      const hitTxt = isAllSameFare
        ? ('・' + firstCandFare + '円×' + cLegs.length + '回')
        : (Number(cand && cand.target_hits || 0) > 0 && o.targetFare ? ('・' + o.targetFare + '円×' + cand.target_hits + '回') : '');
      const exactBadgeHtml = isAllSameFare
        ? '<span class="journey-mini-split-exact">✓ 同一運賃回収</span> '
        : '';
      const prefBadgeHtml = isPreferredMatch
        ? '<span class="journey-mini-split-badge-pref">' + escapeHtml(getJourneyTargetBadgeLabel(o.targetFareSource, false)) + '</span> '
        : '';
      const applyLabel = o.isLegMode
        ? ('✂️ この分割で第' + (o.legIndex + 1) + '区間を置換')
        : '＋ この続きを行程に合体';
      const attrName = o.isExactCard ? 'data-journey-mini-apply-exact' : 'data-journey-mini-apply';
      return '<div class="journey-mini-split-card' + (isAllSameFare ? ' is-exact' : '') + '">' +
        '<div class="journey-mini-split-path">' + pathParts.join('') + '</div>' +
        '<div class="journey-mini-split-meta">' +
          '<span>' + prefBadgeHtml + exactBadgeHtml + '計 <strong>' + total + '円</strong>' + (diffTxt ? '（' + escapeHtml(diffTxt) + '）' : '') + escapeHtml(hitTxt) + '</span>' +
          '<button type="button" class="journey-btn primary" ' + attrName + '="' + o.idx + '">' + escapeHtml(applyLabel) + '</button>' +
        '</div>' +
      '</div>';
    }

    function renderJourneyMiniSplitPanelHtml() {
      const ms = JourneyState.miniSplit;
      if (!ms || !ms.open) return '';
      const isLegMode = ms.mode === 'leg';
      const titleTxt = isLegMode
        ? ('✂️ 第' + (ms.legIndex + 1) + '区間の分割提案（' + ms.fromName + ' → ' + ms.toName + '）')
        : ('✂️ 残り区間の分割提案（' + ms.fromName + ' → ' + ms.toName + '）');

      const directPrefBadgeHtml = (ms.directMatchesTarget && ms.targetFare && ms.targetFareSource)
        ? ' <span class="journey-mini-split-badge-pref">' + escapeHtml(getJourneyTargetBadgeLabel(ms.targetFareSource, true)) + '</span>'
        : '';
      const directRowHtml = !isLegMode
        ? '<div class="journey-mini-split-direct">' +
            '<span>🏁 分割せず目的駅へ直行' + (ms.directFare ? '（通し ' + ms.directFare + '円）' : '') + directPrefBadgeHtml + '</span>' +
            '<button type="button" class="journey-btn" data-journey-action="direct-finish-goal">直行でゴール確定</button>' +
          '</div>'
        : '';

      const exactList = Array.isArray(ms.exactOptions) ? ms.exactOptions : [];
      const normalList = Array.isArray(ms.candidates) ? ms.candidates : [];
      let bodyHtml = '';
      if (ms.loading) {
        bodyHtml = '<div style="font-size:0.75rem;color:#475569;padding:4px 0;">分割案を探索しています...</div>';
      } else if (ms.error) {
        bodyHtml = '<div class="journey-status is-err" style="margin:0;">' + escapeHtml(ms.error) + '</div>';
      } else if (exactList.length === 0 && normalList.length === 0) {
        if (ms.excludeCount > 0) {
          bodyHtml = '<div class="journey-mini-split-empty">' +
            '<div>既通駅での再下車除外（' + ms.excludeCount + '駅）が適用されているため、この条件（+250円以内）では分割案が見つかりませんでした。</div>' +
            '<div style="margin-top:6px;"><button type="button" class="journey-btn" data-journey-action="mini-split-retry-with-revisit">既通駅での再下車を含めて再探索</button></div>' +
          '</div>';
        } else {
          bodyHtml = '<div style="font-size:0.75rem;color:#475569;padding:4px 0;">この条件（+250円以内）でおすすめ分割案が見つかりませんでした。下の「分割タブで詳しく探索」から許容額を広げて探せます。</div>';
        }
      } else {
        const parts = [];
        if (ms.ignoreExcludes) {
          parts.push(
            '<div class="journey-mini-split-revisit-note">' +
              '<span>既通駅での再下車を含めて表示しています。</span>' +
              '<button type="button" class="journey-btn" data-journey-action="mini-split-restore-excludes">再下車除外に戻す</button>' +
            '</div>'
          );
        } else if (ms.excludeCount > 0 && exactList.length === 0) {
          parts.push(
            '<div class="journey-mini-split-revisit-note">' +
              '<span>既通' + ms.excludeCount + '駅の除外により同一運賃回収案が見つかりませんでした。</span>' +
              '<button type="button" class="journey-btn" data-journey-action="mini-split-retry-with-revisit">再下車を含めて探す</button>' +
            '</div>'
          );
        }
        if (exactList.length > 0) {
          const exactCards = exactList.map((opt, idx) => renderJourneyMiniSplitCardHtml(opt.candidate, {
            idx,
            isExactCard: true,
            isPreferred: Boolean(opt.is_preferred),
            isLegMode,
            legIndex: ms.legIndex,
            directFare: ms.directFare,
            targetFare: ms.targetFare,
            targetFareSource: ms.targetFareSource
          })).join('');
          parts.push('<div class="journey-mini-split-section-label">全区間同一運賃で回収できる案（' + exactList.length + '件）</div>');
          parts.push('<div class="journey-mini-split-list">' + exactCards + '</div>');
        }
        if (normalList.length > 0) {
          const normalCards = normalList.map((cand, idx) => renderJourneyMiniSplitCardHtml(cand, {
            idx,
            isExactCard: false,
            isLegMode,
            legIndex: ms.legIndex,
            directFare: ms.directFare,
            targetFare: ms.targetFare,
            targetFareSource: ms.targetFareSource
          })).join('');
          if (exactList.length > 0) {
            parts.push('<div class="journey-mini-split-section-label" style="margin-top:8px;">その他のバランス・節約案</div>');
          }
          parts.push('<div class="journey-mini-split-list">' + normalCards + '</div>');
        }
        bodyHtml = parts.join('');
      }

      const targetBaseTxt = (ms.targetFare && ms.targetFareSource)
        ? (getJourneyTargetBadgeLabel(ms.targetFareSource, false) + ': IC ' + ms.targetFare + '円優先')
        : '全運賃フラット探索（同一運賃回収優先）';
      const excludeNoteTxt = ms.ignoreExcludes
        ? '・既通駅の再下車許可中'
        : (ms.excludeCount > 0 ? ('・既通' + ms.excludeCount + '駅を除外中') : '');
      const exactSummaryTxt = exactList.length > 0 ? (' / 同一運賃案' + exactList.length + '件') : '';
      const targetNote = targetBaseTxt + excludeNoteTxt + exactSummaryTxt;
      return '<div class="journey-mini-split-panel" role="region" aria-label="ミニ分割提案">' +
        '<div class="journey-mini-split-head">' +
          '<span>' + escapeHtml(titleTxt) + '</span>' +
          '<button type="button" class="journey-btn" data-journey-action="close-mini-split">閉じる</button>' +
        '</div>' +
        directRowHtml +
        bodyHtml +
        '<div class="journey-mini-split-foot">' +
          '<span>' + escapeHtml(targetNote) + '</span>' +
          '<button type="button" class="journey-btn" data-journey-action="mini-split-open-tab">この区間を分割タブで詳しく探索 →</button>' +
        '</div>' +
      '</div>';
    }

    async function openJourneyMiniSplit(opts) {
      const o = opts || {};
      const mode = o.mode === 'leg' ? 'leg' : 'remaining';
      const ignoreExcludes = Boolean(o.ignoreExcludes);
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      let fromId = '';
      let fromName = '';
      let toId = '';
      let toName = '';
      let directFare = null;
      let legIndex = -1;

      if (mode === 'leg') {
        const idx = Number(o.legIndex);
        if (!Number.isInteger(idx) || idx < 0 || idx >= legs.length) return false;
        const targetLeg = legs[idx];
        legIndex = idx;
        fromId = String(targetLeg.from_station_id || '');
        fromName = String(targetLeg.from_station_name || '');
        toId = String(targetLeg.to_station_id || '');
        toName = String(targetLeg.to_station_name || '');
        directFare = parseNullablePositiveFare(targetLeg.fare);
      } else {
        const goal = getActiveGoalStationSafe();
        if (!goal) return false;
        const tail = legs.length > 0 ? legs[legs.length - 1] : null;
        const origin = tail
          ? { id: String(tail.to_station_id || ''), name: String(tail.to_station_name || '') }
          : resolveCurrentOriginForJourney();
        if (!origin || !origin.id || origin.id === goal.id) return false;
        fromId = origin.id;
        fromName = origin.name;
        toId = goal.id;
        toName = goal.name;
        const ghostCorridor = getActiveCorridorContextForFrom(fromId);
        if (ghostCorridor && ghostCorridor.ok && Number(ghostCorridor.direct_fare) > 0) {
          directFare = Number(ghostCorridor.direct_fare);
        }
      }

      if (!fromId || !toId || fromId === toId) return false;

      // 閲覧中運賃への暗黙フォールバックを撤廃。明示上書き > 確定最頻 > 1区間確定済み > 明示指定の順で決定
      const overrideFare = parseNullablePositiveFare(o.preferredFareOverride);
      const refLegs = mode === 'leg' ? legs.filter((_, i) => i !== legIndex) : legs;
      const refStats = refLegs.length > 0 ? summarizeLegsStats(refLegs) : null;
      const singleCommittedFare = refLegs.length === 1
        ? parseNullablePositiveFare(refLegs[0] && refLegs[0].fare)
        : null;
      let targetFare = null;
      let targetFareSource = null;
      if (overrideFare) {
        targetFare = Number(overrideFare);
        targetFareSource = 'explicit';
      } else if (refStats && refStats.dominantCount >= 2 && refStats.dominantFare) {
        targetFare = Number(refStats.dominantFare);
        targetFareSource = 'committed_dominant';
      } else if (singleCommittedFare) {
        targetFare = Number(singleCommittedFare);
        targetFareSource = 'committed_single';
      } else if (JourneyState.targetFareOrigin === 'explicit' && Number(JourneyState.targetFare) > 0) {
        targetFare = Number(JourneyState.targetFare);
        targetFareSource = 'explicit';
      }

      const excludeIds = ignoreExcludes
        ? []
        : buildJourneyExcludeStationIds(legs, mode, legIndex, fromId, toId);

      const seq = (JourneyState.miniSplitSeq || 0) + 1;
      JourneyState.miniSplitSeq = seq;
      JourneyState.miniSplit = {
        open: true,
        mode,
        legIndex,
        fromId,
        fromName,
        toId,
        toName,
        loading: true,
        error: '',
        directFare,
        directMatchesTarget: false,
        targetFare: targetFare ? Number(targetFare) : null,
        targetFareSource,
        excludeCount: excludeIds.length,
        ignoreExcludes,
        exactOptions: [],
        candidates: []
      };
      renderJourneyBuilderBar();

      try {
        const qs = new URLSearchParams({
          from: fromId,
          to: toId,
          maxStops: '2',
          maxExtra: '250',
          includeExactOptions: '1'
        });
        if (targetFare && Number(targetFare) > 0) {
          qs.set('targetFares', String(Math.round(Number(targetFare))));
        }
        if (excludeIds.length > 0) {
          qs.set('excludeStationIds', excludeIds.join(','));
        }
        if (AppState.reachableSuicaOnly) {
          qs.set('suicaOnly', '1');
        }
        const url = '/api/split?' + qs.toString();
        const data = typeof apiGet === 'function'
          ? await apiGet(url)
          : await fetch(url).then((r) => {
              if (!r.ok) throw new Error('HTTP ' + r.status);
              return r.json();
            });
        if (JourneyState.miniSplitSeq !== seq || !JourneyState.miniSplit || !JourneyState.miniSplit.open) {
          return false;
        }
        const rawExact = Array.isArray(data && data.exactOptions) ? data.exactOptions : [];
        const pickedExact = [];
        const seenSig = new Set();
        for (let i = 0; i < rawExact.length && pickedExact.length < 3; i++) {
          const opt = rawExact[i];
          if (!opt || !opt.candidate || !Array.isArray(opt.candidate.legs) || opt.candidate.legs.length < 2) continue;
          const sig = buildJourneyMiniSplitSig(opt.candidate);
          if (seenSig.has(sig)) continue;
          seenSig.add(sig);
          pickedExact.push(opt);
        }
        const normalCap = pickedExact.length > 0 ? 2 : 3;
        const rawCands = Array.isArray(data && data.candidates) ? data.candidates : [];
        const picked = [];
        for (let i = 0; i < rawCands.length && picked.length < normalCap; i++) {
          const cand = rawCands[i];
          if (!cand || !Array.isArray(cand.legs) || cand.legs.length < 2) continue;
          const sig = buildJourneyMiniSplitSig(cand);
          if (seenSig.has(sig)) continue;
          seenSig.add(sig);
          picked.push(cand);
        }
        JourneyState.miniSplit.loading = false;
        JourneyState.miniSplit.directFare = parseNullablePositiveFare(data && data.directFare) || JourneyState.miniSplit.directFare;
        JourneyState.miniSplit.directMatchesTarget = Boolean(data && data.directMatchesTarget);
        JourneyState.miniSplit.excludeCount = Array.isArray(data && data.excludeStationIds)
          ? data.excludeStationIds.length
          : 0;
        JourneyState.miniSplit.exactOptions = pickedExact;
        JourneyState.miniSplit.candidates = picked;
        renderJourneyBuilderBar();
        return true;
      } catch (err) {
        if (JourneyState.miniSplitSeq !== seq || !JourneyState.miniSplit) return false;
        JourneyState.miniSplit.loading = false;
        JourneyState.miniSplit.error = '分割提案の取得に失敗しました: ' + ((err && err.message) || '通信エラー');
        renderJourneyBuilderBar();
        return false;
      }
    }

    async function applyJourneyMiniSplitCandidate(candIdx) {
      const ms = JourneyState.miniSplit;
      if (!ms || !ms.open || !Array.isArray(ms.candidates)) return false;
      return applyJourneyMiniSplitCandObj(ms.candidates[Number(candIdx)]);
    }

    async function applyJourneyMiniSplitExactOption(exactIdx) {
      const ms = JourneyState.miniSplit;
      if (!ms || !ms.open || !Array.isArray(ms.exactOptions)) return false;
      const opt = ms.exactOptions[Number(exactIdx)];
      return applyJourneyMiniSplitCandObj(opt && opt.candidate);
    }

    async function applyJourneyMiniSplitCandObj(cand) {
      const ms = JourneyState.miniSplit;
      if (!ms || !ms.open) return false;
      if (!cand || !Array.isArray(cand.legs) || cand.legs.length === 0) return false;
      const cleanLegs = cand.legs.map(sanitizePlanLeg).filter(Boolean);
      if (cleanLegs.length === 0) return false;

      if (ms.mode === 'leg') {
        const idx = Number(ms.legIndex);
        if (!Number.isInteger(idx) || idx < 0 || idx >= JourneyState.legs.length) return false;
        const curLeg = JourneyState.legs[idx];
        if (String(curLeg.from_station_id) !== String(ms.fromId) || String(curLeg.to_station_id) !== String(ms.toId)) {
          JourneyState.miniSplit = null;
          renderJourneyBuilderBar();
          return false;
        }
        JourneyState.legs.splice(idx, 1, ...cleanLegs);
        JourneyState.editingLegIndex = null;
        JourneyState.miniSplit = null;
        JourneyState.directFare = null;
        JourneyState.directFarePairKey = '';
        JourneyState.statusMsg = '第' + (idx + 1) + '区間を' + cleanLegs.length + '区間に分割しました。';
        JourneyState.statusIsErr = false;
        saveJourneyDraft();
        renderJourneyBuilderBar({ flash: true });
        refreshJourneyDirectFare();
        return true;
      }

      // mode === 'remaining'
      if (JourneyState.legs.length > 0) {
        const tail = JourneyState.legs[JourneyState.legs.length - 1];
        if (String(tail.to_station_id) !== String(ms.fromId)) {
          JourneyState.miniSplit = null;
          renderJourneyBuilderBar();
          return false;
        }
      }
      JourneyState.legs = JourneyState.legs.concat(cleanLegs);
      const lastNew = JourneyState.legs[JourneyState.legs.length - 1];
      const goal = getActiveGoalStationSafe();
      JourneyState.targetFare = lastNew.fare;
      JourneyState.targetFareOrigin = 'auto';
      JourneyState.editingLegIndex = null;
      JourneyState.miniSplit = null;
      JourneyState.directFare = null;
      JourneyState.directFarePairKey = '';
      JourneyState.goalReached = Boolean(goal && String(lastNew.to_station_id) === String(goal.id));
      JourneyState.statusMsg = JourneyState.goalReached
        ? ('残り' + cleanLegs.length + '区間を合体して目的駅（' + goal.name + '）まで完成しました。')
        : ('残り' + cleanLegs.length + '区間を行程に合体しました。');
      JourneyState.statusIsErr = false;
      saveJourneyDraft();
      renderJourneyBuilderBar({ flash: true });
      refreshJourneyDirectFare();
      if (!JourneyState.goalReached && lastNew && lastNew.to_station_name) {
        await syncReachableOriginForJourney(
          { id: lastNew.to_station_id, name: lastNew.to_station_name },
          lastNew.fare,
          '合体した区間'
        );
      } else if (AppState.currentTab === 'reachable' && typeof renderRouteMap === 'function') {
        renderRouteMap(false);
      }
      return true;
    }

    async function finishJourneyDirectToGoal() {
      const goal = getActiveGoalStationSafe();
      if (!goal) return false;
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      const tail = legs.length > 0 ? legs[legs.length - 1] : null;
      const origin = tail
        ? { id: String(tail.to_station_id || ''), name: String(tail.to_station_name || '') }
        : resolveCurrentOriginForJourney();
      if (!origin || !origin.id || origin.id === goal.id) return false;
      const ms = JourneyState.miniSplit;
      const msFare = (ms && ms.mode === 'remaining' && String(ms.fromId) === String(origin.id) && String(ms.toId) === String(goal.id) && Number(ms.directFare) > 0)
        ? Number(ms.directFare)
        : null;
      const ghostCorridor = getActiveCorridorContextForFrom(origin.id);
      const corridorFare = ghostCorridor && ghostCorridor.ok && Number(ghostCorridor.direct_fare) > 0
        ? Number(ghostCorridor.direct_fare)
        : null;
      const fare = msFare || corridorFare || await fetchDirectFareBetween(origin.id, goal.id);
      if (!(Number(fare) > 0)) {
        JourneyState.statusMsg = '目的駅までの直行運賃を取得できませんでした。';
        JourneyState.statusIsErr = true;
        renderJourneyBuilderBar();
        return false;
      }
      JourneyState.miniSplit = null;
      return appendJourneyHop(goal.id, goal.name, { fare: Math.round(Number(fare)) });
    }

    async function openJourneyMiniSplitInTab() {
      const ms = JourneyState.miniSplit;
      if (!ms || !ms.fromName || !ms.toName) return;
      const fromName = ms.fromName;
      const toName = ms.toName;
      const fallbackExactFare = (Array.isArray(ms.exactOptions) && ms.exactOptions[0] && Number(ms.exactOptions[0].fare) > 0)
        ? Number(ms.exactOptions[0].fare)
        : null;
      const targetFare = ms.targetFare || fallbackExactFare || null;
      JourneyState.miniSplit = null;
      JourneyState.collapsed = true;
      JourneyState.goalEditorOpen = false;
      closeGoalPickersIfOpen();
      AppState.splitCarriedFromJourney = {
        fromName,
        destName: toName,
        viaNames: [],
        targetFare: targetFare ? Number(targetFare) : null
      };
      if (typeof switchTab === 'function') switchTab('split', { skipAutoSync: true });
      const sFromEl = document.getElementById('s-from');
      const sToEl = document.getElementById('s-to');
      const bindOrUnboundByUniqueName = (el, rawName) => {
        if (!el) return;
        if (typeof StationBinding !== 'undefined') {
          const resolved = typeof StationBinding.resolveSyncUnique === 'function'
            ? StationBinding.resolveSyncUnique(rawName)
            : null;
          if (resolved && resolved.id) StationBinding.bind(el, resolved);
          else StationBinding.setUnbound(el, rawName);
        } else {
          el.value = rawName;
        }
      };
      bindOrUnboundByUniqueName(sFromEl, fromName);
      bindOrUnboundByUniqueName(sToEl, toName);
      AppState.splitMustStops = [];
      if (typeof renderSplitMustStopChips === 'function') renderSplitMustStopChips();
      if (typeof clearSplitTargetSelection === 'function') clearSplitTargetSelection({ silent: true });
      if (typeof syncSplitFares === 'function') {
        await syncSplitFares(true, { initialTargetFare: targetFare, replaceTargetFare: Boolean(targetFare) });
      }
      if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      renderJourneyBuilderBar();
      if (typeof runSplitSearch === 'function') await runSplitSearch();
    }

    function renderJourneyBuilderBar(opts) {
      const bar = document.getElementById('journey-builder-bar');
      if (!bar) return;
      const headerEl = document.getElementById('journey-builder-header');
      const bodyEl = document.getElementById('journey-builder-body');
      const legsRegion = document.getElementById('journey-legs-region');
      const footerRegion = document.getElementById('journey-footer-region');
      const legs = JourneyState.legs;
      const hasLegs = Array.isArray(legs) && legs.length > 0;
      const isReachableTab = AppState.currentTab === 'reachable';

      if (!hasLegs && !isReachableTab) {
        bar.classList.add('hidden');
        bar.classList.remove('is-editing', 'is-flash', 'is-slim', 'is-goal-reached', 'is-collapsed');
        if (legsRegion) legsRegion.innerHTML = '';
        if (footerRegion) footerRegion.innerHTML = '';
        syncJourneyMiniDockVisibility();
        return;
      }

      const isEditing = hasLegs
        && typeof JourneyState.editingLegIndex === 'number'
        && JourneyState.editingLegIndex >= 0
        && JourneyState.editingLegIndex < legs.length;
      if (!isEditing) JourneyState.editingLegIndex = null;

      const isCollapsed = Boolean(JourneyState.collapsed && !isEditing);
      const goal = getActiveGoalStationSafe();
      const origin = hasLegs
        ? { id: legs[0].from_station_id, name: legs[0].from_station_name }
        : resolveCurrentOriginForJourney();
      const stats = hasLegs ? summarizeLegsStats(legs) : { totalFare: 0, stopCount: 0, dominantFare: null, dominantCount: 0 };
      const isLoop = hasLegs ? (legs[0].from_station_id === legs[legs.length - 1].to_station_id) : false;
      const directInfo = hasLegs ? formatDirectDiffLabel(stats.totalFare, JourneyState.directFare, isLoop) : { text: '', cls: '' };
      const directDiffHtml = directInfo.text
        ? '<span class="journey-direct-diff ' + directInfo.cls + '">' + escapeHtml(directInfo.text) + '</span>'
        : (legs.length >= 2 ? '<span class="journey-direct-diff">通し運賃を比較中...</span>' : '');

      bar.classList.remove('hidden');
      bar.classList.toggle('is-slim', !hasLegs);
      bar.classList.toggle('is-collapsed', isCollapsed);
      bar.classList.toggle('is-editing', isEditing);
      bar.classList.toggle('is-goal-reached', Boolean(hasLegs && JourneyState.goalReached && !isEditing));
      if (opts && opts.flash) {
        bar.classList.remove('is-flash');
        void bar.offsetWidth;
        bar.classList.add('is-flash');
      }

      if (headerEl) {
        headerEl.innerHTML = renderJourneyBuilderHeaderHtml({
          isCollapsed,
          isEditing,
          hasLegs,
          goal,
          origin,
          legs,
          stats,
          isGoalReached: Boolean(JourneyState.goalReached),
          directDiffHtml
        });
      }

      if (bodyEl) {
        bodyEl.classList.toggle('hidden', isCollapsed);
      }

      syncGoalBarDom();

      if (isCollapsed) {
        syncJourneyMiniDockVisibility();
        return;
      }

      renderJourneyFareBar();

      const hlFare = hasLegs
        ? (stats.dominantCount >= 2 ? stats.dominantFare : JourneyState.targetFare)
        : JourneyState.targetFare;

      const stageHtml = renderJourneyRouteStageHtml({
        legs,
        hasLegs,
        goal,
        origin,
        isGoalReached: Boolean(JourneyState.goalReached && !isEditing),
        hlFare,
        editingLegIndex: JourneyState.editingLegIndex
      });

      const miniSplitHtml = renderJourneyMiniSplitPanelHtml();
      let footerHtml = '';
      if (!hasLegs) {
        const promptHtml = (!origin && goal)
          ? '<div class="journey-origin-prompt">' +
              '<span>発駅が未指定です。上の入力・50音・路線図から選ぶと「' + escapeHtml(goal.name) + '」方向への候補に絞り込まれます。</span>' +
              '<button type="button" class="journey-btn" data-journey-action="focus-origin">発駅を指定する</button>' +
            '</div>'
          : '';
        const statusHtml = JourneyState.statusMsg
          ? '<div class="journey-status' + (JourneyState.statusIsErr ? ' is-err' : '') + '" style="margin-top:6px;margin-bottom:0;">' + escapeHtml(JourneyState.statusMsg) + '</div>'
          : '';
        footerHtml = miniSplitHtml + promptHtml + statusHtml;
      } else {
        const firstLeg = legs[0];
        const lastLeg = legs[legs.length - 1];
        const sameBadge = stats.dominantCount >= 2 && stats.dominantFare
          ? '<span class="badge badge-combo">🔥 同一運賃 ' + stats.dominantFare + '円×' + stats.dominantCount + '回</span>'
          : '';

        let goalReachedHtml = '';
        if (JourneyState.goalReached && goal && !isEditing) {
          goalReachedHtml =
            '<div class="journey-goal-reached-banner">' +
              '<span>🏁 目的駅「' + escapeHtml(goal.name) + '」に到達しました！保存や分割比較ができます。</span>' +
              '<button type="button" class="journey-btn" data-journey-action="continue-past-goal">さらに先へ続ける</button>' +
            '</div>';
        }

        let editBannerHtml = '';
        if (isEditing) {
          const editLeg = legs[JourneyState.editingLegIndex];
          const hasFollowing = JourneyState.editingLegIndex < legs.length - 1;
          editBannerHtml =
            '<div class="journey-edit-banner">' +
              '<div class="journey-edit-banner-top">' +
                '<span>✎ 第' + (JourneyState.editingLegIndex + 1) + '区間（' + escapeHtml(editLeg.from_station_name) + ' → ？）を選び直し中</span>' +
                '<span class="journey-edit-banner-actions">' +
                  '<button type="button" class="journey-btn is-split-leg" data-journey-action="mini-split-leg" data-leg-index="' + JourneyState.editingLegIndex + '" title="この1区間だけを分割探索して差し替える">✂️ この区間を分割提案</button>' +
                  '<button type="button" class="journey-btn" data-journey-action="cancel-edit">編集終了</button>' +
                '</span>' +
              '</div>' +
              '<div>下の到達駅一覧（料金プルダウン変更可）から新しい下車駅の <strong>「✎ この駅に変更」</strong> を押してください。</div>' +
              (hasFollowing
                ? '<div class="journey-edit-mode-row" style="margin-top:6px;">' +
                    '<button type="button" class="journey-edit-mode-btn' + (JourneyState.editReplaceMode === 'splice' ? ' active' : '') + '" data-journey-edit-mode="splice">この区間だけ変更（後ろは自動再計算）</button>' +
                    '<button type="button" class="journey-edit-mode-btn' + (JourneyState.editReplaceMode === 'truncate' ? ' active' : '') + '" data-journey-edit-mode="truncate">この区間から後ろを作り直す</button>' +
                  '</div>'
                : '') +
            '</div>';
        }

        const statusHtml = JourneyState.statusMsg
          ? '<div class="journey-status' + (JourneyState.statusIsErr ? ' is-err' : '') + '">' + escapeHtml(JourneyState.statusMsg) + '</div>'
          : '';

        const splitDestId = goal ? goal.id : lastLeg.to_station_id;
        const carryViaStations = getJourneyCarryableViaStations(firstLeg.from_station_id, splitDestId);
        const compareWithViaBtnHtml = carryViaStations.length > 0
          ? '<button type="button" class="journey-btn" data-journey-action="compare-split-no-via" title="途中駅を指定せず発着のみで分割比較">✂️ 発着のみで比較</button>'
          : '';
        const addGoalFooterBtnHtml = !goal
          ? '<button type="button" class="journey-btn" data-journey-action="open-goal-editor" title="目的駅を設定して方向で絞り込む">🏁 目的駅で絞込</button>'
          : '';

        footerHtml =
          '<div class="journey-summary">' +
            '<span>合計: <strong>' + stats.totalFare + '円</strong></span>' +
            directDiffHtml +
            sameBadge +
            '<span style="font-size:0.7rem;color:var(--muted);">※各運賃(✎)タップで途中区間の変更可</span>' +
          '</div>' +
          goalReachedHtml +
          editBannerHtml +
          statusHtml +
          miniSplitHtml +
          '<div class="journey-actions">' +
            '<button type="button" class="journey-btn primary" data-journey-action="save">★ マイプランに保存</button>' +
            '<button type="button" class="journey-btn repeat" data-journey-action="record-repeat-oneway" title="この行程の片道分を今月の乗車回数に記録">🚃 片道記録</button>' +
            '<button type="button" class="journey-btn repeat is-roundtrip" data-journey-action="record-repeat-roundtrip" title="この行程の往復分を今月の乗車回数に記録">🔁 往復記録</button>' +
            '<button type="button" class="journey-btn" data-journey-action="compare-split">' + (carryViaStations.length > 0 ? ('✂️ 組みかけ条件で分割比較（途中' + carryViaStations.length + '駅）') : '✂️ この発着で分割比較') + '</button>' +
            addGoalFooterBtnHtml +
            compareWithViaBtnHtml +
            '<button type="button" class="journey-btn" data-journey-action="undo">↩ 1区間戻す</button>' +
            '<button type="button" class="journey-btn danger" data-journey-action="clear">行程をクリア</button>' +
          '</div>';
      }

      if (legsRegion) {
        legsRegion.innerHTML = footerRegion ? stageHtml : (stageHtml + footerHtml);
      }
      if (footerRegion) {
        footerRegion.innerHTML = footerHtml;
      }
      if (hasLegs && legsRegion && typeof legsRegion.querySelector === 'function') {
        const stageEl = legsRegion.querySelector('.journey-route-stage.has-legs');
        if (stageEl && stageEl.scrollWidth > stageEl.clientWidth) {
          stageEl.scrollLeft = stageEl.scrollWidth;
        }
      }
      renderJourneyMiniDock();
          if (typeof syncJourneyResetInlineBarDom === 'function') syncJourneyResetInlineBarDom();
}

    async function resolveFareForJourneyHop(fromId, toId, explicitFare) {
      const numExplicit = parseNullablePositiveFare(explicitFare);
      if (numExplicit !== null) return numExplicit;
      if (AppState.routeFareStationId === fromId && AppState.routeFareMapByStationId instanceof Map) {
        const hit = parseNullablePositiveFare(AppState.routeFareMapByStationId.get(toId));
        if (hit !== null) return hit;
      }
      if (fromId === AppState.lastReachableFromId && Number(AppState.lastReachableFare) > 0) {
        const inLast = Array.isArray(AppState.lastReachableStations)
          && AppState.lastReachableStations.some((s) => String(s.station_id) === String(toId));
        if (inLast) return Math.round(Number(AppState.lastReachableFare));
      }
      return fetchDirectFareBetween(fromId, toId);
    }

    function resolveCurrentOriginForJourney() {
      if (typeof JourneyState.editingLegIndex === 'number' && JourneyState.legs[JourneyState.editingLegIndex]) {
        const leg = JourneyState.legs[JourneyState.editingLegIndex];
        return { id: leg.from_station_id, name: leg.from_station_name };
      }
      if (JourneyState.legs.length > 0) {
        const last = JourneyState.legs[JourneyState.legs.length - 1];
        return { id: last.to_station_id, name: last.to_station_name };
      }
      const rFromEl = document.getElementById('r-from');
      const sFromEl = document.getElementById('s-from');
      const primaryEl = AppState.currentTab === 'split' ? (sFromEl || rFromEl) : (rFromEl || sFromEl);
      if (primaryEl) {
        const rawVal = String(primaryEl.value || '').trim();
        if (!rawVal) return null;
        if (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function') {
          const boundSt = StationBinding.resolveInputSync(primaryEl);
          if (boundSt && boundSt.id) return { id: boundSt.id, name: boundSt.name };
        } else if (typeof findStationByInputValue === 'function') {
          const st = findStationByInputValue(rawVal);
          if (st && st.id) return { id: st.id, name: st.name };
        }
        if (AppState.lastReachableFromId && AppState.lastReachableFromName && rawVal === AppState.lastReachableFromName) {
          return { id: AppState.lastReachableFromId, name: AppState.lastReachableFromName };
        }
        return null;
      }
      if (AppState.lastReachableFromId) {
        return { id: AppState.lastReachableFromId, name: AppState.lastReachableFromName || AppState.lastReachableFromId };
      }
      return null;
    }

    async function syncJourneyOriginFromInput(opts) {
      const o = opts || {};
      if (JourneyState.legs.length > 0) return null;
      const origin = resolveCurrentOriginForJourney();
      if (!origin || !origin.id) {
        JourneyState.corridorSeq += 1;
        JourneyState.corridorData = null;
        JourneyState.corridorPairKey = '';
        renderJourneyBuilderBar();
        if (!o.skipRenderResults && AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
          renderReachableResults();
        }
        return null;
      }
      if (!JourneyState.goalStation) {
        renderJourneyBuilderBar();
        return null;
      }
      return syncJourneyCorridor({
        fromStation: origin,
        skipRenderResults: Boolean(o.skipRenderResults)
      });
    }

    async function syncReachableOriginForJourney(stationEntry, preferredFare, sourceLabel) {
      if (!stationEntry || !stationEntry.name) return;
      if (AppState.currentTab !== 'reachable' && typeof switchTab === 'function') {
        switchTab('reachable', { skipAutoSync: true });
      }
      const rFromEl = document.getElementById('r-from');
      if (rFromEl) {
        if (typeof StationBinding !== 'undefined') {
          if (stationEntry.id) StationBinding.bind(rFromEl, stationEntry);
          else StationBinding.setUnbound(rFromEl, stationEntry.name);
        } else {
          rFromEl.value = stationEntry.name;
        }
      }
      AppState.routeMapPendingStation = null;
      if (stationEntry.id && typeof recordStationUsage === 'function') {
        recordStationUsage(stationEntry.id, stationEntry.name, true);
      }
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      if (typeof renderRouteMap === 'function') renderRouteMap(true, '.st-stop.selected-from');
      if (JourneyState.goalStation) {
        await syncJourneyCorridor({ fromStation: stationEntry, skipRenderResults: true });
      }
      if (typeof syncReachableFares === 'function') {
        const syncRes = await syncReachableFares(true, {
          preferredFare: parseNullablePositiveFare(preferredFare),
          preferredFareLabel: sourceLabel || '直前区間'
        });
        if (syncRes && syncRes.chosenFare) {
          if (syncRes.matchedPreferred) {
            JourneyState.fareSourceNote = '🧭 ' + (sourceLabel || '直前区間') + 'と同じ IC ' + syncRes.chosenFare + '円 を表示中（上の料金プルダウンで変更可）';
            JourneyState.fareSourceIsWarn = false;
          } else if (preferredFare) {
            JourneyState.fareSourceNote = '⚠ ' + stationEntry.name + 'から IC ' + preferredFare + '円の駅が無いため、' + (syncRes.fallbackReason || '別運賃') + '（IC ' + syncRes.chosenFare + '円）へ自動切替（上の料金プルダウンで変更可）';
            JourneyState.fareSourceIsWarn = true;
          } else {
            JourneyState.fareSourceNote = '';
            JourneyState.fareSourceIsWarn = false;
          }
          if (typeof renderReachableResults === 'function' && AppState.lastSearchMode === 'reachable') {
            renderReachableResults();
          }
        }
      }
    }

    async function startEditingJourneyLeg(legIndex) {
      const idx = Number(legIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= JourneyState.legs.length) return;
      const leg = JourneyState.legs[idx];
      JourneyState.editingLegIndex = idx;
      JourneyState.miniSplit = null;
      JourneyState.miniSplitSeq = (JourneyState.miniSplitSeq || 0) + 1;
      JourneyState.collapsed = false;
      JourneyState.statusMsg = '第' + (idx + 1) + '区間（' + leg.from_station_name + '発）を選び直し中。下の料金プルダウンと到達駅から新しい下車駅を選んでください。';
      JourneyState.statusIsErr = false;
      renderJourneyBuilderBar({ flash: true });
      await syncReachableOriginForJourney(
        { id: leg.from_station_id, name: leg.from_station_name },
        leg.fare,
        '第' + (idx + 1) + '区間の運賃'
      );
    }

    async function cancelEditingJourneyLeg() {
      JourneyState.editingLegIndex = null;
      JourneyState.statusMsg = '';
      JourneyState.statusIsErr = false;
      renderJourneyBuilderBar();
      if (JourneyState.legs.length > 0) {
        const tail = JourneyState.legs[JourneyState.legs.length - 1];
        await syncReachableOriginForJourney(
          { id: tail.to_station_id, name: tail.to_station_name },
          JourneyState.targetFare || tail.fare,
          '現在地'
        );
      } else if (JourneyState.goalStation) {
        await syncJourneyCorridor();
      } else if (AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
        renderReachableResults();
      }
    }

    async function applyEditedJourneyLeg(editIdx, toEntry, fare, lineName) {
      const targetLeg = JourneyState.legs[editIdx];
      if (!targetLeg) return false;
      const newLeg = {
        from_station_id: targetLeg.from_station_id,
        from_station_name: targetLeg.from_station_name,
        to_station_id: toEntry.id,
        to_station_name: toEntry.name,
        fare,
        line_name: lineName ? String(lineName) : ''
      };

      const hasFollowing = editIdx < JourneyState.legs.length - 1;
      if (!hasFollowing || JourneyState.editReplaceMode === 'truncate') {
        JourneyState.legs = JourneyState.legs.slice(0, editIdx).concat([newLeg]);
        JourneyState.editingLegIndex = null;
        JourneyState.miniSplit = null;
        JourneyState.miniSplitSeq = (JourneyState.miniSplitSeq || 0) + 1;
        JourneyState.targetFare = fare;
        JourneyState.targetFareOrigin = 'auto';
        JourneyState.directFare = null;
        JourneyState.directFarePairKey = '';
        JourneyState.goalReached = Boolean(JourneyState.goalStation && toEntry.id === JourneyState.goalStation.id);
        JourneyState.statusMsg = '第' + (editIdx + 1) + '区間を「' + toEntry.name + '」(' + fare + '円) へ更新しました。';
        JourneyState.statusIsErr = false;
        saveJourneyDraft();
        renderJourneyBuilderBar({ flash: true });
        await refreshJourneyDirectFare();
        if (!JourneyState.goalReached) {
          await syncReachableOriginForJourney(toEntry, fare, '変更した区間');
        }
        return true;
      }

      const nextLeg = JourneyState.legs[editIdx + 1];
      if (nextLeg.to_station_id === toEntry.id) {
        JourneyState.legs.splice(editIdx, 2, newLeg);
        JourneyState.editingLegIndex = null;
        JourneyState.miniSplit = null;
        JourneyState.miniSplitSeq = (JourneyState.miniSplitSeq || 0) + 1;
        JourneyState.targetFare = fare;
        JourneyState.targetFareOrigin = 'auto';
        JourneyState.directFare = null;
        JourneyState.directFarePairKey = '';
        const tailNow = JourneyState.legs[JourneyState.legs.length - 1];
        JourneyState.goalReached = Boolean(JourneyState.goalStation && tailNow && tailNow.to_station_id === JourneyState.goalStation.id);
        JourneyState.statusMsg = '第' + (editIdx + 1) + '区間を「' + toEntry.name + '」(' + fare + '円) に変更し、重複した次区間を整理しました。';
        JourneyState.statusIsErr = false;
        saveJourneyDraft();
        renderJourneyBuilderBar({ flash: true });
        await refreshJourneyDirectFare();
        if (tailNow && !JourneyState.goalReached) {
          await syncReachableOriginForJourney(
            { id: tailNow.to_station_id, name: tailNow.to_station_name },
            fare,
            '変更した区間'
          );
        } else if (JourneyState.goalStation) {
          await syncJourneyCorridor();
        }
        return true;
      }

      const recomputedNextFare = await fetchDirectFareBetween(toEntry.id, nextLeg.to_station_id);
      if (recomputedNextFare === null) {
        JourneyState.statusMsg = toEntry.name + ' → ' + nextLeg.to_station_name + ' の運賃を再計算できませんでした。「この区間から後ろを作り直す」に切り替えてお試しください。';
        JourneyState.statusIsErr = true;
        renderJourneyBuilderBar();
        return false;
      }
      JourneyState.legs[editIdx] = newLeg;
      JourneyState.legs[editIdx + 1] = {
        ...nextLeg,
        from_station_id: toEntry.id,
        from_station_name: toEntry.name,
        fare: recomputedNextFare
      };
      JourneyState.editingLegIndex = null;
      JourneyState.miniSplit = null;
      JourneyState.miniSplitSeq = (JourneyState.miniSplitSeq || 0) + 1;
      JourneyState.targetFare = fare;
      JourneyState.targetFareOrigin = 'auto';
      JourneyState.directFare = null;
      JourneyState.directFarePairKey = '';
      const tail = JourneyState.legs[JourneyState.legs.length - 1];
      JourneyState.goalReached = Boolean(JourneyState.goalStation && tail && tail.to_station_id === JourneyState.goalStation.id);
      JourneyState.statusMsg = '第' + (editIdx + 1) + '区間を「' + toEntry.name + '」(' + fare + '円) に変更し、次区間（→' + nextLeg.to_station_name + '）も ' + recomputedNextFare + '円 に自動再計算しました。';
      JourneyState.statusIsErr = false;
      saveJourneyDraft();
      renderJourneyBuilderBar({ flash: true });
      await refreshJourneyDirectFare();
      if (!JourneyState.goalReached) {
        await syncReachableOriginForJourney({ id: tail.to_station_id, name: tail.to_station_name }, fare, '直前の変更運賃');
      }
      return true;
    }

    async function appendJourneyHop(toStationId, toStationName, opts) {
      if (JourneyState.busy) return false;
      const o = opts || {};
      const toEntry = typeof getStationEntryByIdOrName === 'function'
        ? getStationEntryByIdOrName(toStationId, toStationName)
        : { id: String(toStationId || ''), name: String(toStationName || '') };
      if (!toEntry || !toEntry.id) return false;

      const fromOrigin = resolveCurrentOriginForJourney();
      if (!fromOrigin || !fromOrigin.id) {
        JourneyState.statusMsg = '先に出発駅を選択してから手繰ってください。';
        JourneyState.statusIsErr = true;
        renderJourneyBuilderBar();
        return false;
      }
      if (fromOrigin.id === toEntry.id) {
        JourneyState.statusMsg = '出発駅（' + fromOrigin.name + '）と同じ駅は選べません。';
        JourneyState.statusIsErr = true;
        renderJourneyBuilderBar();
        return false;
      }

      JourneyState.busy = true;
      try {
        const fare = await resolveFareForJourneyHop(fromOrigin.id, toEntry.id, o.fare);
        if (!fare) {
          JourneyState.statusMsg = fromOrigin.name + ' → ' + toEntry.name + ' のIC運賃を取得できませんでした。';
          JourneyState.statusIsErr = true;
          renderJourneyBuilderBar();
          return false;
        }

        if (typeof JourneyState.editingLegIndex === 'number' && JourneyState.legs[JourneyState.editingLegIndex]) {
          return await applyEditedJourneyLeg(JourneyState.editingLegIndex, toEntry, fare, o.lineName);
        }

        const reachedGoal = Boolean(JourneyState.goalStation && toEntry.id === JourneyState.goalStation.id);
        JourneyState.legs.push({
          from_station_id: fromOrigin.id,
          from_station_name: fromOrigin.name,
          to_station_id: toEntry.id,
          to_station_name: toEntry.name,
          fare,
          line_name: o.lineName ? String(o.lineName) : ''
        });
        JourneyState.targetFare = fare;
        JourneyState.targetFareOrigin = 'auto';
        JourneyState.miniSplit = null;
        JourneyState.miniSplitSeq = (JourneyState.miniSplitSeq || 0) + 1;
        JourneyState.directFare = null;
        JourneyState.directFarePairKey = '';
        JourneyState.goalReached = reachedGoal;
        JourneyState.collapsed = false;
        JourneyState.statusMsg = reachedGoal
          ? '🏁 目的駅「' + toEntry.name + '」に到達しました！（' + fare + '円）'
          : ('「' + fromOrigin.name + ' → ' + toEntry.name + '」（' + fare + '円）を追加しました。次は ' + toEntry.name + ' 発で選べます。');
        JourneyState.statusIsErr = false;
        saveJourneyDraft();
        if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
          Telemetry.track('journey_hop_add', {
            leg_count: Math.min(30, Math.max(1, JourneyState.legs.length)),
            target_fare_yen: Math.min(20000, Math.max(0, Math.round(Number(fare) || 0))),
            has_goal: Boolean(JourneyState.goalStation),
            corridor_mode: sanitizeCorridorMode(JourneyState.corridorMode),
          });
        }
        renderJourneyBuilderBar({ flash: true });
        refreshJourneyDirectFare();

        if (!reachedGoal && o.autoAdvance !== false) {
          await syncReachableOriginForJourney(toEntry, fare, '直前区間');
        }
        return true;
      } finally {
        JourneyState.busy = false;
      }
    }

    async function continuePastReachedGoal() {
      if (JourneyState.legs.length === 0) return;
      const tail = JourneyState.legs[JourneyState.legs.length - 1];
      JourneyState.goalReached = false;
      JourneyState.goalStation = null;
      JourneyState.corridorData = null;
      JourneyState.corridorPairKey = '';
      const inputEl = document.getElementById('j-goal');
      if (inputEl) inputEl.value = '';
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      JourneyState.statusMsg = tail.to_station_name + ' 発からさらに先へ延長できます。';
      JourneyState.statusIsErr = false;
      saveJourneyDraft();
      renderJourneyBuilderBar({ flash: true });
      await syncReachableOriginForJourney(
        { id: tail.to_station_id, name: tail.to_station_name },
        JourneyState.targetFare || tail.fare,
        '直前区間'
      );
    }

    async function popJourneyHop() {
      if (JourneyState.legs.length === 0) return;
      const popped = JourneyState.legs.pop();
      JourneyState.editingLegIndex = null;
      JourneyState.miniSplit = null;
      JourneyState.miniSplitSeq = (JourneyState.miniSplitSeq || 0) + 1;
      JourneyState.directFare = null;
      JourneyState.directFarePairKey = '';
      const backFare = JourneyState.legs.length > 0
        ? JourneyState.legs[JourneyState.legs.length - 1].fare
        : popped.fare;
      if (JourneyState.legs.length === 0) {
        JourneyState.targetFare = null;
        JourneyState.targetFareOrigin = null;
      } else {
        JourneyState.targetFare = backFare;
        JourneyState.targetFareOrigin = 'auto';
      }

      const backEntry = JourneyState.legs.length > 0
        ? { id: JourneyState.legs[JourneyState.legs.length - 1].to_station_id, name: JourneyState.legs[JourneyState.legs.length - 1].to_station_name }
        : { id: popped.from_station_id, name: popped.from_station_name };

      JourneyState.goalReached = Boolean(
        JourneyState.goalStation &&
        JourneyState.legs.length > 0 &&
        backEntry.id === JourneyState.goalStation.id
      );

      JourneyState.statusMsg = '1区間戻しました（現在地: ' + backEntry.name + '）。';
      JourneyState.statusIsErr = false;
      saveJourneyDraft();
      renderJourneyBuilderBar({ flash: true });
      refreshJourneyDirectFare();
      await syncReachableOriginForJourney(backEntry, backFare, '戻した区間');
    }

    async function executeJourneyReset(mode, opts) {
      const o = opts || {};
      const rFromEl = getDocElSafe('r-from');
      const jGoalEl = getDocElSafe('j-goal');
      const prevBoundOrigin = (typeof StationBinding !== 'undefined' && rFromEl) ? StationBinding.read(rFromEl) : null;
      const prevBoundGoal = (typeof StationBinding !== 'undefined' && jGoalEl) ? StationBinding.read(jGoalEl) : null;
      const prevFromVal = rFromEl ? String(rFromEl.value || '').trim() : '';
      const prevFromId = prevBoundOrigin ? prevBoundOrigin.id : '';
      const curOrigin = prevBoundOrigin || readCurrentJourneyOrigin() || JourneyResetCore.pickRestoreOrigin(JourneyState);

      const undoSnap = JourneyResetCore.snapshotForUndo(JourneyState, {
        originRef: curOrigin,
        goalInputRef: prevBoundGoal || JourneyState.goalStation
      });

      const res = JourneyResetCore.resetStateAtomic(JourneyState, mode, {
        keepSharedOrigin: Boolean(o.keepSharedOrigin)
      });

      if (res.clearGoalInput) {
        closeGoalPickersIfOpen();
        if (jGoalEl) {
          if (typeof StationBinding !== 'undefined') StationBinding.setUnbound(jGoalEl, '');
          else jGoalEl.value = '';
        }
      }

      const needOriginRestore = Boolean(
        res.restoreOrigin && res.restoreOrigin.id && (
          (prevFromId ? prevFromId !== res.restoreOrigin.id : prevFromVal !== res.restoreOrigin.name) ||
          (typeof AppState !== 'undefined' && AppState.loadedReachableStationId && String(AppState.loadedReachableStationId) !== res.restoreOrigin.id)
        )
      );

      if (res.clearOriginInput) {
        await clearReachableOriginSafely();
      } else if (res.restoreOrigin && rFromEl) {
        if (typeof StationBinding !== 'undefined') StationBinding.bind(rFromEl, res.restoreOrigin);
        else rFromEl.value = res.restoreOrigin.name;
      }

      const keptLabel = JourneyState.goalStation ? '（発駅・目的駅は維持）' : '（発駅は維持）';
      if (res.mode === 'legs_only' && res.restoreOrigin) {
        JourneyState.statusMsg = needOriginRestore
          ? ('途中区間をクリアし、発駅を「' + res.restoreOrigin.name + '」へ戻しました' + keptLabel + '。')
          : ('途中区間をクリアしました' + keptLabel + '。');
      } else if (res.mode === 'goal_only') {
        JourneyState.statusMsg = '目的駅を解除しました（発駅は維持）。';
      }

      const mySeq = res.originSyncSeq;
      const coreSigAfterReset = buildJourneyCoreSigForUndo();
      undoSnap.postResetSig = buildJourneyStateSigForUndo();
      JourneyState.resetUndo = undoSnap;
      saveJourneyDraft();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      renderJourneyBuilderBar();
      syncJourneyResetInlineBarDom();

      try {
        if (needOriginRestore && res.restoreOrigin) {
          await syncReachableOriginForJourney(res.restoreOrigin, null, '');
        } else if (!res.clearOriginInput && JourneyState.goalStation) {
          await syncJourneyCorridor();
        } else if (!res.clearOriginInput && typeof AppState !== 'undefined' && AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
          renderReachableResults();
        }
      } finally {
        if (JourneyResetCore.isSyncCurrent(JourneyState, mySeq)) {
          renderJourneyBuilderBar();
          syncJourneyResetInlineBarDom();
          if (typeof AppState !== 'undefined' && AppState.currentTab === 'reachable' && typeof renderRouteMap === 'function') {
            renderRouteMap(false);
          }
        }
      }
    }

    async function handleJourneyResetUndo() {
      const snap = JourneyState.resetUndo;
      if (!snap) return;
      const rFromEl = getDocElSafe('r-from');
      const jGoalEl = getDocElSafe('j-goal');
      const curBeforeUndo = (rFromEl && typeof StationBinding !== 'undefined') ? StationBinding.read(rFromEl) : null;
      const curBeforeUndoId = curBeforeUndo ? curBeforeUndo.id : '';
      const curBeforeUndoVal = rFromEl ? String(rFromEl.value || '').trim() : '';

      const restored = JourneyResetCore.restoreUndoSnapshot(JourneyState, snap);
      if (!restored) return;
      const myUndoSeq = JourneyState.originSyncSeq;
      if (jGoalEl) {
        if (restored.goalInputRef && restored.goalInputRef.id) {
          if (typeof StationBinding !== 'undefined') StationBinding.bind(jGoalEl, restored.goalInputRef);
          else jGoalEl.value = restored.goalInputRef.name || '';
        } else if (restored.goalInputRef && restored.goalInputRef.name) {
          if (typeof StationBinding !== 'undefined') StationBinding.setUnbound(jGoalEl, restored.goalInputRef.name);
          else jGoalEl.value = restored.goalInputRef.name;
        } else {
          if (typeof StationBinding !== 'undefined') StationBinding.setUnbound(jGoalEl, '');
          else jGoalEl.value = '';
        }
      }
      const targetOrigin = (restored.originRef && restored.originRef.id)
        ? restored.originRef
        : (JourneyState.legs.length > 0
          ? { id: JourneyState.legs[JourneyState.legs.length - 1].to_station_id, name: JourneyState.legs[JourneyState.legs.length - 1].to_station_name }
          : JourneyResetCore.pickRestoreOrigin(JourneyState));
      if (rFromEl) {
        if (targetOrigin && targetOrigin.id) {
          if (typeof StationBinding !== 'undefined') StationBinding.bind(rFromEl, targetOrigin);
          else rFromEl.value = targetOrigin.name || '';
        } else if (restored.originRef && restored.originRef.name) {
          if (typeof StationBinding !== 'undefined') StationBinding.setUnbound(rFromEl, restored.originRef.name);
          else rFromEl.value = restored.originRef.name;
        } else {
          if (typeof StationBinding !== 'undefined') StationBinding.setUnbound(rFromEl, '');
          else rFromEl.value = '';
        }
      }
      const needOriginSync = Boolean(
        targetOrigin && targetOrigin.id && (
          (curBeforeUndoId ? curBeforeUndoId !== targetOrigin.id : curBeforeUndoVal !== targetOrigin.name) ||
          (typeof AppState !== 'undefined' && String(AppState.loadedReachableStationId || '') !== targetOrigin.id)
        )
      );
      saveJourneyDraft();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      renderJourneyBuilderBar();
      syncJourneyResetInlineBarDom();
      try {
        if (needOriginSync && targetOrigin && targetOrigin.id) {
          await syncReachableOriginForJourney(targetOrigin, JourneyState.targetFare, '復元');
        }
        if (JourneyResetCore.isSyncCurrent(JourneyState, myUndoSeq) && JourneyState.goalStation && !JourneyState.corridorData && typeof syncJourneyCorridor === 'function') {
          await syncJourneyCorridor();
          if (JourneyResetCore.isSyncCurrent(JourneyState, myUndoSeq) && typeof AppState !== 'undefined' && AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
            renderReachableResults();
          }
        } else if (!needOriginSync && typeof AppState !== 'undefined' && AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
          renderReachableResults();
        }
      } finally {
        if (JourneyResetCore.isSyncCurrent(JourneyState, myUndoSeq)) {
          renderJourneyBuilderBar();
          syncJourneyResetInlineBarDom();
          if (typeof AppState !== 'undefined' && AppState.currentTab === 'reachable' && typeof renderRouteMap === 'function') {
            renderRouteMap(false);
          }
        }
      }
    }

    async function clearJourneyDraft(opts) {
      const isDomEvt = (typeof Event !== 'undefined' && opts instanceof Event) || Boolean(opts && typeof opts === 'object' && 'target' in opts && 'type' in opts);
      const o = (!isDomEvt && opts && typeof opts === 'object') ? opts : {};
      if (o.prompt === true) {
        if (JourneyState.resetConfirmOpen) {
          JourneyState.resetConfirmOpen = false;
          JourneyState.resetConfirmSig = '';
          JourneyState.resetKeepSharedOrigin = false;
          renderJourneyBuilderBar();
          syncJourneyResetInlineBarDom();
          return;
        }
        const curOrigin = readCurrentJourneyOrigin();
        const promptMode = JourneyResetCore.getResetPromptMode(
          JourneyState,
          curOrigin,
          { keepSharedOrigin: Boolean(o.keepSharedOrigin) }
        );
        if (promptMode === 'noop') return;
        if (promptMode === 'ask_legs' || promptMode === 'ask_endpoints') {
          JourneyState.resetUndo = null;
          JourneyState.resetKeepSharedOrigin = Boolean(o.keepSharedOrigin);
          JourneyState.resetConfirmSig = buildJourneyStateSigForUndo();
          JourneyState.resetConfirmOpen = true;
          renderJourneyBuilderBar();
          syncJourneyResetInlineBarDom();
          return;
        }
        await executeJourneyReset(promptMode, o);
        return;
      }
      const allowedModes = ['legs_only', 'goal_only', 'journey_all', 'clear_all'];
      const explicitMode = allowedModes.includes(o.mode) ? o.mode : 'legs_only';
      await executeJourneyReset(explicitMode, o);
    }

    function loadPlanIntoJourneyBuilder(legs, opts) {
      const cleanLegs = Array.isArray(legs) ? legs.map(sanitizePlanLeg).filter(Boolean) : [];
      if (cleanLegs.length === 0) return false;
      JourneyResetCore.invalidateUndo(JourneyState);
      JourneyState.originSnapshot = { id: cleanLegs[0].from_station_id, name: cleanLegs[0].from_station_name };
      JourneyState.legs = cleanLegs;
      JourneyState.targetFare = cleanLegs[cleanLegs.length - 1].fare;
      JourneyState.targetFareOrigin = 'auto';
      JourneyState.miniSplit = null;
      JourneyState.miniSplitSeq = (JourneyState.miniSplitSeq || 0) + 1;
      JourneyState.directFare = parseNullablePositiveFare(opts && opts.directFare);
      JourneyState.directFarePairKey = JourneyState.directFare !== null
        ? (cleanLegs[0].from_station_id + '->' + cleanLegs[cleanLegs.length - 1].to_station_id)
        : '';
      JourneyState.goalReached = Boolean(
        JourneyState.goalStation &&
        cleanLegs[cleanLegs.length - 1].to_station_id === JourneyState.goalStation.id
      );
      JourneyState.editingLegIndex = null;
      JourneyState.collapsed = false;
      JourneyState.miniSplit = null;
      if (opts && opts.goalStation && opts.goalStation.id && opts.goalStation.name) {
        JourneyState.goalStation = { id: String(opts.goalStation.id), name: String(opts.goalStation.name) };
        JourneyState.goalReached = String(cleanLegs[cleanLegs.length - 1].to_station_id) === String(opts.goalStation.id);
      }
      JourneyState.statusMsg = (opts && opts.msg) || '行程ビルダーに読み込みました。各運賃(✎)タップで途中変更、または続きを手繰れます。';
      JourneyState.statusIsErr = false;
      saveJourneyDraft();
      renderJourneyBuilderBar({ flash: true });
      refreshJourneyDirectFare();
      const bar = document.getElementById('journey-builder-bar');
      if (bar && bar.scrollIntoView) bar.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return true;
    }

    async function saveCurrentJourneyAsPlan() {
      if (JourneyState.legs.length === 0) return { ok: false, reason: 'invalid' };
      const first = JourneyState.legs[0];
      const last = JourneyState.legs[JourneyState.legs.length - 1];
      const isLoop = first.from_station_id === last.to_station_id;
      let directFare = isLoop ? null : JourneyState.directFare;
      if (!isLoop && directFare === null) {
        directFare = await refreshJourneyDirectFare();
      }
      const res = saveSplitPlanRecord({
        source: 'journey',
        directFare,
        legs: JourneyState.legs,
        targetFares: JourneyState.targetFare ? [JourneyState.targetFare] : []
      });
      if (res.ok) {
        if (res.action !== 'exists' && typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
          const allPlans = typeof loadSavedSplitPlans === 'function' ? loadSavedSplitPlans() : [];
          Telemetry.track('journey_plan_save', {
            leg_count: JourneyState.legs.length,
            saved_total: Math.max(1, Array.isArray(allPlans) ? allPlans.length : 1),
          });
        }
        JourneyState.statusMsg = res.action === 'exists'
          ? 'この行程はすでにマイプランに保存済みです。'
          : 'マイプランに保存しました（上の「★ マイプラン」からいつでも開けます）。';
        JourneyState.statusIsErr = false;
        JourneyState.savedNotice = '';
      } else if (res.reason === 'route_limit') {
        JourneyState.statusMsg = '保存できる発着ルートの上限（' + res.limit + 'ルート）に達しています。不要なルートを削除してください。';
        JourneyState.statusIsErr = true;
        JourneyState.savedPanelOpen = true;
        JourneyState.savedNotice = JourneyState.statusMsg;
        JourneyState.savedNoticeIsErr = true;
      } else if (res.reason === 'plan_limit') {
        JourneyState.statusMsg = 'この発着ルートで保存できるプラン上限（' + res.limit + '件）に達しています。不要なプランを削除してください。';
        JourneyState.statusIsErr = true;
        JourneyState.savedPanelOpen = true;
        JourneyState.savedNotice = JourneyState.statusMsg;
        JourneyState.savedNoticeIsErr = true;
      }
      renderJourneyBuilderBar();
      renderSavedPlansShell();
      return res;
    }

    function getJourneyCarryableViaStations(fromId, destId) {
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      if (legs.length < 1) return [];
      const limit = typeof getMaxSplitMustStopsLimit === 'function' ? getMaxSplitMustStopsLimit() : 3;
      const excluded = new Set([String(fromId || ''), String(destId || '')]);
      const seen = new Set();
      const out = [];
      for (let i = 0; i < legs.length; i++) {
        const sid = String(legs[i].to_station_id || '');
        const sname = String(legs[i].to_station_name || '');
        if (!sid || excluded.has(sid) || seen.has(sid)) continue;
        seen.add(sid);
        out.push({ id: sid, name: sname || sid });
        if (out.length >= limit) break;
      }
      return out;
    }

    function getJourneySplitCarrySpec() {
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      const goal = getActiveGoalStationSafe();
      let fromId = '';
      let fromName = '';
      let destId = '';
      let destName = '';
      if (legs.length > 0) {
        const first = legs[0];
        const last = legs[legs.length - 1];
        fromId = String(first.from_station_id || '');
        fromName = String(first.from_station_name || '');
        destId = goal ? goal.id : String(last.to_station_id || '');
        destName = goal ? goal.name : String(last.to_station_name || '');
      } else {
        const origin = resolveCurrentOriginForJourney();
        if (!origin || !goal) return null;
        fromId = String(origin.id || '');
        fromName = String(origin.name || '');
        destId = String(goal.id || '');
        destName = String(goal.name || '');
      }
      if (!fromId || !destId || fromId === destId) return null;
      const stats = legs.length > 0 ? summarizeLegsStats(legs) : null;
      const targetFare = (stats && stats.dominantCount >= 2)
        ? stats.dominantFare
        : (JourneyState.targetFare || AppState.selectedReachableFare || AppState.lastReachableFare || null);
      const mustStops = getJourneyCarryableViaStations(fromId, destId);
      const sig = [
        fromId,
        destId,
        mustStops.map((st) => st.id).join(','),
        targetFare ? String(targetFare) : ''
      ].join('|');
      return { fromId, fromName, destId, destName, targetFare, mustStops, sig };
    }

    async function openJourneyInSplitCompare(opts) {
      const o = opts || {};
      const legs = Array.isArray(JourneyState.legs) ? JourneyState.legs : [];
      if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
        Telemetry.track('journey_compare_split', {
          leg_count: legs.length,
          carry_via_count: Math.max(0, legs.length - 1),
          with_via: Boolean(o.carryVias !== false && legs.length > 1),
        });
      }
      const goal = getActiveGoalStationSafe();
      let fromId = '';
      let fromName = '';
      let destId = '';
      let destName = '';
      if (legs.length > 0) {
        const first = legs[0];
        const last = legs[legs.length - 1];
        fromId = String(first.from_station_id || '');
        fromName = String(first.from_station_name || '');
        destId = goal ? goal.id : String(last.to_station_id || '');
        destName = goal ? goal.name : String(last.to_station_name || '');
      } else {
        const origin = resolveCurrentOriginForJourney();
        if (!origin || !goal) {
          JourneyState.statusMsg = '発駅と目的駅の両方を指定すると分割探索へ引き継げます。';
          JourneyState.statusIsErr = true;
          renderJourneyBuilderBar();
          return;
        }
        fromId = String(origin.id);
        fromName = String(origin.name);
        destId = String(goal.id);
        destName = String(goal.name);
      }
      if (!fromId || !destId || fromId === destId) {
        JourneyState.statusMsg = '発駅と着駅が同じため分割比較には別駅が必要です（往復オプションを有効にするか、マイプラン保存をご利用ください）。';
        JourneyState.statusIsErr = true;
        renderJourneyBuilderBar();
        return;
      }
      const stats = legs.length > 0 ? summarizeLegsStats(legs) : null;
      const targetFare = (stats && stats.dominantCount >= 2)
        ? stats.dominantFare
        : (JourneyState.targetFare || AppState.selectedReachableFare || AppState.lastReachableFare || null);
      const includeVias = o.includeVias !== false;
      const nextMustStops = includeVias ? getJourneyCarryableViaStations(fromId, destId) : [];
      JourneyState.collapsed = true;
      JourneyState.goalEditorOpen = false;
      closeGoalPickersIfOpen();
      const carrySpecNow = getJourneySplitCarrySpec();
      JourneyState.lastCarriedSplitSig = carrySpecNow ? carrySpecNow.sig : '';
      AppState.splitCarriedFromJourney = {
        fromName,
        destName,
        viaNames: nextMustStops.map((st) => st.name),
        targetFare: targetFare ? Number(targetFare) : null
      };
      if (!o.fromTabSwitch && typeof switchTab === 'function') switchTab('split', { skipAutoSync: true });
      renderJourneyBuilderBar();
      const sFromEl = document.getElementById('s-from');
      const sToEl = document.getElementById('s-to');
      if (sFromEl) {
        if (typeof StationBinding !== 'undefined') {
          if (fromId) StationBinding.bind(sFromEl, { id: fromId, name: fromName });
          else StationBinding.setUnbound(sFromEl, fromName);
        } else {
          sFromEl.value = fromName;
        }
      }
      if (sToEl) {
        if (typeof StationBinding !== 'undefined') {
          if (destId) StationBinding.bind(sToEl, { id: destId, name: destName });
          else StationBinding.setUnbound(sToEl, destName);
        } else {
          sToEl.value = destName;
        }
      }
      AppState.splitMustStops = nextMustStops;
      if (nextMustStops.length > Number(AppState.maxStops || 0) && typeof setSplitMaxStopsUi === 'function') {
        setSplitMaxStopsUi(nextMustStops.length);
      }
      if (typeof sanitizeSplitMustStopsAgainstEndpoints === 'function') sanitizeSplitMustStopsAgainstEndpoints();
      if (typeof renderSplitMustStopChips === 'function') renderSplitMustStopChips();
      if (typeof clearSplitTargetSelection === 'function') clearSplitTargetSelection({ silent: true });
      if (typeof syncSplitFares === 'function') {
        await syncSplitFares(true, { initialTargetFare: targetFare, replaceTargetFare: Boolean(targetFare) });
      }
      if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      if (typeof runSplitSearch === 'function') await runSplitSearch();
    }

    async function restoreSavedRouteInSplit(routeKey) {
      const data = loadSavedSplitPlansData();
      const route = data.routes.find((r) => r.routeKey === routeKey);
      if (!route) return;
      const firstPlan = route.plans[0];
      const targetFare = firstPlan && firstPlan.targetFares && firstPlan.targetFares.length > 0
        ? firstPlan.targetFares[0]
        : (firstPlan && firstPlan.dominantCount >= 2 ? firstPlan.dominantFare : null);
      if (typeof switchTab === 'function') switchTab('split', { skipAutoSync: true });
      const sFromEl = document.getElementById('s-from');
      const sToEl = document.getElementById('s-to');
      if (sFromEl) {
        if (typeof StationBinding !== 'undefined') {
          if (route.fromId) StationBinding.bind(sFromEl, { id: String(route.fromId), name: route.fromName });
          else StationBinding.setUnbound(sFromEl, route.fromName);
        } else {
          sFromEl.value = route.fromName;
        }
      }
      if (sToEl) {
        if (typeof StationBinding !== 'undefined') {
          if (route.toId) StationBinding.bind(sToEl, { id: String(route.toId), name: route.toName });
          else StationBinding.setUnbound(sToEl, route.toName);
        } else {
          sToEl.value = route.toName;
        }
      }
      if (typeof clearSplitTargetSelection === 'function') clearSplitTargetSelection({ silent: true });
      if (typeof syncSplitFares === 'function') {
        await syncSplitFares(true, { initialTargetFare: targetFare, replaceTargetFare: Boolean(targetFare) });
      }
      if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      if (typeof runSplitSearch === 'function') await runSplitSearch();
    }

    document.addEventListener('click', async (ev) => {
      const targetEl = ev.target && ev.target.closest ? ev.target : null;
      if (!targetEl) return;

      const hopBtn = targetEl.closest('.js-journey-hop');
      if (hopBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        const sid = hopBtn.getAttribute('data-station-id') || '';
        const sname = hopBtn.getAttribute('data-station-name') || '';
        const fare = hopBtn.getAttribute('data-fare') || '';
        const ln = hopBtn.getAttribute('data-line-name') || '';
        await appendJourneyHop(sid, sname, { fare, lineName: ln });
        return;
      }

      const modeBtn = targetEl.closest('[data-corridor-mode]');
      if (modeBtn) {
        ev.preventDefault();
        const nextMode = modeBtn.getAttribute('data-corridor-mode');
        const modeTrigger = modeBtn.classList.contains('corridor-rescue-btn')
          ? 'rescue'
          : (modeBtn.classList.contains('corridor-strip-btn') ? 'strip' : 'toolbar');
        setJourneyCorridorMode(nextMode, modeTrigger);
        return;
      }

      const editLegBtn = targetEl.closest('[data-journey-edit-leg]');
      if (editLegBtn) {
        ev.preventDefault();
        const idx = Number(editLegBtn.getAttribute('data-journey-edit-leg'));
        await startEditingJourneyLeg(idx);
        return;
      }

      const editModeBtn = targetEl.closest('[data-journey-edit-mode]');
      if (editModeBtn) {
        ev.preventDefault();
        const mode = editModeBtn.getAttribute('data-journey-edit-mode');
        if (mode === 'splice' || mode === 'truncate') {
          JourneyState.editReplaceMode = mode;
          renderJourneyBuilderBar();
        }
        return;
      }

      const saveSplitBtn = targetEl.closest('.js-save-split-plan');
      if (saveSplitBtn) {
        ev.preventDefault();
        const sig = saveSplitBtn.getAttribute('data-cand-sig') || '';
        const rec = AppState.lastSplitRenderedCandidates instanceof Map
          ? AppState.lastSplitRenderedCandidates.get(sig)
          : null;
        if (!rec || !rec.cand || !Array.isArray(rec.cand.legs)) return;
        const res = toggleSplitPlanRecord({
          planId: sig,
          source: 'split',
          fromId: rec.fromId,
          fromName: rec.fromName,
          toId: rec.toId,
          toName: rec.toName,
          directFare: rec.directFare,
          targetFares: rec.targetFares,
          mustStopIds: rec.mustStopIds,
          legs: rec.cand.legs
        });
        if (!res.ok) {
          JourneyState.savedPanelOpen = true;
          JourneyState.savedNotice = res.reason === 'route_limit'
            ? '保存上限（最大' + res.limit + 'ルート）に達しています。不要なルートを削除してから保存してください。'
            : 'このルートの保存上限（最大' + res.limit + 'プラン）に達しています。不要なプランを削除してください。';
          JourneyState.savedNoticeIsErr = true;
        } else {
          JourneyState.savedNotice = res.action === 'removed'
            ? 'マイプランから削除しました。'
            : 'マイプランに保存しました。';
          JourneyState.savedNoticeIsErr = false;
        }
        renderSavedPlansShell();
        if (typeof renderSplitResults === 'function') renderSplitResults();
        return;
      }

      const recordSplitRepeatBtn = targetEl.closest('.js-record-split-repeat');
      if (recordSplitRepeatBtn) {
        ev.preventDefault();
        const sig = recordSplitRepeatBtn.getAttribute('data-cand-sig') || '';
        const mult = Number(recordSplitRepeatBtn.getAttribute('data-repeat-mult') || '1');
        const rec = AppState.lastSplitRenderedCandidates instanceof Map
          ? AppState.lastSplitRenderedCandidates.get(sig)
          : null;
        if (rec && rec.cand && Array.isArray(rec.cand.legs) && typeof RepeatProgressUI !== 'undefined' && RepeatProgressUI && typeof RepeatProgressUI.recordRouteLegs === 'function') {
          RepeatProgressUI.recordRouteLegs(rec.cand.legs, mult, { sourceLabel: '分割ルート' });
        }
        return;
      }

      const loadJourneyBtn = targetEl.closest('.js-load-split-to-journey');
      if (loadJourneyBtn) {
        ev.preventDefault();
        const sig = loadJourneyBtn.getAttribute('data-cand-sig') || '';
        const rec = AppState.lastSplitRenderedCandidates instanceof Map
          ? AppState.lastSplitRenderedCandidates.get(sig)
          : null;
        if (rec && rec.cand && Array.isArray(rec.cand.legs)) {
          const tailLeg = rec.cand.legs[rec.cand.legs.length - 1];
          const syncedGoal = (rec.toId && rec.toName)
            ? { id: rec.toId, name: rec.toName }
            : (tailLeg ? { id: tailLeg.to_station_id, name: tailLeg.to_station_name } : null);
          loadPlanIntoJourneyBuilder(rec.cand.legs, {
            directFare: rec.directFare,
            goalStation: syncedGoal,
            msg: '分割ルートを行程ビルダーに読み込みました。各運賃(✎)から途中変更・区間分割・続きの手繰り・保存ができます。'
          });
        }
        return;
      }

      const jFareStepBtn = targetEl.closest('[data-journey-fare-step]');
      if (jFareStepBtn) {
        ev.preventDefault();
        const delta = Number(jFareStepBtn.getAttribute('data-journey-fare-step')) || 0;
        const fares = getJourneySelectableFares();
        if (fares.length > 0 && delta !== 0) {
          const curFare = Number(AppState.selectedReachableFare || AppState.lastReachableFare || JourneyState.targetFare || 0);
          const curIdx = fares.findIndex((r) => r.ic_fare === curFare);
          const nextIdx = curIdx < 0 ? (delta > 0 ? 0 : fares.length - 1) : (curIdx + delta);
          if (nextIdx >= 0 && nextIdx < fares.length) {
            await applyJourneyInlineFare(fares[nextIdx].ic_fare);
          }
        }
        return;
      }

      const miniExactApplyBtn = targetEl.closest('[data-journey-mini-apply-exact]');
      if (miniExactApplyBtn) {
        ev.preventDefault();
        const idx = Number(miniExactApplyBtn.getAttribute('data-journey-mini-apply-exact'));
        if (Number.isInteger(idx) && idx >= 0) {
          await applyJourneyMiniSplitExactOption(idx);
        }
        return;
      }

      const miniApplyBtn = targetEl.closest('[data-journey-mini-apply]');
      if (miniApplyBtn) {
        ev.preventDefault();
        const idx = Number(miniApplyBtn.getAttribute('data-journey-mini-apply'));
        if (Number.isInteger(idx) && idx >= 0) {
          await applyJourneyMiniSplitCandidate(idx);
        }
        return;
      }

      const jActBtn = targetEl.closest('[data-journey-action]');
      if (jActBtn) {
        ev.preventDefault();
        const act = jActBtn.getAttribute('data-journey-action') || '';
        if (act === 'undo') await popJourneyHop();
        else if (act === 'clear') await clearJourneyDraft({ prompt: true });
        else if (act === 'save') await saveCurrentJourneyAsPlan();
        else if ((act === 'record-repeat-oneway' || act === 'record-repeat-roundtrip') && Array.isArray(JourneyState.legs) && JourneyState.legs.length > 0) {
          if (typeof RepeatProgressUI !== 'undefined' && RepeatProgressUI && typeof RepeatProgressUI.recordRouteLegs === 'function') {
            RepeatProgressUI.recordRouteLegs(JourneyState.legs, act === 'record-repeat-roundtrip' ? 2 : 1, { sourceLabel: '手繰り行程' });
          }
        }
        else if (act === 'compare-split') await openJourneyInSplitCompare();
        else if (act === 'compare-split-with-via') await openJourneyInSplitCompare({ includeVias: true });
        else if (act === 'clear-goal') await clearJourneyGoalStation();
        else if (act === 'open-goal-editor') {
          if (JourneyState.goalEditorOpen) {
            closeGoalEditorAndResetInput();
          } else {
            JourneyState.collapsed = false;
            JourneyState.goalEditorOpen = true;
            renderJourneyBuilderBar();
            const jGoal = document.getElementById('j-goal');
            if (jGoal) {
              if (typeof jGoal.scrollIntoView === 'function') {
                jGoal.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }
              if (typeof jGoal.focus === 'function') jGoal.focus();
              if (typeof jGoal.select === 'function' && jGoal.value && document.activeElement === jGoal) jGoal.select();
            }
          }
        }
        else if (act === 'close-goal-editor') {
          closeGoalEditorAndResetInput();
        }
        else if (act === 'continue-past-goal') await continuePastReachedGoal();
        else if (act === 'cancel-edit') await cancelEditingJourneyLeg();
        else if (act === 'focus-origin') {
          const rFrom = document.getElementById('r-from');
          if (rFrom) {
            if (typeof rFrom.scrollIntoView === 'function') {
              rFrom.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            if (typeof rFrom.focus === 'function') rFrom.focus();
          }
        }
        else if (act === 'scroll-to-builder') {
          const bar = document.getElementById('journey-builder-bar');
          if (bar && typeof bar.scrollIntoView === 'function') {
            bar.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
        else if (act === 'mini-split-remaining') {
          await openJourneyMiniSplit({ mode: 'remaining' });
        }
        else if (act === 'mini-split-leg') {
          const legIdx = Number(jActBtn.getAttribute('data-leg-index'));
          await openJourneyMiniSplit({ mode: 'leg', legIndex: legIdx });
        }
        else if (act === 'close-mini-split') {
          JourneyState.miniSplit = null;
          renderJourneyBuilderBar();
        }
        else if (act === 'direct-finish-goal') {
          await finishJourneyDirectToGoal();
        }
        else if (act === 'mini-split-open-tab') {
          await openJourneyMiniSplitInTab();
        }
        else if (act === 'mini-split-retry-with-revisit') {
          const curMs = JourneyState.miniSplit;
          if (curMs && curMs.open) {
            await openJourneyMiniSplit({ mode: curMs.mode, legIndex: curMs.legIndex, ignoreExcludes: true });
          }
        }
        else if (act === 'mini-split-restore-excludes') {
          const curMs = JourneyState.miniSplit;
          if (curMs && curMs.open) {
            await openJourneyMiniSplit({ mode: curMs.mode, legIndex: curMs.legIndex, ignoreExcludes: false });
          }
        }
        else if (act === 'pick-suggest-fare') {
          const fv = Number(jActBtn.getAttribute('data-fare'));
          const suggestKind = String(jActBtn.getAttribute('data-suggest-kind') || '');
          if (Number.isFinite(fv) && fv > 0) {
            await applyJourneyInlineFare(fv, {
              autoOpenMiniSplit: suggestKind === 'exact2' || suggestKind === 'goal-direct'
            });
          }
        }
        else if (act === 'toggle-collapse') {
          JourneyState.collapsed = !JourneyState.collapsed;
          if (JourneyState.collapsed) closeGoalPickersIfOpen();
          renderJourneyBuilderBar();
        }
        return;
      }

      
      const jHeaderEl = targetEl.closest('#journey-builder-header');
      if (jHeaderEl && !targetEl.closest('button, a, input, select, label')) {
        ev.preventDefault();
        JourneyState.collapsed = !JourneyState.collapsed;
        if (JourneyState.collapsed) closeGoalPickersIfOpen();
        renderJourneyBuilderBar();
        return;
      }

      const spActBtn = targetEl.closest('[data-saved-plans-action]');
      if (spActBtn) {
        ev.preventDefault();
        const act = spActBtn.getAttribute('data-saved-plans-action') || '';
        const rk = spActBtn.getAttribute('data-route-key') || '';
        const pid = spActBtn.getAttribute('data-plan-id') || '';
        if (act === 'toggle') {
          JourneyState.savedPanelOpen = !JourneyState.savedPanelOpen;
          if (!JourneyState.savedPanelOpen) JourneyState.savedNotice = '';
          renderSavedPlansShell();
          if (JourneyState.savedPanelOpen) backfillMissingDirectFaresInSavedPlans();
        } else if (act === 'delete-plan' && rk && pid) {
          removeSavedSplitPlan(rk, pid);
          JourneyState.savedNotice = 'プランを削除しました。';
          JourneyState.savedNoticeIsErr = false;
          renderSavedPlansShell();
          if (AppState.lastSearchMode === 'split' && typeof renderSplitResults === 'function') renderSplitResults();
        } else if (act === 'delete-route' && rk) {
          removeSavedSplitRoute(rk);
          JourneyState.savedNotice = 'ルートを削除しました。';
          JourneyState.savedNoticeIsErr = false;
          renderSavedPlansShell();
          if (AppState.lastSearchMode === 'split' && typeof renderSplitResults === 'function') renderSplitResults();
        } else if (act === 'restore-route' && rk) {
          await restoreSavedRouteInSplit(rk);
        } else if ((act === 'record-plan-oneway' || act === 'record-plan-roundtrip') && rk && pid) {
          const data = loadSavedSplitPlansData();
          const route = data.routes.find((r) => r.routeKey === rk);
          const plan = route && route.plans.find((p) => p.planId === pid);
          if (plan && Array.isArray(plan.legs) && typeof RepeatProgressUI !== 'undefined' && RepeatProgressUI && typeof RepeatProgressUI.recordRouteLegs === 'function') {
            RepeatProgressUI.recordRouteLegs(plan.legs, act === 'record-plan-roundtrip' ? 2 : 1, { sourceLabel: 'マイプラン' });
          }
        } else if (act === 'load-plan-journey' && rk && pid) {
          const data = loadSavedSplitPlansData();
          const route = data.routes.find((r) => r.routeKey === rk);
          const plan = route && route.plans.find((p) => p.planId === pid);
          if (plan) loadPlanIntoJourneyBuilder(plan.legs, { directFare: plan.directFare });
        }
        return;
      }
    });

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('change', async (ev) => {
        const t = ev && ev.target;
        if (t && t.id === 'j-fare-select') {
          await applyJourneyInlineFare(t.value);
        }
      });
    }

    (function initJourneyAndSavedPlans() {
      loadJourneyDraft();
      renderSavedPlansShell();
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && typeof AppState !== 'undefined' && !AppState.journeyMiniDockScrollBound) {
        AppState.journeyMiniDockScrollBound = true;
        let dockRaf = null;
        const onViewportMove = () => {
          if (dockRaf != null) return;
          const run = () => {
            dockRaf = null;
            syncJourneyMiniDockVisibility();
          };
          if (typeof requestAnimationFrame === 'function') dockRaf = requestAnimationFrame(run);
          else run();
        };
        window.addEventListener('scroll', onViewportMove, { passive: true });
        window.addEventListener('resize', onViewportMove, { passive: true });
      }
      renderJourneyBuilderBar();
      if (JourneyState.legs.length >= 2 && JourneyState.directFare === null) {
        refreshJourneyDirectFare();
      }
      if (JourneyState.goalStation && !JourneyState.goalReached && resolveCurrentOriginForJourney()) {
        syncJourneyCorridor({ skipRenderResults: true });
      }
    })();
`;
