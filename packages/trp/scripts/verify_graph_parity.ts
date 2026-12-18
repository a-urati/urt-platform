import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { getPairBase, getSssp, getStationIndex } from '../src/graph.ts';

const SQL_PATH = path.resolve(import.meta.dirname, '../data/seed_trp_fares.sql');
const LINE_RE = /^INSERT INTO trp_fare_matrix .*? VALUES \('([^']+)', '([^']+)', (\d+), '([^']+)'/;

const t0 = performance.now();
const lines = fs.readFileSync(SQL_PATH, 'utf8').split('\n');
let checked = 0;
let mismatches = 0;
let symmetryErrors = 0;

for (const line of lines) {
  const m = LINE_RE.exec(line);
  if (!m) continue;
  const [, fromId, toId, expectedFareStr, expectedCat] = m;
  const expectedFare = Number(expectedFareStr);

  const actual = getPairBase(fromId, toId);
  const reverse = getPairBase(toId, fromId);
  checked++;

  if (!actual || !reverse || actual.ic_fare !== reverse.ic_fare || actual.fare_category !== reverse.fare_category) {
    symmetryErrors++;
    if (symmetryErrors <= 10) {
      console.error(`[SYM_NG] ${fromId} <-> ${toId}`);
    }
  }

  if (!actual || actual.ic_fare !== expectedFare || actual.fare_category !== expectedCat) {
    mismatches++;
    if (mismatches <= 20) {
      const sssp = getSssp(fromId);
      const dstIdx = getStationIndex(toId);
      const opKm = sssp && dstIdx !== undefined ? (sssp.distTotalOpU[dstIdx] / 100).toFixed(2) : 'N/A';
      console.error(
        `[NG] ${fromId} -> ${toId} (opKm=${opKm}) | old=${expectedFare}(${expectedCat}) | new=${actual?.ic_fare}(${actual?.fare_category})`
      );
    }
  }
}

const elapsedMs = (performance.now() - t0).toFixed(1);
console.log(
  `Parity check done in ${elapsedMs}ms: checked=${checked}, mismatches=${mismatches}, symmetryErrors=${symmetryErrors}`
);
if (checked === 0 || mismatches > 0 || symmetryErrors > 0) process.exit(1);