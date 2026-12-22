import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays } from '../js/core/dates.js';
import { derivePeriods } from '../js/core/periods.js';
import { analyse } from '../js/core/analysis.js';
import { flowNote, startsNewPeriod } from '../js/core/period-status.js';

const FIRST = '2026-11-01';
const PERIOD = 'unknown';
const LAST = 'end';

function logsFrom(days) {
  return Object.fromEntries(Object.entries(days).map(([offset, flow]) => [addDays(FIRST, Number(offset)), { flow }]));
}

const shape = (periods) => periods.map(({ start, end, ended }) => ({ start, end, ended }));
const on = (offset) => addDays(FIRST, offset);

test('a day with no bleeding in the middle of a period keeps it one period', () => {
  assert.deepEqual(shape(derivePeriods(logsFrom({ 0: PERIOD, 2: PERIOD, 3: PERIOD }))), [{ start: on(0), end: on(3), ended: false }]);
});

test('a quick start that is marked over, then starts again, is a false alarm', () => {
  const logs = logsFrom({ 0: PERIOD, 1: LAST, 4: PERIOD, 5: PERIOD, 7: LAST });
  assert.deepEqual(shape(derivePeriods(logs)), [{ start: on(4), end: on(7), ended: true }]);
});

test('a one-day start marked over on the same day is a false alarm too', () => {
  const logs = logsFrom({ 0: LAST, 3: PERIOD, 4: PERIOD });
  assert.deepEqual(shape(derivePeriods(logs)), [{ start: on(3), end: on(4), ended: false }]);
});

test('two false alarms in a row still land on the real start', () => {
  const logs = logsFrom({ 0: PERIOD, 1: LAST, 3: PERIOD, 4: LAST, 6: PERIOD, 7: PERIOD, 8: PERIOD });
  assert.deepEqual(shape(derivePeriods(logs)), [{ start: on(6), end: on(8), ended: false }]);
});

test('Last day tapped straight after a Period day by mistake does not restart it', () => {
  const logs = logsFrom({ 0: PERIOD, 1: LAST, 2: PERIOD, 3: PERIOD });
  assert.deepEqual(shape(derivePeriods(logs)), [{ start: on(0), end: on(3), ended: false }]);
});

test('a real period that comes back after it ended stays one period', () => {
  const logs = logsFrom({ 0: PERIOD, 1: PERIOD, 2: PERIOD, 3: LAST, 6: PERIOD });
  assert.deepEqual(shape(derivePeriods(logs)), [{ start: on(0), end: on(6), ended: false }]);
});

test('Last day twice in a row ends the period on the later one', () => {
  const logs = logsFrom({ 0: PERIOD, 1: PERIOD, 2: PERIOD, 3: LAST, 4: LAST });
  assert.deepEqual(shape(derivePeriods(logs)), [{ start: on(0), end: on(4), ended: true }]);
});

test('Last day twice with a gap ends the period on the later one', () => {
  const logs = logsFrom({ 0: PERIOD, 1: PERIOD, 2: PERIOD, 3: LAST, 6: LAST });
  assert.deepEqual(shape(derivePeriods(logs)), [{ start: on(0), end: on(6), ended: true }]);
});

test('a stray Last day long after the period ended does not invent a new period', () => {
  const logs = logsFrom({ 0: PERIOD, 1: PERIOD, 2: PERIOD, 3: PERIOD, 4: LAST, 12: LAST });
  assert.deepEqual(analyse({ logs }, on(20)).periods.map(({ start }) => start), [on(0)]);
});

test('a lone Last day a cycle later still counts as her next period', () => {
  const logs = logsFrom({ 0: PERIOD, 1: PERIOD, 2: PERIOD, 3: LAST, 32: LAST });
  assert.deepEqual(shape(derivePeriods(logs)).map(({ start }) => start), [on(0), on(32)]);
});

test('logging the real start after a false alarm explains what happened', () => {
  const logs = logsFrom({ 0: PERIOD, 1: LAST });
  const periods = derivePeriods(logs);
  const date = on(4);
  assert.equal(flowNote(periods, date, PERIOD, startsNewPeriod(logs, date, PERIOD)), 'falseAlarm');
});
