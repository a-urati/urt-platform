export const REPEAT_PROGRESS_SCRIPT = `
    // =========================================================================
    // リピートポイント乗車回数ストア（端末内保存専用・JST月切替・引き継ぎ対応）
    // ※ ユーザー固有の乗車記録はサーバーへ一切送信・保存しない
    // =========================================================================
    const RepeatProgressStore = (() => {
      const SCHEMA_VERSION = 1;
      const BACKUP_APP_ID = 'trp_repeat_backup';
      const MAX_RETAINED_PAST_MONTHS = 2; // 今月 + 過去2ヶ月 = 計3ヶ月保持
      const MIN_FARE = 100;
      const MAX_FARE = 30000;
      const MAX_COUNT = 999;
      const TARGET_RIDES = 10;
      const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
      const MONTH_KEY_RE = /^\\d{4}-(0[1-9]|1[0-2])$/;
      const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

      let undoSnapshot = null;
      let undoSeq = 0;
      const listeners = new Set();

      function isSafeObjectKey(key) {
        return typeof key === 'string' && key.length > 0 && !FORBIDDEN_KEYS.has(key);
      }

      function normalizeFare(raw) {
        const n = Number(raw);
        if (!Number.isInteger(n) || n < MIN_FARE || n > MAX_FARE) return null;
        return n;
      }

      function normalizeCount(raw) {
        const n = Number(raw);
        if (!Number.isFinite(n)) return 0;
        const i = Math.floor(n);
        if (i <= 0) return 0;
        return i > MAX_COUNT ? MAX_COUNT : i;
      }

      function toValidDate(dateInput) {
        if (dateInput instanceof Date && Number.isFinite(dateInput.getTime())) return dateInput;
        if (typeof dateInput === 'number' || typeof dateInput === 'string') {
          const d = new Date(dateInput);
          if (Number.isFinite(d.getTime())) return d;
        }
        return new Date();
      }

      function getJstParts(dateInput) {
        const base = toValidDate(dateInput);
        const jst = new Date(base.getTime() + JST_OFFSET_MS);
        const year = jst.getUTCFullYear();
        const month = jst.getUTCMonth() + 1;
        const day = jst.getUTCDate();
        const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const monthKey = String(year) + '-' + String(month).padStart(2, '0');
        return {
          year,
          month,
          day,
          daysInMonth,
          remainingDaysInclusive: Math.max(1, daysInMonth - day + 1),
          remainingDaysAfterToday: Math.max(0, daysInMonth - day),
          monthKey
        };
      }

      function getMonthKeyJst(dateInput) {
        return getJstParts(dateInput).monthKey;
      }

      function shiftMonthKey(monthKey, deltaMonths) {
        if (!MONTH_KEY_RE.test(String(monthKey || ''))) return getMonthKeyJst();
        const parts = String(monthKey).split('-');
        const y = Number(parts[0]);
        const m = Number(parts[1]);
        const total = y * 12 + (m - 1) + Number(deltaMonths || 0);
        const ny = Math.floor(total / 12);
        const nm = ((total % 12) + 12) % 12 + 1;
        return String(ny).padStart(4, '0') + '-' + String(nm).padStart(2, '0');
      }

      function getPrevMonthKeyJst(dateInput) {
        return shiftMonthKey(getMonthKeyJst(dateInput), -1);
      }

      function formatMonthLabelJa(monthKey) {
        if (!MONTH_KEY_RE.test(String(monthKey || ''))) return String(monthKey || '');
        const parts = String(monthKey).split('-');
        return Number(parts[0]) + '年' + Number(parts[1]) + '月';
      }

      function monthKeyToIndex(monthKey) {
        if (!MONTH_KEY_RE.test(String(monthKey || ''))) return null;
        const parts = String(monthKey).split('-');
        return Number(parts[0]) * 12 + (Number(parts[1]) - 1);
      }

      function sanitizeCountsMap(rawCounts) {
        const clean = {};
        if (!rawCounts || typeof rawCounts !== 'object' || Array.isArray(rawCounts)) return clean;
        for (const k of Object.keys(rawCounts)) {
          if (!isSafeObjectKey(k)) continue;
          const fare = normalizeFare(k);
          if (fare === null) continue;
          const cnt = normalizeCount(rawCounts[k]);
          if (cnt > 0) clean[String(fare)] = cnt;
        }
        return clean;
      }

      function sanitizeStoreData(raw, nowDate) {
        const curKey = getMonthKeyJst(nowDate);
        const curIdx = monthKeyToIndex(curKey);
        const minIdx = curIdx - MAX_RETAINED_PAST_MONTHS;
        const maxIdx = curIdx + 1; // わずかな端末時刻ズレのみ許容
        const months = {};
        const rawMonths = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.months && typeof raw.months === 'object' && !Array.isArray(raw.months)
          ? raw.months
          : {};
        for (const mk of Object.keys(rawMonths)) {
          if (!isSafeObjectKey(mk) || !MONTH_KEY_RE.test(mk)) continue;
          const idx = monthKeyToIndex(mk);
          if (idx === null || idx < minIdx || idx > maxIdx) continue;
          const entry = rawMonths[mk];
          const counts = sanitizeCountsMap(entry && typeof entry === 'object' ? entry.counts : null);
          if (Object.keys(counts).length === 0) continue;
          months[mk] = {
            counts,
            updatedAt: (entry && typeof entry.updatedAt === 'string' && entry.updatedAt.length <= 40)
              ? entry.updatedAt
              : ''
          };
        }
        return { version: SCHEMA_VERSION, months };
      }

      function loadRaw(nowDate) {
        const parsed = typeof readStorageJson === 'function'
          ? readStorageJson(REPEAT_PROGRESS_STORAGE_KEY, null)
          : null;
        return sanitizeStoreData(parsed, nowDate);
      }

      function saveRaw(data, nowDate) {
        const clean = sanitizeStoreData(data, nowDate);
        const ok = typeof writeStorageJson === 'function'
          ? writeStorageJson(REPEAT_PROGRESS_STORAGE_KEY, clean)
          : false;
        notifyChange(clean);
        return { ok, data: clean };
      }

      function notifyChange(data) {
        listeners.forEach((fn) => {
          try {
            fn(data);
          } catch (_) {
            // noop
          }
        });
      }

      function subscribe(fn) {
        if (typeof fn !== 'function') return () => {};
        listeners.add(fn);
        return () => listeners.delete(fn);
      }

      function resolveTargetMonthKey(monthKey, nowDate) {
        if (monthKey && MONTH_KEY_RE.test(String(monthKey))) return String(monthKey);
        return getMonthKeyJst(nowDate);
      }

      function getPinnedFareSet(overridePinned) {
        const src = Array.isArray(overridePinned)
          ? overridePinned
          : (typeof PinnedFaresFav !== 'undefined' && PinnedFaresFav && typeof PinnedFaresFav.getRawItems === 'function'
              ? PinnedFaresFav.getRawItems()
              : (typeof AppState !== 'undefined' && Array.isArray(AppState.pinnedFares) ? AppState.pinnedFares : []));
        const set = new Set();
        for (const v of src) {
          const f = normalizeFare(v);
          if (f !== null) set.add(f);
        }
        return set;
      }

      function getCounts(monthKey, nowDate) {
        const mk = resolveTargetMonthKey(monthKey, nowDate);
        const store = loadRaw(nowDate);
        const entry = store.months[mk];
        return entry ? Object.assign({}, entry.counts) : {};
      }

      function getCount(fare, monthKey, nowDate) {
        const f = normalizeFare(fare);
        if (f === null) return 0;
        const counts = getCounts(monthKey, nowDate);
        return counts[String(f)] || 0;
      }

      function setCount(fare, nextCount, opts) {
        const o = opts || {};
        const f = normalizeFare(fare);
        if (f === null) return { ok: false, error: 'invalid_fare' };
        const now = toValidDate(o.now);
        const mk = resolveTargetMonthKey(o.monthKey, now);
        const store = loadRaw(now);
        const prevCounts = store.months[mk] ? Object.assign({}, store.months[mk].counts) : {};
        const before = prevCounts[String(f)] || 0;
        const clamped = normalizeCount(nextCount);
        const nextCounts = Object.assign({}, prevCounts);
        if (clamped > 0) nextCounts[String(f)] = clamped;
        else delete nextCounts[String(f)];

        if (Object.keys(nextCounts).length > 0) {
          store.months[mk] = { counts: nextCounts, updatedAt: now.toISOString() };
        } else {
          delete store.months[mk];
        }
        const saved = saveRaw(store, now);
        return {
          ok: saved.ok,
          monthKey: mk,
          fare: f,
          before,
          after: clamped,
          justAchieved: before < TARGET_RIDES && clamped >= TARGET_RIDES
        };
      }

      function addCount(fare, delta, opts) {
        const o = opts || {};
        const f = normalizeFare(fare);
        if (f === null) return { ok: false, error: 'invalid_fare' };
        const d = Math.trunc(Number(delta || 0));
        const cur = getCount(f, o.monthKey, o.now);
        return setCount(f, cur + d, o);
      }

      function clearMonth(monthKey, opts) {
        const o = opts || {};
        const now = toValidDate(o.now);
        const mk = resolveTargetMonthKey(monthKey, now);
        const store = loadRaw(now);
        const prevCounts = store.months[mk] ? Object.assign({}, store.months[mk].counts) : {};
        undoSeq += 1;
        undoSnapshot = {
          id: 'undo_' + undoSeq,
          monthKey: mk,
          prevCounts,
          summary: formatMonthLabelJa(mk) + 'の記録をクリア'
        };
        if (typeof AppState !== 'undefined') AppState.repeatLastUndo = { id: undoSnapshot.id, monthKey: mk, summary: undoSnapshot.summary };
        delete store.months[mk];
        const saved = saveRaw(store, now);
        return { ok: saved.ok, monthKey: mk, undoId: undoSnapshot.id };
      }

      function applyLegs(legs, multiplier, opts) {
        const o = opts || {};
        const mult = Math.max(1, Math.min(10, Math.trunc(Number(multiplier || 1))));
        const arr = Array.isArray(legs) ? legs : [];
        const deltaMap = new Map();
        for (const item of arr) {
          const rawFare = (item && typeof item === 'object') ? item.fare : item;
          const f = normalizeFare(rawFare);
          if (f === null) continue;
          deltaMap.set(f, (deltaMap.get(f) || 0) + mult);
        }
        if (deltaMap.size === 0) return { ok: false, error: 'no_valid_fares', applied: [], totalAdded: 0 };

        const now = toValidDate(o.now);
        const mk = resolveTargetMonthKey(o.monthKey, now);
        const store = loadRaw(now);
        const prevCounts = store.months[mk] ? Object.assign({}, store.months[mk].counts) : {};
        const nextCounts = Object.assign({}, prevCounts);
        const applied = [];
        let totalAdded = 0;

        for (const [f, delta] of deltaMap.entries()) {
          const key = String(f);
          const before = prevCounts[key] || 0;
          const after = normalizeCount(before + delta);
          nextCounts[key] = after;
          totalAdded += (after - before);
          applied.push({
            fare: f,
            delta,
            before,
            after,
            justAchieved: before < TARGET_RIDES && after >= TARGET_RIDES
          });
        }
        applied.sort((a, b) => a.fare - b.fare);

        undoSeq += 1;
        const label = mult === 2 ? '往復分を反映' : (mult === 1 ? '片道分を反映' : (mult + '回分を反映'));
        undoSnapshot = {
          id: 'undo_' + undoSeq,
          monthKey: mk,
          prevCounts,
          summary: label + '（計+' + totalAdded + '回）'
        };
        if (typeof AppState !== 'undefined') {
          AppState.repeatLastUndo = { id: undoSnapshot.id, monthKey: mk, summary: undoSnapshot.summary };
        }

        store.months[mk] = { counts: nextCounts, updatedAt: now.toISOString() };
        const saved = saveRaw(store, now);
        return {
          ok: saved.ok,
          monthKey: mk,
          multiplier: mult,
          applied,
          totalAdded,
          undoId: undoSnapshot.id
        };
      }

      function undoLastAction(expectedUndoId, opts) {
        if (!undoSnapshot) return { ok: false, error: 'nothing_to_undo' };
        if (expectedUndoId && undoSnapshot.id !== expectedUndoId) {
          return { ok: false, error: 'undo_mismatch' };
        }
        const o = opts || {};
        const now = toValidDate(o.now);
        const snap = undoSnapshot;
        const store = loadRaw(now);
        if (Object.keys(snap.prevCounts).length > 0) {
          store.months[snap.monthKey] = { counts: Object.assign({}, snap.prevCounts), updatedAt: now.toISOString() };
        } else {
          delete store.months[snap.monthKey];
        }
        undoSnapshot = null;
        if (typeof AppState !== 'undefined') AppState.repeatLastUndo = null;
        const saved = saveRaw(store, now);
        return { ok: saved.ok, monthKey: snap.monthKey, restoredCounts: snap.prevCounts };
      }

      // リピートポイント概算（同月同一IC運賃 10回で1回分還元、11回目以降は毎回10%還元）
      function estimateFareRepeatPoints(fare, count) {
        const f = normalizeFare(fare);
        const c = normalizeCount(count);
        if (f === null || c < TARGET_RIDES) return 0;
        const extraRides = c - TARGET_RIDES;
        const perExtraRide = Math.floor(f * 0.1);
        return f + extraRides * perExtraRide;
      }

      function estimateMonthSummary(monthKey, nowDate) {
        const mk = resolveTargetMonthKey(monthKey, nowDate);
        const counts = getCounts(mk, nowDate);
        const items = [];
        let totalRides = 0;
        let achievedFareCount = 0;
        let inProgressFareCount = 0;
        let estimatedPoints = 0;

        for (const k of Object.keys(counts)) {
          const fare = normalizeFare(k);
          const count = normalizeCount(counts[k]);
          if (fare === null || count <= 0) continue;
          const pts = estimateFareRepeatPoints(fare, count);
          const achieved = count >= TARGET_RIDES;
          totalRides += count;
          estimatedPoints += pts;
          if (achieved) achievedFareCount += 1;
          else inProgressFareCount += 1;
          items.push({
            fare,
            count,
            achieved,
            remainingTo10: Math.max(0, TARGET_RIDES - count),
            estimatedPoints: pts
          });
        }
        items.sort((a, b) => {
          if (a.achieved !== b.achieved) return a.achieved ? 1 : -1;
          if (!a.achieved) return (a.remainingTo10 - b.remainingTo10) || (a.fare - b.fare);
          return (b.count - a.count) || (a.fare - b.fare);
        });

        return {
          monthKey: mk,
          monthLabel: formatMonthLabelJa(mk),
          totalRides,
          activeFareCount: items.length,
          achievedFareCount,
          inProgressFareCount,
          estimatedPoints,
          items
        };
      }

      // 全画面共通の運賃優先度メタデータ
      // 優先順位: Tier 1(1〜9回 追い込み) > Tier 2(10回以上 達成済・還元中) > Tier 3(ピン留め0回) > Tier 4(未利用)
      function getFarePriorityMeta(fare, opts) {
        const o = opts || {};
        const f = normalizeFare(fare);
        const pinnedSet = getPinnedFareSet(o.pinnedFares);
        if (f === null) {
          return {
            fare: null,
            count: 0,
            isPinned: false,
            status: 'unused',
            tier: 4,
            remainingTo10: TARGET_RIDES,
            estimatedPoints: 0,
            nextBonusPoints: 0,
            reaches10OneWay: false,
            reaches10RoundTrip: false,
            sortScore: 0
          };
        }
        const mk = resolveTargetMonthKey(o.monthKey, o.now);
        const count = o.countsMap && typeof o.countsMap === 'object'
          ? normalizeCount(o.countsMap[String(f)])
          : getCount(f, mk, o.now);
        const isPinned = pinnedSet.has(f);
        const remainingTo10 = Math.max(0, TARGET_RIDES - count);
        const estimatedPoints = estimateFareRepeatPoints(f, count);
        const nextBonusPoints = count < TARGET_RIDES ? f : Math.floor(f * 0.1);
        const addOneWay = Math.max(0, Math.trunc(Number(o.addRidesOneWay || 0)));
        const reaches10OneWay = count > 0 && count < TARGET_RIDES && addOneWay > 0 && (count + addOneWay >= TARGET_RIDES);
        const reaches10RoundTrip = count > 0 && count < TARGET_RIDES && addOneWay > 0 && (count + addOneWay * 2 >= TARGET_RIDES);

        let status = 'unused';
        let tier = 4;
        let sortScore = 0;

        if (count >= 1 && count < TARGET_RIDES) {
          status = 'in_progress';
          tier = 1;
          sortScore = 4000 + count * 40 + (reaches10OneWay ? 300 : (reaches10RoundTrip ? 200 : 0)) + (isPinned ? 15 : 0);
        } else if (count >= TARGET_RIDES) {
          status = 'achieved';
          tier = 2;
          sortScore = 2500 + Math.min(count, 99) * 5 + (isPinned ? 15 : 0);
        } else if (isPinned) {
          status = 'pinned_zero';
          tier = 3;
          sortScore = 1500;
        } else {
          status = 'unused';
          tier = 4;
          sortScore = 0;
        }

        return {
          fare: f,
          count,
          isPinned,
          status,
          tier,
          remainingTo10,
          estimatedPoints,
          nextBonusPoints,
          reaches10OneWay,
          reaches10RoundTrip,
          sortScore
        };
      }

      function compareFaresByRepeatPriority(fareA, fareB, opts) {
        const o = opts || {};
        const mk = resolveTargetMonthKey(o.monthKey, o.now);
        const countsMap = o.countsMap || getCounts(mk, o.now);
        const pinnedFares = o.pinnedFares || Array.from(getPinnedFareSet());
        const metaA = getFarePriorityMeta(fareA, { monthKey: mk, now: o.now, countsMap, pinnedFares, addRidesOneWay: o.addRidesOneWayA || o.addRidesOneWay || 0 });
        const metaB = getFarePriorityMeta(fareB, { monthKey: mk, now: o.now, countsMap, pinnedFares, addRidesOneWay: o.addRidesOneWayB || o.addRidesOneWay || 0 });
        if (metaA.tier !== metaB.tier) return metaA.tier - metaB.tier;
        if (metaA.sortScore !== metaB.sortScore) return metaB.sortScore - metaA.sortScore;
        return Number(fareA || 0) - Number(fareB || 0);
      }

      // モーダル表示用：今月タブは固定運賃(0回)も自動合流、先月タブは実績ありのみ独立保持
      function getMonthFareRows(monthKey, opts) {
        const o = opts || {};
        const now = toValidDate(o.now);
        const curKey = getMonthKeyJst(now);
        const mk = resolveTargetMonthKey(monthKey, now);
        const isCurrentMonth = mk === curKey;
        const counts = getCounts(mk, now);
        const pinnedSet = getPinnedFareSet(o.pinnedFares);
        const fareSet = new Set();

        for (const k of Object.keys(counts)) {
          const f = normalizeFare(k);
          if (f !== null && counts[k] > 0) fareSet.add(f);
        }
        if (isCurrentMonth && o.includePinnedZero !== false) {
          pinnedSet.forEach((f) => fareSet.add(f));
        }

        const inProgress = [];
        const achieved = [];
        const pinnedZero = [];

        fareSet.forEach((f) => {
          const meta = getFarePriorityMeta(f, { monthKey: mk, now, countsMap: counts, pinnedFares: Array.from(pinnedSet) });
          if (meta.status === 'in_progress') inProgress.push(meta);
          else if (meta.status === 'achieved') achieved.push(meta);
          else if (meta.status === 'pinned_zero') pinnedZero.push(meta);
        });

        inProgress.sort((a, b) => (a.remainingTo10 - b.remainingTo10) || (a.fare - b.fare));
        achieved.sort((a, b) => (b.count - a.count) || (a.fare - b.fare));
        pinnedZero.sort((a, b) => a.fare - b.fare);

        return {
          monthKey: mk,
          monthLabel: formatMonthLabelJa(mk),
          isCurrentMonth,
          inProgress,
          achieved,
          pinnedZero,
          all: inProgress.concat(achieved, pinnedZero)
        };
      }

      function togglePinnedFare(fare) {
        const f = normalizeFare(fare);
        if (f === null) return false;
        const pinnedSet = getPinnedFareSet();
        const nextIncluded = !pinnedSet.has(f);
        if (typeof setPinnedFareIncluded === 'function') {
          setPinnedFareIncluded(f, nextIncluded);
        } else if (typeof PinnedFaresFav !== 'undefined' && PinnedFaresFav) {
          if (nextIncluded && typeof PinnedFaresFav.add === 'function') PinnedFaresFav.add(f);
          else if (!nextIncluded && typeof PinnedFaresFav.remove === 'function') PinnedFaresFav.remove(String(f));
        }
        notifyChange(loadRaw());
        return nextIncluded;
      }

      function getUiStyle() {
        if (typeof AppState !== 'undefined' && (AppState.repeatUiStyle === 'bar' || AppState.repeatUiStyle === 'modal')) {
          return AppState.repeatUiStyle;
        }
        return typeof loadRepeatUiStyle === 'function' ? loadRepeatUiStyle() : 'bar';
      }

      function setUiStyle(style) {
        const clean = style === 'modal' ? 'modal' : 'bar';
        if (typeof AppState !== 'undefined') AppState.repeatUiStyle = clean;
        if (typeof saveRepeatUiStyle === 'function') saveRepeatUiStyle(clean);
        notifyChange(loadRaw());
        return clean;
      }

      // 機種変更・バックアップ用JSON書き出し（端末内データのみ・サーバー非保持）
      function exportBackupJson(opts) {
        const o = opts || {};
        const now = toValidDate(o.now);
        const store = loadRaw(now);
        const payload = {
          app: BACKUP_APP_ID,
          schemaVersion: SCHEMA_VERSION,
          exportedAt: now.toISOString(),
          serverStored: false,
          repeatProgress: store,
          pinnedFares: Array.from(getPinnedFareSet()).sort((a, b) => a - b),
          uiStyle: getUiStyle()
        };
        return JSON.stringify(payload, null, o.pretty ? 2 : 0);
      }

      function inspectBackupJson(rawText, opts) {
        const o = opts || {};
        const now = toValidDate(o.now);
        if (typeof rawText !== 'string' || !rawText.trim()) {
          return { ok: false, error: 'バックアップ文字列が空です。' };
        }
        if (rawText.length > 200000) {
          return { ok: false, error: 'データサイズが大きすぎます。' };
        }
        let parsed = null;
        try {
          parsed = JSON.parse(rawText);
        } catch (_) {
          return { ok: false, error: 'JSON形式として読み込めませんでした。コピー漏れがないか確認してください。' };
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return { ok: false, error: 'バックアップデータの形式が不正です。' };
        }
        if (parsed.app !== BACKUP_APP_ID) {
          return { ok: false, error: 'このアプリの引き継ぎデータではありません。' };
        }
        if (parsed.schemaVersion !== SCHEMA_VERSION) {
          return { ok: false, error: '未対応の引き継ぎバージョンです（v' + String(parsed.schemaVersion) + '）。' };
        }
        const normalizedStore = sanitizeStoreData(parsed.repeatProgress, now);
        const rawPinned = Array.isArray(parsed.pinnedFares) ? parsed.pinnedFares : [];
        const pinnedFares = Array.from(new Set(rawPinned.map(normalizeFare).filter((v) => v !== null))).sort((a, b) => a - b);
        const uiStyle = parsed.uiStyle === 'modal' ? 'modal' : (parsed.uiStyle === 'bar' ? 'bar' : null);

        const monthKeys = Object.keys(normalizedStore.months).sort().reverse();
        const monthsPreview = monthKeys.map((mk) => {
          const cnts = normalizedStore.months[mk].counts;
          const fareKeys = Object.keys(cnts);
          const totalRides = fareKeys.reduce((acc, k) => acc + Number(cnts[k] || 0), 0);
          return {
            monthKey: mk,
            monthLabel: formatMonthLabelJa(mk),
            fareCount: fareKeys.length,
            totalRides
          };
        });

        return {
          ok: true,
          preview: {
            exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
            months: monthsPreview,
            pinnedFaresCount: pinnedFares.length,
            uiStyle
          },
          normalized: {
            repeatProgress: normalizedStore,
            pinnedFares,
            uiStyle
          }
        };
      }

      function restoreBackupJson(rawText, opts) {
        const o = opts || {};
        const now = toValidDate(o.now);
        const inspected = inspectBackupJson(rawText, { now });
        if (!inspected.ok) return inspected;

        const mode = o.mode === 'merge' ? 'merge' : 'replace';
        const includePinned = o.includePinned !== false;
        const includeStyle = o.includeStyle !== false;
        const incoming = inspected.normalized;

        let nextStore = null;
        if (mode === 'merge') {
          const current = loadRaw(now);
          const mergedMonths = {};
          const allKeys = new Set(Object.keys(current.months).concat(Object.keys(incoming.repeatProgress.months)));
          allKeys.forEach((mk) => {
            const curCounts = current.months[mk] ? current.months[mk].counts : {};
            const incCounts = incoming.repeatProgress.months[mk] ? incoming.repeatProgress.months[mk].counts : {};
            const outCounts = Object.assign({}, curCounts);
            for (const k of Object.keys(incCounts)) {
              outCounts[k] = Math.max(Number(outCounts[k] || 0), Number(incCounts[k] || 0));
            }
            if (Object.keys(outCounts).length > 0) {
              mergedMonths[mk] = { counts: outCounts, updatedAt: now.toISOString() };
            }
          });
          nextStore = { version: SCHEMA_VERSION, months: mergedMonths };
        } else {
          nextStore = incoming.repeatProgress;
        }

        const saved = saveRaw(nextStore, now);
        if (includePinned && typeof PinnedFaresFav !== 'undefined' && PinnedFaresFav && typeof PinnedFaresFav.setAll === 'function') {
          if (mode === 'merge') {
            const mergedPinned = Array.from(new Set(Array.from(getPinnedFareSet()).concat(incoming.pinnedFares))).sort((a, b) => a - b);
            PinnedFaresFav.setAll(mergedPinned, true);
          } else {
            PinnedFaresFav.setAll(incoming.pinnedFares, true);
          }
        }
        if (includeStyle && incoming.uiStyle) {
          setUiStyle(incoming.uiStyle);
        }

        return {
          ok: saved.ok,
          mode,
          preview: inspected.preview
        };
      }

      return {
        SCHEMA_VERSION,
        TARGET_RIDES,
        getJstParts,
        getMonthKeyJst,
        getPrevMonthKeyJst,
        shiftMonthKey,
        formatMonthLabelJa,
        getCounts,
        getCount,
        setCount,
        addCount,
        clearMonth,
        applyLegs,
        undoLastAction,
        estimateFareRepeatPoints,
        estimateMonthSummary,
        getFarePriorityMeta,
        compareFaresByRepeatPriority,
        getMonthFareRows,
        togglePinnedFare,
        getUiStyle,
        setUiStyle,
        exportBackupJson,
        inspectBackupJson,
        restoreBackupJson,
        subscribe
      };
    })();
`;
