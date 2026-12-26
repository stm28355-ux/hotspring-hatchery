// モンスターの絵。体はコブの列なので、部品（コブ6種×5つの大きさ・顔6種・目・口・もよう・しっぽ・小物）を描き、並べて1匹にする。
// 部品は一度だけ小さな canvas に描いてためておき、毎フレームは貼るだけ。大きさの基準はコブの半径 = 1。
import { kindOf, levelOf } from '../core/rules.js';

export const COL = [
  { base: '#5ec6f3', light: '#c3f0ff', dark: '#2c8fcb', line: '#174f7c', belly: '#effcff' },
  { base: '#93d556', light: '#dcf8a6', dark: '#549f38', line: '#2c5c28', belly: '#f8ffe2' },
  { base: '#ff8c4e', light: '#ffd3a0', dark: '#dd5429', line: '#7e2b1d', belly: '#fff3d6' },
  { base: '#c9a7f6', light: '#f1e0ff', dark: '#9068d0', line: '#4c3584', belly: '#fff9df' },
  { base: '#6f7db0', light: '#b3bfe3', dark: '#434f80', line: '#252d52', belly: '#eef1ff' },
  { base: '#ff9dc3', light: '#ffd8e7', dark: '#e0628f', line: '#86294f', belly: '#fff4e4' },
];
const GOLD = { base: '#ffd45c', light: '#fff2b8', dark: '#d99a24', line: '#7a4d12' };
export const EYES = 8, MOUTHS = 6, PATS = 5;
export const ACCS = ['none', 'towel', 'straw', 'mush', 'night', 'sombrero', 'knit', 'crown', 'glasses', 'ribbon', 'flower', 'band', 'goggle', 'chef', 'cap', 'horned', 'monocle', 'leafhat'];
// 段の大きさ：コブの背中の飾りが育つ。1〜3・4〜7・8〜11・12〜15・16〜
export const tierOf = (n) => (n < 4 ? 0 : n < 8 ? 1 : n < 12 ? 2 : n < 16 ? 3 : 4);

const TAU = Math.PI * 2;
const P = (c, f) => { c.beginPath(); f(c); c.closePath(); };
function paint(c, fill, line, w = 0.1) { c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
const ell = (x, y, rx, ry, a = 0) => (c) => c.ellipse(x, y, rx, ry, a, 0, TAU);
const grad = (c, k, y0 = -1, y1 = 1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, k.light); g.addColorStop(0.42, k.base); g.addColorStop(1, k.dark); return g; };
const bumps = (n, r, d, a0 = 0) => (c) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * TAU, b = a0 + ((i - 0.5) / n) * TAU; if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.quadraticCurveTo(Math.cos(b) * (r + d), Math.sin(b) * (r + d), Math.cos(a) * r, Math.sin(a) * r); } };
const spikes = (n, r, d, a0, a1) => (c) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (a1 - a0), b = a0 + ((i - 0.5) / n) * (a1 - a0); if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else { c.lineTo(Math.cos(b) * (r + d), Math.sin(b) * (r + d)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } } };
const flame = (x, y, h, w, lean = 0) => (c) => { c.moveTo(x - w, y); c.bezierCurveTo(x - w * 1.1, y - h * 0.45, x + lean * 0.4 - w * 0.2, y - h * 0.5, x + lean, y - h); c.bezierCurveTo(x + lean * 0.6 + w * 0.7, y - h * 0.55, x + w * 1.2, y - h * 0.35, x + w, y); };
const leaf = (x, y, len, w, a) => (c) => { const X = Math.cos(a), Y = Math.sin(a), nx = -Y, ny = X; c.moveTo(x, y); c.quadraticCurveTo(x + X * len * 0.45 + nx * w, y + Y * len * 0.45 + ny * w, x + X * len, y + Y * len); c.quadraticCurveTo(x + X * len * 0.45 - nx * w, y + Y * len * 0.45 - ny * w, x, y); };
export const star = (x, y, r, a = -Math.PI / 2, q = 0.5) => (c) => { for (let i = 0; i < 10; i++) { const b = a + (i / 10) * TAU, d = i % 2 ? r * q : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * d, y + Math.sin(b) * d); } };

