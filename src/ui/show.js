// 見せ場：生まれる所・力くらべ・作戦の図・くもった窓の題名・湯めぐりの島・家系図。
import { K, battle, edge, kindOf, KINDS, levelOf, powerAt, speciesOf, sumOf, valueOf } from '../core/rules.js';
import { SPECIES } from '../core/names.js';
import { PLACES } from '../core/places.js';
import { BOSS_ACC, COL, coat, digits, lengthOf, monster, short, spot, star } from './look.js';
import { PAL, basin, blob, steam } from './scenery.js';
import { FONT, flag, stool, text } from './view.js';
import { man } from './format.js';

const TAU = Math.PI * 2, clamp = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, back = (x) => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

// 湯気の幕と、うしろの光
function curtain(c, w, h, k, col, t) {
  c.save(); c.globalAlpha = k * 0.93; const g = c.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.62); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, `${col}ee`); g.addColorStop(1, `${col}cc`); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2); c.rotate(t * 0.12); c.globalAlpha = k * 0.42; c.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); c.beginPath(); c.moveTo(0, 0); c.lineTo(w, -w * 0.1); c.lineTo(w, w * 0.1); c.closePath(); c.fill(); } c.restore();
  const p = blob(); c.save(); c.globalAlpha = k * 0.8; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.1, R = h * 0.34; c.drawImage(p, w / 2 + Math.cos(a) * w * 0.42 - R, h / 2 + Math.sin(a) * h * 0.46 - R, R * 2, R * 2); } c.restore();
}
const burst = (c, x, y, r, u, col = '#ffb300') => { if (u >= 1) return; c.save(); c.globalAlpha = 1 - u; c.strokeStyle = col; c.lineWidth = r * 0.22 * (1 - u) + 1; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, d0 = r * (0.9 + u * 0.9), d1 = r * (1.2 + u * 1.7); c.beginPath(); c.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0); c.lineTo(x + Math.cos(a) * d1, y + Math.sin(a) * d1); c.stroke(); } c.beginPath(); c.arc(x, y, r * (1 + u * 0.8), 0, TAU); c.stroke(); c.restore(); };
const drops = (c, x, y, r, u, col) => { if (u >= 1) return; for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * (i / 8)), v = r * (1.6 + (i % 3) * 0.6); c.globalAlpha = 1 - u; c.beginPath(); c.arc(x + Math.cos(a) * v * u * 1.6, y + Math.sin(a) * v * u * 1.6 + r * 2.6 * u * u, r * 0.17 * (1 - u * 0.5), 0, TAU); c.fillStyle = col; c.fill(); c.globalAlpha = 1; } };

