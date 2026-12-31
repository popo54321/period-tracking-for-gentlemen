import { html } from '../../ui/html.js';
import { emptyRing, cycleRing, pregnancyRing } from '../../ui/ring.js';
import { ringSize } from '../../ui/fit-to-screen.js';
import { count, dayAndMonth, longDate, shortDate, chancePercent, percent } from '../../ui/format.js';
import { afterNextPaint, prefersReducedMotion, vibrate } from '../../ui/device.js';
import { daysBetween } from '../../core/dates.js';
import { nextPhaseChange } from '../../core/phases.js';
import { HARD_MOODS } from '../../core/mood-pattern.js';
import { LAST_DAY } from '../../core/periods.js';
import { isPeriodDue, mayHaveEnded, periodDayToday } from '../../core/period-status.js';
import { content, copy, featureParts, anyFeature } from '../edition.js';
import { state, today } from '../state.js';
import { remember, recall } from '../device-memory.js';
import { installHint } from '../install-hint.js';
import { editDay, isLockedDay, shePutAPeriodOn } from '../day-edits.js';
import { render, switchTab } from '../shell.js';
import { openLogSheet } from '../log-sheet.js';
import { bleedQuestionCard } from '../bleed-question.js';
import { noDateReason, testAdvice } from '../late-period.js';
import { openInfoSheet } from '../../ui/sheet.js';
import { openCalendarToAddPeriods } from './calendar.js';
import { emoji, phaseEmoji, phaseLabel, phaseName, moodById, wordmark } from '../phase-view.js';

const SHOW_EMOJI_ON_RINGS_FROM = 240;
const PAST_ANY_DAY_NOW = 3;
const VERY_LATE_DAYS_PAST_RANGE = 7;

const EASY_MOODS = ['happy', 'affectionate', 'fine'];
const EASY_PHASES = ['follicular', 'ovulation'];

const todaysLog = () => state.data.logs[today()];
const snoozedToday = (name) => recall(name) === today();

function isDueNow() {
  return !isLockedDay(today()) && isPeriodDue(state.analysis, todaysLog()?.flow) && !snoozedToday('dueSnooze');
}

function ringCentre({ caption, number, under, pill = '', pillPhase = null }) {
  return html`<div class="ring-centre"><span class="cap">${caption}</span><span class="ring-num">${number}</span><span class="ring-of">${under}</span>${pill && html`
    <span class="phase-pill"${pillPhase ? html` data-phase="${pillPhase}"` : ''}>${pill}</span>`}</div>`;
}

function loggedSummary(moods) {
  if (!moods.length) return copy.today.logged;
  const emojis = moods.map((mood) => emoji(mood.emoji));
  if (moods.length === 1) return html`${emojis} ${copy.today.loggedMood(moods[0].label)}`;
  return html`<span class="mood-stack">${emojis}</span> ${copy.today.loggedMoods(count(moods.length, 'mood'))}`;
}

function logButton() {
  const log = todaysLog();
  const date = today();
  if (isLockedDay(date)) return html`<button class="btn btn-secondary" type="button" data-act="open-log" data-date="${date}">${emoji('🔒')} ${copy.herPhone.seeToday}</button>`;
  if (log && (log.moods.length || log.flow || log.symptoms.length)) {
    return html`<button class="btn btn-secondary" type="button" data-act="open-log" data-date="${date}">${loggedSummary(log.moods.map(moodById).filter(Boolean))}</button>`;
  }
  return html`<button class="btn btn-primary" type="button" data-act="open-log" data-date="${date}">${emoji('🙂')} ${copy.today.askHowToday}</button>`;
}

function emptyToday() {
  return html`<div class="ring-wrap"><div class="ring ring-static">${emptyRing()}
      ${ringCentre({ caption: copy.common.day, number: '?', under: copy.today.noData })}</div></div>
    <div class="empty">
      <h2 class="headline">${copy.today.emptyTitle}</h2>
      <p class="sub">${copy.today.emptyHint}</p>
    </div>
    <div class="today-cta"><button class="btn btn-primary" type="button" data-act="add-period-start">${emoji('🩸')} ${copy.today.addFirstPeriod}</button>${featureParts('emptyTodayButtons')}</div>`;
}

