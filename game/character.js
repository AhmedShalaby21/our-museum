import * as THREE from 'three';
import { std, add, bake, damp, rng } from './util.js';
import { buildParts } from './figure.js';

// The two figures of figure.js on a small skeleton.
// A figure's own left hand is on +x (side +1), it faces +z. Hands are placed with inverse kinematics, see couple().
const smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sph = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
// Poses are written for a standard body with these heights; at() carries them over to each figure's own.
const HIP = .77, WAIST = .94, SHO = 1.175, NECK = 1.235, HEADY = 1.443, KNEE = .41, TOP = 1.66;

export function makeCharacter(look) {
  const f = look.outfit !== 'suit', parts = buildParts(look), info = { S: [f ? .162 : .192, .925, 0], up: .185, low: .19, neck: .99, waist: .7, hip: .54, hx: f ? .075 : .088, knee: .305, ank: .06, top: 1.65, head: 1.285 };
  const root = new THREE.Group(), { neck: nk, waist, hip, hx, knee, ank, top } = info, S = V(...info.S), thigh = hip - knee;
  const bone = (p, x, y, z) => { const b = new THREE.Bone(); b.userData.at = V(x, y, z); b.position.set(x, y, z); if (p !== root) b.position.sub(p.userData.at); p.add(b); return b; };
  const ys = [[0, 0], [KNEE, knee], [HIP, hip], [WAIST, waist], [SHO, S.y], [NECK, nk], [HEADY, info.head], [TOP, top], [2.4, top + .74]], mapY = y => { let i = 0; while (i < ys.length - 2 && y > ys[i + 1][0]) i++; const [a, b] = ys[i], [c, d] = ys[i + 1]; return b + (y - a) / (c - a) * (d - b); }, kx = S.x / (f ? .142 : .186), kz = 1.25;
  const body = bone(root, 0, hip, 0), torso = bone(body, 0, waist, 0), neck = bone(torso, 0, nk, 0), L = {};
  for (const s of [1, -1]) { const p = parts.limbs[s], arm = bone(torso, s * S.x, S.y, 0), fore = bone(arm, s * S.x, S.y - info.up, 0), hand = bone(fore, s * S.x, S.y - info.up - info.low, 0), leg = bone(body, s * hx, hip, 0), shin = bone(leg, s * hx, knee, 0), foot = bone(shin, s * hx, ank, 0); arm.add(p.upper); fore.add(p.lower); leg.add(p.th); shin.add(p.sh); L[s] = { arm, fore, hand, leg, shin, foot, up: info.up, low: info.low + .02 }; }
  parts.chest.position.y = -waist; torso.add(parts.chest); parts.head.position.y = info.head - nk; neck.add(parts.head); const open = parts.eyes, shut = parts.shut;
  root.updateMatrixWorld(true);
  if (parts.gown) {                                                    // the skirt follows the legs
    const geo = parts.gown.geo, p = geo.attributes.position, si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), up = smooth(y, waist - .08, waist + .02), k = .92 * smooth(hip - y, -.06, .16) * (1 - up), l = smooth(x, -.1, .1), n = smooth(knee - y, -.06, .1) * .9, w = up > .001 && k < .001 ? [[0, 1 - up], [1, up], [0, 0], [0, 0]] : null; const q = w || (() => { const a = [[0, 1 - k], [2, k * l * (1 - n)], [3, k * l * n], [4, k * (1 - l) * (1 - n)], [5, k * (1 - l) * n]].sort((a, b) => b[1] - a[1]).slice(0, 4), t = a.reduce((s, b) => s + b[1], 0); return a.map(b => [b[0], b[1] / t]); })(); q.forEach((e, j) => { si[i * 4 + j] = e[0]; sw[i * 4 + j] = e[1]; }); }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); const m = new THREE.SkinnedMesh(geo, parts.gown.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); m.bind(new THREE.Skeleton([body, torso, L[1].leg, L[1].shin, L[-1].leg, L[-1].shin]), new THREE.Matrix4());
  }
  root.scale.setScalar(look.height || 1);
  const white = std('#fbf6f0', .8); let flowers = null, ringBox = null;
  if (f) {
    if (look.bouquet) { const b = flowers = new THREE.Group(), pal = ['#ff6f93', '#fff0e6', '#d9305a', '#ff9f86', '#ffb3c6'].map(c => std(c, .7)), gr = std('#4c8a4a', .75), Q = rng(8); b.scale.setScalar(1); torso.add(b);
      add(b, new THREE.CylinderGeometry(.013, .010, .14, 10), gr, 0, -.06, 0); add(b, new THREE.TorusGeometry(.015, .007, 8, 18), white, 0, -.018, 0, { r: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 17; i++) { const y = 1 - i / 16, a = i * 2.4, q = Math.sqrt(1 - y * y * .9), c = V(Math.cos(a) * q * .072, .052 + y * .058, Math.sin(a) * q * .072), m = pal[i % 5], n = c.clone().sub(V(0, .02, 0)).normalize();
        add(b, sph(.0185, 12, 10), m, c.x, c.y, c.z); for (let k = 0; k < 6; k++) { const e = V(Math.cos(k * 1.05 + i), Math.sin(k * 1.05 + i), 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n)), o = c.clone().addScaledVector(e, .0135).addScaledVector(n, .003), me = add(b, sph(1, 10, 7), m, o.x, o.y, o.z, { s: [.015, .015, .0055] }); me.quaternion.setFromUnitVectors(V(0, 0, 1), n.clone().addScaledVector(e, .75).normalize()); } }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(b, sph(1, 10, 6), gr, Math.cos(a) * .078, .024, Math.sin(a) * .078, { r: [0, -a, .55], s: [.034, .004, .015] }); }
      for (const q of [-1, 1]) add(b, new THREE.BoxGeometry(.01, .13, .002), white, q * .013, -.085, .013, { r: [0, 0, q * .13] }); bake(b); }
  } else {
    ringBox = new THREE.Group(); { const g = std('#ffcf6b', .14, 1, { envMapIntensity: 1.6 }); add(ringBox, new THREE.TorusGeometry(.017, .0032, 10, 30), g, 0, 0, 0); add(ringBox, new THREE.OctahedronGeometry(.0085), std('#f2fbff', .03, .1, { emissive: '#a9d8f5', emissiveIntensity: .6, flatShading: true }), 0, .022, 0); } ringBox.visible = false; root.add(ringBox);
  }

  const st = { phase: 0, walk: 0, w: {}, blink: 2, gy: 0, gx: 0, lean: 0, land: 0, air: 0 }, W = (k, on, dt, r = 6) => (st.w[k] = damp(st.w[k] || 0, on ? 1 : 0, r, dt)), tmp = V();
  const rest = f ? .3 : .235, kneelH = thigh + .065, sitH = .57, bend = h => Math.acos(clamp((h - knee) / thigh, -1, 1)), kneelA = bend(kneelH), sitA = 1.32, stride = f ? .62 : 1;
  const api = { root, state: st, look, f, info, bones: { body, torso, neck, head: neck }, L, ringBox, flowers, hx, headAt: V(0, info.head, .02),
    at(b, x, y, z, out) { return out.set(x * kx, mapY(y), z * kz).sub(b.userData.at).applyMatrix4(b.matrixWorld); },
    eyes(out) { return out.copy(api.headAt).sub(neck.userData.at).applyMatrix4(neck.matrixWorld); },
    // o: { air, hug, dance, sit, kneel, look: world point, tilt, shut }
    update(dt, t, speed, o = {}) {
      st.walk = damp(st.walk, Math.min(1, speed / 1.6), 9, dt); const run = smooth(speed, 3, 4.6), was = st.air; st.air = W('air', o.air, dt, 16); if (was > .5 && !o.air) st.land = 1; st.land = damp(st.land, 0, 9, dt);
      const hug = W('hug', o.hug, dt, 5), dn = W('dance', o.dance, dt, 5), sit = W('sit', o.sit, dt, 7), kn = W('kneel', o.kneel, dt, 4.5), low = Math.max(sit, kn), before = Math.sin(st.phase);
      st.phase += dt * (speed > .12 ? 3.4 + speed * (f ? 2.6 : 2.4) : 0); const w = st.walk * (1 - st.air) * (1 - low), Sn = Math.sin(st.phase), C = Math.cos(st.phase), br = Math.sin(t * 1.9 + (f ? 1.3 : 0)), idle = 1 - w;
      const amp = (.4 + .24 * run) * stride * (dn > .5 ? .5 : 1), shift = Math.sin(t * .55 + (f ? 2 : 0)) * idle * (1 - low);
      for (const s of [-1, 1]) { const l = L[s], p = st.phase + (s > 0 ? 0 : Math.PI), sn = Math.sin(p), sw = Math.max(0, Math.cos(p));
        let lx = (-sn * amp + .05) * w - st.air * (s > 0 ? .7 : .2) - st.land * .45, k = (.08 + sw * (.75 + run * .5) * (f ? .75 : 1) + Math.max(0, -sn) * .1) * w + st.air * (s > 0 ? 1.05 : .8) + st.land * .85;
        lx = lerp(lx, -sitA, sit); k = lerp(k, sitA, sit); lx = lerp(lx, s > 0 ? -kneelA : .06, kn); k = lerp(k, s > 0 ? kneelA : 1.5, kn);
        l.leg.rotation.set(lx, 0, s * .012); l.shin.rotation.x = k; l.foot.rotation.x = clamp(-(lx + k), -.5, .6) * (1 - kn) + (sn > .5 ? -.2 : 0) * w + st.air * .4 + kn * (s < 0 ? .85 : 0);
        const q = -sn; l.arm.rotation.set(-q * (.42 + run * .45) * w * (f ? .7 : 1) - st.air * .4 - low * .45, 0, s * (rest + br * .01 + st.air * .6 + run * w * .08)); l.fore.rotation.set(-(.12 + w * .16 + run * w * .9 + low * .7 + Math.max(0, q) * .22 * w), 0, -s * rest * .35); l.hand.rotation.set(0, 0, 0); }
      body.position.y = hip + (Math.abs(C) * .026 - .018) * w * (1 + run * .5) - st.land * .055 - sit * (hip - sitH) - kn * (hip - kneelH); body.position.x = C * .01 * w + shift * .01; body.rotation.set(0, Sn * -.09 * w, C * (f ? .035 : .022) * w + shift * .015);
      torso.rotation.set(.03 * w + run * .12 * w + st.land * .2 + kn * .02 + hug * .05, Sn * .15 * w, -C * (f ? .04 : .028) * w - shift * .025 + (o.tilt || 0) * .45); torso.scale.set(1 + br * .003, 1, 1 + br * .007);
      let gy = Math.sin(t * .37 + (f ? 4 : 0)) * .1 * idle, gx = 0; if (o.look) { tmp.copy(o.look); torso.worldToLocal(tmp); tmp.y -= api.headAt.y - waist; gy = clamp(Math.atan2(tmp.x, tmp.z), -.85, .85); gx = clamp(-Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)), -.35, .35); }
      st.gy = damp(st.gy, gy, 5, dt); st.gx = damp(st.gx, gx, 5, dt); st.lean = damp(st.lean, o.tilt || 0, 5, dt); neck.rotation.set(st.gx * .8 - .02 * w + br * .005, st.gy * .85 - Sn * .09 * w, st.lean * .8 + C * .01 * w);
      st.blink -= dt; shut.visible = hug > .55 || !!o.shut; open.visible = !shut.visible; open.scale.y = damp(open.scale.y, st.blink < .12 && st.blink > 0 ? .12 : 1, 40, dt); if (st.blink < 0) st.blink = 2 + Math.random() * 3.4;
      return w > .3 && before * Math.sin(st.phase) < 0;
    } };
  return api;
}

