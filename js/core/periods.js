import { daysBetween } from './dates.js';

export const SPOTTING = 'spotting';
export const PERIOD_FLOWS = ['unknown', 'light', 'medium', 'heavy'];
export const LAST_DAY = 'end';
export const FLOWS = [SPOTTING, ...PERIOD_FLOWS, LAST_DAY];

export const isPeriodFlow = (flow) => PERIOD_FLOWS.includes(flow);
export const isBleeding = (flow) => isPeriodFlow(flow) || flow === LAST_DAY;

export const MAX_GAP_INSIDE_ONE_PERIOD = 2;
export const DAYS_A_PERIOD_CAN_COME_BACK_WITHIN = 10;

const continues = (period, date) =>
  daysBetween(period.end, date) <= MAX_GAP_INSIDE_ONE_PERIOD
  || daysBetween(period.start, date) < DAYS_A_PERIOD_CAN_COME_BACK_WITHIN;

export function derivePeriods(logs) {
  const bleedingDates = Object.keys(logs).filter((date) => isBleeding(logs[date]?.flow)).sort();
  const periods = [];
  for (const date of bleedingDates) {
    const markedAsLastDay = logs[date].flow === LAST_DAY;
    const current = periods.at(-1);
    if (current && continues(current, date)) {
      current.end = date;
      current.ended = markedAsLastDay;
      current.loggedDays += 1;
    } else {
      periods.push({ start: date, end: date, ended: markedAsLastDay, loggedDays: 1 });
    }
  }
  return periods.map((period) => ({ ...period, length: daysBetween(period.start, period.end) + 1 }));
}

export const periodContaining = (date, periods) => periods.findLast((period) => period.start <= date) ?? null;
