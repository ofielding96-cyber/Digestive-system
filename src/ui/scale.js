import * as THREE from 'three';
import { h, openModal, toast } from './dom.js';
import { MiniViewer } from './viewer3d.js';
import { lumpGeometry } from '../world/organs.js';

/** Viewing scale (organ / tissue / cell), "Pause biology", and the specimen inspector. */
export const LEVELS = {
  organ: { name: 'Organ level', short: 'Organ', text: 'Whole organs such as the stomach and intestines. Molecules and bacteria are drawn hugely enlarged so that you can see them.', bar: 'Lumen of the small intestine ≈ 2.5–3 cm across; stomach can hold ≈ 1–1.5 litres.' },
  tissue: { name: 'Tissue level', short: 'Tissue', text: 'The lining of the small intestine: folds and villi. Each villus is about 0.5–1 mm long.', bar: 'Villi ≈ 0.5–1 mm long.' },
  cell: { name: 'Cell level', short: 'Cell', text: 'Inside a single villus: epithelial cells, microvilli, capillaries and a lacteal. Molecules are still drawn far larger than real size.', bar: 'Epithelial cell ≈ 20–30 µm tall; microvilli ≈ 1 µm long.' }
};

export class ScaleHud {
  constructor(app) {
    this.app = app; this.shown = null;
    const old = document.getElementById('scale-note'); if (old) old.remove();
    this.steps = {};
    const stepRow = h('div', { class: 'scale-steps', role: 'group', 'aria-label': 'Viewing scale' },
      h('span', { class: 'scale-title' }, 'Scale:'),
      ...['organ', 'tissue', 'cell'].map((k, i) => {
        const b = h('button', { class: 'scale-step', 'aria-pressed': 'false', title: LEVELS[k].name, onclick: () => this.jump(k) }, LEVELS[k].short);
        this.steps[k] = b; return [i ? h('span', { class: 'scale-arrow', 'aria-hidden': 'true' }, '›') : null, b];
      }));
    this.text = h('div', { class: 'scale-text sr-only', 'aria-live': 'polite' });
    this.bar = h('div', { class: 'scale-note' });
    this.pauseBtn = h('button', { class: 'btn small', id: 'btn-pause', 'aria-pressed': 'false', onclick: () => this.togglePause() }, '⏸ Pause biology (B)');
    this.el = h('div', { id: 'scale-hud' },
      stepRow, this.text, this.bar,
      h('div', { class: 'scale-note' }, 'Not to scale: models are simplified.'),
      h('div', { class: 'scale-tools' }, this.pauseBtn,
        h('button', { class: 'btn small', id: 'btn-specimen', onclick: () => openSpecimens(app) }, '🔬 Specimens')));
    document.getElementById('app').append(this.el);
  }

  /** organ / tissue / cell: travel to an environment at that scale */
  jump(k) {
    const app = this.app, cur = app.world.scaleLevel;
    if (k === cur) return;
    const target = k === 'cell' ? 'villus' : k === 'tissue' ? 'jejunum' : (app.lastMainStop || 'stomach');
    app.travelToId(target, true);
  }

  togglePause(force) {
    const w = this.app.world;
    w.bioPaused = force ?? !w.bioPaused;
    this.pauseBtn.setAttribute('aria-pressed', String(w.bioPaused));
    this.pauseBtn.textContent = w.bioPaused ? '▶ Resume biology (B)' : '⏸ Pause biology (B)';
    document.body.classList.toggle('bio-paused', w.bioPaused);
    toast(w.bioPaused ? 'Biology paused: muscle contractions, secretions and molecules are frozen. You can still move and look around.' : 'Biology resumed.', 'info', 3500);
  }

