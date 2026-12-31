import { html } from '../../ui/html.js';
import { chancePercent, count, dayAndMonth, percent, shortDate } from '../../ui/format.js';
import { showToast } from '../../ui/toast.js';
import { vibrate } from '../../ui/device.js';
import { addDays, daysBetween } from '../../core/dates.js';
import { PHASES } from '../../core/phases.js';
import { CYCLE_NOTE } from '../../core/cycles.js';
import { fertileWindow } from '../../core/fertility.js';
import { needsAnswer } from '../../core/assessment.js';
import { anyFeature, copy, featureParts } from '../edition.js';
import { state, store, today } from '../state.js';
import { render } from '../shell.js';
import { isLockedDay, prepareUndo } from '../day-edits.js';
import { bleedQuestionCard } from '../bleed-question.js';
import { noDateReason, testAdvice } from '../late-period.js';
import { cravingById, emoji, hiddenEmoji, moodById, phaseLabel } from '../phase-view.js';

const WARNINGS_SHOWN_AT_FIRST = 2;
const LATER_PERIODS_SHOWN = 2;
const HISTORY_SHOWN_AT_FIRST = 5;
const CYCLES_TO_UNLOCK_PATTERN = 3;
const LONG_CYCLE_FROM = 45;

const relativeDays = (date) => copy.common.inDays(daysBetween(today(), date));

function nextPeriodCard() {
  const { predictions, confidence, cyclesVary, phasesApply } = state.analysis;
  const next = predictions[0];
  const advice = testAdvice();
  if (!next) {
    return html`<div class="card"><p class="eyebrow">${copy.insights.nextPeriod}</p><p class="m-0">${noDateReason()}</p>${advice && html`<p class="foot mt-8">${advice}</p>`}</div>`;
  }
  const isRange = cyclesVary || next.isAnyDayNow;
  const heading = cyclesVary ? copy.insights.laterRange(dayAndMonth(next.earliest), dayAndMonth(next.latest)) : next.isAnyDayNow ? copy.insights.anyDayNow : shortDate(next.start);
  return html`<div class="card hero">
    <p class="eyebrow">${copy.insights.nextPeriod}</p>
    <p class="hero-date${isRange ? ' range' : ''}">${heading}</p>
    ${next.isAnyDayNow && !cyclesVary && html`<p class="sub mt-4">${copy.insights.mostLikelyBy(dayAndMonth(next.latest))}</p>`}
    ${!isRange && html`<p class="sub mt-4">${copy.insights.likelyBetween(relativeDays(next.start), dayAndMonth(next.earliest), dayAndMonth(next.latest))}</p>`}
    <hr class="hairline">
    ${phasesApply
      ? html`<div class="conf">${copy.confidence.title(copy.confidence.levels[confidence.level])}</div>
    <p class="foot mt-4 muted">${copy.confidence.reasons[confidence.reason](confidence)}</p>`
      : html`<p class="foot m-0 muted">${copy.insights.bleedNote}</p>`}
    ${advice && html`<p class="foot mt-8">${advice}</p>`}
    <div class="card-link-end"><button class="btn-text" type="button" data-act="explain-predictions">${copy.insights.howItWorks}</button></div>
  </div>`;
}

function laterPeriods() {
  const later = state.analysis.predictions.slice(1, 1 + LATER_PERIODS_SHOWN);
  if (!later.length || state.analysis.cyclesVary) return '';
  return html`<p class="eyebrow section-title follows-card">${copy.insights.then}</p><div class="card list-card">${later.map((prediction) => html`<div class="list-row"><span>${emoji('🩸')} ${shortDate(prediction.start)}</span><span class="r">${copy.insights.laterRange(dayAndMonth(prediction.earliest), dayAndMonth(prediction.latest))}</span></div>`)}</div>`;
}

function warningCard(warning) {
  const text = copy.warnings[warning.kind];
  return html`<div class="card warn-card${warning.level === 'info' ? ' info' : ''}">
    <h3>${hiddenEmoji(warning.level === 'warn' ? '⚠️' : 'ℹ️')}${text.title(warning)}</h3><p>${text.body(warning)}</p>
    ${needsAnswer(warning) && html`<p class="choice-q">${copy.insights.whatHappened}</p><div class="warn-choices">
      <button class="btn btn-secondary btn-sm" type="button" data-act="answer-gap" data-start="${warning.gapStart}" data-note="${CYCLE_NOTE.forgotToLog}">${copy.insights.forgotToLog}</button>
      <button class="btn btn-secondary btn-sm" type="button" data-act="answer-gap" data-start="${warning.gapStart}" data-note="${CYCLE_NOTE.reallyThatLong}">${copy.insights.reallyThatLong}</button></div>`}
    ${warning.date && html`<button class="btn-text mt-4" type="button" data-act="show-in-calendar" data-date="${warning.date}">${copy.insights.checkCalendar}</button>`}
  </div>`;
}

