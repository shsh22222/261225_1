// 絵をぜんぶコードで描く。天才は半径1の円の中に描き、大きさは呼び出し側が決める。
export const INK = '#3a2216';
const TAU = Math.PI * 2;

function E(c, x, y, rx, ry, f, rot = 0, st, lw) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (f) { c.fillStyle = f; c.fill(); }
  if (st) { c.strokeStyle = st; c.lineWidth = lw || 0.05; c.stroke(); }
}
function S(c, d, f, st, lw) { // SVGパスで図形
  const p = new Path2D(d);
  if (f) { c.fillStyle = f; c.fill(p); }
  if (st) { c.strokeStyle = st; c.lineWidth = lw || 0.05; c.stroke(p); }
}
function star(c, x, y, r, f, n = 5, k = 0.45, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fillStyle = f; c.fill();
}

// mood: n ふつう / b まばたき / j よろこび / s ピンチ
function face(c, m, { y = 0.1, gap = 0.27, s = 1, lash = false, mouth = true, my = 0.3, cheek = '#ff7d8a', smile = 0.13, brow = null, bw = 0.06 } = {}) {
  for (const k of [-1, 1]) {
    const x = gap * k;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 0.065 * s;
    if (m === 'j') { c.beginPath(); c.arc(x, y + 0.05 * s, 0.1 * s, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    else if (m === 'b') { c.beginPath(); c.arc(x, y - 0.03 * s, 0.09 * s, 0.15, Math.PI - 0.15); c.stroke(); }
    else if (m === 's') { E(c, x, y, 0.13 * s, 0.14 * s, '#fff', 0, INK, 0.045 * s); E(c, x, y + 0.02, 0.05 * s, 0.055 * s, INK); }
    else { E(c, x, y, 0.09 * s, 0.125 * s, INK); E(c, x - 0.03 * s, y - 0.045 * s, 0.035 * s, 0.045 * s, '#fff'); }
    if (lash) { c.lineWidth = 0.045 * s; c.beginPath(); c.moveTo(x + k * 0.09 * s, y - 0.06 * s); c.lineTo(x + k * 0.17 * s, y - 0.12 * s); c.stroke(); }
    if (cheek) { c.globalAlpha = 0.5; E(c, x * 1.62, y + 0.17 * s, 0.1 * s, 0.065 * s, cheek); c.globalAlpha = 1; }
    if (brow) { c.strokeStyle = brow; c.lineWidth = bw; c.beginPath(); const u = m === 's' ? -0.05 : 0.03; c.moveTo(x - k * 0.1, y - 0.2 - u); c.lineTo(x + k * 0.12, y - 0.2 + u); c.stroke(); }
  }
  if (!mouth) return;
  c.strokeStyle = INK; c.lineWidth = 0.055 * s;
  if (m === 'j') { const p = new Path2D(); p.arc(0, my - 0.02, smile * 1.15, 0, Math.PI); p.closePath(); c.fillStyle = '#b3243a'; c.fill(p); c.save(); c.clip(p); E(c, 0, my + smile, smile * 0.8, smile * 0.5, '#ff8a94'); c.restore(); c.stroke(p); }
  else if (m === 's') { E(c, 0, my + 0.05, 0.07 * s, 0.09 * s, '#7a1c2c', 0, INK, 0.045 * s); }
  else { c.beginPath(); c.arc(0, my - smile * 0.55, smile, 0.35, Math.PI - 0.35); c.stroke(); }
}

const DRAW = [
  // モーツァルト: 白い巻き髪のかつらと、ピンクの上着
  (c, m) => ({ base: '#ff8db4', rim: '#c9406f', in() {
    S(c, 'M-1 .55Q0 .75 1 .55V1H-1Z', '#f0558a');
    E(c, 0, -0.32, 0.92, 0.66, '#fffaf0'); E(c, 0, 0.14, 0.62, 0.58, '#ffe0c9');
    S(c, 'M-.66 -.02Q-.5 -.5 0 -.42Q.5 -.5 .66 -.02Q.3 -.3 0 -.22Q-.3 -.3 -.66 -.02Z', '#fffaf0');
    for (const k of [-1, 1]) for (const [y, r] of [[0.02, 0.2], [0.36, 0.19]]) { E(c, 0.78 * k, y, r, r * 0.9, '#fffaf0', 0, '#cdbfae', 0.05); E(c, 0.78 * k, y, r * 0.4, r * 0.34, null, 0, '#cdbfae', 0.045); }
    S(c, 'M-.42 -.68Q0 -.86 .42 -.68M-.52 -.5Q0 -.68 .52 -.5', null, '#dccfbd', 0.05);
    face(c, m, { y: 0.1, my: 0.36 });
    E(c, -0.13, 0.84, 0.17, 0.15, '#fff'); E(c, 0.13, 0.84, 0.17, 0.15, '#fff');
  }, out() { S(c, 'M0 .74L-.24 .62V.88ZM0 .74L.24 .62V.88Z', '#2d2350'); E(c, 0, 0.75, 0.07, 0.07, '#2d2350'); } }),
  // 紫式部: 長い黒髪と、かさね着
  (c, m) => ({ base: '#9a5be0', rim: '#5a2a96', in() {
    E(c, 0, -0.1, 0.94, 0.94, '#231a2e'); c.fillStyle = '#231a2e'; c.fillRect(-0.94, -0.1, 1.88, 1.2);
    E(c, 0, 0.1, 0.6, 0.62, '#fff0e2');
    S(c, 'M-.68 .2Q-.66 -.6 0 -.62Q.66 -.6 .68 .2Q.5 -.1 .42 -.3Q.2 -.32 0 -.55Q-.2 -.32 -.42 -.3Q-.5 -.1 -.68 .2Z', '#231a2e');
    for (const [y, f] of [[0.6, '#ff9ec4'], [0.68, '#fff'], [0.76, '#7fd1c0'], [0.84, '#9a5be0']]) S(c, `M-.75 1.1L-.42 ${y}L0 ${y + 0.22}L.42 ${y}L.75 1.1Z`, f);
    for (const k of [-1, 1]) E(c, 0.2 * k, -0.17, 0.085, 0.05, '#6b5866');
    face(c, m, { y: 0.1, my: 0.35, lash: true, mouth: m !== 'n' && m !== 'b' });
    if (m === 'n' || m === 'b') S(c, 'M-.08 .37Q-.04 .32 0 .35Q.04 .32 .08 .37Q0 .45 -.08 .37Z', '#e2263f');
  }, out() { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; E(c, 0.6 + Math.cos(a) * 0.12, -0.62 + Math.sin(a) * 0.12, 0.1, 0.1, '#ff9ec4'); } E(c, 0.6, -0.62, 0.07, 0.07, '#ffe27a'); } }),
  // ニュートン: 長い巻き毛と、頭のりんご
  (c, m) => ({ base: '#ef4238', rim: '#9c1a16', in() {
    for (const k of [-1, 1]) for (const [x, y, r] of [[0.5, -0.5, 0.42], [0.72, -0.1, 0.36], [0.74, 0.32, 0.34], [0.62, 0.68, 0.32]]) E(c, x * k, y, r, r, '#a8744a');
    E(c, 0, 0.12, 0.58, 0.62, '#ffdcc0');
    S(c, 'M0 -.52Q-.5 -.5 -.62 .1Q-.86 -.2 -.5 -.7Q-.2 -.92 0 -.7Q.2 -.92 .5 -.7Q.86 -.2 .62 .1Q.5 -.5 0 -.52Z', '#a8744a');
    S(c, 'M-.74 -.2Q-.6 0 -.78 .16M-.72 .4Q-.6 .54 -.7 .7M.74 -.2Q.6 0 .78 .16M.72 .4Q.6 .54 .7 .7', null, '#7d5030', 0.06);
    S(c, 'M-.3 .74Q0 .62 .3 .74L.2 1.1H-.2Z', '#fff');
    face(c, m, { y: 0.08, my: 0.34, brow: '#7d5030' });
  }, out() {
    S(c, 'M0 -1.12C-.14 -1.24 -.4 -1.14 -.37 -.84C-.34 -.58 -.14 -.5 0 -.58C.14 -.5 .34 -.58 .37 -.84C.4 -1.14 .14 -1.24 0 -1.12Z', '#ff2f3d', INK, 0.055);
    S(c, 'M0 -1.08Q.01 -1.24 .1 -1.32', null, INK, 0.07); S(c, 'M.06 -1.2Q.2 -1.42 .4 -1.27Q.26 -1.1 .06 -1.2Z', '#5fc23a', INK, 0.04); E(c, -0.19, -0.92, 0.05, 0.1, '#ffb1b1', 0.4);
  } }),
  // エイダ: 花かざりの髪と、歯車のブローチ
  (c, m) => ({ base: '#17b3a3', rim: '#0a6b62', in() {
    E(c, 0, -0.18, 0.86, 0.8, '#5a3322'); for (const k of [-1, 1]) { E(c, 0.72 * k, 0.3, 0.27, 0.34, '#5a3322'); S(c, `M${0.58 * k} .16Q${0.74 * k} .26 ${0.88 * k} .16M${0.56 * k} .34Q${0.72 * k} .44 ${0.88 * k} .34`, null, '#7d4c35', 0.05); }
    E(c, 0, 0.14, 0.57, 0.58, '#ffe3cf');
    S(c, 'M0 -.52Q-.46 -.5 -.6 .22Q-.76 -.3 -.4 -.6Q-.2 -.74 0 -.66Q.2 -.74 .4 -.6Q.76 -.3 .6 .22Q.46 -.5 0 -.52Z', '#5a3322');
    S(c, 'M-.8 1.1Q-.5 .62 0 .8Q.5 .62 .8 1.1Z', '#0d8f83'); face(c, m, { y: 0.12, my: 0.38, lash: true });
  }, out() {
    for (const [x, y, r, f] of [[-0.6, -0.62, 0.15, '#ffd84a'], [-0.32, -0.8, 0.16, '#fff'], [0, -0.87, 0.18, '#ff7fa6'], [0.32, -0.8, 0.16, '#fff'], [0.6, -0.62, 0.15, '#ffd84a']]) { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; E(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.5, f); } E(c, x, y, r * 0.36, r * 0.36, '#ff9d2e'); }
    star(c, 0, 0.84, 0.17, '#ffd84a', 8, 0.76); E(c, 0, 0.84, 0.06, 0.06, '#0a6b62');
  } }),
  // 北斎: まげの老人と、神奈川沖の波
  (c, m) => ({ base: '#8fd0f7', rim: '#15508f', in() {
    E(c, 0, 0, 0.7, 0.74, '#f7cfa6'); for (const k of [-1, 1]) E(c, 0.67 * k, -0.02, 0.2, 0.34, '#eef0f2');
    S(c, 'M-.62 -.3Q-.4 -.55 0 -.52Q.4 -.55 .62 -.3Q.5 -.78 0 -.8Q-.5 -.78 -.62 -.3Z', '#f7cfa6');
    S(c, 'M-.2 -.4Q0 -.45 .2 -.4M-.16 -.3Q0 -.34 .16 -.3', null, '#d79f72', 0.04);
    for (const k of [-1, 1]) S(c, `M${0.14 * k} -.12Q${0.3 * k} -.28 ${0.48 * k} -.08Q${0.3 * k} -.16 ${0.14 * k} -.12Z`, '#fff', '#c9ced4', 0.03);
    face(c, m, { y: 0.07, my: 0.32, s: 0.92 });
    S(c, 'M-1.1 .62Q-.8 .34 -.55 .56Q-.42 .7 -.2 .62Q0 .5 .2 .64Q.42 .74 .6 .54Q.84 .36 1.1 .62V1.2H-1.1Z', '#1f63b8');
    S(c, 'M-1.1 .62Q-.8 .34 -.55 .56Q-.42 .7 -.2 .62Q0 .5 .2 .64Q.42 .74 .6 .54Q.84 .36 1.1 .62', null, '#fff', 0.12);
    for (const [x, y] of [[-0.66, 0.42], [-0.44, 0.5], [0.42, 0.5], [0.7, 0.4], [0, 0.48]]) E(c, x, y, 0.055, 0.055, '#fff');
    S(c, 'M-.8 .84Q-.4 .72 0 .86Q.4 .98 .8 .84', null, '#6fb4ee', 0.06);
  }, out() {
    S(c, 'M-.13 -.76Q-.2 -1.02 0 -1.06Q.2 -1.02 .13 -.76Z', '#dfe3e8', INK, 0.045); S(c, 'M-.14 -.8H.14', null, '#ef4238', 0.08);
    c.save(); c.translate(0.78, -0.5); c.rotate(0.62); c.fillStyle = '#c98a4b'; c.fillRect(-0.045, -0.36, 0.09, 0.62); S(c, 'M-.06 -.36Q-.08 -.54 0 -.68Q.08 -.54 .06 -.36Z', INK); c.restore();
  } }),
  // キュリー: ふわっとまとめた髪と、光るフラスコ
  (c, m) => ({ base: '#c9f25a', rim: '#557d0c', in() {
    c.globalAlpha = 0.55; star(c, 0, 0, 1.3, '#efffb0', 12, 0.6); c.globalAlpha = 1;
    S(c, 'M-.86 1.1Q-.7 .56 0 .66Q.7 .56 .86 1.1Z', '#2f3440');
    E(c, 0, -0.26, 0.76, 0.6, '#d8b98c'); E(c, 0, -0.76, 0.3, 0.23, '#d8b98c', 0, '#b08f61', 0.045);
    E(c, 0, 0.12, 0.56, 0.58, '#ffe2cb');
    S(c, 'M-.6 .16Q-.62 -.46 0 -.46Q.62 -.46 .6 .16Q.52 -.16 .3 -.28Q.05 -.18 -.2 -.3Q-.5 -.18 -.6 .16Z', '#d8b98c');
    S(c, 'M-.5 -.5Q-.1 -.7 .3 -.6M-.62 -.26Q-.4 -.52 -.1 -.56', null, '#b08f61', 0.045);
    face(c, m, { y: 0.1, my: 0.35, lash: true, brow: '#a98452', bw: 0.045 }); S(c, 'M-.2 .7Q0 .8 .2 .7V.82Q0 .9 -.2 .82Z', '#fff');
  }, out() {
    c.save(); c.translate(0.58, 0.55); c.rotate(0.2);
    S(c, 'M-.08 -.34H.08V-.1L.3 .26Q.3 .38 .18 .38H-.18Q-.3 .38 -.3 .26L-.08 -.1Z', '#f2ffff', INK, 0.05); S(c, 'M-.18 .1H.18L.26 .26Q.26 .33 .17 .33H-.17Q-.26 .33 -.26 .26Z', '#6dea2f'); E(c, -0.06, 0.22, 0.04, 0.04, '#f4ffb8'); E(c, 0.1, 0.18, 0.03, 0.03, '#f4ffb8'); S(c, 'M-.12 -.34H.12', null, INK, 0.08); c.restore();
  } }),
  // ダーウィン: 大きな白ひげと、頭にとまるフィンチ
  (c, m) => ({ base: '#f58a1f', rim: '#94480a', in() {
    S(c, 'M-1 1.1Q-.9 .5 0 .5Q.9 .5 1 1.1Z', '#6b4226'); E(c, 0, -0.12, 0.74, 0.76, '#ffd3ae');
    for (const k of [-1, 1]) E(c, 0.72 * k, 0.02, 0.19, 0.36, '#f6f3ee');
    S(c, 'M-.78 .1Q-.5 .2 -.3 .2Q0 .1 .3 .2Q.5 .2 .78 .1Q.86 .6 .5 .82Q.3 1 0 .98Q-.3 1 -.5 .82Q-.86 .6 -.78 .1Z', '#fffdf8', '#dcd5c8', 0.04);
    S(c, 'M-.42 .5Q-.36 .72 -.24 .82M.42 .5Q.36 .72 .24 .82M-.12 .66Q-.08 .82 0 .88', null, '#dcd5c8', 0.05);
    S(c, 'M-.3 -.5Q0 -.56 .3 -.5M-.22 -.38Q0 -.42 .22 -.38', null, '#e6a77b', 0.04);
    for (const k of [-1, 1]) S(c, `M${0.1 * k} -.15Q${0.28 * k} -.36 ${0.5 * k} -.13Q${0.3 * k} -.2 ${0.1 * k} -.15Z`, '#fffdf8', '#cfc6b6', 0.03);
    face(c, m, { y: 0.02, my: 0.4, s: 0.95, mouth: false }); E(c, 0, 0.13, 0.1, 0.075, '#f3b387');
    if (m === 'j') E(c, 0, 0.4, 0.13, 0.11, '#b3243a', 0, INK, 0.04); else if (m === 's') E(c, 0, 0.42, 0.08, 0.09, '#7a1c2c'); else S(c, 'M-.13 .36Q0 .46 .13 .36', null, INK, 0.05);
    S(c, 'M0 .22Q-.2 .16 -.34 .32Q-.14 .36 0 .28Q.14 .36 .34 .32Q.2 .16 0 .22Z', '#fffdf8', '#dcd5c8', 0.03);
  }, out() {
    E(c, 0.12, -0.98, 0.24, 0.18, '#8a5a33', -0.2, INK, 0.045); E(c, -0.1, -1.12, 0.14, 0.13, '#8a5a33', 0, INK, 0.045); E(c, 0.1, -0.93, 0.14, 0.1, '#f7d9a8', -0.2);
    S(c, 'M-.22 -1.14L-.42 -1.06L-.2 -1.03Z', '#ffc62e', INK, 0.035); E(c, -0.13, -1.14, 0.03, 0.03, '#fff'); E(c, -0.13, -1.14, 0.018, 0.018, INK); S(c, 'M.3 -1.04L.52 -1.18L.46 -.98Z', '#6b4226', INK, 0.035); S(c, 'M.06 -.8V-.7M.16 -.8V-.7', null, INK, 0.04);
  } }),
  // テスラ: まんなか分けの黒髪と、両わきの稲妻
  (c, m) => ({ base: '#ffd21f', rim: '#a06d00', in() {
    for (const k of [-1, 1]) S(c, `M${0.9 * k} -.62L${0.6 * k} .02H${0.78 * k}L${0.62 * k} .6L${1.02 * k} -.12H${0.84 * k}L${1.04 * k} -.62Z`, '#fff', '#e8930c', 0.04);
    S(c, 'M-.8 1.1Q-.66 .64 0 .7Q.66 .64 .8 1.1Z', '#23283a'); E(c, 0, 0.08, 0.53, 0.66, '#ffdcc2');
    S(c, 'M0 -.52Q-.3 -.42 -.54 .02Q-.72 -.46 -.38 -.7Q-.16 -.84 0 -.7Q.16 -.84 .38 -.7Q.72 -.46 .54 .02Q.3 -.42 0 -.52Z', '#1f1a26'); S(c, 'M-.36 -.56Q-.2 -.66 -.08 -.6M.36 -.56Q.2 -.66 .08 -.6', null, '#5b5270', 0.045);
    face(c, m, { y: 0.04, gap: 0.23, my: 0.45, brow: '#1f1a26', smile: 0.1 });
    S(c, 'M0 .27Q-.1 .22 -.26 .34Q-.1 .38 0 .33Q.1 .38 .26 .34Q.1 .22 0 .27Z', '#1f1a26');
    S(c, 'M-.3 .66L0 .82L-.24 .96ZM.3 .66L0 .82L.24 .96Z', '#fff'); S(c, 'M0 .8L-.15 .72V.9ZM0 .8L.15 .72V.9Z', '#ef4238');
  }, out() {} }),
  // ガリレオ: 星空と望遠鏡
  (c, m) => ({ base: '#3a4596', rim: '#171c4d', in() {
    for (const [x, y, r] of [[-0.76, -0.36, 0.1], [0.72, -0.5, 0.08], [-0.5, -0.74, 0.07], [0.84, 0.1, 0.06], [-0.88, 0.14, 0.05], [0.42, -0.84, 0.05]]) star(c, x, y, r, '#ffe680');
    S(c, 'M-.9 1.1Q-.76 .5 0 .6Q.76 .5 .9 1.1Z', '#1e2250'); S(c, 'M-.62 .66Q0 .96 .62 .66L.5 .92Q0 1.1 -.5 .92Z', '#fff');
    E(c, 0, 0, 0.58, 0.62, '#f8cda3'); for (const k of [-1, 1]) E(c, 0.55 * k, 0.02, 0.15, 0.3, '#8d8488');
    S(c, 'M-.62 -.14Q-.62 -.72 0 -.74Q.62 -.72 .62 -.14Q.3 -.36 0 -.34Q-.3 -.36 -.62 -.14Z', '#22264f');
    S(c, 'M-.6 .14Q-.44 .28 -.26 .26Q0 .18 .26 .26Q.44 .28 .6 .14Q.62 .6 .34 .78L0 .94L-.34 .78Q-.62 .6 -.6 .14Z', '#a59b9d', '#7c7276', 0.04);
    S(c, 'M-.3 .54L-.18 .76M.3 .54L.18 .76M0 .62V.82', null, '#7c7276', 0.045);
    face(c, m, { y: 0.04, my: 0.4, brow: '#7c7276', s: 0.95 }); S(c, 'M0 .25Q-.16 .2 -.3 .33Q-.12 .36 0 .3Q.12 .36 .3 .33Q.16 .2 0 .25Z', '#8d8488');
  }, out() {
    c.save(); c.translate(0.6, 0.62); c.rotate(-0.62); for (const [x, w, h, f] of [[-0.42, 0.3, 0.15, '#c98a2e'], [-0.12, 0.34, 0.2, '#e8ab3f'], [0.22, 0.3, 0.27, '#ffc957']]) { c.fillStyle = f; c.strokeStyle = INK; c.lineWidth = 0.04; c.beginPath(); c.rect(x, -h / 2, w, h); c.fill(); c.stroke(); } E(c, 0.53, 0, 0.05, 0.135, '#bfe9ff', 0, INK, 0.04); c.restore();
    c.save(); c.translate(-0.16, -0.62); c.rotate(-0.3); E(c, 0, 0, 0.13, 0.13, '#ffe680'); E(c, 0, 0, 0.24, 0.06, null, 0, '#ff9d5c', 0.045); c.restore();
  } }),
  // ダ・ヴィンチ: 赤い帽子と長いひげ、虹のふち
  (c, m) => ({ base: '#fbe7b2', rim: '#7a1426', in() {
    ['#ef4238', '#ff9d2e', '#ffe14a', '#5fc23a', '#2f9be8', '#9a5be0'].forEach((f, i) => E(c, 0, 0, 1 - i * 0.045, 1 - i * 0.045, f)); E(c, 0, 0, 0.73, 0.73, '#fbe7b2');
    for (const k of [-1, 1]) S(c, `M${0.36 * k} -.3Q${0.84 * k} -.1 ${0.72 * k} .4Q${0.7 * k} .74 ${0.4 * k} .86L${0.2 * k} .5Z`, '#d9cfc2');
    E(c, 0, 0.04, 0.52, 0.56, '#fad2ab');
    S(c, 'M-.56 .1Q-.4 .26 -.24 .24Q0 .16 .24 .24Q.4 .26 .56 .1Q.6 .56 .34 .8Q.16 1 0 1.02Q-.16 1 -.34 .8Q-.6 .56 -.56 .1Z', '#efe7da', '#bfb2a0', 0.03);
    S(c, 'M-.32 .5Q-.28 .7 -.16 .84M.32 .5Q.28 .7 .16 .84M-.1 .6Q-.08 .8 0 .92M.12 .58Q.12 .7 .07 .8', null, '#c9bcaa', 0.035);
    face(c, m, { y: 0.03, my: 0.38, brow: '#c9bcaa', bw: 0.075, s: 0.92 }); S(c, 'M0 .24Q-.16 .18 -.32 .32Q-.12 .35 0 .29Q.12 .35 .32 .32Q.16 .18 0 .24Z', '#efe7da', '#bfb2a0', 0.025);
  }, out() {
    S(c, 'M-.74 -.26Q-1.02 -.62 -.52 -.86Q0 -1.12 .54 -.88Q1.02 -.6 .72 -.26Q.36 -.44 0 -.42Q-.36 -.44 -.74 -.26Z', '#c4314b', INK, 0.045); S(c, 'M-.72 -.28Q-.36 -.46 0 -.44Q.36 -.46 .7 -.28L.64 -.16Q.34 -.32 0 -.31Q-.34 -.32 -.66 -.16Z', '#8f1a33', INK, 0.035);
    S(c, 'M-.5 -.72Q-.2 -.9 .1 -.88', null, '#ea6a80', 0.06); star(c, 0.42, -0.42, 0.14, '#ffd84a'); S(c, 'M.62 -.72Q.98 -1.02 1.04 -1.22Q.7 -1.2 .5 -.86Z', '#fff', INK, 0.035);
  } }),
];

