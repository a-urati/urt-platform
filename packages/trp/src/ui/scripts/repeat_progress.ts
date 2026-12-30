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
          sortScore = 2500 + Math.min(count, 99) * 10 + (isPinned ? 1 : 0);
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

      function comparePriorityMeta(metaA, metaB) {
        if (!metaA && !metaB) return 0;
        if (!metaA) return 1;
        if (!metaB) return -1;
        if (metaA.tier !== metaB.tier) return metaA.tier - metaB.tier;
        if (metaA.sortScore !== metaB.sortScore) return metaB.sortScore - metaA.sortScore;
        return Number(metaA.fare || 0) - Number(metaB.fare || 0);
      }

      function compareFaresByRepeatPriority(fareA, fareB, opts) {
        const o = opts || {};
        const mk = resolveTargetMonthKey(o.monthKey, o.now);
        const countsMap = o.countsMap || getCounts(mk, o.now);
        const pinnedFares = o.pinnedFares || Array.from(getPinnedFareSet());
        const metaA = getFarePriorityMeta(fareA, { monthKey: mk, now: o.now, countsMap, pinnedFares, addRidesOneWay: o.addRidesOneWayA || o.addRidesOneWay || 0 });
        const metaB = getFarePriorityMeta(fareB, { monthKey: mk, now: o.now, countsMap, pinnedFares, addRidesOneWay: o.addRidesOneWayB || o.addRidesOneWay || 0 });
        return comparePriorityMeta(metaA, metaB);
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
        comparePriorityMeta,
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

    // =========================================================================
    // リピートポイント進捗UI（ヘッダー入口・ミニバー・管理モーダル・引き継ぎ）
    // =========================================================================
    const RepeatProgressUI = (() => {
      let initialized = false;
      let clearArmedMonth = '';
      let clearArmTimer = null;
      let inspectedBackupRaw = '';
      let escBound = false;
      let toastTimer = null;

      function getCurrentMonthKey() {
        return RepeatProgressStore.getMonthKeyJst();
      }

      function getActiveMonthKey() {
        const cur = getCurrentMonthKey();
        if (typeof AppState !== 'undefined' && AppState.repeatActiveMonth) {
          const allowed = [
            cur,
            RepeatProgressStore.shiftMonthKey(cur, -1),
            RepeatProgressStore.shiftMonthKey(cur, -2)
          ];
          if (allowed.includes(AppState.repeatActiveMonth)) return AppState.repeatActiveMonth;
        }
        return cur;
      }

      function setActiveMonthKey(mk) {
        const cur = getCurrentMonthKey();
        if (typeof AppState !== 'undefined') {
          AppState.repeatActiveMonth = mk || cur;
          AppState.repeatPrevEditEnabled = false;
        }
        resetClearArm();
        renderModal();
      }

      function isEditableMonth(mk) {
        const cur = getCurrentMonthKey();
        if (mk === cur) return true;
        return Boolean(typeof AppState !== 'undefined' && AppState.repeatPrevEditEnabled);
      }

      function resetClearArm() {
        clearArmedMonth = '';
        if (clearArmTimer) {
          clearTimeout(clearArmTimer);
          clearArmTimer = null;
        }
      }

      function showStatusMessage(elId, text, kind) {
        const el = document.getElementById(elId);
        if (!el) return;
        if (!text) {
          el.textContent = '';
          el.classList.add('hidden');
          el.classList.remove('ok', 'err');
          return;
        }
        el.textContent = text;
        el.classList.remove('hidden', 'ok', 'err');
        el.classList.add(kind === 'err' ? 'err' : 'ok');
      }

      function renderHeaderBadge() {
        const btn = document.getElementById('btn-open-repeat-modal');
        if (!btn) return;
        const jst = RepeatProgressStore.getJstParts();
        const rows = RepeatProgressStore.getMonthFareRows(jst.monthKey);
        const summary = RepeatProgressStore.estimateMonthSummary(jst.monthKey);
        btn.classList.remove('is-hot', 'is-achieved');

        if (rows.inProgress.length > 0) {
          const top = rows.inProgress[0];
          btn.classList.add('is-hot');
          btn.innerHTML =
            '<span>🔄 ' + jst.month + '月</span>' +
            '<span class="header-repeat-pill">' + top.fare + '円 あと' + top.remainingTo10 + '回</span>';
          btn.setAttribute('title', jst.month + '月の進捗: ' + top.fare + '円が' + top.count + '/10回（タップして管理）');
        } else if (summary.achievedFareCount > 0) {
          btn.classList.add('is-achieved');
          btn.innerHTML =
            '<span>🔄 ' + jst.month + '月</span>' +
            '<span class="header-repeat-pill">達成' + summary.achievedFareCount + '件・+' + summary.estimatedPoints + 'pt</span>';
          btn.setAttribute('title', jst.month + '月のリピートポイント概算 +' + summary.estimatedPoints + 'pt（タップして管理）');
        } else {
          btn.innerHTML =
            '<span>🔄 ' + jst.month + '月進捗</span>' +
            '<span class="header-repeat-pill">記録</span>';
          btn.setAttribute('title', '今月のリピートポイント乗車回数を記録・管理');
        }
      }

      function renderUndoBannerHtml() {
        const undo = typeof AppState !== 'undefined' ? AppState.repeatLastUndo : null;
        if (!undo || !undo.id) return '';
        return (
          '<div class="repeat-undo-banner" role="status" aria-live="polite">' +
            '<span>↩ ' + escapeHtml(undo.summary || '直前の変更') + '</span>' +
            '<button type="button" class="repeat-undo-btn" data-repeat-undo-id="' + escapeHtml(undo.id) + '">元に戻す</button>' +
          '</div>'
        );
      }

      function renderMiniBar() {
        const bar = document.getElementById('repeat-mini-bar');
        if (!bar) return;
        const style = RepeatProgressStore.getUiStyle();
        if (style === 'modal') {
          bar.classList.add('hidden');
          bar.innerHTML = '';
          return;
        }
        bar.classList.remove('hidden');

        const jst = RepeatProgressStore.getJstParts();
        const rows = RepeatProgressStore.getMonthFareRows(jst.monthKey);
        const summary = RepeatProgressStore.estimateMonthSummary(jst.monthKey);
        const topList = rows.all.slice(0, 6);

        let bodyHtml = '';
        if (topList.length === 0) {
          bodyHtml =
            '<div class="repeat-mini-empty">' +
              '<span>今月の乗車回数メモはまだ未登録です（端末内保存・JST毎月1日切替）</span>' +
              '<button type="button" class="repeat-mini-open-btn" data-repeat-open-modal="1">＋ 回数を記録</button>' +
            '</div>';
        } else {
          const chipsHtml = topList.map((m) => {
            const cls = m.status === 'in_progress'
              ? 'is-progress'
              : (m.status === 'achieved' ? 'is-achieved' : 'is-pinned-zero');
            const sub = m.status === 'in_progress'
              ? (m.count + '/10（あと' + m.remainingTo10 + '）')
              : (m.status === 'achieved' ? (m.count + '回 達成') : '固定 0回');
            return (
              '<div class="repeat-mini-chip ' + cls + '">' +
                '<button type="button" class="repeat-mini-chip-main" data-repeat-open-modal="1" title="詳細管理モーダルを開く">' +
                  '<span>' + m.fare + '円</span>' +
                  '<span class="repeat-mini-chip-sub">' + sub + '</span>' +
                '</button>' +
                '<button type="button" class="repeat-mini-plus-btn" data-repeat-quick-add="' + m.fare + '" aria-label="' + m.fare + '円の乗車回数を1回追加">+1</button>' +
              '</div>'
            );
          }).join('');

          bodyHtml =
            '<div class="repeat-mini-head">' +
              '<div class="repeat-mini-title-wrap">' +
                '<span>🔄 ' + jst.month + '月の進捗</span>' +
                '<span class="repeat-mini-meta">残り' + jst.remainingDaysInclusive + '日</span>' +
                (summary.estimatedPoints > 0
                  ? '<span class="repeat-mini-meta is-pts">概算 +' + summary.estimatedPoints + 'pt</span>'
                  : '') +
              '</div>' +
              '<div class="repeat-mini-actions">' +
                '<button type="button" class="repeat-mini-open-btn" data-repeat-open-modal="1">管理・先月</button>' +
              '</div>' +
            '</div>' +
            '<div class="repeat-mini-chips">' + chipsHtml + '</div>';
        }

        bar.innerHTML = bodyHtml + renderUndoBannerHtml();
      }

      function renderFareRowHtml(meta, editable) {
        const pct = Math.min(100, Math.round((meta.count / RepeatProgressStore.TARGET_RIDES) * 100));
        const rowCls = meta.status === 'in_progress'
          ? 'is-progress'
          : (meta.status === 'achieved' ? 'is-achieved' : '');
        const badgeCls = meta.status === 'in_progress'
          ? 'is-progress'
          : (meta.status === 'achieved' ? 'is-achieved' : 'is-zero');
        const badgeText = meta.status === 'in_progress'
          ? (meta.count + ' / 10回（あと' + meta.remainingTo10 + '回）')
          : (meta.status === 'achieved' ? ('🎉 ' + meta.count + '回 達成（10%還元中）') : '0 / 10回（固定中）');
        const ptsText = meta.status === 'achieved'
          ? ('概算 +' + meta.estimatedPoints + 'pt（次+1回で+' + meta.nextBonusPoints + 'pt）')
          : ('10回達成で +' + meta.fare + 'pt');
        const disAttr = editable ? '' : ' disabled';
        const pinCls = meta.isPinned ? ' is-pinned' : '';
        const pinLabel = meta.isPinned ? '📌 固定中' : '📌 固定';

        return (
          '<div class="repeat-fare-row ' + rowCls + '" data-repeat-fare-row="' + meta.fare + '">' +
            '<div class="repeat-fare-row-top">' +
              '<div class="repeat-fare-title">' +
                '<span class="repeat-fare-yen">' + meta.fare + '円</span>' +
                '<span class="repeat-fare-badge ' + badgeCls + '">' + badgeText + '</span>' +
              '</div>' +
              '<button type="button" class="repeat-pin-btn' + pinCls + '" data-repeat-toggle-pin="' + meta.fare + '" aria-pressed="' + (meta.isPinned ? 'true' : 'false') + '">' + pinLabel + '</button>' +
            '</div>' +
            '<div class="repeat-bar-track"><div class="repeat-bar-fill' + (meta.status === 'achieved' ? ' is-achieved' : '') + '" style="width:' + pct + '%;"></div></div>' +
            '<div class="repeat-fare-controls">' +
              '<div class="repeat-step-group">' +
                '<button type="button" class="repeat-step-btn" data-repeat-delta="' + meta.fare + ':-1"' + disAttr + ' aria-label="' + meta.fare + '円を1回減らす">−1</button>' +
                '<input type="number" class="repeat-count-input" min="0" max="999" inputmode="numeric" value="' + meta.count + '" data-repeat-direct-fare="' + meta.fare + '"' + disAttr + ' aria-label="' + meta.fare + '円の乗車回数" />' +
                '<button type="button" class="repeat-step-btn" data-repeat-delta="' + meta.fare + ':1"' + disAttr + ' aria-label="' + meta.fare + '円を1回増やす">+1</button>' +
                '<button type="button" class="repeat-step-btn" data-repeat-delta="' + meta.fare + ':2"' + disAttr + ' aria-label="' + meta.fare + '円を往復2回増やす">+2</button>' +
              '</div>' +
              '<span class="repeat-pts-note">' + ptsText + '</span>' +
            '</div>' +
          '</div>'
        );
      }

      function renderModal() {
        const modal = document.getElementById('repeat-modal');
        if (!modal) return;

        const jst = RepeatProgressStore.getJstParts();
        const curKey = jst.monthKey;
        const activeKey = getActiveMonthKey();
        const editable = isEditableMonth(activeKey);
        const monthList = [
          { key: curKey, tag: '今月' },
          { key: RepeatProgressStore.shiftMonthKey(curKey, -1), tag: '先月' },
          { key: RepeatProgressStore.shiftMonthKey(curKey, -2), tag: '先々月' }
        ];

        const tabsEl = document.getElementById('repeat-month-tabs');
        if (tabsEl) {
          tabsEl.innerHTML = monthList.map((m) => {
            const sum = RepeatProgressStore.estimateMonthSummary(m.key);
            const activeCls = m.key === activeKey ? ' active' : '';
            const sub = sum.totalRides > 0 ? (sum.totalRides + '回 / +' + sum.estimatedPoints + 'pt') : '記録なし';
            return (
              '<button type="button" role="tab" class="repeat-month-tab' + activeCls + '" data-repeat-month="' + m.key + '" aria-selected="' + (m.key === activeKey ? 'true' : 'false') + '">' +
                escapeHtml(RepeatProgressStore.formatMonthLabelJa(m.key)) + '（' + m.tag + '）' +
                '<small>' + sub + '</small>' +
              '</button>'
            );
          }).join('');
        }

        const summary = RepeatProgressStore.estimateMonthSummary(activeKey);
        const summaryEl = document.getElementById('repeat-summary-grid');
        if (summaryEl) {
          const thirdLabel = activeKey === curKey ? '今月の残り日数' : '達成運賃帯';
          const thirdVal = activeKey === curKey
            ? ('残り ' + jst.remainingDaysInclusive + '日')
            : (summary.achievedFareCount + '件');
          summaryEl.innerHTML =
            '<div class="repeat-summary-card"><div class="repeat-summary-label">概算獲得ポイント</div><div class="repeat-summary-val is-primary">+' + summary.estimatedPoints + 'pt</div></div>' +
            '<div class="repeat-summary-card"><div class="repeat-summary-label">記録済み乗車回数</div><div class="repeat-summary-val">' + summary.totalRides + '回</div></div>' +
            '<div class="repeat-summary-card"><div class="repeat-summary-label">' + thirdLabel + '</div><div class="repeat-summary-val">' + thirdVal + '</div></div>';
        }

        const lockBar = document.getElementById('repeat-past-lock-bar');
        const lockChk = document.getElementById('repeat-past-edit-toggle');
        if (lockBar) lockBar.classList.toggle('hidden', activeKey === curKey);
        if (lockChk) lockChk.checked = Boolean(typeof AppState !== 'undefined' && AppState.repeatPrevEditEnabled);

        const undoEl = document.getElementById('repeat-modal-undo-banner');
        if (undoEl) {
          const undo = typeof AppState !== 'undefined' ? AppState.repeatLastUndo : null;
          if (undo && undo.id) {
            undoEl.classList.remove('hidden');
            undoEl.innerHTML =
              '<span>↩ ' + escapeHtml(undo.summary || '直前の変更') + '</span>' +
              '<button type="button" class="repeat-undo-btn" data-repeat-undo-id="' + escapeHtml(undo.id) + '">元に戻す</button>';
          } else {
            undoEl.classList.add('hidden');
            undoEl.innerHTML = '';
          }
        }

        const rows = RepeatProgressStore.getMonthFareRows(activeKey);
        const listEl = document.getElementById('repeat-fare-list-region');
        if (listEl) {
          const sections = [];
          if (rows.inProgress.length > 0) {
            sections.push(
              '<div class="repeat-sec-head"><span>🔥 10回まで追い込み中（' + rows.inProgress.length + '件）</span><span>1〜9回</span></div>' +
              '<div class="repeat-fare-list">' + rows.inProgress.map((m) => renderFareRowHtml(m, editable)).join('') + '</div>'
            );
          }
          if (rows.achieved.length > 0) {
            sections.push(
              '<div class="repeat-sec-head"><span>🎉 10回達成・10%還元中（' + rows.achieved.length + '件）</span><span>10回以上</span></div>' +
              '<div class="repeat-fare-list">' + rows.achieved.map((m) => renderFareRowHtml(m, editable)).join('') + '</div>'
            );
          }
          if (rows.pinnedZero.length > 0) {
            sections.push(
              '<div class="repeat-sec-head"><span>📌 固定中の運賃（今月0回・' + rows.pinnedZero.length + '件）</span><span>+1で開始</span></div>' +
              '<div class="repeat-fare-list">' + rows.pinnedZero.map((m) => renderFareRowHtml(m, editable)).join('') + '</div>'
            );
          }
          if (sections.length === 0) {
            listEl.innerHTML =
              '<div class="repeat-empty-state">' +
                (activeKey === curKey
                  ? 'この月の記録はまだありません。<br>下のフォームからIC運賃を追加するか、よく使う運賃をピン留めして始められます。'
                  : escapeHtml(RepeatProgressStore.formatMonthLabelJa(activeKey)) + 'の記録はありません。') +
              '</div>';
          } else {
            listEl.innerHTML = sections.join('');
          }
        }

        const addBox = document.getElementById('repeat-add-box');
        if (addBox) addBox.classList.toggle('hidden', !editable);

        const curStyle = RepeatProgressStore.getUiStyle();
        modal.querySelectorAll('[data-repeat-style]').forEach((btn) => {
          const isAct = btn.getAttribute('data-repeat-style') === curStyle;
          btn.classList.toggle('active', isAct);
          btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });

        const clearBtn = document.getElementById('btn-repeat-clear-month');
        const clearHint = document.getElementById('repeat-clear-hint');
        const hasAny = summary.totalRides > 0;
        if (clearBtn) {
          clearBtn.disabled = !editable || !hasAny;
          const armed = clearArmedMonth === activeKey;
          clearBtn.classList.toggle('is-armed', armed);
          clearBtn.textContent = armed ? 'もう一度押して確定クリア' : 'この月の記録をクリア';
        }
        if (clearHint) {
          clearHint.textContent = escapeHtml(RepeatProgressStore.formatMonthLabelJa(activeKey)) +
            (hasAny ? 'の乗車回数をリセットできます（クリア後Undo可）' : 'にクリア対象の記録はありません');
        }
      }

      function hideActionToast() {
        if (toastTimer) {
          clearTimeout(toastTimer);
          toastTimer = null;
        }
        const toastEl = document.getElementById('repeat-action-toast');
        if (!toastEl) return;
        toastEl.className = 'repeat-action-toast hidden';
        toastEl.innerHTML = '';
        if (typeof toastEl.setAttribute === 'function') toastEl.setAttribute('data-toast-undo-id', '');
      }

      function showActionToast(message, opts) {
        const o = opts || {};
        if (toastTimer) {
          clearTimeout(toastTimer);
          toastTimer = null;
        }
        const toastEl = document.getElementById('repeat-action-toast');
        if (!toastEl) return;
        const undoId = o.undoId ? String(o.undoId) : '';
        toastEl.className = 'repeat-action-toast' +
          (o.achieved ? ' is-achieved' : '') +
          (o.isWarn ? ' is-warn' : '');
        if (typeof toastEl.setAttribute === 'function') {
          toastEl.setAttribute('data-toast-undo-id', undoId);
        }
        toastEl.innerHTML =
          '<span class="repeat-toast-msg">' + escapeHtml(message) + '</span>' +
          (undoId
            ? '<button type="button" class="repeat-toast-undo-btn" data-repeat-undo-id="' + escapeHtml(undoId) + '">元に戻す</button>'
            : '') +
          '<button type="button" class="repeat-toast-close-btn" data-repeat-toast-close="1" aria-label="閉じる">✕</button>';
        const ms = Number(o.durationMs) > 0 ? Number(o.durationMs) : (undoId ? 7500 : 3500);
        if (typeof setTimeout === 'function') {
          toastTimer = setTimeout(() => {
            toastTimer = null;
            hideActionToast();
          }, ms);
        }
      }

      function syncToastUndoValidity() {
        const toastEl = document.getElementById('repeat-action-toast');
        if (!toastEl || typeof toastEl.getAttribute !== 'function') return;
        const toastUndoId = toastEl.getAttribute('data-toast-undo-id') || '';
        if (!toastUndoId) return;
        const currentUndoId = (typeof AppState !== 'undefined' && AppState && AppState.repeatLastUndo && AppState.repeatLastUndo.id)
          ? String(AppState.repeatLastUndo.id)
          : '';
        if (toastUndoId !== currentUndoId) {
          hideActionToast();
        }
      }

      function recordRouteLegs(legs, multiplier, opts) {
        const o = opts || {};
        const mult = Math.max(1, Math.min(10, Math.trunc(Number(multiplier || 1))));
        const arr = Array.isArray(legs) ? legs : [];
        const eligible = [];
        let skippedNonSuica = 0;
        for (const item of arr) {
          if (item && typeof item === 'object' && item.suica && item.suica.ok === false) {
            skippedNonSuica += 1;
            continue;
          }
          eligible.push(item);
        }
        if (eligible.length === 0) {
          const msg = skippedNonSuica > 0
            ? 'Suica対象区間がないため乗車回数を記録できませんでした'
            : '記録できる運賃区間がありません';
          showActionToast(msg, { isWarn: true });
          return { ok: false, error: 'no_suica_legs', skippedNonSuica, applied: [], totalAdded: 0 };
        }

        const res = RepeatProgressStore.applyLegs(eligible, mult, o);
        if (!res || !res.ok) {
          showActionToast('乗車回数の保存に失敗しました', { isWarn: true });
          return Object.assign({ ok: false, skippedNonSuica }, res || {});
        }

        const dirLabel = mult === 2 ? '往復分を記録' : (mult === 1 ? '片道分を記録' : (mult + '回分を記録'));
        const applied = Array.isArray(res.applied) ? res.applied : [];
        const preview = applied.slice(0, 3).map((a) => a.fare + '円+' + a.delta).join('・') +
          (applied.length > 3 ? (' ほか' + (applied.length - 3) + '件') : '');
        const achieved = applied.filter((a) => a.justAchieved);
        const achText = achieved.length > 0
          ? (' 🎉 ' + achieved.map((a) => a.fare + '円').join('・') + 'が10回達成！')
          : '';
        const skipText = skippedNonSuica > 0
          ? ('（※Suica対象外 ' + skippedNonSuica + '区間は除外）')
          : '';
        showActionToast(dirLabel + '（' + preview + '）' + achText + skipText, {
          undoId: res.undoId,
          achieved: achieved.length > 0
        });
        return Object.assign({}, res, { skippedNonSuica });
      }

      function renderAll() {
        renderHeaderBadge();
        renderMiniBar();
        if (typeof AppState !== 'undefined' && AppState.repeatModalOpen) {
          renderModal();
        }
        syncToastUndoValidity();
      }

      function openModal(opts) {
        const modal = document.getElementById('repeat-modal');
        if (!modal) return;
        const o = opts || {};
        if (typeof AppState !== 'undefined') {
          AppState.repeatModalOpen = true;
          AppState.repeatActiveMonth = o.monthKey || getCurrentMonthKey();
          AppState.repeatPrevEditEnabled = false;
        }
        resetClearArm();
        showStatusMessage('repeat-add-msg', '', 'ok');
        showStatusMessage('repeat-backup-status', '', 'ok');
        modal.classList.remove('hidden');
        if (document.body) document.body.classList.add('trp-sheet-open');
        renderModal();
      }

      function closeModal() {
        const modal = document.getElementById('repeat-modal');
        if (!modal) return;
        if (typeof AppState !== 'undefined') {
          AppState.repeatModalOpen = false;
          AppState.repeatPrevEditEnabled = false;
        }
        resetClearArm();
        modal.classList.add('hidden');
        if (document.body) document.body.classList.remove('trp-sheet-open');
        renderHeaderBadge();
        renderMiniBar();
      }

      function handleAddFare() {
        const fareEl = document.getElementById('repeat-add-fare');
        const cntEl = document.getElementById('repeat-add-count');
        if (!fareEl) return;
        const fareVal = Number(fareEl.value);
        const cntVal = cntEl ? Math.max(1, Math.trunc(Number(cntEl.value || 1))) : 1;
        const mk = getActiveMonthKey();
        if (!isEditableMonth(mk)) {
          showStatusMessage('repeat-add-msg', '過去月を編集するには上のロック解除チェックをONにしてください。', 'err');
          return;
        }
        const res = RepeatProgressStore.addCount(fareVal, cntVal, { monthKey: mk });
        if (!res.ok) {
          showStatusMessage('repeat-add-msg', '100〜30000円の整数IC運賃を入力してください。', 'err');
          return;
        }
        fareEl.value = '';
        if (cntEl) cntEl.value = '1';
        showStatusMessage(
          'repeat-add-msg',
          res.fare + '円を +' + cntVal + '回 記録しました（合計 ' + res.after + '回）' + (res.justAchieved ? ' 🎉 10回達成！' : ''),
          'ok'
        );
      }

      function handleClearMonthClick() {
        const mk = getActiveMonthKey();
        if (!isEditableMonth(mk)) return;
        if (clearArmedMonth !== mk) {
          clearArmedMonth = mk;
          if (clearArmTimer) clearTimeout(clearArmTimer);
          clearArmTimer = setTimeout(() => {
            clearArmedMonth = '';
            renderModal();
          }, 5000);
          renderModal();
          return;
        }
        resetClearArm();
        RepeatProgressStore.clearMonth(mk);
      }

      async function handleExportCopy() {
        const json = RepeatProgressStore.exportBackupJson({ pretty: false });
        const ta = document.getElementById('repeat-backup-textarea');
        if (ta) ta.value = json;
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(json);
            showStatusMessage('repeat-backup-status', '引き継ぎJSONをクリップボードへコピーしました。メモアプリ等へ保存してください。', 'ok');
            return;
          }
        } catch (_) {
          // fallback below
        }
        showStatusMessage('repeat-backup-status', '下のテキスト欄に引き継ぎJSONを出力しました。全選択してコピーしてください。', 'ok');
      }

      function handleExportDownload() {
        const json = RepeatProgressStore.exportBackupJson({ pretty: true });
        const jst = RepeatProgressStore.getJstParts();
        const filename = 'trp-repeat-backup-' + jst.monthKey + '.json';
        try {
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showStatusMessage('repeat-backup-status', filename + ' を保存しました。', 'ok');
        } catch (_) {
          const ta = document.getElementById('repeat-backup-textarea');
          if (ta) ta.value = json;
          showStatusMessage('repeat-backup-status', 'ファイル保存に失敗したため、下のテキスト欄へ出力しました。コピーして保存してください。', 'err');
        }
      }

      function renderBackupPreview(rawText) {
        const previewEl = document.getElementById('repeat-backup-preview');
        const repBtn = document.getElementById('btn-repeat-restore-replace');
        const mrgBtn = document.getElementById('btn-repeat-restore-merge');
        const inspected = RepeatProgressStore.inspectBackupJson(rawText);
        if (!inspected.ok) {
          inspectedBackupRaw = '';
          if (previewEl) {
            previewEl.classList.add('hidden');
            previewEl.innerHTML = '';
          }
          if (repBtn) repBtn.classList.add('hidden');
          if (mrgBtn) mrgBtn.classList.add('hidden');
          showStatusMessage('repeat-backup-status', inspected.error || '読み込めませんでした。', 'err');
          return inspected;
        }
        inspectedBackupRaw = rawText;
        const p = inspected.preview;
        const monthLines = p.months.length > 0
          ? p.months.map((m) => escapeHtml(m.monthLabel) + '：' + m.fareCount + '運賃帯・計' + m.totalRides + '回').join('<br>')
          : '（直近3ヶ月の乗車回数データなし）';
        if (previewEl) {
          previewEl.classList.remove('hidden');
          previewEl.innerHTML =
            '<strong>復元プレビュー（検証OK）</strong><br>' +
            monthLines + '<br>' +
            '固定運賃：' + p.pinnedFaresCount + '件';
        }
        if (repBtn) repBtn.classList.remove('hidden');
        if (mrgBtn) mrgBtn.classList.remove('hidden');
        showStatusMessage('repeat-backup-status', 'データ形式を確認しました。「上書き復元」または「統合」を選んで実行してください。', 'ok');
        return inspected;
      }

      function handleRestore(mode) {
        const ta = document.getElementById('repeat-backup-textarea');
        const raw = inspectedBackupRaw || (ta ? ta.value : '');
        const res = RepeatProgressStore.restoreBackupJson(raw, { mode });
        if (!res.ok) {
          showStatusMessage('repeat-backup-status', res.error || '復元に失敗しました。', 'err');
          return res;
        }
        inspectedBackupRaw = '';
        const previewEl = document.getElementById('repeat-backup-preview');
        const repBtn = document.getElementById('btn-repeat-restore-replace');
        const mrgBtn = document.getElementById('btn-repeat-restore-merge');
        if (previewEl) previewEl.classList.add('hidden');
        if (repBtn) repBtn.classList.add('hidden');
        if (mrgBtn) mrgBtn.classList.add('hidden');
        showStatusMessage(
          'repeat-backup-status',
          mode === 'merge' ? 'バックアップを現在の記録と統合して復元しました。' : 'バックアップを上書き復元しました。',
          'ok'
        );
        renderAll();
        return res;
      }

      function bindEvents() {
        const openBtn = document.getElementById('btn-open-repeat-modal');
        if (openBtn) openBtn.addEventListener('click', () => openModal());

        const miniBar = document.getElementById('repeat-mini-bar');
        if (miniBar) {
          miniBar.addEventListener('click', (e) => {
            const target = e.target;
            if (!target || typeof target.closest !== 'function') return;
            const undoBtn = target.closest('[data-repeat-undo-id]');
            if (undoBtn) {
              RepeatProgressStore.undoLastAction(undoBtn.getAttribute('data-repeat-undo-id'));
              return;
            }
            const quickBtn = target.closest('[data-repeat-quick-add]');
            if (quickBtn) {
              const fare = Number(quickBtn.getAttribute('data-repeat-quick-add'));
              RepeatProgressStore.addCount(fare, 1);
              return;
            }
            const openTrigger = target.closest('[data-repeat-open-modal]');
            if (openTrigger) {
              openModal();
            }
          });
        }

        const modal = document.getElementById('repeat-modal');
        if (modal) {
          modal.addEventListener('click', (e) => {
            if (e.target === modal) {
              closeModal();
              return;
            }
            const target = e.target;
            if (!target || typeof target.closest !== 'function') return;
            if (target.closest('[data-repeat-close]')) {
              closeModal();
              return;
            }
            const monthBtn = target.closest('[data-repeat-month]');
            if (monthBtn) {
              setActiveMonthKey(monthBtn.getAttribute('data-repeat-month'));
              return;
            }
            const undoBtn = target.closest('[data-repeat-undo-id]');
            if (undoBtn) {
              RepeatProgressStore.undoLastAction(undoBtn.getAttribute('data-repeat-undo-id'));
              return;
            }
            const pinBtn = target.closest('[data-repeat-toggle-pin]');
            if (pinBtn) {
              const fare = Number(pinBtn.getAttribute('data-repeat-toggle-pin'));
              RepeatProgressStore.togglePinnedFare(fare);
              return;
            }
            const deltaBtn = target.closest('[data-repeat-delta]');
            if (deltaBtn) {
              const mk = getActiveMonthKey();
              if (!isEditableMonth(mk)) return;
              const raw = String(deltaBtn.getAttribute('data-repeat-delta') || '').split(':');
              const fare = Number(raw[0]);
              const delta = Number(raw[1]);
              RepeatProgressStore.addCount(fare, delta, { monthKey: mk });
              return;
            }
            const styleBtn = target.closest('[data-repeat-style]');
            if (styleBtn) {
              RepeatProgressStore.setUiStyle(styleBtn.getAttribute('data-repeat-style'));
              return;
            }
          });

          modal.addEventListener('change', (e) => {
            const target = e.target;
            if (!target) return;
            if (target.id === 'repeat-past-edit-toggle') {
              if (typeof AppState !== 'undefined') {
                AppState.repeatPrevEditEnabled = Boolean(target.checked);
              }
              renderModal();
              return;
            }
            if (target.hasAttribute && target.hasAttribute('data-repeat-direct-fare')) {
              const mk = getActiveMonthKey();
              if (!isEditableMonth(mk)) return;
              const fare = Number(target.getAttribute('data-repeat-direct-fare'));
              const val = Math.max(0, Math.trunc(Number(target.value || 0)));
              RepeatProgressStore.setCount(fare, val, { monthKey: mk });
            }
          });
        }

        const addBtn = document.getElementById('btn-repeat-add-fare');
        if (addBtn) addBtn.addEventListener('click', handleAddFare);
        const addFareInput = document.getElementById('repeat-add-fare');
        if (addFareInput) {
          addFareInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddFare();
            }
          });
        }

        const clearBtn = document.getElementById('btn-repeat-clear-month');
        if (clearBtn) clearBtn.addEventListener('click', handleClearMonthClick);

        const copyBtn = document.getElementById('btn-repeat-export-copy');
        if (copyBtn) copyBtn.addEventListener('click', () => { handleExportCopy(); });

        const dlBtn = document.getElementById('btn-repeat-export-download');
        if (dlBtn) dlBtn.addEventListener('click', handleExportDownload);

        const fileBtn = document.getElementById('btn-repeat-import-file');
        const fileInput = document.getElementById('repeat-import-file-input');
        if (fileBtn && fileInput) {
          fileBtn.addEventListener('click', () => fileInput.click());
          fileInput.addEventListener('change', () => {
            const file = fileInput.files && fileInput.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              const text = typeof reader.result === 'string' ? reader.result : '';
              const ta = document.getElementById('repeat-backup-textarea');
              if (ta) ta.value = text;
              renderBackupPreview(text);
            };
            reader.readAsText(file);
            fileInput.value = '';
          });
        }

        const inspectBtn = document.getElementById('btn-repeat-inspect-backup');
        if (inspectBtn) {
          inspectBtn.addEventListener('click', () => {
            const ta = document.getElementById('repeat-backup-textarea');
            renderBackupPreview(ta ? ta.value : '');
          });
        }

        const repBtn = document.getElementById('btn-repeat-restore-replace');
        if (repBtn) repBtn.addEventListener('click', () => handleRestore('replace'));

        const mrgBtn = document.getElementById('btn-repeat-restore-merge');
        if (mrgBtn) mrgBtn.addEventListener('click', () => handleRestore('merge'));

        const toastEl = document.getElementById('repeat-action-toast');
        if (toastEl) {
          toastEl.addEventListener('click', (e) => {
            const target = e.target;
            if (!target || typeof target.closest !== 'function') return;
            if (target.closest('[data-repeat-toast-close]')) {
              hideActionToast();
              return;
            }
            const undoBtn = target.closest('[data-repeat-undo-id]');
            if (undoBtn) {
              const uid = undoBtn.getAttribute('data-repeat-undo-id') || '';
              const uRes = RepeatProgressStore.undoLastAction(uid);
              if (uRes && uRes.ok) {
                showActionToast('直前の記録を元に戻しました', { durationMs: 3000 });
              } else {
                hideActionToast();
              }
            }
          });
        }

        if (!escBound && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
          escBound = true;
          document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && typeof AppState !== 'undefined' && AppState.repeatModalOpen) {
              closeModal();
            }
          });
        }
      }

      function init() {
        if (!initialized) {
          initialized = true;
          bindEvents();
          RepeatProgressStore.subscribe(() => {
            renderAll();
            if (typeof syncPinnedFaresAcrossViews === 'function') syncPinnedFaresAcrossViews();
            if (typeof syncRouteMapZoneSelectPinnedMarks === 'function') syncRouteMapZoneSelectPinnedMarks();
            if (typeof refreshLineAdvisorRepeatView === 'function' && typeof AppState !== 'undefined' && AppState.lineAdvisorOpen) {
              refreshLineAdvisorRepeatView();
            }
            if (typeof renderSplitResults === 'function' && typeof AppState !== 'undefined' && AppState.lastSearchMode === 'split' && AppState.lastSplitData) {
              renderSplitResults();
            }
          });
        }
        renderAll();
      }

      return {
        init,
        renderAll,
        renderHeaderBadge,
        renderMiniBar,
        renderModal,
        openModal,
        closeModal,
        setActiveMonthKey,
        renderBackupPreview,
        handleRestore,
        recordRouteLegs,
        showActionToast,
        hideActionToast
      };
    })();
`;

