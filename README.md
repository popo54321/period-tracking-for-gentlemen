# WATCHOUT!

**A cycle tracker for her partner.** WATCHOUT! tells you which part of her cycle she's in, when her next period is likely, and what would help today.

Open it in the morning and you might see: day 20, PMS, period in about 7 days. Bring snacks and listen. Don't start arguments. The advice changes with each phase, and there's a handbook for harder moments, such as what to say on a bad day or what to do when her period is late. It also remembers her birthday, your anniversary and any other day you add.

Log her period and her mood when you notice it. After about three cycles of mood entries, the forecast is based on her and no longer on a typical cycle.

It's free and has no adverts and no account. It works offline, and what you log stays on your phone.

She has an app too: [My Cycle](https://github.com/popo54321/period-tracking), where she keeps her own log. If she agrees, she can send you a code, and the days she logs then show up in yours. Each app works without the other.

**Open the app:** https://popo54321.github.io/period-tracking-for-gentlemen/

## Install it on your phone

**iPhone (Safari):** open the link → tap Share (square with arrow) → **Add to Home Screen** → **Add**.

**Android app:** [download watchout.apk](https://github.com/popo54321/period-tracking-for-gentlemen/releases/latest/download/watchout.apk) and open it. Your phone asks whether your browser may install apps. Say yes just for this. New versions then arrive by themselves.

**Android without the download (Chrome):** open the link → tap **⋮** → **Install app** (or **Add to Home screen**).

It then opens full screen with its own icon and works offline.

The Android app can't see what the browser saved. To move your log, tap **Export backup** in the browser's Settings, then **Open a backup** on the app's first screen. A backup leaves the PIN out, so set it again.

## Privacy

- Your log is stored on your phone, in the browser or in the Android app. No account. Nothing you log is ever sent anywhere.
- **Link to her phone (Settings):** with a one-time code from her My Cycle, the days she logs arrive by themselves. It only receives. Her log travels locked through a small Cloudflare server that can't read it, and is deleted there once it arrives, or after 30 days. Everything she logs shows here: notes, pain, signs of heavy bleeding, energy, pill record, what helped and her answers about herself. **Insights → Everything she logged** lists it all. Her notes and details are deleted when he unlinks.
- The Android app goes online only to look for a newer version on GitHub, and to fetch her log if you link to her phone. It can reach nothing else.
- You can send the link to friends: each phone keeps its own data.
- Optional 6-digit PIN lock, plus fingerprint or face unlock on phones that support it (it uses the phone's own screen lock). It's a privacy curtain, not encryption.
- Use **Settings → Export backup** now and then. If you clear your browser data or change phones, the backup is the only way to get your history back.
- **One log with My Cycle:** if both apps are on one Android phone, both from the same browser or both as Android apps, they show and edit the same log. Days logged in My Cycle count as "She told me". Each app keeps its own settings. On iPhone, home-screen apps keep their data apart, so use a backup file there. My Cycle has no PIN.
- **Same dates as My Cycle:** both use the same calculation. If My Cycle is set up on this phone, its answers about hormonal birth control, irregular cycles and perimenopause are used here too. Without it, the app goes by your answer about her birth control.
- **Her My Cycle backup** can be imported in the same place. It replaces the log, marks every day "She told me", and leaves your settings alone. Her notes, pain details and any symptoms this app doesn't have are left out.

## Three kinds of day

- **My guess:** you logged it.
- **She told me:** you logged it after she told you.
- **🔒 She told me:** it came from her own phone. What she chose stays as it is. You can still add moods, symptoms and cravings, and a period if she didn't log one that day, as your guess or as something she told you.

A period you logged within 10 days of one she logged isn't counted, so one period never counts twice.

## What it does

- **Today:** a ring showing the cycle day and phase, a mood outlook with two dos and two don'ts, what's coming up (in PMS, when the good stretch is back), important days in the next 6 weeks, her cheat sheet on tough days, and a rough pregnancy-chance estimate.
- **Doubtful bleeds:** a day or two of bleeding within 3 weeks of the start of a period, or soon after a pregnancy, is set aside and Today asks whether it was her period.
- **Guide tab:** a playbook and date ideas for each phase, 18 categories per phase (mood, patience, sex, appetite, self-worth, impulse, openness to plans, spending, conflict, sleep and more), each labelled with how strong the evidence is, and a handbook near the top: what to say on a bad day, is it the cycle or is it me, pain help, warning signs worth raising, and late periods or pregnancy scares. Today links to that last page when her period is late.
- **Daily log:** period: No / Period / Last day (if it comes back after "Last day", it counts as the same period), her mood (pick as many of the 9 faces as fit), symptoms, and whether it's your guess or she told you. Works for any past day.
- **Calendar:** colour-coded phases, logged and predicted periods, and estimated ovulation. Long-press a past day to add a period start quickly. Tap a future day to see whether it's a good day for plans.
- **Insights:** next 3 periods with date ranges, how confident the app is, warnings for missed entries or irregular cycles, her stats, and her personal mood pattern. For an odd gap you can say "I forgot to log a period" (left out of the maths) or "Her cycle really was that long" (counted).
- **Her birth control (Settings, and asked once on Today):** on hormonal birth control the phases, ovulation and pregnancy chance are hidden, because bleeding can't show where she is in her cycle. With a copper coil only the pregnancy chance is. The Guide says which tips still apply.
- **Important days (marked with their emoji on the Calendar, added there or in Settings) and "Add to my calendar" (Settings):** birthdays, anniversaries, and days of your own with any emoji and name. The calendar file adds her next three PMS starts and periods, and reminders 6 weeks, 1 month, 2 weeks, 1 week and 3 days before every important day.
- **Her cheat sheet (Settings):** comfort food, favourite treat, what helps, what to avoid.
- **Pregnancy mode (Settings):** pauses predictions, late warnings and the pregnancy chance from the day it's switched on. Earlier data is never changed. When it's switched off, predictions restart from her first period after that. Every stretch is kept on record, and any record can be deleted (for example if it was switched on just to try it).

## How the predictions work

- **Next period:** the average gap between period starts, with recent cycles counting more. It leans on a typical cycle until there's enough logged. The range of likely dates is wider when her cycles vary more. If they jump around a lot, you see a range and no phases.
- **Late:** only shown once the likely range has passed. Before that, it's "due any day now".
- **Odd gaps:** gaps that look like a missed entry, or are far too short or long, are left out of the averages and flagged until you say what happened. Stretches in pregnancy mode are always left out.
- **Phases:** worked back from the next period, with ovulation about 14 days before it, or a day or two less in short cycles. As you log her mood, the PMS stretch shifts towards when her tough days really start. Mood never moves ovulation, because mood can't show when she ovulates.
- **Pregnancy chance:** based on published data on the chance of conception from unprotected sex on each day around ovulation, widened to allow for an uncertain ovulation date. It shows as unknown once her period is due.

**Not medical advice, not a contraception guide.**

## For developers

Plain HTML, CSS and JavaScript. There's no build step and no dependencies to install.

```
index.html          page shell
css/app.css         base styles (tokens from docs/design-spec.md)
css/edition.css     WATCHOUT!'s colours, the PIN lock and Snack radar
js/main.js          starts the app with this edition
js/core/            cycle maths and storage, with no screen code
js/ui/              small screen helpers: templates, sheets, dialogs, the ring
js/app/             screens, the log sheet and the app's actions
js/edition/         what makes this WATCHOUT!: wording, guide content and features
sw.js               offline copy (bump VERSION when files change)
tests/              run with: npm test
docs/               phase guide, science notes with sources, design spec
```

WATCHOUT! started from the same code as [My Cycle](https://github.com/popo54321/period-tracking), and the two are separate apps with different screens and wording. The calculation is the exception: the files listed in `tests/same-calculation.test.js` must be identical in both, and that test fails when one is changed on its own.

A feature in `js/edition/features` adds to the screens through named hooks (`todayCards`, `guideAfterAdvice`, `settingsSections` and others). Each part of the log sheet is a section listed in `js/edition/edition.js`.

To run it locally: `python3 -m http.server`, then open http://localhost:8000. The browser test in `tests/app.test.js` needs Playwright and its browser, and is skipped without them.
