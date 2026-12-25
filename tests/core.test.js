import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, botX, makeRng, R, W, H, WILD, MAX } from '../js/core.js';
import { GENIUS, MISSIONS, FACES, iqOf } from '../js/data.js';

const sane = (g) => g.balls.every((b) => [b.x, b.y, b.vx, b.vy, b.a, b.r].every(Number.isFinite) && b.x > -1 && b.x < W + 1 && b.y < H + 1);
function play(o, { sec = 60, gap = 0.7, skill = 0.8, each } = {}) {
  const g = new Game(o), rnd = makeRng(9); let w = 0;
  for (let i = 0; i < sec * 60 && !g.over; i++) { g.step(); w -= 1 / 60; if (g.canDrop && w <= 0) { g.drop(botX(g, rnd, skill)); w = gap; } each?.(g, i); }
  return g;
}
const settle = (g, s = 2) => { for (let i = 0; i < s * 60; i++) g.step(); };

test('同じ天才は次の天才になり、違う天才は合体しない', () => {
  for (let t = 0; t < MAX; t++) {
    const g = new Game(); g.add(t, W / 2, H - R[t]); g.add(t, W / 2 + 4, H - R[t] * 3 + 4); settle(g, 1);
    assert.equal(g.stats.born[t + 1] >= 1, true, GENIUS[t].name);
  }
  const g = new Game(); g.add(0, 100, 400); g.add(1, 110, 300); settle(g); assert.deepEqual(g.balls.map((b) => b.t).sort(), [0, 1]);
});
test('ダ・ヴィンチ2人でルネサンス。頭が空になりゲームは続く', () => {
  const g = new Game(); g.add(MAX, 120, 300); g.add(MAX, 250, 300); g.add(0, 20, 20); settle(g);
  assert.equal(g.stats.renaissance, 1); assert.equal(g.balls.length, 0); assert.ok(g.score >= 10000); assert.equal(g.over, false);
});
test('虹玉は相手を1段進化させる', () => {
  const g = new Game(); g.add(4, 180, 380); g.add(WILD, 180, 300); settle(g, 1); assert.deepEqual(g.balls.map((b) => b.t), [5]);
});
test('同じ種なら同じ展開になる(今日のお題の公平さ)', () => {
  const a = play({ mode: 'daily', seed: 20261225, partner: 5 }), b = play({ mode: 'daily', seed: 20261225, partner: 5 });
  assert.equal(a.score, b.score); assert.deepEqual(a.save(), b.save());
});
test('積みすぎるとパンクし、のんびりでは終わらない', () => {
  const g = play({ seed: 4 }, { sec: 400, gap: 0.43, skill: 0 }); assert.equal(g.over, true);
  let sneeze = 0; const z = play({ mode: 'zen', seed: 4 }, { sec: 240, gap: 0.43, skill: 0, each: (g) => { sneeze += g.ev.splice(0).filter((e) => e.k === 'sneeze').length; } });
  assert.equal(z.over, false); assert.ok(sneeze > 0);
});
test('線の下に収まっていれば終わらず、線を越えた塔はパンクする', () => {
  const low = new Game(); for (let i = 0; i < 4; i++) low.add(5 + (i % 2), i % 2 ? 280 : 70, 80 + i * 90); settle(low, 8);
  assert.ok(low.balls.every((b) => b.y - b.r > 0), '前提: 全員が線の下'); assert.equal(low.over, false);
  const tall = new Game(); for (let i = 0; i < 4; i++) tall.add(5 + (i % 2), W / 2, 372 - i * 125); settle(tall, 8); // 直径の合計500 > 高さ430
  assert.equal(tall.over, true);
});
test('今日のお題は70手、ラッシュは90秒で終わる', () => {
  const d = play({ mode: 'daily', seed: 7 }, { sec: 200 }); assert.equal(d.over, true); assert.ok(d.stats.drops <= 70);
  const r = play({ mode: 'rush', seed: 11 }, { sec: 120, gap: 1.2 }); assert.equal(r.over, true); assert.ok(r.time <= 99);
});
for (let p = 0; p < GENIUS.length; p++) test(`スキル「${GENIUS[p].skill}」を連発しても壊れない`, () => {
  const g = play({ mode: 'zen', seed: 100 + p, partner: p }, { sec: 45, each: (g, i) => { if (i % 150 === 149) { g.gauge = 99; g.useSkill(); } if (i % 10 === 0) assert.ok(sane(g), `${i}フレーム目`); } });
  assert.ok(g.stats.skills > 5); settle(g, 10); assert.ok(g.balls.every((b) => Math.abs(b.r - R[b.t < 0 ? 0 : b.t]) < 6)); assert.equal(g.sizeK, 1);
});
test('中断データから続きを遊べる', () => {
  const g = play({ seed: 21, partner: 2 }, { sec: 25 }), s = JSON.parse(JSON.stringify(g.save())), h = new Game({ restore: s });
  assert.equal(h.score, g.score); assert.equal(h.balls.length, g.balls.length); assert.deepEqual(h.stats, g.stats); settle(h, 3); assert.ok(sane(h));
});
test('データの整合', () => {
  assert.equal(GENIUS.length, 10); assert.equal(R.length, 10);
  assert.ok(MISSIONS.reduce((a, m) => a + m.s, 0) >= Math.max(...FACES.map((f) => f.need)), '全部の顔が解放できる');
  assert.ok(iqOf(0) < iqOf(5000) && iqOf(5000) < iqOf(80000));
});
