# Phone check: what only a real phone can confirm
`npm test` runs the app in an emulated iPhone and Android (`scripts/test-phone.mjs`). These need a real phone, about once per release that touches them:
- [ ] **Voice and beeps:** El Titán speaks the cues in ES, CA and EN, beeps keep playing with the voice muted, and the side switch / volume behave.
- [ ] **Screen stays on** during a workout (wake lock), and after locking and unlocking the phone mid-set the countdown has caught up.
- [ ] **Install for real:** iPhone Safari Share → Add to Home Screen; Android Chrome's install prompt. The icon, the name "Gym Coach" and the splash look right.
- [ ] **Installed app:** opens with no browser bar, the header clears the notch or Dynamic Island, the bottom buttons clear the home bar.
- [ ] **Updates:** with the installed app open in the background, publish a release, come back: it reloads once on the hub, never mid-workout.
- [ ] **Backup:** "Más → Tus datos → Exportar" opens the share sheet (save to Files / Drive); importing that file on another phone brings the history and weights back.
- [ ] **Bigger text** (iOS Text Size and Android font size at their largest): nothing cut off on the hub, the player and the More sheet.
- [ ] **Secrets by finger:** five quick taps on El Titán, and a long press on the version in the footer (no text-selection popup).
- [ ] **El Titán's jingle and the win:** a tap on him on the hub plays his brass fanfare (and an Android phone vibrates); a finished workout ends on the win, then his end lines, never on top of each other; with 🔇 in the player neither sounds nor vibrates; the iPhone's silent switch is honoured.
- [ ] **Share card:** on the end screen, 📤 Compartir → Compartir opens the phone's share sheet with the image (WhatsApp, Messages); the image looks right in the chat.
