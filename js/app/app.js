import { createStore } from '../core/store.js';
import { SHARED_LOG_KEY } from '../core/shared-log.js';
import { deviceStorage, isAndroidApp } from '../ui/android.js';
import { keepBehindLayers } from '../ui/layers.js';
import { fitToScreen } from '../ui/fit-to-screen.js';
import { showToast } from '../ui/toast.js';
import { copy, edition, useEdition } from './edition.js';
import { lookAtSharedLog, startAndroidApp } from './android.js';
import { openStore, state } from './state.js';
import { handleActions, registerActions } from './actions.js';
import { registerScreen, render, shellActions, followAddress } from './shell.js';
import { applyTheme, followSystemTheme } from './theme.js';
import { installActions } from './install-hint.js';
import { infoActions } from './info-sheets.js';
import { pregnancyActions } from './pregnancy-mode.js';
import { bleedActions } from './bleed-question.js';
import { keepCurrent } from './keep-current.js';
import { backupActions } from './backup.js';
import { todayActions, todayScreen } from './screens/today.js';
import { guideActions, guideScreen } from './screens/guide.js';
import { calendarActions, calendarScreen } from './screens/calendar.js';
import { insightsActions, insightsScreen } from './screens/insights.js';
import { settingsActions, settingsScreen } from './screens/settings.js';
import { followSetupSteps, onboardingActions, onboardingScreen } from './screens/onboarding.js';

const SCREENS = {
  today: todayScreen,
  guide: guideScreen,
  calendar: calendarScreen,
  insights: insightsScreen,
  settings: settingsScreen,
  onboarding: onboardingScreen,
};

const SHARED_ACTIONS = [
  shellActions, todayActions, guideActions, calendarActions, insightsActions, settingsActions, onboardingActions,
  installActions, infoActions, pregnancyActions, bleedActions, backupActions,
];

function storeFor({ storageKey, name, logSheet, features, otherApp, herPhone }) {
  return createStore({
    key: storageKey,
    logKey: SHARED_LOG_KEY,
    appName: name,
    logFields: logSheet.flatMap((section) => section.fields ?? []),
    settings: Object.assign({}, ...features.map((feature) => feature.settings)),
    deviceOnly: features.flatMap((feature) => feature.deviceOnly ?? []),
    otherApp,
    herPhone,
    onSaveFailed: () => showToast(copy.common.saveFailed, { isUrgent: true }),
    storage: deviceStorage(),
  });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:' || isAndroidApp()) return;
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

function passGatesThenRender() {
  const gated = edition.features.filter((feature) => feature.gate);
  const openGates = gated.reduceRight((next, feature) => () => feature.gate(next), () => render());
  openGates();
}

export function startApp(chosenEdition) {
  useEdition(chosenEdition);
  lookAtSharedLog(edition);
  openStore(storeFor(edition));
  applyTheme();
  followSystemTheme();
  for (const [id, screen] of Object.entries(SCREENS)) registerScreen(id, screen);
  for (const actions of [...SHARED_ACTIONS, ...edition.features.map((feature) => feature.actions ?? {})]) registerActions(actions);
  handleActions();
  keepBehindLayers(document.getElementById('app'), document.getElementById('tabbar'));
  fitToScreen(() => {
    if (state.data.onboarded) render({ keepScroll: true });
  });
  keepCurrent();
  for (const feature of edition.features) feature.install?.();
  followAddress();
  followSetupSteps();
  passGatesThenRender();
  registerServiceWorker();
  startAndroidApp();
}
