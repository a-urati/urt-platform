import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../src/index.ts';
import {
  CURRENT_APP_PHASE,
  DEV_INTERNAL_APP_PHASE,
  computeJstCoarseTime,
  escapeCsvCell,
  isJapaneseNationalHoliday,
  sanitizeEventProps,
} from '../src/telemetry.ts';
import { getBundledLines } from '../src/graph.ts';

interface RecordedQuery {
  sql: string;
  params: unknown[];
}

function createRecordingMockDb(selectRows: Record<string, unknown>[] = []) {
  const batched: RecordedQuery[] = [];
  const queried: RecordedQuery[] = [];

  const db = {
    prepare(sql: string) {
      return {
        bind(...params: unknown[]) {
          return {
            __sql: sql,
            __params: params,
            async all() {
              queried.push({ sql, params });
              return { results: selectRows };
            },
            async first() {
              queried.push({ sql, params });
              return selectRows[0] ?? null;
            },
            async run() {
              queried.push({ sql, params });
              return { success: true };
            },
          };
        },
      };
    },
    async batch(stmts: Array<{ __sql?: string; __params?: unknown[] }>) {
      for (const st of stmts) {
        batched.push({ sql: st.__sql || '', params: st.__params || [] });
      }
      return [];
    },
    async exec() {
      return { count: 0, duration: 0 };
    },
    async dump() {
      return new ArrayBuffer(0);
    },
  } as unknown as D1Database;

  return { db, batched, queried };
}

