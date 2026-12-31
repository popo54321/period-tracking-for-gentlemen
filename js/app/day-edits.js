import { addDays } from '../core/dates.js';
import { LAST_DAY } from '../core/periods.js';
import { anyFeature, copy } from './edition.js';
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

// A day from her own phone. Nothing here can change it.
export const isLockedDay = (date) => anyFeature('locksDay', date);

// Moving the last day earlier would otherwise leave the old mark behind it.
export function saveDay(date, entry) {
  const later = [1, 2, 3].map((days) => addDays(date, days)).filter((day) => state.data.logs[day]?.flow === LAST_DAY && !isLockedDay(day));
  if (entry.flow === LAST_DAY) for (const day of later) store.writeDay(state.data, day, { ...state.data.logs[day], flow: null });
  store.writeDay(state.data, date, entry);
}

export function editDay(date, change, { message, vibration = 'confirm', keepScroll = false, isSurelyPeriod = false } = {}) {
  if (isLockedDay(date)) {
    showToast(copy.herPhone.lockedToast);
    return;
  }
  const undo = prepareUndo();
  const entry = structuredClone(state.data.logs[date] ?? {});
  change(entry);
  saveDay(date, entry);
  if (isSurelyPeriod) countBleedOnAsPeriod(date);
  vibrate(vibration);
  render({ keepScroll });
  if (message) showToast(message, { undo });
}
