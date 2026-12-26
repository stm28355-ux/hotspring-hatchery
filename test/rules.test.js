import test from 'node:test';
import assert from 'node:assert/strict';
import { join, quick, parse, show, battle, POOLS, breed, fits, sumOf, edge, ring } from '../src/core/rules.js';
import { rand } from '../src/core/rng.js';

const J = (a, i, b, j, p) => show(join(parse(a), i, parse(b), j, p).rings);
test('つなぐ：前の親の頭がわ＋後ろの親の尾がわ', () => {
  assert.equal(J('W1 L2 F3', 1, 'F1 W2 L3', 1), 'W1 L2 W2 L3');
  assert.equal(J('W1', 0, 'F1 W2 L3', 2), 'W1 L3');
});
test('つなぎ目の同じコブは合体して、次の種になり1段あがる', () => {
  assert.equal(J('W3', 0, 'W3', 0), 'L4');
  assert.equal(J('F3', 0, 'F3 L1', 0), 'W4 L1');
  assert.equal(J('W3', 0, 'L3', 0), 'W3 L3');
});
test('階段は次々に合体し、2回で+1段、4回で+2段のおまけ', () => {
  // W1+W1=L2, +L2=F3, おまけ+1で W4
  assert.equal(J('L2 W1', 1, 'W1', 0), 'W4');
  const r = join(parse('L5 W4 F3 L2 W1'), 4, parse('W1'), 0);
  assert.equal(r.chain, 5); assert.equal(show(r.rings), 'L8'); assert.equal(sumOf(r.rings), 256);
});
test('ホシは、数が同じなら何とでも合体して、相手の種になる', () => {
  assert.equal(J('S3', 0, 'W3', 0), 'L4'); assert.equal(J('W3', 0, 'S3', 0), 'L4'); assert.equal(J('S3', 0, 'S3', 0), 'S4'); assert.equal(J('T3', 0, 'S3', 0), 'T4');
});
test('湯の力', () => {
  assert.equal(J('W3', 0, 'F3', 0, 'soroi'), 'L4');
  assert.equal(J('W3', 0, 'W3', 0, 'atsu'), 'F5');
  assert.equal(J('W3', 0, 'F2 L4', 0, 'niji'), 'W4 F3 L2'); assert.equal(J('L4 W5', 1, 'W3 S2 L1', 0, 'niji'), 'L5 W4 F3 S2 W1');
  const run = parse('L5 W4 F3'); assert.equal(join(run, 2, parse('F3'), 0).chain, 3); // にじの並びは、数が1つずつ下がる体なら、しっぽから頭まで続く
  assert.equal(J('W3', 0, 'F2 L4', 0, 'fukure'), 'L4 W3 F5');
  assert.deepEqual(breed(parse('W3'), 0, parse('F1'), 0, 'kagami').map((k) => show(k.rings)), ['W3 F1', 'F1 W3']);
  assert.equal(J('W4 F1 L3', 0, 'L1 W4 F2', 1, 'naga'), 'L5 F2 F1 L3 L1');
  assert.equal(join(parse('W1 L3 W1 L3 W1 L3'), 5, parse('W1 L3 W1 L3 W1'), 0, 'naga').rings.length, 9);
  assert.equal(join(parse('W1 L3 W1 L3 W1 L3'), 5, parse('W1 L3 W1 L3 W1'), 0).rings.length, 7);
});
test('力くらべ：相性は2倍と半分、残った数で次へ進む', () => {
  assert.equal(edge(ring(1, 1), ring(0, 1)), 2); assert.equal(edge(ring(0, 1), ring(1, 1)), 0.5); assert.equal(edge(ring(2, 1), ring(1, 1)), 2); assert.equal(edge(ring(0, 1), ring(2, 1)), 2); assert.equal(edge(ring(3, 1), ring(2, 1)), 1);
  const r = battle(parse('L4'), parse('W4')); assert.ok(r.win); assert.equal(r.left, 8);
  assert.ok(!battle(parse('W4'), parse('W4')).win);
  assert.equal(battle(parse('W4'), parse('L4')).need, 8);
});
test('トゲは、はじけると相手の先頭を半分にする。ラッパは、すぐ後ろを2倍にする', () => {
  // T1(2) が W5(32) に当たって 30 → 15。W4(16) が勝つ
  assert.ok(battle(parse('T1 W4'), parse('W5')).win); assert.ok(!battle(parse('W1 W4'), parse('W5')).win);
  assert.ok(battle(parse('R1 W4'), parse('W4')).win); assert.equal(battle(parse('R1 W4'), parse('S5')).need, 0);
});
test('速い計算は、ゆっくりの計算と同じ', () => {
  let s = 5; const r = (n) => { const [v, k] = rand(s); s = k; return Math.floor(v * n); };
  const mk = () => { const l = []; const n = 1 + r(7); while (l.length < n) { const x = ring(r(6), 1 + r(5)); if (!l.length || !fits(l[l.length - 1], x)) l.push(x); } return l; };
  for (let q = 0; q < 6000; q++) {
    const a = mk(), b = mk(), i = r(a.length), j = r(b.length), p = Object.keys(POOLS)[r(7)];
    const x = join(a, i, b, j, p), y = quick(a, i, b, j, p);
    assert.equal(show(y.rings), show(x.rings), `${show(a)} ${i} / ${show(b)} ${j} ${p}`); assert.equal(y.chain, x.chain);
  }
});
