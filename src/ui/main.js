// 画面の入口。心臓部（core）を呼び、canvas に描く。押す所は view.js が毎フレーム返す V.hits（場所と名前つき）
import * as G from '../core/game.js';
import { POOLS, breed, fits, parse, ring as ringOf, speciesOf, sumOf } from '../core/rules.js';
import { PLACES } from '../core/places.js';
import { BOSSES } from '../core/names.js';
import { SEEDS, starDays, starsOf } from '../core/seeds.js';
import { VERSION } from '../version.js';
import { TEST, SCENE, SCENES, scene, now, loop } from './test.js';
import { load, save, wipe, loadSettings, saveSettings, loadRecords, saveRecords, addCount, setMax, exportText, importText } from './store.js';
import { wake, setAudio } from './audio.js';
import { play, setSong, tickSong } from './sounds.js';
import { openDialog, closeDialog, dialogOpen, setDialogFace } from './dialog.js';
import { openGlossary } from './glossary.js';
import { openBook } from './book.js';
import { startPlaylog, exportPlaylog, runStart, runResume, runInput, note } from './playlog.js';
import { menuTick, pad, startMenu } from './menu.js';
import { nextOf } from './near.js';
import { nudge, watch } from '../core/features.js';
import { fitCanvas } from './canvas.js';
import { flag, flower, makeView, poolIcon, stool, text, FONT } from './view.js';
import { ancestors, birthPlan, drawBirth, drawFight, drawFog, drawMap, drawMatch, drawTree, fightPlan } from './show.js';
import { BOSS_ACC, coat, digits, monster, setDpr, star } from './look.js';
import { steam } from './scenery.js';
import { man, time } from './format.js';

const $ = (q) => document.querySelector(q), TAU = Math.PI * 2;
const cv = $('#cv'), V = makeView(cv);
const pic = fitCanvas(cv, () => {}); setDpr(pic.k); addEventListener('resize', () => setTimeout(dress, 60));
const settings = loadSettings(); settings.fast ??= false; setAudio(settings);
let rec = loadRecords(); rec.best ??= {}; rec.book ??= []; rec.turn ??= {};
let runs = load() ?? { v: G.SAVE_VERSION, at: null, runs: {} }; // 場所ごとの、遊んでいる途中の回 { seed, par, acts }

let screen = 'title', s = null, hist = [], step = null, par = 9, T = 0, lapStart = now();
let anim = null, match = null, fog = { k: 1, going: false, at: null }, intro = null, news = null, treeAt = 0, starNow = 0, late = null;
const ui = { sel: { a: null, b: null }, hover: null, hop: new Map(), hide: new Set(), spots: new Map(), can: [], pairs: new Set(), leaver: null, drag: null, anim: null, star: null, hand: null };
let mouse = null, focusRing = null;

// ---- 回を始める・続ける・残す ----
function open(place, r, fresh) {
  hist = []; step = G.stepper(hist); s = G.newGame({ place, seed: r.seed }); par = r.par;
  for (const a of r.acts) s = step(s, a);
  runs.runs[place] = r; runs.at = place; if (fresh) runStart(r.seed, s, { opt: { place } }); else runResume(s, r.seed);
  Object.assign(ui, { sel: { a: null, b: null }, hop: new Map(), hide: new Set(), spots: new Map(), drag: null, leaving: null }); anim = match = news = null; ui.star = starDays(par, s.days); lapStart = now(); refresh(); setSong(place);
}
function begin(place, same = false) {
  const l = SEEDS[place], k = rec.turn[place] ?? 0; const old = runs.runs[place];
  const q = same && old ? [old.seed, old.par] : l[k % l.length]; if (!same) rec.turn[place] = k + 1;
  open(place, { seed: q[0], par: q[1], acts: [] }, true); note('盤', `始める:${PLACES[place].id}:${q[0]}`); go('play'); intro = { t: 0 }; persist();
}
const persist = () => { if (s && screen !== 'result') runs.runs[s.place].acts = runs.runs[s.place].acts; save(runs); saveRecords(rec); };
const go = (to) => { screen = to; document.body.dataset.screen = to; mouse = null; ui.hover = null; focusRing = null; dress(); };
const openTo = () => { let n = 0; while (n < 5 && rec.best[n]) n++; return n; };

// 1手すすめる
function act(a) {
  const n = step(s, a); if (n === s) return false; const before = s; s = n; const l = runs.runs[s.place].acts; if (a.t === 'undo') l.pop(); else l.push(a); runInput(a, s);
  if (a.t !== 'undo') rec.miss = watch(rec.miss, before, a);
  refresh(); persist(); return true;
}
function refresh() {
  ui.can = s.foes.map((f, i) => (f.out ? null : G.bestFor(s, i))); ui.leaver = G.leaver(s); const ps = G.parents(s); ui.pairs = s.late || s.over ? new Set() : G.hints(s); ui.canWin = ui.can.findIndex((q) => q?.r.win);
  // さいしょの2回だけ、手の絵で押す所を見せる
  ui.hand = null; if ((rec.counts.breed ?? 0) < 2 && s.place === 0) { let best = null; for (const a of ps) for (const b of ps) if (a !== b) s.all[a].r.forEach((x, i) => s.all[b].r.forEach((y, j) => { if (!fits(x, y)) return; const k = breed(s.all[a].r, i, s.all[b].r, j)[0], v = k.chain * 1000 + sumOf(k.rings); if (!best || v > best.v) best = { v, a, i, b, j }; })); ui.hand = best; }
  dress();
}

