// Shared "digestive rhythm" clock (replaces the heartbeat clock of Bloodstream Expedition).
// Drives peristaltic waves in the wall shader, stomach churning and the
// manual oesophagus contraction bands used by the peristalsis field task.
export const gut = {
  time: 0,
  amp: 1,          // reduced motion scales this down
  bands: [0, 0, 0, 0, 0], // manual contraction strength 0..1 for the 5 oesophagus bands
  manual: false,   // true while the peristalsis field task controls the oesophagus
  listeners: [],
  on(fn) { this.listeners.push(fn); },
  update(dt) {
    this.time += dt;
    for (let i = 0; i < this.bands.length; i++) this.bands[i] = Math.max(0, this.bands[i] - dt * 0.9);
  },
  /** strength (0..1) of the travelling peristaltic wave at arclength s, for a wavelength and period */
  wave(s, lambda, period) {
    const x = Math.sin(2 * Math.PI * (s / lambda - this.time / period));
    return Math.pow(Math.max(0, x), 8);
  }
};
