export const TELEMETRY_SCRIPT = `
    // 匿名テレメトリ共通モジュール（2テーブル分離送信・オプトアウト・開発者除外対応）
    // 重要制約: trp_telemetry_anon_id_v1 は trp_fare_reports.anon_uid と絶対に共有しない。
    const Telemetry = (function initTelemetryModule() {
      const ANON_ID_KEY = 'trp_telemetry_anon_id_v1';
      const OPTOUT_KEY = 'trp_telemetry_optout_v1';
      const ATTRIB_KEY = 'trp_telemetry_attrib_v1';
      const SESSION_ID_KEY = 'trp_telemetry_sid_v1';
      const SESSION_SEQ_KEY = 'trp_telemetry_seq_v1';
      const SESSION_NOTRACK_KEY = 'trp_telemetry_notrack_session_v1';
      const ADMIN_SESSION_KEY = 'trp_admin_token';

      const FLUSH_DELAY_MS = 2500;
      const MAX_QUEUE_LEN = 12;

      let initialized = false;
      let memoryAnonId = '';
      let memorySessionId = '';
      let memorySeqNo = 0;
      let memoryOptOut = false;
      let memorySessionNotrack = false;
      let memoryAttrib = null;
      let flushTimer = null;
      let eventQueue = [];
      let stationQueue = [];

      function safeSessionGet(key) {
        try {
          if (typeof sessionStorage !== 'undefined' && sessionStorage) {
            return sessionStorage.getItem(key);
          }
        } catch (e) {}
        return null;
      }

      function safeSessionSet(key, val) {
        try {
          if (typeof sessionStorage !== 'undefined' && sessionStorage) {
            sessionStorage.setItem(key, String(val));
            return true;
          }
        } catch (e) {}
        return false;
      }

      function safeSessionRemove(key) {
        try {
          if (typeof sessionStorage !== 'undefined' && sessionStorage) {
            sessionStorage.removeItem(key);
          }
        } catch (e) {}
      }

      function generateUuidV4() {
        if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') {
          return crypto.randomUUID().toLowerCase();
        }
        const bytes = new Uint8Array(16);
        if (typeof crypto !== 'undefined' && crypto && typeof crypto.getRandomValues === 'function') {
          crypto.getRandomValues(bytes);
        } else {
          for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
        }
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        return (
          hex.slice(0, 8) + '-' +
          hex.slice(8, 12) + '-' +
          hex.slice(12, 16) + '-' +
          hex.slice(16, 20) + '-' +
          hex.slice(20)
        );
      }

      function generateSessionId() {
        const rand = generateUuidV4().replace(/-/g, '').slice(0, 16);
        return 's_' + rand;
      }

      function isUuidV4(s) {
        return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
      }

      function getOrCreateAnonId() {
        const stored = typeof readStorage === 'function' ? readStorage(ANON_ID_KEY, '') : '';
        if (isUuidV4(stored)) {
          memoryAnonId = stored.toLowerCase();
          return { id: memoryAnonId, isReturning: true };
        }
        if (isUuidV4(memoryAnonId)) {
          return { id: memoryAnonId, isReturning: false };
        }
        const fresh = generateUuidV4();
        memoryAnonId = fresh;
        if (typeof writeStorage === 'function') writeStorage(ANON_ID_KEY, fresh);
        return { id: fresh, isReturning: false };
      }

      function getOrCreateSessionId() {
        const existing = safeSessionGet(SESSION_ID_KEY);
        if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
          memorySessionId = existing;
          return existing;
        }
        if (memorySessionId) return memorySessionId;
        const fresh = generateSessionId();
        memorySessionId = fresh;
        safeSessionSet(SESSION_ID_KEY, fresh);
        return fresh;
      }

      function nextSeqNo() {
        const stored = Number(safeSessionGet(SESSION_SEQ_KEY));
        const base = Number.isFinite(stored) && stored >= 0 ? Math.max(Math.trunc(stored), memorySeqNo) : memorySeqNo;
        const next = base + 1;
        memorySeqNo = next;
        safeSessionSet(SESSION_SEQ_KEY, String(next));
        return next;
      }

      function isLocalHost() {
        try {
          const h = (typeof window !== 'undefined' && window.location && window.location.hostname) ? window.location.hostname : '';
          return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
        } catch (e) {
          return false;
        }
      }

      function getActiveAdminToken() {
        const t = safeSessionGet(ADMIN_SESSION_KEY);
        return t ? t.trim() : '';
      }

      function isSessionNotrack() {
        return memorySessionNotrack || safeSessionGet(SESSION_NOTRACK_KEY) === '1';
      }

      function isPersistentOptOut() {
        if (memoryOptOut) return true;
        if (typeof readStorage === 'function') {
          return readStorage(OPTOUT_KEY, '0') === '1';
        }
        return false;
      }

      function getTrackingSkipReason() {
        if (isPersistentOptOut()) return 'optout';
        if (isSessionNotrack()) return 'notrack_url';
        if (getActiveAdminToken()) return 'admin_session';
        if (isLocalHost()) return 'localhost';
        return '';
      }

      function isEnabled() {
        return getTrackingSkipReason() === '';
      }

      function captureNotrackQueryAndCleanUrl() {
        if (typeof window === 'undefined' || !window.location) return;
        try {
          const url = new URL(window.location.href);
          const nt = url.searchParams.get('notrack') || url.searchParams.get('trp_notrack');
          if (nt === '1' || nt === 'true') {
            memorySessionNotrack = true;
            safeSessionSet(SESSION_NOTRACK_KEY, '1');
            url.searchParams.delete('notrack');
            url.searchParams.delete('trp_notrack');
            if (window.history && typeof window.history.replaceState === 'function') {
              const cleaned = url.pathname + (url.searchParams.toString() ? ('?' + url.searchParams.toString()) : '') + url.hash;
              window.history.replaceState(null, '', cleaned);
            }
          } else if (nt === '0' || nt === 'false') {
            memorySessionNotrack = false;
            safeSessionRemove(SESSION_NOTRACK_KEY);
            url.searchParams.delete('notrack');
            url.searchParams.delete('trp_notrack');
            if (window.history && typeof window.history.replaceState === 'function') {
              const cleaned = url.pathname + (url.searchParams.toString() ? ('?' + url.searchParams.toString()) : '') + url.hash;
              window.history.replaceState(null, '', cleaned);
            }
          }
        } catch (e) {}
      }

      function cleanUtmValue(raw) {
        if (typeof raw !== 'string') return null;
        const s = raw.trim().toLowerCase();
        if (!s || !/^[a-z0-9._-]{1,64}$/.test(s)) return null;
        if (/^(?:st_|jre_|odpt[.])/i.test(s)) return null;
        return s;
      }

      function cleanRefDomain(rawRef) {
        if (typeof rawRef !== 'string' || !rawRef.trim()) return null;
        try {
          const u = new URL(rawRef);
          const host = (u.hostname || '').toLowerCase();
          if (!host || !host.includes('.')) return null;
          if (host === 'app.urt-lab.net' || host === 'localhost' || host === '127.0.0.1') return null;
          return host;
        } catch (e) {
          return null;
        }
      }

      function getFirstTouchAttribution() {
        if (memoryAttrib) return memoryAttrib;
        const saved = typeof readStorageJson === 'function' ? readStorageJson(ATTRIB_KEY, null) : null;
        if (saved && typeof saved === 'object') {
          memoryAttrib = {
            utm_source: cleanUtmValue(saved.utm_source),
            utm_campaign: cleanUtmValue(saved.utm_campaign),
            utm_content: cleanUtmValue(saved.utm_content),
            referrer_domain: saved.referrer_domain || null,
          };
          return memoryAttrib;
        }

        let utmSource = null;
        let utmCampaign = null;
        let utmContent = null;
        let refDomain = null;
        try {
          if (typeof window !== 'undefined' && window.location) {
            const params = new URLSearchParams(window.location.search || '');
            utmSource = cleanUtmValue(params.get('utm_source'));
            utmCampaign = cleanUtmValue(params.get('utm_campaign'));
            utmContent = cleanUtmValue(params.get('utm_content'));
          }
          if (typeof document !== 'undefined' && document.referrer) {
            refDomain = cleanRefDomain(document.referrer);
          }
        } catch (e) {}

        memoryAttrib = {
          utm_source: utmSource,
          utm_campaign: utmCampaign,
          utm_content: utmContent,
          referrer_domain: refDomain,
        };
        if (typeof writeStorageJson === 'function') {
          writeStorageJson(ATTRIB_KEY, memoryAttrib);
        }
        return memoryAttrib;
      }

      function getMonthlyRidesBand() {
        try {
          if (typeof getMonthlyFareCounts === 'function') {
            const counts = getMonthlyFareCounts();
            if (counts && typeof counts === 'object') {
              let maxCnt = 0;
              for (const v of Object.values(counts)) {
                const n = Number(v);
                if (Number.isFinite(n) && n > maxCnt) maxCnt = n;
              }
              if (maxCnt >= 10) return '10_plus';
              if (maxCnt >= 7) return '7_9_reach';
              if (maxCnt >= 4) return '4_6';
              if (maxCnt >= 1) return '1_3';
            }
          }
        } catch (e) {}
        return 'none';
      }

      function toFareBand(fareYen) {
        const n = Number(fareYen);
        if (!Number.isFinite(n) || n <= 0) return 'none';
        if (n < 200) return 'u200';
        if (n < 400) return '200_399';
        if (n < 600) return '400_599';
        if (n < 1000) return '600_999';
        return '1000_plus';
      }

      function toDetourKmBand(km) {
        const n = Number(km);
        if (!Number.isFinite(n) || n < 0) return 'unknown';
        if (n < 0.1) return '0';
        if (n < 2) return 'lt2';
        if (n < 5) return '2_5';
        if (n < 10) return '5_10';
        return '10_plus';
      }

      function postJsonPayload(payload, immediate, extraHeaders) {
        const endpoint = typeof apiUrl === 'function' ? apiUrl('/api/telemetry') : '/api/telemetry';
        const body = JSON.stringify(payload);
        const headers = Object.assign({ 'Content-Type': 'application/json' }, extraHeaders || {});

        if (typeof fetch === 'function') {
          try {
            return fetch(endpoint, {
              method: 'POST',
              headers,
              body,
              keepalive: Boolean(immediate),
              credentials: 'same-origin',
            }).catch(() => null);
          } catch (e) {}
        }

        if (immediate && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
          try {
            const blob = new Blob([body], { type: 'application/json' });
            navigator.sendBeacon(endpoint, blob);
          } catch (e) {}
        }
        return Promise.resolve(null);
      }

      function scheduleFlush() {
        if (flushTimer) return;
        flushTimer = setTimeout(() => {
          flushTimer = null;
          flush(false);
        }, FLUSH_DELAY_MS);
      }

      function flush(immediate) {
        if (flushTimer) {
          clearTimeout(flushTimer);
          flushTimer = null;
        }
        if (!isEnabled()) {
          eventQueue = [];
          stationQueue = [];
          return;
        }

        const eventsToSend = eventQueue;
        const hitsToSend = stationQueue;
        eventQueue = [];
        stationQueue = [];

        // 2テーブル分離送信：通信ペイロード上でも行動イベントと駅カウントを切り離す
        if (eventsToSend.length > 0) {
          postJsonPayload({ events: eventsToSend }, Boolean(immediate));
        }
        if (hitsToSend.length > 0) {
          postJsonPayload({ station_hits: hitsToSend }, Boolean(immediate));
        }
      }

      function track(eventName, props, opts) {
        if (!eventName || typeof eventName !== 'string') return false;
        if (!isEnabled()) return false;

        const anon = getOrCreateAnonId();
        const sid = getOrCreateSessionId();
        const attrib = getFirstTouchAttribution();

        eventQueue.push({
          anon_id: anon.id,
          session_id: sid,
          seq_no: nextSeqNo(),
          utm_source: attrib.utm_source,
          utm_campaign: attrib.utm_campaign,
          utm_content: attrib.utm_content,
          referrer_domain: attrib.referrer_domain,
          monthly_rides_band: getMonthlyRidesBand(),
          event_name: eventName,
          props: (props && typeof props === 'object' && !Array.isArray(props)) ? props : {},
        });

        const shouldImmediate = Boolean(opts && opts.immediate);
        if (shouldImmediate || eventQueue.length >= MAX_QUEUE_LEN) {
          flush(shouldImmediate);
        } else {
          scheduleFlush();
        }
        return true;
      }

      function trackStation(hit, opts) {
        if (!hit || typeof hit !== 'object') return false;
        if (!isEnabled()) return false;

        const metricType = typeof hit.metricType === 'string'
          ? hit.metricType
          : (typeof hit.metric_type === 'string' ? hit.metric_type : '');
        const stationId = typeof hit.stationId === 'string'
          ? hit.stationId
          : (typeof hit.station_id === 'string' ? hit.station_id : '');
        const lineName = typeof hit.lineName === 'string'
          ? hit.lineName
          : (typeof hit.line_name === 'string' ? hit.line_name : '');

        if (!metricType || (!stationId && !lineName)) return false;

        stationQueue.push({
          station_id: stationId || undefined,
          line_name: lineName || undefined,
          metric_type: metricType,
          count: 1,
        });

        const shouldImmediate = Boolean(opts && opts.immediate);
        if (shouldImmediate || stationQueue.length >= MAX_QUEUE_LEN) {
          flush(shouldImmediate);
        } else {
          scheduleFlush();
        }
        return true;
      }

      function setOptOut(optOut) {
        const next = Boolean(optOut);
        memoryOptOut = next;
        if (typeof writeStorage === 'function') {
          writeStorage(OPTOUT_KEY, next ? '1' : '0');
        }
        if (next) {
          eventQueue = [];
          stationQueue = [];
        }
        syncPrivacyUi();
      }

      function resetAnonId() {
        const fresh = generateUuidV4();
        memoryAnonId = fresh;
        memorySessionId = generateSessionId();
        memorySeqNo = 0;
        if (typeof writeStorage === 'function') writeStorage(ANON_ID_KEY, fresh);
        safeSessionSet(SESSION_ID_KEY, memorySessionId);
        safeSessionSet(SESSION_SEQ_KEY, '0');
        safeSessionSet('trp_telemetry_session_start_sig_v1', '');
        syncPrivacyUi();
        return fresh;
      }

      function setModalStatus(msg, isError) {
        const box = document.getElementById('telemetry-modal-status');
        if (!box) return;
        if (!msg) {
          box.textContent = '';
          box.classList.add('hidden');
          box.classList.remove('is-error');
          return;
        }
        box.textContent = msg;
        box.classList.remove('hidden');
        box.classList.toggle('is-error', Boolean(isError));
      }

      function syncPrivacyUi() {
        const reason = getTrackingSkipReason();
        const badge = document.getElementById('footer-telemetry-badge');
        if (badge) {
          if (reason === 'optout') {
            badge.textContent = '計測OFF';
            badge.classList.remove('hidden');
          } else if (reason === 'notrack_url') {
            badge.textContent = '計測OFF（URL除外）';
            badge.classList.remove('hidden');
          } else if (reason === 'admin_session') {
            badge.textContent = '計測OFF（管理者）';
            badge.classList.remove('hidden');
          } else if (reason === 'localhost') {
            badge.textContent = '計測OFF（ローカル）';
            badge.classList.remove('hidden');
          } else {
            badge.textContent = '';
            badge.classList.add('hidden');
          }
        }

        const toggle = document.getElementById('telemetry-optin-toggle');
        if (toggle) {
          toggle.checked = !isPersistentOptOut();
        }

        const stateEl = document.getElementById('telemetry-current-state');
        if (stateEl) {
          if (reason === '') {
            stateEl.textContent = '現在：匿名データ送信 ON（研究・改善に協力中）';
          } else if (reason === 'optout') {
            stateEl.textContent = '現在：匿名データ送信 OFF（オプトアウト設定中）';
          } else if (reason === 'notrack_url') {
            stateEl.textContent = '現在：このタブでは送信停止中（?notrack=1 除外モード）';
          } else if (reason === 'admin_session') {
            stateEl.textContent = '現在：送信停止中（管理者トークン保持セッション）';
          } else {
            stateEl.textContent = '現在：ローカル開発ホストのため送信停止中';
          }
        }

        const anonPreview = document.getElementById('telemetry-anon-id-preview');
        if (anonPreview) {
          const cur = typeof readStorage === 'function' ? readStorage(ANON_ID_KEY, '') : memoryAnonId;
          anonPreview.textContent = isUuidV4(cur) ? (cur.slice(0, 8) + '…（ブラウザ内ランダムUUID）') : '未発行';
        }
      }

      function openPrivacyModal() {
        const modal = document.getElementById('telemetry-modal');
        if (!modal) return;
        setModalStatus('', false);
        syncPrivacyUi();
        modal.classList.remove('hidden');
      }

      function closePrivacyModal() {
        const modal = document.getElementById('telemetry-modal');
        if (modal) modal.classList.add('hidden');
      }

      async function sendDevTestPing() {
        const tokenInput = document.getElementById('telemetry-dev-admin-token');
        const token = (tokenInput && tokenInput.value ? tokenInput.value.trim() : '') || getActiveAdminToken();
        if (!token) {
          setModalStatus('管理者トークンを入力してください。', true);
          return;
        }
        const anon = getOrCreateAnonId();
        const sid = getOrCreateSessionId();
        const res = await postJsonPayload(
          {
            events: [
              {
                anon_id: anon.id,
                session_id: sid,
                seq_no: nextSeqNo(),
                monthly_rides_band: getMonthlyRidesBand(),
                event_name: 'session_start',
                props: { is_returning: anon.isReturning, entry_tab: 'reachable', has_utm: false, has_saved_plans: false },
              },
            ],
          },
          false,
          { 'X-Admin-Token': token, 'X-Telemetry-Mode': 'dev' }
        );
        if (!res) {
          setModalStatus('送信に失敗しました（ネットワークエラー）。', true);
          return;
        }
        if (res.status === 202) {
          let phase = 'dev_internal';
          try {
            const j = await res.json();
            if (j && j.app_phase) phase = j.app_phase;
          } catch (e) {}
          setModalStatus('dev確認送信に成功しました（app_phase=' + phase + ' として本番データと分離記録）。', false);
        } else {
          setModalStatus('送信が拒否されました（HTTP ' + res.status + '）。トークンを確認してください。', true);
        }
      }

      function bindUiEvents() {
        const openBtn = document.getElementById('btn-open-telemetry-modal');
        if (openBtn) {
          openBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            openPrivacyModal();
          });
        }

        const toggle = document.getElementById('telemetry-optin-toggle');
        if (toggle) {
          toggle.addEventListener('change', () => {
            setOptOut(!toggle.checked);
            setModalStatus(
              toggle.checked
                ? '匿名データ送信を ON に変更しました。ご協力ありがとうございます。'
                : '匿名データ送信を OFF にしました。以降の操作は送信されません。',
              false
            );
          });
        }

        const resetBtn = document.getElementById('btn-telemetry-reset-anon');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            resetAnonId();
            setModalStatus('匿名IDを新しく再発行しました（過去の送信記録とは切り離されます）。', false);
          });
        }

        const devPingBtn = document.getElementById('btn-telemetry-dev-ping');
        if (devPingBtn) {
          devPingBtn.addEventListener('click', () => {
            sendDevTestPing();
          });
        }

        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
          document.addEventListener('click', (ev) => {
            const t = ev.target && ev.target.closest ? ev.target : null;
            if (!t) return;
            if (t.closest('[data-telemetry-close]')) {
              ev.preventDefault();
              closePrivacyModal();
              return;
            }
            if (ev.target && ev.target.id === 'telemetry-modal') {
              closePrivacyModal();
            }
          });

          document.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape') {
              const modal = document.getElementById('telemetry-modal');
              if (modal && !modal.classList.contains('hidden')) {
                closePrivacyModal();
              }
            }
          });

          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
              flush(true);
            }
          });
        }

        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          window.addEventListener('pagehide', () => {
            flush(true);
          });
        }
      }

      function init() {
        if (initialized) return;
        initialized = true;

        captureNotrackQueryAndCleanUrl();
        const attrib = getFirstTouchAttribution();
        bindUiEvents();
        syncPrivacyUi();

        if (!isEnabled()) return;

        const anon = getOrCreateAnonId();
        let hasSavedPlans = false;
        try {
          if (typeof loadSavedSplitPlans === 'function') {
            const plans = loadSavedSplitPlans();
            hasSavedPlans = Array.isArray(plans) && plans.length > 0;
          }
        } catch (e) {}

        const entryTab = (typeof AppState !== 'undefined' && AppState && AppState.currentTab === 'split')
          ? 'split'
          : 'reachable';

        const sid = getOrCreateSessionId();
        const sessionStartProps = {
          is_returning: anon.isReturning,
          entry_tab: entryTab,
          has_utm: Boolean(attrib.utm_source || attrib.utm_campaign || attrib.utm_content),
          has_saved_plans: hasSavedPlans,
        };
        let entryUtmSig = '';
        try {
          if (typeof window !== 'undefined' && window.location) {
            const curParams = new URLSearchParams(window.location.search || '');
            const eSrc = cleanUtmValue(curParams.get('utm_source'));
            const eCamp = cleanUtmValue(curParams.get('utm_campaign'));
            const eCont = cleanUtmValue(curParams.get('utm_content'));
            if (eSrc) sessionStartProps.entry_utm_source = eSrc;
            if (eCamp) sessionStartProps.entry_utm_campaign = eCamp;
            if (eCont) sessionStartProps.entry_utm_content = eCont;
            if (eSrc || eCamp || eCont) {
              entryUtmSig = [eSrc || '', eCamp || '', eCont || ''].join('|');
            }
          }
        } catch (e) {}
        const startSigKey = 'trp_telemetry_session_start_sig_v1';
        const startSig = sid + '::' + entryUtmSig;
        const prevStartSig = safeSessionGet(startSigKey);
        const isSameSession = Boolean(prevStartSig && prevStartSig.startsWith(sid + '::'));
        if (!isSameSession || (entryUtmSig && prevStartSig !== startSig)) {
          safeSessionSet(startSigKey, startSig);
          track('session_start', sessionStartProps);
        }
      }

      return {
        init,
        track,
        trackStation,
        flush,
        toFareBand,
        toDetourKmBand,
        getMonthlyRidesBand,
        isEnabled,
        isOptedOut: isPersistentOptOut,
        isSessionNotrack,
        getTrackingSkipReason,
        setOptOut,
        resetAnonId,
        openPrivacyModal,
        closePrivacyModal,
        syncPrivacyUi,
      };
    })();
`;
