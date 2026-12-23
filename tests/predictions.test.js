import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse, describeDay } from '../js/core/analysis.js';
import { addDays, daysBetween } from '../js/core/dates.js';
import { estimateCycleLength } from '../js/core/cycle-length.js';
import { fertileWindow, pregnancyChance } from '../js/core/fertility.js';
import { isPeriodDue, predictedPeriodDays } from '../js/core/period-status.js';
import { phaseLayout } from '../js/core/phases.js';
import { createStore } from '../js/core/store.js';
import { MemoryStorage, moodLogs, periodLogs, startsEvery } from './fixtures.js';

const startsFor = (lengths, first = '2026-01-01') => lengths.reduce((starts, length) => [...starts, addDays(starts.at(-1), length)], [first]);
const after = (lengths, dayOfCycle, { data = {}, options = {}, days = 5 } = {}) => {
  const starts = startsFor(lengths);
  return analyse({ logs: periodLogs(starts, { days }), ...data }, addDays(starts.at(-1), dayOfCycle - 1), options);
};
const steady = (length, count) => Array(count).fill(length);

test('the range always holds her own steady cycle length', () => {
  for (const length of [20, 24, 28, 33, 36, 38, 42]) {
    const { range } = after(steady(length, 6), 3);
    assert.ok(range.shortest <= length && range.longest >= length, `${length}: ${range.shortest} to ${range.longest}`);
  }
});

test('two matching cycles do not make the app certain', () => {
  const { range, confidence } = after([28, 28], 3);
  assert.ok(range.longest - range.shortest >= 6);
  assert.equal(confidence.level, 'low');
});

test('one odd cycle barely moves the estimate', () => {
  const usual = estimateCycleLength([28, 29, 27, 28, 28, 27]).average;
  assert.ok(Math.abs(estimateCycleLength([28, 29, 27, 28, 45, 27]).average - usual) < 2);
});

test('she is due on the day itself, and late only once the range has passed', () => {
  const due = after(steady(28, 6), 29);
  assert.equal(due.current.daysLate, 0);
  assert.equal(due.current.daysPast, 0);
  assert.equal(isPeriodDue(due, null), true);
  assert.equal(due.current.pregnancyChance.level, 'unknown');
  assert.equal(fertileWindow(due, due.today), null);
  const last = due.range.longest;
  assert.equal(after(steady(28, 6), last + 1).current.daysLate, 0);
  assert.ok(after(steady(28, 6), last + 2).current.daysLate > 0);
});

test('the later she is, the wider the forecast, until it stops', () => {
  const daysAhead = (day) => { const { today, predictions } = after(steady(28, 6), day); return daysBetween(today, predictions[0].latest); };
  assert.ok(daysAhead(36) > daysAhead(30));
  assert.deepEqual(after(steady(28, 6), 50).predictions, []);
  assert.ok(after(steady(28, 6), 50).warnings.some((warning) => warning.kind === 'late' && warning.veryLate));
});

test('steady short or long cycles are flagged from her real average', () => {
  assert.equal(after(steady(20, 12), 3).warnings.find((warning) => warning.kind === 'outsideTypicalRange')?.average, 20);
  assert.equal(after(steady(38, 4), 3).warnings.find((warning) => warning.kind === 'outsideTypicalRange')?.average, 38);
  assert.equal(after(steady(28, 4), 3).warnings.length, 0);
});

test('long cycles are counted when they are her normal', () => {
  assert.equal(after([44, 47, 43, 48, 45], 3).stats.countedCycles, 5);
});

test('irregular needs repeated jumps, not one odd cycle', () => {
  assert.equal(after([28, 28, 45, 28], 3).logsShowIrregular, false);
  const jumpy = after([25, 38, 26, 37, 25], 3);
  assert.equal(jumpy.logsShowIrregular, true);
  assert.equal(jumpy.cyclesVary, true);
  assert.ok(jumpy.warnings.some((warning) => warning.kind === 'irregular'));
});

test('varying cycles show no ovulation day, no phase ahead and no single predicted date', () => {
  const analysis = after([30, 41, 27, 38], 12, { options: { cyclesVary: true } });
  assert.equal(analysis.current.phase, null);
  assert.equal(analysis.current.pregnancyChance.level, 'unknown');
  assert.equal(fertileWindow(analysis, analysis.today), null);
  assert.equal(predictedPeriodDays(analysis).size, 0);
  for (let ahead = 0; ahead < 40; ahead++) {
    const day = describeDay(addDays(analysis.today, ahead), analysis);
    assert.equal(day.phase, null);
    assert.equal(day.isOvulation, false);
  }
});

test('a new user with varying cycles gets a wide range', () => {
  assert.deepEqual(after([], 3, { options: { cyclesVary: true } }).range, { shortest: 21, longest: 45 });
  assert.equal(after([], 3, { options: { cyclesVary: true, perimenopause: true } }).range.longest, 60);
});

test('a short bleed mid-cycle asks first and does not restart the clock', () => {
  const starts = startsFor(steady(28, 4));
  const logs = periodLogs(starts, { days: 5 });
  const bleed = addDays(starts.at(-1), 12);
  logs[bleed] = { flow: 'light' };
  const analysis = analyse({ logs }, addDays(bleed, 1));
  assert.equal(analysis.current.day, 14);
  assert.deepEqual(analysis.setAside.map(({ start, reason, asks }) => ({ start, reason, asks })), [{ start: bleed, reason: 'between', asks: true }]);
  assert.equal(analyse({ logs, bleedNotes: { [bleed]: 'period' } }, addDays(bleed, 1)).current.day, 2);
  assert.equal(analyse({ logs, bleedNotes: { [bleed]: 'not' } }, addDays(bleed, 1)).setAside[0].asks, false);
});

