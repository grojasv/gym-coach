<p align="center"><img src="docs/mascot.svg" width="150" alt="El Titán, a cartoon luchador in a yellow mask, arms up"></p>

<h1 align="center">Gym Coach</h1>

<p align="center">El Titán, a cartoon luchador, coaches your workout with a timer, his voice and posture cues.</p>

<p align="center">
  <a href="https://grojasv.github.io/gym-coach/"><b>▶ Play</b></a>
  &nbsp;·&nbsp; ES · CA · EN
  &nbsp;·&nbsp; installs on your phone
</p>

<p align="center"><img src="docs/phones.png" width="760" alt="Gym Coach on a phone: El Titán's intro, the routines hub, and a timed warm-up set"></p>

## What it does

- **Routines played as a script.** Each step has a countdown, beeps for the last 3 seconds, and El Titán speaking the cues.
- **Posture first.** Every exercise has a short explanation, and the cues are written by hand.
- **Smart rests.** Four rest types, from a 10 s flow to a 90 s change of kit, picked from the set you just did.
- **Tracks your progress.** Log your reps and mark how each exercise felt. Two "easy" marks in a row say it is time to level up.
- **Picks up where you left off.** Pause, take notes, or close the app and continue the workout later.

## Run it locally

```bash
python3 -m http.server 8766
```

Then open http://localhost:8766/.

## More

[How it's built and tested](docs/DEVELOPMENT.md) · [Spec](SPEC.md) · [Changelog](CHANGELOG.md)

<p align="center"><sub>Part of <a href="https://grojasv.github.io/rvlabs-website/">RV Labs</a>: small apps with big mascots.</sub></p>
