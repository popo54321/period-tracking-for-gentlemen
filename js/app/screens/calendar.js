import { html } from '../../ui/html.js';
import { ICONS } from '../../ui/icons.js';
import { count, dayAndMonth, longDate, monthAndYear } from '../../ui/format.js';
import { showToast } from '../../ui/toast.js';
import { vibrate } from '../../ui/device.js';
import { ignoreClicksFor, onHorizontalSwipe, onLongPress } from '../../ui/gestures.js';
import { datesInMonth, monthOf, shiftMonth, weekdayOffsetFromMonday } from '../../core/dates.js';
import { PHASES } from '../../core/phases.js';
import { isBleeding, LAST_DAY, SPOTTING } from '../../core/periods.js';
import { describeDay } from '../../core/analysis.js';
import { assumedPeriodDays, calendarRange, predictedPeriodDays } from '../../core/period-status.js';
import { anyFeature, content, copy, edition, featureParts } from '../edition.js';
import { state, today } from '../state.js';
import { editDay } from '../day-edits.js';
import { render, switchTab } from '../shell.js';
import { openLogSheet } from '../log-sheet.js';
import { openInfoSheet } from '../../ui/sheet.js';
import { moodById, phaseEmoji, phaseName } from '../phase-view.js';

const DAYS_IN_A_WEEK = 7;
const MOODS_SHOWN_IN_A_DAY = 2;
const SWIPE_DISTANCE = 50;
const IGNORE_CLICKS_AFTER_SWIPE_MS = 350;

const shownMonth = () => (state.view.calendarMonth ??= monthOf(today()));
const sectionParts = (hook, ...args) => edition.logSheet.flatMap((section) => section.calendar?.[hook]?.(...args) ?? []);
const anySection = (hook, ...args) => edition.logSheet.some((section) => section.calendar?.[hook]?.(...args));

const specialDaysOn = (date) => featureParts('specialDays', date).flat();
const specialNames = (date) => specialDaysOn(date).map((day) => `${day.emoji} ${day.name}`).join(' · ');

function flowState(entry, date, { assumed, predicted, isFuture }) {
  const flow = entry?.flow;
  if (flow === SPOTTING) return ['spotting', copy.calendar.states.spotting];
  if (flow) return ['period', flow === LAST_DAY ? copy.calendar.states.lastDay : copy.calendar.states.flow(flow)];
  if (assumed.has(date) && !isFuture) return ['assumed', copy.calendar.states.assumed];
  if (predicted.has(date) && date >= today()) return ['predicted', copy.calendar.states.predicted];
  if (assumed.has(date)) return ['assumed', copy.calendar.states.assumed];
  return [null, ''];
}

function phaseBar(info, previousPhase, nextPhase, isFuture) {
  if (!info.phase) return '';
  const classes = ['pbar'];
  if (previousPhase !== info.phase) classes.push('start');
  if (nextPhase !== info.phase) classes.push('end');
  if (isFuture || info.isPredicted) classes.push('pred');
  return html`<span class="${classes.join(' ')}" data-phase="${info.phase}"></span>`;
}

