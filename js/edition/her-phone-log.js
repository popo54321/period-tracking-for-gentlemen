import { currentLink, HER_LOG_KEY } from '../link/receiver.js';
import { deviceStorage } from '../ui/android.js';

let readText = null;
let readLog = null;

// Asked for every day on the calendar, so the text is only read again when it has changed.
function herLog() {
  const text = deviceStorage().getItem(HER_LOG_KEY);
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

const LISTS = ['moods', 'symptoms', 'cravings'];
const joined = (hers, his = []) => [...new Set([...hers, ...his])];

// Her choices stay, with what he added after them. He can log a period there only if she didn't.
const withHisAdditions = (hers, his) => ({ ...hers, flow: hers.flow ?? his?.flow ?? null, ...Object.fromEntries(LISTS.map((name) => [name, joined(hers[name], his?.[name])])) });

// Nothing he logged on a day she didn't log is ever left out.
export function layHersOver(own, hers) {
  const herDays = { ...daysWithOnlyDetails(hers), ...hers.logs };
  for (const date of Object.keys(herDays)) herDays[date] = withHisAdditions(herDays[date], own.logs[date]);
  return structuredClone({
    logs: { ...own.logs, ...herDays },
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
    deviceStorage().setItem(HER_LOG_KEY, JSON.stringify(log));
    return isNew;
  },
  forget: () => deviceStorage().removeItem(HER_LOG_KEY),
};
