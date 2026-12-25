import type {
  NtfRpcStub,
  SplitTransferTiming,
  StationHeadwayStat,
  TimeSlot,
  TrpStation,
} from './types.ts';

export interface BundledLineLike {
  line_name: string;
  stations: Array<{ station_id: string }>;
}

interface HeadwayTriple {
  morning: number;
  daytime: number;
  night: number;
}

export interface HeadwayLookup {
  dayType: 'weekday' | 'holiday';
  currentSlot: TimeSlot | 'off_hours';
  /** 駅ID -> 路線名 -> 集計/推定値 */
  byStationLine: Map<string, Map<string, StationHeadwayStat>>;
  /** 駅ID -> 所属路線一覧 */
  stationLines: Map<string, string[]>;
  usedNtfTimetable: boolean;
}

/**
 * 路線名・ゾーン別の標準運行間隔（分）— Phase 1 フォールバック用。
 * packages/ntf に実時刻表が取り込まれるまではこの推定表で計算する。
 *
 * 【将来のランキング／機能開放構想との接続メモ】[FUTURE_RANKING_HOOK:REENTRY_COMMUNITY]
 * 現在は固定テーブル＋ TrpStation.reentry_minutes（未設定時4分）で算出している。
 * 将来、ユーザーに「駅の改札往復時間（reentry_minutes）」や「体感・実測の待ち時間」を
 * 投稿・検証してもらい、貢献ランキングや機能開放へ繋げる場合は、ここに D1 のコミュニティ実測
 * オーバーライド層（source: 'community' | 'ntf_timetable' | 'estimated'）を挟む構成が自然。
 */
const LINE_HEADWAY_RULES: Array<{ match: RegExp; weekday: HeadwayTriple; holiday: HeadwayTriple }> = [
  { match: /^山手線/, weekday: { morning: 3, daytime: 4, night: 4 }, holiday: { morning: 4, daytime: 4, night: 5 } },
  { match: /^中央線（東京〜高尾）|^京浜東北線|^埼京線/, weekday: { morning: 3, daytime: 5, night: 5 }, holiday: { morning: 5, daytime: 6, night: 7 } },
  { match: /^中央・総武線|^総武快速線|^総武線/, weekday: { morning: 4, daytime: 6, night: 6 }, holiday: { morning: 6, daytime: 8, night: 8 } },
  // 鶴見線支線・常磐線郊外区間など区間差が大きい路線を先に評価
  { match: /^鶴見線・大川支線/, weekday: { morning: 25, daytime: 60, night: 35 }, holiday: { morning: 45, daytime: 60, night: 45 } },
  { match: /^鶴見線・海芝浦支線/, weekday: { morning: 18, daytime: 40, night: 30 }, holiday: { morning: 30, daytime: 45, night: 35 } },
  { match: /^鶴見線/, weekday: { morning: 8, daytime: 20, night: 15 }, holiday: { morning: 15, daytime: 25, night: 20 } },
  { match: /^常磐線（大津港〜岩沼）/, weekday: { morning: 30, daytime: 60, night: 45 }, holiday: { morning: 35, daytime: 60, night: 50 } },
  { match: /^常磐線（取手〜大津港）/, weekday: { morning: 12, daytime: 20, night: 18 }, holiday: { morning: 15, daytime: 25, night: 22 } },
  { match: /^南武線・南武支線/, weekday: { morning: 12, daytime: 30, night: 20 }, holiday: { morning: 20, daytime: 35, night: 25 } },
  { match: /^東海道線|^横須賀線|^湘南新宿ライン|^上野東京ライン|^宇都宮線|^高崎線|^常磐線|^京葉線|^武蔵野線|^南武線|^横浜線|^根岸線/, weekday: { morning: 5, daytime: 8, night: 8 }, holiday: { morning: 8, daytime: 10, night: 10 } },
  { match: /^仙石線|^白新線|^越後線（柏崎〜新潟）/, weekday: { morning: 10, daytime: 18, night: 15 }, holiday: { morning: 12, daytime: 20, night: 18 } },
  { match: /^東北本線（仙台〜一ノ関）|^東北本線（豊原〜仙台）|^東北本線・利府支線|^仙山線/, weekday: { morning: 12, daytime: 22, night: 20 }, holiday: { morning: 15, daytime: 28, night: 24 } },
  { match: /^青梅線|^五日市線|^川越線|^相模線|^伊東線|^内房線|^外房線|^成田線|^総武本線|^東金線/, weekday: { morning: 12, daytime: 20, night: 18 }, holiday: { morning: 15, daytime: 25, night: 22 } },
  { match: /^八高線|^中央本線|^久留里線|^鹿島線|^小海線|^篠ノ井線|^信越本線|^上越線|^吾妻線|^両毛線|^水戸線|^日光線|^烏山線|^東北本線|^奥羽本線|^羽越本線|^水郡線|^弥彦線|^磐越西線|^磐越東線|^大糸線|^男鹿線|^田沢湖線/, weekday: { morning: 20, daytime: 40, night: 30 }, holiday: { morning: 25, daytime: 45, night: 35 } },
  { match: /^五能線|^八戸線|^北上線|^只見線|^大湊線|^大船渡線|^山田線|^左沢線|^気仙沼線|^津軽線|^石巻線|^米坂線|^花輪線|^釜石線|^陸羽東線|^陸羽西線|^飯山線/, weekday: { morning: 45, daytime: 75, night: 60 }, holiday: { morning: 50, daytime: 80, night: 65 } },
];

