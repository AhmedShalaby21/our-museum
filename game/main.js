import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CONFIG as cfg } from '../config.js';
import { makeCharacter, couple } from './character.js';
import { makePlane } from './sky.js';
import { buildMuseum } from './museum.js';
import { makeFireworks, makeFountains, makeHearts, makePetals, makeSound } from './effects.js';
import { damp, dampAngle } from './util.js';

const WALK = 2.7, RUN = 4.8, RADIUS = .33, SIDE = .7;
const $ = id => document.getElementById(id), ar = n => n.toLocaleString('ar-EG');
const show = (el, on) => { el.classList.toggle('off', !on); el.inert = !on; };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

$('title').textContent = document.title = cfg.title; $('sub').textContent = cfg.subtitle;
$('lt').textContent = cfg.letter.title; $('ls').textContent = cfg.letter.sign;
for (const l of cfg.letter.body) { const p = document.createElement('p'); p.textContent = l; $('lb').append(p); }

// ---------- stage ----------
const touch = matchMedia('(hover:none)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.75 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
document.body.prepend(renderer.domElement);
const canvas = renderer.domElement;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .08, 500);
scene.background = new THREE.Color('#130d2a');
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .58;
const hemi = new THREE.HemisphereLight('#fff0df', '#8a4a3a', 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe9cf', 1.9); sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 }); sun.shadow.normalBias = .03; sun.shadow.bias = -.0004; sun.shadow.radius = 5;
scene.add(sun, sun.target);
for (const [x, c] of [[0, '#ffd2a0'], [-15, '#ffdcae'], [15, '#ffd6a0']]) { const l = new THREE.PointLight(c, 22, 15, 1.7); l.position.set(x, 4.3, 0); scene.add(l); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .8 ? 64 : 50; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- world ----------
const loadImage = src => new Promise(ok => { if (!src) return ok(null); new THREE.TextureLoader().load(src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, () => ok(null)); });
const fonts = Promise.race([Promise.all(['700 40px "Aref Ruqaa"', '600 40px "Readex Pro"'].map(f => document.fonts.load(f, 'متحفنا ١٢'))), new Promise(r => setTimeout(r, 4000))]).catch(() => {});
let got = 0; const pct = t => { $('play').textContent = `بيتجهّز… ${ar(Math.round(++got / cfg.photos.length * 100))}٪`; return t; };
const [images] = await Promise.all([Promise.all(cfg.photos.map(p => loadImage(p.src).then(pct))), fonts]);
if (/^#t-/.test(location.hash)) cfg.theme = location.hash.slice(3);
if (cfg.theme === 'night') { hemi.intensity = .5; sun.intensity = 1.15; scene.environmentIntensity = .36; }
const baseH = hemi.intensity, baseS = sun.intensity;
const world = buildMuseum(scene, cfg, images);
const fireworks = makeFireworks(scene), hearts = makeHearts(scene), petals = makePetals(scene), sound = makeSound();
const fountains = makeFountains(scene, [[-10.9, -13], [10.9, -13], [-10.9, -22], [10.9, -22], [-7, -29.9], [7, -29.9]]), plane = makePlane(scene, cfg.banner);

const actor = (look, x) => { const c = makeCharacter(look); scene.add(c.root); return { c, pos: V3(x, 0, 3.7), yaw: 0, speed: 0, vy: 0, stuck: 0 }; };
const her = actor(cfg.her, .35), him = actor(cfg.him, -.35);
let lead = her, mate = him, side = -1;                    // side: where the partner walks, seen from the leader

// ---------- progress ----------
const KEY = 'our-museum-seen-2', total = world.frames.length, need = Math.min(cfg.needed || total, total); let seen = new Set();
try { seen = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(i => i < total)); } catch {}
const preview = location.hash === '#finale';                                       // skip straight to the open door
for (const i of seen) world.frames[i].mark(true);
const count = () => { $('num').textContent = `${ar(seen.size)} من ${ar(preview || seen.size >= need ? total : need)}`; world.setCount(seen.size); };
count(); if (preview || seen.size >= need) world.openGate(true);

// ---------- input ----------
const keys = new Set(); let mode = 'start', yaw = 0, pitch = .24, dist = 3.7, dragAge = 9, stick = null, look = null;
const joy = { x: 0, y: 0 };
addEventListener('keydown', e => {
  if (e.code.startsWith('Arrow') || e.code === 'Space') { if (!(e.target.tagName === 'BUTTON' && e.code === 'Space')) e.preventDefault(); }
  if (e.repeat) return; keys.add(e.code);
  if (e.code === 'Escape' && mode === 'photo') closePhoto(); else if (e.code === 'Escape' && mode === 'letter') closeLetter();
  else if (e.code === 'KeyE') { if (mode === 'walk') act(); else if (mode === 'photo') closePhoto(); }
  else if (mode === 'walk') { if (e.code === 'Space' && e.target.tagName !== 'BUTTON') jump(); if (e.code === 'KeyH') hug(); if (e.code === 'KeyC') swap(); if (e.code === 'KeyP') pose(); if (e.code === 'KeyR' && outside) dance(); }
  else if (mode === 'dance' && ['KeyR', 'Escape'].includes(e.code)) endDance(); else if (mode === 'snap' && e.code === 'Escape') closeSnap();
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); endStick(); look = null; });
const endStick = () => { stick = null; joy.x = joy.y = 0; $('stick').hidden = true; };
canvas.addEventListener('pointerdown', e => {
  if (mode !== 'walk') return; try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'touch' && e.clientX < innerWidth * .5 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; }
  else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', e => {
  if (stick?.id === e.pointerId) { let x = (e.clientX - stick.x) / 52, y = (e.clientY - stick.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = -y; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; }
  else if (look?.id === e.pointerId) { yaw -= (e.clientX - look.x) * .0052; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - look.y) * .0035, -.05, .75); look.x = e.clientX; look.y = e.clientY; dragAge = 0; }
});
const up = e => { if (stick?.id === e.pointerId) endStick(); if (look?.id === e.pointerId) look = null; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); dist = THREE.MathUtils.clamp(dist + e.deltaY * .003, 2.4, 6.5); }, { passive: false });