// ---- 選ぶ・生む・いどむ ----
const clear = (quiet) => { if ((ui.sel.a || ui.sel.b) && !quiet) play('off'); ui.sel = { a: null, b: null }; dress(); };
function pickRing(id, i) {
  if (s.late) { say('日がくれた'); play('no'); return; }
  const { a, b } = ui.sel; ui.hop.set(id, 1);
  if (!a) { ui.sel = { a: { id, i }, b: null }; play('pick'); } else if (a.id === id) { if (a.i === i) { ui.sel = { a: null, b: null }; play('off'); } else { ui.sel = { a: { id, i }, b }; play('pick'); } } else if (b && b.id === id && b.j === i) { ui.sel = { a, b: null }; play('off'); } else { ui.sel = { a, b: { id, j: i } }; play('link'); }
  dress();
}
function swap() { const { a, b } = ui.sel; if (!a || !b) return; ui.sel = { a: { id: b.id, i: b.j }, b: { id: a.id, j: a.i } }; play('link'); dress(); }
function bathe(pool) {
  const { a, b } = ui.sel; if (!a || !b) { play('no'); say(a ? 'もう1つ、つなぐ相手のコブを押す' : 'さきに、コブを2つ押す'); return; }
  const cut = a.i, la = V.look(s, a.id), lb = V.look(s, b.id), old = new Map([...ui.spots].map(([k, o]) => [k, { ...o }]));
  if (!act({ t: 'breed', a: a.id, i: a.i, b: b.id, j: b.j, pool })) { play('no'); return; }
  ui.sel = { a: null, b: null }; const L = s.last, kid = L.kids[0]; addCount(rec, 'breed'); addCount(rec, `pool:${pool}`); setMax(rec, 'chain', kid.chain); setMax(rec, 'power', sumOf(kid.rings));
  const fresh = L.kids.map((k) => speciesOf(k.rings)).filter((q) => !rec.book.includes(q)); rec.book = [...new Set([...rec.book, ...fresh])];
  anim = { kind: 'birth', t: 0, kid, T: birthPlan(kid, pool), look: V.look(s, kid.id), looks: [la, lb], cut, fresh: L.fresh.length > 0, twin: L.kids.length > 1, ids: L.kids.map((k) => k.id), done: 0, flowers: L.flowers, gone: s.gone.filter((q) => old.has(q)).map((q) => ({ id: q, ...old.get(q), t: 0 })) }; ui.hide = new Set(anim.ids); ui.anim = anim; persist(); refresh();
}
function challenge(foe) {
  const b = ui.can[foe]; if (!b) return; const keep = ui.sel; let kid = null; ui.sel = { a: null, b: null };
  if (keep.a && keep.b && !b.r.win) { // コブを2つ選んでいて、生まれる子なら勝てる時は、その子の図を見せる（さめない湯から）
    const A = s.all[keep.a.id].r, B = s.all[keep.b.id].r; kid = G.poolsOpen(s).sort((x, y) => POOLS[x].cool - POOLS[y].cool).flatMap((pool) => breed(A, keep.a.i, B, keep.b.j, pool).map((k) => ({ pool, r: k.rings }))).find((k) => G.duel(k.r, s.foes[foe]).win) ?? null;
  }
  match = { foe, m: b.id, keep, kid }; play('tap'); setMatch();
}
function closeMatch() { if (match?.keep) ui.sel = match.keep; match = null; } // やめると、選んでいた2つのコブに戻る
function born() { const M = match; if (!M?.kid) return; closeMatch(); bathe(M.kid.pool); }
function setMatch() { const f = s.foes[match.foe], r = match.kid?.r ?? s.all[match.m].r; Object.assign(match, { mine: r, foeR: f.rings, res: G.duel(r, f), seat: f.seat, cushion: f.cushion, lm: { ...V.look(s, match.kid ? match.keep.a.id : match.m), acc: 'towel' }, lf: V.foeLook(s, match.foe), boss: !!f.boss }); match.foeRings = f.rings; dress(); }
function fight() {
  if (!match?.res.win) return; const M = match, f = s.foes[M.foe]; if (!act({ t: 'fight', m: M.m, foe: M.foe })) return; match = null; addCount(rec, 'win');
  const old = new Map([...ui.spots].map(([k, o]) => [k, { ...o }])), gone = (s.gone ?? []).filter((q) => old.has(q)).map((q) => ({ id: q, ...old.get(q), t: 0 }));
  anim = { kind: 'fight', gone, t: 0, mine: M.mine, foe: M.foeRings, lm: M.lm, lf: M.lf, res: M.res, boss: M.boss, T: fightPlan(M.res), done: 0, pool: f.pool, flower: !f.boss && !f.pool, at: V.L.foes[M.foe] ?? V.L.boss, id: f.id }; ui.hide = new Set([f.id]); ui.anim = anim; dress();
}
function endAnim() {
  const A = anim; if (!A) return; anim = null; ui.anim = null; ui.hide = new Set();
  if (A.kind === 'birth') { play('splash'); for (const id of A.ids) ui.hop.set(id, 1.6); ui.leaving = A.gone[0] ?? null; if (A.flowers) news = { t: 0, flower: A.flowers, why: '新しい種類が3つ' }; if (s.late) { play('lose'); } }
  if (A.kind === 'fight') { if (A.boss) { finish(); return; } play('splash'); ui.leaving = A.gone?.[0] ?? null; news = A.pool ? { t: 0, pool: A.pool, at: A.at } : { t: 0, flower: 1 }; ui.hop.set(A.id, 1.6); }
  refresh();
}
function undo() { if (anim) return; if (match) { closeMatch(); dress(); return; } if (ui.sel.a) { clear(); return; } if (!hist.length) return; if (act({ t: 'undo' })) { play('undo'); addCount(rec, 'undo'); news = null; } }
// 日がくれた後の「1日もどす」：力くらべもまとめて戻して、さいごの日の朝まで
function dayBack() { while (hist.length && (s.over || s.late)) act({ t: 'undo' }); play('undo'); news = null; match = null; refresh(); }
function finish() {
  const win = s.over === 'win', day = Math.min(s.day, s.days); starNow = win ? starsOf(day, starDays(par, s.days)) : 0; treeAt = T; addCount(rec, win ? 'clear' : 'over'); rec.laps.push(Math.round((now() - lapStart) / 1000));
  if (win) { const o = rec.best[s.place]; rec.best[s.place] = { stars: Math.max(o?.stars ?? 0, starNow), day: Math.min(o?.day ?? 99, day) }; play('boss'); } else play('lose');
  const r = runs.runs[s.place]; late = win ? null : G.bestFor(s, s.foes.length - 1); r.over = true; save(runs); saveRecords(rec); go('result');
}

