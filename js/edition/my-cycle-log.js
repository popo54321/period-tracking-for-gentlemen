import { isBleeding, MAX_GAP_INSIDE_ONE_PERIOD, SPOTTING } from '../core/periods.js';
import { daysBetween } from '../core/dates.js';
import { symptoms as ownSymptoms } from './content.js';

const GUESS = 'guess';
const SHE_SAID = 'her';
const NOT_A_PERIOD = 'not';
const SAME_SYMPTOM_HERE = { migraine: 'headache' };
const OWN_SYMPTOMS = ownSymptoms.map(({ id }) => id);

const listOf = (value) => (Array.isArray(value) ? value : []);
const without = (list, ...items) => listOf(list).filter((item) => !items.includes(item));

function entryAsSeenHere(entry) {
  const hers = listOf(entry.symptoms);
  const symptoms = hers.map((id) => SAME_SYMPTOM_HERE[id] ?? id).filter((id) => OWN_SYMPTOMS.includes(id));
  if (entry.energy === 'low') symptoms.push('energy');
  const moods = [...listOf(entry.moods), ...(hers.includes('anxious') ? ['anxious'] : [])];
  return { ...entry, moods, symptoms, source: entry.source === GUESS ? GUESS : SHE_SAID };
}

function daysOfTheBleed(logs, start) {
  const days = [];
  for (const date of Object.keys(logs).filter((day) => day >= start && isBleeding(logs[day].flow)).sort()) {
    if (daysBetween(days.at(-1) ?? start, date) > MAX_GAP_INSIDE_ONE_PERIOD) break;
    days.push(date);
  }
  return days;
}

const bleedsNotAPeriod = ({ bleedNotes }) => Object.keys(bleedNotes ?? {}).filter((start) => bleedNotes[start] === NOT_A_PERIOD);

function seenHere(log) {
  const logs = Object.fromEntries(Object.entries(log.logs).filter(([, entry]) => entry && typeof entry === 'object').map(([date, entry]) => [date, entryAsSeenHere(entry)]));
  for (const start of bleedsNotAPeriod(log)) {
    for (const date of daysOfTheBleed(logs, start)) logs[date].flow = SPOTTING;
  }
  return { ...log, logs };
}

// Undoes the translation above when something shown here is unticked or changed here.
function onDayChanged(log, date, before, after) {
  const day = log.logs[date];
  const unticked = (field, id) => listOf(before[field]).includes(id) && !listOf(after[field]).includes(id);
  if (unticked('symptoms', 'headache')) day.symptoms = without(day.symptoms, 'migraine');
  if (unticked('moods', 'anxious')) day.symptoms = without(day.symptoms, 'anxious');
  if (unticked('symptoms', 'energy') && day.energy === 'low') delete day.energy;
  if (before.flow === after.flow || !isBleeding(after.flow)) return;
  for (const start of bleedsNotAPeriod(log)) {
    if (daysOfTheBleed(log.logs, start).includes(date)) delete log.bleedNotes[start];
  }
}

function adapt(backup) {
  const seen = seenHere(backup);
  for (const entry of Object.values(seen.logs)) entry.source = SHE_SAID;
  return seen;
}

export const myCycleLog = { appName: 'My Cycle', adapt, seenHere, onDayChanged };
