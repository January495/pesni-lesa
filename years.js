/* Песни леса: годы. Обет года, тучный год, ледостав, корневая сеть.
   G.ye { m: год следующего тучного урожая, v: { k обет, y год } | null, br: { обет: год нарушения }, y1: год последнего вопроса, nk: метка пересчёта сети,
   ic: { клетка: до какого времени вскрыт лёд }, fr: 1 ждём воров за запасами, fy: год, когда их ждали, nw: номер набега, о рубке в котором уже сказали }.
   Дерево в корневой сети несёт t.n = 1. Случайность здесь только из семени партии и года, общий поток чисел не трогаем. */
{
  const X = i => i % N, Y = i => i / N | 0, LV = { garden: 'Обет сада', quiet: 'Обет тишины', open: 'Обет открытых ветвей', hands: 'Обет чистых рук', mind: 'Обет памяти' };
  const hash = (a, b) => { let h = (G.seed | 0) * 69069 ^ a * 374761393 ^ b * 668265263; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
  const S = () => G.ye || (G.ye = { m: year() + 2 + hash(year(), 1) % 3, v: null, br: {}, y1: 0, nk: -1, ic: {}, fr: 0, fy: 0, nw: -1 });
  const VOW = {
    garden: { d: 'Урожай: +20%, на 2-й и 3-й год подряд +30%.\nНельзя начинать новые здания и комнаты.', s: 'урожай +20%; новых зданий не начинать' },
    quiet: { d: 'Злость людей и гоблинов: −10 сразу.\nНельзя петь вечера и праздновать.', s: 'злость врагов −10; без праздников и вечеров песни' },
    open: { d: 'Слава: +5.\nСтранники приходят вдвое чаще.\nНельзя отказывать гостю.', s: 'слава +5, странники вдвое чаще; гостям не отказывать' },
    hands: { d: 'Скверна: −15 сразу.\nНастроение всех: +3.\nНельзя брать пленных, убивать зверей и петь на крови.', s: 'скверна −15, настроение +3; без крови, плена и охоты' },
    mind: { d: 'Исследования: +50%.\nНельзя пить вино и давать новые призвания.', s: 'исследования +50%; без вина и новых призваний' }
  };
  const BAN = { build: 'garden', eve: 'quiet', refuse: 'open', hands: 'hands', wine: 'mind', call: 'mind' };
  const run = () => { const v = G.ye && G.ye.v; return v && v.y === year() && v.n > 1 ? 1.5 : 1; }; /* обет держат второй или третий год подряд */
  const on = k => { const v = G.ye && G.ye.v; return !!v && v.y === year() && v.k === k; };
  /* три обета из пяти: каждый год свои, нарушенный не предлагают пять лет */
  const offer = () => Object.keys(VOW).filter(k => !(S().br[k] > year() - 5) && !(k === 'garden' && /^Спойте|^Вырастите|эльфов$/.test((QUESTS[G.quest] || {}).t))).sort((a, b) => hash(year(), a.length * 7 + a.charCodeAt(0)) - hash(year(), b.length * 7 + b.charCodeAt(0))).slice(0, 3);
  function take(k, n = 1) {
    S().v = { k, y: year(), n }; S().kp = null; const p = n > 1 ? 1.5 : 1; if (k === 'quiet') for (const f of ['lumber', 'goblin']) G.hate[f] = Math.max(0, G.hate[f] - 10 * p); if (k === 'open') G.fame = Math.min(100, Math.round(G.fame + 5 * p));
    if (k === 'hands') { G.taint = Math.max(0, G.taint - 15 * p); for (const a of G.animals) if (a.want === 2) a.want = 0; } say(n > 1 ? `${LV[k]}, ${n}-й год подряд. Польза обета в полтора раза больше.` : `${LV[k]}. До конца года: ${VOW[k].s}.`, 'good');
  }
  function breakV() { const v = S().v; if (!v || v.y !== year()) return; S().br[v.k] = year(); S().v = null; think('Мы нарушили обет', -8, 3); say(`${LV[v.k]} нарушен. Настроение всех: −8 на 3 месяца.`, 'bad'); }
  ASK.oath = { x: 1, t: 'Обет года', d: () => `Начался год ${year()}. Роща может дать обет до его конца. Нарушить его можно, но тогда настроение всех: −8 на 3 месяца.`, get o() { const k0 = S().kp, kp = k0 && k0.k === 'garden' && /^Спойте|^Вырастите|эльфов$/.test((QUESTS[G.quest] || {}).t) ? null : k0; return [['Жить без обета', () => { S().kp = null; }], ...(kp && kp.n < 3 ? [[`Продлить ${LV[kp.k][0].toLowerCase() + LV[kp.k].slice(1)}<small>${kp.n + 1}-й год подряд: слава, злость и прибавки в полтора раза больше</small>`, () => take(kp.k, kp.n + 1)]] : []), ...offer().filter(k => !(kp && kp.n < 3 && kp.k === k)).slice(0, kp && kp.n < 3 ? 2 : 3).map(k => [`${LV[k]}<small>${VOW[k].s}</small>`, () => take(k)])]; } };

  /* ---------- Тучный год ---------- */
  const mast = () => { const y = year(), m = S().m; return y === m ? 2.2 : S().l === y ? .4 : 1; };

  /* ---------- Корневая сеть ---------- */
  /* живое на клетке: дерево от трети роста, поющийся дом, стволы комнаты */
  const root = i => { const t = G.tree[i], w = G.wall[i]; if (t && !t.o && t.g >= .3) return true; if (w && !w.br && w.k !== 'b' && w.st === 'done') return true; const b = occ[i] && byId(G.blds, occ[i]); return !!b && b.k !== 'room' && (b.st !== 'grow'); };
  function net() {
    const h = G.blds[0], v = new Uint8Array(N * N), q = []; for (let y = -1; y < 4; y++) for (let x = -1; x < 4; x++) { const i = ix(h.x + x, h.y + y); if (!v[i]) { v[i] = 1; q.push(i); } }
    while (q.length) { const c = q.pop(), x = X(c), y = Y(c); for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { if (!inb(x + a, y + b)) continue; const i = ix(x + a, y + b); if (!v[i] && root(i)) { v[i] = 1; q.push(i); } } }
    for (let i = 0; i < N * N; i++) { const t = G.tree[i]; if (!t) continue; let n = v[i]; if (!n && !t.o) for (let b = -2; b < 3 && !n; b++) for (let a = -2; a < 3; a++) if (inb(X(i) + a, Y(i) + b) && v[ix(X(i) + a, Y(i) + b)]) { n = 1; break; } if (n) t.n = 1; else delete t.n; }
  }

  /* взрослые деревья сети, к которым идёт или которые уже рубит враг */
  const hewn = () => G.foes.filter(f => !f.flee && (f.k === 'lumber' || f.k === 'saw') && f.ti != null && G.tree[f.ti] && G.tree[f.ti].n).map(f => f.ti);
  const where = i => { const x = X(i) + .5 - N / 2, y = Y(i) + .5 - N / 2, a = Math.abs(x), b = Math.abs(y); return `к ${a > b * 2 ? x > 0 ? 'востоку' : 'западу' : b > a * 2 ? y > 0 ? 'югу' : 'северу' : `${y > 0 ? 'юго' : 'северо'}-${x > 0 ? 'востоку' : 'западу'}`} от Сердца, клеток: ${Math.round(Math.hypot(x, y))}`; };

  /* ---------- Воры за запасами: год после тучного ---------- */
  const thieves = () => {
    const s = S(), y = year(); if (s.l !== y || s.fy === y || G.foes.length || G.notch || G.raidT > 1e11 || !G.raidN || G.t - G.lostT < DAY * 2 || G.rsum && G.t - G.rsum.t < DAY * 2.2 || foodMonths() < 2) return;
    s.fy = y; s.fr = 1; G.who = 'goblin'; G.raidT = Math.min(G.raidT, G.t + (2 + hash(y, 3) % 100 / 100) * DAY); say('Гоблины учуяли запасы тучного года. Воры придут за едой в ближайшие 3 месяца.', 'warn');
  };

  /* ---------- Вскрыть лёд ---------- */
  const FORD = 12, ICY = () => iced() ? '' : 'Лёд стоит только в 11-м и 12-м месяцах';
  SPELL.ice = { b: 'moon', n: 'Вскрыть лёд', mana: 10, no: ICY, d: `Лёд расходится, и вода снова замедляет.\nМелкая вода: ${FORD} клеток на месяц.\nСкорость в ней: −45%, и врагам, и своим.\nТолько в 11-м и 12-м месяцах.`, aim: 'мелкую воду подо льдом', at: j => G.gr[j.i] === 2 && (j.p || G.t - (j.a ??= G.t) < DAY * .6) ? { x: X(j.i) + .5, y: Y(j.i) + .5 } : null,
    ok: j => ICY() || (G.gr[j.i] !== 2 ? 'Здесь нет льда' : thaw(j.i) ? 'Лёд здесь уже вскрыт' : ''),
    f: (e, j) => {
      const l = []; G.gr.forEach((g, i) => { if (g === 2 && !thaw(i)) l.push([Math.hypot(X(i) - X(j.i), Y(i) - Y(j.i)), i]); }); l.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const n = l.slice(0, FORD).filter(q => q[0] < 7); for (const [, i] of n) S().ic[i] = G.t + DAY; for (const u of [...G.elves, ...G.foes, ...G.animals]) u.pd = -1;
      say(`${e.n} ${gv(e, 'вскрыл', 'вскрыла')} лёд, клеток: ${n.length}. Целый месяц вода снова замедляет всех.`, 'good', X(j.i) + .5, Y(j.i) + .5);
    } };

  MODS.years = {
    init(G) { G.askY ??= 0; G.askN ??= 0; if (G.ye) { G.ye.ic ??= {}; G.ye.fr ??= 0; G.ye.fy ??= 0; G.ye.nw ??= -1; } },
    hewn, feast: () => !!(G.ye && G.ye.fr && G.ye.fy === year()),
    VOW, t: { S, offer, take, breakV, mast, net, on },
    /* запрет обета: пустая строка, если можно */
    no: a => on(BAN[a]) ? `${LV[BAN[a]]}: до конца года нельзя` : '',
    crop: () => (on('garden') ? 1 + .2 * run() : 1) * MODS.tbeast.debt(), mast, rot: () => S().l === year() ? 1.5 : 1,
    spd: (e, w) => w === 'study' && on('mind') ? 1 + .5 * run() : 1,
    mood(e, a) { if (on('hands')) a('Обет чистых рук', Math.round(3 * run())); },
    month(m) {
      const s = S(), y = year(); if (m === 1 && s.l === y - 1) G.st.lean = (G.st.lean || 0) + 1; if (m === 1 && s.m < y) { s.l = s.m === y - 1 ? y : 0; s.m = y + 1 + hash(y, 1) % 4; if (s.l) say('Лес отдыхает после тучного года. Яблок и дикой еды: −60%.\nМыши в закромах, порча еды: +50%.', 'warn'); }
      if (m === 1) s.kp = null; if (m === 1 && s.v && s.v.y < y) { say(`${LV[s.v.k]} сдержан. Слава +2.`, 'good'); s.kp = s.v.y === y - 1 ? { k: s.v.k, n: s.v.n || 1 } : null; if (s.kp && s.kp.n > 2) s.v3 = y; /* три года подряд: цель читает отсюда, ответ на «Обет года» стирает kp */ G.fame = Math.min(100, G.fame + 2); s.v = null; }
      if (m === 5 && s.m === y) say('Ветви гнутся: год будет тучный. Яблок и дикой еды: +120%. Готовьте полки, следующий год будет тощим.', 'good');
      if (m === 1) { s.ic = {}; s.fr = 0; } if (m > 1 && m < 10) thieves();
      if (m === 11 && !EV() && G.gr.some(g => g === 2)) (year() < 3 ? say : jot)(`Лёд встал. До весны по мелкой воде идут как посуху, и свои, и чужие.${G.elves.some(e => knows(e, 'ice') > 0) ? ' Чары «Вскрыть лёд» вернут воду на 12 клетках.' : ''}`);
    },
    slow(dt) {
      const s = S(), k = Math.floor(G.t / DAY * 4); if (k !== s.nk) { s.nk = k; net(); } if (on('open')) G.wand -= dt;
      if (G.foes.length && s.nw !== G.raidN) { const l = hewn(); if (l.length) { s.nw = G.raidN; say(`Корни дрожат: дровосек идёт к дереву корневой сети. Место: ${where(l[0])}.`, 'warn', X(l[0]) + .5, Y(l[0]) + .5); } }
      if (month() < 3 && year() > 1 && s.y1 !== year() && askFree() && !G.foes.length) { s.y1 = year(); G.ask = 'oath'; FX.push({ k: 'ask' }); }
    },
    ui: {
      act(a, v, C) { if (a === 'break') C.sure('Нарушить обет?', 'Настроение всех: −8 на 3 месяца.\nЭтот обет не предложат 5 лет.', 'Нарушить', () => { breakV(); C.open('log'); }); },
      card() { const v = G.ye && G.ye.v; return !v || v.y !== year() ? '' : `<div class="card flat"><h3>${LV[v.k]}</h3><small>${VOW[v.k].d}\nДо конца года ${year()}.</small><div class="row"><button data-m="years" data-a="break">Нарушить обет</button></div></div>`; },
      tree(i, t) { return t.o ? '' : `<p>${t.n ? `Корни связаны с Сердцем рощи.\nО рубке роща узнаёт заранее.${t.g < 1 ? '\nРост: +30%.' : ''}` : `Корни не достают до Сердца рощи.${t.g < 1 ? '\nПосадите деревья цепочкой, просвет до 1 клетки: рост +30%.' : ''}`}</p>`; }
    },
    drawUnder(c, V) {
      if (iced()) { c.fillStyle = 'rgba(226,240,250,.72)'; for (let y = Math.max(0, V.y0 | 0); y <= Math.min(N - 1, V.y1); y++) for (let x = Math.max(0, V.x0 | 0); x <= Math.min(N - 1, V.x1); x++) if (G.gr[ix(x, y)] === 2 && !thaw(ix(x, y))) c.fillRect(x * T, y * T, T, T); }
      const s = V.sel, t = s && s.i != null && G.tree[s.i]; if (!t || !t.n) return; c.fillStyle = 'rgba(255,224,138,.38)'; for (let y = Math.max(0, V.y0 | 0); y <= Math.min(N - 1, V.y1); y++) for (let x = Math.max(0, V.x0 | 0); x <= Math.min(N - 1, V.x1); x++) { const q = G.tree[ix(x, y)]; if (q && q.n) { c.beginPath(); c.ellipse(x * T + 16, y * T + 24, 15, 8, 0, 0, 7); c.fill(); } }
    }
  };
}
