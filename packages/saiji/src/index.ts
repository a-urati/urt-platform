import { Hono } from 'hono';
import { basicAuth } from 'hono/basic-auth';
import { renderSaijiHtml } from './ui';
import {
  SaijiBindings,
  listGenres,
  discoverNearby,
  getEventWithAccess,
  createEventWithVenue,
} from './events';

type AppBindings = SaijiBindings & {
  PREVIEW_USER?: string;
  PREVIEW_PASS?: string;
};

const app = new Hono<{ Bindings: AppBindings }>();

function isValidToken(provided: string, expected: string): boolean {
  if (!provided || provided.length !== expected.length) {
    return false;
  }
  const encoder = new TextEncoder();
  return crypto.subtle.timingSafeEqual(
    encoder.encode(provided),
    encoder.encode(expected)
  );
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

function checkAdminAuth(headerAuth: string | undefined, headerToken: string | undefined, expected: string | undefined): boolean {
  if (!expected) return true;
  const bearer = headerAuth && headerAuth.startsWith('Bearer ') ? headerAuth.slice(7).trim() : '';
  const provided = bearer || (headerToken || '').trim();
  return isValidToken(provided, expected);
}

app.get('/', (c) => c.html(renderSaijiHtml()));
app.get('/saiji', (c) => c.html(renderSaijiHtml()));
app.get('/saiji/', (c) => c.html(renderSaijiHtml()));

app.get('/saiji/api/coverage', async (c) => {
  const data = await c.env.NTF.getPrefectureCoverage();
  return c.json(data);
});

app.get('/saiji/api/coverage/:prefCode', async (c) => {
  const prefCode = c.req.param('prefCode');
  const data = await c.env.NTF.getMunicipalityCoverage(prefCode);
  return c.json(data);
});

app.post('/saiji/api/vote', async (c) => {
  const body = await c.req.json<{ prefCode: string; muniCode: string }>();
  if (!body.prefCode || !body.muniCode) {
    return c.json({ error: 'prefCode and muniCode are required' }, 400);
  }

  const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'local-dev';
  const ua = c.req.header('User-Agent') || 'unknown';
  const voterHash = await computeClientHash(ip, ua, `urt-saiji-vote-v1:${body.muniCode}`);

  const cache = typeof caches !== 'undefined' ? (caches as unknown as { default?: Cache }).default : undefined;
  const cacheKey = new Request(`https://vote-guard.urt-lab.internal/${voterHash}`);
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const cached = await hit.json<{ vote_count: number; threshold: number }>();
      return c.json({ ...cached, already_voted: true });
    }
  }

  const result = await c.env.NTF.voteMunicipalityRequest(body.prefCode, body.muniCode, voterHash);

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
  const lat = Number(c.req.query('lat') ?? '35.7027');
  const lng = Number(c.req.query('lng') ?? '139.5608');
  const radius = Number(c.req.query('radius') ?? '2.0');
  const data = await c.env.NTF.findNearestStops(lat, lng, radius, 10);
  return c.json(data);
});

app.get('/saiji/api/genres', async (c) => {
  const genres = await listGenres(c.env.DB);
  return c.json(genres);
});

app.get('/saiji/api/discover', async (c) => {
  const latStr = c.req.query('lat');
  const lngStr = c.req.query('lng');
  const lat = latStr !== undefined && latStr !== '' ? Number(latStr) : undefined;
  const lng = lngStr !== undefined && lngStr !== '' ? Number(lngStr) : undefined;
  const radiusKm = Number(c.req.query('radius') ?? '15');
  const genreId = c.req.query('genre') || undefined;
  const venueId = c.req.query('venue') || undefined;
  const brandId = c.req.query('brand') || undefined;
  const q = c.req.query('q') || undefined;
  const eatInOnly = c.req.query('eat_in') === '1';
  const stationDirectOnly = c.req.query('station_direct') === '1';

  const result = await discoverNearby(c.env.DB, {
    lat,
    lng,
    radiusKm,
    genreId,
    venueId,
    brandId,
    q,
    eatInOnly,
    stationDirectOnly,
  });
  return c.json(result);
});

app.get('/saiji/api/events', async (c) => {
  const q = c.req.query('q') || undefined;
  const category = c.req.query('category') || undefined;
  const result = await discoverNearby(c.env.DB, { genreId: category, q });
  return c.json(result.events);
});

app.get('/saiji/api/events/:id', async (c) => {
  const id = c.req.param('id');
  const radius = Number(c.req.query('radius') ?? '2.0');
  const result = await getEventWithAccess(c.env, id, radius, 10);
  if (!result) {
    return c.json({ error: 'Event not found' }, 404);
  }
  return c.json(result);
});

app.post('/saiji/api/events', async (c) => {
  if (!checkAdminAuth(c.req.header('Authorization'), c.req.header('X-Admin-Token'), c.env.ADMIN_TOKEN)) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const body = await c.req.json();
  if (!body?.title || !body?.start_date) {
    return c.json({ error: 'title and start_date are required' }, 400);
  }

  try {
    const created = await createEventWithVenue(c.env.DB, body);
    return c.json(created, 201);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid request';
    return c.json({ error: message }, 400);
  }
});

app.post('/saiji/api/admin/sync', async (c) => {
  if (!checkAdminAuth(c.req.header('Authorization'), c.req.header('X-Admin-Token'), c.env.ADMIN_TOKEN)) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const result = await c.env.NTF.triggerSync();
  return c.json(result);
});

app.get('/saiji/api/admin/activations', async (c) => {
  if (!checkAdminAuth(c.req.header('Authorization'), c.req.header('X-Admin-Token'), c.env.ADMIN_TOKEN)) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  const logs = await c.env.NTF.getRecentActivations(20);
  return c.json(logs);
});

export default app;