  update() {
    const w = this.app.world, lv = w.scaleLevel;
    if (!lv || lv === this.shown) return;
    const first = this.shown == null;
    this.shown = lv;
    Object.entries(this.steps).forEach(([k, b]) => { b.classList.toggle('on', k === lv); b.setAttribute('aria-pressed', String(k === lv)); });
    this.text.textContent = `${LEVELS[lv].name}. ${LEVELS[lv].text}`;
    this.bar.textContent = '📏 ' + LEVELS[lv].bar;
    if (!first) {
      this.el.classList.remove('flash'); void this.el.offsetWidth; this.el.classList.add('flash');
      toast(h('span', {}, h('strong', {}, `Scale change → ${LEVELS[lv].name}. `), LEVELS[lv].text), 'info', 5500);
    }
  }
}

// ---------------- specimen inspector ----------------
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
function ring(r = 0.25, col = 0xf2f2e4) { // a glucose ring (hexagon) – schematic
  const g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.45, 6), M(col)); g.rotation.x = Math.PI / 2; return g;
}
const AA_COLS = [0x5fc6e8, 0x7bd67b, 0xf0a04b, 0xd86fd0, 0xe8e070, 0x8f8ff0];
function bead(i, r = 0.17) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(r), M(AA_COLS[i % AA_COLS.length])); return m; }
function tail(len = 14, z = 0) { // fatty acid: zigzag hydrocarbon chain
  const pts = []; for (let i = 0; i < len; i++) pts.push(new THREE.Vector3(i * 0.16, (i % 2) * 0.12, z));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), len * 4, 0.045, 6), M(0xf2d060)));
  const head = new THREE.Mesh(new THREE.TetrahedronGeometry(0.13), M(0xf6b04a)); head.position.set(-0.08, 0.04, z); g.add(head);
  return g;
}
function glycerol() { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), M(0x9fd8f0)); b.position.y = (i - 1) * 0.32; g.add(b); } return g; }
function enzymeMesh() {
  const eg = lumpGeometry(0.9, 3, 4, [1, 1, 1], 0.07);
  const p = eg.attributes.position, v = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const d = v.clone().normalize().dot(X); if (d > 0.72) v.multiplyScalar(1 - 0.5 * (d - 0.72) / 0.28); p.setXYZ(i, v.x, v.y, v.z); }
  eg.computeVertexNormals();
  return new THREE.Mesh(eg, M(0xc77ad0, { roughness: 0.55 }));
}

