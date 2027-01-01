import { hasPhoneLock, isAndroidApp, passesPhoneLock } from '../../ui/android.js';

// The Android app has no passkeys. It asks the phone's own screen lock directly, and has nothing to keep for it.
const PHONE_LOCK = { id: 'phone-lock' };
const SIGN_IN_TIMEOUT_MS = 60_000;
const ECDSA_P256 = -7;
const RSA_SHA256 = -257;
const COORDINATE_BYTES = 32;
const USER_PRESENT = 0x01;
const USER_VERIFIED = 0x04;

const encoder = new TextEncoder();
const randomBytes = (length) => crypto.getRandomValues(new Uint8Array(length));
const sha256 = async (bytes) => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
const sameBytes = (a, b) => a.length === b.length && a.every((value, index) => value === b[index]);

const toBase64Url = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function fromBase64Url(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

export async function passkeyAvailable() {
  if (isAndroidApp()) return hasPhoneLock();
  try {
    return Boolean(window.PublicKeyCredential && isSecureContext && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch {
    return false;
  }
}

export async function createPasskey(appName) {
  if (isAndroidApp()) return PHONE_LOCK;
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: { name: appName },
      user: { id: randomBytes(16), name: 'watchout-lock', displayName: `${appName} lock` },
      pubKeyCredParams: [{ type: 'public-key', alg: ECDSA_P256 }, { type: 'public-key', alg: RSA_SHA256 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: SIGN_IN_TIMEOUT_MS,
      attestation: 'none',
    },
  });
  const { response } = credential;
  const publicKey = response.getPublicKey?.() ?? null;
  return { id: toBase64Url(credential.rawId), pub: publicKey && toBase64Url(publicKey), alg: response.getPublicKeyAlgorithm?.() ?? null };
}

function derSignatureToRaw(der) {
  let position = der[1] & 0x80 ? 2 + (der[1] & 0x7f) : 2;
  const readInteger = () => {
    position += 1;
    const length = der[position++];
    let value = der.slice(position, position + length);
    position += length;
    while (value.length > COORDINATE_BYTES && value[0] === 0) value = value.slice(1);
    const padded = new Uint8Array(COORDINATE_BYTES);
    padded.set(value, COORDINATE_BYTES - value.length);
    return padded;
  };
  const raw = new Uint8Array(COORDINATE_BYTES * 2);
  raw.set(readInteger());
  raw.set(readInteger(), COORDINATE_BYTES);
  return raw;
}

async function signatureIsValid(saved, signed, signature) {
  if (saved.alg === RSA_SHA256) {
    const key = await crypto.subtle.importKey('spki', fromBase64Url(saved.pub), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signed);
  }
  const key = await crypto.subtle.importKey('spki', fromBase64Url(saved.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derSignatureToRaw(signature), signed);
}

export async function confirmWithPasskey(saved, title) {
  if (isAndroidApp()) {
    if (await passesPhoneLock(title)) return true;
    // The same as closing a browser's own window for this, so nothing is said about it.
    throw new DOMException('Not unlocked', 'NotAllowedError');
  }
  const challenge = randomBytes(32);
  const { response } = await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [{ type: 'public-key', id: fromBase64Url(saved.id), transports: ['internal'] }],
      userVerification: 'required',
      timeout: SIGN_IN_TIMEOUT_MS,
    },
  });
  const clientData = new Uint8Array(response.clientDataJSON);
  const client = JSON.parse(new TextDecoder().decode(clientData));
  if (client.type !== 'webauthn.get' || client.challenge !== toBase64Url(challenge) || client.origin !== location.origin) return false;
  const authenticatorData = new Uint8Array(response.authenticatorData);
  if (!sameBytes(authenticatorData.slice(0, 32), await sha256(encoder.encode(location.hostname)))) return false;
  const flags = authenticatorData[32];
  if (!(flags & USER_PRESENT) || !(flags & USER_VERIFIED)) return false;
  if (!saved.pub) return true;
  const signed = new Uint8Array(authenticatorData.length + 32);
  signed.set(authenticatorData);
  signed.set(await sha256(clientData), authenticatorData.length);
  return signatureIsValid(saved, signed, new Uint8Array(response.signature));
}
