import { isIsoDate } from './dates.js';
import { FLOWS } from './periods.js';
import { CYCLE_NOTE } from './cycles.js';
import { PREGNANCY_OUTCOMES } from './pregnancy.js';
import { BLEED_ANSWER } from './set-aside.js';
import { applyEdits, blankLog, combineLogs, parseLog } from './shared-log.js';

const LOG_PARTS = ['logs', 'cycleNotes', 'pregnancies', 'bleedNotes'];
const THEMES = ['system', 'light', 'dark'];
const LEGACY_FORGOTTEN_PREFIX = 'missed:';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const textList = (value) => (Array.isArray(value) ? [...new Set(value.filter((item) => typeof item === 'string'))] : []);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const changesOver = (disk, before, after) => ({ ...disk, ...Object.fromEntries(Object.entries(after).filter(([name, value]) => !same(value, before[name]))) });

function attempt(action) {
  try {
    action();
    return true;
  } catch {
    return false;
  }
}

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

function cleanBleedNotes(notes) {
  const answers = Object.values(BLEED_ANSWER);
  return Object.fromEntries(Object.entries(isObject(notes) ? notes : {}).filter(([start, note]) => isIsoDate(start) && answers.includes(note)));
}

function cleanPregnancies(records) {
  return (Array.isArray(records) ? records : [])
    .filter((record) => isObject(record) && isIsoDate(record.start) && ((record.end ?? null) === null || isIsoDate(record.end)))
    .map((record) => ({
      start: record.start,
      end: record.end ?? null,
      ...(record.end && PREGNANCY_OUTCOMES.includes(record.outcome) ? { outcome: record.outcome } : {}),
    }));
}

