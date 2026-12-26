// 決まりの心臓：コブ・配合（つないで、つなぎ目から合体が続く）・力くらべ。全部、書き換えない純粋な関数。
// コブは整数1つ：種 * 32 + 段。数は 2 の「段」乗（段3 = 8）。
export const K = { MIZU: 0, HAPPA: 1, HI: 2, HOSHI: 3, TOGE: 4, RAPPA: 5 };
// 種の表。next：合体すると次の種へ（水で葉が育ち、葉が燃えて火になり、火は湯気になって水へもどる）。次の種は、前の種に強い
export const KINDS = [
  { id: 'mizu', name: 'ミズ', next: 1 },
  { id: 'happa', name: 'ハッパ', next: 2 },
  { id: 'hi', name: 'ホノオ', next: 0 },
  { id: 'hoshi', name: 'ホシ', next: 3 },
  { id: 'toge', name: 'トゲ', next: 4 },
  { id: 'rappa', name: 'ラッパ', next: 5 },
];
export const ring = (k, n) => k * 32 + n;
export const kindOf = (r) => r >> 5;
export const levelOf = (r) => r & 31;
export const valueOf = (r) => 2 ** (r & 31);
export const sumOf = (rs) => rs.reduce((a, r) => a + valueOf(r), 0);
export const MAX_LEN = 7;
export const MAX_LEVEL = 30;

const up = (k, by) => { let x = k; for (let i = 0; i < by; i++) x = KINDS[x].next; return x; };
export const raise = (r, by = 1) => ring(up(kindOf(r), by), Math.min(MAX_LEVEL, levelOf(r) + by));

// 湯の力（配合する湯）。cool：使うと何日さめるか
export const POOLS = {
  maru: { name: 'まる湯', cool: 0, tell: 'ふつうの湯。さめない', tell2: 'いつでも使える' },
  soroi: { name: 'そろい湯', cool: 3, tell: '数が同じなら、種がちがっても合体する', tell2: '種がちがっても、同じ数なら合体' },
  kagami: { name: 'かがみ湯', cool: 3, tell: '頭としっぽが逆の子も、いっしょに生まれる', tell2: '頭としっぽが逆の子も' },
  atsu: { name: 'あつ湯', cool: 3, tell: '合体したコブが、もう1段あがる', tell2: '合体すると、もう1段' },
  niji: { name: 'にじ湯', cool: 2, tell: '生まれる子のコブが、大きい順にならび、種もチェインの順になる', tell2: 'コブが、大きい順にならぶ' },
  toka: { name: 'とかし湯', cool: 3, tell: 'つなぐコブより小さいコブが、とけて消える', tell2: '小さいコブが、とけて消える' },
  fukure: { name: 'ふくれ湯', cool: 5, tell: '生まれる子のコブが、ぜんぶ1段あがる', tell2: 'ぜんぶのコブが1段' },
};

// とかし湯：つなぐ2つのコブの小さい方より小さいコブは、先に消える。短くなり、大きいコブどうしがとなりになって、チェインが続きやすい
const melt = (front, i, back, j, pool) => { const at = Math.min(levelOf(front[i]), levelOf(back[j])), keep = (r) => pool !== 'toka' || levelOf(r) >= at; return [front.slice(0, i).filter(keep), back.slice(j + 1).filter(keep)]; };
// にじ湯：頭から、数の大きい順にならべ、種も1つずつ戻る並びにする（しっぽで合体してできたコブが、頭がわのとなりと同じになりやすい並び）。めずらしいコブの種はそのまま
const rainbow = (rs) => { const h = rs.find((r) => kindOf(r) < 3), to = rs.map((r, q) => [r, q]).sort((x, y) => levelOf(y[0]) - levelOf(x[0]) || x[1] - y[1]).map((x) => x[0]); return h === undefined ? to : to.map((r, q) => (kindOf(r) < 3 ? ring((kindOf(h) + 9 - q) % 3, levelOf(r)) : r)); };
// となりどうしが合体するか。ホシは、数が同じなら何とでも合体する
export function fits(a, b, pool = 'maru') {
  if (levelOf(a) !== levelOf(b)) return false;
  const x = kindOf(a), y = kindOf(b);
  return x === y || x === K.HOSHI || y === K.HOSHI || pool === 'soroi';
}
// 2つを合わせた種：ホシは相手の種になる。種がちがう時（そろい湯）は、頭がわの種
const mixKind = (a, b) => (kindOf(a) === K.HOSHI ? kindOf(b) : kindOf(a));
export const fuse = (a, b) => raise(ring(mixKind(a, b), levelOf(a)), 1);

