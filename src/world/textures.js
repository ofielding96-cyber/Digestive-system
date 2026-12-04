import * as THREE from 'three';
import { rng } from './noise.js';

function canvas(size) { const c = document.createElement('canvas'); c.width = c.height = size; return c; }
function finish(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/**
 * Tileable greyscale mucosa textures (multiplied by the wall colour):
 *  oral       – smooth lining with faint cell outlines
 *  gastric    – a field of tiny gastric pits (openings of the gastric glands)
 *  intestinal – soft velvet speckle (the villus carpet is added as real geometry)
 *  colon      – regular rows of crypt openings, no villi
 * Stylised surfaces, drawn enlarged; not micrographs.
 */
export function makeMucosaTexture(kind = 'oral', size = 512) {
  const c = canvas(size), ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  const rand = rng(kind.length * 17 + 3);
  const pits = [];
  const n = kind === 'gastric' ? 260 : kind === 'colon' ? 180 : kind === 'oral' ? 140 : 400;
  // tileable soft mottling: a sum of integer-frequency waves
  const waves = Array.from({ length: 10 }, () => [1 + Math.floor(rand() * 6), Math.floor(rand() * 7) - 3, rand() * 6.283, 0.4 + rand()]);
  const mottle = (u, v) => waves.reduce((a, w) => a + w[3] * Math.sin(6.2832 * (w[0] * u + w[1] * v) + w[2]), 0) / 4;
  if (kind === 'colon') { const g = Math.round(Math.sqrt(n)); for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) pits.push([(i + 0.5 + (rand() - 0.5) * 0.3) / g, (j + 0.5 + (rand() - 0.5) * 0.3) / g]); }
  else for (let i = 0; i < n; i++) pits.push([rand(), rand()]);
  // bucket grid for nearest-feature lookup
  const G = 16, grid = Array.from({ length: G * G }, () => []);
  pits.forEach((p, i) => grid[Math.floor(p[1] * G) % G * G + Math.floor(p[0] * G) % G].push(p));
  for (let y = 0; y < size; y++) {
    const v = y / size, gj = Math.floor(v * G);
    for (let x = 0; x < size; x++) {
      const u = x / size, gi = Math.floor(u * G);
      let f1 = 9, f2 = 9;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const cell = grid[((gj + dj + G) % G) * G + ((gi + di + G) % G)];
        for (const p of cell) {
          let dx = p[0] - u, dy = p[1] - v; dx -= Math.round(dx); dy -= Math.round(dy);
          const dd = Math.sqrt(dx * dx + dy * dy);
          if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
        }
      }
      let g = 200;
      if (kind === 'gastric') g = 205 - 120 * Math.max(0, 1 - f1 / 0.012) + 25 * Math.min(1, (f2 - f1) / 0.02) - 18;
      else if (kind === 'colon') g = 210 - 110 * Math.max(0, 1 - f1 / 0.016) - 10 * Math.max(0, 1 - f1 / 0.03);
      else if (kind === 'intestinal') g = 185 + 45 * Math.min(1, f1 / 0.02) - 20 * rand();
      else g = 205 + 16 * mottle(u, v) - 14 * Math.max(0, 1 - (f2 - f1) / 0.004);
      g = Math.max(0, Math.min(255, g));
      const o = (y * size + x) * 4; d[o] = g; d[o + 1] = g; d[o + 2] = g; d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finish(c);
}

/** Tongue surface: dense small papillae. */
export function makePapillaTexture(size = 256) {
  const c = canvas(size), ctx = c.getContext('2d');
  ctx.fillStyle = '#c8c8c8'; ctx.fillRect(0, 0, size, size);
  const rand = rng(91);
  for (let i = 0; i < 900; i++) {
    const x = rand() * size, y = rand() * size, r = 1.5 + rand() * 2.5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(150,150,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  return finish(c);
}

/** Columnar epithelium seen from above: tightly packed polygonal cell tops. */
export function makeEpitheliumTexture(size = 512) {
  const c = canvas(size), ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  const rand = rng(55), pts = [], N = 14;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([(i + 0.2 + 0.6 * rand()) / N, (j + 0.2 + 0.6 * rand()) / N]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, ci = Math.floor(u * N), cj = Math.floor(v * N);
    let f1 = 9, f2 = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const p = pts[((cj + dj + N) % N) * N + ((ci + di + N) % N)];
      let dx = p[0] - u, dy = p[1] - v; dx -= Math.round(dx); dy -= Math.round(dy);
      const dd = Math.hypot(dx, dy); if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
    }
    const edge = Math.min(1, (f2 - f1) / 0.01);
    const fuzz = 0.85 + 0.15 * Math.sin(x * 2.1) * Math.sin(y * 2.3); // brush border speckle
    const g = Math.max(0, Math.min(255, (120 + 120 * edge) * fuzz));
    const o = (y * size + x) * 4; d[o] = g; d[o + 1] = g; d[o + 2] = g; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return finish(c);
}

/** Soft round sprite for glows. */
export function makeGlowTexture(size = 64) {
  const c = canvas(size), ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.65)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return finish(c, false);
}
