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

export function editDay(date, change, { message, vibration = 'confirm', keepScroll = false } = {}) {
  const undo = prepareUndo();
  const entry = structuredClone(state.data.logs[date] ?? {});
  change(entry);
  store.writeDay(state.data, date, entry);
  vibrate(vibration);
  render({ keepScroll });
  if (message) showToast(message, { undo });
}
