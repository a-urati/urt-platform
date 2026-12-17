import fareTables from '../data/fare_tables.json' with { type: 'json' };
import type { FareCategory, ZoneType } from './types.ts';

export interface FareBracket {
  maxKm: number;
  icFare: number;
}

export const FARE_REVISION: string = fareTables.revision;
export const KANSEN_IC_TABLE: FareBracket[] = fareTables.kansen;
export const YAMANOTE_IC_TABLE: FareBracket[] = KANSEN_IC_TABLE;
export const DENSHA_IC_TABLE: FareBracket[] = KANSEN_IC_TABLE;
export const CHIHOU_IC_TABLE: FareBracket[] = fareTables.chihou;

/**
 * 特定区間運賃（2026年3月14日改定で東京地区の私鉄競合特定区間は廃止・幹線統合）
 */
export const SPECIFIC_PAIR_FARES: Array<{ a: string; b: string; icFare: number }> = [];

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

const SPECIFIC_MAP = new Map<string, number>(
  SPECIFIC_PAIR_FARES.map((p) => [pairKey(p.a, p.b), p.icFare])
);

export function normalizeFareCategory(zone: ZoneType): FareCategory {
  return zone === 'YAMANOTE' || zone === 'DENSHA' ? 'KANSEN' : zone;
}

export function lookupBaseIcFare(
  zone: ZoneType,
  operatingKm: number,
  pseudoKm: number
): number {
  const roundedOpKm = Math.max(1, Math.ceil(operatingKm));
  const roundedPseudoKm = Math.max(1, Math.ceil(pseudoKm));

  const pick = (table: FareBracket[], km: number): number => {
    for (const row of table) {
      if (km <= row.maxKm) return row.icFare;
    }
    const last = table[table.length - 1];
    return last.icFare + Math.ceil((km - last.maxKm) / 20) * 330;
  };

  if (zone === 'YAMANOTE' || zone === 'DENSHA' || zone === 'KANSEN') {
    return pick(KANSEN_IC_TABLE, roundedOpKm);
  }
  return pick(CHIHOU_IC_TABLE, roundedPseudoKm);
}

export interface ResolvedPairFare {
  icFare: number;
  category: FareCategory;
  isVerified: 0 | 1;
  verificationSource: string | null;
  fareRevision: string;
}

export function resolvePairFare(params: {
  fromId: string;
  toId: string;
  zone: ZoneType;
  operatingKm: number;
  pseudoKm: number;
  overrides?: Map<string, { officialFare: number; verifiedAt?: string }>;
}): ResolvedPairFare {
  const key = pairKey(params.fromId, params.toId);

  const override = params.overrides?.get(key);
  if (override !== undefined) {
    return {
      icFare: override.officialFare,
      category: 'OVERRIDE',
      isVerified: 1,
      verificationSource: 'override_json',
      fareRevision: FARE_REVISION,
    };
  }

  const specificFare = SPECIFIC_MAP.get(key);
  if (specificFare !== undefined) {
    return {
      icFare: specificFare,
      category: 'SPECIFIC',
      isVerified: 1,
      verificationSource: 'specific_rule',
      fareRevision: FARE_REVISION,
    };
  }

  // 理論計算値は必ず未検定（isVerified: 0）として出力する
  return {
    icFare: lookupBaseIcFare(params.zone, params.operatingKm, params.pseudoKm),
    category: normalizeFareCategory(params.zone),
    isVerified: 0,
    verificationSource: null,
    fareRevision: FARE_REVISION,
  };
}
