import * as THREE from 'three';
import { h, openModal } from './dom.js';
import { MiniViewer } from './viewer3d.js';
import { MAIN_CPS, BRANCHES } from '../world/pathData.js';
import { lumpGeometry } from '../world/organs.js';

/**
 * Anatomy overview: a procedural external model of the digestive system built from the
 * SAME route the expedition follows (so the "you are here" marker is exact). Simplified and
 * not to scale – the real small intestine is about 6 m long and far more coiled.
 * Alimentary canal = solid, teal labels. Accessory organs (liver, gallbladder, pancreas,
 * salivary glands) = amber labels; food never passes through them.
 */
const SC = 0.065; // world units → model units
const OFF = new THREE.Vector3(0, 0.8, 0);
const P = (v) => new THREE.Vector3(...v).multiplyScalar(SC).add(OFF.clone().multiplyScalar(1));

const ORGAN_OF = { mouth: 'mouth', pharynx: 'pharynx', oesophagus: 'oesophagus', stomach: 'stomach', duodenum: 'small', jejunum: 'small', ileum: 'small', colon: 'large', rectum: 'rectum', anus: 'anus' };
const ORGAN_COL = { mouth: 0xd07a7a, pharynx: 0xc86e70, oesophagus: 0xd48c84, stomach: 0xd0706a, small: 0xe0a090, large: 0xc49680, rectum: 0xb88274, anus: 0xa87068 };
const STOP_ORGAN = { mouth: 'mouth', pharynx: 'pharynx', oesophagus: 'oesophagus', stomach: 'stomach', pylorus: 'stomach', duodenum: 'small', jejunum: 'small', ileum: 'small', villus: 'small', colon_a: 'large', colon_b: 'large', rectum: 'rectum', anus: 'anus' };

function sweep(points, radii, radial = 16, closedEnds = true) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const N = Math.max(8, points.length * 10);
  const frames = curve.computeFrenetFrames(N, false);
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = curve.getPointAt(t), f = t * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f));
    const r = radii[k] + (radii[k + 1] - radii[k]) * (f - k);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2, n = frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return { geo: g, curve };
}

