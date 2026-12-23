import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse, describeDay } from '../js/core/analysis.js';
import { addDays, daysBetween, toDayNumber, fromDayNumber } from '../js/core/dates.js';
import { derivePeriods } from '../js/core/periods.js';
import { PHASES, phaseLayout } from '../js/core/phases.js';
import { personaliseTiming } from '../js/core/mood-pattern.js';
import { pregnancyChance } from '../js/core/fertility.js';
import { needsAnswer } from '../js/core/assessment.js';
import { predictedPeriodDays } from '../js/core/period-status.js';
import { createStore } from '../js/core/store.js';
import { periodLogs, startsEvery, moodLogs, MemoryStorage } from './fixtures.js';

const phasesCovering = (day, layout) =>
  PHASES.filter((phase) => day >= layout.phases[phase][0] && day <= layout.phases[phase][1]);

function assertEveryDayInOnePhase(layout, label = '') {
  for (let day = 1; day <= layout.cycleLength; day++) {
    assert.equal(phasesCovering(day, layout).length, 1, `${label} day ${day}`);
  }
}

const gapWarningFor = (analysis, gapStart) => analysis.warnings.find((warning) => warning.gapStart === gapStart);

test('dates survive a round trip through day numbers', () => {
  assert.equal(fromDayNumber(toDayNumber('2026-03-29')), '2026-03-29');
  assert.equal(daysBetween('2025-12-31', '2026-01-02'), 2);
});

test('with nothing logged there is no current cycle', () => {
  const analysis = analyse({ logs: {} }, '2026-12-21');
  assert.equal(analysis.hasData, false);
  assert.equal(analysis.current, null);
  assert.equal(analysis.confidence.level, 'none');
});

test('one period assumes a 28-day cycle', () => {
  const analysis = analyse({ logs: periodLogs(['2026-12-10']) }, '2026-12-21');
  assert.equal(analysis.current.day, 12);
  assert.equal(analysis.predictions[0].start, '2027-01-07');
  assert.equal(analysis.confidence.level, 'low');
});

test('nearby flow days join into one period and spotting is ignored', () => {
  const periods = derivePeriods({
    '2026-11-01': { flow: 'heavy' },
    '2026-11-02': { flow: 'medium' },
    '2026-11-04': { flow: 'light' },
    '2026-11-20': { flow: 'spotting' },
  });
  assert.equal(periods.length, 1);
  assert.equal(periods[0].length, 4);
  assert.equal(periods[0].loggedDays, 3);
});

test('"not sure" flow still counts as a period day', () => {
  const periods = derivePeriods({ '2026-11-01': { flow: 'unknown' }, '2026-11-02': { flow: 'unknown' }, '2026-11-29': { flow: 'unknown' } });
  assert.equal(periods.length, 2);
  assert.equal(periods[0].length, 2);
});

test('steady 30-day cycles give high confidence and a 30-day estimate', () => {
  const starts = [];
  let start = '2026-01-01';
  for (let index = 0; index < 9; index++) {
    starts.push(start);
    start = addDays(start, 30 + (index % 2 ? 1 : -1));
  }
  const analysis = analyse({ logs: periodLogs(starts, { days: 5 }) }, addDays(starts[8], 3));
  assert.ok(analysis.stats.cycleLength > 29 && analysis.stats.cycleLength < 30.5, `length ${analysis.stats.cycleLength}`);
  assert.equal(analysis.confidence.level, 'high');
  assert.equal(analysis.stats.periodLength, 5);
});

test('a gap that hides a forgotten period is flagged and left out of the average', () => {
  const starts = ['2026-01-01', '2026-01-29', '2026-02-26', '2026-03-26', '2026-05-21', '2026-06-18'];
  const analysis = analyse({ logs: periodLogs(starts) }, '2026-06-25');
  assert.ok(analysis.cycles.some((cycle) => cycle.kind === 'missedEntry'));
  assert.ok(analysis.warnings.some((warning) => warning.kind === 'missedEntry'));
  assert.ok(Math.abs(analysis.stats.cycleLength - 28) < 0.5);
});

test('a late period warns and rolls the prediction forward', () => {
  const starts = ['2026-08-01', '2026-08-29', '2026-09-26', '2026-10-24'];
  const analysis = analyse({ logs: periodLogs(starts) }, '2026-11-30');
  assert.ok(analysis.current.daysLate > 5);
  assert.equal(analysis.current.phase, 'premenstrual');
  assert.ok(analysis.predictions[0].start > '2026-11-30');
  assert.ok(analysis.warnings.some((warning) => warning.kind === 'late'));
});

