import * as THREE from 'three';
import { std, add, bake, damp, canvasTex } from './util.js';

const V = (x, y) => new THREE.Vector2(x, y);
const sph = (r, a = 28, b = 20) => new THREE.SphereGeometry(r, a, b);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 16);
const RX = .325, RY = .325, RZ = .305;            // head radii
const faceZ = (x, y) => RZ * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - (y / RY) ** 2));

function buildHead(look) {
  const head = new THREE.Group(), fixed = new THREE.Group(), eyes = new THREE.Group();
  const skin = std(look.skin, .62), hair = std(look.hairColor, .6), dark = std('#1b1210', .25);
  const fem = look.outfit !== 'suit', lip = std(fem ? '#b8324a' : '#8d4a3c', .5), white = new THREE.MeshBasicMaterial({ color: '#fff' });
  const face = look.beard || look.hair === 'crop' ? std('#fff', .62, 0, { map: paintHead(look) }) : skin;
  add(fixed, sph(1, 48, 34), face, 0, 0, 0, { s: [RX, RY, RZ] });
  const hijab = look.hair === 'hijab';
  if (!hijab) for (const s of [-1, 1]) add(fixed, sph(.062), skin, s * .322, -.03, -.01, { s: [.6, 1, .8] });

  // face
  for (const s of [-1, 1]) {
    const x = s * .118, y = -.015, z = faceZ(x, y);
    const e = new THREE.Group(); e.position.set(x, y, z - .004); e.rotation.y = s * .36; eyes.add(e);
    add(e, sph(1), dark, 0, 0, 0, { s: [.036, .05, .016], cast: false });
    add(e, sph(1, 12, 8), white, .012, .02, .013, { s: [.012, .014, .006], cast: false });
    add(e, sph(1, 12, 8), white, -.011, -.018, .013, { s: [.006, .007, .004], cast: false });
    if (fem) {
      add(eyes, new THREE.TorusGeometry(.046, .0065, 8, 16, 2.1), dark, x, y + .012, z + .006, { r: [0, s * .36, .52], cast: false });
      add(eyes, cap(.006, .022), dark, x + s * .05, y + .038, z - .016, { r: [0, 0, -s * .95], cast: false });
    }
    const by = .088, bx = s * .122;
    add(fixed, cap(fem ? .0095 : .0145, .064), hijab ? dark : hair, bx, by, faceZ(bx, by) + .004,
      { r: [0, s * .3, Math.PI / 2 - s * .13], cast: false });
    const cx = s * .185, cy = -.1;
    add(fixed, new THREE.CircleGeometry(.04, 20), std('#ef7d7d', .9, 0, { transparent: true, opacity: .42, depthWrite: false }),
      cx, cy, faceZ(cx, cy) + .005, { r: [.3, s * .68, 0], cast: false, receive: false });
  }
  add(fixed, sph(.022, 14, 10), skin, 0, -.055, faceZ(0, -.055) + .006, { s: [1, .85, .9], cast: false });
  if (look.smile) {                                  // open smile
    const half = (r, k) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.quadraticCurveTo(0, -.012, r, 0); s.bezierCurveTo(r * .85, -r * k, -r * .85, -r * k, -r, 0); return new THREE.ShapeGeometry(s, 20); };
    const y = fem ? -.112 : -.118, z = faceZ(.03, y - .02) + .009;
    add(fixed, half(.058, .98), lip, 0, y + .005, z, { r: [.38, 0, 0], cast: false, receive: false }); add(fixed, half(.047, .78), white, 0, y, z + .0025, { r: [.38, 0, 0], cast: false });
  } else add(fixed, new THREE.TorusGeometry(.052, .0085, 8, 20, Math.PI * .8), lip, 0, -.098, faceZ(0, -.14) + (look.beard ? .02 : .006),
    { r: [.32, 0, Math.PI * 1.1], cast: false });

  if (look.beard) {
  }
  if (look.glasses) {
    const gm = std('#2b2222', .3, .4);
    for (const s of [-1, 1]) {
      add(fixed, new THREE.TorusGeometry(.075, .009, 10, 32), gm, s * .118, -.012, .3, { r: [0, s * .22, 0] });
      add(fixed, cap(.007, .22), gm, s * .27, -.005, .17, { r: [Math.PI / 2, 0, s * -.35] });
    }
    add(fixed, cap(.007, .05), gm, 0, .005, .312, { r: [0, 0, Math.PI / 2] });
  }

  // hair
  const shell = (k, tilt, len = .5) => add(fixed, new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * len), hair, 0, .012, -.012,
    { r: [tilt, 0, 0], s: [RX * k, RY * k, RZ * k] });
  if (look.hair === 'short') {
    shell(1.075, -.5, .52);
    for (let i = 0; i < 8; i++) {
      const u = i / 7 - .5;
      add(fixed, sph(1, 16, 12), hair, u * .5, .185 + .05 * Math.cos(u * 3), .215 - Math.abs(u) * .2,
        { r: [-.5, u * .5, -.45 - u * .7], s: [.07, .1, .085] });
    }
    for (let i = 0; i < 5; i++) add(fixed, sph(1, 14, 10), hair, (i / 4 - .5) * .34, .305, .02, { r: [0, 0, -.5], s: [.085, .06, .13] });
    for (const s of [-1, 1]) add(fixed, sph(1, 14, 10), hair, s * .305, .06, .03, { s: [.035, .1, .075] });
  } else if (look.hair === 'crop') {                   // short sides, wavy volume on top
    shell(1.045, -.56, .49);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
      const u = (c + (r % 2) * .5 - 3.75) / 3.75, x = u * .235 * (1 - r * .04), z = .235 - r * .082 - u * u * .1, y = .012 + RY * Math.sqrt(Math.max(.05, 1 - (x / RX) ** 2 - (z / RZ) ** 2 * .94));
      add(fixed, sph(1, 16, 12), hair, x, y + .012 - (r === 0 ? .012 : 0), z, { r: [-.75 + r * .22, .25 + .35 * Math.sin(c * 1.9 + r), -.35 * u + .3 * Math.cos(c * 2.3 + r * 1.4)], s: [.04, .034, .072] });
    }
  } else if (look.hair === 'curly') {
    shell(1.04, -.5, .52);
    for (let i = 0; i < 90; i++) {
      const y = 1 - (i / 89) * 1.15, a = i * 2.39996, r = Math.sqrt(1 - Math.min(1, y * y));
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z > .25 && y < .52) continue;
      if (Math.abs(x) > .8 && y < .05 && z > -.2) continue;
      add(fixed, sph(.062, 10, 8), hair, x * RX * 1.07, y * RY * 1.07, z * RZ * 1.07);
    }
  } else if (look.hair === 'long' || look.hair === 'bun') {
    shell(1.075, -.55, .54);
    for (const s of [-1, 1]) {            // side-swept fringe
      add(fixed, sph(1, 20, 14), hair, s * .125, .2, .2, { r: [-.5, s * .5, -s * .5], s: [.175, .062, .07] });
      add(fixed, sph(1, 20, 14), hair, s * .262, .1, .115, { r: [-.1, s * .3, s * .22], s: [.05, .165, .075] });
    }
    if (look.hair === 'long') {
      add(fixed, sph(1, 32, 22), hair, 0, -.17, -.15, { s: [.325, .42, .19] });
      add(fixed, sph(1, 24, 18), hair, 0, -.46, -.17, { s: [.25, .2, .13] });
      for (const s of [-1, 1]) {
        add(fixed, sph(1, 18, 16), hair, s * .285, -.18, -.02, { r: [0, 0, s * .06], s: [.07, .27, .11] });
        add(fixed, sph(1, 18, 14), hair, s * .25, -.42, .02, { r: [0, 0, -s * .2], s: [.06, .15, .08] });
      }
      const pin = std('#fff3e2', .25, .1);
      for (let i = 0; i < 4; i++) add(fixed, sph(.019, 12, 8), pin, .262 + i * .014, .19 - i * .04, .16 - i * .012);
    } else {
      add(fixed, sph(.15), hair, 0, .36, -.12, { s: [1.05, .9, 1] });
      add(fixed, new THREE.TorusGeometry(.1, .02, 10, 28), std(look.main, .6), 0, .285, -.1, { r: [Math.PI / 2 - .3, 0, 0] });
    }
  } else if (hijab) {
    const cloth = std(look.hijabColor, look.outfit === 'lace' ? .55 : .85, 0, { side: THREE.DoubleSide });
    if (look.outfit === 'lace') {                      // satin scarf: an oval face opening, soft folds, tucked into the high neck
      const oval = (kx, ky, k, a) => { const x = Math.sin(a) * kx, y = Math.cos(a) * ky + .0, z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); return new THREE.Vector3(x * RX * k, y * RY * k, z * RZ * k); };
      const g = new THREE.SphereGeometry(1, 96, 72), p = g.attributes.position, K = 1.065;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x / .77, y / .83);
        const back = smooth(-z, -.3, .7), fold = 1 + .006 * Math.sin(x * 9 + y * 16) * smooth(-z, -.3, .2); let k = K * fold + back * .06;
        if (z > 0 && q < 1) k = .9;                    // sinks behind the face
        p.setXYZ(i, x * RX * k, y * RY * k, z * RZ * k); }
      g.computeVertexNormals(); add(fixed, g, cloth);
      const ring = (kx, ky, k, r, a0, a1, m) => { const n = 60, pts = []; for (let i = 0; i <= n; i++) pts.push(oval(kx, ky, k, a0 + (a1 - a0) * i / n)); add(fixed, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, r, 10), m || cloth); };
      ring(.75, .8, 1.03, .0135, 0, 6.2832); ring(.735, .785, 1.0, .01, -1.15, 1.15, dark);          // rim, and the dark band at the hairline
      ring(.85, .9, 1.058, .0075, .25, 2.7); ring(.93, .98, 1.06, .007, -2.2, -.5);
      add(fixed, sph(1, 26, 18), cloth, 0, -.19, -.13, { s: [.23, .2, .16] });
      for (let i = 0; i < 4; i++) add(fixed, new THREE.TorusGeometry(.19 - i * .006, .03 - i * .003, 12, 48), cloth, 0, -.31 - i * .024, -.012 + i * .004, { r: [Math.PI / 2 - .2 + i * .09, (i % 2 ? .1 : -.12), 0], s: [1.04, .92, 1] });
      add(fixed, sph(1, 18, 14), cloth, .075, -.415, .168, { r: [.12, 0, .3], s: [.05, .085, .022] }); add(fixed, sph(1, 18, 14), cloth, .045, -.41, .172, { r: [.12, 0, -.1], s: [.035, .095, .02] });
    } else {
    add(fixed, sph(1, 44, 30), cloth, 0, .022, -.085, { s: [RX * 1.12, RY * 1.12, RZ * 1.14] });
    { const pts = [], A = [RX * 1.12, RY * 1.12, RZ * 1.14]; for (let i = 0; i < 64; i++) { const a = i / 64 * 6.2832, d = new THREE.Vector3(Math.sin(a), Math.cos(a), 0); let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2, x = d.x * m * RX, y = d.y * m * RY, zf = RZ * Math.sqrt(Math.max(0, 1 - m * m)), q = 1 - (x / A[0]) ** 2 - ((y - .022) / A[1]) ** 2, zs = -.085 + A[2] * Math.sqrt(Math.max(0, q)); zf > zs ? lo = m : hi = m; } pts.push(new THREE.Vector3(d.x * lo * RX, d.y * lo * RY, RZ * Math.sqrt(1 - lo * lo))); }
      add(fixed, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, .0165, 12, true), cloth); }
    add(fixed, new THREE.TorusGeometry(.19, .042, 14, 48), cloth, 0, -.288, -.012, { r: [Math.PI / 2 - .24, 0, 0], s: [1, .9, 1.1] });
    add(fixed, new THREE.TorusGeometry(.178, .036, 14, 48), cloth, 0, -.336, .0, { r: [Math.PI / 2 + .12, .1, 0], s: [1.03, .92, 1.1] });
    add(fixed, new THREE.LatheGeometry([V(.12, 0), V(.165, -.05), V(.2, -.1), V(.212, -.142), V(.203, -.15)], 48), cloth, 0, -.29, -.004, { s: [1, 1, .82] });
    add(fixed, sph(1, 16, 12), cloth, .085, -.405, .172, { r: [.16, 0, .25], s: [.045, .1, .024] });
    }
  }
  // happy closed eyes
  const shut = new THREE.Group(); for (const s of [-1, 1]) add(shut, new THREE.TorusGeometry(.045, .0085, 8, 24, Math.PI * .84), dark, s * .118, -.035, faceZ(.118, -.015) + .006, { r: [0, s * .36, Math.PI * .08], s: [1, .8, 1], cast: false }); bake(shut); shut.visible = false;
  bake(fixed);
  head.add(fixed, eyes, shut);
  return { head, eyes, shut };
}

