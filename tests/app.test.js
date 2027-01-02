import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { moodLogs, periodLogs } from './fixtures.js';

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

async function openApp(t, { workers = 'block' } = {}) {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const server = await serveApp();
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: workers });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.clock.install({ time: new Date(`${TODAY}T10:00:00`) });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const storageKey = await page.evaluate(async () => (await import('./js/edition/edition.js')).edition.storageKey);
  const savedData = () => page.evaluate((key) => ({ ...JSON.parse(localStorage.getItem(key)), ...JSON.parse(localStorage.getItem('cyclelog.v1') ?? '{}') }), storageKey);
  const fill = async (data, log = {}) => {
    await page.evaluate(([key, own, shared]) => {
      localStorage.setItem(key, JSON.stringify(own));
      localStorage.setItem('cyclelog.v1', JSON.stringify(shared));
    }, [storageKey, { onboarded: true, settings: { theme: 'light' }, ...data }, log]);
    await page.reload();
  };
  return { page, server, context, errors, storageKey, savedData, fill };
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
  await page.clock.runFor(400);
  await page.click('[data-log=mood][data-value=happy]');
  await page.click('[data-save]');
  await page.waitForFunction(({ date }) => JSON.parse(localStorage.getItem('cyclelog.v1'))?.logs[date], { date: TODAY });
  assert.deepEqual((await savedData()).logs[TODAY].moods, ['happy']);

  assert.deepEqual(errors, []);
});

test('a forgotten PIN can be cleared by holding the button, not by tapping it', { skip: whyItCannotRun() }, async (t) => {
  const { page, storageKey, fill } = await openApp(t);
  await fill({ pin: { salt: 'a', hash: 'b' } });
  await page.click('[data-forgot]');
  const hold = page.locator('.dialog.show [data-dialog-confirm]');
  await hold.click();
  assert.ok(await page.locator('.lock').isVisible());
  const size = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 568 });
  const lastKey = await page.locator('.lock [data-key="0"]').boundingBox();
  assert.ok(lastKey.y + lastKey.height <= 568, 'the whole keypad fits on a small phone');
  await page.setViewportSize(size);
  await hold.hover();
  await page.mouse.down();
  await page.clock.runFor(2500);
  await page.mouse.up();
  await page.waitForSelector('[data-act=onboarding-next]');
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), storageKey), null);
});

test('after a night asleep, Today opens the new day', { skip: whyItCannotRun() }, async (t) => {
  const { page, fill } = await openApp(t);
  await fill({}, { logs: periodLogs(['2026-12-07'], { days: 4 }) });
  await page.waitForSelector('.ring-num');
  await page.clock.setSystemTime(new Date('2026-12-22T08:00:00'));
  await page.evaluate(() => dispatchEvent(new Event('pageshow')));
  assert.equal(await page.innerText('.ring-num'), '16');
  assert.equal(await page.getAttribute('.today-cta [data-act=open-log]', 'data-date'), '2026-12-22');
});

test('a filled-in period follows the arrows to the right day', { skip: whyItCannotRun() }, async (t) => {
  const { page, savedData, fill } = await openApp(t);
  await fill({});
  await page.click('[data-act=add-period-start]');
  await page.click('[data-date="2026-12-10"]');
  await page.clock.runFor(400);
  await page.click('[data-step="1"]');
  await page.click('[data-save]');
  await page.waitForFunction(() => localStorage.getItem('cyclelog.v1')?.includes('2026-12-11'));
  assert.deepEqual(Object.keys((await savedData()).logs), ['2026-12-11']);
});

test('the app opens offline, after server errors, and leaves the other app\'s copy alone', { skip: whyItCannotRun() }, async (t) => {
  const { page, server, context } = await openApp(t, { workers: 'allow' });
  await page.evaluate(() => caches.open('mycycle-9.9.9'));
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  assert.ok((await page.evaluate(() => caches.keys())).includes('mycycle-9.9.9'));
  server.removeAllListeners('request');
  server.on('request', (_, response) => response.writeHead(503, { 'content-type': 'text/html' }).end('<h1>Busy</h1>'));
  await page.reload();
  await page.waitForSelector('[data-act=onboarding-next]');
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('[data-act=onboarding-next]');
});

