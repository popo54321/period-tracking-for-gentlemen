import { html } from '../../ui/html.js';
import { confirmAction } from '../../ui/dialog.js';
import { openSheet } from '../../ui/sheet.js';
import { showToast } from '../../ui/toast.js';
import { vibrate } from '../../ui/device.js';
import { shortDate } from '../../ui/format.js';
import { daysBetween } from '../../core/dates.js';
import { isBleeding, LAST_DAY, SPOTTING } from '../../core/periods.js';
import { linkRow, settingsGroup, valueRow } from '../../app/settings-rows.js';
import { replaceData, state, store, today } from '../../app/state.js';
import { render } from '../../app/shell.js';
import { applyTheme } from '../../app/theme.js';
import { catchUp } from '../../app/keep-current.js';
import { emoji, moodById } from '../../app/phase-view.js';
import { CodeNotFound, collect, currentLink, endLink, finishEnding, linkWithCode } from '../../link/receiver.js';
import { readCode } from '../../link/parcel.js';
import { herPhoneLog } from '../her-phone-log.js';
import * as content from '../content.js';
import { copy } from '../copy.js';

const LOOK_FOR_NEWS_MS = 15_000;
const HER_LATEST_STAYS_NEWS_FOR_DAYS = 7;

const isLinked = () => Boolean(currentLink()) || herPhoneLog.isLinked();
const byId = (list, ids = []) => ids.map((id) => list.find((item) => item.id === id)).filter(Boolean);

function flowLabel(flow) {
  if (!flow) return null;
  if (flow === SPOTTING) return copy.log.flowOptions.spotting;
  if (flow === LAST_DAY) return copy.log.flowOptions.lastDay;
  return isBleeding(flow) ? copy.log.flowOptions.period : null;
}

