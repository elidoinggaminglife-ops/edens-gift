// The five gifts. Each has a 3D model and its own way to play with it.
// Every gift root (g) holds a hover group (h), which holds the model (m).
import * as THREE from 'three';
import * as A from './audio.js';

const V3 = THREE.Vector3;

function circler() {
  let last = null;
  return {
    reset() { last = null; },
    step(x, y, cx, cy) {
      if (Math.hypot(x - cx, y - cy) < 12) return 0;
      const a = Math.atan2(y - cy, x - cx);
      if (last === null) { last = a; return 0; }
      let d = a - last;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      last = a;
      return d;
    }
  };
}

export function makeGifts(T, CONTENT) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const mesh = (geo, mat, parent, pos, rot, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    m.castShadow = shadow; m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const base = (id, size, hint) => {
    const g = new THREE.Group(), h = new THREE.Group(), m = new THREE.Group();
    g.add(h); h.add(m);
    g.userData.gift = id;
    return { id, g, h, m, size, hint, done: false, tilt: 0.35, yaw: 0, height: size,
      update() {}, down() {}, move() {}, up() {}, onPick() {}, onPut() {}, start() {} };
  };
  const gold = std('#d4ad5c', { metalness: 0.85, roughness: 0.3 });
  const green = std('#2f7a4c', { roughness: 0.7 });

  /* ---------------- snow globe ---------------- */
  function globe() {
    const o = base('globe', 0.22, 'Drag back and forth to shake the snow globe');
    o.height = 0.19;
    const { m } = o;
    mesh(new THREE.CylinderGeometry(0.07, 0.084, 0.05, 40), std('#4e2e1c', { roughness: 0.45 }), m, [0, 0.025, 0]);
    mesh(new THREE.TorusGeometry(0.068, 0.004, 8, 48), gold, m, [0, 0.05, 0], [Math.PI / 2, 0, 0]);
    const R = 0.08, inner = new THREE.Group();
    inner.position.y = 0.105; m.add(inner);
    const white = std('#f4f6fb', { roughness: 0.9 });
    const fy = -0.055, fr = Math.sqrt(R * R - fy * fy) - 0.002;
    mesh(new THREE.CylinderGeometry(fr, fr, 0.012, 40), white, inner, [0, fy - 0.003, 0]);
    const ry = fy + 0.005;
    mesh(new THREE.SphereGeometry(0.03, 20, 10), white, inner, [-0.015, fy, -0.005]).scale.set(1, 0.35, 1);
    [[0.02, 0.035, 0.018], [0.015, 0.028, 0.038], [0.01, 0.02, 0.054]].forEach(([r, hh, y]) =>
      mesh(new THREE.ConeGeometry(r, hh, 16), green, inner, [-0.02, fy + y, -0.01]));
    mesh(new THREE.OctahedronGeometry(0.006), std('#ffd76a', { emissive: '#ffb020', emissiveIntensity: 1 }), inner, [-0.02, fy + 0.068, -0.01]);
    mesh(new THREE.BoxGeometry(0.03, 0.022, 0.024), std('#8a5a3c'), inner, [0.026, fy + 0.011, 0.01]);
    mesh(new THREE.ConeGeometry(0.026, 0.016, 4), white, inner, [0.026, fy + 0.03, 0.01], [0, Math.PI / 4, 0]);
    mesh(new THREE.PlaneGeometry(0.008, 0.008), new THREE.MeshBasicMaterial({ color: '#ffd27a' }), inner, [0.026, fy + 0.012, 0.0225], null, false);
    const glass = mesh(new THREE.SphereGeometry(R, 48, 32), new THREE.MeshPhongMaterial({
      color: '#ffffff', transparent: true, opacity: 0.17, shininess: 160, specular: '#ffffff', depthWrite: false }), inner, null, null, false);
    glass.renderOrder = 3;

    const N = 170, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (fr - 0.008);
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = ry; pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.0055, map: T.dot, transparent: true, alphaTest: 0.3, depthWrite: false }));
    pts.renderOrder = 2;
    inner.add(pts);

    let energy = 0, last = null, wob = 0, wobV = 0, finished = false, sndT = 0;
    o.down = e => { last = { x: e.clientX, y: e.clientY }; };
    o.up = () => { last = null; };
    o.move = (e, ctx) => {
      if (!last) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y, d = Math.hypot(dx, dy);
      last = { x: e.clientX, y: e.clientY };
      if (d < 0.5) return;
      energy += d;
      const k = 0.0022;
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        vel[j] += (dx * k * (0.3 + Math.random()) + (Math.random() - 0.5) * d * k);
        vel[j + 1] += d * k * (0.3 + Math.random() * 1.1);
        vel[j + 2] += (Math.random() - 0.5) * d * k * 1.4;
      }
      wobV += dx * 0.02;
      const now = performance.now();
      if (now - sndT > 140) { sndT = now; A.rustle(0.18, 0.04, 5200); }
      if (energy > 1500 && !finished) { finished = true; setTimeout(ctx.finish, 1800); }
    };
    o.update = dt => {
      let moving = false;
      const lim = R - 0.007, damp = Math.exp(-1.8 * dt);
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        let vx = vel[j], vy = vel[j + 1], vz = vel[j + 2];
        if (vx === 0 && vy === 0 && vz === 0) continue;
        moving = true;
        vy -= 0.03 * dt; vx *= damp; vy *= damp; vz *= damp;
        let x = pos[j] + vx * dt, y = pos[j + 1] + vy * dt, z = pos[j + 2] + vz * dt;
        const rr = Math.hypot(x, y, z);
        if (rr > lim) {
          const s = lim / rr; x *= s; y *= s; z *= s;
          const nx = x / lim, ny = y / lim, nz = z / lim, dot = vx * nx + vy * ny + vz * nz;
          if (dot > 0) { vx -= 1.6 * dot * nx; vy -= 1.6 * dot * ny; vz -= 1.6 * dot * nz; }
        }
        if (y < ry) {
          y = ry;
          if (Math.hypot(vx, vz) < 0.012 && vy <= 0) vx = vy = vz = 0;
          else { vy = Math.abs(vy) * 0.2; vx *= 0.6; vz *= 0.6; }
        }
        pos[j] = x; pos[j + 1] = y; pos[j + 2] = z; vel[j] = vx; vel[j + 1] = vy; vel[j + 2] = vz;
      }
      if (moving) pg.attributes.position.needsUpdate = true;
      wobV += (-60 * wob - 6 * wobV) * dt; wob += wobV * dt;
      m.rotation.z = Math.max(-0.4, Math.min(0.4, wob));
    };
    return o;
  }

  /* ---------------- music box ---------------- */
  function music() {
    const o = base('music', 0.24, 'Turn the crank: drag in circles around it');
    o.yaw = -0.55; o.tilt = 0.42; o.height = 0.17;
    const { m } = o;
    const woodM = new THREE.MeshStandardMaterial({ map: T.wood, color: '#e6bb92', roughness: 0.45 });
    const velvet = std('#2f6b45', { roughness: 1 });
    mesh(new THREE.BoxGeometry(0.2, 0.09, 0.13), woodM, m, [0, 0.045, 0]);
    mesh(new THREE.BoxGeometry(0.204, 0.008, 0.134), gold, m, [0, 0.012, 0]);
    mesh(new THREE.BoxGeometry(0.204, 0.006, 0.134), gold, m, [0, 0.087, 0]);
    mesh(new THREE.BoxGeometry(0.022, 0.016, 0.003), gold, m, [0, 0.055, 0.066]);
    mesh(new THREE.PlaneGeometry(0.185, 0.115), velvet, m, [0, 0.0905, 0], [-Math.PI / 2, 0, 0]);
    const lidP = new THREE.Group();
    lidP.position.set(0, 0.09, -0.065); lidP.rotation.x = -1.9; m.add(lidP);
    mesh(new THREE.BoxGeometry(0.2, 0.012, 0.13), woodM, lidP, [0, 0.006, 0.065]);
    mesh(new THREE.PlaneGeometry(0.185, 0.115), velvet, lidP, [0, -0.0005, 0.065], [Math.PI / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.006, 32), gold, m, [0, 0.093, 0]);
    const fig = new THREE.Group(); fig.position.set(0, 0.096, 0); m.add(fig);
    [[0.024, 0.04, 0.02], [0.017, 0.032, 0.045], [0.01, 0.022, 0.066]].forEach(([r, hh, y]) =>
      mesh(new THREE.ConeGeometry(r, hh, 20), green, fig, [0, y, 0]));
    mesh(new THREE.OctahedronGeometry(0.008), std('#ffd76a', { emissive: '#ffb020', emissiveIntensity: 0.8 }), fig, [0, 0.083, 0]);
    [['#c22a35', 0.016, 0.025, 0.012], ['#ffd76a', -0.014, 0.03, 0.014], ['#c22a35', 0.006, 0.05, -0.013], ['#ffd76a', -0.008, 0.048, 0.011]]
      .forEach(([c, x, y, z]) => mesh(new THREE.SphereGeometry(0.004, 10, 8), std(c, { roughness: 0.3 }), fig, [x, y, z]));
    const crank = new THREE.Group(); crank.position.set(0.1, 0.05, 0); m.add(crank);
    mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.016, 12), gold, crank, [0.008, 0, 0], [0, 0, Math.PI / 2]);
    mesh(new THREE.BoxGeometry(0.004, 0.036, 0.008), gold, crank, [0.016, 0.016, 0]);
    mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.018, 12), std('#4e2e1c'), crank, [0.026, 0.032, 0], [0, 0, Math.PI / 2]);

    const circ = circler();
    let acc = 0, nextAt = 0.8, idx = 0, spin = 0, figAng = 0, played = 0, finished = false, drag = false;
    o.down = () => { circ.reset(); drag = true; };
    o.up = () => { drag = false; };
    o.move = (e, ctx) => {
      if (!drag) return;
      const c = ctx.project(crank.getWorldPosition(new V3()));
      const d = circ.step(e.clientX, e.clientY, c.x, c.y);
      if (Math.abs(d) > 1) return;
      crank.rotation.x -= d;
      acc += Math.abs(d); spin += Math.abs(d);
      while (acc >= nextAt) {
        A.musicNote(A.MELODY[idx]);
        idx = (idx + 1) % A.MELODY.length; played++; nextAt += 0.8;
      }
      if (played >= A.MELODY.length && !finished) { finished = true; setTimeout(ctx.finish, 1200); }
    };
    o.update = dt => { figAng += (spin * 0.6 - figAng) * Math.min(1, dt * 8); fig.rotation.y = figAng; };
    return o;
  }

  /* ---------------- instant photo ---------------- */
  function photo() {
    const o = base('photo', 0.2, 'Shake the photo to develop it');
    o.tilt = 0.2; o.height = 0.18;
    const { m } = o;
    const card = new THREE.Group(); card.position.set(0, 0.092, 0); card.rotation.x = -0.22; m.add(card);
    mesh(new THREE.BoxGeometry(0.15, 0.18, 0.005), std('#f6f1e6', { roughness: 0.85 }), card);
    const photoM = new THREE.MeshStandardMaterial({ map: T.photoFallback, roughness: 0.5, color: '#3a4660' });
    mesh(new THREE.PlaneGeometry(0.13, 0.13), photoM, card, [0, 0.016, 0.0027], null, false);
    const coverM = new THREE.MeshBasicMaterial({ color: '#211d27', transparent: true, opacity: 1 });
    mesh(new THREE.PlaneGeometry(0.13, 0.13), coverM, card, [0, 0.016, 0.0029], null, false);
    mesh(new THREE.PlaneGeometry(0.13, 0.032), new THREE.MeshStandardMaterial({ map: T.caption, transparent: true, roughness: 0.9 }), card, [0, -0.068, 0.0029], null, false);
    const stand = mesh(new THREE.BoxGeometry(0.07, 0.028, 0.014), std('#5a3622', { roughness: 0.5 }), m, [0, 0.014, -0.012], [-0.22, 0, 0]);

    new THREE.TextureLoader().load(CONTENT.photo, t => {
      t.colorSpace = THREE.SRGBColorSpace;
      const a = t.image.width / t.image.height;
      if (a > 1) { t.repeat.set(1 / a, 1); t.offset.set((1 - 1 / a) / 2, 0); }
      else { t.repeat.set(1, a); t.offset.set(0, (1 - a) / 2); }
      photoM.map = t; photoM.needsUpdate = true;
    }, undefined, () => {});

    const dark = new THREE.Color('#3a4660'), light = new THREE.Color('#ffffff');
    let dev = 0, shown = 0, last = null, wob = 0, wobV = 0, finished = false, sndT = 0;
    o.onPick = () => { stand.visible = false; };
    o.onPut = () => { stand.visible = true; };
    o.down = e => { last = { x: e.clientX, y: e.clientY }; };
    o.up = () => { last = null; };
    o.move = (e, ctx) => {
      if (!last) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y, d = Math.hypot(dx, dy);
      last = { x: e.clientX, y: e.clientY };
      dev = Math.min(1, dev + d / 2600);
      wobV += dx * 0.03;
      const now = performance.now();
      if (now - sndT > 160 && d > 4) { sndT = now; A.rustle(0.12, 0.05, 1800); }
      if (dev >= 1 && !finished) { finished = true; setTimeout(ctx.finish, 1000); }
    };
    o.update = dt => {
      shown += (dev - shown) * Math.min(1, dt * 3);
      const s = shown * shown * (3 - 2 * shown);
      coverM.opacity = 1 - s;
      photoM.color.copy(dark).lerp(light, s);
      wobV += (-50 * wob - 5 * wobV) * dt; wob += wobV * dt;
      m.rotation.z = Math.max(-0.5, Math.min(0.5, wob));
    };
    return o;
  }

  /* ---------------- Rocket the plush tarantula ---------------- */
  function rocket() {
    const o = base('rocket', 0.3, 'Tap Rocket to give him a squeeze');
    o.tilt = 0.4; o.height = 0.12;
    const { m } = o;
    const fur = new THREE.MeshStandardMaterial({ map: T.fuzz, roughness: 1 });
    const body = new THREE.Group(); m.add(body);
    const abd = mesh(new THREE.SphereGeometry(0.055, 32, 24), fur, body, [0, 0.062, -0.045]);
    abd.scale.set(1, 0.82, 1.15);
    mesh(new THREE.SphereGeometry(0.042, 32, 24), fur, body, [0, 0.056, 0.035]).scale.set(1, 0.8, 1.05);
    const eyeM = std('#120a06', { roughness: 0.15 }), shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    [-1, 1].forEach(s => {
      mesh(new THREE.SphereGeometry(0.0085, 16, 12), eyeM, body, [s * 0.016, 0.074, 0.068]);
      mesh(new THREE.SphereGeometry(0.0025, 8, 6), shine, body, [s * 0.016 + 0.003, 0.078, 0.075], null, false);
      mesh(new THREE.SphereGeometry(0.008, 12, 8), std('#e98f8f', { roughness: 0.9 }), body, [s * 0.027, 0.06, 0.064]).scale.set(1, 0.6, 0.4);
      mesh(new THREE.SphereGeometry(0.01, 12, 10), fur, body, [s * 0.012, 0.032, 0.07]);
    });
    mesh(new THREE.TorusGeometry(0.007, 0.0016, 6, 14, Math.PI), std('#2a160c'), body, [0, 0.062, 0.074], [0, 0, Math.PI]);
    const hat = new THREE.Group(); hat.position.set(0, 0.086, 0.03); hat.rotation.set(-0.15, 0, -0.35); body.add(hat);
    const red = std('#b3262e', { roughness: 0.8 }), fluff = std('#fbf7f0', { roughness: 1 });
    mesh(new THREE.ConeGeometry(0.028, 0.055, 24), red, hat, [0, 0.0275, 0]);
    mesh(new THREE.TorusGeometry(0.027, 0.006, 10, 24), fluff, hat, [0, 0.002, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.SphereGeometry(0.009, 12, 10), fluff, hat, [0, 0.057, 0]);
    const hips = [], band = std('#e6d3b0', { roughness: 1 });
    [-1, 1].forEach(s => {
      for (let i = 0; i < 4; i++) {
        const th = (i - 1.5) * 0.45;
        const leg = new THREE.Group();
        leg.position.set(s * 0.028, 0.038, 0.055 - i * 0.022);
        leg.rotation.y = s > 0 ? th : Math.PI - th;
        body.add(leg);
        const hip = new THREE.Group(); hip.rotation.z = 0.55; leg.add(hip);
        mesh(new THREE.CylinderGeometry(0.0075, 0.007, 0.06, 10), fur, hip, [0.03, 0, 0], [0, 0, -Math.PI / 2]);
        const knee = new THREE.Group(); knee.position.x = 0.06; knee.rotation.z = -1.5; hip.add(knee);
        mesh(new THREE.SphereGeometry(0.0085, 10, 8), band, knee);
        mesh(new THREE.CylinderGeometry(0.0068, 0.005, 0.07, 10), fur, knee, [0.035, 0, 0], [0, 0, -Math.PI / 2]);
        hips.push(hip);
      }
    });

    const hearts = [];
    let s = 0, sv = 0, wig = 0, count = 0, finished = false, t = 0;
    o.down = (e, ctx) => {
      sv += 5; wig = 1; count++;
      A.squeak();
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.heart, transparent: true, depthWrite: false }));
      sp.position.set((Math.random() - 0.5) * 0.06, 0.12, 0.04); sp.scale.setScalar(0.03);
      m.add(sp); hearts.push({ sp, life: 1 });
      if (count >= 4 && !finished) { finished = true; setTimeout(ctx.finish, 900); }
    };
    o.update = dt => {
      t += dt;
      sv += (-90 * s - 9 * sv) * dt; s += sv * dt;
      body.scale.set(1 + s * 0.1, 1 - s * 0.16, 1 + s * 0.1);
      abd.scale.y = 0.82 + Math.sin(t * 2.2) * 0.02;
      wig = Math.max(0, wig - dt * 1.2);
      hips.forEach((hp, i) => { hp.rotation.z = 0.55 + Math.sin(t * 28 + i * 1.3) * 0.32 * wig; });
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i];
        h.life -= dt * 0.9;
        h.sp.position.y += dt * 0.08;
        h.sp.material.opacity = Math.max(0, h.life);
        if (h.life <= 0) { m.remove(h.sp); h.sp.material.dispose(); hearts.splice(i, 1); }
      }
    };
    return o;
  }

  /* ---------------- cocoa mug ---------------- */
  function cocoa() {
    const o = base('cocoa', 0.2, 'Stir the cocoa: drag in circles around the mug');
    o.tilt = 0.75; o.height = 0.12;
    const { m } = o;
    const pts = [[0, 0], [0.05, 0], [0.054, 0.004], [0.056, 0.1], [0.052, 0.104], [0.049, 0.1], [0.047, 0.012], [0, 0.012]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(pts, 48), std('#2d6a45', { roughness: 0.28, side: THREE.DoubleSide }), m);
    mesh(new THREE.CylinderGeometry(0.0565, 0.0563, 0.014, 48, 1, true), std('#f1e2bf', { roughness: 0.35 }), m, [0, 0.074, 0]);
    mesh(new THREE.TorusGeometry(0.028, 0.008, 12, 24, Math.PI), std('#2d6a45', { roughness: 0.28 }), m, [0.054, 0.055, 0], [0, 0, -Math.PI / 2]);
    const surf = mesh(new THREE.CircleGeometry(0.0475, 40), std('#ffffff', { map: T.swirl, roughness: 0.35 }), m, [0, 0.085, 0], [-Math.PI / 2, 0, 0], false);
    const spoon = new THREE.Group(); m.add(spoon);
    const steel = std('#d9dce2', { metalness: 0.6, roughness: 0.3 });
    mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.13, 10), steel, spoon, [0.022, 0.13, 0], [0, 0, 0.32]);
    mesh(new THREE.SphereGeometry(0.009, 12, 8), steel, spoon, [0.003, 0.075, 0]).scale.set(1, 0.4, 1.4);

    const steam = [0, 1, 2].map(i => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
      m.add(sp); return { sp, t: i * 0.9 };
    });
    const mallows = [];
    const circ = circler();
    let acc = 0, phase = 'stir', drops = 0, finished = false, drag = false, sndT = 0;
    const center = () => m.localToWorld(new V3(0, 0.085, 0));
    o.down = (e, ctx) => {
      if (phase === 'stir') { circ.reset(); drag = true; return; }
      if (phase === 'drop' && drops < 3) {
        drops++;
        const mm = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.016, 16), std(drops === 2 ? '#ffd6df' : '#fff7f0', { roughness: 0.9 }), m,
          [(Math.random() - 0.5) * 0.04, 0.24, (Math.random() - 0.5) * 0.04], [Math.random(), Math.random(), 0]);
        mallows.push({ mm, vy: 0, landed: false, ph: Math.random() * 6 });
        ctx.setHint(drops < 3 ? `Tap to drop in marshmallows (${drops} of 3)` : 'Perfect.');
        if (drops >= 3 && !finished) { finished = true; setTimeout(ctx.finish, 1400); }
      }
    };
    o.up = () => { drag = false; };
    o.move = (e, ctx) => {
      if (!drag || phase !== 'stir') return;
      const c = ctx.project(center());
      const d = circ.step(e.clientX, e.clientY, c.x, c.y);
      if (Math.abs(d) > 1) return;
      acc += Math.abs(d);
      surf.rotation.z += d; spoon.rotation.y -= d;
      const now = performance.now();
      if (now - sndT > 260) { sndT = now; A.rustle(0.25, 0.03, 700); }
      if (acc >= Math.PI * 4) { phase = 'drop'; drag = false; ctx.setHint('Tap to drop in marshmallows (0 of 3)'); }
    };
    o.update = (dt) => {
      steam.forEach(s => {
        s.t = (s.t + dt) % 2.7;
        const k = s.t / 2.7;
        s.sp.position.set(Math.sin(s.t * 2 + k) * 0.012, 0.1 + k * 0.14, 0);
        s.sp.scale.setScalar(0.04 + k * 0.06);
        s.sp.material.opacity = Math.sin(k * Math.PI) * 0.22;
      });
      mallows.forEach(ml => {
        if (!ml.landed) {
          ml.vy -= 1.6 * dt; ml.mm.position.y += ml.vy * dt;
          if (ml.mm.position.y <= 0.09) { ml.mm.position.y = 0.09; ml.landed = true; A.plop(); }
        } else {
          ml.ph += dt * 2;
          ml.mm.position.y = 0.09 + Math.sin(ml.ph) * 0.002;
          ml.mm.rotation.x += (Math.PI / 2 - ml.mm.rotation.x) * Math.min(1, dt * 3);
        }
      });
    };
    return o;
  }

  return [globe(), music(), photo(), rocket(), cocoa()];
}
