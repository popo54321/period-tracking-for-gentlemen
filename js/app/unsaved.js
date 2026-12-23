import { confirmAction } from '../ui/dialog.js';
import { copy } from './edition.js';

export const guardUnsaved = (wasEdited, sheet) => ({
  hasUnsavedChanges: wasEdited,
  confirmDiscard: () => confirmAction({
    title: copy.common.discardTitle,
    message: copy.common.discardMessage,
    confirmLabel: copy.common.discard,
    cancelLabel: copy.common.keepEditing,
    onConfirm: () => sheet().discardAndClose(),
  }),
});
