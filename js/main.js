import * as THREE from 'three';
import { CONTENT } from './content.js';
import * as A from './audio.js';
import * as TX from './textures.js';
import { makeGifts } from './gifts.js';
import { RoomEnvironment } from '../vendor/three/addons/RoomEnvironment.js';

const $ = id => document.getElementById(id);
const V3 = THREE.Vector3;
const ease = {
  io: k => k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2,
  out: k => 1 - (1 - k) ** 3,
  back: k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2
};

/* ---------- renderer ---------- */
const canvas = $('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  $('nogl').hidden = false; $('intro').hidden = true;
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#120c08');
scene.fog = new THREE.Fog('#120c08', 4, 9);
const camera = new THREE.PerspectiveCamera(50, 1, 0.02, 30);
{
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.28;
}
const fillLight = new THREE.PointLight('#ffe6c8', 0, 2.5, 1.5);
scene.add(camera); camera.add(fillLight); fillLight.position.set(0, 0.25, 0.1);

/* ---------- fonts first, so the tag and caption use handwriting ---------- */
await Promise.race([
  Promise.all([document.fonts.load(`700 80px ${TX.HAND}`), document.fonts.load(`600 60px ${TX.HAND}`)]).catch(() => {}),
  new Promise(r => setTimeout(r, 2500))
]);

const T = {
  wood: TX.woodTex(), paper: TX.paperTex(), inside: TX.insideTex(), wall: TX.wallTex(),
  tag: TX.tagTex(CONTENT.to, CONTENT.from), caption: TX.captionTex(CONTENT.photoCaption),
  glow: TX.glowTex(), dot: TX.dotTex(), heart: TX.heartTex(), star: TX.starTex(), fuzz: TX.fuzzTex(),
  swirl: TX.swirlTex(), window: TX.windowTex(), photoFallback: TX.photoFallbackTex(), softRect: TX.softRectTex()
};
const PHOTOS = (CONTENT.photos || []).filter(p => p && p.src);

/* ---------- camera framing ---------- */
const TY = 0.76;
const TARGET = new V3(0, TY - 0.02, -0.12);
const VIEW = new V3(0, -0.83, -1.6).normalize();
const camBase = new V3(), lookBase = new V3();
let baseFov = 50;
function fit() {
  const w = innerWidth, h = innerHeight, a = w / h;
  renderer.setSize(w, h, false);
  camera.aspect = a;
  const halfW = a < 1 ? 0.6 : 1.0;
  const need = 2 * Math.atan(Math.tan(Math.atan(halfW / 1.8)) / a) * 180 / Math.PI;
  camera.fov = baseFov = Math.min(66, Math.max(46, need));
  const t = Math.tan(camera.fov * Math.PI / 360) * a;
  const dist = Math.max(1.8, halfW / t);
  camBase.copy(TARGET).addScaledVector(VIEW, -dist);
  // On tall screens, tip the view up a little: the table sits lower and the photo wall shows above it.
  lookBase.copy(TARGET);
  if (a < 1) lookBase.y += Math.min(0.32, (1 / a - 1) * 0.22);
  scene.fog.near = dist + 2; scene.fog.far = dist + 7;
  camera.updateProjectionMatrix();
}
fit();
camera.position.copy(camBase); camera.lookAt(lookBase);

/* where things stand in the room */
const WALL_Z = -2.0;
const TREE = new V3(-1.35, 0, -1.45);
const TREE_FACE = Math.atan2(camBase.x - TREE.x, camBase.z - TREE.z); // the side of the tree that faces you
// [radius, height, centre height] for each layer of branches, bottom to top
const TIERS = [[0.6, 0.55, 0.48], [0.52, 0.5, 0.78], [0.44, 0.46, 1.05], [0.36, 0.42, 1.31], [0.27, 0.36, 1.55], [0.18, 0.3, 1.77]];
const TREE_TOP = 1.92;
function treeR(y) {
  let r = 0;
  TIERS.forEach(([tr, h, cy]) => { const top = cy + h / 2; if (y >= cy - h / 2 && y <= top) r = Math.max(r, tr * (top - y) / h); });
  return r;
}
// picture frames on the wall: centre, and the most room each frame may take
const FRAME_SLOTS = [
  { x: -0.79, y: 1.07, w: 0.26, h: 0.35, wood: 'walnut', tilt: 0.012 },
  { x: -0.4, y: 1.085, w: 0.38, h: 0.3, wood: 'gold', tilt: -0.008 },
  { x: -0.01, y: 1.07, w: 0.26, h: 0.35, wood: 'cream', tilt: 0.006 },
  { x: 1.99, y: 1.06, w: 0.3, h: 0.4, wood: 'walnut', tilt: -0.01 }
];
// photo ornaments on the tree: [height, turn away from the front]
const ORN_SPOTS = [[0.86, -0.32], [1.17, 0.34], [0.64, 0.5], [1.44, -0.12], [1.66, 0.28], [0.98, 0.95]];
addEventListener('resize', () => { fit(); if (cur && mode !== 'busy') placeInspect(cur, true); });

/* ---------- lights ---------- */
scene.add(new THREE.HemisphereLight('#ffd9b5', '#2a170c', 0.45));
const lamp = new THREE.SpotLight('#ffe2bd', 15, 8, 0.75, 0.7, 1.2);
lamp.position.set(0.5, 2.8, 0.9);
lamp.target.position.set(0, TY, -0.15);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.bias = -0.0004;
lamp.shadow.normalBias = 0.01;
lamp.shadow.camera.near = 0.5; lamp.shadow.camera.far = 6;
scene.add(lamp, lamp.target);
const cool = new THREE.DirectionalLight('#8fb0ff', 0.35);
cool.position.set(1.2, 2, -3); scene.add(cool);

const glowMat = c => new THREE.SpriteMaterial({ map: T.glow, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });

/* ---------- room ---------- */
const twinkles = [];
let flame, flameGlow, candle, tree;
{
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 1.8), new THREE.MeshStandardMaterial({ map: T.wood, color: '#e0cdb8', roughness: 0.6 }));
  top.position.set(0, TY - 0.03, -0.1); top.receiveShadow = true; scene.add(top);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), std('#24160d', { roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  [[-1.2, -0.9], [1.2, -0.9], [-1.2, 0.7], [1.2, 0.7]].forEach(([x, z]) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, TY - 0.06, 0.08), std('#4e2e1c'));
    l.position.set(x, (TY - 0.06) / 2, z); scene.add(l);
  });

  const wz = -2.0, wx0 = 0.2, wx1 = 1.5, wy0 = 0.8, wy1 = 1.95;
  const shape = new THREE.Shape();
  shape.moveTo(-5, 0); shape.lineTo(5, 0); shape.lineTo(5, 4); shape.lineTo(-5, 4); shape.lineTo(-5, 0);
  const hole = new THREE.Path();
  hole.moveTo(wx0, wy0); hole.lineTo(wx0, wy1); hole.lineTo(wx1, wy1); hole.lineTo(wx1, wy0); hole.lineTo(wx0, wy0);
  shape.holes.push(hole);
  const wallGeo = new THREE.ShapeGeometry(shape);
  const uv = wallGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 5) / 10, uv.getY(i) / 4);
  const wall = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.9 }));
  wall.position.z = wz; scene.add(wall);
  const frameM = std('#5a3622', { roughness: 0.6 });
  const fr = (w, h, x, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), frameM); b.position.set(x, y, wz + 0.02); scene.add(b); };
  const cx = (wx0 + wx1) / 2, cy = (wy0 + wy1) / 2;
  fr(wx1 - wx0 + 0.12, 0.06, cx, wy0); fr(wx1 - wx0 + 0.12, 0.06, cx, wy1);
  fr(0.06, wy1 - wy0, wx0, cy); fr(0.06, wy1 - wy0, wx1, cy);
  fr(0.035, wy1 - wy0, cx, cy); fr(wx1 - wx0, 0.035, cx, cy);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(wx1 - wx0 + 0.24, 0.04, 0.2), frameM);
  sill.position.set(cx, wy0 - 0.04, wz + 0.08); scene.add(sill);
  const view = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.65), new THREE.MeshBasicMaterial({ map: T.window, fog: false }));
  view.position.set(cx, cy, wz - 0.45); scene.add(view);

  /* the tree: layers of branches with droopy, uneven tips */
  tree = new THREE.Group(); tree.position.copy(TREE); tree.scale.setScalar(0.92); scene.add(tree);
  const needles = std('#1d4a32', { roughness: 0.9 });
  TIERS.forEach(([r, h, y], i) => {
    const geo = new THREE.ConeGeometry(r, h, 48, 3);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), yy = p.getY(k), z = p.getZ(k);
      if (Math.hypot(x, z) < 1e-5) continue;
      const w = (h / 2 - yy) / h, tip = 0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 11 + i * 1.7);
      const s = 1 + 0.08 * tip * w;
      p.setXYZ(k, x * s, yy - 0.04 * tip * w * w, z * s);
    }
    geo.computeVertexNormals();
    const c = new THREE.Mesh(geo, needles); c.position.y = y; c.rotation.y = i * 0.7; tree.add(c);
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.35, 12), std('#4e2e1c')); trunk.position.y = 0.17; tree.add(trunk);
  const onTree = (y, a, out = 0) => { const r = treeR(y) * 1.05 + out; return new V3(Math.sin(a) * r, y, Math.cos(a) * r); };
  const cols = ['#ffcf6e', '#ff7a7a', '#ffe9b0', '#8fd07a'];
  const rnd = TX.rng(7);
  for (let i = 0; i < 54; i++) {
    const sp = new THREE.Sprite(glowMat(cols[i % cols.length]));
    sp.position.copy(onTree(0.3 + rnd() * 1.55, rnd() * Math.PI * 2, 0.012)); sp.scale.setScalar(0.085);
    sp.userData.ph = rnd() * 6; tree.add(sp); twinkles.push(sp);
  }
  /* glass baubles */
  const baubleM = ['#b3262e', '#d4ad5c', '#f1e2bf', '#b3262e', '#c98a2e'].map(c => std(c, { roughness: 0.22, metalness: 0.35 }));
  for (let i = 0; i < 22; i++) {
    const y = 0.3 + (i / 22) * 1.45 + rnd() * 0.05, a = TREE_FACE + (rnd() - 0.5) * 3.6 + i * 2.4;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.019 + rnd() * 0.01, 16, 12), baubleM[i % baubleM.length]);
    b.position.copy(onTree(y, a, 0.012)); tree.add(b);
  }
  /* a gold star on top */
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, rr = i % 2 ? 0.028 : 0.068;
    starShape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * rr, Math.cos(a) * rr);
  }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 });
  starGeo.center();
  const topper = new THREE.Mesh(starGeo, std('#e8bf5a', { metalness: 0.7, roughness: 0.3, emissive: '#ffb020', emissiveIntensity: 0.55 }));
  topper.position.y = TREE_TOP + 0.05; topper.rotation.y = TREE_FACE; tree.add(topper);
  const topGlow = new THREE.Sprite(glowMat('#ffcf6e')); topGlow.position.y = TREE_TOP + 0.05; topGlow.scale.setScalar(0.42);
  topGlow.userData.ph = 0.4; tree.add(topGlow); twinkles.push(topGlow);

  /* string lights draped across the wall, above the pictures */
  const wirePts = [];
  for (let i = 0; i <= 26; i++) {
    const x = -2.6 + i * 0.2, y = 1.42 - 0.06 * Math.cos(((i % 6) / 6) * Math.PI * 2);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe0a0' }));
    b.position.set(x, y - 0.012, wz + 0.05); scene.add(b);
    wirePts.push(new V3(x, y, wz + 0.05));
    const sp = new THREE.Sprite(glowMat('#ffc070')); sp.position.copy(b.position); sp.scale.setScalar(0.16);
    sp.userData.ph = i; scene.add(sp); twinkles.push(sp);
  }
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 160, 0.0022, 5), std('#12261a')));

  /* a warm picture light over the frames */
  const pic = new THREE.PointLight('#ffd6a0', 0.9, 1.7, 1.4); pic.position.set(-0.4, 1.32, -1.62); scene.add(pic);

  /* candle */
  const cnd = new THREE.Group(); cnd.position.set(-0.95, TY, -0.6); scene.add(cnd);
  const brass = std('#c99a4c', { metalness: 0.8, roughness: 0.35 });
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.012, 32), brass); dish.position.y = 0.006; dish.castShadow = true; cnd.add(dish);
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.027, 0.13, 24), std('#f3e6cf', { roughness: 0.8 })); wax.position.y = 0.077; wax.castShadow = true; cnd.add(wax);
  flame = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffcf70' }));
  flame.scale.set(1, 2, 1); flame.position.y = 0.155; cnd.add(flame);
  flameGlow = new THREE.Sprite(glowMat('#ff9a40')); flameGlow.position.y = 0.16; flameGlow.scale.setScalar(0.22); cnd.add(flameGlow);
  candle = new THREE.PointLight('#ffa860', 0.7, 2.2, 1.6); candle.position.set(0, 0.2, 0); cnd.add(candle);

  /* a sprig of pine on the table */
  const sprig = new THREE.Group(); sprig.position.set(0.72, TY, 0.42); sprig.rotation.y = 0.6; scene.add(sprig);
  for (let i = 0; i < 9; i++) {
    const n = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.09, 6), std('#2a5e3d'));
    n.rotation.set(Math.PI / 2, 0, (i - 4) * 0.25); n.position.set((i - 4) * 0.018, 0.012, 0); n.castShadow = true; sprig.add(n);
  }
  [[-0.02, 0.01], [0.01, -0.02], [0.03, 0.015]].forEach(([x, z]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), std('#b3262e', { roughness: 0.3 }));
    b.position.set(x, 0.02, z); b.castShadow = true; sprig.add(b);
  });
}

