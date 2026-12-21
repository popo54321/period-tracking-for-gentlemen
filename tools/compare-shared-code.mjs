import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const SHARED = ['css/app.css', 'js/main.js', 'js/core', 'js/ui', 'js/app', 'tests', 'tools'];

const here = new URL('..', import.meta.url).pathname;
const there = process.argv[2];

if (!there) {
  console.error('Usage: node tools/compare-shared-code.mjs <path to the other app>');
  process.exit(2);
}

function filesUnder(root, path) {
  const full = join(root, path);
  if (!existsSync(full)) return [];
  if (!statSync(full).isDirectory()) return [path];
  return readdirSync(full).flatMap((name) => filesUnder(root, join(path, name)));
}

const sharedFiles = (root) => new Set(SHARED.flatMap((path) => filesUnder(root, path)));
const ours = sharedFiles(here);
const theirs = sharedFiles(there);

const differences = [...new Set([...ours, ...theirs])].sort().flatMap((path) => {
  if (!ours.has(path)) return [`only in ${relative(here, there) || there}: ${path}`];
  if (!theirs.has(path)) return [`only here: ${path}`];
  return readFileSync(join(here, path)).equals(readFileSync(join(there, path))) ? [] : [`differs: ${path}`];
});

if (differences.length) {
  console.log(differences.join('\n'));
  process.exit(1);
}
console.log(`${ours.size} shared files are identical.`);
