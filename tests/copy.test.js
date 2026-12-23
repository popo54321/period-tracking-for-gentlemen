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

const shapeOf = (value) => {
  if (Array.isArray(value)) return value.map(shapeOf);
  if (typeof value === 'function') return `function of ${value.length}`;
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shapeOf(inner)]));
  return typeof value;
};
const facts = (value) => JSON.stringify(value, (key, inner) => (['id', 'emoji', 'research', 'group', 'cravings'].includes(key) || typeof inner === 'object' ? inner : undefined));

test('Thai has every piece of wording that English has', async () => {
  const [english, thai] = await Promise.all(['en', 'th'].map((language) => import(`../js/edition/${language}/copy.js`)));
  assert.deepEqual(shapeOf(thai.copy), shapeOf(english.copy));
});

test('Thai guide content has the same entries, research labels and ids as English', async () => {
  const [english, thai] = await Promise.all(['en', 'th'].map((language) => import(`../js/edition/${language}/content.js`)));
  assert.deepEqual(shapeOf({ ...thai }), shapeOf({ ...english }));
  const comparable = ({ topics, topicGroups, ...rest }) => ({ ...rest, topics: topics.map((topic) => ({ ...topic, group: topicGroups.indexOf(topic.group) })) });
  assert.equal(facts(comparable({ ...thai })), facts(comparable({ ...english })));
});
