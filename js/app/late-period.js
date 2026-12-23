import { copy } from './edition.js';
import { state } from './state.js';

const DAY_TO_MENTION_A_TEST_WHEN_CYCLES_VARY = 35;

export function testAdvice() {
  const { current, phasesApply, cyclesVary } = state.analysis;
  if (!current || !phasesApply || current.mayBeMenopause) return '';
  if (cyclesVary) return current.day > DAY_TO_MENTION_A_TEST_WHEN_CYCLES_VARY ? copy.late.testWhenVarying : '';
  return current.daysPast >= 1 ? copy.late.test : '';
}

export function noDateReason() {
  const { current, waitingAfterHormones, phasesApply } = state.analysis;
  if (waitingAfterHormones) return copy.late.afterHormones;
  if (!phasesApply) return copy.late.onHormones;
  return current.mayBeMenopause ? copy.late.maybeMenopause : copy.late.noDate;
}