// ---- 生まれる ----
// 時の区切り：よせる → つなぎ目の合体（1つずつ）→ 湯の力 → 名前 → とんで帰る
export function birthPlan(kid, pool) {
  const acts = [], T = { join: 0.5 }; let at = 0.62, step = 0.36;
  for (const q of kid.steps) { acts.push({ ...q, pos: q.at, at, dur: step }); at += q.up ? Math.max(step, 0.75) : step; step = Math.max(0.2, step * 0.93); }
  const last = kid.steps.length ? kid.steps[kid.steps.length - 1].rings : kid.born;
  if (last.join() !== [...kid.rings, ...kid.lost].join()) { acts.push({ at: at + 0.05, dur: 0.45, power: pool, rings: [...kid.rings, ...kid.lost] }); at += 0.5; }
  if (kid.lost.length) { acts.push({ at, dur: 0.4, lost: kid.lost.length, rings: kid.rings }); at += 0.4; }
  T.name = at + 0.08; T.fly = T.name + (kid.chain >= 3 ? 1.05 : 0.75); T.end = T.fly + 0.34; T.acts = acts; return T;
}
export function drawBirth(c, w, h, A, t, pal) {
  const { kid, T, look, looks, cut, fresh, twin, to } = A, u = A.t, k = clamp(u / 0.18) * (1 - clamp((u - T.fly) / 0.3));
  curtain(c, w, h, k, pal.water[1], t);
  let rs = kid.born, cur = null, idx = -1; for (const [i, a] of T.acts.entries()) if (u >= a.at) { rs = a.rings; cur = a; idx = i; }
  const most = Math.max(kid.born.length, 5), r0 = Math.min(h * 0.082, (w * 0.86) / lengthOf(most)), y = h * 0.52;
  const age = cur ? u - cur.at : 9;
  const grow = u > T.name ? 1 + 0.14 * back((u - T.name) / 0.3) : 1, r = r0 * grow;
  const xOf = (n, R) => w / 2 - (lengthOf(n) / 2 - 1.45) * R;
  if (u < T.join) { // 2つの体がよってくる
    const e = out(u / T.join) ** 1.6, gap = (1 - e) * w * 0.42, x = xOf(kid.born.length, r);
    monster(c, kid.born, looks[0], x - gap, y, r, { t: t * 2, alpha: (i) => (i <= cut ? 1 : 0) }); monster(c, kid.born, { ...looks[1], acc: 'none' }, x + gap, y, r, { t: t * 2, alpha: (i) => (i > cut ? 1 : 0) });
  } else if (u < T.fly) {
    // 合体すると短くなる。前の長さから、すべって寄せる
    const prev = idx > 0 ? T.acts[idx - 1].rings.length : kid.born.length, n = rs.length, e = cur ? out(age / 0.16) : 1, x = xOf(prev, r) + (xOf(n, r) - xOf(prev, r)) * e;
    monster(c, rs, look, x, y, r, { t: t * 1.5, squash: (i) => 1, alpha: null });
    if (u < T.join + 0.3) drops(c, spot(cut, x, r) + r * 0.8, y, r, (u - T.join) / 0.3, pal.water[1]);
    if (cur && !cur.lost && !cur.power) { const X = spot(cur.pos, x, r), z = age / cur.dur; const pop = 1 + 0.42 * (1 - clamp(age / 0.2)); coat(c, cur.to, X, y, r * pop, { pat: look.pat }); digits(c, short(valueOf(cur.to)), X, y + r * pop * 0.13, r * pop, COL[kindOf(cur.to)].line); burst(c, X, y, r, clamp(age / 0.34), cur.up ? '#ff5fa8' : '#ffb300'); if (cur.up && u < T.name) { text(c, `${kid.chain > 1 ? `${kid.chain}チェインの ` : ''}おまけ ＋${cur.up}段`, w / 2, y + r * 2.7, r * 0.95 * back(clamp(age / 0.18)), '#fff', { line: '#c2307a', lw: 0.26 }); } drops(c, X, y - r, r, clamp(age / 0.4), COL[kindOf(cur.to)].base); }
    if (cur?.power) for (let i = 0; i < rs.length; i++) burst(c, spot(i, x, r), y, r * 0.8, clamp(age / 0.4 - i * 0.05), '#5fdcd9');
    const chain = cur?.chain ?? (idx >= 0 ? T.acts.slice(0, idx + 1).reverse().find((q) => q.chain)?.chain : 0);
    if (chain) { const big = r * (1.25 + Math.min(chain, 7) * 0.2), z = back(Math.min(1, (u - T.acts.find((q) => q.chain === chain && !q.up).at) / 0.18)); text(c, `${chain}チェイン`, w / 2, y - r * 3.7, big * z, ['#fff', '#fff', '#fff3a8', '#ffe066', '#ffc53d', '#ff9f43', '#ff7a5c'][Math.min(6, chain)], { line: '#8a3a1c', lw: 0.26 }); }
    if (u > T.name) { const z = back((u - T.name) / 0.25); text(c, SPECIES[speciesOf(kid.rings)], w / 2, y + r * 2.7, r * 0.95 * z, '#fff', { line: '#1f5d74', lw: 0.26 }); text(c, `ちから ${man(sumOf(kid.rings))}`, w / 2, y + r * 3.9, r * 0.8 * z, '#fff3a8', { line: '#7a4d12', lw: 0.26 }); if (fresh) { c.save(); c.translate(w / 2 + lengthOf(rs.length) * r * 0.42, y - r * 2.2); c.rotate(0.22); c.scale(z, z); c.beginPath(); c.roundRect(-r * 1.9, -r * 0.62, r * 3.8, r * 1.24, r * 0.2); c.strokeStyle = '#e2503c'; c.lineWidth = r * 0.13; c.stroke(); c.fillStyle = '#ffffffdd'; c.fill(); text(c, 'はじめて！', 0, 0, r * 0.75, '#e2503c'); c.restore(); } if (twin) monster(c, kid.rings, look, xOf(rs.length, r) + r * 2, y + r * 6.1, r * 0.62, { t: t * 1.5 + 1, nums: true }); }
  } else { const e = clamp((u - T.fly) / 0.34) ** 1.4, x0 = xOf(kid.rings.length, r0 * 1.14); const R = r0 * 1.14 + (to.r - r0 * 1.14) * e; monster(c, kid.rings, look, x0 + (to.x - x0) * e, y + (to.y - y) * e - Math.sin(e * Math.PI) * h * 0.12, R, { t }); }
}

