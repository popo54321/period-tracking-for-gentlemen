import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanImportantDays, importantDaysOn, lastEmojiIn, nextOccurrence, upcomingImportantDays, reminderDates } from '../js/core/important-days.js';
import { calendarFile } from '../js/core/calendar-file.js';

const birthday = { id: 'a', kind: 'birthday', name: 'Her birthday', date: '1995-02-10', yearly: true };

test('a yearly day comes round again next year once it has passed', () => {
  assert.equal(nextOccurrence(birthday, '2026-12-22'), '2027-02-10');
  assert.equal(nextOccurrence(birthday, '2026-02-10'), '2026-02-10');
});

test('a one-off day stops once it has passed', () => {
  const trip = { ...birthday, yearly: false, date: '2026-12-30' };
  assert.equal(nextOccurrence(trip, '2026-12-22'), '2026-12-30');
  assert.equal(nextOccurrence(trip, '2026-12-31'), null);
});

test('upcoming days are sorted and limited to the window', () => {
  const days = [birthday, { ...birthday, id: 'b', date: '2020-12-25' }];
  const upcoming = upcomingImportantDays(days, '2026-12-22', 45);
  assert.deepEqual(upcoming.map((day) => [day.id, day.inDays]), [['b', 3]]);
});

test('reminders land 6 weeks, a month, 2 weeks, a week and 3 days before', () => {
  assert.deepEqual(reminderDates('2027-02-10').map(({ date }) => date), ['2026-12-30', '2027-01-11', '2027-01-27', '2027-02-03', '2027-02-07']);
});

test('bad saved days are dropped', () => {
  assert.deepEqual(cleanImportantDays([null, { id: 'x', kind: 'nope', date: '2026-01-01' }, birthday]), [birthday]);
  assert.deepEqual(cleanImportantDays('junk'), []);
});

test('the calendar file is valid iCalendar with alarms and yearly repeats', () => {
  const file = calendarFile({
    name: 'WATCHOUT!',
    now: new Date('2026-12-22T10:00:00Z'),
    events: [{ uid: 'a@watchout', date: '2027-02-10', title: 'Her birthday, in 2 weeks; get a gift', yearly: true, description: '🎁 '.repeat(40) }],
  });
  assert.ok(file.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(file.endsWith('END:VCALENDAR\r\n'));
  assert.match(file, /DTSTART;VALUE=DATE:20270210\r\nDTEND;VALUE=DATE:20270211/);
  assert.match(file, /SUMMARY:Her birthday\\, in 2 weeks\\; get a gift/);
  assert.match(file, /RRULE:FREQ=YEARLY/);
  assert.match(file, /TRIGGER:PT9H/);
  assert.ok(file.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75));
});

test('a yearly day first happening next year is not announced a year early', () => {
  assert.equal(nextOccurrence({ ...birthday, date: '2027-12-30' }, '2026-12-23'), '2027-12-30');
});

test('a 29 February birthday falls on the 28th in ordinary years', () => {
  const leapling = { ...birthday, date: '1996-02-29' };
  assert.equal(nextOccurrence(leapling, '2027-02-01'), '2027-02-28');
  assert.equal(nextOccurrence(leapling, '2028-02-01'), '2028-02-29');
  const file = calendarFile({ name: 'WATCHOUT!', events: [{ uid: 'a', date: leapling.date, title: 'Birthday', yearly: true }] });
  assert.match(file, /RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1/);
});

test('a name that is not text is dropped', () => {
  assert.equal(cleanImportantDays([{ ...birthday, name: { toString: 1 } }])[0].name, '');
});

test('a day of his own keeps the emoji he chose, and older ones get the star', () => {
  const own = { ...birthday, kind: 'other', name: 'First trip' };
  assert.equal(cleanImportantDays([{ ...own, emoji: '✈️' }])[0].emoji, '✈️');
  assert.equal(cleanImportantDays([own])[0].emoji, '⭐');
  assert.equal(cleanImportantDays([{ ...own, emoji: '<b>' }])[0].emoji, '⭐');
  assert.equal('emoji' in cleanImportantDays([birthday])[0], false);
});

test('the last emoji typed wins, whole, and plain text is no emoji', () => {
  for (const emoji of ['❤️', '👨‍👩‍👧', '🇹🇭', '👍🏽', '1️⃣']) assert.equal(lastEmojiIn(`a⭐${emoji} b`), emoji);
  for (const text of ['', 'abc', '12', null]) assert.equal(lastEmojiIn(text), null);
});

test('a yearly day is marked every year from its date, a one-off once', () => {
  const on = (day, date) => importantDaysOn([day], date).length;
  const leap = { ...birthday, date: '2024-02-29', yearly: true };
  assert.deepEqual(['2023-02-28', '2024-02-29', '2025-02-28', '2028-02-28', '2028-02-29'].map((date) => on(leap, date)), [0, 1, 1, 0, 1]);
  const once = { ...leap, date: '2026-05-01', yearly: false };
  assert.deepEqual(['2026-05-01', '2027-05-01'].map((date) => on(once, date)), [1, 0]);
});
