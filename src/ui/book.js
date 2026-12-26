// 図鑑：36種類。頭の種（行）×しっぽの種（列）。まだの子は影で見せ、どのコブで生まれるかは行と列で分かる
import { openDialog } from './dialog.js';
import { ring } from '../core/rules.js';
import { SPECIES } from '../core/names.js';
import { coat, monster } from './look.js';
import { text } from './view.js';
export function openBook(seen) {
  openDialog({ title: `図鑑　${seen.length} / 36`, kind: 'book', body: (el) => {
    el.innerHTML = '<div class="zu"><p>頭のコブ（左）と、しっぽのコブ（上）で、種類が決まる。3種類生まれるごとに、湯の花が1つ咲く</p><canvas></canvas></div>'; const cv = el.querySelector('canvas'), W = 1000, H = 560, k = 2; cv.width = W * k; cv.height = H * k; const c = cv.getContext('2d'); c.scale(k, k);
    const X = (j) => 62 + j * 156, Y = (i) => 52 + i * 85; for (let j = 0; j < 6; j++) coat(c, ring(j, 3), X(j) + 76, 24, 17); for (let i = 0; i < 6; i++) coat(c, ring(i, 3), 27, Y(i) + 38, 17);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const id = i * 6 + j, on = seen.includes(id), x = X(j), y = Y(i); c.beginPath(); c.roundRect(x, y, 150, 79, 6); c.fillStyle = on ? ['#dff3ff', '#e3f7d6', '#ffe6d6', '#fff5cc', '#e2e4f4', '#fbe3f4'][i] : '#e9e4d8'; c.fill(); const rs = [ring(i, 3), ring(i, 2), ring(j, 2)], L = { eye: (i + j * 2) % 6, mouth: (i * 2 + j) % 6, pat: (i + j) % 5, acc: 'none', ph: id }; c.save(); if (!on) { c.filter = 'brightness(0) opacity(0.18)'; } monster(c, rs, L, x + 30, y + 38, 15.5, { t: 0, nums: false }); c.restore(); if (on) text(c, SPECIES[id], x + 75, y + 68, 13, '#4b3a2c'); }
  } });
}
