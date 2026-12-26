export const JOURNEY_PLANS_SCRIPT = `
    // ===== Phase 1D / 1D-UX / 1E-2: マイプラン保存枠管理 & 目的駅指定・追従・途中編集対応 行程ビルダー =====
    // [FUTURE_RANKING_HOOK:SAVED_PLANS_CAP]
    // RankingUnlockPolicy.getMaxSavedSplitRoutes() / getMaxPlansPerSplitRoute() を参照して上限管理。
    const SAVED_SPLIT_PLANS_STORAGE_KEY = 'trp_saved_split_plans_v1';
    const JOURNEY_DRAFT_STORAGE_KEY = 'trp_journey_draft_v1';

    const CORRIDOR_FORWARD_MAX_RATIO = 1.2;
    const CORRIDOR_DETOUR_MAX_RATIO = 1.5;
    const CORRIDOR_RESCUE_MAX_RATIO = 2.2;

    const JourneyState = {
      legs: [],
      targetFare: null,
      directFare: null,
      directFarePairKey: '',
      goalStation: null, // { id, name } | null
      corridorMode: 'detour', // 'forward' | 'detour' | 'all'
      corridorData: null, // /api/corridor response
      corridorPairKey: '',
      corridorSeq: 0,
      goalReached: false,
      editingLegIndex: null,
      editReplaceMode: 'splice', // 'splice' | 'truncate'
      collapsed: false,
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

    function loadJourneyDraft() {
      const raw = typeof readStorageJson === 'function'
        ? readStorageJson(JOURNEY_DRAFT_STORAGE_KEY, null)
        : null;
      const legs = raw && Array.isArray(raw.legs) ? raw.legs.map(sanitizePlanLeg).filter(Boolean) : [];
      const tf = raw ? parseNullablePositiveFare(raw.targetFare) : null;
      const df = raw ? parseNullablePositiveFare(raw.directFare) : null;
      JourneyState.legs = legs;
      JourneyState.targetFare = tf;
      JourneyState.directFare = df;
      JourneyState.directFarePairKey = raw && raw.directFarePairKey ? String(raw.directFarePairKey) : '';
      JourneyState.goalStation = raw ? sanitizeGoalStation(raw.goalStation) : null;
      JourneyState.corridorMode = raw ? sanitizeCorridorMode(raw.corridorMode) : 'detour';
      JourneyState.goalReached = Boolean(
        JourneyState.goalStation &&
        legs.length > 0 &&
        legs[legs.length - 1].to_station_id === JourneyState.goalStation.id
      );
      return JourneyState.legs;
    }

    function saveJourneyDraft() {
      if (typeof writeStorageJson === 'function') {
        writeStorageJson(JOURNEY_DRAFT_STORAGE_KEY, {
          legs: JourneyState.legs,
          targetFare: JourneyState.targetFare,
          directFare: JourneyState.directFare,
          directFarePairKey: JourneyState.directFarePairKey,
          goalStation: JourneyState.goalStation,
          corridorMode: JourneyState.corridorMode
        });
      }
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

    async function setJourneyGoalStation(stationEntry, opts) {
      const o = opts || {};
      const clean = sanitizeGoalStation(stationEntry);
      JourneyState.goalStation = clean;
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
    }

    async function clearJourneyGoalStation() {
      JourneyState.goalStation = null;
      JourneyState.corridorData = null;
      JourneyState.corridorPairKey = '';
      JourneyState.goalReached = false;
      const inputEl = document.getElementById('j-goal');
      if (inputEl) inputEl.value = '';
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      saveJourneyDraft();
      renderJourneyBuilderBar();
      if (AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
        renderReachableResults();
      }
    }

    function setJourneyCorridorMode(mode) {
      const next = sanitizeCorridorMode(mode);
      if (JourneyState.corridorMode === next) return;
      JourneyState.corridorMode = next;
      saveJourneyDraft();
      renderJourneyBuilderBar();
      if (AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
        renderReachableResults();
      }
    }

    async function onJourneyGoalPicked() {
      const inputEl = document.getElementById('j-goal');
      const raw = inputEl ? inputEl.value.trim() : '';
      if (!raw) {
        await clearJourneyGoalStation();
        return;
      }
      let st = typeof findStationByInputValue === 'function' ? findStationByInputValue(raw) : null;
      if (!st && typeof resolveStation === 'function') {
        st = await resolveStation(raw);
      }
      if (!st || !st.id) {
        JourneyState.statusMsg = '「' + raw + '」は収録駅マスタに見つかりませんでした。候補から選んでください。';
        JourneyState.statusIsErr = true;
        renderJourneyBuilderBar();
        return;
      }
      if (inputEl) inputEl.value = st.name;
      if (typeof recordStationUsage === 'function') recordStationUsage(st.id, st.name, false);
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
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
                showLineLabel: !isLast
              })
            : '<span class="st-node">' + escapeHtml(leg.to_station_name) + '</span>'
        );
      });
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
            (JourneyState.savedPanelOpen ? '閉じる ▴' : '保存一覧を開く ▾') +
          '</button>' +
        '</div>' +
        drawerHtml;
    }

    function syncGoalBarDom() {
      const goalBar = document.getElementById('journey-goal-bar');
      if (!goalBar) return;
      const hasLegs = Array.isArray(JourneyState.legs) && JourneyState.legs.length > 0;
      const goal = JourneyState.goalStation;
      goalBar.classList.toggle('has-legs', hasLegs);

      const inputEl = document.getElementById('j-goal');
      if (inputEl && document.activeElement !== inputEl) {
        const expected = goal ? goal.name : '';
        if (inputEl.value !== expected) inputEl.value = expected;
      }

      const clearBtn = document.getElementById('btn-j-goal-clear');
      if (clearBtn) clearBtn.classList.toggle('hidden', !goal);

      const modesBox = document.getElementById('journey-corridor-modes');
      if (modesBox) {
        modesBox.classList.toggle('hidden', !goal);
        modesBox.querySelectorAll('[data-corridor-mode]').forEach((btn) => {
          const isAct = btn.getAttribute('data-corridor-mode') === JourneyState.corridorMode;
          btn.classList.toggle('active', isAct);
          btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });
      }

      const metaEl = document.getElementById('journey-goal-meta');
      if (!metaEl) return;
      if (!goal) {
        metaEl.classList.add('hidden');
        metaEl.innerHTML = '';
        return;
      }

      const origin = resolveCurrentOriginForJourney();
      const cd = origin ? getActiveCorridorContextForFrom(origin.id) : null;
      const modeDesc = JourneyState.corridorMode === 'forward'
        ? '🎯 前進のみ（+20%以内・折り返し除外）'
        : (JourneyState.corridorMode === 'detour'
          ? '🔀 回り道あり（+50%以内＋狙い目1手ゴール救済）'
          : '🌐 全駅（制限なし）');

      let projectionHtml = '';
      if (JourneyState.goalReached) {
        projectionHtml = '<span class="journey-direct-diff is-save">🏁 目的駅「' + escapeHtml(goal.name) + '」に到達済み</span>';
      } else if (origin && origin.id === goal.id) {
        projectionHtml = '<span class="journey-direct-diff">発駅と目的駅が同じです（周回扱い）</span>';
      } else if (cd && cd.ok) {
        if (!hasLegs) {
          projectionHtml = '<span>直行目安: <strong>' + escapeHtml(origin.name) + ' → ' + escapeHtml(goal.name) + '</strong>（通し IC <strong>' + cd.direct_fare + '円</strong> / ' + cd.direct_km + 'km）</span>';
        } else {
          const stats = summarizeLegsStats(JourneyState.legs);
          const estTotal = stats.totalFare + Number(cd.direct_fare || 0);
          const first = JourneyState.legs[0];
          const firstToGoalKey = first.from_station_id + '->' + goal.id;
          const fullDirect = JourneyDirectFareCache.get(firstToGoalKey) || null;
          const diffInfo = formatDirectDiffLabel(estTotal, fullDirect, first.from_station_id === goal.id);
          projectionHtml = '<span>着地見込み: 現在 <strong>' + stats.totalFare + '円</strong> ＋ 残り最短 <strong>' + cd.direct_fare + '円</strong> ＝ <strong>' + estTotal + '円</strong>' +
            (diffInfo.text ? ' <span class="journey-direct-diff ' + diffInfo.cls + '">' + escapeHtml(diffInfo.text) + '</span>' : '') +
            '</span>';
        }
      } else if (origin) {
        projectionHtml = '<span>目的駅「' + escapeHtml(goal.name) + '」への経路を計算中...</span>';
      }

      metaEl.classList.remove('hidden');
      metaEl.innerHTML =
        '<span class="corridor-filter-status-pill">' + escapeHtml(modeDesc) + '</span>' +
        projectionHtml;
    }

    function renderJourneyBuilderBar(opts) {
      const bar = document.getElementById('journey-builder-bar');
      if (!bar) return;
      const legsRegion = document.getElementById('journey-legs-region');
      const legs = JourneyState.legs;
      const hasLegs = Array.isArray(legs) && legs.length > 0;
      const isReachableTab = AppState.currentTab === 'reachable';

      if (!hasLegs && !isReachableTab) {
        bar.classList.add('hidden');
        bar.classList.remove('is-editing', 'is-flash', 'is-slim', 'is-goal-reached');
        if (legsRegion) legsRegion.innerHTML = '';
        return;
      }

      bar.classList.remove('hidden');
      bar.classList.toggle('is-slim', !hasLegs);
      syncGoalBarDom();

      if (!hasLegs) {
        bar.classList.remove('is-editing', 'is-goal-reached');
        if (legsRegion) {
          legsRegion.innerHTML = JourneyState.statusMsg
            ? '<div class="journey-status' + (JourneyState.statusIsErr ? ' is-err' : '') + '" style="margin-top:6px;margin-bottom:0;">' + escapeHtml(JourneyState.statusMsg) + '</div>'
            : '';
        }
        return;
      }

      const isEditing = typeof JourneyState.editingLegIndex === 'number'
        && JourneyState.editingLegIndex >= 0
        && JourneyState.editingLegIndex < legs.length;
      if (!isEditing) JourneyState.editingLegIndex = null;

      bar.classList.toggle('is-editing', isEditing);
      bar.classList.toggle('is-goal-reached', Boolean(JourneyState.goalReached && !isEditing));
      if (opts && opts.flash) {
        bar.classList.remove('is-flash');
        void bar.offsetWidth;
        bar.classList.add('is-flash');
      }

      const stats = summarizeLegsStats(legs);
      const firstLeg = legs[0];
      const lastLeg = legs[legs.length - 1];
      const isLoop = firstLeg.from_station_id === lastLeg.to_station_id;
      const hlFare = stats.dominantCount >= 2 ? stats.dominantFare : JourneyState.targetFare;
      const directInfo = formatDirectDiffLabel(stats.totalFare, JourneyState.directFare, isLoop);
      const directDiffHtml = directInfo.text
        ? '<span class="journey-direct-diff ' + directInfo.cls + '">' + escapeHtml(directInfo.text) + '</span>'
        : (legs.length >= 2 ? '<span class="journey-direct-diff">通し運賃を比較中...</span>' : '');
      const sameBadge = stats.dominantCount >= 2 && stats.dominantFare
        ? '<span class="badge badge-combo">🔥 同一運賃 ' + stats.dominantFare + '円×' + stats.dominantCount + '回</span>'
        : '';

      const targetContainer = legsRegion || bar;

      if (JourneyState.collapsed && !isEditing) {
        targetContainer.innerHTML =
          '<div class="journey-compact-line">' +
            '<span class="journey-head-left">' +
              '<span class="journey-title">🧭 手繰り中</span>' +
              '<span><strong>' + escapeHtml(firstLeg.from_station_name) + ' → ' + escapeHtml(lastLeg.to_station_name) + '</strong>（' + legs.length + '区間・計' + stats.totalFare + '円）</span>' +
              directDiffHtml +
            '</span>' +
            '<button type="button" class="journey-collapse-btn" data-journey-action="toggle-collapse">展開 ▾</button>' +
          '</div>';
        return;
      }

      let goalReachedHtml = '';
      if (JourneyState.goalReached && JourneyState.goalStation && !isEditing) {
        goalReachedHtml =
          '<div class="journey-goal-reached-banner">' +
            '<span>🏁 目的駅「' + escapeHtml(JourneyState.goalStation.name) + '」に到達しました！保存や分割比較ができます。</span>' +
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
              '<button type="button" class="journey-btn" data-journey-action="cancel-edit">編集終了</button>' +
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

      targetContainer.innerHTML =
        '<div class="journey-head">' +
          '<div class="journey-head-left">' +
            '<span class="journey-title">🧭 手繰り行程ビルダー</span>' +
            '<span class="journey-current-pill">現在地: ' + escapeHtml(lastLeg.to_station_name) + '（' + legs.length + '区間・途中下車' + stats.stopCount + '回）</span>' +
          '</div>' +
          '<button type="button" class="journey-collapse-btn" data-journey-action="toggle-collapse">畳む ▴</button>' +
        '</div>' +
        '<div class="journey-timeline">' + renderMiniTimelineFromLegs(legs, hlFare, { editable: true, editingLegIndex: JourneyState.editingLegIndex }) + '</div>' +
        '<div class="journey-summary">' +
          '<span>合計: <strong>' + stats.totalFare + '円</strong></span>' +
          directDiffHtml +
          sameBadge +
          '<span style="font-size:0.7rem;color:var(--muted);">※各運賃(✎)タップで途中区間の変更可</span>' +
        '</div>' +
        goalReachedHtml +
        editBannerHtml +
        statusHtml +
        '<div class="journey-actions">' +
          '<button type="button" class="journey-btn primary" data-journey-action="save">★ マイプランに保存</button>' +
          '<button type="button" class="journey-btn" data-journey-action="compare-split">✂️ この発着で分割比較</button>' +
          '<button type="button" class="journey-btn" data-journey-action="undo">↩ 1区間戻す</button>' +
          '<button type="button" class="journey-btn danger" data-journey-action="clear">✕ クリア</button>' +
        '</div>';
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
      const rawVal = (AppState.currentTab === 'split'
        ? ((sFromEl && sFromEl.value) || (rFromEl && rFromEl.value) || '')
        : ((rFromEl && rFromEl.value) || (sFromEl && sFromEl.value) || '')).trim();
      if (rawVal && typeof findStationByInputValue === 'function') {
        const st = findStationByInputValue(rawVal);
        if (st && st.id) return { id: st.id, name: st.name };
      }
      if (AppState.lastReachableFromId) {
        return { id: AppState.lastReachableFromId, name: AppState.lastReachableFromName || AppState.lastReachableFromId };
      }
      return null;
    }

    async function syncReachableOriginForJourney(stationEntry, preferredFare, sourceLabel) {
      if (!stationEntry || !stationEntry.name) return;
      if (AppState.currentTab !== 'reachable' && typeof switchTab === 'function') {
        switchTab('reachable', { skipAutoSync: true });
      }
      const rFromEl = document.getElementById('r-from');
      if (rFromEl) rFromEl.value = stationEntry.name;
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

    function cancelEditingJourneyLeg() {
      JourneyState.editingLegIndex = null;
      JourneyState.statusMsg = '';
      JourneyState.statusIsErr = false;
      renderJourneyBuilderBar();
      if (AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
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
        JourneyState.targetFare = fare;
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
        JourneyState.targetFare = fare;
        JourneyState.directFare = null;
        JourneyState.directFarePairKey = '';
        const tailNow = JourneyState.legs[JourneyState.legs.length - 1];
        JourneyState.goalReached = Boolean(JourneyState.goalStation && tailNow && tailNow.to_station_id === JourneyState.goalStation.id);
        JourneyState.statusMsg = '第' + (editIdx + 1) + '区間を「' + toEntry.name + '」(' + fare + '円) に変更し、重複した次区間を整理しました。';
        JourneyState.statusIsErr = false;
        saveJourneyDraft();
        renderJourneyBuilderBar({ flash: true });
        await refreshJourneyDirectFare();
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
      JourneyState.targetFare = fare;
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
        JourneyState.directFare = null;
        JourneyState.directFarePairKey = '';
        JourneyState.goalReached = reachedGoal;
        JourneyState.collapsed = false;
        JourneyState.statusMsg = reachedGoal
          ? '🏁 目的駅「' + toEntry.name + '」に到達しました！（' + fare + '円）'
          : ('「' + fromOrigin.name + ' → ' + toEntry.name + '」（' + fare + '円）を追加しました。次は ' + toEntry.name + ' 発で選べます。');
        JourneyState.statusIsErr = false;
        saveJourneyDraft();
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
      JourneyState.directFare = null;
      JourneyState.directFarePairKey = '';
      const backFare = JourneyState.legs.length > 0
        ? JourneyState.legs[JourneyState.legs.length - 1].fare
        : popped.fare;
      if (JourneyState.legs.length === 0) JourneyState.targetFare = null;
      else JourneyState.targetFare = backFare;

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

    function clearJourneyDraft() {
      JourneyState.legs = [];
      JourneyState.targetFare = null;
      JourneyState.directFare = null;
      JourneyState.directFarePairKey = '';
      JourneyState.goalReached = false;
      JourneyState.editingLegIndex = null;
      JourneyState.statusMsg = '';
      JourneyState.statusIsErr = false;
      JourneyState.fareSourceNote = '';
      JourneyState.fareSourceIsWarn = false;
      saveJourneyDraft();
      renderJourneyBuilderBar();
      if (JourneyState.goalStation) {
        syncJourneyCorridor();
      } else if (AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
        renderReachableResults();
      }
    }

    function loadPlanIntoJourneyBuilder(legs, opts) {
      const cleanLegs = Array.isArray(legs) ? legs.map(sanitizePlanLeg).filter(Boolean) : [];
      if (cleanLegs.length === 0) return false;
      JourneyState.legs = cleanLegs;
      JourneyState.targetFare = cleanLegs[cleanLegs.length - 1].fare;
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

    async function openJourneyInSplitCompare() {
      if (JourneyState.legs.length === 0) return;
      const first = JourneyState.legs[0];
      const last = JourneyState.legs[JourneyState.legs.length - 1];
      const destId = JourneyState.goalStation ? JourneyState.goalStation.id : last.to_station_id;
      const destName = JourneyState.goalStation ? JourneyState.goalStation.name : last.to_station_name;
      if (first.from_station_id === destId) {
        JourneyState.statusMsg = '発駅と着駅が同じ（周回行程）のため、分割比較ではなくマイプラン保存をご利用ください。';
        JourneyState.statusIsErr = true;
        renderJourneyBuilderBar();
        return;
      }
      const stats = summarizeLegsStats(JourneyState.legs);
      const targetFare = stats.dominantCount >= 2 ? stats.dominantFare : JourneyState.targetFare;
      if (typeof switchTab === 'function') switchTab('split', { skipAutoSync: true });
      const sFromEl = document.getElementById('s-from');
      const sToEl = document.getElementById('s-to');
      if (sFromEl) sFromEl.value = first.from_station_name;
      if (sToEl) sToEl.value = destName;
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
      if (sFromEl) sFromEl.value = route.fromName;
      if (sToEl) sToEl.value = route.toName;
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
        setJourneyCorridorMode(nextMode);
        return;
      }

      const goalClearBtn = targetEl.closest('#btn-j-goal-clear');
      if (goalClearBtn) {
        ev.preventDefault();
        await clearJourneyGoalStation();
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

      const loadJourneyBtn = targetEl.closest('.js-load-split-to-journey');
      if (loadJourneyBtn) {
        ev.preventDefault();
        const sig = loadJourneyBtn.getAttribute('data-cand-sig') || '';
        const rec = AppState.lastSplitRenderedCandidates instanceof Map
          ? AppState.lastSplitRenderedCandidates.get(sig)
          : null;
        if (rec && rec.cand && Array.isArray(rec.cand.legs)) {
          loadPlanIntoJourneyBuilder(rec.cand.legs, {
            directFare: rec.directFare,
            msg: '分割ルートを行程ビルダーに読み込みました。各運賃(✎)から途中変更・続きの手繰り・保存ができます。'
          });
        }
        return;
      }

      const jActBtn = targetEl.closest('[data-journey-action]');
      if (jActBtn) {
        ev.preventDefault();
        const act = jActBtn.getAttribute('data-journey-action') || '';
        if (act === 'undo') await popJourneyHop();
        else if (act === 'clear') clearJourneyDraft();
        else if (act === 'save') await saveCurrentJourneyAsPlan();
        else if (act === 'compare-split') await openJourneyInSplitCompare();
        else if (act === 'continue-past-goal') await continuePastReachedGoal();
        else if (act === 'cancel-edit') cancelEditingJourneyLeg();
        else if (act === 'toggle-collapse') {
          JourneyState.collapsed = !JourneyState.collapsed;
          renderJourneyBuilderBar();
        }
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
        } else if (act === 'load-plan-journey' && rk && pid) {
          const data = loadSavedSplitPlansData();
          const route = data.routes.find((r) => r.routeKey === rk);
          const plan = route && route.plans.find((p) => p.planId === pid);
          if (plan) loadPlanIntoJourneyBuilder(plan.legs, { directFare: plan.directFare });
        }
        return;
      }
    });

    (function initJourneyAndSavedPlans() {
      loadJourneyDraft();
      renderSavedPlansShell();
      renderJourneyBuilderBar();
      if (JourneyState.legs.length >= 2 && JourneyState.directFare === null) {
        refreshJourneyDirectFare();
      }
      const goalInput = document.getElementById('j-goal');
      if (goalInput && typeof goalInput.addEventListener === 'function') {
        goalInput.addEventListener('input', () => {
          if (!goalInput.value.trim() && JourneyState.goalStation) {
            clearJourneyGoalStation();
          }
        });
      }
    })();
`;
