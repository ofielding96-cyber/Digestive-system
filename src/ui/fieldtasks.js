import * as THREE from 'three';
import { h } from './dom.js';
import { FIELD_TASKS } from '../content/fieldtasks.js';
import { renderQuestion } from './quiz.js';

const _v = new THREE.Vector3(), _d = new THREE.Vector3();
const AIM_PX = 80;
export const fieldTaskDone = (d, t) => !!(d.fieldTasks?.[t.id]?.scene && d.answers[t.q.id]?.done);

// Illustrative models used by the field tasks (NOT real data).
export const proteaseActivity = (pH) => Math.round(100 * Math.exp(-((pH - 2) ** 2) / (2 * 1.25 ** 2)));
export const colonWater = (hours) => Math.round(88 - 20 * (1 - Math.exp(-hours / 14)));

/** tiny SVG line/scatter chart */
function chart({ w = 260, h: hh = 150, xMin, xMax, yMax, xLabel, yLabel, pts, line = false }) {
  const X = (x) => 34 + (x - xMin) / (xMax - xMin) * (w - 44), Y = (y) => hh - 26 - y / yMax * (hh - 40);
  const s = [...pts].sort((a, b) => a[0] - b[0]);
  const ticks = []; for (let x = xMin; x <= xMax; x += (xMax - xMin) / 8) ticks.push(x);
  return `<svg viewBox="0 0 ${w} ${hh}" class="mini-chart" role="img" aria-label="${yLabel} against ${xLabel}: ${s.map(p => `${p[0]} → ${p[1]}`).join(', ') || 'no readings yet'}">
  <line x1="34" y1="${hh - 26}" x2="${w - 8}" y2="${hh - 26}" class="ax"/><line x1="34" y1="${hh - 26}" x2="34" y2="10" class="ax"/>
  ${ticks.map(x => `<text x="${X(x) - 4}" y="${hh - 12}" class="tk">${Math.round(x)}</text>`).join('')}
  <text x="${w / 2 - 10}" y="${hh - 1}" class="tk">${xLabel}</text><text x="2" y="9" class="tk">${yLabel}</text>
  ${line && s.length > 1 ? `<polyline points="${s.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')}" class="ln"/>` : ''}
  ${s.map(p => `<rect x="${X(p[0]) - 3.5}" y="${Y(p[1]) - 3.5}" width="7" height="7" class="pt"/>`).join('')}</svg>`;
}

export class FieldTasks {
  constructor(app) { this.app = app; this.active = []; this.hold = {}; this.include = null; this.onKey = (e) => this.key(e); window.addEventListener('keydown', this.onKey); }
  rec(id) { const d = this.app.store.data; d.fieldTasks = d.fieldTasks || {}; return d.fieldTasks[id] || (d.fieldTasks[id] = {}); }
  forStop(stopId) { return FIELD_TASKS.filter(t => t.stops.includes(stopId) && (!this.include || this.include.has(t.id))); }

  mount(el, stopId) {
    this.active = [];
    if (stopId !== 'oesophagus' && this.app.world.oes.mode === 'manual') this.app.world.setOesophagusManual(false);
    const tasks = this.forStop(stopId);
    if (!tasks.length) return;
    el.append(h('h3', { class: 'ft-head' }, 'Field task'));
    tasks.forEach(t => {
      const r = this.rec(t.id);
      const status = h('p', { class: 'ft-status small', role: 'status', 'aria-live': 'polite' });
      const bar = h('div', { class: 'ft-bar', 'aria-hidden': 'true' }, h('i'));
      const box = h('div', { class: `ft ${fieldTaskDone(this.app.store.data, t) ? 'done' : ''}` },
        h('p', { class: 'ft-title' }, h('strong', {}, t.title), ' ', h('span', { class: 'tag' }, t.ao)),
        h('p', { class: 'small' }, t.how));
      const ui = { t, box, status, bar, extra: h('div', { class: 'ft-extra' }), stopId };
      box.append(ui.extra, status);
      if (t.kind === 'aim') box.append(bar);
      this.build(ui);
      if (r.scene || t.kind === 'none') { r.scene = true; this.showQuestion(ui); }
      el.append(box);
      this.active.push(ui);
      this.refresh(ui);
    });
  }

