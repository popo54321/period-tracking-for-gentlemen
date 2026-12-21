# WATCHOUT!

A private cycle tracker for brave gentlemen.

WATCHOUT! helps you keep track of your partner's cycle: what day it is, which phase she's in, when her next period is likely, and what that usually means for mood, energy and everything in between. Each tip comes with a short "do / don't" playbook.

**Open the app:** https://popo54321.github.io/period-tracking-for-gentlemen/

## Install it on your phone

**iPhone (Safari):** open the link → tap Share (square with arrow) → **Add to Home Screen** → **Add**.

**Android (Chrome):** open the link → tap **⋮** → **Install app** (or **Add to Home screen**).

It then opens full screen with its own icon and works offline.

## Private by design

- Everything is stored only in your phone's browser. No account, no server, no cloud.
- Sending the link to friends is safe: each phone has its own separate data.
- Optional 6-digit PIN lock, plus fingerprint or face unlock on phones that support it (it uses the phone's own screen lock). It's a privacy curtain, not encryption.
- Use **Settings → Export backup** now and then. If you clear your browser data or change phones, the backup is the only way to get your history back.

## What it does

- **Today:** a ring showing the cycle day and phase, a mood outlook, what's coming up, and a rough pregnancy-chance estimate.
- **Guide tab:** 18 categories per phase (mood, patience, sex, appetite, self-worth, impulse, openness to plans, spending, conflict, sleep and more). Each one is labelled with how strong the evidence is.
- **Daily log:** period: No / Period / Last day / Spotting (if it comes back after "Last day", it counts as the same period), her mood (one of 9 faces), symptoms, and whether it's your guess or she told you. Works for any past day.
- **Calendar:** colour-coded phases, logged and predicted periods, and estimated ovulation. Long-press a past day to add a period start quickly.
- **Insights:** next 3 periods with date ranges, how confident the app is, warnings for missed entries or irregular cycles, her stats, and her personal mood pattern. For an odd gap you can say "I forgot to log a period" (left out of the maths) or "Her cycle really was that long" (counted).
- **Pregnancy mode (Settings):** pauses predictions, late warnings and the pregnancy chance from the day it's switched on. Earlier data is never changed. When it's switched off, predictions restart from her first period after that. Every stretch is kept on record, and any record can be deleted (for example if it was switched on just to try it).

## How the predictions work

- **Next period:** the average gap between period starts, with recent cycles counting more. With little data it leans on a 28-day default. The range of likely dates is wider when her cycles vary more.
- **Odd gaps:** gaps that look like a missed entry, or are far too short or long, are left out of the averages and flagged until you say what happened. Stretches in pregnancy mode are always left out.
- **Phases:** worked back from the next period, with ovulation about 14 days before it. As you log her mood, the phase timing shifts towards her real pattern. Her logs take over completely after about 6 cycles.
- **Pregnancy chance:** based on published data on the chance of conception from unprotected sex on each day around ovulation, widened to allow for an uncertain ovulation date.

**Not medical advice. Not contraception.**

## For developers

Plain HTML, CSS and JavaScript. There's no build step and no dependencies.

```
index.html            app shell
css/app.css           styles (tokens from docs/design-spec.md)
js/engine.js          cycle maths: periods, predictions, phases, pattern learning
js/content.js         all phase text, moods, symptoms
js/store.js           localStorage, PIN hash, backup import/export
js/bio.js             fingerprint/face unlock (WebAuthn passkey, verified on the phone)
js/app.js             UI
sw.js                 offline cache (bump VERSION when files change)
docs/phase-guide.md   phase content with evidence levels
docs/design-spec.md   UX/UI specification
tests/engine.test.js  run with: node tests/engine.test.js
```

To run it locally: `python3 -m http.server`, then open http://localhost:8000.
