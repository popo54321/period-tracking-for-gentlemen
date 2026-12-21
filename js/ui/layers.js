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
}

function requestDismissTop() {
  const top = layers.at(-1);
  if (!top) return;
  if (top.mustStay?.()) top.onStayRequested();
  else history.back();
}

export function dismissLayer(layer, { discardChanges = false } = {}) {
  if (layer !== layers.at(-1)) return;
  if (discardChanges) layer.mustStay = null;
  requestDismissTop();
}

export function dismissAllLayers() {
  if (!layers.length) return;
  for (const layer of layers) layer.mustStay = null;
  history.go(-layers.length);
}

addEventListener('popstate', (event) => {
  const depth = event.state?.layerDepth ?? 0;
  while (layers.length > depth) {
    const top = layers.at(-1);
    if (top.mustStay?.()) {
      history.pushState({ layerDepth: layers.length }, '');
      top.onStayRequested();
      break;
    }
    layers.pop();
    top.close();
  }
  syncWithStack();
});

addEventListener('keydown', (event) => {
  if (event.key === 'Escape') requestDismissTop();
});
