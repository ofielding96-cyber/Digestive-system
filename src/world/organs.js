import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Centreline } from './centreline.js';
import { buildTubeGeometry, wallFactorAt } from './tube.js';
import { makeWallMaterial } from './materials.js';
import { SPHINCTER_INFO, cp as mkcp } from './pathData.js';
import { noise3, rng } from './noise.js';

/**
 * Sphincters: thick rings of circular muscle with a puckered closure of soft
 * mucosal lobes. open = 0 (closed) … 1 (relaxed, open).
 */
export class Sphincters {
  constructor(cl, quality) {
    this.cl = cl; this.group = new THREE.Group(); this.items = [];
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xa8525a, roughness: 0.6 });
    const lobeMat = new THREE.MeshStandardMaterial({ color: 0xc87a7a, roughness: 0.55, emissive: 0x1a0606 });
    const seg = quality === 'low' ? 10 : 18;
    cl.cps.forEach((c, i) => {
      if (!c.sph) return;
      const s = cl.cpS[i], o = cl.sampleAt(s, cl.makeSample());
      const R = o.r;
      const g = new THREE.Group(); g.position.copy(o.pos);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), o.tan); g.quaternion.copy(q);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.02, R * 0.32, 10, 32), ringMat); g.add(ring);
      const lobes = [];
      const n = 7;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2;
        const m = new THREE.Mesh(new THREE.SphereGeometry(R * 0.55, seg, Math.round(seg * 0.7)), lobeMat);
        m.scale.set(1, 0.55, 0.45);
        m.userData.a = a; g.add(m); lobes.push(m);
      }
      this.group.add(g);
      this.items.push({ id: c.sph, info: SPHINCTER_INFO[c.sph], s, C: o.pos.clone(), R, tan: o.tan.clone(), g, lobes, open: c.sph === 'anal' ? 0 : 0.3, target: 0.3, t: Math.random() * 5 });
    });
  }
  /** camS = camera arclength; forced = { id: open } overrides */
  update(dt, time, camS, paused, forced = {}) {
    for (const it of this.items) {
      if (!paused) it.t += dt;
      const ahead = camS != null ? it.s - camS : 99; // >0: sphincter is downstream of the camera
      let target;
      if (it.id === 'anal') target = 0;                      // stays closed (egestion is not shown)
      else if (ahead > -1 && ahead < 9) target = 1;           // relaxes as you approach from upstream
      else if (it.id === 'pyloric') target = (Math.sin(it.t * 0.9) > 0.75) ? 0.7 : 0.05; // lets small squirts of chyme through
      else target = 0.08;
      if (forced[it.id] != null) target = forced[it.id];
      if (!paused) it.open += (target - it.open) * Math.min(1, dt * 2.2);
      const o = it.open;
      it.lobes.forEach(m => {
        const rad = it.R * (0.42 + 0.55 * o);
        m.position.set(Math.cos(m.userData.a) * rad, Math.sin(m.userData.a) * rad, 0);
        m.rotation.z = m.userData.a;
        m.scale.set(1 - 0.45 * o, 0.55 * (1 - 0.5 * o), 0.45);
      });
    }
  }
}

/** Short non-navigable side openings (larynx, bile duct, appendix) with holes cut in the main wall. */
export function planBranches(cl, defs) {
  return defs.map(b => {
    const s = cl.sAtCp(b.cpf), o = cl.sampleAt(s, cl.makeSample());
    const d = new THREE.Vector3(...b.dir).normalize();
    d.addScaledVector(o.tan, -d.dot(o.tan) * 0.85).normalize();
    // radius of the wall in that direction
    const th = Math.atan2(d.dot(o.bin), d.dot(o.nor));
    const f = wallFactorAt(cl, s, th).f;
    const rMain = o.r * f;
    return { ...b, s, th, centre: o.pos.clone(), rMain, d, mouth: o.pos.clone().addScaledVector(d, rMain) };
  });
}
export function buildBranches(root, branches, tex, q, track) {
  branches.forEach(b => {
    const side = new THREE.Vector3().crossVectors(b.d, new THREE.Vector3(0.3, 0.2, 1).normalize()).normalize();
    const len = b.kind === 'appendix' ? 9 : b.kind === 'duct' ? 10 : 7;
    const pts = [
      b.centre.clone().addScaledVector(b.d, b.rMain * 0.6),
      b.centre.clone().addScaledVector(b.d, b.rMain + 1.2 * b.r),
      b.centre.clone().addScaledVector(b.d, b.rMain + len * 0.5 * b.r / Math.max(0.6, b.r)).addScaledVector(side, 0.6),
      b.centre.clone().addScaledVector(b.d, b.rMain + len * b.r / Math.max(0.6, b.r)).addScaledVector(side, 1.4)
    ];
    const cps = pts.map((p, i) => mkcp(p.toArray(), b.r * (i === 0 ? 1.2 : 1 - 0.06 * i), b.kind, { col: b.col, folds: b.kind === 'airway' ? 0 : 0 }));
    const cl = new Centreline(cps, [b.kind], { closed: false, samplesPerSeg: 20, margin: 0.1 });
    const mat = track(makeWallMaterial({ map: tex, key: 'branch-' + b.kind, holes: [{ c: b.centre, r: b.rMain * 0.95 }] }));
    const g = track(buildTubeGeometry(cl, 0, cl.length, { ringStep: q.ringStep * 1.2, radial: 18 }));
    root.add(new THREE.Mesh(g, mat));
    const end = cl.sampleAt(cl.length - 0.02, cl.makeSample());
    const cap = new THREE.Mesh(new THREE.CircleGeometry(end.r * 1.3, 18), new THREE.MeshBasicMaterial({ color: 0x1a0807 }));
    cap.position.copy(end.pos); cap.lookAt(end.pos.clone().sub(end.tan)); root.add(cap);
    b.cl = cl;
  });
}

