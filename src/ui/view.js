// 遊ぶ画面の置き場所と絵。心臓部の state と、画面だけの状態（ui）から、毎フレーム描く。
import { PLACES } from '../core/places.js';
import { POOLS, bonusOf, breed, fits, kindOf, ring as ringOf, stairs, sumOf, valueOf, KINDS } from '../core/rules.js';
import { GUESTS, duel, leaving, poolsOpen } from '../core/game.js';
import { ACCS, BOSS_ACC, COL, GUARD_ACC, NUM, coat, digits, lengthOf, lookOf, monster, spot, star } from './look.js';
import { PAL, paint, shimmer, soak, steam } from './scenery.js';
import { man } from './format.js';

const TAU = Math.PI * 2;
export const FONT = '"Meiryo","Hiragino Sans","Noto Sans JP",sans-serif';

// 置き場所：左が番人の山、右が手持ちの湯。どちらも、頭が真ん中を向く
export function layout(w, h, foes) {
  const low = h < 450, r = Math.min((w * 0.236) / 14.6, h * 0.0335), fr = Math.min((w * 0.225) / 13.2, h * 0.031), br = Math.min((w * 0.4) / 14.9, h * 0.045);
  const rows = Math.ceil(foes / 2), y0 = rows > 2 ? 0.42 : 0.47, dy = rows > 2 ? 0.163 : 0.21, L = { w, h, low, r, fr, br, foes: [] };
  L.boss = { x: w * 0.235, y: h * 0.215, rx: w * 0.195, ry: h * 0.058, drop: h * 0.045 };
  for (let i = 0; i < foes; i++) { const q = i % 2, z = Math.floor(i / 2); L.foes.push({ x: w * (q ? 0.357 : 0.122), y: h * (y0 + dy * (rows - 1 - z) + (q ? 0 : 0.028)), rx: w * 0.108, ry: h * 0.046, drop: h * 0.032 }); }
  L.maru = { x: w * 0.25, y: h * 0.905, rx: w * 0.2, ry: h * 0.052, drop: h * 0.03 };
  L.deck = { x: w * 0.5, y: h * 0.24, w: w * 0.485, h: h * 0.034 };
  L.bath = { x: w * 0.745, y: h * 0.65, rx: w * 0.245, ry: h * 0.27, drop: h * 0.04 }; // 台と湯の間（0.283〜0.366）は、手ぬぐいとお盆の帯。選んだコブのすぐ近くで生めるように
  L.own = []; for (let i = 0; i < 8; i++) L.own.push({ x: w * (i % 2 ? 0.755 : 0.518) + r * 1.5, y: h * (0.444 + Math.floor(i / 2) * 0.13) });
  L.guests = []; for (let i = 0; i < GUESTS; i++) L.guests.push({ x: w * (0.512 + i * 0.145) + r * 1.5, y: h * 0.24 - r * 0.85 });
  L.next = { x: w * 0.962, y: h * 0.24 - r * 0.6 };
  L.rOf = (n) => Math.min(r, (w * 0.236) / lengthOf(n)); // 長い子は小さく描いて、となりの列にかからないようにする
  return L;
}
const text = (c, t, x, y, px, col, { a = 'center', w = 700, line = null, lw = 0.22, f = FONT } = {}) => { c.font = `${w} ${px}px ${f}`; c.textAlign = a; c.textBaseline = 'middle'; if (line) { c.strokeStyle = line; c.lineWidth = px * lw; c.lineJoin = 'round'; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); };
export { text };
const ease = (x) => 1 - (1 - x) ** 3;

// 湯の力の印（文字を読まなくても分かる小さな絵）
export function poolIcon(c, id, x, y, r, t = 0) {
  const dot = (X, Y, q, k, n = null) => { c.beginPath(); c.arc(X, Y, q, 0, TAU); c.fillStyle = COL[k].base; c.fill(); c.strokeStyle = COL[k].line; c.lineWidth = Math.max(1, q * 0.18); c.stroke(); if (n) digits(c, n, X, Y + q * 0.08, q * 0.95, COL[k].line); };
  const plus = (X, Y, s, ch = '＋') => text(c, ch, X, Y, s, '#fff', { line: '#3b4a5a', lw: 0.3 });
  if (id === 'maru') { c.strokeStyle = '#fff'; c.lineWidth = r * 0.16; c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.stroke(); }
  if (id === 'soroi') { dot(x - r * 0.62, y, r * 0.5, 0, '8'); dot(x + r * 0.62, y, r * 0.5, 2, '8'); plus(x, y, r * 0.8, '='); }
  if (id === 'kagami') { for (const d of [-1, 1]) { dot(x + d * r * 0.95, y, r * 0.36, 0); dot(x + d * r * 0.42, y, r * 0.36, 2); } c.strokeStyle = '#fff'; c.lineWidth = r * 0.16; c.beginPath(); c.moveTo(x, y - r * 0.85); c.lineTo(x, y + r * 0.85); c.stroke(); }
  if (id === 'atsu') { dot(x - r * 0.15, y + r * 0.1, r * 0.55, 2); plus(x + r * 0.55, y - r * 0.45, r * 0.75, '↑'); }
  if (id === 'niji') { [2, 1, 0, 2].forEach((k, i) => { const u = (i - 1.5) / 1.5; dot(x + u * r * 0.95, y - (1 - u * u) * r * 0.4 + r * 0.2, r * 0.36, k); }); }
  if (id === 'toka') { dot(x - r * 0.5, y - r * 0.05, r * 0.46, 0); dot(x + r * 0.5, y - r * 0.05, r * 0.46, 2); for (const [d, k] of [[-1.15, 1], [0, 2], [1.15, 0]]) { const u = (t * 0.5 + d * 0.4 + 2) % 1; c.save(); c.globalAlpha *= 1 - u; dot(x + d * r, y + r * (0.25 + u * 0.6), r * 0.2, k); c.restore(); } }
  if (id === 'fukure') { for (const d of [-0.75, 0, 0.75]) { dot(x + d * r, y + r * 0.2, r * 0.32, 1); plus(x + d * r, y - r * 0.42, r * 0.55, '↑'); } }
}
export const flower = (c, x, y, r) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.42, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#d88aa8'; c.lineWidth = r * 0.1; c.stroke(); } c.beginPath(); c.arc(x, y, r * 0.36, 0, TAU); c.fillStyle = '#ffd45c'; c.fill(); c.stroke(); };

