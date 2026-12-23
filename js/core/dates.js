const MS_PER_DAY = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const twoDigits = (number) => String(number).padStart(2, '0');

export function toDayNumber(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

export function fromDayNumber(dayNumber) {
  return new Date(dayNumber * MS_PER_DAY).toISOString().slice(0, 10);
}

export const isIsoDate = (value) => typeof value === 'string' && ISO_DATE.test(value) && fromDayNumber(toDayNumber(value)) === value;

export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
}

export const addDays = (isoDate, days) => fromDayNumber(toDayNumber(isoDate) + days);

export const daysBetween = (from, to) => toDayNumber(to) - toDayNumber(from);

export const earlierOf = (a, b) => (a < b ? a : b);
export const laterOf = (a, b) => (a > b ? a : b);

export const monthOf = (isoDate) => isoDate.slice(0, 7);

export function shiftMonth(yearMonth, months) {
  const [year, month] = yearMonth.split('-').map(Number);
  const shifted = new Date(year, month - 1 + months, 1);
  return `${shifted.getFullYear()}-${twoDigits(shifted.getMonth() + 1)}`;
}

export function datesInMonth(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number);
  const count = new Date(year, month, 0).getDate();
  return Array.from({ length: count }, (_, index) => `${yearMonth}-${twoDigits(index + 1)}`);
}

export function weekdayOffsetFromMonday(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number);
  return (new Date(year, month - 1, 1).getDay() + 6) % 7;
}

export function toLocalDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}
