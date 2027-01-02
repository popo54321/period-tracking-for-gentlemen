// The Android app gives the page window.AndroidApp (android/java/…/Bridge.java). In a browser there's none.
const phone = () => globalThis.AndroidApp;

export const isAndroidApp = () => Boolean(phone());

const names = () => JSON.parse(phone().names());

// Works like localStorage, but writes at once to the app's own files. A browser writes a little later, and
// Android can close the app before that.
const androidStorage = {
  getItem: (name) => (name === phone().otherKey() ? phone().otherSettings() : phone().read(name)) ?? null,
  setItem(name, value) {
    if (!phone().write(name, String(value))) throw new Error('The phone could not save this');
  },
  removeItem: (name) => { phone().remove(name); },
  key: (index) => names()[index] ?? null,
  get length() { return names().length; },
};

export const deviceStorage = () => (isAndroidApp() ? androidStorage : globalThis.localStorage);

// As in Chrome on Android: a page can go straight to another app, a backup only to Downloads.
export async function saveOnAndroid(file) {
  const text = await file.text();
  return phone().saveFile(file.name, file.type, text, file.type === 'text/html');
}

export const shareTextOnAndroid = (text) => phone().shareText(text);

export const printOnAndroid = (title) => phone().print(title);

export const colourAndroidBars = ({ top, bottom, isLight }) => phone().colourBars(top, bottom, isLight);

export function onAndroidNews(type, listener) {
  const hear = ({ detail }) => { if (detail.type === type) listener(detail); };
  addEventListener('androidapp', hear);
  return () => removeEventListener('androidapp', hear);
}

export const hasPhoneLock = () => phone().hasScreenLock();

// Asks for a finger, a face or the phone's own PIN or pattern.
export const passesPhoneLock = (title) => new Promise((resolve) => {
  const stop = onAndroidNews('owner', ({ ok }) => {
    stop();
    resolve(ok);
  });
  phone().confirmOwner(title);
});

// Notifications at chosen times, kept and shown by the phone itself: [{ at: '2027-01-09T09:00', kind, text }].
export const mayRemind = () => phone().mayRemind();

export const setReminders = (reminders) => phone().setReminders(JSON.stringify(reminders));

export const openReminderSettings = () => phone().openReminderSettings();

// Android shows its own question the first time. Later it answers at once.
export const askToRemind = () => new Promise((resolve) => {
  const stop = onAndroidNews('reminders', ({ ok }) => {
    stop();
    resolve(ok);
  });
  phone().askToRemind();
});