/* snow falling past the window */
const snowN = 260, snowPos = new Float32Array(snowN * 3);
for (let i = 0; i < snowN; i++) {
  snowPos[i * 3] = 0.1 + Math.random() * 1.5; snowPos[i * 3 + 1] = 0.9 + Math.random() * 1.4; snowPos[i * 3 + 2] = -2.4 + Math.random() * 0.3;
}
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.018, map: T.dot, transparent: true, alphaTest: 0.3, fog: false })));

/* ---------- your photos: frames on the wall, ornaments on the tree ---------- */
const photoTargets = [];
const tagPhoto = (obj, i) => { obj.userData.photo = i; photoTargets.push(obj); };
// Slightly self-lit so faces read in the low, warm light of the room.
const photoMat = tex => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.22 });
const goldM = std('#d4ad5c', { metalness: 0.85, roughness: 0.3 });
const FRAME_M = {
  walnut: std('#5a3622', { roughness: 0.45 }),
  gold: std('#c99a4c', { metalness: 0.85, roughness: 0.32 }),
  cream: std('#efe4cc', { roughness: 0.6 })
};
const matM = std('#f3ead8', { roughness: 0.95 });
const frameShadowM = new THREE.MeshBasicMaterial({ map: T.softRect, transparent: true, opacity: 0.55, depthWrite: false });
const rectPath = (P, w, h) => { const p = new P(); p.moveTo(-w / 2, -h / 2); p.lineTo(w / 2, -h / 2); p.lineTo(w / 2, h / 2); p.lineTo(-w / 2, h / 2); p.lineTo(-w / 2, -h / 2); return p; };