// ---- 文とボタン ----
const ICON = { swap: '<path d="M4 9h19l-5-5M28 19H9l5 5"/>', undo: '<path d="M11 4 4 11l7 7M4 11h15a6 6 0 0 1 0 12h-7"/>', book: '<path d="M16 7C12 4 7 4 3 5v17c4-1 9-1 13 2 4-3 9-3 13-2V5c-4-1-9-1-13 2zv17"/>', help: '<path d="M10 9a6 6 0 1 1 8 6c-2 1-2 2-2 4M16 24v.5"/>', set: '<path d="M4 8h13M23 8h5M4 20h5M15 20h13"/><circle cx="20" cy="8" r="3"/><circle cx="12" cy="20" r="3"/>', map: '<path d="M3 7l8-3 10 3 8-3v17l-8 3-10-3-8 3zM11 4v17M21 7v17"/>' };
const TOOLS = [['swap', '入替'], ['undo', 'もどす'], ['book', '図鑑'], ['help', '遊び方'], ['set', '設定'], ['map', '地図']];
$('#tools').innerHTML = TOOLS.map(([id, n]) => `<button data-act="${id}" aria-label="${n}"><svg viewBox="0 0 32 28">${ICON[id]}</svg><b>${n}</b></button>`).join('');
$('#goal').textContent = G.GOAL;
let sayT = 0;
const put = (a, b) => { const x = $('#say b'), y = $('#say span'); if (x.textContent !== a) x.textContent = a; if (y.textContent !== b) y.textContent = b; };
function say(a, b = '') { put(a, b); sayT = 2.6; }
function dress() { // 文とボタンを、今の形に合わせる
  const D = document.body.dataset, acts = $('#acts'); let list = [], kind = '';
  const play1 = screen === 'play' && s; const { a, b } = ui.sel;
  if (play1 && !sayT) {
    const nt = G.nextTask(s), tip = nudge(rec.miss, s);
    if (match) put(match.kid ? '生めば、勝てる' : match.res.win ? 'この子なら 勝てる' : match.res.strong ? (match.res.over ? '長くて 席に入れない' : '座布団の色が ちがう') : 'この子では たりない', match.kid ? '生んでから、もう1度いどむ' : match.res.win ? (match.boss ? '勝つと、てっぺんの湯へ' : '勝つと、仲間になる') : '右の子を押すと替わる'); else if (a && b) put('湯を選ぶと、生まれる', ''); else if (a) put('つなぐ相手のコブを押す', '金の輪は、合体するコブ'); else if (nt.id === 'breed') put(ui.pairs.size ? 'コブを押すか、引っぱる' : '同じコブがない', tip?.tell ?? (ui.pairs.size ? 'きらきらは、合体できる' : '強い子どうしをつなぐ')); else put(nt.text, nt.id === 'late' ? 'もう生まれない。もどせる' : '旗の湯を押すと、力くらべ');
  }
  if (play1 && match) { kind = 'match'; list = [['cancel', 'やめる'], match.kid ? ['born', 'この子を 生む', true, true] : ['fight', 'いどむ', match.res.win, true]]; } else if (play1 && s.late && !anim) { kind = 'late'; list = [['dayback', '1日もどす'], ...(ui.canWin >= 0 ? [] : [['giveup', 'おわる']])]; }
  if (screen === 'result') { const win = s.over === 'win'; kind = 'result'; const n = s.place + 1; list = win ? [['again', '同じ湯をもう一度'], ['map', '地図へ'], n < 6 ? ['next', `${PLACES[n].name}へ`, true, true] : ['other', 'ちがう番人で遊ぶ', true, true]] : [['back', '1日もどす'], ['map', '地図へ'], ['again', '同じ湯をもう一度', true, true]]; }
  if (D.act !== kind) D.act = kind;
  { const z = anim || intro ? '1' : ''; if (D.moving !== z) D.moving = z; }
  { const e = $('#say i'), left = s ? s.days - s.day + 1 : 0, z = play1 && !s.late ? `あと${left}日` : ''; if (e.textContent !== z) { e.textContent = z; e.className = left <= 3 ? 'few' : ''; } }
  const two = play1 && a && b && !match && !anim; if (D.two !== (two ? '1' : '')) D.two = two ? '1' : ''; { const r = $('#say').getBoundingClientRect(); ui.tray = r.width ? { x: r.left, y: r.top, w: r.width - 6, h: r.height } : null; }
  const html = list.map(([id, n, ok = true, main]) => `<button data-act="${id}" ${main ? 'data-main' : ''} ${ok ? '' : 'disabled'}>${n}</button>`).join(''); if (acts.dataset.html !== html) { acts.dataset.html = html; acts.innerHTML = html; }
  for (const el of document.querySelectorAll('#tools button')) { const id = el.dataset.act; el.hidden = screen === 'map' && (id === 'swap' || id === 'undo' || id === 'map'); el.disabled = (id === 'swap' && !(a && b)) || (id === 'undo' && !hist.length && !a && !match); }
  if (play1) { const r = $('#read'), t = `${s.day}日め。${s.foes.filter((f) => !f.out).length}匹の相手がのこっている。手持ち ${s.bath.map((id) => man(sumOf(s.all[id].r))).join('、')}`; if (r.textContent !== t) r.textContent = t; }
}
const COMMAND = {
  swap, undo, fight, cancel: () => { closeMatch(); play('off'); dress(); }, born, book: () => openBook(rec.book), help: () => openGlossary('cycle'), set: () => openSettings(),
  map: () => { play('tap'); if (screen === 'play') saveRecords(rec); go('map'); }, giveup: () => { if (act({ t: 'end' })) finish(); }, again: () => { play('tap'); begin(s.place, true); }, dayback: () => dayBack(), next: () => { play('tap'); enterPlace(s.place + 1); }, other: () => { play('tap'); begin(s.place); },
  back: () => { runs.runs[s.place].over = false; go('play'); dayBack(); },
};
function enterPlace(i) { const r = runs.runs[i]; if (r && !r.over) { open(i, r, false); go('play'); intro = { t: 0 }; } else begin(i, false); }

function openSettings() {
  openDialog({ title: '設定', kind: 'settings', body: (el) => {
    el.innerHTML = `<div class="set"><span>効果音の大きさ</span><input type="range" min="0" max="1" step="0.05" value="${settings.volume}" data-act="volume"><span>音楽の大きさ</span><input type="range" min="0" max="1" step="0.05" value="${settings.bgm}" data-act="bgm">
      <span>音</span><div><button data-act="mute">${settings.mute ? '切っている' : '鳴らしている'}</button></div><span>生まれる動き</span><div><button data-act="fast">${settings.fast ? 'はやい' : 'ふつう'}</button></div>
      <span>保存</span><div><button data-act="export">書き出す</button><button data-act="import">読み込む</button></div><textarea data-io placeholder="書き出した文字"></textarea>
      <span>操作の記録</span><div><button data-act="playlog">ファイルに書き出す</button></div>${screen === 'play' && s ? '<span>この湯</span><div><button data-act="restart">1日めから やり直す</button></div>' : ''}<span>記録</span><div><button data-act="reset">全部消す</button></div>
      <small>生まれた子 ${rec.counts.breed ?? 0}匹・最大チェイン ${rec.max.chain ?? 0}・最大の力 ${man(rec.max.power ?? 0)}・遊んだ時間 ${time(rec.playSec)}・版 ${VERSION}</small></div>`;
    const q = (a) => el.querySelector(`[data-act=${a}]`), io = el.querySelector('[data-io]'), keep = () => { setAudio(settings); saveSettings(settings); };
    q('volume').addEventListener('input', (e) => { settings.volume = Number(e.target.value); keep(); play('pick'); }); q('bgm').addEventListener('input', (e) => { settings.bgm = Number(e.target.value); keep(); });
    q('mute').addEventListener('click', (e) => { settings.mute = !settings.mute; e.target.textContent = settings.mute ? '切っている' : '鳴らしている'; keep(); }); q('fast').addEventListener('click', (e) => { settings.fast = !settings.fast; e.target.textContent = settings.fast ? 'はやい' : 'ふつう'; keep(); });
    q('export').addEventListener('click', () => { io.value = exportText({ ...runs, rec }); io.select(); });
    q('import').addEventListener('click', () => { try { const o = importText(io.value); if (!o.runs || typeof o.runs !== 'object') throw new Error('回の記録がない'); if (o.rec) rec = { ...rec, ...o.rec }; delete o.rec; runs = o; save(runs); saveRecords(rec); closeDialog('import'); s = null; go('map'); } catch { io.value = ''; io.placeholder = 'このゲームの書き出しではないので、読み込めない'; } });
    q('restart')?.addEventListener('click', (e) => { if (e.target.dataset.sure === undefined) { e.target.dataset.sure = ''; e.target.textContent = 'もう一度押すと、1日めへ'; return; } closeDialog('restart'); begin(s.place, true); });
    q('playlog').addEventListener('click', exportPlaylog); let armed = -1e9;
    q('reset').addEventListener('click', (e) => { if (performance.now() - armed > 3000) { armed = performance.now(); e.target.textContent = 'もう一度押すと消える'; return; } wipe(); rec = { counts: {}, max: {}, playSec: 0, laps: [], miss: {}, best: {}, book: [], turn: {} }; runs = { v: G.SAVE_VERSION, at: null, runs: {} }; saveRecords(rec); closeDialog('reset'); s = null; fog = { k: 1, going: false, at: null }; go('title'); });
  } });
}
setDialogFace(({ title }) => `<header><h2>${title}</h2><button data-act="close" aria-label="閉じる">×</button></header><div data-dlg="body"></div><div data-dlg="foot"></div>`);

