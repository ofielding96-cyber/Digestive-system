import { h } from './dom.js';
import { STOPS } from '../content/stops.js';

// Schematic route map (SVG). Route vertices carry the route position (cp) they represent, so the
// "you are here" marker can be placed exactly. Accessory organs are drawn dashed and off the route.
const V = [[0, 100, 22], [3.5, 100, 40], [5.6, 100, 52], [11, 102, 108], [12.5, 122, 114], [14, 134, 130], [15.5, 120, 144], [17, 104, 147],
  [18.5, 88, 149], [20, 82, 165], [21.5, 96, 175], [23, 122, 177], [24.5, 132, 193], [26, 104, 199], [27.5, 86, 211], [29, 112, 221],
  [30.5, 98, 235], [31.3, 76, 240], [32.5, 62, 246], [35, 58, 192], [36.5, 66, 166], [38.5, 130, 162], [40, 148, 180], [42, 150, 238],
  [43, 132, 258], [44.5, 110, 268], [46, 106, 282], [47, 106, 292]];
const NS = 'http://www.w3.org/2000/svg';
const S = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text) e.textContent = text; return e; };
function at(cpf) {
  for (let i = 0; i < V.length - 1; i++) if (cpf <= V[i + 1][0]) { const f = Math.max(0, (cpf - V[i][0]) / (V[i + 1][0] - V[i][0])); return [V[i][1] + (V[i + 1][1] - V[i][1]) * f, V[i][2] + (V[i + 1][2] - V[i][2]) * f]; }
  return [V[V.length - 1][1], V[V.length - 1][2]];
}
const REG = [['mouth', 0, 3.5, '#d07a7a'], ['oes', 3.5, 11, '#d48c84'], ['stomach', 11, 17.2, '#d0706a'], ['small', 17.2, 31.3, '#e0a090'], ['large', 31.3, 47, '#c49680']];

export class Minimap {
  constructor(container, world, { onTravel, isUnlocked, isVisited }) {
    this.world = world; this.onTravel = onTravel; this.isUnlocked = isUnlocked; this.isVisited = isVisited;
    const svg = S('svg', { viewBox: '20 10 160 292', class: 'minimap', role: 'img', 'aria-label': 'Schematic map of the route through the digestive system' });
    // accessory organs (dashed, off-route)
    svg.append(S('path', { d: 'M40 118 C60 96 110 98 118 112 C108 126 70 132 44 130 Z', class: 'mm-acc' }));
    svg.append(S('ellipse', { cx: 70, cy: 136, rx: 7, ry: 5, class: 'mm-acc gb' }));
    svg.append(S('path', { d: 'M92 160 C110 156 140 152 156 150 L156 157 C140 160 110 164 92 166 Z', class: 'mm-acc' }));
    svg.append(S('path', { d: 'M70 140 C74 150 80 158 84 162', class: 'mm-duct bile' }));
    svg.append(S('path', { d: 'M110 162 C100 163 90 163 85 163', class: 'mm-duct pan' }));
    [['Liver', 48, 112], ['GB', 56, 146], ['Pancreas', 120, 150]].forEach(([t, x, y]) => svg.append(S('text', { x, y, class: 'mm-acc-t' }, t)));
    REG.forEach(([id, a, b, col]) => {
      const pts = []; for (let c = a; c <= b + 1e-6; c += 0.25) pts.push(at(c).join(','));
      svg.append(S('polyline', { points: pts.join(' '), class: 'mm-route', stroke: col }));
    });
    // villus inset
    svg.append(S('circle', { cx: 160, cy: 222, r: 14, class: 'mm-inset' }));
    svg.append(S('path', { d: 'M152 230 L152 216 Q156 208 160 216 L160 230 M160 230 L160 214 Q164 206 168 214 L168 230', class: 'mm-vil' }));
    svg.append(S('line', { x1: 147, y1: 225, x2: 112, y2: 221, class: 'mm-lead' }));
    this.stopEls = STOPS.map((st, i) => {
      const [x, y] = st.tube === 'vil' ? [160, 222] : at(st.cp);
      const g = S('g', { class: 'mm-stop', tabindex: '0', role: 'button', 'aria-label': `Travel to ${st.name}` });
      g.append(S('circle', { cx: x, cy: y, r: 4.2 }), S('title', {}, st.name));
      const act = () => this.onTravel(i);
      g.addEventListener('click', act); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
      svg.append(g); return g;
    });
    this.marker = S('g', { class: 'mm-here' }); this.marker.append(S('circle', { r: 6.5, class: 'halo' }), S('circle', { r: 3 }));
    svg.append(this.marker);
    container.append(svg, h('div', { class: 'mm-key small' }, h('span', { class: 'k-acc' }, '- - -'), ' accessory organ (not on the route) · ', h('span', { class: 'k-here' }, '◉'), ' you'));
    this.refresh();
  }
  refresh() {
    this.stopEls.forEach((g, i) => {
      g.classList.toggle('locked', !this.isUnlocked(i)); g.classList.toggle('visited', !!this.isVisited(i));
    });
  }
  update(track) {
    let x, y;
    if (track.tube === 'vil') [x, y] = [160, 222];
    else [x, y] = at((track.mainK ?? 0) / this.world.main.sps);
    const tf = `translate(${x.toFixed(1)},${y.toFixed(1)})`;
    if (tf !== this._tf) { this._tf = tf; this.marker.setAttribute('transform', tf); }
  }
}
