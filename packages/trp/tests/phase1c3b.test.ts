import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { renderAppHtml } from '../src/ui.ts';
import { STATION_INFO_MODAL_SCRIPT } from '../src/ui/scripts/station_info_modal.ts';

function extractInlineScript(html: string): string {
  const matches = [...html.matchAll(/<script(?:\s([^>]*))?>([\s\S]*?)<\/script>/gi)];
  const jsBodies = matches
    .filter((m) => !/type\s*=\s*['"]application\/json['"]/i.test(m[1] || ''))
    .map((m) => m[2] || '');
  assert.ok(jsBodies.length >= 1, 'インライン<script>が見つかりません');
  return jsBodies.join('\n');
}

describe('Phase 1C-3B 回帰テスト（統一駅名標コンポーネント・共通駅情報シート・JR公式＆飲食リンク）', () => {
  it('renderAppHtml: station-info-modal が <script> より前に描画され </body> が1回だけ閉じる', () => {
    const html = renderAppHtml();
    const modalIdx = html.indexOf('id="station-info-modal"');
    const scriptIdx = html.indexOf('<script>');
    assert.ok(modalIdx > 0, 'station-info-modal が描画されていること');
    assert.ok(modalIdx < scriptIdx, 'station-info-modal が <script> より前に配置されていること');
    assert.equal((html.match(/<\/body>/g) || []).length, 1, '</body> が1回だけ閉じること');
    assert.match(html, /\.ekimei-mini\s*\{/);
    assert.match(html, /\.ekimei-hero\s*\{/);
  });

  it('統一駅名標レンダラ・到達駅カード連携・分割タイムライン連携・路線図連携が含まれる', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.match(script, /function renderStationSignMiniHtml\(/);
    assert.match(script, /function renderStationSignHeroHtml\(/);
    assert.match(script, /function renderStationSpotIconsHtml\(/);
    assert.match(script, /function openStationInfoModal\(/);
    assert.match(script, /STATION_AMENITY_STORAGE_KEY\s*=\s*'trp_station_amenities_v1'/);
    assert.match(script, /js-open-station-info/);
    assert.match(script, /🍽 駅情報・飲食/);
    assert.match(script, /isMajorHub:/);
    assert.match(script, /reentryMinutes:/);
  });

  it('buildStationExternalLinks がJR公式・Googleマップグルメ・立ち食いそばリンクを安全に生成する', () => {
    const sandbox: Record<string, unknown> = {
      document: { addEventListener: () => {}, getElementById: () => null },
      StationRegistry: { byId: new Map(), lines: [] },
      AppState: { splitMustStopIds: [], currentTab: 'split' },
      escapeHtml: (s: string) => String(s),
      cleanDisplayStation: (s: string) => String(s).replace(/駅$/, '').trim(),
      readStorageJson: () => ({}),
      writeStorageJson: () => {},
      getStationLines: () => ['山手線', '東海道線', '京浜東北線'],
      getLineColor: () => '#00b2e5',
      getPrimaryLineColor: () => '#00b2e5',
      shortLineName: (s: string) => s,
      formatLinesLabel: () => '山手線',
    };
    vm.createContext(sandbox);
    vm.runInContext(STATION_INFO_MODAL_SCRIPT, sandbox);

    const buildLinks = sandbox.buildStationExternalLinks as (name: string, id: string) => Array<{
      key: string;
      title: string;
      url: string;
    }>;
    const links = buildLinks('浜松町', 'jre_hamamatsucho');
    assert.equal(links.length, 3);
    assert.equal(links[0].key, 'jr_official');
    assert.match(links[0].url, /jreast\.co\.jp%2Festation/);
    assert.ok(links[0].url.includes(encodeURIComponent('浜松町駅')));
    assert.equal(links[1].key, 'maps_food');
    assert.match(links[1].url, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
    assert.equal(links[2].key, 'maps_soba');
    assert.ok(links[2].url.includes(encodeURIComponent('立ち食いそば')));

    const renderMini = sandbox.renderStationSignMiniHtml as (opts: Record<string, unknown>) => string;
    const miniHtml = renderMini({
      stationId: 'jre_hamamatsucho',
      stationName: '浜松町',
      role: 'must',
      lineName: '山手線',
      lineColor: '#80c241',
    });
    assert.match(miniHtml, /class="ekimei-mini role-must js-open-station-info"/);
    assert.match(miniHtml, /📍/);
    assert.match(miniHtml, /🏬/);
    assert.match(miniHtml, /浜松町/);
  });

  it('レンダリングされたインライン<script>全体がJavaScriptとして構文エラーゼロである', () => {
    const script = extractInlineScript(renderAppHtml());
    assert.doesNotThrow(() => new Function(script));
  });
});