test('every day of every likely cycle falls in exactly one phase', () => {
  for (let cycleLength = 21; cycleLength <= 40; cycleLength++) {
    for (const periodLength of [3, 5, 7]) {
      assertEveryDayInOnePhase(phaseLayout(cycleLength, periodLength), `cycle ${cycleLength}, period ${periodLength},`);
    }
  }
});

test('a 28-day cycle matches the guide', () => {
  const layout = phaseLayout(28, 5);
  assert.deepEqual(layout.phases.menstrual, [1, 5]);
  assert.equal(layout.ovulationDay, 15);
  assert.deepEqual(layout.phases.ovulation, [13, 16]);
  assert.deepEqual(layout.phases.premenstrual, [23, 28]);
});

test('ovulation is about 14 days before the next period, a little less in short cycles', () => {
  const daysBeforeNextPeriod = (length) => length + 1 - phaseLayout(length, 5).ovulationDay;
  assert.deepEqual([21, 24, 28, 35, 45].map(daysBeforeNextPeriod), [12, 13, 14, 14, 14]);
});

test('extreme personal timing still covers every day once', () => {
  for (let cycleLength = 21; cycleLength <= 40; cycleLength++) {
    for (const premenstrualDays of [3, 6, 10]) {
      assertEveryDayInOnePhase(phaseLayout(cycleLength, 5, { premenstrualDays }), `cycle ${cycleLength}, premenstrual ${premenstrualDays},`);
    }
  }
});

test('mood logs reveal the hardest days before a period', () => {
  const starts = ['2026-06-01', '2026-06-29', '2026-07-27', '2026-08-24', '2026-09-21'];
  const logs = {
    ...periodLogs(starts, { days: 4 }),
    ...moodLogs(starts, [
      ...[2, 3, 4, 5].map((daysBefore) => [daysBefore, { moods: ['irritable'], source: 'guess' }]),
      [18, { moods: ['happy'], source: 'her' }],
      [14, { moods: ['affectionate'] }],
      [19, { moods: ['fine'] }],
    ]),
  };
  const analysis = analyse({ logs }, '2026-09-25');
  assert.ok(analysis.pattern.ready);
  assert.equal(analysis.pattern.phases.premenstrual.topMoods[0].mood, 'irritable');
  assert.deepEqual(analysis.pattern.hardestStretch, { fromDaysBefore: 5, toDaysBefore: 2 });
});

test('every mood on a day counts towards the pattern', () => {
  const starts = ['2026-06-01', '2026-06-29', '2026-07-27', '2026-08-24', '2026-09-21'];
  const logs = {
    ...periodLogs(starts, { days: 4 }),
    ...moodLogs(starts, [2, 3, 4].map((daysBefore) => [daysBefore, { moods: ['irritable', 'tired'] }])),
  };
  const moods = analyse({ logs }, '2026-09-25').pattern.phases.premenstrual.topMoods.map(({ mood }) => mood);
  assert.deepEqual(moods.sort(), ['irritable', 'tired']);
});

test('pre-period days shift towards what her mood logs show, and ovulation never does', () => {
  const starts = startsEvery('2026-01-05', 9, 30);
  const logs = {
    ...periodLogs(starts, { days: 5 }),
    ...moodLogs(starts, [
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((daysBefore) => [daysBefore, { moods: ['irritable'] }]),
      ...[17, 18, 19, 20, 21].map((daysBefore) => [daysBefore, { moods: ['happy'] }]),
      [12, { moods: ['fine'] }],
    ]),
  };
  const analysis = analyse({ logs }, addDays(starts[8], 2));
  assert.equal(analysis.timing.personalShare, 1);
  assert.equal(analysis.timing.premenstrualDays, 9);
  assert.equal(analysis.layout.ovulationDay, phaseLayout(30, 5).ovulationDay);
  assert.deepEqual(analysis.layout.phases.premenstrual, [22, 30]);
  assertEveryDayInOnePhase(analysis.layout);
});

test('personal timing grows gradually with more cycles', () => {
  const hardestStretch = { fromDaysBefore: 10, toDaysBefore: 1 };
  const threeCycles = personaliseTiming({ cyclesWithLateMoods: 3, hardestStretch });
  assert.equal(threeCycles.personalShare, 0.5);
  assert.equal(threeCycles.premenstrualDays, 8);
  assert.equal(personaliseTiming({ cyclesWithLateMoods: 1, hardestStretch }).premenstrualDays, 6);
});

