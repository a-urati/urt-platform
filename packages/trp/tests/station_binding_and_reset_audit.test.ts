import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = fileURLToPath(new URL('../src/ui/scripts/', import.meta.url));

function readScript(name: string): string {
  return fs.readFileSync(SCRIPT_DIR + name, 'utf8');
}

function isEscaped(src: string, index: number): boolean {
  let backslashes = 0;
  for (let i = index - 1; i >= 0 && src.charCodeAt(i) === 92; i -= 1) {
    backslashes += 1;
  }
  return backslashes % 2 === 1;
}

function extractIifeBalanced(fileName: string, constName: string): string {
  const src = readScript(fileName);
  const marker = 'const ' + constName + ' = (() => {';
  const start = src.indexOf(marker);
  assert.ok(start >= 0, constName + ' not found in ' + fileName);
  const openBrace = src.indexOf('{', start);
  let depth = 0;
  let quote = '';
  for (let i = openBrace; i < src.length; i += 1) {
    const ch = src[i];
    if (quote) {
      if (ch === quote && !isEscaped(src, i)) quote = '';
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      const nl = src.indexOf('\n', i + 2);
      if (nl === -1) break;
      i = nl;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end === -1) break;
      i = end + 1;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        const tail = src.indexOf('})();', i);
        assert.ok(tail >= i, 'IIFE closing tail not found for ' + constName);
        return src.slice(start, tail + 5);
      }
    }
  }
  assert.fail('Unbalanced braces while extracting ' + constName);
}

function makeEl(val = '', id = 'r-from') {
  const attrs = new Map<string, string>();
  const dataset: Record<string, string> = {};
  return {
    id,
    value: val,
    dataset,
    setAttribute(k: string, v: string) { attrs.set(k, String(v)); },
    getAttribute(k: string) { return attrs.get(k); },
    removeAttribute(k: string) { attrs.delete(k); },
    addEventListener() {}
  };
}

function makeSlot() {
  const classes = new Set<string>(['hidden']);
  return {
    textContent: '',
    classList: {
      toggle(cls: string, force?: boolean) {
        if (force) classes.add(cls);
        else classes.delete(cls);
      },
      contains(cls: string) { return classes.has(cls); }
    }
  };
}

function createStationBindingHarness() {
  const okuboChuo = { id: 'okubo_chuo', name: '大久保', kana: 'おおくぼ', suicaArea: 'TOKYO', pref: '', prefName: '', muni: 'shinjuku', isMajorHub: false, lat: null, lng: null };
  const okuboOu = { id: 'okubo_ou', name: '大久保', kana: 'おおくぼ', suicaArea: 'AKITA', pref: '', prefName: '', muni: 'katagami', isMajorHub: false, lat: null, lng: null };
  const f1 = { id: 'st_a', name: '福島', kana: 'ふくしま', suicaArea: 'TOKYO', pref: '', prefName: '', muni: 'm1', isMajorHub: false, lat: null, lng: null };
  const f2 = { id: 'st_b', name: '福島', kana: 'ふくしま', suicaArea: 'TOKYO', pref: '', prefName: '', muni: 'm2', isMajorHub: false, lat: null, lng: null };
  const c1 = { id: 'dup_1', name: '桜', kana: 'さくら', suicaArea: 'TOKYO', pref: '', prefName: '東京都', muni: 'm9', isMajorHub: false, lat: null, lng: null };
  const c2 = { id: 'dup_2', name: '桜', kana: 'さくら', suicaArea: 'TOKYO', pref: '', prefName: '東京都', muni: 'm9', isMajorHub: false, lat: null, lng: null };
  const uniqueSt = { id: 'kokubunji', name: '国分寺', kana: 'こくぶんじ', suicaArea: 'TOKYO', pref: '', prefName: '東京都', muni: 'k', isMajorHub: false, lat: null, lng: null };

  const slot = makeSlot();
  const rFrom = makeEl('', 'r-from');

  const ctx: Record<string, any> = {
    document: {
      getElementById: (id: string) => (id === 'r-from' ? rFrom : null),
      querySelector: (sel: string) => (sel === '[data-disambig-slot-for="r-from"]' ? slot : null)
    },
    StationRegistry: {
      loaded: true,
      byId: new Map([
        ['okubo_chuo', okuboChuo], ['okubo_ou', okuboOu],
        ['st_a', f1], ['st_b', f2],
        ['dup_1', c1], ['dup_2', c2],
        ['kokubunji', uniqueSt]
      ]),
      byNormNameList: new Map([
        ['大久保', [okuboChuo, okuboOu]],
        ['福島', [f1, f2]],
        ['桜', [c1, c2]],
        ['国分寺', [uniqueSt]]
      ]),
      byDisambigLabel: new Map(),
      byKana: new Map([
        ['おおくぼ', [okuboChuo, okuboOu]],
        ['ふくしま', [f1, f2]],
        ['さくら', [c1, c2]],
        ['こくぶんじ', [uniqueSt]]
      ]),
      linesByStationId: new Map([
        ['okubo_chuo', ['中央本線']], ['okubo_ou', ['奥羽本線']],
        ['st_a', ['東北本線']], ['st_b', ['東北本線']],
        ['dup_1', ['中央線']], ['dup_2', ['中央線']],
        ['kokubunji', ['中央線']]
      ])
    },
    cleanDisplayStation: (s: string) => {
      let t = String(s || '').trim();
      const p = t.indexOf('（');
      if (p > 0) t = t.slice(0, p).trim();
      return t;
    },
    normalizeStationKey: (s: string) => String(s || '').trim().replaceAll('ヶ', 'ケ'),
    toHiragana: (s: string) => String(s || '').trim()
  };

  vm.createContext(ctx);
  vm.runInContext(
    extractIifeBalanced('core.ts', 'StationBinding') + '\nglobalThis.StationBinding = StationBinding;',
    ctx
  );
  ctx.StationBinding.rebuildLabelIndex();

  return {
    SB: ctx.StationBinding,
    rFrom,
    slot,
    stations: { okuboChuo, okuboOu, f1, f2, c1, c2, uniqueSt }
  };
}

