import { Hono } from 'hono';
import { basicAuth } from 'hono/basic-auth';
import { AiBinding, extractSaijiFromHtml } from './ai_extractor';
import { NtfBinding, safeJsonArray, searchFoodDiscovery } from './events';
import { ingestSaijiCandidates, runScheduledSaijiSync } from './ingest';
import { renderSaijiPage } from './ui';
import { RawSaijiCandidate } from './validator';

interface NtfCoverageBinding extends NtfBinding {
  getPrefectureCoverage(): Promise<unknown[]>;
  getMunicipalityCoverage(prefCode: string): Promise<unknown[]>;
  voteMunicipalityRequest(prefCode: string, muniCode: string): Promise<{ vote_count: number; threshold: number }>;
  getRecentActivations(limit?: number): Promise<unknown[]>;
}

interface Env {
  DB: D1Database;
  AI?: AiBinding;
  NTF: NtfCoverageBinding;
  BASIC_USER?: string;
  BASIC_PASS?: string;
}

const app = new Hono<{ Bindings: Env }>();

app.use('*', async (c, next) => {
  if (c.env.BASIC_USER && c.env.BASIC_PASS) {
    return basicAuth({ username: c.env.BASIC_USER, password: c.env.BASIC_PASS })(c, next);
  }
  return next();
});

app.get('/', (c) => c.html(renderSaijiPage()));
app.get('/saiji', (c) => c.html(renderSaijiPage()));
app.get('/saiji/api/coverage', async (c) => c.json(await c.env.NTF.getPrefectureCoverage()));
app.get('/saiji/api/coverage/:prefCode', async (c) => c.json(await c.env.NTF.getMunicipalityCoverage(c.req.param('prefCode'))));

app.post('/saiji/api/vote', async (c) => {
  const body = await c.req.json<{ pref_code?: string; muni_code?: string }>();
  if (!body.pref_code || !body.muni_code) return c.json({ error: 'pref_code and muni_code are required' }, 400);
  return c.json(await c.env.NTF.voteMunicipalityRequest(body.pref_code, body.muni_code));
});

app.get('/saiji/api/postal', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  const digits = q.replace(/[^0-9]/g, '');
  if (digits.length === 7) {
    const res = await fetch(`https://geoapi.heartrails.com/api/json?method=searchByPostal&postal=${digits}`);
    if (res.ok) {
      const data = await res.json<{ response?: { location?: Array<{ prefecture: string; city: string; town: string; x: string; y: string }> } }>();
      const loc = data.response?.location?.[0];
      if (loc) {
        return c.json({
          postal: digits,
          label: `${loc.prefecture}${loc.city}${loc.town}`,
          lat: Number(loc.y),
          lng: Number(loc.x),
        });
      }
    }
  }
  if (q.length >= 2) {
    const res = await fetch(`https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(q)}`);
    if (res.ok) {
      const hits = await res.json<Array<{ geometry: { coordinates: [number, number] }; properties: { title: string } }>>();
      if (hits?.[0]) {
        return c.json({
          label: hits[0].properties.title,
          lat: hits[0].geometry.coordinates[1],
          lng: hits[0].geometry.coordinates[0],
        });
      }
    }
  }
  return c.json({ error: '指定された郵便番号または地名が見つかりませんでした' }, 404);
});

app.get('/saiji/api/discover', async (c) => {
  const latStr = c.req.query('lat');
  const lngStr = c.req.query('lng');
  return c.json(await searchFoodDiscovery(c.env.DB, c.env.NTF, {
    lat: latStr ? Number(latStr) : undefined,
    lng: lngStr ? Number(lngStr) : undefined,
    radiusKm: c.req.query('radius') ? Number(c.req.query('radius')) : 15,
    prefCode: c.req.query('pref'),
    muniCode: c.req.query('muni'),
    genreId: c.req.query('genre'),
    keyword: c.req.query('q'),
    ongoingOnly: c.req.query('ongoing') === '1',
    limit: c.req.query('limit') ? Number(c.req.query('limit')) : 40,
  }));
});

