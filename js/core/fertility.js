import { addDays } from './dates.js';

// Wilcox 1995, chance per day of unprotected sex. He found none after ovulation; +1 allows for getting the day wrong.
const CONCEPTION_CHANCE_BY_DAY_FROM_OVULATION = new Map([
  [-5, 0.10], [-4, 0.16], [-3, 0.14], [-2, 0.27], [-1, 0.31], [0, 0.33], [1, 0.05],
]);
const OVULATION_UNCERTAINTY_DAYS = 24;
const LUTEAL_PHASE_SPREAD_DAYS = 3;
const WIDEST_SPREAD_DAYS = 8;
const EARLIEST_OVULATION_DAY = 8;
const LEVELS_BELOW_PERCENT = [[1, 'veryLow'], [3, 'low'], [7, 'medium'], [Infinity, 'high']];
const FERTILE_LEVELS = ['medium', 'high'];

export const UNKNOWN_CHANCE = { probability: null, percent: null, level: 'unknown' };

function averageOverLikelyOvulationDays(cycleDay, ovulationDay, spread) {
  let chance = 0;
  let totalWeight = 0;
  for (let offset = -OVULATION_UNCERTAINTY_DAYS; offset <= OVULATION_UNCERTAINTY_DAYS; offset++) {
    if (ovulationDay + offset < EARLIEST_OVULATION_DAY) continue;
    const weight = Math.exp(-(offset * offset) / (2 * spread * spread));
    totalWeight += weight;
    chance += weight * (CONCEPTION_CHANCE_BY_DAY_FROM_OVULATION.get(cycleDay - (ovulationDay + offset)) ?? 0);
  }
  return chance / totalWeight;
}

export function pregnancyChance(cycleDay, layout, cycleSpread) {
  const spread = Math.min(WIDEST_SPREAD_DAYS, Math.hypot(cycleSpread, LUTEAL_PHASE_SPREAD_DAYS));
  const probability = averageOverLikelyOvulationDays(cycleDay, layout.ovulationDay, spread);
  const percent = Math.round(probability * 100);
  return {
    probability,
    percent: percent < 1 ? '<1' : String(percent),
    level: LEVELS_BELOW_PERCENT.find(([below]) => percent < below)[1],
  };
}

export function fertileDays(layout, cycleSpread) {
  const days = Array.from({ length: layout.cycleLength }, (_, index) => index + 1)
    .filter((cycleDay) => FERTILE_LEVELS.includes(pregnancyChance(cycleDay, layout, cycleSpread).level));
  return days.length ? { first: days[0], last: days.at(-1) } : null;
}

export function fertileWindow({ current, predictions, layout }, today) {
  if (!current?.fertileDays || !predictions.length || current.day > layout.cycleLength) return null;
  const { first, last } = current.fertileDays;
  const windowInCycleFrom = (start) => ({ start: addDays(start, first - 1), end: addDays(start, last - 1) });
  const thisCycle = windowInCycleFrom(current.start);
  const window = thisCycle.end >= today ? thisCycle : windowInCycleFrom(predictions[0].start);
  return { ...window, isNow: window.start <= today && today <= window.end };
}
