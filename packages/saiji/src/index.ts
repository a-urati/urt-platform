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
 * 2点間の直線距離（km）を計算（同名・別地点の駅/バス停分離判定用）
 */
function calcDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
    realm: 'u-app_preview',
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

// 7桁郵便番号（大口事業所個別番号含む）または任意ワード地点検索 ＋ NTF最寄り駅・バス停候補取得API
app.get('/saiji/api/postal', async (c) => {
  const rawQuery = (c.req.query('q') || c.req.query('code') || '').trim();
  if (!rawQuery) {
    return c.json({ error: '郵便番号（7桁）または駅名・地名を入力してください' }, 400);
  }

  const digitsOnly = rawQuery.replace(/[-ー－\s]/g, '');
  const isPostal = /^\d{7}$/.test(digitsOnly);

  let resolvedLabel = '';
  let resolvedCode = '';
  let lat = NaN;
  let lng = NaN;

  try {
    if (isPostal) {
      resolvedCode = `${digitsOnly.slice(0, 3)}-${digitsOnly.slice(3)}`;

      // 1. まず標準の町域郵便番号（HeartRails Geo API）を検索
      const hrRes = await fetch(
        `https://geoapi.heartrails.com/api/json?method=searchByPostal&postal=${digitsOnly}`,
        { headers: { 'User-Agent': 'urt-lab-saiji/1.0' } }
      );
      if (hrRes.ok) {
        const hrData = await hrRes.json<{
          response?: {
            location?: Array<{
              prefecture?: string;
              city?: string;
              town?: string;
              x?: string;
              y?: string;
            }>;
          };
        }>();
        const first = hrData?.response?.location?.[0];
        if (first) {
          lat = Number(first.y);
          lng = Number(first.x);
          resolvedLabel = `${first.prefecture ?? ''}${first.city ?? ''}${first.town ?? ''}`;
        }
      }

      // 2. 見つからない場合は大口事業所個別番号（postal-code-api）へフォールバック
      if (!isValidJapanCoordinate(lat, lng)) {
        const prefix = digitsOnly.slice(0, 3);
        const suffix = digitsOnly.slice(3);
        const corpRes = await fetch(
          `https://madefor.github.io/postal-code-api/api/v1/${prefix}/${suffix}.json`,
          { headers: { 'User-Agent': 'urt-lab-saiji/1.0' } }
        );
        if (corpRes.ok) {
          const corpData = await corpRes.json<{
            data?: Array<{
              ja?: {
                prefecture?: string;
                address1?: string;
                address2?: string;
                address3?: string;
                address4?: string;
              };
            }>;
          }>();
          const item = corpData?.data?.[0]?.ja;
          if (item) {
            const fullAddr = `${item.prefecture ?? ''}${item.address1 ?? ''}${item.address2 ?? ''}${item.address3 ?? ''}`;
            const corpName = (item.address4 ?? '').trim();
            resolvedLabel = corpName ? `${corpName}（${fullAddr}）` : fullAddr;

            // 国土地理院ジオコーディングAPIで住所から座標を取得
            const gsiRes = await fetch(
              `https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(fullAddr)}`,
              { headers: { 'User-Agent': 'urt-lab-saiji/1.0' } }
            );
            if (gsiRes.ok) {
              const gsiList = await gsiRes.json<
                Array<{ geometry?: { coordinates?: [number, number] } }>
              >();
              const coords = gsiList?.[0]?.geometry?.coordinates;
              if (Array.isArray(coords) && coords.length >= 2) {
                lng = Number(coords[0]);
                lat = Number(coords[1]);
              }
            }
          }
        }
      }

      if (!isValidJapanCoordinate(lat, lng)) {
        return c.json({ error: '該当する郵便番号（事業所番号含む）が見つかりませんでした' }, 404);
      }
    } else {
      // 3. 任意ワード（駅名・施設名・地名）からのジオコーディング検索
      const gsiRes = await fetch(
        `https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(rawQuery)}`,
        { headers: { 'User-Agent': 'urt-lab-saiji/1.0' } }
      );
      if (!gsiRes.ok) {
        return c.json({ error: '地名・駅名検索サービスへの接続に失敗しました' }, 502);
      }
      const gsiList = await gsiRes.json<
        Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: { title?: string };
        }>
      >();
      const top = gsiList?.[0];
      const coords = top?.geometry?.coordinates;
      if (!top || !Array.isArray(coords) || coords.length < 2) {
        return c.json({ error: `「${rawQuery}」に一致する場所が見つかりませんでした` }, 404);
      }
      lng = Number(coords[0]);
      lat = Number(coords[1]);
      if (!isValidJapanCoordinate(lat, lng)) {
        return c.json({ error: '取得した座標が日本国内の有効範囲外です' }, 400);
      }
      resolvedLabel = top.properties?.title || rawQuery;
    }

    // NTF最寄り駅・バス停を取得し、近接（300m未満）の同一駅・バス停（複数路線乗り入れ）を集約
    // ※同名でも300m以上離れている別の駅・バス停は統合せず別地点として保持する
    let nearbyStops: Array<Record<string, unknown>> = [];
    try {
      const rawStops = await c.env.NTF.findNearestStops(lat, lng, 2.0, 20);
      const list = Array.isArray(rawStops)
        ? (rawStops as unknown as Array<Record<string, unknown>>)
        : [];

      type GroupedStop = Record<string, unknown> & {
        _normKey: string;
        _lat: number | null;
        _lng: number | null;
        lines: string[];
      };
      const groupedList: GroupedStop[] = [];
      const SAME_STOP_THRESHOLD_KM = 0.3; // 300m未満なら同一駅・同一停留所群とみなす

      for (const s of list) {
        const stopType = s.type === 'rail' ? 'rail' : 'bus';
        const rawName = String(s.name ?? '').trim();
        if (!rawName) continue;

        const normName = stopType === 'rail' ? rawName.replace(/駅$/, '') : rawName;
        const normKey = `${stopType}:${normName}`;
        const lineName = String(s.line_name ?? '').trim();
        const dist = typeof s.distance_km === 'number' ? s.distance_km : Infinity;
        const sLat = typeof s.lat === 'number' && Number.isFinite(s.lat) ? s.lat : null;
        const sLng = typeof s.lng === 'number' && Number.isFinite(s.lng) ? s.lng : null;

        // 既に登録済みの同名・同種別候補の中で、座標が300m未満のものを探す
        const existing = groupedList.find((item) => {
          if (item._normKey !== normKey) return false;
          if (item._lat !== null && item._lng !== null && sLat !== null && sLng !== null) {
            return calcDistanceKm(item._lat, item._lng, sLat, sLng) < SAME_STOP_THRESHOLD_KM;
          }
          // 片方に座標がない場合は、検索起点からの距離差が300m未満であれば同一とみなす
          const itemDist = typeof item.distance_km === 'number' ? item.distance_km : Infinity;
          return Math.abs(itemDist - dist) < SAME_STOP_THRESHOLD_KM;
        });

        if (!existing) {
          groupedList.push({
            ...s,
            _normKey: normKey,
            _lat: sLat,
            _lng: sLng,
            type: stopType,
            name: stopType === 'rail' ? `${normName}駅` : rawName,
            line_name: lineName,
            lines: lineName ? [lineName] : [],
          });
        } else {
          if (lineName && !existing.lines.includes(lineName)) {
            existing.lines.push(lineName);
            existing.line_name = existing.lines.join(' / ');
          }
          const prevDist =
            typeof existing.distance_km === 'number' ? existing.distance_km : Infinity;
          if (dist < prevDist) {
            existing.distance_km = s.distance_km;
            if (sLat !== null) {
              existing.lat = sLat;
              existing._lat = sLat;
            }
            if (sLng !== null) {
              existing.lng = sLng;
              existing._lng = sLng;
            }
          }
        }
      }

      nearbyStops = groupedList.slice(0, 8).map(({ _normKey, _lat, _lng, ...clean }) => clean);
    } catch (err) {
      console.error('NTF findNearestStops in /postal error:', err);
    }

    return c.json({
      query_type: isPostal ? 'postal' : 'keyword',
      postal_code: resolvedCode || null,
      raw_query: rawQuery,
      area_name: resolvedLabel,
      lat,
      lng,
      nearby_stops: nearbyStops,
    });
  } catch (err) {
    console.error('Location lookup error:', err);
    return c.json({ error: '地点の検索中にエラーが発生しました' }, 500);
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