test('back goes to Today, and back through setup keeps what was picked', { skip: whyItCannotRun() }, async (t) => {
  const { page, savedData, fill } = await openApp(t);
  const marked = () => page.$$eval('.mini-cal .period', (cells) => cells.map((cell) => cell.dataset.date));
  await page.click('[data-act=onboarding-next]');
  await page.click('[data-date="2026-12-03"]');
  await page.click('[data-date="2026-12-11"]');
  assert.deepEqual(await marked(), ['2026-12-11'], 'a second tap corrects the first');
  await page.click('.actions .btn-primary');
  await page.goBack();
  assert.deepEqual(await marked(), ['2026-12-11']);
  await page.click('.actions .btn-primary');
  await page.click('[data-act=finish-onboarding]', { clickCount: 2 });
  await page.waitForSelector('.ring-num');
  assert.equal(await page.getAttribute('[data-tab=today]', 'aria-selected'), 'true', 'a double tap stays on Today');
  assert.deepEqual(Object.keys((await savedData()).logs), ['2026-12-11']);

  await fill({}, { logs: periodLogs(['2026-12-07'], { days: 4 }) });
  await page.click('[data-tab=guide]');
  await page.click('[data-tab=insights]');
  await page.goBack();
  await page.waitForSelector('[data-tab=today][aria-selected=true]');
  await page.click('[data-tab=calendar]');
  await page.click('[data-tab=today]');
  await page.click('[data-tab=calendar]');
  await page.waitForSelector('[data-tab=calendar][aria-selected=true]');
});

test('locking keeps a half-finished log and takes Undo off the screen', { skip: whyItCannotRun() }, async (t) => {
  const { page, savedData, fill } = await openApp(t);
  await fill({}, { logs: periodLogs(['2026-12-07'], { days: 4 }) });
  await page.evaluate(async (key) => {
    const { state, store } = await import('./js/app/state.js');
    state.data.pin = { salt: 'a', hash: 'b' };
    store.save(state.data);
  });
  await page.click('.today-cta [data-act=open-log]');
  await page.clock.runFor(500);
  await page.click('[data-log=mood][data-value=happy]');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.isAway });
    window.isAway = true;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(61_000);
  await page.evaluate(() => { window.isAway = false; document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForSelector('.lock');
  assert.deepEqual((await savedData()).logs[TODAY].moods, ['happy']);
  assert.equal(await page.locator('.toast.show').count(), 0);
});

test('setup still runs beside a log from the other app, without asking for dates or touching them', { skip: whyItCannotRun() }, async (t) => {
  const { page, storageKey, savedData } = await openApp(t);
  await page.evaluate(([key, log]) => { localStorage.removeItem(key); localStorage.setItem('cyclelog.v1', JSON.stringify(log)); }, [storageKey, { logs: periodLogs(['2026-12-07'], { days: 4 }) }]);
  await page.reload();
  await page.click('[data-act=onboarding-next]');
  assert.equal(await page.locator('.mini-cal').count(), 0);
  await page.click('.actions [data-act=finish-onboarding]');
  await page.waitForSelector('.ring-num');
  assert.equal(Object.keys((await savedData()).logs).length, 4);
});

test('"Not yet" keeps the late advice, and a coil shows no lateness on any screen', { skip: whyItCannotRun() }, async (t) => {
  const { page, errors, fill } = await openApp(t);
  const log = { logs: periodLogs(['2026-08-17', '2026-09-14', '2026-10-12', '2026-11-09'], { days: 4 }) };
  await fill({}, log);
  await page.click('[data-act=not-started-yet]');
  assert.match(await page.innerText('.outlook'), /test/);
  await fill({ settings: { theme: 'light', birthControl: 'hormonalCoil' } }, log);
  for (const tab of ['today', 'guide', 'calendar', 'insights']) {
    await page.click(`[data-tab=${tab}]`);
    assert.doesNotMatch(await page.innerText('#app'), /\d days? late|days late/, tab);
  }
  assert.deepEqual(errors, []);
});

