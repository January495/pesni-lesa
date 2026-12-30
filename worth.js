/* Песни леса: цена рощи, сказители, книга леса и еда в пути. Чистые функции от G, грузится сразу после sim.js */
/* Цена в листьях, как у купцов. Дома считаются по труду песни, припасы вполсилы и меньше: их не унести все сразу */
const WLV = [
  { at: 0, n: 'тихая поляна', f: 1 },
  { at: 1200, n: 'заметная роща', f: .85 },
  { at: 2200, n: 'богатая роща', f: .7 },
  { at: 3400, n: 'славная роща', f: .5 },
  { at: 5000, n: 'лакомый кусок', f: .4 }
];
const worth = () => {
  const s = a => Math.round(a.reduce((x, y) => x + y, 0)), P = [6, 20, 45, 100], A = [4, 18, 40, 90], B = G.bar || {}, b = G.bty || {};
  const p = {
    elf: G.elves.length * 60,
    home: s(G.blds.filter(q => q.st === 'done' && q.k !== 'heart' && BUILD[q.k]).map(q => q.k === 'room' ? MODS.room.price(q) : BUILD[q.k].work * (q.tier || 1))) + 6 * Object.values(G.wall || {}).filter(w => w.st === 'done' && !w.hs).length,
    food: Math.round(G.food * .3 + G.mana * .5 + G.seeds * .5),
    rich: s((G.gear || []).map(g => (P[g.q] || 6) + MODS.runef.worth(g))) + s((b.art || []).map(a => A[a.q] || 4)) + s((b.wine || []).map(w => (w.q > 0 ? w.q : 0) * 2)) + Math.round(MODS.rune.worth()) + Math.round(MODS.shop.goods().reduce((a, z) => a + z.p * z.max, 0) / 2) + (B[1] || 0) * 30 + (B[3] || 0) * 75 + (B[4] || 0) * 110
  };
  const all = p.elf + p.home + p.food + p.rich; let l = 0; while (l < WLV.length - 1 && all >= WLV[l + 1].at) l++; return { p, all, l };
};
/* сказители: ритм бед отдельно от сложности. gap промежуток между набегами, pow сила, ev месяцы до следующего случая: от и разброс */
const TELL = {
  even: { n: 'Летописец', d: 'Набеги идут ровно, по сезонам.\nПосле потерь пауза дольше.', gap: 1, pow: 1, ev: [5, 5] },
  calm: { n: 'Садовник', d: 'Долгие паузы и сильные враги.\nПауза между набегами: +80%.\nСила набега: +30%.', gap: 1.8, pow: 1.3, ev: [6, 6] },
  wild: { n: 'Менестрель', d: 'Набеги приходят когда угодно.\nСила набега: от слабой до +50%.\nСобытия: тоже вразброс.', gap: 1, pow: 1, ev: [2, 10], wild: 1 }
};
const teller = () => TELL[G.tell] || TELL.even;
/* сколько в среднем месяцев между набегами при нынешней цене рощи, если никто не погиб */
const raidGap = () => { const q = .6 - Math.max(G.hate.lumber, G.hate.goblin) / 400, t = teller(); return Math.max(4.5, (t.wild ? 11 : 2.8 + 3 * (1 + q + q * q + q * q * q)) * t.gap * WLV[worth().l].f); };
/* книга леса: откуда взялся и куда делся лес за год */
const book = () => G.fy || (G.fy = { y: year(), nt: G.nt, cut: 0, burn: 0, sung: 0 });
const bookUp = (b, now) => Math.max(0, now - b.nt + b.cut + b.burn + b.sung);
const saplings = () => G.tree.reduce((s, t) => s + (t && !t.o && t.g < 1 ? 1 : 0), 0);
/* поросль: на опушке деревья встают сами, в чаще тесно, а посреди пустоши семенам не за что зацепиться */
const nearTrees = i => { const x = i % N, y = i / N | 0; let n = 0; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if ((a || b) && inb(x + a, y + b)) { const t = G.tree[ix(x + a, y + b)]; if (t && t.g >= 1) n++; } return n; };
const sprout = n => n < 2 || n > 7 ? .3 : 6;
/* что стоит на грядках и доживёт до уборки */
const foodAhead = () => {
  const now = G.t / DAY % 12 + 1, up = G.lv.grow > 2 ? 1.5 : G.lv.grow > 1 ? 1.25 : 1; let food = 0, wait = 99;
  for (const [i, c] of G.crop.entries()) { const q = c && CROPS[c.k]; if (!q || !(c.g >= 0) || !q.y) continue; const left = Math.max(0, 1 - c.g) * q.days; if (q.cold && !EV() && now < 10 && now + left >= 10 && !MODS.garden.warm(i)) continue; food += q.y * up; wait = Math.min(wait, left); }
  return { food, wait, months: food * .92 * MODS.shop.sated() / Math.max(1, G.elves.length * 10 * G.rat + MODS.kids.eats()), m: Math.floor(G.t / DAY + wait) % 12 + 1 };
};
MODS.worth = {
  threat: () => .5 * Math.max(0, done('tower').length - 4),
  spd: e => e.wk > G.t ? .7 : 1, // месяц после тяжёлой раны работают слабее
  month() { const w = worth(); if (w.l > (G.wl || 0)) { G.wl = w.l; say(`Цена рощи ${w.all}: ${WLV[w.l].n}. Набеги теперь чаще, примерно раз в ${Math.round(raidGap())} мес.`, 'warn'); } },
  slow() { const b = book(); if (b.y !== year()) { G.fp = { ...b, end: G.nt }; G.fy = null; book(); } },
  ui: {
    stock() {
      const b = book(), p = G.fp, line = (q, now, t) => `${t}\nВыросло: ${bookUp(q, now)}. Срублено: ${q.cut}.\nСгорело: ${q.burn}. Стало домами: ${q.sung}.`;
      return `<div class="card flat"><h3>Книга леса</h3><small>${line(b, G.nt, 'В этом году')}${p ? '\n' + line(p, p.end, 'В прошлом году') : ''}\nСаженцев сейчас: ${saplings()}.\nОпушка зарастает сама, пустошь нужно засаживать.\n${MODS.fate.ui.gloom()}</small></div>`;
    }
  }
};
