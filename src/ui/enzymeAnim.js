import { h, openModal } from './dom.js';
import { renderQuestion } from './quiz.js';

// Enzyme action animation – lock-and-key shown as a SIMPLIFIED MODEL.
// Specificity (choose enzyme), temperature and pH (optimum + denaturation). Illustrative only.
const ENZ = {
  amylase: { name: 'Amylase (a carbohydrase)', sub: 'starch', opt: 7, col: '#c77ad0', site: 'hex' },
  protease: { name: 'Protease (stomach – pepsin)', sub: 'protein', opt: 2, col: '#6fb2ff', site: 'dia' },
  lipase: { name: 'Lipase', sub: 'lipid', opt: 7.5, col: '#e8a060', site: 'tri' }
};
const SUB = {
  starch: { name: 'Starch → sugars (glucose)', shape: 'hex', col: '#e8e2c0', prod: '#ffd37a' },
  protein: { name: 'Protein → amino acids', shape: 'dia', col: '#a9d8ff', prod: '#7fd0ff' },
  lipid: { name: 'Lipid → fatty acids + glycerol', shape: 'tri', col: '#ffe08a', prod: '#f6b04a' }
};
export function activity(enzKey, T, pH, denatured) {
  if (denatured) return 0;
  const e = ENZ[enzKey];
  const tf = Math.pow(2, (T - 37) / 10) / (1 + Math.exp((T - 47) / 3));
  const pf = Math.exp(-((pH - e.opt) ** 2) / (2 * 1.3 ** 2));
  return Math.max(0, Math.min(1.2, tf * pf));
}