test('the chance of pregnancy peaks around ovulation', () => {
  const layout = phaseLayout(28, 5);
  const on = (cycleDay) => pregnancyChance(cycleDay, layout, 1.5);
  assert.equal(on(2).level, 'veryLow');
  assert.ok(['high', 'medium'].includes(on(13).level));
  assert.ok(on(13).probability > on(8).probability && on(13).probability > on(20).probability);
  assert.equal(on(26).level, 'veryLow');
});

test('cravings are learned for each phase', () => {
  const starts = ['2026-06-01', '2026-06-29', '2026-07-27', '2026-08-24'];
  const logs = {
    ...periodLogs(starts, { days: 4 }),
    ...moodLogs(starts, [
      [3, { symptoms: ['cravings'], cravings: ['salty', 'cheesy'] }],
      [2, { symptoms: ['cravings'], cravings: ['salty'] }],
    ]),
  };
  const { phases } = analyse({ logs }, '2026-08-30').pattern;
  assert.ok(phases.premenstrual.hasEnoughCravings);
  assert.deepEqual(phases.premenstrual.topCravings.slice(0, 2), ['salty', 'cheesy']);
  assert.equal(phases.ovulation.hasEnoughCravings, false);
});

test('past, present and future days are described', () => {
  const starts = ['2026-10-01', '2026-10-29', '2026-11-26'];
  const analysis = analyse({ logs: periodLogs(starts, { days: 5 }) }, '2026-12-05');
  assert.equal(describeDay('2026-10-02', analysis).phase, 'menstrual');
  assert.equal(describeDay('2026-10-14', analysis).phase, 'ovulation');
  const nextButOne = describeDay(analysis.predictions[1].start, analysis);
  assert.equal(nextButOne.phase, 'menstrual');
  assert.equal(nextButOne.isPredicted, true);
  assert.ok(predictedPeriodDays(analysis).has(analysis.predictions[1].start));
  assert.equal(describeDay('2026-09-01', analysis).phase, null);
});

test('a last day ends the period, and bleeding that comes back soon after belongs to it', () => {
  const logs = {
    '2026-11-01': { flow: 'unknown' },
    '2026-11-04': { flow: 'end' },
    '2026-11-06': { flow: 'unknown' },
    '2026-11-07': { flow: 'end' },
    '2026-11-29': { flow: 'unknown' },
  };
  const periods = derivePeriods(logs);
  assert.equal(periods.length, 2);
  assert.equal(periods[0].length, 7);
  assert.equal(periods[0].ended, true);
  const analysis = analyse({ logs }, '2026-12-05');
  assert.equal(analysis.cycles[0].length, 28);
  assert.ok(!analysis.cycles.some((cycle) => cycle.kind === 'tooShort'));
});

test('a first and last day alone give the period length', () => {
  const logs = {
    '2026-10-01': { flow: 'unknown' },
    '2026-10-06': { flow: 'end' },
    '2026-10-29': { flow: 'unknown' },
    '2026-11-03': { flow: 'end' },
    '2026-11-26': { flow: 'unknown' },
  };
  const analysis = analyse({ logs }, '2026-12-01');
  assert.equal(analysis.periods[0].length, 6);
  assert.equal(analysis.stats.periodLength, 6);
});

test('a long gap asks once; "really that long" counts it and "forgot to log" hides it', () => {
  const logs = periodLogs([...startsEvery('2026-01-01', 5, 28), '2026-07-10', '2026-08-07'], { flow: 'unknown' });
  const asked = analyse({ logs }, '2026-08-20');
  const warning = gapWarningFor(asked, '2026-04-23');
  assert.ok(warning);
  assert.ok(needsAnswer(warning));

  const real = analyse({ logs, cycleNotes: { '2026-04-23': 'real' } }, '2026-08-20');
  assert.equal(gapWarningFor(real, '2026-04-23'), undefined);
  assert.equal(real.cycles.find((cycle) => cycle.start === '2026-04-23').kind, 'counted');
  assert.ok(real.stats.cycleLength > asked.stats.cycleLength);

  const forgot = analyse({ logs, cycleNotes: { '2026-04-23': 'missed' } }, '2026-08-20');
  assert.equal(gapWarningFor(forgot, '2026-04-23'), undefined);
  assert.equal(Math.round(forgot.stats.cycleLength), Math.round(asked.stats.cycleLength));
});

