// Control points for the procedurally generated digestive route.
// The alimentary canal is ONE open centreline: food enters at the mouth and
// leaves at the anus. The liver, gallbladder and pancreas are NOT on the route
// (food never passes through them) – they connect by ducts only.
//
//   r       lumen radius (world units). NOT TO SCALE – see scale notes.
//   region  anatomical environment this segment (cp -> cp+1) belongs to
//   col     wall colour
//   flat    vertical flattening of the cross-section (oral cavity)
//   folds   longitudinal mucosal folds (oesophagus)
//   rugae   meandering gastric folds (stomach)
//   plicae  circular folds (small intestine)
//   haustra pouches + taeniae coli bands (large intestine)
//   oes / churn  weight of oesophageal peristalsis / gastric churning in the wall shader
//   cap     maximum distance the camera may move from the centreline
//   sph     a sphincter sits exactly at this control point

const MOUTH = 0xc87a7c, PHAR = 0xb9686c, OES = 0xc98a86, STOM = 0xc2706c, DUO = 0xd69c88, JEJ = 0xda9a8e, ILE = 0xd4968c,
  COLON = 0xbf8f7c, RECT = 0xb48174, ANUS = 0xa06e68;

const cp = (p, r, region, o = {}) => ({
  p, r, region, col: o.col ?? 0xc08080, sph: o.sph || null,
  flat: o.flat || 0, folds: o.folds || 0, rugae: o.rugae || 0, plicae: o.plicae || 0, haustra: o.haustra || 0,
  oes: o.oes || 0, churn: o.churn || 0, rough: o.rough ?? 0.02, cap: o.cap ?? 99, v: o.v ?? 1
});

export const MAIN_REGIONS = ['mouth', 'pharynx', 'oesophagus', 'stomach', 'duodenum', 'jejunum', 'ileum', 'colon', 'rectum', 'anus'];

