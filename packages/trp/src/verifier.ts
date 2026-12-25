import { FARE_REVISION, pairKey } from './fare_rules.ts';
import {
  canonicalPair,
  getPairBase,
  overlayVerification,
  type D1VerificationRow,
  type FareDetail,
} from './graph.ts';

export interface VerifierEnv {
  DB: D1Database;
  ADMIN_TOKEN?: string;
}

export interface LookupLink {
  label: string;
  url: string;
}

export type FareMatrixDetail = FareDetail;

export const EVIDENCE_SOURCE_LABELS: Record<string, string> = {
  ic_gate: '実改札・IC履歴',
  jre_official: 'JR東日本公式',
  transit_app: '乗換案内（Yahoo・ジョルダン等）',
  station_board: '駅の運賃表',
  other: 'その他',
};

export function buildOfficialLookupUrls(
  fromName: string,
  toName: string,
  opts?: { icEligible?: boolean }
): LookupLink[] {
  const f = encodeURIComponent(fromName);
  const t = encodeURIComponent(toName);
  const icEligible = opts?.icEligible !== false;
  return [
    {
      label: icEligible
        ? 'Yahoo!路線情報でIC運賃を確認'
        : 'Yahoo!路線情報で運賃を確認（IC対象外・きっぷ参考）',
      url: `https://transit.yahoo.co.jp/search/result?from=${f}&to=${t}${icEligible ? '&ticket=ic' : ''}`,
    },
    {
      label: icEligible
        ? 'ジョルダンでIC運賃を検索'
        : 'ジョルダンで運賃を検索（IC対象外・参考）',
      url: `https://www.jorudan.co.jp/norikae/cgi/nori.cgi?eki1=${f}&eki2=${t}&Cway=0&Cfp=1&Csg=1&S=%E6%A4%9C%E7%B4%A2`,
    },
    {
      label: 'JR東日本 乗換・運賃案内（公式）',
      url: 'https://www.jreast.co.jp/norikae/',
    },
    {
      label: 'JR東日本 公式運賃表',
      url: 'https://www.jreast.co.jp/kippu/yakkan/',
    },
  ];
}

async function timingSafeTokenEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export function extractAdminTokenFromRequest(req: Request): string {
  const headerToken = (req.headers.get('x-admin-token') || '').trim();
  if (headerToken) return headerToken;
  const authHeader = (req.headers.get('authorization') || '').trim();
  return authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
}

export async function isAdminAuthorized(req: Request, env: VerifierEnv): Promise<boolean> {
  const configuredToken = (env.ADMIN_TOKEN || '').trim();
  if (configuredToken.length === 0) return false;

  const candidate = extractAdminTokenFromRequest(req);
  if (candidate.length === 0) return false;

  return timingSafeTokenEqual(candidate, configuredToken);
}

const VERIF_SELECT = `station_a, station_b, override_fare, fare_category, is_verified, verified_at, verification_source, fare_revision, discrepancy_reports`;

function toVerifMap(rows: D1VerificationRow[]): Map<string, D1VerificationRow> {
  const map = new Map<string, D1VerificationRow>();
  for (const r of rows) {
    map.set(pairKey(r.station_a, r.station_b), r);
  }
  return map;
}

export async function getVerificationsForStation(
  db: D1Database,
  stationId: string
): Promise<Map<string, D1VerificationRow>> {
  const { results } = await db
    .prepare(
      `SELECT ${VERIF_SELECT}
       FROM trp_fare_verifications
       WHERE fare_revision = ? AND (station_a = ? OR station_b = ?)`
    )
    .bind(FARE_REVISION, stationId, stationId)
    .all<D1VerificationRow>();
  return toVerifMap(results);
}

export async function getVerificationsForStations(
  db: D1Database,
  stationIds: string[]
): Promise<Map<string, D1VerificationRow>> {
  if (stationIds.length === 0) return new Map();
  const unique = Array.from(new Set(stationIds));
  if (unique.length * 2 + 1 > 100) {
    return await getAllCurrentVerifications(db);
  }
  const ph = unique.map(() => '?').join(',');
  const { results } = await db
    .prepare(
      `SELECT ${VERIF_SELECT}
       FROM trp_fare_verifications
       WHERE fare_revision = ? AND (station_a IN (${ph}) OR station_b IN (${ph}))`
    )
    .bind(FARE_REVISION, ...unique, ...unique)
    .all<D1VerificationRow>();
  return toVerifMap(results);
}

