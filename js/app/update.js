import { showToast } from '../ui/toast.js';
import { isAndroidApp } from '../ui/android.js';
import { copy } from './edition.js';
import { checkForAndroidUpdate } from './android.js';

const newVersionOf = (registration) => registration.installing ?? registration.waiting;

export async function checkForUpdate() {
  if (isAndroidApp()) {
    checkForAndroidUpdate();
    return;
  }
  const registration = await navigator.serviceWorker?.getRegistration();
  if (!registration) {
    location.reload();
    return;
  }
  showToast(copy.settings.checkingForUpdate);
  try {
    await registration.update();
  } catch {
    showToast(copy.settings.updateOffline);
    return;
  }
  if (!newVersionOf(registration)) {
    showToast(copy.settings.upToDate);
    return;
  }
  showToast(copy.settings.updating);
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
}