// ---- 入力 ----
const inside = (h, p) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h;
let hits = [];
function hitAt(p) {
  const l = hits.filter((h) => inside(h, p)); const tr = l.find((h) => h.tray); if (tr) return tr; const top = l.find((h) => h.act === 'pack') ?? null; if (top) return top;
  const r = l.filter((h) => h.act === 'ring').sort((x, y) => Math.abs(x.x + x.w / 2 - p.x) - Math.abs(y.x + y.w / 2 - p.x))[0]; if (r) return r;
  return l.find((h) => h.act === 'head') ?? l.find((h) => h.act !== 'pack' && h.act !== 'ring') ?? null;
}
const at = (e) => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
function press(h, p) {
  if (screen === 'title') { if (!fog.going) { fog.going = true; fog.at = p; play('fog'); note('盤', '湯気'); } return; }
  if (screen === 'map') { if (h?.act === 'place') { play('tap'); note('盤', `場所:${h.i}`); enterPlace(h.i); } return; }
  if (screen !== 'play') return;
  if (intro) { intro.t = Math.max(intro.t, 9); return; }
  if (anim) { hurry(); return; }
  if (match) { if (h && (h.act === 'ring' || h.act === 'head') && s.bath.includes(h.id)) { match.m = h.id; match.kid = match.keep = null; ui.hop.set(h.id, 1); play('pick'); setMatch(); } else if (h?.act === 'foe') { if (h.i !== match.foe) challenge(h.i); } return; }
  if (!h) { clear(); return; }
  note('盤', h.act === 'ring' ? `コブ:${h.id}:${h.i}` : h.act === 'pool' || h.act === 'cold' ? `湯:${h.id}` : h.act === 'foe' ? `番人:${h.i}` : `${h.act}:${h.id}`);
  sayT = 0;
  if (h.act === 'ring') pickRing(h.id, h.i); else if (h.act === 'head') pickRing(h.id, ui.sel.a && ui.sel.a.id !== h.id ? 0 : s.all[h.id].r.length - 1);
  else if (h.act === 'pool') bathe(h.id); else if (h.act === 'cold') { if (s.flowers > 0) { if (act({ t: 'warm', pool: h.id })) { play('warm'); news = { t: 0, pool: h.id, at: { x: h.x + h.w / 2, y: h.y + h.h / 2 }, warm: true }; } } else { play('no'); say(`${POOLS[h.id].name}は さめている`, `あと${s.cool[h.id]}日で あたたまる`); } }
  else if (h.act === 'foe') challenge(h.i); else if (h.act === 'pack') { const l = s.bath.filter((x) => x !== h.id); play('no'); say('つぎは、この子が旅に出る', '長く押すと、替えられる'); void l; }
}
function hurry() { const A = anim; if (A.kind === 'birth') { if (A.t < A.T.name) A.t = A.T.name; else if (A.t < A.T.fly) A.t = A.T.fly; } else if (A.t < A.T.win) A.t = A.T.win; else A.t = A.T.end; for (const q of cues(A)) if (q[0] < A.t - 0.02) A.done = Math.max(A.done, q[0] + 1e-6); }
let down = null;
cv.addEventListener('pointerdown', (e) => { wake(); if (e.button > 0) return; const p = at(e), h = screen === 'title' ? null : hitAt(p); mouse = p; cv.setPointerCapture?.(e.pointerId); down = { p, h, t: performance.now(), long: false, moved: false }; focusRing = null; if (screen === 'play' && !anim && !match && !intro && !s.late && h?.act === 'ring') ui.drag = { id: h.id, i: h.i, moved: false, to: p }; });
cv.addEventListener('pointermove', (e) => { mouse = at(e); if (down && Math.hypot(mouse.x - down.p.x, mouse.y - down.p.y) > 14) { down.moved = true; if (ui.drag) { ui.drag.moved = true; ui.drag.to = mouse; } } });
const up = (e) => {
  if (!down) return; const p = at(e), d = down, drag = ui.drag; down = null; ui.drag = null; mouse = p; if (d.long) return;
  if (drag?.moved) { const h = hitAt(p); if (h && (h.act === 'ring' || h.act === 'head') && h.id !== drag.id) { const j = h.act === 'ring' ? h.i : 0; ui.sel = { a: { id: drag.id, i: drag.i }, b: { id: h.id, j } }; ui.hop.set(h.id, 1); play('link'); note('盤', `引く:${drag.id}:${drag.i}>${h.id}:${j}`); sayT = 0; dress(); } return; }
  const h = d.moved ? (hitAt(p) === d.h ? d.h : null) : d.h; if (d.moved && !h) return; press(h, p);
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { down = null; ui.drag = null; }); cv.addEventListener('lostpointercapture', () => { ui.drag = null; });
cv.addEventListener('pointerleave', () => { if (!down) mouse = null; });
cv.addEventListener('contextmenu', (e) => { e.preventDefault(); if (screen === 'play' && !anim) { const h = hitAt(at(e)); if (h && (h.act === 'ring' || h.act === 'head') && s.bath.includes(h.id) && ui.leaver) packUp(h.id); else if (match) COMMAND.cancel(); else clear(); } });
const packUp = (id) => { if (ui.leaver && act({ t: 'pack', m: id })) { play('tap'); say('つぎは、この子が旅に出る'); } };
document.addEventListener('click', (e) => { const el = e.target.closest('button[data-act]'); if (!el || el.disabled || el.closest('.dlg')) return; wake(); if (intro) intro = null; if (anim) { hurry(); return; } sayT = 0; if (['book', 'help', 'set'].includes(el.dataset.act)) play('tap'); COMMAND[el.dataset.act]?.(); });