export async function getVerificationsAmongStations(
  db: D1Database,
  stationIds: string[]
): Promise<Map<string, D1VerificationRow>> {
  if (stationIds.length < 2) return new Map();
  const unique = Array.from(new Set(stationIds));
  if (unique.length * 2 + 1 > 100) {
    return await getAllCurrentVerifications(db);
  }
  const ph = unique.map(() => '?').join(',');
  const { results } = await db
    .prepare(
      `SELECT ${VERIF_SELECT}
       FROM trp_fare_verifications
       WHERE fare_revision = ? AND station_a IN (${ph}) AND station_b IN (${ph})`
    )
    .bind(FARE_REVISION, ...unique, ...unique)
    .all<D1VerificationRow>();
  return toVerifMap(results);
}

export async function getAllCurrentVerifications(
  db: D1Database
): Promise<Map<string, D1VerificationRow>> {
  const { results } = await db
    .prepare(
      `SELECT ${VERIF_SELECT}
       FROM trp_fare_verifications
       WHERE fare_revision = ?`
    )
    .bind(FARE_REVISION)
    .all<D1VerificationRow>();
  return toVerifMap(results);
}

export async function getCurrentRevisionOverrideFares(db: D1Database): Promise<number[]> {
  const { results } = await db
    .prepare(
      `SELECT DISTINCT override_fare
       FROM trp_fare_verifications
       WHERE fare_revision = ? AND override_fare IS NOT NULL`
    )
    .bind(FARE_REVISION)
    .all<{ override_fare: number }>();
  return results.map((r) => Number(r.override_fare)).filter((n) => Number.isFinite(n) && n > 0);
}

export async function getPairDetail(
  db: D1Database,
  fromId: string,
  toId: string
): Promise<FareMatrixDetail | null> {
  const base = getPairBase(fromId, toId);
  if (!base) return null;

  const [a, b] = canonicalPair(fromId, toId);
  const d1Row = await db
    .prepare(
      `SELECT ${VERIF_SELECT}
       FROM trp_fare_verifications
       WHERE station_a = ? AND station_b = ?`
    )
    .bind(a, b)
    .first<D1VerificationRow>();

  return overlayVerification(base, d1Row);
}

