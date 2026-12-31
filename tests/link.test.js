import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { lock, newCode, openedByCode, randomText, readCode, unlock } from '../js/link/parcel.js';

// Both apps hold the same copy of these files, or one couldn't open what the other locked.
// After changing one, copy it and this test to the other app, then put the new fingerprint in both.
const FINGERPRINT = '063e2e9bac3c3eed';

test('both apps lock, unlock and find the relay in the same way', () => {
  const hash = createHash('sha256');
  for (const name of ['parcel', 'relay']) hash.update(readFileSync(new URL(`../js/link/${name}.js`, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
  assert.equal(hash.digest('hex').slice(0, 16), FINGERPRINT);
});

test('a code is found in a whole message, in small letters and with other dashes', () => {
  const code = newCode();
  const plain = code.replaceAll('-', '');
  assert.equal(readCode(code), plain);
  assert.equal(readCode(`My code for WATCHOUT!: ${code}\nOpen Settings, then Link to her phone, and paste it.`), plain);
  assert.equal(readCode(` ${code.toLowerCase().replaceAll('-', ' ')} `), plain);
  assert.equal(readCode(code.replaceAll('-', '–')), plain);
  assert.equal(readCode(plain), plain);
  assert.equal(readCode(code.slice(0, 12)), null);
  assert.equal(readCode(''), null);
});

test('both phones work out the same place and key from the code, and another code gives others', async () => {
  const code = newCode();
  assert.deepEqual(await openedByCode(code), await openedByCode(code.toLowerCase()));
  assert.notEqual((await openedByCode(code)).id, (await openedByCode(newCode())).id);
});

test('only the right key and label open a parcel, and the log can\'t be read in it', async () => {
  const key = randomText(32);
  const parcel = await lock({ note: 'very private' }, key, 'box:a:1');
  assert.deepEqual(await unlock(parcel, key, 'box:a:1'), { note: 'very private' });
  assert.ok(!Buffer.from(parcel).toString('latin1').includes('private'));
  await assert.rejects(unlock(parcel, randomText(32), 'box:a:1'));
  await assert.rejects(unlock(parcel, key, 'box:a:2'));
});
