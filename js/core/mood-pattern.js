import { daysBetween } from './dates.js';
import { PHASES, phaseLayout, phaseOnDay, PREMENSTRUAL_DAYS } from './phases.js';
import { SHORTEST_REAL_CYCLE } from './cycles.js';
import { PARTNERS_GUESS } from './shared-log.js';
import { clamp } from './statistics.js';

export const HARD_MOODS = ['sensitive', 'sad', 'anxious', 'irritable', 'angry'];

const LONGEST_CYCLE_TO_LEARN_FROM = 60;
const WEIGHT_OF_A_GUESS = 1;
const WEIGHT_OF_A_FIRST_HAND_ANSWER = 2;
const CYCLES_UNTIL_FULLY_PERSONAL = 6;
const DAYS_BEFORE_PERIOD_TRACKED = 14;
const LAST_DAYS_THAT_COUNT_FOR_TIMING = 10;
const CYCLES_TO_TRUST_A_DAY = 2;
const DAYS_TO_COMPARE_WITH = 4;
const HARDER_THAN_AFTER_HER_PERIOD_BY = 0.3;

const weightOf = (entry) => (entry.source === PARTNERS_GUESS ? WEIGHT_OF_A_GUESS : WEIGHT_OF_A_FIRST_HAND_ANSWER);
const recordsFeelings = (entry) => entry && (entry.moods?.length || entry.symptoms?.length || entry.cravings?.length);
// My Cycle can log anxiety as a symptom, and WATCHOUT! shows that as a mood.
const moodsIn = ({ moods = [], symptoms = [] }) => (symptoms.includes('anxious') && !moods.includes('anxious') ? [...moods, 'anxious'] : moods);
const increment = (counts, key, by) => counts.set(key, (counts.get(key) ?? 0) + by);
const ranked = (counts) => [...counts].sort((a, b) => b[1] - a[1]);

function emptyPhaseTally() {
  return { moods: new Map(), symptoms: new Map(), cravings: new Map(), moodWeight: 0, hardWeight: 0, moodDays: 0, cravingDays: 0, cyclesWithMoods: new Set(), cyclesWithCravings: new Set() };
}

function locateInCycle(date, periods, layout, timing) {
  const index = periods.findLastIndex((period) => period.start <= date);
  if (index < 0) return null;
  const start = periods[index].start;
  const nextStart = periods[index + 1]?.start ?? null;
  const length = nextStart ? daysBetween(start, nextStart) : layout.cycleLength;
  if (length < SHORTEST_REAL_CYCLE || length > LONGEST_CYCLE_TO_LEARN_FROM) return null;
  const cycleLayout = nextStart ? phaseLayout(length, layout.phases.menstrual[1], timing) : layout;
  const phase = phaseOnDay(daysBetween(start, date) + 1, cycleLayout);
  return { cycle: index, phase, daysBeforeNextPeriod: nextStart ? daysBetween(date, nextStart) : null };
}

function tallyLogs({ logs, periods, layout, today, timing, isPregnantOn }) {
  const phases = Object.fromEntries(PHASES.map((phase) => [phase, emptyPhaseTally()]));
  const moodsByDaysBefore = new Map();
  const cyclesWithMoods = new Set();
  const cyclesWithLateMoods = new Set();
  let moodLogs = 0;
  for (const [date, entry] of Object.entries(logs)) {
    if (!recordsFeelings(entry) || date > today || isPregnantOn(date)) continue;
    const place = locateInCycle(date, periods, layout, timing);
    if (!place) continue;
    const weight = weightOf(entry);
    const tally = phases[place.phase];
    const moods = moodsIn(entry);
    if (moods.length) {
      for (const mood of moods) increment(tally.moods, mood, weight);
      const isHard = moods.some((mood) => HARD_MOODS.includes(mood));
      tally.moodWeight += weight;
      tally.hardWeight += isHard ? weight : 0;
      tally.moodDays += 1;
      tally.cyclesWithMoods.add(place.cycle);
      cyclesWithMoods.add(place.cycle);
      moodLogs += 1;
      const before = place.daysBeforeNextPeriod;
      if (before >= 1 && before <= LAST_DAYS_THAT_COUNT_FOR_TIMING) cyclesWithLateMoods.add(place.cycle);
      if (before >= 1 && before <= DAYS_BEFORE_PERIOD_TRACKED) {
        const day = moodsByDaysBefore.get(before) ?? { hard: 0, total: 0, cycles: new Set() };
        day.total += weight;
        day.cycles.add(place.cycle);
        if (isHard) day.hard += weight;
        moodsByDaysBefore.set(before, day);
      }
    }
    for (const symptom of entry.symptoms ?? []) increment(tally.symptoms, symptom, weight);
    if (entry.cravings?.length) {
      tally.cravingDays += 1;
      tally.cyclesWithCravings.add(place.cycle);
      for (const craving of entry.cravings) increment(tally.cravings, craving, weight);
    }
  }
  return { phases, moodsByDaysBefore, cyclesWithMoods: cyclesWithMoods.size, cyclesWithLateMoods: cyclesWithLateMoods.size, moodLogs };
}

