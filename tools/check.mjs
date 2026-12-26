// 押して通す確かめ（手順13）。本物のブラウザ（画面なし）で、人と同じようにマウスで押して通し、エラーがないかを見る。
// node tools/check.mjs（合わない所があれば終わりの番号が 1）
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { read } from './replay.mjs';
const server = await serve(), conn = await launch(), errors = [], bad = [];
const ok = (name, v) => { console.log(`${v ? '○' : '×'} ${name}`); if (!v) bad.push(name); };
const run = async (body) => { // 入れ物を分けて、同時に走らせる
  const { browserContextId } = await conn.send('Target.createBrowserContext'), { targetId } = await conn.send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true }), p = await attach(conn, targetId); await p.send('Runtime.enable');
  conn.on((m) => { if (m.sessionId !== p.sessionId) return; if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value).join(' ')); });
  await p.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 657, deviceScaleFactor: 1, mobile: false });
  const q = {
    ev: (js) => p.evaluate(js, { gesture: true }), wait: async (js, ms = 9000) => { for (let i = 0; i < ms / 50; i++) { if (await p.evaluate(js)) return true; await sleep(50); } return false; },
    open: async (u) => { await p.send('Page.navigate', { url: `http://localhost:${server.address().port}/${u}` }); await sleep(100); await q.wait('window.__ready === true'); },
    at: async (x, y, o = {}) => { const m = (type, n = 1) => p.send('Input.dispatchMouseEvent', { type, x, y, button: o.right ? 'right' : 'left', buttons: n, clickCount: 1 }); await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await m('mousePressed'); if (o.hold) await sleep(o.hold); await m('mouseReleased', 0); await sleep(60); },
    spot: (name) => p.evaluate(`(() => { const h = window.__game.hits.find((x) => x.name === ${JSON.stringify(name)}); return h && { x: h.x + h.w / 2, y: h.y + h.h / 2 }; })()`),
    tap: async (name, o) => { let h; for (let i = 0; i < 20 && !(h = await q.spot(name)); i++) await sleep(50); if (!h) throw new Error(`押す所がない：${name}`); await q.at(h.x, h.y, o); },
    btn: async (sel) => { const r = await p.evaluate(`(() => { const e = document.querySelector('${sel}'); if (!e || e.disabled) return null; const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; return r.width && e.contains(document.elementFromPoint(x, y)) ? { x, y } : null; })()`); if (!r) throw new Error(`見えていない・押せない：${sel}`); await q.at(r.x, r.y); },
    key: async (key) => { for (const type of ['keyDown', 'keyUp']) await p.send('Input.dispatchKeyEvent', { type, key, code: key }); await sleep(60); },
    drag: async (a, b) => { const A = await q.spot(a), B = await q.spot(b); const m = (type, x, y, n) => p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: n, clickCount: 1 }); await m('mousePressed', A.x, A.y, 1); for (let i = 1; i <= 6; i++) { await m('mouseMoved', A.x + ((B.x - A.x) * i) / 6, A.y + ((B.y - A.y) * i) / 6, 1); await sleep(16); } await m('mouseReleased', B.x, B.y, 0); await sleep(60); },
    has: (sel) => p.evaluate(`!!document.querySelector('${sel}')`), g: (js) => p.evaluate(`(() => { const G = window.__game, s = G.s; return ${js}; })()`),
    // 合体できる組を1つさがす（コブの名前2つ）
    pair: () => p.evaluate(`(async () => { const R = await import('/src/core/rules.js'), C = await import('/src/core/game.js'), s = window.__game.s, ps = C.parents(s); let b = null; for (const x of ps) for (const y of ps) if (x !== y) s.all[x].r.forEach((q, i) => s.all[y].r.forEach((z, j) => { if (R.fits(q, z)) { const v = R.sumOf(R.breed(s.all[x].r, i, s.all[y].r, j)[0].rings); if (!b || v > b[2]) b = ['コブ:' + x + '/' + i, 'コブ:' + y + '/' + j, v]; } })); return b; })()`),
    calm: () => q.wait('!window.__game.anim'), birth: async (pool = '盆:maru') => { const b = await q.pair(); await q.tap(b[0]); await q.tap(b[1]); await sleep(60); await q.tap(pool); await q.at(700, 300); await q.at(700, 300); await q.calm(); },
  };
  await body(q);
};
try {
  await Promise.all([
    run(async (q) => { // 始めから：くもった窓 → 初めての場所 → 生む → 戻す → 地図
      await q.open('?test'); ok('始めは、くもった窓', (await q.g('G.screen')) === 'title'); await q.at(668, 640); ok('窓を押すと、初めての場所が始まる', await q.wait('window.__game.screen === "play"')); await q.at(668, 640);
      const [a, b] = await q.pair(); await q.tap(a); ok('1つ押すと、頭がわになる', !!(await q.g('G.ui.sel.a')) && !(await q.g('G.ui.sel.b'))); await q.tap(a); ok('同じコブをもう一度押すと、外れる', !(await q.g('G.ui.sel.a')));
      await q.drag(a, b); ok('引っぱっても、2つ選べる', !!(await q.g('G.ui.sel.b'))); const s0 = await q.g('JSON.stringify(G.ui.sel)'); await sleep(80); await q.btn('[data-act=swap]'); const s1 = await q.g('JSON.stringify(G.ui.sel)'); ok('入替で、頭としっぽが逆になる', s0 !== s1); await q.btn('[data-act=swap]'); await sleep(60);
      await q.tap('盆:maru'); await sleep(300); const T3 = await q.g('G.anim?.t ?? 99'); ok(`生まれる動きは、始めから見える（0.3秒後の時計 ${Number(T3).toFixed(2)}）`, T3 > 0 && T3 < 1); ok('お盆の湯を押すと、生まれて1日たつ', (await q.g('s.day')) === 2 && !!(await q.g('!!G.anim'))); await q.at(700, 300); await q.at(700, 300); ok('動きは、押すと飛ばせる', await q.wait('!window.__game.anim', 900)); const n = await q.g('s.bath.length');
      await q.birth('湯:maru'); ok('左の湯を押しても、生まれる', (await q.g('s.day')) === 3 && (await q.g('s.bath.length')) === n + 1);
      await q.btn('[data-act=undo]'); await q.btn('[data-act=undo]'); ok('もどすで、1日ずつ始めまで戻る', (await q.g('s.day')) === 1); ok('始めまで戻ると、もどすは押せない', await q.ev('document.querySelector("[data-act=undo]").disabled'));
      await q.birth(); await q.open('?test'); await q.at(668, 640); await q.wait('window.__game.screen === "play"'); ok('読み込み直しても、続きから', (await q.g('s.day')) === 2); await q.at(668, 640); await q.btn('[data-act=undo]'); ok('読み込み直した後も、戻せる', (await q.g('s.day')) === 1);
      await q.birth(); await q.btn('[data-act=map]'); ok('地図へ行ける', (await q.g('G.screen')) === 'map'); await sleep(80); await q.tap('場所:0'); await sleep(200); ok('地図から入ると、のれんが出る', !!(await q.ev('document.body.dataset.moving === "1"'))); ok('地図から戻ると、続きから', (await q.g('G.screen')) === 'play' && (await q.g('s.day')) === 2); await q.at(668, 640);
      const runs = await q.ev('JSON.parse(localStorage.getItem("hotspring-hatchery-test-runs") || "[]")'); ok(`遊んだ回を組み立て直せる（${runs.length} 回）`, runs.length > 0 && runs.every((x) => read(x).same));
    }),
    run(async (q) => { // 番人・勝ち・終わり
      await q.open('?test=play'); const foe = await q.g('G.ui.can.findIndex((c, i) => c && !c.r.win)'); await q.tap(foe === (await q.g('s.foes.length - 1')) ? 'ぬし' : `番人${foe + 1}`); ok('勝てない番人も、図が見られる', !!(await q.g('!!G.match'))); ok('勝てない時は、いどめない', await q.ev('document.querySelector("[data-act=fight]").disabled')); const m0 = await q.g('G.match.m'), other = await q.g('s.bath.find((x) => x !== G.match.m)'); await q.tap(`コブ:${other}/0`); ok('右の子を押すと、いどむ子が替わる', (await q.g('G.match.m')) !== m0); await q.key('Escape'); ok('Esc で、図が閉じる', !(await q.g('!!G.match')));
      let guard = 0; while (guard++ < 30 && !(await q.g('s.over')) && !(await q.g('s.late'))) { const f = await q.g('G.ui.can.findIndex((c) => c && c.r.win)'); if (f >= 0) { await q.tap(f === (await q.g('s.foes.length - 1')) ? 'ぬし' : `番人${f + 1}`); await q.btn('[data-act=fight]'); await q.at(700, 300); await q.at(700, 300); await q.at(700, 300); await q.calm(); await sleep(80); if (guard === 1 || !(await q.g('s.over'))) continue; } else await q.birth(); }
      const over = await q.g('s.over'); if (over) { ok(`ぬしに勝つと、家系図が出る（${over}）`, await q.wait('window.__game.screen === "result"')); await q.btn('[data-act=again]'); ok('同じ湯をもう一度：同じ番人で1日めから', (await q.g('s.day')) === 1 && (await q.g('G.screen')) === 'play'); }
      else { await q.btn('[data-act=giveup]'); ok('日が尽きて「おわる」を押すと、結果が出る', (await q.g('G.screen')) === 'result'); await q.btn('[data-act=back]'); ok('結果から、1日もどせる', (await q.g('G.screen')) === 'play' && !(await q.g('s.late'))); }
    }),
    run(async (q) => { // 日が尽きた後
      await q.open('?test=lastday'); const d = await q.g('s.days'); await q.birth(); ok('さいごの日に生むと、日がくれる', (await q.g('s.late')) === true && (await q.g('s.day')) === d + 1); await q.btn('[data-act=giveup]'); ok('おわるを押すと、結果が出る', (await q.g('G.screen')) === 'result'); await q.btn('[data-act=back]'); ok('結果から1日もどすと、さいごの日の朝', (await q.g('s.day')) === d && !(await q.g('s.late')) && !(await q.g('s.over')));
      await q.open('?test=cold'); const f0 = await q.g('s.flowers'); await q.tap('湯:soroi'); ok('さめた湯を押すと、湯の花であたたまる', (await q.g('s.cool.soroi')) === 0 && (await q.g('s.flowers')) === f0 - 1);
      const l0 = await q.g('G.ui.leaver'), o = await q.g('s.bath.find((x) => x !== G.ui.leaver)'); await q.tap(`コブ:${o}/0`, { right: true }); ok('右クリックで、旅に出る子を替えられる', (await q.g('G.ui.leaver')) === o && l0 !== o); await q.tap(`コブ:${l0}/0`, { hold: 750 }); ok('長く押しても、替えられる', (await q.g('G.ui.leaver')) === l0 && !(await q.g('G.ui.sel.a')));
    }),
    run(async (q) => { // 上手な人のまねが選ぶ手を、マウスで押して、ぬしに勝つまで
      await q.open('?test'); await q.at(668, 640); await q.wait('window.__game.screen === "play"'); await q.at(668, 640);
      for (const P of [0, 1]) { let n = 0, w = 0, last = '';
      for (; n < 60 && (await q.g('G.screen')) === 'play'; n++) {
        const m = await q.ev(`(async () => { const B = await import('/src/core/bot.js'), G = window.__game; const f = G.ui.can.findIndex((x) => x?.r.win); if (f >= 0) return { foe: f, m: G.ui.can[f].m ?? G.ui.can[f].id }; const m = B.PLAYERS ? (B.PLAYERS['相手を見る人'] ?? B.PLAYERS.find((p) => p.name === '相手を見る人')).pick(G.s) : null; return { a: m.a, i: m.i, b: m.b, j: m.j, pool: m.pool }; })()`); last = JSON.stringify(m);
        if (m.foe !== undefined) { const N = await q.g('s.foes.length'); await q.tap(m.foe === N - 1 ? 'ぬし' : `番人${m.foe + 1}`); await q.wait('window.__game.match'); await q.btn('[data-act=fight]'); w++; } else { await q.tap(`コブ:${m.a}/${m.i}`); await q.tap(`コブ:${m.b}/${m.j}`); await sleep(40); await q.tap(`盆:${m.pool}`); }
        for (let k = 0; k < 6 && (await q.g('!!G.anim')); k++) await q.at(700, 300); await q.calm();
      }
      ok(`マウスだけで、${P + 1}つめのぬしに勝つまで通せる（${n}手・${w}勝・${await q.g('s.day')}日め）`, (await q.g('G.screen')) === 'result' && (await q.g('s.over')) === 'win'); if ((await q.g('s.over')) !== 'win') console.log(last);
      await q.btn('[data-act=next]'); ok('勝つと、つぎの場所へ行ける', await q.wait('window.__game.screen === "play" && window.__game.s.place === ' + (P + 1))); await q.at(668, 640); }
    }),
    run(async (q) => { // 旗の番人を押すと、生まれる子の図。やめると組が残る。そこから生める
      await q.open('?test=kid'); await q.wait('window.__game.match?.kid'); ok('旗の番人を押すと、生まれる子の図', await q.g('G.match.res.win && !!G.match.kid')); await q.btn('[data-act=cancel]'); ok('やめると、選んだ組が残る', await q.g('!G.match && !!G.ui.sel.a && !!G.ui.sel.b'));
      const d0 = await q.g('s.day'); await q.open('?test=kid'); await q.wait('window.__game.match?.kid'); await q.btn('[data-act=born]'); ok('その図から、この子を生める', await q.wait(`window.__game.s.day === ${d0 + 1} && !!window.__game.anim`));
    }),
    run(async (q) => { // 窓・キー・コントローラー
      await q.open('?test=map'); await q.btn('[data-act=help]'); await q.btn('[data-gl=niji]'); ok('用語集で選べる', (await q.ev('document.querySelector(".gl h3").textContent')) === 'にじ湯'); await q.at(20, 20); ok('窓の外で閉じる', !(await q.has('.dlg'))); await q.btn('[data-act=book]'); ok('図鑑が開く', await q.has('.zu canvas')); await q.key('Escape'); ok('Esc で閉じる', !(await q.has('.dlg')));
      await q.btn('[data-act=set]'); await q.btn('[data-act=reset]'); ok('消すボタンは1回では効かない', await q.has('.dlg')); await q.btn('[data-act=reset]'); ok('2回目で消えて、始めの窓に戻る', !(await q.has('.dlg')) && (await q.g('G.screen')) === 'title');
      await q.open('?test=play'); await q.key('ArrowRight'); await q.key('Enter'); ok('矢印キーと Enter で、コブを選べる', !!(await q.g('G.ui.sel.a || G.match'))); await q.key('Escape');
      await q.btn('[data-act=set]'); await q.key('ArrowDown'); const k1 = await q.ev('document.querySelector("[data-pick]")?.dataset.act'); await q.key('ArrowDown'); const k2 = await q.ev('document.querySelector("[data-pick]")?.dataset.act'); ok(`矢印キーで窓の中を選べる（${k1} → ${k2}）`, k1 && k2 && k1 !== k2);
      await q.ev('window.__pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [window.__pad]; 1'); const press = async (i) => { await q.ev(`__pad.buttons[${i}].pressed = true; 1`); await sleep(120); await q.ev(`__pad.buttons[${i}].pressed = false; 1`); await sleep(120); };
      await sleep(400); await press(13); ok('コントローラーで窓の中を選べる', (await q.ev('document.querySelector("[data-pick]")?.dataset.act')) !== k2); await press(1); ok('コントローラーの B で窓が閉じる', !(await q.has('.dlg'))); await press(15); await press(0); ok('コントローラーで、盤の物を選べる', !!(await q.g('G.ui.sel.a || G.match')));
    }),
  ]);
  ok(`エラー 0（${errors.length}）`, !errors.length); if (errors.length) console.log(errors.join('\n'));
} catch (e) { ok(`さいごまで通る：${e.message}`, false); if (errors.length) console.log(errors.join('\n')); } finally { await conn.close(); server.close(); }
process.exitCode = bad.length ? 1 : 0;
