import { ignoreClicksFor } from './gestures.js';

// A double tap must not press whatever appears under the finger next.
const FALL_THROUGH_MS = 350;

const layers = [];
let background = [];

export const hasOpenLayers = () => layers.length > 0;

export function keepBehindLayers(...elements) {
  background = elements;
}

function syncWithStack() {
  for (const element of background) element.inert = layers.length > 0;
  layers.forEach((layer, index) => { layer.element.inert = index < layers.length - 1; });
  document.body.classList.toggle('locked-scroll', layers.some((layer) => layer.locksScroll));
}

export function openLayer(layer) {
  layers.push(layer);
  history.pushState({ layerDepth: layers.length }, '');
  syncWithStack();
  ignoreClicksFor(FALL_THROUGH_MS);
}

function requestDismissTop() {
  const top = layers.at(-1);
  if (!top || top.isClosing) return;
  if (top.mustStay?.()) {
    top.onStayRequested();
    return;
  }
  top.isClosing = true;
  history.back();
}

export function dismissLayer(layer, { discardChanges = false } = {}) {
  if (layer !== layers.at(-1)) return;
  if (discardChanges) layer.mustStay = null;
  requestDismissTop();
}

export function dismissAllLayers() {
  if (!layers.length) return;
  for (const layer of layers) {
    layer.onForcedClose?.();
    layer.mustStay = null;
  }
  history.go(-layers.length);
}

addEventListener('popstate', (event) => {
  const depth = event.state?.layerDepth ?? 0;
  if (depth > layers.length) {
    history.go(layers.length - depth);
    return;
  }
  while (layers.length > depth) {
    const top = layers.at(-1);
    if (top.mustStay?.()) {
      history.pushState({ layerDepth: layers.length }, '');
      top.onStayRequested();
      break;
    }
    layers.pop();
    syncWithStack();
    top.close();
    ignoreClicksFor(FALL_THROUGH_MS);
  }
});

addEventListener('keydown', (event) => {
  if (event.key === 'Escape') requestDismissTop();
});