// ---------- actions ----------
let near = null, atLetter = false, hugT = 0, waveT = 0, toastT = 0, tour = null, letterSeen = false;
const toast = (s, sec = 4) => { $('toast').textContent = s; $('toast').classList.remove('off'); toastT = sec; };
const jump = () => { if (hugT > 0) return; for (const [a, d] of [[lead, 0], [mate, .12]]) setTimeout(() => { if (a.pos.y <= 0) a.vy = 4.3; }, d * 1000); };
const hug = () => { if (hugT <= 0 && mode === 'walk') { hugT = 2.8; sound.chime(2); } };
const swap = () => { [lead, mate] = [mate, lead]; side = -side; };
// a sharper copy of the picture while it is open, and films that play when you walk up to them
let videoOn = false;
async function sharpen(f) { if (!f.p.src) return; const t = await loadImage(f.p.src.replace('photos/', 'photos/full/')); if (!t) return; if (mode !== 'photo' || near !== f) return t.dispose(); f.pic.map = f.full = t; f.pic.needsUpdate = true; }
function clearFull(f) { if (f?.full) { f.pic.map = f.tex; f.full.dispose(); f.full = null; } }
const films = world.frames.filter(f => f.p.video);
for (const f of films) { const v = f.video = document.createElement('video'); Object.assign(v, { src: f.p.video, loop: true, muted: true, playsInline: true, preload: 'metadata' }); v.setAttribute('playsinline', '');
  v.addEventListener('playing', () => { if (f.film) return; f.film = new THREE.VideoTexture(v); f.film.colorSpace = THREE.SRGBColorSpace; f.pic.map = f.film; f.pic.needsUpdate = true; }); }
function filmStep() { for (const f of films) { const d = Math.hypot(lead.pos.x - f.center.x, lead.pos.z - f.center.z), want = !document.hidden && mode !== 'start' && ((mode === 'photo' && near === f) || (d < 5.5 && mode === 'walk' && (lead.pos.x - f.center.x) * f.normal.x + (lead.pos.z - f.center.z) * f.normal.z > 0));
  if (want !== !!f.on) { f.on = want; want ? f.video.play().catch(() => { f.on = false; }) : f.video.pause(); } } }

function act() { if (spot) spot.run(); else if (near) openPhoto(near); else if (atLetter) openLetter(); }
// ---------- little scenes: the ring in the hall, the camera in the left wing ----------
let spot = null, sc = null; const SPOTS = [{ x: 0, z: 0, r: 3.9, label: 'لبّسها الدبلة', run: () => play('ring') }, { x: -15, z: .6, r: 2.7, label: 'نتصوّر هنا', run: () => play('booth') }];
function play(kind) { if (mode !== 'walk' || hugT > 0) return; mode = 'scene'; sc = { kind, t: 0, shots: [], flip: her.pos.x < him.pos.x ? -1 : 1 }; toastT = 0; $('toast').classList.add('off'); endStick(); look = null; show($('ui'), false);
  if (kind === 'ring') { $('verse').replaceChildren(...cfg.verse.map(l => { const p = document.createElement('p'); p.textContent = l; return p; })); show($('verse'), true); } else world.faceBench(true); }
