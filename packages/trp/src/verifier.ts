export interface VerifierEnv {
  DB: D1Database;
  ADMIN_TOKEN?: string;
}

export interface LookupLink {
  label: string;
  url: string;
}

export interface FareMatrixDetail {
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

export const EVIDENCE_SOURCE_LABELS: Record<string, string> = {
  ic_gate: '実改札・IC履歴',
  jre_official: 'JR東日本公式',
  transit_app: '乗換案内（Yahoo・ジョルダン等）',
  station_board: '駅の運賃表',
  other: 'その他',
};

export function buildOfficialLookupUrls(fromName: string, toName: string): LookupLink[] {
  const f = encodeURIComponent(fromName);
  const t = encodeURIComponent(toName);
  return [
    {
      label: 'Yahoo!路線情報でIC運賃を確認',
      url: `https://transit.yahoo.co.jp/search/result?from=${f}&to=${t}&ticket=ic`,
    },
    {
      label: 'ジョルダンでIC運賃を検索',
      url: `https://www.jorudan.co.jp/norikae/cgi/nori.cgi?eki1=${f}&eki2=${t}&Cway=0&Cfp=1&Csg=1&S=%E6%A4%9C%E7%B4%A2`,
    },
    {
      label: 'JR東日本 乗換・運賃案内（公式）',
      url: 'https://www.jreast.co.jp/norikae/',
    },
    {
      label: 'JR東日本 公式運賃表',
      url: 'https://www.jreast.co.jp/kippu/1101.html',
    },
  ];
}

export function isAdminAuthorized(req: Request, env: VerifierEnv, bodyToken?: string): boolean {
  const configuredToken = (env.ADMIN_TOKEN || '').trim();
  if (configuredToken.length === 0) return false;

  const headerToken = (req.headers.get('x-admin-token') || '').trim();
  const authHeader = (req.headers.get('authorization') || '').trim();
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const candidate = headerToken || bearerToken || (bodyToken || '').trim();
  return candidate.length > 0 && candidate === configuredToken;
}

export async function getPairDetail(
  db: D1Database,
  fromId: string,
  toId: string
): Promise<FareMatrixDetail | null> {
  return await db
    .prepare(
      `SELECT from_station_id, to_station_id, ic_fare, fare_category, is_verified,
              verified_at, verification_source, fare_revision, discrepancy_reports
       FROM trp_fare_matrix
       WHERE from_station_id = ? AND to_station_id = ?`
    )
    .bind(fromId, toId)
    .first<FareMatrixDetail>();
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

  const revision = current.fare_revision || '2026-03-14';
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

  if (isAdmin) {
    const verifySourceTag =
      action === 'CONFIRM'
        ? (sourceKey ? `admin_verified:${sourceKey}` : 'admin_verified')
        : (sourceKey ? `admin_override:${sourceKey}` : 'admin_override');

    if (action === 'CONFIRM') {
      await db
        .prepare(
          `UPDATE trp_fare_matrix
           SET is_verified = 1,
               verified_at = datetime('now'),
               verification_source = ?,
               discrepancy_reports = 0
           WHERE (from_station_id = ? AND to_station_id = ?)
              OR (from_station_id = ? AND to_station_id = ?)`
        )
        .bind(verifySourceTag, fromId, toId, toId, fromId)
        .run();
    } else {
      await db
        .prepare(
          `UPDATE trp_fare_matrix
           SET ic_fare = ?,
               fare_category = 'OVERRIDE',
               is_verified = 1,
               verified_at = datetime('now'),
               verification_source = ?,
               discrepancy_reports = 0
           WHERE (from_station_id = ? AND to_station_id = ?)
              OR (from_station_id = ? AND to_station_id = ?)`
        )
        .bind(reportedFare, verifySourceTag, fromId, toId, toId, fromId)
        .run();
    }
  } else if (action === 'DISCREPANCY') {
    await db
      .prepare(
        `UPDATE trp_fare_matrix
         SET discrepancy_reports = discrepancy_reports + 1
         WHERE (from_station_id = ? AND to_station_id = ?)
            OR (from_station_id = ? AND to_station_id = ?)`
      )
      .bind(fromId, toId, toId, fromId)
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
