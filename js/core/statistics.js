export const clamp = (value, lowest, highest) => Math.min(Math.max(value, lowest), highest);

export const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function recencyWeightedStats(valuesOldestFirst, decayPerStep) {
  const weights = valuesOldestFirst.map((_, index) => decayPerStep ** (valuesOldestFirst.length - 1 - index));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const weighted = (amountOf) => valuesOldestFirst.reduce((sum, value, index) => sum + weights[index] * amountOf(value), 0) / totalWeight;
  const mean = weighted((value) => value);
  return {
    mean,
    spreadOut: weighted((value) => (value - mean) ** 2),
    effectiveCount: totalWeight ** 2 / weights.reduce((sum, weight) => sum + weight * weight, 0),
  };
}
