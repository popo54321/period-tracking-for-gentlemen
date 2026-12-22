const VERSION = 'watchout-1.3.0';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './css/edition.css',
  './js/app/actions.js',
  './js/app/app.js',
  './js/app/backup.js',
  './js/app/day-edits.js',
  './js/app/device-memory.js',
  './js/app/edition.js',
  './js/app/info-sheets.js',
  './js/app/install-hint.js',
  './js/app/log-sections.js',
  './js/app/log-sheet.js',
  './js/app/other-app.js',
  './js/app/phase-view.js',
  './js/app/pregnancy-mode.js',
  './js/app/screens/calendar.js',
  './js/app/screens/guide.js',
  './js/app/screens/insights.js',
  './js/app/screens/onboarding.js',
  './js/app/screens/settings.js',
  './js/app/screens/today.js',
  './js/app/settings-rows.js',
  './js/app/shell.js',
  './js/app/state.js',
  './js/app/theme.js',
  './js/app/update.js',
  './js/core/analysis.js',
  './js/core/assessment.js',
  './js/core/cycles.js',
  './js/core/calendar-file.js',
  './js/core/dates.js',
  './js/core/fertility.js',
  './js/core/important-days.js',
  './js/core/mood-pattern.js',
  './js/core/period-status.js',
  './js/core/periods.js',
  './js/core/phases.js',
  './js/core/pregnancy.js',
  './js/core/shared-log.js',
  './js/core/statistics.js',
  './js/core/store.js',
  './js/edition/content.js',
  './js/edition/copy.js',
  './js/edition/edition.js',
  './js/edition/features/log-source.js',
  './js/edition/features/passkey.js',
  './js/edition/features/pin-lock.js',
  './js/edition/my-cycle-log.js',
  './js/edition/features/birth-control.js',
  './js/edition/features/cheat-sheet.js',
  './js/edition/features/handbook.js',
  './js/edition/features/important-days.js',
  './js/edition/features/snack-radar.js',
  './js/edition/features/training.js',
  './js/main.js',
  './js/ui/device.js',
  './js/ui/dialog.js',
  './js/ui/fit-to-screen.js',
  './js/ui/format.js',
  './js/ui/gestures.js',
  './js/ui/html.js',
  './js/ui/icons.js',
  './js/ui/layers.js',
  './js/ui/ring.js',
  './js/ui/sheet.js',
  './js/ui/toast.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== VERSION).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

function fetchAndRemember(request) {
  return fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' }).then((response) => {
    const saved = response.clone();
    caches.open(VERSION).then((cache) => cache.put(request, saved));
    return response;
  });
}

function fromCache(request) {
  return caches.match(request, { ignoreSearch: true }).then((cached) => cached || caches.match('./index.html'));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(fetchAndRemember(request).catch(() => fromCache(request)));
});
