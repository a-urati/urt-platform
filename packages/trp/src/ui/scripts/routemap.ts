export const ROUTEMAP_SCRIPT = `
    const ROUTEMAP_TABS_OPEN_KEY = 'trp_routemap_tabs_open_v1';
    AppState.routeLineTabsOpen = readStorage(ROUTEMAP_TABS_OPEN_KEY, '0') === '1';

    function setRouteLineTabsOpen(open) {
      AppState.routeLineTabsOpen = Boolean(open);
      writeStorage(ROUTEMAP_TABS_OPEN_KEY, AppState.routeLineTabsOpen ? '1' : '0');
      const tabsEl = document.getElementById('routemap-line-tabs');
      const toggleBtn = document.getElementById('btn-routemap-tabs-toggle');
      if (tabsEl) tabsEl.classList.toggle('collapsed', !AppState.routeLineTabsOpen);
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', String(AppState.routeLineTabsOpen));
        toggleBtn.textContent = AppState.routeLineTabsOpen ? '路線一覧を畳む ▴' : '路線を切替 ▾';
      }
    }

    const ROUTEMAP_COLLAPSED_KEY = 'trp_routemap_collapsed_v1';
    // 前回の開閉状態を復元（未保存の初回表示のみ折りたたみ状態）
    AppState.routeMapCollapsed = readStorage(ROUTEMAP_COLLAPSED_KEY, '1') !== '0';

    function setRouteMapCollapsed(collapsed, shouldRender) {
      AppState.routeMapCollapsed = Boolean(collapsed);
      writeStorage(ROUTEMAP_COLLAPSED_KEY, AppState.routeMapCollapsed ? '1' : '0');
      const panelEl = document.getElementById('routemap-panel');
      const bodyEl = document.getElementById('routemap-body');
      const btnEl = document.getElementById('btn-routemap-collapse');
      const titleEl = document.getElementById('routemap-title');
      if (panelEl) panelEl.classList.toggle('is-collapsed', AppState.routeMapCollapsed);
      if (bodyEl) bodyEl.classList.toggle('collapsed', AppState.routeMapCollapsed);
      if (titleEl) {
        const titleTextEl = document.getElementById('routemap-title-text');
        const nextText = AppState.routeMapCollapsed ? '路線図（折りたたみ中）' : '路線図から駅をタップして選択';
        if (titleTextEl) {
          titleTextEl.textContent = nextText;
        } else {
          titleEl.innerHTML = renderTrainFaceIconHtml('var(--rm-line-color, #0b6e4f)', 'routemap-title-icon') +
            '<span id="routemap-title-text">' + nextText + '</span>';
        }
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
        const prevLineBtn = document.getElementById('btn-routemap-line-prev');
        if (prevLineBtn && !prevLineBtn.dataset.bound) {
          prevLineBtn.dataset.bound = '1';
          prevLineBtn.addEventListener('click', () => stepRouteLine(-1));
        }
        const nextLineBtn = document.getElementById('btn-routemap-line-next');
        if (nextLineBtn && !nextLineBtn.dataset.bound) {
          nextLineBtn.dataset.bound = '1';
          nextLineBtn.addEventListener('click', () => stepRouteLine(1));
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

    function renderRouteMapActionBar(fromEntry, selectedFromNorm, overlayFare, currentLineName, selectedFromId, isFromAmbiguous) {
      const bar = ensureRouteMapActionBar();
      if (!bar) return;
      const activeFromId = selectedFromId ? String(selectedFromId) : '';
      const ambFrom = Boolean(isFromAmbiguous);

      if (AppState.currentTab !== 'reachable') {
        AppState.routeMapPendingStation = null;
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      if (AppState.routeMapPendingStation) {
        const pendingObj = AppState.routeMapPendingStation;
        const pId = pendingObj.id ? String(pendingObj.id) : (pendingObj.station_id ? String(pendingObj.station_id) : '');
        const pNorm = normalizeStationKey(pendingObj.name);
        const isSamePending = (activeFromId || pId)
          ? Boolean(activeFromId && pId && pId === activeFromId)
          : Boolean(!ambFrom && selectedFromNorm && pNorm && pNorm === selectedFromNorm);
        if ((!activeFromId && !selectedFromNorm) || isSamePending ||
            (pendingObj.lineName && pendingObj.lineName !== currentLineName)) {
          AppState.routeMapPendingStation = null;
        }
      }

      if (AppState.previousReachableOrigin) {
        const prevObj = AppState.previousReachableOrigin;
        const prevId = prevObj.id ? String(prevObj.id) : '';
        const prevNorm = normalizeStationKey(prevObj.name);
        const isSamePrev = (activeFromId || prevId)
          ? Boolean(activeFromId && prevId && prevId === activeFromId)
          : Boolean(!ambFrom && selectedFromNorm && prevNorm && prevNorm === selectedFromNorm);
        if ((!prevId && !prevNorm) || isSamePrev) {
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
      bar.classList.toggle('has-sign', Boolean(pending));
      const pendingLineColor = (pending && typeof getLineColor === 'function')
        ? getLineColor(pending.lineName || currentLineName || '')
        : '#0b6e4f';
      bar.style.setProperty('--rm-selected-color', pendingLineColor);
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
          const prevSt = resolveStoredStation(targetPrev);
          const prevBind = (prevSt && prevSt.id) ? prevSt : (targetPrev && targetPrev.id ? targetPrev : null);
          if (rFromInput) {
            if (typeof StationBinding !== 'undefined') {
              if (prevBind) StationBinding.bind(rFromInput, prevBind);
              else StationBinding.setUnbound(rFromInput, targetPrev.name);
            } else {
              rFromInput.value = targetPrev.name;
            }
          }
          if (typeof syncAllAcControls === 'function') syncAllAcControls();
          if (prevSt) syncRouteMapToStation(prevSt, '.st-stop.selected-from');
          else renderRouteMap(true, '.st-stop.selected-from');
          if (typeof syncJourneyOriginFromInput === 'function') {
            await syncJourneyOriginFromInput({ skipRenderResults: true });
          }
          await syncReachableFares(true);
        });
        btnsEl.appendChild(undoBtn);
      };

      if (pending) {
        const fareKnown = typeof pending.fare === 'number' && pending.fare > 0;
        const fareChipHtml = fareKnown
          ? '<span class="routemap-action-fare">' + escapeHtml(currentFromName || '出発駅') + 'から IC ' + pending.fare + '円</span>'
          : '';
        const matchBadgeHtml = (overlayFare != null && pending.fare != null && Number(pending.fare) === Number(overlayFare))
          ? '<span class="badge badge-hit">🎯 目標運賃</span>'
          : '';
        const currentGoal = typeof getActiveGoalStationSafe === 'function'
          ? getActiveGoalStationSafe()
          : ((typeof JourneyState !== 'undefined' && JourneyState.goalStation) ? JourneyState.goalStation : null);
        const isPendingGoal = Boolean(
          currentGoal &&
          ((pending.id && currentGoal.id && String(pending.id) === String(currentGoal.id)) ||
            normalizeStationKey(pending.name) === normalizeStationKey(currentGoal.name))
        );
        const pendingOriginNorm = rFromInput ? normalizeStationKey(rFromInput.value) : '';
        const isPendingSameOrigin = Boolean(pendingOriginNorm && normalizeStationKey(pending.name) === pendingOriginNorm);
        const goalBadgeHtml = isPendingGoal
          ? ('<span class="badge badge-goal">' + (isPendingSameOrigin ? '🏁 設定中の目的駅（同駅）' : '🏁 目的駅（設定中）') + '</span>')
          : '';
        const pendingSignHtml = typeof renderStationSignMiniHtml === 'function'
          ? renderStationSignMiniHtml({
              stationId: pending.id || '',
              stationName: pending.name,
              lineName: pending.lineName || currentLineName || '',
              lineColor: pendingLineColor,
              role: 'via',
              telemetryContext: 'routemap',
              showLineLabel: true
            })
          : '<span>📍 ' + escapeHtml(pending.name) + '</span>';
        infoEl.innerHTML =
          pendingSignHtml +
          '<div class="routemap-action-station-meta">' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;">' + fareChipHtml + matchBadgeHtml + goalBadgeHtml + '</div>' +
            '<span class="routemap-action-hint">駅名標タップで駅情報・駅ナカ飲食を開く</span>' +
          '</div>';

        const splitBtn = document.createElement('button');
        splitBtn.type = 'button';
        splitBtn.className = 'rm-act-btn primary';
        const rawHandoffFare = overlayFare != null
          ? overlayFare
          : (AppState.selectedReachableFare != null
              ? AppState.selectedReachableFare
              : AppState.lastReachableFare);
        const handoffFareNum = Number(rawHandoffFare);
        const handoffFare = Number.isFinite(handoffFareNum) && handoffFareNum > 0 ? handoffFareNum : null;
        splitBtn.textContent = handoffFare != null
          ? '✂️ ' + handoffFare + '円回収で分割プラン'
          : '✂️ ここまでの分割プランを見る';
        splitBtn.addEventListener('click', async () => {
          if (splitBtn.disabled) return;
          splitBtn.disabled = true;
          splitBtn.textContent = '探索中...';
          const fromId = activeFromId || (fromEntry && fromEntry.id ? String(fromEntry.id) : '');
          const fromName = currentFromName;
          const toId = pending.id ? String(pending.id) : (pending.station_id ? String(pending.station_id) : '');
          const toName = pending.name;
          const targetOverlay = handoffFare;
          AppState.routeMapPendingStation = null;
          switchTab('split', { skipAutoSync: true });
          const sFromEl = document.getElementById('s-from');
          const sToEl = document.getElementById('s-to');
          if (sFromEl && fromName) {
            if (typeof StationBinding !== 'undefined') {
              if (fromId) StationBinding.bind(sFromEl, { id: fromId, name: fromName });
              else StationBinding.setUnbound(sFromEl, fromName);
            } else {
              sFromEl.value = fromName;
            }
          }
          if (sToEl) {
            if (typeof StationBinding !== 'undefined') {
              if (toId) StationBinding.bind(sToEl, { id: toId, name: toName });
              else StationBinding.setUnbound(sToEl, toName);
            } else {
              sToEl.value = toName;
            }
          }
          if (typeof sanitizeSplitMustStopsAgainstEndpoints === 'function') sanitizeSplitMustStopsAgainstEndpoints();
          if (typeof clearSplitTargetSelection === 'function') clearSplitTargetSelection({ silent: true });
          await syncSplitFares(true, { initialTargetFare: targetOverlay, replaceTargetFare: true });
          if (typeof renderSplitPinnedSummary === 'function') renderSplitPinnedSummary();
          if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
          if (typeof syncAllAcControls === 'function') syncAllAcControls();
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
              id: activeFromId || (fromEntry ? fromEntry.id : ''),
              name: currentFromName
            };
          }
          const nextEntry = { id: pending.id || '', name: pending.name };
          AppState.routeMapPendingStation = null;
          await applyReachableOriginStation(nextEntry, { routeMapMode: 'render' });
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

        const infoBtn = document.createElement('button');
        infoBtn.type = 'button';
        infoBtn.className = 'rm-act-btn';
        infoBtn.textContent = '🍽 駅情報・飲食';
        infoBtn.addEventListener('click', () => {
          if (typeof openStationInfoModal === 'function') {
            openStationInfoModal(pending.id || '', {
              stationName: pending.name,
              lineName: pending.lineName || currentLineName || '',
              context: 'routemap'
            });
          }
        });

        const hopBtn = document.createElement('button');
        hopBtn.type = 'button';
        hopBtn.className = 'rm-act-btn';
        const isEditingLeg = typeof JourneyState !== 'undefined' && typeof JourneyState.editingLegIndex === 'number';
        const hasJourneyLegs = typeof JourneyState !== 'undefined' && Array.isArray(JourneyState.legs) && JourneyState.legs.length > 0;
        hopBtn.textContent = isEditingLeg
          ? '✎ この駅に変更'
          : (isPendingGoal
            ? (hasJourneyLegs ? '🏁 目的駅でゴール' : '🏁 目的駅で行程開始')
            : (hasJourneyLegs ? '🧭 行程に追加' : '🧭 行程開始'));
        hopBtn.addEventListener('click', async () => {
          const hopId = pending.id || '';
          const hopName = pending.name;
          const hopFare = pending.fare;
          const hopLineName = pending.lineName || currentLineName || '';
          AppState.routeMapPendingStation = null;
          if (typeof appendJourneyHop === 'function') {
            await appendJourneyHop(hopId, hopName, {
              fare: hopFare,
              lineName: hopLineName
            });
          } else {
            renderRouteMap(false);
          }
        });

        const goalBtn = document.createElement('button');
        goalBtn.type = 'button';
        goalBtn.className = 'rm-act-btn goal' + (isPendingGoal ? ' is-active' : '');
        goalBtn.dataset.routemapAction = 'toggle-goal';
        goalBtn.textContent = isPendingGoal ? '🏁 目的駅を解除' : '🏁 目的駅に設定';
        goalBtn.addEventListener('click', async () => {
          const pendingId = pending.id ? String(pending.id) : (pending.station_id ? String(pending.station_id) : '');
          let resolvedEntry = null;
          if (!pendingId) {
            if (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveSyncUnique === 'function') {
              resolvedEntry = StationBinding.resolveSyncUnique(pending.name);
            } else if (typeof StationBinding !== 'undefined' && typeof StationBinding.getPeersByNormName === 'function') {
              const peers = StationBinding.getPeersByNormName(pending.name);
              resolvedEntry = peers.length === 1 ? peers[0] : null;
            } else {
              resolvedEntry = StationRegistry.byNormName.get(normalizeStationKey(pending.name));
            }
          }
          const targetId = pendingId || (resolvedEntry ? String(resolvedEntry.id) : '');
          const targetName = pending.name;
          AppState.routeMapPendingStation = null;
          if (isPendingGoal) {
            if (typeof clearJourneyGoalStation === 'function') {
              await clearJourneyGoalStation();
            }
          } else if (targetId && typeof setJourneyGoalStation === 'function') {
            const jGoalEl = document.getElementById('j-goal');
            if (jGoalEl) {
              if (typeof StationBinding !== 'undefined') {
                StationBinding.bind(jGoalEl, { id: targetId, name: targetName });
              } else {
                jGoalEl.value = targetName;
              }
            }
            if (typeof recordStationUsage === 'function') recordStationUsage(targetId, targetName, true);
            if (typeof syncAllAcControls === 'function') syncAllAcControls();
            await setJourneyGoalStation({ id: targetId, name: targetName });
            if (typeof renderFrequentOriginsChips === 'function') renderFrequentOriginsChips();
          }
          renderRouteMap(false);
        });

        btnsEl.appendChild(splitBtn);
        btnsEl.appendChild(hopBtn);
        if (typeof setJourneyGoalStation === 'function') {
          btnsEl.appendChild(goalBtn);
        }
        btnsEl.appendChild(infoBtn);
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
          renderRouteMapActionBar(fromEntry, selectedFromNorm, overlayFare, currentLineName, activeFromId, ambFrom);
        });
        btnsEl.appendChild(dismissBtn);
      }

      bar.appendChild(infoEl);
      bar.appendChild(btnsEl);
    }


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


    function stepRouteLine(delta) {
      const list = Array.isArray(AppState.routeLineStepList) ? AppState.routeLineStepList : [];
      if (list.length === 0) return;
      const curIdx = list.indexOf(AppState.activeRouteLine);
      let nextLine = null;
      if (curIdx < 0) {
        nextLine = delta >= 0 ? list[0] : list[list.length - 1];
      } else if (list.length > 1) {
        nextLine = list[(curIdx + (delta >= 0 ? 1 : -1) + list.length) % list.length];
      }
      if (nextLine && nextLine !== AppState.activeRouteLine) {
        activateRouteLine(nextLine, true);
      }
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
      if (typeof notifyAdvisorRouteLineChanged === 'function') notifyAdvisorRouteLineChanged(currentLine.line_name);
      const lineColor = getLineColor(currentLine.line_name);
      const stations = Array.isArray(currentLine.stations) ? currentLine.stations : [];

      const fromInputEl = document.getElementById(AppState.currentTab === 'reachable' ? 'r-from' : 's-from');
      const hasSB = typeof StationBinding !== 'undefined' && StationBinding;
      const canCheckPeers = Boolean(hasSB && typeof StationBinding.getPeersByNormName === 'function');
      const boundFromTop = (hasSB && fromInputEl) ? StationBinding.read(fromInputEl) : null;
      const selectedFromId = boundFromTop && boundFromTop.id ? String(boundFromTop.id) : '';
      const rawFromVal = fromInputEl ? String(fromInputEl.value || '') : '';
      const selectedFromNorm = normalizeStationKey(typeof cleanDisplayStation === 'function' ? cleanDisplayStation(rawFromVal) : rawFromVal);
      const isAmbiguousFrom = !selectedFromId && Boolean(selectedFromNorm) && canCheckPeers && StationBinding.getPeersByNormName(selectedFromNorm).length >= 2;
      const reachableGoalObj = (AppState.currentTab === 'reachable' && typeof JourneyState !== 'undefined' && JourneyState.goalStation) ? JourneyState.goalStation : null;
      const reachableGoalId = (reachableGoalObj && reachableGoalObj.id) ? String(reachableGoalObj.id) : '';
      const reachableGoalNorm = (reachableGoalObj && reachableGoalObj.name) ? normalizeStationKey(reachableGoalObj.name) : '';
      const isAmbiguousGoal = !reachableGoalId && Boolean(reachableGoalNorm) && canCheckPeers && StationBinding.getPeersByNormName(reachableGoalNorm).length >= 2;
      const sToInputEl = AppState.currentTab === 'split' ? document.getElementById('s-to') : null;
      const boundToTop = (hasSB && sToInputEl) ? StationBinding.read(sToInputEl) : null;
      const selectedToId = AppState.currentTab === 'split'
        ? (boundToTop && boundToTop.id ? String(boundToTop.id) : '')
        : reachableGoalId;
      const rawToVal = sToInputEl ? String(sToInputEl.value || '') : '';
      const selectedToNorm = AppState.currentTab === 'split'
        ? normalizeStationKey(typeof cleanDisplayStation === 'function' ? cleanDisplayStation(rawToVal) : rawToVal)
        : reachableGoalNorm;
      const isAmbiguousTo = !selectedToId && Boolean(selectedToNorm) && canCheckPeers && StationBinding.getPeersByNormName(selectedToNorm).length >= 2;
      const splitMustStopArr = (AppState.currentTab === 'split' && Array.isArray(AppState.splitMustStops)) ? AppState.splitMustStops : [];
      const selectedViaIdSet = new Set(splitMustStopArr.map((x) => (x && x.id ? String(x.id) : '')).filter(Boolean));
      const selectedViaNormSet = new Set(
        splitMustStopArr
          .filter((x) => !(x && x.id) && x && x.name)
          .map((x) => normalizeStationKey(x.name))
          .filter((norm) => norm && !(canCheckPeers && StationBinding.getPeersByNormName(norm).length >= 2))
      );
      const isStopMatchingFrom = (st) => {
        if (!st) return false;
        const sid = st.station_id ? String(st.station_id) : '';
        if (selectedFromId) return sid === selectedFromId;
        if (isAmbiguousFrom) return false;
        return Boolean(selectedFromNorm && normalizeStationKey(cleanDisplayStation(st.station_name)) === selectedFromNorm);
      };
      const isStopMatchingTo = (st) => {
        if (!st) return false;
        const sid = st.station_id ? String(st.station_id) : '';
        if (selectedToId) return sid === selectedToId;
        if (isAmbiguousTo) return false;
        return Boolean(selectedToNorm && normalizeStationKey(cleanDisplayStation(st.station_name)) === selectedToNorm);
      };
      const isStopMatchingGoal = (st) => {
        if (!st) return false;
        const sid = st.station_id ? String(st.station_id) : '';
        if (reachableGoalId) return sid === reachableGoalId;
        if (isAmbiguousGoal) return false;
        return Boolean(reachableGoalNorm && normalizeStationKey(cleanDisplayStation(st.station_name)) === reachableGoalNorm);
      };
      const fromEntry = selectedFromId
        ? ((StationRegistry.byId && StationRegistry.byId.size > 0) ? (StationRegistry.byId.get(selectedFromId) || null) : (selectedFromNorm ? StationRegistry.byNormName.get(selectedFromNorm) : null))
        : ((selectedFromNorm && !isAmbiguousFrom) ? StationRegistry.byNormName.get(selectedFromNorm) : null);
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
      const getLineEdgeArea = (line, idA, idB) => {
        if (!line || !line.edge_areas || !idA || !idB) return null;
        const a = String(idA);
        const b = String(idB);
        const k = a < b ? a + '|' + b : b + '|' + a;
        return line.edge_areas[k] || null;
      };
      const formatBoundarySide = (area) => {
        if (!area || area === 'NONE') return { cls: 'is-paper', label: '紙' };
        return { cls: 'is-ic', label: SUICA_AREA_LABELS[area] || area };
      };

      const activeArea = classifyRouteArea(AppState.activeRouteLine);
      const capitalLines = [];
      const areaBuckets = { KANTO_SUB: [], KOSHIN_NORTH: [], TOHOKU: [] };

      for (const line of StationRegistry.lines) {
        const area = classifyRouteArea(line.line_name);
        if (area === 'CAPITAL') capitalLines.push(line);
        else areaBuckets[area].push(line);
      }
      capitalLines.sort((a, b) => compareByCapitalLineOrder(a.line_name, b.line_name));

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
        if (hitSummary) {
          for (const [, cnt] of hitSummary.byLine.entries()) {
            if (cnt > 0) hitLineTotal++;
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

      {
        const allDisplayLines = capitalLines.map((l) => l.line_name);
        for (const meta of ROUTE_AREA_META) {
          for (const l of (areaBuckets[meta.key] || [])) {
            allDisplayLines.push(l.line_name);
          }
        }
        let stepLines = allDisplayLines;
        let stepScopeLabel = '全路線';
        if (hitSummary && overlayFare != null) {
          const originLineSet = fromEntry && typeof getStationLines === 'function'
            ? new Set(getStationLines({ station_id: fromEntry.id }))
            : new Set();
          const savedLineSet = new Set(
            typeof SavedNearLinesFav !== 'undefined' && SavedNearLinesFav.getItems
              ? SavedNearLinesFav.getItems()
              : []
          );
          const hitEntries = [];
          for (const lineObj of StationRegistry.lines) {
            const ln = lineObj.line_name;
            const cnt = hitSummary.byLine.get(ln) || 0;
            if (cnt > 0) {
              hitEntries.push({
                ln,
                cnt,
                isOrigin: originLineSet.has(ln),
                isSaved: savedLineSet.has(ln),
                capOrder: capitalLineRank(ln)
              });
            }
          }
          hitEntries.sort((a, b) => {
            if (a.isOrigin !== b.isOrigin) return a.isOrigin ? -1 : 1;
            if (a.isSaved !== b.isSaved) return a.isSaved ? -1 : 1;
            if (b.cnt !== a.cnt) return b.cnt - a.cnt;
            if (a.capOrder !== b.capOrder) return a.capOrder - b.capOrder;
            return a.ln.localeCompare(b.ln, 'ja');
          });
          const hitLineNames = hitEntries.map((x) => x.ln);
          if (hitLineNames.length >= 2 || (hitLineNames.length === 1 && hitLineNames[0] !== currentLine.line_name)) {
            stepLines = hitLineNames;
            stepScopeLabel = overlayFare + '円該当路線';
          }
        }
        AppState.routeLineStepList = stepLines;
        const curStepIdx = stepLines.indexOf(currentLine.line_name);
        const canStep = stepLines.length > 1 || (stepLines.length === 1 && curStepIdx < 0);
        const prevTarget = canStep
          ? (curStepIdx < 0 ? stepLines[stepLines.length - 1] : stepLines[(curStepIdx - 1 + stepLines.length) % stepLines.length])
          : '';
        const nextTarget = canStep
          ? (curStepIdx < 0 ? stepLines[0] : stepLines[(curStepIdx + 1) % stepLines.length])
          : '';
        const prevLineBtn = document.getElementById('btn-routemap-line-prev');
        const nextLineBtn = document.getElementById('btn-routemap-line-next');
        if (prevLineBtn) {
          prevLineBtn.disabled = !canStep;
          const lbl = prevTarget ? ('前の' + stepScopeLabel + '（' + prevTarget + '）へ') : '切り替え可能な路線がありません';
          prevLineBtn.title = lbl;
          prevLineBtn.setAttribute('aria-label', lbl);
        }
        if (nextLineBtn) {
          nextLineBtn.disabled = !canStep;
          const lbl = nextTarget ? ('次の' + stepScopeLabel + '（' + nextTarget + '）へ') : '切り替え可能な路線がありません';
          nextLineBtn.title = lbl;
          nextLineBtn.setAttribute('aria-label', lbl);
        }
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
        chip.addEventListener('click', () => activateRouteLine(ln, false));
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
        (selectedFromId || selectedFromNorm) && stations.some((st) => isStopMatchingFrom(st))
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
            const bestShared = shared.slice().sort(compareByCapitalLineOrder)[0];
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

          const originPrimaryLine = originLinesArr.slice().sort(compareByCapitalLineOrder)[0] || '';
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
            activateRouteLine(info.returnLine, true);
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
        const fv = getFareForStop(st);
        return !isStopMatchingFrom(st) && !isStopMatchingTo(st) && fv !== undefined && fv > 0 && fv < overlayFare;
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

      const zonePinnedSet = new Set((AppState.pinnedFares || []).map((f) => Number(f)));
      const zoneHighFareOpen = typeof isHighFareOpen === 'function' ? isHighFareOpen() : false;
      const zoneOriginId = fromEntry
        ? (fromEntry.station_id || fromEntry.id || fromEntry.stationId || (fromEntry.station && (fromEntry.station.station_id || fromEntry.station.id)) || '')
        : '';
      const zoneSameReachOrigin = Boolean(zoneOriginId) && zoneOriginId === AppState.loadedReachableStationId;
      const zoneSuicaRowMap = new Map();
      if (zoneSameReachOrigin && Array.isArray(AppState.loadedReachableFares)) {
        for (const row of AppState.loadedReachableFares) {
          const rf = Number(row.ic_fare);
          if (Number.isFinite(rf) && rf > 0) zoneSuicaRowMap.set(rf, row);
        }
      }
      const zoneAllCounts = new Map();
      const zoneOptionsMap = new Map();
      const currentLineFareCounts = new Map();
      if (fareMapActive) {
        for (const [, fVal] of fareMapActive.entries()) {
          const fn = Number(fVal);
          if (Number.isFinite(fn) && fn > 0) {
            zoneAllCounts.set(fn, (zoneAllCounts.get(fn) || 0) + 1);
          }
        }
        for (const [fn, totalCnt] of zoneAllCounts.entries()) {
          const isShort = isShortDistanceFare(fn);
          const isCurOverlay = overlayFare != null && fn === Number(overlayFare);
          const isPin = zonePinnedSet.has(fn);
          const highInfo = (!isShort && zoneSuicaRowMap.has(fn) && typeof classifyFareSuica === 'function')
            ? classifyFareSuica(zoneSuicaRowMap.get(fn))
            : null;
          const allowHighBySuica = !AppState.highFareSuicaOnly || !highInfo || highInfo.kind !== 'none';
          if (isShort || isCurOverlay || isPin || (zoneHighFareOpen && allowHighBySuica)) {
            zoneOptionsMap.set(fn, totalCnt);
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
        const ovNum = Number(overlayFare);
        zoneOptionsMap.set(ovNum, zoneAllCounts.get(ovNum) || 0);
      }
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
          const isHigh = !isShortDistanceFare(fn);
          const highSuicaInfo = (isHigh && zoneSuicaRowMap.has(fn) && typeof classifyFareSuica === 'function')
            ? classifyFareSuica(zoneSuicaRowMap.get(fn))
            : null;
          const highSuffix = isHigh
            ? (' · 高額' + (highSuicaInfo && highSuicaInfo.shortText ? ('/' + highSuicaInfo.shortText) : ''))
            : '';
          if (lineCnt > 0) {
            const mark = isPin ? '🎯 ' : '';
            const baseLabel = fn + '円ゾーン（この路線' + lineCnt + '駅 / 全' + totalCnt + '駅）' + highSuffix;
            hitOnLineOpts.push(
              '<option value="' + fn + '" data-zero-line="0" data-base-label="' + escapeHtml(baseLabel) + '"' + selectedAttr + '>' +
                mark + baseLabel +
              '</option>'
            );
          } else {
            const mark = isPin ? '🎯⊘ ' : '⊘ ';
            const cntLabel = totalCnt > 0 ? ('他路線 ' + totalCnt + '駅') : '0駅';
            const baseLabel = fn + '円（' + cntLabel + '）' + highSuffix;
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
        const __zaStr = String(selStyle || '');
        const __zaPos = __zaStr.indexOf('--zone-accent');
        const __zaColon = __zaPos >= 0 ? __zaStr.indexOf(':', __zaPos) : -1;
        let __zaVal = '';
        if (__zaColon >= 0) {
          const __zaRest = __zaStr.slice(__zaColon + 1).trimStart();
          let __zaEnd = __zaRest.length;
          for (const __ch of [';', '"', "'"]) {
            const __p = __zaRest.indexOf(__ch);
            if (__p >= 0 && __p < __zaEnd) __zaEnd = __p;
          }
          __zaVal = __zaRest.slice(0, __zaEnd).trim();
        }
        const __zoneStepperStyle = __zaVal ? ' style="--zone-accent:' + __zaVal + ';"' : '';
        const __zoneStateCls = (typeof selCls === 'string' && selCls.includes('is-active'))
          ? ' is-active'
          : ((typeof selCls === 'string' && selCls.includes('is-zero')) ? ' is-zero' : '');
        zoneBadgeHtml =
          '<span class="routemap-zone-stepper' + __zoneStateCls + '"' + __zoneStepperStyle + '>' +
            '<button type="button" class="routemap-zone-step-btn routemap-zone-step-prev" id="btn-routemap-zone-prev" aria-label="前の運賃ゾーンへ切替">‹</button>' +
            '<select id="sel-routemap-zone" class="' + selCls + '"' + selStyle +
            ' aria-label="路線図に表示する運賃ゾーンを切り替え・解除" title="別の運賃ゾーンへ切替（先頭で解除）">' +
              optHtml.join('') +
            '</select>' +
            '<button type="button" class="routemap-zone-step-btn routemap-zone-step-next" id="btn-routemap-zone-next" aria-label="次の運賃ゾーンへ切替">›</button>' +
          '</span>';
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
                capOrder: capitalLineRank(ln)
              });
            }
          }
          otherHitLines.sort((a, b) => {
            if (a.isOriginLine !== b.isOriginLine) return a.isOriginLine ? -1 : 1;
            if (b.cnt !== a.cnt) return b.cnt - a.cnt;
            if (a.capOrder !== b.capOrder) return a.capOrder - b.capOrder;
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
            btn.addEventListener('click', () => activateRouteLine(item.ln, true));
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
        scrollerEl.classList.toggle('has-float-controls', Boolean(selectedFromId || (selectedFromNorm && !isAmbiguousFrom)));
      }

      const zoneSelectEl = document.getElementById('sel-routemap-zone');
      if (zoneSelectEl) {
        const zonePrevBtn = document.getElementById('btn-routemap-zone-prev');
        const zoneNextBtn = document.getElementById('btn-routemap-zone-next');
        const getZoneStepOpts = () => Array.from(zoneSelectEl.options).filter((o) => !o.disabled);
        const syncZoneStepBtns = () => {
          const opts = getZoneStepOpts();
          const curIdx = opts.findIndex((o) => o.value === zoneSelectEl.value);
          if (zonePrevBtn) {
            const pOpt = curIdx > 0 ? opts[curIdx - 1] : null;
            zonePrevBtn.disabled = !pOpt;
            zonePrevBtn.title = pOpt ? ('前: ' + pOpt.textContent.trim()) : '先頭です';
          }
          if (zoneNextBtn) {
            const nOpt = (curIdx >= 0 && curIdx < opts.length - 1) ? opts[curIdx + 1] : (curIdx < 0 && opts.length > 0 ? opts[0] : null);
            zoneNextBtn.disabled = !nOpt;
            zoneNextBtn.title = nOpt ? ('次: ' + nOpt.textContent.trim()) : '末尾です';
          }
        };
        const stepZoneSelect = (delta) => {
          const opts = getZoneStepOpts();
          if (opts.length === 0) return;
          const curIdx = opts.findIndex((o) => o.value === zoneSelectEl.value);
          const nextIdx = curIdx < 0 ? (delta > 0 ? 0 : opts.length - 1) : curIdx + delta;
          if (nextIdx < 0 || nextIdx >= opts.length) return;
          zoneSelectEl.value = opts[nextIdx].value;
          syncZoneStepBtns();
          zoneSelectEl.dispatchEvent(new Event('change'));
        };
        syncZoneStepBtns();
        zoneSelectEl.addEventListener('change', syncZoneStepBtns);
        if (zonePrevBtn) zonePrevBtn.addEventListener('click', () => stepZoneSelect(-1));
        if (zoneNextBtn) zoneNextBtn.addEventListener('click', () => stepZoneSelect(1));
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
        const stSid = st.station_id ? String(st.station_id) : '';
        const isOriginStop = isStopMatchingFrom(st);
        let cls = 'st-stop';
        if (isOriginStop) cls += ' selected-from';
        if (isStopMatchingTo(st)) cls += ' selected-to';
        if ((stSid && selectedViaIdSet.has(stSid)) || selectedViaNormSet.has(stNorm)) cls += ' selected-via';
        const pendingObj = (AppState.currentTab === 'reachable' && AppState.routeMapPendingStation) ? AppState.routeMapPendingStation : null;
        const pendingId = pendingObj ? (pendingObj.id ? String(pendingObj.id) : (pendingObj.station_id ? String(pendingObj.station_id) : '')) : '';
        const pendingNorm = (pendingObj && !pendingId && pendingObj.name) ? normalizeStationKey(pendingObj.name) : '';
        if ((pendingId && stSid === pendingId) || (pendingNorm && stNorm === pendingNorm)) cls += ' pending-pick';

        const fareVal = getFareForStop(st);
        const isSameFare = overlayFare != null && fareVal === overlayFare && !isOriginStop;
        if (isSameFare) cls += ' same-fare';
        else if (overlayFare != null && fareVal !== undefined && !isOriginStop) {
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

        const isGoalStop = isStopMatchingGoal(st);
        if (isGoalStop) stopEl.classList.add('is-goal-stop');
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
        const goalAnchorTag = isGoalStop
          ? '<div class="st-goal-badge">🏁 目的駅</div>'
          : '';

        const rmLeftArea = !isLeftEnd ? getLineEdgeArea(currentLine, stations[idx - 1].station_id, st.station_id) : null;
        const rmRightArea = !isRightEnd ? getLineEdgeArea(currentLine, st.station_id, stations[idx + 1].station_id) : null;
        const rmLeftPaper = rmLeftArea === 'NONE';
        const rmRightPaper = rmRightArea === 'NONE';
        const rmEffLeft = rmLeftArea || (isLeftEnd && rmRightArea && st.suica_area && st.suica_area !== rmRightArea ? st.suica_area : null);
        const rmEffRight = rmRightArea || (isRightEnd && rmLeftArea && st.suica_area && st.suica_area !== rmLeftArea ? st.suica_area : null);
        let rmBoundaryHtml = '';
        if (rmEffLeft && rmEffRight && rmEffLeft !== rmEffRight) {
          const bl = formatBoundarySide(rmEffLeft);
          const br = formatBoundarySide(rmEffRight);
          rmBoundaryHtml =
            '<div class="st-ic-boundary" title="ICエリア・紙きっぷ境界駅">' +
              '<span class="bnd-side ' + bl.cls + '">' + escapeHtml(bl.label) + '</span>' +
              '<span class="bnd-sep">｜</span>' +
              '<span class="bnd-side ' + br.cls + '">' + escapeHtml(br.label) + '</span>' +
            '</div>';
        }
        const rmPassOnly = Boolean(
          st.suica_area === 'NONE' &&
          ((rmLeftArea && rmLeftArea !== 'NONE') || (rmRightArea && rmRightArea !== 'NONE'))
        );
        const rmPassTagHtml = rmPassOnly
          ? '<div class="st-ic-pass-tag" title="ICカードでの乗降不可（区間通過のみ可）">IC乗降不可</div>'
          : '';
        const rmBothPaper = (rmLeftPaper || isLeftEnd) && (rmRightPaper || isRightEnd) && (rmLeftPaper || rmRightPaper) && (!st.suica_area || st.suica_area === 'NONE');
        if (rmBothPaper) stopEl.classList.add('is-non-suica-stop');
        else if (rmPassOnly) stopEl.classList.add('is-pass-only-stop');
        const rmLeftSegAttr = rmLeftPaper
          ? 'class="st-rail-seg is-paper-rail' + leftEmpty + '" title="IC非対応区間（紙のきっぷ）"'
          : 'class="st-rail-seg' + leftEmpty + '" style="background:' + lineColor + '"';
        const rmRightSegAttr = rmRightPaper
          ? 'class="st-rail-seg is-paper-rail' + rightEmpty + '" title="IC非対応区間（紙のきっぷ）"'
          : 'class="st-rail-seg' + rightEmpty + '" style="background:' + lineColor + '"';
        const rmCircleStyle = rmBothPaper
          ? 'border-color:#0284c7'
          : ('border-color:' + lineColor);

        stopEl.innerHTML =
          '<div class="st-rail-row">' +
            '<div ' + rmLeftSegAttr + '></div>' +
            '<div class="st-circle" style="' + rmCircleStyle + '"></div>' +
            '<div ' + rmRightSegAttr + '></div>' +
          '</div>' +
          labelBlockHtml +
          goalAnchorTag +
          rmBoundaryHtml +
          rmPassTagHtml +
          xferAnchorTag +
          fareTag +
          '<div class="st-xfer-dots">' + xferDots + '</div>';

        stopEl.addEventListener('click', async () => {
          const pickedId = String(st.station_id || '');
          if (AppState.currentTab === 'reachable') {
            const rFromEl = document.getElementById('r-from');
            const hasClickSB = typeof StationBinding !== 'undefined' && StationBinding;
            const boundFrom = (rFromEl && hasClickSB) ? StationBinding.read(rFromEl) : null;
            const selectedFromId = (boundFrom && boundFrom.id) ? String(boundFrom.id) : '';
            const curRawFrom = rFromEl ? String(rFromEl.value || '') : '';
            const curFromNorm = normalizeStationKey(typeof cleanDisplayStation === 'function' ? cleanDisplayStation(curRawFrom) : curRawFrom);
            const curIsAmbiguousFrom = !selectedFromId && Boolean(curFromNorm) && hasClickSB && typeof StationBinding.getPeersByNormName === 'function' && StationBinding.getPeersByNormName(curFromNorm).length >= 2;
            if (!selectedFromId && !curFromNorm) {
              AppState.routeMapPendingStation = null;
              if (rFromEl) {
                if (typeof StationBinding !== 'undefined') {
                  if (pickedId) StationBinding.bind(rFromEl, { id: pickedId, name: stName });
                  else StationBinding.setUnbound(rFromEl, stName);
                } else {
                  rFromEl.value = stName;
                }
              }
              if (pickedId && typeof recordStationUsage === 'function') recordStationUsage(pickedId, stName, true);
              if (typeof syncAllAcControls === 'function') syncAllAcControls();
              renderRouteMap(false);
              if (typeof syncJourneyOriginFromInput === 'function') {
                await syncJourneyOriginFromInput({ skipRenderResults: true });
              }
              await syncReachableFares(true);
              return;
            }
            const isSameFrom = selectedFromId ? (pickedId === selectedFromId) : (!curIsAmbiguousFrom && stNorm === curFromNorm);
            if (isSameFrom) {
              AppState.routeMapPendingStation = null;
              renderRouteMap(false);
              return;
            }
            recordRouteMapDirectionFromElement(stopEl);
            AppState.routeMapPendingStation = {
              id: pickedId,
              name: stName,
              fare: fareVal,
              lineName: currentLine.line_name
            };
            renderRouteMap(false);
          } else if (AppState.splitPickTarget === 'from') {
            AppState.routeMapPendingStation = null;
            await applySplitOriginStation({ id: pickedId, name: stName }, { routeMapMode: 'render-no-scroll' });
          } else if (AppState.splitPickTarget === 'via') {
            AppState.routeMapPendingStation = null;
            if (typeof hasResolvedSplitOrigin === 'function' && !hasResolvedSplitOrigin()) {
              await applySplitOriginStation({ id: pickedId, name: stName }, { routeMapMode: 'render-no-scroll' });
            } else if (pickedId) {
              const already = Array.isArray(AppState.splitMustStops) && AppState.splitMustStops.some((x) => x.id === pickedId);
              if (already && typeof removeSplitMustStopStation === 'function') {
                removeSplitMustStopStation(pickedId);
              } else if (typeof addSplitMustStopStation === 'function') {
                addSplitMustStopStation({ id: pickedId, name: stName });
              }
            }
          } else {
            AppState.routeMapPendingStation = null;
            if (typeof hasResolvedSplitOrigin === 'function' && !hasResolvedSplitOrigin()) {
              await applySplitOriginStation({ id: pickedId, name: stName }, { routeMapMode: 'render-no-scroll' });
            } else {
              const sToEl = document.getElementById('s-to');
              if (sToEl) {
                if (typeof StationBinding !== 'undefined') {
                  if (pickedId) StationBinding.bind(sToEl, { id: pickedId, name: stName });
                  else StationBinding.setUnbound(sToEl, stName);
                } else {
                  sToEl.value = stName;
                }
              }
              if (pickedId && typeof recordStationUsage === 'function') recordStationUsage(pickedId, stName, false);
              if (typeof sanitizeSplitMustStopsAgainstEndpoints === 'function') sanitizeSplitMustStopsAgainstEndpoints();
              if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
              if (typeof syncAllAcControls === 'function') syncAllAcControls();
              renderRouteMap(false);
              if (typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
            }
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
        const fareVal = getFareForStop(st);
        const isFrom = isStopMatchingFrom(st);
        const isTo = isStopMatchingTo(st);
        const isEndpoint = i === 0 || i === stations.length - 1;
        const isTransferAnchorSeg = Boolean(transferOriginInfo && i === transferOriginInfo.idx);
        const isTarget = overlayFare != null && !isFrom && fareVal === overlayFare;
        const isBandCandidate = overlayFare != null && !isFrom && !isTo && !isEndpoint && !isTransferAnchorSeg && fareVal !== undefined && fareVal > 0 && fareVal !== overlayFare;

        if (isTarget) {
          const items = [];
          const startIdx = i;
          while (i < stations.length) {
            const s2 = stations[i];
            const f2 = getFareForStop(s2);
            if (!isStopMatchingFrom(s2) && f2 === overlayFare) {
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
            const f2 = getFareForStop(s2);
            if (!isEnd2 && !isXfer2 && !isStopMatchingFrom(s2) && !isStopMatchingTo(s2) && f2 === fareVal) {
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
            const leftIsPaper = seg.startIdx > 0 && getLineEdgeArea(currentLine, stations[seg.startIdx - 1].station_id, stations[seg.startIdx].station_id) === 'NONE';
            const rightIsPaper = seg.endIdx < stations.length - 1 && getLineEdgeArea(currentLine, stations[seg.endIdx].station_id, stations[seg.endIdx + 1].station_id) === 'NONE';
            pillEl.innerHTML =
              '<div class="st-rail-row">' +
                (leftIsPaper
                  ? '<div class="st-rail-seg is-paper-rail' + leftEmpty + '" title="IC非対応区間（紙のきっぷ）"></div>'
                  : '<div class="st-rail-seg' + leftEmpty + '" style="background:' + lineColor + '"></div>') +
                '<span class="st-fold-node" aria-hidden="true">▸</span>' +
                (rightIsPaper
                  ? '<div class="st-rail-seg is-paper-rail' + rightEmpty + '" title="IC非対応区間（紙のきっぷ）"></div>'
                  : '<div class="st-rail-seg' + rightEmpty + '" style="background:' + lineColor + '"></div>') +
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

      renderRouteMapActionBar(fromEntry, selectedFromNorm, overlayFare, currentLine.line_name, selectedFromId, isAmbiguousFrom);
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
        const savedCurColor = typeof getLineColor === 'function' ? getLineColor(curLine) : '#0b6e4f';
        curBtn.setAttribute('aria-pressed', savedCur ? 'true' : 'false');
        if (savedCur && typeof renderTrainFaceIconHtml === 'function') {
          curBtn.innerHTML = renderTrainFaceIconHtml(savedCurColor, '', 'fav') + '<span>お気に入り中</span>';
        } else {
          curBtn.textContent = savedCur ? 'お気に入り中' : '＋ お気に入り';
        }
        curBtn.title = curLine
          ? (savedCur ? (curLine + ' をお気に入り路線から削除') : (curLine + ' をお気に入り路線に登録'))
          : '路線を選択してください';
      }

      const bar = document.getElementById('routemap-saved-bar');
      if (!bar) return;

      const availableSet = getAvailableLineNamesSet();
      const hasRegistry = availableSet.size > 0;
      const savedList = SavedNearLinesFav.getItems()
        .filter((ln) => !hasRegistry || availableSet.has(ln));
      AppState.savedNearLines = savedList;

      const baseCounts = new Map();
      for (const ln of savedList) {
        const bn = shortLineName(ln);
        baseCounts.set(bn, (baseCounts.get(bn) || 0) + 1);
      }

      const isReord = SavedNearLinesFav.isReordering();
      const chipsHtml = savedList.length > 0
        ? savedList.map((ln, idx) => {
            const color = getLineColor(ln);
            const bn = shortLineName(ln);
            const label = (baseCounts.get(bn) || 0) > 1 ? ln : bn;
            const isAct = ln === AppState.activeRouteLine;
            const dotColor = isAct ? getContrastTextColor(color) : color;
            const handleHtml = (isReord && SortableUI.supportsPointerDrag()) ? '<span class="trp-drag-handle" aria-hidden="true">⋮⋮</span>' : '';
            const moveHtml = SortableUI.renderItemMoveControlsHtml(SavedNearLinesFav, ln, idx, savedList.length);
            return '<span class="routemap-saved-chip' + (isAct ? ' active' : '') + '" data-sortable-key="' + escapeHtml(ln) + '">' +
              handleHtml +
              '<button type="button" class="routemap-saved-pick" data-saved-pick="' + escapeHtml(ln) + '" title="' + escapeHtml(ln) + ' を表示">' +
                '<span class="line-dot" style="background:' + dotColor + '"></span>' +
                '<span>' + escapeHtml(label) + '</span>' +
              '</button>' +
              moveHtml +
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
      capitalAddable.sort((a, b) => compareByCapitalLineOrder(a, b) || a.localeCompare(b, 'ja'));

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

      const sortToolbarHtml = savedList.length >= 2
        ? '<span class="trp-sort-toolbar">' +
            SortableUI.renderSortSelectHtml(SavedNearLinesFav, { ariaLabel: 'お気に入り路線の並び順' }) +
            SortableUI.renderReorderToggleHtml(SavedNearLinesFav) +
          '</span>'
        : '';

      bar.innerHTML =
        '<span class="routemap-saved-label">' + (typeof renderTrainFaceIconHtml === 'function' ? renderTrainFaceIconHtml('#b45309', '', 'fav') : '') + 'お気に入り路線' + (savedList.length > 0 ? '（' + savedList.length + '）' : '') + ':</span>' +
        sortToolbarHtml +
        '<div class="routemap-saved-chips">' + chipsHtml + '</div>' +
        '<div class="routemap-saved-add">' +
          '<select class="routemap-saved-add-select" id="routemap-saved-add-select" aria-label="お気に入り路線に追加する路線を選択"' + (addable.length === 0 ? ' disabled' : '') + '>' +
            addOptionsHtml +
          '</select>' +
          '<button type="button" class="routemap-saved-add-btn" id="btn-routemap-saved-add" disabled>追加</button>' +
        '</div>';

      SortableUI.bindSortSelect(bar, SavedNearLinesFav);
      SortableUI.bindReorderToggle(bar, SavedNearLinesFav);
      SortableUI.attachReorderHandlers(bar.querySelector('.routemap-saved-chips'), SavedNearLinesFav);

      bar.querySelectorAll('[data-saved-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (SavedNearLinesFav.isReordering()) return;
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
            const rawDotColor = isAct ? getContrastTextColor(color) : color;
            const dotColor = typeof sanitizeCssColor === 'function' ? sanitizeCssColor(rawDotColor, '#0b6e4f') : '#0b6e4f';
            return '<span class="routemap-near-item' + (isAct ? ' active' : '') + (isSav ? ' is-fav' : '') + '">' +
              '<button type="button" class="routemap-near-chip' + (isAct ? ' active' : '') + '" data-line-name="' + escapeHtml(c.lineName) + '">' +
                '<span class="line-dot" style="background:' + dotColor + '"></span>' +
                '<span>' + escapeHtml(shortLineName(c.lineName)) + '</span>' +
                '<span class="routemap-near-sub">(' + escapeHtml(sub) + ')</span>' +
              '</button>' +
              '<button type="button" class="routemap-near-save' + (isSav ? ' saved' : '') + '" data-near-save="' + escapeHtml(c.lineName) + '" aria-label="' + (isSav ? escapeHtml(c.lineName) + 'をお気に入り路線から解除' : escapeHtml(c.lineName) + 'をお気に入り路線に登録') + '" title="' + (isSav ? 'お気に入り路線から解除' : 'お気に入り路線に登録') + '">' + (isSav ? (typeof renderTrainFaceIconHtml === 'function' ? renderTrainFaceIconHtml(getLineColor(c.lineName), '', 'fav') : '済') : '＋') + '</button>' +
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
        const fromEntry = getActiveFromStation();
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
      const safeId = cand.stationId
        ? ((window.CSS && typeof window.CSS.escape === 'function') ? window.CSS.escape(cand.stationId) : cand.stationId)
        : '';
      const focusSel = safeId ? '.st-stop[data-station-id="' + safeId + '"]' : '.st-stop.selected-from';
      activateRouteLine(cand.lineName, !keepCollapsed, keepCollapsed ? undefined : focusSel);
      renderNearCandidatesBar();
      renderSavedNearLinesBar();
      syncNearLineHeaderSelect();
    }

    function showNearestRouteLineNotice(msg) {
      const nearBar = document.getElementById('routemap-near-bar');
      if (nearBar) {
        nearBar.classList.remove('hidden');
        nearBar.innerHTML =
          '<span class="chips-hint" role="status">' + escapeHtml(msg) + '</span>' +
          '<button type="button" class="routemap-near-close" id="btn-routemap-near-notice-close" title="通知を閉じる" aria-label="通知を閉じる">✕</button>';
        const closeBtn = document.getElementById('btn-routemap-near-notice-close');
        if (closeBtn) {
          closeBtn.addEventListener('click', () => {
            nearBar.classList.add('hidden');
            nearBar.innerHTML = '';
          });
        }
        return;
      }
      if (typeof console !== 'undefined' && typeof console.warn === 'function') {
        console.warn('[TRP]', msg);
      }
    }

    async function switchToNearestRouteLine() {
      const btn = document.getElementById('btn-routemap-near-line');
      if (btn && btn.disabled) return;
      const trackNearestRm = (ok, reason) => {
        if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
          Telemetry.track('nearest_station_used', { target: 'routemap', success: Boolean(ok), reason });
        }
      };
      if (!navigator.geolocation) {
        trackNearestRm(false, 'unsupported');
        showNearestRouteLineNotice('このブラウザでは位置情報が利用できません');
        return;
      }
      const defaultLabel = '📍 現在地付近';
      if (btn) {
        btn.disabled = true;
        btn.textContent = '測位中...';
      }
      navigator.geolocation.getCurrentPosition(async (pos) => {
        let nearestRmReported = false;
        try {
          const data = await apiGet('/api/nearest?lat=' + encodeURIComponent(pos.coords.latitude) + '&lng=' + encodeURIComponent(pos.coords.longitude) + '&limit=5');
          const stations = Array.isArray(data.stations) ? data.stations : [];
          await ensureStationsLoaded();
          const nearCandidates = [];
          const seenNearLines = new Set();
          for (const s of stations) {
            const normSt = normalizeNearestStation(s);
            const entry = normSt.id ? (StationRegistry.byId.get(normSt.id) || null) : findStationByInputValue(normSt.name);
            const lines = entry ? getStationLines({ station_id: entry.id }) : getStationLines(normalizeStationKey(normSt.name));
            const orderedLines = lines.slice().sort(compareByCapitalLineOrder);
            for (const ln of orderedLines) {
              if (seenNearLines.has(ln)) continue;
              seenNearLines.add(ln);
              nearCandidates.push({
                lineName: ln,
                stationId: entry ? String(entry.id) : '',
                stationName: entry ? entry.name : normSt.name,
                distText: normSt.distText
              });
            }
          }

          if (nearCandidates.length > 0) {
            AppState.nearLineCandidates = nearCandidates;
            renderNearCandidatesBar();
            nearestRmReported = true;
            trackNearestRm(true, 'ok');
            applyNearLineCandidate(nearCandidates[0]);
          } else {
            nearestRmReported = true;
            trackNearestRm(false, 'no_station');
            showNearestRouteLineNotice('現在地付近に収録路線が見つかりませんでした');
          }
        } catch (err) {
          if (!nearestRmReported) trackNearestRm(false, 'api_error');
          if (typeof console !== 'undefined' && typeof console.warn === 'function') {
            console.warn('[TRP] 現在地付近の路線取得に失敗:', err);
          }
          showNearestRouteLineNotice('現在地付近の路線取得に失敗しました');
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
        const geoReason = code === 1 ? 'denied' : (code === 3 ? 'timeout' : 'unavailable');
        trackNearestRm(false, geoReason);
        if (code === 1) showNearestRouteLineNotice('位置情報の取得が許可されませんでした');
        else if (code === 3) showNearestRouteLineNotice('位置情報の取得がタイムアウトしました');
        else showNearestRouteLineNotice('現在地を取得できませんでした');
      }, { enableHighAccuracy: false, timeout: 8000 });
    }

`;