// ---- 背中の飾り（コブの後ろに描く） ----
function back(c, k, t) {
  const q = COL[k], s = 0.62 + t * 0.17;
  if (k === 0) { // ひれ
    P(c, (z) => { z.moveTo(-0.5, -0.6); z.quadraticCurveTo(-0.35, -0.9 - s * 0.7, 0.55, -0.95 - s * 0.75); z.quadraticCurveTo(0.28, -0.9, 0.62, -0.5); }); paint(c, grad(c, q, -1.8, -0.4), q.line);
    c.strokeStyle = q.dark; c.lineWidth = 0.07; for (let i = 0; i < 2 + (t > 1); i++) { c.beginPath(); c.moveTo(-0.18 + i * 0.26, -0.78); c.lineTo(0.02 + i * 0.2, -0.95 - s * 0.4); c.stroke(); }
    if (t > 2) { P(c, ell(-0.62, -1.25, 0.17, 0.17)); paint(c, '#ffffffcc', q.line, 0.06); P(c, ell(-0.85, -0.95, 0.1, 0.1)); paint(c, '#ffffffcc', q.line, 0.05); }
  } else if (k === 1) { // 葉
    const a = t > 0 ? [-2.35, -0.8, -1.57] : [-2.2, -0.95];
    for (const z of a) { P(c, leaf(0, -0.7, 0.75 + s * 0.6, 0.3 + t * 0.03, z)); paint(c, grad(c, q, -1.8, -0.4), q.line, 0.09); c.strokeStyle = q.dark; c.lineWidth = 0.05; c.beginPath(); c.moveTo(Math.cos(z) * 0.3, -0.7 + Math.sin(z) * 0.3); c.lineTo(Math.cos(z) * (0.5 + s * 0.45), -0.7 + Math.sin(z) * (0.5 + s * 0.45)); c.stroke(); }
    if (t > 1) { const y = -1.42 - s * 0.35; for (let i = 0; i < 5; i++) { const b = (i / 5) * TAU - 1.57; P(c, ell(Math.cos(b) * 0.2, y + Math.sin(b) * 0.2, 0.17, 0.17)); paint(c, t > 2 ? '#ff9fc6' : '#fff', q.line, 0.06); } P(c, ell(0, y, 0.13, 0.13)); paint(c, GOLD.base, q.line, 0.05); }
  } else if (k === 2) { // 炎
    const f = t > 2 ? [[-0.55, 0.8, 0.22, -0.18], [0.55, 0.8, 0.22, 0.18], [0, 1.25, 0.34, 0.1]] : t > 0 ? [[-0.34, 0.75, 0.24, -0.12], [0.24, 1.05, 0.32, 0.12]] : [[0.02, 0.85, 0.32, 0.14]];
    for (const [x, h, w, l] of f) { P(c, flame(x, -0.62, h * (0.8 + s * 0.45), w * 1.15, l)); const g = c.createLinearGradient(0, -1.9, 0, -0.5); g.addColorStop(0, '#ff5a36'); g.addColorStop(0.6, '#ffb13d'); g.addColorStop(1, '#ffe98a'); paint(c, g, q.line, 0.09); }
  } else if (k === 3) { // 星
    c.strokeStyle = q.line; c.lineWidth = 0.1; c.beginPath(); c.moveTo(0, -0.8); c.quadraticCurveTo(0.22, -1.1, 0.05, -1.3 - t * 0.05); c.stroke();
    P(c, star(0.05, -1.42 - t * 0.07, 0.36 + t * 0.07)); paint(c, GOLD.base, GOLD.line, 0.09);
    if (t > 1) for (const x of [-0.72, 0.8]) { P(c, star(x, -0.98, 0.18)); paint(c, GOLD.light, GOLD.line, 0.06); }
  } else if (k === 4) { // とげ
    P(c, spikes(7 + t, 0.82, 0.36 + t * 0.09, -Math.PI * 1.04, 0.04 * Math.PI)); paint(c, grad(c, q, -1.7, 0), q.line, 0.09);
  } else { // ラッパ
    const h = 0.55 + s * 0.42; c.save(); c.translate(0.02, -0.75); c.rotate(0.18);
    P(c, (z) => { z.moveTo(-0.15, 0.1); z.lineTo(-0.15, -h * 0.55); z.quadraticCurveTo(-0.17, -h * 0.9, -0.52 - t * 0.04, -h - 0.06); z.lineTo(0.52 + t * 0.04, -h - 0.06); z.quadraticCurveTo(0.17, -h * 0.9, 0.15, -h * 0.55); z.lineTo(0.15, 0.1); }); paint(c, grad(c, GOLD, -h, 0.1), GOLD.line, 0.09);
    P(c, ell(0, -h - 0.06, 0.52 + t * 0.04, 0.15)); paint(c, '#b9721a', GOLD.line, 0.08); c.restore();
  }
}
// ---- コブ1つ ----
function body(c, k, t, pat) {
  const q = COL[k];
  for (const x of [-0.38, 0.4]) { P(c, ell(x, 0.92, 0.27, 0.19)); paint(c, q.dark, q.line, 0.09); }
  const shape = k === 3 ? bumps(9, 0.84, 0.32, 0.2) : k === 1 ? (z) => { z.moveTo(0, -1.02); z.bezierCurveTo(0.75, -1, 1, -0.55, 0.98, 0.05); z.bezierCurveTo(0.96, 0.7, 0.6, 0.95, 0, 0.95); z.bezierCurveTo(-0.6, 0.95, -0.96, 0.7, -0.98, 0.05); z.bezierCurveTo(-1, -0.55, -0.75, -1, 0, -1.02); } : k === 5 ? (z) => z.roundRect(-0.96, -0.88, 1.92, 1.82, 0.66) : k === 2 ? (z) => { z.moveTo(0.1, -1.08); z.bezierCurveTo(0.35, -0.85, 0.98, -0.62, 0.98, 0.1); z.bezierCurveTo(0.98, 0.7, 0.55, 0.96, 0, 0.96); z.bezierCurveTo(-0.55, 0.96, -0.98, 0.7, -0.98, 0.1); z.bezierCurveTo(-0.98, -0.55, -0.4, -0.95, 0.1, -1.08); } : ell(0, 0, 0.98, 0.94);
  P(c, shape); c.fillStyle = grad(c, q); c.fill();
  c.save(); c.clip();
  if (pat) { c.fillStyle = `${q.dark}77`; c.strokeStyle = `${q.dark}77`;
    if (pat === 1) for (const [x, y, r] of [[-0.62, -0.42, 0.2], [0.55, -0.5, 0.25], [0.72, 0.3, 0.17], [-0.72, 0.35, 0.15], [0, -0.78, 0.17]]) { P(c, ell(x, y, r, r)); c.fill(); }
    if (pat === 2) { c.lineWidth = 0.2; for (const x of [-0.62, 0, 0.62]) { c.beginPath(); c.moveTo(x, -1.1); c.quadraticCurveTo(x * 1.25, -0.72, x * 1.1, -0.42); c.stroke(); } }
    if (pat === 3) { c.lineWidth = 0.17; c.beginPath(); c.arc(0, 0, 0.9, 0.2, 2.9); c.stroke(); c.beginPath(); c.arc(0, -0.2, 0.86, 3.5, 5.9); c.stroke(); }
    if (pat === 4) { P(c, ell(0.42, -0.5, 0.52, 0.42, 0.4)); c.fill(); P(c, ell(-0.6, 0.4, 0.3, 0.24)); c.fill(); } }
  P(c, ell(0, 1.2, 1.15, 0.6)); c.fillStyle = `${q.line}2e`; c.fill();
  c.restore();
  // 数を書くおなか
  P(c, ell(0, 0.12, 0.8, 0.56)); c.fillStyle = q.belly; c.fill();
  P(c, ell(-0.36, -0.62, 0.32, 0.15, -0.45)); c.fillStyle = '#ffffffb0'; c.fill();
  P(c, shape); c.strokeStyle = q.line; c.lineWidth = 0.1; c.lineJoin = 'round'; c.stroke();
  if (t > 3) { c.strokeStyle = GOLD.base; c.lineWidth = 0.07; P(c, ell(0, 0.12, 0.8, 0.56)); c.stroke(); }
}
// ---- しっぽ（左向きの時、右へ出る） ----
function tail(c, k) {
  const q = COL[k];
  if (k === 0) { P(c, (z) => { z.moveTo(-0.5, -0.2); z.quadraticCurveTo(0.2, -0.05, 0.55, -0.75); z.quadraticCurveTo(0.95, -0.35, 0.72, 0.02); z.quadraticCurveTo(1.0, 0.35, 0.55, 0.62); z.quadraticCurveTo(0.15, 0.3, -0.5, 0.45); }); paint(c, grad(c, q), q.line); }
  if (k === 1) { P(c, (z) => { z.moveTo(-0.5, 0.0); z.quadraticCurveTo(0.1, 0.1, 0.2, -0.2); z.lineTo(0.32, -0.12); z.quadraticCurveTo(0.2, 0.4, -0.5, 0.42); }); paint(c, q.base, q.line); P(c, leaf(0.22, -0.16, 0.8, 0.32, -0.5)); paint(c, grad(c, q), q.line, 0.09); P(c, leaf(0.22, -0.16, 0.66, 0.28, -1.9)); paint(c, grad(c, q), q.line, 0.09); }
  if (k === 2) { P(c, (z) => { z.moveTo(-0.5, -0.15); z.quadraticCurveTo(0.25, 0.2, 0.42, -0.35); z.lineTo(0.66, -0.25); z.quadraticCurveTo(0.6, 0.55, -0.5, 0.5); }); paint(c, q.base, q.line); P(c, flame(0.56, -0.2, 0.95, 0.3, 0.15)); const g = c.createLinearGradient(0, -1.2, 0, -0.1); g.addColorStop(0, '#ff5a36'); g.addColorStop(1, '#ffe27a'); paint(c, g, q.line, 0.09); }
  if (k === 3) { P(c, bumps(7, 0.38, 0.18)); c.save(); c.translate(0.32, 0.05); P(c, bumps(7, 0.36, 0.17)); paint(c, q.belly, q.line, 0.09); c.restore(); P(c, star(0.72, -0.35, 0.28)); paint(c, GOLD.base, GOLD.line, 0.08); }
  if (k === 4) { P(c, (z) => { z.moveTo(-0.5, -0.1); z.lineTo(0.35, 0.02); z.lineTo(0.35, 0.28); z.lineTo(-0.5, 0.42); }); paint(c, q.base, q.line); c.save(); c.translate(0.55, 0.12); P(c, spikes(9, 0.27, 0.28, 0, TAU)); paint(c, q.dark, q.line, 0.08); c.restore(); }
  if (k === 5) { c.strokeStyle = q.line; c.lineWidth = 0.32; c.beginPath(); c.moveTo(-0.4, 0.1); c.quadraticCurveTo(0.25, 0.35, 0.45, -0.25); c.stroke(); c.strokeStyle = q.base; c.lineWidth = 0.17; c.stroke(); P(c, bumps(6, 0.17, 0.16)); c.save(); c.translate(0.48, -0.38); P(c, bumps(6, 0.17, 0.16)); paint(c, GOLD.base, GOLD.line, 0.08); c.restore(); }
}
// ---- 目・口 ----
const INK = '#2b2438';
function eyes(c, e, x, y, gap, s = 1) {
  c.fillStyle = INK; c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 0.11 * s;
  for (const d of [-1, 1]) { const X = x + d * gap, z = 0.17 * s;
    if (e === 0) { P(c, ell(X, y, z, z * 1.15)); c.fill(); c.fillStyle = '#fff'; P(c, ell(X - z * 0.3, y - z * 0.4, z * 0.36, z * 0.4)); c.fill(); c.fillStyle = INK; }
    if (e === 1) { c.beginPath(); c.arc(X, y - 0.05, z, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    if (e === 2) { P(c, ell(X, y, z * 1.25, z * 1.2)); paint(c, '#fff', INK, 0.07 * s); c.fillStyle = INK; P(c, ell(X - 0.03, y + z * 0.3, z * 0.62, z * 0.68)); c.fill(); c.fillStyle = '#00000033'; c.beginPath(); c.arc(X, y, z * 1.22, Math.PI, TAU); c.closePath(); c.fill(); c.beginPath(); c.moveTo(X - z * 1.35, y); c.lineTo(X + z * 1.35, y); c.stroke(); c.fillStyle = INK; }
    if (e === 3) { P(c, ell(X, y, z * 1.35, z * 1.4)); paint(c, '#fff', INK, 0.07 * s); c.fillStyle = INK; P(c, ell(X - 0.02, y, z * 0.5, z * 0.55)); c.fill(); }
    if (e === 4) { c.beginPath(); c.arc(X, y + 0.08, z, 1.12 * Math.PI, 1.88 * Math.PI); c.stroke(); }
    if (e === 5) { P(c, ell(X, y, z * 0.95, z * 1.1)); c.fill(); c.fillStyle = '#fff'; P(c, ell(X - z * 0.3, y - z * 0.4, z * 0.3, z * 0.34)); c.fill(); c.fillStyle = INK; c.lineWidth = 0.13 * s; c.beginPath(); c.moveTo(X - d * z * 1.3, y - z * 1.25); c.lineTo(X + d * z * 1.2, y - z * 2.1); c.stroke(); c.lineWidth = 0.11 * s; }
    if (e === 6) { P(c, ell(X, y, z * 1.3, z * 1.5)); c.fill(); c.fillStyle = '#fff'; P(c, ell(X - z * 0.4, y - z * 0.6, z * 0.5, z * 0.55)); c.fill(); P(c, ell(X + z * 0.4, y + z * 0.5, z * 0.26, z * 0.28)); c.fill(); c.fillStyle = INK; }
    if (e === 7) { c.beginPath(); c.moveTo(X - z, y); c.lineTo(X + z, y); c.stroke(); }
  }
}
function mouth(c, m, x, y, s = 1) {
  c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 0.085 * s; c.lineCap = 'round';
  if (m === 0) { c.beginPath(); c.arc(x - 0.13 * s, y, 0.13 * s, 0, Math.PI); c.arc(x + 0.13 * s, y, 0.13 * s, Math.PI, 0, true); c.stroke(); }
  if (m === 1) { P(c, ell(x, y + 0.08 * s, 0.11 * s, 0.14 * s)); paint(c, '#c2475c', INK, 0.06 * s); }
  if (m === 2) { c.beginPath(); c.moveTo(x - 0.17 * s, y + 0.05); c.lineTo(x + 0.17 * s, y + 0.05); c.stroke(); }
  if (m === 3) { P(c, (z) => { z.moveTo(x - 0.24 * s, y); z.quadraticCurveTo(x, y + 0.42 * s, x + 0.24 * s, y); z.quadraticCurveTo(x, y + 0.08 * s, x - 0.24 * s, y); }); paint(c, '#c2475c', INK, 0.06 * s); }
  if (m === 4) { c.beginPath(); c.arc(x, y - 0.08 * s, 0.2 * s, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); P(c, (z) => { z.moveTo(x + 0.03 * s, y + 0.1 * s); z.lineTo(x + 0.17 * s, y + 0.07 * s); z.lineTo(x + 0.11 * s, y + 0.25 * s); }); paint(c, '#fff', INK, 0.05 * s); }
  if (m === 5) { c.beginPath(); c.arc(x, y - 0.06 * s, 0.19 * s, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); P(c, (z) => z.roundRect(x - 0.03 * s, y + 0.1 * s, 0.17 * s, 0.19 * s, 0.08 * s)); paint(c, '#ff8fa3', INK, 0.05 * s); }
}
const cheeks = (c, x, y, gap, col = '#ff7f8f66') => { c.fillStyle = col; for (const d of [-1, 1]) { P(c, ell(x + d * gap, y, 0.17, 0.11)); c.fill(); } };
// ---- 顔6種（左向き。顔の中身を少し左へ寄せる） ----
function head(c, k, e, m) {
  const q = COL[k], f = -0.2;
  if (k === 0) { // アザラシ
    P(c, (z) => { z.moveTo(0.3, -0.95); z.quadraticCurveTo(0.95, -1.35, 1.2, -0.85); z.quadraticCurveTo(0.95, -0.75, 0.9, -0.35); }); paint(c, grad(c, q), q.line);
    P(c, ell(0, 0, 1.2, 1.08)); paint(c, grad(c, q), q.line);
    c.fillStyle = `${q.dark}88`; for (const [x, y, r] of [[0.55, -0.62, 0.13], [0.8, -0.38, 0.1], [0.35, -0.8, 0.08]]) { P(c, ell(x, y, r, r)); c.fill(); }
    P(c, ell(f - 0.2, 0.36, 0.34, 0.27)); paint(c, q.belly, null); P(c, ell(f + 0.2, 0.36, 0.34, 0.27)); paint(c, q.belly, null);
    P(c, ell(f, 0.17, 0.14, 0.1)); paint(c, INK, null); eyes(c, e, f, -0.12, 0.52); cheeks(c, f, 0.2, 0.78); mouth(c, m, f, 0.36);
    c.strokeStyle = `${q.line}99`; c.lineWidth = 0.045; for (const d of [-1, 1]) for (const y of [0.3, 0.44]) { c.beginPath(); c.moveTo(f + d * 0.42, y); c.lineTo(f + d * 0.86, y - 0.06 + (y - 0.36) * 1.4); c.stroke(); }
  } else if (k === 1) { // 葉っぱうさぎ
    for (const [x, a, l] of [[-0.42, -1.95, 1.5], [0.42, -1.2, 1.45]]) { P(c, leaf(x, -0.62, l, 0.42, a)); paint(c, grad(c, q, -2.1, -0.4), q.line); c.strokeStyle = q.dark; c.lineWidth = 0.07; c.beginPath(); c.moveTo(x, -0.7); c.lineTo(x + Math.cos(a) * l * 0.72, -0.62 + Math.sin(a) * l * 0.72); c.stroke(); }
    P(c, (z) => { z.moveTo(0, -1); z.bezierCurveTo(0.95, -1, 1.22, -0.35, 1.16, 0.2); z.bezierCurveTo(1.1, 0.85, 0.6, 1.05, 0, 1.05); z.bezierCurveTo(-0.6, 1.05, -1.1, 0.85, -1.16, 0.2); z.bezierCurveTo(-1.22, -0.35, -0.95, -1, 0, -1); }); paint(c, grad(c, q), q.line);
    P(c, ell(f, 0.42, 0.62, 0.46)); paint(c, q.belly, null); P(c, ell(f, 0.2, 0.1, 0.075)); paint(c, '#e56b7d', null); eyes(c, e, f, -0.1, 0.5); cheeks(c, f, 0.22, 0.76); mouth(c, m, f, 0.36);
  } else if (k === 2) { // ちび竜
    for (const [x, d] of [[-0.55, -1], [0.62, 1]]) { P(c, (z) => { z.moveTo(x - 0.24, -0.72); z.quadraticCurveTo(x + d * 0.12, -1.2, x + d * 0.42, -1.5); z.quadraticCurveTo(x + d * 0.46, -1.02, x + 0.26, -0.62); }); paint(c, '#fff3cf', q.line); }
    P(c, flame(0.05, -0.85, 0.72, 0.28, 0.14)); paint(c, '#ffc04a', q.line);
    P(c, ell(0, 0, 1.18, 1.05)); paint(c, grad(c, q), q.line);
    P(c, ell(f - 0.08, 0.42, 0.7, 0.45)); paint(c, q.belly, q.line, 0.07); for (const d of [-1, 1]) { P(c, ell(f - 0.08 + d * 0.2, 0.22, 0.06, 0.05)); paint(c, q.line, null); }
    eyes(c, e, f, -0.2, 0.55); cheeks(c, f, 0.08, 0.86); mouth(c, m, f - 0.08, 0.45);
  } else if (k === 3) { // 星のひつじ
    P(c, bumps(11, 1.06, 0.38)); paint(c, grad(c, q), q.line);
    for (const d of [-1, 1]) { P(c, ell(f + d * 0.92, 0.02, 0.32, 0.17, d * 0.5)); paint(c, q.base, q.line, 0.08); }
    P(c, ell(f, 0.2, 0.76, 0.7)); paint(c, q.belly, q.line, 0.08); P(c, star(f, -0.62, 0.3)); paint(c, GOLD.base, GOLD.line, 0.08);
    eyes(c, e, f, 0.08, 0.38); cheeks(c, f, 0.34, 0.55); mouth(c, m, f, 0.44);
  } else if (k === 4) { // はりねずみ
    P(c, spikes(13, 1.0, 0.45, -Math.PI * 0.86, Math.PI * 0.55)); paint(c, grad(c, q, -1.4, 1.2), q.line);
    P(c, (z) => { z.moveTo(0.5, -0.62); z.bezierCurveTo(0.95, -0.2, 0.9, 0.85, 0.05, 0.98); z.bezierCurveTo(-0.75, 1.05, -1.0, 0.75, -1.5, 0.45); z.quadraticCurveTo(-1.55, 0.2, -1.25, 0.02); z.bezierCurveTo(-0.95, -0.75, -0.1, -1.0, 0.5, -0.62); }); paint(c, q.belly, q.line);
    P(c, ell(-1.42, 0.27, 0.17, 0.14)); paint(c, INK, null); P(c, ell(0.55, -0.55, 0.25, 0.27)); paint(c, q.light, q.line, 0.08);
    eyes(c, e, -0.45, -0.05, 0.42); cheeks(c, -0.4, 0.3, 0.62); mouth(c, m, -0.82, 0.5);
  } else { // ラッパぞう
    P(c, ell(0.85, -0.15, 0.62, 0.78, 0.15)); paint(c, grad(c, q), q.line); P(c, ell(0.86, -0.1, 0.38, 0.52, 0.15)); paint(c, q.light, null);
    P(c, ell(0, 0, 1.1, 1.05)); paint(c, grad(c, q), q.line);
    c.lineCap = 'butt'; for (const [w, col] of [[0.62, q.line], [0.44, q.base]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(f - 0.15, 0.22); c.quadraticCurveTo(-0.85, 0.95, -1.35, 0.32); c.stroke(); }
    c.save(); c.translate(-1.38, 0.26); c.rotate(-0.55); P(c, (z) => { z.moveTo(-0.2, 0.1); z.quadraticCurveTo(-0.24, -0.15, -0.46, -0.34); z.lineTo(0.46, -0.34); z.quadraticCurveTo(0.24, -0.15, 0.2, 0.1); }); paint(c, grad(c, GOLD, -0.4, 0.1), GOLD.line, 0.08); P(c, ell(0, -0.34, 0.46, 0.13)); paint(c, '#b9721a', GOLD.line, 0.07); c.restore();
    eyes(c, e, f + 0.05, -0.22, 0.46); cheeks(c, f + 0.1, 0.12, 0.74); mouth(c, m, f + 0.42, 0.52, 0.9);
  }
}
// ---- 頭の小物 ----
const TOWELS = ['#ffffff', '#ffd7df', '#d8f0ff', '#fff0b8', '#dff5cf', '#e9defc'];
function acc(c, a, v = 0) {
  const L = '#5a4636';
  if (a === 'towel') { P(c, (z) => z.roundRect(-0.52, -1.42, 1.04, 0.46, 0.14)); paint(c, TOWELS[v % 6], '#7b8794', 0.08); c.strokeStyle = '#ff7b7b'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.3, -1.38); c.lineTo(-0.3, -1.0); c.stroke(); c.strokeStyle = '#7b879466'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(-0.46, -1.19); c.lineTo(0.48, -1.19); c.stroke(); }
  if (a === 'straw') { P(c, ell(0, -0.86, 1.25, 0.26)); paint(c, '#f2cf7a', L); P(c, (z) => { z.moveTo(-0.62, -0.9); z.quadraticCurveTo(-0.6, -1.6, 0, -1.6); z.quadraticCurveTo(0.6, -1.6, 0.62, -0.9); }); paint(c, '#f7dc93', L); c.strokeStyle = '#ff6f61'; c.lineWidth = 0.17; c.beginPath(); c.moveTo(-0.6, -1.0); c.quadraticCurveTo(0, -0.86, 0.6, -1.0); c.stroke(); }
  if (a === 'mush') { P(c, (z) => { z.moveTo(-1.25, -0.72); z.bezierCurveTo(-1.2, -2.0, 1.2, -2.0, 1.25, -0.72); z.quadraticCurveTo(0, -0.42, -1.25, -0.72); }); paint(c, '#ef5b52', '#7a2a26'); c.fillStyle = '#fff6e6'; for (const [x, y, r] of [[-0.6, -1.15, 0.2], [0.1, -1.42, 0.24], [0.72, -1.08, 0.17]]) { P(c, ell(x, y, r, r * 0.85)); c.fill(); } }
  if (a === 'night') { P(c, (z) => { z.moveTo(-0.95, -0.72); z.quadraticCurveTo(-0.5, -1.95, 1.05, -1.65); z.quadraticCurveTo(0.75, -1.2, 0.9, -0.62); }); paint(c, '#5d6fd0', '#2a3270'); c.fillStyle = '#ffe07a'; for (const [x, y] of [[-0.35, -1.1], [0.3, -1.35], [0.45, -0.9]]) { P(c, star(x, y, 0.14)); c.fill(); } P(c, ell(1.12, -1.6, 0.24, 0.24)); paint(c, '#fff', '#2a3270'); P(c, (z) => z.roundRect(-1.08, -0.86, 2.08, 0.3, 0.15)); paint(c, '#fff', '#2a3270'); }
  if (a === 'sombrero') { P(c, (z) => { z.moveTo(-1.65, -1.05); z.quadraticCurveTo(0, -0.42, 1.65, -1.05); z.quadraticCurveTo(1.2, -0.62, 0, -0.6); z.quadraticCurveTo(-1.2, -0.62, -1.65, -1.05); }); paint(c, '#e8a13d', L); P(c, (z) => { z.moveTo(-0.6, -0.78); z.quadraticCurveTo(-0.45, -1.85, 0, -1.85); z.quadraticCurveTo(0.45, -1.85, 0.6, -0.78); z.quadraticCurveTo(0, -0.66, -0.6, -0.78); }); paint(c, '#f3b95a', L); c.strokeStyle = '#2f9e8f'; c.lineWidth = 0.15; c.beginPath(); c.moveTo(-0.55, -1.02); c.quadraticCurveTo(0, -0.9, 0.55, -1.02); c.stroke(); }
  if (a === 'knit') { P(c, (z) => { z.moveTo(-1.0, -0.72); z.bezierCurveTo(-0.95, -1.72, 0.95, -1.72, 1.0, -0.72); }); paint(c, '#e4566e', '#6e2236'); c.strokeStyle = '#ffe9ec'; c.lineWidth = 0.1; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * 0.3 - 0.14, -1.12); c.lineTo(i * 0.3, -1.26); c.lineTo(i * 0.3 + 0.14, -1.12); c.stroke(); } P(c, (z) => z.roundRect(-1.1, -0.92, 2.2, 0.34, 0.16)); paint(c, '#fff4f4', '#6e2236'); P(c, bumps(8, 0.24, 0.1)); c.save(); c.translate(0, -1.58); P(c, bumps(8, 0.24, 0.12)); paint(c, '#fff', '#6e2236', 0.08); c.restore(); }
  if (a === 'crown') { P(c, (z) => { z.moveTo(-0.78, -0.82); z.lineTo(-0.92, -1.62); z.lineTo(-0.42, -1.24); z.lineTo(0, -1.82); z.lineTo(0.42, -1.24); z.lineTo(0.92, -1.62); z.lineTo(0.78, -0.82); z.quadraticCurveTo(0, -0.62, -0.78, -0.82); }); paint(c, grad(c, GOLD, -1.8, -0.7), GOLD.line); for (const [x, col] of [[-0.42, '#ff5d6c'], [0, '#4fc3f7'], [0.42, '#8bd450']]) { P(c, ell(x, -0.98, 0.12, 0.12)); paint(c, col, GOLD.line, 0.05); } }
  if (a === 'glasses') { c.strokeStyle = '#3d3a4d'; c.lineWidth = 0.09; for (const d of [-1, 1]) { P(c, ell(-0.2 + d * 0.48, -0.1, 0.36, 0.34)); c.fillStyle = '#ffffff55'; c.fill(); c.stroke(); } c.beginPath(); c.moveTo(-0.32, -0.12); c.lineTo(-0.08, -0.12); c.stroke(); }
  if (a === 'ribbon') { for (const d of [-1, 1]) { P(c, (z) => { z.moveTo(0.55, -1.0); z.quadraticCurveTo(0.55 + d * 0.3, -1.5, 0.55 + d * 0.72, -1.3); z.quadraticCurveTo(0.55 + d * 0.8, -0.9, 0.55 + d * 0.66, -0.72); z.quadraticCurveTo(0.55 + d * 0.3, -0.72, 0.55, -1.0); }); paint(c, '#ff5f7e', '#7c2139', 0.09); } P(c, ell(0.55, -1.02, 0.17, 0.17)); paint(c, '#ff8fa5', '#7c2139', 0.08); }
  if (a === 'flower') { for (let i = 0; i < 5; i++) { const b = (i / 5) * TAU; P(c, ell(0.62 + Math.cos(b) * 0.27, -0.92 + Math.sin(b) * 0.27, 0.23, 0.23)); paint(c, ['#ff7e6b', '#ff7eb6', '#fff', '#ffc94d'][v % 4], '#8a3a4a', 0.07); } P(c, ell(0.62, -0.92, 0.17, 0.17)); paint(c, '#ffd84d', '#8a5a1a', 0.06); }
  if (a === 'band') { P(c, (z) => { z.moveTo(-1.08, -0.62); z.quadraticCurveTo(0, -1.12, 1.08, -0.62); z.lineTo(1.12, -0.38); z.quadraticCurveTo(0, -0.86, -1.12, -0.38); }); paint(c, '#fff', '#5b6470', 0.08); c.fillStyle = '#3f7fd6'; for (const x of [-0.6, 0, 0.6]) { P(c, ell(x, -0.72 - (0.36 - x * x) * 0.3, 0.11, 0.1)); c.fill(); } P(c, (z) => { z.moveTo(1.02, -0.62); z.lineTo(1.6, -0.98); z.lineTo(1.5, -0.55); z.lineTo(1.72, -0.25); z.lineTo(1.08, -0.42); }); paint(c, '#fff', '#5b6470', 0.08); }
  if (a === 'goggle') { P(c, (z) => z.roundRect(-0.95, -1.14, 1.65, 0.56, 0.26)); paint(c, '#8fe3ff', '#37465a', 0.11); P(c, ell(-0.52, -0.94, 0.2, 0.08, -0.4)); c.fillStyle = '#ffffffcc'; c.fill(); }
  if (a === 'chef') { P(c, (z) => { z.moveTo(-0.58, -0.72); z.lineTo(-0.62, -1.18); z.bezierCurveTo(-1.35, -1.25, -1.0, -2.0, -0.45, -1.78); z.bezierCurveTo(-0.2, -2.2, 0.35, -2.15, 0.5, -1.78); z.bezierCurveTo(1.1, -1.95, 1.3, -1.25, 0.62, -1.18); z.lineTo(0.58, -0.72); }); paint(c, '#fff', '#6b7280'); }
  if (a === 'cap') { P(c, (z) => { z.moveTo(-0.95, -0.66); z.bezierCurveTo(-0.95, -1.55, 0.95, -1.6, 0.95, -0.66); }); paint(c, '#3fb6a8', '#17534c'); P(c, (z) => { z.moveTo(-0.72, -0.76); z.quadraticCurveTo(-1.35, -0.85, -1.62, -0.52); z.quadraticCurveTo(-1.0, -0.52, -0.3, -0.62); }); paint(c, '#2f8f84', '#17534c'); P(c, ell(0, -1.38, 0.12, 0.09)); paint(c, '#ffe07a', '#17534c', 0.06); }
  if (a === 'horned') { P(c, (z) => { z.moveTo(-0.95, -0.62); z.bezierCurveTo(-0.95, -1.55, 0.95, -1.55, 0.95, -0.62); z.quadraticCurveTo(0, -0.86, -0.95, -0.62); }); paint(c, '#a8b0bf', '#3a4150'); for (const d of [-1, 1]) { P(c, (z) => { z.moveTo(d * 0.72, -1.1); z.quadraticCurveTo(d * 1.4, -1.1, d * 1.42, -1.82); z.quadraticCurveTo(d * 0.95, -1.5, d * 0.48, -1.32); }); paint(c, '#fff4d8', '#3a4150'); } }
  if (a === 'monocle') { c.strokeStyle = GOLD.dark; c.lineWidth = 0.1; P(c, ell(0.3, -0.12, 0.34, 0.34)); c.fillStyle = '#ffffff44'; c.fill(); c.stroke(); c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.6, 0); c.quadraticCurveTo(0.9, 0.5, 0.7, 0.9); c.stroke(); P(c, (z) => { z.moveTo(-0.2, 0.42); z.quadraticCurveTo(-0.5, 0.26, -0.78, 0.5); z.quadraticCurveTo(-0.5, 0.62, -0.2, 0.52); z.quadraticCurveTo(0.12, 0.62, 0.4, 0.5); z.quadraticCurveTo(0.12, 0.26, -0.2, 0.42); }); paint(c, '#7a5a3a', INK, 0.05); }
  if (a === 'leafhat') { P(c, leaf(-0.95, -0.72, 2.1, 0.62, -0.32)); paint(c, '#6fbf4b', '#2b5e2a'); c.strokeStyle = '#3f8b35'; c.lineWidth = 0.07; c.beginPath(); c.moveTo(-0.9, -0.74); c.lineTo(0.75, -1.28); c.stroke(); }
}

