import { isAndroidApp } from './android.js';

const VIBRATION = { select: 8, confirm: 15, complete: 40, reject: [30, 40, 30] };

export function vibrate(kind) {
  if ('vibrate' in navigator) navigator.vibrate(VIBRATION[kind]);
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isInstalledApp = () => isAndroidApp() || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export const isPhone = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

export const afterNextPaint = (callback) => requestAnimationFrame(() => requestAnimationFrame(callback));
