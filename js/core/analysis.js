import { addDays, daysBetween, laterOf } from './dates.js';
import { derivePeriods, fillInForgottenStarts, periodContaining } from './periods.js';
import { classifyCycles, SHORTEST_REAL_CYCLE } from './cycles.js';
import { estimateCycleLength } from './cycle-length.js';
import { phaseLayout, phaseOnDate, phaseOnDay } from './phases.js';
import { learnMoodPattern, personaliseTiming } from './mood-pattern.js';
import { pregnancyChance, UNKNOWN_CHANCE } from './fertility.js';
import { pregnancyStretches, pregnancyStatus, isDuringPregnancy } from './pregnancy.js';
import { rateConfidence, collectWarnings, isIrregular } from './assessment.js';
import { sortBleeds } from './set-aside.js';
import { average } from './statistics.js';

export const STANDARD_CYCLE_LENGTH = 28;
const STANDARD_PERIOD_LENGTH = 5;

const CYCLES_REMEMBERED = 12;
const PERIODS_REMEMBERED = 8;
const LONGEST_PERIOD_TO_LEARN_FROM = 10;
const DAYS_UNTIL_A_PERIOD_IS_OVER = 3;
const PREDICTIONS_AHEAD = 6;
const LONGEST_CYCLE_TO_COLOUR = 60;
const CYCLES_UNTIL_SETTLED = 3;
const FIRST_VARYING_RANGE = { shortest: 21, longest: 45, longestInPerimenopause: 60 };
const NARROWEST_VARYING_WINDOW = 5;
const LONGEST_WAIT_TO_FORECAST = { days: 45, usualCycles: 1.6 };
const FIRST_DAYS_ADDED_WHEN_LATE = 4;
const MOST_DAYS_ADDED_WHEN_LATE = 14;
const A_YEAR = 365;

function estimatePeriodLength(periods, today) {
  const isOver = (period) => period.ended || daysBetween(period.end, today) >= DAYS_UNTIL_A_PERIOD_IS_OVER;
  const lengths = periods
    .filter((period) => (period.ended || period.loggedDays >= 2) && period.length <= LONGEST_PERIOD_TO_LEARN_FROM && isOver(period))
    .map((period) => period.length)
    .slice(-PERIODS_REMEMBERED);
  if (!lengths.length) return STANDARD_PERIOD_LENGTH;
  return Math.round((lengths.reduce((sum, length) => sum + length, 0) + STANDARD_PERIOD_LENGTH) / (lengths.length + 1));
}

function varyingRange(lengths, estimated, perimenopause) {
  if (lengths.length < CYCLES_UNTIL_SETTLED) {
    const longest = perimenopause ? FIRST_VARYING_RANGE.longestInPerimenopause : FIRST_VARYING_RANGE.longest;
    return { shortest: Math.min(FIRST_VARYING_RANGE.shortest, ...lengths), longest: Math.max(longest, ...lengths) };
  }
  const room = 12 / (lengths.length + 1);
  return {
    shortest: Math.max(SHORTEST_REAL_CYCLE, Math.min(estimated.earliest, Math.min(...lengths) - Math.round(room))),
    longest: Math.max(estimated.latest, Math.max(...lengths) + Math.round(2 * room)),
  };
}

function currentCycle(lastPeriod, layout, { today, phasesApply, cyclesVary, perimenopause, range, spread }) {
  const day = daysBetween(lastPeriod.start, today) + 1;
  const length = layout.cycleLength;
  const daysPast = day - 1 - length;
  const daysSinceStart = day - 1;
  const mayBeMenopause = Boolean(perimenopause) && daysSinceStart >= A_YEAR;
  const isLate = phasesApply && !mayBeMenopause && daysSinceStart > range.longest;
  const waitWorthForecasting = Math.max(range.longest, Math.min(LONGEST_WAIT_TO_FORECAST.days, LONGEST_WAIT_TO_FORECAST.usualCycles * length));
  return {
    start: lastPeriod.start,
    day,
    length,
    phase: phasesApply && !cyclesVary ? phaseOnDate(today, lastPeriod, layout) : null,
    daysPast,
    daysLate: isLate ? (cyclesVary ? daysSinceStart - range.longest : daysPast) : 0,
    daysPastRange: isLate ? daysSinceStart - range.longest : 0,
    daysToNextPeriod: -daysPast,
    mayBeMenopause,
    isBeyondForecast: daysSinceStart > (phasesApply ? waitWorthForecasting : range.longest),
    pregnancyChance: !phasesApply || cyclesVary || daysPast >= 0 ? UNKNOWN_CHANCE : pregnancyChance(day, layout, spread),
  };
}