function hangFrame(i, img) {
  const s = FRAME_SLOTS[i]; if (!s) return;
  const BW = 0.02, MAT = 0.018, edge = 2 * (BW + MAT), a = img.naturalWidth / img.naturalHeight;
  let pw = s.w - edge, ph = pw / a;
  if (ph > s.h - edge) { ph = s.h - edge; pw = ph * a; }
  const ow = pw + edge, oh = ph + edge;
  const g = new THREE.Group(); g.position.set(s.x, s.y, WALL_Z + 0.007); g.rotation.z = s.tilt || 0; scene.add(g);
  const shape = rectPath(THREE.Shape, ow, oh); shape.holes.push(rectPath(THREE.Path, ow - 2 * BW, oh - 2 * BW));
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }), FRAME_M[s.wood] || FRAME_M.walnut);
  g.add(frame);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(ow - 2 * BW + 0.004, oh - 2 * BW + 0.004), matM); mat.position.z = 0.004; g.add(mat);
  const tex = TX.photoTex(img, 720);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), photoMat(tex)); photo.position.z = 0.0055; g.add(photo);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(ow * 1.5, oh * 1.5), frameShadowM); sh.position.set(0.01, -0.016, -0.0045); g.add(sh);
  [frame, mat, photo].forEach(o => tagPhoto(o, i));
}

function hangOrnament(i, img, crop) {
  const spot = ORN_SPOTS[i]; if (!spot) return;
  const [y, turn] = spot, a = TREE_FACE + turn, r = treeR(y) * 1.06 + 0.035, R = 0.044;
  const o = new THREE.Group();
  o.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
  o.rotation.set(-0.08, a, (i % 2 ? 1 : -1) * 0.07);
  const face = new THREE.Mesh(new THREE.CircleGeometry(R, 40), photoMat(TX.cropTex(img, crop, 256)));
  face.position.z = 0.0035; o.add(face);
  const back = new THREE.Mesh(new THREE.CircleGeometry(R, 40), goldM); back.rotation.y = Math.PI; back.position.z = -0.0035; o.add(back);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0055, 10, 48), goldM); o.add(rim);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.012, 16), goldM); cap.position.y = R + 0.008; o.add(cap);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0015, 6, 16), goldM); loop.position.y = R + 0.019; o.add(loop);
  tree.add(o);
  [face, rim].forEach(m => tagPhoto(m, i));
}