// Skin with a soft beard, moustache and faded sides painted on. x right, y up, z forward on the unit sphere.
function paintHead(look) {
  const W = 1024, H = 512, hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, sk = hex(look.skin), bd = hex(look.beardColor || look.hairColor), hr = hex(look.hairColor);
  return canvasTex(W, H, g => { const im = g.createImageData(W, H), d = im.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const ph = i / W * Math.PI * 2, th = j / H * Math.PI, x = -Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th), ax = Math.abs(x), n = Math.random();
      let b = 0;
      if (look.beard) {
        const top = -.56 + .66 * smooth(ax, .4, .93), jaw = smooth(z, -.12, .08) * smooth(top - y, -.012, .018);
        const mo = smooth(z, .5, .7) * (1 - smooth(Math.abs(y + .275 + ax * ax * 1.1) / .046, .88, 1.08)) * (1 - smooth(ax, .2, .225));        // moustache
        b = Math.max(jaw, mo) * (.93 + n * .07);
      }
      let h = 0; if (look.hair === 'crop') h = smooth(-z, -.12, .14) * smooth(y, -.72, -.3) * (.8 + n * .2);
      const k = (j * W + i) * 4; for (let c = 0; c < 3; c++) { let v = sk[c] + (bd[c] - sk[c]) * b; v += (hr[c] - v) * h; d[k + c] = v; } d[k + 3] = 255;
    } g.putImageData(im, 0, 0); });
}
const smooth = THREE.MathUtils.smoothstep;

