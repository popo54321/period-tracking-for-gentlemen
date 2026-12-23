import { html } from '../ui/html.js';
import { ICONS } from '../ui/icons.js';
import { vibrate } from '../ui/device.js';
import { hasOpenLayers } from '../ui/layers.js';
import { copy } from './edition.js';
import { state, refresh, today } from './state.js';

export const TABS = ['today', 'guide', 'calendar', 'insights', 'settings'];
const ONBOARDING = 'onboarding';

const screens = new Map();
let shownDay = null;
const appElement = () => document.getElementById('app');
const tabBar = () => document.getElementById('tabbar');

export const registerScreen = (id, screen) => screens.set(id, screen);

function renderTabBar() {
  const bar = tabBar();
  bar.hidden = false;
  bar.innerHTML = String(html`<div class="tabbar-inner" role="tablist">${TABS.map((id) => html`<button class="tab" type="button" role="tab" aria-selected="${state.view.tab === id}" data-act="switch-tab" data-tab="${id}"><span class="ic">${ICONS[id]}</span><span>${copy.tabs[id]}</span></button>`)}</div>`);
}

export function render({ keepScroll = false, scrollToTop = false, slide = 0 } = {}) {
  if (state.view.covered) return;
  refresh();
  shownDay = today();
  const app = appElement();
  if (!state.data.onboarded) {
    tabBar().hidden = true;
    const onboarding = screens.get(ONBOARDING);
    app.innerHTML = String(onboarding.render());
    onboarding.afterRender?.(app);
    return;
  }
  const screen = screens.get(state.view.tab);
  const scrolledTo = scrollY;
  const still = keepScroll || scrollToTop || slide !== 0;
  app.innerHTML = String(html`<main class="screen${still ? ' still' : ''}" data-screen="${state.view.tab}">${screen.render({ slide })}</main>`);
  renderTabBar();
  screen.afterRender?.(app.firstElementChild, { slide });
  if (scrollToTop) scrollTo(0, 0);
  else if (keepScroll || slide) scrollTo(0, scrolledTo);
}

const pageAddress = () => location.pathname + location.search;

function showTab(id) {
  state.view.tab = id;
  if (id !== 'calendar') state.view.calendarHint = false;
  render();
  scrollTo(0, 0);
}

function tabInAddress() {
  const id = location.hash.slice(1);
  return TABS.includes(id) ? id : 'today';
}

export function switchTab(id, { phase = null } = {}) {
  if (id === 'guide') state.view.guidePhase = phase;
  if (state.view.tab === id) {
    if (id === 'guide') {
      render();
      scrollTo(0, 0);
    }
    return;
  }
  const wasToday = state.view.tab === 'today';
  showTab(id);
  vibrate('select');
  if (wasToday) history.pushState({ layerDepth: 0, cameFromToday: true }, '', `#${id}`);
  else if (id === 'today' && history.state?.cameFromToday) history.back();
  else history.replaceState(history.state, '', id === 'today' ? pageAddress() : `#${id}`);
}

export function followAddress() {
  history.scrollRestoration = 'manual';
  state.view.tab = tabInAddress();
  const address = state.view.tab === 'today' ? pageAddress() : `#${state.view.tab}`;
  history.replaceState({ layerDepth: 0, cameFromToday: history.state?.cameFromToday }, '', address);
  addEventListener('popstate', () => {
    if (state.data.onboarded && !hasOpenLayers() && tabInAddress() !== state.view.tab) showTab(tabInAddress());
  });
}

export const showsAnEarlierDay = () => shownDay !== today();

export const shellActions = {
  'switch-tab': (trigger) => switchTab(trigger.dataset.tab),
};
