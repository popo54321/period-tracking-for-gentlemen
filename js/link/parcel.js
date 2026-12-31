// Locks and unlocks what travels between the two phones. The same file is in My Cycle and WATCHOUT!.

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 16;
const CODE_GROUP = 4;
const LOCK = 'AES-GCM';
const NONCE_BYTES = 12;

const encode = (text) => new TextEncoder().encode(text);

export function toText(bytes) {
  let binary = '';
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

const toBytes = (text) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (letter) => letter.charCodeAt(0));

export const randomText = (bytes) => toText(crypto.getRandomValues(new Uint8Array(bytes)));
export const hashOf = async (text) => toText(await crypto.subtle.digest('SHA-256', encode(text)));

export function newCode() {
  const letters = [...crypto.getRandomValues(new Uint8Array(CODE_LENGTH))].map((byte) => CODE_LETTERS[byte % CODE_LETTERS.length]).join('');
  return letters.match(new RegExp(`.{${CODE_GROUP}}`, 'g')).join('-');
}

// People paste the whole message, or type it with spaces and small letters.
export function readCode(typed) {
  const group = `[${CODE_LETTERS}]{${CODE_GROUP}}`;
  const text = String(typed).toUpperCase();
  const inMessage = text.match(new RegExp(`(?:^|[^A-Z0-9])(${group}(?:[-\\u2010-\\u2015 ]+${group}){3})(?![A-Z0-9])`));
  const letters = (inMessage?.[1] ?? text).replace(/[^A-Z0-9]/g, '');
  return new RegExp(`^[${CODE_LETTERS}]{${CODE_LENGTH}}$`).test(letters) ? letters : null;
}

const importKey = (bytes) => crypto.subtle.importKey('raw', bytes, LOCK, false, ['encrypt', 'decrypt']);

// The code itself never leaves the phones. Both work out the same place and key from it.
export async function openedByCode(code) {
  const secret = await crypto.subtle.importKey('raw', encode(readCode(code)), 'HKDF', false, ['deriveBits']);
  const derive = (purpose, bytes) => crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: encode('cycle-link'), info: encode(purpose) }, secret, bytes * 8);
  return { id: toText(await derive('place', 16)), key: toText(await derive('key', 32)) };
}

// `label` is checked when unlocking, so a parcel can't be passed off as another one.
export async function lock(value, key, label) {
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
  const locked = await crypto.subtle.encrypt({ name: LOCK, iv: nonce, additionalData: encode(label) }, await importKey(toBytes(key)), encode(JSON.stringify(value)));
  const parcel = new Uint8Array(NONCE_BYTES + locked.byteLength);
  parcel.set(nonce);
  parcel.set(new Uint8Array(locked), NONCE_BYTES);
  return parcel;
}

export async function unlock(parcel, key, label) {
  const bytes = new Uint8Array(parcel);
  const opened = await crypto.subtle.decrypt({ name: LOCK, iv: bytes.slice(0, NONCE_BYTES), additionalData: encode(label) }, await importKey(toBytes(key)), bytes.slice(NONCE_BYTES));
  return JSON.parse(new TextDecoder().decode(opened));
}
