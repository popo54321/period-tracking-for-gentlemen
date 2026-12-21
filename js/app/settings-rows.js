import { html } from '../ui/html.js';
import { hiddenEmoji } from './phase-view.js';

export const switchRow = ({ act, label, isOn, emoji = null }) =>
  html`<button class="row" type="button" data-act="${act}" role="switch" aria-checked="${isOn}">${emoji && hiddenEmoji(emoji)}<span class="lbl">${label}</span><span class="switch" aria-checked="${isOn}"></span></button>`;

export const linkRow = ({ act, label, emoji = null }) =>
  html`<button class="row" type="button" data-act="${act}">${emoji && hiddenEmoji(emoji)}<span class="lbl">${label}</span><span class="chev">›</span></button>`;

export const valueRow = ({ label, value }) => html`<div class="row"><span class="lbl">${label}</span><span class="val">${value}</span></div>`;

export const settingsGroup = ({ title, rows, note = null, isFirst = false }) =>
  html`<p class="eyebrow section-title${isFirst ? ' first' : ''}">${title}</p>
    <div class="group">${rows}</div>
    ${note && html`<p class="footnote">${note}</p>`}`;