// ---- 力くらべ ----
export function fightPlan(res) { const T = { go: 0.55, acts: [] }; let at = 0.75, d = 0.5; for (const s of res.steps) { T.acts.push({ ...s, at, dur: d }); at += d; d = Math.max(0.24, d * 0.9); } T.win = at + 0.1; T.end = T.win + 1.05; return T; }
export function drawFight(c, w, h, A, t, pal) {
  const { mine, foe, lm, lf, T, res, boss } = A, u = A.t; curtain(c, w, h, clamp(u / 0.18) * (1 - clamp((u - T.end + 0.25) / 0.25)), pal.water[1], t);
  let cur = null, i = 0, j = 0, a = null, b = null; for (const q of T.acts) if (u >= q.at) { cur = q; }
  const hitAt = cur ? cur.at + cur.dur * 0.42 : 0, struck = cur && u >= hitAt;
  if (cur) { i = cur.i; j = cur.j; a = struck ? cur.a2 : cur.a; b = struck ? cur.b2 : cur.b; if (struck) { if (cur.a2 <= 0) { i++; a = null; } if (cur.b2 <= 0) { j++; b = null; } const nx = res.steps[res.steps.indexOf(res.steps.find((z) => z.i === cur.i && z.j === cur.j && z.a === cur.a && z.b === cur.b)) + 1]; if (nx) { if (a === null || cur.thorn) a = nx.a; if (b === null || cur.thorn) b = nx.b; } } }
  const R = Math.min(h * 0.07, (w * 0.47) / lengthOf(7)), y = h * 0.5, near = u < T.go ? 1 - out(u / T.go) : 0;
  const lunge = cur && u < cur.at + cur.dur ? Math.sin(clamp((u - cur.at) / (cur.dur * 0.84)) * Math.PI) : 0, end = u > T.win ? clamp((u - T.win) / 0.4) : 0;
  const mx = w / 2 + R * 2.1 + near * w * 0.5 - lunge * R * 0.85, fx = w / 2 - R * 2.1 - near * w * 0.5 + lunge * R * 0.85 - end * w * 0.12;
  const m = mine.slice(i), f = foe.slice(j);
  const hop = end ? Math.abs(Math.sin((u - T.win) * 9)) * R * 0.9 : 0;
  if (f.length) monster(c, f, lf, fx, y, R, { flip: true, t: t * 2, show: (q) => (q === 0 && b !== null ? short(Math.ceil(b)) : null) }); else { c.save(); c.globalAlpha = 1 - end * 0.35; monster(c, [foe[foe.length - 1]], { ...lf, eye: 7 }, fx, y + end * R * 0.5, R, { flip: true, t, nums: false }); c.restore(); }
  if (m.length) monster(c, m, lm, mx, y - hop, R, { t: t * 2, show: (q) => (q === 0 && a !== null ? short(Math.floor(a)) : null) });
  if (struck) { const z = clamp((u - hitAt) / 0.3); burst(c, w / 2, y, R * 1.2, z, cur.m === 2 ? '#ff5640' : cur.m === 0.5 ? '#7aa7d8' : '#ffb300'); if (cur.a2 <= 0) fly(c, mine[cur.i], w / 2 + R * 3, y, R, z, 1, lm.pat); if (cur.b2 <= 0) fly(c, foe[cur.j], w / 2 - R * 3, y, R, z, -1, lf.pat); if (cur.m !== 1 && u <= T.win) text(c, cur.m === 2 ? '相性 ×2' : '相性 半分', w / 2 + R * 3, y - R * 3.1, R * 0.95, '#fff', { line: cur.m === 2 ? '#c2301c' : '#3d6796' }); if (cur.thorn && u <= T.win) text(c, cur.thorn === 'mine' ? 'トゲで半分にされた' : 'トゲ！ 相手が半分', w / 2 - R * 3.4, y - R * 3.1, R * 0.8, '#fff', { line: '#252d52' }); }
  text(c, boss ? 'ぬし' : '番人', w * 0.25, h * 0.2, R * 0.9, '#fff', { line: '#1f5d74' });
  if (u > T.win) { const z = back((u - T.win) / 0.25); text(c, 'かった！', w / 2, h * 0.24, R * 2.1 * z, '#fff3a8', { line: '#a02c1c', lw: 0.24 }); text(c, boss ? 'てっぺんの湯に ついた' : '番人が 仲間になった', w / 2, h * 0.76, R * 0.95 * z, '#fff', { line: '#1f5d74', lw: 0.26 }); if (boss) for (let q = 0; q < 40; q++) { const X = ((q * 0.618) % 1) * w, Y = (((u - T.win) * (0.5 + (q % 5) * 0.12) + q * 0.13) % 1) * h; c.save(); c.translate(X, Y); c.rotate(q + t * 3); c.fillStyle = COL[q % 6].base; c.fillRect(-5, -3, 10, 6); c.restore(); } }
}
const fly = (c, ring, x, y, r, u, d, pat) => { if (u >= 1) return; c.save(); c.globalAlpha = 1 - u; c.translate(x + d * u * r * 5, y - Math.sin(u * 2.4) * r * 4); c.rotate(u * 6 * d); coat(c, ring, 0, 0, r * (1 - u * 0.4), { pat }); c.restore(); };

