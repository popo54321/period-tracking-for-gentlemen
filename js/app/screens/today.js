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
import { editDay } from '../day-edits.js';
import { render, switchTab } from '../shell.js';
import { openLogSheet } from '../log-sheet.js';
import { openInfoSheet } from '../../ui/sheet.js';
import { openCalendarToAddPeriods } from './calendar.js';
import { emoji, phaseEmoji, phaseLabel, phaseName, moodById, wordmark } from '../phase-view.js';

const SHOW_EMOJI_ON_RINGS_FROM = 240;
const LATE_ENOUGH_TO_EXPLAIN = 3;
const LATE_ENOUGH_TO_WORRY = 10;

const EASY_MOODS = ['happy', 'affectionate', 'fine'];
const EASY_PHASES = ['follicular', 'ovulation'];

const todaysLog = () => state.data.logs[today()];
const snoozedToday = (name) => recall(name) === today();

function isDueNow() {
  return isPeriodDue(state.analysis, todaysLog()?.flow) && !snoozedToday('dueSnooze');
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
    <div class="today-cta"><button class="btn btn-primary" type="button" data-act="add-period-start">${emoji('🩸')} ${copy.today.addFirstPeriod}</button></div>`;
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
    <div class="today-cta">${logButton()}</div>`;
}

function waitingAfterPregnancy(pregnancy) {
  return html`<div class="ring-wrap"><div class="ring" role="img" aria-label="${copy.pregnancy.waitingLabel}">${pregnancyRing(false)}
      ${ringCentre({ caption: copy.common.day, number: '?', under: copy.pregnancy.waitingShort })}</div></div>
    <div class="due-prompt"><p class="headline">${emoji('🩸')} ${copy.pregnancy.periodBackQuestion}</p>
      <p class="foot before-buttons">${copy.pregnancy.endedOn(dayAndMonth(pregnancy.end), count(pregnancy.days, 'day'))}</p>
      <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="period-started-today">${copy.today.yesToday}</button><button class="btn btn-secondary btn-sm" type="button" data-act="add-period-start">${copy.pregnancy.startedEarlier}</button></div></div>
    <div class="today-cta">${logButton()}</div>`;
}

function withoutPeriodsToday(days) {
  return html`<div class="ring-wrap"><div class="ring ring-static">${emptyRing()}
      ${ringCentre({ caption: copy.common.day, number: days, under: copy.noPeriods.sinceLast })}</div></div>
    <div class="due-prompt"><p class="headline">${copy.noPeriods.title}</p>
      <p class="foot before-buttons">${copy.noPeriods.text}</p>
      <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="period-started-today">${copy.noPeriods.startedToday}</button><button class="btn btn-secondary btn-sm" type="button" data-act="add-period-start">${copy.pregnancy.startedEarlier}</button></div></div>
    <div class="today-cta">${logButton()}</div>`;
}

function catchUpToday() {
  return html`<div class="ring-wrap"><div class="ring ring-static">${emptyRing()}
      ${ringCentre({ caption: copy.common.day, number: '?', under: copy.today.catchUpShort })}</div></div>
    <div class="due-prompt"><p class="headline">${emoji('🩸')} ${copy.today.catchUpTitle}</p>
      <p class="foot before-buttons">${copy.today.catchUpHint}</p>
      <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="period-started-today">${copy.today.catchUpToday}</button><button class="btn btn-secondary btn-sm" type="button" data-act="add-period-start">${copy.today.catchUpPick}</button></div></div>
    <div class="today-cta">${logButton()}</div>`;
}

function lateAdvice(daysLate) {
  if (daysLate <= LATE_ENOUGH_TO_EXPLAIN) return '';
  return html`<p class="foot">${daysLate > LATE_ENOUGH_TO_WORRY ? copy.today.veryLate : copy.today.cyclesDrift}</p>`;
}

function duePrompt(daysLate) {
  return html`<div class="due-prompt"><p class="headline">${emoji('🩸')} ${daysLate > 0 ? copy.today.lateQuestion(count(daysLate, 'day')) : copy.today.dueQuestion}</p>
    <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="period-started-today">${copy.today.yesToday}</button><button class="btn btn-secondary btn-sm" type="button" data-act="not-started-yet">${copy.today.notYet}</button>
    ${daysLate > 0 && html`<button class="btn btn-secondary btn-sm full-width" type="button" data-act="add-period-start">${copy.today.startedEarlier}</button>`}</div>
    ${lateAdvice(daysLate)}</div>`;
}

