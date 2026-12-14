import { Hono } from 'hono';
import { basicAuth } from 'hono/basic-auth';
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

type CloudflareSubtleCrypto = SubtleCrypto & {
  timingSafeEqual?: (a: ArrayBufferView | ArrayBuffer, b: ArrayBufferView | ArrayBuffer) => boolean;
};

const app = new Hono<{ Bindings: AppBindings }>();

function isValidToken(provided: string, expected: string): boolean {
  if (!provided || provided.length !== expected.length) {
    return false;
  }
  const encoder = new TextEncoder();
  const a = encoder.encode(provided);
  const b = encoder.encode(expected);

  const subtle = crypto.subtle as CloudflareSubtleCrypto;
  if (typeof subtle.timingSafeEqual === 'function') {
    return subtle.timingSafeEqual(a, b);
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

app.use('*', async (c, next) => {
  await next();
  c.res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  c.res.headers.set('X-Content-Type-Options', 'nosniff');
  c.res.headers.set('X-Frame-Options', 'SAMEORIGIN');
  c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
});

app.use('*', async (c, next) => {
  if (!c.env.PREVIEW_USER || !c.env.PREVIEW_PASS) {
    return next();
  }

  const cache =
    typeof caches !== 'undefined'
      ? (caches as unknown as { default?: Cache }).default
      : undefined;

  const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'local-dev';
  const ua = c.req.header('User-Agent') || 'unknown';
  const clientHash = await computeClientHash(ip, ua, 'urt-saiji-auth-rl-v1');
  const failKey = new Request(`https://auth-rl.urt-lab.internal/${clientHash}`);

  let failCount = 0;
  if (cache) {
    const hit = await cache.match(failKey);
    if (hit) {
      failCount = Number(await hit.text()) || 0;
      if (failCount >= 20) {
        return c.text('Too Many Failed Attempts. Please wait 10 minutes.', 429, {
          'Retry-After': '600',
        });
      }
    }
  }

  const auth = basicAuth({
    username: c.env.PREVIEW_USER,
    password: c.env.PREVIEW_PASS,
    realm: 'saiji-preview',
  });

  const authResult = await auth(c, next);

  if (cache && c.res.status === 401) {
    await cache.put(
      failKey,
      new Response(String(failCount + 1), {
        headers: { 'Cache-Control': 'public, max-age=600' },
      })
    );
  }

  return authResult;
});

function checkAdminAuth(
  headerAuth: string | undefined,
  headerToken: string | undefined,
  expected: string | undefined
): boolean {
  if (!expected) return true;
  const bearer = headerAuth && headerAuth.startsWith('Bearer ') ? headerAuth.slice(7).trim() : '';
  const provided = bearer || (headerToken || '').trim();
  return isValidToken(provided, expected);
}

app.onError((err, c) => {
  console.error('Unhandled API Error:', err);
  return c.json(
    {
      error: 'サーバー内部処理でエラーが発生しました',
      detail: err instanceof Error ? err.message : 'Unknown error',
    },
    500
  );
});

app.get('/', (c) => c.html(renderSaijiHtml()));
app.get('/saiji', (c) => c.html(renderSaijiHtml()));
app.get('/saiji/', (c) => c.html(renderSaijiHtml()));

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

  const cache = typeof caches !== 'undefined' ? (caches as unknown as { default?: Cache }).default : undefined;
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

app.post('/saiji/api/events', async (c) => {
  if (!checkAdminAuth(c.req.header('Authorization'), c.req.header('X-Admin-Token'), c.env.ADMIN_TOKEN)) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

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

/**
 * 双方向インジェストAPI（軸A: venue_official / 軸B: brand_official）
 */
app.post('/saiji/api/admin/ingest', async (c) => {
  if (!checkAdminAuth(c.req.header('Authorization'), c.req.header('X-Admin-Token'), c.env.ADMIN_TOKEN)) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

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

app.get('/saiji/api/admin/ingest-logs', async (c) => {
  if (!checkAdminAuth(c.req.header('Authorization'), c.req.header('X-Admin-Token'), c.env.ADMIN_TOKEN)) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const logs = await c.env.DB.prepare(
    `SELECT id, source_id, axis_type, status, inserted_count, merged_count, quarantined_count, error_details_json, executed_at
     FROM saiji_ingest_logs
     ORDER BY executed_at DESC
     LIMIT 30`
  ).all();
  return c.json(logs.results ?? []);
});

app.post('/saiji/api/admin/sync', async (c) => {
  if (!checkAdminAuth(c.req.header('Authorization'), c.req.header('X-Admin-Token'), c.env.ADMIN_TOKEN)) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const [ntfResult, saijiResult] = await Promise.all([
    c.env.NTF.triggerSync(),
    runScheduledSaijiSync(c.env.DB),
  ]);
  return c.json({ ntf: ntfResult, saiji: saijiResult });
});

app.get('/saiji/api/admin/activations', async (c) => {
  if (!checkAdminAuth(c.req.header('Authorization'), c.req.header('X-Admin-Token'), c.env.ADMIN_TOKEN)) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const logs = await c.env.NTF.getRecentActivations(20);
  return c.json(logs);
});

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: AppBindings, ctx: ExecutionContext) {
    ctx.waitUntil(runScheduledSaijiSync(env.DB));
  },
};