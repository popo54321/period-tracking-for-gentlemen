import { symptoms as ownSymptoms } from './content.js';
import { deviceStorage } from '../ui/android.js';

const GUESS = 'guess';
const SHE_SAID = 'her';
const STORAGE_KEY = 'mycycle.v1';
const FACTS = ['contraception', 'pill', 'irregular', 'perimenopause', 'hormonesOffOn'];
const OWN_SYMPTOMS = ownSymptoms.map(({ id }) => id);

const listOf = (value) => (Array.isArray(value) ? value : []);
const without = (list, ...items) => listOf(list).filter((item) => !items.includes(item));

function entryAsSeenHere(entry) {
  const hers = listOf(entry.symptoms);
  const symptoms = hers.filter((id) => OWN_SYMPTOMS.includes(id));
  if (entry.energy === 'low') symptoms.push('energy');
  const moods = [...listOf(entry.moods), ...(hers.includes('anxious') ? ['anxious'] : [])];
  return { ...entry, moods, symptoms, source: entry.source === GUESS ? GUESS : SHE_SAID };
}

function seenHere(log) {
  const logs = Object.fromEntries(Object.entries(log.logs).filter(([, entry]) => entry && typeof entry === 'object').map(([date, entry]) => [date, entryAsSeenHere(entry)]));
  return { ...log, logs };
}

// Undoes the translation above when something shown here is unticked or changed here.
function onDayChanged(log, date, before, after) {
  const day = log.logs[date];
  const unticked = (field, id) => listOf(before[field]).includes(id) && !listOf(after[field]).includes(id);
  if (unticked('moods', 'anxious')) day.symptoms = without(day.symptoms, 'anxious');
  if (unticked('symptoms', 'energy') && day.energy === 'low') delete day.energy;
}

function adapt(backup) {
  const seen = seenHere(backup);
  for (const entry of Object.values(seen.logs)) entry.source = SHE_SAID;
  return seen;
}

// The answers in My Cycle's settings that change the predictions. Nothing else there is read.
const factsIn = (settings) => Object.fromEntries(FACTS.filter((name) => settings && name in settings).map((name) => [name, settings[name]]));

// What she told My Cycle on this phone, or null when it isn't set up here.
export function factsFromMyCycle(storage = deviceStorage()) {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY));
    return saved?.onboarded ? factsIn(saved.settings) : null;
  } catch {
    return null;
  }
}

const settingsFrom = (backup) => ({ herAnswers: factsIn(backup.settings) });

export const myCycleLog = { appName: 'My Cycle', storageKey: STORAGE_KEY, adapt, seenHere, onDayChanged, settingsFrom };
