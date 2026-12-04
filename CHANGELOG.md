# Changelog

## 1.1.0 – 2026-12-04 – Quality assurance release

A focused QA pass. There are no changes to the 3D environments, visual identity or feature set.

### Science
- **Amylase** now breaks starch into smaller carbohydrates, mainly **maltose**, which other carbohydrases in the small intestine break into glucose. This is updated in the hotspots, vocabulary (new entry: maltose), tracker, enzyme animation, specimens, journal summary, questions and mark schemes.
- **Where carbohydrases are made:** amylase is made in the salivary glands and pancreas. The other carbohydrases are made by the small-intestine lining. Exam question e_d1, the e_a2 wording and the docs are corrected.
- **Egestion vs excretion:** excretion is defined as removal of waste products of metabolism (CO₂, urea). An enrichment note says faeces also carry some excreted bile pigments.
- **Required practicals** checked against AQA 8461:
  - pH practical: water bath at 35 °C (was 30 °C); amylase + buffer warmed in one tube and starch in another, then starch added and the clock started. Updated on the bench, in the method, in e_c2 and in the e_g2 mark scheme.
  - Food tests: now labelled as a required practical, with a sample-preparation step (grind with distilled water, then filter).
- **Simulated data** can no longer be mistaken for real results:
  - every generated graph says “Simulated data”
  - results tables have a “Simulated results” caption
  - exam graphs say “Illustrative data”

### Assessment and teaching
- Scoring fixes:
  - Match questions gave full marks when answered correctly on a retry. They now keep the first-attempt score.
  - Match questions never showed their feedback text. They now do.
  - Ordering questions gave too much credit on a retry. They now score from the first attempt.
- AO tags reviewed; 7 questions retagged: c3_q2, e_e1 and e_e3 → AO2; c5_q3, e_a8, e_f2 and e_f3 → AO1.
- c7_q2 now uses figures from the water-budget model.
- Explain, evaluate, plan and 6-mark answers now show a **linking check** with worked “statement → linked explanation” examples. The 6-mark level descriptors reward linked chains.
- Hotspot cards now say **“GCSE content”** or **“Includes Beyond GCSE enrichment”**. Three more cards are tagged as enrichment: the lower oesophageal, pyloric and anal sphincters.
- Repetition removed:
  - Three hotspot quick checks repeated exam or challenge questions. They are replaced.
  - The journal’s “Collected information” now lists discoveries with their key terms instead of copying each card’s text.

### Technical
- The left panel no longer runs under the navigation bar, and the key/legend no longer covers the side panels, on 1024 px laptops and tablets. Toasts sit below the legend.
- Hotspot markers no longer overlap each other’s 40 px touch targets or the fixed panels. Panel positions are refreshed by time, so slow devices do not use stale positions.
- Text typed into the journal, predictions or written answers is saved even if the page is closed within the autosave delay.
- The 3D view now shows a visible keyboard focus ring.
- No per-frame DOM writes while the view is still: hotspot side labels and the minimap marker are written only when they change.
- 7 new automated checks (51 in total).

### Audited with no change needed
- Collision: the camera stayed inside the gut at all 13 stops while flying into walls.
- Sphincters block backward travel (e.g. from the duodenum back through the pyloric sphincter).
- All 8 field tasks run without errors.
- Progress and settings survive a reload.
- The report downloads with journal text, the AO breakdown and the simulated-data labels.
- Large text, dyslexia mode and reduced motion apply and persist. Tab, Enter and Esc work for hotspots and modals.
- 16–24 draw calls per frame.

## 1.0.0 – 2026-12-04

First release. Built in four phases on the framework of Bloodstream Expedition, which is unchanged.

### Phase 1: route, 3D environments, navigation, anatomy
- Continuous alimentary-canal centreline from mouth to anus. The tube geometry varies by region:
  - mouth with teeth, tongue and uvula; pharynx with the epiglottis
  - muscular oesophagus with peristaltic waves
  - stomach with rugae, a mucus layer and a chyme pool
  - pyloric sphincter
  - small intestine with circular folds and instanced villi
  - large intestine with haustra, bacteria and forming faeces
  - rectum and anal sphincters
- A separate cell-scale environment inside a single villus: epithelium, microvilli, capillary network, lacteal, and neighbouring villi.
- Arclength culling and chunked instancing to keep the triangle count low. Quality levels high/low.
- Guided and free navigation, adapted from Bloodstream Expedition. Sphincters allow one-way travel, with explanatory messages.
- Anatomy overview with accessory organs (liver, gallbladder, pancreas, salivary glands), bile and pancreatic ducts, food arrows, a cutaway and a you-are-here marker. Also a route minimap.

### Phase 2: nutrient tracker, enzyme animation, scale, field tasks
- Nutrient tracker HUD (illustrative percentages) for starch, protein, lipid, water and fibre.
- Enzyme action animation: specificity, temperature, pH, denaturation, and a lock-and-key model caveat.
- Organ → tissue → cell scale steps, a pause-biology control and a specimen inspector (9 schematic specimens).
- 8 field tasks in the 3D scene.

### Phase 3: investigations, hotspots, assessment, journal
- 45 hotspots with narration, misconceptions and “Beyond GCSE” tags.
- Investigations A–D, including the virtual pH and amylase required practical.
- 24 checkpoint-challenge questions and 22 exam-practice questions, including two 6-mark extended responses. All are AO-tagged and include command-word help.
- Field journal with 9 tabs, syllables, word parts and autosave. Print, PDF and HTML export, with an AO breakdown split into automatic and self-assessed marks.
- Six badges and a certificate. Express, Core and Full expeditions.

### Phase 4: polish, accessibility, testing, docs
- Accessibility:
  - dyslexia mode, large text and reduced motion
  - narration speed, biology speed and travel speed
  - mouse lock off by default
  - keyboard tab navigation in the journal
  - shape symbols as well as colour everywhere
- Translation-ready interface strings.
- Layout tuned so the tracker, map and toasts do not overlap at 1366×768.
- Automated test suite (`npm test`): content checks plus headless-Chromium checks.
- Documentation: README, science notes, limitations, testing checklist, deployment and AQA coverage.
