import { addDays, daysBetween, laterOf } from './dates.js';

export const SPOTTING = 'spotting';
const PERIOD_FLOWS = ['unknown', 'light', 'medium', 'heavy'];
export const LAST_DAY = 'end';
export const FLOWS = [SPOTTING, ...PERIOD_FLOWS, LAST_DAY];

export const isPeriodFlow = (flow) => PERIOD_FLOWS.includes(flow);
export const isBleeding = (flow) => isPeriodFlow(flow) || flow === LAST_DAY;

const USUAL_PERIOD_DAYS = 5;

export const MAX_GAP_INSIDE_ONE_PERIOD = 2;
export const DAYS_A_PERIOD_CAN_COME_BACK_WITHIN = 10;

const SHORTEST_REAL_PERIOD = 3;

const continues = (period, date) =>
  daysBetween(period.end, date) <= MAX_GAP_INSIDE_ONE_PERIOD
  || daysBetween(period.start, date) < DAYS_A_PERIOD_CAN_COME_BACK_WITHIN;

export const isFalseAlarm = (period, date, flow) =>
  period.ended
  && isPeriodFlow(flow)
  && daysBetween(period.start, period.end) + 1 < SHORTEST_REAL_PERIOD
  && daysBetween(period.end, date) > 1;

const freshPeriod = (date, flow) => ({ start: date, end: date, ended: flow === LAST_DAY, loggedDays: 1 });

export function derivePeriods(logs) {
  const bleedingDates = Object.keys(logs).filter((date) => isBleeding(logs[date]?.flow)).sort();
  const periods = [];
  for (const date of bleedingDates) {
    const { flow } = logs[date];
    const current = periods.at(-1);
    if (current && continues(current, date)) {
      if (isFalseAlarm(current, date, flow)) {
        periods[periods.length - 1] = freshPeriod(date, flow);
        continue;
      }
      current.end = date;
      current.ended = flow === LAST_DAY;
      current.loggedDays += 1;
    } else {
      periods.push(freshPeriod(date, flow));
    }
  }
  return periods.map((period) => ({ ...period, length: daysBetween(period.start, period.end) + 1 }));
}

export const periodContaining = (date, periods) => periods.findLast((period) => period.start <= date) ?? null;

// A last day logged on its own means the first day was forgotten, so it is placed a usual period length earlier.
export function fillInForgottenStarts(periods) {
  return periods.map((period, index) => {
    if (!period.ended || period.loggedDays > 1) return period;
    const afterPrevious = index > 0 ? addDays(periods[index - 1].end, 1) : '';
    const start = laterOf(addDays(period.end, 1 - USUAL_PERIOD_DAYS), afterPrevious);
    return { ...period, start, length: daysBetween(start, period.end) + 1 };
  });
}
