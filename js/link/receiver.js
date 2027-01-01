import { openedByCode, readCode, unlock } from './parcel.js';
import { askRelay } from './relay.js';
import { deviceStorage } from '../ui/android.js';

const LINK_KEY = 'watchout.link';
const ENDING_KEY = 'watchout.linkEnding';
export const HER_LOG_KEY = 'watchout.herLog';

const read = (key) => {
  try { return JSON.parse(deviceStorage().getItem(key)); } catch { return null; }
};
const write = (key, value) => (value ? deviceStorage().setItem(key, JSON.stringify(value)) : deviceStorage().removeItem(key));

export const currentLink = () => read(LINK_KEY);

export class CodeNotFound extends Error {}

export async function linkWithCode(typed) {
  if (!readCode(typed)) throw new CodeNotFound();
  const place = await openedByCode(typed);
  const response = await askRelay(`/code/${place.id}`, { method: 'POST' });
  if (response.status === 404) throw new CodeNotFound();
  if (!response.ok) throw new Error(`The relay answered ${response.status}`);
  const { id, key, receiverToken } = await unlock(await response.arrayBuffer(), place.key, `code:${place.id}`);
  write(LINK_KEY, { id, key, receiverToken, got: 0 });
}

let isCollecting = false;

// `keep` saves her log on this phone. Only then is the relay told to delete its copy.
export async function collect(keep) {
  const link = currentLink();
  if (!link || link.endedByHer || isCollecting) return false;
  isCollecting = true;
  try {
    const response = await askRelay(`/box/${link.id}`, { token: link.receiverToken });
    if (response.status === 410) {
      if (currentLink()?.id !== link.id) return false;
      write(LINK_KEY, { ...link, endedByHer: true });
      return true;
    }
    if (response.status !== 200) return false;
    const sent = Number(response.headers.get('x-sent'));
    const isNew = sent > link.got;
    if (isNew) {
      const contents = await unlock(await response.arrayBuffer(), link.key, `box:${link.id}:${sent}`);
      if (currentLink()?.id !== link.id) return false;
      keep(contents);
      write(LINK_KEY, { ...link, got: sent });
    }
    await askRelay(`/box/${link.id}?got=${sent}`, { method: 'DELETE', token: link.receiverToken });
    return isNew;
  } finally {
    isCollecting = false;
  }
}

async function endOnRelay({ id, receiverToken }) {
  try {
    const response = await askRelay(`/box/${id}`, { method: 'DELETE', token: receiverToken, isLastMinute: true });
    if (response.ok || response.status === 404) return;
  } catch { /* Offline: tried again when the app opens. */ }
  write(ENDING_KEY, [...(read(ENDING_KEY) ?? []).filter((other) => other.id !== id), { id, receiverToken }]);
}

export function endLink() {
  const link = currentLink();
  write(LINK_KEY, null);
  return link && !link.endedByHer ? endOnRelay(link) : Promise.resolve();
}

export async function finishEnding() {
  const waiting = read(ENDING_KEY);
  if (!waiting) return;
  write(ENDING_KEY, null);
  for (const link of waiting) await endOnRelay(link);
}
