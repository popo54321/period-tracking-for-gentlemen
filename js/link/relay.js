// Where the two phones meet. The same file is in My Cycle and WATCHOUT!.
export const RELAY = 'https://cycle-link.r-artikhun.workers.dev';

const PATIENCE_MS = 15_000;
const LARGEST_LAST_MINUTE_PARCEL = 60_000;

export async function askRelay(path, { method = 'GET', token = null, headers = {}, body = null, isLastMinute = false } = {}) {
  return fetch(`${RELAY}${path}`, {
    method,
    body,
    headers: { ...headers, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    // Lets a small request finish after the app is closed.
    keepalive: isLastMinute && (body?.byteLength ?? 0) < LARGEST_LAST_MINUTE_PARCEL,
    signal: AbortSignal.timeout(PATIENCE_MS),
  });
}
