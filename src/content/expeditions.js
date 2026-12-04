// Expedition lengths, built from the same environments, hotspots and tasks.
export const EXPEDITIONS = {
  express: {
    id: 'express', name: 'Express', time: '15–20 minutes',
    desc: 'One stop for each of the 8 checkpoints, the key hotspots, three field tasks and a short multiple-choice check.',
    stops: ['mouth', 'oesophagus', 'stomach', 'duodenum', 'jejunum', 'villus', 'colon_b', 'rectum'],
    hotspots: ['h_meal', 'h_teeth', 'h_amylase_mouth', 'h_peristalsis', 'h_hcl', 'h_pepsin', 'h_mucus', 'h_bile', 'h_emulsify', 'h_pancreas',
      'h_villi', 'h_reaction', 'h_carbohydrase', 'h_lipase', 'h_vil_epi', 'h_vil_cap', 'h_active', 'h_water', 'h_fibre', 'h_egestion'],
    fieldTasks: ['ft_chew', 'ft_bile', 'ft_villi'],
    challenges: false, investigations: [], exam: ['A. Multiple choice']
  },
  core: {
    id: 'core', name: 'Core', time: '35–45 minutes',
    desc: 'All 13 environments and 8 checkpoints, every hotspot, the checkpoint challenges, selected field tasks, one investigation (the pH and amylase required practical) and the core exam questions.',
    stops: null, hotspots: null,
    fieldTasks: ['ft_chew', 'ft_peri', 'ft_ph', 'ft_bile', 'ft_enzyme', 'ft_villi', 'ft_water'],
    challenges: true, investigations: ['B'], exam: ['A. Multiple choice', 'B. Labelling', 'C. Sequencing', 'D. Matching enzymes']
  },
  full: {
    id: 'full', name: 'Full', time: '70–100 minutes (can be split over lessons)',
    desc: 'Everything: all field tasks, all four investigations and every exam section, including both 6-mark questions.',
    stops: null, hotspots: null,
    fieldTasks: ['ft_chew', 'ft_peri', 'ft_ph', 'ft_bile', 'ft_enzyme', 'ft_villi', 'ft_water', 'ft_route'],
    challenges: true, investigations: ['A', 'B', 'C', 'D'], exam: 'all'
  }
};
export const expeditionOf = (d) => EXPEDITIONS[d && d.expedition] || EXPEDITIONS.core;
