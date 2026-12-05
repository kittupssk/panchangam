# Panchangam - Hora Chakram

A single-page Telugu panchangam and daily hora chart, served by GitHub Pages from `index.html`.
Owner: Krishna. Users read it mostly in Telugu, often on phones.

## Files

| Path | What it is |
|---|---|
| `src/hora-chart.html` | **The source. Edit this.** Page body: styles, markup, the calculation engine (script 1, `PJ`) and the app (script 2). |
| `index.html` | **Built file. Never edit by hand.** `npm run build` wraps `src/hora-chart.html` in a full HTML document. GitHub Pages serves it. |
| `data/book-data.js` | Times transcribed from the reference book (30 Oct 2026 – 7 Apr 2027): tithi, nakshatra, yogam end times, varjyam starts, sunrise/sunset, lagna end times (14 Oct 2026 – 6 Apr 2027). |
| `data/book-pages/` | Photos of the book pages the data came from. Check these when a book value looks wrong. |
| `tests/` | `accuracy.js` (engine vs book), `ui.js` (layout/behaviour on desktop, phone, phone sideways, te/en), `paste.js` (WhatsApp paste), `towns.js` (town groups, latitude sunrise for other states), `finder.js` (good-time finder rules, completeness, tara, town offset, both languages). |
| `tools/build.js` | Build / `--check` that `index.html` matches the source. |
| `tools/moodham-gen.js` | Regenerates the Guru/Sukra moudhyam table (uses `astronomy-engine`). |

## Commands

```
npm install && npx playwright install chromium   # once
npm run build        # src/hora-chart.html -> index.html
npm test             # build check + accuracy + UI + paste + towns + finder; must pass before any commit
```
Screenshots from `npm run test:ui` land in `test-output/` (git-ignored). Look at them after any visual change.

## The reference: the book wins

- The reference is a Telugu panchangam book for **Rajahmundry** (lat 17.50, lon 82.45). When the WhatsApp channel and the book differ, **follow the book**.
- The engine is Surya Siddhanta with constants fitted to the book (`MOON_FIX`, `SUN_FIX`, `EOT_K`, `SHIFT_MIN` …). Do not change them without running `npm run test:accuracy` before and after, and only keep a change that improves it.
- Current fit (page minus book): tithi rms ≈1.8 min, nakshatra ≈3.0, varjyam ≈2.9, yogam ≈2.3, sunrise ≈0.8, lagna ≈2.8 (not fitted). A few book entries are known outliers (listed in `tests/accuracy.js` with reasons).
- Sunrise/sunset: Sun's centre, no refraction, at Rajahmundry.
- Varjyam and Amrutakalam: start ghati tables per nakshatra, 4 ghatis long (tables in the source; verified against the book).
- Durmuhurtham, Rahu kalam, Yamagandam: from **actual sunrise to sunset** (day in 8 parts for Rahu/Yama). Not the 6 AM–6 PM convention the channel uses. Pasted Rahu/Yama values are ignored on purpose.
- Abhijit muhurtham: 8th of the 15 day muhurtas (sunrise to sunset). Abhijit lagnam (book's definition): the **4th lagna from the lagna at sunrise**, i.e. 4th rashi from the Sun's rashi at the Rajahmundry sunrise, shown as one item with its full rising period that day (around midday). Not the lagna(s) during the muhurtham window. Lagna is worked out at Rajahmundry (ascendant from sidereal time; ayanamsa = modern tropical Sun − engine Sun, so lagna at sunrise = Sun). The town offset moves both, as the book does for muhurtham lagnas. Lagna end times checked against the book's lagnantha table (1,656 times, 14 Oct 2026 - 6 Apr 2027): rms ≈2.8 min, max ≈5.8; the engine runs ≈2.4 min early on average (likely a small ayanamsa difference plus the book's simplified ~4 min/day table). This is a reference check only: the owner does not want the lagna adjusted to match the book.
- Moudhyam: Guru within 11° of the Sun; Sukra within 10° (8° while retrograde). Precomputed table 2025–2040 from modern positions (may differ from the book by about a day).
- Masam is amanta, named by the rashi the Sun enters; samvatsaram changes at Ugadi.

## Town offset (desantara)

