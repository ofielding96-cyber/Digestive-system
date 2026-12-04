import * as THREE from 'three';
import { noise3 } from './noise.js';

/**
 * Builds the inside surface of the alimentary canal between arclengths s0..s1.
 * Displacement and colour are functions of (s, angle) only, so adjacent
 * segments built separately meet without cracks.
 * Attributes for the wall shader: aCenter (centreline point), aS (arclength),
 * aPeri (oesophageal peristalsis weight, gastric churning weight, unused).
 */
export function buildTubeGeometry(cl, s0, s1, { ringStep = 0.35, radial = 40, texLen = 7, texAround = 4, inset = 0 } = {}) {
  const nRings = Math.max(2, Math.ceil((s1 - s0) / ringStep) + 1);
  const R1 = radial + 1;
  const count = nRings * R1;
  const pos = new Float32Array(count * 3), uv = new Float32Array(count * 2), col = new Float32Array(count * 3);
  const cen = new Float32Array(count * 3), peri = new Float32Array(count * 3), sAttr = new Float32Array(count);
  const smp = cl.makeSample();
  const dir = new THREE.Vector3();
  for (let i = 0; i < nRings; i++) {
    const s = s0 + (s1 - s0) * i / (nRings - 1);
    cl.sampleAt(s, smp);
    for (let j = 0; j < R1; j++) {
      const th = (j % radial) / radial * Math.PI * 2;
      dir.copy(smp.nor).multiplyScalar(Math.cos(th)).addScaledVector(smp.bin, Math.sin(th));
      const W = wallShape(smp, s, th);
      const rr = smp.r * (1 + W.disp) * (1 - inset);
      const o = (i * R1 + j) * 3;
      pos[o] = smp.pos.x + dir.x * rr; pos[o + 1] = smp.pos.y + dir.y * rr; pos[o + 2] = smp.pos.z + dir.z * rr;
      cen[o] = smp.pos.x; cen[o + 1] = smp.pos.y; cen[o + 2] = smp.pos.z;
      peri[o] = smp.beat.x; peri[o + 1] = smp.beat.y; peri[o + 2] = smp.haus;
      sAttr[i * R1 + j] = s;
      // fold crests catch the light and look paler; grooves between folds are darker
      const shade = 0.84 + 0.14 * W.n1 + 0.06 * W.fine + 0.30 * W.crest - 0.18 * W.groove;
      col[o] = Math.min(1, smp.col.r * shade); col[o + 1] = Math.min(1, smp.col.g * shade); col[o + 2] = Math.min(1, smp.col.b * shade);
      const u2 = (i * R1 + j) * 2;
      uv[u2] = s / texLen; uv[u2 + 1] = j / radial * texAround;
    }
  }
  const index = [];
  for (let i = 0; i < nRings - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * R1 + j, b = (i + 1) * R1 + j, c = b + 1, d = a + 1;
    index.push(a, b, d, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aCenter', new THREE.BufferAttribute(cen, 3));
  g.setAttribute('aPeri', new THREE.BufferAttribute(peri, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(sAttr, 1));
  g.computeVertexNormals();
  const nrm = g.attributes.normal.array;
  for (let i = 0; i < nRings; i++) {
    const a = (i * R1) * 3, b = (i * R1 + radial) * 3;
    for (let q = 0; q < 3; q++) { const m = (nrm[a + q] + nrm[b + q]) / 2; nrm[a + q] = nrm[b + q] = m; }
  }
  g.computeBoundingSphere();
  return g;
}

/** inner-surface radius factor at arclength s, angle th (same formula as the wall mesh) */
export function wallFactorAt(cl, s, th, smp = cl.makeSample()) {
  cl.sampleAt(s, smp);
  return { f: 1 + wallShape(smp, s, th).disp, smp };
}

/**
 * Surface displacement (fraction of the radius).
 *  - oral cavity: flattened (wider than tall)
 *  - oesophagus: longitudinal folds, so the relaxed lumen is star-shaped
 *  - stomach: meandering rugae that run mostly along the stomach
 *  - small intestine: circular (crescent) folds – plicae circulares
 *  - large intestine: pouches (haustra) separated by semilunar folds, and
 *    three flat longitudinal muscle bands (taeniae coli)
 */
export function wallShape(smp, s, th) {
  const c = Math.cos(th), sn = Math.sin(th);
  const [flat, folds, rugae, plicae] = [smp.shape.x, smp.shape.y, smp.shape.z, smp.shape.w];
  const haus = smp.haus || 0;
  const n1 = noise3(s * 0.33, c * 1.8, sn * 1.8);
  const fine = noise3(s * 0.9, c * 6, sn * 6);
  let disp = 0.03 * n1 + 0.012 * fine;
  let crest = 0, groove = 0;
  if (flat) disp -= flat * Math.cos(2 * th) * 0.9 + flat * 0.1;
  if (folds) {
    const f = Math.pow(0.5 + 0.5 * Math.cos(th * 7 + 0.35 * noise3(s * 0.2, 1, 2) * 3), 3);
    disp -= folds * 0.2 * f; crest += folds * f * 0.7;
  }
  if (rugae) {
    const rn = noise3(s * 0.09 + 31, c * 3.2, sn * 3.2);
    const ridge = Math.pow(1 - Math.abs(rn), 7);
    disp -= rugae * 0.13 * ridge; crest += rugae * ridge;
    disp += rugae * 0.08 * noise3(s * 0.05 + 7, c * 0.9, sn * 0.9); // broad irregular bulges of the chamber
  }
  if (plicae) {
    const ph = s * Math.PI * 2 / 1.7 + 0.9 * Math.sin(th + s * 0.3) + 0.3 * noise3(s * 0.4, c, sn);
    const fold = Math.pow(Math.max(0, Math.sin(ph)), 10) * (0.55 + 0.45 * Math.max(0, Math.sin(th * 1.0 + s * 0.7)) + 0.2);
    disp -= plicae * 0.26 * fold; crest += plicae * fold * 0.8;
  }
  if (haus) {
    const phs = s * Math.PI * 2 / 6.2 + 0.2 * noise3(s * 0.1, c, sn);
    const fold = Math.pow(Math.max(0, Math.cos(phs)), 14); // semilunar folds between pouches
    const pouch = 0.5 - 0.5 * Math.cos(phs);
    let tb = 0;
    for (let k = 0; k < 3; k++) { let d = th - (k * 2 * Math.PI / 3 + 0.5); d = Math.atan2(Math.sin(d), Math.cos(d)); tb = Math.max(tb, Math.exp(-(d * d) / 0.035)); }
    const bulge = pouch * (1 - tb);
    disp += haus * (0.10 * bulge - 0.22 * fold * (1 - 0.7 * tb) - 0.05 * tb);
    crest += haus * (fold * 0.9 + tb * 0.5); groove += haus * 0.4 * bulge;
  }
  return { disp, n1, fine, crest: Math.min(1, crest), groove };
}
