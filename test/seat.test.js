// 席：ぬしや強い番人の湯では、席の数より長い子は、強くてもいどめない
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, duel, hints, newGame } from '../src/core/game.js';
import { PLACES } from '../src/core/places.js';
import { kindOf, levelOf, parse, quick, stairs } from '../src/core/rules.js';
import { SEEDS } from '../src/core/seeds.js';
import { play } from '../src/core/bot.js';

const giant = (n) => parse(Array.from({ length: n }, () => 'W20').join(' '));
test('席より長い子は、力が足りてもいどめない。ちょうどなら いどめる', () => {
  const f = { rings: parse('W3 L3'), seat: 4 }; for (const [n, win, over] of [[3, true, 0], [4, true, 0], [5, false, 1], [7, false, 3]]) { const r = duel(giant(n), f); assert.deepEqual([r.win, r.strong, r.over], [win, true, over]); }
  assert.equal(duel(parse('W1'), f).strong, false); assert.equal(duel(giant(9), { ...f, seat: 0 }).win, true);
});
test('いどむ手も、席を見る（長い子では何も変わらない）', () => {
  const s0 = newGame({ place: 0, seed: SEEDS[0][0][0] }), boss = s0.foes.length - 1, id = s0.bath[0], put = (r) => ({ ...s0, all: { ...s0.all, [id]: { ...s0.all[id], r } } });
  const seat = s0.foes[boss].seat; assert.ok(seat >= 4); const long = put(giant(seat + 1)); assert.equal(act(long, { t: 'fight', m: id, foe: boss }), long); assert.equal(act(put(giant(seat)), { t: 'fight', m: id, foe: boss }).over, 'win');
});
test('ぬしの湯には、どの場所でも席があり、ぬし自身は座れる', () => {
  PLACES.forEach((p, place) => { for (const [seed] of SEEDS[place].slice(0, 8)) { const s = newGame({ place, seed }), b = s.foes.at(-1); assert.ok(b.boss && b.seat >= b.rings.length && b.seat <= 7, `${p.name} ${seed}`); assert.ok(s.foes.slice(0, 2).every((f) => !f.seat), `${p.name}：始めの2匹には席がない`); } });
});
test('桃色の合図は、ふつうに合体するより大きいコブができるチェインだけ', () => {
  let n = 0; for (const [seed] of SEEDS[0]) { const s = newGame({ place: 0, seed }), h = hints(s); assert.ok(h.chain instanceof Set); if (!h.chain.size) continue; n++; const R = (k) => { const [id, i] = k.split('/').map(Number); return [s.all[id].r, i, id]; }; let ok = false;
    for (const x of h.chain) for (const y of h.chain) { const [A, i, a] = R(x), [B, j, b] = R(y); if (a === b) continue; const q = quick(A, i, B, j); if (q.chain > 1 && Math.max(...q.rings.map(levelOf)) > levelOf(A[i]) + 1) ok = true; } assert.ok(ok, `種 ${seed}`); }
  assert.equal(n, SEEDS[0].length, 'なぎさは、始めの日に2チェインの組がある');
});
test('座布団：先頭のコブが同じ種の子（ホシはどれでも）だけ、いどめる。なぎさには無い', () => {
  const f = { rings: parse('W3 W2'), seat: 4, cushion: 1 }; for (const [t, win] of [['L20 W1', true], ['W20 L1', false], ['F20', false], ['S20 W1', true]]) { const r = duel(parse(t), f); assert.deepEqual([r.win, r.strong, !r.off], [win, true, win], t); }
  PLACES.forEach((p, place) => { for (const [seed] of SEEDS[place].slice(0, 6)) { const b = newGame({ place, seed }).foes.at(-1); if (!place) { assert.equal(b.cushion, undefined); continue; } const n = [0, 1, 2].map((k) => b.rings.filter((r) => kindOf(r) === k).length); assert.equal(n[(b.cushion + 2) % 3], Math.max(...n), '座布団の種は、ぬしに一番多い種に強い'); } });
});
test('階段：小さい端に同じコブをつなぐと、数えた回数だけ続けて合体する', () => {
  let n = 0; for (const t of ['L5 W4 F3', 'W5 L1 W4 F3', 'F3 W4 L5', 'W2 L3 F4 W5']) for (const q of stairs(parse(t))) { const rs = parse(t), mate = [rs[q.tip]]; const k = q.down ? quick(rs, q.tip, mate, 0) : quick(mate, 0, rs, q.tip); assert.ok(k.chain >= q.n, `${t} ${k.chain} < ${q.n}`); n++; }
  assert.equal(n, 4); assert.deepEqual(stairs(parse('W3 W2 L1')), []);
});
test('3日に1匹、手持ちの一番大きいコブに近い客が来る', () => {
  let big = 0, all = 0; for (const [seed] of SEEDS[3].slice(0, 6)) { let s = newGame({ place: 3, seed }); for (const a of play({ place: 3, seed }, 'まっすぐな人').log) { const top = Math.max(...s.bath.flatMap((q) => s.all[q].r.map(levelOf))); s = act(s, a); if (a.t === 'breed' && s.day % 3 === 0 && !s.late) { all++; if (Math.max(...s.all[s.next].r.map(levelOf)) >= Math.min(24, top - 1) - 1) big++; } } }
  assert.ok(all > 20 && big / all > 0.9, `${big}/${all}`);
});
