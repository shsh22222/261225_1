import { Game, W, H, R, WILD, MAX, SPAWN_Y } from './core.js';
import { GENIUS, MODES, MISSIONS, FACES, DAILY_MEDALS, iqOf, rankOf } from './data.js';
import { INK, blit, portrait, drawHead, star, E } from './art.js';
import * as audio from './audio.js';
import { S, save, today, yesterday } from './store.js';

const $ = (id) => document.getElementById(id);
const { sfx } = audio;
const cv = $('cv'), c = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const DISP = '"Dela Gothic One","Hiragino Maru Gothic ProN",sans-serif';

let state = 'title', g = null, demo = null, dpr = 1, cw = 0, ch = 0, clock = 0;
let aim = W / 2, eyeX = 0, down = false, buffered = 0, cam = 0, slow = 0, hitstop = 0, shake = 0, flash = 0;
let mood = 'n', moodT = 0, blink = 0, blinkT = 2, holdPop = 0, heartT = 0, readyWas = false, overT = 0, pal = 0, savedAt = 0, tut = 0, bestAtStart = 0, fin = null;
let parts = [], pops = [], ghosts = [], rings = [], bolts = [], bigText = null;

// ---------- 画面の配置 ----------
let stale = false, menuH = 224, L = {}, LT = {}, LG = {}, inset = { t: 0, b: 0 };
function resize() {
  stale = true; dpr = Math.min(2.5, devicePixelRatio || 1); cw = innerWidth; ch = innerHeight;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  const cs = getComputedStyle(document.documentElement), px = (v) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;height:${v}`; document.body.append(d); const h = d.offsetHeight; d.remove(); return h; };
  inset = { t: px(cs.getPropertyValue('--st')), b: px(cs.getPropertyValue('--sb')) };
  const top = inset.t + 66, foot = 42 + inset.b;
  const s = Math.min((cw - 2) / (W + 54), (ch - top - foot) / (94 + H + 112), 1.45);
  const room = (ch - top - foot) / s - 94 - H, faceH = clamp(room, 100, 178);
  LG = { s, ox: (cw - W * s) / 2, oy: top + (94 + Math.max(0, room - faceH) * 0.45) * s, faceH };
  menuH = document.querySelector('.menu').offsetHeight || menuH; const menuTop = ch - inset.b - menuH - 38, logo = inset.t + 16 + clamp(cw * 0.165, 54, 88) + 34;
  const ts = clamp((menuTop - logo) / (H + 134 - 24), 0.3, Math.min(1.1, (cw - 20) / (W + 60)));
  LT = { s: ts, ox: (cw - W * ts) / 2, oy: logo + Math.max(0, (menuTop - logo - (H + 110) * ts) / 2), faceH: 134 };
  const b = $('bSkill'); b.style.left = Math.min(cw - 62, LG.ox + (W - 22) * s) + 'px'; b.style.top = LG.oy + (H + faceH * 0.52) * s + 'px';
  $('hint').style.top = LG.oy + 60 * s + 'px';
}
addEventListener('resize', resize);

// ---------- 背景の色は、いちばん大きい天才で変わる ----------
const PAL = [['#35b6f4', '#a5e6ff', '#ffffff'], ['#16b7b4', '#b9f2dc', '#ffffff'], ['#ff7a59', '#ffd798', '#fff0d4'], ['#d8437f', '#ffb7a0', '#ffe0d6'], ['#14235f', '#4d78d6', '#8fb0ee'], ['#06384a', '#17a398', '#9af0d8']];
const palOf = (t) => (t < 4 ? 0 : t < 6 ? 1 : t === 6 ? 2 : t === 7 ? 3 : t === 8 ? 4 : 5);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], t))).join()})`; };
const CLOUDS = [[0.08, 0.2, 1.1, 5], [0.72, 0.13, 0.8, 8], [0.45, 0.42, 1.3, 4], [0.95, 0.5, 1, 6], [0.2, 0.66, 0.8, 7]];
const DOTS = Array.from({ length: 46 }, (_, i) => [(i * 0.618) % 1, (i * 0.377) % 1, 1 + (i % 3), i]);
const SNOW = new Date().getMonth() === 11;
function background() {
  const i = Math.floor(pal), t = pal - i, A = PAL[i], B = PAL[Math.min(PAL.length - 1, i + 1)], col = (k) => mix(A[k], B[k], t);
  const gr = c.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, col(0)); gr.addColorStop(0.85, col(1)); c.fillStyle = gr; c.fillRect(0, 0, cw, ch);
  const cx = cw / 2, cy = L.oy + 60 * L.s, rr = Math.hypot(cw, ch); c.fillStyle = '#fff'; c.globalAlpha = 0.1; c.beginPath(); // ひらめきの光
  for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7 + (calm ? 0 : clock * 0.05); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); c.lineTo(cx + Math.cos(a + 0.22) * rr, cy + Math.sin(a + 0.22) * rr); }
  c.fill();
  const night = clamp(pal - 3, 0, 1); if (night > 0) for (const [x, y, r, k] of DOTS) { c.globalAlpha = night * (0.45 + 0.45 * Math.sin(clock * 2 + k)); star(c, x * cw, y * ch * 0.8, r * 2.3, '#fff3b0'); }
  c.fillStyle = col(2); c.globalAlpha = 0.62;
  for (const [x, y, s, v] of CLOUDS) { const w = 150 * s, X = ((x * cw + clock * v) % (cw + w * 2)) - w, Y = y * ch; c.beginPath(); c.arc(X, Y, 26 * s, 0, 7); c.arc(X + 34 * s, Y - 16 * s, 34 * s, 0, 7); c.arc(X + 74 * s, Y - 4 * s, 27 * s, 0, 7); c.rect(X, Y, 74 * s, 23 * s); c.fill(); }
  c.globalAlpha = 1;
  if (SNOW && !calm) { c.fillStyle = '#fff'; c.beginPath(); for (const [x, y, r, k] of DOTS) { const X = ((x + Math.sin(clock * 0.6 + k) * 0.02) * cw + cw) % cw, Y = (y * ch + clock * (24 + r * 12)) % ch; c.moveTo(X + r + 1, Y); c.arc(X, Y, r + 1, 0, 7); } c.fill(); }
}
function body() { // 赤いTシャツ。遊んでいるあいだは進化の順番が見える
  const y = L.oy + (H + L.faceH - 20) * L.s, sh = Math.min(cw * 0.5, 330);
  c.fillStyle = '#ff4f6a'; c.strokeStyle = INK; c.lineWidth = 5 * Math.max(0.7, L.s); c.lineJoin = 'round';
  const x0 = lerp(-12, cw / 2 - sh - 30, cam), y0 = lerp(y + 44, ch + 20, cam), xa = lerp(cw * 0.12, cw / 2 - sh, cam), ya = y + lerp(14, 34, cam), xb = lerp(cw / 2 - 120, cw / 2 - sh * 0.7, cam);
  c.beginPath(); c.moveTo(x0, ch + 20); c.lineTo(x0, y0); c.bezierCurveTo(xa, ya, xb, y + 12, cw / 2 - 60, y); c.lineTo(cw / 2 + 60, y); c.bezierCurveTo(cw - xb, y + 12, cw - xa, ya, cw - x0, y0); c.lineTo(cw - x0, ch + 20); c.closePath();
  c.fill(); c.stroke();
  if (cam > 0.5 && g) {
    const w = Math.min(cw - 20, 390), d = w / 10, yy = ch - inset.b - 23; c.globalAlpha = (cam - 0.5) * 2;
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(cw / 2 - w / 2 - 4, yy - 17, w + 8, 34, 17); c.fill(); c.lineWidth = 3; c.stroke();
    for (let t = 0; t <= MAX; t++) {
      const x = cw / 2 - w / 2 + d * (t + 0.5), known = S.seen.includes(t);
      if (known) blit(c, t, 'n', x, yy, 13, 13, dpr); else { c.fillStyle = '#cfdbe4'; c.beginPath(); c.arc(x, yy, 12, 0, 7); c.fill(); c.fillStyle = '#6c8496'; c.font = `800 13px ${DISP}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, yy + 1); }
    }
    c.globalAlpha = 1;
  }
}

// ---------- 粒子と文字 ----------
function burst(x, y, n, col, v = 260, shape = 'dot') {
  for (let i = 0; i < n && parts.length < 300; i++) { const a = Math.random() * 6.28, q = v * (0.35 + Math.random() * 0.8); parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 60, t: 0, d: 0.45 + Math.random() * 0.45, s: 4 + Math.random() * 7, r: a, w: (Math.random() - 0.5) * 14, col: Array.isArray(col) ? col[i % col.length] : col, shape }); }
}
const PARTY = ['#ffcb2e', '#ff4f6a', '#35b6f4', '#5fc23a', '#9a5be0', '#fff'];
const label = (x, y, s, size, col, d = 0.8) => pops.push({ x, y, s, size, col, d, t: 0 });
function text(s, x, y, size, col, lw = 0.24) { c.font = `400 ${size}px ${DISP}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = size * lw; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
const feel = (m, t = 0.7) => { mood = m; moodT = t; };
const buzz = (p) => { if (S.vib && state === 'play') try { navigator.vibrate?.(p); } catch { /* 非対応 */ } };
const PRAISE = ['', '', 'ナイス！', 'すごい！', 'ひらめいた！', '天才！', '大天才！！', '超天才！！', '神！！！'];

const news = [];
function toast(msg, t = null) { news.push([msg, t]); if (news.length === 1) nextNews(); }
function nextNews() {
  if (!news.length) return;
  const [msg, t] = news[0], d = document.createElement('div'), k = document.createElement('canvas'), p = document.createElement('span');
  d.className = 'toast'; p.textContent = msg; k.dataset.w = 38;
  if (t != null) d.append(k); else d.innerHTML = STAR;
  d.append(p); $('toasts').append(d); if (t != null) portrait(k, t, { m: 'j' });
  setTimeout(() => { d.remove(); news.shift(); nextNews(); }, 2300);
}
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z"/></svg>';
const nameTag = (i) => { const n = S.seen.includes(i) ? GENIUS[i].name : '？？？'; return `<span class="${n.length > 4 ? 'tight' : ''}">${n}</span>`; };
function cutin(id, who) {
  const el = $('cutin'); el.hidden = true; void el.offsetWidth; el.style.setProperty('--c', GENIUS[id].col); el.hidden = false;
  portrait($('cutCv'), id, { m: 'j' }); $('cutWho').textContent = who; $('cutName').textContent = GENIUS[id].skill; $('cutName').style.fontSize = Math.min(42, (Math.min(cw, 640) - 178) / GENIUS[id].skill.length) + 'px';
  clearTimeout(cutin.t); cutin.t = setTimeout(() => { el.hidden = true; }, 1000); slow = 0.85;
}

// ---------- ゲームで起きたことを演出にする ----------
function meet(t) {
  if (t < 0 || S.seen.includes(t)) return;
  S.seen.push(t); save(); toast(`${GENIUS[t].name}が図鑑に加わった`, t);
}
function react(G, live) {
  for (const e of G.ev.splice(0)) {
    const col = e.t != null && e.t >= 0 ? GENIUS[e.t].col : '#ffcb2e';
    if (e.k === 'bump') { if (live) sfx.bump(e.v, Math.max(0, e.t)); }
    else if (e.k === 'drop') { sfx.drop(Math.max(0, e.t)); holdPop = 0; }
    else if (e.k === 'merge') {
      const y = Math.max(20, e.y);
      burst(e.x, e.y, 9 + e.t * 2, [col, '#fff', '#ffe14a'], 200 + e.t * 34, 'star'); rings.push({ x: e.x, y: e.y, r: R[e.t], t: 0, col });
      if (!live) continue;
      sfx.merge(e.t, e.combo); buzz(8 + e.t * 4);
      label(e.x, y - R[e.t] * 0.4, '+' + e.pts.toLocaleString(), clamp(17 + e.t * 2, 17, 34), '#fff');
      if (e.combo > 1) { bigText = { s: `${e.combo}コンボ`, sub: PRAISE[Math.min(PRAISE.length - 1, e.combo)], t: 0, d: 0.95, y: 62 }; }
      feel(e.combo >= 4 || e.t >= 7 ? 'wow' : 'joy', 0.6 + e.combo * 0.1);
      shake = Math.max(shake, e.t >= 4 ? 3 + e.t * 1.3 : e.combo > 3 ? 4 : 0); if (e.t >= 5) hitstop = 0.05 + e.t * 0.006;
      if (e.top && e.t >= 4) bigText = { s: `${GENIUS[e.t].name}誕生！`, t: 0, d: 1.5, y: 120, big: true };
      if (e.t >= 7) flash = 0.5;
      meet(e.t);
      if (tut === 1) hint('進化した！ どんどんくっつけよう', 3), tut = 2;
    } else if (e.k === 'skill') { if (live) { sfx.skill(e.id); cutin(e.id, e.src === 'born' ? `${GENIUS[e.id].name}のひらめき` : `相棒 ${GENIUS[e.id].name}`); buzz([20, 30, 50]); feel('wow', 1.4); } }
    else if (e.k === 'beat') { if (live) { sfx.beat(e.i); shake = 5; } feel('joy', 0.4); for (let i = 0; i < 5; i++) parts.push({ x: Math.random() * W, y: H - Math.random() * 90, vx: (Math.random() - 0.5) * 60, vy: -190 - Math.random() * 140, t: 0, d: 0.9, s: 26, r: 0, w: 0, col: PARTY[(e.i + i) % 5], shape: 'note' }); }
    else if (e.k === 'rewrite') { sfx.rewrite(); burst(e.x, e.y, 16, ['#ff9ec4', '#fff', '#9a5be0'], 240, 'petal'); }
    else if (e.k === 'evolve') { sfx.evolve(Math.random() * 5 | 0); burst(e.x, e.y, 8, [col, '#fff'], 190, 'star'); rings.push({ x: e.x, y: e.y, r: R[e.t], t: 0, col }); meet(e.t); }
    else if (e.k === 'bolt') { sfx.bolt(); bolts.push({ ...e, t: 0 }); flash = 0.35; shake = 8; buzz(40); }
    else if (e.k === 'pop') { sfx.pop(); ghosts.push({ t: e.t, x: e.x, y: e.y, vx: (Math.random() - 0.5) * 500, vy: -300 - Math.random() * 420, r: 0, w: (Math.random() - 0.5) * 12, a: 0 }); if (e.pts) label(e.x, e.y, '+' + e.pts, 18, '#fff'); }
    else if (e.k === 'sneeze') { sfx.sneeze(); feel('sneeze', 1.1); shake = 14; bigText = { s: 'はっくしょん！', t: 0, d: 1.3, y: 150, big: true }; for (let i = 0; i < 26; i++) burst(Math.random() * W, 20 + Math.random() * 90, 1, '#fff', 380); }
    else if (e.k === 'tick') sfx.tick(e.n);
    else if (e.k === 'renaissance') { sfx.fanfare(); sfx.boom(); flash = 1; shake = 22; feel('joy', 3); bigText = { s: 'ルネサンス！！', sub: '+' + e.pts.toLocaleString(), t: 0, d: 2.8, y: 170, big: true }; for (let i = 0; i < 6; i++) burst(Math.random() * W, Math.random() * H * 0.7, 26, PARTY, 520, 'conf'); buzz([60, 40, 120]); }
    else if (e.k === 'over' && live) ending(e.why);
  }
}

// ---------- 描画 ----------
function moodOf(b, G) {
  if (b.age < 0.55 && b.hit && b.t >= 0) return 'j';
  if (G.lid || b.mate) return 'j';
  if (b.over > 0.4 || (G.danger > 0.25 && b.y < 90)) return 's';
  return (clock * 0.9 + b.id * 1.37) % 4.2 < 0.13 ? 'b' : 'n';
}
function world(G) {
  const s = L.s, skin = FACES[S.skin] || FACES[0], rot = G.fx.find((f) => f.id === 8), cy = (H + L.faceH) / 2;
  c.save(); c.translate(L.ox, L.oy); c.scale(s, s);
  if (rot) { const u = clamp(rot.t / 3.9, 0, 1), k = 1 - 0.27 * Math.sin(Math.PI * u); c.translate(W / 2, cy); c.rotate(rot.ang || 0); c.scale(k, k); c.translate(-W / 2, -cy); }
  drawHead(c, skin, W, H, L.faceH, { mood: state === 'over' && overT > 0.75 && fin === 'punk' ? 'ko' : mood, look: eyeX, blink, time: clock, danger: state === 'over' && fin === 'punk' && overT < 0.75 ? 1 : G.danger || 0 });
  // 危険ライン
  if (cam > 0.5) { c.setLineDash([12, 9]); c.lineWidth = 4; c.strokeStyle = G.danger > 0 ? '#ff2f3d' : '#ff9a86'; c.globalAlpha = G.danger > 0 ? 0.65 + 0.35 * Math.sin(clock * 16) : 0.8; c.beginPath(); c.moveTo(3, 2); c.lineTo(W - 3, 2); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  // 落とす位置の目安
  const showHold = G === g && state === 'play' && !G.ending && !G.lid && G.dropsLeft > 0;
  if (showHold) {
    const r = G.pieceR(G.hold), x = clamp(aim, r, W - r); let y = H - r;
    for (const b of G.balls) { const dx = Math.abs(b.x - x), rr = b.r + r; if (dx < rr) y = Math.min(y, b.y - Math.sqrt(rr * rr - dx * dx)); }
    if (y > 0) { c.globalAlpha = 0.32; c.strokeStyle = INK; c.lineWidth = 4; c.setLineDash([2, 13]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 4); c.lineTo(x, Math.max(4, y - r)); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = 3; c.stroke(); c.globalAlpha = 1; }
  }
  const att = G.fx.find((f) => f.id === 2);
  if (att) { c.strokeStyle = '#ff4f6a'; c.lineWidth = 5; c.globalAlpha = 0.45; c.setLineDash([3, 12]); c.lineDashOffset = -clock * 60; c.lineCap = 'round'; for (const a of G.balls) { const m = a.mate && G.balls.find((b) => b.id === a.mate); if (m) { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(m.x, m.y); c.stroke(); } } c.setLineDash([]); c.globalAlpha = 1; }
  for (const b of G.balls) {
    const pop = b.hit && b.age < 0.34 ? Math.sin(Math.PI * b.age / 0.34) * 0.2 * (1 - b.age / 0.34) : 0;
    blit(c, b.t, moodOf(b, G), b.x, b.y, b.r * (1 + pop), (b.t === WILD ? 22 : R[b.t]) * LG.s, dpr, b.a);
  }
  if (showHold && G.hold.target) { const m = G.balls.find((b) => b.id === G.hold.target); if (m) { c.strokeStyle = '#17b3a3'; c.lineWidth = 6; c.globalAlpha = 0.6 + 0.4 * Math.sin(clock * 9); c.beginPath(); c.arc(m.x, m.y, m.r + 7, 0, 7); c.stroke(); c.globalAlpha = 1; } }
  if (G.lid) { c.fillStyle = '#ffffff70'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.roundRect(-16, G.lidY - 13, W + 32, 14, 7); c.fill(); c.stroke(); }
  if (G.sizeK < 1) { const f = G.fx.find((x) => x.id === 5); if (f) { c.strokeStyle = '#7ed321'; c.lineWidth = 7; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(6, H - 4); c.lineTo(6 + (W - 12) * (1 - f.t / f.dur), H - 4); c.stroke(); c.globalAlpha = 1; } }
  const wv = G.fx.find((f) => f.id === 4); if (wv) wave(wv.front);
  // 手に持っている天才
  if (showHold) {
    const r = G.pieceR(G.hold), x = clamp(aim, r, W - r), k = clamp(holdPop / 0.2, 0, 1), y = SPAWN_Y + Math.sin(clock * 3) * 2.5;
    const puff = (grow, col) => { c.fillStyle = col; c.beginPath(); for (const [dx, dy, q] of [[-r * 0.95, -4, 14], [-r * 0.5, -r * 0.72, 17], [r * 0.45, -r * 0.8, 19], [r * 0.98, -6, 15], [0, 0, r * 0.95]]) { c.moveTo(x + dx + q + grow, y + dy); c.arc(x + dx, y + dy, q + grow, 0, 7); } c.fill(); };
    puff(4, INK); puff(0, '#fff'); // ひらめき雲
    blit(c, G.hold.t, 'n', x, y, r * (0.4 + 0.6 * k) * (1 + 0.16 * Math.sin(Math.PI * k)), (G.hold.t === WILD ? 22 : R[G.hold.t]) * LG.s, dpr, Math.sin(clock * 3) * 0.07);
  }
  for (const r of rings) { const u = r.t / 0.4; c.globalAlpha = 1 - u; c.strokeStyle = r.col; c.lineWidth = 11 * (1 - u) + 1; c.beginPath(); c.arc(r.x, r.y, r.r * (1 + u * 0.95), 0, 7); c.stroke(); }
  c.globalAlpha = 1;
  for (const b of bolts) { c.globalAlpha = 1 - b.t / 0.34; for (const [w, col] of [[16, '#ffd21f'], [6, '#fff']]) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); c.moveTo(b.x1, b.y1); for (let i = 1; i < 8; i++) c.lineTo(lerp(b.x1, b.x2, i / 8) + Math.sin(i * 7.1 + b.x1) * 22, lerp(b.y1, b.y2, i / 8) + Math.cos(i * 5.3 + b.y2) * 22); c.lineTo(b.x2, b.y2); c.stroke(); } } c.globalAlpha = 1;
  for (const q of ghosts) blit(c, q.t, 'j', q.x, q.y, q.t === WILD ? 22 : R[q.t], (q.t === WILD ? 22 : R[q.t]) * LG.s, dpr, q.r);
  particles();
  for (const p of pops) { const u = p.t / p.d; c.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; text(p.s, clamp(p.x, 34, W - 34), p.y - 40 * (1 - (1 - u) ** 2), p.size * (u < 0.15 ? 0.5 + u * 4 : 1.1), p.col); } c.globalAlpha = 1;
  c.restore();
  if (bigText) {
    const b = bigText, u = b.t / b.d, k = u < 0.12 ? 0.4 + u * 6 : 1.12 - 0.12 * Math.min(1, (u - 0.12) * 8), sz = Math.min(b.big ? 46 : 38, (cw - 40) / b.s.length * 1.02);
    c.save(); c.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1; c.translate(cw / 2, L.oy + b.y * s); c.scale(k, k); c.rotate(-0.05); text(b.s, 0, 0, sz, b.big ? '#ffcb2e' : '#fff'); if (b.sub) text(b.sub, 0, sz * 1.02, sz * 0.72, '#ffcb2e'); c.restore();
  }
}
function wave(x) {
  c.save(); c.beginPath(); c.rect(0, -90, W, H + 92); c.clip(); c.lineJoin = 'round';
  for (const [dx, col, h] of [[-46, '#5fb4ee', 40], [0, '#1f63b8', 0]]) {
    c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(x + dx - 500, H + 20); c.lineTo(x + dx - 500, 150 + h);
    for (let i = 0; i < 5; i++) c.quadraticCurveTo(x + dx - 450 + i * 80, 110 + h - i * 16, x + dx - 420 + i * 80, 145 + h - i * 18);
    c.bezierCurveTo(x + dx - 60, 10 + h, x + dx + 66, 20 + h, x + dx + 62, 112 + h); c.bezierCurveTo(x + dx + 20, 66 + h, x + dx - 24, 130 + h, x + dx + 10, H + 20); c.closePath(); c.fill(); c.stroke();
  }
  c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 9; i++) { const X = x + 62 - i * 13 + Math.sin(i * 9) * 7, Y = 112 - (i % 4) * 22 + Math.sin(clock * 9 + i) * 6; c.moveTo(X + 10, Y); c.arc(X, Y, 6 + (i % 3) * 3, 0, 7); } c.fill(); c.restore();
}
function particles() {
  for (const p of parts) {
    const u = 1 - p.t / p.d; c.globalAlpha = Math.min(1, u * 2);
    if (p.shape === 'star') star(c, p.x, p.y, p.s * (0.5 + u), p.col, 5, 0.45, p.r);
    else if (p.shape === 'note') { c.strokeStyle = INK; c.lineWidth = 2.5; E(c, p.x, p.y, 8, 6, p.col, -0.3, INK, 3); c.lineWidth = 3.5; c.beginPath(); c.moveTo(p.x + 7, p.y - 2); c.lineTo(p.x + 7, p.y - 25); c.quadraticCurveTo(p.x + 17, p.y - 21, p.x + 15, p.y - 11); c.stroke(); }
    else if (p.shape === 'petal' || p.shape === 'conf') { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, Math.abs(Math.cos(p.t * 9 + p.r)) * 0.8 + 0.2); c.fillStyle = p.col; if (p.shape === 'conf') c.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2); else { c.beginPath(); c.ellipse(0, 0, p.s, p.s * 0.6, 0, 0, 7); c.fill(); } c.restore(); }
    else { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.s * u, 0, 7); c.fill(); }
  }
  c.globalAlpha = 1;
}