  build(ui) {
    const { t, extra } = ui, app = this.app, w = app.world, r = this.rec(t.id);
    if (t.kind === 'chew') {
      const table = h('div', { class: 'ft-readings small' });
      const draw = () => {
        const k = w.chew + 1, n = k ** 3, side = 2 / k, sa = 6 * side * side * n;
        table.innerHTML = '';
        table.append(h('table', { class: 'mini' }, h('tbody', {},
          h('tr', {}, h('th', {}, 'Pieces (per cube)'), h('td', {}, String(n))), h('tr', {}, h('th', {}, 'Side of each piece'), h('td', {}, `${side.toFixed(2)} cm`)),
          h('tr', {}, h('th', {}, 'Total volume'), h('td', {}, '8.0 cm³ (unchanged)')), h('tr', {}, h('th', {}, 'Total surface area'), h('td', {}, h('strong', {}, `${sa.toFixed(0)} cm²`))))),
          h('div', { class: 'sa-bar', role: 'img', 'aria-label': `Surface area ${sa} square centimetres` }, h('i', { style: { width: `${sa / 96 * 100}%` } })),
          h('p', { class: 'muted' }, 'Geometric model: a 2 cm cube of bread cut into equal smaller cubes.'));
      };
      const chew = h('button', { class: 'btn small primary', onclick: () => { if (w.chew < 3) { w.setChew(w.chew + 1); app.audio.gurgle?.(); } draw(); if (w.chew >= 3) this.complete(ui); } }, 'Chew');
      const reset = h('button', { class: 'btn small', onclick: () => { w.setChew(0); draw(); } }, 'Reset');
      extra.append(h('div', { class: 'row' }, chew, reset), table); draw();
    }
    if (t.kind === 'peri') {
      ui.btns = [0, 1, 2, 3, 4].map(k => h('button', { class: 'btn small ring', 'aria-label': `Contract muscle ring ${k + 1}`, onclick: () => this.ring(ui, k) }, String(k + 1)));
      ui.start = h('button', { class: 'btn small primary', onclick: () => this.startPeri(ui) }, 'Take control of the muscles');
      ui.diag = h('div', { class: 'peri-diag', 'aria-hidden': 'true' });
      extra.append(ui.start, h('div', { class: 'row ring-row', role: 'group', 'aria-label': 'Muscle rings, nearest first' }, ui.btns), ui.diag);
      ui.btns.forEach(b => b.disabled = true);
    }
    if (t.kind === 'ph') {
      r.readings = r.readings || [];
      const out = h('output', {}, 'pH 2.0');
      const sl = h('input', { type: 'range', min: 1, max: 9, step: 0.5, value: 2, 'aria-label': 'pH of the stomach contents (model)' });
      const meter = h('div', { class: 'small' });
      const graph = h('div', { class: 'ft-graph' });
      const upd = () => { const pH = Number(sl.value); out.textContent = `pH ${pH.toFixed(1)}`; meter.textContent = `Protease activity (model): ${proteaseActivity(pH)}% of maximum`; w.stomachPH = pH; };
      const draw = () => { graph.innerHTML = chart({ xMin: 1, xMax: 9, yMax: 100, xLabel: 'pH', yLabel: 'Activity %', pts: r.readings, line: true }); };
      sl.addEventListener('input', upd);
      const rec = h('button', { class: 'btn small primary', onclick: () => {
        const pH = Number(sl.value);
        if (!r.readings.some(p => p[0] === pH)) r.readings.push([pH, proteaseActivity(pH)]);
        app.store.save(); draw(); this.refresh(ui);
        if (r.readings.length >= 5 && r.readings.some(p => p[0] > 6)) this.complete(ui);
      } }, 'Record reading');
      const clr = h('button', { class: 'btn small', onclick: () => { r.readings = []; draw(); this.refresh(ui); } }, 'Clear');
      extra.append(h('label', { class: 'ft-slider small' }, 'pH ', sl, ' ', out), meter, h('div', { class: 'row' }, rec, clr), graph,
        h('p', { class: 'small muted' }, 'Illustrative model, not real measurements.'));
      upd(); draw();
    }
    if (t.kind === 'bile') {
      const read = h('div', { class: 'ft-readings small' });
      const draw = () => {
        const e = w.bileReleased ? 1 : 0, N = e ? 1000 : 1;
        read.innerHTML = '';
        read.append(h('table', { class: 'mini' }, h('tbody', {},
          h('tr', {}, h('th', {}, 'Droplets (same total volume)'), h('td', {}, e ? '1000 small' : '1 large')),
          h('tr', {}, h('th', {}, 'Total surface area'), h('td', {}, h('strong', {}, `× ${Math.round(Math.cbrt(N))}`), ' (relative)')),
          h('tr', {}, h('th', {}, 'pH in the duodenum'), h('td', {}, e ? '≈ 7–8 (bile + pancreatic juice neutralise the acid)' : '≈ 2–3 (acidic chyme)')),
          h('tr', {}, h('th', {}, 'Lipase activity (model)'), h('td', {}, h('strong', {}, e ? 'High' : 'Low'))))),
          h('p', { class: 'muted' }, 'Splitting one drop into 1000 equal droplets multiplies the surface area by ∛1000 = 10. No lipid molecules are broken by bile.'));
      };
      const btn = h('button', { class: 'btn small primary', onclick: () => { w.releaseBile(); draw(); setTimeout(() => this.complete(ui), 1600); } }, 'Release bile');
      extra.append(btn, read); draw();
      if (w.bileReleased) btn.disabled = true;
      ui.bileBtn = btn;
    }
    if (t.kind === 'villi') {
      r.tried = r.tried || {};
      const st = { villi: true, micro: true, thick: false, blood: true };
      const out = h('div', { class: 'ft-readings small' });
      const rate = () => (st.villi ? 10 : 1) * (st.micro ? 20 : 1) * (st.thick ? 1 / 3 : 1) * (st.blood ? 1 : 0.3);
      const draw = () => {
        const R = rate(), max = 200;
        out.innerHTML = '';
        out.append(h('div', {}, 'Relative absorption rate (illustrative): ', h('strong', {}, R >= 10 ? Math.round(R) : R.toFixed(1))),
          h('div', { class: 'sa-bar', role: 'img', 'aria-label': `Relative absorption rate ${R.toFixed(1)}` }, h('i', { style: { width: `${Math.max(1, Math.log10(1 + R) / Math.log10(1 + max) * 100)}%` } })),
          h('p', { class: 'muted' }, 'Bar uses a logarithmic scale. Factors: villi ×10, microvilli ×20 (surface area); 3-cell-thick wall ÷3 (diffusion distance); poor blood supply ×0.3 (gradient).'));
      };
      const tog = (key, label, on, fn) => {
        const cb = h('input', { type: 'checkbox' }); cb.checked = on;
        cb.addEventListener('change', () => { st[key] = cb.checked; fn && fn(cb.checked); r.tried[key] = true; app.store.save(); draw(); this.refresh(ui); if (['villi', 'micro', 'thick', 'blood'].every(k => r.tried[k])) this.complete(ui); });
        return h('label', { class: 'chk' }, cb, label);
      };
      extra.append(tog('villi', 'Villi', true, (v) => w.setVilli(v)), tog('micro', 'Microvilli', true, (v) => w.setMicrovilli(v)),
        tog('thick', 'Thick epithelium (3 cells)', false), tog('blood', 'Good blood supply', true), out);
      draw();
    }
    if (t.kind === 'water') {
      r.tried = r.tried || {};
      const out = h('output', {}, '12 h');
      const sl = h('input', { type: 'range', min: 2, max: 40, step: 1, value: w.colonHours, 'aria-label': 'Time contents spend in the large intestine (hours)' });
      const gauge = h('div', { class: 'ft-readings small' });
      const draw = () => {
        const hrs = Number(sl.value), pc = colonWater(hrs); w.colonHours = hrs; out.textContent = `${hrs} h`;
        const desc = pc >= 84 ? 'Watery (like diarrhoea)' : pc <= 72 ? 'Hard and dry (like constipation)' : 'Normal, soft but formed';
        gauge.innerHTML = '';
        gauge.append(h('div', {}, 'Water entering: ≈ 88% · Water in faeces: ', h('strong', {}, `≈ ${pc}%`), ` – ${desc}`),
          h('div', { class: 'sa-bar water', role: 'img', 'aria-label': `Water content ${pc} percent` }, h('i', { style: { width: `${pc}%` } })),
          h('p', { class: 'muted' }, 'Simplified model. Most of the water you drink and secrete is absorbed in the SMALL intestine before this point.'));
        if (hrs <= 6) r.tried.fast = true; if (hrs >= 30) r.tried.slow = true;
        app.store.save(); this.refresh(ui);
        if (r.tried.fast && r.tried.slow) this.complete(ui);
      };
      sl.addEventListener('input', draw);
      extra.append(h('label', { class: 'ft-slider small' }, 'Time in large intestine ', sl, ' ', out), gauge); draw();
    }
  }

