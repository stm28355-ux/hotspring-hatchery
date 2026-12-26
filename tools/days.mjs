// 人のまねのボットが、何日でぬしに勝つか。場所×人×種ごとに分けて同時に回す：node tools/days.mjs [回数] [人,人] [場所,場所] [--from 種]
import { chunk, par, seedsOf, worker } from './pool.mjs';
import { play, PLAYERS } from '../src/core/bot.js';
import { PLACES } from '../src/core/places.js';
const LIMIT = 40;
const job = ({ p, w, seeds }) => seeds.map((seed) => {
  const r = play({ place: p, seed, days: LIMIT }, w), pools = {};
  for (const m of r.log) if (m.t === 'breed') pools[m.pool] = (pools[m.pool] ?? 0) + 1;
  return { day: r.s.over === 'win' ? r.s.day : LIMIT + 1, chain: r.s.stats.chain, pools, seen: r.s.seen.length };
});
if (!worker(job)) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const N = Number(process.argv[2] || 12), who = process.argv[3] && process.argv[3] !== '-' ? process.argv[3].split(',') : Object.keys(PLAYERS), ps = process.argv[4] && !process.argv[4].startsWith('--') ? process.argv[4].split(',').map(Number) : PLACES.map((_, i) => i);
  const jobs = ps.flatMap((p) => who.flatMap((w) => chunk(seedsOf(N, Number(arg('--from', 1))), 3).map((seeds) => ({ p, w, seeds }))));
  const res = await par(jobs, import.meta.url, job, 20);
  const med = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  for (const p of ps) for (const w of who) {
    const l = jobs.flatMap((j, i) => (j.p === p && j.w === w ? res[i] : []));
    const d = l.map((x) => x.day), pools = {}; let all = 0;
    for (const x of l) for (const [k, v] of Object.entries(x.pools)) { pools[k] = (pools[k] ?? 0) + v; all += v; }
    console.log(PLACES[p].name, PLACES[p].days + '日', w.padEnd(8, '　'), '勝ち', String(Math.round(100 * d.filter((x) => x <= PLACES[p].days + 1).length / l.length)).padStart(3) + '%', '日数', Math.min(...d), med(d), Math.max(...d), 'チェイン', med(l.map((x) => x.chain)), Math.max(...l.map((x) => x.chain)), '種', med(l.map((x) => x.seen)), Object.entries(pools).map(([k, v]) => k + Math.round(100 * v / all)).join(' '));
  }
}