test('calendar reminders are offered after the second period, and stay away once declined', { skip: whyItCannotRun() }, async (t) => {
  const { page, errors, fill } = await openApp(t);
  const settings = { theme: 'light', birthControl: 'none' };
  await fill({ settings }, { logs: periodLogs(['2026-12-07'], { days: 4 }) });
  assert.equal(await page.locator('[data-act=decline-calendar]').count(), 0);
  await fill({ settings }, { logs: periodLogs(['2026-11-09', '2026-12-07'], { days: 4 }) });
  const download = page.waitForEvent('download');
  await page.click('#app [data-act=add-to-calendar]');
  const text = await (await import('node:fs/promises')).readFile(await (await download).path(), 'utf8');
  assert.equal(text.match(/UID:period-/g).length, 6);
  assert.equal(await page.locator('[data-act=decline-calendar]').count(), 0);
  await page.evaluate(() => localStorage.setItem('watchout.calendarOffer', '2026-07-01'));
  await page.reload();
  await page.click('[data-act=decline-calendar]');
  await page.reload();
  await page.waitForSelector('.ring-num');
  assert.equal(await page.locator('[data-act=decline-calendar]').count(), 0);
  await page.click('[data-tab=guide]');
  for (const id of ['pcos', 'perimenopause', 'trying', 'loss']) {
    await page.click(`[data-act=open-handbook][data-value=${id}]`);
    await page.waitForSelector('.sheet.show .prose p');
    await page.goBack();
    await page.clock.runFor(500);
  }
  assert.deepEqual(errors, []);
});

test('answers given in My Cycle on this phone steer the dates here, and a doubtful bleed is asked about', { skip: whyItCannotRun() }, async (t) => {
  const { page, errors, savedData, fill } = await openApp(t);
  const setHerAnswers = (settings) => page.evaluate((answers) => localStorage.setItem('mycycle.v1', JSON.stringify({ onboarded: true, settings: answers })), settings);
  const log = { logs: { ...periodLogs(['2026-10-12', '2026-11-08', '2026-12-05'], { days: 4 }), '2026-12-20': { flow: 'light' } } };
  await setHerAnswers({ contraception: 'none' });
  await fill({ settings: { theme: 'light', birthControl: 'pill' } }, log);
  assert.equal(await page.locator('.outlook [data-act=open-guide]').count(), 1, 'her answer wins over his');
  assert.equal(await page.innerText('.ring-num'), '17');
  await page.click('[data-act=answer-bleed][data-answer=not]');
  assert.deepEqual((await savedData()).bleedNotes, { '2026-12-20': 'not' });
  assert.equal(await page.locator('[data-act=answer-bleed]').count(), 0);
  await setHerAnswers({ contraception: 'hormonal' });
  await page.evaluate(() => dispatchEvent(new Event('pageshow')));
  assert.equal(await page.locator('.outlook [data-act=open-guide]').count(), 0, 'a change over there shows here without a restart');
  assert.equal(await page.locator('[data-act=in-a-mood]').count(), 0);
  assert.deepEqual(errors, []);
});

