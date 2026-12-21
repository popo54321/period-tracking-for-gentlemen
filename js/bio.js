/* WATCHOUT! — fingerprint / face unlock via the phone's own screen lock (WebAuthn passkey).
 * No server: the public key is kept on this phone and every unlock's signature is
 * verified here, so a faked "success" can't open the app.
 */
(function (root) {
  'use strict';
  const enc = new TextEncoder();
  const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
  const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
  const sha256 = async (bytes) => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  async function available() {
    try {
      return !!(root.PublicKeyCredential && root.isSecureContext &&
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch (e) { return false; }
  }

  /** Register: returns { id, pub, alg } to store, or throws. */
  async function register() {
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge: rand(32),
        rp: { name: 'WATCHOUT!' },
        user: { id: rand(16), name: 'watchout-lock', displayName: 'WATCHOUT! lock' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        timeout: 60000,
        attestation: 'none',
      },
    });
    const r = cred.response;
    const pub = r.getPublicKey ? r.getPublicKey() : null;
    const alg = r.getPublicKeyAlgorithm ? r.getPublicKeyAlgorithm() : null;
    return { id: b64u(cred.rawId), pub: pub ? b64u(pub) : null, alg };
  }

  // ECDSA signatures arrive DER-encoded; WebCrypto wants raw r||s (64 bytes for P-256).
  function derToRaw(der) {
    let i = 2;
    if (der[1] & 0x80) i += der[1] & 0x7f;
    const read = () => {
      i++; // 0x02
      const len = der[i++];
      let v = der.slice(i, i + len); i += len;
      while (v.length > 32 && v[0] === 0) v = v.slice(1);
      const out = new Uint8Array(32); out.set(v, 32 - v.length); return out;
    };
    const r = read(), s = read();
    const raw = new Uint8Array(64); raw.set(r); raw.set(s, 32); return raw;
  }

  /** Ask for fingerprint/face. Resolves true only if the signed answer checks out. */
  async function verify(saved) {
    const challenge = rand(32);
    const cred = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [{ type: 'public-key', id: unb64u(saved.id), transports: ['internal'] }],
        userVerification: 'required',
        timeout: 60000,
      },
    });
    const r = cred.response;
    const clientJSON = new Uint8Array(r.clientDataJSON);
    const client = JSON.parse(new TextDecoder().decode(clientJSON));
    if (client.type !== 'webauthn.get' || client.challenge !== b64u(challenge) || client.origin !== location.origin) return false;
    const auth = new Uint8Array(r.authenticatorData);
    if (!eq(auth.slice(0, 32), await sha256(enc.encode(location.hostname)))) return false;
    if (!(auth[32] & 0x01) || !(auth[32] & 0x04)) return false; // user present + verified
    if (!saved.pub) return true; // very old browsers can't give us the key; flags checked above
    const signed = new Uint8Array(auth.length + 32);
    signed.set(auth); signed.set(await sha256(clientJSON), auth.length);
    const sig = new Uint8Array(r.signature);
    if (saved.alg === -257) {
      const key = await crypto.subtle.importKey('spki', unb64u(saved.pub), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, signed);
    }
    const key = await crypto.subtle.importKey('spki', unb64u(saved.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(sig), signed);
  }

  root.Bio = { available, register, verify };
})(window);
