import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { TELEMETRY_SCRIPT } from '../src/ui/scripts/telemetry.ts';
import { sanitizeEventProps } from '../src/telemetry.ts';

function createTelemetryVm(opts: {
  href?: string;
  referrer?: string;
  initialStorage?: Record<string, string>;
  initialSession?: Record<string, string>;
  monthlyCounts?: Record<string, number>;
} = {}) {
  const storage = new Map<string, string>(Object.entries(opts.initialStorage || {}));
  const session = new Map<string, string>(Object.entries(opts.initialSession || {}));
  const fetches: Array<{ url: string; init: any; body: any }> = [];
  const replacedUrls: string[] = [];

  const elements: Record<string, any> = {};
  const makeEl = (id: string) => ({
    id,
    textContent: '',
    value: '',
    checked: true,
    classList: {
      set: new Set<string>(['hidden']),
      add(c: string) { this.set.add(c); },
      remove(c: string) { this.set.delete(c); },
      toggle(c: string, force?: boolean) {
        if (force === undefined) {
          if (this.set.has(c)) this.set.delete(c);
          else this.set.add(c);
        } else if (force) this.set.add(c);
        else this.set.delete(c);
      },
      contains(c: string) { return this.set.has(c); },
    },
    addEventListener: () => {},
  });

  for (const id of [
    'btn-open-telemetry-modal',
    'footer-telemetry-badge',
    'telemetry-modal',
    'telemetry-optin-toggle',
    'telemetry-current-state',
    'telemetry-anon-id-preview',
    'btn-telemetry-reset-anon',
    'btn-telemetry-dev-ping',
    'telemetry-dev-admin-token',
    'telemetry-modal-status',
  ]) {
    elements[id] = makeEl(id);
  }

  const href = opts.href || 'https://app.urt-lab.net/trp';
  const parsedUrl = new URL(href);

  const ctx: any = {
    URL,
    URLSearchParams,
    Blob,
    crypto: globalThis.crypto,
    console,
    setTimeout,
    clearTimeout,
    AppState: { currentTab: 'reachable' },
    readStorage: (k: string, fb: string) => (storage.has(k) ? storage.get(k)! : fb),
    writeStorage: (k: string, v: string) => { storage.set(k, String(v)); return true; },
    removeStorage: (k: string) => { storage.delete(k); },
    readStorageJson: (k: string, fb: any) => {
      if (!storage.has(k)) return fb;
      try { return JSON.parse(storage.get(k)!); } catch { return fb; }
    },
    writeStorageJson: (k: string, v: any) => { storage.set(k, JSON.stringify(v)); return true; },
    getMonthlyFareCounts: () => opts.monthlyCounts || {},
    apiUrl: (p: string) => '/trp' + p,
    sessionStorage: {
      getItem: (k: string) => (session.has(k) ? session.get(k)! : null),
      setItem: (k: string, v: string) => { session.set(k, String(v)); },
      removeItem: (k: string) => { session.delete(k); },
    },
    document: {
      referrer: opts.referrer || '',
      visibilityState: 'visible',
      getElementById: (id: string) => elements[id] || null,
      addEventListener: () => {},
    },
    window: {
      location: {
        href,
        hostname: parsedUrl.hostname,
        pathname: parsedUrl.pathname,
        search: parsedUrl.search,
        hash: parsedUrl.hash,
      },
      history: {
        replaceState: (_s: any, _t: string, nextUrl: string) => { replacedUrls.push(nextUrl); },
      },
      addEventListener: () => {},
    },
    fetch: async (url: string, init: any) => {
      fetches.push({ url, init, body: JSON.parse(init.body) });
      return { status: 202, json: async () => ({ ok: true }) };
    },
  };

  vm.createContext(ctx);
  vm.runInContext(TELEMETRY_SCRIPT + '\nthis.__Telemetry = Telemetry;', ctx);
  return { Telemetry: ctx.__Telemetry, storage, session, fetches, replacedUrls, elements };
}