  // ---- peristalsis task
  startPeri(ui) {
    const app = this.app, w = app.world;
    if (app.currentStopDef()?.id !== 'oesophagus' || app.nav.flight) { ui.status.textContent = 'Go to the oesophagus stop first.'; return; }
    w.setOesophagusManual(true, w.stopPose(app.currentStopDef()).s);
    ui.btns.forEach(b => b.disabled = false); ui.start.textContent = 'Restart';
    ui.status.textContent = 'The bolus is just ahead of ring 1. Contract the ring just BEHIND it.';
    this.drawPeri(ui);
  }
  ring(ui, k) {
    const res = this.app.world.contractBand(k);
    const msg = { ok: `Ring ${k + 1} contracted behind the bolus – it moves forward. Which ring is behind it now?`, done: 'The bolus has reached the stomach!',
      ahead: `Ring ${k + 1} is IN FRONT of the bolus – contracting it blocks the way. Try a ring behind it.`, 'behind-far': `Ring ${k + 1} is too far behind the bolus to push it.` }[res];
    ui.status.textContent = msg;
    this.drawPeri(ui);
    if (res === 'done') { ui.btns.forEach(b => b.disabled = true); setTimeout(() => this.app.world.setOesophagusManual(false), 2500); this.complete(ui); }
  }
  drawPeri(ui) {
    const o = this.app.world.oes; if (!o.bandS.length) return;
    const pos = o.manualIndex; // bolus sits just after ring (pos + 1)
    ui.diag.innerHTML = '';
    ui.diag.append(h('span', { class: 'pe' }, 'throat'));
    for (let k = 0; k < 5; k++) {
      ui.diag.append(h('span', { class: 'pr' + (k < pos ? ' passed' : '') }, String(k + 1)));
      if (k === pos) ui.diag.append(h('span', { class: 'pb' }, '● bolus'));
    }
    ui.diag.append(h('span', { class: 'pe' }, pos >= 5 ? '● stomach' : 'stomach'));
  }
  key(e) {
    if (!/^Digit[1-5]$/.test(e.code)) return;
    const a = document.activeElement; if (a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName)) return;
    const ui = this.active.find(u => u.t.kind === 'peri'); if (!ui || ui.btns[0].disabled) return;
    this.ring(ui, Number(e.code.slice(5)) - 1);
  }

  refresh(ui) {
    const { t } = ui, r = this.rec(t.id);
    let s = ui.status.textContent;
    if (t.kind === 'ph') s = `${(r.readings || []).length} reading(s) recorded. Need at least 5, including one above pH 6.`;
    if (t.kind === 'villi') s = `Changed: ${['villi', 'micro', 'thick', 'blood'].filter(k => r.tried?.[k]).length} of 4 features.`;
    if (t.kind === 'water') s = `Tried fast (≤ 6 h): ${r.tried?.fast ? '✓' : '—'} · slow (≥ 30 h): ${r.tried?.slow ? '✓' : '—'}`;
    if (r.scene && t.kind !== 'none') s = 'Scene step complete – now answer the question.';
    if (fieldTaskDone(this.app.store.data, t)) s = 'Task complete ✓';
    if (ui.status.textContent !== s) ui.status.textContent = s;
  }

  complete(ui) {
    const r = this.rec(ui.t.id);
    if (r.scene) return;
    r.scene = true; this.app.store.save();
    this.refresh(ui); this.showQuestion(ui);
  }
  showQuestion(ui) {
    if (ui.qEl) return;
    ui.qEl = renderQuestion(ui.t.q, this.app.store, { compact: true, onDone: () => { this.refresh(ui); ui.box.classList.add('done'); this.app.store.change('fieldtask'); } });
    ui.box.append(ui.qEl);
  }

  aimedAt(id) {
    const it = this.app.hotspots.items.find(i => i.def.id === id);
    if (!it || !it.los) return false;
    const cam = this.app.camera;
    if (it.pos.distanceTo(cam.position) > 24) return false;
    cam.getWorldDirection(_d);
    if (_v.copy(it.pos).sub(cam.position).dot(_d) <= 0) return false;
    _v.copy(it.pos).project(cam);
    return Math.hypot(_v.x * 0.5 * window.innerWidth, _v.y * 0.5 * window.innerHeight) < AIM_PX;
  }
  setBar(ui, f) { const pct = Math.round(Math.min(1, f) * 100); if (ui._pct !== pct) { ui._pct = pct; ui.bar.firstChild.style.width = pct + '%'; } }

  update(dt) {
    for (const ui of this.active) {
      const { t } = ui, r = this.rec(t.id);
      if (r.scene || t.kind !== 'aim') continue;
      const ok = this.aimedAt(t.target);
      const hold = this.hold[t.id] = ok ? (this.hold[t.id] || 0) + dt : 0;
      this.setBar(ui, hold / t.hold);
      const msg = ok ? 'On target – hold steady…' : 'Not on target yet. Look around (drag, or arrow keys) to centre it.';
      if (ui.status.textContent !== msg) ui.status.textContent = msg;
      if (hold >= t.hold) this.complete(ui);
    }
  }
}
