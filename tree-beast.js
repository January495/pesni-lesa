/* Песни леса: узлы древа beast5, beast6, grow5, grow6, moon5, moon6, moon7. Состояние G.tb:
   mist до какого времени туман, mn номер набега, который уже прятали, wash год последней Чистой воды,
   loan { y год расплаты, v доля }, back год последней Лунной тропы, who кого зовут,
   out [{ e эльф целиком, t когда ушёл, mate, op { id: мнение о нём }, gr { id: обиды на него } }] ушедшие за 2 года, не больше трёх.
   a.post { x, y } пост зверя, p.an зверь в отряде похода, c.rt когда с грядки сняли урожай. */
{
  const TB = () => G.tb, know = id => MODS.study.know(id), X = i => i % N, Y = i => i / N | 0;
  const TERM2 = YEAR * 2, REST5 = 5, AMB = 10, REACH = 8, WALK = 25;
  const low = t => t[0].toLowerCase() + t.slice(1), mon = t => { const m = Math.max(1, Math.ceil(t / DAY)); return `${m} мес.`; };
  const btn = (a, v, t, no, k) => `<div class="row"><button data-m="tbeast" data-a="${a}" data-v="${v}" ${k ? `class="${k}"` : ''} ${no ? 'disabled' : ''}>${t}${no ? `<small>${no}</small>` : ''}</button></div>`;
  /* клетка под серединой пальца; дойти можно, если она на той же суше, что и Сердце */
  const home1 = () => RG[ix(N / 2, N / 2 + 2)], reach = (x, y) => inb(x, y) && pass(x, y) && !occ[ix(x, y)] && RG[ix(x, y)] === home1();

  /* ---------- Звериный дозор ---------- */
  const fierce = a => a.tame && (a.k === 'wolf' || a.k === 'bear');
  const postNo = (x, y) => !reach(x, y) ? 'Сюда зверю не пройти' : G.animals.some(a => a.post && a.tame && a.post.x === x + .5 && a.post.y === y + .5) ? 'Здесь уже есть пост' : '';
  /* зверь на посту: идёт на чужих, что ближе 22 клеток к посту, и возвращается. Отвечает true, если занят боем */
  const guard = (a, dmg, dt) => {
    const P = a.post; let f = null, d = 1e9; for (const q of G.foes) if (q.y < N && Math.hypot(q.x - P.x, q.y - P.y) < 22) { const l = hyp(a, q); if (l < d) { d = l; f = q; } }
    if (f) { if (d > 1.1) go(a, f.x, f.y, dt, .6); else if (a.cd <= 0) { a.cd = 1.2; a.fl = f.x < a.x ? 1 : 0; hurtFoe(f, dmg); } return true; }
    a.tx = P.x; a.ty = P.y; a.w = 5; if (G.foes.length) { go(a, P.x, P.y, dt, .5); return true; } return false;
  };

  /* ---------- Звериный спутник ---------- */
  const PET = { deer: 'Поход короче на 1 месяц', owl: 'Знания: +25', wolf: 'Погибнет вместо эльфа', bear: 'Погибнет вместо эльфа' };
  const petOf = id => { const a = id && know('beast6') && byId(G.animals, id); return a && a.tame && PET[a.k] ? a : null; };
  const months = (mo, id) => { const a = petOf(id); return a && a.k === 'deer' ? Math.max(1, mo - 1) : mo; };
  const take = (p, id) => { const a = petOf(id); if (!a) return; G.animals = G.animals.filter(q => q !== a); a.want = 0; a.hold = 0; a.tx = null; p.an = a; };
  const pet = (p, full) => {
    const a = p.an; if (!a) return; p.an = null; const s = spot(8, 14); a.x = s.x; a.y = s.y; a.path = []; a.pd = -1; G.animals.push(a);
    if (full && a.k === 'owl') { G.know += 25; say('Сова вернулась из похода и помнит дорогу. Знания: +25.', 'good', a.x, a.y); }
  };
  const shield = (p, e) => { const a = p.an; if (!a || !fierce(a)) return ''; p.an = null; think('Гибель ручного зверя', -6, 2, 2); return ` ${a.k === 'wolf' ? 'Волк' : 'Медведь'} закрыл собой эльфа и погиб. ${e.n} ${gv(e, 'цел', 'цела')}.`; };

  /* ---------- Шагающий корень ---------- */
  const srcNo = i => {
    const t = G.tree[i]; if (!t || t.o) return 'Коснитесь взрослого дерева'; if (G.wall[i]) return 'Ствол держит стену, ему нельзя уходить'; if (t.g < 1) return 'Саженец ещё слаб: ходят только взрослые деревья'; if (t.anc) return 'Именное древо никуда не пойдёт'; if (t.mem) return memNo(t); if (t.gd) return 'Здесь спит страж';
    return t.lf ? 'У дерева есть хозяин, он против' : t.br || t.or ? 'Дерево растит вещь, его не отвлекают' : CRN && (t.vt || MODS.crown.over(i)) || t.vt || CPT.has(i) ? 'Это дерево держит помост или нору' : t.f ? 'Дерево горит' : occ[i] ? 'Дерево обещано зданию' : '';
  };
  const dstNo = (i, x, y) => {
    const j = ix(x, y); if (!inb(x, y)) return 'За краем леса'; const d = Math.hypot(x - X(i), y - Y(i)); if (d > REACH) return `Слишком далеко, клеток: ${Math.ceil(d)}. Дерево пройдёт не больше ${REACH}`;
    return !free(j) || (G.bog || []).some(b => b.i === j) || (G.wp || []).some(p => p.i === j) ? 'Место занято' : '';
  };
  const walkNo = j => G.foes.length ? 'Пока в роще чужие, деревья не ходят' : j ? srcNo(j.i) || dstNo(j.i, j.x | 0, j.y | 0) : '';
  SPELL.walk = {
    b: 'grow', lvl: 5, n: 'Шагающий корень', mana: WALK, d: `Взрослое дерево переходит на новое место.\nДалеко: до ${REACH} клеток.\nДерево теряет: полвека роста.`, aim: 'взрослое дерево',
    put: e => ({ m: 'mod', mod: 'tbeast', what: 'walk', id: e.id, src: null }), no: () => walkNo(), ok: j => walkNo(j),
    at: j => G.tree[j.i] && !srcNo(j.i) && (j.p || G.t - (j.a ??= G.t) < DAY) ? { x: X(j.i) + .5, y: Y(j.i) + .5 } : null,
    f: (e, j) => {
      const no = walkNo(j), i = ix(j.x | 0, j.y | 0); if (no) { G.mana += WALK; if (e.spell) e.spell.walk = 0; return say(`Дерево не пошло. ${no}.`, 'warn', X(j.i), Y(j.i)); }
      const t = G.tree[j.i]; G.tree[j.i] = null; t.g = Math.max(1, t.g - .5); delete t.n; G.tree[i] = t; FX.push({ k: 'bloom', x: X(i) + .5, y: Y(i) + .5, r: 1.5, soft: 1 }); say(`${e.n} ${gv(e, 'уговорил', 'уговорила')} дерево перейти. ${SPECIES[t.s].n} на новом месте.`, 'good', X(i), Y(i));
    }
  };
  const singer = i => G.elves.filter(e => knows(e, 'walk') && !castNo(e, 'walk') && !deaf(e)).sort((a, b) => Math.hypot(a.x - X(i), a.y - Y(i)) - Math.hypot(b.x - X(i), b.y - Y(i)))[0];
  const nobody = () => { const l = G.elves.filter(e => knows(e, 'walk')); return l.length ? deaf(l[0]) || castNo(l[0], 'walk') : 'Нужен эльф с учёбой 8 или со своей песней роста'; };

  /* ---------- Заёмная весна ---------- */
  const DEBT = [.1, .2, .3], fresh1 = c => c.rt != null && G.t - c.rt < YEAR;
  const owes = () => { const l = []; G.crop.forEach((c, i) => { if (c && c.k !== 'vine' && !MODS.garden.busy(i) && (c.g >= 0 && c.g < 1 || c.g < 0 && fresh1(c))) l.push(i); }); return l; };
  const inR = (l, r, x, y) => r > 1 || x == null ? l : l.filter(i => Math.hypot(X(i) + .5 - x, Y(i) + .5 - y) <= RITUAL.loan.aim[r]);
  RITUAL.loan = {
    n: 'Заёмная весна', b: 'grow', u: 5, at: 5, aim: [7, 11, 46], choir: [3, 6, 10], mana: [80, 140, 220], work: [40, 100, 200], d: ['Круг 7 клеток, грядки созреют сразу. Урожай сада в следующем году: −10%', 'Круг 11 клеток. Урожай в следующем году: −20%', 'Весь сад. Урожай в следующем году: −30%'],
    no(r, x, y) { const L = TB().loan; return L && L.y >= year() ? `Сад в долгу до конца ${L.y}-го года. Второй раз занять нельзя` : month() === 9 ? 'В 10-м месяце мороз погубит урожай. Спойте после него' : !inR(owes(), r, x, y).length ? 'Здесь нечему зреть: нужны растущие грядки или те, что дали урожай за последний год' : ''; }
  };
  const lend = r => {
    const l = inR(owes(), r.r, r.x, r.y); if (!l.length) { addMana(manaOf('loan', r.r) * .7); return say('Заёмной весне нечего было будить. 70% маны вернулось.', 'warn'); }
    for (const i of l) { const c = G.crop[i]; if (c.g < 0) c.e = .5; c.g = 1; } TB().loan = { y: year() + 1, v: DEBT[r.r] }; say(`Сад созрел раньше срока, клеток: ${l.length}. Урожай сада в году ${year() + 1}: −${DEBT[r.r] * 100}%.`, 'good', r.x, r.y);
  };

  /* ---------- Песнь тумана ---------- */
  const LATE = [.5, 1, 2], misty = () => !!TB() && TB().mist > G.t;
  RITUAL.mist = {
    n: 'Песнь мглы', b: 'moon', u: 5, at: 5, choir: [3, 5, 9], mana: [60, 110, 200], work: [15, 45, 110], d: ['Набег позже на полмесяца, столько же держится туман', 'Набег позже на месяц, туман на месяц', 'Набег позже на 2 месяца, туман на 2 месяца'],
    no: () => G.foes.length ? 'Чужие уже в роще' : !G.notch || !(G.raidT < 1e11) ? 'О набеге пока ничего не известно, прятаться не от кого' : TB().mn === G.raidN ? 'От этого набега уже прятались. Второй раз не заблудятся' : ''
  };
  const fogUp = () => { if (misty() && !(G.wx && G.wx.k === 'fog' && G.wx.on)) G.wx = { k: 'fog', a: G.t, u: TB().mist, on: 1 }; };
  const hide = r => {
    if (RITUAL.mist.no()) { addMana(manaOf('mist', r.r) * .7); return say('Туман опоздал. 70% маны вернулось.', 'warn'); }
    const d = LATE[r.r] * DAY; G.raidT += d; G.warned = 0; TB().mn = G.raidN; TB().mist = G.t + d; G.wx = null; fogUp(); G.wand = Math.max(G.wand, G.t) + d; say(`Туман лёг на рощу. Набег позже на ${['полмесяца', 'месяц', '2 месяца'][r.r]}. Пока туман: рост сада −50%, гости не приходят.`, 'good');
  };

  /* ---------- Чистая вода ---------- */
  const OFF = [10, 25, 45], ANGER = [10, 20, 35], FLOOR = 10, CALM = YEAR / 2;
  RITUAL.wash = {
    n: 'Чистая вода', b: 'moon', u: 6, at: 6, choir: [3, 6, 10], mana: [60, 110, 180], work: [30, 80, 170], d: OFF.map((v, i) => `Скверна −${v}, но не ниже ${FLOOR}. Злость людей и гоблинов +${ANGER[i]}`),
    no: () => TB().wash === year() ? 'В этом году эту песню уже пели' : G.taint <= FLOOR ? `Скверна не выше ${FLOOR}, смывать нечего` : G.ents.some(u => u.s === 'demon' && u.pt) ? 'В роще демон по договору, вода от него уходит' : TB().bl > G.t ? `Кровь ещё не остыла. Вода возьмёт её через ${mon(TB().bl - G.t)}` : ''
  };
  const rinse = r => {
    const no = RITUAL.wash.no(); if (no) { addMana(manaOf('wash', r.r) * .7); return say(`Вода не пришла. ${no}. 70% маны вернулось.`, 'warn'); }
    const v = Math.min(OFF[r.r], Math.max(0, G.taint - FLOOR)); G.taint -= v; TB().wash = year(); for (const f of ['lumber', 'goblin']) G.hate[f] = Math.min(100, G.hate[f] + ANGER[r.r]); G.rain = Math.max(G.rain, DAY * .2);
    say(`Дождь унёс скверну в чужие ручьи. Скверна −${Math.round(v)}, злость людей и гоблинов +${ANGER[r.r]}.`, 'good');
  };

  /* ---------- Лунная тропа ---------- */
  const alive1 = () => new Set(everyone1().map(e => e.id));
  /* снимок ушедшего: он сам, мнение остальных о нём и пара. Дела и дорога остаются в лесу */
  const keep = e => {
    const c = JSON.parse(JSON.stringify({ ...e, job: null, ord: null, path: [], pr: G.duty && G.duty.pr[e.id] || e.pr })), op = {}, gr = {};
    for (const q of everyone1()) if (q !== e) { if (q.op[e.id]) op[q.id] = { ...q.op[e.id] }; const l = q.gr.filter(g => g.w === e.id); if (l.length) gr[q.id] = l.map(g => ({ ...g })); }
    TB().out.push({ e: c, t: G.t, mate: e.mate || 0, op, gr }); if (TB().out.length > 3) TB().out.splice(singing() && TB().out[0].e.id === TB().who ? 1 : 0, 1);
  };
  const singing = () => !!G.rit && G.rit.k === 'trail';
  /* срок вышел или эльф вернулся сам, другой дорогой */
  const prune = () => { const S = TB(); S.out = S.out.filter(q => (G.t - q.t < TERM2 || singing() && S.who === q.e.id) && !everyone1().some(e => e.id === q.e.id || e.n === q.e.n)); };
  const calls = () => { const l = TB().out.filter(q => G.t - q.t < TERM2 || singing()); return l.find(q => q.e.id === TB().who) || l[l.length - 1] || null; };
  const RT = RITUAL.trail = {
    n: 'Лунная тропа', b: 'moon', u: 7, at: 7, one: 1, choir: [7, 7, 7], mana: [200, 200, 200], work: [150, 150, 150],
    get d() { const q = G && TB() && calls(), t = q ? `Вернётся ${q.e.n}. Обиды приносит с собой. Янтарь −${AMB}` : `Вернётся ушедший из рощи. Янтарь −${AMB}`; return [t, t, t]; },
    no() {
      const S = TB(), q = calls(), g = G.epic && G.epic.g; if (!q) return 'За последние 2 года никто не ушёл, звать некого'; if (S.back && year() - S.back < REST5) return `Тропа ляжет снова в году ${S.back + REST5}`;
      if (g && g.k === 'left' && g.e && g.e.n === q.e.n) return `${q.e.n} уже стоит у рощи и ждёт ответа`; if (everyone1().some(e => e.n === q.e.n)) return `${q.e.n} уже в роще`; return G.sh.amber < AMB ? `Нужно янтаря: ${AMB}, есть ${G.sh.amber}` : beds() <= G.elves.length ? 'Нужно свободное место для сна' : '';
    },
    pay(s) { G.sh.amber -= AMB * s; if (s > 0) { const q = calls(); TB().who = q ? q.e.id : 0; } }
  };
  const comeHome = () => {
    const S = TB(), q = S.out.find(z => z.e.id === S.who); S.who = 0; if (!q || everyone1().some(e => e.id === q.e.id || e.n === q.e.n)) { G.sh.amber += AMB; return say('На тропу никто не вышел. Янтарь остался в роще.', 'warn'); }
    S.out = S.out.filter(z => z !== q); S.back = year(); const e = q.e, p = spot(12, 18), L = alive1(), all = everyone1();
    e.age += Math.floor((G.t - q.t) / YEAR); for (const w in WORK) if (e.sk[w] == null) { e.sk[w] = 1 + (e.id * 7 + w.length) % 4 + e.ag; e.pr[w] = 1; }
    Object.assign(e, { x: p.x, y: p.y, path: [], pd: -1, pc: 0, job: null, ord: null, zz: 0, read: 0, th: 0, down: 0, by: '', pack: 0, beg: 0, mal: 0, food: 70, rest: 75, hp: Math.max(60, e.hp), mood: Math.max(50, e.mood), cath: G.t + DAY, idle: 0, mute: 0, dn: 0, mate: 0, apart: 0, singing: 0 });
    delete e.bd; if (G.duty) delete G.duty.pr[e.id]; if (e.home && !(room(byId(G.blds, e.home)) > 0)) e.home = 0; if (e.lf) { e.lf.urge = null; e.lf.dr = null; }
    /* связи: только с теми, кто ещё здесь */
    for (const id in e.op) if (!L.has(+id)) delete e.op[id]; e.gr = e.gr.filter(g => RACE[g.w] || L.has(g.w)); e.tt = e.tt.filter(t => t.u > G.t);
    for (const z of all) { if (q.op[z.id]) z.op[e.id] = q.op[z.id]; if (q.gr[z.id]) { z.gr.push(...q.gr[z.id]); if (z.gr.length > 5) { z.gr.sort((a, b) => b.n - a.n); z.gr.length = 5; } } z.tt = z.tt.filter(t => t.t !== `Разлука: ${e.n}` && t.t !== `Не хватает друга: ${e.n}`); }
    const m = q.mate && all.find(z => z.id === q.mate); if (m && !m.mate) { m.mate = e.id; e.mate = m.id; m.apart = 0; feel(m, `${e.n} снова дома`, 12, 12); }
    G.elves.push(e); if (G.left) G.left = G.left.filter(z => z.n !== e.n); if (G.epic && G.epic.left) G.epic.left = G.epic.left.filter(z => z.n !== e.n);
    feel(e, 'Меня позвали домой', 10, 12); FX.push({ k: 'bloom', x: p.x, y: p.y, r: 2 }); say(`По лунной воде ${gv(e, 'вернулся', 'вернулась')} ${e.n}. ${e.gr.length ? 'Обиды тоже дома.' : 'Обид не осталось.'}`, 'good', p.x, p.y);
    if (typeof WORLD !== 'undefined') WORLD.note(`${e.n} ${gv(e, 'вернулся', 'вернулась')} в рощу по лунной тропе.`, 3);
  };

  const DONE = { loan: lend, mist: hide, wash: rinse, trail: comeHome };
  MODS.tbeast = {
    init(g) { const s = g.tb ??= {}; s.mist ??= 0; s.mn ??= -1; s.wash ??= 0; s.bl ??= 0; s.loan ??= null; s.back ??= 0; s.who ??= 0; s.out ??= []; },
    guard, months, take, pet, shield, misty, away: () => { let n = 0; for (const p of G.trek && G.trek.out || []) if (p.an) n++; return n; },
    crop: () => misty() ? .5 : 1, debt: () => { const l = TB() && TB().loan; return l && l.y === year() ? 1 - l.v : 1; },
    left: keep, slow() { fogUp(); for (const a of G.animals) if (a.post && !a.tame) delete a.post; }, month: prune,
    rite(r) { if (RITUAL[r.k].vic) TB().bl = G.t + CALM; if (DONE[r.k]) DONE[r.k](r); },
    t: { srcNo, dstNo, postNo, petOf, calls, keep, comeHome, owes, singer },
    ui: {
      animal(a) { if (!know('beast5') || !fierce(a)) return ''; return `<p>${a.post ? 'Стоит на посту, ждёт' : 'На посту ждёт'} чужих и нападает первым.\nЗамечает: за 22 клетки от поста.</p>` + btn('post', a.id, a.post ? 'Сменить пост' : 'Поставить на пост', '', 'go') + (a.post ? btn('free', a.id, 'Снять с поста') : ''); },
      tree(i, t) { if (!know('grow5') || t.g < 1 || t.o) return ''; const no = walkNo() || srcNo(i) || (singer(i) ? '' : nobody()); return btn('walk', i, `Перевести на другое место: мана ${WALK}`, no) + (no ? '' : `<small>Далеко: до ${REACH} клеток. Дерево теряет полвека роста.</small>`); },
      plant() { const l = TB().loan, o = []; if (l && l.y === year()) o.push(`Сад отдаёт долг. Урожай до конца года: −${Math.round(l.v * 100)}%.`); else if (l && l.y > year()) o.push(`Сад взял взаймы. Урожай в году ${l.y}: −${Math.round(l.v * 100)}%.`); if (misty()) o.push(`Туман в роще. Рост сада: −50% ещё ${mon(TB().mist - G.t)}`); return o.length ? `<div class="card flat"><small>${o.join('\n')}</small></div>` : ''; },
      /* выбор зверя при сборе похода */
      crew(id) {
        if (!know('beast6')) return ''; const l = G.animals.filter(a => a.tame && PET[a.k]), s = petOf(id); if (!l.length) return '<p class="m">Зверя взять нельзя: нет ручного оленя, совы, волка или медведя.</p>';
        return `<h3 class="rh">Взять зверя</h3><div class="row wrap">${l.map(a => `<button class="${s === a ? 'sel' : ''}" data-m="trek" data-a="pet" data-v="${a.id}">${a.nm || ANIMAL[a.k].n}<small>${PET[a.k]}</small></button>`).join('')}</div>`;
      },
      /* в «Книге ушедших»: кого ещё можно позвать домой */
      gone() {
        if (!know('moon7')) return ''; const l = TB().out.filter(q => G.t - q.t < TERM2); if (!l.length) return ''; const old = TB().who;
        const h = l.slice().reverse().map(q => { TB().who = q.e.id; const no = singing() ? 'Тропу уже поют' : trailNo(); return `<div class="card flat"><h3>${q.e.n}</h3><small>Звать можно ещё ${mon(q.t + TERM2 - G.t)}\nЦена: 200 маны и ${AMB} янтаря. Хор: 7.</small>${btn('trail', q.e.id, 'Позвать домой', no, 'go')}</div>`; }).join(''); TB().who = old; return `<h3 class="rh">Лунная тропа</h3>${h}`;
      },
      act(a, v, C) {
        if (a === 'post') { const q = byId(G.animals, +v); if (!q || !fierce(q)) return 'Зверя здесь нет'; C.lookAt(q.x, q.y); C.startPut({ m: 'mod', mod: 'tbeast', what: 'post', id: q.id }); return; }
        if (a === 'free') { const q = byId(G.animals, +v); if (q) { delete q.post; q.w = 0; } return; }
        if (a === 'walk') { const e = singer(+v), no = walkNo() || srcNo(+v) || (e ? '' : nobody()); if (no) return no; C.lookAt(X(+v) + .5, Y(+v) + .5); C.startPut({ m: 'mod', mod: 'tbeast', what: 'walk', id: e.id, src: +v }); return; }
        if (a === 'trail') { const o = TB().who; TB().who = +v; const no = trailNo(); if (no) { TB().who = o; return no; } MODS.kids.ui.turn('trail', 0, C, () => { const no = ritual('trail', 0); if (no) return C.toast(no, 'bad'); C.toast('Хор собирается у Круга песен', 'good'); C.open('rit'); }); }
      },
      steps: p => p.what === 'post' ? ['Отмена', 'Поставить'] : ['Отмена', p.src == null ? 'Выбрать дерево' : 'Перевести сюда'],
      putInfo(p) {
        if (p.what === 'post') { const a = byId(G.animals, p.id), b = a ? postNo(p.x, p.y) : 'Зверя больше нет'; return { bad: b, t: `Пост: ${a ? low(ANIMAL[a.k].n) : ''}`, d: b || 'Зверь будет ждать здесь и первым встретит чужих.' }; }
        const e = byId(G.elves, p.id), i = ix(p.x, p.y); if (!e) return { bad: 'Певца больше нет', t: 'Шагающий корень', d: 'Певца больше нет' };
        const b = p.src == null ? srcNo(i) : walkNo({ i: p.src, x: p.x, y: p.y }); return { bad: b, t: `Шагающий корень: ${e.n}`, d: b || (p.src == null ? 'Это дерево пойдёт. Теперь выберите его.' : `Дерево станет здесь. Мана: ${WALK}.`), soft: p.src == null };
      },
      confirm(p, C) {
        if (p.what === 'post') { const a = byId(G.animals, p.id), no = !a ? 'Зверя больше нет' : postNo(p.x, p.y); if (no) { C.toast(no, 'bad'); return false; } a.post = { x: p.x + .5, y: p.y + .5 }; a.w = 0; C.note(294, .4, .06); C.toast(`${ANIMAL[a.k].n} идёт на пост`, 'good'); return true; }
        if (p.src == null) { p.src = ix(p.x, p.y); C.note(294, .3, .05); return false; }
        const e = byId(G.elves, p.id), no = e ? cast(e, 'walk', { i: p.src, x: p.x + .5, y: p.y + .5 }) : 'Певца больше нет'; if (no) { C.toast(no, 'bad'); return false; } C.note(523, .6, .05); C.toast(`${e.n} поёт: Шагающий корень`, 'good'); return true;
      },
      putDraw(c, p, mark) {
        const no = MODS.tbeast.ui.putInfo(p).bad; if (p.src != null) { c.strokeStyle = 'rgba(255,224,138,.7)'; c.lineWidth = 2; c.beginPath(); c.arc((X(p.src) + .5) * T, (Y(p.src) + .5) * T, REACH * T, 0, 7); c.stroke(); mark(X(p.src), Y(p.src), 'rgba(255,224,138,.6)', '#ffe08a'); }
        no ? mark(p.x, p.y, 'rgba(255,91,77,.45)', '#ff5b4d') : mark(p.x, p.y, 'rgba(255,224,138,.5)', '#ffe08a');
      }
    },
    /* пост выбранного зверя виден кругом */
    drawUnder(c, V) { const s = V.sel, a = s && s.t === 'animal' && byId(G.animals, s.id); if (!a || !a.post) return; c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.ellipse(a.post.x * T, a.post.y * T, 15, 10, 0, 0, 7); c.stroke(); c.setLineDash([]); }
  };
  const trailNo = () => G.rit ? 'Один ритуал уже идёт' : G.elves.length < RT.choir[0] ? `Нужно эльфов: ${RT.choir[0]}` : RT.no(0) || (!choirPay(200, 7) ? 'Не хватает маны: нужно 200' : '');
}