test('StationBinding & リセット監査回帰（v6〜v12 永続テスト）', async (t) => {
  await t.test('bind / syncDisambigSlot: 同路線・同市区町村衝突でも一意ラベルで往復し一意駅でクリアする', async () => {
    const { SB, rFrom, slot, stations } = createStationBindingHarness();

    SB.bind(rFrom, stations.f1);
    const label1 = rFrom.getAttribute('data-station-label');
    SB.bind(rFrom, stations.f2);
    const label2 = rFrom.getAttribute('data-station-label');
    assert.equal(label1, '福島（東北本線・市区町村:m1）');
    assert.equal(label2, '福島（東北本線・市区町村:m2）');
    assert.equal(slot.textContent, '東北本線・市区町村:m2');
    assert.equal(slot.classList.contains('hidden'), false);
    assert.equal(rFrom.getAttribute('title'), '選択中: 福島（東北本線・市区町村:m2）');

    const rt2 = await SB.resolveForInput(makeEl(label2));
    assert.equal(rt2.status, 'ok');
    assert.equal(rt2.station.id, 'st_b');

    SB.bind(rFrom, stations.c1);
    const d1 = rFrom.getAttribute('data-station-label');
    SB.bind(rFrom, stations.c2);
    const d2 = rFrom.getAttribute('data-station-label');
    assert.notEqual(d1, d2);
    assert.equal(d2, '桜（中央線・東京都・市区町村:m9・dup_2）');
    assert.equal(slot.textContent, '中央線・東京都・市区町村:m9・dup_2');

    const rtDup = await SB.resolveForInput(makeEl(d1));
    assert.equal(rtDup.status, 'ok');
    assert.equal(rtDup.station.id, 'dup_1');

    SB.bind(rFrom, stations.uniqueSt);
    assert.equal(rFrom.getAttribute('data-station-label'), undefined);
    assert.equal(rFrom.getAttribute('title'), undefined);
    assert.equal(slot.textContent, '');
    assert.equal(slot.classList.contains('hidden'), true);
  });

  await t.test('syncAllSlots: 部分DOM環境でも例外を投げずバインド済み要素の一意ラベルを再同期する', () => {
    const { SB, rFrom, slot, stations } = createStationBindingHarness();

    SB.bind(rFrom, stations.f1);
    rFrom.setAttribute('data-station-label', 'stale');
    slot.textContent = 'stale';

    assert.equal(typeof SB.syncAllSlots, 'function');
    assert.doesNotThrow(() => SB.syncAllSlots());
    assert.equal(rFrom.getAttribute('data-station-label'), '福島（東北本線・市区町村:m1）');
    assert.equal(slot.textContent, '東北本線・市区町村:m1');
    assert.equal(slot.classList.contains('hidden'), false);
  });

  await t.test('resolveForInput: 半角括弧・空白・混在括弧・入れ子括弧・IME未完結・重複基本ラベル', async () => {
    const { SB } = createStationBindingHarness();

    const half = await SB.resolveForInput(makeEl('大久保(中央本線・首都圏)'));
    assert.equal(half.status, 'ok');
    assert.equal(half.station.id, 'okubo_chuo');

    const padded = await SB.resolveForInput(makeEl('大久保 （ 中央本線・首都圏 ）'));
    assert.equal(padded.status, 'ok');
    assert.equal(padded.station.id, 'okubo_chuo');

    const mixed1 = await SB.resolveForInput(makeEl('大久保（中央本線・首都圏)'));
    assert.equal(mixed1.status, 'ok');
    assert.equal(mixed1.station.id, 'okubo_chuo');

    const mixed2 = await SB.resolveForInput(makeEl('大久保(中央本線・首都圏）'));
    assert.equal(mixed2.status, 'ok');
    assert.equal(mixed2.station.id, 'okubo_chuo');

    const unclosed1 = await SB.resolveForInput(makeEl('大久保（'));
    assert.equal(unclosed1.status, 'not_found');

    const unclosed2 = await SB.resolveForInput(makeEl('大久保（中央本線'));
    assert.equal(unclosed2.status, 'not_found');

    const nested = await SB.resolveForInput(makeEl('大久保（中央線（支線）・首都圏）'));
    assert.equal(nested.status, 'ambiguous');
    assert.equal(nested.query, '大久保');

    const colliding = await SB.resolveForInput(makeEl('福島（東北本線・首都圏）'));
    assert.equal(colliding.status, 'ambiguous');
    assert.equal(colliding.query, '福島');
  });

  await t.test('read / setUnbound: 入力値乖離時に古い駅IDと識別ラベルを確実に破棄する', () => {
    const { SB, rFrom, slot, stations } = createStationBindingHarness();

    SB.bind(rFrom, stations.okuboChuo);
    assert.equal(SB.read(rFrom)?.id, 'okubo_chuo');

    rFrom.value = '新宿';
    assert.equal(SB.read(rFrom), null);
    assert.equal(rFrom.dataset.stationId, undefined);
    assert.equal(rFrom.getAttribute('data-station-label'), undefined);
    assert.equal(slot.classList.contains('hidden'), true);

    SB.bind(rFrom, stations.okuboOu);
    SB.setUnbound(rFrom, '大久保');
    assert.equal(rFrom.value, '大久保');
    assert.equal(rFrom.dataset.stationId, undefined);
    assert.equal(SB.read(rFrom), null);
  });

  await t.test('静的契約ガード: ID正本化・曖昧ガード・Undo保護・非同期レース対策が維持されている', () => {
    const core = readScript('core.ts');
    const routemap = readScript('routemap.ts');
    const journey = readScript('journey_plans.ts');
    const picker = readScript('station_picker.ts');
    const fares = readScript('fares.ts');
    const results = readScript('search_results.ts');
    const bootstrap = readScript('bootstrap.ts');

    assert.ok(core.includes('function hasParenChar(text) {'));
    assert.ok(core.includes('function splitTrailingParen(text) {'));
    assert.ok(core.includes('function resolveDisambigLabelId(rawText, reg) {'));
    assert.ok(core.includes('function resolveSyncUnique(rawInput, opts) {'));
    assert.ok(core.includes('function resolveInputSync(el, opts) {'));
    assert.ok(core.includes('return StationBinding.resolveSyncUnique(val);'));
    assert.ok(core.includes('return StationBinding.resolveInputSync(el);'));
    assert.ok(core.includes('reg.disambigLabelById'));
    assert.ok(core.includes('function getUniqueDisambigLabel(ref)'));

    assert.ok(routemap.includes('if (isAmbiguousFrom) return false;'));
    assert.ok(routemap.includes('if (isAmbiguousTo) return false;'));
    assert.ok(routemap.includes('if (isAmbiguousGoal) return false;'));
    assert.ok(routemap.includes('(activeFromId || pId)'));
    assert.ok(routemap.includes('(activeFromId || prevId)'));
    assert.ok(routemap.includes("id: activeFromId || (fromEntry ? fromEntry.id : ''),"));
    assert.ok(routemap.includes("if (typeof syncAllAcControls === 'function') syncAllAcControls();"));

    assert.equal(journey.includes('buildJourneyCoreSigForUndo() === coreSigAfterReset'), false);
    assert.ok(journey.includes('StationBinding.bind(sFromEl, { id: fromId, name: fromName });'));
    assert.ok(journey.includes('StationBinding.bind(sToEl, { id: destId, name: destName });'));

    assert.equal(picker.includes("if (typeof StationBinding !== 'undefined' && st.id) StationBinding.bind(inputEl, st);"), false);
    assert.equal(picker.includes("if (typeof StationBinding !== 'undefined' && st && st.id) StationBinding.bind(inputEl, st);"), false);
    assert.equal(picker.includes('StationBinding.resolveForInput(inputEl, {'), false);
    assert.ok(picker.includes('inputEl.dataset.freqClickSeq = reqSeq;'));
    assert.ok(picker.includes('if (!regEntry) regEntry = { id: stObj.id, name: stObj.name };'));

    assert.ok(fares.includes("typeof StationBinding.getPeersByNormName === 'function'"));
    assert.ok(results.includes("typeof StationBinding.getPeersByNormName === 'function'"));
    assert.ok(results.includes('String(afterFrom.id) !== String(cand.id)'));

    assert.ok(bootstrap.includes('(fromMeta && fromMeta.id) ? fromMeta :'));
    assert.ok(bootstrap.includes('(toMeta && toMeta.id) ? toMeta :'));
    assert.ok(bootstrap.includes('StationBinding.bind(sFromEl, toBound);'));
    assert.ok(bootstrap.includes('StationBinding.bind(sToEl, fromBound);'));
    assert.ok(bootstrap.includes('if (swSrcId && swDstId) {'));
    assert.ok(bootstrap.includes('StationBinding.setUnbound(rFrom, anchorName);'));
    assert.ok(routemap.includes('const isSameFrom = selectedFromId ? (pickedId === selectedFromId) : (!curIsAmbiguousFrom && stNorm === curFromNorm);'));
    assert.ok(routemap.includes('const curIsAmbiguousFrom = !selectedFromId && Boolean(curFromNorm)'));
    assert.ok(routemap.includes('StationBinding.getPeersByNormName(norm).length >= 2'));
    assert.ok(routemap.includes('StationBinding.resolveSyncUnique(pending.name)'));
    assert.ok(routemap.includes('StationBinding.bind(sToEl, { id: toId, name: toName });'));
    assert.ok(routemap.includes('StationBinding.bind(jGoalEl, { id: targetId, name: targetName });'));
    assert.ok(picker.includes('StationBinding.setUnbound(inputEl, nextRaw);'));
    assert.ok(picker.includes('bar.dataset.freqGoalSeq = reqSeq;'));
    assert.ok(picker.includes('if (!st && !sid && name) {'));
    assert.ok(picker.includes('if (!st && !gid && gname) {'));
    assert.ok(picker.includes('const curBoundIdAfter ='));
    assert.ok(picker.includes('StationBinding.resolveInputSync(inputEl)'));
    assert.equal(picker.includes('if (!st && name) {'), false);
    assert.equal(picker.includes('peers.length === 0 ? findStationByInputValue('), false);
    assert.equal(picker.includes('{ fallback: findStationByInputValue }'), false);
    assert.ok(bootstrap.includes('StationBinding.resolveInputSync(sFromEl)'));
    assert.ok(bootstrap.includes('StationBinding.resolveInputSync(inputEl)'));
    assert.ok(bootstrap.includes('StationBinding.resolveInputSync(rFromEl)'));
    assert.ok(bootstrap.includes('StationBinding.resolveSyncUnique(anchorName)'));
    assert.ok(journey.includes('StationBinding.resolveInputSync(primaryEl)'));
    assert.equal(journey.includes('captureOriginBeforeFirstLeg'), false);
    assert.equal(journey.includes("if (inputEl) inputEl.value = '';"), false);
    assert.ok(bootstrap.includes('await syncJourneyOriginFromInput({ skipRenderResults: true });'));
    assert.ok(journey.includes('StationBinding.resolveSyncUnique(rawName)'));
    assert.ok(journey.includes('if (curGoalId !== expectedId || inputEl.value !== expected) {'));
    assert.ok(journey.includes('StationBinding.bind(sFromEl, { id: String(route.fromId), name: route.fromName });'));
    assert.ok(journey.includes('StationBinding.bind(sToEl, { id: String(route.toId), name: route.toName });'));
    assert.equal(journey.includes('if (sFromEl) sFromEl.value = fromName;'), false);
    const corridorIdx = journey.indexOf('await syncJourneyCorridor();');
    assert.ok(corridorIdx >= 0);
    assert.ok(journey.slice(corridorIdx, corridorIdx + 280).includes('renderReachableResults()'));
  });

  await t.test('resolveSyncUnique: 一意駅・各種括弧ラベル・曖昧拒否・フォールバック防御・未ロード保護', () => {
    const { SB, stations } = createStationBindingHarness();
    assert.equal(typeof SB.resolveSyncUnique, 'function');
    assert.equal(SB.resolveSyncUnique('国分寺')?.id, 'kokubunji');
    assert.equal(SB.resolveSyncUnique('大久保'), null);
    assert.equal(SB.resolveSyncUnique('大久保（中央本線・首都圏）')?.id, 'okubo_chuo');
    assert.equal(SB.resolveSyncUnique('大久保(中央本線・首都圏)')?.id, 'okubo_chuo');
    assert.equal(SB.resolveSyncUnique('大久保 （ 中央本線・首都圏 ）')?.id, 'okubo_chuo');
    assert.equal(SB.resolveSyncUnique('大久保（中央本線・首都圏)')?.id, 'okubo_chuo');
    assert.equal(SB.resolveSyncUnique('福島（東北本線・首都圏）'), null);
    assert.equal(SB.resolveSyncUnique('福島（東北本線・市区町村:m2）')?.id, 'st_b');
    const mockFallback = (q: string) => {
      if (q === 'こくぶんじ') return stations.uniqueSt;
      if (q === 'おおくぼ' || q === '大久保（') return stations.okuboChuo;
      return null;
    };
    assert.equal(SB.resolveSyncUnique('こくぶんじ', { fallback: mockFallback })?.id, 'kokubunji');
    assert.equal(SB.resolveSyncUnique('おおくぼ', { fallback: mockFallback }), null);
    assert.equal(SB.resolveSyncUnique('大久保（', { fallback: mockFallback }), null);
    assert.equal(SB.resolveSyncUnique('大久保（不明路線）', { fallback: mockFallback }), null);
  });

  await t.test('resolveInputSync / splitTrailingParen: ネスト括弧路線名・バインド優先・値乖離・かな一意・未ロード保護', async () => {
    const o1 = { id: 'okubo_chuo', name: '大久保', kana: 'おおくぼ', suicaArea: 'TOKYO', pref: '', prefName: '', muni: 'shinjuku', isMajorHub: false, lat: null, lng: null };
    const o2 = { id: 'okubo_ou', name: '大久保', kana: 'おおくぼ', suicaArea: 'AKITA', pref: '', prefName: '', muni: 'katagami', isMajorHub: false, lat: null, lng: null };
    const u1 = { id: 'kokubunji', name: '国分寺', kana: 'こくぶんじ', suicaArea: 'TOKYO', pref: '', prefName: '', muni: 'kokubunji', isMajorHub: false, lat: null, lng: null };
    const pFrom = makeEl('', 'r-from');
    const pSlot = makeSlot();
    const clean = (s: string) => {
      let t = String(s || '').trim();
      const p1 = t.indexOf('（'); if (p1 > 0) t = t.slice(0, p1).trim();
      const p2 = t.indexOf('('); if (p2 > 0) t = t.slice(0, p2).trim();
      if (t.length > 1 && t.endsWith('駅')) t = t.slice(0, -1);
      return t;
    };
    const pCtx: Record<string, any> = {
      document: {
        getElementById: (id: string) => (id === 'r-from' ? pFrom : null),
        querySelector: (sel: string) => (sel === '[data-disambig-slot-for="r-from"]' ? pSlot : null)
      },
      StationRegistry: {
        loaded: true,
        byId: new Map([['okubo_chuo', o1], ['okubo_ou', o2], ['kokubunji', u1]]),
        byNormNameList: new Map([['大久保', [o1, o2]], ['国分寺', [u1]]]),
        byDisambigLabel: new Map(),
        byKana: new Map([['おおくぼ', [o1, o2]], ['こくぶんじ', [u1]]]),
        linesByStationId: new Map([['okubo_chuo', ['中央線（東京）']], ['okubo_ou', ['奥羽本線']], ['kokubunji', ['中央本線']]])
      },
      cleanDisplayStation: clean,
      normalizeStationKey: (s: string) => clean(s).replaceAll('ヶ', 'ケ'),
      toHiragana: (s: string) => String(s || '').trim()
    };
    vm.createContext(pCtx);
    vm.runInContext(extractIifeBalanced('core.ts', 'StationBinding') + '\nglobalThis.StationBinding = StationBinding;', pCtx);
    const PSB = pCtx.StationBinding;
    PSB.rebuildLabelIndex();

    assert.equal(typeof PSB.resolveInputSync, 'function');
    PSB.bind(pFrom, o1);
    assert.equal(pFrom.getAttribute('data-station-label'), '大久保（中央線（東京）・首都圏）');
    assert.equal(pSlot.textContent, '中央線（東京）・首都圏');
    assert.equal(PSB.resolveInputSync(pFrom)?.id, 'okubo_chuo');

    pFrom.value = '国分寺';
    assert.equal(PSB.resolveInputSync(pFrom)?.id, 'kokubunji');
    assert.equal(pFrom.dataset.stationId, undefined);

    PSB.bind(pFrom, u1);
    pFrom.value = '大久保';
    assert.equal(PSB.resolveInputSync(pFrom), null);
    assert.equal(pFrom.dataset.stationId, undefined);

    assert.equal(PSB.resolveInputSync(makeEl('こくぶんじ'))?.id, 'kokubunji');
    assert.equal(PSB.resolveInputSync(makeEl('おおくぼ')), null);
    assert.equal(PSB.resolveInputSync(makeEl('大久保(中央線（東京）・首都圏)'))?.id, 'okubo_chuo');

    assert.equal(PSB.resolveSyncUnique('大久保（中央線（東京）・首都圏）')?.id, 'okubo_chuo');
    assert.equal(PSB.resolveSyncUnique('大久保(中央線（東京）・首都圏)')?.id, 'okubo_chuo');
    assert.equal(PSB.resolveSyncUnique('大久保'), null);
    assert.equal(PSB.resolveSyncUnique('こくぶんじ')?.id, 'kokubunji');
    assert.equal(PSB.resolveSyncUnique('おおくぼ'), null);

    const hitFull = await PSB.resolveForInput(makeEl('大久保（中央線（東京）・首都圏）'));
    assert.equal(hitFull.status, 'ok');
    assert.equal(hitFull.station.id, 'okubo_chuo');

    const hitHalf = await PSB.resolveForInput(makeEl('大久保(中央線（東京）・首都圏)'));
    assert.equal(hitHalf.status, 'ok');
    assert.equal(hitHalf.station.id, 'okubo_chuo');

    const emptyFull = await PSB.resolveForInput(makeEl('大久保（）'));
    assert.equal(emptyFull.status, 'ambiguous');
    assert.equal(emptyFull.query, '大久保');

    const emptyHalf = await PSB.resolveForInput(makeEl('大久保()'));
    assert.equal(emptyHalf.status, 'ambiguous');
    assert.equal(emptyHalf.query, '大久保');

    assert.equal((await PSB.resolveForInput(makeEl('(大久保)'))).status, 'not_found');
    assert.equal((await PSB.resolveForInput(makeEl('（中央本線）'))).status, 'not_found');
    assert.equal((await PSB.resolveForInput(makeEl('大久保（中央本線)（'))).status, 'not_found');
    assert.equal((await PSB.resolveForInput(makeEl('大久保((中央本線)'))).status, 'not_found');
    assert.equal((await PSB.resolveForInput(makeEl('国分寺（'))).status, 'not_found');
    assert.equal(PSB.resolveSyncUnique('国分寺（'), null);
    assert.equal(PSB.resolveSyncUnique('国分寺((中央本線)'), null);
    assert.equal(PSB.resolveSyncUnique('国分寺（東京都）')?.id, 'kokubunji');

    pCtx.StationRegistry.loaded = false;
    pCtx.StationRegistry.byNormNameList = new Map();
    assert.equal(PSB.resolveSyncUnique('大久保', { fallback: () => o1 }), null);
    assert.equal(PSB.resolveInputSync(makeEl('国分寺')), null);
  });
});
