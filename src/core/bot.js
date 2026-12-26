// 人のまねのボット。心臓部と同じ関数で遊ぶ。ねらいと測った値は docs/plan.md の「人のまねのボット」。
import { KINDS, fits, kindOf, quick, levelOf, sumOf } from './rules.js';
import { act, bestFor, bossOf, duel, hints, isOver, newGame, parents, poolsOpen } from './game.js';
import { PLACES } from './places.js';
import { rand } from './rng.js';

// できる配合を全部ならべる。only：見る組をしぼる／ps：親にする子／pools：使う湯
export function* moves(s, { pools = poolsOpen(s), only = null, ps = parents(s) } = {}) {
  for (const a of ps) for (const b of ps) if (a !== b) {
    const A = s.all[a].r, B = s.all[b].r;
    for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
      if (only && !only(A[i], B[j], i, j, A, B)) continue;
      for (const pool of pools) { // 湯の力が効かない組は、まる湯だけを見る
        if (pool === 'atsu' && !fits(A[i], B[j])) continue;
        if (pool === 'soroi' && (levelOf(A[i]) !== levelOf(B[j]))) continue;
        if (pool === 'naga' && i === A.length - 1 && j === 0 && A.length + B.length <= 7) continue;
        yield { t: 'breed', a, i, b, j, pool, kids: [quick(A, i, B, j, pool)] };
      }
    }
  }
}
export const top = (it, f) => { let b = null, v = -Infinity; for (const x of it) { const w = f(x); if (w > v) { v = w; b = x; } } return b; };
const kidSum = (m) => sumOf(m.kids[0].rings), level = (x, y) => levelOf(x) === levelOf(y), same = (x, y) => levelOf(x) === levelOf(y) && kindOf(x) === kindOf(y);
const biggest = (m) => Math.max(...m.kids[0].rings.map(levelOf)) * 1000 + Math.log2(kidSum(m));
const clean = (m) => m && { t: m.t, a: m.a, i: m.i, b: m.b, j: m.j, pool: m.pool };
const strong = (s, ps = parents(s)) => [...ps].sort((x, y) => sumOf(s.all[y].r) - sumOf(s.all[x].r));
const whole = (s, ps) => { const [a, b] = strong(s, ps); return { t: 'breed', a, i: s.all[a].r.length - 1, b, j: 0, pool: 'maru' }; };
const die = (s, k) => { let sd = (s.day * 977 + s.seed * 31 + k * 7919) >>> 0; return () => { const [v, n] = rand(sd); sd = n; return v; }; };

// 勝てる番人がいれば、弱い方から挑む
export function fightIfCan(s) { for (let f = 0; f < s.foes.length; f++) if (!s.foes[f].out) { const b = bestFor(s, f); if (b?.r.win) return { t: 'fight', m: b.id, foe: f }; } return null; }
// さめた湯を、湯の花であたためる（長くさめる湯から）
export const warmUp = (s, keep = 0) => { if (s.flowers <= keep) return null; const p = Object.entries(s.cool).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])[0]; return p ? { t: 'warm', pool: p[0] } : null; };

const straight = (o = {}) => (s) => { const ps = o.guests === false ? s.bath : parents(s), pools = o.pools ? poolsOpen(s).filter(o.pools) : undefined; const boss = bossOf(s), l = [...moves(s, { only: same, ps, pools })]; return clean(l.find((m) => duel(m.kids[0].rings, boss).win) ?? top(l, biggest)) ?? clean(whole(s, ps)); };
const looker = (o = {}) => (s) => {
  const open = s.foes.map((f, i) => i).filter((i) => !s.foes[i].out), pools = o.pools ? poolsOpen(s).filter(o.pools) : undefined;
  const good = top((function* () { for (const m of moves(s, { pools })) { let v = 0; for (const f of open) if (duel(m.kids[0].rings, s.foes[f]).win) v += sumOf(s.foes[f].rings); if (v) yield { m, v: v * 1e6 + kidSum(m) }; } })(), (x) => x.v);
  return good ? clean(good.m) : straight(o)(s);
};
// やり直す人の次の日は、同じ数の組だけを見る（速さのため）
const again = (o = {}) => (s) => {
    const seen = new Set(), cand = [], key = (m) => (m.pool === 'kagami' ? '2:' : '') + m.kids[0].rings.join(), add = (l, max) => { for (const [, m] of l) { const k = key(m); if (seen.has(k)) continue; seen.add(k); cand.push(m); if (cand.length >= max) break; } };
    const pools = o.pools ? poolsOpen(s).filter(o.pools) : undefined; const all = [...moves(s, { pools })], open = s.foes.filter((f) => !f.out); add(all.filter((m) => open.some((f) => duel(m.kids[0].rings, f).win)).map((m) => [kidSum(m), m]).sort((x, y) => y[0] - x[0]), 20); add(all.map((m) => [kidSum(m), m]).sort((x, y) => y[0] - x[0]), 55); add([...moves(s, { pools: ['maru'] })].map((m) => [ladder(m.kids[0].rings), m]).sort((x, y) => y[0] - x[0]), 75);
    return clean(top(cand, (m) => { let n = act(s, clean(m)); const f = fightIfCan(n); if (f) n = act(n, f); if (n.over === 'win') return Infinity; const boss = bossOf(n), near = sumOf(boss.rings) * 0.6, m2 = top(moves(n, { pools: o.pools ? poolsOpen(n).filter(o.pools) : undefined, only: level }), (q) => (kidSum(q) > near && duel(q.kids[0].rings, boss).win ? 1e12 : kidSum(q))); if (m2 && kidSum(m2) > near && duel(m2.kids[0].rings, boss).win) return 1e12; return m2 ? kidSum(m2) + 0.3 * kidSum(m) : 0; }));
};
export const make = (kind, o = {}) => ({ pick: kind === 'やり直す人' ? again(o) : (kind === 'looker' ? looker : straight)(o), side: o.warm === false ? null : (s) => warmUp(s) });

