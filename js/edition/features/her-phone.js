import { html } from '../../ui/html.js';
import { confirmAction } from '../../ui/dialog.js';
import { openSheet } from '../../ui/sheet.js';
import { showToast } from '../../ui/toast.js';
import { vibrate } from '../../ui/device.js';
import { shortDate } from '../../ui/format.js';
import { daysBetween } from '../../core/dates.js';
import { linkRow, settingsGroup, valueRow } from '../../app/settings-rows.js';
import { replaceData, state, store, today } from '../../app/state.js';
import { render } from '../../app/shell.js';
import { applyTheme } from '../../app/theme.js';
import { catchUp } from '../../app/keep-current.js';
import { emoji } from '../../app/phase-view.js';
import { CodeNotFound, collect, currentLink, endLink, finishEnding, linkWithCode } from '../../link/receiver.js';
import { readCode } from '../../link/parcel.js';
import { herPhoneLog } from '../her-phone-log.js';
import { detailsFrom } from '../her-details.js';
import { daySummary, everythingRow, lockedDay } from './her-details.js';
import { copy } from '../copy.js';

const LOOK_FOR_NEWS_MS = 15_000;
const HER_LATEST_STAYS_NEWS_FOR_DAYS = 7;

const isLinked = () => Boolean(currentLink()) || herPhoneLog.isLinked();
function timeOf(isoTime) {
  const time = new Date(isoTime);
  const day = `${time.getFullYear()}-${String(time.getMonth() + 1).padStart(2, '0')}-${String(time.getDate()).padStart(2, '0')}`;
  const clock = `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
  return `${day === today() ? copy.herPhone.updatedToday : shortDate(day)}, ${clock}`;
}

// Her phone sends the log again each time My Cycle opens, so the same log is no news.
let isNews = false;

function keepHerLog(contents) {
  const log = store.readOtherAppsLog(JSON.stringify(contents));
  if (!log) throw new Error('Not a My Cycle log');
  try {
    isNews = herPhoneLog.keep({ ...log, details: detailsFrom(contents), sentAt: contents.sentAt });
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
    if (isNews && !quietly && !currentLink()?.endedByHer && !state.view.covered) showToast(copy.herPhone.newFromHer);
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
      ...everythingRow(),
      linkRow({ act: 'unlink-her-phone', label: copy.herPhone.unlink }),
    ],
    note: hasEnded ? copy.herPhone.endedNote : copy.herPhone.linkedNote,
  };
}

function herLatest() {
  const date = herPhoneLog.latestDay();
  if (!date || !state.data.logs[date] || daysBetween(date, today()) > HER_LATEST_STAYS_NEWS_FOR_DAYS) return [];
  return html`<button class="card tappable" type="button" data-act="open-log" data-date="${date}">
    <p class="eyebrow">${emoji('🔒')} ${copy.herPhone.latest(date === today() ? copy.herPhone.today : shortDate(date))} <span class="chev">›</span></p>
    ${daySummary(date)}</button>`;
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
  pregnancyCards: herLatest,
  emptyTodayButtons: () => (isLinked() ? [] : html`<button class="btn-text center" type="button" data-act="link-her-phone">${copy.herPhone.link}</button>`),
  laysHersOver: () => herPhoneLog.isLinked(),
  locksDay: (date) => herPhoneLog.hasDay(date),
  lockedDay,
  herChoices: (date) => herPhoneLog.choicesOn(date) ?? [],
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