function activePregnancyToday(pregnancy) {
  const counted = pregnancy.week === null
    ? { caption: copy.common.day, number: pregnancy.days, under: copy.pregnancy.ringDays }
    : { caption: copy.pregnancy.week, number: pregnancy.week, under: copy.pregnancy.ringWeeks(pregnancy.extraDays ? count(pregnancy.extraDays, 'day') : null) };
  return html`<div class="ring-wrap"><div class="ring" role="img" aria-label="${copy.pregnancy.ringLabel(counted.caption, counted.number)}">${pregnancyRing(true)}
      ${ringCentre({ ...counted, pill: html`${emoji('🤰')} ${copy.pregnancy.mode}`, pillPhase: 'pregnancy' })}</div></div>
    <div class="card">
      <p class="eyebrow">${copy.pregnancy.mode}</p>
      <p class="m-0">${copy.pregnancy.onSince(shortDate(pregnancy.start), count(pregnancy.days, 'day'))}</p>
      ${pregnancy.week !== null && html`<p class="foot mt-6">${copy.pregnancy.weekExplained(pregnancy.week, dayAndMonth(pregnancy.lastPeriodStart))}</p>`}
      <hr class="hairline">
      <p class="foot m-0">${copy.pregnancy.pausedOnToday}</p>
    </div>
    ${featureParts('pregnancyCards')}
    <div class="today-cta">${logButton()}</div>`;
}

function waitingAfterPregnancy(pregnancy) {
  return html`<div class="ring-wrap"><div class="ring" role="img" aria-label="${copy.pregnancy.waitingLabel}">${pregnancyRing(false)}
      ${ringCentre({ caption: copy.common.day, number: '?', under: copy.pregnancy.waitingShort })}</div></div>
    ${bleedQuestionCard()}
    <div class="due-prompt"><p class="headline">${emoji('🩸')} ${copy.pregnancy.periodBackQuestion}</p>
      <p class="foot before-buttons">${copy.pregnancy.endedOn(dayAndMonth(pregnancy.end), count(pregnancy.days, 'day'))}</p>
      <div class="btns">${!isLockedDay(today()) && html`<button class="btn btn-period btn-sm" type="button" data-act="period-started-today">${copy.today.yesToday}</button>`}<button class="btn btn-secondary btn-sm" type="button" data-act="add-period-start">${copy.pregnancy.startedEarlier}</button></div></div>
    ${featureParts('pregnancyCards')}
    <div class="today-cta">${logButton()}</div>`;
}

function waitingAfterHormones() {
  return html`<div class="ring-wrap"><div class="ring ring-static">${emptyRing()}
      ${ringCentre({ caption: copy.common.day, number: '?', under: copy.pregnancy.waitingShort })}</div></div>
    ${bleedQuestionCard()}
    <div class="due-prompt"><p class="headline">${emoji('🩸')} ${copy.pregnancy.periodBackQuestion}</p>
      <p class="foot before-buttons">${copy.late.afterHormones}</p>
      <div class="btns">${!isLockedDay(today()) && html`<button class="btn btn-period btn-sm" type="button" data-act="period-started-today">${copy.today.yesToday}</button>`}<button class="btn btn-secondary btn-sm" type="button" data-act="add-period-start">${copy.pregnancy.startedEarlier}</button></div></div>
    ${featureParts('pregnancyCards')}
    <div class="today-cta">${logButton()}</div>`;
}

function dueQuestion({ daysLate }) {
  if (!daysLate) return copy.today.dueQuestion;
  return state.analysis.cyclesVary ? copy.today.pastRangeQuestion : copy.today.lateQuestion(count(daysLate, 'day'));
}

function lateAdvice() {
  const { current } = state.analysis;
  if (current.daysPastRange <= VERY_LATE_DAYS_PAST_RANGE) return testAdvice();
  return current.isBeyondForecast ? `${copy.late.maybeUnlogged} ${copy.today.veryLate}` : copy.today.veryLate;
}

