# Development

The app is plain HTML, CSS and JavaScript, with no build step.

## Structure
- `index.html`, `style.css`, `app.js`: the hub and the shell, on the RV Labs kit.
- `app.json`: what the app is: the source of the head tags, README header, manifest names and colours, the costume and the backup.
- `player.js`: the workout player (timeline, countdown, cues, voice).
- `detail.js`: the exercise explanation, shared by the hub and the player.
- `progress.js`: progress rules over the history log (pure, tested).
- `fx.js`: the fun layer (intro, entrances, confetti). Decoration only. Whether the intro plays is decided by `kit/intro.js` in `index.html`'s `<head>`, before the first paint; `fx.js` plays it with `Kit.intro.play`.
- `mascot.js`: El Titán (SVG).
- `data/`: exercises, routines, hub sections, the mascot's lines and `news.json` (What's new, for players).
- `scripts/make-icons.mjs`: a few lines round the kit's shared recipe (`kit/tools/icons.mjs`). The icon is El Titán's real head on one flat colour (`app.json` `colors.icon`), with a maskable set of its own; `docs/mascot.svg` is the whole mascot in the frame all the RV Labs apps share. Detached decoration in the drawing (the cheer pose's stars) carries the class `mascot-deco`, so the icon leaves it out.
- `scripts/shots.mjs` (`npm run shots`): the README's `docs/phones.png` (intro, hub, a timed set; framed by `scripts/frame.mjs`, the skeleton's).
- `speech/`: El Titán's recorded Spanish voice (`npm run speech`; [how it works](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/SPEECH.md)).
- `kit/`: the RV Labs kit (below). Never edited here.
- `scripts/validate.mjs`, `scripts/test.mjs`, `scripts/test-speech-app.mjs`, `scripts/test-browser.mjs`, `scripts/test-phone.mjs`: the checks `npm test` runs, with `kit/tools/check.mjs`, `kit/tools/app-json.mjs` and `kit/tools/speech.mjs --check`.
- `scripts/serve.mjs`: a tiny static server for `npm start` and the browser test.

## Run locally
```bash
npm start                    # or: python3 -m http.server 8766
```
Then open http://localhost:8766/. Add `?intro` to the URL to see the intro again.

## The kit
`kit/` is a vendored copy of the RV Labs kit from [rvlabs-skeleton](https://github.com/grojasv/rvlabs-skeleton) (its `docs/KIT.md`
is the guide). It does the parts every RV Labs app shares; the app passes its own behaviour through the options:

| Kit module | In Gym Coach |
|---|---|
| `intro.js` | `data-id="gym-coach"` in `<head>`; `fx.js` plays El Titán's intro with `Kit.intro.play` |
| `i18n.js` | ES, CA, EN; the switch in the header; key `gym-coach.lang` |
| `update.js` | `isBusy: () => !!player`: never reloads while the player is open; `route()` calls `Kit.update.apply()`; `justUpdated` keeps `gym-coach.version` |
| `news.js` | What's new (`gym-coach.newsSeen`) and the changelog page; the page keeps the app's heading |
| `footer.js`, `install.js` | the disclaimer (`before`), the install button (`btn small`), the version line, **Más** |
| `backup.js` | "Tus datos" in Más: every `gym-coach.*` key but `version` (`app.json` `backup.skip`) |
| `season.js` | `app.json` `costume`: inside `.titan-face`, mode `on`, the pose from `titan-<pose>`; holding the belt (`champ`) the hat sits tilted on his head in front of the belt (`poses.champ`, into `.titan-body`) |
| `secrets.js` | `#heroMascot`, the `secret` pool of `data/lines.json`; busy while the player is open |
| `speech.js` | El Titán's voice in the player: the recorded Spanish clips in `speech/`, the phone's voice otherwise; the voice picker in Más |
| `sound.js` | `app.json` `sound`: his jingle on a tap on the hub, the `win` at the end of a workout; muted by the one 🔊/🔇 (`gym-coach.muted`); the timing beeps are the player's own |
| `share.js` | the end screen's Share: the card of the finished workout (El Titán as champion, in today's costume) |

New kit releases arrive by themselves: `.github/workflows/kit-update.yml` (the skeleton's, unchanged) checks every day and, when
`npm test` passes with the newer kit, installs it as a patch release. By hand, in the skeleton: `node scripts/sync.mjs ../gym-coach`
(only `kit/` changes), then add any new kit file to `SHELL` in `sw.js`, bump the version and run `npm test`. CI checks the copy
against `kit/MANIFEST.json`.
```bash
node kit/tools/check.mjs                         # kit/ is the released copy, untouched
node kit/tools/app-json.mjs [--write]            # app.json and every place that repeats it agree (--write fixes them)
node kit/tools/costumes.mjs --out /tmp/c.png     # El Titán in every costume and pose, light and dark: look at it
```
Add `?season=christmas` (or `summer`, `halloween`, `none`…) to the URL to see a costume.

## Tests
The scripts need Node and Google Chrome only. Run `npm install` once (it installs playwright-core, a dev tool; the app has no dependencies).
```bash
npm test                         # all of the below, in order
node scripts/validate.mjs        # the data, the version, the service worker's files, the tags in index.html
node scripts/test.mjs            # the player's timeline, the progress rules and the backup round trip
node scripts/test-browser.mjs    # the app in real Chrome: intro, languages, hub, exercise, player, What's new, costumes, backup, secrets, updates, offline, phone sizes
node scripts/test-phone.mjs      # emulated iPhone and Android, touch only: journeys, install help, installed app, safe areas, sideways, bigger text, updates, offline
```
CI (`.github/workflows/test.yml`, the skeleton's, unchanged) runs the kit check and `npm test` on Ubuntu with Google Chrome.
`docs/PHONE-CHECK.md` lists what only a real phone can confirm.

## Screens
The smallest supported phone is 360 × 640 (640 × 360 sideways). Upright the player is one column; sideways (landscape, at most
500 px tall) it is two: El Titán, his line and the transport buttons on the left, the exercise, its clock and its buttons on the
right (`style.css`, the end of the file), each half fitted on its own (`fit()` in `player.js`).

## Icons
```bash
npm run icons                                # icons/, docs/mascot.svg and the manifest's icon list, drawn by Google Chrome
node scripts/make-icons.mjs --out /tmp/x     # the same to another folder, to compare before replacing
```

## Releases
One version in three places: `VERSION` in `app.js`, the newest `## [x.y.z] — YYYY-MM-DD` in `CHANGELOG.md`, and `CACHE` in `sw.js` (`gym-coach-x.y.z`).
`node kit/tools/release.mjs --patch|--minor --note "…"` bumps all three at once.
`scripts/validate.mjs` checks that they agree. A new cache name makes the browser install the new service worker, which deletes the older caches.
The app checks for it whenever it comes back to the screen and reloads once when it takes over, but never while the player is open.
A release a player would notice also gets an entry on top of `data/news.json` (ES, CA and EN, the release's version and date), shown in What's new.

The plan and data formats are in [SPEC.md](../SPEC.md), and the project rules in [CLAUDE.md](../CLAUDE.md).
