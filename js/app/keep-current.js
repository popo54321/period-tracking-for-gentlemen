import { hasOpenLayers } from '../ui/layers.js';
import { replaceData, store } from './state.js';
import { render, showsAnEarlierDay } from './shell.js';
import { applyTheme } from './theme.js';
import { edition } from './edition.js';
import { lookAtSharedLog, onSharedLogNews } from './android.js';

const AFTER_LAYERS_CLOSE_MS = 350;
const DAY_CHECK_MS = 60_000;

export function catchUp() {
  if (document.hidden || hasOpenLayers()) return;
  const hasNews = store.hasNews();
  if (!hasNews && !showsAnEarlierDay()) return;
  if (hasNews) {
    replaceData(store.load());
    applyTheme();
  }
  render({ keepScroll: true });
}

// The day can change, and My Cycle or a second window can write, while this one is open or asleep.
export function keepCurrent() {
  addEventListener('storage', catchUp);
  addEventListener('pageshow', catchUp);
  addEventListener('popstate', () => setTimeout(catchUp, AFTER_LAYERS_CLOSE_MS));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) lookAtSharedLog(edition);
    catchUp();
  });
  onSharedLogNews(edition, catchUp);
  setInterval(catchUp, DAY_CHECK_MS);
}
