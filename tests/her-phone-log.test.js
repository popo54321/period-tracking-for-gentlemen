import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStorage } from './fixtures.js';

globalThis.localStorage = new MemoryStorage();
const { herPhoneLog } = await import('../js/edition/her-phone-log.js');
const { myCycleLog } = await import('../js/edition/my-cycle-log.js');
const { detailsFrom, groupsOf, lineOf, answerRows } = await import('../js/edition/her-details.js');
const { sourceSection } = await import('../js/edition/features/log-source.js');
const { createStore } = await import('../js/core/store.js');

const day = (entry) => ({ flow: null, moods: [], symptoms: [], cravings: [], ...entry });

function phoneWith(hisLogs, herBackup) {
  localStorage.setItem('watchout.v1', JSON.stringify({ onboarded: true, settings: {} }));
  localStorage.setItem('cyclelog.v1', JSON.stringify({ logs: hisLogs }));
  const store = createStore({ key: 'watchout.v1', logKey: 'cyclelog.v1', appName: 'WATCHOUT!', logFields: sourceSection.fields, settings: { herAnswers: {} }, otherApp: myCycleLog, herPhone: herPhoneLog });
  const sent = { app: 'My Cycle', settings: {}, ...herBackup };
  if (herBackup) herPhoneLog.keep({ ...store.readOtherAppsLog(JSON.stringify(sent)), details: detailsFrom(sent) });
  else herPhoneLog.forget();
  return store;
}
const written = () => JSON.parse(localStorage.getItem('cyclelog.v1')).logs;

test('her choices come first with his after them, and only his are left when she clears the day', () => {
  const store = phoneWith({ '2026-12-20': day({ moods: ['angry'], source: 'guess' }) }, { logs: { '2026-12-20': { moods: ['tired'] } } });
  const seen = store.load().logs['2026-12-20'];
  assert.deepEqual([seen.moods, seen.source], [['tired', 'angry'], 'her']);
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
  assert.deepEqual([logs['2026-12-20'].moods, logs['2026-12-18'].moods], [['tired', 'happy'], ['fine']]);
  assert.deepEqual(written()['2026-12-20'].moods, ['happy']);
});

const FULL_DAY = { flow: 'heavy', moods: ['tired'], symptoms: ['cravings', 'hot_flushes', 'something_new'], cravings: ['chocolate'], pain: 'severe', limited: true, signs: ['clots', 'sexPain'], energy: 'low', pill: true, helped: ['heat'], note: 'Stay in tonight?' };

test('every detail of her day shows', () => {
  phoneWith({}, { logs: { '2026-12-20': FULL_DAY } });
  const seen = herPhoneLog.day('2026-12-20');
  assert.deepEqual({ ...seen }, FULL_DAY);
  const labels = groupsOf(seen).flatMap(({ items }) => items.map(({ label }) => label));
  for (const label of ['Period, heavy', 'Severe', 'It stopped her doing things', 'Clots bigger than a large coin (2.5 cm)', 'Pain during or after sex', 'Low', 'Took her pill', 'Tired', 'Hot flushes', 'Something new', 'Chocolate', 'Heat']) assert.ok(labels.includes(label), label);
  assert.match(lineOf(seen), /Pain: severe, it stopped her/);
});

test('a day with only a note is hers and locked, and leaves nothing in his log when he unlinks', () => {
  const store = phoneWith({ '2026-12-20': day({ moods: ['angry'], source: 'guess' }) }, { logs: { '2026-12-20': { note: 'just this' } } });
  const data = store.load();
  assert.ok(herPhoneLog.hasDay('2026-12-20') && herPhoneLog.hasDetails('2026-12-20'));
  assert.deepEqual(data.logs['2026-12-20'].moods, ['angry']);
  store.keepWhatShows(structuredClone(data));
  herPhoneLog.forget();
  assert.doesNotMatch(localStorage.getItem('cyclelog.v1'), /just this/);
});

