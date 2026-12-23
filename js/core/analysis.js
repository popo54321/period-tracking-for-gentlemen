import { addDays, daysBetween } from './dates.js';
import { derivePeriods, fillInForgottenStarts, periodContaining, MAX_GAP_INSIDE_ONE_PERIOD } from './periods.js';
import { classifyCycles, splitStrayBleeds, SHORTEST_REAL_CYCLE } from './cycles.js';
import { phaseLayout, phaseOnDate, phaseOnDay } from './phases.js';
import { learnMoodPattern, personaliseTiming } from './mood-pattern.js';
import { fertileDays, pregnancyChance, UNKNOWN_CHANCE } from './fertility.js';
import { pregnancyStretches, pregnancyStatus, isDuringPregnancy } from './pregnancy.js';
import { rateConfidence, collectWarnings } from './assessment.js';
import { recencyWeightedStats } from './statistics.js';

const STANDARD_CYCLE_LENGTH = 28;
const STANDARD_PERIOD_LENGTH = 5;

const CYCLES_REMEMBERED = 12;
const PERIODS_REMEMBERED = 8;
const LONGEST_PERIOD_TO_LEARN_FROM = 10;
const RECENCY_DECAY = 0.85;
const STANDARD_LENGTH_WEIGHT_IN_CYCLES = 1;
const STANDARD_WEIGHT_IN_CYCLES = 2;
const CYCLES_OF_SILENCE_BEFORE_STALE = 2;
const STANDARD_VARIATION = 3.5;
const MOST_DAYS_LATE_TO_STRETCH = 10;
const PREDICTIONS_AHEAD = 3;
const MARGIN_FOR_80_PERCENT = 1.28;
const LONGEST_CYCLE_TO_COLOUR = 60;

function estimateCycleLength(counted) {
  const lengths = counted.map((cycle) => cycle.length);
  const { mean, deviation } = recencyWeightedStats(lengths, RECENCY_DECAY);
  const count = lengths.length;
  const cycleLength = count
    ? (mean * count + STANDARD_CYCLE_LENGTH * STANDARD_LENGTH_WEIGHT_IN_CYCLES) / (count + STANDARD_LENGTH_WEIGHT_IN_CYCLES)
    : STANDARD_CYCLE_LENGTH;
  const variation = count >= 2 ? deviation : null;
  const spread = variation === null
    ? STANDARD_VARIATION
    : Math.max(1, (variation * count + STANDARD_VARIATION * STANDARD_WEIGHT_IN_CYCLES) / (count + STANDARD_WEIGHT_IN_CYCLES));
  return { cycleLength, averageLogged: mean, variation, spread, lengths };
}

function estimatePeriodLength(periods, today) {
  const isFinished = (period) => period.ended || daysBetween(period.end, today) > MAX_GAP_INSIDE_ONE_PERIOD;
  const lengths = periods
    .filter((period) => isFinished(period) && period.loggedDays >= 2 && period.length <= LONGEST_PERIOD_TO_LEARN_FROM)
    .map((period) => period.length)
    .slice(-PERIODS_REMEMBERED);
  if (!lengths.length) return STANDARD_PERIOD_LENGTH;
  return Math.round((lengths.reduce((sum, length) => sum + length, 0) + STANDARD_PERIOD_LENGTH) / (lengths.length + 1));
}

function currentCycle(lastPeriod, layout, spread, today) {
  const day = daysBetween(lastPeriod.start, today) + 1;
  const length = layout.cycleLength;
  const daysLate = Math.max(0, day - length - 1);
  return {
    start: lastPeriod.start,
    day,
    length,
    phase: phaseOnDate(today, lastPeriod, layout),
    daysLate,
    daysToNextPeriod: length - day + 1,
    pregnancyChance: day > length ? UNKNOWN_CHANCE : pregnancyChance(day, layout, spread),
    fertileDays: fertileDays(layout, spread),
  };
}

// The average is itself a guess, so the range widens faster the further ahead it looks.
const marginFor = (ahead, spread, countedCycles) =>
  Math.max(1, Math.round(MARGIN_FOR_80_PERCENT * spread * Math.sqrt(ahead + (ahead * ahead) / (countedCycles + STANDARD_WEIGHT_IN_CYCLES))));

// The later she already is, the longer the wait still tends to be.
function predictPeriods({ lastPeriod, cycleLength, spread, countedCycles, today }) {
  const expected = addDays(lastPeriod.start, cycleLength);
  const isLate = expected < today;
  const stretch = isLate ? Math.round(Math.min(daysBetween(expected, today), MOST_DAYS_LATE_TO_STRETCH) / 2) : 0;
  const firstPossibleDay = isLate ? addDays(today, 1) : today;
  const firstStart = isLate ? addDays(today, 1 + stretch) : expected;
  return Array.from({ length: PREDICTIONS_AHEAD }, (_, index) => {
    const start = addDays(firstStart, index * cycleLength);
    const usualMargin = marginFor(index + 1, spread, countedCycles);
    const margin = usualMargin + stretch;
    const earliest = addDays(start, -margin);
    return { start, margin, usualMargin, earliest: earliest > firstPossibleDay ? earliest : firstPossibleDay, latest: addDays(start, margin) };
  });
}

