// Tries this app and its sister app on an emulated phone, through the page's own debugging port.
//   node android/tests/phone.mjs <folder with this.apk, sister.apk, good/, broken/, newapp/ and quiet/> <folder for pictures>
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';

const [apps, pictures] = process.argv.slice(2);
mkdirSync(pictures, { recursive: true });
const HERS = 'io.github.popo54321.mycycle';
const HIS = 'io.github.popo54321.watchout';
const OWN = readFileSync(new URL('../AndroidManifest.xml', import.meta.url), 'utf8').match(/package="([\w.]+)"/)[1];
const SISTER = OWN === HERS ? HIS : HERS;
const APK = { [OWN]: 'this.apk', [SISTER]: 'sister.apk' };
const VERSION = readFileSync(new URL('../../js/edition/edition.js', import.meta.url), 'utf8').match(/version: '([\d.]+)'/)[1];
const PHONE_PIN = '1234';

const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', timeout: 180_000, maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'pipe'] });
const shell = (command) => adb('shell', command).trim();

async function until(what, check, seconds = 45) {
  let last;
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await pause(300)) {
    try {
      last = await check();
      if (last) return last;
    } catch (error) { last = error; }
  }
  throw new Error(`Waited ${seconds} s for: ${what}. Last: ${last?.message ?? JSON.stringify(last)}`);
}

let step = 0;
function picture(name) {
  step += 1;
  const image = execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 });
  // Android gives no picture of its own lock window.
  if (image.length > 1000) writeFileSync(join(pictures, `${String(step).padStart(2, '0')}-${name}.png`), image);
}

const front = () => shell('dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"');
const isInFront = (name) => front().includes(name);

// The page counts its own longest standstill, so a page that hangs can be told apart from a lost connection.
const WATCH_FOR_STANDSTILL = `if (!window.standstill) {
  window.standstill = { longest: 0, last: performance.now() };
  setInterval(() => { const now = performance.now(); if (!document.hidden) standstill.longest = Math.max(standstill.longest, now - standstill.last); standstill.last = now; }, 50);
}`;
const LONGEST_STANDSTILL_MS = 5000;
const ANSWER_WITHIN_MS = 8000;

let presses = 0;

// Talks to an app's page through the debugging port that only a test build opens.
async function connect(app) {
  let socket = null;
  let waiting = new Map();
  let id = 0;

  async function dial() {
    socket?.close();
    waiting = new Map();
    const target = await until(`the page of ${app}`, async () => {
      const port = adb('forward', 'tcp:0', `localabstract:webview_devtools_remote_${shell(`pidof ${app}`)}`).trim();
      try {
        const pages = await (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(5000) })).json();
        return pages.find(({ type, url }) => type === 'page' && url.startsWith('https://'));
      } catch (error) {
        adb('forward', '--remove', `tcp:${port}`);
        throw error;
      }
    });
    socket = new WebSocket(target.webSocketDebuggerUrl);
    socket.onmessage = ({ data }) => {
      const answer = JSON.parse(data);
      waiting.get(answer.id)?.(answer);
      waiting.delete(answer.id);
    };
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error('no connection')); });
  }

  const run = async (expression) => {
    id += 1;
    const answer = await Promise.race([
      new Promise((resolve) => { waiting.set(id, resolve); socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true, userGesture: true } })); }),
      pause(ANSWER_WITHIN_MS).then(() => null),
    ]);
    if (!answer) {
      await dial();
      console.log(`      (no answer from ${app}, so connected again)`);
      throw new Error(`No answer to: ${expression}`);
    }
    const { result, exceptionDetails } = answer.result ?? {};
    if (exceptionDetails) throw new Error(`${exceptionDetails.exception?.description ?? exceptionDetails.text} in: ${expression}`);
    if (!result) throw new Error(`${answer.error?.message ?? 'The page went away'} in: ${expression}`);
    return result.value;
  };
  const press = async (selector) => {
    await until(selector, () => run(`return Boolean(document.querySelector(${JSON.stringify(selector)}))`));
    await pause(500);
    // If the connection drops here, ask again. The page remembers the press, so it happens once.
    presses += 1;
    const click = `if (window.lastPress !== ${presses}) { window.lastPress = ${presses}; document.querySelector(${JSON.stringify(selector)}).click(); }`;
    await run(click).catch((error) => { if (!error.message.startsWith('No answer')) throw error; return run(click); });
    await pause(500);
  };
  await dial();
  return { run, press };
}

