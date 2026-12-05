# Development

The app is plain HTML, CSS and JavaScript, with no build step.

## Structure
- `index.html`, `style.css`, `app.js`: the hub and the shell.
- `player.js`: the workout player (timeline, countdown, cues, voice).
- `detail.js`: the exercise explanation, shared by the hub and the player.
- `progress.js`: progress rules over the history log (pure, tested).
- `fx.js`: the fun layer (intro, entrances, confetti). Decoration only. Whether the intro plays is decided by a small script in `index.html`'s `<head>`, before the first paint.
- `mascot.js`: El Titán (SVG).
- `data/`: exercises, routines, hub sections, the mascot's lines and `news.json` (What's new, for players).
- `scripts/make-icons.mjs`: generates the app icons and `docs/mascot.svg` from the mascot.
- `scripts/validate.mjs`, `scripts/test.mjs`, `scripts/test-browser.mjs`: the checks `npm test` runs.
- `scripts/serve.mjs`: a tiny static server for `npm start` and the browser test.

## Run locally
```bash
npm start                    # or: python3 -m http.server 8766
```
Then open http://localhost:8766/. Add `?intro` to the URL to see the intro again.

## Tests
The scripts need Node and Google Chrome only. Run `npm install` once (it installs playwright-core, a dev tool; the app has no dependencies).
```bash
npm test                         # all three below, in order
node scripts/validate.mjs        # the data, the version, the service worker's files, the tags in index.html
node scripts/test.mjs            # the player's timeline and the progress rules
node scripts/test-browser.mjs    # the app in real Chrome: intro, languages, hub, exercise, player, What's new, updates, offline, phone sizes
```

## Icons
```bash
npm run icons                                # the SVGs, then the PNGs drawn by Google Chrome
node scripts/make-icons.mjs --svg-only       # only icons/icon.svg and docs/mascot.svg
node scripts/make-icons.mjs --out /tmp/x     # the PNGs to another folder, to compare before replacing
```

## Releases
One version in three places: `VERSION` in `app.js`, the newest `## [x.y.z] — YYYY-MM-DD` in `CHANGELOG.md`, and `CACHE` in `sw.js` (`gym-coach-x.y.z`).
`scripts/validate.mjs` checks that they agree. A new cache name makes the browser install the new service worker, which deletes the older caches.
The app checks for it whenever it comes back to the screen and reloads once when it takes over, but never while the player is open.
A release a player would notice also gets an entry on top of `data/news.json` (ES, CA and EN, the release's version and date), shown in What's new.

The plan and data formats are in [SPEC.md](../SPEC.md), and the project rules in [CLAUDE.md](../CLAUDE.md).
