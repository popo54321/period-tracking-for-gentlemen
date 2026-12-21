import { html } from './html.js';
import { openLayer, dismissLayer } from './layers.js';
import { afterNextPaint, vibrate } from './device.js';

const HOLD_TO_CONFIRM_MS = 2000;
const CLOSE_ANIMATION_MS = 300;
const AFTER_CLOSING_MS = 50;

function holdToConfirm(button, onComplete) {
  const fill = button.querySelector('.fill');
  let startedAt = 0;
  let frame = 0;
  const stop = () => { cancelAnimationFrame(frame); fill.style.width = '0'; };
  const step = () => {
    const progress = Math.min(1, (performance.now() - startedAt) / HOLD_TO_CONFIRM_MS);
    fill.style.width = `${progress * 100}%`;
    if (progress < 1) { frame = requestAnimationFrame(step); return; }
    vibrate('complete');
    stop();
    onComplete();
  };
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    startedAt = performance.now();
    frame = requestAnimationFrame(step);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(type, stop);
  button.addEventListener('contextmenu', (event) => event.preventDefault());
}

export function confirmAction({ title, message, confirmLabel, tone = 'danger', hold = false, alternative, onConfirm }) {
  const scrim = document.createElement('div');
  scrim.className = 'scrim dialog-scrim';
  const dialog = document.createElement('div');
  dialog.className = 'dialog';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.innerHTML = String(html`<div class="dialog-card">
    <h3 tabindex="-1">${title}</h3><p>${message}</p>
    ${alternative && html`<button type="button" class="btn-text center dialog-alternative${alternative.tone === 'danger' ? ' danger' : ''}" data-dialog-alternative>${alternative.label}</button>`}
    <button type="button" class="btn btn-${tone}${hold ? ' hold' : ''}" data-dialog-confirm>${hold && html`<span class="fill"></span>`}<span>${confirmLabel}</span></button>
    <button type="button" class="btn btn-secondary" data-dialog-cancel>Cancel</button></div>`);

  const layer = {
    element: dialog,
    close() {
      dialog.classList.remove('show');
      scrim.classList.remove('show');
      setTimeout(() => { dialog.remove(); scrim.remove(); }, CLOSE_ANIMATION_MS);
    },
  };
  const close = () => dismissLayer(layer);
  const closeThen = (action) => () => { close(); setTimeout(action, AFTER_CLOSING_MS); };

  document.getElementById('overlays').append(scrim, dialog);
  openLayer(layer);
  afterNextPaint(() => {
    scrim.classList.add('show');
    dialog.classList.add('show');
    dialog.querySelector('h3').focus();
  });
  scrim.onclick = close;
  dialog.querySelector('[data-dialog-cancel]').onclick = close;
  const confirmButton = dialog.querySelector('[data-dialog-confirm]');
  if (hold) holdToConfirm(confirmButton, closeThen(onConfirm));
  else confirmButton.onclick = closeThen(onConfirm);
  if (alternative) dialog.querySelector('[data-dialog-alternative]').onclick = closeThen(alternative.onSelect);
}
