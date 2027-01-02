# Project report: WATCHOUT!

What was asked, decided, added, changed, removed and kept in this project, from the first day. **Update it in every pull request or push** (the rule is in `CLAUDE.md`). To catch up, read as far as "Complete log"; the log is for looking things up.

## What this project is

WATCHOUT! is a private cycle tracker for someone whose partner has periods. It shows the cycle day and phase, what may be coming, and simple dos and don'ts. It works offline as a web app on a phone. Logs stay in the phone's browser unless she shares them with her partner's WATCHOUT!. It isn't medical advice or contraception.

- **Live at:** https://popo54321.github.io/period-tracking-for-gentlemen/
- **Built with** plain HTML, CSS and JavaScript, with no build step. `README.md` explains the features, and `docs/science-notes.md` gives sources.
- **Sister app:** My Cycle (`period-tracking`), written for the person whose cycle it is.

*How to read this report: it was put together afterwards from commits, pull requests and project files. Most instructions were given in chats that aren't stored here, so a decision is marked "owner" only where the project says so.*

## Where it stands now

As of 2 January 2027:

- **Version:** 1.15.0, with an Android app that installs its own updates and can also link to her phone.
- **Unmerged work:** none. All pull requests were merged. Old branches remain, but their work is in `main`.
- **Tests:** 177 passed, including browser tests.
- **Known limits:**
  - No doctor has reviewed the app (`docs/science-notes.md`).
  - `docs/design-spec.md` describes the first version. The tabs, phase names, evidence labels and log options have changed since.
  - The PIN is a privacy curtain, not encryption (README).
  - On iPhone the sister apps can't share a log, so they are linked with a code, or a backup file is used (README).

## Latest changes

Newest first. Every pull request or push adds an entry here, with what was asked, added, changed, removed and kept, the decisions and their reasons, and what was and wasn't checked.

### 2027-01-02: The download shows a percentage (1.15.0)

- **Asked for (Po):** "when loading you should show loading percentage". He also reported that Android's security blocks the app's own updates each time.
- **Added:** after "Check for updates", the app shows "Downloading the new version: 45%" and counts up.
- **Changed:** the Android app itself, so it replaces itself once more.
- **Kept:** downloads nobody asked for stay silent.
- **Not solved yet:** Android's security screen. It comes only when the whole Android app is replaced, as in My Cycle 1.15.0 and WATCHOUT! 1.14.0, and again in this one. Other versions bring only page files and never show it.
- **Checked:** all tests, and the counting in plain Java. The phone tests check the percentage in a real download on the pull request. **Not checked:** a real phone.

### 2027-01-02: My Cycle's new lock, and a product description (1.14.0)

- **Asked for (Po):** "Cam a reminder just work as push notifications? Skip logging sex. Add finger and pin. And that's it and add in the product description we made", after a comparison of My Cycle with paid trackers.
- **Added:** the product description Po approved opens the README.
- **Fixed:** on a very small phone the PIN keypad's bottom row was cut off. Found while testing My Cycle's.
- **Changed:** the note under PIN lock says to lock My Cycle as well, because that app now has a PIN too. The Android part is the same as My Cycle's again. It can show reminders, but this app doesn't use them. The Android app replaces itself once for this.
- **Removed:** the README's old opening.
- **Changed (Po said yes):** the line under PMS in the Guide. It said "Shorter fuse, more sensitive. Tread carefully." for everyone. Now it says "Often", and after about 3 cycles of moods it names the one logged most in her own PMS days, such as "She's usually tired on these days. Tread carefully." This came from a review Po sent, which called some phase wording stereotyped.
- **Kept:** every screen and every other text, and the rest of the wording that review named.
- **Decisions, made by the AI:** "Tread carefully" is left out when her usual PMS mood is happy, affectionate or fine. This app reads her answers in My Cycle on the same phone, but My Cycle's Android app now leaves its PIN out of them.
- **Checked:** all 177 tests. The phone tests run on the pull request. **Not checked:** a real phone.

### 2027-01-02: Things people would miss are easier to find (1.13.0)