function endScene() { const k = sc.kind; sc = null; show($('verse'), false); world.faceBench(false); for (const a of [him, her]) a.speed = 0; if (k === 'booth') { for (const a of [him, her]) a.pos.z = 1.35; mode = 'snap'; snapT = 9; return; } mode = 'walk'; yaw = 0; pitch = .2; dragAge = 0; show($('ui'), true); }
const lookH = V3(), lookF = V3();
function sceneStep(dt, t) {
  const T = sc.t += dt, f = sc.flip, m = {}, oh = {}, of = {}; let hx, hz, hy, fx, fz, fy;
  if (sc.kind === 'ring') { const z = 2.25, hugging = T > 7.4, kneel = T > 1.7 && T < 6.7; [hx, hz, hy, fx, fz, fy] = hugging ? [-.23 * f, z + .08 * f, f * Math.PI / 2, .23 * f, z - .08 * f, -f * Math.PI / 2] : [-.48 * f, z, f * Math.PI / 2, .37 * f, z, -f * Math.PI / 2];
    oh.kneel = kneel; if (kneel && T > 2.1 && T < 6.5) m.pose = 'ring'; if (hugging) { m.pose = 'hug'; oh.hug = of.hug = T > 7.7; oh.tilt = .16; of.tilt = .2; }
    if (T - dt < 3 && T >= 3) sound.chime(3); if (T - dt < 5 && T >= 5) { sound.open(); hearts.burst(V3(0, 1.5, z), 18, 1); } if (T - dt < 8.2 && T >= 8.2) hearts.burst(V3(0, 1.7, z), 20, .9);
    [...$('verse').children].forEach((p, i) => p.classList.toggle('in', T > 2.2 + i * 1.25)); if (T > 12) return endScene(); }
  else { const sit = T > 1.5; [hx, hz, hy, fx, fz, fy] = [-15 - .35 * f, sit ? 2.5 : 1.95, Math.PI, -15 + .35 * f, sit ? 2.5 : 1.95, Math.PI]; if (T < .9) hy = fy = null; oh.sit = of.sit = sit; const n = T < 4.3 ? 0 : T < 6.3 ? 1 : T < 8.3 ? 2 : 3; if (sit) m.pose = ['cuddle', 'heart', 'hold', 'cuddle'][n]; if (n === 0 || n === 3) { oh.tilt = -.12 * f; of.tilt = .16 * f; }
    if (n === 3) { oh.tilt = -.2 * f; of.tilt = .3 * f; of.shut = true; }
    [3.8, 5.8, 7.8, 9.8].forEach(k => { if (T - dt < k && T >= k) sc.flash = true; }); if (T > 10.6) { finishSnap(sc.shots); return endScene(); } }
  for (const [a, x, z, y] of [[him, hx, hz, hy], [her, fx, fz, fy]]) { const ox = a.pos.x, oz = a.pos.z, d = Math.hypot(x - ox, z - oz), v = Math.min(d, Math.max(.35, Math.min(2.4, d * 4)) * dt); if (d > 1e-3) { a.pos.x += (x - ox) / d * v; a.pos.z += (z - oz) / d * v; } a.pos.y = 0; a.vy = 0; const sp = v / dt; a.speed = damp(a.speed, sp > .05 && d > .02 ? sp : 0, 12, dt); a.yaw = dampAngle(a.yaw, d > .35 || y == null ? Math.atan2(x - ox, z - oz) : y, 8, dt); }
  if (sc.kind === 'ring' || (sc.kind === 'booth' && T > 6.3 && T < 8.3)) { oh.look = her.c.eyes(lookH); of.look = him.c.eyes(lookF); if (oh.hug) oh.look = of.look = null; } else if (T > 1.5) { oh.look = lookH.copy(camPos); of.look = lookF.copy(camPos); }
  place(dt, t, him, oh); place(dt, t, her, of); couple(him.c, her.c, m, dt, t);
}
function place(dt, t, a, o, roll = 0) { const foot = a.c.update(dt, t, a.speed, o); a.c.root.position.copy(a.pos); a.c.root.rotation.set(0, a.yaw, roll); return foot; }
function openPhoto(f) { mode = 'photo'; if (f.video) { videoOn = sound.on; f.video.muted = !sound.on; f.video.currentTime = 0; f.video.play().catch(() => {}); } else sharpen(f); endStick(); look = null; toastT = 0; $('toast').classList.add('off'); $('pt').textContent = f.p.title; $('pn').textContent = f.p.note || ''; show($('ui'), false); show($('photo'), true); $('back').focus({ preventScroll: true });
  if (!f.seen) { f.mark(true); seen.add(f.i); count(); sound.chime(seen.size); try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch {} } near = f; }
function closePhoto() { mode = 'walk'; show($('photo'), false); show($('ui'), true); $('back').blur();
  clearFull(near); if (near?.video) near.video.muted = true; videoOn = false;
  if (seen.size >= need && !world.isOpen) { mode = 'gate'; tour = 0; show($('ui'), false); setTimeout(() => { world.openGate(); sound.open(); }, 1300); } }
