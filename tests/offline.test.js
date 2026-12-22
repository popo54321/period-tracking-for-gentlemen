import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const PAGES = ['index.html', 'manifest.webmanifest'];
const CODE_FOLDERS = ['css', 'js'];

const read = (path) => readFileSync(join(ROOT, path), 'utf8');

function filesIn(folder) {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

const iconsNamedIn = (page) => [...read(page).matchAll(/"(icons\/[^"]+)"/g)].map(([, path]) => path);

function filesSavedForOffline() {
  const list = read('sw.js').match(/const FILES = \[([\s\S]*?)\];/)[1];
  return [...list.matchAll(/'\.\/([^']*)'/g)].map(([, path]) => path).filter(Boolean);
}

test('the offline copy holds every page, script, style and icon the app uses', () => {
  const used = new Set([
    ...PAGES,
    ...PAGES.flatMap(iconsNamedIn),
    ...CODE_FOLDERS.flatMap((folder) => filesIn(join(ROOT, folder)).map((path) => relative(ROOT, path))),
  ]);
  assert.deepEqual(filesSavedForOffline().sort(), [...used].sort());
});

test('the version shown in Settings matches the offline copy', () => {
  const shown = read('js/edition/edition.js').match(/version: '([^']+)'/)[1];
  const saved = read('sw.js').match(/const VERSION = '[a-z]+-([^']+)';/)[1];
  assert.equal(saved, shown);
});
