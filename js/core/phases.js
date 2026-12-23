import { daysBetween } from './dates.js';
import { clamp } from './statistics.js';

export const PHASES = ['menstrual', 'follicular', 'ovulation', 'luteal', 'premenstrual'];
export const PREMENSTRUAL_DAYS = 6;

const SHORTEST_PERIOD = 2;
const LONGEST_PERIOD = 9;
const DAYS_BETWEEN_PERIOD_AND_OVULATION = 3;
const FEWEST_DAYS_AFTER_OVULATION = 6;
const DAYS_AFTER_OVULATION = { shortest: 10, longest: 13, base: 5.3, perCycleDay: 0.27 };

// Counts the days after ovulation day up to the last day of the cycle. Sources are in docs/science.md.
export function daysAfterOvulation(cycleLength) {
  const { shortest, longest, base, perCycleDay } = DAYS_AFTER_OVULATION;
  return clamp(Math.round(base + perCycleDay * cycleLength), shortest, longest);
}

export function phaseLayout(cycleLength, periodLength, timing = {}) {
  const length = Math.round(cycleLength);
  const periodDays = clamp(Math.round(periodLength), SHORTEST_PERIOD, LONGEST_PERIOD);
  const ovulationDay = clamp(
    length - daysAfterOvulation(length),
    periodDays + DAYS_BETWEEN_PERIOD_AND_OVULATION,
    length - FEWEST_DAYS_AFTER_OVULATION,
  );
  const premenstrualDays = Math.min(
    Math.round(timing.premenstrualDays || PREMENSTRUAL_DAYS),
    Math.max(3, length - ovulationDay - 3),
  );
  const menstrual = [1, periodDays];
  const ovulation = [Math.max(periodDays + 1, ovulationDay - 2), Math.min(ovulationDay + 1, length - premenstrualDays - 1)];
  const follicular = [periodDays + 1, ovulation[0] - 1];
  const premenstrual = [length - premenstrualDays + 1, length];
  const luteal = [ovulation[1] + 1, premenstrual[0] - 1];
  return {
    cycleLength: length,
    ovulationDay,
    phases: { menstrual, follicular, ovulation, luteal, premenstrual },
  };
}

export const phaseIsEmpty = (layout, phase) => layout.phases[phase][1] < layout.phases[phase][0];

export function phaseOnDay(cycleDay, layout) {
  if (cycleDay > layout.cycleLength) return 'premenstrual';
  const inPhase = (phase) => {
    const [first, last] = layout.phases[phase];
    return !phaseIsEmpty(layout, phase) && cycleDay >= first && cycleDay <= last;
  };
  return PHASES.find(inPhase) ?? 'follicular';
}

// What was logged wins over the average: bleeding is her period however long it lasts, and a logged last day ends it.
export function phaseOnDate(date, period, layout) {
  if (date <= period.end) return 'menstrual';
  const phase = phaseOnDay(daysBetween(period.start, date) + 1, layout);
  return phase === 'menstrual' && period.ended ? 'follicular' : phase;
}

export function nextPhaseChange(cycleDay, layout, currentPhase) {
  return PHASES
    .filter((phase) => phase !== 'menstrual' && phase !== currentPhase && !phaseIsEmpty(layout, phase))
    .map((phase) => ({ phase, startsOnDay: layout.phases[phase][0] }))
    .filter(({ startsOnDay }) => startsOnDay > cycleDay)
    .reduce((soonest, change) => (!soonest || change.startsOnDay < soonest.startsOnDay ? change : soonest), null);
}
