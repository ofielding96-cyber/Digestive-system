// Nutrient tracker states at each stop. ILLUSTRATIVE values only – real amounts vary with the meal and the person.
// For starch / protein / lipid: [still large molecules, small soluble products in the gut, absorbed] (percent).
// Water: [in the gut contents, absorbed]. Fibre is not digested by human enzymes.
export const NUTRIENTS = [
  { id: 'starch', name: 'Starch (bread)', products: 'maltose → glucose', shape: '⬡', cls: 'n-starch' },
  { id: 'protein', name: 'Protein (egg)', products: 'amino acids', shape: '◆', cls: 'n-protein' },
  { id: 'lipid', name: 'Lipid (olive oil)', products: 'fatty acids + glycerol', shape: '▲', cls: 'n-lipid' },
  { id: 'water', name: 'Water', products: 'not digested – absorbed', shape: '●', cls: 'n-water' },
  { id: 'fibre', name: 'Fibre', products: 'not digested by human enzymes', shape: '≡', cls: 'n-fibre' }
];

export const TRACK = {
  mouth: { starch: [96, 4, 0], protein: [100, 0, 0], lipid: [100, 0, 0], water: [100, 0], fibre: 'intact',
    note: { starch: 'Salivary amylase starts starch → maltose', protein: 'Not yet digested', lipid: 'Not yet digested', water: 'Saliva adds water', fibre: 'Chewed into pieces only' } },
  pharynx: { starch: [95, 5, 0], protein: [100, 0, 0], lipid: [100, 0, 0], water: [100, 0], fibre: 'intact',
    note: { starch: 'Amylase still working in the bolus', protein: 'Not yet digested', lipid: 'Not yet digested', water: 'Moving with the bolus', fibre: 'Intact' } },
  oesophagus: { starch: [93, 7, 0], protein: [100, 0, 0], lipid: [100, 0, 0], water: [100, 0], fibre: 'intact',
    note: { starch: 'Transport only – no new enzymes added', protein: 'Transport only', lipid: 'Transport only', water: 'Transport only', fibre: 'Transport only' } },
  stomach: { starch: [90, 10, 0], protein: [80, 20, 0], lipid: [100, 0, 0], water: [100, 0], fibre: 'intact',
    note: { starch: 'Acid stops salivary amylase', protein: 'Protease starts protein → shorter chains', lipid: 'Churned into drops, little digestion', water: 'Gastric juice adds water', fibre: 'Intact' } },
  pylorus: { starch: [90, 10, 0], protein: [75, 25, 0], lipid: [100, 0, 0], water: [100, 0], fibre: 'intact',
    note: { starch: 'Leaving a little at a time', protein: 'Protein digestion continuing', lipid: 'Large drops', water: 'In chyme', fibre: 'Intact' } },
  duodenum: { starch: [55, 40, 5], protein: [55, 40, 5], lipid: [70, 25, 5], water: [95, 5], fibre: 'intact',
    note: { starch: 'Pancreatic amylase: starch → maltose', protein: 'Pancreatic protease', lipid: 'Bile emulsifies; lipase starts', water: 'Bile and pancreatic juice add water', fibre: 'Intact' } },
  jejunum: { starch: [15, 30, 55], protein: [20, 30, 50], lipid: [25, 30, 45], water: [55, 45], fibre: 'intact',
    note: { starch: 'Carbohydrases in the lining: maltose → glucose; absorbed', protein: 'Proteases make amino acids; absorbed', lipid: 'Lipase makes fatty acids + glycerol; absorbed', water: 'Much water absorbed here', fibre: 'Intact' } },
  ileum: { starch: [3, 7, 90], protein: [5, 7, 88], lipid: [6, 8, 86], water: [25, 75], fibre: 'intact',
    note: { starch: 'Most glucose absorbed', protein: 'Most amino acids absorbed', lipid: 'Most products absorbed', water: 'Most water absorbed in the small intestine', fibre: 'Intact' } },
  villus: { starch: [3, 7, 90], protein: [5, 7, 88], lipid: [6, 8, 86], water: [25, 75], fibre: 'intact',
    note: { starch: 'Glucose → capillaries (diffusion + active transport)', protein: 'Amino acids → capillaries', lipid: 'Into cells → lacteal (beyond GCSE)', water: 'Water absorbed', fibre: 'Stays in the lumen' } },
  colon_a: { starch: [2, 0, 98], protein: [3, 0, 97], lipid: [4, 0, 96], water: [15, 85], fibre: 'some fermented by bacteria',
    note: { starch: 'Small undigested remains', protein: 'Small undigested remains', lipid: 'Small undigested remains', water: 'Water and mineral ions absorbed', fibre: 'Bacteria break down some fibre' } },
  colon_b: { starch: [2, 0, 98], protein: [3, 0, 97], lipid: [4, 0, 96], water: [8, 92], fibre: 'forming faeces',
    note: { starch: '–', protein: '–', lipid: '–', water: 'Contents becoming more solid', fibre: 'Adds bulk to faeces' } },
  rectum: { starch: [2, 0, 98], protein: [3, 0, 97], lipid: [4, 0, 96], water: [6, 94], fibre: 'in faeces',
    note: { starch: 'Undigested remains in faeces', protein: 'Undigested remains in faeces', lipid: 'Undigested remains in faeces', water: 'Some water remains in faeces', fibre: 'Stored in faeces' } },
  anus: { starch: [2, 0, 98], protein: [3, 0, 97], lipid: [4, 0, 96], water: [6, 94], fibre: 'egested',
    note: { starch: 'Egested', protein: 'Egested', lipid: 'Egested', water: 'Egested in faeces', fibre: 'Egested' } }
};

// Tracker check questions (journal tab) – support the Nutrient Tracker badge.
export const TRACKER_QS = [
  { id: 'tr_q1', type: 'match', ao: 'AO1', marks: 3, prompt: 'Where does the CHEMICAL digestion of each nutrient start?',
    pairs: [{ left: 'Starch', answer: 'Mouth' }, { left: 'Protein', answer: 'Stomach' }, { left: 'Lipid', answer: 'Small intestine' }],
    choices: ['Mouth', 'Stomach', 'Small intestine', 'Large intestine'] },
  { id: 'tr_q2', type: 'match', ao: 'AO1', marks: 3, prompt: 'Where is each substance MAINLY absorbed?',
    pairs: [{ left: 'Glucose', answer: 'Small intestine' }, { left: 'Amino acids', answer: 'Small intestine' }, { left: 'Water (most of it)', answer: 'Small intestine' }, { left: 'Remaining water and mineral ions', answer: 'Large intestine' }],
    choices: ['Small intestine', 'Large intestine', 'Stomach', 'Mouth'] },
  { id: 'tr_q3', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Which statement about the tracker is correct?',
    options: [{ t: 'Different nutrients are digested in different places and at different rates', ok: true, fb: 'Correct.' }, { t: 'All nutrients are digested in the stomach at the same time', ok: false, fb: 'Starch starts in the mouth, lipids mainly in the small intestine.' }, { t: 'Fibre is digested to glucose in the small intestine', ok: false, fb: 'Human enzymes cannot digest fibre.' }, { t: 'Water is digested in the large intestine', ok: false, fb: 'Water is absorbed, not digested.' }] }
];
