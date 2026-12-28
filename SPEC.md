# Gym Coach: spec (v1)

A phone-first hub of workout routines. El Titán, a cartoon Mexican luchador in a yellow mask, plays each routine as a timed
script: get ready → work → rest → next exercise. He shows each cue on screen and speaks it aloud, always encouraging and
always putting correct posture first.

Refined with Guille on 2026-11-04. Source material lives in `raw/`, which is private and gitignored. `raw/NOTES.md` holds
the extracted plan.

## Goal
- Strength training with **correct posture first**: open chest, shoulders back, steady progress on the basics.
- **Rule of the house:** "Técnica de cirujano sobre el ego": if the posture breaks down, stop the set.
- Not medical advice. The cues are written and reviewed by hand, never generated at run time.

### Two directions (Guille, 2026-11-06)
Every change improves the project in one of two directions, which move in parallel:
1. **The tool:** more interactions and processes in the app itself (how you train, track, choose and get guided).
2. **The trainings:** routines and exercises that make sense for Guille as the main user and for anyone else
   (more exercises, more rounds, better progressions, better cues).

### Numbers
Each exercise has a stable reference number `E<n>` and each routine `R<n>`, shown as a small tag before the name
(hub, exercise page, player), so a request can say "update E7" or "add a round to R4". Numbers are the `n` field in
the data, never reused or renumbered; a new item takes the next free number. `validate.mjs` checks they are unique.

## Decisions

| Topic | Decision |
|---|---|
| Audience | Guille only. Public GitHub Pages site, tuned for him, with no accounts. |
| Repo | `grojasv/gym-coach` → `https://gym.rvlabs.app/`. Public, with Pages. `raw/` stays out of git. |
| Phone | Android (Chrome, installed PWA). |
| Equipment | WaterRower rowing machine, DOMYOS power tower ("silla romana": pull-up bar, dip bars, knee-raise pads), adjustable dumbbells, hand grip, ab wheel. |
| Languages | CA / ES / EN, with flag buttons and the choice remembered. **ES is the source language** (the plan is in Spanish); CA and EN are translations. |
| Mascot | **El Titán**: a cartoon luchador in a yellow mask, drawn as SVG with poses (idle, work, rest, cheer). |
| Voice tone | A gym bro from Spain with a luchador flavour: "¡Qué pasa, fiera!", "¡Al ring!". The motto is "¡La constancia en los básicos construye titanes!" |
| Voice | On by default, with one mute: the 🔊/🔇 in the player and the same one in the hub's top bar (0.20.3), one stored value (`gym-coach.muted`). It also silences El Titán's jingle and the kit's sounds (0.20.0). Beeps still play when muted. Spanish and English sentences are recorded clips made with `npm run speech` (0.22.0: Kokoro `em_santa` and `am_santa`, open source, run on the computer), played by the RV Labs kit's `kit/speech.js`; anything else (Catalan) is read by the phone's best voice (Web Speech API). If there is no Catalan voice, it falls back to Spanish, recorded. |
| Hub | Routines in folding groups (plain name, Titán subtitle, equipment chips, colour per group; duration computed from their steps) plus an exercise library (how to do it, posture cues, common mistakes) and a recent-history list. |
| Sets | **Hybrid.** `time` steps count down. `reps` steps wait for a **Done** tap. Rests are always timed and start on their own. |
| Durations | Configurable per routine. The total is **computed from the steps, never typed in**. Target lengths later: 15 / 30 / 60 min. |
| History | Basic log on the phone (`localStorage`): date, routine, done or partial, and the dumbbell weight. Guille has one pair of dumbbells at a fixed weight, so it's asked once per session and suggested next time (0.9.0). |
| Style | One Lucha Libre look: wrestling-poster type, yellow mask gold, deep navy and hot red, with light and dark modes. |
| Content | 28 exercises and 12 routines from Guille's Código Titán material (0.2.0), grouped on the hub (0.3.0). R6 extended to 15 min with more tower work (0.4.1). R1 uses all the equipment, about 60 min (0.6.0). Goals review 2026-11-07 (0.8.0): strict pull-up singles in R1 and R6, R12 Torre suave for clash days, hand grip while walking (R9), rep ranges, main routines pinned on the hub. Daily hang in 3 levels, R13–R15 with E29 (0.16.0); R9 hand grip moved to Más rutinas. |
| Missions | Three daily choices link to existing routines. The local calendar day determines the rotation. Any routine earns 5 XP per credited set, plus 10 XP for completing all sets. Each 50 XP gains a level. Masks unlock at 50, 150 and 300 XP. |
| Bosses | One opponent per routine. Damage is proportional to the estimated work seconds in each set. Timed work previews damage continuously. Each completed set counts once, including a logged single attempt. Rest, preparation and skips deal no damage. Completed sets survive resume. A full win offers an optional mobility or stretch routine, except after the final stretches themselves. |
| Later | Weekly calendar and exercise progressions. |

