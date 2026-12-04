# Changelog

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
