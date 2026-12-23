import { isIsoDate } from './dates.js';

const HORMONAL = 'hormonal';

// What My Cycle asks her and the dates can't show. Both apps turn her answers into the same options for the calculation.
export const usesHormones = ({ contraception = '', pill = false }) => contraception === HORMONAL || (contraception === '' && pill === true);

export function cycleOptions(facts) {
  const onHormones = usesHormones(facts);
  const perimenopause = facts.perimenopause === true;
  return {
    phasesApply: !onHormones,
    cyclesVary: !onHormones && (facts.irregular === true || perimenopause),
    perimenopause,
    hormonesOffOn: !onHormones && isIsoDate(facts.hormonesOffOn) ? facts.hormonesOffOn : '',
  };
}
