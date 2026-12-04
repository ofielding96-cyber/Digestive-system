// Original assessment items for AQA GCSE Biology 4.2.1, 4.2.2.1 and 4.1.3.
// ao: AO1 knowledge, AO2 application, AO3 analysis/evaluation. cmd = command word.
// Objective items (mcq, order, match) are marked automatically; short and extended
// answers are SELF-ASSESSED against a mark scheme (no keyword marking).
import { FIG_SYSTEM, FIG_PH_GRAPH, FIG_TEMP_GRAPH } from './figures.js';
const o = (t, ok, fb) => ({ t, ok: !!ok, fb });

export const CHALLENGES = {
  c1: [
    { id: 'c1_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which of these is chemical digestion?',
      options: [o('Amylase breaking starch into maltose', 1, 'Correct – bonds in starch are broken by an enzyme.'), o('Molars grinding bread', 0, 'Grinding is mechanical digestion.'), o('The tongue shaping a bolus', 0, 'No molecules are broken down.'), o('Swallowing', 0, 'Swallowing moves food.')] },
    { id: 'c1_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'A 1 cm cube of bread is cut into eight 0.5 cm cubes. The volume is the same. What happens to the total surface area?',
      options: [o('It doubles (6 cm² → 12 cm²)', 1, 'Correct: 8 × 6 × 0.5² = 12 cm². More surface for amylase to act on.'), o('It stays the same', 0, 'Volume stays the same, but surface area increases.'), o('It halves', 0, 'Cutting exposes new surfaces.'), o('It increases eight times', 0, 'Work it out: each small cube has 6 × 0.25 = 1.5 cm².')] },
    { id: 'c1_q3', type: 'short', ao: 'AO2', marks: 2, cmd: 'Explain', prompt: 'Explain why chewing food thoroughly helps digestion. (2 marks)',
      points: ['Chewing breaks food into smaller pieces / increases surface area', 'So enzymes (e.g. amylase) can act faster / more enzyme–substrate collisions', 'Food mixed with saliva / easier to swallow (allow)'] }
  ],
  c2: [
    { id: 'c2_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What is peristalsis?',
      options: [o('Waves of muscle contraction that push food along the gut', 1, 'Correct.'), o('Digestion of food by enzymes in the oesophagus', 0, 'The oesophagus does not digest food.'), o('Food falling to the stomach by gravity', 0, 'Peristalsis works against gravity too.'), o('Absorption of water', 0, 'That happens mainly in the intestines.')] },
    { id: 'c2_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'A person drinks water while lying down. The water still reaches the stomach. Which explains this?',
      options: [o('Muscles contract in waves behind the water and push it along', 1, 'Correct – peristalsis does not depend on gravity.'), o('The water is absorbed in the mouth', 0, 'Very little is absorbed in the mouth.'), o('The stomach sucks water down', 0, 'The stomach does not suck.'), o('Water is digested in the oesophagus', 0, 'Water is not digested.')] },
    { id: 'c2_q3', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which statement about the oesophagus is correct?',
      options: [o('It moves food but does not digest it', 1, 'Correct – it is for transport.'), o('It produces amylase', 0, 'Salivary glands and the pancreas make amylase.'), o('It absorbs most of the glucose', 0, 'Glucose is absorbed in the small intestine.'), o('It stores food for several hours', 0, 'That is the stomach.')] }
  ],
  c3: [
    { id: 'c3_q1', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each substance in the stomach to its function.',
      pairs: [{ left: 'Hydrochloric acid', answer: 'Provides optimum pH for protease and kills microorganisms' }, { left: 'Protease (pepsin)', answer: 'Breaks down protein' }, { left: 'Mucus', answer: 'Protects the stomach wall' }],
      choices: ['Provides optimum pH for protease and kills microorganisms', 'Breaks down protein', 'Protects the stomach wall', 'Emulsifies lipids'] },
    { id: 'c3_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'A protease works best at pH 2. What would happen to its activity if it were moved to pH 8?',
      options: [o('Activity would fall – pH 8 is far from its optimum and the active site may change shape', 1, 'Correct.'), o('Activity would increase – pH 8 is closer to neutral', 0, 'This enzyme’s optimum is pH 2.'), o('No change – enzymes are not affected by pH', 0, 'pH affects the shape of the active site.'), o('The enzyme would die', 0, 'Enzymes are not alive – they denature.')] },
    { id: 'c3_q3', type: 'short', ao: 'AO1', marks: 2, cmd: 'Explain', prompt: 'Explain why the stomach does not digest its own wall. (2 marks)',
      points: ['The stomach lining secretes / is covered by mucus', 'Mucus forms a barrier that protects the wall from acid and protease (which would digest the protein in the wall)'] }
  ],
  c4: [
    { id: 'c4_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Where is bile made and where is it stored?',
      options: [o('Made in the liver, stored in the gallbladder', 1, 'Correct.'), o('Made in the gallbladder, stored in the liver', 0, 'Swap them round.'), o('Made in the pancreas, stored in the duodenum', 0, 'The pancreas makes enzymes.'), o('Made in the stomach, stored in the gallbladder', 0, 'The stomach makes gastric juice.')] },
    { id: 'c4_q2', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which statement about bile is correct?',
      options: [o('It is alkaline and emulsifies lipids, but it is not an enzyme', 1, 'Correct.'), o('It is an enzyme that digests lipids', 0, 'Lipase digests lipids. Bile is not an enzyme.'), o('It is acidic and kills bacteria', 0, 'Bile is alkaline.'), o('It digests protein', 0, 'Proteases do that.')] },
    { id: 'c4_q3', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', prompt: 'A person has their gallbladder removed. After a fatty meal, lipid digestion is slower. Explain why. (3 marks)',
      points: ['Less bile is released at once / bile is not stored and concentrated', 'So lipids are not emulsified as well / larger droplets / smaller surface area for lipase', 'And acid is not neutralised as well, so pH is not optimum for lipase', 'So the rate of lipid digestion by lipase is lower'] }
  ],
  c5: [
    { id: 'c5_q1', type: 'match', ao: 'AO1', marks: 3, prompt: 'Match each enzyme to the product(s) of the reaction it catalyses.',
      pairs: [{ left: 'Carbohydrase (e.g. amylase)', answer: 'Simple sugars (e.g. glucose)' }, { left: 'Protease', answer: 'Amino acids' }, { left: 'Lipase', answer: 'Fatty acids and glycerol' }],
      choices: ['Simple sugars (e.g. glucose)', 'Amino acids', 'Fatty acids and glycerol', 'Starch'] },
    { id: 'c5_q2', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Why does each enzyme only catalyse one type of reaction?',
      options: [o('Its active site has a shape that only fits a specific substrate', 1, 'Correct – this is the lock-and-key model.'), o('It is used up after one reaction', 0, 'Enzymes are not used up.'), o('It only works at one temperature', 0, 'Temperature affects rate, not specificity.'), o('Each enzyme is made in a different organ', 0, 'Some organs make several enzymes.')] },
    { id: 'c5_q3', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which organ makes amylase, protease AND lipase?',
      options: [o('Pancreas', 1, 'Correct.'), o('Liver', 0, 'The liver makes bile.'), o('Stomach', 0, 'The stomach makes a protease.'), o('Salivary glands', 0, 'These make amylase.')] }
  ],
  c6: [
    { id: 'c6_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which feature of a villus gives a short diffusion distance?',
      options: [o('A wall that is a single layer of cells', 1, 'Correct.'), o('Microvilli', 0, 'These increase surface area.'), o('A good blood supply', 0, 'This maintains the concentration gradient.'), o('The lacteal', 0, 'This absorbs lipid products.')] },
    { id: 'c6_q2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Glucose concentration: lumen 2 mmol/dm³, blood 5 mmol/dm³. How is glucose absorbed?',
      options: [o('Active transport, using energy from respiration', 1, 'Correct – it moves against the concentration gradient.'), o('Diffusion', 0, 'Diffusion is from high to low concentration.'), o('Osmosis', 0, 'Osmosis is the movement of water.'), o('It is not absorbed', 0, 'Active transport absorbs it.')] },
    { id: 'c6_q3', type: 'short', ao: 'AO2', marks: 3, cmd: 'Explain', prompt: 'Explain how the structure of a villus is adapted for absorption. (3 marks)',
      points: ['Villi (and microvilli) give a large surface area', 'Wall is one cell thick / thin, giving a short diffusion distance', 'Good blood supply / many capillaries carry products away and maintain a steep concentration gradient', 'Many mitochondria release energy for active transport (allow)'] }
  ],
  c7: [
    { id: 'c7_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What is the main function of the large intestine?',
      options: [o('Absorbing water (and some mineral ions)', 1, 'Correct.'), o('Digesting protein', 0, 'That happens in the stomach and small intestine.'), o('Absorbing glucose', 0, 'Glucose is absorbed in the small intestine.'), o('Making bile', 0, 'The liver makes bile.')] },
    { id: 'c7_q2', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'In the simplified water-content model, contents entering the large intestine are 88% water and leave at 72% water. Which conclusion is valid?',
      options: [o('Water is absorbed as material moves through the large intestine', 1, 'Correct.'), o('The large intestine adds water', 0, 'The percentage falls.'), o('All water is absorbed in the large intestine', 0, 'Most water is absorbed in the small intestine.'), o('Fibre absorbs the water', 0, 'Water moves into the wall.')] },
    { id: 'c7_q3', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Why might a diet low in fibre lead to constipation?',
      options: [o('Less bulk, so peristalsis moves the contents less easily', 1, 'Correct.'), o('Fibre is needed to make amylase', 0, 'It is not.'), o('Fibre is absorbed into the blood', 0, 'Fibre is not absorbed.'), o('Fibre neutralises acid', 0, 'It does not.')] }
  ],
  c8: [
    { id: 'c8_q1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which process removes undigested food from the body?',
      options: [o('Egestion', 1, 'Correct.'), o('Excretion', 0, 'Excretion removes waste products of metabolism made inside cells, such as urea and carbon dioxide.'), o('Absorption', 0, 'Absorption takes substances in.'), o('Digestion', 0, 'Digestion breaks food down.')] },
    { id: 'c8_q2', type: 'order', ao: 'AO1', marks: 2, prompt: 'Sequencing challenge: put the parts of the alimentary canal in the order food passes through them.',
      items: ['Mouth', 'Oesophagus', 'Stomach', 'Small intestine', 'Large intestine', 'Rectum', 'Anus'],
      fb: 'Perfect sequence. Notice that the liver, gallbladder and pancreas are not on the list – food never passes through them.',
      hint: 'Food passes through one continuous tube. Accessory organs are not on the route.' },
    { id: 'c8_q3', type: 'order', ao: 'AO1', marks: 2, prompt: 'Put the stages of what happens to starch from bread in order.',
      items: ['Chewed into small pieces (mechanical digestion)', 'Salivary amylase starts breaking starch into maltose', 'Swallowed and moved by peristalsis', 'Amylase from the pancreas digests the rest of the starch to maltose in the small intestine', 'Carbohydrases from the small intestine lining break maltose into glucose', 'Glucose absorbed through villi into the blood'],
      fb: 'Correct. Digestion (breaking down) comes before absorption.', hint: 'Digestion comes before absorption.' }
  ]
};

