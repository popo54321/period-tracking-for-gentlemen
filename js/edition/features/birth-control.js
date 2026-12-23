import { html } from '../../ui/html.js';
import { showToast } from '../../ui/toast.js';
import { vibrate } from '../../ui/device.js';
import { persist, state } from '../../app/state.js';
import { render } from '../../app/shell.js';
import { copy } from '../copy.js';

const CHOICES = ['none', 'pill', 'hormonalCoil', 'implant', 'copper', 'unsure'];
const NATURAL_CYCLE = ['none', 'unsure'];

const STOPS_OVULATION = ['pill', 'implant'];
const MAY_STOP_PERIODS = ['hormonalCoil', 'implant'];

const chosen = () => (CHOICES.includes(state.data.settings.birthControl) ? state.data.settings.birthControl : null);
const protectsHer = () => Boolean(chosen()) && !NATURAL_CYCLE.includes(chosen());

function choiceButtons(act) {
  return CHOICES.map((choice) => html`<button class="btn btn-secondary btn-sm" type="button" data-act="${act}" data-choice="${choice}">${copy.birthControl.options[choice]}</button>`);
}

function question() {
  if (chosen()) return [];
  return html`<div class="card due-prompt">
    <p class="headline">${copy.birthControl.question}</p>
    <p class="foot before-buttons">${copy.birthControl.why}</p>
    <div class="btns">${choiceButtons('choose-birth-control')}</div>
  </div>`;
}

function guideNote() {
  const note = copy.birthControl.notes[chosen()];
  if (!note) return [];
  return html`<div class="card flat birth-control-note"><p class="eyebrow">${copy.birthControl.title}</p><p class="m-0">${note}</p></div>`;
}

const choiceRow = (choice) => html`<button class="row" type="button" role="radio" aria-checked="${chosen() === choice}" data-act="choose-birth-control" data-choice="${choice}"><span class="lbl">${copy.birthControl.options[choice]}</span><span class="val">${chosen() === choice ? '✓' : ''}</span></button>`;

export const birthControl = {
  settings: { birthControl: '' },
  todayCards: question,
  guideBeforeAdvice: guideNote,
  hidesPregnancyChance: protectsHer,
  cycleOptions: () => ({ skipsOvulation: STOPS_OVULATION.includes(chosen()), periodsMayStop: MAY_STOP_PERIODS.includes(chosen()) }),
  settingsSections: () => ({ title: copy.birthControl.title, rows: CHOICES.map(choiceRow), note: copy.birthControl.settingsNote }),
  actions: {
    'choose-birth-control': ({ dataset: { choice } }) => {
      state.data.settings.birthControl = choice;
      persist();
      vibrate('select');
      render({ keepScroll: true });
      showToast(copy.birthControl.saved);
    },
  },
};
