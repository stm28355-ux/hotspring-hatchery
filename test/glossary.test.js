import test from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY } from '../src/ui/glossary-data.js';
import { KINDS, POOLS } from '../src/core/rules.js';

const items = GLOSSARY.flatMap((g) => g.items);

test('用語集の項目は、図があり、説明は3行まで', () => {
  for (const it of items) {
    assert.equal(typeof it.draw, 'function', it.name);
    assert.ok(it.text.length >= 1 && it.text.length <= 3, it.name);
  }
});

test('先頭は遊びのひとまわり', () => {
  assert.equal(items[0].id, 'cycle');
});

test('力のある湯と、めずらしいコブは、全部用語集にある', () => {
  for (const n of [...Object.entries(POOLS).filter(([k]) => k !== 'maru').map(([, p]) => p.name), ...KINDS.slice(3).map((k) => k.name)]) assert.ok(items.some((it) => it.name === n), n);
});