- **Asked for (Po):** check both apps again, judged by how people use them by themselves, then "Yes" to all four fixes. For important days: "instead of one something else how about custom emoji and custom name of day?" Then: "how about 'in app calendar' also show important day?"
- **Added:** a list of important days, with "Add an important day", on Calendar. Each one's emoji is marked on its date in the month, and tapping a coming date shows its name. "Make your own" replaces "Something else": ten emojis to pick from, or any emoji from the keyboard, with any name. The emoji also shows on Today and in the phone calendar. Today links to "Late period or pregnancy scare" when her period is late.
- **Changed:** the handbook moved from the end of the Guide to just below the dos and don'ts. Cycle history says "5-day period" instead of "5d".
- **Removed:** the "Psst. Try tapping Version a few times" hint in Settings. Po wants it to stay a hidden feature.
- **Kept:** what the tapping unlocks still works, and stays on for anyone who has unlocked it. Important days stay in Settings as well. Days saved as "Something else" keep their name and the star.
- **Decisions, made by the AI:** the ten ready emojis, and that her birthday and the anniversary keep their own emoji.
- **Checked:** all 176 tests, including new ones for these changes, and the new screens in a browser at phone size, in light and dark. The phone tests run on the pull request. **Not checked:** a real phone.

### 2027-01-02: The Android app installs its own updates (1.12.0)

- **Asked for (Po):** "I want next version from now to auto update without needing to go into github link". Then, after a list of other suggestions: "don't change anything except cut the in the mood button out then add auto update".
- **Added:** when a new version needs the whole Android app replaced, the app now downloads it and installs it over itself. Other versions already arrived without a download, and still do. The first time, Po taps Install and allows it once. After that it normally goes in while the app is out of sight with nothing open. If that fails, the app offers the download page, as before.
- **Removed:** the "In a mood? Log it and see what to say" button on Today, with its texts. Po called it redundant: "How's she doing today?" logs her mood, and "What to say on a bad day" in the Guide has the advice.
- **Changed:** the newest copy of Po's rules is in `CLAUDE.md`, with his rule to judge a design by how people will use it by themselves.
- **Kept:** every other screen and text. The other suggestions from the check of both apps were turned down.
- **Decisions, made by the AI:** the app never installs while a sheet is open, or while the person is choosing a file or sending something, because installing closes the app. Android asks about the permission only when there is such an update.
- **Known limit:** version 1.11.0 can't do this yet, so 1.12.0 needs one last download by hand. Android 10 and 11 ask for a tap each time, and other phones may too.
- **Checked and not checked:** see pull request #13.

### 2027-01-01: An Android app (1.11.0)

- **Asked for (Po):** "On both version of my period tracking app can you make android APK for me? Full authorisation to finish the job." Then, after linking two phones was added to the web apps: "I updated the software can you check again".
- **Added:** the Android app in `android/`, released from GitHub as `watchout.apk`. It updates itself. A download link in the "Add to Home Screen" steps and in the README. "Open a backup" on the Android app's first screen, to bring a log over from the browser. Fingerprint and face unlock use the phone's own screen lock directly. Tests on an emulated phone for every pull request.
- **Added for linking two phones:** the Android app lets its page reach the Cloudflare part, and nothing else on the internet. What the link remembers is kept in the app's own files, like the log.
- **Changed:** nothing in how the web app works. In the Android app, saving goes to the app's own files at once, and backups go to Downloads.
- **Removed:** nothing. The Android app has no "Add to Home Screen" row, because it is already installed.
- **Kept:** one log with My Cycle on the same phone. Android keeps apps apart, so each app holds a copy and passes changes on. That works only when both are signed with the same key.
- **Decisions, made by the AI:** Tally's way of building and updating, because this app has no build step either. The build number comes from the version, because Tally once shipped without raising it. No cloud backup and no permission questions, because the log holds health details. Inside the Android app the page uses the web app's own address, because the Cloudflare part only answers that address; the files still come from the app.
- **Known limit:** a link between two phones doesn't move from the browser to the Android app. Link again with a new code after moving.
- **Checked and not checked:** see pull request #7.

### 2026-12-31: No period day of his is ever dropped (1.10.2)

- **Asked for (Po):** "It should not drop any period day she didn't log at all".
- **Removed:** the rule that hid his period days within 10 days of hers, with the message 1.10.1 added for it. Period days hidden by it come back by themselves.
- **Kept:** a period she logged stays as she chose it.
- **Known effect:** his period days now always count on his phone. One he logs just before hers makes that period start earlier there, so his dates can differ from hers.
- **Checked:** every day from two weeks before to two weeks after two of her periods, all other tests, and both apps together in a browser through the live relay.
- **Not checked:** two real phones, and an iPhone.

### 2026-12-31: The last day he logs stays (1.10.1)

