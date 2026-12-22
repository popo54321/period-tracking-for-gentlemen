import { html } from '../ui/html.js';
import { count } from '../ui/format.js';
import { isPeriodFlow, LAST_DAY, SPOTTING } from '../core/periods.js';
import { flowNote, startsNewPeriod } from '../core/period-status.js';
import { content, copy } from './edition.js';
import { hiddenEmoji } from './phase-view.js';

const PERIOD = 'unknown';
const NO_FLOW = '';
const HEAVINESS = ['light', 'medium', 'heavy'];

const toggleIn = (list, item) => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);

export const radio = (group, value, isChecked, label) =>
  html`<button type="button" role="radio" aria-checked="${isChecked}" data-log="${group}" data-value="${value}">${label}</button>`;

function flowChoice(draft) {
  if (!draft.flow) return NO_FLOW;
  return isPeriodFlow(draft.flow) ? PERIOD : draft.flow;
}

function flowHelper(draft, { date, analysis, data }) {
  const note = flowNote(analysis.periods, date, draft.flow, startsNewPeriod(data.logs, date, draft.flow));
  if (note === 'start') return copy.log.flowNotes.start(count(analysis.stats.periodLength, 'day'));
  return note ? copy.log.flowNotes[note] : copy.log.flowStates[flowChoice(draft)];
}

export function flowSection({ heaviness = null } = {}) {
  return {
    render(draft, context) {
      const chosen = flowChoice(draft);
      const options = [[NO_FLOW, copy.log.flowOptions.none], [PERIOD, copy.log.flowOptions.period], [LAST_DAY, copy.log.flowOptions.lastDay]];
      if (chosen === SPOTTING) options.push([SPOTTING, copy.log.flowOptions.spotting]);
      return html`<div class="section"><p class="eyebrow">${copy.log.period}</p>
        <div class="seg small" role="radiogroup" aria-label="${copy.log.flowGroup}">
          ${options.map(([value, label]) => radio('flow', value, chosen === value, html`${chosen === value && value !== NO_FLOW && html`<span class="dot"></span>`}${label}`))}
        </div>
        <p class="helper">${flowHelper(draft, context)}</p>
        ${heaviness && isPeriodFlow(draft.flow) && html`<p class="eyebrow follow-up">${heaviness.title}</p>
          <div class="seg small" role="radiogroup" aria-label="${heaviness.title}">
            ${HEAVINESS.map((value) => radio('heaviness', value, draft.flow === value, heaviness.options[value]))}
          </div>`}
      </div>`;
    },
    choose: {
      flow(draft, value) {
        if (value === NO_FLOW) draft.flow = null;
        else if (value === PERIOD) draft.flow = isPeriodFlow(draft.flow) ? draft.flow : PERIOD;
        else draft.flow = value;
      },
      heaviness(draft, value) {
        draft.flow = draft.flow === value ? PERIOD : value;
      },
    },
  };
}

function moodButton(mood, isChosen, canPickSeveral) {
  const choiceState = canPickSeveral ? html`aria-pressed="${isChosen}"` : html`role="radio" aria-checked="${isChosen}"`;
  return html`<button type="button" class="mood" ${choiceState} data-log="mood" data-value="${mood.id}" aria-label="${mood.label}">${hiddenEmoji(mood.emoji)}<span class="lbl">${mood.label}</span></button>`;
}

export function moodSection({ canPickSeveral = false, helper = null } = {}) {
  return {
    render: (draft) => html`<div class="section"><p class="eyebrow">${copy.log.mood}</p>
      <div class="moods${draft.moods.length ? ' has-sel' : ''}" role="${canPickSeveral ? 'group' : 'radiogroup'}" aria-label="${copy.log.mood}">
        ${content.moods.map((mood) => moodButton(mood, draft.moods.includes(mood.id), canPickSeveral))}
      </div>
      ${helper && html`<p class="helper">${helper}</p>`}
    </div>`,
    choose: {
      mood(draft, value) {
        if (canPickSeveral) draft.moods = toggleIn(draft.moods, value);
        else draft.moods = draft.moods.includes(value) ? [] : [value];
      },
    },
  };
}

const chip = (group, item, isPressed) =>
  html`<button type="button" class="chip" aria-pressed="${isPressed}" data-log="${group}" data-value="${item.id}">${hiddenEmoji(item.emoji)}${item.label}</button>`;

export const symptomsSection = {
  render: (draft) => html`<div class="section"><p class="eyebrow">${copy.log.symptoms}</p>
      <div class="chips">${content.symptoms.map((symptom) => chip('symptom', symptom, draft.symptoms.includes(symptom.id)))}</div>
    </div>
    ${draft.symptoms.includes('cravings') && html`<div class="section craving-box"><p class="eyebrow">${copy.log.cravings}</p>
      <div class="chips">${content.cravings.map((craving) => chip('craving', craving, draft.cravings.includes(craving.id)))}</div>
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