test('answers saved by the old app still hide their gap warnings', () => {
  const logs = periodLogs([...startsEvery('2026-01-01', 4, 28), '2026-05-21'], { flow: 'unknown' });
  assert.ok(gapWarningFor(analyse({ logs }, '2026-06-01'), '2026-03-26'));
  const store = createStore({ key: 'test', appName: 'Test', storage: new MemoryStorage() });
  const migrated = store.normalise({ logs, ack: ['missed:2026-03-26'] });
  assert.equal(gapWarningFor(analyse(migrated, '2026-06-01'), '2026-03-26'), undefined);
});

test('once forgotten periods are marked, no warnings remain', () => {
  const starts = ['2026-01-03', '2026-02-01', '2026-03-04', '2026-04-25', '2026-05-26', '2026-08-23', '2026-09-22', '2026-10-21', '2026-11-20'];
  const logs = periodLogs(starts, { flow: 'unknown' });
  const asked = analyse({ logs }, '2026-12-01');
  const gaps = asked.warnings.filter(needsAnswer);
  assert.equal(gaps.length, 2);
  const cycleNotes = Object.fromEntries(gaps.map((gap) => [gap.gapStart, 'missed']));
  const answered = analyse({ logs, cycleNotes }, '2026-12-01');
  assert.deepEqual(answered.warnings, []);
  assert.ok(Math.abs(answered.stats.cycleLength - 29.5) < 1.5);
});

test('pregnancy mode pauses predictions and late warnings', () => {
  const logs = periodLogs(startsEvery('2026-01-01', 5, 28), { flow: 'unknown' });
  const analysis = analyse({ logs, pregnancies: [{ start: '2026-05-25', end: null }] }, '2026-08-01');
  assert.equal(analysis.pregnancy.isActive, true);
  assert.equal(analysis.current, null);
  assert.deepEqual(analysis.predictions, []);
  assert.ok(!analysis.warnings.some((warning) => warning.kind === 'late'));
  assert.equal(analysis.pregnancy.lastPeriodStart, '2026-04-23');
  assert.equal(analysis.pregnancy.week, Math.floor(daysBetween('2026-04-23', '2026-08-01') / 7));
  assert.equal(analysis.pregnancy.days, daysBetween('2026-05-25', '2026-08-01') + 1);
  assert.equal(describeDay('2026-06-10', analysis).isPregnant, true);
  assert.equal(describeDay('2026-04-01', analysis).isPregnant, false);
  assert.equal(analysis.stats.countedCycles, 4);
});

test('after pregnancy mode ends it waits for a period, then leaves the gap out', () => {
  const logs = periodLogs(startsEvery('2026-01-01', 5, 28), { flow: 'unknown' });
  const pregnancies = [{ start: '2026-05-25', end: '2027-01-10' }];
  const waiting = analyse({ logs, pregnancies }, '2027-01-20');
  assert.equal(waiting.pregnancy.isActive, false);
  assert.deepEqual(waiting.predictions, []);

  logs['2027-03-15'] = { flow: 'unknown' };
  const back = analyse({ logs, pregnancies }, '2027-03-20');
  assert.equal(back.pregnancy, null);
  assert.equal(back.current.day, 6);
  assert.ok(back.predictions.length > 0);
  assert.equal(back.cycles.find((cycle) => cycle.start === '2026-04-23').kind, 'pregnancy');
  assert.ok(!back.warnings.some(needsAnswer));
  assert.equal(back.stats.countedCycles, 0);
  assert.equal(back.cyclesVary, true);
  assert.equal(back.confidence.reason, 'freshStart');
});

const VARYING_STARTS = ['2026-01-01', '2026-02-10', '2026-03-08', '2026-05-07', '2026-06-06'];