// ---- 作戦の図：ぶつかる順に、どちらが残るか ----
export function drawMatch(c, w, h, M, t, L) {
  const { mine, foe, lm, lf, res, boss } = M, X0 = w * 0.012, W = w * 0.476, Y0 = h * 0.045, H = h * 0.91, px = Math.max(11, h * 0.024);
  c.save(); c.shadowColor = '#00000055'; c.shadowBlur = 24; c.shadowOffsetY = 6; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X0 + W, Y0); c.lineTo(X0 + W, Y0 + H); for (let i = 0; i <= 24; i++) c.lineTo(X0 + W - (W * i) / 24, Y0 + H + (i % 2 ? 0 : h * 0.012)); c.closePath(); c.fillStyle = '#fffef8'; c.fill(); c.restore();
  c.fillStyle = '#5fc3dd'; c.fillRect(X0, Y0 + h * 0.018, W, h * 0.011); c.fillRect(X0, Y0 + H - h * 0.03, W, h * 0.011);
  text(c, '力くらべ', X0 + W / 2, Y0 + h * 0.062, px * 1.35, '#2b6f8a');
  const r = Math.min(h * 0.036, (W * 0.485) / lengthOf(Math.max(5, Math.max(mine.length, foe.length)))), y = Y0 + h * 0.2, gap = r * 1.75;
  monster(c, foe, lf, X0 + W / 2 - gap, y, r, { flip: true, t }); monster(c, mine, lm, X0 + W / 2 + gap, y, r, { t: t + 1 });
  text(c, boss ? 'ぬし' : '番人', X0 + W * 0.25, y + r * 2.1, px, '#8a5a34'); text(c, M.kid ? '生まれる子' : 'こちら', X0 + W * (M.seat ? 0.6 : 0.75), y + r * 2.1, px, '#2b6f8a');
  if (M.seat) { const R = px * 0.66, sy = y + r * 2.1; text(c, '席', X0 + W * 0.8 - (Math.max(M.seat, mine.length) / 2) * R * 1.9 - px * 0.7, sy, px, '#8a5a34'); for (let i = 0; i < Math.max(M.seat, mine.length); i++) { const X = X0 + W * 0.8 + (i - (Math.max(M.seat, mine.length) - 1) / 2) * R * 1.9; if (i < M.seat) stool(c, X, sy, R, { on: i < mine.length, pad: i ? undefined : M.cushion, bad: !i && res.off }); else { c.strokeStyle = '#d0402c'; c.lineWidth = R * 0.3; const z = R * 0.5, Y = sy; c.beginPath(); c.moveTo(X - z, Y - z); c.lineTo(X + z, Y + z); c.moveTo(X + z, Y - z); c.lineTo(X - z, Y + z); c.stroke(); } } }
  // ぶつかる順の札
  const n = res.steps.length, two = n > 7, cols = two ? Math.ceil(n / 2) : n, cw = Math.min(W * 0.94 / cols, h * 0.19), q = Math.min(cw * 0.3, h * (two ? 0.027 : 0.042));
  res.steps.forEach((s, k) => {
    const row = two && k >= cols ? 1 : 0, kk = row ? k - cols : k, tot = row ? n - cols : cols, x = X0 + W / 2 + (kk - (tot - 1) / 2) * cw, yy = Y0 + h * (two ? 0.4 + row * 0.225 : 0.49), aw = s.a2 > 0, bw = s.b2 > 0;
    const one = (ring, v, X, Y, win, sm) => { c.save(); c.globalAlpha = win ? 1 : 0.5; coat(c, ring, X, Y, q); digits(c, short(sm ? Math.ceil(v) : Math.floor(v)), X, Y + q * 0.13, q, COL[kindOf(ring)].line); c.restore(); if (!win) { c.strokeStyle = '#d0402c'; c.lineWidth = q * 0.24; c.lineCap = 'round'; const z = q * 0.36, a = X + q * 0.95, b = Y - q * 0.75; c.beginPath(); c.moveTo(a - z, b - z); c.lineTo(a + z, b + z); c.moveTo(a + z, b - z); c.lineTo(a - z, b + z); c.stroke(); } };
    one(foe[s.j], s.b, x, yy - q * 1.75, bw, true); one(mine[s.i], s.a, x, yy + q * 1.95, aw, false);
    text(c, s.m === 2 ? '×2' : s.m === 0.5 ? '半分' : '・', x, yy - q * 0.12, q * (s.m === 1 ? 0.8 : 1), s.m === 2 ? '#d0402c' : s.m === 0.5 ? '#3d6796' : '#b9a78c', { line: '#fffef8', lw: 0.5 });
    { const horn = (rs, i) => i > 0 && kindOf(rs[i - 1]) === K.RAPPA && kindOf(rs[i]) !== K.RAPPA, note = (z, X, Y, col) => text(c, z, X, Y, Math.max(9.5, q * 0.62), col); if (horn(foe, s.j)) note('ラッパ×2', x, yy - q * 3.35, '#a04a86'); if (horn(mine, s.i)) note('ラッパ×2', x, yy + q * 3.35, '#a04a86'); if (s.thorn) note(s.thorn === 'mine' ? 'トゲ：つぎの こちらが半分' : 'トゲ：つぎの相手が半分', x, yy + q * (s.thorn === 'mine' ? -3.35 : 3.35), '#5a5f9a'); }
    if (kk < tot - 1) text(c, '›', x + cw / 2, yy + q * 0.1, q * 1.2, '#b9a78c');
  });
  const Y = Y0 + H * 0.835; if (res.win) text(c, res.left < 1 ? 'ぎりぎり 勝てる' : `勝てる。のこり ${man(res.left)}`, X0 + W / 2, Y, px * 1.5, '#d0402c'); else text(c, res.strong ? (res.over ? `席に ${res.over}コブ 長い` : `先頭が ${KINDS[M.cushion].name}の子なら 勝てる`) : `あと ${man(Math.ceil(res.need))} たりない`, X0 + W / 2, Y, px * 1.5, '#3d6796');
  if (h > 450) text(c, M.kid ? `${M.kid}で生むと、この子になる` : '右の子を押すと、いどむ子を替えられる', X0 + W / 2, Y + px * 1.75, px * 0.95, '#8a7a66', { w: 400 });
}

