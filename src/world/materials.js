import * as THREE from 'three';

// Uniforms shared by every wall so one update per frame drives the movement everywhere.
export const gutUniforms = {
  uTime: { value: 0 }, uAmp: { value: 1 },
  uOesWave: { value: new THREE.Vector2(-999, 0) },           // (arclength, strength) of the travelling contraction
  uBand: { value: [0, 0, 0, 0, 0] }, uBandS: { value: [0, 0, 0, 0, 0] }, // manual contraction bands (field task)
  uChurnS0: { value: 0 }                                     // start of the stomach (for the churning waves)
};
export const MAX_HOLES = 8;

/**
 * Wall material: MeshStandardMaterial patched so that
 *  - the oesophagus contracts with a travelling peristaltic wave (aS / aPeri);
 *  - the stomach wall churns with slow mixing waves;
 *  - the colour is mottled like living tissue, with a soft wet rim (mucus);
 *  - holes can be cut where side ducts and airways open.
 */
export function makeWallMaterial({ map = null, translucent = false, opacity = 0.4, rim = 0xffb0a0, rimStrength = 0.14, roughness = 0.62, holes = [], key = 'wall', bump = 0.5 } = {}) {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true, map, bumpMap: map, bumpScale: bump,
    roughness, metalness: 0.0,
    transparent: translucent, opacity: translucent ? opacity : 1,
    side: translucent ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !translucent
  });
  const hv = []; for (let i = 0; i < MAX_HOLES; i++) { const h = holes[i]; hv.push(h ? new THREE.Vector4(h.c.x, h.c.y, h.c.z, h.r) : new THREE.Vector4(0, 0, 0, 0)); }
  const holeU = { uHoles: { value: hv } };
  const rimU = { uRimColor: { value: new THREE.Color(rim) }, uRim: { value: rimStrength } };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, gutUniforms, holeU, rimU);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aCenter; attribute vec3 aPeri; attribute float aS;
        uniform float uTime; uniform float uAmp; uniform vec2 uOesWave; uniform float uBand[5]; uniform float uBandS[5]; uniform float uChurnS0;
        varying vec3 vWPos;`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
        float oes = 0.0;
        float dw = (aS - uOesWave.x) / 2.2; oes += uOesWave.y * exp(-dw * dw);
        for (int i = 0; i < 5; i++) { float db = (aS - uBandS[i]) / 2.0; oes += uBand[i] * exp(-db * db); }
        float ch = pow(max(0.0, sin(6.2832 * ((aS - uChurnS0) / 16.0 - uTime / 7.0))), 4.0);
        float hs = 0.5 + 0.5 * sin(aS * 0.5 - uTime * 0.25);
        float sc = 1.0 - uAmp * (0.5 * aPeri.x * min(1.0, oes) + 0.07 * aPeri.y * ch + 0.025 * aPeri.z * hs);
        transformed = aCenter + (transformed - aCenter) * sc;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec4 uHoles[${MAX_HOLES}]; uniform vec3 uRimColor; uniform float uRim;
        varying vec3 vWPos;
        float hsh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float vnoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hsh(i), hsh(i + vec3(1,0,0)), f.x), mix(hsh(i + vec3(0,1,0)), hsh(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(hsh(i + vec3(0,0,1)), hsh(i + vec3(1,0,1)), f.x), mix(hsh(i + vec3(0,1,1)), hsh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mottle = 0.6 * vnoise(vWPos * 0.45) + 0.4 * vnoise(vWPos * 1.7);
        diffuseColor.rgb *= 0.86 + 0.22 * mottle;`)
      .replace('void main() {', `void main() {
        for (int i = 0; i < ${MAX_HOLES}; i++) { if (uHoles[i].w > 0.0 && distance(vWPos, uHoles[i].xyz) < uHoles[i].w) discard; }`)
      .replace('#include <opaque_fragment>', `
        float rimF = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
        outgoingLight += uRimColor * rimF * uRim;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => key + (translucent ? '-t' : '-o');
  return mat;
}