export function openEnzymeAnimation(app) {
  if (app.nav?.exitLock) app.nav.exitLock();
  const cv = h('canvas', { width: 640, height: 400, class: 'inv-canvas', role: 'img', 'aria-label': 'Simplified lock-and-key model. One enzyme with an active site shaped to fit one substrate. Matching substrate molecules bind, form an enzyme–substrate complex and are broken into products. Other substrates do not fit.' });
  const st = { enz: 'amylase', T: 37, pH: 7, denat: false, made: 0 };
  const enzSel = h('select', { 'aria-label': 'Enzyme' }, Object.entries(ENZ).map(([k, v]) => h('option', { value: k }, v.name)));
  const tSl = h('input', { type: 'range', min: 0, max: 70, step: 1, value: 37, 'aria-label': 'Temperature in °C' });
  const pSl = h('input', { type: 'range', min: 1, max: 11, step: 0.5, value: 7, 'aria-label': 'pH' });
  const tOut = h('output', {}, '37 °C'), pOut = h('output', {}, 'pH 7'), read = h('p', { class: 'small', role: 'status', 'aria-live': 'polite' });
  const upd = () => {
    st.T = Number(tSl.value); st.pH = Number(pSl.value); tOut.textContent = `${st.T} °C`; pOut.textContent = `pH ${st.pH}`;
    const e = ENZ[st.enz];
    if (st.T >= 55 || Math.abs(st.pH - e.opt) >= 4.5) st.denat = true;
    const a = activity(st.enz, st.T, st.pH, st.denat);
    read.textContent = st.denat ? 'The active site has changed shape (denatured). The substrate no longer fits, so no products form. Use a fresh enzyme to try again.'
      : `Relative activity: ${(a * 100).toFixed(0)}% of maximum. ${st.T < 15 ? 'Low temperature: slow movement, fewer collisions (not denatured).' : ''} ${Math.abs(st.pH - e.opt) > 2 ? 'This pH is far from the optimum.' : ''}`;
  };
  enzSel.onchange = () => { st.enz = enzSel.value; st.denat = false; upd(); };
  tSl.oninput = upd; pSl.oninput = upd;
  const fresh = h('button', { class: 'btn small', onclick: () => { st.denat = false; upd(); } }, 'Fresh enzyme');
  // ---- animation
  const g = cv.getContext('2d'), R = Math.random;
  const mols = []; Object.keys(SUB).forEach(k => { for (let i = 0; i < 7; i++) mols.push({ k, x: 60 + R() * 520, y: 60 + R() * 300, a: R() * 6.3, s: 0 }); });
  const prods = [];
  const enz = { x: 320, y: 200, a: 0, bound: null, t: 0 };
  const shape = (kind, x, y, r, col, rot = 0) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
    const n = kind === 'hex' ? 6 : kind === 'dia' ? 4 : 3;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = '#2b2b22'; g.lineWidth = 1; g.stroke(); g.restore();
  };
  let raf, last = performance.now();
  const reduced = app.settings.get('reducedMotion');
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (app.world?.bioPaused) return;
    const e = ENZ[st.enz], act = activity(st.enz, st.T, st.pH, st.denat);
    const sp = (reduced ? 0.35 : 1) * (14 + st.T * 1.6);
    g.fillStyle = '#0c1720'; g.fillRect(0, 0, 640, 400);
    // enzyme: large body with a notch the shape of its substrate
    enz.a += dt * 0.2; enz.x = 320 + Math.sin(now / 2300) * 30; enz.y = 210 + Math.cos(now / 2900) * 20;
    // substrates
    mols.forEach(m => {
      const S = SUB[m.k];
      if (enz.bound === m) { m.x += (enz.x - m.x) * Math.min(1, dt * 8); m.y += (enz.y - 38 - m.y) * Math.min(1, dt * 8); }
      else {
        m.a += (R() - 0.5) * dt * 5; m.x += Math.cos(m.a) * sp * dt; m.y += Math.sin(m.a) * sp * dt;
        if (m.x < 20 || m.x > 620) m.a = Math.PI - m.a; if (m.y < 30 || m.y > 380) m.a = -m.a;
        m.x = Math.max(20, Math.min(620, m.x)); m.y = Math.max(30, Math.min(380, m.y));
        const d = Math.hypot(m.x - enz.x, m.y - (enz.y - 38));
        if (!enz.bound && d < 26) {
          if (m.k === e.sub && !st.denat && R() < act * 0.9) { enz.bound = m; enz.t = 0; }
          else m.a += Math.PI; // bounces off: wrong shape / denatured
        }
      }
      shape(S.shape, m.x, m.y, 16, S.col);
    });
    const drawEnz = () => {
    g.save(); g.translate(enz.x, enz.y);
    g.beginPath(); g.arc(0, 18, 58, 0, 6.283); g.fillStyle = st.denat ? '#6d6078' : e.col; g.fill();
    g.globalCompositeOperation = 'destination-out';
    if (!st.denat) shape(e.site, 0, -38, 20, '#000'); else { g.beginPath(); g.ellipse(0, -36, 22, 7, 0.5, 0, 6.283); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#0c1720'; g.font = 'bold 13px system-ui'; g.textAlign = 'center'; g.fillText(st.enz, 0, 30); g.textAlign = 'left';
    g.restore();
    g.fillStyle = '#9fe'; g.font = '12px system-ui'; g.fillText('active site', enz.x + 26, enz.y - 54);
    };
    drawEnz(); if (enz.bound) shape(SUB[enz.bound.k].shape, enz.bound.x, enz.bound.y, 16, SUB[enz.bound.k].col);
    if (enz.bound) {
      enz.t += dt;
      g.strokeStyle = '#7fe6dc'; g.setLineDash([4, 4]); g.beginPath(); g.arc(enz.x, enz.y - 10, 82, 0, 6.283); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#7fe6dc'; g.fillText('enzyme–substrate complex', enz.x - 70, enz.y + 96);
      if (enz.t > 0.9) {
        const m = enz.bound; enz.bound = null; st.made++;
        for (let i = 0; i < 3; i++) prods.push({ x: m.x, y: m.y, vx: (R() - 0.5) * 120, vy: -40 - R() * 60, col: SUB[m.k].prod, k: SUB[m.k].shape, life: 4 });
        m.x = R() < 0.5 ? 25 : 615; m.y = 40 + R() * 320;
      }
    }
    for (let i = prods.length - 1; i >= 0; i--) { const p = prods[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; p.vy *= 0.98; p.life -= dt; if (p.life <= 0) { prods.splice(i, 1); continue; } shape(p.k, p.x, p.y, 7, p.col); }
    g.fillStyle = '#d8e6ee'; g.font = '12px system-ui';
    g.fillText(`Products released: ${st.made}`, 12, 20);
    g.fillText('⬡ starch   ◆ protein   ▲ lipid  ·  simplified lock-and-key model, not to scale', 12, 392);
  };
  const legend = h('ul', { class: 'small' }, Object.values(SUB).map(s => h('li', {}, s.name)));
  const body = h('div', { class: 'inv-layout' },
    h('div', { class: 'stage' }, cv, h('div', { class: 'stage-ctrl' }, h('label', {}, 'Enzyme ', enzSel), h('label', {}, 'Temperature ', tSl, ' ', tOut), h('label', {}, 'pH ', pSl, ' ', pOut), fresh), read),
    h('div', { class: 'steps' },
      h('p', { class: 'virtual-note' }, 'MODEL: the lock-and-key idea is a simplified model. Real active sites are flexible and change shape slightly when the substrate binds (beyond GCSE: “induced fit”). Enzymes are not alive – they cannot be “killed”.'),
      h('div', { class: 'step' }, h('h4', {}, 'Try this'), h('ol', { class: 'small' },
        h('li', {}, 'Watch which molecules fit the active site of amylase. Then switch to protease and lipase.'),
        h('li', {}, 'Lower the temperature to 5 °C. Then raise it to 60 °C. What happens to the active site?'),
        h('li', {}, 'Choose protease (from the stomach) and change the pH from 2 to 8.')), legend),
      h('div', { class: 'step' }, h('h4', {}, 'Check'),
        renderQuestion({ id: 'enz_spec', type: 'mcq', ao: 'AO1', marks: 1, prompt: 'Why does amylase break down starch but not protein?',
          options: [{ t: 'Only starch is the right shape to fit amylase’s active site', ok: true, fb: 'Correct – enzymes are specific because of the shape of the active site.' }, { t: 'Protein is too big for any enzyme', ok: false, fb: 'Proteases digest protein.' }, { t: 'Amylase is denatured by protein', ok: false, fb: 'Denaturing is caused by high temperature or extreme pH.' }, { t: 'Amylase only works in the mouth', ok: false, fb: 'Pancreatic amylase works in the small intestine.' }] }, app.store, {}),
        renderQuestion({ id: 'enz_denat', type: 'mcq', ao: 'AO2', marks: 1, prompt: 'At 60 °C the substrate stopped binding. Which explanation is correct?',
          options: [{ t: 'The active site changed shape (denatured), so the substrate no longer fits', ok: true, fb: 'Correct.' }, { t: 'The enzyme died', ok: false, fb: 'Enzymes are proteins, not living organisms.' }, { t: 'The molecules moved too slowly', ok: false, fb: 'At high temperature they move faster.' }, { t: 'The substrate was used up', ok: false, fb: 'Plenty of substrate remained.' }] }, app.store, {}))));
  const m = openModal({ title: 'Enzyme action: specificity, temperature and pH', content: body, wide: true, onClose: () => cancelAnimationFrame(raf) });
  upd(); loop();
  return m;
}
