export const FARES_SCRIPT = `
    async function fetchStationFares(stationId) {
      const data = await apiGet('/api/fares?from=' + encodeURIComponent(stationId));
      const list = Array.isArray(data.fares) ? data.fares : [];
      return list
        .map((row) => ({
          ic_fare: Number(row.ic_fare),
          station_count: Number(row.station_count),
          suica_ok_count: (row.suica_ok_count != null && Number.isFinite(Number(row.suica_ok_count))) ? Number(row.suica_ok_count) : null,
          suica_non_count: (row.suica_non_count != null && Number.isFinite(Number(row.suica_non_count))) ? Number(row.suica_non_count) : null,
          suica_area_cross_count: (row.suica_area_cross_count != null && Number.isFinite(Number(row.suica_area_cross_count))) ? Number(row.suica_area_cross_count) : null,
        }))
        .filter((row) => Number.isFinite(row.ic_fare) && row.ic_fare > 0)
        .sort((a, b) => a.ic_fare - b.ic_fare);
    }

    async function ensureFareCatalogLoaded() {
      if (FareCatalog.loaded) return FareCatalog;
      if (FareCatalog.loadPromise) return FareCatalog.loadPromise;
      FareCatalog.loadPromise = (async () => {
        try {
          const data = await apiGet('/api/fares/catalog');
          FareCatalog.allFares = Array.isArray(data.all_fares)
            ? data.all_fares.map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b)
            : [];
          FareCatalog.tokyoFares = Array.isArray(data.tokyo_fares)
            ? data.tokyo_fares.map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b)
            : [];
          FareCatalog.tokyoMaxFare = Number(data.tokyo_max_fare) ||
            (FareCatalog.allFares.length > 0 ? FareCatalog.allFares[FareCatalog.allFares.length - 1] : 0);
          FareCatalog.loadError = '';
          FareCatalog.loaded = true;
        } catch (err) {
          FareCatalog.loadError = err.message || String(err);
          FareCatalog.loadPromise = null;
        }
        return FareCatalog;
      })();
      return FareCatalog.loadPromise;
    }

    async function preloadFareCatalogAndCleanPins() {
      const cat = await ensureFareCatalogLoaded();
      if (!cat.loaded || cat.allFares.length === 0) return;
      const validSet = new Set(cat.allFares);
      const cleaned = AppState.pinnedFares.filter((f) => validSet.has(f));
      if (cleaned.length !== AppState.pinnedFares.length) {
        AppState.pinnedFares = cleaned;
        savePinnedFares();
        syncPinnedFaresAcrossViews();
      }
    }

    function renderSplitTargetSelectedBar() {
      const bar = document.getElementById('s-target-selected-bar');
      if (!bar) return;
      const combined = new Set();
      if (AppState.selectedTargetFares) {
        AppState.selectedTargetFares.forEach((v) => {
          const n = Number(v);
          if (Number.isFinite(n) && n > 0) combined.add(n);
        });
      }
      const customEl = document.getElementById('s-target-custom');
      const customRaw = (customEl ? customEl.value : '').trim();
      if (customRaw && typeof parseFareEntries === 'function') {
        const parsed = parseFareEntries(customRaw);
        for (const n of (parsed.nums || [])) {
          if (Number.isFinite(n) && n > 0) combined.add(n);
        }
      }
      const list = Array.from(combined).sort((a, b) => a - b);
      if (list.length === 0 && !customRaw) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }
      const labelText = list.length > 0
        ? '選択中の回収運賃: ' + list.map((f) => f + '円').join('・')
        : '直接指定に入力あり: ' + customRaw;
      bar.classList.remove('hidden');
      bar.innerHTML =
        '<span class="split-target-selected-text">' + escapeHtml(labelText) + '</span>' +
        '<button type="button" class="split-target-clear-btn" id="btn-s-target-clear">すべて解除</button>';
      const clearBtn = bar.querySelector('#btn-s-target-clear');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          clearSplitTargetSelection();
        });
      }
    }

    function clearSplitTargetSelection(opts) {
      if (AppState.selectedTargetFares && typeof AppState.selectedTargetFares.clear === 'function') {
        AppState.selectedTargetFares.clear();
      }
      const customEl = document.getElementById('s-target-custom');
      if (customEl) customEl.value = '';
      AppState.splitStrictTargetOnly = false;
      const strictEl = document.getElementById('s-strict-target-only');
      if (strictEl) strictEl.checked = false;
      document.querySelectorAll('#s-target-chips .chip-target.active').forEach((el) => {
        el.classList.remove('active');
      });
      renderSplitPinnedSummary();
      if (!opts || !opts.silent) {
        if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
      }
    }

    function syncSplitStrictToggleUi() {
      const rowEl = document.getElementById('s-strict-row');
      const chkEl = document.getElementById('s-strict-target-only');
      const noteEl = document.getElementById('s-strict-note');
      const customEl = document.getElementById('s-target-custom');
      const targetFareSet = new Set();
      if (AppState.selectedTargetFares) {
        AppState.selectedTargetFares.forEach((v) => {
          const n = Math.round(Number(v));
          if (Number.isFinite(n) && n > 0) targetFareSet.add(n);
        });
      }
      const customRaw = (customEl ? customEl.value : '').trim();
      if (customRaw && typeof parseFareEntries === 'function') {
        const parsed = parseFareEntries(customRaw);
        (parsed.nums || []).forEach((v) => {
          const n = Math.round(Number(v));
          if (Number.isFinite(n) && n > 0) targetFareSet.add(n);
        });
      }
      const targetCount = targetFareSet.size;
      const singleTargetFare = targetCount === 1 ? Array.from(targetFareSet)[0] : null;
      const checked = Boolean(AppState.splitStrictTargetOnly);
      const labelEl = document.getElementById('s-strict-label');
      const isSingleTarget = targetCount === 1 && singleTargetFare !== null;
      if (chkEl) chkEl.checked = checked;
      const effective = checked && targetCount > 0;
      if (rowEl) {
        rowEl.classList.toggle('is-active', effective);
        rowEl.classList.toggle('is-armed', targetCount === 0 && checked);
        rowEl.classList.toggle('is-empty', targetCount === 0 && !checked);
      }
      if (labelEl) {
        if (targetCount === 0) {
          labelEl.textContent = '選択した運賃のみで構成（全区間一致）';
        } else if (isSingleTarget) {
          labelEl.textContent = singleTargetFare + '円のみ（同一運賃回収）';
        } else {
          labelEl.textContent = '指定運賃（' + targetCount + '種類）のみで構成';
        }
      }
      if (noteEl) {
        if (targetCount === 0) {
          noteEl.textContent = checked
            ? '🔒 予約中：上で運賃を1つ以上選ぶと全区間一致が自動適用されます'
            : '※上で回収したいIC運賃を1つ以上選ぶと有効になります（チップ・直接入力の両方に対応）';
        } else if (checked) {
          noteEl.textContent = isSingleTarget
            ? ('🔒 全区間が IC ' + singleTargetFare + '円 のみで構成される候補に絞り込みます')
            : ('🔒 全区間が指定中のIC運賃（' + targetCount + '種類）のみで構成される候補に絞り込みます');
        } else {
          noteEl.textContent = isSingleTarget
            ? ('※現在は一部一致も含む探索です（ONにすると全区間が IC ' + singleTargetFare + '円 のみに限定）')
            : '※現在は一部一致も含む探索です（ONにすると全区間が指定運賃のみに限定）';
        }
      }
    }

    function getRepeatFareMetaSafe(fareVal, opts) {
      if (typeof RepeatProgressStore === 'undefined' || !RepeatProgressStore || typeof RepeatProgressStore.getFarePriorityMeta !== 'function') {
        return null;
      }
      return RepeatProgressStore.getFarePriorityMeta(fareVal, opts);
    }

    function resolveRepeatPinnedFaresFallback() {
      if (typeof AppState !== 'undefined' && AppState && Array.isArray(AppState.pinnedFares) && AppState.pinnedFares.length > 0) {
        return AppState.pinnedFares.map((f) => Number(f)).filter((f) => Number.isFinite(f) && f > 0);
      }
      if (typeof PinnedFaresFav !== 'undefined' && PinnedFaresFav && typeof PinnedFaresFav.getRawItems === 'function') {
        return (PinnedFaresFav.getRawItems() || []).map((f) => Number(f)).filter((f) => Number.isFinite(f) && f > 0);
      }
      return [];
    }

    function createRepeatFareContext(pinnedSet) {
      if (typeof RepeatProgressStore === 'undefined' || !RepeatProgressStore || typeof RepeatProgressStore.getFarePriorityMeta !== 'function') {
        return null;
      }
      return {
        countsMap: typeof RepeatProgressStore.getCounts === 'function' ? RepeatProgressStore.getCounts() : null,
        pinnedFares: pinnedSet != null ? Array.from(pinnedSet) : resolveRepeatPinnedFaresFallback()
      };
    }

    function formatRepeatChipBadgeHtml(meta, clsName) {
      if (!meta || meta.count <= 0) return '';
      if (meta.status === 'in_progress') {
        return '<span class="' + clsName + ' is-hot">' + meta.count + '/10</span>';
      }
      if (meta.status === 'achieved') {
        return '<span class="' + clsName + ' is-achieved">' + meta.count + '回✓</span>';
      }
      return '';
    }

    function formatRepeatChipTitleSuffix(meta, sep) {
      if (!meta || meta.count <= 0) return '';
      return (sep || '') + '今月 ' + meta.count + '回' +
        (meta.status === 'in_progress' ? ('・あと' + meta.remainingTo10 + '回で達成') : '・10回達成済');
    }

    function renderSplitPinnedSummary() {
      if (typeof syncSplitStrictToggleUi === 'function') syncSplitStrictToggleUi();
      renderSplitTargetSelectedBar();
      const targetChips = document.getElementById('s-target-chips');
      const hint = document.getElementById('s-target-hint');
      if (!targetChips || !hint) return;
      if (!AppState.loadedSplitStationId) return;

      const pinnedSet = new Set(AppState.pinnedFares);
      const selectedSet = new Set();
      if (AppState.selectedTargetFares) {
        AppState.selectedTargetFares.forEach((v) => {
          const n = Number(v);
          if (Number.isFinite(n) && n > 0) selectedSet.add(n);
        });
      }
      const chips = Array.from(targetChips.querySelectorAll('.chip-target'));
      if (chips.length === 0) return;

      const repeatCtx = createRepeatFareContext(pinnedSet);
      const repeatMetaMap = new Map();
      if (repeatCtx) {
        chips.forEach((el) => {
          const fv = Number(el.dataset.fare);
          const rm = getRepeatFareMetaSafe(fv, repeatCtx);
          if (rm) repeatMetaMap.set(fv, rm);
        });
      }
      const visibleChips = chips.filter((el) => {
        const fv = Number(el.dataset.fare);
        const rm = repeatMetaMap.get(fv);
        const hasProgress = Boolean(rm && rm.count > 0);
        return isShortDistanceFare(fv) || pinnedSet.has(fv) || selectedSet.has(fv) || hasProgress;
      });
      chips.forEach((el) => {
        const fv = Number(el.dataset.fare);
        const isSelected = selectedSet.has(fv);
        const rm = repeatMetaMap.get(fv);
        const hasProgress = Boolean(rm && rm.count > 0);
        const keep = isShortDistanceFare(fv) || pinnedSet.has(fv) || isSelected || hasProgress;
        el.classList.toggle('hidden', !keep);
        el.classList.toggle('active', isSelected);
        const isPin = pinnedSet.has(fv);
        el.classList.toggle('chip-pinned', isPin);
        el.classList.toggle('chip-repeat-hot', Boolean(rm && rm.status === 'in_progress'));
        el.classList.toggle('chip-repeat-achieved', Boolean(rm && rm.status === 'achieved'));
        const badgeHtml = formatRepeatChipBadgeHtml(rm, 'chip-repeat-pill');
        if (badgeHtml) {
          el.innerHTML = (isPin ? '🎯 ' : '') + fv + '円' + badgeHtml;
          el.title = fv + '円（' + formatRepeatChipTitleSuffix(rm, '') + '）';
        } else {
          el.textContent = (isPin ? '🎯 ' : '') + fv + '円';
          el.title = '';
        }
      });
      const canCompareMeta = Boolean(repeatCtx && typeof RepeatProgressStore !== 'undefined' && RepeatProgressStore && typeof RepeatProgressStore.comparePriorityMeta === 'function');
      const rankOfChip = (fv, meta) => {
        if (meta.tier <= 3) return meta.tier;
        return (!isShortDistanceFare(fv) && selectedSet.has(fv)) ? 3.5 : 4;
      };
      visibleChips.sort((a, b) => {
        const fa = Number(a.dataset.fare);
        const fb = Number(b.dataset.fare);
        if (canCompareMeta) {
          const ma = repeatMetaMap.get(fa);
          const mb = repeatMetaMap.get(fb);
          if (ma && mb) {
            const ra = rankOfChip(fa, ma);
            const rb = rankOfChip(fb, mb);
            if (ra !== rb) return ra - rb;
            return RepeatProgressStore.comparePriorityMeta(ma, mb);
          }
        }
        const pa = (pinnedSet.has(fa) || (!isShortDistanceFare(fa) && selectedSet.has(fa))) ? 0 : 1;
        const pb = (pinnedSet.has(fb) || (!isShortDistanceFare(fb) && selectedSet.has(fb))) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return fa - fb;
      });
      visibleChips.forEach((el) => targetChips.appendChild(el));

      const pinNote = AppState.pinnedFares.length > 0
        ? ' / 狙い目固定: ' + AppState.pinnedFares.map((f) => f + '円').join('・')
        : '';
      hint.className = 'chips-hint';
      hint.textContent = '近距離（〜' + SHORT_DISTANCE_MAX_FARE + '円）のIC運賃を表示中・複数タップで回収指定' + pinNote;
    }


    function syncPinnedFaresAcrossViews() {
      renderReachableFareChips();
      renderSplitPinnedSummary();
    }

    function syncRouteMapZoneSelectPinnedMarks() {
      const sel = document.getElementById('sel-routemap-zone');
      if (!sel) return;
      const pinnedSet = new Set((AppState.pinnedFares || []).map((f) => Number(f)));
      const repeatCtx = createRepeatFareContext(pinnedSet);
      for (const opt of Array.from(sel.options)) {
        const fn = Number(opt.value);
        if (!Number.isFinite(fn) || fn <= 0) continue;
        const base = opt.getAttribute('data-base-label');
        if (!base) continue;
        const isZeroLine = opt.getAttribute('data-zero-line') === '1';
        const isPin = pinnedSet.has(fn);
        const prefix = isZeroLine ? (isPin ? '🎯⊘ ' : '⊘ ') : (isPin ? '🎯 ' : '');
        const rm = repeatCtx ? getRepeatFareMetaSafe(fn, repeatCtx) : null;
        const suffix = rm && rm.count > 0
          ? (rm.status === 'in_progress' ? (' [' + rm.count + '/10]') : (' [' + rm.count + '回✓]'))
          : '';
        opt.textContent = prefix + base + suffix;
      }
    }

    function makeReachableFareChip(fareVal, count, isPinned, laneRole, repeatCtx) {
      const isEmpty = count <= 0;
      const isPinnedLane = laneRole === 'pinned';
      const chip = document.createElement('span');
      const repeatMeta = getRepeatFareMetaSafe(fareVal, repeatCtx || undefined);
      const repeatBadgeHtml = formatRepeatChipBadgeHtml(repeatMeta, 'fare-tile-repeat');
      const repeatTitleSuffix = formatRepeatChipTitleSuffix(repeatMeta, ' / ');
      let cls = 'chip';
      if (isPinnedLane && isPinned) cls += ' chip-pinned chip-pinned-removable chip-pinned-tile';
      else if (isPinned) cls += ' chip-catalog-pinned';
      if (repeatMeta && repeatMeta.status === 'in_progress') cls += ' chip-repeat-hot';
      else if (repeatMeta && repeatMeta.status === 'achieved') cls += ' chip-repeat-achieved';
      if (isEmpty) cls += ' chip-empty';
      if (isPinnedLane && isPinned && isEmpty) cls += ' chip-empty-pin';
      if (!isEmpty && fareVal === AppState.selectedReachableFare) cls += ' active';
      chip.className = cls;
      chip.dataset.fare = String(fareVal);

      const bindTapIfNotDragged = (el, handler, stopProp) => {
        let startX = 0, startY = 0, moved = false;
        el.addEventListener('pointerdown', (ev) => {
          if (stopProp) ev.stopPropagation();
          startX = ev.clientX;
          startY = ev.clientY;
          moved = false;
        }, { passive: true });
        el.addEventListener('pointermove', (ev) => {
          if (Math.abs(ev.clientX - startX) > 8 || Math.abs(ev.clientY - startY) > 8) moved = true;
        }, { passive: true });
        el.addEventListener('click', (ev) => {
          if (stopProp) ev.stopPropagation();
          if (moved) { moved = false; return; }
          handler(ev);
        });
      };

      // コックピット内「狙い目」レーン：左2段タイル（本体タップ＝検索、0駅非発火）＋右端縦中央×＝解除
      if (isPinnedLane && isPinned) {
        const mainSpan = document.createElement('span');
        mainSpan.className = 'fare-pinned-tile-main';
        if (isEmpty) {
          chip.title = fareVal + '円は当該駅なし。タップで案内表示／右の×で解除できます' + repeatTitleSuffix;
          mainSpan.innerHTML =
            '<span class="fare-pinned-tile-yen">🎯' + fareVal + '円</span>' +
            '<span class="fare-pinned-tile-cnt">0駅' + repeatBadgeHtml + '</span>';
          bindTapIfNotDragged(chip, () => {
            if (PinnedFaresFav.isReordering()) return;
            AppState.cockpitDraftFare = fareVal;
            updateSelectedFareBanner();
            const noteEl = document.getElementById('r-cockpit-draft-note');
            if (noteEl && noteEl.scrollIntoView) noteEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, false);
        } else {
          chip.title = fareVal + '円（' + count + '駅）を検索／右の×で狙い目解除' + repeatTitleSuffix;
          mainSpan.innerHTML =
            '<span class="fare-pinned-tile-yen">🎯' + fareVal + '円</span>' +
            '<span class="fare-pinned-tile-cnt">' + count + '駅' + repeatBadgeHtml + '</span>';
          bindTapIfNotDragged(chip, () => {
            if (PinnedFaresFav.isReordering()) return;
            AppState.cockpitDraftFare = null;
            selectAndSearchReachableFare(fareVal);
          }, false);
        }
        chip.appendChild(mainSpan);
        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'chip-pin-remove';
        rmBtn.setAttribute('aria-label', fareVal + '円を狙い目から解除');
        rmBtn.title = fareVal + '円を狙い目から解除';
        rmBtn.textContent = '×';
        bindTapIfNotDragged(rmBtn, () => {
          removePinnedFare(fareVal);
        }, true);
        chip.appendChild(rmBtn);
        return chip;
      }

      // 下部「JR運賃一覧」パネル：2段タイルボタン（狙い目も並び順維持・🎯マーク識別・タップで検索＆自動クローズ）
      const prefix = isPinned ? '🎯' : '';
      const yenHtml = '<span class="fare-tile-yen">' + prefix + fareVal + '円</span>';
      if (isEmpty) {
        chip.title = fareVal + '円は当該駅なし（タップすると固定登録の案内を表示）' + repeatTitleSuffix;
        chip.innerHTML = yenHtml + '<span class="fare-tile-cnt">0駅' + repeatBadgeHtml + '</span>';
        bindTapIfNotDragged(chip, () => {
          AppState.cockpitDraftFare = fareVal;
          updateSelectedFareBanner();
          const noteEl = document.getElementById('r-cockpit-draft-note');
          if (noteEl && noteEl.scrollIntoView) noteEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, false);
      } else {
        chip.title = fareVal + '円（' + count + '駅）を検索' + (isPinned ? '（狙い目固定中）' : '') + repeatTitleSuffix;
        chip.innerHTML = yenHtml + '<span class="fare-tile-cnt">' + count + '駅' + repeatBadgeHtml + '</span>';
        bindTapIfNotDragged(chip, () => {
          AppState.cockpitDraftFare = null;
          selectAndSearchReachableFare(fareVal);
        }, false);
      }
      return chip;
    }

    function updatePinSelectedButton() {
      const btn = document.getElementById('r-pin-selected-btn');
      if (!btn) return;
      const targetFare = Number(AppState.cockpitDraftFare || AppState.selectedReachableFare);
      const pinnedSet = new Set((AppState.pinnedFares || []).map((f) => Number(f)));
      btn.classList.remove('is-pinned');
      if (!Number.isInteger(targetFare) || targetFare <= 0) {
        btn.disabled = true;
        btn.textContent = '🎯 固定';
        btn.title = 'プルダウンや運賃一覧で金額を選ぶと狙い目に固定できます';
      } else if (pinnedSet.has(targetFare)) {
        btn.disabled = false;
        btn.classList.add('is-pinned');
        btn.textContent = '✓ ' + targetFare + '円 解除';
        btn.setAttribute('aria-label', targetFare + '円の狙い目固定を解除');
        btn.title = 'タップして' + targetFare + '円の狙い目固定を解除';
      } else {
        btn.disabled = false;
        btn.textContent = '🎯 ' + targetFare + '円を固定';
        btn.title = targetFare + '円を狙い目に固定します';
      }
      if (typeof syncRouteMapZoneSelectPinnedMarks === 'function') {
        syncRouteMapZoneSelectPinnedMarks();
      }
    }

    function isFareCatalogOpen() {
      if (typeof AppState.fareCatalogOpen === 'boolean') return AppState.fareCatalogOpen;
      const saved = readStorage(FARE_CATALOG_OPEN_STORAGE_KEY, null);
      if (saved === '1' || saved === '0') {
        AppState.fareCatalogOpen = saved === '1';
        return AppState.fareCatalogOpen;
      }
      AppState.fareCatalogOpen = !(Array.isArray(AppState.pinnedFares) && AppState.pinnedFares.length > 0);
      return AppState.fareCatalogOpen;
    }

    function setFareCatalogOpen(open) {
      AppState.fareCatalogOpen = Boolean(open);
      writeStorage(FARE_CATALOG_OPEN_STORAGE_KEY, AppState.fareCatalogOpen ? '1' : '0');
      renderReachableFareChips();
    }

    const HIGH_FARE_REMEMBER_STORAGE_KEY = 'trp_high_fare_remember_v1';
    const HIGH_FARE_OPEN_STORAGE_KEY = 'trp_high_fare_open_v1';

    function isHighFareRememberEnabled() {
      if (typeof AppState.highFareRemember === 'boolean') return AppState.highFareRemember;
      AppState.highFareRemember = readStorage(HIGH_FARE_REMEMBER_STORAGE_KEY, '0') === '1';
      return AppState.highFareRemember;
    }

    function isHighFareOpen() {
      if (typeof AppState.highFareOpen === 'boolean') return AppState.highFareOpen;
      if (isHighFareRememberEnabled()) {
        AppState.highFareOpen = readStorage(HIGH_FARE_OPEN_STORAGE_KEY, '0') === '1';
      } else {
        AppState.highFareOpen = false;
      }
      return AppState.highFareOpen;
    }

    function setHighFareOpen(open) {
      AppState.highFareOpen = Boolean(open);
      if (isHighFareRememberEnabled()) {
        writeStorage(HIGH_FARE_OPEN_STORAGE_KEY, AppState.highFareOpen ? '1' : '0');
      }
      renderReachableFareChips();
      if (typeof renderRouteMap === 'function' && AppState.loadedReachableStationId) {
        renderRouteMap(false);
      }
    }

    function setHighFareRemember(remember) {
      AppState.highFareRemember = Boolean(remember);
      writeStorage(HIGH_FARE_REMEMBER_STORAGE_KEY, AppState.highFareRemember ? '1' : '0');
      if (AppState.highFareRemember) {
        writeStorage(HIGH_FARE_OPEN_STORAGE_KEY, isHighFareOpen() ? '1' : '0');
      } else {
        writeStorage(HIGH_FARE_OPEN_STORAGE_KEY, '');
      }
      renderReachableFareChips();
    }

    function classifyFareSuica(row) {
      const total = Number(row && row.station_count) || 0;
      const okVal = (row && row.suica_ok_count != null && Number.isFinite(Number(row.suica_ok_count)))
        ? Number(row.suica_ok_count)
        : null;
      const nonCnt = (row && row.suica_non_count != null && Number.isFinite(Number(row.suica_non_count)))
        ? Number(row.suica_non_count)
        : 0;
      const crossCnt = (row && row.suica_area_cross_count != null && Number.isFinite(Number(row.suica_area_cross_count)))
        ? Number(row.suica_area_cross_count)
        : 0;
      if (okVal === null) {
        return { kind: 'unknown', badgeCls: '', tileCls: '', label: '', shortText: '', detail: '' };
      }
      const reasons = [];
      if (crossCnt > 0) reasons.push('エリア跨ぎ');
      if (nonCnt > 0) reasons.push('IC非対応駅');
      const reasonSuffix = reasons.length > 0 ? '（' + reasons.join('・') + 'を含む）' : '';
      if (total > 0 && okVal >= total) {
        return {
          kind: 'all',
          badgeCls: 'is-all',
          tileCls: 'suica-all',
          label: 'IC 全駅可',
          shortText: 'IC',
          detail: '到達' + total + '駅すべてSuica利用可'
        };
      }
      if (okVal > 0) {
        return {
          kind: 'partial',
          badgeCls: 'is-partial',
          tileCls: 'suica-partial',
          label: 'IC可 ' + okVal + '/' + total,
          shortText: '一部IC',
          detail: okVal + '/' + total + '駅でSuica利用可' + reasonSuffix
        };
      }
      return {
        kind: 'none',
        badgeCls: 'is-none',
        tileCls: 'suica-none',
        label: 'IC不可',
        shortText: 'IC不可',
        detail: 'Suica利用不可' + reasonSuffix
      };
    }

    function getReachableHighFareRows() {
      return (AppState.loadedReachableFares || [])
        .filter((r) => Number(r.station_count) > 0 && Number.isFinite(Number(r.ic_fare)) && !isShortDistanceFare(Number(r.ic_fare)))
        .sort((a, b) => Number(a.ic_fare) - Number(b.ic_fare));
    }

    function filterHighFareRowsBySuica(rows) {
      if (!AppState.highFareSuicaOnly) return rows;
      return rows.filter((r) => classifyFareSuica(r).kind !== 'none');
    }

    function makeHighFareChip(row, isPinned) {
      const fareVal = Number(row.ic_fare);
      const count = Number(row.station_count) || 0;
      const suicaInfo = classifyFareSuica(row);
      const chip = document.createElement('span');
      let cls = 'chip fare-high-tile';
      if (isPinned) cls += ' chip-catalog-pinned';
      if (suicaInfo.tileCls) cls += ' ' + suicaInfo.tileCls;
      if (fareVal === AppState.selectedReachableFare) cls += ' active';
      chip.className = cls;
      chip.dataset.fare = String(fareVal);
      const prefix = isPinned ? '🎯' : '';
      const badgeHtml = suicaInfo.label
        ? '<span class="fare-ic-badge ' + suicaInfo.badgeCls + '">' + escapeHtml(suicaInfo.label) + '</span>'
        : '';
      chip.title = fareVal + '円（' + count + '駅）' +
        (suicaInfo.detail ? ' / ' + suicaInfo.detail : '') +
        (isPinned ? '（狙い目固定中）' : '');
      chip.innerHTML =
        '<span class="fare-tile-yen">' + prefix + fareVal + '円</span>' +
        '<span class="fare-tile-cnt">' + count + '駅</span>' +
        badgeHtml;
      let startX = 0, startY = 0, moved = false;
      chip.addEventListener('pointerdown', (ev) => {
        startX = ev.clientX;
        startY = ev.clientY;
        moved = false;
      }, { passive: true });
      chip.addEventListener('pointermove', (ev) => {
        if (Math.abs(ev.clientX - startX) > 8 || Math.abs(ev.clientY - startY) > 8) moved = true;
      }, { passive: true });
      chip.addEventListener('click', () => {
        if (moved) { moved = false; return; }
        AppState.cockpitDraftFare = null;
        selectAndSearchReachableFare(fareVal);
      });
      return chip;
    }

    function renderReachableFareChips() {
      const hint = document.getElementById('r-fares-hint');
      const container = document.getElementById('r-fare-chips');
      if (!hint || !container) return;

      if (!AppState.loadedReachableStationId || AppState.loadedReachableFares.length === 0) {
        hint.classList.remove('hidden');
        updateSelectedFareBanner();
        return;
      }

      if (AppState.cockpitDraftOriginId !== AppState.loadedReachableStationId) {
        AppState.cockpitDraftOriginId = AppState.loadedReachableStationId;
        AppState.cockpitDraftFare = null;
      }

      if (!FareCatalog.loaded && !FareCatalog.loadPromise && !FareCatalog.loadError && typeof ensureFareCatalogLoaded === 'function') {
        ensureFareCatalogLoaded().then(() => {
          if (FareCatalog.loaded) renderReachableFareChips();
        });
      }

      const countMap = new Map();
      for (const row of AppState.loadedReachableFares) {
        countMap.set(Number(row.ic_fare), Number(row.station_count) || 0);
      }

      const pinnedFares = PinnedFaresFav.getItems(countMap);
      const pinnedSet = new Set(pinnedFares.map((f) => Number(f)));
      const reachableRepeatCtx = createRepeatFareContext(pinnedSet);

      const catalogSet = new Set();
      if (FareCatalog.loaded && Array.isArray(FareCatalog.allFares) && FareCatalog.allFares.length > 0) {
        const cap = FareCatalog.tokyoMaxFare > 0 ? Math.min(FareCatalog.tokyoMaxFare, SHORT_DISTANCE_MAX_FARE) : SHORT_DISTANCE_MAX_FARE;
        for (const f of FareCatalog.allFares) {
          if (Number(f) <= cap) catalogSet.add(Number(f));
        }
      }
      for (const row of AppState.loadedReachableFares) {
        if (isShortDistanceFare(row.ic_fare)) catalogSet.add(Number(row.ic_fare));
      }

      const fullCatalogFares = Array.from(new Set([...catalogSet, ...pinnedSet])).sort((a, b) => a - b);
      const reachableShortFares = AppState.loadedReachableFares
        .map((r) => Number(r.ic_fare))
        .filter((f) => isShortDistanceFare(f))
        .sort((a, b) => a - b);

      const highReachableRows = getReachableHighFareRows();
      const highFareOpen = isHighFareOpen();
      const highVisibleRows = filterHighFareRowsBySuica(highReachableRows);
      const highRowMap = new Map(highReachableRows.map((r) => [Number(r.ic_fare), r]));
      const highFareSet = new Set(highRowMap.keys());

      // 狙い目運賃も含め、JRの設定運賃を抜け漏れなく階段順で並べる（高額帯展開時は重複を避けて下段に分離）
      const catalogFares = (AppState.showZeroFares ? fullCatalogFares : reachableShortFares)
        .filter((f) => !highFareOpen || !highFareSet.has(f));

      const stationDisplay = AppState.loadedReachableStationDisplay || '選択駅';
      const catalogOpen = isFareCatalogOpen();

      container.innerHTML = '';
      hint.classList.add('hidden');

      // 1. コックピット枠（上段: 発駅＋運賃指定プルダウン＋固定ボタン / 下段: 狙い目横スクロール1行）
      const cockpit = document.createElement('div');
      cockpit.className = 'fare-cockpit';

      const topRow = document.createElement('div');
      topRow.className = 'fare-cockpit-top';

      const originEl = document.createElement('span');
      originEl.className = 'fare-cockpit-origin';
      originEl.innerHTML = escapeHtml(stationDisplay) + '発<span class="fare-cockpit-origin-arrow" aria-hidden="true">→</span>';
      topRow.appendChild(originEl);

      const controls = document.createElement('div');
      controls.className = 'fare-cockpit-controls';

      const stepper = document.createElement('div');
      stepper.className = 'fare-cockpit-stepper';

      const prevFareBtn = document.createElement('button');
      prevFareBtn.type = 'button';
      prevFareBtn.id = 'r-fare-prev-btn';
      prevFareBtn.className = 'fare-step-btn';
      prevFareBtn.textContent = '‹';
      prevFareBtn.addEventListener('click', () => stepReachableFare(-1));

      const nextFareBtn = document.createElement('button');
      nextFareBtn.type = 'button';
      nextFareBtn.id = 'r-fare-next-btn';
      nextFareBtn.className = 'fare-step-btn';
      nextFareBtn.textContent = '›';
      nextFareBtn.addEventListener('click', () => stepReachableFare(1));

      const jumpSelect = document.createElement('select');
      jumpSelect.id = 'r-fare-jump-select';
      jumpSelect.className = 'fare-cockpit-select';
      jumpSelect.setAttribute('aria-label', '検索または固定するIC運賃を選択');

      const ph = document.createElement('option');
      ph.value = '';
      ph.textContent = 'IC運賃を選択...';
      jumpSelect.appendChild(ph);

      const buildFareOption = (f) => {
        const opt = document.createElement('option');
        opt.value = String(f);
        const cnt = countMap.get(f) || 0;
        const isPin = pinnedSet.has(f);
        if (cnt > 0) {
          opt.textContent = (isPin ? '🎯 ' : '') + 'IC ' + f + '円（' + cnt + '駅）';
        } else {
          opt.textContent = (isPin ? '🎯⊘ ' : '⊘ ') + 'IC ' + f + '円（0駅' + (isPin ? '' : '・固定可') + '）';
        }
        return opt;
      };
      const addedJumpFares = new Set();
      const appendUniqueOpt = (parent, f, extraSuffix) => {
        if (addedJumpFares.has(f)) return;
        addedJumpFares.add(f);
        const opt = buildFareOption(f);
        if (extraSuffix) opt.textContent += ' [' + extraSuffix + ']';
        parent.appendChild(opt);
      };
      const getHighSuffix = (f) => highRowMap.has(f) ? classifyFareSuica(highRowMap.get(f)).shortText : '';
      const shortJumpFares = highFareOpen
        ? fullCatalogFares.filter((f) => isShortDistanceFare(f) || !highFareSet.has(f))
        : fullCatalogFares;
      const reachJumpFares = shortJumpFares.filter((f) => (countMap.get(f) || 0) > 0);
      const zeroJumpFares = shortJumpFares.filter((f) => (countMap.get(f) || 0) === 0);
      if (!AppState.showZeroFares && reachJumpFares.length > 0 && zeroJumpFares.length > 0) {
        const ogReach = document.createElement('optgroup');
        ogReach.label = highFareOpen ? '近距離（この発駅から到達あり）' : 'この発駅から到達あり';
        for (const f of reachJumpFares) appendUniqueOpt(ogReach, f, getHighSuffix(f));
        jumpSelect.appendChild(ogReach);
        const ogZero = document.createElement('optgroup');
        ogZero.label = '0駅（固定登録のみ可）';
        for (const f of zeroJumpFares) appendUniqueOpt(ogZero, f, getHighSuffix(f));
        jumpSelect.appendChild(ogZero);
      } else if (highFareOpen && shortJumpFares.length > 0) {
        const ogShort = document.createElement('optgroup');
        ogShort.label = '近距離（券売機の範囲）';
        for (const f of shortJumpFares) appendUniqueOpt(ogShort, f, getHighSuffix(f));
        jumpSelect.appendChild(ogShort);
      } else {
        for (const f of shortJumpFares) {
          appendUniqueOpt(jumpSelect, f, getHighSuffix(f));
        }
      }

      if (highFareOpen && highVisibleRows.length > 0) {
        const ogHigh = document.createElement('optgroup');
        ogHigh.label = '高額帯（券売機の上限超）';
        for (const r of highVisibleRows) {
          const rf = Number(r.ic_fare);
          appendUniqueOpt(ogHigh, rf, getHighSuffix(rf));
        }
        jumpSelect.appendChild(ogHigh);
      }

      const activeSelectVal = AppState.cockpitDraftFare || AppState.selectedReachableFare;
      const activeSelectNum = Number(activeSelectVal);
      if (activeSelectVal != null && Number.isFinite(activeSelectNum) && activeSelectNum > 0 && !addedJumpFares.has(activeSelectNum) && highRowMap.has(activeSelectNum)) {
        const ogCurHigh = document.createElement('optgroup');
        ogCurHigh.label = '高額帯（選択中）';
        appendUniqueOpt(ogCurHigh, activeSelectNum, getHighSuffix(activeSelectNum));
        jumpSelect.appendChild(ogCurHigh);
      }
      if (activeSelectVal != null && addedJumpFares.has(activeSelectNum)) {
        jumpSelect.value = String(activeSelectNum);
      }

      jumpSelect.addEventListener('change', () => {
        const val = Number(jumpSelect.value);
        if (!Number.isFinite(val) || val <= 0) {
          AppState.cockpitDraftFare = null;
          updateSelectedFareBanner();
          return;
        }
        const cnt = countMap.get(val) || 0;
        if (cnt > 0) {
          AppState.cockpitDraftFare = null;
          selectAndSearchReachableFare(val);
        } else {
          AppState.cockpitDraftFare = val;
          updateSelectedFareBanner();
        }
      });
      stepper.appendChild(prevFareBtn);
      stepper.appendChild(jumpSelect);
      stepper.appendChild(nextFareBtn);
      controls.appendChild(stepper);

      const pinSelBtn = document.createElement('button');
      pinSelBtn.type = 'button';
      pinSelBtn.id = 'r-pin-selected-btn';
      pinSelBtn.className = 'fare-pin-selected-btn';
      pinSelBtn.addEventListener('click', () => {
        const targetFare = Number(AppState.cockpitDraftFare || AppState.selectedReachableFare);
        if (!Number.isInteger(targetFare) || targetFare <= 0) return;
        const alreadyPinned = (AppState.pinnedFares || []).some((f) => Number(f) === targetFare);
        if (alreadyPinned) {
          removePinnedFare(targetFare);
        } else {
          AppState.cockpitDraftFare = null;
          addPinnedFare(targetFare);
        }
      });
      controls.appendChild(pinSelBtn);

      topRow.appendChild(controls);
      cockpit.appendChild(topRow);

      // 0駅運賃をプルダウンで仮選択したときだけ出すガイド
      const draftNote = document.createElement('div');
      draftNote.id = 'r-cockpit-draft-note';
      draftNote.className = 'fare-cockpit-draft-note hidden';
      cockpit.appendChild(draftNote);

      // 狙い目レーン（ヘッダ上段＋タイル全幅下段）
      const pinnedRow = document.createElement('div');
      pinnedRow.className = pinnedFares.length > 0 ? 'fare-cockpit-pinned' : 'fare-cockpit-pinned is-empty';

      if (pinnedFares.length > 0) {
        const pinnedHead = document.createElement('div');
        pinnedHead.className = 'fare-cockpit-pinned-head';

        const tagPinned = document.createElement('span');
        tagPinned.className = 'fare-lane-tag is-inline';
        tagPinned.innerHTML =
          '<span class="fare-lane-tag-main">🎯 狙い目</span>' +
          '<span class="fare-lane-tag-sub">' + pinnedFares.length + '件</span>';
        pinnedHead.appendChild(tagPinned);

        if (pinnedFares.length >= 2) {
          const tb = document.createElement('span');
          tb.className = 'fare-pinned-toolbar';
          tb.innerHTML =
            SortableUI.renderSortSelectHtml(PinnedFaresFav, { ariaLabel: '狙い目運賃の並び順' }) +
            SortableUI.renderReorderToggleHtml(PinnedFaresFav, { idleLabel: '↕', doneLabel: '✓' });
          pinnedHead.appendChild(tb);
          SortableUI.bindSortSelect(tb, PinnedFaresFav);
          SortableUI.bindReorderToggle(tb, PinnedFaresFav, () => countMap);
        }
        pinnedRow.appendChild(pinnedHead);
      } else {
        const tagPinned = document.createElement('span');
        tagPinned.className = 'fare-lane-tag';
        tagPinned.textContent = '🎯 狙い目';
        pinnedRow.appendChild(tagPinned);
      }

      if (pinnedFares.length > 0) {
        const scrollPinned = document.createElement('div');
        scrollPinned.className = 'fare-lane-scroll';
        const isReord = PinnedFaresFav.isReordering();
        pinnedFares.forEach((f, idx) => {
          const chipEl = makeReachableFareChip(f, countMap.get(f) || 0, true, 'pinned', reachableRepeatCtx);
          chipEl.setAttribute('data-sortable-key', String(f));
          if (isReord) {
            if (SortableUI.supportsPointerDrag()) {
              const handle = document.createElement('span');
              handle.className = 'trp-drag-handle';
              handle.setAttribute('aria-hidden', 'true');
              handle.textContent = '⋮⋮';
              chipEl.insertBefore(handle, chipEl.firstChild);
            }
            const mvWrap = document.createElement('span');
            mvWrap.innerHTML = SortableUI.renderItemMoveControlsHtml(PinnedFaresFav, String(f), idx, pinnedFares.length);
            if (mvWrap.firstChild) chipEl.insertBefore(mvWrap.firstChild, chipEl.lastChild);
          }
          scrollPinned.appendChild(chipEl);
        });
        pinnedRow.appendChild(scrollPinned);
        SortableUI.attachReorderHandlers(scrollPinned, PinnedFaresFav, countMap);
      } else {
        const emptyMsg = document.createElement('span');
        emptyMsg.className = 'fare-pinned-empty';
        emptyMsg.textContent = '運賃を選んで上の「🎯 固定」を押すと、ここに並びます';
        pinnedRow.appendChild(emptyMsg);
      }
      cockpit.appendChild(pinnedRow);
      container.appendChild(cockpit);

      // 2. 折りたたみ式「JR運賃一覧」（デフォルトで0駅も通覧・候補駅0を隠すトグル付き）
      const accordion = document.createElement('div');
      accordion.className = 'fare-catalog-accordion';

      const accHead = document.createElement('div');
      accHead.className = 'fare-catalog-head';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'fare-catalog-toggle-btn';
      toggleBtn.setAttribute('aria-expanded', catalogOpen ? 'true' : 'false');
      const highMetaNote = (highReachableRows.length > 0 && !highFareOpen)
        ? '（他＋高額' + highReachableRows.length + '）'
        : '';
      toggleBtn.innerHTML =
        '<span class="fare-catalog-chevron" aria-hidden="true">' + (catalogOpen ? '▾' : '▸') + '</span>' +
        '<span class="fare-lane-tag catalog">JR運賃一覧</span>' +
        '<span class="fare-lane-meta">到達' + reachableShortFares.length + ' / 全' + fullCatalogFares.length + '段階' + highMetaNote + '</span>';
      toggleBtn.addEventListener('click', () => setFareCatalogOpen(!catalogOpen));
      accHead.appendChild(toggleBtn);

      const headRight = document.createElement('div');
      headRight.className = 'fare-catalog-head-right';

      const hideZeroLbl = document.createElement('label');
      hideZeroLbl.className = 'fare-zero-inline';
      hideZeroLbl.title = 'チェックすると、この発駅から到達駅がない（0駅）運賃を一覧から隠します';
      const hideZeroCb = document.createElement('input');
      hideZeroCb.type = 'checkbox';
      hideZeroCb.checked = !AppState.showZeroFares;
      hideZeroCb.addEventListener('change', () => {
        AppState.showZeroFares = !hideZeroCb.checked;
        saveShowZeroFares(AppState.showZeroFares);
        if (AppState.showZeroFares && !FareCatalog.loaded && typeof ensureFareCatalogLoaded === 'function') {
          ensureFareCatalogLoaded().then(() => renderReachableFareChips());
        } else {
          renderReachableFareChips();
        }
      });
      hideZeroLbl.appendChild(hideZeroCb);
      hideZeroLbl.appendChild(document.createTextNode('候補駅0を隠す'));
      headRight.appendChild(hideZeroLbl);

      const openPill = document.createElement('button');
      openPill.type = 'button';
      openPill.className = 'fare-catalog-open-pill';
      openPill.setAttribute('aria-expanded', catalogOpen ? 'true' : 'false');
      openPill.textContent = catalogOpen ? '畳む ▴' : '開く ▾';
      openPill.addEventListener('click', () => setFareCatalogOpen(!catalogOpen));
      headRight.appendChild(openPill);

      accHead.appendChild(headRight);
      accordion.appendChild(accHead);

      const accBody = document.createElement('div');
      accBody.className = 'fare-catalog-body' + (catalogOpen ? '' : ' hidden');
      if (catalogFares.length > 0) {
        const gridCatalog = document.createElement('div');
        gridCatalog.className = 'fare-catalog-grid';
        for (const f of catalogFares) {
          gridCatalog.appendChild(makeReachableFareChip(f, countMap.get(f) || 0, pinnedSet.has(f), 'catalog', reachableRepeatCtx));
        }
        accBody.appendChild(gridCatalog);
      }
      if (highReachableRows.length > 0) {
        if (!highFareOpen) {
          const expandWrap = document.createElement('div');
          expandWrap.className = 'fare-high-expand-wrap';
          const expandBtn = document.createElement('button');
          expandBtn.type = 'button';
          expandBtn.id = 'r-high-fare-expand-btn';
          expandBtn.className = 'fare-high-expand-btn';
          const firstHighFare = Number(highReachableRows[0].ic_fare);
          const suicaReachHighCnt = highReachableRows.filter((r) => classifyFareSuica(r).kind !== 'none').length;
          const suicaSummary = highReachableRows.some((r) => classifyFareSuica(r).kind !== 'unknown')
            ? '・IC可' + suicaReachHighCnt + '段階'
            : '';
          expandBtn.textContent = '＋ ' + firstHighFare + '円以上を表示（あと' + highReachableRows.length + '段階' + suicaSummary + '）';
          expandBtn.addEventListener('click', () => setHighFareOpen(true));
          expandWrap.appendChild(expandBtn);
          accBody.appendChild(expandWrap);
        } else {
          const highSec = document.createElement('div');
          highSec.className = 'fare-high-section';
          highSec.id = 'r-high-fare-section';

          const highHead = document.createElement('div');
          highHead.className = 'fare-high-head';

          const highTitle = document.createElement('div');
          highTitle.className = 'fare-high-title';
          highTitle.innerHTML =
            '<span>高額帯（券売機の上限超）</span>' +
            '<span class="fare-high-title-sub">' + highVisibleRows.length + '/' + highReachableRows.length + '段階</span>';
          highHead.appendChild(highTitle);

          const highActions = document.createElement('div');
          highActions.className = 'fare-high-actions';

          const remLbl = document.createElement('label');
          remLbl.className = 'fare-zero-inline';
          remLbl.title = 'オンにすると、次回読み込み時も高額帯の開閉状態を復元します';
          const remCb = document.createElement('input');
          remCb.type = 'checkbox';
          remCb.id = 'r-high-fare-remember-cb';
          remCb.checked = isHighFareRememberEnabled();
          remCb.addEventListener('change', () => setHighFareRemember(remCb.checked));
          remLbl.appendChild(remCb);
          remLbl.appendChild(document.createTextNode('前回状態を記憶'));
          highActions.appendChild(remLbl);

          const closeHighBtn = document.createElement('button');
          closeHighBtn.type = 'button';
          closeHighBtn.className = 'fare-high-close-btn';
          closeHighBtn.textContent = '高額帯を畳む ▴';
          closeHighBtn.addEventListener('click', () => setHighFareOpen(false));
          highActions.appendChild(closeHighBtn);

          highHead.appendChild(highActions);
          highSec.appendChild(highHead);

          const highSub = document.createElement('div');
          highSub.className = 'fare-high-subbar';

          const suicaLbl = document.createElement('label');
          suicaLbl.className = 'fare-zero-inline';
          suicaLbl.title = 'チェックすると、到達全駅がSuica対象外の運賃帯を隠します（一部可は残します）';
          const suicaCb = document.createElement('input');
          suicaCb.type = 'checkbox';
          suicaCb.id = 'r-high-fare-suica-cb';
          suicaCb.checked = Boolean(AppState.highFareSuicaOnly);
          suicaCb.addEventListener('change', () => {
            AppState.highFareSuicaOnly = suicaCb.checked;
            renderReachableFareChips();
            if (typeof renderRouteMap === 'function' && AppState.loadedReachableStationId) {
              renderRouteMap(false);
            }
          });
          suicaLbl.appendChild(suicaCb);
          suicaLbl.appendChild(document.createTextNode('Suica可のみ'));
          highSub.appendChild(suicaLbl);

          const legend = document.createElement('div');
          legend.className = 'fare-high-legend';
          legend.innerHTML =
            '<span class="fare-ic-badge is-all">IC 全駅可</span>' +
            '<span class="fare-ic-badge is-partial">IC可 一部</span>' +
            '<span class="fare-ic-badge is-none">IC不可</span>';
          highSub.appendChild(legend);
          highSec.appendChild(highSub);

          if (highVisibleRows.length > 0) {
            const gridHigh = document.createElement('div');
            gridHigh.className = 'fare-catalog-grid fare-high-grid';
            for (const r of highVisibleRows) {
              gridHigh.appendChild(makeHighFareChip(r, pinnedSet.has(Number(r.ic_fare))));
            }
            highSec.appendChild(gridHigh);
          } else {
            const emptyNote = document.createElement('p');
            emptyNote.className = 'fare-high-empty-note';
            emptyNote.textContent = 'Suicaで利用できる高額運賃帯はありません。「Suica可のみ」を外すと全段階を表示できます。';
            highSec.appendChild(emptyNote);
          }
          accBody.appendChild(highSec);
        }
      }
      accordion.appendChild(accBody);
      container.appendChild(accordion);

      updateSelectedFareBanner();
    }


    function getReachableStepFareList() {
      const seen = new Set();
      const out = [];
      const includeHigh = isHighFareOpen();
      const curFare = Number(AppState.cockpitDraftFare || AppState.selectedReachableFare);
      for (const r of (AppState.loadedReachableFares || [])) {
        const f = Number(r.ic_fare);
        const cnt = Number(r.station_count) || 0;
        if (cnt <= 0 || !Number.isFinite(f) || seen.has(f)) continue;
        const isShort = isShortDistanceFare(f);
        const isCurrentHigh = !isShort && Number.isFinite(curFare) && f === curFare;
        if (isShort || isCurrentHigh || (includeHigh && (!AppState.highFareSuicaOnly || classifyFareSuica(r).kind !== 'none'))) {
          seen.add(f);
          out.push(f);
        }
      }
      out.sort((a, b) => a - b);
      return out;
    }

    function findAdjacentReachableFare(curFare, delta) {
      const list = getReachableStepFareList();
      if (list.length === 0) return null;
      const cur = Number(curFare);
      if (!Number.isFinite(cur) || cur <= 0) {
        return delta >= 0 ? list[0] : null;
      }
      if (delta < 0) {
        for (let i = list.length - 1; i >= 0; i--) {
          if (list[i] < cur) return list[i];
        }
        return null;
      }
      for (let i = 0; i < list.length; i++) {
        if (list[i] > cur) return list[i];
      }
      return null;
    }

    function updateFareStepButtons() {
      const prevBtn = document.getElementById('r-fare-prev-btn');
      const nextBtn = document.getElementById('r-fare-next-btn');
      if (!prevBtn && !nextBtn) return;
      const curFare = Number(AppState.cockpitDraftFare || AppState.selectedReachableFare);
      const prevFare = findAdjacentReachableFare(curFare, -1);
      const nextFare = findAdjacentReachableFare(curFare, 1);
      if (prevBtn) {
        prevBtn.disabled = prevFare == null;
        const lbl = prevFare != null ? ('前の運賃（IC ' + prevFare + '円）へ') : 'これより安い運賃はありません';
        prevBtn.title = lbl;
        prevBtn.setAttribute('aria-label', lbl);
      }
      if (nextBtn) {
        nextBtn.disabled = nextFare == null;
        const lbl = nextFare != null ? ('次の運賃（IC ' + nextFare + '円）へ') : 'これより高い運賃はありません';
        nextBtn.title = lbl;
        nextBtn.setAttribute('aria-label', lbl);
      }
    }

    function stepReachableFare(delta) {
      const curFare = Number(AppState.cockpitDraftFare || AppState.selectedReachableFare);
      const targetFare = findAdjacentReachableFare(curFare, delta);
      if (targetFare == null) return;
      AppState.cockpitDraftFare = null;
      selectAndSearchReachableFare(targetFare);
    }

    function updateSelectedFareBanner() {
      const statusEl = document.getElementById('r-fare-status');
      const fare = AppState.selectedReachableFare;
      const hasValidFare = fare != null && Number.isFinite(Number(fare)) && Number(fare) > 0;
      if (statusEl) {
        if (!hasValidFare) {
          statusEl.classList.add('hidden');
          statusEl.textContent = '';
        } else {
          const fareNum = Number(fare);
          const foundRow = (AppState.loadedReachableFares || []).find((r) => Number(r.ic_fare) === fareNum);
          const countNum = foundRow
            ? Number(foundRow.station_count)
            : (AppState.lastReachableFare === fareNum && Array.isArray(AppState.lastReachableStations) ? AppState.lastReachableStations.length : null);
          statusEl.classList.remove('hidden');
          const foundSuica = foundRow ? classifyFareSuica(foundRow) : null;
          const suicaSuffix = (!isShortDistanceFare(fareNum) && foundSuica && foundSuica.label)
            ? (' · ' + foundSuica.label)
            : '';
          statusEl.textContent = (countNum != null ? ('到達 ' + countNum + '駅 · ') : '') + '路線図連動中' + suicaSuffix;
        }
      }

      const jumpSelect = document.getElementById('r-fare-jump-select');
      if (jumpSelect) {
        const targetVal = AppState.cockpitDraftFare || (hasValidFare ? Number(fare) : null);
        const valStr = targetVal ? String(targetVal) : '';
        if (Array.from(jumpSelect.options).some((o) => o.value === valStr)) {
          jumpSelect.value = valStr;
        } else {
          jumpSelect.value = '';
        }
      }

      const draftNote = document.getElementById('r-cockpit-draft-note');
      if (draftNote) {
        const draftVal = Number(AppState.cockpitDraftFare);
        if (Number.isInteger(draftVal) && draftVal > 0) {
          draftNote.classList.remove('hidden');
          draftNote.innerHTML =
            '<span>' + draftVal + '円は当該駅なし。「🎯 固定」登録できます</span>' +
            '<button type="button" class="fare-cockpit-draft-clear" id="r-cockpit-draft-clear">戻す</button>';
          const clr = document.getElementById('r-cockpit-draft-clear');
          if (clr) {
            clr.addEventListener('click', () => {
              AppState.cockpitDraftFare = null;
              updateSelectedFareBanner();
            });
          }
        } else {
          draftNote.classList.add('hidden');
          draftNote.innerHTML = '';
        }
      }

      updatePinSelectedButton();
      updateFareStepButtons();
      if (typeof renderJourneyFareBar === 'function') renderJourneyFareBar();
    }

    function selectAndSearchReachableFare(fareVal) {
      const num = Number(fareVal);
      if (!Number.isFinite(num) || num <= 0) return;
      AppState.selectedReachableFare = num;
      AppState.routeFareOverlayEnabled = true;
      AppState.routeFareOverlayFare = num;
      highlightReachableChip();
      renderRouteMap(true);
      runReachableSearch(num);
    }

    function highlightReachableChip() {
      AppState.cockpitDraftFare = null;
      document.querySelectorAll('#r-fare-chips .chip').forEach((el) => {
        if (el.classList.contains('chip-empty')) {
          el.classList.remove('active');
          return;
        }
        const isAct = Number(el.dataset.fare) === Number(AppState.selectedReachableFare);
        el.classList.toggle('active', isAct);
      });
      document.querySelectorAll('#r-fare-chips .fare-lane-scroll').forEach((scroller) => {
        const act = scroller.querySelector('.chip.active');
        if (!act || scroller.scrollWidth <= scroller.clientWidth + 4) return;
        const sRect = scroller.getBoundingClientRect();
        const aRect = act.getBoundingClientRect();
        const targetLeft = scroller.scrollLeft + (aRect.left - sRect.left) - (scroller.clientWidth - aRect.width) / 2;
        scroller.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      });
      updateSelectedFareBanner();
    }

    function clearReachableFallbackNotice() {
      const el = document.getElementById('r-fare-fallback-note');
      if (el) el.remove();
    }

    function bindFallbackNoticeAutoDismiss(container) {
      if (!container || container.dataset.fallbackDismissBound === '1') return;
      container.dataset.fallbackDismissBound = '1';
      const maybeDismiss = () => {
        queueMicrotask(() => {
          const note = document.getElementById('r-fare-fallback-note');
          if (!note) return;
          const applied = Number(note.dataset.appliedFare);
          if (Number(AppState.selectedReachableFare) !== applied) {
            note.remove();
          }
        });
      };
      container.addEventListener('click', maybeDismiss);
      container.addEventListener('change', maybeDismiss);
    }

    function showReachableFallbackNotice(hint, message, appliedFare) {
      if (!hint || !hint.parentNode) return;
      let note = document.getElementById('r-fare-fallback-note');
      if (!note) {
        note = document.createElement('div');
        note.id = 'r-fare-fallback-note';
        note.className = 'fare-fallback-note';
        note.setAttribute('role', 'status');
        hint.parentNode.insertBefore(note, hint.nextSibling);
      }
      note.dataset.appliedFare = String(appliedFare);
      note.innerHTML = '';
      const msgSpan = document.createElement('span');
      msgSpan.textContent = message;
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'fare-fallback-close';
      closeBtn.setAttribute('aria-label', '通知を閉じる');
      closeBtn.title = '閉じる';
      closeBtn.textContent = '×';
      closeBtn.addEventListener('click', clearReachableFallbackNotice);
      note.appendChild(msgSpan);
      note.appendChild(closeBtn);
    }

    async function syncReachableFares(forceReload, opts) {
      const optObj = opts || {};
      const rawOptPref = optObj.preferredFare != null ? Number(optObj.preferredFare) : null;
      const optPreferredFare = (rawOptPref != null && Number.isInteger(rawOptPref) && rawOptPref > 0) ? rawOptPref : null;
      const optPreferredLabel = optObj.preferredFareLabel ? String(optObj.preferredFareLabel) : '';
      const rFromEl = document.getElementById('r-from');
      const hint = document.getElementById('r-fares-hint');
      const container = document.getElementById('r-fare-chips');
      if (!rFromEl || !hint || !container) return;
      const rawInput = rFromEl.value;

      if (!rawInput.trim()) {
        clearReachableFallbackNotice();
        if (typeof resetReachableSearchState === 'function') {
          resetReachableSearchState();
        }
        container.innerHTML = '';
        hint.className = 'chips-hint';
        hint.textContent = '※出発駅を選ぶと、その駅から実際に行ける全IC運賃の一覧が表示されます';
        updateSelectedFareBanner();
        renderRouteMap(false);
        return;
      }

      const rFromRef = document.getElementById('r-from');
      if (!forceReload && !isKnownStationInput(rawInput, rFromRef)) {
        return;
      }

      const seq = ++AppState.reachableSeq;
      const hasSB = typeof StationBinding !== 'undefined' && StationBinding;
      let station = null;
      if (hasSB) {
        const goalCtx = (typeof JourneyState !== 'undefined' && JourneyState && JourneyState.goalStation) ? JourneyState.goalStation : null;
        const rRes = await StationBinding.resolveForInput(rFromRef, {
          rawInput,
          contextStation: goalCtx,
          resolveFallback: resolveStation
        });
        if (seq !== AppState.reachableSeq) return;
        if (rRes.status === 'ambiguous') {
          const isTyping = typeof document !== 'undefined' && document.activeElement === rFromRef;
          if (!forceReload && isTyping) return;
          clearReachableFallbackNotice();
          if (typeof resetReachableSearchState === 'function') {
            resetReachableSearchState({ keepDraft: true });
          }
          container.innerHTML = '';
          hint.className = 'chips-hint';
          StationBinding.renderDisambigBox(hint, '出発駅', rRes.query, rRes.candidates, async (cand) => {
            if (typeof applyReachableOriginStation === 'function') {
              await applyReachableOriginStation(cand, { routeMapMode: 'switch', forceReload: true });
            } else {
              StationBinding.bind(rFromRef, cand);
              syncReachableFares(true);
            }
          });
          updateSelectedFareBanner();
          renderRouteMap(false);
          return;
        }
        station = rRes.status === 'ok' ? rRes.station : null;
      } else {
        station = await resolveStation(rawInput);
        if (seq !== AppState.reachableSeq) return;
      }

      if (!station) {
        clearReachableFallbackNotice();
        if (typeof resetReachableSearchState === 'function') {
          resetReachableSearchState({ keepDraft: true });
        }
        container.innerHTML = '';
        hint.className = 'error-banner';
        hint.textContent = '「' + cleanDisplayStation(rawInput) + '」は現在の収録駅マスタに含まれていません。候補リストまたは下の路線図から選択してください。';
        updateSelectedFareBanner();
        renderRouteMap(false);
        return;
      }

      if (!forceReload && station.id === AppState.loadedReachableStationId) return;

      const rawPrevFare = AppState.selectedReachableFare != null
        ? AppState.selectedReachableFare
        : AppState.lastReachableFare;
      const prevFareNum = Number(rawPrevFare);
      const prevSelectedFare = optPreferredFare != null
        ? optPreferredFare
        : ((rawPrevFare != null && Number.isInteger(prevFareNum) && prevFareNum > 0)
            ? prevFareNum
            : null);

      clearReachableFallbackNotice();
      AppState.loadedReachableStationId = station.id;
      AppState.loadedReachableFares = [];
      AppState.selectedReachableFare = null;
      const lineLabel = formatLinesLabel({ station_id: station.id }, 2);
      const stationDisplay = lineLabel ? station.name + '（' + lineLabel + '）' : station.name;
      AppState.loadedReachableStationDisplay = stationDisplay;

      hint.className = 'chips-hint';
      hint.textContent = stationDisplay + '駅のIC運賃データを取得中...';
      container.innerHTML = '';

      try {
        const promises = [fetchStationFares(station.id)];
        if (AppState.showZeroFares && !FareCatalog.loaded) {
          promises.push(ensureFareCatalogLoaded());
        }
        const results = await Promise.all(promises);
        const faresList = results[0];
        if (seq !== AppState.reachableSeq) return;

        if (faresList.length === 0) {
          hint.className = 'error-banner';
          hint.textContent = stationDisplay + '駅の運賃データがまだ登録されていません。';
          return;
        }

        AppState.loadedReachableFares = faresList;
        const countMap = new Map(faresList.map((f) => [f.ic_fare, f.station_count]));
        const hasPrevFare = prevSelectedFare != null && (countMap.get(prevSelectedFare) || 0) > 0;
        const orderedPinned = PinnedFaresFav.getItems(countMap);
        const firstPinnedHit = orderedPinned.find((f) => (countMap.get(f) || 0) > 0);
        const fallbackFare = firstPinnedHit != null ? firstPinnedHit : faresList[0].ic_fare;
        const initialFare = hasPrevFare ? prevSelectedFare : fallbackFare;
        AppState.selectedReachableFare = initialFare;
        AppState.routeFareOverlayEnabled = true;
        AppState.routeFareOverlayFare = initialFare;

        bindFallbackNoticeAutoDismiss(container);
        renderReachableFareChips();
        if (prevSelectedFare != null && !hasPrevFare) {
          const reasonLabel = firstPinnedHit != null ? '狙い目運賃' : '最安運賃';
          const fallbackMsg = '※ ' + station.name + 'から IC ' + prevSelectedFare + '円の該当駅がないため、' + reasonLabel + 'の IC ' + initialFare + '円に切り替えました';
          showReachableFallbackNotice(hint, fallbackMsg, initialFare);
          if (typeof JourneyState !== 'undefined' && !optPreferredLabel) {
            JourneyState.fareSourceNote = '⚠ ' + station.name + 'から IC ' + prevSelectedFare + '円の該当駅がないため、' + reasonLabel + '（IC ' + initialFare + '円）に自動切替しました';
            JourneyState.fareSourceIsWarn = true;
          }
        } else {
          clearReachableFallbackNotice();
          if (typeof JourneyState !== 'undefined' && !optPreferredLabel) {
            JourneyState.fareSourceNote = '';
            JourneyState.fareSourceIsWarn = false;
          }
        }
        renderRouteMap(true);
        await runReachableSearch(initialFare);
        return {
          chosenFare: initialFare,
          matchedPreferred: Boolean(prevSelectedFare != null && hasPrevFare),
          fallbackReason: firstPinnedHit != null ? '狙い目運賃' : '最安運賃'
        };
      } catch (err) {
        if (seq !== AppState.reachableSeq) return;
        AppState.loadedReachableStationId = '';
        AppState.loadedReachableFares = [];
        hint.className = 'error-banner';
        hint.textContent = '運賃データの取得に失敗しました（' + station.name + '）: ' + err.message;
      }
    }

    async function syncSplitFares(forceReload, opts) {
      const rawInitialFare = opts && opts.initialTargetFare != null ? Number(opts.initialTargetFare) : null;
      const initialTargetFare = (rawInitialFare != null && Number.isFinite(rawInitialFare) && rawInitialFare > 0) ? rawInitialFare : null;
      const replaceTargetFare = Boolean(opts && opts.replaceTargetFare);
      const sFromEl = document.getElementById('s-from');
      const hint = document.getElementById('s-target-hint');
      const container = document.getElementById('s-target-chips');
      if (!sFromEl || !hint || !container) return;
      const rawInput = sFromEl.value;

      if (!rawInput.trim()) {
        if (typeof resetSplitSearchState === 'function') {
          resetSplitSearchState({ clearStation: true, clearTargetSelection: true, clearFromStation: true });
        }
        container.innerHTML = '';
        hint.className = 'chips-hint';
        hint.textContent = '※出発駅を選ぶと、利用可能なIC運賃チップが表示されます（直接入力も可）';
        if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
        return;
      }

      const sFromRef = document.getElementById('s-from');
      if (!forceReload && !isKnownStationInput(rawInput, sFromRef)) {
        return;
      }

      const seq = ++AppState.splitFaresSeq;
      const hasSB = typeof StationBinding !== 'undefined' && StationBinding;
      let station = null;
      if (hasSB) {
        const sToRef = document.getElementById('s-to');
        let ctxTo = sToRef ? StationBinding.read(sToRef) : null;
        if (!ctxTo && sToRef && String(sToRef.value || '').trim() && typeof StationBinding.getPeersByNormName === 'function') {
          const toPeers = StationBinding.getPeersByNormName(sToRef.value);
          if (toPeers.length === 1) ctxTo = toPeers[0];
        }
        const sRes = await StationBinding.resolveForInput(sFromRef, {
          rawInput,
          contextStation: ctxTo,
          resolveFallback: resolveStation
        });
        if (seq !== AppState.splitFaresSeq) return;
        if (sRes.status === 'ambiguous') {
          const isTyping = typeof document !== 'undefined' && document.activeElement === sFromRef;
          if (!forceReload && isTyping) return;
          AppState.loadedSplitStationId = '';
          container.innerHTML = '';
          hint.className = 'chips-hint';
          if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
          StationBinding.renderDisambigBox(hint, '出発駅', sRes.query, sRes.candidates, async (cand) => {
            if (typeof applySplitOriginStation === 'function') {
              await applySplitOriginStation(cand, { routeMapMode: 'switch', forceReload: true });
            } else {
              StationBinding.bind(sFromRef, cand);
              if (typeof recordStationUsage === 'function') recordStationUsage(cand.id, cand.name, true);
              if (typeof sanitizeSplitMustStopsAgainstEndpoints === 'function') sanitizeSplitMustStopsAgainstEndpoints();
              if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
              if (typeof syncAllAcControls === 'function') syncAllAcControls();
              if (typeof syncRouteMapToStation === 'function') syncRouteMapToStation(cand, '.st-stop.selected-from');
              syncSplitFares(true);
            }
          });
          return;
        }
        station = sRes.status === 'ok' ? sRes.station : null;
      } else {
        station = await resolveStation(rawInput);
        if (seq !== AppState.splitFaresSeq) return;
      }

      if (!station) {
        AppState.loadedSplitStationId = '';
        container.innerHTML = '';
        hint.className = 'error-banner';
        hint.textContent = '「' + cleanDisplayStation(rawInput) + '」は現在の収録駅マスタに含まれていません。候補リストまたは下の路線図から選択してください。';
        return;
      }

      if (!forceReload && station.id === AppState.loadedSplitStationId) {
        if (initialTargetFare != null) {
          const customEl = document.getElementById('s-target-custom');
          const hasCustom = Boolean(customEl && customEl.value.trim());
          const hasSelected = Boolean(AppState.selectedTargetFares && AppState.selectedTargetFares.size > 0);
          if (replaceTargetFare || (!hasSelected && !hasCustom)) {
            clearSplitTargetSelection({ silent: true });
            if (AppState.selectedTargetFares && typeof AppState.selectedTargetFares.add === 'function') {
              AppState.selectedTargetFares.add(initialTargetFare);
            }
            renderSplitPinnedSummary();
            if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
          }
        }
        return;
      }

      if (station.id !== AppState.loadedSplitStationId) {
        clearSplitTargetSelection({ silent: true });
      }
      if (initialTargetFare != null) {
        clearSplitTargetSelection({ silent: true });
        if (AppState.selectedTargetFares && typeof AppState.selectedTargetFares.add === 'function') {
          AppState.selectedTargetFares.add(initialTargetFare);
        }
      }
      AppState.loadedSplitStationId = station.id;
      if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
      hint.className = 'chips-hint';
      hint.textContent = station.name + '駅のIC運賃を取得中...';
      container.innerHTML = '';

      try {
        const faresList = await fetchStationFares(station.id);
        if (seq !== AppState.splitFaresSeq) return;

        if (faresList.length === 0) {
          hint.className = 'error-banner';
          hint.textContent = station.name + '駅の運賃データがまだ登録されていません。';
          return;
        }

        hint.className = 'chips-hint';
        hint.textContent = station.name + '発のIC運賃（近距離〜' + SHORT_DISTANCE_MAX_FARE + '円・複数タップで回収指定）';
        for (const f of faresList) {
          const fareVal = Number(f.ic_fare);
          if (!Number.isFinite(fareVal) || fareVal <= 0) continue;
          const chip = document.createElement('span');
          chip.className = 'chip chip-target' + (AppState.selectedTargetFares.has(fareVal) ? ' active' : '');
          chip.dataset.fare = String(fareVal);
          chip.textContent = fareVal + '円';
          chip.addEventListener('click', () => {
            if (AppState.selectedTargetFares.has(fareVal)) {
              AppState.selectedTargetFares.delete(fareVal);
              chip.classList.remove('active');
            } else {
              AppState.selectedTargetFares.add(fareVal);
              chip.classList.add('active');
            }
            renderSplitPinnedSummary();
            if (typeof markSplitConditionsDirty === 'function') markSplitConditionsDirty();
          });
          container.appendChild(chip);
        }
        renderSplitPinnedSummary();
      } catch (err) {
        if (seq !== AppState.splitFaresSeq) return;
        AppState.loadedSplitStationId = '';
        hint.className = 'error-banner';
        hint.textContent = '運賃データの取得に失敗しました（' + station.name + '）: ' + err.message;
      }
    }

`;