// ---------- 毎フレーム ----------
let last = 0, acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
  if (state === 'pause') { if (stale) draw(); return; }
  tickAll(dt); draw();
}
function tickAll(dt) {
  clock += dt;
  const to = state === 'title' ? 0 : 1; cam += (to - cam) * (1 - Math.exp(-dt * 9)); if (Math.abs(to - cam) < 0.002) cam = to;
  L = { s: lerp(LT.s, LG.s, cam), ox: lerp(LT.ox, LG.ox, cam), oy: lerp(LT.oy, LG.oy, cam), faceH: lerp(LT.faceH, LG.faceH, cam) };
  let k = 1; if (slow > 0) { slow -= dt; k = 0.12; } if (hitstop > 0) { hitstop -= dt; k = 0; }
  const G = state === 'title' ? demo : g;
  acc = Math.min(acc + dt * k, 0.1);
  while (acc >= 1 / 60) {
    acc -= 1 / 60;
    if (state === 'title') { for (const b of demo.balls) b.over = 0; demo.step(); react(demo, false); } else if (g && !g.over) { g.step(); react(g, true); }
  }
  if (state === 'title' && clock > (tickAll.next || 3)) { tickAll.next = clock + 6 + Math.random() * 3; bounce(); }
  if (state === 'play') playTick(dt);
  if (state === 'over') { const was = overT; overT += dt; overTick(was); }
  // 表情
  if ((moodT -= dt) <= 0) mood = G.danger > 0.1 ? 'panic' : cam > 0.5 && G.fillRate > 0.84 ? 'worry' : 'n';
  if ((blinkT -= dt) <= 0) { blink = 0.13; blinkT = 2 + Math.random() * 3; } blink = Math.max(0, blink - dt);
  const wantX = state === 'title' ? Math.sin(clock * 0.7) : (aim / W) * 2 - 1; eyeX += (wantX - eyeX) * (1 - Math.exp(-dt * 12));
  const wantP = state === 'title' ? 0 : palOf(g.stats.top); pal += clamp(wantP - pal, -dt * 1.6, dt * 1.6);
  shake = Math.max(0, shake - dt * 30); flash = Math.max(0, flash - dt * 2.4);
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.shape === 'note' ? 60 : p.shape === 'conf' ? 380 : 620) * dt; p.vx *= 1 - dt * 1.6; p.r += p.w * dt; }
  for (const q of ghosts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 1300 * dt; q.r += q.w * dt; }
  for (const a of [pops, rings, bolts]) for (const o of a) o.t += dt;
  parts = parts.filter((p) => p.t < p.d); ghosts = ghosts.filter((q) => q.y < 1100); pops = pops.filter((p) => p.t < p.d); rings = rings.filter((r) => r.t < 0.4); bolts = bolts.filter((b) => b.t < 0.34);
  if (bigText && (bigText.t += dt) > bigText.d) bigText = null;
  holdPop += dt;
}
function draw() {
  stale = false;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); background();
  c.save(); if (shake > 0 && !calm) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  body(); world(state === 'title' ? demo : g); c.restore();
  if (flash > 0) { c.globalAlpha = Math.min(calm ? 0.15 : 0.75, flash); c.fillStyle = '#fffbe0'; c.fillRect(0, 0, cw, ch); c.globalAlpha = 1; }
}
const HUD = {};
const put = (id, v) => { if (HUD[id] !== v) { HUD[id] = v; $(id).textContent = v; } };
let shown = 0;
function playTick(dt) {
  shown += (g.score - shown) * (1 - Math.exp(-dt * 14)); if (g.score - shown < 1) shown = g.score;
  put('score', Math.floor(shown).toLocaleString());
  put('best', bestAtStart ? (g.score > bestAtStart ? '自己ベスト更新中！' : `最高 ${bestAtStart.toLocaleString()}`) : MODES[g.mode].name);
  if (g.mode === 'rush') { put('limitN', Math.ceil(g.timeLeft)); put('limitL', '秒'); $('limit').classList.toggle('hot', g.timeLeft <= 10); }
  if (g.mode === 'daily') { put('limitN', g.dropsLeft); put('limitL', 'のこり'); $('limit').classList.toggle('hot', g.dropsLeft <= 10); }
  if (HUD.next !== g.next) { HUD.next = g.next; portrait($('nextCv'), g.next.t); }
  const p = g.gauge / GENIUS[g.partner].need, b = $('bSkill'); if (HUD.p !== p) { HUD.p = p; b.style.setProperty('--p', p.toFixed(3)); }
  if (g.ready !== readyWas) { readyWas = g.ready; b.classList.toggle('on', g.ready); if (g.ready) { sfx.ready(); if (!S.tut) hint(`相棒が光った！ タップで「${GENIUS[g.partner].skill}」`, 5); } }
  put('skillT', g.ready ? 'スキル！' : GENIUS[g.partner].skill);
  if (buffered > 0) { buffered -= dt; if (g.canDrop) release(); }
  if (g.danger > 0) { if ((heartT -= dt) <= 0) { heartT = 0.62; sfx.heart(); buzz(18); } if (!calm) for (const x of [-16, W + 16]) if (Math.random() < 0.5) parts.push({ x, y: H - 26, vx: (x < 0 ? -1 : 1) * (120 + Math.random() * 90), vy: -60, t: 0, d: 0.6, s: 12, r: 0, w: 0, col: '#fff', shape: 'dot' }); }
  audio.config({ tense: g.danger > 0 || (g.mode === 'rush' && g.timeLeft < 15) ? 1 : 0 });
  missionsLive();
  if (hintT > 0 && (hintT -= dt) <= 0) $('hint').hidden = true;
  if (clock - savedAt > 2.5) persist();
}
function persist() { savedAt = clock; if (g && !g.over && !g.ending && state !== 'title' && state !== 'over') { S.run = g.stats.drops ? { ...g.save(), day: g.day } : null; save(); } }

