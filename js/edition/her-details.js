import { isIsoDate } from '../core/dates.js';
import { isBleeding, LAST_DAY, SPOTTING } from '../core/periods.js';
import { BLEED_ANSWER } from '../core/set-aside.js';
import { CYCLE_NOTE } from '../core/cycles.js';
import * as content from './content.js';
import { copy } from './copy.js';

const LONGEST_NOTE = 1000;
const ANSWERS = ['contraception', 'pill', 'pillBreaks', 'pillBreakDays', 'ttc', 'irregular', 'perimenopause', 'hormonesOffOn'];
const LISTS = ['moods', 'symptoms', 'cravings', 'signs', 'helped'];
const WORDS = ['flow', 'pain', 'energy'];
const TICKS = ['limited', 'pill'];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isWord = (value) => typeof value === 'string' && value !== '';
const recordsSomething = (day) => Object.keys(day).length > 0;

function detailsOf(entry) {
  const day = {};
  for (const name of WORDS) if (isWord(entry[name])) day[name] = entry[name];
  for (const name of LISTS) {
    const items = Array.isArray(entry[name]) ? [...new Set(entry[name].filter(isWord))] : [];
    if (items.length) day[name] = items;
  }
  for (const name of TICKS) if (entry[name] === true) day[name] = true;
  if (isWord(entry.note) && entry.note.trim()) day.note = entry.note.slice(0, LONGEST_NOTE);
  return day;
}

// Everything My Cycle logs, as she logged it.
export function detailsFrom(contents) {
  const days = {};
  for (const [date, entry] of Object.entries(isObject(contents.logs) ? contents.logs : {})) {
    const day = isIsoDate(date) && isObject(entry) ? detailsOf(entry) : {};
    if (recordsSomething(day)) days[date] = day;
  }
  const settings = isObject(contents.settings) ? contents.settings : {};
  return { days, answers: Object.fromEntries(ANSWERS.filter((name) => name in settings).map((name) => [name, settings[name]])) };
}

const known = (list, id) => list.find((item) => item.id === id) ?? { emoji: '•', label: id.charAt(0).toUpperCase() + id.slice(1).replaceAll('_', ' ') };
const allKnown = (list, ids = []) => ids.map((id) => known(list, id));
const words = copy.herDetails;
const HER_SYMPTOMS = [...content.symptoms, ...content.herSymptoms];

function flowItem(flow) {
  if (!flow) return null;
  if (flow === SPOTTING) return { emoji: '🩸', label: copy.log.flowOptions.spotting };
  if (flow === LAST_DAY) return { emoji: '🩸', label: copy.log.flowOptions.lastDay };
  if (!isBleeding(flow)) return null;
  const heaviness = words.heaviness[flow];
  return { emoji: '🩸', label: heaviness ? `${copy.log.flowOptions.period}, ${heaviness}` : copy.log.flowOptions.period };
}

const signItem = (id) => ({ emoji: '⚠️', label: words.signs[id] ?? id });

// One day as titled groups of labels, in the order My Cycle asks.
export function groupsOf(day) {
  const pain = [day.pain && { emoji: '🤕', label: words.painLevels[day.pain] ?? day.pain }, day.limited && { emoji: '🛑', label: words.limited }];
  return [
    { title: copy.log.period, items: [flowItem(day.flow)] },
    { title: words.painTitle, items: pain },
    { title: words.signsTitle, items: (day.signs ?? []).map(signItem) },
    { title: words.energyTitle, items: [day.energy && { emoji: words.energy[day.energy]?.emoji ?? '🔋', label: words.energy[day.energy]?.label ?? day.energy }] },
    { title: words.pillTitle, items: [day.pill && { emoji: '💊', label: words.pillTaken }] },
    { title: copy.log.mood, items: allKnown(content.moods, day.moods) },
    { title: copy.log.symptoms, items: allKnown(HER_SYMPTOMS, day.symptoms) },
    { title: copy.log.cravings, items: allKnown(content.cravings, day.cravings) },
    { title: words.helpedTitle, items: allKnown(content.remedies, day.helped) },
  ].map(({ title, items }) => ({ title, items: items.filter(Boolean) })).filter(({ items }) => items.length);
}

const SHORT_TITLES = { [words.painTitle]: words.painShort, [words.energyTitle]: words.energyTitle, [copy.log.cravings]: words.cravingsShort, [words.helpedTitle]: words.helpedTitle };

const CHOSEN_BELOW = [copy.log.mood, copy.log.symptoms, copy.log.cravings];
const SHOWN_AS_A_MOOD = 'anxious';

// The parts of her day that have no button in this app's own log. The rest shows there, already chosen.
export function groupsWithoutButtons(day) {
  const others = (day.symptoms ?? []).filter((id) => id !== SHOWN_AS_A_MOOD && !content.symptoms.some((symptom) => symptom.id === id));
  const groups = groupsOf(day).filter(({ title }) => !CHOSEN_BELOW.includes(title));
  if (!day.flow) groups.unshift({ title: copy.log.period, items: [{ emoji: '', label: copy.log.flowOptions.none }] });
  if (others.length) groups.push({ title: words.otherSymptoms, items: allKnown(HER_SYMPTOMS, others) });
  return groups;
}

// The same day as one line. Groups whose labels say nothing on their own keep a short title.
export const lineOf = (day) => groupsOf(day).map(({ title, items }) => {
  const labels = items.map(({ label }) => label);
  return SHORT_TITLES[title] ? `${SHORT_TITLES[title]}: ${labels.map((label) => label.charAt(0).toLowerCase() + label.slice(1)).join(', ')}` : labels.join(', ');
}).join(' · ');

export const pregnancyLine = ({ start, end, outcome }, day) => (end ? words.pregnancyEnded(day(start), day(end), words.outcomes[outcome]) : words.pregnancyOn(day(start)));

// What she told My Cycle about herself, and her answers to its questions about odd gaps and bleeds.
export function answerRows({ answers, pregnancies = [], cycleNotes = {}, bleedNotes = {} }, day) {
  const yesNo = (value) => (value === true ? words.yes : words.no);
  const breakDays = answers.pillBreakDays >= 0 ? answers.pillBreakDays : answers.pillBreaks ? 7 : 0;
  return [
    [words.contraception, answers.contraception === 'hormonal' ? words.yes : answers.contraception === 'none' ? words.no : words.notSaid],
    answers.hormonesOffOn && isIsoDate(answers.hormonesOffOn) && [words.hormonesStopped, day(answers.hormonesOffOn)],
    [words.tracksPill, yesNo(answers.pill)],
    answers.pill === true && [words.pillBreak, breakDays ? words.days(breakDays) : words.no],
    [words.trying, yesNo(answers.ttc)],
    [words.irregular, yesNo(answers.irregular)],
    [words.perimenopause, yesNo(answers.perimenopause)],
    ...pregnancies.map((record) => [copy.pregnancy.mode, pregnancyLine(record, day)]),
    ...Object.entries(bleedNotes).map(([date, answer]) => [words.bleedOn(day(date)), answer === BLEED_ANSWER.period ? words.aPeriod : words.notAPeriod]),
    ...Object.entries(cycleNotes).map(([date, answer]) => [words.gapAfter(day(date)), answer === CYCLE_NOTE.forgotToLog ? words.forgot : words.reallyLong]),
  ].filter(Boolean);
}