describe('Step 1: 匿名テレメトリ基盤（バックエンド・マイグレーション・エクスポート）', () => {
  it('マイグレーション 0014 が2テーブル分離・分秒非保持・anon_uid非共有の制約を満たす', () => {
    const repoRoot = path.resolve(import.meta.dirname, '../../..');
    const sql = fs.readFileSync(path.join(repoRoot, 'packages/ntf/migrations/0014_trp_telemetry.sql'), 'utf8');
    assert.match(sql, /CREATE TABLE IF NOT EXISTS trp_telemetry_events/);
    assert.match(sql, /CREATE TABLE IF NOT EXISTS trp_station_interest_daily/);
    assert.doesNotMatch(sql, /\bcreated_at\b/);
    const stationPart = sql.slice(sql.indexOf('trp_station_interest_daily'));
    assert.doesNotMatch(stationPart, /\banon_id\b/);
    assert.doesNotMatch(stationPart, /\bsession_id\b/);
  });

  it('日本の祝日判定とJST粗粒度時刻（振替休日・国民の休日・月内区分・残日数）が正確である', () => {
    assert.equal(isJapaneseNationalHoliday(2026, 9, 21), true);
    assert.equal(isJapaneseNationalHoliday(2026, 9, 22), true);
    assert.equal(isJapaneseNationalHoliday(2026, 9, 23), true);
    assert.equal(isJapaneseNationalHoliday(2026, 9, 24), false);
    assert.equal(isJapaneseNationalHoliday(2026, 5, 6), true);

    const t = computeJstCoarseTime(Date.UTC(2026, 8, 21, 23, 15, 42));
    assert.equal(t.event_date_jst, '2026-09-22');
    assert.equal(t.day_type, 'holiday');
    assert.equal(t.time_bucket, 'morning_rush');
    assert.equal(t.month_period, 'late');
    assert.equal(t.days_left_in_month, 8);
  });

  it('ホワイトリスト検証・禁止キー除去・プロトタイプ参照防御が機能する', () => {
    assert.equal(sanitizeEventProps('unknown_event', { foo: 'bar' }), null);
    assert.equal(sanitizeEventProps('constructor', { foo: 'bar' }), null);
    assert.equal(sanitizeEventProps('toString', { foo: 'bar' }), null);

    const sanitized = sanitizeEventProps('reachable_search', {
      fare_yen: 178,
      fare_band: 'u200',
      result_count: 14,
      corridor_mode: 'detour',
      has_goal: true,
      is_research: false,
      station_id: 'st_tokyo',
      from: '東京',
      lat: 35.6812,
      lng: 139.7671,
      note: '自由記述テスト',
      toString: 'evil',
      extra_unknown: 'abc',
    });

    assert.deepEqual(sanitized, {
      fare_yen: 178,
      fare_band: 'u200',
      result_count: 14,
      corridor_mode: 'detour',
      has_goal: true,
      is_research: false,
    });
  });

  it('POST /trp/api/telemetry が正当なバッチを2テーブルへ分離投入し不正項目を安全に弾く', async () => {
    const { db, batched } = createRecordingMockDb();
    const firstLine = getBundledLines()[0]!;
    const firstStation = firstLine.stations[0]!;

    const req = new Request('http://localhost/trp/api/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      },
      body: JSON.stringify({
        events: [
          {
            anon_id: '11111111-2222-4333-8444-555555555555',
            session_id: 'sess_abcdef1234',
            seq_no: 1,
            utm_source: 'X',
            utm_campaign: 'launch_a',
            referrer_domain: 'https://t.co/secret-path?x=1',
            monthly_rides_band: '7_9_reach',
            event_name: 'station_ext_link_click',
            props: { ext_key: 'maps_soba', station_id: firstStation.station_id, note: 'leak' },
          },
          {
            anon_id: 'not-a-uuid',
            session_id: 'sess_abcdef1234',
            seq_no: 2,
            event_name: 'session_start',
          },
        ],
        station_hits: [
          { station_id: firstStation.station_id, line_name: firstLine.line_name, metric_type: 'ext_link_maps_soba' },
          { station_id: firstStation.station_id, line_name: firstLine.line_name, metric_type: 'ext_link_maps_soba' },
          { station_id: 'st_nonexistent_evil', metric_type: 'origin_pick' },
        ],
      }),
    });

    const res = await worker.fetch(req, { DB: db });
    assert.equal(res.status, 202);
    const body = (await res.json()) as {
      ok: boolean;
      app_phase: string;
      accepted_events: number;
      accepted_station_hits: number;
      dropped_events: number;
      dropped_station_hits: number;
    };
    assert.equal(body.ok, true);
    assert.equal(body.app_phase, CURRENT_APP_PHASE);
    assert.equal(body.accepted_events, 1);
    assert.equal(body.dropped_events, 1);
    assert.equal(body.accepted_station_hits, 2);
    assert.equal(body.dropped_station_hits, 1);

    assert.equal(batched.length, 2);
    assert.match(batched[0]!.sql, /INSERT INTO trp_telemetry_events/);
    assert.equal(batched[0]!.params[3], CURRENT_APP_PHASE);
    assert.equal(batched[0]!.params[9], 'x');
    assert.equal(batched[0]!.params[12], 't.co');
    assert.equal(batched[0]!.params[13], '7_9_reach');
    assert.equal(batched[0]!.params[14], 'mobile');
    assert.equal(batched[0]!.params[16], JSON.stringify({ ext_key: 'maps_soba' }));

    assert.match(batched[1]!.sql, /INSERT INTO trp_station_interest_daily/);
    assert.equal(batched[1]!.params[3], firstStation.station_id);
    assert.equal(batched[1]!.params[4], firstLine.line_name);
    assert.equal(batched[1]!.params[5], 'ext_link_maps_soba');
    assert.equal(batched[1]!.params[6], 2);
  });

  it('プレビュー・Bot・通常管理者送信はD1へ書かず除外し、認証済みdevモードのみdev_internalへ分離記録する', async () => {
    const { db, batched } = createRecordingMockDb();
    const payload = JSON.stringify({
      events: [
        {
          anon_id: '11111111-2222-4333-8444-555555555555',
          session_id: 'sess_abcdef1234',
          seq_no: 1,
          event_name: 'session_start',
          props: { is_returning: false },
        },
      ],
    });

    const previewRes = await worker.fetch(
      new Request('http://localhost/api/telemetry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Basic ' + btoa('dev:pass'),
        },
        body: payload,
      }),
      { DB: db, PREVIEW_USER: 'dev', PREVIEW_PASS: 'pass' }
    );
    assert.equal(previewRes.status, 202);
    assert.equal(((await previewRes.json()) as { ignored?: string }).ignored, 'preview');

    const botRes = await worker.fetch(
      new Request('http://localhost/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Googlebot/2.1' },
        body: payload,
      }),
      { DB: db }
    );
    assert.equal(botRes.status, 202);
    assert.equal(((await botRes.json()) as { ignored?: string }).ignored, 'bot');

    const adminNormalRes = await worker.fetch(
      new Request('http://localhost/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'secret' },
        body: payload,
      }),
      { DB: db, ADMIN_TOKEN: 'secret' }
    );
    assert.equal(adminNormalRes.status, 202);
    assert.equal(((await adminNormalRes.json()) as { ignored?: string }).ignored, 'admin');

    // 部外者が X-Telemetry-Mode: dev を偽装しても 403 で拒否されること
    const fakeDevRes = await worker.fetch(
      new Request('http://localhost/api/telemetry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telemetry-Mode': 'dev',
          'X-Admin-Token': 'wrong-token',
        },
        body: payload,
      }),
      { DB: db, ADMIN_TOKEN: 'secret' }
    );
    assert.equal(fakeDevRes.status, 403);
    assert.equal(batched.length, 0);

    // 正当な ADMIN_TOKEN + X-Telemetry-Mode: dev は dev_internal 枠で記録されること
    const validDevRes = await worker.fetch(
      new Request('http://localhost/api/telemetry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telemetry-Mode': 'dev',
          'X-Admin-Token': 'secret',
        },
        body: payload,
      }),
      { DB: db, ADMIN_TOKEN: 'secret' }
    );
    assert.equal(validDevRes.status, 202);
    const validDevBody = (await validDevRes.json()) as { ok: boolean; app_phase: string; accepted_events: number };
    assert.equal(validDevBody.app_phase, DEV_INTERNAL_APP_PHASE);
    assert.equal(validDevBody.accepted_events, 1);
    assert.equal(batched.length, 1);
    assert.equal(batched[0]!.params[3], DEV_INTERNAL_APP_PHASE);
  });

  it('GET /api/admin/telemetry/export は管理者認証必須で CSV/NDJSON を安全に出力する', async () => {
    const sampleRows = [
      {
        event_date_jst: '2026-09-22',
        day_type: 'holiday',
        app_phase: CURRENT_APP_PHASE,
        station_id: 'st_tokyo',
        line_name: '=CMD()テスト線',
        metric_type: 'ext_link_maps_soba',
        hit_count: 12,
      },
    ];
    const { db, queried } = createRecordingMockDb(sampleRows);

    const unauth = await worker.fetch(
      new Request('http://localhost/api/admin/telemetry/export?table=station_interest&format=csv'),
      { DB: db, ADMIN_TOKEN: 'top-secret' }
    );
    assert.equal(unauth.status, 403);

    const csvRes = await worker.fetch(
      new Request(
        'http://localhost/api/admin/telemetry/export?table=station_interest&format=csv&from=2026-09-01&to=2026-09-30&min_count=5',
        { headers: { 'X-Admin-Token': 'top-secret' } }
      ),
      { DB: db, ADMIN_TOKEN: 'top-secret' }
    );
    assert.equal(csvRes.status, 200);
    assert.equal(csvRes.headers.get('Cache-Control'), 'no-store');
    assert.match(csvRes.headers.get('Content-Type') || '', /text\/csv/);
    const csvText = await csvRes.text();
    assert.match(csvText, /'=CMD\(\)テスト線/);
    assert.equal(queried[0]!.params.includes(5), true);

    const ndjsonRes = await worker.fetch(
      new Request('http://localhost/api/admin/telemetry/export?table=station_interest&format=ndjson', {
        headers: { Authorization: 'Bearer top-secret' },
      }),
      { DB: db, ADMIN_TOKEN: 'top-secret' }
    );
    assert.equal(ndjsonRes.status, 200);
    const parsed = JSON.parse((await ndjsonRes.text()).trim());
    assert.equal(parsed.hit_count, 12);

    assert.equal(escapeCsvCell('+1+1'), "'+1+1");
  });
});