function predictPeriods(current, estimate, { today, cyclesVary, range }) {
  if (current.isBeyondForecast) return [];
  const isAnyDayNow = current.daysPast >= 0;
  const tomorrow = addDays(today, 1);
  const notBeforeTomorrow = (date) => (date > tomorrow ? date : tomorrow);
  const predictionFor = ({ best, earliest, latest }) => ({
    start: addDays(current.start, best),
    earliest: notBeforeTomorrow(addDays(current.start, earliest)),
    latest: addDays(current.start, latest),
    margin: Math.ceil((latest - earliest) / 2),
  });
  if (cyclesVary) {
    const likely = predictionFor({ best: estimate.best, earliest: range.shortest, latest: range.longest });
    const soonestLatest = addDays(today, NARROWEST_VARYING_WINDOW);
    return [{ ...likely, start: notBeforeTomorrow(likely.start), latest: likely.latest > soonestLatest ? likely.latest : soonestLatest, isAnyDayNow }];
  }
  if (isAnyDayNow) {
    const stillLikely = addDays(today, Math.min(MOST_DAYS_ADDED_WHEN_LATE, FIRST_DAYS_ADDED_WHEN_LATE + current.daysPast));
    const likely = predictionFor(estimate.range(1));
    return [{ ...likely, start: tomorrow, latest: likely.latest > stillLikely ? likely.latest : stillLikely, isAnyDayNow }];
  }
  return Array.from({ length: PREDICTIONS_AHEAD }, (_, index) => ({ ...predictionFor(estimate.range(index + 1)), isAnyDayNow }));
}

function freshStartFrom(hormonesOffOn, pregnancies, phasesApply) {
  if (!phasesApply) return '';
  return pregnancies.filter((stretch) => !stretch.isActive).reduce((latest, stretch) => laterOf(latest, stretch.lastDay), hormonesOffOn);
}

export function analyse(data, today, { phasesApply: naturalCycles = true, cyclesVary: saysCyclesVary = false, perimenopause = false, hormonesOffOn: stoppedOn = '' } = {}) {
  const logs = data.logs ?? {};
  const pregnancies = pregnancyStretches(data.pregnancies ?? [], today);
  const isPregnantOn = (date) => isDuringPregnancy(date, pregnancies);
  const hormonesOffOn = naturalCycles ? stoppedOn : '';
  const bleeds = derivePeriods(logs).filter((bleed) => bleed.start <= today);
  const { periods: logged, setAside } = sortBleeds(bleeds, { answers: data.bleedNotes, pregnancies, hormonesOffOn });
  const periods = fillInForgottenStarts(logged);

  const freshStart = freshStartFrom(hormonesOffOn, pregnancies, naturalCycles);
  const isSinceFreshStart = ({ start }) => start >= freshStart;
  const waitingAfterHormones = Boolean(hormonesOffOn) && !periods.some((period) => period.start >= hormonesOffOn);
  const phasesApply = naturalCycles && !waitingAfterHormones;

  const cyclesWhen = (cyclesVary) => {
    const all = classifyCycles(periods, { notes: data.cycleNotes, pregnancies, cyclesVary });
    return { all, counted: all.filter((cycle) => cycle.kind === 'counted' && isSinceFreshStart(cycle)).slice(-CYCLES_REMEMBERED) };
  };
  const logsShowIrregular = phasesApply && isIrregular(cyclesWhen(false).counted);
  const isSettling = phasesApply && Boolean(freshStart) && cyclesWhen(true).counted.length < CYCLES_UNTIL_SETTLED;
  const cyclesVary = phasesApply && (saysCyclesVary || logsShowIrregular || isSettling);
  const { all: cycles, counted } = cyclesWhen(cyclesVary);

  const lengths = counted.map((cycle) => cycle.length);
  const estimate = estimateCycleLength(lengths);
  const { spread } = estimate;
  const next = estimate.range(1);
  const range = cyclesVary ? varyingRange(lengths, next, perimenopause) : { shortest: next.earliest, longest: next.latest };
  const periodLength = estimatePeriodLength(periods.filter(isSinceFreshStart), today);

  const moodLogs = hormonesOffOn ? Object.fromEntries(Object.entries(logs).filter(([date]) => date >= hormonesOffOn)) : logs;
  const learnFrom = { logs: moodLogs, periods, today, isPregnantOn };
  const timing = personaliseTiming(learnMoodPattern({ ...learnFrom, layout: phaseLayout(estimate.best, periodLength), timing: {} }));
  const layout = phaseLayout(estimate.best, periodLength, timing);
  const pattern = learnMoodPattern({ ...learnFrom, layout, timing });

  const lastPeriod = periods.at(-1) ?? null;
  const pregnancy = pregnancyStatus(pregnancies, periods, today);
  const situation = { today, phasesApply, cyclesVary, perimenopause, range, spread };
  const current = lastPeriod && !pregnancy ? currentCycle(lastPeriod, layout, situation) : null;
  const predictions = current && !waitingAfterHormones ? predictPeriods(current, estimate, situation) : [];
  const recentCycles = cycles.filter(isSinceFreshStart);

  return {
    today,
    phasesApply,
    cyclesVary,
    logsShowIrregular,
    isSettling,
    waitingAfterHormones: waitingAfterHormones ? hormonesOffOn : '',
    freshStart,
    perimenopause,
    hasData: periods.length > 0,
    periods,
    setAside,
    cycles,
    spread,
    stats: {
      cycleLength: Math.round((lengths.length ? average(lengths) : estimate.average) * 10) / 10,
      roundedCycleLength: estimate.best,
      shortest: lengths.length ? Math.min(...lengths) : null,
      longest: lengths.length ? Math.max(...lengths) : null,
      periodLength,
      countedCycles: lengths.length,
    },
    layout,
    timing,
    pattern,
    pregnancy,
    pregnancies,
    current,
    predictions,
    range,
    confidence: rateConfidence({ lengths, range, periodsLogged: periods.length, isLate: Boolean(current?.daysLate), isSettling, cyclesVary }),
    warnings: collectWarnings({ cycles: recentCycles, counted, current, periods, today, phasesApply, saysCyclesVary, isSettling, logsShowIrregular }),
  };
}