function drawWild(c, m) {
  const col = ['#ef4238', '#ff9d2e', '#ffe14a', '#5fc23a', '#2f9be8', '#9a5be0'];
  c.save(); c.beginPath(); c.arc(0, 0, 0.95, 0, TAU); c.clip();
  col.forEach((f, i) => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1.1, i * TAU / 6, (i + 1) * TAU / 6 + 0.02); c.closePath(); c.fillStyle = f; c.fill(); });
  c.restore(); E(c, 0, 0, 0.93, 0.93, null, 0, '#fff', 0.12); star(c, 0, 0.02, 0.72, '#fff'); face(c, m, { y: 0, my: 0.2, gap: 0.17, s: 0.8, smile: 0.1 });
}

export function drawGenius(c, t, m = 'n') {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (t < 0) { drawWild(c, m); c.restore(); return; }
  const g = DRAW[t](c, m);
  c.save(); c.beginPath(); c.arc(0, 0, 0.965, 0, TAU); c.fillStyle = g.base; c.fill(); c.clip(); g.in();
  c.globalAlpha = 0.16; c.beginPath(); c.arc(0, 0, 1.02, 0, TAU); c.ellipse(-0.1, -0.14, 0.98, 0.96, 0, 0, TAU); c.fillStyle = '#2a1030'; c.fill('evenodd'); c.globalAlpha = 1; c.restore();
  E(c, 0, 0, 0.955, 0.955, null, 0, g.rim, 0.085);
  c.globalAlpha = 0.6; S(c, 'M-.74 -.42Q-.6 -.68 -.36 -.79', null, '#fff', 0.09); c.globalAlpha = 1;
  g.out(); c.restore();
}