// ---- 貼り絵をためる ----
const cache = new Map(); let dpr = 2;
export const setDpr = (k) => { if (k !== dpr) { dpr = k; cache.clear(); } };
function sprite(key, r, box, draw) {
  const R = Math.max(3, Math.round(r * dpr)), id = `${key}|${R}`; let s = cache.get(id);
  if (!s) {
    const [x0, y0, x1, y1] = box, cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * R); cv.height = Math.ceil((y1 - y0) * R);
    const c = cv.getContext('2d'); c.scale(R, R); c.translate(-x0, -y0); draw(c); s = { cv, x0, y0, w: x1 - x0, h: y1 - y0 }; cache.set(id, s);
    if (cache.size > 900) cache.delete(cache.keys().next().value);
  }
  return s;
}
function put(ctx, s, x, y, r, flip, sx = 1, sy = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale((flip ? -1 : 1) * sx, sy); ctx.drawImage(s.cv, s.x0 * r, s.y0 * r, s.w * r, s.h * r); ctx.restore();
}
const BOX = [-1.35, -2.35, 1.35, 1.25], HEAD = [-1.95, -2.5, 1.85, 1.35];
export const coat = (ctx, ring, x, y, r, { flip = false, pat = 0, sx = 1, sy = 1 } = {}) => { const k = kindOf(ring), t = tierOf(levelOf(ring)); put(ctx, sprite(`b${k}${t}${pat}`, r, BOX, (c) => { back(c, k, t); body(c, k, t, pat); }), x, y, r, flip, sx, sy); };

