import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/core/store.js';
import { MemoryStorage } from './fixtures.js';
import { derivePeriods } from '../js/core/periods.js';
import { myCycleLog } from '../js/edition/my-cycle-log.js';

const LOG = 'shared';
const source = { key: 'source', clean: (value) => (value === 'her' ? 'her' : 'guess'), annotatesOnly: true };

function phone({ log, own } = {}) {
  const storage = new MemoryStorage();
  if (log) storage.setItem(LOG, JSON.stringify(log));
  if (own) storage.setItem('his', JSON.stringify(own));
  const open = () => createStore({ key: 'his', logKey: LOG, appName: 'WATCHOUT!', logFields: [source], otherApp: myCycleLog, storage });
  return { storage, open, store: open(), savedLog: () => JSON.parse(storage.getItem(LOG)) };
}

const herDay = { flow: null, moods: ['happy'], symptoms: ['migraine', 'dryness', 'cramps'], cravings: [], energy: 'low', pain: 'severe', note: 'private' };

test('My Cycle days read as "She told me", and guesses made here stay guesses', () => {
  const { store } = phone({ log: { logs: { '2026-12-10': herDay, '2026-12-11': { moods: ['sad'], source: 'guess' } } } });
  const { logs } = store.load();
  assert.equal(logs['2026-12-10'].source, 'her');
  assert.deepEqual(logs['2026-12-10'].symptoms, ['migraine', 'cramps', 'energy']);
  assert.equal(logs['2026-12-11'].source, 'guess');
});

test('looking at her log and saving a setting changes nothing in it', () => {
  const log = { version: 1, logs: { '2026-12-10': herDay }, cycleNotes: {}, bleedNotes: { '2026-12-14': 'not' }, pregnancies: [{ start: '2026-01-01', end: '2026-02-01', outcome: 'ended' }] };
  const { store, savedLog } = phone({ log });
  const data = store.load();
  data.settings.theme = 'dark';
  store.save(data);
  assert.deepEqual(savedLog(), log);
});

test('editing her day here keeps her note, pain and the symptoms this app lacks', () => {
  const { store, savedLog } = phone({ log: { logs: { '2026-12-10': herDay } } });
  const data = store.load();
  store.writeDay(data, '2026-12-10', { ...data.logs['2026-12-10'], moods: ['happy', 'tired'], symptoms: ['cramps', 'bloating'] });
  const day = savedLog().logs['2026-12-10'];
  assert.deepEqual(day.moods, ['happy', 'tired']);
  assert.deepEqual(day.symptoms, ['dryness', 'cramps', 'bloating']);
  assert.equal(day.note, 'private');
  assert.equal(day.pain, 'severe');
  assert.equal(day.energy, undefined);
});

test('clearing her day here leaves only what this app cannot show, and undo puts it back', () => {
  const { store, savedLog } = phone({ log: { logs: { '2026-12-10': { flow: 'heavy', moods: ['sad'], note: 'private' }, '2026-12-11': { moods: ['sad'] } } } });
  const data = store.load();
  const before = structuredClone(data.logs['2026-12-10']);
  store.writeDay(data, '2026-12-10', {});
  store.writeDay(data, '2026-12-11', {});
  assert.equal(savedLog().logs['2026-12-10'].note, 'private');
  assert.equal(savedLog().logs['2026-12-10'].flow, undefined);
  assert.equal(savedLog().logs['2026-12-11'], undefined);
  store.writeDay(data, '2026-12-10', before);
  assert.equal(savedLog().logs['2026-12-10'].flow, 'heavy');
});

test('a day added by the other app in the meantime is not lost', () => {
  const { store, open, savedLog } = phone();
  const data = store.load();
  const other = open();
  const theirs = other.load();
  other.writeDay(theirs, '2026-12-01', { flow: 'heavy', source: 'her' });
  assert.equal(store.hasNews(), true);
  store.writeDay(data, '2026-12-05', { moods: ['happy'], source: 'guess' });
  assert.deepEqual(Object.keys(savedLog().logs).sort(), ['2026-12-01', '2026-12-05']);
});

test('bleeding she said was not a period stays out until it is marked as one here', () => {
  const { store } = phone({ log: { bleedNotes: { '2026-12-14': 'not' }, logs: { '2026-12-14': { flow: 'light' } } } });
  const data = store.load();
  assert.equal(derivePeriods(data.logs).length, 0);
  store.writeDay(data, '2026-12-14', { ...data.logs['2026-12-14'], flow: 'unknown' });
  assert.equal(derivePeriods(store.load().logs).length, 1);
});

test('the old separate log joins hers without overruling it', () => {
  const log = { logs: { '2026-11-30': { flow: 'heavy', moods: ['happy'] } } };
  const own = { onboarded: true, settings: {}, logs: { '2026-11-28': { flow: 'unknown', source: 'guess' }, '2026-11-30': { flow: 'light', moods: ['angry'], symptoms: ['cramps'], source: 'guess' }, '2026-12-20': { moods: ['irritable'], source: 'guess' } } };
  const { logs } = phone({ log, own }).store.load();
  assert.deepEqual(Object.keys(logs).sort(), ['2026-11-30', '2026-12-20']);
  assert.deepEqual([logs['2026-11-30'].flow, logs['2026-11-30'].source], ['heavy', 'her']);
  assert.deepEqual(logs['2026-11-30'].moods, ['happy']);
  assert.deepEqual(logs['2026-11-30'].symptoms, ['cramps']);
  assert.equal(logs['2026-12-20'].source, 'guess');
});

test('restoring a backup replaces the days shown here', () => {
  const { store } = phone({ log: { logs: { '2026-12-01': { flow: 'heavy' } } } });
  const data = store.load();
  store.restoreBackup(data, store.readBackup(JSON.stringify({ logs: { '2026-10-01': { flow: 'light' } } })));
  assert.deepEqual(Object.keys(store.load().logs), ['2026-10-01']);
});
