import { html } from '../../ui/html.js';
import { ICONS } from '../../ui/icons.js';
import { demoRing } from '../../ui/ring.js';
import { longDate, monthAndYear } from '../../ui/format.js';
import { datesInMonth, monthOf, shiftMonth, weekdayOffsetFromMonday } from '../../core/dates.js';
import { copy, featureParts } from '../edition.js';
import { state, store, today } from '../state.js';
import { render } from '../shell.js';
import { editDay } from '../day-edits.js';
import { wordmark } from '../phase-view.js';
import { weekdayHeadings } from './calendar.js';

const DEMO_RING_SIZE = 160;

const welcomeStep = {
  render: () => html`<div class="grow">
      <div class="center mt-8">${demoRing(DEMO_RING_SIZE)}</div>
      <div class="center mt-16">${wordmark(true)}</div>
      <p class="sub center mt-4">${copy.onboarding.tagline}</p>
      <div class="feat">${copy.onboarding.features.map(([symbol, text]) => html`<div><span class="emoji">${symbol}</span><span>${text}</span></div>`)}</div>
      <p class="foot">${copy.onboarding.private}</p>
    </div>
    <div class="actions"><button class="btn btn-primary" type="button" data-act="onboarding-next">${copy.onboarding.start}</button>
      <button class="btn-text center" type="button" data-act="finish-onboarding">${copy.onboarding.skip}</button></div>`,
};

function miniCalendar(month) {
  const starts = new Set(state.analysis.periods.map((period) => period.start));
  const blanks = Array.from({ length: weekdayOffsetFromMonday(month) }, () => html`<div class="cal-cell blank"></div>`);
  const days = datesInMonth(month).map((date) => {
    const isFuture = date > today();
    const isStart = starts.has(date);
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

const steps = () => [welcomeStep, firstPeriodStep, ...featureParts('onboardingSteps')];

export function finishOnboarding() {
  state.data.onboarded = true;
  store.save(state.data);
  state.view.tab = 'today';
  render();
}

export const onboardingScreen = {
  render() {
    const all = steps();
    const current = state.view.onboardingStep;
    return html`<div class="onb"><div class="onb-dots" aria-label="${copy.onboarding.progress(current + 1, all.length)}">${all.map((_, index) => html`<i class="${index === current ? 'on' : ''}"></i>`)}</div>${all[current].render({ isLast: current === all.length - 1 })}</div>`;
  },
};

export const onboardingActions = {
  'onboarding-next': () => {
    state.view.onboardingStep += 1;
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
    const isStart = state.analysis.periods.some((period) => period.start === date);
    editDay(date, (entry) => { entry.flow = isStart ? null : 'unknown'; }, { vibration: 'select' });
  },
};
