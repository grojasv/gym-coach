# Changelog

All notable changes to Gym Coach. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/). New feature = minor, fix or content tweak = patch.

## [0.25.0] — 2026-12-28
### Added
- Share the app: a button in the footer sends its name and address to somebody (kit 1.9.0).
- Service worker cache `gym-coach-0.25.0`.

## [0.24.0] — 2026-12-28
### Added
- **Upright on phones** (kit 1.8): a phone on its side shows El Titán, a phone that turns and "Turn your phone upright!" (`kit/turn.js`), and the app rests under it until it is upright again. Tablets and computers never see it.
### Changed
- The workout pauses while the phone is on its side and goes on by itself, a set after its 3-2-1.
- The workout's two-column layout for a phone on its side is gone, and with it the two halves of its stage: one column, one fit.
- The manifest's `orientation` is `any`: `portrait` also locked the installed app on a tablet.
- Tests: 1280×720 (tablets, computers) instead of 640×360 and 844×390, and one for the turning screen.
- **Kit 1.8.0** (from 1.7.1). What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `gym-coach-0.24.0`.

## [0.23.3] — 2026-12-28
### Changed
- **Kit 1.8.0** (from 1.7.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `gym-coach-0.23.3`.

## [0.23.2] — 2026-12-23
### Changed
- **Kit 1.7.1** (from 1.6.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `gym-coach-0.23.2`.

## [0.23.1] — 2026-12-23
### Fixed
- Catalan: «Xit», not «Xxt», in the mascot's secret line.
- Service worker cache `gym-coach-0.23.1`.

## [0.23.0] — 2026-12-12
### Added
- Daily missions, XP, levels and unlockable masks for El Titán.
- Boss battles with three phases. Timed work chips away at the boss as you go, and completed sets carry over when you resume.
- Optional bonus rounds after a victory. Your first workout is already saved when you start the next one.

## [0.22.1] — 2026-12-07
### Changed
- **Kit 1.6.1** (from 1.6.0), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `gym-coach-0.22.1`.

## [0.22.0] — 2026-12-07
### Changed
- **El Titán has a new voice, with more energy.** Every Spanish clip (583) is recorded again with Kokoro `em_santa`, a big, deep Latin American voice, open source and run on the computer (kit 1.6.0, `kokoro` in `speech/config.json`). A sentence ending in ! is said faster and higher, the others steadier and lower (`delivery`). Two words get a spelling for the voice only (`respell`): WaterRower and a sentence-opening "Lo".
- **He now speaks English with his own recorded voice too** (582 clips, Kokoro `am_santa`, the same delivery) instead of the phone's. Catalan stays with the phone's voice (and the Spanish recordings when the phone has no Catalan voice): the only free male Catalan voice is too hard to understand.
- **Kit 1.6.0** (from 1.5.1): Kokoro voices, `delivery` and `respell` in `kit/tools/speech.mjs`.
- `scripts/test-speech-app.mjs`: coverage for Spanish and English; English plays his clips and the phone stays quiet.
- Service worker cache `gym-coach-0.22.0`.

## [0.21.2] — 2026-12-07
### Changed
- New address: gym.rvlabs.app
- Service worker cache `gym-coach-0.21.2`.

## [0.21.1] — 2026-12-07
### Changed
- **Kit 1.5.1** (from 1.4.0): the language switch and the speech bubble are now the kit's.
- Fixed: the hub's bubble tail looked like a stray arrow beside the bubble (a separate triangle over the outline, centred on a bubble that grew both ways). The bubble is now the kit's (`kit-bubble`, `data-tail="left"`): the tail is joined to the outline and its middle sits on El Titán's mouth, for one line or three, bare or in a seasonal hat. The hero is a grid whose middle row runs from his mouth to his feet, so the bubble's top is fixed there instead of centred on him. A new line pops out of the tail. The player's bubbles are the kit's too, with no tail.
- The language switch is built by the kit (`L.switcher`), always CA · ES · EN with 44 × 44 taps; `--kit-langs-*` tokens keep its separate square buttons with the gold current language.
- The first open follows the phone: the first of Catalan, Spanish or English in its language list, else English.
- `scripts/validate.mjs` runs the kit's `langProblems` and `bubbleProblems`; new browser tests for the switch, the first-open language and the tail on the mouth.
- Service worker cache `gym-coach-0.21.1`.

## [0.21.0] — 2026-12-06
### Changed
- **Kit 1.4.0** (from 1.3.2): the RV Labs family rules for mascots, icons and the name under the icon ([the skeleton's conventions, § 8](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/CONVENTIONS.md#8-the-mascot)).
- The icon is drawn by the kit's shared recipe (`kit/tools/icons.mjs`): El Titán's real head, bigger, on one flat plum (`#503251`), with a thicker outline; no rays and no rings. A maskable set of its own in 192 and 512, fitted inside the safe circle. The four stars of his cheer pose carry the class `mascot-deco`, so the recipe can tell them from him.
- `docs/mascot.svg` is in the frame all the RV Labs apps share (238 × 220, the same height, the feet on one line).
- New: on the dark theme El Titán wears the kit's thin warm rim (`--kit-rim`, through the app's new `--halo` token) on the hub and in the player, so his navy suit no longer sinks into the page. Nothing on the light theme, and none on the red intro.
- The name under the icon is now `Gym` (it was `Gym Coach`, too long for a launcher's line); an iPhone is told it too (`apple-mobile-web-app-title`).
- Service worker cache `gym-coach-0.21.0`.

## [0.20.6] — 2026-12-06
### Fixed
- **«Técnica de cirujano» twice in a row.** At the end of a workout El Titán says a finish line, then a motto; after «¡Brutal! Hoy has blindado el chasis con técnica de cirujano.» the motto could be «Técnica de cirujano sobre el ego.». He now never picks a motto that shares a word of six letters or more with the finish line in ES, CA or EN (decided on the same line in every language, as Catalan can be said with the Spanish clips), and says no motto when every one would repeat it. No new lines, nothing re-recorded. `Player.mottoChoices`; tested in `scripts/test.mjs` and in the browser's end-of-workout test.
- **The ⓘ exercise names are easier to tap.** A name in a step's title (the exercise, or «Siguiente: …») is now tappable across the whole title and at least 44 px tall (it was 21 px sideways); on the start screen each name is tappable across its whole row. The rows sit 28 px apart, so their areas meet edge to edge rather than reach 44 px, which would take the neighbour's taps. Nothing visible moves, and every other button, the weight field and El Titán keep their own taps. A new browser test walks the start screen and every step of R4 at 360 × 640, 640 × 360 and text at 130 %.
### Changed
- `app.json` `shelf.blurb` is the RV Labs site's blurb.
- Service worker cache `gym-coach-0.20.6`.

## [0.20.5] — 2026-12-06
### Changed
- **Kit 1.3.2** (from 1.3.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `gym-coach-0.20.5`.

## [0.20.4] — 2026-12-06
### Fixed
- **The hat in the champion pose sat on the belt.** Holding the belt over his head (the end screen and the share card), El Titán's seasonal hat was put on the top of his head, which the redrawn belt covers: it showed only above the belt, as if it sat on it. In that pose the hat now sits tilted on his head, in front of the belt and below it (`app.json` `costume.poses.champ`, into `.titan-body`); the belt stays in sight. Checked on the contact sheet for every hat in every pose, light and dark. The browser test draws every pose in every costume and checks that each hat sits on his head and shows at its middle (it fails on 0.20.3).
- **The workout sideways.** At 640 × 360 a set counted in reps needed a scroll to reach **Hecho**, and the last lines of other steps were cut. Sideways (landscape, at most 500 px tall) the player now has two columns: El Titán, his line and the ⏮ ⏸ ⏭ buttons on the left, the exercise (phase, clock, name, target, weight, counter, Hecho) on the right, each half fitted to the screen on its own, so the main action is on the screen without scrolling at 640 × 360 and 844 × 390. The start and end screens use the same columns. Upright nothing changes. The timing beeps and the voice are untouched. A new browser test walks every step of R4 at 640 × 360, 844 × 390, 360 × 640 and 390 × 844.
- **▶ Entrenar** broke over two lines on a routine card that shows its last date at 360 px; it stays on one line.
- An exercise name's ⓘ no longer wraps onto a line of its own.
- Bigger tap areas: ‹ Volver (44 px tall), the brand, and the small buttons (Instala la app, Copiar todo, Borrar, the level-up ✓) at least 40 px. The page has one h1 (the brand), so headings start at the top level.
- Words: the Catalan subtitle of R6 says «Enlairament Titan», as El Titán is called everywhere else in Catalan; English says «padel», not «pádel».
- Docs: the README says what the app does today (voice, sounds, share card, backup, sideways, costumes, kit updates) with new screenshots from `npm run shots` (new: `scripts/shots.mjs`, `scripts/frame.mjs` from the skeleton); docs/DEVELOPMENT.md lists the voice, sound and share modules, the kit updates, the release tool and the sideways layout.
- Service worker cache `gym-coach-0.20.4`.

## [0.20.3] — 2026-12-06
### Fixed
- **A mute on the hub.** Since 0.20.0 El Titán plays his jingle when tapped on the hub, but the only 🔊/🔇 was inside the workout player: who had muted there could not turn sound back on from the hub, and on the hub the jingle could not be muted. The top bar now has the 🔊/🔇 next to the languages. It is the same setting as the player's (`gym-coach.muted`, one stored value: a change in either place shows in the other, and it is remembered between visits): it silences El Titán's voice, the kit's sounds (his jingle, the win, the secrets) and their vibration, and muting stops a sound that is playing. The workout's timing beeps keep playing, muted or not, as before. Its tap is silent. Screen readers hear «Sonido y voz» / «So i veu» / «Sound and voice», pressed while the sound is on; the player's 🔊/🔇 now has the same name (it was «Voz»).
- The browser test checks it: muted on the hub, a tap on El Titán schedules no sound and no vibration, unmuted it plays again; the hub's and the player's buttons show each other's change, both ways, and the choice survives a reload; the countdown beeps still play when muted from the hub; the top bar fits, nothing overlapping, at 360×640 (100, 130 and 160 % text), 390×844 at 160 % and 640×360, in ES, CA and EN, and stays on screen at the bottom of the hub.
- Service worker cache `gym-coach-0.20.3`.

## [0.20.2] — 2026-12-05
### Changed
- **Kit 1.3.1** (from 1.3.0), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `gym-coach-0.20.2`.

## [0.20.1] — 2026-12-05
### Changed
- El Titán gets a refreshed gold mask, more expressive workout poses, and a new look across the app, its icons and share cards.
- Service worker cache `gym-coach-0.20.1`.

## [0.20.0] — 2026-12-05
### Added
- **El Titán has his own jingle** (`app.json` `sound`, played by the RV Labs kit's `kit/sound.js`): a heavy brass fanfare, two low hits, a fifth, a bluesy flat seventh and a held major chord (`C4:0.5 C4:0.5 G4:0.5 Bb4:0.5 C5+E5+G5:2` at 150 bpm, the palette five semitones down). It plays when you tap him on the hub, and a finished workout ends on the kit's `win` (a fanfare that ends on his jingle), after any line he is still saying and before his end lines, so a sound never covers his voice. The secrets sound too (`success`, the party `notice`), and a backup that cannot be read (`error`). Ordinary taps stay silent, nothing sounds before the first tap, Android phones vibrate with the same moments. The player's 🔊/🔇 is the one mute: his voice, these sounds and their vibration. The workout's timing beeps are unchanged and keep playing, muted or not.
- **A share card of the finished workout** (`kit/share.js`): on the end screen, **📤 Share** (when at least one set was done) opens the card first: El Titán as champion in today's costume, the routine's name, the time it took, the sets and exercises done and what he said at the end, in the app's colours with its name and address. Its Share button sends the image where the phone can; elsewhere Save image downloads it and copies the text. Nothing is uploaded.
- **Kit updates by themselves:** `.github/workflows/kit-update.yml` (the skeleton's, unchanged) checks every day for a newer RV Labs kit, and when the tests pass with it, installs it as a patch release and publishes it.
- Service worker cache `gym-coach-0.20.0`.
### Changed
- **On the RV Labs kit 1.3.0** (was 1.2.1): `kit/sound.js` and `kit/share.js` are loaded and in `SHELL`; `kit/tools/release.mjs` bumps `VERSION`, the `sw.js` cache and this file in one go (it made this release). The voice works as before.
- The browser test checks the sounds (nothing before the first tap, the jingle and its vibration on a tap on El Titán, silence on ordinary taps and while muted, no kit sound during a workout, the win at the end after the voice and before his lines) and the card (a 1080 × 1350 PNG with El Titán drawn, the longest routine name and end line fit in Catalan, light and dark, in a costume; Save without `navigator.share`, Share with it; no card when every set was skipped; the end screen and the sheet fit at 360×640, 130 %, 390×844 at 160 % and 640×360).

## [0.19.3] — 2026-12-05
### Fixed
- **El Titán's hat was cut off in the workout.** The player's stage scrolls inside itself, so a seasonal hat rising above him (the Santa hat now) lost its top at the stage's edge, under the progress bar. The player now leaves the room the kit measures for today's costume (`--kit-hat-room`, as a share of his height, a third more for his breathing and pumping) above him on every player screen, in every pose, and dresses him before the step is fitted to the screen, so the auto-fit counts the room. The browser test checks every hat (birthday, New Year, Sant Jordi, Halloween, Christmas) on the start screen, get ready, work, rest and the end, at 360×640, 640×360 and 390×844: the whole hat inside the stage and over no button or bar; and in the intro, on the screen.
### Changed
- **On the RV Labs kit 1.2.1** (was 1.2.0). The voice (`kit/speech.js`) works as before.
- **The smallest supported screen is 360×640** (640×360 sideways), the RV Labs rule. The browser test checks every screen at 360×640, 390×844, 412×915, 640×360 and 844×390, light and dark, with text at 130 % on 360×640 and 160 % on 390×844 (the browser's text-size setting); the phone test adds an Android at 360×640, turned sideways too. The 320×568 checks are gone. The page's base text size is `1rem` (same size), so the phone's text-size setting reaches it.

## [0.19.2] — 2026-12-05
### Changed
- **El Titán has his own voice:** the Spanish clips are recorded again with the Piper voice `es_ES-sharvard-medium` (male speaker), a touch slower (0.95×), so he sounds heavier and no longer like the other RV Labs mascots (`speech/config.json`).

## [0.19.1] — 2026-12-05
### Changed
- **On the RV Labs kit 1.2.0** (was 1.1.0, vendored in `kit/`). The voice (`kit/speech.js`) works as before.
- The room above El Titán for a seasonal hat now comes from the kit, which measures how far today's costume rises above him (`--kit-hat-room-px`), instead of a fixed 34 px for every hat. The browser test checks every hat (birthday, New Year, Sant Jordi, Halloween, Christmas) in every hub pose at 320 and 390 px, clear of the header.
- Opening the app on a link to an exercise no longer uses up the session's intro: the next open on the hub plays it once.
### Removed
- Workarounds the kit now covers: the app's own rule that hid the hub under the intro (kit.css has it, on the class `kit-intro`), the delayed redraw of El Titán so the kit could count the five taps (it counts them even when he is redrawn), and the footer's disclaimer set by hand after every draw (the footer's `before` follows the language).

## [0.19.0] — 2026-12-05
### Changed
- **El Titán has a recorded voice.** His Spanish lines (583 sentences: every cue, tip, line and exercise name the player can say) are clips recorded with Piper, an open-source voice that runs on the computer, so he sounds the same on every phone and offline. In Catalan with no Catalan voice on the phone he says the Spanish line, recorded too. Anything without a clip (English, Catalan with a Catalan voice) is read by the phone's best voice, now ranked instead of the first one found (on Apple devices that was a robotic voice), at a natural pitch.
- The voice is the RV Labs kit's `kit/speech.js` (kit 1.1.0 over 1.0.0, vendored in `kit/`, checked by `kit/tools/check.mjs`). The player keeps its own pacing: lines given while El Titán talks wait their turn, as before. Clips are downloaded in the background a few seconds after the app opens (about 7 MB, skipped with Data Saver), only while no new version of the app is installing (Chrome could otherwise leave the update waiting until the app is closed), and kept in their own cache, `gym-coach-speech`, across releases.
### Fixed
- In Catalan with no Catalan voice, the Spanish line El Titán says instead now names the exercise and the equipment in Spanish too (it used the Catalan name inside a Spanish sentence), and "stop when your form breaks" follows the same rule.
### Added
- **Voz** in the footer's Más sheet: choose which of the phone's voices reads what is not recorded, and try it.
- `npm run speech` records what is missing after a change to the data (`speech/phrases.mjs` builds the list from the player's own timeline). `npm test` also checks the kit copy, that every Spanish sentence has its clip, and the voice in Chrome (`scripts/test-speech-app.mjs`).

## [0.18.1] — 2026-12-05
### Fixed
- **The Santa hat was cut off on the hub** when El Titán's speech bubble was short: the top of the hat went under the header. While he wears a hat the hub leaves room for it (34 px instead of 8 px above him); the browser test checks it at 320 and 390 px.

## [0.18.0] — 2026-12-05
Gym Coach now runs on the RV Labs kit (`kit/`, 1.0.0), the shared parts every RV Labs app uses, and gains what the kit brings.
### Added
- **Seasonal costumes for El Titán:** a Santa hat from 1 December to 6 January, a party hat on his birthday (4 November) and on 1 January, a rose for Sant Jordi, a witch hat at Halloween, sunglasses in summer. They sit on his mask in every pose, light and dark. `?season=none` hides them.
- **Your data (backup and restore):** the footer has a new **Más** link; its sheet saves a copy of everything the app keeps on the phone (history with weights and results, level marks, notes, a workout in progress, settings) to a file, and brings a copy back after saying what it holds and asking. A copy from another app is refused.
- **Secrets:** El Titán reacts to five quick taps on the hub, and there is a party for whoever finds the other one. Never during a workout.
- **`app.json`** says what the app is; `node kit/tools/app-json.mjs` checks that the head tags, the manifest, the README header, `app.js` and `sw.js` agree with it (`--write` fixes them).
- **Phone check:** `scripts/test-phone.mjs` (in `npm test`) runs the main journeys by touch in an emulated iPhone and Android: install help, the installed app, notch and home-bar insets, sideways, bigger text, updates and offline. `docs/PHONE-CHECK.md` lists what only a real phone can confirm.
- **Ready for CI:** `npm test` passes on a plain Ubuntu runner with Google Chrome; the workflow (the skeleton's `.github/workflows/test.yml`, which also runs the kit check) is added in its own commit.
### Changed
- Languages, the install button, the footer, What's new, the changelog page, the update flow and the intro's decision now come from the kit. They look and work as before, with these small differences: the footer's version is plain text and "Novedades" is the link, followed by "Más"; on an iPhone the install help gives the Share → Add to Home Screen steps; the phone's other preferred languages count when choosing one; opening the app on a link to an exercise counts as the session's intro, so it does not play later in that session.
- The saved language is now stored as JSON (`"es"`); a value saved by an older version still reads.
- The README's one-line pitch now matches the link preview's text.

## [0.17.0] — 2026-12-05
### Added
- **What's new** (`#/news`): a short page for players, in ES, CA and EN, from `data/news.json`. The footer now reads "Gym Coach v0.17.0 · Novedades" and leads to it, with a red dot when there is news you have not seen; new news also shows as a card on the hub. Below it, a link opens this technical changelog inside the app (`#/changelog`), offline too. `scripts/validate.mjs` checks the file: all three languages, newest first, each entry tied to a release here and its date.
- **The app updates itself.** It checks for a new version whenever it comes back to the screen, and reloads once when the new version takes over. Never while the player is open (a workout running, paused or on its end screen): it waits until you leave the player. Not on the very first install either. Right after an update, El Titán says which version is running.
### Fixed
- **The hub could flash before the intro.** The intro is now decided in a small script in `<head>`, before the first paint, and the app stays hidden until the intro covers it (a 3.5 s safety timer always shows it). The intro itself and its rules are unchanged.
### Changed
- `scripts/test-browser.mjs` also covers the first frame under the intro, What's new and the changelog, and the update flow with a real service worker (no reload on the first install, none during a running or paused workout, one reload after leaving the player).

## [0.16.4] — 2026-12-05
A tooling release: nothing changes in how the app looks or works.
### Added
- **A small PNG favicon** (`icons/favicon-32.png`) next to the SVG one, for browsers that do not show SVG favicons.
- **`npm test`** runs every check: `scripts/validate.mjs`, `scripts/test.mjs` and the new `scripts/test-browser.mjs`, a smoke test in real Google Chrome (the app loads with no errors, the intro, the language switch, the hub, an exercise, the player, the footer, the service worker and offline, and nothing cut off at 320×568 and 390×844 in light and dark). `npm install` once; the app itself still has no dependencies.
- `npm start` serves the app on port 8766 with Node (`scripts/serve.mjs`); `python3 -m http.server 8766` still works.
### Changed
- **The offline cache is named after the version** (`gym-coach-0.16.4` instead of a counter bumped by hand), so every release replaces it. Older caches are still deleted when the new version takes over.
- `scripts/validate.mjs` also checks that the version in `app.js`, the newest changelog entry and the cache name agree, that every file the service worker lists exists, and the tags in `index.html` and the manifest.
- `scripts/make-icons.mjs` draws the PNG icons with Google Chrome (through playwright-core) instead of uv and resvg-py, and also writes the favicon. The icons were regenerated and look the same.

## [0.16.3] — 2026-12-05
### Changed
- The **RV Labs** link in the footer and the README now goes straight to https://rvlabs.app/, the site's new address.

## [0.16.2] — 2026-12-04
### Changed
- **Link preview in English:** the card (`icons/og.png`) and its `og:description` now say "El Titán, a luchador coach, runs your workout with a timer, voice and posture cues." The image URL carries `?v=2` so chat apps fetch the new card.

## [0.16.1] — 2026-12-04
### Added
- **Link preview:** `icons/og.png` (1200×630, El Titán on gold) and the `og:` and `twitter:card` tags, so a shared link shows a card.
- **A quiet RV Labs link** next to the version line in the footer.
- **`?intro` in the URL replays the intro**, for tests and screenshots.
- `docs/mascot.svg` (made by `scripts/make-icons.mjs`, which now also takes `--svg-only`) and `docs/DEVELOPMENT.md`.
### Changed
- The page title is now "Gym Coach · El Titán", and the description matches the manifest's.
- The README has the shared RV Labs shape: mascot, pitch, phone screenshots, what it does. The technical part moved to `docs/DEVELOPMENT.md`.
- The intro ignores taps while its curtain goes up, so a tap at the very end reaches the hub.

## [0.16.0] — 2026-12-02
### Added
- **Colgado diario (daily hang), in 3 levels:** R13 (4 × 15 s), R14 (4 × 30 s) and R15 (3 × 60 s). They turn the 4-week program from Captain Workout's video "What Happens When You Hang From a Bar Every Single Day" into sets: week 1, weeks 2–3, week 4. Each set starts active and relaxes into passive when the shoulders give out. Rests are Recover (45 s). Never before padel.
- **E29 Cuelgue activo a pasivo** (effort `hard`). All three levels use it, so the "2 Easy in a row" mark tells you when to move up a level.
### Changed
- **R9 (hand grip) moves to 📦 Más rutinas → Rápidas.** The hang levels take its place in ⭐ Mis rutinas.

## [0.15.0] — 2026-12-01
### Changed
- **Every workout step fits the screen, with no scrolling.** The player shrinks El Titán, the timer, the big numbers and the gaps until the step fits (down to half size), and grows them back on the next step. On an installed iPhone 13/14 the screen loses about 93 px to the notch and the home bar, and rests and reps sets overflowed by up to about 190 px. The text keeps its size.
- The compact text layout now starts at 700 px tall screens (was 600), so an installed iPhone SE fits too. The hub still scrolls, as before.

## [0.14.1] — 2026-12-01
### Changed
- **Negative pull-ups: 3 in a row per set**, 5 s down each, with counted cues (27 s set). In R7 (and so R1): 2 sets instead of 3 single ones. In R6: one set of 3 in a row instead of 3 separate negatives.
- **Dip negatives in R7 (and R1): 2 sets instead of 3.** The third was almost impossible to do well.
- **Ab wheel in R5 (and R1): 45 s per set** instead of 30, still 2 rounds. R5's summary now says two rounds (it said three since 0.12.1).
- New lengths: R1 70.5 min (was 71.3), R6 15 (16.5), R7 7.7 (9), R5 4.7 (4.2).

## [0.14.0] — 2026-12-01
### Changed
- **Four rest types instead of a different time on every step.** The player now works out each rest from the set just done and the next one, and the type fixes the length and what El Titán says:
  - **Change (90 s):** a new block on other equipment. Put away and set up, drink some water, next up, a tip.
  - **Recover (45 s):** after a hard set (pull-ups, negatives, dips, press, squat, deadlift, ab wheel, pike push-ups). "Breathe", then "same again, set N of M", or the next exercise.
  - **Between (30 s):** after a normal set, or other equipment inside a block. Stretch a bit, next up, a tip.
  - **Flow (10 s):** after a light move (mobility, stretches) on the same equipment. Just the next name.
- Each exercise has an `effort` (light / normal / hard). `restAfter` and `restBetweenRounds` are removed from the routines. A step can still force a type with `rest`. The rest screen shows its type ("Cambio y agua", "Recupera", "Estira", "Enlaza").
- New lengths: R1 71 min (was 66.5), R4 37, R10 16.5, R6 16.5 (was 18), R9 3.5, R7 9; the rest barely move. Guille accepted R1 at 71 min. A workout saved mid-way before this update starts over.

## [0.13.0] — 2026-12-01
### Added
- **A 3-2-1 before a paused set starts again.** After ▶ (or closing the 📝 note) on a set, the clock stays stopped for 3 seconds so you can get back into position: a big number over El Titán, a beep each second, a short "back in position" line, then the go beep. ⏸ during the 3-2-1 cancels it. A rest or get-ready step resumes at once. New line pool `ready` in `lines.json`.

## [0.12.2] — 2026-11-14
### Fixed
- **The Start button was hidden on every routine.** The app-open intro's full-screen style also matched the player's intro screen, which covered Start. The intro overlay now has its own class (`fx-intro`). Found with a full R1 run; nothing else was broken.

## [0.12.1] — 2026-11-13
### Changed
- **Core in R1 (R5): 2 rounds instead of 3.** R1 now takes 66.5 min, shown as 67 (it was 69). Guille accepts R1 above 60 min; nothing else is cut.

## [0.12.0] — 2026-11-13
### Added
- **An intro when the app opens:** El Titán drops into the ring and the title slams in. A tap skips it; it plays once per app open, on the hub only.
- **A livelier hub:** a sunburst behind El Titán, who breathes, blinks and strikes a pose when tapped; striped routine cards; buttons react to a press.
- **In the player:** each new step animates in, and the end screen has confetti and a new pose with the belt held overhead.
### Changed
- The animations live in a new `fx.js`, decoration only: it never touches timers, speech or data, and nothing runs with reduced motion. The service worker cache is bumped to v6.

## [0.11.0] — 2026-11-13
### Added
- **Pick up an interrupted workout.** The player saves where you are on every step. If the app closes, the page reloads or you leave by accident, the hub shows **⏸ Entreno a medias** with Continuar and Descartar, and the routine's start screen offers **Continuar** (the set or rest you were on starts again) or Empezar de cero. It keeps finished sets, the weight, ratings and results for 6 hours; after that it goes to the history as partial.
- **Results per set.** A strict pull-up has **✔ Hecho** and **✗ No salió**. Every other reps set has a **Hechas − N +** counter, pre-filled with your last number.
- **📈 Progreso on the hub:** per exercise, the last session ("2 de 3", or "58 reps (20 · 20 · 18)") and a small trend line. Two rules flag the next step: every single came out twice in a row → try doubles; the top of the range in every set twice in a row → make it harder.
- **Tests:** `node scripts/test.mjs` checks the player's timeline (order, rests, durations, set-up and put-away, the weight question) on a made-up routine and on every real routine, plus the progress rules.
### Changed
- The progress rules live in a new `progress.js`. The service worker cache is bumped to v5.

## [0.10.1] — 2026-11-12
From a full run of R1 (64 min, every set, with pause, ⓘ, ⏮ and the screen off).
### Fixed
- **Rests no longer pile up lines.** On entering a rest, El Titán queued four or five lines at once (rest, put away, set up, next up, a tip). The last ones started up to 12 s late and ran into the next set, where they were cut off or talked over the reps target. Now they're said one at a time, and a line that no longer fits before the 3-2-1 countdown is skipped (it's on screen anyway).
- A "Recoge …" line at the start of a timed set is no longer cut off by the set's first cue.

## [0.10.0] — 2026-11-12
### Added
- **El Titán gives posture tips during reps sets** ("Codo pegado y hombro lejos de la oreja", "Abdomen firme…"). They come from each exercise's own tip list, one every 12 s or so while he's quiet, and stop at the target time. Long timed sets (the rower) get tips in their quiet stretches too. More time, more tips; each set goes through the list once.
### Changed
- **Short steps say only what fits.** The 5 to 6 s negatives (E5 in R6 and R7) had five or six cues that cut each other off. Now each has two: one as you start lowering, one to land. `validate.mjs` checks that every timed cue can be said before the next one starts.
- **Tips read numbers and symbols in words** ("tres segundos", not "3 s"; no ° or %), so the voice says them right. E10, E11, E12, E13, E14, E16 and E23.
- **More shoulder and core reminders** in the tips of E11, E25, E26 and E28.

## [0.9.1] — 2026-11-10
### Changed
- **R6 rests match R1:** 60 s between strict pull-ups (it was 90) and 45 s after the scapular pull-ups (it was 60). R6 now takes 18 min (it was 20).

## [0.9.0] — 2026-11-10
From Guille's feedback after a full R1.
### Added
- **📝 Notes mid-workout.** A 📝 button on every set and rest. On a rest: Corto / Largo; on a set: Fácil / Duro; plus an optional text. It pauses while you write. Everything is listed in the hub under **📝 Notas**, with **Copiar todo** to paste it to Claude, and **Borrar**.
- **A time on every reps set.** Its estimate counts down beside "¡A tope!" and then shows overtime. Hecho still moves on, so the whole routine has a timeline.
- **Set up and put away.** El Titán says and shows "Prepara el remo / la torre / las mancuernas / la rueda" before the first use, and "Recoge …" after the last.
### Changed
- **One weight for the dumbbells.** It's asked once, when the dumbbells come out, and kept for the whole workout. The rep-range hint now says to lower in 3 seconds instead of going up in weight.
- **R4 ranges retuned for one weight:** goblet squat 20–25, one-arm row 12–15, Romanian deadlift 15–20; shoulder press, triceps and reverse fly 8–12.
- **Shorter tower rests in R1 (R7):** 60 s between strict pull-ups (it was 90) and 45 s after the scapular pull-ups (it was 60). R1 stays at 69 min, because the new R4 ranges take longer.
### Fixed
- **The phone's back button** no longer ends the workout. It closes the explanation or note first, then asks before leaving.

## [0.8.0] — 2026-11-07
Applies the goals review agreed on 2026-11-07, most important first.
### Changed
- **Pull-ups: from 1 to 2–3.** The new exercise **E28 Dominada estricta** is done one rep at a time: tap Hecho, then rest 90 s.
  - **R7** (and so R1 on Monday and Friday) now runs scapular pull-ups (E24) → **3 strict singles** → 3 pull-up negatives (it was 5) → dip negatives. It's renamed "Dominadas y negativas".
  - **R6 is your pull-up day:** active hang + scapular pull-ups → **4 strict singles** → 3 negatives → dips and knee raises → stretches. E6 and E8 are gone from it.
- **Grip:** R9 is now the hand grip you do while walking your steps: Monday, Thursday and Friday, never before padel.
- **The hub shows your routines first:** R1, R6, R12 and R9 sit open at the top, and everything else is inside a closed **📦 Más rutinas**.
- **Rep ranges in R4:** for example "15–20 reps" for the goblet squat. The screen reminds you: "¿20 en todas las series? La próxima, sube peso."
### Added
- **R12 Torre suave** (13 min): mobility and stretches with no hanging or gripping, for Wednesday morning before padel or the day before R1.
- El Titán has his own lines for single-rep sets.
### Fixed
- **Short phones:** a player screen with a rep range and weight no longer runs under the controls. Screens scroll, and on short phones the rep screen hides El Titán so Hecho stays in view.

## [0.7.0] — 2026-11-07
### Added
- **Tap an exercise name in the player to see how it's done.** It works on the set, on the rest screen ("Siguiente: …") and in the start list. The timer pauses while the explanation is open; close it and tap ▶ to carry on.
### Changed
- The exercise explanation now lives in `detail.js`, shared by the hub's exercise page and the player, so the two can't drift. The service worker cache is bumped to v4.
### Fixed
- E20 Rotación de muñecas no longer says 30 s per side; R6 does it for 45 s, so it now says "half the time".
- **A paused countdown now shows the time left.** Before, pressing ⏸ redrew the clock and ring at the full step length until you resumed.

## [0.6.1] — 2026-11-07
### Changed
- **More upper-back work in R4 (and so in R1):** the new **E27 Pájaro con mancuernas** (bent-over reverse fly) joins the triceps-and-curl superset, which is now called "Brazos y espalda alta". In hard sets, pushing and pulling are now even. R1 computes to 64 min, R4 to 33 min.

## [0.6.0] — 2026-11-07
### Changed
- **R1 Entreno completo uses all your equipment and lasts about 60 min** (it was 47). Mobility R2 → rowing R3 → **tower R7** (dominada and fondos negatives) → strength R4 → core R5 → **stretches R11**.
- **R4 Fuerza con mancuernas:**
  - Adds back pulling with the new **E25 Remo con mancuerna a una mano**, and a hip hinge with the new **E26 Peso muerto rumano**.
  - Rests between exercises go from 45 s to 30 s.
  - Triceps and curl now form their own **Brazos** block of 2 rounds, as a superset.
- **R3 Remo técnico**: 12 → 10 min, with the cues spread over the new length.
- **R5 Core: rueda y rodillas**: each round adds E9 knee raises after the ab wheel.
### Added
- **R11 Estiramientos finales** (Fase 4): passive hang plus chest and lat stretches.
### Fixed
- The start screen scrolls when a routine has many exercises, instead of cutting off the top and bottom.

## [0.5.0] — 2026-11-06
### Added
- **Level-up marks**, to remember what was too easy:
  - The end screen asks how each exercise felt: 😌 Fácil / 💪 Bien / 🥵 Duro. It's optional, and a second tap clears it.
  - An exercise marked easy **2 times in a row** gets an **⬆ subir** tag in the library and on its page. Routines that use it show **⬆ N**.
  - A **Para subir** list on top of the hub shows each one with "Fácil ×2" and the routines where you rated it. Once it's adjusted, tap **✓ Ajustado**.

## [0.4.1] — 2026-11-06
### Changed
- **R6 Circuito de torre is now 15 min, with more real work at the tower** (it was 12 min, half of it rest):
  - New exercise **E24 Dominada escapular**: 5 counted reps right after the first hang.
  - A 3rd **E5 dominada negativa**.
  - **E7 fondos negativos** (3 counted reps) after the parallel-bar hold.
  - E20 wrist rotations go from 60 s to 45 s.

## [0.4.0] — 2026-11-06
### Added
- **Reference numbers:** every exercise has a stable number E1–E23 and every routine R1–R10, shown as a small tag before the name on the hub, the exercise page and the player. Say "update E7" or "add a round to R4". Numbers are the `n` field in the data, never reused; `validate.mjs` checks they are unique.
- SPEC: the project's two directions, improving the tool and improving the trainings.

## [0.3.0] — 2026-11-04
### Changed
- **Routines now sit in 4 folding groups** (`data/groups.json`), each with an emoji, a colour and the lengths of its routines:
  - 🧩 Código Titán: the full session first, then its 4 phases.
  - 🧗 Torre y dominadas.
  - ⚡ Rápidas.
  - 🌿 Descarga.
- **Plain names that say what each routine is**, for example "Fuerza con mancuernas", with your Titán name underneath ("Fase 2 · Bloque de fuerza"). The player's start screen shows both.
- **Equipment chips** on each routine card (Remo, Mancuernas, Barra…), computed from its exercises. The card's side stripe uses its group colour.
- Groups start closed, and the ones you open (routines and library) stay open, even after you close the app.

### Removed
- The 0.1.0 demo routine "Mini: cuelgue activo". Micro-dosis covers hangs.

## [0.2.2] — 2026-11-04
### Fixed
- Coming back to the hub from an exercise or a routine keeps your scroll position and the library sections you had open, instead of jumping to the top.

## [0.2.1] — 2026-11-04
### Fixed
- A new release now shows the next time you open the app. Before, the browser could keep old files for up to 10 minutes, because GitHub Pages caches for 10 min and the service worker fetched through that cache. It now checks with the server on every request (`cache: 'no-cache'`), and `CACHE` is v2.

## [0.2.0] — 2026-11-04
### Added
- **Your Código Titán content:** 22 new exercises (23 in total), each with how-to, posture cues, common mistakes and safety notes, in ES / CA / EN. They come from your V3.7 page and your chat.
- **10 new routines.** The 4 phases of Código Titán V3.7, each as its own routine: Despertar el chasis, Motor WaterRower, Bloque de fuerza, Sello de hierro. Plus "Código Titán completo", built from those 4, and:
  - Despegue Titán, your script with its per-second cues (really about 12 min)
  - Torre: negativas (Mon/Fri)
  - Comodín de descarga
  - Micro-dosis entre tareas
  - El Apretón de Titán
- **Routines can include other routines** (`{ "routine": "<id>" }`). The full routine card lists its phases.
- **"To technical failure" sets:** no number, just stop when your form breaks and tap Done.
- **Short counted steps** (such as a 5 s negative) can turn off the 3-2-1 beeps.
- `scripts/validate.mjs` checks all the data: 3 languages everywhere, exercise ids, cue timing, cue length and include cycles.
- The exercise library is grouped by equipment into folding sections.

### Fixed
- A timed cue now interrupts any speech still running, so the voice stays on the clock.
- Opening another routine, or an exercise page, while the player is open no longer jumps back to the hub.
- "1 set" instead of "1 sets".

## [0.1.0] — 2026-11-04
### Added
- Skeleton, built on menu-mellis: plain HTML/CSS/JS with no build step, GitHub Pages, installable PWA (network-first service worker), CA / ES / EN with the choice remembered, and the version in the footer.
- **El Titán**, a cartoon luchador in a yellow mask, drawn as SVG in 4 poses (idle, work, rest, cheer). He moves his mouth while he talks. The app icons are generated from the same drawing.
- **Hub:** routines with a duration computed from their steps, an exercise library (how to do it, posture cues, common mistakes, safety), and the last 5 workouts.
- **Player:** runs a routine as a timeline (get ready, work, rest, … victory). It has a countdown ring, beeps at 3-2-1, timed cues, Done for reps sets, a dumbbell weight field, pause, skip, previous, and voice on or off. The screen stays on (Wake Lock). The clock follows timestamps, so it catches up after the screen locks.
- **Voice:** Web Speech API, with a Spain gym-bro tone and a luchador flavour (`data/lines.json`, 14 moments × 3 languages). It falls back to a Spanish voice when the phone has no Catalan one.
- **History:** a basic log on the phone (date, routine, done or partial, weights).
- Example content: one exercise (`cuelgue-activo`) and one mini routine (3 × 15 s hangs).
