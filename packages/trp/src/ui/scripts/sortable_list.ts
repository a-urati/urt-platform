export const SORTABLE_LIST_SCRIPT = `
    // =========================================================================
    // 共通ソート＆お気に入り並び替えエンジン（全機能で単一の実装を共有）
    // =========================================================================
    function createSortController(config) {
      const storageKey = config.sortModeStorageKey || '';
      const modes = Array.isArray(config.sortModes) ? config.sortModes : [];
      const fallbackMode = config.defaultSortMode || (modes[0] ? modes[0].key : 'default');
      const isValidMode = (m) => modes.some((x) => x.key === m);

      let currentMode = fallbackMode;
      if (storageKey) {
        const saved = readStorage(storageKey, '');
        if (saved && isValidMode(saved)) currentMode = saved;
      }

      const api = {
        id: config.id || 'sort',
        getSortModes: () => modes.slice(),
        getSortMode: () => currentMode,
        setSortMode: (modeKey, silent) => {
          if (!isValidMode(modeKey)) return;
          if (currentMode === modeKey) return;
          currentMode = modeKey;
          if (storageKey) writeStorage(storageKey, modeKey);
          if (!silent && typeof Telemetry !== 'undefined' && Telemetry && typeof Telemetry.track === 'function') {
            const scope = config.id === 'reachable_results' ? 'reachable' : (config.id === 'split_results' ? 'split' : '');
            if (scope) Telemetry.track('sort_change', { scope, sort_key: modeKey });
          }
          if (!silent && typeof config.onChange === 'function') config.onChange(api);
        },
        sortArray: (arr, ctx) => {
          const list = Array.isArray(arr) ? arr.slice() : [];
          const def = modes.find((x) => x.key === currentMode) || modes[0];
          if (!def || typeof def.compare !== 'function') return list;
          return list.sort((a, b) => def.compare(a, b, ctx));
        }
      };
      return api;
    }

    function createSortableCollection(config) {
      const storageKey = config.storageKey;
      const sortModeStorageKey = config.sortModeStorageKey || '';
      const getKey = config.getKey || ((item) => String(item));
      const normalize = config.normalize || ((item) => item);
      // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:COLLECTION_CAP_ENGINE]
      // getMaxItems / overflowPolicy('reject'|'evict_tail') / onOverflow により、
      // 将来のランク別枠拡張を共通エンジン側で一括制御できるよう設計済み。削除しないこと。
      const resolveMaxItems = () => {
        const raw = typeof config.getMaxItems === 'function' ? config.getMaxItems() : config.maxItems;
        return typeof raw === 'number' && raw > 0 ? Math.floor(raw) : 0;
      };
      const overflowPolicy = config.overflowPolicy === 'reject' ? 'reject' : 'evict_tail';
      const modes = Array.isArray(config.sortModes) ? config.sortModes : [{ key: 'manual', label: '登録・手動順', compare: null }];
      const defaultSortMode = config.defaultSortMode || (modes[0] ? modes[0].key : 'manual');
      const isValidMode = (m) => modes.some((x) => x.key === m);

      const dedupeClean = (rawList) => {
        const seen = new Set();
        const out = [];
        for (const raw of (Array.isArray(rawList) ? rawList : [])) {
          const item = normalize(raw);
          if (item == null) continue;
          const k = getKey(item);
          if (!k || seen.has(k)) continue;
          seen.add(k);
          out.push(item);
          const lim = resolveMaxItems();
          if (lim > 0 && out.length >= lim) break;
        }
        return out;
      };

      let items = dedupeClean(readStorageJson(storageKey, []));
      let sortMode = defaultSortMode;
      if (sortModeStorageKey) {
        const saved = readStorage(sortModeStorageKey, '');
        if (saved && isValidMode(saved)) sortMode = saved;
      }
      let reordering = false;

      const persistAndNotify = (silent) => {
        writeStorageJson(storageKey, items);
        if (!silent && typeof config.onChange === 'function') config.onChange(api);
      };

      const api = {
        id: config.id || storageKey,
        getRawItems: () => items.slice(),
        getItems: (ctx) => {
          const def = modes.find((x) => x.key === sortMode);
          if (!def || typeof def.compare !== 'function') return items.slice();
          return items.slice().sort((a, b) => def.compare(a, b, ctx));
        },
        getKey,
        has: (key) => {
          const k = String(key || '');
          return Boolean(k && items.some((it) => getKey(it) === k));
        },
        setAll: (nextList, silent) => {
          items = dedupeClean(nextList);
          persistAndNotify(silent);
        },
        add: (rawItem, opts) => {
          const item = normalize(rawItem);
          if (item == null) return false;
          const k = getKey(item);
          if (!k || items.some((it) => getKey(it) === k)) return false;
          const lim = resolveMaxItems();
          if (lim > 0 && items.length >= lim && overflowPolicy === 'reject') {
            if (typeof config.onOverflow === 'function') {
              config.onOverflow({ id: config.id || storageKey, limit: lim, item });
            }
            return false;
          }
          const prepend = Boolean(opts && opts.prepend);
          const next = prepend ? [item].concat(items) : items.concat([item]);
          items = lim > 0 ? next.slice(0, lim) : next;
          persistAndNotify(Boolean(opts && opts.silent));
          return true;
        },
        remove: (key, silent) => {
          const k = String(key || '');
          if (!k) return false;
          const next = items.filter((it) => getKey(it) !== k);
          if (next.length === items.length) return false;
          items = next;
          persistAndNotify(silent);
          return true;
        },
        toggle: (rawItem, opts) => {
          const item = normalize(rawItem);
          if (item == null) return false;
          const k = getKey(item);
          if (!k) return false;
          if (api.has(k)) {
            api.remove(k, Boolean(opts && opts.silent));
            return false;
          }
          api.add(item, opts);
          return true;
        },
        move: (fromIdx, toIdx, ctx) => {
          const viewList = api.getItems(ctx);
          if (fromIdx < 0 || fromIdx >= viewList.length || toIdx < 0 || toIdx >= viewList.length || fromIdx === toIdx) return;
          const next = viewList.slice();
          const moved = next.splice(fromIdx, 1)[0];
          next.splice(toIdx, 0, moved);
          items = next;
          if (sortMode !== 'manual' && isValidMode('manual')) {
            sortMode = 'manual';
            if (sortModeStorageKey) writeStorage(sortModeStorageKey, 'manual');
          }
          persistAndNotify(false);
        },
        moveByKey: (fromKey, toKey, ctx) => {
          const viewList = api.getItems(ctx);
          const fromIdx = viewList.findIndex((it) => getKey(it) === String(fromKey));
          const toIdx = viewList.findIndex((it) => getKey(it) === String(toKey));
          if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
            api.move(fromIdx, toIdx, ctx);
          }
        },
        moveStepByKey: (key, delta, ctx) => {
          const viewList = api.getItems(ctx);
          const idx = viewList.findIndex((it) => getKey(it) === String(key));
          if (idx < 0) return;
          const target = idx + delta;
          if (target < 0 || target >= viewList.length) return;
          api.move(idx, target, ctx);
        },
        getSortModes: () => modes.slice(),
        getSortMode: () => sortMode,
        setSortMode: (modeKey, silent) => {
          if (!isValidMode(modeKey)) return;
          if (sortMode === modeKey) return;
          sortMode = modeKey;
          if (sortModeStorageKey) writeStorage(sortModeStorageKey, modeKey);
          if (!silent && typeof config.onChange === 'function') config.onChange(api);
        },
        getMaxItems: () => resolveMaxItems(),
        isAtLimit: () => {
          const lim = resolveMaxItems();
          return lim > 0 && items.length >= lim;
        },
        isReordering: () => reordering,
        setReordering: (flag, opts) => {
          const next = Boolean(flag);
          const silent = typeof opts === 'boolean' ? opts : Boolean(opts && opts.silent);
          const ctx = (opts && typeof opts === 'object') ? opts.ctx : undefined;
          if (reordering === next) return;
          reordering = next;
          if (reordering && sortMode !== 'manual' && isValidMode('manual')) {
            items = api.getItems(ctx);
            sortMode = 'manual';
            if (sortModeStorageKey) writeStorage(sortModeStorageKey, 'manual');
            writeStorageJson(storageKey, items);
          }
          if (!silent && typeof config.onChange === 'function') config.onChange(api);
        }
      };
      return api;
    }

    const SortableUI = {
      supportsPointerDrag() {
        try {
          if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
            return false;
          }
        } catch (_) {}
        return true;
      },
      renderSortSelectHtml(controller, opts) {
        const modes = controller.getSortModes();
        if (!modes || modes.length <= 1) return '';
        const cur = controller.getSortMode();
        const aria = (opts && opts.ariaLabel) || '並び順';
        const attr = 'data-trp-sort-ctrl="' + escapeHtml(controller.id) + '"';
        return '<select class="trp-sort-select" ' + attr + ' aria-label="' + escapeHtml(aria) + '">' +
          modes.map((m) =>
            '<option value="' + escapeHtml(m.key) + '"' + (m.key === cur ? ' selected' : '') + '>' +
              escapeHtml(m.label) +
            '</option>'
          ).join('') +
        '</select>';
      },
      renderReorderToggleHtml(collection, opts) {
        const count = collection.getRawItems().length;
        if (count < 2) return '';
        const active = collection.isReordering();
        const label = active ? ((opts && opts.doneLabel) || '✓ 完了') : ((opts && opts.idleLabel) || '↕ 並び替え');
        return '<button type="button" class="trp-reorder-toggle' + (active ? ' active' : '') +
          '" data-trp-reorder-toggle="' + escapeHtml(collection.id) + '">' + escapeHtml(label) + '</button>';
      },
      renderItemMoveControlsHtml(collection, key, idx, total) {
        if (!collection.isReordering()) return '';
        return '<span class="trp-move-btns">' +
          '<button type="button" class="trp-move-btn" data-trp-move-dir="-1" data-trp-move-key="' + escapeHtml(key) + '"' +
            (idx <= 0 ? ' disabled' : '') + ' title="前へ移動" aria-label="前へ移動">◀</button>' +
          '<button type="button" class="trp-move-btn" data-trp-move-dir="1" data-trp-move-key="' + escapeHtml(key) + '"' +
            (idx >= total - 1 ? ' disabled' : '') + ' title="後ろへ移動" aria-label="後ろへ移動">▶</button>' +
        '</span>';
      },
      bindSortSelect(container, controller) {
        if (!container) return;
        const sel = container.querySelector('[data-trp-sort-ctrl="' + controller.id + '"]');
        if (!sel) return;
        sel.addEventListener('change', () => {
          controller.setSortMode(sel.value);
        });
      },
      bindReorderToggle(container, collection, ctxOrGetter) {
        if (!container) return;
        const btn = container.querySelector('[data-trp-reorder-toggle="' + collection.id + '"]');
        if (!btn) return;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const ctx = typeof ctxOrGetter === 'function' ? ctxOrGetter() : ctxOrGetter;
          collection.setReordering(!collection.isReordering(), { ctx });
        });
      },
      attachReorderHandlers(listEl, collection, ctx) {
        if (!listEl) return;
        listEl.classList.add('trp-reorder-list');
        const active = collection.isReordering();
        listEl.classList.toggle('is-reordering', active);
        if (!active) return;

        listEl.querySelectorAll('[data-trp-move-dir]').forEach((btn) => {
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const key = btn.getAttribute('data-trp-move-key') || '';
            const dir = Number(btn.getAttribute('data-trp-move-dir') || 0);
            if (key && dir) collection.moveStepByKey(key, dir, ctx);
          });
        });

        if (!SortableUI.supportsPointerDrag()) return;
        let dragKey = '';
        listEl.querySelectorAll('[data-sortable-key]').forEach((el) => {
          el.setAttribute('draggable', 'true');
          el.addEventListener('dragstart', (ev) => {
            dragKey = el.getAttribute('data-sortable-key') || '';
            el.classList.add('is-dragging');
            if (ev.dataTransfer) {
              ev.dataTransfer.effectAllowed = 'move';
              try { ev.dataTransfer.setData('text/plain', dragKey); } catch (_) {}
            }
          });
          el.addEventListener('dragend', () => {
            el.classList.remove('is-dragging');
            listEl.querySelectorAll('.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
            dragKey = '';
          });
          el.addEventListener('dragover', (ev) => {
            if (!dragKey) return;
            ev.preventDefault();
            if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
            el.classList.add('is-drop-target');
          });
          el.addEventListener('dragleave', () => {
            el.classList.remove('is-drop-target');
          });
          el.addEventListener('drop', (ev) => {
            ev.preventDefault();
            el.classList.remove('is-drop-target');
            const toKey = el.getAttribute('data-sortable-key') || '';
            const fromKey = dragKey || (ev.dataTransfer ? ev.dataTransfer.getData('text/plain') : '');
            if (fromKey && toKey && fromKey !== toKey) {
              collection.moveByKey(fromKey, toKey, ctx);
            }
          });
        });
      }
    };
`;
