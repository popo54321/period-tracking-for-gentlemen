import { daysBetween } from '../core/dates.js';
import { isBleeding } from '../core/periods.js';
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
const hasDay = (date) => Boolean(herLog()?.logs && Object.hasOwn(herLog().logs, date));

// The same period logged twice, a few days apart, would count as two. Hers is the one that counts.
function withoutPeriodsSheLogged(logs, hers) {
  const herDates = Object.keys(hers).filter((date) => isBleeding(hers[date].flow));
  const kept = {};
  for (const [date, entry] of Object.entries(logs)) {
    const givesWay = isBleeding(entry.flow) && herDates.some((herDate) => Math.abs(daysBetween(herDate, date)) <= HER_PERIOD_WINS_WITHIN_DAYS);
    if (!givesWay) kept[date] = entry;
    else if (entry.moods.length || entry.symptoms.length) kept[date] = { ...entry, flow: null };
  }
  return kept;
}

export function layHersOver(own, hers) {
  return structuredClone({
    logs: { ...withoutPeriodsSheLogged(own.logs, hers.logs), ...hers.logs },
    cycleNotes: { ...own.cycleNotes, ...hers.cycleNotes },
    bleedNotes: { ...own.bleedNotes, ...hers.bleedNotes },
    pregnancies: hers.pregnancies,
  });
}

export const herPhoneLog = {
  storageKey: HER_LOG_KEY,
  isLinked,
  hasDay,
  day: (date) => herLog().logs[date],
  layOver: (own) => layHersOver(own, herLog()),
  facts: () => herLog()?.importedSettings?.herAnswers ?? null,
  latestDay: () => Object.keys(herLog()?.logs ?? {}).sort().at(-1) ?? null,
  sentAt: () => (currentLink()?.got ? herLog()?.sentAt : null) ?? null,
  keep: (log) => localStorage.setItem(HER_LOG_KEY, JSON.stringify(log)),
  forget: () => localStorage.removeItem(HER_LOG_KEY),
};
