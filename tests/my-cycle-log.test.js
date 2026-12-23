import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/core/store.js';
import { analyse } from '../js/core/analysis.js';
import { cycleOptions } from '../js/core/cycle-facts.js';
import { factsFromMyCycle, myCycleLog } from '../js/edition/my-cycle-log.js';
import { MemoryStorage } from './fixtures.js';

const source = { key: 'source', clean: (value) => (value === 'her' ? 'her' : 'guess'), annotatesOnly: true };

function bringIn(backup) {
  const store = createStore({ key: 'test', appName: 'WATCHOUT!', logFields: [source], otherApp: myCycleLog, storage: new MemoryStorage() });
  return store.readOtherAppsLog(JSON.stringify({ app: 'My Cycle', ...backup }));
}

test('every day from My Cycle counts as "She told me"', () => {
  const { logs } = bringIn({ logs: { '2026-12-01': { flow: 'heavy' }, '2026-12-10': { moods: ['happy'] }, '2026-12-11': { symptoms: ['cramps'], source: 'guess' } } });
  assert.deepEqual(Object.values(logs).map((entry) => entry.source), ['her', 'her', 'her']);
});

test('symptoms this app has come across, and the rest are left out', () => {
  const { logs } = bringIn({ logs: { '2026-12-01': { symptoms: ['migraine', 'nausea', 'anxious', 'dryness'], energy: 'low' }, '2026-12-02': { symptoms: ['dryness'] } } });
  assert.deepEqual(logs['2026-12-01'].symptoms, ['migraine', 'nausea', 'energy']);
  assert.deepEqual(logs['2026-12-01'].moods, ['anxious']);
  assert.equal(logs['2026-12-02'], undefined);
});

test('her private notes and pain details are not kept', () => {
  const { logs } = bringIn({ logs: { '2026-12-01': { flow: 'light', note: 'private', pain: 'severe', signs: ['clots'] }, '2026-12-05': { note: 'private' } } });
  assert.doesNotMatch(JSON.stringify(logs), /private|severe|clots/);
  assert.deepEqual(Object.keys(logs), ['2026-12-01']);
});

test('bleeding she said was not a period does not become one', () => {
  const log = bringIn({ bleedNotes: { '2026-12-14': 'not' }, logs: { '2026-12-01': { flow: 'medium' }, '2026-12-02': { flow: 'end' }, '2026-12-14': { flow: 'light' }, '2026-12-15': { flow: 'light' }, '2026-12-29': { flow: 'medium' } } });
  assert.deepEqual(analyse(log, '2026-12-30').periods.map(({ start }) => start), ['2026-12-01', '2026-12-29']);
});

test('her answers that change the predictions come with the log, and nothing else from her settings does', () => {
  const { importedSettings } = bringIn({ logs: {}, settings: { contraception: 'none', irregular: true, hormonesOffOn: '2026-10-01', theme: 'dark', ttc: true } });
  assert.deepEqual(importedSettings, { herAnswers: { contraception: 'none', irregular: true, hormonesOffOn: '2026-10-01' } });
  assert.deepEqual(cycleOptions(importedSettings.herAnswers), { phasesApply: true, cyclesVary: true, perimenopause: false, hormonesOffOn: '2026-10-01' });
});

test('My Cycle answers are read only once it is set up on this phone', () => {
  const storage = new MemoryStorage();
  assert.equal(factsFromMyCycle(storage), null);
  storage.setItem('mycycle.v1', 'not json');
  assert.equal(factsFromMyCycle(storage), null);
  storage.setItem('mycycle.v1', JSON.stringify({ onboarded: false, settings: { irregular: true } }));
  assert.equal(factsFromMyCycle(storage), null);
  storage.setItem('mycycle.v1', JSON.stringify({ onboarded: true, settings: { irregular: true, ttc: true } }));
  assert.deepEqual(factsFromMyCycle(storage), { irregular: true });
});
