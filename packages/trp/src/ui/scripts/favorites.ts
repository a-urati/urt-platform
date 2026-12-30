export const FAVORITES_SCRIPT = `
    // =========================================================================
    // お気に入りコレクション＆検索結果ソート定義（共通エンジン利用）
    // =========================================================================
    const SAVED_NEAR_LINES_STORAGE_KEY = 'trp_saved_near_lines_v1';

    // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:FAV_COLLECTIONS_CAP]
    // RankingUnlockPolicy.getMaxSavedLines() は現在0（無制限）。将来のランク別枠拡張スロット。
    const SavedNearLinesFav = createSortableCollection({
      id: 'saved_near_lines',
      storageKey: SAVED_NEAR_LINES_STORAGE_KEY,
      sortModeStorageKey: 'trp_saved_lines_sort_v1',
      defaultSortMode: 'manual',
      getMaxItems: () => RankingUnlockPolicy.getMaxSavedLines(),
      overflowPolicy: 'reject',
      getKey: (ln) => String(ln),
      normalize: (item) => {
        const s = typeof item === 'string' ? item.trim() : '';
        return s || null;
      },
      sortModes: [
        { key: 'manual', label: '手動・登録順', compare: null },
        {
          key: 'capital',
          label: '主要路線順',
          compare: (a, b) => compareByCapitalLineOrder(a, b) || a.localeCompare(b, 'ja')
        },
        { key: 'kana', label: '路線名順', compare: (a, b) => a.localeCompare(b, 'ja') }
      ],
      onChange: (col) => {
        AppState.savedNearLines = col.getItems();
        if (typeof renderSavedNearLinesBar === 'function') renderSavedNearLinesBar();
        if (typeof renderNearCandidatesBar === 'function') renderNearCandidatesBar();
        if (typeof syncNearLineHeaderSelect === 'function') syncNearLineHeaderSelect();
      }
    });
    AppState.savedNearLines = SavedNearLinesFav.getItems();

    function loadSavedNearLines() {
      return SavedNearLinesFav.getItems();
    }
    function isSavedNearLine(lineName) {
      return SavedNearLinesFav.has(lineName);
    }
    function addSavedNearLine(lineName) {
      SavedNearLinesFav.add(lineName);
    }
    function removeSavedNearLine(lineName) {
      SavedNearLinesFav.remove(lineName);
    }
    function toggleSavedNearLine(lineName) {
      SavedNearLinesFav.toggle(lineName);
    }

    // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:PINNED_ORIGINS_CAP]
    // 固定始点駅の上限枠（現行8件）。将来は貢献ランク上昇に応じて 8 → 12 → 20 へ拡張する報酬枠候補。
    // 機能整理で getMaxItems / overflowPolicy: 'reject' / onOverflow の仕組みを削除しないこと。
    const PinnedOriginsFav = createSortableCollection({
      id: 'pinned_origins',
      storageKey: PINNED_ORIGINS_STORAGE_KEY,
      sortModeStorageKey: 'trp_pinned_origins_sort_v1',
      defaultSortMode: 'manual',
      getMaxItems: () => RankingUnlockPolicy.getMaxPinnedOrigins(),
      overflowPolicy: 'reject',
      onOverflow: (info) => {
        if (typeof showPinnedOriginOverflowNotice === 'function') {
          showPinnedOriginOverflowNotice(info.limit);
        }
      },
      getKey: (item) => normalizeStationKey(item.name) || item.id,
      normalize: (raw) => {
        if (!raw || typeof raw !== 'object') return null;
        const name = raw.name ? cleanDisplayStation(raw.name) : '';
        if (!name) return null;
        return { id: raw.id ? String(raw.id) : '', name };
      },
      sortModes: [
        { key: 'manual', label: '手動・登録順', compare: null },
        {
          key: 'usage',
          label: 'よく使う順',
          compare: (a, b, usageMap) => {
            const u = usageMap || loadStationUsage();
            const getOriginCnt = (entry) => {
              const rec = entry && entry.id ? u[entry.id] : null;
              if (!rec) return 0;
              return rec.originCount != null ? Number(rec.originCount || 0) : Number(rec.count || 0);
            };
            const ca = getOriginCnt(a);
            const cb = getOriginCnt(b);
            return (cb - ca) || a.name.localeCompare(b.name, 'ja');
          }
        },
        {
          key: 'kana',
          label: '五十音順',
          compare: (a, b) => {
            const ra = a.id ? StationRegistry.byId.get(a.id) : null;
            const rb = b.id ? StationRegistry.byId.get(b.id) : null;
            const ka = (ra && ra.kana) || a.name;
            const kb = (rb && rb.kana) || b.name;
            return ka.localeCompare(kb, 'ja');
          }
        }
      ],
      onChange: () => {
        if (typeof renderFrequentOriginsChips === 'function') renderFrequentOriginsChips();
      }
    });

    function loadPinnedOrigins() {
      return PinnedOriginsFav.getItems(loadStationUsage());
    }
    function isPinnedOrigin(stationId, stationName) {
      const norm = normalizeStationKey(stationName);
      return PinnedOriginsFav.getRawItems().some(
        (item) => (stationId && item.id === stationId) || (norm && normalizeStationKey(item.name) === norm)
      );
    }
    function togglePinnedOrigin(stationId, stationName) {
      const cleanName = cleanDisplayStation(stationName);
      const norm = normalizeStationKey(cleanName);
      if (!norm) return false;
      const existing = PinnedOriginsFav.getRawItems().find(
        (item) => (stationId && item.id === stationId) || normalizeStationKey(item.name) === norm
      );
      if (existing) {
        PinnedOriginsFav.remove(PinnedOriginsFav.getKey(existing));
        return false;
      }
      return PinnedOriginsFav.add({ id: stationId || '', name: cleanName }, { prepend: true });
    }

    // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:FAV_COLLECTIONS_CAP]
    // RankingUnlockPolicy.getMaxPinnedFares() は現在0（無制限）。将来のランク別枠拡張スロット。
    const PinnedFaresFav = createSortableCollection({
      id: 'pinned_fares',
      storageKey: PINNED_FARES_STORAGE_KEY,
      sortModeStorageKey: 'trp_pinned_fares_sort_v1',
      defaultSortMode: 'fare_asc',
      getMaxItems: () => RankingUnlockPolicy.getMaxPinnedFares(),
      overflowPolicy: 'reject',
      getKey: (f) => String(f),
      normalize: (v) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 100 && n <= 30000 ? n : null;
      },
      sortModes: [
        { key: 'fare_asc', label: '運賃安い順', compare: (a, b) => a - b },
        { key: 'fare_desc', label: '運賃高い順', compare: (a, b) => b - a },
        {
          key: 'count_desc',
          label: '到達駅多い順',
          compare: (a, b, countMap) => {
            const cm = countMap instanceof Map ? countMap : new Map();
            return ((cm.get(b) || 0) - (cm.get(a) || 0)) || (a - b);
          }
        },
        { key: 'manual', label: '手動順', compare: null }
      ],
      onChange: (col) => {
        AppState.pinnedFares = col.getRawItems();
        if (typeof syncPinnedFaresAcrossViews === 'function') syncPinnedFaresAcrossViews();
        if (typeof syncRouteMapZoneSelectPinnedMarks === 'function') syncRouteMapZoneSelectPinnedMarks();
        if (typeof RepeatProgressUI !== 'undefined' && RepeatProgressUI && typeof RepeatProgressUI.renderAll === 'function') RepeatProgressUI.renderAll();
      }
    });
    AppState.pinnedFares = PinnedFaresFav.getRawItems();

    function savePinnedFares() {
      PinnedFaresFav.setAll(AppState.pinnedFares, true);
    }
    function setPinnedFareIncluded(fareVal, include) {
      const n = Number(fareVal);
      if (!Number.isInteger(n) || n <= 0) return;
      if (include) PinnedFaresFav.add(n);
      else PinnedFaresFav.remove(String(n));
    }
    const addPinnedFare = (fareVal) => setPinnedFareIncluded(fareVal, true);
    const removePinnedFare = (fareVal) => setPinnedFareIncluded(fareVal, false);

    // 到達可能駅グループ内のソート
    const ReachableResultsSort = createSortController({
      id: 'reachable_results',
      sortModeStorageKey: 'trp_reachable_sort_v1',
      defaultSortMode: 'line_order',
      sortModes: [
        {
          key: 'line_order',
          label: '路線並び順',
          compare: (a, b, ctx) => {
            const orderMap = ctx && ctx.orderMap;
            const ordA = orderMap && orderMap.has(String(a.station_id)) ? orderMap.get(String(a.station_id)) : 99999;
            const ordB = orderMap && orderMap.has(String(b.station_id)) ? orderMap.get(String(b.station_id)) : 99999;
            if (ordA !== ordB) return ordA - ordB;
            const kmA = a.suica && typeof a.suica.operating_km === 'number' ? a.suica.operating_km : 99999;
            const kmB = b.suica && typeof b.suica.operating_km === 'number' ? b.suica.operating_km : 99999;
            return kmA - kmB;
          }
        },
        {
          key: 'km_asc',
          label: '近い順（営業キロ）',
          compare: (a, b) => {
            const kmA = a.suica && typeof a.suica.operating_km === 'number' ? a.suica.operating_km : 99999;
            const kmB = b.suica && typeof b.suica.operating_km === 'number' ? b.suica.operating_km : 99999;
            return (kmA - kmB) || String(a.station_name || '').localeCompare(String(b.station_name || ''), 'ja');
          }
        },
        {
          key: 'km_desc',
          label: '遠い順（営業キロ）',
          compare: (a, b) => {
            const kmA = a.suica && typeof a.suica.operating_km === 'number' ? a.suica.operating_km : -1;
            const kmB = b.suica && typeof b.suica.operating_km === 'number' ? b.suica.operating_km : -1;
            return (kmB - kmA) || String(a.station_name || '').localeCompare(String(b.station_name || ''), 'ja');
          }
        },
        {
          key: 'kana',
          label: '五十音順',
          compare: (a, b) => {
            const regA = StationRegistry.byId.get(String(a.station_id));
            const regB = StationRegistry.byId.get(String(b.station_id));
            const keyA = (regA && regA.kana) || cleanDisplayStation(a.station_name || '');
            const keyB = (regB && regB.kana) || cleanDisplayStation(b.station_name || '');
            return keyA.localeCompare(keyB, 'ja');
          }
        },
        {
          // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:UNVERIFIED_HUNT_FILTER]
          // 未検定区間・差異報告区間のソート軸。将来は「未検定のみ抽出」ハンター向けフィルタへ発展可能。
          key: 'verified_first',
          label: '確認済優先',
          compare: (a, b) => {
            const rank = (s) => Number(s.discrepancy_reports || 0) > 0 ? 2 : (Number(s.is_verified) === 1 ? 0 : 1);
            const r = rank(a) - rank(b);
            if (r !== 0) return r;
            const kmA = a.suica && typeof a.suica.operating_km === 'number' ? a.suica.operating_km : 99999;
            const kmB = b.suica && typeof b.suica.operating_km === 'number' ? b.suica.operating_km : 99999;
            return kmA - kmB;
          }
        }
      ],
      onChange: () => {
        if (typeof renderReachableResults === 'function') renderReachableResults();
      }
    });

    // 分割ルート候補のソート（節約額／狙い目／乗換数／今の所要ロス／朝昼夜平均ロス）
    function getSplitOverheadMinutes(c) {
      return resolveSplitOverheadMinutes(c, 'current');
    }

    function getSplitAvgOverheadMinutes(c) {
      return resolveSplitOverheadMinutes(c, 'avg_all_day');
    }

    function resolveSplitOverheadMinutes(c, timingField) {
      const toNum = (v) => {
        if (typeof parseNullableFiniteNumber === 'function') return parseNullableFiniteNumber(v);
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
      };
      const stopCount = toNum(c && c.stop_count);
      const allowZero = stopCount === 0;
      const timingVal = toNum(
        c && c.transfer_timing && c.transfer_timing.total_overhead_minutes
          ? c.transfer_timing.total_overhead_minutes[timingField]
          : null
      );
      if (timingVal !== null && (timingVal > 0 || (allowZero && timingVal === 0))) {
        return timingVal;
      }
      const reentry = toNum(c && c.total_reentry_minutes);
      if (reentry !== null && (reentry > 0 || (allowZero && reentry === 0))) {
        return reentry;
      }
      return 999;
    }

    function compareSplitTieBreak(a, b) {
      return (getSplitOverheadMinutes(a) - getSplitOverheadMinutes(b))
        || ((Number(a.detour_km) || 0) - (Number(b.detour_km) || 0))
        || ((Number(a.total_split_fare) || 0) - (Number(b.total_split_fare) || 0));
    }

    const SplitResultsSort = createSortController({
      id: 'split_results',
      sortModeStorageKey: 'trp_split_sort_v1',
      defaultSortMode: 'score',
      sortModes: [
        {
          key: 'score',
          label: 'おすすめ順',
          compare: (a, b) => (b.score - a.score) || (a.total_split_fare - b.total_split_fare) || compareSplitTieBreak(a, b)
        },
        {
          key: 'saving',
          label: '節約額が大きい順',
          compare: (a, b) => (a.effective_net_diff - b.effective_net_diff) || (a.total_split_fare - b.total_split_fare) || compareSplitTieBreak(a, b)
        },
        {
          key: 'total_fare',
          label: '支払運賃が安い順',
          compare: (a, b) => (a.total_split_fare - b.total_split_fare) || (a.effective_net_diff - b.effective_net_diff) || (b.score - a.score) || compareSplitTieBreak(a, b)
        },
        {
          key: 'target_hits',
          label: '狙い目ヒット順',
          compare: (a, b) => (b.target_hits - a.target_hits) || (b.dominant_same_count - a.dominant_same_count) || (b.score - a.score) || compareSplitTieBreak(a, b)
        },
        {
          key: 'detour',
          label: '遠回りが少ない順',
          compare: (a, b) => ((Number(a.detour_km) || 0) - (Number(b.detour_km) || 0)) || (b.score - a.score) || compareSplitTieBreak(a, b)
        },
        {
          key: 'stops',
          label: '乗換が少ない順',
          compare: (a, b) => (a.stop_count - b.stop_count) || (a.total_split_fare - b.total_split_fare) || compareSplitTieBreak(a, b)
        },
        {
          // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:TIMING_DETAIL_SORT]
          // 実時刻表（NTF）やユーザー実測の改札往復時間（reentry_minutes）が加わると高度分析ソートへ拡張可能。
          key: 'current_overhead',
          label: '今の所要ロス短い順',
          compare: (a, b) => (getSplitOverheadMinutes(a) - getSplitOverheadMinutes(b)) || (b.score - a.score) || compareSplitTieBreak(a, b)
        },
        {
          key: 'avg_overhead',
          label: '朝昼夜平均ロス短い順',
          compare: (a, b) => (getSplitAvgOverheadMinutes(a) - getSplitAvgOverheadMinutes(b)) || (b.score - a.score) || compareSplitTieBreak(a, b)
        }
      ],
      onChange: () => {
        if (typeof renderSplitResults === 'function') renderSplitResults();
      }
    });
`;
