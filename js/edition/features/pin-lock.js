import { html, trustedHtml } from '../../ui/html.js';
import { openSheet } from '../../ui/sheet.js';
import { confirmAction } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { prefersReducedMotion, vibrate } from '../../ui/device.js';
import { dismissAllLayers } from '../../ui/layers.js';
import { state, store } from '../../app/state.js';
import { render } from '../../app/shell.js';
import { wordmark } from '../../app/phase-view.js';
import { linkRow, switchRow } from '../../app/settings-rows.js';
import { finishOnboarding } from '../../app/screens/onboarding.js';
import { eraseEverything } from '../../app/screens/settings.js';
import { confirmWithPasskey, createPasskey, passkeyAvailable } from './passkey.js';
import { copy } from '../copy.js';

const PIN_LENGTH = 6;
const TRIES_BEFORE_COOLDOWN = 5;
const COOLDOWN_SECONDS = 30;
const HIDDEN_LONG_ENOUGH_TO_LOCK_MS = 60_000;
const HOLD_DELETE_TO_CLEAR_MS = 600;
const PAUSE_BEFORE_CHECKING_MS = 120;
const PAUSE_BEFORE_PASSKEY_MS = 350;
const TOAST_AFTER_CLOSING_MS = 280;

const ICONS = {
  lock: trustedHtml('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>'),
  delete: trustedHtml('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="M16 9.5l-5 5M11 9.5l5 5"/></svg>'),
  fingerprint: trustedHtml('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M7.5 4.6A8 8 0 0 1 20 11v1.5"/><path d="M4.3 8.2A8 8 0 0 0 4 11v2"/><path d="M8 20.5c-.8-1.6-1-3.4-1-5.5v-4a5 5 0 0 1 10 0v2"/><path d="M12 11v4c0 2.6.7 4.6 2 6"/><path d="M17 16.5c0 1.6.3 2.9.9 4"/><path d="M9.7 11a2.3 2.3 0 0 1 4.6 0v4"/></svg>'),
  mark: trustedHtml('<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 4a8 8 0 1 1-5.66 2.34"/></svg>'),
};

let passkeyReady = false;
let failedTries = 0;
let hiddenAt = null;

const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

async function hashPin(pin, salt) {
  const bytes = new TextEncoder().encode(`${salt}:${pin}`);
  if (crypto.subtle) return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
  let hash = 2166136261;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 16777619);
  }
  return `f${(hash >>> 0).toString(16)}`;
}

async function savePin(pin) {
  if (pin) {
    const salt = toHex(crypto.getRandomValues(new Uint8Array(8)));
    state.data.pin = { salt, hash: await hashPin(pin, salt) };
  } else {
    state.data.pin = null;
    state.data.bio = null;
  }
  store.save(state.data);
}

const pinMatches = async (pin) => !state.data.pin || (await hashPin(pin, state.data.pin.salt)) === state.data.pin.hash;

const pinDots = () => html`<div class="pin-dots" aria-hidden="true">${Array.from({ length: PIN_LENGTH }, () => html`<i></i>`)}</div>`;

const forgotKey = () => html`<button type="button" class="key plain" data-forgot>${copy.pin.forgot}</button>`;
const passkeyKey = () => html`<button type="button" class="key plain" data-passkey aria-label="${copy.pin.usePasskey}">${ICONS.fingerprint}</button>`;

function keypad({ corner = html`<span></span>` } = {}) {
  const key = (digit) => html`<button type="button" class="key" data-key="${digit}">${digit}</button>`;
  return html`<div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(key)}
    ${corner}${key(0)}
    <button type="button" class="key plain" data-key="delete" aria-label="${copy.pin.delete}">${ICONS.delete}</button></div>`;
}

function wireKeypad(root, onComplete) {
  let typed = '';
  let checking = false;
  const dots = root.querySelector('.pin-dots');
  const paint = () => dots.querySelectorAll('i').forEach((dot, index) => dot.classList.toggle('on', index < typed.length));
  const reset = () => { typed = ''; paint(); };
  const press = (key) => {
    if (root.dataset.disabled === 'true' || checking) return;
    dots.classList.remove('err');
    if (key === 'delete') typed = typed.slice(0, -1);
    else if (typed.length < PIN_LENGTH) typed += key;
    vibrate('select');
    paint();
    if (typed.length < PIN_LENGTH) return;
    const pin = typed;
    checking = true;
    setTimeout(async () => {
      try { await onComplete(pin, reset); } finally { checking = false; }
    }, PAUSE_BEFORE_CHECKING_MS);
  };
  for (const button of root.querySelectorAll('[data-key]')) {
    button.onclick = () => press(button.dataset.key);
    if (button.dataset.key !== 'delete') continue;
    let holdTimer = null;
    button.addEventListener('pointerdown', () => { holdTimer = setTimeout(reset, HOLD_DELETE_TO_CLEAR_MS); });
    button.addEventListener('pointerup', () => clearTimeout(holdTimer));
  }
  const onKey = (event) => {
    if (!document.contains(root)) {
      document.removeEventListener('keydown', onKey);
      return;
    }
    if (/^\d$/.test(event.key)) press(event.key);
    else if (event.key === 'Backspace') press('delete');
  };
  document.addEventListener('keydown', onKey);
}