export const MAIN_CPS = [
  // 0-3 oral cavity (lips at cp0, facing -z towards the throat)
  cp([0, 60, 15], 3.0, 'mouth', { col: 0xb05a60, cap: 1.2 }),
  cp([0, 60, 10], 6.6, 'mouth', { col: MOUTH, flat: 0.3, cap: 1.4 }),
  cp([0, 60.4, 4], 7.2, 'mouth', { col: MOUTH, flat: 0.3, cap: 1.6 }),
  cp([0, 60, -2], 6.0, 'mouth', { col: MOUTH, flat: 0.22, cap: 1.6 }),
  // 4-5 pharynx (throat): turns downwards
  cp([0, 57.5, -7], 4.2, 'pharynx', { col: PHAR, cap: 1.6 }),
  cp([0, 52.5, -9], 3.3, 'pharynx', { col: PHAR }),
  // 6-10 oesophagus: muscular tube with longitudinal folds
  cp([0, 46.5, -9], 2.6, 'oesophagus', { col: OES, folds: 1, oes: 1 }),
  cp([0.5, 38, -8.6], 2.6, 'oesophagus', { col: OES, folds: 1, oes: 1 }),
  cp([1, 29, -8.2], 2.6, 'oesophagus', { col: OES, folds: 1, oes: 1 }),
  cp([1.6, 20, -7.6], 2.6, 'oesophagus', { col: OES, folds: 1, oes: 1 }),
  cp([2.2, 12, -7], 2.5, 'oesophagus', { col: OES, folds: 0.8, oes: 0.8 }),
  // 11 lower oesophageal (cardiac) sphincter
  cp([3, 6, -6], 1.8, 'oesophagus', { col: OES, sph: 'les', folds: 0.4 }),
  // 12-16 stomach: fundus/body/antrum, then pyloric canal
  cp([7.5, 1, -5], 7.2, 'stomach', { col: STOM, rugae: 0.7, churn: 0.6, cap: 3 }),
  cp([12.5, -6.5, -3], 10.5, 'stomach', { col: STOM, rugae: 1, churn: 1, cap: 4 }),
  cp([12, -15, -1], 9.4, 'stomach', { col: STOM, rugae: 1, churn: 1, cap: 3.5 }),
  cp([4, -20.5, 1], 6.4, 'stomach', { col: STOM, rugae: 0.8, churn: 1, cap: 2.5 }),
  cp([-2.5, -19.5, 2], 3.4, 'stomach', { col: STOM, rugae: 0.5, churn: 0.4 }),
  // 17 pyloric sphincter
  cp([-6, -17.8, 2], 1.7, 'stomach', { col: STOM, sph: 'pyloric' }),
  // 18-21 duodenum: C-shaped first part of the small intestine (bile and pancreatic ducts open here)
  cp([-10, -17, 2], 3.0, 'duodenum', { col: DUO, plicae: 0.5, cap: 1.2 }),
  cp([-14, -21, 2], 3.1, 'duodenum', { col: DUO, plicae: 0.8, cap: 1.2 }),
  cp([-14, -28, 1.5], 3.1, 'duodenum', { col: DUO, plicae: 1, cap: 1.2 }),
  cp([-9, -32, 1], 3.0, 'duodenum', { col: DUO, plicae: 1, cap: 1.2 }),
  // 22-26 jejunum
  cp([-1, -32, 0], 3.0, 'jejunum', { col: JEJ, plicae: 1, cap: 1.2 }),
  cp([7, -31, -1], 3.0, 'jejunum', { col: JEJ, plicae: 1, cap: 1.2 }),
  cp([12, -36, -1], 3.0, 'jejunum', { col: JEJ, plicae: 1, cap: 1.2 }),
  cp([8, -41.5, 0], 3.0, 'jejunum', { col: JEJ, plicae: 1, cap: 1.2 }),
  cp([0, -42.5, 2], 2.9, 'jejunum', { col: JEJ, plicae: 0.9, cap: 1.2 }),
  // 27-30 ileum
  cp([-8, -41, 3], 2.8, 'ileum', { col: ILE, plicae: 0.7, cap: 1.2 }),
  cp([-12, -46.5, 2], 2.8, 'ileum', { col: ILE, plicae: 0.6, cap: 1.2 }),
  cp([-6, -50.5, 1], 2.7, 'ileum', { col: ILE, plicae: 0.5, cap: 1.2 }),
  cp([-13, -53.5, 0], 2.6, 'ileum', { col: ILE, plicae: 0.4, cap: 1.2 }),
  // 31 ileocaecal valve
  cp([-17, -53.5, -2.5], 1.7, 'ileum', { col: ILE, sph: 'ileocaecal' }),
  // 32-42 large intestine: caecum, ascending, transverse, descending, sigmoid colon
  cp([-21.5, -53, -6.5], 6.0, 'colon', { col: COLON, haustra: 1, cap: 2.2 }),
  cp([-22.5, -42, -12], 5.5, 'colon', { col: COLON, haustra: 1 }),
  cp([-22.5, -28, -15], 5.5, 'colon', { col: COLON, haustra: 1 }),
  cp([-18, -17, -18.5], 5.2, 'colon', { col: COLON, haustra: 1 }),
  cp([-6, -12, -21], 5.2, 'colon', { col: COLON, haustra: 1 }),
  cp([8, -11, -22], 5.2, 'colon', { col: COLON, haustra: 1 }),
  cp([20, -15, -20], 5.0, 'colon', { col: COLON, haustra: 1 }),
  cp([24, -28, -16.5], 5.0, 'colon', { col: COLON, haustra: 1 }),
  cp([22, -42, -13.5], 4.9, 'colon', { col: COLON, haustra: 0.9 }),
  cp([14, -52, -12], 4.8, 'colon', { col: COLON, haustra: 0.7 }),
  cp([5, -55, -8], 4.6, 'colon', { col: COLON, haustra: 0.4 }),
  // 43-45 rectum
  cp([0, -60.5, -6], 5.0, 'rectum', { col: RECT, cap: 2 }),
  cp([-1, -67, -5], 5.2, 'rectum', { col: RECT, cap: 2 }),
  cp([-1, -72, -4], 3.4, 'rectum', { col: RECT }),
  // 46-47 anal canal: internal & external anal sphincters
  cp([-1, -75.5, -3.5], 1.4, 'anus', { col: ANUS, sph: 'anal' }),
  cp([-1, -78.5, -3], 1.3, 'anus', { col: ANUS })
];

