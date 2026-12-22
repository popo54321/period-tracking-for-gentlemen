import { average } from './statistics.js';

const IRREGULAR_VARIATION = 6;
const STEADY_VARIATION = 2.5;
const CYCLES_FOR_HIGH_CONFIDENCE = 6;
const CYCLES_FOR_MEDIUM_CONFIDENCE = 3;
const TYPICAL_CYCLE_RANGE = [24, 38];
const DAYS_LATE_TO_WORRY = 10;
const LONGEST_NORMAL_PERIOD = 8;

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

function shortGapWarning(cycles) {
  const latest = cycles.findLast((cycle) => cycle.kind === 'tooShort');
  return latest && { kind: 'shortGap', level: 'info', from: latest.start, to: latest.end, length: latest.length, date: latest.end };
}

function irregularWarning(countedCycles, variation) {
  return countedCycles >= 3 && variation > IRREGULAR_VARIATION && { kind: 'irregular', level: 'warn', variation: Math.round(variation) };
}

function unusualLastCycleWarning(counted, variation) {
  const earlier = counted.slice(0, -1).map((cycle) => cycle.length);
  if (earlier.length < 3) return null;
  const usual = average(earlier);
  const last = counted.at(-1).length;
  const unusual = Math.abs(last - usual) >= Math.max(7, 2 * (variation ?? 0));
  return unusual && { kind: 'unusualLastCycle', level: 'info', length: last, usual: Math.round(usual) };
}

function outsideTypicalRangeWarning(countedCycles, cycleLength) {
  const [shortest, longest] = TYPICAL_CYCLE_RANGE;
  const outside = countedCycles >= 3 && (cycleLength < shortest || cycleLength > longest);
  return outside && { kind: 'outsideTypicalRange', level: 'warn', average: Math.round(cycleLength) };
}

function lateWarning(current, nextPrediction) {
  if (!current || !nextPrediction) return null;
  const late = current.daysLate > (nextPrediction.margin || 2);
  return late && { kind: 'late', level: current.daysLate > DAYS_LATE_TO_WORRY ? 'warn' : 'info', days: current.daysLate, veryLate: current.daysLate > DAYS_LATE_TO_WORRY };
}

function longPeriodWarning(periods) {
  const latest = periods.findLast((period) => period.length > LONGEST_NORMAL_PERIOD);
  return latest && { kind: 'longPeriod', level: 'warn', start: latest.start, days: latest.length };
}

export function collectWarnings({ cycles, counted, cycleLength, variation, current, predictions, periods }) {
  return [
    ...gapWarnings(cycles),
    shortGapWarning(cycles),
    irregularWarning(counted.length, variation),
    counted.length ? unusualLastCycleWarning(counted, variation) : null,
    outsideTypicalRangeWarning(counted.length, cycleLength),
    lateWarning(current, predictions[0]),
    longPeriodWarning(periods),
  ].filter(Boolean);
}

export const needsAnswer = (warning) => Boolean(warning.gapStart);
