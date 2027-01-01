import { html } from '../ui/html.js';
import { count, dayAndMonth } from '../ui/format.js';
import { isPeriodFlow, LAST_DAY, SPOTTING } from '../core/periods.js';
import { assumedPeriodDays, flowNote, startsNewPeriod } from '../core/period-status.js';
import { content, copy } from './edition.js';
import { hiddenEmoji } from './phase-view.js';

const PERIOD = 'unknown';
const NO_FLOW = '';

const toggleIn = (list, item) => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);

export const radio = (group, value, isChecked, label) =>
  html`<button type="button" role="radio" aria-checked="${isChecked}" data-log="${group}" data-value="${value}">${label}</button>`;

function flowChoice(draft) {
  if (!draft.flow) return NO_FLOW;
  return isPeriodFlow(draft.flow) ? PERIOD : draft.flow;
}

function flowHelper(draft, { date, analysis, data }) {
  if (analysis.pregnancy?.isActive && date >= analysis.pregnancy.start) return '';
  if (draft.flow && analysis.pregnancy) return copy.log.flowNotes.afterPregnancy;
  const note = flowNote(analysis.periods, date, draft.flow, startsNewPeriod(data.logs, date, draft.flow));
  if (note === 'start') return copy.log.flowNotes.start(count(analysis.stats.periodLength, 'day'));
  if (note === 'joined') return copy.log.flowNotes.joined(dayAndMonth(analysis.periods.findLast((period) => period.start < date).start));
  if (note) return copy.log.flowNotes[note];
  if (!draft.flow && assumedPeriodDays(analysis, data.logs).has(date)) return copy.log.countedAsPeriod;
  return copy.log.flowStates[flowChoice(draft)];
}

export const flowSection = {
  isHersAlone: true,
  render(draft, context) {
    const chosen = flowChoice(draft);
    const options = [[NO_FLOW, copy.log.flowOptions.none], [PERIOD, copy.log.flowOptions.period], [LAST_DAY, copy.log.flowOptions.lastDay]];
    if (chosen === SPOTTING) options.push([SPOTTING, copy.log.flowOptions.spotting]);
    return html`<div class="section"><p class="eyebrow">${copy.log.period}</p>
      <div class="seg small" role="radiogroup" aria-label="${copy.log.flowGroup}">
        ${options.map(([value, label]) => radio('flow', value, chosen === value, html`${chosen === value && value !== NO_FLOW && html`<span class="dot"></span>`}${label}`))}
      </div>
      <p class="helper">${flowHelper(draft, context)}</p>
    </div>`;
  },
  choose: {
    flow(draft, value) {
      if (value === NO_FLOW) draft.flow = null;
      else if (value !== PERIOD || !isPeriodFlow(draft.flow)) draft.flow = value;
    },
  },
};

// Marks a choice from her phone, which stays chosen.
const hersMark = (isHers) => isHers && html` data-hers aria-disabled="true"`;

const moodButton = (mood, isChosen, isHers) =>
  html`<button type="button" class="mood"${hersMark(isHers)} aria-pressed="${isChosen}" data-log="mood" data-value="${mood.id}" aria-label="${mood.label}">${hiddenEmoji(mood.emoji)}<span class="lbl">${mood.label}</span></button>`;

export const moodSection = {
  render: (draft, { hers } = {}) => html`<div class="section"><p class="eyebrow">${copy.log.mood}</p>
    <div class="moods${draft.moods.length ? ' has-sel' : ''}" role="group" aria-label="${copy.log.mood}">
      ${content.moods.map((mood) => moodButton(mood, draft.moods.includes(mood.id), hers?.moods.includes(mood.id)))}
    </div>
    <p class="helper">${copy.log.severalMoods}</p>
  </div>`,
  choose: {
    mood(draft, value) {
      draft.moods = toggleIn(draft.moods, value);
    },
  },
};

const chip = (group, item, isPressed, isHers) =>
  html`<button type="button" class="chip"${hersMark(isHers)} aria-pressed="${isPressed}" data-log="${group}" data-value="${item.id}">${hiddenEmoji(item.emoji)}${item.label}</button>`;

export const symptomsSection = {
  render: (draft, { hers } = {}) => html`<div class="section"><p class="eyebrow">${copy.log.symptoms}</p>
      <div class="chips">${content.symptoms.map((symptom) => chip('symptom', symptom, draft.symptoms.includes(symptom.id), hers?.symptoms.includes(symptom.id)))}</div>
    </div>
    ${draft.symptoms.includes('cravings') && html`<div class="section craving-box"><p class="eyebrow">${copy.log.cravings}</p>
      <div class="chips">${content.cravings.map((craving) => chip('craving', craving, draft.cravings.includes(craving.id), hers?.cravings.includes(craving.id)))}</div>
      <p class="helper">${copy.log.cravingsHelper}</p></div>`}`,
  choose: {
    symptom(draft, value) {
      draft.symptoms = toggleIn(draft.symptoms, value);
      if (!draft.symptoms.includes('cravings')) draft.cravings = [];
    },
    craving(draft, value) {
      draft.cravings = toggleIn(draft.cravings, value);
    },
  },
};
