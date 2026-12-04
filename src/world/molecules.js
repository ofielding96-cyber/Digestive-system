import * as THREE from 'three';
import { rng } from './noise.js';

/**
 * ILLUSTRATIVE molecule markers. Real molecules are far too small to see; these
 * shaped dots show WHAT is moving and in WHICH DIRECTION. Each kind has its own
 * shape as well as colour, so the information never depends on colour alone.
 */
export const MOL = {
  glucose: { shape: 1, col: 0x7ee08a, size: 1.0, label: 'glucose (hexagon)' },
  amino: { shape: 2, col: 0xc59cff, size: 1.0, label: 'amino acid (diamond)' },
  fatty: { shape: 3, col: 0xffd34d, size: 1.0, label: 'fatty acid (triangle)' },
  glycerol: { shape: 4, col: 0xffa94d, size: 0.85, label: 'glycerol (square)' },
  water: { shape: 0, col: 0x7cc4ff, size: 0.8, label: 'water (blue circle)' },
  ion: { shape: 4, col: 0xb8f0ff, size: 0.6, label: 'mineral ion (small square)' },
  acid: { shape: 0, col: 0xfff2c8, size: 0.55, label: 'hydrochloric acid (small pale dot)' },
  bile: { shape: 0, col: 0x9cc65a, size: 0.8, label: 'bile (green circle)' },
  enzyme: { shape: 5, col: 0xff8fc8, size: 1.1, label: 'digestive enzyme (pink ring)' },
  bicarb: { shape: 5, col: 0xe0e0ff, size: 0.75, label: 'pancreatic bicarbonate (pale ring)' },
  lipo: { shape: 0, col: 0xfff3b0, size: 1.6, label: 'packaged lipid droplet (large pale circle)' }
};
export const MOL_KEYS = Object.keys(MOL);

export class Molecules {
  constructor({ count, spawn, seed = 3, size = 0.26, maxDist = 45 }) {
    this.count = count; this.spawn = spawn; this.rand = rng(seed); this.maxDist = maxDist;
    const g = new THREE.BufferGeometry();
    this.posA = new Float32Array(count * 3); this.colA = new Float32Array(count * 3);
    this.alphaA = new Float32Array(count); this.shapeA = new Float32Array(count); this.sizeA = new Float32Array(count);
    g.setAttribute('position', new THREE.BufferAttribute(this.posA, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.colA, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphaA, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aShape', new THREE.BufferAttribute(this.shapeA, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.sizeA, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uSize: { value: size }, uScale: { value: 400 } },
      vertexShader: `attribute float aAlpha; attribute float aShape; attribute float aSize; attribute vec3 color;
        varying vec3 vC; varying float vA; varying float vS; uniform float uSize; uniform float uScale;
        void main(){ vC = color; vS = aShape; vec4 mv = modelViewMatrix * vec4(position,1.0);
          vA = aAlpha * smoothstep(0.5, 1.4, -mv.z);
          gl_PointSize = min(uSize * aSize * uScale / max(0.1, -mv.z), uScale * 0.05); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA; varying float vS;
        float sdPoly(vec2 p, float n){ float a = atan(p.x, p.y) + 3.14159; float r = 6.28318 / n; return cos(floor(0.5 + a / r) * r - a) * length(p); }
        void main(){ vec2 p = (gl_PointCoord - 0.5) * 2.0; float d;
          if (vS < 0.5) d = length(p);
          else if (vS < 1.5) d = sdPoly(p, 6.0) * 1.08;
          else if (vS < 2.5) d = (abs(p.x) + abs(p.y)) * 0.9;
          else if (vS < 3.5) d = max(abs(p.x) * 0.866 + p.y * 0.5, -p.y) * 1.5 + 0.12;
          else if (vS < 4.5) d = max(abs(p.x), abs(p.y)) * 1.1;
          else { float r = length(p); d = r; if (r < 0.42) discard; }
          if (d > 1.0 || vA < 0.02) discard;
          float edge = smoothstep(0.68, 0.84, d); vec3 c = mix(vC, vC * 0.2, edge);
          gl_FragColor = vec4(c, vA * (1.0 - smoothstep(0.9, 1.0, d))); }`,
      transparent: true, depthWrite: false
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.parts = [];
    this.centre = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const p = { path: [new THREE.Vector3(), new THREE.Vector3()], t: 0, dur: 3, type: 'glucose', on: true, wob: this.rand() * 10, hold: 0 };
      this.respawn(p, i); p.t = this.rand();
      this.parts.push(p);
    }
    this.parts.forEach(p => this.centre.add(p.path[0])); this.centre.multiplyScalar(1 / Math.max(1, count));
  }
  respawn(p, i) {
    p.t = 0; p.on = true; p.dur = 3;
    this.spawn(p, i, this.rand);
    const m = MOL[p.type] || MOL.glucose;
    const c = new THREE.Color(m.col);
    this.colA.set([c.r, c.g, c.b], i * 3); this.shapeA[i] = m.shape; this.sizeA[i] = m.size;
    // cache segment lengths for constant-speed travel along the polyline
    p.lens = []; p.total = 0;
    for (let k = 1; k < p.path.length; k++) { const l = p.path[k].distanceTo(p.path[k - 1]); p.lens.push(l); p.total += l; }
  }
  pointAt(p, f, out) {
    let d = f * p.total;
    for (let k = 0; k < p.lens.length; k++) {
      if (d <= p.lens[k] || k === p.lens.length - 1) return out.copy(p.path[k]).lerp(p.path[k + 1], p.lens[k] ? Math.min(1, d / p.lens[k]) : 0);
      d -= p.lens[k];
    }
    return out.copy(p.path[p.path.length - 1]);
  }
  update(dt, time, camPos, visible) {
    this.points.visible = visible && camPos.distanceTo(this.centre) < this.maxDist;
    if (!this.points.visible) return;
    const v = this._v || (this._v = new THREE.Vector3());
    for (let i = 0; i < this.count; i++) {
      const p = this.parts[i];
      p.t += dt / p.dur;
      if (p.t >= 1) this.respawn(p, i);
      const e = p.ease === false ? p.t : p.t * p.t * (3 - 2 * p.t);
      this.pointAt(p, e, v);
      const w = Math.sin(time * 2 + p.wob) * 0.06;
      this.posA[i * 3] = v.x + w; this.posA[i * 3 + 1] = v.y + Math.cos(time * 1.7 + p.wob) * 0.06; this.posA[i * 3 + 2] = v.z - w;
      this.alphaA[i] = p.on ? Math.min(1, p.t * 8, (1 - p.t) * 8) : 0;
    }
    const g = this.points.geometry;
    for (const k of ['position', 'aAlpha', 'color', 'aShape', 'aSize']) g.attributes[k].needsUpdate = true;
  }
  setScale(s) { this.mat.uniforms.uScale.value = s; }
}
