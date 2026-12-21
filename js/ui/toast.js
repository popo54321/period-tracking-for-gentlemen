import { html } from './html.js';

const PLAIN_MS = 2500;
const UNDOABLE_MS = 4000;
let hideTimer = null;

const toastElement = () => document.getElementById('toast');

export function hideToast() {
  toastElement().classList.remove('show');
}

export function showToast(message, { undo } = {}) {
  const toast = toastElement();
  clearTimeout(hideTimer);
  toast.innerHTML = String(html`<span>${message}</span>${undo && html`<button type="button" data-toast-undo>Undo</button>`}`);
  toast.classList.toggle('noaction', !undo);
  toast.classList.toggle('above-sheet', Boolean(document.querySelector('.sheet.show')));
  toast.classList.add('show');
  if (undo) toast.querySelector('[data-toast-undo]').onclick = () => { undo(); hideToast(); };
  hideTimer = setTimeout(hideToast, undo ? UNDOABLE_MS : PLAIN_MS);
}
