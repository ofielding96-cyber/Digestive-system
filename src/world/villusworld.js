import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VILLUS_ORIGIN } from './pathData.js';
import { noise3, rng } from './noise.js';
import { Molecules } from './molecules.js';

/**
 * CELLULAR-SCALE ENVIRONMENT: one villus, cut open.
 * The central villus is drawn with its front half removed so pupils can see:
 *  - the single layer of epithelial cells (with a brush border of microvilli),
 *  - the capillary network (arteriole side bright red, venule side darker red),
 *  - the central lacteal (part of the lymphatic system).
 * Neighbouring villi fill the background. Sizes are hugely enlarged and the
 * number of cells, vessels and microvilli is simplified.
 */
export const VILLUS = { R: 3.0, H: 19, wall: 0.75 };

export function buildVillusWorld(root, { low, track, epiTex }) {
  const O = new THREE.Vector3(...VILLUS_ORIGIN);
  const g = new THREE.Group(); g.position.copy(O); root.add(g);
  const out = { group: g, origin: O };
  const { R, H, wall } = VILLUS;
  const rand = rng(12);
  // profile of a villus (radius as a function of height), rounded tip
  const radAt = (y, Rv = R, Hv = H) => y < Hv - Rv ? Rv * (1 - 0.04 * y / Hv) : Rv * Math.sqrt(Math.max(0, 1 - ((y - (Hv - Rv)) / Rv) ** 2)) * 0.96;
  const prof = (Rv, Hv, inset = 0) => { const p = []; for (let i = 0; i <= 40; i++) { const y = (i / 40) * Hv; p.push(new THREE.Vector2(Math.max(0.0001, radAt(y, Rv, Hv) - inset), y)); } p.push(new THREE.Vector2(0.0001, Hv - inset * 0.9)); return p; };

  epiTex.repeat.set(6, 8);
  const epiMat = track(new THREE.MeshStandardMaterial({ color: 0xe0a48c, map: epiTex, bumpMap: epiTex, bumpScale: 0.8, roughness: 0.65, side: THREE.DoubleSide }));
  // ---- floor of the intestinal wall (between villi)
  const fg = new THREE.PlaneGeometry(110, 110, low ? 40 : 80, low ? 40 : 80); fg.rotateX(-Math.PI / 2);
  const fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i); fp.setY(i, -0.4 + 0.5 * noise3(x * 0.08, 0, z * 0.08) - 0.002 * (x * x + z * z) * 0.1); }
  fg.computeVertexNormals();
  const floorTex = epiTex.clone(); floorTex.needsUpdate = true; floorTex.repeat.set(18, 18); track(floorTex);
  g.add(new THREE.Mesh(fg, track(new THREE.MeshStandardMaterial({ color: 0xc88c78, map: floorTex, roughness: 0.7 }))));

  // ---- neighbouring villi (background)
  const nb = [];
  for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
    const x = gx * 9 + (rand() - 0.5) * 3, z = gz * 9 + (rand() - 0.5) * 3;
    const d = Math.hypot(x, z);
    if (d < 16) continue;
    if (z > 4 && Math.abs(x) < 10) continue;           // keep the approach corridor clear
    if (low && rand() < 0.45) continue;
    const Hv = H * (0.8 + rand() * 0.35), Rv = R * (0.85 + rand() * 0.3);
    const lg = new THREE.LatheGeometry(prof(Rv, Hv), low ? 12 : 20);
    const bend = (rand() - 0.5) * 0.12;
    const p = lg.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + bend * y * y * 0.05 + 0.25 * noise3(x, y * 0.2, z)); }
    lg.computeVertexNormals();
    lg.translate(x, -0.3, z); nb.push(lg);
  }
  if (nb.length) { out.neighbours = new THREE.Mesh(track(mergeGeometries(nb)), epiMat); g.add(out.neighbours); }

  // ---- the central villus, cut open on the +z side
    const outerG = new THREE.LatheGeometry(prof(R, H), low ? 24 : 40, Math.PI * 0.35, Math.PI * 1.3);
  const innerG = new THREE.LatheGeometry(prof(R, H, wall), low ? 24 : 40, Math.PI * 0.35, Math.PI * 1.3);
  const outerM = new THREE.Mesh(outerG, epiMat); g.add(outerM);
  const coreMat = track(new THREE.MeshStandardMaterial({ color: 0xe8c4b0, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false }));
  const innerM = new THREE.Mesh(innerG, coreMat); innerM.renderOrder = 1; g.add(innerM);
  // cut faces: side view of the columnar epithelial cells (tall cells, nuclei near the base, brush border on top)
  const cutTex = makeCutTexture(); track(cutTex);
  const cutMat = track(new THREE.MeshStandardMaterial({ map: cutTex, roughness: 0.75, side: THREE.DoubleSide }));
  [Math.PI * 0.35, Math.PI * 1.65].forEach(phi => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const y = (i / 40) * H; pts.push([radAt(y), y]); }
    const pos = [], uv = [], idx = [];
    pts.forEach(([r, y], i) => {
      [r, Math.max(0.0001, r - wall)].forEach((rr, k) => { pos.push(Math.sin(phi) * rr, y, Math.cos(phi) * rr); uv.push(k, y / 2.2); });
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const cg = new THREE.BufferGeometry(); cg.setIndex(idx);
    cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    cg.computeVertexNormals();
    g.add(new THREE.Mesh(cg, cutMat));
  });
  // ---- capillary network: arteriole up one side, venule down the other, joined by a net near the tip
  const artMat = track(new THREE.MeshStandardMaterial({ color: 0xc8262e, roughness: 0.5, emissive: 0x200000 }));
  const venMat = track(new THREE.MeshStandardMaterial({ color: 0x7a1820, roughness: 0.55, emissive: 0x100000 }));
  const rIn = R - wall - 0.35;
  const art = [], ven = [];
  const P = (r, a, y) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
  const aA = Math.PI * 0.62, aV = Math.PI * 1.38;
  const artPts = [P(rIn * 0.9, aA, -1), P(rIn, aA, 4), P(rIn, aA + 0.1, 9), P(rIn * 0.95, aA + 0.15, 14), P(rIn * 0.6, aA + 0.6, H - 2.4)];
  const venPts = [P(rIn * 0.6, aV - 0.6, H - 2.4), P(rIn * 0.95, aV - 0.1, 14), P(rIn, aV, 9), P(rIn, aV, 4), P(rIn * 0.9, aV, -1)];
  art.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(artPts), 60, 0.3, 10));
  ven.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(venPts), 60, 0.34, 10));
  out.capNet = [];
  for (let k = 0; k < (low ? 6 : 10); k++) {
    const y = 3 + k * 1.45;
    const a0 = aA + 0.1, a1 = aV;
    const pts = [];
    for (let t = 0; t <= 6; t++) { const a = a0 + (a1 - a0) * (t / 6); pts.push(P(rIn * (0.97 - 0.05 * Math.sin(t)), a, y + 0.6 * Math.sin(t * 1.3 + k))); }
    const curve = new THREE.CatmullRomCurve3(pts);
    out.capNet.push(curve);
    (k % 2 ? ven : art).push(new THREE.TubeGeometry(curve, 30, 0.15, 6));
  }
  out.artCurve = new THREE.CatmullRomCurve3(artPts); out.venCurve = new THREE.CatmullRomCurve3(venPts);
  g.add(new THREE.Mesh(track(mergeGeometries(art)), artMat));
  g.add(new THREE.Mesh(track(mergeGeometries(ven)), venMat));
  // ---- lacteal: blind-ended lymph vessel in the centre
  const lacMat = track(new THREE.MeshStandardMaterial({ color: 0xf2e6b8, roughness: 0.5, emissive: 0x1a1608, transparent: true, opacity: 0.92 }));
  const lacPts = [new THREE.Vector3(0, -1.5, 0), new THREE.Vector3(0.1, 6, 0.05), new THREE.Vector3(-0.05, 12, 0), new THREE.Vector3(0, H - 3.3, 0)];
  out.lacCurve = new THREE.CatmullRomCurve3(lacPts);
  g.add(new THREE.Mesh(track(new THREE.TubeGeometry(out.lacCurve, 40, 0.55, 14)), lacMat));
  const lacTip = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), lacMat); lacTip.position.copy(lacPts[3]); g.add(lacTip);

  // ---- microvilli: the brush border on the outer surface (shown as dense tiny rods)
  const mvN = low ? 2500 : 7000;
  const mvGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.32, 4, 1); mvGeo.translate(0, 0.16, 0);
  const mvMat = track(new THREE.MeshStandardMaterial({ color: 0xf0c8b4, roughness: 0.6 }));
  const mv = new THREE.InstancedMesh(mvGeo, mvMat, mvN);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), n = new THREE.Vector3(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < mvN; i++) {
    const y = rand() * (H - R * 0.4);
    const a = Math.PI * 0.35 + rand() * Math.PI * 1.3;
    const r = radAt(y);
    n.set(Math.sin(a), 0, Math.cos(a));
    if (y > H - R) { const t = (y - (H - R)) / R; n.y = t * 1.5; n.normalize(); }
    pos.set(Math.sin(a) * r, y, Math.cos(a) * r);
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    m4.compose(pos, q, one); mv.setMatrixAt(i, m4);
  }
  mv.instanceMatrix.needsUpdate = true; g.add(mv); out.microvilli = mv;

  // ---- lights
  const l1 = new THREE.PointLight(0xffe8d0, 40, 60, 1.4); l1.position.set(10, 22, 18); g.add(l1);
  const l2 = new THREE.PointLight(0xffd0b8, 18, 40, 1.4); l2.position.set(-8, 10, 12); g.add(l2);

  // ---- absorption pathways (illustrative molecules)
  const world = (v) => v.clone().add(O);
  const surf = (y, a, inset = 0) => P(radAt(y) - inset, a, y);
  const types = ['glucose', 'glucose', 'amino', 'amino', 'fatty', 'glycerol'];
  out.mols = new Molecules({
    count: low ? 70 : 150, seed: 21, size: 0.32, maxDist: 70,
    spawn: (pp, i, r) => {
      const t = types[i % types.length];
      pp.type = t;
      const y = 2.5 + r() * (H - 6);
      const a = (r() < 0.5 ? 0.4 : 1.25) * Math.PI + r() * Math.PI * 0.35;
      const lumen = P(R + 4 + r() * 5, a + (r() - 0.5) * 0.6, y + (r() - 0.5) * 3);
      const s0 = surf(y, a, -0.3), s1 = surf(y, a, wall * 0.5), s2 = surf(y - 0.3, a, wall + 0.1);
      if (t === 'fatty' || t === 'glycerol') {
        // enter the epithelial cell, where many are reassembled and packaged (shown in the second stream)
        pp.path = [lumen, s0, s1].map(world); pp.dur = 5 + r() * 2;
      } else {
        // into the cell, out the other side, into the nearest capillary, then away in the blood
        const c = out.capNet[Math.floor(r() * out.capNet.length)];
        const cp = c.getPoint(r());
        const down = out.venCurve.getPoint(0.6 + r() * 0.4);
        pp.path = [lumen, s0, s1, s2, cp, down].map(world); pp.dur = 8 + r() * 3;
      }
    }
  });
  g.parent.add(out.mols.points);
  out.lipo = new Molecules({
    count: low ? 14 : 30, seed: 22, size: 0.32, maxDist: 70,
    spawn: (pp, i, r) => {
      pp.type = 'lipo';
      const y = 3 + r() * (H - 8), a = (r() < 0.5 ? 0.4 : 1.25) * Math.PI + r() * Math.PI * 0.35;
      const start = surf(y, a, wall * 0.6);
      const lac = out.lacCurve.getPoint(Math.min(0.95, y / (H - 3)));
      pp.path = [start, lac, out.lacCurve.getPoint(0.05)].map(world); pp.dur = 7 + r() * 3;
    }
  });
  g.parent.add(out.lipo.points);
  // tracer path for "follow a glucose molecule"
  const ty = 10, ta = Math.PI * 0.45;
  out.tracer = {
    glucose: [P(R + 7, ta, ty + 1), surf(ty, ta, -0.3), surf(ty, ta, wall * 0.5), surf(ty - 0.3, ta, wall + 0.1), out.capNet[4].getPoint(0.5), out.venCurve.getPoint(0.7), out.venCurve.getPoint(1)].map(world),
    fatty: [P(R + 7, ta + 0.2, ty + 3), surf(ty + 2, ta + 0.2, -0.3), surf(ty + 2, ta + 0.2, wall * 0.6), out.lacCurve.getPoint(0.66), out.lacCurve.getPoint(0.05)].map(world),
    steps: {
      glucose: ['In the lumen of the small intestine', 'Reaches the microvilli (brush border)', 'Inside an epithelial cell', 'Leaves the cell on the other side', 'Enters a blood capillary', 'Carried away in the blood (to the liver first)'],
      fatty: ['In the lumen: fatty acids and glycerol', 'Reach the microvilli', 'Inside the epithelial cell: many are reassembled into lipids and packaged', 'Packaged lipid enters the lacteal', 'Carried away in the lymph']
    }
  };
  out.radAt = radAt;
  return out;
}

/** side view of columnar epithelial cells for the cut faces */
function makeCutTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#e9c3b3'; x.fillRect(0, 0, 128, 256);
  // outer edge at u=0: brush border; inner edge at u=1: basement membrane
  for (let j = 0; j < 256; j += 26) {
    x.strokeStyle = 'rgba(120,60,60,0.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, j); x.lineTo(128, j); x.stroke();
    x.fillStyle = 'rgba(90,50,120,0.8)'; x.beginPath(); x.ellipse(86, j + 13, 12, 7, 0, 0, Math.PI * 2); x.fill(); // nucleus near the base
  }
  x.fillStyle = 'rgba(255,240,230,0.95)'; for (let j = 0; j < 256; j += 3) x.fillRect(0, j, 12, 1.5); // microvilli
  x.fillStyle = 'rgba(120,70,70,0.6)'; x.fillRect(124, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
