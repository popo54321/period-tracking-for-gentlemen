import { html } from '../ui/html.js';
import { dayAndMonth } from '../ui/format.js';
import { showToast } from '../ui/toast.js';
import { vibrate } from '../ui/device.js';
import { daysBetween } from '../core/dates.js';
import { BLEED_ANSWER } from '../core/set-aside.js';
import { copy } from './edition.js';
import { state, store, today } from './state.js';
import { render } from './shell.js';
import { isLockedDay, prepareUndo } from './day-edits.js';
import { emoji } from './phase-view.js';

const DAYS_A_BLEED_STAYS_NEWS = 14;

const latestSetAside = () => state.analysis.setAside.findLast(({ start, end, reason }) =>
  reason !== 'pregnancy' && !isLockedDay(start) && !state.data.bleedNotes[start] && daysBetween(end, today()) <= DAYS_A_BLEED_STAYS_NEWS);

export function bleedQuestionCard() {
  const bleed = latestSetAside();
  if (!bleed) return '';
  const { title, body } = copy.bleeds[bleed.asks ? 'asks' : 'explains'][bleed.reason];
  const answer = (value, label) => html`<button class="btn btn-secondary btn-sm" type="button" data-act="answer-bleed" data-start="${bleed.start}" data-answer="${value}">${label}</button>`;
  return html`<div class="card"><p class="headline m-0">${emoji('🩸')} ${title}</p>
    <p class="sub mt-4">${body(dayAndMonth(bleed.start))}</p>
    <div class="bleed-answers">${answer(BLEED_ANSWER.period, copy.bleeds.isPeriod)}${bleed.asks && answer(BLEED_ANSWER.notAPeriod, copy.bleeds.isNotPeriod)}</div></div>`;
}

export const bleedActions = {
  'answer-bleed': ({ dataset: { start, answer } }) => {
    const undo = prepareUndo();
    state.data.bleedNotes[start] = answer;
    store.save(state.data);
    vibrate('confirm');
    render({ keepScroll: true });
    showToast(answer === BLEED_ANSWER.period ? copy.bleeds.countedToast : copy.bleeds.notCountedToast, { undo });
  },
};
