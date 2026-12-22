import { addDays, daysBetween } from './dates.js';
import { derivePeriods, periodContaining } from './periods.js';
import { classifyCycles, SHORTEST_REAL_CYCLE } from './cycles.js';
import { phaseLayout, phaseOnDay } from './phases.js';
import { learnMoodPattern, personaliseTiming } from './mood-pattern.js';
import { pregnancyChance, UNKNOWN_CHANCE } from './fertility.js';
import { pregnancyStretches, pregnancyStatus, isDuringPregnancy } from './pregnancy.js';
import { rateConfidence, collectWarnings } from './assessment.js';
import { recencyWeightedStats } from './statistics.js';

export const STANDARD_CYCLE_LENGTH = 28;
export const STANDARD_PERIOD_LENGTH = 5;

const CYCLES_REMEMBERED = 12;
const PERIODS_REMEMBERED = 8;
const LONGEST_PERIOD_TO_LEARN_FROM = 10;
const RECENCY_DECAY = 0.85;
const STANDARD_WEIGHT_IN_CYCLES = 2;
const CYCLES_OF_SILENCE_BEFORE_STALE = 2;
const STANDARD_VARIATION = 3.5;
const PREDICTIONS_AHEAD = 3;
const MARGIN_FOR_80_PERCENT = 1.28;
const LONGEST_CYCLE_TO_COLOUR = 60;

function estimateCycleLength(counted) {
  const lengths = counted.map((cycle) => cycle.length);
  const { mean, deviation } = recencyWeightedStats(lengths, RECENCY_DECAY);
  const count = lengths.length;
  const cycleLength = count
    ? (mean * count + STANDARD_CYCLE_LENGTH * STANDARD_WEIGHT_IN_CYCLES) / (count + STANDARD_WEIGHT_IN_CYCLES)
    : STANDARD_CYCLE_LENGTH;
  const variation = count >= 2 ? deviation : null;
  const spread = variation === null ? STANDARD_VARIATION : Math.max(1, (variation * count + STANDARD_VARIATION) / (count + 1));
  return { cycleLength, variation, spread, lengths };
}

function estimatePeriodLength(periods) {
  const lengths = periods
    .filter((period) => (period.ended || period.loggedDays >= 2) && period.length <= LONGEST_PERIOD_TO_LEARN_FROM)
    .map((period) => period.length)
    .slice(-PERIODS_REMEMBERED);
  if (!lengths.length) return STANDARD_PERIOD_LENGTH;
  return Math.round((lengths.reduce((sum, length) => sum + length, 0) + STANDARD_PERIOD_LENGTH) / (lengths.length + 1));
}

function currentCycle(lastPeriod, layout, variation, today) {
  const day = daysBetween(lastPeriod.start, today) + 1;
  const length = layout.cycleLength;
  const daysLate = Math.max(0, day - length);
  return {
    start: lastPeriod.start,
    day,
    length,
    phase: phaseOnDay(day, layout),
    daysLate,
    daysToNextPeriod: length - day + 1,
    pregnancyChance: daysLate > 0 ? UNKNOWN_CHANCE : pregnancyChance(day, layout, variation),
  };
}

function predictPeriods(lastPeriod, cycleLength, spread, today) {
  const predictions = [];
  let start = addDays(lastPeriod.start, cycleLength);
  if (start <= today) start = addDays(today, 1);
  for (let ahead = 1; ahead <= PREDICTIONS_AHEAD; ahead++) {
    if (ahead > 1) start = addDays(predictions.at(-1).start, cycleLength);
    const margin = Math.max(1, Math.round(MARGIN_FOR_80_PERCENT * spread * Math.sqrt(ahead)));
    const earliest = addDays(start, -margin);
    predictions.push({ start, margin, earliest: earliest > today ? earliest : addDays(today, 1), latest: addDays(start, margin) });
  }
  return predictions;
}

export function analyse(data, today) {
  const logs = data.logs ?? {};
  const periods = derivePeriods(logs).filter((period) => period.start <= today);
  const pregnancies = pregnancyStretches(data.pregnancies ?? [], today);
  const isPregnantOn = (date) => isDuringPregnancy(date, pregnancies);
  const cycles = classifyCycles(periods, data.cycleNotes ?? {}, pregnancies);
  const counted = cycles.filter((cycle) => cycle.kind === 'counted').slice(-CYCLES_REMEMBERED);
  const { cycleLength, variation, spread, lengths } = estimateCycleLength(counted);
  const periodLength = estimatePeriodLength(periods);
  const roundedLength = Math.round(cycleLength);

  const standardLayout = phaseLayout(roundedLength, periodLength);
  const timing = personaliseTiming(learnMoodPattern({ logs, periods, layout: standardLayout, today, timing: {}, isPregnantOn }));
  const layout = phaseLayout(roundedLength, periodLength, timing);
  const pattern = learnMoodPattern({ logs, periods, layout, today, timing, isPregnantOn });

  const lastPeriod = periods.at(-1) ?? null;
  const pregnancy = pregnancyStatus(pregnancies, periods, today);
  const tracking = lastPeriod && !pregnancy;
  const current = tracking ? currentCycle(lastPeriod, layout, variation, today) : null;
  const predictions = tracking ? predictPeriods(lastPeriod, roundedLength, spread, today) : [];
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
      variation: variation === null ? null : Math.round(variation * 10) / 10,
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
    lastLogged,
    logsAreStale,
    confidence: rateConfidence({ countedCycles: lengths.length, variation, periodsLogged: periods.length, logsAreStale }),
    warnings: collectWarnings({ cycles, counted, cycleLength, variation, current, predictions, periods }),
  };
}

function predictedDay(date, analysis) {
  const prediction = analysis.predictions.findLast((candidate) => date >= candidate.start);
  if (!prediction) return null;
  const cycleDay = daysBetween(prediction.start, date) + 1;
  const { roundedCycleLength, periodLength } = analysis.stats;
  if (cycleDay > roundedCycleLength + 10) return { cycleDay: null, phase: null };
  const layout = phaseLayout(roundedCycleLength, periodLength, analysis.timing);
  return { cycleDay, phase: phaseOnDay(cycleDay, layout), isOvulation: cycleDay === layout.ovulationDay, isPredicted: true };
}

export function describeDay(date, analysis) {
  const blank = { date, phase: null, cycleDay: null, isOvulation: false, isPredicted: false, isPregnant: false };
  if (isDuringPregnancy(date, analysis.pregnancies)) return { ...blank, isPregnant: true };
  if (!analysis.hasData) return blank;
  const { periods } = analysis;
  const period = periodContaining(date, periods);
  if (!period) return blank;
  const nextPeriod = periods[periods.indexOf(period) + 1];
  const isLoggedPeriodDay = date <= period.end;
  const isOpenCycle = !nextPeriod;
  if (isOpenCycle && analysis.pregnancy) return blank;
  if (isOpenCycle) {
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
    phase: isLoggedPeriodDay ? 'menstrual' : phaseOnDay(cycleDay, layout),
    isOvulation: cycleDay === layout.ovulationDay,
    isPredicted,
  };
}