function comingUp() {
  const { current, layout, predictions, confidence } = state.analysis;
  const next = predictions[0];
  const rows = [];
  const change = current.daysLate ? null : nextPhaseChange(current.day, layout, current.phase);
  const daysToPeriod = next && daysBetween(today(), next.start);
  if (change) {
    const inDays = change.startsOnDay - current.day;
    if (!next || inDays < daysToPeriod) rows.push(html`<div class="crow">${copy.today.phaseSoon(phaseLabel(change.phase), inDays, change.phase)}</div>`);
  }
  if (next) rows.push(goodStretchRow(current.phase, daysToPeriod));
  if (next) {
    rows.push(html`<div class="crow">${emoji('🩸')} ${copy.today.periodExpected(dayAndMonth(next.start), daysToPeriod)}
      <span class="foot">${copy.today.periodMargin(count(next.margin, 'day'), copy.confidence.levels[confidence.level].toLowerCase())}</span></div>`);
  }
  rows.push(lateAdvice(current.daysLate));
  const comingRows = html`<p class="eyebrow">${copy.today.comingUp}</p><div class="coming">${rows}</div>`;
  if (!mayHaveEnded(state.analysis, todaysLog()?.flow) || snoozedToday('endSnooze')) return comingRows;
  return html`<div class="due-prompt"><p class="headline">${emoji('🩸')} ${copy.today.stillGoing(periodDayToday(state.analysis))}</p>
      <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="period-ended-today">${copy.today.endedToday}</button><button class="btn btn-secondary btn-sm" type="button" data-act="period-still-on">${copy.today.stillOn}</button></div></div>
    <hr class="hairline">${comingRows}`;
}

function quickAdvice(phase) {
  const { do: dos, avoid } = content.advice[phase];
  return html`<ul class="quick-advice">${dos.slice(0, 2).map((item) => html`<li class="do">${item}</li>`)}${avoid.slice(0, 2).map((item) => html`<li class="avoid">${item}</li>`)}</ul>`;
}

function goodStretchRow(phase, daysToPeriod) {
  if (phase !== 'premenstrual' || state.analysis.current.daysLate) return '';
  const periodDays = state.analysis.layout.phases.menstrual[1];
  return html`<div class="crow">${emoji('😮‍💨')} ${copy.today.goodStretchBack(daysToPeriod + periodDays)}</div>`;
}

function moodOutlook(phase) {
  const { pattern } = state.analysis;
  const forPhase = pattern.phases[phase];
  const { feeling, tip } = content.outlook[phase];
  if (phase === 'follicular' && state.analysis.timing.skipsOvulation) return copy.birthControl.steadyOutlook;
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

function trackingToday() {
  const { current, stats, predictions } = state.analysis;
  const { phase } = current;
  const due = isDueNow();
  const periodDay = periodDayToday(state.analysis);
  const next = predictions[0];
  let under = copy.today.ofAbout(current.length, stats.countedCycles === 0);
  if (current.daysLate > 0) under = copy.today.daysLate(count(current.daysLate, 'day'));
  else if (periodDay) under = copy.today.periodDay(periodDay);
  const animate = !state.view.ringHasAnimated;
  state.view.ringHasAnimated = true;
  const ring = cycleRing({
    layout: state.analysis.layout,
    day: current.day,
    phase,
    isLate: current.day > current.length,
    animate: animate && !prefersReducedMotion(),
    phaseEmoji: ringSize() >= SHOW_EMOJI_ON_RINGS_FROM ? phaseEmoji : null,
  });
  const extraRows = anyFeature('hidesPregnancyChance') ? featureParts('todayRows', phase) : [...featureParts('todayRows', phase), pregnancyChanceRow()];
  return html`<div class="ring-wrap">
      <button class="ring" type="button" data-act="open-guide" data-phase="${phase}" aria-label="${copy.today.ringLabel(current.day, current.length, phaseName(phase), next && longDate(next.start))}" data-animate="${animate ? 1 : 0}">
        ${ring}
        ${ringCentre({
          caption: copy.common.day,
          number: current.day,
          under,
          pill: html`${due ? html`${emoji('🩸')} ${copy.today.periodDue}` : phaseLabel(phase)} <span class="chev">›</span>`,
          pillPhase: due ? 'menstrual' : phase,
        })}
      </button>
    </div>
    ${featureParts('todayCards')}
    <div class="card outlook">
      <button class="card tappable bare" type="button" data-act="open-guide" data-phase="${phase}">
        <p class="eyebrow">${copy.today.moodOutlook}</p>
        <p class="mood-line">${moodOutlook(phase)}\u00a0<span class="chev">›</span></p>
      </button>
      ${quickAdvice(phase)}
      <button class="btn-text mood-now" type="button" data-act="in-a-mood" data-phase="${phase}">${emoji('😬')} ${copy.today.inAMood}</button>
      <hr class="hairline">
      ${due ? duePrompt(current.daysLate) : comingUp()}
      ${extraRows.map((row) => html`<hr class="hairline">${row}`)}
    </div>
    <div class="today-cta${due ? ' static' : ''}">${logButton()}</div>`;
}

function body() {
  const { hasData, pregnancy, logsAreStale, daysWithoutPeriod } = state.analysis;
  if (!hasData) return emptyToday();
  if (pregnancy) return pregnancy.isActive ? activePregnancyToday(pregnancy) : waitingAfterPregnancy(pregnancy);
  if (daysWithoutPeriod) return withoutPeriodsToday(daysWithoutPeriod);
  if (logsAreStale) return catchUpToday();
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
  'period-started-today': () => editDay(today(), (entry) => { entry.flow = 'unknown'; }, { message: copy.today.startedToast }),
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
      <h3>${copy.today.inAMoodThisWeek}</h3><p>${content.outlook[phase].tip}</p>${list(content.advice[phase].avoid.map((item) => `Don't: ${item.charAt(0).toLowerCase()}${item.slice(1)}`))}`);
  },
  'not-started-yet': () => {
    remember('dueSnooze', today());
    render();
  },
};
