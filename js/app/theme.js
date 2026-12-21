import { state } from './state.js';

export const THEMES = ['system', 'light', 'dark'];

const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)');

function resolvedTheme() {
  const { theme } = state.data.settings;
  if (theme !== 'system') return theme;
  return systemPrefersDark.matches ? 'dark' : 'light';
}

export function applyTheme() {
  document.documentElement.dataset.theme = resolvedTheme();
}

export function followSystemTheme() {
  systemPrefersDark.addEventListener('change', applyTheme);
}
