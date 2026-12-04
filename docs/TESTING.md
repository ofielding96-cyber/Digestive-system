# Testing

## Automated (`npm test`)

`tests/run.mjs` runs two groups of checks.

### Content checks (plain Node)
- There are 35–45 hotspots with unique ids. Each has an explanation, a structure → function link, vocabulary, a misconception, narration and a quick check.
- Every hotspot vocabulary term is defined, and some hotspots carry the “Beyond GCSE” tag.
- There are 8 checkpoints. The route runs from mouth to anus with no stop inside an accessory organ. Every stop has nutrient-tracker data.
- Every challenge, exam, field-task and tracker question has an AO tag, and AO1, AO2 and AO3 are all assessed. Question ids are unique.
- There are two 6-mark extended responses, self-assessed using levels.
- Science regressions (1.1.0): amylase → maltose and its production sites; egestion and excretion defined distinctly; no hotspot quick check repeats a challenge or exam question; the pH practical uses a ~35 °C water bath.
- The Express, Core and Full definitions refer only to stops and hotspots that exist.

### Browser checks (headless Chromium, software WebGL)
- **Loading:** the app boots, every asset loads with relative paths, the briefing appears on first visit, and no console errors occur.
- **Saving:** localStorage keys all start with `digestiveExpedition.`.
- **3D world:** guided travel reaches all 13 stops.
- **Panels and cards:** the tracker HUD renders and is labelled illustrative. A hotspot card opens, shows structure → function, and says whether it is GCSE content or Beyond GCSE enrichment.
- **Journal:** it has 9 tabs. The summary shows marks by AO, and progress autosaves.
- **Investigations and views:**
  - Investigations A–D open and are labelled virtual.
  - The pH practical records a timed trial. Its graph and results table are marked as simulated data.
  - The enzyme animation shows its model caveat.
  - The anatomy view distinguishes accessory organs.
- **Report:** it downloads as HTML and includes the AO breakdown with self-assessed marks.
- **Accessibility:**
  - all visible buttons have accessible names, and informative SVGs have text alternatives
  - dyslexia and reduced-motion modes apply
  - the mouse is never locked automatically
  - H opens help from the keyboard

Last run: **51 passed, 0 failed**, in headless Chromium with SwiftShader. These checks do **not** replace testing on real devices.

`tests/dev/smoke.js` is a developer harness for screenshots of each stop and triangle counts.

## Manual checklist (before classroom use)

Run this on the devices pupils will actually use. Tick each item.

### Devices and loading
- [ ] Loads from the published GitHub Pages URL on school Windows PCs / Chromebooks / iPads.
- [ ] Loading time is acceptable on the school network.
- [ ] Frame rate is smooth enough on High. If not, Low (`?quality=low`) is acceptable.
- [ ] Works inside the VLE embed, if used.

### Navigation
- [ ] Guided trip: Next/Previous visit all 13 stops in order. The flight is comfortable; check Reduced motion as well.
- [ ] Free exploration: WASD/arrow keys and drag-to-look work. Optional mouse lock engages and Esc releases it.
- [ ] Sphincters block backward travel with a message.
- [ ] The pupil cannot get lost: “Reset position” works.
- [ ] The villus (cell scale) stop is reached and the scale steps work.

### Content
- [ ] Hotspots can be selected with the mouse, touch and Tab/Enter. Cards are readable. Listen reads aloud (if the device has voices).
- [ ] The nutrient tracker updates at each stop.
- [ ] Each field task can be completed: chew, peristalsis (keys 1–5), stomach pH lab, bile, find the enzyme, villus engineer, water budget, sequencing.
- [ ] Investigation B (required practical) can be completed with repeats. The results table and graph fill in.
- [ ] Investigations A, C and D can be completed.
- [ ] Checkpoint challenges and exam questions give feedback. Self-assessment works for the 6-mark questions.
- [ ] Badges are awarded. The certificate unlocks when the expedition is complete.

### Journal and saving
- [ ] Journal entries autosave and survive a page reload.
- [ ] Print / save as PDF produces a readable report. The HTML download opens.
- [ ] The report shows marks by AO, split into automatic and self-assessed marks.

### Accessibility
- [ ] Dyslexia mode, large text and reduced motion all apply.
- [ ] Narration speed and biology speed controls work.
- [ ] Everything can be reached with the keyboard only (Tab, Enter, Esc, keys in Help).
- [ ] Screen-reader spot check (NVDA / VoiceOver): the location, toasts, cards and quiz feedback are announced.
- [ ] Colour is never the only cue: check with a greyscale or colour-blindness simulator.

### Settings
- [ ] Switching Express, Core and Full keeps progress.
- [ ] Reset progress clears everything.
- [ ] Progress is separate from Bloodstream Expedition saves on the same browser.