## Data

### `data/exercises.json`: an object keyed by exercise id
```jsonc
{
  "cuelgue-activo": {
    "n": 1,                               // stable reference number, shown as E1 (see § Numbers)
    "name":     { "es": "Cuelgue activo", "ca": "Penjada activa", "en": "Active hang" },
    "equipment": ["pullup-bar"],          // pullup-bar | dip-bars | knee-raise | rower | dumbbells | handgrip | ab-wheel | floor
    "effort":   "normal",                 // light | normal | hard: sets the rest after it (§ Rest types)
    "targets":  { "es": ["dorsales", "agarre"], "ca": [...], "en": [...] },
    "how":      { "es": "One or two sentences on how to do it.", "ca": "…", "en": "…" },
    "cues":     { "es": ["Posture cue 1", "…"], "ca": [...], "en": [...] },      // 3–5 short cues; also spoken as a tip during the rest before it
    "mistakes": { "es": ["Common mistake 1", "…"], "ca": [...], "en": [...] },
    "safety":   { "es": "Optional warning", "ca": "…", "en": "…" }               // optional
  }
}
```

### `data/routines.json`: an array
```jsonc
[{
  "id": "ct-fuerza",
  "n": 4,                               // stable reference number, shown as R4
  "group":   "codigo-titan",            // id in data/groups.json (folding section on the hub)
  "name":    { "es": "Fuerza con mancuernas", "ca": "…", "en": "…" },   // plain: says what it is
  "subtitle": { "es": "Fase 2 · Bloque de fuerza", "ca": "…", "en": "…" }, // optional: the Titán name
  "summary": { "es": "…", "ca": "…", "en": "…" },
  "prepare": 10,                        // seconds of get-ready countdown before the first step
  "blocks": [{
    "name": { "es": "…", "ca": "…", "en": "…" },
    "rounds": 3,                        // the block's steps repeat this many times
    "steps": [{
      "exercise": "cuelgue-activo",     // id in exercises.json
      "mode": "time",                   // time: countdown | reps: wait for Done
      "seconds": 15,                    // mode time
      "reps": 10,                       // mode reps (shown as the target)
      "repsMax": 15,                    // optional: a range "10–15"; at the top in every set, slow the tempo next time (one fixed weight)
      "estSeconds": 40,                 // mode reps: estimate for the computed duration (default reps × 4)
      "weight": false,                  // true: uses the dumbbells (their one weight is asked on the first such set)
      "toFailure": false,               // mode reps: no number, "to technical failure" (estimate 45 s)
      "beeps": true,                    // mode time: false drops the 3-2-1 beeps (short counted steps, e.g. a 5 s negative)
      "rest": "flow",                   // optional override of the rest after it: change | recover | between | flow | none
      "cues": [                         // spoken and shown at that second since the step started
        { "at": 0, "text": { "es": "…", "ca": "…", "en": "…" } }
      ]
    }]
  }]
}]
```
**Includes:** a block can be `{ "routine": "<id>" }` instead. It is replaced by that routine's blocks, so a full
session is built from its phases (`codigo-titan` = R2 + R3 + R7 + R4 + R5 + R11). The `prepare` used is the outer routine's.
Between included routines, the rest follows the same rules (a new block on other equipment is a Change).

**Cue rules** (checked by `node scripts/validate.mjs`): `at` values increase and stay below `seconds - 3`, or below
`seconds` when `beeps` is false. Each cue is at most 12 words. **Speech fits the time** (2026-11-12): a line takes
`0.5 + words / 2.2` seconds to say, counted in its longest language (measured on desktop voices at rate 1.05: 2 to 3
words/s, kept slower for the phone). Each cue must end before the next cue's `at`, and the last one by `seconds - 3`, or
by `seconds` when `beeps` is false. So a 5 s negative gets two short cues, not five. Spoken text (cues, tip lists,
lines) has no symbols: "tres segundos", not "3 s"; no `°` or `%`.
Steps with cues get no generic `go`/`halfway`/`last3` lines. Reps steps have no timed cues in the data.