function openLetter() { mode = 'letter'; letterSeen = true; endStick(); show($('ui'), false); show($('letter'), true); $('lc').focus({ preventScroll: true }); hearts.burst(world.letter, 24, 1.4); sound.open(); }
function closeLetter() { mode = 'walk'; show($('letter'), false); show($('ui'), true); $('lc').blur(); hug(); }
$('back').onclick = closePhoto; $('lc').onclick = closeLetter; $('act').onclick = act; $('hug').onclick = hug; $('jump').onclick = jump; $('swap').onclick = swap;
$('dance').onclick = () => mode === 'dance' ? endDance() : dance(); $('cam').onclick = pose; $('sc').onclick = closeSnap; $('save').onclick = saveSnap;
for (const b of ['hug', 'jump', 'swap', 'mute', 'dance', 'cam']) $(b).addEventListener('click', () => $(b).blur());
$('mute').onclick = () => { const on = sound.toggle(); if (!on) videoOn = false; $('mute').setAttribute('aria-pressed', on); $('waves').style.display = on ? '' : 'none'; };
$('play').onclick = () => { sound.start(); if (song) { song.muted = true; song.play().then(() => { song.pause(); song.currentTime = 0; song.muted = false; }).catch(() => { song.muted = false; }); } mode = 'walk'; waveT = 0; show($('start'), false); show($('ui'), true); $('play').blur();
  toast(world.isOpen ? 'الباب اللي في الوش مفتوح' : `كل صورة تقرّبي منها بتنوّر قلب. نوّري ${ar(need)} قلب والباب هيتفتح`, 6); };

// ---------- your song: by the record player and for the dance ----------
let song = null, songOn = false, songStay = false;
if (cfg.song?.src) { song = new Audio(cfg.song.src); song.preload = 'auto'; song.loop = true; song.addEventListener('error', () => { song = null; sound.duck(false); }); }
function songStep() {
  if (!song || mode === 'start') return; if (outside && !songStay) { songStay = true; if (!songOn) song.currentTime = 0; } else if (!outside) songStay = false;
  const want = sound.on && !document.hidden && !videoOn && (mode === 'dance' || songStay || Math.hypot(lead.pos.x - 15, lead.pos.z + 1.2) < (songOn ? 7.5 : 6));
  sound.duck(want || videoOn);
  if (want !== songOn) { songOn = want; want ? song.play().catch(() => {}) : song.pause(); }
}
document.addEventListener('visibilitychange', songStep);

// ---------- the dance ----------
const BAR = (cfg.song?.src && cfg.song.bar || 1.32) * 2, DANCE = cfg.song?.src ? BAR * 15 : 32; let danceT = 0;
function dance() { if (mode !== 'walk' || hugT > 0) return; mode = 'dance'; danceT = 0; toastT = 0; $('toast').classList.add('off'); endStick(); look = null; $('ui').classList.add('dancing'); $('dance').textContent = 'كفاية رقص'; }
function endDance() { if (mode !== 'dance') return; mode = 'walk'; $('ui').classList.remove('dancing'); $('dance').textContent = 'نرقص'; yaw = Math.atan2(camPos.x - lead.pos.x, camPos.z - lead.pos.z); pitch = .1; dragAge = 0; hug(); }
function danceStep(dt, t) {
  danceT += dt; if (danceT > DANCE) return endDance();
  const a = danceT * .85, b = danceT * .3, u = (danceT % (BAR * 4) - BAR * 3) / 1.7, on = u > 0 && u < 1 && danceT > 5, tw = on ? Math.sin(Math.PI * u) : 0, spin = on ? u * u * (3 - 2 * u) * Math.PI * 2 : 0;
  const cx = Math.cos(b) * .9, cz = -17.5 + Math.sin(b) * .9, g = .37 + tw * .05, sx = Math.sin(a), sz = Math.cos(a), sway = Math.sin(danceT / BAR * Math.PI * 2);
  for (const [who, k] of [[him, -1], [her, 1]]) {
    const ox = who.pos.x, oz = who.pos.z, near = danceT > 1.6 ? 14 : 3.2;
    who.pos.x = damp(who.pos.x, cx + sx * g * k + sz * sway * .1, near, dt); who.pos.z = damp(who.pos.z, cz + sz * g * k - sx * sway * .1, near, dt); who.pos.y = 0; who.vy = 0;
    who.yaw = dampAngle(who.yaw, a + (k > 0 ? Math.PI + spin : 0), on ? 30 : 9, dt); who.speed = Math.hypot(who.pos.x - ox, who.pos.z - oz) / dt;
    who.speed = Math.max(.75, Math.min(who.speed, 2.6));
  }
  him.c.eyes(lookF); her.c.eyes(lookH); const close = danceT > 2 && !on;
  place(dt, t, him, { dance: true, look: lookH, tilt: sway * .05 }, sway * .035); place(dt, t, her, { dance: true, look: on ? null : lookF, tilt: -sway * .05 }, -sway * .035); couple(him.c, her.c, { pose: 'dance', twirl: tw }, dt, t);
  if (Math.floor(danceT / 4) !== Math.floor((danceT - dt) / 4)) hearts.burst(V3(cx, 1.6, cz), 9, .8);
}

