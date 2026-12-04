import * as THREE from 'three';
import { World } from '../../src/world/world.js';
import { STOPS } from '../../src/content/stops.js';
const q = new URLSearchParams(location.search).get('q') || 'high';
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c') });
renderer.setSize(960, 600, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(70, 960 / 600, 0.03, 260); scene.add(camera);
const world = new World(scene, camera, q);
window.errors = [];
world.build((p, m) => {}).then(() => {
  const track = {};
  window.shot = (i, t = 2, extra = {}) => {
    const pose = world.stopPose(STOPS[i]);
    camera.position.copy(pose.pos); camera.lookAt(pose.pos.clone().add(pose.look));
    if (extra.yaw) camera.rotateY(extra.yaw);
    if (extra.pitch) camera.rotateX(extra.pitch);
    world.locate(camera.position, track);
    for (let k = 0; k < t * 30; k++) world.update(1 / 30, k / 30, camera.position, track, { showMolecules: true });
    renderer.render(scene, camera);
    return { region: world.regionName(track), inMain: track.inMain, inVil: track.inVil, calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
  };
  window.ready = true;
}).catch(e => { window.errors.push(String(e.stack || e)); });
window.census = () => {
  const out = [];
  world.root.traverse(o => {
    if (!o.isMesh && !o.isPoints) return;
    const g = o.geometry; const idx = g.index ? g.index.count : g.attributes.position.count;
    const n = (o.isInstancedMesh ? o.count : 1) * idx / 3;
    out.push([o.type, Math.round(n), o.material?.userData?.key || o.material?.type, o.isInstancedMesh ? o.count : 1]);
  });
  return out.sort((a, b) => b[1] - a[1]).slice(0, 25);
};
window.dbg = (i) => { const pose = world.stopPose(STOPS[i]); const t = {}; world.locate(pose.pos, t); const n = world.main.nearest(pose.pos, -1); return { t, n: { ...n, center: null }, s: pose.s }; };