app.post('/saiji/api/admin/ingest', async (c) => {
  const body = await c.req.json<{
    source_id?: string;
    axis_type?: 'venue_official' | 'brand_official';
    default_venue_id?: string;
    default_brand_id?: string;
    events?: RawSaijiCandidate[];
  }>();
  if (!body.axis_type || !Array.isArray(body.events)) {
    return c.json({ error: 'axis_type ("venue_official" | "brand_official") and events[] are required' }, 400);
  }
  return c.json(await ingestSaijiCandidates(
    c.env.DB,
    body.source_id ?? `manual_${body.axis_type}`,
    body.axis_type,
    body.events,
    { venueId: body.default_venue_id, brandId: body.default_brand_id }
  ));
});

app.post('/saiji/api/admin/extract-url', async (c) => {
  if (!c.env.AI) return c.json({ error: 'Workers AI binding (AI) is not configured' }, 503);
  const body = await c.req.json<{
    url?: string;
    source_id?: string;
    axis_type?: 'venue_official' | 'brand_official';
    default_venue_id?: string;
    default_brand_id?: string;
    venue_name?: string;
    pref_code?: string;
    brand_name?: string;
    dry_run?: boolean;
  }>();
  if (!body.url || !body.axis_type) return c.json({ error: 'url and axis_type are required' }, 400);

  const pageRes = await fetch(body.url, { headers: { 'User-Agent': 'SaijiFoodDiscoveryBot/1.0' } });
  if (!pageRes.ok) return c.json({ error: `Failed to fetch URL: HTTP ${pageRes.status}` }, 502);

  const candidates = await extractSaijiFromHtml(c.env.AI, await pageRes.text(), body.url, {
    venueName: body.venue_name,
    prefCode: body.pref_code,
    brandName: body.brand_name,
  });

  if (body.dry_run) return c.json({ dry_run: true, extracted_count: candidates.length, candidates });

  const summary = await ingestSaijiCandidates(
    c.env.DB,
    body.source_id ?? `ai_extract_${body.axis_type}`,
    body.axis_type,
    candidates,
    { venueId: body.default_venue_id, brandId: body.default_brand_id }
  );
  return c.json({ extracted_count: candidates.length, candidates, ingest: summary });
});

app.post('/saiji/api/admin/sources', async (c) => {
  const body = await c.req.json<{
    source_id: string;
    axis_type: 'venue_official' | 'brand_official';
    name: string;
    feed_url: string;
    default_venue_id?: string;
    default_brand_id?: string;
  }>();
  if (!body.source_id || !body.axis_type || !body.name || !body.feed_url) {
    return c.json({ error: 'source_id, axis_type, name, feed_url are required' }, 400);
  }
  await c.env.DB.prepare(`
    INSERT INTO saiji_data_sources (source_id, axis_type, name, feed_url, default_venue_id, default_brand_id, status)
    VALUES (?, ?, ?, ?, ?, ?, 'active')
    ON CONFLICT(source_id) DO UPDATE SET
      axis_type = excluded.axis_type, name = excluded.name, feed_url = excluded.feed_url,
      default_venue_id = excluded.default_venue_id, default_brand_id = excluded.default_brand_id, status = 'active'
  `).bind(body.source_id, body.axis_type, body.name, body.feed_url, body.default_venue_id ?? null, body.default_brand_id ?? null).run();
  return c.json({ ok: true, source_id: body.source_id });
});

app.get('/saiji/api/admin/ingest-logs', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, source_id, axis_type, status, inserted_count, merged_count, quarantined_count, error_details_json, executed_at FROM saiji_ingest_logs ORDER BY executed_at DESC LIMIT 30`
  ).all<any>();
  return c.json(results.map((r) => ({ ...r, errors: safeJsonArray<string>(r.error_details_json) })));
});

app.get('/saiji/api/admin/sync-now', async (c) => c.json(await runScheduledSaijiSync(c.env.DB, c.env.AI)));
app.get('/saiji/api/admin/ntf-activations', async (c) => c.json(await c.env.NTF.getRecentActivations(20)));

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduledSaijiSync(env.DB, env.AI));
  },
};
