// Run with: node tests/engine.test.js
const assert = require('assert');
const E = require('../js/engine.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok  ', name); }
  catch (e) { console.error('FAIL', name, '\n     ', e.message); process.exitCode = 1; }
}

function logsFromStarts(starts, days = 1) {
  const logs = {};
  for (const s of starts) {
    for (let i = 0; i < days; i++) logs[E.fromDay(E.toDay(s) + i)] = { flow: 'medium' };
  }
  return logs;
}

test('date round trip', () => {
  assert.strictEqual(E.fromDay(E.toDay('2026-03-29')), '2026-03-29');
  assert.strictEqual(E.toDay('2026-01-02') - E.toDay('2025-12-31'), 2);
});

test('no data', () => {
  const a = E.analyse({ logs: {} }, '2026-12-21');
  assert.strictEqual(a.hasData, false);
  assert.strictEqual(a.current, null);
  assert.strictEqual(a.confidence.level, 'none');
});

test('one period: uses default 28', () => {
  const a = E.analyse({ logs: logsFromStarts(['2026-12-10']) }, '2026-12-21');
  assert.strictEqual(a.current.day, 12);
  assert.strictEqual(a.predictions[0].start, '2027-01-07');
  assert.strictEqual(a.confidence.level, 'low');
});

test('flow days merge into one period, spotting ignored', () => {
  const logs = { '2026-11-01': { flow: 'heavy' }, '2026-11-02': { flow: 'medium' }, '2026-11-04': { flow: 'light' }, '2026-11-20': { flow: 'spotting' } };
  const p = E.derivePeriods(logs);
  assert.strictEqual(p.length, 1);
  assert.strictEqual(p[0].days, 4);
});

test('regular 30-day cycles → high confidence, ~30 day prediction', () => {
  const starts = [];
  let d = E.toDay('2026-01-01');
  for (let i = 0; i < 9; i++) { starts.push(E.fromDay(d)); d += 30 + (i % 2 ? 1 : -1); }
  const a = E.analyse({ logs: logsFromStarts(starts, 5) }, E.fromDay(E.toDay(starts[8]) + 3));
  assert.ok(a.stats.cycleLength > 29 && a.stats.cycleLength < 30.5, 'len ' + a.stats.cycleLength);
  assert.strictEqual(a.confidence.level, 'high');
  assert.strictEqual(a.stats.periodLength, 5);
});

test('missed entry detected and excluded', () => {
  const starts = ['2026-01-01', '2026-01-29', '2026-02-26', '2026-03-26', '2026-05-21', '2026-06-18'];
  const a = E.analyse({ logs: logsFromStarts(starts) }, '2026-06-25');
  assert.ok(a.cycles.some((c) => c.kind === 'missed'));
  assert.ok(a.warnings.some((w) => w.title.includes('missed')));
  assert.ok(Math.abs(a.stats.cycleLength - 28) < 0.5);
});

test('late period → warning and prediction rolls forward', () => {
  const starts = ['2026-08-01', '2026-08-29', '2026-09-26', '2026-10-24'];
  const a = E.analyse({ logs: logsFromStarts(starts) }, '2026-11-30');
  assert.ok(a.current.late > 5);
  assert.strictEqual(a.current.phase, 'watchout');
  assert.ok(a.predictions[0].start > '2026-11-30');
  assert.ok(a.warnings.some((w) => w.title.startsWith('Period late')));
});

test('phase layout covers every day exactly once', () => {
  for (let L = 21; L <= 40; L++) {
    for (const P of [3, 5, 7]) {
      const lay = E.phaseLayout(L, P);
      for (let d = 1; d <= L; d++) {
        const hits = E.PHASES.filter((p) => d >= lay[p][0] && d <= lay[p][1]);
        assert.strictEqual(hits.length, 1, `L=${L} P=${P} day ${d}: ${hits}`);
      }
    }
  }
});

test('28-day layout matches guide', () => {
  const lay = E.phaseLayout(28, 5);
  assert.deepStrictEqual(lay.period, [1, 5]);
  assert.strictEqual(lay.ovulation, 14);
  assert.deepStrictEqual(lay.watchout, [23, 28]);
});