// ---------- 操作 ----------
const toX = (e) => (e.clientX - LG.ox) / LG.s;
function release() { buffered = 0; if (g.drop(aim)) { if (tut === 0) { tut = 1; hint('おなじ天才を、くっつけよう', 0); } } }
cv.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (state === 'title') { bounce(); sfx.beat(tap++ % 7); return; }
  if (state !== 'play') return;
  down = true; aim = clamp(toX(e), 0, W); try { cv.setPointerCapture(e.pointerId); } catch { /* 合成イベント */ }
});
let tap = 0;
cv.addEventListener('pointermove', (e) => { if (state === 'play' && (down || e.pointerType === 'mouse')) aim = clamp(toX(e), 0, W); });
cv.addEventListener('pointerup', (e) => { if (state !== 'play' || !down) return; down = false; aim = clamp(toX(e), 0, W); if (g.canDrop) release(); else buffered = 0.35; });
cv.addEventListener('pointercancel', () => { down = false; });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && openSheet) return shut();
  if (state === 'pause' && (e.key === 'Escape' || e.key === 'p')) return resume();
  if (state !== 'play' || openSheet) return;
  if (e.key === 'ArrowLeft') aim = clamp(aim - 14, 0, W); else if (e.key === 'ArrowRight') aim = clamp(aim + 14, 0, W);
  else if ((e.key === ' ' || e.key === 'ArrowDown') && e.target.tagName !== 'BUTTON') { e.preventDefault(); audio.unlock(); if (g.canDrop) release(); else buffered = 0.35; }
  else if (e.key === 's') skill(); else if (e.key === 'p' || e.key === 'Escape') pause();
});
function skill() { audio.unlock(); if (g.useSkill()) { if (!S.tut) { S.tut = true; save(); $('hint').hidden = true; } } else { const b = $('bSkill'); if (!calm) b.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 160); } }
let hintT = 0; function hint(s, t) { $('hint').textContent = s; $('hint').hidden = false; hintT = t; }
function bounce() { for (const b of demo.balls) { b.vy -= 240 + Math.random() * 260; b.vx += (Math.random() - 0.5) * 260; } feel('joy', 0.7); }