function showPinError(root, message) {
  const dots = root.querySelector('.pin-dots');
  dots.classList.add('err');
  if (!prefersReducedMotion()) {
    dots.classList.remove('shake');
    void dots.offsetWidth;
    dots.classList.add('shake');
  }
  vibrate('reject');
  root.querySelector('.pin-msg').textContent = message;
}

function coolDown(lock) {
  const message = lock.querySelector('.pin-msg');
  let secondsLeft = COOLDOWN_SECONDS;
  lock.dataset.disabled = 'true';
  showPinError(lock, '');
  const tick = () => {
    message.textContent = copy.pin.tooManyTries(`0:${String(secondsLeft).padStart(2, '0')}`);
    if (secondsLeft-- > 0) {
      setTimeout(tick, 1000);
      return;
    }
    lock.dataset.disabled = 'false';
    failedTries = 0;
    message.textContent = '';
  };
  tick();
}

function showLockScreen(onUnlock) {
  state.view.covered = true;
  dismissAllLayers();
  const app = document.getElementById('app');
  const tabBar = document.getElementById('tabbar');
  const lock = document.createElement('div');
  lock.className = 'lock';
  lock.setAttribute('role', 'dialog');
  lock.setAttribute('aria-label', copy.pin.locked);
  lock.innerHTML = String(html`<div class="lock-brand">${ICONS.mark}<div class="mt-8">${wordmark()}</div></div>
    <h1 class="title2 lock-title">${copy.pin.enter}</h1>${pinDots()}<p class="pin-msg" aria-live="assertive"></p>
    ${state.data.bio && html`<button class="btn-text bio-btn" type="button" data-forgot>${copy.pin.forgot}</button>`}
    <div class="spacer"></div>${keypad({ corner: state.data.bio ? passkeyKey() : forgotKey() })}`);
  document.body.append(lock);
  app.setAttribute('aria-hidden', 'true');
  app.innerHTML = '';
  tabBar.hidden = true;

  const unlock = () => {
    failedTries = 0;
    state.view.covered = false;
    lock.remove();
    app.removeAttribute('aria-hidden');
    onUnlock();
  };

  let askingPasskey = false;
  const tryPasskey = async () => {
    if (!state.data.bio || askingPasskey || !document.contains(lock)) return;
    askingPasskey = true;
    try {
      if (await confirmWithPasskey(state.data.bio)) {
        vibrate('confirm');
        unlock();
        return;
      }
      lock.querySelector('.pin-msg').textContent = copy.pin.passkeyFailed;
    } catch {
      return;
    } finally {
      askingPasskey = false;
    }
  };
  const passkeyButton = lock.querySelector('[data-passkey]');
  if (passkeyButton) {
    passkeyButton.onclick = tryPasskey;
    setTimeout(tryPasskey, PAUSE_BEFORE_PASSKEY_MS);
  }

  wireKeypad(lock, async (pin, reset) => {
    if (await pinMatches(pin)) {
      unlock();
      return;
    }
    failedTries += 1;
    reset();
    if (failedTries >= TRIES_BEFORE_COOLDOWN) coolDown(lock);
    else showPinError(lock, copy.pin.wrong);
  });

  lock.querySelector('[data-forgot]').onclick = () => confirmAction({
    title: copy.pin.forgotTitle,
    message: copy.pin.forgotMessage,
    confirmLabel: copy.pin.forgotConfirm,
    hold: true,
    onConfirm: () => {
      lock.remove();
      app.removeAttribute('aria-hidden');
      state.view.covered = false;
      eraseEverything();
    },
  });
}

const SETUP_STEPS = { current: 'current', choose: 'choose', repeat: 'repeat' };

