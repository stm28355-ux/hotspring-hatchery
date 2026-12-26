// 景色：段々の白い石の温泉。場所ごとに空・遠くの山・草木・石と湯の色を変える。
// 重い絵（paint）は大きさが変わった時に1回だけ描いてためる。湯気・湯のゆらぎ・雲は毎フレーム（live）。
const TAU = Math.PI * 2;
const rnd = (s) => { let t = s >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), t | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
export const PAL = [
  { sky: ['#49b9f0', '#a7e6fb', '#fdf6d8'], stone: ['#fffdf6', '#f7ead2', '#d9bd94'], line: '#a5815a', water: ['#c9fbf3', '#5fdcd9', '#1fa9c2'], deck: ['#e0a868', '#a86a37'], ink: '#4b3a2c' },
  { sky: ['#6cc7d8', '#c9f0dc', '#f6f9d0'], stone: ['#fdfdf0', '#e9ecd0', '#b9bd8b'], line: '#7f8455', water: ['#d6fbdf', '#6fdcb2', '#209b8b'], deck: ['#c99a62', '#7d5a35'], ink: '#36422a' },
  { sky: ['#1c2560', '#4b4a9c', '#c78bc4'], stone: ['#dfe3ff', '#b4b9e8', '#7577b8'], line: '#494a86', water: ['#bdf7ff', '#53c5ec', '#2b66c9'], deck: ['#8d78b8', '#54437e'], ink: '#23214d', night: true },
  { sky: ['#f59a58', '#fccb7c', '#fff0be'], stone: ['#fff6e2', '#f6d9ac', '#d09a62'], line: '#955f35', water: ['#d8fbf0', '#67d9c8', '#1d9fa6'], deck: ['#cf8147', '#874a26'], ink: '#563019' },
  { sky: ['#8db9ea', '#d5e4fa', '#ffe3ea'], stone: ['#ffffff', '#e7effa', '#aebfdc'], line: '#7287ad', water: ['#dffcff', '#7bdcf0', '#2f9ccf'], deck: ['#b98a6a', '#76503a'], ink: '#33425f' },
  { sky: ['#5a2350', '#c8483f', '#ffb45e'], stone: ['#ffeeda', '#e9bf9b', '#a86a56'], line: '#6b3a38', water: ['#fff1c4', '#58d6cf', '#147f9b'], deck: ['#9c5a44', '#5c2f2b'], ink: '#451f24', night: true },
];
const path = (c, f) => { c.beginPath(); f(c); c.closePath(); };
const fill = (c, f, col, line, w = 2) => { path(c, f); if (col) { c.fillStyle = col; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); } };
const lg = (c, y0, y1, cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };

// ゆがんだ丸（湯船のふち）
export const rim = (x, y, rx, ry, seed, by = 0.035) => (c) => { const N = 40; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, d = 1 + by * (Math.sin(a * 5 + seed) + Math.sin(a * 9 + seed * 2.3) * 0.6); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d); } };

