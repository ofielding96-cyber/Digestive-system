import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise3, rng } from './noise.js';
import { lumpGeometry } from './organs.js';

// The oral cavity runs along -z at y ≈ 60 (see pathData). Up = +y, the sides are ±x.
const Y0 = 60;

/** one tooth crown + root stub, crown pointing +y; shaped by type */
function toothGeometry(type, w, seed) {
  const spec = {
    I: { rx: 0.5, rz: 0.2, h: 1.0, cusps: 0 }, C: { rx: 0.38, rz: 0.34, h: 1.1, cusps: 1 },
    P: { rx: 0.4, rz: 0.4, h: 0.85, cusps: 2 }, M: { rx: 0.52, rz: 0.5, h: 0.8, cusps: 4 }
  }[type];
  let g = new THREE.SphereGeometry(1, 16, 12);
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // squarer crown: push towards a rounded box
    const k = 1.25;
    v.x = Math.sign(v.x) * Math.pow(Math.abs(v.x), 1 / k); v.z = Math.sign(v.z) * Math.pow(Math.abs(v.z), 1 / k);
    let y = v.y;
    if (type === 'I' && y > 0.3) { v.z *= 1 - 0.6 * (y - 0.3); }            // chisel edge
    if (type === 'C' && y > 0) { const t = y; v.x *= 1 - 0.65 * t; v.z *= 1 - 0.65 * t; y *= 1.15; } // pointed cusp
    if ((type === 'P' || type === 'M') && y > 0.55) {
      const cx = type === 'M' ? Math.cos(v.x * Math.PI * 1.1) * Math.cos(v.z * Math.PI * 1.1) : Math.cos(v.x * Math.PI * 1.1);
      y += 0.18 * cx - 0.08;
    }
    y += 0.04 * noise3(v.x * 3 + seed, v.y * 3, v.z * 3);
    p.setXYZ(i, v.x * spec.rx * w, (y * 0.5 + 0.5) * spec.h * 1.9 - 0.2, v.z * spec.rz * w * 1.3);
  }
  g.computeVertexNormals();
  return g;
}

