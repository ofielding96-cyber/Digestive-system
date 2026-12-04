import * as THREE from 'three';
import { h } from './dom.js';
import { HOTSPOTS } from '../content/hotspots.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3();

// distance bands (world units)
const NEAR = 12;      // full marker + label
const MID = 22;       // marker only (label on hover / focus / target)
const MAX_LOS = 30;   // compact marker up to here
const MAX_LABELS = 4; // never more than this many labels at once
const DOT = 26, DOT_SMALL = 16;

/**
 * Screen-space hotspot markers (real, focusable HTML buttons) anchored to 3D
 * positions, plus a soft beacon in the scene.
 *
 * Each frame the layer:
 *  - culls hotspots behind the viewer, out of range or hidden behind a wall
 *    (line-of-sight sampled through the vessel lumen);
 *  - keeps markers inside a safe area of the viewport (clear of the top bar,
 *    side panels and navigation bar);
 *  - prioritises nearer and undiscovered hotspots;
 *  - shows compact markers for distant hotspots;
 *  - places labels one at a time, trying right / left / above / below and
 *    skipping any spot that would overlap an earlier label or marker or
 *    run off the screen.
 */
export class HotspotLayer {
  constructor({ world, camera, scene, layerEl, store, glowTex, onOpen }) {
    this.world = world; this.camera = camera; this.layer = layerEl; this.store = store; this.onOpen = onOpen;
    this.items = HOTSPOTS.map(def => {
      const pos = def.anchor ? world.anchorPosition(def) : world.positionFor(def);
      const label = h('span', { class: 'hs-label' }, h('span', { class: 'hs-state', 'aria-hidden': 'true' }), def.title);
      const btn = h('button', { class: 'hs', type: 'button', 'aria-label': `Investigate: ${def.title}`, title: def.title },
        h('span', { class: 'hs-dot', 'aria-hidden': 'true' }), label);
      btn.addEventListener('click', (e) => { e.stopPropagation(); onOpen(def); });
      btn.hidden = true;
      layerEl.append(btn);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x6ff3e0, transparent: true, depthWrite: false, opacity: 0.45 }));
      spr.position.copy(pos); spr.scale.setScalar(0.7);
      scene.add(spr);
      return { def, pos, btn, label, spr, visible: false, los: true, phase: Math.random() * 6, lw: 0 };
    });
    this.frame = 0;
    this.target = null;
    this.locked = false;
    this.stopFilter = null; // optional Set of stop ids to show (expedition modes)
    this.idFilter = null;   // optional Set of hotspot ids (Express keeps the key ones)
  }

  setLocked(v) { this.locked = v; }

  /** rectangles covered by fixed UI (in CSS px) so markers do not sit under panels */
  blockedRects() {
    const out = [];
    for (const id of ['panel-left', 'minimap-panel', 'navbar', 'card', 'legend', 'tracker', 'ft-hud']) {
      const el = document.getElementById(id);
      if (!el || el.hidden || el.offsetParent === null) continue;
      if (el.classList.contains('collapsed') && id === 'panel-left') continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) out.push({ x0: r.left - 6, y0: r.top - 6, x1: r.right + 6, y1: r.bottom + 6 });
    }
    return out;
  }

  update(time, track) {
    const cam = this.camera, W = window.innerWidth, H = window.innerHeight;
    cam.getWorldDirection(_w);
    this.frame++;
    // refresh the fixed-UI rectangles by time as well as frames, so slow devices do not use stale panel sizes
    if (this.frame % 30 === 1 || !this._blocked || time - (this._blockedT ?? -1) > 0.25) { this._blocked = this.blockedRects(); this._blockedT = time; }
    const blocked = this._blocked;
    const safe = { x0: 14, y0: 66, x1: W - 14, y1: H - 14 };
    const cands = [];
    this.items.forEach((it, idx) => {
      const found = !!this.store.data.hotspots[it.def.id];
      const inScope = (!this.stopFilter || this.stopFilter.has(it.def.stop)) && (!this.idFilter || this.idFilter.has(it.def.id));
      it.spr.material.color.setHex(found ? 0x8fb8d8 : 0x6ff3e0);
      it.spr.scale.setScalar((found ? 0.4 : 0.65) + Math.sin(time * 3 + it.phase) * 0.08);
      const dist = it.pos.distanceTo(cam.position);
      const maxD = it.def.los === false ? 16 : MAX_LOS;
      let vis = inScope && dist < maxD && _v.copy(it.pos).sub(cam.position).dot(_w) > 0.2;
      if (vis && it.def.los !== false && (idx + this.frame) % 8 === 0) {
        it.los = true;
        for (let k = 1; k <= 6; k++) {
          _v.copy(cam.position).lerp(it.pos, k / 7);
          if (!this.world.inLumen(_v, track.tube === 'main' ? (track.mainK ?? -1) : -1)) { it.los = false; break; }
        }
      }
      if (it.def.los !== false) vis = vis && it.los;
      it.spr.visible = inScope && dist < 40;
      if (!vis) return this.hide(it);
      _v.copy(it.pos).project(cam);
      if (_v.z > 1) return this.hide(it);
      const x = (_v.x * 0.5 + 0.5) * W, y = (-_v.y * 0.5 + 0.5) * H;
      // viewport boundary + fixed UI
      if (x < safe.x0 || x > safe.x1 || y < safe.y0 || y > safe.y1) return this.hide(it);
      if (blocked.some(r => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1)) return this.hide(it);
      const sd = Math.hypot(x - W / 2, y - H / 2);
      // priority: undiscovered first, then nearer, then nearer the centre of view
      const pr = dist + (found ? 8 : 0) + sd * 0.004;
      cands.push({ it, x, y, dist, found, sd, pr });
    });
    cands.sort((a, b) => a.pr - b.pr);

    // targeting (crosshair) – nearest to screen centre among close hotspots
    let best = null, bestD = Infinity;
    cands.forEach(c => { if (c.sd < 90 && c.dist < 18 && c.sd < bestD) { bestD = c.sd; best = c.it; } });

    const placed = []; // occupied rectangles
    const overlaps = (r) => placed.some(p => r.x0 < p.x1 && r.x1 > p.x0 && r.y0 < p.y1 && r.y1 > p.y0)
      || blocked.some(p => r.x0 < p.x1 && r.x1 > p.x0 && r.y0 < p.y1 && r.y1 > p.y0)
      || r.x0 < safe.x0 || r.x1 > safe.x1 || r.y0 < safe.y0 || r.y1 > safe.y1;
    // pass 1: markers (a marker on top of a higher-priority marker is dropped)
    const kept = [];
    for (const c of cands) {
      const it = c.it;
      c.band = c.dist < NEAR ? 'near' : c.dist < MID ? 'mid' : 'far';
      c.ds = c.band === 'far' ? DOT_SMALL : DOT;
      // use the 40 px hit area for full-size markers so touch/click targets never overlap
      const hr = c.band === 'far' ? c.ds / 2 + 3 : 20;
      const dotR = { x0: c.x - hr, y0: c.y - hr, x1: c.x + hr, y1: c.y + hr };
      const hit = (p) => dotR.x0 < p.x1 && dotR.x1 > p.x0 && dotR.y0 < p.y1 && dotR.y1 > p.y0;
      if (placed.some(hit) || blocked.some(hit)) { this.hide(it); continue; }
      placed.push(dotR); kept.push(c);
      it.btn.hidden = false; it.visible = true;
      it.btn.style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px)`;
      it.btn.classList.toggle('found', c.found);
      it.btn.classList.toggle('far', c.band === 'far');
    }
    // pass 2: labels, in priority order, avoiding every marker and earlier label
    let labels = 0;
    for (const c of kept) {
      const it = c.it, ds = c.ds;
      const wantLabel = (c.band === 'near' || it === best) && labels < MAX_LABELS;
      let side = null;
      if (wantLabel) {
        if (!it.lw) it.lw = it.label.offsetWidth || (it.def.title.length * 7.5 + 40);
        const lw = it.lw, lh = 26;
        const opts = [
          ['r', c.x + ds / 2 + 6, c.y - lh / 2], ['l', c.x - ds / 2 - 6 - lw, c.y - lh / 2],
          ['t', c.x - lw / 2, c.y - ds / 2 - 6 - lh], ['b', c.x - lw / 2, c.y + ds / 2 + 6]];
        for (const [s, lx, ly] of opts) {
          const r = { x0: lx, y0: ly, x1: lx + lw, y1: ly + lh };
          if (!overlaps(r)) { side = s; placed.push(r); labels++; break; }
        }
      }
      if (it.btn.dataset.side !== (side || '')) it.btn.dataset.side = side || ''; // write only on change (avoids per-frame style recalculation)
      it.btn.classList.toggle('labelled', !!side);
    }
    this.items.forEach(it => it.btn.classList.toggle('targeted', it === best && this.locked));
    this.target = best;
    return best;
  }

  hide(it) { if (!it.btn.hidden) it.btn.hidden = true; it.visible = false; }

  /** positions (with radius) where blood cells should be thinned so a structure can be seen */
  clearZones(stopIds) {
    // not in capillaries: there the cells passing in single file ARE the thing to see
    return this.items.filter(it => stopIds.includes(it.def.stop) && it.def.los !== false && this.world.lumenRadiusAt(it.pos) > 1.6)
      .map(it => ({ p: it.pos, r: 1.5 }));
  }

  openTarget() { if (this.target) this.onOpen(this.target.def); }
  dispose(scene) { this.items.forEach(it => { scene.remove(it.spr); it.spr.material.dispose(); it.btn.remove(); }); }
}