function unlockPhone() {
  if (!/mDreamingLockscreen=true|isKeyguardShowing=true/.test(shell('dumpsys window | grep -E "mDreamingLockscreen|isKeyguardShowing" || true'))) return;
  shell('input keyevent WAKEUP; wm dismiss-keyguard; sleep 1');
  shell(`input text ${PHONE_PIN}; input keyevent ENTER; sleep 1`);
}

async function open(app, { downloads } = {}) {
  unlockPhone();
  shell(`am start -W -n ${app}/io.github.popo54321.cycleapp.MainActivity${downloads ? ` --es downloads ${downloads}` : ''}`);
  await until(`${app} in front`, () => isInFront(app));
  const page = await connect(app);
  await until('the page to be drawn', () => page.run("return document.getElementById('app').childElementCount > 0 || Boolean(document.querySelector('.lock'))"));
  await page.run(WATCH_FOR_STANDSTILL);
  opened.push(page);
  return page;
}

const opened = [];
async function longestStandstill() {
  const page = opened.at(-1);
  opened.length = 0;
  return page ? page.run('return Math.round(window.standstill?.longest ?? 0)').catch(() => 0) : 0;
}

const stop = (app) => shell(`am force-stop ${app}`);
const logged = (page) => page.run("return JSON.parse(AndroidApp.read('cyclelog.v1') ?? '{}').logs ?? {}");
const runningVersion = (page) => page.run("return (await import('./js/edition/edition.js')).edition.version");
const onScreen = (page) => page.run("return Object.keys((await import('./js/app/state.js')).state.data?.logs ?? {}).sort()");
async function shows(page, dates) {
  let seen;
  await until(`the days ${dates}`, async () => { seen = await onScreen(page); return seen.join() === dates.join(); }).catch(() => assert.deepEqual(seen, dates));
}
const log = (page, daysAgo, entry) => page.run(`
  const { state, store, today } = await import('./js/app/state.js');
  const { addDays } = await import('./js/core/dates.js');
  const date = addDays(today(), -${daysAgo});
  store.writeDay(state.data, date, ${JSON.stringify(entry)});
  return date;`);

// Android keeps the reason each app process ended. "USER REQUESTED" is this test stopping it.
const whyAppsEnded = () => [OWN, SISTER].flatMap((app) => shell(`dumpsys activity exit-info ${app} || true`).split('\n'))
  .filter((line) => /reason=/.test(line) && !/USER REQUESTED|ISOLATED NOT NEEDED/.test(line)).slice(0, 12)
  .concat(shell('logcat -d -b all | grep -E "Fatal signal|ANR in|lowmemorykiller: Kill|lmkd *: Kill|am_proc_died|am_kill|am_crash|Abort message" | grep -E "popo54321|webview|Fatal|Abort" | grep -v sandboxed_process | tail -12 || true').split('\n'))
  .map((line) => `      ${line.trim()}`).join('\n');

const tests = [];
const test = (name, body) => tests.push([name, body]);
let first;
let second;

test('the app opens, shows its first screen and has its own version', async () => {
  const page = await open(OWN);
  assert.equal(await runningVersion(page), VERSION);
  assert.equal(await page.run("return Boolean(document.querySelector('.onb'))"), true);
  assert.equal(await page.run("return Boolean(document.querySelector('[data-act=import-backup]'))"), true);
  await pause(1500);
  picture('first-screen');
});

test('the page cannot reach the internet', async () => {
  const page = await open(OWN);
  const outcome = await page.run("try { return (await fetch('https://github.com/')).status; } catch { return 'refused'; }");
  assert.equal(outcome, 'refused');
  assert.equal(await page.run('return isSecureContext && Boolean(crypto.subtle)'), true);
});

test('an entry is kept when the app is stopped right after saving', async () => {
  let page = await open(OWN);
  await page.press('[data-act=finish-onboarding]');
  first = await log(page, 20, { flow: 'unknown', moods: ['tired'], symptoms: [], cravings: [] });
  stop(OWN);
  page = await open(OWN);
  assert.deepEqual(Object.keys(await logged(page)), [first]);
  await shows(page, [first]);
  await pause(5000);
  picture('today');
  for (const tab of ['guide', 'calendar', 'insights', 'settings']) {
    await page.press(`[data-tab=${tab}]`);
    await pause(5000);
    picture(tab);
  }
});

