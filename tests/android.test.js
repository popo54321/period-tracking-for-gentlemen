import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../js/core/store.js';
import { deviceStorage, isAndroidApp } from '../js/ui/android.js';

const ROOT = new URL('..', import.meta.url).pathname;
const JAVA = join(ROOT, 'android/java/io/github/popo54321/cycleapp');
const read = (name) => readFileSync(join(ROOT, name), 'utf8').replaceAll('\r\n', '\n');

const setting = (name) => read('js/edition/edition.js').match(new RegExp(`${name}: '([^']+)'`))[1];
const edition = { id: setting('id'), version: setting('version'), storageKey: setting('storageKey') };

// Everything about the Android app except App.java is the same in both apps, and the page's side of it too.
// After changing one of these, copy it and this test to the other app, then put the new fingerprint in both.
const SHARED = ['js/ui/android.js', 'js/app/android.js', 'android/build.sh', 'android/tools/stage.mjs', 'android/tools/keystore.sh', 'android/shell-version', 'android/tests/JavaTest.java', 'android/tests/java.sh', 'android/tests/phone.mjs'];
const FINGERPRINT = '66daf23e252a5574';

test('the Android side is the same in WATCHOUT! and My Cycle', () => {
  const java = readdirSync(JAVA).filter((name) => name !== 'App.java').sort().map((name) => `android/java/io/github/popo54321/cycleapp/${name}`);
  const hash = createHash('sha256');
  for (const name of [...SHARED, ...java]) hash.update(read(name));
  assert.equal(hash.digest('hex').slice(0, 16), FINGERPRINT, 'Copy the change to the other app, then update FINGERPRINT in both.');
});

test('the Android app keeps its data where the page looks for it', () => {
  const app = read('android/java/io/github/popo54321/cycleapp/App.java');
  const manifest = read('android/AndroidManifest.xml');
  const id = manifest.match(/package="([\w.]+)"/)[1];
  const other = app.match(/OTHER_PACKAGE = "([\w.]+)"/)[1];
  assert.match(app, new RegExp(`OWN_KEY = "${edition.storageKey}"`));
  assert.match(app, new RegExp(`OTHER_KEY = "${edition.storageKey === 'mycycle.v1' ? 'watchout.v1' : 'mycycle.v1'}"`));
  assert.match(manifest, new RegExp(`android:authorities="${id}\\.log"`));
  assert.match(manifest, new RegExp(`<package android:name="${other}"`));
  // WATCHOUT! keeps its PIN beside its settings, so My Cycle must never get to read those.
  assert.match(app, new RegExp(`SHARES_ANSWERS = ${edition.id === 'mycycle'};`));
});

test('the Android app lets the page reach the relay and nothing else', () => {
  const page = read('android/java/io/github/popo54321/cycleapp/PageClient.java');
  const relay = new URL(read('js/link/relay.js').match(/RELAY = '([^']+)'/)[1]);
  assert.equal(page.match(/RELAY_HOST = "([^"]+)"/)[1], relay.host);
  assert.match(page, /connect-src 'self' https:\/\/" \+ RELAY_HOST \+ ";/);
  // The Android app keeps its data in its own files, so nothing in the page may go to the browser's storage directly.
  const scripts = readdirSync(join(ROOT, 'js'), { recursive: true }).filter((name) => name.endsWith('.js') && !/^(ui.android|core.store)\.js$/.test(name));
  assert.deepEqual(scripts.filter((name) => /localStorage/.test(read(join('js', name)))), []);
});

test('everything in the offline list goes into the Android app, with a build number from the version', () => {
  const folder = mkdtempSync(join(tmpdir(), 'stage-'));
  try {
    const [version, build] = execFileSync(process.execPath, [join(ROOT, 'android/tools/stage.mjs'), folder], { encoding: 'utf8' }).split(' ');
    const [major, minor, patch] = edition.version.split('.').map(Number);
    assert.equal(version, edition.version);
    assert.equal(Number(build), major * 10000 + minor * 100 + patch);
    for (const name of ['index.html', 'css/app.css', 'js/main.js', 'js/app/android.js']) assert.ok(existsSync(join(folder, name)), name);
    assert.equal(JSON.parse(readFileSync(join(folder, 'page.json'), 'utf8')).version, edition.version);
  } finally {
    rmSync(folder, { recursive: true });
  }
});

function fakePhone(t, { isFull = false } = {}) {
  const saved = new Map();
  globalThis.AndroidApp = {
    read: (name) => saved.get(name) ?? null,
    write: (name, text) => !isFull && Boolean(saved.set(name, text)),
    remove: (name) => saved.delete(name),
    names: () => JSON.stringify([...saved.keys()]),
    otherKey: () => 'other.v1',
    otherSettings: () => '{"onboarded":true}',
  };
  t.after(() => { delete globalThis.AndroidApp; });
  return saved;
}

test('in the Android app everything is kept in the app\'s own files, and erasing clears them', (t) => {
  assert.equal(isAndroidApp(), false);
  const saved = fakePhone(t);
  assert.equal(isAndroidApp(), true);
  const store = createStore({ key: 'app.v1', logKey: 'log', appName: 'Test', storage: deviceStorage() });
  const data = store.load();
  store.writeDay(data, '2026-12-01', { flow: 'unknown' });
  assert.deepEqual([...saved.keys()].sort(), ['app.v1', 'log']);
  assert.equal(store.load().logs['2026-12-01'].flow, 'unknown');
  assert.equal(deviceStorage().getItem('other.v1'), '{"onboarded":true}');
  assert.equal(deviceStorage().getItem('nothing'), null);
  store.wipe();
  assert.equal(saved.size, 0);
});

test('a phone with no space left says so', (t) => {
  fakePhone(t, { isFull: true });
  let hasFailed = false;
  const store = createStore({ key: 'app.v1', logKey: 'log', appName: 'Test', storage: deviceStorage(), onSaveFailed: () => { hasFailed = true; } });
  store.writeDay(store.load(), '2026-12-01', { flow: 'unknown' });
  assert.equal(hasFailed, true);
});
