import { Hono, MiddlewareHandler } from 'hono';
import { basicAuth } from 'hono/basic-auth';
import { HTTPException } from 'hono/http-exception';
import { renderSaijiHtml } from './ui';
import {
  SaijiBindings,
  listGenres,
  discoverNearby,
  parseAndValidateDiscoverParams,
  getEventWithAccess,
  createEventWithVenue,
} from './events';
import { isValidJapanCoordinate, normalizeMuniCode, normalizePrefCode } from './validator';
import { ingestBrandPopups, ingestVenueEvents, runScheduledSaijiSync } from './ingest';

type AppBindings = SaijiBindings & {
  PREVIEW_USER?: string;
  PREVIEW_PASS?: string;
};

const app = new Hono<{ Bindings: AppBindings }>();

function isValidToken(provided: unknown, expected: unknown): boolean {
  if (typeof provided !== 'string' || typeof expected !== 'string') {
    return false;
  }
  if (!provided || !expected) {
    return false;
  }
  const encoder = new TextEncoder();
  const a = encoder.encode(provided);
  const b = encoder.encode(expected);
  if (a.length !== b.length) {
    return false;
  }

  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function computeClientHash(ip: string, ua: string, salt: string): Promise<string> {
  const raw = `${salt}:${ip}:${ua}`;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getDefaultCache(): Cache | undefined {
  return typeof caches !== 'undefined'
    ? (caches as unknown as { default?: Cache }).default
    : undefined;
}

/**
 * 管理系API専用の X-Admin-Token 認証ミドルウェア
 */
const requireAdminToken: MiddlewareHandler<{ Bindings: AppBindings }> = async (c, next) => {
  const expected = typeof c.env.ADMIN_TOKEN === 'string' ? c.env.ADMIN_TOKEN.trim() : '';
  if (!expected) {
    return next();
  }
  const provided = (c.req.header('X-Admin-Token') || '').trim();
  if (!isValidToken(provided, expected)) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  return next();
};

// 共通セキュリティヘッダ
app.use('*', async (c, next) => {
  await next();
  c.res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  c.res.headers.set('X-Content-Type-Options', 'nosniff');
  c.res.headers.set('X-Frame-Options', 'SAMEORIGIN');
  c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
});

// プレビュー環境向け Hono 標準 Basic 認証（管理系ルートは X-Admin-Token で保護するため除外）
app.use('*', async (c, next) => {
  const previewUser = typeof c.env.PREVIEW_USER === 'string' ? c.env.PREVIEW_USER.trim() : '';
  const previewPass = typeof c.env.PREVIEW_PASS === 'string' ? c.env.PREVIEW_PASS.trim() : '';
  if (!previewUser || !previewPass) {
    return next();
  }

  const pathname = new URL(c.req.url).pathname;
  const isAdminRoute =
    pathname.startsWith('/saiji/api/admin/') ||
    (pathname === '/saiji/api/events' && c.req.method === 'POST');

  if (isAdminRoute) {
    return next();
  }

  const cache = getDefaultCache();
  const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'local-dev';
  const ua = c.req.header('User-Agent') || 'unknown';
  const clientHash = await computeClientHash(ip, ua, 'urt-saiji-auth-rl-v1');
  const failKey = new Request(`https://auth-rl.urt-lab.internal/${clientHash}`);

  let failCount = 0;
  if (cache) {
    try {
      const hit = await cache.match(failKey);
      if (hit) {
        failCount = Number(await hit.text()) || 0;
        if (failCount >= 20) {
          return c.text('Too Many Failed Attempts. Please wait 10 minutes.', 429, {
            'Retry-After': '600',
          });
        }
      }
    } catch {
      // キャッシュ読み取りエラー時は認証処理を継続
    }
  }

  const auth = basicAuth({
    username: previewUser,
    password: previewPass,
    realm: 'saiji-preview',
  });

  try {
    await auth(c, next);
  } catch (err) {
    if (err instanceof HTTPException && err.status === 401 && cache) {
      try {
        await cache.put(
          failKey,
          new Response(String(failCount + 1), {
            headers: { 'Cache-Control': 'public, max-age=600' },
          })
        );
      } catch {
        // キャッシュ書き込みエラー時はそのまま401応答を返却
      }
    }
    throw err;
  }
});

// グローバルエラーハンドラ（Hono の HTTPException は本来のステータスコードでそのまま返却）
app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  console.error('Unhandled API Error:', err);
  return c.json({ error: 'サーバー内部処理でエラーが発生しました' }, 500);
});

// UI エントリポイント
app.get('/', (c) => c.html(renderSaijiHtml()));
app.get('/saiji', (c) => c.html(renderSaijiHtml()));
app.get('/saiji/', (c) => c.html(renderSaijiHtml()));

// 交通カバレッジ・リクエスト投票API
app.get('/saiji/api/coverage', async (c) => {
  try {
    const data = await c.env.NTF.getPrefectureCoverage();
    return c.json(data);
  } catch (err) {
    console.error('NTF getPrefectureCoverage error:', err);
    return c.json({ error: '交通カバレッジ情報の取得に失敗しました' }, 502);
  }
});