// 湯船1つ：石のたれ下がる壁・白いふち・湯
export function basin(c, b, p, seed, { water = p.water, empty = false } = {}) {
  const { x, y, rx, ry, drop } = b, r = rnd(seed * 77 + 5);
  // 壁（つらら石のように、すじが下へたれる）
  const n = Math.max(6, Math.round(rx / 15)), low = [];
  for (let i = 0; i <= n; i++) low.push(drop * (0.55 + r() * 0.5));
  path(c, (z) => { z.moveTo(x - rx * 1.05, y); for (let i = 0; i <= n; i++) { const u = i / n, X = x - rx * 1.05 + u * rx * 2.1, e = Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) * ry * 1.1, Y = y + e + low[i], X1 = x - rx * 1.05 + ((i + 0.5) / n) * rx * 2.1; z.lineTo(X, y + e + low[i] * 0.35); if (i < n) z.quadraticCurveTo((X + X1) / 2, Y + 4, X1, y + e + low[i] * 0.4); } z.lineTo(x + rx * 1.05, y); });
  c.fillStyle = lg(c, y, y + ry + drop, [p.stone[0], p.stone[1], p.stone[2]]); c.fill(); c.strokeStyle = `${p.line}88`; c.lineWidth = 1.5; c.stroke();
  c.save(); c.clip(); for (let i = 0; i < n * 2; i++) { const X = x - rx + r() * rx * 2, u = (X - x) / rx, e = Math.sqrt(Math.max(0, 1 - u * u)) * ry; c.strokeStyle = i % 3 ? `${p.stone[2]}66` : `${water[1]}66`; c.lineWidth = 1.5 + r() * 3; c.beginPath(); c.moveTo(X, y + e); c.quadraticCurveTo(X + (r() - 0.5) * 5, y + e + drop * 0.4, X + (r() - 0.5) * 4, y + e + drop * (0.4 + r() * 0.6)); c.stroke(); } c.restore();
  // ふち
  fill(c, rim(x, y, rx * 1.05, ry * 1.14, seed), p.stone[0], p.line, 2);
  c.save(); path(c, rim(x, y + ry * 0.05, rx * 0.97, ry * 0.98, seed + 1)); c.fillStyle = lg(c, y - ry, y + ry, [p.stone[2], p.stone[1]]); c.fill(); c.restore();
  // 湯
  const g = c.createRadialGradient(x, y + ry * 0.2, ry * 0.2, x, y, rx); g.addColorStop(0, water[2]); g.addColorStop(0.55, water[1]); g.addColorStop(1, water[0]);
  path(c, rim(x, y + ry * 0.1, rx * 0.95, ry * 0.92, seed + 1)); c.fillStyle = empty ? p.stone[1] : g; c.fill(); c.strokeStyle = `${water[0]}`; c.lineWidth = 2; c.stroke();
}
// 草木・飾り
const palm = (c, x, y, s, k = '#2fa35a', lean = 0.25) => {
  c.strokeStyle = '#8a5a34'; c.lineWidth = s * 0.11; c.lineCap = 'round'; const tx = x + lean * s, ty = y - s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * s * 0.1, y - s * 0.6, tx, ty); c.stroke();
  c.strokeStyle = '#a97445'; c.lineWidth = s * 0.05; c.stroke();
  for (const a of [-2.9, -2.35, -1.75, -1.15, -0.55, 0.05]) { const X = tx + Math.cos(a) * s * 0.62, Y = ty + Math.sin(a) * s * 0.4 + s * 0.12; fill(c, (z) => { z.moveTo(tx, ty); z.quadraticCurveTo((tx + X) / 2, Math.min(ty, Y) - s * 0.28, X, Y); z.quadraticCurveTo((tx + X) / 2, Math.min(ty, Y) - s * 0.03, tx, ty); }, k, '#1c6b3c', 1.5); }
  for (const d of [-0.06, 0.05]) fill(c, (z) => z.arc(tx + d * s, ty + s * 0.05, s * 0.055, 0, TAU), '#8a4b2a', '#4e2a18', 1);
};
const bush = (c, x, y, s, k, line, fl, r) => {
  fill(c, (z) => { z.moveTo(x - s, y); for (let i = 0; i < 6; i++) { const a = Math.PI + (i / 5) * Math.PI; z.quadraticCurveTo(x + Math.cos(a - 0.3) * s * 1.18, y + Math.sin(a - 0.3) * s * 0.92, x + Math.cos(a) * s, y + Math.sin(a) * s * 0.75); } }, k, line, 1.5);
  if (fl) for (let i = 0; i < 5; i++) { const X = x + (r() - 0.5) * s * 1.5, Y = y - s * (0.15 + r() * 0.42), q = s * 0.12; for (let j = 0; j < 5; j++) fill(c, (z) => z.arc(X + Math.cos(j * 1.257) * q, Y + Math.sin(j * 1.257) * q, q * 0.72, 0, TAU), fl); fill(c, (z) => z.arc(X, Y, q * 0.5, 0, TAU), '#ffe36b'); }
};
const pine = (c, x, y, s, k, line, snow) => { fill(c, (z) => z.rect(x - s * 0.06, y - s * 0.2, s * 0.12, s * 0.22), '#6a4a34'); for (let i = 0; i < 3; i++) { const w = s * (0.36 - i * 0.08), Y = y - s * (0.14 + i * 0.27); fill(c, (z) => { z.moveTo(x - w, Y); z.lineTo(x, Y - s * 0.42); z.lineTo(x + w, Y); z.quadraticCurveTo(x, Y + s * 0.09, x - w, Y); }, k, line, 1.5); if (snow) fill(c, (z) => { z.moveTo(x - w * 0.55, Y - s * 0.17); z.lineTo(x, Y - s * 0.42); z.lineTo(x + w * 0.55, Y - s * 0.17); z.quadraticCurveTo(x + w * 0.2, Y - s * 0.09, x, Y - s * 0.17); z.quadraticCurveTo(x - w * 0.2, Y - s * 0.09, x - w * 0.55, Y - s * 0.17); }, '#fff'); } };
const cactus = (c, x, y, s) => { c.lineCap = 'round'; for (const [w, col] of [[0.26, '#2f6b3c'], [0.2, '#5fae58']]) { c.strokeStyle = col; c.lineWidth = s * w; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s); c.moveTo(x, y - s * 0.42); c.quadraticCurveTo(x - s * 0.36, y - s * 0.4, x - s * 0.34, y - s * 0.72); c.moveTo(x, y - s * 0.3); c.quadraticCurveTo(x + s * 0.38, y - s * 0.3, x + s * 0.34, y - s * 0.6); c.stroke(); } fill(c, (z) => z.arc(x + s * 0.02, y - s * 1.1, s * 0.09, 0, TAU), '#ff6fa0', '#8a2d55', 1); };
const mount = (c, x, y, w, h, col, line, cap) => { fill(c, (z) => { z.moveTo(x - w, y); z.quadraticCurveTo(x - w * 0.3, y - h * 0.55, x - w * 0.1, y - h); z.quadraticCurveTo(x, y - h * 1.04, x + w * 0.13, y - h * 0.97); z.quadraticCurveTo(x + w * 0.35, y - h * 0.5, x + w, y); }, col, line, 1.5); if (cap) fill(c, (z) => { z.moveTo(x - w * 0.24, y - h * 0.72); z.quadraticCurveTo(x - w * 0.15, y - h * 0.86, x - w * 0.1, y - h); z.quadraticCurveTo(x, y - h * 1.04, x + w * 0.13, y - h * 0.97); z.quadraticCurveTo(x + w * 0.2, y - h * 0.86, x + w * 0.26, y - h * 0.7); z.lineTo(x + w * 0.12, y - h * 0.8); z.lineTo(x + w * 0.03, y - h * 0.68); z.lineTo(x - w * 0.08, y - h * 0.8); }, cap); };

