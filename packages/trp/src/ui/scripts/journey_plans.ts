export const JOURNEY_PLANS_SCRIPT = `
    // ===== Phase 1D: マイプラン保存枠管理（3ルート×3プラン） & 1区間ずつ手繰る行程ビルダー =====
    // [FUTURE_RANKING_HOOK:SAVED_PLANS_CAP]
    // RankingUnlockPolicy.getMaxSavedSplitRoutes() / getMaxPlansPerSplitRoute() を参照して上限管理。
    // 将来の貢献ランク昇格で 3x3 -> 5x5 -> 無制限 へ拡張する際、呼び出し元を変えずに解放可能。
    const SAVED_SPLIT_PLANS_STORAGE_KEY = 'trp_saved_split_plans_v1';
    const JOURNEY_DRAFT_STORAGE_KEY = 'trp_journey_draft_v1';

    const JourneyState = {
      legs: [],
      targetFare: null,
      statusMsg: '',
      statusIsErr: false,
      savedPanelOpen: false,
      savedNotice: '',
      savedNoticeIsErr: false,
      busy: false
    };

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
          plans.push({
            planId: String(p.planId || buildPlanSignatureFromLegs(cleanLegs)),
            source: p.source === 'journey' ? 'journey' : 'split',
            savedAt: Number(p.savedAt || Date.now()),
            totalFare: Number.isFinite(Number(p.totalFare)) ? Number(p.totalFare) : stats.totalFare,
            directFare: Number.isFinite(Number(p.directFare)) && Number(p.directFare) > 0 ? Number(p.directFare) : null,
            diffFromDirect: Number.isFinite(Number(p.diffFromDirect)) ? Number(p.diffFromDirect) : null,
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

      const directFareNum = Number(payload && payload.directFare);
      const directFare = Number.isFinite(directFareNum) && directFareNum > 0 ? directFareNum : null;
      const diffFromDirect = directFare !== null ? (stats.totalFare - directFare) : null;

      route.plans.unshift({
        planId,
        source: payload && payload.source === 'journey' ? 'journey' : 'split',
        savedAt: Date.now(),
        totalFare: stats.totalFare,
        directFare,
        diffFromDirect,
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
      const tf = raw && Number.isFinite(Number(raw.targetFare)) && Number(raw.targetFare) > 0
        ? Number(raw.targetFare)
        : null;
      JourneyState.legs = legs;
      JourneyState.targetFare = tf;
      return JourneyState.legs;
    }

    function saveJourneyDraft() {
      if (typeof writeStorageJson === 'function') {
        writeStorageJson(JOURNEY_DRAFT_STORAGE_KEY, {
          legs: JourneyState.legs,
          targetFare: JourneyState.targetFare
        });
      }
    }

    function renderMiniTimelineFromLegs(legs, highlightFare) {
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
        parts.push(
          '<span class="leg-hop">' +
            '<span class="leg-conn" aria-hidden="true"></span>' +
            '<span class="journey-fare-pill' + (isSame ? ' is-same' : '') + '">' + Number(leg.fare) + '円</span>' +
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
            '<p class="saved-plans-empty">保存済みのマイプランはまだありません。分割結果の「☆ 保存」や、逆引きの「＋次へ」で組み立てた行程を最大' + stats.maxRoutes + 'ルート×各' + stats.maxPerRoute + 'プランまで保存・比較できます。</p>' +
          '</div>';
        } else {
          const groupsHtml = data.routes.map((route) => {
            const plansHtml = route.plans.map((p) => {
              const hlFare = p.dominantCount >= 2 ? p.dominantFare : null;
              const srcBadge = p.source === 'journey'
                ? '<span class="saved-plan-source is-journey">🧭 手繰り</span>'
                : '<span class="saved-plan-source">✂️ 分割</span>';
              const diffTxt = p.diffFromDirect != null
                ? ('（' + (p.diffFromDirect === 0 ? '通し同額' : (p.diffFromDirect > 0 ? '+' + p.diffFromDirect + '円' : p.diffFromDirect + '円')) + '）')
                : '';
              const sameTxt = p.dominantCount >= 2 && p.dominantFare
                ? (' / 同一運賃 ' + p.dominantFare + '円×' + p.dominantCount + '回')
                : '';
              return '<div class="saved-plan-card">' +
                '<div class="journey-timeline">' + renderMiniTimelineFromLegs(p.legs, hlFare) + '</div>' +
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

    function renderJourneyBuilderBar() {
      const bar = document.getElementById('journey-builder-bar');
      if (!bar) return;
      const legs = JourneyState.legs;
      if (!Array.isArray(legs) || legs.length === 0) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      bar.classList.remove('hidden');
      const stats = summarizeLegsStats(legs);
      const lastLeg = legs[legs.length - 1];
      const hlFare = stats.dominantCount >= 2 ? stats.dominantFare : JourneyState.targetFare;
      const sameBadge = stats.dominantCount >= 2 && stats.dominantFare
        ? '<span class="badge badge-combo">🔥 同一運賃 ' + stats.dominantFare + '円×' + stats.dominantCount + '回</span>'
        : '';
      const statusHtml = JourneyState.statusMsg
        ? '<div class="journey-status' + (JourneyState.statusIsErr ? ' is-err' : '') + '">' + escapeHtml(JourneyState.statusMsg) + '</div>'
        : '';

      bar.innerHTML =
        '<div class="journey-head">' +
          '<span class="journey-title">🧭 手繰り行程ビルダー</span>' +
          '<span class="journey-current-pill">現在地: ' + escapeHtml(lastLeg.to_station_name) + '（' + legs.length + '区間・途中下車' + stats.stopCount + '回）</span>' +
        '</div>' +
        '<div class="journey-timeline">' + renderMiniTimelineFromLegs(legs, hlFare) + '</div>' +
        '<div class="journey-summary">' +
          '<span>合計: <strong>' + stats.totalFare + '円</strong></span>' +
          sameBadge +
        '</div>' +
        statusHtml +
        '<div class="journey-actions">' +
          '<button type="button" class="journey-btn primary" data-journey-action="save">★ マイプランに保存</button>' +
          '<button type="button" class="journey-btn" data-journey-action="compare-split">✂️ この発着で分割比較</button>' +
          '<button type="button" class="journey-btn" data-journey-action="undo">↩ 1区間戻す</button>' +
          '<button type="button" class="journey-btn danger" data-journey-action="clear">✕ クリア</button>' +
        '</div>';
    }

    async function resolveFareForJourneyHop(fromId, toId, explicitFare) {
      const numExplicit = Number(explicitFare);
      if (Number.isFinite(numExplicit) && numExplicit > 0) return Math.round(numExplicit);
      if (AppState.routeFareStationId === fromId && AppState.routeFareMapByStationId instanceof Map) {
        const hit = Number(AppState.routeFareMapByStationId.get(toId));
        if (Number.isFinite(hit) && hit > 0) return Math.round(hit);
      }
      if (fromId === AppState.lastReachableFromId && Number(AppState.lastReachableFare) > 0) {
        const inLast = Array.isArray(AppState.lastReachableStations)
          && AppState.lastReachableStations.some((s) => String(s.station_id) === String(toId));
        if (inLast) return Math.round(Number(AppState.lastReachableFare));
      }
      if (typeof apiGet === 'function') {
        try {
          const zm = await apiGet('/api/fares/zone-map?from=' + encodeURIComponent(fromId));
          const f = zm && zm.station_fares ? Number(zm.station_fares[toId]) : NaN;
          if (Number.isFinite(f) && f > 0) return Math.round(f);
        } catch (_) {}
      }
      return null;
    }

    function resolveCurrentOriginForJourney() {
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
        JourneyState.statusMsg = '現在地（' + fromOrigin.name + '）と同じ駅は追加できません。';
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

        JourneyState.legs.push({
          from_station_id: fromOrigin.id,
          from_station_name: fromOrigin.name,
          to_station_id: toEntry.id,
          to_station_name: toEntry.name,
          fare,
          line_name: o.lineName ? String(o.lineName) : ''
        });
        if (!JourneyState.targetFare) JourneyState.targetFare = fare;
        JourneyState.statusMsg = '「' + toEntry.name + '」(' + fare + '円) を追加しました。次の駅を引き続き選べます。';
        JourneyState.statusIsErr = false;
        saveJourneyDraft();
        renderJourneyBuilderBar();

        if (o.autoAdvance !== false) {
          if (AppState.currentTab !== 'reachable' && typeof switchTab === 'function') {
            switchTab('reachable', { skipAutoSync: true });
          }
          const rFromEl = document.getElementById('r-from');
          if (rFromEl) rFromEl.value = toEntry.name;
          AppState.routeMapPendingStation = null;
          if (typeof recordStationUsage === 'function') recordStationUsage(toEntry.id, toEntry.name, true);
          if (typeof syncAllAcControls === 'function') syncAllAcControls();
          if (typeof renderRouteMap === 'function') renderRouteMap(true, '.st-stop.selected-from');
          if (typeof syncReachableFares === 'function') {
            await syncReachableFares(true);
            const desiredFare = JourneyState.targetFare || fare;
            const availFares = Array.isArray(AppState.loadedReachableFares) ? AppState.loadedReachableFares : [];
            const hasDesired = availFares.some((f) => Number(typeof f === 'object' ? f.ic_fare : f) === Number(desiredFare));
            if (hasDesired && typeof runReachableSearch === 'function') {
              AppState.selectedReachableFare = desiredFare;
              AppState.routeFareOverlayFare = desiredFare;
              await runReachableSearch(desiredFare);
            } else if (availFares.length > 0) {
              JourneyState.statusMsg = toEntry.name + 'からは ' + desiredFare + '円 区間がないため、下の運賃一覧から次の額面を選んでください。';
              JourneyState.statusIsErr = false;
              renderJourneyBuilderBar();
            }
          }
        }
        return true;
      } finally {
        JourneyState.busy = false;
      }
    }

    async function popJourneyHop() {
      if (JourneyState.legs.length === 0) return;
      const popped = JourneyState.legs.pop();
      if (JourneyState.legs.length === 0) JourneyState.targetFare = null;
      const backName = JourneyState.legs.length > 0
        ? JourneyState.legs[JourneyState.legs.length - 1].to_station_name
        : popped.from_station_name;
      JourneyState.statusMsg = '1区間戻しました（現在地: ' + backName + '）。';
      JourneyState.statusIsErr = false;
      saveJourneyDraft();
      renderJourneyBuilderBar();

      const rFromEl = document.getElementById('r-from');
      if (rFromEl && backName) {
        rFromEl.value = backName;
        if (typeof syncAllAcControls === 'function') syncAllAcControls();
        if (typeof renderRouteMap === 'function') renderRouteMap(true, '.st-stop.selected-from');
        if (typeof syncReachableFares === 'function') await syncReachableFares(true);
      }
    }

    function clearJourneyDraft() {
      JourneyState.legs = [];
      JourneyState.targetFare = null;
      JourneyState.statusMsg = '';
      JourneyState.statusIsErr = false;
      saveJourneyDraft();
      renderJourneyBuilderBar();
    }

    function loadPlanIntoJourneyBuilder(legs, opts) {
      const cleanLegs = Array.isArray(legs) ? legs.map(sanitizePlanLeg).filter(Boolean) : [];
      if (cleanLegs.length === 0) return false;
      const stats = summarizeLegsStats(cleanLegs);
      JourneyState.legs = cleanLegs;
      JourneyState.targetFare = stats.dominantFare || cleanLegs[cleanLegs.length - 1].fare;
      JourneyState.statusMsg = (opts && opts.msg) || '行程ビルダーに読み込みました。このまま続きを手繰ることもできます。';
      JourneyState.statusIsErr = false;
      saveJourneyDraft();
      renderJourneyBuilderBar();
      const bar = document.getElementById('journey-builder-bar');
      if (bar && bar.scrollIntoView) bar.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return true;
    }

    function saveCurrentJourneyAsPlan() {
      if (JourneyState.legs.length === 0) return { ok: false, reason: 'invalid' };
      const res = saveSplitPlanRecord({
        source: 'journey',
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
      if (first.from_station_id === last.to_station_id) {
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
      if (sToEl) sToEl.value = last.to_station_name;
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
            msg: '分割ルートを行程ビルダーに読み込みました。1区間戻す・続きを手繰る・保存が可能です。'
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
        else if (act === 'save') saveCurrentJourneyAsPlan();
        else if (act === 'compare-split') await openJourneyInSplitCompare();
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
          if (plan) loadPlanIntoJourneyBuilder(plan.legs);
        }
        return;
      }
    });

    (function initJourneyAndSavedPlans() {
      loadJourneyDraft();
      renderSavedPlansShell();
      renderJourneyBuilderBar();
    })();
`;