**Tips during a set** (player, 2026-11-12): when the voice has been quiet for 8 s (`TIP_GAP`), El Titán says the next tip
from the exercise's own `cues` list, if it fits before the next authored cue, the 3-2-1 countdown, or a reps set's target
time (never in overtime). A long set gets more tips; each set goes through the list at most once, and back-to-back sets
carry on where the last one stopped. Only the latest due cue is said, so a page that was hidden doesn't fire a burst; the
first cue of a step cuts off what is left from the rest, and later cues never cut each other off.
**Lines a step says on entry** (rest or round done, put away, set up, next up, the rest tip, the reps target) go to a
queue (0.10.1). They are said one at a time when the voice is free, and a line is dropped if it no longer fits before the
3-2-1 countdown, or before a timed set's next cue: the screen still shows it. Before, they all started at once and the last
ones ran up to 12 s late, into the next set.

**How the player builds the timeline:** first `prepare`, then for each block, round and step, the **work** step, with a
**rest** between every two sets (none after the last), and the timeline ends with **done**. The duration is the sum of all of it.

**Rest types** (0.14.0, Guille 2026-12-01). Rests are not typed in the data: each one gets a type from the set just done
(`p`) and the next (`n`), and the type fixes its length (`REST` in `player.js`) and its script:

| Type | When (first match wins) | Length | Label | Says |
|---|---|---|---|---|
| Change | `n` starts a new block on other equipment | 90 s | Cambio y agua | round done, put away / set up, `water`, `nextUp`, a tip |
| Recover | `p` is `hard` | 45 s | Recupera | `recover` + `sameAgain` (set N of M) if `n` is the same exercise; else `recover`, `nextUp` |
| Between | `p` is `normal`, or other equipment inside a block | 30 s | Estira | round done, `rest` (stretch), set up, `nextUp`, a tip |
| Flow | `p` is `light`, same equipment | 10 s | Enlaza | `flow` (just the next name) |

A step's `rest` forces a type (or `none`: straight into the next set). `effort` on each exercise (`light`, `normal`,
`hard`) is required. `restAfter` and `restBetweenRounds` are gone; `validate.mjs` rejects them.

### `data/groups.json`: the hub's routine sections, in order
`[{ "id": "codigo-titan", "emoji": "🧩", "color": "red|gold|teal|green", "pinned": false, "more": true, "name": { "es": "…", "ca": "…", "en": "…" } }]`.
A `pinned` group (⭐ "Mis rutinas": R1, R6, R12, R13–R15) shows its cards open on top of the hub without a header; every other
group folds inside one "Más rutinas" section.
Within a group, routines keep their order in `routines.json`. The equipment chips on each card are computed from its
exercises. Open sections (routines and library) are remembered in `localStorage` `gym-coach.open`.

### `data/lines.json`: the mascot's line pools, keyed by moment
Each key holds `{ "es": [...], "ca": [...], "en": [...] }`. A line is picked at random and is not repeated twice in a
row. Placeholders: `{name}` is the exercise name, `{n}` is a number, and `{reps}` is the reps.
Keys: `hello` (on the hub), `start`, `prep` (get ready), `go`, `halfway`, `last3`, `repsGo`, `repsDone`, `rest`, `nextUp`,
`roundDone`, `water`, `recover`, `sameAgain` (`{n}` of `{total}`), `flow` (`{name}`), `finish`, `motto`, `paused`, `ready` (resuming a paused set, over the 3-2-1), `repsOne` (a single-rep step such as a strict pull-up, instead of `repsGo`),
`equipSet` and `equipAway` (`{x}` is a station with its article, "las mancuernas"), `secret` (five quick taps on El Titán on the hub). Each spoken line takes under 5 s to say.

### Level-up marks: `localStorage` `gym-coach.feel` (0.5.0)
A first step towards making things harder over time, decided with Guille on 2026-11-06:
- **Rate on the end screen.** After a full routine, each exercise with a finished set gets 😌 Easy / 💪 Good / 🥵 Hard.
  Optional, one tap, a second tap clears it. Re-rating in the same session replaces the rating.