// Frames and ornaments appear as each photo arrives, so a slow connection never holds up the box.
PHOTOS.forEach((p, i) => {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => { hangFrame(i, img); hangOrnament(i, img, p.ornament); };
  img.src = p.src;
});

/* ---------- the box ---------- */
const S = 0.46, H = 0.3, LH = 0.065, LS = S + 0.014, HT = H + 0.006;
const box = new THREE.Group(); box.position.set(0, TY + 0.001, -0.1); scene.add(box);
const paperRep = (x, y) => { const t = T.paper.clone(); t.repeat.set(x, y); t.needsUpdate = true; return t; };
const outM = new THREE.MeshStandardMaterial({ map: paperRep(1, H / S), roughness: 0.55 });
const lidTopM = new THREE.MeshStandardMaterial({ map: T.paper, roughness: 0.55 });
const lidSideM = new THREE.MeshStandardMaterial({ map: paperRep(1, LH / LS), roughness: 0.55 });
const inM = new THREE.MeshStandardMaterial({ map: T.inside, roughness: 0.85, side: THREE.BackSide });
const inFront = new THREE.MeshStandardMaterial({ map: T.inside, roughness: 0.85 });
const floorP = new THREE.Mesh(new THREE.PlaneGeometry(S, S), inFront);
floorP.rotation.x = -Math.PI / 2; floorP.position.y = 0.002; floorP.receiveShadow = true; box.add(floorP);

const walls = [];
for (let k = 0; k < 4; k++) {
  const ang = k * Math.PI / 2, pivot = new THREE.Group();
  pivot.rotation.order = 'YXZ'; pivot.rotation.y = ang;
  pivot.position.set(Math.sin(ang) * S / 2, 0, Math.cos(ang) * S / 2);
  const geo = new THREE.PlaneGeometry(S, H, 1, 16); geo.translate(0, H / 2, 0);
  const base = geo.attributes.position.array.slice();
  const o = new THREE.Mesh(geo, outM), i = new THREE.Mesh(geo, inM);
  [o, i].forEach(mm => { mm.castShadow = true; mm.receiveShadow = true; pivot.add(mm); });
  box.add(pivot);
  walls.push({ pivot, geo, base });
}
function bend(w, b) {
  const p = w.geo.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) { const v = w.base[i + 1] / H; p[i + 2] = -b * v * v * v; }
  w.geo.attributes.position.needsUpdate = true;
  w.geo.computeVertexNormals();
}

const lidPivot = new THREE.Group(); lidPivot.position.set(0, HT, -LS / 2); box.add(lidPivot);
const lid = new THREE.Mesh(new THREE.BoxGeometry(LS, LH, LS), [lidSideM, lidSideM, lidTopM, inFront, lidSideM, lidSideM]);
lid.position.set(0, -LH / 2, LS / 2); lid.castShadow = true; lid.receiveShadow = true; lidPivot.add(lid);
const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.1), new THREE.MeshStandardMaterial({ map: T.tag, roughness: 0.9 }));
tag.rotation.set(-Math.PI / 2, 0, 0.18); tag.position.set(0.12, LH / 2 + 0.0015, 0.14); tag.receiveShadow = true; lid.add(tag);

const ribbonM = new THREE.MeshStandardMaterial({ color: '#a3202b', roughness: 0.38, metalness: 0.05, transparent: true });
const ribbon = new THREE.Group(); box.add(ribbon);
const rb = (w, h, d, x, y, z, parent = ribbon) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ribbonM); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
};
const RW = 0.05;
rb(LS + 0.006, 0.004, RW, 0, HT + 0.002, 0);
rb(RW, 0.0045, LS + 0.006, 0, HT + 0.0022, 0);
for (let k = 0; k < 4; k++) {
  const ang = k * Math.PI / 2, s = Math.sin(ang), c = Math.cos(ang);
  const side = new THREE.Group(); side.rotation.y = ang; ribbon.add(side);
  rb(RW, LH, 0.004, 0, HT - LH / 2, LS / 2 + 0.002, side);
  rb(RW, HT - LH, 0.004, 0, (HT - LH) / 2, S / 2 + 0.002, side);
  void s; void c;
}
const bow = new THREE.Group(); bow.position.set(0, HT + 0.004, 0); ribbon.add(bow);
const knot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 20, 14), ribbonM); knot.scale.set(1.2, 0.8, 1); knot.position.y = 0.012; bow.add(knot);
const loops = [-1, 1].map(sd => {
  const l = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 10, 28), ribbonM);
  l.position.set(sd * 0.045, 0.03, 0); l.scale.set(1, 0.62, 0.55); l.rotation.z = sd * 0.35; l.castShadow = true; bow.add(l); return l;
});
const tails = [-1, 1].map(sd => {
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.003, 0.13), ribbonM);
  t.position.set(sd * 0.03, 0.003, 0.06); t.rotation.y = -sd * 0.45; t.castShadow = true; bow.add(t); return t;
});

/* ---------- gifts ---------- */
const gifts = makeGifts(T, CONTENT);
const SLOTS = { globe: [0, -0.1], rocket: [0, 0.28], music: [-0.38, -0.1], cocoa: [0.38, -0.1], photo: [0, -0.48] };
gifts.forEach(gf => {
  gf.g.visible = false;
  const [x, z] = SLOTS[gf.id];
  gf.slot = new V3(x, TY + 0.002, z);
  gf.slotQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(camBase.x - x, camBase.z - z), 0));
  gf.hov = 0;
  gf.g.traverse(o => { if (o.isMesh) o.castShadow = o.castShadow !== false; });
  scene.add(gf.g);
  const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.star, transparent: true, depthWrite: false, opacity: 0 }));
  st.scale.setScalar(0.06); gf.star = st; scene.add(st);
});

/* ---------- tweens ---------- */
const tweens = [];
const tween = (dur, fn, ez = ease.io) => new Promise(res => tweens.push({ t: 0, dur, fn, ez, res }));
const wait = s => tween(s, () => {});

