/* Песни леса: износ одежды, запас и трофеи.
   Метка my у вещи: игрок велел оставить себе, в плату за заказ она не идёт (order.js).
   Одежда: G.coats и G.sh.wear, у вещи s прочность 0..100, fx сколько раз чинили, sale на продажу, keep отдана рукой, rd номер набега, в котором её уже порвали.
   G.sh.hold { cloak, shirt } сколько держать в запасе, G.sh.sl { дело: сколько из заказа на продажу }.
   G.tro [{ id, k, s, e }] трофеи на складе, G.loot [{ id, k, x, y, t, want, by }] лежат на земле, G.lr своя случайность. */
{
  const S = () => G.sh, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = t => t[0].toLowerCase() + t.slice(1), X = i => i % N, Y = i => i / N | 0;
  const QW = [2, 3, 4, 5], LIFE = [2, 3, 4, 6], SHIRT = 4, WAS = [1, 1.5, 2.5, 4];
  const dice = () => { G.lr = (Math.imul(G.lr ?? (G.seed | 0) + 313, 1664525) + 1013904223) >>> 0; return G.lr / 4294967296; };

  /* ---------- Одежда ---------- */
  const coatOf = e => G.coats.find(c => c.e === e.id), shirtOf = e => S().wear.find(c => c.e === e.id);
  const isCoat = c => c.q != null, life = c => isCoat(c) ? LIFE[c.q] : SHIRT;
  /* сколько настроения даёт плащ зимой и в другие месяцы: поношенный вдвое меньше, ветхий ничего */
  const part = (c, v) => c.s < 15 ? 0 : c.s < 40 ? Math.floor(v / 2) : v, hot = (c, v) => c.rn === 'warm' && c.s >= 15 ? v : 0, warm = c => part(c, QW[c.q]) + hot(c, 2), cool = c => part(c, Math.max(0, c.q - 1)) + hot(c, 1);
  const state = c => c.s < 15 ? 'ветхая' : c.s < 40 ? 'поношенная' : '';
  const name = c => isCoat(c) ? `${MODS.captive.api.QN[c.q]} плащ` : 'Рубаха';
  /* плащ из запаса идёт тому, кому он даст больше; помеченный на продажу и отданный рукой не трогают */
  function dress(c) {
    if (c.sale || c.e) return; const l = G.elves.filter(e => !e.down && !(c.q < 1 && hasT(e, 'proud'))).map(e => { const o = coatOf(e); return { e, o, v: o ? o.keep ? 0 : warm(c) - warm(o) : 10 + warm(c) }; }).filter(q => q.v > 0).sort((a, b) => b.v - a.v || (a.e.home ? 1 : 0) - (b.e.home ? 1 : 0) || a.e.hp - b.e.hp || a.e.id - b.e.id)[0];
    if (!l) return; if (l.o) l.o.e = 0; c.e = l.e.id;
  }
  const here = id => byId(G.elves, id) || (G.gone.find(g => g.e.id === id) || {}).e;
  const spareOf = k => (k === 'cloak' ? G.coats : S().wear).filter(c => !c.e && !c.sale).length, holdLow = k => (S().hold[k] || 0) > spareOf(k) && MODS.shop.spareN() < MODS.shop.roomN();
  const lost = c => { if (isCoat(c)) { G.coats = G.coats.filter(q => q !== c); G.wool += 2; } else { S().wear = S().wear.filter(q => q !== c); S().fib++; } const e = byId(G.elves, c.e); if (e) jot(`${e.n}: ${isCoat(c) ? 'плащ рассыпался' : 'рубаха рассыпалась'}.`, e.x, e.y); };
  /* починка: самое изношенное из надетого. Новый плащ важнее */
  const tired = () => [...G.coats, ...S().wear].filter(c => c.e && c.s <= 40 && (c.fx || 0) < 2 && byId(G.elves, c.e)).sort((a, b) => a.s - b.s || a.id - b.id);
  const canMend = c => isCoat(c) ? G.wool >= (MODS.captive.api.bare() > 0 || S().ord.cloak > 0 ? MODS.captive.api.COAT + 2 : 2) : S().fib >= 1;
  const mendNo = () => { const l = tired(); return !l.length ? 'Чинить нечего: чинят надетое с прочностью 40 и ниже' : l.some(canMend) ? '' : l.some(isCoat) ? `Нужно шерсти: 2, есть ${G.wool | 0}` : `Нужно волокна: 1, есть ${S().fib}`; };
  const mend = e => { const c = tired().find(canMend); if (!c) return; if (isCoat(c)) G.wool -= 2; else S().fib--; c.s = Math.min(100, c.s + 50); c.fx = (c.fx || 0) + 1; const o = byId(G.elves, c.e); jot(`${e.n} ${gv(e, 'починил', 'починила')} вещь: ${low(name(c))}, носит ${o.n}.`, e.x, e.y); };

  /* ---------- Трофеи ---------- */
  /* y сколько лет носят, fe железо на переплавку, p цена в листьях, dm урон, nr только вблизи, ar защита */
  const TRO = {
    axe: { n: 'Топор дровосека', of: 'людская', y: 4, fe: 1, p: 8, dm: .05, nr: 1 }, knife: { n: 'Гоблинский нож', of: 'гоблинская', y: 2, fe: 1, p: 5, dm: .03, nr: 1 }, gbow: { n: 'Гоблинский лук', of: 'гоблинская', y: 2, fe: 0, p: 6, dm: .03 },
    xbow: { n: 'Арбалет', of: 'людская', y: 4, fe: 1, p: 16, dm: .08 }, great: { n: 'Секира', of: 'людская', y: 4, fe: 2, p: 16, dm: .08, nr: 1 }, hide: { n: 'Орочий доспех', of: 'орочья', y: 3, fe: 3, p: 20, ar: .3 }, pick: { n: 'Гномья кирка', of: 'гномья', y: 0, fe: 2, p: 18, dm: .06, nr: 1 }
  };
  const FROM = { lumber: ['axe', .6], goblin: ['knife', .6], bow: ['gbow', .6], xbow: ['great', .7], orc: ['hide', .8], gnome: ['pick', .7] }, BAR = 4;
  const eff = k => { const q = TRO[k]; return q.ar ? `Защита: +${q.ar * 100}%.` : `Урон${q.nr ? ' вблизи' : ''}: +${Math.round(q.dm * 100)}%.`; }, troOf = e => (G.tro || []).find(t => t.e === e.id), free = () => G.tro.filter(t => !t.e), iron = () => free().reduce((a, t) => a + TRO[t.k].fe, 0);
  const dull = t => t.s < 15 ? .5 : 1, lootAt = id => G.loot.find(l => l.id === id), full = () => MODS.shop.spareN() >= MODS.shop.roomN();
  const lootJob = e => { if (G.foes.length || full()) return null; let b = null, bd = 1e9; for (const l of G.loot) if (l.want && !G.elves.some(q => q !== e && q.job && q.job.k === 'loot' && q.job.id === l.id)) { const d = Math.hypot(l.x - e.x, l.y - e.y); if (d < bd) { bd = d; b = l; } } return b && { k: 'loot', id: b.id }; };
  const collect = () => { for (const l of G.loot) l.want = 1; const l = G.elves.filter(e => !deaf(e) && !e.ord && !(e.job && ['sleep', 'eat', 'rescue', 'sing', 'lie', 'fight'].includes(e.job.k))).sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, Math.max(1, Math.min(3, Math.ceil(G.loot.length / 3)))); for (const e of l) give(e, { k: 'loot' }); return l; };
  const meltNo = () => !MODS.craft.t.forges().length ? 'Нужна Живая кузня' : iron() < BAR ? `Нужно железа: ${BAR}, есть ${iron()}` : '';
  function put(t, e) {
    const o = byId(G.elves, t.e), old = e && troOf(e); if (o === e) return; if (old) old.e = 0; t.e = e ? e.id : 0; if (!e) return; const p = hasT(e, 'proud'); feel(e, 'Взял вещь врага', p ? -4 : -2, 2);
    if (!t.seen) { t.seen = 1; for (const q of G.elves) if (q !== e) rel(q, e.id).m -= 5; }
  }
  const wreck = t => { G.tro = G.tro.filter(q => q !== t); const e = byId(G.elves, t.e); if (e) say(`${TRO[t.k].n} ${gvK(t.k)}. Хозяин: ${e.n}.`, '', e.x, e.y); }, gvK = k => k === 'pick' || k === 'great' ? 'развалилась' : 'развалился';

  /* ---------- Рунный стол ставит rune.js ---------- */
  MODS.wear = {
    warm, cool, dress, holdLow, spareOf, mend, mendNo, name, state, life, TRO, coatOf, shirtOf, isCoat,
    t: { tired, lootJob, put, free, iron, meltNo, collect, lost },
    tro: () => free().length,
    init(g) {
      g.tro ??= []; g.loot ??= []; const s = g.sh; if (s) { s.hold ??= {}; s.sl ??= {}; }
      const old = (c, y) => { if (c.s == null) { const r = c.l != null ? c.l : (c.u || 0) - g.t; c.s = clamp(r / (y * YEAR) * 100, 1, 100); } delete c.u; delete c.l; };
      for (const c of g.coats || []) old(c, c.by === 'из старой рощи' ? 3 : WAS[c.q]); if (s) for (const c of s.wear) old(c, 3);
    },
    month(m) {
      for (const c of [...G.coats, ...S().wear]) { if (c.e && !here(c.e)) { c.e = 0; delete c.keep; } if (!c.e) continue; if (c.rn !== 'ever' && !MODS.ring.dew()) c.s -= 100 / (12 * life(c) * (c.rn === 'firm' ? 2 : 1)); if (c.s <= 0) lost(c); }
      for (const t of G.tro.slice()) { if (t.e && !here(t.e)) t.e = 0; if (t.e && TRO[t.k].y && !MODS.ring.dew()) { t.s -= 100 / (12 * TRO[t.k].y * (t.rn === 'firm' ? 2 : 1)); if (t.s <= 0) wreck(t); } }
      const n = G.loot.length; G.loot = G.loot.filter(l => G.t - l.t < DAY * 2 || l.by); if (n > G.loot.length) jot(`Трофеи заросли травой: ${n - G.loot.length}.`);
      if (m === 10) { const a = G.elves.filter(e => !coatOf(e)).length, b = [...G.coats, ...S().wear].filter(c => c.e && c.s < 15).length; if (G.coats.length && (a || b)) jot(`Одежда к зиме: без плаща ${a}, ветхих вещей ${b}.`); }
    },
    slow() { for (const c of G.coats) if (!c.e && !c.sale) dress(c); for (const l of G.loot) if (l.by && !G.elves.some(e => e.id === l.by && e.job && e.job.k === 'loot' && e.job.id === l.id)) l.by = 0; },
    dead(e) { for (const t of G.tro) if (t.e === e.id) t.e = 0; for (const c of [...G.coats, ...S().wear]) if (c.e === e.id) { c.e = 0; delete c.keep; } },
    /* эльф упал в бою: одежда рвётся, но один раз за набег */
    struck(e) { const t = troOf(e); if (t && TRO[t.k].y && t.rd !== G.raidN) { t.rd = G.raidN; t.s -= 10; if (t.s <= 0) wreck(t); } for (const c of [coatOf(e), shirtOf(e)]) if (c && c.rd !== G.raidN && c.rn !== 'ever') { c.rd = G.raidN; c.s -= 10; if (c.s <= 0) lost(c); } },
    raided() {
      const n = G.loot.length; if (n) say(`На земле лежат трофеи: ${n}. Соберите их: «Ремесло», раздел «Оружие».`, 'good', G.loot[0].x, G.loot[0].y);
    },
    slain(f) { const q = FROM[f.k]; if (!q || f.y >= N || !G.raid0 && f.k !== 'gnome' || G.loot.length >= 14 || dice() > q[1]) return; const x = clamp(f.x, 1, N - 2), y = clamp(f.y, 1, N - 2); if (pass(x | 0, y | 0)) G.loot.push({ id: G.nid++, k: q[0], s: 60 + dice() * 40 | 0, x, y, t: G.t }); },
    mood(e, a) { const t = troOf(e); if (t) a('Носит вещь врага', hasT(e, 'proud') ? -4 : -2); const c = coatOf(e), w = shirtOf(e); if (hasT(e, 'proud') && (c && c.s < 15 || w && w.s < 15)) a('Ветхая одежда', -2); },
    dmg(e, f) { const t = troOf(e), q = t && TRO[t.k]; return q && q.dm && (!q.nr || f && Math.hypot(e.x - f.x, e.y - f.y) < 2.3) ? q.dm * dull(t) : 0; },
    share(e) { const t = troOf(e), q = t && TRO[t.k]; return q && q.ar && !MODS.craft.t.worn(e, 'mail') && !e.iron ? q.ar * dull(t) : 0; },
    work(e, w) { return w === 'garden' || w === 'craft' || w === 'guard' ? lootJob(e) || (w === 'craft' && G.melt > 0 && !meltNo() && !G.foes.length && !G.elves.some(q => q !== e && q.job && q.job.k === 'melt') ? { k: 'melt' } : null) : null; },
    obey(e, o) { if (o.k === 'loot') { const j = lootJob(e); if (!j) e.ord = null; return j; } if (o.k === 'melt') { if (G.melt > 0 && !meltNo()) return { k: 'melt' }; e.ord = null; } return null; },
    run(e, j, dt, a) {
      if (j.k === 'melt') { const f = MODS.craft.t.forges()[0]; j.T = (j.T || 0) + dt; if (!f || meltNo() || G.foes.length || j.T > 90) { a.fin(); return true; } if (!go(e, f.x + 1.5, f.y + 2.35, dt, .6)) return true; e.mv = 0; if (a.act('craft', 14)) { let n = BAR; for (const t of free().sort((p, q) => p.s - q.s)) if (n > 0 && TRO[t.k].fe) { n -= TRO[t.k].fe; G.tro = G.tro.filter(q => q !== t); } G.bar[1]++; G.melt = Math.max(0, G.melt - 1); FX.push({ k: 'txt', x: e.x, y: e.y - 1, t: '+1 слиток', c: '#ffb27a' }); a.fin(); } return true; }
      if (j.k !== 'loot') return false; const l = lootAt(j.id); j.T = (j.T || 0) + dt; if (!l || G.foes.length || j.T > 120) { if (l) { l.by = 0; if (j.T > 120) l.want = 0; } a.fin(); return true; }
      if (!j.on) { if (go(e, l.x, l.y, dt, .7)) { if (Math.hypot(l.x - e.x, l.y - e.y) > 1.6) { l.want = 0; a.fin(); return true; } j.on = 1; l.by = e.id; e.path = []; e.pd = -1; } return true; }
      l.x = e.x; l.y = e.y; const p = shelf(e); if (!go(e, p.x, p.y, dt, .9)) return true;
      G.loot = G.loot.filter(q => q !== l); if (full()) { l.by = 0; l.want = 0; G.loot.push(l); a.fin(); return true; } G.tro.push({ id: l.id, k: l.k, s: l.s, e: 0 }); FX.push({ k: 'txt', x: e.x, y: e.y - .8, t: TRO[l.k].n, c: '#ffe08a' }); a.fin(); return true;
    },
    jobn: { loot: 'несёт трофей', melt: 'переплавляет трофеи' }
  };
  /* ближайшая полка для вещей на земле, иначе Сердце рощи */
  const shelf = e => { let b = { x: N / 2, y: N / 2 + 2.2 }, bd = 1e9; for (const r of G.blds) if (r.k === 'room' && r.st === 'done' && !r.lv) for (const q of r.it) if (q.k === 'sgear' && q.p >= 1) { const x = X(q.i) + .5, y = Y(q.i) + .5, d = Math.hypot(x - e.x, y - e.y); if (d < bd) { bd = d; const F = new Set(r.fl), c = [q.i + N, q.i - 1, q.i + 1, q.i - N].find(i => F.has(i) && pass(X(i), Y(i))); b = c == null ? { x, y } : { x: X(c) + .5, y: Y(c) + .5 }; } } return b; };

  /* ---------- Рисунок трофея ---------- */
  const icon = k => xAt(spr('tro' + k, 34, 30, c => {
    el(c, 17, 25, 12, 3.5, 'rgba(24,20,36,.35)'); const L = (a, b, x, y, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); }, P = (f, ...p) => { c.fillStyle = f; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.fill(); c.strokeStyle = '#2a1c33'; c.lineWidth = 1.3; c.stroke(); };
    if (k === 'axe') { L(7, 24, 24, 9, 4.4, '#2a1c33'); L(7, 24, 24, 9, 2.6, '#a8703c'); P('#cfd6de', [19, 6], [27, 3], [31, 12], [25, 15]); }
    if (k === 'knife') { L(7, 23, 13, 18, 5, '#2a1c33'); L(7, 23, 13, 18, 3, '#7a5a34'); P('#c3cbb8', [12, 16], [28, 5], [25, 13], [15, 20]); }
    if (k === 'gbow') { c.strokeStyle = '#2a1c33'; c.lineWidth = 4.6; c.beginPath(); c.arc(10, 22, 17, -1.45, -.1); c.stroke(); c.strokeStyle = '#94813f'; c.lineWidth = 2.6; c.stroke(); L(12, 5, 27, 20, 1.2, '#f0e7d2'); }
    if (k === 'xbow') { L(6, 23, 26, 9, 5, '#2a1c33'); L(6, 23, 26, 9, 3, '#8b5a33'); c.strokeStyle = '#2a1c33'; c.lineWidth = 4; c.beginPath(); c.arc(17, 17, 12, -1.5, .3); c.stroke(); c.strokeStyle = '#c3ccd6'; c.lineWidth = 2; c.stroke(); }
    if (k === 'great') { L(8, 26, 23, 6, 4.4, '#2a1c33'); L(8, 26, 23, 6, 2.6, '#8b5a33'); P('#cfd6de', [20, 9], [23, 1], [32, 8], [28, 17]); P('#aeb8c4', [20, 9], [17, 14], [9, 9], [14, 1]); }
    if (k === 'hide') { P('#6f7466', [8, 7], [14, 5], [17, 8], [20, 5], [26, 7], [29, 13], [25, 15], [25, 24], [9, 24], [9, 15], [5, 13]); L(10, 15, 24, 15, 1.5, '#3c4038'); L(10, 20, 24, 20, 1.5, '#3c4038'); }
    if (k === 'pick') { L(9, 25, 21, 9, 4.4, '#2a1c33'); L(9, 25, 21, 9, 2.6, '#a8703c'); P('#b9c4d2', [8, 8], [20, 4], [31, 14], [21, 10]); }
  }), 1, -1);
  MODS.wear.drawL = (c, V) => {
    const on = V.sel && V.sel.t === 'loot'; for (const l of G.loot) { if (l.x < V.x0 - 1 || l.x > V.x1 + 1 || l.y < V.y0 - 1 || l.y > V.y1 + 1) continue; V.L.push([l.y + (l.by ? .5 : -.2), () => { const s = icon(l.k), x = l.x * T - 17, y = l.y * T - (l.by ? 44 : 20); if (!l.by && (on || l.want)) { const me = on && V.sel.id === l.id; c.strokeStyle = me ? '#fff6e0' : '#ffe08a'; c.lineWidth = me ? 3 : 2; c.beginPath(); c.ellipse(l.x * T, l.y * T + 5, 18, 7, 0, 0, 7); c.stroke(); } c.drawImage(s, x, y, s.w, s.h); }]); }
  };

  /* ---------- Экран ---------- */
  const B = (a, v, t, k, d) => `<button data-m="wear" data-a="${a}" data-v="${v}" ${k ? `class="${k}" ` : ''}${d ? 'disabled' : ''}>${t}</button>`, sv = c => Math.max(1, Math.round(c.s));
  let pickE = ''; // вещь, которой выбирают хозяина
  const who = (kind, id) => `<div class="row wrap">${G.elves.filter(e => !e.down).map(e => B('to', `${kind}:${id}:${e.id}`, e.n)).join('')}</div>`;
  const find = (kind, id) => (kind === 'c' ? G.coats : kind === 's' ? S().wear : G.tro).find(q => q.id === +id);
  const runeTxt = c => c.rn && MODS.rune ? `, ${low(MODS.rune.R[c.rn].n)}` : '';
  /* одинаковые вещи одной строкой */
  const rows = (l, key) => { const m = new Map(); for (const q of l) { const k = key(q); m.has(k) ? m.get(k).push(q) : m.set(k, [q]); } return [...m.values()]; };
  MODS.wear.ui = {
    /* запас и кто что носит, раздел «Одежда» */
    stock() {
      const l = [...G.coats.map(c => ['c', c]), ...S().wear.map(c => ['s', c])], sp = l.filter(q => !q[1].e), on = l.filter(q => q[1].e).sort((a, b) => a[1].s - b[1].s), o = MODS.shop.goods().filter(z => !/^(shirt|cloak|tro)/.test(z.k));
      let h = `<h3 class="rh">Запас: ${MODS.shop.spareN()} из ${MODS.shop.roomN()}</h3>`;
      for (const g of rows(sp, ([k, c]) => [k, c.q, sv(c), c.sale, c.rn, c.fx])) { const [k, c] = g[0], v = `${k}:${c.id}`; h += `<div class="card flat"><h3>${name(c)}${runeTxt(c)}${g.length > 1 ? `, ${g.length} шт.` : ''}</h3><small>Прочность: ${sv(c)}.${c.fx ? ` Чинили: ${c.fx} из 2.` : ''}${c.sale ? '\nНа продажу: эльфы не наденут.' : ''}</small>${pickE === v ? who(k, c.id) : ''}<div class="row">${B('give', v, pickE === v ? 'Не отдавать' : 'Отдать')}${B('sale', v, c.sale ? 'Оставить себе' : 'На продажу')}${MODS.rune.link(k, c)}</div></div>`; }
      if (o.length) h += `<p>Ещё в запасе: ${o.map(z => `${low(z.n)} ${z.max}`).join(', ')}.</p>`; if (!sp.length && !o.length) h += '<p>Пусто. Вещи в запасе не изнашиваются, лишнее покупают купцы.</p>';
      if (on.length) h += `<details class="mkq"><summary>Носят: ${on.length}</summary>${on.map(([, c]) => { const e = here(c.e); return `<div class="th"><span>${e ? e.n : 'В походе'}<small>${name(c)}${runeTxt(c)}${c.fx ? `, чинили ${c.fx} из 2` : ''}</small></span><b class="${c.s < 40 ? 'mi' : ''}">${sv(c)}</b></div>`; }).join('')}</details>`; return h;
    },
    /* трофеи, раздел «Оружие» */
    tro() {
      const l = G.loot, w = l.filter(q => q.want).length, f = free(), on = G.tro.filter(t => t.e), no = meltNo(); if (!l.length && !G.tro.length) return '<h3 class="rh">Трофеи</h3><p>Их бросают убитые враги. Эльфы собирают их после боя.</p>'; let h = '<h3 class="rh">Трофеи</h3>';
      if (l.length) h += `<div class="card flat"><h3>Лежат на земле: ${l.length}</h3><small>${rows(l, q => q.k).map(g => `${TRO[g[0].k].n}: ${g.length}.`).join('\n')}\nЧерез 2 месяца пропадут.${full() ? '\nНужна полка для вещей: класть некуда.' : ''}</small><div class="row">${full() ? `<button data-m="make" data-a="item" data-v="sgear">Поставить полку</button>` : w < l.length ? B('all', 1, 'Собрать всё', 'go') : B('all', 0, 'Не собирать')}${B('show', 0, 'Показать')}</div></div>`;
      for (const g of rows(f, t => t.k)) { const t = g.slice().sort((a, b) => b.s - a.s)[0], q = TRO[t.k], v = `t:${t.id}`; h += `<div class="card mk"><img src="${icon(t.k).toDataURL()}" alt=""><h3>${q.n}${g.length > 1 ? `, ${g.length} шт.` : ''}</h3><small>${eff(t.k)}\nРабота: ${q.of}, ${q.y ? `изнашивается за ${q.y} года, если носить` : 'не изнашивается'}.${t.rn ? '\nРуна крепости: служит вдвое дольше.' : ''}\nПрочность: ${sv(t)}.${q.fe ? ` Железо: ${q.fe}.` : ''}\nКто наденет: настроение −2, гордец −4.</small><div class="row">${B('give', v, pickE === v ? 'Не отдавать' : 'Надеть')}${MODS.rune.link('t', t)}</div>${pickE === v ? who('t', t.id) : ''}</div>`; }
      for (const t of on) { const e = here(t.e); h += `<div class="th"><span>${e ? e.n : ''}<small>${TRO[t.k].n}. Прочность: ${sv(t)}.</small></span>${B('off', t.id, 'Снять')}</div>`; }
      if (f.length) h += `<div class="card flat"><h3>Переплавить на слиток</h3><small>Железа нужно: ${BAR}, есть ${iron()}.\nСлиток: болотный. Уходят самые изношенные.${G.melt ? `\nЗаказано: ${G.melt}.` : ''}${no && !/железа/.test(no) ? `\n${no}.` : ''}</small><div class="row">${B('melt', 1, 'Переплавить', '', !!no || G.melt >= Math.floor(iron() / BAR))}${G.melt ? B('melt', 0, 'Отменить') : ''}</div></div><p>Купцы: люди, кочевники и гномы покупают трофеи. Эльфам они не нужны.</p>`; return h;
    },
    plaque: () => G.loot.length && !G.loot.some(l => l.want) ? `Трофеи на земле: ${G.loot.length}` : '',
    hit(p) { if ([...G.elves, ...G.foes].some(u => Math.hypot(u.x - p.x, u.y - .5 - p.y) < .5)) return null; const l = G.loot.filter(q => !q.by).map(q => [Math.hypot(q.x - p.x, q.y - .2 - p.y), q]).sort((a, b) => a[0] - b[0])[0]; return l && l[0] < .75 ? { t: 'loot', id: l[1].id } : null; },
    sel(s) { if (s.t !== 'loot') return null; const l = lootAt(s.id); if (!l) return null; const q = TRO[l.k]; return [q.n, `<p>Трофей с поля боя.\n${eff(l.k)}\nРабота: ${q.of}, ${q.y ? `изнашивается за ${q.y} года, если носить` : 'не изнашивается'}.\nПропадёт через ${daysOf(Math.max(1, l.t + DAY * 2 - G.t))}.</p>${full() ? '<p>Нужна полка для вещей: класть некуда.</p>' : `<div class="row">${B('one', l.id, 'Собрать', 'go')}${G.loot.length > 1 ? B('all', 1, 'Собрать всё') : ''}</div>`}`]; },
    elf(e) { const t = troOf(e); return t ? `<div class="th"><span>${TRO[t.k].n}<small>Прочность: ${sv(t)}. ${eff(t.k)}</small></span>${B('off', t.id, 'Снять')}</div>` : ''; },
    act(a, v, C) {
      const [k, id, eid] = String(v).split(':');
      if (a === 'give') { pickE = pickE === v ? '' : v; return; }
      if (a === 'to') { const q = find(k, id), e = byId(G.elves, +eid); pickE = ''; if (!q || !e) return; if (k === 't') { put(q, e); C.toast(`${e.n}: ${low(TRO[q.k].n)}`, 'good'); return; } const o = k === 'c' ? coatOf(e) : shirtOf(e); if (o) { o.e = 0; delete o.keep; } q.e = e.id; q.keep = 1; delete q.sale; delete q.my; C.toast(`${e.n}: ${low(name(q))}`, 'good'); return; }
      if (a === 'sale') { const q = find(k, id); if (q) { if (q.sale) { delete q.sale; q.my = 1; } else { q.sale = 1; delete q.my; } } return; }
      if (a === 'off') { const t = find('t', v); if (t) t.e = 0; return; }
      if (a === 'all') { if (G.foes.length) return 'Сначала отбейте набег'; if (!+v) { for (const l of G.loot) if (!l.by) l.want = 0; for (const e of G.elves) if (e.ord && e.ord.k === 'loot' && !(e.job && e.job.on)) freeOrd(e); return; } const l = collect(); C.toast(l.length ? `За трофеями идут: ${l.map(e => e.n).join(', ')}` : 'Соберут, когда освободятся', 'good'); return; }
      if (a === 'one') { if (G.foes.length) return 'Сначала отбейте набег'; const l = lootAt(+v); if (!l) return; l.want = 1; const e = G.elves.filter(e => !deaf(e) && !e.ord).sort((p, q) => Math.hypot(p.x - l.x, p.y - l.y) - Math.hypot(q.x - l.x, q.y - l.y))[0]; if (!e) return 'Все заняты вашими приказами'; give(e, { k: 'loot' }); C.toast(`${e.n} ${gv(e, 'пошёл', 'пошла')} за трофеем`, 'good'); return; }
      if (a === 'show') { const l = G.loot[0]; if (l) { C.setLv(0); C.sel = { t: 'loot', id: l.id }; C.open('sel'); C.lookAt(l.x, l.y); } return; }
      if (a === 'melt') { if (!+v) { G.melt = 0; return; } const no = meltNo(); if (no) return no; G.melt = (G.melt || 0) + 1; const e = G.elves.filter(e => !deaf(e) && !e.ord).sort((p, q) => q.sk.craft - p.sk.craft)[0]; if (e && !G.elves.some(q => q.job && q.job.k === 'melt')) give(e, { k: 'melt' }); C.toast('Трофеи пойдут в кузню', 'good'); }
    }
  };
}
