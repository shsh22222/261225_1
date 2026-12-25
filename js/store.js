// 端末の中だけに保存する記録。使えない環境でも遊べるように必ず try で囲む。
const KEY = 'atama-punk-v1';
const base = { best: {}, bestIq: 0, seen: [0, 1, 2, 3], born: Array(10).fill(0), merges: 0, plays: 0, done: [], partner: 0, skin: 0,
  se: true, bgm: true, vib: true, tut: false, day: null, streak: 0, run: null };
function read() { try { return { ...base, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...base }; } }
export const S = read();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 保存できなくても続行 */ } }
export const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return today(d); };
