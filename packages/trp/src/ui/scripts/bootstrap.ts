export const BOOTSTRAP_SCRIPT = `
    function switchTab(mode, opts) {
      const skipAutoSync = Boolean(opts && opts.skipAutoSync);
      const prevMode = AppState.currentTab;
      AppState.currentTab = mode;
      if (!skipAutoSync && prevMode && prevMode !== mode && typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
        Telemetry.track('tab_switch', { from_tab: prevMode, to_tab: mode });
      }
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
      const advisorEl = document.getElementById('line-advisor-panel');
      if (advisorEl) {
        advisorEl.classList.toggle('hidden', mode !== 'reachable');
        if (mode === 'reachable' && AppState.lineAdvisorOpen && typeof syncLineAdvisorPanel === 'function') {
          const prefLine = AppState.activeRouteLine || (typeof lineAdvisorSyncedLine === 'string' ? lineAdvisorSyncedLine : '');
          syncLineAdvisorPanel(prefLine ? { preferredLine: prefLine } : undefined);
        }
      }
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
              const hasSwSB = typeof StationBinding !== 'undefined' && StationBinding && typeof StationBinding.read === 'function';
              const swSrcBound = (hasSwSB && rFromEl) ? StationBinding.read(rFromEl) : null;
              const swDstBound = (hasSwSB && sFromEl) ? StationBinding.read(sFromEl) : null;
              const swSrcId = (swSrcBound && swSrcBound.id) ? String(swSrcBound.id) : '';
              const swDstId = (swDstBound && swDstBound.id) ? String(swDstBound.id) : '';
              let changed = false;
              if (swSrcId && swDstId) {
                changed = swSrcId !== swDstId;
              } else if (swSrcId && !swDstId) {
                changed = true;
              } else if (!swSrcId && swDstId) {
                const isAmbSrc = hasSwSB && typeof StationBinding.getPeersByNormName === 'function' && StationBinding.getPeersByNormName(srcVal).length >= 2;
                changed = normalizeStationKey(sFromEl.value) !== normalizeStationKey(srcVal) || isAmbSrc;
              } else {
                changed = normalizeStationKey(sFromEl.value) !== normalizeStationKey(srcVal);
              }
              if (changed) {
                originChangedOnSwitch = true;
                if (hasSwSB) {
                  if (swSrcBound && swSrcBound.id) StationBinding.bind(sFromEl, swSrcBound);
                  else StationBinding.setUnbound(sFromEl, srcVal);
                } else {
                  sFromEl.value = srcVal;
                }
                if (typeof syncAllAcControls === 'function') syncAllAcControls();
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
            const hasSwSB = typeof StationBinding !== 'undefined' && StationBinding && typeof StationBinding.read === 'function';
            const swSrcBound = (hasSwSB && sFromEl) ? StationBinding.read(sFromEl) : null;
            const swDstBound = (hasSwSB && rFromEl) ? StationBinding.read(rFromEl) : null;
            const swSrcId = (swSrcBound && swSrcBound.id) ? String(swSrcBound.id) : '';
            const swDstId = (swDstBound && swDstBound.id) ? String(swDstBound.id) : '';
            let changed = false;
            if (swSrcId && swDstId) {
              changed = swSrcId !== swDstId;
            } else if (swSrcId && !swDstId) {
              changed = true;
            } else if (!swSrcId && swDstId) {
              const isAmbSrc = hasSwSB && typeof StationBinding.getPeersByNormName === 'function' && StationBinding.getPeersByNormName(srcVal).length >= 2;
              changed = normalizeStationKey(rFromEl.value) !== normalizeStationKey(srcVal) || isAmbSrc;
            } else {
              changed = normalizeStationKey(rFromEl.value) !== normalizeStationKey(srcVal);
            }
            if (changed) {
              originChangedOnSwitch = true;
              if (hasSwSB) {
                if (swSrcBound && swSrcBound.id) StationBinding.bind(rFromEl, swSrcBound);
                else StationBinding.setUnbound(rFromEl, srcVal);
              } else {
                rFromEl.value = srcVal;
              }
              if (typeof syncAllAcControls === 'function') syncAllAcControls();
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
      const activeSt = activeFromEl ? ((typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function') ? StationBinding.resolveInputSync(activeFromEl) : findStationByInputValue(activeFromEl.value || '')) : null;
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
      const hasInputSync = typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function';
      const fromSt = fromEl ? (hasInputSync ? StationBinding.resolveInputSync(fromEl) : findStationByInputValue(fromEl.value)) : null;
      const toSt = toEl ? (hasInputSync ? StationBinding.resolveInputSync(toEl) : findStationByInputValue(toEl.value)) : null;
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
      const hasInputSync = typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function';
      const fromSt = fromEl ? (hasInputSync ? StationBinding.resolveInputSync(fromEl) : findStationByInputValue(fromEl.value)) : null;
      const toSt = toEl ? (hasInputSync ? StationBinding.resolveInputSync(toEl) : findStationByInputValue(toEl.value)) : null;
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
      const resolved = (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function')
        ? StationBinding.resolveInputSync(sFromEl)
        : findStationByInputValue(raw);
      if (resolved) return true;
      if (AppState.loadedSplitStationId) {
        const loadedSt = (typeof StationRegistry !== 'undefined' && StationRegistry.byId)
          ? StationRegistry.byId.get(String(AppState.loadedSplitStationId))
          : null;
        if (!loadedSt) return true;
        if (typeof StationBinding !== 'undefined' && typeof StationBinding.isAmbiguousName === 'function' && StationBinding.isAmbiguousName(loadedSt.name)) {
          return false;
        }
        return normalizeStationKey(loadedSt.name) === normalizeStationKey(raw);
      }
      return false;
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

      const hasSwapSB = typeof StationBinding !== 'undefined' && StationBinding && typeof StationBinding.read === 'function';
      const fromBound = hasSwapSB ? StationBinding.read(sFromEl) : null;
      const toBound = hasSwapSB ? StationBinding.read(sToEl) : null;
      closeAllKanaPickers();
      if (typeof closeAllAutocompletes === 'function') closeAllAutocompletes();
      if (hasSwapSB) {
        if (toBound && toBound.id) StationBinding.bind(sFromEl, toBound);
        else StationBinding.setUnbound(sFromEl, toVal);
        if (fromBound && fromBound.id) StationBinding.bind(sToEl, fromBound);
        else StationBinding.setUnbound(sToEl, fromVal);
      } else {
        sFromEl.value = toVal;
        sToEl.value = fromVal;
      }
      syncSplitOriginGuard();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      renderFrequentOriginsFor('s-freq-origins', 's-from', onSplitFromPicked);
      let nextFromSt = (toBound && toBound.id && typeof StationRegistry !== 'undefined' && StationRegistry.byId)
        ? (StationRegistry.byId.get(String(toBound.id)) || toBound)
        : ((toBound && toBound.id) ? toBound : null);
      if (!nextFromSt) {
        nextFromSt = (hasSwapSB && typeof StationBinding.resolveInputSync === 'function')
          ? StationBinding.resolveInputSync(sFromEl)
          : findStationByInputValue(sFromEl.value);
      }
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
      if (AppState.lineAdvisorOpen && AppState.currentTab === 'reachable' && typeof syncLineAdvisorPanel === 'function') {
        syncLineAdvisorPanel();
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
      const st = (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function')
        ? StationBinding.resolveInputSync(inputEl)
        : findStationByInputValue(raw);
      if (st) {
        addSplitMustStopStation(st);
        if (typeof StationBinding !== 'undefined' && typeof StationBinding.setUnbound === 'function') {
          StationBinding.setUnbound(inputEl, '');
        } else {
          inputEl.value = '';
        }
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
        if (typeof syncSplitStrictToggleUi === 'function') syncSplitStrictToggleUi();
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
    const strictChk = document.getElementById('s-strict-target-only');
    if (strictChk) {
      strictChk.addEventListener('change', () => {
        AppState.splitStrictTargetOnly = Boolean(strictChk.checked);
        if (typeof syncSplitStrictToggleUi === 'function') syncSplitStrictToggleUi();
        if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
      });
    }

    const LineAdvisorCache = new Map();
    let lineAdvisorSyncedLine = '';
    let lineAdvisorSyncTimer = null;

    function getLineAdvisorCachedFaresForAnchor(anchorId) {
      const ln = AppState.activeRouteLine || lineAdvisorSyncedLine || '';
      const aid = anchorId ? String(anchorId) : '';
      if (!ln || !aid) return null;
      const key = ln + '|' + aid + '|' + (AppState.reachableSuicaOnly ? '1' : '0');
      const cached = LineAdvisorCache.get(key);
      if (!cached || !Array.isArray(cached.recommendations)) return null;
      const fares = cached.recommendations.map((r) => Number(r && r.fare)).filter((n) => Number.isFinite(n) && n > 0);
      return fares.length > 0 ? fares : null;
    }

    function updateLineAdvisorIdleMeta(lineName) {
      const metaEl = document.getElementById('line-advisor-meta');
      if (!metaEl || AppState.lineAdvisorOpen) return;
      metaEl.textContent = lineName
        ? (lineName + ' の回収しやすいIC運賃帯と分割コース候補を確認できます（路線図と連動中）')
        : '路線ごとの回収しやすいIC運賃帯と分割コース候補を確認できます';
    }

    function populateLineAdvisorOptions(opts) {
      const sel = document.getElementById('line-advisor-select');
      if (!sel) return '';
      const o = opts || {};
      const preferred = typeof o.preferredLine === 'string' ? o.preferredLine : '';
      const savedLines = Array.isArray(AppState.savedNearLines) ? AppState.savedNearLines : [];
      const fallbackLines = Array.isArray(CAPITAL_LINE_ORDER) ? CAPITAL_LINE_ORDER.slice(0, 10) : [];
      const allKnownLines = (typeof StationRegistry !== 'undefined' && Array.isArray(StationRegistry.lines))
        ? StationRegistry.lines.map((l) => l.line_name)
        : [];
      const merged = [];
      const seen = new Set();
      const pushUnique = (ln) => {
        if (!ln || seen.has(ln)) return;
        seen.add(ln);
        merged.push(ln);
      };
      if (preferred && (allKnownLines.length === 0 || allKnownLines.includes(preferred))) pushUnique(preferred);
      if (AppState.activeRouteLine && (allKnownLines.length === 0 || allKnownLines.includes(AppState.activeRouteLine))) pushUnique(AppState.activeRouteLine);
      for (const ln of [...savedLines, ...fallbackLines]) pushUnique(ln);
      if (merged.length === 0) return '';
      const prevVal = sel.value;
      const optionSig = merged.map((ln) => (savedLines.includes(ln) ? '1:' : '0:') + ln).join('||');
      if (sel.getAttribute('data-option-sig') !== optionSig) {
        sel.innerHTML = merged
          .map((ln) => {
            const prefix = savedLines.includes(ln) ? '★ ' : '';
            return '<option value="' + escapeHtml(ln) + '">' + escapeHtml(prefix + ln) + '</option>';
          })
          .join('');
        sel.setAttribute('data-option-sig', optionSig);
      }
      if (preferred && merged.includes(preferred)) sel.value = preferred;
      else if (prevVal && merged.includes(prevVal)) sel.value = prevVal;
      else if (AppState.activeRouteLine && merged.includes(AppState.activeRouteLine)) sel.value = AppState.activeRouteLine;
      else sel.value = merged[0];
      return sel.value;
    }

    function notifyAdvisorRouteLineChanged(lineName) {
      if (!lineName) return;
      if (lineName === lineAdvisorSyncedLine) return;
      lineAdvisorSyncedLine = lineName;
      populateLineAdvisorOptions({ preferredLine: lineName });
      updateLineAdvisorIdleMeta(lineName);
      if (!AppState.lineAdvisorOpen || AppState.currentTab !== 'reachable') return;
      if (lineAdvisorSyncTimer) {
        clearTimeout(lineAdvisorSyncTimer);
        lineAdvisorSyncTimer = null;
      }
      lineAdvisorSyncTimer = setTimeout(() => {
        lineAdvisorSyncTimer = null;
        if (AppState.lineAdvisorOpen && AppState.currentTab === 'reachable' && lineAdvisorSyncedLine === lineName) {
          syncLineAdvisorPanel({ preferredLine: lineName });
        }
      }, 300);
    }

    function resolveAdvisorPinnedFares() {
      if (typeof AppState !== 'undefined' && AppState && Array.isArray(AppState.pinnedFares) && AppState.pinnedFares.length > 0) {
        return AppState.pinnedFares.map((f) => Number(f)).filter((f) => Number.isFinite(f) && f > 0);
      }
      if (typeof PinnedFaresFav !== 'undefined' && PinnedFaresFav && typeof PinnedFaresFav.getRawItems === 'function') {
        return (PinnedFaresFav.getRawItems() || []).map((f) => Number(f)).filter((f) => Number.isFinite(f) && f > 0);
      }
      return [];
    }

    function refreshLineAdvisorRepeatView() {
      if (typeof AppState === 'undefined' || !AppState.lineAdvisorOpen) return;
      const listEl = document.getElementById('line-advisor-list');
      if (!listEl || typeof listEl.querySelectorAll !== 'function') return;
      const rows = Array.from(listEl.querySelectorAll('.line-advisor-row[data-fare]'));
      if (rows.length === 0) return;
      const hasStore = typeof RepeatProgressStore !== 'undefined' && RepeatProgressStore && typeof RepeatProgressStore.getFarePriorityMeta === 'function';
      if (!hasStore) return;
      const countsMap = typeof RepeatProgressStore.getCounts === 'function' ? RepeatProgressStore.getCounts() : null;
      const pinnedFares = resolveAdvisorPinnedFares();
      const decorated = rows.map((row, domIdx) => {
        const fare = Number(row.getAttribute('data-fare'));
        const rawBase = Number(row.getAttribute('data-base-idx'));
        const baseIdx = Number.isFinite(rawBase) ? rawBase : domIdx;
        const meta = RepeatProgressStore.getFarePriorityMeta(fare, { countsMap, pinnedFares });
        const isHot = Boolean(meta && meta.status === 'in_progress');
        const isAch = Boolean(meta && meta.status === 'achieved');
        if (row.classList && typeof row.classList.toggle === 'function') {
          row.classList.toggle('is-repeat-hot', isHot);
          row.classList.toggle('is-repeat-achieved', isAch);
        }
        const topEl = typeof row.querySelector === 'function' ? row.querySelector('.line-advisor-row-top') : null;
        if (topEl) {
          let badgeEl = typeof topEl.querySelector === 'function' ? topEl.querySelector('.line-advisor-repeat-badge') : null;
          if (meta && meta.count > 0) {
            if (!badgeEl && typeof document.createElement === 'function') {
              badgeEl = document.createElement('span');
              const fareEl = typeof topEl.querySelector === 'function' ? topEl.querySelector('.line-advisor-fare') : null;
              if (fareEl && typeof topEl.insertBefore === 'function') {
                topEl.insertBefore(badgeEl, fareEl.nextSibling || null);
              } else if (typeof topEl.appendChild === 'function') {
                topEl.appendChild(badgeEl);
              }
            }
            if (badgeEl) {
              badgeEl.className = 'line-advisor-repeat-badge ' + (isHot ? 'is-hot' : 'is-achieved');
              badgeEl.textContent = isHot
                ? ('🔥 今月 ' + meta.count + '/10回（あと' + meta.remainingTo10 + '回）')
                : ('🎉 今月 ' + meta.count + '回達成');
            }
          } else if (badgeEl && typeof badgeEl.remove === 'function') {
            badgeEl.remove();
          }
        }
        return { row, baseIdx, meta };
      });
      decorated.sort((a, b) => {
        const aHas = Boolean(a.meta && a.meta.count > 0);
        const bHas = Boolean(b.meta && b.meta.count > 0);
        if (!aHas && !bHas) return a.baseIdx - b.baseIdx;
        if (aHas !== bHas) return aHas ? -1 : 1;
        if (typeof RepeatProgressStore.comparePriorityMeta === 'function') {
          return RepeatProgressStore.comparePriorityMeta(a.meta, b.meta) || (a.baseIdx - b.baseIdx);
        }
        return a.baseIdx - b.baseIdx;
      });
      const orderChanged = decorated.some((d, idx) => d.row !== rows[idx]);
      if (orderChanged && typeof listEl.appendChild === 'function') {
        decorated.forEach((d) => listEl.appendChild(d.row));
      }
    }

    function setLineAdvisorOpen(nextOpen) {
      AppState.lineAdvisorOpen = Boolean(nextOpen);
      const bodyEl = document.getElementById('line-advisor-body');
      const toggleBtn = document.getElementById('btn-line-advisor-toggle');
      if (bodyEl) bodyEl.classList.toggle('hidden', !AppState.lineAdvisorOpen);
      if (toggleBtn) {
        toggleBtn.textContent = AppState.lineAdvisorOpen ? '閉じる' : '開く';
        toggleBtn.setAttribute('aria-expanded', AppState.lineAdvisorOpen ? 'true' : 'false');
      }
      if (AppState.lineAdvisorOpen) {
        syncLineAdvisorPanel({ preferredLine: AppState.activeRouteLine || lineAdvisorSyncedLine });
      } else {
        if (lineAdvisorSyncTimer) {
          clearTimeout(lineAdvisorSyncTimer);
          lineAdvisorSyncTimer = null;
        }
        updateLineAdvisorIdleMeta(AppState.activeRouteLine || lineAdvisorSyncedLine || '');
      }
    }

    async function syncLineAdvisorPanel(opts) {
      const panel = document.getElementById('line-advisor-panel');
      const sel = document.getElementById('line-advisor-select');
      const listEl = document.getElementById('line-advisor-list');
      const metaEl = document.getElementById('line-advisor-meta');
      if (!panel || !sel || !listEl) return;
      if (lineAdvisorSyncTimer) {
        clearTimeout(lineAdvisorSyncTimer);
        lineAdvisorSyncTimer = null;
      }
      const o = opts || {};
      const forceRefresh = Boolean(o.forceRefresh);

      const chosenLine = populateLineAdvisorOptions(o.preferredLine ? { preferredLine: o.preferredLine } : undefined);
      if (!chosenLine) return;
      lineAdvisorSyncedLine = chosenLine;

      const seq = ++AppState.lineAdvisorSeq;
      const rFromEl = document.getElementById('r-from');
      const anchorSt = rFromEl ? ((typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function') ? StationBinding.resolveInputSync(rFromEl) : findStationByInputValue(rFromEl.value)) : null;
      const anchorId = anchorSt && anchorSt.id ? String(anchorSt.id) : '';
      const suicaOnly = Boolean(AppState.reachableSuicaOnly);
      const cacheKey = chosenLine + '|' + anchorId + '|' + (suicaOnly ? '1' : '0');
      const qs = new URLSearchParams({ line: chosenLine, limit: '5' });
      if (anchorId) qs.set('anchor', anchorId);
      if (suicaOnly) qs.set('suicaOnly', '1');

      if (forceRefresh) LineAdvisorCache.delete(cacheKey);
      const cached = !forceRefresh ? LineAdvisorCache.get(cacheKey) : null;
      if (!cached && metaEl) metaEl.textContent = chosenLine + ' の回収しやすい運賃帯と分割コースを集計中...';
      try {
        let data = cached;
        if (!data) {
          data = await apiGet('/api/line-fare-advisor?' + qs.toString());
          if (seq !== AppState.lineAdvisorSeq) return;
          if (data && Array.isArray(data.recommendations)) {
            if (LineAdvisorCache.size >= 30) {
              const firstKey = LineAdvisorCache.keys().next().value;
              if (firstKey != null) LineAdvisorCache.delete(firstKey);
            }
            LineAdvisorCache.set(cacheKey, data);
          }
        }
        if (typeof renderJourneyFareBar === 'function') renderJourneyFareBar();
        const recs = Array.isArray(data && data.recommendations) ? data.recommendations : [];
        const hasUserOrigin = Boolean(anchorId);
        const userOriginOffLine = hasUserOrigin && data.anchor_on_line === false;
        if (metaEl) {
          const originNote = userOriginOffLine
            ? ('代表駅: ' + data.anchor_station_name + ' ※指定発駅は路線外のため分割案は非表示')
            : ('基準: ' + data.anchor_station_name);
          metaEl.textContent =
            data.line_name + '（' + originNote + ' / ' + data.evaluated_pairs + '区間分析）';
        }
        if (recs.length === 0) {
          listEl.innerHTML = '<div class="meta">該当する運賃帯が見つかりませんでした。</div>';
          return;
        }
        const orderedRecs = recs.slice();
        const advisorBaseIdxMap = new Map(orderedRecs.map((it, idx) => [it, idx]));
        const hasRepeatStore = typeof RepeatProgressStore !== 'undefined' && RepeatProgressStore && typeof RepeatProgressStore.getFarePriorityMeta === 'function';
        const advisorRepeatCounts = hasRepeatStore && typeof RepeatProgressStore.getCounts === 'function'
          ? RepeatProgressStore.getCounts()
          : null;
        const advisorPinnedFares = resolveAdvisorPinnedFares();
        const advisorRepeatMetaMap = new Map();
        if (hasRepeatStore) {
          orderedRecs.forEach((it) => {
            const m = RepeatProgressStore.getFarePriorityMeta(it.fare, { countsMap: advisorRepeatCounts, pinnedFares: advisorPinnedFares });
            if (m) advisorRepeatMetaMap.set(it.fare, m);
          });
          const hasAnyProgress = orderedRecs.some((it) => {
            const m = advisorRepeatMetaMap.get(it.fare);
            return Boolean(m && m.count > 0);
          });
          if (hasAnyProgress && typeof RepeatProgressStore.comparePriorityMeta === 'function') {
            orderedRecs.sort((a, b) => {
              const ma = advisorRepeatMetaMap.get(a.fare);
              const mb = advisorRepeatMetaMap.get(b.fare);
              const aHas = Boolean(ma && ma.count > 0);
              const bHas = Boolean(mb && mb.count > 0);
              const ba = advisorBaseIdxMap.has(a) ? advisorBaseIdxMap.get(a) : 0;
              const bb = advisorBaseIdxMap.has(b) ? advisorBaseIdxMap.get(b) : 0;
              if (!aHas && !bHas) return ba - bb;
              if (aHas !== bHas) return aHas ? -1 : 1;
              return RepeatProgressStore.comparePriorityMeta(ma, mb) || (ba - bb);
            });
          }
        }
        listEl.innerHTML = orderedRecs.map((item) => {
          const rawCourse = item.suggested_course;
          const courseMatchesUserOrigin = Boolean(rawCourse && (!hasUserOrigin || String(rawCourse.origin_id || '') === anchorId));
          const course = courseMatchesUserOrigin ? rawCourse : null;
          const isModelOriginCourse = Boolean(course && !hasUserOrigin);
          const samples = Array.isArray(item.sample_station_names) && item.sample_station_names.length
            ? ((userOriginOffLine ? ('代表駅(' + (data.anchor_station_name || '') + ')からの到達例: ') : '到達例: ') + item.sample_station_names.join('・'))
            : '';
          const anchorCountLabel = userOriginOffLine
            ? ('代表駅(' + (data.anchor_station_name || '') + ')発 ' + item.anchor_reachable_count + '駅')
            : ('基準駅発 ' + item.anchor_reachable_count + '駅');
          const pickBtnLabel = userOriginOffLine ? '自発駅で逆引き' : '逆引きで確認';
          const pickBtnTitle = userOriginOffLine
            ? ('現在の発駅のまま IC ' + item.fare + '円の到達駅を検索します')
            : ('IC ' + item.fare + '円の到達駅を逆引きで確認します');
          const suicaPct = Math.round((Number(item.suica_ok_ratio) || 0) * 100);
          const isExactCourse = Boolean(course && course.is_strict_exact);
          const coursePrefix = isModelOriginCourse
            ? ('💡 モデル案（' + escapeHtml(course.origin_name) + '発）: ')
            : '💡 分割案: ';
          const courseLine = course
            ? '<div class="line-advisor-course">' + coursePrefix +
                escapeHtml(course.origin_name) + '→' + escapeHtml(course.suggested_goal_name) +
                '（' + escapeHtml((course.leg_fares || []).map((f) => f + '円').join(' + ')) +
                ' / ' + escapeHtml(course.note) + '）</div>'
            : '';
          const splitBtnLabel = isModelOriginCourse
            ? ((isExactCourse ? '✓ ' : '✂️ ') + course.origin_name + '発を分割タブへ')
            : (isExactCourse ? '✓ 同一運賃を分割タブで検討' : '✂️ 分割タブで検討');
          const splitBtnTitle = course
            ? (isModelOriginCourse
                ? ('分割タブへ移動し、モデル発駅「' + course.origin_name + '」→「' + course.suggested_goal_name + '」を' + (isExactCourse ? '同一運賃回収で' : '') + '検索します')
                : ('分割タブへ移動し、「' + course.origin_name + '」→「' + course.suggested_goal_name + '」を' + (isExactCourse ? '同一運賃回収で' : '') + '検索します'))
            : '';
          const splitBtnHtml = course
            ? '<button type="button" class="btn btn-sub line-advisor-apply-btn' + (isExactCourse ? ' is-exact' : '') + '" ' +
                'data-origin-id="' + escapeHtml(course.origin_id) + '" ' +
                'data-origin-name="' + escapeHtml(course.origin_name) + '" ' +
                'data-goal-id="' + escapeHtml(course.suggested_goal_id) + '" ' +
                'data-goal-name="' + escapeHtml(course.suggested_goal_name) + '" ' +
                'data-strict="' + (isExactCourse ? '1' : '0') + '" ' +
                'data-fare="' + item.fare + '" ' +
                'title="' + escapeHtml(splitBtnTitle) + '">' + escapeHtml(splitBtnLabel) + '</button>'
            : '';
          const repeatMeta = advisorRepeatMetaMap.get(item.fare) || null;
          const repeatRowCls = repeatMeta && repeatMeta.status === 'in_progress'
            ? ' is-repeat-hot'
            : (repeatMeta && repeatMeta.status === 'achieved' ? ' is-repeat-achieved' : '');
          const repeatBadgeHtml = repeatMeta && repeatMeta.count > 0
            ? (repeatMeta.status === 'in_progress'
                ? '<span class="line-advisor-repeat-badge is-hot">🔥 今月 ' + repeatMeta.count + '/10回（あと' + repeatMeta.remainingTo10 + '回）</span>'
                : '<span class="line-advisor-repeat-badge is-achieved">🎉 今月 ' + repeatMeta.count + '回達成</span>')
            : '';
          const baseIdx = advisorBaseIdxMap.has(item) ? advisorBaseIdxMap.get(item) : 0;
          return '<div class="line-advisor-row' + repeatRowCls + '" data-fare="' + Number(item.fare) + '" data-base-idx="' + baseIdx + '">' +
            '<div class="line-advisor-row-main">' +
              '<div class="line-advisor-row-top">' +
                '<span class="line-advisor-fare">' + item.fare + '円帯</span>' +
                repeatBadgeHtml +
                '<span class="meta">路線内 ' + item.pair_count + '区間 / ' + escapeHtml(anchorCountLabel) + ' / Suica可 ' + suicaPct + '%</span>' +
              '</div>' +
              (samples ? '<div class="meta">' + escapeHtml(samples) + '</div>' : '') +
              courseLine +
            '</div>' +
            '<div class="line-advisor-actions">' +
              '<button type="button" class="btn btn-sub line-advisor-pick-fare" data-anchor-name="' + escapeHtml(data.anchor_station_name || '') + '" data-fare="' + item.fare + '" title="' + escapeHtml(pickBtnTitle) + '">' + escapeHtml(pickBtnLabel) + '</button>' +
              splitBtnHtml +
            '</div>' +
          '</div>';
        }).join('');

        listEl.querySelectorAll('.line-advisor-pick-fare').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const fv = Number(btn.getAttribute('data-fare'));
            const anchorName = btn.getAttribute('data-anchor-name') || '';
            const rFrom = document.getElementById('r-from');
            if (rFrom && !rFrom.value.trim() && anchorName) {
              if (typeof ensureStationsLoaded === 'function') {
                try { await ensureStationsLoaded(); } catch (e) {}
              }
              if (!rFrom.value.trim()) {
                if (typeof StationBinding !== 'undefined') {
                  const resolvedAnchor = typeof StationBinding.resolveSyncUnique === 'function'
                    ? StationBinding.resolveSyncUnique(anchorName)
                    : null;
                  if (resolvedAnchor && resolvedAnchor.id) StationBinding.bind(rFrom, resolvedAnchor);
                  else StationBinding.setUnbound(rFrom, anchorName);
                } else {
                  rFrom.value = anchorName;
                }
                if (typeof syncAllAcControls === 'function') syncAllAcControls();
                if (typeof syncJourneyOriginFromInput === 'function') {
                  await syncJourneyOriginFromInput({ skipRenderResults: true });
                }
                if (typeof syncReachableFares === 'function') {
                  await syncReachableFares(true);
                }
              }
            }
            if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
              Telemetry.track('line_advisor_action', { action: 'pick_fare', fare_yen: fv > 0 ? fv : 0, is_strict: false });
              const selEl = document.getElementById('line-advisor-select');
              if (selEl && selEl.value && typeof Telemetry.trackStation === 'function') {
                Telemetry.trackStation({ lineName: selEl.value, metricType: 'line_advisor_select' });
              }
            }
            if (fv > 0 && typeof selectAndSearchReachableFare === 'function') {
              selectAndSearchReachableFare(fv);
            }
          });
        });

        listEl.querySelectorAll('.line-advisor-apply-btn').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const originId = btn.getAttribute('data-origin-id') || '';
            const originName = btn.getAttribute('data-origin-name') || '';
            const goalId = btn.getAttribute('data-goal-id') || '';
            const goalName = btn.getAttribute('data-goal-name') || '';
            const fv = Number(btn.getAttribute('data-fare'));
            const preferStrict = btn.getAttribute('data-strict') === '1';
            const sFrom = document.getElementById('s-from');
            const sTo = document.getElementById('s-to');
            const fromMeta = StationRegistry.byId.get(originId);
            const toMeta = StationRegistry.byId.get(goalId);
            const fromBind = (fromMeta && fromMeta.id) ? fromMeta : (originId ? { id: originId, name: originName } : null);
            const toBind = (toMeta && toMeta.id) ? toMeta : (goalId ? { id: goalId, name: goalName } : null);
            if (sFrom) {
              if (typeof StationBinding !== 'undefined') {
                if (fromBind && fromBind.id) StationBinding.bind(sFrom, fromBind);
                else StationBinding.setUnbound(sFrom, originName);
              } else {
                sFrom.value = (fromMeta && fromMeta.name) || originName;
              }
            }
            if (sTo) {
              if (typeof StationBinding !== 'undefined') {
                if (toBind && toBind.id) StationBinding.bind(sTo, toBind);
                else StationBinding.setUnbound(sTo, goalName);
              } else {
                sTo.value = (toMeta && toMeta.name) || goalName;
              }
            }
            AppState.splitMustStops = [];
            if (typeof renderSplitMustStopChips === 'function') renderSplitMustStopChips();
            switchTab('split', { skipAutoSync: true });
            if (typeof syncSplitFares === 'function') {
              await syncSplitFares(true, {
                initialTargetFare: fv > 0 ? fv : null,
                replaceTargetFare: true
              });
            }
            AppState.splitStrictTargetOnly = Boolean(preferStrict && fv > 0);
            if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
              Telemetry.track('line_advisor_action', {
                action: 'apply_split',
                fare_yen: fv > 0 ? fv : 0,
                is_strict: Boolean(preferStrict && fv > 0),
              });
            }
            if (typeof syncSplitStrictToggleUi === 'function') syncSplitStrictToggleUi();
            if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
            if (typeof runSplitSearch === 'function') runSplitSearch();
          });
        });
      } catch (err) {
        if (seq !== AppState.lineAdvisorSeq) return;
        if (metaEl) metaEl.textContent = '路線アドバイザーの取得に失敗しました: ' + (err && err.message ? err.message : '');
      }
    }

    const advisorToggle = document.getElementById('btn-line-advisor-toggle');
    if (advisorToggle) advisorToggle.addEventListener('click', () => {
      const nextOpen = !AppState.lineAdvisorOpen;
      setLineAdvisorOpen(nextOpen);
      if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
        Telemetry.track('line_advisor_open', { opened: nextOpen });
      }
    });
    const advisorSelect = document.getElementById('line-advisor-select');
    if (advisorSelect) advisorSelect.addEventListener('change', () => {
      const chosen = advisorSelect.value;
      if (lineAdvisorSyncTimer) {
        clearTimeout(lineAdvisorSyncTimer);
        lineAdvisorSyncTimer = null;
      }
      if (chosen && typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
        Telemetry.track('line_advisor_action', { action: 'select_line', fare_yen: 0, is_strict: false });
      }
      if (chosen && typeof StationRegistry !== 'undefined' && Array.isArray(StationRegistry.lines) && StationRegistry.lines.some((l) => l.line_name === chosen)) {
        lineAdvisorSyncedLine = chosen;
        AppState.activeRouteLine = chosen;
        if (typeof classifyRouteArea === 'function' && AppState.openRouteAreas && typeof AppState.openRouteAreas.add === 'function') {
          const area = classifyRouteArea(chosen);
          if (area !== 'CAPITAL') AppState.openRouteAreas.add(area);
        }
        if (typeof renderRouteMap === 'function') renderRouteMap(false);
      }
      syncLineAdvisorPanel(chosen ? { preferredLine: chosen } : undefined);
    });
    const advisorRefresh = document.getElementById('btn-line-advisor-refresh');
    if (advisorRefresh) advisorRefresh.addEventListener('click', () => {
      if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
        Telemetry.track('line_advisor_action', { action: 'refresh', fare_yen: 0, is_strict: false });
      }
      syncLineAdvisorPanel({ forceRefresh: true });
    });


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
    populateLineAdvisorOptions();
    if (typeof syncSplitStrictToggleUi === 'function') syncSplitStrictToggleUi();
  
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

    if (typeof RepeatProgressUI !== 'undefined' && RepeatProgressUI && typeof RepeatProgressUI.init === 'function') {
      RepeatProgressUI.init();
    }

    if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.init === 'function') {
      Telemetry.init();
    }
`;
