import { addDays, earlierOf, laterOf } from './dates.js';
import { daysAfterOvulation } from './phases.js';

// Where the numbers come from is in docs/science.md.
const CONCEPTION_CHANCE_BY_DAY_FROM_OVULATION = new Map([
  [-5, 0.10], [-4, 0.16], [-3, 0.14], [-2, 0.27], [-1, 0.31], [0, 0.33], [1, 0.01],
]);
const FERTILE_DAYS_BEFORE_OVULATION = 5;
const FERTILE_DAYS_AFTER_OVULATION = 1;
const HIDDEN_OVULATION_SHIFT = 2.5;
const LARGEST_OVULATION_SPREAD = 8;
const LATE_OVULATION_IS_COMMONER_BY = 1.3;
const EARLIEST_OVULATION_SHIFT = -20;
const LATEST_OVULATION_SHIFT = 30;
const EIGHTY_PERCENT = 1.28;
const HEAVY_PERIOD_DAYS = 3;
const SHORT_CYCLE = 25;
const MOST_ON_HEAVY_DAYS = { shortCycle: 0.03, otherCycle: 0.01 };
const LEVELS = [[0.02, 'veryLow'], [0.05, 'low'], [0.07, 'medium'], [Infinity, 'high']];
const SMALLEST_CHANCE_SHOWN = 0.02;

export const UNKNOWN_CHANCE = { probability: null, percent: null, level: 'unknown' };


function ovulationSpread(cycleSpread) {
  const early = Math.min(LARGEST_OVULATION_SPREAD, Math.hypot(HIDDEN_OVULATION_SHIFT, cycleSpread));
  return { early, late: early * LATE_OVULATION_IS_COMMONER_BY };
}

function averageOverLikelyOvulationDays(cycleDay, ovulationDay, { early, late }) {
  let chance = 0;
  let totalWeight = 0;
  for (let shift = EARLIEST_OVULATION_SHIFT; shift <= LATEST_OVULATION_SHIFT; shift++) {
    const spread = shift < 0 ? early : late;
    const weight = Math.exp(-(shift * shift) / (2 * spread * spread));
    totalWeight += weight;
    chance += weight * (CONCEPTION_CHANCE_BY_DAY_FROM_OVULATION.get(cycleDay - (ovulationDay + shift)) ?? 0);
  }
  return chance / totalWeight;
}

export function pregnancyChance(cycleDay, layout, cycleSpread) {
  const averaged = averageOverLikelyOvulationDays(cycleDay, layout.ovulationDay, ovulationSpread(cycleSpread));
  const mostNow = layout.cycleLength < SHORT_CYCLE ? MOST_ON_HEAVY_DAYS.shortCycle : MOST_ON_HEAVY_DAYS.otherCycle;
  const probability = cycleDay <= HEAVY_PERIOD_DAYS ? Math.min(averaged, mostNow) : averaged;
  return {
    probability,
    percent: probability < SMALLEST_CHANCE_SHOWN ? '<2' : String(Math.round(probability * 100)),
    level: LEVELS.find(([below]) => probability < below)[1],
  };
}

function windowAround(ovulation, { early, late }, cycle) {
  const start = addDays(ovulation, -FERTILE_DAYS_BEFORE_OVULATION - Math.round(EIGHTY_PERCENT * early));
  const end = addDays(ovulation, FERTILE_DAYS_AFTER_OVULATION + Math.round(EIGHTY_PERCENT * late));
  return { start: laterOf(start, cycle.firstDay), end: earlierOf(end, cycle.lastDay) };
}

export function fertileWindow({ current, predictions, layout, spread }, today) {
  if (!current || !predictions.length || current.pregnancyChance.level === 'unknown') return null;
  const likely = ovulationSpread(spread);
  const next = predictions[0].start;
  const thisCycle = windowAround(addDays(current.start, layout.ovulationDay - 1), likely, { firstDay: current.start, lastDay: addDays(next, -1) });
  if (today <= thisCycle.end) return { ...thisCycle, isNow: today >= thisCycle.start };
  const following = predictions[1];
  if (!following) return null;
  const nextSpread = { early: Math.hypot(likely.early, spread), late: Math.hypot(likely.late, spread) };
  const nextOvulation = addDays(following.start, -daysAfterOvulation(layout.cycleLength) - 1);
  return { ...windowAround(nextOvulation, nextSpread, { firstDay: next, lastDay: addDays(following.start, -1) }), isNow: false };
}
