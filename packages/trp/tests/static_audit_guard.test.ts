import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { CORE_SCRIPT } from '../src/ui/scripts/core.ts';
import { STATION_INFO_MODAL_SCRIPT } from '../src/ui/scripts/station_info_modal.ts';
import { VERIFY_MODAL_SCRIPT } from '../src/ui/scripts/verify_modal.ts';

const repoRoot = path.resolve(import.meta.dirname, '../../..');
const scriptsDir = path.join(repoRoot, 'packages/trp/src/ui/scripts');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
}

function getScriptFiles(): string[] {
  return fs.readdirSync(scriptsDir).filter((f) => f.endsWith('.ts')).sort();
}

describe('Phase 4 静的監査ガード & 実ランタイム回帰テスト', () => {
  it('将来拡張・外部連携の予約ポイントがすべて維持されている', () => {
    const fareRules = readRepoFile('packages/trp/src/fare_rules.ts');
    assert.match(fareRules, /SPECIFIC_PAIR_FARES/);

    const verifiedSegments = JSON.parse(readRepoFile('packages/trp/data/audit_verified_segments.json'));
    assert.ok(Array.isArray(verifiedSegments.segments));

    const migration = readRepoFile('packages/ntf/migrations/0011_trp_verification_schema.sql');
    assert.match(migration, /reentry_minutes/);
    assert.match(migration, /trp_fare_reports/);

    assert.match(readRepoFile('packages/trp/src/ui/scripts/bootstrap.ts'), /FUTURE_STATION_SHEET_HOOK:ADD_MUST_STOP/);
    assert.match(readRepoFile('packages/trp/src/index.ts'), /FUTURE_RANKING_HOOK:AUDIT_MISSION_BOARD/);
    assert.match(readRepoFile('packages/trp/src/ui/scripts/journey_plans.ts'), /FUTURE_RANKING_HOOK:SAVED_PLANS_CAP/);
    assert.match(readRepoFile('packages/trp/src/ui/scripts/station_info_modal.ts'), /FUTURE_AMENITY_HOOK:D1_AND_SAIJI/);
    assert.match(readRepoFile('packages/trp/src/ui/scripts/verify_modal.ts'), /FUTURE_RANKING_HOOK:VERIFY_EVENT_SOURCE/);
    assert.match(CORE_SCRIPT, /TrpRideLog/);
    assert.match(readRepoFile('packages/trp/src/ui/scripts/bootstrap.ts'), /RankingUnlockPolicy/);
  });

  it('全 UI スクリプトの AppState.<key> 参照が core.ts の初期定義に完全一致する', () => {
    const appStateMatch = CORE_SCRIPT.match(/const AppState = \{([\s\S]*?)\n    \};/);
    assert.ok(appStateMatch, 'core.ts に AppState 初期定義ブロックが存在すること');
    const definedKeys = new Set<string>();
    for (const line of appStateMatch[1].split(/\r?\n/)) {
      const m = line.match(/^\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*:/);
      if (m) definedKeys.add(m[1]);
    }
    assert.ok(definedKeys.size > 40, 'AppState 初期定義キーが抽出できていること');

    const unknownRefs: string[] = [];
    for (const f of getScriptFiles()) {
      const src = fs.readFileSync(path.join(scriptsDir, f), 'utf8');
      for (const m of src.matchAll(/\bAppState\.([A-Za-z_$][A-Za-z0-9_$]*)\b/g)) {
        if (!definedKeys.has(m[1])) {
          unknownRefs.push(f + ': AppState.' + m[1]);
        }
      }
    }
    assert.deepEqual(unknownRefs, [], '未定義の AppState キー参照がゼロであること');
  });

  it('無ガードの document.getElementById(...). 直参照・alert()・不要な直接 localStorage がゼロである', () => {
    const unguardedDom: string[] = [];
    const alerts: string[] = [];
    const directStorage: string[] = [];

    for (const f of getScriptFiles()) {
      const lines = fs.readFileSync(path.join(scriptsDir, f), 'utf8').split(/\r?\n/);
      lines.forEach((line, idx) => {
        const loc = f + ':' + (idx + 1);
        if (/document\.getElementById\([^)]+\)\./.test(line)) {
          unguardedDom.push(loc + ' | ' + line.trim());
        }
        if (/\balert\s*\(/.test(line)) {
          alerts.push(loc + ' | ' + line.trim());
        }
        if (f !== 'core.ts' && /\blocalStorage\./.test(line)) {
          // journey_plans.ts の単体 VM テスト向け removeItem フォールバック（if ガード行＋実行行）のみ許可
          const nextLine = lines[idx + 1] || '';
          const isLegacyDraftFallback =
            f === 'journey_plans.ts' &&
            (line.includes('JOURNEY_DRAFT_STORAGE_KEY') ||
              (line.includes('localStorage.removeItem') && nextLine.includes('JOURNEY_DRAFT_STORAGE_KEY')));
          if (!isLegacyDraftFallback) {
            directStorage.push(loc + ' | ' + line.trim());
          }
        }
      });
    }

    assert.deepEqual(unguardedDom, [], '無ガード getElementById(...). がゼロであること');
    assert.deepEqual(alerts, [], 'alert() がゼロであること');
    assert.deepEqual(directStorage, [], 'core.ts 以外の直接 localStorage 参照がないこと');
  });

  it('index.ts に未使用の admin_token?: string 型が残っていない', () => {
    assert.doesNotMatch(readRepoFile('packages/trp/src/index.ts'), /admin_token\?:\s*string/);
  });

  it('展開後の core.ts サニタイザ（sanitizeCssColor / sanitizeHttpUrl）が意図通り動作する', () => {
    const startIdx = CORE_SCRIPT.indexOf('function sanitizeCssColor(');
    const endIdx = CORE_SCRIPT.indexOf('function renderTrainFaceIconHtml(');
    assert.ok(startIdx >= 0 && endIdx > startIdx);
    const { sanitizeCssColor, sanitizeHttpUrl } = new Function(
      CORE_SCRIPT.slice(startIdx, endIdx) + '\nreturn { sanitizeCssColor, sanitizeHttpUrl };'
    )();

    assert.equal(sanitizeCssColor('#0b6e4f'), '#0b6e4f');
    assert.equal(sanitizeCssColor('#fff'), '#fff');
    assert.equal(sanitizeCssColor('#11223344'), '#11223344');
    assert.equal(sanitizeCssColor('var(--accent)'), 'var(--accent)');
    assert.equal(sanitizeCssColor('var(--accent, #0b6e4f)'), 'var(--accent, #0b6e4f)');
    assert.equal(sanitizeCssColor('var(--x);background:url(evil)', '#123456'), '#123456');
    assert.equal(sanitizeCssColor('#12345', '#123456'), '#123456');
    assert.equal(sanitizeCssColor('#1234567', '#123456'), '#123456');
    assert.equal(sanitizeCssColor('expression(alert(1))', '#123456'), '#123456');

    assert.equal(sanitizeHttpUrl('https://www.jreast.co.jp/test?a=1', ''), 'https://www.jreast.co.jp/test?a=1');
    assert.equal(sanitizeHttpUrl('http://example.com/path', ''), 'http://example.com/path');
    assert.equal(sanitizeHttpUrl('javascript:alert(1)', ''), '');
    assert.equal(sanitizeHttpUrl('data:text/html,<script>1</script>', ''), '');
    assert.equal(sanitizeHttpUrl('https://evil.test/" onclick="x', ''), '');
  });

  it('verify_modal.ts の lookup_links が https のみ描画し javascript: を除外・TypeError を起こさない', async () => {
    const elements: Record<string, any> = {};
    const makeEl = () => ({
      innerHTML: '',
      textContent: '',
      value: '',
      placeholder: '',
      className: '',
      disabled: false,
      style: {},
      dataset: {},
      classList: { add() {}, remove() {}, toggle() {} },
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener: () => {},
    });
    for (const id of [
      'verify-modal',
      'verify-modal-pair',
      'verify-modal-links',
      'verify-modal-history',
      'verify-observed-fare',
      'verify-note',
      'verify-admin-token',
      'verify-status',
      'verify-source-chips',
    ]) {
      elements[id] = makeEl();
    }

    const escapeHtml = (s: unknown) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const startIdx = CORE_SCRIPT.indexOf('function sanitizeCssColor(');
    const endIdx = CORE_SCRIPT.indexOf('function renderTrainFaceIconHtml(');
    const { sanitizeHttpUrl } = new Function(
      CORE_SCRIPT.slice(startIdx, endIdx) + '\nreturn { sanitizeHttpUrl };'
    )();

    const ctx: any = {
      URL,
      console,
      escapeHtml,
      sanitizeHttpUrl,
      EVIDENCE_SOURCES: [
        { id: 'jre_official', label: 'JR東日本公式' },
        { id: 'transit_app', label: '乗換案内' },
      ],
      formatCategoryLabel: (c: string) => c,
      formatSuicaReasons: () => '',
      renderSuicaRouteBar: () => '',
      suicaBadge: () => '',
      verifyBadge: () => '',
      sessionStorage: { getItem: () => '', setItem: () => {} },
      document: {
        getElementById: (id: string) => elements[id] || null,
        querySelectorAll: () => [],
        querySelector: () => null,
        addEventListener: () => {},
      },
      apiGet: async () => ({
        from_station_name: '東京',
        to_station_name: '品川',
        pair: { ic_fare: 178, fare_category: 'KANSEN', fare_revision: '2026', is_verified: 0, discrepancy_reports: 0 },
        lookup_links: [
          { label: 'JR東日本公式', url: 'https://www.jreast.co.jp/railway/' },
          { label: '悪意リンク', url: 'javascript:alert(1)' },
        ],
        recent_reports: [],
      }),
    };
    vm.createContext(ctx);
    vm.runInContext(VERIFY_MODAL_SCRIPT, ctx);
    await ctx.openVerifyModal('st_tokyo', 'st_shinagawa');

    const linksHtml: string = elements['verify-modal-links'].innerHTML;
    assert.ok(linksHtml.includes('href="https://www.jreast.co.jp/railway/"'));
    assert.match(linksHtml, /data-auto-source="jre_official"/);
    assert.doesNotMatch(linksHtml, /javascript:/i);
    assert.doesNotMatch(linksHtml, /悪意リンク/);
  });

  it('station_info_modal.ts が AppState.splitMustStops の登録済状態を正しく認識・解除表示できる', () => {
    const elements: Record<string, any> = {};
    for (const id of [
      'station-info-hero',
      'station-info-actions',
      'station-info-links',
      'station-info-amenities',
      'station-info-status',
      'station-info-modal',
    ]) {
      elements[id] = { innerHTML: '', className: '', classList: { add() {}, remove() {} } };
    }

    const escapeHtml = (s: unknown) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const ctx: any = {
      URL,
      console,
      escapeHtml,
      AppState: {
        currentTab: 'split',
        splitMustStops: [{ id: 'st_shinagawa', name: '品川' }],
      },
      StationRegistry: {
        byId: new Map([['st_shinagawa', { id: 'st_shinagawa', name: '品川', kana: 'しながわ' }]]),
        byName: new Map(),
      },
      getSplitMustStopIds: () => ctx.AppState.splitMustStops.map((x: any) => x.id),
      cleanDisplayStation: (s: string) => s,
      getStationLines: () => ['山手線'],
      getLineColor: () => '#80c241',
      getPrimaryLineColor: () => '#80c241',
      shortLineName: (s: string) => s,
      readStorageJson: (_k: string, fb: any) => fb,
      writeStorageJson: () => true,
      document: {
        getElementById: (id: string) => elements[id] || null,
        addEventListener: () => {},
      },
    };
    vm.createContext(ctx);
    vm.runInContext(STATION_INFO_MODAL_SCRIPT, ctx);
    ctx.openStationInfoModal('st_shinagawa', '品川', '山手線');

    assert.match(elements['station-info-actions'].innerHTML, /必須途中下車に指定済（解除）/);
  });
});