/* ---------- ui helpers ---------- */
const hintEl = $('hint');
let hintNow = '';
function setHint(t) { hintNow = t || ''; hintEl.textContent = hintNow; hintEl.hidden = !hintNow; }
function tableHint() {
  const n = gifts.filter(g => g.done).length;
  if (n === gifts.length) return PHOTOS.length ? 'Pick up any gift, or tap a photo on the wall' : 'Pick up any gift to play again';
  return n ? 'Pick up another gift' : 'Pick up a gift';
}
function setProgress() {
  const n = gifts.filter(g => g.done).length;
  $('prog').textContent = `${n} of ${gifts.length} gifts opened`;
}

/* ---------- picking ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
ray.params.Points.threshold = 0.004; // the default (a whole metre) let the globe's snowflakes catch taps meant for other things
function hits(e, objs) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(objs, true);
}
// What's under the pointer: a gift on the table, or one of the photos around the room.
function pickAt(e, withGifts = true) {
  const objs = withGifts ? gifts.filter(g => g.g.visible).map(g => g.g).concat(photoTargets) : photoTargets;
  const h = hits(e, objs)[0];
  if (!h) return {};
  let o = h.object;
  while (o && !o.userData.gift && o.userData.photo === undefined) o = o.parent;
  if (!o) return {};
  if (o.userData.gift) return { gift: gifts.find(g => g.id === o.userData.gift) };
  return { photo: o.userData.photo };
}
const project = v => {
  const p = v.clone().project(camera);
  return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight };
};

/* ---------- state ---------- */
let mode = 'intro', cur = null, drag = null, ribbonP = 0, lift = 0;
function finishGift(g) {
  if (!g || g.done) return;
  if (cur !== g || mode !== 'inspect') return; // still pending: it finishes the next time it's picked up
  g.done = true; g.pending = false; $('back').hidden = true; setHint('');
  A.chime();
  setTimeout(showNote, 600);
}
const ctx = {
  project,
  setHint,
  finish: () => finishGift(cur),
  // A gift calls this when you've finished playing with it. The way back to the table is hidden
  // for that moment, so the note can't be skipped by accident.
  finishIn: ms => {
    const g = cur; if (!g || g.done || g.pending) return;
    g.pending = true; $('back').hidden = true;
    setTimeout(() => finishGift(g), ms);
  }
};

function start() {
  if (mode !== 'intro') return;
  A.initAudio();
  document.activeElement?.blur();
  $('intro').classList.add('gone');
  setTimeout(() => { $('intro').hidden = true; }, 900);
  $('hud').hidden = false;
  mode = 'ribbon';
  setHint('Pull the bow to untie the ribbon');
}

/* untie */
function updateRibbon() {
  const p = Math.min(1, ribbonP);
  loops.forEach((l, i) => {
    const sd = i ? 1 : -1;
    l.scale.set(1 - p * 0.75, 0.62 * (1 - p * 0.6), 0.55);
    l.rotation.z = sd * (0.35 + p * 0.9);
    l.position.x = sd * (0.045 - p * 0.02);
  });
  tails.forEach((t, i) => { const sd = i ? 1 : -1; t.position.x = sd * (0.03 + p * 0.05); t.rotation.y = -sd * (0.45 + p * 0.5); });
  knot.scale.set(1.2 * (1 - p * 0.5), 0.8 * (1 - p * 0.5), 1 - p * 0.5);
}
async function untie() {
  mode = 'busy'; setHint('');
  A.rustle(0.8, 0.14, 2200);
  const kids = ribbon.children.map(c => ({ c, p: c.position.clone() }));
  await tween(1, k => {
    kids.forEach(({ c, p }) => {
      const out = new V3(p.x, 0, p.z).normalize().multiplyScalar(k * 0.25);
      c.position.set(p.x + (isFinite(out.x) ? out.x : 0), p.y + k * 0.08, p.z + (isFinite(out.z) ? out.z : 0));
    });
    ribbonM.opacity = 1 - k;
  }, ease.out);
  box.remove(ribbon);
  mode = 'lid';
  setHint('Push the lid up to open it');
}

/* lid */
function setLift(v) { lift = v; lidPivot.rotation.x = -v * 1.15; lidPivot.position.y = HT + v * 0.02; }
async function openLid() {
  mode = 'busy'; setHint('');
  const from = lift;
  await tween(0.35, k => setLift(from + (1.45 - from) * k), ease.out);
  A.thump();
  scene.attach(lid);
  const p0 = lid.position.clone(), q0 = lid.quaternion.clone();
  const p1 = new V3(0.98, TY + LH / 2 + 0.001, -0.62), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.35, 0));
  await tween(0.9, k => {
    lid.position.lerpVectors(p0, p1, k); lid.position.y += Math.sin(k * Math.PI) * 0.25;
    lid.quaternion.slerpQuaternions(q0, q1, k);
  }, ease.io);
  A.thump();
  unfold();
}

/* unfold like a paper flower, then the gifts settle */
async function unfold() {
  A.rustle(1.4, 0.12, 3000);
  walls.forEach((w, i) => {
    tween(1.3 + i * 0.05, k => {
      const kk = Math.max(0, Math.min(1, (k * (1.3 + i * 0.05) - i * 0.12) / 1.3));
      w.pivot.rotation.x = ease.back(kk) * (Math.PI / 2 - 0.02);
      bend(w, Math.sin(kk * Math.PI) * 0.12 + kk * 0.03);
    }, k => k);
  });
  gifts.forEach(g => {
    g.g.visible = true; g.g.position.set(0, TY + 0.01, -0.1); g.g.scale.setScalar(0.4); g.g.quaternion.copy(g.slotQ);
  });
  await wait(0.35);
  const order = ['globe', 'music', 'cocoa', 'rocket', 'photo'];
  await Promise.all(order.map((id, i) => {
    const g = gifts.find(x => x.id === id);
    const p0 = new V3(0, TY + 0.01, -0.1);
    return wait(i * 0.18).then(() => tween(1.0, k => {
      g.g.position.lerpVectors(p0, g.slot, ease.io(k));
      g.g.position.y += Math.sin(k * Math.PI) * 0.32;
      const sq = k > 0.85 ? 1 - Math.sin((k - 0.85) / 0.15 * Math.PI) * 0.12 : 1;
      g.g.scale.set(0.4 + 0.6 * k, (0.4 + 0.6 * k) * sq, 0.4 + 0.6 * k);
    }, k => k)).then(() => { g.g.scale.setScalar(1); A.tick(); });
  }));
  mode = 'table';
  setProgress(); $('prog').hidden = false;
  setHint('Pick up a gift');
  if (PHOTOS.length) setTimeout(() => photosBtn.classList.add('nudge'), 600);
}

