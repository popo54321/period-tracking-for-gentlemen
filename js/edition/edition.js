import { flowSection, moodSection, symptomsSection } from '../app/log-sections.js';
import * as content from './content.js';
import { copy } from './copy.js';
import { pinLock } from './features/pin-lock.js';
import { snackRadar } from './features/snack-radar.js';
import { sourceSection } from './features/log-source.js';
import { trainingGuide } from './features/training.js';
import { birthControl } from './features/birth-control.js';
import { importantDays } from './features/important-days.js';
import { cheatSheet } from './features/cheat-sheet.js';
import { dateIdeasCards, handbookPages } from './features/handbook.js';
import { herDetails } from './features/her-details.js';
import { herPhone } from './features/her-phone.js';
import { herPhoneLog } from './her-phone-log.js';
import { myCycleLog } from './my-cycle-log.js';

export const edition = {
  id: 'watchout',
  name: 'WATCHOUT!',
  version: '1.15.0',
  wordmark: { text: 'WATCHOUT', mark: '!' },
  storageKey: 'watchout.v1',
  copy,
  content,
  otherApp: myCycleLog,
  herPhone: herPhoneLog,
  features: [herPhone, herDetails, pinLock, birthControl, importantDays, cheatSheet, handbookPages, snackRadar, dateIdeasCards, trainingGuide],
  logSheet: [flowSection, moodSection, symptomsSection, sourceSection],
};