function duePrompt() {
  const { current } = state.analysis;
  const advice = lateAdvice();
  return html`<div class="due-prompt"><p class="headline">${emoji('🩸')} ${dueQuestion(current)}</p>
    <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="period-started-today">${copy.today.yesToday}</button><button class="btn btn-secondary btn-sm" type="button" data-act="not-started-yet">${copy.today.notYet}</button>
    ${current.daysPast > 0 && html`<button class="btn btn-secondary btn-sm full-width" type="button" data-act="add-period-start">${copy.today.startedEarlier}</button>`}</div>
    ${advice && html`<p class="foot">${advice}</p>`}</div>`;
}

function varyingReason() {
  const { isSettling, logsShowIrregular } = state.analysis;
  if (isSettling) return copy.varying.settling;
  return logsShowIrregular ? copy.varying.fromLogs : copy.varying.chosen;
}

function nextPeriodRow(next, daysToPeriod) {
  const { cyclesVary, confidence, phasesApply } = state.analysis;
  if (!next) return html`<div class="crow">${noDateReason()}</div>`;
  if (cyclesVary) return html`<div class="crow">${emoji('🩸')} ${copy.varying.periodRange(dayAndMonth(next.earliest), dayAndMonth(next.latest))}</div>`;
  if (next.isAnyDayNow) return html`<div class="crow">${emoji('🩸')} ${copy.today.anyDayNow(dayAndMonth(next.latest))}</div>`;
  return html`<div class="crow">${emoji('🩸')} ${copy.today.periodExpected(dayAndMonth(next.start), daysToPeriod)}
      ${phasesApply && html`<span class="foot">${copy.today.periodLikely(dayAndMonth(next.earliest), dayAndMonth(next.latest), copy.confidence.levels[confidence.level].toLowerCase())}</span>`}</div>`;
}

function comingUp() {
  const { current, layout, predictions, cyclesVary, phasesApply } = state.analysis;
  const next = predictions[0];
  const rows = [];
  const change = current.daysPast >= 0 || !current.phase ? null : nextPhaseChange(current.day, layout, current.phase);
  const daysToPeriod = next && daysBetween(today(), next.start);
  if (change) {
    const inDays = change.startsOnDay - current.day;
    if (!next || inDays < daysToPeriod) rows.push(html`<div class="crow">${copy.today.phaseSoon(phaseLabel(change.phase), inDays, change.phase)}</div>`);
  }
  if (next) rows.push(goodStretchRow(current.phase, daysToPeriod));
  rows.push(nextPeriodRow(next, daysToPeriod));
  if (!current.mayBeMenopause) {
    const notes = [!phasesApply && copy.birthControl.steadyOutlook, cyclesVary && varyingReason(), phasesApply && lateAdvice()];
    rows.push(...notes.filter(Boolean).map((note) => html`<p class="foot m-0">${note}</p>`));
  }
  const comingRows = html`<p class="eyebrow">${copy.today.comingUp}</p><div class="coming">${rows}</div>`;
  if (shePutAPeriodOn(today()) || !mayHaveEnded(state.analysis, todaysLog()?.flow) || snoozedToday('endSnooze')) return comingRows;
  return html`<div class="due-prompt"><p class="headline">${emoji('🩸')} ${copy.today.stillGoing(periodDayToday(state.analysis))}</p>
      <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="period-ended-today">${copy.today.endedToday}</button><button class="btn btn-secondary btn-sm" type="button" data-act="period-still-on">${copy.today.stillOn}</button></div></div>
    <hr class="hairline">${comingRows}`;
}

function quickAdvice(phase) {
  const { do: dos, avoid } = content.advice[phase];
  return html`<ul class="quick-advice">${dos.slice(0, 2).map((item) => html`<li class="do">${item}</li>`)}${avoid.slice(0, 2).map((item) => html`<li class="avoid">${item}</li>`)}</ul>`;
}

