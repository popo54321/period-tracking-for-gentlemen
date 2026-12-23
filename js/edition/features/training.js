import { html } from '../../ui/html.js';
import { showToast } from '../../ui/toast.js';
import { vibrate } from '../../ui/device.js';
import { openInfoSheet } from '../../ui/sheet.js';
import { persist, state } from '../../app/state.js';
import { render } from '../../app/shell.js';
import { researchLabel } from '../../app/phase-view.js';
import { switchRow } from '../../app/settings-rows.js';
import { copy } from '../copy.js';
import { training } from '../content.js';

const TAPS_TO_UNLOCK = 5;
const TAPS_BEFORE_COUNTDOWN = 2;
const MOST_MS_BETWEEN_TAPS = 1500;
const PARTS = ['focus', 'rewards', 'tasks', 'corrections', 'inBed', 'care'];

let taps = 0;
let lastTap = 0;

const settings = () => state.data.settings;
const isOn = () => settings().training;

function trainingToday(phase) {
  if (!isOn() || !phase) return [];
  return html`<button class="card tappable bare" type="button" data-act="open-guide" data-phase="${phase}"><p class="eyebrow">${copy.training.today}</p>
    <p class="m-0">${training[phase].today}\u00a0<span class="chev">›</span></p></button>`;
}

function trainingCard(phase) {
  if (!isOn()) return [];
  const tips = training[phase];
  return html`<div class="card playbook flat">
    <div class="training-head"><span class="eyebrow">${copy.training.title}</span>${researchLabel('little')}</div>
    ${PARTS.map((part) => html`<h4>${copy.training.parts[part]}</h4><p>${tips[part]}</p>`)}
    <button class="btn-text training-help" type="button" data-act="explain-training">${copy.training.howItWorks}</button>
  </div>`;
}

function countVersionTap() {
  if (settings().trainingUnlocked) return;
  const now = Date.now();
  taps = now - lastTap > MOST_MS_BETWEEN_TAPS ? 1 : taps + 1;
  lastTap = now;
  if (taps < TAPS_TO_UNLOCK) {
    if (taps >= TAPS_BEFORE_COUNTDOWN) showToast(copy.training.tapsLeft(TAPS_TO_UNLOCK - taps));
    return;
  }
  settings().trainingUnlocked = true;
  persist();
  vibrate('complete');
  render({ keepScroll: true });
  showToast(copy.training.unlocked);
}

export const trainingGuide = {
  settings: { training: false, trainingUnlocked: false },
  versionHint: () => (settings().trainingUnlocked ? [] : copy.training.versionHint),
  todayRows: trainingToday,
  guideAfterAdvice: trainingCard,
  settingsSections: () => (settings().trainingUnlocked
    ? { title: copy.training.settingsTitle, rows: [switchRow({ act: 'toggle-training', label: copy.training.settingsSwitch, isOn: isOn() })], note: copy.training.settingsNote }
    : []),
  actions: {
    'tap-version': countVersionTap,
    'explain-training': () => openInfoSheet(copy.training.howTitle, copy.training.how),
    'toggle-training': () => {
      settings().training = !isOn();
      persist();
      vibrate('select');
      render({ keepScroll: true });
      showToast(isOn() ? copy.training.turnedOn : copy.training.turnedOff);
    },
  },
};
