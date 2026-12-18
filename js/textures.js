// Every texture is painted in code on a canvas, so there are no image files to load.
import * as THREE from 'three';

export const HAND = '"Caveat", "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';

export function rng(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

function star(g, x, y, r, col, rot = 0) {
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}

export function heartPath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.35);
  g.bezierCurveTo(x - s * 0.5, y + s * 0.65, x, y + s * 0.8, x, y + s);
  g.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.65, x + s * 0.5, y + s * 0.35);
  g.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.35);
  g.closePath();
}

export const woodTex = () => canvasTex(1024, 1024, (g, w, h) => {
  const r = rng(3);
  g.fillStyle = '#6e4127'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) {
    const v = Math.sin(y * 0.07 + Math.sin(y * 0.011) * 5) * 0.5 + 0.5;
    g.fillStyle = `rgba(${150 + v * 40 | 0},${90 + v * 30 | 0},${50 + v * 15 | 0},0.18)`;
    g.fillRect(0, y, w, 1);
  }
  for (let i = 0; i < 420; i++) {
    const y = r() * h, x = r() * w - 200, len = 300 + r() * 800;
    g.strokeStyle = `rgba(${r() < 0.5 ? '45,22,10' : '160,105,60'},${0.06 + r() * 0.14})`;
    g.lineWidth = 0.6 + r() * 2.2;
    g.beginPath(); g.moveTo(x, y);
    g.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 14, x + len * 0.6, y + (r() - 0.5) * 14, x + len, y + (r() - 0.5) * 8);
    g.stroke();
  }
  for (let k = 0; k < 6; k++) {
    const x = r() * w, y = r() * h;
    for (let j = 0; j < 6; j++) {
      g.strokeStyle = `rgba(40,20,8,${0.12 - j * 0.015})`; g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(x, y, 10 + j * 9, 3 + j * 3, 0, 0, Math.PI * 2); g.stroke();
    }
  }
  g.fillStyle = 'rgba(25,12,5,0.6)';
  for (let k = 1; k < 5; k++) g.fillRect(0, k * h / 5 - 1, w, 2);
});

export const paperTex = () => canvasTex(512, 512, (g, w, h) => {
  const r = rng(11);
  g.fillStyle = '#2d6a45'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.035})`; g.fillRect(r() * w, r() * h, 2, 2); }
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const cx = x * 64 + (y % 2) * 32 + 16, cy = y * 64 + 20;
    star(g, cx, cy, 9, '#f1e2bf', r() * 0.6);
    g.fillStyle = '#9a6a43';
    g.beginPath(); g.arc(cx + 30, cy + 14, 3, 0, Math.PI * 2); g.fill();
  }
}, [1, 1]);

export const insideTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#f2e6cf'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(138,90,60,0.22)'; g.lineWidth = 3;
  for (let i = -h; i < w; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
});

export const wallTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#1f3d2d'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 32) { g.fillStyle = '#244634'; g.fillRect(x, 0, 14, h); }
  g.fillStyle = 'rgba(214,180,120,0.35)';
  for (let y = 16; y < h; y += 64) for (let x = 23; x < w; x += 64) g.fillRect(x - 2, y + (x % 128 ? 32 : 0), 4, 4);
}, [10, 5]);

export const tagTex = (to, from) => canvasTex(512, 300, (g, w, h) => {
  g.fillStyle = '#f6ecd8'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#b88a5a'; g.setLineDash([12, 8]); g.lineWidth = 4; g.strokeRect(18, 18, w - 36, h - 36);
  g.setLineDash([]);
  g.fillStyle = '#d9c7a6'; g.beginPath(); g.arc(56, h / 2, 16, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3a2a1e'; g.font = `700 78px ${HAND}`; g.textBaseline = 'middle';
  g.fillText('To: ' + to, 100, h * 0.34);
  g.fillText('From: ' + from, 100, h * 0.7);
});

export const captionTex = text => canvasTex(512, 128, (g, w, h) => {
  g.fillStyle = '#3a2a1e'; g.font = `600 64px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2);
});

export const glowTex = () => canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});

export const dotTex = () => canvasTex(32, 32, (g, w) => {
  g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 1, 0, Math.PI * 2); g.fill();
});

export const heartTex = () => canvasTex(128, 128, g => {
  heartPath(g, 64, 18, 96); g.fillStyle = '#ff7a96'; g.fill();
});

export const starTex = () => canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,220,140,0.9)'); gr.addColorStop(1, 'rgba(255,200,100,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
  star(g, 64, 64, 34, '#ffe08a');
});

export const fuzzTex = () => canvasTex(256, 256, (g, w, h) => {
  const r = rng(5);
  g.fillStyle = '#6a4330'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const x = r() * w, y = r() * h, a = r() * Math.PI * 2, l = 3 + r() * 6;
    g.strokeStyle = r() < 0.5 ? 'rgba(150,104,72,0.6)' : 'rgba(58,34,22,0.6)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}, [2, 2]);

export const swirlTex = () => canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#5a321e'; g.fillRect(0, 0, w, w);
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, 'rgba(120,72,42,0.9)'); gr.addColorStop(1, 'rgba(60,30,16,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
  g.strokeStyle = 'rgba(232,200,160,0.7)'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath();
  for (let t = 0; t < 14; t += 0.05) { const rr = 6 + t * 8; g.lineTo(128 + Math.cos(t) * rr, 128 + Math.sin(t) * rr); }
  g.stroke();
});

