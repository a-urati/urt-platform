import { Hono } from 'hono';
import { basicAuth } from 'hono/basic-auth';
import { HTTPException } from 'hono/http-exception';
import { renderAppHtml } from './ui';
import {
  buildOfficialLookupUrls,
  getPairDetail,
  isAdminAuthorized,
  submitFareVerification,
  type VerifierEnv,
} from './verifier';

export interface Env extends VerifierEnv {
  DB: D1Database;
  PREVIEW_USER?: string;
  PREVIEW_PASS?: string;
}

interface StationRow {
  station_id: string;
  station_name: string;
  lat: number | null;
  lng: number | null;
  fare_category: string;
  reentry_minutes: number;
}

interface FareRow {
  from_station_id: string;
  to_station_id: string;
  ic_fare: number;
  fare_category: string;
  is_verified: number;
  verified_at: string | null;
  verification_source: string | null;
  fare_revision: string;
  discrepancy_reports: number;
}

interface LegDetail {
  from_station_id: string;
  from_station_name: string;
  to_station_id: string;
  to_station_name: string;
  fare: number;
  fare_category: string;
  is_verified: number;
  verified_at: string | null;
  verification_source: string | null;
  discrepancy_reports: number;
  is_target_hit: boolean;
}

interface SplitCandidate {
  legs: LegDetail[];
  stop_count: number;
  target_hits: number;
  same_fare_pairs: number;
  dominant_same_fare: number | null;
  dominant_same_count: number;
  total_split_fare: number;
  diff_from_direct: number;
  repeat_bonus_equivalent: number;
  effective_net_fare: number;
  effective_net_diff: number;
  all_verified: boolean;
  unverified_count: number;
  has_discrepancy: boolean;
  total_reentry_minutes: number;
  score: number;
}

const app = new Hono<{ Bindings: Env }>();

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

app.get('/', (c) => {
  return c.html(renderAppHtml());
});

// 駅一覧
app.get('/api/stations', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT station_id, station_name, lat, lng, fare_category, reentry_minutes FROM trp_stations ORDER BY station_id ASC'
  ).all<StationRow>();
  return c.json(results);
});

// DB（trp_edges）から路線別・駅並びを動的生成（UI側の駅・路線ハードコード排除用）
app.get('/api/fares/catalog', async (c) => {
  const { results: allRows } = await c.env.DB.prepare(
    `SELECT DISTINCT ic_fare FROM trp_fare_matrix WHERE ic_fare > 0 ORDER BY ic_fare ASC`
  ).all<{ ic_fare: number }>();

  const { results: tokyoRows } = await c.env.DB.prepare(
    `SELECT DISTINCT ic_fare FROM trp_fare_matrix WHERE from_station_id = 'jre_tokyo' AND ic_fare > 0 ORDER BY ic_fare ASC`
  ).all<{ ic_fare: number }>();

  const allFares = allRows.map((r) => Number(r.ic_fare)).filter((n) => Number.isFinite(n) && n > 0);
  const tokyoFares = tokyoRows.map((r) => Number(r.ic_fare)).filter((n) => Number.isFinite(n) && n > 0);
  const tokyoMaxFare = tokyoFares.length > 0
    ? tokyoFares[tokyoFares.length - 1]
    : (allFares.length > 0 ? allFares[allFares.length - 1] : 0);

  return c.json({
    base_station_id: 'jre_tokyo',
    tokyo_max_fare: tokyoMaxFare,
    tokyo_fares: tokyoFares,
    all_fares: allFares,
  });
});

