import { h } from './dom.js';
import { NUTRIENTS, TRACK } from '../content/tracker.js';

// Nutrient tracker HUD: shows (ILLUSTRATIVE) amounts of each nutrient as large molecules, small digested products, and absorbed.
// Never colour-only: each nutrient has a shape symbol and each state has a pattern and a text value.
export class Tracker {
  constructor(app, el) { this.app = app; this.el = el; this.stop = null; this.open = true; }
  render(stopId) {
    const el = this.el; if (!el) return;
    el.hidden = !this.app.settings.get('showTracker');
    if (stopId === this.stop && el.childNodes.length) return;
    this.stop = stopId;
    const t = TRACK[stopId]; el.innerHTML = '';
    if (!t) return;
    const head = h('div', { class: 'tr-head' }, h('strong', {}, 'Nutrient tracker'), h('span', { class: 'tag' }, 'illustrative'),
      h('button', { class: 'icon-btn', 'aria-expanded': String(this.open), 'aria-label': this.open ? 'Collapse nutrient tracker' : 'Expand nutrient tracker', onclick: () => { this.open = !this.open; this.stop = null; this.render(stopId); } }, this.open ? '–' : '+'));
    el.append(head);
    if (!this.open) return;
    const rows = h('div', { class: 'tr-rows' });
    NUTRIENTS.forEach(n => {
      const v = t[n.id], note = t.note[n.id];
      let bar, label;
      if (n.id === 'fibre') { bar = h('div', { class: 'tr-bar' }, h('i', { class: 'big', style: { width: '100%' } })); label = `Fibre: ${v}`; }
      else if (n.id === 'water') { bar = h('div', { class: 'tr-bar' }, h('i', { class: 'big', style: { width: v[0] + '%' } }), h('i', { class: 'abs', style: { width: v[1] + '%' } })); label = `${v[0]}% in gut, ${v[1]}% absorbed`; }
      else { bar = h('div', { class: 'tr-bar' }, h('i', { class: 'big', style: { width: v[0] + '%' } }), h('i', { class: 'small', style: { width: v[1] + '%' } }), h('i', { class: 'abs', style: { width: v[2] + '%' } })); label = `${v[0]}% large molecules, ${v[1]}% digested products, ${v[2]}% absorbed`; }
      bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', `${n.name}: ${label}`);
      rows.append(h('div', { class: `tr-row ${n.cls}` }, h('span', { class: 'tr-name' }, h('span', { class: 'shape', 'aria-hidden': 'true' }, n.shape), ' ', n.name), bar, h('span', { class: 'tr-note small' }, note)));
    });
    el.append(rows, h('div', { class: 'tr-key small' },
      h('span', {}, h('i', { class: 'sw big' }), 'large molecules / in gut'), h('span', {}, h('i', { class: 'sw small' }), 'digested (small, soluble)'), h('span', {}, h('i', { class: 'sw abs' }), 'absorbed')),
      h('p', { class: 'tr-foot small muted' }, 'Percentages are illustrative, not measurements – real values vary.'));
  }
}
