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

test('her real average is shown and checked, not the one leaning on a typical cycle', () => {
  const long = analyseCycles([40, 40, 40]);
  assert.equal(long.stats.cycleLength, 40);
  assert.ok(warningKinds(long).includes('outsideTypicalRange'));
  assert.ok(warningKinds(analyseCycles([20, 20, 20])).includes('outsideTypicalRange'));
});

test('a day of bleeding mid-cycle does not restart her cycle', () => {
  const starts = startsFrom('2026-01-01', [28, 28, 28]);
  const usual = periodLogs(starts, { days: 5 });
  const today = addDays(starts[3], 16);
  const withStrayDay = analyse({ logs: { ...usual, [addDays(starts[3], 13)]: { flow: 'unknown' } } }, today);
  assert.equal(withStrayDay.predictions[0].start, analyse({ logs: usual }, today).predictions[0].start);
  assert.equal(withStrayDay.setAside.at(-1).asks, true);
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

test('ovulation follows the measured days between ovulation and the next period', () => {
  // Bull 2019, Table 1: days after ovulation, by cycle length. Studies using ovulation tests average about a day more.
  for (const [length, measured] of [[23, 11.0], [28, 12.4], [32, 12.9], [40, 12.9]]) {
    const daysAfter = length - phaseLayout(length, 5).ovulationDay;
    assert.ok(daysAfter >= Math.floor(measured) && daysAfter <= measured + 1, `${length} days: ${daysAfter} against ${measured}`);
  }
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

test('a day or two of bleeding up to day 20 changes nothing until someone says it was a period', () => {
  const starts = startsFrom('2026-01-01', [28, 28, 28]);
  const usual = periodLogs(starts, { days: 5 });
  const today = addDays(starts[3], 21);
  const without = analyse({ logs: usual }, today);
  for (let cycleDay = 11; cycleDay <= 20; cycleDay++) {
    const stray = addDays(starts[3], cycleDay - 1);
    const analysis = analyse({ logs: { ...usual, [stray]: { flow: 'unknown' } } }, today);
    assert.deepEqual(analysis.current, without.current, `day ${cycleDay}`);
    assert.equal(analysis.setAside.at(-1).start, stray);
    assert.equal(analyse({ logs: { ...usual, [stray]: { flow: 'unknown' } }, bleedNotes: { [stray]: 'period' } }, today).periods.at(-1).start, stray);
  }
});

test('someone who logs only first days can still have 20-day cycles', () => {
  const logs = periodLogs(startsFrom('2026-01-01', [20, 20, 20]));
  assert.equal(analyse({ logs }, '2026-03-05').stats.countedCycles, 3);
});

test('the log says when a start is too soon to count', () => {
  const { periods } = analyse({ logs: periodLogs(['2026-01-01'], { days: 5 }) }, '2026-01-16');
  assert.equal(flowNote(periods, '2026-01-16', 'unknown', true), 'tooSoon');
  assert.equal(flowNote(periods, '2026-01-29', 'unknown', true), 'start');
});

test('long steady cycles are not called late a few days early', () => {
  assert.equal(analyseCycles([45, 45, 45, 45, 45, 45]).current.length, 44);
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