function buildModel() {
  const root = new THREE.Group();
  const organs = {}, accessory = {}, mats = [];
  const mat = (c, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, transparent: true, opacity: 1, ...o }); mats.push(m); return m; };
  // ---- alimentary canal: one mesh per organ along the real route
  const groups = {};
  MAIN_CPS.forEach((c, i) => { const org = ORGAN_OF[c.region]; (groups[org] ||= []).push(i); });
  const canalCurvePts = MAIN_CPS.map(c => P(c.p));
  Object.entries(groups).forEach(([org, ids]) => {
    const a = Math.max(0, ids[0] - 1), b = Math.min(MAIN_CPS.length - 1, ids[ids.length - 1] + 1);
    const pts = [], rr = [];
    for (let i = a; i <= b; i++) { pts.push(P(MAIN_CPS[i].p)); let r = MAIN_CPS[i].r * SC * 1.05; if (org === 'small') r *= 0.9; if (org === 'mouth') r *= 0.75; rr.push(r); }
    const { geo } = sweep(pts, rr, 18);
    const m = new THREE.Mesh(geo, mat(ORGAN_COL[org])); m.userData.organ = org; root.add(m); organs[org] = m;
  });
  // ---- accessory organs (food does NOT pass through these)
  const liver = new THREE.Mesh(lumpGeometry(1, 3, 21, [1.55, 0.62, 0.8], 0.08), mat(0x7e3a30, { roughness: 0.5 }));
  liver.position.copy(P([-7, 3, 4])); liver.rotation.z = -0.25; root.add(liver); accessory.liver = liver;
  const gb = new THREE.Mesh(lumpGeometry(0.22, 2, 4, [0.8, 1.4, 0.8], 0.05), mat(0x5f7a32, { roughness: 0.4 }));
  gb.position.copy(P([-10.5, -6.5, 7])); gb.rotation.z = 0.5; root.add(gb); accessory.gallbladder = gb;
  const pan = new THREE.Mesh(lumpGeometry(0.5, 3, 9, [2.2, 0.42, 0.5], 0.12), mat(0xe2b880, { roughness: 0.7 }));
  pan.position.copy(P([-2, -22, -5])); pan.rotation.z = 0.18; root.add(pan); accessory.pancreas = pan;
  const sal = new THREE.Group();
  [[-5.5, 57, 6], [5.5, 57, 6], [-3, 55, 9], [3, 55, 9]].forEach(p => { const s = new THREE.Mesh(lumpGeometry(0.16, 2, 3, [1, 0.8, 1.2], 0.1), mat(0xe0a890)); s.position.copy(P(p)); sal.add(s); });
  root.add(sal); accessory.salivary = sal;
  // ducts: bile (liver/gallbladder → duodenum) and pancreatic (pancreas → duodenum)
  const amp = P(MAIN_CPS[19].p).lerp(P(MAIN_CPS[20].p), 0.62);
  const bileCurve = new THREE.CatmullRomCurve3([P([-9, -3, 6]), P([-10.5, -6.5, 7]), P([-12.5, -14, 5]), P([-13, -20, 3.5]), amp]);
  const panCurve = new THREE.CatmullRomCurve3([P([8, -21, -6]), P([0, -22.5, -5]), P([-8, -23, -2]), P([-12, -23, 0.5]), amp]);
  const bileDuct = new THREE.Mesh(new THREE.TubeGeometry(bileCurve, 48, 0.035, 8), mat(0x7fa040)); root.add(bileDuct);
  const panDuct = new THREE.Mesh(new THREE.TubeGeometry(panCurve, 48, 0.03, 8), mat(0xe090b0)); root.add(panDuct);
  accessory.bileDuct = bileDuct; accessory.panDuct = panDuct;
  // ---- arrows: food (teal cones), bile (green), pancreatic juice (pink)
  const arrows = { food: new THREE.Group(), bile: new THREE.Group(), pan: new THREE.Group() };
  const coneGeo = new THREE.ConeGeometry(0.06, 0.18, 10); coneGeo.rotateX(Math.PI / 2);
  const addArrow = (grp, curve, t, color, scale = 1) => {
    const a = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true })); a.renderOrder = 5;
    a.position.copy(curve.getPointAt(t)); a.lookAt(a.position.clone().add(curve.getTangentAt(t))); a.scale.setScalar(scale); a.userData.t0 = t; a.userData.curve = curve; grp.add(a);
  };
  const canalCurve = new THREE.CatmullRomCurve3(canalCurvePts, false, 'centripetal');
  for (let k = 0; k < 34; k++) addArrow(arrows.food, canalCurve, (k + 0.5) / 34, 0x2fe0cc);
  for (let k = 0; k < 6; k++) addArrow(arrows.bile, bileCurve, (k + 0.5) / 6, 0x9fdf50, 0.8);
  for (let k = 0; k < 6; k++) addArrow(arrows.pan, panCurve, (k + 0.5) / 6, 0xff8fc0, 0.8);
  Object.values(arrows).forEach(g => root.add(g));
  // ---- faint body outline (front of the torso is +z)
  const prof = [[0.01, -5.6], [1.6, -5.4], [2.3, -4.4], [2.2, -2.4], [2.0, -0.4], [2.2, 1.8], [2.4, 3.2], [1.3, 4.2], [0.6, 4.4], [0.55, 4.9], [1.0, 5.4], [0.9, 6.4], [0.01, 6.7]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshStandardMaterial({ color: 0x9fb8c8, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
  body.scale.set(1, 1, 0.6); body.position.y = -0.4; root.add(body);
  // ---- you-are-here marker
  const here = new THREE.Group();
  here.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })));
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.18, 32), new THREE.MeshBasicMaterial({ color: 0x2fe0cc, side: THREE.DoubleSide, depthTest: false, transparent: true }));
  here.add(halo); here.children.forEach(c => c.renderOrder = 9); root.add(here);
  return { root, organs, accessory, arrows, body, here, halo, mats, canalCurve, bileCurve, panCurve };
}

