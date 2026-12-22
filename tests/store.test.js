import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/core/store.js';
import { MemoryStorage } from './fixtures.js';

const KEY = 'test.v1';

const yesOrNothing = (value) => (value === true ? true : undefined);
const annotation = (value) => (typeof value === 'string' ? value : undefined);

function makeStore(storage = new MemoryStorage()) {
  const store = createStore({
    key: KEY,
    appName: 'Test',
    logFields: [{ key: 'pill', clean: yesOrNothing }, { key: 'source', clean: annotation, annotatesOnly: true }],
    settings: { reminders: false, nickname: '' },
    deviceOnly: ['secret'],
    storage,
  });
  return { store, storage };
}

test('a new phone starts with blank data and default settings', () => {
  const { store } = makeStore();
  const data = store.load();
  assert.equal(data.onboarded, false);
  assert.deepEqual(data.settings, { theme: 'system', reminders: false, nickname: '' });
  assert.deepEqual(data.logs, {});
  assert.equal(data.secret, null);
});

test('a single mood saved by the old app becomes a list of moods', () => {
  const { store } = makeStore();
  assert.deepEqual(store.cleanEntry({ mood: 'tired' }).moods, ['tired']);
  assert.deepEqual(store.cleanEntry({ mood: 'tired', moods: ['happy'] }).moods, ['happy']);
});

test('logged cravings also tick the cravings symptom', () => {
  const { store } = makeStore();
  assert.deepEqual(store.cleanEntry({ cravings: ['salty'] }).symptoms, ['cravings']);
});

test('a day with nothing on it is removed', () => {
  const { store } = makeStore();
  const data = store.load();
  store.writeDay(data, '2026-12-01', { flow: 'medium' });
  assert.ok(data.logs['2026-12-01']);
  store.writeDay(data, '2026-12-01', { flow: null, moods: [] });
  assert.equal(data.logs['2026-12-01'], undefined);
});

test('a note-only field keeps a day only alongside something else', () => {
  const { store } = makeStore();
  assert.equal(store.cleanEntry({ source: 'guess' }), null);
  assert.equal(store.cleanEntry({ moods: ['happy'], source: 'guess' }).source, 'guess');
  assert.equal(store.cleanEntry({ pill: true }).pill, true);
  assert.equal('pill' in store.cleanEntry({ moods: ['happy'], pill: 'yes' }), false);
});

test('bad values are cleaned out when loading', () => {
  const storage = new MemoryStorage();
  storage.setItem(KEY, JSON.stringify({
    onboarded: 1,
    settings: { theme: 'purple', reminders: 'yes', nickname: 42 },
    logs: { 'not-a-date': { flow: 'heavy' }, '2026-12-01': { flow: 'gushing', moods: ['happy', 'happy', 7] } },
    pregnancies: [{ start: '2026-01-01' }, { start: 'soon' }],
    leftover: 'from an old version',
  }));
  const data = makeStore(storage).store.load();
  assert.equal(data.onboarded, true);
  assert.deepEqual(data.settings, { theme: 'system', reminders: false, nickname: '' });
  assert.deepEqual(data.logs, { '2026-12-01': { flow: null, moods: ['happy'], symptoms: [], cravings: [] } });
  assert.deepEqual(data.pregnancies, [{ start: '2026-01-01', end: null }]);
  assert.equal('leftover' in data, false);
});

test('unreadable saved data is set aside, never thrown away', () => {
  const storage = new MemoryStorage();
  storage.setItem(KEY, '{broken');
  const data = makeStore(storage).store.load();
  assert.deepEqual(data.logs, {});
  assert.equal(storage.getItem(`${KEY}.unreadable`), '{broken');
});

test('a backup leaves out device-only data and restoring keeps this phone\'s copy', () => {
  const { store } = makeStore();
  const data = { ...store.load(), onboarded: true, secret: 'this phone' };
  store.writeDay(data, '2026-12-01', { flow: 'light' });
  const backup = store.exportBackup(data);
  assert.equal(JSON.parse(backup).secret, undefined);

  const otherPhone = { ...store.load(), secret: 'other phone' };
  const restored = store.restoreBackup(otherPhone, store.readBackup(backup));
  assert.equal(restored.secret, 'other phone');
  assert.equal(restored.logs['2026-12-01'].flow, 'light');
  assert.deepEqual(store.load(), restored);
});

test('a file that is not a backup is refused', () => {
  const { store } = makeStore();
  assert.throws(() => store.readBackup('{"hello":"world"}'), /Not a Test backup/);
  assert.throws(() => store.readBackup('not json'));
});

test('wiping removes the saved data', () => {
  const { store, storage } = makeStore();
  store.save(store.load());
  store.wipe();
  assert.equal(storage.getItem(KEY), null);
});

test('feature settings survive being saved and loaded', () => {
  const defaults = { birthControl: '', importantDays: [], cheatSheet: {}, training: false, trainingUnlocked: false };
  const changed = { birthControl: 'pill', importantDays: [{ id: 'a', kind: 'birthday', name: 'Her birthday', date: '1996-01-15', yearly: true }], training: true, trainingUnlocked: true, cheatSheet: { comfortFood: 'Ramen', treat: '', helps: '', avoid: '' } };
  const storage = new MemoryStorage();
  const store = createStore({ key: KEY, appName: 'Test', settings: defaults, storage });
  const data = store.load();
  Object.assign(data.settings, changed);
  store.save(data);
  const reloaded = store.load().settings;
  for (const [name, value] of Object.entries(changed)) assert.deepEqual(reloaded[name], value, name);
});

const OTHER = { appName: 'Other' };

test('a log from the other app replaces the log and keeps this app\'s settings', () => {
  const store = createStore({ key: KEY, appName: 'Test', settings: { nickname: '' }, deviceOnly: ['secret'], otherApp: OTHER, storage: new MemoryStorage() });
  const current = { ...store.load(), settings: { theme: 'dark', nickname: 'Mine' }, secret: 'this phone', logs: { '2026-10-01': { flow: 'light' } } };
  const log = store.readOtherAppsLog(JSON.stringify({ app: 'Other', settings: { theme: 'light', nickname: 'Theirs' }, logs: { '2026-12-01': { flow: 'heavy' } }, pregnancies: [{ start: '2026-01-01', end: '2026-02-01' }] }));
  const updated = store.replaceLog(current, log);
  assert.deepEqual(updated.settings, { theme: 'dark', nickname: 'Mine' });
  assert.equal(updated.secret, 'this phone');
  assert.deepEqual(Object.keys(updated.logs), ['2026-12-01']);
  assert.equal(updated.pregnancies.length, 1);
  assert.deepEqual(store.load(), updated);
});

test('this app\'s own backup is not mistaken for the other app\'s', () => {
  const store = createStore({ key: KEY, appName: 'Test', otherApp: OTHER, storage: new MemoryStorage() });
  assert.equal(store.readOtherAppsLog(store.exportBackup(store.load())), null);
});
