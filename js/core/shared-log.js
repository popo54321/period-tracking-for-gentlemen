import { daysBetween } from './dates.js';
import { isBleeding } from './periods.js';

// WATCHOUT! and My Cycle keep one log between them when both are on the same phone.
// A day without a source was logged in My Cycle, so it counts as first-hand.
export const SHARED_LOG_KEY = 'cyclelog.v1';

const FEELINGS_AND_FLOW = ['flow', 'moods', 'symptoms', 'cravings'];
export const PARTNERS_GUESS = 'guess';
const DAYS_A_GUESSED_PERIOD_GIVES_WAY_WITHIN = 10;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hasValue = (value) => (Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined);
const filledIn = (entry) => Object.fromEntries(Object.entries(entry).filter(([, value]) => hasValue(value)));
const recordsSomething = (entry) => Object.entries(entry).some(([name, value]) => name !== 'source' && hasValue(value));
const namesIn = (...objects) => new Set(objects.flatMap((object) => Object.keys(object ?? {})));

export const blankLog = () => ({ version: 1, logs: {}, cycleNotes: {}, bleedNotes: {}, pregnancies: [] });

export function parseLog(text) {
  const raw = text ? JSON.parse(text) : {};
  const blank = blankLog();
  return {
    ...blank,
    logs: isObject(raw.logs) ? Object.fromEntries(Object.entries(raw.logs).filter(([, entry]) => isObject(entry))) : blank.logs,
    cycleNotes: isObject(raw.cycleNotes) ? raw.cycleNotes : blank.cycleNotes,
    bleedNotes: isObject(raw.bleedNotes) ? raw.bleedNotes : blank.bleedNotes,
    pregnancies: Array.isArray(raw.pregnancies) ? raw.pregnancies.filter(isObject) : blank.pregnancies,
  };
}

function changeList(kept, before, after) {
  const removed = before.filter((item) => !after.includes(item));
  return [...new Set([...kept.filter((item) => !removed.includes(item)), ...after.filter((item) => !before.includes(item))])];
}

// Only what was edited changes, so details the other app added to the day survive.
function changeDay(kept = {}, before = {}, after = {}) {
  const day = { ...kept };
  for (const name of namesIn(before, after)) {
    if (same(before[name], after[name])) continue;
    if (Array.isArray(after[name] ?? before[name])) day[name] = changeList(kept[name] ?? [], before[name] ?? [], after[name] ?? []);
    else if (after[name] === undefined) delete day[name];
    else day[name] = after[name];
  }
  return day;
}

function changeNotes(kept, before = {}, after = {}) {
  const notes = { ...kept };
  for (const start of namesIn(before, after)) {
    if (same(before[start], after[start])) continue;
    if (after[start] === undefined) delete notes[start];
    else notes[start] = after[start];
  }
  return notes;
}

// Records are matched by the day they start, so two windows can each change their own.
function changePregnancies(kept, before, after) {
  const startsIn = (records) => records.map((record) => record.start);
  const removed = startsIn(before).filter((start) => !startsIn(after).includes(start));
  const changed = after.filter((record) => !before.some((old) => same(old, record)));
  return [...kept.filter(({ start }) => !removed.includes(start) && !startsIn(changed).includes(start)), ...changed]
    .sort((a, b) => (a.start < b.start ? -1 : 1));
}

export function applyEdits(log, before, after, { speaksForHer = false, onDayChanged = null } = {}) {
  const changed = {
    ...log,
    logs: { ...log.logs },
    cycleNotes: changeNotes(log.cycleNotes, before.cycleNotes, after.cycleNotes),
    bleedNotes: changeNotes(log.bleedNotes, before.bleedNotes, after.bleedNotes),
    pregnancies: changePregnancies(log.pregnancies, before.pregnancies ?? [], after.pregnancies ?? []),
  };
  for (const date of namesIn(before.logs, after.logs)) {
    const [was, is] = [before.logs[date], after.logs[date]];
    if (same(was, is)) continue;
    const day = changeDay(log.logs[date], was, is);
    if (speaksForHer && FEELINGS_AND_FLOW.some((name) => !same(was?.[name], is?.[name]))) delete day.source;
    changed.logs[date] = day;
    onDayChanged?.(changed, date, was ?? {}, is ?? {});
    if (!recordsSomething(day)) delete changed.logs[date];
  }
  return changed;
}

function combineDays(hers, his) {
  if (!hers) return his;
  if (!his) return hers;
  const day = { ...filledIn(his), ...filledIn(hers) };
  if (FEELINGS_AND_FLOW.some((name) => hasValue(hers[name]))) delete day.source;
  return day;
}

function dropGuessesNearHerPeriods(logs) {
  const herDates = Object.keys(logs).filter((date) => !logs[date].source && isBleeding(logs[date].flow));
  const kept = {};
  for (const [date, entry] of Object.entries(logs)) {
    const givesWay = entry.source === PARTNERS_GUESS && isBleeding(entry.flow)
      && herDates.some((hers) => Math.abs(daysBetween(hers, date)) <= DAYS_A_GUESSED_PERIOD_GIVES_WAY_WITHIN);
    const day = givesWay ? { ...entry, flow: null } : entry;
    if (recordsSomething(day)) kept[date] = day;
  }
  return kept;
}

const overlap = (a, b) => a.start <= (b.end ?? '9999') && b.start <= (a.end ?? '9999');

// Runs when an app still holds a log of its own from before the two shared one.
export function combineLogs(log, own, { speaksForHer = false } = {}) {
  const [hers, his] = speaksForHer ? [own, log] : [log, own];
  const logs = {};
  for (const date of namesIn(log.logs, own.logs)) {
    const [mine, kept] = [own.logs[date], log.logs[date]];
    const keptIsHers = kept && !kept.source;
    if (mine && kept && keptIsHers === speaksForHer) logs[date] = { ...kept, ...filledIn(mine) };
    else logs[date] = speaksForHer ? combineDays(mine, kept) : combineDays(kept, mine);
  }
  return {
    ...log,
    logs: dropGuessesNearHerPeriods(logs),
    cycleNotes: { ...his.cycleNotes, ...hers.cycleNotes },
    bleedNotes: { ...his.bleedNotes, ...hers.bleedNotes },
    pregnancies: [...hers.pregnancies, ...his.pregnancies.filter((record) => !hers.pregnancies.some((other) => overlap(record, other)))]
      .sort((a, b) => (a.start < b.start ? -1 : 1)),
  };
}
