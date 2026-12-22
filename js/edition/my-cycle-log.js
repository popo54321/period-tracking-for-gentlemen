import { isBleeding, MAX_GAP_INSIDE_ONE_PERIOD, SPOTTING } from '../core/periods.js';
import { daysBetween } from '../core/dates.js';
import { symptoms as ownSymptoms } from './content.js';

const SHE_SAID = 'her';
const NOT_A_PERIOD = 'not';
const SAME_SYMPTOM_HERE = { migraine: 'headache' };
const OWN_SYMPTOMS = ownSymptoms.map(({ id }) => id);

const listOf = (value) => (Array.isArray(value) ? value : []);

function entryInHerWords(entry) {
  const hers = listOf(entry.symptoms);
  const symptoms = hers.map((id) => SAME_SYMPTOM_HERE[id] ?? id).filter((id) => OWN_SYMPTOMS.includes(id));
  if (entry.energy === 'low') symptoms.push('energy');
  const moods = [...listOf(entry.moods), ...(hers.includes('anxious') ? ['anxious'] : [])];
  return { ...entry, moods, symptoms, source: SHE_SAID };
}

function daysOfTheBleed(logs, start) {
  const days = [];
  for (const date of Object.keys(logs).filter((day) => day >= start && isBleeding(logs[day].flow)).sort()) {
    if (daysBetween(days.at(-1) ?? start, date) > MAX_GAP_INSIDE_ONE_PERIOD) break;
    days.push(date);
  }
  return days;
}

function adapt(backup) {
  const logs = Object.fromEntries(Object.entries(backup.logs).filter(([, entry]) => entry && typeof entry === 'object').map(([date, entry]) => [date, entryInHerWords(entry)]));
  for (const [start, answer] of Object.entries(backup.bleedNotes ?? {})) {
    if (answer !== NOT_A_PERIOD) continue;
    for (const date of daysOfTheBleed(logs, start)) logs[date].flow = SPOTTING;
  }
  return { ...backup, logs };
}

export const myCycleLog = { appName: 'My Cycle', adapt };
