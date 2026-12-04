// Thirteen environments ("stops") grouped into eight checkpoints that follow the
// meal along the alimentary canal. cp = control-point position on the route
// (see world/pathData.js); zone = range of the route that counts as "in" a stop.
// The villus stop is a separate, magnified environment (tube 'vil').

export const STOPS = [
  { id: 'mouth', checkpoint: 'c1', name: 'Mouth (oral cavity)', tube: 'main', cp: 1.1, lookCp: 2.8, zone: [0, 3.5] },
  { id: 'pharynx', checkpoint: 'c1', name: 'Pharynx (throat)', tube: 'main', cp: 4.15, lookCp: 5.6, zone: [3.5, 5.6] },
  { id: 'oesophagus', checkpoint: 'c2', name: 'Oesophagus', tube: 'main', cp: 6.8, lookCp: 8.5, zone: [5.6, 11] },
  { id: 'stomach', checkpoint: 'c3', name: 'Stomach', tube: 'main', cp: 12.7, lookAt: [15, -10, 3], zone: [11, 15.2] },
  { id: 'pylorus', checkpoint: 'c3', name: 'Pyloric sphincter', tube: 'main', cp: 15.55, lookCp: 17, zone: [15.2, 17.3] },
  { id: 'duodenum', checkpoint: 'c4', name: 'Duodenum', tube: 'main', cp: 18.7, lookCp: 19.7, zone: [17.3, 21.5] },
  { id: 'jejunum', checkpoint: 'c5', name: 'Small intestine (jejunum)', tube: 'main', cp: 22.9, lookCp: 23.6, zone: [21.5, 26.5] },
  { id: 'ileum', checkpoint: 'c5', name: 'Small intestine (ileum)', tube: 'main', cp: 27.4, lookCp: 28.2, zone: [26.5, 31.3] },
  { id: 'villus', checkpoint: 'c6', name: 'Inside a villus', tube: 'vil', cp: 0.6, lookCp: 1.6, zone: [0, 9], scale: 'cell' },
  { id: 'colon_a', checkpoint: 'c7', name: 'Large intestine: caecum & ascending colon', tube: 'main', cp: 32.6, lookCp: 33.6, zone: [31.3, 35] },
  { id: 'colon_b', checkpoint: 'c7', name: 'Large intestine: descending colon', tube: 'main', cp: 38.3, lookCp: 39.2, zone: [35, 42.5] },
  { id: 'rectum', checkpoint: 'c8', name: 'Rectum', tube: 'main', cp: 43.3, lookCp: 44.4, zone: [42.5, 45.6] },
  { id: 'anus', checkpoint: 'c8', name: 'Anal canal', tube: 'main', cp: 45.45, lookCp: 46.4, zone: [45.6, 47] }
];

export const CHECKPOINTS = [
  { id: 'c1', n: 1, title: 'Mouth & pharynx', stops: ['mouth', 'pharynx'], organ: 'Mouth',
    brief: 'The meal arrives: bread (mostly starch), egg (mostly protein) and olive oil (mostly lipid). Teeth break the food into smaller pieces, saliva mixes in, and the tongue shapes a soft ball of food – a bolus – ready to swallow.',
    focus: 'Mechanical and chemical digestion, surface area, salivary amylase (starch → maltose) and swallowing.', investigation: null },
  { id: 'c2', n: 2, title: 'Oesophagus', stops: ['oesophagus'], organ: 'Oesophagus',
    brief: 'A muscular tube from the throat to the stomach. Watch the waves of muscle contraction push the bolus along behind you.',
    focus: 'Peristalsis; the difference between moving food and digesting it.', investigation: null },
  { id: 'c3', n: 3, title: 'Stomach', stops: ['stomach', 'pylorus'], organ: 'Stomach',
    brief: 'A muscular bag with folded walls. Food is churned with gastric juice: hydrochloric acid and a protease enzyme. A layer of mucus protects the wall.',
    focus: 'Churning, hydrochloric acid, protease and pH, mucus protection and the pyloric sphincter.', investigation: 'A' },
  { id: 'c4', n: 4, title: 'Duodenum & accessory organs', stops: ['duodenum'], organ: 'Duodenum',
    brief: 'The first part of the small intestine. Ducts from the liver/gallbladder and the pancreas open here. Food does not pass through these organs – only bile and pancreatic juice flow in.',
    focus: 'Bile (made in the liver, stored in the gallbladder): neutralising acid and emulsifying lipids. Pancreatic enzymes.', investigation: 'C' },
  { id: 'c5', n: 5, title: 'Small intestine', stops: ['jejunum', 'ileum'], organ: 'Small intestine',
    brief: 'A long, folded tube lined with millions of villi. Enzymes finish breaking large insoluble molecules into small soluble ones that can be absorbed.',
    focus: 'Carbohydrases, proteases and lipases: their substrates, products, and where they are made and where they act.', investigation: 'B' },
  { id: 'c6', n: 6, title: 'Inside a villus', stops: ['villus'], organ: 'Villus (tissue and cell level)',
    brief: 'Shrink further to see a single villus, cut open. Follow glucose and amino acids into the blood capillaries, and fatty acids and glycerol into the epithelial cells.',
    focus: 'Large surface area, thin epithelium, good blood supply, concentration gradients, diffusion and active transport.', investigation: null },
  { id: 'c7', n: 7, title: 'Large intestine', stops: ['colon_a', 'colon_b'], organ: 'Large intestine',
    brief: 'What is left is mostly water, fibre, undigested material and bacteria. Water is absorbed here and the contents become more solid.',
    focus: 'Water and mineral absorption, gut bacteria, fibre and the formation of faeces.', investigation: 'D' },
  { id: 'c8', n: 8, title: 'Rectum & anus', stops: ['rectum', 'anus'], organ: 'Rectum',
    brief: 'Faeces are stored in the rectum until they are egested through the anus. The journey of the meal ends here.',
    focus: 'Storage, egestion, and the difference between egestion and excretion.', investigation: null }
];

export const checkpointOf = (stopId) => CHECKPOINTS.find(c => c.stops.includes(stopId));
export const stopIndex = (id) => STOPS.findIndex(s => s.id === id);
