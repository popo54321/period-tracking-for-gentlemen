import { addDays } from '../core/dates.js';
import { LAST_DAY } from '../core/periods.js';
import { anyFeature, copy, featureParts } from './edition.js';
import { showToast } from '../ui/toast.js';
import { vibrate } from '../ui/device.js';
import { BLEED_ANSWER } from '../core/set-aside.js';
import { refresh, replaceData, state, store } from './state.js';
import { render } from './shell.js';

// Call before changing the log. The function it returns puts everything back.
export function prepareUndo() {
  const putBack = store.rememberLog();
  return () => {
    replaceData(putBack());
    render({ keepScroll: true });
  };
}

function countBleedOnAsPeriod(date) {
  refresh();
  const bleed = state.analysis.setAside.find(({ start, end }) => start <= date && date <= end);
  if (!bleed) return;
  state.data.bleedNotes[bleed.start] = BLEED_ANSWER.period;
  store.save(state.data);
}

// A day from her own phone. He can add to it, but not change what she chose.
export const isLockedDay = (date) => anyFeature('locksDay', date);

export const herChoicesOn = (date) => featureParts('herChoices', date)[0] ?? null;

const LISTS = ['moods', 'symptoms', 'cravings'];

export const shePutAPeriodOn = (date) => Boolean(herChoicesOn(date)?.flow);

// What is his alone in a day that shows both. Where she logged the period, what he had there stays stored underneath.
export function hisPartOf(date, entry) {
  const hers = herChoicesOn(date);
  if (!hers) return entry;
  return { ...entry, flow: hers.flow ? store.ownDay(date)?.flow ?? null : entry.flow ?? null, ...Object.fromEntries(LISTS.map((name) => [name, (entry[name] ?? []).filter((id) => !hers[name].includes(id))])) };
}

function writeEntry(date, entry) {
  if (isLockedDay(date)) replaceData(store.writeOwnDay(date, hisPartOf(date, entry)));
  else store.writeDay(state.data, date, entry);
}

// Moving the last day earlier would otherwise leave the old mark behind it.
// Says false when a period he logged can't count, because hers is the one that does.
export function saveDay(date, entry) {
  const later = [1, 2, 3].map((days) => addDays(date, days)).filter((day) => state.data.logs[day]?.flow === LAST_DAY && !shePutAPeriodOn(day));
  if (entry.flow === LAST_DAY) for (const day of later) writeEntry(day, { ...state.data.logs[day], flow: null });
  writeEntry(date, entry);
  if (!anyFeature('laysHersOver')) return true;
  const flow = shePutAPeriodOn(date) ? null : entry.flow;
  replaceData(store.load());
  return !flow || state.data.logs[date]?.flow === flow;
}

export function editDay(date, change, { message, vibration = 'confirm', keepScroll = false, isSurelyPeriod = false } = {}) {
  const entry = structuredClone(state.data.logs[date] ?? {});
  const isHers = isLockedDay(date);
  const flow = entry.flow ?? null;
  if (isHers) entry.source = store.ownDay(date)?.source;
  change(entry);
  if (shePutAPeriodOn(date) && (entry.flow ?? null) !== flow) {
    showToast(copy.herPhone.lockedToast);
    return;
  }
  const undo = prepareUndo();
  const counts = saveDay(date, entry);
  if (counts && isSurelyPeriod) countBleedOnAsPeriod(date);
  vibrate(vibration);
  render({ keepScroll });
  if (!counts) showToast(copy.herPhone.periodToast, { undo });
  else if (message) showToast(message, { undo });
}
