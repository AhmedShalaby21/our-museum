import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { std, add, bake, canvasTex, rng, heartGeo, glowTex, damp } from './util.js';

const H = 5.2, T = .4, DOOR_W = 3.6, DOOR_H = 3.4;
const THEMES = {
  classic: { hall: '#8e2440', left: '#12606a', right: '#c9762b', trim: '#f6e9df', gold: '#d9a441', dado: .62, wood: ['#b8743f', '#6b3a1c'], rugs: ['#0c3f49', '#7c2f1c', '#5a1029'], pool: .62, plaster: '#efe4d8' },
  // bright modern gallery: warm white walls, pale oak, slim black frames
  gallery: { hall: '#f3eee6', left: '#ece8df', right: '#f1e6dc', trim: '#fbf8f3', gold: '#2a2624', dado: 0, wood: ['#d9b98f', '#a98759'], rugs: ['#d8d0c4', '#dcc6b4', '#cfc6ba'], pool: .1, plaster: '#fffdf9', modern: true },
  // romantic: blush and cream with soft gold
  blush: { hall: '#eccbc4', left: '#e6d3c6', right: '#dfb9b4', trim: '#fffaf4', gold: '#d8b071', dado: .94, wood: ['#cfa87e', '#94694a'], rugs: ['#b98a86', '#a8716f', '#b67b7b'], pool: .2, plaster: '#fff9f2' },
  // cinema: near-black walls, each picture alone in its own warm light
  night: { hall: '#24212b', left: '#1f2630', right: '#2b2226', trim: '#34303c', gold: '#c99b4f', dado: .8, wood: ['#5a4232', '#2c1e16'], rugs: ['#1b2733', '#33201f', '#3a1a24'], pool: .95, plaster: '#e9dccb', dim: true },
};
let COL = { ...THEMES.classic, night: '#0c1030' };
const TITLE = '"Aref Ruqaa", serif', UI = '"Readex Pro", sans-serif';
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// Pictures that stand in until the real photos arrive.
export function placeholder(n, portrait) {
  const w = portrait ? 768 : 1024, h = portrait ? 1024 : 768, R = rng(n * 77 + 5);
  const sky = [['#ff8a5c', '#ffd08a', '#7a2f4f'], ['#2b3a78', '#f07f8f', '#1b2148'], ['#69c3d0', '#fff0c9', '#1f6a72'], ['#e8567a', '#ffc7a6', '#6a1c3d']][n % 4];
  return canvasTex(w, h, g => {
    const gr = g.createLinearGradient(0, 0, 0, h * .7); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,250,230,.92)'; g.beginPath(); g.arc(w * (.25 + R() * .5), h * .36, h * .1, 0, 7); g.fill();
    const hor = h * .66;
    if (n % 3 === 0) {                                             // pyramids
      for (const [x, s] of [[.2, .26], [.5, .36], [.82, .2]]) {
        g.fillStyle = sky[2]; g.beginPath(); g.moveTo(w * x, hor - h * s); g.lineTo(w * x - h * s * .85, hor); g.lineTo(w * x + h * s * .85, hor); g.fill();
        g.fillStyle = 'rgba(255,220,180,.22)'; g.beginPath(); g.moveTo(w * x, hor - h * s); g.lineTo(w * x - h * s * .85, hor); g.lineTo(w * x + h * s * .2, hor); g.fill();
      }
    } else if (n % 3 === 1) {                                      // skyline
      g.fillStyle = sky[2];
      for (let x = 0; x < w;) { const bw = 40 + R() * 70, bh = h * (.08 + R() * .22); g.fillRect(x, hor - bh, bw - 6, bh); x += bw; }
      g.fillRect(w * .68, hor - h * .42, 16, h * .42); g.fillRect(w * .68 - 14, hor - h * .36, 44, 26);
    } else {                                                       // feluccas
      g.fillStyle = sky[2]; g.beginPath(); g.ellipse(w * .5, hor, w * .7, h * .06, 0, Math.PI, 0); g.fill();
    }
    g.fillStyle = sky[2]; g.fillRect(0, hor, w, h);
    g.fillStyle = 'rgba(255,235,205,.28)';
    for (let i = 0; i < 34; i++) { const y = hor + 14 + R() * (h - hor), l = 30 + R() * 130; g.fillRect(R() * w - 40, y, l, 4); }
    if (n % 3 === 2) for (const [x, y, s] of [[.35, .78, 1], [.7, .72, .6]]) {
      g.fillStyle = '#fff6e8'; g.beginPath(); g.moveTo(w * x, h * y - 190 * s); g.quadraticCurveTo(w * x + 110 * s, h * y - 90 * s, w * x + 90 * s, h * y - 14 * s); g.lineTo(w * x - 26 * s, h * y - 14 * s); g.fill();
      g.fillStyle = '#4a1b22'; g.beginPath(); g.moveTo(w * x - 80 * s, h * y - 8 * s); g.lineTo(w * x + 104 * s, h * y - 8 * s); g.lineTo(w * x + 70 * s, h * y + 22 * s); g.lineTo(w * x - 54 * s, h * y + 22 * s); g.fill();
    }
    g.fillStyle = 'rgba(255,250,242,.95)'; g.textAlign = 'center'; g.direction = 'rtl';
    g.font = `600 ${h * .05}px ${UI}`; g.fillText('مكان صورتكم رقم ' + n.toLocaleString('ar-EG'), w / 2, h * .94);
  });
}