describe('Step 2: 匿名テレメトリ基盤（クライアント・モーダルUI・開発者除外・静的整合）', () => {
  it('renderAppHtml に研究協力モーダル（吉田 達表記）・フッター導線・JS構文エラーゼロが揃う', () => {
    const html = renderAppHtml();
    assert.match(html, /id="telemetry-modal"/);
    assert.match(html, /id="btn-open-telemetry-modal"/);
    assert.match(html, /id="footer-telemetry-badge"/);
    assert.match(html, /吉田 達（URT Lab 運営者）/);
    assert.match(html, /匿名IDをリセット/);

    const modalIdx = html.indexOf('id="telemetry-modal"');
    const scriptIdx = html.indexOf('<script>');
    assert.ok(modalIdx > 0 && scriptIdx > modalIdx, 'telemetry-modal は <script> より前に配置されること');

    const bodyCloseCount = (html.match(/<\/body>/g) || []).length;
    assert.equal(bodyCloseCount, 1);

    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(scriptMatch);
    assert.doesNotThrow(() => new Function(scriptMatch[1]!));
  });

  it('通常訪問時は初回UTM・参照元・月間乗車回数帯を保持し、events と station_hits を別リクエストで分離送信する', () => {
    const env = createTelemetryVm({
      href: 'https://app.urt-lab.net/trp?utm_source=X&utm_campaign=launch_2026&utm_content=copy_a',
      referrer: 'https://t.co/some-short-id',
      monthlyCounts: { '178': 8 },
    });

    env.Telemetry.init();
    env.Telemetry.trackStation({ stationId: 'st_tokyo', lineName: '山手線', metricType: 'origin_pick' });
    env.Telemetry.flush(true);

    assert.equal(env.fetches.length, 2, 'events と station_hits が別POSTで分離送信されること');
    assert.equal(env.fetches[0]!.url, '/trp/api/telemetry');
    assert.equal(env.fetches[0]!.init.keepalive, true);

    const evPayload = env.fetches[0]!.body;
    assert.equal(Array.isArray(evPayload.events), true);
    assert.equal(evPayload.station_hits, undefined);
    assert.equal(evPayload.events[0].utm_source, 'x');
    assert.equal(evPayload.events[0].utm_campaign, 'launch_2026');
    assert.equal(evPayload.events[0].utm_content, 'copy_a');
    assert.equal(evPayload.events[0].referrer_domain, 't.co');
    assert.equal(evPayload.events[0].monthly_rides_band, '7_9_reach');
    assert.equal(evPayload.events[0].event_name, 'session_start');

    const hitPayload = env.fetches[1]!.body;
    assert.equal(hitPayload.events, undefined);
    assert.equal(hitPayload.station_hits[0].station_id, 'st_tokyo');
    assert.equal(hitPayload.station_hits[0].metric_type, 'origin_pick');
  });

  it('?notrack=1 ブックマークはプライベート環境でも送信を完全停止し、URLから即消去＆計測OFFバッジを表示する', () => {
    const env = createTelemetryVm({
      href: 'https://app.urt-lab.net/trp?notrack=1&utm_source=test',
    });

    env.Telemetry.init();
    assert.equal(env.Telemetry.isEnabled(), false);
    assert.equal(env.Telemetry.isSessionNotrack(), true);
    assert.equal(env.replacedUrls.length, 1);
    assert.equal(env.replacedUrls[0], '/trp?utm_source=test');
    assert.match(env.elements['footer-telemetry-badge'].textContent, /計測OFF/);
    assert.equal(env.elements['footer-telemetry-badge'].classList.contains('hidden'), false);

    assert.equal(env.Telemetry.track('tab_switch', { from_tab: 'reachable', to_tab: 'split' }), false);
    env.Telemetry.flush(true);
    assert.equal(env.fetches.length, 0);
  });

  it('オプトアウト切替と匿名IDリセットが正しく動作する', () => {
    const env = createTelemetryVm();
    env.Telemetry.init();
    const firstId = env.storage.get('trp_telemetry_anon_id_v1');
    assert.ok(firstId);

    const nextId = env.Telemetry.resetAnonId();
    assert.notEqual(nextId, firstId);
    assert.equal(env.storage.get('trp_telemetry_anon_id_v1'), nextId);

    env.Telemetry.setOptOut(true);
    assert.equal(env.Telemetry.isOptedOut(), true);
    assert.equal(env.Telemetry.track('tab_switch', { from_tab: 'reachable', to_tab: 'split' }), false);
    env.Telemetry.flush(true);
    assert.equal(env.fetches.length, 0);
  });

  it('favorites.ts の全ソートキーがサーバー側 telemetry.ts のホワイトリストに完全一致する', () => {
    const repoRoot = path.resolve(import.meta.dirname, '../../..');
    const favSrc = fs.readFileSync(path.join(repoRoot, 'packages/trp/src/ui/scripts/favorites.ts'), 'utf8');
    const keys = new Set<string>();
    for (const blockName of ['ReachableResultsSort', 'SplitResultsSort']) {
      const start = favSrc.indexOf('const ' + blockName + ' = createSortController(');
      assert.ok(start >= 0, blockName + ' が存在すること');
      const end = favSrc.indexOf('    });', start);
      const block = favSrc.slice(start, end > start ? end : start + 3500);
      for (const m of block.matchAll(/key:\s*'([a-z0-9_]+)'/g)) {
        keys.add(m[1]!);
      }
    }
    assert.ok(keys.size >= 4);
    for (const k of keys) {
      const res = sanitizeEventProps('sort_change', { scope: 'split', sort_key: k });
      assert.equal(res?.sort_key, k, `sort_key "${k}" がホワイトリストに許可されていること`);
    }
  });

  it('trp_telemetry_anon_id_v1 が verify_modal.ts 等（trp_fare_reports系）で参照されていない', () => {
    const repoRoot = path.resolve(import.meta.dirname, '../../..');
    const verifySrc = fs.readFileSync(path.join(repoRoot, 'packages/trp/src/ui/scripts/verify_modal.ts'), 'utf8');
    const verifierSrc = fs.readFileSync(path.join(repoRoot, 'packages/trp/src/verifier.ts'), 'utf8');
    assert.doesNotMatch(verifySrc, /trp_telemetry_anon_id/);
    assert.doesNotMatch(verifierSrc, /trp_telemetry_anon_id/);
  });
});
