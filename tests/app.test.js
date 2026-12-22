import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { periodLogs } from './fixtures.js';

const ROOT = new URL('..', import.meta.url).pathname;
const TODAY = '2026-12-21';
const CONTENT_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

function loadPlaywright() {
  try {
    return createRequire(import.meta.url)('playwright');
  } catch {
    return null;
  }
}

const playwright = loadPlaywright();

function whyItCannotRun() {
  if (!playwright) return 'Playwright is not installed';
  return !existsSync(playwright.chromium.executablePath()) && "Playwright's browser is not installed";
}

function serveApp() {
  const server = createServer(async (request, response) => {
    const path = normalize(new URL(request.url, 'http://app').pathname).replace(/^\/+/, '') || 'index.html';
    try {
      const body = await readFile(join(ROOT, path));
      response.writeHead(200, { 'content-type': CONTENT_TYPES[extname(path)] ?? 'application/octet-stream' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function openApp(t) {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const server = await serveApp();
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.clock.install({ time: new Date(`${TODAY}T10:00:00`) });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const storageKey = await page.evaluate(async () => (await import('./js/edition/edition.js')).edition.storageKey);
  const savedData = () => page.evaluate((key) => ({ ...JSON.parse(localStorage.getItem(key)), ...JSON.parse(localStorage.getItem('cyclelog.v1') ?? '{}') }), storageKey);
  return { page, errors, storageKey, savedData };
}

test('the app runs through every screen and saves a day', { skip: whyItCannotRun() }, async (t) => {
  const { page, errors, storageKey, savedData } = await openApp(t);

  await page.click('[data-act=finish-onboarding]');
  await page.waitForSelector('[data-act=add-period-start]');
  assert.equal((await savedData()).onboarded, true);

  const logs = periodLogs(['2026-09-14', '2026-10-12', '2026-11-09', '2026-12-07'], { days: 4 });
  await page.evaluate(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), {
    key: storageKey,
    data: { onboarded: true, settings: { theme: 'light' }, logs },
  });
  await page.reload();

  const tabs = await page.evaluate(async () => (await import('./js/app/shell.js')).TABS);
  for (const tab of tabs) {
    await page.click(`[data-tab=${tab}]`);
    await page.waitForSelector(`[data-tab=${tab}][aria-selected=true]`);
  }

  await page.click('[data-act=choose-theme][data-theme-choice=dark]');
  assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');

  await page.click('[data-tab=today]');
  await page.click('.today-cta [data-act=open-log]');
  await page.click('[data-log=mood][data-value=happy]');
  await page.click('[data-save]');
  await page.waitForFunction(({ date }) => JSON.parse(localStorage.getItem('cyclelog.v1'))?.logs[date], { date: TODAY });
  assert.deepEqual((await savedData()).logs[TODAY].moods, ['happy']);

  assert.deepEqual(errors, []);
});
