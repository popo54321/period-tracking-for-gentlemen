import { colourAndroidBars, isAndroidApp } from '../ui/android.js';
import { state } from './state.js';

export const THEMES = ['system', 'light', 'dark'];

const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)');

function resolvedTheme() {
  const { theme } = state.data.settings;
  if (theme !== 'system') return theme;
  return systemPrefersDark.matches ? 'dark' : 'light';
}

export function applyTheme() {
  const root = document.documentElement;
  root.dataset.theme = resolvedTheme();
  if (!isAndroidApp()) return;
  const colour = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  colourAndroidBars({ top: colour('--bg'), bottom: colour('--surface'), isLight: root.dataset.theme === 'light' });
}

export function followSystemTheme() {
  systemPrefersDark.addEventListener('change', applyTheme);
}
