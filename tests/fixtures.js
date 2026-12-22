import { addDays } from '../js/core/dates.js';

export function periodLogs(starts, { days = 1, flow = 'medium' } = {}) {
  const logs = {};
  for (const start of starts) {
    for (let day = 0; day < days; day++) logs[addDays(start, day)] = { flow };
  }
  return logs;
}

export const startsEvery = (first, count, cycleLength) =>
  Array.from({ length: count }, (_, index) => addDays(first, index * cycleLength));

export function moodLogs(starts, moodsByDaysBefore) {
  const logs = {};
  for (const start of starts.slice(1)) {
    for (const [daysBefore, entry] of moodsByDaysBefore) logs[addDays(start, -daysBefore)] = entry;
  }
  return logs;
}

export class MemoryStorage {
  #items = new Map();
  getItem(key) { return this.#items.has(key) ? this.#items.get(key) : null; }
  setItem(key, value) { this.#items.set(key, String(value)); }
  removeItem(key) { this.#items.delete(key); }
  key(index) { return [...this.#items.keys()][index] ?? null; }
  get length() { return this.#items.size; }
}