export function createStore({ key, logKey = `${key}.log`, appName, logFields = [], settings = {}, deviceOnly = [], otherApp = null, herPhone = null, onSaveFailed = () => {}, storage = globalThis.localStorage }) {
  const defaultSettings = { theme: 'system', ...settings };
  const keyFamily = key.slice(0, key.indexOf('.') + 1);
  let lastSeen = blankLog();
  let lastOwn = null;
  let lastTexts = [];
  let unmovedLog = null;

  function blankData() {
    return {
      version: 1,
      onboarded: false,
      settings: { ...defaultSettings },
      cycleNotes: {},
      pregnancies: [],
      logs: {},
      bleedNotes: {},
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
      bleedNotes: cleanBleedNotes(raw.bleedNotes),
      ...Object.fromEntries(deviceOnly.map((name) => [name, raw[name] ?? null])),
    };
  }

  const ownPartOf = (data) => Object.fromEntries(Object.entries(data).filter(([name]) => !LOG_PARTS.includes(name)));
  const logOf = (data) => Object.fromEntries(LOG_PARTS.map((name) => [name, data[name]]));
  const holdsALog = (data) => LOG_PARTS.some((name) => Object.keys(data[name]).length > 0);

  function readSaved(from, parse) {
    const saved = storage.getItem(from);
    if (!saved) return null;
    try {
      return parse(saved);
    } catch {
      attempt(() => storage.setItem(`${from}.unreadable`, saved));
      return null;
    }
  }

  const textsOnDisk = () => [storage.getItem(key), storage.getItem(logKey), otherApp?.storageKey ? storage.getItem(otherApp.storageKey) : null, herPhone ? storage.getItem(herPhone.storageKey) : null];
  const hasNews = () => !same(textsOnDisk(), lastTexts);
  const readOwn = () => readSaved(key, (text) => normalise(JSON.parse(text)));
  const readLog = () => readSaved(logKey, parseLog) ?? blankLog();

  const writeLog = (log) => storage.setItem(logKey, JSON.stringify(log));

  // Another window may have changed a setting this one still shows as it was, so only what changed here is written.
  function writeOwn(own) {
    const disk = lastOwn && readOwn();
    const merged = disk ? { ...changesOver(disk, lastOwn, own), settings: changesOver(disk.settings, lastOwn.settings, own.settings) } : own;
    storage.setItem(key, JSON.stringify(ownPartOf(merged)));
    lastOwn = structuredClone(own);
  }

  function moveIntoSharedLog(own) {
    const log = combineLogs(readLog(), { ...blankLog(), ...logOf(own) });
    const safetyCopy = `${logKey}.before.${key}`;
    const moved = attempt(() => {
      storage.setItem(safetyCopy, storage.getItem(key));
      writeLog(log);
      writeOwn(ownPartOf(own));
    });
    if (!moved) {
      storage.removeItem(safetyCopy);
      unmovedLog = log;
    }
    return log;
  }

  const asSeenHere = (log) => logOf(normalise(otherApp?.seenHere?.(log) ?? log));
  const withHerPhone = (seen) => (herPhone?.isLinked() ? { ...seen, ...herPhone.layOver(seen) } : seen);

  // What came from her phone is only laid over the log. Taking it off first keeps it out of what gets written.
  function replaceOwnLog(data) {
    if (!herPhone?.isLinked()) {
      save(data);
      return data;
    }
    keepWhatShows(data);
    return load();
  }

  // For when the link to her phone ends and her days become part of the log here.
  function keepWhatShows(data) {
    lastSeen = asSeenHere(readLog());
    return save(data);
  }

  function load() {
    const saved = readOwn();
    lastOwn = null;
    unmovedLog = null;
    const log = saved && holdsALog(saved) ? moveIntoSharedLog(saved) : readLog();
    const seen = withHerPhone(asSeenHere(log));
    const own = ownPartOf(saved ?? blankData());
    lastSeen = structuredClone(seen);
    lastOwn = saved && structuredClone(own);
    lastTexts = textsOnDisk();
    return { ...own, ...seen };
  }

  function save(data) {
    const hadNews = hasNews();
    const edited = logOf(data);
    const own = ownPartOf(data);
    const saved = attempt(() => {
      if (unmovedLog || !same(edited, lastSeen)) {
        writeLog(applyEdits(unmovedLog ?? readLog(), lastSeen, edited, { onDayChanged: otherApp?.onDayChanged }));
        lastSeen = structuredClone(edited);
      }
      if (unmovedLog || !same(own, lastOwn)) writeOwn(own);
      unmovedLog = null;
    });
    if (!hadNews) lastTexts = textsOnDisk();
    if (!saved) onSaveFailed();
    return saved;
  }

  // Undo puts the stored log back word for word, including details only the other app shows.
  function rememberLog() {
    const text = storage.getItem(logKey);
    return () => {
      const isBack = attempt(() => (text === null ? storage.removeItem(logKey) : storage.setItem(logKey, text)));
      if (!isBack) onSaveFailed();
      return load();
    };
  }

  function writeDay(data, date, entry) {
    const clean = cleanEntry(entry);
    if (clean) data.logs[date] = clean;
    else delete data.logs[date];
    save(data);
  }

  // What he logged on a day of hers, without what she logged.
  const ownDay = (date) => asSeenHere(readLog()).logs[date] ?? null;

  // Adds to a day from her phone. Only his own part is written, and hers is laid over it again.
  function writeOwnDay(date, entry) {
    const isSaved = attempt(() => writeLog(applyEdits(readLog(), { logs: { [date]: ownDay(date) ?? undefined } }, { logs: { [date]: cleanEntry(entry) ?? undefined } }, { onDayChanged: otherApp?.onDayChanged })));
    if (!isSaved) onSaveFailed();
    return load();
  }

  function exportBackup(data) {
    const shareable = Object.fromEntries(Object.entries(data).filter(([name]) => !deviceOnly.includes(name)));
    return JSON.stringify({ ...shareable, exportedAt: new Date().toISOString(), app: appName }, null, 2);
  }

  function readBackup(text) {
    const parsed = JSON.parse(text);
    if (!isObject(parsed) || !isObject(parsed.logs)) throw new Error(`Not a ${appName} backup`);
    return normalise(parsed);
  }

  function restoreBackup(current, backup) {
    const restored = { ...backup, onboarded: true, ...Object.fromEntries(deviceOnly.map((name) => [name, current[name]])) };
    return replaceOwnLog(restored);
  }

  function readOtherAppsLog(text) {
    const parsed = JSON.parse(text);
    if (!otherApp || !isObject(parsed) || parsed.app !== otherApp.appName || !isObject(parsed.logs)) return null;
    return { ...logOf(normalise(otherApp.adapt?.(parsed) ?? parsed)), importedSettings: otherApp.settingsFrom?.(parsed) ?? {} };
  }

  function replaceLog(current, { importedSettings, ...log }) {
    const updated = { ...current, ...log, settings: { ...current.settings, ...importedSettings }, onboarded: true };
    return replaceOwnLog(updated);
  }

  function wipe() {
    const names = Array.from({ length: storage.length }, (_, index) => storage.key(index));
    for (const name of names) if (name.startsWith(keyFamily) || name.startsWith(logKey)) storage.removeItem(name);
  }

  return { load, save, hasNews, rememberLog, normalise, cleanEntry, writeDay, ownDay, writeOwnDay, exportBackup, readBackup, restoreBackup, readOtherAppsLog, replaceLog, keepWhatShows, wipe };
}
