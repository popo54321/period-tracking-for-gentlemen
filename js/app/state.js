import { analyse } from '../core/analysis.js';
import { localToday } from '../core/dates.js';
import { featureParts } from './edition.js';

export const state = {
  data: null,
  analysis: null,
  view: {
    tab: 'today',
    calendarMonth: null,
    calendarHint: false,
    guidePhase: null,
    onboardingStep: 0,
    onboardingFoundALog: null,
    onboardingMonth: null,
    showAllWarnings: false,
    showAllHistory: false,
    ringHasAnimated: false,
    installHint: 'unseen',
    covered: false,
  },
};

export let store = null;

export function openStore(chosenStore) {
  store = chosenStore;
  state.data = store.load();
  refresh();
}

export const today = () => localToday();

export function refresh() {
  state.analysis = analyse(state.data, today(), Object.assign({}, ...featureParts('cycleOptions', state.data)));
}

export function persist() {
  store.save(state.data);
  refresh();
}

export function replaceData(data) {
  state.data = data;
  refresh();
}