// 矢印キー・コントローラー：押す所を順に選ぶ
const rects = () => [...hits.filter((h) => h.act !== 'head').map((h) => ({ h, left: h.x, top: h.y, right: h.x + h.w, bottom: h.y + h.h })), ...[...document.querySelectorAll('#acts button, #tools button')].filter((b) => !b.disabled && b.getClientRects().length).map((el) => { const r = el.getBoundingClientRect(); return { el, left: r.left, top: r.top, right: r.right, bottom: r.bottom }; })];
const nameOf = (r) => r?.h?.name ?? r?.el?.dataset.act;
function moveFocus(dx, dy) { const l = rects(); if (!l.length) return; let i = l.findIndex((r) => nameOf(r) === focusRing); if (i < 0) i = l.findIndex((r) => r.el?.dataset.main !== undefined || r.h?.act === 'ring' || (screen === 'map' && r.h?.i === openTo())); else { const j = nextOf(l, i, dx, dy); if (j >= 0) i = j; } if (i < 0) i = 0; focusRing = nameOf(l[i]); mouse = null; }
function enter() { wake(); if (screen === 'title' || intro || anim) { press(null, { x: pic.w / 2, y: pic.h / 2 }); return; } const r = rects().find((q) => nameOf(q) === focusRing); if (!r) { moveFocus(0, 0); return; } if (r.el) r.el.click(); else press(r.h, { x: r.h.x, y: r.h.y }); }
addEventListener('keydown', (e) => {
  if (dialogOpen() || e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) { e.preventDefault(); moveFocus(...d); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) enter(); } else if (screen === 'play' && (e.key === 'z' || e.key === 'Backspace')) undo(); else if (screen === 'play' && e.key === 'x') swap(); else if (e.key === 'Escape') { if (match) COMMAND.cancel(); else if (screen === 'play') clear(); }
});
let padAgain = 0, padDir = '';
function padTick() { const g = pad(); if (!g) { padDir = ''; return; } const d = g.x < -0.5 ? 'l' : g.x > 0.5 ? 'r' : g.y < -0.5 ? 'u' : g.y > 0.5 ? 'd' : ''; const t = performance.now(); if (d && (d !== padDir || t > padAgain)) { padAgain = t + (d !== padDir ? 330 : 130); moveFocus(d === 'l' ? -1 : d === 'r' ? 1 : 0, d === 'u' ? -1 : d === 'd' ? 1 : 0); } padDir = d; if (g.hit(0)) enter(); if (g.hit(1)) { if (match) COMMAND.cancel(); else if (screen === 'play') undo(); } if (g.hit(2) && screen === 'play') swap(); if (g.hit(9)) COMMAND.set(); }

