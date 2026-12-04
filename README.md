# Digestive Expedition: Journey Through the Human Gut

An immersive, first-person 3D virtual field trip through the human digestive system for GCSE Biology (ages 14–16). Pupils travel with a meal of **bread (starch), egg (protein) and olive oil (lipid)** from the mouth to the anus. Along the way they:

- discover how each organ is adapted to its function;
- watch enzymes digest large molecules into small, soluble ones;
- follow the products into the blood at cell scale, inside a villus;
- run virtual investigations, including the AQA pH and amylase required practical.

It is aligned with **AQA GCSE Biology 8461**:

- 4.2.1 Principles of organisation
- 4.2.2.1 The human digestive system
- 4.1.3 Transport in cells (diffusion and active transport)
- the enzymes required practical

See [docs/AQA_COVERAGE.md](docs/AQA_COVERAGE.md) for the full mapping.

It is a standalone sister app to *Bloodstream Expedition* and reuses its navigation, journal and assessment framework. It does not modify that project. It also saves under its own browser storage namespace (`digestiveExpedition.*`), so saves never clash.

## Quick start

No installation is needed to *use* it. It is a static site with no backend, no accounts and no API keys.

- **Online:** publish the folder with GitHub Pages (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)) and share the link.
- **Locally:**

  ```bash
  npm run serve
  ```

  Then open http://localhost:8080. Opening `index.html` directly from disk also works in most browsers.

The prebuilt bundle `dist/app.js` is committed, so GitHub Pages serves it as-is.

## What is in it

| Area | Details |
|---|---|
| Route | 13 environments in 8 checkpoints: mouth & pharynx → oesophagus → stomach & pyloric sphincter → duodenum → jejunum & ileum → inside a villus (cell scale) → large intestine → rectum & anus. The liver, gallbladder and pancreas are accessory organs: you see their ducts open into the duodenum, but food never passes through them. |
| Navigation | Guided trip (Next/Previous) or free exploration (WASD/arrow keys). Sphincters only open in the direction food travels. Mouse lock is optional; drag-to-look is the default. |
| Hotspots | 45 hotspots. Each has an explanation, a structure → function link, key vocabulary, a common misconception, narration (browser text-to-speech) and a quick check. Some carry a “Beyond GCSE” tag. |
| Nutrient tracker | A heads-up display of starch, protein, lipid, water and fibre at every stop: large molecules / digested products / absorbed. The percentages are illustrative and labelled as such. |
| Field tasks | 8 tasks in the 3D scene: chew the bread (surface area), make peristalsis happen, stomach pH lab, release bile, find the enzyme at work, villus engineer, large-intestine water budget, final sequencing. |
| Investigations | A: temperature and enzyme activity · B: pH and amylase (required practical, with iodine on a spotting tile, a timer and repeats) · C: bile, emulsification and lipase · D: food tests (Benedict’s, iodine, Biuret, Sudan III) with an unknown sample. All results are virtual and labelled as such. |
| Enzyme animation | A simplified lock-and-key model. It shows specificity (amylase, protease, lipase), temperature and pH, and denaturation (“enzymes are not alive”). |
| Other views | Anatomy overview (V): an external 3D model with a you-are-here marker, accessory organs and a cutaway. Organ → tissue → cell scale steps. Specimen inspector. Route map. |
| Assessment | Checkpoint challenges (24 questions) and exam practice in 7 sections (22 questions, including two 6-mark extended responses). Objective questions give immediate feedback. Written answers are self-assessed against a mark scheme or levels. Every question is tagged AO1/AO2/AO3, with command-word help. |
| Field journal | 9 tabs: Observations, Diagrams, Vocabulary (syllables and word parts), Nutrient tracker, Field tasks, Predictions, Investigations, Exam practice, Summary & export. It autosaves and can be printed or saved as PDF. The HTML report includes marks by AO, split into automatic and self-assessed marks. |
| Badges | Digestive Explorer, Enzyme Expert, Nutrient Tracker, Villus Investigator, Practical Scientist, Digestive System Master. Also a completion certificate. |
| Expeditions | Express (15–20 min), Core (35–45 min) and Full (70–100 min, can be split across lessons). Progress is kept when switching. |
| Accessibility | Dyslexia-friendly display, larger text and reduced motion. Narration has a speed control, and there are biology-speed and travel-speed controls. The app is keyboard operable, never forces mouse lock and never relies on colour alone (shapes plus text labels). Graphics quality is selectable (auto/high/low, or `?quality=low`). Interface strings are translation-ready (`src/i18n/strings.js`). |

## Keys

| Key | Action |
|---|---|
| N / P | Next or previous stop (guided) |
| G | Switch between guided and free |
| W A S D, arrow keys, R/F | Move (free) |
| E | Examine the targeted hotspot |
| J | Journal |
| V | Anatomy view |
| M | Map |
| B | Pause or resume the biology |
| H | Help |
| Esc | Close a panel or release the mouse |

## Development

```bash
npm install          # esbuild + three
npm run build        # bundles src/ → dist/app.js
npm run watch        # rebuild on save
npm test             # content checks + headless browser checks
```

`npm test` needs Playwright with Chromium:

```bash
npm i -D playwright && npx playwright install chromium
```

Source layout:

- `src/world/`: the 3D gut. Includes the centreline, tube geometry, organs, villi, villus interior, molecules and textures.
- `src/nav/`: guided flights and free movement, with sphincter rules.
- `src/content/`: all teaching text, hotspots, questions, tracker data and expeditions. Edit these files to change content.
- `src/ui/`: panels, journal, investigations, quiz engine, report and anatomy view.
- `src/core/`: saving (localStorage), progress and badges, audio, and the digestive rhythm clock.

## Documentation

- [CHANGELOG.md](CHANGELOG.md)
- [docs/SCIENCE_NOTES.md](docs/SCIENCE_NOTES.md): scientific accuracy notes and deliberate simplifications
- [docs/LIMITATIONS.md](docs/LIMITATIONS.md)
- [docs/TESTING.md](docs/TESTING.md): automated tests and a manual classroom testing checklist
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [docs/AQA_COVERAGE.md](docs/AQA_COVERAGE.md)

## Privacy

Nothing leaves the browser. There are no accounts, analytics, cookies or network calls after loading. The pupil’s name (optional) and work are stored only in that browser’s localStorage. Reset is available in Settings.

## Licence

MIT. Three.js is MIT-licensed.
