import { isIsoDate } from './dates.js';
import { FLOWS } from './periods.js';
import { CYCLE_NOTE } from './cycles.js';
import { applyEdits, blankLog, combineLogs, parseLog } from './shared-log.js';

const LOG_PARTS = ['logs', 'cycleNotes', 'pregnancies'];
const THEMES = ['system', 'light', 'dark'];
const LEGACY_FORGOTTEN_PREFIX = 'missed:';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const textList = (value) => (Array.isArray(value) ? [...new Set(value.filter((item) => typeof item === 'string'))] : []);

const ENTRY_FIELDS = {
  flow: (value) => (FLOWS.includes(value) ? value : null),
  moods: textList,
  symptoms: textList,
  cravings: textList,
};

function withMoodList(entry) {
  if ('moods' in entry || typeof entry.mood !== 'string') return entry;
  return { ...entry, moods: [entry.mood] };
}

function cleanSetting(value, fallback) {
  if (typeof fallback === 'boolean') return value === true;
  return typeof value === typeof fallback ? value : fallback;
}

function cleanCycleNotes(notes, legacyAcknowledgements) {
  const clean = {};
  const answers = Object.values(CYCLE_NOTE);
  for (const [start, note] of Object.entries(isObject(notes) ? notes : {})) {
    if (isIsoDate(start) && answers.includes(note)) clean[start] = note;
  }
  for (const id of textList(legacyAcknowledgements)) {
    const start = id.slice(LEGACY_FORGOTTEN_PREFIX.length);
    if (id.startsWith(LEGACY_FORGOTTEN_PREFIX) && isIsoDate(start) && !clean[start]) clean[start] = CYCLE_NOTE.forgotToLog;
  }
  return clean;
}

function cleanPregnancies(records) {
  return (Array.isArray(records) ? records : [])
    .filter((record) => isObject(record) && isIsoDate(record.start) && (record.end == null || isIsoDate(record.end)))
    .map((record) => ({
      start: record.start,
      end: record.end ?? null,
      ...(record.end && typeof record.outcome === 'string' ? { outcome: record.outcome } : {}),
    }));
}