app.get('/saiji/api/coverage/:prefCode', async (c) => {
  const prefCode = normalizePrefCode(c.req.param('prefCode'));
  if (!prefCode) {
    return c.json({ error: '都道府県コード（01〜47）が不正です' }, 400);
  }
  try {
    const data = await c.env.NTF.getMunicipalityCoverage(prefCode);
    return c.json(data);
  } catch (err) {
    console.error('NTF getMunicipalityCoverage error:', err);
    return c.json({ error: '市区町村カバレッジ情報の取得に失敗しました' }, 502);
  }
});

app.post('/saiji/api/vote', async (c) => {
  let body: { prefCode?: unknown; muniCode?: unknown };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'リクエストボディが有効なJSONではありません' }, 400);
  }

  const prefCode = normalizePrefCode(body.prefCode);
  const muniCode = normalizeMuniCode(body.muniCode);
  if (!prefCode || !muniCode || !muniCode.startsWith(prefCode)) {
    return c.json({ error: 'prefCode または muniCode が不正です' }, 400);
  }

  const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'local-dev';
  const ua = c.req.header('User-Agent') || 'unknown';
  const voterHash = await computeClientHash(ip, ua, `urt-saiji-vote-v1:${muniCode}`);

  const cache = getDefaultCache();
  const cacheKey = new Request(`https://vote-guard.urt-lab.internal/${voterHash}`);
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const cached = await hit.json<{ vote_count: number; threshold: number }>();
      return c.json({ ...cached, already_voted: true });
    }
  }

  const result = await c.env.NTF.voteMunicipalityRequest(prefCode, muniCode, voterHash);

  if (cache) {
    await cache.put(
      cacheKey,
      new Response(JSON.stringify(result), {
        headers: { 'Cache-Control': 'public, max-age=31536000' },
      })
    );
  }

  return c.json(result);
});

app.get('/saiji/api/nearest', async (c) => {
  const lat = Number(c.req.query('lat') ?? '35.6909');
  const lng = Number(c.req.query('lng') ?? '139.7003');
  const radius = Number(c.req.query('radius') ?? '2.0');

  if (!isValidJapanCoordinate(lat, lng)) {
    return c.json({ error: '緯度・経度が日本国内の有効範囲外です' }, 400);
  }
  if (!Number.isFinite(radius) || radius <= 0 || radius > 20) {
    return c.json({ error: 'radius は 0〜20km の範囲で指定してください' }, 400);
  }

  try {
    const data = await c.env.NTF.findNearestStops(lat, lng, radius, 10);
    return c.json(data);
  } catch (err) {
    console.error('NTF findNearestStops error:', err);
    return c.json({ error: '最寄り駅・バス停の検索に失敗しました' }, 502);
  }
});

// 公開探索API（3軸探索・催事一覧・詳細）
app.get('/saiji/api/genres', async (c) => {
  const genres = await listGenres(c.env.DB);
  return c.json(genres);
});

app.get('/saiji/api/discover', async (c) => {
  const url = new URL(c.req.url);
  const parsed = parseAndValidateDiscoverParams(url.searchParams);
  if (!parsed.ok) {
    return c.json({ error: parsed.error }, 400);
  }
  const result = await discoverNearby(c.env.DB, parsed.params);
  return c.json(result);
});

app.get('/saiji/api/events', async (c) => {
  const url = new URL(c.req.url);
  const parsed = parseAndValidateDiscoverParams(url.searchParams);
  if (!parsed.ok) {
    return c.json({ error: parsed.error }, 400);
  }
  const result = await discoverNearby(c.env.DB, parsed.params);
  return c.json(result.events);
});

app.get('/saiji/api/events/:id', async (c) => {
  const id = c.req.param('id');
  const radius = Number(c.req.query('radius') ?? '2.0');
  if (!Number.isFinite(radius) || radius <= 0 || radius > 20) {
    return c.json({ error: 'radius は 0〜20km の範囲で指定してください' }, 400);
  }

  const result = await getEventWithAccess(c.env, id, radius, 10);
  if (!result) {
    return c.json({ error: '指定された催事が見つかりません' }, 404);
  }
  return c.json(result);
});

// 管理系API（X-Admin-Token ミドルウェアで一括保護）
app.use('/saiji/api/admin/*', requireAdminToken);

app.post('/saiji/api/events', requireAdminToken, async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: '有効なJSONボディが必要です' }, 400);
  }

  try {
    const created = await createEventWithVenue(c.env.DB, body);
    return c.json(created, 201);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid request';
    return c.json({ error: message }, 400);
  }
});