app.get('/api/lines', async (c) => {
  const { results: edges } = await c.env.DB.prepare(
    `SELECT e.id, e.line_name,
            e.from_station_id, sf.station_name AS from_station_name,
            e.to_station_id, st.station_name AS to_station_name
     FROM trp_edges e
     JOIN trp_stations sf ON sf.station_id = e.from_station_id
     JOIN trp_stations st ON st.station_id = e.to_station_id
     ORDER BY e.id ASC`
  ).all<{
    id: number;
    line_name: string;
    from_station_id: string;
    from_station_name: string;
    to_station_id: string;
    to_station_name: string;
  }>();

  const grouped = new Map<string, {
    edgeCount: number;
    adj: Map<string, string[]>;
    names: Map<string, string>;
    order: string[];
  }>();

  for (const e of edges) {
    let g = grouped.get(e.line_name);
    if (!g) {
      g = { edgeCount: 0, adj: new Map(), names: new Map(), order: [] };
      grouped.set(e.line_name, g);
    }
    g.edgeCount += 1;
    if (!g.names.has(e.from_station_id)) {
      g.names.set(e.from_station_id, e.from_station_name);
      g.order.push(e.from_station_id);
      g.adj.set(e.from_station_id, []);
    }
    if (!g.names.has(e.to_station_id)) {
      g.names.set(e.to_station_id, e.to_station_name);
      g.order.push(e.to_station_id);
      g.adj.set(e.to_station_id, []);
    }
    const fa = g.adj.get(e.from_station_id)!;
    if (!fa.includes(e.to_station_id)) fa.push(e.to_station_id);
    const ta = g.adj.get(e.to_station_id)!;
    if (!ta.includes(e.from_station_id)) ta.push(e.from_station_id);
  }

  const lines = Array.from(grouped.entries())
    .sort((a, b) => b[1].edgeCount - a[1].edgeCount)
    .map(([lineName, g]) => {
      const visited = new Set<string>();
      const orderedIds: string[] = [];

      const walkFrom = (startId: string) => {
        const stack = [startId];
        while (stack.length > 0) {
          const cur = stack.pop()!;
          if (visited.has(cur)) continue;
          visited.add(cur);
          orderedIds.push(cur);
          const nexts = g.adj.get(cur) || [];
          for (let i = nexts.length - 1; i >= 0; i--) {
            if (!visited.has(nexts[i])) stack.push(nexts[i]);
          }
        }
      };

      const firstEndpoint = g.order.find((id) => (g.adj.get(id) || []).length === 1);
      if (firstEndpoint) walkFrom(firstEndpoint);
      else if (g.order.length > 0) walkFrom(g.order[0]);

      for (const id of g.order) {
        if (!visited.has(id) && (g.adj.get(id) || []).length <= 1) walkFrom(id);
      }
      for (const id of g.order) {
        if (!visited.has(id)) walkFrom(id);
      }

      return {
        line_name: lineName,
        stations: orderedIds.map((id) => ({
          station_id: id,
          station_name: g.names.get(id) || id,
        })),
      };
    });

  return c.json({ lines });
});

// 現在地から半径3km以内のJR駅
app.get('/api/nearest', async (c) => {
  const lat = Number(c.req.query('lat'));
  const lng = Number(c.req.query('lng'));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return c.json({ error: 'lat and lng are required' }, 400);
  }
  const { results } = await c.env.DB.prepare(
    'SELECT station_id, station_name, lat, lng FROM trp_stations WHERE lat IS NOT NULL AND lng IS NOT NULL'
  ).all<StationRow>();

  const nearby = results
    .map((s) => ({
      station_id: s.station_id,
      name: s.station_name,
      distance_m: Math.round(haversineMeters(lat, lng, Number(s.lat), Number(s.lng))),
    }))
    .filter((s) => s.distance_m <= 3000)
    .sort((a, b) => a.distance_m - b.distance_m)
    .slice(0, 8);

  return c.json({ stations: nearby });
});

// 指定駅から到達可能な全IC運賃（1円単位）と該当駅数
app.get('/api/fares', async (c) => {
  const from = (c.req.query('from') || '').trim();
  if (!from) {
    return c.json({ error: 'from is required' }, 400);
  }
  const { results } = await c.env.DB.prepare(
    'SELECT ic_fare, COUNT(*) AS station_count FROM trp_fare_matrix WHERE from_station_id = ? GROUP BY ic_fare ORDER BY ic_fare ASC'
  )
    .bind(from)
    .all<{ ic_fare: number; station_count: number }>();

  return c.json({ from, fares: results });
});