test('pattern learning finds rough days', () => {
  const starts = ['2026-06-01', '2026-06-29', '2026-07-27', '2026-08-24', '2026-09-21'];
  const logs = logsFromStarts(starts, 4);
  for (let i = 1; i < starts.length; i++) {
    const n = E.toDay(starts[i]);
    for (const b of [2, 3, 4, 5]) logs[E.fromDay(n - b)] = { mood: 'irritable', source: 'guess' };
    logs[E.fromDay(n - 18)] = { mood: 'happy', source: 'her' };
    logs[E.fromDay(n - 14)] = { mood: 'affectionate' };
  }
  const a = E.analyse({ logs }, '2026-09-25');
  assert.ok(a.pattern.ready);
  assert.strictEqual(a.pattern.phases.watchout.topMoods[0].mood, 'irritable');
  assert.deepStrictEqual(a.pattern.rough, { from: 5, to: 2 });
});

test('dayInfo for past, current and future', () => {
  const starts = ['2026-10-01', '2026-10-29', '2026-11-26'];
  const a = E.analyse({ logs: logsFromStarts(starts, 5) }, '2026-12-05');
  assert.strictEqual(E.dayInfo('2026-10-02', a).period, true);
  assert.strictEqual(E.dayInfo('2026-10-14', a).phase, 'peak');
  const f = E.dayInfo(a.predictions[1].start, a);
  assert.strictEqual(f.predictedPeriod, true);
  assert.strictEqual(E.dayInfo('2026-09-01', a).phase, null);
});


test('phases personalise towards her mood logs', () => {
  const starts = [];
  let d = E.toDay('2026-01-05');
  for (let i = 0; i < 9; i++) { starts.push(E.fromDay(d)); d += 30; }
  const logs = logsFromStarts(starts, 5);
  for (let i = 1; i < starts.length; i++) {
    const n = E.toDay(starts[i]);
    for (let b = 1; b <= 9; b++) logs[E.fromDay(n - b)] = { mood: 'irritable' };   // grumpy 9 days out
    for (let b = 17; b <= 20; b++) logs[E.fromDay(n - b)] = { mood: 'happy' };     // best days 17–20 out
    logs[E.fromDay(n - 12)] = { mood: 'fine' };
  }
  const a = E.analyse({ logs }, E.fromDay(E.toDay(starts[8]) + 2));
  assert.strictEqual(a.tune.weight, 1);
  assert.strictEqual(a.tune.watchLen, 9);
  assert.strictEqual(a.tune.ovBefore, 18);
  assert.deepStrictEqual(a.layout.watchout, [22, 30]);
  // still covers every day exactly once
  for (let day = 1; day <= 30; day++) {
    assert.strictEqual(E.PHASES.filter((p) => day >= a.layout[p][0] && day <= a.layout[p][1]).length, 1, 'day ' + day);
  }
});

test('personalisation is gradual with little data', () => {
  const t = E.personalise({ cyclesWithLogs: 3, rough: { from: 10, to: 1 }, bright: null });
  assert.strictEqual(t.weight, 0.5);
  assert.strictEqual(t.watchLen, 8);
  assert.strictEqual(E.personalise({ cyclesWithLogs: 1, rough: { from: 10, to: 1 } }).watchLen, 6);
});

test('layout stays valid for extreme tuning', () => {
  for (let L = 21; L <= 40; L++) for (const ovBefore of [10, 14, 18]) for (const watchLen of [3, 6, 10]) {
    const lay = E.phaseLayout(L, 5, { ovBefore, watchLen });
    for (let day = 1; day <= L; day++) {
      const hits = E.PHASES.filter((p) => day >= lay[p][0] && day <= lay[p][1]);
      assert.strictEqual(hits.length, 1, `L=${L} ov=${ovBefore} w=${watchLen} day ${day}`);
    }
  }
});