export const EXAM = [
  { title: 'A. Multiple choice', questions: [
    { id: 'e_a1', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which level of organisation is the digestive system?', options: [o('Organ system', 1, 'Correct – organs working together.'), o('Organ', 0, 'The stomach is an organ.'), o('Tissue', 0, 'Muscle is a tissue.'), o('Cell', 0, 'Too small.')] },
    { id: 'e_a2', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which enzyme is made in BOTH the salivary glands and the pancreas?', options: [o('Amylase', 1, 'Correct. (The small intestine lining makes other carbohydrases, which finish turning maltose into glucose.)'), o('Lipase', 0, 'Lipase is made in the pancreas and small intestine, not the salivary glands.'), o('Protease', 0, 'Protease is made in the stomach, pancreas and small intestine, not the salivary glands.'), o('Bile', 0, 'Bile is not an enzyme.')] },
    { id: 'e_a3', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'An enzyme is heated to 70 °C, then cooled to 37 °C. It no longer works. Why?', options: [o('The active site changed shape permanently – it is denatured', 1, 'Correct.'), o('The enzyme died', 0, 'Enzymes are not alive.'), o('It ran out of energy', 0, 'Enzymes do not need energy to work.'), o('It was used up', 0, 'Enzymes are not used up.')] },
    { id: 'e_a4', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What is emulsification?', options: [o('Breaking lipid into small droplets to increase surface area', 1, 'Correct.'), o('Breaking lipids into fatty acids and glycerol', 0, 'That is chemical digestion by lipase.'), o('Neutralising stomach acid', 0, 'That is another job of bile.'), o('Absorbing lipids', 0, 'Not absorption.')] },
    { id: 'e_a5', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'Coeliac disease damages villi, making them shorter and flatter. What is the most likely effect?', options: [o('Less absorption of digested food, because surface area is reduced', 1, 'Correct.'), o('Faster absorption', 0, 'Smaller surface area slows absorption.'), o('No digestion of starch in the mouth', 0, 'The mouth is not affected.'), o('More bile production', 0, 'Not linked.')] },
    { id: 'e_a6', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Which is NOT part of the alimentary canal (food does not pass through it)?', options: [o('Pancreas', 1, 'Correct – it is an accessory organ.'), o('Oesophagus', 0, 'Food passes through it.'), o('Duodenum', 0, 'Food passes through it.'), o('Rectum', 0, 'Food passes through it.')] },
    { id: 'e_a7', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'What are the products of lipid digestion?', options: [o('Fatty acids and glycerol', 1, 'Correct.'), o('Amino acids', 0, 'From protein.'), o('Glucose', 0, 'From carbohydrate.'), o('Bile', 0, 'Bile is made in the liver.')] },
    { id: 'e_a8', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Iodine solution turns from orange-brown to blue-black. What does this show?', options: [o('Starch is present', 1, 'Correct.'), o('Sugar is present', 0, 'Benedict’s tests for reducing sugar.'), o('Protein is present', 0, 'Biuret tests for protein.'), o('Lipid is present', 0, 'Sudan III tests for lipid.')] }
  ] },
  { title: 'B. Labelling', questions: [
    { id: 'e_b1', type: 'match', ao: 'AO1', marks: 6, figure: FIG_SYSTEM, prompt: 'Name the structures labelled A–F on the diagram.',
      pairs: [{ left: 'A', answer: 'Oesophagus' }, { left: 'B', answer: 'Stomach' }, { left: 'C', answer: 'Liver' }, { left: 'D', answer: 'Pancreas' }, { left: 'E', answer: 'Small intestine' }, { left: 'F', answer: 'Large intestine' }],
      choices: ['Oesophagus', 'Stomach', 'Liver', 'Pancreas', 'Small intestine', 'Large intestine', 'Gallbladder', 'Trachea'] }
  ] },
  { title: 'C. Sequencing', questions: [
    { id: 'e_c1', type: 'order', ao: 'AO1', marks: 2, prompt: 'Put these in the order food passes through them.', items: ['Mouth', 'Pharynx', 'Oesophagus', 'Stomach', 'Duodenum', 'Ileum', 'Large intestine', 'Rectum', 'Anus'],
      fb: 'Correct sequence.', hint: 'The duodenum and ileum are both parts of the small intestine (these two names are beyond GCSE).' },
    { id: 'e_c2', type: 'order', ao: 'AO2', marks: 2, prompt: 'Required practical: put the steps for investigating the effect of pH on amylase in order.',
      items: ['Put a drop of iodine solution into each well of a spotting tile', 'Put amylase solution and a pH buffer in a test tube, and starch solution in another, in a water bath at about 35 °C for 5 minutes', 'Add the starch solution to the amylase and buffer, mix and start the stop clock', 'Every 10 seconds, put a drop of the mixture into a new well of iodine', 'Record the time when the iodine stays orange-brown (no starch left)', 'Repeat at different pH values and calculate rate = 1/time'],
      fb: 'Correct order.', hint: 'Prepare the tile and control the temperature before mixing.' }
  ] },
  { title: 'D. Matching enzymes', questions: [
    { id: 'e_d1', type: 'match', ao: 'AO1', marks: 3, prompt: 'Where is each enzyme made? Match each enzyme to its production sites.',
      pairs: [{ left: 'Amylase', answer: 'Salivary glands and pancreas' }, { left: 'Protease', answer: 'Stomach, pancreas and small intestine' }, { left: 'Lipase', answer: 'Pancreas and small intestine' }],
      choices: ['Salivary glands and pancreas', 'Stomach, pancreas and small intestine', 'Pancreas and small intestine', 'Liver and gallbladder'],
      fb: 'Correct. The lining of the small intestine also makes other carbohydrases, which break maltose into glucose.' }
  ] },
  { title: 'E. Graphs & data', questions: [
    { id: 'e_e1', type: 'mcq', ao: 'AO2', marks: 1, figure: FIG_PH_GRAPH, prompt: 'Use the graph (illustrative data). What is the optimum pH for this amylase?', options: [o('pH 7', 1, 'Correct – the highest rate.'), o('pH 9', 0, 'The rate is low here.'), o('pH 4', 0, 'The rate is low here.'), o('pH 5.5', 0, 'Read the peak of the graph.')] },
    { id: 'e_e2', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'At pH 6, starch was broken down in 40 s. Calculate the rate (1/time).', options: [o('0.025 s⁻¹', 1, 'Correct: 1 ÷ 40 = 0.025.'), o('40 s⁻¹', 0, 'Rate = 1 ÷ time.'), o('0.4 s⁻¹', 0, 'Check: 1 ÷ 40.'), o('2.5 s⁻¹', 0, 'Check the decimal place.')] },
    { id: 'e_e3', type: 'mcq', ao: 'AO2', marks: 1, figure: FIG_TEMP_GRAPH, prompt: 'Use the graph (illustrative data). Why does the rate fall above about 40 °C?', options: [o('The enzyme denatures: the active site changes shape so the substrate no longer fits', 1, 'Correct.'), o('Molecules move more slowly', 0, 'They move faster when warmer.'), o('The enzyme is killed', 0, 'Enzymes are not alive.'), o('The substrate is used up', 0, 'The graph is about temperature.')] },
    { id: 'e_e4', type: 'mcq', ao: 'AO3', marks: 1, prompt: 'In the pH practical, samples were taken every 30 seconds instead of every 10 seconds. How would this affect the results?', options: [o('The times would be less precise (resolution only to the nearest 30 s)', 1, 'Correct.'), o('The results would be more accurate', 0, 'Fewer samples means lower resolution.'), o('It would change the optimum pH of the enzyme', 0, 'Sampling does not change the enzyme.'), o('No effect at all', 0, 'Resolution would be lower.')] }
  ] },
  { title: 'F. Short answers', questions: [
    { id: 'e_f1', type: 'short', ao: 'AO1', marks: 2, cmd: 'Describe', prompt: 'Describe the role of bile in digestion. (2 marks)', points: ['Neutralises (hydrochloric) acid from the stomach / alkaline', 'Emulsifies lipids / breaks fats into small droplets, increasing surface area (for lipase)'] },
    { id: 'e_f2', type: 'short', ao: 'AO1', marks: 3, cmd: 'Explain', prompt: 'A student says, “Egestion is the same as excretion.” Explain why the student is wrong. (3 marks)', points: ['Egestion is removing undigested food / faeces', 'Excretion is removing waste made by (chemical reactions in) cells / metabolic waste', 'Example of excretion, e.g. carbon dioxide or urea', 'Faeces were never absorbed into cells (allow)'] },
    { id: 'e_f3', type: 'short', ao: 'AO1', marks: 2, cmd: 'Compare', prompt: 'Compare digestion and absorption. (2 marks)', points: ['Digestion breaks large (insoluble) molecules into small (soluble) molecules', 'Absorption is when small (soluble) molecules pass from the gut into the blood'] },
    { id: 'e_f4', type: 'short', ao: 'AO3', marks: 3, cmd: 'Evaluate', prompt: 'A student tested amylase at pH 5, 7 and 9, once each. They concluded “the optimum pH of amylase is exactly 7”. Evaluate this conclusion. (3 marks)', points: ['Only three pH values / large intervals – optimum could be between e.g. 6 and 8', 'Only one result per pH / no repeats – cannot identify anomalies or check repeatability', 'Suggest more pH values around 7 and repeats (to calculate a mean)', 'Conclusion is only partly supported / the optimum is near 7'] }
  ] },
  { title: 'G. Extended response', questions: [
    { id: 'e_g1', type: 'extended', ao: 'AO1', marks: 6, cmd: 'Explain', prompt: 'Explain how the digestive system is adapted to digest food and absorb the products. (6 marks)',
      placeholder: 'Plan: mouth → stomach → duodenum (bile, pancreas) → small intestine → villi. For each, link structure to function.',
      points: ['Teeth / churning break food into smaller pieces, increasing surface area for enzymes', 'Salivary glands, stomach, pancreas and small intestine secrete enzymes', 'Amylase → maltose, then other carbohydrases → glucose (or carbohydrases → simple sugars); proteases → amino acids; lipases → fatty acids and glycerol', 'Enzymes are specific because of the shape of their active site', 'Stomach acid gives protease its optimum pH; kills microorganisms', 'Bile neutralises acid (optimum pH for small intestine enzymes) and emulsifies lipids (larger surface area for lipase)', 'Small intestine is long / folded with villi and microvilli – large surface area', 'Villus wall one cell thick – short diffusion distance', 'Good blood supply maintains concentration gradient', 'Active transport (mitochondria) absorbs glucose against a gradient', 'Muscles move food by peristalsis'],
      levels: [{ level: 3, marks: '5–6', desc: 'A detailed and coherent explanation covering digestion and absorption. Several structures are each linked to their function and to the effect on digestion or absorption (feature → so/because → effect), in a logical sequence, using correct scientific terms.' },
        { level: 2, marks: '3–4', desc: 'An explanation of some adaptations, with some correct links between structure and function, but some points are just stated. May focus mainly on digestion OR absorption.' },
        { level: 1, marks: '1–2', desc: 'Simple statements about some features, with few or no links to function.' },
        { level: 0, marks: '0', desc: 'No relevant content.' }],
      tip: 'Top answers use “so” and “because” to link each structure to how it helps, e.g. “The villus wall is one cell thick, so the diffusion distance is short.”',
      chains: [['Villi have a large surface area.', 'Millions of villi (and microvilli) give a large surface area, so more glucose and amino acids can be absorbed into the blood per second.'],
        ['Bile emulsifies fat.', 'Bile emulsifies lipids into small droplets, which increases their surface area, so lipase digests them faster.'],
        ['The stomach has acid.', 'Hydrochloric acid gives the stomach protease its optimum pH, so protein digestion can begin; it also kills many microorganisms.']] },
    { id: 'e_g2', type: 'extended', ao: 'AO3', marks: 6, cmd: 'Plan', prompt: 'Plan an investigation into the effect of pH on the rate at which amylase breaks down starch. (6 marks)',
      placeholder: 'Include: equipment, independent/dependent/control variables, method in order, how to calculate rate, repeats, safety.',
      points: ['Independent variable: pH (use buffer solutions, at least 5 values)', 'Dependent variable: time for starch to disappear (iodine stays orange-brown)', 'Control variables: temperature (water bath), volumes/concentrations of starch and amylase', 'Spotting tile with iodine; sample at regular intervals (e.g. every 10 s)', 'Pre-warm the amylase + buffer and the starch in the water bath (about 35 °C) before mixing', 'Start the timer when the starch is added to the amylase', 'Repeat each pH (e.g. three times) and calculate a mean; identify anomalies', 'Rate = 1/time; plot rate against pH', 'Safety: eye protection; iodine is an irritant'],
      levels: [{ level: 3, marks: '5–6', desc: 'A coherent, logically ordered method that could be followed to produce valid results; identifies IV, DV and control variables, includes repeats and how rate is calculated.' },
        { level: 2, marks: '3–4', desc: 'A method with most of the main steps and some control variables. Some lack of detail or order.' },
        { level: 1, marks: '1–2', desc: 'Simple, incomplete statements. Method could not be followed to give valid results.' },
        { level: 0, marks: '0', desc: 'No relevant content.' }],
      tip: 'Write it as numbered steps. Say what you change, what you measure and what you keep the same – and how.',
      chains: [['Use a water bath.', 'Keep the tubes in a water bath at about 35 °C, so that temperature is controlled and only pH affects the rate.'],
        ['Repeat it.', 'Repeat each pH three times and calculate a mean, so that anomalies can be identified and the results are more repeatable.'],
        ['Time how long it takes.', 'Record the time when the iodine stays orange-brown, because this shows all the starch has been broken down; rate = 1 / time.']] }
  ] }
];

export const ALL_QUESTIONS = () => [...Object.values(CHALLENGES).flat(), ...EXAM.flatMap(s => s.questions)];