function backdrop(c, w, h, i, p, r) {
  c.fillStyle = lg(c, 0, h * 0.62, p.sky); c.fillRect(0, 0, w, h);
  const hz = h * 0.4;
  if (i === 0) { // 海
    const g = c.createRadialGradient(w * 0.53, h * 0.1, 5, w * 0.53, h * 0.1, h * 0.4); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.18, '#fff3b0aa'); g.addColorStop(1, '#fff3b000'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = lg(c, hz * 0.62, h * 0.62, ['#2fa5df', '#4fd0e6', '#b6f4e8']); c.fillRect(0, hz * 0.62, w, h); for (let j = 0; j < 46; j++) { c.fillStyle = '#ffffff66'; const y = hz * 0.65 + r() * h * 0.16; c.fillRect(r() * w, y, 12 + r() * 40, 1.5); }
    mount(c, w * 0.5, hz * 0.64, w * 0.06, h * 0.07, '#7bbfa9', '#4f927f'); mount(c, w * 0.43, hz * 0.64, w * 0.035, h * 0.04, '#8accb4', '#4f927f');
  } else if (i === 1) { for (const [y, k, l] of [[0.24, '#a9dcb0', '#86bd92'], [0.31, '#7cc58b', '#58a06c'], [0.4, '#58ad68', '#3b8450']]) for (let x = -0.05; x < 1.1; x += 0.13) mount(c, w * (x + r() * 0.05), h * (y + 0.12), w * 0.13, h * (0.13 + r() * 0.08), k, l); for (const x of [0.485, 0.505]) { c.fillStyle = '#f2ffff'; c.fillRect(w * x, h * 0.2, w * 0.008, h * 0.3); } }
  else if (i === 2) { for (let j = 0; j < 150; j++) { c.globalAlpha = 0.35 + r() * 0.65; c.fillStyle = ['#fff', '#ffe9a8', '#bfe4ff'][j % 3]; const s = r() < 0.1 ? 2.4 : 1.2; c.beginPath(); c.arc(r() * w, r() * h * 0.45, s, 0, TAU); c.fill(); } c.globalAlpha = 0.18; c.fillStyle = '#fff'; for (let j = 0; j < 60; j++) { c.beginPath(); c.arc(w * (0.3 + j * 0.011) + r() * 30, h * (0.34 - j * 0.005) + r() * 40, 12 + r() * 26, 0, TAU); c.fill(); } c.globalAlpha = 1; fill(c, (z) => z.arc(w * 0.515, h * 0.1, h * 0.052, 0, TAU), '#fff6cf'); fill(c, (z) => z.arc(w * 0.53, h * 0.088, h * 0.043, 0, TAU), '#27306e'); for (const x of [0.1, 0.4, 0.62, 0.9]) mount(c, w * x, h * 0.46, w * 0.2, h * (0.15 + r() * 0.1), '#4a4793', '#38357a'); }
  else if (i === 3) { fill(c, (z) => z.arc(w * 0.52, h * 0.14, h * 0.07, 0, TAU), '#fff6cf'); for (const [x, s, q] of [[0.05, 0.2, 0.2], [0.36, 0.13, 0.17], [0.58, 0.16, 0.2], [0.93, 0.2, 0.24]]) { fill(c, (z) => { z.moveTo(w * (x - s / 2), h * 0.5); z.lineTo(w * (x - s * 0.36), h * (0.42 - q)); z.lineTo(w * (x + s * 0.32), h * (0.41 - q)); z.lineTo(w * (x + s / 2), h * 0.5); }, '#df8a52', '#b4603a', 2); for (let k = 1; k < 4; k++) { c.fillStyle = k % 2 ? '#c96f42' : '#eca063'; c.fillRect(w * (x - s * 0.38), h * (0.42 - q + k * 0.05), w * s * 0.75, h * 0.014); } } }
  else if (i === 4) { for (const [x, s, q] of [[0.12, 0.26, 0.34], [0.45, 0.2, 0.26], [0.68, 0.24, 0.34], [0.95, 0.22, 0.28]]) mount(c, w * x, h * 0.52, w * s, h * q, '#93a9d4', '#6f86b6', '#ffffff'); for (let j = 0; j < 14; j++) pine(c, w * (j / 13), h * 0.45 + r() * 12, h * (0.1 + r() * 0.05), '#4c7f86', '#335a66', true); }
  else { mount(c, w * 0.52, h * 0.55, w * 0.32, h * 0.44, '#6d2f3c', '#451b28'); fill(c, (z) => { z.moveTo(w * 0.49, h * 0.115); z.quadraticCurveTo(w * 0.52, h * 0.15, w * 0.562, h * 0.125); z.lineTo(w * 0.585, h * 0.27); z.lineTo(w * 0.556, h * 0.22); z.lineTo(w * 0.542, h * 0.36); z.lineTo(w * 0.52, h * 0.21); z.lineTo(w * 0.5, h * 0.3); }, '#ff8a2f', '#ffd35c', 2); for (const x of [0.02, 0.98]) mount(c, w * x, h * 0.52, w * 0.2, h * 0.24, '#8a3a40', '#5a2330'); for (let j = 0; j < 40; j++) { c.fillStyle = '#ffd37a'; c.globalAlpha = 0.3 + r() * 0.6; c.fillRect(r() * w, r() * h * 0.5, 2, 2); } c.globalAlpha = 1; }
}
const greens = [['#4fbf6b', '#26824a', '#ff7fa6'], ['#5fb84f', '#2f7a34', '#fff1a0'], ['#5a63b8', '#363a80', '#ffd36b'], ['#8fae4c', '#5b7430', '#ff8ab0'], ['#7fb7a4', '#4d8576', '#ffffff'], ['#8a5a4a', '#55302b', '#ffb03d']];

