export const SEARCH_RESULTS_SCRIPT = `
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

    function splitSuicaReasonTokens(raw) {
      const s = String(raw || '').trim();
      if (!s) return [];
      const tokens = [];
      let buf = '';
      let depth = 0;
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch === '（' || ch === '(') {
          depth += 1;
          buf += ch;
        } else if (ch === '）' || ch === ')') {
          depth = Math.max(0, depth - 1);
          buf += ch;
        } else if (depth === 0 && (ch === '・' || ch === '、')) {
          const t = buf.trim();
          if (t) tokens.push(t);
          buf = '';
        } else {
          buf += ch;
        }
      }
      const tail = buf.trim();
      if (tail) tokens.push(tail);
      return tokens;
    }

    function renderSuicaReasonInline(tokens, opts) {
      const o = opts || {};
      const hideGateIcon = Boolean(o.hideGateIcon);
      return tokens.map((tok) => {
        const isGate = /跨ぎ|エリア境界/.test(tok);
        if (isGate && !hideGateIcon) {
          return '<span class="suica-reason-item is-gate" title="IC利用時は境界駅で要・改札出・入（通し紙きっぷ1枚なら不要）">' +
            '<span class="suica-reason-gate-ico" aria-hidden="true">' + TICKET_GATE_ICON_SVG + '</span>' +
            '<span>' + escapeHtml(tok) + '</span></span>';
        }
        return '<span class="suica-reason-item"><span class="suica-reason-dot" aria-hidden="true">•</span><span>' + escapeHtml(tok) + '</span></span>';
      }).join('');
    }

    function suicaBadge(suica) {
      if (!suica) return '';
      if (suica.ok) {
        const areaLabel = formatSuicaAreas(suica.suica_areas);
        return '<span class="badge badge-suica-ok is-ico-badge">' + IC_CARD_ICON_SVG + '<span>Suica可' + (areaLabel ? '・' + escapeHtml(areaLabel) : '') + '</span></span>';
      }
      const kind = classifySuicaDisplayKind(suica);
      const tokens = splitSuicaReasonTokens(formatSuicaReasons(suica));
      if (kind === 'area_cross') {
        const detailTokens = tokens.filter((t) => t !== 'エリア跨ぎ' && t !== '別エリア跨ぎ');
        const inlineHtml = detailTokens.length > 0
          ? '<span class="suica-reason-inline">' + renderSuicaReasonInline(detailTokens, { hideGateIcon: true }) + '</span>'
          : '';
        return '<span class="badge badge-suica-area is-ico-badge is-plan-a" title="IC利用時は境界駅で要・改札出・入（通し紙きっぷ1枚なら不要）">' +
          '<span class="suica-badge-lead">' + TICKET_GATE_ICON_SVG + '<span>エリア跨ぎ</span></span>' +
          inlineHtml +
        '</span>';
      }
      const inlineHtml = tokens.length > 0
        ? '<span class="suica-reason-inline">' + renderSuicaReasonInline(tokens, { hideGateIcon: false }) + '</span>'
        : '';
      return '<span class="badge badge-suica-paper is-ico-badge is-plan-a">' +
        '<span class="suica-badge-lead">' + PAPER_TICKET_ICON_SVG + '<span>紙のきっぷ必要</span></span>' +
        inlineHtml +
      '</span>';
    }

    const FARE_TYPE_ICON_PREF_KEY = 'trp_show_fare_type_icon';
    const LEGACY_IC_ICON_PREF_KEY = 'trp_show_ic_leg_icon';
    let showFareTypeIconState = null;

    function getShowFareTypeIconPref() {
      if (typeof showFareTypeIconState === 'boolean') return showFareTypeIconState;
      let initial = true;
      const v = typeof readStorage === 'function' ? readStorage(FARE_TYPE_ICON_PREF_KEY, null) : null;
      if (v === '0' || v === '1') {
        initial = v === '1';
      } else {
        const legacy = typeof readStorage === 'function' ? readStorage(LEGACY_IC_ICON_PREF_KEY, null) : null;
        if (legacy === '0' || legacy === '1') initial = legacy === '1';
      }
      showFareTypeIconState = initial;
      return showFareTypeIconState;
    }

    function setShowFareTypeIconPref(show) {
      showFareTypeIconState = Boolean(show);
      if (typeof writeStorage === 'function') {
        writeStorage(FARE_TYPE_ICON_PREF_KEY, showFareTypeIconState ? '1' : '0');
      }
    }

    function renderFareTypeToggleButton(opts) {
      const o = opts || {};
      const show = getShowFareTypeIconPref();
      const cls = 'fare-type-toggle-btn js-toggle-fare-type-ico' +
        (o.inBand ? ' is-in-band' : '') +
        (show ? ' is-on' : '');
      const idAttr = o.id ? ' id="' + escapeHtml(o.id) + '"' : '';
      return '<button type="button"' + idAttr + ' class="' + cls + '" aria-pressed="' + (show ? 'true' : 'false') +
        '" title="運賃チップの種別アイコン（IC・きっぷ・改札）の表示を切り替え">' +
        '<span class="fare-type-toggle-lbl">種別アイコン</span>' +
        '<span class="fare-type-toggle-state">' + (show ? 'ON' : 'OFF') + '</span>' +
      '</button>';
    }

    function applyShowFareTypeIconClass(box, show) {
      if (!box) return;
      const isOn = Boolean(show);
      box.classList.toggle('hide-fare-type-ico', !isOn);
      box.querySelectorAll('.js-toggle-fare-type-ico').forEach((btn) => {
        btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
        btn.classList.toggle('is-on', isOn);
        const stEl = btn.querySelector('.fare-type-toggle-state');
        if (stEl) stEl.textContent = isOn ? 'ON' : 'OFF';
      });
    }

    function renderLegFareButton(leg, opts) {
      const o = opts || {};
      const legFlagged = Number(leg.discrepancy_reports || 0) > 0;
      const legVerified = Number(leg.is_verified) === 1;
      const legSuicaNg = Boolean(leg.suica && !leg.suica.ok);
      const legSuicaKind = classifySuicaDisplayKind(leg.suica);
      const legStateCls =
        (leg.is_target_hit ? ' hit' : '') +
        (legFlagged ? ' flagged' : (legVerified ? ' verified' : ' unverified')) +
        (!legSuicaNg ? ' is-ic' : (legSuicaKind === 'area_cross' ? ' area-cross' : ' non-suica')) +
        (o.compact ? ' is-compact' : '');

      let mediaIcoHtml = '';
      if (!legSuicaNg) {
        mediaIcoHtml = '<span class="leg-ico leg-ico-ic" aria-hidden="true">' + IC_CARD_ICON_SVG + '</span>';
      } else if (legSuicaKind === 'area_cross') {
        mediaIcoHtml = '<span class="leg-ico leg-ico-area" aria-hidden="true">' + TICKET_GATE_ICON_SVG + '</span>';
      } else {
        mediaIcoHtml = '<span class="leg-ico leg-ico-paper" aria-hidden="true">' + PAPER_TICKET_ICON_SVG + '</span>';
      }

      const subTagHtml = (legSuicaNg && legSuicaKind === 'over200' && !o.compact)
        ? '<span class="leg-sub-tag">200km超</span>'
        : '';
      const hitHtml = leg.is_target_hit ? '<span class="leg-hit-ico" title="狙い運賃一致">🎯</span>' : '';
      const verifyDotHtml = legFlagged
        ? '<span class="leg-verify-dot ng" aria-label="差異報告あり">⚠</span>'
        : (legVerified
            ? '<span class="leg-verify-dot ok" aria-label="実運賃確認済">✓</span>'
            : '<span class="leg-verify-dot warn" aria-label="未検定">?</span>');

      const legSegHint = legSuicaNg ? formatSuicaSegmentsText(leg.suica) : '';
      const legTitle = legSuicaNg
        ? (formatSuicaReasons(leg.suica) + (legSegHint ? ' / ' + legSegHint : '') + ' / クリックして実運賃を検定')
        : 'クリックしてこの区間の実運賃を検定';

      return '<button type="button" class="leg-arrow leg-arrow-btn' + legStateCls +
        ' js-open-verify" data-from-id="' + escapeHtml(leg.from_station_id) + '" data-to-id="' + escapeHtml(leg.to_station_id) +
        '" title="' + escapeHtml(legTitle) + '">' +
        mediaIcoHtml +
        '<span class="leg-fare-val">' + leg.fare + '円</span>' +
        hitHtml + subTagHtml + verifyDotHtml +
      '</button>';
    }

    function renderVerifyTriggerButton(fromId, toId, isVerified, discrepancyReports, customLabel) {
      const reports = Number(discrepancyReports || 0);
      const cls = reports > 0 ? ' danger' : (Number(isVerified) === 1 ? '' : ' warn');
      const label = customLabel || (reports > 0 ? '差異を確認・検定' : (Number(isVerified) === 1 ? '検定詳細' : '今すぐ検定'));
      return '<button type="button" class="verify-inline-btn' + cls + ' js-open-verify" data-from-id="' +
        escapeHtml(fromId) + '" data-to-id="' + escapeHtml(toId) + '">' + escapeHtml(label) + '</button>';
    }

    // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:REPEAT_STAMP_TRACKER]
    // 同一運賃10回達成の進捗イメージ描画。将来は実乗車ログ・バッジ／称号トラッカーへ発展可能。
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


    let reachableFilterSlideDir = 0;

    function trackReachableRefine(changedFilter) {
      if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
        const fareNum = Math.min(20000, Math.max(0, Number(AppState.lastReachableFare) || 0));
        const resultsEl = document.getElementById('results');
        const cnt = (resultsEl && typeof resultsEl._reachableVisibleCount === 'number' && Number.isFinite(resultsEl._reachableVisibleCount))
          ? Math.min(2000, Math.max(0, Math.trunc(resultsEl._reachableVisibleCount)))
          : 0;
        Telemetry.track('reachable_refine', { changed_filter: changedFilter, fare_yen: fareNum, result_count: cnt });
      }
    }

    function stepReachableLineFilter(box, delta) {
      const order = box && Array.isArray(box._reachableFilterOrder) ? box._reachableFilterOrder : [];
      if (order.length <= 1) return;
      const curIdx = order.findIndex((item) => item.key === AppState.selectedLineFilter);
      const baseIdx = curIdx >= 0 ? curIdx : 0;
      const nextIdx = (baseIdx + (delta >= 0 ? 1 : -1) + order.length) % order.length;
      const nextItem = order[nextIdx];
      if (!nextItem) return;
      const changed = Boolean(AppState.reachableActiveLineOnly) || AppState.selectedLineFilter !== nextItem.key;
      AppState.reachableActiveLineOnly = false;
      AppState.selectedLineFilter = nextItem.key;
      reachableFilterSlideDir = delta >= 0 ? 1 : -1;
      renderReachableResults();
      if (changed) trackReachableRefine('line_only');
      const navEl = box.querySelector('.reachable-filter-nav');
      if (navEl) {
        const rect = navEl.getBoundingClientRect();
        if (rect.top < 8) {
          navEl.scrollIntoView({ behavior: 'auto', block: 'start' });
        }
      }
    }

    function bindReachableSwipe(box) {
      if (!box || box.dataset.reachableSwipeBound === '1') return;
      box.dataset.reachableSwipeBound = '1';
      let lastSwipeAt = 0;
      const sw = {
        active: false,
        cancelled: false,
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
        startTime: 0
      };

      box.addEventListener('click', (ev) => {
        if (Date.now() - lastSwipeAt < 320) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      }, true);

      box.addEventListener('touchstart', (ev) => {
        sw.active = false;
        sw.cancelled = false;
        if (AppState.currentTab !== 'reachable') return;
        const order = box._reachableFilterOrder;
        if (!Array.isArray(order) || order.length <= 1) return;
        if (!ev.touches || ev.touches.length !== 1) return;
        const target = ev.target && ev.target.closest ? ev.target : null;
        if (!target || !target.closest('#reachable-swipe-region, .reachable-filter-nav')) return;
        const t = ev.touches[0];
        const vw = window.innerWidth || document.documentElement.clientWidth || 375;
        if (t.clientX < 28 || t.clientX > vw - 28) return;
        sw.active = true;
        sw.startX = t.clientX;
        sw.startY = t.clientY;
        sw.lastX = t.clientX;
        sw.lastY = t.clientY;
        sw.startTime = Date.now();
      }, { passive: true });

      box.addEventListener('touchmove', (ev) => {
        if (!sw.active || sw.cancelled) return;
        if (!ev.touches || ev.touches.length !== 1) {
          sw.cancelled = true;
          return;
        }
        const t = ev.touches[0];
        sw.lastX = t.clientX;
        sw.lastY = t.clientY;
        const dx = Math.abs(t.clientX - sw.startX);
        const dy = Math.abs(t.clientY - sw.startY);
        if (dy > 24 && dy > dx) {
          sw.cancelled = true;
        }
      }, { passive: true });

      box.addEventListener('touchend', (ev) => {
        if (!sw.active || sw.cancelled) {
          sw.active = false;
          return;
        }
        sw.active = false;
        const t = ev.changedTouches && ev.changedTouches[0];
        const endX = t ? t.clientX : sw.lastX;
        const endY = t ? t.clientY : sw.lastY;
        const dx = endX - sw.startX;
        const dy = endY - sw.startY;
        const dt = Date.now() - sw.startTime;
        if (Math.abs(dx) >= 56 && Math.abs(dx) >= Math.abs(dy) * 1.8 && dt <= 700) {
          lastSwipeAt = Date.now();
          stepReachableLineFilter(box, dx < 0 ? 1 : -1);
        }
      }, { passive: true });

      box.addEventListener('touchcancel', () => {
        sw.active = false;
        sw.cancelled = false;
      }, { passive: true });
    }

    function renderReachableResults() {
      const box = document.getElementById('results');
      box.classList.remove('hidden');

      if (!AppState.lastReachableStations || AppState.lastReachableStations.length === 0) {
        box._reachableFilterOrder = [];
        reachableFilterSlideDir = 0;
        box.innerHTML = '<h3>' + escapeHtml(AppState.lastReachableHeader) + '</h3><p>該当する駅が見つかりませんでした。</p>';
        return;
      }

      const fromId = AppState.lastReachableFromId || '';
      const fromNameShort = cleanDisplayStation(AppState.lastReachableFromName || '');
      const hopMap = computeLineTransferHops(fromId);

      const suicaOkTotal = AppState.lastReachableStations.filter((s) => !s.suica || s.suica.ok).length;
      const nonSuicaTotal = AppState.lastReachableStations.length - suicaOkTotal;
      const suicaBaseStations = AppState.reachableSuicaOnly
        ? AppState.lastReachableStations.filter((s) => !s.suica || s.suica.ok)
        : AppState.lastReachableStations;

      const resultsBoxReset = document.getElementById('results');
      if (resultsBoxReset) resultsBoxReset._reachableVisibleCount = 0;
      const activeCorridor = typeof getActiveCorridorContextForFrom === 'function'
        ? getActiveCorridorContextForFrom(fromId)
        : null;
      const corridorMode = (typeof JourneyState !== 'undefined' && JourneyState.corridorMode)
        ? JourneyState.corridorMode
        : 'all';
      const corridorActive = Boolean(activeCorridor && activeCorridor.ok && corridorMode !== 'all');
      const corridorVisitedIds = typeof getJourneyVisitedStationIds === 'function'
        ? getJourneyVisitedStationIds(false)
        : new Set();
      const corridorPrevId = typeof getJourneyImmediatePrevStationId === 'function'
        ? getJourneyImmediatePrevStationId()
        : '';
      const corridorEvalTargetFare = (typeof JourneyState !== 'undefined' && JourneyState.targetFare != null)
        ? JourneyState.targetFare
        : AppState.lastReachableFare;
      const corridorGoalStation = typeof getActiveGoalStationSafe === 'function'
        ? getActiveGoalStationSafe()
        : ((typeof JourneyState !== 'undefined' && JourneyState.goalStation && JourneyState.goalStation.id)
          ? JourneyState.goalStation
          : null);
      const corridorHasLegs = typeof JourneyState !== 'undefined' && Array.isArray(JourneyState.legs) && JourneyState.legs.length > 0;
      const corridorStartId = corridorHasLegs ? String(JourneyState.legs[0].from_station_id || '') : String(fromId || '');
      const corridorDestId = corridorGoalStation
        ? String(corridorGoalStation.id)
        : (corridorHasLegs ? String(JourneyState.legs[JourneyState.legs.length - 1].to_station_id || '') : '');
      const corridorCanSplitCompare = Boolean(corridorStartId && corridorDestId && corridorStartId !== corridorDestId);
      const corridorCarryViaCount = (corridorCanSplitCompare && corridorHasLegs && typeof getJourneyCarryableViaStations === 'function')
        ? getJourneyCarryableViaStations(corridorStartId, corridorDestId).length
        : 0;
      const buildCorridorHelpButtonsHtml = (opts) => {
        const o = opts || {};
        const btns = [];
        if (corridorHasLegs) {
          btns.push('<button type="button" class="corridor-rescue-btn" data-journey-action="undo">↩ 1区間戻す</button>');
        }
        if (corridorMode === 'forward' && o.detourCount > 0) {
          btns.push('<button type="button" class="corridor-rescue-btn" data-corridor-mode="detour">🔀 回り道あり（' + o.detourCount + '駅）で見る</button>');
        } else if (corridorMode === 'forward' && o.allowDetourWithoutCount) {
          btns.push('<button type="button" class="corridor-rescue-btn" data-corridor-mode="detour">🔀 回り道ありへ緩和</button>');
        }
        if (corridorMode !== 'all') {
          const allLabel = o.allCount != null ? ('🌐 全駅（' + o.allCount + '駅）を見る') : '🌐 全駅へ緩和';
          btns.push('<button type="button" class="corridor-rescue-btn" data-corridor-mode="all">' + allLabel + '</button>');
        }
        if (corridorCanSplitCompare) {
          btns.push('<button type="button" class="corridor-rescue-btn is-split" data-journey-action="compare-split">✂️ 条件を引き継いで分割探索へ</button>');
          if (corridorCarryViaCount > 0) {
            btns.push('<button type="button" class="corridor-rescue-btn" data-journey-action="compare-split-with-via">✂️ 途中駅(' + corridorCarryViaCount + '駅)も必須経由で分割探索</button>');
          }
        }
        return btns.join('');
      };

      let corridorRescueHtml = '';
      let baseStations = suicaBaseStations;
      if (corridorActive && typeof evaluateCorridorCandidate === 'function') {
        const evalOpts = {
          targetFare: corridorEvalTargetFare,
          visitedIds: corridorVisitedIds,
          prevStationId: corridorPrevId
        };
        baseStations = suicaBaseStations.filter((s) =>
          evaluateCorridorCandidate(s.station_id, activeCorridor, corridorMode, evalOpts).pass
        );
        if (baseStations.length === 0 && suicaBaseStations.length > 0) {
          const detourCnt = suicaBaseStations.filter((s) =>
            evaluateCorridorCandidate(s.station_id, activeCorridor, 'detour', evalOpts).pass
          ).length;
          const allCnt = suicaBaseStations.length;
          const goalNameEsc = escapeHtml(JourneyState.goalStation ? JourneyState.goalStation.name : '目的駅');
          const modeLabel = corridorMode === 'forward' ? '🎯 前進のみ' : '🔀 回り道あり';
          corridorRescueHtml =
            '<div class="corridor-empty-rescue">' +
              '<div class="corridor-empty-rescue-title">🏁 目的駅「' + goalNameEsc + '」向け（' + modeLabel + '）では IC ' + escapeHtml(String(AppState.lastReachableFare)) + '円 の該当駅が 0 駅です。</div>' +
              '<div>上の料金プルダウンで別運賃を選ぶか、抽出条件を広げて確認できます。</div>' +
              '<div class="corridor-empty-rescue-btns">' +
                buildCorridorHelpButtonsHtml({ detourCount: detourCnt, allCount: allCnt }) +
              '</div>' +
            '</div>';
        }
      }

      const lineCounts = new Map();
      const shortLineMinHop = new Map();
      const shortLineCapital = new Map();
      // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:UNVERIFIED_HUNT_FILTER]
      // 未検定数・差異報告数の集計。将来の「未検定区間ハンター」抽出・実績カウントに流用可能。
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
      let filterNavHtml = '';
      const filterOrder = [];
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
        filterOrder.push({ key: 'ALL', label: '全路線', count: baseStations.length });
        const chips = [
          '<span class="chip chip-line' + (AppState.selectedLineFilter === 'ALL' ? ' active' : '') + '" data-line="ALL">全路線 (' + baseStations.length + ')</span>'
        ];
        for (const [ln, cnt] of sortedLineChips) {
          filterOrder.push({ key: ln, label: ln, count: cnt });
          const dotColor = getLineColor(ln);
          chips.push(
            '<span class="chip chip-line' + (AppState.selectedLineFilter === ln ? ' active' : '') + '" data-line="' + escapeHtml(ln) + '">' +
            '<span class="line-dot" style="background:' + dotColor + '"></span>' + escapeHtml(ln) + ' (' + cnt + ')</span>'
          );
        }
        filterHtml = '<div class="chips" id="result-line-chips" style="margin-bottom:10px">' + chips.join('') + '</div>';

        const curIdx = Math.max(0, filterOrder.findIndex((item) => item.key === AppState.selectedLineFilter));
        const curItem = filterOrder[curIdx] || filterOrder[0];
        const prevItem = filterOrder[(curIdx - 1 + filterOrder.length) % filterOrder.length];
        const nextItem = filterOrder[(curIdx + 1) % filterOrder.length];
        const dotHtml = curItem.key !== 'ALL'
          ? '<span class="line-dot" style="background:' + getLineColor(curItem.key) + '"></span>'
          : '';
        const __navDotStr = String(dotHtml || '');
        const __navBgPos = __navDotStr.indexOf('background');
        const __navHashPos = __navBgPos >= 0 ? __navDotStr.indexOf('#', __navBgPos) : -1;
        const __navHexM = __navHashPos >= 0 ? __navDotStr.slice(__navHashPos).match(/^#[0-9a-fA-F]{3,8}/) : null;
        const __navStripeColor = __navHexM ? __navHexM[0] : '#0b6e4f';
        filterNavHtml =
          '<div class="reachable-filter-nav" style="--nav-stripe-color:' + __navStripeColor + '" role="group" aria-label="検索結果の路線フィルタを前後に切り替え"><div class="reachable-filter-nav-grid">' +
            '<button type="button" class="reachable-step-btn reachable-step-prev" data-reachable-line-step="-1" title="前: ' + escapeHtml(prevItem.label) + '（' + prevItem.count + '駅）" aria-label="前の路線（' + escapeHtml(prevItem.label) + '）へ">‹ 前</button>' +
            '<span class="reachable-filter-status">' +
              dotHtml +
              '<strong>' + escapeHtml(curItem.label) + '</strong>' +
              '<small>（' + (curIdx + 1) + '/' + filterOrder.length + ' · ' + curItem.count + '駅）</small>' +
              '<span class="reachable-swipe-hint">⇄ 左右スワイプ</span>' +
            '</span>' +
            '<button type="button" class="reachable-step-btn reachable-step-next" data-reachable-line-step="1" title="次: ' + escapeHtml(nextItem.label) + '（' + nextItem.count + '駅）" aria-label="次の路線（' + escapeHtml(nextItem.label) + '）へ">次 ›</button>' +
          '</div></div>';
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
        const suicaKind = classifySuicaDisplayKind(s.suica);
        const suicaSegHint = suicaNg ? formatSuicaSegmentsText(s.suica) : '';
        const suicaTitleAttr = escapeHtml(
          (formatSuicaReasons(s.suica) || 'Suica利用不可') + (suicaSegHint ? ' / ' + suicaSegHint : '')
        );
        const suicaNgHtml = !suicaNg
          ? ''
          : (suicaKind === 'area_cross'
            ? '<span class="ekimei-suica-area" title="' + suicaTitleAttr + '">エリア跨ぎ</span>'
            : (suicaKind === 'over200'
              ? '<span class="ekimei-suica-paper" title="' + suicaTitleAttr + '">200km超</span>'
              : '<span class="ekimei-suica-paper" title="' + suicaTitleAttr + '">きっぷ区間あり</span>'));
        const suicaBoardCls = !suicaNg
          ? ''
          : (' is-suica-ng ' + (suicaKind === 'area_cross' ? 'is-suica-area' : 'is-suica-paper'));
        const xferLines = getStationLines({ station_id: s.station_id }).filter((ln) => ln !== groupLineName);
        const dotsHtml = xferLines.slice(0, 4).map((ln) =>
          '<span class="ekimei-dot" style="background:' + getLineColor(ln) + '" title="乗換: ' + escapeHtml(ln) + '"></span>'
        ).join('');
        const verifyBtn = fromId
          ? renderVerifyTriggerButton(fromId, s.station_id, s.is_verified, s.discrepancy_reports)
          : '';
        const spotIconsHtml = typeof renderStationSpotIconsHtml === 'function'
          ? renderStationSpotIconsHtml(s.station_id, 2)
          : '';
        const stationInfoBtn = '<button type="button" class="ekimei-info-btn js-open-station-info"' +
          ' data-station-id="' + escapeHtml(s.station_id) + '"' +
          ' data-station-name="' + escapeHtml(stName) + '"' +
          ' data-line-name="' + escapeHtml(groupLineName) + '"' +
          ' data-station-role="reachable"' +
          ' title="' + escapeHtml(stName) + 'の駅情報・駅ナカ飲食・必須途中下車を開く">駅情報</button>';
        const isJourneyEditing = typeof JourneyState !== 'undefined' && typeof JourneyState.editingLegIndex === 'number';
        const hasJourneyLegs = typeof JourneyState !== 'undefined' && Array.isArray(JourneyState.legs) && JourneyState.legs.length > 0;
        const isGoalStation = Boolean(
          typeof JourneyState !== 'undefined' &&
          JourneyState.goalStation &&
          String(JourneyState.goalStation.id) === String(s.station_id)
        );
        const hopBtnLabel = isJourneyEditing
          ? '✎ この駅に変更'
          : (isGoalStation ? '🏁 目的駅に到着' : (hasJourneyLegs ? '🧭 行程に追加' : '🧭 行程開始'));
        const hopBtnCls = 'ekimei-hop-btn js-journey-hop' + (isJourneyEditing ? ' is-edit' : (isGoalStation ? ' is-goal' : ''));
        const hopBtnTitle = isJourneyEditing
          ? (stName + 'をこの区間の新しい下車駅に変更する')
          : (stName + 'で途中下車して手繰り行程ビルダーへ追加する');
        const hopBtn = '<button type="button" class="' + hopBtnCls + '"' +
          ' data-station-id="' + escapeHtml(s.station_id) + '"' +
          ' data-station-name="' + escapeHtml(stName) + '"' +
          ' data-fare="' + escapeHtml(String(AppState.lastReachableFare || '')) + '"' +
          ' data-line-name="' + escapeHtml(groupLineName) + '"' +
          ' title="' + escapeHtml(hopBtnTitle) + '">' + hopBtnLabel + '</button>';
        const catText = formatCategoryLabel(s.fare_category);
        const verifiedDateNote = s.verified_at ? ' / 確認日: ' + String(s.verified_at).slice(0, 10) : '';

        const destOrd = orderMap && orderMap.has(String(s.station_id)) ? orderMap.get(String(s.station_id)) : null;
        let dir = 'transfer';
        let sharedLineForDir = '';
        if (fromOrd !== null && destOrd !== null && destOrd !== fromOrd) {
          dir = destOrd < fromOrd ? 'left' : 'right';
        } else if (fromId && fromOrd === null) {
          const fromLines = getStationLines({ station_id: fromId });
          const destLines = getStationLines({ station_id: s.station_id });
          const commonLine = fromLines.find((ln) => destLines.includes(ln));
          if (commonLine) {
            const cMap = getLineStationOrderMap(commonLine);
            const cFrom = cMap && cMap.has(String(fromId)) ? cMap.get(String(fromId)) : null;
            const cDest = cMap && cMap.has(String(s.station_id)) ? cMap.get(String(s.station_id)) : null;
            if (cFrom !== null && cDest !== null && cFrom !== cDest) {
              dir = cDest < cFrom ? 'left' : 'right';
              sharedLineForDir = shortLineName(commonLine);
            }
          }
        }

        let originHtml = '';
        let dirNote = '';
        if (fromNameShort) {
          const baseSuffix = sharedLineForDir ? '（' + sharedLineForDir + '基準）' : '';
          if (dir === 'left') {
            dirNote = ' / ' + fromNameShort + 'より左方面' + baseSuffix;
            originHtml = '<span class="ekimei-origin" title="' + escapeHtml(fromNameShort + 'から左方面（起点側）' + baseSuffix) + '">' +
              '<span class="ekimei-origin-name">' + escapeHtml(fromNameShort) + '</span>' +
            '</span>';
          } else if (dir === 'right') {
            dirNote = ' / ' + fromNameShort + 'より右方面' + baseSuffix;
            originHtml = '<span class="ekimei-origin" title="' + escapeHtml(fromNameShort + 'から右方面（終点側）' + baseSuffix) + '">' +
              '<span class="ekimei-origin-name">' + escapeHtml(fromNameShort) + '</span>' +
            '</span>';
          } else {
            dirNote = ' / ' + fromNameShort + 'から乗換';
            originHtml = '<span class="ekimei-origin is-xfer" title="' + escapeHtml(fromNameShort) + 'から乗換経由">' +
              '<span class="ekimei-origin-name">⇄ ' + escapeHtml(fromNameShort) + '</span>' +
            '</span>';
          }
        }

        let exact2BadgeHtml = '';
        let isExact2Relay = false;
        const curReachFare = Number(AppState.lastReachableFare);
        if (
          activeCorridor &&
          !isGoalStation &&
          !isJourneyEditing &&
          !(typeof JourneyState !== 'undefined' && JourneyState.goalReached) &&
          Number.isFinite(curReachFare) &&
          curReachFare > 0 &&
          typeof isCorridorExact2RelayStation === 'function'
        ) {
          const ex2Match = isCorridorExact2RelayStation(s.station_id, activeCorridor, corridorMode, {
            suicaOnly: Boolean(AppState.reachableSuicaOnly),
            visitedIds: corridorVisitedIds,
            prevStationId: corridorPrevId,
            expectedFare: curReachFare
          });
          if (ex2Match) {
            isExact2Relay = true;
            const goalNm = (corridorGoalStation && corridorGoalStation.name) ? corridorGoalStation.name : '目的駅';
            const diffTxt = ex2Match.diffFromDirect != null
              ? ('・通し比' + (ex2Match.diffFromDirect > 0 ? '+' : '') + ex2Match.diffFromDirect + '円')
              : '';
            exact2BadgeHtml = '<span class="ekimei-exact2-badge" title="' + escapeHtml(stName + 'で途中下車すると、残りの' + goalNm + 'までも同じ IC ' + curReachFare + '円でゴールできます（2分割回収' + diffTxt + '）') + '">🎯 次も' + curReachFare + '円で目的駅</span>';
          }
        }
        const titleText = stName + '（' + groupLineName + dirNote + (kmText ? ' / ' + kmText : '') + (suicaSegHint ? ' / ' + suicaSegHint : '') + ' / ' + verLabel + verifiedDateNote + '）';
        return '<div class="ekimei-board' + (disc ? ' is-discrepancy' : '') + (isExact2Relay ? ' is-exact2-relay' : '') + suicaBoardCls +
          '" style="--line-color:' + groupLineColor + ';" role="button" tabindex="0"' +
          ' data-station-id="' + escapeHtml(s.station_id) + '"' +
          ' data-station-name="' + escapeHtml(stName) + '"' +
          ' data-line-name="' + escapeHtml(groupLineName) + '"' +
          ' title="' + escapeHtml(titleText) + '">' +
          '<div class="ekimei-top">' +
            '<span class="ekimei-top-icons">' +
              spotIconsHtml +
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
              hopBtn +
              stationInfoBtn +
              verifyBtn +
            '</span>' +
          '</div>' +
          (exact2BadgeHtml ? '<div class="ekimei-exact2-row">' + exact2BadgeHtml + '</div>' : '') +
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
          const rankA = capitalLineRank(a);
          const rankB = capitalLineRank(b);
          if (rankA !== rankB) return rankA - rankB;
          return a.localeCompare(b, 'ja');
        })[0];
      };

      let listHtml = '';
      if (filtered.length === 0) {
        listHtml = corridorRescueHtml
          ? corridorRescueHtml
          : '<p class="meta">条件に一致する駅がありません（「すべて」に切り替えると非対応駅も含めて表示されます）。</p>';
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
          const rankA = capitalLineRank(a[0]);
          const rankB = capitalLineRank(b[0]);
          if (rankA !== rankB) return rankA - rankB;
          return b[1].length - a[1].length || a[0].localeCompare(b[0], 'ja');
        });

        const otherLineSet = new Set(sortedGroups.map(([ln]) => ln));
        const hasPulledCrossLineStations = hasPinnedActive && sortedGroups.length > 0 && activeLineStations.some((s) =>
          getStationLines({ station_id: s.station_id }).some((ln) => ln !== activeRouteLine && otherLineSet.has(ln))
        );
        const pullNoteHtml = hasPulledCrossLineStations
          ? '<div class="reachable-pull-note">※表示中路線の乗換駅は先頭に集約</div>'
          : '';

        const orderedGroups = (hasPinnedActive ? [[activeRouteLine, activeLineStations, true]] : [])
          .concat(sortedGroups.map(([ln, sts]) => [ln, sts, false]));

        listHtml = '<div class="reachable-line-groups">' + orderedGroups.map(([lineName, stationsInGroup, isPinnedRouteMap], grpIdx) => {
          const hop = hopMap.has(lineName) ? hopMap.get(lineName) : 99;
          const dotColor = getLineColor(lineName);
          const orderMap = getLineStationOrderMap(lineName);
          const fromOrd = orderMap && fromId && orderMap.has(String(fromId)) ? orderMap.get(String(fromId)) : null;
          const baseSortedStations = ReachableResultsSort.sortArray(stationsInGroup, { orderMap });
          const journeyNotGoalOrEdit = !(typeof JourneyState !== 'undefined' && (JourneyState.goalReached || typeof JourneyState.editingLegIndex === 'number'));
          const goalIdStr = (activeCorridor && corridorGoalStation && corridorGoalStation.id && journeyNotGoalOrEdit)
            ? String(corridorGoalStation.id)
            : '';
          const canPromoteExact2 = Boolean(
            activeCorridor &&
            journeyNotGoalOrEdit &&
            Number(AppState.lastReachableFare) > 0 &&
            typeof isCorridorExact2RelayStation === 'function'
          );
          let sortedStations = baseSortedStations;
          if ((goalIdStr || canPromoteExact2) && baseSortedStations.length > 1) {
            const ex2Ids = new Set();
            if (canPromoteExact2) {
              const ex2EvalOpts = {
                suicaOnly: Boolean(AppState.reachableSuicaOnly),
                visitedIds: corridorVisitedIds,
                prevStationId: corridorPrevId,
                expectedFare: Number(AppState.lastReachableFare)
              };
              for (const st of baseSortedStations) {
                const sidStr = String(st.station_id);
                if (goalIdStr && sidStr === goalIdStr) continue;
                if (isCorridorExact2RelayStation(st.station_id, activeCorridor, corridorMode, ex2EvalOpts)) {
                  ex2Ids.add(sidStr);
                }
              }
            }
            const hasGoalInGroup = Boolean(goalIdStr && baseSortedStations.some((st) => String(st.station_id) === goalIdStr));
            if (hasGoalInGroup || (ex2Ids.size > 0 && ex2Ids.size < baseSortedStations.length)) {
              const goalBucket = [];
              const ex2Bucket = [];
              const restBucket = [];
              for (const st of baseSortedStations) {
                const sidStr = String(st.station_id);
                if (goalIdStr && sidStr === goalIdStr) goalBucket.push(st);
                else if (ex2Ids.has(sidStr)) ex2Bucket.push(st);
                else restBucket.push(st);
              }
              sortedStations = goalBucket.concat(ex2Bucket, restBucket);
            }
          }
          const prioCtx = typeof getPriorityRouteContext === 'function' ? getPriorityRouteContext() : null;
          const isFavRouteLine = Boolean(prioCtx && (prioCtx.allFavSet ? prioCtx.allFavSet.has(lineName) : prioCtx.favSet.has(lineName)));
          const rmBadgeHtml = isPinnedRouteMap
            ? (isFavRouteLine
                ? '<span class="reachable-rm-badge is-fav" title="路線図で表示中かつお気に入り登録済み">' + renderTrainFaceIconHtml(dotColor, '', 'fav') + '<span>表示中＆お気に入り</span></span>'
                : '<span class="reachable-rm-badge">' + renderTrainFaceIconHtml(dotColor) + '<span>路線図で表示中</span></span>')
            : (isFavRouteLine
                ? '<span class="reachable-rm-badge is-fav-only">' + renderTrainFaceIconHtml(dotColor, '', 'fav') + '<span>お気に入り</span></span>'
                : '');
          const onlyToggleHtml = (isPinnedRouteMap && otherStationsCount > 0)
            ? '<button type="button" class="btn-active-line-only' + (activeOnlyMode ? ' active' : '') + '" id="btn-reachable-active-line-only">' +
                (activeOnlyMode ? ('全路線を表示（他' + otherStationsCount + '駅）') : 'この路線のみ表示') +
              '</button>'
            : '';
          const afterActiveNote = (isPinnedRouteMap && grpIdx === 0) ? pullNoteHtml : '';
          return '<section class="reachable-line-group' + (isPinnedRouteMap ? ' is-active-routemap' : '') + '">' +
            '<div class="reachable-line-head">' +
              '<span>' + rmBadgeHtml + '<span class="line-dot" style="background:' + dotColor + ';margin-right:5px;"></span>' + escapeHtml(lineName) + '</span>' +
              '<span class="reachable-line-meta">' + formatHopBadge(hop) + '<span>' + sortedStations.length + '駅</span>' + onlyToggleHtml + '</span>' +
            '</div>' +
            '<div class="ekimei-grid">' +
              sortedStations.map((st) => renderStationItem(st, lineName, dotColor, orderMap, fromOrd)).join('') +
            '</div>' +
          '</section>' + afterActiveNote;
        }).join('') + '</div>';
      }

      const rawHeaderEsc = escapeHtml(AppState.lastReachableHeader);
      const availFares = Array.isArray(AppState.loadedReachableFares)
        ? AppState.loadedReachableFares
            .filter((r) => r && Number(r.ic_fare) > 0 && Number(r.station_count || 0) > 0)
            .slice()
            .sort((a, b) => Number(a.ic_fare) - Number(b.ic_fare))
        : [];
      const curFareNum = Number(AppState.lastReachableFare);
      const curFareIdx = availFares.findIndex((r) => Number(r.ic_fare) === curFareNum);
      const pinnedFareSet = new Set(typeof PinnedFaresFav !== 'undefined' && typeof PinnedFaresFav.getRawItems === 'function'
        ? PinnedFaresFav.getRawItems().map(Number)
        : []);
      const journeyTargetFareNum = typeof JourneyState !== 'undefined' && JourneyState.targetFare != null
        ? Number(JourneyState.targetFare)
        : null;

      const corridorFareCounts = (corridorActive && typeof computeCorridorFareCountMap === 'function')
        ? computeCorridorFareCountMap(activeCorridor, corridorMode, {
            suicaOnly: AppState.reachableSuicaOnly,
            visitedIds: corridorVisitedIds,
            prevStationId: corridorPrevId,
            targetFare: journeyTargetFareNum
          })
        : null;

      let fareControlHtml = '<span class="result-fare-pill">IC ' + escapeHtml(String(AppState.lastReachableFare)) + '円</span>';
      if (AppState.lastReachableFare != null && availFares.length >= 1) {
        const optsHtml = availFares.map((r) => {
          const f = Number(r.ic_fare);
          const cnt = Number(r.station_count || 0);
          const marks = (journeyTargetFareNum === f ? '🧭' : '') + (pinnedFareSet.has(f) ? '★' : '');
          const countPart = corridorFareCounts
            ? ('絞込' + (corridorFareCounts.get(f) || 0) + ' / 全' + cnt + '駅')
            : (cnt + '駅');
          const label = (marks ? marks + ' ' : '') + 'IC ' + f + '円（' + countPart + '）';
          return '<option value="' + f + '"' + (f === curFareNum ? ' selected' : '') + '>' + escapeHtml(label) + '</option>';
        }).join('');
        fareControlHtml =
          '<span class="result-fare-inline-ctl">' +
            '<button type="button" class="result-fare-step-btn" data-reachable-fare-step="-1"' + (curFareIdx <= 0 ? ' disabled' : '') + ' title="一つ安いIC運賃へ">◀</button>' +
            '<select id="reachable-inline-fare-select" class="result-fare-select" aria-label="表示するIC運賃を変更">' + optsHtml + '</select>' +
            '<button type="button" class="result-fare-step-btn" data-reachable-fare-step="1"' + (curFareIdx < 0 || curFareIdx >= availFares.length - 1 ? ' disabled' : '') + ' title="一つ高いIC運賃へ">▶</button>' +
          '</span>';
      }

      const headerHtml = AppState.lastReachableFare != null
        ? rawHeaderEsc.replace(
            'IC ' + escapeHtml(String(AppState.lastReachableFare)) + '円',
            fareControlHtml
          )
        : rawHeaderEsc;

      const fareOriginBannerHtml = (typeof JourneyState !== 'undefined' && JourneyState.fareSourceNote)
        ? '<div class="reachable-fare-origin-banner' + (JourneyState.fareSourceIsWarn ? ' is-warn' : '') + '">' +
            '<span>' + escapeHtml(JourneyState.fareSourceNote) + '</span>' +
          '</div>'
        : '';
      const corridorModeShort = corridorMode === 'forward' ? '前進のみ' : '回り道あり';
      const corridorStatusStripHtml = (corridorActive && corridorGoalStation)
        ? '<div class="corridor-active-strip">' +
            '<span>🎯 <strong>' + escapeHtml(corridorGoalStation.name) + '</strong>方向へ絞り込み中（' + corridorModeShort + ' / 絞込 ' + baseStations.length + '駅・全' + suicaBaseStations.length + '駅）</span>' +
            '<span class="corridor-active-strip-btns">' +
              (corridorMode === 'forward'
                ? '<button type="button" class="corridor-strip-btn" data-corridor-mode="detour">🔀 回り道あり</button>'
                : '') +
              '<button type="button" class="corridor-strip-btn" data-corridor-mode="all">🌐 全駅を表示</button>' +
            '</span>' +
          '</div>'
        : '';
      const isFareSourceWarn = typeof JourneyState !== 'undefined' && Boolean(JourneyState.fareSourceIsWarn);
      const isRemainingBelowTarget = Boolean(
        activeCorridor &&
        activeCorridor.ok &&
        Number(activeCorridor.direct_fare) > 0 &&
        Number(corridorEvalTargetFare) > 0 &&
        Number(activeCorridor.direct_fare) < Number(corridorEvalTargetFare) &&
        !(typeof JourneyState !== 'undefined' && JourneyState.goalReached)
      );
      let corridorHintHelpHtml = '';
      if (!corridorRescueHtml && (isFareSourceWarn || isRemainingBelowTarget)) {
        const hintReasons = [];
        if (isFareSourceWarn) {
          hintReasons.push('この駅から狙い目の同一運賃に一致する区間がありません');
        }
        if (isRemainingBelowTarget && corridorGoalStation) {
          hintReasons.push('「' + corridorGoalStation.name + '」までの残り直行運賃（IC ' + activeCorridor.direct_fare + '円）が狙い目運賃（IC ' + corridorEvalTargetFare + '円）を下回っています');
        }
        const helpBtnsHtml = buildCorridorHelpButtonsHtml({ allowDetourWithoutCount: true });
        if (helpBtnsHtml) {
          corridorHintHelpHtml =
            '<div class="corridor-hint-help">' +
              '<div class="corridor-hint-help-title">💡 手繰り条件の見直しヒント：' + escapeHtml(hintReasons.join('／')) + '</div>' +
              '<div class="corridor-empty-rescue-btns">' + helpBtnsHtml + '</div>' +
            '</div>';
        }
      }

      const reachSortHtml = SortableUI.renderSortSelectHtml(ReachableResultsSort, { ariaLabel: '到達駅の並び順' });
      const slideCls = reachableFilterSlideDir > 0
        ? ' is-slide-next'
        : (reachableFilterSlideDir < 0 ? ' is-slide-prev' : '');
      reachableFilterSlideDir = 0;
      box._reachableFilterOrder = filterOrder;
      box._reachableVisibleCount = Array.isArray(filtered) ? filtered.length : 0;

      box.innerHTML = '<div class="reachable-results-head">' +
          '<h3>' + headerHtml + '</h3>' +
          '<div class="reachable-head-controls">' + reachSortHtml + suicaFilterHtml + '</div>' +
        '</div>' +
        fareOriginBannerHtml +
        corridorStatusStripHtml +
        corridorHintHelpHtml +
        noticeHtml +
        filterHtml +
        filterNavHtml +
        '<div id="reachable-swipe-region" class="reachable-swipe-region' + slideCls + '">' + listHtml + '</div>';

      bindReachableSwipe(box);
      SortableUI.bindSortSelect(box, ReachableResultsSort);
      updateSelectedFareBanner();

      const applyInlineReachableFare = async (nextFare) => {
        const fNum = Number(nextFare);
        if (!Number.isFinite(fNum) || fNum <= 0) return;
        AppState.selectedReachableFare = fNum;
        AppState.routeFareOverlayEnabled = true;
        AppState.routeFareOverlayFare = fNum;
        if (typeof JourneyState !== 'undefined') {
          JourneyState.fareSourceNote = '料金一覧から IC ' + fNum + '円 を選択中';
          JourneyState.fareSourceIsWarn = false;
        }
        if (typeof renderReachableFareChips === 'function') renderReachableFareChips();
        if (typeof renderJourneyFareBar === 'function') renderJourneyFareBar();
        if (typeof renderRouteMap === 'function') renderRouteMap(false);
        await runReachableSearch(fNum);
      };

      const inlineFareSelect = document.getElementById('reachable-inline-fare-select');
      if (inlineFareSelect) {
        inlineFareSelect.addEventListener('change', () => {
          applyInlineReachableFare(inlineFareSelect.value);
        });
      }
      box.querySelectorAll('[data-reachable-fare-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const delta = Number(btn.getAttribute('data-reachable-fare-step')) || 0;
          const nextIdx = curFareIdx + delta;
          if (nextIdx >= 0 && nextIdx < availFares.length) {
            applyInlineReachableFare(availFares[nextIdx].ic_fare);
          }
        });
      });

      box.querySelectorAll('[data-reachable-line-step]').forEach((el) => {
        el.addEventListener('click', () => {
          const delta = Number(el.getAttribute('data-reachable-line-step')) || 0;
          if (delta !== 0) stepReachableLineFilter(box, delta);
        });
      });

      const onlyBtn = document.getElementById('btn-reachable-active-line-only');
      if (onlyBtn) {
        onlyBtn.addEventListener('click', () => {
          AppState.reachableActiveLineOnly = !AppState.reachableActiveLineOnly;
          renderReachableResults();
          trackReachableRefine('line_only');
        });
      }

      document.querySelectorAll('#result-suica-chips [data-suica-only]').forEach((el) => {
        el.addEventListener('click', () => {
          const nextSuicaOnly = el.dataset.suicaOnly === '1';
          const changed = Boolean(AppState.reachableSuicaOnly) !== nextSuicaOnly;
          AppState.reachableSuicaOnly = nextSuicaOnly;
          renderReachableResults();
          if (changed) {
            if (typeof renderJourneyFareBar === 'function') renderJourneyFareBar();
            if (AppState.lineAdvisorOpen && typeof syncLineAdvisorPanel === 'function') {
              syncLineAdvisorPanel();
            }
            trackReachableRefine('suica_only');
          }
        });
      });

      document.querySelectorAll('#result-line-chips .chip').forEach((el) => {
        el.addEventListener('click', () => {
          const nextLine = el.dataset.line || 'ALL';
          const changed = Boolean(AppState.reachableActiveLineOnly) || AppState.selectedLineFilter !== nextLine;
          AppState.reachableActiveLineOnly = false;
          AppState.selectedLineFilter = nextLine;
          renderReachableResults();
          if (changed) trackReachableRefine('line_only');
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
          if (ev.target && ev.target.closest && ev.target.closest('.js-open-verify, .js-open-station-info, .js-journey-hop')) return;
          activateEkimeiBoard(el);
        });
        el.addEventListener('keydown', (ev) => {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          if (ev.target && ev.target.closest && ev.target.closest('.js-open-verify, .js-open-station-info, .js-journey-hop')) return;
          ev.preventDefault();
          activateEkimeiBoard(el);
        });
      });
    }

    let reachableSearchAbortCtrl = null;

    async function runReachableSearch(fareVal) {
      const rFromEl = document.getElementById('r-from');
      if (!rFromEl) return;
      const rawInput = rFromEl.value;
      if (!rawInput.trim() || !fareVal) return;

      if (reachableSearchAbortCtrl) {
        try { reachableSearchAbortCtrl.abort(); } catch (e) {}
        reachableSearchAbortCtrl = null;
      }
      const abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      reachableSearchAbortCtrl = abortCtrl;

      const seq = ++AppState.searchSeq;
      const box = document.getElementById('results');
      box.classList.remove('hidden');
      box.innerHTML = '<p class="meta">到達可能駅を検索中...</p>';

      try {
        const hasSB = typeof StationBinding !== 'undefined' && StationBinding;
        let station = null;
        if (hasSB) {
          const goalCtx = (typeof JourneyState !== 'undefined' && JourneyState && JourneyState.goalStation) ? JourneyState.goalStation : null;
          const rRes = await StationBinding.resolveForInput(rFromEl, {
            rawInput,
            contextStation: goalCtx,
            resolveFallback: resolveStation
          });
          if (seq !== AppState.searchSeq) return;
          if (rRes.status === 'ambiguous') {
            StationBinding.renderDisambigBox(box, '出発駅', rRes.query, rRes.candidates, async (cand) => {
              if (typeof applyReachableOriginStation === 'function') {
                await applyReachableOriginStation(cand, { routeMapMode: 'switch', forceReload: true });
              } else {
                StationBinding.bind(rFromEl, cand);
              }
              const afterFrom = rFromEl ? StationBinding.read(rFromEl) : null;
              if (rFromEl && !String(rFromEl.value || '').trim()) return;
              if (cand && cand.id && afterFrom && String(afterFrom.id) !== String(cand.id)) return;
              runReachableSearch(fareVal);
            });
            return;
          }
          station = rRes.status === 'ok' ? rRes.station : null;
        } else {
          station = await resolveStation(rawInput);
          if (seq !== AppState.searchSeq) return;
        }
        if (!station) {
          box.innerHTML = '<div class="error-banner">「' + escapeHtml(cleanDisplayStation(rawInput)) + '」は収録駅マスタに含まれていません。</div>';
          return;
        }

        const fetchOpts = abortCtrl ? { signal: abortCtrl.signal } : undefined;
        const data = await apiGet('/api/reachable?from=' + encodeURIComponent(station.id) + '&fare=' + encodeURIComponent(fareVal), fetchOpts);
        if (seq !== AppState.searchSeq) return;

        const list = Array.isArray(data.stations) ? data.stations : [];
        const hadPrevReachable = Boolean(AppState.lastReachableFromId);
        const originChanged = station.id !== AppState.lastReachableFromId;
        AppState.lastSearchMode = 'reachable';
        recordStationUsage(station.id, station.name);
        AppState.lastReachableFromId = station.id;
        AppState.lastReachableFromName = station.name;
        AppState.lastReachableFare = fareVal;
        AppState.lastReachableStations = list;
        if (originChanged) {
          AppState.selectedLineFilter = 'ALL';
          AppState.reachableActiveLineOnly = false;
        }

        const fromLine = formatLinesLabel({ station_id: station.id }, 2);
        const fromLabel = fromLine ? station.name + '（' + fromLine + '）' : station.name;
        AppState.lastReachableHeader = fromLabel + '駅から IC ' + fareVal + '円 で到達できる駅（' + list.length + '駅）';
        if (typeof JourneyState !== 'undefined' && JourneyState.goalStation && typeof syncJourneyCorridor === 'function') {
          await syncJourneyCorridor({ fromStation: { id: station.id, name: station.name }, skipRenderResults: true });
          if (seq !== AppState.searchSeq) return;
        } else if (typeof renderJourneyBuilderBar === 'function') {
          renderJourneyBuilderBar();
        }
        renderReachableResults();
        if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
          const fareNum = Number(fareVal);
          const hasGoal = Boolean(typeof JourneyState !== 'undefined' && JourneyState && JourneyState.goalStation);
          const cMode = hasGoal && JourneyState.corridorMode ? JourneyState.corridorMode : 'none';
          const isResearch = Boolean(hadPrevReachable && !originChanged);
          Telemetry.track('reachable_search', {
            fare_yen: fareNum,
            fare_band: Telemetry.toFareBand(fareNum),
            result_count: list.length,
            corridor_mode: cMode,
            has_goal: hasGoal,
            is_research: isResearch,
            suica_only: Boolean(AppState.reachableSuicaOnly),
          });
          if (typeof Telemetry.trackStation === 'function') {
            Telemetry.trackStation({ stationId: station.id, metricType: 'origin_pick' });
            if (hasGoal && JourneyState.goalStation && JourneyState.goalStation.id) {
              Telemetry.trackStation({ stationId: JourneyState.goalStation.id, metricType: 'goal_pick' });
            }
          }
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        if (seq !== AppState.searchSeq) return;
        box.innerHTML = '<div class="error-banner">到達可能駅の検索中にエラーが発生しました: ' + escapeHtml(err.message) + '</div>';
      } finally {
        if (seq === AppState.searchSeq && reachableSearchAbortCtrl === abortCtrl) {
          reachableSearchAbortCtrl = null;
        }
      }
    }

    function formatTimingMinutes(v) {
      if (typeof v !== 'number' || !Number.isFinite(v)) return '-';
      const r = Math.round(v * 10) / 10;
      return (Math.abs(r - Math.round(r)) < 0.05 ? String(Math.round(r)) : r.toFixed(1)) + '分';
    }

    function formatTimeSlotLabel(slot) {
      if (slot === 'morning') return '朝';
      if (slot === 'daytime') return '昼';
      if (slot === 'night') return '夜';
      return '深夜/早朝';
    }

    function getCurrentSplitTargetSignature() {
      const combined = new Set(AppState.selectedTargetFares || []);
      const customEl = document.getElementById('s-target-custom');
      const customRaw = (customEl ? customEl.value : '').trim();
      if (customRaw && typeof parseFareEntries === 'function') {
        const parsed = parseFareEntries(customRaw);
        for (const n of (parsed.nums || [])) combined.add(n);
      }
      return Array.from(combined).sort((a, b) => a - b).join(',');
    }

    function getCurrentSplitMustStopSignature() {
      if (!Array.isArray(AppState.splitMustStops) || AppState.splitMustStops.length === 0) return '';
      return AppState.splitMustStops.map((x) => String(x.id)).sort().join(',');
    }

    function getEffectiveStrictTargetOnly() {
      return Boolean(AppState.splitStrictTargetOnly && getCurrentSplitTargetSignature().length > 0);
    }

    function isSplitQueryDirty() {
      const q = AppState.lastSplitQuery;
      if (!q || AppState.lastSearchMode !== 'split') return false;
      const prevTargetsSig = Array.isArray(q.targets)
        ? q.targets.slice().sort((a, b) => a - b).join(',')
        : '';
      const prevMustSig = Array.isArray(q.mustStopIds)
        ? q.mustStopIds.slice().sort().join(',')
        : '';
      return q.maxStops !== AppState.maxStops
        || q.maxExtra !== AppState.maxExtra
        || q.splitSuicaOnly !== Boolean(AppState.splitSuicaOnly)
        || Boolean(q.allowBacktrack) !== Boolean(AppState.splitAllowBacktrack)
        || Boolean(q.strictTargetOnly) !== getEffectiveStrictTargetOnly()
        || prevTargetsSig !== getCurrentSplitTargetSignature()
        || prevMustSig !== getCurrentSplitMustStopSignature();
    }

    function syncSplitSearchButtonDirty(isDirty, opts) {
      const btn = document.getElementById('btn-s-search');
      if (!btn) return;
      if (!btn.dataset.dirtyPulseBound) {
        btn.dataset.dirtyPulseBound = '1';
        btn.addEventListener('animationend', (ev) => {
          if (ev.animationName === 'splitDirtyBtnPulse') {
            btn.classList.remove('is-dirty-pulse');
          }
        });
      }
      const nextDirty = Boolean(isDirty);
      const wasDirty = btn.classList.contains('is-dirty');
      const shouldPulse = nextDirty && !wasDirty && !(opts && opts.skipPulse);
      btn.classList.toggle('is-dirty', nextDirty);
      btn.textContent = nextDirty ? '変更した条件で再探索' : '分割ルートを探索';
      if (nextDirty) {
        btn.title = '検索条件が変更されています（押すとこの条件で再探索します）';
      } else {
        btn.removeAttribute('title');
      }
      if (shouldPulse) {
        btn.classList.remove('is-dirty-pulse');
        void btn.offsetWidth;
        btn.classList.add('is-dirty-pulse');
      } else if (!nextDirty) {
        btn.classList.remove('is-dirty-pulse');
      }
    }

    function markSplitConditionsDirty() {
      if (AppState.currentTab !== 'split' || AppState.lastSearchMode !== 'split' || !AppState.lastSplitQuery) {
        syncSplitSearchButtonDirty(false);
        return;
      }
      const box = document.getElementById('results');
      if (!box || box.classList.contains('hidden')) {
        syncSplitSearchButtonDirty(false);
        return;
      }
      const dirty = isSplitQueryDirty();
      syncSplitSearchButtonDirty(dirty);
      const existing = box.querySelector('#split-dirty-banner');
      if (dirty) {
        if (existing) return;
        const banner = document.createElement('div');
        banner.id = 'split-dirty-banner';
        banner.className = 'split-dirty-banner';
        banner.setAttribute('role', 'status');
        banner.innerHTML =
          '<span>検索条件が変更されています</span>' +
          '<button type="button" class="split-dirty-btn" id="btn-split-dirty-rerun">この条件で再検索</button>';
        box.insertBefore(banner, box.firstChild);
        const btn = banner.querySelector('#btn-split-dirty-rerun');
        if (btn) btn.addEventListener('click', runSplitSearch);
      } else if (existing) {
        existing.remove();
      }
    }

    function candidateLegSignature(cand) {
      return (cand && Array.isArray(cand.legs) ? cand.legs : [])
        .map((l) => String(l.from_station_id) + '>' + String(l.to_station_id))
        .join('|');
    }

    function renderSplitResults() {
      const box = document.getElementById('results');
      const data = AppState.lastSplitData;
      const fromSt = AppState.lastSplitFromStation;
      const toSt = AppState.lastSplitToStation;
      if (!box || !data || !fromSt || !toSt) return;

      const q = AppState.lastSplitQuery || {
        maxStops: AppState.maxStops,
        maxExtra: AppState.maxExtra,
        splitSuicaOnly: Boolean(AppState.splitSuicaOnly),
        allowBacktrack: Boolean(AppState.splitAllowBacktrack),
        mustStopIds: Array.isArray(AppState.splitMustStops) ? AppState.splitMustStops.map((x) => x.id) : [],
        mustStopNames: Array.isArray(AppState.splitMustStops) ? AppState.splitMustStops.map((x) => x.name) : [],
        invalidCustom: []
      };
      const splitDirty = isSplitQueryDirty();
      syncSplitSearchButtonDirty(splitDirty, { skipPulse: true });
      const dirtyBannerHtml = splitDirty
        ? '<div id="split-dirty-banner" class="split-dirty-banner" role="status">' +
            '<span>検索条件が変更されています</span>' +
            '<button type="button" class="split-dirty-btn" id="btn-split-dirty-rerun">この条件で再検索</button>' +
          '</div>'
        : '';
      const invalidCustomHtml = (q.invalidCustom && q.invalidCustom.length > 0)
        ? '<div class="caution-banner">認識できない運賃指定を除外しました: ' + escapeHtml(q.invalidCustom.join('、')) + '</div>'
        : '';
      const strictActive = Boolean(
        (data.strictTargetOnly || q.strictTargetOnly) &&
        Array.isArray(q.targets) &&
        q.targets.length > 0
      );
      const hints = Array.isArray(data.strictRelaxedHints) ? data.strictRelaxedHints : [];
      const cleanStrictTargets = Array.isArray(q.targets)
        ? Array.from(new Set(q.targets.map(Number).filter((n) => Number.isFinite(n) && n > 0)))
        : [];
      const strictFareText = strictActive ? cleanStrictTargets.map((f) => f + '円').join('・') : '';
      const isSingleStrictTarget = strictActive && cleanStrictTargets.length === 1;
      const strictModeLabel = isSingleStrictTarget ? '同一運賃回収' : '指定運賃のみで構成';
      const hasSplitCandidates = Array.isArray(data.candidates) && data.candidates.length > 0;
      let strictBannerCls = 'split-strict-banner';
      let strictBannerMsg = '';
      if (strictActive) {
        if (hasSplitCandidates) {
          strictBannerCls += ' is-ok';
          strictBannerMsg = '✓ ' + strictModeLabel + ' 成立（全区間が ' + strictFareText + ' に一致 / ' + data.candidates.length + '件）';
        } else if (data.directMatchesTarget) {
          strictBannerCls += ' is-direct';
          strictBannerMsg = 'ℹ 分割での' + strictModeLabel + 'は不成立（直行 ' + data.directFare + '円 が指定運賃に一致）';
        } else {
          strictBannerMsg = '✕ ' + strictModeLabel + ' 不成立（全区間が ' + strictFareText + ' に一致する分割ルートなし）';
        }
      }
      const strictBannerHtml = strictActive
        ? '<div id="split-strict-banner" class="' + strictBannerCls + '" role="status">' +
            '<span>' + escapeHtml(strictBannerMsg) + '</span>' +
            '<button type="button" class="split-dirty-btn" id="btn-relax-strict-mode">通常探索へ緩和して再検索</button>' +
          '</div>'
        : '';
      const bindSplitStrictActions = () => {
        const relaxBtn = box.querySelector('#btn-relax-strict-mode');
        if (relaxBtn) {
          relaxBtn.addEventListener('click', () => {
            AppState.splitStrictTargetOnly = false;
            if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
              Telemetry.track('split_relax', { relax_action: 'disable_strict' });
            }
            if (typeof syncSplitStrictToggleUi === 'function') syncSplitStrictToggleUi();
            runSplitSearch();
          });
        }
        box.querySelectorAll('.js-strict-add-fare').forEach((btn) => {
          btn.addEventListener('click', () => {
            const rawFares = (btn.getAttribute('data-add-fares') || '')
              .split(',')
              .map((v) => Number(v.trim()))
              .filter((n) => Number.isFinite(n) && n > 0);
            if (rawFares.length === 0) return;
            for (const fv of rawFares) {
              if (AppState.selectedTargetFares && typeof AppState.selectedTargetFares.add === 'function') {
                AppState.selectedTargetFares.add(fv);
              }
            }
            if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
              Telemetry.track('split_relax', { relax_action: 'add_target_fare' });
            }
            if (typeof renderSplitPinnedSummary === 'function') renderSplitPinnedSummary();
            runSplitSearch();
          });
        });
      };
      const bindSplitCarryClearViasBtn = () => {
        const clearCarryViasBtn = box.querySelector('#btn-split-carry-clear-vias');
        if (clearCarryViasBtn) {
          clearCarryViasBtn.addEventListener('click', () => {
            AppState.splitMustStops = [];
            AppState.splitCarriedFromJourney = null;
            if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
              Telemetry.track('split_relax', { relax_action: 'clear_vias' });
            }
            if (typeof renderSplitMustStopChips === 'function') renderSplitMustStopChips();
            if (typeof runSplitSearch === 'function') runSplitSearch();
          });
        }
      };
      const carriedJourney = AppState.splitCarriedFromJourney;
      const isCarriedMatch = Boolean(
        carriedJourney &&
        carriedJourney.fromName === fromSt.name &&
        carriedJourney.destName === toSt.name
      );
      const carriedParts = [];
      if (isCarriedMatch && Array.isArray(q.mustStopNames) && q.mustStopNames.length > 0) {
        carriedParts.push('途中下車: ' + q.mustStopNames.join('・'));
      }
      if (isCarriedMatch && carriedJourney.targetFare) {
        carriedParts.push('IC ' + carriedJourney.targetFare + '円');
      }
      const carryBannerHtml = isCarriedMatch
        ? '<div class="split-journey-carry-banner" role="status">' +
            '<span>🧭 手繰り行程の条件を引き継ぎ中' + (carriedParts.length ? '（' + escapeHtml(carriedParts.join(' / ')) + '）' : '') + '</span>' +
            (Array.isArray(q.mustStopNames) && q.mustStopNames.length > 0
              ? '<button type="button" class="split-carry-relax-btn" id="btn-split-carry-clear-vias">途中駅を外して再比較</button>'
              : '') +
          '</div>'
        : '';


      box.classList.remove('hidden');

      if (!data.candidates || data.candidates.length === 0) {
        const hasMust = Array.isArray(q.mustStopNames) && q.mustStopNames.length > 0;
        const mustPrefix = hasMust
          ? '必須途中下車駅（' + escapeHtml(q.mustStopNames.join('・')) + '）を含む'
          : '条件に一致する';
        const extraHint = hasMust
          ? '許容上乗せ額を広げるか、折り返し・往復を含める設定にすると候補が見つかる場合があります。'
          : (q.splitSuicaOnly
              ? '許容上乗せ額を広げるか、Suicaフィルタを「すべて表示」に切り替えると候補が増えます。'
              : '許容上乗せ額を広げると候補が増えます。');
        let hintsHtml = '';
        if (strictActive && hints.length > 0) {
          hintsHtml =
            '<div class="split-strict-hints" id="split-strict-hints">' +
              '<div class="split-strict-hints-title">惜しい候補（1区間のみ指定外の運賃を含むルート）</div>' +
              hints.slice(0, 3).map((h) => {
                const routeTxt = (h.legs || []).map((l) => {
                  const mark = l.is_target_hit ? '🎯' : '・';
                  return escapeHtml(l.from_station_name) + '→' + escapeHtml(l.to_station_name) + '(' + mark + l.fare + '円)';
                }).join(' / ');
                const nonTargets = Array.isArray(h.non_target_fares)
                  ? Array.from(new Set(h.non_target_fares.filter((n) => Number.isFinite(Number(n)) && Number(n) > 0)))
                  : [];
                const diffStr = h.diff_from_direct === 0
                  ? '通し同額'
                  : (h.diff_from_direct > 0 ? '+' + h.diff_from_direct + '円' : h.diff_from_direct + '円');
                const addBtnHtml = nonTargets.length > 0
                  ? '<button type="button" class="split-strict-add-btn js-strict-add-fare" data-add-fares="' + escapeHtml(nonTargets.join(',')) + '">' +
                      escapeHtml(nonTargets.map((f) => f + '円').join('・')) + 'も指定に追加して再検索</button>'
                  : '';
                return '<div class="split-strict-hint-item">' +
                  '<div class="split-strict-hint-route">' + routeTxt + '</div>' +
                  '<div class="split-strict-hint-meta">' +
                    '<span>合計 ' + h.total_split_fare + '円（' + diffStr + ' / ロス約' + h.total_overhead_minutes_current + '分）</span>' +
                    addBtnHtml +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>';
        }
        box.innerHTML = dirtyBannerHtml + carryBannerHtml + strictBannerHtml + invalidCustomHtml +
          '<p>' + mustPrefix + '分割ルートが見つかりませんでした（' + extraHint + '）。</p>' + hintsHtml;
        const rerunBtn = box.querySelector('#btn-split-dirty-rerun');
        if (rerunBtn) rerunBtn.addEventListener('click', runSplitSearch);
        bindSplitStrictActions();
        bindSplitCarryClearViasBtn();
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
      const mustStopLabel = (Array.isArray(q.mustStopNames) && q.mustStopNames.length > 0)
        ? ' / 必須途中下車: ' + escapeHtml(q.mustStopNames.join('・'))
        : '';
      const suicaModeLabel = (q.splitSuicaOnly ? ' / Suica可のみ' : '') + (q.allowBacktrack ? ' / 往復含む' : '') + mustStopLabel;
      const mustStopIdSet = new Set(Array.isArray(q.mustStopIds) ? q.mustStopIds : []);
      const directRouteBarHtml = (data.directSuica && !data.directSuica.ok)
        ? renderSuicaRouteBar(data.directSuica, {
            compact: true,
            label: '通し経路のIC・きっぷ区間',
            splitHint: false,
            showNote: true
          })
        : '';
      const directKind = (data.directSuica && data.directSuica.ok === false)
        ? classifySuicaDisplayKind(data.directSuica)
        : 'ic';
      const directTicketCls = directKind === 'ic'
        ? 'is-ic'
        : (directKind === 'area_cross' ? 'is-area' : 'is-paper');
      const directTicketIcon = directKind === 'ic'
        ? IC_CARD_ICON_SVG
        : (directKind === 'area_cross' ? TICKET_GATE_ICON_SVG : PAPER_TICKET_ICON_SVG);
      const directAreaLbl = (data.directSuica && data.directSuica.ok)
        ? formatSuicaAreas(data.directSuica.suica_areas)
        : '';
      const directStatusText = directKind === 'ic'
        ? ('Suica可' + (directAreaLbl ? '・' + directAreaLbl : ''))
        : (directKind === 'area_cross' ? 'エリア跨ぎ' : '紙きっぷ必要');
      const directFareShortLabel = directKind === 'ic' ? '通しIC' : '通し';

      let directReasonRowHtml = '';
      if (data.directSuica && data.directSuica.ok === false) {
        const rawTokens = splitSuicaReasonTokens(formatSuicaReasons(data.directSuica));
        const reasonTokens = directKind === 'area_cross'
          ? rawTokens.filter((t) => t !== 'エリア跨ぎ' && t !== '別エリア跨ぎ')
          : rawTokens;
        if (reasonTokens.length > 0) {
          directReasonRowHtml =
            '<div class="split-direct-reason-row ' + directTicketCls + '">' +
              '<span class="split-direct-reason-lbl">理由:</span>' +
              '<span class="suica-reason-inline">' +
                renderSuicaReasonInline(reasonTokens, { hideGateIcon: directKind === 'area_cross' }) +
              '</span>' +
            '</div>';
        }
      }

      const header = data.directFare
        ? '<div class="split-direct-sticky" role="region" aria-label="基準となる通し運賃">' +
            '<div class="split-direct-ticket ' + directTicketCls + '">' +
              '<div class="split-direct-sticky-main">' +
                '<span class="split-direct-status">' + directTicketIcon + '<span>' + escapeHtml(directStatusText) + '</span></span>' +
                '<span class="split-direct-core">' +
                  '<span class="split-direct-route">' + escapeHtml(fromSt.name) + '→' + escapeHtml(toSt.name) + '</span>' +
                  '<span class="split-direct-price">' + directFareShortLabel + ' <strong>' + data.directFare + '円</strong></span>' +
                  directBadge +
                '</span>' +
              '</div>' +
              '<div class="split-direct-sticky-act">' + directBtn + '</div>' +
            '</div>' +
          '</div>' +
          directReasonRowHtml +
          '<div class="split-direct-meta-row">' +
            '<p class="meta split-direct-submeta">（最大' + q.maxStops + '回途中下車 / 上乗せ許容 +' + q.maxExtra + '円まで' + suicaModeLabel + directKm + revLabel + '）</p>' +
            renderFareTypeToggleButton({ id: 'btn-toggle-fare-type-ico', inBand: false }) +
          '</div>' +
          directRouteBarHtml
        : '';

      // 選択中のソート条件で並べ替えてから同額ルートを集約（差異報告有無も分離）
      const sortedCandidates = SplitResultsSort.sortArray(data.candidates);
      const swapMap = AppState.lastSplitAltSwapMap instanceof Map ? AppState.lastSplitAltSwapMap : new Map();

      const groupedMap = new Map();
      for (const cand of sortedCandidates) {
        const fareSeq = (cand.legs || []).map((l) => l.fare).join('-');
        const candDisc = Boolean(cand.has_discrepancy || (cand.legs || []).some((l) => Number(l.discrepancy_reports || 0) > 0));
        const key = [
          cand.stop_count,
          fareSeq,
          cand.total_split_fare,
          cand.target_hits,
          cand.all_suica_ok ? 1 : 0,
          cand.unverified_count || 0,
          candDisc ? 1 : 0,
          cand.is_backtrack ? 1 : 0
        ].join('|');
        let g = groupedMap.get(key);
        if (!g) {
          g = { key, members: [cand] };
          groupedMap.set(key, g);
        } else {
          g.members.push(cand);
        }
      }
      const groupedList = Array.from(groupedMap.values()).map((g) => {
        const preferredSig = swapMap.get(g.key);
        let repIdx = 0;
        if (preferredSig) {
          const found = g.members.findIndex((m) => candidateLegSignature(m) === preferredSig);
          if (found >= 0) repIdx = found;
        }
        const representative = g.members[repIdx];
        const alternatives = g.members.filter((_, i) => i !== repIdx);
        return { key: g.key, representative, alternatives };
      });
      const sortSelectHtml = SortableUI.renderSortSelectHtml(SplitResultsSort, { ariaLabel: '分割ルートの並び順' });
      AppState.lastSplitRenderedCandidates = new Map();
      const monthlyFareCounts = getMonthlyFareCounts();

      box.innerHTML =
        dirtyBannerHtml + carryBannerHtml + strictBannerHtml +
        invalidCustomHtml +
        '<div class="split-results-head">' +
          '<h3>途中下車・多段分割候補（' + groupedList.length + '案 / 元' + data.candidates.length + '件）</h3>' +
          '<div class="trp-sort-toolbar"><span>並び順:</span>' + sortSelectHtml + '</div>' +
        '</div>' +
        header +
        groupedList.map((grp) => {
          const c = grp.representative;
          const badges = [];
          if (c.is_backtrack) {
            badges.push('<span class="badge badge-backtrack">🔄 折り返し・往復</span>');
          }
          const targetSetForBadge = new Set(
            (Array.isArray(q.targets) ? q.targets : [])
              .map(Number)
              .filter((n) => Number.isFinite(n) && n > 0)
          );
          const legArrForBadge = Array.isArray(c.legs) ? c.legs : [];
          const allLegsMatchTarget = !strictActive &&
            targetSetForBadge.size > 0 &&
            legArrForBadge.length >= 2 &&
            legArrForBadge.every((lg) => targetSetForBadge.has(Number(lg.fare)));
          if (allLegsMatchTarget) {
            if (targetSetForBadge.size === 1) {
              badges.push('<span class="badge badge-hit">🎯 同一運賃回収（全' + legArrForBadge.length + '区間一致）</span>');
            } else {
              badges.push('<span class="badge badge-hit">🎯 指定運賃のみで構成（全' + legArrForBadge.length + '区間一致）</span>');
            }
          } else if (c.target_hits >= 2) {
            badges.push('<span class="badge badge-hit">🎯 指定運賃 ×' + c.target_hits + '回回収</span>');
          } else if (c.target_hits === 1) {
            badges.push('<span class="badge badge-hit">🎯 指定運賃一致</span>');
          }
          if (c.dominant_same_count >= 2 && c.dominant_same_fare) {
            badges.push('<span class="badge badge-combo">🔥 同一運賃 ' + c.dominant_same_fare + '円×' + c.dominant_same_count + '回</span>');
          }
          const repeatBenefit = evaluateRepeatBenefit(c, data.directFare, monthlyFareCounts);
          if (repeatBenefit.hasConfirmed) {
            if (repeatBenefit.confirmedNetDiff < 0) {
              badges.push('<span class="badge badge-save">確定還元込 実質 ' + Math.abs(repeatBenefit.confirmedNetDiff) + '円おトク</span>');
            } else {
              badges.push('<span class="badge badge-save">確定還元 +' + repeatBenefit.confirmedPoints + 'pt</span>');
            }
          } else if (repeatBenefit.potentialPoints > 0 && repeatBenefit.potentialNetDiff < 0) {
            badges.push('<span class="badge badge-save">月10回達成時 実質 ' + Math.abs(repeatBenefit.potentialNetDiff) + '円おトク</span>');
          }
          if (repeatBenefit.reachesTenFares.length > 0) {
            const r10 = repeatBenefit.reachesTenFares.map((x) => x.fare + '円').join('・');
            badges.push('<span class="badge badge-hit">🎉 今回で10回達成（' + escapeHtml(r10) + '）</span>');
          } else if (repeatBenefit.nearTenFares.length > 0) {
            const n10 = repeatBenefit.nearTenFares.map((x) => x.fare + '円あと' + x.remain + '回').join('・');
            badges.push('<span class="badge badge-combo">🔥 10回リーチ（' + escapeHtml(n10) + '）</span>');
          }

          const unverifiedCount = typeof c.unverified_count === 'number'
            ? c.unverified_count
            : c.legs.filter((l) => Number(l.is_verified) !== 1).length;
          const hasDiscrepancy = Boolean(c.has_discrepancy || c.legs.some((l) => Number(l.discrepancy_reports || 0) > 0));

          let bandKindCls = 'is-ic';
          let bandIconSvg = IC_CARD_ICON_SVG;
          let bandTitleText = '全区間Suica可';
          let bandReasonChipsHtml = '';
          if (c.all_suica_ok === false) {
            const ngParts = [];
            const hasNon = Number(c.non_suica_leg_count || 0) > 0;
            const hasCross = Number(c.suica_area_cross_leg_count || 0) > 0;
            const hasOver200 = c.legs.some((l) => l.suica && l.suica.exceeds_200km);
            if (hasNon) ngParts.push('非対応 ' + c.non_suica_leg_count + '区間');
            if (hasCross) ngParts.push('エリア跨ぎ ' + c.suica_area_cross_leg_count + '区間');
            if (hasOver200) ngParts.push('200km超あり');
            const isAreaOnly = !hasNon && !hasOver200 && hasCross;
            bandKindCls = isAreaOnly ? 'is-area' : 'is-paper';
            bandIconSvg = isAreaOnly ? TICKET_GATE_ICON_SVG : PAPER_TICKET_ICON_SVG;
            bandTitleText = isAreaOnly ? 'エリア跨ぎ区間あり' : '紙のきっぷ区間あり';
            if (ngParts.length > 0) {
              bandReasonChipsHtml = '<span class="suica-reason-inline">' +
                renderSuicaReasonInline(ngParts, { hideGateIcon: isAreaOnly }) +
                '</span>';
            }
          }
          const cashDiff = Number(c.diff_from_direct || 0);
          const diffPillCls = cashDiff < 0 ? 'is-cheaper' : (cashDiff === 0 ? 'is-same' : 'is-higher');
          const diffPillText = cashDiff < 0
            ? (Math.abs(cashDiff) + '円安')
            : (cashDiff === 0 ? '通しと同額' : ('+' + cashDiff + '円'));
          const splitTitleBandHtml =
            '<div class="split-card-band ' + bandKindCls + '">' +
              '<span class="split-band-kind">' +
                '<span class="split-band-lead">' + bandIconSvg + '<span>' + escapeHtml(bandTitleText) + '</span></span>' +
                bandReasonChipsHtml +
              '</span>' +
              '<span class="split-band-right">' +
                renderFareTypeToggleButton({ inBand: true }) +
                '<span class="split-band-diff ' + diffPillCls + '" title="通し運賃との支払運賃差額">' + escapeHtml(diffPillText) + '</span>' +
              '</span>' +
            '</div>';

          if (hasDiscrepancy) {
            badges.push('<span class="badge badge-danger">⚠ 差異報告区間あり</span>');
          } else if (unverifiedCount === 0) {
            badges.push('<span class="badge badge-ok">✓ 全区間 実運賃確認済</span>');
          } else {
            badges.push('<span class="badge badge-warn">未検定区間あり (' + unverifiedCount + '/' + c.legs.length + ')</span>');
          }

          const fallbackMustIds = typeof getSplitMustStopIds === 'function'
            ? getSplitMustStopIds()
            : (Array.isArray(AppState.splitMustStops)
                ? AppState.splitMustStops.map((x) => (x && typeof x === 'object' ? x.id : x)).filter(Boolean)
                : []);
          const resolvedMustStopIds = Array.isArray(data && data.mustStopIds)
            ? data.mustStopIds
            : fallbackMustIds;
          const timelineMustIdSet = new Set(resolvedMustStopIds);
          const timelineParts = [];
          c.legs.forEach((leg, idx) => {
            if (idx === 0) {
              timelineParts.push(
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
            timelineParts.push(
              '<span class="leg-hop">' +
                '<span class="leg-conn" aria-hidden="true"></span>' +
                renderLegFareButton(leg, { compact: false }) +
                '<span class="leg-conn is-arrow" aria-hidden="true"></span>' +
              '</span>'
            );
            const isLast = idx === c.legs.length - 1;
            if (isLast) {
              timelineParts.push(
                typeof renderStationSignMiniHtml === 'function'
                  ? renderStationSignMiniHtml({
                      stationId: leg.to_station_id,
                      stationName: leg.to_station_name,
                      role: 'to',
                      showLineLabel: false
                    })
                  : '<span class="st-node">' + escapeHtml(leg.to_station_name) + '</span>'
              );
            } else {
              const viaLine = formatLinesLabel({ station_id: leg.to_station_id }, 1);
              const viaColor = getPrimaryLineColor({ station_id: leg.to_station_id });
              const viaRole = timelineMustIdSet.has(String(leg.to_station_id)) ? 'must' : 'via';
              timelineParts.push(
                typeof renderStationSignMiniHtml === 'function'
                  ? renderStationSignMiniHtml({
                      stationId: leg.to_station_id,
                      stationName: leg.to_station_name,
                      role: viaRole,
                      telemetryContext: viaRole === 'via' ? 'split_candidate' : 'via',
                      lineName: viaLine,
                      lineColor: viaColor,
                      showLineLabel: true
                    })
                  : '<span class="st-via"><span class="line-dot" style="background:' + viaColor + '; margin-right:3px;"></span>' + escapeHtml(leg.to_station_name) + (viaLine ? ' <small>(' + escapeHtml(viaLine) + ')</small>' : '') + '</span>'
              );
            }
          });

          const diffStr = c.diff_from_direct === 0
            ? '通し同額'
            : (c.diff_from_direct > 0 ? '+' + c.diff_from_direct + '円' : c.diff_from_direct + '円');

          const earnedCount = c.target_hits > 0 ? c.target_hits : (c.dominant_same_count >= 2 ? c.dominant_same_count : 1);
          const kmText = typeof c.total_operating_km === 'number' && c.total_operating_km > 0
            ? (' / 営業 ' + c.total_operating_km + 'km' + (typeof c.detour_km === 'number' && c.detour_km >= 0.5 ? '（遠回り +' + c.detour_km + 'km）' : ''))
            : '';
          const reentryText = (typeof c.total_reentry_minutes === 'number' && c.total_reentry_minutes > 0
            ? ' / 改札タッチ目安 約' + c.total_reentry_minutes + '分'
            : '') + kmText;

          let timingHtml = '';
          if (c.transfer_timing) {
            const tt = c.transfer_timing;
            const slotLabel = formatTimeSlotLabel(tt.current_slot);
            const dayLabel = tt.day_type === 'holiday' ? '土休日' : '平日';
            const srcLabel = tt.source === 'ntf_timetable'
              ? 'NTF時刻表'
              : (tt.source === 'mixed' ? '時刻表+路線推定' : '路線間隔推定');
            const srcCls = tt.source === 'ntf_timetable' ? ' is-timetable' : '';
            timingHtml =
              '<div class="split-timing-box">' +
                '<span class="split-timing-now">⏱ 今(' + dayLabel + '・' + slotLabel + '): ロス約' +
                  formatTimingMinutes(tt.total_overhead_minutes.current) +
                  '（改札' + tt.reentry_minutes + '分＋待ち約' + formatTimingMinutes(tt.wait_minutes.current) + '）</span>' +
                '<span class="split-timing-slots">朝 ' + formatTimingMinutes(tt.total_overhead_minutes.morning) +
                  ' / 昼 ' + formatTimingMinutes(tt.total_overhead_minutes.daytime) +
                  ' / 夜 ' + formatTimingMinutes(tt.total_overhead_minutes.night) +
                  '（平均 ' + formatTimingMinutes(tt.total_overhead_minutes.avg_all_day) + '）</span>' +
                '<span class="split-timing-src' + srcCls + '">' + srcLabel + '</span>' +
              '</div>';
          }

          let suicaBreakdownHtml = '';
          if (c.all_suica_ok === false) {
            const nonOkLegs = (c.legs || []).filter((l) => l.suica && !l.suica.ok);
            const barItems = nonOkLegs.map((l) => {
              const lKind = classifySuicaDisplayKind(l.suica);
              return renderSuicaRouteBar(l.suica, {
                compact: true,
                showNote: false,
                label: l.from_station_name + ' 〜 ' + l.to_station_name + ' のきっぷ内訳',
                accentKind: lKind === 'area_cross' ? 'area' : 'paper',
                headRightHtml: renderLegFareButton(l, { compact: true })
              });
            }).join('');
            suicaBreakdownHtml =
              '<div class="ic-legs-breakdown">' +
                barItems +
                '<div class="ic-route-note">※買い方: <strong>① 境界駅で改札出・入</strong>して区間きっぷを使う ／ <strong>② 発〜着の通し紙きっぷ1枚</strong>（指定席券売機・みどりの窓口等）。<strong>通し紙きっぷの方が安い場合があります。</strong></div>' +
              '</div>';
          }

          let routeNotice = '';
          if (hasDiscrepancy) {
            routeNotice += '<div class="caution-banner danger">⚠ 差異報告が出ている区間を含みます。上の「⚠」付き運賃をタップして実運賃を確認してください。</div>';
          } else if (unverifiedCount > 0) {
            routeNotice += '<div class="caution-banner">未検定区間（?）を含むため改札額と差が出る可能性があります。各運賃をタップすると公式照合・検定できます。</div>';
          }

          let repeatSummaryHtml = '';
          if (repeatBenefit.hasConfirmed) {
            repeatSummaryHtml =
              (repeatBenefit.stampCount > 0 ? renderStampCard(repeatBenefit.stampCount) : '') +
              '<div class="meta split-repeat-note is-confirmed">今月記録ベースの確定還元込: 実質<strong>' + repeatBenefit.confirmedNetFare + '円</strong>（今回確定 +' + repeatBenefit.confirmedPoints + 'pt相当）</div>';
          } else if (repeatBenefit.potentialPoints > 0) {
            repeatSummaryHtml =
              (repeatBenefit.stampCount > 0 ? renderStampCard(repeatBenefit.stampCount) : '') +
              '<div class="meta split-repeat-note">月10回達成時の実質目安: 約<strong>' + repeatBenefit.potentialNetFare + '円</strong>（還元見込 約' + repeatBenefit.potentialPoints + '円・月10回未満は0円）</div>';
          }

          const candSig = candidateLegSignature(c);
          const routeKey = String(fromSt.id) + '->' + String(toSt.id);
          AppState.lastSplitRenderedCandidates.set(candSig, {
            cand: c,
            fromId: fromSt.id,
            fromName: fromSt.name,
            toId: toSt.id,
            toName: toSt.name,
            directFare: data.directFare,
            targetFares: Array.from(AppState.selectedTargetFares || []),
            mustStopIds: resolvedMustStopIds.slice()
          });
          const isSavedCand = typeof isSplitPlanSaved === 'function' && isSplitPlanSaved(routeKey, candSig);
          const nonSuicaCnt = Math.max(0, (Array.isArray(c.legs) ? c.legs.length : 0) - repeatBenefit.suicaLegCount);
          const repeatBtnNote = nonSuicaCnt > 0
            ? ('（Suica対象区間のみ反映・対象外' + nonSuicaCnt + '区間は除外）')
            : '（今月の乗車回数へワンタップ反映）';
          const splitRepeatBtnsHtml = repeatBenefit.suicaLegCount > 0
            ? '<button type="button" class="split-plan-repeat-btn js-record-split-repeat" data-cand-sig="' + escapeHtml(candSig) + '" data-repeat-mult="1" title="片道分を記録' + repeatBtnNote + '">🚃 片道記録</button>' +
              '<button type="button" class="split-plan-repeat-btn is-roundtrip js-record-split-repeat" data-cand-sig="' + escapeHtml(candSig) + '" data-repeat-mult="2" title="往復分を記録' + repeatBtnNote + '">🔁 往復記録</button>'
            : '';
          const splitCardActionsHtml =
            '<div class="split-card-actions">' +
              '<button type="button" class="split-plan-save-btn js-save-split-plan' + (isSavedCand ? ' is-saved' : '') + '" data-cand-sig="' + escapeHtml(candSig) + '">' +
                (isSavedCand ? '★ 保存済（解除）' : '☆ マイプランに保存') +
              '</button>' +
              '<button type="button" class="split-plan-journey-btn js-load-split-to-journey" data-cand-sig="' + escapeHtml(candSig) + '">🧭 行程ビルダーで編集</button>' +
              splitRepeatBtnsHtml +
            '</div>';
          return '<div class="result-item split-cand-card" data-cand-sig="' + escapeHtml(candSig) + '">' +
            splitTitleBandHtml +
            '<div class="split-card-body">' +
            (badges.length > 0 ? '<div class="split-card-badges">' + badges.join('') + '</div>' : '') +
            '<div class="timeline">' + timelineParts.join('') + '</div>' +
            suicaBreakdownHtml +
            timingHtml +
            routeNotice +
            '<div class="split-fare-summary">分割合計: <strong>' + c.total_split_fare + '円</strong>（' + diffStr + ' / 途中下車' + c.stop_count + '回' + reentryText + '）</div>' +
            splitCardActionsHtml +
            repeatSummaryHtml +
            (grp.alternatives.length > 0
              ? '<details class="split-alt-details"><summary>他 ' + grp.alternatives.length + (c.stop_count >= 2 ? ' パターンの途中下車でも同額（タップで切替）' : ' 駅の途中下車でも同額（タップで切替）') + '</summary><div class="split-alt-list">' +
                grp.alternatives.map((alt) => {
                  const vias = (alt.legs || []).slice(0, -1).map((l) => l.to_station_name).join('・');
                  const altMin = alt.transfer_timing ? (' 約' + formatTimingMinutes(alt.transfer_timing.total_overhead_minutes.current)) : '';
                  const altSig = candidateLegSignature(alt);
                  return '<button type="button" class="split-alt-chip" data-alt-swap-key="' + escapeHtml(grp.key) + '" data-alt-swap-sig="' + escapeHtml(altSig) + '">' + escapeHtml((vias || '別経路') + altMin) + '</button>';
                }).join('') +
                '</div></details>'
              : '') +
            '</div>' +
            '</div>';
        }).join('');

      const rerunBtn = box.querySelector('#btn-split-dirty-rerun');
      if (rerunBtn) rerunBtn.addEventListener('click', runSplitSearch);
      bindSplitStrictActions();
      bindSplitCarryClearViasBtn();
      box.querySelectorAll('[data-alt-swap-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const gk = btn.getAttribute('data-alt-swap-key') || '';
          const gs = btn.getAttribute('data-alt-swap-sig') || '';
          if (!gk || !gs) return;
          if (!(AppState.lastSplitAltSwapMap instanceof Map)) AppState.lastSplitAltSwapMap = new Map();
          AppState.lastSplitAltSwapMap.set(gk, gs);
          if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
            const altFare = Number(AppState.lastSplitData && AppState.lastSplitData.target_fares && AppState.lastSplitData.target_fares[0]) || 200;
            Telemetry.track('same_fare_station_switch', {
              fare_yen: altFare >= 100 ? altFare : 200,
              fare_band: Telemetry.toFareBand(altFare >= 100 ? altFare : 200),
              detour_km_band: 'unknown',
              trigger: 'split_candidate',
            });
          }
          renderSplitResults();
        });
      });

      applyShowFareTypeIconClass(box, getShowFareTypeIconPref());
      box.querySelectorAll('.js-toggle-fare-type-ico').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const next = !getShowFareTypeIconPref();
          setShowFareTypeIconPref(next);
          applyShowFareTypeIconClass(box, next);
        });
      });
      box.classList.remove('is-reloading');
      SortableUI.bindSortSelect(box, SplitResultsSort);
    }

    let splitAutoSearchTimer = null;
    let splitSearchAbortCtrl = null;

    function scheduleAutoSplitSearch() {
      if (AppState.currentTab !== 'split') return;
      const fromEl = document.getElementById('s-from');
      const toEl = document.getElementById('s-to');
      if (!fromEl || !toEl) return;
      const fromVal = (fromEl.value || '').trim();
      const toVal = (toEl.value || '').trim();
      if (!fromVal || !toVal) return;

      const hasInputSync = typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function';
      const fromSt = hasInputSync ? StationBinding.resolveInputSync(fromEl) : findStationByInputValue(fromVal);
      const toSt = hasInputSync ? StationBinding.resolveInputSync(toEl) : findStationByInputValue(toVal);
      if (!fromSt || !toSt || fromSt.id === toSt.id) return;

      const prevQ = AppState.lastSplitQuery;
      if (
        AppState.lastSearchMode === 'split' &&
        prevQ &&
        prevQ.fromId === fromSt.id &&
        prevQ.toId === toSt.id &&
        !isSplitQueryDirty()
      ) {
        return;
      }

      if (splitAutoSearchTimer) clearTimeout(splitAutoSearchTimer);
      splitAutoSearchTimer = setTimeout(() => {
        splitAutoSearchTimer = null;
        runSplitSearch({ auto: true });
      }, 180);
    }

    async function runSplitSearch(opts) {
      const isAuto = Boolean(opts && opts.auto === true);
      if (!isAuto && splitAutoSearchTimer) {
        clearTimeout(splitAutoSearchTimer);
        splitAutoSearchTimer = null;
      }

      const sFromEl = document.getElementById('s-from');
      const sToEl = document.getElementById('s-to');
      const fromInput = sFromEl ? sFromEl.value : '';
      const toInput = sToEl ? sToEl.value : '';
      if (!fromInput.trim() || !toInput.trim()) {
        if (isAuto) return;
        const box = document.getElementById('results');
        box.classList.remove('hidden', 'is-reloading');
        syncSplitSearchButtonDirty(false);
        box.innerHTML = '<div class="error-banner">出発駅と到着駅の両方を入力してください。</div>';
        return;
      }

      if (splitSearchAbortCtrl) {
        try { splitSearchAbortCtrl.abort(); } catch (e) {}
        splitSearchAbortCtrl = null;
      }
      const abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      splitSearchAbortCtrl = abortCtrl;

      const seq = ++AppState.searchSeq;
      const box = document.getElementById('results');
      box.classList.remove('hidden');

      const keepExistingOnAuto = isAuto && AppState.lastSearchMode === 'split' && Boolean(AppState.lastSplitData) && box.children.length > 0;
      if (keepExistingOnAuto) {
        box.classList.add('is-reloading');
        let bar = box.querySelector('#split-reloading-bar');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'split-reloading-bar';
          bar.className = 'split-reloading-bar';
          bar.setAttribute('role', 'status');
          bar.textContent = '分割候補を更新中...';
          box.insertBefore(bar, box.firstChild);
        }
      } else {
        box.classList.remove('is-reloading');
        syncSplitSearchButtonDirty(false);
        box.innerHTML = '<p class="meta">多段分割ルートを探索中...</p>';
      }

      try {
        const clearAutoReloadingUi = () => {
          if (box.classList && typeof box.classList.remove === 'function') box.classList.remove('is-reloading');
          if (!box.children) return;
          Array.from(box.children).forEach((child) => {
            if (child && String(child.textContent || '').trim() === '分割候補を更新中...' && typeof child.remove === 'function') child.remove();
          });
        };
        const hasSB = typeof StationBinding !== 'undefined' && StationBinding;
        let fromSt = null;
        let toSt = null;
        if (hasSB) {
          let ctxTo = sToEl ? StationBinding.read(sToEl) : null;
          if (!ctxTo && toInput.trim() && typeof StationBinding.getPeersByNormName === 'function') {
            const toPeers = StationBinding.getPeersByNormName(toInput);
            if (toPeers.length === 1) ctxTo = toPeers[0];
          }
          const fromRes = await StationBinding.resolveForInput(sFromEl, {
            rawInput: fromInput,
            contextStation: ctxTo,
            resolveFallback: resolveStation
          });
          if (seq !== AppState.searchSeq) return;
          if (fromRes.status === 'ambiguous') {
            clearAutoReloadingUi();
            if (isAuto && typeof document !== 'undefined' && document.activeElement === sFromEl) return;
            box.classList.remove('hidden');
            StationBinding.renderDisambigBox(box, '出発駅', fromRes.query, fromRes.candidates, async (cand) => {
              if (typeof applySplitOriginStation === 'function') {
                await applySplitOriginStation(cand, { routeMapMode: 'switch', forceReload: true });
              } else {
                StationBinding.bind(sFromEl, cand);
                if (typeof sanitizeSplitMustStopsAgainstEndpoints === 'function') sanitizeSplitMustStopsAgainstEndpoints();
                if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
                if (typeof syncAllAcControls === 'function') syncAllAcControls();
                if (typeof syncRouteMapToStation === 'function') syncRouteMapToStation(cand, '.st-stop.selected-from');
                if (typeof syncSplitFares === 'function') syncSplitFares(true);
              }
              const afterFrom = sFromEl ? StationBinding.read(sFromEl) : null;
              if (sFromEl && !String(sFromEl.value || '').trim()) return;
              if (cand && cand.id && afterFrom && String(afterFrom.id) !== String(cand.id)) return;
              runSplitSearch({ auto: false });
            });
            return;
          }
          fromSt = fromRes.status === 'ok' ? fromRes.station : null;
          const toRes = await StationBinding.resolveForInput(sToEl, {
            rawInput: toInput,
            contextStation: fromSt,
            resolveFallback: resolveStation
          });
          if (seq !== AppState.searchSeq) return;
          if (toRes.status === 'ambiguous') {
            clearAutoReloadingUi();
            if (isAuto && typeof document !== 'undefined' && document.activeElement === sToEl) return;
            box.classList.remove('hidden');
            StationBinding.renderDisambigBox(box, '到着駅', toRes.query, toRes.candidates, (cand) => {
              StationBinding.bind(sToEl, cand);
              if (typeof sanitizeSplitMustStopsAgainstEndpoints === 'function') sanitizeSplitMustStopsAgainstEndpoints();
              if (typeof syncAllAcControls === 'function') syncAllAcControls();
              if (typeof renderRouteMap === 'function') renderRouteMap(false);
              runSplitSearch({ auto: false });
            });
            return;
          }
          toSt = toRes.status === 'ok' ? toRes.station : null;
        } else {
          fromSt = await resolveStation(fromInput);
          toSt = await resolveStation(toInput);
          if (seq !== AppState.searchSeq) return;
        }
        if (!fromSt || !toSt) {
          if (isAuto) return;
          const missing = !fromSt ? fromInput : toInput;
          box.innerHTML = '<div class="error-banner">「' + escapeHtml(cleanDisplayStation(missing)) + '」は現在の収録駅マスタに含まれていません。候補リストまたは下の路線図から選択してください。</div>';
          return;
        }
        if (fromSt.id === toSt.id) {
          if (isAuto) return;
          box.innerHTML = '<div class="error-banner">出発駅と到着駅に異なる駅を選択してください。</div>';
          return;
        }

        recordStationUsage(fromSt.id, fromSt.name, true);
        recordStationUsage(toSt.id, toSt.name, false);
        AppState.lastSearchMode = 'split';
        if (!isAuto) {
          syncRouteMapToStation(fromSt, '.st-stop.selected-from');
        }

        const combinedTargets = new Set(AppState.selectedTargetFares);
        const customInputEl = document.getElementById('s-target-custom');
        const customRaw = (customInputEl ? customInputEl.value : '').trim();
        let invalidCustom = [];
        if (customRaw) {
          const customParsed = parseFareEntries(customRaw);
          invalidCustom = customParsed.invalid || [];
          for (const n of customParsed.nums) {
            combinedTargets.add(n);
          }
          if (customParsed.nums.length === 0 && invalidCustom.length > 0 && combinedTargets.size === 0) {
            box.innerHTML = '<div class="error-banner">回収運賃の指定を認識できませんでした: ' + escapeHtml(invalidCustom.join('、')) + '（半角数字とカンマ区切りで入力してください）</div>';
            return;
          }
          if (customInputEl && invalidCustom.length === 0) {
            customInputEl.value = customParsed.nums.join(', ');
          }
        }

        const activeMustStops = (Array.isArray(AppState.splitMustStops) ? AppState.splitMustStops : [])
          .filter((x) => x && x.id && x.id !== fromSt.id && x.id !== toSt.id);
        const effectiveMaxStops = Math.max(AppState.maxStops, activeMustStops.length);
        const querySnapshot = {
          fromId: fromSt.id,
          toId: toSt.id,
          maxStops: effectiveMaxStops,
          maxExtra: AppState.maxExtra,
          splitSuicaOnly: Boolean(AppState.splitSuicaOnly),
          allowBacktrack: Boolean(AppState.splitAllowBacktrack),
          strictTargetOnly: Boolean(AppState.splitStrictTargetOnly && combinedTargets.size > 0),
          targets: Array.from(combinedTargets),
          mustStopIds: activeMustStops.map((x) => x.id),
          mustStopNames: activeMustStops.map((x) => x.name),
          invalidCustom
        };

        const qs = new URLSearchParams({
          from: fromSt.id,
          to: toSt.id,
          maxStops: String(querySnapshot.maxStops),
          maxExtra: String(querySnapshot.maxExtra),
          mode: 'recovery'
        });
        if (querySnapshot.targets.length > 0) {
          qs.set('targetFares', querySnapshot.targets.join(','));
        }
        if (querySnapshot.mustStopIds.length > 0) {
          qs.set('mustStopIds', querySnapshot.mustStopIds.join(','));
        }
        if (querySnapshot.splitSuicaOnly) {
          qs.set('suicaOnly', '1');
        }
        if (querySnapshot.allowBacktrack) {
          qs.set('allowBacktrack', '1');
        }
        if (querySnapshot.strictTargetOnly) {
          qs.set('strictTargetOnly', '1');
        }

        const fetchOpts = abortCtrl ? { signal: abortCtrl.signal } : undefined;
        const data = await apiGet('/api/split?' + qs.toString(), fetchOpts);
        if (seq !== AppState.searchSeq) return;

        const prevSplitFromId = AppState.lastSplitFromStation && AppState.lastSplitFromStation.id ? String(AppState.lastSplitFromStation.id) : '';
        const prevSplitToId = AppState.lastSplitToStation && AppState.lastSplitToStation.id ? String(AppState.lastSplitToStation.id) : '';
        const isSameSplitPairResearch = Boolean(
          AppState.lastSplitData &&
          prevSplitFromId &&
          prevSplitToId &&
          fromSt && fromSt.id &&
          toSt && toSt.id &&
          String(fromSt.id) === prevSplitFromId &&
          String(toSt.id) === prevSplitToId
        );
        AppState.lastSplitData = data;
        AppState.lastSplitFromStation = fromSt;
        AppState.lastSplitToStation = toSt;
        AppState.lastSplitQuery = querySnapshot;
        AppState.lastSplitAltSwapMap = new Map();
        renderSplitResults();
        if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
          const cands = Array.isArray(data && data.candidates) ? data.candidates : [];
          const qTargets = Array.isArray(querySnapshot && querySnapshot.targets) ? querySnapshot.targets : [];
          const primaryTarget = qTargets.length > 0 ? Number(qTargets[0]) : 0;
          const hasCombo = cands.some((c) => c && c.dominant_same_count >= 2);
          let minDiffBand = 'none';
          const directFareNum = Number(data && data.directFare);
          if (Number.isFinite(directFareNum) && directFareNum > 0 && cands.length > 0) {
            const finiteDiffs = cands
              .map((c) => (c && typeof c.diff_from_direct === 'number' && Number.isFinite(c.diff_from_direct)) ? c.diff_from_direct : null)
              .filter((v) => v !== null);
            if (finiteDiffs.length > 0) {
              const minDiff = Math.min(...finiteDiffs);
              if (minDiff <= -300) minDiffBand = 'save_300_plus';
              else if (minDiff <= -100) minDiffBand = 'save_100_299';
              else if (minDiff <= -1) minDiffBand = 'save_1_99';
              else if (minDiff === 0) minDiffBand = 'even';
              else if (minDiff <= 199) minDiffBand = 'extra_1_199';
              else minDiffBand = 'extra_200_plus';
            }
          }
          Telemetry.track('split_search', {
            target_fare_yen: primaryTarget,
            target_fare_count: qTargets.length,
            fare_band: primaryTarget > 0 ? Telemetry.toFareBand(primaryTarget) : 'none',
            max_stops: Number(querySnapshot && querySnapshot.maxStops) || 1,
            must_stop_count: Array.isArray(querySnapshot && querySnapshot.mustStopIds) ? querySnapshot.mustStopIds.length : 0,
            strict_exact: Boolean(AppState.splitStrictTargetOnly),
            candidate_count: cands.length,
            has_same_fare_combo: hasCombo,
            is_research: isSameSplitPairResearch,
            min_diff_band: minDiffBand,
          });
          if (typeof Telemetry.trackStation === 'function') {
            if (fromSt && fromSt.id) Telemetry.trackStation({ stationId: fromSt.id, metricType: 'origin_pick' });
            if (toSt && toSt.id) Telemetry.trackStation({ stationId: toSt.id, metricType: 'dest_pick' });
            if (Array.isArray(AppState.splitMustStops)) {
              for (const ms of AppState.splitMustStops) {
                if (ms && ms.id) Telemetry.trackStation({ stationId: ms.id, metricType: 'via_pick' });
              }
            }
          }
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        if (seq !== AppState.searchSeq) return;
        box.innerHTML = '<div class="error-banner">分割ルートの探索中にエラーが発生しました: ' + escapeHtml(err.message) + '</div>';
      } finally {
        if (seq === AppState.searchSeq) {
          box.classList.remove('is-reloading');
          const bar = box.querySelector('#split-reloading-bar');
          if (bar) bar.remove();
          if (splitSearchAbortCtrl === abortCtrl) splitSearchAbortCtrl = null;
        }
      }
    }
`;
