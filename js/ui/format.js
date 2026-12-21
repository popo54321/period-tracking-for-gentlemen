import { toLocalDate } from '../core/dates.js';

const LOCALE = 'en-GB';
const formatter = (options) => {
  const format = new Intl.DateTimeFormat(LOCALE, options);
  return (isoDate) => format.format(toLocalDate(isoDate));
};

export const shortDate = formatter({ weekday: 'short', day: 'numeric', month: 'short' });
export const dayAndMonth = formatter({ day: 'numeric', month: 'short' });
export const longDate = formatter({ weekday: 'long', day: 'numeric', month: 'long' });
export const dayMonthYear = formatter({ day: 'numeric', month: 'short', year: 'numeric' });
const monthAndYearOfDate = formatter({ month: 'long', year: 'numeric' });
export const monthAndYear = (yearMonth) => monthAndYearOfDate(`${yearMonth}-01`);

export const count = (amount, noun) => `${amount} ${noun}${amount === 1 ? '' : 's'}`;

export const percent = (share) => Math.round(share * 100);

export function chancePercent(chance) {
  if (chance.percent === null) return '';
  return chance.percent === '<1' ? ' · <1%' : ` · ~${chance.percent}%`;
}

export const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);