/* inspecting a gift */
function inspectPose(g) {
  const fwd = new V3(); camera.getWorldDirection(fwd);
  const a = camera.aspect, tanH = Math.tan(camera.fov * Math.PI / 360);
  const d = Math.max(0.3, g.size / (0.75 * 2 * tanH * a), g.size / (0.5 * 2 * tanH));
  const up = new V3(0, 1, 0).applyQuaternion(camera.quaternion);
  const q = camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(g.tilt, g.yaw, 0)));
  const p = camera.position.clone().addScaledVector(fwd, d).addScaledVector(up, d * tanH * 0.3);
  p.sub(new V3(0, g.height / 2, 0).applyQuaternion(q));
  return { p, q };
}
function placeInspect(g) { const { p, q } = inspectPose(g); g.g.position.copy(p); g.g.quaternion.copy(q); }
async function pickUp(g) {
  mode = 'busy'; cur = g; setHint('');
  g.hov = 0; g.h.position.y = 0; g.h.scale.setScalar(1);
  g.onPick();
  g.g.traverse(o => { if (o.isMesh) { o.userData.cs = o.castShadow; o.castShadow = false; } });
  A.rustle(0.25, 0.05, 1600);
  camera.position.copy(camBase); camera.lookAt(lookBase); look.copy(lookBase);
  camera.fov = baseFov; camera.updateProjectionMatrix();
  const { p, q } = inspectPose(g), p0 = g.g.position.clone(), q0 = g.g.quaternion.clone();
  await tween(0.7, k => {
    g.g.position.lerpVectors(p0, p, k); g.g.position.y += Math.sin(k * Math.PI) * 0.08;
    g.g.quaternion.slerpQuaternions(q0, q, k);
  });
  mode = 'inspect';
  $('back').hidden = !!g.pending;
  focusOn(true);
  setHint(g.done ? 'Play as long as you like' : g.hint);
  if (g.pending && !g.done) setTimeout(() => finishGift(g), 500);
}
async function putBack() {
  const g = cur; if (!g) return;
  mode = 'busy'; $('back').hidden = true; setHint('');
  focusOn(false);
  const p0 = g.g.position.clone(), q0 = g.g.quaternion.clone();
  await tween(0.7, k => {
    g.g.position.lerpVectors(p0, g.slot, k); g.g.position.y += Math.sin(k * Math.PI) * 0.06;
    g.g.quaternion.slerpQuaternions(q0, g.slotQ, k);
  });
  g.onPut(); A.tick();
  g.g.traverse(o => { if (o.isMesh && o.userData.cs !== undefined) o.castShadow = o.userData.cs; });
  cur = null;
  setProgress();
  const n = gifts.filter(x => x.done).length;
  if (n === gifts.length && !finaleShown) { finale(); return; }
  mode = 'table';
  setHint(tableHint());
}

function focusOn(on) {
  $('focus').classList.toggle('on', on);
  const f0 = fillLight.intensity, f1 = on ? 0.9 : 0;
  tween(0.6, k => { fillLight.intensity = f0 + (f1 - f0) * k; });
}

/* notes */
function showNote() {
  mode = 'note';
  $('noteTxt').textContent = CONTENT.notes[cur.id];
  $('noteSig').textContent = '— ' + CONTENT.from;
  $('note').hidden = false;
  $('noteDone').focus({ preventScroll: true });
}
$('noteDone').addEventListener('click', () => { $('note').hidden = true; putBack(); });
$('back').addEventListener('click', () => { if (mode === 'inspect') putBack(); });

/* finale */
let finaleShown = false;
async function finale() {
  finaleShown = true; mode = 'finale'; setHint('');
  A.finaleTune();
  const i0 = lamp.intensity;
  tween(2.5, k => { lamp.intensity = i0 * (1 + k * 0.35); renderer.toneMappingExposure = 1.1 + k * 0.15; });
  await wait(1.4);
  $('finTitle').textContent = CONTENT.finale.title;
  $('finMsg').textContent = CONTENT.finale.message;
  $('finSig').textContent = '— ' + CONTENT.from;
  $('finale').hidden = false;
  $('finClose').focus({ preventScroll: true });
}
// The photo taped to the letter: the same one the instant photo develops.
{
  const img = $('finImg');
  img.onerror = () => { $('finSnap').hidden = true; };
  img.src = CONTENT.photo;
  img.alt = CONTENT.photoCaption || '';
  $('finCap').textContent = CONTENT.photoCaption || '';
}
$('again').addEventListener('click', () => location.reload());
$('finClose').addEventListener('click', () => { $('finale').hidden = true; mode = 'table'; setHint(tableHint()); document.activeElement?.blur(); });

