import { clicksAreIgnored } from '../ui/gestures.js';

const handlers = new Map();

export function registerActions(actions) {
  for (const [name, handler] of Object.entries(actions)) {
    if (handlers.has(name)) throw new Error(`Two handlers for the action "${name}"`);
    handlers.set(name, handler);
  }
}

export function handleActions() {
  document.addEventListener('click', (event) => {
    const isFromKeyboard = event.detail === 0;
    if (!isFromKeyboard && clicksAreIgnored()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const trigger = event.target.closest('[data-act]');
    if (trigger && !trigger.disabled) handlers.get(trigger.dataset.act)?.(trigger, event);
  }, true);
}
