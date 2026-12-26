// 音：木琴（マリンバ）・手桶のカポーン・湯のちゃぽん・ウクレレ。前のゲームの音は使っていない
import { noise, play, setSounds, tone, makeTune } from './audio.js';
const N = (n) => 440 * 2 ** ((n - 69) / 12);
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91];
const mari = (n, at = 0, v = 0.4) => { tone(N(n), at, 0.42, { type: 'sine', vol: v }); tone(N(n + 24), at, 0.09, { type: 'sine', vol: v * 0.35 }); };
const kapo = (at = 0, v = 0.5) => { for (const [d, k] of [[0, 1], [0.17, 0.3], [0.33, 0.12]]) { tone(520, at + d, 0.16, { type: 'sine', vol: v * k, slide: 0.72 }); tone(1130, at + d, 0.05, { type: 'triangle', vol: v * 0.4 * k }); } };
const chapo = (at = 0, v = 0.35) => { tone(300, at, 0.12, { type: 'sine', vol: v, slide: 2.5 }); noise(at, 0.22, { f: 1500, to: 500, vol: v * 0.45 }); };
setSounds({
  pick: () => mari(76, 0, 0.3), link: () => { mari(76, 0, 0.3); mari(83, 0.07, 0.3); }, off: () => mari(67, 0, 0.22), tap: () => kapo(0, 0.32),
  join: () => { chapo(0, 0.5); chapo(0.08, 0.3); },
  fuse: (n) => { const i = Math.min(SCALE.length - 1, n + 1); mari(SCALE[i], 0, 0.55); mari(SCALE[Math.max(0, i - 2)], 0.02, 0.3); if (n > 3) noise(0, 0.12, { f: 3000, to: 6000, vol: 0.1 }); },
  up: (n) => { for (let i = 0; i < 4; i++) mari(72 + n * 2 + i * 4, i * 0.05, 0.42); }, power: () => { noise(0, 0.4, { f: 700, to: 2600, vol: 0.2 }); mari(79, 0.1); },
  name: () => { mari(72, 0); mari(76, 0.07); mari(79, 0.14); }, fresh: () => { [72, 76, 79, 84, 88].forEach((n, i) => mari(n, i * 0.08, 0.5)); }, splash: () => { chapo(0, 0.55); kapo(0.1, 0.3); },
  rush: () => { noise(0, 0.45, { f: 400, to: 1700, vol: 0.8 }); tone(180, 0, 0.4, { type: 'triangle', vol: 0.25, slide: 2 }); }, hit: (n) => { tone(170, 0, 0.13, { type: 'sine', vol: 0.75, slide: 0.45 }); noise(0, 0.07, { f: 1400, vol: 0.3 }); if (n === 2) { mari(84, 0.02, 0.45); mari(91, 0.06, 0.35); } }, pop: () => { tone(420, 0, 0.09, { type: 'triangle', vol: 0.4, slide: 2.2 }); },
  win: () => { [67, 72, 76, 79].forEach((n, i) => mari(n, i * 0.1, 0.5)); kapo(0.42, 0.45); }, boss: () => { [60, 64, 67, 72, 67, 72, 76, 84].forEach((n, i) => mari(n, i * 0.12, 0.55)); kapo(1.0, 0.5); chapo(1.05, 0.5); },
  lose: () => { [67, 64, 60, 55].forEach((n, i) => mari(n, i * 0.22, 0.38)); }, warm: () => { noise(0, 0.6, { f: 500, to: 2400, vol: 0.2 }); [76, 81, 88].forEach((n, i) => mari(n, 0.1 + i * 0.09, 0.4)); }, undo: () => { mari(74, 0, 0.3); mari(69, 0.08, 0.3); }, no: () => { tone(190, 0, 0.1, { type: 'triangle', vol: 0.3 }); }, fog: () => { noise(0, 1.1, { f: 900, to: 3600, vol: 0.16, q: 0.5 }); kapo(0.15, 0.55); },
});
export { play };
// 流れる音：ウクレレの刻み（和音4つ）と、木琴の節。場所ごとに高さ・速さ・節がちがう。16小節ごとに2小節休む
const CH = { I: [60, 64, 67, 72], IV: [60, 65, 69, 72], V: [59, 62, 67, 74], vi: [57, 60, 64, 72], ii: [62, 65, 69, 74], iii: [59, 64, 67, 71] };
const SONGS = [
  { b: 0.23, up: 0, ch: ['I', 'vi', 'IV', 'V'], m: '4.67.6.4.24..2..|1.24.4.2.1.6....|4.67.9.7.64..2..|2.42.1.2.4......' },
  { b: 0.25, up: 5, ch: ['I', 'IV', 'I', 'V'], m: '1..2.4..6..4.2..|4..6.7..6..4....|1..2.4..6..7.9..|7..6.4..2..1....' },
  { b: 0.3, up: -2, ch: ['vi', 'IV', 'I', 'V'], m: '6...4...2.4.....|1...2...4.......|6...7...9.7.6...|4...2...1.......' },
  { b: 0.21, up: 2, ch: ['I', 'I', 'IV', 'V'], m: '4.4.6.4.2.2.4...|1.1.2.4.6.......|7.7.6.4.6.6.4...|2.4.2.1.2.......' },
  { b: 0.27, up: 7, ch: ['I', 'iii', 'IV', 'V'], m: '7..6..4.6.......|4..2..1.2.......|7..9..11.9.7....|6..4..2.1.......' },
  { b: 0.2, up: -3, ch: ['vi', 'V', 'IV', 'V'], m: '6.6.7.6.4.6.7...|6.4.2.4.........|9.9.11.9.7.9....|7.6.4.6.7.......' },
];
const parsed = SONGS.map((s) => ({ ...s, n: s.m.split('|').map((bar) => { const o = []; const t = bar.replace(/11/g, 'B'); for (const ch of t.padEnd(16, '.').slice(0, 16)) o.push(ch === '.' ? 0 : ch === 'B' ? 11 : Number(ch)); return o; }) }));
let song = 0;
const tune = makeTune({ beat: () => parsed[song].b, play: (i, at, voice) => {
  const S = parsed[song], bar = Math.floor(i / 16) % 18, q = i % 16; if (bar >= 16) return;
  const ch = CH[S.ch[bar % 4]], pl = [0, 0, 1, 0, 1, 0, 1, 1][q % 8] && q % 2 === 0;
  if (q % 8 === 0) voice(N(ch[0] - 12 + S.up), at, 0.5, { type: 'triangle', vol: 0.3 });
  if (pl || q % 8 === 7) ch.slice(1).forEach((n, k) => voice(N(n + S.up), at + k * 0.012, 0.16, { type: 'triangle', vol: 0.1, attack: 0.004 }));
  const m = S.n[bar % 4][q]; if (m && bar >= 2 && !(bar % 8 === 7)) { const f = N(SCALE[m - 1] + 12 + S.up); voice(f, at, 0.5, { type: 'sine', vol: 0.24, attack: 0.005 }); voice(f * 4, at, 0.07, { type: 'sine', vol: 0.05, attack: 0.003 }); }
} });
export const setSong = (n) => { if (n !== song) { song = n; tune.start(); } };
export const tickSong = () => tune.tick();
