import { html } from '../../ui/html.js';
import { showToast } from '../../ui/toast.js';
import { vibrate } from '../../ui/device.js';
import { openSheet } from '../../ui/sheet.js';
import { persist, state } from '../../app/state.js';
import { render } from '../../app/shell.js';
import { guardUnsaved } from '../../app/unsaved.js';
import { linkRow } from '../../app/settings-rows.js';
import { copy } from '../copy.js';

const FIELDS = ['comfortFood', 'treat', 'helps', 'avoid'];
const TOUGH_PHASES = ['menstrual', 'premenstrual'];
const LONGEST_ANSWER = 120;

function savedSheet() {
  const saved = state.data.settings.cheatSheet;
  const raw = saved && typeof saved === 'object' ? saved : {};
  return Object.fromEntries(FIELDS.map((field) => [field, typeof raw[field] === 'string' ? raw[field].slice(0, LONGEST_ANSWER) : '']));
}

const filledIn = () => Object.entries(savedSheet()).filter(([, answer]) => answer.trim());

function todayRow(phase) {
  const answers = filledIn();
  if (!TOUGH_PHASES.includes(phase) || !answers.length) return [];
  return html`<button class="card tappable bare" type="button" data-act="edit-cheat-sheet"><p class="eyebrow">${copy.cheatSheet.title}</p>
    <div class="coming">${answers.map(([field, answer]) => html`<div class="crow"><b>${copy.cheatSheet.fields[field].label}:</b> ${answer}</div>`)}</div></button>`;
}

function openEditor() {
  const draft = savedSheet();
  const opened = JSON.stringify(draft);
  const sheet = openSheet({
    title: copy.cheatSheet.title,
    ...guardUnsaved(() => JSON.stringify(draft) !== opened, () => sheet),
    body: () => html`${FIELDS.map((field) => html`<label class="field"><span class="field-label">${copy.cheatSheet.fields[field].label}</span><input type="text" maxlength="${LONGEST_ANSWER}" data-field="${field}" value="${draft[field]}" placeholder="${copy.cheatSheet.fields[field].placeholder}"></label>`)}
      <p class="foot mt-8">${copy.cheatSheet.note}</p>`,
    footer: () => html`<button class="btn btn-primary" type="button" data-save>${copy.cheatSheet.save}</button>`,
    onRender(element, controller) {
      for (const input of element.querySelectorAll('[data-field]')) input.oninput = () => { draft[input.dataset.field] = input.value; };
      element.querySelector('[data-save]').onclick = () => {
        state.data.settings.cheatSheet = Object.fromEntries(FIELDS.map((field) => [field, draft[field].trim()]));
        persist();
        vibrate('confirm');
        controller.discardAndClose();
        render({ keepScroll: true });
        showToast(copy.cheatSheet.saved);
      };
    },
  });
}

export const cheatSheet = {
  settings: { cheatSheet: {} },
  todayRows: todayRow,
  settingsSections: () => ({
    title: copy.cheatSheet.title,
    rows: [linkRow({ act: 'edit-cheat-sheet', emoji: '📝', label: filledIn().length ? copy.cheatSheet.edit : copy.cheatSheet.open })],
    note: copy.cheatSheet.note,
  }),
  actions: { 'edit-cheat-sheet': openEditor },
};