// ---- よく使う大きさで描きおいて使いまわす ----
const PAD = 1.46, cache = new Map();
export function sprite(t, m, r, dpr) {
  const key = `${t}|${m}|${Math.round(r * dpr)}`;
  let cv = cache.get(key);
  if (!cv) {
    if (cache.size > 160) cache.clear();
    cv = document.createElement('canvas'); const s = Math.ceil(r * dpr * PAD * 2); cv.width = cv.height = s;
    const c = cv.getContext('2d'); c.translate(s / 2, s / 2); c.scale(r * dpr, r * dpr); drawGenius(c, t, m); cache.set(key, cv);
  }
  return cv;
}
export function blit(c, t, m, x, y, r, base, dpr, rot = 0, sx = 1, sy = 1) {
  const s = r * PAD; c.save(); c.translate(x, y); if (sx !== 1 || sy !== 1) c.scale(sx, sy); if (rot) c.rotate(rot);
  c.drawImage(sprite(t, m, base, dpr), -s, -s, s * 2, s * 2); c.restore();
}
export function portrait(cv, t, { m = 'n', shadow = false } = {}) {
  const d = Math.min(3, devicePixelRatio || 1), w = cv.clientWidth || +cv.dataset.w || 64; cv.width = cv.height = Math.round(w * d);
  const c = cv.getContext('2d'); c.translate(cv.width / 2, cv.height * 0.54); c.scale(cv.width / 2.75, cv.width / 2.75); drawGenius(c, t, m);
  if (shadow) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#2b4a63'; c.fillRect(0, 0, cv.width, cv.height); }
}

