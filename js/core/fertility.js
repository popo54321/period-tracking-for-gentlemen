import { addDays } from './dates.js';
import { clamp } from './statistics.js';
import { OVULATION_DAYS_BEFORE_PERIOD } from './phases.js';

const CONCEPTION_CHANCE_BY_DAY_FROM_OVULATION = new Map([
  [-5, 0.10], [-4, 0.16], [-3, 0.14], [-2, 0.27], [-1, 0.31], [0, 0.33], [1, 0.05],
]);
const OVULATION_UNCERTAINTY_DAYS = 12;
const HEAVY_PERIOD_DAYS = 3;
const LEVELS = [[0.02, 'veryLow'], [0.08, 'low'], [0.18, 'medium'], [Infinity, 'high']];

export const UNKNOWN_CHANCE = { probability: null, percent: null, level: 'unknown' };

function averageOverLikelyOvulationDays(cycleDay, ovulationDay, spread) {
  let chance = 0;
  let totalWeight = 0;
  for (let offset = -OVULATION_UNCERTAINTY_DAYS; offset <= OVULATION_UNCERTAINTY_DAYS; offset++) {
    const weight = Math.exp(-(offset * offset) / (2 * spread * spread));
    totalWeight += weight;
    chance += weight * (CONCEPTION_CHANCE_BY_DAY_FROM_OVULATION.get(cycleDay - (ovulationDay + offset)) ?? 0);
  }
  return chance / totalWeight;
}

export function pregnancyChance(cycleDay, layout, cycleVariation) {
  const spread = clamp((cycleVariation ?? 3) * 0.8 + 1, 1.5, 5);
  const averaged = averageOverLikelyOvulationDays(cycleDay, layout.ovulationDay, spread);
  const probability = cycleDay <= HEAVY_PERIOD_DAYS ? Math.min(averaged, 0.01) : averaged;
  const percent = Math.round(probability * 100);
  return {
    probability,
    percent: percent < 1 ? '<1' : String(percent),
    level: LEVELS.find(([below]) => probability < below)[1],
  };
}

export function fertileWindow({ current, predictions, layout, timing }, today) {
  if (!current || !predictions.length) return null;
  const windowAround = (ovulation) => ({ start: addDays(ovulation, -5), end: addDays(ovulation, 1) });
  const ovulationThisCycle = addDays(current.start, layout.ovulationDay - 1);
  const stillAhead = addDays(ovulationThisCycle, 1) >= today && !current.daysLate;
  const periodAfterNextCycle = predictions[1] ?? predictions[0];
  const window = stillAhead
    ? windowAround(ovulationThisCycle)
    : windowAround(addDays(periodAfterNextCycle.start, -(timing.ovulationDaysBeforePeriod || OVULATION_DAYS_BEFORE_PERIOD)));
  return { ...window, isNow: window.start <= today && today <= window.end };
}
