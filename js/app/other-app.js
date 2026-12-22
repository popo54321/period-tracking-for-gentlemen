import { hasOpenLayers } from '../ui/layers.js';
import { state, store, replaceData } from './state.js';
import { render } from './shell.js';

const AFTER_LAYERS_CLOSE_MS = 350;

function catchUp() {
  if (document.hidden || hasOpenLayers() || !store.hasNews()) return;
  replaceData(store.load());
  if (!state.view.covered) render({ keepScroll: true });
}

export function followTheOtherApp() {
  addEventListener('storage', catchUp);
  addEventListener('pageshow', catchUp);
  addEventListener('popstate', () => setTimeout(catchUp, AFTER_LAYERS_CLOSE_MS));
  document.addEventListener('visibilitychange', catchUp);
}