- Towns table follows the book: "+" means earlier, "−" later; local time = Rajahmundry time − offset. Default town Rajahmundry: on a first visit the town box blinks (like the birth nakshatra box) until the reader chooses; the choice is saved on that device. The page never reads or asks for the device location (privacy).
- The offset applies to sunrise, sunset, horas, durmuhurtham, Rahu kalam, Yamagandam, Abhijit muhurtham and lagnam.
- It does **not** apply to tithi, nakshatra, varjyam, amrutakalam, yogam, karanam (they are the same instant everywhere) unless the user ticks the "apply to all" box.
- The day is the **town's** sunrise to its next sunrise (`dayWindow`): it decides which tithis, nakshatras, yogams, karanams, varjyams and amrutakalams are listed for a date, the taras, the masam/paksham line and the green bars. With "apply to all" ticked the shown times already move by the offset, so the real window stays Rajahmundry's.
- Towns are in two groups (`T_GRP`): `te` Telugu states, `in` other Indian states; only Indian towns are listed (no other countries; users can type any offset by hand). The list shows them as తెలుగు రాష్ట్రాలు / ఇతర రాష్ట్రాలు, Rajahmundry first. The saved town is stored with its name so list changes do not shift it. Offsets for added cities = 4 min per degree of longitude from Rajahmundry (81.78 E).
- Sunrise/sunset for a Telugu-state town = Rajahmundry's minus the offset (the book's method). For other-state towns (`in`) the sunrise and sunset come from the town's own latitude and longitude (`latCorr`, added to the Rajahmundry values so `+ offset` still gives the town's time), because far north/south cities can be 30+ minutes off with the offset alone. The header sunrise/sunset boxes show the **selected town's** own times (Rajahmundry value + latitude correction + offset); editing them is in town time, and a town or offset change refills them. `tests/towns.js` checks this.

## Hora

- Day hora = (sunset − sunrise)/12; night hora = (next sunrise − sunset)/12. First hora lord = weekday lord, then Chaldean order: Surya, Sukra, Budha, Chandra, Sani, Guru, Kuja.
- Lord labels: Telugu first syllable; English two letters (Sk for Sukra). Guru/Sukra green, Sani/Kuja red.
- Good times (green bars) use the user's rules from "శుభ సమయాల నియమాలు" (saved per device, take effect only on **Apply**). Defaults: Guru/Sukra/Budha/Chandra hora; no durmuhurtham or varjyam (optional extra checkboxes leave out Yamagandam and Rahu kalam too, off by default, same offset as the panchangam rows); tithi 2,3,5,7,10,11,13 of both pakshas + Shukla Chaturdashi, Purnima, Bahula Padyami; tara 2,4,6,8,9 when a janma nakshatra is set; windows ≥ 5 min.

## Good-time finder (శుభ సమయం వెతకండి / Find a good time)

