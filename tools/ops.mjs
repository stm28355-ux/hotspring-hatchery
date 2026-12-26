// 画面の採点（手順34、game-ui の U2〜U7）で測る物の一覧。測るのは npm run ui。結果は docs/plan.md の「画面の採点」に書かれる。
// 場所の書き方：CSS のセレクタ、または canvas の中の物は '@名前'（下の spots が返す）。
export const SAMPLE = false;

// 回数は、1つの場所を1回遊ぶ間（ボットの真ん中の値。配合は 11〜16 回、力くらべは 4〜6 回）
export const OPS = [
  { name: '2つのコブをつないで生む（引っぱる）', scene: 'play', times: 14, steps: [{ from: '@頭がわ', to: '@尾がわ' }, '@盆'], look: ['@盆'] },
  { name: '2つのコブを押して生む', scene: 'play', times: 8, steps: ['@頭がわ', '@尾がわ', '@盆'], look: ['@盆'] },
  { name: '番人に挑む', scene: 'ready', times: 5, steps: ['@番人', '[data-act="fight"]'], look: ['@力くらべの図'] },
  { name: '1日もどす', scene: 'play', times: 5, steps: ['[data-act="undo"]'], look: ['#say i'] },
  { name: 'さめた湯をあたためる', scene: 'cold', times: 3, steps: ['@さめた湯'], look: ['@さめた湯'] },
];

// 自分の状態。何も押さずに見えるはずの物を、全部書く
export const STATE = [
  { name: 'のこりの日数', scene: 'play', at: '@日数' }, { name: '湯の花の数', scene: 'play', at: '@湯の花' }, { name: 'ぬしの力', scene: 'play', at: '@ぬしの力' }, { name: '手持ちの子の体と力', scene: 'play', at: '@頭がわ' },
  { name: '目当て', scene: 'play', at: '#goal' }, { name: 'つぎにすること', scene: 'play', at: '#say' }, { name: '湯の効き目と、さめている日数', scene: 'cold', at: '@さめた湯' },
];

// つまんで運ぶ操作。コブを引っぱると、手もとに写しが付いてくるのでなく、コブからひもが伸びる（体は動かない）
export const DRAG = [{ name: 'コブを引っぱる', scene: 'play', skip: '絵は動かさず、コブからコブへひもが伸びる', from: '@頭がわ', to: '@尾がわ' }];

// canvas の中の物の場所（画面の px、x・y は真ん中）。ページの中で走る
export const spots = () => {
  const G = window.__game, s = G.s, by = (f) => { const h = G.hits.find(f); return h && { x: h.x + h.w / 2, y: h.y + h.h / 2, w: h.w, h: h.h }; }, key = `${s.seed}/${s.day}/${s.place}`;
  // つなぐ組は、画面にある合体できる組のうち、手の道のり（コブ → コブ → お盆）が真ん中の組（一番近い組や一番遠い組だけを測らない）
  if (window.__pairKey !== key) { const l = [], tr = { x: innerWidth * 0.64, y: innerHeight * 0.325 }, ps = [...s.bath, ...s.guests]; for (const a of ps) for (const b of ps) if (a !== b) s.all[a].r.forEach((x, i) => s.all[b].r.forEach((y, j) => { if (x !== y) return; const p = by((h) => h.name === `コブ:${a}/${i}`), q = by((h) => h.name === `コブ:${b}/${j}`); if (p && q) l.push([a, i, b, j, Math.hypot(p.x - q.x, p.y - q.y) + Math.hypot(q.x - tr.x, q.y - tr.y)]); })); l.sort((x, y) => x[4] - y[4]); window.__pairKey = key; window.__pair = l[l.length >> 1]; }
  const [a, i, b, j] = window.__pair ?? [], W = innerWidth, H = innerHeight, win = G.ui.can?.findIndex((c, k) => c?.r.win && k < s.foes.length - 1) ?? -1, cold = Object.keys(s.cool).find((k) => s.cool[k] > 0), foe = by((h) => h.name === `番人${win + 1}`);
  const out = { 頭がわ: by((h) => h.name === `コブ:${a}/${i}`), 尾がわ: by((h) => h.name === `コブ:${b}/${j}`), 盆: by((h) => h.name === '盆:maru'), 番人: foe, 力くらべの図: { x: W * 0.25, y: H * 0.84, w: W * 0.2, h: 40 }, さめた湯: by((h) => h.name === `湯:${cold}`), 日数: { x: W * 0.955, y: H * 0.118, w: W * 0.05, h: 24 }, 湯の花: { x: W * 0.54, y: H * 0.118, w: W * 0.06, h: 24 }, ぬしの力: by((h) => h.name === 'ぬし') };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
};
