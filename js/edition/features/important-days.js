import { html } from '../../ui/html.js';
import { showToast } from '../../ui/toast.js';
import { vibrate } from '../../ui/device.js';
import { openSheet } from '../../ui/sheet.js';
import { dayAndMonth } from '../../ui/format.js';
import { addDays, daysBetween, isIsoDate } from '../../core/dates.js';
import { DEFAULT_EMOJI, KINDS, OWN_KIND, cleanImportantDays, nextOccurrence, importantDaysOn, lastEmojiIn, reminderDates, upcomingImportantDays } from '../../core/important-days.js';
import { calendarFile } from '../../core/calendar-file.js';
import { persist, state, today } from '../../app/state.js';
import { recall, remember } from '../../app/device-memory.js';
import { render } from '../../app/shell.js';
import { saveFile } from '../../app/backup.js';
import { linkRow } from '../../app/settings-rows.js';
import { guardUnsaved } from '../../app/unsaved.js';
import { emoji, hiddenEmoji } from '../../app/phase-view.js';
import { birthControlIsKnown } from './birth-control.js';
import { copy } from '../copy.js';

const DAYS_AHEAD_ON_TODAY = 45;
const MOST_SHOWN_ON_TODAY = 3;
const PERIODS_BEFORE_OFFERING = 2;
const DAYS_UNTIL_OFFERED_AGAIN = 140;
const LAST_OFFER = 'calendarOffer';
const DECLINED = 'no';
const EMOJI = { birthday: '🎂', anniversary: '💍' };
const EMOJI_TO_PICK = [DEFAULT_EMOJI, '❤️', '🎉', '🎁', '✈️', '🍽️', '🎓', '👶', '🐶', '🏠'];
const emojiOf = (day) => EMOJI[day.kind] ?? day.emoji ?? DEFAULT_EMOJI;

const savedDays = () => cleanImportantDays(state.data.settings.importantDays);
const soonestFirst = (days) => [...days].sort((a, b) => ((nextOccurrence(a, today()) ?? '9999') < (nextOccurrence(b, today()) ?? '9999') ? -1 : 1));
const text = () => copy.importantDays;

function saveDays(days) {
  state.data.settings.importantDays = days;
  persist();
  render({ keepScroll: true });
}

function upcomingRows() {
  const upcoming = upcomingImportantDays(savedDays(), today(), DAYS_AHEAD_ON_TODAY).slice(0, MOST_SHOWN_ON_TODAY);
  if (!upcoming.length) return [];
  return html`<p class="eyebrow">${text().todayTitle}</p><div class="coming">${upcoming.map((day) => html`<div class="crow">${emoji(emojiOf(day))} ${day.name} · ${text().inDays(day.inDays)}</div>`)}</div>`;
}

function dayRow(day) {
  const next = nextOccurrence(day, today());
  const when = next ? dayAndMonth(next) : text().passed;
  return html`<button class="row" type="button" data-act="edit-important-day" data-id="${day.id}">${hiddenEmoji(emojiOf(day))}<span class="lbl">${day.name}</span><span class="val">${when}</span><span class="chev">›</span></button>`;
}

const emojiPicker = (draft) => html`<div class="field"><span class="field-label">${text().emojiLabel}</span>
  <div class="emoji-picks">${EMOJI_TO_PICK.map((choice) => html`<button class="emoji-pick emoji" type="button" aria-pressed="${draft.emoji === choice}" data-emoji="${choice}">${choice}</button>`)}<input class="emoji-pick emoji" type="text" data-field="emoji" autocomplete="off" value="${EMOJI_TO_PICK.includes(draft.emoji) ? '' : draft.emoji}" placeholder="➕" aria-label="${text().ownEmoji}"></div>
  <p class="foot mt-6">${text().emojiNote}</p></div>`;