// 数の字。4〜5字でもコブに収まるように、字の数で大きさを変える
export const NUM = '"Bahnschrift","DIN Alternate","Roboto Condensed","Arial Narrow",sans-serif';
export function short(n) { // 1万からは「1.6万」「104万」。4字までに切りつめる（切り捨て）
  if (n < 10000) return String(Math.floor(n)); if (n < 100000) return `${Math.floor(n / 1000) / 10}万`; if (n < 1e8) return `${Math.floor(n / 10000)}万`; if (n < 1e9) return `${Math.floor(n / 1e7) / 10}億`; return `${Math.floor(n / 1e8)}億`;
}
export function digits(ctx, text, x, y, r, color = '#2b2438') {
  const n = [...text].reduce((t, ch) => t + (ch === '.' ? 0.45 : /[万億]/.test(ch) ? 1.7 : 1), 0);
  const wide = r * 1.02 * n * 0.56, sq = Math.max(0.74, Math.min(1, (r * 1.45) / wide)), px = Math.min(r * 1.02, (r * 1.45) / (n * 0.56 * sq)), k = dpr, id = `n${text}|${color}|${Math.round(px * k)}`; let s = cache.get(id);
  if (!s) { const cv = document.createElement('canvas'), h = Math.ceil(px * k * 1.5); cv.width = Math.ceil(px * k * (n * 0.72 + 1)); cv.height = h; const c = cv.getContext('2d'); c.font = `700 ${px * k}px ${NUM}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = '#ffffffee'; c.lineWidth = px * k * 0.2; c.strokeText(text, cv.width / 2, h / 2); c.fillStyle = color; c.fillText(text, cv.width / 2, h / 2); s = { cv }; cache.set(id, s); }
  const W = (s.cv.width / k) * sq; ctx.drawImage(s.cv, x - W / 2, y - s.cv.height / k / 2, W, s.cv.height / k);
}

// ---- 1匹 ----
export const STEP = 1.6, HEADW = 1.72;
// コブの真ん中の場所。x は頭の真ん中、左向きなら右へ並ぶ
export const spot = (i, x, r, flip) => x + (flip ? -1 : 1) * (HEADW + i * STEP) * r;
export const lengthOf = (n) => (1.45 + HEADW + (n - 1) * STEP + 1.75); // 頭の先からしっぽの先まで（r の倍数）
export function monster(ctx, rs, look, x, y, r, { flip = false, t = 0, nums = true, alpha = null, bob = 1, sleepy = false, squash = null, show = null } = {}) {
  const n = rs.length, w = (i) => Math.sin(t * 2.1 + i * 0.75 + (look.ph ?? 0)) * 0.07 * r * bob;
  const a0 = ctx.globalAlpha, al = (i) => { ctx.globalAlpha = a0 * (alpha ? alpha(i) : 1); };
  const kT = kindOf(rs[n - 1]); al(n - 1);
  put(ctx, sprite(`t${kT}`, r, [-0.7, -1.4, 1.3, 1], (c) => tail(c, kT)), spot(n - 1, x, r, flip) + (flip ? -1 : 1) * 1.05 * r, y + w(n) - 0.05 * r, r, flip, 1, 1, Math.sin(t * 3 + (look.ph ?? 0)) * 0.12);
  for (let i = n - 1; i >= 0; i--) { al(i); const q = squash?.(i) ?? 1, X = spot(i, x, r, flip), Y = y + w(i); coat(ctx, rs[i], X, Y, r, { flip, pat: look.pat, sx: q, sy: 2 - q }); }
  al(0); const e = sleepy ? 1 : look.eye, k = kindOf(rs[0]), hr = r * 1.02, hy = y - 0.18 * r + w(-1);
  const blink = !sleepy && e !== 1 && (t * 0.9 + (look.ph ?? 0)) % 4.2 < 0.12;
  put(ctx, sprite(`h${k}${blink ? 7 : e}${look.mouth}`, hr, HEAD, (c) => head(c, k, blink ? 7 : e, look.mouth)), x, hy, hr, flip, 1, 1, Math.sin(t * 1.3 + (look.ph ?? 0)) * 0.03);
  if (look.acc && look.acc !== 'none') put(ctx, sprite(`a${look.acc}${look.av ?? 0}`, hr, HEAD, (c) => { if (k === 1 && !/glasses|monocle|band|flower|ribbon|goggle/.test(look.acc)) c.translate(0, 0.02); acc(c, look.acc, look.av ?? 0); }), x, hy, hr, flip);
  if (nums) for (let i = 0; i < n; i++) { al(i); digits(ctx, show?.(i) ?? short(2 ** levelOf(rs[i])), spot(i, x, r, flip), y + w(i) + 0.13 * r, r, COL[kindOf(rs[i])].line); }
  ctx.globalAlpha = a0;
}

// 見た目の受けつぎ：目は頭がわの親、口ともようは尾がわの親から。野生の子は番号から決まる
const hash = (a) => { let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0; };
export function lookOf(all, id, seed = 0, memo = new Map()) {
  if (memo.has(id)) return memo.get(id);
  const m = all[id], h = hash(id * 31 + seed * 977);
  let l;
  if (m?.p) { const A = lookOf(all, m.p[0], seed, memo), B = lookOf(all, m.p[1], seed, memo); l = { eye: A.eye, mouth: B.mouth, pat: h % 5 ? B.pat : (B.pat + 1) % PATS, acc: 'towel', av: h % 6, ph: (h % 628) / 100 }; } else l = { eye: h % EYES === 7 ? 0 : h % EYES, mouth: (h >> 4) % MOUTHS, pat: (h >> 8) % PATS, acc: 'none', av: (h >> 12) % 6, ph: (h % 628) / 100 };
  memo.set(id, l); return l;
}
export const GUARD_ACC = ['band', 'glasses', 'chef', 'cap', 'goggle', 'ribbon', 'horned', 'leafhat', 'monocle', 'flower'];
export const BOSS_ACC = ['straw', 'mush', 'night', 'sombrero', 'knit', 'crown'];
