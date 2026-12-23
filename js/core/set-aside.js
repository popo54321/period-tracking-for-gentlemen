import { daysBetween } from './dates.js';
import { SHORTEST_REAL_CYCLE } from './cycles.js';

export const BLEED_ANSWER = { period: 'period', notAPeriod: 'not' };

const DAYS_NEVER_A_PERIOD_AFTER = { birth: 35, ended: 21, private: 21 };
const DAYS_TO_ASK_AFTER = { birth: 56, ended: 35, private: 56 };
const DAYS_A_BLEED_FOLLOWS_HORMONES = 7;
const LONGEST_BLEED_BETWEEN_PERIODS = 2;
const DAYS_A_SHORT_BLEED_IS_DOUBTED_WITHIN = 21;

function afterPregnancy(bleed, pregnancies) {
  const pregnancy = pregnancies.findLast((stretch) => bleed.start > stretch.start);
  if (!pregnancy) return null;
  if (bleed.start <= pregnancy.lastDay) return { reason: 'pregnancy', asks: false };
  const outcome = pregnancy.outcome ?? 'private';
  const daysAfter = daysBetween(pregnancy.lastDay, bleed.start);
  if (daysAfter > DAYS_TO_ASK_AFTER[outcome]) return null;
  return { reason: 'afterPregnancy', asks: daysAfter > DAYS_NEVER_A_PERIOD_AFTER[outcome] };
}

function afterHormones(bleed, hormonesOffOn) {
  if (!hormonesOffOn || bleed.start < hormonesOffOn) return null;
  return daysBetween(hormonesOffOn, bleed.start) <= DAYS_A_BLEED_FOLLOWS_HORMONES ? { reason: 'afterHormones', asks: false } : null;
}

// Bleeding between periods is commoner than a cycle under 21 days. From day 15 on, it's only doubted if it's shorter than the period before,
// so someone who logs first days alone can still have short cycles.
export function isTooSoonToCount(bleed, previous) {
  if (!previous || bleed.length > LONGEST_BLEED_BETWEEN_PERIODS) return false;
  const gap = daysBetween(previous.start, bleed.start);
  return gap < SHORTEST_REAL_CYCLE || (gap < DAYS_A_SHORT_BLEED_IS_DOUBTED_WITHIN && bleed.length < previous.length);
}

export function sortBleeds(bleeds, { answers = {}, pregnancies = [], hormonesOffOn = '' }) {
  const periods = [];
  const setAside = [];
  for (const bleed of bleeds) {
    const answer = answers[bleed.start];
    const why = answer === BLEED_ANSWER.period ? null
      : afterPregnancy(bleed, pregnancies) ?? afterHormones(bleed, hormonesOffOn) ?? (isTooSoonToCount(bleed, periods.at(-1)) ? { reason: 'between', asks: true } : null);
    if (!why && answer !== BLEED_ANSWER.notAPeriod) periods.push(bleed);
    else setAside.push({ ...bleed, reason: why?.reason ?? 'between', asks: Boolean(why?.asks) && answer !== BLEED_ANSWER.notAPeriod });
  }
  return { periods, setAside };
}