export const windowTex = () => canvasTex(512, 384, (g, w, h) => {
  const r = rng(21);
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0c1630'); sky.addColorStop(0.6, '#1d3554'); sky.addColorStop(1, '#3a5670');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.55, 1.5, 1.5); }
  const mg = g.createRadialGradient(400, 70, 0, 400, 70, 70);
  mg.addColorStop(0, 'rgba(255,246,214,0.5)'); mg.addColorStop(1, 'rgba(255,246,214,0)');
  g.fillStyle = mg; g.fillRect(300, 0, 200, 160);
  g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(400, 70, 24, 0, Math.PI * 2); g.fill();
  const pine = (x, y, s, c) => { g.fillStyle = c; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y - s * (1 - k * 0.28)); g.lineTo(x - s * 0.35 * (1 + k * 0.3), y - s * 0.25 * (2 - k)); g.lineTo(x + s * 0.35 * (1 + k * 0.3), y - s * 0.25 * (2 - k)); g.fill(); } };
  for (let x = -10; x < w + 20; x += 18 + r() * 14) pine(x, 270 + r() * 10, 50 + r() * 40, '#13283a');
  g.fillStyle = '#dfe8f2';
  g.beginPath(); g.moveTo(0, 290);
  for (let x = 0; x <= w; x += 16) g.lineTo(x, 280 + Math.sin(x / 70) * 12);
  g.lineTo(w, h); g.lineTo(0, h); g.fill();
  [[90, 300, 70, 46], [210, 292, 56, 38], [330, 304, 80, 50]].forEach(([x, y, cw, ch]) => {
    g.fillStyle = '#4a2f22'; g.fillRect(x, y - ch, cw, ch);
    g.fillStyle = '#f4f7fb'; g.beginPath(); g.moveTo(x - 8, y - ch + 2); g.lineTo(x + cw / 2, y - ch - 26); g.lineTo(x + cw + 8, y - ch + 2); g.fill();
    g.fillStyle = '#ffcf6e'; g.fillRect(x + 10, y - ch + 14, 12, 12); g.fillRect(x + cw - 22, y - ch + 14, 12, 12);
  });
});

export const photoFallbackTex = () => canvasTex(512, 512, (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1d3149'); bg.addColorStop(1, '#3d5a73');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f2f6fa';
  for (let i = 0; i < 120; i++) { const x = (i * 97) % w, y = (i * 53) % 330; g.beginPath(); g.arc(x, y, 2 + (i % 3), 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#6e4127'; g.fillRect(0, 360, w, h - 360);
  g.fillStyle = '#8a5a3c'; g.fillRect(0, 352, w, 16);
  const mug = (x, c) => {
    g.fillStyle = c; g.beginPath(); g.roundRect(x, 250, 110, 110, 14); g.fill();
    g.lineWidth = 16; g.strokeStyle = c; g.beginPath(); g.arc(x + 116, 300, 26, -1.3, 1.3); g.stroke();
    g.fillStyle = '#5a321e'; g.fillRect(x + 8, 254, 94, 14);
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 6;
    for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(x + 40 + k * 30, 236); g.bezierCurveTo(x + 25 + k * 30, 200, x + 60 + k * 30, 190, x + 45 + k * 30, 150); g.stroke(); }
  };
  mug(110, '#2d6a45'); mug(290, '#a8754d');
  heartPath(g, 256, 110, 60); g.fillStyle = '#ff7a96'; g.fill();
});

// A real photo, scaled down so it stays light on phones.
export const photoTex = (img, max = 720) => {
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  return canvasTex(Math.round(img.naturalWidth * s), Math.round(img.naturalHeight * s), (g, w, h) => g.drawImage(img, 0, 0, w, h));
};

// A square crop of a photo for a round tree ornament. [cx, cy, size] are fractions of the photo.
export const cropTex = (img, crop = [0.5, 0.5, 1], px = 256) => canvasTex(px, px, g => {
  const w = img.naturalWidth, h = img.naturalHeight, [cx, cy, sz] = crop;
  const s = Math.min(w, h, Math.max(16, sz * Math.min(w, h)));
  const x = Math.max(0, Math.min(w - s, cx * w - s / 2)), y = Math.max(0, Math.min(h - s, cy * h - s / 2));
  g.drawImage(img, x, y, s, s, 0, 0, px, px);
});

// A soft dark rectangle: the shadow a picture frame casts on the wall behind it.
export const softRectTex = () => canvasTex(128, 128, g => {
  g.shadowColor = 'rgba(0,0,0,1)'; g.shadowBlur = 16; g.shadowOffsetX = 1000;
  g.fillStyle = '#000'; g.fillRect(-1000 + 22, 22, 84, 84);
});
