import { addDays } from '../core/dates.js';
import { LAST_DAY } from '../core/periods.js';
import { showToast } from '../ui/toast.js';
import { vibrate } from '../ui/device.js';
import { replaceData, state, store } from './state.js';
import { render } from './shell.js';

// Call before changing the log. The function it returns puts everything back.
export function prepareUndo() {
  const putBack = store.rememberLog();
  return () => {
    replaceData(putBack());
    render({ keepScroll: true });
  };
}

// Moving the last day earlier would otherwise leave the old mark behind it.
export function saveDay(date, entry) {
  const later = [1, 2, 3].map((days) => addDays(date, days)).filter((day) => state.data.logs[day]?.flow === LAST_DAY);
  if (entry.flow === LAST_DAY) for (const day of later) store.writeDay(state.data, day, { ...state.data.logs[day], flow: null });
  store.writeDay(state.data, date, entry);
}

export function editDay(date, change, { message, vibration = 'confirm', keepScroll = false } = {}) {
  const undo = prepareUndo();
  const entry = structuredClone(state.data.logs[date] ?? {});
  change(entry);
  saveDay(date, entry);
  vibrate(vibration);
  render({ keepScroll });
  if (message) showToast(message, { undo });
}
