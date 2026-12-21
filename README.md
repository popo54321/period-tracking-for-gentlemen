# WATCHOUT!

A private cycle tracker for brave gentlemen.

WATCHOUT! helps you keep track of your partner's cycle: what day it is, which phase she's in, when her next period is likely, and what that usually means for her mood, energy, appetite and patience. Each phase comes with a short "do / don't" playbook.

**Open the app:** https://popo54321.github.io/period-tracking-for-gentlemen/

## Install it on your phone

**iPhone (Safari):** open the link → tap Share (square with arrow) → **Add to Home Screen** → **Add**.

**Android (Chrome):** open the link → tap **⋮** → **Install app** (or **Add to Home screen**).

It then opens full screen with its own icon and works offline.

## Privacy

- Everything is stored only in your phone's browser. No account, no server, no cloud.
- You can send the link to friends: each phone keeps its own data.
- Optional 6-digit PIN lock, plus fingerprint or face unlock on phones that support it (it uses the phone's own screen lock). It's a privacy curtain, not encryption.
- Use **Settings → Export backup** now and then. If you clear your browser data or change phones, the backup is the only way to get your history back.

## What it does

- **Today:** a ring showing the cycle day and phase, a mood outlook, what's coming up, and a rough pregnancy-chance estimate.
- **Guide tab:** 18 categories per phase (mood, patience, sex, appetite, self-worth, impulse, openness to plans, spending, conflict, sleep and more). Each one is labelled with how strong the evidence is.
- **Daily log:** period: No / Period / Last day / Spotting (if it comes back after "Last day", it counts as the same period), her mood (pick as many of the 9 faces as fit), symptoms, and whether it's your guess or she told you. Works for any past day.
- **Calendar:** colour-coded phases, logged and predicted periods, and estimated ovulation. Long-press a past day to add a period start quickly.
- **Insights:** next 3 periods with date ranges, how confident the app is, warnings for missed entries or irregular cycles, her stats, and her personal mood pattern. For an odd gap you can say "I forgot to log a period" (left out of the maths) or "Her cycle really was that long" (counted).
- **Pregnancy mode (Settings):** pauses predictions, late warnings and the pregnancy chance from the day it's switched on. Earlier data is never changed. When it's switched off, predictions restart from her first period after that. Every stretch is kept on record, and any record can be deleted (for example if it was switched on just to try it).

## How the predictions work

- **Next period:** the average gap between period starts, with recent cycles counting more. With little data it leans on a 28-day default. The range of likely dates is wider when her cycles vary more.
- **Odd gaps:** gaps that look like a missed entry, or are far too short or long, are left out of the averages and flagged until you say what happened. Stretches in pregnancy mode are always left out.
- **Phases:** worked back from the next period, with ovulation about 14 days before it. As you log her mood, the phase timing shifts towards her real pattern. Her logs take over completely after about 6 cycles.
- **Pregnancy chance:** based on published data on the chance of conception from unprotected sex on each day around ovulation, widened to allow for an uncertain ovulation date.

**Not medical advice, not a contraception guide.**

## For developers

Plain HTML, CSS and JavaScript. There's no build step and no dependencies to install.

```
index.html          page shell
css/app.css         shared styles (tokens from docs/design-spec.md)
css/edition.css     WATCHOUT!'s colours, the PIN lock and Snack radar
js/main.js          starts the app with this edition
js/core/            cycle maths and storage, with no screen code
js/ui/              small screen helpers: templates, sheets, dialogs, the ring
js/app/             screens, the log sheet and the app's actions
js/edition/         what makes this WATCHOUT!: wording, guide content and features
sw.js               offline copy (bump VERSION when files change)
tests/              run with: npm test
tools/              compare-shared-code.mjs checks the shared files match My Cycle's
docs/               phase guide and design spec
```

WATCHOUT! and [My Cycle](https://github.com/popo54321/period-tracking) run on the same code. `css/app.css`, `js/main.js`, `js/core`, `js/ui`, `js/app`, `tests` and `tools` must stay identical in both repos. Each app differs only in `index.html`, the manifest, `sw.js`, `css/edition.css`, `js/edition`, its icons and its docs. After changing a shared file, copy it to the other repo and run `node tools/compare-shared-code.mjs ../period-tracking`.

A feature in `js/edition/features` adds to the screens through named hooks (`todayCards`, `guideAfterAdvice`, `settingsSections` and others). Each part of the log sheet is a section listed in `js/edition/edition.js`.

To run it locally: `python3 -m http.server`, then open http://localhost:8000. The browser test in `tests/app.test.js` needs Playwright and is skipped without it.