// ---- くもった窓の題名 ----
let fog = null, fogKey = '';
export function drawFog(c, w, h, k, at, t) {
  const key = `${w}x${h}`; if (fogKey !== key) { fogKey = key; fog = document.createElement('canvas'); fog.width = w; fog.height = h; const f = fog.getContext('2d'); f.fillStyle = '#eaf5f8'; f.fillRect(0, 0, w, h); const p = blob(); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 120; i++) { const R = 40 + r() * 160; f.globalAlpha = 0.25; f.drawImage(p, r() * w - R, r() * h - R, R * 2, R * 2); } f.globalAlpha = 1; for (let i = 0; i < 260; i++) { f.fillStyle = `rgba(160,200,215,${0.1 + r() * 0.2})`; f.beginPath(); f.arc(r() * w, r() * h, 1 + r() * 3.5, 0, TAU); f.fill(); }
    // 指で書いた字：太い丸い線で消し、しずくをたらす
    f.globalCompositeOperation = 'destination-out'; f.fillStyle = f.strokeStyle = '#000'; f.lineJoin = 'round'; f.lineCap = 'round'; const px = Math.min(w * 0.165, h * 0.34); f.textAlign = 'center'; f.textBaseline = 'middle'; f.font = `400 ${px}px "Yu Gothic UI","Hiragino Maru Gothic ProN","Noto Sans JP",sans-serif`; const L = [...'もんすた湯']; L.forEach((ch, i) => { f.save(); f.translate(w / 2 + (i - 2) * px * 1.02, h * 0.36 + Math.sin(i * 2.1) * px * 0.05); f.rotate(Math.sin(i * 3.7) * 0.05); f.lineWidth = px * 0.05; f.fillText(ch, 0, 0); f.strokeText(ch, 0, 0); f.restore(); });
    f.font = `600 ${px * 0.2}px "Segoe Print","Comic Sans MS",${FONT}`; f.lineWidth = px * 0.018; f.fillText('Hotspring Hatchery', w / 2, h * 0.36 + px * 0.86); f.strokeText('Hotspring Hatchery', w / 2, h * 0.36 + px * 0.86);
    for (let i = 0; i < 16; i++) { const x = w * (i % 2 ? 0.06 + r() * 0.24 : 0.7 + r() * 0.24), y = h * (0.42 + r() * 0.12), l = h * (0.05 + r() * 0.2); const g = 2 + r() * 2.5; f.lineWidth = g; f.beginPath(); f.moveTo(x, y); f.lineTo(x + Math.sin(i) * 2, y + l); f.stroke(); f.beginPath(); f.arc(x, y + l, g * 1.3, 0, TAU); f.fill(); }
    // 落書き
    const face = (x, y, R) => { f.lineWidth = R * 0.16; f.beginPath(); f.arc(x, y, R, 0, TAU); f.stroke(); f.beginPath(); f.arc(x - R * 0.35, y - R * 0.12, R * 0.09, 0, TAU); f.arc(x + R * 0.35, y - R * 0.12, R * 0.09, 0, TAU); f.fill(); f.beginPath(); f.arc(x, y + R * 0.12, R * 0.35, 0.2, Math.PI - 0.2); f.stroke(); f.beginPath(); f.moveTo(x - R * 0.7, y - R * 0.75); f.lineTo(x - R * 0.85, y - R * 1.5); f.lineTo(x - R * 0.2, y - R); f.moveTo(x + R * 0.7, y - R * 0.75); f.lineTo(x + R * 0.85, y - R * 1.5); f.lineTo(x + R * 0.2, y - R); f.stroke(); }; face(w * 0.1, h * 0.76, h * 0.07); f.lineWidth = h * 0.011; f.beginPath(); for (let i = 0; i < 4; i++) { const x = w * (0.845 + i * 0.031), y = h * 0.78; f.moveTo(x + h * 0.028, y); f.arc(x, y, h * 0.028, 0, TAU); } f.stroke(); }
  c.save(); if (k < 1) { const R = Math.hypot(w, h) * (1 - k) * 1.1; c.beginPath(); c.rect(0, 0, w, h); c.arc(at?.x ?? w / 2, at?.y ?? h / 2, R, 0, TAU, true); c.clip('evenodd'); } c.fillStyle = '#0b4f73'; c.globalAlpha = 0.5 * k; c.fillRect(0, 0, w, h); c.globalAlpha = Math.min(1, 0.4 + k); c.drawImage(fog, 0, 0, w, h); c.restore();
}

