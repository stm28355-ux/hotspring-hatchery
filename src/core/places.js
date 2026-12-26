// 湯めぐりの6つの場所。数は、場所ごとに1か所だけに書く。
// days：日数／foes：番人の数／base：番人の強さの始まり（段）／grow：1匹ごとに何段強いか／boss：ぬしの強さ（段）／kinds：出る種／pools：湯の候補／bossLen：ぬしのコブの数（ここから2通り）／bossSeat・seat：席（いどむ子のコブの上限。相手のコブの数に足す数。なければ席なし）／seatFrom：何番目の番人から席があるか
export const PLACES = [
  { id: 'hama', name: 'なぎさの湯', days: 17, foes: 4, base: 4.2, grow: 1.5, boss: 11, kinds: [0, 1, 2], pools: ['soroi', 'atsu'], guest: 1, bossLen: 4, bossSeat: 1 },
  { id: 'mori', name: 'わかばの湯', days: 16, foes: 5, base: 4.6, grow: 1.5, boss: 13, kinds: [0, 1, 2], pools: ['soroi', 'atsu', 'kagami', 'niji'], guest: 1, bossLen: 4, bossSeat: 0, cushion: true },
  { id: 'hoshi', name: 'ほしぞらの湯', days: 18, foes: 5, base: 5, grow: 1.6, boss: 14, kinds: [0, 1, 2, 3], pools: ['soroi', 'atsu', 'kagami', 'niji', 'toka'], guest: 1, bossLen: 4, bossSeat: 0, cushion: true, seat: 0, seatFrom: 3 },
  { id: 'saba', name: 'トゲトゲの湯', days: 20, foes: 5, base: 5, grow: 1.8, boss: 16, kinds: [0, 1, 2, 4], pools: ['soroi', 'atsu', 'kagami', 'niji', 'toka', 'fukure'], guest: 1, bossLen: 4, bossSeat: 0, cushion: true, seat: 0, seatFrom: 3 },
  { id: 'yuki', name: 'ゆきどけの湯', days: 23, foes: 5, base: 5, grow: 1.9, boss: 17, kinds: [0, 1, 2, 5], pools: ['soroi', 'atsu', 'kagami', 'niji', 'toka', 'fukure'], guest: 1, bossLen: 4, bossSeat: 0, cushion: true, seat: 0, seatFrom: 2 },
  { id: 'kazan', name: 'かざんの大湯', days: 29, foes: 6, base: 5, grow: 2, boss: 21, kinds: [0, 1, 2, 3, 4, 5], pools: ['soroi', 'atsu', 'kagami', 'niji', 'toka', 'fukure'], guest: 1, bossLen: 5, bossSeat: 0, cushion: true, seat: 0, seatFrom: 2 },
];