export function analyse(data, today, { skipsOvulation = false, periodsMayStop = false } = {}) {
  const logs = data.logs ?? {};
  const { periods: logged, strayGaps } = splitStrayBleeds(derivePeriods(logs).filter((period) => period.start <= today));
  const periods = fillInForgottenStarts(logged);
  const pregnancies = pregnancyStretches(data.pregnancies ?? [], today);
  const isPregnantOn = (date) => isDuringPregnancy(date, pregnancies);
  const cycles = classifyCycles(periods, data.cycleNotes ?? {}, pregnancies);
  const counted = cycles.filter((cycle) => cycle.kind === 'counted').slice(-CYCLES_REMEMBERED);
  const { cycleLength, averageLogged, variation, spread, lengths } = estimateCycleLength(counted);
  const periodLength = estimatePeriodLength(periods, today);
  const roundedLength = Math.round(cycleLength);

  const standardLayout = phaseLayout(roundedLength, periodLength);
  const timing = { ...personaliseTiming(learnMoodPattern({ logs, periods, layout: standardLayout, today, timing: {}, isPregnantOn })), skipsOvulation };
  const layout = phaseLayout(roundedLength, periodLength, timing);
  const pattern = learnMoodPattern({ logs, periods, layout, today, timing, isPregnantOn });

  const lastPeriod = periods.at(-1) ?? null;
  const pregnancy = pregnancyStatus(pregnancies, periods, today);
  const cycleNow = lastPeriod && !pregnancy ? currentCycle(lastPeriod, layout, spread, today) : null;
  const periodsHaveStopped = Boolean(periodsMayStop && cycleNow?.daysLate);
  const tracking = cycleNow && !periodsHaveStopped;
  const current = tracking ? cycleNow : null;
  const predictions = tracking ? predictPeriods({ lastPeriod, cycleLength: roundedLength, spread, countedCycles: lengths.length, today }) : [];
  const lastLogged = Object.keys(logs).filter((date) => date <= today).sort().at(-1) ?? null;
  const logsAreStale = Boolean(current?.daysLate > 0 && lastLogged && daysBetween(lastLogged, today) > roundedLength * CYCLES_OF_SILENCE_BEFORE_STALE);

  return {
    today,
    hasData: periods.length > 0,
    periods,
    cycles,
    stats: {
      cycleLength: Math.round(cycleLength * 10) / 10,
      roundedCycleLength: roundedLength,
      averageLogged: averageLogged === null ? null : Math.round(averageLogged * 10) / 10,
      variation: variation === null ? null : Math.round(variation * 10) / 10,
      periodLength,
      countedCycles: lengths.length,
    },
    layout,
    timing,
    pattern,
    pregnancy,
    pregnancies,
    daysWithoutPeriod: periodsHaveStopped ? cycleNow.day : null,
    current,
    predictions,
    lastLogged,
    logsAreStale,
    confidence: rateConfidence({ countedCycles: lengths.length, variation, periodsLogged: periods.length, logsAreStale }),
    warnings: collectWarnings({ cycles, strayGaps, counted, averageLogged, variation, current, predictions, periods }),
  };
}

function predictedDay(date, analysis) {
  const prediction = analysis.predictions.findLast((candidate) => date >= candidate.start);
  if (!prediction) return null;
  const cycleDay = daysBetween(prediction.start, date) + 1;
  const { roundedCycleLength, periodLength } = analysis.stats;
  if (cycleDay > roundedCycleLength + 10) return { cycleDay: null, phase: null };
  const layout = phaseLayout(roundedCycleLength, periodLength, analysis.timing);
  return { cycleDay, phase: phaseOnDay(cycleDay, layout), isOvulation: !analysis.timing.skipsOvulation && cycleDay === layout.ovulationDay, isPredicted: true };
}

export function describeDay(date, analysis) {
  const blank = { date, phase: null, cycleDay: null, isOvulation: false, isPredicted: false, isPregnant: false };
  if (isDuringPregnancy(date, analysis.pregnancies)) return { ...blank, isPregnant: true };
  if (!analysis.hasData) return blank;
  const { periods } = analysis;
  const period = periodContaining(date, periods);
  if (!period) return blank;
  const nextPeriod = periods[periods.indexOf(period) + 1];
  const isOpenCycle = !nextPeriod;
  if (isOpenCycle && analysis.pregnancy) return blank;
  if (isOpenCycle && analysis.daysWithoutPeriod) return { ...blank, phase: date <= period.end ? 'menstrual' : null };
  if (isOpenCycle && date > analysis.today) {
    const predicted = predictedDay(date, analysis);
    if (predicted) return { ...blank, ...predicted };
  }
  const cycleLength = nextPeriod
    ? daysBetween(period.start, nextPeriod.start)
    : analysis.predictions.length ? daysBetween(period.start, analysis.predictions[0].start) : analysis.stats.roundedCycleLength;
  const cycleDay = daysBetween(period.start, date) + 1;
  const isPredicted = isOpenCycle && date > analysis.today;
  if (cycleLength < SHORTEST_REAL_CYCLE || cycleLength > LONGEST_CYCLE_TO_COLOUR) return { ...blank, cycleDay, isPredicted };
  const layout = phaseLayout(cycleLength, analysis.stats.periodLength, analysis.timing);
  return {
    ...blank,
    cycleDay,
    phase: phaseOnDate(date, period, layout),
    isOvulation: !analysis.timing.skipsOvulation && cycleDay === layout.ovulationDay,
    isPredicted,
  };
}
