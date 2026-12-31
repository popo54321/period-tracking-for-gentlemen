import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStorage } from './fixtures.js';

globalThis.localStorage = new MemoryStorage();
const { herPhoneLog } = await import('../js/edition/her-phone-log.js');
const { myCycleLog } = await import('../js/edition/my-cycle-log.js');
const { sourceSection } = await import('../js/edition/features/log-source.js');
const { createStore } = await import('../js/core/store.js');

const day = (entry) => ({ flow: null, moods: [], symptoms: [], cravings: [], ...entry });

function phoneWith(hisLogs, herBackup) {
  localStorage.setItem('watchout.v1', JSON.stringify({ onboarded: true, settings: {} }));
  localStorage.setItem('cyclelog.v1', JSON.stringify({ logs: hisLogs }));
  const store = createStore({ key: 'watchout.v1', logKey: 'cyclelog.v1', appName: 'WATCHOUT!', logFields: sourceSection.fields, settings: { herAnswers: {} }, otherApp: myCycleLog, herPhone: herPhoneLog });
  if (herBackup) herPhoneLog.keep(store.readOtherAppsLog(JSON.stringify({ app: 'My Cycle', settings: {}, ...herBackup })));
  else herPhoneLog.forget();
  return store;
}
const written = () => JSON.parse(localStorage.getItem('cyclelog.v1')).logs;

test('her day covers his guess, and his guess comes back when she clears the day', () => {
  const store = phoneWith({ '2026-12-20': day({ moods: ['angry'], source: 'guess' }) }, { logs: { '2026-12-20': { moods: ['tired'] } } });
  const seen = store.load().logs['2026-12-20'];
  assert.deepEqual([seen.moods, seen.source], [['tired'], 'her']);
  assert.ok(herPhoneLog.hasDay('2026-12-20'));
  herPhoneLog.keep({ ...store.readOtherAppsLog(JSON.stringify({ app: 'My Cycle', logs: {} })) });
  assert.deepEqual(store.load().logs['2026-12-20'].moods, ['angry']);
  assert.ok(!herPhoneLog.hasDay('2026-12-20'));
});

test('he can log other days, and her days are never written into his log', () => {
  const store = phoneWith({}, { logs: { '2026-12-20': { flow: 'medium' } } });
  const data = store.load();
  store.writeDay(data, '2026-12-19', day({ moods: ['sad'], source: 'guess' }));
  assert.deepEqual(Object.keys(written()), ['2026-12-19']);
  assert.deepEqual(Object.keys(store.load().logs).sort(), ['2026-12-19', '2026-12-20']);
});

test('a period he logged close to hers gives way, but the mood he logged that day stays', () => {
  const store = phoneWith({ '2026-12-05': day({ flow: 'unknown', moods: ['sad'], source: 'guess' }), '2026-11-05': day({ flow: 'unknown', source: 'guess' }) }, { logs: { '2026-12-07': { flow: 'medium' } } });
  const { logs } = store.load();
  assert.equal(logs['2026-12-05'].flow, null);
  assert.deepEqual(logs['2026-12-05'].moods, ['sad']);
  assert.equal(logs['2026-11-05'].flow, 'unknown');
  assert.equal(written()['2026-12-05'].flow, 'unknown');
});

test('her private notes and pain details are dropped when the log arrives', () => {
  phoneWith({}, { logs: { '2026-12-20': { flow: 'medium', note: 'mine alone', pain: 'severe' } } });
  assert.doesNotMatch(localStorage.getItem(herPhoneLog.storageKey), /mine alone|severe/);
});

test('her pregnancy mode replaces his', () => {
  const store = phoneWith({}, { logs: {}, pregnancies: [{ start: '2026-12-01', end: null }] });
  assert.equal(store.load().pregnancies.length, 1);
});

test('keeping her days when unlinking makes them part of his log', () => {
  const store = phoneWith({}, { logs: { '2026-12-20': { moods: ['tired'] } } });
  assert.equal(store.keepWhatShows(structuredClone(store.load())), true);
  herPhoneLog.forget();
  assert.deepEqual(store.load().logs['2026-12-20'].moods, ['tired']);
  assert.ok(!herPhoneLog.hasDay('2026-12-20'));
});

test('importing a backup while linked leaves her days on top', () => {
  const store = phoneWith({}, { logs: { '2026-12-20': { moods: ['tired'] } } });
  const backup = store.readBackup(JSON.stringify({ logs: { '2026-12-20': { moods: ['happy'] }, '2026-12-18': { moods: ['fine'] } } }));
  const { logs } = store.restoreBackup(store.load(), backup);
  assert.deepEqual([logs['2026-12-20'].moods, logs['2026-12-18'].moods], [['tired'], ['fine']]);
  assert.deepEqual(written()['2026-12-20'].moods, ['happy']);
});
