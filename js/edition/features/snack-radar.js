import { html } from '../../ui/html.js';
import { state } from '../../app/state.js';
import { cravingById, hiddenEmoji } from '../../app/phase-view.js';
import { copy } from '../copy.js';
import { typicalCravings } from '../content.js';

const SNACKS_SHOWN = 3;

function snacksFor(phase) {
  const learned = state.analysis.pattern.phases[phase];
  const typical = typicalCravings[phase];
  const fromHerLogs = learned.hasEnoughCravings && learned.topCravings.length > 0;
  const ids = fromHerLogs
    ? [...learned.topCravings, ...typical.cravings.filter((id) => !learned.topCravings.includes(id))].slice(0, SNACKS_SHOWN)
    : typical.cravings;
  return {
    snacks: ids.map(cravingById).filter(Boolean),
    note: fromHerLogs ? copy.snackRadar.fromHerLogs : typical.tip,
  };
}

function radar(phase) {
  const { snacks, note } = snacksFor(phase);
  return html`<p class="eyebrow">${copy.snackRadar.title}</p><div class="snacks">${snacks.map((snack) => html`<span class="snack">${hiddenEmoji(snack.emoji)}${snack.label}</span>`)}</div>
    <p class="foot mt-6">${note}</p>`;
}

export const snackRadar = {
  todayRows: (phase) => (phase ? radar(phase) : []),
  guideAfterAdvice: (phase) => html`<div class="card flat">${radar(phase)}</div>`,
};
