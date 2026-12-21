/* WATCHOUT! — app UI. Vanilla JS, no build step.
 * Screens render from state with template strings; clicks are handled by one
 * delegated listener using data-act="…" attributes.
 */
(function () {
  'use strict';
  const E = window.Engine, C = window.Content, S = window.Store;

  // ---------- state ----------
  let data = S.load();
  let A = null;                    // latest analysis
  const ui = {
    tab: 'today',
    calMonth: null,                // 'YYYY-MM'
    calBanner: false,
    locked: false,
    hiddenAt: null,
    onbStep: 0,
    onbMonth: null,
  };
  const app = document.getElementById('app');
  const tabbar = document.getElementById('tabbar');
  const overlays = document.getElementById('overlays');
  const LS = { snooze: 'watchout.dueSnooze', source: 'watchout.lastSource', hint: 'watchout.hintCount' };

  // ---------- helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => E.todayISO();
  const addDays = (iso, n) => E.fromDay(E.toDay(iso) + n);
  const diffDays = (a, b) => E.toDay(a) - E.toDay(b);
  const asDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  const fmt = (iso, opts) => new Intl.DateTimeFormat('en-GB', opts).format(asDate(iso));
  const fmtShort = (iso) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' }); // Thu 14 Jan
  const fmtDM = (iso) => fmt(iso, { day: 'numeric', month: 'short' });                       // 14 Jan
  const fmtLong = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtMonth = (ym) => fmt(ym + '-01', { month: 'long', year: 'numeric' });
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const vib = (p) => { try { if ('vibrate' in navigator) navigator.vibrate(p); } catch (e) { /* no-op */ } };
  const phaseName = (p) => C.PHASE_INFO[p].name;
  const phaseEmoji = (p) => C.PHASE_INFO[p].emoji;
  const phaseLabel = (p) => `<span class="emoji" aria-hidden="true">${phaseEmoji(p)}</span> ${esc(phaseName(p))}`;
  const moodById = (id) => C.MOODS.find((m) => m.id === id);
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dots = (n) => `<span class="dots" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= n ? '' : 'off'}"></i>`).join('')}</span>`;
  const evChip = (code) => { const n = { S: 3, M: 2, W: 1 }[code]; return `<span class="ev" aria-label="Research: ${C.EVIDENCE[code]}">${dots(n)} ${C.EVIDENCE[code]}</span>`; };
  const pctText = (p) => p.pct === '?' ? '' : p.pct === '<1' ? ' · <1%' : ` · ~${p.pct}%`;
  const isBleed = (f) => ['unknown', 'light', 'medium', 'heavy', 'end'].includes(f);
  const isPeriodDay = (f) => isBleed(f) && f !== 'end';
  const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function recompute() { A = E.analyse(data, today()); }
  function persist() { S.save(data); recompute(); }

  // ---------- icons ----------
  const IC = {
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M12 3.5a8.5 8.5 0 1 1-7.4 4.3"/><circle cx="4.6" cy="7.8" r="1.8" fill="currentColor" stroke="none"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><circle cx="9" cy="14.5" r=".9" fill="currentColor"/><circle cx="15" cy="14.5" r=".9" fill="currentColor"/><circle cx="9" cy="17.5" r=".9" fill="currentColor"/><circle cx="15" cy="17.5" r=".9" fill="currentColor"/></svg>',
    insights: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20v-6M11 20v-9M17 20V8"/><path d="M19 2.5v3M17.5 4h3"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    guide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10.3 5 7.8 4.5 4 4.5v14c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-14c-3.8 0-6.3.5-8 2z"/><path d="M12 6.5v14"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="M16 9.5l-5 5M11 9.5l5 5"/></svg>',
    finger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M7.5 4.6A8 8 0 0 1 20 11v1.5"/><path d="M4.3 8.2A8 8 0 0 0 4 11v2"/><path d="M8 20.5c-.8-1.6-1-3.4-1-5.5v-4a5 5 0 0 1 10 0v2"/><path d="M12 11v4c0 2.6.7 4.6 2 6"/><path d="M17 16.5c0 1.6.3 2.9.9 4"/><path d="M9.7 11a2.3 2.3 0 0 1 4.6 0v4"/></svg>',
    mark: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 4a8 8 0 1 1-5.66 2.34"/></svg>',
  };
  const wordmark = (big) => `<span class="wordmark${big ? ' big' : ''}">WATCHOUT<span class="bang">!</span></span>`;

  // ======================================================================
  //  TOAST
  // ======================================================================
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function toast(msg, opts = {}) {
    clearTimeout(toastTimer);
    toastEl.innerHTML = `<span>${esc(msg)}</span>${opts.undo ? '<button type="button" data-toast-undo>Undo</button>' : ''}`;
    toastEl.classList.toggle('noaction', !opts.undo);
    toastEl.classList.toggle('above-sheet', !!document.querySelector('.sheet.show'));
    toastEl.classList.add('show');
    const btn = toastEl.querySelector('[data-toast-undo]');
    if (btn) btn.onclick = () => { opts.undo(); hideToast(); };
    toastTimer = setTimeout(hideToast, opts.undo ? 4000 : 2500);
  }
  function hideToast() { toastEl.classList.remove('show'); }
  const SAVED = ['Saved. Noted, gentleman.', 'Logged. Knowledge is power.', 'Saved. Future you says thanks.'];

  // ======================================================================
  //  SHEETS (bottom sheets with drag-to-dismiss and back-button support)
  // ======================================================================
  const sheetStack = [];
  function openSheet(opts) {
    const scrim = document.createElement('div');
    scrim.className = 'scrim';
    const sheet = document.createElement('div');
    sheet.className = 'sheet' + (opts.tall ? ' tall' : '');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    const titleId = 'st' + Date.now();
    sheet.setAttribute('aria-labelledby', titleId);
    sheet.innerHTML = `
      <div class="grab-zone" data-drag><div class="grabber"></div></div>
      <div class="sheet-head" data-drag>${opts.head ? opts.head(titleId) : `<h2 class="title2" id="${titleId}" tabindex="-1">${esc(opts.title || '')}</h2>`}
        <button class="icon-btn" type="button" data-close aria-label="Close">${IC.close}</button></div>
      <div class="sheet-body"></div>
      ${opts.foot ? '<div class="sheet-foot"></div>' : ''}`;
    overlays.append(scrim, sheet);
    const entry = { sheet, scrim, opts, trigger: document.activeElement };
    sheetStack.push(entry);
    entry.render = () => {
      sheet.querySelector('.sheet-body').innerHTML = opts.body();
      if (opts.foot) sheet.querySelector('.sheet-foot').innerHTML = opts.foot();
      if (opts.head) {
        const head = sheet.querySelector('.sheet-head');
        const closeBtn = head.querySelector('[data-close]');
        head.innerHTML = opts.head(titleId);
        head.append(closeBtn);
      }
      if (opts.mount) opts.mount(sheet, entry);
    };
    entry.render();
    document.body.classList.add('locked-scroll');
    setInert(true);
    history.pushState({ sheet: sheetStack.length }, '');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      scrim.classList.add('show'); sheet.classList.add('show');
      const t = sheet.querySelector('#' + titleId) || sheet.querySelector('h2');
      if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    }));
    scrim.addEventListener('click', () => requestClose(entry));
    sheet.querySelector('[data-close]').addEventListener('click', () => requestClose(entry));
    enableDrag(entry);
    return entry;
  }
  function setInert(on) { app.inert = on; tabbar.inert = on; }
  function requestClose(entry) {
    if (entry.opts.beforeClose && entry.opts.beforeClose() === false) return;
    history.back(); // popstate does the closing
  }
  function closeTopSheet(animate = true) {
    const entry = sheetStack.pop();
    if (!entry) return;
    const { sheet, scrim } = entry;
    sheet.classList.add('closing');
    sheet.classList.remove('show');
    sheet.style.transform = '';
    scrim.classList.remove('show');
    setTimeout(() => { sheet.remove(); scrim.remove(); }, animate ? 260 : 0);
    if (!sheetStack.length) { document.body.classList.remove('locked-scroll'); setInert(false); }
    if (entry.opts.onClose) entry.opts.onClose();
    if (entry.trigger && entry.trigger.focus && document.contains(entry.trigger)) entry.trigger.focus({ preventScroll: true });
  }
  function closeAllSheets() {
    const n = sheetStack.length;
    if (n) history.go(-n);
  }
  window.addEventListener('popstate', () => {
    if (document.querySelector('.dialog.show')) { closeDialog(); return; }
    if (sheetStack.length) closeTopSheet();
  });
  function enableDrag(entry) {
    const { sheet } = entry;
    let startY = 0, lastY = 0, lastT = 0, vel = 0, dy = 0, active = false;
    const down = (e) => {
      if (e.target.closest('button') && !e.target.closest('[data-drag]')?.isSameNode(e.target)) {
        if (e.target.closest('button')) return;
      }
      active = true; startY = lastY = e.clientY; lastT = performance.now(); dy = 0;
      sheet.classList.add('dragging');
      e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (!active) return;
      const now = performance.now();
      dy = Math.max(0, e.clientY - startY);
      vel = (e.clientY - lastY) / Math.max(1, now - lastT);
      lastY = e.clientY; lastT = now;
      sheet.style.transform = `translateY(${dy}px)`;
    };
    const up = () => {
      if (!active) return;
      active = false;
      sheet.classList.remove('dragging');
      if (dy > 120 || vel > 0.5) { sheet.style.transform = ''; requestClose(entry); }
      else { sheet.style.transform = ''; }
    };
    sheet.querySelectorAll('[data-drag]').forEach((z) => {
      z.addEventListener('pointerdown', down);
      z.addEventListener('pointermove', move);
      z.addEventListener('pointerup', up);
      z.addEventListener('pointercancel', up);
    });
  }

  // ======================================================================
  //  DIALOG (bottom-anchored confirm, optional hold-to-confirm)
  // ======================================================================
  let dialogEl = null, dialogScrim = null;
  function confirmDialog({ title, message, confirm, danger = true, hold = false, extra = '', onExtra = null, onConfirm }) {
    closeDialog(true);
    dialogScrim = document.createElement('div');
    dialogScrim.className = 'scrim dialog-scrim';
    dialogEl = document.createElement('div');
    dialogEl.className = 'dialog';
    dialogEl.setAttribute('role', 'alertdialog');
    dialogEl.setAttribute('aria-modal', 'true');
    dialogEl.innerHTML = `<div class="dialog-card">
      <h3 tabindex="-1">${esc(title)}</h3><p>${esc(message)}</p>${extra}
      <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'} ${hold ? 'hold' : ''}" data-dlg-ok>${hold ? '<span class="fill"></span>' : ''}<span>${esc(confirm)}</span></button>
      <button type="button" class="btn btn-secondary" data-dlg-cancel>Cancel</button></div>`;
    overlays.append(dialogScrim, dialogEl);
    setInert(true);
    sheetStack.forEach((e) => { e.sheet.inert = true; });
    history.pushState({ dialog: 1 }, '');
    requestAnimationFrame(() => requestAnimationFrame(() => { dialogScrim.classList.add('show'); dialogEl.classList.add('show'); dialogEl.querySelector('h3').focus(); }));
    dialogScrim.onclick = () => history.back();
    dialogEl.querySelector('[data-dlg-cancel]').onclick = () => history.back();
    const ok = dialogEl.querySelector('[data-dlg-ok]');
    const done = () => { history.back(); setTimeout(onConfirm, 50); };
    if (!hold) ok.onclick = done;
    else {
      const fill = ok.querySelector('.fill');
      let t0 = 0, raf = 0;
      const step = () => {
        const p = Math.min(1, (performance.now() - t0) / 2000);
        fill.style.width = p * 100 + '%';
        if (p >= 1) { vib(40); stop(); done(); return; }
        raf = requestAnimationFrame(step);
      };
      const start = (e) => { e.preventDefault(); t0 = performance.now(); raf = requestAnimationFrame(step); };
      const stop = () => { cancelAnimationFrame(raf); fill.style.width = '0'; };
      ok.addEventListener('pointerdown', start);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => ok.addEventListener(ev, stop));
      ok.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    const extraBtn = dialogEl.querySelector('[data-dlg-extra]');
    if (extraBtn) extraBtn.onclick = () => { history.back(); setTimeout(() => (onExtra || doExport)(), 50); };
  }
  function closeDialog(immediate) {
    if (!dialogEl) return;
    const d = dialogEl, s = dialogScrim;
    dialogEl = dialogScrim = null;
    sheetStack.forEach((e) => { e.sheet.inert = false; });
    if (!sheetStack.length) setInert(false);
    d.classList.remove('show'); s.classList.remove('show');
    setTimeout(() => { d.remove(); s.remove(); }, immediate ? 0 : 300);
  }

  // ======================================================================
  //  RING
  // ======================================================================
  const CX = 150, R = 132, SW = 18;
  function polar(r, deg) { const a = (deg - 90) * Math.PI / 180; return [CX + r * Math.cos(a), CX + r * Math.sin(a)]; }
  function arcPath(r, a0, a1) {
    const [x0, y0] = polar(r, a0), [x1, y1] = polar(r, a1);
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
  }
  function ringPx() { const v = viewSize(); return Math.max(208, Math.min(v.w * 0.68, v.h * 0.36, 300)); }

  function ringSVG(animate) {
    if (!A.current) {
      return `<svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="${R}" fill="none" stroke="var(--surface-2)" stroke-width="${SW}" stroke-dasharray="2 10" stroke-linecap="round"/></svg>`;
    }
    const cur = A.current, L = cur.length, lay = A.layout;
    const late = cur.late > 0;
    const dayDone = late ? L : cur.day; // elapsed through end of today
    const gap = 1.5;
    let out = '';
    let i = 0;
    for (const p of E.PHASES) {
      const [a, b] = lay[p];
      if (b < a) continue;
      const a0 = (a - 1) / L * 360 + gap, a1 = b / L * 360 - gap;
      out += `<path d="${arcPath(R, a0, a1)}" fill="none" stroke="var(--ph-${p})" stroke-opacity=".38" stroke-width="${Math.round(SW * 0.55)}"/>`;
      const eEnd = Math.min(b, dayDone);
      if (eEnd >= a) {
        const e1 = Math.min(a1, eEnd / L * 360 - (eEnd === b ? gap : 0));
        if (e1 > a0) {
          const d = arcPath(R, a0, e1);
          const len = (e1 - a0) / 360 * 2 * Math.PI * R;
          const anim = animate && !reducedMotion();
          out += `<path class="ring-arc" d="${d}" fill="none" stroke="var(--ph-${p})" stroke-width="${SW}"
            ${anim ? `stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="${len.toFixed(1)}" style="transition-delay:${i * 80}ms" data-len="${len.toFixed(1)}"` : ''}/>`;
        }
      }
      if (ringPx() >= 240) {
        const mid = ((a - 1 + b) / 2) / L * 360;
        const [ex, ey] = polar(106, mid);
        out += `<text x="${ex.toFixed(1)}" y="${ey.toFixed(1)}" font-size="13" text-anchor="middle" dominant-baseline="central" opacity=".85" class="emoji">${phaseEmoji(p)}</text>`;
      }
      i++;
    }
    // marker
    const ph = cur.phase;
    if (late) {
      const [mx, my] = polar(R, 0);
      out += `<circle class="halo" cx="${mx}" cy="${my}" r="22" fill="var(--ph-watchout)" opacity=".25"/>`;
      out += `<circle cx="${mx}" cy="${my}" r="15" fill="var(--surface)" stroke="var(--ph-${ph})" stroke-width="5"/><circle cx="${mx}" cy="${my}" r="4" fill="var(--ph-${ph})"/>`;
    } else {
      const ang = (cur.day - 0.5) / L * 360;
      const [mx, my] = polar(R, ang);
      out += `<g class="ring-marker" style="filter:drop-shadow(0 2px 4px rgba(26,23,32,.18))"><circle cx="${mx.toFixed(2)}" cy="${my.toFixed(2)}" r="15" fill="var(--surface)" stroke="var(--ph-${ph})" stroke-width="5"/><circle cx="${mx.toFixed(2)}" cy="${my.toFixed(2)}" r="4" fill="var(--ph-${ph})"/></g>`;
    }
    return `<svg viewBox="0 0 300 300" aria-hidden="true">${out}</svg>`;
  }

  // ======================================================================
  //  TODAY
  // ======================================================================
  let ringAnimatedThisSession = false;

  function isDue() {
    if (!A.current || !A.predictions.length) return false;
    const t = today();
    if (data.logs[t] && data.logs[t].flow && data.logs[t].flow !== 'spotting') return false;
    if (localStorage.getItem(LS.snooze) === t) return false;
    const p = A.predictions[0];
    // In the predicted window, or late
    return A.current.late > 0 || (t >= addDays(p.start, -1) && t <= p.latest) || A.current.daysToNext <= 1;
  }

  function onPeriodNow() {
    if (!A.current) return null;
    const last = A.periods[A.periods.length - 1];
    const t = today();
    const P = A.stats.periodLength;
    if (last.ended) return t <= last.end ? diffDays(t, last.start) + 1 : null;
    if (diffDays(t, last.start) < Math.max(P, last.days)) return diffDays(t, last.start) + 1;
    return null;
  }

  function nextPhaseChange() {
    const cur = A.current, lay = A.layout;
    if (!cur || cur.late) return null;
    let best = null;
    for (const p of E.PHASES) {
      if (p === 'period') continue;
      const start = lay[p][0];
      if (lay[p][1] < start) continue;
      if (start > cur.day && (!best || start < best.start)) best = { phase: p, start, inDays: start - cur.day };
    }
    return best;
  }

  function moodOutlook() {
    const ph = A.current.phase;
    const pat = A.pattern.phases[ph];
    if (A.pattern.ready && pat.enough && pat.topMoods.length) {
      const m = moodById(pat.topMoods[0].mood);
      if (m) return `Usually <span class="emoji">${m.emoji}</span> ${esc(m.label.toLowerCase())} around now (${Math.round(pat.topMoods[0].share * 100)}% of her logs). ${esc(C.OUTLOOK[ph].split('.').slice(1).join('.').trim() || '')}`;
    }
    return esc(C.OUTLOOK[ph]);
  }

  /** Top cravings for a phase: hers once there's enough data, otherwise typical. */
  function snackRadar(ph) {
    const pat = A.pattern.phases[ph];
    const typical = C.CRAVING_TYPICAL[ph];
    let ids, hers = false;
    if (pat && pat.cravingsEnough && pat.topCravings.length) {
      hers = true;
      ids = pat.topCravings.slice();
      for (const t of typical.ids) if (ids.length < 3 && !ids.includes(t)) ids.push(t);
    } else ids = typical.ids;
    const items = ids.map((id) => C.CRAVINGS.find((c) => c.id === id)).filter(Boolean);
    return { items, hers, tip: typical.tip };
  }
  const radarList = (r) => r.items.map((c) => `<span class="snack"><span class="emoji" aria-hidden="true">${c.emoji}</span>${esc(c.label)}</span>`).join('');

  function renderToday() {
    const t = today();
    const head = `<header class="screen-head">${wordmark()}${data.pin ? `<button class="icon-btn" type="button" data-act="lock-now" aria-label="Lock now">${IC.lock}</button>` : ''}</header>`;
    const hint = installHintHTML();

    if (!A.hasData) {
      return `${head}${hint}
        <div class="ring-wrap"><div class="ring" style="pointer-events:none">${ringSVG(false)}
          <div class="ring-centre"><span class="cap">Day</span><span class="ring-num">?</span><span class="ring-of">No data yet</span></div></div></div>
        <div class="empty">
          <h2 class="headline">Tell me when her last period started and I'll do the maths.</h2>
          <p class="sub">Any old dates help too.</p>
        </div>
        <div class="today-cta"><button class="btn btn-primary" type="button" data-act="add-first"><span class="emoji">🩸</span> Add her last period</button></div>`;
    }

    if (A.pregnancy) return head + hint + pregnancyToday();

    const cur = A.current, ph = cur.phase;
    const periodDay = onPeriodNow();
    const lowData = A.periods.length < 2;
    let line3;
    if (cur.late > 0) line3 = `~${plural(cur.late, 'day')} late`;
    else if (periodDay) line3 = `Period · day ${periodDay}`;
    else line3 = `of ~${cur.length}${lowData ? ' (guess)' : ''}`;
    const due = isDue();
    const pillPhase = due ? 'period' : ph;
    const pillText = due ? `<span class="emoji">🩸</span> Period due` : phaseLabel(ph);
    const pred = A.predictions[0];
    const ariaRing = `Day ${cur.day} of about ${cur.length}. Phase: ${phaseName(ph)}. ${pred ? `Period expected around ${fmtLong(pred.start)}.` : ''} Opens the phase guide.`;
    const animate = !ringAnimatedThisSession;
    ringAnimatedThisSession = true;

    // Coming up
    let coming;
    if (due) {
      coming = `<div class="due-prompt"><p class="headline"><span class="emoji">🩸</span> ${cur.late > 0 ? `About ${plural(cur.late, 'day')} late. Did it start?` : 'Her period is due. Did it start?'}</p>
        <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="due-yes">Yes, today</button><button class="btn btn-secondary btn-sm" type="button" data-act="due-no">Not yet</button>
        ${cur.late > 3 ? '<button class="btn btn-secondary btn-sm" type="button" data-act="add-first" style="flex-basis:100%">It started earlier…</button>' : ''}</div>
        ${cur.late > 10 ? '<p class="foot">This is later than her usual range. Stress, illness and travel can all delay a period; if it continues, a pregnancy test or a doctor\'s visit may be sensible.</p>'
          : cur.late > 3 ? '<p class="foot">Cycles drift: stress, travel and illness all do it.</p>' : ''}</div>`;
    } else {
      const npc = nextPhaseChange();
      const rows = [];
      if (npc && (!pred || npc.inDays < diffDays(pred.start, t))) {
        const when = npc.inDays === 1 ? 'from tomorrow' : `in ${npc.inDays} days`;
        rows.push(`<div class="crow">${phaseLabel(npc.phase)} ${when}${npc.phase === 'fresh' ? '. Hang in there.' : ''}</div>`);
      }
      if (pred) {
        const inD = diffDays(pred.start, t);
        rows.push(`<div class="crow"><span class="emoji">🩸</span> Period ~${fmtDM(pred.start)} · ${inD <= 1 ? 'tomorrow' : `in ${inD} days`}
          <span class="foot">±${plural(pred.halfRange, 'day')} · ${A.confidence.label.toLowerCase()} confidence</span></div>`);
      }
      coming = `<p class="eyebrow">Coming up</p><div class="coming">${rows.join('')}</div>`;
      const lastP = A.periods[A.periods.length - 1];
      const tl = data.logs[t];
      if (periodDay && periodDay >= 2 && !lastP.ended && !(tl && tl.flow === 'end') && localStorage.getItem('watchout.endSnooze') !== t) {
        coming = `<div class="due-prompt"><p class="headline"><span class="emoji">🩸</span> Period day ${periodDay}. Still going?</p>
          <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="period-ended">It ended today</button><button class="btn btn-secondary btn-sm" type="button" data-act="period-on">Still on</button></div></div>
          <hr class="hairline">${coming}`;
      }
    }
    const radar = snackRadar(ph);
    const radarRow = `<hr class="hairline"><p class="eyebrow">Snack radar</p><div class="snacks">${radarList(radar)}</div>
      <p class="foot" style="margin:6px 0 0">${radar.hers ? 'From her own logs for this phase.' : esc(radar.tip)}</p>`;
    const preg = cur.pregnancy;
    const pregRow = `<hr class="hairline"><div class="preg-row"><span>Pregnancy chance today</span>
      <span class="level-badge">${esc(preg.label)}${pctText(preg)}</span></div>
      <p class="foot" style="margin:4px 0 0">${preg.note ? esc(preg.note) + ' ' : ''}Rough estimate. Not contraception.</p>`;

    const cta = todayCTA();

    return `${head}${hint}
      <div class="ring-wrap">
        <button class="ring" type="button" data-act="phase" data-phase="${ph}" aria-label="${esc(ariaRing)}" data-animate="${animate ? 1 : 0}">
          ${ringSVG(animate)}
          <div class="ring-centre">
            <span class="cap">Day</span>
            <span class="ring-num">${cur.day}</span>
            <span class="ring-of">${line3}</span>
            <span class="phase-pill" style="background:var(--ph-${pillPhase}-tint)">${pillText} <span class="chev">›</span></span>
          </div>
        </button>
      </div>
      <div class="card outlook">
        <button class="card tappable" type="button" data-act="phase" data-phase="${ph}" style="box-shadow:none;border:0;padding:0;margin:0;background:none">
          <p class="eyebrow">Mood outlook</p>
          <p class="mood-line">${moodOutlook()} <span class="chev">›</span></p>
        </button>
        <hr class="hairline">
        ${coming}
        ${radarRow}
        ${pregRow}
      </div>
      <div class="today-cta${due ? ' static' : ''}">${cta}</div>`;
  }

  function todayCTA() {
    const t = today(), log = data.logs[t];
    if (log && (log.mood || log.flow || log.symptoms.length)) {
      const m = log.mood && moodById(log.mood);
      return `<button class="btn btn-secondary" type="button" data-act="log" data-date="${t}">${m ? `<span class="emoji">${m.emoji}</span> ${esc(m.label)} today · Edit` : '✓ Logged today · Edit'}</button>`;
    }
    return `<button class="btn btn-primary" type="button" data-act="log" data-date="${t}"><span class="emoji">🙂</span> How is she today?</button>`;
  }

  function pregnancyToday() {
    const pg = A.pregnancy;
    const ring = `<svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="${R}" fill="none" stroke="${pg.active ? 'var(--preg)' : 'var(--surface-2)'}" stroke-width="${SW}"${pg.active ? '' : ' stroke-dasharray="2 10" stroke-linecap="round"'}/></svg>`;
    if (pg.active) {
      const big = pg.week != null ? pg.week : pg.days;
      const cap = pg.week != null ? 'Week' : 'Day';
      const of = pg.week != null ? (pg.weekDay ? `and ${plural(pg.weekDay, 'day')} (approx.)` : 'approx.') : 'in pregnancy mode';
      return `<div class="ring-wrap"><div class="ring" role="img" aria-label="${esc(`Pregnancy mode. ${cap} ${big}.`)}">${ring}
          <div class="ring-centre"><span class="cap">${cap}</span><span class="ring-num">${big}</span><span class="ring-of">${esc(of)}</span>
          <span class="phase-pill" style="background:var(--preg-tint)"><span class="emoji">🤰</span> Pregnancy mode</span></div></div></div>
        <div class="card">
          <p class="eyebrow">Pregnancy mode</p>
          <p style="margin:0">On since ${esc(fmtShort(pg.start))} · ${plural(pg.days, 'day')} so far.</p>
          ${pg.week != null ? `<p class="foot" style="margin:6px 0 0">About week ${pg.week}, counted from the start of her last period (${esc(fmtDM(pg.lmp))}), the way doctors count. A rough guide only.</p>` : ''}
          <hr class="hairline">
          <p class="foot" style="margin:0">Period predictions, late warnings and the pregnancy chance are paused. Her mood logs still work. Turn it off in Settings.</p>
        </div>
        <div class="today-cta">${todayCTA()}</div>`;
    }
    return `<div class="ring-wrap"><div class="ring" role="img" aria-label="Waiting for her first period after pregnancy mode">${ring}
        <div class="ring-centre"><span class="cap">Day</span><span class="ring-num">?</span><span class="ring-of">Waiting for her period</span></div></div></div>
      <div class="due-prompt"><p class="headline"><span class="emoji">🩸</span> Has her period come back?</p>
        <p class="foot" style="margin:0 0 10px">Pregnancy mode ended on ${esc(fmtDM(pg.end))} after ${plural(pg.days, 'day')}. Predictions restart from her first period after that.</p>
        <div class="btns"><button class="btn btn-period btn-sm" type="button" data-act="due-yes">Yes, today</button><button class="btn btn-secondary btn-sm" type="button" data-act="add-first">Started earlier</button></div></div>
      <div class="today-cta">${todayCTA()}</div>`;
  }

  function installHintHTML() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const count = +(localStorage.getItem(LS.hint) || 0);
    if (standalone || count >= 3 || ui.hintShown === 'dismissed') return '';
    if (!ui.hintShown) { ui.hintShown = true; localStorage.setItem(LS.hint, count + 1); }
    return `<div class="card install-hint"><span class="emoji" aria-hidden="true">📲</span><span class="txt">Add WATCHOUT! to your Home Screen for the full app feel.</span>
      <button class="btn-text" type="button" data-act="install-how">How?</button>
      <button class="icon-btn" type="button" data-act="install-dismiss" aria-label="Dismiss">${IC.close}</button></div>`;
  }

  function afterToday() {
    const ring = app.querySelector('.ring[data-animate="1"]');
    if (ring) requestAnimationFrame(() => requestAnimationFrame(() => {
      ring.querySelectorAll('.ring-arc[data-len]').forEach((p) => { p.style.strokeDashoffset = '0'; });
    }));
  }

  // ======================================================================
  //  PHASE SHEET
  // ======================================================================
  function phaseTiming(p) {
    if (!A.current) return '';
    const cur = A.current, lay = A.layout, L = cur.length;
    const [a, b] = lay[p];
    const range = a === b ? `Day ${a}` : `Days ${a}–${b}`;
    if (cur.late > 0) return p === 'watchout' ? `${range} · now (period is late)` : range;
    if (p === cur.phase) return `${range} · now, day ${cur.day - a + 1} of ${b - a + 1}`;
    let inDays = a - cur.day;
    if (inDays <= 0) inDays += L;
    return `${range} · ${inDays === 1 ? 'starts tomorrow' : `starts in ${inDays} days`}`;
  }

  function phaseSheetBody(p) {
    const idx = E.PHASES.indexOf(p);
    const info = C.PHASE_INFO[p];
    const pat = A.pattern.phases[p];
    let patternHTML = '';
    if (A.pattern.ready && pat && pat.enough && pat.topMoods.length) {
      const m = pat.topMoods.map((x) => { const mm = moodById(x.mood); return mm ? `<span class="emoji">${mm.emoji}</span> ${esc(mm.label)} ${Math.round(x.share * 100)}%` : ''; }).join(' · ');
      const sy = pat.topSymptoms.map((s) => (C.SYMPTOMS.find((x) => x.id === s) || {}).label).filter(Boolean);
      patternHTML = `<div class="pattern-card" style="background:var(--ph-${p}-tint)"><p class="eyebrow" style="color:var(--text-2)">Her pattern</p>${m}${sy.length ? `<div class="foot" style="margin-top:4px;color:var(--text-2)">Common: ${esc(sy.join(', '))}</div>` : ''}</div>`;
    }
    const pb = C.PLAYBOOK[p];
    const groups = C.GROUPS.map((g) => {
      const cats = C.CATEGORIES.filter((c) => c.group === g);
      return `<div class="cat-group"><h3 class="eyebrow">${g}</h3>${cats.map((c) => {
        const [txt, ev] = c.t[idx];
        return `<div class="cat"><div class="cat-top"><span class="emoji" aria-hidden="true">${c.icon}</span><span class="name">${esc(c.name)}</span>${evChip(ev)}</div>
          <p>${esc(txt)}</p>${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}</div>`;
      }).join('')}</div>`;
    }).join('');
    return `<div class="phase-head" data-swipe>
        <h2 class="title2" id="phase-title" tabindex="-1">${phaseLabel(p)}</h2>
        <p class="sub" style="margin:0">${esc(phaseTiming(p))}</p>
        <p class="phase-summary">${esc(info.short)}</p>
      </div>
      ${patternHTML}
      <div class="card playbook" style="background:var(--surface-2);box-shadow:none;border:0">
        <p class="eyebrow">Gentleman's playbook</p>
        <h4>✅ DO</h4><p>${pb.do.map(esc).join(' · ')}</p>
        <h4>🚫 DON'T</h4><p>${pb.dont.map(esc).join(' · ')}</p>
      </div>
      ${(() => { const r = snackRadar(p); return `<div class="card" style="background:var(--surface-2);box-shadow:none;border:0"><p class="eyebrow">Snack radar</p><div class="snacks">${radarList(r)}</div><p class="foot" style="margin:6px 0 0">${r.hers ? 'From her own logs for this phase.' : esc(r.tip)}</p></div>`; })()}
      ${groups}
      <button class="btn-text center" type="button" data-act="dots-help">What do the dots mean?</button>
      <p class="disclaimer">Not medical advice. Not contraception.</p>`;
  }

  function guideHere() { return A.current ? (A.current.late ? 'watchout' : A.current.phase) : null; }
  function renderGuide() {
    const here = guideHere();
    const p = ui.guidePhase || here || 'period';
    ui.guidePhase = p;
    const tabs = `<div class="phase-tabs guide-tabs" role="tablist" aria-label="Phases">${E.PHASES.map((x) => `<button type="button" role="tab" class="ptab${x === here ? ' here' : ''}" aria-selected="${x === p}" data-ptab="${x}" aria-label="${esc(phaseName(x))}${x === here ? ' (now)' : ''}" style="${x === p ? `background:var(--ph-${x}-tint);box-shadow:inset 0 -2px 0 var(--ph-${x})` : ''}"><span class="emoji" aria-hidden="true">${phaseEmoji(x)}</span><span class="name">${esc(phaseName(x))}</span></button>`).join('')}</div>`;
    const note = A.pregnancy ? `<div class="banner">🤰 ${A.pregnancy.active ? 'Pregnancy mode is on, so her cycle phases are paused. This guide is for when they return.' : 'Phases come back once you log her first period after the pregnancy.'}</div>` : '';
    return `<header class="screen-head"><h1 class="title1">Phase guide</h1></header>
      <div class="guide-bar">${tabs}</div>${note}
      <div class="guide-body" id="guide-body">${phaseSheetBody(p)}</div>`;
  }
  function afterGuide() {
    const bar = app.querySelector('.guide-tabs');
    if (!bar) return;
    const go = (p, dir) => {
      ui.guidePhase = p; vib(8); render('keep-top');
      const b = document.getElementById('guide-body');
      if (dir && b && !reducedMotion()) b.classList.add(dir > 0 ? 'slide-l' : 'slide-r');
    };
    bar.querySelectorAll('[data-ptab]').forEach((b) => b.onclick = () => go(b.dataset.ptab));
    const active = bar.querySelector('.ptab[aria-selected=true]');
    if (active) active.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    const body = document.getElementById('guide-body');
    let sx = 0, sy = 0;
    body.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    body.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        const i = E.PHASES.indexOf(ui.guidePhase) + (dx < 0 ? 1 : -1);
        if (i >= 0 && i < E.PHASES.length) go(E.PHASES[i], dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  // ======================================================================
  //  LOG SHEET
  // ======================================================================
  function startsNewPeriod(iso, flow) {
    if (!flow || flow === 'spotting') return false;
    for (let i = 1; i <= 2; i++) {
      const prev = data.logs[addDays(iso, -i)];
      if (prev && prev.flow && prev.flow !== 'spotting') return false;
    }
    return true;
  }

  function periodHelper(date, flow, isStart) {
    if (!isBleed(flow)) return '';
    const P = A.stats.periodLength;
    // Did she already have a period that was marked as ended a few days ago?
    const prior = A.periods.filter((p) => p.start < date && E.toDay(date) - p.startN < 10).pop();
    if (prior && prior.ended && prior.end < date && flow !== 'end') return '<p class="helper">↳ Came back after it "ended"? No problem: I\'ll count it as the same period.</p>';
    if (flow === 'end') return isStart && !prior
      ? '<p class="helper">↳ Last day marked. Log the first day too if you know it, so I learn how long her periods last.</p>'
      : '<p class="helper">↳ Marked as her last period day. If it comes back in the next few days, just log it: I\'ll treat it as a false alarm, same period.</p>';
    if (isStart) return `<p class="helper">↳ Marked as a period start. I'll assume ~${P} days unless you mark the last day.</p>`;
    return '';
  }

  function openLogSheet(iso, preset) {
    let date = iso;
    let draft, original;
    const load = () => {
      const e = data.logs[date];
      original = e ? JSON.stringify(e) : null;
      draft = e ? JSON.parse(JSON.stringify(e)) : { flow: null, mood: null, symptoms: [], cravings: [], source: localStorage.getItem(LS.source) || 'guess' };
      if (!draft.cravings) draft.cravings = [];
      if (preset && preset.flow && !draft.flow) draft.flow = preset.flow;
      preset = null;
    };
    load();
    const isEmpty = (d) => !d.flow && !d.mood && !d.symptoms.length && !d.cravings.length;
    const dirty = () => {
      const cur = isEmpty(draft) ? null : JSON.stringify(draft);
      if (!original) return !!cur;
      return cur !== JSON.stringify(JSON.parse(original)) && !(cur && original === cur);
    };
    const saveDraft = () => {
      S.setLog(data, date, draft);
      localStorage.setItem(LS.source, draft.source);
      recompute();
      original = data.logs[date] ? JSON.stringify(data.logs[date]) : null;
    };

    const entry = openSheet({
      head: (tid) => {
        const t = today();
        const label = date === t ? `Today · ${fmtShort(date)}` : fmtShort(date);
        return `<button class="icon-btn" type="button" data-step="-1" aria-label="Previous day">${IC.left}</button>
          <h2 class="title2" id="${tid}" tabindex="-1" style="text-align:center;font-size:1.125rem">${esc(label)}</h2>
          <button class="icon-btn" type="button" data-step="1" aria-label="Next day" ${date >= t ? 'disabled' : ''}>${IC.right}</button>`;
      },
      body: () => {
        const info = E.dayInfo(date, A);
        const sub = info.pregnant ? '🤰 Pregnancy mode' : info.cycleDay && info.phase ? `Day ${info.cycleDay} · ${phaseLabel(info.phase)}` : '';
        const isStart = startsNewPeriod(date, draft.flow);
        return `${sub ? `<p class="sub" style="text-align:center;margin:0 0 8px">${sub}</p>` : ''}
          <div class="section"><p class="eyebrow">Period</p>
            <div class="seg small" role="radiogroup" aria-label="Period flow">
              ${[['', 'No'], ['unknown', 'Period'], ['end', 'Last day'], ['spotting', 'Spotting']].map(([id, label]) => {
                const on = id === '' ? !draft.flow : id === 'unknown' ? isPeriodDay(draft.flow) : draft.flow === id;
                return `<button type="button" role="radio" aria-checked="${on}" data-flow="${id}">${on && id ? '<span class="dot"></span>' : ''}${label}</button>`;
              }).join('')}
            </div>
            ${periodHelper(date, draft.flow, isStart) || `<p class="helper">${{
              '': 'Not on her period today.',
              unknown: 'She\'s on her period today. No need to know how heavy.',
              end: 'Her period finished today.',
              spotting: 'Just a few drops of blood, not a real period (common around ovulation or just before a period). It doesn\'t count as a period start.',
            }[draft.flow && isPeriodDay(draft.flow) ? 'unknown' : (draft.flow || '')]}</p>`}
          </div>
          <div class="section"><p class="eyebrow">Her mood</p>
            <div class="moods ${draft.mood ? 'has-sel' : ''}" role="radiogroup" aria-label="Her mood">
              ${C.MOODS.map((m) => `<button type="button" class="mood" role="radio" aria-checked="${draft.mood === m.id}" data-mood="${m.id}" aria-label="${m.label}"><span class="emoji" aria-hidden="true">${m.emoji}</span><span class="lbl">${m.label}</span></button>`).join('')}
            </div>
          </div>
          <div class="section"><p class="eyebrow">Symptoms</p>
            <div class="chips">${C.SYMPTOMS.map((s) => `<button type="button" class="chip" aria-pressed="${draft.symptoms.includes(s.id)}" data-sym="${s.id}"><span class="emoji" aria-hidden="true">${s.emoji}</span>${s.label}</button>`).join('')}</div>
          </div>
          ${draft.symptoms.includes('cravings') ? `<div class="section craving-box"><p class="eyebrow">What's she craving?</p>
            <div class="chips">${C.CRAVINGS.map((c) => `<button type="button" class="chip" aria-pressed="${draft.cravings.includes(c.id)}" data-crave="${c.id}"><span class="emoji" aria-hidden="true">${c.emoji}</span>${c.label}</button>`).join('')}</div>
            <p class="helper">Pick any. This feeds her Snack radar.</p></div>` : ''}
          <div class="section"><p class="eyebrow">How do you know?</p>
            <div class="seg" role="radiogroup" aria-label="Source">
              <button type="button" role="radio" aria-checked="${draft.source !== 'her'}" data-src="guess"><span class="emoji" aria-hidden="true">🤔</span> My guess</button>
              <button type="button" role="radio" aria-checked="${draft.source === 'her'}" data-src="her"><span class="emoji" aria-hidden="true">💬</span> She told me</button>
            </div>
            <p class="helper">Her own answers count double when I learn her pattern.</p>
          </div>`;
      },
      foot: () => `${original ? '<button class="btn-text danger" type="button" data-clear>Clear day</button>' : ''}
        <button class="btn btn-primary" type="button" data-save ${dirty() ? '' : 'disabled'}>Save</button>`,
      mount: (sheet) => {
        const re = () => {
          const k = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-flow],[data-heavy],[data-mood],[data-sym],[data-src],[data-crave]');
          const sel = k && [...k.attributes].find((a) => a.name.startsWith('data-'));
          const st = sheet.querySelector('.sheet-body').scrollTop;
          entry.render();
          sheet.querySelector('.sheet-body').scrollTop = st;
          if (sel) { const el = sheet.querySelector(`[${sel.name}="${CSS.escape(sel.value)}"]`); if (el) el.focus({ preventScroll: true }); }
        };
        sheet.querySelectorAll('[data-flow]').forEach((b) => b.onclick = () => {
          const v = b.dataset.flow;
          draft.flow = v === '' ? null : v === 'unknown' ? (isPeriodDay(draft.flow) ? draft.flow : 'unknown') : v;
          vib(8); re();
        });
        sheet.querySelectorAll('[data-mood]').forEach((b) => b.onclick = () => { draft.mood = draft.mood === b.dataset.mood ? null : b.dataset.mood; vib(8); re(); });
        sheet.querySelectorAll('[data-sym]').forEach((b) => b.onclick = () => {
          const s = b.dataset.sym;
          draft.symptoms = draft.symptoms.includes(s) ? draft.symptoms.filter((x) => x !== s) : [...draft.symptoms, s];
          if (s === 'cravings' && !draft.symptoms.includes('cravings')) draft.cravings = [];
          vib(8); re();
        });
        sheet.querySelectorAll('[data-crave]').forEach((b) => b.onclick = () => {
          const c = b.dataset.crave;
          draft.cravings = draft.cravings.includes(c) ? draft.cravings.filter((x) => x !== c) : [...draft.cravings, c];
          vib(8); re();
        });
        sheet.querySelectorAll('[data-src]').forEach((b) => b.onclick = () => { draft.source = b.dataset.src; vib(8); re(); });
        sheet.querySelectorAll('[data-step]').forEach((b) => b.onclick = () => {
          const next = addDays(date, +b.dataset.step);
          if (next > today()) return;
          if (dirty()) { saveDraft(); toast(`Saved ${fmtShort(date)}`); }
          date = next; load(); vib(8); entry.render();
        });
        const save = sheet.querySelector('[data-save]');
        if (save) save.onclick = () => {
          saveDraft(); vib(15);
          entry.opts.beforeClose = null;
          history.back();
          setTimeout(() => toast(rand(SAVED)), 280);
          render();
        };
        const clear = sheet.querySelector('[data-clear]');
        if (clear) clear.onclick = () => {
          const backup = data.logs[date];
          const d = date;
          S.setLog(data, d, {}); recompute();
          entry.opts.beforeClose = null;
          history.back(); render();
          setTimeout(() => toast('Day cleared.', { undo: () => { S.setLog(data, d, backup); recompute(); render(); } }), 280);
        };
      },
      beforeClose: () => {
        if (!dirty()) return true;
        confirmDialog({ title: 'Discard changes?', message: 'You picked some things for this day but haven\'t saved them.', confirm: 'Discard', onConfirm: () => { entry.opts.beforeClose = null; history.back(); } });
        return false;
      },
      onClose: () => render(),
    });
  }

  // ======================================================================
  //  CALENDAR
  // ======================================================================
  function monthOf(iso) { return iso.slice(0, 7); }
  function shiftMonth(ym, n) { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }
  function calBounds() {
    const t = today();
    const keys = Object.keys(data.logs).sort();
    const earliest = keys.length ? keys[0] : t;
    return { min: shiftMonth(monthOf(earliest < t ? earliest : t), -1), max: shiftMonth(monthOf(t), 3) };
  }

  function assumedDays() {
    const set = new Set();
    const P = A.stats.periodLength;
    for (const p of A.periods) {
      // Ended periods: every day from start to the last day. Otherwise assume her usual length.
      const until = p.ended ? p.days : Math.max(P, p.days);
      for (let i = 0; i < until; i++) {
        const iso = addDays(p.start, i);
        if (!(data.logs[iso] && isBleed(data.logs[iso].flow))) set.add(iso);
      }
    }
    return set;
  }

  function predictedPeriodDays() {
    const set = new Set();
    const P = A.stats.periodLength;
    for (const pr of A.predictions) for (let i = 0; i < P; i++) set.add(addDays(pr.start, i));
    return set;
  }

  function renderCalendar(dir) {
    const t = today();
    if (!ui.calMonth) ui.calMonth = monthOf(t);
    const ym = ui.calMonth;
    const [y, m] = ym.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const daysIn = new Date(y, m, 0).getDate();
    const lead = (first.getDay() + 6) % 7; // Monday first
    const assumed = assumedDays();
    const predicted = predictedPeriodDays();
    const b = calBounds();

    const cells = [];
    const wds = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const wdNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    wds.forEach((w, i) => cells.push(`<div class="cal-wd" aria-hidden="true" title="${wdNames[i]}">${w}</div>`));
    for (let i = 0; i < lead; i++) cells.push('<div class="cal-cell blank"></div>');
    const infos = [];
    for (let d = 1; d <= daysIn; d++) {
      const iso = `${ym}-${String(d).padStart(2, '0')}`;
      infos.push(E.dayInfo(iso, A));
    }
    for (let d = 1; d <= daysIn; d++) {
      const iso = `${ym}-${String(d).padStart(2, '0')}`;
      const info = infos[d - 1];
      const log = data.logs[iso];
      const cls = ['cal-cell'];
      const future = iso > t;
      if (future) cls.push('future');
      if (iso === t) cls.push('today');
      let state = '';
      if (log && log.flow === 'spotting') { cls.push('spotting'); state = 'Spotting'; }
      else if (log && log.flow) { cls.push('period'); state = log.flow === 'end' ? 'Period, last day' : log.flow === 'unknown' ? 'Period' : `Period, ${log.flow}`; }
      else if (assumed.has(iso) && !future) { cls.push('assumed'); state = 'Period (assumed)'; }
      else if (predicted.has(iso) && iso >= t) { cls.push('predicted'); state = 'Predicted period'; }
      else if (assumed.has(iso)) { cls.push('assumed'); state = 'Period (assumed)'; }
      if (info.pregnant) { cls.push('preg'); state = state ? state + '. Pregnancy mode' : 'Pregnancy mode'; }
      const mood = log && log.mood ? moodById(log.mood) : null;
      // phase bar continuity
      const col = (lead + d - 1) % 7;
      const prev = d > 1 && col > 0 ? infos[d - 2].phase : null;
      const next = d < daysIn && col < 6 ? infos[d].phase : null;
      let bar = '';
      if (info.phase) {
        const bc = ['pbar'];
        if (prev !== info.phase) bc.push('start');
        if (next !== info.phase) bc.push('end');
        if (future || info.predicted) bc.push('pred');
        bar = `<span class="${bc.join(' ')}" style="background:var(--ph-${info.phase})"></span>`;
      }
      const aria = [fmtLong(iso), state, mood ? `Mood: ${mood.label}` : '', info.phase ? `Phase: ${phaseName(info.phase)}${future ? ' (predicted)' : ''}` : '', info.ovulation ? 'Estimated ovulation' : ''].filter(Boolean).join('. ');
      cells.push(`<button type="button" class="${cls.join(' ')}" data-day="${iso}" aria-label="${esc(aria)}">
        <span class="disc">${d}${info.ovulation ? '<span class="ov-mark" aria-hidden="true"></span>' : ''}</span>
        ${mood ? `<span class="cal-mood emoji" aria-hidden="true">${mood.emoji}</span>` : (log && log.symptoms.length ? '<span class="sym-dot" aria-hidden="true"></span>' : '')}
        ${bar}</button>`);
    }

    const sub = A.pregnancy ? (A.pregnancy.active ? `🤰 Pregnancy mode · day ${A.pregnancy.days}` : 'Waiting for her first period after pregnancy mode') : A.current ? `Day ${A.current.day} today${A.predictions[0] ? ` · period ~${fmtDM(A.predictions[0].start)}` : ''}` : 'No periods logged yet';
    const banner = ui.calBanner || !A.hasData
      ? `<div class="banner">Tap the first day of any past period. <b>Long-press</b> to add starts fast.</div>` : '';
    return `<header class="screen-head"><h1 class="title1">${esc(fmtMonth(ym))}</h1></header>
      <p class="sub cal-sub">${esc(sub)}</p>
      ${banner}
      <div class="cal-grid ${dir ? (dir > 0 ? 'slide-l' : 'slide-r') : ''}" id="cal-grid">${cells.join('')}</div>
      <div class="legend" aria-label="Legend">
        ${E.PHASES.map((p) => `<span><i class="lg-dot" style="background:var(--ph-${p})"></i>${p === 'watchout' ? '⚠️ ' : ''}${esc(phaseName(p))}</span>`).join('')}
        <span><i class="lg-solid"></i>logged</span><span><i class="lg-dash"></i>predicted</span><span><i class="lg-ov"></i>ovulation</span>${A.pregnancies.length ? '<span><i class="lg-preg"></i>pregnancy</span>' : ''}
      </div>
      <div class="cal-nav">
        <button class="icon-btn" type="button" data-act="cal-prev" aria-label="Previous month" ${ym <= b.min ? 'disabled' : ''}>${IC.left}</button>
        ${ym === monthOf(t) ? '<span class="spacer"></span>' : '<button class="btn btn-secondary" type="button" data-act="cal-today">Back to today</button>'}
        <button class="icon-btn" type="button" data-act="cal-next" aria-label="Next month" ${ym >= b.max ? 'disabled' : ''}>${IC.right}</button>
      </div>`;
  }

  function afterCalendar() {
    const grid = document.getElementById('cal-grid');
    if (!grid) return;
    // swipe months
    let sx = 0, sy = 0;
    grid.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    grid.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 350); changeMonth(dx < 0 ? 1 : -1); }
    }, { passive: true });
    // long-press: toggle period start
    let timer = null, pressed = null;
    grid.addEventListener('pointerdown', (e) => {
      const cell = e.target.closest('[data-day]');
      if (!cell || cell.dataset.day > today()) return;
      pressed = cell;
      timer = setTimeout(() => { suppressClick = true; setTimeout(() => { suppressClick = false; }, 400); togglePeriodStart(cell.dataset.day); pressed = null; }, 500);
    });
    const cancel = () => { clearTimeout(timer); pressed = null; };
    grid.addEventListener('pointerup', cancel);
    grid.addEventListener('pointercancel', cancel);
    grid.addEventListener('pointermove', (e) => { if (pressed && (Math.abs(e.movementX) > 4 || Math.abs(e.movementY) > 4)) cancel(); });
    grid.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  let suppressClick = false;

  function changeMonth(n) {
    const b = calBounds();
    const next = shiftMonth(ui.calMonth, n);
    if (next < b.min || next > b.max) return;
    ui.calMonth = next; vib(8);
    render(n);
  }

  function togglePeriodStart(iso) {
    const before = data.logs[iso] ? JSON.parse(JSON.stringify(data.logs[iso])) : null;
    const e = before ? JSON.parse(JSON.stringify(before)) : { flow: null, mood: null, symptoms: [], source: 'guess' };
    const had = e.flow && e.flow !== 'spotting';
    e.flow = had ? null : 'unknown';
    S.setLog(data, iso, e); recompute(); vib(15); render();
    toast(had ? `Period removed · ${fmtDM(iso)}` : `Period start added · ${fmtDM(iso)}`, { undo: () => { S.setLog(data, iso, before || {}); recompute(); render(); } });
  }

  // ======================================================================
  //  INSIGHTS
  // ======================================================================
  function renderInsights() {
    const head = '<header class="screen-head"><h1 class="title1">Insights</h1></header>';
    if (!A.hasData) {
      return `${head}<div class="empty" style="margin-top:48px"><span class="big-emoji emoji">🔮</span><h2 class="headline">No crystal ball yet</h2>
        <p class="sub">Predictions need at least one period start. Two is better. Six is chef's kiss.</p></div>
        <button class="btn btn-primary" type="button" data-act="add-first">Add a period start</button>`;
    }
    const t = today();
    if (A.pregnancy) return head + pregnancyInsights();
    const [p1, ...rest] = A.predictions;
    const conf = A.confidence;
    const confDots = { low: 1, medium: 2, high: 3 }[conf.level] || 0;
    const inD = diffDays(p1.start, t);
    const hero = `<div class="card" style="padding:20px">
      <p class="eyebrow">Next period</p>
      <p class="hero-date">${esc(fmtShort(p1.start))}</p>
      <p class="sub" style="margin:4px 0 0">${inD <= 1 ? 'tomorrow' : `in ${inD} days`} · likely ${esc(fmtDM(p1.earliest))}–${esc(fmtDM(p1.latest))}</p>
      <hr class="hairline">
      <div class="conf">${dots(confDots)} ${esc(conf.label)} confidence</div>
      <p class="foot" style="margin:4px 0 0;color:var(--text-2)">${esc(conf.reason)}</p>
      <div style="text-align:right;margin:4px -12px -8px 0"><button class="btn-text" type="button" data-act="how">How it works ›</button></div>
    </div>`;
    const then = `<div class="card" style="padding:4px 16px">${rest.map((p) => `<div class="list-row"><span><span class="emoji">🩸</span> ${esc(fmtShort(p.start))}</span><span class="r">±${plural(p.halfRange, 'day')}</span></div>`).join('')}</div>`;

    const warnHTML = warningsHTML();


    // fertility
    const cur = A.current;
    const ov = addDays((rest[0] || p1).start, -(A.tune.ovBefore || 14));
    let fertileStart = addDays(ov, -5), fertileEnd = addDays(ov, 1);
    // if this cycle's window hasn't passed, show it
    const thisOv = addDays(cur.start, A.layout.ovulation - 1);
    if (addDays(thisOv, 1) >= t && !cur.late) { fertileStart = addDays(thisOv, -5); fertileEnd = addDays(thisOv, 1); }
    const fert = `<div class="card">
      <p class="eyebrow">Pregnancy chance (rough)</p>
      <div class="list-row"><span>Today</span><span class="level-badge">${esc(cur.pregnancy.label)}${pctText(cur.pregnancy)}</span></div>
      <div class="list-row"><span>${fertileStart <= t ? 'Fertile window now (est.)' : 'Next fertile window (est.)'}</span><span class="r">${esc(fmtDM(fertileStart))}–${esc(fmtDM(fertileEnd))}</span></div>
      <p class="foot" style="margin:8px 0 0">Based on research into the chance of pregnancy from unprotected sex on each day around ovulation, widened because her ovulation date is only estimated. A rough estimate. Never use it as contraception.</p>
    </div>`;

    const { stats, pattern, tune, hist } = insightsTail();
    return `${head}${hero}${rest.length ? `<p class="eyebrow section-title" style="margin-top:16px">Then</p>${then}` : ''}${warnHTML}${fert}${stats}
      <p class="eyebrow section-title">Her pattern</p>${pattern}${tune}${hist}
      <p class="disclaimer">Not medical advice. Not contraception.</p>`;
  }

  function warningsHTML() {
    const isGap = (w) => /^(missed|long):/.test(w.id || '');
    // gaps that need an answer first: once answered, the rest of the maths is clean
    const ws = A.warnings.filter((w) => !(w.id && data.ack.includes(w.id))).sort((a, b) => isGap(b) - isGap(a));
    const showAll = ui.showAllWarnings;
    return (showAll ? ws : ws.slice(0, 2)).map((w) => {
      const gap = w.id && /^(missed|long):/.test(w.id) ? w.id.split(':')[1] : null;
      return `<div class="card warn-card ${w.level === 'info' ? 'info' : ''}">
        <h3><span class="emoji" aria-hidden="true">${w.level === 'warn' ? '⚠️' : 'ℹ️'}</span>${esc(w.title)}</h3><p>${esc(friendlyDates(w.text))}</p>
        ${gap ? `<p class="choice-q">What happened?</p><div class="warn-choices">
          <button class="btn btn-secondary btn-sm" type="button" data-act="cycle-note" data-start="${gap}" data-note="missed">📝 I forgot to log a period</button>
          <button class="btn btn-secondary btn-sm" type="button" data-act="cycle-note" data-start="${gap}" data-note="real">🌀 Her cycle really was that long</button></div>` : ''}
        ${w.date ? `<button class="btn-text" type="button" data-act="goto-month" data-date="${w.date}" style="margin-top:4px">Check calendar ›</button>` : ''}
      </div>`;
    }).join('') + (!showAll && ws.length > 2 ? `<button class="btn-text center" type="button" data-act="more-warnings">+${ws.length - 2} more</button>` : '');
  }

  function pregnancyInsights() {
    const pg = A.pregnancy;
    const hero = `<div class="card" style="padding:20px">
      <p class="eyebrow">🤰 Pregnancy mode</p>
      ${pg.active
        ? `<p class="hero-date">${plural(pg.days, 'day')}</p><p class="sub" style="margin:4px 0 0">On since ${esc(fmtShort(pg.start))}${pg.week != null ? ` · about week ${pg.week}` : ''}</p>`
        : `<p class="hero-date">Waiting</p><p class="sub" style="margin:4px 0 0">Ended ${esc(fmtShort(pg.end))} after ${plural(pg.days, 'day')}. Log her first period to restart predictions.</p>`}
      <hr class="hairline"><p class="foot" style="margin:0">Predictions are paused. Her earlier cycles are kept and nothing before ${esc(fmtDM(pg.start))} changes.</p>
    </div>`;
    const { stats, pattern, tune, hist } = insightsTail();
    return `${hero}${warningsHTML()}${stats}<p class="eyebrow section-title">Her pattern</p>${pattern}${tune}${hist}
      <p class="disclaimer">Not medical advice.</p>`;
  }

  function insightsTail() {
    const st = A.stats;
    const stats = `<p class="eyebrow section-title">Her numbers</p><div class="stats">
      <div class="stat"><b>${st.cyclesUsed ? Math.round(st.cycleLength) : '–'}${st.cyclesUsed ? ' days' : ''}</b><span>Avg cycle${st.cyclesUsed ? '' : ' (need 2 starts)'}</span></div>
      <div class="stat"><b>${st.variation != null ? '±' + Math.max(1, Math.round(st.variation)) + ' days' : '–'}</b><span>Variation</span></div>
      <div class="stat"><b>${st.periodLength} days</b><span>Avg period</span></div>
      <div class="stat"><b>${st.cyclesUsed}</b><span>Cycles logged</span></div></div>`;

    // phase tuning
    const tu = A.tune;
    const tunePct = Math.round(tu.weight * 100);
    const tuneText = tunePct === 0
      ? 'Using the standard timing. Log her mood for 2+ cycles and the phases start shifting to fit her.'
      : `Phases are ${tunePct}% based on her logs. WATCHOUT! starts about ${tu.watchLen} days before her period${tu.learnedPeak ? `, and her Peak sits about ${tu.ovBefore} days before it` : ''}.`;
    const tune = `<div class="card"><p class="eyebrow">Phase timing</p><p style="margin:0">${esc(tuneText)}</p>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${tunePct}" aria-label="Phase timing personalised"><i style="width:${tunePct}%"></i></div></div>`;

    // pattern
    let pattern;
    if (A.pattern.ready) {
      pattern = `<div class="card" style="padding:4px 16px">${E.PHASES.map((p) => {
        const pp = A.pattern.phases[p];
        const m = pp.topMoods[0] && moodById(pp.topMoods[0].mood);
        const ok = pp.enough && m;
        return `<div class="pat-row"><span>${phaseLabel(p)}</span><span class="r sub">${ok ? `<span class="emoji">${m.emoji}</span> ${esc(m.label)} · ${Math.round(pp.topMoods[0].share * 100)}% of logs` : 'Not enough logs yet'}</span></div>`;
      }).join('')}</div>${(() => { const w = A.pattern.phases.watchout; if (!w.cravingsEnough) return ''; const names = w.topCravings.map((id) => { const c = C.CRAVINGS.find((x) => x.id === id); return c ? c.emoji + ' ' + c.label.toLowerCase() : ''; }).filter(Boolean); return `<p class="foot" style="margin:-4px 4px 8px">Before her period she mostly craves ${esc(names.join(', '))}.</p>`; })()}${A.pattern.rough ? `<p class="foot" style="margin:-4px 4px 12px">Her toughest stretch: the last ${A.pattern.rough.from} days before her period.</p>` : ''}`;
    } else {
      const c = Math.min(3, A.pattern.cyclesWithLogs);
      pattern = `<div class="card"><p style="margin:0">Log her mood for 3 cycles to unlock her pattern.</p>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${c}" aria-label="Cycles of mood logs"><i style="width:${c / 3 * 100}%"></i></div><p class="foot" style="margin:6px 0 0">${c} / 3 cycles</p></div>`;
    }

    // history
    const rows = [];
    const ps = A.periods;
    const last = ps[ps.length - 1];
    if (A.current) rows.push({ label: `${fmtDM(last.start)} – now`, r: `day ${A.current.day} · current`, date: last.start, odd: false });
    else if (A.pregnancy && A.pregnancy.active) rows.push({ label: `🤰 ${fmtDM(A.pregnancy.start)} – now`, r: `${plural(A.pregnancy.days, 'day')} · pregnancy`, date: A.pregnancy.start, odd: false });
    else if (last) rows.push({ label: `${fmtDM(last.start)} – now`, r: 'paused', date: last.start, odd: false });
    for (let i = A.cycles.length - 1; i >= 0; i--) {
      const c = A.cycles[i];
      const per = ps.find((p) => p.start === c.start);
      let r = `${c.length} days${per && per.loggedDays > 1 ? ` · ${per.days}d` : ''}${c.kind !== 'ok' ? ' ⚠️' : ''}`;
      if (c.kind === 'pregnancy') r = `${c.length} days · 🤰 pregnancy`;
      else if (c.acked) r = `${c.length} days · missed entry`;
      else if (c.confirmed && c.length > 45) r = `${c.length} days · irregular`;
      rows.push({ label: `${fmtDM(c.start)} – ${fmtDM(addDays(c.end, -1))}`, r, date: c.start, odd: c.kind !== 'ok' && c.kind !== 'pregnancy' && !c.acked });
    }
    const showN = ui.showAllHistory ? rows.length : 5;
    const hist = `<p class="eyebrow section-title">Cycle history</p><div class="card" style="padding:0 16px">${rows.slice(0, showN).map((r) => `<button class="hist-row ${r.odd ? 'odd' : ''}" type="button" data-act="goto-month" data-date="${r.date}"><span>${esc(r.label)}</span><span class="r">${esc(r.r)} <span class="chev">›</span></span></button>`).join('')}</div>
      ${rows.length > showN ? `<button class="btn-text center" type="button" data-act="all-history">Show all (${rows.length})</button>` : ''}`;
    return { stats, pattern, tune, hist };
  }
  function friendlyDates(text) { return text.replace(/\d{4}-\d{2}-\d{2}/g, (m) => fmtDM(m)); }

  // ======================================================================
  //  SETTINGS
  // ======================================================================
  function renderSettings() {
    const s = data.settings;
    const theme = s.theme || 'system';
    return `<header class="screen-head"><h1 class="title1">Settings</h1></header>
      <p class="eyebrow section-title" style="margin-top:8px">Privacy</p>
      <div class="group">
        <button class="row" type="button" data-act="pin-toggle" role="switch" aria-checked="${!!data.pin}"><span class="emoji" aria-hidden="true">🔐</span><span class="lbl">PIN lock</span><span class="switch" aria-checked="${!!data.pin}"></span></button>
        ${data.pin ? '<button class="row" type="button" data-act="pin-change"><span class="lbl">Change PIN</span><span class="chev">›</span></button>' : ''}
        ${data.pin && (ui.bioAvail || data.bio) ? `<button class="row" type="button" data-act="bio-toggle" role="switch" aria-checked="${!!data.bio}"><span class="lbl">Fingerprint or face unlock</span><span class="switch" aria-checked="${!!data.bio}"></span></button>` : ''}
      </div>
      <p class="footnote">Hides the app behind a 6-digit PIN. It's a curtain, not a vault.${data.pin && (ui.bioAvail || data.bio) ? ' Fingerprint or face uses your phone\'s own screen lock; the PIN always works too.' : ''}</p>

      <p class="eyebrow section-title">Pregnancy mode</p>
      <div class="group">
        <button class="row" type="button" data-act="preg-toggle" role="switch" aria-checked="${!!activePregnancy()}"><span class="emoji" aria-hidden="true">🤰</span><span class="lbl">She's pregnant</span><span class="switch" aria-checked="${!!activePregnancy()}"></span></button>
        ${data.pregnancies.slice().reverse().map((r) => {
          const i = data.pregnancies.indexOf(r);
          const days = diffDays(r.end || today(), r.start) + 1;
          return `<div class="row preg-rec"><span class="lbl">${esc(fmtDM(r.start))} – ${r.end ? esc(fmtDM(r.end)) : 'now'}<span class="val" style="margin-left:8px">${plural(days, 'day')}</span></span>
            <button class="btn-text danger" type="button" data-act="preg-delete" data-i="${i}">Delete</button></div>`;
        }).join('')}
      </div>
      <p class="footnote">Pauses period predictions and "missed period" warnings from the day you turn it on. Turn it off when it's over: predictions restart from her first period after that. Only the dates in between are affected. Switched it on just to see? Delete the record.</p>

      <p class="eyebrow section-title">Appearance</p>
      <div class="seg" role="radiogroup" aria-label="Theme">
        ${['system', 'light', 'dark'].map((th) => `<button type="button" role="radio" aria-checked="${theme === th}" data-act="theme" data-theme-val="${th}">${th[0].toUpperCase() + th.slice(1)}</button>`).join('')}
      </div>

      <p class="eyebrow section-title">Your data</p>
      <div class="group">
        <button class="row" type="button" data-act="export"><span class="emoji" aria-hidden="true">⬇️</span><span class="lbl">Export backup</span><span class="chev">›</span></button>
        <button class="row" type="button" data-act="import"><span class="emoji" aria-hidden="true">⬆️</span><span class="lbl">Import backup</span><span class="chev">›</span></button>
      </div>
      <p class="footnote">Lives only on this phone. Export now and then so a lost phone isn't a lost history.</p>
      <input type="file" id="import-file" accept="application/json,.json" hidden>

      <p class="eyebrow section-title">About</p>
      <div class="group">
        <button class="row" type="button" data-act="how"><span class="lbl">How predictions work</span><span class="chev">›</span></button>
        <button class="row" type="button" data-act="dots-help"><span class="lbl">What the dots mean</span><span class="chev">›</span></button>
        <button class="row" type="button" data-act="install-how"><span class="lbl">Add to Home Screen</span><span class="chev">›</span></button>
        <div class="row"><span class="lbl">Version</span><span class="val">1.0.0</span></div>
      </div>
      <p class="footnote">Not medical advice. Not contraception. Every woman is different: she's the expert.</p>

      <div class="group danger-group" style="margin-top:24px"><button class="row" type="button" data-act="erase">Erase all data</button></div>`;
  }

  function activePregnancy() { return data.pregnancies.find((r) => !r.end) || null; }
  const snapshotPregs = () => JSON.parse(JSON.stringify(data.pregnancies));
  function restorePregs(b) { data.pregnancies = b; S.save(data); render('keep'); }

  function applyTheme() {
    const th = data.settings.theme || 'system';
    if (th === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', th);
  }

  async function doExport() {
    const json = S.exportJSON(data);
    const name = `watchout-backup-${today()}.json`;
    const blob = new Blob([json], { type: 'application/json' });
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
        await navigator.share({ files: [file], title: 'WATCHOUT! backup' });
        toast('Backup ready. Keep it somewhere safe.');
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Backup downloaded.');
  }

  function doImport(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let parsed;
      try { parsed = JSON.parse(reader.result); if (!parsed || !parsed.logs) throw new Error(); }
      catch (e) { toast('That\'s not a WATCHOUT! backup.'); return; }
      const preview = S.normalise(parsed);
      const a = E.analyse(preview, today());
      const keys = Object.keys(preview.logs).sort();
      const last = keys.length ? fmt(keys[keys.length - 1], { day: 'numeric', month: 'short', year: 'numeric' }) : 'none';
      confirmDialog({
        title: 'Replace everything with this backup?',
        message: `${plural(a.periods.length, 'period')} logged, last entry ${last}. What's on this phone now will be replaced.`,
        confirm: 'Replace', danger: true,
        onConfirm: () => {
          try { data = S.importJSON(data, reader.result); applyTheme(); recompute(); render(); toast('Backup restored.'); }
          catch (e) { toast('That\'s not a WATCHOUT! backup.'); }
        },
      });
    };
    reader.readAsText(file);
  }

  // ======================================================================
  //  INFO SHEETS
  // ======================================================================
  function infoSheet(title, html) { openSheet({ title, body: () => `<div class="prose">${html}</div>` }); }
  const HOW_HTML = `<p>I average the gaps between her period starts, with recent cycles counting more, and add a range based on how much they vary. With little data I lean on a typical 28-day cycle.</p>
    <p>Phases are worked back from the next period: ovulation is about 14 days before it. As you log her mood, the phases shift to match when she's actually at her best and when the grumpy days start. After about 6 cycles of mood logs, the timing is fully hers.</p>
    <p>Gaps that look like a missed entry, or that are far too short or long, are left out of the averages and flagged.</p>
    <p>The more starts you log, the tighter it gets. It's a forecast, not a promise, and never use it as contraception.</p>`;
  const DOTS_HTML = `<p>${dots(3)} <b>Strong</b>: consistent in research and very commonly reported.</p>
    <p>${dots(2)} <b>Moderate</b>: shown in some studies, or commonly reported.</p>
    <p>${dots(1)} <b>Weak</b>: small or mixed evidence. Many women won't notice it.</p>
    <p>Every woman is different. After 3 cycles of mood logs, "Her pattern" shows what you've actually logged.</p>`;
  const INSTALL_HTML = `<h3>iPhone (Safari)</h3><ol><li>Tap the Share button (square with an arrow).</li><li>Scroll and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li></ol>
    <h3>Android (Chrome)</h3><ol><li>Tap the <b>⋮</b> menu.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>
    <p>It then opens full screen with its own icon and works offline. Your data stays in that browser on this phone.</p>`;

  // ======================================================================
  //  PIN
  // ======================================================================
  function keypadHTML(withForgot) {
    const k = (n) => `<button type="button" class="key" data-key="${n}">${n}</button>`;
    return `<div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k).join('')}
      ${withForgot ? '<button type="button" class="key plain" data-forgot>Forgot?</button>' : '<span></span>'}${k(0)}
      <button type="button" class="key plain" data-key="del" aria-label="Delete">${IC.back}</button></div>`;
  }
  function wireKeypad(root, onInput) {
    let pin = '', busy = false;
    const dotsEl = root.querySelector('.pin-dots');
    const paint = () => dotsEl.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
    const press = (k) => {
      if (root.dataset.disabled === '1' || busy) return;
      dotsEl.classList.remove('err');
      if (k === 'del') pin = pin.slice(0, -1);
      else if (pin.length < 6) pin += k;
      vib(8); paint();
      if (pin.length === 6) {
        const v = pin; busy = true;
        setTimeout(async () => { try { await onInput(v, () => { pin = ''; paint(); }); } finally { busy = false; } }, 120);
      }
    };
    root.querySelectorAll('[data-key]').forEach((b) => {
      b.onclick = () => press(b.dataset.key);
      if (b.dataset.key === 'del') {
        let t;
        b.addEventListener('pointerdown', () => { t = setTimeout(() => { pin = ''; paint(); }, 600); });
        b.addEventListener('pointerup', () => clearTimeout(t));
      }
    });
    const onKey = (e) => {
      if (!document.contains(root)) { document.removeEventListener('keydown', onKey); return; }
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
    };
    document.addEventListener('keydown', onKey);
    return { reset: () => { pin = ''; paint(); } };
  }
  function pinError(root, msg) {
    const d = root.querySelector('.pin-dots');
    d.classList.add('err');
    if (!reducedMotion()) { d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); }
    vib([30, 40, 30]);
    root.querySelector('.pin-msg').textContent = msg;
  }
  const pinDots = '<div class="pin-dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>';

  let lockFails = 0;
  function showLock(onUnlock) {
    ui.locked = true;
    closeAllSheets();
    const lock = document.createElement('div');
    lock.className = 'lock';
    lock.setAttribute('role', 'dialog');
    lock.setAttribute('aria-label', 'Locked');
    lock.innerHTML = `<div style="text-align:center;color:var(--text-1)">${IC.mark.replace('width="18" height="18"', 'width="40" height="40"')}<div style="margin-top:8px">${wordmark()}</div></div>
      <h1 class="title2" style="margin-top:28px">Enter your PIN</h1>${pinDots}<p class="pin-msg" aria-live="assertive"></p>
      ${data.bio ? `<button class="btn-text bio-btn" type="button" data-bio>${IC.finger}<span>Use fingerprint or face</span></button>` : ''}
      <div class="spacer"></div>${keypadHTML(true)}`;
    document.body.append(lock);
    app.setAttribute('aria-hidden', 'true');
    tabbar.hidden = true;
    app.innerHTML = '';
    const unlock = () => { lockFails = 0; ui.locked = false; lock.remove(); app.removeAttribute('aria-hidden'); onUnlock && onUnlock(); };
    const bioBtn = lock.querySelector('[data-bio]');
    let bioBusy = false;
    const tryBio = async () => {
      if (!data.bio || bioBusy || !document.contains(lock)) return;
      bioBusy = true;
      try { if (await window.Bio.verify(data.bio)) { vib(15); unlock(); return; } lock.querySelector('.pin-msg').textContent = 'Didn\'t work. Use your PIN.'; }
      catch (e) { /* cancelled or not allowed: the PIN is right there */ }
      finally { bioBusy = false; }
    };
    if (bioBtn) { bioBtn.onclick = tryBio; setTimeout(tryBio, 350); }
    const kp = wireKeypad(lock, async (pin, reset) => {
      if (await S.checkPin(data, pin)) {
        unlock();
      } else {
        lockFails++; reset();
        if (lockFails >= 5) {
          lock.dataset.disabled = '1';
          let s = 30;
          const tick = () => {
            lock.querySelector('.pin-msg').textContent = `Too many tries. Breathe. Try again in 0:${String(s).padStart(2, '0')}`;
            if (s-- <= 0) { lock.dataset.disabled = '0'; lockFails = 0; lock.querySelector('.pin-msg').textContent = ''; return; }
            setTimeout(tick, 1000);
          };
          pinError(lock, ''); tick();
        } else pinError(lock, 'Nope. Try again.');
      }
    });
    lock.querySelector('[data-forgot]').onclick = () => confirmDialog({
      title: 'Forgot your PIN?', message: 'There\'s no account and no server, so there\'s no reset. The only way in is to erase all data on this phone.',
      confirm: 'Hold to erase and start over', hold: true,
      onConfirm: () => { S.wipe(); data = S.load(); lock.remove(); ui.locked = false; app.removeAttribute('aria-hidden'); applyTheme(); boot(); toast('All clear. Fresh start.'); },
    });
    void kp;
  }

  function openPinSetup(onDone, mode = 'set') {
    // mode: 'set' | 'change' | 'remove'
    let step = mode === 'set' ? 'new' : 'current';
    let first = '';
    const titles = { current: 'Enter your current PIN', new: 'Choose a 6-digit PIN', confirm: 'Type it again' };
    const entry = openSheet({
      title: mode === 'remove' ? 'Turn off PIN' : mode === 'change' ? 'Change PIN' : 'Set a PIN',
      tall: false,
      body: () => `<div class="keypad-wrap"><p class="headline" id="pin-step" style="margin:0">${titles[step]}</p>${pinDots}<p class="pin-msg" aria-live="assertive"></p>${keypadHTML(false)}</div>`,
      mount: (sheet) => {
        const root = sheet.querySelector('.keypad-wrap');
        const setStep = (s, msg = '') => { step = s; root.querySelector('#pin-step').textContent = titles[s]; root.querySelector('.pin-msg').textContent = msg; };
        wireKeypad(root, async (pin, reset) => {
          if (step === 'current') {
            if (await S.checkPin(data, pin)) {
              reset();
              if (mode === 'remove') { await S.setPin(data, null); history.back(); toast('PIN removed.'); onDone && onDone(); }
              else setStep('new');
            } else { reset(); pinError(root, 'Nope. Try again.'); }
          } else if (step === 'new') { first = pin; reset(); setStep('confirm'); }
          else if (pin === first) {
            await S.setPin(data, pin); history.back(); setTimeout(() => toast('PIN set. Fort Knox.'), 280); onDone && onDone();
          } else { reset(); first = ''; setStep('new'); pinError(root, 'Those didn\'t match. One more time.'); }
        });
      },
    });
    void entry;
  }

  // ======================================================================
  //  ONBOARDING
  // ======================================================================
  function renderOnboarding() {
    tabbar.hidden = true;
    const s = ui.onbStep;
    const prog = `<div class="onb-dots" aria-label="Step ${s + 1} of 3">${[0, 1, 2].map((i) => `<i class="${i === s ? 'on' : ''}"></i>`).join('')}</div>`;
    let body = '';
    if (s === 0) {
      body = `<div class="grow">
        <div class="center" style="margin-top:8px">${demoRing(160)}</div>
        <div class="center" style="margin-top:16px">${wordmark(true)}</div>
        <p class="sub center" style="margin:4px 0 0">A cycle tracker for brave gentlemen.</p>
        <div class="feat">
          <div><span class="emoji">🗓</span><span>Know what day of her cycle it is</span></div>
          <div><span class="emoji">🔮</span><span>See her next period coming</span></div>
          <div><span class="emoji">🧭</span><span>Read the mood forecast and playbook</span></div>
        </div>
        <p class="foot">🔒 Private. Everything stays on this phone. No account. No cloud.</p>
      </div>
      <div class="actions"><button class="btn btn-primary" type="button" data-act="onb-next">Let's go</button>
        <button class="btn-text center" type="button" data-act="onb-skip">Skip setup</button></div>`;
    } else if (s === 1) {
      if (!ui.onbMonth) ui.onbMonth = monthOf(today());
      const starts = A.periods.length;
      const chip = starts === 0 ? 'No starts yet' : starts === 1 ? '1 start added' : `${starts} starts added${starts >= 3 ? ' – nice' : ''}`;
      body = `<div class="grow">
        <h1 class="title2">When did her last period start?</h1>
        <p class="sub" style="margin:4px 0 0">Tap the first day. Add older ones too: more data, sharper guesses.</p>
        <div class="mini-cal">${miniCal(ui.onbMonth)}</div>
        <div class="onb-nav">
          <button class="icon-btn" type="button" data-act="onb-month" data-d="-1" aria-label="Previous month">${IC.left}</button>
          <span class="count-chip" aria-live="polite">${chip}</span>
          <button class="icon-btn" type="button" data-act="onb-month" data-d="1" aria-label="Next month" ${ui.onbMonth >= monthOf(today()) ? 'disabled' : ''}>${IC.right}</button>
        </div>
      </div>
      <div class="actions"><button class="btn btn-primary" type="button" data-act="onb-next" ${starts ? '' : 'disabled'}>Next</button>
        <button class="btn-text center" type="button" data-act="onb-next-skip">I'll add it later</button></div>`;
    } else {
      body = `<div class="grow center" style="justify-content:center">
        <span class="emoji" style="font-size:48px">🔐</span>
        <h1 class="title2" style="margin-top:12px">Lock it up?</h1>
        <p class="sub" style="margin:8px auto 0;max-width:300px">Add a 6-digit PIN so nobody stumbles into her cycle data. You can change this later.</p>
      </div>
      <div class="actions"><button class="btn btn-primary" type="button" data-act="onb-pin">Set a PIN</button>
        <button class="btn-text center" type="button" data-act="onb-finish">Not now</button></div>`;
    }
    return `<div class="onb">${prog}${body}</div>`;
  }

  function miniCal(ym) {
    const t = today();
    const [y, m] = ym.split('-').map(Number);
    const daysIn = new Date(y, m, 0).getDate();
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const starts = new Set(A.periods.map((p) => p.start));
    let html = `<div class="mini-cal-title">${esc(fmtMonth(ym))}</div><div class="cal-grid">`;
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((w) => { html += `<div class="cal-wd" aria-hidden="true">${w}</div>`; });
    for (let i = 0; i < lead; i++) html += '<div class="cal-cell blank"></div>';
    for (let d = 1; d <= daysIn; d++) {
      const iso = `${ym}-${String(d).padStart(2, '0')}`;
      const fut = iso > t;
      const on = starts.has(iso);
      html += `<button type="button" class="cal-cell${on ? ' period' : ''}${iso === t ? ' today' : ''}${fut ? ' future' : ''}" data-act="onb-day" data-date="${iso}" ${fut ? 'disabled' : ''} aria-pressed="${on}" aria-label="${esc(fmtLong(iso))}${on ? ', period start' : ''}"><span class="disc">${d}</span></button>`;
    }
    return html + '</div>';
  }

  function demoRing(size) {
    const lay = E.phaseLayout(28, 5);
    let out = '';
    for (const p of E.PHASES) {
      const [a, b] = lay[p];
      out += `<path d="${arcPath(R, (a - 1) / 28 * 360 + 1.5, b / 28 * 360 - 1.5)}" fill="none" stroke="var(--ph-${p})" stroke-width="${SW}"/>`;
    }
    const [mx, my] = polar(R, 24.5 / 28 * 360);
    out += `<circle cx="${mx}" cy="${my}" r="15" fill="var(--surface)" stroke="var(--ph-watchout)" stroke-width="5"/><circle cx="${mx}" cy="${my}" r="4" fill="var(--ph-watchout)"/>`;
    return `<svg viewBox="0 0 300 300" width="${size}" height="${size}" aria-hidden="true" style="overflow:visible">${out}</svg>`;
  }

  function finishOnboarding() {
    data.onboarded = true; persist();
    ui.tab = 'today';
    render();
  }

  // ======================================================================
  //  RENDER + TABS
  // ======================================================================
  const TABS = [['today', 'Today'], ['guide', 'Guide'], ['calendar', 'Calendar'], ['insights', 'Insights'], ['settings', 'Settings']];
  function renderTabbar() {
    tabbar.hidden = false;
    tabbar.innerHTML = `<div class="tabbar-inner" role="tablist">${TABS.map(([id, label]) => `<button class="tab" type="button" role="tab" aria-selected="${ui.tab === id}" data-tab="${id}"><span class="ic">${IC[id]}</span><span>${label}</span></button>`).join('')}</div>`;
  }

  function render(dir) {
    if (ui.locked) return;
    recompute();
    if (!data.onboarded) { app.innerHTML = renderOnboarding(); return; }
    let html;
    if (ui.tab === 'today') html = renderToday();
    else if (ui.tab === 'calendar') html = renderCalendar(typeof dir === 'number' ? dir : 0);
    else if (ui.tab === 'insights') html = renderInsights();
    else if (ui.tab === 'guide') html = renderGuide();
    else html = renderSettings();
    const keepScroll = typeof dir === 'number' || dir === 'keep' || dir === 'keep-top';
    const y = window.scrollY;
    app.innerHTML = `<main class="screen" data-screen="${ui.tab}" ${keepScroll ? 'style="animation:none"' : ''}>${html}</main>`;
    renderTabbar();
    if (ui.tab === 'today') afterToday();
    if (ui.tab === 'calendar') afterCalendar();
    if (ui.tab === 'guide') afterGuide();
    if (ui.tab === 'settings') {
      const f = document.getElementById('import-file');
      if (f) f.onchange = () => { if (f.files[0]) doImport(f.files[0]); f.value = ''; };
    }
    if (dir === 'keep-top') window.scrollTo(0, 0);
    else if (keepScroll) window.scrollTo(0, y);
  }

  function switchTab(id, opts) {
    if (id === 'guide') ui.guidePhase = (opts && opts.phase) || null;
    if (ui.tab === id) { if (id === 'guide') { render(); window.scrollTo(0, 0); } return; }
    ui.tab = id; vib(8);
    if (id !== 'calendar') ui.calBanner = false;
    history.replaceState(history.state, '', '#' + id);
    render();
    window.scrollTo(0, 0);
  }

  // ======================================================================
  //  ACTIONS (delegated)
  // ======================================================================
  const actions = {
    'log': (el) => openLogSheet(el.dataset.date),
    'phase': (el) => switchTab('guide', { phase: el.dataset.phase }),
    'add-first': () => { ui.calBanner = true; ui.calMonth = monthOf(today()); switchTab('calendar'); },
    'due-yes': () => {
      const t = today();
      const before = data.logs[t] ? JSON.parse(JSON.stringify(data.logs[t])) : null;
      const e = before ? JSON.parse(JSON.stringify(before)) : { flow: null, mood: null, symptoms: [], source: 'guess' };
      e.flow = 'unknown';
      S.setLog(data, t, e); vib(15); render();
      toast('Logged. Hot water bottle o\'clock.', { undo: () => { S.setLog(data, t, before || {}); render(); } });
    },
    'period-ended': () => {
      const t = today();
      const before = data.logs[t] ? JSON.parse(JSON.stringify(data.logs[t])) : null;
      const e = before ? JSON.parse(JSON.stringify(before)) : { flow: null, mood: null, symptoms: [], source: 'guess' };
      e.flow = 'end';
      S.setLog(data, t, e); vib(15); render();
      toast('Last day logged. If it comes back, just log it.', { undo: () => { S.setLog(data, t, before || {}); render(); } });
    },
    'period-on': () => { localStorage.setItem('watchout.endSnooze', today()); vib(8); render(); },
    'due-no': () => { localStorage.setItem(LS.snooze, today()); render(); },
    'lock-now': () => showLock(() => render()),
    'install-how': () => infoSheet('Add to Home Screen', INSTALL_HTML),
    'install-dismiss': () => { ui.hintShown = 'dismissed'; localStorage.setItem(LS.hint, '3'); render('keep'); },
    'dots-help': () => infoSheet('What the dots mean', DOTS_HTML),
    'how': () => infoSheet('How predictions work', HOW_HTML),
    'cal-prev': () => changeMonth(-1),
    'cal-next': () => changeMonth(1),
    'cal-today': () => { const cur = ui.calMonth, t = monthOf(today()); ui.calMonth = t; render(t > cur ? 1 : -1); },
    'goto-month': (el) => { ui.calMonth = monthOf(el.dataset.date); switchTab('calendar'); },
    'cycle-note': (el) => {
      const start = el.dataset.start, note = el.dataset.note;
      const before = data.cycleNotes[start] || null;
      const ackBefore = data.ack.slice();
      data.cycleNotes[start] = note;
      data.ack = data.ack.filter((x) => x !== `missed:${start}`);
      S.save(data); vib(15); render('keep');
      toast(note === 'missed' ? 'Got it. That gap stays out of the maths.' : 'Got it. Counted as a real, longer cycle.', { undo: () => {
        if (before) data.cycleNotes[start] = before; else delete data.cycleNotes[start];
        data.ack = ackBefore; S.save(data); render('keep');
      } });
    },
    'preg-toggle': () => {
      const act = activePregnancy();
      const t = today();
      if (!act) {
        confirmDialog({
          title: 'Turn on pregnancy mode?', danger: false, confirm: 'She\'s pregnant',
          message: 'From today, period predictions, late warnings and the pregnancy chance pause. Everything before today stays exactly as it is. Turn it off any time.',
          onConfirm: () => {
            const b = snapshotPregs();
            const lastRec = data.pregnancies[data.pregnancies.length - 1];
            if (lastRec && lastRec.end && lastRec.end >= addDays(t, -1)) lastRec.end = null; // switched off and on again: same stretch
            else data.pregnancies.push({ start: t, end: null });
            S.save(data); vib(15); render('keep');
            toast('Congratulations! Pregnancy mode on.', { undo: () => restorePregs(b) });
          },
        });
        return;
      }
      const days = diffDays(t, act.start) + 1;
      confirmDialog({
        title: 'Turn off pregnancy mode?', danger: false, confirm: 'Turn off',
        message: `It's been on for ${plural(days, 'day')} and stays on record. Predictions restart once you log her first period after today.`,
        extra: '<button type="button" class="btn-text center danger" data-dlg-extra style="margin:-8px auto 8px">Turned it on by mistake? Delete it</button>',
        onExtra: () => {
          const b = snapshotPregs();
          data.pregnancies = data.pregnancies.filter((r) => r !== act);
          S.save(data); render('keep');
          toast('Deleted. As if it never happened.', { undo: () => restorePregs(b) });
        },
        onConfirm: () => {
          const b = snapshotPregs();
          act.end = t;
          S.save(data); vib(15); render('keep');
          toast('Pregnancy mode off. Log her period when it returns.', { undo: () => restorePregs(b) });
        },
      });
    },
    'preg-delete': (el) => {
      const i = +el.dataset.i, r = data.pregnancies[i];
      if (!r) return;
      confirmDialog({
        title: 'Delete this record?', confirm: 'Delete',
        message: `${fmtDM(r.start)} – ${r.end ? fmtDM(r.end) : 'now'}. Those dates go back to normal cycle tracking, as if pregnancy mode was never on.`,
        onConfirm: () => {
          const b = snapshotPregs();
          data.pregnancies.splice(i, 1);
          S.save(data); render('keep');
          toast('Record deleted.', { undo: () => restorePregs(b) });
        },
      });
    },
    'more-warnings': () => { ui.showAllWarnings = true; render('keep'); },
    'all-history': () => { ui.showAllHistory = true; render('keep'); },
    'pin-toggle': () => data.pin ? openPinSetup(() => render('keep'), 'remove') : openPinSetup(() => render('keep'), 'set'),
    'pin-change': () => openPinSetup(() => render('keep'), 'change'),
    'bio-toggle': async () => {
      if (data.bio) { data.bio = null; S.save(data); render('keep'); toast('Fingerprint and face unlock off.'); return; }
      try {
        data.bio = await window.Bio.register();
        // prove it works before relying on it
        if (!(await window.Bio.verify(data.bio))) throw new Error('verify failed');
        S.save(data); vib(15); render('keep'); toast('Done. Your finger or face is the key now.');
      } catch (e) {
        data.bio = null; S.save(data); render('keep');
        if (!e || e.name !== 'NotAllowedError') toast('Couldn\'t set that up on this phone. Your PIN still works.');
      }
    },
    'theme': (el) => { data.settings.theme = el.dataset.themeVal; persist(); applyTheme(); render('keep'); },
    'export': () => doExport(),
    'import': () => document.getElementById('import-file').click(),
    'erase': () => confirmDialog({
      title: 'Erase everything?', message: 'All her cycles, moods and settings on this phone will be gone. This can\'t be undone.',
      confirm: 'Hold to erase everything', hold: true,
      extra: '<button type="button" class="btn-text center" data-dlg-extra style="margin:-8px auto 8px">Export a backup first</button>',
      onConfirm: () => { S.wipe(); data = S.load(); applyTheme(); ui.onbStep = 0; ui.tab = 'today'; render(); toast('All clear. Fresh start.'); },
    }),
    // onboarding
    'onb-next': () => { ui.onbStep++; render(); window.scrollTo(0, 0); },
    'onb-next-skip': () => { ui.onbStep = 2; render(); },
    'onb-skip': () => finishOnboarding(),
    'onb-finish': () => finishOnboarding(),
    'onb-pin': () => openPinSetup(() => finishOnboarding(), 'set'),
    'onb-month': (el) => { const n = shiftMonth(ui.onbMonth, +el.dataset.d); if (n <= monthOf(today())) { ui.onbMonth = n; render(); } },
    'onb-day': (el) => {
      const iso = el.dataset.date;
      const e = data.logs[iso] ? JSON.parse(JSON.stringify(data.logs[iso])) : { flow: null, mood: null, symptoms: [], source: 'guess' };
      const isStart = A.periods.some((p) => p.start === iso);
      e.flow = isStart ? null : 'unknown';
      S.setLog(data, iso, e); vib(8); render();
    },
  };

  document.addEventListener('click', (ev) => {
    if (suppressClick) { ev.preventDefault(); ev.stopPropagation(); return; }
    const tab = ev.target.closest('[data-tab]');
    if (tab) { switchTab(tab.dataset.tab); return; }
    const day = ev.target.closest('[data-day]');
    if (day && app.contains(day)) {
      const iso = day.dataset.day;
      if (iso > today()) {
        const info = E.dayInfo(iso, A);
        toast(`Can't log the future. Yet. 🔮${info.phase ? ` Predicted: ${phaseEmoji(info.phase)} ${phaseName(info.phase)}` : ''}`);
      } else {
        const preset = ui.calBanner && !A.hasData ? { flow: 'unknown' } : null;
        openLogSheet(iso, preset);
      }
      return;
    }
    const el = ev.target.closest('[data-act]');
    if (el && actions[el.dataset.act] && !el.disabled) actions[el.dataset.act](el, ev);
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (document.querySelector('.dialog.show')) history.back();
      else if (sheetStack.length) requestClose(sheetStack[sheetStack.length - 1]);
    }
  });

  // Lock again after being hidden for 60 s; cover content before the app-switcher snapshot
  document.addEventListener('visibilitychange', () => {
    if (!data.pin) return;
    if (document.hidden) ui.hiddenAt = Date.now();
    else if (ui.hiddenAt && Date.now() - ui.hiddenAt >= 60000 && !ui.locked) showLock(() => render());
  });

  // Re-render when the date changes (app left open overnight)
  let lastDay = today();
  setInterval(() => { if (today() !== lastDay && !ui.locked) { lastDay = today(); if (!sheetStack.length) render('keep'); } }, 60000);

  // ======================================================================
  //  FIT TO SCREEN
  //  Some phone browsers (e.g. Edge / Samsung Internet with "desktop site"
  //  on) ignore the viewport tag and lay pages out ~980 px wide, so the
  //  app looks tiny. Detect that and zoom the app back to phone size.
  // ======================================================================
  let fitted = null;
  function viewSize() { return fitted || { w: innerWidth, h: innerHeight }; }
  function fitToScreen() {
    const root = document.documentElement;
    root.style.zoom = '';
    root.style.removeProperty('--app-h');
    root.style.removeProperty('--ring');
    fitted = null;
    const touch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
    const landscape = innerWidth > innerHeight;
    const sw = landscape === (screen.width > screen.height) ? screen.width : screen.height;
    const ratio = innerWidth / sw;
    if (touch && sw && sw < 600 && ratio > 1.3) {
      const h = innerHeight / ratio;
      fitted = { w: sw, h };
      root.style.zoom = String(ratio);
      root.style.setProperty('--app-h', h + 'px');
      root.style.setProperty('--ring', Math.round(Math.max(208, Math.min(sw * 0.68, h * 0.36, 300))) + 'px');
    }
  }
  fitToScreen();
  let fitTimer = null;
  addEventListener('resize', () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(() => {
      const before = fitted ? fitted.w : 0;
      fitToScreen();
      if ((fitted ? fitted.w : 0) !== before && !ui.locked && data.onboarded) render('keep');
    }, 150);
  });

  // ======================================================================
  //  BOOT
  // ======================================================================
  function boot() {
    applyTheme();
    if (window.Bio) window.Bio.available().then((v) => { ui.bioAvail = v; if (ui.tab === 'settings' && !ui.locked && data.onboarded) render('keep'); });
    recompute();
    const hash = location.hash.slice(1);
    if (TABS.some(([id]) => id === hash)) ui.tab = hash;
    history.replaceState({ root: 1 }, '', location.pathname + location.search + (ui.tab !== 'today' ? '#' + ui.tab : ''));
    if (data.pin) showLock(() => render());
    else render();
  }
  boot();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  // test hook
  window.__watchout = { get data() { return data; }, get analysis() { return A; }, render };
})();
