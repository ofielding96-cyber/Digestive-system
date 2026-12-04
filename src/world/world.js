import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Centreline } from './centreline.js';
import { MAIN_CPS, MAIN_REGIONS, VIL_CPS, BRANCHES, VILLUS_ORIGIN } from './pathData.js';
import { buildTubeGeometry } from './tube.js';
import { makeWallMaterial, gutUniforms } from './materials.js';
import { makeMucosaTexture, makePapillaTexture, makeEpitheliumTexture, makeGlowTexture } from './textures.js';
import { Sphincters, planBranches, buildBranches, buildVilli, lumpGeometry } from './organs.js';
import { buildMouth } from './mouth.js';
import { buildVillusWorld, VILLUS } from './villusworld.js';
import { Molecules } from './molecules.js';
import { noise3, rng } from './noise.js';
import { gut } from '../core/gut.js';

export const QUALITY = {
  high: { ringStep: 0.3, radial: 48, villi: 12, tex: 512, mols: 1, pixelRatio: 1.5 },
  low: { ringStep: 0.55, radial: 28, villi: 5, tex: 256, mols: 0.5, pixelRatio: 0.85 }
};

// Depth haze per environment (light scattering in the gut contents)
const FOG = {
  mouth: 0x3a1418, pharynx: 0x34110f, oesophagus: 0x2e0f10, stomach: 0x3a2a1e, duodenum: 0x3d3018,
  jejunum: 0x3e2a1a, ileum: 0x3a281a, villus: 0x3b2a1e, colon: 0x2e2014, rectum: 0x2a1a12, anus: 0x241411
};
const TEX_KIND = { mouth: 'oral', pharynx: 'oral', oesophagus: 'oral', stomach: 'gastric', duodenum: 'intestinal', jejunum: 'intestinal', ileum: 'intestinal', colon: 'colon', rectum: 'colon', anus: 'oral' };
// viewing scale for each region
const SCALE_LEVEL = { mouth: 'organ', pharynx: 'organ', oesophagus: 'organ', stomach: 'organ', duodenum: 'tissue', jejunum: 'tissue', ileum: 'tissue', villus: 'cell', colon: 'organ', rectum: 'organ', anus: 'organ' };

const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpColor = new THREE.Color();
const DOWN = new THREE.Vector3(0, -1, 0);

export class World {
  constructor(scene, camera, qualityName = 'high') {
    this.scene = scene; this.camera = camera;
    this.qualityName = qualityName; this.q = QUALITY[qualityName];
    this.root = new THREE.Group(); scene.add(this.root);
    this.disposables = [];
    this.fogColor = new THREE.Color(FOG.mouth);
    this.showMolecules = true;
    // states changed by pupils' actions in field tasks
    this.emulsified = 0; this.bileReleased = false; this.villiOn = true; this.chew = 0;
    this.colonHours = 12; this.stomachPH = 2;
  }
  track(obj) { this.disposables.push(obj); return obj; }
  /** objects only drawn when the camera is within VIEW_S of their stretch of the canal (the gut winds, so far parts are hidden anyway) */
  cullable(obj, s0, s1) { (this.culled ||= []).push({ obj, s0, s1 }); }
  section(s0, s1, fn) {
    const before = new Set(this.root.children);
    fn();
    this.root.children.forEach(o => {
      if (before.has(o)) return;
      if (o.isLight) { this.root.remove(o); (this.lightSpots ||= []).push({ p: o.position.clone(), color: o.color.clone(), intensity: o.intensity, distance: o.distance }); return; }
      if (o === this.villiMesh) return;
      this.cullable(o, s0, s1);
    });
  }
  get low() { return this.qualityName === 'low'; }

