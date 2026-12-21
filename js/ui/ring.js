import { html, trustedHtml } from './html.js';
import { PHASES, phaseIsEmpty, phaseLayout } from '../core/phases.js';

const CENTRE = 150;
const RADIUS = 132;
const STROKE = 18;
const TRACK_STROKE = Math.round(STROKE * 0.55);
const GAP_DEGREES = 1.5;
const EMOJI_RADIUS = 106;
const ARC_STAGGER_MS = 80;

function pointAt(radius, degrees) {
  const radians = (degrees - 90) * Math.PI / 180;
  return [CENTRE + radius * Math.cos(radians), CENTRE + radius * Math.sin(radians)];
}

function arcPath(radius, fromDegrees, toDegrees) {
  const [x0, y0] = pointAt(radius, fromDegrees);
  const [x1, y1] = pointAt(radius, toDegrees);
  const largeArc = toDegrees - fromDegrees > 180 ? 1 : 0;
  return `M${x0.toFixed(2)},${y0.toFixed(2)} A${radius},${radius} 0 ${largeArc} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
}

const svg = (content, attributes = '') =>
  html`<svg viewBox="0 0 300 300" aria-hidden="true"${trustedHtml(attributes)}>${content}</svg>`;

const dottedCircle = (colour) =>
  html`<circle cx="${CENTRE}" cy="${CENTRE}" r="${RADIUS}" fill="none" stroke="${colour}" stroke-width="${STROKE}" stroke-dasharray="2 10" stroke-linecap="round"/>`;

export const emptyRing = () => svg(dottedCircle('var(--surface-2)'));

export const pregnancyRing = (isActive) => svg(isActive
  ? html`<circle cx="${CENTRE}" cy="${CENTRE}" r="${RADIUS}" fill="none" stroke="var(--preg)" stroke-width="${STROKE}"/>`
  : dottedCircle('var(--surface-2)'));

function marker(x, y, phase) {
  return html`<circle cx="${x}" cy="${y}" r="15" fill="var(--surface)" stroke="var(--phase-${phase})" stroke-width="5"/><circle cx="${x}" cy="${y}" r="4" fill="var(--phase-${phase})"/>`;
}

function progressArc(phase, fromDegrees, toDegrees, order, animate) {
  const length = ((toDegrees - fromDegrees) / 360 * 2 * Math.PI * RADIUS).toFixed(1);
  const animation = animate
    ? trustedHtml(` stroke-dasharray="${length}" stroke-dashoffset="${length}" style="transition-delay:${order * ARC_STAGGER_MS}ms" data-len="${length}"`)
    : '';
  return html`<path class="ring-arc" d="${arcPath(RADIUS, fromDegrees, toDegrees)}" fill="none" stroke="var(--phase-${phase})" stroke-width="${STROKE}"${animation}/>`;
}

export function cycleRing({ layout, day, phase, isLate, animate, phaseEmoji }) {
  const length = layout.cycleLength;
  const daysDone = isLate ? length : day;
  const parts = [];
  PHASES.filter((name) => !phaseIsEmpty(layout, name)).forEach((name, order) => {
    const [first, last] = layout.phases[name];
    const from = (first - 1) / length * 360 + GAP_DEGREES;
    const to = last / length * 360 - GAP_DEGREES;
    parts.push(html`<path d="${arcPath(RADIUS, from, to)}" fill="none" stroke="var(--phase-${name})" stroke-opacity=".38" stroke-width="${TRACK_STROKE}"/>`);
    const doneUntil = Math.min(last, daysDone);
    const doneTo = Math.min(to, doneUntil / length * 360 - (doneUntil === last ? GAP_DEGREES : 0));
    if (doneUntil >= first && doneTo > from) parts.push(progressArc(name, from, doneTo, order, animate));
    if (phaseEmoji) {
      const [x, y] = pointAt(EMOJI_RADIUS, ((first - 1 + last) / 2) / length * 360);
      parts.push(html`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="13" text-anchor="middle" dominant-baseline="central" opacity=".85" class="emoji">${phaseEmoji(name)}</text>`);
    }
  });
  if (isLate) {
    const [x, y] = pointAt(RADIUS, 0);
    parts.push(html`<circle class="halo" cx="${x}" cy="${y}" r="22" fill="var(--phase-premenstrual)" opacity=".25"/>`, marker(x, y, phase));
  } else {
    const [x, y] = pointAt(RADIUS, (day - 0.5) / length * 360);
    parts.push(html`<g class="ring-marker">${marker(x.toFixed(2), y.toFixed(2), phase)}</g>`);
  }
  return svg(parts);
}

export function demoRing(size) {
  const layout = phaseLayout(28, 5);
  const arcs = PHASES.map((name) => {
    const [first, last] = layout.phases[name];
    return html`<path d="${arcPath(RADIUS, (first - 1) / 28 * 360 + GAP_DEGREES, last / 28 * 360 - GAP_DEGREES)}" fill="none" stroke="var(--phase-${name})" stroke-width="${STROKE}"/>`;
  });
  const [x, y] = pointAt(RADIUS, 24.5 / 28 * 360);
  return svg(
    html`${arcs}<circle cx="${x}" cy="${y}" r="15" fill="var(--surface)" stroke="var(--phase-premenstrual)" stroke-width="5"/><circle cx="${x}" cy="${y}" r="4" fill="var(--phase-premenstrual)"/>`,
    ` width="${size}" height="${size}" class="demo-ring"`,
  );
}
