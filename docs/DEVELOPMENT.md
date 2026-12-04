# Development

The app is plain HTML, CSS and JavaScript, with no build step.

## Structure
- `index.html`, `style.css`, `app.js`: the hub and the shell.
- `player.js`: the workout player (timeline, countdown, cues, voice).
- `detail.js`: the exercise explanation, shared by the hub and the player.
- `progress.js`: progress rules over the history log (pure, tested).
- `fx.js`: the fun layer (intro, entrances, confetti). Decoration only.
- `mascot.js`: El Titán (SVG).
- `data/`: exercises, routines, hub sections and the mascot's lines.
- `scripts/make-icons.mjs`: generates the app icons and `docs/mascot.svg` from the mascot.

## Run locally
```bash
python3 -m http.server 8766
```
Then open http://localhost:8766/. Add `?intro` to the URL to see the intro again.

## Tests
```bash
node scripts/validate.mjs   # the data files
node scripts/test.mjs       # the player's timeline and the progress rules
```

## Icons
```bash
node scripts/make-icons.mjs             # needs uv (rasterizes the PNGs with resvg-py)
node scripts/make-icons.mjs --svg-only  # only icons/icon.svg and docs/mascot.svg
```

The plan and data formats are in [SPEC.md](../SPEC.md), and the project rules in [CLAUDE.md](../CLAUDE.md).