- **Candidate after 2 Easy in a row** (`EASY_IN_A_ROW` in `app.js`), counted per exercise across all routines.
- **Shown as ⬆:** an "⬆ subir" tag on the library card and exercise page, "⬆ N" on each routine card that uses N
  candidates, and a **"Para subir"** list on top of the hub (E#, "Fácil ×2", the routines where it was rated).
- **Then:** Guille reviews the list with Claude and changes the data. **✓ Ajustado** clears an exercise until it is
  rated Easy twice again. No automatic progression yet (levels are "Later").
- Storage: an array of `{ at, routine, ex, v: easy|ok|hard|adjusted }`, newest first, at most 500.

### History: `localStorage` `gym-coach.log`
An array of `{ at, routine, done, steps, total, weights: { dumbbells: kg, exerciseId: kg } }`, with the newest entry first and
at most 200. Since 0.9.0 every dumbbell exercise of a session has the same kg; older entries only have per-exercise kg.

### Resume: `localStorage` `gym-coach.session` (0.11.0)
The workout in progress, saved by the player on every step it enters and when the weight changes:
`{ routine, sig, idx, doneIdx, res, kg, sid, feels, at, set, sets, steps, total, weights, results }`. `sig` is the
timeline's length and duration, so a routine that changed can't be resumed. It is cleared when the workout ends or the
user leaves it on purpose (✕ or back, after the confirm). A saved one under 6 hours old (`RESUME_MAX`) shows on the hub
(**⏸ Entreno a medias**: Continuar / Descartar) and on that routine's start screen (**Continuar** / Empezar de cero);
Continuar is the Start tap, so it also unlocks sound. Resuming enters the saved step from its start. Descartar, or a
saved one older than 6 hours, writes a partial history entry.

### Progress: `results` in the history log (0.11.0)
- **Singles** (a reps step with `reps: 1`, no range): ✔ Hecho logs 1, ✗ No salió logs 0. Both count as a finished set.
- **Other reps sets**: a **Hechas − N +** counter, starting at this session's last set of that exercise, else last
  time's first set, else the target. Hecho logs N. Timed sets and skipped sets log nothing.
- A log entry gets `results: { exerciseId: { sets: [n, …], max?: repsMax, single?: true } }`.
- `progress.js` (pure, tested): `series` (last 8 sessions per exercise, value = sum of the sets), `latest`, and `advice`
  from the last 2 sessions: `double` (every single came out, at least 2 singles each time) or `top` (every set reached
  `repsMax`). The hub's **📈 Progreso** shows the last session, a sparkline and the advice. The data change itself is
  still made by Guille with Claude.

### Notes: `localStorage` `gym-coach.notes` (0.9.0)
The 📝 button in the player's top bar, on sets, rests and get-ready screens. It pauses the clock, offers two tags
(a set: Fácil / Duro; a rest: Corto / Largo) and an optional text, and resumes on Guardar or Cancelar. The hub lists the
notes under **📝 Notas** with **Copiar todo** (one line per note, oldest first, to paste to Claude) and **Borrar**.
A Fácil / Duro tag is also the session's end-screen rating for that exercise (same session id, so it never counts twice).
Storage: an array of `{ at, routine, kind: work|rest|prep, ex, prev, seconds, round, rounds, block, tag, text }`, newest
first, at most 300.

## Player and phone behaviour (from research on 2026-11-04)
- **Start is a tap**, and it unlocks everything. Inside that tap handler the player (with `kit/speech.js`, which unlocks audio and speech on the first tap) resumes the
  `AudioContext` and asks for the screen Wake Lock.
- **Countdowns come from timestamps** (`endAt`), never from counting ticks. On `visibilitychange` the player catches up
  with the clock and asks for the wake lock again, because the phone releases it when the page is hidden.
- **Cues run on the timeline**, not on the speech `onend` event, which is unreliable.
- **Reps sets have a target time** too (0.9.0): their `estSeconds` counts down beside "¡A tope!", then shows overtime
  (+0:12) with one beep. It never advances on its own: only Hecho does. It uses its own deadline, not `endAt`, so the
  catch-up loop never skips a reps set.
- **Stations** (0.9.0): an exercise's first equipment maps to a station (`Detail.STATION`): the bar, the dip bars and the
  knee raise are one **tower**, and the floor is none. The prep or rest before a station's first use shows and says
  "Prepara …"; the step after its last use says "Recoge …".
- **Resume after a pause** (0.13.0): a set (timed or reps) counts 3-2-1 with the clock still stopped before it runs
  again, so there is time to get back into position: a big number, a beep each second, the `ready` line, then the go beep.
  It also follows closing the 📝 note. ⏸ during the 3-2-1 cancels it. A rest or get-ready step resumes at once.
- **Auto-fit** (0.15.0): each step fits the screen with no scrolling. `fit()` in `player.js` lowers `--fit` on the player
  (1 → 0.5 in steps of 0.05) until the stage stops overflowing; `--fit` scales El Titán, the timer, the big numbers and the
  gaps, never the text. Screens up to 700 px tall also get the compact text. The intro and the end screen scroll.
- **Back button** (0.9.0): mid-workout, the phone's back first closes an open ⓘ / 📝 overlay, then asks before leaving.
- **Beeps:** at 3-2-1, then a long one at go and at the end of each step. The beep is Web Audio, so it plays when the
  voice is muted. They are the clock, so they stay the player's own: the kit's sounds never replace them.
- **The win** (0.20.0): when the end screen comes and at least one set was done, the kit's `win` plays (a fanfare that ends
  on El Titán's jingle), after any line he is still saying (he never gets talked over), then his `finish` and `motto` lines
  follow it. Nothing else from the kit sounds during a workout: no jingle on a tap, no secrets.
- **Share card** (0.20.0, `kit/share.js`): the end screen has **📤 Compartir** when at least one set was done. It opens the
  card (1080 × 1350) first: El Titán in the champ pose (with today's costume), the routine's name, the time from Start to
  the end (pauses included, plus what a resumed workout had already taken: `spent` in `gym-coach.session`), "N de M series
  · K ejercicios" and his end line. Share sends the image where the phone can share files; Save image downloads it and copies
  the text ("Entrena tú también con El Titán en Gym Coach: <url>").
- **Still to test on the Android phone:** speech in the installed app, and whether speech pauses or ducks Spotify. No
  web API controls audio focus on Android.

## Shell (the RV Labs kit, 0.18.0)
The app is plain HTML/CSS/JS with no build step. It uses relative paths only, so it works wherever it is served (today from the root of its own subdomain, https://gym.rvlabs.app/).
The shared parts run on the RV Labs kit (`kit/`, a vendored copy from rvlabs-skeleton; see docs/DEVELOPMENT.md), and
`app.json` says what the app is (id, names, colours, prefix `gym-coach`, costume, backup).
- **Install:** PWA (`manifest.webmanifest` and a network-first `sw.js`). The footer's install button (`kit/install.js`) prompts where the browser can, else shows the steps: Share → Add to Home Screen on an iPhone, the browser menu elsewhere.
- **Languages** (`kit/i18n.js`): the saved choice (`gym-coach.lang`, JSON since 0.18.0; a plain string from before still reads), else the phone's, else Spanish.
- **Updates** (`kit/update.js`): a new version is checked for when the app comes back to the screen, and the page reloads once when it takes over, never while the player is open (the whole time it is open counts as busy; it reloads when the player closes). Right after an update El Titán says which version runs (`gym-coach.version`).
- **What's new** (`#/news`, `kit/news.js`): short entries for players from `data/news.json` (`id`, `version`, `date`, `emoji`, `text` in ES/CA/EN, newest first), reached from the footer, with a red dot and a hub card for unseen news (`gym-coach.newsSeen`). Below it, `CHANGELOG.md` rendered in the app (`#/changelog`).
- **Footer** (`kit/footer.js`): the disclaimer, the install button, then "Gym Coach v… · Novedades · Más · RV Labs". **Más** opens a sheet with **Tus datos**.
- **Backup** (`kit/backup.js`): Tus datos exports every `gym-coach.*` key except `gym-coach.version` to a file (`gym-coach-YYYY-MM-DD.json`; the share sheet on a phone) and imports one back after saying what it holds (workouts, the dumbbell weight, marks, notes, a workout in progress) and asking. A file from another app is refused.
- **Costumes** (`kit/season.js`): El Titán wears a Santa hat from 1 December to 6 January, a party hat on 4 November (his birthday) and 1 January, a rose on 23 April, a witch hat from 24 to 31 October, sunglasses in July and August. `?season=<name>` or `?season=none` forces one.
- **Secrets** (`kit/secrets.js`): five quick taps on El Titán on the hub (a silly move and a line from the `secret` pool), the Konami code or a long press on the version (the party). Never while the player is open.
- **Sound** (`kit/sound.js`, 0.20.0): El Titán's jingle (`app.json` `sound`: brass, `C4:0.5 C4:0.5 G4:0.5 Bb4:0.5 C5+E5+G5:2` at 150 bpm, the palette five semitones down) on a tap on him on the hub, and the win at the end of a workout. The secrets play `success` (and `notice` for the party), a backup that cannot be read `error`. Ordinary taps are silent. One mute: the 🔊/🔇 in the player and in the hub's top bar (0.20.3), the same `gym-coach.muted`, silences the voice, these sounds and their vibration; the timing beeps keep playing. Nothing sounds before the first tap.
- **Kit updates** (`.github/workflows/kit-update.yml`, the skeleton's, unchanged): every day a newer kit with the same major version is synced, released as a patch (`kit/tools/release.mjs`), tested and pushed by itself when `npm test` passes.
- **Version:** one `VERSION` constant in `app.js`, shown in the footer, matching `CHANGELOG.md` (Keep a Changelog, SemVer).
- **Small phones:** the floor is 360×640, upright (`kit/turn.js`), the RV Labs rule; check 360×640 and 390×844, in light and dark mode.