// 全部の絵を1枚に描く。L は view.js の置き場所
export function paint(c, w, h, i, L) {
  const p = PAL[i], r = rnd(i * 991 + 7);
  backdrop(c, w, h, i, p, r);
  // 白い石の丘：段々の帯をかさねる
  const ground = (x0, x1, top, n, seed) => { for (let q = 0; q < n; q++) { const y = top + ((h * 1.05 - top) * q) / n, s = rnd(seed + q * 13); path(c, (z) => { z.moveTo(x0, h * 1.1); z.lineTo(x0, y + s() * 14); let x = x0; while (x < x1) { const step = w * (0.022 + s() * 0.03), nx = Math.min(x1, x + step); z.quadraticCurveTo((x + nx) / 2, y + 12 + s() * 12, nx, y + s() * 8 + Math.sin(nx / w * 9 + q) * 9); x = nx; } z.lineTo(x1, h * 1.1); }); c.fillStyle = lg(c, y, y + (h - top) / n * 1.6, [p.stone[0], p.stone[1], p.stone[2]]); c.fill(); c.strokeStyle = `${p.line}55`; c.lineWidth = 1.5; c.stroke(); } };
  ground(-20, w + 20, h * 0.37, 7, 40 + i);
  // 左の山（ぬしの湯へ上る）
  path(c, (z) => { z.moveTo(-10, h); z.lineTo(-10, h * 0.2); z.quadraticCurveTo(w * 0.06, h * 0.17, w * 0.1, h * 0.21); z.quadraticCurveTo(w * 0.36, h * 0.2, w * 0.43, h * 0.27); z.quadraticCurveTo(w * 0.47, h * 0.42, w * 0.485, h * 0.6); z.quadraticCurveTo(w * 0.5, h * 0.85, w * 0.52, h); }); c.fillStyle = lg(c, h * 0.18, h, [p.stone[0], p.stone[1], p.stone[2]]); c.fill(); c.strokeStyle = p.line; c.lineWidth = 2; c.stroke();
  c.save(); c.clip(); for (let q = 0; q < 9; q++) { const y = h * (0.3 + q * 0.085); c.strokeStyle = `${p.line}33`; c.lineWidth = 3; c.beginPath(); for (let x = -10; x < w * 0.54; x += w * 0.02) c.lineTo(x, y + Math.abs(Math.sin(x / w * 60 + q * 2)) * 9 + Math.sin(x / w * 12 + q) * 8); c.stroke(); } c.restore();
  const [gk, gl, fl] = greens[i];
  const green = (x, y, s) => { if (i === 0) { palm(c, x, y, s * 2.3, '#35b064', r() - 0.4); bush(c, x + s * 0.3, y + 4, s * 0.6, gk, gl, fl, r); } else if (i === 3) { cactus(c, x, y, s * 1.7); bush(c, x + s * 0.8, y + 3, s * 0.4, gk, gl, fl, r); } else if (i === 4) { pine(c, x, y, s * 2.2, '#5c9a94', '#2f5f66', true); } else if (i === 2) { pine(c, x, y, s * 2.1, '#3f4796', '#262b66'); bush(c, x + s * 0.6, y + 3, s * 0.45, gk, gl, fl, r); } else if (i === 5) { bush(c, x, y, s * 0.8, gk, gl, fl, r); fill(c, (z) => { z.moveTo(x - s, y + 5); z.lineTo(x - s * 0.7, y - s * 0.9); z.lineTo(x - s * 0.2, y - s * 0.4); z.lineTo(x + s * 0.1, y + 5); }, '#5a3238', '#34191f', 2); } else { pine(c, x, y, s * 1.8, '#4aa257', '#256b35'); bush(c, x + s * 0.7, y + 3, s * 0.6, gk, gl, fl, r); } };
  green(w * 0.462, h * 0.31, h * 0.07); green(w * 0.02, h * 0.235, h * 0.05);
  // 番人の湯・まる湯（奥から手前へ）
  const all = [L.boss, ...L.foes, L.maru].sort((a, b) => a.y - b.y); all.forEach((b, q) => { basin(c, b, p, i * 10 + q + 1); });
  // 手持ちの大きな湯
  basin(c, L.bath, p, i * 10 + 40);
  // 入口の木の台
  const d = L.deck; for (let q = 0; q < 6; q++) { const X = d.x + (d.w * (q + 0.5)) / 6; fill(c, (z) => z.rect(X - 4, d.y + d.h * 0.7, 8, d.h * 0.9), p.deck[1], p.ink, 1.5); }
  fill(c, (z) => z.roundRect(d.x, d.y, d.w, d.h, 6), p.deck[0], p.ink, 2); for (let q = 1; q < 4; q++) { c.strokeStyle = `${p.deck[1]}aa`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(d.x + 3, d.y + (d.h * q) / 4); c.lineTo(d.x + d.w - 3, d.y + (d.h * q) / 4); c.stroke(); }
  green(w * 0.985, h * 0.33, h * 0.055); bush(c, w * 0.495, h * 0.985, h * 0.05, gk, gl, fl, r); bush(c, w * 0.012, h * 0.99, h * 0.055, gk, gl, fl, r);
  if (i === 4) { c.fillStyle = '#ffffff'; for (const b of all) { path(c, (z) => { z.ellipse(b.x - b.rx * 0.6, b.y - b.ry * 1.02, b.rx * 0.3, b.ry * 0.16, -0.12, 0, TAU); }); c.fill(); } }
}

