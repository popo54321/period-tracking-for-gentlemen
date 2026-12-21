import { clamp } from './statistics.js';

export const PHASES = ['menstrual', 'follicular', 'ovulation', 'luteal', 'premenstrual'];
export const OVULATION_DAYS_BEFORE_PERIOD = 14;
export const PREMENSTRUAL_DAYS = 6;

const SHORTEST_PERIOD = 2;
const LONGEST_PERIOD = 9;
const DAYS_BETWEEN_PERIOD_AND_OVULATION = 3;
const DAYS_AFTER_OVULATION = 6;

export function phaseLayout(cycleLength, periodLength, timing = {}) {
  const length = Math.round(cycleLength);
  const periodDays = clamp(Math.round(periodLength), SHORTEST_PERIOD, LONGEST_PERIOD);
  const ovulationDay = clamp(
    length - Math.round(timing.ovulationDaysBeforePeriod || OVULATION_DAYS_BEFORE_PERIOD),
    periodDays + DAYS_BETWEEN_PERIOD_AND_OVULATION,
    length - DAYS_AFTER_OVULATION,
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
    fertileDays: [Math.max(1, ovulationDay - 5), ovulationDay + 1],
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

export function nextPhaseChange(cycleDay, layout) {
  return PHASES
    .filter((phase) => phase !== 'menstrual' && !phaseIsEmpty(layout, phase))
    .map((phase) => ({ phase, startsOnDay: layout.phases[phase][0] }))
    .filter(({ startsOnDay }) => startsOnDay > cycleDay)
    .reduce((soonest, change) => (!soonest || change.startsOnDay < soonest.startsOnDay ? change : soonest), null);
}
