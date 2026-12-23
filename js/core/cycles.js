import { daysBetween } from './dates.js';
import { median } from './statistics.js';

export const SHORTEST_REAL_CYCLE = 15;
export const LONGEST_TYPICAL_CYCLE = 45;
const LONGEST_STRAY_BLEED = 2;
const DAYS_A_STRAY_BLEED_CAN_FOLLOW_WITHIN = 21;
export const CYCLE_NOTE = { forgotToLog: 'missed', reallyThatLong: 'real' };

const LONG_ENOUGH_TO_HIDE_A_PERIOD = 40;
const MISSED_PERIOD_RANGE_IN_USUAL_CYCLES = [1.6, 3.3];
const MISSED_PERIOD_RANGE_IN_DAYS = [45, 95];

const overlapsPregnancy = (cycle, pregnancies) =>
  pregnancies.some((stretch) => cycle.start < stretch.lastDay && cycle.end > stretch.start);

// A day or two of bleeding soon after a longer period is rarely the next one.
export const isStrayBleed = (bleed, previous) => Boolean(previous)
  && bleed.length <= LONGEST_STRAY_BLEED
  && previous.length > bleed.length
  && daysBetween(previous.start, bleed.start) < DAYS_A_STRAY_BLEED_CAN_FOLLOW_WITHIN;

export function splitStrayBleeds(bleeds) {
  const periods = [];
  const strayGaps = [];
  for (const bleed of bleeds) {
    const previous = periods.at(-1);
    if (isStrayBleed(bleed, previous)) strayGaps.push({ start: previous.start, end: bleed.start, length: daysBetween(previous.start, bleed.start) });
    else periods.push(bleed);
  }
  return { periods, strayGaps };
}

function missedPeriodTest(typicalLengths) {
  const usual = median(typicalLengths);
  const [low, high] = typicalLengths.length >= 2
    ? MISSED_PERIOD_RANGE_IN_USUAL_CYCLES.map((factor) => factor * usual)
    : MISSED_PERIOD_RANGE_IN_DAYS;
  return (length) => length > LONG_ENOUGH_TO_HIDE_A_PERIOD && length >= low && length <= high;
}

function classify(cycle, note, looksLikeMissedPeriod) {
  const longEnough = cycle.length >= SHORTEST_REAL_CYCLE;
  if (note === CYCLE_NOTE.forgotToLog && cycle.length > LONG_ENOUGH_TO_HIDE_A_PERIOD) return { kind: 'missedEntry', markedForgotten: true };
  if (note === CYCLE_NOTE.reallyThatLong && longEnough) return { kind: 'counted', confirmedReal: true };
  if (!longEnough) return { kind: 'tooShort' };
  if (looksLikeMissedPeriod(cycle.length)) return { kind: 'missedEntry' };
  if (cycle.length > LONGEST_TYPICAL_CYCLE) return { kind: 'longGap' };
  return { kind: 'counted' };
}

export function classifyCycles(periods, notes = {}, pregnancies = []) {
  const gaps = periods.slice(1).map((period, index) => {
    const start = periods[index].start;
    return { start, end: period.start, length: daysBetween(start, period.start) };
  });
  const isPregnancy = (gap) => overlapsPregnancy(gap, pregnancies);
  const typicalLengths = gaps
    .filter((gap) => !isPregnancy(gap) && gap.length >= SHORTEST_REAL_CYCLE && gap.length <= LONGEST_TYPICAL_CYCLE)
    .map((gap) => gap.length);
  const looksLikeMissedPeriod = missedPeriodTest(typicalLengths);
  return gaps.map((gap) => ({
    ...gap,
    ...(isPregnancy(gap) ? { kind: 'pregnancy' } : classify(gap, notes[gap.start], looksLikeMissedPeriod)),
  }));
}
