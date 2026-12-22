import { count, dayMonthYear } from '../ui/format.js';
import { confirmAction } from '../ui/dialog.js';
import { showToast } from '../ui/toast.js';
import { isPhone } from '../ui/device.js';
import { analyse } from '../core/analysis.js';
import { copy, edition } from './edition.js';
import { state, store, today, replaceData } from './state.js';
import { render } from './shell.js';
import { applyTheme } from './theme.js';

const JSON_TYPE = 'application/json';
const REVOKE_LINK_AFTER_MS = 2000;

async function shareFile(file, title) {
  if (!isPhone() || !navigator.canShare?.({ files: [file] })) return false;
  await navigator.share({ files: [file], title });
  return true;
}

function downloadFile(file) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), REVOKE_LINK_AFTER_MS);
}

export async function saveFile(file, title) {
  try {
    if (await shareFile(file, title)) return 'shared';
  } catch (error) {
    if (error?.name === 'AbortError') return null;
  }
  downloadFile(file);
  return 'downloaded';
}

export async function exportBackup() {
  const file = new File([store.exportBackup(state.data)], `${edition.id}-backup-${today()}.json`, { type: JSON_TYPE });
  const outcome = await saveFile(file, copy.backup.shareTitle);
  if (outcome) showToast(outcome === 'shared' ? copy.backup.shared : copy.backup.downloaded);
}

function confirmRestore(backup) {
  const periods = analyse(backup, today()).periods.length;
  const lastEntry = Object.keys(backup.logs).sort().at(-1);
  confirmAction({
    title: copy.backup.replaceTitle,
    message: copy.backup.replaceMessage(count(periods, 'period'), lastEntry ? dayMonthYear(lastEntry) : copy.backup.none),
    confirmLabel: copy.backup.replace,
    onConfirm: () => {
      replaceData(store.restoreBackup(state.data, backup));
      applyTheme();
      render();
      showToast(copy.backup.restored);
    },
  });
}

export async function importBackup(file) {
  try {
    confirmRestore(store.readBackup(await file.text()));
  } catch {
    showToast(copy.backup.notABackup);
  }
}

export function watchBackupPicker(input) {
  input.onchange = () => {
    if (input.files[0]) importBackup(input.files[0]);
    input.value = '';
  };
}

export const backupActions = {
  'export-backup': () => exportBackup(),
  'import-backup': () => document.getElementById('import-file').click(),
};
