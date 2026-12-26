// 1つの場所を遊ぶ1回ぶん。state は書き換えず、新しい state を返す。乱数は種から。
import { rand } from './rng.js';
import { PLACES } from './places.js';
import { K, POOLS, battle, breed, fits, kindOf, levelOf, quick, ring, speciesOf, sumOf, valueOf } from './rules.js';

export const SAVE_VERSION = 1;
export const BATH = 8;      // 手持ちの湯に入れる数
export const GUESTS = 3;    // 入口にいる客の数

const dice = (seed) => { let s = seed >>> 0; return { r: () => { const [v, n] = rand(s); s = n; return v; }, int(n) { return Math.floor(this.r() * n); }, pick(l) { return l[this.int(l.length)]; }, get seed() { return s; } }; };

// となりが合体しないコブの列にする（生まれつきの体には、同じコブが並ばない）
const calm = (rs) => { const out = []; for (const r of rs) { let x = r; while (out.length && fits(out[out.length - 1], x)) x = ring(kindOf(x), Math.max(1, levelOf(x) - 1) === levelOf(x) ? levelOf(x) + 1 : levelOf(x) - 1); out.push(x); } return out; };

// 客：コブが2〜3つ。段は 1〜3 に、日数×0.6 を足す（後の日ほど大きいコブを連れて来る。小さいままだと、3日目から誰も親にしない）
// 3日に1匹は、手持ちの一番大きいコブの1段下を1つ持って来る（top。後の日にも、客を親に選ぶ理由になる）
function guest(d, pl, day, top = 0) {
  const n = 2 + d.int(2), lift = Math.floor(day * 0.6);
  const rs = [];
  for (let i = 0; i < n; i++) rs.push(ring(d.r() < 0.34 && pl.kinds.length > 3 ? d.pick(pl.kinds.slice(3)) : d.int(3), Math.min(20, pl.guest + d.int(3) + (d.r() < 0.6 ? lift : lift >> 1))));
  if (top > 1) { const i = d.int(n); rs[i] = ring(d.int(3), Math.max(levelOf(rs[i]), Math.min(24, top - 1))); }
  return calm(rs);
}
// 番人・ぬし：合計がおよそ 2^power になるコブの列。主な種を1つ持つ
export function guard(d, pl, power, len, main, much = 0.55) {
  const w = []; for (let i = 0; i < len; i++) w.push(0.35 + d.r());
  const t = w.reduce((a, b) => a + b, 0), total = 2 ** power;
  const extra = pl.kinds.slice(3).filter((k) => k !== K.HOSHI);
  return calm(w.map((x) => {
    const n = Math.max(1, Math.round(Math.log2(total * x / t)));
    const k = d.r() < much ? main : d.int(3);
    return extra.length && d.r() < 0.22 ? ring(d.pick(extra), Math.max(1, n - 1)) : ring(k, n);
  }));
}

export function newGame({ place = 0, seed = 1, days = 0 } = {}) {
  const pl = PLACES[place], d = dice(seed * 7919 + place * 104729 + 17);
  const pools = []; const left = [...pl.pools];
  while (pools.length < pl.foes && left.length) pools.push(left.splice(d.int(left.length), 1)[0]);
  while (pools.length < pl.foes) pools.push(null);
  for (let i = pools.length - 1; i > 0; i--) { const j = d.int(i + 1); [pools[i], pools[j]] = [pools[j], pools[i]]; }
  const m0 = d.int(3);
  const foes = [];
  for (let i = 0; i < pl.foes; i++) foes.push({ rings: guard(d, pl, pl.base + pl.grow * i, Math.min(6, 2 + Math.floor(i * 0.7) + d.int(2)), (m0 + i) % 3), pool: pools[i], out: false });
  const seats = (r, extra) => (extra === undefined || extra === null ? 0 : r.length + extra); // 席：いどむ子のコブの数の上限（0 はなし）
  foes.forEach((f, i) => { f.seat = i >= (pl.seatFrom ?? 0) ? seats(f.rings, pl.seat) : 0; });
  const boss = { rings: guard(d, pl, pl.boss, pl.bossLen + d.int(2), d.int(3), 0.74), boss: true, pool: null, out: false }; boss.seat = seats(boss.rings, pl.bossSeat);
  // 座布団：ぬしに一番多い種に強い種。先頭のコブがこの種の子だけ、座れる
  if (pl.cushion) { const many = [0, 1, 2].map((k) => boss.rings.filter((r) => kindOf(r) === k).length), k = many.indexOf(Math.max(...many)); boss.cushion = (k + 1) % 3; }
  const s = {
    v: SAVE_VERSION, place, seed, day: 1, days: days || pl.days, nextId: 1, all: {}, bath: [], guests: [], foes: [...foes, boss],
    cool: { maru: 0 }, flowers: 1, seen: [], over: null, pack: null,
    stats: { births: 0, chain: 0, top: 0, wins: 0 }, seed2: 0,
  };
  const add = (rings, p = null, gen = 1) => { const id = s.nextId++; s.all[id] = { id, r: rings, p, gen }; return id; };
  for (let i = 0; i < 3; i++) s.bath.push(add(guest(d, { ...pl, kinds: [0, 1, 2] }, 0)));
  for (let i = 0; i < GUESTS; i++) s.guests.push(add(guest(d, pl, 0)));
  s.next = add(guest(d, pl, 1));
  s.seed2 = d.seed;
  for (const f of s.foes) f.id = add(f.rings);
  s.stats.top = Math.max(...s.bath.map((id) => sumOf(s.all[id].r)));
  return s;
}

