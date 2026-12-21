import { edition } from './edition.js';

const keyFor = (name) => `${edition.id}.${name}`;

export const remember = (name, value) => localStorage.setItem(keyFor(name), String(value));
export const recall = (name) => localStorage.getItem(keyFor(name));