- Fold-out right after సూచనలు / Guidance. The reader picks a need (land / house registration, gold, new vehicle, travel, job / business, study), a start date (default: the current panchangam day) and a length of 7, 15, 30 or 60 days (default 30), then presses Find; nothing runs before that. No marriage, griha pravesham, upanayanam, medicine, haircut or oil-bath needs.
- **One rules table, `NEEDS`** (nakshatra, weekday, hora lord, tithi lists per need; a missing list = no restriction). The Guidance texts for travel, vehicle, land, gold, study and job (`NEED_TX`) are built from it, so the two never disagree. Change a rule in `NEEDS` only. (Land had no hora rule before; it uses Guru, Sukra, Budha, Chandra.)
- A window = inside one **daytime** hora (sunrise to sunset, the selected town's own times) of an allowed lord, on an allowed weekday, with allowed nakshatra and tithi, clear of Rahu kalam, Yamagandam, Durmuhurtham and Varjyam, at least 15 min (`F_MIN`). With a birth star set, tara 1, 3, 5, 7 are left out; without one tara is ignored and a hint says so. Windows in the same hora that touch (nakshatra/tithi change between two good ones) are merged. The general శుభ సమయాల నియమాలు rules are **not** used here.
- Each day is worked out once (`finderDay`, cached per town/offset/"apply to all"/pasted data) and reused for every need; a 60-day search takes tens of milliseconds. The card, tips and header are built only for the days on screen.
- Results: days with at least one window, in date order, drawn with the 10-day row code (`drowHTML`, `bindRows`: same size, horas, sideways scroll on upright phones, day card). First 10 days, then a "+N more days" button. One header line above each band: weekday dd/mm · nakshatras · tithis · taras that apply during the windows; tapping the date sets the page date. A green bar's tip: time range, hora, Abhijit muhurtham / Amrutakalam (/ Guru Pushya yoga for gold) when overlapped, nakshatra, tithi, tara. Today label, highlight and now line only on the current panchangam day's row. Heading `dd/mm నుండి N రోజుల్లో శుభ దినాలు`; no result gives a plain message suggesting a longer range; a general-suggestions-only line sits under the results.
- Results refresh by themselves when the town, offset, language, birth star or "apply to all" change.
- `tests/finder.js` (part of `npm test`) checks the rules against an independent minute-by-minute scan, tara, completeness, the town offset, the more button, the empty result and both languages; `tests/ui.js` checks band size against the 10-day bands, no sideways page scroll and takes the phone screenshots (`test-output/finder-*.png`).

## Telugu text conventions (follow the book everywhere)

- Time prefixes ఉ. / ప. / సా. / రా. / తె., time as h.mm, a space after the prefix: `ఉ. 6.15`.
- Ranges use ల with spaces: `ఉ. 6.15 ల 7.46`. Next day: ` (+1)` with a space before it.
- హోర (short ఓ), not హోరా — but keep హోరాధిపతి.
- No AM/PM in Telugu. English uses `06:15 AM`.
- No good/bad words (మంచిది/చెడ్డది) in the hora tables. Never mention the book's publisher name on the page.
- Never mention "the book", "పుస్తకం", "గ్రంథం" or the publisher on the page (text, tooltips, notes); say "standard offset" / "reference times" instead. In code comments prefer "reference data" to "the book". The photos in `data/book-pages/` stay for checking calculations.
- Every user-visible string exists in both `I18N.te` and `I18N.en` (longer reference data, such as `GUIDE`, `TARA_FX`, `MASA_RULE`, keeps its own `te`/`en` pair). English is a translation of the Telugu, not a separate wording.
- Hora results (`HORA_FX`, `HORA_INTRO`), tara results and remedies (`TARA_FX`, `TARA_INTRO`, `TARA_RULE`), the Guidance section (`GUIDE`) and the desantara note (`note`) are **our own summaries of several panchangams and astrology references**, not any one book's wording. Tara lords (`TARA_LORD`) are shown as in the Telugu panchangam tradition used for this page, with a note that some panchangams give a different set; tara vehicles and dosha ghadiyas are not shown. The month-result method (`MASA_RULE`) is still the reference panchangam's; no other source for it was found. Keep new reference text in the same spirit: combine sources, write it fresh, Telugu first, English as its translation.
- The bottom note is one "Important Note" section (`discTitle`, heading "ముఖ్య గమనిక" / "Important Note") with two short paragraphs, kept brief: the town offset (`note`, incl. what it applies to and other-state towns) and how values are calculated (`discHow`: Surya Siddhanta, may differ a few minutes from drik websites/apps; Rajahmundry as the standard is said once, in `note`, and the two paragraphs must not repeat each other). `discAdvice` ("all information on this page is for reference only; consult a siddhanti/pandit for muhurtams") follows as a distinct callout (`.imp-note`: accent border, accent-soft background, bold). The current good-time rules are summarised briefly at the top of the "శుభ సమయాల నియమాలు" fold-out, not in the bottom note. The UI test expects 1 heading.
- Headings in the bottom note use `.sub-h` (bold orange). Noto Sans Telugu is loaded at weight 600 so Telugu bold really is bold.

## Layout rules

- Logo (`assets/logo.svg`): the Sun rising from a green lotus (green = good times) above two night arcs. It sits inline before the title in the header (`.brand`, 3.1rem; 2.8rem on phones) and is embedded by `tools/build.js` as the browser-tab icon. When the logo changes, update `assets/logo.svg` and the inline copy in `src/hora-chart.html` together.
- Dark theme only. Telugu is the default language. Default date = the **current panchangam day**: today from the town's sunrise, yesterday's date before it (its night horas hold the current hora). Until the user picks a date, the page follows the clock and moves on at sunrise.
- Panchangam: two columns on wide screens (main details left; yogam, karanam, Rahu kalam, Yamagandam, rashis, Abhijit, moudhyam right), one column on phones.
- Main hora band and 10-day bands are the same size. On upright phones they scroll sideways and start at the current time. Phones held sideways (`html.land-phone`, set from the real screen orientation) show the band first and taller.
- The 10-day section starts from the selected date (default today) and its heading names the start date (`dd/mm నుండి 10 రోజుల పంచాంగం`). The today label, highlight, now line and tara Now chip appear only on the current panchangam day's row, if it is among the 10 days.
- 10-day day card (tooltip): line 1 date · day · sunrise/sunset; line 2 samvatsaram · ayanam · rutuvu · masam · paksham (each item kept on one line); then tithi, nakshatra and the other rows.
- Tarabalam: a day can have 2–3 taras; the one running now is highlighted with a ఇప్పుడు / Now chip (panel and today's 10-day card). "Now" is inside the day from the town's sunrise to the next town sunrise.
- సూచనలు / Guidance fold-out (after the tara section), shown on the page: our own summary of several sources (`GUIDE`): travel (good nakshatras, tithis, weekdays/horas, a vara shoola table with the food custom) household matters (vehicle, house/land, gold, study, job/business) and everyday matters (first wearing of new clothes or jewellery, borrowing and lending money). Nothing about medicine or medical treatment, haircuts/shaving or oil baths (తలంటు) is included, at the owner's request. Tables must fit 390 px. The UI test expects 3 headings, 1 table of 7 rows (vara shoola) and 7 list items.
- Paste box: **hidden on the page** (`hidden` attribute on `#pasteRef`, both languages; code and tests kept, tests unhide it). While hidden, previously saved pasted values are ignored, so everyone sees calculated times (saved values return if the box is shown). When shown, it holds an editable sample in the page's language (the WhatsApp channel's Telugu layout, or its English translation with AM/PM times). Pasting over the untouched sample replaces it; applying the untouched sample saves nothing; the reader accepts either language.
- Sunrise/sunset boxes are read-only text boxes (`.value` stays 24 h "HH:MM") that open a centred analog clock picker (`openClock`): tap the hour, then the minutes, AM/PM buttons, OK/Cancel; fixed position, scaled to fit phone landscape.
- No horizontal scrolling of the page itself at 390 px width.
- The page is also published as a Claude artifact, where the frame grows to full height and blocks geolocation, so never rely on scrolling inside the page or on media queries for orientation.

## How to work

1. Edit `src/hora-chart.html` only. Keep changes small and in the style of the surrounding code.
2. `npm run build`, then `npm test`. Fix anything that fails. Look at the screenshots for visual changes.
3. Work on a branch and commit with a clear message. `index.html` and `src/hora-chart.html` are always committed together.
4. `main` is protected: push the branch and open a pull request (the `release` agent does this). The owner merges it once the `ci` checks pass. Never push to `main`.
5. When a rule above changes, update this file in the same commit.

## GitHub automation

- `.github/workflows/ci.yml` runs `npm test` on every pull request and push to `main`; its `test` job must pass before merging. Screenshots are attached to each run as the `screenshots` artifact.
- `.github/workflows/claude.yml` runs Claude on GitHub when an issue gets the `agent` label, or when someone with write access writes `@claude` in an issue, pull request comment or review. Claude works on its own branch, follows this file and `.claude/agents`, runs the tests and reports back; it never merges.
- Issue templates (`.github/ISSUE_TEMPLATE/`): "Wrong value" (date, town, item, page value, expected value, source, photo) and "New feature". When working from a "Wrong value" issue, check the book data and photos before changing anything; the book wins over the WhatsApp channel.
- When an issue is unclear, ask one clear question in a comment rather than guessing. Put `Fixes #<issue>` in the pull request description so merging closes the issue.
- `.github/workflows/close-linked-issue.yml` closes issue N when a pull request from a `claude/issue-N-…` branch is merged, as a safety net if `Fixes #N` was missed. Still end commit messages for issue work with `Fixes #N`.