test('the rest of a cycle split by a longer bleed is not counted as a cycle', () => {
  const starts = ['2026-01-01', '2026-01-29', '2026-02-26', '2026-03-11', '2026-03-26'];
  const analysis = analyse({ logs: periodLogs(starts, { days: 4 }) }, '2026-03-30');
  assert.deepEqual(analysis.cycles.map((cycle) => cycle.kind), ['counted', 'counted', 'tooShort', 'splitCycle']);
  assert.equal(analysis.stats.cycleLength, 28);
});

test('bleeding after a birth is not a period, then it asks, then it counts', () => {
  const logs = periodLogs(startsEvery('2026-01-01', 3, 28), { days: 5 });
  const pregnancies = [{ start: '2026-04-01', end: '2026-12-01', outcome: 'birth' }];
  const bleedingFrom = (start) => ({ logs: { ...logs, ...periodLogs([start], { days: 5 }) }, pregnancies });
  const soon = analyse(bleedingFrom('2026-12-02'), '2026-12-22');
  assert.equal(soon.pregnancy.isActive, false);
  assert.equal(soon.current, null);
  assert.equal(soon.setAside[0].asks, false);
  const later = analyse(bleedingFrom('2027-01-10'), '2027-01-12');
  assert.equal(later.setAside[0].asks, true);
  assert.equal(later.current, null);
  const muchLater = analyse(bleedingFrom('2027-02-10'), '2027-02-12');
  assert.equal(muchLater.current.day, 3);
  assert.equal(muchLater.isSettling, true);
});

test('stopping hormones starts fresh: old bleeds never count and dates stay wide until 3 cycles', () => {
  const pillBleeds = startsEvery('2026-01-01', 8, 28);
  const options = { hormonesOffOn: addDays(pillBleeds.at(-1), -3) };
  const logs = periodLogs(pillBleeds, { days: 4 });
  const waiting = analyse({ logs }, addDays(pillBleeds.at(-1), 12), options);
  assert.equal(waiting.phasesApply, false);
  assert.equal(waiting.setAside.at(-1).reason, 'afterHormones');
  assert.deepEqual(waiting.predictions, []);
  const own = startsEvery(addDays(pillBleeds.at(-1), 33), 4, 30);
  const first = analyse({ logs: { ...logs, ...periodLogs(own.slice(0, 1), { days: 4 }) } }, addDays(own[0], 11), options);
  assert.equal(first.stats.countedCycles, 0);
  assert.deepEqual(first.range, { shortest: 21, longest: 45 });
  assert.equal(first.current.pregnancyChance.level, 'unknown');
  const settled = analyse({ logs: { ...logs, ...periodLogs(own, { days: 4 }) } }, addDays(own.at(-1), 11), options);
  assert.equal(settled.stats.countedCycles, 3);
  assert.equal(settled.cyclesVary, false);
  assert.ok(settled.current.phase);
});

test('every day outside the fertile dates shows the lowest chance, and no day shows zero', () => {
  for (const lengths of [[], [28, 28], steady(28, 6), steady(23, 6), steady(35, 6)]) {
    const first = after(lengths, 1);
    for (let day = 1; day <= first.current.length; day++) {
      const analysis = after(lengths, day);
      const window = fertileWindow(analysis, analysis.today);
      const { level, percent } = analysis.current.pregnancyChance;
      assert.notEqual(percent, '0');
      if (!window.isNow) assert.equal(level, 'veryLow', `${lengths.length} cycles of ${lengths[0]}, day ${day}`);
    }
  }
});

test('the chance follows published figures for women with regular cycles', () => {
  const layout = phaseLayout(28, 5);
  const published = { 7: 2.4, 9: 5.1, 11: 8.8, 13: 10.1, 17: 6.4, 21: 2.6, 24: 1.2 };
  for (const [day, percent] of Object.entries(published)) {
    const shown = pregnancyChance(Number(day), layout, 3).probability * 100;
    assert.ok(Math.abs(shown - percent) < 3.5, `day ${day}: ${shown.toFixed(1)} against ${percent}`);
  }
});

test('feeling the same all month never sets the pre-period days', () => {
  const starts = startsEvery('2026-01-05', 7, 28);
  const everyDay = Array.from({ length: 27 }, (_, index) => [index + 1, { moods: ['sad'] }]);
  const analysis = analyse({ logs: { ...moodLogs(starts, everyDay), ...periodLogs(starts, { days: 4 }) } }, addDays(starts.at(-1), 2));
  assert.equal(analysis.pattern.hardestStretch, null);
  assert.equal(analysis.timing.premenstrualDays, 6);
});

test('backups from 1.1.0 load unchanged, and the new answers survive a round trip', () => {
  const store = createStore({ key: 'k', appName: 'My Cycle', settings: { hormonesOffOn: '', pillBreakDays: -1 }, storage: new MemoryStorage() });
  const old = { version: 1, onboarded: true, settings: { theme: 'dark' }, cycleNotes: { '2026-01-01': 'real' }, pregnancies: [], logs: { '2026-01-01': { flow: 'medium', moods: [], symptoms: [], cravings: [] } } };
  const loaded = store.readBackup(JSON.stringify(old));
  assert.deepEqual(loaded.logs, old.logs);
  assert.deepEqual(loaded.cycleNotes, old.cycleNotes);
  assert.deepEqual(loaded.bleedNotes, {});
  loaded.bleedNotes['2026-02-01'] = 'period';
  assert.deepEqual(store.readBackup(store.exportBackup(loaded)).bleedNotes, { '2026-02-01': 'period' });
  assert.deepEqual(store.normalise({ bleedNotes: { nonsense: 'period', '2026-02-01': 'other' } }).bleedNotes, {});
});
