# WATCHOUT! – UX/UI design specification

Version 1.0 · for build in plain HTML/CSS/vanilla JS (single page, localStorage, offline)
Reference width: 390 px (iPhone 12–15). Must work from 360 px (small Android) to 430 px (Pro Max).
Content source for phase text: `docs/phase-guide.md`.

---

## 0. Audience and design principles

**The user is a man in a relationship, tracking his partner.** He is not the woman being tracked. Every screen and line of copy follows from that:
- **Point of view:** copy talks *to him* ("you") *about her* ("she/her"): "How is she today?", "Her pattern", "Her numbers". Never "your period", "your cycle" or "how do you feel".
- **What he needs:** a heads-up and a game plan, not self-care tips. Lead with what's coming and what to do about it (the playbook, mood outlook, "saying yes" categories). Keep the biology to one line.
- **Look:** neutral and premium, like a good watch or fitness app. Ink-black buttons, warm-neutral backgrounds, a plum-ink icon. No pink-dominant theme, flowers, hearts or pastel "femtech" styling. It should be fine to open in front of his mates, and on his home screen it shouldn't read as a period app.
- **Literacy:** assume he knows nothing about cycles. Explain terms in plain words ("ovulation (her most fertile days)"). Never assume he can ask her. Her input is optional ("My guess" vs "She told me").
- **Tone:** a mate who's done the reading. It can rib *him* ("brave gentlemen", "Noted, gentleman"), but it never mocks her or women. Her feelings are always treated as real.
- **Sharing:** his friends will install it from a link, so onboarding must make sense to a man with zero context: what it does for *him*, in 3 short lines.

### Design principles

1. **One glance, one thumb.** The Today screen answers "where is she, what's coming" in under 2 seconds. Everything you *tap* lives in the bottom half of the screen.
2. **Colour means phase. Ink means action.** The five phase colours are reserved for cycle information. Buttons and selection states use neutral "ink" (near-black in light mode, near-white in dark mode). Nothing else competes with the phases.
3. **Never colour alone.** Every phase colour is always paired with its emoji and name. Evidence strength uses dot shapes (●●●), not colour.
4. **Calm by default, cheeky in words.** The visuals are quiet and premium. The personality lives in the microcopy.
5. **Honest numbers.** Every prediction carries a range and a confidence level. Uncertainty is shown, not hidden.
6. **Fast logging.** No free text anywhere. A full daily log is 2–4 taps.

---

## 1. Navigation model

### Decision: bottom tab bar with 4 tabs + bottom sheets for tasks

| Tab | Label | Icon (24 px, 1.75 px stroke, rounded caps) | Screen |
|---|---|---|---|
| 1 | Today | Open ring with a dot on it (mini version of the home ring) | Home |
| 2 | Calendar | Calendar page, 2 rings on top, grid of 4 dots | Calendar |
| 3 | Insights | Three rising bars with a small sparkle top-right | Predictions / Insights |
| 4 | Settings | Gear (6 teeth) | Settings |

**Why a bottom tab bar:**
- On 360–430 px phones held in one hand, the bottom 40% of the screen is the natural thumb zone. Tabs at the bottom are reachable without a grip change; a hamburger menu or top tabs are not.
- Only 4 destinations, all peers, used often. A tab bar shows them all at once with no hidden navigation (better than a drawer).
- iOS and Android users both recognise it (iOS tab bar, Material 3 navigation bar).
- No floating action button: the primary action ("How is she today?") is a full-width button sitting directly above the tab bar on Today, and on Calendar every day cell is a log entry point. A FAB would duplicate that and cover calendar cells.

