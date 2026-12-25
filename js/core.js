// ゲームの心臓部。物理・合体・スキル・勝敗だけを持ち、画面や音には触れない。
// 起きたことは this.ev に積み、描画側が読み取って演出する。
import { GENIUS } from './data.js';

export const W = 360, H = 430;
export const R = [17, 23, 30, 38, 47, 57, 68, 79, 91, 104];
export const BORN_SCORE = [0, 10, 20, 50, 100, 200, 400, 800, 1500, 3000];
export const WILD = -1;
export const SPAWN_Y = -58;
export const MAX = R.length - 1;
const GRAV = 1700, SUB = 6, MU = 0.35, REST = 0.16, VMAX = 1500;
const DANGER_TIME = 2.6;
const WEIGHTS = [36, 30, 21, 13];
const FIRST = [0, 0, 1, 1, 2, 0, 1, 0, 2, 3, 1, 0];
const AUTO_FROM = 7; // テスラ以上は、誕生した瞬間に自分のスキルを使う

export function makeRng(seed) {
  let s = seed >>> 0;
  const f = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.get = () => s;
  f.set = (v) => { s = v >>> 0; };
  return f;
}

export class Game {
  constructor({ mode = 'normal', seed = 1, partner = 0, first = false, restore = null } = {}) {
    this.mode = mode; this.partner = partner;
    this.pr = makeRng(seed);            // 出てくる順番用
    this.fr = makeRng(seed ^ 0x9e3779b9); // 演出の乱数用
    this.balls = []; this.ev = []; this.fx = [];
    this.id = 1; this.time = 0; this.score = 0; this.cool = 0;
    this.combo = 0; this.comboT = 0; this.gauge = 0;
    this.prog = 0; this.sizeK = 1; this.danger = 0; this.over = false; this.ending = 0;
    this.dropsLeft = mode === 'daily' ? 70 : Infinity;
    this.timeLeft = mode === 'rush' ? 90 : Infinity;
    this.script = first ? FIRST.slice() : [];
    this.stats = { drops: 0, merges: 0, combo: 0, skills: 0, renaissance: 0, top: 0, born: Array(MAX + 1).fill(0) };
    this.q = [];
    if (restore) this.load(restore); else this.fill();
  }

  // ---- 手持ち ----
  get hold() { return this.q[0]; }
  get next() { return this.q[1]; }
  fill() { while (this.q.length < 2) this.q.push(this.gen()); }
  gen() {
    if (this.prog > 0) {
      this.prog--;
      const b = this.bestTarget(new Set(this.q.map((p) => p.target)));
      if (b) return { t: b.t, target: b.id };
    }
    if (this.script.length) return { t: this.script.shift() };
    let n = this.pr() * WEIGHTS.reduce((a, b) => a + b);
    for (let i = 0; i < WEIGHTS.length; i++) if ((n -= WEIGHTS[i]) < 0) return { t: i };
    return { t: 0 };
  }
  // 真上から届く天才のうち、いちばん大きいもの
  bestTarget(skip = new Set(), maxT = 4) {
    let best = null;
    for (const b of this.balls) {
      if (b.t < 0 || b.t > maxT || skip.has(b.id) || (best && best.t >= b.t)) continue;
      if (this.reachable(b, R[b.t])) best = b;
    }
    return best;
  }
  reachable(b, r) {
    const x = Math.min(W - r, Math.max(r, b.x));
    return !this.balls.some((c) => c !== b && c.y < b.y && Math.abs(c.x - x) < (c.r + r) * 0.88);
  }
  get lid() { return this.fx.some((f) => f.lid); }
  get canDrop() { return !this.over && !this.ending && this.cool <= 0 && !this.lid && this.dropsLeft > 0 && this.timeLeft > 0; }
  pieceR(p) { return (p.t === WILD ? 22 : R[p.t]) * this.sizeK; }

  drop(x) {
    if (!this.canDrop) return false;
    const p = this.q.shift(), r = this.pieceR(p);
    const b = this.add(p.t, Math.min(W - r, Math.max(r, x)), SPAWN_Y);
    b.vy = 260; b.r = r;
    this.fill();
    this.cool = 0.42; this.stats.drops++; this.dropsLeft--;
    this.ev.push({ k: 'drop', t: p.t, x: b.x });
    return true;
  }
  add(t, x, y) {
    const r = (t === WILD ? 22 : R[t]) * this.sizeK;
    const b = { id: this.id++, t, x, y, vx: 0, vy: 0, a: 0, w: 0, r, age: 0, over: 0, hit: false, px: x, py: y, pa: 0 };
    this.balls.push(b);
    return b;
  }
  targetR(b) { return (b.t === WILD ? 22 : R[b.t]) * this.sizeK; }