// ---------- souvenir picture ----------
let snapT = 0, snapYaw = 0, snapUrl = '', snapBlob = null, downloads = null; window.claude?.use?.('downloads').then(d => { downloads = d; }).catch(() => {});
function pose() { if (mode !== 'walk' || hugT > 0) return; mode = 'snap'; snapT = 0; snapYaw = yaw; toastT = 0; $('toast').classList.add('off'); endStick(); look = null; show($('ui'), false); }
function grab(W, fovy = 46) {
  const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(), asp = camera.aspect, fov = camera.fov;
  renderer.setPixelRatio(1); renderer.setSize(W, W, false); camera.aspect = 1; camera.fov = fovy; camera.updateProjectionMatrix(); renderer.render(scene, camera);
  const s = document.createElement('canvas'); s.width = s.height = W; s.getContext('2d').drawImage(canvas, 0, 0);
  renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); camera.aspect = asp; camera.fov = fov; camera.updateProjectionMatrix(); renderer.render(scene, camera);
  sound.shutter(); const f = $('flash'); f.style.transition = 'none'; f.classList.remove('off'); void f.offsetWidth; f.style.transition = ''; f.classList.add('off'); return s;
}
function finishSnap(shots) {                              // one shot, or a sheet of four
  const W = 1080, Hh = 1080, c = document.createElement('canvas'), g = c.getContext('2d'), m = 54; c.width = W + m * 2; c.height = Hh + m + 230; g.fillStyle = '#fff8ef'; g.fillRect(0, 0, c.width, c.height);
  if (shots.length === 1) g.drawImage(shots[0], m, m, W, Hh); else shots.forEach((s, i) => g.drawImage(s, m + (i % 2) * (W / 2 + 9), m + (i >> 1) * (Hh / 2 + 9), W / 2 - 9, Hh / 2 - 9));
  g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = '#d9294a'; g.font = '700 84px "Aref Ruqaa", serif'; g.fillText(cfg.title, c.width / 2, Hh + m + 112);
  g.fillStyle = '#3a0f1e'; g.font = '400 34px "Readex Pro", sans-serif'; g.fillText(new Date().toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }), c.width / 2, Hh + m + 182);
  $('si').src = snapUrl = c.toDataURL('image/jpeg', .92); c.toBlob(b => { snapBlob = b; }, 'image/jpeg', .92);
  $('sm').textContent = touch ? 'دوسي على الصورة مطوّل عشان تحفظيها' : ''; $('save').hidden = touch && !downloads; show($('snap'), true); $('sc').focus({ preventScroll: true });
}
async function saveSnap() {
  if (!snapBlob) return; const filename = `our-museum-${Date.now()}.jpg`;
  try { if (downloads) await downloads.save({ filename, data: snapBlob }); else { if (window.top !== window) throw 0; const a = document.createElement('a'); a.href = snapUrl; a.download = filename; a.click(); } $('sm').textContent = 'اتحفظت'; }
  catch { $('sm').textContent = touch ? 'دوسي على الصورة مطوّل عشان تحفظيها' : 'كليك يمين على الصورة، وبعدين حفظ الصورة'; }
}
function closeSnap() { mode = 'walk'; show($('snap'), false); show($('ui'), true); $('sc').blur(); dragAge = 0; }

// ---------- moving ----------
function collide(p) {
  for (const b of world.solids) { const cx = THREE.MathUtils.clamp(p.x, b.x0, b.x1), cz = THREE.MathUtils.clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= RADIUS * RADIUS) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (RADIUS - d) / d; p.x += dx * k; p.z += dz * k; }
    else { const l = p.x - b.x0, r = b.x1 - p.x, n = p.z - b.z0, f = b.z1 - p.z, m = Math.min(l, r, n, f); if (m === l) p.x = b.x0 - RADIUS; else if (m === r) p.x = b.x1 + RADIUS; else if (m === n) p.z = b.z0 - RADIUS; else p.z = b.z1 + RADIUS; } }
  for (const c of world.posts) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = c.r + RADIUS; if (d < R && d > 1e-5) { p.x += dx / d * (R - d); p.z += dz / d * (R - d); } }
}
// how far from a to b the camera can go before a wall
function clear(a, b) { let best = 1; const dx = b.x - a.x, dz = b.z - a.z, m = .22;
  for (const w of world.solids) { if (w.low) continue; let t0 = 0, t1 = 1, hit = true;
    for (const [o, d, lo, hi] of [[a.x, dx, w.x0 - m, w.x1 + m], [a.z, dz, w.z0 - m, w.z1 + m]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) hit = false; } else { let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) hit = false; } }
    if (hit && t0 > 0 && t0 < best) best = t0; } return best; }

