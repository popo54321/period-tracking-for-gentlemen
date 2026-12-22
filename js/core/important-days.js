import { addDays, daysBetween, isIsoDate } from './dates.js';

export const KINDS = ['birthday', 'anniversary', 'other'];
export const REMINDER_DAYS_BEFORE = [42, 30, 14, 7, 3];

const sameDayInYear = (date, year) => `${year}${date.slice(4)}`;

export function cleanImportantDays(days) {
  if (!Array.isArray(days)) return [];
  return days.filter((day) => day && typeof day.id === 'string' && isIsoDate(day.date) && KINDS.includes(day.kind))
    .map((day) => ({ id: day.id, kind: day.kind, name: String(day.name ?? '').trim().slice(0, 60), date: day.date, yearly: day.yearly !== false }));
}

export function nextOccurrence(day, today) {
  if (!day.yearly) return day.date >= today ? day.date : null;
  const year = Number(today.slice(0, 4));
  const thisYear = sameDayInYear(day.date, year);
  return thisYear >= today ? thisYear : sameDayInYear(day.date, year + 1);
}

export function upcomingImportantDays(days, today, withinDays) {
  return days
    .map((day) => ({ ...day, next: nextOccurrence(day, today) }))
    .filter((day) => day.next && daysBetween(today, day.next) <= withinDays)
    .map((day) => ({ ...day, inDays: daysBetween(today, day.next) }))
    .sort((a, b) => a.inDays - b.inDays);
}

export const reminderDates = (date) => REMINDER_DAYS_BEFORE.map((before) => ({ before, date: addDays(date, -before) }));