// 階段：となりが「1段ちがいで、次の種」になっている並び。小さい端（tip）に同じコブをつなぐと、n 回続けて合体する。
// down：しっぽへ小さくなる（頭がわに使う親）。そうでなければ、しっぽへ大きくなる（しっぽがわに使う親）
export function stairs(rs) {
  const out = [], step = (lo, hi) => kindOf(lo) < 3 && levelOf(hi) - levelOf(lo) === 1 && KINDS[kindOf(lo)].next === kindOf(hi);
  for (const down of [true, false]) { let a = 0; for (let i = 1; i <= rs.length; i++) if (i === rs.length || !(down ? step(rs[i], rs[i - 1]) : step(rs[i - 1], rs[i]))) { if (i - 1 > a) out.push({ down, tip: down ? i - 1 : a, top: down ? a : i - 1, n: i - a }); a = i; } }
  return out;
}

// チェインのおまけ：2回続くと+1段、4回で+2段、6回で+3段
export const bonusOf = (chain) => Math.floor(chain / 2);

// つなぐ：前の親の頭〜i番め と、後ろの親の j番め〜しっぽ。つなぎ目から合体が続く。
// steps は生まれる時の動きに使う：{ at, a, b, to, rings }（at＝合体した場所）、{ up, at, to, rings }（おまけ）
export function join(front, i, back, j, pool = 'maru') {
  const [L0, R0] = melt(front, i, back, j, pool);
  let rs = [...L0, front[i], back[j], ...R0];
  const born = [...rs];
  let p = L0.length, chain = 0;
  const steps = [];
  const hit = (x, y) => {
    const to = fuse(rs[x], rs[y]);
    const a = rs[x], b = rs[y];
    rs = [...rs.slice(0, x), to, ...rs.slice(y + 1)];
    p = x; chain++;
    steps.push({ at: x, a, b, to, rings: rs, chain });
  };
  if (p + 1 < rs.length && fits(rs[p], rs[p + 1], pool)) {
    hit(p, p + 1);
    let paid = 0;
    for (;;) {
      if (p > 0 && fits(rs[p - 1], rs[p], pool)) { hit(p - 1, p); continue; }
      if (p + 1 < rs.length && fits(rs[p], rs[p + 1], pool)) { hit(p, p + 1); continue; }
      const due = bonusOf(chain) + (pool === 'atsu' ? 1 : 0) - paid;
      if (due <= 0) break;
      paid += due;
      const to = raise(rs[p], due);
      rs = rs.map((r, q) => (q === p ? to : r));
      steps.push({ up: due, at: p, to, rings: rs, chain });
    }
  }
  if (pool === 'niji') rs = rainbow(rs);
  if (pool === 'fukure') rs = rs.map((r) => raise(r, 1));
  const lost = rs.slice(MAX_LEN);
  rs = rs.slice(0, MAX_LEN);
  return { rings: rs, chain, steps, born, lost, at: p };
}
// 配合：子の一覧（かがみ湯なら、頭としっぽが逆の子も）
export function breed(front, i, back, j, pool = 'maru') {
  const k = join(front, i, back, j, pool);
  return pool === 'kagami' ? [k, { ...k, rings: [...k.rings].reverse() }] : [k];
}
// join の結果（コブの列とチェインの数）だけを速く出す。ボットと下見用。join と同じになるかはテストが見る
export function quick(front, i, back, j, pool = 'maru') {
  const [L, R] = melt(front, i, back, j, pool);
  let x = front[i], chain = 0;
  if (!fits(x, back[j], pool)) { L.push(x); x = back[j]; if (pool !== 'niji' && pool !== 'fukure') { const rs = [...L, x, ...R]; if (rs.length > MAX_LEN) rs.length = MAX_LEN; return { rings: rs, chain: 0 }; } } else {
    x = fuse(x, back[j]); chain = 1;
    let paid = 0, r = 0;
    for (;;) {
      if (L.length && fits(L[L.length - 1], x, pool)) { x = fuse(L.pop(), x); chain++; continue; }
      if (r < R.length && fits(x, R[r], pool)) { x = fuse(x, R[r++]); chain++; continue; }
      const due = bonusOf(chain) + (pool === 'atsu' ? 1 : 0) - paid;
      if (due <= 0) break;
      paid += due; x = raise(x, due);
    }
    if (r) R.splice(0, r);
  }
  let rs = [...L, x, ...R];
  if (pool === 'niji') rs = rainbow(rs);
  if (pool === 'fukure') rs = rs.map((q) => raise(q, 1));
  if (rs.length > MAX_LEN) rs.length = MAX_LEN;
  return { rings: rs, chain };
}

