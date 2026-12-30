import * as THREE from 'three';
import { std, add, bake, canvasTex, glowTex, heartShape } from './util.js';

// A little propeller plane that crosses the terrace sky towing a banner
export function makePlane(scene, text) {
  const W = 40, H = 3.5, SEG = 90, root = new THREE.Group(), plane = new THREE.Group(), air = new THREE.Group(); root.add(plane); plane.add(air); scene.add(root); root.visible = false;
  const red = std('#e23a55', .35, .1, { emissive: '#7a1426', emissiveIntensity: .7 }), cream = std('#fff2e0', .4, 0, { emissive: '#8a6a4a', emissiveIntensity: .55 }), dark = std('#2b2340', .3);
  // built nose first along +x, then turned to fly towards -x
  const V = (x, y) => new THREE.Vector2(x, y); add(air, new THREE.LatheGeometry([V(0, 2.3), V(.34, 2.15), V(.52, 1.6), V(.56, .4), V(.42, -1), V(.18, -2.6), V(0, -2.7)], 24), red, 0, 0, 0, { r: [0, 0, -Math.PI / 2] });
  add(air, new THREE.BoxGeometry(1.15, .1, 7.4), cream, .5, .52, 0); add(air, new THREE.BoxGeometry(.7, .07, 2.4), cream, -2.3, .12, 0); add(air, new THREE.BoxGeometry(.75, 1, .08), red, -2.4, .55, 0, { r: [0, 0, .25] });
  add(air, new THREE.SphereGeometry(.42, 18, 12), dark, .1, .42, 0, { s: [1.3, .8, .85] }); for (const s of [-1, 1]) { add(air, new THREE.CylinderGeometry(.03, .03, .8, 6), cream, .6, -.6, s * .5, { r: [s * .4, 0, 0] }); add(air, new THREE.CylinderGeometry(.22, .22, .14, 16), dark, .6, -.95, s * .66, { r: [Math.PI / 2, 0, 0] }); }
  bake(air); const prop = new THREE.Group(); prop.position.x = 2.36; plane.add(prop); add(prop, new THREE.BoxGeometry(.05, 2, .16), cream); add(prop, new THREE.CircleGeometry(1.02, 28), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, { r: [0, Math.PI / 2, 0], cast: false });
  const glow = glowTex(), lamp = (c, x, y, z, s) => { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); l.position.set(x, y, z); l.scale.setScalar(s); plane.add(l); return l; }, l1 = lamp('#ff5050', .5, .6, 3.7, 1.6), l2 = lamp('#60ff9a', .5, .6, -3.7, 1.6); lamp('#fff0c0', 2.6, -.1, 0, 3);
  plane.rotation.y = Math.PI;
  const cw = 4096, ch = Math.round(cw * H / W), tex = canvasTex(cw, ch, g => { g.fillStyle = '#fff6ea'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#e23a55'; g.fillRect(0, 0, cw, 22); g.fillRect(0, ch - 22, cw, 22); g.textBaseline = 'middle'; g.textAlign = 'center'; let f = 200; do { g.font = `italic 700 ${f}px Georgia, "Times New Roman", serif`; f -= 4; } while (g.measureText(text).width > cw - 420); g.fillStyle = '#c21f3f'; g.fillText(text, cw / 2, ch / 2 + 8);
    for (const x of [105, cw - 105]) { g.beginPath(); const s = 58; g.moveTo(x, ch / 2 + s); g.bezierCurveTo(x - s * 1.9, ch / 2 - s * .1, x - s * .9, ch / 2 - s * 1.5, x, ch / 2 - s * .45); g.bezierCurveTo(x + s * .9, ch / 2 - s * 1.5, x + s * 1.9, ch / 2 - s * .1, x, ch / 2 + s); g.fill(); } });
  const geo = new THREE.PlaneGeometry(W, H, SEG, 4); geo.translate(W / 2 + 6.5, 0, 0); const base = geo.attributes.position.array.slice(), flag = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false, fog: false })); flag.frustumCulled = false; root.add(flag);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(2.5, 0, 0), new THREE.Vector3(6.5, s * H / 2, 0)), 1, .03, 5), std('#fff2e0', .8)); root.add(c); }
  let x = 0, on = false, rest = 0;
  return { root, start() { if (!on && rest <= 0) { on = true; x = 34; root.visible = true; } }, get flying() { return on; },
    update(t, dt, want) { rest -= dt; if (want && !on && rest <= 0) this.start(); if (!on) return; if (!want && x > 33) { on = false; root.visible = false; return; }
      x -= 6.2 * dt; root.position.set(x, 13.6 + Math.sin(t * .7) * .35, -58); plane.rotation.z = Math.sin(t * 1.1) * .035; plane.rotation.x = Math.sin(t * .8) * .06; prop.rotation.x = t * 40; l1.material.opacity = l2.material.opacity = Math.sin(t * 6) > 0 ? 1 : .15;
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const bx = base[i * 3], k = Math.min(1, (bx - 6.5) / 10); p.setY(i, base[i * 3 + 1] + Math.sin(bx * .32 - t * 3.4) * .34 * k); p.setZ(i, Math.sin(bx * .45 - t * 4.2) * .7 * k); } p.needsUpdate = true;
      if (x < -96) { on = false; root.visible = false; rest = 5; } } };
}