// 毎フレーム：湯のゆらぎと湯気
export function shimmer(c, b, t, p, k = 1) {
  c.save(); path(c, rim(b.x, b.y + b.ry * 0.1, b.rx * 0.94, b.ry * 0.9, 3)); c.clip(); c.lineWidth = 2; c.lineCap = 'round';
  const n = Math.max(4, Math.round(b.rx / 22));
  for (let i = 0; i < n * 2; i++) { const u = ((i * 0.618) % 1) * 2 - 1, v = ((i * 0.382 + 0.2) % 1) * 2 - 1, X = b.x + u * b.rx * 0.86 + Math.sin(t * 0.7 + i) * 5, Y = b.y + v * b.ry * 0.75, l = 9 + (i % 4) * 5, a = 0.25 + 0.25 * Math.sin(t * 1.4 + i * 1.7); c.strokeStyle = `rgba(255,255,255,${(a * k).toFixed(3)})`; c.beginPath(); c.moveTo(X - l, Y); c.quadraticCurveTo(X, Y - 3.5, X + l, Y); c.stroke(); }
  c.restore();
}
let puffPic = null;
function puff() { if (puffPic) return puffPic; puffPic = document.createElement('canvas'); puffPic.width = puffPic.height = 128; const c = puffPic.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.5, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return puffPic; }
export function steam(c, b, t, k = 0.5, n = 4, high = 1) { const s = puff(), a0 = c.globalAlpha; for (let i = 0; i < n; i++) { const u = (t * 0.13 + i / n + (b.x % 97) / 97) % 1, X = b.x + Math.sin(i * 2.4 + b.y) * b.rx * 0.65 + Math.sin(t * 0.8 + i * 2) * 8, Y = b.y - u * 70 * high, R = 20 + u * 38; c.globalAlpha = a0 * k * Math.sin(u * Math.PI); c.drawImage(s, X - R, Y - R, R * 2, R * 2); } c.globalAlpha = a0; }
// 湯につかる：体の下の方に湯をかぶせる
export function soak(c, x0, x1, y, r, p, t) {
  c.save(); c.globalAlpha = 0.72; path(c, (z) => { z.moveTo(x0, y); const n = Math.max(4, Math.round((x1 - x0) / 16)); for (let i = 1; i <= n; i++) { const X = x0 + ((x1 - x0) * i) / n; z.lineTo(X, y + Math.sin(X / 9 + t * 2) * 1.6); } z.quadraticCurveTo(x1 + r * 0.6, y + r * 0.55, x1 - r * 0.4, y + r * 0.85); z.lineTo(x0 + r * 0.4, y + r * 0.85); z.quadraticCurveTo(x0 - r * 0.6, y + r * 0.55, x0, y); }); c.fillStyle = lg(c, y, y + r * 0.85, [p.water[1], `${p.water[1]}00`]); c.fill(); c.globalAlpha = 0.9; c.strokeStyle = '#ffffffcc'; c.lineWidth = 1.6; c.beginPath(); for (let X = x0; X <= x1; X += 8) c.lineTo(X, y + Math.sin(X / 9 + t * 2) * 1.6); c.stroke(); c.restore();
}
export const blob = puff;
