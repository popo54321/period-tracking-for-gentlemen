import { showToast } from '../ui/toast.js';
import { vibrate } from '../ui/device.js';
import { state, store } from './state.js';
import { render } from './shell.js';

const copyOf = (entry) => (entry ? structuredClone(entry) : null);

export function editDay(date, change, { message, vibration = 'confirm', keepScroll = false } = {}) {
  const before = copyOf(state.data.logs[date]);
  const entry = copyOf(before) ?? {};
  change(entry);
  store.writeDay(state.data, date, entry);
  vibrate(vibration);
  render({ keepScroll });
  if (message) showToast(message, { undo: () => restoreDay(date, before, keepScroll) });
}

export function restoreDay(date, entry, keepScroll = false) {
  store.writeDay(state.data, date, entry ?? {});
  render({ keepScroll });
}