export const mon = (s, id) => s.all[id];
export const isOver = (s) => !!s.over;
export const parents = (s) => [...s.bath, ...s.guests];
export const poolsOpen = (s) => Object.keys(s.cool).filter((p) => s.cool[p] <= 0);
export const bossOf = (s) => s.foes[s.foes.length - 1];
export const canBreed = (s, a, i, b, j, pool) => !isOver(s) && !s.late && a !== b && parents(s).includes(a) && parents(s).includes(b) && s.cool[pool] === 0 && i >= 0 && i < s.all[a].r.length && j >= 0 && j < s.all[b].r.length;

// 湯がいっぱいの時に旅に出る子（いちばん小さい子。人が替えられる）
export function leaver(s, not = []) {
  if (s.bath.length < BATH) return null;
  if (s.pack && s.bath.includes(s.pack) && !not.includes(s.pack)) return s.pack;
  return [...s.bath].filter((id) => !not.includes(id)).sort((x, y) => sumOf(s.all[x].r) - sumOf(s.all[y].r))[0];
}
// n 匹生まれる時に、旅に出る子
export const leaving = (s, n = 1) => { const need = n - (BATH - s.bath.length); return need <= 0 ? [] : [...s.bath].sort((x, y) => (y === s.pack) - (x === s.pack) || sumOf(s.all[x].r) - sumOf(s.all[y].r)).slice(0, need); };
function enter(s, id) {
  if (s.bath.length >= BATH) { const out = leaver(s); s.bath = s.bath.filter((x) => x !== out); s.gone = [...(s.gone ?? []), out]; s.pack = null; }
  s.bath = [...s.bath, id];
}

export function act(s0, a) {
  if (isOver(s0)) return s0;
  if (a.t === 'breed') {
    if (!canBreed(s0, a.a, a.i, a.b, a.j, a.pool)) return s0;
    const s = { ...s0, all: { ...s0.all }, cool: { ...s0.cool }, stats: { ...s0.stats }, gone: [] };
    const A = s.all[a.a], B = s.all[a.b];
    const kids = breed(A.r, a.i, B.r, a.j, a.pool);
    s.last = { t: 'breed', ...a, kids: [], fresh: [] };
    for (const k of kids) {
      const id = s.nextId++;
      s.all[id] = { id, r: k.rings, p: [a.a, a.b], gen: Math.max(A.gen, B.gen) + 1, day: s.day };
      enter(s, id);
      s.last.kids.push({ id, ...k });
      const sp = speciesOf(k.rings);
      if (!s.seen.includes(sp)) { s.seen = [...s.seen, sp]; s.last.fresh.push(sp); }
      s.stats.births++; s.stats.chain = Math.max(s.stats.chain, k.chain); s.stats.top = Math.max(s.stats.top, sumOf(k.rings));
    }
    // 新しい種類が3つ生まれるごとに、湯の花を1つ
    const got = Math.floor(s.seen.length / 3) - Math.floor((s.seen.length - s.last.fresh.length) / 3);
    s.flowers += got; s.last.flowers = got;
    for (const p of Object.keys(s.cool)) s.cool[p] = Math.max(0, s.cool[p] - 1);
    if (POOLS[a.pool].cool) s.cool[a.pool] = POOLS[a.pool].cool;
    s.day++;
    const d = dice(s.seed2);
    s.guests = [...s.guests.slice(1), s.next];
    s.next = s.nextId++;
    s.all[s.next] = { id: s.next, r: guest(d, PLACES[s.place], s.day, s.day % 3 === 0 ? Math.max(...s.bath.flatMap((q) => s.all[q].r.map(levelOf))) : 0), p: null, gen: 1 };
    s.seed2 = d.seed;
    if (s.day > s.days) s.late = true;   // さいごの日の夜：力くらべだけできる
    return s;
  }
  if (a.t === 'fight') {
    const f = s0.foes[a.foe];
    if (!f || f.out || !s0.bath.includes(a.m)) return s0;
    const res = duel(s0.all[a.m].r, f);
    if (!res.win) return s0;
    const s = { ...s0, all: { ...s0.all }, cool: { ...s0.cool }, stats: { ...s0.stats }, foes: s0.foes.map((x, i) => (i === a.foe ? { ...x, out: true, by: a.m } : x)), gone: [] };
    s.stats.wins++;
    s.last = { t: 'fight', ...a, res };
    if (f.boss) { s.over = 'win'; s.hero = a.m; return s; }
    enter(s, f.id);
    if (f.pool) s.cool[f.pool] = 0; else s.flowers++;
    return s;
  }
  if (a.t === 'warm') {
    if (s0.flowers < 1 || !(s0.cool[a.pool] > 0)) return s0;
    return { ...s0, cool: { ...s0.cool, [a.pool]: 0 }, flowers: s0.flowers - 1, last: { ...a } };
  }
  if (a.t === 'pack') return s0.bath.includes(a.m) ? { ...s0, pack: a.m, last: { ...a } } : s0;
  if (a.t === 'end') return s0.late ? { ...s0, over: 'late', last: { ...a } } : s0;
  return s0;
}