test('the back button closes a sheet, goes back to Today, then leaves', async () => {
  stop(OWN);
  const page = await open(OWN);
  await page.press('[data-tab=calendar]');
  await page.press('.cal-cell.today');
  await until('the day to open', () => page.run("return Boolean(document.querySelector('.sheet.show'))"));
  picture('a-day');
  shell('input keyevent BACK');
  await until('the sheet to close', () => page.run("return !document.querySelector('.sheet.show')"));
  assert.equal(await page.run('return location.hash'), '#calendar');
  await pause(500);
  shell('input keyevent BACK');
  await until('Today', () => page.run("return document.querySelector('[data-screen]').dataset.screen === 'today'"));
  await pause(500);
  shell('input keyevent BACK');
  await until('the app to step aside', () => !isInFront(OWN));
});

test('a backup lands in Downloads and can be opened again', async () => {
  const page = await open(OWN);
  await page.press('[data-tab=settings]');
  await page.press('[data-act=export-backup]');
  const name = await until('the file', () => shell('ls /sdcard/Download').split('\n').find((file) => file.includes('-backup-')));
  const backup = JSON.parse(shell(`cat "/sdcard/Download/${name}"`));
  assert.deepEqual(Object.keys(backup.logs), [first]);
  assert.equal('pin' in backup, false);

  await page.press('[data-act=import-backup]');
  await until("Android's file list", () => isInFront('documentsui'));
  await pause(1500);
  picture('choosing-a-file');
  const place = await until('the backup in the list', () => {
    shell('uiautomator dump /sdcard/window.xml');
    return shell('cat /sdcard/window.xml').match(new RegExp(`text="${name.replaceAll('.', '\\.')}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`));
  });
  const [left, top, right, bottom] = place.slice(1).map(Number);
  shell(`input tap ${(left + right) / 2} ${(top + bottom) / 2}`);
  await page.press('[data-dialog-confirm]');
  await shows(page, [first]);
});

test('the sister app shows the same log, and each sees what the other adds', async () => {
  adb('install', '-r', join(apps, APK[SISTER]));
  let sister = await open(SISTER);
  await shows(sister, [first]);
  await sister.press('[data-act=finish-onboarding]');
  second = await log(sister, 10, { flow: null, moods: ['happy'], symptoms: [], cravings: [], source: 'guess' });
  await pause(5000);
  picture('sister-today');

  let own = await open(OWN);
  await until('the new day here', async () => (await onScreen(own)).length === 2);
  const third = await log(own, 5, { flow: null, moods: ['happy'], symptoms: [], cravings: [] });
  // The sister app has the new copy even if this one is removed before it is opened again.
  await pause(2500);
  stop(SISTER);
  shell(`pm disable-user --user 0 ${OWN}`);
  sister = await open(SISTER);
  await shows(sister, [first, second, third].sort());
  shell(`pm enable ${OWN}`);

  const settingsSeenBy = { [HERS]: null, [HIS]: null };
  own = await open(OWN);
  settingsSeenBy[OWN] = await until('its settings', () => own.run('return AndroidApp.otherSettings()'));
  sister = await open(SISTER);
  settingsSeenBy[SISTER] = await until('its settings', () => sister.run('return AndroidApp.otherSettings()'));
  assert.equal(settingsSeenBy[HERS], '{}', 'My Cycle must only learn that WATCHOUT! is here, never its PIN');
  assert.equal(JSON.parse(settingsSeenBy[HIS]).onboarded, true);
});

test('no other app can read the log', async () => {
  const answer = shell(`content read --uri content://${OWN}.log/log 2>&1 || true`);
  assert.match(answer, /SecurityException|not for this app/);
});

test('two logs that grew apart are joined, and nothing is lost', async () => {
  shell(`pm disable-user --user 0 ${SISTER}`);
  shell(`pm clear ${OWN}`);
  // Android removes the app's old window a moment later, and an app started before that is closed with it.
  await pause(5000);
  let own = await open(OWN);
  await shows(own, []);
  await own.press('[data-act=finish-onboarding]');
  const separate = await log(own, 2, { flow: null, moods: ['sad'], symptoms: [], cravings: [] });
  stop(OWN);
  shell(`pm enable ${SISTER}`);
  own = await open(OWN);
  await until('both logs together', async () => (await onScreen(own)).length === 4);
  assert.ok((await onScreen(own)).includes(separate));
  const sister = await open(SISTER);
  await until('the same in the sister app', async () => (await onScreen(sister)).length === 4);
});

