/* Песни леса: дети. Редкие, растут 18 лет, магия рощи становится их даром. Правила: round4/children.md
   G.kids [{ id, n, f, look, hair, b рождение, pa [id, id], pn [имена], pt0 черты родителей, g дар, mk метка, tr черты, ls выученное { дело: число }, m наставник, mt когда можно сменить,
     tk след { ветвь: число }, lt последняя ветвь, cm { ветвь: месяц последних чар }, st 0 | 5 | 12 что уже решено, pt { at, c } ждёт выбора черты, gu кто растит вместо родителей,
     cr сумма заботы, cn месяцев, fg съедено и fw нужно с начала месяца, nl когда мелкая жизнь, ev { k, x, y, u } сейчас потерялся, h [строки], aw увезён к родне, x, y, sp, act }]
   G.wait { a, b, an, bn, t когда родится, tk, lt, cm, nt }
   G.kd { from раньше не спрашивать, y год броска, no до какого времени отложено, ln последнее рождение, q { a, b } просьба ждёт окна, rs своя случайность, back ушедший, pk прошлый ребёнок уже приходил, eg, rt сторона и время набега }
   Взрослый, выросший в роще: e.gift, e.mk, e.fate 1 пока судьба не потрачена, e.hx запас здоровья багряного.
   Дети живут не в G.elves: хор, бой, ритуалы, плен, походы и враги их не видят. */
{
  const X = i => i % N + .5, Y = i => (i / N | 0) + .5, r1 = v => Math.round(v * 10) / 10, n1 = v => String(r1(v)).replace('.', ',');
  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  const yrs = n => `${n} ${pl(n, 'год', 'года', 'лет')}`, left = t => { const m = Math.max(1, Math.ceil(t / DAY)); return m < 24 ? `${m} ${pl(m, 'месяц', 'месяца', 'месяцев')}` : yrs(Math.round(m / 12)); };
  const NEED = 6, TURN = 15, NEAR = 4, MARK = 40, GROWN = 18;
  const BR = { grow: 'лес', beast: 'звери', thorn: 'тернии', moon: 'луна', blood: 'кровь' };
  /* строки дара: [текст, плюс ли это] */
  const GIFT = {
    grow:  { n: 'Дитя леса', d: 'Деревья тянутся к нему.', l: [['Рост деревьев и грядок в 4 клетках: +20%', 1], ['Урон в бою: −20%', 0]], fn: 'Старое дерево', fd: 'Одно дерево на выбор становится вековым.' },
    beast: { n: 'Дитя зверей', d: 'Звери приходят к нему сами.', l: [['Приручение: +50%', 1], ['Знания от его учёбы: −25%', 0]], fn: 'Зов друга', fd: 'Приходит ручной волк или олень, даже если мест для зверей нет.' },
    thorn: { n: 'Дитя терний', d: 'Рядом с ним трава колется.', l: [['Скорость врагов в 5 клетках: −30%', 1], ['Его настроение: −3', 0]], fn: 'Древень', fd: 'Древень встаёт на защиту на 2 месяца.' },
    moon:  { n: 'Дитя луны', d: 'Лунная песня его слушается.', l: [['Его чары исцеления, здоровье: +40%', 1], ['Работа с 4-го по 9-й месяц: −10%', 0]], fn: 'Лунная ночь', fd: 'Раненые встают.\nЗдоровье всех: +60.' },
    blood: { n: 'Багряное дитя', d: 'Кровь слушается его.', l: [['Урон в бою: +10%', 1], ['Вызванные демоны не нападают на рощу, пока он в ней', 1], ['Приручение: −50%', 0], ['Его настроение при скверне ниже 5: −6', 0]], fn: 'Сила крови', fd: 'Его здоровье: +40 навсегда.' },
    quiet: { n: 'Тихое дитя', d: 'Песни его не тронули.', l: [['Рост всех умений: +15%', 1], ['Его настроение: +3', 1], ['Чары петь не может', 0]], fn: 'Тихая сила', fd: 'Все его умения: +2.' }
  };
  const TRB = { grow: ['green', 'voice', 'kind'], beast: ['kind', 'merry', 'pure'], thorn: ['sharp', 'proud', 'early'], moon: ['early', 'pure', 'gloomy'], blood: ['cruel', 'gloomy', 'proud'], quiet: ['sage', 'merry', 'voice'] };
  const BLOOD = 'Кровь при ребёнке';

  const K = () => G.kids || [], D = () => G.kd, age = k => (G.t - k.b) / YEAR, here = () => K().filter(k => !k.aw), bud = k => age(k) < 5;
  const dice = () => { const d = D(); let t = d.rs = (d.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // своя случайность: судьбу старых партий не сдвигает
  const any1 = a => a[Math.floor(dice() * a.length)], mix = a => a.map(q => [dice(), q]).sort((p, q) => p[0] - q[0]).map(q => q[1]);
  const rec = (w, s) => MODS.epic.t.rec('kid', w, { s }), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const mem = (k, t) => { k.h.push(`Год ${year()}. ${t}`); if (k.h.length > 6) k.h.shift(); };

  /* ---------- След и дар ---------- */
  /* ветвь, которая ведёт; поровну решает последнее дело */
  const top1 = T => { const l = Object.keys(T.tk).filter(b => T.tk[b] > 0).sort((a, b) => T.tk[b] - T.tk[a]); return !l.length ? '' : T.tk[T.lt] >= T.tk[l[0]] - 1e-6 ? T.lt : l[0]; };
  const lead = T => sum(T.tk) < NEED - 1e-6 ? 'quiet' : top1(T);
  const turnOf = k => { const s = sum(k.tk), b = top1(k); return b && b !== k.g && k.tk[b] >= TURN - 1e-6 && k.tk[b] > s / 2 ? b : ''; };
  const isK = T => T.b != null && !!T.pa, now1 = T => !isK(T) ? lead(T) : bud(T) ? turnOf(T) || T.g : T.g;
  /* кто сейчас копит след: ожидание и дети до 12 лет, которые в роще */
  const track = () => [...(G.wait ? [G.wait] : []), ...K().filter(k => !k.aw && age(k) < 12)];
  const put1 = (T, b, v) => { T.tk[b] = r1((T.tk[b] || 0) + v); T.lt = b; };
  const add = (b, v) => { if (!BR[b]) return; for (const T of track()) { const a = now1(T); put1(T, b, v); const c = now1(T); if (a !== c) jot(`${isK(T) ? T.n : 'Будущий ребёнок'}: дар теперь другой. Был: ${GIFT[a].n}. Стал: ${GIFT[c].n}.`); } };
  const cast1 = b => { const m = Math.floor(G.t / DAY); for (const T of track()) if (T.cm[b] !== m) { T.cm[b] = m; const a = now1(T); put1(T, b, 1); const c = now1(T); if (a !== c) jot(`${isK(T) ? T.n : 'Будущий ребёнок'}: дар теперь другой. Был: ${GIFT[a].n}. Стал: ${GIFT[c].n}.`); } };
  const RV = [3, 6, 10], branch = b => SPELL[b] && SPELL[b].b || b;
  /* сменит ли ритуал дар: [было, станет] */
  const turn = (r, k) => { const b = RITUAL[r].b; if (!BR[b]) return null; for (const T of track()) { if (isK(T) && !bud(T)) continue; const a = now1(T), z = { ...T, tk: { ...T.tk } }; put1(z, b, RV[k]); const c = now1(z); if (a !== c) return [a, c, T]; } return null; };

  /* ---------- Кто растит ---------- */
  const ops = (e, id) => { const r = e.op[id]; return r ? r.c + r.t + r.r + r.m : 0; };
  function raisers(k) {
    const l = k.pa.map(i => byId(G.elves, i)).filter(Boolean); if (l.length) { k.gu = 0; return l; }
    let e = k.gu && byId(G.elves, k.gu); if (!e) { e = G.elves.slice().sort((a, b) => ops(b, k.pa[0]) + ops(b, k.pa[1]) - ops(a, k.pa[0]) - ops(a, k.pa[1]) || a.id - b.id)[0]; if (e) { k.gu = e.id; if (!k.aw) say(`${k.n} остаётся в роще. Растить будет ${e.n}.`, 'good', k.x, k.y); } } return e ? [e] : [];
  }
  const mentor = k => !bud(k) && k.m && byId(G.elves, k.m) || null;
  /* дело, которое перенимает отрок: дозору детей не учат */
  const craftOf = e => Object.keys(e.sk).filter(w => w !== 'guard').reduce((a, b) => e.sk[b] > e.sk[a] ? b : a);
  const place = k => bud(k) ? raisers(k).some(e => e.home) : beds() > G.elves.length;
  const cradle = () => G.blds.some(b => b.k === 'room' && b.st === 'done' && (b.it || []).some(q => q.k === 'cradle' && q.p >= 1));
  /* забота сейчас: четыре части и колыбель */
  function care(k) {
    const R = raisers(k), g = [...R, mentor(k)].filter(Boolean), l = [
      ['Рядом здоровый взрослый', g.some(e => !e.down && e.hp >= 55), 25], [bud(k) ? 'Есть дом у родителей' : 'Есть место для сна', place(k), 25],
      ['Еды хватает', !(k.fw > 0) || k.fg / k.fw >= .9, 25], ['Настроение тех, кто растит: от 50', R.length > 0 && R.reduce((s, e) => s + e.mood, 0) / R.length >= 50, 25]];
    if (bud(k)) l.push(['Колыбель', cradle(), 15]); return { l, v: Math.min(100, l.reduce((s, q) => s + (q[1] ? q[2] : 0), 0)) };
  }
  const avg = k => k.cn ? k.cr / k.cn : care(k).v;

  /* ---------- Просьба пары ---------- */
  const KNO = () => { const d = D(); return G.t < d.from || G.t < d.no || G.wait || d.q || year() < 4 || G.elves.length < 5 || G.t - d.ln < YEAR * 10 || K().some(bud) || foodMonths() < 2; };
  const pairs = () => { const l = []; for (const a of G.elves) { const b = mateOf(a); if (b && a.id < b.id && !a.apart && !b.apart && a.mood >= 55 && b.mood >= 55) l.push([opin(a, b) + opin(b, a), a, b]); } return l.sort((p, q) => q[0] - p[0] || p[1].id - q[1].id); };
  function wish(m) { const d = D(); if (m < 10 || d.y === year() || KNO()) return; const l = pairs(); if (!l.length) return; d.y = year(); if (dice() < .5) d.q = { a: l[0][1].id, b: l[0][2].id }; }
  const askers = () => { const q = D().q; if (!q) return null; const a = byId(G.elves, q.a), b = byId(G.elves, q.b); return a && b && a.mate === b.id && !a.apart ? [a, b] : null; };
  const born = () => {
    const w = G.wait, all = everyone1(), A = byId(all, w.a), B = byId(all, w.b), P = [A, B].filter(Boolean), g = lead(w), f = dice() < .5 ? 1 : 0;
    const used = new Set([...all.map(e => e.n), ...G.lost.map(e => e.n), ...K().map(k => k.n), w.an, w.bn]), fr = NAMES.filter(n => n[1] === f && !used.has(n[0])), n = any1(fr.length ? fr : NAMES.filter(q => q[1] === f))[0];
    const at = [A, B].map(e => e && byId(G.elves, e.id)).find(Boolean) || { x: N / 2, y: N / 2 + 2 };
    const k = { id: G.nid++, n, f, look: P.length ? P[0].look : Math.floor(dice() * 6), hair: P.length ? P[P.length - 1].hair : Math.floor(dice() * 5), b: G.t, pa: [w.a, w.b], pn: [w.an, w.bn], pt0: w.pt, g, mk: G.taint >= MARK ? 1 : 0, tr: [], ls: {}, m: 0, mt: 0, tk: {}, lt: '', cm: {}, st: 0, pt: null, gu: 0, cr: 0, cn: 0, fg: 0, fw: 0, nl: G.t + DAY * (10 + dice() * 4), ev: null, h: [], aw: 0, x: at.x, y: at.y, sp: 1.7, pc: 0 };
    G.kids.push(k); G.wait = null; D().ln = G.t; say(`У ${gen(w.an, w.a)} и ${gen(w.bn, w.b)} родился ребёнок: ${n}.`, 'good', k.x, k.y); FX.push({ k: 'heart', x: k.x, y: k.y }); rec(8, `В ${year()} году у нас родился ребёнок. Имя: ${n}. ${GIFT[g].n}.`); mem(k, `Дар: ${GIFT[g].n}.${k.mk ? ' Есть метка скверны.' : ''}`);
  };
  /* имя в нужном падеже: 1 родительный, 3 винительный */
  const dec = (n, f, c) => { try { return ElfWorld.decl(n, f ? 1 : 0)[c] || n; } catch (e) { return n; } };
  const gen = (n, id) => { const e = byId(everyone1(), id); return dec(n, e ? e.f : (NAMES.find(q => q[0] === n) || [0, 0])[1], 1); };

  /* ---------- Черты ---------- */
  const okT = (k, t) => t !== 'old' && !k.tr.includes(t) && !CLASH.some(c => c.includes(t) && c.some(q => q !== t && k.tr.includes(q)));
  function cards(k, at) {
    const n = avg(k) >= 75 ? 3 : 2, l = mix(TRB[lead(k)]).filter(t => okT(k, t)), p = at === 12 ? mix(k.pt0).find(t => !k.tr.includes(t) && (t === 'old' || okT(k, t))) : 0, o = l.filter(t => t !== p).slice(0, p ? n - 1 : n); if (p) o.push(p);
    for (const t of mix(Object.keys(TRAITS))) { if (o.length >= n) break; if (!o.includes(t) && okT(k, t)) o.push(t); } return o;
  }
  const take = (k, t) => { k.pt = null; k.tr.push(t); say(`${k.n}: новая черта «${TRAITS[t].n}».`, 'good', k.x, k.y); mem(k, `Черта: ${TRAITS[t].n}.`); rec(4, `${k.n} растёт. Черта: ${TRAITS[t].n.toLowerCase()}.`); };
  /* 5 и 12 лет: дар, метка, черта. След начинается заново */
  function step1(k, at) {
    if (k.pt) take(k, k.pt.c[0]); k.st = at; const c = cards(k, at);
    if (at === 5) {
      const b = turnOf(k); if (b) { say(`Дар определился. Был: ${GIFT[k.g].n}. Стал: ${GIFT[b].n}.`, 'good', k.x, k.y); k.g = b; rec(6, `Песни рощи сменили дар. ${k.n}: ${GIFT[b].n.toLowerCase()}.`); mem(k, `Дар сменился: ${GIFT[b].n}.`); } else say(`${k.n}: дар определился, это ${GIFT[k.g].n}.`, 'good', k.x, k.y);
      if (G.taint >= MARK && !k.mk) { k.mk = 1; say(`${k.n}: появилась метка скверны.`, 'warn', k.x, k.y); mem(k, 'Появилась метка скверны.'); } for (const b1 of G.blds) if (b1.k === 'room' && b1.it && b1.it.some(q => q.k === 'cradle')) { b1.it = b1.it.filter(q => q.k !== 'cradle'); MODS.room.api.calc(b1); }
      if (!k.m) say(`${k.n} уже отрок. Выберите наставника в карточке ребёнка.`, 'warn', k.x, k.y);
    }
    k.tk = {}; k.lt = ''; k.cm = {}; if (avg(k) < 40) take(k, c[0]); else k.pt = { at, c };
  }

  /* ---------- 18 лет ---------- */
  function grown(k, a) {
    const o = Object.keys(k.ls).sort((p, q) => k.ls[q] - k.ls[p])[0], hi = avg(k) >= 75; const e = mkElf(k.x, k.y); // mkElf сам кладёт эльфа в рощу
    Object.assign(e, { id: k.id, n: k.n, f: k.f, look: k.look, hair: k.hair, age: a || GROWN, ag: 0, past: 'grove', tr: k.tr.slice(), op: {}, gr: [], tt: [], mate: 0, came: k.b, gift: k.g, fate: 1, mood: 70, home: 0 }); if (k.mk) e.mk = 1;
    for (const w in WORK) { e.sk[w] = Math.max(2, k.ls[w] || 0); e.pr[w] = w === 'craft' || w === 'art' || w === 'guard' ? 1 : 2; } if (o) { if (hi) e.sk[o] = Math.min(20, e.sk[o] + 2); e.pr[o] = o === 'sing' ? 2 : 3; }
    e.sp = 2.1 * tf(e, 'walk'); e.kn = k.g === 'quiet' ? {} : { [k.g]: 1 }; for (const i of k.pa) { const p = byId(everyone1(), i); if (p) { rel(p, e.id).m += 40; rel(e, i).m += 40; } } return e;
  }
  function eighteen(k) {
    if (k.pt) take(k, k.pt.c[0]); G.kids = G.kids.filter(q => q !== k); if (typeof ELF !== 'undefined' && ELF.ctx && ELF.ctx.sel && ELF.ctx.sel.id === k.id) ELF.ctx.sel = null;
    if (avg(k) < 40) {
      const { x, y, h, ev, ...o } = k; D().back = { ...o, h: [], left: G.t, t: G.t + YEAR * 3 }; for (const i of k.pa) { const p = byId(everyone1(), i); if (p) feel(p, `Ушёл ребёнок: ${k.n}`, -8, 12); }
      say(`${k.n}: 18 лет. ${gv(k, 'Он ушёл', 'Она ушла')} искать другую рощу: заботы было мало. Настроение родителей: −8 на год.`, 'bad', k.x, k.y); rec(6, `${k.n} ${gv(k, 'вырос и ушёл', 'выросла и ушла')} искать другую рощу.`); return;
    }
    const e = grown(k); think('В роще вырос ребёнок', 6, 3); say(`${e.n}: 18 лет. Настроение всех: +6 на 3 месяца. В карточке есть кнопка судьбы.`, 'good', e.x, e.y); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 3 }); rec(8, `${e.n} ${gv(e, 'вырос', 'выросла')} в роще. ${GIFT[e.gift].n}.`);
  }

  /* ---------- Судьба: один раз ---------- */
  const treeNo = i => { const t = i != null && G.tree[i]; return !t || t.o ? 'Коснитесь дерева' : t.g < 1 ? 'Дерево ещё молодое' : t.g >= 2 ? 'Это дерево уже вековое' : ''; };
  function fate(e, v) {
    if (!e || !e.fate || !GIFT[e.gift]) return 'Судьба уже сбылась'; const g = e.gift;
    if (g === 'grow') { const no = treeNo(v); if (no) return no; G.tree[v].g = 2.4; FX.push({ k: 'bloom', x: X(v), y: Y(v), r: 3 }); count(); }
    if (g === 'beast') { const k = v === 'deer' ? 'deer' : 'wolf'; mkAnimal(k, e.x + 1, flatY(e.y), 1); }
    if (g === 'thorn') { const c = ctr(G.blds[0]); G.ents.push({ id: G.nid++, x: c.x, y: c.y + 2, sp: 1.25, hp: 320, s: 'oak', life: DAY * 2, cd: 0 }); }
    if (g === 'moon') for (const q of G.elves) { q.down = 0; q.hp = Math.min(100, q.hp + 60); }
    if (g === 'blood') e.hx = e.hm = 40;
    if (g === 'quiet') for (const w in WORK) e.sk[w] = Math.min(20, e.sk[w] + 2);
    e.fate = 0; say(`Судьба: ${GIFT[g].fn}. ${e.n}. ${GIFT[g].fd.replace(/\n/g, ' ')}`, 'good', e.x, e.y); rec(7, `${e.n}: ${GIFT[g].fn.toLowerCase()}. Это бывает раз в жизни.`); return '';
  }

  /* ---------- Дары в деле. Отрок даёт половину и только тем, кто рядом ---------- */
  const youth = (g, u, d) => K().some(k => !k.aw && k.g === g && !bud(k) && hyp(k, u) < (d || NEAR));
  const works = (e, w) => {
    let v = 1; if (e.gift) { if (e.gift === 'beast') v *= w === 'beast' ? 1.5 : w === 'study' ? .75 : 1; if (e.gift === 'blood' && w === 'beast') v *= .5; if (e.gift === 'moon' && month() > 3 && month() < 10) v *= .9; }
    if (K().length) { if (w === 'beast') { if (youth('beast', e)) v *= 1.25; if (youth('blood', e)) v *= .75; } for (const k of K()) if (!k.aw) { if (age(k) < 1 && k.pa.includes(e.id)) v *= .85; if (k.m === e.id && !bud(k) && w === craftOf(e) && hyp(k, e) < NEAR) v *= 1.1; } } return v;
  };
  const snare = f => { let v = 1; for (const e of G.elves) if (e.gift === 'thorn' && !e.down && hyp(e, f) < 5) v = .7; if (v === 1 && K().length && youth('thorn', f, 5)) v = .85; return v; };
  function aura(dt) { // рост рядом с дитём леса: та же мера, что в slow() sim.js, умноженная на прибавку
    const L = [...G.elves.filter(e => e.gift === 'grow').map(e => [e, .2]), ...here().filter(k => k.g === 'grow' && !bud(k)).map(k => [k, .1])]; if (!L.length) return; const M = new Map();
    for (const [u, v] of L) { if (u.y >= N) continue; for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) if (Math.hypot(x, y) <= 4 && inb((u.x | 0) + x, (u.y | 0) + y)) { const i = ix((u.x | 0) + x, (u.y | 0) + y); M.set(i, Math.max(M.get(i) || 0, v)); } }
    const s = season(), tg = (G.lv.grow > 0 ? 1.5 : 1) * [1.4, 1.2, .9, .5][s] * (G.rain > 0 ? 1.3 : 1);
    for (const [i, v] of M) { const t = G.tree[i], c = G.crop[i]; if (t && !t.o && t.g < 1) t.g = Math.min(1, t.g + v * dt * Math.min(2.5, tg) / SPECIES[t.s].grow); if (c && c.g >= 0 && c.g < 1) c.g = Math.min(1, c.g + v * dt / (CROPS[c.k].days * DAY) * (s === 3 ? CROPS[c.k].winter || 1 : 1)); }
  }

  /* ---------- Метка: набег виден за 2 месяца ---------- */
  const marked = () => K().find(k => k.mk && !k.aw) || G.elves.find(e => e.mk);
  const sideN = p => p.y < 3 ? 'с севера' : p.y > N - 3 ? 'с юга' : p.x < N / 2 ? 'с запада' : 'с востока';
  const sees = () => { const d = D(), t = G.raidT; return d && d.eg && t < 1e11 && t > G.t && marked() ? { m: dateOf(t).m, side: sideN(d.eg) } : null; };
  function sense() { const d = D(), t = G.raidT, k = marked(); if (!k || t > 1e11 || G.foes.length) { if (!k) d.eg = null; return; } if (t - G.t > DAY * 2 || t <= G.t) return; if (d.eg && Math.abs(d.rt - t) < DAY * .2) return; d.eg ??= MODS.war && MODS.war.peek() || edge(); d.rt = t; say(`${k.n} чует беду. Набег: месяц ${dateOf(t).m}, ${sideN(d.eg)}.`, 'warn', k.x, k.y); }

  /* ---------- Еда: своя, без мяса пленных ---------- */
  const rate = k => k.aw ? 0 : bud(k) ? 5 : 8, eats = () => K().reduce((s, k) => s + rate(k), 0) + MODS.lore.eats();
  const feed = n => { const all = Object.keys(G.pan).filter(k => k !== 'flesh' && G.pan[k] > 0).sort((a, b) => ROT[b] - ROT[a]); let q = n; for (const k of all) { const t = Math.min(G.pan[k], q); G.pan[k] -= t; q -= t; if (q <= 0) break; } sumFood(); return n - q; };

  /* ---------- Мелкая жизнь ---------- */
  const TN = ['Большой Нос', 'Скрип', 'Тётушка Кора', 'Лохмач', 'Сонный', 'Шептун', 'Дедушка Сук', 'Зелёная Шапка'];
  const LIFE = {
    name: k => { const l = []; for (let i = 0; i < N * N; i++) { const t = G.tree[i]; if (t && t.g >= 1 && !t.o && !t.lf && !t.anc && !t.mem && !t.gd && !t.vt && !t.br && !t.or && !occ[i] && Math.hypot(X(i) - k.x, Y(i) - flatY(k.y)) < 9) l.push(i); } if (!l.length || G.life.things.some(t => t.k === 'tree' && t.by === k.id && !t.gone)) return ''; const i = any1(l), t = G.tree[i], id = G.nid++, nm = any1(TN); t.lf = id; G.life.things.push({ id, k: 'tree', i, x: X(i), y: Y(i), n: `${SPECIES[t.s].n} «${nm}», хозяин: ${k.n}`, by: k.id, bn: k.n, q: 2, y0: year(), h: [`Год ${year()}, месяц ${month()}. ${k.n} ${gv(k, 'дал', 'дала')} дереву имя: ${nm}.`], v: 0, ad: 1 }); return `${gv(k, 'Дал', 'Дала')} дереву имя: ${nm}.`; },
    draw: k => { const b = raisers(k).map(e => byId(G.blds, e.home)).find(q => q && q.k === 'room' && q.st === 'done' && !q.dr); if (!b) return ''; b.dr = k.n; MODS.room.api.calc(b); return 'Рисунок на стене дома. Красота комнаты: +1.'; },
    hare: k => { if (G.animals.filter(a => a.tame).length >= tameCap() || k.y >= N) return ''; mkAnimal('hare', k.x + .6, k.y, 1); return `${gv(k, 'Принёс', 'Принесла')} домой зайца. Заяц ручной.`; },
    lost: k => { const p = raisers(k).find(e => !e.ord && !e.down && e.job && e.job.k !== 'sleep'), l = []; if (!p || G.foes.length || night() || k.y >= N) return ''; for (let i = 0; i < N * N; i++) if (G.crop[i]) l.push(i); if (!l.length) return ''; const i = any1(l); k.ev = { k: 'lost', x: X(i), y: Y(i), u: G.t + DAY * .4 }; p.job = { k: 'kidf', id: k.id, w: 0 }; p.path = []; p.pd = -1; return `${gv(k, 'Потерялся', 'Потерялась')} в саду. ${p.n} уже ищет.`; },
    axes: () => { G.know += 5; return 'Спросил о людях: зачем им топоры? Знания: +5.'; },
    hum: k => { const b = G.blds.find(q => q.st === 'sing' && q.p > 0 && q.p < .9 && q.k !== 'world' && Math.hypot(ctr(q).x - k.x, flatY(ctr(q).y) - flatY(k.y)) < 14); if (!b) return ''; b.p += .05; return 'Подпевает издали. Стройка рядом: +5%.'; },
    pal: k => { const e = any1(G.elves.filter(q => !k.pa.includes(q.id))); if (!e) return ''; feel(e, `Дружба с ребёнком: ${k.n}`, 5, 3); return `Новый друг: ${e.n}. Его настроение: +5 на 3 месяца.`.replace('Его', gv(e, 'Его', 'Её')); },
    seed: k => { const l = []; for (let i = 0; i < N * N; i++) if (bare(i) && Math.hypot(X(i) - k.x, Y(i) - flatY(k.y)) < 6 && Math.hypot(X(i) - N / 2, Y(i) - N / 2) > 6) l.push(i); if (!l.length) return ''; const i = any1(l); G.tree[i] = { s: any1(['oak', 'birch', 'apple']), g: .05, hp: 1, n: 1 }; return `${gv(k, 'Посадил', 'Посадила')} семя. Дерево растёт на 30% быстрее.`; }
  };
  function small(k) { k.nl = G.t + DAY * (4 + dice() * 2); if (G.foes.length || k.ev) return; for (const n of mix(Object.keys(LIFE))) { if (n === k.ll) continue; let t = LIFE[n](k); if (!t) continue; if (n === 'axes' && k.f) t = t.replace('Спросил', 'Спросила'); k.ll = n; mem(k, t); mild('kidsay', `${k.n}: ${t[0].toLowerCase() + t.slice(1)}`, '', k.x, k.y); return; } }

  /* ---------- Поведение ---------- */
  const HC = () => ctr(G.blds[0]);
  /* укрытие: нора, если есть; иначе Сердце; если враги у Сердца, дальний от них край */
  function shelter(k) {
    const d = MODS.crown.den(k); if (d) return d; const h = HC(), dist = (x, y) => Math.min(...G.foes.map(f => Math.hypot(f.x - x, flatY(f.y) - y))); k.far = dist(h.x, h.y) <= (k.far ? 18 : 10) ? 1 : 0; if (!k.far) return { x: h.x + 1.2, y: h.y + 1.6 };
    let b = null, bd = -1; for (let a = 0; a < 16; a++) { const x = N / 2 + Math.cos(a * .393) * 27, y = N / 2 + Math.sin(a * .393) * 27, v = dist(x, y); if (v <= bd || !pass(x | 0, y | 0)) continue; const p = find(h.x | 0, (h.y | 0) + 1, x | 0, y | 0); if (p.length && p[p.length - 1] === ix(x | 0, y | 0)) { bd = v; b = { x, y }; } } return b || { x: h.x + 1.2, y: h.y + 1.6 };
  }
  const bedOf = k => { const R = raisers(k), e = R.find(q => q.home), b = !bud(k) && G.blds.find(q => q.st === 'done' && bedsOf(q) > G.elves.filter(z => z.home === q.id).length && MODS.crown.ok(q)) || e && byId(G.blds, e.home); if (!b || !MODS.crown.ok(b)) return null; const c = b.k === 'room' ? e && e.home === b.id ? MODS.room.bedAt(e, b) : ctr(b) : ctr(b); return { x: c.x + (b.k === 'room' ? 0 : .3), y: c.y + .3 }; };
  function move(k, dt) {
    k.pc -= dt; k.zz = 0; k.mv = 0; if (!(k.y < N) && k.nop > 6) { k.y = flatY(k.y); k.nop = 0; k.path = []; k.pd = -1; if (!pass(k.x | 0, k.y | 0)) { const h = HC(); k.x = h.x; k.y = h.y + 1.6; } }
    if (G.foes.length) { k.ev = null; if (!k.hid || (k.hd -= dt) <= 0) { k.hid = shelter(k); k.hd = 5; } k.act = 'hide'; k.sp = 2.6; go(k, k.hid.x, k.hid.y, dt, .5); return; } k.hid = null; k.far = 0;
    if (k.ev) { if (G.t > k.ev.u) k.ev = null; else { k.act = 'lost'; k.sp = 1.7; go(k, k.ev.x, k.ev.y, dt, .4); return; } }
    if (night()) { const b = bedOf(k) || { x: HC().x + 1.6, y: HC().y + 1.8 }; k.act = 'sleep'; k.sp = 2.1; if (go(k, b.x, b.y, dt, .5)) { k.zz = 1; if (hyp(k, b) > 1.3 && !(k.pc > 0)) { k.pd = -1; k.pc = 4; } } return; }
    const m = mentor(k), L = m ? [m] : raisers(k), e = L.sort((a, b) => hyp(a, k) - hyp(b, k))[0]; k.act = m ? 'learn' : 'play'; const s = Math.floor(G.t / 7) + k.id * 13, a = (s * 2.399) % 6.283, r = 1 + s * 7 % 10 / 9, c = e ? { x: e.x, y: e.y } : { x: HC().x, y: HC().y + 1.8 };
    let x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r * .8; if (!pass(x | 0, y | 0) || (y / N | 0) !== (c.y / N | 0)) { x = c.x + .5; y = c.y + .3; } const d = hyp(k, c); k.sp = d > 7 ? 2.7 : d > 3 ? 2.2 : 1.5; go(k, x, y, dt, d > 3 ? 1 : .35);
  }

  /* ---------- Окна ---------- */
  if (typeof ASK !== 'undefined') {
    const gl = o => `${GIFT[o.g].n}. ${GIFT[o.g].d}`, noBed = () => beds() <= G.elves.length ? 'Нет места для сна' : '';
    ASK.kid = { x: 1, t: 'Пара хочет ребёнка', d: () => { const p = askers(); return p ? `${p[0].n} и ${p[1].n} хотят ребёнка.\nЖдать: год. Растёт: ${GROWN} лет.\nЕда: половина взрослой порции.\nНастроение всех: +4.\nМагия рощи станет его даром.` : 'Пара передумала.'; }, o: [
      ['Пусть будет', () => { const p = askers(); D().q = null; if (!p) return; const [a, b] = p; G.wait = { a: a.id, b: b.id, an: a.n, bn: b.n, pt: [...new Set([...a.tr, ...b.tr])], t: G.t + YEAR, tk: {}, lt: '', cm: {}, nt: 0 }; say(`${a.n} и ${b.n} ждут ребёнка. Родится через год. Дар видно в меню «Эльфы».`, 'good', a.x, a.y); }],
      ['Не сейчас<small>настроение пары −4 на 6 месяцев; спросят через 2 года</small>', () => { const p = askers(); D().q = null; D().no = G.t + YEAR * 2; for (const e of p || []) feel(e, 'Ребёнка отложили', -4, 6); }]] };
    const wants = () => K().find(k => k.pt && !k.aw);
    ASK.kidtr = { x: 1, get t() { const k = wants(); return k ? `${k.n}: ${k.pt.at} лет` : 'Черта'; }, d: () => { const k = wants(); return k ? `${gv(k, 'Каким он', 'Какой она')} растёт? Выберите черту.\nЗабота: ${Math.round(avg(k))}%.` : ''; }, get o() { const k = wants(); return k ? k.pt.c.map(t => [`${TRAITS[t].n}<small>${TERM.traitD(t)}</small>`, () => take(k, t)]) : [['Дальше', () => { }]]; } };
    ASK.kidback = { x: 1, t: 'Кто-то знакомый', d: () => { const o = D().back; return `${o.n} снова здесь. Три года ${gv(o, 'он искал', 'она искала')} другую рощу.\n${gl(o)}`; }, o: [
      ['Оставайся<small>нужно место для сна</small>', () => { const o = D().back, p = spot(12, 18); D().back = null; Object.assign(o, { x: p.x, y: p.y }); const e = grown(o, GROWN + 3); say(`${e.n} ${gv(e, 'вернулся', 'вернулась')} домой.`, 'good', e.x, e.y); rec(6, `${e.n} ${gv(e, 'вернулся', 'вернулась')} в рощу.`); }, noBed],
      ['Доброй дороги', () => { const o = D().back; D().back = null; say(`${o.n} ${gv(o, 'ушёл', 'ушла')} дальше.`, ''); }]] };
    ASK.kidpast = { x: 1, t: 'Гость из прежней рощи', d: () => { const o = G.past.kid; return `${o.n} ${gv(o, 'вырос', 'выросла')} в соседней роще. ${gv(o, 'Его', 'Её')} дом был в прежней.\n${gl(o)}`; }, o: [
      ['Живи с нами<small>нужно место для сна</small>', () => { const o = G.past.kid, p = spot(12, 18), e = grown({ id: G.nid++, n: o.n, f: o.f, look: Math.floor(dice() * 6), hair: Math.floor(dice() * 5), g: o.g, tr: mix(TRB[o.g]).slice(0, 1), ls: {}, pa: [], b: G.t, cr: 50, cn: 1, x: p.x, y: p.y }, GROWN + 6); say(`${e.n} ${gv(e, 'пришёл', 'пришла')} жить в рощу. ${GIFT[e.gift].n}.`, 'good', e.x, e.y); rec(6, `К нам ${gv(e, 'пришёл', 'пришла')} ${e.n}, дитя прежней рощи.`); }, noBed],
      ['Дать хлеба в дорогу<small>еда −5</small>', () => { takeFood(5); }]] };
  }
  const pop = k => { G.ask = k; FX.push({ k: 'ask' }); };
  const doors = () => {
    if (G.foes.length || !askFree()) return; const d = D(); if (d.q) { if (!askers()) d.q = null; else return pop('kid'); } if (K().some(k => k.pt && !k.aw)) return pop('kidtr'); if (d.back && G.t > d.back.t) return pop('kidback');
    if (!d.pk && G.past && G.past.kid && G.t > YEAR * 1.2 && beds() > G.elves.length) { d.pk = 1; pop('kidpast'); }
  };

  MODS.room.IT.cradle = { n: 'Колыбель', w: 1, l: 12, g: 'home', flat: 1, hide: () => !G.wait && !K().some(bud), d: 'Стоит, пока ребёнку нет 5 лет.\nЗабота о ребёнке: +15%.\nМатериал не нужен.' };

  MODS.kids = {
    eats, trace: b => cast1(branch(b)), snare, side: big => { const d = D(), p = !big && sees2() ? d.eg : null; return p; }, sees,
    /* лечит сильнее: дитя луны сам, отрок луны помогает тому, кто поёт рядом */
    heal: e => e.gift === 'moon' ? 1.4 : K().length && youth('moon', e) ? 1.2 : 1,
    /* демоны: багряное дитя держит их в узде */
    peace: () => G.elves.some(e => e.gift === 'blood') ? 0 : here().some(k => k.g === 'blood' && !bud(k)) ? .5 : 1,
    last: () => { const l = K(); return l.length ? `\n${l.map(k => dec(k.n, k.f, 3)).join(' и ')} забрала соседняя роща.` : ''; }, digest: () => { const k = K()[0]; return k ? { n: k.n, f: k.f, g: k.g } : null; }, gifts: GIFT,
    init(g) { g.kids ??= []; g.wait ??= null; g.kd ??= { from: g.t > DAY ? g.t + YEAR : 0, y: 0, no: 0, ln: -1e9, q: null, rs: (g.seed | 0) ^ 0x51ab3 }; for (const k of g.kids) { k.h ??= []; k.ls ??= {}; } },
    jobn: { kidf: 'ищет ребёнка' },
    month(m) {
      wish(m); if (track().length) { const S = new Set(); for (const b of G.blds) if (b.k === 'room' && b.st === 'done' && b.as && b.as.temple) { const q = b.it.find(z => z.k === 'altar' && z.p >= 1); if (q && q.ded) S.add({ wood: 'grow', moon: 'moon', blood: 'blood' }[q.ded]); } for (const b of S) if (b) add(b, .2); }
      for (const k of here()) { k.cr += care(k).v; k.cn++; k.fg = k.fw = 0; }
    },
    step(dt) { for (const k of K()) if (!k.aw) move(k, dt); },
    slow(dt) {
      const d = D(); if (!G.elves.length && !G.gone.length && !G.over) { G.over = 1; FX.push({ k: 'over', t: 'В роще не осталось ни одного эльфа.' + MODS.kids.last() }); return; }
      if (G.wait) { const w = G.wait; if (!w.nt && w.t - G.t < DAY * 3) { w.nt = 1; say(`Скоро дар определится. Сейчас: ${GIFT[lead(w)].n}.`, 'warn'); } if (G.t >= w.t) born(); }
      const hung = G.elves.some(e => e.mal >= 60);
      for (const k of K().slice()) {
        if (k.aw) { k.b += dt; k.nl += dt; k.mt += dt; if (!hung && foodMonths() >= 3) { k.aw = 0; const h = HC(); k.x = h.x; k.y = h.y + 1.8; k.path = []; k.pd = -1; k.ox = null; say(`${k.n} снова дома. Еды хватает.`, 'good', k.x, k.y); mem(k, 'Снова дома.'); } continue; }
        const n = rate(k) * dt / DAY; k.fw += n; k.fg += feed(n); if (hung) { k.aw = 1; k.ev = null; k.zz = 0; say(`Голод. ${k.n}: ребёнка увезли к родне. ${gv(k, 'Вернётся', 'Вернётся')}, когда еды будет на 3 месяца.`, 'bad', k.x, k.y); mem(k, 'Жизнь у родни: в роще был голод.'); continue; }
        const a = age(k); if (k.st < 5 && a >= 5) step1(k, 5); else if (k.st < 12 && a >= 12) step1(k, 12); if (!k.nt && a > 4.75 && a < 5) { k.nt = 1; say(`Скоро дар определится. Сейчас: ${GIFT[now1(k)].n}.`, 'warn', k.x, k.y); } if (a >= GROWN) { eighteen(k); continue; }
        const m = mentor(k); if (m) { const w = craftOf(m), v = k.ls[w] || 2; if (v < m.sk[w] - 1) k.ls[w] = Math.min(m.sk[w] - 1, v + .8 * (k.g === 'quiet' ? 1.075 : 1) * dt / YEAR); } if (G.t > k.nl) small(k);
      }
      aura(dt); sense(); for (const e of G.elves) { if (e.mk && !(e.job && e.job.k === 'sleep')) e.rest = Math.max(0, e.rest - dt * 75 * .25 * tf(e, 'rest') / DAY); if (e.hm && e.hx < e.hm && e.hp >= 99 && !e.down) e.hx = Math.min(e.hm, e.hx + dt * 40 / DAY); } doors();
    },
    rite(r) {
      const q = RITUAL[r.k]; if (q.b) add(q.b, RV[r.r]); if (q.vic) { const P = new Set(K().filter(k => !k.aw).flatMap(k => k.pa)); for (const e of G.elves) if (P.has(e.id) && !hasT(e, 'cruel')) feel(e, BLOOD, -8, 6); }
      if (r.k === 'heal' && r.r > 1) for (const k of K()) if (k.mk && !k.aw) { k.mk = 0; say(`${k.n}: метка скверны снята.`, 'good', k.x, k.y); mem(k, 'Метка скверны снята.'); }
    },
    tamed() { add('beast', 2); }, raided(win) { if (win && done('hedge').length) add('thorn', 2); D().eg = null; },
    mood(e, a) {
      const l = K(); if (l.length) { const h = here(); if (h.length) a('В роще ребёнок', h.some(k => age(k) < 1) ? 4 : 2); const my = l.filter(k => k.pa.includes(e.id)); if (my.some(k => k.aw)) a('Ребёнок у родни', -10); else if (my.length) a('Мой ребёнок', my.some(bud) ? 6 : 3); }
      if (e.gift === 'thorn') a('Дар: Дитя терний', -3); if (e.gift === 'quiet') a('Дар: Тихое дитя', 3); if (e.gift === 'blood' && G.taint < 5) a('Дар: мало скверны', -6);
    },
    spd: works, voice: e => works(e, 'sing'), learn: e => e.gift === 'quiet' ? 1.15 : K().length && youth('quiet', e) ? 1.075 : 1, dmg: e => e.gift === 'blood' ? .1 : 0, hit: e => e.gift === 'grow' ? .8 : 1,
    /* сила крови: запас принимает удар, который свалил бы с ног */
    spare(e) { if (!(e.hx > 0)) return false; const v = e.hp + e.hx; e.hx = 0; if (v <= 0) return false; e.hp = v; return true; },
    run(e, j, dt, a) { if (j.k !== 'kidf') return false; const k = byId(K(), j.id); j.w += dt; if (!k || !k.ev || k.aw || G.foes.length || j.w > 45) { a.fin(); return true; } if (go(e, k.x, k.y, dt, 1.1) || hyp(e, k) < 1.4) { k.ev = null; a.fin(); say(`${e.n} и ${k.n} снова вместе.`, '', k.x, k.y); mem(k, `${gv(k, 'Нашёлся', 'Нашлась')}. Вреда нет.`); } return true; },
    t: { age, avg, care, cards, lead, turnOf, now1, track, turn, born, wish, pairs, grown, eighteen, fate, feed, raisers, craftOf, small, LIFE, shelter, step1, take, KNO, TRB, treeNo, marked }
  };
  const sees2 = () => D() && D().eg && marked();

  /* ---------- Экран ---------- */
  const B = (a, v, t, k, no) => `<button data-m="kids" data-a="${a}" data-v="${v}"${k === 'card' ? ' class="card flat" style="background:var(--p3);width:100%"' : k ? ` class="${k}"` : ''}${no ? ' disabled' : ''}>${t}</button>`;
  const gl = (g, fate1) => `<small>${GIFT[g].d}</small>${GIFT[g].l.map(q => `<b class="fx ${q[1] ? 'pl' : 'mi'}">${q[0]}.</b>`).join('')}${fate1 ? `<b class="fx">Судьба «${GIFT[g].fn}», один раз.</b><small>${GIFT[g].fd}</small>` : ''}`;
  const tkL = T => { const l = Object.keys(BR).filter(b => T.tk[b] > 0).sort((a, b) => T.tk[b] - T.tk[a]).map(b => `${BR[b]} ${n1(T.tk[b])}`).join(', '); return l ? l[0].toUpperCase() + l.slice(1) + '.' : 'Песен ещё не было.'; };
  const WAYS = 'Чары: +1, раз в месяц на ветвь.\nРитуал: +3, +6 или +10.\nХрам, посвящённый вами: +0,2 в месяц.\nПриручён зверь: звери +2.\nНабег отбит, есть терновник: тернии +2.';
  /* сколько магии набрано и к чему идёт */
  function trail(T) {
    const s = sum(T.tk), a = isK(T) ? age(T) : -1; if (a >= 12) return ''; const g = now1(T), h = a < 0 ? `Магии набрано: ${n1(s)}, нужно ${NEED}.` : a < 5 ? `Магии набрано: ${n1(s)}.` : `Магии набрано: ${n1(s)}, нужно ${NEED}.`;
    const till = a < 0 ? T.t - G.t : ((a < 5 ? 5 : 12) - a) * YEAR; return `<div class="card flat"><h3>${a < 5 ? 'Магия рощи' : 'Вторая черта'}</h3><small>${h}\n${tkL(T)}${a >= 0 && a < 5 ? `\nДар сменится, если другая ветвь наберёт ${TURN} и больше половины.` : ''}</small><b class="fx">${a < 5 ? `Дар определится через ${left(till)}.` : `Черта определится через ${left(till)}. Впереди: ${lead(T) === 'quiet' ? 'тишина' : BR[lead(T)]}.`}</b>${a < 5 ? `<small>Скверна: ${Math.round(G.taint)}. Метка появится от ${MARK}.</small>` : ''}<details><summary>Откуда берётся след</summary><small>${WAYS}</small></details></div>`;
  }
  const giftB = (g, h) => `<button class="card flat" style="background:var(--p3)" data-m="kids" data-a="gift" data-v="${g}"><h3>${h}: ${GIFT[g].n}</h3><small>${GIFT[g].d} Коснитесь, чтобы прочесть.</small></button>`;
  const MK = `<div class="card flat"><h3>Метка скверны</h3><small>Он чувствует беду раньше других.</small><b class="fx pl">Точный месяц и сторона набега: известны за 2 месяца.</b><b class="fx mi">Устаёт: на 25% быстрее.</b>`;
  const ACT = { hide: 'прячется от врагов', lost: 'потерялся в саду', sleep: 'спит', play: 'играет', learn: 'учится у наставника' };
  const back = { s: null };
  function kidCard(k) {
    const a = Math.floor(age(k)), c = care(k), v = Math.round(avg(k)), R = raisers(k), m = mentor(k), P = k.pn.map((n, i) => byId(G.elves, k.pa[i]) ? `<button data-e="${k.pa[i]}">${n}</button>` : '').join('');
    let h = `<p><b>${bud(k) ? 'Росток' : 'Отрок'}. ${k.aw ? 'Сейчас у родни, пока в роще голод.' : `Сейчас ${k.act === 'lost' && k.f ? 'потерялась в саду' : ACT[k.act] || 'играет'}.`}</b></p>${k.aw ? '<p>Вернётся, когда еды будет на 3 месяца. До тех пор не растёт и не набирает магию.</p>' : ''}`;
    if (k.pt) h += `<h3 class="rh">Черта в ${k.pt.at} лет: выберите</h3>${k.pt.c.map(t => `<button class="card flat" style="background:var(--p3)" data-m="kids" data-a="trait" data-v="${k.id}|${t}"><h3>${TRAITS[t].n}</h3><small>${TERM.traitD(t)}</small></button>`).join('')}`;
    h += giftB(now1(k), age(k) < 5 ? 'Дар сейчас' : 'Дар') + (bud(k) ? '' : '<p>До 18 лет дар действует вполсилы и только рядом с ребёнком.</p>') + trail(k);
    if (k.mk) h += MK + '<small>Снимает: Великое исцеление, пока ребёнку нет 18.</small></div>';
    if (!bud(k)) {
      const no = k.mt > G.t, ls = Object.keys(k.ls).map(w => `${WORK[w].toLowerCase()} ${n1(k.ls[w])}`).join(', '); h += `<h3 class="rh">Наставник: ${m ? m.n : 'не выбран'}</h3><p>${m ? `Перенимает: ${WORK[craftOf(m)].toLowerCase()}. ${m.n} работает рядом с ребёнком на 10% быстрее.` : 'Пока ходит за родителями и ничему не учится.'}${ls ? `\nУже умеет: ${ls}.` : ''}</p>`;
      h += no ? `<p>Сменить можно через ${left(k.mt - G.t)}.</p>` : `<details${m ? '' : ' open'}><summary>${m ? 'Сменить наставника' : 'Выбрать наставника'}</summary><p>Навык растёт на 0,8 в год, но не выше навыка наставника минус 1. Менять можно раз в год.</p>${G.elves.filter(e => e !== m).sort((p, q) => q.sk[craftOf(q)] - p.sk[craftOf(p)]).map(e => `<button class="rel" data-m="kids" data-a="mentor" data-v="${k.id}|${e.id}"><span>${e.n}<small>${WORK[craftOf(e)]}</small></span><b>${e.sk[craftOf(e)] | 0}</b></button>`).join('')}</details>`;
    }
    h += `<h3 class="rh">Забота: ${v}%</h3><div class="bar"><span>В среднем</span><div><i style="width:${v}%"></i></div><b>${v}</b></div><details><summary>В этом месяце: ${c.v}%</summary>${c.l.map(q => `<div class="th"><span>${q[0]}</span><b class="${q[1] ? 'pl' : 'mi'}">${q[1] ? `+${q[2]}%` : 'нет'}</b></div>`).join('')}</details><p>От 75%: выбор из 3 черт, в 18 лет +2 к главному навыку.\nОт 40%: выбор из 2 черт.\nНиже: черта выпадет сама, в 18 лет уйдёт из рощи.</p>`;
    if (k.tr.length) h += `<h3 class="rh">Черты</h3>${k.tr.map(TERM.trait).join('')}`; h += `<h3 class="rh">${P ? 'Родители' : 'Растит'}</h3><div class="row wrap">${P || R.map(e => `<button data-e="${e.id}">${e.n}</button>`).join('')}</div>`; if (k.h.length) h += `<h3 class="rh">Что было</h3>${k.h.slice().reverse().map(t => `<p>${t}</p>`).join('')}`; return [`${k.n}, ${a ? yrs(a) : 'меньше года'}`, h];
  }
  const waitCard = () => { const w = G.wait, g = lead(w); return ['Ждут ребёнка', `<p>${w.an} и ${w.bn}. Родится через ${left(w.t - G.t)}.</p>${giftB(g, 'Дар сейчас')}${trail(w)}<p>${cradle() ? 'Колыбель готова: забота +15%.' : 'Колыбель даст заботе +15%. Она в списке «Поставить самому», раздел «Жильё», в карточке комнаты.'}</p>`]; };
  const showS = (C, s) => { C.sel = s; C.open('sel'); C.sel = s; };
  MODS.kids.ui = {
    /* касание ребёнка: ui.js спрашивает раньше остальных, иначе спящего закроет его дом */
    touch(p) { let r = null, d = .75; const L = typeof ELF !== 'undefined' && ELF.ctx ? ELF.ctx.lv : 0; for (const k of here()) if ((k.y / N | 0) === L) { const l = Math.hypot(k.x - p.x, flatY(k.y) - .35 - p.y); if (l < d) { d = l; r = k; } } return r && !G.elves.some(e => (e.y / N | 0) === L && Math.hypot(e.x - p.x, flatY(e.y) - .5 - p.y) < d) ? { t: 'kid', id: r.id } : null; },
    sel(s) {
      if (s.t === 'kid') { const k = byId(K(), s.id); return k ? kidCard(k) : null; } if (s.t === 'kwait') return G.wait ? waitCard() : null;
      if (s.t === 'kgift') { const l = s.g === 'all' ? Object.keys(GIFT) : [s.g]; return [s.g === 'all' ? 'Все дары' : GIFT[s.g].n, `${l.map(g => `<div class="card flat">${s.g === 'all' ? `<h3>${GIFT[g].n}</h3>` : ''}${gl(g, 1)}</div>`).join('')}<p>До 18 лет дар действует вполсилы и только рядом с ребёнком. Судьба сбывается после 18.</p><div class="row">${s.g === 'all' ? '' : B('gift', 'all', 'Все дары')}${s.b ? B('back', 1, 'Назад') : ''}</div>`]; } return null;
    },
    act(a, v, C) {
      if (a === 'open') { const k = byId(K(), +v); if (k) { showS(C, { t: 'kid', id: k.id }); if (!k.aw) { C.setLv(k.y / N | 0); C.lookAt(k.x, flatY(k.y)); } } return; } if (a === 'wait') return void showS(C, { t: 'kwait' });
      if (a === 'gift') { const s = C.sel; if (s && s.t !== 'kgift') back.s = { ...s }; return void showS(C, { t: 'kgift', g: v, b: back.s ? 1 : 0 }); } if (a === 'back') { if (back.s) showS(C, back.s); return; }
      if (a === 'trait') { const [id, t] = v.split('|'), k = byId(K(), +id); if (k && k.pt && k.pt.c.includes(t)) take(k, t); return; }
      if (a === 'mentor') { const [id, e1] = v.split('|'), k = byId(K(), +id), e = byId(G.elves, +e1); if (!k || !e || bud(k)) return; if (k.mt > G.t) return `Сменить можно через ${left(k.mt - G.t)}`; k.m = e.id; k.mt = G.t + YEAR; k.path = []; k.pd = -1; mem(k, `Наставник: ${e.n}.`); C.toast(`${k.n} учится у наставника: ${e.n}`, 'good'); return; }
      if (a === 'fate') { const [id, w] = v.split('|'), e = byId(G.elves, +id); if (!e || !e.fate) return; if (e.gift === 'grow') return void C.startPut({ m: 'mod', mod: 'kids', what: 'tree', id: e.id, i: null, x: Math.round(e.x), y: Math.round(flatY(e.y)) }); return void C.sure(`Судьба: ${GIFT[e.gift].fn}`, `${GIFT[e.gift].fd}\nСработает один раз.`, 'Пусть сбудется', () => { const no = fate(e, w); if (no) C.toast(no, 'bad'); }); }
    },
    elf(e) {
      const l = K().filter(k => k.pa.includes(e.id) || k.gu === e.id || k.m === e.id); let h = ''; if (G.wait && (G.wait.a === e.id || G.wait.b === e.id)) h += B('wait', 1, `<h3>Ждёт ребёнка</h3><small>родится через ${left(G.wait.t - G.t)}</small>`, 'card'); for (const k of l) h += B('open', k.id, `<h3>${k.m === e.id ? 'Ученик' : 'Ребёнок'}: ${k.n}</h3><small>${age(k) < 1 ? 'меньше года' : yrs(Math.floor(age(k)))}</small>`, 'card');
      if (e.gift) { const g = GIFT[e.gift]; h += `<div class="card flat"><h3>Дар: ${g.n}</h3>${gl(e.gift)}</div>`; if (e.mk) h += MK + '</div>'; if (e.hm) h += `<p>Запас здоровья сверх сотни: ${Math.round(e.hx)} из ${e.hm}. Копится снова, когда ${gv(e, 'он здоров', 'она здорова')}.</p>`; if (e.fate) h += `<h3 class="rh">Судьба «${g.fn}», один раз</h3><p>${g.fd}</p><div class="row">${e.gift === 'beast' ? B('fate', e.id + '|wolf', 'Волк', 'go') + B('fate', e.id + '|deer', 'Олень', 'go') : B('fate', e.id + '|', 'Судьба', 'go')}</div>`; } return h;
    },
    /* строки в меню «Эльфы» */
    list: () => (G.wait ? B('wait', 1, `<h3>Ждут ребёнка</h3><small>${G.wait.an} и ${G.wait.bn}. Осталось: ${left(G.wait.t - G.t)}.\nДар сейчас: ${GIFT[lead(G.wait)].n}.</small>`, 'card') : '') + K().map(k => B('open', k.id, `<h3>${k.n}, ${age(k) < 1 ? 'меньше года' : yrs(Math.floor(age(k)))}</h3><small>${k.aw ? 'Сейчас у родни.' : bud(k) ? 'Росток.' : 'Отрок.'} ${GIFT[now1(k)].n}.${k.pt ? '\nЖдёт выбора черты.' : !bud(k) && !mentor(k) ? '\nНужен наставник.' : ''}</small>`, 'card')).join(''),
    /* строка на чарах и ритуале */
    tag(b, v) { b = branch(b); const T = track(); if (!T.length || !BR[b]) return ''; const m = Math.floor(G.t / DAY); return v ? `След на ребёнке: ${BR[b]} +${RV[v - 1]}` : T.every(q => q.cm[b] === m) ? `След на ребёнке: ${BR[b]}, в этом месяце уже есть` : `След на ребёнке: ${BR[b]} +1`; },
    /* ритуал сменит дар: сначала спросить */
    turn(r, k, C, go1) { const q = turn(r, k); if (!q) return go1(); C.modal(`<h2>Дар ребёнка сменится</h2><p>Сейчас: ${GIFT[q[0]].n}.\nСтанет: ${GIFT[q[1]].n}.</p><p>${GIFT[q[1]].l.map(z => z[0] + '.').join('\n')}</p><button data-o="1" class="go">Петь</button><button data-o="0">Не петь</button>`, i => { if (i) go1(); C.repaint(); }); },
    draw(f) { for (const k of here()) f(k, bud(k) ? .55 : .75); },
    zz(f) { for (const k of here()) if (k.zz) f(k); },
    tap(p, q) { p.x = q.x | 0; p.y = q.y | 0; p.i = null; for (const dy of [0, 1, 2]) { const i = inb(p.x, p.y + dy) ? ix(p.x, p.y + dy) : -1; if (i >= 0 && G.tree[i] && !G.tree[i].o) { p.i = i; break; } } },
    putInfo(p) { const no = treeNo(p.i); return { t: 'Старое дерево', d: no || `${SPECIES[G.tree[p.i].s].n} станет вековым деревом.`, bad: no, soft: p.i == null }; }, steps: () => ['Отмена', 'Выбрать'],
    confirm(p, C) { const e = byId(G.elves, p.id), no = fate(e, p.i); if (no) C.toast(no, 'bad'); return !no; }, putDraw(c, p, mark) { if (p.i != null) treeNo(p.i) ? mark(p.i % N, p.i / N | 0, 'rgba(255,91,77,.45)', '#ff5b4d') : mark(p.i % N, p.i / N | 0, 'rgba(255,224,138,.6)', '#ffe08a'); }
  };
}
