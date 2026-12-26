import test from 'node:test';
import assert from 'node:assert/strict';
import { act, bestFor, canBreed, hints, newGame, nextTask, stepper, BATH, GOAL } from '../src/core/game.js';
import { fits, sumOf } from '../src/core/rules.js';
import { play, playThrough, moves } from '../src/core/bot.js';
import { SEEDS, starDays, starsOf } from '../src/core/seeds.js';
const first = (s) => { const m = moves(s).next().value; return { t: 'breed', a: m.a, i: m.i, b: m.b, j: m.j, pool: m.pool }; };

test('act は state を書き換えず、新しい state を返す', () => { const s = newGame({ seed: 1 }), copy = JSON.stringify(s), t = act(s, first(s)); assert.equal(JSON.stringify(s), copy); assert.notEqual(s, t); assert.equal(t.day, 2); });
test('同じ種なら同じ結果', () => { assert.deepEqual(play({ place: 2, seed: 7 }, 'まっすぐな人').s, play({ place: 2, seed: 7 }, 'まっすぐな人').s); });
test('できない手では、何も変わらない', () => {
  const s = newGame({ seed: 1 }), m = first(s); for (const a of [{ t: 'none' }, { ...m, b: m.a }, { ...m, i: 9 }, { ...m, pool: 'atsu' }, { ...m, a: 999 }, { t: 'warm', pool: 'maru' }, { t: 'end' }, { t: 'fight', m: s.bath[0], foe: 4 }]) assert.equal(act(s, a), s, JSON.stringify(a));
  const late = { ...s, late: true }; assert.equal(canBreed(late, m.a, m.i, m.b, m.j, 'maru'), false); assert.equal(act(late, m), late); assert.equal(act(late, { t: 'end' }).over, 'late');
});
test('手持ちは8匹まで。いっぱいの時は、一番小さい子か、決めた子が旅に出る', () => {
  let s = newGame({ seed: 3 }); while (s.bath.length < BATH) s = act(s, first(s)); const small = [...s.bath].sort((a, b) => sumOf(s.all[a].r) - sumOf(s.all[b].r))[0], n = act(s, first(s)); assert.equal(n.bath.length, BATH); assert.deepEqual(n.gone, [small]); const pick = s.bath.find((x) => x !== small), q = act(act(s, { t: 'pack', m: pick }), first(s)); assert.deepEqual(q.gone, [pick]);
});
test('1手ずつ戻せて、始めの形に戻る', () => { const s0 = newGame({ place: 1, seed: 5 }), step = stepper(); let s = s0; const seen = [s0]; for (const a of play({ place: 1, seed: 5 }, 'まっすぐな人').log) { s = step(s, a); seen.push(s); } while (seen.length > 1) { assert.equal(s, seen.pop()); s = step(s, { t: 'undo' }); } assert.equal(s, s0); assert.equal(step(s, { t: 'undo' }), s0); });
test('合図（きらきら）は、合体できる相手がいるコブだけ', () => { for (let seed = 1; seed < 30; seed++) for (const place of [0, 2, 5]) { const s = newGame({ place, seed }), ids = [...s.bath, ...s.guests]; for (const h of hints(s)) { const [id, i] = h.split('/').map(Number); assert.ok(ids.some((q) => q !== id && s.all[q].r.some((r) => fits(s.all[id].r[i], r))), `${place}/${seed}/${h}`); } } });
test('勝てる見込みは、挑んだ結果と同じ。勝つと仲間になり、湯があく', () => {
  let n = 0; for (let seed = 1; seed < 8; seed++) { const { log } = play({ place: 3, seed }, '相手を見る人'); let s = newGame({ place: 3, seed }); for (const a of log) { if (a.t === 'fight') { const b = bestFor(s, a.foe), f = s.foes[a.foe], t = act(s, a); assert.ok(b.r.win); assert.ok(t.foes[a.foe].out); if (!f.boss) { assert.ok(t.bath.includes(f.id)); if (f.pool) assert.equal(t.cool[f.pool], 0); else assert.equal(t.flowers, s.flowers + 1); n++; } } s = act(s, a); } } assert.ok(n > 15);
});
test('★の日：★3 は ★2 より早く、日数の中にある。出す種は、上手なボットが★3 で勝てる', () => { SEEDS.forEach((l, place) => { const [seed, par] = l[3], s = newGame({ place, seed }), d = starDays(par, s.days), r = play({ place, seed }, 'やり直す人').s; assert.ok(d.three < d.two && d.two < s.days); assert.equal(r.over, 'win'); assert.equal(starsOf(r.day, d), 3, `${place}/${seed}：${r.day}日`); }); });
test('今やること：目当ての文と、日が尽きた後', () => { const s = newGame({ seed: 1 }); assert.ok(GOAL.length > 10); assert.equal(nextTask(s).id, 'breed'); assert.equal(nextTask({ ...s, late: true }).id, 'late'); });
test('通しのボットが止まらずに進み、場所ごとに数えられる', () => { for (let seed = 1; seed <= 3; seed++) { const r = playThrough(seed); assert.equal(r.segs.length, 6); assert.equal(r.segs.reduce((a, g) => a + g.turns, 0), r.turns); } });
