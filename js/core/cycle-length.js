import { clamp, median, recencyWeightedStats } from './statistics.js';

// Where the numbers come from is in docs/science.md.
const AVERAGE_CYCLE_LENGTH = 28.7;
const FIRST_GUESS = { length: 28, shortest: 24, longest: 35 };

const RECENCY_DECAY = 0.85;
const CYCLES_BEFORE_TRIMMING = 3;
const FURTHEST_FROM_MEDIAN = 7;
const USUAL_VARIATION = 2;
const USUAL_VARIATION_WEIGHT = 2;
const VARIANCE_BETWEEN_WOMEN = 9;
const PULL_TO_AVERAGE = [0.5, 3];
const LATE_SIDE_IS_LONGER_BY = 1.3;
const SMALLEST_MARGIN = 2;
const SMALLEST_MARGIN_AT_FIRST = 3;
const CYCLES_FOR_THE_SMALLEST_MARGIN = 4;
const EIGHTY_PERCENT = 1.28;
const EIGHTY_PERCENT_BY_CYCLES = [1.89, 1.89, 1.64, 1.53, 1.48, 1.44, 1.42, 1.4, 1.38, 1.37];

const trimmed = (lengths) => {
  if (lengths.length < CYCLES_BEFORE_TRIMMING) return lengths;
  const middle = median(lengths);
  return lengths.map((length) => clamp(length, middle - FURTHEST_FROM_MEDIAN, middle + FURTHEST_FROM_MEDIAN));
};

function firstGuess() {
  const { length, shortest, longest } = FIRST_GUESS;
  return {
    average: AVERAGE_CYCLE_LENGTH,
    best: length,
    spread: (longest - shortest) / 2 / EIGHTY_PERCENT,
    range: (ahead) => ({
      best: length * ahead,
      earliest: length * ahead - Math.round((length - shortest) * Math.sqrt(ahead)),
      latest: length * ahead + Math.round((longest - length) * Math.sqrt(ahead)),
    }),
  };
}

export function estimateCycleLength(lengths) {
  if (!lengths.length) return firstGuess();
  const { mean, spreadOut, effectiveCount } = recencyWeightedStats(trimmed(lengths), RECENCY_DECAY);
  const variance = (USUAL_VARIATION_WEIGHT * USUAL_VARIATION ** 2 + effectiveCount * spreadOut) / (USUAL_VARIATION_WEIGHT + effectiveCount - 1);
  const pull = clamp(variance / VARIANCE_BETWEEN_WOMEN, ...PULL_TO_AVERAGE);
  const known = effectiveCount + pull;
  const average = (effectiveCount * mean + pull * AVERAGE_CYCLE_LENGTH) / known;
  const reach = EIGHTY_PERCENT_BY_CYCLES[Math.min(Math.round(effectiveCount), EIGHTY_PERCENT_BY_CYCLES.length - 1)];
  const smallest = lengths.length < CYCLES_FOR_THE_SMALLEST_MARGIN ? SMALLEST_MARGIN_AT_FIRST : SMALLEST_MARGIN;

  function range(ahead) {
    const margin = reach * Math.sqrt(ahead * variance + (ahead * ahead * variance) / known);
    const best = Math.round(average * ahead);
    return {
      best,
      earliest: Math.min(Math.round(average * ahead - margin), best - smallest),
      latest: Math.max(Math.round(average * ahead + LATE_SIDE_IS_LONGER_BY * margin), best + smallest),
    };
  }
  const next = range(1);
  return { average, best: next.best, spread: (next.latest - next.earliest) / 2 / EIGHTY_PERCENT, range };
}