- **Reported by (Po):** "Her last period day I log disappear again twice now when we update version".
- **Cause:** since 1.9.0, every period day he logged within 10 days of one of hers was hidden once the app reopened, the last day of the same period included. Version 1.10.0 also hid it on a day she had logged without a period. An update reopens the app. The marks were hidden, not deleted, so they come back by themselves.
- **Changed:** his day counts when it fills in or finishes a period she started, unless she marked the last day herself or logged later bleeding. He can log a period on a day of hers where she didn't choose one, which replaces the 1.10.0 decision. A period day that can't count now says so when it is saved.
- **Kept:** his days never move the start of her period and never change what she chose.
- **Known effect:** a last day only he logged changes the period length on his phone and not on hers. The start dates of her periods stay the same on both.
- **Checked:** the fault was reproduced first, all tests passed, and both apps ran together in a browser through the live relay.
- **Not checked:** two real phones, and an iPhone.

### 2026-12-31: See everything she logs, and add to her days (1.10.0)

- **Asked for (Po):** "Update watchout. Just let us able to see every data from period tracker". Then: WATCHOUT! "can still log it as normal", but "it just can't change the option she choose it just can add on still able to pick she told me or my guess".
- **Added:** every detail on a day she logged and on the "She told me" card; "Everything she logged" in Insights and Settings; that card in pregnancy mode. He can add moods, symptoms and cravings to her days, marked "My guess" or "She told me". Her own choices carry a lock.
- **Changed:** what he had logged on a day of hers now shows beside hers. Before, hers covered it. The same log arriving twice no longer says "New from her phone".
- **Removed:** nothing. When he unlinks, her notes and details are deleted.
- **Decision (Po):** no question and no card on Today for phones already linked, because there are no real users yet. The sharing screen says it instead.
- **Correction:** the last entry and her screen said her answer about how a pregnancy ended was dropped on arrival. It was kept on his phone, unseen, because the dates are worked out from it.
- **Decision (the AI):** the period on a day she logged stays hers alone, "No" included, so both phones keep the same dates. In the mood pattern, a guess he adds to her day counts as much as her own choices, because a day has one source.
- **Checked:** all tests in both apps, and both apps together in a real browser at phone size through the live relay: every detail showing, adding to her day, her choices staying, a day with only a note, stopping and unlinking. A link made with the older versions (1.10.0 and 1.9.0) kept working after both updated, with no new code.
- **Not checked:** two real phones, an iPhone, and dark mode on the new screens.

### 2026-12-31: Link the two phones (1.9.0)

- **Asked for (Po):** My Cycle sends and WATCHOUT! only receives. Cloudflare passes the log on and doesn't keep it. A day she logs arrives as "She told me" without asking her, and he can still log his own guesses. Later the same day: he can't override a day she logged, so WATCHOUT! has "my guess, she told me, she told me(locked)".
- **Added:** "Share with my partner" in My Cycle and "Link to her phone" in WATCHOUT!, joined by a one-time code; locked days; the Cloudflare part, in `relay/` in the My Cycle repository.
- **Changed:** wording that said nothing ever leaves the phone. It is now true with sharing on or off.
- **Removed:** nothing. The shared log on one phone and backup files still work as before.
- **Decisions (Po):** her whole log is sent each time, because both apps use the same data and only show it differently. Cloudflare holds the newest one until WATCHOUT! collects it, then deletes it.
- **Decisions (the AI):** an uncollected log is deleted after 30 days, and sent again when she next opens My Cycle. WATCHOUT! drops her private notes, pain details and pill record on arrival, as it already did with her backup file, and her screen says so. Any period he logged within 10 days of one of hers gives way, so one period can't count twice. When he unlinks, he chooses to keep her days or go back to his own log.
- **Checked:** both apps together in a real browser at phone size against a local copy of the Cloudflare part: linking, a used code, a locked day, his guess coming back, being offline, stopping, unlinking and linking again. All tests passed.
- **Live relay:** `cycle-link` on Po's Cloudflare account. The same two-phone test passed against it.
- **Not checked:** two real phones, and an iPhone.

### 2026-12-30: Technical work never waits for Po

- **Asked for (Po):** AIs should do the coding, merging, building and other production work "right ahead instead of pause and wait for me". He asked for this rule in every project.
- **Changed:** the block "Po's rules for every AI" in `CLAUDE.md` is now the newest shared version. It adds this standing permission and a short summary of his design rules. The AI added a line that this app keeps its light and dark modes, because the shared rules lean against dark mode and this app already has one.
- **Kept:** the app and this project's own rules. Money, other people and anything that can't be undone still need his yes.
- **Checked:** all 146 tests passed. Only `CLAUDE.md` and this report changed.