const goal = V3(), camPos = V3(0, 1.5, 7.3), camAim = V3(0, 1, 3.7), wantP = V3(), wantA = V3(); let camDist = 4;
function step(dt, t) {
  if (mode === 'scene') return sceneStep(dt, t);
 if (mode === 'dance') return danceStep(dt, t);
  let ix = 0, iy = 0; const k = (...c) => c.some(x => keys.has(x));
  if (mode === 'walk' && hugT <= 0) { ix = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0) + joy.x; iy = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0) + joy.y; }
  let l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; l = 1; }
  const top = k('ShiftLeft', 'ShiftRight') || Math.hypot(joy.x, joy.y) > .97 ? RUN : WALK;
  lead.speed = damp(lead.speed, l > .08 ? l * top : 0, 11, dt);
  if (l > .08) lead.yaw = dampAngle(lead.yaw, Math.atan2(-Math.sin(yaw) * iy + Math.cos(yaw) * ix, -Math.cos(yaw) * iy - Math.sin(yaw) * ix), 11, dt);
  const ox = lead.pos.x, oz = lead.pos.z;
  lead.pos.x += Math.sin(lead.yaw) * lead.speed * dt; lead.pos.z += Math.cos(lead.yaw) * lead.speed * dt; collide(lead.pos);
  const real = Math.hypot(lead.pos.x - ox, lead.pos.z - oz) / dt;

  // the partner keeps to the leader's side
  hugT -= dt; const hugging = hugT > 0;
  const c = Math.cos(lead.yaw), s = Math.sin(lead.yaw);
  hugging ? goal.set(lead.pos.x + s * .46 + c * .16, 0, lead.pos.z + c * .46 - s * .16) : goal.set(lead.pos.x + c * side * SIDE + s * lead.speed * .06, 0, lead.pos.z - s * side * SIDE + c * lead.speed * .06);
  const dx = goal.x - mate.pos.x, dz = goal.z - mate.pos.z, d = Math.hypot(dx, dz), v = Math.min(d * 9, RUN * 1.35);
  const mx = mate.pos.x, mz = mate.pos.z;
  if (d > .015) { mate.pos.x += dx / d * Math.min(v * dt, d); mate.pos.z += dz / d * Math.min(v * dt, d); } collide(mate.pos);
  const gx = mate.pos.x - lead.pos.x, gz = mate.pos.z - lead.pos.z, gap = Math.hypot(gx, gz), min = hugging ? .42 : .66; if (gap < min && gap > 1e-4) { mate.pos.x += gx / gap * (min - gap) * .5; mate.pos.z += gz / gap * (min - gap) * .5; collide(mate.pos); }
  const mv = Math.hypot(mate.pos.x - mx, mate.pos.z - mz) / dt; mate.speed = damp(mate.speed, mv > .25 ? mv : 0, 12, dt);
  mate.stuck = d > 2.2 && mv < .6 ? mate.stuck + dt : 0; if (mate.stuck > .8 || d > 9) { mate.pos.set(lead.pos.x - s * .7, 0, lead.pos.z - c * .7); collide(mate.pos); mate.stuck = 0; }
  mate.yaw = dampAngle(mate.yaw, hugging ? lead.yaw + Math.PI : mv > .5 && d > .35 ? Math.atan2(dx, dz) : lead.yaw, 9, dt);
  if (hugging && hugT < 2.2 && hugT + dt >= 2.2) hearts.burst(V3((lead.pos.x + mate.pos.x) / 2, 1.5, (lead.pos.z + mate.pos.z) / 2), 16);

  const facing = Math.cos(lead.yaw - mate.yaw), rel = (mate.pos.x - lead.pos.x) * c - (mate.pos.z - lead.pos.z) * s;
  const hold = !hugging && facing > .85 && gap < .95 && Math.abs(rel) > .34 && lead.pos.y < .02 && mate.pos.y < .02 ? Math.sign(rel) : 0;
  const wave = mode === 'start' && t % 9 > 1.2 && t % 9 < 4, close = hugging && gap < .56, glance = lead.speed < .2 && mode === 'walk' && Math.sin(t * .42) > .35, sp = lead.speed; if (glance) { him.c.eyes(lookF); her.c.eyes(lookH); } else if (mode === 'snap' || mode === 'start') { lookF.copy(camPos); lookH.copy(camPos); }
  for (const a of [lead, mate]) { a.vy -= 13 * dt; a.pos.y += a.vy * dt; if (a.pos.y <= 0) { a.pos.y = 0; a.vy = 0; }
    const v = a.speed; if (a === lead) a.speed = Math.min(real, v); const foot = place(dt, t, a, { hug: close, air: a.pos.y > .03, tilt: close ? (a === her ? .2 : .16) : 0, look: glance || mode === 'snap' || mode === 'start' ? (a === him ? lookH : lookF) : null }); a.speed = v;
    if (foot && a === lead && mode === 'walk') sound.step();
  }
  couple(him.c, her.c, { pose: close ? 'hug' : hold ? 'hold' : null, wave, run: sp > 3.6 }, dt, t);

  if (mode === 'snap') { const y = snapYaw; lead.yaw = dampAngle(lead.yaw, y + .12 * side, 9, dt); }

  // what is within reach
  near = mode === 'photo' ? near : null; atLetter = false; spot = null;
  if (mode === 'walk') { let best = 3.1; for (const f of world.frames) { const ax = lead.pos.x - f.center.x, az = lead.pos.z - f.center.z, q = Math.hypot(ax, az); if (q < best && ax * f.normal.x + az * f.normal.z > 0) { best = q; near = f; } }
    for (const s of SPOTS) if (Math.hypot(lead.pos.x - s.x, lead.pos.z - s.z) < s.r) spot = s; if (spot) near = null;
    atLetter = !near && !spot && Math.hypot(lead.pos.x - world.letter.x, lead.pos.z - world.letter.z) < 1.9; $('prompt').hidden = !(near || atLetter || spot); const s = spot ? spot.label : near ? 'نقرّب من الصورة' : 'افتح الجواب'; if ($('act').textContent !== s) $('act').textContent = s; }
}

