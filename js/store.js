/* WATCHOUT! — storage. Everything stays in this phone's browser (localStorage). */
(function (root) {
  'use strict';
  const KEY = 'watchout.v1';
  const DEFAULTS = () => ({
    version: 1,
    onboarded: false,
    settings: { cycleLength: 28, periodLength: 5, theme: 'system' },
    pin: null, // { salt, hash }
    bio: null, // fingerprint/face unlock: { id, pub, alg }
    ack: [],   // (old) dismissed warnings, e.g. 'missed:2026-10-03'
    cycleNotes: {},   // cycle start → 'missed' (forgot to log) | 'real' (really that long)
    pregnancies: [],  // [{ start, end|null }] pregnancy mode stretches
    logs: {},  // 'YYYY-MM-DD': { flow, mood, symptoms: [], source: 'guess'|'her' }
  });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return DEFAULTS();
      return normalise(JSON.parse(raw));
    } catch (e) {
      console.error('Load failed', e);
      return DEFAULTS();
    }
  }

  function normalise(d) {
    const base = DEFAULTS();
    const out = Object.assign(base, d || {});
    out.settings = Object.assign(DEFAULTS().settings, (d && d.settings) || {});
    // Starting guesses are fixed at the standard average; her logs take over from there.
    out.settings.cycleLength = 28;
    out.settings.periodLength = 5;
    out.ack = Array.isArray(d && d.ack) ? d.ack.filter((x) => typeof x === 'string') : [];
    const iso = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
    out.cycleNotes = {};
    const cn = (d && d.cycleNotes) || {};
    for (const k of Object.keys(cn)) if (iso(k) && (cn[k] === 'missed' || cn[k] === 'real')) out.cycleNotes[k] = cn[k];
    out.ack.forEach((id) => { if (id.startsWith('missed:') && iso(id.slice(7)) && !out.cycleNotes[id.slice(7)]) out.cycleNotes[id.slice(7)] = 'missed'; });
    out.pregnancies = Array.isArray(d && d.pregnancies)
      ? d.pregnancies.filter((r) => r && iso(r.start) && (r.end == null || iso(r.end))).map((r) => ({ start: r.start, end: r.end || null }))
      : [];
    out.logs = {};
    const logs = (d && d.logs) || {};
    for (const k of Object.keys(logs)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
      const e = logs[k] || {};
      const clean = {
        flow: ['spotting', 'unknown', 'light', 'medium', 'heavy', 'end'].includes(e.flow) ? e.flow : null,
        mood: typeof e.mood === 'string' ? e.mood : null,
        symptoms: Array.isArray(e.symptoms) ? e.symptoms.filter((s) => typeof s === 'string') : [],
        source: e.source === 'her' ? 'her' : 'guess',
        cravings: Array.isArray(e.cravings) ? e.cravings.filter((c) => typeof c === 'string') : [],
      };
      if (clean.cravings.length && !clean.symptoms.includes('cravings')) clean.symptoms.push('cravings');
      if (clean.flow || clean.mood || clean.symptoms.length) out.logs[k] = clean;
    }
    return out;
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('Save failed', e);
      return false;
    }
  }

  function setLog(data, iso, entry) {
    const clean = normalise({ logs: { [iso]: entry } }).logs[iso];
    if (clean) data.logs[iso] = clean;
    else delete data.logs[iso];
    save(data);
  }

  // ----- PIN (a privacy screen, not encryption) -----
  async function hashPin(pin, salt) {
    const bytes = new TextEncoder().encode(salt + ':' + pin);
    if (root.crypto && root.crypto.subtle) {
      const buf = await root.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Fallback (non-secure context): simple FNV-1a, good enough for a screen lock
    let h = 2166136261;
    for (const b of bytes) { h ^= b; h = Math.imul(h, 16777619); }
    return 'f' + (h >>> 0).toString(16);
  }
  async function setPin(data, pin) {
    if (!pin) { data.pin = null; data.bio = null; save(data); return; }
    const salt = Array.from(root.crypto.getRandomValues(new Uint8Array(8))).map((b) => b.toString(16).padStart(2, '0')).join('');
    data.pin = { salt, hash: await hashPin(pin, salt) };
    save(data);
  }
  async function checkPin(data, pin) {
    if (!data.pin) return true;
    return (await hashPin(pin, data.pin.salt)) === data.pin.hash;
  }

  // ----- backup -----
  function exportJSON(data) {
    const copy = JSON.parse(JSON.stringify(data));
    delete copy.pin; // never export the PIN
    delete copy.bio; // or the fingerprint/face key
    copy.exportedAt = new Date().toISOString();
    copy.app = 'WATCHOUT!';
    return JSON.stringify(copy, null, 2);
  }
  function importJSON(current, text) {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || !parsed.logs) throw new Error('This file is not a WATCHOUT! backup.');
    const next = normalise(parsed);
    next.pin = current.pin; // keep this phone's PIN
    next.bio = current.bio;
    next.onboarded = true;
    save(next);
    return next;
  }

  function wipe() { localStorage.removeItem(KEY); }

  root.Store = { load, save, setLog, setPin, checkPin, exportJSON, importJSON, wipe, normalise };
})(typeof window !== 'undefined' ? window : globalThis);