// 相性：ミズ→ハッパ→ホノオ→ミズ の、矢印の先が強い。2倍と半分
export function edge(a, b) {
  const x = kindOf(a), y = kindOf(b);
  if (x > 2 || y > 2 || x === y) return 1;
  return KINDS[y].next === x ? 2 : 0.5;
}
// 力くらべの時の数：ラッパのすぐ後ろのコブは2倍（ラッパどうしには効かない）
export const powerAt = (rs, i) => valueOf(rs[i]) * (i > 0 && kindOf(rs[i - 1]) === K.RAPPA && kindOf(rs[i]) !== K.RAPPA ? 2 : 1);

// 力くらべ：頭のコブからぶつけ合い、数が残った方が次のコブへ進む。トゲは、はじけると相手の先頭を半分にする
// steps：{ i, j, a, b, m, a2, b2, thorn }（ぶつかる前の数・相性・ぶつかった後の数）
export function battle(mine, foe) {
  let i = 0, j = 0, a = powerAt(mine, 0), b = powerAt(foe, 0);
  const steps = [];
  while (i < mine.length && j < foe.length) {
    const m = edge(mine[i], foe[j]);
    const st = { i, j, a, b, m };
    const hit = a * m;
    const a2 = Math.max(0, (hit - b) / m), b2 = Math.max(0, b - hit);
    a = a2; b = b2; st.a2 = a2; st.b2 = b2;
    const popA = a <= 0, popB = b <= 0, tA = popA && kindOf(mine[i]) === K.TOGE, tB = popB && kindOf(foe[j]) === K.TOGE;
    if (popA) { i++; a = i < mine.length ? powerAt(mine, i) : 0; }
    if (popB) { j++; b = j < foe.length ? powerAt(foe, j) : 0; }
    if (tA && b > 0) { b /= 2; st.thorn = 'foe'; }
    if (tB && a > 0) { a /= 2; st.thorn = st.thorn ? 'both' : 'mine'; }
    steps.push(st);
  }
  const rest = (rs, q, now) => { let t = q < rs.length ? now : 0; for (let x = q + 1; x < rs.length; x++) t += powerAt(rs, x); return t; };
  const left = rest(mine, i, a), need = rest(foe, j, b);
  return { win: left > 0 && need <= 0, left, need, steps };
}

// 名前：頭のコブと、しっぽのコブの種で決まる（36種類）
export const speciesOf = (rs) => kindOf(rs[0]) * 6 + kindOf(rs[rs.length - 1]);
export const parse = (t) => t.trim().split(/\s+/).map((x) => ring('WLFSTR'.indexOf(x[0]), Number(x.slice(1))));
export const show = (rs) => rs.map((r) => 'WLFSTR'[kindOf(r)] + levelOf(r)).join(' ');
