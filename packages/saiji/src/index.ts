import { Hono } from 'hono';
import { renderSaijiHtml } from './ui';

// ntf-core の NtfService RPC インターフェース定義
interface NtfRpcService {
  getPrefectureCoverage(): Promise<unknown[]>;
  getMunicipalityCoverage(prefCode: string): Promise<unknown[]>;
  voteMunicipalityRequest(
    prefCode: string,
    muniCode: string,
    voterHash?: string
  ): Promise<{ vote_count: number; threshold: number; already_voted?: boolean }>;
  findNearestStops(lat: number, lng: number, radiusKm?: number, limit?: number): Promise<unknown[]>;
}

type Bindings = {
  NTF: NtfRpcService;
};

const app = new Hono<{ Bindings: Bindings }>();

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

export default app;