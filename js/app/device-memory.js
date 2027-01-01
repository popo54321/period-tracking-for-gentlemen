import { deviceStorage } from '../ui/android.js';
import { edition } from './edition.js';

const keyFor = (name) => `${edition.id}.${name}`;

export function remember(name, value) {
  try {
    deviceStorage().setItem(keyFor(name), String(value));
  } catch { /* These are only small conveniences, so a full phone can go without them. */ }
}

export const recall = (name) => deviceStorage().getItem(keyFor(name));
