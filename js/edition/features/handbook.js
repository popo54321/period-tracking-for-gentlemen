import { html } from '../../ui/html.js';
import { openInfoSheet } from '../../ui/sheet.js';
import { linkRow } from '../../app/settings-rows.js';
import { copy } from '../copy.js';
import { dateIdeas, handbook } from '../content.js';

const paragraph = (part) => (Array.isArray(part) ? html`<ul>${part.map((item) => html`<li>${item}</li>`)}</ul>` : html`<p>${part}</p>`);

const dateIdeasCard = (phase) => html`<div class="card playbook flat"><p class="eyebrow">${copy.handbook.dateIdeas}</p><ul>${dateIdeas[phase].map((idea) => html`<li>${idea}</li>`)}</ul></div>`;

const handbookList = () => html`<p class="eyebrow section-title">${copy.handbook.title}</p>
  <div class="group">${handbook.map((page) => linkRow({ act: 'open-handbook', emoji: page.emoji, label: page.title, value: page.id }))}</div>`;

export const handbookPages = {
  guideAfterAdvice: dateIdeasCard,
  guideEnd: handbookList,
  actions: {
    'open-handbook': ({ dataset: { value } }) => {
      const chosen = handbook.find((page) => page.id === value);
      if (chosen) openInfoSheet(chosen.title, html`${chosen.body.map(paragraph)}`);
    },
  },
};