  async build(progress = () => {}) {
    const q = this.q;
    progress(0.05, 'Mapping the digestive route…');
    this.main = new Centreline(MAIN_CPS, MAIN_REGIONS, { closed: false, samplesPerSeg: 60, margin: 0.3 });
    this.vil = new Centreline(VIL_CPS, ['villus'], { closed: false, samplesPerSeg: 40, margin: 0.3 });
    for (let k = 0; k < this.vil.M; k++) this.vil.allowed[k] = 3.2;
    this.S = (c) => this.main.sAtCp(c);
    await nextFrame();
    progress(0.12, 'Growing the lining of the gut…');
    this.tex = {};
    for (const k of ['oral', 'gastric', 'intestinal', 'colon']) this.tex[k] = this.track(makeMucosaTexture(k, q.tex));
    this.papillaTex = this.track(makePapillaTexture(256));
    this.epiTex = this.track(makeEpitheliumTexture(q.tex));
    this.glowTex = this.track(makeGlowTexture(64));
    await nextFrame();

    progress(0.2, 'Building the alimentary canal…');
    this.branches = planBranches(this.main, BRANCHES);
    const holes = this.branches.map(b => ({ c: b.mouth, r: b.r * 1.1 }));
    this.wallMats = {};
    const matFor = (region) => {
      const kind = TEX_KIND[region];
      if (!this.wallMats[kind]) {
        const opts = { map: this.tex[kind], key: 'wall-' + kind, holes, bump: kind === 'gastric' ? 0.7 : 0.5,
          roughness: kind === 'gastric' ? 0.48 : kind === 'oral' ? 0.55 : 0.62, rim: 0xffc8b0, rimStrength: kind === 'gastric' ? 0.2 : 0.14 };
        this.wallMats[kind] = this.track(makeWallMaterial(opts));
      }
      return this.wallMats[kind];
    };
    const cps = this.main.cps, cuts = [0];
    for (let i = 1; i < cps.length; i++) if (cps[i].region !== cps[i - 1].region) cuts.push(i);
    cuts.push(cps.length - 1);
    // extra cuts so long regions are culled in pieces
    const all = [...new Set(cuts.flatMap((c, i) => i < cuts.length - 1 && cuts[i + 1] - c > 3 ? [c, Math.round((c + cuts[i + 1]) / 2)] : [c]))].sort((a, b) => a - b);
    for (let i = 0; i < all.length - 1; i++) {
      const a = all[i], b = all[i + 1];
      const region = cps[a].region;
      const g = this.track(buildTubeGeometry(this.main, this.S(a), this.S(b), { ringStep: q.ringStep, radial: q.radial }));
      const tm = new THREE.Mesh(g, matFor(region)); this.root.add(tm); this.cullable(tm, this.S(a), this.S(b));
      if (i % 3 === 0) { progress(0.2 + 0.2 * i / all.length, 'Building the alimentary canal…'); await nextFrame(); }
    }
    // anus: closed end disc beyond the sphincter
    const end = this.main.sampleAt(this.main.length - 0.02, this.main.makeSample());
    const endDisc = new THREE.Mesh(new THREE.CircleGeometry(end.r * 1.3, 24), new THREE.MeshBasicMaterial({ color: 0x1a0a08 }));
    endDisc.position.copy(end.pos); endDisc.lookAt(end.pos.clone().sub(end.tan)); this.root.add(endDisc); this.cullable(endDisc, this.S(45), this.main.length);
    const lips = this.main.sampleAt(0.02, this.main.makeSample());
    const lipDisc = new THREE.Mesh(new THREE.CircleGeometry(lips.r * 1.4, 24), new THREE.MeshBasicMaterial({ color: 0x120607 }));
    lipDisc.position.copy(lips.pos); lipDisc.lookAt(lips.pos.clone().add(lips.tan)); this.root.add(lipDisc); this.cullable(lipDisc, 0, this.S(2));
    buildBranches(this.root, this.branches, this.tex.oral, q, (o) => this.track(o));

    progress(0.42, 'Fitting sphincters…');
    await nextFrame();
    this.sphincters = new Sphincters(this.main, this.qualityName);
    this.root.add(this.sphincters.group);

    progress(0.48, 'Growing teeth and tongue…');
    this.section(0, this.S(5.6), () => {
      this.mouth = buildMouth(this.root, { low: this.low, track: (o) => this.track(o), papillaTex: this.papillaTex });
      this.buildEpiglottis();
    });
    this.section(this.S(4), this.S(12.6), () => this.buildOesophagus());
    progress(0.56, 'Filling the stomach…');
    await nextFrame();
    this.section(this.S(10.5), this.S(17.6), () => this.buildStomach());
    progress(0.64, 'Growing villi…');
    await nextFrame();
    this.section(this.S(17), this.S(31.6), () => this.buildSmallIntestine());
    this.villiMesh.children.forEach(c => this.cullable(c, c.userData.sr[0], c.userData.sr[1]));
    progress(0.74, 'Building the large intestine…');
    await nextFrame();
    this.section(this.S(31), this.main.length, () => this.buildLargeIntestine());
    progress(0.82, 'Shrinking to cell size: building a villus…');
    await nextFrame();
    const before = new Set(this.root.children);
    this.villus = buildVillusWorld(this.root, { low: this.low, track: (o) => this.track(o), epiTex: this.epiTex });
    this.villusObjs = this.root.children.filter(o => !before.has(o) && !o.isLight);
    this.root.updateMatrixWorld(true);
    const vl = []; this.villusObjs.forEach(o => o.traverse(c => { if (c.isLight) vl.push(c); }));
    vl.forEach(l => { const p = new THREE.Vector3(); l.getWorldPosition(p); l.parent.remove(l); (this.lightSpots ||= []).push({ p, color: l.color.clone(), intensity: l.intensity, distance: l.distance }); });
    this.buildLights();
    this.scene.fog = new THREE.FogExp2(this.fogColor.getHex(), 0.03);
    this.scene.background = this.fogColor.clone();
    gutUniforms.uChurnS0.value = this.S(12);
    // place every instanced object once so nothing sits at the origin before it is first updated
    this._init = true;
    this.update(0, 0, new THREE.Vector3(0, 999, 0), { tube: 'main', mainS: 0, mainK: 0 }, { showMolecules: true });
    this._init = false;
    progress(0.92, 'Calibrating instruments…');
    await nextFrame();
  }

  // ---------- pharynx ----------
  buildEpiglottis() {
    const b = this.branches.find(x => x.id === 'larynx');
    const g = lumpGeometry(1.0, 2, 3, [1.4, 0.25, 1.6], 0.06);
    const m = new THREE.Mesh(g, this.track(new THREE.MeshStandardMaterial({ color: 0xd8a0a0, roughness: 0.55 })));
    m.position.copy(b.mouth).addScaledVector(b.d, -0.2).add(new THREE.Vector3(0, 1.3, 0));
    m.lookAt(m.position.clone().add(b.d)); m.rotateX(0.9);
    this.root.add(m); this.epiglottis = m;
  }

