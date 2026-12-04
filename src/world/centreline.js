import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

const smooth = (w) => w * w * (3 - 2 * w);

/**
 * A densely sampled vessel centreline with per-sample radius, frames and
 * physiological properties. Used for geometry, blood flow, camera routes and
 * collision detection (the lumen is "inside" when the distance to the
 * centreline is less than the allowed radius).
 */
export class Centreline {
  constructor(cps, regionNames, { closed = false, samplesPerSeg = 60, margin = 0.28 } = {}) {
    this.cps = cps; this.closed = closed; this.sps = samplesPerSeg; this.margin = margin;
    this.regionNames = regionNames;
    const n = cps.length;
    const nSeg = closed ? n : n - 1;
    this.nSeg = nSeg;
    const M = nSeg * samplesPerSeg + (closed ? 0 : 1);
    this.M = M;
    const curve = new THREE.CatmullRomCurve3(cps.map(c => new THREE.Vector3(...c.p)), closed, 'centripetal', 0.5);
    this.curve = curve;

    this.pos = new Float32Array(M * 3); this.tan = new Float32Array(M * 3);
    this.nor = new Float32Array(M * 3); this.bin = new Float32Array(M * 3);
    this.r = new Float32Array(M); this.allowed = new Float32Array(M);
    this.beat = new Float32Array(M * 3); this.speed = new Float32Array(M);
    this.rough = new Float32Array(M); this.col = new Float32Array(M * 3);
    this.region = new Uint8Array(M); this.s = new Float64Array(M + 1);
    this.shape = new Float32Array(M * 4); // flat, folds, rugae, plicae
    this.haus = new Float32Array(M); this.cap = new Float32Array(M);

    // monotone Hermite slopes for radius (no overshoot at valves)
    const rr = cps.map(c => c.r);
    const idx = (i) => closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
    const m = rr.map((ri, i) => {
      const d0 = ri - rr[idx(i - 1)], d1 = rr[idx(i + 1)] - ri;
      if (!closed && (i === 0 || i === n - 1)) return 0;
      if (d0 * d1 <= 0) return 0;
      const mm = (d0 + d1) / 2;
      const lim = 3 * Math.min(Math.abs(d0), Math.abs(d1));
      return Math.sign(mm) * Math.min(Math.abs(mm), lim);
    });
    const colors = cps.map(c => new THREE.Color(c.col ?? 0x883333));
    const regionIndex = (name) => Math.max(0, regionNames.indexOf(name));

    const p = new THREE.Vector3();
    for (let k = 0; k < M; k++) {
      const u = k / (nSeg * samplesPerSeg);
      curve.getPoint(Math.min(u, 1), p);
      this.pos.set([p.x, p.y, p.z], k * 3);
      let seg = Math.floor(k / samplesPerSeg); if (seg >= nSeg) seg = nSeg - 1;
      const w = k / samplesPerSeg - seg;
      const i0 = seg, i1 = idx(seg + 1);
      const A = cps[i0], B = cps[i1];
      // radius: cubic Hermite
      const h00 = 2 * w * w * w - 3 * w * w + 1, h10 = w * w * w - 2 * w * w + w, h01 = -2 * w * w * w + 3 * w * w, h11 = w * w * w - w * w;
      this.r[k] = h00 * rr[i0] + h10 * m[i0] + h01 * rr[i1] + h11 * m[i1];
      const sw = smooth(w);
      const lerp = (a, b) => a + (b - a) * sw;
      this.beat[k * 3] = lerp(A.oes, B.oes); this.beat[k * 3 + 1] = lerp(A.churn, B.churn); this.beat[k * 3 + 2] = 0;
      this.haus[k] = lerp(A.haustra, B.haustra); this.cap[k] = Math.min(A.cap, B.cap) < 50 ? lerp(Math.min(A.cap, 50), Math.min(B.cap, 50)) : 99;
      this.speed[k] = lerp(A.v, B.v);
      this.rough[k] = lerp(A.rough, B.rough);
      _a.set(colors[i0].r, colors[i0].g, colors[i0].b).lerp(_b.set(colors[i1].r, colors[i1].g, colors[i1].b), sw);
      this.col.set([_a.x, _a.y, _a.z], k * 3);
      this.region[k] = regionIndex(A.region);
      const sh = [lerp(A.flat, B.flat), lerp(A.folds, B.folds), lerp(A.rugae, B.rugae), lerp(A.plicae, B.plicae)];
      this.shape.set(sh, k * 4);
      const contracted = this.r[k] * (1 - 0.5 * this.beat[k * 3] - 0.1 * this.beat[k * 3 + 1] - sh[0] - 0.12 * sh[1] - 0.14 * sh[2] - 0.2 * sh[3] - 0.16 * this.haus[k] - 0.04);
      this.allowed[k] = Math.min(this.cap[k], Math.max(0.04, contracted - margin));
    }
    // tangents + up-projected frames (stable, seam-free on a closed loop)
    let prevB = new THREE.Vector3(1, 0, 0);
    for (let k = 0; k < M; k++) {
      const k0 = closed ? (k - 1 + M) % M : Math.max(0, k - 1);
      const k1 = closed ? (k + 1) % M : Math.min(M - 1, k + 1);
      _a.fromArray(this.pos, k1 * 3).sub(_b.fromArray(this.pos, k0 * 3)).normalize();
      this.tan.set([_a.x, _a.y, _a.z], k * 3);
      _c.crossVectors(_a, UP);
      if (_c.lengthSq() < 1e-4) _c.copy(prevB); else _c.normalize();
      prevB.copy(_c);
      this.bin.set([_c.x, _c.y, _c.z], k * 3);
      _b.crossVectors(_c, _a).normalize();
      this.nor.set([_b.x, _b.y, _b.z], k * 3);
    }
    // arclength
    this.s[0] = 0;
    for (let k = 1; k < M; k++) {
      this.s[k] = this.s[k - 1] + _a.fromArray(this.pos, k * 3).distanceTo(_b.fromArray(this.pos, (k - 1) * 3));
    }
    this.length = closed ? this.s[M - 1] + _a.fromArray(this.pos, 0).distanceTo(_b.fromArray(this.pos, (M - 1) * 3)) : this.s[M - 1];
    this.s[M] = this.length;
    this.cpS = cps.map((_, i) => this.s[Math.min(i * samplesPerSeg, M - 1)]);
    if (closed) this.cpS.push(this.length);

    this._out = this.makeSample();
    this._near = { k: 0, s: 0, dist: 0, allowed: 0, center: new THREE.Vector3(), beyond: false };
  }