function openDayEditor(existing = null) {
  const draft = existing ? { ...existing } : { id: `day-${Date.now().toString(36)}`, kind: 'birthday', name: text().defaultNames.birthday, date: '', yearly: true };
  const opened = JSON.stringify(draft);
  let sheet;
  const save = () => {
    draft.name = draft.name.trim();
    if (!draft.name) return showToast(text().needsName);
    if (!draft.date) return showToast(text().needsDate);
    const others = savedDays().filter((day) => day.id !== draft.id);
    saveDays([...others, draft]);
    vibrate('confirm');
    sheet.discardAndClose();
    showToast(text().saved);
  };
  sheet = openSheet({
    title: existing ? text().editTitle : text().addTitle,
    ...guardUnsaved(() => JSON.stringify(draft) !== opened, () => sheet),
    body: () => html`<div class="chips" role="radiogroup">${KINDS.map((kind) => html`<button class="chip" type="button" role="radio" aria-pressed="${draft.kind === kind}" aria-checked="${draft.kind === kind}" data-kind="${kind}">${hiddenEmoji(EMOJI[kind] ?? draft.emoji ?? DEFAULT_EMOJI)}${text().kinds[kind]}</button>`)}</div>
      ${draft.kind === OWN_KIND && emojiPicker(draft)}
      <label class="field"><span class="field-label">${text().nameLabel}</span><input type="text" maxlength="60" data-field="name" value="${draft.name}" placeholder="${text().namePlaceholder}"></label>
      <label class="field"><span class="field-label">${text().dateLabel}</span><input type="date" data-field="date" value="${draft.date}"></label>
      <button class="row field-switch" type="button" role="switch" aria-checked="${draft.yearly}" data-yearly><span class="lbl">${text().yearly}</span><span class="switch" aria-checked="${draft.yearly}"></span></button>
      <p class="foot">${text().remindersNote}</p>`,
    footer: () => html`${existing ? html`<button class="btn-text danger" type="button" data-delete>${text().delete}</button>` : ''}<button class="btn btn-primary" type="button" data-save>${text().save}</button>`,
    onRender(element, controller) {
      element.querySelector('[data-field=name]').oninput = (event) => { draft.name = event.target.value; };
      element.querySelector('[data-field=date]').onchange = (event) => { draft.date = event.target.value; };
      for (const chip of element.querySelectorAll('[data-kind]')) {
        chip.onclick = () => {
          const wasDefault = !draft.name.trim() || Object.values(text().defaultNames).includes(draft.name);
          draft.kind = chip.dataset.kind;
          if (draft.kind === OWN_KIND) draft.emoji ??= DEFAULT_EMOJI;
          if (wasDefault) draft.name = text().defaultNames[draft.kind];
          vibrate('select');
          controller.render();
        };
      }
      for (const pick of element.querySelectorAll('[data-emoji]')) {
        pick.onclick = () => {
          draft.emoji = pick.dataset.emoji;
          vibrate('select');
          controller.render();
        };
      }
      const typed = element.querySelector('[data-field=emoji]');
      if (typed) {
        typed.oninput = () => {
          const chosen = lastEmojiIn(typed.value);
          if (chosen) draft.emoji = chosen;
          typed.value = chosen ?? '';
          for (const pick of element.querySelectorAll('[data-emoji]')) pick.setAttribute('aria-pressed', pick.dataset.emoji === draft.emoji);
          element.querySelector(`[data-kind=${OWN_KIND}] .emoji`).textContent = draft.emoji;
        };
      }
      element.querySelector('[data-yearly]').onclick = () => { draft.yearly = !draft.yearly; controller.render(); };
      element.querySelector('[data-save]').onclick = save;
      const remove = element.querySelector('[data-delete]');
      if (remove) {
        remove.onclick = () => {
          saveDays(savedDays().filter((day) => day.id !== draft.id));
          controller.discardAndClose();
          showToast(text().deleted);
        };
      }
    },
  });
}

function cycleEvents() {
  const { current, periods, predictions, layout, pregnancy, phasesApply, cyclesVary } = state.analysis;
  if (!current || pregnancy) return [];
  const daysOfPms = layout.cycleLength - layout.phases.premenstrual[0] + 1;
  return predictions.flatMap((prediction, index) => {
    const cycle = periods.length + index;
    const pmsStart = addDays(prediction.start, -daysOfPms);
    const events = [{ uid: `period-${cycle}@watchout`, date: prediction.start, title: copy.calendarExport.periodTitle, description: copy.calendarExport.periodText(prediction.margin), alarms: ['-PT15H', 'PT9H'] }];
    if (phasesApply && !cyclesVary && pmsStart > today()) events.unshift({ uid: `pms-${cycle}@watchout`, date: pmsStart, title: copy.calendarExport.pmsTitle, description: copy.calendarExport.pmsText, alarms: ['-PT15H', 'PT9H'] });
    return events;
  });
}