// ---- 毎フレーム ----
function cues(A) { // 動きに合わせて鳴らす音 [時刻, 音, 数]
  const T = A.T; if (A.kind === 'birth') return [[T.join, 'join'], ...T.acts.map((q) => [q.at, q.lost ? 'pop' : q.power ? 'power' : q.up ? 'up' : 'fuse', q.up ? q.up : q.chain]), [T.name, A.fresh ? 'fresh' : 'name']];
  return [[0.05, 'rush'], ...T.acts.flatMap((q) => [[q.at + q.dur * 0.42, 'hit', q.m]]), [T.win, A.boss ? 'boss' : 'win']];
}
function placeMons(dt) { // 手持ちが並び直す時は、すべって動く
  const L = V.L; if (!L) return; const live = new Set(s.bath); for (const id of ui.spots.keys()) if (!live.has(id)) ui.spots.delete(id);
  s.bath.forEach((id, i) => { const t = L.own[i], o = ui.spots.get(id); if (!o || ui.hide.has(id)) ui.spots.set(id, { x: t.x, y: t.y }); else { const k = 1 - Math.exp(-dt * 11); o.x += (t.x - o.x) * k; o.y += (t.y - o.y) * k; } });
}
const hopNow = new Map();
function drawNews(c, w, h, dt) {
  if (!news) return; news.t += dt; const u = news.t, end = news.pool ? 2.4 : 3, k = Math.min(1, u * 5) * Math.min(1, Math.max(0, end - u) * 3); if (u > end || (s.late && !news.pool)) { news = null; return; }
  const q = Math.max(12, h * 0.026); c.save(); c.globalAlpha = k;
  if (news.pool) { const P = POOLS[news.pool], W = w * 0.31, H = q * 5, x = Math.min(w * 0.49 - W, Math.max(w * 0.01, news.at.x - W / 2)), y = news.at.y < h * 0.52 ? news.at.y + h * 0.05 : news.at.y - h * 0.12 - H; // ぬしを隠さない側に出す
    c.beginPath(); c.roundRect(x, y, W, H, 6); c.fillStyle = '#1f6480'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); poolIcon(c, news.pool, x + H * 0.48, y + H * 0.5, H * 0.3, T); text(c, news.warm ? `${P.name}が あたたまった` : `${P.name}が あいた`, x + H * 0.95, y + H * 0.32, q * 1.25, '#fff3a8', { a: 'left' }); text(c, P.tell2, x + H * 0.95, y + H * 0.69, q, '#fff', { a: 'left' }); } else text(c, `${news.why ? `${news.why} → ` : ''}湯の花 ＋${news.flower}`, w * 0.66, h * 0.118 - Math.min(1, u * 2) * 4, q * 1.2, '#ffe07a', { line: '#8a3a5c', a: 'left' });
  c.restore();
}
function drawHand(c, h) { // さいしょだけ：押す所を手の絵で
  const g = ui.hand; if (!g || anim || match || intro || s.day > 2) return; const { a, b } = ui.sel; let q = null; const ring = (id, i) => { const z = hits.find((x) => x.act === 'ring' && x.id === id && x.i === i); return z && { x: z.x + z.w / 2, y: z.y + z.h * 0.6 }; };
  if (ui.canWin >= 0) { const z = hits.find((x) => x.act === 'foe' && x.i === ui.canWin); q = z && !a && { x: z.x + z.w * 0.82, y: z.y + z.h * 0.42 }; } else if (!a) q = ring(g.a, g.i); else if (!b) q = a.id === g.a && a.i === g.i ? ring(g.b, g.j) : null; else { const z = hits.find((x) => x.name === '盆:maru'); q = z && { x: z.x + z.w * 0.94, y: z.y + z.h * 0.5 }; } if (!q) return;
  const u = (T * 1.1) % 1, z = h * 0.045, y = q.y + z * (0.35 + Math.abs(Math.sin(u * Math.PI)) * 0.7); c.save(); c.translate(q.x, y); c.rotate(-0.25); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-z * 0.16, 0); c.quadraticCurveTo(0, -z * 0.22, z * 0.16, 0); c.lineTo(z * 0.17, z * 0.62); c.quadraticCurveTo(z * 0.75, z * 0.62, z * 0.72, z * 1.1); c.quadraticCurveTo(z * 0.7, z * 1.6, z * 0.4, z * 1.75); c.lineTo(-z * 0.25, z * 1.75); c.quadraticCurveTo(-z * 0.65, z * 1.3, -z * 0.62, z * 0.92); c.quadraticCurveTo(-z * 0.42, z * 0.72, -z * 0.17, z * 1.0); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#4b3a2c'; c.lineWidth = z * 0.09; c.stroke(); c.restore();
}
function drawIntro(c, w, h, dt) { // 場所の始まり：のれん
  intro.t += dt; const u = intro.t, add = NEWS[s.place], end = add && !rec.best[s.place] ? 6 : 2.7; if (u > end) { intro = null; return; } const k = u < 0.25 ? u / 0.25 : u > end - 0.35 ? Math.max(0, (end - u) / 0.35) : 1, q = Math.max(14, h * 0.036), H = h * (add ? 0.6 : 0.42), y = -H * (1 - k), f = add ? 0.7 : 1;
  c.save(); c.shadowColor = '#0006'; c.shadowBlur = 20; for (let i = 0; i < 5; i++) { const x = w * 0.18 + i * w * 0.128, sw = Math.sin(T * 2 + i) * 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * 0.126, y); c.lineTo(x + w * 0.126 + sw, y + H); c.quadraticCurveTo(x + w * 0.063 + sw, y + H + 10, x + sw, y + H); c.closePath(); c.fillStyle = '#1f6480'; c.fill(); } c.restore(); c.fillStyle = '#6a3b16'; c.fillRect(w * 0.16, y - 4, w * 0.68, 12);
  text(c, PLACES[s.place].name, w / 2, y + H * 0.34 * f, q * 2.3, '#fff'); text(c, `日数は ${s.days}日`, w / 2, y + H * 0.62 * f, q * 1.05, '#fff3a8'); text(c, G.GOAL, w / 2, y + H * 0.82 * f, Math.min(q * 0.8, (w * 0.6) / G.GOAL.length), '#fff');
  if (add) { const Y = y + H * 0.8, R = h * 0.045; c.beginPath(); c.roundRect(w * 0.22, Y - R * 1.75, w * 0.56, R * 3.5, 8); c.fillStyle = '#fffdf6'; c.fill(); const X = w * 0.3; if (add.join) { [[-1.7, 0, 3, '8'], [-0.5, 0, 3, '8'], [1.7, 1, 4, '16']].forEach(([d, k, n, z]) => { coat(c, ringOf(k, n), X + d * R, Y, R * 0.72); digits(c, z, X + d * R, Y + R * 0.1, R * 0.72, '#174f7c'); }); text(c, '→', X + R * 0.6, Y, R * 0.9, '#c2301c'); } else if (add.seat) { const { seat: n, cushion: pad } = G.bossOf(s); for (let i = 0; i < n; i++) stool(c, X + (i - (n - 1) / 2) * R * 1.15, Y + R * 0.35, R * 0.52, { pad: i ? undefined : pad }); if (pad !== undefined) coat(c, ringOf(pad, 3), X - ((n - 1) / 2) * R * 1.15, Y - R * 0.65, R * 0.6); } else if (add.kind !== undefined) coat(c, ringOf(add.kind, 3), X, Y, R); else { c.beginPath(); c.ellipse(X, Y, R * 2, R * 1.1, 0, 0, TAU); c.fillStyle = '#2fb7c9'; c.fill(); poolIcon(c, add.pool, X, Y, R * 0.9, T); } text(c, add.name, w * 0.39, Y - R * 0.6, q * 1.05, '#c2301c', { a: 'left' }); text(c, add.text, w * 0.39, Y + R * 0.6, Math.min(q * 0.9, (w * 0.37) / add.text.length), '#4b3a2c', { a: 'left' }); }
}
// 場所ごとに、新しく出る物を1つだけ、のれんで見せる
const NEWS = [{ join: true, name: '同じコブどうしを つなぐ', text: '合体して、1段大きいコブになる' }, { seat: true, name: 'ぬしの席に 座布団', text: '先頭のコブが 同じ色の子だけ、いどめる' }, { kind: 3, name: 'ホシ', text: '数が同じなら、どの種とも合体する' }, { kind: 4, name: 'トゲ', text: 'はじけると、相手の先頭のコブを半分にする' }, { kind: 5, name: 'ラッパ', text: '力くらべで、すぐ後ろのコブが2倍になる' }, null];
const mapBoss = PLACES.map((_, i) => { const g = G.newGame({ place: i, seed: SEEDS[i][0][0] }), b = G.bossOf(g); return { rings: b.rings, look: { ...{ eye: [0, 3, 5, 2, 1, 4][i], mouth: i % 6, pat: i % 5, ph: i }, acc: BOSS_ACC[i] } }; });
function drawResult(c, w, h) {
  const win = s.over === 'win', q = Math.max(13, h * 0.03), t = T - treeAt; V.ground(c, w, h, s.place, s.foes.length - 1); c.fillStyle = '#fffaf0e0'; c.fillRect(0, 0, w, h);
  const id = win ? s.hero : late?.id ?? s.bath[0], day = Math.min(s.day, s.days); drawTree(c, w, h, s, id, (x) => V.look(s, x), T, t);
  text(c, win ? (s.place === 5 ? '6つの湯の ぬしに ぜんぶ勝った！' : 'てっぺんの湯に ついた') : (late?.r.strong ? (late.r.over ? `強さは足りた。席に ${late.r.over}コブ 長い` : '強さは足りた。先頭のコブの色が ちがう') : `ぬしまで、あと ${man(Math.ceil(late?.r.need ?? 0))} たりない`), w * 0.03, h * 0.062, q * 1.5, win ? '#d0402c' : '#3d6796', { a: 'left', line: '#fff' });
  if (win) for (let i = 0; i < 3; i++) { const z = Math.min(1, Math.max(0, (t - 0.5 - i * 0.25) * 4)), on = i < starNow; c.beginPath(); star(w * 0.76 + i * q * 2.9, h * 0.066, q * 1.25 * (on ? 0.4 + z * 0.6 : 1))(c); c.closePath(); c.fillStyle = on && z > 0 ? '#ffcf3f' : '#e6ddcc'; c.fill(); c.strokeStyle = '#8a5a1c'; c.lineWidth = 2; c.stroke(); }
  if (win) { const g = starDays(par, s.days); text(c, starNow === 3 ? `★3 は ${g.three}日まで` : starNow === 2 ? `★3 は ${g.three}日まで` : `★3 は ${g.three}日、★2 は ${g.two}日まで`, w * 0.73, h * 0.066, q * 0.8, '#8a5a1c', { a: 'right', line: '#fff' }); }
  if (win && s.place === 5) { // さいごの場所：6匹のぬしが、はねて祝う。湯の花がふる
    for (let i = 0; i < 26; i++) { const u = (t * (0.07 + (i % 5) * 0.012) + i * 0.382) % 1; c.globalAlpha = Math.min(1, t) * 0.9 * Math.sin(u * Math.PI); flower(c, w * ((i * 0.618) % 1) + Math.sin(t + i) * 14, h * u, h * (0.012 + (i % 3) * 0.004)); } c.globalAlpha = 1;
    mapBoss.forEach((b, i) => { const L2 = i < 3, X = w * (L2 ? 0.075 + i * 0.105 : 0.705 + (i - 3) * 0.1), u = Math.min(1, Math.max(0, t * 1.4 - 0.6 - i * 0.18)), r = h * 0.0165; if (!u) return; c.globalAlpha = u; monster(c, b.rings, b.look, X + (L2 ? r * 2 : -r * 2), h * 0.7 - Math.abs(Math.sin(t * 4 + i * 1.1)) * h * 0.022 + (1 - u) * h * 0.05, r, { flip: L2, t: t + i, nums: false }); c.globalAlpha = 1; });
  }
  const L = [[`${day}日`, 'かかった日'], [String(s.stats.births), '生まれた子'], [String(s.stats.chain), '最大チェイン'], [String(ancestors(s, id)), 'ご先祖']]; const y = h * 0.815; L.forEach(([v, n], i) => { const X = w * 0.5 + (i - 1.5) * w * 0.15; text(c, v, X, y, q * 1.35, '#4b3a2c', { f: `"Bahnschrift","Arial Narrow",${FONT}` }); text(c, n, X, y + q * 1.35, q * 0.72, '#8a7a66'); });
}
let hoverKey = '';
function frame(ms) {
  const dt = ms / 1000; T += dt; setDpr(pic.k); const c = pic.ctx, w = pic.w, h = pic.h; if (!w) return; if (sayT > 0) { sayT = Math.max(0, sayT - dt); if (!sayT) dress(); }
  if (screen === 'title') { V.ground(c, w, h, 0, 4); for (const b of [V.L.boss, ...V.L.foes, V.L.maru, V.L.bath]) steam(c, b, T, 0.5, 5); if (fog.going) { fog.k -= dt * 1.15; if (fog.k <= 0) { fog = { k: 1, going: false, at: null }; const at0 = runs.at, r = at0 !== null && runs.runs[at0]; if (r && !r.over) { open(at0, r, false); go('play'); } else if (!rec.best[0]) enterPlace(0); else go('map'); return; } } drawFog(c, w, h, fog.k, fog.at, T); const px = Math.max(14, h * 0.034); if (!fog.going) { c.globalAlpha = 0.86 + 0.14 * Math.sin(T * 2.6); text(c, '窓を押すと、湯気が晴れる', w / 2, h * 0.88, px * 1.1, '#0b4f73', { line: '#fff' }); c.globalAlpha = 1; } hits = [{ act: 'title', name: '窓', x: 0, y: 0, w, h }]; } else if (screen === 'map') { hits = drawMap(c, w, h, T, { open: openTo(), best: rec.best, boss: mapBoss, hover: ui.hover?.act === 'place' ? ui.hover.i : -1 }, pic.k); } else if (screen === 'result') { hits = []; drawResult(c, w, h); } else {
    for (const [id, v] of ui.hop) { const n = v - dt * 3.4; if (n <= 0) { ui.hop.delete(id); hopNow.delete(id); } else { ui.hop.set(id, n); hopNow.set(id, Math.sin(Math.min(1, n) * Math.PI) * h * 0.022 * (v > 1 ? 1.6 : 1)); } }
    if (ui.leaving && !anim) { ui.leaving.t += dt; if (ui.leaving.t > 1.5) ui.leaving = null; } placeMons(dt); const quiet = anim || match || intro; V.play(c, w, h, s, { ...ui, hop: hopNow, hover: quiet ? null : ui.hover }, T); hits = V.hits;
    if (match) { drawMatch(c, w, h, { mine: match.mine, foe: match.foeRings, lm: match.lm, lf: match.lf, res: match.res, boss: match.boss, seat: match.seat, cushion: match.cushion, kid: match.kid && POOLS[match.kid.pool].name }, T); hits = hits.filter((q) => (q.act === 'ring' || q.act === 'head') && s.bath.includes(q.id)); }
    drawHand(c, h); drawNews(c, w, h, dt);
    if (document.body.dataset.moving !== (anim || intro ? '1' : '')) dress(); // 動きの始めと終わりに、文と帯を合わせる
    if (anim) { const A = anim, sp = settings.fast ? 1.7 : 1, from = A.t; A.t += dt * sp; for (const [q, name, n] of cues(A)) if (q >= Math.max(from, A.done) && q < A.t) play(name, n); if (A.kind === 'birth') { const i = s.bath.indexOf(A.ids[0]), o = V.L.own[Math.max(0, i)]; A.to = { x: o.x, y: o.y, r: V.L.rOf(A.kid.rings.length) }; drawBirth(c, w, h, A, T, V.pal); } else drawFight(c, w, h, A, T, V.pal); if (A.t >= A.T.end) endAnim(); }
    if (intro) drawIntro(c, w, h, dt);
  }
  // 指している物・矢印キーで選んでいる物
  const l = mouse && !dialogOpen() ? (screen === 'title' ? null : hitAt(mouse)) : null, f = focusRing ? rects().find((q) => nameOf(q) === focusRing) : null; ui.hover = l ?? f?.h ?? null;
  if (f) { c.save(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.roundRect(f.left, f.top, f.right - f.left, f.bottom - f.top, 8); c.stroke(); c.strokeStyle = '#ff5640'; c.lineWidth = 3.5; c.stroke(); c.restore(); }
  for (const b of document.querySelectorAll('[data-pick]')) if (!f || f.el !== b) if (!b.closest('.dlg')) b.removeAttribute('data-pick'); if (f?.el) f.el.dataset.pick = '';
  const key = ui.hover && !anim ? 'pointer' : 'default'; if (key !== hoverKey) { hoverKey = key; cv.style.cursor = key; }
  if (down && !down.long && !down.moved && performance.now() - down.t > 550 && down.h && (down.h.act === 'ring' || down.h.act === 'head') && ui.leaver && s?.bath.includes(down.h.id) && !anim && !match) { down.long = true; ui.drag = null; packUp(down.h.id); }
}

// ---- 確かめの場面（?test=名前） ----
const put2 = (place, seed, days, f) => { rec.counts.breed = 9; open(place, { seed, par: 9, acts: [] }, true); go('play'); f?.(); refresh(); };
const demo = (n, place = 1) => { let k = 0; while (k++ < n && !s.over && !s.late) { const l = []; const ps = G.parents(s); for (const a of ps) for (const b of ps) if (a !== b) s.all[a].r.forEach((x, i) => s.all[b].r.forEach((y, j) => { if (fits(x, y)) { const q = breed(s.all[a].r, i, s.all[b].r, j)[0]; l.push([sumOf(q.rings) + q.chain * 9, { t: 'breed', a, i, b, j, pool: 'maru' }]); } })); l.sort((x, y) => y[0] - x[0]); if (!l.length) break; act(l[0][1]); for (let i = 0; i < s.foes.length - 1; i++) { const q = G.bestFor(s, i); if (!s.foes[i].out && q.r.win) act({ t: 'fight', m: q.id, foe: i }); } } void place; };
const pick2 = () => { let best = null; const ps = G.parents(s); for (const a of ps) for (const b of ps) if (a !== b) s.all[a].r.forEach((x, i) => s.all[b].r.forEach((y, j) => { if (!fits(x, y)) return; const k = breed(s.all[a].r, i, s.all[b].r, j)[0], v = k.chain * 1000 + sumOf(k.rings); if (!best || v > best.v) best = { v, a: { id: a, i }, b: { id: b, j } }; })); if (best) ui.sel = { a: best.a, b: best.b }; dress(); };
scene('start', '題名：くもった窓', () => { go('title'); });
scene('map', '湯めぐりの島', () => { rec.best = { 0: { stars: 3, day: 9 }, 1: { stars: 2, day: 14 } }; go('map'); });
scene('intro', '場所の始まりの、のれん', () => { put2(0, SEEDS[0][0][0]); intro = { t: 0.3 }; });
scene('play', '遊んでいる所', () => { put2(1, SEEDS[1][0][0], 0, () => demo(6)); });
scene('first', '始めてすぐ', () => { put2(0, SEEDS[0][0][0]); rec.counts.breed = 0; refresh(); });
scene('pair', 'コブを2つ選んだ所', () => { put2(1, SEEDS[1][0][0], 0, () => demo(6)); pick2(); });
scene('birth', '生まれる所', () => { put2(1, SEEDS[1][0][0], 0, () => demo(5)); pick2(); return () => bathe('maru'); });
scene('match', '力くらべの前の図', () => { put2(1, SEEDS[1][0][0], 0, () => demo(6)); return () => { frame(16); match = { foe: s.foes.length - 1, m: ui.can.at(-1).id }; setMatch(); }; });
scene('fight', '力くらべ', () => { put2(0, SEEDS[0][0][0]); s = { ...s, foes: s.foes.map((f, i) => (i === 1 ? { ...f, rings: parse('W2 L1 F2') } : f)) }; refresh(); return () => { frame(16); const m = s.bath[0]; s.all[m] = { ...s.all[m], r: parse('L4 F2 W3') }; refresh(); const f = s.foes[1], r = G.battleOf(s.all[m].r, f.rings); anim = { kind: 'fight', t: 0.7, mine: s.all[m].r, foe: f.rings, lm: { ...V.look(s, m), acc: 'towel' }, lf: V.foeLook(s, 1), res: r, boss: false, T: fightPlan(r), done: 0.7, pool: f.pool, at: V.L.foes[1], id: f.id }; }; });
scene('ready', '勝てる番人がいる所', () => { put2(1, SEEDS[1][0][0], 0, () => demo(6)); s = { ...s, foes: s.foes.map((f, i) => (i === 1 ? { ...f, out: false, rings: parse('W2 L1 F2') } : f)) }; refresh(); });
scene('late', '日がくれた', () => { put2(0, SEEDS[0][0][0], 0, () => demo(99)); s = { ...s, late: true }; refresh(); });
scene('lastday', 'さいごの日', () => { put2(1, SEEDS[1][0][0], 0, () => demo(5)); s = { ...s, day: s.days, foes: s.foes.map((f) => ({ ...f, rings: parse('W19 L19') })) }; refresh(); });
scene('cold', 'さめた湯と、いっぱいの手持ち', () => { put2(1, SEEDS[1][0][0], 0, () => demo(6)); s = { ...s, cool: { maru: 0, soroi: 2, kagami: 3 }, flowers: 2, foes: s.foes.map((f, i) => (i < 2 ? { ...f, out: true, pool: ['soroi', 'kagami'][i] } : f)) }; refresh(); });
scene('long', '一番長い子と、大きな数', () => { put2(5, SEEDS[5][0][0], 0, () => demo(12)); s = { ...s, all: { ...s.all }, bath: [...s.bath], flowers: 12, cool: { maru: 0, soroi: 0, toka: 0, niji: 0, fukure: 5 } }; s.bath.forEach((id, i) => { s.all[id] = { ...s.all[id], r: parse(['W19 L18 F17 S16 T15 R14 W13', 'F20 W19 L18 F17 W16 L15 F14', 'L3 W2', 'T12 R11 F10 F9 W8', 'S9 S8 S7'][i % 5]) }; }); s.foes = s.foes.map((f, i) => (i < 5 ? { ...f, out: true, pool: ['soroi', 'toka', 'niji', 'fukure', null][i] } : f)); refresh(); ui.sel = { a: { id: s.bath[0], i: 6 }, b: { id: s.bath[1], j: 1 } }; dress(); });
const won = (place) => { put2(place, SEEDS[place][0][0], 0, () => demo(9)); const id = [...s.bath].sort((a, b) => sumOf(s.all[b].r) - sumOf(s.all[a].r))[0]; s = { ...s, over: 'win', hero: id }; };
scene('win', '勝った所と家系図', () => { won(1); starNow = 3; treeAt = -9; go('result'); });
scene('ending', '6つめのぬしに勝った所', () => { won(5); starNow = 2; treeAt = -9; go('result'); });
scene('kid', '生まれる子なら勝てる番人の図', () => { put2(1, SEEDS[1][0][0], 0, () => demo(6)); pick2(); return () => { frame(16); const f = s.foes.findIndex((x, i) => !x.out && G.poolsOpen(s).some((p) => breed(s.all[ui.sel.a.id].r, ui.sel.a.i, s.all[ui.sel.b.id].r, ui.sel.b.j, p).some((k) => G.duel(k.rings, x).win)) && !ui.can[i]?.r.win); if (f >= 0) challenge(f); }; });
scene('lose', '日が尽きた所', () => { won(0); s = { ...s, over: 'late' }; late = G.bestFor(s, s.foes.length - 1); if (late.r.win) late = { ...late, r: { ...late.r, need: 120 } }; treeAt = -9; go('result'); });
scene('book', '図鑑', () => { go('map'); rec.book = Array.from({ length: 21 }, (_, i) => (i * 5) % 36); return () => openBook(rec.book); });
scene('help', '遊び方と用語集', () => { go('map'); return () => openGlossary('cycle'); });
scene('settings', '設定', () => { go('map'); return () => openSettings(); });

// ---- 始める ----
let after = null;
if (TEST) rec = { counts: {}, max: {}, playSec: 0, laps: [], miss: {}, best: {}, book: [], turn: {} };
if (TEST && SCENES[SCENE]) after = SCENES[SCENE].setup() ?? null; else go('title');
frame(16); after?.();
if (!TEST) startPlaylog();
startMenu();
window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note }));
window.__game = { get s() { return s; }, get hits() { return hits; }, get screen() { return screen; }, get anim() { return anim; }, get ui() { return ui; }, get match() { return match; }, act, V, BOSSES };
window.__ready = true;
let saveIn = 5000;
loop((ms) => { if (document.hidden && !TEST) return; padTick(); menuTick(ms); frame(ms); tickSong(); if (screen === 'play') rec.playSec += ms / 1000; saveIn -= ms; if (saveIn <= 0) { saveIn = 5000; if (!TEST) saveRecords(rec); } });
void TAU; void flag;