/**
 * Villus carpet for the small intestine: thousands of finger-like villi as one
 * instanced mesh, standing on the wall (including the circular folds) and
 * swaying gently. Villi are made of MANY cells – they are not single cells.
 */
export function buildVilli(cl, s0, s1, { density = 2.6, height = 0.45, radius = 0.12, seed = 5, low = false, exclude = [], chunk = 8 } = {}) {
  const rand = rng(seed);
  // finger-shaped: a slightly tapering shaft with a rounded (hemispherical) tip
  const prof = [new THREE.Vector2(radius * 1.25, 0), new THREE.Vector2(radius, height * 0.15)];
  const tip = height - radius * 0.9, NT = low ? 1 : 2;
  prof.push(new THREE.Vector2(radius * 0.92, tip));
  for (let i = 1; i <= NT; i++) { const a = (i / NT) * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.0001, radius * 0.92 * Math.cos(a)), tip + radius * 0.9 * Math.sin(a))); }
  const N = prof.length - 1;
  const geo = new THREE.LatheGeometry(prof, low ? 4 : 5);
  // shade darker at the base, paler at the tips (velvety look without extra geometry)
  const pc = geo.attributes.position, cols = new Float32Array(pc.count * 3);
  for (let i = 0; i < pc.count; i++) { const t = pc.getY(i) / height; const v = 0.62 + 0.38 * t; cols[i * 3] = v; cols[i * 3 + 1] = v * 0.97; cols[i * 3 + 2] = v * 0.95; }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58, emissive: 0x120604, vertexColors: true });
  const swayU = { uTime: { value: 0 }, uAmp: { value: 1 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, swayU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float hh = position.y / ${height.toFixed(3)};
        float ph = float(gl_InstanceID) * 1.37;
        transformed.x += uAmp * sin(uTime * 1.2 + ph) * 0.05 * hh * hh;
        transformed.z += uAmp * cos(uTime * 0.9 + ph * 0.7) * 0.05 * hh * hh;`);
  };
  const group = new THREE.Group();
  const smp = cl.makeSample();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), dir = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const Y = new THREE.Vector3(0, 1, 0);
  // split into chunks along the canal so frustum culling removes villi that are out of view
  for (let c0 = s0; c0 < s1 - 1e-3; c0 += chunk) {
    const c1 = Math.min(s1, c0 + chunk);
    const area = (c1 - c0) * 2 * Math.PI * cl.sampleAt((c0 + c1) / 2).r;
    const count = Math.round(area * density);
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    let n = 0;
    for (let i = 0; i < count; i++) {
      const s = c0 + rand() * (c1 - c0), th = rand() * Math.PI * 2;
      const { f } = wallFactorAt(cl, s, th, smp);
      dir.copy(smp.nor).multiplyScalar(Math.cos(th)).addScaledVector(smp.bin, Math.sin(th));
      p.copy(smp.pos).addScaledVector(dir, smp.r * f * 0.995);
      if (exclude.some(e => e.c.distanceTo(p) < e.r)) continue;
      q.setFromUnitVectors(Y, dir.clone().negate());
      const hgt = 0.8 + rand() * 0.4, w = 0.85 + rand() * 0.3;
      sc.set(w, hgt, w);
      m.compose(p, q, sc);
      mesh.setMatrixAt(n, m);
      col.setHex(smp.col.getHex()).offsetHSL(0, -0.04, 0.05 + (rand() - 0.5) * 0.1);
      mesh.setColorAt(n, col);
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.userData.sr = [c0, c1];
    group.add(mesh);
  }
  group.userData.sway = swayU;
  return group;
}

/** soft irregular lump (food, faeces, bolus): a noise-displaced sphere */
export function lumpGeometry(r, detail = 2, seed = 1, stretch = [1, 1, 1], rough = 0.18) {
  let g = new THREE.IcosahedronGeometry(r, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise3(v.x * 2.2 / r + seed, v.y * 2.2 / r, v.z * 2.2 / r);
    v.multiplyScalar(1 + rough * n); v.x *= stretch[0]; v.y *= stretch[1]; v.z *= stretch[2];
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export { mergeGeometries };