function sign(text, w, h, bg, fg, size = .5) {
  return canvasTex(1024, Math.round(1024 * h / w), (g, W, HH) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, HH);
    g.fillStyle = fg; g.font = `700 ${HH * size}px ${TITLE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.fillText(typeof text === 'function' ? text() : text, W / 2, HH * .5, W * .92);
  });
}

export function buildMuseum(scene, cfg, images) {
  COL = { ...THEMES[cfg.theme] || THEMES.classic };
  const solids = [], posts = [], stat = new THREE.Group(), live = [];
  const trim = std(COL.trim, .55), gold = COL.modern ? std(COL.gold, .5, .2) : std(COL.gold, .28, .85), glow = glowTex();
  const wallMat = {}; for (const k of ['hall', 'left', 'right']) wallMat[k] = std(COL[k], .92);
  const dado = {}; for (const k of ['hall', 'left', 'right']) dado[k] = std(new THREE.Color(COL[k]).multiplyScalar(COL.dado || 1), .75);
  const stoneW = std('#c788a8', .9);

  // ---------- walls ----------
  function wall(axis, at, from, to, neg, pos, door) {
    const put = (u0, u1, y0, y1) => {
      const len = u1 - u0, mid = (u0 + u1) / 2, h = y1 - y0;
      for (const [side, m] of [[-1, neg], [1, pos]]) {
        const s = axis === 'x' ? [T / 2, h, len] : [len, h, T / 2], o = side * T / 4;
        add(stat, box(...s), wallMat[m] || stoneW, axis === 'x' ? at + o : mid, y0 + h / 2, axis === 'x' ? mid : at + o, { cast: false });
        if (!wallMat[m]) continue;
        const strip = (y, hh, d, mat) => { const e = side * (T / 2 + d / 2);
          add(stat, axis === 'x' ? box(d, hh, len) : box(len, hh, d), mat, axis === 'x' ? at + e : mid, y, axis === 'x' ? mid : at + e, { cast: false }); };
        if (y0 === 0 && COL.modern) strip(.07, .14, .03, trim); else if (y0 === 0) { strip(.52, 1.04, .02, dado[m]); strip(.13, .26, .06, trim); strip(1.06, .07, .07, trim);
          const n = Math.max(1, Math.round(len / 1.5)), pw = len / n;         // moulded panels
          for (let i = 0; i < n; i++) { const c = u0 + pw * (i + .5), e = side * (T / 2 + .03);
            for (const [du, dy, a, b] of [[0, .9, pw - .3, .025], [0, .38, pw - .3, .025], [-(pw - .3) / 2, .64, .025, .54], [(pw - .3) / 2, .64, .025, .54]])
              add(stat, axis === 'x' ? box(.02, b, a) : box(a, b, .02), trim, axis === 'x' ? at + e : c + du, dy, axis === 'x' ? c + du : at + e, { cast: false }); } }
        if (!COL.modern) { strip(H - .16, .32, .12, trim); strip(H - .38, .05, .05, gold); }
      }
      if (y0 === 0) solids.push(axis === 'x' ? { x0: at - T / 2, x1: at + T / 2, z0: u0, z1: u1 } : { x0: u0, x1: u1, z0: at - T / 2, z1: at + T / 2 });
    };
    if (!door) return put(from, to, 0, H);
    put(from, -DOOR_W / 2, 0, H); put(DOOR_W / 2, to, 0, H); put(-DOOR_W / 2, DOOR_W / 2, DOOR_H, H);
    for (const s of [-1, 1]) {
      const c = s * (DOOR_W / 2 + .1);
      add(stat, axis === 'x' ? box(T + .24, DOOR_H + .1, .3) : box(.3, DOOR_H + .1, T + .24), trim, axis === 'x' ? at : c, DOOR_H / 2, axis === 'x' ? c : at);
      add(stat, axis === 'x' ? box(T + .3, .1, .36) : box(.36, .1, T + .3), gold, axis === 'x' ? at : c, DOOR_H - .15, axis === 'x' ? c : at);
    }
    add(stat, axis === 'x' ? box(T + .32, .34, DOOR_W + .7) : box(DOOR_W + .7, .34, T + .32), trim, axis === 'x' ? at : 0, DOOR_H + .12, axis === 'x' ? 0 : at);
  }
  wall('z', 8, -8, 8, 'hall', 0); wall('z', -8, -8, 8, 0, 'hall', true);
  wall('x', -8, -8, 8, 'left', 'hall', true); wall('x', 8, -8, 8, 'hall', 'right', true);
  wall('x', -22, -7, 7, 0, 'left'); wall('z', -7, -22, -8, 0, 'left'); wall('z', 7, -22, -8, 'left', 0);
  wall('x', 22, -7, 7, 'right', 0); wall('z', -7, 8, 22, 0, 'right'); wall('z', 7, 8, 22, 'right', 0);

  for (const s of [-1, 1]) add(stat, box(.56, H + .06, .56), trim, s * 8, H / 2, -8, { cast: false });

  // ---------- floors, ceilings ----------
  const wood = (a, b) => canvasTex(512, 512, g => {               // herringbone parquet
    const R = rng(9), L = 128, W = 32; g.fillStyle = b; g.fillRect(0, 0, 512, 512);
    const plank = (x, y, w, h) => { const c = new THREE.Color(a).offsetHSL(0, (R() - .5) * .06, (R() - .5) * .075);
      g.fillStyle = '#' + c.getHexString(); g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle = 'rgba(60,20,5,.10)'; for (let k = 0; k < 4; k++) w > h ? g.fillRect(x + 2, y + 4 + R() * (h - 8), w - 4, 1) : g.fillRect(x + 4 + R() * (w - 8), y + 2, 1, h - 4); };
    for (let cy = -4; cy < 20; cy++) for (let cx = -4; cx < 20; cx++) {
      const k = ((cx - cy) % 8 + 8) % 8;
      if (k === 0) plank(cx * W, cy * W, L, W); else if (k === 7) plank(cx * W, cy * W, W, L);
    }
  });
  function floor(x0, x1, z0, z1, tex, rough) {
    const w = x1 - x0, d = z1 - z0, t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 3.2, d / 3.2); t.needsUpdate = true;
    add(scene, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: rough, envMapIntensity: .8 }),
      (x0 + x1) / 2, 0, (z0 + z1) / 2, { r: [-Math.PI / 2, 0, 0], cast: false });
  }
  const oak = wood(...COL.wood);
  floor(-8.2, 8.2, -8.2, 8, oak, .42); floor(-22, -8.2, -7, 7, oak, .42); floor(8.2, 22, -7, 7, oak, .42);
  const ceil = std(COL.dim ? '#1d1a24' : '#fff4ea', .95), beam = std(COL.dim ? '#2c2834' : '#f0dccb', .8);
  for (const [cx, w, d] of [[0, 16, 16], [-15, 14, 14], [15, 14, 14]]) {
    const o = 3.6;                                                 // half size of the skylight
    for (const s of [-1, 1]) {
      add(stat, box(w, .2, d / 2 - o), ceil, cx, H + .1, s * (d / 4 + o / 2), { cast: false });
      add(stat, box(w / 2 - o, .2, o * 2), ceil, cx + s * (w / 4 + o / 2), H + .1, 0, { cast: false });
      add(stat, box(o * 2 + .4, .36, .2), beam, cx, H, s * o, { cast: false }); add(stat, box(.2, .36, o * 2), beam, cx + s * o, H, 0, { cast: false });
    }
    for (const k of [-1.2, 1.2]) { add(stat, box(.09, .12, o * 2), gold, cx + k, H + .08, 0, { cast: false }); add(stat, box(o * 2, .12, .09), gold, cx, H + .08, k, { cast: false }); }
  }
  // rugs
  const rug = (x, z, w, d, a, b) => add(scene, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(512, Math.round(512 * d / w), (g, W, HH) => {
    g.fillStyle = a; g.fillRect(0, 0, W, HH); g.strokeStyle = b; g.lineWidth = 9; g.strokeRect(22, 22, W - 44, HH - 44); g.lineWidth = 3; g.strokeRect(42, 42, W - 84, HH - 84);
    g.fillStyle = b; for (let x0 = 74; x0 < W - 60; x0 += 46) for (let y0 = 74; y0 < HH - 60; y0 += 46) { g.save(); g.translate(x0, y0); g.rotate(Math.PI / 4); g.globalAlpha = .55; g.fillRect(-6, -6, 12, 12); g.restore(); }
  }) }), x, .012, z, { r: [-Math.PI / 2, 0, 0], cast: false });
  rug(-15, 0, 7, 5, COL.rugs[0], '#e9c98a'); rug(15, 0, 7, 5, COL.rugs[1], '#ffe0a8'); rug(0, 5.3, 3.2, 4.4, COL.rugs[2], '#f0c27a'); rug(0, -5.3, 2.6, 4.4, COL.rugs[2], '#f0c27a');

  // ---------- furniture ----------
  function bench(x, z, ry, color) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; b.scale.y = .8; stat.add(b);
    add(b, new RoundedBoxGeometry(2.2, .2, .72, 5, .09), std(color, .95), 0, .47, 0);
    add(b, box(2.05, .07, .58), std('#5b2f17', .5), 0, .35, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(b, new THREE.CylinderGeometry(.035, .024, .34, 12), gold, sx * .9, .17, sz * .22);
    for (let i = -3; i <= 3; i++) add(b, new THREE.SphereGeometry(.018, 8, 6), gold, i * .28, .572, 0, { s: [1, .4, 1] });
    const w = Math.abs(Math.cos(ry)) > .5 ? [1.1, .36] : [.36, 1.1];
    solids.push({ x0: x - w[0], x1: x + w[0], z0: z - w[1], z1: z + w[1], low: true });
  }
  bench(-15, 2.6, 0, '#e2a44a'); bench(15, 2.6, 0, '#2c6e74');
  const leafA = std('#2f7a4a', .7, 0, { side: THREE.DoubleSide }), leafB = std('#4b9a5a', .7, 0, { side: THREE.DoubleSide });
  function plant(x, z, seed, pot = '#f3e2d2') {
    const p = new THREE.Group(), R = rng(seed); p.position.set(x, 0, z); stat.add(p);
    add(p, new THREE.LatheGeometry([[0, 0], [.2, 0], [.27, .1], [.32, .42], [.3, .5], [.26, .5], [.25, .44], [0, .44]].map(a => new THREE.Vector2(...a)), 28), std(pot, .5));
    for (let i = 0; i < 17; i++) {
      const L = .7 + R() * .7, g = new THREE.PlaneGeometry(.2, L, 4, 8), q = g.attributes.position, bend = .25 + R() * .55;
      for (let k = 0; k < q.count; k++) { const u = q.getY(k) / L + .5, wd = Math.sin(Math.PI * Math.min(1, u * .92 + .08)) ** .8;
        const xx = q.getX(k) * wd; q.setXYZ(k, xx, u * L * (1 - bend * .3 * u), bend * L * u * u + Math.abs(xx) * .5); }
      g.computeVertexNormals(); add(p, g, i % 2 ? leafA : leafB, 0, .42, 0, { r: [0, i * 2.4, 0] });
    }
    posts.push({ x, z, r: .34 });
  }
  [[-7, 6.9], [7, 6.9], [-7.1, -7], [7.1, -7], [-21, 6], [-21, -6], [21, 6], [21, -6]].forEach(([x, z], i) => plant(x, z, i + 3, ['#f3e2d2', '#e9b44c', '#d9667b'][i % 3]));

  // engagement rings in the middle of the hall
  const plinth = std(COL.dim ? '#3a3542' : '#fff7ef', .45);
  add(stat, new THREE.CylinderGeometry(1.0, 1.08, .16, 56), plinth, 0, .08, 0); add(stat, new THREE.CylinderGeometry(.8, .86, .75, 56), plinth, 0, .5, 0);
  add(stat, new THREE.TorusGeometry(.83, .025, 10, 64), gold, 0, .86, 0, { r: [Math.PI / 2, 0, 0] });
  posts.push({ x: 0, z: 0, r: 1.12 }); solids.push({ x0: -.6, x1: .6, z0: -.6, z1: .6 });      // the box keeps the camera out of the rings
  const rings = new THREE.Group(); rings.position.y = 1.62; scene.add(rings);
  const ringGold = std('#ffc65c', .16, 1, { envMapIntensity: 1.5 });
  add(rings, new THREE.TorusGeometry(.5, .06, 20, 80), ringGold, -.24, 0, 0, { r: [0, .5, 0] });
  add(rings, new THREE.TorusGeometry(.42, .045, 20, 80), std('#ffe3dc', .14, 1, { envMapIntensity: 1.5 }), .26, -.04, 0, { r: [.25, -.75, 0] });
  const gem = new THREE.Group(); gem.position.set(.26, .5, .1); gem.rotation.x = .25; rings.add(gem);
  const dia = new THREE.MeshPhysicalMaterial({ color: '#eaf8ff', roughness: .03, metalness: .1, envMapIntensity: 2.6, flatShading: true, emissive: '#7fb6d8', emissiveIntensity: .25 });
  add(gem, new THREE.CylinderGeometry(.075, .135, .06, 8), dia, 0, .03, 0); add(gem, new THREE.ConeGeometry(.135, .15, 8), dia, 0, -.075, 0, { r: [Math.PI, 0, 0] });
  const sparkle = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#fff3d8', blending: THREE.AdditiveBlending, depthWrite: false })); sparkle.position.set(.26, .54, .12); rings.add(sparkle);
  live.push((t) => { rings.rotation.y = t * .35; rings.position.y = 1.62 + Math.sin(t * 1.1) * .04; sparkle.scale.setScalar(.35 + .3 * Math.max(0, Math.sin(t * 2.3)) ** 6); });

  // vintage camera (left wing), record player (right wing)
  const pedestal = (x, z) => { add(stat, box(1.15, .12, 1.15), plinth, x, .06, z); add(stat, box(.95, .85, .95), plinth, x, .5, z); add(stat, box(1.06, .07, 1.06), gold, x, .95, z); solids.push({ x0: x - .58, x1: x + .58, z0: z - .58, z1: z + .58, low: true }); };
  pedestal(-15, -1.2); pedestal(15, -1.2);
  const cam = new THREE.Group(); cam.position.set(-15, 1.38, -1.2); scene.add(cam);
  { const lea = std('#3a1d18', .9), met = std('#f1e4d4', .3, .5), blk = std('#17131a', .3);
    add(cam, new RoundedBoxGeometry(.92, .56, .3, 5, .07), lea); add(cam, new RoundedBoxGeometry(.94, .16, .32, 4, .06), met, 0, .24, 0);
    add(cam, new RoundedBoxGeometry(.3, .17, .28, 4, .04), met, 0, .37, 0); add(cam, box(.16, .08, .02), blk, 0, .38, .14);
    add(cam, new THREE.CylinderGeometry(.21, .22, .14, 40), met, 0, -.02, .2, { r: [Math.PI / 2, 0, 0] }); add(cam, new THREE.CylinderGeometry(.17, .19, .16, 40), blk, 0, -.02, .3, { r: [Math.PI / 2, 0, 0] });
    add(cam, new THREE.SphereGeometry(.14, 28, 18), std('#35507a', .05, .6, { envMapIntensity: 2 }), 0, -.02, .345, { s: [1, 1, .35] });
    add(cam, new THREE.CylinderGeometry(.055, .055, .07, 20), gold, .32, .35, 0); add(cam, new THREE.CylinderGeometry(.075, .075, .05, 24), blk, -.32, .34, 0); bake(cam); }
  let facing = false, camYaw = 0; live.push((t, dt) => { camYaw = damp(camYaw, facing ? 0 : Math.sin(t * .4) * .7, 4, dt); cam.rotation.y = camYaw; });
  const vinyl = new THREE.Group(); vinyl.position.set(15, 1.0, -1.2); scene.add(vinyl);
  const disc = new THREE.Group();
  { const wd = std('#7a3d1e', .5), blk = std('#15121a', .25); const st = new THREE.Group(); vinyl.add(st);
    add(st, new RoundedBoxGeometry(.92, .22, .8, 5, .05), wd, 0, .11, 0); add(st, box(.8, .02, .68), std('#f3e2d2', .6), 0, .225, 0);
    const horn = new THREE.LatheGeometry([[.03, 0], [.05, .2], [.1, .4], [.22, .58], [.42, .7], [.45, .7], [.24, .56], [.12, .4]].map(a => new THREE.Vector2(...a)), 40);
    add(st, horn, std(COL.gold, .28, .85, { side: THREE.DoubleSide }), .26, .5, -.26, { r: [.95, 0, .12] }); add(st, new THREE.CylinderGeometry(.03, .03, .34, 14), gold, .28, .38, -.3); bake(st);
    disc.position.set(-.08, .25, .03); vinyl.add(disc); add(disc, new THREE.CylinderGeometry(.29, .29, .015, 48), blk);
    add(disc, new THREE.CylinderGeometry(.1, .1, .02, 32), std('#e0445e', .6)); add(disc, box(.05, .022, .12), std('#fff', .6), .04, 0, 0);
    for (const r of [.15, .2, .25]) add(disc, new THREE.TorusGeometry(r, .003, 4, 48), std('#4a4452', .2), 0, .008, 0, { r: [Math.PI / 2, 0, 0] }); }
  vinyl.rotation.y = .35; live.push(t => { disc.rotation.y = -t * 2; });

  // ---------- pictures ----------
  const W = T / 2 + .012;
  const spots = [
    // hall
    [-3.6, -8 + W, 0], [3.6, -8 + W, 0], [-6.25, -8 + W, 0], [6.25, -8 + W, 0], [5.9, 8 - W, Math.PI], [2.95, 8 - W, Math.PI], [0, 8 - W, Math.PI], [-2.95, 8 - W, Math.PI], [-5.9, 8 - W, Math.PI],
    [-8 + W, 5, Math.PI / 2], [8 - W, 5, -Math.PI / 2],
    // left wing, clockwise from the door
    [-10, 7 - W, Math.PI], [-13.3, 7 - W, Math.PI], [-16.7, 7 - W, Math.PI], [-20, 7 - W, Math.PI], [-22 + W, 4.2, Math.PI / 2], [-22 + W, 0, Math.PI / 2], [-22 + W, -4.2, Math.PI / 2],
    [-20, -7 + W, 0], [-16.7, -7 + W, 0], [-13.3, -7 + W, 0], [-10, -7 + W, 0],
    // right wing, clockwise from the door
    [10, -7 + W, 0], [13.3, -7 + W, 0], [16.7, -7 + W, 0], [20, -7 + W, 0], [22 - W, -4.2, -Math.PI / 2], [22 - W, 0, -Math.PI / 2], [22 - W, 4.2, -Math.PI / 2],
    [20, 7 - W, Math.PI], [16.7, 7 - W, Math.PI], [13.3, 7 - W, Math.PI], [10, 7 - W, Math.PI],
  ];
  const mat = std('#fffaf3', .95), heart = heartGeo(.2, .35);
  const pool = canvasTex(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const r = g.createRadialGradient(128, 90, 0, 128, 118, 128); r.addColorStop(0, '#ffdfae'); r.addColorStop(.45, '#7d5a38'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const poolMat = new THREE.MeshBasicMaterial({ map: pool, blending: THREE.AdditiveBlending, transparent: true, opacity: COL.pool, depthWrite: false });
  const frames = cfg.photos.slice(0, spots.length).map((p, i) => {
    const [x, z, ry] = spots[i], g = new THREE.Group(), fix = new THREE.Group(); g.position.set(x, 2.72, z); g.rotation.y = ry; scene.add(g); g.add(fix);
    const tex = images[i] || placeholder(i + 1, i % 5 === 1 || i % 5 === 3), im = tex.image, asp = im.width / im.height;
    let w = 2.05, h = w / asp; if (h > 1.85) { h = 1.85; w = h * asp; }
    const m = .15, b = .13, fw = w + 2 * m, fh = h + 2 * m;
    add(fix, box(fw, fh, .04), mat, 0, 0, .02, { cast: false });
    for (const s of [-1, 1]) {
      add(fix, new RoundedBoxGeometry(fw + 2 * b, b, .13, 3, .035), gold, 0, s * (fh + b) / 2, .055); add(fix, new RoundedBoxGeometry(b, fh + 2 * b, .13, 3, .035), gold, s * (fw + b) / 2, 0, .055);
      for (const q of [-1, 1]) add(fix, new THREE.SphereGeometry(.1, 16, 12), gold, s * (fw + b) / 2, q * (fh + b) / 2, .1, { s: [1, 1, .5] });
    }
    const top = fh / 2 + b;
    add(fix, new THREE.CylinderGeometry(.045, .045, Math.min(1.1, fw * .5), 16), gold, 0, top + .13, .3, { r: [0, 0, Math.PI / 2] }); add(fix, box(.03, .03, .3), gold, 0, top + .13, .15);
    bake(fix);
    const pic = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    add(g, new THREE.PlaneGeometry(w, h), pic, 0, 0, .046, { cast: false, receive: false });
    add(g, new THREE.PlaneGeometry(fw * 1.9, 4), poolMat, 0, .1, .004, { cast: false, receive: false });
    add(g, new THREE.PlaneGeometry(1.25, .22), new THREE.MeshStandardMaterial({ map: sign(p.title, 1.25, .22, '#e3b65c', '#3a1610', .58), roughness: .4 }), 0, -top - .2, .02, { cast: false });
    const hm = std('#6b4650', .5), hb = add(g, heart, hm, fw / 2 + b, top + .02, .16);
    const f = { i, group: g, p, pic, tex, w, h, fw, fh, seen: false, normal: new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), center: new THREE.Vector3(x, 2.72, z), pop: 0,
      mark(on) { f.seen = on; f.pop = on ? 1 : 0; hm.color.set(on ? '#ff4766' : '#6b4650'); hm.emissive.set(on ? '#d01c40' : '#000'); hm.emissiveIntensity = .7; } };
    live.push((t, dt) => { f.pop = damp(f.pop, 0, 3, dt); hb.scale.setScalar((f.seen ? 1.25 + Math.sin(t * 3 + i) * .07 : 1) + f.pop * 1.2); });
    return f;
  });

  // the line she likes, written on plaster like the café wall
  if (cfg.verse) { const g = new THREE.Group(), w = 3.9, h = 2.75; g.position.set(-8 + W, 2.62, -5); g.rotation.y = Math.PI / 2; scene.add(g);
    add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: .95, map: canvasTex(1560, 1100, (c, X, Y) => { const R = rng(14); c.fillStyle = COL.plaster; c.fillRect(0, 0, X, Y); for (let i = 0; i < 5000; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.22)' : 'rgba(120,95,80,.07)'; c.fillRect(R() * X, R() * Y, 2 + R() * 14, 1 + R() * 3); }
      c.fillStyle = '#17110f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; cfg.verse.forEach((l, i) => { c.font = `${i % 2 ? 400 : 700} ${i % 2 ? 118 : 128}px ${TITLE}`; c.fillText(l, X / 2, Y * (.17 + i * .222), X * .9); }); }) }), 0, 0, .03, { cast: false });
    const f = new THREE.Group(); g.add(f); for (const s of [-1, 1]) { add(f, box(w + .12, .06, .07), gold, 0, s * (h / 2 + .03), .035, { cast: false }); add(f, box(.06, h, .07), gold, s * (w / 2 + .03), 0, .035, { cast: false }); } bake(f); }

  // ---------- door signs and the gate ----------
  const sgn = (text, x, z, ry, bg) => add(scene, new THREE.PlaneGeometry(2.3, .72), new THREE.MeshStandardMaterial({ map: sign(text, 2.3, .72, bg, '#ffe9c4', .56), roughness: .8 }), x, 4.24, z, { r: [0, ry, 0], cast: false });
  sgn(cfg.signs.left, -8 + W, 0, Math.PI / 2, COL.dim ? '#1b1820' : '#0d4a53'); sgn(cfg.signs.right, 8 - W, 0, -Math.PI / 2, COL.dim ? '#1b1820' : '#a3541a');
  sgn(cfg.signs.gate, 0, -8 + W, 0, COL.dim ? '#1b1820' : '#221a4d');
  let count = 0; const need = Math.min(cfg.needed || 99, frames.length);
  const ar = n => n.toLocaleString('ar-EG');
  const plateTex = sign(() => count >= need ? 'الباب اتفتح' : `${ar(count)} من ${ar(need)}`, 1.1, .4, '#fff4e6', '#8e2440', .52);
  const gate = [], gateBox = { x0: -DOOR_W / 2, x1: DOOR_W / 2, z0: -8.12, z1: -7.88 }; solids.push(gateBox);
  const glass = new THREE.MeshStandardMaterial({ color: '#9fb4ff', transparent: true, opacity: .16, roughness: .05, depthWrite: false });
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(), leaf = new THREE.Group(), w = DOOR_W / 2 - .06; piv.position.set(s * (DOOR_W / 2 - .05), 0, -8); scene.add(piv); piv.add(leaf);
    for (const u of [0, .33, .66, 1]) add(leaf, box(u % 1 ? .035 : .09, 3.15, .07), gold, -s * u * w, 1.6, 0);
    for (const y of [.08, 1.05, 2.1, 3.12]) add(leaf, box(w, .08, .07), gold, -s * w / 2, y, 0);
    bake(leaf); add(piv, new THREE.PlaneGeometry(w, 3.1), glass, -s * w / 2, 1.6, 0, { cast: false }); gate.push({ piv, s });
  }
  const lock = new THREE.Group(); lock.position.set(0, 1.6, -7.86); scene.add(lock);
  add(lock, heartGeo(.62, .22), std('#d9294a', .3, .1, { emissive: '#7a0a20', emissiveIntensity: .5 }));
  add(lock, new THREE.PlaneGeometry(1.1, .4), new THREE.MeshBasicMaterial({ map: plateTex }), 0, -.62, .06, { cast: false });
  let open = false, swing = 0;
  live.push((t, dt) => { swing = damp(swing, open ? 1 : 0, 1.6, dt); for (const g of gate) g.piv.rotation.y = g.s * swing * 1.75;
    const k = Math.max(0, 1 - swing * 1.6); lock.scale.setScalar(Math.max(.001, k * (1 + Math.sin(t * 2.6) * .03))); lock.position.y = 1.6 + swing * 2; lock.visible = k > .01; });

  // ---------- terrace ----------
  const tile = canvasTex(512, 512, g => { const R = rng(4); g.fillStyle = '#4b3f6b'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `hsl(${268 + R() * 12},${24 + R() * 6}%,${(i + j) % 2 ? 44 + R() * 4 : 60 + R() * 4}%)`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); } });
  floor(-11, 11, -30, -8.2, tile, .5);
  const stone = std('#cdbfe0', .8); const balls = [];
  function rail(axis, at, a, b) {
    const n = Math.round((b - a) / .5), mid = (a + b) / 2, L = b - a;
    add(stat, axis === 'x' ? box(.34, .12, L + .3) : box(L + .3, .12, .34), stone, axis === 'x' ? at : mid, 1.0, axis === 'x' ? mid : at); add(stat, axis === 'x' ? box(.3, .16, L) : box(L, .16, .3), stone, axis === 'x' ? at : mid, .08, axis === 'x' ? mid : at);
    for (let i = 0; i <= n; i++) { const u = a + L * i / n; balls.push([axis === 'x' ? at : u, axis === 'x' ? u : at]); }
    solids.push(axis === 'x' ? { x0: at - .15, x1: at + .15, z0: a, z1: b, low: true } : { x0: a, x1: b, z0: at - .15, z1: at + .15, low: true });
  }
  rail('x', -11, -30, -8); rail('x', 11, -30, -8); rail('z', -30, -11, 11);
  const bal = new THREE.InstancedMesh(new THREE.LatheGeometry([[.05, 0], [.09, .06], [.06, .16], [.105, .36], [.05, .62], [.09, .74], [.06, .78]].map(a => new THREE.Vector2(...a)), 14), stone, balls.length), M = new THREE.Matrix4();
  balls.forEach(([x, z], i) => bal.setMatrixAt(i, M.makeTranslation(x, .16, z))); bal.castShadow = true; scene.add(bal);
  // string lights
  const poles = [[-10.4, -9], [-10.4, -19], [-10.4, -29.4], [10.4, -9], [10.4, -19], [10.4, -29.4]], bulbs = [];
  poles.forEach(([x, z]) => { add(stat, new THREE.CylinderGeometry(.05, .08, 4.6, 12), gold, x, 2.3, z); posts.push({ x, z, r: .15 }); });
  const wire = std('#2a2140', .9);
  for (const [a, b] of [[0, 4], [3, 1], [1, 5], [4, 2], [0, 1], [1, 2], [3, 4], [4, 5], [2, 5]]) {
    const A = new THREE.Vector3(poles[a][0], 4.55, poles[a][1]), B = new THREE.Vector3(poles[b][0], 4.55, poles[b][1]), C = A.clone().lerp(B, .5); C.y -= 1.6;
    const c = new THREE.QuadraticBezierCurve3(A, C, B); add(stat, new THREE.TubeGeometry(c, 24, .012, 5), wire, 0, 0, 0, { cast: false });
    const n = Math.round(A.distanceTo(B) / 1.1); for (let i = 1; i < n; i++) bulbs.push(c.getPoint(i / n));
  }
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd98f', toneMapped: false }), bulbs.length);
  bulbs.forEach((p, i) => bm.setMatrixAt(i, M.makeTranslation(p.x, p.y - .07, p.z))); scene.add(bm);
  const pts = (arr, size, color, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glow, size, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); scene.add(p); return p; };
  pts(bulbs.flatMap(p => [p.x, p.y - .07, p.z]), .8, '#ffb65c', .55);

  // the year, in light tubes
  const year = new THREE.Group(); year.position.set(0, 1.25, -28.2); scene.add(year);
  const tube = new THREE.MeshStandardMaterial({ color: '#ff5b78', emissive: '#ff2f55', emissiveIntensity: 1.5, roughness: .4 });
  const P = { 0: [[0, 1], [.36, .82], [.42, .5], [.36, .18], [0, 0], [-.36, .18], [-.42, .5], [-.36, .82]], 1: [[-.2, .8], [.05, 1], [.05, .5], [.05, 0]], 2: [[-.38, .74], [-.2, .97], [.12, .99], [.38, .78], [.28, .5], [-.05, .24], [-.4, .02], [0, .01], [.42, .02]],
    3: [[-.36, .85], [0, 1], [.34, .78], [0, .53], [.38, .26], [0, 0], [-.38, .16]], 4: [[.2, 0], [.2, .5], [.2, 1], [-.1, .65], [-.4, .3], [0, .3], [.42, .3]], 5: [[.36, .99], [0, 1], [-.3, .99], [-.34, .56], [.05, .62], [.4, .34], [.05, 0], [-.38, .12]],
    6: [[.3, .95], [-.15, .8], [-.4, .34], [-.05, 0], [.38, .28], [.02, .56], [-.36, .34]], 7: [[-.4, .98], [0, 1], [.38, .98], [.16, .5], [-.08, 0]], 8: [[0, .53], [.34, .77], [0, 1], [-.34, .77], [0, .53], [.4, .26], [0, 0], [-.4, .26]], 9: [[.36, .66], [0, .44], [-.38, .7], [0, 1], [.38, .7], [.3, .3], [-.1, 0]] };
  [...String(cfg.newYear)].forEach((d, i, a) => { const c = new THREE.CatmullRomCurve3(P[d].map(([x, y]) => new THREE.Vector3(x * 1.75, y * 2.7, 0)), d === '0' || d === '8', 'centripetal');
    add(year, new THREE.TubeGeometry(c, 90, .13, 14, d === '0' || d === '8'), tube, (i - (a.length - 1) / 2) * 2.15, 0, 0);
    const e = P[d]; if (d !== '0' && d !== '8') for (const q of [e[0], e.at(-1)]) add(year, new THREE.SphereGeometry(.13, 16, 12), tube, (i - (a.length - 1) / 2) * 2.15 + q[0] * 1.75, q[1] * 2.7, 0); });
  bake(year); add(stat, box(10, 1.1, .9), stone, 0, .55, -28.2); add(stat, box(10.3, .12, 1.1), gold, 0, 1.1, -28.2); solids.push({ x0: -5, x1: 5, z0: -28.7, z1: -27.7, low: true });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ff4767', opacity: .4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(16, 8, 1); halo.position.set(0, 2.6, -28.7); scene.add(halo);
  const midnight = new Date(cfg.newYear, 0, 1).getTime();
  const left = () => { const s = Math.floor((midnight - Date.now()) / 1000); if (s <= 0) return 'كل سنة وإحنا مع بعض';
    const d = Math.floor(s / 86400), p = n => ar(n).padStart(2, '٠'); return `${d ? ar(d) + (d === 1 ? ' يوم و ' : ' أيام و ') : ''}\u2066${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}\u2069`; };
  const clockTex = sign(left, 5.2, .72, '#2a1f52', '#ffe2a6', .6); add(scene, new THREE.PlaneGeometry(5.2, .72), new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false }), 0, .56, -27.735, { cast: false });
  let tick = 0; live.push((t, dt, far) => { if ((tick += dt) > 1 && !far) { tick = 0; clockTex.redraw(); } });

  // letter on a stand
  const letter = new THREE.Group(); letter.position.set(3.1, 0, -22.5); scene.add(letter); posts.push({ x: 3.1, z: -22.5, r: .4 });
  add(letter, new THREE.CylinderGeometry(.3, .36, .08, 28), gold, 0, .04, 0); add(letter, new THREE.CylinderGeometry(.045, .06, 1, 14), gold, 0, .55, 0);
  const env = new THREE.Group(); env.position.set(0, 1.28, 0); letter.add(env); env.rotation.x = -.3;
  add(env, new RoundedBoxGeometry(.72, .48, .05, 4, .02), std('#fff3e6', .8)); 
  { const s = new THREE.Shape(); s.moveTo(-.34, .22); s.lineTo(.34, .22); s.lineTo(0, -.05); add(env, new THREE.ShapeGeometry(s), std('#f3d6c4', .85), 0, 0, .029); }
  add(env, heartGeo(.13, .3), std('#d9294a', .35, 0, { emissive: '#a01030', emissiveIntensity: .5 }), 0, 0, .05);
  const lg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffcf8a', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); lg.scale.setScalar(2.2); lg.position.set(0, 1.3, -.2); letter.add(lg);
  live.push(t => { env.position.y = 1.3 + Math.sin(t * 1.7) * .05; env.rotation.y = Math.sin(t * .8) * .2; });

  // Cairo on the horizon, moon, stars
  const winTex = canvasTex(128, 256, g => { const R = rng(31); g.fillStyle = '#19153a'; g.fillRect(0, 0, 128, 256); for (let y = 8; y < 250; y += 14) for (let x = 8; x < 120; x += 14) if (R() < .32) { g.fillStyle = R() < .5 ? '#ffc870' : '#ff9d7a'; g.fillRect(x, y, 6, 8); } });
  const RR = rng(12), city = new THREE.InstancedMesh(box(1, 1, 1), new THREE.MeshBasicMaterial({ map: winTex, fog: false }), 70);
  for (let i = 0; i < 70; i++) { const a = -Math.PI / 2 + (i / 69 - .5) * 3.6, r = 85 + RR() * 25, h = 7 + RR() * 13; city.setMatrixAt(i, M.compose(new THREE.Vector3(Math.cos(a) * r, h / 2 - 9, -10 + Math.sin(a) * r), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2), new THREE.Vector3(6 + RR() * 6, h, 6))); }
  city.frustumCulled = false; scene.add(city);
  const py = new THREE.MeshBasicMaterial({ color: '#2a2057', fog: false }), py2 = new THREE.MeshBasicMaterial({ color: '#3a2c70', fog: false });
  for (const [x, s] of [[-34, 26], [-8, 32], [19, 20]]) { const c = add(scene, new THREE.ConeGeometry(s, s * 1.0, 4), py2, x, s * .5 - 9, -125, { cast: false }); c.rotation.y = .5; const d = add(scene, new THREE.ConeGeometry(s * 1.002, s, 4, 1, true, 0, Math.PI), py, x, s * .5 - 9, -125, { cast: false }); d.rotation.y = .5; }
  add(scene, new THREE.CylinderGeometry(1.6, 1.2, 40, 10), py2, 48, 10, -105, { cast: false }); add(scene, new THREE.CylinderGeometry(3, 1.8, 5, 12), py2, 48, 28, -105, { cast: false });   // Cairo tower
  const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: canvasTex(8, 512, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h);
    r.addColorStop(0, '#0b0f33'); r.addColorStop(.32, '#1d1a55'); r.addColorStop(.45, '#5a2f78'); r.addColorStop(.51, '#c0567f'); r.addColorStop(.56, '#2a1b48'); r.addColorStop(1, '#130d2a'); g.fillStyle = r; g.fillRect(0, 0, w, h); }) })); scene.add(sky);
  const st = [], SR = rng(8); for (let i = 0; i < 700; i++) { const a = SR() * 6.283, y = .12 + SR() * .88, r = Math.sqrt(1 - y * y); st.push(Math.cos(a) * r * 200, y * 200, Math.sin(a) * r * 200); }
  pts(st, 2.2, '#fff4dd', .95);
  add(scene, new THREE.CircleGeometry(8, 48), new THREE.MeshBasicMaterial({ color: '#fff1d2', fog: false, toneMapped: false }), 62, 72, -150, { cast: false }).lookAt(0, 0, 0);

  bake(stat); scene.add(stat);

  return { solids, posts, frames, faceBench(on) { facing = on; }, letter: new THREE.Vector3(3.1, 1.3, -22.5),
    setCount(n) { count = n; plateTex.redraw(); },
    openGate(now) { if (open) return; open = true; if (now) swing = 1; const i = solids.indexOf(gateBox); if (i >= 0) solids.splice(i, 1);
      for (const s of [-1, 1]) solids.push({ x0: s < 0 ? -1.85 : 1.6, x1: s < 0 ? -1.6 : 1.85, z0: -9.8, z1: -8, low: true }); },
    get isOpen() { return open; },
    update(t, dt, playerZ) { for (const f of live) f(t, dt, playerZ > -7); } };
}