// ---- 頭 ---- 座標は箱の中(0..W, 0..H)。faceH はあごまでの高さ
export function drawHead(c, skin, W, H, faceH, st) {
  const { mood = 'n', look = 0, blink = 0, time = 0, danger = 0, mouthOpen = 0 } = st;
  const bot = H + faceH, cx = W / 2, hot = danger > 0 ? `rgba(255,40,30,${Math.min(0.62, danger * 0.7)})` : null;
  c.save(); c.lineJoin = c.lineCap = 'round';
  const ey = H + Math.min(8, faceH * 0.1);
  const ear = (k) => {
    c.save(); c.translate(k < 0 ? -10 : W + 10, 0); c.scale(k, 1);
    const st4 = (d, f) => { S(c, d, f, INK, 5); };
    if (skin.ear === 'human') { E(c, 2, ey - 26, 21, 30, skin.col, 0, INK, 5); S(c, `M2 ${ey - 38}Q14 ${ey - 34} 8 ${ey - 16}`, null, skin.dark, 5); }
    else if (skin.ear === 'bear' || skin.ear === 'panda') { const f = skin.ear === 'panda' ? '#2c2a2e' : skin.col; E(c, -2, 6, 24, 24, f, 0, INK, 5); E(c, 0, 6, 12, 12, skin.ear === 'panda' ? '#4b474e' : '#f3c79b'); }
    else if (skin.ear === 'cat') { st4('M-10 46L16 -28L-24 -4Z', skin.col); S(c, 'M-6 28L9 -12L-14 2Z', '#ffa9b8'); }
    else if (skin.ear === 'robot') { c.fillStyle = skin.dark; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.roundRect(-8, ey - 60, 24, 56, 8); c.fill(); c.stroke(); S(c, `M16 ${ey - 32}H22`, null, INK, 5); E(c, 22, ey - 32, 6, 6, '#ff4d6d', 0, INK, 4); }
    else if (skin.ear === 'oni') { E(c, 2, ey - 26, 19, 26, skin.col, 0, INK, 5); st4('M-14 30Q18 18 14 -34Q0 -10 -22 -4Z', '#ffe9a8'); S(c, 'M-10 14Q4 10 10 2', null, '#d9b14f', 4); }
    else if (skin.ear === 'alien') { S(c, 'M-4 20Q20 0 12 -30', null, INK, 11); S(c, 'M-4 20Q20 0 12 -30', null, skin.col, 5); E(c, 12, -34, 10, 10, '#ffe14a', 0, INK, 4); }
    c.restore();
  };
  ear(-1); ear(1);
  const path = () => { c.beginPath(); c.moveTo(-12, -2); c.lineTo(-12, H - 30); c.bezierCurveTo(-26, H + faceH * 0.45, W * 0.12, bot, cx, bot); c.bezierCurveTo(W * 0.88, bot, W + 26, H + faceH * 0.45, W + 12, H - 30); c.lineTo(W + 12, -2); c.closePath(); };
  path(); c.fillStyle = skin.col; c.fill(); c.save(); c.clip();
  c.fillStyle = skin.dark; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(W + 40, 0); c.lineTo(W + 40, bot + 20); c.lineTo(20, bot + 20); c.quadraticCurveTo(W * 0.98, bot - 4, W * 0.985, H - 30); c.lineTo(W + 4, 0); c.fill(); c.globalAlpha = 1;
  if (hot) { c.fillStyle = hot; c.fillRect(-40, 0, W + 80, bot + 20); }
  c.restore(); path(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
  // 頭の中
  const room = new Path2D(`M0 -4V${H - 12}Q0 ${H + 2} 14 ${H + 2}H${W - 14}Q${W} ${H + 2} ${W} ${H - 12}V-4Z`);
  c.fillStyle = '#fff4e4'; c.fill(room); c.save(); c.clip(room);
  c.strokeStyle = '#fbe0c6'; c.lineWidth = 13; c.beginPath(); // うっすら脳みそのしわ
  for (let r = 0; r < 6; r++) { const y = 46 + r * 74; c.moveTo(-10, y); for (let i = 0; i < 5; i++) { const x = i * 84 + (r % 2) * 40 - 30; c.bezierCurveTo(x + 24, y - 46, x + 44, y + 46, x + 84, y); } }
  c.stroke(); if (danger > 0) { c.fillStyle = `rgba(255,60,40,${danger * 0.32})`; c.fillRect(0, -4, W, H + 8); }
  c.restore(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(room);
  // 顔
  const ex = 62, fy = H + faceH * 0.36, es = Math.min(1.1, faceH / 118), pinch = mood === 'panic' || mood === 'worry';
  const eye = (k) => {
    const x = cx + ex * k; c.save(); c.translate(x, fy); c.scale(es, es);
    if (skin.eye === 'panda') E(c, k * 4, 2, 27, 30, '#2c2a2e', k * 0.35);
    c.strokeStyle = skin.eye === 'panda' ? '#fff' : INK; c.lineWidth = 6; const closed = c.strokeStyle;
    if (mood === 'ko') { c.beginPath(); for (let a = 0; a < 15; a += 0.3) c.lineTo(Math.cos(a * k + time * 6) * a * 1.35, Math.sin(a * k + time * 6) * a * 1.35); c.lineWidth = 4; c.stroke(); }
    else if (mood === 'joy') { c.beginPath(); c.arc(0, 7, 16, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else if (mood === 'sneeze') { c.beginPath(); c.moveTo(-k * -13, -9); c.lineTo(-k * 9, 0); c.lineTo(k * 13, 9); c.stroke(); }
    else if (blink > 0) { c.beginPath(); c.moveTo(-14, 2); c.lineTo(14, 2); c.stroke(); }
    else {
      const big = mood === 'wow' || pinch;
      if (skin.eye === 'robot') { c.fillStyle = '#16323f'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.roundRect(-22, -20, 44, 40, 9); c.fill(); c.stroke(); E(c, look * 9, 0, big ? 7 : 10, big ? 7 : 12, pinch ? '#ff6a5e' : '#5df0ff'); }
      else if (skin.eye === 'alien') { E(c, 0, 0, 25, 19, '#1c2b1a', k * -0.35); E(c, look * 7 - 6, -6, 6, 5, '#fff'); }
      else { E(c, 0, 0, 20, 23, '#fff', 0, INK, 5); const px = look * 8, py = -5 + (pinch ? 3 : 0); if (skin.eye === 'star' && !pinch) star(c, px, py, 14, '#e08a00'); else { E(c, px, py, big ? 6.5 : 10.5, big ? 7 : 12, INK); E(c, px - 3, py - 4, 3.4, 4, '#fff'); } }
    }
    if (mood === 'worry' || mood === 'panic') { c.strokeStyle = closed === '#fff' ? INK : closed; c.lineWidth = 6; c.beginPath(); c.moveTo(k * -14, -36); c.lineTo(k * 16, -28); c.stroke(); }
    c.restore();
  };
  eye(-1); eye(1);
  const my = H + faceH * 0.62, ms = es; c.save(); c.translate(cx, my); c.scale(ms, ms);
  if (skin.nose === 'bear') { E(c, 0, 2, 34, 23, skin.ear === 'panda' ? '#fff' : '#f3d3ae'); E(c, 0, -10, 11, 8, INK); }
  if (skin.nose === 'cat') { S(c, 'M-7 -14H7L0 -6Z', '#ff8ea3', INK, 3); for (const k of [-1, 1]) S(c, `M${k * 88} -8L${k * 118} -14M${k * 88} 4L${k * 118} 6`, null, INK, 4); }
  c.strokeStyle = INK; c.lineWidth = 5.5;
  const open = Math.max(mouthOpen, mood === 'wow' ? 0.8 : mood === 'joy' ? 0.7 : mood === 'panic' ? 0.55 : mood === 'sneeze' ? 1 : 0);
  if (mood === 'worry') { c.beginPath(); c.moveTo(-22, 8); c.quadraticCurveTo(-11, -2, 0, 8); c.quadraticCurveTo(11, 18, 22, 8); c.stroke(); }
  else if (mood === 'panic' || mood === 'ko') { c.beginPath(); c.moveTo(-24, 16); c.quadraticCurveTo(0, -18, 24, 16); c.quadraticCurveTo(0, 8, -24, 16); c.closePath(); c.fillStyle = '#8f1c33'; c.fill(); c.stroke(); }
  else if (open > 0.05) { const w = 17 + open * 9, h = 9 + open * 21; const p = new Path2D(`M${-w} -1Q0 3 ${w} -1Q${w * 0.9} ${h} 0 ${h}Q${-w * 0.9} ${h} ${-w} -1Z`); c.fillStyle = '#8f1c33'; c.fill(p); c.save(); c.clip(p); E(c, 0, h, w * 0.7, h * 0.42, '#ff7d8a'); c.restore(); c.stroke(p); }
  else { c.beginPath(); c.moveTo(-20, 2); c.quadraticCurveTo(0, 18, 20, 2); c.stroke(); }
  if (skin.nose === 'fang') for (const k of [-1, 1]) S(c, `M${k * 9} 6L${k * 13} -8L${k * 18} 4Z`, '#fff', INK, 3);
  c.restore();
  if (!hot && skin.eye !== 'robot') { c.globalAlpha = 0.42; for (const k of [-1, 1]) E(c, cx + k * 110, H + faceH * 0.55, 19 * es, 12 * es, '#ff5f6e'); c.globalAlpha = 1; }
  c.restore();
}
export { S, E, star };
