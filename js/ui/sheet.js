import { html } from './html.js';
import { words } from './words.js';
import { ICONS } from './icons.js';
import { openLayer, dismissLayer } from './layers.js';
import { afterNextPaint } from './device.js';

const CLOSE_ANIMATION_MS = 260;
const DRAG_DISTANCE_TO_CLOSE = 120;
const FLICK_SPEED_TO_CLOSE = 0.5;
let sheetsOpened = 0;

const overlays = () => document.getElementById('overlays');

function createElement(className, attributes = {}) {
  const element = document.createElement('div');
  element.className = className;
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function dragToDismiss(sheet, dismiss) {
  let startY = 0;
  let lastY = 0;
  let lastTime = 0;
  let speed = 0;
  let distance = 0;
  let dragging = false;
  const start = (event) => {
    if (event.target.closest('button')) return;
    dragging = true;
    startY = lastY = event.clientY;
    lastTime = performance.now();
    distance = 0;
    sheet.classList.add('dragging');
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const move = (event) => {
    if (!dragging) return;
    const now = performance.now();
    distance = Math.max(0, event.clientY - startY);
    speed = (event.clientY - lastY) / Math.max(1, now - lastTime);
    lastY = event.clientY;
    lastTime = now;
    sheet.style.transform = `translateY(${distance}px)`;
  };
  const end = () => {
    if (!dragging) return;
    dragging = false;
    sheet.classList.remove('dragging');
    sheet.style.transform = '';
    if (distance > DRAG_DISTANCE_TO_CLOSE || speed > FLICK_SPEED_TO_CLOSE) dismiss();
  };
  for (const zone of sheet.querySelectorAll('[data-drag]')) {
    zone.addEventListener('pointerdown', start);
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }
}

export function openSheet({ title, header, body, footer, onRender, hasUnsavedChanges, confirmDiscard, onForcedClose, onClose }) {
  const titleId = `sheet-title-${++sheetsOpened}`;
  const scrim = createElement('scrim');
  const sheet = createElement('sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId });
  sheet.innerHTML = String(html`
    <div class="grab-zone" data-drag><div class="grabber"></div></div>
    <div class="sheet-head" data-drag></div>
    <div class="sheet-body"></div>
    ${footer && html`<div class="sheet-foot"></div>`}`);
  const parts = {
    head: sheet.querySelector('.sheet-head'),
    body: sheet.querySelector('.sheet-body'),
    foot: sheet.querySelector('.sheet-foot'),
  };
  const returnFocusTo = document.activeElement;

  const layer = {
    element: sheet,
    locksScroll: true,
    mustStay: hasUnsavedChanges,
    onStayRequested: confirmDiscard,
    onForcedClose,
    close() {
      sheet.classList.add('closing');
      sheet.classList.remove('show');
      sheet.style.transform = '';
      scrim.classList.remove('show');
      setTimeout(() => { sheet.remove(); scrim.remove(); }, CLOSE_ANIMATION_MS);
      onClose?.();
      if (returnFocusTo?.focus && document.contains(returnFocusTo)) returnFocusTo.focus({ preventScroll: true });
    },
  };

  const controller = {
    element: sheet,
    render() {
      parts.head.innerHTML = String(html`${header ? header(titleId) : html`<h2 class="title2" id="${titleId}" tabindex="-1">${title}</h2>`}
        <button class="icon-btn" type="button" data-close aria-label="${words.close}">${ICONS.close}</button>`);
      parts.body.innerHTML = String(body());
      if (parts.foot) parts.foot.innerHTML = String(footer());
      onRender?.(sheet, controller);
    },
    close: () => dismissLayer(layer),
    discardAndClose: () => dismissLayer(layer, { discardChanges: true }),
  };

  overlays().append(scrim, sheet);
  controller.render();
  openLayer(layer);
  afterNextPaint(() => {
    scrim.classList.add('show');
    sheet.classList.add('show');
    sheet.querySelector(`#${titleId}`)?.focus({ preventScroll: true });
  });
  scrim.addEventListener('click', controller.close);
  sheet.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) controller.close();
  });
  dragToDismiss(sheet, controller.close);
  return controller;
}

export function openInfoSheet(title, content) {
  return openSheet({ title, body: () => html`<div class="prose">${content}</div>` });
}