function dayCell(date, index, days, leadingBlanks, sets) {
  const info = days[index];
  const entry = state.data.logs[date];
  const isFuture = date > today();
  const [kind, stateText] = flowState(entry, date, { ...sets, isFuture });
  const classes = ['cal-cell'];
  if (isFuture) classes.push('future');
  if (date === today()) classes.push('today');
  if (kind) classes.push(kind);
  let description = stateText;
  if (info.isPregnant) {
    classes.push('preg');
    description = description ? `${description}. ${copy.calendar.states.pregnancy}` : copy.calendar.states.pregnancy;
  }
  const moods = (entry?.moods ?? []).map(moodById).filter(Boolean);
  const column = (leadingBlanks + index) % DAYS_IN_A_WEEK;
  const previousPhase = index > 0 && column > 0 ? days[index - 1].phase : null;
  const nextPhase = index < days.length - 1 && column < DAYS_IN_A_WEEK - 1 ? days[index + 1].phase : null;
  const hasDetail = Boolean(entry) && (entry.symptoms.length > 0 || anySection('hasDetail', entry, state.data) || anyFeature('hasDayDetail', date));
  const special = specialDaysOn(date);
  const label = [
    longDate(date),
    ...special.map((day) => day.name),
    description,
    ...(entry ? sectionParts('describe', entry, state.data) : []),
    moods.length ? copy.calendar.moods(moods.map((mood) => mood.label)) : '',
    info.phase ? copy.calendar.phase(phaseName(info.phase), isFuture) : '',
    info.isOvulation ? copy.calendar.ovulation : '',
  ].filter(Boolean).join('. ');
  return html`<button type="button" class="${classes.join(' ')}" data-act="open-day" data-date="${date}" aria-label="${label}">
    <span class="disc">${Number(date.slice(-2))}${info.isOvulation && html`<span class="ov-mark" aria-hidden="true"></span>`}${special.length > 0 && html`<span class="special-mark emoji" aria-hidden="true">${special[0].emoji}</span>`}</span>
    ${moods.length ? html`<span class="cal-mood emoji" aria-hidden="true">${moods.slice(0, MOODS_SHOWN_IN_A_DAY).map((mood) => mood.emoji)}</span>` : hasDetail && html`<span class="sym-dot" aria-hidden="true"></span>`}
    ${entry ? sectionParts('mark', entry, state.data) : ''}
    ${phaseBar(info, previousPhase, nextPhase, isFuture)}</button>`;
}

export function weekdayHeadings() {
  return copy.calendar.weekdays.map(([letter, name]) => html`<div class="cal-wd" aria-hidden="true" title="${name}">${letter}</div>`);
}

const blanks = (amount) => Array.from({ length: amount }, () => html`<div class="cal-cell blank"></div>`);

function subtitle() {
  const { pregnancy, current, predictions, cyclesVary, waitingAfterHormones } = state.analysis;
  if (pregnancy) return pregnancy.isActive ? copy.calendar.pregnancyDay(pregnancy.days) : copy.calendar.waitingAfterPregnancy;
  if (waitingAfterHormones) return copy.pregnancy.waitingShort;
  const next = predictions[0];
  if (current && next && cyclesVary) return copy.calendar.todayInRange(current.day, dayAndMonth(next.earliest), dayAndMonth(next.latest));
  if (current?.daysLate) return copy.calendar.todayLate(current.day, count(current.daysLate, 'day'));
  if (current && next?.isAnyDayNow) return copy.calendar.todayAnyDay(current.day);
  if (current) return copy.calendar.today(current.day, next && dayAndMonth(next.start));
  return copy.calendar.noPeriods;
}

function legend() {
  const showsPhases = state.analysis.phasesApply && !state.analysis.cyclesVary;
  return html`<div class="legend" aria-label="${copy.calendar.legend}">
    ${showsPhases && html`<div class="legend-row"><b>${copy.calendar.phasesKey}</b>${PHASES.map((phase) => html`<span><i class="lg-bar" data-phase="${phase}"></i>${copy.calendar.legendPrefix[phase] ?? ''}${phaseName(phase)}</span>`)}</div>`}
    <div class="legend-row"><b>${copy.calendar.daysKey}</b><span><i class="lg-solid"></i>${copy.calendar.logged}</span><span><i class="lg-pale"></i>${copy.calendar.assumedKey}</span><span><i class="lg-dash"></i>${copy.calendar.predicted}</span>${showsPhases && html`<span><i class="lg-ov"></i>${copy.calendar.ovulationKey}</span>`}${state.analysis.pregnancies.length > 0 && html`<span><i class="lg-preg"></i>${copy.calendar.pregnancyKey}</span>`}${sectionParts('legend', state.data)}</div>
  </div>`;
}