  makeSample() {
    return { pos: new THREE.Vector3(), tan: new THREE.Vector3(), nor: new THREE.Vector3(), bin: new THREE.Vector3(), r: 0, allowed: 0, shape: new THREE.Vector4(), beat: new THREE.Vector3(), speed: 0, rough: 0, col: new THREE.Color(), region: 0, regionName: '', k: 0, f: 0, s: 0 };
  }

  wrapS(s) { return this.closed ? ((s % this.length) + this.length) % this.length : Math.max(0, Math.min(this.length, s)); }
  wrapDelta(ds) {
    if (!this.closed) return ds;
    const L = this.length; ds = ((ds % L) + L) % L; return ds > L / 2 ? ds - L : ds;
  }

  /** index k such that s[k] <= s < s[k+1] */
  findK(s) {
    let lo = 0, hi = this.closed ? this.M : this.M - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (this.s[mid] <= s) lo = mid; else hi = mid; }
    return lo;
  }

  sampleAt(s, out = this._out) {
    s = this.wrapS(s);
    const k = this.findK(s);
    const k1 = this.closed ? (k + 1) % this.M : Math.min(this.M - 1, k + 1);
    const span = this.s[k + 1] - this.s[k];
    const f = span > 0 ? Math.min(1, Math.max(0, (s - this.s[k]) / span)) : 0;
    const L = (arr, i0, i1) => arr[i0] + (arr[i1] - arr[i0]) * f;
    const V = (arr, v) => v.set(L(arr, k * 3, k1 * 3), L(arr, k * 3 + 1, k1 * 3 + 1), L(arr, k * 3 + 2, k1 * 3 + 2));
    V(this.pos, out.pos); V(this.tan, out.tan).normalize(); V(this.nor, out.nor).normalize(); V(this.bin, out.bin).normalize();
    V(this.beat, out.beat);
    const c = V(this.col, _c); out.col.setRGB(c.x, c.y, c.z);
    out.r = L(this.r, k, k1); out.allowed = L(this.allowed, k, k1);
    out.speed = L(this.speed, k, k1); out.rough = L(this.rough, k, k1);
    if (out.shape) out.shape.set(L(this.shape, k * 4, k1 * 4), L(this.shape, k * 4 + 1, k1 * 4 + 1), L(this.shape, k * 4 + 2, k1 * 4 + 2), L(this.shape, k * 4 + 3, k1 * 4 + 3));
    out.haus = L(this.haus, k, k1);
    out.region = this.region[k]; out.regionName = this.regionNames[out.region];
    out.k = k; out.f = f; out.s = s;
    return out;
  }

  sAtCp(cpf) {
    const k = cpf * this.sps;
    const k0 = Math.floor(k), f = k - k0;
    const s0 = this.s[Math.min(k0, this.M)], s1 = this.s[Math.min(k0 + 1, this.M)];
    return s0 + (s1 - s0) * f;
  }
  cpAtS(s) { const k = this.findK(this.wrapS(s)); const span = this.s[k + 1] - this.s[k]; return (k + (span > 0 ? (this.wrapS(s) - this.s[k]) / span : 0)) / this.sps; }

  pointAt(s, angle, radial, target = new THREE.Vector3()) {
    const o = this.sampleAt(s);
    return target.copy(o.pos).addScaledVector(o.nor, Math.cos(angle) * radial).addScaledVector(o.bin, Math.sin(angle) * radial);
  }

  /**
   * Nearest centreline point. hintK >= 0 restricts the search to a window
   * (keeps tracking continuous where distant parts of the loop pass nearby).
   */
  nearest(p, hintK = -1, win = 160) {
    const M = this.M, pos = this.pos;
    let best = -1, bestD = Infinity;
    const test = (k) => {
      const dx = pos[k * 3] - p.x, dy = pos[k * 3 + 1] - p.y, dz = pos[k * 3 + 2] - p.z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < bestD) { bestD = d; best = k; }
    };
    if (hintK < 0) {
      for (let k = 0; k < M; k += 3) test(k);
      const c = best; for (let j = -4; j <= 4; j++) test(this.closed ? (c + j + M) % M : Math.max(0, Math.min(M - 1, c + j)));
    } else {
      const h = Math.round(hintK);
      for (let j = -win; j <= win; j++) {
        let k = h + j;
        if (this.closed) k = (k % M + M) % M; else if (k < 0 || k >= M) continue;
        test(k);
      }
    }
    // refine on the two adjacent segments
    const out = this._near;
    let kf = best, beyond = false;
    let bestSeg = Infinity;
    for (const dir of [-1, 1]) {
      let k2 = best + dir;
      if (this.closed) k2 = (k2 + M) % M; else if (k2 < 0 || k2 >= M) continue;
      _a.fromArray(pos, best * 3); _b.fromArray(pos, k2 * 3).sub(_a);
      const len2 = _b.lengthSq(); if (len2 === 0) continue;
      const t = Math.max(0, Math.min(1, _c.copy(p).sub(_a).dot(_b) / len2));
      const d = _c.copy(_a).addScaledVector(_b, t).distanceToSquared(p);
      if (d < bestSeg) { bestSeg = d; kf = best + dir * t; }
    }
    if (!this.closed) {
      // beyond the open ends?
      if (best === 0 || best === M - 1) {
        _a.fromArray(pos, best * 3); _b.fromArray(this.tan, best * 3);
        const ahead = _c.copy(p).sub(_a).dot(_b);
        if ((best === 0 && ahead < -0.05) || (best === M - 1 && ahead > 0.05)) beyond = true;
      }
      kf = Math.max(0, Math.min(M - 1, kf));
    } else kf = (kf + M) % M;
    const k0 = Math.floor(kf), f = kf - k0;
    const k1 = this.closed ? (k0 + 1) % M : Math.min(M - 1, k0 + 1);
    out.center.set(
      pos[k0 * 3] + (pos[k1 * 3] - pos[k0 * 3]) * f,
      pos[k0 * 3 + 1] + (pos[k1 * 3 + 1] - pos[k0 * 3 + 1]) * f,
      pos[k0 * 3 + 2] + (pos[k1 * 3 + 2] - pos[k0 * 3 + 2]) * f);
    out.k = kf;
    out.s = this.s[k0] + (this.s[k0 + 1] - this.s[k0]) * f;
    out.dist = out.center.distanceTo(p);
    out.allowed = this.allowed[k0] + (this.allowed[k1] - this.allowed[k0]) * f;
    out.beyond = beyond;
    return out;
  }
}
