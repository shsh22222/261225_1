// 音もすべてその場で合成する(音声ファイルなし)。
let ac, out, se, bgm, noiseBuf, timer, step = 0, nextT = 0, note = 0, lastBump = 0;
const conf = { se: true, bgm: true, tense: 0, playing: false };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// 合体するたびに1音ずつ進むメロディー(きらきら星 → 歓喜の歌)
const TUNE = [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60, 64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62, 64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 62, 60, 60];
const CLIMB = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98, 100];
const STAR7 = [72, 72, 79, 79, 81, 81, 79];

export function unlock() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination);
      se = ac.createGain(); se.gain.value = conf.se ? 0.9 : 0; se.connect(out);
      bgm = ac.createGain(); bgm.gain.value = conf.bgm ? 0.5 : 0; bgm.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    if (!timer) { nextT = ac.currentTime + 0.1; timer = setInterval(tick, 70); }
  } catch { ac = null; }
}
export function config(o) { Object.assign(conf, o); if (ac) { se.gain.value = conf.se ? 0.9 : 0; bgm.gain.value = conf.bgm ? 0.5 : 0; } }
export function sleep(v) { if (ac) (v ? ac.suspend() : ac.resume()).catch(() => {}); }

function tone(m, { t = 0, d = 0.3, g = 0.2, type = 'sine', a = 0.004, to = null, bus = se } = {}) {
  if (!ac || ac.state !== 'running') return;
  const s = Math.max(ac.currentTime, t || ac.currentTime), o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(hz(m), s); if (to != null) o.frequency.exponentialRampToValueAtTime(hz(to), s + d);
  v.gain.setValueAtTime(0, s); v.gain.linearRampToValueAtTime(g, s + a); v.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(v).connect(bus); o.start(s); o.stop(s + d + 0.03);
}
function noise({ t = 0, d = 0.2, g = 0.2, f = 1200, to = null, q = 0.8, type = 'bandpass', bus = se } = {}) {
  if (!ac || ac.state !== 'running') return;
  const s = Math.max(ac.currentTime, t || ac.currentTime), n = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain();
  n.buffer = noiseBuf; n.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, s); if (to) b.frequency.exponentialRampToValueAtTime(to, s + d);
  v.gain.setValueAtTime(g, s); v.gain.exponentialRampToValueAtTime(0.0001, s + d); n.connect(b).connect(v).connect(bus); n.start(s, Math.random()); n.stop(s + d + 0.02);
}
const now = () => (ac ? ac.currentTime : 0);
function mallet(m, t, g = 0.24, bus = se) { tone(m, { t, d: 0.42, g, bus }); tone(m + 24, { t, d: 0.09, g: g * 0.35, bus }); }
function bell(m, t, g = 0.14) { tone(m, { t, d: 0.9, g }); tone(m + 19, { t, d: 0.5, g: g * 0.4 }); tone(m + 28, { t, d: 0.25, g: g * 0.2 }); }
const run = (ns, dt, f = mallet, g) => ns.forEach((m, i) => f(m, now() + i * dt, g));