/* ---------- the photo viewer ---------- */
const viewer = $('viewer'), vPrint = $('vPrint'), vImg = $('vImg');
let viewIdx = 0, viewFrom = null;
function showPhoto(i, dir = 0) {
  viewIdx = (i + PHOTOS.length) % PHOTOS.length;
  const p = PHOTOS[viewIdx];
  vImg.src = p.src;
  vImg.alt = p.caption || 'A photo';
  $('vCap').textContent = p.caption || '';
  $('vCount').textContent = `${viewIdx + 1} of ${PHOTOS.length}`;
  vPrint.style.setProperty('--rot', (viewIdx % 2 ? 1.4 : -1.6) + 'deg');
  vPrint.style.setProperty('--dx', (dir * 60) + 'px');
  vPrint.classList.remove('pop'); void vPrint.offsetWidth; vPrint.classList.add('pop');
  if (dir) A.rustle(0.18, 0.05, 2600);
}
function openViewer(i) {
  if (!PHOTOS.length || mode === 'viewer') return;
  viewFrom = { mode, hint: hintNow };
  mode = 'viewer'; drag = null; setHint('');
  canvas.style.cursor = '';
  gifts.forEach(x => { x.hovT = 0; });
  showPhoto(i);
  viewer.hidden = false;
  A.rustle(0.3, 0.06, 2000);
  $('vClose').focus({ preventScroll: true });
}
function closeViewer() {
  if (mode !== 'viewer') return;
  viewer.hidden = true;
  mode = viewFrom.mode; setHint(viewFrom.hint);
  document.activeElement?.blur();
  A.tick();
}
$('vClose').addEventListener('click', closeViewer);
$('vPrev').addEventListener('click', () => showPhoto(viewIdx - 1, -1));
$('vNext').addEventListener('click', () => showPhoto(viewIdx + 1, 1));
{
  let sw = null;
  viewer.addEventListener('pointerdown', e => { sw = { x: e.clientX, y: e.clientY }; });
  viewer.addEventListener('pointerup', e => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) showPhoto(viewIdx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 10 && e.target === viewer) closeViewer();
  });
  viewer.addEventListener('pointercancel', () => { sw = null; });
}
addEventListener('keydown', e => {
  if (mode === 'viewer') {
    if (e.key === 'Escape') { e.preventDefault(); closeViewer(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); showPhoto(viewIdx + 1, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); showPhoto(viewIdx - 1, -1); }
  } else if (mode === 'wall') {
    if (e.key === 'Escape') leaveWall();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); wallPan += (e.key === 'ArrowLeft' ? -0.4 : 0.4) * wallHalf; }
    else if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON') { e.preventDefault(); openViewer(0); }
  }
});

/* ---------- the photo wall: the camera leans in for a closer look ---------- */
// The camera stands back from the wall; on narrow screens it zooms in (a longer lens) so the
// frames aren't tiny, and you drag to look along the wall.
const WALL_D = 2.08, WALL_SPAN = [-2.15, 2.25];
let wallPan = 0, wallHalf = 1;
const photosBtn = $('photos');
// Show about the same height of wall on every screen: from the table edge to above the string lights.
const wallFov = () => Math.min(baseFov, 2 * Math.atan(0.88 / WALL_D) * 180 / Math.PI);
function wallRange() {
  wallHalf = Math.tan(wallFov() * Math.PI / 360) * camera.aspect * WALL_D;
  const lo = WALL_SPAN[0] + wallHalf, hi = WALL_SPAN[1] - wallHalf;
  return lo < hi ? [lo, hi] : [(lo + hi) / 2, (lo + hi) / 2];
}
function enterWall() {
  if (mode !== 'table') return;
  mode = 'wall';
  gifts.forEach(x => { x.hovT = 0; });
  photosBtn.classList.remove('nudge');
  const [lo, hi] = wallRange();
  wallPan = Math.max(lo, Math.min(hi, camera.aspect >= 1 ? -0.62 : -0.4));
  setHint(hi - lo > 0.3 ? 'Drag to look along the wall. Tap a photo to see it up close' : 'Tap a photo to see it up close');
  A.rustle(0.3, 0.04, 1400);
}
function leaveWall() {
  if (mode !== 'wall') return;
  mode = 'table'; drag = null;
  setHint(tableHint());
}
photosBtn.addEventListener('click', () => {
  if (mode === 'table') enterWall(); else if (mode === 'wall') leaveWall();
  photosBtn.blur();
});

