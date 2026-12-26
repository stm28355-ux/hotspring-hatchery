// 書いてある得（手順16）：遊び方・用語集にある得を1行ずつ。tools/gains.mjs が「有り ÷ 無し」を測る。値は大きいほど良い（100 ÷ 勝つまでの日数）
import { PLAYERS, fightIfCan, ladder, make, moves, play, top } from './bot.js';
import { K, battle, bonusOf, join, levelOf, kindOf, ring, sumOf, fits } from './rules.js';
import { act, newGame } from './game.js';
import { rand } from './rng.js';
const speed = (place, kind, o) => (seed) => { const { s } = play({ place, seed, days: 40 }, make(kind, o)); return 100 / (s.over === 'win' ? s.day : 45); };
// 湯の値うち：途中（7日め）の同じ形から、その湯で1匹生んで、次の日にできる一番強い子の力（まる湯で生んだ時と比べる）
const mid = new Map(), midGame = (seed) => { if (!mid.has(seed)) { let s = newGame({ place: 4, seed }); const P = PLAYERS.まっすぐな人; while (s.day < 7 && !s.over) { const f = fightIfCan(s); s = act(s, f ?? P.pick(s)); } mid.set(seed, { ...s, cool: { maru: 0 } }); } return mid.get(seed); };
const sum = (m) => sumOf(m.kids[0].rings), two = (pool) => (seed) => { const s = midGame(seed), t = { ...s, cool: { maru: 0, [pool]: 0 } }, l = [...moves(t, { pools: [pool] })].sort((x, y) => sum(y) - sum(x)), lad = [...l].sort((x, y) => ladder(y.kids[0].rings) - ladder(x.kids[0].rings)); let best = 0; for (const m of [...l.slice(0, 40), ...lad.slice(0, 40)]) { const n = act(t, m); if (n === t) continue; const q = top(moves({ ...n, cool: { maru: 0 } }), sum); if (q) best = Math.max(best, sum(q)); } return best; };
const pool = (id, text) => ({ text, what: 'その湯で生んだ次の日にできる、一番強い子の力（その湯も使える ÷ まる湯だけ）', on: (seed) => Math.max(two(id)(seed), two('maru')(seed)), off: two('maru') });
// 同じ体の1つのコブだけを替えて、同じ番人にぶつける
const swapRing = (k, base) => (seed) => { let q = seed * 7919; const r = () => { const [v, n] = rand(q); q = n; return v; }; const s = newGame({ place: 5, seed }), foe = s.foes[2].rings, lv = foe.map(levelOf), body = [0, 1, 2].map(() => ring(Math.floor(r() * 3), Math.max(2, Math.max(...lv) - 1 - Math.floor(r() * 2)))), at = k === K.RAPPA ? 0 : 1, low = Math.max(1, levelOf(body[at]) - 2); const b = body.map((x, i) => (i === at ? ring(base ? kindOf(body[at]) : k, low) : x)); const res = battle(b, foe); return sumOf(foe) - Math.min(sumOf(foe), res.need) + res.left; };
const chainSum = (bonus) => (seed) => { const s = newGame({ place: 1, seed }), ids = [...s.bath, ...s.guests]; let t = 0; for (const a of ids) for (const b of ids) if (a !== b) s.all[a].r.forEach((x, i) => s.all[b].r.forEach((y, j) => { if (!fits(x, y)) return; const k = join(s.all[a].r, i, s.all[b].r, j); if (k.chain < 2) return; t += sumOf(k.rings); if (!bonus) { const v = k.steps.find((q) => q.up); t -= 2 ** levelOf(v.to) - 2 ** (levelOf(v.to) - bonusOf(2)); } })); return t || 1; };
// 席4つに入る短い子の中で、一番強い子の力（1日ぶん）
const short = (pool) => (seed) => { const s = midGame(seed); return Math.max(1, ...[...moves({ ...s, cool: { maru: 0, [pool]: 0 } }, { pools: [pool] })].filter((m) => m.kids[0].rings.length <= 4).map(sum)); };
export const GAINS = [
  { text: '同じ種で同じ数のコブがぶつかると、合体して1段上がる', what: 'なぎさの湯で勝つ速さ（合体を選ぶ ÷ 丸ごとつなぐだけ）', on: speed(0, 'straight'), off: (seed) => { const { s } = play({ place: 0, seed, days: 40 }, '押すだけの人'); return 100 / (s.over === 'win' ? s.day : 45); } },
  { text: '2回続くごとに、おまけで1段上がる', what: '2チェイン以上で生まれる子の力の合計', on: chainSum(true), off: chainSum(false) },
  { text: '入口の客も、親に選べる', what: 'ゆきどけの湯で勝つ速さ（客も親にする ÷ 手持ちだけ）', on: speed(4, 'straight'), off: speed(4, 'straight', { guests: false }) },
  { text: 'さめた湯を、すぐあたためる', what: 'ゆきどけの湯で勝つ速さ（湯の花を使う ÷ 使わない）', on: speed(4, 'looker'), off: speed(4, 'looker', { warm: false }) },
  { text: '番人に勝つと、その番人の湯があく', what: 'かざんの湯で勝つ速さ（あいた湯を使う ÷ まる湯だけ）', on: speed(5, 'looker'), off: speed(5, 'looker', { pools: (p) => p === 'maru' }) },
  { text: '矢印の先の種が、元の種に2倍つよい', what: '同じ数のコブで、番人の先頭をけずれる量（強い種 ÷ 同じ種）', on: (seed) => { const f = newGame({ place: 1, seed }).foes[1].rings, k = kindOf(f[0]); return sumOf(f) - battle([ring((k + 1) % 3, levelOf(f[0]))], f).need; }, off: (seed) => { const f = newGame({ place: 1, seed }).foes[1].rings; return sumOf(f) - battle([ring(kindOf(f[0]), levelOf(f[0]))], f).need; } },
  pool('soroi', '種がちがっても、数が同じなら合体する'), pool('kagami', '頭としっぽが逆の子も、いっしょに生まれる'), pool('atsu', '合体が終わったコブが、もう1段上がる'), pool('niji', '生まれる子のコブが、大きい順にならび、種もチェインの順になる'), { text: 'つなぐコブより小さいコブが、とけて消える', what: '席4つに入る子のうち、一番強い子の力（とかし湯 ÷ まる湯）', on: short('toka'), off: short('maru') }, pool('fukure', '生まれる子のコブが、ぜんぶ1段上がる'),
  { text: 'トゲがはじけると、相手の先頭のコブを半分にする', what: '同じ番人にぶつけた時の強さ（トゲ ÷ 同じ数のふつうのコブ）', on: swapRing(K.TOGE), off: swapRing(K.TOGE, true) },
  { text: 'ラッパのすぐ後ろのコブが2倍になる', what: '同じ番人にぶつけた時の強さ（ラッパ ÷ 同じ数のふつうのコブ）', on: swapRing(K.RAPPA), off: swapRing(K.RAPPA, true) },
];
