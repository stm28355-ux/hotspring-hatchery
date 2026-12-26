// 見せる物の総点検（手順22）。問題の一覧を返す。test/audit.test.js が「空であること」を見張る。
import { KINDS, MAX_LEN, POOLS, kindOf, levelOf, fits } from './rules.js';
import { PLACES } from './places.js';
import { BOSSES, SPECIES } from './names.js';
import { SEEDS, starDays } from './seeds.js';
import { fightsAt, hints, newGame } from './game.js';
export function auditShown() {
  const out = [], twice = (l, what) => { const s = new Set(); for (const x of l) { if (!x) out.push(`${what}：名前がない`); if (s.has(x)) out.push(`${what}：${x} が2つある`); s.add(x); } };
  twice(Object.values(POOLS).map((p) => p.name), '湯'); twice(SPECIES, '種類'); twice(PLACES.map((p) => p.name), '場所'); twice(BOSSES, 'ぬし'); twice(KINDS.map((k) => k.name), 'コブ'); if (SPECIES.length !== 36) out.push('種類が36でない');
  if (SEEDS.length !== PLACES.length) out.push('種の表が、場所の数と合わない');
  for (const [p, pl] of PLACES.entries()) {
    for (const id of pl.pools) if (!POOLS[id]) out.push(`${pl.name}：ない湯 ${id}`);
    if ((SEEDS[p] ?? []).length < 12) out.push(`${pl.name}：種が少ない`); twice((SEEDS[p] ?? []).map((x) => x[0]), `${pl.name}の種`);
    for (const [seed, par] of SEEDS[p] ?? []) {
      const s = newGame({ place: p, seed }), sd = starDays(par, s.days), at = `${pl.name} 種${seed}`;
      if (!(sd.three < sd.two && sd.two < s.days)) out.push(`${at}：★の日がおかしい`); if (fightsAt(s)) out.push(`${at}：始めから勝てる相手がいる`); if (!hints(s).size) out.push(`${at}：始めの日に合体できる組がない`);
      if (s.foes.length !== pl.foes + 1) out.push(`${at}：番人の数`);
      for (const m of Object.values(s.all)) { if (m.r.length > MAX_LEN) out.push(`${at}：長すぎる体`); if (m.r.some((r) => !pl.kinds.includes(kindOf(r)))) out.push(`${at}：この場所にいない種のコブ`); if (m.r.some((r) => levelOf(r) < 1)) out.push(`${at}：段が1より小さい`); if (m.r.some((r, i) => i && fits(m.r[i - 1], r))) out.push(`${at}：生まれつき合体する並び`); }
    }
  }
  return out;
}
