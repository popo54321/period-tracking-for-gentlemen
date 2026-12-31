import { cycleOptions, usesHormones } from '../../core/cycle-facts.js';
import { html } from '../../ui/html.js';
import { showToast } from '../../ui/toast.js';
import { vibrate } from '../../ui/device.js';
import { persist, state } from '../../app/state.js';
import { render } from '../../app/shell.js';
import { valueRow } from '../../app/settings-rows.js';
import { herPhoneLog } from '../her-phone-log.js';
import { factsFromMyCycle } from '../my-cycle-log.js';
import { copy } from '../copy.js';

const CHOICES = ['none', 'pill', 'hormonalCoil', 'implant', 'copper', 'unsure'];
const NATURAL_CYCLE = ['none', 'unsure'];

const HORMONAL = ['pill', 'hormonalCoil', 'implant'];

const chosen = () => (CHOICES.includes(state.data.settings.birthControl) ? state.data.settings.birthControl : null);

// Her own answers win over his: from My Cycle on this phone, or from the backup she sent.
function herAnswers() {
  const fromHerPhone = herPhoneLog.isLinked() && herPhoneLog.facts();
  if (fromHerPhone) return fromHerPhone;
  const live = factsFromMyCycle();
  if (live) return live;
  const imported = state.data.settings.herAnswers;
  return imported && Object.keys(imported).length ? imported : null;
}

const facts = () => herAnswers() ?? { contraception: HORMONAL.includes(chosen()) ? 'hormonal' : 'none' };
const protectsHer = () => (herAnswers() ? usesHormones(herAnswers()) : Boolean(chosen()) && !NATURAL_CYCLE.includes(chosen()));
export const birthControlIsKnown = () => Boolean(herAnswers() || chosen());

function choiceButtons(act) {
  return CHOICES.map((choice) => html`<button class="btn btn-secondary btn-sm" type="button" data-act="${act}" data-choice="${choice}">${copy.birthControl.options[choice]}</button>`);
}

function question() {
  if (birthControlIsKnown()) return [];
  return html`<div class="card due-prompt">
    <p class="headline">${copy.birthControl.question}</p>
    <p class="foot before-buttons">${copy.birthControl.why}</p>
    <div class="btns">${choiceButtons('choose-birth-control')}</div>
  </div>`;
}

function guideNote() {
  const hers = herAnswers();
  const note = copy.birthControl.notes[hers ? usesHormones(hers) && 'hormonal' : chosen()];
  if (!note) return [];
  return html`<div class="card flat birth-control-note"><p class="eyebrow">${copy.birthControl.title}</p><p class="m-0">${note}</p></div>`;
}

const isChosen = (choice) => !herAnswers() && chosen() === choice;
const choiceRow = (choice) => html`<button class="row" type="button" role="radio" aria-checked="${isChosen(choice)}" data-act="choose-birth-control" data-choice="${choice}"><span class="lbl">${copy.birthControl.options[choice]}</span><span class="val">${isChosen(choice) ? '✓' : ''}</span></button>`;

function settingsSection() {
  const title = copy.birthControl.title;
  if (herPhoneLog.isLinked()) return { title, rows: [valueRow({ label: copy.herPhone.fromHerPhone, value: '✓' })], note: copy.herPhone.birthControlNote };
  if (factsFromMyCycle()) return { title, rows: [valueRow({ label: copy.birthControl.fromMyCycle, value: '✓' })], note: copy.birthControl.fromMyCycleNote };
  if (herAnswers()) return { title, rows: CHOICES.map(choiceRow), note: copy.birthControl.fromBackupNote };
  return { title, rows: CHOICES.map(choiceRow), note: copy.birthControl.settingsNote };
}

export const birthControl = {
  settings: { birthControl: '', herAnswers: {} },
  todayCards: question,
  guideBeforeAdvice: guideNote,
  hidesPregnancyChance: protectsHer,
  cycleOptions: () => cycleOptions(facts()),
  settingsSections: settingsSection,
  actions: {
    'choose-birth-control': ({ dataset: { choice } }) => {
      Object.assign(state.data.settings, { birthControl: choice, herAnswers: {} });
      persist();
      vibrate('select');
      render({ keepScroll: true });
      showToast(copy.birthControl.saved);
    },
  },
};
