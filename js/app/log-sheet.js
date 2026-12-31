import { html } from '../ui/html.js';
import { ICONS } from '../ui/icons.js';
import { openSheet } from '../ui/sheet.js';
import { showToast } from '../ui/toast.js';
import { vibrate } from '../ui/device.js';
import { shortDate } from '../ui/format.js';
import { addDays } from '../core/dates.js';
import { describeDay } from '../core/analysis.js';
import { copy, edition, featureParts } from './edition.js';
import { state, store, today, refresh } from './state.js';
import { render } from './shell.js';
import { isLockedDay, prepareUndo, saveDay } from './day-edits.js';
import { guardUnsaved } from './unsaved.js';
import { phaseLabel } from './phase-view.js';

const TOAST_AFTER_CLOSING_MS = 280;

const pickAtRandom = (list) => list[Math.floor(Math.random() * list.length)];
const sameEntry = (a, b) => JSON.stringify(store.cleanEntry(a)) === JSON.stringify(store.cleanEntry(b));

function blankDraft() {
  const blank = { flow: null, moods: [], symptoms: [], cravings: [] };
  for (const section of edition.logSheet) Object.assign(blank, section.blank?.());
  return blank;
}

function dayHeading(date) {
  const info = describeDay(date, state.analysis);
  if (info.isPregnant) return copy.log.pregnancyMode;
  if (info.cycleDay && info.phase) return html`${copy.common.day} ${info.cycleDay} · ${phaseLabel(info.phase)}`;
  return '';
}

export function openLogSheet(firstDate, { flow: presetFlow = null } = {}) {
  const sections = edition.logSheet;
  const choices = Object.assign({}, ...sections.map((section) => section.choose));
  const typing = Object.assign({}, ...sections.map((section) => section.type));
  let date = firstDate;
  let saved = null;
  let draft = null;
  let opened = null;
  let preset = presetFlow;

  const load = () => {
    saved = state.data.logs[date] ?? null;
    draft = { ...blankDraft(), ...structuredClone(saved ?? {}) };
    if (preset && !draft.flow) draft.flow = preset;
    opened = structuredClone(draft);
  };
  const hasChanges = () => !sameEntry(draft, saved ?? {});
  const wasEdited = () => !sameEntry(draft, opened);
  const saveDraft = () => {
    // Her own entry for this day may have arrived while the sheet was open.
    if (isLockedDay(date)) {
      showToast(copy.herPhone.lockedToast);
      return false;
    }
    saveDay(date, draft);
    for (const section of sections) section.afterSave?.(draft);
    refresh();
    return true;
  };
  load();

  const sheet = openSheet({
    header: (titleId) => {
      const isToday = date === today();
      return html`<button class="icon-btn" type="button" data-step="-1" aria-label="${copy.log.previousDay}">${ICONS.previous}</button>
        <h2 class="title2 day-title" id="${titleId}" tabindex="-1">${isToday ? copy.log.today(shortDate(date)) : shortDate(date)}</h2>
        <button class="icon-btn" type="button" data-step="1" aria-label="${copy.log.nextDay}"${date >= today() ? html` disabled` : ''}>${ICONS.next}</button>`;
    },
    body: () => {
      const context = { date, analysis: state.analysis, data: state.data };
      const heading = dayHeading(date);
      const phaseLine = heading && html`<p class="sub day-phase">${heading}</p>`;
      if (isLockedDay(date)) return html`${phaseLine}${featureParts('lockedDay', date)}`;
      return html`${phaseLine}${sections.map((section) => section.render(draft, context))}`;
    },
    footer: () => isLockedDay(date) ? html`<button class="btn btn-secondary" type="button" data-close>${copy.herPhone.close}</button>` : html`${saved && html`<button class="btn-text danger" type="button" data-clear>${copy.log.clear}</button>`}
      <button class="btn btn-primary" type="button" data-save${hasChanges() ? '' : html` disabled`}>${copy.log.save}</button>`,
    onRender: wireControls,
    ...guardUnsaved(wasEdited, () => sheet),
    onForcedClose: () => wasEdited() && saveDraft(),
    onClose: () => render({ keepScroll: true }),
  });

  function rerenderKeepingPlace(element) {
    const body = element.querySelector('.sheet-body');
    const focused = document.activeElement?.closest?.('[data-log]');
    const focus = focused && { group: focused.dataset.log, value: focused.dataset.value };
    const scrolledTo = body.scrollTop;
    sheet.render();
    body.scrollTop = scrolledTo;
    if (focus) element.querySelector(`[data-log="${CSS.escape(focus.group)}"][data-value="${CSS.escape(focus.value)}"]`)?.focus({ preventScroll: true });
  }

  function wireControls(element) {
    element.querySelector('.sheet-body').onclick = (event) => {
      const control = event.target.closest('[data-log]');
      if (!control) return;
      choices[control.dataset.log](draft, control.dataset.value);
      vibrate('select');
      rerenderKeepingPlace(element);
    };
    element.querySelector('.sheet-body').oninput = (event) => {
      const field = event.target.closest('[data-log-text]');
      if (!field) return;
      typing[field.dataset.logText](draft, field.value);
      element.querySelector('[data-save]').disabled = !hasChanges();
    };
    for (const button of element.querySelectorAll('[data-step]')) {
      button.onclick = () => {
        const next = addDays(date, Number(button.dataset.step));
        if (next > today()) return;
        if (wasEdited()) {
          preset = null;
          if (saveDraft()) showToast(copy.log.savedDay(shortDate(date)));
        }
        date = next;
        load();
        vibrate('select');
        sheet.render();
      };
    }
    if (isLockedDay(date)) return;
    element.querySelector('[data-save]').onclick = () => {
      const isSaved = saveDraft();
      vibrate('confirm');
      sheet.discardAndClose();
      if (isSaved) setTimeout(() => showToast(pickAtRandom(copy.log.savedMessages)), TOAST_AFTER_CLOSING_MS);
    };
    const clear = element.querySelector('[data-clear]');
    if (clear) {
      clear.onclick = () => {
        const undo = prepareUndo();
        store.writeDay(state.data, date, {});
        sheet.discardAndClose();
        setTimeout(() => showToast(copy.log.cleared, { undo }), TOAST_AFTER_CLOSING_MS);
      };
    }
  }
}
