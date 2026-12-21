import { html } from '../ui/html.js';
import { ICONS } from '../ui/icons.js';
import { isInstalledApp } from '../ui/device.js';
import { openInfoSheet } from '../ui/sheet.js';
import { copy } from './edition.js';
import { state } from './state.js';
import { remember, recall } from './device-memory.js';
import { render } from './shell.js';

const TIMES_TO_SHOW = 3;

export function installHint() {
  const timesShown = Number(recall('hintCount') ?? 0);
  if (isInstalledApp() || timesShown >= TIMES_TO_SHOW || state.view.installHint === 'dismissed') return '';
  if (state.view.installHint !== 'shown') {
    state.view.installHint = 'shown';
    remember('hintCount', timesShown + 1);
  }
  return html`<div class="card install-hint"><span class="emoji" aria-hidden="true">📲</span><span class="txt">${copy.install.hint}</span>
    <button class="btn-text" type="button" data-act="show-install-steps">${copy.install.how}</button>
    <button class="icon-btn" type="button" data-act="dismiss-install-hint" aria-label="${copy.install.dismiss}">${ICONS.close}</button></div>`;
}

export const installActions = {
  'show-install-steps': () => openInfoSheet(copy.install.title, copy.install.steps),
  'dismiss-install-hint': () => {
    state.view.installHint = 'dismissed';
    remember('hintCount', TIMES_TO_SHOW);
    render({ keepScroll: true });
  },
};