const SPECIMENS = {
  starch: { name: 'Starch (part of a molecule)', type: 'Large carbohydrate · insoluble', size: 'Each glucose unit ≈ 1 nm. A starch molecule can contain thousands of glucose units.',
    facts: ['A long chain of glucose units joined together (with branches).', 'Too large to be absorbed – amylase digests it to maltose, then other carbohydrases digest maltose to glucose.', 'Iodine solution turns blue-black with starch.'],
    build: (g, L) => { const pts = []; for (let i = 0; i < 12; i++) { const r = ring(); r.position.set(-2.2 + i * 0.4, Math.sin(i * 0.7) * 0.3, Math.cos(i * 0.7) * 0.3); g.add(r); pts.push(r); }
      for (let i = 0; i < 4; i++) { const r = ring(); r.position.set(0.2 + i * 0.35, 0.5 + i * 0.36, 0.1); g.add(r); }
      L('Glucose unit', pts[2]); L('Branch', g.children[14]); } },
  glucose: { name: 'Glucose', type: 'Simple sugar · small and soluble', size: '≈ 1 nm (one millionth of a millimetre).',
    facts: ['A product of carbohydrate digestion.', 'Small and soluble, so it can be absorbed through the villi into the blood.', 'Used in respiration to release energy; also used to build larger carbohydrates.'],
    build: (g, L) => { const r = ring(0.7); g.add(r); L('Ring of atoms (schematic hexagon)', r); } },
  protein: { name: 'Protein (folded chain)', type: 'Large molecule · chain of amino acids', size: 'A typical protein ≈ 5–10 nm across; made of hundreds of amino acids.',
    facts: ['A long chain of amino acids (different shapes and colours here), folded into a specific shape.', 'Digested by proteases into amino acids.', 'Biuret reagent turns purple/lilac with protein.'],
    build: (g, L) => { let p = new THREE.Vector3(); const rnd = (i) => Math.sin(i * 12.9898) * 43758.5453 % 1;
      const pts = []; for (let i = 0; i < 26; i++) { const b = bead(i); p = p.clone().add(new THREE.Vector3(Math.sin(i * 1.3) * 0.32, Math.cos(i * 0.9) * 0.3, Math.sin(i * 0.7 + rnd(i)) * 0.3)); if (p.length() > 1.1) p.multiplyScalar(0.7); b.position.copy(p); g.add(b); pts.push(p.clone()); }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.04, 6), M(0xbfbfbf)));
      L('One amino acid', g.children[5]); } },
  amino: { name: 'Amino acids', type: 'Small and soluble', size: '≈ 0.5–1 nm.',
    facts: ['Products of protein digestion. There are 20 different amino acids in our proteins.', 'Absorbed into the blood; used to build new proteins.'],
    build: (g, L) => { for (let i = 0; i < 5; i++) { const b = bead(i, 0.32); b.position.set((i - 2) * 0.85, Math.sin(i) * 0.3, 0); g.add(b); } L('Different amino acids', g.children[2]); } },
  lipid: { name: 'Lipid (triglyceride)', type: 'Fat/oil molecule · insoluble in water', size: '≈ 2–3 nm long.',
    facts: ['One glycerol joined to three fatty acids.', 'Insoluble: forms drops in water. Bile emulsifies the drops; lipase digests the molecules.', 'Sudan III stains lipids red.'],
    build: (g, L) => { const gl = glycerol(); gl.position.x = -1.2; g.add(gl); for (let i = 0; i < 3; i++) { const t = tail(14, 0); t.position.set(-1.0, (i - 1) * 0.32, 0); g.add(t); }
      L('Glycerol', gl); L('Fatty acid', g.children[3]); } },
  products: { name: 'Fatty acids + glycerol', type: 'Products of lipid digestion', size: '≈ 1–2 nm.',
    facts: ['Lipase breaks the bonds between glycerol and the fatty acids.', 'These products are absorbed by the epithelial cells of the villi.'],
    build: (g, L) => { const gl = glycerol(); gl.position.x = -1.8; g.add(gl); for (let i = 0; i < 3; i++) { const t = tail(12, 0); t.position.set(-0.6 + i * 0.25, (i - 1) * 0.85, 0); g.add(t); }
      L('Glycerol', gl); L('Separate fatty acids', g.children[1]); } },
  enzyme: { name: 'Enzyme with active site', type: 'Protein · biological catalyst', size: 'Amylase ≈ 5–7 nm across.',
    facts: ['A protein folded into a specific 3D shape.', 'The active site (the notch) has a shape complementary to its substrate.', 'High temperature or the wrong pH changes the shape of the active site – the enzyme is denatured.', 'The lock-and-key model is a simplified model.'],
    build: (g, L) => { const e = enzymeMesh(); g.add(e); const a = new THREE.Object3D(); a.position.set(0.75, 0, 0); g.add(a); L('Active site', a);
      const sub = new THREE.Group(); for (let k = 0; k < 3; k++) { const r = ring(0.17); r.position.x = k * 0.36; sub.add(r); } sub.position.set(1.55, 0, 0); g.add(sub); L('Substrate', sub); } },
  villus: { name: 'Villus', type: 'Tissue level · many cells', size: '≈ 0.5–1 mm long, ≈ 0.1 mm wide.',
    facts: ['Covered by a single layer of epithelial cells (short diffusion distance).', 'Large surface area (with microvilli on each cell).', 'Dense capillary network (good blood supply) and a central lacteal.'],
    build: (g, L) => { const prof = []; for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(0.55 * (t < 0.85 ? 1 : Math.sqrt(1 - ((t - 0.85) / 0.15) ** 2)) + 0.001, t * 3.2 - 1.6)); }
      const outer = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), M(0xe8b4a0, { transparent: true, opacity: 0.38, depthWrite: false })); g.add(outer);
      const lac = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 12), M(0xf4e7b0)); lac.position.y = -0.2; g.add(lac);
      for (let k = 0; k < 6; k++) { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; const a = k * 1.05 + t * 2.2; pts.push(new THREE.Vector3(Math.cos(a) * 0.42, t * 2.8 - 1.55, Math.sin(a) * 0.42)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.03, 5), M(k % 2 ? 0x3a5ad0 : 0xd03030))); }
      L('Epithelium (one cell thick)', outer); L('Lacteal (beyond GCSE)', lac); L('Capillaries', g.children[2]); } },
  cell: { name: 'Epithelial cell with microvilli', type: 'Cell level', size: '≈ 20–30 µm tall; microvilli ≈ 1 µm long.',
    facts: ['Microvilli increase the surface area of the cell membrane.', 'Many mitochondria release energy for active transport.', 'Nucleus controls the cell’s activities.'],
    build: (g, L) => { const body = new THREE.Mesh(new THREE.BoxGeometry(1, 2.4, 1), M(0xe8c8b0, { transparent: true, opacity: 0.42, depthWrite: false })); g.add(body);
      const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), M(0x7a4ea8)); nuc.position.y = -0.6; nuc.scale.y = 1.3; g.add(nuc);
      for (let i = 0; i < 6; i++) { const mi = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 4, 8), M(0xd8703a)); mi.position.set(Math.sin(i * 2) * 0.3, 0.2 + (i % 3) * 0.25, Math.cos(i * 2) * 0.3); mi.rotation.z = i; g.add(mi); }
      const mv = new THREE.Group(); for (let x = 0; x < 7; x++) for (let z = 0; z < 7; z++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6), M(0xf2dccb)); r.position.set(-0.42 + x * 0.14, 1.36, -0.42 + z * 0.14); mv.add(r); } g.add(mv);
      L('Microvilli (brush border)', mv); L('Nucleus', nuc); L('Mitochondria', g.children[3]); L('Cell membrane', body); } }
};