function goodStretchRow(phase, daysToPeriod) {
  if (phase !== 'premenstrual' || state.analysis.current.daysPast >= 0) return '';
  const periodDays = state.analysis.layout.phases.menstrual[1];
  return html`<div class="crow">${emoji('😮‍💨')} ${copy.today.goodStretchBack(daysToPeriod + periodDays)}</div>`;
}

function moodOutlook(phase) {
  const { pattern } = state.analysis;
  const forPhase = pattern.phases[phase];
  const { feeling, tip } = content.outlook[phase];
  const top = pattern.ready && forPhase.hasEnoughMoods && forPhase.topMoods[0];
  const mood = top && moodById(top.mood);
  if (!mood) return `${feeling} ${tip}`;
  const isHard = HARD_MOODS.includes(mood.id);
  const isUnexpected = phase === 'premenstrual' ? EASY_MOODS.includes(mood.id) : isHard && EASY_PHASES.includes(phase);
  const fittingTip = isUnexpected ? copy.today[isHard ? 'hardMoodTip' : 'easyMoodTip'] : tip;
  return html`${copy.today.usualMood(emoji(mood.emoji), mood.label.toLowerCase(), percent(top.share))} ${fittingTip}`;
}

function pregnancyChanceRow() {
  const chance = state.analysis.current.pregnancyChance;
  const note = chance.level === 'unknown' ? `${copy.chance.lateNote} ` : '';
  return html`<div class="preg-row"><span>${copy.chance.today}</span>
      <span class="level-badge">${copy.chance.levels[chance.level]}${chancePercent(chance)}</span></div>
    <p class="foot mt-4">${note}${copy.chance.disclaimer}</p>`;
}

function underDayNumber() {
  const { current, stats, predictions, cyclesVary, phasesApply, range } = state.analysis;
  const periodDay = periodDayToday(state.analysis);
  if (cyclesVary && current.daysLate) return copy.today.pastRange;
  if (current.daysLate) return copy.today.daysLate(count(current.daysLate, 'day'));
  if (periodDay) return copy.today.periodDay(periodDay);
  if (current.mayBeMenopause) return '';
  if (cyclesVary) return copy.today.ofBetween(range.shortest, range.longest);
  if (phasesApply && current.daysPast >= 0) return current.daysPast > PAST_ANY_DAY_NOW ? copy.today.pastMyGuess : copy.today.anyDay;
  return predictions.length > 0 && copy.today.ofAbout(current.length, stats.countedCycles === 0);
}

const moodButton = (phase) => html`<button class="btn-text mood-now" type="button" data-act="in-a-mood" data-phase="${phase}">${emoji('😬')} ${copy.today.inAMood}</button>`;

function trackingWithoutPhases() {
  const due = isDueNow();
  return html`<div class="ring-wrap"><div class="ring ring-static">${emptyRing()}
      ${ringCentre({ caption: copy.common.day, number: state.analysis.current.day, under: underDayNumber(), pill: due && html`${emoji('🩸')} ${copy.today.periodDue}`, pillPhase: 'menstrual' })}</div></div>
    ${bleedQuestionCard()}
    ${featureParts('todayCards')}
    <div class="card outlook">
      ${due ? duePrompt() : comingUp()}
      ${moodButton('')}
      ${featureParts('todayRows', null).map((row) => html`<hr class="hairline">${row}`)}
    </div>
    <div class="today-cta${due ? ' static' : ''}">${logButton()}</div>`;
}