test('pregnancy chance peaks around ovulation', () => {
  const lay = E.phaseLayout(28, 5);
  const at = (d) => E.pregnancyChance(d, lay, 1.5);
  assert.strictEqual(at(2).level, 'verylow');
  assert.ok(['high', 'medium'].includes(at(13).level));
  assert.ok(at(13).p > at(8).p && at(13).p > at(20).p);
  assert.strictEqual(at(26).level, 'verylow');
});


test('learns her cravings per phase', () => {
  const starts = ['2026-06-01', '2026-06-29', '2026-07-27', '2026-08-24'];
  const logs = logsFromStarts(starts, 4);
  for (let i = 1; i < starts.length; i++) {
    const n = E.toDay(starts[i]);
    logs[E.fromDay(n - 3)] = { symptoms: ['cravings'], cravings: ['salty', 'cheesy'] };
    logs[E.fromDay(n - 2)] = { symptoms: ['cravings'], cravings: ['salty'] };
  }
  const a = E.analyse({ logs }, '2026-08-30');
  const w = a.pattern.phases.watchout;
  assert.ok(w.cravingsEnough);
  assert.deepStrictEqual(w.topCravings.slice(0, 2), ['salty', 'cheesy']);
  assert.strictEqual(a.pattern.phases.peak.cravingsEnough, false);
});


test('"Not sure" flow still counts as a period day', () => {
  const p = E.derivePeriods({ '2026-11-01': { flow: 'unknown' }, '2026-11-02': { flow: 'unknown' }, '2026-11-29': { flow: 'unknown' } });
  assert.strictEqual(p.length, 2);
  assert.strictEqual(p[0].days, 2);
});


test('last day marks period length; false alarm merges into same period', () => {
  // Start 1 Nov, "ended" 4 Nov, came back 6–7 Nov (false alarm), next period 29 Nov
  const logs = {
    '2026-11-01': { flow: 'unknown' }, '2026-11-04': { flow: 'end' },
    '2026-11-06': { flow: 'unknown' }, '2026-11-07': { flow: 'end' },
    '2026-11-29': { flow: 'unknown' },
  };
  const p = E.derivePeriods(logs);
  assert.strictEqual(p.length, 2);
  assert.strictEqual(p[0].days, 7);
  assert.strictEqual(p[0].ended, true);
  assert.strictEqual(p[0].falseAlarm, true);
  const a = E.analyse({ logs }, '2026-12-05');
  assert.strictEqual(a.cycles[0].length, 28);
  assert.ok(!a.cycles.some((c) => c.kind === 'short'));
});

test('start + last day only gives period length', () => {
  const logs = { '2026-10-01': { flow: 'unknown' }, '2026-10-06': { flow: 'end' }, '2026-10-29': { flow: 'unknown' }, '2026-11-03': { flow: 'end' }, '2026-11-26': { flow: 'unknown' } };
  const a = E.analyse({ logs }, '2026-12-01');
  assert.strictEqual(a.periods[0].days, 6);
  assert.strictEqual(a.stats.periodLength, 6);
});

const regular = (from, n, len) => { const l = {}; for (let i = 0; i < n; i++) l[E.fromDay(E.toDay(from) + i * len)] = { flow: 'unknown' }; return l; };

test('long gap: per-gap warning, "real" note counts it, "missed" note hides it', () => {
  const logs = regular('2026-01-01', 5, 28); // to 2026-04-23
  logs['2026-07-10'] = { flow: 'unknown' };  // 78-day gap
  logs['2026-08-07'] = { flow: 'unknown' };
  const a = E.analyse({ logs }, '2026-08-20');
  const w = a.warnings.find((x) => /^(long|missed):2026-04-23$/.test(x.id || ''));
  assert.ok(w, 'gap warning with id');
  const real = E.analyse({ logs, cycleNotes: { '2026-04-23': 'real' } }, '2026-08-20');
  assert.ok(!real.warnings.some((x) => /2026-04-23/.test(x.id || '')));
  assert.ok(real.cycles.find((c) => c.start === '2026-04-23').kind === 'ok');
  assert.ok(real.stats.cycleLength > a.stats.cycleLength);
  const miss = E.analyse({ logs, cycleNotes: { '2026-04-23': 'missed' } }, '2026-08-20');
  assert.ok(!miss.warnings.some((x) => /2026-04-23/.test(x.id || '')));
  assert.strictEqual(Math.round(miss.stats.cycleLength), Math.round(a.stats.cycleLength));
});

