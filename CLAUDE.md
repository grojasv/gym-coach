# Gym Coach: project rules

Phone-first hub of workout routines, played as a timed script by El Titán (a cartoon luchador in a yellow mask, voice and on-screen cues). Plain HTML/CSS/JS, no build step, GitHub Pages at the root of its own subdomain, https://gym.rvlabs.app/ (relative paths only). The plan, decisions and data schemas are in `SPEC.md`. Structure borrowed from `grojasv/menu-mellis`.

## Files
- `index.html`, `style.css`: the shell and the Lucha Libre poster look (tokens on `:root`, light and dark).
- `app.js`: the hub (routines, exercise library, history) and the wiring of the kit (languages, footer, install, What's new, updates, backup, costumes, secrets). **`VERSION` here must match `CHANGELOG.md` and `CACHE` in `sw.js`.**
- `app.json`: what the app is (id, names, pitch, colours, storage prefix `gym-coach`, the costume anchors, backup). **The source** for the generated head tags, the README header and the manifest's names and colours: edit it, then `node kit/tools/app-json.mjs --write`.
- `kit/`: the RV Labs kit, a vendored copy from rvlabs-skeleton (docs/DEVELOPMENT.md § The kit).
- `player.js`: builds the timeline from a routine and plays it (timestamps, cues, beeps, speech, wake lock), and the end screen's share card (`Kit.share`).
- `speech/`: El Titán's recorded voice ([how it works](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/SPEECH.md)). `phrases.mjs` lists every text he can say, from the data; `npm run speech` records the Spanish and English sentences that are missing (Kokoro `em_santa` and `am_santa`, open source, local; the voice, its delivery and its respellings are in `speech/config.json`) and removes stale ones. Catalan has no clips (no clear male Catalan voice): the phone reads it. **After changing any cue, tip, line, exercise name or routine, run `npm run speech` and commit `speech/`**: `npm test` fails until every Spanish and English sentence has its clip. A word the voice says wrong gets a `respell` in `speech/config.json`, never a change to the text.
- `detail.js`: the exercise explanation (`Detail.html`) and equipment names, shared by the hub's exercise page and the player's info overlay.
- `fx.js`: the fun layer (the intro's look, played by `Kit.intro.play`; hub entrance, step transitions, confetti). Decoration only; never touches timers, speech or data.
- `progress.js`: pure progress rules over the history log (`Progress.series`, `advice`, `latest`).
- `mascot.js`: El Titán as SVG (`Titan.svg(pose)`, `Titan.head()`), UMD so `scripts/make-icons.mjs` can reuse it.
- `data/exercises.json`, `data/routines.json`, `data/lines.json`: all the content. Schemas are in `SPEC.md`.
- `data/news.json`: What's new, written for players (newest first). A release a player would notice gets an entry; `validate.mjs` ties each one to a `CHANGELOG.md` release.
- `raw/`: Guille's private source material (a Gemini chat and his old Código Titán pages). **Gitignored. Never commit or publish it.** `raw/NOTES.md` summarises it.

## The kit (kit/)
- **Never edit anything in `kit/`.** It is vendored and checked: `node kit/tools/check.mjs` (in `npm test` and CI) fails on any change. A fix or a feature goes into rvlabs-skeleton's kit, then comes here with its `scripts/sync.mjs` (`node scripts/sync.mjs ../gym-coach` in the skeleton).
- After a sync: every kit file `index.html` loads goes into `SHELL` in `sw.js`, bump the version, run `npm test`, look at the app.
- `app.json` is the source of the app's identity. Never rename the storage prefix `gym-coach` or any key under it: players' history lives there.
- The app restyles the kit only from `style.css` (tokens and the `kit-*` classes), and passes its own behaviour through the kit's options.
- Costumes: after changing El Titán or `app.json` `costume`, run `node kit/tools/costumes.mjs --out /tmp/costumes.png` and look at every season and pose, light and dark.

## Content rules
- **ES is the source language.** CA (natural Catalan) and EN are translations. Every user-facing string has all 3.
- Cues and lines are spoken (recorded in Spanish and English, text-to-speech otherwise), so keep each one short (under about 12 words), with no emoji and no symbols. Build spoken text from whole sentences: clips are per sentence.
- Posture first: cues are written and reviewed by hand, never generated at run time. No medical claims.
- Routine durations are **computed from the steps**. Never type a total.
- `npm test` must pass before every commit: `scripts/validate.mjs` (data, version, shell, tags), `kit/tools/check.mjs` (the kit is untouched), `kit/tools/app-json.mjs` (everything agrees with app.json), `kit/tools/speech.mjs --check` (every Spanish and English sentence has its clip), `scripts/test.mjs` (timeline, progress rules, backup round trip), `scripts/test-speech-app.mjs` (voice coverage and El Titán speaking in Chrome), `scripts/test-browser.mjs` (real Chrome through playwright-core; `npm install` once) and `scripts/test-phone.mjs` (emulated iPhone and Android). CI runs the same on every push (`.github/workflows/test.yml`, the skeleton's, unchanged). What only a real phone can confirm is in `docs/PHONE-CHECK.md`.
- A timed step's cue `at` values stay below `seconds - 3`, because the last 3 s are the beep countdown.

## Player rules (see SPEC § Player)
- Everything that needs a user gesture (speech, AudioContext, wake lock) happens inside the Start tap.
- Countdowns come from `endAt` timestamps. On `visibilitychange`, catch up with the clock and ask for the wake lock again.
- One mute, `gym-coach.muted`, with two buttons: the player's 🔊/🔇 and the same one in the hub's top bar (`#muteBtn`, app.js; the bar is hidden while the player is open, and redrawn from the stored value on the way back). It silences the voice and the kit's sounds (El Titán's jingle, the win) and their vibration. The timing beeps keep playing: they are the clock, never replaced by kit sounds.
- Kit sounds are for moments only: the jingle on a tap on El Titán on the hub, the win at the end of a workout (after the line being said, before his end lines). Nothing from the kit sounds during a workout, and ordinary taps stay silent.

## Shell
- PWA: `manifest.webmanifest` + `sw.js` (network-first). New files the app needs offline go in `SHELL`.
- Release: `VERSION` in `app.js`, a new section on top of `CHANGELOG.md` (Keep a Changelog + SemVer, `## [x.y.z] — YYYY-MM-DD`) and `CACHE` in `sw.js` (`gym-coach-<version>`), all in the same commit as the change. `scripts/validate.mjs` checks that the three agree. `node kit/tools/release.mjs --patch|--minor --note "…"` does all three (then add the What's new line by hand). Keep the version only in those places: `.github/workflows/kit-update.yml` (the skeleton's, never edited here; `node scripts/sync.mjs --workflow ../gym-coach` in the skeleton) uses the same tool to install a newer kit by itself every day when `npm test` passes.
- Icons and `docs/mascot.svg`: `npm run icons` (Google Chrome through playwright-core). Never edit them by hand; look at them after. The recipe is the kit's (`kit/tools/icons.mjs`): his real head on the flat colour `app.json` `colors.icon`; the name under the icon is `short` ("Gym").
- Tooling is Node and Google Chrome only: no uv, no Python tools.
- The smallest supported screen is 360×640, upright (on its side a phone sees `kit/turn.js` and the workout waits: no sideways phone layouts); below it is not supported or tested. Check 360×640 and 390×844, light and dark, after any UI change. Run with `npm start` (port 8766) or `python3 -m http.server 8766`.
- Commits use the GitHub noreply email (repo-local git config), never a work address.
