import { daysBetween } from './dates.js';
import { PHASES, phaseLayout, phaseOnDay, OVULATION_DAYS_BEFORE_PERIOD, PREMENSTRUAL_DAYS } from './phases.js';
import { SHORTEST_REAL_CYCLE } from './cycles.js';
import { clamp } from './statistics.js';

export const HARD_MOODS = ['sensitive', 'sad', 'anxious', 'irritable', 'angry'];
export const GOOD_MOODS = ['happy', 'affectionate'];

const LONGEST_CYCLE_TO_LEARN_FROM = 60;
const WEIGHT_OF_A_GUESS = 1;
const WEIGHT_OF_A_FIRST_HAND_ANSWER = 2;
const CYCLES_UNTIL_FULLY_PERSONAL = 6;
const DAYS_BEFORE_PERIOD_TRACKED = 22;

const weightOf = (entry) => (entry.source === 'guess' ? WEIGHT_OF_A_GUESS : WEIGHT_OF_A_FIRST_HAND_ANSWER);
const recordsFeelings = (entry) => entry && (entry.moods?.length || entry.symptoms?.length || entry.cravings?.length);
const increment = (counts, key, by) => counts.set(key, (counts.get(key) ?? 0) + by);
const ranked = (counts) => [...counts].sort((a, b) => b[1] - a[1]);

function emptyPhaseTally() {
  return { moods: new Map(), symptoms: new Map(), cravings: new Map(), moodWeight: 0, cravingDays: 0, cyclesWithMoods: new Set(), cyclesWithCravings: new Set() };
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
  let moodLogs = 0;
  for (const [date, entry] of Object.entries(logs)) {
    if (!recordsFeelings(entry) || date > today || isPregnantOn(date)) continue;
    const place = locateInCycle(date, periods, layout, timing);
    if (!place) continue;
    const weight = weightOf(entry);
    const tally = phases[place.phase];
    const moods = entry.moods ?? [];
    if (moods.length) {
      for (const mood of moods) increment(tally.moods, mood, weight);
      tally.moodWeight += weight;
      tally.cyclesWithMoods.add(place.cycle);
      cyclesWithMoods.add(place.cycle);
      moodLogs += 1;
      const before = place.daysBeforeNextPeriod;
      if (before >= 1 && before <= DAYS_BEFORE_PERIOD_TRACKED) {
        const day = moodsByDaysBefore.get(before) ?? { hard: 0, good: 0, total: 0 };
        day.total += weight;
        if (moods.some((mood) => HARD_MOODS.includes(mood))) day.hard += weight;
        if (moods.some((mood) => GOOD_MOODS.includes(mood))) day.good += weight;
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
  return { phases, moodsByDaysBefore, cyclesWithMoods: cyclesWithMoods.size, moodLogs };
}

function summarisePhase(tally) {
  return {
    hasEnoughMoods: tally.moodWeight >= 4 && tally.cyclesWithMoods.size >= 2,
    topMoods: ranked(tally.moods).slice(0, 3).map(([mood, weight]) => ({ mood, share: weight / tally.moodWeight })),
    topSymptoms: ranked(tally.symptoms).slice(0, 3).map(([symptom]) => symptom),
    hasEnoughCravings: tally.cravingDays >= 3 && tally.cyclesWithCravings.size >= 2,
    topCravings: ranked(tally.cravings).slice(0, 3).map(([craving]) => craving),
  };
}

function findHardestStretch(moodsByDaysBefore) {
  const isHard = (daysBefore) => {
    const day = moodsByDaysBefore.get(daysBefore);
    return day && day.total >= 2 && day.hard / day.total >= 0.5;
  };
  const closest = [1, 2, 3, 4].find(isHard);
  if (!closest) return null;
  let furthest = closest;
  let quietDays = 0;
  for (let daysBefore = closest + 1; daysBefore <= 14; daysBefore++) {
    if (isHard(daysBefore)) { furthest = daysBefore; quietDays = 0; }
    else if (++quietDays > 1) break;
  }
  return furthest > closest ? { fromDaysBefore: furthest, toDaysBefore: closest } : null;
}

function findBestStretch(moodsByDaysBefore) {
  let best = null;
  let mostGood = 0;
  for (let closest = 8; closest <= 19; closest++) {
    let good = 0;
    let total = 0;
    for (let daysBefore = closest; daysBefore < closest + 4; daysBefore++) {
      good += moodsByDaysBefore.get(daysBefore)?.good ?? 0;
      total += moodsByDaysBefore.get(daysBefore)?.total ?? 0;
    }
    if (total >= 4 && good / total >= 0.5 && good > mostGood) {
      mostGood = good;
      best = { fromDaysBefore: closest + 3, toDaysBefore: closest };
    }
  }
  return best;
}

export function learnMoodPattern(input) {
  const tally = tallyLogs(input);
  return {
    ready: tally.cyclesWithMoods >= 3 && tally.moodLogs >= 10,
    cyclesWithMoods: tally.cyclesWithMoods,
    phases: Object.fromEntries(PHASES.map((phase) => [phase, summarisePhase(tally.phases[phase])])),
    hardestStretch: findHardestStretch(tally.moodsByDaysBefore),
    bestStretch: findBestStretch(tally.moodsByDaysBefore),
  };
}

const blend = (standard, personal, share) => Math.round((1 - share) * standard + share * personal);

export function personaliseTiming(pattern) {
  const cycles = pattern.cyclesWithMoods;
  const share = cycles < 2 ? 0 : Math.min(1, cycles / CYCLES_UNTIL_FULLY_PERSONAL);
  const timing = {
    personalShare: share,
    premenstrualDays: PREMENSTRUAL_DAYS,
    ovulationDaysBeforePeriod: OVULATION_DAYS_BEFORE_PERIOD,
    learnedOvulation: false,
  };
  if (share === 0) return timing;
  if (pattern.hardestStretch) {
    timing.premenstrualDays = blend(PREMENSTRUAL_DAYS, clamp(pattern.hardestStretch.fromDaysBefore, 3, 10), share);
  }
  if (pattern.bestStretch) {
    const personalOvulation = clamp(pattern.bestStretch.fromDaysBefore - 2, 10, 18);
    timing.ovulationDaysBeforePeriod = blend(OVULATION_DAYS_BEFORE_PERIOD, personalOvulation, share);
    timing.learnedOvulation = timing.ovulationDaysBeforePeriod !== OVULATION_DAYS_BEFORE_PERIOD;
  }
  return timing;
}