test('My Cycle sends its log to WATCHOUT! through the relay, and both stay linked', async () => {
  const note = 'a note for the link';
  let hers = await open(HERS);
  const date = await log(hers, 1, { flow: null, moods: ['happy'], symptoms: [], cravings: [], note });
  await hers.press('[data-tab=settings]');
  await hers.press('[data-act=share-with-partner]');
  await hers.press('[data-make-code]');
  const link = () => hers.run("return JSON.parse(AndroidApp.read('mycycle.link'))");
  const { code } = await until('a code', link);
  picture('the-code');
  await hers.press('[data-send-code]');
  await until("Android's share menu", () => !isInFront(HERS));
  await pause(1500);
  picture('sending-the-code');
  shell('input keyevent BACK');

  let his = await open(HIS);
  await his.press('[data-tab=settings]');
  await his.press('[data-act=link-her-phone]');
  await his.run(`const field = document.querySelector('[data-code]'); field.value = ${JSON.stringify(code)}; field.dispatchEvent(new Event('input'));`);
  await his.press('[data-connect]');
  const received = (page) => page.run("return JSON.parse(AndroidApp.read('watchout.herLog') ?? 'null')?.details?.days ?? {}");
  await until('her log on his phone', async () => (await received(his))[date]?.note === note);
  await pause(1500);
  picture('linked');

  stop(HERS);
  stop(HIS);
  hers = await open(HERS);
  const later = await log(hers, 0, { flow: null, moods: ['tired'], symptoms: [], cravings: [], note: 'later' });
  await until('the next log to be sent', async () => (await link()).collected > 0);
  await pause(6000);
  his = await open(HIS);
  await until('the next log on his phone', async () => (await received(his))[later]?.note === 'later');

  // Nothing of the test stays on the relay.
  await his.run("await (await import('./js/link/receiver.js')).endLink(); (await import('./js/edition/her-phone-log.js')).herPhoneLog.forget();");
  hers = await open(HERS);
  await hers.run("await (await import('./js/link/sender.js')).stopSharing();");
});

for (const [name, app] of [['WATCHOUT!', HIS], ['My Cycle', HERS]]) test(`a PIN and the phone's own lock guard ${name}`, async () => {
  stop(app);
  shell(`locksettings set-pin ${PHONE_PIN} || true`);
  let page = await open(app);
  assert.equal(await page.run('return AndroidApp.hasScreenLock()'), true);
  await page.press('[data-tab=settings]');
  await page.press('[data-act=toggle-pin]');
  const type = async (page, pin) => {
    for (const digit of pin) await page.press(`.keypad-wrap [data-key="${digit}"], .lock [data-key="${digit}"]`);
    await pause(600);
  };
  await type(page, '135790');
  await type(page, '135790');
  await until('the fingerprint switch', () => page.run("return Boolean(document.querySelector('[data-act=toggle-passkey]'))"));
  await pause(700);
  await page.press('[data-act=toggle-passkey]');
  const answerPhone = async (name) => {
    await pause(2500);
    picture(name);
    shell(`input text ${PHONE_PIN}`);
    shell('input keyevent ENTER');
  };
  await answerPhone(`phone-lock-${name}`);
  await until('the switch to be on', () => page.run("return document.querySelector('[data-act=toggle-passkey]')?.getAttribute('aria-checked') === 'true'"));
  stop(app);
  page = await open(app);
  assert.equal(await page.run("return Boolean(document.querySelector('.lock'))"), true);
  await answerPhone(`locked-${name}`);
  await until('it to unlock', () => page.run("return !document.querySelector('.lock')"));
  if (app === HERS) {
    assert.equal(await page.run("return Boolean(JSON.parse(AndroidApp.read('mycycle.v1')).pin)"), true);
    const his = await open(HIS);
    const seen = JSON.parse(await until('her settings', () => his.run('return AndroidApp.otherSettings()')));
    assert.deepEqual([seen.onboarded, 'pin' in seen, 'bio' in seen], [true, false, false], 'WATCHOUT! must never see what opens My Cycle');
    page = await open(HERS);
  }
  await page.run("const { state, store } = await import('./js/app/state.js'); Object.assign(state.data, { pin: null, bio: null }); store.save(state.data);");
});