export const SPHINCTER_INFO = {
  les: { name: 'Lower oesophageal sphincter', short: 'sphincter at the entrance to the stomach', ext: false,
    back: 'The sphincter at the top of the stomach tightens behind you. It helps stop acidic stomach contents moving back up into the oesophagus.',
    shut: 'The sphincter is contracted. Wait a moment – it relaxes as food arrives.' },
  pyloric: { name: 'Pyloric sphincter', short: 'sphincter at the exit of the stomach', ext: false,
    back: 'The pyloric sphincter blocks the way back. Chyme moves from the stomach into the duodenum, not backwards.',
    shut: 'The pyloric sphincter is closed. It opens now and then to let small amounts of chyme into the duodenum – wait for it to relax.' },
  ileocaecal: { name: 'Ileocaecal valve', short: 'valve between the small and large intestine', ext: true,
    back: 'The ileocaecal valve stops material moving back from the large intestine into the small intestine.',
    shut: 'The ileocaecal valve is closed for now – it relaxes as material arrives.' },
  anal: { name: 'Anal sphincters', short: 'ring muscles that keep the anus closed', ext: false,
    back: 'You cannot go back through here.',
    shut: 'The anal sphincters stay closed until egestion. This is the end of the alimentary canal – the expedition finishes here.' }
};

// Side openings seen from inside the route (non-navigable stubs).
// cpf = position on the route, dir = rough world direction, kind = what joins / leaves.
export const BRANCHES = [
  { id: 'larynx', cpf: 4.75, dir: [0, -0.35, 1], r: 1.5, kind: 'airway', col: 0xc49a96, name: 'opening of the larynx and trachea (airway)' },
  { id: 'bileduct', cpf: 19.62, dir: [1, -0.15, 0.3], r: 0.55, kind: 'duct', col: 0x9a9a52, name: 'common bile duct + pancreatic duct (ampulla)' },
  { id: 'appendix', cpf: 32.2, dir: [-0.2, -1, 0.3], r: 0.9, kind: 'appendix', col: 0xb08a7a, name: 'opening of the appendix' }
];

// ---------------- cellular-scale environment: inside a villus ----------------
// A separate scene placed far from the canal. Pupils "zoom in" to it from the
// small intestine. The path loops round a giant, cut-open villus.
export const VILLUS_ORIGIN = [0, -260, 0];
const vo = (x, y, z) => [VILLUS_ORIGIN[0] + x, VILLUS_ORIGIN[1] + y, VILLUS_ORIGIN[2] + z];
export const VIL_CPS = [
  cp(vo(-2, 3, 26), 5, 'villus', { col: 0xd9a68a }),
  cp(vo(-3, 5, 16), 5, 'villus', { col: 0xd9a68a }),
  cp(vo(-1, 6, 11), 5, 'villus', { col: 0xd9a68a }),
  cp(vo(5, 11, 9), 5, 'villus', { col: 0xd9a68a }),
  cp(vo(9, 17, 5), 5, 'villus', { col: 0xd9a68a }),
  cp(vo(8, 23, -1), 5, 'villus', { col: 0xd9a68a }),
  cp(vo(1, 27, -2), 5, 'villus', { col: 0xd9a68a }),
  cp(vo(-6, 24, 3), 5, 'villus', { col: 0xd9a68a }),
  cp(vo(-9, 16, 7), 5, 'villus', { col: 0xd9a68a })
];

export { cp };