export function openAnatomy(app, focus = null) {
  if (app.nav?.exitLock) app.nav.exitLock();
  const stage = h('div', { class: 'viewer anat-viewer' });
  const st = app.currentStopDef ? app.currentStopDef() : null;
  const curOrg = st ? STOP_ORGAN[st.id] : null;
  const chk = (label, on, fn) => { const c = h('input', { type: 'checkbox' }); c.checked = on; c.addEventListener('change', () => fn(c.checked)); return h('label', { class: 'chk' }, c, label); };
  let viewer, model;
  const show = { canal: true, acc: true };
  const applyVis = () => {
    Object.values(model.organs).forEach(m => m.visible = show.canal);
    Object.values(model.accessory).forEach(m => m.visible = show.acc);
    model.arrows.food.visible = show.canal && show.food !== false;
    model.arrows.bile.visible = model.arrows.pan.visible = show.acc && show.juice !== false;
  };
  const filter = h('select', { 'aria-label': 'Which organs to show' },
    h('option', { value: 'all' }, 'Whole digestive system'), h('option', { value: 'canal' }, 'Alimentary canal only (the route of food)'), h('option', { value: 'acc' }, 'Accessory organs only'));
  filter.addEventListener('change', () => { show.canal = filter.value !== 'acc'; show.acc = filter.value !== 'canal'; applyVis(); });
  const legend = h('div', { class: 'anat-legend' },
    h('div', {}, h('span', { class: 'key canal' }, '▬'), h('strong', {}, ' Alimentary canal'), ' – one continuous tube; food passes through it.'),
    h('div', {}, h('span', { class: 'key acc' }, '◆'), h('strong', {}, ' Accessory organs'), ' – make or store juices; food does NOT pass through them.'),
    h('div', {}, h('span', { class: 'key food' }, '➤'), ' Food route  ', h('span', { class: 'key bile' }, '➤'), ' Bile (liver → gallbladder → duodenum)  ', h('span', { class: 'key pan' }, '➤'), ' Pancreatic juice (pancreas → duodenum)'),
    h('div', {}, h('span', { class: 'key here' }, '◎'), ' You are here', st ? `: ${st.name}${st.id === 'villus' ? ' (magnified view inside the small intestine)' : ''}` : ''));
  const controls = h('div', { class: 'anat-controls' }, filter,
    chk('Cutaway (see-through organs)', false, (v) => { Object.values(model.organs).forEach(m => { m.material.opacity = v ? 0.35 : 1; m.material.depthWrite = !v; }); }),
    chk('Body outline', true, (v) => { model.body.visible = v; }),
    chk('Labels', true, (v) => { viewer.labels.forEach(L => L.visible = v); }),
    chk('Food arrows', true, (v) => { show.food = v; applyVis(); }),
    chk('Bile & pancreatic arrows', true, (v) => { show.juice = v; applyVis(); }));
  const ret = h('button', { class: 'btn primary', onclick: () => m.close() }, '← Return to the expedition');
  const body = h('div', { class: 'anat' }, h('div', { class: 'anat-row' }, stage, h('div', { class: 'anat-side' }, legend, controls,
    h('p', { class: 'small muted' }, 'Simplified model, not to scale. In an adult the small intestine is about 6 m long and the large intestine about 1.5 m. Drag to rotate; scroll or use +/− to zoom.'), ret)));
  const m = openModal({ title: 'Anatomy overview: the digestive system', content: body, wide: true, className: 'anat-modal', onClose: () => viewer && viewer.dispose() });
  viewer = new MiniViewer(stage, { distance: 13, fov: 38 });
  viewer.rotX = -0.1; viewer.rotY = 0.35;
  model = buildModel(); viewer.pivot.add(model.root);
  // highlight the organ you are in, or the accessory organs on request
  const glow = (mesh) => { mesh.material.emissive = new THREE.Color(0x1f7f76); mesh.material.emissiveIntensity = 0.9; };
  if (focus === 'accessory') ['liver', 'gallbladder', 'pancreas'].forEach(k => glow(model.accessory[k]));
  else if (curOrg && model.organs[curOrg]) glow(model.organs[curOrg]);
  // labels with leader lines
  const L = (t, obj, lead, acc, off) => viewer.addLabel(t, obj, off || new THREE.Vector3(), { lead, cls: acc ? 'acc' : 'canal' });
  const o = model.organs, a = model.accessory, at = (v) => { const x = new THREE.Object3D(); x.position.copy(P(v)); model.root.add(x); return x; };
  L('Mouth', at([0, 60, 8]), [70, -10]);
  L('Salivary glands (accessory)', a.salivary.children[0], [-150, -30], true);
  L('Oesophagus', at([0.8, 32, -8.3]), [70, 0]);
  L('Stomach', at([14, -8, -2]), [80, -10]);
  L('Liver (accessory)', a.liver, [-150, -40], true);
  L('Gallbladder (accessory)', a.gallbladder, [-160, 10], true);
  L('Pancreas (accessory)', at([6, -21.5, -5]), [110, 20], true);
  L('Duodenum', at([-14, -25, 2]), [-130, 30]);
  L('Small intestine', at([8, -38, 0]), [90, 30]);
  L('Large intestine', at([-26.5, -46, -7]), [-120, 10]);
  L('Rectum', at([-0.5, -66, -5]), [-110, 0]);
  L('Anus', at([-1, -78.5, -3]), [80, 10]);
  // you-are-here position
  const pos = app.world && app.nav ? app.nav.track : null;
  if (pos && pos.tube === 'main' && pos.mainCentre) model.here.position.copy(pos.mainCentre).multiplyScalar(SC).add(OFF);
  else model.here.position.copy(P([-8, -44, 3]));
  viewer.addLabel('You are here', model.here, new THREE.Vector3(0, 0.25, 0), { cls: 'here' });
  applyVis();
  const reduced = app.settings.get('reducedMotion');
  viewer.onFrame = (dt, t) => {
    model.halo.lookAt(viewer.camera.position);
    model.halo.scale.setScalar(1 + (reduced ? 0 : 0.25 * Math.sin(t * 4)));
    if (!reduced) for (const g of Object.values(model.arrows)) g.children.forEach(ar => { const tt = (ar.userData.t0 + t * 0.02) % 1; ar.position.copy(ar.userData.curve.getPointAt(tt)); ar.lookAt(ar.position.clone().add(ar.userData.curve.getTangentAt(tt))); });
  };
  return m;
}