const ZONE_FALLBACK_HEADWAY: Record<'YAMANOTE' | 'DENSHA' | 'KANSEN' | 'CHIHOU', { weekday: HeadwayTriple; holiday: HeadwayTriple }> = {
  YAMANOTE: { weekday: { morning: 3, daytime: 4, night: 4 }, holiday: { morning: 4, daytime: 4, night: 5 } },
  DENSHA: { weekday: { morning: 5, daytime: 8, night: 8 }, holiday: { morning: 7, daytime: 10, night: 10 } },
  KANSEN: { weekday: { morning: 12, daytime: 22, night: 18 }, holiday: { morning: 15, daytime: 28, night: 24 } },
  CHIHOU: { weekday: { morning: 25, daytime: 45, night: 35 }, holiday: { morning: 30, daytime: 55, night: 40 } },
};

/** 現在時刻（JST）から曜日区分と時間帯区分を判定 */
export function resolveJstTimeContext(now: Date = new Date()): {
  dayType: 'weekday' | 'holiday';
  currentSlot: TimeSlot | 'off_hours';
  iso: string;
} {
  const jstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const jst = new Date(jstMs);
  const dow = jst.getUTCDay();
  const dayType: 'weekday' | 'holiday' = dow === 0 || dow === 6 ? 'holiday' : 'weekday';
  const hm = jst.getUTCHours() * 60 + jst.getUTCMinutes();

  let currentSlot: TimeSlot | 'off_hours' = 'off_hours';
  if (hm >= 6 * 60 + 30 && hm < 9 * 60 + 30) currentSlot = 'morning';
  else if (hm >= 9 * 60 + 30 && hm < 17 * 60) currentSlot = 'daytime';
  else if (hm >= 17 * 60 && hm < 23 * 60 + 30) currentSlot = 'night';

  return { dayType, currentSlot, iso: now.toISOString() };
}

export function estimateLineHeadway(
  lineName: string,
  zoneType: TrpStation['zone_type'] | undefined,
  dayType: 'weekday' | 'holiday'
): HeadwayTriple {
  for (const rule of LINE_HEADWAY_RULES) {
    if (rule.match.test(lineName)) return rule[dayType];
  }
  const zoneKey = zoneType && zoneType in ZONE_FALLBACK_HEADWAY ? zoneType : 'KANSEN';
  return ZONE_FALLBACK_HEADWAY[zoneKey][dayType];
}

