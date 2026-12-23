import { isIsoDate, daysBetween } from './dates.js';

export const PREGNANCY_OUTCOMES = ['birth', 'ended', 'private'];

const LONGEST_GAP_FROM_LAST_PERIOD_TO_PREGNANCY = 120;

export function pregnancyStretches(records, today) {
  return records
    .filter((record) => isIsoDate(record?.start))
    .map((record) => {
      const isActive = !record.end;
      const reachedUntil = isActive ? today : record.end;
      return { start: record.start, end: record.end ?? null, outcome: PREGNANCY_OUTCOMES.includes(record.outcome) ? record.outcome : null, isActive, lastDay: reachedUntil > record.start ? reachedUntil : record.start };
    })
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}

export const isDuringPregnancy = (date, stretches) =>
  stretches.some((stretch) => date >= stretch.start && date <= stretch.lastDay);

function activePregnancy(stretch, periods, today) {
  const lastPeriod = periods.findLast((period) => period.start <= stretch.start);
  const datesFromLastPeriod = lastPeriod && daysBetween(lastPeriod.start, stretch.start) <= LONGEST_GAP_FROM_LAST_PERIOD_TO_PREGNANCY;
  const sinceLastPeriod = datesFromLastPeriod ? daysBetween(lastPeriod.start, today) : null;
  return {
    isActive: true,
    start: stretch.start,
    days: daysBetween(stretch.start, today) + 1,
    lastPeriodStart: datesFromLastPeriod ? lastPeriod.start : null,
    week: datesFromLastPeriod ? Math.floor(sinceLastPeriod / 7) : null,
    extraDays: datesFromLastPeriod ? sinceLastPeriod % 7 : null,
  };
}

export function pregnancyStatus(stretches, periods, today) {
  const active = stretches.find((stretch) => stretch.isActive);
  if (active) return activePregnancy(active, periods, today);
  const latest = stretches.at(-1);
  const lastPeriod = periods.at(-1);
  if (!latest || (lastPeriod && lastPeriod.start > latest.lastDay)) return null;
  return { isActive: false, start: latest.start, end: latest.end, outcome: latest.outcome, days: daysBetween(latest.start, latest.lastDay) + 1 };
}