function predictedDay(date, analysis) {
  const prediction = analysis.predictions.findLast((candidate) => date >= candidate.start);
  if (!prediction) return null;
  if (prediction.isAnyDayNow) return { cycleDay: null, phase: null };
  const cycleDay = daysBetween(prediction.start, date) + 1;
  const { roundedCycleLength, periodLength } = analysis.stats;
  if (cycleDay > roundedCycleLength) return { cycleDay: null, phase: null };
  const layout = phaseLayout(roundedCycleLength, periodLength, analysis.timing);
  return { cycleDay, phase: phaseOnDay(cycleDay, layout), isOvulation: cycleDay === layout.ovulationDay, isPredicted: true };
}

export function describeDay(date, analysis) {
  const day = describeNaturalDay(date, analysis);
  return analysis.phasesApply === false ? { ...day, phase: null, isOvulation: false } : day;
}

function describeNaturalDay(date, analysis) {
  const blank = { date, phase: null, cycleDay: null, isOvulation: false, isPredicted: false, isPregnant: false };
  if (isDuringPregnancy(date, analysis.pregnancies)) return { ...blank, isPregnant: true };
  if (!analysis.hasData) return blank;
  const { periods, cyclesVary } = analysis;
  const period = periodContaining(date, periods);
  if (!period) return blank;
  const nextPeriod = periods[periods.indexOf(period) + 1];
  const isOpenCycle = !nextPeriod;
  if (isOpenCycle && analysis.pregnancy) return blank;
  const cycleDay = daysBetween(period.start, date) + 1;
  if (cyclesVary) return { ...blank, cycleDay, phase: date <= period.end ? 'menstrual' : null };
  if (isOpenCycle) {
    const predicted = predictedDay(date, analysis);
    if (predicted) return { ...blank, ...predicted };
  }
  const cycleLength = nextPeriod ? daysBetween(period.start, nextPeriod.start) : Math.max(analysis.layout.cycleLength, analysis.current?.day ?? 0);
  const isPredicted = isOpenCycle && date > analysis.today;
  if (cycleLength < SHORTEST_REAL_CYCLE || cycleLength > LONGEST_CYCLE_TO_COLOUR || cycleDay > cycleLength) return { ...blank, cycleDay, isPredicted };
  const layout = phaseLayout(cycleLength, analysis.stats.periodLength, analysis.timing);
  return {
    ...blank,
    cycleDay,
    phase: phaseOnDate(date, period, layout),
    isOvulation: cycleDay === layout.ovulationDay,
    isPredicted,
  };
}
