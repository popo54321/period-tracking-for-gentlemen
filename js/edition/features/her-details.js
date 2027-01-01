import { html } from '../../ui/html.js';
import { dayAndMonth, shortDate } from '../../ui/format.js';
import { openSheet } from '../../ui/sheet.js';
import { linkRow } from '../../app/settings-rows.js';
import { emoji } from '../../app/phase-view.js';
import { answerRows, groupsWithoutButtons, lineOf } from '../her-details.js';
import { herPhoneLog } from '../her-phone-log.js';
import { copy } from '../copy.js';

const DAYS_SHOWN_AT_FIRST = 30;

const withYear = (date) => `${dayAndMonth(date)} ${date.slice(0, 4)}`;
const quote = (note) => html`<p class="her-note">${note}</p>`;

const tags = ({ title, items }) => html`<div class="section"><p class="eyebrow">${title}</p>
  <div class="chips">${items.map(({ emoji: symbol, label }) => html`<span class="chip locked">${symbol && emoji(symbol)}${label}</span>`)}</div></div>`;

export function lockedDay(date) {
  if (!herPhoneLog.hasDay(date)) return [];
  const day = herPhoneLog.day(date);
  return html`<div class="locked-note"><b>${emoji('🔒')} ${copy.herPhone.lockedTitle}</b><br>${copy.herPhone.lockedNote}</div>
    ${groupsWithoutButtons(day).map(tags)}
    ${day.note && html`<div class="section"><p class="eyebrow">${copy.herDetails.noteTitle}</p>${quote(day.note)}</div>`}`;
}

export function daySummary(date) {
  const day = herPhoneLog.day(date);
  const line = lineOf(day);
  return html`${line && html`<p class="m-0">${line}</p>`}${day.note && quote(day.note)}`;
}

function openEverything() {
  const dates = herPhoneLog.days();
  const answers = herPhoneLog.everythingElse();
  let shown = DAYS_SHOWN_AT_FIRST;
  openSheet({
    title: copy.herDetails.everything,
    body: () => html`${answers && html`<p class="eyebrow">${copy.herDetails.answersTitle}</p>
      <div class="card list-card">${answerRows(answers, withYear).map(([label, value]) => html`<div class="list-row"><span>${label}</span><span class="r">${value}</span></div>`)}</div>`}
      <p class="eyebrow section-title${answers ? '' : ' first'}">${copy.herDetails.daysTitle}</p>
      ${dates.slice(0, shown).map((date) => html`<div class="her-day"><h3>${shortDate(date)} ${date.slice(0, 4)}</h3>${daySummary(date)}</div>`)}
      ${dates.length > shown && html`<button class="btn-text center" type="button" data-more>${copy.herDetails.showMore(dates.length - shown)}</button>`}`,
    onRender(element, sheet) {
      const more = element.querySelector('[data-more]');
      if (!more) return;
      more.onclick = () => {
        const body = element.querySelector('.sheet-body');
        const place = body.scrollTop;
        shown += DAYS_SHOWN_AT_FIRST;
        sheet.render();
        body.scrollTop = place;
      };
    },
  });
}

const hasSomething = () => herPhoneLog.isLinked() && (herPhoneLog.days().length > 0 || Boolean(herPhoneLog.everythingElse()));
export const everythingRow = () => (hasSomething() ? [linkRow({ act: 'see-everything', label: copy.herDetails.everything })] : []);

export const herDetails = {
  insightsLog: () => (hasSomething() ? html`<div class="group her-log-link">${linkRow({ act: 'see-everything', emoji: '📖', label: copy.herDetails.everything })}</div>` : []),
  hasDayDetail: (date) => herPhoneLog.hasDetails(date),
  actions: { 'see-everything': openEverything },
};
