# Scientific accuracy notes

This app is a teaching model. The notes below record what it treats as GCSE-standard fact, and where it simplifies on purpose. Teachers can use them to pre-empt questions. All content is in `src/content/` and can be edited.

## Statements the app treats as fact (AQA 8461 level)

- **Organisation**
  - Cells → tissues → organs → organ systems → organism.
  - The digestive system is an organ system. Its organs work together to digest and absorb food.
- **Digestion**
  - Digestion breaks large, mostly insoluble molecules into small, soluble molecules that can be absorbed into the blood.
  - Mechanical (physical) digestion: teeth, churning in the stomach, and emulsification by bile. It increases surface area but does not change the molecules.
  - Chemical digestion is catalysed by enzymes.
- **Enzymes** are proteins that act as biological catalysts.
  - Each has an active site that fits a specific substrate (lock-and-key model).
  - Rate rises with temperature up to an optimum, then falls as the enzyme is denatured.
  - Each enzyme has an optimum pH.
  - Enzymes are not alive and are not “killed”.
  - Low temperatures slow reactions without denaturing the enzyme.

| Enzyme | Made in | Reaction |
|---|---|---|
| Amylase (a carbohydrase) | salivary glands, pancreas | starch → smaller carbohydrates, mainly maltose (acts in the mouth and small intestine) |
| Other carbohydrases (e.g. maltase – name beyond GCSE) | small intestine lining | maltose → glucose |
| Proteases | stomach, pancreas, small intestine | proteins → amino acids |
| Lipases | pancreas, small intestine | lipids → fatty acids + glycerol |

Some GCSE resources list “salivary glands, pancreas, small intestine” for carbohydrases as a group. The app keeps amylase (salivary glands, pancreas) separate from the other carbohydrases made by the small intestine lining, so neither version is contradicted.

- **Stomach**
  - Hydrochloric acid gives the stomach protease its optimum (acidic) pH and kills many microorganisms.
  - Mucus protects the stomach wall.
  - Muscular churning mixes food with gastric juice to make chyme.
- **Bile**
  - Made in the liver, stored in the gallbladder, released into the duodenum.
  - It is alkaline, so it neutralises stomach acid.
  - It emulsifies lipids into small droplets, increasing their surface area for lipase.
  - Bile is not an enzyme.
- **Absorption**
  - Mainly in the small intestine, across villi.
  - Villi and microvilli give a large surface area. The epithelium is one cell thick (short diffusion distance). A good blood supply maintains a steep concentration gradient.
  - Glucose and amino acids are absorbed by diffusion and by active transport, when moving against a concentration gradient.
  - Most water is absorbed in the small intestine. The large intestine absorbs more water and mineral ions.
- **Egestion** is the removal of undigested food as faeces. Most of what is in faeces never entered body cells, so it is not a waste product of metabolism.
- **Excretion** is the removal of waste products of metabolism, e.g. carbon dioxide (lungs) and urea (made in the liver from excess amino acids, removed by the kidneys). Beyond GCSE: faeces also carry a little excreted waste (bile pigments); the app says so in an enrichment note.
- **Food tests**
  - Benedict’s needs heating in a water bath at about 75 °C; reducing sugar gives green → yellow → orange → brick red.
  - Iodine turns blue-black with starch.
  - Biuret turns purple/lilac with protein.
  - Sudan III gives a red-stained layer with lipid.
  - Use eye protection. Benedict’s and Biuret contain irritant or corrosive substances. Sudan III is in ethanol, which is flammable.

## Deliberate simplifications (flagged in the app)

| Simplification | Where flagged |
|---|---|
| **Nothing is to scale.** Molecules, bacteria and enzyme molecules are drawn millions of times larger than real. The gut is shortened (in real life the small intestine is about 6 m and the large intestine about 1.5 m). | Scale note, help, anatomy view |
| **Molecules are symbols:** hexagon chains = starch, hexagons = sugars, diamonds = protein and amino acids, triangles = fatty acids and glycerol. Real molecules are invisible to the eye. | Legend, help |
| **Nutrient tracker percentages are illustrative.** They show the pattern (starch starts in the mouth, protein in the stomach, lipid mainly in the small intestine; most absorption in the small intestine), not measurements. | “Illustrative” tag and footnote |
| **Investigation results come from simple models**, with small random variation: a Gaussian pH curve peaking near pH 7 for amylase; a temperature curve with an optimum near 37–40 °C and denaturation above about 50–55 °C. | “VIRTUAL RESULTS” banner on every investigation; “Simulated data” on every generated graph; “Simulated results” captions on results tables; “Illustrative data” on exam figures; “virtual, illustrative” in the exported report |
| **Lock-and-key** is the GCSE model. Real active sites are flexible (induced fit). | Caveat in the enzyme animation (“Beyond GCSE”) |
| **“Bread = starch, egg = protein, oil = lipid”.** Real foods are mixtures. | Meal hotspot misconception |
| **Stomach protease** is shown with an optimum near pH 2 (pepsin). The name pepsin is tagged Beyond GCSE. | Hotspot tags |
| **Lipid absorption:** fatty acids and glycerol enter the epithelial cells. The lacteal and lymph route is shown but tagged Beyond GCSE. | Villus hotspots |
| **Sphincter names** (lower oesophageal, pyloric, ileocaecal, anal) and the duodenum/jejunum/ileum regions are mostly beyond GCSE; AQA requires only “small intestine”. | “Beyond GCSE” tags |
| **Gut sounds and peristalsis speed** are stylised. | — |
| **Colours** are chosen for clarity and lighting, not exact histology. | — |

## Common misconceptions addressed

- Digestion happens only in the stomach.
- The stomach is where most absorption happens.
- Bile is an enzyme, or bile digests fat.
- Enzymes die, or are killed by heat.
- Cold denatures enzymes.
- Food passes through the liver or pancreas.
- Food falls down the oesophagus by gravity.
- Chewing is chemical digestion.
- Egestion is excretion.
- Fibre is digested by human enzymes.
- The acid digests protein (the protease does; the acid supplies the optimum pH).
- Villi increase volume rather than surface area.

## Sources consulted for the GCSE content

- The AQA GCSE Biology 8461 specification (4.1.3, 4.2.1, 4.2.2.1, and the required practicals on food tests and on the effect of pH on amylase).
- Standard GCSE textbook treatment.

All wording in the app is original.

## Required practicals (checked against the AQA 8461 methods)

- **Effect of pH on amylase:** iodine in each spotting-tile well; amylase + pH buffer in one tube and starch in another, both in a water bath at about 35 °C for 5 minutes; add the starch, mix and start the stop clock; sample every 10 s until the iodine stays orange-brown; repeat at each pH; rate = 1/time. Investigation B and exam questions e_c2 and e_g2 follow this order.
- **Food tests:** prepare the food by grinding with distilled water and filtering; Benedict’s (water bath about 75 °C, 5 min), iodine, Biuret, Sudan III (or the emulsion test as an alternative). Investigation D, with a sample-preparation step and safety notes.
