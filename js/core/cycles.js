import { daysBetween } from './dates.js';
import { median } from './statistics.js';

export const SHORTEST_REAL_CYCLE = 15;
const LONGEST_TYPICAL_CYCLE = 45;
const LONGEST_VARYING_CYCLE = 90;
const LONGEST_CYCLE_TO_AVERAGE = 90;
export const CYCLE_NOTE = { forgotToLog: 'missed', reallyThatLong: 'real' };

const LONG_ENOUGH_TO_HIDE_A_PERIOD = 40;
const MISSED_PERIOD_RANGE_IN_USUAL_CYCLES = [1.6, 3.3];
const MISSED_PERIOD_RANGE_IN_DAYS = [45, 95];
const ROOM_ABOVE_HER_USUAL_CYCLE = 10;
const GAPS_TO_KNOW_HER_USUAL_CYCLE = 3;
const SHORTEST_CYCLE_ON_ITS_OWN = 21;

const overlapsPregnancy = (cycle, pregnancies) =>
  pregnancies.some((stretch) => cycle.start <= stretch.lastDay && cycle.end > stretch.start);

function longestCycleFor(gaps) {
  const lengths = gaps.map((gap) => gap.length).filter((length) => length >= SHORTEST_REAL_CYCLE && length <= LONGEST_CYCLE_TO_AVERAGE);
  if (lengths.length < GAPS_TO_KNOW_HER_USUAL_CYCLE) return LONGEST_TYPICAL_CYCLE;
  return Math.max(LONGEST_TYPICAL_CYCLE, median(lengths) + ROOM_ABOVE_HER_USUAL_CYCLE);
}

function missedPeriodTest(typicalLengths) {
  const usual = median(typicalLengths);
  const [low, high] = typicalLengths.length >= 2
    ? MISSED_PERIOD_RANGE_IN_USUAL_CYCLES.map((factor) => factor * usual)
    : MISSED_PERIOD_RANGE_IN_DAYS;
  return (length) => length > LONG_ENOUGH_TO_HIDE_A_PERIOD && length >= low && length <= high;
}

function classify(cycle, note, looksLikeMissedPeriod, longestCycle) {
  const longEnough = cycle.length >= SHORTEST_REAL_CYCLE;
  if (note === CYCLE_NOTE.forgotToLog && cycle.length > LONG_ENOUGH_TO_HIDE_A_PERIOD) return { kind: 'missedEntry', markedForgotten: true };
  if (note === CYCLE_NOTE.reallyThatLong && longEnough) return { kind: cycle.length > LONGEST_CYCLE_TO_AVERAGE ? 'longGap' : 'counted', confirmedReal: true };
  if (!longEnough) return { kind: 'tooShort' };
  if (looksLikeMissedPeriod(cycle.length)) return { kind: 'missedEntry' };
  if (cycle.length > longestCycle) return { kind: 'longGap' };
  return { kind: 'counted' };
}

function isRestOfASplitCycle(cycle, previous) {
  if (previous?.kind !== 'tooShort' || cycle.kind !== 'counted' || cycle.length >= SHORTEST_CYCLE_ON_ITS_OWN) return false;
  const together = previous.length + cycle.length;
  return together >= SHORTEST_CYCLE_ON_ITS_OWN && together <= LONGEST_TYPICAL_CYCLE;
}

export function classifyCycles(periods, { notes = {}, pregnancies = [], cyclesVary = false } = {}) {
  const gaps = periods.slice(1).map((period, index) => {
    const start = periods[index].start;
    return { start, end: period.start, length: daysBetween(start, period.start) };
  });
  const isPregnancy = (gap) => overlapsPregnancy(gap, pregnancies);
  const ordinaryGaps = gaps.filter((gap) => !isPregnancy(gap));
  const longestCycle = cyclesVary ? LONGEST_VARYING_CYCLE : longestCycleFor(ordinaryGaps);
  const typicalLengths = ordinaryGaps
    .filter((gap) => gap.length >= SHORTEST_REAL_CYCLE && gap.length <= longestCycle)
    .map((gap) => gap.length);
  const looksLikeMissedPeriod = cyclesVary ? () => false : missedPeriodTest(typicalLengths);
  const cycles = gaps.map((gap) => ({
    ...gap,
    ...(isPregnancy(gap) ? { kind: 'pregnancy' } : classify(gap, notes[gap.start], looksLikeMissedPeriod, longestCycle)),
  }));
  return cycles.map((cycle, index) => (isRestOfASplitCycle(cycle, cycles[index - 1]) ? { ...cycle, kind: 'splitCycle' } : cycle));
}