export function buildMouth(root, { low, track, papillaTex }) {
  const out = {};
  // ---- tongue: a muscular, papilla-covered mass on the floor of the mouth
  let tg = new THREE.SphereGeometry(1, low ? 28 : 48, low ? 20 : 32);
  tg.deleteAttribute('normal'); tg = mergeVertices(tg);
  const p = tg.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const groove = Math.exp(-(v.x * v.x) / 0.02) * Math.max(0, v.y) * 0.12; // midline groove
    const n = 0.04 * noise3(v.x * 3, v.y * 3, v.z * 3);
    v.set(v.x * 4.6 * (1 - 0.25 * Math.max(0, v.z)), (v.y - groove) * 2.6, v.z * 6.6).multiplyScalar(1 + n);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  tg.computeVertexNormals();
  papillaTex.repeat.set(6, 6);
  const tongueMat = track(new THREE.MeshStandardMaterial({ color: 0xd88a8a, map: papillaTex, bumpMap: papillaTex, bumpScale: 0.6, roughness: 0.7 }));
  const tongue = new THREE.Mesh(tg, tongueMat);
  tongue.position.set(0, Y0 - 4.4, 2.2); tongue.rotation.x = 0.06;
  root.add(tongue); out.tongue = tongue;

  // ---- teeth in upper and lower arches, each standing in a gum ridge
  const toothMat = track(new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.42, emissive: 0x141210 }));
  const gumMat = track(new THREE.MeshStandardMaterial({ color: 0xc8626a, roughness: 0.6 }));
  const types = ['I', 'I', 'C', 'P', 'P', 'M', 'M', 'M'];
  const widths = [1.05, 0.95, 1.0, 1.0, 1.0, 1.35, 1.35, 1.3];
  const archX = 6.0, archZ = 7.6, zc = 1.6;
  const arch = (a) => new THREE.Vector3(archX * Math.sin(a), 0, zc + archZ * Math.cos(a));
  // arc-length table
  const tab = []; let L = 0, prev = arch(0);
  for (let a = 0; a <= 1.7; a += 0.005) { const q = arch(a); L += q.distanceTo(prev); prev = q; tab.push([a, L]); }
  const aAt = (len) => { for (const [a, l] of tab) if (l >= len) return a; return 1.7; };
  const teeth = [], gums = [];
  const rand = rng(8);
  [[1, Y0 - 3.7], [-1, Y0 + 3.5]].forEach(([dirY, base]) => {
    [1, -1].forEach(side => {
      let acc = 0.45;
      types.forEach((t, i) => {
        const w = widths[i];
        const a = aAt(acc + w * 0.5) * side; acc += w + 0.1;
        const pos = arch(a);
        const tang = arch(a + 0.01 * side).sub(arch(a)).normalize();
        const g = toothGeometry(t, w, i + side * 3 + dirY);
        const m = new THREE.Matrix4();
        const yaw = Math.atan2(tang.x, tang.z) + Math.PI / 2;
        m.makeRotationY(yaw);
        if (dirY < 0) m.premultiply(new THREE.Matrix4().makeRotationZ(Math.PI)).multiply(new THREE.Matrix4());
        g.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw));
        if (dirY < 0) g.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI));
        g.translate(pos.x, base + (rand() - 0.5) * 0.08, pos.z);
        teeth.push(g);
      });
    });
    // gum ridge along the arch
    const pts = [];
    for (let a = -1.62; a <= 1.62; a += 0.08) { const q = arch(a); q.y = base + (dirY > 0 ? -0.05 : 0.05); pts.push(q); }
    gums.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.62, 10));
  });
  const tm = track(mergeGeometries(teeth)); teeth.forEach(g => g.dispose());
  root.add(new THREE.Mesh(tm, toothMat));
  const gm = track(mergeGeometries(gums)); gums.forEach(g => g.dispose());
  root.add(new THREE.Mesh(gm, gumMat));
  out.teethFront = new THREE.Vector3(0, Y0 - 2.5, zc + archZ);
  out.molar = arch(1.35).add(new THREE.Vector3(0, Y0 - 2.6, 0));

  // ---- uvula hanging from the soft palate at the back
  const uv = new THREE.Mesh(lumpGeometry(0.55, 2, 4, [1, 2.3, 0.9], 0.08), track(new THREE.MeshStandardMaterial({ color: 0xc0646c, roughness: 0.55 })));
  uv.position.set(0, Y0 + 2.6, -4.6); root.add(uv); out.uvula = uv.position.clone();

  // ---- salivary duct openings: parotid (cheek, by the upper molars) and under the tongue
  const papMat = track(new THREE.MeshStandardMaterial({ color: 0xd99098, roughness: 0.5 }));
  const holeMat = track(new THREE.MeshBasicMaterial({ color: 0x3a1418 }));
  out.ducts = [];
  [[8.1, Y0 + 1.4, 0.2, [-1, 0, 0]], [-8.1, Y0 + 1.4, 0.2, [1, 0, 0]], [0.9, Y0 - 4.3, 8.9, [0, 1, -0.3]], [-0.9, Y0 - 4.3, 8.9, [0, 1, -0.3]]].forEach(([x, y, z, d]) => {
    const n = new THREE.Vector3(...d).normalize();
    const pap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), papMat); pap.scale.set(1, 1, 0.55);
    pap.position.set(x, y, z); pap.lookAt(pap.position.clone().add(n)); root.add(pap);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), holeMat);
    hole.position.copy(pap.position).addScaledVector(n, 0.24); hole.lookAt(hole.position.clone().add(n)); root.add(hole);
    out.ducts.push({ p: hole.position.clone(), n });
  });

  // ---- saliva: glistening translucent droplets and a film near the ducts
  const salMat = track(new THREE.MeshStandardMaterial({ color: 0xf4f0ff, roughness: 0.08, transparent: true, opacity: 0.35, depthWrite: false }));
  const drops = [];
  out.ducts.forEach((d, i) => { for (let k = 0; k < 5; k++) { const g = new THREE.SphereGeometry(0.12 + rand() * 0.18, 10, 8); g.translate(...d.p.clone().addScaledVector(d.n, 0.3 + k * 0.35).add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.6)).toArray()); drops.push(g); } });
  root.add(new THREE.Mesh(track(mergeGeometries(drops)), salMat));

  // ---- food: bread particles on the tongue and a developing bolus at the back
  out.breadMat = track(new THREE.MeshStandardMaterial({ color: 0xdcc08a, roughness: 0.9, emissive: 0x100a02 }));
  out.bolusMat = track(new THREE.MeshStandardMaterial({ color: 0xc9a774, roughness: 0.35, emissive: 0x0c0802 }));
  const bolus = new THREE.Mesh(lumpGeometry(1.25, 3, 7, [1.1, 0.8, 1.2], 0.12), out.bolusMat);
  bolus.position.set(0.4, Y0 - 1.2, -2.2); root.add(bolus); out.bolus = bolus;
  out.breadGroup = new THREE.Group(); root.add(out.breadGroup);
  out.setChew = (level) => setChew(out, level);
  setChew(out, 0);
  return out;
}

/** chew level 0..3: the same total volume of bread split into more, smaller pieces */
function setChew(out, level) {
  const G = out.breadGroup;
  G.children.forEach(m => m.geometry.dispose()); G.clear();
  const k = [1, 2, 3, 4][level] || 1;           // pieces along each edge
  const pieces = 3;                               // separate bread pieces on the tongue
  const rand = rng(40 + level);
  const geos = [];
  for (let pc = 0; pc < pieces; pc++) {
    const cx = -1.8 + pc * 1.8, cz = 4.2 - pc * 1.3;
    const side = 1.3 / k;
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) for (let l = 0; l < k; l++) {
      const g = lumpGeometry(side * 0.62, 1, pc * 9 + i + j * 3 + l * 7, [1, 0.9, 1], 0.25);
      const spread = k > 1 ? 1.5 : 1;
      g.translate(cx + (i - (k - 1) / 2) * side * spread + (rand() - 0.5) * 0.1, Y0 - 1.55 + (l * side * 0.7) - (k > 1 ? 0.2 : 0), cz + (j - (k - 1) / 2) * side * spread);
      geos.push(g);
    }
  }
  const merged = mergeGeometries(geos); geos.forEach(g => g.dispose());
  G.add(new THREE.Mesh(merged, out.breadMat));
}