function openPinSetup(mode, onDone = () => render({ keepScroll: true })) {
  let step = mode === 'set' ? SETUP_STEPS.choose : SETUP_STEPS.current;
  let chosen = '';
  const sheet = openSheet({
    title: copy.pin.setupTitles[mode],
    body: () => html`<div class="keypad-wrap"><p class="headline m-0" data-pin-step>${copy.pin.steps[step]}</p>${pinDots()}<p class="pin-msg" aria-live="assertive"></p>${keypad()}</div>`,
    onRender(element) {
      const root = element.querySelector('.keypad-wrap');
      const showStep = (next, message = '') => {
        step = next;
        root.querySelector('[data-pin-step]').textContent = copy.pin.steps[next];
        root.querySelector('.pin-msg').textContent = message;
      };
      wireKeypad(root, async (pin, reset) => {
        reset();
        if (step === SETUP_STEPS.current) {
          if (!(await pinMatches(pin))) {
            showPinError(root, copy.pin.wrong);
          } else if (mode === 'remove') {
            await savePin(null);
            sheet.close();
            showToast(copy.pin.removed);
            onDone();
          } else {
            showStep(SETUP_STEPS.choose);
          }
        } else if (step === SETUP_STEPS.choose) {
          chosen = pin;
          showStep(SETUP_STEPS.repeat);
        } else if (pin === chosen) {
          await savePin(pin);
          sheet.close();
          setTimeout(() => showToast(copy.pin.set), TOAST_AFTER_CLOSING_MS);
          onDone();
        } else {
          chosen = '';
          showStep(SETUP_STEPS.choose);
          showPinError(root, copy.pin.mismatch);
        }
      });
    },
  });
}

async function togglePasskey() {
  if (state.data.bio) {
    state.data.bio = null;
    store.save(state.data);
    render({ keepScroll: true });
    showToast(copy.pin.passkeyOff);
    return;
  }
  try {
    state.data.bio = await createPasskey(copy.appName);
    if (!(await confirmWithPasskey(state.data.bio))) throw new Error('The new passkey could not be confirmed');
    store.save(state.data);
    vibrate('confirm');
    render({ keepScroll: true });
    showToast(copy.pin.passkeyOn);
  } catch (error) {
    state.data.bio = null;
    store.save(state.data);
    render({ keepScroll: true });
    if (error?.name !== 'NotAllowedError') showToast(copy.pin.passkeyUnavailable);
  }
}

function lockWhenHiddenForLong() {
  document.addEventListener('visibilitychange', () => {
    if (!state.data.pin) return;
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt >= HIDDEN_LONG_ENOUGH_TO_LOCK_MS && !state.view.covered) showLockScreen(() => render());
  });
}

const offerStep = {
  render: () => html`<div class="grow center lock-offer">
      <span class="emoji lock-offer-icon">🔐</span>
      <h1 class="title2 mt-12">${copy.pin.offerTitle}</h1>
      <p class="sub lock-offer-text">${copy.pin.offerText}</p>
    </div>
    <div class="actions"><button class="btn btn-primary" type="button" data-act="set-pin-during-onboarding">${copy.pin.offerAccept}</button>
      <button class="btn-text center" type="button" data-act="finish-onboarding">${copy.pin.offerDecline}</button></div>`,
};

export const pinLock = {
  deviceOnly: ['pin', 'bio'],
  install() {
    lockWhenHiddenForLong();
    passkeyAvailable().then((available) => {
      passkeyReady = available;
      if (state.view.tab === 'settings' && state.data.onboarded) render({ keepScroll: true });
    });
  },
  gate(proceed) {
    if (state.data.pin) showLockScreen(proceed);
    else proceed();
  },
  todayHeaderButtons: () => state.data.pin && html`<button class="icon-btn" type="button" data-act="lock-now" aria-label="${copy.pin.lockNow}">${ICONS.lock}</button>`,
  settingsSections() {
    const hasPin = Boolean(state.data.pin);
    const offersPasskey = hasPin && (passkeyReady || Boolean(state.data.bio));
    return {
      title: copy.pin.settingsTitle,
      rows: [
        switchRow({ act: 'toggle-pin', emoji: '🔐', label: copy.pin.settingsSwitch, isOn: hasPin }),
        hasPin && linkRow({ act: 'change-pin', label: copy.pin.change }),
        offersPasskey && switchRow({ act: 'toggle-passkey', label: copy.pin.passkeySwitch, isOn: Boolean(state.data.bio) }),
      ].filter(Boolean),
      note: offersPasskey ? `${copy.pin.settingsNote} ${copy.pin.passkeyNote}` : copy.pin.settingsNote,
    };
  },
  onboardingSteps: () => offerStep,
  actions: {
    'lock-now': () => showLockScreen(() => render()),
    'toggle-pin': () => openPinSetup(state.data.pin ? 'remove' : 'set'),
    'change-pin': () => openPinSetup('change'),
    'toggle-passkey': () => togglePasskey(),
    'set-pin-during-onboarding': () => openPinSetup('set', finishOnboarding),
  },
};