### 2026-12-24: This report

- **Asked for:** a report of all the movement of the project, kept from now on by every AI, and written backwards for everything done so far.
- **Added:** `PROJECT-REPORT.md`; Po's rules for every AI in `CLAUDE.md` (a new file); `AGENTS.md`, which points other AI tools to it.
- **Changed:** nothing in the app.
- **Removed:** nothing.
- **Decisions:** the past is written only from what the repository holds. Where no reason was written down, it says "reason not recorded".
- **Checked:** every pull request, release and commit is in the log at the end. **Not checked:** the chats where most instructions were given, because GitHub doesn't hold them.

## The story so far

**1. Designed, then built (21 December).** A detailed design came first: who it's for, one-handed use, colours, wording and every screen (`docs/design-spec.md`). The first build followed it (1da3d29). The same day brought fingerprint unlock, simpler period logging, a Guide tab, pregnancy mode, the real phase names and plain evidence labels. The code was then rebuilt in small parts shared with My Cycle (9feddb4), and the wording was rewritten to sound like a mate talking (d51397b).

**2. More useful day to day (22 December, up to 1.1.0, PRs #1 to #4).** Dos and don'ts on Today, important days, a calendar export, a handbook and a cheat sheet arrived. An optional hidden section can be unlocked in Settings. A review against published research corrected the fertile days and the "late" message and toned down claims (PR #3).

**3. One log, two apps (22 to 23 December, up to 1.7.0).** The app began to share one log with My Cycle on the same phone (35765f2). Two audits led to many fixes (b22085d). Thai was added in 1.6.0 and removed in 1.7.0, both on 23 December (ca4be2a, 39d96f8).

**4. One calculation (23 to 24 December, 1.8.0, PR #5).** The two apps gave different dates for the same log, so they now hold identical calculation files.

## Decisions

| Date | Decision | Who made it | Why | Source | Still in force? |
|---|---|---|---|---|---|
| 21 Dec | Speak to the partner; tease him, never her | Not recorded | It's written for the person tracking | Design spec §0 | Yes |
| 21 Dec | Neutral, premium look | Not recorded | Fine to open in front of friends | Design spec §0 | Yes |
| 21 Dec | Colour means phase, never colour alone | Not recorded | Readable for colour-blind people | Design spec §0, §3 | Yes |
| 21 Dec | Data stays on the phone | Not recorded | Privacy | README | Yes, unless she turns on sharing (31 Dec) |
| 21 Dec | A forgotten period is accepted without a reminder | Not recorded | Reason not recorded; a later rewrite asks for "no blame" | 203a1be, d51397b | Yes |
| 22 Dec | Separate app from My Cycle | Not recorded | Reason not recorded | f8825f7 | Partly |
| 22 Dec | Spotting isn't offered in the log | Not recorded | Reason not recorded | PR #2 | Yes; old entries are kept |
| 23 Dec | English only | Not recorded | Reason not recorded | 39d96f8 | Yes; reversed 1.6.0 |
| 23 Dec | Same calculation as My Cycle, checked by a test | Not recorded | One log must give the same dates | PR #5 | Yes |

## Added

- Guide tab, pregnancy mode and choices for long gaps (fe7f7b3).
- Birth control question (9b43909), important days and calendar export (76dabf0), handbook and cheat sheet (fed2d3c).
- Six more symptoms (0c77eec) and four more handbook pages (39d96f8).
- Update button in Settings (1a0ea83).

## Changed

- Period logging went from how heavy it is to Period, Last day and Spotting (5a87c6c), and later lost Spotting (PR #2).
- Evidence went from dots to words, and phases got their real names (358d038, 2d81146).
- "Late" now appears only after the likely range has passed, and irregular cycles show a range with no phases (PR #5).
- The fingerprint button moved to the bottom-left of the keypad, for easier thumb reach (a54c50a).

## Removed or reverted

| When | What | Why |
|---|---|---|
| 21 Dec | "Her defaults" settings | It always starts from the standard average (a317685); reason not recorded |
| 22 Dec | "Tap five times" hint | Replaced by a countdown so Settings looks as before (0b9e229); a smaller hint came back in PR #1 |
| 22 Dec | Mood moving the ovulation date | The date now stays about 14 days before the next period (f8825f7) |
| 23 Dec | Thai | Reason not recorded (39d96f8) |

## What stayed the same

- Offline, private and free of accounts.
- Every prediction shows how uncertain it is.
- An entry can be a guess or something she said.
- "Not medical advice, not a contraception guide" stays visible.

## Problems found and how they were fixed

| Problem | Fix |
|---|---|
| The app looked tiny in some browsers' desktop mode | It detects this and fits the phone (c9141d1) |
| Months without entries showed an alarming "weeks late" | Today asks when the last period started (f8825f7) |
| The birth control answer was lost on restart | Fixed, with a test for every setting (76dabf0) |
| Fertile days could read "very low" | Corrected against published studies (PR #3) |
| A browser test never finished | It skips or fails clearly (PR #4) |
| Lost settings and stale screens in rare cases | Fixed after two audits (b22085d, 1.4.0) |
| Late days counted for people on a coil or implant | Stopped (5e7e8de, 1.5.0) |

## Open questions and next steps

- Update or label `docs/design-spec.md` as history.
- Change shared calculation files in both apps together.
- No other planned work is recorded.

## Complete log

Newest first, up to 24 December 2026, made by script from GitHub and the git history. Later work goes under "Latest changes" above.

### Every pull request

| # | Opened | Outcome | Title | Branch |
|---|---|---|---|---|
| [5](https://github.com/popo54321/period-tracking-for-gentlemen/pull/5) | 2026-12-23 | merged 2026-12-23 | Use the same calculation as My Cycle (1.8.0) | `claude/loving-brahmagupta-us8egm` |
| [4](https://github.com/popo54321/period-tracking-for-gentlemen/pull/4) | 2026-12-22 | merged 2026-12-22 | Test that old spotting never moves the cycle, and unstick the browser test | `spotting-regression-test` |
| [3](https://github.com/popo54321/period-tracking-for-gentlemen/pull/3) | 2026-12-22 | merged 2026-12-22 | Correct the fertility model, predictions and guide against research | `science-review` |
| [2](https://github.com/popo54321/period-tracking-for-gentlemen/pull/2) | 2026-12-22 | merged 2026-12-22 | Take Spotting out of the daily log | `remove-spotting-option` |
| [1](https://github.com/popo54321/period-tracking-for-gentlemen/pull/1) | 2026-12-22 | merged 2026-12-22 | Tease the Version tap under the About note | `version-tap-hint` |

### Every commit on the main branch (43)

| Date | Commit | What | Files | Lines added | Lines removed |
|---|---|---|---|---|---|
| 2026-12-24 | `ba64dba` | Use the same calculation as My Cycle (1.8.0) (#5) | 43 | 1240 | 583 |
| 2026-12-23 | `39d96f8` | Go back to English only, offer calendar reminders sooner, add four handbook pages (1.7.0) | 28 | 1228 | 2345 |
| 2026-12-23 | `ca4be2a` | Add Thai, chosen on the welcome screen or in Settings (1.6.0) | 24 | 2345 | 1114 |
| 2026-12-23 | `5e7e8de` | Stop counting late days on a coil or implant, and fix seven smaller faults (1.5.0) | 22 | 194 | 37 |
| 2026-12-23 | `20a7541` | Say when a start joins an earlier period, and keep one last day (1.4.1) | 8 | 19 | 7 |
| 2026-12-23 | `b22085d` | Fix the faults found by two audits and trim the code (1.4.0) | 48 | 757 | 335 |
| 2026-12-22 | `5ba482e` | Make phase colours distinct and explain the two ovulation marks | 6 | 40 | 35 |
| 2026-12-22 | `0c77eec` | Add six symptoms he could notice | 6 | 15 | 11 |
| 2026-12-22 | `35765f2` | Share one log with My Cycle on the same phone | 12 | 348 | 27 |
| 2026-12-22 | `d0578b2` | Import a My Cycle backup as her log | 10 | 151 | 16 |
| 2026-12-22 | `8a3165c` | Treat a quick false start before her period as a false alarm | 6 | 95 | 6 |
| 2026-12-22 | `9398cf5` | Test that old spotting never moves the cycle, and unstick the browser test (#4) | 3 | 30 | 5 |
| 2026-12-22 | `e93b3de` | Correct the fertility model, predictions and guide against research (#3) | 18 | 556 | 301 |
| 2026-12-22 | `e3cf565` | Take Spotting out of the daily log (#2) | 6 | 25 | 5 |
| 2026-12-22 | `6bc7f8b` | Tease the Version tap under the About note (#1) | 7 | 9 | 4 |
| 2026-12-22 | `fed2d3c` | Add the handbook, date ideas, her cheat sheet and future-day verdicts | 11 | 212 | 13 |
| 2026-12-22 | `76dabf0` | Add important days and an "Add to my calendar" export | 11 | 352 | 15 |
| 2026-12-22 | `9b43909` | Ask about her birth control and make Today quicker to act on | 9 | 138 | 7 |
| 2026-12-22 | `f8825f7` | Fix the long-gap scare, ovulation guesswork and research labels | 15 | 118 | 137 |
| 2026-12-22 | `0b9e229` | Swap the Version hint for a tap countdown | 7 | 12 | 10 |
| 2026-12-22 | `9d63dc8` | Hint under Version on how to unlock training | 7 | 8 | 5 |
| 2026-12-22 | `1a0ea83` | Add a "Check for updates" button and show the real version | 6 | 44 | 4 |
| 2026-12-22 | `a54c50a` | Put the fingerprint button in the keypad's bottom-left corner | 2 | 9 | 6 |
| 2026-12-22 | `1f60336` | Add "In bed" to each phase of the training guide | 4 | 8 | 3 |
| 2026-12-22 | `97a8d57` | Add a hidden training guide | 8 | 149 | 4 |
| 2026-12-21 | `d51397b` | Rewrite the app's wording in a mate-to-mate voice | 4 | 148 | 148 |
| 2026-12-21 | `9feddb4` | Rebuild on a shared, modular code base | 73 | 5376 | 3232 |
| 2026-12-21 | `0fe403b` | Disclaimer wording: Not medical advice, not a contraception guide | 3 | 6 | 6 |
| 2026-12-21 | `358d038` | Plain research labels instead of dots, and a plain-English pass on all text | 7 | 63 | 59 |
| 2026-12-21 | `203a1be` | Forgotten period: just accept it, no label or reminder | 2 | 3 | 3 |
| 2026-12-21 | `2d81146` | Use the real phase names: Menstrual, Follicular, Ovulation, Luteal, PMS | 5 | 108 | 108 |
| 2026-12-21 | `7d1e2f1` | Treat every gap over 45 days as a question, and answer it cleanly | 4 | 25 | 8 |
| 2026-12-21 | `9406f76` | Update the app link after the repo rename | 1 | 1 | 1 |
| 2026-12-21 | `fe7f7b3` | Guide tab, choices for long gaps, and pregnancy mode | 7 | 363 | 84 |
| 2026-12-21 | `633a538` | Let him dismiss a possible missed entry he can't remember | 4 | 17 | 7 |
| 2026-12-21 | `a317685` | Remove 'Her defaults' settings; always start from the standard average | 3 | 4 | 14 |
| 2026-12-21 | `f2b726c` | Explain each period option in plain words under the question | 2 | 7 | 2 |
| 2026-12-21 | `5a87c6c` | Period logging: period day / last day / spotting, with false-alarm handling | 6 | 89 | 25 |
| 2026-12-21 | `2fecfa9` | Add fingerprint/face unlock and make period flow optional | 10 | 160 | 16 |
| 2026-12-21 | `c9141d1` | Fit app to phone screen when browser is in desktop-site mode | 3 | 44 | 7 |
| 2026-12-21 | `64ddd5f` | Trigger GitHub Pages build | 0 | 0 | 0 |
| 2026-12-21 | `4600502` | Apply design review fixes and add Snack radar | 7 | 153 | 37 |
| 2026-12-21 | `1da3d29` | Build WATCHOUT! cycle tracker web app | 20 | 4061 | 0 |

Commits below sit only on side branches. Many are the original steps of a pull request that was squashed into one commit on the main branch, so they aren't necessarily lost work.

### Commits only on side branches (5)

| Date | Commit | What | Files | Lines added | Lines removed |
|---|---|---|---|---|---|
| 2026-12-23 | `e0fab0c` | Use the same calculation as My Cycle (1.8.0) | 43 | 1240 | 583 |
| 2026-12-22 | `9df234b` | Test that old spotting never moves the cycle, and unstick the browser test | 3 | 30 | 5 |
| 2026-12-22 | `1c889f1` | Correct the fertility model, predictions and guide against research | 18 | 556 | 301 |
| 2026-12-22 | `5651ff4` | Take Spotting out of the daily log | 6 | 25 | 5 |
| 2026-12-22 | `8a55db9` | Tease the Version tap under the About note | 7 | 9 | 4 |