export function makeView(cv) {
  const back = document.createElement('canvas'); let backKey = '';
  const V = { L: null, hits: [], pal: PAL[0], looks: new Map(), lookKey: '' };
  const look = (s, id) => { const key = `${s.place}/${s.seed}`; if (V.lookKey !== key) { V.lookKey = key; V.looks = new Map(); } return lookOf(s.all, id, s.seed, V.looks); };
  V.look = look;
  V.foeLook = (s, i) => { const f = s.foes[i], l = look(s, f.id); return { ...l, acc: f.boss ? BOSS_ACC[s.place] : GUARD_ACC[(i * 3 + s.seed) % GUARD_ACC.length], eye: f.boss ? l.eye : [5, 2, 5, 0, 3, 5][i % 6] }; };
  V.ground = (c, w, h, place, foes) => {
    V.L = layout(w, h, foes); V.pal = PAL[place]; const k = cv.width / w, key = `${w}x${h}@${k}/${place}/${foes}`;
    if (backKey !== key) { back.width = cv.width; back.height = cv.height; const b = back.getContext('2d'); b.setTransform(k, 0, 0, k, 0, 0); paint(b, w, h, place, V.L); backKey = key; }
    c.drawImage(back, 0, 0, w, h);
  };
  const plate = (c, x, y, t, px, { bg = '#fffdf6', ink = '#4b3a2c', bd = '#a5815a', pad = 0.55, icon = null } = {}) => { c.font = `700 ${px}px ${NUM},${FONT}`; const tw = c.measureText(t).width + (icon ? px * 1.3 : 0), w2 = tw + px * pad * 2, h2 = px * 1.5; c.beginPath(); c.roundRect(x - w2 / 2, y - h2 / 2, w2, h2, px * 0.3); c.fillStyle = bg; c.fill(); c.strokeStyle = bd; c.lineWidth = 1.5; c.stroke(); text(c, t, x + (icon ? px * 0.6 : 0), y + px * 0.05, px, ink, { f: `${NUM},${FONT}` }); icon?.(x - tw / 2 + px * 0.45, y); return { w: w2, h: h2 }; };
  V.plate = plate;
  // 力の合計。こぶしの印と数
  const force = (c, x, y, px, n, o = {}) => plate(c, x, y, man(n), px, { ...o, icon: (X, Y) => { c.beginPath(); c.roundRect(X - px * 0.42, Y - px * 0.32, px * 0.84, px * 0.68, px * 0.2); c.fillStyle = '#ffb45c'; c.fill(); c.strokeStyle = '#8a4b1c'; c.lineWidth = 1.3; c.stroke(); for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(X - px * 0.42 + i * px * 0.21, Y - px * 0.32); c.lineTo(X - px * 0.42 + i * px * 0.21, Y); c.stroke(); } } });
  V.force = force;

  V.play = (c, w, h, s, ui, t) => {
    const n = s.foes.length - 1; V.ground(c, w, h, s.place, n); const L = V.L, p = V.pal; V.hits = []; const hit = (o) => V.hits.push(o), tops = [], flush = () => tops.splice(0).forEach((f) => f()); // 数と名札は、となりの子の耳に隠れないよう、後からまとめて描く
    const px = Math.max(11, h * 0.021), sel = ui.sel, busy = !!ui.anim, two = sel.a && sel.b;
    for (const b of [L.boss, ...L.foes, L.maru, L.bath]) shimmer(c, b, t, p);
    const A = sel.a && s.all[sel.a.id].r, B = sel.b && s.all[sel.b.id].r;
    // ---- 番人と、あいた湯 ----
    const pool = (id, b, foeLabel) => {
      const cool = s.cool[id], on = cool === 0, r = L.fr;
      if (on) steam(c, b, t, 0.55, 5); else { c.save(); c.globalAlpha = 0.45; c.beginPath(); c.ellipse(b.x, b.y + b.ry * 0.1, b.rx * 0.93, b.ry * 0.88, 0, 0, TAU); c.fillStyle = p.stone[2]; c.fill(); c.restore(); }
      hit({ act: on ? 'pool' : 'cold', id, x: b.x - b.rx, y: b.y - Math.max(b.ry, r * 1.9), w: b.rx * 2, h: Math.max(b.ry, r * 1.9) + b.ry + b.drop, name: `湯:${id}` });
      if (two && on) {
        const kids = breed(A, sel.a.i, B, sel.b.j, id), k = kids[0], hot = ui.hover?.act === 'pool' && ui.hover.id === id, kr = Math.min(r, (b.rx * 1.98) / lengthOf(k.rings.length)), x0 = b.x - (lengthOf(k.rings.length) / 2 - 1.45) * kr;
        const la = look(s, sel.a.id), lb = look(s, sel.b.id), g = { eye: la.eye, mouth: lb.mouth, pat: lb.pat, acc: 'none', ph: 0 };
        c.save(); c.shadowColor = '#ffffff'; c.shadowBlur = hot ? 26 : 14; monster(c, k.rings, g, x0, b.y - kr * 0.55, kr, { t, bob: hot ? 1.6 : 0.6 }); c.restore();
        if (kids.length > 1) monster(c, kids[1].rings, g, x0 + b.rx * 0.12, b.y - kr * 1.9, kr * 0.62, { t: t + 1, nums: false });
        soak(c, x0 - kr * 1.1, x0 + kr * (lengthOf(k.rings.length) - 1.6), b.y + kr * 0.12, kr, p, t);
        tops.push(() => { const y = b.y + b.ry + px * 0.35, wins = winsOf(s, kids, V.cache), better = sumOf(k.rings) > Math.max(sumOf(A), sumOf(B)); let x = b.x - b.rx * 0.5;
        x += force(c, x, y, px * 1.05, sumOf(k.rings), { bd: hot ? '#e2503c' : undefined }).w / 2 + px * 0.6; if (better) { rise(c, x + px * 0.15, y, px * 0.62); x += px * 1.15; }
        if (k.chain) { const z = `${k.chain}チェイン${k.chain > 1 ? ` +${bonusOf(k.chain)}段` : ''}`; c.font = `700 ${px}px ${NUM},${FONT}`; const W = c.measureText(z).width + px * 1.1; plate(c, x + W / 2, y, z, px, { bg: k.chain > 1 ? '#ffd0e6' : '#ffe07a', bd: k.chain > 1 ? '#c2307a' : '#b97a1c' }); x += W + px * 0.5; }
        if (wins.length) plate(c, x + px * 2.3, y, '勝てる', px, { bg: '#e2503c', ink: '#fff', bd: '#8a2418', icon: (X, Y) => flag(c, X, Y, px * 0.5) }); else if (wins.long) plate(c, x + px * 3.2, y, wins.long.over ? `${wins.long.over}コブ長い` : '先頭がちがう', px, { bg: '#fff', ink: '#a02c1c', bd: '#a02c1c', icon: (X, Y) => stool(c, X, Y, px * 0.6, { bad: true }) }); });
      } else {
        const q = L.low ? 0.8 : 1; poolIcon(c, id, b.x - b.rx * 0.62, b.y - b.ry * 0.05, b.ry * 0.62, t);
        text(c, POOLS[id].name, b.x - b.rx * 0.34, b.y - b.ry * (L.low && on ? 0 : 0.3), px * (L.low ? 1.05 : 1.25), '#fff', { a: 'left', line: '#1f5d74' });
        const z = on ? POOLS[id].tell2 : `あと${cool}日で あたたまる`; if (!L.low || !on) text(c, z, b.x - b.rx * 0.34, b.y + b.ry * 0.36, Math.min(px * 0.98 * q, (b.rx * 1.2) / z.length), '#fff', { a: 'left', line: '#1f5d74' });
        if (!on && s.flowers > 0) { const X = b.x + b.rx * 0.78, Y = b.y - b.ry * 0.9 - Math.abs(Math.sin(t * 2)) * 3; flower(c, X, Y, px * 0.85); if (!L.low) text(c, 'あたためる', X, Y + px * 1.45, px * 0.95, '#fff', { line: '#9a3f63' }); }
      }
    };
    const seen = !two ? [] : (ui.hover?.act === 'pool' ? [ui.hover.id] : poolsOpen(s)).map((id) => winsOf(s, breed(A, sel.a.i, B, sel.b.j, id), V.cache)), open = seen.flat(), long = seen.map((v) => v.long).filter(Boolean);
    const guard = (i, b, r) => {
      const f = s.foes[i], l = V.foeLook(s, i), len = lengthOf(f.rings.length), x0 = b.x + (len / 2 - 1.45) * r, y = b.y - r * 0.45, can = ui.can?.[i]?.r.win;
      steam(c, b, t + i, 0.3, 3); const hot = ui.hover?.act === 'foe' && ui.hover.i === i;
      monster(c, f.rings, l, x0, y, r, { flip: true, t: f.boss ? t * 0.5 : t, bob: hot ? 1.8 : 1, sleepy: f.boss && !can });
      soak(c, x0 - r * (len - 1.6), x0 + r * 1.1, y + r * 0.62, r, p, t);
      hit({ act: 'foe', i, x: b.x - b.rx, y: y - r * 2.1, w: b.rx * 2, h: r * 2.1 + b.ry * 2 + b.drop * 0.4, name: f.boss ? 'ぬし' : `番人${i + 1}` });
      const Y = b.y + b.ry + px * 0.35, q = f.boss ? 1.25 : 1; force(c, b.x + b.rx * (f.boss ? 0.36 : 0.42), Y, px * 1.05 * q, sumOf(f.rings));
      if (f.boss) { if (f.cushion !== undefined) { const X = b.x - b.rx * 0.36; plate(c, X, Y, 'が先頭の子', px * 1.05, { bg: '#fffdf0', bd: COL[f.cushion].dark, ink: '#4b3a2c', icon: (q, z) => { cushion(c, q, z + px * 0.55, px * 0.9, f.cushion); coat(c, ringOf(f.cushion, 3), q, z - px * 0.12, px * 0.72); } }); } text(c, `ぬし`, b.x + b.rx * 0.13, Y, px * 1.35, '#fff', { line: p.ink, a: 'right' }); if (!can) for (let k = 0; k < 3; k++) { const u = (t * 0.35 + k / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI); text(c, 'Z', x0 + r * (1.5 + u * 1.6), y - r * (1.4 + u * 1.6), r * (0.5 + u * 0.5), '#fff', { line: p.ink }); c.globalAlpha = 1; } } else if (f.pool) { const X = b.x - b.rx * 0.52; plate(c, X, Y, POOLS[f.pool].name, px * 0.95, { bg: '#e2fbfa', bd: '#3a9fae', ink: '#1d5f70' }); } else { const X = b.x - b.rx * 0.5; plate(c, X, Y, '湯の花', px * 0.95, { bg: '#fff0f6', bd: '#d88aa8', ink: '#8a3a5c' }); }
      if (f.seat) { const R = r * (f.boss ? 0.4 : 0.42), tooLong = !can && !open.includes(i) && long.find((q) => q.i === i); for (let k = 0; k < f.seat; k++) stool(c, b.x + (k - (f.seat - 1) / 2) * R * 2.1, b.y + b.ry * 0.62, R, { bad: !!tooLong?.over, pad: k ? undefined : f.cushion }); if (tooLong) text(c, tooLong.over ? `あと${tooLong.over}コブ 短ければ勝てる` : `先頭が${KINDS[f.cushion].name}なら 勝てる`, b.x, b.y - b.ry * (f.boss ? 1.55 : 2.2), px * 1.05, '#fff', { line: '#a02c1c' }); }
      if (can || open.includes(i)) { const X = b.x + b.rx * 0.9, y2 = y - r * 1.3 - Math.abs(Math.sin(t * 3.2)) * r * 0.35; flag(c, X, y2, r * 0.75); tops.push(() => text(c, can ? '勝てる' : 'この子なら', Math.min(X + px * (can ? 1.2 : 2.4), w * 0.462), y2 - r * 1.3, px * 1.05, '#fff', { line: '#a02c1c' })); }
    };
    [n, ...L.foes.map((_, i) => i)].forEach((i) => { const b = i === n ? L.boss : L.foes[i], f = s.foes[i]; if (!f.out) guard(i, b, i === n ? L.br : L.fr); else if (f.pool) pool(f.pool, b); else if (i !== n) { steam(c, b, t, 0.25, 2); for (let k = 0; k < 3; k++) flower(c, b.x + (k - 1) * b.rx * 0.4, b.y + Math.sin(t + k * 2) * 3, L.fr * 0.45); } });
    pool('maru', L.maru); flush();
    // ---- 入口の客と、手持ち ----
    const offs = leaving(s, two && ui.hover?.act === 'pool' && ui.hover.id === 'kagami' ? 2 : 1); // 旅に出る子（かがみ湯は2匹生まれるので、2匹）
    const lost = two ? Math.min(B.length - 1 - sel.b.j, breed(A, sel.a.i, B, sel.b.j, ui.hover?.act === 'pool' ? ui.hover.id : 'maru')[0].lost.length) : 0; // 7つをこえて、こぼれるコブ
    const pick = (id, x, y, r0, where) => {
      const m = s.all[id], r = where === 'own' ? L.rOf(m.r.length) : r0, l = look(s, id), isA = sel.a?.id === id, isB = sel.b?.id === id, len = lengthOf(m.r.length);
      if (ui.hide?.has(id)) return;
      const hop = ui.hop?.get(id) ?? 0; monster(c, m.r, where === 'own' ? { ...l, acc: 'towel' } : { ...l, acc: 'none' }, x, y - hop, r, { t, alpha: isA ? (i) => (i <= sel.a.i ? 1 : 0.32) : isB ? (i) => (i >= sel.b.j && i < m.r.length - lost ? 1 : 0.32) : null });
      if (isB && lost) for (let k = 0; k < lost; k++) { const X = spot(m.r.length - 1 - k, x, r, false), z = r * 0.5; c.lineCap = 'round'; for (const [lw, col] of [[r * 0.42, '#fff'], [r * 0.24, '#d0402c']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(X - z, y - z); c.lineTo(X + z, y + z); c.moveTo(X + z, y - z); c.lineTo(X - z, y + z); c.stroke(); } }
      if (where === 'own') soak(c, x - r * 1.1, x + r * (len - 1.6), y + r * 0.62, r, p, t);
      // 階段の印：小さい端（丸）から大きい方へ、金の矢印。丸のコブに同じコブをつなぐと、続けて合体する
      if (!busy && !two) for (const q of stairs(m.r)) { const Y = y + r * 0.86, a = spot(q.tip, x, r, false), b = spot(q.top, x, r, false), d = Math.sign(b - a), z = r * 0.3; for (const [lw, col] of [[r * 0.36, '#5a3208'], [r * 0.17, '#ffd23f']]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(a, Y); c.lineTo(b, Y); c.moveTo(b - d * z, Y - z * 0.8); c.lineTo(b, Y); c.lineTo(b - d * z, Y + z * 0.8); c.stroke(); c.beginPath(); c.arc(a, Y, lw * 0.95, 0, TAU); c.fill(); }
        if (q.n > 1 && ((isA && !sel.b && sel.a.i === q.tip) || (ui.hover?.act === 'ring' && ui.hover.id === id && ui.hover.i === q.tip && !sel.a))) tops.push(() => text(c, `ここに 同じコブで ${q.n}チェイン`, (a + b) / 2, y - r * 2.9, px * 1.05, '#ffe066', { line: '#8a3a1c' })); }
      m.r.forEach((q, i) => {
        const X = spot(i, x, r, false), here = (isA && sel.a.i === i) || (isB && sel.b.j === i), drag = ui.drag && ui.drag.id === id && ui.drag.i === i;
        const same = sel.a && !sel.b && !isA && fits(A[sel.a.i], q), even = !same && sel.a && !sel.b && !isA && s.cool.soroi === 0 && fits(A[sel.a.i], q, 'soroi'), hov = ui.hover?.act === 'ring' && ui.hover.id === id && ui.hover.i === i;
        if (here || drag) { c.strokeStyle = '#fff'; c.lineWidth = r * 0.34; c.beginPath(); c.arc(X, y, r * 1.12, 0, TAU); c.stroke(); c.strokeStyle = '#e2503c'; c.lineWidth = r * 0.2; c.stroke(); } else if (same) { const z = 1.12 + 0.1 * Math.sin(t * 6); c.strokeStyle = '#fffbe0'; c.lineWidth = r * 0.34; c.beginPath(); c.arc(X, y, r * z, 0, TAU); c.stroke(); c.strokeStyle = '#ffb300'; c.lineWidth = r * 0.2; c.stroke(); } else if (even) { c.strokeStyle = '#fff'; c.lineWidth = r * 0.3; c.beginPath(); c.arc(X, y, r * 1.12, 0, TAU); c.stroke(); c.setLineDash([r * 0.34, r * 0.24]); c.strokeStyle = '#1f9fc0'; c.lineWidth = r * 0.17; c.stroke(); c.setLineDash([]); } else if (hov && !busy) { c.strokeStyle = '#ffffffdd'; c.lineWidth = r * 0.16; c.beginPath(); c.arc(X, y, r * 1.1, 0, TAU); c.stroke(); }
        if (!sel.a && !busy && ui.pairs?.has(`${id}/${i}`)) { const link = ui.pairs.chain?.has(`${id}/${i}`), u = Math.sin(t * 2.4 + X * 0.05); c.globalAlpha = link ? 0.85 + 0.15 * u : 0.55 + 0.45 * u; c.fillStyle = link ? '#ff8ac4' : '#fff'; const q2 = r * (link ? 0.36 : 0.24) * (0.8 + 0.3 * u), X2 = X + r * 0.62, Y2 = y - r * 0.6; c.beginPath(); c.moveTo(X2, Y2 - q2 * 1.8); c.quadraticCurveTo(X2, Y2, X2 + q2 * 1.8, Y2); c.quadraticCurveTo(X2, Y2, X2, Y2 + q2 * 1.8); c.quadraticCurveTo(X2, Y2, X2 - q2 * 1.8, Y2); c.quadraticCurveTo(X2, Y2, X2, Y2 - q2 * 1.8); c.fill(); c.strokeStyle = link ? '#fff' : '#ffb300'; c.lineWidth = link ? 1.6 : 1; c.stroke(); c.globalAlpha = 1; }
        hit({ act: 'ring', id, i, x: X - r * 0.8, y: y - r * 1.5, w: r * 1.6, h: r * 2.6, name: `コブ:${id}/${i}` });
      });
      hit({ act: 'head', id, x: x - r * 1.3, y: y - r * 1.4, w: r * 2.3, h: r * 2.4, name: `頭:${id}` });
      if (where === 'own') tops.push(() => force(c, x + r * 0.1, y + r * 1.62, px, sumOf(m.r)));
      if (isA || isB) tops.push(() => { const z = isA ? 'あたまがわ' : 'しっぽがわ', X = isA ? x + r * (0.85 + sel.a.i * 0.8) : x + r * (1.72 + ((sel.b.j + m.r.length - 1) / 2) * 1.6); text(c, z, X, y - r * 2.15, px * 1.05, '#fff', { line: isA ? '#c23a28' : '#2b6fb3' }); });
      if (where === 'own' && offs.includes(id)) { const X = x + r * (len - 1.35), Y = y - r * 0.6; c.save(); c.translate(X, Y); c.rotate(Math.sin(t * 2) * 0.08); c.beginPath(); c.roundRect(-r * 0.62, -r * 0.5, r * 1.24, r * 1.15, r * 0.25); c.fillStyle = '#d98b45'; c.fill(); c.strokeStyle = '#6a3b16'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(0, -r * 0.5, r * 0.3, Math.PI, 0); c.stroke(); c.fillStyle = '#ffe2b0'; c.fillRect(-r * 0.35, r * 0.05, r * 0.7, r * 0.3); c.restore(); text(c, '旅じたく', X - r * 0.2, Y + r * 1.2, px * 0.95, '#fff', { line: '#6a3b16' }); hit({ act: 'pack', id, x: X - r * 0.8, y: Y - r, w: r * 1.6, h: r * 2.4, name: '旅じたく' }); }
    };
    s.guests.forEach((id, i) => pick(id, L.guests[i].x, L.guests[i].y, L.r, 'guest'));
    if (!s.late) { const m = s.all[s.next], q = L.r * 0.62, cx = L.next.x; c.save(); c.globalAlpha = 0.85; c.beginPath(); c.rect(0, 0, w * 0.985, h); c.clip(); monster(c, m.r, { ...look(s, s.next), acc: 'none' }, cx - q * 0.6, L.next.y, q, { t }); c.restore(); text(c, 'つぎの客', w * 0.957, L.deck.y + L.deck.h * 0.55, px * 0.95, '#fff', { line: p.ink }); }
    text(c, '入口の客', L.deck.x + px * 0.8, L.deck.y + L.deck.h * 0.55, px * 0.95, '#fff', { a: 'left', line: p.ink });
    s.bath.forEach((id, i) => { const o = ui.spots?.get(id) ?? L.own[i]; if (o) pick(id, o.x, o.y, L.r, 'own'); }); flush();
    // ---- つないだ線 ----
    const at = (q, k) => { const g = s.guests.indexOf(q.id), o = g >= 0 ? L.guests[g] : L.own[s.bath.indexOf(q.id)]; return o && { x: spot(q[k], o.x, g >= 0 ? L.r : L.rOf(s.all[q.id].r.length), false), y: o.y }; };
    const rope = (a, b) => { const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 26 - Math.abs(a.x - b.x) * 0.08; for (const [lw, col] of [[7, '#fff'], [3.5, '#e2503c']]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.setLineDash(col === '#fff' ? [] : [9, 7]); c.lineDashOffset = -t * 26; c.beginPath(); c.moveTo(a.x, a.y - L.r * 1.05); c.quadraticCurveTo(mx, my, b.x, b.y - L.r * 1.05); c.stroke(); } c.setLineDash([]); };
    if (two && !busy) { const a = at(sel.a, 'i'), b = at(sel.b, 'j'); if (a && b) rope(a, b); }
    if (ui.drag?.moved && ui.drag.to) { const a = at(ui.drag, 'i'); if (a) rope(a, { x: ui.drag.to.x, y: ui.drag.to.y + L.r }); }
    if (two && !busy && ui.tray) tray(c, s, ui, A, B, t, hit);
    if (ui.leaving) { const q = ui.leaving, m = s.all[q.id], z = Math.min(1, q.t / 1.5); if (m) { c.save(); c.globalAlpha = 1 - z ** 3; const X = q.x + z * w * 0.22, Y = q.y - Math.abs(Math.sin(q.t * 9)) * L.r * 0.7 - z * h * 0.05; monster(c, m.r, { ...look(s, q.id), acc: 'none' }, X, Y, L.rOf(m.r.length), { t: t * 2, nums: false }); text(c, 'いってきます', X + L.r * 2, Y - L.r * 2.4, px * 1.1, '#fff', { line: '#6a3b16' }); c.restore(); } }
    days(c, w, h, s, t, px, ui.star);
    // 湯の花の残り
    const fx = w * 0.505 + px, fy = h * 0.118; flower(c, fx, fy, px * 0.8); text(c, `湯の花 ${s.flowers}`, fx + px * 1.1, fy, px * 1.05, '#fff', { a: 'left', line: p.ink });
    // 新しい種類が3つたまると、湯の花が1つふえる
    c.font = `700 ${px * 1.05}px ${FONT}`; const fw = c.measureText(`湯の花 ${s.flowers}`).width; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(fx + px * 1.75 + fw + i * px * 0.85, fy, px * 0.3, 0, TAU); c.fillStyle = i < s.seen.length % 3 ? '#ff7fb0' : '#ffffff66'; c.fill(); c.strokeStyle = p.ink; c.lineWidth = 1.3; c.stroke(); }
  };
  // お盆：コブを2つ選ぶと、手ぬぐいの所（台と湯の間）に、あいている湯ごとの子が並ぶ（左の湯まで手を動かさなくてよい）
  const tray = (c, s, ui, A, B, t, hit) => {
    const { y, h: H } = ui.tray, ids = poolsOpen(s), n = ids.length, cw = Math.min(ui.tray.w / n, ui.tray.w * 0.225), W = cw * n + 8, x = ui.tray.x + (ui.tray.w - W) / 2, // 湯が少ない間は、真ん中へまとめる（手を動かす長さが短い）
      par = Math.max(sumOf(A), sumOf(B)); c.save(); c.shadowColor = '#0005'; c.shadowBlur = 8; c.shadowOffsetY = 3; c.beginPath(); c.roundRect(x, y, W, H, H * 0.3); c.fillStyle = '#8a4b2a'; c.fill(); c.restore(); c.beginPath(); c.roundRect(x + 3, y + 3, W - 6, H - 6, H * 0.26); c.fillStyle = '#b9693c'; c.fill();
    const x0 = x + (W - cw * n) / 2; ids.forEach((id, i) => {
      const k = breed(A, ui.sel.a.i, B, ui.sel.b.j, id)[0], v = sumOf(k.rings), X = x0 + cw * (i + 0.5), hot = ui.hover?.act === 'pool' && ui.hover.id === id, q = Math.min(cw * 0.2, H * 0.21), wide = cw > H * 1.7; c.beginPath(); c.roundRect(X - cw * 0.47, y + H * 0.09, cw * 0.94, H * 0.82, H * 0.2); c.fillStyle = hot ? '#fff3b0' : '#e9fbfa'; c.fill(); c.strokeStyle = hot ? '#e2503c' : '#5a2c1c'; c.lineWidth = hot ? 3 : 1.6; c.stroke();
      c.beginPath(); c.ellipse(X - (wide ? cw * 0.28 : 0), y + H * 0.36, wide ? q * 1.75 : q * 1.5, q * 1.15, 0, 0, TAU); c.fillStyle = '#2fb0c4'; c.fill(); poolIcon(c, id, X - (wide ? cw * 0.28 : 0), y + H * 0.36, q * 0.95, t);
      if (wide) { const len = lengthOf(k.rings.length), r = Math.min(H * 0.15, (cw * 0.5) / len); monster(c, k.rings, { eye: 0, mouth: 0, pat: 0, acc: 'none', ph: 0 }, X + cw * 0.17 - (len / 2 - 1.45) * r, y + H * 0.4, r, { t, nums: false }); }
      const up = v > par, p = Math.min(H * 0.24, cw * 0.22); text(c, man(v), X + (up ? p * 0.5 : 0), y + H * 0.75, p, up ? '#c2301c' : '#4b3a2c', { f: `${NUM},${FONT}` }); if (up) { c.font = `700 ${p}px ${NUM},${FONT}`; rise(c, X + p * 0.5 - c.measureText(man(v)).width / 2 - p * 0.65, y + H * 0.745, p * 0.55); }
      { const v2 = winsOf(s, breed(A, ui.sel.a.i, B, ui.sel.b.j, id), V.cache); if (v2.length) flag(c, X + cw * 0.36, y + H * 0.22, H * 0.15); else if (v2.long) stool(c, X + cw * 0.36, y + H * 0.24, H * 0.13, { bad: true }); } hit({ act: 'pool', id, tray: true, x: X - cw / 2, y, w: cw, h: H, name: `盆:${id}` });
    });
  };
  // 日めくりの手ぬぐい：ロープに干した枚数が、残りの日数
  const days = (c, w, h, s, t, px, goal) => {
    const x0 = w * 0.5, x1 = w * 0.988, y = h * 0.022, n = s.days, gap = (x1 - x0) / n, W = Math.min(gap * 0.8, h * 0.05), H = h * 0.058;
    const sag = (u) => y + Math.sin(u * Math.PI) * h * 0.012; c.strokeStyle = '#6b4a2e'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(x0 + (x1 - x0) * (i / 20), sag(i / 20)); c.stroke();
    for (let i = 0; i < n; i++) { const X = x0 + gap * (i + 0.5), Y = sag((i + 0.5) / n), used = i + 1 < s.day, today = i + 1 === s.day, last = i === n - 1; if (used) { c.fillStyle = '#8a6a4a'; c.fillRect(X - 2, Y - 2, 4, 7); continue; } const a = Math.sin(t * 1.6 + i * 0.6) * 0.06; c.save(); c.translate(X, Y); c.rotate(a); c.beginPath(); c.roundRect(-W / 2, 0, W, today ? H * 1.18 : H, 2); c.fillStyle = last ? '#ff7b6b' : today ? '#fff3b0' : ['#ffffff', '#dff3ff', '#ffe6ee'][i % 3]; c.fill(); c.strokeStyle = '#6b5a4a'; c.lineWidth = 1.3; c.stroke(); c.fillStyle = last ? '#fff' : '#4aa3d8aa'; c.fillRect(-W / 2 + 1, H * 0.72, W - 2, 2.4); if (gap > 17 || last || today) digits(c, String(i + 1), 0, H * 0.4, Math.min(W * 0.62, H * 0.42), '#4b3a2c'); const g = goal && (i + 1 === goal.three ? 3 : i + 1 === goal.two ? 2 : 0); if (g) { const R = Math.min(W * 0.62, Math.max(8, h * 0.019)), Y2 = (today ? H * 1.18 : H) - R * 0.45; c.beginPath(); star(0, Y2, R)(c); c.closePath(); c.fillStyle = '#ffcf3f'; c.fill(); c.strokeStyle = '#7a4d12'; c.lineWidth = 1.6; c.stroke(); digits(c, String(g), 0, Y2 + R * 0.12, R * 0.78, '#5a3208'); } c.restore(); }
    const left = n - s.day + 1; text(c, s.late ? '日がくれた' : `あと${left}日`, w * 0.985, h * 0.118, px * 1.45, left <= 3 || s.late ? '#ffe07a' : '#fff', { a: 'right', line: V.pal.ink });
  };
  V.cache = new Map();
  return V;
}
// 上向きの三角：親のどちらよりも強い
const rise = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y - r * 0.85); c.lineTo(x + r * 0.85, y + r * 0.7); c.lineTo(x - r * 0.85, y + r * 0.7); c.closePath(); c.fillStyle = '#ff5640'; c.fill(); c.strokeStyle = '#8a2418'; c.lineWidth = Math.max(1, r * 0.16); c.stroke(); };
export const flag = (c, x, y, r) => { c.strokeStyle = '#5a2c1c'; c.lineWidth = r * 0.22; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r * 0.6, y + r); c.lineTo(x - r * 0.6, y - r); c.stroke(); c.beginPath(); c.moveTo(x - r * 0.6, y - r); c.lineTo(x + r * 0.9, y - r * 0.45); c.lineTo(x - r * 0.6, y + r * 0.15); c.closePath(); c.fillStyle = '#ff5640'; c.fill(); c.strokeStyle = '#8a2418'; c.lineWidth = r * 0.12; c.stroke(); };
// この体（かがみ湯なら2匹）で勝てる、まだ勝っていない番人の番号。long＝強さは足りるのに、席より長い時の { i, over }
export function winsOf(s, kids, memo) { const key = `${s.place}/${s.seed}/${s.foes.map((f) => +f.out).join('')}/${kids.map((k) => k.rings.join()).join('+')}`; let v = memo.get(key); if (!v) { v = []; v.long = null; s.foes.forEach((f, i) => { if (f.out) return; const l = kids.map((k) => duel(k.rings, f)); if (l.some((r) => r.win)) v.push(i); else { const o = l.filter((r) => r.strong).sort((x, y) => x.over + x.off - y.over - y.off)[0]; if (o) v.long = { i, over: o.over, off: o.off }; } }); memo.set(key, v); if (memo.size > 4000) memo.clear(); } return v; }
// 座布団：先頭の席に敷く。コブの種の色
export const cushion = (c, x, y, r, k) => { c.beginPath(); c.roundRect(x - r, y - r * 0.32, r * 2, r * 0.64, r * 0.3); c.fillStyle = COL[k].base; c.fill(); c.strokeStyle = COL[k].line; c.lineWidth = Math.max(1, r * 0.14); c.stroke(); };
// 席：木の風呂いす
export const stool = (c, x, y, r, { on = true, bad = false, pad } = {}) => { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-r * 0.62, r * 0.75); c.lineTo(-r * 0.5, -r * 0.1); c.lineTo(r * 0.5, -r * 0.1); c.lineTo(r * 0.62, r * 0.75); c.lineTo(r * 0.3, r * 0.75); c.lineTo(r * 0.22, r * 0.25); c.lineTo(-r * 0.22, r * 0.25); c.lineTo(-r * 0.3, r * 0.75); c.closePath(); c.fillStyle = bad ? '#ff9a86' : on ? '#e8b878' : '#d9cfc0'; c.fill(); c.strokeStyle = bad ? '#a02c1c' : '#6a3b16'; c.lineWidth = Math.max(1, r * 0.16); c.lineJoin = 'round'; c.stroke(); c.beginPath(); c.roundRect(-r * 0.78, -r * 0.42, r * 1.56, r * 0.42, r * 0.14); c.fillStyle = bad ? '#ffc0b2' : on ? '#ffdca6' : '#ece5da'; c.fill(); c.stroke(); if (pad !== undefined) cushion(c, 0, -r * 0.62, r * 0.95, pad); c.restore(); };