  // ---- 1フレーム進める ----
  step(dt = 1 / 60) {
    if (this.over) return;
    this.time += dt; this.cool -= dt;
    if ((this.comboT -= dt) <= 0) this.combo = 0;
    let g = 1, ga = 0;
    for (const f of this.fx) {
      f.t += dt; f.run(f, dt);
      if (f.grav != null) g = Math.min(g, f.grav);
      if (f.ang) ga = f.ang;
    }
    this.fx = this.fx.filter((f) => { if (f.t < f.dur) return true; f.end?.(f); return false; });
    const ax = Math.sin(ga) * GRAV * g, ay = Math.cos(ga) * GRAV * g, h = dt / SUB;
    const kr = 1 - Math.exp(-dt * 16);
    for (const b of this.balls) { b.age += dt; b.r += (this.targetR(b) - b.r) * kr; b.m = b.r * b.r * 0.01; }
    this.near = null;
    for (let s = 0; s < SUB; s++) this.sub(h, ax, ay);
    this.judge(dt);
  }

  sub(h, ax, ay) {
    const B = this.balls, hits = [], ceil = this.lid ? Math.min(0, this.lidY) : -1e4;
    for (const b of B) {
      b.vx += (ax + (b.ax || 0)) * h; b.vy += (ay + (b.ay || 0)) * h;
      b.px = b.x; b.py = b.y; b.pa = b.a;
      b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
    }
    this.pend = null;
    const near = this.near ||= this.neighbors();
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < near.length; i += 2) {
        const a = near[i], b = near[i + 1], dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2) || 1e-4, nx = d2 ? dx / d : 0, ny = d2 ? dy / d : -1;
        this.contact(a, b, nx, ny, rr - d, it ? null : hits);
        if (!it && this.pairs(a, b)) (this.pend ||= []).push([a, b]);
      }
      for (const b of B) {
        if (b.x < b.r) this.contact(b, null, -1, 0, b.r - b.x, it ? null : hits);
        if (b.x > W - b.r) this.contact(b, null, 1, 0, b.x + b.r - W, it ? null : hits);
        if (b.y > H - b.r) this.contact(b, null, 0, 1, b.y + b.r - H, it ? null : hits);
        if (b.y < ceil + b.r) this.contact(b, null, 0, -1, ceil + b.r - b.y, it ? null : hits);
      }
    }
    for (const b of B) {
      b.vx = (b.x - b.px) / h; b.vy = (b.y - b.py) / h; b.w = (b.a - b.pa) / h * (1 - 1.4 * h);
      const v = Math.hypot(b.vx, b.vy), k = (v > VMAX ? VMAX / v : 1) * (1 - 0.25 * h);
      b.vx *= k; b.vy *= k; b.w = Math.max(-14, Math.min(14, b.w));
    }
    for (const [a, b, nx, ny, vn] of hits) { // はね返り
      const wa = 1 / a.m, wb = b ? 1 / b.m : 0;
      const now = (a.vx - (b ? b.vx : 0)) * nx + (a.vy - (b ? b.vy : 0)) * ny;
      const j = (now + vn * REST) / (wa + wb);
      if (j <= 0) continue;
      a.vx -= nx * j * wa; a.vy -= ny * j * wa;
      if (b) { b.vx += nx * j * wb; b.vy += ny * j * wb; }
      if (vn > 330) this.ev.push({ k: 'bump', v: vn, t: a.t });
    }
    if (this.pend) for (const [a, b] of this.pend) if (!a.dead && !b.dead) this.merge(a, b);
    if (this.dirty) { this.balls = B.filter((b) => !b.dead); this.dirty = false; this.near = null; }
  }
  // このフレームのあいだに触れうる組だけを先に選ぶ
  neighbors() {
    const B = this.balls, out = [];
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j], rr = a.r + b.r + 6 + (Math.hypot(a.vx, a.vy) + Math.hypot(b.vx, b.vy) + 120) / 50;
      if (Math.abs(a.x - b.x) < rr && Math.abs(a.y - b.y) < rr) out.push(a, b);
    }
    return out;
  }

  // 位置ベースの接触解決。めりこみ分は速度に変えないので、合体で膨らんでも爆発しない
  contact(a, b, nx, ny, pen, hits) {
    if (!(pen > 1e-9)) return; // 誤差で0になると下の割り算が壊れる
    const wa = 1 / a.m, wb = b ? 1 / b.m : 0, s = pen / (wa + wb);
    if (hits) {
      const vn = (a.vx - (b ? b.vx : 0)) * nx + (a.vy - (b ? b.vy : 0)) * ny;
      if (vn > 90) hits.push([a, b, nx, ny, vn]);
      a.hit = true; if (b) b.hit = true;
    }
    const old = b
      ? a.r + b.r - Math.hypot(b.px - a.px, b.py - a.py)
      : pen - (a.x - a.px) * nx - (a.y - a.py) * ny;
    const k = Math.min(1, Math.max(0, old / pen));
    const ax = nx * s * wa, ay = ny * s * wa;
    a.x -= ax; a.y -= ay; a.px -= ax * k; a.py -= ay * k;
    if (b) { const bx = nx * s * wb, by = ny * s * wb; b.x += bx; b.y += by; b.px += bx * k; b.py += by * k; }
    const tx = -ny, ty = nx;
    let rel = (a.x - a.px) * tx + (a.y - a.py) * ty + a.r * (a.a - a.pa);
    if (b) rel -= (b.x - b.px) * tx + (b.y - b.py) * ty - b.r * (b.a - b.pa);
    const lim = MU * s, l = Math.max(-lim, Math.min(lim, rel / (3 * wa + 3 * wb)));
    a.x -= tx * l * wa; a.y -= ty * l * wa; a.a -= (2 * l * wa) / a.r;
    if (b) { b.x += tx * l * wb; b.y += ty * l * wb; b.a -= (2 * l * wb) / b.r; }
  }

  // ---- 合体 ----
  pairs(a, b) {
    if (a.dead || b.dead || a.age < 0.1 || b.age < 0.1) return false;
    if (a.t === WILD || b.t === WILD) return !(a.t === b.t) && Math.max(a.t, b.t) < MAX;
    return a.t === b.t;
  }
  merge(a, b, at = null) {
    const t = Math.max(a.t, b.t), wild = a.t !== b.t;
    const big = a.t >= b.t ? a : b;
    const x = at ? at.x : wild ? big.x : (a.x + b.x) / 2, y = at ? at.y : wild ? big.y : (a.y + b.y) / 2;
    a.dead = b.dead = this.dirty = true;
    this.bumpCombo();
    if (t === MAX) return this.renaissance(x, y);
    const n = this.add(t + 1, x, y);
    n.r = big.r; n.m = n.r * n.r * 0.01; n.vx = (a.vx + b.vx) * 0.25; n.vy = (a.vy + b.vy) * 0.25; n.a = big.a; n.hit = true;
    this.born(n, true);
  }
  bumpCombo() {
    this.combo++; this.comboT = 0.72;
    this.stats.merges++; this.stats.combo = Math.max(this.stats.combo, this.combo);
    this.gauge = Math.min(GENIUS[this.partner].need, this.gauge + 1);
  }
  born(n, isMerge) {
    const pts = Math.round(BORN_SCORE[n.t] * (1 + (Math.max(1, this.combo) - 1) * 0.5));
    this.score += pts; this.stats.born[n.t]++;
    const top = n.t > this.stats.top; if (top) this.stats.top = n.t;
    this.ev.push({ k: 'merge', t: n.t, x: n.x, y: n.y, combo: this.combo, pts, top, isMerge });
    for (const c of this.balls) { // まわりを軽くはじく
      if (c === n || c.dead) continue;
      const dx = c.x - n.x, dy = c.y - n.y, d = Math.hypot(dx, dy) || 1, reach = R[n.t] + c.r + 14;
      if (d < reach) { const p = (60 + n.t * 9) * Math.min(1.4, R[n.t] / c.r); c.vx += dx / d * p; c.vy += dy / d * p; }
    }
    if (n.t >= AUTO_FROM) this.fire(n.t, 'born');
  }
  renaissance(x, y) {
    this.stats.renaissance++;
    let pts = 10000;
    for (const b of this.balls) if (!b.dead) { b.dead = true; pts += 50 * (b.t + 2); this.ev.push({ k: 'pop', t: b.t, x: b.x, y: b.y }); }
    this.dirty = true; this.score += pts;
    this.ev.push({ k: 'renaissance', x, y, pts });
  }
  remove(b, pts = 0) {
    if (b.dead) return;
    b.dead = this.dirty = true; this.score += pts;
    this.ev.push({ k: 'pop', t: b.t, x: b.x, y: b.y, pts });
  }
  sweep() { if (this.dirty) { this.balls = this.balls.filter((b) => !b.dead); this.dirty = false; } }

  // ---- スキル ----
  get ready() { return this.gauge >= GENIUS[this.partner].need; }
  useSkill() {
    if (!this.ready || this.over || this.ending || this.lid) return false;
    this.gauge = 0; this.stats.skills++;
    this.fire(this.partner, 'active');
    return true;
  }
  fire(id, src) {
    this.ev.push({ k: 'skill', id, src });
    const f = this.SKILL[id].call(this, src);
    if (f) { f.t = 0; f.id = id; f.run ||= () => {}; this.fx.push(f); if (f.lid) this.lidY = Math.min(0, ...this.balls.map((b) => b.y - b.r)) - 4; }
  }
  // at[] の時刻がくるたびに fn を1回ずつ呼ぶ
  timed(at, fn, extra = {}) {
    let i = 0;
    return { dur: at[at.length - 1] + 0.3, run: (f) => { while (i < at.length && f.t >= at[i]) { fn(i++); this.sweep(); } }, ...extra };
  }
  SKILL = [
    function beat() {
      const at = [0, 1, 2, 3, 4, 5, 6].map((i) => 0.1 + i * 0.34);
      return this.timed(at, (i) => {
        this.ev.push({ k: 'beat', i });
        for (const b of this.balls) { b.vy -= 330 + this.fr() * 220; b.vx += (this.fr() - 0.5) * 380; }
      }, { lid: true, dur: 3 });
    },
    function rewrite() {
      return this.timed([0.15, 0.5, 0.85], () => {
        let best = null, bs = -1e9;
        const B = this.balls.filter((b) => b.t >= 0 && !b.dead);
        for (const a of B) for (const b of B) {
          if (a.t <= b.t || a.t > 6 || Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r + 4) continue;
          const sc = -(a.t - b.t) * 3 + a.t;
          if (sc > bs) { bs = sc; best = [a, b]; }
        }
        if (!best) return;
        this.ev.push({ k: 'rewrite', x: best[1].x, y: best[1].y });
        best[1].t = best[0].t; this.merge(best[0], best[1]);
      });
    },
    function attract() {
      return { dur: 5, grav: 0.12, run: () => {
        for (const a of this.balls) {
          a.ax = a.ay = 0;
          let m = null, md = 1e9;
          for (const b of this.balls) if (b !== a && b.t === a.t && a.t >= 0) { const d = Math.hypot(b.x - a.x, b.y - a.y); if (d < md) { md = d; m = b; } }
          if (m) { a.ax = (m.x - a.x) / md * 1500; a.ay = (m.y - a.y) / md * 1500; a.mate = m.id; } else a.mate = 0;
        }
      }, end: () => { for (const b of this.balls) { b.ax = b.ay = 0; b.mate = 0; } } };
    },
    function program() {
      this.prog = 5; this.q = []; this.fill();
      return { dur: 0.6 };
    },
    function wave() {
      return { dur: 1.7, front: -90, run: (f) => {
        f.front = -90 + (W + 180) * Math.min(1, f.t / 1.5);
        for (const b of this.balls) {
          if (b.x > f.front || b.wave === f || b.dead) continue;
          b.wave = f;
          if (b.t <= 2) this.remove(b, 10 * (b.t + 2)); else { b.vx += 190; b.vy -= 150; }
        }
        this.sweep();
      } };
    },
    function halfLife() {
      this.fx = this.fx.filter((f) => f.id !== 5);
      this.sizeK = 0.7;
      return { dur: 9, end: () => { this.sizeK = 1; } };
    },
    function evolve(src) {
      return this.timed(src === 'born' ? [0.2] : [0.2, 0.95], () => {
        const ts = this.balls.filter((b) => b.t >= 0).map((b) => b.t), lo = Math.min(...ts);
        if (!ts.length || lo > 5) return;
        for (const b of this.balls) if (b.t === lo) { b.t++; b.age = 0; this.stats.born[b.t]++; this.score += BORN_SCORE[b.t]; this.ev.push({ k: 'evolve', t: b.t, x: b.x, y: b.y }); }
      });
    },
    function bolt(src) {
      return this.timed(src === 'born' ? [0.2] : [0.2, 0.52, 0.84, 1.16], () => {
        const seen = {}; let best = null;
        for (const b of this.balls) {
          if (b.t < 0) continue;
          const o = seen[b.t];
          if (o) { if (!best || b.t > best[0].t) best = [o, b]; } else seen[b.t] = b;
        }
        if (!best) return;
        const [a, b] = best, low = a.y > b.y ? a : b;
        this.ev.push({ k: 'bolt', x1: a.x, y1: a.y, x2: b.x, y2: b.y });
        this.merge(a, b, low);
      });
    },
    function rotate() {
      return { dur: 4.4, lid: true, ang: 0, run: (f) => { const u = Math.min(1, f.t / 3.9); f.ang = Math.PI * 2 * u * u * (3 - 2 * u); } };
    },
    function rainbow(src) {
      const n = src === 'born' ? 1 : 2;
      for (let i = 0; i < n; i++) this.q.unshift({ t: WILD });
      return { dur: 0.6 };
    },
  ];

  // ---- 勝敗 ----
  judge(dt) {
    let mx = 0, top = H;
    const free = this.lid || this.fx.some((f) => f.grav != null);
    for (const b of this.balls) {
      if (!b.hit || b.age < 0.6) continue;
      if (Math.hypot(b.vx, b.vy) < 260) top = Math.min(top, b.y - b.r);
      if (b.y - b.r * 0.86 < 0 && !free) b.over += dt; else b.over = Math.max(0, b.over - dt * 3);
      mx = Math.max(mx, b.over);
    }
    this.fillRate = Math.max(0, Math.min(1, 1 - top / H));
    this.danger = Math.min(1, Math.max(0, (mx - 0.25) / DANGER_TIME));
    if (this.danger >= 1) {
      if (this.mode === 'zen') return this.sneeze();
      return this.finish('punk');
    }
    if (this.timeLeft !== Infinity && !this.ending) {
      const was = this.timeLeft; this.timeLeft = Math.max(0, was - dt);
      if (this.timeLeft <= 10 && Math.ceil(was) !== Math.ceil(this.timeLeft)) this.ev.push({ k: 'tick', n: Math.ceil(this.timeLeft) });
    }
    if ((this.timeLeft <= 0 || this.dropsLeft <= 0) && !this.over) {
      this.ending += dt; // 最後の連鎖が落ち着くまで待つ
      if (this.ending > 1.2 && ((this.comboT <= 0 && !this.fx.length) || this.ending > 7)) this.finish('end');
    }
  }
  sneeze() {
    this.ev.push({ k: 'sneeze' });
    for (const b of this.balls) { if (b.t <= 3 || b.y - b.r < 30) this.remove(b, 0); b.over = 0; }
    this.sweep(); this.danger = 0;
  }
  finish(why) { this.over = true; this.ev.push({ k: 'over', why }); }

  // ---- 中断と再開 ----
  save() {
    return { v: 1, mode: this.mode, partner: this.partner, score: this.score, time: this.time, gauge: this.gauge, prog: this.prog,
      dropsLeft: this.dropsLeft === Infinity ? null : this.dropsLeft, timeLeft: this.timeLeft === Infinity ? null : this.timeLeft,
      q: this.q.map((p) => ({ t: p.t })), script: this.script, stats: this.stats, pr: this.pr.get(), fr: this.fr.get(),
      balls: this.balls.map((b) => [b.t, Math.round(b.x), Math.round(b.y), +b.a.toFixed(2)]) };
  }
  load(s) {
    Object.assign(this, { mode: s.mode, partner: s.partner, score: s.score, time: s.time, gauge: s.gauge, prog: s.prog,
      dropsLeft: s.dropsLeft ?? Infinity, timeLeft: s.timeLeft ?? Infinity, q: s.q, script: s.script, stats: s.stats });
    this.pr.set(s.pr); this.fr.set(s.fr);
    for (const [t, x, y, a] of s.balls) { const b = this.add(t, x, y); b.a = a; b.hit = true; }
    this.fill();
  }
}

// タイトル画面のお手本プレイと、バランス確認に使う自動プレイヤー
export function botX(g, rnd = Math.random, skill = 1) {
  const p = g.hold, r = g.pieceR(p);
  if (rnd() > skill) return r + rnd() * (W - 2 * r);
  let best = W / 2, bs = -1e9;
  for (let i = 0; i <= 24; i++) {
    const x = r + (W - 2 * r) * i / 24;
    let y = H - r, on = null;
    for (const b of g.balls) {
      const dx = Math.abs(b.x - x), rr = b.r + r;
      if (dx < rr) { const yy = b.y - Math.sqrt(rr * rr - dx * dx); if (yy < y) { y = yy; on = b; } }
    }
    let s = y / H * 6 + rnd() * 0.4;
    if (on) s += p.t === WILD ? on.t * 3 : on.t === p.t ? 12 : on.t === p.t + 1 ? 2.5 : on.t < p.t ? -4 : 0;
    if (s > bs) { bs = s; best = x; }
  }
  return best;
}
