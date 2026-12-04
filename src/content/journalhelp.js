// Literacy support for the field journal: syllable breakdowns, sentence starters
// and expandable "help me explain" ideas for each checkpoint.
export const SYLLABLES = {
  'absorption': 'ab·sorp·tion', 'active transport': 'ac·tive trans·port', 'alkaline': 'al·ka·line', 'amino acids': 'a·mee·no ac·ids',
  'amylase': 'am·i·lays', 'bolus': 'bo·lus', 'capillary': 'ca·pil·lar·y', 'carbohydrase': 'car·bo·hy·drase', 'carbohydrate': 'car·bo·hy·drate',
  'catalyst': 'cat·a·list', 'chyme': 'kime', 'concentration gradient': 'con·cen·tra·tion gra·di·ent', 'denatured': 'de·na·tured',
  'diffusion': 'dif·fu·sion', 'digestion': 'di·ges·tion', 'duodenum': 'dew·o·dee·num', 'egestion': 'ee·jes·tion', 'emulsify': 'e·mul·si·fy',
  'enzyme': 'en·zime', 'epithelial cell': 'ep·i·thee·li·al cell', 'excretion': 'ex·cree·tion', 'faeces': 'fee·sees', 'fatty acids': 'fat·ty ac·ids',
  'gallbladder': 'gall·blad·der', 'glycerol': 'glis·er·ol', 'hydrochloric acid': 'hy·dro·clor·ic ac·id', 'lacteal': 'lac·tee·al',
  'lipase': 'li·pays', 'lipid': 'lip·id', 'microvilli': 'my·cro·vil·eye', 'mitochondria': 'my·to·kon·dree·a', 'neutralise': 'new·tra·lise',
  'oesophagus': 'ee·sof·a·gus', 'optimum': 'op·ti·mum', 'pancreas': 'pan·cree·as', 'peristalsis': 'per·i·stal·sis', 'pharynx': 'far·inks',
  'protease': 'pro·tee·ays', 'pyloric sphincter': 'py·lor·ic sfink·ter', 'saliva': 'sa·ly·va', 'salivary gland': 'sal·i·var·y gland',
  'soluble': 'sol·u·ble', 'sphincter': 'sfink·ter', 'substrate': 'sub·strate', 'villi': 'vil·eye', 'villus': 'vil·us', 'emulsification': 'e·mul·si·fi·ca·tion'
};

export const OBS_HELP = {
  c1: { starters: ['The teeth broke the bread into…', 'This increased the…', 'Saliva contains…, which…', 'The tongue…'],
    ideas: ['Chewing is mechanical digestion: it increases surface area but does not change the molecules.', 'Salivary amylase begins to break starch into maltose, a sugar (chemical digestion).', 'Saliva lubricates the bolus for swallowing.'] },
  c2: { starters: ['The muscle behind the bolus…', 'Peristalsis is…', 'The oesophagus does not…'],
    ideas: ['Peristalsis is a wave of muscle contraction that pushes the bolus along.', 'The oesophagus transports food; it does not digest it.', 'Peristalsis works against gravity.'] },
  c3: { starters: ['The stomach wall was…', 'The acid…', 'The protease…', 'The mucus…'],
    ideas: ['Muscular walls churn food with gastric juice to form chyme.', 'Hydrochloric acid gives the protease its optimum pH and kills many microorganisms.', 'Mucus protects the stomach wall from acid and protease.'] },
  c4: { starters: ['Bile is made in… and stored in…', 'Bile is alkaline so…', 'Emulsification…', 'The pancreas…'],
    ideas: ['Bile neutralises acid and emulsifies lipids, increasing surface area for lipase.', 'Bile is not an enzyme.', 'The pancreas makes amylase, protease and lipase. Food does not pass through the liver, gallbladder or pancreas.'] },
  c5: { starters: ['Carbohydrases break… into…', 'Proteases break… into…', 'Lipase breaks… into…', 'The villi…'],
    ideas: ['Enzymes are specific because of the shape of their active site.', 'Products are small and soluble so they can be absorbed.', 'Villi increase surface area.'] },
  c6: { starters: ['The villus wall is… so…', 'The capillaries…', 'Glucose moved from… to… by…'],
    ideas: ['Large surface area (villi and microvilli), a wall one cell thick and a good blood supply speed up absorption.', 'The blood supply maintains a steep concentration gradient.', 'Active transport absorbs glucose against the concentration gradient using energy from respiration.'] },
  c7: { starters: ['The contents became…', 'Water moved from… into…', 'Fibre…', 'Bacteria…'],
    ideas: ['The large intestine absorbs water and mineral ions.', 'Fibre is undigested but adds bulk.', 'Faeces form as water is absorbed.'] },
  c8: { starters: ['The rectum…', 'Egestion is… but excretion is…'],
    ideas: ['Faeces are stored in the rectum and egested through the anus.', 'Egestion removes undigested food; excretion removes waste made by cells (e.g. CO₂, urea).'] }
};