export function createStore({ key, logKey = `${key}.log`, appName, logFields = [], settings = {}, deviceOnly = [], otherApp = null, storage = globalThis.localStorage }) {
  const defaultSettings = { theme: 'system', ...settings };
  let lastSeen = blankLog();
  let lastLogText = null;

  function blankData() {
    return {
      version: 1,
      onboarded: false,
      settings: { ...defaultSettings },
      cycleNotes: {},
      pregnancies: [],
      logs: {},
      ...Object.fromEntries(deviceOnly.map((name) => [name, null])),
    };
  }

  function cleanEntry(entry) {
    const raw = withMoodList(isObject(entry) ? entry : {});
    const clean = Object.fromEntries(Object.entries(ENTRY_FIELDS).map(([name, cleanField]) => [name, cleanField(raw[name])]));
    if (clean.cravings.length && !clean.symptoms.includes('cravings')) clean.symptoms.push('cravings');
    let recordsSomething = Boolean(clean.flow || clean.moods.length || clean.symptoms.length);
    for (const field of logFields) {
      const value = field.clean(raw[field.key]);
      if (value === undefined) continue;
      clean[field.key] = value;
      if (!field.annotatesOnly) recordsSomething = true;
    }
    return recordsSomething ? clean : null;
  }

  function cleanLogs(logs) {
    const clean = {};
    for (const [date, entry] of Object.entries(isObject(logs) ? logs : {})) {
      const kept = isIsoDate(date) && cleanEntry(entry);
      if (kept) clean[date] = kept;
    }
    return clean;
  }

  function cleanSettings(saved) {
    const raw = isObject(saved) ? saved : {};
    const clean = Object.fromEntries(Object.entries(defaultSettings).map(([name, fallback]) => [name, cleanSetting(raw[name], fallback)]));
    if (!THEMES.includes(clean.theme)) clean.theme = 'system';
    return clean;
  }

  function normalise(saved) {
    const raw = isObject(saved) ? saved : {};
    return {
      ...blankData(),
      onboarded: Boolean(raw.onboarded),
      settings: cleanSettings(raw.settings),
      cycleNotes: cleanCycleNotes(raw.cycleNotes, raw.ack),
      pregnancies: cleanPregnancies(raw.pregnancies),
      logs: cleanLogs(raw.logs),
      ...Object.fromEntries(deviceOnly.map((name) => [name, raw[name] ?? null])),
    };
  }

  const logOf = (data) => Object.fromEntries(LOG_PARTS.map((name) => [name, data[name]]));
  const holdsALog = (data) => LOG_PARTS.some((name) => Object.keys(data[name]).length > 0);

  function readSaved(from, parse) {
    const saved = storage.getItem(from);
    if (!saved) return null;
    try {
      return parse(saved);
    } catch {
      storage.setItem(`${from}.unreadable`, saved);
      return null;
    }
  }

  const readLog = () => readSaved(logKey, parseLog) ?? blankLog();

  function writeLog(log) {
    const text = JSON.stringify(log);
    storage.setItem(logKey, text);
    lastLogText = text;
  }

  function writeOwn(data) {
    storage.setItem(key, JSON.stringify(Object.fromEntries(Object.entries(data).filter(([name]) => !LOG_PARTS.includes(name)))));
  }

  function moveIntoSharedLog(own) {
    const log = combineLogs(readLog(), { ...blankLog(), ...logOf(own) });
    try {
      storage.setItem(`${logKey}.before.${key}`, storage.getItem(key));
      writeLog(log);
      writeOwn(own);
    } catch {
      return log;
    }
    return log;
  }

  function load() {
    const own = readSaved(key, (text) => normalise(JSON.parse(text)));
    lastLogText = storage.getItem(logKey);
    const log = own && holdsALog(own) ? moveIntoSharedLog(own) : readLog();
    const seen = logOf(normalise(otherApp?.seenHere?.(log) ?? log));
    lastSeen = structuredClone(seen);
    return { ...(own ?? { ...blankData(), onboarded: holdsALog(seen) }), ...seen };
  }

  const hasNews = () => storage.getItem(logKey) !== lastLogText;

  function save(data) {
    try {
      const edited = logOf(data);
      if (JSON.stringify(edited) !== JSON.stringify(lastSeen)) {
        writeLog(applyEdits(readLog(), lastSeen, edited, { onDayChanged: otherApp?.onDayChanged }));
        lastSeen = structuredClone(edited);
      }
      writeOwn(data);
      return true;
    } catch {
      return false;
    }
  }

  function writeDay(data, date, entry) {
    const clean = cleanEntry(entry);
    if (clean) data.logs[date] = clean;
    else delete data.logs[date];
    save(data);
  }

  function exportBackup(data) {
    const shareable = Object.fromEntries(Object.entries(data).filter(([name]) => !deviceOnly.includes(name)));
    return JSON.stringify({ ...shareable, exportedAt: new Date().toISOString(), app: appName }, null, 2);
  }

  function readBackup(text) {
    const parsed = JSON.parse(text);
    if (!isObject(parsed) || !parsed.logs) throw new Error(`Not a ${appName} backup`);
    return normalise(parsed);
  }

  function restoreBackup(current, backup) {
    const restored = { ...backup, onboarded: true, ...Object.fromEntries(deviceOnly.map((name) => [name, current[name]])) };
    save(restored);
    return restored;
  }

  function readOtherAppsLog(text) {
    const parsed = JSON.parse(text);
    if (!otherApp || !isObject(parsed) || parsed.app !== otherApp.appName || !isObject(parsed.logs)) return null;
    const { logs, cycleNotes, pregnancies } = normalise(otherApp.adapt?.(parsed) ?? parsed);
    return { logs, cycleNotes, pregnancies };
  }

  function replaceLog(current, log) {
    const updated = { ...current, ...log, onboarded: true };
    save(updated);
    return updated;
  }

  function wipe() {
    const names = Array.from({ length: storage.length }, (_, index) => storage.key(index));
    for (const name of names) if (name === key || name === logKey || name.startsWith(`${logKey}.`)) storage.removeItem(name);
  }

  return { load, save, hasNews, normalise, cleanEntry, writeDay, exportBackup, readBackup, restoreBackup, readOtherAppsLog, replaceLog, wipe };
}
