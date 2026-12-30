export const STATION_INFO_MODAL_SCRIPT = `
    // ===== Phase 1C-3B: 統一駅名標コンポーネント & 共通駅情報シート =====
    // [FUTURE_AMENITY_HOOK:D1_AND_SAIJI]
    // 将来、D1の駅ナカ飲食タグ投稿（貢献ポイント連動）や saiji 祭事データを統合する際は、
    // getStationAmenityBadges(stationId) に外部データを合流させるだけで
    // 全画面の駅名標アイコン・駅情報シートに一括反映される。
    const STATION_AMENITY_STORAGE_KEY = 'trp_station_amenities_v1';

    const STATION_AMENITY_DEFS = [
      { key: 'ekinaka_food', icon: '🍽', label: '駅ナカ飲食' },
      { key: 'ekichika_food', icon: '🍛', label: '駅近グルメ' },
      { key: 'soba', icon: '🍜', label: '立ち食いそば' },
      { key: 'cafe', icon: '☕', label: 'カフェ・軽食' },
      { key: 'limited_food', icon: '🚫', label: '飲食少なめ' }
    ];

    // 検証済みのJR東日本公式 StationCd を将来個別登録するための上書きマップ枠
    const JR_STATION_CD_OVERRIDES = {};

    const StationInfoModalState = {
      stationId: '',
      stationName: '',
      lineName: '',
      context: ''
    };

    function loadStationAmenitiesMap() {
      const raw = typeof readStorageJson === 'function'
        ? readStorageJson(STATION_AMENITY_STORAGE_KEY, {})
        : {};
      return (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    }

    function saveStationAmenitiesMap(mapObj) {
      if (typeof writeStorageJson === 'function') {
        writeStorageJson(STATION_AMENITY_STORAGE_KEY, mapObj || {});
      }
    }

    function getUserStationAmenityKeys(stationId) {
      const sid = String(stationId || '');
      if (!sid) return [];
      const mapObj = loadStationAmenitiesMap();
      const arr = Array.isArray(mapObj[sid]) ? mapObj[sid] : [];
      const validSet = new Set(STATION_AMENITY_DEFS.map((d) => d.key));
      return arr.filter((k) => validSet.has(k));
    }

    function toggleUserStationAmenity(stationId, key) {
      const sid = String(stationId || '');
      if (!sid || !key) return [];
      const mapObj = loadStationAmenitiesMap();
      const cur = Array.isArray(mapObj[sid]) ? mapObj[sid].slice() : [];
      const idx = cur.indexOf(key);
      if (idx >= 0) {
        cur.splice(idx, 1);
      } else {
        if (key === 'limited_food') {
          cur.length = 0;
          cur.push('limited_food');
        } else {
          const limIdx = cur.indexOf('limited_food');
          if (limIdx >= 0) cur.splice(limIdx, 1);
          cur.push(key);
        }
      }
      if (cur.length > 0) mapObj[sid] = cur;
      else delete mapObj[sid];
      saveStationAmenitiesMap(mapObj);
      return cur;
    }

    function getStationEntryByIdOrName(stationId, fallbackName) {
      const sid = String(stationId || '');
      if (sid && StationRegistry && StationRegistry.byId && StationRegistry.byId.has(sid)) {
        return StationRegistry.byId.get(sid);
      }
      if (!sid && fallbackName && typeof findStationByInputValue === 'function') {
        const hit = findStationByInputValue(fallbackName);
        if (hit) return hit;
      }
      const cleanName = typeof cleanDisplayStation === 'function'
        ? cleanDisplayStation(fallbackName || sid)
        : String(fallbackName || sid);
      return {
        id: sid,
        name: cleanName,
        kana: '',
        isMajorHub: false,
        reentryMinutes: null,
        suicaArea: ''
      };
    }

    function getStationAmenityBadges(stationId) {
      const sid = String(stationId || '');
      const badges = [];
      const userKeys = getUserStationAmenityKeys(sid);
      for (const def of STATION_AMENITY_DEFS) {
        if (userKeys.includes(def.key)) {
          badges.push({ key: def.key, icon: def.icon, label: def.label, source: 'user' });
        }
      }
      if (badges.length === 0 && sid) {
        const entry = getStationEntryByIdOrName(sid, '');
        const lines = typeof getStationLines === 'function' ? getStationLines({ station_id: sid }) : [];
        if ((entry && entry.isMajorHub) || lines.length >= 3) {
          badges.push({ key: 'hub_est', icon: '🏬', label: '主要乗換駅（駅ナカ充実見込）', source: 'estimated' });
        }
      }
      return badges;
    }

    function renderStationSpotIconsHtml(stationId, maxCount) {
      const limit = Number.isFinite(Number(maxCount)) ? Number(maxCount) : 2;
      const badges = getStationAmenityBadges(stationId).slice(0, limit);
      if (badges.length === 0) return '';
      return '<span class="ekimei-spot-icons">' + badges.map((b) =>
        '<span class="ekimei-spot-icon" title="' + escapeHtml(b.label) + '" aria-label="' + escapeHtml(b.label) + '">' + b.icon + '</span>'
      ).join('') + '</span>';
    }

    function renderStationSignMiniHtml(opts) {
      const o = opts || {};
      const sid = String(o.stationId || '');
      const rawName = o.stationName || (sid && StationRegistry.byId.has(sid) ? StationRegistry.byId.get(sid).name : '');
      const displayName = typeof cleanDisplayStation === 'function' ? cleanDisplayStation(rawName) : String(rawName || '');
      const role = o.role || 'via';
      const lineName = o.lineName || (sid && typeof formatLinesLabel === 'function' ? formatLinesLabel({ station_id: sid }, 1) : '');
      const rawLineColor = o.lineColor || (o.lineName && typeof getLineColor === 'function'
        ? getLineColor(o.lineName)
        : (sid && typeof getPrimaryLineColor === 'function' ? getPrimaryLineColor({ station_id: sid }) : '#0b6e4f'));
      const lineColor = typeof sanitizeCssColor === 'function' ? sanitizeCssColor(rawLineColor, '#0b6e4f') : '#0b6e4f';
      const showLineLabel = o.showLineLabel !== false && Boolean(lineName) && (role === 'via' || role === 'must');
      const spotIcons = o.showIcons !== false ? renderStationSpotIconsHtml(sid, 2) : '';
      const roleCls = 'role-' + role;
      const pinHtml = role === 'must' ? '<span class="ekimei-mini-pin" aria-hidden="true">📍</span>' : '';
      const titleText = displayName + 'の駅情報・駅ナカ飲食・途中下車操作を開く';

      return '<button type="button" class="ekimei-mini ' + roleCls + ' js-open-station-info"' +
        ' style="--line-color:' + lineColor + ';"' +
        ' data-station-id="' + escapeHtml(sid) + '"' +
        ' data-station-name="' + escapeHtml(displayName) + '"' +
        ' data-line-name="' + escapeHtml(lineName) + '"' +
        ' data-station-role="' + escapeHtml(role) + '"' +
        (o.telemetryContext ? (' data-telemetry-role="' + escapeHtml(String(o.telemetryContext)) + '"') : '') +
        ' title="' + escapeHtml(titleText) + '">' +
        '<span class="ekimei-mini-top">' +
          pinHtml +
          '<span class="ekimei-mini-name">' + escapeHtml(displayName) + '</span>' +
          (spotIcons ? '<span class="ekimei-mini-icons">' + spotIcons + '</span>' : '') +
        '</span>' +
        '<span class="ekimei-mini-bar" aria-hidden="true"></span>' +
        (showLineLabel ? '<span class="ekimei-mini-sub">' + escapeHtml(lineName) + '</span>' : '') +
      '</button>';
    }

    function renderStationSignHeroHtml(entry, preferredLineName) {
      const sid = String((entry && entry.id) || '');
      const name = String((entry && entry.name) || '');
      const kana = String((entry && entry.kana) || '');
      const lines = sid && typeof getStationLines === 'function' ? getStationLines({ station_id: sid }) : [];
      const primaryLine = (preferredLineName && lines.includes(preferredLineName))
        ? preferredLineName
        : (lines[0] || preferredLineName || '');
      const rawStripeColor = primaryLine && typeof getLineColor === 'function'
        ? getLineColor(primaryLine)
        : '#0b6e4f';
      const stripeColor = typeof sanitizeCssColor === 'function' ? sanitizeCssColor(rawStripeColor, '#0b6e4f') : '#0b6e4f';

      const linePillsHtml = lines.slice(0, 8).map((ln) => {
        const sName = typeof shortLineName === 'function' ? shortLineName(ln) : ln;
        const rawC = typeof getLineColor === 'function' ? getLineColor(ln) : '#0b6e4f';
        const c = typeof sanitizeCssColor === 'function' ? sanitizeCssColor(rawC, '#0b6e4f') : '#0b6e4f';
        return '<span class="ekimei-hero-line-pill"><span class="line-dot" style="background:' + c + ';"></span>' + escapeHtml(sName) + '</span>';
      }).join('');

      const metaBadges = [];
      if (entry && entry.isMajorHub) {
        metaBadges.push('<span class="ekimei-hero-meta-badge is-hub">🏬 主要乗換駅</span>');
      } else if (lines.length >= 2) {
        metaBadges.push('<span class="ekimei-hero-meta-badge">⇄ 乗換駅（' + lines.length + '路線）</span>');
      }
      if (entry && typeof entry.reentryMinutes === 'number' && entry.reentryMinutes > 0) {
        metaBadges.push('<span class="ekimei-hero-meta-badge">⏱ 改札往復目安 約' + entry.reentryMinutes + '分</span>');
      }
      const userBadges = getStationAmenityBadges(sid).filter((b) => b.source === 'user');
      for (const b of userBadges) {
        metaBadges.push('<span class="ekimei-hero-meta-badge">' + b.icon + ' ' + escapeHtml(b.label) + '</span>');
      }

      return '<div class="ekimei-hero" style="--line-color:' + stripeColor + ';">' +
        '<div class="ekimei-hero-kana">' + escapeHtml(kana) + '</div>' +
        '<div class="ekimei-hero-name">' + escapeHtml(name) + '</div>' +
        '<div class="ekimei-hero-stripe" aria-hidden="true"></div>' +
        (linePillsHtml ? '<div class="ekimei-hero-lines">' + linePillsHtml + '</div>' : '') +
        (metaBadges.length > 0 ? '<div class="ekimei-hero-meta">' + metaBadges.join('') + '</div>' : '') +
      '</div>';
    }

    function buildStationExternalLinks(stationName, stationId) {
      const cleanName = typeof cleanDisplayStation === 'function'
        ? cleanDisplayStation(stationName || '')
        : String(stationName || '').replace(/駅$/, '').trim();
      const sid = String(stationId || '');
      const stationQuery = cleanName ? (cleanName + '駅') : '';
      const jrCd = sid && JR_STATION_CD_OVERRIDES[sid] ? String(JR_STATION_CD_OVERRIDES[sid]) : '';
      const jrOfficialUrl = jrCd
        ? ('https://www.jreast.co.jp/estation/station/info.aspx?StationCd=' + encodeURIComponent(jrCd))
        : ('https://www.google.com/search?q=' + encodeURIComponent('site:jreast.co.jp/estation ' + stationQuery));
      const mapsFoodUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(stationQuery + ' 駅ナカ グルメ');
      const mapsSobaUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(stationQuery + ' 立ち食いそば カフェ');

      return [
        {
          key: 'jr_official',
          icon: '🏢',
          title: 'JR東日本 公式駅情報（構内図・店舗）',
          desc: jrCd ? 'JR東日本公式の駅ページを直接開く' : 'JR東日本公式サイトの「' + stationQuery + '」構内図・店舗を検索',
          url: jrOfficialUrl
        },
        {
          key: 'maps_food',
          icon: '🍽',
          title: '駅ナカ・駅近グルメをGoogleマップで見る',
          desc: stationQuery + ' 周辺の飲食店・エキナカを確認',
          url: mapsFoodUrl
        },
        {
          key: 'maps_soba',
          icon: '🍜',
          title: '立ち食いそば・カフェ軽食を探す',
          desc: '途中下車のスキマ時間で寄れる軽食スポット',
          url: mapsSobaUrl
        }
      ];
    }

    function setStationSheetStatus(msg, isError, extraBtnHtml) {
      const el = document.getElementById('station-info-status');
      if (!el) return;
      if (!msg) {
        el.className = 'station-sheet-status hidden';
        el.innerHTML = '';
        return;
      }
      el.className = 'station-sheet-status' + (isError ? ' is-err' : '');
      el.innerHTML = '<span>' + escapeHtml(msg) + '</span>' + (extraBtnHtml || '');
    }

    function closeStationInfoModal() {
      const modal = document.getElementById('station-info-modal');
      if (modal) modal.classList.add('hidden');
    }

    function renderStationInfoModalBody() {
      const heroBox = document.getElementById('station-info-hero');
      const actionsBox = document.getElementById('station-info-actions');
      const linksBox = document.getElementById('station-info-links');
      const amenitiesBox = document.getElementById('station-info-amenities');
      if (!heroBox || !actionsBox || !linksBox || !amenitiesBox) return;

      const entry = getStationEntryByIdOrName(StationInfoModalState.stationId, StationInfoModalState.stationName);
      const sid = entry.id || StationInfoModalState.stationId;
      const stName = entry.name || StationInfoModalState.stationName;

      heroBox.innerHTML = renderStationSignHeroHtml(entry, StationInfoModalState.lineName);

      const mustIds = typeof getSplitMustStopIds === 'function'
        ? getSplitMustStopIds()
        : (Array.isArray(AppState.splitMustStops)
            ? AppState.splitMustStops.map((x) => (x && typeof x === 'object' ? x.id : x)).filter(Boolean)
            : []);
      const isMust = Boolean(sid && mustIds.includes(sid));
      const mustBtnLabel = isMust
        ? '✓ 必須途中下車に指定済（解除）'
        : '📍 必ず途中下車する駅に追加';
      const mustBtnCls = isMust ? 'station-sheet-btn active' : 'station-sheet-btn primary';

      actionsBox.innerHTML =
        '<button type="button" class="' + mustBtnCls + '" data-station-sheet-action="toggle-must">' + mustBtnLabel + '</button>' +
        '<button type="button" class="station-sheet-btn" data-station-sheet-action="journey-hop">🧭 ここで下車→次を手繰る</button>' +
        '<button type="button" class="station-sheet-btn" data-station-sheet-action="set-origin">🚉 この駅を出発駅にセット</button>';

      const links = buildStationExternalLinks(stName, sid);
      linksBox.innerHTML = links.map((lnk) =>
        '<a class="station-ext-link" href="' + escapeHtml(lnk.url) + '" target="_blank" rel="noopener noreferrer" data-ext-key="' + escapeHtml(lnk.key) + '">' +
          '<span>' + lnk.icon + ' ' + escapeHtml(lnk.title) + '<small>' + escapeHtml(lnk.desc) + '</small></span>' +
          '<span class="station-ext-arrow" aria-hidden="true">↗</span>' +
        '</a>'
      ).join('');

      const userKeys = getUserStationAmenityKeys(sid);
      amenitiesBox.innerHTML = STATION_AMENITY_DEFS.map((def) => {
        const active = userKeys.includes(def.key);
        return '<button type="button" class="station-amenity-chip' + (active ? ' active' : '') + '"' +
          ' data-station-amenity-toggle="' + escapeHtml(def.key) + '"' +
          ' aria-pressed="' + (active ? 'true' : 'false') + '">' +
          def.icon + ' ' + escapeHtml(def.label) +
        '</button>';
      }).join('');
    }

    function resolveStationTriggerRole(rawCtx) {
      const ctx = String(rawCtx || '');
      const roleMap = {
        origin: 'origin',
        from: 'origin',
        dest: 'dest',
        to: 'dest',
        via: 'via',
        must: 'via',
        reachable: 'reachable',
        split_candidate: 'split_candidate',
        routemap: 'routemap',
        journey: 'journey',
      };
      return roleMap[ctx] || 'other';
    }

    function openStationInfoModal(stationId, opts) {
      const modal = document.getElementById('station-info-modal');
      if (!modal) return;
      const o = opts || {};
      const entry = getStationEntryByIdOrName(stationId, o.stationName || '');
      StationInfoModalState.stationId = entry.id || String(stationId || '');
      StationInfoModalState.stationName = entry.name || String(o.stationName || '');
      StationInfoModalState.lineName = String(o.lineName || '');
      StationInfoModalState.context = String(o.context || '');
      setStationSheetStatus('', false);
      renderStationInfoModalBody();
      modal.classList.remove('hidden');
      if (typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
        const triggerRole = resolveStationTriggerRole(StationInfoModalState.context);
        const hasBadges = Boolean(StationInfoModalState.stationId && getStationAmenityBadges(StationInfoModalState.stationId).length > 0);
        Telemetry.track('station_sheet_open', { trigger_role: triggerRole, has_amenity_badges: hasBadges });
        if (StationInfoModalState.stationId && typeof Telemetry.trackStation === 'function') {
          Telemetry.trackStation({
            stationId: StationInfoModalState.stationId,
            lineName: StationInfoModalState.lineName || '',
            metricType: 'station_sheet_open',
          });
        }
      }
    }

    function syncViewsAfterAmenityChange() {
      if (typeof renderSplitMustStopChips === 'function') renderSplitMustStopChips();
      if (typeof renderJourneyBuilderBar === 'function') renderJourneyBuilderBar();
      if (typeof renderRouteMap === 'function') renderRouteMap(false);
      if (AppState.lastSearchMode === 'split' && typeof renderSplitResults === 'function') {
        renderSplitResults();
      } else if (AppState.lastSearchMode === 'reachable' && typeof renderReachableResults === 'function') {
        renderReachableResults();
      }
    }

    document.addEventListener('click', async (ev) => {
      const targetEl = ev.target && ev.target.closest ? ev.target : null;
      if (!targetEl) return;

      if (targetEl.closest('[data-station-info-close]')) {
        ev.preventDefault();
        closeStationInfoModal();
        return;
      }

      if (ev.target && ev.target.id === 'station-info-modal') {
        closeStationInfoModal();
        return;
      }

      const openTrigger = targetEl.closest('.js-open-station-info');
      if (openTrigger) {
        ev.preventDefault();
        ev.stopPropagation();
        const sid = openTrigger.getAttribute('data-station-id') || '';
        const sname = openTrigger.getAttribute('data-station-name') || '';
        const lname = openTrigger.getAttribute('data-line-name') || '';
        const role = openTrigger.getAttribute('data-telemetry-role') || openTrigger.getAttribute('data-station-role') || '';
        if (sid || sname) {
          openStationInfoModal(sid, { stationName: sname, lineName: lname, context: role });
        }
        return;
      }

      const mustChip = targetEl.closest('.split-must-stop-chip, .must-stop-chip');
      if (mustChip && !targetEl.closest('.split-must-stop-remove, .must-stop-chip-rm, [data-remove-must-stop]')) {
        const rmBtn = mustChip.querySelector('[data-remove-must-stop]');
        const sid = mustChip.getAttribute('data-must-stop-id') || mustChip.getAttribute('data-station-id') || (rmBtn && rmBtn.getAttribute('data-remove-must-stop')) || '';
        if (sid) {
          ev.preventDefault();
          openStationInfoModal(sid, { context: 'must' });
          return;
        }
      }

      const extLinkEl = targetEl.closest('a.station-ext-link[data-ext-key]');
      if (extLinkEl) {
        const extKey = extLinkEl.getAttribute('data-ext-key') || '';
        if (extKey && typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
          const triggerRole = resolveStationTriggerRole(StationInfoModalState.context);
          Telemetry.track('station_ext_link_click', { ext_key: extKey, trigger_role: triggerRole }, { immediate: true });
          if (StationInfoModalState.stationId && typeof Telemetry.trackStation === 'function') {
            Telemetry.trackStation(
              {
                stationId: StationInfoModalState.stationId,
                lineName: StationInfoModalState.lineName || '',
                metricType: 'ext_link_' + extKey,
              },
              { immediate: true }
            );
          }
        }
        return;
      }

      const amenityBtn = targetEl.closest('[data-station-amenity-toggle]');
      if (amenityBtn) {
        ev.preventDefault();
        const key = amenityBtn.getAttribute('data-station-amenity-toggle') || '';
        if (StationInfoModalState.stationId && key) {
          toggleUserStationAmenity(StationInfoModalState.stationId, key);
          renderStationInfoModalBody();
          syncViewsAfterAmenityChange();
        }
        return;
      }

      const actionBtn = targetEl.closest('[data-station-sheet-action]');
      if (actionBtn) {
        ev.preventDefault();
        const act = actionBtn.getAttribute('data-station-sheet-action') || '';
        const actMap = { 'toggle-must': 'toggle_must', 'journey-hop': 'journey_hop', 'set-origin': 'set_origin', 'go-split-tab': 'go_split_tab' };
        if (actMap[act] && typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
          Telemetry.track('station_sheet_action', { action: actMap[act] });
        }
        const entry = getStationEntryByIdOrName(StationInfoModalState.stationId, StationInfoModalState.stationName);
        if (act === 'toggle-must') {
          if (!entry.id) return;
          const mustIds = typeof getSplitMustStopIds === 'function'
            ? getSplitMustStopIds()
            : (Array.isArray(AppState.splitMustStops)
                ? AppState.splitMustStops.map((x) => (x && typeof x === 'object' ? x.id : x)).filter(Boolean)
                : []);
          if (mustIds.includes(entry.id)) {
            if (typeof removeSplitMustStopStation === 'function') removeSplitMustStopStation(entry.id);
            renderStationInfoModalBody();
            setStationSheetStatus('「' + entry.name + '」を必須途中下車駅から解除しました。', false);
          } else {
            const ok = typeof addSplitMustStopStation === 'function' ? addSplitMustStopStation(entry) : false;
            renderStationInfoModalBody();
            if (ok) {
              const jumpBtn = AppState.currentTab !== 'split'
                ? '<button type="button" class="ekimei-info-btn" data-station-sheet-action="go-split-tab">分割タブを開く →</button>'
                : '';
              setStationSheetStatus('「' + entry.name + '」を分割探索の必須途中下車駅に追加しました。', false, jumpBtn);
            } else {
              const maxMust = (typeof RankingUnlockPolicy !== 'undefined' && typeof RankingUnlockPolicy.getMaxSplitMustStops === 'function')
                ? RankingUnlockPolicy.getMaxSplitMustStops()
                : 3;
              setStationSheetStatus('追加できませんでした（発着駅と重複、または上限' + maxMust + '駅に達しています）。', true);
            }
          }
          return;
        }
        if (act === 'journey-hop') {
          if (!entry.id) return;
          closeStationInfoModal();
          if (typeof appendJourneyHop === 'function') {
            await appendJourneyHop(entry.id, entry.name, {
              lineName: StationInfoModalState.lineName || ''
            });
          }
          return;
        }
        if (act === 'go-split-tab') {
          closeStationInfoModal();
          if (typeof switchTab === 'function') switchTab('split');
          return;
        }
        if (act === 'set-origin') {
          if (!entry.name) return;
          const isSplit = AppState.currentTab === 'split';
          closeStationInfoModal();
          if (isSplit) {
            if (typeof applySplitOriginStation === 'function') {
              await applySplitOriginStation(entry, { routeMapMode: 'render' });
            }
          } else if (typeof applyReachableOriginStation === 'function') {
            await applyReachableOriginStation(entry, { routeMapMode: 'render' });
          }
          return;
        }
      }
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') closeStationInfoModal();
    });
`;