test('an important day of his own can be made from the calendar, with any emoji and name', { skip: whyItCannotRun() }, async (t) => {
  const { page, errors, savedData, fill } = await openApp(t);
  await fill({ settings: { theme: 'light', birthControl: 'none' } }, { logs: periodLogs(['2026-11-09', '2026-12-07'], { days: 4 }) });
  await page.click('[data-tab=calendar]');
  await page.click('#app [data-act=add-important-day]');
  await page.clock.runFor(600);
  await page.click('[data-kind=other]');
  await page.click('[data-emoji="🐶"]');
  await page.fill('[data-field=emoji]', '🎸');
  await page.fill('[data-field=name]', 'First gig');
  await page.fill('[data-field=date]', '2026-12-30');
  await page.click('[data-save]');
  await page.clock.runFor(600);
  assert.match(await page.innerText('#app'), /🎸\s*First gig/);
  const marked = page.locator('.cal-cell:has(.special-mark)');
  assert.equal(await marked.count(), 1);
  assert.equal(await marked.getAttribute('data-date'), '2026-12-30');
  assert.match(await marked.getAttribute('aria-label'), /First gig/);
  await marked.click();
  await page.waitForSelector('.sheet.show');
  assert.match(await page.innerText('.sheet.show'), /🎸 First gig/);
  await page.goBack();
  await page.clock.runFor(600);
  const [day] = (await savedData()).settings.importantDays;
  assert.deepEqual([day.kind, day.emoji, day.name], ['other', '🎸', 'First gig']);
  await page.click('[data-tab=today]');
  assert.match(await page.innerText('#app'), /🎸\s*First gig · in 9 days/);
  assert.deepEqual(errors, []);
});

test('the handbook is near the top of the guide, and a late period links to its page', { skip: whyItCannotRun() }, async (t) => {
  const { page, errors, fill } = await openApp(t);
  const settings = { theme: 'light', birthControl: 'none' };
  await fill({ settings }, { logs: periodLogs(['2026-11-09', '2026-12-07'], { days: 4 }) });
  assert.equal(await page.locator('.late-help').count(), 0);
  await page.click('[data-tab=guide]');
  const top = await page.locator('[data-act=open-handbook]').first().evaluate((row) => row.getBoundingClientRect().top);
  assert.ok(top < 844, `the handbook starts at ${top}`);
  await fill({ settings }, { logs: periodLogs(['2026-10-12', '2026-11-09'], { days: 4 }) });
  await page.click('[data-tab=today]');
  await page.click('.late-help');
  await page.waitForSelector('.sheet.show .prose p');
  assert.match(await page.innerText('.sheet.show'), /Late period or pregnancy scare/);
  await page.goBack();
  await page.clock.runFor(500);
  await page.click('[data-act=not-started-yet]');
  assert.equal(await page.locator('.late-help').count(), 1, 'it stays after "Not yet"');
  assert.deepEqual(errors, []);
});

test('tapping Version still unlocks the hidden switch, and nothing in Settings gives it away', { skip: whyItCannotRun() }, async (t) => {
  const { page, errors, savedData, fill } = await openApp(t);
  await fill({ settings: { theme: 'light', birthControl: 'none' } }, { logs: periodLogs(['2026-12-07'], { days: 4 }) });
  await page.click('[data-tab=settings]');
  assert.doesNotMatch(await page.innerText('#app'), /psst|tapping|unlocks/i);
  for (let tap = 0; tap < 7; tap += 1) await page.click('[data-act=tap-version]');
  assert.equal((await savedData()).settings.trainingUnlocked, true);
  assert.equal(await page.locator('[data-act=toggle-training]').count(), 1);
  assert.deepEqual(errors, []);
});

test('the PMS line is general at first, and about her once her moods are known', { skip: whyItCannotRun() }, async (t) => {
  const { page, errors, fill } = await openApp(t);
  const starts = ['2026-08-17', '2026-09-14', '2026-10-12', '2026-11-09', '2026-12-07'];
  const settings = { theme: 'light', birthControl: 'none' };
  const lineAfter = async (mood) => {
    const usual = mood && moodLogs(starts, [1, 2, 3, 4].map((days) => [days, { moods: [mood] }]));
    await fill({ settings }, { logs: { ...usual, ...periodLogs(starts, { days: 4 }) } });
    await page.click('[data-tab=guide]');
    await page.click('[data-act=choose-phase][data-phase=premenstrual]');
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/pms-${mood}.png` });
    return page.innerText('.phase-summary');
  };
  assert.equal(await lineAfter(null), 'Often a shorter fuse, and more sensitive. Tread carefully.');
  assert.equal(await lineAfter('tired'), "She's usually tired on these days. Tread carefully.");
  assert.equal(await lineAfter('happy'), "She's usually happy on these days.");
  assert.deepEqual(errors, []);
});
