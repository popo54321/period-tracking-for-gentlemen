import { html } from './html.js';
import { words } from './words.js';

const PLAIN_MS = 2500;
const UNDOABLE_MS = 4000;
const URGENT_MS = 6000;
let hideTimer = null;
let urgentUntil = 0;

const toastElement = () => document.getElementById('toast');

export function hideToast() {
  toastElement().classList.remove('show');
}

export function showToast(message, { undo, isUrgent = false } = {}) {
  if (!isUrgent && Date.now() < urgentUntil) return;
  if (isUrgent) urgentUntil = Date.now() + URGENT_MS;
  const toast = toastElement();
  clearTimeout(hideTimer);
  toast.innerHTML = String(html`<span>${message}</span>${undo && html`<button type="button" data-toast-undo>${words.undo}</button>`}`);
  toast.classList.toggle('noaction', !undo);
  toast.classList.toggle('above-sheet', Boolean(document.querySelector('.sheet.show')));
  toast.classList.add('show');
  if (undo) toast.querySelector('[data-toast-undo]').onclick = () => { undo(); hideToast(); };
  hideTimer = setTimeout(hideToast, isUrgent ? URGENT_MS : undo ? UNDOABLE_MS : PLAIN_MS);
}
