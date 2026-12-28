/* Песни леса: узоры памяти, узлы lore1..lore6 древа (tree.js). Свитки, ученики, зов обоза, наказ главе, песнь прожитого, спор о дверях.
   G.lo { sc свитков на полке, wr { e кто пишет, p сколько написано } | null, les [{ id эльф или ребёнок, n имя, w дело, u срок }] уроки,
     ap [{ m мастер, a ученик, w дело, u срок, pr прежняя важность }], cl { k обоз, t когда придёт } | null, cy год последнего зова, sy год последней песни прожитого,
     sp { o, s } кто за открытые двери и кто за закрытые, side { k 'open' | 'shut', y год, o, s имена } решение навсегда,
     g чужой учёный { id, k чей, n имя, x, y, u срок, st 'stay' | 'out', b здание, h свитков написал, hu голодных месяцев } | null, wv [{ w дело, i клетка дерева, id, n мастер, v навык, lost, h { id, n, u } преемник }] }
   Чужой учёный живёт не в G.elves: хор, бой, плен, походы и враги его не видят. Дерево с делом несёт t.wv = дело и t.mem = имя мастера: так его берегут все, кто бережёт Древо памяти. */
{
  const L = () => G.lo, kn = n => MODS.study.know('lore' + n), low = t => t[0].toLowerCase() + t.slice(1), cap1 = t => t[0].toUpperCase() + t.slice(1), wn = w => WORK[w].toLowerCase();
  const mon = s => { const m = Math.max(1, Math.ceil(s / DAY)), a = m % 10, b = m % 100; return `${m} ${a === 1 && b !== 11 ? 'месяц' : a > 1 && a < 5 && (b < 10 || b > 20) ? 'месяца' : 'месяцев'}`; };
  const elf = id => byId(G.elves, id), known = id => byId(everyone1(), id), libs = () => done('lib'), amber = () => G.sh.amber || 0, n1 = v => String(Math.floor(v * 10) / 10).replace('.', ',');
  /* всё древо изучено: кровь не в счёт, из развилки moon7 и blood6 хватает одной стороны */
  const whole = () => { const T = MODS.study.test, lv = MODS.study.lvOf; return Object.keys(T.NODE).every(b => b === 'blood' || lv(b) >= T.NODE[b].length || b === 'moon' && lv(b) === T.NODE[b].length - 1 && lv('blood') >= T.NODE.blood.length); };
  const rec = (w, s) => MODS.epic.t.rec('lore', w, { s });

  /* ---------- lore1: свиток рощи ---------- */
  const PRICE = 150, LCAP = 6, shelf = () => libs().reduce((a, b) => a + 3 * (b.tier || 1), 0) + MODS.books.scrolls();
  const scribe = () => G.elves.filter(e => !deaf(e)).sort((a, b) => b.sk.study - a.sk.study || a.id - b.id)[0];
  const wrNo = () => L().wr ? 'Свиток уже пишут' : L().sc >= shelf() ? `Полка полна: ${L().sc} из ${shelf()}` : G.know < PRICE ? `Нужно знаний: ${PRICE}, в запасе ${G.know | 0}` : !scribe() ? 'Писать сейчас некому' : '';
  const write = () => { const no = wrNo(); if (no) return no; const e = scribe(); G.know -= PRICE; L().wr = { e: e.id, p: 0 }; if (!e.ord && e.job && ['study', 'wander', 'gaze', 'chat'].includes(e.job.k)) e.job = null; say(`${e.n} пишет свиток. Срок: 1 месяц.`, '', e.x, e.y); return ''; };
  function writing(dt) {
    const q = L().wr; if (!q) return; if (!libs().length) { L().wr = null; G.know += PRICE; say(`Древа знаний больше нет, свиток не дописан. Знания: +${PRICE}.`, 'warn'); return; }
    let e = elf(q.e); if (!e) { const z = scribe(); if (!z) return; q.e = z.id; e = z; say(`Свиток дописывает ${z.n}.`, '', z.x, z.y); }
    if (G.foes.length || e.down || e.idle > G.t) return; q.p += dt; if (q.p < DAY) return; L().wr = null; L().sc++; say(`Свиток готов. На полке: ${L().sc} из ${shelf()}. Урок по нему: карточка эльфа, вкладка «Умения».`, 'good', e.x, e.y);
  }
  /* ребёнку учёбу по свитку дают только до 5: в 18 лет к главному делу прибавится 2, а с 8 открываются чары */
  const lesson = id => L().les.find(q => q.id === id), kidOf = id => byId(G.kids || [], id), topOf = (z, w) => z.sk ? LCAP : w === 'study' ? 5 : LCAP, lvl = (z, w) => z.sk ? z.sk[w] : z.ls[w] || 2;
  const crafts = z => Object.keys(WORK).filter(w => (z.sk || w !== 'guard') && lvl(z, w) < topOf(z, w));
  const lesNo = (z, w) => !z ? 'Учить некого' : lesson(z.id) ? 'Уже читает свиток' : L().sc < 1 ? 'Свитков нет' : !z.sk && MODS.kids.t.age(z) < 5 ? 'Рано: читать учат с 5 лет' : !crafts(z).includes(w) ? `Свиток учит только до ${topOf(z, w)}` : '';
  const teach = (z, w) => { const no = lesNo(z, w); if (no) return no; L().sc--; L().les.push({ id: z.id, n: z.n, w, u: G.t + DAY }); say(`${z.n} читает свиток: ${wn(w)}. Срок: 1 месяц.`, '', z.x, z.y); return ''; };
  function lessons() {
    for (const q of L().les.slice()) {
      if (G.t < q.u) continue; const z = elf(q.id) || kidOf(q.id); if (!z && known(q.id) && G.t < q.u + YEAR) continue; L().les = L().les.filter(p => p !== q);
      if (!z) { L().sc++; say(`${q.n}: урок не дочитан. Свиток вернулся на полку.`, ''); continue; }
      const v = Math.max(lvl(z, q.w), Math.min(topOf(z, q.w), lvl(z, q.w) + 1)); (z.sk || z.ls)[q.w] = v; say(`Урок окончен: ${z.n}. ${WORK[q.w]}: ${n1(v)}.`, 'good', z.x, z.y);
    }
  }
  const T = () => MODS.trade.test, dayNo = f => { const u = G.tr.gift[f] || 0; return L().sc < 1 ? 'Свитков нет' : G.t < u ? `Следующий дар через ${mon(u - G.t)}` : ''; };
  const send = f => { const no = dayNo(f); if (no) return no; L().sc--; G.tr.gift[f] = G.t + DAY * 6; T().shift(f, 8, 'Свиток в дар'); say(`Роща отправила ${T().FOLK[f].d} свиток. Отношение +8.`, ''); return ''; };

  /* ---------- lore2: круг учеников ---------- */
  const TERM2 = YEAR * 2, MAST = 12, ofM = id => L().ap.find(q => q.m === id), ofA = id => L().ap.find(q => q.a === id);
  const pupils = (m, w) => G.elves.filter(e => e !== m && e.sk[w] < 8 && !ofA(e.id) && !ofM(e.id)).sort((a, b) => b.love.includes(w) - a.love.includes(w) || a.cold.includes(w) - b.cold.includes(w) || b.sk[w] - a.sk[w]);
  const apNo = (m, a, w) => !m || !a ? 'Эльфа уже нет' : ofM(m.id) ? 'У мастера уже есть ученик' : ofA(m.id) ? `${m.n} сам${m.f ? 'а' : ''} в учениках` : ofA(a.id) || ofM(a.id) ? `${a.n} уже в круге` : m.sk[w] < MAST ? `Нужен навык мастера ${MAST}` : a.sk[w] >= 8 ? 'Нужен ученик с навыком ниже 8' : '';
  const prSet = (e, w, v) => { e.pr[w] = v; if (G.duty && G.duty.pr[e.id]) G.duty.pr[e.id][w] = v; };
  const bind2 = (m, a, w) => { const no = apNo(m, a, w); if (no) return no; const pr = (G.duty && G.duty.pr[a.id] || a.pr)[w]; L().ap.push({ m: m.id, a: a.id, w, u: G.t + TERM2, pr }); if (w !== 'guard' || !pr) prSet(a, w, w === 'guard' ? 1 : 3); say(`${m.n} берёт ученика: ${a.n}. Дело: ${wn(w)}. Срок: 2 года.`, 'good', m.x, m.y); return ''; };
  const unbind = (q, t, c) => { L().ap = L().ap.filter(z => z !== q); const a = known(q.a); if (a && q.w !== 'guard' && (G.duty && G.duty.pr[a.id] || a.pr)[q.w] === 3) prSet(a, q.w, a.call === q.w ? 3 : q.pr); if (t) say(t, c || ''); };
  function circle() {
    for (const q of L().ap.slice()) {
      const m = known(q.m), a = known(q.a); if (!m || !a) { unbind(q, `Круг учеников распался. Дело: ${wn(q.w)}.`, 'warn'); continue; }
      if (a.sk[q.w] >= 10 || G.t >= q.u) { unbind(q, `${a.n} больше не ученик. ${WORK[q.w]}: ${n1(a.sk[q.w])}.`, 'good'); feel(a, 'Мастер отпустил меня', 3, 3); feel(m, 'Ученик вырос', 3, 3); }
    }
  }
  const slowM = (e, w) => { const q = L() && L().ap.length && ofM(e.id); return q && q.w === w ? .85 : 1; };

  /* ---------- lore3: зов обоза ---------- */
  const CALL = 4, C4 = ['dwa', 'man', 'nom', 'elf'], fOf = k => T().CAR[k].f;
  const callNo = k => L().cl ? 'Обоз уже позвали' : G.tr.car ? 'Гости уже здесь' : L().cy === year() ? 'В этом году обоз уже звали' : MODS.ring.on('mist') ? 'Кольцо Тумана прячет рощу, гости не дойдут' : month() > 7 ? 'Зимой не ездят. Зовите с 1-го по 7-й месяц' : G.foes.length ? 'Гонец не проскочит' : amber() < CALL ? `Нужно янтаря: ${CALL}, есть ${amber()}` : k && T().relOf(fOf(k)) < 0 ? 'Отношение ниже 0' : k === 'elf' && G.taint > 40 ? 'Скверна выше 40' : '';
  const callCar = k => { const no = callNo(k); if (no) return no; G.sh.amber -= CALL; L().cl = { k, t: G.t + DAY * (1 + rnd()) }; L().cy = year(); say(`Роща послала весть и ${CALL} янтаря. ${T().CAR[k].n} придут через 1 или 2 месяца.`, 'good'); return ''; };
  function caravan() {
    const q = L().cl; if (!q || G.t < q.t) return; const no = T().comeNo(), s = G.tr;
    if (!no) { L().cl = null; const y = s.cy, l = s.last; T().arrive(q.k); s.cy = y; s.last = l; return; }
    if (month() > 9 || month() < 2 || G.t > q.t + DAY * 5) { L().cl = null; G.sh.amber += CALL; say(`${T().CAR[q.k].n} не дошли: дорога закрыта. Янтарь вернулся: +${CALL}.`, 'warn'); }
  }

  /* ---------- lore4: наказ главе ---------- */
  const ORD = 40, DC = () => MODS.calling.DEC;
  const ordNo = k => {
    const c = MODS.calling.chief(), h = G.head, q = k && DC()[k]; if (!c) return h ? `${h.n} в чаще. Наказ подождёт` : G.elves.length < 6 ? `Нужен глава. Его выбирают, когда эльфов 6, сейчас ${G.elves.length}` : 'Нужен глава, а его сейчас нет';
    return c.down ? `${c.n} лежит без сил` : G.decY === year() ? 'Указ в этом году уже был' : G.dec ? 'Глава уже предложил свой указ' : G.foes.length ? 'Сначала прогоните чужаков' : G.mana < ORD ? `Нужно маны: ${ORD}, есть ${G.mana | 0}` : !q ? '' : G.decL === k ? 'Такой указ был в прошлый раз' : q.c && !q.c() ? 'Сейчас в этом нет нужды' : q.no ? q.no() : '';
  };
  const alien = k => !!DC()[k].b && G.head && DC()[k].b !== G.head.b;
  const order = k => { if (!DC()[k]) return 'Такого указа нет'; const no = ordNo(k); if (no) return no; const c = MODS.calling.chief(), q = DC()[k], a = alien(k); G.mana -= ORD; G.decY = year(); G.decL = k; q.f(); if (a) feel(c, 'Наказ не по нраву', -3, 6); say(`Наказ исполнен: ${low(q.t)}.${a ? ` ${c.n} хмурится: настроение −3 на полгода.` : ''}`, 'good', c.x, c.y); return ''; };

  /* ---------- lore5: песнь прожитого ---------- */
  const SONG = 60, singNo = e => { const d = deaf(e); return d || (L().sy === year() ? 'В этом году уже пели' : e.ord && e.ord.k === 'lo_song' || G.elves.some(q => q.ord && q.ord.k === 'lo_song') ? 'Хор уже собирается' : e.wy < 20 ? 'Усталости от веков пока почти нет' : G.foes.length ? 'Сначала прогоните чужаков' : G.elves.length < 3 ? 'Нужны хотя бы трое эльфов' : G.mana < SONG ? `Нужно маны: ${SONG}, есть ${G.mana | 0}` : ''); };
  const FREE = ['wander', 'gaze', 'chat', 'study', 'look', 'carve', 'tend', 'eve'], singTo = e => { const no = singNo(e); if (no) return no; give(e, { k: 'lo_song' }); for (const q of G.elves) if (q !== e && !q.ord && !deaf(q) && (!q.job || FREE.includes(q.job.k))) q.job = { k: 'lo_ch', id: e.id, t: 45 }; return ''; };
  function sungTo(e) {
    G.mana -= SONG; L().sy = year(); e.wy = Math.max(0, e.wy - 20); think('Пели о прожитом', 2, 3); const s = G.spark; if (s && s.wy === e.id && e.wy < 80 && s.q) s.q = s.q.filter(q => q.k !== 'sparkweary');
    const did = [e.sg ? `выращено домов: ${e.sg}` : '', e.kl ? `побед в бою: ${e.kl}` : ''].filter(Boolean).join(', '); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 3 });
    say(`Хор спел прожитое. ${e.n}: усталость веков −20, теперь ${Math.round(e.wy)}. Настроение всех: +2 на 3 месяца.`, 'good', e.x, e.y); rec(3, `В ${year()} году хор пел о прожитом. ${e.n}, возраст ${e.age}${did ? `, ${did}` : ''}.`);
  }

  /* ---------- lore6: спор о дверях ---------- */
  const OPEN = { kind: 3, merry: 2, sage: 2, green: 1, voice: 1 }, SHUT = { proud: 3, old: 2, gloomy: 2, pure: 2, sharp: 1, cruel: 1 };
  const lean = e => e.tr.reduce((a, t) => a + (OPEN[t] || 0) - (SHUT[t] || 0), 0) + (e.past === 'roam' ? 3 : 0) - (e.ag === 2 ? .5 : 0);
  const sides = () => { const p = L().sp; if (p && elf(p.o) && elf(p.s)) return [elf(p.o), elf(p.s)]; const l = G.elves.slice().sort((a, b) => lean(b) - lean(a) || a.id - b.id); if (!l.length) return [null, null]; L().sp = { o: l[0].id, s: l[l.length - 1].id }; return [l[0], l[l.length - 1]]; };
  function decide(k) {
    const [o, s] = sides(); if (L().side) return; L().side = { k, y: year(), o: o ? o.n : '', s: s ? s.n : '' }; L().sp = null; const w = k === 'open' ? o : s, z = k === 'open' ? s : o;
    if (w && z && w !== z) { feel(w, 'Роща послушала меня', 4, 6); feel(z, 'Роща решила не по-моему', -4, 6); }
    say(`Спор о дверях окончен. ${k === 'open' ? 'Двери открыты: чужого учёного можно оставить, когда у рощи стоит обоз.' : 'Двери закрыты: мастер с навыком 15 может вплести дело в дерево.'} Это навсегда.`, 'good'); rec(9, `В ${year()} году роща спорила о дверях. ${w ? `Верх взяло слово, которое сказал${w.f ? 'а' : ''} ${w.n}. ` : ''}${k === 'open' ? 'С тех пор двери открыты.' : 'С тех пор двери закрыты.'}`);
  }
  ASK.loredoors = { x: 1, t: 'Спор о дверях', d: () => { const [o, s] = sides(); if (!o) return 'Спорить некому.'; return `Впускать ли чужой ум? Решают один раз и навсегда.\n${o === s ? `${o.n} спорит с собой.\nЗа: ` : `${o.n}: `}«Всё, что знали сами, мы уже выучили. Дальше нужен кто-то чужой, как ни обидно».\n${o === s ? 'Против: ' : `${s.n}: `}«Чужой запомнит не только книги, но и тропы. Своё надо прятать в свои деревья».`; }, o: [
    ['Открыть двери<small>чужой учёный за 10 янтаря живёт год, учит, оставляет 2 свитка и отношение +8; гордецам −2 к настроению, пока он здесь</small>', () => decide('open')],
    ['Закрыть двери<small>мастер за 120 маны и 5 янтаря вплетает дело в дерево; после него преемник получит навык мастера минус 4</small>', () => decide('shut')]] };

  /* открытые двери: чужой учёный */
  const GOLD = 10, GSK = 12, GN = { dwa: ['Бурдин', 'Торга', 'Фрекки', 'Нарда'], man: ['Мартин', 'Агата', 'Освальд', 'Берта'], nom: ['Шалый Перо', 'Рыжая Тропа', 'Дым', 'Сойка'], elf: ['Аэрон', 'Лаэния', 'Тиссар', 'Миэль'] }, GW = { dwa: 'гномий учёный', man: 'учёный людей', nom: 'мудрец кочевников', elf: 'учёный соседней рощи' };
  const whoAt = b => G.elves.filter(e => (b.who || []).includes(e.id)).length, seatsOf = b => 1 + 3 * (b.tier || 1), roomy = () => libs().find(b => whoAt(b) < seatsOf(b));
  const isOpen = () => !!(L() && L().side && L().side.k === 'open'), isShut = () => !!(L() && L().side && L().side.k === 'shut');
  const keepNo = () => { const c = G.tr.car; return L().g ? 'Чужой учёный уже живёт в роще' : !c || c.st !== 'stay' ? 'Ждите обоз: учёный приходит с гостями' : G.foes.length ? 'Сейчас не до гостей' : !libs().length ? 'Нужно Древо знаний' : T().relOf(fOf(c.k)) < 0 ? 'Нужно отношение от 0' : !roomy() ? 'Все места у Древа знаний заняты. Освободите одно' : amber() < GOLD ? `Нужно янтаря: ${GOLD}, есть ${amber()}` : ''; };
  const keep = () => { const no = keepNo(); if (no) return no; const c = G.tr.car, u = c.m.find(q => q.r !== 'pack') || c.m[0], id = G.nid++; G.sh.amber -= GOLD; const g = L().g = { id, k: c.k, n: GN[c.k][id % 4], r: c.k, x: u.x, y: u.y, ox: u.x, oy: u.y, sp: 1.6, look: id % 6, hair: id % 5, f: id % 4 & 1, u: G.t + YEAR, st: 'stay', b: roomy().id, h: 0, hu: 0, pc: 0, mv: 0, fl: 0 }; say(`${g.n}, ${GW[g.k]}, остаётся в роще на год.`, 'good', g.x, g.y); return ''; };
  const bye = why => {
    const g = L().g; if (!g || g.st === 'out') return; g.st = 'out'; g.t = 0; const p = edge(); g.ex = p.x; g.ey = p.y; g.path = []; g.pd = -1;
    if (why) { T().shift(fOf(g.k), -4, 'Учёный ушёл голодным'); say(`${why} Отношение −4.`, 'bad', g.x, g.y); return; }
    L().sc++; T().shift(fOf(g.k), 8, 'Учёный вернулся домой'); G.st.sage = (G.st.sage || 0) + 1; say(`${g.n} уходит домой. Свиток остаётся роще, отношение +8.`, 'good', g.x, g.y); rec(4, `Год у нас прожил чужой ум: ${g.n}, ${GW[g.k]}. ${gv(g, 'Ушёл', 'Ушла')} с миром.`);
  };
  function sageSlow(dt) {
    const g = L().g; if (!g || g.st !== 'stay') return; let b = byId(G.blds, g.b); if (!b || b.st !== 'done') { b = libs()[0]; if (b) g.b = b.id; }
    if (G.t >= g.u) return bye(''); if (!g.h && G.t > g.u - YEAR / 2) { g.h = 1; L().sc++; say(`${g.n} дописывает свиток. На полке: ${L().sc}.`, 'good', g.x, g.y); }
    if (b && !G.foes.length) MODS.study.gain(dt * PACE * .62 * .3 * (.7 + .07 * GSK)); // как эльф с учёбой 12: .62 это доля времени за книгами, как в speed() из study.js
  }
  function sageStep(dt) {
    const g = L().g; if (!g) return; g.ox = g.x; g.oy = g.y; g.pc -= dt; g.mv = 0;
    if (g.st === 'out') { g.t += dt; if (go(g, g.ex, g.ey, dt, 1.2) || g.t > 70) L().g = null; return; }
    const b = !G.foes.length && byId(G.blds, g.b), c = ctr(b || G.blds[0]), a = Math.floor(G.t / 14) * 2.4 + g.id; g.sp = G.foes.length ? 2.6 : 1.5; go(g, c.x + Math.cos(a) * 1.7, c.y + 1.1 + Math.abs(Math.sin(a)) * .8, dt, .5);
  }

  /* закрытые двери: дело в дереве */
  const WM = 120, WA = 5, MIN = 15, LEARN = DAY * 3, woven = w => L().wv.find(q => q.w === w), aimOf = q => Math.max(1, Math.floor(q.v) - 4);
  const treeNo = i => { const t = i != null && G.tree[i]; return !t || t.o ? 'Коснитесь взрослого дерева' : t.g < 1 ? 'Дерево ещё молодое' : t.wv ? 'В этом дереве уже есть дело' : t.anc || t.mem || t.lf || t.rare || t.gd ? 'Это особое дерево, его не трогают' : t.br || t.or || t.vt || t.f || occ[i] || WK[i] ? 'Это дерево занято' : ''; };
  const weaveNo = (e, w) => { const d = deaf(e), q = woven(w); return d || (e.sk[w] < MIN ? `Нужен навык ${MIN}, сейчас ${e.sk[w] | 0}` : q && !q.lost ? `Это дело уже в дереве, мастер ${q.n}` : q && q.h ? `Дело перенимает ${q.h.n}, подождите` : e.ord && e.ord.k === 'lo_wv' ? `${e.n} уже идёт к дереву` : G.foes.length ? 'Сначала прогоните чужаков' : manaCap() < WM ? `Запас маны только до ${manaCap() | 0}, нужно ${WM}. Поможет Круг песен` : G.mana < WM ? `Нужно маны: ${WM}, есть ${G.mana | 0}` : amber() < WA ? `Нужно янтаря: ${WA}, есть ${amber()}` : ''); };
  const weave = (e, w, i) => !e ? 'Эльфа уже нет' : weaveNo(e, w) || treeNo(i) || give(e, { k: 'lo_wv', w, ti: i });
  const untie = q => { const t = G.tree[q.i]; if (t && t.wv === q.w) { delete t.wv; delete t.mem; } L().wv = L().wv.filter(z => z !== q); };
  function wove(e, w, i) {
    const o = woven(w); if (o) untie(o); G.mana -= WM; G.sh.amber -= WA; G.tree[i].wv = w; G.tree[i].mem = e.n; L().wv.push({ w, i, id: e.id, n: e.n, v: e.sk[w], lost: 0, h: null }); FX.push({ k: 'bloom', x: i % N + .5, y: (i / N | 0) + .5, r: 3 });
    say(`${e.n}: дело теперь живёт в дереве. ${WORK[w]}: ${e.sk[w] | 0}. Преемник получит ${aimOf(woven(w))}.`, 'good', i % N + .5, i / N | 0); rec(5, `В ${year()} году мастер ${e.n} вплетает дело в дерево: ${wn(w)}.`);
  }
  const heirs = q => G.elves.filter(e => e.sk[q.w] < aimOf(q)).sort((a, b) => b.sk[q.w] - a.sk[q.w]);
  const heirNo = (q, e) => !q || !e ? 'Эльфа уже нет' : !q.lost ? `Мастер ${q.n} ещё в роще` : q.h ? `Дело уже перенимает ${q.h.n}` : e.sk[q.w] >= aimOf(q) ? `${e.n} и так умеет не меньше` : '';
  const heir = (q, e) => { const no = heirNo(q, e); if (no) return no; q.h = { id: e.id, n: e.n, u: G.t + LEARN }; say(`${e.n} перенимает дело: ${wn(q.w)}. Срок: 3 месяца.`, 'good', e.x, e.y); return ''; };
  function roots() {
    for (const q of L().wv.slice()) {
      const t = G.tree[q.i], c = [q.i % N + .5, q.i / N | 0]; if (!t || t.wv !== q.w) { L().wv = L().wv.filter(z => z !== q); say(`Дерево с делом погибло. Пропало: ${wn(q.w)}, мастер ${q.n}.`, 'bad', ...c); continue; }
      const m = known(q.id); if (m) { if (q.lost) { q.lost = 0; q.h = null; say(`${m.n} снова в роще. Дело при мастере: ${wn(q.w)}, преемник не нужен.`, 'good', ...c); } q.v = Math.max(q.v, m.sk[q.w]); if (q.lost) { q.lost = 0; q.h = null; say(`Мастер ${q.n} снова в роще. Дело остаётся в дереве: ${wn(q.w)}.`, 'good', ...c); } continue; }
      if (!q.lost) { q.lost = 1; say(`Мастера ${q.n} больше нет, но дело осталось в дереве: ${wn(q.w)}. Коснитесь дерева и назовите преемника.`, 'warn', ...c); }
      if (!q.h) continue; const e = known(q.h.id); if (!e) { say(`Преемника ${q.h.n} больше нет. Назовите другого в карточке дерева.`, 'warn', ...c); q.h = null; continue; }
      if (G.t < q.h.u) continue; const v = aimOf(q); e.sk[q.w] = Math.max(e.sk[q.w], v); untie(q); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 3 }); say(`Дело перешло: ${e.n}. ${WORK[q.w]}: ${e.sk[q.w] | 0}. Дерево снова обычное.`, 'good', e.x, e.y); rec(5, `Дело мастера не пропало. ${q.n} оставляет его дереву, а дерево отдаёт. Преемник: ${e.n}.`);
    }
  }

  /* ---------- Крючки ---------- */
  MODS.lore = {
    init(G) { const s = G.lo ??= {}; s.sc ??= 0; s.wr ??= null; s.les ??= []; s.ap ??= []; s.cl ??= null; s.cy ??= 0; s.sy ??= 0; s.sp ??= null; s.side ??= null; s.g ??= null; s.wv ??= []; },
    jobn: { lo_wr: 'пишет свиток', lo_song: 'слушает песнь прожитого', lo_ch: 'поёт о прожитом', lo_wv: 'вплетает дело в дерево', lo_ap: 'ходит за мастером' },
    /* писец: зовёт MODS.study.job, поэтому еда, сон, бой и гибнущий урожай важнее */
    job(e) { const q = L() && L().wr, b = q && q.e === e.id && libs()[0]; return b ? { k: 'lo_wr', id: b.id, t: 0 } : null; },
    /* место, которое занимает чужой учёный, и его еда за месяц */
    seat: b => { const g = L() && L().g; return g && g.st === 'stay' && g.b === b.id ? 1 : 0; }, eats: () => { const g = L() && L().g; return g && g.st === 'stay' ? 5 : 0; },
    slow(dt) {
      writing(dt); if (L().les.length) lessons(); if (L().ap.length) circle(); if (L().cl) caravan(); if (L().g) sageSlow(dt); if (L().wv.length) roots();
      if (!L().side && kn(6) && G.elves.length && !G.foes.length && !G.rit && askFree()) { sides(); G.ask = 'loredoors'; FX.push({ k: 'ask' }); }
    },
    month() {
      if (!L().end && whole()) { L().end = year(); say('Древо знаний изучено целиком. Запас знаний идёт на свитки.', 'good'); rec(6, 'Древо знаний изучено целиком. Дальше роща учит сама.'); }
      const g = L().g; if (!g || g.st !== 'stay') return; g.hu = takeFood(5) < 4.5 ? g.hu + 1 : 0; if (g.hu > 1) bye(`${g.n} уходит: еды нет второй месяц.`); },
    step(dt) { if (L().g) sageStep(dt); },
    mood(e, add) { if (L().g && L().g.st === 'stay' && hasT(e, 'proud')) add('Чужой у нашего древа', -2); },
    learn(e, w) { const q = L() && L().ap.length && ofA(e.id); return q && q.w === w && e.sk[w] < 10 ? 2 : 1; },
    spd: slowM, voice: e => slowM(e, 'sing'), hit: e => slowM(e, 'guard'),
    obey(e, o) { if (o.k === 'lo_song') return { k: 'lo_song', w0: 0, p: 0 }; if (o.k === 'lo_wv') return { k: 'lo_wv', w: o.w, ti: o.ti, w0: 0, p: 0 }; return null; },
    idle(e) {
      const v = G.elves.find(q => q !== e && q.job && q.job.k === 'lo_song' && q.job.p < 9); if (v && !(e.hr > G.t)) return { k: 'lo_ch', id: v.id, t: 20 };
      const q = L().ap.length && !(e.lap > G.t) && ofA(e.id), m = q && elf(q.m); if (!m || m.down || (m.y / N | 0) !== (e.y / N | 0)) return null; e.lap = G.t + DAY * .4; return { k: 'lo_ap', id: m.id, t: 8 };
    },
    run(e, j, dt, { fin }) {
      if (!j.k.startsWith('lo_')) return false; const stop = t => { e.ord = null; fin(); if (t) say(t, 'warn', e.x, e.y); return true; };
      if (j.k === 'lo_wr') { const b = byId(G.blds, j.id), q = L().wr; j.t += dt; if (!b || !q || q.e !== e.id || G.foes.length || j.t > 25) { fin(); return true; } const c = ctr(b); if (go(e, c.x - 1.2, c.y + 1.2, dt, .5)) e.mv = 0; return true; }
      if (j.k === 'lo_ap') { const m = elf(j.id); j.t -= dt; if (!m || j.t < 0 || G.foes.length) { fin(); return true; } if (hyp(e, m) > 1.8) go(e, m.x + .8, m.y + .4, dt, .8); else e.mv = 0; return true; }
      if (j.k === 'lo_ch') { const q = elf(j.id), c = ctr(G.blds[0]), a = e.id * 2.4; j.t -= dt; if (j.t < 0 || !q || !q.ord || q.ord.k !== 'lo_song' || G.foes.length) { e.hr = G.t + DAY * .1; fin(); return true; } if (go(e, c.x + Math.cos(a) * 3, c.y + 1.9 + Math.abs(Math.sin(a)) * 1.6, dt, .5)) { e.mv = 0; e.fl = q.x < e.x ? 1 : 0; if (q.job && q.job.p > 0) e.singing = 1; } return true; }
      if (G.foes.length) return stop(j.k === 'lo_song' ? 'Песнь прожитого прервана: в роще чужие.' : 'Мастер бросил дерево: в роще чужие.'); j.w0 += dt;
      if (j.k === 'lo_song') {
        const c = ctr(G.blds[0]); if (j.w0 > 60) return stop(`${e.n} не ${gv(e, 'дошёл', 'дошла')} до Сердца. Песнь можно начать снова.`);
        if (j.p > 0 || go(e, c.x, c.y + 1.7, dt, .6)) { e.mv = 0; j.p += dt; if (j.p > 10) { if (L().sy === year()) return stop(); if (G.mana < SONG) return stop('Маны на песнь прожитого не хватило.'); stop(); sungTo(e); } } return true;
      }
      if (j.k === 'lo_wv') {
        const x = j.ti % N + .5, y = (j.ti / N | 0) + 1.1, no = treeNo(j.ti); if (no) return stop(`Дело не вплетено. ${no}.`); if (j.w0 > 70) return stop(`${e.n} не ${gv(e, 'дошёл', 'дошла')} до дерева.`);
        if (j.p > 0 || go(e, x, y, dt, 1.2)) { e.mv = 0; e.singing = 1; j.p += dt; if (j.p > 12) { e.ord = null; const q = weaveNo(e, j.w); fin(); if (q) say(`Дело не вплетено. ${q}.`, 'warn', e.x, e.y); else wove(e, j.w, j.ti); } } return true;
      }
      return stop();
    },
    drawL(c, V) { const g = L() && L().g; if (g && g.y < N) MODS.trade.draw(c, V, g, g.k); },
    t: { wrNo, write, scribe, shelf, lesNo, teach, crafts, dayNo, send, apNo, bind: bind2, pupils, callNo, callCar, ordNo, order, alien, singNo, singTo, sides, decide, keepNo, keep, bye, weaveNo, weave, treeNo, wove, heir, heirNo, heirs, aimOf }
  };

  /* ---------- Экран ---------- */
  const B = (a, v, t, k, no) => `<button data-m="lore" data-a="${a}" data-v="${v}"${k ? ` class="${k}"` : ''}${no ? ' disabled' : ''}>${t}</button>`;
  const card = (t, h) => `<div class="card flat"><h3>${t}</h3>${h}</div>`, why = t => t ? `<span class="lock">${t}.</span>` : '', fold = (t, h) => `<details><summary>${t}</summary>${h}</details>`;
  const read = z => {
    if (!kn(1)) return ''; const q = lesson(z.id); if (q) return card('Читает свиток', `<small>Дело: ${wn(q.w)}.\nНавык: +1 через ${daysOf(Math.max(1, q.u - G.t))}.</small>`); const l = crafts(z); if (!l.length) return '';
    return fold(`Урок по свитку, на полке ${L().sc}`, `<p>Свиток учит только основам.\nНавык: +1, до 6.${z.sk ? '' : '\nУчёба ребёнка: до 5.'}\nСрок: 1 месяц, дел не прерывает.</p>${L().sc < 1 ? why('Свитков нет. Их пишут в карточке Древа знаний') : ''}<div class="row wrap">${l.map(w => B('teach', z.id + ':' + w, `${WORK[w]}<small>${n1(lvl(z, w))}, станет ${n1(Math.min(topOf(z, w), lvl(z, w) + 1))}</small>`, '', lesNo(z, w))).join('')}</div>`);
  };
  const circleH = e => {
    if (!kn(2)) return ''; const q = ofM(e.id) || ofA(e.id);
    if (q) { const o = known(q.m === e.id ? q.a : q.m), m = q.m === e.id; return card(m ? `Ученик: ${o ? o.n : ''}` : `Мастер: ${o ? o.n : ''}`, `<small>Дело: ${wn(q.w)}.\n${m ? 'Работа мастера в этом деле: −15%.' : 'Рост навыка: вдвое, до 10.'}\nОсталось: ${mon(q.u - G.t)}.</small><div class="row">${B('part', q.a, 'Закончить учёбу')}</div>`); }
    const ws = Object.keys(WORK).filter(w => e.sk[w] >= MAST).sort((a, b) => e.sk[b] - e.sk[a]); if (!ws.length) return '';
    return fold('Взять ученика', `<p>Ученик ходит за мастером и работает в его деле первым.\nРост навыка: вдвое, до 10.\nРабота мастера: −15%.\nСрок: 2 года.</p>${ws.map(w => { const l = pupils(e, w).slice(0, 6); return `<h3 class="rh">${WORK[w]}: ${e.sk[w] | 0}</h3>${l.length ? l.map(a => `<button class="rel" data-m="lore" data-a="pupil" data-v="${e.id}:${a.id}:${w}"><span>${a.n}<small>${a.love.includes(w) ? 'любимое дело' : a.cold.includes(w) ? 'не любит это дело' : 'к делу спокойно'}</small></span><b>${a.sk[w] | 0}</b></button>`).join('') : why('Нужен свободный эльф с навыком ниже 8')}`; }).join('')}`);
  };
  const weaveH = e => {
    if (!isShut()) return ''; const l = L().wv.filter(q => q.id === e.id).map(q => `<p>Дело в дереве: ${wn(q.w)}. Преемник получит навык ${aimOf(q)}.</p>`).join(''), ws = Object.keys(WORK).filter(w => e.sk[w] >= MAST && !(woven(w) && woven(w).id === e.id)).sort((a, b) => e.sk[b] - e.sk[a]).slice(0, 3); if (!ws.length) return l;
    return l + card('Вплести дело в дерево', `<small>Дерево сбережёт навык, если мастера не станет.\nЦена: ${WM} маны и ${WA} янтаря.\nПреемник: навык мастера минус 4.\nДеревьев: одно на дело.</small>${ws.map(w => { const no = weaveNo(e, w); return `<div class="row">${B('weave', e.id + ':' + w, `${WORK[w]}: ${e.sk[w] | 0}, выбрать дерево`, 'go', no)}</div>${why(no)}`; }).join('')}`);
  };
  const WHERE = { 1: 'карточка Древа знаний, урок в карточке эльфа, вкладка «Умения»', 2: 'карточка мастера с навыком от 12, вкладка «Умения»', 3: 'меню «Мир», «Гости и соседи», пока гостей нет', 4: 'меню «Эльфы», «Призвания», под карточкой главы', 5: 'карточка уставшего эльфа, вкладка «Сейчас»' };
  const sideH = () => { const s = L() && L().side; return !s ? '' : `Двери рощи ${s.k === 'open' ? 'открыты' : 'закрыты'} с ${s.y}-го года, навсегда.${s.o && s.s && s.o !== s.s ? `\nЗа открытые: ${s.o}.\nЗа закрытые: ${s.s}.` : ''}`; };
  MODS.lore.ui = {
    elf: e => weaveH(e) + circleH(e) + read(e),
    more(s) { const k = s.t === 'kid' && kidOf(s.id); return k && !k.aw && MODS.kids.t.age(k) >= 5 ? read(k) : ''; },
    bld(b) {
      if (b.k !== 'lib' || b.st !== 'done') return ''; let h = '';
      if (kn(1)) { const q = L().wr, e = q && elf(q.e), no = wrNo(), z = !no && scribe(); h += card(`Свитки: ${L().sc}, место на ${shelf()}`, `<small>Свиток тратят на урок или шлют в дар соседям.\nЦена: ${PRICE} знаний из запаса.\nСрок письма: 1 месяц.</small>${q ? window.ELF.ctx.bar('Написано', q.p / DAY * 100, 100, '#ffe08a') + `<small>${e ? `Пишет ${e.n}${G.foes.length || e.down ? ', сейчас отвлекли' : ''}.` : 'Писать пока некому.'}</small>` : `<div class="row">${B('write', 1, `Писать свиток${z ? `<small>пишет ${z.n}, другие дела подождут</small>` : ''}`, 'go', no)}</div>${why(no)}`}`); }
      if (isOpen()) { const g = L().g; h += card('Чужой учёный', g && g.st === 'stay' ? `<small>${g.n}, ${GW[g.k]}. ${g.b === b.id ? 'Занимает одно место здесь.' : 'Занимает место у другого Древа знаний.'}\nУйдёт: через ${mon(g.u - G.t)}.\nЕст: 5 еды в месяц.</small>` : '<small>Пока никого.\nКогда у рощи стоит обоз, учёного можно оставить в меню «Мир», «Гости и соседи».</small>'); } return h;
    },
    /* экран «Гости и соседи»: зов, пока гостей нет, и учёный, пока они стоят */
    guests() {
      const c = G.tr.car; let h = '';
      if (kn(3) && !c) { const q = L().cl, no = callNo(''); h += card('Позвать обоз', q ? `<small>Весть ушла. ${T().CAR[q.k].n} придут${G.t >= q.t ? ', как только откроется дорога' : ` через ${mon(q.t - G.t)}`}.</small>` : `<small>Роща шлёт янтарь с вестью и сама выбирает, кого ждать.\nЦена: ${CALL} янтаря, есть ${amber()}.\nПридут: через 1 или 2 месяца.\nЗвать можно: раз в год.</small>${why(no)}<div class="row two">${C4.map(k => { const z = callNo(k), r = T().relOf(fOf(k)); return B('call', k, `${T().CAR[k].n}<small>${!no && z ? z : `отношение ${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r)}`}</small>`, '', z); }).join('')}</div>`); }
      if (isOpen() && c && c.st === 'stay') { const no = keepNo(); h += card('Оставить учёного', `<small>Один из гостей останется у Древа знаний на год.\nЦена: ${GOLD} янтаря, есть ${amber()}.\nУчит: как эльф с учёбой ${GSK}, занимает одно место.\nОставит: 2 свитка и отношение +8.\nЕст: 5 еды в месяц.\nНастроение гордых эльфов: −2.</small><div class="row">${B('keep', 1, 'Оставить на год', 'go', no)}</div>${why(no)}`); } return h;
    },
    gift: f => { if (!kn(1)) return ''; const no = dayNo(f); return `<div class="row">${B('send', f, `Дар: свиток<small>${no || `отношение +8, раз в 6 месяцев, на полке ${L().sc}`}</small>`, '', no)}</div>`; },
    order() {
      if (!kn(4)) return ''; const no = ordNo(''); return card('Дать наказ главе', `<small>Круг сам выбирает указ года вместо главы.\nЦена: ${ORD} маны, есть ${G.mana | 0}.\nНаказ не по нраву: настроение главы −3 на полгода.</small>${why(no)}${no ? '' : fold('Выбрать указ', Object.keys(DC()).map(k => { const q = DC()[k], z = ordNo(k); return `<button class="card flat" style="background:var(--p3);margin:4px 0;width:100%" data-m="lore" data-a="order" data-v="${k}" ${z ? 'disabled' : ''}><h3>${q.t}</h3><small>${q.d}</small>${alien(k) ? '<b class="fx mi">Главе не по нраву.</b>' : ''}${why(z)}</button>`; }).join(''))}`);
    },
    tree(i, t) {
      const q = t.wv && L().wv.find(z => z.i === i); if (!q) return ''; let h = `<small>Дело: ${wn(q.w)}.\nМастер: ${q.n}, навык ${q.v | 0}.\nПреемник получит: ${aimOf(q)}.</small>`;
      if (!q.lost) h += '<small>Пока мастер с нами, дерево просто помнит.</small>'; else if (q.h) h += `<small>Перенимает: ${q.h.n}, ещё ${mon(q.h.u - G.t)}.</small>`;
      else { const l = heirs(q).slice(0, 8); h += `<h3 class="rh">Назвать преемника</h3>${l.length ? l.map(e => `<button class="rel" data-m="lore" data-a="heir" data-v="${i}:${e.id}"><span>${e.n}<small>учится 3 месяца, дел не бросает</small></span><b>${e.sk[q.w] | 0}, станет ${aimOf(q)}</b></button>`).join('') : why('Все в роще умеют не меньше')}`; } return card('Дело в дереве', h);
    },
    /* в карточке узла: где искать действие и чем кончился спор */
    node: (b, l) => b !== 'lore' || !kn(l) ? '' : l < 6 ? `<small>Где: ${WHERE[l]}.</small>` : `<small>${sideH() || 'Спор начнётся, как только уйдут враги и решатся другие вопросы.'}${isOpen() ? '\nГде: меню «Мир», «Гости и соседи», пока стоит обоз.' : isShut() ? '\nГде: карточка мастера, вкладка «Умения».' : ''}</small>`,
    log: () => L() && L().side ? `<div class="card flat"><h3>Спор о дверях</h3><small>${sideH()}</small></div>` : '',
    hit(p) { const g = L() && L().g; return g && Math.hypot(g.x - p.x, g.y - .6 - p.y) < .8 ? { t: 'losage', id: g.id } : null; },
    sel(s) { const g = s.t === 'losage' && L().g; return g && g.id === s.id ? [g.n, `<p>${cap1(GW[g.k])}. ${g.st === 'out' ? 'Уходит домой.' : 'Живёт у Древа знаний и всё записывает.'}</p>${g.st === 'out' ? '' : `<p>Уйдёт: через ${mon(g.u - G.t)}.\nУчит: как эльф с учёбой ${GSK}.\nЕст: 5 еды в месяц.\nПеред уходом: свиток и отношение +8.</p>`}`] : null; },
    act(a, v, C) {
      const [x, y, z] = String(v || '').split(':'), ok = (no, t) => no || void C.toast(t, 'good');
      if (a === 'write') return ok(write(), 'Свиток начат'); if (a === 'teach') { const q = elf(+x) || kidOf(+x); return ok(teach(q, y), 'Урок начат'); } if (a === 'send') return ok(send(v), 'Свиток отправлен');
      if (a === 'pupil') { const m = elf(+x), p = elf(+y); return ok(bind2(m, p, z), p ? `${p.n} теперь ученик` : ''); }
      if (a === 'part') { const q = ofA(+v); if (q) unbind(q, 'Ученик и мастер разошлись раньше срока.'); return; }
      if (a === 'call') return ok(callCar(v), 'Весть отправлена'); if (a === 'keep') return ok(keep(), 'Учёный остаётся');
      if (a === 'order') { const no = ordNo(v); if (no) return no; return void C.sure(`Наказ: ${low(DC()[v].t)}`, `${DC()[v].d}\nМана: −${ORD}.${alien(v) ? '\nНастроение главы: −3 на полгода.' : ''}`, 'Дать наказ', () => { const r = order(v); if (r) C.toast(r, 'bad'); C.repaint(); }); }
      if (a === 'song') { const e = elf(+v); return e ? ok(singTo(e), `${e.n} идёт к Сердцу`) : 'Эльфа уже нет'; }
      if (a === 'weave') { const e = elf(+x), no = !e ? 'Эльфа уже нет' : weaveNo(e, y); if (no) return no; return void C.startPut({ m: 'mod', mod: 'lore', what: 'weave', id: 0, e: e.id, wk: y, i: null, x: Math.round(e.x), y: Math.round(flatY(e.y)) }); }
      if (a === 'heir') { const q = L().wv.find(q => q.i === +x), e = elf(+y); return ok(heir(q, e), e ? `Преемник: ${e.n}` : ''); }
    },
    tap(p, q) { p.x = q.x | 0; p.y = q.y | 0; p.i = null; for (const dy of [0, 1, 2]) { const i = inb(p.x, p.y + dy) ? ix(p.x, p.y + dy) : -1; if (i >= 0 && G.tree[i] && !G.tree[i].o) { p.i = i; break; } } },
    putInfo(p) { const no = treeNo(p.i), q = woven(p.wk); return { t: `Вплести дело: ${wn(p.wk)}`, d: no || `Мастер споёт этому дереву.\nЦена: ${WM} маны и ${WA} янтаря.${q ? ` Прежнее дело пропадёт, мастер ${q.n}.` : ''}`, bad: no, soft: p.i == null }; }, steps: () => ['Отмена', 'Вплести'],
    confirm(p, C) { const no = weave(elf(p.e), p.wk, p.i); C.toast(no || 'Мастер идёт к дереву', no ? 'bad' : 'good'); return !no; },
    putDraw(c, p, mark) { if (p.i != null) treeNo(p.i) ? mark(p.i % N, p.i / N | 0, 'rgba(255,91,77,.45)', '#ff5b4d') : mark(p.i % N, p.i / N | 0, 'rgba(255,224,138,.6)', '#ffe08a'); }
  };
  /* песнь прожитого стоит во вкладке «Сейчас», рядом со строкой усталости: у модуля одна вкладка, поэтому второй */
  MODS.loresong = { ui: { elf(e) { if (!kn(5) || !(e.wy >= 20)) return ''; const no = singNo(e); return card('Песнь прожитого', `<small>Хор споёт эльфу его жизнь.\nУсталость веков: ${Math.round(e.wy)}, станет ${Math.max(0, Math.round(e.wy - 20))}.\nНастроение всех: +2 на 3 месяца.\nЦена: ${SONG} маны, раз в год на рощу.</small><div class="row">${B('song', e.id, 'Спеть эльфу', 'go', no)}</div>${why(no)}`); } } };
}
