// 使えるのに使っていない仕組みの一覧。手番が wait 回たまったら、下の手ぬぐいに1文で知らせる（1回使えば、もう出ない）
export const FEATURES = [
  { id: 'warm', name: '湯の花で あたためる', can: (s) => s.flowers > 0 && Object.values(s.cool).some((v) => v > 0), did: (a) => a.t === 'warm', wait: 3, tell: '湯の花で、あたためる' },
  { id: 'pool', name: 'あいた湯', can: (s) => Object.entries(s.cool).some(([k, v]) => k !== 'maru' && v === 0), did: (a) => a.t === 'breed' && a.pool !== 'maru', wait: 3, tell: 'あいた湯も、使ってみる' },
  { id: 'guest', name: '客を親にする', can: () => true, did: (a, s) => a.t === 'breed' && (s.guests.includes(a.a) || s.guests.includes(a.b)), wait: 4, tell: '入口の客も、親にできる' },
];
export function watch(mem, before, input, list = FEATURES) {
  const out = { ...mem }; if (input?.t && input.t !== 'breed' && input.t !== 'warm') return out;
  for (const f of list) { if (out[f.id] === -1) continue; if (f.did(input, before)) out[f.id] = -1; else if (f.can(before)) out[f.id] = (out[f.id] ?? 0) + 1; }
  return out;
}
export function nudge(mem, s, list = FEATURES) { return list.filter((f) => (mem[f.id] ?? 0) >= f.wait && f.can(s)).sort((a, b) => mem[b.id] - mem[a.id])[0] ?? null; }
export const unused = (mem, list = FEATURES) => list.filter((f) => (mem[f.id] ?? 0) > 0);