// ---------- 目標 ----------
const starsOf = () => S.done.reduce((a, i) => a + MISSIONS[i].s, 0);
const active = () => MISSIONS.map((_, i) => i).filter((i) => !S.done.includes(i)).slice(0, 3);
function progress(m, st = null, score = 0) {
  if (m.k === 'merges') return S.merges + (st ? st.merges : 0);
  if (m.k === 'plays') return S.plays;
  if (!st) return 0;
  return m.k === 'combo' ? st.combo : m.k === 'born' ? st.born[m.g] : m.k === 'skill' ? st.skills : m.k === 'renaissance' ? st.renaissance : score;
}
let won = [];
function missionsLive() {
  for (const i of runGoals) if (!S.done.includes(i) && progress(MISSIONS[i], g.stats, g.score) >= MISSIONS[i].n) {
    const before = FACES.filter((f) => f.need <= starsOf()).length; S.done.push(i); won.push(i); save(); sfx.star(); toast(`達成！ ${MISSIONS[i].t}`);
    const n = FACES.filter((f) => f.need <= starsOf()).length; if (n > before) toast(`新しい顔「${FACES[n - 1].name}」が使える`);
  }
}
let runGoals = [];

// ---------- 画面の切りかえ ----------
function start(mode, restore = null) {
  audio.unlock(); sfx.tap(); if (openSheet) shut();
  const day = today(), partner = mode === 'daily' ? day % 10 : S.partner, first = !S.tut && !S.plays && mode !== 'daily';
  g = new Game({ mode, partner, first, restore, seed: mode === 'daily' ? day : (Math.random() * 2 ** 32) >>> 0 }); g.day = restore?.day ?? day; if (restore) g.mode = restore.mode;
  parts = []; pops = []; ghosts = []; rings = []; bolts = []; bigText = null; won = []; runGoals = active(); shown = g.score; readyWas = false; buffered = 0; down = false; aim = W / 2; acc = 0; slow = hitstop = 0; fin = null; feel('joy', 0.8);
  for (const k in HUD) delete HUD[k]; bestAtStart = S.best[mode === 'daily' ? 'd' + g.day : g.mode] || 0;
  for (const id of ['title', 'result', 'pause']) $(id).hidden = true; for (const id of ['hud', 'bSkill']) $(id).hidden = false;
  $('limit').hidden = !(g.mode === 'rush' || g.mode === 'daily'); $('bSkill').classList.remove('on'); $('bSkill').style.setProperty('--c', GENIUS[g.partner].col); portrait($('skillCv'), g.partner);
  state = 'play'; tut = first ? 0 : 9; if (first) hint('指を動かして、はなすと落ちる', 0); else $('hint').hidden = true;
  if (mode === 'daily' && !restore) hint(`今日の相棒は ${GENIUS[partner].name}`, 3);
  if (restore) hint('つづきから！', 2);
  audio.config({ playing: true }); cv.focus({ preventScroll: true });
}
const saveRun = persist;
function pause() { if (state !== 'play') return; saveRun(); state = 'pause'; $('pause').hidden = false; orderRow($('order2')); audio.config({ playing: false }); $('bBack').focus({ preventScroll: true }); }
function resume() { $('pause').hidden = true; state = 'play'; down = false; audio.config({ playing: true }); audio.unlock(); }
function home() {
  if (g && state !== 'title' && !g.over) saveRun();
  for (const id of ['hud', 'bSkill', 'pause', 'result', 'hint', 'cutin']) $(id).hidden = true;
  state = 'title'; bigText = null; audio.config({ playing: false, tense: 0 }); $('title').hidden = false; titleUI();
}
function ending(why) {
  state = 'over'; fin = why; overT = 0; S.run = null; S.tut ||= S.plays > 0; $('hint').hidden = $('bSkill').hidden = $('cutin').hidden = true;
  if (why === 'punk') { shake = 12; bigText = { s: 'あたまパンク！', t: 0, d: 2.5, y: 130, big: true }; buzz([30, 30, 30, 30, 200]); } else { sfx.finish(); feel('joy', 9); bigText = { s: 'そこまで！', t: 0, d: 1.8, y: 130, big: true }; }
  // 記録
  S.plays++; S.merges += g.stats.merges; g.stats.born.forEach((n, i) => { S.born[i] += n; });
  const key = g.mode === 'daily' ? 'd' + g.day : g.mode, iq = iqOf(g.score); 
  result.data = { iq, record: g.score > (S.best[key] || 0) && (S.best[key] || 0) > 0, best: Math.max(g.score, S.best[key] || 0) }; S.best[key] = result.data.best; S.bestIq = Math.max(S.bestIq, iq);
  if (g.mode === 'daily') { for (const k in S.best) if (/^d\d+$/.test(k) && k !== key) delete S.best[k]; if (S.day !== g.day) { S.streak = S.day === yesterday() ? S.streak + 1 : 1; S.day = g.day; } }
  const st = g.stats, sc = g.score; for (const i of runGoals) if (!S.done.includes(i) && progress(MISSIONS[i], MISSIONS[i].k === 'merges' ? null : st, sc) >= MISSIONS[i].n) { S.done.push(i); won.push(i); }
  save();
}
function overTick(was) {
  const at = (t) => was < t && overT >= t;
  if (fin === 'punk') {
    if (overT < 0.75) shake = 10;
    if (at(0.75)) { sfx.boom(); flash = 1; shake = 26; for (const b of g.balls) ghosts.push({ t: b.t, x: b.x, y: b.y, vx: (b.x - W / 2) * 2.4 + (Math.random() - 0.5) * 380, vy: -760 - Math.random() * 640, r: b.a, w: (Math.random() - 0.5) * 11 }); g.balls = []; g.danger = 0; for (let i = 0; i < 4; i++) burst(60 + i * 80, 30, 26, PARTY, 640, 'conf'); }
    if (at(2.5)) result();
  } else { if (at(0.1) || at(0.6)) for (let i = 0; i < 3; i++) burst(60 + i * 120, 60, 22, PARTY, 520, 'conf'); if (at(1.9)) result(); }
}
function result() {
  const { iq, record, best } = result.data, medal = g.mode === 'daily' ? DAILY_MEDALS.filter((v) => g.score >= v).length : 0;
  $('hud').hidden = true; $('result').hidden = false; audio.config({ playing: false, tense: 0 });
  $('rMode').textContent = MODES[g.mode].name + (g.mode === 'daily' && S.streak > 1 ? `　${S.streak}日連続` : ''); $('rRank').textContent = rankOf(iq); $('rScore').textContent = g.score.toLocaleString(); $('rBest').textContent = best.toLocaleString(); $('rCombo').textContent = g.stats.combo; portrait($('rCv'), g.stats.top, { m: 'j' });
  $('rMsg').textContent = record ? '自己ベスト更新！' : g.mode === 'daily' ? (medal ? ['', '銅', '銀', '金'][medal] + 'メダル獲得！' : `銅メダルまであと${(DAILY_MEDALS[0] - g.score).toLocaleString()}点`) : g.stats.top < MAX ? `次に会えるのは「${S.seen.includes(g.stats.top + 1) ? GENIUS[g.stats.top + 1].name : '？？？'}」` : '天才10人、勢ぞろい！';
  $('rMis').replaceChildren(...won.map((i) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = '達成 ' + MISSIONS[i].t; b.textContent = '★' + MISSIONS[i].s; b.className = 'st'; li.append(a, b); return li; }));
  $('bShare').textContent = '自慢する';
  const t0 = performance.now(), el = $('rIq'), id = g; let lastN = -1;
  (function up() { if ($('result').hidden || g !== id) return; const u = calm ? 1 : Math.min(1, (performance.now() - t0) / 1100), n = Math.round(iq * (1 - (1 - u) ** 3)); if (n !== lastN) { el.textContent = lastN = n; sfx.count(); } if (u < 1) requestAnimationFrame(up); else if (record || medal === 3) sfx.fanfare(); else sfx.star(); })();
  $('bAgain').focus({ preventScroll: true });
}
async function share() {
  const st = g.stats, own = self === top, msg = `「あたまパンク！」でIQ ${result.data.iq}（${rankOf(result.data.iq)}）\n${GENIUS[st.top].name}まで到達・${st.combo}コンボ・${g.score.toLocaleString()}点`;
  if (own && navigator.share) { try { await navigator.share({ text: msg, url: location.href.split('#')[0] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(own ? msg + '\n' + location.href.split('#')[0] : msg); $('bShare').textContent = 'コピーした'; } catch { $('bShare').textContent = 'コピーできない環境です'; }
}

// ---------- タイトルとシート ----------
function titleUI() {
  portrait($('partnerCv'), S.partner); $('bResume').hidden = !S.run; if (S.run) $('bResume').textContent = `つづきから（${MODES[S.run.mode].name}・${S.run.score.toLocaleString()}点）`;
  $('modes').innerHTML = ['rush', 'daily', 'zen'].map((m) => { const b = S.best[m === 'daily' ? 'd' + today() : m]; return `<button data-mode="${m}">${MODES[m].name}<small>${b ? b.toLocaleString() + '点' : m === 'daily' && S.streak && S.day === yesterday() ? S.streak + '日連続中' : { rush: '急いで合体', daily: '全員おなじ', zen: 'パンクなし' }[m]}</small></button>`; }).join('');
  resize();
}
$('modes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) start(b.dataset.mode); });
let openSheet = null, sheetFrom = null;
const SHEETS = {
  book(sel = S.partner) {
    $('bookG').innerHTML = GENIUS.map((_, i) => `<button data-i="${i}" aria-pressed="${i === sel}"><canvas data-w="60"></canvas>${nameTag(i)}</button>`).join('');
    [...$('bookG').children].forEach((b, i) => portrait(b.firstChild, i, { shadow: !S.seen.includes(i) }));
    const q = GENIUS[sel], ok = S.seen.includes(sel), d = $('bookD');
    d.innerHTML = ok ? `<canvas data-w="104"></canvas><div><h2>${q.name}</h2><p class="who">${q.job}・${q.from}<br>${q.years}</p><p class="who">誕生させた数 ${S.born[sel].toLocaleString()}</p></div><p class="wide">${q.fact}</p><p class="wide sk"><b>${q.skill}</b>　${q.desc}</p><button class="wide" ${sel === S.partner ? 'disabled' : ''}>${sel === S.partner ? 'いまの相棒' : '相棒にする'}</button>`
      : `<canvas data-w="104"></canvas><div><h2>？？？</h2><p class="who">まだ会っていない天才</p></div><p class="wide">${S.seen.includes(sel - 1) ? GENIUS[sel - 1].name + 'を2人' : 'ひとつ前の天才を2人'}くっつけると会える。会うと相棒にできる。</p>`;
    portrait(d.firstChild, sel, { m: ok ? 'j' : 'n', shadow: !ok }); d.querySelector('button')?.addEventListener('click', () => { S.partner = sel; save(); sfx.ready(); SHEETS.book(sel); titleUI(); });
  },
  faces() {
    const n = starsOf(), nx = FACES.find((f) => f.need > n); $('faceN').textContent = `目標で集めた星 ★${n}` + (nx ? `　次の顔まで ★${nx.need - n}` : '　全部そろった！');
    $('faceG').innerHTML = FACES.map((f, i) => `<button data-i="${i}" aria-pressed="${i === S.skin}" ${f.need > n ? 'disabled' : ''}><canvas data-w="150"></canvas>${f.need > n ? '★' + f.need + 'で使える' : f.name}</button>`).join('');
    [...$('faceG').children].forEach((b, i) => { const k = b.firstChild, d = Math.min(3, dpr), w = k.clientWidth || 150; k.width = w * d; k.height = w * d / 1.5; const x = k.getContext('2d'), s = k.width / 460; x.scale(s, s); x.translate(50, 34); x.save(); drawHead(x, FACES[i], W, 116, 134, { mood: 'n', look: 0 }); x.restore(); if (FACES[i].need > n) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#8d7a6c78'; x.fillRect(0, 0, k.width, k.height); } });
  },
  missions() {
    const a = active(); $('misN').textContent = `挑戦できるのは3つずつ。集めた星 ★${starsOf()}`;
    $('misL').innerHTML = [...a, ...MISSIONS.map((_, i) => i).filter((i) => !a.includes(i) && !S.done.includes(i)), ...S.done].map((i) => { const m = MISSIONS[i], done = S.done.includes(i), on = a.includes(i), p = Math.min(1, progress(m) / m.n); return `<li class="${done ? 'done' : on ? '' : 'lock'}"><span>${m.t}</span><span class="st">${done ? '達成 ' : ''}★${m.s}</span>${on && (m.k === 'merges' || m.k === 'plays') ? `<span class="bar"><i style="width:${p * 100}%"></i></span>` : ''}</li>`; }).join('');
  },
  settings() {
    $('setL').innerHTML = [['se', '効果音'], ['bgm', '音楽'], ['vib', '振動（対応機種のみ）']].map(([k, n]) => `<div class="set"><span id="l-${k}">${n}</span><button class="sw" role="switch" data-k="${k}" aria-labelledby="l-${k}" aria-checked="${S[k]}"></button></div>`).join(''); orderRow($('order'));
  },
};
function orderRow(el) { el.innerHTML = GENIUS.map((_, i) => `<div><canvas data-w="60"></canvas>${nameTag(i)}</div>`).join(''); [...el.children].forEach((d, i) => portrait(d.firstChild, i, { shadow: !S.seen.includes(i) })); }
function show(id) { audio.unlock(); sfx.tap(); sheetFrom = document.activeElement; openSheet = id; $(id).hidden = false; SHEETS[id](); $(id).querySelector('[data-close]').focus({ preventScroll: true }); }
function shut() { sfx.tap(); $(openSheet).hidden = true; openSheet = null; titleUI(); sheetFrom?.focus?.({ preventScroll: true }); }
document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => show(b.dataset.open)));
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', shut));
$('bookG').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { sfx.tap(); SHEETS.book(+b.dataset.i); $('bookD').parentNode.scrollTop = 0; } });
$('faceG').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) { S.skin = +b.dataset.i; save(); sfx.ready(); SHEETS.faces(); } });
$('setL').addEventListener('click', (e) => { const b = e.target.closest('.sw'); if (!b) return; const k = b.dataset.k; S[k] = !S[k]; b.setAttribute('aria-checked', S[k]); save(); audio.config({ se: S.se, bgm: S.bgm }); sfx.tap(); });
$('bPlay').onclick = () => start('normal'); $('bPartner').onclick = () => show('book'); $('bResume').onclick = () => { if (S.run) start(S.run.mode, S.run); };
$('bPause').onclick = pause; $('bBack').onclick = resume; $('bAgain0').onclick = () => { S.run = null; start(g.mode); }; $('bQuit').onclick = home; $('bAgain').onclick = () => start(g.mode); $('bHome').onclick = home; $('bShare').onclick = share; $('bSkill').onclick = skill;
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'play') pause(); audio.sleep(true); } else audio.sleep(false); });
addEventListener('pagehide', () => { if (state === 'play' || state === 'pause') saveRun(); });
document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- 起動 ----------
document.querySelector('h1').innerHTML = [...'あたまパンク！'].map((s, i) => `<span class="${i > 2 ? 'p' : ''}" style="--y:${[3, -4, 2, -3, 5, -4, 0][i]}px;--r:${[-7, 4, -4, 6, -5, 5, 9][i]}deg">${s}</span>`).join('');
demo = new Game({ mode: 'zen', seed: 3 }); demo.sizeK = 0.84; // タイトルでは10人全員が頭の中にいる
[[9, 110, 330], [8, 262, 350], [7, 285, 190], [6, 175, 160], [5, 70, 170], [4, 305, 60], [3, 220, 60], [2, 150, 60], [1, 100, 80], [0, 50, 80]].forEach(([t, x, y]) => demo.add(t, x, y));
for (let i = 0; i < 260; i++) { for (const b of demo.balls) b.over = 0; demo.step(); } demo.ev.length = 0;
audio.config({ se: S.se, bgm: S.bgm }); resize(); titleUI(); requestAnimationFrame(frame);
if (document.fonts) { document.fonts.load(`400 30px "Dela Gothic One"`, 'あたまパンク！コンボ誕生ナイスごいひらめいた天才大超神そこまではっくしょんルネサ0123456789,+?' + GENIUS.map((q) => q.name).join('')).catch(() => {}); document.fonts.ready.then(resize); }
if (self === top && location.protocol === 'https:') { // ホーム画面に追加してオフラインで遊べるようにする
  const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); navigator.serviceWorker?.register('sw.js').catch(() => {});
}
if (/^(localhost|127\.)/.test(location.hostname)) window.__game = { get g() { return g; }, get state() { return state; }, S, tickAll, draw };