export const sfx = {
  tap() { mallet(84, 0, 0.14); },
  drop(t) { tone(76 - t * 2, { d: 0.12, g: 0.12, to: 64 - t * 2 }); },
  bump(v, t) { const n = performance.now(); if (n - lastBump < 70) return; lastBump = n; tone(48 - t, { d: 0.1, g: Math.min(0.2, v / 5200), to: 40 - t }); },
  merge(t, combo) {
    const T = now(), m = combo > 1 ? CLIMB[Math.min(CLIMB.length - 1, combo - 1)] : TUNE[note++ % TUNE.length] + 12;
    mallet(m, T, 0.3); noise({ t: T, d: 0.05, g: 0.07, f: 3200 });
    if (combo > 2) bell(m + 12, T + 0.03, 0.08);
    if (t >= 4) { mallet(m - 12, T, 0.2); mallet(m - 5, T + 0.05, 0.14); tone(36, { t: T, d: 0.3, g: 0.34, to: 28 }); }
    if (t >= 6) run([72, 76, 79, 84, 88].map((x) => x + (t - 6)), 0.055, bell, 0.11);
    if (t >= 8) { run([60, 64, 67, 72], 0.02, mallet, 0.16); noise({ t: T, d: 0.9, g: 0.1, f: 6000, type: 'highpass' }); }
  },
  skill(id) {
    noise({ d: 0.45, g: 0.2, f: 400, to: 5000, q: 1.4 }); run([67, 71, 74, 79, 83, 86], 0.045, mallet, 0.18);
    if (id === 4) noise({ t: now() + 0.4, d: 1.7, g: 0.32, f: 300, to: 1400, q: 0.5 });
    if (id === 8) tone(40, { t: now() + 0.3, d: 3.6, g: 0.1, type: 'triangle', to: 64 });
    if (id === 5) run([96, 93, 89, 84, 81], 0.09, bell, 0.08);
    if (id === 2) tone(48, { t: now() + 0.3, d: 2.4, g: 0.14, type: 'triangle', to: 72 });
  },
  beat(i) { mallet(STAR7[i % 7], 0, 0.34); mallet(STAR7[i % 7] - 12, 0, 0.18); tone(36, { d: 0.18, g: 0.4, to: 26 }); noise({ d: 0.05, g: 0.09, f: 7000, type: 'highpass' }); },
  bolt() { noise({ d: 0.28, g: 0.34, f: 5200, to: 500, q: 0.6 }); tone(88, { d: 0.18, g: 0.1, type: 'sawtooth', to: 45 }); },
  evolve(i = 0) { mallet(76 + (i % 5) * 2, now() + i * 0.03, 0.14); },
  rewrite() { noise({ d: 0.16, g: 0.12, f: 2400, to: 5200 }); bell(83, 0, 0.1); },
  pop() { tone(70 + Math.random() * 14, { d: 0.09, g: 0.12, to: 88 }); },
  ready() { run([79, 84, 88], 0.08, bell, 0.13); },
  tick(n) { mallet(n <= 3 ? 88 : 81, 0, 0.26); },
  heart() { tone(38, { d: 0.14, g: 0.36, to: 30 }); tone(36, { t: now() + 0.16, d: 0.14, g: 0.26, to: 28 }); },
  sneeze() { noise({ d: 0.25, g: 0.12, f: 900, to: 2600 }); noise({ t: now() + 0.28, d: 0.5, g: 0.5, f: 2600, to: 400, q: 0.4 }); tone(76, { t: now() + 0.28, d: 0.3, g: 0.14, type: 'triangle', to: 52 }); },
  boom() { noise({ d: 1, g: 0.55, f: 1800, to: 90, q: 0.3, type: 'lowpass' }); tone(45, { d: 0.8, g: 0.5, to: 20 }); run([91, 88, 84, 79, 76, 72, 67, 64], 0.07, mallet, 0.14); },
  finish() { run([72, 76, 79, 84], 0.12, mallet, 0.26); run([60, 67], 0.24, mallet, 0.2); },
  fanfare() { [[72, 0], [72, 0.12], [72, 0.24], [79, 0.36], [76, 0.6], [79, 0.72], [84, 0.84]].forEach(([m, t]) => { mallet(m, now() + t, 0.26); mallet(m - 8, now() + t, 0.14); }); },
  count() { tone(88, { d: 0.04, g: 0.06, type: 'triangle' }); },
  star() { run([84, 88, 91, 96], 0.07, bell, 0.13); },
};

// ---- BGM: 4小節のコード進行を先読みで鳴らす ----
const CH = [[48, 60, 64, 67], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67]];
const ARP = [1, 0, 2, 0, 3, 0, 2, 1, 0, 2, 3, 0, 2, 0, 1, 0];
function tick() {
  if (!ac || ac.state !== 'running') return;
  if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
  const len = 60 / (conf.playing ? 112 + conf.tense * 34 : 92) / 4;
  while (nextT < ac.currentTime + 0.22) {
    const s = step % 16, ch = CH[(step >> 4) % 4], v = conf.playing ? 1 : 0.75;
    if (s === 0 || s === 6 || s === 10) tone(ch[0] - 12, { t: nextT, d: 0.34, g: 0.3 * v, type: 'triangle', bus: bgm });
    if (ARP[s]) mallet(ch[ARP[s]] + 12, nextT, 0.085 * v, bgm);
    if (conf.playing && s % 4 === 2) noise({ t: nextT, d: 0.04, g: 0.09, f: 8000, type: 'highpass', bus: bgm });
    if (conf.playing && s % 8 === 0) tone(38, { t: nextT, d: 0.13, g: 0.34, to: 26, bus: bgm });
    if (conf.playing && s % 8 === 4) noise({ t: nextT, d: 0.09, g: 0.13, f: 1900, bus: bgm });
    nextT += len; step++;
  }
}
