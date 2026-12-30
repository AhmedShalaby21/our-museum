import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const std = (color, roughness = .8, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export function add(parent, geo, mat, x = 0, y = 0, z = 0, opt = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (opt.r) m.rotation.set(...opt.r);
  if (opt.s) Array.isArray(opt.s) ? m.scale.set(...opt.s) : m.scale.setScalar(opt.s);
  m.castShadow = opt.cast !== false;
  m.receiveShadow = opt.receive !== false;
  parent.add(m);
  return m;
}

// Merge every mesh under a group into one mesh per material: far fewer draw calls.
export function bake(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), sets = new Map();
  group.traverse(o => {
    if (!o.isMesh) return;
    const key = o.material.uuid + o.castShadow + o.receiveShadow;
    if (!sets.has(key)) sets.set(key, { mat: o.material, cast: o.castShadow, rec: o.receiveShadow, geos: [] });
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    g.clearGroups();
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    sets.get(key).geos.push(g);
  });
  group.clear();
  for (const s of sets.values()) {
    const m = new THREE.Mesh(mergeGeometries(s.geos), s.mat);
    m.castShadow = s.cast; m.receiveShadow = s.rec;
    group.add(m);
  }
  return group;
}

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.redraw = () => { draw(g, w, h); t.needsUpdate = true; };
  return t;
}

export function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function heartShape(s = 1) {
  const h = new THREE.Shape();
  h.moveTo(0, -.5 * s);
  h.bezierCurveTo(-.2 * s, -.28 * s, -.56 * s, -.05 * s, -.56 * s, .2 * s);
  h.bezierCurveTo(-.56 * s, .56 * s, -.12 * s, .58 * s, 0, .28 * s);
  h.bezierCurveTo(.12 * s, .58 * s, .56 * s, .56 * s, .56 * s, .2 * s);
  h.bezierCurveTo(.56 * s, -.05 * s, .2 * s, -.28 * s, 0, -.5 * s);
  return h;
}
export const heartGeo = (s, d = .3) => new THREE.ExtrudeGeometry(heartShape(s),
  { depth: d * s, bevelEnabled: true, bevelSize: .07 * s, bevelThickness: .09 * s, bevelSegments: 4, curveSegments: 14 }).center();

export const glowTex = () => canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.clearRect(0, 0, 128, 128); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});

export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function dampAngle(a, b, k, dt) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * (1 - Math.exp(-k * dt));
}
