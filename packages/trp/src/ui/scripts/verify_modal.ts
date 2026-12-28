export const VERIFY_MODAL_SCRIPT = `
    const ADMIN_TOKEN_SESSION_KEY = 'trp_admin_token';
    // 【将来のランキング／機能開放構想メモ】[FUTURE_RANKING_HOOK:VERIFY_EVENT_SOURCE]
    // このモーダルからの CONFIRM / DISCREPANCY 送信は /api/fares/verify → D1 trp_fare_reports へ記録される。
    // 将来、実運賃検定や途中下車（改札往復時間 reentry_minutes）の実測登録を貢献ポイント化し、
    // ランキングや機能開放（例: 詳細スコアモードや未検定ミッションボード /api/fares/audit の解放）へ繋ぐ場合、
    // この送信完了ハンドラでローカル進捗・貢献バッジの更新を行うのが最短ルート。
    const VerifyModalState = {
      fromId: '',
      toId: '',
      selectedSource: '',
      sourceManuallyPicked: false,
      reqSeq: 0,
      submitting: false
    };

    function setVerifySubmitting(isSubmitting) {
      VerifyModalState.submitting = Boolean(isSubmitting);
      const modal = document.getElementById('verify-modal');
      if (!modal) return;
      modal.querySelectorAll('[data-verify-action]').forEach((btn) => {
        btn.disabled = VerifyModalState.submitting;
      });
    }

    function renderSourceChips() {
      const box = document.getElementById('verify-source-chips');
      if (!box) return;
      box.innerHTML = EVIDENCE_SOURCES.map((src) =>
        '<button type="button" class="verify-source-chip' + (VerifyModalState.selectedSource === src.key ? ' active' : '') +
        '" data-source-key="' + escapeHtml(src.key) + '">' + escapeHtml(src.label) + '</button>'
      ).join('');
    }

    function setSelectedSource(key) {
      VerifyModalState.selectedSource = key || '';
      renderSourceChips();
    }

    async function copyStationName(btnEl, text) {
      if (!text) return;
      const orig = btnEl.textContent;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        btnEl.textContent = '✓ コピー済: ' + text;
        setTimeout(() => { btnEl.textContent = orig; }, 1400);
      } catch (e) {
        btnEl.textContent = 'コピー不可';
        setTimeout(() => { btnEl.textContent = orig; }, 1400);
      }
    }

    function closeVerifyModal() {
      VerifyModalState.reqSeq += 1;
      const el = document.getElementById('verify-modal');
      if (el) el.classList.add('hidden');
    }

    function setVerifyStatus(msg, isError) {
      const box = document.getElementById('verify-modal-status');
      if (!box) return;
      if (!msg) {
        box.className = 'verify-status-msg hidden';
        box.textContent = '';
        return;
      }
      box.className = 'verify-status-msg ' + (isError ? 'err' : 'ok');
      box.textContent = msg;
    }

    async function refreshActiveSearchAfterVerify() {
      try {
        if (AppState.lastSearchMode === 'reachable' && AppState.lastReachableFare) {
          await runReachableSearch(AppState.lastReachableFare);
        } else if (AppState.lastSearchMode === 'split') {
          await runSplitSearch();
        }
      } catch (e) {
        console.warn('Auto refresh after verify failed:', e);
      }
    }

    async function openVerifyModal(fromId, toId, opts) {
      const modal = document.getElementById('verify-modal');
      const pairBox = document.getElementById('verify-modal-pair');
      const linksBox = document.getElementById('verify-modal-links');
      const historyBox = document.getElementById('verify-modal-history');
      const obsInput = document.getElementById('verify-observed-fare');
      const noteInput = document.getElementById('verify-note');
      const tokenInput = document.getElementById('verify-admin-token');
      if (!modal || !pairBox) return;

      const reqSeq = ++VerifyModalState.reqSeq;
      const preserveSource = Boolean(opts && opts.preserveSource);
      VerifyModalState.fromId = fromId;
      VerifyModalState.toId = toId;
      if (!preserveSource) {
        VerifyModalState.selectedSource = '';
        VerifyModalState.sourceManuallyPicked = false;
      }
      renderSourceChips();
      setVerifyStatus('', false);
      if (obsInput) obsInput.value = '';
      if (noteInput) noteInput.value = '';
      if (tokenInput) {
        try { tokenInput.value = sessionStorage.getItem(ADMIN_TOKEN_SESSION_KEY) || ''; } catch (_) {}
      }

      pairBox.innerHTML = '<div class="meta">区間情報を読み込み中...</div>';
      if (linksBox) linksBox.innerHTML = '';
      if (historyBox) historyBox.innerHTML = '';
      modal.classList.remove('hidden');

      try {
        const data = await apiGet('/api/fares/check?from=' + encodeURIComponent(fromId) + '&to=' + encodeURIComponent(toId));
        if (reqSeq !== VerifyModalState.reqSeq) return;
        const p = data.pair;

        const verifiedText = p.verified_at
          ? '確認日: ' + escapeHtml(String(p.verified_at).slice(0, 16)) + ' (' + escapeHtml(p.verification_source || 'verified') + ')'
          : '未検定（理論計算値）';

        const opKmText = p.suica && typeof p.suica.operating_km === 'number'
          ? ' / 営業キロ: ' + p.suica.operating_km + 'km'
          : '';
        const suicaCautionHtml = p.suica && !p.suica.ok
          ? renderSuicaRouteBar(p.suica, { showNote: true, label: 'IC・紙のきっぷ区間（理由: ' + formatSuicaReasons(p.suica) + '）' })
          : '';

        pairBox.innerHTML =
          '<div><strong>' + escapeHtml(data.from_station_name) + ' ⇔ ' + escapeHtml(data.to_station_name) + '</strong></div>' +
          '<div class="verify-pair-fare">IC ' + p.ic_fare + '円 ' + suicaBadge(p.suica) + verifyBadge(p.is_verified, p.discrepancy_reports) + '</div>' +
          '<div class="meta">区分: ' + escapeHtml(formatCategoryLabel(p.fare_category)) + opKmText + ' / 改定版: ' + escapeHtml(p.fare_revision || '-') + ' / ' + verifiedText + '</div>' +
          suicaCautionHtml +
          '<div class="verify-copy-row">' +
            '<button type="button" class="verify-copy-btn js-copy-station" data-copy="' + escapeHtml(data.from_station_name) + '">📋 ' + escapeHtml(data.from_station_name) + 'をコピー</button>' +
            '<button type="button" class="verify-copy-btn js-copy-station" data-copy="' + escapeHtml(data.to_station_name) + '">📋 ' + escapeHtml(data.to_station_name) + 'をコピー</button>' +
          '</div>';

        if (obsInput) obsInput.placeholder = '例: ' + p.ic_fare;

        if (linksBox && Array.isArray(data.lookup_links)) {
          linksBox.innerHTML = data.lookup_links.map((lk) => {
            const rawUrl = String((lk && lk.url) || '').trim();
            const safeUrl = typeof sanitizeHttpUrl === 'function'
              ? sanitizeHttpUrl(rawUrl, '')
              : ((rawUrl.toLowerCase().startsWith('https://') || rawUrl.toLowerCase().startsWith('http://')) ? rawUrl : '');
            if (!safeUrl) return '';
            let autoSrc = '';
            if (safeUrl.includes('jreast.co.jp')) autoSrc = 'jre_official';
            else if (safeUrl.includes('yahoo.co.jp') || safeUrl.includes('jorudan.co.jp')) autoSrc = 'transit_app';
            return '<a class="verify-link-btn js-lookup-link" data-auto-source="' + autoSrc + '" href="' +
              escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">🔗 ' + escapeHtml(lk.label) + '</a>';
          }).filter(Boolean).join('');
        }

        if (historyBox) {
          const reports = Array.isArray(data.recent_reports) ? data.recent_reports : [];
          if (reports.length === 0) {
            historyBox.innerHTML = '<div>最近の検定・報告履歴はありません。</div>';
          } else {
            historyBox.innerHTML = '<div><strong>最近の履歴（最大10件）</strong></div>' + reports.map((r) => {
              const tag = r.report_type === 'CONFIRM' ? '一致確認' : ('差異報告: ' + r.reported_fare + '円');
              const memo = r.note ? ' / ' + escapeHtml(r.note) : '';
              return '<div>・' + escapeHtml(String(r.created_at).slice(0, 16)) + ' ' + escapeHtml(tag) + memo + '</div>';
            }).join('');
          }
        }
      } catch (err) {
        if (reqSeq !== VerifyModalState.reqSeq) return;
        pairBox.innerHTML = '<div class="error-banner">区間の読み込みに失敗しました: ' + escapeHtml(err.message) + '</div>';
      }
    }

    async function submitVerifyAction(action) {
      if (VerifyModalState.submitting) return;
      const obsInput = document.getElementById('verify-observed-fare');
      const noteInput = document.getElementById('verify-note');
      const tokenInput = document.getElementById('verify-admin-token');
      const targetFromId = VerifyModalState.fromId;
      const targetToId = VerifyModalState.toId;

      const payload = {
        from_station_id: targetFromId,
        to_station_id: targetToId,
        action: action,
        evidence_source: VerifyModalState.selectedSource || undefined,
        note: noteInput ? noteInput.value.trim() : ''
      };

      if (action === 'DISCREPANCY') {
        const val = Number(obsInput ? obsInput.value : '');
        if (!Number.isInteger(val) || val < 100 || val > 30000) {
          setVerifyStatus('実際のIC運賃を100〜30000の整数で入力してください。', true);
          return;
        }
        payload.observed_fare = val;
      }

      const token = tokenInput ? tokenInput.value.trim() : '';
      const reqHeaders = { 'Content-Type': 'application/json' };
      if (token) {
        reqHeaders['x-admin-token'] = token;
        try { sessionStorage.setItem(ADMIN_TOKEN_SESSION_KEY, token); } catch (_) {}
      }

      setVerifySubmitting(true);
      setVerifyStatus('送信中...', false);
      try {
        const data = await apiJson('/api/fares/verify', {
          method: 'POST',
          headers: reqHeaders,
          body: JSON.stringify(payload)
        });

        const msgMap = {
          admin_verified: '✓ 管理者権限で「実運賃確認済」へ即時更新しました。',
          admin_override: '✓ 管理者権限で実運賃 ' + (data.pair ? data.pair.ic_fare : '') + '円 へ上書き確定しました（変更前: ' + data.previous_fare + '円）。',
          user_discrepancy_flagged: '⚠ 差異報告を記録し、この区間に改札注意バッジを点灯しました。',
          user_confirm_logged: '✓ 一致確認を記録しました（この改定版での確認件数: ' + (data.confirm_count || 1) + '件）。'
        };
        const doneMsg = msgMap[data.applied_mode] || '記録しました。';

        if (VerifyModalState.fromId === targetFromId && VerifyModalState.toId === targetToId) {
          await openVerifyModal(targetFromId, targetToId, { preserveSource: true });
          if (VerifyModalState.fromId === targetFromId && VerifyModalState.toId === targetToId) {
            setVerifyStatus(doneMsg, false);
          }
        }
        await refreshActiveSearchAfterVerify();
      } catch (err) {
        setVerifyStatus('送信エラー: ' + (err && err.message ? err.message : String(err)), true);
      } finally {
        setVerifySubmitting(false);
      }
    }

    document.addEventListener('click', (ev) => {
      const targetEl = ev.target && ev.target.closest ? ev.target : null;
      if (!targetEl) return;

      if (targetEl.closest('[data-verify-close]')) {
        ev.preventDefault();
        closeVerifyModal();
        return;
      }
      const actBtn = targetEl.closest('[data-verify-action]');
      if (actBtn) {
        ev.preventDefault();
        const act = actBtn.getAttribute('data-verify-action');
        if (act) submitVerifyAction(act);
        return;
      }
      const openBtn = targetEl.closest('.js-open-verify');
      if (openBtn) {
        ev.preventDefault();
        const f = openBtn.getAttribute('data-from-id');
        const t = openBtn.getAttribute('data-to-id');
        if (f && t) openVerifyModal(f, t);
        return;
      }

      const copyBtn = targetEl.closest('.js-copy-station');
      if (copyBtn) {
        ev.preventDefault();
        copyStationName(copyBtn, copyBtn.getAttribute('data-copy') || '');
        return;
      }

      const srcChip = targetEl.closest('.verify-source-chip');
      if (srcChip) {
        ev.preventDefault();
        const k = srcChip.getAttribute('data-source-key') || '';
        const next = VerifyModalState.selectedSource === k ? '' : k;
        setSelectedSource(next);
        VerifyModalState.sourceManuallyPicked = Boolean(next);
        return;
      }

      const lookupLink = targetEl.closest('.js-lookup-link');
      if (lookupLink) {
        const autoSrc = lookupLink.getAttribute('data-auto-source') || '';
        if (autoSrc && !VerifyModalState.sourceManuallyPicked) setSelectedSource(autoSrc);
        return;
      }

      if (ev.target && ev.target.id === 'verify-modal') {
        closeVerifyModal();
      }
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') closeVerifyModal();
    });

`;