test('varying cycles count long gaps, widen the range and wait before calling a period late', () => {
  const logs = periodLogs(VARYING_STARTS, { days: 4 });
  const standard = analyse({ logs }, '2026-07-20');
  const varying = analyse({ logs }, '2026-07-20', { cyclesVary: true });
  assert.ok(varying.stats.countedCycles > standard.stats.countedCycles);
  assert.deepEqual(varying.range, { shortest: 23, longest: 65 });
  assert.equal(varying.predictions[0].latest, '2026-08-10');
  assert.ok(daysBetween('2026-08-04', analyse({ logs }, '2026-08-04', { cyclesVary: true }).predictions[0].latest) >= 5);
  assert.ok(standard.current.daysLate > 0);
  assert.equal(varying.current.daysLate, 0);
  assert.ok(varying.predictions[0].earliest > '2026-07-20');
  assert.ok(varying.predictions[0].latest >= varying.predictions[0].start);
  assert.deepEqual(varying.warnings.map((warning) => [warning.kind, warning.level]), [['outsideTypicalRange', 'info']]);
  assert.ok(analyse({ logs }, '2026-10-20', { cyclesVary: true }).warnings.some((warning) => warning.kind === 'late'));
});

test('without natural phases there is no ovulation, fertility, or late period', () => {
  const logs = periodLogs(['2026-01-01', '2026-01-29', '2026-02-26'], { days: 4 });
  const soon = analyse({ logs }, '2026-03-10', { phasesApply: false });
  assert.equal(soon.current.phase, null);
  assert.equal(soon.current.pregnancyChance.level, 'unknown');
  assert.equal(soon.predictions.length, 6);
  assert.ok(!describeDay('2026-03-11', soon).isOvulation);
  assert.equal(describeDay('2026-02-26', soon).phase, null);
  const longAfter = analyse({ logs }, '2026-07-01', { phasesApply: false });
  assert.equal(longAfter.current.daysLate, 0);
  assert.deepEqual(longAfter.predictions, []);
  assert.deepEqual(longAfter.warnings, []);
});

test('a period over 7 days is flagged, 7 days is not', () => {
  const isFlagged = (days) => analyse({ logs: periodLogs(['2026-01-01'], { days }) }, '2026-01-12').warnings.some((warning) => warning.kind === 'longPeriod');
  assert.equal(isFlagged(7), false);
  assert.equal(isFlagged(8), true);
});

test('what was logged decides whether today is her period', () => {
  const before = periodLogs(['2026-10-01', '2026-10-29', '2026-11-26'], { days: 6 });
  const ended = analyse({ logs: { ...before, '2026-12-24': { flow: 'medium' }, '2026-12-25': { flow: 'end' } } }, '2026-12-26');
  assert.equal(ended.current.phase, 'follicular');
  assert.equal(describeDay('2026-12-26', ended).phase, 'follicular');
  const long = analyse({ logs: { ...before, ...periodLogs(['2026-12-24'], { days: 9 }) } }, '2027-01-01');
  assert.equal(long.current.phase, 'menstrual');
});

test('"I forgot to log it" stops applying once the missing period is added', () => {
  const kinds = (starts) => analyse({ logs: periodLogs(starts, { days: 4 }), cycleNotes: { '2026-09-01': 'missed' } }, '2026-12-01').cycles.map((cycle) => cycle.kind);
  assert.deepEqual(kinds(['2026-09-01', '2026-10-27']), ['missedEntry']);
  assert.deepEqual(kinds(['2026-09-01', '2026-09-29', '2026-10-27']), ['counted', 'counted']);
});

test('a last day logged on its own is taken as the end of a period, not its first day', () => {
  const analysis = analyse({ logs: { ...periodLogs(['2026-10-01', '2026-10-29'], { days: 5 }), '2026-11-30': { flow: 'end' } } }, '2026-12-02');
  assert.equal(analysis.periods.at(-1).start, '2026-11-26');
  assert.equal(analysis.current.day, 7);
});

test('a period longer than usual is still a period today', () => {
  const analysis = analyse({ logs: periodLogs(['2026-12-01'], { days: 8 }) }, '2026-12-08');
  assert.equal(analysis.current.phase, 'menstrual');
});

test('last days logged on their own say nothing about how long her periods are', () => {
  const analysis = analyse({ logs: periodLogs(['2026-09-01', '2026-09-29', '2026-10-27'], { flow: 'end' }) }, '2026-11-10');
  assert.equal(analysis.stats.periodLength, 5);
});

test('the day after a logged last day is no longer her period, on Today and in the calendar', () => {
  const logs = { ...periodLogs(['2026-10-01', '2026-10-29', '2026-11-26'], { days: 6 }), '2026-12-24': { flow: 'medium' }, '2026-12-25': { flow: 'end' } };
  const analysis = analyse({ logs }, '2026-12-26');
  assert.equal(analysis.current.phase, 'follicular');
  assert.equal(describeDay('2026-12-26', analysis).phase, 'follicular');
});