export async function submitFareVerification(params: {
  db: D1Database;
  fromId: string;
  toId: string;
  action: 'CONFIRM' | 'DISCREPANCY';
  observedFare?: number;
  evidenceSource?: string;
  note?: string;
  anonUid?: string | null;
  isAdmin: boolean;
}) {
  const {
    db,
    fromId,
    toId,
    action,
    observedFare,
    evidenceSource,
    note = '',
    anonUid = null,
    isAdmin,
  } = params;

  const current = await getPairDetail(db, fromId, toId);
  if (!current) {
    return { ok: false as const, status: 404, error: 'fare pair not found' };
  }

  const sourceKey =
    evidenceSource && EVIDENCE_SOURCE_LABELS[evidenceSource] ? evidenceSource : '';
  const sourceLabel = sourceKey ? EVIDENCE_SOURCE_LABELS[sourceKey] : '';
  const rawNote = note.trim().slice(0, 160);
  const storedNote = sourceLabel
    ? (rawNote ? `[確認元:${sourceLabel}] ${rawNote}` : `[確認元:${sourceLabel}]`)
    : rawNote;

  const revision = current.fare_revision || FARE_REVISION;
  const reportedFare =
    action === 'DISCREPANCY' ? Math.round(Number(observedFare)) : current.ic_fare;

  if (action === 'DISCREPANCY') {
    if (!Number.isInteger(reportedFare) || reportedFare < 100 || reportedFare > 30000) {
      return {
        ok: false as const,
        status: 400,
        error: 'observed_fare must be an integer between 100 and 30000',
      };
    }
  }

  await db
    .prepare(
      `INSERT INTO trp_fare_reports
        (from_station_id, to_station_id, report_type, reported_fare, current_db_fare, fare_revision, anon_uid, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(fromId, toId, action, reportedFare, current.ic_fare, revision, anonUid, storedNote)
    .run();

  const [stationA, stationB] = canonicalPair(fromId, toId);

  if (isAdmin) {
    const verifySourceTag =
      action === 'CONFIRM'
        ? (sourceKey ? `admin_verified:${sourceKey}` : 'admin_verified')
        : (sourceKey ? `admin_override:${sourceKey}` : 'admin_override');

    if (action === 'CONFIRM') {
      await db
        .prepare(
          `INSERT INTO trp_fare_verifications
             (station_a, station_b, override_fare, fare_category, is_verified, verified_at, verification_source, fare_revision, discrepancy_reports, updated_at)
           VALUES (?, ?, NULL, NULL, 1, datetime('now'), ?, ?, 0, datetime('now'))
           ON CONFLICT(station_a, station_b) DO UPDATE SET
             override_fare = CASE WHEN trp_fare_verifications.fare_revision != excluded.fare_revision THEN NULL ELSE trp_fare_verifications.override_fare END,
             fare_category = CASE WHEN trp_fare_verifications.fare_revision != excluded.fare_revision THEN NULL ELSE trp_fare_verifications.fare_category END,
             is_verified = 1,
             verified_at = datetime('now'),
             verification_source = excluded.verification_source,
             fare_revision = excluded.fare_revision,
             discrepancy_reports = 0,
             updated_at = datetime('now')`
        )
        .bind(stationA, stationB, verifySourceTag, revision)
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO trp_fare_verifications
             (station_a, station_b, override_fare, fare_category, is_verified, verified_at, verification_source, fare_revision, discrepancy_reports, updated_at)
           VALUES (?, ?, ?, 'OVERRIDE', 1, datetime('now'), ?, ?, 0, datetime('now'))
           ON CONFLICT(station_a, station_b) DO UPDATE SET
             override_fare = excluded.override_fare,
             fare_category = 'OVERRIDE',
             is_verified = 1,
             verified_at = datetime('now'),
             verification_source = excluded.verification_source,
             fare_revision = excluded.fare_revision,
             discrepancy_reports = 0,
             updated_at = datetime('now')`
        )
        .bind(stationA, stationB, reportedFare, verifySourceTag, revision)
        .run();
    }
  } else if (action === 'DISCREPANCY') {
    await db
      .prepare(
        `INSERT INTO trp_fare_verifications
           (station_a, station_b, override_fare, fare_category, is_verified, verified_at, verification_source, fare_revision, discrepancy_reports, updated_at)
         VALUES (?, ?, NULL, NULL, 0, NULL, NULL, ?, 1, datetime('now'))
         ON CONFLICT(station_a, station_b) DO UPDATE SET
           override_fare = CASE WHEN trp_fare_verifications.fare_revision != excluded.fare_revision THEN NULL ELSE trp_fare_verifications.override_fare END,
           fare_category = CASE WHEN trp_fare_verifications.fare_revision != excluded.fare_revision THEN NULL ELSE trp_fare_verifications.fare_category END,
           is_verified = CASE WHEN trp_fare_verifications.fare_revision != excluded.fare_revision THEN 0 ELSE trp_fare_verifications.is_verified END,
           verified_at = CASE WHEN trp_fare_verifications.fare_revision != excluded.fare_revision THEN NULL ELSE trp_fare_verifications.verified_at END,
           verification_source = CASE WHEN trp_fare_verifications.fare_revision != excluded.fare_revision THEN NULL ELSE trp_fare_verifications.verification_source END,
           fare_revision = excluded.fare_revision,
           discrepancy_reports = CASE WHEN trp_fare_verifications.fare_revision != excluded.fare_revision THEN 1 ELSE trp_fare_verifications.discrepancy_reports + 1 END,
           updated_at = datetime('now')`
      )
      .bind(stationA, stationB, revision)
      .run();
  }

  const updated = await getPairDetail(db, fromId, toId);
  const confirmRow = await db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM trp_fare_reports
       WHERE ((from_station_id = ? AND to_station_id = ?) OR (from_station_id = ? AND to_station_id = ?))
         AND report_type = 'CONFIRM' AND fare_revision = ?`
    )
    .bind(fromId, toId, toId, fromId, revision)
    .first<{ cnt: number }>();

  return {
    ok: true as const,
    applied_mode: isAdmin
      ? action === 'CONFIRM'
        ? 'admin_verified'
        : 'admin_override'
      : action === 'DISCREPANCY'
        ? 'user_discrepancy_flagged'
        : 'user_confirm_logged',
    previous_fare: current.ic_fare,
    confirm_count: confirmRow?.cnt ?? 0,
    pair: updated,
  };
}