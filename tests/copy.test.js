import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { copy } from '../js/edition/copy.js';
import * as content from '../js/edition/content.js';

const ROOT = new URL('..', import.meta.url).pathname;

function scriptsIn(folder) {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return scriptsIn(path);
    return path.endsWith('.js') ? [path] : [];
  });
}

function missingPaths(rootName, root) {
  const reference = new RegExp(String.raw`\b${rootName}((?:\.[A-Za-z_]\w*)+)(?!['\w])`, 'g');
  const missing = [];
  for (const file of scriptsIn(join(ROOT, 'js'))) {
    for (const [, path] of readFileSync(file, 'utf8').matchAll(reference)) {
      let node = root;
      for (const key of path.slice(1).split('.')) {
        if (Array.isArray(node) || typeof node === 'string' || typeof node === 'function') break;
        if (node === null || typeof node !== 'object' || !(key in node)) {
          missing.push(`${file.slice(ROOT.length)}: ${rootName}${path}`);
          break;
        }
        node = node[key];
      }
    }
  }
  return missing;
}

test('every piece of wording the code asks for exists', () => {
  assert.deepEqual(missingPaths('copy', copy), []);
});

test('every piece of guide content the code asks for exists', () => {
  assert.deepEqual(missingPaths('content', content), []);
});
