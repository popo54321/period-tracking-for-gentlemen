import { html } from '../ui/html.js';
import { hiddenEmoji } from './phase-view.js';

export const switchRow = ({ act, label, isOn, emoji = null }) =>
  html`<button class="row" type="button" data-act="${act}" role="switch" aria-checked="${isOn}">${emoji && hiddenEmoji(emoji)}<span class="lbl">${label}</span><span class="switch" aria-checked="${isOn}"></span></button>`;

export const linkRow = ({ act, label, emoji = null }) =>
  html`<button class="row" type="button" data-act="${act}">${emoji && hiddenEmoji(emoji)}<span class="lbl">${label}</span><span class="chev">›</span></button>`;

export function valueRow({ label, value, act = null, hint = null }) {
  const parts = html`<span class="lbl">${label}${hint && html`<span class="row-hint">${hint}</span>`}</span><span class="val">${value}</span>`;
  return act ? html`<button class="row" type="button" data-act="${act}">${parts}</button>` : html`<div class="row">${parts}</div>`;
}

export const settingsGroup = ({ title, rows, note = null, isFirst = false }) =>
  html`<p class="eyebrow section-title${isFirst ? ' first' : ''}">${title}</p>
    <div class="group">${rows}</div>
    ${note && html`<p class="footnote">${note}</p>`}`;
