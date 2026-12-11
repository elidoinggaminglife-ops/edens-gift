// Small synthesized sounds: no audio files needed.
let ac = null, master = null, noise = null, muted = false;

export function initAudio() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.8;
      master.connect(ac.destination);
      const len = ac.sampleRate;
      noise = ac.createBuffer(1, len, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      startCrackle();
    } catch (e) { ac = null; }
  }
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.05);
}
export const isMuted = () => muted;

function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

export function rustle(dur = 0.4, vol = 0.12, freq = 2600, at = 0) {
  if (!ac) return;
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.loop = true;
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7;
  env(g, t, Math.min(0.06, dur / 3), vol, dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

export function thump(at = 0) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.25);
  env(g, t, 0.005, 0.35, 0.3);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.35);
  rustle(0.15, 0.08, 900, at);
}

export function pluck(f, vol = 0.1, at = 0, dur = 1.4) {
  if (!ac) return;
  const t = ac.currentTime + at;
  [[1, 1], [2.003, 0.35], [3.01, 0.12]].forEach(([m, v]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f * m;
    env(g, t, 0.004, vol * v, dur / m);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  });
}

export const midi = n => 440 * 2 ** ((n - 69) / 12);
export const musicNote = n => pluck(midi(n), 0.11);

export function tick(at = 0) { pluck(1760, 0.05, at, 0.25); }

export function squeak() {
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(800, t);
  o.frequency.exponentialRampToValueAtTime(1500, t + 0.08);
  o.frequency.exponentialRampToValueAtTime(1000, t + 0.2);
  env(g, t, 0.01, 0.09, 0.22);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.25);
}

export function plop() {
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.12);
  env(g, t, 0.005, 0.18, 0.16);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.2);
}

export function chime() { [1318.5, 1568, 2093].forEach((f, i) => pluck(f, 0.07, i * 0.09, 1.6)); }

// An original little tune for the music box and the finale.
export const MELODY = [76, 81, 83, 85, 83, 81, 78, 76, 78, 81, 85, 88, 85, 83, 81, 83, 76, 81, 83, 81];
export function finaleTune() { MELODY.forEach((n, i) => pluck(midi(n), 0.08, 0.6 + i * 0.32)); }

// Soft fireplace crackle in the background.
function startCrackle() {
  const len = ac.sampleRate * 4, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  for (let k = 0; k < 70; k++) {
    const at = Math.random() * len | 0, amp = 0.2 + Math.random() * 0.8, l = 80 + Math.random() * 400;
    for (let i = 0; i < l && at + i < len; i++) d[at + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / (l / 4));
  }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 2400; g.gain.value = 0.06;
  s.connect(f).connect(g).connect(master); s.start();
}