export const PLAYERS = {
  // 同じコブが光っている組だけを見て、一番大きいコブができる組を選ぶ。なければ、強い子どうしを丸ごとつなぐ
  まっすぐな人: { pick: straight() },
  // 湯の花も湯も、使える物は全部すぐ使い、いま生まれる子の合計が一番大きい配合を選ぶ
  全部盛りの人: { pick: (s) => clean(top(moves(s), kidSum)), side: (s) => warmUp(s) },
  // まる湯だけを使い、いつも一番強い子を片方の親にする
  '1種類だけの人': { pick: (s) => { const big = strong(s)[0]; return clean(top((function* () { for (const m of moves(s, { pools: ['maru'], only: same })) if (m.a === big || m.b === big) yield m; })(), kidSum)) ?? clean(whole(s)); } },
  // いつも、強い2匹を丸ごとつなぐ
  押すだけの人: { pick: (s) => clean(whole(s)) },
  // 1手めの上位をいくつか試し、2手先まで見て決める（戻すボタンで試す人）
  やり直す人: { side: (s) => warmUp(s, 1), pick: again() },
  // 画面の合図だけを見る：きらきらのコブを適当に押し、金の輪を適当に選ぶ。親より強い印（▲）が出たら、その湯に入れる。8組ためして出なければ、一番ましな組
  手がかりだけの人: { pick: (s) => {
    const r = die(s, 1), g = [...hints(s)]; if (!g.length) return clean(whole(s)); let best = null;
    for (let k = 0; k < 8; k++) {
      const [id, i] = g[Math.floor(r() * g.length)].split('/').map(Number), mate = parents(s).filter((q) => q !== id).flatMap((q) => s.all[q].r.map((x, j) => [q, j, x])).filter((x) => fits(s.all[id].r[i], x[2])); if (!mate.length) continue;
      const [q, j] = mate[Math.floor(r() * mate.length)], A = s.all[id].r, B = s.all[q].r, m = top(poolsOpen(s).map((pool) => ({ t: 'breed', a: id, i, b: q, j, pool, kids: [quick(A, i, B, j, pool)] })), kidSum);
      if (!best || kidSum(m) > kidSum(best)) best = m; if (kidSum(m) > Math.max(sumOf(A), sumOf(B))) break;
    }
    return clean(best ?? whole(s));
  } },
  // 合体を知らない。強い2匹を選び、切る所はいろいろ試して（6通り）、一番大きい数になる所にする
  はじめての人: { pick: (s) => { const [a, b] = strong(s), l = [...moves(s, { ps: [a, b] })], r = die(s, 2); return clean(top(Array.from({ length: 6 }, () => l[Math.floor(r() * l.length)]), kidSum)); } },
  // 勝てる番人がいる子を先に生む。なければ、まっすぐな人と同じ（上手な人の目安）
  相手を見る人: { pick: looker(), side: (s) => warmUp(s) },
};
// 階段の長さ（となりの段がちょうど1つ違いで、次の種になっている並び）
export function ladder(rs) { let b = 1, c = 1; for (let i = 1; i < rs.length; i++) { const hi = Math.max(rs[i], rs[i - 1]); void hi; if (levelOf(rs[i - 1]) - levelOf(rs[i]) === 1 && KINDS[kindOf(rs[i])].next === kindOf(rs[i - 1])) c++; else c = 1; b = Math.max(b, c); } return b * 10 + Math.log2(sumOf(rs)); }

export function play(opt, player) {
  let s = newGame(opt), guard = 0; const P = PLAYERS[player] ?? player, log = [];
  while (!isOver(s) && guard++ < 400) {
    const f = fightIfCan(s) ?? P.side?.(s); if (f) { const n = act(s, f); if (n !== s) { log.push(f); s = n; continue; } }
    if (s.late) { s = act(s, { t: 'end' }); break; }
    const m = P.pick(s), n = m && act(s, m);
    if (!n || n === s) { s = act({ ...s, late: true }, { t: 'end' }); break; }
    log.push({ ...m, chain: n.last.kids[0].chain, n: n.last.kids[0].rings.length, cut: m.i < s.all[m.a].r.length - 1 || m.j > 0, guest: s.guests.includes(m.a) || s.guests.includes(m.b) }); s = n;
  }
  return { s, log };
}
// 6つの場所を順に1回ずつ。区切り（場所）ごとの手の種類も返す（単調さ・記録の測りに使う）
export function playThrough(seed, max = 400, who = 'まっすぐな人') {
  const segs = []; let turns = 0, won = 0;
  for (let place = 0; place < PLACES.length && turns < max; place++) {
    const { s, log } = play({ place, seed }, who), actions = {}; won += s.over === 'win';
    for (const m of log) { const k = m.t === 'fight' ? '力くらべ' : m.t === 'warm' ? '湯の花' : `${m.pool}${m.chain >= 4 ? '・長いチェイン' : m.chain ? '・合体' : '・つなぐだけ'}${m.cut ? '・切る' : ''}`; actions[k] = (actions[k] ?? 0) + 1; turns++; }
    segs.push({ name: PLACES[place].name, turns: log.length, actions });
  }
  return { over: won === PLACES.length, turns, pts: won, segs };
}