function warningCards() {
  const warnings = state.analysis.warnings;
  const showAll = state.view.showAllWarnings;
  const shown = showAll ? warnings : warnings.slice(0, WARNINGS_SHOWN_AT_FIRST);
  const hidden = warnings.length - shown.length;
  return html`${shown.map(warningCard)}${hidden > 0 && html`<button class="btn-text center" type="button" data-act="show-all-warnings">${copy.insights.moreWarnings(hidden)}</button>`}`;
}

function fertilityCard() {
  const chance = state.analysis.current.pregnancyChance;
  const window = fertileWindow(state.analysis, today());
  return html`<div class="card">
    <p class="eyebrow">${copy.insights.fertility.title}</p>
    <div class="list-row"><span>${copy.insights.fertility.today}</span><span class="level-badge">${copy.chance.levels[chance.level]}${chancePercent(chance)}</span></div>
    ${window && html`<div class="list-row"><span>${window.isNow ? copy.insights.fertility.windowNow : copy.insights.fertility.nextWindow}</span><span class="r">${dayAndMonth(window.start)}–${dayAndMonth(window.end)}</span></div>`}
    <p class="foot mt-8">${copy.insights.fertility.note}</p>
  </div>`;
}

function numbers() {
  const { countedCycles, cycleLength, shortest, longest, periodLength } = state.analysis.stats;
  const stat = (value, label) => html`<div class="stat"><b>${value}</b><span>${label}</span></div>`;
  return html`<p class="eyebrow section-title">${copy.insights.numbers.title}</p><div class="stats">
    ${stat(countedCycles ? copy.insights.numbers.days(Math.round(cycleLength)) : '–', countedCycles ? copy.insights.numbers.averageCycle : copy.insights.numbers.averageCycleNeedsData)}
    ${stat(countedCycles > 1 ? `${shortest}–${longest}` : '–', copy.insights.numbers.shortestToLongest)}
    ${stat(copy.insights.numbers.days(periodLength), copy.insights.numbers.averagePeriod)}
    ${stat(countedCycles, copy.insights.numbers.cyclesLogged)}</div>`;
}

const progressBar = (value, maximum, label) =>
  html`<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${maximum}" aria-valuenow="${value}" aria-label="${label}"><i style="width:${(value / maximum) * 100}%"></i></div>`;

function phaseTimingCard() {
  const { personalShare, premenstrualDays } = state.analysis.timing;
  const share = percent(personalShare);
  const text = share === 0 ? copy.insights.timing.standard : copy.insights.timing.personal(share, premenstrualDays);
  return html`<div class="card"><p class="eyebrow">${copy.insights.timing.title}</p><p class="m-0">${text}</p>${progressBar(share, 100, copy.insights.timing.progress)}</div>`;
}

function patternRow(phase) {
  const forPhase = state.analysis.pattern.phases[phase];
  const top = forPhase.topMoods[0];
  const mood = top && moodById(top.mood);
  const summary = forPhase.hasEnoughMoods && mood
    ? html`${emoji(mood.emoji)} ${copy.insights.pattern.moodShare(mood.label, percent(top.share))}`
    : copy.insights.pattern.notEnough;
  return html`<div class="pat-row"><span>${phaseLabel(phase)}</span><span class="r sub">${summary}</span></div>`;
}

function patternSection() {
  const { pattern } = state.analysis;
  if (!pattern.ready) {
    const cycles = Math.min(CYCLES_TO_UNLOCK_PATTERN, pattern.cyclesWithMoods);
    return html`<div class="card"><p class="m-0">${copy.insights.pattern.locked}</p>
      ${progressBar(cycles, CYCLES_TO_UNLOCK_PATTERN, copy.insights.pattern.progress)}<p class="foot mt-6">${copy.insights.pattern.cyclesSoFar(cycles, CYCLES_TO_UNLOCK_PATTERN)}</p></div>`;
  }
  const premenstrual = pattern.phases.premenstrual;
  const cravings = premenstrual.topCravings.map(cravingById).filter(Boolean).map((craving) => `${craving.emoji} ${craving.label.toLowerCase()}`);
  return html`<div class="card list-card">${PHASES.map(patternRow)}</div>${premenstrual.hasEnoughCravings && html`<p class="foot card-note">${copy.insights.pattern.cravings(cravings.join(', '))}</p>`}${pattern.hardestStretch && html`<p class="foot card-note last">${copy.insights.pattern.hardestStretch(pattern.hardestStretch.fromDaysBefore)}</p>`}`;
}

