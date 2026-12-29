import { html } from '../../ui/html.js';
import { ICONS } from '../../ui/icons.js';
import { isAndroidApp } from '../../ui/android.js';
import { demoRing } from '../../ui/ring.js';
import { longDate, monthAndYear } from '../../ui/format.js';
import { SHORTEST_REAL_CYCLE } from '../../core/cycles.js';
import { ignoreClicksFor } from '../../ui/gestures.js';
import { datesInMonth, daysBetween, monthOf, shiftMonth, weekdayOffsetFromMonday } from '../../core/dates.js';
import { isBleeding } from '../../core/periods.js';
import { copy, featureParts } from '../edition.js';
import { state, store, today } from '../state.js';
import { render } from '../shell.js';
import { editDay } from '../day-edits.js';
import { wordmark } from '../phase-view.js';
import { watchBackupPicker } from '../backup.js';
import { weekdayHeadings } from './calendar.js';

const AFTER_SETUP_MS = 400;
const DEMO_RING_SIZE = 160;

// The Android app can't see what the browser saved, so someone who used the web app brings it along as a file.
const openBackup = () => isAndroidApp() && html`<p class="foot center mt-12">${copy.onboarding.usedInBrowser}</p>
      <button class="btn-text center" type="button" data-act="import-backup">${copy.onboarding.openBackup}</button>
      <input type="file" id="import-file" accept="application/json,.json" hidden>`;

const welcomeStep = {
  render: () => html`<div class="grow">
      <div class="center mt-8">${demoRing(DEMO_RING_SIZE)}</div>
      <div class="center mt-16">${wordmark(true)}</div>
      <p class="sub center mt-4">${copy.onboarding.tagline}</p>
      <div class="feat">${copy.onboarding.features.map(([symbol, text]) => html`<div><span class="emoji">${symbol}</span><span>${text}</span></div>`)}</div>
      <p class="foot">${copy.onboarding.private}</p>
    </div>
    <div class="actions"><button class="btn btn-primary" type="button" data-act="onboarding-next">${copy.onboarding.start}</button>
      <button class="btn-text center" type="button" data-act="finish-onboarding">${copy.onboarding.skip}</button>
      ${openBackup()}</div>`,
};

const setFlow = (date, flow) => editDay(date, (entry) => { entry.flow = flow; }, { vibration: 'select' });
const hasPeriodOn = (date) => isBleeding(state.data.logs[date]?.flow);

function miniCalendar(month) {
  const blanks = Array.from({ length: weekdayOffsetFromMonday(month) }, () => html`<div class="cal-cell blank"></div>`);
  const days = datesInMonth(month).map((date) => {
    const isFuture = date > today();
    const isStart = hasPeriodOn(date);
    return html`<button type="button" class="cal-cell${isStart ? ' period' : ''}${date === today() ? ' today' : ''}${isFuture ? ' future' : ''}" data-act="onboarding-toggle-start" data-date="${date}"${isFuture ? html` disabled` : ''} aria-pressed="${isStart}" aria-label="${longDate(date)}${isStart ? copy.onboarding.periodStart : ''}"><span class="disc">${Number(date.slice(-2))}</span></button>`;
  });
  return html`<div class="mini-cal-title">${monthAndYear(month)}</div><div class="cal-grid">${weekdayHeadings()}${blanks}${days}</div>`;
}

const firstPeriodStep = {
  render({ isLast }) {
    const month = (state.view.onboardingMonth ??= monthOf(today()));
    const starts = state.analysis.periods.length;
    const onward = isLast ? 'finish-onboarding' : 'onboarding-next';
    return html`<div class="grow">
        <h1 class="title2">${copy.onboarding.whenTitle}</h1>
        <p class="sub mt-4">${copy.onboarding.whenHint}</p>
        <div class="mini-cal">${miniCalendar(month)}</div>
        <div class="onb-nav">
          <button class="icon-btn" type="button" data-act="onboarding-month" data-step="-1" aria-label="${copy.calendar.previousMonth}">${ICONS.previous}</button>
          <span class="count-chip" aria-live="polite">${copy.onboarding.startsAdded(starts)}</span>
          <button class="icon-btn" type="button" data-act="onboarding-month" data-step="1" aria-label="${copy.calendar.nextMonth}"${month >= monthOf(today()) ? html` disabled` : ''}>${ICONS.next}</button>
        </div>
      </div>
      <div class="actions"><button class="btn btn-primary" type="button" data-act="${onward}"${starts ? '' : html` disabled`}>${isLast ? copy.onboarding.done : copy.onboarding.next}</button>
        <button class="btn-text center" type="button" data-act="${onward}">${copy.onboarding.later}</button></div>`;
  },
};

// The other app may already have logged her periods here, and setup must not change those.
const steps = () => [welcomeStep, ...(state.view.onboardingFoundALog ? [] : [firstPeriodStep]), ...featureParts('onboardingSteps')];

export function finishOnboarding() {
  state.data.onboarded = true;
  store.save(state.data);
  state.view.tab = 'today';
  render();
  scrollTo(0, 0);
  ignoreClicksFor(AFTER_SETUP_MS);
  if (state.view.onboardingStep) history.go(-state.view.onboardingStep);
}

export const onboardingScreen = {
  afterRender(app) {
    const picker = app.querySelector('#import-file');
    if (picker) watchBackupPicker(picker);
  },
  render() {
    state.view.onboardingFoundALog ??= state.analysis.hasData;
    const all = steps();
    const current = state.view.onboardingStep;
    return html`<div class="onb"><div class="onb-dots" aria-label="${copy.onboarding.progress(current + 1, all.length)}">${all.map((_, index) => html`<i class="${index === current ? 'on' : ''}"></i>`)}</div>${all[current].render({ isLast: current === all.length - 1 })}</div>`;
  },
};

export function followSetupSteps() {
  addEventListener('popstate', ({ state: entry }) => {
    const step = entry?.setupStep ?? 0;
    if (state.data.onboarded || entry?.layerDepth || step >= state.view.onboardingStep) return;
    state.view.onboardingStep = step;
    render();
  });
}

export const onboardingActions = {
  'onboarding-next': () => {
    state.view.onboardingStep += 1;
    history.pushState({ layerDepth: 0, setupStep: state.view.onboardingStep }, '');
    render();
    scrollTo(0, 0);
  },
  'finish-onboarding': () => finishOnboarding(),
  'onboarding-month': ({ dataset: { step } }) => {
    const next = shiftMonth(state.view.onboardingMonth, Number(step));
    if (next > monthOf(today())) return;
    state.view.onboardingMonth = next;
    render();
  },
  'onboarding-toggle-start': ({ dataset: { date } }) => {
    if (hasPeriodOn(date)) {
      setFlow(date, null);
      return;
    }
    // Two starts this close can't both be right, so a second tap corrects the first.
    Object.keys(state.data.logs).filter((other) => hasPeriodOn(other) && Math.abs(daysBetween(other, date)) < SHORTEST_REAL_CYCLE).forEach((other) => setFlow(other, null));
    setFlow(date, 'unknown');
  },
};
