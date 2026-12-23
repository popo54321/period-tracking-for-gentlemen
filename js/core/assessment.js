import { daysBetween } from './dates.js';
import { average } from './statistics.js';

const CYCLES_TO_CALL_IRREGULAR = 4;
const BIG_JUMP = 7;
const CYCLES_FOR_HIGH_CONFIDENCE = 6;
const CYCLES_FOR_MEDIUM_CONFIDENCE = 3;
const WIDEST_FOR_HIGH_CONFIDENCE = 3;
const WIDEST_FOR_MEDIUM_CONFIDENCE = 5;
const TYPICAL_CYCLE_RANGE = [21, 35];
const DAYS_PAST_RANGE_TO_WORRY = 7;
const LONGEST_NORMAL_PERIOD = 7;
const PERIODS_CHECKED_FOR_LENGTH = 3;
const DAYS_CHECKED_FOR_LENGTH = 183;
const GAPS_CHECKED = 6;
const UNANSWERED_GAPS_TO_MENTION = 2;
const DAYS_TO_ASK_ABOUT_A_BLEED = 60;

function jumpsBetweenNeighbours(cycles) {
  return cycles.flatMap((cycle, index) => {
    const previous = cycles[index - 1];
    return previous?.end === cycle.start ? [{ index, size: Math.abs(cycle.length - previous.length) }] : [];
  });
}

// One odd cycle makes two jumps side by side, so the big jumps have to be further apart than that.
export function isIrregular(counted) {
  if (counted.length < CYCLES_TO_CALL_IRREGULAR) return false;
  const jumps = jumpsBetweenNeighbours(counted);
  if (!jumps.length || average(jumps.map((jump) => jump.size)) < BIG_JUMP) return false;
  const big = jumps.filter((jump) => jump.size >= BIG_JUMP);
  return big.at(-1).index - big[0].index >= 2;
}

export function rateConfidence({ lengths, range, periodsLogged, isLate, isSettling, cyclesVary }) {
  const countedCycles = lengths.length;
  const facts = { countedCycles, shortest: countedCycles ? Math.min(...lengths) : null, longest: countedCycles ? Math.max(...lengths) : null };
  const halfWidth = (range.longest - range.shortest) / 2;
  if (periodsLogged === 0) return { level: 'none', reason: 'noPeriods', ...facts };
  if (isSettling) return { level: 'low', reason: 'freshStart', ...facts };
  if (countedCycles === 0) return { level: 'low', reason: 'onePeriod', ...facts };
  if (isLate) return { level: 'low', reason: 'late', ...facts };
  if (countedCycles < CYCLES_FOR_MEDIUM_CONFIDENCE) return { level: 'low', reason: 'fewCycles', ...facts };
  if (cyclesVary || halfWidth > WIDEST_FOR_MEDIUM_CONFIDENCE) return { level: 'low', reason: 'irregular', ...facts };
  if (countedCycles >= CYCLES_FOR_HIGH_CONFIDENCE && halfWidth <= WIDEST_FOR_HIGH_CONFIDENCE) return { level: 'high', reason: 'steady', ...facts };
  return { level: 'medium', reason: 'settling', ...facts };
}

const isUnanswered = (cycle) => ['missedEntry', 'longGap'].includes(cycle.kind) && !cycle.markedForgotten && !cycle.confirmedReal;

function gapWarnings(cycles) {
  const unanswered = (kind) => cycles.filter((cycle) => cycle.kind === kind && isUnanswered(cycle)).reverse();
  const asWarning = (kind) => (cycle) => ({ kind, level: 'info', gapStart: cycle.start, length: cycle.length, date: cycle.start });
  return [...unanswered('missedEntry').map(asWarning('missedEntry')), ...unanswered('longGap').map(asWarning('longGap'))];
}

function manyGapsWarning(cycles) {
  return cycles.slice(-GAPS_CHECKED).filter(isUnanswered).length >= UNANSWERED_GAPS_TO_MENTION && { kind: 'manyLongGaps', level: 'warn' };
}

function shortGapWarning(cycles, today) {
  const latest = cycles.findLast((cycle) => cycle.kind === 'tooShort');
  return latest && daysBetween(latest.end, today) <= DAYS_TO_ASK_ABOUT_A_BLEED
    && { kind: 'shortGap', level: 'info', from: latest.start, to: latest.end, length: latest.length, date: latest.end };
}

const spanOf = (counted) => ({
  cycles: counted.length,
  shortest: Math.min(...counted.map((cycle) => cycle.length)),
  longest: Math.max(...counted.map((cycle) => cycle.length)),
});

function unusualLastCycleWarning(counted) {
  const earlier = counted.slice(0, -1).map((cycle) => cycle.length);
  if (earlier.length < 3) return null;
  const usual = average(earlier);
  const last = counted.at(-1).length;
  return Math.abs(last - usual) >= BIG_JUMP && { kind: 'unusualLastCycle', level: 'info', length: last, usual: Math.round(usual) };
}

function outsideTypicalRangeWarning(counted, saysCyclesVary) {
  if (counted.length < 3) return null;
  const [shortest, longest] = TYPICAL_CYCLE_RANGE;
  const usual = Math.round(average(counted.map((cycle) => cycle.length)));
  return (usual < shortest || usual > longest) && { kind: 'outsideTypicalRange', level: saysCyclesVary ? 'info' : 'warn', average: usual };
}

function lateWarning(current) {
  if (!current?.daysLate) return null;
  const veryLate = current.daysPastRange > DAYS_PAST_RANGE_TO_WORRY;
  return { kind: 'late', level: veryLate ? 'warn' : 'info', days: current.daysLate, veryLate };
}

export const isLongPeriod = (period) => period.length > LONGEST_NORMAL_PERIOD;

function longPeriodWarning(periods, today) {
  const recent = periods.slice(-PERIODS_CHECKED_FOR_LENGTH).filter((period) => daysBetween(period.start, today) <= DAYS_CHECKED_FOR_LENGTH);
  const long = recent.filter(isLongPeriod);
  return long.length > 0 && { kind: 'longPeriod', level: long.length > 1 ? 'warn' : 'info', start: long.at(-1).start, days: long.at(-1).length };
}

const mostSeriousFirst = (a, b) => Number(b.level === 'warn') - Number(a.level === 'warn');

export function collectWarnings({ cycles, counted, current, periods, today, phasesApply = true, saysCyclesVary = false, isSettling = false, logsShowIrregular = false }) {
  const expectsRegularCycles = phasesApply && !saysCyclesVary && !isSettling;
  return [
    ...(phasesApply ? gapWarnings(cycles) : []),
    phasesApply && shortGapWarning(cycles, today),
    expectsRegularCycles && manyGapsWarning(cycles),
    expectsRegularCycles && logsShowIrregular && { kind: 'irregular', level: 'warn', ...spanOf(counted) },
    expectsRegularCycles && !logsShowIrregular && counted.length ? unusualLastCycleWarning(counted) : null,
    phasesApply && !isSettling && outsideTypicalRangeWarning(counted, saysCyclesVary),
    lateWarning(current),
    longPeriodWarning(periods, today),
  ].filter(Boolean).sort(mostSeriousFirst);
}

export const needsAnswer = (warning) => Boolean(warning.gapStart);
