import { addDays, daysBetween, isIsoDate } from './dates.js';

export const KINDS = ['birthday', 'anniversary', 'other'];
export const OWN_KIND = 'other';
export const DEFAULT_EMOJI = '⭐';
const REMINDER_DAYS_BEFORE = [42, 30, 14, 7, 3];

const LEAP_DAY = '-02-29';

function sameDayInYear(date, year) {
  const day = `${year}${date.slice(4)}`;
  return date.endsWith(LEAP_DAY) && !isIsoDate(day) ? `${year}-02-28` : day;
}

const IS_EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3/u;
const LONGEST_EMOJI = 30;

// One emoji can be several characters, such as a family or a flag, so split by what is seen as one.
const seenAsOne = (text) => (Intl.Segmenter ? [...new Intl.Segmenter().segment(text)].map(({ segment }) => segment) : Array.from(text));

// The last emoji in what was typed, or null when there is none.
export function lastEmojiIn(text) {
  if (typeof text !== 'string') return null;
  return seenAsOne(text).filter((part) => IS_EMOJI.test(part) && part.length <= LONGEST_EMOJI).at(-1) ?? null;
}

export function cleanImportantDays(days) {
  if (!Array.isArray(days)) return [];
  return days.filter((day) => day && typeof day.id === 'string' && isIsoDate(day.date) && KINDS.includes(day.kind))
    .map((day) => ({ id: day.id, kind: day.kind, name: (typeof day.name === 'string' ? day.name : '').trim().slice(0, 60), date: day.date, yearly: day.yearly !== false, ...(day.kind === OWN_KIND ? { emoji: lastEmojiIn(day.emoji) ?? DEFAULT_EMOJI } : {}) }));
}

export function nextOccurrence(day, today) {
  if (day.date >= today) return day.date;
  if (!day.yearly) return null;
  const year = Number(today.slice(0, 4));
  const thisYear = sameDayInYear(day.date, year);
  return thisYear >= today ? thisYear : sameDayInYear(day.date, year + 1);
}

export const importantDaysOn = (days, date) => days.filter((day) => day.date === date
  || (day.yearly && date > day.date && date === sameDayInYear(day.date, Number(date.slice(0, 4)))));

export function upcomingImportantDays(days, today, withinDays) {
  return days
    .map((day) => ({ ...day, next: nextOccurrence(day, today) }))
    .filter((day) => day.next && daysBetween(today, day.next) <= withinDays)
    .map((day) => ({ ...day, inDays: daysBetween(today, day.next) }))
    .sort((a, b) => a.inDays - b.inDays);
}

export const reminderDates = (date) => REMINDER_DAYS_BEFORE.map((before) => ({ before, date: addDays(date, -before) }));
