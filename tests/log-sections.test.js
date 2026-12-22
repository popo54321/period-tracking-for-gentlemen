import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useEdition } from '../js/app/edition.js';
import { flowSection } from '../js/app/log-sections.js';
import { copy } from '../js/edition/copy.js';
import * as content from '../js/edition/content.js';

useEdition({ copy, content, features: [] });

const context = { date: '2026-12-21', data: { logs: {} }, analysis: { periods: [], stats: { periodLength: 5 } } };
const choicesFor = (flow) => [...String(flowSection().render({ flow }, context)).matchAll(/data-log="flow" data-value="([^"]*)"/g)].map(([, value]) => value);

test('the log offers no period, a period or the last day', () => {
  for (const flow of [null, 'unknown', 'end']) assert.deepEqual(choicesFor(flow), ['', 'unknown', 'end']);
});

test('a day already logged as spotting still shows what was logged', () => {
  assert.deepEqual(choicesFor('spotting'), ['', 'unknown', 'end', 'spotting']);
});