export function buildStationLinesMap(lines: BundledLineLike[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const line of lines) {
    const ln = String(line.line_name || '');
    if (!ln) continue;
    for (const st of line.stations || []) {
      const sid = String(st.station_id || '');
      if (!sid) continue;
      const arr = map.get(sid);
      if (!arr) map.set(sid, [ln]);
      else if (!arr.includes(ln)) arr.push(ln);
    }
  }
  return map;
}

/**
 * NTF RPC が getStationHeadways を実装済みなら一括取得し、未実装・エラー時は推定値のみ返す。
 */
export async function fetchHeadwayLookup(params: {
  ntf?: NtfRpcStub;
  stationIds: string[];
  lines: BundledLineLike[];
  now?: Date;
}): Promise<HeadwayLookup> {
  const { ntf, stationIds, lines, now } = params;
  const ctx = resolveJstTimeContext(now);
  const stationLines = buildStationLinesMap(lines);
  const byStationLine = new Map<string, Map<string, StationHeadwayStat>>();
  let usedNtfTimetable = false;

  if (ntf && typeof ntf.getStationHeadways === 'function' && stationIds.length > 0) {
    try {
      const rows = await ntf.getStationHeadways(stationIds, {
        nowIso: ctx.iso,
        dayType: ctx.dayType,
      });
      if (Array.isArray(rows)) {
        for (const r of rows) {
          if (!r || !r.trp_station_id || !r.line_name) continue;
          let inner = byStationLine.get(r.trp_station_id);
          if (!inner) {
            inner = new Map();
            byStationLine.set(r.trp_station_id, inner);
          }
          inner.set(r.line_name, r);
          if (r.source === 'timetable') usedNtfTimetable = true;
        }
      }
    } catch (err) {
      console.warn('NTF getStationHeadways fallback to estimated:', err);
    }
  }

  return {
    dayType: ctx.dayType,
    currentSlot: ctx.currentSlot,
    byStationLine,
    stationLines,
    usedNtfTimetable,
  };
}

function pickSharedLine(a: string, b: string, lookup: HeadwayLookup): string | null {
  const la = lookup.stationLines.get(a) || [];
  const lb = lookup.stationLines.get(b) || [];
  for (const ln of lb) {
    if (la.includes(ln)) return ln;
  }
  return lb[0] || la[0] || null;
}

function getHeadwayForSlot(
  stationId: string,
  lineName: string | null,
  meta: Partial<Pick<TrpStation, 'zone_type' | 'reentry_minutes'>> | undefined,
  slot: TimeSlot | 'off_hours',
  lookup: HeadwayLookup,
  preferCurrent: boolean
): { minutes: number; source: 'timetable' | 'estimated' } {
  const resolvedSlot: TimeSlot = slot === 'off_hours' ? 'daytime' : slot;
  const ntfMap = lookup.byStationLine.get(stationId);
  const stat = lineName && ntfMap ? ntfMap.get(lineName) : undefined;
  if (stat) {
    const val =
      preferCurrent && slot !== 'off_hours' && stat.headway_minutes.current != null
        ? stat.headway_minutes.current
        : stat.headway_minutes[resolvedSlot];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      return { minutes: val, source: stat.source };
    }
  }
  const est = estimateLineHeadway(lineName || '', meta?.zone_type, lookup.dayType);
  return { minutes: est[resolvedSlot], source: 'estimated' };
}

/**
 * 途中下車駅（改札往復 r 分＋次発待ち）のロス時間を計算。
 * - 同一路線（到着路線 === 次区間路線）: 自分が降りた電車が出た直後から数えるため ⌈r / H⌉ × H
 * - 別路線乗換: 改札往復 r 分 ＋ 平均待ち H / 2
 */