export function openSpecimens(app, first = 'starch') {
  if (app.nav?.exitLock) app.nav.exitLock();
  const stage = h('div', { class: 'viewer specimen-viewer' });
  const info = h('div', { class: 'specimen-info' });
  const tabs = h('div', { class: 'seg wrap', role: 'tablist', 'aria-label': 'Choose a specimen' });
  const body = h('div', { class: 'specimen' }, tabs, h('div', { class: 'specimen-row' }, stage, info),
    h('p', { class: 'small muted' }, 'Schematic models – not to scale and not real molecular structures. Drag to rotate (or use the arrow keys). Molecules are shown millions of times larger than real size.'));
  let viewer;
  const m = openModal({ title: 'Specimen inspector', content: body, wide: true, onClose: () => viewer && viewer.dispose() });
  viewer = new MiniViewer(stage, { distance: 5 });
  const show = (kind) => {
    [...tabs.children].forEach(b => { const on = b.dataset.k === kind; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    viewer.pivot.clear(); viewer.clearLabels();
    const d = SPECIMENS[kind], g = new THREE.Group();
    viewer.pivot.add(g);
    d.build(g, (t, obj) => viewer.addLabel(t, obj));
    viewer.dist = 5;
    info.innerHTML = '';
    info.append(h('span', { class: 'tag' }, 'Schematic'), h('h3', {}, d.name), h('p', { class: 'muted' }, d.type),
      h('p', {}, h('strong', {}, 'Typical size: '), d.size), h('ul', {}, d.facts.map(f => h('li', {}, f))));
    viewer.onFrame = (dt) => { if (!app.world.bioPaused && !app.settings.get('reducedMotion')) g.rotation.y += dt * 0.3; };
  };
  [['starch', 'Starch'], ['glucose', 'Glucose'], ['protein', 'Protein'], ['amino', 'Amino acids'], ['lipid', 'Lipid'], ['products', 'Fatty acids + glycerol'], ['enzyme', 'Enzyme'], ['villus', 'Villus'], ['cell', 'Epithelial cell']].forEach(([k, t]) =>
    tabs.append(h('button', { class: 'seg-btn', role: 'tab', 'data-k': k, 'aria-selected': 'false', onclick: () => show(k) }, t)));
  show(SPECIMENS[first] ? first : 'starch');
  return m;
}
