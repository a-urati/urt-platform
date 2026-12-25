export const BOOTSTRAP_SCRIPT = `
    function switchTab(mode) {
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
      if (prevMode !== mode) {
        const rFromEl = document.getElementById('r-from');
        const sFromEl = document.getElementById('s-from');
        if (mode === 'split') {
          const srcVal = rFromEl ? rFromEl.value.trim() : '';
          if (srcVal && sFromEl) {
            const changed = normalizeStationKey(sFromEl.value) !== normalizeStationKey(srcVal);
            if (changed) {
              originChangedOnSwitch = true;
              sFromEl.value = srcVal;
              syncSplitFares(true);
            } else if (!AppState.loadedSplitStationId) {
              syncSplitFares(false);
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
      if (originChangedOnSwitch) {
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
    bindSegmentGroup('seg-extra', (val) => { AppState.maxExtra = val; if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty(); });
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
      const sToEl = document.getElementById('s-to');
      const sToKanaBtn = document.getElementById('btn-s-to-kana');
      const sToHint = document.getElementById('s-to-origin-hint');
      const toTargetBtn = document.querySelector('#routemap-split-target button[data-target="to"]');
      const fromTargetBtn = document.querySelector('#routemap-split-target button[data-target="from"]');

      if (sToEl) {
        sToEl.disabled = !ready;
        sToEl.placeholder = ready
          ? '例: 横浜 / よこはま / 八王子'
          : '先に出発駅を選択してください';
      }
      if (sToKanaBtn) sToKanaBtn.disabled = !ready;
      if (sToHint) sToHint.classList.toggle('hidden', ready);
      if (toTargetBtn) {
        toTargetBtn.disabled = !ready;
        toTargetBtn.title = ready ? '' : '先に出発駅を選択してください';
      }
      if (!ready && AppState.splitPickTarget === 'to') {
        AppState.splitPickTarget = 'from';
        if (toTargetBtn) toTargetBtn.classList.remove('active');
        if (fromTargetBtn) fromTargetBtn.classList.add('active');
      }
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
      if (typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
    };
    const onSplitToPicked = () => {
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
    const sTargetCustomEl = document.getElementById('s-target-custom');
    if (sTargetCustomEl) {
      sTargetCustomEl.addEventListener('input', () => {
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