// 指定駅から特定のIC運賃で到達できる駅一覧
app.get('/api/reachable', async (c) => {
  const from = (c.req.query('from') || '').trim();
  const fare = Number(c.req.query('fare'));
  if (!from || !Number.isFinite(fare)) {
    return c.json({ error: 'from and fare are required' }, 400);
  }
  const { results } = await c.env.DB.prepare(
    `SELECT m.to_station_id AS station_id, s.station_name, m.fare_category, m.ic_fare,
            m.is_verified, m.verified_at, m.verification_source, m.fare_revision, m.discrepancy_reports
     FROM trp_fare_matrix m
     JOIN trp_stations s ON s.station_id = m.to_station_id
     WHERE m.from_station_id = ? AND m.ic_fare = ?
     ORDER BY s.station_id ASC`
  )
    .bind(from, fare)
    .all();

  return c.json({ from, fare, stations: results });
});

// 1区間の検定状態・報告履歴・一次情報照合リンクを取得
app.get('/api/fares/check', async (c) => {
  const from = (c.req.query('from') || '').trim();
  const to = (c.req.query('to') || '').trim();
  if (!from || !to || from === to) {
    return c.json({ error: 'valid from and to are required' }, 400);
  }

  const pair = await getPairDetail(c.env.DB, from, to);
  if (!pair) {
    return c.json({ error: 'fare pair not found' }, 404);
  }

  const { results: stations } = await c.env.DB.prepare(
    'SELECT station_id, station_name FROM trp_stations WHERE station_id IN (?, ?)'
  )
    .bind(from, to)
    .all<{ station_id: string; station_name: string }>();

  const nameMap = new Map(stations.map((s) => [s.station_id, s.station_name]));
  const fromName = nameMap.get(from) || from;
  const toName = nameMap.get(to) || to;

  const { results: recentReports } = await c.env.DB.prepare(
    `SELECT id, report_type, reported_fare, current_db_fare, note, created_at
     FROM trp_fare_reports
     WHERE ((from_station_id = ? AND to_station_id = ?) OR (from_station_id = ? AND to_station_id = ?))
       AND fare_revision = ?
     ORDER BY created_at DESC LIMIT 10`
  )
    .bind(from, to, to, from, pair.fare_revision)
    .all();

  return c.json({
    from_station_id: from,
    from_station_name: fromName,
    to_station_id: to,
    to_station_name: toName,
    pair,
    lookup_links: buildOfficialLookupUrls(fromName, toName),
    recent_reports: recentReports,
  });
});

// 手動検定・差異報告の送信（管理者認証ありなら即時確定、一般ユーザーは差異警告・一致ログ）
app.post('/api/fares/verify', async (c) => {
  let body: {
    from_station_id?: string;
    to_station_id?: string;
    action?: 'CONFIRM' | 'DISCREPANCY';
    observed_fare?: number;
    evidence_source?: string;
    note?: string;
    admin_token?: string;
  };

  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'invalid JSON body' }, 400);
  }

  const fromId = (body.from_station_id || '').trim();
  const toId = (body.to_station_id || '').trim();
  const action = body.action;

  if (!fromId || !toId || fromId === toId) {
    return c.json({ error: 'valid from_station_id and to_station_id are required' }, 400);
  }
  if (action !== 'CONFIRM' && action !== 'DISCREPANCY') {
    return c.json({ error: 'action must be CONFIRM or DISCREPANCY' }, 400);
  }

  const isAdmin = isAdminAuthorized(c.req.raw, c.env, body.admin_token);
  const result = await submitFareVerification({
    db: c.env.DB,
    fromId,
    toId,
    action,
    observedFare: body.observed_fare,
    evidenceSource: body.evidence_source,
    note: body.note,
    isAdmin,
  });

  if (!result.ok) {
    return c.json({ error: result.error }, result.status as 400 | 404);
  }

  return c.json(result);
});

