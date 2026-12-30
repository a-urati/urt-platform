export const STATION_PICKER_SCRIPT = `
    const KANA_ROWS = [
      { key: 'あ', chars: ['あ', 'い', 'う', 'え', 'お'] },
      { key: 'か', chars: ['か', 'き', 'く', 'け', 'こ'] },
      { key: 'さ', chars: ['さ', 'し', 'す', 'せ', 'そ'] },
      { key: 'た', chars: ['た', 'ち', 'つ', 'て', 'と'] },
      { key: 'な', chars: ['な', 'に', 'ぬ', 'ね', 'の'] },
      { key: 'は', chars: ['は', 'ひ', 'ふ', 'へ', 'ほ'] },
      { key: 'ま', chars: ['ま', 'み', 'む', 'め', 'も'] },
      { key: 'や', chars: ['や', 'ゆ', 'よ'] },
      { key: 'ら', chars: ['ら', 'り', 'る', 'れ', 'ろ'] },
      { key: 'わ', chars: ['わ', 'を', 'ん'] }
    ];

    const KANA_CHAR_LABELS = {
      'か': 'か/が', 'き': 'き/ぎ', 'く': 'く/ぐ', 'け': 'け/げ', 'こ': 'こ/ご',
      'さ': 'さ/ざ', 'し': 'し/じ', 'す': 'す/ず', 'せ': 'せ/ぜ', 'そ': 'そ/ぞ',
      'た': 'た/だ', 'ち': 'ち/ぢ', 'つ': 'つ/づ', 'て': 'て/で', 'と': 'と/ど',
      'は': 'は/ば/ぱ', 'ひ': 'ひ/び/ぴ', 'ふ': 'ふ/ぶ/ぷ', 'へ': 'へ/べ/ぺ', 'ほ': 'ほ/ぼ/ぽ'
    };

    const KANA_BASE_MAP = {
      'ぁ': 'あ', 'ぃ': 'い', 'ぅ': 'う', 'ぇ': 'え', 'ぉ': 'お',
      'が': 'か', 'ぎ': 'き', 'ぐ': 'く', 'げ': 'け', 'ご': 'こ',
      'ざ': 'さ', 'じ': 'し', 'ず': 'す', 'ぜ': 'せ', 'ぞ': 'そ',
      'だ': 'た', 'ぢ': 'ち', 'っ': 'つ', 'づ': 'つ', 'で': 'て', 'ど': 'と',
      'ば': 'は', 'び': 'ひ', 'ぶ': 'ふ', 'べ': 'へ', 'ぼ': 'ほ',
      'ぱ': 'は', 'ぴ': 'ひ', 'ぷ': 'ふ', 'ぺ': 'へ', 'ぽ': 'ほ',
      'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ', 'ゎ': 'わ', 'ゔ': 'う'
    };

    function getBaseKanaChar(str) {
      const h = toHiragana(str || '');
      if (!h) return '';
      const ch = h.charAt(0);
      return KANA_BASE_MAP[ch] || ch;
    }

    function findKanaRowForChar(baseChar) {
      for (const row of KANA_ROWS) {
        if (row.chars.includes(baseChar)) return row;
      }
      return null;
    }

    const KANA_FLAT_CHARS = KANA_ROWS.reduce((acc, row) => {
      for (const ch of row.chars) acc.push({ rowKey: row.key, charKey: ch });
      return acc;
    }, []);

    function buildKanaCharCountMap() {
      const counts = new Map();
      for (const st of StationRegistry.allStations) {
        const base = getBaseKanaChar(st.kana || '');
        if (!base) continue;
        counts.set(base, (counts.get(base) || 0) + 1);
      }
      return counts;
    }

    function findStepKanaTarget(currentCharKey, delta, stationCountByChar) {
      const len = KANA_FLAT_CHARS.length;
      if (!len) return null;
      const curIdx = KANA_FLAT_CHARS.findIndex((item) => item.charKey === currentCharKey);
      const startIdx = curIdx >= 0 ? curIdx : 0;
      const step = delta >= 0 ? 1 : -1;
      for (let offset = 1; offset < len; offset++) {
        const idx = (startIdx + step * offset + len) % len;
        const cand = KANA_FLAT_CHARS[idx];
        if (!stationCountByChar || (stationCountByChar.get(cand.charKey) || 0) > 0) {
          return cand;
        }
      }
      const fallbackIdx = (startIdx + step + len) % len;
      return KANA_FLAT_CHARS[fallbackIdx] || null;
    }

    const KanaPickerControllers = new Map();
    const AutocompleteControllers = new Map();

    function isMobileSheetViewport() {
      return Boolean(window.matchMedia && window.matchMedia('(max-width: 640px)').matches);
    }

    function closeAllKanaPickers(exceptInputId) {
      KanaPickerControllers.forEach((ctrl, key) => {
        if (exceptInputId && key === exceptInputId) return;
        ctrl.close();
      });
    }

    function closeAllAutocompletes(exceptInputId) {
      AutocompleteControllers.forEach((ctrl, key) => {
        if (exceptInputId && key === exceptInputId) return;
        ctrl.close();
      });
    }

    function ensurePickerSheetBackdrop() {
      let bd = document.getElementById('trp-picker-sheet-backdrop');
      if (!bd) {
        bd = document.createElement('div');
        bd.id = 'trp-picker-sheet-backdrop';
        bd.className = 'trp-picker-sheet-backdrop hidden';
        bd.setAttribute('aria-hidden', 'true');
        bd.addEventListener('click', () => {
          closeAllAutocompletes();
          closeAllKanaPickers();
        });
        document.body.appendChild(bd);
      }
      return bd;
    }

    const SheetPortalOrigins = new WeakMap();

    function shouldRecordAsOriginUsage(inputId) {
      return inputId !== 's-to' && inputId !== 's-must-stop-input';
    }

    function portalSheetToBody(el) {
      if (!el || !document.body || typeof document.body.appendChild !== 'function') return;
      if (el.parentNode === document.body) return;
      if (!el.parentNode || typeof el.parentNode.insertBefore !== 'function') return;
      const anchor = typeof document.createComment === 'function'
        ? document.createComment('trp-sheet-portal-anchor')
        : document.createElement('span');
      if (anchor && anchor.nodeType === 1) {
        anchor.className = 'hidden';
        if (typeof anchor.setAttribute === 'function') anchor.setAttribute('aria-hidden', 'true');
      }
      el.parentNode.insertBefore(anchor, el);
      SheetPortalOrigins.set(el, anchor);
      document.body.appendChild(el);
    }

    function restoreSheetFromBody(el) {
      if (!el || !SheetPortalOrigins.has(el)) return;
      const anchor = SheetPortalOrigins.get(el);
      SheetPortalOrigins.delete(el);
      if (anchor && anchor.parentNode && typeof anchor.parentNode.insertBefore === 'function') {
        anchor.parentNode.insertBefore(el, anchor);
        if (typeof anchor.remove === 'function') anchor.remove();
        else if (typeof anchor.parentNode.removeChild === 'function') anchor.parentNode.removeChild(anchor);
      }
    }

    function resetSheetState(el) {
      if (!el) return;
      el.classList.remove('is-sheet-open');
      if (el.style) {
        el.style.top = '';
        el.style.maxHeight = '';
      }
      restoreSheetFromBody(el);
    }

    function setSheetOpenState(el, asSheet) {
      if (!el) return;
      if (asSheet) {
        el.classList.add('is-sheet-open');
        portalSheetToBody(el);
      } else {
        resetSheetState(el);
      }
    }

    function syncActiveSheetGeometry() {
      const openSheets = document.querySelectorAll('.ac-dropdown.is-sheet-open:not(.hidden), .kana-picker.is-sheet-open:not(.hidden)');
      if (!isMobileSheetViewport()) {
        openSheets.forEach((el) => {
          resetSheetState(el);
        });
        const bd = document.getElementById('trp-picker-sheet-backdrop');
        if (bd) bd.classList.add('hidden');
        document.body.classList.remove('trp-sheet-open');
        return;
      }
      if (openSheets.length === 0) return;
      const vv = window.visualViewport;
      const topOffset = vv ? Math.max(8, Math.round(vv.offsetTop + 8)) : 8;
      const availH = vv ? Math.round(vv.height - 16) : Math.round((window.innerHeight || 640) - 16);
      const maxH = Math.max(120, availH);
      openSheets.forEach((el) => {
        portalSheetToBody(el);
        el.style.top = topOffset + 'px';
        el.style.maxHeight = maxH + 'px';
      });
    }

    function syncSheetBackdropState() {
      const anyOpen = isMobileSheetViewport() && Boolean(
        document.querySelector('.ac-dropdown.is-sheet-open:not(.hidden), .kana-picker.is-sheet-open:not(.hidden)')
      );
      const bd = anyOpen ? ensurePickerSheetBackdrop() : document.getElementById('trp-picker-sheet-backdrop');
      if (bd) bd.classList.toggle('hidden', !anyOpen);
      document.body.classList.toggle('trp-sheet-open', anyOpen);
      if (anyOpen) syncActiveSheetGeometry();
    }

    window.addEventListener('resize', syncActiveSheetGeometry);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncActiveSheetGeometry);
      window.visualViewport.addEventListener('scroll', syncActiveSheetGeometry);
    }
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      if (document.querySelector('.ac-dropdown.is-sheet-open:not(.hidden), .kana-picker.is-sheet-open:not(.hidden)')) {
        closeAllAutocompletes();
        closeAllKanaPickers();
      }
    });

    function renderStationPickerBadgeHtml(getStationBadge, stationId) {
      if (typeof getStationBadge !== 'function' || !stationId) return '';
      const badge = getStationBadge(String(stationId));
      if (!badge || !badge.label) return '';
      const tone = (badge.tone === 'warn' || badge.tone === 'muted' || badge.tone === 'info')
        ? badge.tone
        : 'info';
      return '<span class="station-picker-badge is-' + tone + '">' + escapeHtml(badge.label) + '</span>';
    }

    function setupKanaPicker(inputId, btnId, panelId, onSelectCallback, focusSelector, pickerOpts) {
      const inputEl = document.getElementById(inputId);
      const btnEl = document.getElementById(btnId);
      const panelEl = document.getElementById(panelId);
      if (!inputEl || !btnEl || !panelEl) return;
      const getStationBadge = pickerOpts && typeof pickerOpts.getStationBadge === 'function'
        ? pickerOpts.getStationBadge
        : null;

      const state = {
        open: false,
        rowKey: 'あ',
        charKey: 'あ',
        priorityExpanded: false,
        slideDir: 0
      };

      function syncSelectionFromInput() {
        const raw = (inputEl.value || '').trim();
        if (!raw) return;
        let base = getBaseKanaChar(raw);
        let foundRow = findKanaRowForChar(base);
        if (!foundRow && StationRegistry.loaded) {
          let matched = (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function')
            ? StationBinding.resolveInputSync(inputEl)
            : findStationByInputValue(raw);
          if (!matched) {
            const norm = normalizeStationKey(raw);
            if (norm) {
              matched = StationRegistry.allStations.find((st) =>
                st.kana && normalizeStationKey(st.name).startsWith(norm)
              ) || null;
            }
          }
          if (matched && matched.kana) {
            base = getBaseKanaChar(matched.kana);
            foundRow = findKanaRowForChar(base);
          }
        }
        if (foundRow) {
          if (state.rowKey !== foundRow.key || state.charKey !== base) {
            state.priorityExpanded = false;
          }
          state.rowKey = foundRow.key;
          state.charKey = base;
        }
      }

      function renderPicker() {
        if (!state.open) {
          panelEl.classList.add('hidden');
          resetSheetState(panelEl);
          btnEl.classList.remove('active');
          btnEl.setAttribute('aria-expanded', 'false');
          syncSheetBackdropState();
          return;
        }
        panelEl.classList.remove('hidden');
        setSheetOpenState(panelEl, isMobileSheetViewport());
        btnEl.classList.add('active');
        btnEl.setAttribute('aria-expanded', 'true');
        syncSheetBackdropState();

        if (!StationRegistry.loaded) {
          panelEl.innerHTML = '<div class="meta">駅データを読み込み中...</div>';
          return;
        }

        const currentRow = KANA_ROWS.find((r) => r.key === state.rowKey) || KANA_ROWS[0];
        if (!currentRow.chars.includes(state.charKey)) {
          state.charKey = currentRow.chars[0];
        }

        const byChar = new Map();
        for (const ch of currentRow.chars) byChar.set(ch, []);
        for (const st of StationRegistry.allStations) {
          const base = getBaseKanaChar(st.kana || '');
          if (byChar.has(base)) {
            byChar.get(base).push(st);
          }
        }
        byChar.forEach((arr) => {
          arr.sort((a, b) => (a.kana || a.name).localeCompare(b.kana || b.name, 'ja'));
        });

        const selectedList = byChar.get(state.charKey) || [];
        const charLabel = KANA_CHAR_LABELS[state.charKey] || state.charKey;

        const rowBtnsHtml = KANA_ROWS.map((r) =>
          '<button type="button" class="kana-row-btn' + (r.key === currentRow.key ? ' active' : '') + '" data-kana-row="' + r.key + '">' + r.key + '</button>'
        ).join('');

        const charBtnsHtml = currentRow.chars.map((ch) => {
          const cnt = (byChar.get(ch) || []).length;
          const lbl = KANA_CHAR_LABELS[ch] || ch;
          return '<button type="button" class="kana-char-btn' + (ch === state.charKey ? ' active' : '') + '" data-kana-char="' + ch + '">' + lbl + '<small>(' + cnt + ')</small></button>';
        }).join('');

        const totalKanaCount = StationRegistry.allStations.filter((x) => x.kana).length;
        const groupByLine = Boolean(AppState.acGroupByLine);
        const renderKanaStationBtn = (st, extraBadgeHtml) => {
          const color = getPrimaryLineColor({ station_id: st.id });
          const lineHint = formatLinesLabel({ station_id: st.id }, 2);
          const titleAttr = lineHint ? st.name + '（' + st.kana + ' / ' + lineHint + '）' : st.name + '（' + st.kana + '）';
          const pickerBadgeHtml = renderStationPickerBadgeHtml(getStationBadge, st.id);
          return '<button type="button" class="kana-st-btn" data-kana-station-id="' + escapeHtml(st.id) + '" title="' + escapeHtml(titleAttr) + '">' +
            '<span class="line-dot" style="background:' + color + '"></span>' +
            escapeHtml(st.name) +
            (st.kana ? ' <small>' + escapeHtml(st.kana) + '</small>' : '') +
            pickerBadgeHtml +
            (extraBadgeHtml || '') +
          '</button>';
        };

        // 路線図で表示中 / お気に入り路線の所属駅を上部へショートカット再掲（本体リストは五十音順のまま維持）
        let priorityHtml = '';
        if (selectedList.length > 0) {
          const prio = getPriorityRouteContext();
          const seenPrio = new Set();
          const priorityItems = [];
          if (prio.activeLine) {
            for (const st of selectedList) {
              const lns = getStationLines({ station_id: st.id });
              if (lns.includes(prio.activeLine) && !seenPrio.has(st.id)) {
                seenPrio.add(st.id);
                priorityItems.push({ st, tag: shortLineName(prio.activeLine), lineColor: getLineColor(prio.activeLine), isActiveLine: true, isFavLine: Boolean(prio.isActiveFav) });
              }
            }
          }
          for (const favLn of prio.favLines) {
            for (const st of selectedList) {
              const lns = getStationLines({ station_id: st.id });
              if (lns.includes(favLn) && !seenPrio.has(st.id)) {
                seenPrio.add(st.id);
                priorityItems.push({ st, tag: shortLineName(favLn), lineColor: getLineColor(favLn), isActiveLine: false, isFavLine: true });
              }
            }
          }
          if (priorityItems.length > 0) {
            const KANA_PRIORITY_LIMIT = 10;
            const hasMore = priorityItems.length > KANA_PRIORITY_LIMIT;
            const shown = (hasMore && !state.priorityExpanded)
              ? priorityItems.slice(0, KANA_PRIORITY_LIMIT)
              : priorityItems;
            const moreBtnHtml = hasMore
              ? '<button type="button" class="kana-priority-more" data-kana-toggle-priority="1">' +
                  (state.priorityExpanded ? '畳む ▴' : 'ほか ' + (priorityItems.length - KANA_PRIORITY_LIMIT) + ' 駅を表示 ▾') +
                '</button>'
              : '';
            const hasActiveAndFav = priorityItems.some((item) => item.isActiveLine && item.isFavLine);
            const hasActiveOnly = priorityItems.some((item) => item.isActiveLine && !item.isFavLine);
            const hasFavOnly = priorityItems.some((item) => !item.isActiveLine && item.isFavLine);
            const firstFavItem = priorityItems.find((item) => item.isFavLine);
            const prioActiveColor = prio.activeLine ? getLineColor(prio.activeLine) : '#0b6e4f';
            const prioFavColor = firstFavItem ? firstFavItem.lineColor : '#b45309';
            let prioTitleInner = '';
            if (hasActiveAndFav && hasFavOnly) {
              prioTitleInner =
                '<span class="kana-priority-legend">' + renderTrainFaceIconHtml(prioActiveColor, '', 'fav') + '表示中＆お気に入り</span>' +
                '<span class="kana-priority-note">（濃緑枠が現在表示・' + priorityItems.length + '駅）</span>';
            } else if (hasActiveAndFav) {
              prioTitleInner =
                renderTrainFaceIconHtml(prioActiveColor, '', 'fav') +
                '<span>表示中＆お気に入り（' + priorityItems.length + '駅）</span>';
            } else if (hasActiveOnly && hasFavOnly) {
              prioTitleInner =
                '<span class="kana-priority-legend">' + renderTrainFaceIconHtml(prioActiveColor) + '表示中</span>' +
                '<span class="kana-priority-sep">・</span>' +
                '<span class="kana-priority-legend">' + renderTrainFaceIconHtml(prioFavColor, '', 'fav') + 'お気に入り</span>' +
                '<span>（' + priorityItems.length + '駅）</span>';
            } else if (hasActiveOnly) {
              prioTitleInner = renderTrainFaceIconHtml(prioActiveColor) + '<span>表示中路線（' + priorityItems.length + '駅）</span>';
            } else {
              prioTitleInner = renderTrainFaceIconHtml(prioFavColor, '', 'fav') + '<span>お気に入り路線（' + priorityItems.length + '駅）</span>';
            }
            priorityHtml =
              '<div class="kana-priority-box">' +
                '<div class="kana-priority-head">' +
                  '<span class="kana-priority-title">' + prioTitleInner + '</span>' +
                  moreBtnHtml +
                '</div>' +
                '<div class="kana-priority-list">' +
                  shown.map((item) => {
                    const tagCls = 'kana-priority-tag' +
                      (item.isActiveLine ? ' is-active-line' : '') +
                      (item.isFavLine ? ' is-fav-line' : '');
                    const iconHtml = item.isFavLine
                      ? renderTrainFaceIconHtml(item.lineColor, '', 'fav')
                      : renderTrainFaceIconHtml(item.lineColor);
                    const tagTitle = (item.isActiveLine && item.isFavLine)
                      ? ' title="路線図で表示中＆お気に入り登録済み"'
                      : '';
                    return renderKanaStationBtn(item.st, '<span class="' + tagCls + '"' + tagTitle + '>' + iconHtml + escapeHtml(item.tag) + '</span>');
                  }).join('') +
                '</div>' +
              '</div>';
          }
        }

        let stationsHtml = '';
        if (selectedList.length === 0) {
          stationsHtml = totalKanaCount === 0
            ? '<span class="meta">駅APIに読み仮名（station_kana）が未反映のため50音分類できません</span>'
            : '<span class="meta">該当する収録駅はありません</span>';
        } else if (groupByLine) {
          const prio = getPriorityRouteContext();
          const grouped = groupStationsByPreferredLine(selectedList, { prioritizeActiveAndFav: true });
          stationsHtml = '<div class="kana-line-groups">' + grouped.map(([lineName, sts]) => {
            const dotColor = getLineColor(lineName);
            const isActiveRm = Boolean(prio.activeLine && lineName === prio.activeLine);
            const isFavLn = prio.allFavSet ? prio.allFavSet.has(lineName) : (!isActiveRm && prio.favSet.has(lineName));
            const isCap = classifyRouteArea(lineName) === 'CAPITAL';
            const badgeHtml = (isActiveRm && isFavLn)
              ? ' <span class="ac-section-badge is-rm is-fav" title="路線図で表示中かつお気に入り登録済み">' + renderTrainFaceIconHtml(dotColor, '', 'fav') + '<span>表示中＆お気に入り</span></span>'
              : (isActiveRm
                  ? ' <span class="ac-section-badge is-rm">' + renderTrainFaceIconHtml(dotColor) + '<span>表示中</span></span>'
                  : (isFavLn
                      ? ' <span class="ac-section-badge is-fav">' + renderTrainFaceIconHtml(dotColor, '', 'fav') + '<span>お気に入り</span></span>'
                      : (isCap ? ' <span class="ac-section-badge">首都圏</span>' : '')));
            return '<div class="kana-line-group">' +
              '<div class="kana-line-group-head">' +
                '<span class="ac-section-head-left"><span class="line-dot" style="background:' + dotColor + '"></span>' + escapeHtml(lineName) + badgeHtml + '</span>' +
                '<span class="meta">' + sts.length + '駅</span>' +
              '</div>' +
              '<div class="kana-line-group-list">' + sts.map((st) => renderKanaStationBtn(st, '')).join('') + '</div>' +
            '</div>';
          }).join('') + '</div>';
        } else {
          stationsHtml = selectedList.map((st) => renderKanaStationBtn(st, '')).join('');
        }

        const allCharCounts = buildKanaCharCountMap();
        const prevTarget = findStepKanaTarget(state.charKey, -1, allCharCounts);
        const nextTarget = findStepKanaTarget(state.charKey, 1, allCharCounts);
        const prevChar = prevTarget ? prevTarget.charKey : '';
        const nextChar = nextTarget ? nextTarget.charKey : '';
        const prevAria = prevChar ? '前のかな（' + (KANA_CHAR_LABELS[prevChar] || prevChar) + '）へ' : '前のかなへ';
        const nextAria = nextChar ? '次のかな（' + (KANA_CHAR_LABELS[nextChar] || nextChar) + '）へ' : '次のかなへ';
        const swipeNavHtml =
          '<div class="kana-swipe-nav" role="group" aria-label="前後のかなに切り替え"><div class="kana-swipe-nav-grid">' +
            '<button type="button" class="kana-step-btn kana-step-prev" data-kana-step="-1" aria-label="' + escapeHtml(prevAria) + '">‹ ' + escapeHtml(prevChar || '前') + '</button>' +
            '<span class="kana-swipe-status">' +
              '<strong>' + escapeHtml(charLabel) + '</strong>' +
              '<small>（' + selectedList.length + '駅）</small>' +
              '<span class="kana-swipe-hint">⇄ 左右スワイプ</span>' +
            '</span>' +
            '<button type="button" class="kana-step-btn kana-step-next" data-kana-step="1" aria-label="' + escapeHtml(nextAria) + '">' + escapeHtml(nextChar || '次') + ' ›</button>' +
          '</div></div>';
        const slideCls = state.slideDir > 0 ? ' is-slide-next' : (state.slideDir < 0 ? ' is-slide-prev' : '');
        state.slideDir = 0;

        panelEl.innerHTML =
          '<div class="kana-picker-head">' +
            '<span class="kana-picker-title">50音から駅を選択（' + escapeHtml(charLabel) + '：' + selectedList.length + '駅）</span>' +
            '<span class="kana-picker-head-actions">' +
              '<button type="button" class="ac-group-toggle' + (groupByLine ? ' active' : '') + '" data-kana-toggle-group="1">' +
                (groupByLine ? '路線別: ON' : '路線別: OFF') +
              '</button>' +
              '<button type="button" class="kana-picker-close" data-kana-close="1">閉じる</button>' +
            '</span>' +
          '</div>' +
          '<div class="kana-rows">' + rowBtnsHtml + '</div>' +
          '<div class="kana-chars">' + charBtnsHtml + '</div>' +
          swipeNavHtml +
          '<div class="kana-stations kana-swipe-body' + slideCls + '">' + priorityHtml + stationsHtml + '</div>';
      }

      async function open(useInputKana) {
        if (inputEl.disabled || btnEl.disabled) return;
        closeAllKanaPickers(inputId);
        closeAllAutocompletes();
        if (isMobileSheetViewport() && document.activeElement && document.activeElement.blur) {
          document.activeElement.blur();
        }
        if (useInputKana) syncSelectionFromInput();
        state.open = true;
        renderPicker();
        if (!StationRegistry.loaded) {
          await ensureStationsLoaded();
          if (useInputKana) syncSelectionFromInput();
          if (state.open) renderPicker();
        }
      }

      function close() {
        if (!state.open) return;
        state.open = false;
        renderPicker();
      }

      btnEl.addEventListener('click', () => {
        if (inputEl.disabled || btnEl.disabled) return;
        if (state.open) close();
        else open(true);
      });

      let lastSwipeAt = 0;

      function stepKana(delta) {
        if (!state.open || !StationRegistry.loaded) return;
        const counts = buildKanaCharCountMap();
        const target = findStepKanaTarget(state.charKey, delta, counts);
        if (!target) return;
        state.rowKey = target.rowKey;
        state.charKey = target.charKey;
        state.priorityExpanded = false;
        state.slideDir = delta >= 0 ? 1 : -1;
        renderPicker();
        if (panelEl.classList.contains('is-sheet-open')) {
          panelEl.scrollTop = 0;
        } else {
          const stBox = panelEl.querySelector('.kana-stations');
          if (stBox) stBox.scrollTop = 0;
        }
      }

      panelEl.addEventListener('click', (ev) => {
        if (Date.now() - lastSwipeAt < 320) {
          ev.preventDefault();
          ev.stopPropagation();
          return;
        }
        const target = ev.target && ev.target.closest ? ev.target : null;
        if (!target) return;
        const stepBtn = target.closest('[data-kana-step]');
        if (stepBtn) {
          const delta = Number(stepBtn.getAttribute('data-kana-step')) || 0;
          if (delta !== 0) stepKana(delta);
          return;
        }
        if (target.closest('[data-kana-close]')) {
          close();
          return;
        }
        if (target.closest('[data-kana-toggle-group]')) {
          AppState.acGroupByLine = !AppState.acGroupByLine;
          savePickerGroupByLine(AppState.acGroupByLine);
          renderPicker();
          return;
        }
        if (target.closest('[data-kana-toggle-priority]')) {
          state.priorityExpanded = !state.priorityExpanded;
          renderPicker();
          return;
        }
        const rowBtn = target.closest('[data-kana-row]');
        if (rowBtn) {
          const rk = rowBtn.getAttribute('data-kana-row');
          const found = KANA_ROWS.find((r) => r.key === rk);
          if (found) {
            state.rowKey = found.key;
            state.charKey = found.chars[0];
            state.priorityExpanded = false;
            renderPicker();
          }
          return;
        }
        const charBtn = target.closest('[data-kana-char]');
        if (charBtn) {
          state.charKey = charBtn.getAttribute('data-kana-char') || state.charKey;
          state.priorityExpanded = false;
          renderPicker();
          return;
        }
        const stBtn = target.closest('[data-kana-station-id]');
        if (stBtn) {
          const sid = stBtn.getAttribute('data-kana-station-id');
          const st = sid ? StationRegistry.byId.get(sid) : null;
          if (st) {
            if (typeof StationBinding !== 'undefined') {
              if (st.id) StationBinding.bind(inputEl, st);
              else StationBinding.setUnbound(inputEl, st.name);
            } else {
              inputEl.value = st.name;
            }
            if (typeof recordStationUsage === 'function') recordStationUsage(st.id, st.name, shouldRecordAsOriginUsage(inputId));
            if (typeof syncAllAcControls === 'function') syncAllAcControls();
            if (typeof renderFrequentOriginsChips === 'function') renderFrequentOriginsChips();
            close();
            syncRouteMapToStation(st, focusSelector);
            if (onSelectCallback) onSelectCallback(true);
          }
        }
      });

      const swipeState = {
        active: false,
        cancelled: false,
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
        startTime: 0
      };

      panelEl.addEventListener('touchstart', (ev) => {
        swipeState.active = false;
        swipeState.cancelled = false;
        if (!state.open || !StationRegistry.loaded) return;
        if (!ev.touches || ev.touches.length !== 1) return;
        const t = ev.touches[0];
        const vw = window.innerWidth || document.documentElement.clientWidth || 375;
        if (t.clientX < 28 || t.clientX > vw - 28) return;
        swipeState.active = true;
        swipeState.startX = t.clientX;
        swipeState.startY = t.clientY;
        swipeState.lastX = t.clientX;
        swipeState.lastY = t.clientY;
        swipeState.startTime = Date.now();
      }, { passive: true });

      panelEl.addEventListener('touchmove', (ev) => {
        if (!swipeState.active || swipeState.cancelled) return;
        if (!ev.touches || ev.touches.length !== 1) {
          swipeState.cancelled = true;
          return;
        }
        const t = ev.touches[0];
        swipeState.lastX = t.clientX;
        swipeState.lastY = t.clientY;
        const dx = Math.abs(t.clientX - swipeState.startX);
        const dy = Math.abs(t.clientY - swipeState.startY);
        if (dy > 24 && dy > dx) {
          swipeState.cancelled = true;
        }
      }, { passive: true });

      panelEl.addEventListener('touchend', (ev) => {
        if (!swipeState.active || swipeState.cancelled) {
          swipeState.active = false;
          return;
        }
        swipeState.active = false;
        const t = ev.changedTouches && ev.changedTouches[0];
        const endX = t ? t.clientX : swipeState.lastX;
        const endY = t ? t.clientY : swipeState.lastY;
        const dx = endX - swipeState.startX;
        const dy = endY - swipeState.startY;
        const dt = Date.now() - swipeState.startTime;
        if (Math.abs(dx) >= 56 && Math.abs(dx) >= Math.abs(dy) * 1.8 && dt <= 700) {
          lastSwipeAt = Date.now();
          stepKana(dx < 0 ? 1 : -1);
        }
      }, { passive: true });

      panelEl.addEventListener('touchcancel', () => {
        swipeState.active = false;
        swipeState.cancelled = false;
      }, { passive: true });

      KanaPickerControllers.set(inputId, { open, close, isOpen: () => state.open });
    }

    function setupAutocomplete(inputId, dropdownId, onSelectCallback, focusSelector, pickerOpts) {
      const inputEl = document.getElementById(inputId);
      const dropEl = document.getElementById(dropdownId);
      if (!inputEl || !dropEl) return;
      const getStationBadge = pickerOpts && typeof pickerOpts.getStationBadge === 'function'
        ? pickerOpts.getStationBadge
        : null;

      let shellEl = inputEl.parentElement && inputEl.parentElement.classList.contains('ac-combo-shell')
        ? inputEl.parentElement
        : null;
      let inputClearBtn = null;
      let comboBtn = null;

      function syncComboControls() {
        const isDisabled = Boolean(inputEl.disabled);
        const hasVal = Boolean((inputEl.value || '').trim());
        const showClear = hasVal && !isDisabled;
        if (shellEl) shellEl.classList.toggle('has-clear', showClear);
        if (inputClearBtn) {
          inputClearBtn.classList.toggle('hidden', !showClear);
          inputClearBtn.disabled = isDisabled;
        }
        if (comboBtn) {
          comboBtn.disabled = isDisabled;
          comboBtn.title = isDisabled ? '先に出発駅を選択してください' : '候補・検索履歴を開く';
        }
        if (isDisabled) {
          closeDropdown();
          const kp = KanaPickerControllers.get(inputId);
          if (kp && kp.close) kp.close();
        }
      }

      // Wrap input with clear button & combobox toggle button
      if (!shellEl) {
        shellEl = document.createElement('span');
        shellEl.className = 'ac-combo-shell';
        inputEl.parentNode.insertBefore(shellEl, inputEl);
        shellEl.appendChild(inputEl);

        inputClearBtn = document.createElement('button');
        inputClearBtn.type = 'button';
        inputClearBtn.className = 'ac-input-clear-btn hidden';
        inputClearBtn.setAttribute('aria-label', '入力をクリア');
        inputClearBtn.title = '入力をクリア';
        inputClearBtn.textContent = '×';
        inputClearBtn.addEventListener('mousedown', (e) => {
          e.preventDefault();
        });
        inputClearBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (inputEl.disabled) return;
          if (typeof StationBinding !== 'undefined' && typeof StationBinding.setUnbound === 'function') {
            StationBinding.setUnbound(inputEl, '');
          } else {
            inputEl.value = '';
          }
          if (sheetSearchInput) sheetSearchInput.value = '';
          if (sheetClearBtn) sheetClearBtn.classList.add('hidden');
          closeDropdown();
          closeAllKanaPickers();
          syncComboControls();
          renderRouteMap(false);
          if (typeof renderFrequentOriginsChips === 'function') renderFrequentOriginsChips();
          if (onSelectCallback) onSelectCallback(true);
          if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
        });
        shellEl.appendChild(inputClearBtn);

        comboBtn = document.createElement('button');
        comboBtn.type = 'button';
        comboBtn.className = 'ac-combo-btn';
        comboBtn.setAttribute('aria-label', '候補・検索履歴を開く');
        comboBtn.title = '候補・検索履歴を開く';
        comboBtn.textContent = '▾';
        comboBtn.addEventListener('mousedown', (e) => {
          e.preventDefault();
        });
        comboBtn.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (inputEl.disabled || comboBtn.disabled) return;
          const isHidden = dropEl.classList.contains('hidden');
          if (!isHidden) {
            closeDropdown();
            return;
          }
          closeAllKanaPickers();
          closeAllAutocompletes(inputId);
          if (isMobileSheetViewport()) {
            if (document.activeElement && document.activeElement.blur) {
              document.activeElement.blur();
            }
            renderDropdown(true, { focusSearch: false });
            if (!StationRegistry.loaded) {
              await ensureStationsLoaded();
              if (!dropEl.classList.contains('hidden')) renderDropdown(true, { focusSearch: false });
            }
            return;
          }
          inputEl.focus();
          if (!StationRegistry.loaded) await ensureStationsLoaded();
          renderDropdown(true);
        });
        shellEl.appendChild(comboBtn);
      } else {
        inputClearBtn = shellEl.querySelector('.ac-input-clear-btn');
        comboBtn = shellEl.querySelector('.ac-combo-btn');
      }

      let lastBrowseMode = false;
      let blurTimer = null;
      let activeListTarget = dropEl;
      let sheetSearchInput = null;
      let sheetClearBtn = null;
      let sheetGrpBtn = null;

      function getScrollContainer() {
        return dropEl;
      }

      let clearConfirmArmed = false;
      let clearConfirmTimer = null;
      let clearConfirmBtnRef = null;
      let clearConfirmIdleLabel = '';
      let clearConfirmIdleAria = '';

      function resetClearConfirm() {
        if (clearConfirmTimer) {
          clearTimeout(clearConfirmTimer);
          clearConfirmTimer = null;
        }
        clearConfirmArmed = false;
        if (clearConfirmBtnRef) {
          clearConfirmBtnRef.classList.remove('is-armed');
          if (clearConfirmIdleLabel) clearConfirmBtnRef.textContent = clearConfirmIdleLabel;
          if (clearConfirmIdleAria) clearConfirmBtnRef.setAttribute('aria-label', clearConfirmIdleAria);
        }
        clearConfirmBtnRef = null;
        clearConfirmIdleLabel = '';
        clearConfirmIdleAria = '';
      }

      function closeDropdown() {
        resetClearConfirm();
        if (sheetSearchInput && document.activeElement === sheetSearchInput) {
          sheetSearchInput.blur();
        }
        dropEl.classList.add('hidden');
        resetSheetState(dropEl);
        syncSheetBackdropState();
      }

      AutocompleteControllers.set(inputId, {
        close: closeDropdown,
        isOpen: () => !dropEl.classList.contains('hidden'),
        syncControls: syncComboControls
      });
      syncComboControls();

      dropEl.addEventListener('mousedown', (e) => {
        if (dropEl.classList.contains('is-sheet-open')) return;
        if (e.target && e.target.closest && e.target.closest('input')) return;
        e.preventDefault();
        if (blurTimer) {
          clearTimeout(blurTimer);
          blurTimer = null;
        }
      });

      function selectStationFromDropdown(st) {
        if (typeof StationBinding !== 'undefined') {
          if (st && st.id) StationBinding.bind(inputEl, st);
          else StationBinding.setUnbound(inputEl, (st && st.name) || '');
        } else {
          inputEl.value = (st && st.name) || '';
        }
        if (sheetSearchInput) sheetSearchInput.value = (st && st.name) || '';
        if (typeof recordStationUsage === 'function') recordStationUsage(st.id, st.name, shouldRecordAsOriginUsage(inputId));
        syncComboControls();
        closeDropdown();
        closeAllKanaPickers();
        syncRouteMapToStation(st, focusSelector);
        renderFrequentOriginsChips();
        if (onSelectCallback) onSelectCallback(true);
      }

      function rerenderDropdownKeepScroll() {
        const scroller = getScrollContainer();
        const prevTop = scroller ? scroller.scrollTop : 0;
        renderDropdown(lastBrowseMode);
        const nextScroller = getScrollContainer();
        if (nextScroller) nextScroller.scrollTop = prevTop;
      }

      function getAcSectionStates() {
        if (!AppState.acSectionStates) AppState.acSectionStates = loadAcSectionStates();
        return AppState.acSectionStates;
      }

      function toggleAcSection(sectionKey) {
        const states = getAcSectionStates();
        states[sectionKey] = !states[sectionKey];
        saveAcSectionStates(states);
        rerenderDropdownKeepScroll();
      }

      function appendSectionHeader(titleText, badgeText, dotColor, toggleOpts) {
        const isToggle = Boolean(toggleOpts && toggleOpts.sectionKey);
        const hd = document.createElement(isToggle ? 'button' : 'div');
        if (isToggle) {
          hd.type = 'button';
          hd.className = 'ac-section-head ac-section-toggle' + (toggleOpts.expanded ? ' is-open' : '');
          hd.setAttribute('aria-expanded', toggleOpts.expanded ? 'true' : 'false');
        } else {
          hd.className = 'ac-section-head';
        }
        const chevHtml = isToggle
          ? '<span class="ac-section-chev" aria-hidden="true">' + (toggleOpts.expanded ? '▾' : '▸') + '</span>'
          : '';
        const dotHtml = dotColor ? '<span class="line-dot" style="background:' + dotColor + '"></span>' : '';
        const badgeHtml = badgeText ? '<span class="ac-section-badge">' + escapeHtml(badgeText) + '</span>' : '';
        const hintHtml = isToggle && !toggleOpts.expanded && toggleOpts.closedHint
          ? '<span class="ac-section-closed-hint">' + escapeHtml(toggleOpts.closedHint) + '</span>'
          : '';
        hd.innerHTML =
          '<span class="ac-section-head-left">' + chevHtml + dotHtml + escapeHtml(titleText) + '</span>' +
          '<span class="ac-section-head-right">' + hintHtml + badgeHtml + '</span>';
        if (isToggle) {
          hd.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleAcSection(toggleOpts.sectionKey);
          });
        }
        activeListTarget.appendChild(hd);
      }

      function makeInlinePinButton(st, extraClass) {
        const pinned = isPinnedOrigin(st.id, st.name);
        const atLimit = !pinned && PinnedOriginsFav.isAtLimit();
        const pinLimit = PinnedOriginsFav.getMaxItems();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = (extraClass || 'ac-pin-btn') + (pinned ? ' is-pinned' : '') + (atLimit ? ' is-limit' : '');
        btn.setAttribute('aria-pressed', pinned ? 'true' : 'false');
        btn.setAttribute('aria-label', pinned ? st.name + 'の固定を解除' : st.name + 'を固定駅に追加');
        btn.title = pinned
          ? st.name + 'の固定を解除'
          : (atLimit ? '固定駅の上限（' + pinLimit + '件）に達しています' : st.name + 'を固定駅に追加');
        btn.textContent = '📌';
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault();
          e.stopPropagation();
        });
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          togglePinnedOrigin(st.id, st.name);
          rerenderDropdownKeepScroll();
        });
        return btn;
      }

      function appendStationRow(st, opts) {
        const row = document.createElement('div');
        const isExact = Boolean(opts && opts.isExact);
        row.className = 'ac-item' + (isExact ? ' ac-exact' : '');
        if (isExact) row.title = '完全一致: ' + st.name;
        const color = getPrimaryLineColor({ station_id: st.id });
        const lineLabel = formatLinesLabel({ station_id: st.id }, 2);
        const extraTag = opts && opts.tagText ? '<span class="ac-meta-tag">' + escapeHtml(opts.tagText) + '</span>' : '';
        const pickerBadgeHtml = renderStationPickerBadgeHtml(getStationBadge, st.id);
        const kanaHtml = st.kana ? '<span class="ac-kana">' + escapeHtml(st.kana) + '</span>' : '';
        const main = document.createElement('div');
        main.className = 'ac-item-main';
        main.innerHTML =
          '<span class="ac-station"><span class="line-dot" style="background:' + color + '"></span>' + escapeHtml(st.name) + kanaHtml + extraTag + pickerBadgeHtml + '</span>' +
          '<span class="ac-lines">' + escapeHtml(lineLabel) + '</span>';
        row.appendChild(main);
        row.appendChild(makeInlinePinButton(st, 'ac-pin-btn'));
        row.addEventListener('click', (e) => {
          if (e.target && e.target.closest && e.target.closest('.ac-pin-btn')) return;
          e.preventDefault();
          selectStationFromDropdown(st);
        });
        activeListTarget.appendChild(row);
      }

      function getQuickChipStyle() {
        if (AppState.quickChipStyle !== 'dots' && AppState.quickChipStyle !== 'count') {
          AppState.quickChipStyle = loadQuickChipStyle();
        }
        return AppState.quickChipStyle;
      }

      function setQuickChipStyle(nextStyle) {
        const normalized = nextStyle === 'count' ? 'count' : 'dots';
        if (AppState.quickChipStyle === normalized) return;
        AppState.quickChipStyle = normalized;
        saveQuickChipStyle(normalized);
        rerenderDropdownKeepScroll();
      }

      function appendQuickStationChips(quickStations) {
        const styleMode = getQuickChipStyle();
        const panel = document.createElement('div');
        panel.className = 'ac-quick-panel';

        const toolbar = document.createElement('div');
        toolbar.className = 'ac-quick-toolbar';
        toolbar.innerHTML =
          '<span class="ac-quick-toolbar-label">路線表示:</span>' +
          '<span class="ac-quick-seg" role="group" aria-label="主要駅の路線表示スタイル">' +
            '<button type="button" class="ac-quick-seg-btn' + (styleMode === 'dots' ? ' active' : '') + '" data-quick-style="dots" aria-pressed="' + (styleMode === 'dots' ? 'true' : 'false') + '" title="複数路線のカラーをドットで表示">●●● 色ドット</button>' +
            '<button type="button" class="ac-quick-seg-btn' + (styleMode === 'count' ? ' active' : '') + '" data-quick-style="count" aria-pressed="' + (styleMode === 'count' ? 'true' : 'false') + '" title="代表路線ドット＋他路線数バッジで表示">●+N 路線数</button>' +
          '</span>';
        toolbar.addEventListener('mousedown', (e) => {
          e.preventDefault();
          e.stopPropagation();
        });
        toolbar.addEventListener('click', (e) => {
          const btn = e.target && e.target.closest ? e.target.closest('[data-quick-style]') : null;
          if (!btn) return;
          e.preventDefault();
          e.stopPropagation();
          setQuickChipStyle(btn.getAttribute('data-quick-style'));
        });
        panel.appendChild(toolbar);

        const wrap = document.createElement('div');
        wrap.className = 'ac-quick-chips';
        for (const st of quickStations) {
          const pinned = isPinnedOrigin(st.id, st.name);
          const orderedLines = getOrderedStationLines({ station_id: st.id });
          const uniqueShortLines = [];
          const uniqueColors = [];
          for (const ln of orderedLines) {
            const sn = shortLineName(ln);
            if (sn && !uniqueShortLines.includes(sn)) uniqueShortLines.push(sn);
            const col = getLineColor(ln);
            if (col && !uniqueColors.includes(col)) uniqueColors.push(col);
          }
          const primaryColor = uniqueColors[0] || getPrimaryLineColor({ station_id: st.id });
          const lineCount = uniqueShortLines.length;
          const fullLinesText = lineCount > 0 ? uniqueShortLines.join('・') : '';

          let indicatorHtml = '';
          let countBadgeHtml = '';
          if (styleMode === 'dots') {
            const shownColors = (uniqueColors.length > 0 ? uniqueColors : [primaryColor]).slice(0, 3);
            indicatorHtml = '<span class="ac-quick-dots" aria-hidden="true">' +
              shownColors.map((c) => '<span class="ac-quick-dot" style="background:' + c + '"></span>').join('') +
            '</span>';
          } else {
            indicatorHtml = '<span class="line-dot" style="background:' + primaryColor + '"></span>';
            if (lineCount > 1) {
              countBadgeHtml = '<span class="ac-quick-count">+' + (lineCount - 1) + '</span>';
            }
          }

          const chip = document.createElement('span');
          chip.className = 'ac-quick-chip' + (pinned ? ' is-pinned' : '');

          const selBtn = document.createElement('button');
          selBtn.type = 'button';
          selBtn.className = 'ac-quick-chip-select';
          const pickerBadgeHtml = renderStationPickerBadgeHtml(getStationBadge, st.id);
          selBtn.innerHTML = indicatorHtml + '<span>' + escapeHtml(st.name) + '</span>' + countBadgeHtml + pickerBadgeHtml;
          selBtn.title = fullLinesText ? (st.name + '（' + fullLinesText + '）— クリックで選択') : (st.name + 'を選択');
          selBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectStationFromDropdown(st);
          });

          chip.appendChild(selBtn);
          chip.appendChild(makeInlinePinButton(st, 'ac-quick-chip-pin'));
          wrap.appendChild(chip);
        }
        panel.appendChild(wrap);
        activeListTarget.appendChild(panel);
      }

      function ensureMobileSheetShell() {
        let bodyEl = dropEl.querySelector('.ac-sheet-body');
        if (bodyEl && sheetSearchInput) {
          if (sheetGrpBtn) {
            sheetGrpBtn.className = 'ac-group-toggle' + (AppState.acGroupByLine ? ' active' : '');
            sheetGrpBtn.textContent = AppState.acGroupByLine ? '路線別: ON' : '路線別: OFF';
          }
          return bodyEl;
        }
        dropEl.innerHTML = '';

        const headerEl = document.createElement('div');
        headerEl.className = 'ac-sheet-header';
        const titleEl = document.createElement('span');
        titleEl.className = 'ac-sheet-title';
        titleEl.textContent = inputId === 's-to' ? '到着駅を選択' : (inputId === 's-must-stop-input' ? '必ず途中下車する駅を追加' : (inputId === 'j-goal' ? '目的駅を選択' : '出発駅を選択'));

        const actionsEl = document.createElement('span');
        actionsEl.className = 'ac-sheet-head-actions';

        sheetGrpBtn = document.createElement('button');
        sheetGrpBtn.type = 'button';
        sheetGrpBtn.className = 'ac-group-toggle' + (AppState.acGroupByLine ? ' active' : '');
        sheetGrpBtn.textContent = AppState.acGroupByLine ? '路線別: ON' : '路線別: OFF';
        sheetGrpBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          AppState.acGroupByLine = !AppState.acGroupByLine;
          savePickerGroupByLine(AppState.acGroupByLine);
          rerenderDropdownKeepScroll();
        });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'ac-sheet-close';
        closeBtn.textContent = '✕ 閉じる';
        closeBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          closeDropdown();
        });

        actionsEl.appendChild(sheetGrpBtn);
        actionsEl.appendChild(closeBtn);
        headerEl.appendChild(titleEl);
        headerEl.appendChild(actionsEl);

        const searchBar = document.createElement('div');
        searchBar.className = 'ac-sheet-search-bar';

        sheetSearchInput = document.createElement('input');
        sheetSearchInput.type = 'text';
        sheetSearchInput.className = 'ac-sheet-search-input';
        sheetSearchInput.autocomplete = 'off';
        sheetSearchInput.placeholder = inputEl.placeholder || '駅名または読み仮名を入力';
        sheetSearchInput.setAttribute('aria-label', titleEl.textContent + '（検索）');

        sheetClearBtn = document.createElement('button');
        sheetClearBtn.type = 'button';
        sheetClearBtn.className = 'ac-sheet-clear-btn hidden';
        sheetClearBtn.setAttribute('aria-label', '入力をクリア');
        sheetClearBtn.textContent = '×';

        sheetSearchInput.addEventListener('input', () => {
          const nextRaw = sheetSearchInput.value;
          if (typeof StationBinding !== 'undefined' && typeof StationBinding.setUnbound === 'function') {
            StationBinding.setUnbound(inputEl, nextRaw);
          } else {
            inputEl.value = nextRaw;
          }
          syncComboControls();
          sheetClearBtn.classList.toggle('hidden', !nextRaw);
          renderDropdown(!nextRaw.trim());
          const exact = (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function')
            ? StationBinding.resolveInputSync(inputEl)
            : findStationByInputValue(inputEl.value);
          if (exact) syncRouteMapToStation(exact, focusSelector);
          else renderRouteMap(false);
          renderFrequentOriginsChips();
          if (onSelectCallback) onSelectCallback(false);
        });
        sheetSearchInput.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            closeDropdown();
            return;
          }
          if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
            const exact = findStationByInputValue(sheetSearchInput.value);
            if (exact) {
              e.preventDefault();
              selectStationFromDropdown(exact);
            }
          }
        });
        sheetClearBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          sheetSearchInput.value = '';
          if (typeof StationBinding !== 'undefined' && typeof StationBinding.setUnbound === 'function') {
            StationBinding.setUnbound(inputEl, '');
          } else {
            inputEl.value = '';
          }
          syncComboControls();
          sheetClearBtn.classList.add('hidden');
          renderDropdown(true);
          renderRouteMap(false);
          renderFrequentOriginsChips();
          if (onSelectCallback) onSelectCallback(false);
          sheetSearchInput.focus();
        });

        searchBar.appendChild(sheetSearchInput);
        searchBar.appendChild(sheetClearBtn);

        bodyEl = document.createElement('div');
        bodyEl.className = 'ac-sheet-body';

        dropEl.appendChild(headerEl);
        dropEl.appendChild(searchBar);
        dropEl.appendChild(bodyEl);
        return bodyEl;
      }

      function renderDropdown(browseMode, opts) {
        if (inputEl.disabled) {
          closeDropdown();
          return;
        }
        lastBrowseMode = Boolean(browseMode);
        const useSheet = isMobileSheetViewport();
        closeAllAutocompletes(inputId);

        const qNorm = normalizeStationKey(inputEl.value);
        const exactElSt = (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function')
          ? StationBinding.resolveInputSync(inputEl)
          : findStationByInputValue(inputEl.value);
        const isExactInput = Boolean(qNorm && exactElSt);
        const showBrowseSections = !qNorm || (lastBrowseMode && isExactInput);

        if (useSheet) {
          setSheetOpenState(dropEl, true);
          const bodyEl = ensureMobileSheetShell();
          if (sheetSearchInput && document.activeElement !== sheetSearchInput) {
            sheetSearchInput.value = inputEl.value;
          }
          if (sheetClearBtn) {
            sheetClearBtn.classList.toggle('hidden', !(sheetSearchInput ? sheetSearchInput.value : inputEl.value));
          }
          bodyEl.innerHTML = '';
          activeListTarget = bodyEl;
        } else {
          resetSheetState(dropEl);
          sheetSearchInput = null;
          sheetClearBtn = null;
          sheetGrpBtn = null;
          dropEl.innerHTML = '';
          activeListTarget = dropEl;

          // Top sticky bar with line-grouping toggle
          const headBar = document.createElement('div');
          headBar.className = 'ac-head-bar';
          const headLabel = document.createElement('span');
          headLabel.textContent = showBrowseSections ? '固定駅・検索履歴・候補' : '駅名候補（📌で固定）';
          const grpBtn = document.createElement('button');
          grpBtn.type = 'button';
          grpBtn.className = 'ac-group-toggle' + (AppState.acGroupByLine ? ' active' : '');
          grpBtn.textContent = AppState.acGroupByLine ? '路線別: ON' : '路線別: OFF';
          grpBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            AppState.acGroupByLine = !AppState.acGroupByLine;
            savePickerGroupByLine(AppState.acGroupByLine);
            rerenderDropdownKeepScroll();
          });
          headBar.appendChild(headLabel);
          headBar.appendChild(grpBtn);
          activeListTarget.appendChild(headBar);
        }

        if (pinnedOriginNoticeText) {
          const noticeBar = document.createElement('div');
          noticeBar.className = 'ac-notice-bar';
          noticeBar.setAttribute('role', 'status');
          noticeBar.textContent = pinnedOriginNoticeText;
          activeListTarget.appendChild(noticeBar);
        }

        if (!StationRegistry.loaded) {
          const loadingEl = document.createElement('div');
          loadingEl.className = 'ac-empty-hint';
          loadingEl.textContent = '駅データを読み込み中...';
          activeListTarget.appendChild(loadingEl);
          dropEl.classList.remove('hidden');
          syncSheetBackdropState();
          if (useSheet && opts && opts.focusSearch && sheetSearchInput && document.activeElement !== sheetSearchInput) {
            sheetSearchInput.focus();
          }
          return;
        }

        let allMatchedCount = 0;
        let shownMatchedCount = 0;

        if (showBrowseSections) {
          const secStates = getAcSectionStates();
          const seenIds = new Set();
          const pinLimit = PinnedOriginsFav.getMaxItems();
          const pinnedResolved = loadPinnedOrigins()
            .map((p) => resolveStoredStation(p))
            .filter((st) => st && !seenIds.has(st.id) && (seenIds.add(st.id), true));

          if (pinnedResolved.length > 0) {
            const pinnedBadge = pinLimit > 0 ? (pinnedResolved.length + '/' + pinLimit + '駅') : (pinnedResolved.length + '駅');
            appendSectionHeader('📌 固定駅', pinnedBadge, '', {
              sectionKey: 'pinned',
              expanded: secStates.pinned,
              closedHint: 'タップで開く'
            });
            if (secStates.pinned) {
              for (const st of pinnedResolved) {
                appendStationRow(st, { tagText: '固定' });
              }
            }
          }

          const rawHistoryItems = getRecentStationHistory(10)
            .map((h) => ({ st: resolveStoredStation(h), count: h.count }))
            .filter((x) => x.st);
          const historyItems = rawHistoryItems
            .filter((x) => !seenIds.has(x.st.id) && (seenIds.add(x.st.id), true));

          if (historyItems.length === 0 && rawHistoryItems.length > 0) {
            const dupHint = document.createElement('div');
            dupHint.className = 'ac-empty-hint';
            dupHint.textContent = '🕒 検索履歴（' + rawHistoryItems.length + '駅）は上の「📌 固定駅」に含まれています';
            activeListTarget.appendChild(dupHint);
          }

          if (historyItems.length > 0) {
            appendSectionHeader('🕒 検索履歴', historyItems.length + '駅', '', {
              sectionKey: 'history',
              expanded: secStates.history,
              closedHint: 'タップで開く'
            });
            if (secStates.history) {
              if (AppState.acGroupByLine && historyItems.length >= 3) {
                const countById = new Map(historyItems.map((x) => [x.st.id, x.count]));
                const groupedHist = groupStationsByPreferredLine(historyItems.map((x) => x.st));
                for (const [lineName, sts] of groupedHist) {
                  appendSectionHeader(lineName, sts.length + '駅', getLineColor(lineName));
                  for (const st of sts) {
                    const cnt = countById.get(st.id) || 0;
                    appendStationRow(st, { tagText: cnt > 1 ? cnt + '回' : '' });
                  }
                }
              } else {
                for (const item of historyItems) {
                  appendStationRow(item.st, { tagText: item.count > 1 ? item.count + '回' : '' });
                }
              }
            }
          }

          const quickNames = ['東京', '新宿', '品川', '渋谷', '池袋', '上野', '大宮', '横浜'];
          const quickStations = quickNames
            .map((nm) => StationRegistry.byNormName.get(normalizeStationKey(nm)))
            .filter(Boolean);
          if (quickStations.length > 0) {
            appendSectionHeader('首都圏主要駅（クイック選択）', quickStations.length + '駅', '#80c241', {
              sectionKey: 'quick',
              expanded: secStates.quick,
              closedHint: 'タップで開く'
            });
            if (secStates.quick) {
              appendQuickStationChips(quickStations);
            }
          }
          if (pinnedResolved.length === 0 && historyItems.length === 0 && !secStates.quick) {
            const hintEl = document.createElement('div');
            hintEl.className = 'ac-empty-hint';
            hintEl.textContent = '駅名を入力、または上の主要駅・下の50音一覧から選べます（📌で固定登録）';
            activeListTarget.appendChild(hintEl);
          }
        } else {
          const qKana = toHiragana(qNorm);
          const exactMatches = [];
          const prefixMatches = [];
          const partialMatches = [];
          for (const st of StationRegistry.allStations) {
            const candNorm = normalizeStationKey(st.name);
            const candKana = st.kana || '';
            if (candNorm === qNorm || (candKana && candKana === qKana)) {
              exactMatches.push(st);
            } else if (candNorm.startsWith(qNorm) || (candKana && candKana.startsWith(qKana))) {
              prefixMatches.push(st);
            } else if (candNorm.includes(qNorm) || (candKana && candKana.includes(qKana))) {
              partialMatches.push(st);
            }
          }
          const sortByKana = (a, b) => (a.kana || a.name).localeCompare(b.kana || b.name, 'ja');
          prefixMatches.sort(sortByKana);
          partialMatches.sort(sortByKana);

          const allMatched = exactMatches.concat(prefixMatches, partialMatches);
          allMatchedCount = allMatched.length;
          const cap = AppState.acGroupByLine ? 36 : 20;
          const candidates = allMatched.slice(0, cap);
          shownMatchedCount = candidates.length;

          if (candidates.length === 0) {
            const emptyEl = document.createElement('div');
            emptyEl.className = 'ac-item';
            emptyEl.style.color = 'var(--muted)';
            emptyEl.style.cursor = 'default';
            emptyEl.textContent = '収録対象駅に一致がありません';
            activeListTarget.appendChild(emptyEl);
          } else if (AppState.acGroupByLine) {
            const exactIds = new Set(exactMatches.map((s) => s.id));
            if (exactMatches.length > 0) {
              appendSectionHeader('完全一致', exactMatches.length + '駅', '');
              for (const st of exactMatches) {
                appendStationRow(st, { isExact: true });
              }
            }
            const rest = candidates.filter((st) => !exactIds.has(st.id));
            const grouped = groupStationsByPreferredLine(rest);
            for (const [lineName, sts] of grouped) {
              const isCap = classifyRouteArea(lineName) === 'CAPITAL';
              appendSectionHeader(lineName, (isCap ? '首都圏 ' : '') + sts.length + '駅', getLineColor(lineName));
              for (const st of sts) {
                appendStationRow(st, { isExact: false });
              }
            }
          } else {
            for (const st of candidates) {
              const isExact = normalizeStationKey(st.name) === qNorm || (st.kana && st.kana === qKana);
              appendStationRow(st, { isExact });
            }
          }
        }

        // History recording ON/OFF & Clear controls
        const allRawHist = getRecentStationHistory(50);
        const histCount = StationRegistry.loaded
          ? allRawHist.filter((h) => Boolean(resolveStoredStation(h))).length
          : allRawHist.length;
        const storageIssue = typeof getStorageIssue === 'function' ? getStorageIssue() : '';
        const storageBlocked = Boolean(storageIssue);
        const histEnabled = !storageBlocked && isHistoryEnabled();
        const histBar = document.createElement('div');
        histBar.className = 'ac-history-bar';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'ac-history-switch';
        toggleBtn.setAttribute('role', 'switch');
        toggleBtn.setAttribute('aria-checked', histEnabled ? 'true' : 'false');
        toggleBtn.disabled = storageBlocked;
        toggleBtn.innerHTML = '<span class="ac-history-switch-dot"></span><span>' + (storageBlocked ? '履歴記録: 保存不可' : (histEnabled ? '履歴記録: ON' : '履歴記録: OFF')) + '</span>';
        toggleBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (toggleBtn.disabled) return;
          setHistoryEnabled(!isHistoryEnabled());
          renderDropdown(lastBrowseMode);
        });

        resetClearConfirm();
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'ac-history-clear';
        clearBtn.disabled = allRawHist.length === 0;
        const clearIdleText = histCount > 0
          ? '全履歴クリア (' + histCount + ')'
          : (allRawHist.length > 0 ? '旧履歴をクリア' : '履歴なし');
        clearBtn.textContent = clearIdleText;
        clearBtn.title = '固定駅は残し、全入力欄共通の検索履歴をクリアします';
        clearBtn.setAttribute('aria-label', clearBtn.title);
        clearBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (clearBtn.disabled) return;
          if (!clearConfirmArmed || clearConfirmBtnRef !== clearBtn) {
            resetClearConfirm();
            clearConfirmArmed = true;
            clearConfirmBtnRef = clearBtn;
            clearConfirmIdleLabel = clearIdleText;
            clearConfirmIdleAria = clearBtn.title;
            clearBtn.classList.add('is-armed');
            clearBtn.textContent = 'もう一度タップで消去';
            clearBtn.setAttribute('aria-label', 'もう一度タップすると固定駅以外の検索履歴をすべて消去します');
            clearConfirmTimer = setTimeout(() => {
              resetClearConfirm();
            }, 4000);
            return;
          }
          resetClearConfirm();
          clearStationUsage();
          renderDropdown(lastBrowseMode);
        });

        histBar.appendChild(toggleBtn);
        histBar.appendChild(clearBtn);
        if (storageBlocked) {
          const storageNote = document.createElement('div');
          storageNote.className = 'ac-history-storage-note';
          storageNote.setAttribute('role', 'note');
          storageNote.textContent = storageIssue === 'quota'
            ? '※ブラウザの保存容量上限のため、履歴・固定駅を保存できません'
            : '※ブラウザの制限により履歴・固定駅を保存できません（サイトデータ許可で有効）';
          histBar.appendChild(storageNote);
        }
        activeListTarget.appendChild(histBar);

        if (KanaPickerControllers.has(inputId)) {
          const footer = document.createElement('div');
          footer.className = 'ac-footer';
          const moreText = allMatchedCount > shownMatchedCount ? '（他' + (allMatchedCount - shownMatchedCount) + '駅）' : '';
          footer.textContent = '50音一覧から駅を選ぶ' + moreText;
          footer.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            closeDropdown();
            const ctrl = KanaPickerControllers.get(inputId);
            if (ctrl) ctrl.open(true);
          });
          activeListTarget.appendChild(footer);
        }
        dropEl.classList.remove('hidden');
        syncSheetBackdropState();
        if (useSheet && opts && opts.focusSearch && sheetSearchInput && document.activeElement !== sheetSearchInput) {
          sheetSearchInput.focus();
          try {
            const len = sheetSearchInput.value.length;
            sheetSearchInput.setSelectionRange(len, len);
          } catch {}
        }
      }

      inputEl.addEventListener('input', () => {
        syncComboControls();
        if (sheetSearchInput && document.activeElement !== sheetSearchInput) {
          sheetSearchInput.value = inputEl.value;
          if (sheetClearBtn) sheetClearBtn.classList.toggle('hidden', !inputEl.value);
        }
        const renderOpts = isMobileSheetViewport() ? { focusSearch: true } : undefined;
        if (!inputEl.value.trim()) {
          renderDropdown(true, renderOpts);
        } else {
          renderDropdown(false, renderOpts);
        }
        const exact = (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function')
          ? StationBinding.resolveInputSync(inputEl)
          : findStationByInputValue(inputEl.value);
        if (exact) syncRouteMapToStation(exact, focusSelector);
        else renderRouteMap(false);
        if (onSelectCallback) onSelectCallback(false);
      });
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (!dropEl.classList.contains('hidden')) {
            e.preventDefault();
            closeDropdown();
          }
          return;
        }
        if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
          const exact = (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function')
            ? StationBinding.resolveInputSync(inputEl)
            : findStationByInputValue(inputEl.value);
          if (exact) {
            e.preventDefault();
            selectStationFromDropdown(exact);
          }
        }
      });
      inputEl.addEventListener('focus', async () => {
        if (inputEl.disabled) return;
        const hasExactInput = () => Boolean((typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function') ? StationBinding.resolveInputSync(inputEl) : findStationByInputValue(inputEl.value));
        if (isMobileSheetViewport()) {
          closeAllKanaPickers();
          const curVal = inputEl.value.trim();
          const curExact = Boolean(curVal && hasExactInput());
          renderDropdown(!curVal || curExact, { focusSearch: true });
          if (!StationRegistry.loaded) {
            await ensureStationsLoaded();
            if (!dropEl.classList.contains('hidden')) {
              const latestVal = inputEl.value.trim();
              const latestExact = Boolean(latestVal && hasExactInput());
              renderDropdown(!latestVal || latestExact);
            }
          }
          return;
        }
        if (!StationRegistry.loaded) await ensureStationsLoaded();
        if (inputEl.disabled) return;
        const curVal = inputEl.value.trim();
        const curExact = Boolean(curVal && findStationByInputValue(curVal));
        const curBound = Boolean(curVal && typeof StationBinding !== 'undefined' && typeof StationBinding.read === 'function' && StationBinding.read(inputEl));
        if (!curVal || curExact || curBound) {
          renderDropdown(true);
        } else {
          renderDropdown(false);
        }
      });
      inputEl.addEventListener('blur', () => {
        if (dropEl.classList.contains('is-sheet-open')) return;
        if (blurTimer) clearTimeout(blurTimer);
        blurTimer = setTimeout(() => {
          if (!dropEl.classList.contains('is-sheet-open')) {
            closeDropdown();
          }
          blurTimer = null;
        }, 160);
      });
    }


    function syncAllAcControls() {
      AutocompleteControllers.forEach((ctrl) => {
        if (ctrl && typeof ctrl.syncControls === 'function') ctrl.syncControls();
      });
    }

    // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:PINNED_ORIGINS_CAP]
    // 固定始点の上限到達案内（3.5秒自動消去）。将来ランク別拡張時に上限値と案内文を連動させる。
    let pinnedOriginNoticeTimer = null;
    let pinnedOriginNoticeText = '';
    function showPinnedOriginOverflowNotice(limit) {
      const lim = limit || RankingUnlockPolicy.getMaxPinnedOrigins();
      pinnedOriginNoticeText = '固定始点は最大' + lim + '件です。不要な駅の📌または×で解除すると追加できます。';
      if (pinnedOriginNoticeTimer) clearTimeout(pinnedOriginNoticeTimer);
      renderFrequentOriginsChips();
      pinnedOriginNoticeTimer = setTimeout(() => {
        pinnedOriginNoticeTimer = null;
        pinnedOriginNoticeText = '';
        renderFrequentOriginsChips();
        document.querySelectorAll('.ac-notice-bar').forEach((el) => el.remove());
      }, 3500);
    }

    function buildMergedFrequentStations(maxFreq) {
      const pinned = loadPinnedOrigins();
      const usageMap = loadStationUsage();
      const freq = getFrequentOrigins(maxFreq || 5);
      const merged = [];
      const seenNorm = new Set();

      for (const p of pinned) {
        const norm = normalizeStationKey(p.name);
        if (!norm || seenNorm.has(norm)) continue;
        const resolved = resolveStoredStation(p);
        if (StationRegistry.loaded && !resolved) continue;
        seenNorm.add(norm);
        const sid = resolved ? resolved.id : p.id;
        const displayName = resolved ? resolved.name : p.name;
        const u = (sid && usageMap[sid]) || Object.values(usageMap).find((v) => normalizeStationKey(v && v.name) === norm);
        merged.push({
          id: sid || '',
          name: displayName,
          sortKey: (typeof PinnedOriginsFav !== 'undefined' && PinnedOriginsFav && typeof PinnedOriginsFav.getKey === 'function')
            ? PinnedOriginsFav.getKey(p)
            : '',
          count: u ? (u.originCount != null ? Number(u.originCount || 0) : Number(u.count || 0)) : 0,
          pinned: true
        });
      }
      for (const f of freq) {
        const norm = normalizeStationKey(f.name);
        if (!norm || seenNorm.has(norm)) continue;
        const resolved = resolveStoredStation(f);
        if (StationRegistry.loaded && !resolved) continue;
        seenNorm.add(norm);
        merged.push({
          id: resolved ? resolved.id : f.id,
          name: resolved ? resolved.name : f.name,
          sortKey: '',
          count: f.count,
          pinned: false
        });
      }
      return { pinned, usageMap, merged };
    }

    function renderFrequentOriginsFor(barId, inputId, onPicked) {
      const bar = document.getElementById(barId);
      const inputEl = document.getElementById(inputId);
      if (!bar || !inputEl) return;

      const { pinned, usageMap, merged } = buildMergedFrequentStations(5);

      const rawCurrent = (inputEl.value || '').trim();
      const currentSt = rawCurrent ? ((typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function') ? StationBinding.resolveInputSync(inputEl) : findStationByInputValue(rawCurrent)) : null;
      const currentId = currentSt ? currentSt.id : '';
      const currentName = currentSt ? currentSt.name : '';
      const currentPinned = currentName ? isPinnedOrigin(currentId, currentName) : false;

      const pinnedOnly = merged.filter((x) => x.pinned);
      const pinLimit = PinnedOriginsFav.getMaxItems();
      const atPinLimit = PinnedOriginsFav.isAtLimit();
      const showDragHandle = PinnedOriginsFav.isReordering() && SortableUI.supportsPointerDrag();
      const renderSig = [
        currentId,
        currentName,
        currentPinned ? '1' : '0',
        atPinLimit ? 'L1' : 'L0',
        pinLimit,
        pinned.length,
        pinnedOriginNoticeText,
        PinnedOriginsFav.getSortMode(),
        PinnedOriginsFav.isReordering() ? 'R1' : 'R0',
        showDragHandle ? 'D1' : 'D0',
        merged.slice(0, 8).map((x) => (x.pinned ? 'P:' : 'F:') + x.name + ':' + x.count).join(',')
      ].join('|');
      if (bar.dataset.renderSig === renderSig) return;
      bar.dataset.renderSig = renderSig;

      if (merged.length === 0 && !currentName) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      bar.classList.remove('hidden');
      const pinBtnHtml = currentName
        ? (currentPinned
            ? '<button type="button" class="btn-pin-origin pinned" data-pin-current-origin="1" disabled title="' + escapeHtml(currentName) + 'は固定済みです（チップ右端の×で解除できます）">' +
                '✓ ' + escapeHtml(currentName) + ' 固定済' +
              '</button>'
            : (atPinLimit
                ? '<button type="button" class="btn-pin-origin is-limit" data-pin-current-origin="1" title="固定始点の上限（' + pinLimit + '件）に達しています">' +
                    '📌 固定上限 (' + pinned.length + '/' + pinLimit + ')' +
                  '</button>'
                : '<button type="button" class="btn-pin-origin" data-pin-current-origin="1" title="' + escapeHtml(currentName) + 'をよく使う始点に固定">' +
                    '📌 ' + escapeHtml(currentName) + 'を固定' +
                  '</button>'))
        : '';

      const sortControlsHtml = pinnedOnly.length >= 2
        ? '<span class="trp-sort-toolbar">' +
            SortableUI.renderSortSelectHtml(PinnedOriginsFav, { ariaLabel: '固定始点駅の並び順' }) +
            SortableUI.renderReorderToggleHtml(PinnedOriginsFav) +
          '</span>'
        : '';

      let pinnedIdx = 0;
      const chipsHtml = merged.slice(0, 8).map((item) => {
        if (item.pinned) {
          const idx = pinnedIdx++;
          const handleHtml = showDragHandle ? '<span class="trp-drag-handle" aria-hidden="true">⋮⋮</span>' : '';
          const moveHtml = SortableUI.renderItemMoveControlsHtml(PinnedOriginsFav, item.sortKey, idx, pinnedOnly.length);
          return '<span class="chip chip-origin-pinned chip-pinned-removable" role="button" tabindex="0" data-sortable-key="' + escapeHtml(item.sortKey) + '" data-freq-station="' + escapeHtml(item.name) + '" title="' + escapeHtml(item.name) + 'を出発駅に選択／右の×で固定解除">' +
            handleHtml +
            '📌 ' + escapeHtml(item.name) + (item.count > 0 ? ' <small>(' + item.count + ')</small>' : '') +
            moveHtml +
            '<button type="button" class="chip-pin-remove" data-unpin-origin-id="' + escapeHtml(item.id || '') + '" data-unpin-origin-name="' + escapeHtml(item.name) + '" aria-label="' + escapeHtml(item.name) + 'の始点固定を解除" title="' + escapeHtml(item.name) + 'の固定を解除">×</button>' +
          '</span>';
        }
        return '<button type="button" class="chip chip-near" data-freq-station="' + escapeHtml(item.name) + '" title="検索 ' + item.count + ' 回">' +
          escapeHtml(item.name) + (item.count > 0 ? ' <small>(' + item.count + ')</small>' : '') +
        '</button>';
      }).join('');

      const noticeHtml = pinnedOriginNoticeText
        ? '<span class="freq-origin-notice" role="status" aria-live="polite">' + escapeHtml(pinnedOriginNoticeText) + '</span>'
        : '';
      bar.innerHTML = '<span class="freq-origins-label">よく使う始点:</span>' + pinBtnHtml + sortControlsHtml + '<span class="trp-reorder-list" style="display:inline-flex;flex-wrap:wrap;align-items:center;gap:5px;">' + chipsHtml + '</span>' + noticeHtml;

      SortableUI.bindSortSelect(bar, PinnedOriginsFav);
      SortableUI.bindReorderToggle(bar, PinnedOriginsFav, () => loadStationUsage());
      SortableUI.attachReorderHandlers(bar.querySelector('.trp-reorder-list'), PinnedOriginsFav, usageMap);

      if (bar.dataset.freqBound) return;
      bar.dataset.freqBound = '1';
      bar.addEventListener('click', async (ev) => {
        const target = ev.target && ev.target.closest ? ev.target : null;
        if (!target) return;
        if (target.closest('[data-trp-move-dir]') || target.closest('[data-trp-reorder-toggle]') || target.closest('[data-trp-sort-ctrl]')) return;
        const unpinBtn = target.closest('[data-unpin-origin-name]');
        if (unpinBtn) {
          ev.stopPropagation();
          const uid = unpinBtn.getAttribute('data-unpin-origin-id') || '';
          const uname = unpinBtn.getAttribute('data-unpin-origin-name') || '';
          if (uname && isPinnedOrigin(uid, uname)) {
            togglePinnedOrigin(uid, uname);
          }
          return;
        }
        if (target.closest('[data-pin-current-origin]')) {
          await ensureStationsLoaded();
          const latestSt = (typeof StationBinding !== 'undefined' && typeof StationBinding.resolveInputSync === 'function')
            ? StationBinding.resolveInputSync(inputEl)
            : findStationByInputValue((inputEl.value || '').trim());
          if (!latestSt || !latestSt.id) return;
          if (!isPinnedOrigin(latestSt.id, latestSt.name)) {
            togglePinnedOrigin(latestSt.id, latestSt.name);
          }
          return;
        }
        if (PinnedOriginsFav.isReordering()) return;
        const btn = target.closest('[data-freq-station]');
        if (!btn) return;
        const sid = btn.getAttribute('data-freq-station-id') || '';
        const name = btn.getAttribute('data-freq-station') || '';
        if (!name && !sid) return;
        const reqSeq = String(Number((inputEl.dataset && inputEl.dataset.freqClickSeq) || 0) + 1);
        if (inputEl.dataset) inputEl.dataset.freqClickSeq = reqSeq;
        if (typeof StationBinding !== 'undefined') StationBinding.setUnbound(inputEl, name);
        else inputEl.value = name;
        await ensureStationsLoaded();
        if (inputEl.dataset && inputEl.dataset.freqClickSeq !== reqSeq) return;
        if (typeof StationBinding !== 'undefined' && inputEl.dataset && inputEl.dataset.stationId) return;
        if (String(inputEl.value || '').trim() !== String(name || '').trim()) return;
        let st = (sid && typeof StationRegistry !== 'undefined' && StationRegistry.byId) ? StationRegistry.byId.get(sid) : null;
        if (!st && !sid && name) {
          st = findStationByInputValue(name);
        }
        if (st && st.id) {
          if (typeof StationBinding !== 'undefined') StationBinding.bind(inputEl, st);
          else inputEl.value = st.name;
          if (typeof recordStationUsage === 'function') recordStationUsage(st.id, st.name, true);
          syncRouteMapToStation(st, '.st-stop.selected-from');
        }
        if (typeof syncAllAcControls === 'function') syncAllAcControls();
        renderFrequentOriginsChips();
        if (onPicked) await onPicked(true);
      });
    }

    function renderFrequentGoalsBar() {
      const bar = document.getElementById('j-freq-goals');
      const inputEl = document.getElementById('j-goal');
      if (!bar || !inputEl) return;

      const { merged } = buildMergedFrequentStations(5);

      const isZeroLeg = typeof JourneyState === 'undefined' || !Array.isArray(JourneyState.legs) || JourneyState.legs.length === 0;
      const curOrigin = (isZeroLeg && typeof resolveCurrentOriginForJourney === 'function')
        ? resolveCurrentOriginForJourney()
        : null;
      const curOriginId = curOrigin && curOrigin.id ? String(curOrigin.id) : '';
      const curOriginNorm = curOrigin && curOrigin.name ? normalizeStationKey(curOrigin.name) : '';
      const curGoal = (typeof JourneyState !== 'undefined' && JourneyState.goalStation) ? JourneyState.goalStation : null;
      const curGoalId = curGoal && curGoal.id ? String(curGoal.id) : '';
      const curGoalNorm = curGoal && curGoal.name ? normalizeStationKey(curGoal.name) : '';

      const renderSig = [
        isZeroLeg ? 'Z1' : 'Z0',
        curOriginId,
        curOriginNorm,
        curGoalId,
        curGoalNorm,
        merged.slice(0, 8).map((x) => (x.pinned ? 'P:' : 'F:') + x.name + ':' + x.count).join(',')
      ].join('|');
      if (bar.dataset && bar.dataset.renderSig === renderSig) return;
      if (bar.dataset) bar.dataset.renderSig = renderSig;

      if (merged.length === 0) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      bar.classList.remove('hidden');
      const chipsHtml = merged.slice(0, 8).map((item) => {
        const itemNorm = normalizeStationKey(item.name);
        const isSameOrigin = Boolean(
          isZeroLeg &&
          ((curOriginId && item.id && String(item.id) === curOriginId) || (curOriginNorm && itemNorm === curOriginNorm))
        );
        const isCurrentGoal = Boolean(
          (curGoalId && item.id && String(item.id) === curGoalId) || (curGoalNorm && itemNorm === curGoalNorm)
        );
        const cls = 'chip ' + (item.pinned ? 'chip-origin-pinned' : 'chip-near')
          + (isSameOrigin ? ' is-same-origin-chip' : '')
          + (isCurrentGoal ? ' is-current-goal-chip' : '');
        const suffixHtml = isSameOrigin
          ? ' <small class="freq-chip-role-tag">発駅</small>'
          : (isCurrentGoal
            ? ' <small class="freq-chip-role-tag is-goal">設定中</small>'
            : (item.count > 0 ? ' <small>(' + item.count + ')</small>' : ''));
        const titleText = isSameOrigin
          ? (item.name + '（現在の発駅と同じ・周回ルートとして設定可）')
          : (item.name + 'を目的駅に設定');
        return '<button type="button" class="' + cls + '" data-freq-goal-id="' + escapeHtml(item.id || '') + '" data-freq-goal-name="' + escapeHtml(item.name) + '" title="' + escapeHtml(titleText) + '">' +
          (item.pinned ? '📌 ' : '') + escapeHtml(item.name) + suffixHtml +
        '</button>';
      }).join('');

      bar.innerHTML = '<span class="freq-origins-label">よく使う駅:</span><span class="journey-freq-goal-list">' + chipsHtml + '</span>';

      if (bar.dataset && bar.dataset.freqGoalBound) return;
      if (bar.dataset) bar.dataset.freqGoalBound = '1';
      bar.addEventListener('click', async (ev) => {
        const target = ev.target && ev.target.closest ? ev.target : null;
        if (!target) return;
        const btn = target.closest('[data-freq-goal-name]');
        if (!btn) return;
        const gid = btn.getAttribute('data-freq-goal-id') || '';
        const gname = btn.getAttribute('data-freq-goal-name') || '';
        if (!gname && !gid) return;
        const reqSeq = String(Number((bar.dataset && bar.dataset.freqGoalSeq) || 0) + 1);
        if (bar.dataset) bar.dataset.freqGoalSeq = reqSeq;
        const prevInputVal = inputEl ? String(inputEl.value || '') : '';
        const prevBoundId = (inputEl && inputEl.dataset && inputEl.dataset.stationId) ? String(inputEl.dataset.stationId) : '';
        await ensureStationsLoaded();
        if (bar.dataset && bar.dataset.freqGoalSeq !== reqSeq) return;
        if (inputEl) {
          const curBoundIdAfter = (inputEl.dataset && inputEl.dataset.stationId) ? String(inputEl.dataset.stationId) : '';
          if (String(inputEl.value || '') !== prevInputVal || curBoundIdAfter !== prevBoundId) return;
        }
        let st = (gid && typeof StationRegistry !== 'undefined' && StationRegistry.byId) ? StationRegistry.byId.get(gid) : null;
        if (!st && !gid && gname) {
          st = findStationByInputValue(gname);
        }
        const resolvedId = st ? st.id : gid;
        const resolvedName = st ? st.name : gname;
        if (!resolvedId || !resolvedName) return;
        if (typeof StationBinding !== 'undefined') {
          if (resolvedId) StationBinding.bind(inputEl, { id: resolvedId, name: resolvedName });
          else StationBinding.setUnbound(inputEl, resolvedName);
        } else {
          inputEl.value = resolvedName;
        }
        if (typeof recordStationUsage === 'function') recordStationUsage(resolvedId, resolvedName, true);
        if (typeof syncAllAcControls === 'function') syncAllAcControls();
        if (st && typeof syncRouteMapToStation === 'function') syncRouteMapToStation(st, '.st-stop.selected-to');
        if (typeof setJourneyGoalStation === 'function') {
          await setJourneyGoalStation({ id: resolvedId, name: resolvedName });
        }
        renderFrequentOriginsChips();
      });
    }

    async function applyReachableOriginStation(stationObj, opts) {
      const o = opts || {};
      const st = stationObj && stationObj.id
        ? (StationRegistry.byId.get(String(stationObj.id)) || { id: String(stationObj.id), name: cleanDisplayStation(stationObj.name || '') })
        : (stationObj && stationObj.name ? (findStationByInputValue(stationObj.name) || { id: '', name: cleanDisplayStation(stationObj.name) }) : null);
      if (!st || !st.name) return;
      const rFromEl = document.getElementById('r-from');
      if (rFromEl && o.setInput !== false) {
        if (typeof StationBinding !== 'undefined') {
          if (st.id) StationBinding.bind(rFromEl, st);
          else StationBinding.setUnbound(rFromEl, st.name);
        } else {
          rFromEl.value = st.name;
        }
      } else if (rFromEl && st.id && typeof StationBinding !== 'undefined' && normalizeStationKey(rFromEl.value) === normalizeStationKey(st.name)) {
        StationBinding.bind(rFromEl, st, { keepValue: true });
      }
      if (st.id && o.recordUsage !== false && typeof recordStationUsage === 'function') {
        recordStationUsage(st.id, st.name, true);
      }
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      const mapMode = o.routeMapMode || 'switch';
      if (mapMode === 'switch' && typeof syncRouteMapToStation === 'function') {
        syncRouteMapToStation(st, '.st-stop.selected-from');
      } else if (mapMode === 'render' && typeof renderRouteMap === 'function') {
        renderRouteMap(true, '.st-stop.selected-from');
      } else if (mapMode === 'render-no-scroll' && typeof renderRouteMap === 'function') {
        renderRouteMap(false);
      }
      if (typeof syncJourneyOriginFromInput === 'function') {
        await syncJourneyOriginFromInput({ skipRenderResults: true });
      }
      if (typeof syncReachableFares === 'function') {
        await syncReachableFares(o.forceReload !== false);
      }
      renderFrequentOriginsChips();
    }

    async function applySplitOriginStation(stationObj, opts) {
      const o = opts || {};
      const st = stationObj && stationObj.id
        ? (StationRegistry.byId.get(String(stationObj.id)) || { id: String(stationObj.id), name: cleanDisplayStation(stationObj.name || '') })
        : (stationObj && stationObj.name ? (findStationByInputValue(stationObj.name) || { id: '', name: cleanDisplayStation(stationObj.name) }) : null);
      if (!st || !st.name) return;
      const sFromEl = document.getElementById('s-from');
      if (sFromEl && o.setInput !== false) {
        if (typeof StationBinding !== 'undefined') {
          if (st.id) StationBinding.bind(sFromEl, st);
          else StationBinding.setUnbound(sFromEl, st.name);
        } else {
          sFromEl.value = st.name;
        }
      } else if (sFromEl && st.id && typeof StationBinding !== 'undefined' && normalizeStationKey(sFromEl.value) === normalizeStationKey(st.name)) {
        StationBinding.bind(sFromEl, st, { keepValue: true });
      }
      if (st.id && o.recordUsage !== false && typeof recordStationUsage === 'function') {
        recordStationUsage(st.id, st.name, true);
      }
      if (typeof sanitizeSplitMustStopsAgainstEndpoints === 'function') sanitizeSplitMustStopsAgainstEndpoints();
      if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
      if (typeof syncAllAcControls === 'function') syncAllAcControls();
      const mapMode = o.routeMapMode || 'switch';
      if (mapMode === 'switch' && typeof syncRouteMapToStation === 'function') {
        syncRouteMapToStation(st, '.st-stop.selected-from');
      } else if (mapMode === 'render' && typeof renderRouteMap === 'function') {
        renderRouteMap(true, '.st-stop.selected-from');
      } else if (mapMode === 'render-no-scroll' && typeof renderRouteMap === 'function') {
        renderRouteMap(false);
      }
      if (typeof syncSplitFares === 'function') {
        await syncSplitFares(o.forceReload !== false, o.syncFaresOpts);
      }
      if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
      renderFrequentOriginsChips();
      if (o.autoSearch !== false && typeof scheduleAutoSplitSearch === 'function') {
        scheduleAutoSplitSearch();
      }
    }

    function renderFrequentOriginsChips() {
      const onRFromPicked = typeof onReachableFromPicked === 'function' ? onReachableFromPicked : syncReachableFares;
      const onSFromPicked = typeof onSplitFromPicked === 'function'
        ? onSplitFromPicked
        : async (forceReload) => {
            if (typeof sanitizeSplitMustStopsAgainstEndpoints === 'function') sanitizeSplitMustStopsAgainstEndpoints();
            if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
            await syncSplitFares(forceReload);
            if (typeof syncSplitOriginGuard === 'function') syncSplitOriginGuard();
            if (typeof scheduleAutoSplitSearch === 'function') scheduleAutoSplitSearch();
          };
      renderFrequentOriginsFor('r-freq-origins', 'r-from', onRFromPicked);
      renderFrequentOriginsFor('s-freq-origins', 's-from', onSFromPicked);
      renderFrequentGoalsBar();
    }

    async function loadNearestStations(inputId, chipBoxId) {
      const chipBox = document.getElementById(chipBoxId);
      const nearestTarget = inputId === 's-from' ? 'split' : (inputId === 'r-from' ? 'reachable' : null);
      const trackNearest = (ok, reason) => {
        if (!nearestTarget) return;
        if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
          Telemetry.track('nearest_station_used', { target: nearestTarget, success: Boolean(ok), reason });
        }
      };
      if (!navigator.geolocation) {
        if (chipBox) {
          trackNearest(false, 'unsupported');
          chipBox.classList.remove('hidden');
          chipBox.innerHTML = '<span class="chips-hint" role="status">位置情報が利用できません</span>';
        }
        return;
      }
      if (!chipBox) return;
      chipBox.classList.remove('hidden');
      chipBox.innerHTML = '<span class="chips-hint">現在地周辺のJR駅を検索中...</span>';

      navigator.geolocation.getCurrentPosition(async (pos) => {
        let nearestReported = false;
        try {
          await ensureStationsLoaded();
          const data = await apiGet('/api/nearest?lat=' + pos.coords.latitude + '&lng=' + pos.coords.longitude);
          if (!data.stations || data.stations.length === 0) {
            nearestReported = true;
            trackNearest(false, 'no_station');
            chipBox.innerHTML = '<span class="chips-hint">半径3km以内に収録済みのJR駅が見つかりませんでした</span>';
            return;
          }
          const normalized = data.stations.map(normalizeNearestStation).filter((st) => st.name);
          if (normalized.length === 0) {
            nearestReported = true;
            trackNearest(false, 'no_station');
            chipBox.innerHTML = '<span class="chips-hint">半径3km以内に収録済みのJR駅が見つかりませんでした</span>';
            return;
          }
          chipBox.innerHTML = '';
          const selectStation = async (stObj) => {
            chipBox.querySelectorAll('.chip').forEach((el) => {
              el.classList.toggle('active', el.dataset.stationId === stObj.id);
            });
            let regEntry = (stObj.id && StationRegistry.byId.get(stObj.id)) || null;
            if (!regEntry && !stObj.id && stObj.name) {
              regEntry = findStationByInputValue(stObj.name);
            }
            if (!regEntry) regEntry = { id: stObj.id, name: stObj.name };
            if (inputId === 'r-from') {
              await applyReachableOriginStation(regEntry, { routeMapMode: 'switch' });
            } else if (inputId === 's-from') {
              await applySplitOriginStation(regEntry, { routeMapMode: 'switch' });
            } else {
              const targetInput = document.getElementById(inputId);
              if (targetInput) {
                if (typeof StationBinding !== 'undefined') {
                  if (regEntry && regEntry.id) StationBinding.bind(targetInput, regEntry);
                  else StationBinding.setUnbound(targetInput, (regEntry && regEntry.name) || '');
                } else {
                  targetInput.value = regEntry.name;
                }
              }
              if (typeof syncAllAcControls === 'function') syncAllAcControls();
            }
          };

          normalized.forEach((s, idx) => {
            const lineText = formatLinesLabel({ station_id: s.id }, 2);
            const rawColor = getPrimaryLineColor({ station_id: s.id });
            const color = typeof sanitizeCssColor === 'function' ? sanitizeCssColor(rawColor, '#0b6e4f') : '#0b6e4f';
            const chip = document.createElement('span');
            chip.className = 'chip chip-near' + (idx === 0 ? ' active' : '');
            chip.dataset.stationId = s.id;
            chip.innerHTML = '<span class="line-dot" style="background:' + color + '"></span>' +
              escapeHtml(s.name) +
              (lineText ? ' <small>[' + escapeHtml(lineText) + ']</small>' : '') +
              (s.distText ? ' <small>(' + escapeHtml(s.distText) + ')</small>' : '');
            chip.addEventListener('click', () => selectStation(s));
            chipBox.appendChild(chip);
          });

          nearestReported = true;
          trackNearest(true, 'ok');
          await selectStation(normalized[0]);
        } catch (err) {
          if (!nearestReported) trackNearest(false, 'api_error');
          chipBox.innerHTML = '<div class="error-banner">周辺駅の取得に失敗しました: ' + escapeHtml(err.message) + '</div>';
        }
      }, (geoErr) => {
        const code = geoErr && typeof geoErr.code === 'number' ? geoErr.code : 0;
        const geoReason = code === 1 ? 'denied' : (code === 3 ? 'timeout' : 'unavailable');
        trackNearest(false, geoReason);
        const msg = code === 1
          ? '位置情報の取得が許可されませんでした'
          : (code === 3
            ? '位置情報の取得がタイムアウトしました（少し待って再試行してください）'
            : '現在地を取得できませんでした（電波・GPS設定をご確認ください）');
        chipBox.innerHTML = '<span class="chips-hint" role="status">' + escapeHtml(msg) + '</span>';
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
    }

`;
