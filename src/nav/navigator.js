import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const easeInOut = (t) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

/**
 * Camera controller with two modes:
 *  guided – cinematic flights between stops along the real digestive route,
 *           free look (drag / keys) while paused at a stop
 *  free   – fly with WASD/arrows, mouse-lock or drag look, collision with the
 *           gut wall; sphincters block travel backwards (against the direction food moves)
 */
export class Navigator {
  constructor({ camera, world, canvas, settings, stops, hooks }) {
    this.camera = camera; this.world = world; this.canvas = canvas; this.settings = settings; this.stops = stops; this.hooks = hooks;
    this.pos = new THREE.Vector3(); this.yaw = 0; this.pitch = 0;
    this.vel = new THREE.Vector3();
    this.track = {};
    this.mode = 'guided';
    this.stopIndex = 0;
    this.flight = null;
    this.keys = new Set();
    this.locked = false;
    this.dragging = false;
    this.lastToast = {};
    this.tmpTrack = {};
    this.fadeEl = document.getElementById('fade');
    this.bind();
  }

  bind() {
    const isTyping = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable); };
    this._kd = (e) => {
      if (isTyping() || this.hooks.inputBlocked()) return;
      const k = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k) && this.mode === 'free') e.preventDefault();
      this.keys.add(k);
    };
    this._ku = (e) => this.keys.delete(e.code);
    this._blur = () => this.keys.clear();
    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup', this._ku);
    window.addEventListener('blur', this._blur);
    let downX = 0, downY = 0, moved = 0;
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.locked || e.button !== 0) return;
      this.dragging = true; moved = 0; downX = e.clientX; downY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.locked) { this.look(e.movementX, e.movementY); return; }
      if (!this.dragging || this.flight) return;
      const dx = e.clientX - downX, dy = e.clientY - downY; downX = e.clientX; downY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      this.look(-dx * 1.1, -dy * 1.1); // drag the world: inverse direction feels natural
    });
    const up = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (moved < 4 && this.mode === 'free' && this.settings.get('mouseLock') && !this.hooks.inputBlocked()) this.requestLock();
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', () => { this.dragging = false; });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      this.hooks.onLockChange(this.locked);
    });
    document.addEventListener('pointerlockerror', () => this.hooks.toast('Mouse lock is not available here – drag with the mouse to look around instead.', 'info'));
  }

  requestLock() {
    try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
  }
  exitLock() { if (document.pointerLockElement) document.exitPointerLock(); }

  look(dx, dy) {
    const sens = 0.0022 * this.settings.get('sensitivity');
    const inv = this.settings.get('invertY') ? -1 : 1;
    this.yaw -= dx * sens;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * sens * inv));
  }

  setLook(dir) { this.yaw = Math.atan2(-dir.x, -dir.z); this.pitch = Math.asin(Math.max(-1, Math.min(1, dir.y))); }

  applyCamera() {
    this.camera.position.copy(this.pos);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  // ---------- guided travel ----------
  teleportToStop(i) {
    const pose = this.world.stopPose(this.stops[i]);
    this.pos.copy(pose.pos); this.setLook(pose.look); this.vel.set(0, 0, 0);
    this.track = {}; this.world.locate(this.pos, this.track);
    this.stopIndex = i;
    this.flight = null;
    this.applyCamera();
    this.hooks.onTeleport(this.track);
    this.hooks.onArrive(i);
  }

  fadeTo(fn) {
    const el = this.fadeEl;
    el.classList.add('on');
    setTimeout(() => { fn(); requestAnimationFrame(() => el.classList.remove('on')); }, 380);
  }

  goToStop(i, how = 'auto') {
    if (i < 0 || i >= this.stops.length) return;
    const reduced = this.settings.get('reducedMotion');
    if (how === 'auto') how = reduced ? 'fade' : 'fly';
    this.exitLock();
    if (how === 'fly') {
      const pts = this.world.route(this.stops[this.stopIndex], this.stops[i]);
      if (pts.length < 2) return this.fadeTo(() => this.teleportToStop(i));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const len = curve.getLength();
      const speed = this.settings.get('flightSpeed') || 8;
      this.flight = { curve, len, t: 0, dur: Math.max(2.5, Math.min(16, len / speed)), to: i };
      this.hooks.onFlight(true, this.stops[i]);
    } else {
      this.fadeTo(() => this.teleportToStop(i));
    }
  }

  skipFlight() { if (this.flight) { const to = this.flight.to; this.flight = null; this.hooks.onFlight(false); this.fadeTo(() => this.teleportToStop(to)); } }

  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.vel.set(0, 0, 0);
    if (this.flight) { const to = this.flight.to; this.flight = null; this.hooks.onFlight(false); this.teleportToStop(to); }
    if (mode === 'guided') {
      this.exitLock();
      this.fadeTo(() => this.teleportToStop(this.nearestStop()));
    }
  }

  nearestStop() {
    let best = this.stopIndex, bd = Infinity;
    this.stops.forEach((st, i) => {
      if (!this.hooks.isUnlocked(i)) return;
      const d = this.world.stopPose(st).pos.distanceTo(this.pos);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  resetPosition() { this.fadeTo(() => this.teleportToStop(this.mode === 'free' ? this.nearestStop() : this.stopIndex)); }

  toast(key, msg) {
    const now = performance.now();
    if (this.lastToast[key] && now - this.lastToast[key] < 3500) return;
    this.lastToast[key] = now;
    this.hooks.toast(msg, 'warn');
  }

  // ---------- per frame ----------
  update(dt) {
    const k = this.keys;
    // keyboard look (all modes, not during flights): I J K L
    if (!this.flight) {
      const ks = 1.6 * dt * (this.settings.get('sensitivity') || 1);
      if (k.has('KeyJ')) this.yaw += ks;
      if (k.has('KeyL')) this.yaw -= ks;
      if (k.has('KeyI')) this.pitch = Math.min(1.45, this.pitch + ks);
      if (k.has('KeyK')) this.pitch = Math.max(-1.45, this.pitch - ks);
    }
    if (this.flight) this.updateFlight(dt);
    else if (this.mode === 'free') this.updateFree(dt);
    else if (this.mode === 'guided') {
      // arrow keys look around while paused at a stop
      const ks = 1.4 * dt;
      if (k.has('ArrowLeft') || k.has('KeyA')) this.yaw += ks;
      if (k.has('ArrowRight') || k.has('KeyD')) this.yaw -= ks;
      if (k.has('ArrowUp') || k.has('KeyW')) this.pitch = Math.min(1.45, this.pitch + ks);
      if (k.has('ArrowDown') || k.has('KeyS')) this.pitch = Math.max(-1.45, this.pitch - ks);
    }
    this.world.locate(this.pos, this.track);
    this.applyCamera();
    this.checkZones();
  }

  updateFlight(dt) {
    const f = this.flight;
    f.t += dt / f.dur;
    const u = easeInOut(f.t);
    f.curve.getPointAt(Math.min(1, u), this.pos);
    const tan = f.curve.getTangentAt(Math.min(0.999, u + 0.02));
    const ty = Math.atan2(-tan.x, -tan.z), tp = Math.asin(Math.max(-1, Math.min(1, tan.y)));
    const damp = 1 - Math.exp(-dt * 3.5);
    this.yaw += angDiff(this.yaw, ty) * damp;
    this.pitch += (tp * 0.8 - this.pitch) * damp;
    if (f.t >= 1) {
      const to = f.to; this.flight = null;
      this.hooks.onFlight(false);
      const pose = this.world.stopPose(this.stops[to]);
      this.pos.copy(pose.pos);
      this.stopIndex = to;
      this.hooks.onArrive(to);
    }
  }

  updateFree(dt) {
    const k = this.keys;
    const fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const str = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const vert = (k.has('KeyR') || k.has('Space') ? 1 : 0) - (k.has('KeyF') || k.has('KeyC') ? 1 : 0);
    const forward = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const desired = new THREE.Vector3().addScaledVector(forward, fwd).addScaledVector(right, str).addScaledVector(UP, vert);
    if (desired.lengthSq() > 1) desired.normalize();
    let speed = this.settings.get('moveSpeed') || 4;
    if (k.has('ShiftLeft') || k.has('ShiftRight')) speed *= 2;
    // narrow passages: slow down so pupils don't overshoot
    const room = this.track.tube === 'vil' ? this.track.vilAllowed : this.track.mainAllowed;
    if (room != null && room < 1) speed *= 0.45 + 0.55 * Math.max(0, room);
    desired.multiplyScalar(speed);
    if (this.settings.get('flowAssist') && this.track.tube === 'main') {
      // gentle drift in the direction food moves (peristalsis), never strong enough to trap the pupil
      const smp = this.world.main.sampleAt(this.track.mainS);
      desired.addScaledVector(smp.tan, 0.6);
    }
    this.vel.lerp(desired, 1 - Math.exp(-dt * 7));
    if (this.vel.lengthSq() < 1e-6) return;
    const next = this.pos.clone().addScaledVector(this.vel, dt);
    this.resolve(next);
  }

  resolve(next) {
    const w = this.world, t0 = this.track;
    const t = this.tmpTrack;
    Object.assign(t, { mainK: t0.mainK, vilK: t0.vilK, tube: t0.tube });
    w.locate(next, t);
    const inside = () => t.tube === 'vil' ? t.inVil : t.inMain;
    if (!inside()) {
      if (t.tube === 'main' && t.mainBeyond) {
        this.vel.set(0, 0, 0);
        this.toast('end', t.mainS < 1 ? 'Behind you are the lips – the expedition goes the other way, following the food.' : 'The anal sphincter is closed. This is the end of the alimentary canal.');
        return;
      }
      if (t.tube === 'vil') next.sub(t.vilCentre).setLength(Math.max(0.01, t.vilAllowed * 0.995)).add(t.vilCentre);
      else next.sub(t.mainCentre).setLength(Math.max(0.01, t.mainAllowed * 0.995)).add(t.mainCentre);
      Object.assign(t, { mainK: t0.mainK, vilK: t0.vilK, tube: t0.tube });
      w.locate(next, t);
      if (!inside()) return; // stay put
    }
    // sphincters stop movement backwards (against the direction food moves)
    if (t0.tube === 'main' && t.tube === 'main' && t0.mainS != null) {
      for (const v of w.sphincterList()) {
        const d0 = t0.mainS - v.s, d1 = t.mainS - v.s;
        if (d0 >= 0 && d1 < 0 && d0 < 4) {
          this.vel.set(0, 0, 0);
          this.toast('sph' + v.id, v.info.back);
          return;
        }
        if (d0 < 0 && d1 >= 0 && v.open < 0.35 && !w.bioPaused) {
          this.vel.set(0, 0, 0);
          this.toast('shut' + v.id, v.info.shut);
          return;
        }
      }
    }
    this.pos.copy(next);
  }

  checkZones() {
    const t = this.track;
    const cpf = t.tube === 'vil' ? (t.vilK ?? 0) / this.world.vil.sps : (t.mainK ?? 0) / this.world.main.sps;
    for (let i = 0; i < this.stops.length; i++) {
      const st = this.stops[i];
      if ((st.tube || 'main') !== (t.tube || 'main')) continue;
      const [a, b] = st.zone;
      if (cpf >= a && cpf < b) {
        if (this.currentZone !== i) { this.currentZone = i; this.hooks.onZone(i); }
        return;
      }
    }
  }

  dispose() {
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
    window.removeEventListener('blur', this._blur);
  }
}