// ---- 湯めぐりの島 ----
export const SPOTS = [[0.2, 0.74], [0.27, 0.4], [0.485, 0.2], [0.69, 0.72], [0.8, 0.36], [0.51, 0.52]];
let isle = null, isleKey = '';
function paintIsle(w, h, dpr) {
  isle = document.createElement('canvas'); isle.width = w * dpr; isle.height = h * dpr; const c = isle.getContext('2d'); c.scale(dpr, dpr); let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4fb9e8'); g.addColorStop(1, '#1f8fce'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#ffffff3a'; c.lineWidth = 2; for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, l = 10 + r() * 22; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 5, x + l, y); c.stroke(); }
  const shore = (k, by) => { c.beginPath(); for (let i = 0; i <= 70; i++) { const a = (i / 70) * TAU, d = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.045 * Math.sin(a * 7) + 0.025 * Math.sin(a * 13 + 2); c[i ? 'lineTo' : 'moveTo'](w * 0.5 + Math.cos(a) * w * 0.44 * d * k, h * 0.5 + by + Math.sin(a) * h * 0.43 * d * k); } c.closePath(); };
  shore(1.09, 0); c.fillStyle = '#7fe3e6'; c.fill(); shore(1.045, 0); c.fillStyle = '#c9f7ee'; c.fill(); shore(1, 8); c.fillStyle = '#c69a63'; c.fill(); shore(1, 0); c.fillStyle = '#ffeec2'; c.fill(); c.strokeStyle = '#a5815a'; c.lineWidth = 2.5; c.stroke(); shore(0.955, 0); c.save(); c.clip(); c.fillStyle = '#9ad873'; c.fillRect(0, 0, w, h);
  const zone = (x, y, R, cols) => { for (let q = 0; q < 3; q++) { c.beginPath(); const R2 = R * (1 - q * 0.17); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, d = 1 + 0.07 * Math.sin(a * 4 + x) + 0.05 * Math.sin(a * 7 + y); c.lineTo(w * x + Math.cos(a) * R2 * d * 1.45, h * y + Math.sin(a) * R2 * d); } c.closePath(); c.fillStyle = cols[q]; c.fill(); } };
  const Z = h * 0.25; zone(0.16, 0.82, Z * 1.2, ['#f7e3a8', '#ffeec2', '#fff6da']); zone(0.24, 0.36, Z * 1.15, ['#6fbf5c', '#58ab50', '#4c9c4a']); zone(0.48, 0.1, Z * 1.1, ['#8a86d8', '#6c69c4', '#5653ae']); zone(0.74, 0.86, Z * 1.25, ['#f3bd77', '#eaa85f', '#e09a50']); zone(0.85, 0.3, Z * 1.15, ['#dceafb', '#eef6ff', '#ffffff']); zone(0.51, 0.55, Z * 0.72, ['#c98a62', '#b9764f', '#a96a48']);
  const put = (n, x, y, sx, sy, f) => { for (let i = 0; i < n; i++) f(w * (x + (r() - 0.5) * sx), h * (y + (r() - 0.5) * sy), h * (0.055 + r() * 0.025)); };
  const L = (X, Y, z, col, li) => { c.beginPath(); for (let i = 0; i < 3; i++) { const q = z * (0.5 - i * 0.12), Q = Y - z * (0.12 + i * 0.3); c.moveTo(X - q, Q); c.lineTo(X, Q - z * 0.5); c.lineTo(X + q, Q); c.closePath(); } c.fillStyle = col; c.fill(); c.strokeStyle = li; c.lineWidth = 1.3; c.stroke(); };
  put(26, 0.25, 0.36, 0.2, 0.36, (X, Y, z) => L(X, Y, z, '#3f9a4c', '#1f5f30')); put(13, 0.47, 0.12, 0.2, 0.13, (X, Y, z) => L(X, Y, z, '#4c4aa3', '#2a2870')); put(16, 0.85, 0.31, 0.15, 0.3, (X, Y, z) => L(X, Y, z, '#a7cbd6', '#5f8aa3'));
  put(11, 0.7, 0.8, 0.28, 0.17, (X, Y, z) => { c.strokeStyle = '#4a8a48'; c.lineWidth = z * 0.24; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y - z); c.moveTo(X, Y - z * 0.4); c.lineTo(X + z * 0.32, Y - z * 0.45); c.lineTo(X + z * 0.32, Y - z * 0.72); c.stroke(); });
  put(9, 0.17, 0.8, 0.19, 0.17, (X, Y, z) => { c.strokeStyle = '#9a6a3c'; c.lineWidth = z * 0.1; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 2, Y - z * 0.6, X + z * 0.2, Y - z); c.stroke(); for (let q = 0; q < 5; q++) { const a = -2.8 + q * 0.62; c.beginPath(); c.ellipse(X + z * 0.2 + Math.cos(a) * z * 0.27, Y - z + Math.sin(a) * z * 0.14, z * 0.3, z * 0.09, a * 0.55 + 0.8, 0, TAU); c.fillStyle = '#39a95f'; c.fill(); } });
  c.restore();
  // まんなかの火山
  c.beginPath(); c.moveTo(w * 0.4, h * 0.52); c.quadraticCurveTo(w * 0.47, h * 0.36, w * 0.485, h * 0.3); c.quadraticCurveTo(w * 0.51, h * 0.315, w * 0.535, h * 0.3); c.quadraticCurveTo(w * 0.55, h * 0.38, w * 0.62, h * 0.52); c.closePath(); const m = c.createLinearGradient(0, h * 0.3, 0, h * 0.52); m.addColorStop(0, '#5a2a34'); m.addColorStop(1, '#96503f'); c.fillStyle = m; c.fill(); c.strokeStyle = '#4c2226'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.moveTo(w * 0.488, h * 0.302); c.quadraticCurveTo(w * 0.51, h * 0.335, w * 0.532, h * 0.302); c.quadraticCurveTo(w * 0.543, h * 0.35, w * 0.538, h * 0.385); c.quadraticCurveTo(w * 0.531, h * 0.4, w * 0.528, h * 0.36); c.quadraticCurveTo(w * 0.52, h * 0.35, w * 0.517, h * 0.42); c.quadraticCurveTo(w * 0.51, h * 0.45, w * 0.507, h * 0.38); c.quadraticCurveTo(w * 0.5, h * 0.35, w * 0.494, h * 0.365); c.closePath(); c.fillStyle = '#ff9a3c'; c.fill();
  // 道
  c.setLineDash([3, 11]); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); SPOTS.forEach(([x, y], i) => { const X = w * x, Y = h * y + h * 0.03; if (!i) c.moveTo(X, Y); else { const [a, b] = SPOTS[i - 1]; c.quadraticCurveTo(w * (a + x) / 2 + 24, h * (b + y) / 2 - 18, X, Y); } }); c.stroke(); c.setLineDash([]);
  SPOTS.forEach(([x, y], i) => basin(c, { x: w * x, y: h * y, rx: w * 0.068, ry: h * 0.04, drop: h * 0.03 }, PAL[i], i * 9 + 3));
}
export function drawMap(c, w, h, t, st, dpr) {
  if (isleKey !== `${w}x${h}`) { paintIsle(w, h, dpr); isleKey = `${w}x${h}`; } c.drawImage(isle, 0, 0, w, h); const hits = [], px = Math.max(12, h * 0.026);
  const p = blob(); for (let i = 0; i < 5; i++) { const X = ((t * 8 + i * w * 0.27) % (w * 1.3)) - w * 0.15, Y = h * (0.05 + i * 0.2), R = h * 0.13; c.globalAlpha = 0.55; for (const [a, b, k] of [[-0.7, 0.1, 0.7], [0, 0, 1], [0.75, 0.12, 0.75]]) c.drawImage(p, X + a * R - R * k, Y + b * R - R * k * 0.6, R * 2 * k, R * 1.2 * k); c.globalAlpha = 1; }
  SPOTS.forEach(([x, y], i) => {
    const X = w * x, Y = h * y, b = { x: X, y: Y, rx: w * 0.068, ry: h * 0.04 }, openIt = i <= st.open, hot = st.hover === i, rec = st.best[i]; steam(c, b, t + i, openIt ? 0.7 : 1, openIt ? 5 : 9, openIt ? 1 : 0.5);
    if (openIt) { const f = st.boss[i], r = Math.min(h * 0.03, (w * 0.17) / lengthOf(f.rings.length)); monster(c, f.rings.slice(0, 3), { ...f.look, acc: BOSS_ACC[i] }, X - r * 1.2 * 1.2, Y - r * 0.55, r, { t: t * 0.7, sleepy: !rec && !hot, nums: false, bob: hot ? 2 : 1 });
      const nm = PLACES[i].name, W = px * (nm.length + 1.4), Y2 = Y + h * 0.085; c.beginPath(); c.roundRect(X - W / 2, Y2 - px * 0.9, W, px * 1.8, 4); c.fillStyle = hot ? '#fff3b0' : '#fffdf6'; c.fill(); c.strokeStyle = '#6b4a2e'; c.lineWidth = 2; c.stroke(); text(c, nm, X, Y2, px, '#4b3a2c');
      for (let q = 0; q < 3; q++) { c.beginPath(); star(X + (q - 1) * px * 1.35, Y2 + px * 1.75, px * 0.62)(c); c.closePath(); c.fillStyle = rec && q < rec.stars ? '#ffcf3f' : '#ffffffaa'; c.fill(); c.strokeStyle = '#7a4d12'; c.lineWidth = 1.5; c.stroke(); }
      if (i === st.open && !rec) { const Y3 = Y - h * 0.105 - Math.abs(Math.sin(t * 3)) * 8; c.beginPath(); c.moveTo(X, Y3 + 14); c.lineTo(X - 13, Y3 - 6); c.lineTo(X + 13, Y3 - 6); c.closePath(); c.fillStyle = '#ff5640'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); }
      hits.push({ act: 'place', i, x: X - w * 0.075, y: Y - h * 0.09, w: w * 0.15, h: h * 0.26, name: `場所:${i}` });
    } else { for (let q = 0; q < 3; q++) { const R = h * (0.1 + q * 0.012); c.globalAlpha = 0.85; c.drawImage(p, X + (q - 1) * w * 0.03 - R, Y - R * 0.9 + Math.sin(t + q) * 4, R * 2, R * 1.5); c.globalAlpha = 1; } text(c, '湯けむりの むこう', X, Y + h * 0.005, px * 0.9, '#5a7a8a', { line: '#fff' }); }
  });
  return hits;
}

