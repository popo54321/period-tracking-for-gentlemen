import { html, joinHtml } from '../../ui/html.js';
import { percent } from '../../ui/format.js';
import { vibrate, prefersReducedMotion } from '../../ui/device.js';
import { onHorizontalSwipe } from '../../ui/gestures.js';
import { PHASES, phaseIsEmpty } from '../../core/phases.js';
import { content, copy, featureParts } from '../edition.js';
import { state } from '../state.js';
import { render } from '../shell.js';
import { EASY_MOODS, emoji, hiddenEmoji, moodById, phaseEmoji, phaseLabel, phaseName, phaseNow, researchLabel, symptomById } from '../phase-view.js';

const SWIPE_DISTANCE = 60;

function phaseTiming(phase) {
  const { current, layout } = state.analysis;
  if (!current?.phase || phaseIsEmpty(layout, phase)) return '';
  const [first, last] = layout.phases[phase];
  const range = copy.guide.dayRange(first, last);
  if (current.daysPast >= 0) {
    if (phase !== 'premenstrual') return range;
    return current.daysLate ? copy.guide.nowLate(range) : copy.guide.nowDue(range);
  }
  if (phase === current.phase) return copy.guide.nowOnDay(range, Math.max(1, current.day - first + 1), last - first + 1);
  const startsIn = first - current.day > 0 ? first - current.day : first - current.day + current.length;
  return copy.guide.startsIn(range, startsIn);
}

// PMS differs most from woman to woman, so what he has seen of her replaces the general line.
function phaseSummary(phase) {
  const { pattern, phasesApply } = state.analysis;
  const forPhase = pattern.phases[phase];
  const knowsHer = phase === 'premenstrual' && phasesApply && pattern.ready && forPhase.hasEnoughMoods;
  const mood = knowsHer && forPhase.topMoods.length && moodById(forPhase.topMoods[0].mood);
  if (!mood) return content.phases[phase].summary;
  const usual = copy.guide.usualInPms(mood.label.toLowerCase());
  return EASY_MOODS.includes(mood.id) ? usual : `${usual} ${copy.guide.treadCarefully}`;
}

function patternCard(phase) {
  const { pattern } = state.analysis;
  const forPhase = pattern.phases[phase];
  if (!state.analysis.phasesApply || !pattern.ready || !forPhase.hasEnoughMoods || !forPhase.topMoods.length) return '';
  const moods = forPhase.topMoods
    .map(({ mood, share }) => ({ mood: moodById(mood), share }))
    .filter(({ mood }) => mood)
    .map(({ mood, share }) => html`${emoji(mood.emoji)} ${mood.label} ${percent(share)}%`);
  const symptoms = forPhase.topSymptoms.map((id) => symptomById(id)?.label).filter(Boolean);
  return html`<div class="pattern-card" data-phase="${phase}"><p class="eyebrow muted">${copy.guide.pattern}</p>${joinHtml(moods, ' · ')}${symptoms.length > 0 && html`<div class="foot mt-4 muted">${copy.guide.commonSymptoms(symptoms.join(', '))}</div>`}</div>`;
}

function adviceCard(phase) {
  const advice = content.advice[phase];
  return html`<div class="card playbook flat">
    <p class="eyebrow">${copy.guide.advice.title}</p>
    <h4>${copy.guide.advice.do}</h4><ul>${advice.do.map((item) => html`<li>${item}</li>`)}</ul>
    <h4>${copy.guide.advice.avoid}</h4><ul>${advice.avoid.map((item) => html`<li>${item}</li>`)}</ul>
  </div>`;
}

function topicGroups(phase) {
  return content.topicGroups.map((group) => html`<div class="cat-group"><h3 class="eyebrow">${group}</h3>${content.topics
    .filter((topic) => topic.group === group)
    .map((topic) => {
      const { text, research } = topic.byPhase[phase];
      return html`<div class="cat"><div class="cat-top">${hiddenEmoji(topic.emoji)}<span class="name">${topic.name}</span>${researchLabel(research)}</div>
        <p>${text}</p>${topic.note && html`<p class="note">${topic.note}</p>`}</div>`;
    })}</div>`);
}

function phaseDetails(phase) {
  return html`<div class="phase-head">
      <h2 class="title2" id="phase-title" tabindex="-1">${phaseLabel(phase)}</h2>
      <p class="sub m-0">${phaseTiming(phase)}</p>
      <p class="phase-summary">${phaseSummary(phase)}</p>
    </div>
    ${patternCard(phase)}
    ${featureParts('guideBeforeAdvice', phase)}
    ${adviceCard(phase)}
    ${featureParts('guideAfterAdvice', phase)}
    ${topicGroups(phase)}
    <button class="btn-text center" type="button" data-act="explain-research-labels">${copy.guide.whatLabelsMean}</button>
    <p class="disclaimer">${copy.common.disclaimer}</p>`;
}

function phaseTabs(shown, now) {
  return html`<div class="phase-tabs" role="tablist" aria-label="${copy.guide.phases}">${PHASES.map((phase) => html`<button type="button" role="tab" class="ptab${phase === now ? ' here' : ''}" aria-selected="${phase === shown}" data-act="choose-phase" data-phase="${phase}" aria-label="${phaseName(phase)}${phase === now ? copy.guide.now : ''}">${hiddenEmoji(phaseEmoji(phase))}<span class="name">${phaseName(phase)}</span></button>`)}</div>`;
}

const varyingNote = () => state.analysis.cyclesVary && html`<div class="banner">${copy.varying.guideNotice}</div>`;

function pregnancyNote() {
  const { pregnancy } = state.analysis;
  if (!pregnancy) return '';
  return html`<div class="banner">🤰 ${pregnancy.isActive ? copy.guide.pausedForPregnancy : copy.guide.backAfterPregnancy}</div>`;
}

function showPhase(phase, slide = 0) {
  state.view.guidePhase = phase;
  vibrate('select');
  render({ scrollToTop: true });
  if (slide && !prefersReducedMotion()) document.getElementById('guide-body')?.classList.add(slide > 0 ? 'slide-l' : 'slide-r');
}

export const guideScreen = {
  render() {
    const now = phaseNow();
    const shown = state.view.guidePhase ?? now ?? 'menstrual';
    state.view.guidePhase = shown;
    return html`<header class="screen-head"><h1 class="title1">${copy.guide.title}</h1></header>
      <div class="guide-bar">${phaseTabs(shown, now)}</div>${pregnancyNote()}${varyingNote()}
      <div id="guide-body">${phaseDetails(shown)}</div>`;
  },
  afterRender(screen) {
    screen.querySelector('.ptab[aria-selected="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    onHorizontalSwipe(screen.querySelector('#guide-body'), SWIPE_DISTANCE, (direction) => {
      const next = PHASES[PHASES.indexOf(state.view.guidePhase) + direction];
      if (next) showPhase(next, direction);
    });
  },
};

export const guideActions = {
  'choose-phase': ({ dataset: { phase } }) => showPhase(phase),
};
