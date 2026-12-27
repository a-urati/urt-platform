export const BOOTSTRAP_SCRIPT = `
    function switchTab(mode, opts) {
      const skipAutoSync = Boolean(opts && opts.skipAutoSync);
      const prevMode = AppState.currentTab;
      AppState.currentTab = mode;
      const tabReachableEl = document.getElementById('tab-reachable');
      const tabSplitEl = document.getElementById('tab-split');
      const panelReachableEl = document.getElementById('panel-reachable');
      const panelSplitEl = document.getElementById('panel-split');
      const rmSplitTargetEl = document.getElementById('routemap-split-target');
      if (tabReachableEl) tabReachableEl.classList.toggle('active', mode === 'reachable');
      if (tabSplitEl) tabSplitEl.classList.toggle('active', mode === 'split');
      if (panelReachableEl) panelReachableEl.classList.toggle('hidden', mode !== 'reachable');
      if (panelSplitEl) panelSplitEl.classList.toggle('hidden', mode !== 'split');
      if (rmSplitTargetEl) rmSplitTargetEl.classList.toggle('hidden', mode !== 'split');
      closeAllKanaPickers();
      if (typeof closeAllAutocompletes === 'function') closeAllAutocompletes();
      if (mode === 'split' && typeof JourneyState !== 'undefined') {
        JourneyState.collapsed = true;
        JourneyState.goalEditorOpen = false;
        if (typeof closeGoalPickersIfOpen === 'function') closeGoalPickersIfOpen();
        if (typeof renderJourneyBuilderBar === 'function') renderJourneyBuilderBar();
        if (typeof syncJourneyMiniDockVisibility === 'function') syncJourneyMiniDockVisibility();
      }

      syncPinnedFaresAcrossViews();
      let originChangedOnSwitch = false;
      if (!skipAutoSync && prevMode !== mode) {
        const rFromEl = document.getElementById('r-from');
        const sFromEl = document.getElementById('s-from');
        if (mode === 'split') {
          const carrySpec = typeof getJourneySplitCarrySpec === 'function' ? getJourneySplitCarrySpec() : null;
          const shouldCarryJourney = Boolean(
            carrySpec &&
            (!AppState.lastSplitData || (typeof JourneyState !== 'undefined' && JourneyState.lastCarriedSplitSig !== carrySpec.sig))
          );
          if (shouldCarryJourney && typeof openJourneyInSplitCompare === 'function') {
            originChangedOnSwitch = true;
            openJourneyInSplitCompare({ fromTabSwitch: true, includeVias: true });
          } else {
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
          }
        } else if (mode === 'reachable') {
          const srcVal = sFromEl ? sFromEl.value.trim() : '';
          if (srcVal && rFromEl) {
            const changed = normalizeStationKey(rFromEl.value) !== normalizeStationKey(srcVal);
            if (changed) {
              originChangedOnSwitch = true;
              rFromEl.value = srcVal;
              if (typeof syncJourneyOriginFromInput === 'function') syncJourneyOriginFromInput({ skipRenderResults: true });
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
        const rFromInput = document.getElementById('r-from');
        const rVal = (rFromInput ? rFromInput.value : '').trim();
        if (rVal && AppState.lastReachableStations && AppState.lastReachableStations.length > 0) {
          AppState.lastSearchMode = 'reachable';
          renderReachableResults();
        } else if (resBox) {
          resBox.classList.add('hidden');
        }
      } else if (mode === 'split') {
        const sFromInput = document.getElementById('s-from');
        const sVal = (sFromInput ? sFromInput.value : '').trim();
        if (sVal && AppState.lastSplitData && AppState.lastSplitFromStation && AppState.lastSplitToStation) {
          AppState.lastSearchMode = 'split';
          renderSplitResults();
        } else if (resBox) {
          resBox.classList.add('hidden');
        }
      }

      const activeFromEl = document.getElementById(mode === 'reachable' ? 'r-from' : 's-from');
      const activeFromVal = activeFromEl ? (activeFromEl.value || '') : '';
      const activeSt = findStationByInputValue(activeFromVal);
      if (activeSt) syncRouteMapToStation(activeSt, '.st-stop.selected-from');
      else renderRouteMap(false);
      if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      if (typeof renderJourneyBuilderBar === 'function') renderJourneyBuilderBar();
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

    function getMaxSplitMustStopsLimit() {
      return (typeof RankingUnlockPolicy !== 'undefined' && typeof RankingUnlockPolicy.getMaxSplitMustStops === 'function')
        ? RankingUnlockPolicy.getMaxSplitMustStops()
        : 3;
    }

    function setSplitMaxStopsUi(val) {
      const nextVal = Math.max(1, Math.min(3, Number(val) || 2));
      AppState.maxStops = nextVal;
      document.querySelectorAll('#seg-stops .seg-btn').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.val) === nextVal);
      });
    }

    let splitMustStopNoticeTimer = null;
    function showSplitMustStopNotice(msg) {
      const el = document.getElementById('s-must-stop-notice');
      if (!el) return;
      if (splitMustStopNoticeTimer) clearTimeout(splitMustStopNoticeTimer);
      if (!msg) {
        el.textContent = '';
        el.classList.add('hidden');
        return;
      }
      el.textContent = msg;
      el.classList.remove('hidden');
      splitMustStopNoticeTimer = setTimeout(() => {
        splitMustStopNoticeTimer = null;
        el.textContent = '';
        el.classList.add('hidden');
      }, 3600);
    }

    function renderSplitMustStopChips() {
      const box = document.getElementById('s-must-stop-chips');
      const cntEl = document.getElementById('s-must-stop-count');
      const limit = getMaxSplitMustStopsLimit();
      const list = Array.isArray(AppState.splitMustStops) ? AppState.splitMustStops : [];
      if (cntEl) cntEl.textContent = list.length + ' / ' + limit + '駅';
      if (!box) return;
      if (list.length === 0) {
        box.innerHTML = '';
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      box.innerHTML = list.map((st) => {
        const rawDotColor = typeof getPrimaryLineColor === 'function' ? getPrimaryLineColor({ station_id: st.id }) : '#0b6e4f';
        const dotColor = typeof sanitizeCssColor === 'function' ? sanitizeCssColor(rawDotColor, '#0b6e4f') : '#0b6e4f';
        return '<span class="split-must-stop-chip" role="listitem" data-must-stop-id="' + escapeHtml(st.id) + '">' +
          '<span class="line-dot" style="background:' + dotColor + ';"></span>' +
          '<span>' + escapeHtml(st.name) + '</span>' +
          '<button type="button" class="split-must-stop-remove" data-remove-must-stop="' + escapeHtml(st.id) + '" aria-label="' + escapeHtml(st.name) + 'を解除" title="解除">×</button>' +
        '</span>';
      }).join('');
      box.querySelectorAll('[data-remove-must-stop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          removeSplitMustStopStation(btn.getAttribute('data-remove-must-stop'));
        });
      });
    }

    function sanitizeSplitMustStopsAgainstEndpoints() {
      if (!Array.isArray(AppState.splitMustStops) || AppState.splitMustStops.length === 0) return;
      const fromEl = document.getElementById('s-from');
      const toEl = document.getElementById('s-to');
      const fromSt = fromEl ? findStationByInputValue(fromEl.value) : null;
      const toSt = toEl ? findStationByInputValue(toEl.value) : null;
      const blockedIds = new Set([fromSt && fromSt.id, toSt && toSt.id].filter(Boolean));
      const removedNames = [];
      AppState.splitMustStops = AppState.splitMustStops.filter((st) => {
        if (blockedIds.has(st.id)) {
          removedNames.push(st.name);
          return false;
        }
        return true;
      });
      if (removedNames.length > 0) {
        renderSplitMustStopChips();
        showSplitMustStopNotice('発着駅と重複したため必須途中下車から除外しました: ' + removedNames.join('・'));
        if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
      }
    }

    // 【将来接続ハブ】[FUTURE_STATION_SHEET_HOOK:ADD_MUST_STOP]
    // フォーム・路線図・駅情報シート・saiji祭事カードなど外部UIからワンタップで必須途中下車駅を追加する共通入口。
    function addSplitMustStopStation(stationObj, opts) {
      const st = stationObj && stationObj.id
        ? (StationRegistry.byId.get(String(stationObj.id)) || { id: String(stationObj.id), name: cleanDisplayStation(stationObj.name || stationObj.station_name || '') })
        : (stationObj && stationObj.name ? findStationByInputValue(stationObj.name) : null);
      if (!st || !st.id || !st.name) return false;
      const fromEl = document.getElementById('s-from');
      const toEl = document.getElementById('s-to');
      const fromSt = fromEl ? findStationByInputValue(fromEl.value) : null;
      const toSt = toEl ? findStationByInputValue(toEl.value) : null;
      if ((fromSt && fromSt.id === st.id) || (toSt && toSt.id === st.id)) {
        showSplitMustStopNotice('出発駅・到着駅と同じ駅は必須途中下車に指定できません。');
        return false;
      }
      if (!Array.isArray(AppState.splitMustStops)) AppState.splitMustStops = [];
      if (AppState.splitMustStops.some((x) => x.id === st.id)) {
        showSplitMustStopNotice('「' + st.name + '」はすでに指定済みです。');
        return false;
      }
      const limit = getMaxSplitMustStopsLimit();
      if (AppState.splitMustStops.length >= limit) {
        showSplitMustStopNotice('必須途中下車駅は最大' + limit + '駅までです。不要な駅の×で解除すると追加できます。');
        return false;
      }
      AppState.splitMustStops.push({ id: st.id, name: st.name });
      let autoMsg = '';
      if (AppState.maxStops < AppState.splitMustStops.length) {
        setSplitMaxStopsUi(AppState.splitMustStops.length);
        autoMsg = '（途中下車の最大回数を' + AppState.splitMustStops.length + '回に自動調整しました）';
      }
      renderSplitMustStopChips();
      if (autoMsg) showSplitMustStopNotice('「' + st.name + '」を追加しました' + autoMsg);
      else showSplitMustStopNotice('');
      if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
      if (typeof renderRouteMap === 'function') renderRouteMap(false);
      if (!(opts && opts.skipAutoSearch) && typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
      return true;
    }

    function removeSplitMustStopStation(stationId, opts) {
      if (!stationId || !Array.isArray(AppState.splitMustStops)) return false;
      const before = AppState.splitMustStops.length;
      AppState.splitMustStops = AppState.splitMustStops.filter((x) => x.id !== String(stationId));
      if (AppState.splitMustStops.length === before) return false;
      renderSplitMustStopChips();
      if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
      if (typeof renderRouteMap === 'function') renderRouteMap(false);
      if (!(opts && opts.skipAutoSearch) && typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
      return true;
    }

    bindSegmentGroup('seg-stops', (val) => {
      const minReq = Array.isArray(AppState.splitMustStops) ? AppState.splitMustStops.length : 0;
      if (minReq > val) {
        setSplitMaxStopsUi(minReq);
        showSplitMustStopNotice('必須途中下車駅が' + minReq + '駅あるため、最大回数は' + minReq + '回以上に保たれます。');
        return;
      }
      AppState.maxStops = val;
      if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
    });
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
      const sMustField = document.getElementById('s-must-stops-field');
      const sMustEl = document.getElementById('s-must-stop-input');
      const sMustKanaBtn = document.getElementById('btn-s-must-stop-kana');
      const swapBtn = document.getElementById('btn-s-swap');
      const toTargetBtn = document.querySelector('#routemap-split-target button[data-target="to"]');
      const viaTargetBtn = document.querySelector('#routemap-split-target button[data-target="via"]');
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
      if (sMustField) sMustField.classList.toggle('is-origin-pending', !ready);
      if (sMustEl) {
        sMustEl.disabled = !ready;
        sMustEl.placeholder = ready
          ? '例: 品川 / 大宮 / 中野（追加して複数指定可）'
          : '先に出発駅を選択してください';
      }
      if (sMustKanaBtn) sMustKanaBtn.disabled = !ready;
      if (toTargetBtn) {
        toTargetBtn.disabled = !ready;
        toTargetBtn.title = ready ? '' : '先に出発駅を選択してください';
      }
      if (viaTargetBtn) {
        viaTargetBtn.disabled = !ready;
        viaTargetBtn.title = ready ? '' : '先に出発駅を選択してください';
      }
      if (!ready) {
        const sToAc = typeof AutocompleteControllers !== 'undefined' ? AutocompleteControllers.get('s-to') : null;
        if (sToAc && typeof sToAc.close === 'function') sToAc.close();
        const sToKp = typeof KanaPickerControllers !== 'undefined' ? KanaPickerControllers.get('s-to') : null;
        if (sToKp && typeof sToKp.close === 'function') sToKp.close();
        const sMustAc = typeof AutocompleteControllers !== 'undefined' ? AutocompleteControllers.get('s-must-stop-input') : null;
        if (sMustAc && typeof sMustAc.close === 'function') sMustAc.close();
        const sMustKp = typeof KanaPickerControllers !== 'undefined' ? KanaPickerControllers.get('s-must-stop-input') : null;
        if (sMustKp && typeof sMustKp.close === 'function') sMustKp.close();
      }
      if (!ready && (AppState.splitPickTarget === 'to' || AppState.splitPickTarget === 'via')) {
        AppState.splitPickTarget = 'from';
        if (toTargetBtn) toTargetBtn.classList.remove('active');
        if (viaTargetBtn) viaTargetBtn.classList.remove('active');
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

    const tabReachableBtn = document.getElementById('tab-reachable');
    if (tabReachableBtn) {
      tabReachableBtn.addEventListener('click', () => {
        switchTab('reachable');
        requestAnimationFrame(() => snapRouteMapToOrigin('smooth'));
      });
    }
    const tabSplitBtn = document.getElementById('tab-split');
    if (tabSplitBtn) {
      tabSplitBtn.addEventListener('click', () => {
        switchTab('split');
        requestAnimationFrame(() => snapRouteMapToOrigin('smooth'));
      });
    }

    const onReachableFromPicked = async (forceReload) => {
      if (typeof syncJourneyOriginFromInput === 'function') {
        await syncJourneyOriginFromInput({ skipRenderResults: true });
      }
      await syncReachableFares(forceReload);
      if (typeof syncJourneyOriginFromInput === 'function') {
        await syncJourneyOriginFromInput({ skipRenderResults: true });
      }
    };

    const onSplitFromPicked = async (forceReload) => {
      sanitizeSplitMustStopsAgainstEndpoints();
      await syncSplitFares(forceReload);
      syncSplitOriginGuard();
      if (typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
    };
    const onSplitToPicked = () => {
      sanitizeSplitMustStopsAgainstEndpoints();
      const sToEl = document.getElementById('s-to');
      if (sToEl && !sToEl.value.trim()) {
        if (typeof resetSplitSearchState === 'function') {
          resetSplitSearchState({ clearStation: false, clearTargetSelection: false, clearFromStation: false });
        }
      }
      syncSplitOriginGuard();
      if (typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
    };
    const onSplitMustStopPicked = () => {
      const inputEl = document.getElementById('s-must-stop-input');
      if (!inputEl) return;
      const raw = (inputEl.value || '').trim();
      if (!raw) return;
      const st = findStationByInputValue(raw);
      if (st) {
        addSplitMustStopStation(st);
        inputEl.value = '';
        if (typeof syncAllAcControls === 'function') syncAllAcControls();
      }
    };

    const goalPickerOpts = { getStationBadge: typeof getJourneyGoalStationBadge === 'function' ? getJourneyGoalStationBadge : null };
    const originPickerOpts = { getStationBadge: typeof getReachableOriginStationBadge === 'function' ? getReachableOriginStationBadge : null };
    setupKanaPicker('r-from', 'btn-r-from-kana', 'kp-r-from', onReachableFromPicked, '.st-stop.selected-from', originPickerOpts);
    setupKanaPicker('s-from', 'btn-s-from-kana', 'kp-s-from', onSplitFromPicked, '.st-stop.selected-from');
    setupKanaPicker('s-to', 'btn-s-to-kana', 'kp-s-to', onSplitToPicked, '.st-stop.selected-to');
    setupKanaPicker('s-must-stop-input', 'btn-s-must-stop-kana', 'kp-s-must-stop', onSplitMustStopPicked, '.st-stop.selected-via');
    if (document.getElementById('j-goal') && typeof onJourneyGoalPicked === 'function') {
      setupKanaPicker('j-goal', 'btn-j-goal-kana', 'kp-j-goal', onJourneyGoalPicked, '.st-stop.selected-to', goalPickerOpts);
    }

    const rFromInputBind = document.getElementById('r-from');
    if (rFromInputBind) {
      rFromInputBind.addEventListener('input', () => renderFrequentOriginsFor('r-freq-origins', 'r-from', onReachableFromPicked));
    }
    const sFromInputBind = document.getElementById('s-from');
    if (sFromInputBind) {
      sFromInputBind.addEventListener('input', () => {
        renderFrequentOriginsFor('s-freq-origins', 's-from', onSplitFromPicked);
        syncSplitOriginGuard();
      });
    }
    const sToInputBind = document.getElementById('s-to');
    if (sToInputBind) {
      sToInputBind.addEventListener('input', () => {
        syncSplitOriginGuard();
      });
    }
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
    setupAutocomplete('r-from', 'ac-r-from', onReachableFromPicked, '.st-stop.selected-from', originPickerOpts);
    setupAutocomplete('s-from', 'ac-s-from', onSplitFromPicked, '.st-stop.selected-from');
    setupAutocomplete('s-to', 'ac-s-to', onSplitToPicked, '.st-stop.selected-to');
    setupAutocomplete('s-must-stop-input', 'ac-s-must-stop', onSplitMustStopPicked, '.st-stop.selected-via');
    if (document.getElementById('j-goal') && typeof onJourneyGoalPicked === 'function') {
      setupAutocomplete('j-goal', 'ac-j-goal', onJourneyGoalPicked, '.st-stop.selected-to', goalPickerOpts);
    }

    const btnRNearest = document.getElementById('btn-r-nearest');
    if (btnRNearest) btnRNearest.addEventListener('click', () => loadNearestStations('r-from', 'r-nearest-chips'));
    const btnSNearest = document.getElementById('btn-s-nearest');
    if (btnSNearest) btnSNearest.addEventListener('click', () => loadNearestStations('s-from', 's-nearest-chips'));
    const btnSSearch = document.getElementById('btn-s-search');
    if (btnSSearch) btnSSearch.addEventListener('click', runSplitSearch);


    renderSplitMustStopChips();
    syncSplitOriginGuard();
    const nearLineBtn = document.getElementById('btn-routemap-near-line');
    if (nearLineBtn) nearLineBtn.addEventListener('click', switchToNearestRouteLine);
    renderFrequentOriginsChips();
    syncNearLineHeaderSelect();
    renderSavedNearLinesBar();
    renderSourceChips();
    renderRouteMap(false);
    Promise.resolve(ensureStationsLoaded()).then(() => {
      if (typeof syncJourneyOriginFromInput === 'function') {
        syncJourneyOriginFromInput({ skipRenderResults: true });
      }
    });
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
