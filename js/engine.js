/* WATCHOUT! — cycle engine.
 * Pure functions: no DOM, no storage. Works in the browser (window.Engine)
 * and in Node (module.exports) so it can be tested.
 *
 * Dates are local calendar dates written as 'YYYY-MM-DD'. Internally they are
 * converted to whole day numbers (days since 1970-01-01, UTC) so daylight
 * saving never shifts anything.
 */
(function (root) {
  'use strict';

  // ---------- date helpers ----------
  function toDay(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / 86400000);
  }
  function fromDay(n) {
    const dt = new Date(n * 86400000);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  function todayISO(now) {
    const t = now || new Date();
    const m = String(t.getMonth() + 1).padStart(2, '0');
    const d = String(t.getDate()).padStart(2, '0');
    return `${t.getFullYear()}-${m}-${d}`;
  }

  // ---------- constants ----------
  const PHASES = ['period', 'fresh', 'peak', 'settling', 'watchout'];
  const BLEED = { unknown: 1, light: 1, medium: 1, heavy: 1, end: 1 }; // 'end' = her last period day // spotting does not start a period
  const MERGE_GAP = 2;        // flow days at most 2 days apart belong to one period
  const SAME_PERIOD = 10;     // bleeding within 10 days of a start is the same period (e.g. it came back after 'ended')
  const MIN_CYCLE = 15;       // shorter gaps are treated as data errors
  const MAX_CYCLE = 60;       // longer gaps are excluded from averages
  const LUTEAL = 14;          // ovulation ≈ 14 days before the next period
  const PRIOR_WEIGHT = 2;     // how many "virtual cycles" the default counts for
  const NEGATIVE = ['sensitive', 'sad', 'anxious', 'irritable', 'angry'];
  const POSITIVE = ['happy', 'affectionate'];
  const DEFAULT_WATCH = 6;
  const FULL_TRUST_CYCLES = 6; // cycles of mood logs before her data fully replaces the standard

  // ---------- periods from logs ----------
  /**
   * Group bleeding days into periods: [{start, end, days, loggedDays, ended, falseAlarm}]
   * ended: her last day was marked. falseAlarm: it was marked as ended, then came back.
   */
  function derivePeriods(logs) {
    const days = Object.keys(logs || {})
      .filter((k) => logs[k] && BLEED[logs[k].flow])
      .map((k) => ({ n: toDay(k), end: logs[k].flow === 'end' }))
      .sort((a, b) => a.n - b.n);
    const periods = [];
    for (const { n: d, end } of days) {
      const last = periods[periods.length - 1];
      if (last && (d - last.endN <= MERGE_GAP || d - last.startN < SAME_PERIOD)) {
        if (last.ended && d > last.endN) last.falseAlarm = true;
        last.endN = d;
        last.ended = end;
        last.loggedDays++;
      } else {
        periods.push({ startN: d, endN: d, loggedDays: 1, ended: end, falseAlarm: false });
      }
    }
    return periods.map((p) => ({
      start: fromDay(p.startN),
      end: fromDay(p.endN),
      startN: p.startN,
      endN: p.endN,
      days: p.endN - p.startN + 1,
      loggedDays: p.loggedDays,
      ended: p.ended,
      falseAlarm: p.falseAlarm,
    }));
  }

  // ---------- statistics ----------
  function median(arr) {
    if (!arr.length) return null;
    const s = arr.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  /** Weighted mean and SD, newest values weigh most. values ordered oldest→newest. */
  function weightedStats(values, decay) {
    const n = values.length;
    if (!n) return { mean: null, sd: null };
    let wSum = 0, mSum = 0;
    const w = values.map((_, i) => Math.pow(decay, n - 1 - i));
    values.forEach((v, i) => { wSum += w[i]; mSum += w[i] * v; });
    const mean = mSum / wSum;
    let vSum = 0;
    values.forEach((v, i) => { vSum += w[i] * (v - mean) * (v - mean); });
    const sd = n > 1 ? Math.sqrt(vSum / wSum * n / (n - 1)) : null;
    return { mean, sd };
  }

  /**
   * Classify each gap between period starts.
   * kind: 'ok' | 'missed' (looks like two cycles) | 'short' | 'long'
   */
  function classifyCycles(periods, notes, pregs) {
    notes = notes || {};
    pregs = pregs || [];
    const raw = [];
    for (let i = 1; i < periods.length; i++) {
      raw.push({
        start: periods[i - 1].start,
        end: periods[i].start,
        startN: periods[i - 1].startN,
        endN: periods[i].startN,
        length: periods[i].startN - periods[i - 1].startN,
      });
    }
    // A gap that contains a pregnancy isn't a cycle at all
    for (const c of raw) if (pregs.some((r) => c.startN <= r.endN && c.endN > r.startN)) c.kind = 'pregnancy';
    const plausible = raw.filter((c) => !c.kind && c.length >= MIN_CYCLE && c.length <= 45).map((c) => c.length);
    const med = median(plausible);
    for (const c of raw) {
      if (c.kind === 'pregnancy') continue;
      const note = notes[c.start];
      if (note === 'missed' && c.length >= MIN_CYCLE) { c.kind = 'missed'; c.acked = true; continue; }       // he forgot to log one
      if (note === 'real' && c.length >= MIN_CYCLE) { c.kind = 'ok'; c.confirmed = true; continue; }        // really was that long
      if (c.length < MIN_CYCLE) c.kind = 'short';
      // Roughly two (or three) of her usual cycles: probably a period that wasn't logged
      else if (c.length > 40 && (med && plausible.length >= 2 ? c.length >= 1.6 * med && c.length <= 3.3 * med : c.length >= 45 && c.length <= 95)) c.kind = 'missed';
      // Anything over 45 days is left out until he says what happened
      else if (c.length > 45) c.kind = 'long';
      else c.kind = 'ok';
    }
    return raw;
  }

  // ---------- phases ----------
  /**
   * Phase layout for one cycle of length L with period length P.
   * Returns ranges of cycle days (1-based, inclusive) per phase.
   */
  function phaseLayout(L, P, tune) {
    tune = tune || {};
    L = Math.round(L);
    P = Math.max(2, Math.min(Math.round(P), 9));
    let ov = L - Math.round(tune.ovBefore || LUTEAL); // estimated ovulation day
    ov = Math.max(ov, P + 3);               // keep room after the period
    ov = Math.min(ov, L - 6);               // keep room for Settling + WATCHOUT!
    const watchLen = Math.min(Math.round(tune.watchLen || 6), Math.max(3, L - ov - 3));
    const r = {};
    r.period = [1, P];
    r.peak = [Math.max(P + 1, ov - 2), Math.min(ov + 1, L - watchLen - 1)];
    r.fresh = [P + 1, r.peak[0] - 1];
    r.watchout = [L - watchLen + 1, L];
    r.settling = [r.peak[1] + 1, r.watchout[0] - 1];
    r.ovulation = ov;
    r.fertile = [Math.max(1, ov - 5), ov + 1];
    r.length = L;
    return r;
  }

  function phaseForDay(cycleDay, layout) {
    if (cycleDay > layout.length) return 'watchout'; // late: still in the run-up
    for (const p of PHASES) {
      const [a, b] = layout[p];
      if (b >= a && cycleDay >= a && cycleDay <= b) return p;
    }
    return 'fresh';
  }

  // ---------- pregnancy mode ----------
  /** [{start, end}] → sorted ranges with day numbers; an open range runs to today. */
  function pregnancyRanges(list, todayN) {
    return (list || [])
      .filter((r) => r && /^\d{4}-\d{2}-\d{2}$/.test(r.start))
      .map((r) => {
        const startN = toDay(r.start);
        const active = !r.end;
        const endN = active ? todayN : toDay(r.end);
        return { start: r.start, end: active ? null : r.end, startN, endN: Math.max(startN, endN), active };
      })
      .sort((a, b) => a.startN - b.startN);
  }

  // ---------- main analysis ----------
  /**
   * analyse(data, todayISO) → everything the UI needs.
   * data = { settings: {cycleLength, periodLength}, logs: {iso: {...}} }
   */
  function analyse(data, today) {
    const settings = Object.assign({ cycleLength: 28, periodLength: 5 }, data.settings || {});
    const logs = data.logs || {};
    const todayN = toDay(today);
    const periods = derivePeriods(logs).filter((p) => p.startN <= todayN);
    const pregs = pregnancyRanges(data.pregnancies, todayN);
    const inPreg = (d) => pregs.some((r) => d >= r.startN && d <= r.endN);
    const notes = Object.assign({}, data.cycleNotes || {});
    (data.ack || []).forEach((id) => { if (id.startsWith('missed:') && !notes[id.slice(7)]) notes[id.slice(7)] = 'missed'; });
    const cycles = classifyCycles(periods, notes, pregs);
    const usable = cycles.filter((c) => c.kind === 'ok').slice(-12);
    const lengths = usable.map((c) => c.length);

    // Cycle length: weighted average, pulled towards the default when data is thin.
    const ws = weightedStats(lengths, 0.85);
    const n = lengths.length;
    const cycleLength = n
      ? (ws.mean * n + settings.cycleLength * PRIOR_WEIGHT) / (n + PRIOR_WEIGHT)
      : settings.cycleLength;
    const sd = n >= 2 ? ws.sd : null;
    const spreadSD = sd == null ? 3.5 : Math.max(1, (sd * n + 3.5 * 1) / (n + 1));

    // Period length: from periods where more than one day was logged.
    const known = periods.filter((p) => (p.ended || p.loggedDays >= 2) && p.days <= 10).map((p) => p.days).slice(-8);
    const periodLength = known.length
      ? Math.round((known.reduce((a, b) => a + b, 0) + settings.periodLength) / (known.length + 1))
      : settings.periodLength;

    const L = Math.round(cycleLength);
    // Pass 1: learn from moods using the standard layout, then personalise.
    const firstPattern = learnPattern(logs, periods, phaseLayout(L, periodLength), L, todayN, null, inPreg);
    const tune = personalise(firstPattern);
    const layout = phaseLayout(L, periodLength, tune);

    // Pregnancy mode: active now, or ended but no period logged since
    const last = periods[periods.length - 1] || null;
    const activePreg = pregs.find((r) => r.active) || null;
    const lastPreg = pregs[pregs.length - 1] || null;
    let pregnancy = null;
    if (activePreg) {
      const before = periods.filter((p) => p.startN <= activePreg.startN).pop();
      const lmpOk = before && activePreg.startN - before.startN <= 120;
      pregnancy = {
        active: true, start: activePreg.start, days: todayN - activePreg.startN + 1,
        lmp: lmpOk ? before.start : null,
        week: lmpOk ? Math.floor((todayN - before.startN) / 7) : null,
        weekDay: lmpOk ? (todayN - before.startN) % 7 : null,
      };
    } else if (lastPreg && (!last || last.startN <= lastPreg.endN)) {
      pregnancy = { active: false, waiting: true, start: lastPreg.start, end: lastPreg.end, days: lastPreg.endN - lastPreg.startN + 1 };
    }

    // Current cycle
    let current = null;
    if (last && !pregnancy) {
      const day = todayN - last.startN + 1;
      const phase = phaseForDay(day, layout);
      const late = Math.max(0, day - L);
      current = {
        start: last.start,
        day,
        length: L,
        phase,
        late,
        progress: Math.min(1, (day - 1) / L),
        daysToNext: L - day + 1,
      };
      current.pregnancy = late > 0
        ? { p: null, pct: '?', level: 'unknown', label: 'Unknown', note: 'Period is late; the estimate no longer applies.' }
        : pregnancyChance(day, layout, n >= 2 ? ws.sd : null);
    }

    // Predictions: next 3 starts
    const predictions = [];
    if (last && !pregnancy) {
      for (let k = 1; k <= 3; k++) {
        let startN = k === 1 ? last.startN + L : predictions[k - 2].startN + L;
        // Already past the expected date (late): the next start is tomorrow at the earliest
        if (k === 1 && startN <= todayN) startN = todayN + 1;
        const halfRange = Math.max(1, Math.round(1.28 * spreadSD * Math.sqrt(k)));
        predictions.push({
          start: fromDay(startN),
          startN,
          earliest: fromDay(Math.max(todayN + 1, startN - halfRange)),
          latest: fromDay(startN + halfRange),
          halfRange,
          ovulation: fromDay(startN - LUTEAL),
        });
      }
    }

    const confidence = rateConfidence(n, sd, periods.length);
    const warnings = buildWarnings({ cycles, usable, cycleLength, sd, current, predictions, periods, n });
    const pattern = learnPattern(logs, periods, layout, L, todayN, tune, inPreg);

    return {
      today,
      hasData: periods.length > 0,
      periods,
      cycles,
      stats: {
        cycleLength: Math.round(cycleLength * 10) / 10,
        cycleLengthRounded: L,
        variation: sd == null ? null : Math.round(sd * 10) / 10,
        periodLength,
        cyclesUsed: n,
        periodsLogged: periods.length,
        shortest: n ? Math.min(...lengths) : null,
        longest: n ? Math.max(...lengths) : null,
      },
      layout,
      tune,
      pregnancy,
      pregnancies: pregs,
      current,
      predictions,
      confidence,
      warnings,
      pattern,
    };
  }

  function rateConfidence(n, sd, periodsLogged) {
    if (periodsLogged === 0) return { level: 'none', label: 'No data', reason: 'Add her last period start to begin.' };
    if (n === 0) return { level: 'low', label: 'Low', reason: 'Only one period logged. Using a typical 28-day cycle until there are more.' };
    if (n < 3) return { level: 'low', label: 'Low', reason: `Only ${n} full cycle${n > 1 ? 's' : ''} logged. Predictions get sharper from 3 cycles.` };
    const s = sd == null ? 0 : sd;
    const vd = Math.max(1, Math.round(s));
    const v = `cycle length varies by about ${vd} day${vd === 1 ? '' : 's'}`;
    if (s > 6) return { level: 'low', label: 'Low', reason: `${n} cycles logged, but her ${v}. Dates are a rough guide.` };
    if (n >= 6 && s <= 2.5) return { level: 'high', label: 'High', reason: `${n} cycles logged and her ${v}.` };
    return { level: 'medium', label: 'Medium', reason: `${n} cycles logged; her ${v}.` };
  }

  function buildWarnings(ctx) {
    const w = [];
    const { cycles, usable, cycleLength, sd, current, predictions, periods, n } = ctx;
    const missed = cycles.filter((c) => c.kind === 'missed');
    // One warning per suspicious gap (newest first), so each can be acknowledged separately
    for (const c of missed.filter((x) => !x.acked).reverse()) {
      w.push({ id: `missed:${c.start}`, level: 'info', title: 'Possible missed entry', text: `The ${c.length}-day gap starting ${c.start} looks like two cycles. A period may not have been logged. It's left out of the averages.`, date: c.start });
    }
    const short = cycles.filter((c) => c.kind === 'short');
    if (short.length) {
      const c = short[short.length - 1];
      w.push({ level: 'info', title: 'Very short gap', text: `Only ${c.length} days between periods starting ${c.start} and ${c.end}. One of these may be spotting or a typo. It's left out of the averages.`, date: c.end });
    }
    const long = cycles.filter((c) => c.kind === 'long');
    for (const c of long.slice().reverse()) {
      w.push({ id: `long:${c.start}`, level: 'info', title: 'Long gap', text: `${c.length} days between periods starting ${c.start}. A period may not have been logged, or her cycle was irregular. Left out of the averages for now.`, date: c.start });
    }
    if (n >= 3 && sd != null && sd > 6) {
      w.push({ level: 'warn', title: 'Irregular cycles', text: `Her cycle length varies by about ${Math.round(sd)} days, so predictions are rough. If cycles keep changing a lot, it's worth mentioning to a doctor.` });
    }
    if (usable.length) {
      const lastC = usable[usable.length - 1];
      const others = usable.slice(0, -1).map((c) => c.length);
      if (others.length >= 3) {
        const m = others.reduce((a, b) => a + b, 0) / others.length;
        if (Math.abs(lastC.length - m) >= Math.max(7, 2 * (sd || 0))) {
          w.push({ level: 'info', title: 'Last cycle was unusual', text: `Her last cycle was ${lastC.length} days, against her usual ${Math.round(m)}. One odd cycle is common (stress, travel, illness).` });
        }
      }
    }
    if (n >= 3 && (cycleLength < 21 || cycleLength > 35)) {
      w.push({ level: 'warn', title: 'Outside the typical range', text: `Her average cycle is ${Math.round(cycleLength)} days. Typical is 21–35. Worth mentioning to a doctor if it stays that way.` });
    }
    if (current && predictions.length) {
      const lateBy = current.late;
      if (lateBy > (predictions[0].halfRange || 2)) {
        w.push({ level: lateBy > 10 ? 'warn' : 'info', title: `Period late by ${lateBy} days`, text: lateBy > 10
          ? 'This is later than her usual range. Stress, illness and travel can all delay a period; if it continues, a pregnancy test or a doctor\'s visit may be sensible.'
          : 'A little later than expected. A few days late is common. Log it when it starts.' });
      }
    }
    const longBleeds = periods.filter((p) => p.days > 8);
    if (longBleeds.length) {
      const p = longBleeds[longBleeds.length - 1];
      w.push({ level: 'warn', title: 'Long period', text: `The period starting ${p.start} lasted ${p.days} days. Periods over 8 days are worth mentioning to a doctor if they happen often.` });
    }
    return w;
  }

  // ---------- personal pattern ----------
  /**
   * Learn her pattern from mood/symptom logs.
   * Each log is placed in a phase using the real cycle it falls in.
   * "She told me" entries count double.
   */
  function learnPattern(logs, periods, layout, L, todayN, tune, inPreg) {
    const byPhase = {};
    PHASES.forEach((p) => { byPhase[p] = { moods: {}, symptoms: {}, cravings: {}, cravingLogs: 0, total: 0, cycles: new Set(), cravingCycles: new Set() }; });
    const byDaysBefore = {}; // days before next period → {neg, pos, total}
    let totalLogs = 0;
    const cyclesWithLogs = new Set();

    for (const iso of Object.keys(logs)) {
      const entry = logs[iso];
      if (!entry || (!entry.mood && !(entry.symptoms && entry.symptoms.length) && !(entry.cravings && entry.cravings.length))) continue;
      const d = toDay(iso);
      if (d > todayN || (inPreg && inPreg(d))) continue;
      // find cycle containing d
      let idx = -1;
      for (let i = periods.length - 1; i >= 0; i--) {
        if (periods[i].startN <= d) { idx = i; break; }
      }
      if (idx < 0) continue;
      const start = periods[idx].startN;
      const next = periods[idx + 1] ? periods[idx + 1].startN : null;
      const len = next ? next - start : L;
      if (len < MIN_CYCLE || len > MAX_CYCLE) continue;
      const lay = next ? phaseLayout(len, layout.period[1], tune) : layout;
      const cd = d - start + 1;
      const phase = phaseForDay(cd, lay);
      const weight = entry.source === 'her' ? 2 : 1;
      const bucket = byPhase[phase];
      if (entry.mood) {
        bucket.moods[entry.mood] = (bucket.moods[entry.mood] || 0) + weight;
        bucket.total += weight;
        bucket.cycles.add(idx);
        totalLogs++;
        cyclesWithLogs.add(idx);
        if (next) {
          const before = next - d;
          if (before >= 1 && before <= 22) {
            const b = byDaysBefore[before] || (byDaysBefore[before] = { neg: 0, pos: 0, total: 0 });
            b.total += weight;
            if (NEGATIVE.includes(entry.mood)) b.neg += weight;
            if (POSITIVE.includes(entry.mood)) b.pos += weight;
          }
        }
      }
      (entry.symptoms || []).forEach((s) => { bucket.symptoms[s] = (bucket.symptoms[s] || 0) + weight; });
      if (entry.cravings && entry.cravings.length) {
        bucket.cravingLogs++;
        bucket.cravingCycles.add(idx);
        entry.cravings.forEach((c) => { bucket.cravings[c] = (bucket.cravings[c] || 0) + weight; });
      }
    }

    const phases = {};
    for (const p of PHASES) {
      const b = byPhase[p];
      const moods = Object.entries(b.moods).sort((a, c) => c[1] - a[1]);
      const symptoms = Object.entries(b.symptoms).sort((a, c) => c[1] - a[1]);
      const enough = b.total >= 4 && b.cycles.size >= 2;
      phases[p] = {
        enough,
        total: b.total,
        topMoods: moods.slice(0, 3).map(([mood, c]) => ({ mood, share: c / b.total })),
        topSymptoms: symptoms.slice(0, 3).map(([s]) => s),
        // Her own cravings for this phase, once logged on 3+ days across 2+ cycles
        cravingsEnough: b.cravingLogs >= 3 && b.cravingCycles.size >= 2,
        cravingLogs: b.cravingLogs,
        topCravings: Object.entries(b.cravings).sort((a, c) => c[1] - a[1]).slice(0, 3).map(([c]) => c),
      };
    }

    // Find her toughest stretch before a period (days with mostly negative moods)
    // Her toughest stretch: a run of days before the period where negative moods dominate.
    // Starts within 4 days of the period and extends back, allowing one quiet day.
    let rough = null;
    const isHot = (k) => byDaysBefore[k] && byDaysBefore[k].total >= 2 && byDaysBefore[k].neg / byDaysBefore[k].total >= 0.5;
    let first = null;
    for (let k = 1; k <= 4; k++) if (isHot(k)) { first = k; break; }
    if (first != null) {
      let last = first, gap = 0;
      for (let k = first + 1; k <= 14; k++) {
        if (isHot(k)) { last = k; gap = 0; }
        else if (++gap > 1) break;
      }
      if (last > first) rough = { from: last, to: first };
    }

    // Her best stretch mid-cycle: the 4-day window (8–22 days before the period) with most happy/affectionate logs.
    let bright = null;
    let best = 0;
    for (let start = 8; start <= 19; start++) {
      let pos = 0, total = 0;
      for (let k = start; k < start + 4; k++) if (byDaysBefore[k]) { pos += byDaysBefore[k].pos; total += byDaysBefore[k].total; }
      if (total >= 4 && pos / total >= 0.5 && pos > best) { best = pos; bright = { from: start + 3, to: start }; }
    }

    return {
      ready: cyclesWithLogs.size >= 3 && totalLogs >= 10,
      logsCount: totalLogs,
      cyclesWithLogs: cyclesWithLogs.size,
      phases,
      rough,  // e.g. {from: 6, to: 2} → 6 to 2 days before her period
      bright, // e.g. {from: 16, to: 13} → her best days, counted before her period
    };
  }

  // ---------- personalised phases ----------
  /**
   * Blend the standard phase timing with what her mood logs show.
   * Her data's share grows with the number of cycles that have mood logs:
   * 0% with fewer than 2 cycles, 100% from FULL_TRUST_CYCLES on.
   */
  function personalise(pattern) {
    const c = pattern.cyclesWithLogs;
    const weight = c < 2 ? 0 : Math.min(1, c / FULL_TRUST_CYCLES);
    const tune = { weight, watchLen: DEFAULT_WATCH, ovBefore: LUTEAL, learnedWatch: false, learnedPeak: false };
    if (weight === 0) return tune;
    if (pattern.rough) {
      const hers = Math.max(3, Math.min(10, pattern.rough.from));
      tune.watchLen = Math.round((1 - weight) * DEFAULT_WATCH + weight * hers);
      tune.learnedWatch = tune.watchLen !== DEFAULT_WATCH;
    }
    if (pattern.bright) {
      // Peak = ovulation-2 … ovulation+1, so ovulation sits 2 days into her best window.
      const hersOv = Math.max(10, Math.min(18, pattern.bright.from - 2));
      tune.ovBefore = Math.round((1 - weight) * LUTEAL + weight * hersOv);
      tune.learnedPeak = tune.ovBefore !== LUTEAL;
    }
    return tune;
  }

  // ---------- pregnancy chance (rough) ----------
  // Chance of pregnancy from one act of unprotected sex, by day relative to ovulation
  // (day 0). Based on Wilcox et al., NEJM 1995. Outside this window ≈ 0.
  const CONCEPTION = { '-5': 0.10, '-4': 0.16, '-3': 0.14, '-2': 0.27, '-1': 0.31, '0': 0.33, '1': 0.05 };

  /**
   * Rough chance for a given cycle day. Ovulation isn't known exactly, so the
   * table is spread over a range of possible ovulation days (wider when her
   * cycles vary more).
   */
  function pregnancyChance(cycleDay, layout, cycleSD) {
    const sd = Math.max(1.5, Math.min(5, (cycleSD == null ? 3 : cycleSD) * 0.8 + 1));
    let total = 0, norm = 0;
    for (let off = -12; off <= 12; off++) {
      const w = Math.exp(-(off * off) / (2 * sd * sd));
      norm += w;
      const rel = cycleDay - (layout.ovulation + off);
      total += w * (CONCEPTION[String(rel)] || 0);
    }
    let p = total / norm;
    if (cycleDay <= 3) p = Math.min(p, 0.01); // heavy period days
    const pct = Math.round(p * 100);
    let level, label;
    if (p < 0.02) { level = 'verylow'; label = 'Very low'; }
    else if (p < 0.08) { level = 'low'; label = 'Low'; }
    else if (p < 0.18) { level = 'medium'; label = 'Medium'; }
    else { level = 'high'; label = 'High'; }
    return { p, pct: pct < 1 ? '<1' : String(pct), level, label };
  }

  // ---------- calendar ----------
  /**
   * Info for any date: phase, whether it's a logged/predicted period day,
   * ovulation/fertile, cycle day. Uses real cycles for the past, predictions
   * for the future.
   */
  function dayInfo(iso, a) {
    const d = toDay(iso);
    const info = { iso, phase: null, cycleDay: null, period: false, predictedPeriod: false, ovulation: false, fertile: false, future: d > toDay(a.today) };
    const pr = (a.pregnancies || []).find((r) => d >= r.startN && d <= r.endN);
    if (pr) { info.pregnant = true; return info; }
    if (!a.hasData) return info;
    const ps = a.periods;
    // logged period day?
    for (const p of ps) if (d >= p.startN && d <= p.endN) { info.period = true; break; }

    let start = null, len = null;
    for (let i = ps.length - 1; i >= 0; i--) {
      if (ps[i].startN <= d) {
        start = ps[i].startN;
        const next = ps[i + 1] ? ps[i + 1].startN : null;
        if (next) len = next - start;
        break;
      }
    }
    if (start == null) return info; // before first log
    const P = a.stats.periodLength;

    // In the open (current) cycle, map future days onto predicted cycles
    if (len == null && a.pregnancy) return info; // paused: no guesses after a pregnancy until her period returns
    if (len == null) {
      const preds = a.predictions;
      for (let k = preds.length - 1; k >= 0; k--) {
        if (d >= preds[k].startN) {
          const s = preds[k].startN;
          const cd = d - s + 1;
          if (cd > a.stats.cycleLengthRounded + 10) return info;
          const lay = phaseLayout(a.stats.cycleLengthRounded, P, a.tune);
          info.cycleDay = cd;
          info.phase = phaseForDay(cd, lay);
          info.predictedPeriod = cd <= P;
          info.ovulation = cd === lay.ovulation;
          info.fertile = cd >= lay.fertile[0] && cd <= lay.fertile[1];
          info.predicted = true;
          info.pregnancy = pregnancyChance(cd, lay, a.stats.variation);
          return info;
        }
      }
      len = a.predictions.length ? a.predictions[0].startN - start : a.stats.cycleLengthRounded;
      info.predicted = d > toDay(a.today);
    }
    if (len < MIN_CYCLE || len > MAX_CYCLE) {
      info.cycleDay = d - start + 1;
      return info; // unreliable cycle: no phase colouring
    }
    const lay = phaseLayout(len, P, a.tune);
    const cd = d - start + 1;
    info.cycleDay = cd;
    info.phase = info.period ? 'period' : phaseForDay(cd, lay); // a logged period day is always 'period'
    info.ovulation = cd === lay.ovulation;
    info.fertile = cd >= lay.fertile[0] && cd <= lay.fertile[1];
    if (cd <= len) info.pregnancy = pregnancyChance(cd, lay, a.stats.variation);
    return info;
  }

  const Engine = { toDay, fromDay, todayISO, derivePeriods, classifyCycles, phaseLayout, phaseForDay, pregnancyRanges, personalise, pregnancyChance, analyse, dayInfo, PHASES, NEGATIVE, POSITIVE };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
