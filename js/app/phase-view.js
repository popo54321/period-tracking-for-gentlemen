import { html } from '../ui/html.js';
import { content, edition } from './edition.js';
import { state } from './state.js';

export const phaseName = (phase) => content.phases[phase].name;
export const phaseEmoji = (phase) => content.phases[phase].emoji;
export const phaseLabel = (phase) => html`<span class="emoji" aria-hidden="true">${phaseEmoji(phase)}</span> ${phaseName(phase)}`;

export const emoji = (symbol) => html`<span class="emoji">${symbol}</span>`;
export const hiddenEmoji = (symbol) => html`<span class="emoji" aria-hidden="true">${symbol}</span>`;

export const researchLabel = (strength) => html`<span class="ev ev-${strength}">${content.researchLabels[strength]}</span>`;

const byId = (list) => (id) => list.find((item) => item.id === id) ?? null;
export const EASY_MOODS = ['happy', 'affectionate', 'fine'];
export const moodById = (id) => byId(content.moods)(id);
export const symptomById = (id) => byId(content.symptoms)(id);
export const cravingById = (id) => byId(content.cravings)(id);

export const wordmark = (big = false) =>
  html`<span class="wordmark${big ? ' big' : ''}">${edition.wordmark.text}<span class="bang">${edition.wordmark.mark}</span></span>`;

export function phaseNow() {
  const { current } = state.analysis;
  if (!current?.phase) return null;
  return current.daysPast >= 0 ? 'premenstrual' : current.phase;
}