// ---------- two-bone reach ----------
const a0 = V(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), mx = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ex = V(1, 0, 0);
function reach(c, s, target, k, pole) {
  const { arm, fore } = c.L[s], T = c.bones.torso; if (k < .01) return; T.updateWorldMatrix(true, false); a0.copy(target); T.worldToLocal(a0).sub(arm.position);
  const A = c.L[s].up, B = c.L[s].low, d = clamp(a0.length(), .1, A + B - .004), dir = a0.normalize(); a1.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
  const ca = clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1), sa = Math.sqrt(1 - ca * ca); a2.copy(dir).multiplyScalar(ca).addScaledVector(a1, sa);        // upper arm
  a3.copy(dir).multiplyScalar(d).addScaledVector(a2, -A).normalize(); a4.copy(a3).addScaledVector(a2, -a3.dot(a2)); if (a4.lengthSq() < 1e-6) a4.copy(a1).negate(); a4.normalize(); a1.copy(a2).negate();
  mx.makeBasis(a0.crossVectors(a1, a4), a1, a4); qa.setFromRotationMatrix(mx); arm.quaternion.slerp(qa, k); qb.setFromAxisAngle(ex, -Math.acos(clamp(a2.dot(a3), -1, 1))); fore.quaternion.slerp(qb, k);
}
const p0 = V(), p1 = V(), p2 = V(), mid = V(), acc = new Map(), wts = {}, POSES = ['hold', 'hug', 'dance', 'ring', 'cuddle', 'heart', 'wave'];
// Joins the two figures after both have been posed and placed. m.pose is one of POSES, m.twirl 0..1
function rest(c, s, w, put) { if (w > .01) put(c, s, c.at(c.L[s].leg, s * (c.f ? .085 : .115), HIP - .24, c.f ? .1 : .085, new THREE.Vector3()), w, new THREE.Vector3(s, -.2, -.7)); }
export function couple(him, her, m, dt, t) {
  for (const k of POSES) wts[k] = damp(wts[k] || 0, m.pose === k || (k === 'wave' && m.wave) ? 1 : 0, k === 'hold' ? 8 : 5, dt); acc.clear();
  him.root.updateMatrixWorld(true); her.root.updateMatrixWorld(true);
  const T = c => c.bones.torso, put = (c, s, p, w, pole) => { if (w < .01) return; const key = (c === him ? 'm' : 'f') + s; let e = acc.get(key); if (!e) acc.set(key, e = { c, s, p: V(), pole: V(), w: 0 }); e.p.addScaledVector(p, w); e.pole.addScaledVector(pole, w); e.w += w; };
  // which side is the partner on?
  p0.copy(her.root.position); him.root.worldToLocal(p0); const hs = p0.x > 0 ? 1 : -1; p1.copy(him.root.position); her.root.worldToLocal(p1); const fs = p1.x > 0 ? 1 : -1;
  let w = wts.hold; if (w > .01) { him.at(T(him), hs * .19, SHO, 0, p0); her.at(T(her), fs * .145, SHO, 0, p1); mid.lerpVectors(p0, p1, .5); mid.y = (p0.y + p1.y) / 2 - .35; mid.addScaledVector(p2.set(Math.sin(him.root.rotation.y), 0, Math.cos(him.root.rotation.y)), .03 + Math.sin(him.state.phase) * .07 * him.state.walk);
    put(him, hs, mid, w, p2.set(hs * .5, 0, -1)); put(her, fs, mid, w, p2.set(fs * .5, 0, -1)); }
  w = wts.hug; if (w > .01) { const r = Math.sin(t * 1.6) * .012;
    put(him, 1, her.at(T(her), -.15, 1.1 + r, -.02, p0), w, p2.set(1, -.35, 0)); put(him, -1, her.at(T(her), .13, .99, -.03, p0), w, p2.set(-1, -.45, 0));
    put(her, 1, him.at(T(him), -.2, 1.0, 0, p0), w, p2.set(1, -.5, .1)); put(her, -1, him.at(T(him), .2, .96 - r, 0, p0), w, p2.set(-1, -.5, .1)); }
  w = wts.dance; if (w > .01) { const tw = m.twirl || 0, b = Math.sin(t * 1.83) * .02; him.at(T(him), .36, 1.2 + b, .2, p0); her.at(T(her), -.37, 1.24 + b, .18, p1); mid.lerpVectors(p0, p1, .5); her.at(her.bones.neck, 0, 1.83, .02, p1); him.at(T(him), .1, 1.6, .42, p0); mid.lerp(p1.lerp(p0, .45), tw);
    put(him, 1, mid, w, p2.set(.8, -.8, -.2)); put(her, -1, mid, w, p2.set(-.8, -.8 + tw * 1.4, -.1)); him.at(T(him), -.34, 1.02 - b, .2, p0); her.at(T(her), .35, 1.05 - b, .18, p1); mid.lerpVectors(p0, p1, .5); put(him, -1, mid, w * (1 - tw), p2.set(-.8, -.8, -.2)); put(her, 1, mid, w * (1 - tw), p2.set(.8, -.8, -.1)); }
  w = wts.ring; if (w > .01) { him.at(T(him), .02, 1.17, .4, mid); put(him, 1, mid, w, p2.set(.7, -1, -.2)); her.at(her.bones.body, -.05, .98, .33, p1); mid.lerp(p1, .55); mid.y = Math.max(mid.y, p1.y - .06); put(her, -1, mid, w, p2.set(-1, -.6, -.2)); him.at(T(him), -.045, 1.24, .37, p0); put(him, -1, p0, w, p2.set(-1, -.7, 0)); put(her, 1, her.at(her.bones.neck, .06, 1.3, .3, p1), w, p2.set(1, -.5, 0)); }
  if (him.ringBox) { him.ringBox.visible = wts.ring > .5; if (him.ringBox.visible) { him.at(T(him), -.045, 1.292, .4, p0); him.root.worldToLocal(p0); him.ringBox.position.copy(p0); him.ringBox.rotation.y = t * 2; } }
  w = wts.cuddle; if (w > .01) { put(him, hs, her.at(T(her), fs * .06, 1.1, -.1, p0), w, p2.set(hs * .4, -.2, -1)); rest(her, fs, w, put); }
  w = wts.heart; if (w > .01) { const b = Math.sin(t * 7) * .035; put(him, -hs, him.at(T(him), -hs * (.38 + b), 1.44, .14, p0), w, p2.set(-hs, -.7, -.1)); put(her, -fs, her.at(T(her), -fs * (.33 - b), 1.42, .14, p0), w, p2.set(-fs, -.7, -.1)); him.at(T(him), hs * .19, 1.0, .22, p0); her.at(T(her), fs * .145, 1.0, .22, p1); mid.lerpVectors(p0, p1, .5); put(him, hs, mid, w, p2.set(hs * .3, -1, -.4)); put(her, fs, mid, w, p2.set(fs * .3, -1, -.4)); }
  w = wts.wave; if (w > .01) put(her, -fs, her.at(T(her), -fs * (.33 + Math.sin(t * 8) * .055), 1.47, .12, p0), w, p2.set(-fs, -.7, -.1));
  for (const c of [him, her]) { const n = c === him ? hs : fs, z = c.state.w.sit || 0; rest(c, -n, z * (1 - wts.heart), put); rest(c, n, z * (1 - wts.heart - wts.cuddle), put); }
  const fl = her.flowers; if (fl) { const k = clamp(1 - (wts.hug + wts.dance + wts.ring + wts.heart + wts.wave + wts.cuddle + (her.state.w.sit || 0)) * 1.6 - (m.run ? .6 : 0), 0, 1); her.state.fl = damp(her.state.fl || 0, k, 8, dt); fl.visible = her.state.fl > .25; fl.scale.setScalar(Math.max(.01, her.state.fl)); fl.position.set(-fs * .075, .125, .185); fl.rotation.set(.42, 0, fs * .12); if (fl.visible) { p0.set(-.0, -.045, .0).applyEuler(fl.rotation).add(fl.position); T(her).localToWorld(p0); put(her, -fs, p0, her.state.fl, p2.set(-fs, -.8, -.4)); } }
  const flat = Math.max(wts.hug, wts.dance * .8); for (const [c, S] of [[him, [1, -1]], [her, [1, -1]]]) for (const s of S) { const g = wts.dance > .3 && ((c === him && s === 1) || (c === her && s === -1)) ? 0 : Math.max(flat, c === him && s === hs ? wts.cuddle : 0); c.L[s].hand.rotation.set(-.75 * g, s * 1.5 * g, 0); }
  for (const e of acc.values()) { e.p.divideScalar(e.w); reach(e.c, e.s, e.p, Math.min(1, e.w), e.pole.normalize()); }
}
