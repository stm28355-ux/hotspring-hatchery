// 遊ぶ人に出す盤の種を選び、src/core/seeds.js に書く。場所ごとに 24 個。node tools/seeds.mjs [調べる数 56]
// 選ぶ決まり：やり直す人が、日数の 45〜78% で勝つ（簡単すぎ・きつすぎを落とす）／まっすぐな人が、日数＋4 までに勝つ／始めの日に、合体できる組が3つ以上ある（なぎさは、2チェインの組も）／ぬしの主な種がかたよらない
import { readFileSync, writeFileSync } from 'node:fs';
import { chunk, par, seedsOf, worker } from './pool.mjs';
import { play } from '../src/core/bot.js';
import { newGame, parents, bossOf, act, chains, fightsAt } from '../src/core/game.js';
import { PLACES } from '../src/core/places.js';
import { fits, kindOf } from '../src/core/rules.js';
const N = 24;
const job = ({ p, seeds }) => seeds.map((seed) => {
  const s = newGame({ place: p, seed }), ps = parents(s); let pairs = 0;
  for (const a of ps) for (const b of ps) if (a < b) for (const x of s.all[a].r) for (const y of s.all[b].r) if (fits(x, y)) pairs++;
  const k = [0, 0, 0]; for (const r of bossOf(s).rings) if (kindOf(r) < 3) k[kindOf(r)]++;
  const go = (who) => { const r = play({ place: p, seed, days: 40 }, who); return r.s.over === 'win' ? r.s.day : 99; };
  return { seed, pairs, main: k.indexOf(Math.max(...k)), pro: go('やり直す人'), plain: go('まっすぐな人'), easy: fightsAt(s), chain: chains(s).size };
});
if (!worker(job)) {
  const many = Number(process.argv[2] || 56), jobs = PLACES.flatMap((_, p) => chunk(seedsOf(p ? many : many * 2), 3).map((seeds) => ({ p, seeds }))), res = await par(jobs, import.meta.url, job, 22), out = [];
  for (const [p, pl] of PLACES.entries()) {
    const all = jobs.flatMap((j, i) => (j.p === p ? res[i] : [])), ok = all.filter((x) => x.pairs >= 3 && !x.easy && (p > 0 || x.chain) && x.pro >= pl.days * 0.42 && x.pro <= pl.days * 0.78 && x.plain <= pl.days + 4), left = [[], [], []]; for (const x of ok) left[x.main].push(x);
    if (p === 0) for (const l of left) l.sort((a, b) => a.plain - b.plain);
    const pick = []; for (let i = 0; pick.length < N && left.some((l) => l.length); i++) { const x = left[i % 3].shift(); if (x) pick.push(x); }
    out.push(pick.map((x) => [x.seed, x.pro])); const win = pick.filter((x) => x.plain <= pl.days + 1).length;
    console.log(`${pl.name} ${pl.days}日：${all.length} 個のうち ${ok.length} 個がよい → ${pick.length} 個。上手な人の日 ${Math.min(...pick.map((x) => x.pro))}〜${Math.max(...pick.map((x) => x.pro))}、まっすぐな人が勝てる ${win}/${pick.length}、ぬしの種 ${[0, 1, 2].map((m) => pick.filter((x) => x.main === m).length).join('・')}`);
  }
  const f = new URL('../src/core/seeds.js', import.meta.url), t = readFileSync(f, 'utf8'); writeFileSync(f, t.replace(/export const SEEDS = [\s\S]*?\];\n/, () => `export const SEEDS = [\n${out.map((l) => `  ${JSON.stringify(l)},`).join('\n')}\n];\n`)); void act;
}
