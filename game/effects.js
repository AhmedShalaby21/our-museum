import * as THREE from 'three';
import { glowTex, heartGeo } from './util.js';

// Rockets that climb with a tail of sparks, then open as a ball, a heart or a willow
export function makeFireworks(scene) {
  const B = 14, N = 190, pos = new Float32Array(B * N * 3), col = new Float32Array(B * N * 3), vel = new Float32Array(B * N * 3), UP = 1.05;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex(), size: 1.55, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  p.frustumCulled = false; p.visible = false; scene.add(p);
  const bursts = Array.from({ length: B }, () => ({ life: 9, open: true, base: new THREE.Color(), alt: new THREE.Color(), at: new THREE.Vector3(), from: new THREE.Vector3(), q: 0, kind: 0 })), pal = ['#ff4d6d', '#ffc65c', '#7fd8ff', '#ff8ad0', '#fff1cf', '#8cf0b0', '#c79bff'];
  let wait = 0, next = 0;
  function fire(yaw) {
    const b = bursts[next++ % B], free = yaw == null, q = free ? (Math.random() - .5) * 1.1 : yaw + (Math.random() - .5) * .8, R = 60 + Math.random() * 16;
    b.life = -UP; b.open = false; b.q = q; b.kind = Math.random() < .3 ? 1 : Math.random() < .3 ? 2 : 0; b.base.set(pal[next * 3 % pal.length]); b.alt.set(pal[(next * 5 + 2) % pal.length]);
    b.at.set(-Math.sin(q) * R, (free ? 15 : 20) + Math.random() * 16, -17 - Math.cos(q) * R); b.from.set(b.at.x + (Math.random() - .5) * 7, -4, b.at.z);
  }
  function burst(b, k) { b.open = true; const sp = 9 + Math.random() * 5;
    for (let i = 0; i < N; i++) { const o = (k * N + i) * 3; pos[o] = b.at.x; pos[o + 1] = b.at.y; pos[o + 2] = b.at.z;
      if (b.kind === 1) { const a = i / N * Math.PI * 2, hx = 12 * Math.sin(a) ** 3; vel[o] = Math.cos(b.q) * hx; vel[o + 1] = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * .75; vel[o + 2] = -Math.sin(b.q) * hx; }
      else { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), v = sp * (b.kind === 2 ? .8 + Math.random() * .2 : i % 3 ? 1 : .5); vel[o] = Math.cos(a) * r * v; vel[o + 1] = u * v + (b.kind === 2 ? 2 : 0); vel[o + 2] = Math.sin(a) * r * v; } } }
  return { fire, update(dt, on, onFire, yaw, party) {
    p.visible = on; if (!on) return;
    if ((wait -= dt) < 0) { wait = (.4 + Math.random() * .8) * (party ? .42 : 1); fire(yaw); if (party && Math.random() < .35) fire(yaw); }
    const drag = Math.exp(-1.1 * dt);
    for (let k = 0; k < B; k++) { const b = bursts[k]; b.life += dt;
      if (b.life < 0) { const u = 1 + b.life / UP;                 // climbing
        for (let i = 0; i < N; i++) { const o = (k * N + i) * 3, lag = i / 60 * .22, w = Math.max(0, u - lag), e = 1 - (1 - w) ** 2, j = lag * 3.2, f = i < 60 ? (1 - i / 60) * (Math.random() * .3 + .12) : 0; pos[o] = b.from.x + (b.at.x - b.from.x) * e + (Math.random() - .5) * j; pos[o + 1] = b.from.y + (b.at.y - b.from.y) * e - lag * 2; pos[o + 2] = b.from.z; col[o] = f; col[o + 1] = f * .72; col[o + 2] = f * .35; } continue; }
      if (!b.open) { burst(b, k); onFire?.(); }
      const span = b.kind === 2 ? 3.4 : 2.6, f = Math.max(0, 1 - b.life / span); if (!f) { for (let i = k * N * 3; i < (k + 1) * N * 3; i++) col[i] = 0; continue; }
      for (let i = 0; i < N; i++) { const o = (k * N + i) * 3; for (let a = 0; a < 3; a++) { vel[o + a] *= drag; pos[o + a] += vel[o + a] * dt; } vel[o + 1] -= (b.kind === 2 ? 3.2 : 1.5) * dt;
        const c = b.kind === 0 && i % 3 === 0 ? b.alt : b.base, tw = f * (b.life > 1.1 ? .4 + Math.random() * .95 : 1.15) + (b.life < .09 ? 1.5 : 0); col[o] = c.r * tw; col[o + 1] = c.g * tw; col[o + 2] = c.b * tw; } }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  } };
}
// spark fountains along the terrace rail
export function makeFountains(scene, places) {
  const N = 90, T = places.length * N, pos = new Float32Array(T * 3), col = new Float32Array(T * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tex = glowTex(), p = new THREE.Points(g, new THREE.PointsMaterial({ map: tex, size: .15, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); p.frustumCulled = false; scene.add(p);
  const s = Array.from({ length: T }, () => ({ l: Math.random(), a: Math.random() * 6.283, r: Math.random(), v: 3.6 + Math.random() * 1.8, d: .75 + Math.random() * .5 })), glows = places.map(([x, z]) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ff6a4d', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); h.position.set(x, 1.5, z); scene.add(h); return h; });
  return { update(dt, on) { p.visible = on; glows.forEach(h => { h.visible = on; h.scale.setScalar(2.1 + Math.random() * .5); }); if (!on) return;
    s.forEach((q, i) => { q.l += dt / q.d; if (q.l > 1) { q.l -= 1; q.a = Math.random() * 6.283; q.r = Math.random(); } const [x, z] = places[i / N | 0], t = q.l * q.d, o = i * 3, f = (1 - q.l) * (.6 + Math.random() * .7); pos[o] = x + Math.cos(q.a) * q.r * t * 1.1; pos[o + 1] = 1.08 + q.v * t - 4.9 * t * t; pos[o + 2] = z + Math.sin(q.a) * q.r * t * 1.1; col[o] = f; col[o + 1] = f * (.75 - q.l * .45); col[o + 2] = f * (.45 - q.l * .4); });
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } };
}

// small 3D hearts that float up, and petals that fall on the terrace
export function makeHearts(scene) {
  const N = 40, m = new THREE.InstancedMesh(heartGeo(.13, .35), new THREE.MeshStandardMaterial({ color: '#ff4766', emissive: '#c0183a', emissiveIntensity: .6, roughness: .4 }), N);
  m.frustumCulled = false; scene.add(m);
  const a = Array.from({ length: N }, () => ({ life: 9, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0 })), o = new THREE.Object3D(); let n = 0;
  return { burst(p, c = 12, spread = .5) { for (let i = 0; i < c; i++) { const h = a[n++ % N]; h.life = -i * .05; h.p.set(p.x + (Math.random() - .5) * spread, p.y, p.z + (Math.random() - .5) * spread); h.v.set((Math.random() - .5) * .8, .8 + Math.random() * .8, (Math.random() - .5) * .8); h.r = Math.random() * 6; } },
    update(dt) { a.forEach((h, i) => { h.life += dt; const k = h.life < 0 || h.life > 2.2 ? 0 : Math.min(1, h.life * 5) * Math.min(1, (2.2 - h.life) * 1.6);
      if (k) h.p.addScaledVector(h.v, dt); o.position.copy(h.p); o.rotation.y = h.r + h.life * 2; o.scale.setScalar(k || 1e-4); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } };
}
export function makePetals(scene) {
  const N = 90, g = new THREE.SphereGeometry(.07, 8, 5); g.scale(1, .12, .7);
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#ff9fb4', roughness: .7, emissive: '#7a2038', emissiveIntensity: .5 }), N), o = new THREE.Object3D(), s = Array.from({ length: N }, () => [Math.random() * 21 - 10.5, Math.random() * 7, -9 - Math.random() * 20, Math.random() * 6]);
  m.frustumCulled = false; scene.add(m);
  return { update(t, on) { m.visible = on; if (on) { s.forEach(([x, y, z, k], i) => { o.position.set(x + Math.sin(t * .8 + k) * .5, 7 - ((y + t * .5) % 7), z); o.rotation.set(t + k, k, t * 1.3 + k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } } };
}

// Everything you hear is made here, no sound files.
export function makeSound() {
  let ac, out, music, ducked = false, on = true, timer, step = 0, at = 0;
  const tone = (f, when, len, vol, type = 'sine', dest = out) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + .008); g.gain.exponentialRampToValueAtTime(.0001, when + len); o.connect(g).connect(dest); o.start(when); o.stop(when + len + .05); };
  const noise = (len, freq, vol) => { if (!ac || !on) return; const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start(); };
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const chords = [[53, 60, 64, 69], [52, 59, 64, 67], [50, 57, 60, 65], [48, 55, 60, 64], [53, 60, 65, 69], [55, 59, 62, 67], [48, 55, 60, 64], [55, 60, 62, 65]];
  const tune = [81, 0, 79, 0, 76, 0, 72, 0, 79, 0, 0, 76, 0, 74, 0, 0, 77, 0, 76, 0, 74, 0, 69, 0, 72, 0, 0, 0, 0, 0, 67, 0, 72, 0, 74, 0, 77, 0, 81, 0, 79, 0, 0, 74, 0, 71, 0, 0, 76, 0, 0, 79, 0, 0, 84, 0, 83, 0, 79, 0, 74, 0, 0, 0];
  function schedule() { while (at < ac.currentTime + .4) { const bar = Math.floor(step / 8) % 8, i = step % 8, c = chords[bar];
      if (i === 0) { tone(hz(c[0]), at, 2.6, .16, 'triangle', music); c.slice(1).forEach(n => tone(hz(n), at, 2.8, .035, 'sine', music)); }
      if (i % 2) tone(hz(c[1 + (i >> 1) % 3] + 12), at, 1.1, .045, 'sine', music);
      const n = tune[step % 64]; if (n) { tone(hz(n), at, 1.7, .12, 'sine', music); tone(hz(n) * 2, at, .8, .03, 'sine', music); }
      at += .33; step++; } }
  return {
    start() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } out = ac.createGain(); out.connect(ac.destination); music = ac.createGain(); music.gain.value = .55; music.connect(out); const d = ac.createDelay(1), f = ac.createGain(); d.delayTime.value = .33; f.gain.value = .28; music.connect(d).connect(f).connect(d); f.connect(out); at = ac.currentTime + .1; ac.resume(); timer = setInterval(schedule, 120);
      document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : (at = Math.max(at, ac.currentTime + .1), ac.resume())); },
    toggle() { on = !on; if (out) out.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .05); return on; },
    duck(d) { if (!ac || d === ducked) return; ducked = d; music.gain.setTargetAtTime(d ? 0 : .55, ac.currentTime, .4); }, get on() { return on; },
    shutter() { noise(.05, 5200, .5); setTimeout(() => noise(.07, 3200, .4), 90); },
    step() { noise(.09, 420, .16); }, boom(v = .3) { noise(1.1, 260, v); }, hum() { noise(2.6, 190, .1); },
    chime(n = 0) { if (ac && on) [0, 4, 7, 12].forEach((k, i) => tone(hz(72 + (n % 6) * 2 + k), ac.currentTime + i * .07, 1.2, .1)); },
    open() { if (ac && on) [60, 64, 67, 72, 76, 79, 84].forEach((k, i) => tone(hz(k), ac.currentTime + i * .11, 2.2, .1, 'triangle')); },
  };
}