// 検定進捗・差異報告・未検定ハブ区間の監査サマリー
app.get('/api/fares/audit', async (c) => {
  const summary = await c.env.DB.prepare(
    `SELECT
       COUNT(*) AS total_pairs,
       SUM(CASE WHEN is_verified = 1 THEN 1 ELSE 0 END) AS verified_pairs,
       SUM(CASE WHEN is_verified = 0 THEN 1 ELSE 0 END) AS unverified_pairs,
       SUM(CASE WHEN discrepancy_reports > 0 THEN 1 ELSE 0 END) AS discrepancy_pairs
     FROM trp_fare_matrix`
  ).first<{
    total_pairs: number;
    verified_pairs: number;
    unverified_pairs: number;
    discrepancy_pairs: number;
  }>();

  const { results: flaggedPairs } = await c.env.DB.prepare(
    `SELECT m.from_station_id, sf.station_name AS from_name,
            m.to_station_id, st.station_name AS to_name,
            m.ic_fare, m.is_verified, m.discrepancy_reports, m.fare_revision
     FROM trp_fare_matrix m
     JOIN trp_stations sf ON sf.station_id = m.from_station_id
     JOIN trp_stations st ON st.station_id = m.to_station_id
     WHERE m.discrepancy_reports > 0 AND m.from_station_id < m.to_station_id
     ORDER BY m.discrepancy_reports DESC
     LIMIT 30`
  ).all();

  const { results: priorityHubPairs } = await c.env.DB.prepare(
    `SELECT m.from_station_id, sf.station_name AS from_name,
            m.to_station_id, st.station_name AS to_name,
            m.ic_fare, m.fare_category
     FROM trp_fare_matrix m
     JOIN trp_stations sf ON sf.station_id = m.from_station_id
     JOIN trp_stations st ON st.station_id = m.to_station_id
     WHERE m.is_verified = 0
       AND sf.is_major_hub = 1 AND st.is_major_hub = 1
       AND m.from_station_id < m.to_station_id
     ORDER BY m.ic_fare ASC
     LIMIT 25`
  ).all();

  return c.json({
    summary,
    flagged_pairs: flaggedPairs,
    priority_unverified_hub_pairs: priorityHubPairs,
  });
});