**Tasks open as bottom sheets, not pages:** Daily log, Phase detail, PIN setup, confirmations, "how predictions work". Reasons: the sheet rises into the thumb zone, the context underneath stays visible (you know which day/phase you're on), and dismissal is a downward swipe – a one-handed gesture. Full pages are used only for top-level tabs, the PIN lock and onboarding.

**Back behaviour:** Android back button / iOS edge swipe closes the topmost sheet first. Implement with `history.pushState({sheet: id})` on sheet open and `popstate` to close. Tabs switch with `replaceState` (back never cycles through tabs).

---

## 2. Layout, thumb zones and touch targets

### 2.1 Zones (portrait, one-handed, right or left thumb)

```
 ┌──────────────────────────┐  ← safe-area-inset-top
 │  TOP THIRD: READ-ONLY    │  wordmark, titles, ring numbers, month name,
 │  (hard to reach)         │  stats. No primary or frequent controls.
 ├──────────────────────────┤
 │  MIDDLE THIRD: OK REACH  │  secondary taps: ring/phase pill, calendar grid,
 │                          │  cards that open detail
 ├──────────────────────────┤
 │  BOTTOM THIRD: EASY      │  primary buttons, Save, keypad, segmented
 │  (natural thumb arc)     │  controls, month arrows, tab bar
 └──────────────────────────┘  ← safe-area-inset-bottom
```

Rules:
- **Primary action of every screen/sheet is in the bottom 25%** (Today: "How is she today?"; Log sheet: Save; Lock: keypad; Onboarding: Next; Calendar: month arrows + Today).
- **Top third holds no control used more than once a session.** Exceptions allowed: sheet close is by swipe-down/backdrop tap, plus a 44 px "Done/✕" in the sheet header for accessibility (not the main way out).
- Destructive actions are never at the bottom-right where Save lives; they sit bottom-left as text buttons or at the end of Settings.

### 2.2 Touch targets
- Minimum hit area: **48 × 48 px** for everything (meets Material 48 dp and exceeds iOS 44 pt). Visual size can be smaller (e.g. 32 px evidence chip is not tappable; a 24 px icon button gets a 48 px hit box via padding).
- Minimum gap between adjacent targets: **8 px** visual. Chips: 8 px horizontal, 8 px vertical. Keypad: 16 px rows, 24 px columns.
- Primary buttons: **56 px** tall, full width minus page padding.
- Tab bar items: full width/4 × 56 px.

### 2.3 Page grid & spacing
- Side padding: `--pad: 20px` (≥375 px wide); **16 px** below 375 px (`@media (max-width: 374px)`).
- Spacing scale (px): 4, 8, 12, 16, 20, 24, 32, 40, 48. Tokens `--s-1`…`--s-9`.
- Max content width: 480 px, centred (tablets / desktop just get a phone-width column).

### 2.4 Safe areas
```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```
```css
.app-header { padding-top: calc(env(safe-area-inset-top) + 8px); }
.tabbar     { padding-bottom: env(safe-area-inset-bottom); height: calc(56px + env(safe-area-inset-bottom)); }
.sheet      { padding-bottom: calc(env(safe-area-inset-bottom) + 16px); }
.page       { padding-left: max(var(--pad), env(safe-area-inset-left));
              padding-right: max(var(--pad), env(safe-area-inset-right)); }
```
Use `100dvh` (fallback `100vh`) for full-height screens so the Android URL bar and iOS toolbar don't clip the bottom button. `overscroll-behavior: contain` on scroll areas and sheets; `-webkit-tap-highlight-color: transparent`; `touch-action: manipulation` on buttons (no double-tap zoom delay).

---

## 3. Colour system

All colours are CSS custom properties on `:root`, switched by `@media (prefers-color-scheme: dark)` and overridable by Settings → Theme (`<html data-theme="light|dark">`).

### 3.1 Neutrals & semantic

| Token | Light | Dark | Use | Contrast (text on bg) |
|---|---|---|---|---|
| `--bg` | `#F7F5F2` | `#121015` | App background (warm off-white / warm near-black) | – |
| `--surface` | `#FFFFFF` | `#1D1A22` | Cards, sheets, tab bar | – |
| `--surface-2` | `#F0EDE9` | `#26222C` | Chips, segmented track, keypad keys, inputs | – |
| `--border` | `#E6E1DB` | `#2F2A36` | Hairlines (1 px), dividers | – |
| `--text-1` | `#1A1720` | `#F4F1F6` | Primary text, numbers | 16.3 : 1 / 16.9 : 1 |
| `--text-2` | `#55505C` | `#B7B0BE` | Secondary text, captions | 7.2 : 1 / 9.0 : 1 |
| `--text-3` | `#6E6875` | `#8E8796` | Tertiary (hints, legend). Still AA | 5.0 : 1 / 5.5 : 1 (4.9 on surface) |
| `--ink` | `#1A1720` | `#F4F1F6` | Primary button bg, selected outlines, active tab | – |
| `--on-ink` | `#FFFFFF` | `#121015` | Text on ink buttons | 17.7 : 1 / 16.9 : 1 |
| `--brand` | `#E35A14` | `#FF7A33` | Only the "!" in the wordmark and the app icon | – |
| `--danger` | `#C62828` | `#FF6B6B` | Erase, delete, wrong PIN, warnings icon | 5.6 : 1 on white / 6.2 : 1 |
| `--danger-tint` | `#FDECEC` | `#3A1F22` | Warning card background | – |
| `--success` | `#1B7F4B` | `#4ADE80` | Saved toast icon, "regular" badge | 4.6 : 1 / 10.9 : 1 |
| `--focus` | `#2F6FEB` | `#7AA7FF` | Keyboard/switch-access focus ring (3 px) | ≥3 : 1 vs bg (graphic) |
| `--scrim` | `rgba(18,16,21,.40)` | `rgba(0,0,0,.60)` | Backdrop behind sheets/dialogs | – |

### 3.2 Phase colours

| Phase | Emoji | Token | Light | Dark | Light tint (`-tint`) | Dark tint | Light track (`-track`) | Dark track |
|---|---|---|---|---|---|---|---|---|
| Period | 🩸 | `--ph-period` | `#D63B6E` | `#F2679A` | `#F9E4EB` | `#48293A` | `#EEC1CD` | `#552A3D` |
| Fresh start | 🌱 | `--ph-fresh` | `#2AA6C0` | `#4CC9E0` | `#E1F3F6` | `#263D48` | `#BEDFE4` | `#234852` |
| Peak | ✨ | `--ph-peak` | `#D99A06` | `#F5C33B` | `#FAF1DC` | `#483C27` | `#EFDCB0` | `#564620` |
| Settling | 🌙 | `--ph-settle` | `#7A5CD6` | `#A08BF5` | `#ECE8F9` | `#37314C` | `#D4CAEA` | `#3D3558` |
| WATCHOUT! | ⚠️ | `--ph-watch` | `#E35A14` | `#FF7A33` | `#FBE8DE` | `#4A2D25` | `#F1CAB4` | `#59301E` |

- Hue sequence raspberry → cyan → gold → violet → orange was chosen so **adjacent ring arcs differ strongly in lightness and hue**. Simulated colour-vision deficiency (Machado model, CIELAB ΔE): minimum ΔE between any two phases ≈ 12 (deuteranopia), 21 (protanopia), 8.5–10 (tritanopia, Period vs WATCHOUT!). Because Period/WATCHOUT! are the weakest pair for tritanopes, **WATCHOUT! is always shown with ⚠️ and its name**, and on the calendar its days carry the phase bar *and* the legend icon.
- **Phase colours are never used for text.** Text on phase backgrounds always uses `--text-1` on the `-tint` (≥14.9 : 1). Phase colours appear as ring arcs, dots, bars, and the selected-day fill on the calendar (where the date number uses white in light mode only on Period (4.5 : 1) and Settling (4.9 : 1); on others use `--text-1` – see §6.8).
- `-tint` = phase at 14 % over surface (light) / 20 % (dark). `-track` = phase at 28 % over bg (light) / 30 % (dark). Hex given so no `color-mix()` is needed (older iOS).

### 3.3 Theme colour (browser chrome / status bar)
```html
<meta name="theme-color" content="#F7F5F2" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121015" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
```
Manifest: `"theme_color": "#1C1825", "background_color": "#121015", "display": "standalone"`.

---

## 4. Typography

### 4.1 Font stacks (no web fonts)
```css
--font: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
--font-round: ui-rounded, "SF Pro Rounded", -apple-system, system-ui, Roboto, sans-serif;  /* ring number only */
--font-emoji: "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
```
Respect iOS Dynamic Type: `@supports (font: -apple-system-body) { html { font: -apple-system-body; } }` then size everything in `rem`. Android: `html { font-size: 100%; }` (follows system font scale in Chrome).

### 4.2 Scale (1 rem = 16 px default)

| Token | Size | Line height | Weight | Use |
|---|---|---|---|---|
| `--t-display` | ring-relative (see §6.1), ≈64 px at 264 px ring | 1.0 | 700, `--font-round` | Ring day number |
| `--t-hero` | 2.5 rem / 40 px | 44 px | 700 | Insights "Next period" date |
| `--t-title1` | 1.75 rem / 28 px | 34 px | 700 | Screen titles (Calendar month, Insights, Settings) |
| `--t-title2` | 1.375 rem / 22 px | 28 px | 650 (fallback 600) | Sheet titles, onboarding headings |
| `--t-headline` | 1.0625 rem / 17 px | 22 px | 600 | Card titles, list row titles, buttons |
| `--t-body` | 1 rem / 16 px | 24 px | 400 | Body copy, phase text |
| `--t-sub` | 0.9375 rem / 15 px | 20 px | 400/500 | Secondary lines, "of ~29" |
| `--t-foot` | 0.8125 rem / 13 px | 18 px | 500 | Mood labels, chip labels, legend |
| `--t-cap` | 0.75 rem / 12 px | 16 px | 600, uppercase, letter-spacing .08em | Section eyebrows ("DAY", "COMING UP") |
| `--t-micro` | 0.6875 rem / 11 px | 13 px | 500 | Tab labels, evidence chip |

- All numbers that change (ring day, stats, dates in lists, calendar dates, countdowns): `font-variant-numeric: tabular-nums;` so digits don't jiggle.
- Ring number: `letter-spacing: -0.03em`. Titles: `-0.01em`.
- Max line length for body text: ~38 em (fits naturally inside 390 px).
- Text never set below 11 px.

---

## 5. Shape, elevation, motion

### 5.1 Radii
| Token | px | Use |
|---|---|---|
| `--r-sheet` | 28 | Bottom sheet top corners |
| `--r-card` | 20 | Cards, grouped settings lists, mood cells use 18 |
| `--r-btn` | 16 | Primary/secondary buttons, segmented control (inner thumb 12) |
| `--r-chip` | 999 | Chips, pills, toasts, tab active indicator |
| `--r-cell` | 50 % | Calendar day highlight circle, keypad keys, marker |

### 5.2 Cards & elevation
- Light: card = `--surface` + `box-shadow: 0 1px 2px rgba(26,23,32,.04), 0 4px 16px rgba(26,23,32,.06)`. No border.
- Dark: card = `--surface` + `box-shadow: none; border: 1px solid rgba(255,255,255,.05)`. Elevation by lighter surface, not shadow.
- Sheet: light `0 -8px 32px rgba(26,23,32,.14)`; dark border-top `1px solid rgba(255,255,255,.06)`.
- Tab bar: `--surface` at 92 % opacity + `backdrop-filter: saturate(180%) blur(20px)` (with solid fallback), top hairline `--border`.
- Only three levels exist: background, card, sheet/dialog. Don't nest cards.

### 5.3 Motion
| Element | Duration | Easing |
|---|---|---|
| Ring draw-in on first paint of a session | 700 ms, arcs sequential 80 ms stagger | `cubic-bezier(.22,1,.36,1)` (ease-out-quint) |
| Ring marker travel to today | 600 ms (starts 200 ms after arcs) | same |
| Sheet open | 340 ms | `cubic-bezier(.32,.72,0,1)` (iOS sheet curve) |
| Sheet close | 240 ms | `cubic-bezier(.4,0,1,1)` |
| Scrim fade | 200 ms | linear |
| Button press | scale .97, 100 ms in / 160 ms out | ease-out |
| Mood face select | scale 1 → 1.12 → 1, 220 ms | `cubic-bezier(.34,1.56,.64,1)` (overshoot) |
| Chip toggle | bg/colour 150 ms | ease-out |
| Tab switch | content crossfade + 8 px rise, 180 ms | ease-out |
| Phase sheet swipe between phases | follows finger; snap 260 ms | `cubic-bezier(.22,1,.36,1)` |
| Toast in/out | 240 ms slide up 16 px + fade / 180 ms fade | ease-out |
| Wrong PIN shake | 320 ms, translateX 0,-10,10,-6,6,0 | linear |
| Calendar month change | slide 24 px + fade, 220 ms | ease-out |

`@media (prefers-reduced-motion: reduce)`: no draw-in, no shake (dots turn red instead), no overshoot, no slides; all transitions become 120 ms opacity-only. Late-period halo pulse is disabled.

Animate only `transform` and `opacity` (and SVG `stroke-dashoffset` for the ring).

---

## 6. Component specs

### 6.1 Cycle ring (Today)

**Size:** `--ring: clamp(208px, min(68vw, 36dvh), 300px)` → 264 px at 390 × 844, 216 px at 360 × 640, 292 px at 430 × 932.

**Render as one inline SVG**, `viewBox="0 0 300 300"`, scaled to `--ring`.
- Centre (150,150). Arc radius **r = 132**. Stroke width **18** (6 % of diameter). `stroke-linecap: butt`.
- Starts at **12 o'clock**, runs **clockwise**. Day *d* (1-based) of cycle length *L* occupies angles `[(d-1)/L, d/L] × 360°`.
- **Five arcs**, one per phase, each covering its day range. **Gap between arcs: 3°** (≈ 6.9 units), taken half from each neighbour. Draw each arc as a `<path>` with an SVG arc command (not dasharray on one circle) so each can have its own colour.
- **Elapsed vs remaining:** each arc is drawn twice: the full arc in `--ph-*-track` (remaining days), and on top the elapsed part (day 1 → today's day end) in solid `--ph-*`. This creates the "timer filling up" read.
- **Phase boundaries** (L = predicted cycle length, P = period length, ovulation O = L − 14):
  Period 1…P · Fresh start P+1…O−2 · Peak O−1…O+2 · Settling O+3…L−6 · WATCHOUT! L−5…L.
  (28-day: 1–5, 6–12, 13–16, 17–22, 23–28 – matches the phase guide.) If a phase would be < 1 day (very short cycles), clamp Fresh start to ≥ 1 day and borrow from Settling.
- **Phase icons** (only if `--ring` ≥ 240 px): the phase emoji, 13 px, placed inside the ring at r = 108 at each arc's mid-angle, opacity .85. `aria-hidden`.
- **Today marker:** circle, diameter **30 units** (wider than the 18 stroke so it reads as a handle), fill `--surface`, stroke 5 units `--ph-[current]`, centred on r = 132 at the *middle* of today's day segment. Inner dot 8 units `--ph-[current]`. Shadow (light only): `filter: drop-shadow(0 2px 4px rgba(26,23,32,.18))`.
- **Centre stack** (HTML absolutely positioned over the SVG, centred, max-width 70 % of ring):
  1. `DAY` – `--t-cap`, `--text-2`
  2. `22` – font-size `calc(var(--ring) * 0.24)`, 700, `--font-round`, `--text-1`, tabular
  3. `of ~29` – `--t-sub`, `--text-2` (the "~" stays to signal it's an estimate)
  4. 8 px gap, then **phase pill**: height 32 px, padding 0 12 px, `--r-chip`, bg `--ph-[current]-tint`, text `--t-headline` 15 px 600 `--text-1`: `⚠️ WATCHOUT!` + chevron `›` 14 px `--text-2`.
- **Whole ring is one button** (`<button class="ring">`) that opens the Phase sheet on the current phase. Pressed state: scale .98.
- **Accessibility label** (on the button): `"Day 22 of about 29. Phase: WATCHOUT! Period expected in about 7 days, around January 14. Tap for phase guide."`

**Ring states**
| State | Rendering |
|---|---|
| Normal | as above |
| On period (logged) | same; centre line 3 reads `Period · day 2` instead of `of ~29` |
| Period due today / in range but not logged | Marker at last day; pill text `🩸 Period due`; outlook card swaps to the "Did it start?" prompt (§7.3) |
| Late (today > predicted end of range) | All arcs solid (elapsed). Marker parked at 12 o'clock with a 44-unit halo ring in `--ph-watch` at 25 % pulsing (scale 1 → 1.15, 1.6 s, infinite; off for reduced motion). Number shows true day (`33`). Line 3: `~4 days late`. Pill: `🩸 Period due` |
| No data | Single full circle, stroke 18, `--surface-2`, dashed `stroke-dasharray: 2 10` round caps. Centre: `DAY` / `?` / `No data yet`. No marker, no pill. |
| Low confidence | Same as normal but line 3 reads `of ~28 (guess)` until 2+ starts exist |

### 6.2 Buttons
| Type | Height | Style | Text |
|---|---|---|---|
| Primary | 56 | bg `--ink`, `--r-btn`, full width | `--on-ink`, 17/600 |
| Secondary | 56 (48 in rows) | bg `--surface-2` | `--text-1`, 17/600 |
| Text button | 48 hit / auto width | no bg, 12 px h-padding | `--text-1` 16/600, underline none; danger variant `--danger` |
| Icon button | 48 × 48 hit, 24 px icon | no bg; pressed bg `--surface-2` circle 40 px | – |
| Destructive primary | 56 | bg `--danger`, white text (light) / `#121015` text (dark) | 17/600 |

States: pressed = scale .97 + 8 % darker overlay (`::after` black 8 % light / white 10 % dark); disabled = 40 % opacity, no pointer; focus-visible = 3 px `--focus` outline, 2 px offset. Optional leading emoji/icon 20 px with 8 px gap.

### 6.3 Chips (symptoms)
- Height **44 px**, padding 0 16 px, `--r-chip`, gap 8 px, wrap.
- Off: bg `--surface-2`, text `--text-1` 15/500, leading emoji 18 px.
- On: bg `--ink`, text `--on-ink`; keep the leading emoji and add a 16 px ✓ at the end. Transition 150 ms. `aria-pressed`.
- Symptom set and emoji: 🤕 Cramps · 🤯 Headache · 🎈 Bloating · 🍫 Cravings · 💗 Tender breasts · 🫧 Breakouts · 🦴 Back pain · 🔋 Low energy.

### 6.4 Segmented control
- Track: height 48 px, `--surface-2`, radius 16, padding 4 px.
- Thumb: radius 12, `--surface` (light, with shadow `0 1px 3px rgba(0,0,0,.12)`) / `#3A3541` (dark). Slides 200 ms.
- Labels 15/600; unselected `--text-2`, selected `--text-1`. Equal-width segments. `role="radiogroup"`, each `role="radio"`.
- Flow control uses 5 segments: `None · Spotting · Light · Medium · Heavy`. When ≠ None, a 6 px dot in `--ph-period` precedes the label inside the thumb. Text only (no drop icons) to save width; at 360 px each segment is 64 px, enough for "Spotting" at 13 px, so this control uses `--t-foot` 13/600 labels.

### 6.5 Mood grid
- 3 × 3 grid, gap 8 px, full sheet width. Cell: height **84 px**, radius 18, bg `--surface-2`.
- Content centred: emoji **34 px** (`--font-emoji`), 4 px gap, label `--t-foot` 13/500 `--text-2`.
- Order (positive → negative, reading left-to-right, top-to-bottom):
  ```
  😄 Happy       🥰 Affectionate   🙂 Fine
  😴 Tired       🥺 Sensitive      😢 Sad
  😟 Anxious     😤 Irritable      😡 Angry
  ```
- Selected: bg `--surface`, 2 px inset outline `--ink`, label `--text-1` 600, emoji pop animation. Others dim to 55 % opacity while one is selected (keeps the choice obvious). Tap the selected one again to clear.
- `role="radiogroup" aria-label="Her mood today"`; each cell `role="radio" aria-checked` with label "Irritable".

### 6.6 Bottom sheet
- Container: `--surface`, top radius 28, max-width 480 px centred, `max-height: calc(100dvh - env(safe-area-inset-top) - 24px)`.
- **Grabber:** 36 × 5 px, radius 3, `--border` (light) / `#4A4452` (dark), 8 px from top, centred. 24 px tall drag zone around it.
- **Header row** (56 px): title `--t-title2` left; 44 px ✕ icon button right (secondary close, for accessibility). Optional prev/next arrows for date-stepping (log sheet).
- **Detents:** log sheet opens at "content height, up to 92 %". Phase sheet opens at **62 %** (shows summary + playbook) and drags up to 92 %.
- **Sticky footer** (log sheet): `--surface` with top hairline, padding 12 px `--pad` + safe-area, holds actions. Content scrolls between header and footer.
- **Dismiss:** drag down > 120 px or velocity > 0.5 px/ms → close; otherwise spring back. Tap scrim closes (if there are unsaved changes in the log sheet: shows inline "Discard changes?" confirmation – §6.11). Android back / Escape closes.
- Body scroll locked behind sheet (`overflow:hidden` on body + `position:fixed` trick for iOS).
- `role="dialog" aria-modal="true" aria-labelledby=title`. Focus moves to the title on open; trapped inside; returns to the trigger on close.

### 6.7 Evidence chip
- Height 20 px, padding 0 8 px, `--r-chip`, bg `--surface-2`, text `--t-micro` 11/600 `--text-2`.
- Content: dots + word. `●●● Strong`, `●●○ Moderate`, `●○○ Weak` (dots 5 px, filled `--text-2`, hollow 1 px stroke). Shape carries the meaning, not colour.
- Not interactive. Tapping the "What do these mean?" link at the bottom of the phase sheet opens a small explainer sheet.

### 6.8 Calendar cell
- 7 columns; cell width = (content width) / 7 → 50 px at 390; **height 56 px** (meets 48 px target). No gaps; weekday header row 28 px (`--t-micro`, `--text-3`, M T W T F S S, week starts Monday; follow locale `Intl.Locale().weekInfo?.firstDay` if available, else Monday).
- Layers inside a cell (top to bottom):
  1. **Date disc** 36 px circle centred at y = 22 px, date number `--t-sub` 15/500 tabular.
  2. **Mood emoji** 12 px at y = 44 px (only if a mood is logged).
  3. **Phase bar**: 4 px tall, full cell width minus 2 px each side, at bottom (y = 52), radius 2, `--ph-*-track` (past/future predicted) – continuous across a week row so phases read as bands.

| State | Style |
|---|---|
| Default (past) | number `--text-1` |
| Future | number `--text-3`; phase bar at 60 % opacity; not loggable |
| Today | number 700; 2 px ring `--ink` around the 36 px disc |
| Logged period day | disc filled `--ph-period`; number white (light) / `#121015` (dark) 600. Spotting: disc `--ph-period-tint` with 1.5 px solid `--ph-period` ring |
| Assumed period day (start logged, rest inferred) | disc `--ph-period-tint`, number `--text-1` |
| Predicted period day | disc transparent, **1.5 px dashed** `--ph-period` ring (dash 3/3); number `--text-1` |
| Estimated ovulation day | 6 px diamond (rotated square) `--ph-peak` at top-right of the disc (x +14, y −14) |
| Logged symptoms only (no mood) | 4 px dot `--text-3` in the mood slot |
| Pressed | disc bg `--surface-2` (if not otherwise filled), 100 ms |
| Outside current month | hidden (blank cells) – keeps the grid calm |

Cell `aria-label` example: `"Tuesday 8 December. Period, heavy. Mood: Irritable. Phase: Period."`

### 6.9 PIN keypad
- Keys 1–9, then [blank/Face-ID-free empty] 0 ⌫. 3 columns × 4 rows.
- Key: **76 px** circle (72 px below 375 px width), bg `--surface-2`, digit 30/500 tabular `--text-1`; letters omitted (cleaner). Pressed: bg `--border` + scale .94, 80 ms. ⌫ key: no bg, icon 24 px; long-press clears all.
- Column gap 24 px, row gap 16 px → keypad block ≈ 276 × 352 px, bottom edge 32 px above safe area.
- **PIN dots:** 6 dots, 14 px, gap 16 px; empty = 1.5 px ring `--text-3`; filled = `--text-1`. On error: all dots `--danger`, shake, `navigator.vibrate([30,40,30])`.
- Auto-submit on the 6th digit (no OK key).
- Hardware keyboard: digits and Backspace work (desktop testing).

### 6.10 Toast
- Pill, min-height 48 px, padding 12 px 16 px, bg `--ink`, text `--on-ink` 15/500, max-width (content − 2×pad). Centred, `bottom: calc(56px + env(safe-area-inset-bottom) + 12px)` (above tab bar; inside sheets: above sticky footer).
- Optional action at right: text button `Undo` 15/700 in `--on-ink`, no underline, separated by a 1 px divider at 20 % opacity.
- Auto-dismiss 2.5 s (4 s if it has Undo). `role="status" aria-live="polite"`. One at a time; a new one replaces the old.

### 6.11 Confirmation dialog (action sheet style)
Bottom-anchored card, not a centred alert (one-handed). Margin `--pad` from sides, 12 px + safe-area from bottom, radius 24, padding 20.
- Title `--t-headline`, message `--t-body` `--text-2`, then buttons stacked full width: destructive (56, `--danger`) on top, then Cancel (56, `--surface-2`) at the bottom, so the thumb's easiest tap is the safe one.
- **Erase all data** uses a **hold-to-confirm** button: "Hold to erase everything" – press and hold 2 s; a fill bar (white at 25 %) sweeps left→right; releasing early cancels; at 100 % `vibrate(40)`, erase, toast "All clear. Fresh start." Plus a link above: "Export a backup first".

### 6.12 Empty states
Centred block in the space it replaces: 48 px emoji, title `--t-headline`, one line `--t-sub` `--text-2`, then one primary/secondary button. Max width 300 px. (Copy in §9.)

### 6.13 Cards
- Padding 16 px (20 px for the hero card on Insights). Radius 20. Card title row: `--t-cap` eyebrow (e.g. `COMING UP`) `--text-3`, 8 px gap, content.
- Tappable cards show a 16 px chevron `›` `--text-3` at right, pressed scale .98.

### 6.14 Tab bar
- Height 56 + safe-area. Each item: 24 px icon on top, 4 px gap, label `--t-micro` 11/600.
- Inactive: icon + label `--text-3`. Active: icon `--text-1` with a **pill indicator** 56 × 30 px, `--surface-2`, radius 15 behind the icon (Material 3 style, also reads well on iOS), label `--text-1`.
- `role="tablist"`; items `role="tab" aria-selected`. `vibrate(8)` on change.

---

## 7. Screens

All wireframes at 390 × 844 (iPhone 14). `[ ]` = tappable. Measurements are top-down from the top of the safe area.

### 7.1 PIN lock

Shown on cold start and on return after the app was hidden ≥ 60 s (`visibilitychange`), if a PIN is set. App content is not rendered behind it (also put the lock on top before `pagehide` so the iOS app-switcher snapshot shows the lock, not data).

```
┌──────────────────────────────────────┐
│               (status bar)           │
│                                      │
│                 ◯·                   │  app mark 40px (ring + dot), --text-1
│              WATCHOUT!               │  wordmark 15/800, "!" in --brand
│                                      │
│           Enter your PIN             │  --t-title2
│                                      │
│         ●  ●  ●  ○  ○  ○             │  dots, ~y 230
│                                      │
│                                      │
│        ( 1 )   ( 2 )   ( 3 )         │
│                                      │
│        ( 4 )   ( 5 )   ( 6 )         │  keypad, bottom half
│                                      │
│        ( 7 )   ( 8 )   ( 9 )         │
│                                      │
│       Forgot?  ( 0 )    ⌫            │  "Forgot?" text button in empty slot
│                                      │
└──────────────────────────────────────┘
```
- Eye flow: wordmark (brand reassurance) → "Enter your PIN" → dots → keypad (where the thumb already is).
- Wrong PIN: dots turn red + shake + text under dots `Nope. Try again.` (`--danger`, 15/500). After 5 wrong attempts: keypad disabled 30 s, text `Too many tries. Breathe. Try again in 0:30` (live countdown).
- **Forgot?** opens a confirmation (§6.11): title `Forgot your PIN?`, message `There's no account and no server, so there's no reset. The only way in is to erase all data on this phone.`, buttons `Erase and start over` (hold-to-confirm) / `Cancel`.
- Implementation note for dev: store a salted SHA-256 hash (SubtleCrypto), never the PIN. The PIN is a privacy curtain, not encryption – say so in Settings help text.

### 7.2 Onboarding (max 3 steps)

Progress: 3 dots 6 px (active one 20 × 6 px pill, `--ink`) at the top, read-only. All buttons bottom.

**Step 1 – Welcome**
```
┌──────────────────────────────────────┐
│               ● ─ ─                  │  progress
│                                      │
│              ( ring art )            │  static 160px ring, 5 phase arcs,
│                                      │  marker on WATCHOUT!
│              WATCHOUT!               │  28/800 wordmark
│   A cycle tracker for brave gentlemen│  --t-sub --text-2
│                                      │
│  🗓  Know what day of her cycle it is │  3 rows, emoji 24px,
│  🔮  See her next period coming       │  --t-body, 16px row gap
│  🧭  Read the mood forecast & playbook│
│                                      │
│  🔒 Private. Everything stays on this │  --t-foot --text-3
│     phone. No account. No cloud.     │
│                                      │
│  [        Let's go                 ] │  primary 56
│              Skip setup              │  text button 48
└──────────────────────────────────────┘
```

**Step 2 – Her period starts**
```
┌──────────────────────────────────────┐
│               ● ● ─                  │
│  When did her last period start?     │  --t-title2
│  Tap the first day. Add older ones   │  --t-sub --text-2
│  too – more data, sharper guesses.   │
│ ┌──────────────────────────────────┐ │
│ │        December 2026             │ │  compact calendar card
│ │  M  T  W  T  F  S  S             │ │  (same cells as §6.8, 44px tall)
│ │  .  1  2  3  4  5  6             │ │
│ │  7  8 (9) 10 11 12 13            │ │  selected = filled --ph-period
│ │ 14 15 16 17 18 19 20             │ │
│ │ 21 22 ...                        │ │
│ └──────────────────────────────────┘ │
│   [ ‹ ]    2 starts added    [ › ]   │  month arrows 48px + count chip
│                                      │
│  [            Next                 ] │  primary (enabled ≥1 start)
│        I'll add it later             │  text button
└──────────────────────────────────────┘
```
- Tapping a day toggles it as a **period start** (logs flow "Medium" on that day, rest of period is "assumed"). Future days disabled.
- Count chip text: `No starts yet` / `1 start added` / `4 starts added – nice`.

**Step 3 – PIN**
```
┌──────────────────────────────────────┐
│               ● ● ●                  │
│                                      │
│                 🔐                   │  48px
│            Lock it up?               │  --t-title2
│   Add a 6-digit PIN so nobody        │
│   stumbles into her cycle data.      │  --t-sub --text-2
│   You can change this later.         │
│                                      │
│                                      │
│  [         Set a PIN               ] │  primary → PIN setup sheet
│              Not now                 │  text button → Home
└──────────────────────────────────────┘
```
PIN setup sheet: keypad layout from §7.1 in a 92 % sheet: `Choose a 6-digit PIN` → `Type it again` → toast `PIN set. Fort Knox.` Mismatch: `Those didn't match. One more time.` and restart.

### 7.3 Home (Today)

```
┌──────────────────────────────────────┐
│ WATCHOUT!                       [🔒] │  header 48px; wordmark 15/800 left,
│                                      │  lock-now icon btn (only if PIN set)
│            ╭───────────╮             │
│        ╭───┘  DAY      └───╮         │  RING 264px, centre y≈230
│       │        22           │        │  "22" 64px
│       │      of ~29         │        │
│       │  [⚠️ WATCHOUT!  ›]  │        │  phase pill (tappable via ring)
│        ╰───╮           ╭───╯         │
│            ╰─────●─────╯             │  marker
│                                      │
│ ┌──────────────────────────────────┐ │  outlook card (tappable → phase sheet)
│ │ MOOD OUTLOOK                     │ │
│ │ Short fuse, big feelings. Snacks │ │  --t-body, max 2 lines
│ │ and patience.                    │ │
│ │ ──────────────────────────────── │ │  hairline
│ │ COMING UP                        │ │
│ │ 🩸 Period ~Jan 14 · in 7 days    │ │  --t-sub, 1 line each
│ │    ±2 days · medium confidence   │ │  --t-foot --text-3
│ └──────────────────────────────────┘ │
│                                      │
│ [      🙂  How is she today?       ] │  primary 56, bottom zone
├──────────────────────────────────────┤
│  (◉)Today   ▦ Calendar  ▮ Insights ⚙ │  tab bar 56 + safe-area
└──────────────────────────────────────┘
```

Vertical budget at 390 × 844 (safe top 47, bottom 34, tab bar 56 → 707 px usable): header 48 · 16 · ring 264 · 24 · card ~150 · flex space · button 56 · 16 above tab bar. On 360 × 640 the ring shrinks to 216 px and the card text clamps to 2 + 1 lines; nothing scrolls on a phone ≥ 640 px tall. Below that the page scrolls, button stays pinned (sticky bottom).

**Eye flow:** (1) the coloured ring – the only saturated element; (2) the big day number in its centre; (3) phase pill directly below the number, coloured tint ties it to the arc under the marker; (4) the outlook card's first line (largest text after the number); (5) the ink button – highest contrast block, at the bottom where the thumb is. Colour leads the eye in, size orders it, the ink button closes the loop.

**Outlook card content rules**
- MOOD OUTLOOK: one sentence from the current phase (or her pattern when ≥ 3 cycles, e.g. `Usually 😤 around now (4 of her last 6 day-25s). Snacks and patience.`).
- COMING UP: the **next phase change** OR the **next period**, whichever is sooner, plus the period line always:
  - `✨ Peak starts in 3 days`
  - `🩸 Period ~Jan 14 · in 7 days` + sub-line `±2 days · medium confidence`
- Within the predicted period window (or late): COMING UP section is replaced by a **prompt**:
  ```
  │ 🩸 Her period is due. Did it start?  │
  │ [  Yes, today  ] [ Not yet ]         │  2 secondary buttons 48px, 50/50
  ```
  `Yes, today` logs flow Medium for today + toast `Logged. Hot water bottle o'clock.` (`Undo`). `Not yet` hides the prompt until tomorrow.

**Primary button states**
- Not logged today: `🙂  How is she today?`
- Logged today: button becomes **secondary** style: `😤 Irritable today · Edit` (emoji = logged mood; if only symptoms/period logged: `✓ Logged today · Edit`).

**Install hint** (only when not running standalone: `!matchMedia('(display-mode: standalone)').matches && !navigator.standalone`, dismissible, shown max 3 times): small card above the outlook card, `📲 Add WATCHOUT! to your Home Screen for the full app feel.` + `How?` text button → sheet with iOS steps (Share □↑ → Add to Home Screen) and Android steps (⋮ → Install app / Add to Home screen). ✕ dismiss.

**Empty state (no data)**
```
│            ┌ ─ ─ ─ ─ ─ ┐             │  dashed grey ring
│               DAY ?                  │
│             No data yet              │
│            └ ─ ─ ─ ─ ─ ┘             │
│                                      │
│   Tell me when her last period       │  --t-headline
│   started and I'll do the maths.     │
│   Any old dates help too.            │  --t-sub --text-2
│                                      │
│ [     🩸  Add her last period      ] │  primary → log sheet for a date:
```
The button switches to the Calendar tab with a banner `Tap the day her last period started` (past cells pulse-highlight once); tapping a day opens the log sheet for it with flow preset to Medium.

### 7.4 Phase detail sheet

Opens at 62 % height on the current phase; drag up to 92 %. Horizontal swipe on the content (or tapping a tab) switches phase.

```
┌──────────────────────────────────────┐
│               ▬▬▬                    │ grabber
│ [🩸][🌱][✨][🌙][⚠️ WATCHOUT!]   [✕] │ phase tabs: 44px pills, active one
│                                      │ expands to show name, tint bg;
│                                      │ inactive = emoji only, --surface-2
│ ⚠️ WATCHOUT!                         │ --t-title2
│ Days 23–29 · you're on day 22,       │ --t-sub --text-2
│ starts tomorrow                      │ (or "Now · day 2 of 6")
│ Shorter fuse, more sensitive.        │ --t-body 600
│ Tread gently.                        │
│ ┌ HER PATTERN ─────────────────────┐ │ only with ≥3 cycles, --ph-tint bg
│ │ 😤 Logged Irritable on 5 of her  │ │
│ │ last 6 day-25s.                  │ │
│ └──────────────────────────────────┘ │
│ ┌ GENTLEMAN'S PLAYBOOK ────────────┐ │ card
│ │ ✅ DO                            │ │
│ │ Snacks · patience · listen ·     │ │
│ │ reassure · dishes before she asks│ │
│ │ 🚫 DON'T                         │ │
│ │ Start arguments · criticise ·    │ │
│ │ "you're just hormonal" · leave   │ │
│ │ her on read                      │ │
│ └──────────────────────────────────┘ │  ← 62% detent ends about here
│ HER MOOD                             │ group eyebrow --t-cap
│ 💧 Emotions              ●●● Strong  │ row: emoji 22, title 15/600,
│ Most sensitive. Cries more easily,   │ chip right; text --t-body
│ feels things more intensely.         │ --text-2, 12px between rows,
│ ──────────────────────────────────── │ hairline between rows
│ 🧨 Patience              ●●● Strong  │
│ Shortest fuse. Dishes and loud       │
│ chewing suddenly matter.             │
│ ...                                  │
│ What do the dots mean?               │ text button
│ Not medical advice. Not contraception│ --t-foot --text-3, centred
└──────────────────────────────────────┘
```

**Category groups and order** (most useful-in-the-moment first; 18 total):

| Group | Categories (emoji) |
|---|---|
| HER MOOD | 💧 Emotions & sensitivity · 🧨 Patience & irritability · 🌋 Reactions ("overreacting") · 🌀 Stress & anxiety · 🪞 Self-worth, self-doubt & body image |
| YOU TWO | 🫂 Closeness & space · 🗣️ Conflict & communication · 🔥 Sex & desire · 👀 Jealousy & insecurity |
| SAYING YES | 🗺️ Openness to plans & new ideas · 🎲 Impulse & doing things she normally wouldn't · 🛍️ Spending & shopping · 🧠 Thinking & decisions (logic) |
| BODY | ⚡ Energy & body · 🍫 Appetite & cravings · 🛌 Sleep · 🏃 Exercise & activity · 🧴 Skin & looks |

Row titles use short names (Emotions, Patience, Reactions, Stress, Self-worth, Closeness, Conflict, Sex & desire, Jealousy, Openness, Impulse, Spending, Thinking, Energy, Appetite, Sleep, Exercise, Skin).

**Draft text for the new category 18 – 🎲 Impulse & doing things she normally wouldn't** (for the content owner to confirm):
- Period: Low drive for anything new; impulses are about comfort (takeaway, cosy buys). [Weak]
- Fresh start: Curious and up for new experiences; spontaneous plans land well. [Moderate]
- Peak: Most likely to say "yes, let's do it" – spontaneous trips, bold outfits, a bit more risk-taking. [Weak]
- Settling: Prefers the familiar; fewer spur-of-the-moment yeses. [Weak]
- WATCHOUT!: Impulses are emotional – retail therapy, "treat myself", snap decisions to feel better. Not the time to pitch something big you need a sober yes to. [Moderate]

**Phase tabs:** 5 pills in a row, 44 px tall, gap 6 px; inactive pill 44 × 44 (emoji only, `--surface-2`); active pill auto width `emoji + name`, bg `--ph-*-tint`, 2 px bottom accent bar `--ph-*`. Fits 390 px: 4×44 + 6×5 gaps + active ≈ 150 px. The pill of the *current* real phase carries a 6 px dot `--ink` at its top-right ("she's here"). Tabs sit in the top of the sheet, which at 62 % detent is in the middle third – acceptable for a secondary control; swiping anywhere on the content is the primary switching gesture.

### 7.5 Daily log sheet

Opens for a date (today from Home; any past day or today from Calendar). Height: content, max 92 %.

```
┌──────────────────────────────────────┐
│               ▬▬▬                    │
│ [‹]  Today · Mon 21 Dec   [›]  [✕]   │ date stepper (› disabled on today);
│      Day 22 · ⚠️ WATCHOUT!           │ --t-sub --text-2
│                                      │
│ PERIOD                               │ --t-cap
│ [None|Spotting|Light|Medium|Heavy]   │ segmented 48px
│ ↳ Marked as a period start. We'll    │ helper, --t-foot --text-3, appears
│   assume ~5 days unless you log more.│ when this starts a new period
│                                      │
│ HER MOOD                             │
│ ┌────────┐┌────────┐┌────────┐       │
│ │  😄    ││  🥰    ││  🙂    │       │ 3×3 grid, 84px cells
│ │ Happy  ││Affecti.││  Fine  │       │
│ └────────┘└────────┘└────────┘       │
│ │  😴    ││  🥺    ││  😢    │       │
│ │ Tired  ││Sensitiv││  Sad   │       │
│ │  😟    ││  😤    ││  😡    │       │
│ │Anxious ││Irritabl││ Angry  │       │
│                                      │
│ SYMPTOMS                             │
│ [🤕 Cramps][🤯 Headache][🎈 Bloating]│ chips 44px, wrap
│ [🍫 Cravings][💗 Tender breasts]     │
│ [🫧 Breakouts][🦴 Back pain]         │
│ [🔋 Low energy]                      │
│                                      │
│ HOW DO YOU KNOW?                     │
│ [  🤔 My guess  |  💬 She told me  ] │ segmented, default "My guess"
├──────────────────────────────────────┤
│ Clear day         [      Save      ] │ sticky footer: text btn (danger)
└──────────────────────────────────────┘ left 1/3, primary right 2/3
```
- Mood labels are full words; "Affectionate" and "Sensitive" fit at 13 px in a 114 px cell (390 px) and 104 px cell (360 px). If the user's text size is large, labels wrap to 2 lines and cells grow (min-height, not fixed height).
- `Clear day` only shows when the day already has data; it asks via toast-undo rather than dialog: deletes, closes sheet, toast `Day cleared.` `Undo`.
- `Save` enabled when anything changed. On save: `vibrate(15)`, sheet closes, toast `Saved. Noted, gentleman.` Home ring/calendar update in place.
- Date stepper `‹ ›` (48 px icon buttons) lets him backfill several days in a row without closing the sheet; if unsaved changes exist, stepping auto-saves (toast `Saved Sun 20`).
- Source segmented control remembers his last choice as the default.
- Order rationale: Period first (most important for predictions), then mood (the daily habit), symptoms (optional), source (rarely changed). At 844 px tall everything fits without scrolling; on shorter phones the content scrolls while the Save footer stays pinned.

### 7.6 Calendar

```
┌──────────────────────────────────────┐
│ December 2026                        │ --t-title1, read-only, top
│ Day 22 today · period ~Jan 14        │ --t-sub --text-2
│                                      │
│  M    T    W    T    F    S    S     │ weekday row 28px
│      (1)  (2)  (3)  (4)   5    6     │ filled discs = logged period
│  😟   🙂                              │ mood emoji under dates
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬ │ phase bars (period → fresh)
│  7    8    9   10   11   12   13     │
│ 14   15◆  16   17   18   19   20     │ ◆ = est. ovulation
│ 21  [22]  23   24   25   26   27     │ [ ] = today ring; future dimmed
│ 28   29   30   31                    │
│                                      │
│ ● Period ● Fresh ● Peak ● Settling   │ legend: 8px dots + labels
│ ● WATCHOUT!  ◉ logged  ◌ predicted   │ --t-foot --text-2, 2 lines
│ ◆ ovulation (est.)                   │
│                                      │
│                                      │
│  [ ‹ ]       [  Today  ]      [ › ]  │ month nav bar, bottom zone,
├──────────────────────────────────────┤ 48px buttons
│  Today   (▦)Calendar  Insights  ⚙    │
└──────────────────────────────────────┘
```
- Grid: 6 rows × 56 px = 336 px. Month change: horizontal swipe on the grid (threshold 50 px) or the bottom `‹ ›` buttons; `Today` button jumps back (disabled when on the current month).
- Range: back to the earliest logged date − 1 month; forward up to 3 months (to view predictions).
- Tap a past day or today → log sheet for that date. Tap a future day → toast `Can't log the future. Yet. 🔮` (and the day's predicted phase is announced in the toast: `Predicted: ✨ Peak`).
- Long-press (500 ms) a past day → quick toggle "period start" with `vibrate(15)` and toast `Period start added · Undo` – power-user shortcut for entering lots of old start dates fast (matches his data: mostly first days only).
- Legend lives below the grid (read once, then ignored), above the nav bar.
- Eye flow: month title → today's ringed date → coloured period discs/phase bands → mood emojis → legend.

### 7.7 Insights (Predictions)

Scrolling page. Order = what he asks most → least.

```
┌──────────────────────────────────────┐
│ Insights                             │ --t-title1
│                                      │
│ ┌──────────────────────────────────┐ │ HERO CARD (pad 20)
│ │ NEXT PERIOD                      │ │
│ │ Thu 14 Jan                       │ │ --t-hero 40/700
│ │ in 24 days · likely 12–16 Jan    │ │ --t-sub --text-2
│ │ ──────────────────────────────── │ │
│ │ ●●○ Medium confidence            │ │ confidence badge
│ │ 4 cycles logged, varying by      │ │ --t-foot --text-2
│ │ about 3 days.                    │ │
│ │                  How it works ›  │ │ text btn → explainer sheet
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │ THEN
│ │ 🩸 Sat 13 Feb     ±3 days        │ │ 2 rows, 56px each
│ │ 🩸 Sun 14 Mar     ±4 days        │ │ range widens = honest
│ └──────────────────────────────────┘ │
│                                      │
│ ┌ ⚠️ ─────────────────────────────── ┐│ WARNING CARD(S) --danger-tint,
│ │ Possibly a missed entry           ││ icon --danger, title 17/600
│ │ Oct–Nov looks like 2 cycles in    ││ --t-body
│ │ one (56 days). Did you skip one?  ││
│ │ [ Check calendar ]                ││ secondary 48px
│ └────────────────────────────────── ┘│
│                                      │
│ HER NUMBERS                          │ eyebrow
│ ┌───────────────┐┌───────────────┐   │ 2×2 stat tiles, gap 8
│ │ 29 days       ││ ±3 days       │   │ value 28/700 tabular
│ │ Avg cycle     ││ Variation     │   │ label --t-foot --text-2
│ ├───────────────┤├───────────────┤   │
│ │ 5 days        ││ 6             │   │
│ │ Avg period    ││ Cycles logged │   │
│ └───────────────┘└───────────────┘   │
│                                      │
│ HER PATTERN                          │
│ 🩸 Period      😴 Tired · 4/7 logs   │ row per phase: phase emoji+name,
│ 🌱 Fresh start 😄 Happy · 9/12       │ most-logged mood + count
│ ✨ Peak        🥰 Affectionate · 5/6 │
│ 🌙 Settling    🙂 Fine · 6/10        │
│ ⚠️ WATCHOUT!   😤 Irritable · 8/11   │
│                                      │
│ CYCLE HISTORY                        │
│ Dec 15 – now        day 7 · current  │ rows 48px, tappable →
│ Nov 16 – Dec 14     29 days · 5d   › │ calendar at that month
│ Oct 19 – Nov 15     28 days · 4d   › │ outlier lengths marked with
│ Sep 18 – Oct 18     31 days · 5d   › │ ⚠️ and --text-1 600
│ Show all (12)                        │
│                                      │
│ Not medical advice. Not contraception│
└──────────────────────────────────────┘
```
- **Confidence badge**: dots like the evidence chip (●○○ Low, ●●○ Medium, ●●● High) + word, 15/600 `--text-1`. No traffic-light colours (avoids implying good/bad).
- **Her pattern** locked state (< 3 cycles with mood logs): row block replaced by a progress line `Log her mood for 3 cycles to unlock her pattern` + small bar `1 / 3 cycles` (8 px tall, `--surface-2` track, `--ink` fill).
- Warnings sit between predictions and stats (seen without scrolling on most phones). Max 2 shown; if more, `+1 more` expands.
- Each stat tile is not tappable (no chevron). History rows are.
- Empty state (no starts): 🔮 `No crystal ball yet` / `Predictions need at least one period start. Two is better. Six is chef's kiss.` / `[Add a period start]` → Calendar.

### 7.8 Settings

Grouped inset lists (iOS style): card radius 20, rows 56 px (min), row padding 0 16 px, hairline separators inset 16 px, row title 17/400, value `--text-2` right, chevron `›` `--text-3`.

```
┌──────────────────────────────────────┐
│ Settings                             │
│                                      │
│ PRIVACY                              │
│ ┌──────────────────────────────────┐ │
│ │ 🔐 PIN lock                [ ◯━] │ │ switch 51×31 (iOS-like), --ink on
│ │ Change PIN                     › │ │ (only when on)
│ └──────────────────────────────────┘ │
│  Hides the app behind a PIN. It's a  │ footnote --t-foot --text-3
│  curtain, not a vault.               │
│                                      │
│ HER DEFAULTS                         │
│ ┌──────────────────────────────────┐ │
│ │ Typical cycle        [−] 28 [+]  │ │ stepper: 2×44px buttons,
│ │ Typical period       [−]  5 [+]  │ │ value 17/600 tabular
│ └──────────────────────────────────┘ │
│  Used until she has 3 logged cycles. │ range: cycle 21–45, period 2–10
│                                      │
│ APPEARANCE                           │
│ ┌──────────────────────────────────┐ │
│ │ [ System | Light | Dark ]        │ │ segmented
│ └──────────────────────────────────┘ │
│                                      │
│ YOUR DATA                            │
│ ┌──────────────────────────────────┐ │
│ │ ⬇️ Export backup                › │ │ downloads watchout-backup-
│ │ ⬆️ Import backup                › │ │ 2026-12-21.json
│ └──────────────────────────────────┘ │
│  Lives only on this phone. Export now│
│  and then so a lost phone isn't a    │
│  lost history.                       │
│                                      │
│ ABOUT                                │
│ ┌──────────────────────────────────┐ │
│ │ How predictions work           › │ │
│ │ What the dots mean             › │ │
│ │ Version                    1.0.0 │ │
│ └──────────────────────────────────┘ │
│  Not medical advice. Not             │
│  contraception. Every woman is       │
│  different – she's the expert.       │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │      Erase all data              │ │ danger text, centred, own card
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```
- **Import** → file picker (`accept="application/json"`) → confirmation: `Replace everything with this backup? (12 cycles, last entry 3 Dec 2026)` / `Replace` / `Cancel`. Invalid file: toast `That's not a WATCHOUT! backup.`
- **Export** uses `Blob` + `<a download>`; on iOS standalone also try `navigator.share({files})` first (better UX: Save to Files / AirDrop / send to self).
- **Turning PIN off** requires entering the current PIN.
- **Erase all data** → hold-to-confirm dialog (§6.11), title `Erase everything?`, message `All her cycles, moods and settings on this phone will be gone. This can't be undone.`

---

## 8. Visual hierarchy summary per screen

| Screen | 1st | 2nd | 3rd | Tools used |
|---|---|---|---|---|
| Lock | Wordmark | "Enter your PIN" + dots | Keypad | Size, centre axis, empty space |
| Onboarding | Illustration/heading | Explainer lines | Primary button | One idea per step, ink button |
| Today | Coloured ring | Day number | Phase pill → outlook → ink button | Only saturated element = ring; 64 px number; ink block at bottom |
| Phase sheet | Phase name + summary | Her pattern / Playbook | Categories | Tint card for pattern, eyebrows for groups |
| Log sheet | Date | Period segmented + mood faces (emoji = big colourful targets) | Save | Emoji size 34 px pulls the eye; Save is the only ink block |
| Calendar | Month | Today ring + period discs | Phase bands, moods, legend | Filled vs dashed vs tint for logged/predicted/assumed |
| Insights | Next period date (40 px) | Confidence | Warnings, stats, pattern, history | Size jump 40→28→17; warning tint |
| Settings | Group titles | Rows | Footnotes | Standard grouped list, danger isolated at end |

---

## 9. Microcopy

Voice: a mate who's read the research. Warm, a bit cheeky about *him*, never about her. Never "crazy", "hormonal", "irrational", "PMS-ing" in our own voice (only quoted as things not to say).

### 9.1 Global
- App tagline: `A cycle tracker for brave gentlemen.`
- Footer: `Not medical advice. Not contraception.`
- Saved toast (rotate randomly): `Saved. Noted, gentleman.` · `Logged. Knowledge is power.` · `Saved. Future you says thanks.`
- Deleted: `Day cleared.` + `Undo`

### 9.2 Home mood outlook (general, one per phase; content owner may expand)
- 🩸 Period: `Low battery. Comfort mode: warm food, heat pad, zero drama.`
- 🌱 Fresh start: `The good stretch. Upbeat and easygoing – pitch that trip.`
- ✨ Peak: `Top energy and confidence. Date night, compliments, go out.`
- 🌙 Settling: `Slowing down. Cosy nights in beat big plans.`
- ⚠️ WATCHOUT!: `Short fuse, big feelings. Snacks, patience, listen.`

### 9.3 Coming up
- `✨ Peak starts in 3 days` · `⚠️ WATCHOUT! starts tomorrow` · `🌱 Fresh start in 2 days – hang in there`
- `🩸 Period ~Jan 14 · in 7 days` / sub `±2 days · medium confidence`
- Due: `🩸 Her period is due. Did it start?` `[Yes, today] [Not yet]`
- Late: `🩸 About 4 days late. Cycles drift – stress, travel and illness all do it.`

### 9.4 Confidence reasons
| Level | Rule of thumb (for dev) | Copy |
|---|---|---|
| Low | 0–1 complete cycles | `Only one period logged. Using a 28-day average until I learn her rhythm.` |
| Low | 2 cycles | `2 cycles logged. Getting there – a few more and this sharpens up.` |
| Low | ≥3 cycles but SD > 6 days | `Her cycles vary a lot (±7 days), so treat this as a rough window.` |
| Medium | 3–5 cycles, SD ≤ 6 | `4 cycles logged, varying by about 3 days.` |
| High | ≥6 cycles, SD ≤ 3 | `8 cycles logged and very regular (±1 day). Solid.` |
| Medium (downgraded) | recent cycle far off her average | `Last cycle was unusually long, so I've widened the window.` |

### 9.5 Warnings (gentle, never alarming)
| Trigger | Title | Body |
|---|---|---|
| Possible missed entry (cycle ≈ 2× average) | `Possibly a missed entry` | `{Oct–Nov} looks like two cycles in one ({56} days). Did a period go unlogged?` `[Check calendar]` |
| Irregular (variation > 7 days over ≥ 4 cycles) | `Her cycles look irregular` | `Lengths range from {24} to {38} days. Predictions will be rougher. Very common – but if it's new for her, it's worth mentioning to a doctor.` |
| Average outside 21–35 days (≥ 3 cycles) | `Outside the usual range` | `Her average is {38} days. Typical is 21–35. Not necessarily a problem, but worth mentioning to a doctor at her next check-up.` |
| Single unusually short/long cycle | `One unusual cycle` | `{Nov}'s cycle was {19} days, much shorter than her usual {29}. One-offs happen – I've kept it out of the average.` |
| Late > 7 days past range | `Period is {9} days late` | `Could be stress, travel, illness, or other reasons. If she's wondering, she might want to check in with a doctor or take a test.` |
| Period logged > 8 days | `A long period` | `{9} days logged. If that's normal for her, all good; if it's new or heavy, worth a doctor's opinion.` |
| Last entry very old (> 60 days) | `Been a while` | `No period logged since {Oct 3}. Add any you missed and the predictions snap back.` |

### 9.6 Empty states
- Home: `Tell me when her last period started and I'll do the maths.` / `Any old dates help too.` / `[🩸 Add her last period]`
- Calendar (no data): banner `Tap the first day of any past period. Long-press to add starts fast.`
- Insights: `No crystal ball yet` / `Predictions need at least one period start. Two is better. Six is chef's kiss.`
- Her pattern locked: `Log her mood for 3 cycles to unlock her pattern.`

### 9.7 "How predictions work" sheet (short)
`I average the gaps between her period starts (recent ones count more) and add a ±range based on how much they vary. Phases are worked back from the next period: ovulation is about 14 days before it. The more starts you log, the tighter it gets. It's a forecast, not a promise – and never use it as contraception.`

### 9.8 "What the dots mean" sheet
`●●● Strong – consistent in research and very commonly reported.`
`●●○ Moderate – shown in some studies, or commonly reported.`
`●○○ Weak – small or mixed evidence. Many women won't notice it.`
`Every woman is different. After 3 cycles, "Her pattern" shows what you've actually logged.`

---

## 10. Accessibility

- **Contrast:** all text tokens meet WCAG AA (≥ 4.5 : 1) on `--bg` and `--surface` in both themes (values in §3.1). Phase colours are graphics only and always paired with emoji + text.
- **Semantics:** real `<button>`s for everything tappable; `<main>`, `<nav>` (tab bar), headings `h1` per screen title, `h2` per sheet title, `h3` per category group.
- **Labels:** ring (§6.1), calendar cells (§6.8), mood radios ("Irritable"), chips ("Cramps, selected"), segmented radios, icon buttons (`aria-label="Previous day"`, `"Close"`, `"Lock now"`). Emojis used decoratively get `aria-hidden="true"` next to their text label.
- **Focus order:** Today → header lock → ring → outlook card → primary button → tab bar. Sheets: title → controls in visual order → footer → close. Visible focus ring only on `:focus-visible`.
- **Dynamic text:** layout tested at 200 % text. Rules: no fixed heights on text containers (use `min-height`); mood labels and chips wrap; ring number scales with the ring (not text size) but the centre labels scale and the ring grows to max 300 px; tab labels truncate with ellipsis above 150 % and icons remain. Calendar date numbers capped at 20 px (`min(1.25rem, ...)`) so the grid never breaks.
- **Haptics** (`navigator.vibrate` – Android Chrome; silently no-op on iOS Safari): selection 8–10 ms; save 15 ms; long-press action 15 ms; error `[30,40,30]`; erase 40 ms. Wrap in `if ('vibrate' in navigator)`; respect a future "Haptics" toggle (optional, default on).
- **Reduced motion:** §5.3.
- **Screen reader announcements:** toasts via `aria-live="polite"`; PIN errors via `aria-live="assertive"`.
- **Orientation:** portrait-optimised; landscape works as a scrolling single column (no lock needed).
- **Language:** `<html lang="en">`. Dates formatted with `Intl.DateTimeFormat('en-GB'| user locale, { weekday:'short', day:'numeric', month:'short' })` → `Thu 14 Jan`.

---

## 11. App icon & branding

### 11.1 Wordmark
- `WATCHOUT!` set in `--font`, weight 800, uppercase, letter-spacing **0.06em**. Header size 15 px; onboarding 28 px.
- Colour `--text-1`; the `!` in `--brand` (`#E35A14` / `#FF7A33`). No other logo colour.
- Optional mark next to it: 18 px open ring (the icon's ring, monochrome `--text-1`).

### 11.2 App icon (SVG, 512 × 512 master; export 180 px apple-touch-icon, 192 & 512 px manifest, plus 512 maskable)
Discreet: reads as an abstract timer/"o", not as a period app.
- **Background:** full square `#1C1825` (deep plum-ink). For the maskable version keep all artwork inside the central 80 % safe circle (r ≤ 204 from centre).
- **Ring:** circle centre (256,256), r = 150, stroke `#FF7A33`, stroke-width 56, `stroke-linecap: round`, drawn as an arc from 12 o'clock clockwise to ~10:30 (leaving a 45° gap at top-left, like a timer counting up). Path: `M256,106 A150,150 0 1,1 149.9,149.9` (approx.; ends at 315°).
- **Marker dot:** at the arc's end (149.9,149.9): circle r = 34, fill `#FFFFFF`.
- **Centre:** a small exclamation in `#FFFFFF`: rounded rect x 240, y 196, w 32, h 84, rx 16, plus circle cx 256, cy 314, r 17. (Can be dropped for an even more discreet variant – the ring + dot alone.)
- No text in the icon. Home-screen name (manifest `short_name`): `WATCHOUT!` (9 chars, fits under icons on iOS and Android).
- Favicon: same at 32 px with stroke-width 64 and no "!".

### 11.3 Splash / launch
Manifest `background_color #121015` + icon gives Android an automatic splash. iOS: no custom splash images needed; the first paint is the lock screen or Today, both on `--bg`.

---

## 12. Implementation notes for the developer (UI-relevant only)

- **Structure:** one `index.html`; screens are `<section data-screen>` toggled with `hidden`; one sheet container reused (`<div class="sheet" role="dialog">`) whose content is rendered per type.
- **Ring:** build arcs in JS from the phase-boundary formula; helper `arcPath(cx, cy, r, startDeg, endDeg)`; apply ±1.5° gap trim. Draw-in: set `stroke-dasharray = length; stroke-dashoffset = length → 0`.
- **Units:** px for borders/hairlines/ring geometry, rem for type, `dvh/vw` only in the ring clamp.
- **Hit areas:** class `.hit` adds `position:relative` + `::before { inset: -8px }` for small visuals that need a 48 px target.
- **Dark mode tokens** live in one `@media (prefers-color-scheme: dark) { :root:not([data-theme=light]) {…} }` block plus `[data-theme=dark] {…}`.
- **No layout shift:** reserve space for the outlook card and install hint; render the ring at final size immediately (animation only on strokes).
- **Performance:** no frameworks, no images except the icon; total CSS < 20 KB; first paint < 1 s offline (service worker caches the shell).
- **Date math:** treat dates as local calendar days (`YYYY-MM-DD` strings), never as timestamps, to avoid DST/timezone off-by-one on the ring and calendar.

---

## 13. Checklist for "pixel-close"

- [ ] Every tappable element ≥ 48 × 48 px hit area, ≥ 8 px apart.
- [ ] Primary action of each screen in the bottom 25 %.
- [ ] Nothing interactive in the top third except the optional lock icon and sheet ✕.
- [ ] Phase colours only on graphics; every phase shown with emoji + name.
- [ ] Both themes checked; text tokens per §3.1 only.
- [ ] Tabular numbers on all changing figures.
- [ ] Sheets: grabber, swipe-down, scrim tap, back button, focus trap.
- [ ] Reduced motion honoured.
- [ ] Safe-area padding on header, tab bar, sheets, dialogs, toasts.
- [ ] Works at 360 × 640 without horizontal scroll, and at 200 % text.
- [ ] Footer "Not medical advice. Not contraception." on phase sheet, Insights and Settings.