let outside = false;
function view(dt, t) {
  songStep(); filmStep();
  let stiff = 9; const mid = V3((lead.pos.x * 2 + mate.pos.x) / 3, 1.18, (lead.pos.z * 2 + mate.pos.z) / 3), portrait = camera.aspect < .8;
  camera.up.set(0, 1, 0); let hide = false;
  if (mode === 'start') { const a = Math.sin(t * .25) * .13; wantA.set(0, portrait ? .55 : .5, 3.7); wantP.set(Math.sin(a) * (portrait ? 3.6 : 3.1), 1.42, 3.7 + Math.cos(a) * (portrait ? 3.6 : 3.1)); stiff = 5; }
  else if (mode === 'photo') { const f = near, ht = Math.tan(camera.fov * Math.PI / 360), bar = $('photo').offsetHeight / innerHeight, free = 1 - bar, need = Math.max((f.fh + .75) / 2 / (ht * free), (f.fw + .5) / 2 / (ht * camera.aspect)), D = Math.min(need, 6.4);
    wantP.copy(f.center).addScaledVector(f.normal, D); wantA.copy(f.center); const drop = D * ht * bar; wantP.y -= drop; wantA.y -= drop; stiff = 4.5; hide = camPos.distanceTo(wantP) < 1.6 || camPos.distanceTo(mid) < 1.2; }
  else if (mode === 'gate') { tour += dt; wantP.set(0, 2.1, tour > 2.4 ? -4.2 : -1.6); wantA.set(0, 1.8, -12); stiff = 2.6; hide = camPos.distanceTo(mid) < 1.3; if (tour > 5) { mode = 'walk'; show($('ui'), true); toast('الباب اتفتح. فيه جواب مستنيكي على التراس', 5); } }
  else if (mode === 'dance') { const ph = danceT * .27, a = ph - .5 * Math.sin(ph), R = (portrait ? 5.6 : 4.4) + Math.sin(danceT * .4) * .5; wantA.set(mid.x, 1.35, mid.z); wantP.set(mid.x + Math.sin(a) * R, 1.05 + Math.sin(danceT * .33) * .35, mid.z + Math.cos(a) * R); stiff = 2.2; }
  else if (mode === 'scene') { if (sc.kind === 'ring') { const a = Math.sin(t * .22) * .16, R = portrait ? 4.3 : 3.15; wantA.set(0, portrait ? .72 : .8, 2.25); wantP.set(Math.sin(a) * R, 1.3, 2.25 + Math.cos(a) * R); stiff = 2.6; } else { wantA.set(-15, 1.0, 2.5); wantP.set(-15 + Math.sin(sc.t * .5) * .12, 1.2, portrait ? -.62 : -.05); stiff = sc.t < 1.5 ? 2.2 : 5; }
    camPos.lerp(wantP, 1 - Math.exp(-stiff * dt)); camAim.lerp(wantA, 1 - Math.exp(-stiff * dt)); camera.position.copy(camPos); camera.lookAt(camAim); if (sc.flash) { sc.flash = false; her.c.root.visible = him.c.root.visible = true; sc.shots.push(grab(720, 38)); } }
  else if (mode === 'snap') { if (snapT > 8) return void after(dt, t); const D = 2.75, x = (lead.pos.x + mate.pos.x) / 2, z = (lead.pos.z + mate.pos.z) / 2; wantA.set(x, 1.0, z); wantP.set(x + Math.sin(snapYaw) * D, 1.3, z + Math.cos(snapYaw) * D); const fr = clear(wantA, wantP); if (fr < 1) wantP.lerpVectors(wantA, wantP, Math.max(.5, fr)); stiff = 6;
    const was = snapT; snapT += dt; if (was < 1.5 && snapT >= 1.5) { camPos.copy(wantP); camAim.copy(wantA); camera.position.copy(camPos); camera.lookAt(camAim); her.c.root.visible = him.c.root.visible = true; finishSnap([grab(1080)]); } }
  else { dragAge += dt; if (lead.speed > .8 && dragAge > 1.4 && !look) { const behind = lead.yaw + Math.PI, turn = Math.sin(behind - yaw); yaw += turn * dt * .95; }
    if (hugT > 0) { yaw = dampAngle(yaw, lead.yaw + side * Math.PI / 2 + .35 * side, 4.5, dt); dragAge = 0; }
    if (outside && dragAge > 1.4) pitch = damp(pitch, plane.flying ? -.1 : -.02, .8, dt);
    const D = dist * (portrait ? 1.12 : 1), cp = Math.cos(pitch); wantA.copy(mid); wantP.set(mid.x + Math.sin(yaw) * cp * D, mid.y + Math.sin(pitch) * D + .15, mid.z + Math.cos(yaw) * cp * D);
    const free = Math.max(.12, clear(mid, wantP)); camDist = free < camDist ? free : damp(camDist, free, 3, dt); wantP.lerpVectors(mid, wantP, camDist); wantP.y = THREE.MathUtils.clamp(wantP.y + (1 - camDist) * .9, .35, 4.7); stiff = 12; hide = camPos.distanceTo(mid) < .75; }
  const e = 1 - Math.exp(-stiff * dt); camPos.lerp(wantP, e); camAim.lerp(wantA, e);
  if (mode === 'walk') { const f = clear(mid, camPos); if (f < 1) { const y = camPos.y; camPos.lerpVectors(mid, camPos, f); camPos.y = y; } }
  camera.position.copy(camPos); camera.lookAt(camAim); her.c.root.visible = him.c.root.visible = !hide;

  after(dt, t);
}
let been = false;
function after(dt, t) {
  const out = lead.pos.z < -8; outside = out; if (lead.pos.z < -9.6 && !been) { been = true; plane.start(); sound.hum(); toast('بصّي للسما', 5); for (let i = 0; i < 4; i++) setTimeout(() => fireworks.fire(null), i * 260); }
  const kOut = out ? 1 : 0; hemi.intensity = damp(hemi.intensity, kOut ? 1.05 : baseH, 2, dt); sun.intensity = damp(sun.intensity, kOut ? 1.5 : baseS, 2, dt);
  sun.color.lerp(tint[kOut], 1 - Math.exp(-2 * dt)); hemi.color.lerp(hemis[kOut], 1 - Math.exp(-2 * dt));
  sun.target.position.set(Math.round(lead.pos.x * 2) / 2, 0, Math.round(lead.pos.z * 2) / 2); sun.position.copy(sun.target.position).add(sunOff);
  fireworks.update(dt, world.isOpen, () => { if (out) sound.boom(songOn ? .14 : .3); }, mode === 'dance' ? Math.atan2(camPos.x - camAim.x, camPos.z - camAim.z) : null, out); fountains.update(dt, world.isOpen); plane.update(t, dt, out); $('dance').hidden = !(out || mode === 'dance'); petals.update(t, world.isOpen); hearts.update(dt); world.update(t, dt, lead.pos.z);
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.add('off');
}
const tint = [new THREE.Color('#ffe9cf'), new THREE.Color('#d9ccff')], hemis = [new THREE.Color('#fff0df'), new THREE.Color('#c3b4ff')], sunOff = V3(5, 15, 6.5);

waveT = 1e9; let last = performance.now(), T = 0;
const frame = dt => { T += dt; const n = Math.ceil(dt / .02); for (let i = 0; i < n; i++) step(dt / n, T); view(dt, T); };
renderer.setAnimationLoop(now => { const dt = Math.min(.1, (now - last) / 1000); last = now; if (dt > 0) { frame(dt); renderer.render(scene, camera); } });
window.__ready = true; $('play').disabled = false; $('play').textContent = 'ادخلي المتحف';
window.museum = { renderer, scene, camera, world, lead: () => lead, mate: () => mate, frame, keys, turn: y => { yaw = y; }, stop: () => renderer.setAnimationLoop(null), render: () => renderer.render(scene, camera), mode: () => mode, act, near: () => near };