// 多段分割・複数ターゲット運賃・ゾロ目回収対応の途中下車パズル探索API
app.get('/api/split', async (c) => {
  const from = (c.req.query('from') || '').trim();
  const to = (c.req.query('to') || '').trim();
  if (!from || !to || from === to) {
    return c.json({ error: 'valid from and to are required' }, 400);
  }

  const rawTargets = [
    c.req.query('targetFares') || '',
    c.req.query('targetFare') || '',
  ]
    .join(',')
    .split(',')
    .map((v) => Number(v.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  const targetSet = new Set<number>(rawTargets);

  const maxStops = Math.min(3, Math.max(1, Number(c.req.query('maxStops') || 2)));
  const maxExtra = Math.min(500, Math.max(0, Number(c.req.query('maxExtra') ?? 100)));
  const mode = (c.req.query('mode') || 'recovery').trim();

  const { results: stationRows } = await c.env.DB.prepare(
    'SELECT station_id, station_name, lat, lng, fare_category, reentry_minutes FROM trp_stations'
  ).all<StationRow>();
  const stationInfo = new Map<string, StationRow>();
  for (const s of stationRows) {
    stationInfo.set(s.station_id, s);
  }

  if (!stationInfo.has(from) || !stationInfo.has(to)) {
    return c.json({ error: 'station not found' }, 404);
  }

  const directRow = await getPairDetail(c.env.DB, from, to);
  if (!directRow) {
    return c.json({ directFare: null, candidates: [] });
  }
  const directFare = directRow.ic_fare;

  const [{ results: fromRows }, { results: toRows }] = await Promise.all([
    c.env.DB.prepare(
      `SELECT from_station_id, to_station_id, ic_fare, fare_category, is_verified,
              verified_at, verification_source, fare_revision, discrepancy_reports
       FROM trp_fare_matrix WHERE from_station_id = ?`
    )
      .bind(from)
      .all<FareRow>(),
    c.env.DB.prepare(
      `SELECT from_station_id, to_station_id, ic_fare, fare_category, is_verified,
              verified_at, verification_source, fare_revision, discrepancy_reports
       FROM trp_fare_matrix WHERE to_station_id = ?`
    )
      .bind(to)
      .all<FareRow>(),
  ]);

  const fareFromStart = new Map<string, FareRow>();
  for (const r of fromRows) fareFromStart.set(r.to_station_id, r);

  const fareToGoal = new Map<string, FareRow>();
  for (const r of toRows) fareToGoal.set(r.from_station_id, r);

  const viaStations: { id: string; fromFare: number; toFare: number }[] = [];
  for (const [sid, rStart] of fareFromStart.entries()) {
    if (sid === from || sid === to) continue;
    const rGoal = fareToGoal.get(sid);
    if (!rGoal) continue;
    if (rStart.ic_fare >= directFare || rGoal.ic_fare >= directFare) continue;
    if (rStart.ic_fare + rGoal.ic_fare > directFare + maxExtra) continue;
    viaStations.push({
      id: sid,
      fromFare: rStart.ic_fare,
      toFare: rGoal.ic_fare,
    });
  }

  viaStations.sort((a, b) => a.fromFare - b.fromFare || b.toFare - a.toFare);
  const prunedVia = viaStations.slice(0, 32);

  const nodeIds = [from, ...prunedVia.map((v) => v.id), to];
  const placeholders = nodeIds.map(() => '?').join(',');
  const { results: subMatrix } = await c.env.DB.prepare(
    `SELECT from_station_id, to_station_id, ic_fare, fare_category, is_verified,
            verified_at, verification_source, fare_revision, discrepancy_reports
     FROM trp_fare_matrix
     WHERE from_station_id IN (${placeholders}) AND to_station_id IN (${placeholders})`
  )
    .bind(...nodeIds, ...nodeIds)
    .all<FareRow>();

  const pairFare = new Map<string, FareRow>();
  for (const row of subMatrix) {
    pairFare.set(`${row.from_station_id}->${row.to_station_id}`, row);
  }

  const candidates: SplitCandidate[] = [];

  function evaluatePath(pathIds: string[]) {
    const legs: LegDetail[] = [];
    let totalFare = 0;
    let targetHits = 0;
    let targetBonusSum = 0;
    let unverifiedCount = 0;
    let hasDiscrepancy = false;
    let totalReentryMinutes = 0;
    const fareFreq = new Map<number, number>();

    for (let i = 0; i < pathIds.length - 1; i++) {
      const a = pathIds[i];
      const b = pathIds[i + 1];
      const edge = pairFare.get(`${a}->${b}`);
      if (!edge) return;

      const isHit = targetSet.has(edge.ic_fare);
      if (isHit) {
        targetHits += 1;
        targetBonusSum += edge.ic_fare / 10;
      }
      if (edge.is_verified !== 1) unverifiedCount += 1;
      if (edge.discrepancy_reports > 0) hasDiscrepancy = true;

      if (i > 0) {
        totalReentryMinutes += stationInfo.get(a)?.reentry_minutes ?? 4;
      }

      fareFreq.set(edge.ic_fare, (fareFreq.get(edge.ic_fare) || 0) + 1);
      totalFare += edge.ic_fare;

      legs.push({
        from_station_id: a,
        from_station_name: stationInfo.get(a)?.station_name || a,
        to_station_id: b,
        to_station_name: stationInfo.get(b)?.station_name || b,
        fare: edge.ic_fare,
        fare_category: edge.fare_category,
        is_verified: edge.is_verified,
        verified_at: edge.verified_at,
        verification_source: edge.verification_source,
        discrepancy_reports: edge.discrepancy_reports,
        is_target_hit: isHit,
      });
    }

    const diffFromDirect = totalFare - directFare;
    if (diffFromDirect > maxExtra) return;

    let dominantSameFare: number | null = null;
    let dominantSameCount = 1;
    let sameBonusSum = 0;
    for (const [f, cnt] of fareFreq.entries()) {
      if (cnt >= 2) {
        sameBonusSum += (f / 10) * cnt;
        if (cnt > dominantSameCount || (cnt === dominantSameCount && f > (dominantSameFare || 0))) {
          dominantSameCount = cnt;
          dominantSameFare = f;
        }
      }
    }

    const bonusEquivalent = Math.round(
      targetSet.size > 0 ? targetBonusSum : dominantSameCount >= 2 ? sameBonusSum : totalFare / 10
    );
    const effectiveNetFare = totalFare - bonusEquivalent;
    const effectiveNetDiff = effectiveNetFare - directFare;

    let score = 0;
    if (mode === 'saving') {
      score =
        -effectiveNetDiff * 10 +
        targetHits * 40 +
        (dominantSameCount >= 2 ? dominantSameCount * 15 : 0) -
        (legs.length - 1) * 5;
    } else {
      score =
        targetHits * 1000 +
        (dominantSameCount >= 2 ? dominantSameCount * 220 : 0) -
        effectiveNetDiff * 4 -
        (legs.length - 1) * 12;
    }

    candidates.push({
      legs,
      stop_count: legs.length - 1,
      target_hits: targetHits,
      same_fare_pairs: dominantSameCount >= 2 ? dominantSameCount : 0,
      dominant_same_fare: dominantSameFare,
      dominant_same_count: dominantSameCount,
      total_split_fare: totalFare,
      diff_from_direct: diffFromDirect,
      repeat_bonus_equivalent: bonusEquivalent,
      effective_net_fare: effectiveNetFare,
      effective_net_diff: effectiveNetDiff,
      all_verified: unverifiedCount === 0,
      unverified_count: unverifiedCount,
      has_discrepancy: hasDiscrepancy,
      total_reentry_minutes: totalReentryMinutes,
      score,
    });
  }

  function dfs(currentIdx: number, pathIds: string[], accFare: number, prevGoalFare: number) {
    if (pathIds.length >= 2) {
      evaluatePath([...pathIds, to]);
    }
    if (pathIds.length - 1 >= maxStops) return;

    for (let nextIdx = currentIdx + 1; nextIdx < prunedVia.length; nextIdx++) {
      const nextNode = prunedVia[nextIdx];
      if (nextNode.toFare >= prevGoalFare) continue;
      const edge = pairFare.get(`${pathIds[pathIds.length - 1]}->${nextNode.id}`);
      if (!edge) continue;
      if (accFare + edge.ic_fare + nextNode.toFare > directFare + maxExtra) continue;

      pathIds.push(nextNode.id);
      dfs(nextIdx, pathIds, accFare + edge.ic_fare, nextNode.toFare);
      pathIds.pop();
    }
  }

  dfs(-1, [from], 0, directFare);

  candidates.sort((a, b) => b.score - a.score || a.total_split_fare - b.total_split_fare);

  return c.json({
    from,
    to,
    directFare,
    directVerified: directRow.is_verified,
    directVerifiedAt: directRow.verified_at,
    directDiscrepancyReports: directRow.discrepancy_reports,
    fareRevision: directRow.fare_revision,
    targetFares: Array.from(targetSet),
    maxStops,
    maxExtra,
    candidates: candidates.slice(0, 30),
  });
});

function getDefaultCache(): Cache | null {
  try {
    const cacheStorage = caches as unknown as { default?: Cache };
    return cacheStorage?.default ?? null;
  } catch {
    return null;
  }
}

async function computeClientHash(ip: string, ua: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${ip}:${ua}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const rootApp = new Hono<{ Bindings: Env }>({ strict: false });

rootApp.onError((err, c) => {
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  console.error('Unhandled TRP API Error:', err);
  return c.json({ error: 'サーバー内部処理でエラーが発生しました' }, 500);
});

rootApp.use('*', async (c, next) => {
  const previewUser = typeof c.env.PREVIEW_USER === 'string' ? c.env.PREVIEW_USER.trim() : '';
  const previewPass = typeof c.env.PREVIEW_PASS === 'string' ? c.env.PREVIEW_PASS.trim() : '';
  if (!previewUser || !previewPass) {
    return next();
  }

  const cache = getDefaultCache();
  const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'local-dev';
  const ua = c.req.header('User-Agent') || 'unknown';
  const clientHash = await computeClientHash(ip, ua, 'urt-trp-auth-rl-v1');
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

rootApp.route('/trp', app);
rootApp.route('/', app);

export default rootApp;