// ---- 家系図 ----
export function drawTree(c, w, h, s, id, lookAt, t, u) {
  const rows = [[id]]; for (let d = 0; d < 4; d++) rows.push(rows[d].flatMap((q) => (q && s.all[q].p ? s.all[q].p : [null, null])));
  const Y = [0.7, 0.475, 0.325, 0.215, 0.135].map((k) => h * k), R = [h * 0.052, h * 0.026, h * 0.0165, h * 0.0095, h * 0.006], x = (d, i) => w * 0.5 + ((i + 0.5) / 2 ** d - 0.5) * w * (d === 1 ? 0.78 : 0.94);
  for (let d = 4; d >= 1; d--) { const a = clamp(u * 2.4 - (4 - d) * 0.5); c.globalAlpha = a; rows[d].forEach((q, i) => { if (!q) return; const X = x(d, i), P = x(d - 1, i >> 1); c.strokeStyle = '#d99a5a'; c.lineWidth = Math.max(1.5, 6 - d); c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y[d]); c.bezierCurveTo(X, (Y[d] + Y[d - 1]) / 2, P, (Y[d] + Y[d - 1]) / 2, P, Y[d - 1] - R[d - 1]); c.stroke(); }); }
  for (let d = 4; d >= 0; d--) { const a = clamp(u * 2.4 - (4 - d) * 0.5); c.globalAlpha = a; rows[d].forEach((q, i) => { if (!q) return; const m = s.all[q], len = lengthOf(m.r.length), r = Math.min(R[d], (w * (d ? 0.92 / 2 ** d : 0.55)) / len), l = lookAt(q); monster(c, m.r, { ...l, acc: d ? 'none' : 'towel' }, x(d, i) - (len / 2 - 1.45) * r, Y[d], r, { t: t + i, nums: d < 2, bob: d ? 0.6 : 1.4 }); }); }
  c.globalAlpha = 1;
}
export function ancestors(s, id, seen = new Set()) { const m = s.all[id]; for (const q of m?.p ?? []) if (!seen.has(q)) { seen.add(q); ancestors(s, q, seen); } return seen.size; }