test('her answers show too, and odd values are left out', () => {
  phoneWith({}, { logs: { nonsense: FULL_DAY, '2026-12-20': { note: 5, signs: 'x', pain: {} } }, settings: { ttc: true, contraception: 'none', theme: 'dark' }, pregnancies: [{ start: '2026-01-01', end: '2026-02-01', outcome: 'ended' }] });
  assert.deepEqual(herPhoneLog.days(), []);
  const rows = answerRows(herPhoneLog.everythingElse(), (date) => date);
  assert.ok(rows.some(([label, value]) => label === 'Trying for a baby' && value === 'Yes'));
  assert.ok(rows.some(([, value]) => value === '2026-01-01 to 2026-02-01. The pregnancy ended'));
  assert.doesNotMatch(JSON.stringify(rows), /dark/);
});

test('the same log sent again is no news', () => {
  phoneWith({}, { logs: {} });
  assert.equal(herPhoneLog.keep({ logs: {}, sentAt: 'a' }), true);
  assert.equal(herPhoneLog.keep({ logs: {}, sentAt: 'b' }), false);
});


test('what he adds to her day is stored as his alone, with his own source', () => {
  const store = phoneWith({}, { logs: { '2026-12-20': { flow: 'medium', moods: ['tired'] } } });
  const { logs } = store.writeOwnDay('2026-12-20', day({ moods: ['sad'], source: 'guess' }));
  assert.deepEqual([logs['2026-12-20'].flow, logs['2026-12-20'].moods], ['medium', ['tired', 'sad']]);
  assert.deepEqual([written()['2026-12-20'].moods, written()['2026-12-20'].source, written()['2026-12-20'].flow], [['sad'], 'guess', null]);
  store.writeOwnDay('2026-12-20', {});
  assert.deepEqual(written(), {});
});

const flowAfterReopening = (hisLogs, hers, date) => phoneWith(hisLogs, { logs: hers }).load().logs[date]?.flow ?? null;
const lastDay = (date) => ({ [date]: day({ flow: 'end', source: 'her' }) });

test('the last day he logs for a period she started is still there after reopening', () => {
  assert.equal(flowAfterReopening(lastDay('2026-12-30'), { '2026-12-26': { flow: 'medium' } }, '2026-12-30'), 'end');
  const onHerDay = { '2026-12-26': { flow: 'medium' }, '2026-12-30': { moods: ['tired'] } };
  assert.equal(flowAfterReopening(lastDay('2026-12-30'), onHerDay, '2026-12-30'), 'end');
});

test('his last day gives way when she logged later bleeding or her own last day', () => {
  assert.equal(flowAfterReopening(lastDay('2026-12-28'), { '2026-12-26': { flow: 'medium' }, '2026-12-30': { flow: 'light' } }, '2026-12-28'), null);
  assert.equal(flowAfterReopening(lastDay('2026-12-30'), { '2026-12-26': { flow: 'medium' }, '2026-12-28': { flow: 'end' } }, '2026-12-30'), null);
  assert.equal(flowAfterReopening(lastDay('2026-12-26'), { '2026-12-26': { flow: 'medium' } }, '2026-12-26'), 'medium');
});

test('a period day of his never moves the start of hers, and never joins two of hers', () => {
  const his = { '2026-12-24': day({ flow: 'unknown', source: 'guess' }) };
  assert.equal(flowAfterReopening(his, { '2026-12-26': { flow: 'medium' } }, '2026-12-24'), null);
  assert.equal(flowAfterReopening(his, { '2026-12-16': { flow: 'medium' }, '2026-12-26': { flow: 'medium' } }, '2026-12-24'), null);
});

test('a period he logs on a day she logged without one counts like on any other day', () => {
  assert.equal(flowAfterReopening({ '2026-12-20': day({ flow: 'unknown', source: 'guess' }) }, { '2026-12-20': { moods: ['happy'] } }, '2026-12-20'), 'unknown');
});
