import { addDays, daysBetween, earlierOf, monthOf, shiftMonth } from './dates.js';
import { isTooSoonToCount } from './set-aside.js';
import { isBleeding, isFalseAlarm, LAST_DAY, MAX_GAP_INSIDE_ONE_PERIOD, DAYS_A_PERIOD_CAN_COME_BACK_WITHIN } from './periods.js';

const MONTHS_SHOWN_BEFORE_FIRST_LOG = 1;
const MONTHS_SHOWN_AHEAD = 3;

export function periodDayToday({ current, periods, stats, today }) {
  if (!current) return null;
  const latest = periods.at(-1);
  const day = daysBetween(latest.start, today) + 1;
  if (latest.ended) return today <= latest.end ? day : null;
  return day <= Math.max(stats.periodLength, latest.length) ? day : null;
}

export function isPeriodDue({ current, predictions, cyclesVary, phasesApply }, todaysFlow) {
  if (!current || isBleeding(todaysFlow) || current.mayBeMenopause) return false;
  if (cyclesVary) return current.daysLate > 0;
  if (!predictions.length) return phasesApply && current.daysLate > 0;
  return current.daysToNextPeriod <= 1;
}

export function mayHaveEnded(analysis, todaysFlow) {
  const day = periodDayToday(analysis);
  return day >= 2 && !analysis.periods.at(-1).ended && todaysFlow !== LAST_DAY;
}

export function startsNewPeriod(logs, date, flow) {
  if (!isBleeding(flow)) return false;
  for (let back = 1; back <= MAX_GAP_INSIDE_ONE_PERIOD; back++) {
    if (isBleeding(logs[addDays(date, -back)]?.flow)) return false;
  }
  return true;
}

export function flowNote(periods, date, flow, startsNew) {
  if (!isBleeding(flow)) return null;
  const recent = periods.findLast((period) => period.start < date && daysBetween(period.start, date) < DAYS_A_PERIOD_CAN_COME_BACK_WITHIN);
  if (recent && recent.end < date && isFalseAlarm(recent, date, flow)) return 'falseAlarm';
  if (recent?.ended && recent.end < date && flow !== LAST_DAY) return 'cameBack';
  if (flow === LAST_DAY) return startsNew && !recent ? 'lastDayWithoutStart' : 'lastDay';
  if (!startsNew) return null;
  if (recent && recent.end < date) return 'joined';
  const alreadyCounted = periods.some((period) => period.start === date);
  const previous = periods.findLast((period) => period.start < date);
  return !alreadyCounted && isTooSoonToCount({ start: date, length: 1 }, previous) ? 'tooSoon' : 'start';
}

export function assumedPeriodDays({ periods, stats }, logs) {
  const days = new Set();
  for (const period of periods) {
    const length = period.ended ? period.length : Math.max(stats.periodLength, period.length);
    for (let offset = 0; offset < length; offset++) {
      const date = addDays(period.start, offset);
      if (!isBleeding(logs[date]?.flow)) days.add(date);
    }
  }
  return days;
}

export function predictedPeriodDays({ predictions, stats, cyclesVary }) {
  const days = new Set();
  if (cyclesVary) return days;
  for (const prediction of predictions) {
    for (let offset = 0; offset < stats.periodLength; offset++) days.add(addDays(prediction.start, offset));
  }
  return days;
}

export function calendarRange(logs, today) {
  const firstLog = Object.keys(logs).sort()[0] ?? today;
  return {
    first: shiftMonth(monthOf(earlierOf(firstLog, today)), -MONTHS_SHOWN_BEFORE_FIRST_LOG),
    last: shiftMonth(monthOf(today), MONTHS_SHOWN_AHEAD),
  };
}