function summarisePhase(tally) {
  return {
    hasEnoughMoods: tally.moodDays >= 5 && tally.cyclesWithMoods.size >= 3,
    topMoods: ranked(tally.moods).slice(0, 3).map(([mood, weight]) => ({ mood, share: weight / tally.moodWeight })),
    topSymptoms: ranked(tally.symptoms).slice(0, 3).map(([symptom]) => symptom),
    hasEnoughCravings: tally.cravingDays >= 3 && tally.cyclesWithCravings.size >= 2,
    topCravings: ranked(tally.cravings).slice(0, 3).map(([craving]) => craving),
  };
}

function hardShareAfterHerPeriod({ follicular }) {
  return follicular.moodDays >= DAYS_TO_COMPARE_WITH ? follicular.hardWeight / follicular.moodWeight : null;
}

function findHardestStretch({ moodsByDaysBefore, phases }) {
  const usually = hardShareAfterHerPeriod(phases);
  if (usually === null) return null;
  const isHard = (daysBefore) => {
    const day = moodsByDaysBefore.get(daysBefore);
    return day && day.cycles.size >= CYCLES_TO_TRUST_A_DAY && day.hard / day.total >= 0.5;
  };
  const closest = [1, 2, 3, 4].find(isHard);
  if (!closest) return null;
  let furthest = closest;
  let quietDays = 0;
  for (let daysBefore = closest + 1; daysBefore <= DAYS_BEFORE_PERIOD_TRACKED; daysBefore++) {
    if (isHard(daysBefore)) { furthest = daysBefore; quietDays = 0; }
    else if (++quietDays > 1) break;
  }
  if (furthest === closest) return null;
  const stretch = [...moodsByDaysBefore].filter(([daysBefore]) => daysBefore >= closest && daysBefore <= furthest).map(([, day]) => day);
  const sumOf = (key) => stretch.reduce((sum, day) => sum + day[key], 0);
  const isClearlyHarder = sumOf('hard') / sumOf('total') - usually >= HARDER_THAN_AFTER_HER_PERIOD_BY;
  return isClearlyHarder ? { fromDaysBefore: furthest, toDaysBefore: closest } : null;
}

export function learnMoodPattern(input) {
  const tally = tallyLogs(input);
  return {
    ready: tally.cyclesWithMoods >= 3 && tally.moodLogs >= 10,
    cyclesWithMoods: tally.cyclesWithMoods,
    cyclesWithLateMoods: tally.cyclesWithLateMoods,
    phases: Object.fromEntries(PHASES.map((phase) => [phase, summarisePhase(tally.phases[phase])])),
    hardestStretch: findHardestStretch(tally),
  };
}

const blend = (standard, personal, share) => Math.round((1 - share) * standard + share * personal);

// Only the start of the pre-period days is learned. Mood can't show when she ovulates.
export function personaliseTiming({ cyclesWithLateMoods, hardestStretch }) {
  const isLearned = Boolean(hardestStretch) && cyclesWithLateMoods >= 2;
  const share = isLearned ? Math.min(1, cyclesWithLateMoods / CYCLES_UNTIL_FULLY_PERSONAL) : 0;
  return {
    personalShare: share,
    premenstrualDays: isLearned ? blend(PREMENSTRUAL_DAYS, clamp(hardestStretch.fromDaysBefore, 3, 10), share) : PREMENSTRUAL_DAYS,
  };
}
