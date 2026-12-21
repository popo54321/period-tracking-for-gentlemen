import { openInfoSheet } from '../ui/sheet.js';
import { copy } from './edition.js';
import { researchLabel } from './phase-view.js';

export const infoActions = {
  'explain-predictions': () => openInfoSheet(copy.info.predictionsTitle, copy.info.predictions),
  'explain-research-labels': () => openInfoSheet(copy.info.researchLabelsTitle, copy.info.researchLabels(researchLabel)),
};