  // ---------- oesophagus: bolus + peristalsis ----------
  buildOesophagus() {
    this.oes = { s0: this.S(5.7), s1: this.S(11), bolusS: this.S(5.7), mode: 'auto', wait: 0, manualIndex: 0, target: null, bandS: [] };
    const m = new THREE.Mesh(lumpGeometry(1.15, 3, 11, [1, 1, 1.35], 0.1), this.mouth.bolusMat);
    this.root.add(m); this.oes.mesh = m;
  }
  setOesophagusManual(on, startS) {
    const o = this.oes; o.mode = on ? 'manual' : 'auto'; gut.manual = on;
    if (on) {
      o.bandS = [0, 1, 2, 3, 4].map(k => startS + 1.2 + k * 4.2);
      o.manualIndex = 0; o.bolusS = o.bandS[0] + 2.1; o.target = o.bolusS;
      gutUniforms.uBandS.value = o.bandS.slice();
    }
  }
  /** contract band k; returns 'ok' | 'ahead' | 'behind-far' | 'done' */
  contractBand(k) {
    const o = this.oes;
    gut.bands[k] = 1.15;
    const behind = o.bandS[k] < o.bolusS, adjacent = Math.abs(o.bolusS - o.bandS[k] - 2.1) < 0.6;
    if (behind && adjacent) {
      o.manualIndex = k + 1;
      o.target = k + 1 < o.bandS.length ? o.bandS[k + 1] + 2.1 : this.S(11.6);
      return k + 1 >= o.bandS.length ? 'done' : 'ok';
    }
    return behind ? 'behind-far' : 'ahead';
  }
  updateOesophagus(dt, camS, camTube) {
    const o = this.oes;
    if (o.mode === 'manual') {
      if (o.target != null) o.bolusS += (o.target - o.bolusS) * Math.min(1, dt * 2.5);
      gutUniforms.uOesWave.value.set(-999, 0);
    } else {
      if (o.wait > 0) { o.wait -= dt; o.mesh.visible = false; gutUniforms.uOesWave.value.set(-999, 0); return; }
      o.bolusS += dt * 3.6;
      if (o.bolusS > this.S(11.8)) {
        o.wait = 2.5;
        const inOes = camTube === 'main' && camS > o.s0 - 2 && camS < o.s1;
        o.bolusS = inOes ? Math.min(o.s1 - 4, camS + 2.6) : o.s0;
      }
      gutUniforms.uOesWave.value.set(o.bolusS - 2.4, 1);
    }
    const smp = this.main.sampleAt(o.bolusS);
    o.mesh.visible = o.bolusS < this.S(12.3);
    o.mesh.position.copy(smp.pos);
    o.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), smp.tan);
    const r = smp.r * (o.bolusS > this.S(10.8) ? 0.55 : 0.62);
    o.mesh.scale.setScalar(r / 1.15);
    gutUniforms.uBand.value = gut.bands.slice();
  }

  // ---------- stomach ----------
  buildStomach() {
    const low = this.low, rand = rng(61);
    // protective mucus layer: a thin, glistening translucent coat just inside the wall
    const mg = this.track(buildTubeGeometry(this.main, this.S(12.2), this.S(16.8), { ringStep: this.q.ringStep * 1.5, radial: Math.round(this.q.radial * 0.75), inset: 0.1 }));
    const mm = this.track(makeWallMaterial({ translucent: true, opacity: 0.16, rim: 0xe8f0ff, rimStrength: 0.5, roughness: 0.2, key: 'mucus' }));
    mm.color = new THREE.Color(0xeef2ff);
    const cols = mg.attributes.color.array; for (let i = 0; i < cols.length; i++) cols[i] = 0.92;
    const mucus = new THREE.Mesh(mg, mm); mucus.renderOrder = 2; this.root.add(mucus);
    // chyme pool: churning, semi-liquid contents in the lower stomach
    this.pool = { c: new THREE.Vector3(13, -19.2, -2), R: 8.6 };
    const pg = new THREE.CircleGeometry(this.pool.R, low ? 32 : 64, 0, Math.PI * 2); pg.rotateX(-Math.PI / 2);
    // add rings for vertex waves
    const pg2 = new THREE.RingGeometry(0.01, this.pool.R, low ? 40 : 72, low ? 10 : 20); pg2.rotateX(-Math.PI / 2); pg.dispose();
    this.poolBase = Float32Array.from(pg2.attributes.position.array);
    const poolMat = this.track(new THREE.MeshStandardMaterial({ color: 0xb4a074, roughness: 0.35, transparent: true, opacity: 0.86, side: THREE.DoubleSide, depthWrite: false }));
    poolMat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvXZ = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vXZ;').replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.a *= 1.0 - smoothstep(${(this.pool.R * 0.72).toFixed(2)}, ${this.pool.R.toFixed(2)}, length(vXZ));`);
    };
    this.poolMesh = new THREE.Mesh(pg2, poolMat); this.poolMesh.position.copy(this.pool.c); this.poolMesh.renderOrder = 3;
    this.root.add(this.poolMesh);
    // floating, partly digested food pieces
    const n = low ? 24 : 50;
    this.chunks = new THREE.InstancedMesh(this.track(lumpGeometry(0.42, 1, 5, [1, 0.7, 1.2], 0.3)), this.track(new THREE.MeshStandardMaterial({ color: 0xc8ad80, roughness: 0.6 })), n);
    this.chunkData = Array.from({ length: n }, () => ({ r: 1 + rand() * 6, a: rand() * 6.28, w: 0.08 + rand() * 0.12, s: 0.5 + rand() * 1.2, d: rand() * 1.4, ph: rand() * 6 }));
    this.root.add(this.chunks);
    // gastric juice: hydrochloric acid and protease (pepsin) secreted from the gastric pits
    const cl = this.main, sA = this.S(12.3), sB = this.S(15.8);
    this.gastricMols = new Molecules({
      count: Math.round(90 * this.q.mols), seed: 9, maxDist: 50,
      spawn: (p, i, r) => {
        p.type = i % 3 === 0 ? 'enzyme' : 'acid';
        const s = sA + r() * (sB - sA), th = r() * 6.283, o = cl.sampleAt(s);
        if (o.pos.y + Math.cos(th) * o.r < this.pool.c.y + 0.5 && r() < 0.7) { p.path = [o.pos.clone(), o.pos.clone()]; p.on = false; return; }
        p.path = [cl.pointAt(s, th, o.r * 0.97, new THREE.Vector3()), cl.pointAt(s + (r() - 0.5) * 2, th + (r() - 0.5) * 0.4, o.r * (0.55 + r() * 0.25), new THREE.Vector3())];
        p.dur = 3 + r() * 3;
      }
    });
    this.root.add(this.gastricMols.points);
    const l = new THREE.PointLight(0xfff0e0, 14, 40, 1.2); l.position.set(11, -6, -2); this.root.add(l);
  }

  // ---------- duodenum, jejunum, ileum ----------
  buildSmallIntestine() {
    const cl = this.main, low = this.low;
    const bd = this.branches.find(b => b.id === 'bileduct');
    // ampulla: raised papilla where the bile duct and pancreatic duct open
    const pap = new THREE.Mesh(new THREE.TorusGeometry(bd.r * 1.25, 0.35, 10, 24), this.track(new THREE.MeshStandardMaterial({ color: 0xd8a888, roughness: 0.55 })));
    pap.position.copy(bd.mouth).addScaledVector(bd.d, -0.1); pap.lookAt(pap.position.clone().add(bd.d)); this.root.add(pap);
    this.ampulla = bd;
    const sD0 = this.S(17.6), sD1 = this.S(21.5), sI1 = this.S(30.8);
    // villi everywhere in the small intestine (not over the duct opening)
    this.villiMesh = buildVilli(cl, sD0, sI1, { density: this.q.villi, low, seed: 7, exclude: [{ c: bd.mouth, r: 1.6 }] });
    this.root.add(this.villiMesh);
    // bile (green) + pancreatic enzymes (pink rings) + bicarbonate (pale rings) flowing in from the ampulla
    this.ductMols = new Molecules({
      count: Math.round(70 * this.q.mols), seed: 13, maxDist: 40,
      spawn: (p, i, r) => {
        p.type = i % 4 === 0 ? 'enzyme' : i % 4 === 1 ? 'bicarb' : 'bile';
        p.on = this.bileReleased || i % 4 !== 2;
        const a = bd.mouth.clone().addScaledVector(bd.d, 0.4);
        const s = bd.s + 1 + r() * 6;
        p.path = [a, bd.centre.clone().lerp(a, 0.5).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5)), cl.pointAt(s, r() * 6.28, r() * 1.2, new THREE.Vector3())];
        p.dur = 4 + r() * 3;
      }
    });
    this.root.add(this.ductMols.points);
    // lipid droplets: large before emulsification, many small ones after bile is added
    const big = low ? 10 : 14, small = low ? 120 : 260;
    const dropMat = this.track(new THREE.MeshStandardMaterial({ color: 0xf2d060, roughness: 0.25, emissive: 0x281e00 }));
    const dg = this.track(new THREE.SphereGeometry(1, 14, 10));
    this.dropsBig = new THREE.InstancedMesh(dg, dropMat, big); this.dropsSmall = new THREE.InstancedMesh(dg, dropMat, small);
    const rand = rng(19);
    const mk = (n, rad) => Array.from({ length: n }, () => ({ s: sD0 + 0.5 + rand() * (this.S(24) - sD0), th: rand() * 6.28, rr: 0.25 + rand() * 0.45, size: rad * (0.7 + rand() * 0.6), v: 0.25 + rand() * 0.3 }));
    this.dropDataBig = mk(big, 0.34); this.dropDataSmall = mk(small, 0.13);
    this.dropRange = [sD0 + 0.5, this.S(24)];
    this.root.add(this.dropsBig, this.dropsSmall);
    // soluble digestion products moving from the lumen to the villi
    const sJ0 = this.S(21.6);
    const types = ['glucose', 'glucose', 'amino', 'fatty', 'glycerol', 'amino'];
    this.absorbMols = new Molecules({
      count: Math.round(170 * this.q.mols), seed: 17, maxDist: 60,
      spawn: (p, i, r) => {
        p.type = types[i % types.length];
        const s = sJ0 + r() * (sI1 - sJ0), th = r() * 6.28, o = cl.sampleAt(s);
        p.path = [cl.pointAt(s, th + 0.4, o.r * (0.1 + r() * 0.3), new THREE.Vector3()), cl.pointAt(s + 0.4, th, o.r * 0.84, new THREE.Vector3())];
        p.dur = 3 + r() * 3;
      }
    });
    this.root.add(this.absorbMols.points);
    // an enzyme–substrate "reaction site" (molecular level, hugely enlarged) in the jejunum
    this.buildReactionSite(this.S(23.35));
    const l = new THREE.PointLight(0xffe8c8, 6, 26, 1.2); l.position.copy(cl.sampleAt(this.S(19.5)).pos); this.root.add(l);
  }

  buildReactionSite(s) {
    const cl = this.main, o = cl.sampleAt(s, cl.makeSample());
    const g = new THREE.Group();
    g.position.copy(cl.pointAt(s, 1.2, o.r * 0.45, new THREE.Vector3()));
    // enzyme: globular protein with an active site (a notch)
    let eg = lumpGeometry(0.5, 3, 2, [1, 1, 1], 0.08);
    const p = eg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const d = v.clone().normalize().dot(new THREE.Vector3(1, 0, 0)); if (d > 0.75) v.multiplyScalar(1 - 0.55 * (d - 0.75) / 0.25); p.setXYZ(i, v.x, v.y, v.z); }
    eg.computeVertexNormals();
    const enzyme = new THREE.Mesh(eg, this.track(new THREE.MeshStandardMaterial({ color: 0xd88ad8, roughness: 0.5 })));
    g.add(enzyme);
    const beadMat = this.track(new THREE.MeshStandardMaterial({ color: 0xf0f0e0, roughness: 0.5 }));
    const beads = [];
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 6), beadMat); b.rotation.x = Math.PI / 2; g.add(b); beads.push(b); }
    this.root.add(g);
    this.reaction = { group: g, enzyme, beads, t: 0, pos: g.position.clone() };
  }
  updateReaction(dt) {
    const R = this.reaction; R.t = (R.t + dt) % 6;
    const t = R.t;
    // 0-2 approach, 2-3.5 bound (enzyme-substrate complex), 3.5-6 products leave; enzyme unchanged
    R.beads.forEach((b, k) => {
      const base = new THREE.Vector3(0.62 + k * 0.3, 0, 0);
      let off;
      if (t < 2) off = new THREE.Vector3(2.2 * (1 - t / 2), 0.6 * (1 - t / 2), 0);
      else if (t < 3.5) off = new THREE.Vector3(0, 0, 0);
      else { const f = (t - 3.5) / 2.5; off = new THREE.Vector3(f * 1.6, (k < 2 ? 1 : -1) * f * 1.4, 0); }
      b.position.copy(base).add(off).add(new THREE.Vector3(-0.42, 0, 0));
      b.visible = true;
    });
    R.enzyme.rotation.y = Math.sin(t * 0.5) * 0.1;
  }

  // ---------- large intestine and rectum ----------
  buildLargeIntestine() {
    const cl = this.main, low = this.low, rand = rng(71);
    const s0 = this.S(31.6), s1 = this.S(45.2);
    this.colonRange = [s0, s1];
    // faeces forming: lumps get bigger, firmer and darker towards the rectum
    const n = low ? 28 : 46;
    const lg = this.track(lumpGeometry(1, 2, 31, [1.25, 0.85, 1], 0.22));
    this.faeces = new THREE.InstancedMesh(lg, this.track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 })), n);
    this.faecesData = Array.from({ length: n }, (_, i) => ({ s: s0 + (i + rand()) / n * (s1 - s0), th: (rand() - 0.5) * 1.6, v: 0.18 + rand() * 0.1, sz: 0.8 + rand() * 0.5, rot: rand() * 6 }));
    this.root.add(this.faeces);
    // stored faeces in the rectum
    const rs = this.S(44.2), ro = cl.sampleAt(rs, cl.makeSample());
    const mass = new THREE.Mesh(lumpGeometry(1.5, 3, 8, [1.3, 0.8, 1.6], 0.16), this.track(new THREE.MeshStandardMaterial({ color: 0x5e3b1e, roughness: 0.8 })));
    mass.position.copy(ro.pos).addScaledVector(this.downIn(ro), ro.r * 0.62); this.root.add(mass); this.rectalMass = mass;
    // gut bacteria living in the mucus near the wall (drawn hugely enlarged)
    const bn = low ? 250 : 700;
    const bg = this.track(new THREE.CapsuleGeometry(0.05, 0.22, 2, 6));
    this.bacteria = new THREE.InstancedMesh(bg, this.track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0x0a0a0a })), bn);
    const m = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < bn; i++) {
      const s = s0 + rand() * (this.S(43) - s0), th = rand() * 6.28, o = cl.sampleAt(s);
      const pos = cl.pointAt(s, th, o.r * (0.74 + rand() * 0.12), new THREE.Vector3());
      e.set(rand() * 6, rand() * 6, rand() * 6); q.setFromEuler(e);
      m.compose(pos, q, new THREE.Vector3(1, 1, 1)); this.bacteria.setMatrixAt(i, m);
      col.setHex([0x9fb87a, 0xb39ad0, 0xd8c890][i % 3]); this.bacteria.setColorAt(i, col);
    }
    this.root.add(this.bacteria);
    // fibre: undigested plant cell-wall strands in the contents
    const fg = [];
    for (let i = 0; i < (low ? 14 : 30); i++) {
      const s = s0 + rand() * (s1 - s0 - 4), o = cl.sampleAt(s);
      const th = rand() * 6.28, rr = o.r * (0.55 + rand() * 0.15);
      const a = cl.pointAt(s, th, rr, new THREE.Vector3()), b = cl.pointAt(s + 0.9, th + (rand() - 0.5) * 0.8, rr, new THREE.Vector3());
      const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.4));
      fg.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 8, 0.028, 4));
    }
    this.root.add(new THREE.Mesh(this.track(mergeGeometries(fg)), this.track(new THREE.MeshStandardMaterial({ color: 0xd8c49a, roughness: 0.8 }))));
    // water (and mineral ions) absorbed from the contents into the wall
    this.waterMols = new Molecules({
      count: Math.round(110 * this.q.mols), seed: 23, maxDist: 60,
      spawn: (p, i, r) => {
        p.type = i % 5 === 4 ? 'ion' : 'water';
        const s = s0 + r() * (this.S(43) - s0), th = r() * 6.28, o = cl.sampleAt(s);
        p.path = [cl.pointAt(s, th, o.r * (0.2 + r() * 0.3), new THREE.Vector3()), cl.pointAt(s, th, o.r * 1.02, new THREE.Vector3())];
        p.dur = 3 + r() * 2.5 / (0.5 + this.colonHours / 24);
      }
    });
    this.root.add(this.waterMols.points);
    [[33.5, 0xffe0c8], [38.5, 0xffe0c8], [43.8, 0xffd8c0]].forEach(([c, colr]) => { const l = new THREE.PointLight(colr, 6, 30, 1.2); l.position.copy(cl.sampleAt(this.S(c)).pos); this.root.add(l); });
  }
  /** unit vector pointing "down" (gravity) but perpendicular to the canal at a sample */
  downIn(o) { return tmpV2.copy(DOWN).addScaledVector(o.tan, -DOWN.dot(o.tan)).normalize().clone(); }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xffe4d8, 0x3a1810, 1.25);
    this.scene.add(this.hemi);
    this.headlamp = new THREE.PointLight(0xfff2e8, 10, 60, 1.0);
    this.camera.add(this.headlamp); this.headlamp.position.set(0.3, 0.6, -2.5);
    this.nearFill = new THREE.PointLight(0xffe8dc, 0.9, 10, 1.5); this.camera.add(this.nearFill);
    if (!this.camera.parent) this.scene.add(this.camera);
    (this.lightSpots ||= []).push({ p: new THREE.Vector3(0, 61.5, 4), color: new THREE.Color(0xffe0d8), intensity: 8, distance: 26 });
    // a fixed number of lights (changing the count would recompile shaders): two roam to the nearest light spots
    this.roam = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 30, 1.2); this.root.add(l); return l; });
  }

  // ---------- field-task controls ----------
  setChew(level) { this.chew = level; this.mouth.setChew(level); }
  releaseBile() { this.bileReleased = true; }
  /** field task "villus engineer": show / hide villi and microvilli */
  setVilli(on) { this.villiOn = on; if (this.villus.neighbours) this.villus.neighbours.visible = on; }
  setMicrovilli(on) { if (this.villus.microvilli) this.villus.microvilli.visible = on; }

  // ---------- queries ----------
  clFor(tube) { return tube === 'vil' ? this.vil : this.main; }
  positionFor(def, target = new THREE.Vector3()) {
    const cl = this.clFor(def.tube);
    const s = cl.sAtCp(def.cp) + (def.ds || 0);
    const o = cl.sampleAt(s);
    return cl.pointAt(s, (def.ang || 0) * Math.PI / 180, (def.rad ?? 0) * o.r, target);
  }
  stopPose(stop) {
    const cl = this.clFor(stop.tube);
    const s = cl.sAtCp(stop.cp);
    const o = cl.sampleAt(s, cl.makeSample());
    const pos = o.pos.clone().addScaledVector(o.nor, (stop.lift || 0) * o.r);
    let look;
    if (stop.lookAt) look = new THREE.Vector3(...stop.lookAt).sub(pos).normalize();
    else if (stop.lookCp != null) look = cl.sampleAt(cl.sAtCp(stop.lookCp)).pos.clone().sub(pos).normalize();
    else look = o.tan.clone();
    return { pos, look, s, tube: stop.tube || 'main' };
  }
  /** points along the canal from one stop to the next ([] = use a fade, e.g. a change of scale) */
  route(a, b) {
    const A = this.stopPose(a), B = this.stopPose(b);
    if (A.tube !== 'main' || B.tube !== 'main') return [];
    const pts = [], dir = B.s >= A.s ? 1 : -1;
    for (let s = A.s; dir > 0 ? s <= B.s : s >= B.s; s += dir) pts.push(this.main.sampleAt(s).pos.clone());
    pts.push(B.pos.clone()); pts[0].copy(A.pos);
    return pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.05);
  }
  /** Locate a position: track = { tube, mainK, mainS, mainAllowed, mainCentre, inMain, vilK, vilS, … } */
  locate(p, t) {
    if (p.y < VILLUS_ORIGIN[1] + 80) {
      const v = this.vil.nearest(p, t.tube === 'vil' ? t.vilK ?? -1 : -1, 120);
      t.vilK = v.k; t.vilS = v.s; t.vilAllowed = v.allowed; t.vilCentre = (t.vilCentre || new THREE.Vector3()).copy(v.center);
      t.inVil = v.dist <= v.allowed && !v.beyond; t.tube = 'vil'; t.inMain = false;
      return t;
    }
    let m = this.main.nearest(p, t.tube === 'main' ? (t.mainK ?? -1) : -1, 140);
    if (m.dist > m.allowed + 0.5) {
      // lost track (e.g. after a teleport): global search, keep whichever is closer (nearest() reuses one object)
      const a = { ...m, center: m.center.clone() };
      m = this.main.nearest(p, -1);
      if (a.dist < m.dist) m = a;
    }
    t.mainK = m.k; t.mainS = m.s; t.mainDist = m.dist; t.mainAllowed = m.allowed; t.mainBeyond = m.beyond;
    t.mainCentre = (t.mainCentre || new THREE.Vector3()).copy(m.center);
    t.inMain = m.dist <= m.allowed && !m.beyond; t.tube = 'main'; t.inVil = false;
    return t;
  }
  regionName(t) {
    if (t.tube === 'vil') return 'villus';
    return this.main.regionNames[this.main.region[Math.max(0, Math.min(this.main.M - 1, Math.round(t.mainK ?? 0)))]];
  }
  lumenRadiusAt(p) {
    if (p.y < VILLUS_ORIGIN[1] + 80) return 6;
    const m = this.main.nearest(p, -1); return this.main.sampleAt(m.s).r;
  }
  /** true if p is in open space (used for hotspot line-of-sight) */
  inLumen(p, hintK = -1) {
    if (p.y < VILLUS_ORIGIN[1] + 80) {
      const o = this.villus.origin, y = p.y - o.y, d = Math.hypot(p.x - o.x, p.z - o.z);
      if (y < -0.3) return false;
      if (y > 0 && y < VILLUS.H && d < this.villus.radAt(y) - 0.2) {
        // the front of the central villus is cut away
        const a = Math.atan2(p.x - o.x, p.z - o.z); const front = Math.abs(a) < Math.PI * 0.35;
        return front;
      }
      return true;
    }
    const m = this.main.nearest(p, hintK, 300);
    return !m.beyond && m.dist < this.main.sampleAt(m.s).r * 0.9;
  }
  anchorPosition(def) {
    if (def.anchor === 'ampulla') return this.ampulla.mouth.clone().addScaledVector(this.ampulla.d, -0.7);
    if (def.anchor === 'larynx') { const b = this.branches.find(x => x.id === 'larynx'); return b.mouth.clone().addScaledVector(b.d, -0.9); }
    if (def.anchor === 'appendix') { const b = this.branches.find(x => x.id === 'appendix'); return b.mouth.clone().addScaledVector(b.d, -1.2); }
    if (def.anchor === 'epiglottis') return this.epiglottis.position.clone().add(new THREE.Vector3(0, 0.3, -0.6));
    if (def.anchor === 'uvula') return this.mouth.uvula.clone().add(new THREE.Vector3(0, -0.8, 0.6));
    if (def.anchor === 'tongue') return new THREE.Vector3(1.6, 58.6, 1.5);
    if (def.anchor === 'teeth') return new THREE.Vector3(3.4, 58.7, 7.2);
    if (def.anchor === 'molar') return this.mouth.molar.clone().add(new THREE.Vector3(-0.6, 1.4, 0));
    if (def.anchor === 'duct') return this.mouth.ducts[0].p.clone().add(new THREE.Vector3(-0.5, 0, 0));
    if (def.anchor === 'bread') return new THREE.Vector3(0, 59.2, 3.2);
    if (def.anchor === 'bolus') return this.mouth.bolus.position.clone().add(new THREE.Vector3(0, 0.9, 0.6));
    if (def.anchor === 'pool') return this.pool.c.clone().add(new THREE.Vector3(-3, 0.6, 2));
    if (def.anchor === 'reaction') return this.reaction.pos.clone().add(new THREE.Vector3(0, 0.7, 0));
    if (def.anchor === 'rectalMass') return this.rectalMass.position.clone().add(new THREE.Vector3(0, 1.8, 0.8));
    if (def.anchor && def.anchor.startsWith('vil:')) {
      const [, what] = def.anchor.split(':'); const o = this.villus.origin, V = this.villus;
      const map = {
        tip: new THREE.Vector3(0, VILLUS.H + 0.6, 0.8), epi: new THREE.Vector3(Math.sin(0.5) * 3.3, 12, Math.cos(0.5) * 3.3),
        microvilli: new THREE.Vector3(Math.sin(1.0) * 3.35, 7, Math.cos(1.0) * 3.35), cap: V.artCurve.getPoint(0.55), ven: V.venCurve.getPoint(0.5),
        lacteal: V.lacCurve.getPoint(0.6), base: new THREE.Vector3(6.5, 0.6, 7), cut: new THREE.Vector3(Math.sin(Math.PI * 0.35) * 2.7, 5, Math.cos(Math.PI * 0.35) * 2.7),
        lumen: new THREE.Vector3(5.5, 13, 8), neighbour: new THREE.Vector3(-13, 9, 9)
      };
      return (map[what] || map.tip).clone().add(o);
    }
    return this.positionFor(def);
  }
  sphincterList() { return this.sphincters.items; }
  levelFor(reg) { return SCALE_LEVEL[reg] || 'organ'; }

  updateVisibility(camPos, track) {
    const inVil = track.tube === 'vil', camS = track.mainS ?? 0, V = 46;
    for (const c of this.culled) c.obj.visible = !inVil && c.s1 > camS - V && c.s0 < camS + V;
    for (const o of this.villusObjs) o.visible = inVil;
    // roaming lights: nearest two light spots
    const sp = this.lightSpots.filter(l => inVil ? l.p.y < VILLUS_ORIGIN[1] + 80 : l.p.y > VILLUS_ORIGIN[1] + 80)
      .map(l => [l, l.p.distanceToSquared(camPos)]).sort((a, b) => a[1] - b[1]);
    this.roam.forEach((L, i) => {
      const e = sp[i]; if (!e) { L.intensity = 0; return; }
      L.position.copy(e[0].p); L.color.copy(e[0].color); L.intensity = e[0].intensity; L.distance = e[0].distance;
    });
  }

  // ---------- per frame ----------
  update(dt, rawTime, camPos, track, settings) {
    this.updateVisibility(camPos, track);
    const bdt = this.bioPaused ? 0 : dt;
    this.bioTime = (this.bioTime || 0) + bdt;
    const time = this.bioTime;
    gut.update(bdt); gut.amp = settings.reducedMotion ? 0.4 : 1;
    gutUniforms.uTime.value = time; gutUniforms.uAmp.value = gut.amp;
    const reg = this.regionName(track);
    this.scaleLevel = this.scaleOverride || this.levelFor(reg);
    const camS = track.tube === 'main' ? track.mainS : null;
    this.sphincters.update(bdt, time, camS, this.bioPaused, this.forcedSphincters || {});
    this.updateOesophagus(bdt, camS ?? -99, track.tube);
    // stomach pool waves + floating chunks
    const near = (p, d) => camPos.distanceTo(p) < d;
    if (near(this.pool.c, 45) || this._init) {
      const pa = this.poolMesh.geometry.attributes.position, b = this.poolBase;
      for (let i = 0; i < pa.count; i++) { const x = b[i * 3], z = b[i * 3 + 2]; pa.setY(i, 0.22 * gut.amp * Math.sin(x * 0.6 + time * 1.3) * Math.cos(z * 0.5 - time * 0.9)); }
      pa.needsUpdate = true; this.poolMesh.geometry.computeVertexNormals();
      this.chunkData.forEach((c, i) => {
        c.a += c.w * bdt;
        tmpV.set(this.pool.c.x + Math.cos(c.a) * c.r, this.pool.c.y + 0.1 - c.d * 0.6 + 0.15 * Math.sin(time + c.ph), this.pool.c.z + Math.sin(c.a) * c.r);
        tmpQ.setFromAxisAngle(tmpV2.set(0.3, 1, 0.2).normalize(), c.a * 2 + c.ph);
        tmpM.compose(tmpV, tmpQ, tmpS.setScalar(c.s)); this.chunks.setMatrixAt(i, tmpM);
      });
      this.chunks.instanceMatrix.needsUpdate = true;
    }
    // lipid droplets (emulsification)
    this.emulsified += ((this.bileReleased ? 1 : 0) - this.emulsified) * Math.min(1, dt * 1.2);
    const [d0, d1] = this.dropRange;
    if ((camS != null && camS > d0 - 30 && camS < d1 + 30) || this._init) {
      const upd = (mesh, data, scaleF) => {
        data.forEach((d, i) => {
          d.s += d.v * bdt; if (d.s > d1) d.s = d0;
          const o = this.main.sampleAt(d.s);
          this.main.pointAt(d.s, d.th + time * 0.1, o.r * d.rr, tmpV);
          const fade = Math.min(1, (d1 - d.s) / 6);
          let sc = d.size * scaleF * fade;
          if (tmpV.distanceTo(camPos) < 2.2) sc = 0;
          tmpM.compose(tmpV, tmpQ.identity(), tmpS.setScalar(Math.max(0.0001, sc))); mesh.setMatrixAt(i, tmpM);
        });
        mesh.instanceMatrix.needsUpdate = true;
      };
      upd(this.dropsBig, this.dropDataBig, 1 - this.emulsified);
      upd(this.dropsSmall, this.dropDataSmall, this.emulsified);
    }
    // faeces moving slowly through the colon
    const [c0, c1] = this.colonRange;
    if ((camS != null && camS > c0 - 30) || this._init) {
      this.faecesData.forEach((f, i) => {
        f.s += f.v * bdt * 0.3; if (f.s > c1) f.s = c0;
        const o = this.main.sampleAt(f.s), t = (f.s - c0) / (c1 - c0);
        const dn = this.downIn(o);
        const side = tmpV2.copy(o.tan).cross(dn).normalize();
        tmpV.copy(o.pos).addScaledVector(dn, o.r * 0.6 * Math.cos(f.th)).addScaledVector(side, o.r * 0.45 * Math.sin(f.th));
        let sc = o.r * (0.1 + 0.1 * t) * f.sz;
        if (tmpV.distanceTo(camPos) < 1.5 + sc) sc *= 0.2;
        tmpQ.setFromUnitVectors(tmpV2.set(1, 0, 0), o.tan);
        tmpM.compose(tmpV, tmpQ, tmpS.setScalar(sc)); this.faeces.setMatrixAt(i, tmpM);
        // colour: wetter and paler (yellow-brown) at the start, darker and firmer towards the rectum
        tmpColor.setHex(0x9c7a3c).lerp(new THREE.Color(0x5a3a1c), t); this.faeces.setColorAt(i, tmpColor);
      });
      this.faeces.instanceMatrix.needsUpdate = true; this.faeces.instanceColor.needsUpdate = true;
    }
    this.updateReaction(bdt);
    this.villiMesh.userData.sway.uTime.value = time; this.villiMesh.userData.sway.uAmp.value = gut.amp;
    // molecules
    const mol = settings.showMolecules !== false;
    const scale = (window.innerHeight * (this.renderScale || 1)) / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    for (const m of [this.gastricMols, this.ductMols, this.absorbMols, this.waterMols, this.villus.mols, this.villus.lipo]) { m.setScale(scale); m.update(bdt, time, camPos, mol); }
    // villus world: villi on/off (field task)
    // atmosphere follows region
    tmpColor.setHex(FOG[reg] ?? 0x2a1210);
    this.fogColor.lerp(tmpColor, Math.min(1, dt * 1.5));
    this.scene.fog.color.copy(this.fogColor); this.scene.background.copy(this.fogColor);
    const dens = reg === 'villus' ? 0.012 : reg === 'stomach' || reg === 'colon' ? 0.022 : 0.03;
    this.scene.fog.density += (dens - this.scene.fog.density) * Math.min(1, dt * 2);
  }

  dispose() {
    this.scene.remove(this.root);
    if (this.hemi) this.scene.remove(this.hemi);
    if (this.headlamp) this.camera.remove(this.headlamp);
    this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
    this.disposables.forEach(d => d.dispose && d.dispose());
  }
}