test('My Cycle asks to show notifications, and a reminder comes at its time', async () => {
  const hers = await open(HERS);
  await hers.press('[data-tab=settings]');
  await hers.press('[data-act=toggle-period-reminder]');
  const allow = await until("Android's question", () => {
    shell('uiautomator dump /sdcard/window.xml');
    return shell('cat /sdcard/window.xml').match(/text="Allow"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  });
  picture('may-it-remind');
  const [left, top, right, bottom] = allow.slice(1).map(Number);
  shell(`input tap ${(left + right) / 2} ${(top + bottom) / 2}`);
  await until('the switch to be on', () => hers.run("return document.querySelector('[data-act=toggle-period-reminder]')?.getAttribute('aria-checked') === 'true'"));
  await pause(1500);
  picture('reminders');

  await hers.run(`const two = (number) => String(number).padStart(2, '0');
    const at = new Date(Date.now() + 8000);
    const time = (date) => date.getFullYear() + '-' + two(date.getMonth() + 1) + '-' + two(date.getDate()) + 'T' + two(date.getHours()) + ':' + two(date.getMinutes()) + ':' + two(date.getSeconds());
    AndroidApp.setReminders(JSON.stringify([{ at: time(new Date(Date.now() - 86400000)), kind: 'period', text: 'too old' }, { at: time(at), kind: 'period', text: 'a test reminder' }]));`);
  const shown = () => shell(`dumpsys notification --noredact | grep -A60 "pkg=${HERS}" || true`);
  assert.doesNotMatch(shown(), /a test reminder/);
  await until('the reminder', () => shown().includes('a test reminder'), 60);
  assert.doesNotMatch(shown(), /too old/);
  shell('cmd statusbar expand-notifications');
  await pause(2000);
  picture('the-reminder');
  shell('cmd statusbar collapse');
  await hers.run("const { state, store } = await import('./js/app/state.js'); state.data.settings.periodReminder = false; store.save(state.data); AndroidApp.setReminders('[]');");
});

test('My Cycle prints the summary for the doctor', async () => {
  const hers = await open(HERS);
  await hers.press('[data-tab=insights]');
  await hers.press('[data-act=open-doctor-summary]');
  await hers.press('[data-print]');
  await until("Android's print window", () => isInFront('printspooler'));
  await pause(4000);
  picture('printing');
  shell('input keyevent BACK');
  await until('My Cycle again', () => isInFront(HERS));
  await hers.press('[data-save-summary]');
  await until('the summary in Downloads', () => shell('ls /sdcard/Download').includes('cycle-summary'));
  await pause(1500);
  picture('sharing');
  shell('input keyevent BACK');
});

test('it follows the phone into dark mode', async () => {
  stop(OWN);
  shell('cmd uimode night yes');
  const page = await open(OWN);
  await until('dark colours', () => page.run("return document.documentElement.dataset.theme === 'dark'"));
  await pause(1500);
  picture('dark');
  shell('cmd uimode night no');
});

const from = (folder) => ({ downloads: `http://10.0.2.2:8000/${folder}/` });
const serveDownloads = () => createServer((request, response) => {
  const file = join(apps, request.url);
  if (!/^\/(good|broken|newapp|quiet)\/[\w.-]+$/.test(request.url) || !existsSync(file)) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-length': statSync(file).size });
  createReadStream(file).pipe(response);
}).listen(8000, '127.0.0.1');

test('it updates itself, keeps the log, and drops a version that does not start', async () => {
  const server = serveDownloads();
  const before = await onScreen(await open(OWN));

  stop(OWN);
  let page = await open(OWN, from('good'));
  await page.press('[data-tab=settings]');
  await page.press('[data-act=check-for-update]');
  await until('the new version', async () => (await runningVersion(page)) === '1.99.0', 60);
  await shows(page, before);
  stop(OWN);
  page = await open(OWN, from('good'));
  assert.equal(await runningVersion(page), '1.99.0');
  await page.press('[data-tab=settings]');
  await page.press('[data-act=check-for-update]');
  await until('"latest version"', () => page.run("return document.getElementById('toast').textContent.includes('latest')"));

  stop(OWN);
  page = await open(OWN, from('broken'));
  await page.run('AndroidApp.checkForUpdate(true)');
  await until('the broken version to arrive', () => page.run('return AndroidApp.hasUpdateReady()'), 60).catch(() => {});
  for (let start = 0; start < 2; start += 1) {
    stop(OWN);
    shell(`am start -W -n ${OWN}/io.github.popo54321.cycleapp.MainActivity`);
    await pause(5000);
  }
  picture('broken-version');
  stop(OWN);
  page = await open(OWN);
  assert.equal(await runningVersion(page), VERSION);
  await shows(page, before);
  server.close();
});

test('it installs a whole new app over itself, first with a tap and then by itself, and keeps the log', async () => {
  const server = serveDownloads();
  const installed = () => shell(`dumpsys package ${OWN} | grep -m1 versionName`).split('=')[1];
  stop(OWN);
  let page = await open(OWN, from('newapp'));
  const before = await onScreen(page);
  await page.press('[data-tab=settings]');
  await page.run("window.percents = []; addEventListener('androidapp', ({ detail }) => { if (detail.state === 'downloading') percents.push([detail.percent, document.getElementById('toast').textContent]); });");
  await page.press('[data-act=check-for-update]');
  await until('the offer', () => page.run("return Boolean(document.querySelector('[data-dialog-confirm]'))"), 60);
  await pause(1000);
  picture('install-offer');
  const percents = await page.run('return percents');
  assert.ok(percents.length > 2, 'the download shows how far it is');
  assert.equal(percents.at(-1)[0], 100);
  assert.match(percents.at(-1)[1], /100%/);
  await page.press('[data-dialog-confirm]');
  await until("Android's question about installing", () => isInFront('com.android.settings'));
  await pause(1500);
  picture('may-it-install');
  shell(`appops set ${OWN} REQUEST_INSTALL_PACKAGES allow`);
  shell('input keyevent BACK');
  await pause(1500);
  if (!isInFront(OWN)) shell(`am start -n ${OWN}/io.github.popo54321.cycleapp.MainActivity`);
  await pause(4000);
  picture('installing');
  await until('the new app', () => installed() === '1.99.5', 60);
  await pause(3000);
  page = await open(OWN);
  assert.equal(await runningVersion(page), '1.99.5');
  await shows(page, before);

  // Nobody taps anything here. The app is opened, and later left.
  // Android wants a tap for a second update of the same app within 30 seconds, so wait that out.
  await pause(32_000);
  stop(OWN);
  shell(`run-as ${OWN} rm -f shared_prefs/updates.xml`);
  page = await open(OWN, from('quiet'));
  await until('the next app to be downloaded', () => page.run('return AndroidApp.installsQuietly()'), 60);
  assert.equal(await page.run("return Boolean(document.querySelector('[data-dialog-confirm]'))"), false);
  await page.run("AndroidApp.shareText('test')");
  await until("Android's share menu", () => !isInFront(OWN));
  await pause(4000);
  assert.equal(installed(), '1.99.5', 'it must not close while the person is sending something');
  shell('input keyevent BACK');
  await until('the app again', () => isInFront(OWN));
  await pause(1000);
  shell('input keyevent HOME');
  await until('the new app by itself', () => installed() === '1.99.6', 60);
  await pause(3000);
  page = await open(OWN);
  assert.equal(await runningVersion(page), '1.99.6');
  await shows(page, before);
  await pause(1500);
  picture('after-installing-itself');
  server.close();
});

adb('wait-for-device');
await until('the phone to start', () => shell('getprop sys.boot_completed') === '1', 420);
shell('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0');
shell('svc power stayon true; input keyevent WAKEUP; wm dismiss-keyguard; settings put secure immersive_mode_confirmations confirmed');
// On a fresh Android 14 phone, Google Play services soon restarts to update itself, and Android then closes every
// app that borrowed a font from it, which a WebView does. So that phone runs without it, and Android 16 with it.
if (Number(shell('getprop ro.build.version.sdk')) < 36) shell('pm disable-user --user 0 com.google.android.gms');
adb('install', '-r', join(apps, APK[OWN]));
console.log(`Android ${shell('getprop ro.build.version.release')}, ${shell("dumpsys webviewupdate | grep -m1 'Current WebView package'")}`);

let failures = 0;
for (const [name, body] of tests) {
  try {
    await body();
    const standstill = await longestStandstill();
    console.log(`ok    ${name} (longest standstill ${standstill} ms)`);
    assert.ok(standstill < LONGEST_STANDSTILL_MS, `the page stood still for ${standstill} ms`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL  ${name}\n      ${error.stack}`);
    try {
      picture('failed');
      console.log(whyAppsEnded());
    } catch { /* The phone may be gone. */ }
  }
  try { shell(`locksettings clear --old ${PHONE_PIN}`); } catch { /* There was none. */ }
}
const trouble = adb('logcat', '-d').split('\n').filter((line) => /AndroidRuntime.*(FATAL|io\.github)|chromium.*(Uncaught|SyntaxError)/.test(line) && !line.includes('broken on purpose'));
if (trouble.length) {
  failures += 1;
  console.log(`FAIL  errors in the phone's log:\n${trouble.slice(0, 30).join('\n')}`);
}
console.log(failures ? `${failures} failed` : 'all passed');
process.exit(failures ? 1 : 0);
