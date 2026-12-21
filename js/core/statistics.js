export const clamp = (value, lowest, highest) => Math.min(Math.max(value, lowest), highest);

export const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function recencyWeightedStats(valuesOldestFirst, decayPerStep) {
  const count = valuesOldestFirst.length;
  if (!count) return { mean: null, deviation: null };
  const weights = valuesOldestFirst.map((_, index) => decayPerStep ** (count - 1 - index));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const mean = valuesOldestFirst.reduce((sum, value, index) => sum + weights[index] * value, 0) / totalWeight;
  const variance = valuesOldestFirst.reduce((sum, value, index) => sum + weights[index] * (value - mean) * (value - mean), 0) / totalWeight;
  const deviation = count > 1 ? Math.sqrt(variance * count / (count - 1)) : null;
  return { mean, deviation };
}
