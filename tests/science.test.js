import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from '../js/core/analysis.js';
import { addDays } from '../js/core/dates.js';
import { fertileWindow, pregnancyChance } from '../js/core/fertility.js';
import { flowNote } from '../js/core/period-status.js';
import { phaseLayout } from '../js/core/phases.js';
import { periodLogs } from './fixtures.js';

const startsFrom = (first, lengths) => lengths.reduce((starts, length) => [...starts, addDays(starts.at(-1), length)], [first]);
const analyseCycles = (lengths, { daysAfterLastStart = 2, days = 5 } = {}) => {
  const starts = startsFrom('2026-01-01', lengths);
  return analyse({ logs: periodLogs(starts, { days }) }, addDays(starts.at(-1), daysAfterLastStart));
};
const warningKinds = (analysis) => analysis.warnings.map((warning) => warning.kind);

test('she is due on the day after a full cycle, and late only from the day after that', () => {
  const logs = periodLogs(['2026-01-01'], { days: 5 });
  const dueDay = analyse({ logs }, '2026-01-29');
  assert.equal(dueDay.current.daysLate, 0);
  assert.equal(dueDay.predictions[0].start, '2026-01-29');
  assert.equal(dueDay.predictions[0].earliest, '2026-01-29');
  const dayAfter = analyse({ logs }, '2026-01-30');
  assert.equal(dayAfter.current.daysLate, 1);
  assert.ok(dayAfter.predictions[0].earliest > '2026-01-30');
});

test('the later she is, the later and wider the next guess', () => {
  const logs = periodLogs(['2026-01-01'], { days: 5 });
  const [twoDaysLate, tenDaysLate] = ['2026-01-31', '2026-02-08'].map((today) => ({ today, next: analyse({ logs }, today).predictions[0] }));
  assert.equal(twoDaysLate.next.start, addDays(twoDaysLate.today, 2));
  assert.equal(tenDaysLate.next.start, addDays(tenDaysLate.today, 6));
  assert.ok(tenDaysLate.next.margin > twoDaysLate.next.margin);
});

test('ranges get wider further ahead and narrower with steady cycles', () => {
  const [first, second, third] = analyseCycles([28, 29, 28]).predictions;
  assert.ok(first.margin < second.margin && second.margin < third.margin);
  assert.ok(analyseCycles([28, 28, 29, 28, 28, 28, 29, 28]).predictions[0].margin < analyseCycles([]).predictions[0].margin);
});

test('one odd cycle is called unusual, not irregular', () => {
  const kinds = warningKinds(analyseCycles([28, 28, 28, 40]));
  assert.ok(kinds.includes('unusualLastCycle'));
  assert.ok(!kinds.includes('irregular'));
  assert.ok(warningKinds(analyseCycles([22, 36, 24, 38, 25])).includes('irregular'));
});

test('her real average is shown and checked, not the one leaning on 28 days', () => {
  const long = analyseCycles([40, 40, 40]);
  assert.equal(long.stats.averageLogged, 40);
  assert.ok(warningKinds(long).includes('outsideTypicalRange'));
  assert.ok(warningKinds(analyseCycles([22, 22, 22])).includes('outsideTypicalRange'));
  assert.equal(analyseCycles([]).stats.averageLogged, null);
});

test('a day of bleeding mid-cycle does not restart her cycle', () => {
  const starts = startsFrom('2026-01-01', [28, 28, 28]);
  const usual = periodLogs(starts, { days: 5 });
  const today = addDays(starts[3], 16);
  const withStrayDay = analyse({ logs: { ...usual, [addDays(starts[3], 13)]: { flow: 'unknown' } } }, today);
  assert.equal(withStrayDay.predictions[0].start, analyse({ logs: usual }, today).predictions[0].start);
  assert.ok(warningKinds(withStrayDay).includes('shortGap'));
});

test('a period still going does not shorten her average period', () => {
  const starts = startsFrom('2026-01-01', [28, 28]);
  const logs = { ...periodLogs(starts.slice(0, 2), { days: 5 }), ...periodLogs(starts.slice(2), { days: 2 }) };
  assert.equal(analyse({ logs }, addDays(starts[2], 1)).stats.periodLength, 5);
});

test('an old long period stops warning after three more periods', () => {
  const starts = startsFrom('2026-01-01', [28, 28, 28]);
  const longPeriod = periodLogs(starts.slice(0, 1), { days: 9 });
  const logs = { ...longPeriod, ...periodLogs(starts.slice(1), { days: 5 }) };
  assert.ok(warningKinds(analyse({ logs: longPeriod }, '2026-01-12')).includes('longPeriod'));
  assert.ok(!warningKinds(analyse({ logs }, addDays(starts[3], 6))).includes('longPeriod'));
});