function calcStopTiming(
  reentryMin: number,
  headwayMin: number,
  sameLine: boolean
): { waitMin: number; totalOverheadMin: number } {
  const r = Math.max(1, reentryMin);
  const h = Math.max(1, headwayMin);
  if (sameLine) {
    const cycles = Math.max(1, Math.ceil(r / h));
    const total = cycles * h;
    return { waitMin: Math.max(0, total - r), totalOverheadMin: total };
  }
  const wait = h / 2;
  return { waitMin: wait, totalOverheadMin: r + wait };
}

export function computeSplitTransferTiming(params: {
  pathIds: string[];
  lookup: HeadwayLookup;
  getStationMeta: (id: string) => Partial<Pick<TrpStation, 'zone_type' | 'reentry_minutes'>> | undefined;
  resolveEdgeLine?: (fromId: string, toId: string, end: 'enter' | 'exit') => string | null;
}): SplitTransferTiming {
  const { pathIds, lookup, getStationMeta, resolveEdgeLine } = params;
  const slots: Array<TimeSlot | 'current'> = ['morning', 'daytime', 'night', 'current'];
  const waitTotals = { morning: 0, daytime: 0, night: 0, current: 0 };
  const overheadTotals = { morning: 0, daytime: 0, night: 0, current: 0 };
  let reentryTotal = 0;
  let timetableCount = 0;
  let estimatedCount = 0;

  for (let i = 1; i < pathIds.length - 1; i++) {
    const prevId = pathIds[i - 1];
    const viaId = pathIds[i];
    const nextId = pathIds[i + 1];
    const meta = getStationMeta(viaId);
    const reentry = meta?.reentry_minutes ?? 4;
    reentryTotal += reentry;

    const incomingLine =
      (resolveEdgeLine ? resolveEdgeLine(prevId, viaId, 'exit') : null) ??
      pickSharedLine(prevId, viaId, lookup);
    const outgoingLine =
      (resolveEdgeLine ? resolveEdgeLine(viaId, nextId, 'enter') : null) ??
      pickSharedLine(viaId, nextId, lookup);
    const sameLine = Boolean(incomingLine && outgoingLine && incomingLine === outgoingLine);

    for (const s of slots) {
      const isCurrent = s === 'current';
      const targetSlot: TimeSlot | 'off_hours' = isCurrent ? lookup.currentSlot : s;
      const hw = getHeadwayForSlot(viaId, outgoingLine, meta, targetSlot, lookup, isCurrent);
      if (isCurrent) {
        if (hw.source === 'timetable') timetableCount++;
        else estimatedCount++;
      }
      const { waitMin, totalOverheadMin } = calcStopTiming(reentry, hw.minutes, sameLine);
      waitTotals[s] += waitMin;
      overheadTotals[s] += totalOverheadMin;
    }
  }

  const r1 = (n: number) => Math.round(n * 10) / 10;
  const waitAvg = (waitTotals.morning + waitTotals.daytime + waitTotals.night) / 3;
  const overheadAvg =
    (overheadTotals.morning + overheadTotals.daytime + overheadTotals.night) / 3;
  const source: SplitTransferTiming['source'] =
    timetableCount > 0 && estimatedCount > 0
      ? 'mixed'
      : timetableCount > 0
        ? 'ntf_timetable'
        : 'estimated';

  return {
    current_slot: lookup.currentSlot,
    day_type: lookup.dayType,
    reentry_minutes: Math.round(reentryTotal),
    wait_minutes: {
      morning: r1(waitTotals.morning),
      daytime: r1(waitTotals.daytime),
      night: r1(waitTotals.night),
      current: r1(waitTotals.current),
      avg_all_day: r1(waitAvg),
    },
    total_overhead_minutes: {
      morning: r1(overheadTotals.morning),
      daytime: r1(overheadTotals.daytime),
      night: r1(overheadTotals.night),
      current: r1(overheadTotals.current),
      avg_all_day: r1(overheadAvg),
    },
    source,
  };
}