function importantDayEvents() {
  return savedDays().flatMap((day) => {
    const next = nextOccurrence(day, today());
    if (!next) return [];
    const reminders = reminderDates(next)
      .filter(({ date }) => day.yearly || date >= today())
      .map(({ before, date }) => ({
        uid: `${day.id}-${before}@watchout`,
        date,
        yearly: day.yearly,
        title: copy.calendarExport.reminderTitle(day.name, before),
        description: copy.calendarExport.reminderText(before),
      }));
    return [...reminders, { uid: `${day.id}@watchout`, date: day.date, yearly: day.yearly, title: copy.calendarExport.dayTitle(emojiOf(day), day.name), alarms: ['-PT15H', 'PT9H'] }];
  });
}

// Offered once her second period is in, and again when the dates already added start to run out.
function calendarOffer() {
  const lastAnswer = recall(LAST_OFFER);
  const isAgain = isIsoDate(lastAnswer);
  const isTooSoon = isAgain ? daysBetween(lastAnswer, today()) < DAYS_UNTIL_OFFERED_AGAIN : lastAnswer === DECLINED;
  if (isTooSoon || !birthControlIsKnown() || state.analysis.periods.length < PERIODS_BEFORE_OFFERING || state.analysis.predictions.length < 2) return [];
  const words = copy.calendarExport;
  return html`<div class="card due-prompt"><p class="headline">${emoji('📅')} ${isAgain ? words.offerAgainTitle : words.offerTitle}</p>
    <p class="foot before-buttons">${isAgain ? words.offerAgainText : words.offerText}</p>
    <div class="btns"><button class="btn btn-secondary btn-sm" type="button" data-act="add-to-calendar">${words.offerYes}</button><button class="btn btn-secondary btn-sm" type="button" data-act="decline-calendar">${words.offerNo}</button></div></div>`;
}

async function addToCalendar() {
  const events = [...cycleEvents(), ...importantDayEvents()];
  if (!events.length) return showToast(copy.calendarExport.nothing);
  const file = new File([calendarFile({ name: 'WATCHOUT!', events })], `watchout-${today()}.ics`, { type: 'text/calendar' });
  const outcome = await saveFile(file, copy.calendarExport.button);
  if (!outcome) return;
  remember(LAST_OFFER, today());
  render({ keepScroll: true });
  showToast(outcome === 'shared' ? copy.calendarExport.shared : copy.calendarExport.downloaded);
}

const dayRows = () => [...soonestFirst(savedDays()).map(dayRow), linkRow({ act: 'add-important-day', emoji: '➕', label: text().add })];

export const importantDays = {
  settings: { importantDays: [] },
  todayRows: upcomingRows,
  todayCards: calendarOffer,
  specialDays: (date) => importantDaysOn(savedDays(), date).map((day) => ({ emoji: emojiOf(day), name: day.name })),
  calendarEnd: () => html`<p class="eyebrow section-title">${text().title}</p><div class="group">${dayRows()}</div>`,
  settingsSections: () => [
    { title: text().title, rows: dayRows(), note: savedDays().length ? text().settingsNote : text().none },
    { title: copy.calendarExport.title, rows: [linkRow({ act: 'add-to-calendar', emoji: '📅', label: copy.calendarExport.button })], note: copy.calendarExport.note },
  ],
  actions: {
    'add-important-day': () => openDayEditor(),
    'edit-important-day': ({ dataset: { id } }) => openDayEditor(savedDays().find((day) => day.id === id)),
    'add-to-calendar': addToCalendar,
    'decline-calendar': () => {
      remember(LAST_OFFER, DECLINED);
      render({ keepScroll: true });
    },
  },
};
