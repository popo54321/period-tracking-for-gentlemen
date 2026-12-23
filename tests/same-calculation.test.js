import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// WATCHOUT! and My Cycle hold the same copy of these files, so the same log always gives the same dates in both.
// After changing one, copy it and this test to the other app, then put the new fingerprint in both.
const SHARED = ['analysis', 'assessment', 'cycle-facts', 'cycle-length', 'cycles', 'dates', 'fertility', 'mood-pattern', 'period-status', 'periods', 'phases', 'pregnancy', 'set-aside', 'statistics'];
const FINGERPRINT = '9a9f85fcaf79b4e5';

test('the calculation is the same in WATCHOUT! and My Cycle', () => {
  const hash = createHash('sha256');
  for (const name of SHARED) hash.update(readFileSync(new URL(`../js/core/${name}.js`, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
  assert.equal(hash.digest('hex').slice(0, 16), FINGERPRINT, 'Copy js/core changes to the other app, then update FINGERPRINT in both.');
});