function calendarBody({ slide }) {
  const month = shownMonth();
  const dates = datesInMonth(month);
  const leadingBlanks = weekdayOffsetFromMonday(month);
  const days = dates.map((date) => describeDay(date, state.analysis));
  const sets = { assumed: assumedPeriodDays(state.analysis, state.data.logs), predicted: predictedPeriodDays(state.analysis) };
  const range = calendarRange(state.data.logs, today());
  const slideClass = slide ? (slide > 0 ? ' slide-l' : ' slide-r') : '';
  return html`<header class="screen-head"><h1 class="title1">${monthAndYear(month)}</h1></header>
    <p class="sub cal-sub">${subtitle()}</p>
    ${(state.view.calendarHint || !state.analysis.hasData) && html`<div class="banner">${copy.calendar.hint}</div>`}
    <div class="cal-grid${slideClass}" id="cal-grid">${weekdayHeadings()}${blanks(leadingBlanks)}${dates.map((date, index) => dayCell(date, index, days, leadingBlanks, sets))}</div>
    ${legend()}
    ${featureParts('calendarEnd')}
    <div class="cal-nav">
      <button class="icon-btn" type="button" data-act="previous-month" aria-label="${copy.calendar.previousMonth}"${month <= range.first ? html` disabled` : ''}>${ICONS.previous}</button>
      ${month === monthOf(today()) ? html`<span class="spacer"></span>` : html`<button class="btn btn-secondary" type="button" data-act="this-month">${copy.calendar.backToToday}</button>`}
      <button class="icon-btn" type="button" data-act="next-month" aria-label="${copy.calendar.nextMonth}"${month >= range.last ? html` disabled` : ''}>${ICONS.next}</button>
    </div>`;
}

function changeMonth(step) {
  const range = calendarRange(state.data.logs, today());
  const next = shiftMonth(shownMonth(), step);
  if (next < range.first || next > range.last) return;
  state.view.calendarMonth = next;
  vibrate('select');
  render({ slide: step });
}

function togglePeriodStart(date) {
  const hadPeriod = isBleeding(state.data.logs[date]?.flow);
  editDay(date, (entry) => { entry.flow = hadPeriod ? null : 'unknown'; }, {
    message: hadPeriod ? copy.calendar.periodRemoved(dayAndMonth(date)) : copy.calendar.periodAdded(dayAndMonth(date)),
  });
}

export function openCalendarToAddPeriods() {
  state.view.calendarHint = true;
  state.view.calendarMonth = monthOf(today());
  switchTab('calendar');
}

export const calendarScreen = {
  render: calendarBody,
  afterRender(screen) {
    const grid = screen.querySelector('#cal-grid');
    onHorizontalSwipe(grid, SWIPE_DISTANCE, (direction) => {
      ignoreClicksFor(IGNORE_CLICKS_AFTER_SWIPE_MS);
      changeMonth(direction);
    });
    onLongPress(grid, '.cal-cell[data-date]:not(.future)', (cell) => {
      togglePeriodStart(cell.dataset.date);
    });
  },
};

function openFutureDay(date, phase) {
  const ideas = content.dateIdeas?.[phase] ?? [];
  const special = specialNames(date);
  openInfoSheet(longDate(date), html`${special && html`<p><b>${special}</b></p>`}<p class="sub">${copy.calendar.futurePredicted(`${phaseEmoji(phase)} ${phaseName(phase)}`)}</p>
    <h3>${copy.calendar.futureVerdict}</h3><p>${content.verdicts[phase]}</p>
    <h3>${copy.calendar.futureTip}</h3><p>${content.outlook[phase].tip}</p>
    ${ideas.length > 0 && html`<h3>${copy.calendar.futureIdeas}</h3><ul>${ideas.map((idea) => html`<li>${idea}</li>`)}</ul>`}`);
}

export const calendarActions = {
  'open-day': ({ dataset: { date } }) => {
    if (date > today()) {
      const { phase } = describeDay(date, state.analysis);
      if (phase && content.verdicts?.[phase]) openFutureDay(date, phase);
      else showToast(specialNames(date) || copy.calendar.futureDay(phase && `${phaseEmoji(phase)} ${phaseName(phase)}`));
      return;
    }
    openLogSheet(date, state.view.calendarHint || !state.analysis.hasData ? { flow: 'unknown' } : {});
  },
  'previous-month': () => changeMonth(-1),
  'next-month': () => changeMonth(1),
  'this-month': () => {
    const shown = shownMonth();
    const current = monthOf(today());
    state.view.calendarMonth = current;
    render({ slide: current > shown ? 1 : -1 });
  },
  'show-in-calendar': ({ dataset: { date } }) => {
    state.view.calendarMonth = monthOf(date);
    switchTab('calendar');
  },
};