app.get('/saiji/api/admin/health', async (c) => {
  const [venues, events, genres, brands, exhibitors, sources, logs] = await Promise.all([
    c.env.DB.prepare('SELECT COUNT(*) AS cnt FROM saiji_venues').first<{ cnt: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS cnt FROM saiji_events').first<{ cnt: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS cnt FROM saiji_genres').first<{ cnt: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS cnt FROM saiji_brands').first<{ cnt: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS cnt FROM saiji_event_exhibitors').first<{ cnt: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS cnt FROM saiji_data_sources WHERE status = 'active'").first<{ cnt: number }>(),
    c.env.DB.prepare(
      'SELECT id, source_id, axis_type, status, inserted_count, merged_count, quarantined_count, executed_at FROM saiji_ingest_logs ORDER BY executed_at DESC LIMIT 5'
    ).all(),
  ]);

  let ntfStatus: 'ok' | 'error' = 'ok';
  let ntfPrefCount = 0;
  try {
    const cov = await c.env.NTF.getPrefectureCoverage();
    ntfPrefCount = Array.isArray(cov) ? cov.length : 0;
  } catch {
    ntfStatus = 'error';
  }

  return c.json({
    ok: ntfStatus === 'ok',
    admin_token_configured: Boolean(c.env.ADMIN_TOKEN),
    ntf_service_binding: {
      status: ntfStatus,
      prefecture_records: ntfPrefCount,
    },
    d1_counts: {
      venues: Number(venues?.cnt ?? 0),
      events: Number(events?.cnt ?? 0),
      genres: Number(genres?.cnt ?? 0),
      brands: Number(brands?.cnt ?? 0),
      exhibitors: Number(exhibitors?.cnt ?? 0),
      active_sources: Number(sources?.cnt ?? 0),
    },
    recent_ingest_logs: logs.results ?? [],
    checked_at: new Date().toISOString(),
  });
});

app.post('/saiji/api/admin/ingest', async (c) => {
  let body: { axis?: unknown; source_id?: unknown; records?: unknown };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: '有効なJSONボディが必要です' }, 400);
  }

  if (body.axis !== 'venue_official' && body.axis !== 'brand_official') {
    return c.json({ error: "axis は 'venue_official' または 'brand_official' を指定してください" }, 400);
  }
  if (!Array.isArray(body.records) || body.records.length === 0 || body.records.length > 200) {
    return c.json({ error: 'records は 1〜200件の配列で指定してください' }, 400);
  }

  const sourceId =
    typeof body.source_id === 'string' && body.source_id.trim()
      ? body.source_id.trim().slice(0, 64)
      : body.axis;

  const result =
    body.axis === 'venue_official'
      ? await ingestVenueEvents(c.env.DB, sourceId, body.records)
      : await ingestBrandPopups(c.env.DB, sourceId, body.records);

  return c.json(result, result.status === 'failed' ? 422 : 200);
});

app.delete('/saiji/api/admin/cleanup-tests', async (c) => {
  const targetSource = (c.req.query('source_id') || 'manual-smoke-test').trim();
  if (!targetSource.startsWith('manual-smoke-') && !targetSource.startsWith('test-')) {
    return c.json(
      { error: "安全のため source_id は 'manual-smoke-' または 'test-' で始まるもののみ削除可能です" },
      400
    );
  }

  const delExhibitors = await c.env.DB.prepare(
    `DELETE FROM saiji_event_exhibitors
     WHERE event_id IN (
       SELECT id FROM saiji_events
       WHERE title LIKE 'スモークテスト%' OR external_id LIKE ?
     )`
  )
    .bind(`${targetSource}:%`)
    .run();

  const delEvents = await c.env.DB.prepare(
    `DELETE FROM saiji_events
     WHERE title LIKE 'スモークテスト%' OR external_id LIKE ?`
  )
    .bind(`${targetSource}:%`)
    .run();

  const delOrphanTestBrands = await c.env.DB.prepare(
    `DELETE FROM saiji_brands
     WHERE normalized_name LIKE 'テスト%'
       AND id NOT IN (SELECT DISTINCT brand_id FROM saiji_event_exhibitors)`
  ).run();

  const delTestLogs = await c.env.DB.prepare(
    'DELETE FROM saiji_ingest_logs WHERE source_id = ?'
  )
    .bind(targetSource)
    .run();

  return c.json({
    ok: true,
    source_id: targetSource,
    deleted: {
      exhibitors: delExhibitors.meta?.changes ?? 0,
      events: delEvents.meta?.changes ?? 0,
      test_brands: delOrphanTestBrands.meta?.changes ?? 0,
      ingest_logs: delTestLogs.meta?.changes ?? 0,
    },
  });
});

app.get('/saiji/api/admin/ingest-logs', async (c) => {
  const logs = await c.env.DB.prepare(
    `SELECT id, source_id, axis_type, status, inserted_count, merged_count, quarantined_count, error_details_json, executed_at
     FROM saiji_ingest_logs
     ORDER BY executed_at DESC
     LIMIT 30`
  ).all();
  return c.json(logs.results ?? []);
});

app.post('/saiji/api/admin/sync', async (c) => {
  const [ntfResult, saijiResult] = await Promise.all([
    c.env.NTF.triggerSync(),
    runScheduledSaijiSync(c.env.DB),
  ]);
  return c.json({ ntf: ntfResult, saiji: saijiResult });
});

app.get('/saiji/api/admin/activations', async (c) => {
  const logs = await c.env.NTF.getRecentActivations(20);
  return c.json(logs);
});

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: AppBindings, ctx: ExecutionContext) {
    ctx.waitUntil(runScheduledSaijiSync(env.DB));
  },
};