test('ovulation is 14 days before the next period in both places that use it', () => {
  for (const length of [24, 28, 32, 36]) assert.equal(length + 1 - phaseLayout(length, 5).ovulationDay, 14);
  const early = analyse({ logs: periodLogs(['2026-01-01'], { days: 5 }) }, '2026-01-03');
  const thisCycle = fertileWindow(early, '2026-01-03');
  assert.deepEqual([thisCycle.start, thisCycle.end], ['2026-01-06', '2026-01-21']);
  const nextCycle = fertileWindow(analyse({ logs: periodLogs(['2026-01-01'], { days: 5 }) }, '2026-01-22'), '2026-01-22');
  assert.equal(nextCycle.start, addDays(thisCycle.start, 28));
});

test('no day that published figures put above 2% is shown as very low', () => {
  // Stirnemann 2013, Table 3, women with regular cycles: chance from one act on each cycle day, in %.
  const published = { 7: 2.4, 8: 3.8, 10: 7.0, 12: 9.5, 13: 10.1, 14: 9.2, 15: 8.2, 17: 6.4, 18: 5.2, 19: 4.2, 20: 3.4, 21: 2.6 };
  for (const lengths of [[], [28, 28], [28, 29, 27, 28, 30, 28]]) {
    const { layout } = analyseCycles(lengths);
    for (const [day, percent] of Object.entries(published)) {
      const today = Number(day) - 1;
      const chance = analyseCycles(lengths, { daysAfterLastStart: today }).current.pregnancyChance;
      assert.notEqual(chance.level, 'veryLow', `day ${day} after ${lengths.length} cycles`);
      assert.ok(Math.abs(chance.probability * 100 - percent) < 6, `day ${day}: ${chance.probability} against ${percent}% (${layout.ovulationDay})`);
    }
  }
});

test('short cycles have no safe-looking days during her period', () => {
  assert.notEqual(pregnancyChance(3, phaseLayout(21, 5), 3.5).level, 'veryLow');
});

test('once she is due, the chance is unknown and no safe-looking window is shown', () => {
  const due = analyse({ logs: periodLogs(['2026-01-01'], { days: 5 }) }, '2026-01-29');
  assert.equal(due.current.pregnancyChance.level, 'unknown');
  assert.equal(fertileWindow(due, '2026-01-29'), null);
});

test('a day or two of bleeding up to day 20 changes nothing but brings up the warning', () => {
  const starts = startsFrom('2026-01-01', [28, 28, 28]);
  const usual = periodLogs(starts, { days: 5 });
  const today = addDays(starts[3], 21);
  const without = analyse({ logs: usual }, today);
  for (let cycleDay = 11; cycleDay <= 20; cycleDay++) {
    const stray = addDays(starts[3], cycleDay - 1);
    const analysis = analyse({ logs: { ...usual, [stray]: { flow: 'unknown' } } }, today);
    assert.deepEqual(analysis.current, without.current, `day ${cycleDay}`);
    assert.equal(analysis.warnings.find((warning) => warning.kind === 'shortGap').to, stray);
  }
});

test('the log says when a start is too soon to count', () => {
  const { periods } = analyse({ logs: periodLogs(['2026-01-01'], { days: 5 }) }, '2026-01-16');
  assert.equal(flowNote(periods, '2026-01-16', 'unknown', true), 'tooSoon');
  assert.equal(flowNote(periods, '2026-01-29', 'unknown', true), 'start');
});

test('the fertile dates never disagree with the chance for the day', () => {
  for (const lengths of [[], [28, 28, 28], [22, 36, 24, 41, 27], [35, 36, 34], [21, 22, 21]]) {
    const { layout } = analyseCycles(lengths);
    for (let day = 1; day <= layout.cycleLength; day++) {
      const starts = startsFrom('2026-01-01', lengths);
      const today = addDays(starts.at(-1), day - 1);
      const analysis = analyseCycles(lengths, { daysAfterLastStart: day - 1, days: Math.min(day, 5) });
      if (analysis.layout.cycleLength !== layout.cycleLength) continue;
      const looksFertile = ['medium', 'high'].includes(analysis.current.pregnancyChance.level);
      assert.equal(fertileWindow(analysis, today).isNow, looksFertile, `cycles ${lengths}, day ${day}`);
    }
  }
});

test('long steady cycles are not called late a few days early', () => {
  assert.equal(analyseCycles([45, 45, 45, 45, 45, 45]).current.length, 43);
});

test('old spotting entries never move a period, prediction, average or cycle day', () => {
  for (const lengths of [[], [24, 24, 24], [28, 28, 28], [35, 35, 35]]) {
    const starts = startsFrom('2026-01-01', lengths);
    const logs = periodLogs(starts, { days: 5 });
    const today = addDays(starts.at(-1), 27);
    const whatMatters = ({ periods, cycles, stats, layout, predictions, current, warnings }) =>
      ({ periods, cycles, stats, layout, predictions, current, warnings });
    const expected = whatMatters(analyse({ logs }, today));
    for (let day = starts[0]; day <= today; day = addDays(day, 1)) {
      for (const daysLong of [1, 3]) {
        const spotting = periodLogs([day], { days: daysLong, flow: 'spotting' });
        const actual = whatMatters(analyse({ logs: { ...spotting, ...logs } }, today));
        assert.deepEqual(actual, expected, `${daysLong} days of spotting from ${day}, cycles of ${lengths}`);
      }
    }
  }
});