/* ---------- pointer input ---------- */
let mx = 0, my = 0;
canvas.addEventListener('pointerdown', e => {
  A.initAudio();
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, lift0: lift, pan0: wallPan };
  if (mode === 'ribbon' || mode === 'lid') {
    if (!hits(e, [box]).length && !(mode === 'lid' && hits(e, [lid]).length)) {
      drag = null;
      const p = pickAt(e, false);
      if (p.photo !== undefined) openViewer(p.photo);
    }
  } else if (mode === 'table') {
    const p = pickAt(e);
    drag = null;
    if (p.gift) pickUp(p.gift);
    else if (p.photo !== undefined) openViewer(p.photo);
  } else if (mode === 'inspect') {
    cur.down(e, ctx);
  } else if (mode !== 'wall') {
    drag = null;
  }
});
canvas.addEventListener('pointermove', e => {
  mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
  if (mode === 'inspect') { cur.move(e, ctx); return; }
  if (mode === 'table') {
    const p = pickAt(e);
    gifts.forEach(x => { x.hovT = x === p.gift ? 1 : 0; });
    canvas.style.cursor = p.gift ? 'pointer' : p.photo !== undefined ? 'zoom-in' : '';
    return;
  }
  if (mode === 'wall') {
    if (drag) {
      drag.moved += Math.hypot(e.clientX - drag.x, e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY;
      const [lo, hi] = wallRange();
      wallPan = Math.max(lo, Math.min(hi, drag.pan0 - (e.clientX - drag.sx) / innerWidth * 2 * wallHalf));
      canvas.style.cursor = 'grabbing';
    } else canvas.style.cursor = pickAt(e, false).photo !== undefined ? 'zoom-in' : 'grab';
    return;
  }
  if (!drag) {
    let c = '';
    if (mode === 'ribbon' || mode === 'lid') c = hits(e, [box]).length ? 'grab' : pickAt(e, false).photo !== undefined ? 'zoom-in' : '';
    canvas.style.cursor = c;
    return;
  }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, d = Math.hypot(dx, dy);
  drag.x = e.clientX; drag.y = e.clientY; drag.moved += d;
  if (mode === 'ribbon') {
    ribbonP += d / 340; updateRibbon();
    if (d > 3 && Math.random() < 0.25) A.rustle(0.12, 0.05, 3500);
    if (ribbonP >= 1) { drag = null; untie(); }
  } else if (mode === 'lid') {
    setLift(Math.max(0, Math.min(1, drag.lift0 + (drag.sy - e.clientY) / 230)));
  }
});
const release = e => {
  if (mode === 'inspect') { cur.up(e, ctx); return; }
  if (!drag) return;
  const tap = drag.moved < 8;
  if (mode === 'wall') {
    drag = null;
    if (tap && e.type === 'pointerup') { const p = pickAt(e, false); if (p.photo !== undefined) openViewer(p.photo); }
    return;
  }
  if (mode === 'ribbon' && tap) {
    ribbonP += 0.25; updateRibbon(); A.rustle(0.2, 0.08, 3000);
    if (ribbonP >= 1) untie();
  } else if (mode === 'lid') {
    if (lift > 0.5 || tap) openLid();
    else { const f = lift; tween(0.35, k => setLift(f * (1 - k)), ease.out); }
  }
  drag = null;
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);

/* keyboard: Enter or Space advances the current step */
addEventListener('keydown', e => {
  if (e.target.tagName === 'BUTTON') return;
  if (e.key !== 'Enter' && e.key !== ' ') return;
  if (mode === 'ribbon') { e.preventDefault(); A.initAudio(); ribbonP += 0.34; updateRibbon(); A.rustle(0.2, 0.08, 3000); if (ribbonP >= 1) untie(); }
  else if (mode === 'lid') { e.preventDefault(); openLid(); }
  else if (mode === 'table') { const g = gifts.find(x => !x.done); if (g) { e.preventDefault(); pickUp(g); } }
});

$('start').addEventListener('click', start);
$('start').disabled = false;
$('start').textContent = 'Take a seat';
$('mute').addEventListener('click', () => {
  const m = !A.isMuted(); A.setMuted(m); A.initAudio();
  $('mute').textContent = m ? 'Sound off' : 'Sound on';
  $('mute').setAttribute('aria-pressed', String(m));
});

/* ---------- loop ---------- */
let lastT = performance.now(), t = 0;
const look = lookBase.clone(), goalPos = new V3(), goalLook = new V3();
const lgEl = photosBtn.querySelector('.lg'), smEl = photosBtn.querySelector('.sm');
function syncPhotosBtn() {
  const show = PHOTOS.length > 0 && (mode === 'table' || mode === 'wall');
  if (photosBtn.hidden === show) photosBtn.hidden = !show;
  const wall = mode === 'wall', lg = wall ? 'Back to the table' : 'Our photos', sm = wall ? 'Back' : 'Photos';
  if (lgEl.textContent !== lg) { lgEl.textContent = lg; smEl.textContent = sm; photosBtn.setAttribute('aria-pressed', String(wall)); }
}
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000)); lastT = now; t += dt;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.dur);
    tw.fn(tw.ez(k));
    if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }
  const camMode = mode === 'viewer' ? viewFrom.mode : mode;
  const free = camMode === 'intro' || camMode === 'ribbon' || camMode === 'lid' || camMode === 'table' || camMode === 'finale';
  if (free || camMode === 'wall') {
    if (camMode === 'wall') {
      const [lo, hi] = wallRange(); wallPan = Math.max(lo, Math.min(hi, wallPan));
      goalPos.set(wallPan, 1.34, WALL_Z + WALL_D); goalLook.set(wallPan, 1.2, WALL_Z);
    } else {
      goalPos.set(camBase.x + mx * 0.05, camBase.y - my * 0.025, camBase.z); goalLook.copy(lookBase);
    }
    const k = Math.min(1, dt * 3);
    camera.position.lerp(goalPos, k); look.lerp(goalLook, k);
    camera.lookAt(look);
    const fovGoal = camMode === 'wall' ? wallFov() : baseFov;
    if (Math.abs(fovGoal - camera.fov) > 0.01) { camera.fov += (fovGoal - camera.fov) * k; camera.updateProjectionMatrix(); }
  }
  syncPhotosBtn();
  gifts.forEach(g => {
    g.update(dt, ctx);
    g.hov += ((mode === 'table' ? g.hovT || 0 : 0) - g.hov) * Math.min(1, dt * 10);
    if (g !== cur) { g.h.position.y = g.hov * 0.015; g.h.scale.setScalar(1 + g.hov * 0.05); }
    const tgt = g.done && g !== cur ? 1 : 0;
    g.star.material.opacity += (tgt - g.star.material.opacity) * Math.min(1, dt * 3);
    g.star.position.set(g.slot.x, g.slot.y + g.height + 0.05 + Math.sin(t * 2 + g.slot.x * 5) * 0.01, g.slot.z);
  });
  twinkles.forEach(s => { s.material.opacity = 0.55 + 0.45 * Math.sin(t * 1.7 + s.userData.ph * 2.3); });
  const fl = 0.85 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3) * 0.05 + (Math.random() - 0.5) * 0.06;
  candle.intensity = 0.7 * fl; flame.scale.set(1, 2 * fl, 1); flameGlow.scale.setScalar(0.22 * fl);
  for (let i = 0; i < snowN; i++) {
    const j = i * 3;
    snowPos[j + 1] -= dt * (0.18 + (i % 7) * 0.02);
    snowPos[j] += Math.sin(t + i) * dt * 0.03;
    if (snowPos[j + 1] < 0.9) { snowPos[j + 1] = 2.3; snowPos[j] = 0.1 + Math.random() * 1.5; }
  }
  snowGeo.attributes.position.needsUpdate = true;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Small hook for automated play-testing.
window.__box = {
  get mode() { return mode; }, gifts, pickUp: id => pickUp(gifts.find(g => g.id === id)), finish: () => ctx.finish(),
  putBack: () => { if (mode === 'inspect') putBack(); }, photos: () => photoTargets.length,
  openPhoto: i => openViewer(i), closePhoto: () => closeViewer(), wall: on => (on ? enterWall() : leaveWall()),
  pan: x => { wallPan = x; },
  photoAt: i => { const o = photoTargets.find(m => m.userData.photo === i); return o ? project(o.getWorldPosition(new V3())) : null; }
};
