import { daysBetween } from '../core/dates.js';
import { DAYS_A_PERIOD_CAN_COME_BACK_WITHIN, derivePeriods, isBleeding, isPeriodFlow, MAX_GAP_INSIDE_ONE_PERIOD, periodContaining } from '../core/periods.js';
import { currentLink, HER_LOG_KEY } from '../link/receiver.js';

const HER_PERIOD_WINS_WITHIN_DAYS = 10;

let readText = null;
let readLog = null;

// Asked for every day on the calendar, so the text is only read again when it has changed.
function herLog() {
  const text = localStorage.getItem(HER_LOG_KEY);
  if (text !== readText) {
    readText = text;
    try { readLog = JSON.parse(text); } catch { readLog = null; }
  }
  return readLog;
}

const isLinked = () => Boolean(herLog());
const detailDays = () => herLog()?.details?.days ?? {};
const hasDay = (date) => Object.hasOwn(herLog()?.logs ?? {}, date) || Object.hasOwn(detailDays(), date);
const daysNewestFirst = () => [...new Set([...Object.keys(herLog()?.logs ?? {}), ...Object.keys(detailDays())])].sort().reverse();
const hasDetails = (date) => ['pain', 'limited', 'signs', 'energy', 'pill', 'helped', 'note', 'symptoms'].some((name) => name in (detailDays()[date] ?? {}));

// A day with only a note or a pill is still hers.
const emptyDay = () => ({ flow: null, moods: [], symptoms: [], cravings: [], source: 'her' });
const daysWithOnlyDetails = (hers) => Object.fromEntries(Object.keys(hers.details?.days ?? {}).map((date) => [date, emptyDay()]));

// His day can fill in or finish a period she started, as long as she hasn't marked its last day herself.
function belongsToHerPeriod(date, flow, herPeriods) {
  const period = periodContaining(date, herPeriods);
  if (!period || period.start === date) return false;
  if (date <= period.end) return isPeriodFlow(flow);
  return !period.ended && (daysBetween(period.start, date) < DAYS_A_PERIOD_CAN_COME_BACK_WITHIN || daysBetween(period.end, date) <= MAX_GAP_INSIDE_ONE_PERIOD);
}

// The same period logged twice, a few days apart, would count as two. Hers is the one that counts.
function withoutPeriodsSheLogged(logs, hers) {
  const herDates = Object.keys(hers).filter((date) => isBleeding(hers[date].flow));
  const herPeriods = derivePeriods(hers);
  const isNear = (from, to) => Math.abs(daysBetween(from, to)) <= HER_PERIOD_WINS_WITHIN_DAYS;
  const kept = {};
  for (const [date, entry] of Object.entries(logs)) {
    const startsSoonAfter = herDates.some((herDate) => herDate > date && isNear(herDate, date) && periodContaining(herDate, herPeriods).start > date);
    const givesWay = isBleeding(entry.flow) && herDates.some((herDate) => isNear(herDate, date)) && (startsSoonAfter || !belongsToHerPeriod(date, entry.flow, herPeriods));
    if (!givesWay) kept[date] = entry;
    else if (entry.moods.length || entry.symptoms.length) kept[date] = { ...entry, flow: null };
  }
  return kept;
}

const LISTS = ['moods', 'symptoms', 'cravings'];
const joined = (hers, his = []) => [...new Set([...hers, ...his])];

// Her choices stay, with what he added after them. He can log a period there only if she didn't.
const withHisAdditions = (hers, his) => ({ ...hers, flow: hers.flow ?? his?.flow ?? null, ...Object.fromEntries(LISTS.map((name) => [name, joined(hers[name], his?.[name])])) });

export function layHersOver(own, hers) {
  const his = withoutPeriodsSheLogged(own.logs, hers.logs);
  const herDays = { ...daysWithOnlyDetails(hers), ...hers.logs };
  for (const date of Object.keys(herDays)) herDays[date] = withHisAdditions(herDays[date], his[date]);
  return structuredClone({
    logs: { ...his, ...herDays },
    cycleNotes: { ...own.cycleNotes, ...hers.cycleNotes },
    bleedNotes: { ...own.bleedNotes, ...hers.bleedNotes },
    pregnancies: hers.pregnancies,
  });
}

export const herPhoneLog = {
  storageKey: HER_LOG_KEY,
  isLinked,
  hasDay,
  day: (date) => detailDays()[date] ?? herLog().logs[date],
  // Her choices in the words this app logs with, for the days he adds to.
  choicesOn: (date) => (hasDay(date) ? herLog().logs[date] ?? emptyDay() : null),
  days: daysNewestFirst,
  hasDetails,
  everythingElse: () => {
    const { details, pregnancies, cycleNotes, bleedNotes } = herLog() ?? {};
    return details ? { answers: details.answers, pregnancies, cycleNotes, bleedNotes } : null;
  },
  layOver: (own) => layHersOver(own, herLog()),
  facts: () => herLog()?.importedSettings?.herAnswers ?? null,
  latestDay: () => daysNewestFirst()[0] ?? null,
  sentAt: () => (currentLink()?.got ? herLog()?.sentAt : null) ?? null,
  // Says whether anything in it is new.
  keep: (log) => {
    const isNew = JSON.stringify({ ...log, sentAt: null }) !== JSON.stringify({ ...herLog(), sentAt: null });
    localStorage.setItem(HER_LOG_KEY, JSON.stringify(log));
    return isNew;
  },
  forget: () => localStorage.removeItem(HER_LOG_KEY),
};
