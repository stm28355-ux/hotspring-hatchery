// 書き出しと読み込み：こわれた文では何も起きず、こわれた回は捨てる
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location ??= { search: '' }; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { exportText, importText, tidy } = await import('../src/ui/store.js');
test('書き出した文は、そのまま読める。ほかの文は断る', () => {
  const run = { seed: 47, par: 8, acts: [{ t: 'breed' }] }, o = { v: 1, at: 0, runs: { 0: run }, rec: { best: {} } }; assert.deepEqual(importText(exportText(o)), o);
  for (const t of ['', 'abc', '{}', '{"game":"x","v":1}', '{"game":"hotspring-hatchery","v":1}']) assert.throws(() => importText(t), t);
});
test('形のこわれた回は捨てて、続きの場所も消す', () => {
  const good = { seed: 1, par: 9, acts: [] }; for (const bad of [null, 5, {}, { seed: 'x', par: 1, acts: [] }, { seed: 1, par: 9 }, { seed: 1, par: 9, acts: [null] }]) assert.deepEqual(tidy({ v: 1, at: 0, runs: { 0: bad, 2: good } }), { v: 1, at: null, runs: { 2: good } });
});
