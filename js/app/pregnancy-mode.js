import { html } from '../ui/html.js';
import { count, dayAndMonth } from '../ui/format.js';
import { confirmAction } from '../ui/dialog.js';
import { showToast } from '../ui/toast.js';
import { vibrate } from '../ui/device.js';
import { addDays, daysBetween } from '../core/dates.js';
import { copy, featureParts } from './edition.js';
import { state, store, today } from './state.js';
import { render } from './shell.js';
import { prepareUndo } from './day-edits.js';
import { switchRow, settingsGroup } from './settings-rows.js';

const activeRecord = () => state.data.pregnancies.find((record) => !record.end) ?? null;

function changePregnancies(change, { message, vibration = null }) {
  const undo = prepareUndo();
  change(state.data.pregnancies);
  store.save(state.data);
  if (vibration) vibrate(vibration);
  render({ keepScroll: true });
  showToast(message, { undo });
}

function turnOn() {
  confirmAction({
    title: copy.pregnancy.turnOnTitle,
    message: copy.pregnancy.turnOnMessage,
    confirmLabel: copy.pregnancy.turnOnConfirm,
    tone: 'primary',
    onConfirm: () => changePregnancies((records) => {
      const latest = records.at(-1);
      const endedYesterdayOrLater = latest?.end && latest.end >= addDays(today(), -1);
      if (endedYesterdayOrLater) latest.end = null;
      else records.push({ start: today(), end: null });
    }, { message: copy.pregnancy.turnedOn, vibration: 'confirm' }),
  });
}

function turnOff(record) {
  confirmAction({
    title: copy.pregnancy.turnOffTitle,
    message: copy.pregnancy.turnOffMessage(count(daysBetween(record.start, today()) + 1, 'day')),
    confirmLabel: copy.pregnancy.turnOffConfirm,
    tone: 'primary',
    alternative: {
      label: copy.pregnancy.deleteMistake,
      tone: 'danger',
      onSelect: () => changePregnancies((records) => records.splice(records.indexOf(record), 1), { message: copy.pregnancy.deletedMistake }),
    },
    onConfirm: () => changePregnancies(() => { record.end = today(); }, { message: copy.pregnancy.turnedOff, vibration: 'confirm' }),
  });
}

function recordRow(record, index) {
  const days = daysBetween(record.start, record.end ?? today()) + 1;
  return html`<div class="row preg-rec"><span class="lbl">${dayAndMonth(record.start)} – ${record.end ? dayAndMonth(record.end) : copy.pregnancy.now}<span class="val">${count(days, 'day')}</span></span>
    <button class="btn-text danger" type="button" data-act="delete-pregnancy" data-index="${index}">${copy.pregnancy.delete}</button></div>`;
}

export function pregnancySettings() {
  const records = state.data.pregnancies;
  const [fromHerPhone] = featureParts('pregnancySettings', records);
  if (fromHerPhone) return fromHerPhone;
  return settingsGroup({
    title: copy.pregnancy.mode,
    rows: [
      switchRow({ act: 'toggle-pregnancy', emoji: '🤰', label: copy.pregnancy.switchLabel, isOn: Boolean(activeRecord()) }),
      ...records.map(recordRow).reverse(),
    ],
    note: copy.pregnancy.settingsNote,
  });
}

export const pregnancyActions = {
  'toggle-pregnancy': () => {
    const record = activeRecord();
    if (record) turnOff(record);
    else turnOn();
  },
  'delete-pregnancy': ({ dataset: { index } }) => {
    const record = state.data.pregnancies[Number(index)];
    if (!record) return;
    confirmAction({
      title: copy.pregnancy.deleteTitle,
      message: copy.pregnancy.deleteMessage(dayAndMonth(record.start), record.end ? dayAndMonth(record.end) : copy.pregnancy.now),
      confirmLabel: copy.pregnancy.delete,
      onConfirm: () => changePregnancies((records) => records.splice(records.indexOf(record), 1), { message: copy.pregnancy.deleted }),
    });
  },
};