export { battle as battleOf } from './rules.js';
// 始めの子が、もう勝てる番人の数
export const fightsAt = (s) => s.foes.filter((f, i) => !f.out && bestFor(s, i)?.r.win).length;
// 手を1つずつ戻せる形で進める（画面と、記録の組み立て直しが同じ物を使う）
export function stepper(hist = []) { return (s, a) => { if (a.t === 'undo') return hist.pop() ?? s; const n = act(s, a); if (n !== s) hist.push(s); return n; }; }
// 合図（きらきら）：いま合体できるコブのうち、一番大きい数の組と、それより大きくなるチェインの組。{ 'id/番号' } の集まり。.chain はチェインの組だけ
export function chains(s, ps = parents(s)) {
  // 一番大きい組をふつうに合体させるより、大きいコブができるチェインだけを教える（小さいコブのチェインを追うと、育たない）
  let best = 0, plain = 0; const out = new Set(), l = []; for (const a of ps) for (const b of ps) if (a !== b) { const A = s.all[a].r, B = s.all[b].r; for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (fits(A[i], B[j])) { plain = Math.max(plain, levelOf(A[i]) + 1); const k = quick(A, i, B, j); if (k.chain > 1) l.push([Math.max(...k.rings.map(levelOf)), `${a}/${i}`, `${b}/${j}`]); } }
  for (const [v] of l) best = Math.max(best, v); if (best > plain) for (const [v, x, y] of l) if (v === best) { out.add(x); out.add(y); }
  return out;
}
export function hints(s) {
  const at = new Map(), ps = parents(s); for (const id of ps) s.all[id].r.forEach((r, i) => { const k = r; if (!at.has(k)) at.set(k, []); at.get(k).push([id, i]); });
  const star = ps.flatMap((id) => s.all[id].r.map((r, i) => [id, i, r])).filter((x) => kindOf(x[2]) === K.HOSHI), ok = [];
  for (const [r, l] of at) for (const [id, i] of l) if (l.some((x) => x[0] !== id) || (kindOf(r) !== K.HOSHI && star.some((x) => x[0] !== id && levelOf(x[2]) === levelOf(r))) || (kindOf(r) === K.HOSHI && ps.some((q) => q !== id && s.all[q].r.some((y) => fits(r, y))))) ok.push([id, i, levelOf(r)]);
  const lv = [...new Set(ok.map((x) => x[2]))].sort((a, b) => b - a).slice(0, 1); const chain = chains(s), out = new Set([...ok.filter((x) => lv.includes(x[2])).map((x) => `${x[0]}/${x[1]}`), ...chain]); out.chain = chain; return out;
}
// 目当て（この文をそのまま画面に出す）と、今やること
export const GOAL = 'てっぺんの湯で寝ているぬしより強い子を、日が尽きる前に生む';
export function nextTask(s) {
  if (s.over) return { id: 'over', text: s.over === 'win' ? 'てっぺんの湯に ついた' : '日がくれた' };
  const can = s.foes.findIndex((f, i) => !f.out && bestFor(s, i)?.r.win);
  if (can >= 0) return { id: 'fight', foe: can, text: s.foes[can].boss ? 'ぬしに勝てる子がいる！' : '勝てる番人がいる' };
  if (s.late) return { id: 'late', text: '日がくれた' };
  return { id: 'breed', text: 'コブを1つ押す' };
}
// いどむ：湯の席より長い子は入れない。over＝多いコブの数、strong＝席をのぞけば勝てる
export function duel(rings, f) { const r = battle(rings, f.rings), over = f.seat ? Math.max(0, rings.length - f.seat) : 0, off = f.cushion !== undefined && kindOf(rings[0]) !== f.cushion && kindOf(rings[0]) !== K.HOSHI; return { ...r, win: r.win && !over && !off, strong: r.win, over, off }; }
// だれが勝てるか。勝てる子がいなければ、いちばん惜しい子
export function bestFor(s, foe) {
  let best = null;
  for (const id of s.bath) {
    const r = duel(s.all[id].r, s.foes[foe]);
    if (!best || (r.win && !best.r.win) || (r.win === best.r.win && (r.win ? r.left > best.r.left : r.over + r.off !== best.r.over + best.r.off ? r.over + r.off < best.r.over + best.r.off && r.strong : r.need < best.r.need))) best = { id, r };
  }
  return best;
}
