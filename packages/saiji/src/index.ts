import { Hono } from 'hono';
import { renderSaijiHtml } from './ui';
import {
  SaijiBindings,
  listEvents,
  getEventWithAccess,
  createEventWithVenue,
} from './events';

const app = new Hono<{ Bindings: SaijiBindings }>();

async function computeVoterHash(ip: string, ua: string, muniCode: string): Promise<string> {
  const raw = `urt-saiji-vote-v1:${ip}:${ua}:${muniCode}`;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// ルートまたは /saiji 配下でUI画面を配信
app.get('/', (c) => c.html(renderSaijiHtml()));
app.get('/saiji', (c) => c.html(renderSaijiHtml()));
app.get('/saiji/', (c) => c.html(renderSaijiHtml()));

// 1. 全国47都道府県カバー率サマリ（Service Binding RPC経由）
app.get('/saiji/api/coverage', async (c) => {
  const data = await c.env.NTF.getPrefectureCoverage();
  return c.json(data);
});

// 2. 都道府県内の市区町村ドリルダウン
app.get('/saiji/api/coverage/:prefCode', async (c) => {
  const prefCode = c.req.param('prefCode');
  const data = await c.env.NTF.getMunicipalityCoverage(prefCode);
  return c.json(data);
});

// 3. バス路線追加リクエスト投票（重複投票防止付き）
app.post('/saiji/api/vote', async (c) => {
  const body = await c.req.json<{ prefCode: string; muniCode: string }>();
  if (!body.prefCode || !body.muniCode) {
    return c.json({ error: 'prefCode and muniCode are required' }, 400);
  }

  const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'local-dev';
  const ua = c.req.header('User-Agent') || 'unknown';
  const voterHash = await computeVoterHash(ip, ua, body.muniCode);

  // Cloudflare Cache API によるエッジレベルの重複連打防止（ローカルdevではcaches.defaultが未定義の場合があるためガード）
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

// 4. 催事会場周辺の最寄り駅・バス停検索
app.get('/saiji/api/nearest', async (c) => {
  const lat = Number(c.req.query('lat') ?? '35.7027');
  const lng = Number(c.req.query('lng') ?? '139.5608');
  const radius = Number(c.req.query('radius') ?? '2.0');
  const data = await c.env.NTF.findNearestStops(lat, lng, radius, 10);
  return c.json(data);
});

// 5. 催事一覧・条件検索API
app.get('/saiji/api/events', async (c) => {
  const pref = c.req.query('pref');
  const category = c.req.query('category');
  const q = c.req.query('q');
  const date = c.req.query('date');
  const events = await listEvents(c.env.DB, { pref, category, q, date });
  return c.json(events);
});

// 6. 催事詳細 ＋ 会場周辺の最寄り駅・バス停一括取得API
app.get('/saiji/api/events/:id', async (c) => {
  const id = c.req.param('id');
  const radius = Number(c.req.query('radius') ?? '2.0');
  const result = await getEventWithAccess(c.env, id, radius, 10);
  if (!result) {
    return c.json({ error: 'Event not found' }, 404);
  }
  return c.json(result);
});

// 7. 新規催事（および新規会場の同時登録）API
app.post('/saiji/api/events', async (c) => {
  if (c.env.ADMIN_TOKEN) {
    const authHeader = c.req.header('Authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const token = bearer || c.req.header('X-Admin-Token') || '';
    if (token !== c.env.ADMIN_TOKEN) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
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

// 8. バッチ同期・自動有効化の手動トリガー（RPC経由）
app.post('/saiji/api/admin/sync', async (c) => {
  if (c.env.ADMIN_TOKEN) {
    const authHeader = c.req.header('Authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const token = bearer || c.req.header('X-Admin-Token') || '';
    if (token !== c.env.ADMIN_TOKEN) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
  }
  const result = await c.env.NTF.triggerSync();
  return c.json(result);
});

// 9. 自動有効化履歴の取得（RPC経由）
app.get('/saiji/api/admin/activations', async (c) => {
  const logs = await c.env.NTF.getRecentActivations(20);
  return c.json(logs);
});

export default app;