function trackingToday() {
  if (!state.analysis.phasesApply || state.analysis.cyclesVary) return trackingWithoutPhases();
  const { current, predictions } = state.analysis;
  const { phase } = current;
  const due = isDueNow();
  const next = predictions[0];
  const animate = !state.view.ringHasAnimated;
  state.view.ringHasAnimated = true;
  const ring = cycleRing({
    layout: state.analysis.layout,
    day: Math.min(current.day, current.length),
    phase,
    isLate: current.daysPast >= 0,
    animate: animate && !prefersReducedMotion(),
    phaseEmoji: ringSize() >= SHOW_EMOJI_ON_RINGS_FROM ? phaseEmoji : null,
  });
  const extraRows = anyFeature('hidesPregnancyChance') ? featureParts('todayRows', phase) : [...featureParts('todayRows', phase), pregnancyChanceRow()];
  return html`<div class="ring-wrap">
      <button class="ring" type="button" data-act="open-guide" data-phase="${phase}" aria-label="${copy.today.ringLabel(current.day, current.length, phaseName(phase), next && !next.isAnyDayNow && longDate(next.start))}" data-animate="${animate ? 1 : 0}">
        ${ring}
        ${ringCentre({
          caption: copy.common.day,
          number: current.day,
          under: underDayNumber(),
          pill: html`${due ? html`${emoji('🩸')} ${copy.today.periodDue}` : phaseLabel(phase)} <span class="chev">›</span>`,
          pillPhase: due ? 'menstrual' : phase,
        })}
      </button>
    </div>
    ${bleedQuestionCard()}
    ${featureParts('todayCards')}
    <div class="card outlook">
      <button class="card tappable bare" type="button" data-act="open-guide" data-phase="${phase}">
        <p class="eyebrow">${copy.today.moodOutlook}</p>
        <p class="mood-line">${moodOutlook(phase)}\u00a0<span class="chev">›</span></p>
      </button>
      ${quickAdvice(phase)}
      ${moodButton(phase)}
      <hr class="hairline">
      ${due ? duePrompt() : comingUp()}
      ${extraRows.map((row) => html`<hr class="hairline">${row}`)}
    </div>
    <div class="today-cta${due ? ' static' : ''}">${logButton()}</div>`;
}

function body() {
  const { hasData, pregnancy, waitingAfterHormones: isWaiting } = state.analysis;
  if (pregnancy) return pregnancy.isActive ? activePregnancyToday(pregnancy) : waitingAfterPregnancy(pregnancy);
  if (isWaiting) return waitingAfterHormones();
  if (!hasData) return emptyToday();
  return trackingToday();
}

export const todayScreen = {
  render: () => html`<header class="screen-head">${wordmark()}${featureParts('todayHeaderButtons')}</header>${installHint()}${body()}`,
  afterRender(screen) {
    const ring = screen.querySelector('.ring[data-animate="1"]');
    if (!ring) return;
    afterNextPaint(() => {
      for (const arc of ring.querySelectorAll('.ring-arc[data-len]')) arc.style.strokeDashoffset = '0';
    });
  },
};

export const todayActions = {
  'open-log': (trigger) => openLogSheet(trigger.dataset.date),
  'open-guide': (trigger) => switchTab('guide', { phase: trigger.dataset.phase }),
  'add-period-start': () => openCalendarToAddPeriods(),
  'period-started-today': () => editDay(today(), (entry) => { entry.flow = 'unknown'; }, { message: copy.today.startedToast, isSurelyPeriod: true }),
  'period-ended-today': () => editDay(today(), (entry) => { entry.flow = LAST_DAY; }, { message: copy.today.endedToast }),
  'period-still-on': () => {
    remember('endSnooze', today());
    vibrate('select');
    render();
  },
  'in-a-mood': ({ dataset: { phase } }) => {
    editDay(today(), (entry) => {
      entry.moods = [...new Set([...(entry.moods ?? []), 'irritable'])];
    }, { message: copy.today.inAMoodLogged, keepScroll: true });
    const list = (items) => html`<ul>${items.map((item) => html`<li>${item}</li>`)}</ul>`;
    openInfoSheet(copy.today.inAMoodTitle, html`<h3>${copy.today.inAMoodSay}</h3>${list(content.inAMood.say)}
      <h3>${copy.today.inAMoodAvoid}</h3>${list(content.inAMood.avoid)}
      ${phase && html`<h3>${copy.today.inAMoodThisWeek}</h3><p>${content.outlook[phase].tip}</p>${list(content.advice[phase].avoid.map((item) => `Don't: ${item.charAt(0).toLowerCase()}${item.slice(1)}`))}`}`);
  },
  'not-started-yet': () => {
    remember('dueSnooze', today());
    render();
  },
};
