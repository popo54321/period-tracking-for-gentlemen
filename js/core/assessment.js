import { average, median, recencyWeightedStats } from './statistics.js';

const IRREGULAR_VARIATION = 6;
const ODD_CYCLE_DAYS = 7;
const STEADY_VARIATION = 2.5;
const CYCLES_FOR_HIGH_CONFIDENCE = 6;
const CYCLES_FOR_MEDIUM_CONFIDENCE = 3;
const TYPICAL_CYCLE_RANGE = [24, 38];
const DAYS_LATE_TO_WORRY = 10;
const LONGEST_NORMAL_PERIOD = 8;
const RECENT_PERIODS = 3;

export function rateConfidence({ countedCycles, variation, periodsLogged, logsAreStale = false }) {
  const roundedVariation = Math.max(1, Math.round(variation ?? 0));
  const facts = { countedCycles, variation: roundedVariation };
  if (periodsLogged === 0) return { level: 'none', reason: 'noPeriods', ...facts };
  if (logsAreStale) return { level: 'low', reason: 'stale', ...facts };
  if (countedCycles === 0) return { level: 'low', reason: 'onePeriod', ...facts };
  if (countedCycles < CYCLES_FOR_MEDIUM_CONFIDENCE) return { level: 'low', reason: 'fewCycles', ...facts };
  if ((variation ?? 0) > IRREGULAR_VARIATION) return { level: 'low', reason: 'irregular', ...facts };
  if (countedCycles >= CYCLES_FOR_HIGH_CONFIDENCE && (variation ?? 0) <= STEADY_VARIATION) return { level: 'high', reason: 'steady', ...facts };
  return { level: 'medium', reason: 'settling', ...facts };
}

function gapWarnings(cycles) {
  const unanswered = (kind) => cycles.filter((cycle) => cycle.kind === kind && !cycle.markedForgotten).reverse();
  const asWarning = (kind) => (cycle) => ({ kind, level: 'info', gapStart: cycle.start, length: cycle.length, date: cycle.start });
  return [...unanswered('missedEntry').map(asWarning('missedEntry')), ...unanswered('longGap').map(asWarning('longGap'))];
}

function shortGapWarning(cycles, strayGaps) {
  const latest = [...cycles.filter((cycle) => cycle.kind === 'tooShort'), ...strayGaps]
    .reduce((newest, gap) => (newest && newest.end > gap.end ? newest : gap), null);
  return latest && { kind: 'shortGap', level: 'info', from: latest.start, to: latest.end, length: latest.length, date: latest.end };
}

function irregularWarning(counted, variation) {
  const lengths = counted.map((cycle) => cycle.length);
  const usual = median(lengths);
  const oddOnes = lengths.filter((length) => Math.abs(length - usual) >= ODD_CYCLE_DAYS).length;
  return lengths.length >= 3 && variation > IRREGULAR_VARIATION && oddOnes >= 2 && { kind: 'irregular', level: 'warn', variation: Math.round(variation) };
}

function unusualLastCycleWarning(counted) {
  const earlier = counted.slice(0, -1).map((cycle) => cycle.length);
  if (earlier.length < 3) return null;
  const usual = average(earlier);
  const { deviation } = recencyWeightedStats(earlier, 1);
  const last = counted.at(-1).length;
  const unusual = Math.abs(last - usual) >= Math.max(ODD_CYCLE_DAYS, 2 * deviation);
  return unusual && { kind: 'unusualLastCycle', level: 'info', length: last, usual: Math.round(usual) };
}

function outsideTypicalRangeWarning(countedCycles, averageLogged) {
  const [shortest, longest] = TYPICAL_CYCLE_RANGE;
  const outside = countedCycles >= 3 && (averageLogged < shortest || averageLogged > longest);
  return outside && { kind: 'outsideTypicalRange', level: 'warn', average: Math.round(averageLogged) };
}

function lateWarning(current, nextPrediction) {
  if (!current || !nextPrediction) return null;
  const late = current.daysLate > nextPrediction.usualMargin;
  return late && { kind: 'late', level: current.daysLate > DAYS_LATE_TO_WORRY ? 'warn' : 'info', days: current.daysLate, veryLate: current.daysLate > DAYS_LATE_TO_WORRY };
}

function longPeriodWarning(periods) {
  const latest = periods.slice(-RECENT_PERIODS).findLast((period) => period.length > LONGEST_NORMAL_PERIOD);
  return latest && { kind: 'longPeriod', level: 'warn', start: latest.start, days: latest.length };
}

export function collectWarnings({ cycles, strayGaps, counted, averageLogged, variation, current, predictions, periods }) {
  return [
    ...gapWarnings(cycles),
    shortGapWarning(cycles, strayGaps),
    irregularWarning(counted, variation),
    counted.length ? unusualLastCycleWarning(counted) : null,
    outsideTypicalRangeWarning(counted.length, averageLogged),
    lateWarning(current, predictions[0]),
    longPeriodWarning(periods),
  ].filter(Boolean);
}

export const needsAnswer = (warning) => Boolean(warning.gapStart);