function cycleRows() {
  const { current, periods, cycles, pregnancy } = state.analysis;
  const latest = periods.at(-1);
  const rows = [];
  if (current) rows.push({ label: copy.insights.history.ongoing(dayAndMonth(latest.start)), detail: copy.insights.history.currentDay(current.day), date: latest.start });
  else if (pregnancy?.isActive) rows.push({ label: copy.insights.history.ongoingPregnancy(dayAndMonth(pregnancy.start)), detail: copy.insights.history.pregnancyDays(count(pregnancy.days, 'day')), date: pregnancy.start });
  else if (latest) rows.push({ label: copy.insights.history.ongoing(dayAndMonth(latest.start)), detail: copy.insights.history.paused, date: latest.start });
  for (const cycle of [...cycles].reverse()) {
    const period = periods.find((candidate) => candidate.start === cycle.start);
    let detail = copy.insights.history.cycle(cycle.length, period?.loggedDays > 1 ? period.length : null, cycle.kind !== 'counted');
    if (cycle.kind === 'pregnancy') detail = copy.insights.history.pregnancyCycle(cycle.length);
    else if (cycle.markedForgotten) detail = copy.insights.history.forgotten(cycle.length);
    else if (cycle.confirmedReal && cycle.length > LONG_CYCLE_FROM) detail = copy.insights.history.irregular(cycle.length);
    const isOdd = cycle.kind !== 'counted' && cycle.kind !== 'pregnancy' && !cycle.markedForgotten && !cycle.confirmedReal;
    rows.push({ label: `${dayAndMonth(cycle.start)} – ${dayAndMonth(addDays(cycle.end, -1))}`, detail, date: cycle.start, isOdd });
  }
  return rows;
}

function cycleHistory() {
  const rows = cycleRows();
  const shown = state.view.showAllHistory ? rows : rows.slice(0, HISTORY_SHOWN_AT_FIRST);
  return html`<p class="eyebrow section-title">${copy.insights.history.title}</p><div class="card rows-card">${shown.map((row) => html`<button class="hist-row${row.isOdd ? ' odd' : ''}" type="button" data-act="show-in-calendar" data-date="${row.date}"><span>${row.label}</span><span class="r">${row.detail} <span class="chev">›</span></span></button>`)}</div>
    ${rows.length > shown.length && html`<button class="btn-text center" type="button" data-act="show-all-history">${copy.insights.history.showAll(rows.length)}</button>`}`;
}

const phasePattern = () => html`<p class="eyebrow section-title">${copy.insights.pattern.title}</p>${patternSection()}${phaseTimingCard()}`;

const learnedSoFar = () => html`${numbers()}${state.analysis.phasesApply && phasePattern()}${cycleHistory()}`;

const showsFertility = () => Boolean(state.analysis.current) && state.analysis.phasesApply && !state.analysis.cyclesVary && !anyFeature('hidesPregnancyChance');

function pregnancyCard(pregnancy) {
  return html`<div class="card hero">
    <p class="eyebrow">🤰 ${copy.pregnancy.mode}</p>
    ${pregnancy.isActive
      ? html`<p class="hero-date">${count(pregnancy.days, 'day')}</p><p class="sub mt-4">${copy.pregnancy.insightsActive(shortDate(pregnancy.start), pregnancy.week)}</p>`
      : html`<p class="hero-date">${copy.pregnancy.waiting}</p><p class="sub mt-4">${copy.pregnancy.insightsEnded(shortDate(pregnancy.end), count(pregnancy.days, 'day'))}</p>`}
    <hr class="hairline"><p class="foot m-0">${copy.pregnancy.historyKept(dayAndMonth(pregnancy.start))}</p>
  </div>`;
}

function body() {
  const { hasData, pregnancy } = state.analysis;
  if (!hasData && !pregnancy) {
    return html`${bleedQuestionCard()}<div class="empty roomy"><span class="big-emoji emoji">🔮</span><h2 class="headline">${copy.insights.emptyTitle}</h2>
      <p class="sub">${copy.insights.emptyHint}</p></div>
      <button class="btn btn-primary" type="button" data-act="add-period-start">${copy.insights.addPeriodStart}</button>`;
  }
  if (pregnancy) return html`${pregnancyCard(pregnancy)}${bleedQuestionCard()}${warningCards()}${featureParts('insightsLog')}${learnedSoFar()}<p class="disclaimer">${copy.common.shortDisclaimer}</p>`;
  return html`${bleedQuestionCard()}${nextPeriodCard()}${laterPeriods()}${warningCards()}${showsFertility() && fertilityCard()}${featureParts('insightsCards')}${featureParts('insightsLog')}${learnedSoFar()}
    <p class="disclaimer">${copy.common.disclaimer}</p>`;
}

export const insightsScreen = {
  render: () => html`<header class="screen-head"><h1 class="title1">${copy.insights.title}</h1></header>${body()}`,
};

export const insightsActions = {
  'answer-gap': ({ dataset: { start, note } }) => {
    if (isLockedDay(start)) {
      showToast(copy.herPhone.gapToast);
      return;
    }
    const undo = prepareUndo();
    state.data.cycleNotes[start] = note;
    store.save(state.data);
    vibrate('confirm');
    render({ keepScroll: true });
    showToast(note === CYCLE_NOTE.forgotToLog ? copy.insights.forgottenToast : copy.insights.realToast, { undo });
  },
  'show-all-warnings': () => {
    state.view.showAllWarnings = true;
    render({ keepScroll: true });
  },
  'show-all-history': () => {
    state.view.showAllHistory = true;
    render({ keepScroll: true });
  },
};