// Everything stands where it belongs in the figure; character.js hangs it on the skeleton.
export function buildParts(look) {
  const chest = new THREE.Group(); let gown = null;
  const skin = std(look.skin, .62), main = std(look.main, .78, 0, { side: THREE.DoubleSide }), accent = std(look.accent, .6),
    shoe = std(look.shoes, .35), white = std('#fbf6f0', .8);
  const dress = look.outfit !== 'suit', lace = look.outfit === 'lace', modest = look.hair === 'hijab';
  if (lace) { main.map = canvasTex(256, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#e3d0ba'; g.lineWidth = 3;
    for (let i = 0; i < 16; i++) { const x = 32 + (i % 4) * 64 + (i >> 2) % 2 * 32, y = 32 + (i >> 2) * 64; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; g.beginPath(); g.ellipse((x + Math.cos(a) * 13) % 256, y + Math.sin(a) * 13, 10, 5, a, 0, 7); g.stroke(); } g.beginPath(); g.arc(x % 256, y, 4, 0, 7); g.stroke(); } }, [6, 7]); }

  add(chest, cap(.062, .08), skin, 0, .97, 0);
  if (dress) {
    const hem = modest ? .1 : .3;
    const g = lace ? new THREE.LatheGeometry([V(.07, 1.03), V(.078, 1.0), V(.13, .975), V(.162, .93), V(.166, .87), V(.134, .76), V(.142, .7), V(.182, .58), V(.19, .48), V(.2, .32), V(.232, .16), V(.285, .035), V(.26, .04), V(.17, .5)], 72) : new THREE.LatheGeometry([V(.05, .99), V(.12, .985), V(.158, .94), V(.165, .88), V(.128, .76), V(.135, .725),
      V(.2, .64), V(.262, .5), V(.3, hem + .1), V(.318, hem), V(.29, hem + .012), V(.2, .55)], 72);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), k = THREE.MathUtils.clamp(lace ? (.45 - y) / .45 : (.72 - y) / .4, 0, 1), a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 + k * .055 * Math.sin(a * 11);
      p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f * (y > .72 ? .8 : .9) - (lace && p.getZ(i) < 0 ? k * k * .1 : 0));
    }
    if (lace) { const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) * .95); }
    g.computeVertexNormals();
    gown = { geo: g, mat: main };
    if (lace) { const pearl = std('#fffdf6', .2, .15); for (let i = 0; i < 5; i++) add(chest, sph(.0085, 8, 6), pearl, (i - 2) * .021, 1.0 - (i % 2) * .012, .068 - Math.abs(i - 2) * .006); }
    add(chest, new THREE.TorusGeometry(lace ? .139 : .133, lace ? .011 : .017, 10, 40), accent, 0, .745, 0, { r: [Math.PI / 2, 0, 0], s: [1, .82, 1] });
    if (!lace) for (const s of [-1, 1]) add(chest, sph(1, 14, 10), accent, s * .035, .745, .118, { r: [0, 0, s * .4], s: [.036, .023, .014] });
    if (!modest) for (let i = 0; i < 11; i++) { const a = (i / 10 - .5) * 2.1; add(chest, sph(.0105, 8, 6), white, Math.sin(a) * .082, .985 - Math.cos(a) * .022, Math.cos(a) * .082); }
  } else {
    const jacket = [V(.0, .5), V(.165, .5), V(.178, .56), V(.17, .7), V(.196, .86), V(.178, .945), V(.1, .995), V(.06, 1)];
    add(chest, new THREE.LatheGeometry(jacket, 44), main, 0, 0, 0, { s: [1, 1, .78] });
    const shirt = [V(.172, .7), V(.2, .86), V(.182, .945), V(.104, .998)];
    const g = new THREE.LatheGeometry(shirt, 14, -.42, .84), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.clamp((p.getY(i) - .7) / .28, 0, 1); p.setX(i, p.getX(i) * k); }
    add(chest, g, white, 0, 0, .003, { s: [1, 1, .79] });
    for (const s of [-1, 1]) {
      if (look.tie === 'long') add(chest, new THREE.BoxGeometry(.05, .03, .02), white, s * .038, .968, .088, { r: [.3, s * .5, -s * .55] });
      else add(chest, new THREE.ConeGeometry(.034, .062, 14), accent, s * .034, .962, .115, { r: [0, 0, s * Math.PI / 2] });
      add(chest, new THREE.BoxGeometry(.045, .2, .014), std('#141b2e', .5), s * .062, .84, .148, { r: [-.06, s * .35, -s * .26] });
    }
    if (look.tie === 'long') { add(chest, new THREE.CylinderGeometry(.023, .015, .034, 4), accent, 0, .948, .134, { r: [.12, Math.PI / 4, 0] });
      add(chest, new THREE.CylinderGeometry(.018, .034, .235, 4), accent, 0, .825, .156, { r: [-.07, Math.PI / 4, 0], s: [1, 1, .55] }); }
    else add(chest, sph(.016, 12, 8), accent, 0, .962, .125);
    for (const y of [.66, .6]) add(chest, sph(.011, 10, 8), std('#c9a35a', .3, .8), 0, y, .137);
    add(chest, new THREE.BoxGeometry(.055, .024, .012), white, .1, .86, .135, { r: [0, .5, .1] });
  }
  bake(chest);

  const { head, eyes, shut } = buildHead(look);

  const limbs = {};
  for (const s of [-1, 1]) {
    const upper = new THREE.Group(), lower = new THREE.Group(), th = new THREE.Group(), sh = new THREE.Group(), sleeve = dress && !modest ? skin : main, cloth = dress ? skin : std(look.main, .8);
    add(upper, cap(dress ? .043 : .056, .15), sleeve, 0, -.085, 0); if (dress) add(upper, sph(1, 18, 14), main, 0, -.02, 0, { s: [.074, .078, .078] });
    add(lower, cap(dress ? .038 : .05, .13), sleeve, 0, -.075, 0); if (!dress || modest) add(lower, new THREE.CylinderGeometry(dress ? .038 : .049, dress ? .038 : .049, .02, 16), white, 0, -.15, 0);
    add(lower, sph(1, 18, 14), skin, 0, -.19, .004, { s: [.048, .056, .046] }); add(lower, sph(1, 10, 8), skin, -s * .012, -.175, .045, { s: [.018, .03, .018] });
    if (s < 0) add(lower, new THREE.TorusGeometry(.016, .0035, 8, 20), std('#ffd27a', .2, 1), 0, -.232, .004, { r: [Math.PI / 2, 0, 0] });
    add(th, cap(dress ? .056 : .08, .17), cloth, 0, -.11, 0); add(sh, cap(dress ? .046 : .069, .14), cloth, 0, -.1, 0);
    add(sh, sph(1, 22, 14), shoe, 0, -.262, .04, { s: [.066, .05, .115] }); add(sh, new THREE.BoxGeometry(.1, .022, .17), std('#1a100c', .7), 0, -.294, .035);
    for (const g of [upper, lower, th, sh]) bake(g); limbs[s] = { upper, lower, th, sh };
  }
  return { chest, gown, head, eyes, shut, limbs };
}
