// 自動プレイヤーで遊ばせて、1プレイの長さと到達点の分布を見る。 npm run balance [回数]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Game, botX, makeRng } from '../js/core.js';
import { GENIUS, iqOf } from '../js/data.js';
const CAP = 600; // ゲーム内の秒数の上限

function play({ mode, partner, skill, seed, gap }) {
  const g = new Game({ mode, partner, seed }), rnd = makeRng(seed + 77); let wait = 0;
  while (!g.over && g.time < CAP) {
    g.step(); g.ev.length = 0; wait -= 1 / 60;
    if (g.ready && (g.fillRate > 0.6 || g.danger > 0)) g.useSkill();
    if (g.canDrop && wait <= 0) { g.drop(botX(g, rnd, skill)); wait = gap; }
  }
  return { time: g.time, score: g.score, ...g.stats };
}
if (!isMainThread) {
  parentPort.on('message', (job) => parentPort.postMessage({ i: job.i, r: play(job) }));
} else {
  const N = +process.argv[2] || 24, jobs = [], group = (name, n, f) => { for (let i = 0; i < n; i++) jobs.push({ name, i: jobs.length, ...f(i) }); };
  for (const [name, skill] of [['でたらめ', 0], ['初心者', 0.55], ['上手', 1]]) group(name, N, (i) => ({ mode: 'normal', partner: i % 10, skill, seed: 1000 + i, gap: 0.9 }));
  for (let p = 0; p < 10; p++) group('相棒 ' + GENIUS[p].name, Math.ceil(N / 2), (i) => ({ mode: 'normal', partner: p, skill: 0.8, seed: 5000 + i, gap: 0.9 }));
  for (const mode of ['rush', 'daily']) group(mode, N, (i) => ({ mode, partner: i % 10, skill: 0.8, seed: 9000 + i, gap: 0.55 }));
  const out = []; let k = 0, done = 0;
  await new Promise((ok) => { for (let c = 0; c < Math.min(4, availableParallelism()); c++) {
    const w = new Worker(new URL(import.meta.url)), next = () => (k < jobs.length ? w.postMessage(jobs[k++]) : w.terminate());
    w.on('message', ({ i, r }) => { out[i] = r; if (++done === jobs.length) ok(); next(); }); next();
  } });
  const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];
  for (const name of new Set(jobs.map((j) => j.name))) {
    const g = out.filter((_, i) => jobs[i].name === name), tops = Array(10).fill(0); g.forEach((r) => tops[r.top]++);
    console.log(name.padEnd(9, '　'), '秒', [.1, .5, .9].map((p) => Math.round(q(g.map((r) => r.time), p))).join('/'), '点', [.1, .5, .9].map((p) => q(g.map((r) => r.score), p)).join('/'),
      'IQ', iqOf(q(g.map((r) => r.score), .5)), 'コンボ', q(g.map((r) => r.combo), .5), 'スキル', q(g.map((r) => r.skills), .5), '到達', tops.join(' '), 'ルネ', g.reduce((a, r) => a + r.renaissance, 0));
  }
}