function timeOf(isoTime) {
  const time = new Date(isoTime);
  const day = `${time.getFullYear()}-${String(time.getMonth() + 1).padStart(2, '0')}-${String(time.getDate()).padStart(2, '0')}`;
  const clock = `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
  return `${day === today() ? copy.herPhone.updatedToday : shortDate(day)}, ${clock}`;
}

function keepHerLog(contents) {
  const log = store.readOtherAppsLog(JSON.stringify(contents));
  if (!log) throw new Error('Not a My Cycle log');
  try {
    herPhoneLog.keep({ ...log, sentAt: contents.sentAt });
  } catch (error) {
    showToast(copy.herPhone.storageFull, { isUrgent: true });
    throw error;
  }
}

async function lookForNews({ quietly = false } = {}) {
  if (!currentLink() || (document.hidden && !quietly)) return;
  try {
    if (!await collect(keepHerLog)) return;
    catchUp();
    if (!quietly && !currentLink()?.endedByHer && !state.view.covered) showToast(copy.herPhone.newFromHer);
  } catch { /* Offline, or the relay is busy. It looks again soon. */ }
}

function openLinkSheet() {
  let typed = '';
  let problem = null;
  let isBusy = false;
  const sheet = openSheet({
    title: copy.herPhone.sheetTitle,
    body: () => html`<ol class="link-steps">${copy.herPhone.steps.map((step) => html`<li>${step}</li>`)}</ol>
      <label class="link-code">${copy.herPhone.codeLabel}<input type="text" data-code value="${typed}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></label>
      <p class="helper" role="status">${problem ? html`<b>${problem}</b>` : copy.herPhone.codeHint}</p>`,
    footer: () => html`<button class="btn btn-primary" type="button" data-connect${isBusy ? html` disabled` : ''}>${isBusy ? copy.herPhone.connecting : copy.herPhone.connect}</button>`,
    onRender(element) {
      const field = element.querySelector('[data-code]');
      field.oninput = () => {
        typed = field.value;
        element.querySelector('[role=status]').textContent = copy.herPhone.codeHint;
      };
      field.onkeydown = (event) => event.key === 'Enter' && connect();
      element.querySelector('[data-connect]').onclick = connect;
    },
  });
  const show = (message, busy = false) => {
    problem = message;
    isBusy = busy;
    sheet.render();
  };
  async function connect() {
    if (isBusy) return;
    if (!readCode(typed)) {
      show(copy.herPhone.codeIncomplete);
      return;
    }
    show(null, true);
    try {
      await linkWithCode(typed);
    } catch (error) {
      show(error instanceof CodeNotFound ? copy.herPhone.codeNotFound : copy.herPhone.offline);
      return;
    }
    await lookForNews({ quietly: true });
    vibrate('confirm');
    sheet.discardAndClose();
    showLog();
    showToast(herPhoneLog.isLinked() ? copy.herPhone.done : copy.herPhone.doneWithoutLog);
  }
}

function showLog() {
  replaceData(store.load());
  applyTheme();
  render({ keepScroll: true });
}

// Keeping her days makes them his to edit. Removing them brings back what he had logged underneath.
function unlink({ keepsHerDays }) {
  const merged = { ...structuredClone(state.data), settings: { ...state.data.settings, herAnswers: herPhoneLog.facts() ?? {} } };
  if (keepsHerDays && !store.keepWhatShows(merged)) return;
  endLink();
  herPhoneLog.forget();
  showLog();
  showToast(copy.herPhone.unlinked);
}

function askToUnlink() {
  if (!herPhoneLog.isLinked()) {
    unlink({ keepsHerDays: false });
    return;
  }
  confirmAction({
    title: copy.herPhone.unlinkTitle,
    message: copy.herPhone.unlinkMessage,
    confirmLabel: copy.herPhone.keepHerDays,
    tone: 'primary',
    alternative: { label: copy.herPhone.removeHerDays, tone: 'danger', onSelect: () => unlink({ keepsHerDays: false }) },
    onConfirm: () => unlink({ keepsHerDays: true }),
  });
}

function settingsSection() {
  const { title } = copy.herPhone;
  if (!isLinked()) return { title, rows: [linkRow({ act: 'link-her-phone', emoji: '🔗', label: copy.herPhone.link })], note: copy.herPhone.linkNote };
  const hasEnded = currentLink()?.endedByHer;
  const sentAt = herPhoneLog.sentAt();
  return {
    title,
    rows: [
      valueRow({ label: hasEnded ? copy.herPhone.ended : copy.herPhone.linked, value: hasEnded ? '' : '✓' }),
      valueRow({ label: sentAt ? copy.herPhone.lastUpdate : copy.herPhone.waiting, value: sentAt ? timeOf(sentAt) : '' }),
      linkRow({ act: 'unlink-her-phone', label: copy.herPhone.unlink }),
    ],
    note: hasEnded ? copy.herPhone.endedNote : copy.herPhone.linkedNote,
  };
}

const labelsOf = (entry) => [flowLabel(entry.flow), ...entry.moods.map(moodById).filter(Boolean).map(({ label }) => label), ...byId(content.symptoms, entry.symptoms).map(({ label }) => label)].filter(Boolean);

function herLatest() {
  const date = herPhoneLog.latestDay();
  if (!date || !state.data.logs[date] || daysBetween(date, today()) > HER_LATEST_STAYS_NEWS_FOR_DAYS) return [];
  return html`<button class="card tappable" type="button" data-act="open-log" data-date="${date}">
    <p class="eyebrow">${emoji('🔒')} ${copy.herPhone.latest(date === today() ? copy.herPhone.today : shortDate(date))}</p>
    <p class="m-0">${labelsOf(state.data.logs[date]).join(', ')}\u00a0<span class="chev">›</span></p></button>`;
}

const tags = (title, items) => items.length > 0 && html`<div class="section"><p class="eyebrow">${title}</p>
  <div class="chips">${items.map(({ emoji: symbol, label }) => html`<span class="chip locked">${symbol && emoji(symbol)}${label}</span>`)}</div></div>`;

function lockedDay(date) {
  const entry = herPhoneLog.day(date);
  const flow = flowLabel(entry.flow);
  return html`<div class="locked-note"><b>${emoji('🔒')} ${copy.herPhone.lockedTitle}</b><br>${copy.herPhone.lockedNote}</div>
    ${tags(copy.log.period, [{ emoji: flow && '🩸', label: flow ?? copy.log.flowOptions.none }])}
    ${tags(copy.log.mood, entry.moods.map(moodById).filter(Boolean))}
    ${tags(copy.log.symptoms, byId(content.symptoms, entry.symptoms))}
    ${tags(copy.log.cravings, byId(content.cravings, entry.cravings))}`;
}

function pregnancySettings(records) {
  if (!herPhoneLog.isLinked()) return [];
  const isOn = records.some((record) => !record.end);
  return settingsGroup({
    title: copy.pregnancy.mode,
    rows: [valueRow({ label: copy.herPhone.fromHerPhone, value: isOn ? copy.herPhone.pregnancyOn : copy.herPhone.pregnancyOff })],
    note: copy.herPhone.pregnancyNote,
  });
}

export const herPhone = {
  settingsSections: settingsSection,
  todayCards: herLatest,
  emptyTodayButtons: () => (isLinked() ? [] : html`<button class="btn-text center" type="button" data-act="link-her-phone">${copy.herPhone.link}</button>`),
  locksDay: (date) => herPhoneLog.hasDay(date),
  lockedDay,
  pregnancySettings,
  beforeErase: () => { endLink(); },
  install() {
    finishEnding();
    lookForNews();
    setInterval(lookForNews, LOOK_FOR_NEWS_MS);
    for (const event of ['online', 'pageshow']) addEventListener(event, () => lookForNews());
    document.addEventListener('visibilitychange', () => lookForNews());
  },
  actions: { 'link-her-phone': openLinkSheet, 'unlink-her-phone': askToUnlink },
};