test('old ack entries still hide missed-entry warnings', () => {
  const logs = regular('2026-01-01', 4, 28);
  logs['2026-05-21'] = { flow: 'unknown' }; // 56 days after 2026-03-26
  const a = E.analyse({ logs }, '2026-06-01');
  assert.ok(a.warnings.some((x) => x.id === 'missed:2026-03-26'));
  const b = E.analyse({ logs, ack: ['missed:2026-03-26'] }, '2026-06-01');
  assert.ok(!b.warnings.some((x) => x.id === 'missed:2026-03-26'));
});

test('pregnancy mode: active pauses predictions and late warnings', () => {
  const logs = regular('2026-01-01', 5, 28); // last 2026-04-23
  const a = E.analyse({ logs, pregnancies: [{ start: '2026-05-25', end: null }] }, '2026-08-01');
  assert.ok(a.pregnancy && a.pregnancy.active);
  assert.strictEqual(a.current, null);
  assert.strictEqual(a.predictions.length, 0);
  assert.ok(!a.warnings.some((w) => /late/i.test(w.title)));
  assert.strictEqual(a.pregnancy.lmp, '2026-04-23');
  assert.strictEqual(a.pregnancy.week, Math.floor((E.toDay('2026-08-01') - E.toDay('2026-04-23')) / 7));
  assert.strictEqual(a.pregnancy.days, E.toDay('2026-08-01') - E.toDay('2026-05-25') + 1);
  assert.ok(E.dayInfo('2026-06-10', a).pregnant);
  assert.ok(!E.dayInfo('2026-04-01', a).pregnant);
  assert.strictEqual(a.stats.cyclesUsed, 4); // earlier cycles untouched
});

test('pregnancy mode: after it ends, waits for a period, then the gap is left out', () => {
  const logs = regular('2026-01-01', 5, 28);
  const pregs = [{ start: '2026-05-25', end: '2027-01-10' }];
  const w = E.analyse({ logs, pregnancies: pregs }, '2027-01-20');
  assert.ok(w.pregnancy && w.pregnancy.waiting);
  assert.strictEqual(w.predictions.length, 0);
  logs['2027-02-15'] = { flow: 'unknown' };
  const b = E.analyse({ logs, pregnancies: pregs }, '2027-02-20');
  assert.strictEqual(b.pregnancy, null);
  assert.ok(b.current && b.current.day === 6);
  assert.ok(b.predictions.length > 0);
  const gap = b.cycles.find((c) => c.start === '2026-04-23');
  assert.strictEqual(gap.kind, 'pregnancy');
  assert.ok(!b.warnings.some((x) => /gap|missed/i.test(x.title)));
  assert.strictEqual(Math.round(b.stats.cycleLength), 28);
});

test('forgotten periods: once marked, no warnings at all', () => {
  // Roughly monthly, with gaps of 52 and 89 days where periods weren't logged
  const starts = ['2026-01-03', '2026-02-01', '2026-03-04', '2026-04-25', '2026-05-26', '2026-08-23', '2026-09-22', '2026-10-21', '2026-11-20'];
  const logs = {}; starts.forEach((d) => { logs[d] = { flow: 'unknown' }; });
  const a = E.analyse({ logs }, '2026-12-01');
  const gaps = a.warnings.filter((w) => /^(missed|long):/.test(w.id || ''));
  assert.strictEqual(gaps.length, 2, 'both gaps offered as a choice');
  const notes = {}; gaps.forEach((g) => { notes[g.id.split(':')[1]] = 'missed'; });
  const b = E.analyse({ logs, cycleNotes: notes }, '2026-12-01');
  assert.deepStrictEqual(b.warnings.map((w) => w.title), []);
  assert.ok(Math.abs(b.stats.cycleLength - 29.5) < 1.5);
});

console.log(`\n${passed} passed`);
