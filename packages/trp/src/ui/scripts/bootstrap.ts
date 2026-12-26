export const BOOTSTRAP_SCRIPT = `
    function switchTab(mode, opts) {
      const skipAutoSync = Boolean(opts && opts.skipAutoSync);
      const prevMode = AppState.currentTab;
      AppState.currentTab = mode;
      document.getElementById('tab-reachable').classList.toggle('active', mode === 'reachable');
      document.getElementById('tab-split').classList.toggle('active', mode === 'split');
      document.getElementById('panel-reachable').classList.toggle('hidden', mode !== 'reachable');
      document.getElementById('panel-split').classList.toggle('hidden', mode !== 'split');
      document.getElementById('routemap-split-target').classList.toggle('hidden', mode !== 'split');
      closeAllKanaPickers();
      if (typeof closeAllAutocompletes === 'function') closeAllAutocompletes();

      syncPinnedFaresAcrossViews();
      let originChangedOnSwitch = false;
      if (!skipAutoSync && prevMode !== mode) {
        const rFromEl = document.getElementById('r-from');
        const sFromEl = document.getElementById('s-from');
        if (mode === 'split') {
          const srcVal = rFromEl ? rFromEl.value.trim() : '';
          const rawCarryFare = AppState.selectedReachableFare != null
            ? AppState.selectedReachableFare
            : AppState.lastReachableFare;
          const carryNum = Number(rawCarryFare);
          const carryFare = (Number.isFinite(carryNum) && carryNum > 0) ? carryNum : null;
          if (srcVal && sFromEl) {
            const changed = normalizeStationKey(sFromEl.value) !== normalizeStationKey(srcVal);
            if (changed) {
              originChangedOnSwitch = true;
              sFromEl.value = srcVal;
              syncSplitFares(true, { initialTargetFare: carryFare, replaceTargetFare: true });
            } else if (!AppState.loadedSplitStationId) {
              syncSplitFares(false, { initialTargetFare: carryFare });
            } else if (carryFare != null) {
              const customEl = document.getElementById('s-target-custom');
              const hasCustom = Boolean(customEl && customEl.value.trim());
              const hasSelected = Boolean(AppState.selectedTargetFares && AppState.selectedTargetFares.size > 0);
              if (!hasSelected && !hasCustom) {
                if (AppState.selectedTargetFares && typeof AppState.selectedTargetFares.add === 'function') {
                  AppState.selectedTargetFares.add(carryFare);
                }
                if (typeof renderSplitPinnedSummary === 'function') renderSplitPinnedSummary();
                if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
              }
            }
          }
        } else if (mode === 'reachable') {
          const srcVal = sFromEl ? sFromEl.value.trim() : '';
          if (srcVal && rFromEl) {
            const changed = normalizeStationKey(rFromEl.value) !== normalizeStationKey(srcVal);
            if (changed) {
              originChangedOnSwitch = true;
              rFromEl.value = srcVal;
              syncReachableFares(true);
            } else if (!AppState.loadedReachableStationId) {
              syncReachableFares(false);
            }
          }
        }
      }

      const resBox = document.getElementById('results');
      if (skipAutoSync || originChangedOnSwitch) {
        if (resBox) resBox.classList.add('hidden');
      } else if (mode === 'reachable') {
        const rVal = (document.getElementById('r-from').value || '').trim();
        if (rVal && AppState.lastReachableStations && AppState.lastReachableStations.length > 0) {
          AppState.lastSearchMode = 'reachable';
          renderReachableResults();
        } else if (resBox) {
          resBox.classList.add('hidden');
        }
      } else if (mode === 'split') {
        const sVal = (document.getElementById('s-from').value || '').trim();
        if (sVal && AppState.lastSplitData && AppState.lastSplitFromStation && AppState.lastSplitToStation) {
          AppState.lastSearchMode = 'split';
          renderSplitResults();
        } else if (resBox) {
          resBox.classList.add('hidden');
        }
      }

      const activeFromVal = mode === 'reachable'
        ? (document.getElementById('r-from').value || '')
        : (document.getElementById('s-from').value || '');
      const activeSt = findStationByInputValue(activeFromVal);
      if (activeSt) syncRouteMapToStation(activeSt, '.st-stop.selected-from');
      else renderRouteMap(false);
      if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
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

    bindSegmentGroup('seg-stops', (val) => { AppState.maxStops = val; if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty(); });
    bindSegmentGroup('seg-extra', (val) => { const cap = (typeof RankingUnlockPolicy !== 'undefined' && typeof RankingUnlockPolicy.getMaxSplitExtra === 'function') ? RankingUnlockPolicy.getMaxSplitExtra() : 500; AppState.maxExtra = Math.max(0, Math.min(val, cap)); if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty(); });
    bindSegmentGroup('seg-split-suica', (val) => { AppState.splitSuicaOnly = val === 1; if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty(); });
    bindSegmentGroup('seg-split-backtrack', (val) => { AppState.splitAllowBacktrack = val === 1; if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty(); });

    function hasResolvedSplitOrigin() {
      const sFromEl = document.getElementById('s-from');
      const raw = (sFromEl ? sFromEl.value : '').trim();
      if (!raw) return false;
      if (AppState.loadedSplitStationId) return true;
      return Boolean(findStationByInputValue(raw));
    }

    function syncSplitOriginGuard() {
      const ready = hasResolvedSplitOrigin();
      const sFromEl = document.getElementById('s-from');
      const sToEl = document.getElementById('s-to');
      const sToField = document.getElementById('s-to-field');
      const sToKanaBtn = document.getElementById('btn-s-to-kana');
      const sToHint = document.getElementById('s-to-origin-hint');
      const swapBtn = document.getElementById('btn-s-swap');
      const toTargetBtn = document.querySelector('#routemap-split-target button[data-target="to"]');
      const fromTargetBtn = document.querySelector('#routemap-split-target button[data-target="from"]');

      if (sToField) sToField.classList.toggle('is-origin-pending', !ready);
      if (sToEl) {
        sToEl.disabled = !ready;
        sToEl.placeholder = ready
          ? '例: 横浜 / よこはま / 八王子'
          : '先に出発駅を選択してください';
        if (ready) sToEl.removeAttribute('aria-describedby');
        else sToEl.setAttribute('aria-describedby', 's-to-origin-hint');
      }
      if (!ready && typeof syncSplitSearchButtonDirty === 'function') syncSplitSearchButtonDirty(false);
      if (sToKanaBtn) sToKanaBtn.disabled = !ready;
      if (sToHint) sToHint.classList.toggle('hidden', ready);
      if (toTargetBtn) {
        toTargetBtn.disabled = !ready;
        toTargetBtn.title = ready ? '' : '先に出発駅を選択してください';
      }
      if (!ready) {
        const sToAc = typeof AutocompleteControllers !== 'undefined' ? AutocompleteControllers.get('s-to') : null;
        if (sToAc && typeof sToAc.close === 'function') sToAc.close();
        const sToKp = typeof KanaPickerControllers !== 'undefined' ? KanaPickerControllers.get('s-to') : null;
        if (sToKp && typeof sToKp.close === 'function') sToKp.close();
      }
      if (!ready && AppState.splitPickTarget === 'to') {
        AppState.splitPickTarget = 'from';
        if (toTargetBtn) toTargetBtn.classList.remove('active');
        if (fromTargetBtn) fromTargetBtn.classList.add('active');
      }
      if (swapBtn) {
        const canSwap = Boolean(sFromEl && sFromEl.value.trim() && sToEl && sToEl.value.trim());
        swapBtn.disabled = !canSwap;
        swapBtn.title = canSwap
          ? '出発駅と到着駅を入れ替え'
          : '出発駅と到着駅の両方を入力すると入れ替えできます';
      }
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
    }

    async function swapSplitStations() {
      const sFromEl = document.getElementById('s-from');
      const sToEl = document.getElementById('s-to');
      if (!sFromEl || !sToEl) return;
      const fromVal = sFromEl.value.trim();
      const toVal = sToEl.value.trim();
      if (!fromVal || !toVal) return;

      closeAllKanaPickers();
      if (typeof closeAllAutocompletes === 'function') closeAllAutocompletes();
      sFromEl.value = toVal;
      sToEl.value = fromVal;
      syncSplitOriginGuard();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      renderFrequentOriginsFor('s-freq-origins', 's-from', onSplitFromPicked);
      const nextFromSt = findStationByInputValue(sFromEl.value);
      if (nextFromSt) syncRouteMapToStation(nextFromSt, '.st-stop.selected-from');
      else renderRouteMap(false);
      await syncSplitFares(true);
      syncSplitOriginGuard();
      if (typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
    }

    document.querySelectorAll('#routemap-split-target button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#routemap-split-target button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        AppState.splitPickTarget = btn.dataset.target || 'from';
      });
    });

    document.getElementById('tab-reachable').addEventListener('click', () => {
      switchTab('reachable');
      requestAnimationFrame(() => snapRouteMapToOrigin('smooth'));
    });
    document.getElementById('tab-split').addEventListener('click', () => {
      switchTab('split');
      requestAnimationFrame(() => snapRouteMapToOrigin('smooth'));
    });

    const onSplitFromPicked = async (forceReload) => {
      await syncSplitFares(forceReload);
      syncSplitOriginGuard();
      if (typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
    };
    const onSplitToPicked = () => {
      const sToEl = document.getElementById('s-to');
      if (sToEl && !sToEl.value.trim()) {
        AppState.lastSplitData = null;
        AppState.lastSplitToStation = null;
        AppState.lastSplitQuery = null;
        if (AppState.lastSplitAltSwapMap) AppState.lastSplitAltSwapMap.clear();
        if (AppState.lastSearchMode === 'split') {
          AppState.lastSearchMode = '';
          const resBox = document.getElementById('results');
          if (resBox) resBox.classList.add('hidden');
        }
        if (typeof syncSplitSearchButtonDirty === 'function') syncSplitSearchButtonDirty(false);
      }
      syncSplitOriginGuard();
      if (typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
    };

    setupKanaPicker('r-from', 'btn-r-from-kana', 'kp-r-from', syncReachableFares, '.st-stop.selected-from');
    setupKanaPicker('s-from', 'btn-s-from-kana', 'kp-s-from', onSplitFromPicked, '.st-stop.selected-from');
    setupKanaPicker('s-to', 'btn-s-to-kana', 'kp-s-to', onSplitToPicked, '.st-stop.selected-to');

    document.getElementById('r-from').addEventListener('input', () => renderFrequentOriginsFor('r-freq-origins', 'r-from', syncReachableFares));
    document.getElementById('s-from').addEventListener('input', () => {
      renderFrequentOriginsFor('s-freq-origins', 's-from', onSplitFromPicked);
      syncSplitOriginGuard();
    });
    document.getElementById('s-to').addEventListener('input', () => {
      syncSplitOriginGuard();
    });
    const sSwapBtn = document.getElementById('btn-s-swap');
    if (sSwapBtn) {
      sSwapBtn.addEventListener('click', swapSplitStations);
    }
    const sTargetCustomEl = document.getElementById('s-target-custom');
    if (sTargetCustomEl) {
      sTargetCustomEl.addEventListener('input', () => {
        if (typeof renderSplitTargetSelectedBar === 'function') renderSplitTargetSelectedBar();
        if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
      });
    }
    setupAutocomplete('r-from', 'ac-r-from', syncReachableFares, '.st-stop.selected-from');
    setupAutocomplete('s-from', 'ac-s-from', onSplitFromPicked, '.st-stop.selected-from');
    setupAutocomplete('s-to', 'ac-s-to', onSplitToPicked, '.st-stop.selected-to');

    document.getElementById('btn-r-nearest').addEventListener('click', () => loadNearestStations('r-from', 'r-nearest-chips'));
    document.getElementById('btn-s-nearest').addEventListener('click', () => loadNearestStations('s-from', 's-nearest-chips'));
    document.getElementById('btn-s-search').addEventListener('click', runSplitSearch);


    syncSplitOriginGuard();
    const nearLineBtn = document.getElementById('btn-routemap-near-line');
    if (nearLineBtn) nearLineBtn.addEventListener('click', switchToNearestRouteLine);
    renderFrequentOriginsChips();
    syncNearLineHeaderSelect();
    renderSavedNearLinesBar();
    renderSourceChips();
    renderRouteMap(false);
    ensureStationsLoaded();
    preloadFareCatalogAndCleanPins();
  
    (function initIosFontScaleToggle() {
      const btn = document.getElementById('ios-font-toggle');
      if (!btn) return;
      const ua = navigator.userAgent || '';
      const isIOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
      if (!isIOS) return;

      const STORAGE_KEY = 'trp_ios_font_scale_v1';
      const LEVELS = [
        { pct: 100, label: '文字 標準' },
        { pct: 125, label: '文字 大' },
        { pct: 150, label: '文字 特大' },
      ];
      let idx = 0;
      const saved = Number(readStorage(STORAGE_KEY, ''));
      const found = LEVELS.findIndex((lv) => lv.pct === saved);
      if (found >= 0) idx = found;

      const applyLevel = () => {
        const lv = LEVELS[idx] || LEVELS[0];
        document.documentElement.style.fontSize = lv.pct === 100 ? '' : (lv.pct + '%');
        btn.textContent = lv.label;
        btn.classList.toggle('is-scaled', lv.pct > 100);
        btn.setAttribute('aria-pressed', lv.pct > 100 ? 'true' : 'false');
      };

      btn.classList.remove('hidden');
      applyLevel();
      btn.addEventListener('click', () => {
        idx = (idx + 1) % LEVELS.length;
        writeStorage(STORAGE_KEY, String(LEVELS[idx].pct));
        applyLevel();
      });
    })();
`;
