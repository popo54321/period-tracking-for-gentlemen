// What only the Android app needs: updates, the phone's back button, and one log with the sister app on the same phone.
import { combineLogs, parseLog, SHARED_LOG_KEY } from '../core/shared-log.js';
import { deviceStorage, isAndroidApp, onAndroidNews } from '../ui/android.js';
import { confirmAction } from '../ui/dialog.js';
import { hasOpenLayers } from '../ui/layers.js';
import { hideToast, showToast } from '../ui/toast.js';
import { copy } from './edition.js';
import { recall, remember } from './device-memory.js';
import { state } from './state.js';

const LONG_ENOUGH_AWAY_MS = 5 * 60_000;
const TIME_TO_READ_MS = 1200;
const BETWEEN_INSTALL_OFFERS_MS = 3 * 86_400_000;
const FIRST_START_PATIENCE_MS = 4000;

const phone = () => globalThis.AndroidApp;

// Android keeps each app's files apart, so each app holds a copy of the log. A copy that holds everything in this one
// replaces it. When both have something of their own, they're joined by the same rules as in the browser.
function takeInOtherLog(speaksForHer) {
  const theirs = phone().takeInOtherLog();
  if (!theirs) return;
  try {
    const mine = deviceStorage().getItem(SHARED_LOG_KEY);
    phone().saveJoinedLog(JSON.stringify(combineLogs(parseLog(theirs), parseLog(mine), { speaksForHer })));
  } catch { /* A log that can't be read is left alone, and this app keeps its own. */ }
}

// Asking the other app can take a moment, so only the very first start waits for the answer. After that the page
// starts with its own copy and hears about news.
export function lookAtSharedLog({ speaksForHer = false } = {}) {
  if (!isAndroidApp()) return;
  phone().lookAtOtherApp();
  if (deviceStorage().getItem(SHARED_LOG_KEY) === null) phone().waitForOtherApp(FIRST_START_PATIENCE_MS);
  takeInOtherLog(speaksForHer);
}

export function onSharedLogNews({ speaksForHer = false }, listener) {
  onAndroidNews('log', () => {
    takeInOtherLog(speaksForHer);
    listener();
  });
}

function goBackInApp() {
  const { layerDepth, cameFromToday, setupStep } = history.state ?? {};
  if (!layerDepth && !cameFromToday && !setupStep) return false;
  history.back();
  return true;
}

const offerInstall = () => confirmAction({
  title: copy.androidUpdate.title,
  message: copy.androidUpdate.message,
  confirmLabel: copy.androidUpdate.install,
  cancelLabel: copy.androidUpdate.later,
  tone: 'primary',
  onConfirm: () => phone().installUpdate(),
});

function offerInstallAfterDownload() {
  hideToast();
  offerInstall();
}

const offerDownloadPage = () => confirmAction({
  title: copy.androidUpdate.failedTitle,
  message: copy.androidUpdate.failedMessage,
  confirmLabel: copy.androidUpdate.open,
  cancelLabel: copy.androidUpdate.later,
  tone: 'primary',
  onConfirm: () => phone().openDownloadPage(),
});

const SAYS = {
  latest: () => showToast(copy.settings.upToDate),
  offline: () => showToast(copy.settings.updateOffline),
  failed: () => showToast(copy.androidUpdate.failed),
  ready() {
    showToast(copy.settings.updating);
    setTimeout(() => phone().restart(), TIME_TO_READ_MS);
  },
  downloading: ({ percent }) => showToast(copy.androidUpdate.downloading(percent), { stays: true }),
  'needs-install': offerInstallAfterDownload,
  'install-failed': offerDownloadPage,
};

function offerInstallNowAndThen() {
  const since = Date.now() - Number(recall('installOffered') ?? 0);
  if (!state.data.onboarded || state.view.covered || hasOpenLayers() || (since >= 0 && since < BETWEEN_INSTALL_OFFERS_MS)) return;
  remember('installOffered', Date.now());
  offerInstall();
}

export function checkForAndroidUpdate() {
  showToast(copy.settings.checkingForUpdate);
  phone().checkForUpdate(true);
}

// A new version downloads by itself and starts with the next opening, or after a longer break when nothing is open.
// The rare one that needs the whole Android app replaced is installed while the app is out of sight.
export function startAndroidApp() {
  if (!isAndroidApp()) return;
  window.goBackInApp = goBackInApp;
  onAndroidNews('update', (news) => {
    const { state: outcome, isAskedFor } = news;
    if (isAskedFor) SAYS[outcome]?.(news);
    else if (outcome === 'needs-install' && !phone().installsQuietly()) offerInstallNowAndThen();
  });
  let hiddenAt = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      if (state.data.onboarded && !hasOpenLayers()) phone().installQuietly();
      return;
    }
    const wasAwayLong = Math.abs(Date.now() - hiddenAt) >= LONG_ENOUGH_AWAY_MS;
    if (wasAwayLong && state.data.onboarded && !hasOpenLayers() && phone().hasUpdateReady()) phone().restart();
    else phone().checkForUpdate(false);
  });
  phone().started();
  phone().checkForUpdate(false);
}
