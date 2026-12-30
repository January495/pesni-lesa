/* Песни леса: библиотека. Это комната из room.js, её назначение задаёт предмет book («Книжная полка»), польза b.as.books.
   Книги эльфы пишут сами, урывая время у работы: мастер о своём деле, очевидец о событии из сказания (G.saga). Читают так же. Желание (urge) сильнее обычной работы, но слабее голода, сна, жатвы, хора и врагов.
   G.lib: { l [{ id, t название, a автор, ai номер автора, y год, w дело, v до какого умения учит | c 'raid' вид события, x текст, n сколько раз прочли }],
     wr { t, w, v | c, x, e кто пишет, a, p готово 0..1, b кто начал } | null, ev { ключ события: 1 } о чём уже написано, nx когда роща снова возьмётся за книгу сама, f библиотека уже открывалась, r своя случайность }.
   У эльфа: bkr когда снова читать, bkn когда снова искать дорогу, bkw когда снова писать, bkd номера прочитанных книг о событиях. Общую случайность модуль не трогает. */
{
  const X = i => i % N, Y = i => i / N | 0, IT = MODS.room.IT, B0 = () => G.lib, elf = id => byId(G.elves, id), n1 = v => String(Math.floor(v * 10) / 10).replace('.', ','), low = t => t[0].toLowerCase() + t.slice(1);
  const HOLD = 4, MAST = 10, TOP = 10, LESS = 3, WRITE = 90, READ = 12, GAIN = .35, REST = DAY * 3, PAUSE = YEAR, GAP = DAY * 4, CROWD = 2, PCT = 4, CAP = 25, SCR = 3;
  IT.book = { n: 'Книжная полка', w: 1, l: 10, g: 'work', as: 'books', min: 9, flat: 1, d: `Делает комнату библиотекой.\nПола нужно: от 9 клеток.\nМесто для книг: ${HOLD}.\nКниги эльфы пишут и читают сами.\nИсследования: +${PCT}% за книгу, до +${CAP}%.` };
  MODS.room.ROLE.books = ['Библиотека', 9, 'Что внутри']; MODS.room.LAY.books = b => [...Array(b.fl.length > 14 ? 4 : 2).fill('book'), 'table', 'stool', 'stool', 'mush'];
  for (const k of ['ROLES', 'ROLES2']) { const l = MODS.crown[k]; l.splice(l.indexOf('temple') + 1, 0, 'books'); }

  const rooms = () => G.blds.filter(b => b.k === 'room' && b.st === 'done' && b.as && b.as.books && MODS.crown.ok(b)), cap = () => rooms().reduce((s, b) => s + b.it.filter(q => q.k === 'book' && q.p >= 1).length * HOLD, 0), full = () => B0().l.length >= cap();
  /* читают только то, что стоит на полках */
  const open = () => B0().l.slice(0, cap()), plus = () => rooms().length ? Math.min(CAP, open().length * PCT) : 0;
  const dice = n => { const s = B0(); s.r = (Math.imul(s.r ?? (G.seed | 0) + 577, 1664525) + 1013904223) >>> 0; return Math.floor(s.r / 4294967296 * n); };

  /* ---------- О чём написать ---------- */
  const NAME = {
    sing: ['Как слушать дуб', 'Дыхание хора', 'Долгая нота', 'О чём молчит берёза'], garden: ['Терпение грядки', 'Письма к колосу', 'Почему грибы любят тень', 'Сад для ленивых'],
    beast: ['Разговор с оленем', 'Чего боится волк', 'Как не обидеть сову', 'Медведь и вежливость'], study: ['Искусство вопроса', 'О пользе сомнений', 'Семьсот лет заметок', 'Как читать корни'],
    guard: ['Три шага до выстрела', 'Тишина перед стрелой', 'Чужие следы', 'Дозор без сна'], craft: ['Рука и ветвь', 'Ошибки, которые я люблю', 'Кора и терпение', 'Вещь, которая не стареет'],
    art: ['Цвет утреннего мха', 'Зачем нам красота', 'Линия без спешки', 'Лицо в камне'], cook: ['Тысяча и один корень', 'Похлёбка для гордых', 'Соль, дым и мёд', 'Чем накормить поэта']
  };
  const roman = n => n < 2 ? '' : `, книга ${['вторая', 'третья', 'четвёртая'][n - 2] || n}`;
  const title = w => { const u = k => B0().l.filter(q => q.t.startsWith(NAME[w][k])).length, m = Math.min(...NAME[w].map((_, k) => u(k))), l = NAME[w].map((_, k) => k).filter(k => u(k) === m), k = l[dice(l.length)]; return NAME[w][k] + roman(m + 1); };
  const lvl = v => Math.min(TOP, Math.floor(v) - LESS), best = w => B0().l.reduce((m, q) => q.w === w ? Math.max(m, q.v) : m, 0);
  const evKey = q => q.k + q.t, bnm = k => (BUILD[k] || {}).n || 'здание';
  /* событие сказания → [название, текст] */
  const TALE = {
    raid: q => [`Набег ${dateOf(q.t).y}-го года`, `Чужаков было ${q.c}.${q.dn && q.dn.length ? ` Мы потеряли: ${q.dn.join(', ')}.` : q.win === 0 ? ' Роща не удержала рубеж.' : ' Все наши остались живы.'}`],
    dead: q => [`${q.f ? 'Какой была' : 'Каким был'} ${q.n}`, 'Записано, чтобы роща помнила.'],
    sung: q => [`Рождение здания: ${bnm(q.b)}`, 'О первой ноте, последней ноте и о том, кто сбился.'],
    found: () => ['Как начиналась роща', 'Двое, Сердце леса и очень длинная первая ночь.'],
    beast: q => [`Чудовище по имени ${q.n}`, 'Рассказ того, кто видел его близко.'],
    left: q => [`Куда ${q.f ? 'ушла' : 'ушёл'} ${q.n}`, 'Ответа в книге нет, зато есть догадки.'],
    trek: q => ['За опушкой', q.s ? q.s.replace(/\.?$/, '.') : 'Поход глазами тех, кто вернулся.'],
    tree: q => ['Песнь о Мировом древе', `Оно выросло на ${['', 'четверть', 'половину', 'три четверти'][q.p] || 'всю высоту'}.`]
  };
  const tale = e => (G.saga || []).filter(q => TALE[q.k] && !(q.k === 'sung' && (q.w < 3 || q.b === 'room')) && !B0().ev[evKey(q)] && q.n !== e.n && q.t >= (e.came || 0)).sort((a, b) => b.w - a.w || b.t - a.t)[0];
  /* дело, о котором эльфу есть что сказать: книга должна учить большему, чем уже стоящие на полке */
  const craft = e => Object.keys(NAME).filter(w => (e.sk[w] || 0) >= MAST && lvl(e.sk[w]) > best(w)).sort((a, b) => e.sk[b] - e.sk[a])[0];
  const theme = e => { const w = craft(e), q = tale(e); return w && !(q && dice(3) === 0) ? { w } : q ? { q } : null; }, has1 = e => !!(craft(e) || tale(e));
  const writeNo = e => !rooms().length ? 'Библиотека не готова' : B0().wr ? B0().wr.e === e.id ? '' : 'Здесь уже пишут книгу' : full() ? 'Полки полны. Поставьте ещё одну книжную полку' : e.bkw > G.t ? `${e.n} отдыхает от прошлой книги` : !has1(e) ? `Писать не о чем: нужно умение от ${MAST} или событие, которое эльф застал` : '';
  const begin = e => {
    const h = theme(e); if (!h) return; const o = { e: e.id, a: e.n, p: 0 }; if (h.w) Object.assign(o, { w: h.w, v: lvl(e.sk[h.w]), t: title(h.w), x: '' }); else { let [t, x] = TALE[h.q.k](h.q); t += roman(B0().l.filter(q => q.t.startsWith(t)).length + 1); B0().ev[evKey(h.q)] = 1; Object.assign(o, { c: h.q.k, t, x }); }
    B0().wr = o; jot(`${e.n} ${gv(e, 'взялся', 'взялась')} за книгу «${o.t}».`, e.x, e.y);
  };
  const finish = e => {
    const { e: _e, p: _p, b, ...o } = B0().wr, r = rooms()[0]; B0().wr = null; B0().l.push({ id: G.nid++, ...o, ai: e.id, a: b ? `${b} и ${e.n}` : e.n, y: year(), n: 0 }); e.bkw = G.t + PAUSE; B0().nx = G.t + GAP; e.bkr = Math.max(e.bkr || 0, G.t + DAY);
    feel(e, `Моя книга: «${o.t}»`, 4, 6); learnSk(e, 'study', 30); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 1.2, soft: 1 }); mild('book', `${e.n} ${gv(e, 'написал', 'написала')} книгу «${o.t}». ${o.w ? `${WORK[o.w]}: учит до ${o.v}.` : 'Настроение читателям: +2.'}`, 'good', e.x, e.y); if (r) MODS.room.api.calc(r);
  };

  /* ---------- Что почитать ---------- */
  const pick1 = e => {
    const l = open(), w = l.filter(q => q.w && e.sk[q.w] < q.v && e.pr[q.w] !== 0).sort((a, b) => (e.call === b.w) - (e.call === a.w) || e.love.includes(b.w) - e.love.includes(a.w) || (e.pr[b.w] || 0) - (e.pr[a.w] || 0) || b.v - a.v)[0], c = l.find(q => q.c && q.ai !== e.id && !(e.bkd || []).includes(q.id));
    return w && c ? e.mood < 50 ? c : w : w || c || null;
  };
  const readNo = e => !rooms().length ? 'Библиотека не готова' : !open().length ? 'Книг пока нет' : e.bkr > G.t ? `${e.n} ${gv(e, 'читал', 'читала')} недавно. Снова через ${daysOf(e.bkr - G.t)}` : !pick1(e) ? `${e.n} уже ${gv(e, 'прочёл', 'прочла')} всё полезное` : '';
  const did = (e, q) => {
    q.n++; e.bkr = G.t + REST; if (q.w) { e.sk[q.w] = Math.max(e.sk[q.w], Math.min(q.v, e.sk[q.w] + GAIN)); FX.push({ k: 'txt', x: e.x, y: e.y - .8, t: `${WORK[q.w]} +${n1(GAIN + .001).slice(0, 3)}`, c: '#ffe08a' }); return; }
    const gone = !everyone1().some(z => z.id === q.ai); e.bkd = [...(e.bkd || []).filter(i => B0().l.some(z => z.id === i)), q.id]; feel(e, `${gv(e, 'Прочёл', 'Прочла')} «${q.t}»`, gone ? 3 : 2, 3);
  };

  /* ---------- Труд ---------- */
  /* место: сперва сиденье, потом свободный пол */
  const seat = (b, e) => { const u = new Set(G.elves.filter(q => q !== e && q.job && q.job.k === 'book').map(q => q.job.c)), T = new Set(b.it.filter(q => !IT[q.k].pass && q.p >= 0).flatMap(q => Array.from({ length: IT[q.k].w * (IT[q.k].h || 1) }, (_, k) => q.i + k % IT[q.k].w + (k / IT[q.k].w | 0) * N))), st = b.it.filter(q => q.k === 'stool' && q.p >= 1).map(q => q.i); return [...st, ...b.fl.filter(i => !T.has(i) && !st.includes(i))].find(i => !u.has(i)); };
  const place = (e, id) => { if (e.bkn > G.t) return null; for (const b of rooms()) if (!id || b.id === id) { const c = seat(b, e); if (c != null) return { id: b.id, c }; } return null; };
  const wJob = (e, id) => { if (writeNo(e)) return null; const p = place(e, id); return p && { k: 'book', d: 'w', ...p, t: 0, T: 0 }; }, rJob = (e, id) => { if (readNo(e)) return null; const p = place(e, id); return p && { k: 'book', d: 'r', b: pick1(e).id, ...p, t: 0, T: 0 }; };

  const will = e => {
    const s = B0(); if (e.down || !rooms().length) return null; if (s.wr && !s.wr.e && e.sk.study >= 4) { s.wr.e = e.id; s.wr.a = e.n; jot(`${e.n} дописывает книгу «${s.wr.t}». Начал её автор: ${s.wr.b}.`, e.x, e.y); }
    if (s.wr ? s.wr.e === e.id : !(s.nx > G.t) && !(e.bkw > G.t) && !full()) { const j = wJob(e); if (j) return j; } return G.elves.filter(q => q.job && q.job.k === 'book' && q.job.d === 'r').length < CROWD ? rJob(e) : null;
  };

  MODS.books = {
    /* зовёт choose() в sim.js перед обычной работой */
    urge: e => G.foes.length || e.mal > 30 || !rooms().length || foodMonths() < 1.5 ? null : will(e), idle: will,
    rooms, plus, cap, open, scrolls: () => rooms().length * SCR,
    init(g) { const s = g.lib ??= {}; s.l ??= []; s.wr ??= null; s.ev ??= {}; s.f ??= 0; },
    spd: (e, w) => w === 'study' && B0().l.length ? 1 + plus() / 100 : 1,
    slow() {
      const s = B0(); if (!s.f && rooms().length) { s.f = 1; const b = rooms()[0]; say('Библиотека готова. Книги эльфы напишут сами.', 'good', b.cx, b.cy); }
      /* автора нет: книгу допишет другой */
      const q = s.wr; if (q && !everyone1().some(e => e.id === q.e)) { q.b ??= q.a; q.e = 0; }
    },
    command(e, t) { const b = t.t === 'bld' && byId(G.blds, t.id); if (!b || !b.as || !b.as.books) return null; if (G.foes.length) return 'Сейчас не до книг'; const r = readNo(e), w = writeNo(e); if (r && w) return r; e.bkn = 0; give(e, { k: 'book', id: b.id, d: B0().wr && !w || r ? 'w' : 'r' }); return 'ok'; },
    obey(e, o) { if (o.k !== 'book') return null; const j = G.foes.length ? null : o.d === 'w' ? wJob(e, o.id) : rJob(e, o.id); if (!j) e.ord = null; return j; },
    run(e, j, dt, { fin }) {
      if (j.k !== 'book') return false; const end = () => { if (e.ord && e.ord.k === 'book') e.ord = null; e.read = 0; fin(); return true; }, b = byId(G.blds, j.id); if (!b || !b.as || !b.as.books || G.foes.length) return end();
      const lost = () => { e.bkn = G.t + DAY; return end(); };
      if (!go(e, X(j.c) + .5, Y(j.c) + .5, dt, .35)) { e.read = 0; if ((j.T += dt) > 60) return lost(); return true; }
      /* go() отвечает «дошёл» и там, где дороги нет: с улицы книг не читают */
      if (Math.hypot(e.x - X(j.c) - .5, e.y - Y(j.c) - .5) > 1) return lost();
      e.mv = 0; e.read = 1; j.t += dt;
      if (j.d === 'r') { if (j.t < READ) return true; const q = B0().l.find(z => z.id === j.b); if (q) did(e, q); return end(); }
      if (!B0().wr) { if (writeNo(e)) return end(); begin(e); } const q = B0().wr; if (!q || q.e !== e.id) return end();
      q.p += dt * spd(e, 'study') / WRITE; learnSk(e, 'study', dt * .5); if (q.p >= 1) { finish(e); return end(); } return j.t > 30 && !e.ord ? end() : true;
    },
    jobn: { book: 'сидит над книгой' },
    dead(e) { const l = B0().l.filter(q => q.ai === e.id); if (l.length) keep(`Книги остались роще: ${l.map(q => `«${q.t}»`).join(', ')}. Автор: ${e.n}.`, ''); },
    /* раскрытая книга в руках */
    drawOver(c, V) {
      for (const e of G.elves) { if (!e.job || e.job.k !== 'book' || !e.read || (e.y / N | 0) !== (V.lv | 0)) continue; const [x, y] = V.lerp(e); if (x < V.x0 || x > V.x1 || y < V.y0 || y > V.y1) continue; c.save(); c.translate(x * T, y * T - 9); c.lineJoin = 'round';
        c.beginPath(); c.moveTo(0, 2); c.lineTo(-8, -1); c.lineTo(-8, -7); c.lineTo(0, -4); c.lineTo(8, -7); c.lineTo(8, -1); c.closePath(); c.fillStyle = '#fff3d6'; c.fill(); c.strokeStyle = '#3a2430'; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.moveTo(0, -4); c.lineTo(0, 2); c.stroke();
        c.strokeStyle = 'rgba(90,60,70,.55)'; c.lineWidth = 1; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 2.2, -2.4); c.lineTo(d * 6.4, -4); c.moveTo(d * 2.2, -.4); c.lineTo(d * 6.4, -2); c.stroke(); }
        if (e.job.d === 'w') { const a = Math.sin(V.time * 7 + e.id) * 1.6; c.strokeStyle = '#3a2430'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(3 + a, -3); c.lineTo(9 + a, -14); c.stroke(); c.strokeStyle = '#ffd45c'; c.lineWidth = 1.4; c.stroke(); } c.restore(); }
    },
    t: { begin, theme, craft, tale, title, writeNo, readNo, pick1, did, finish, wJob, rJob, TALE, NAME, evKey, GAIN, REST }
  };

  /* ---------- Экран ---------- */
  const btn = (a, v, t, k) => `<button ${k ? `class="${k}" ` : ''}data-m="books" data-a="${a}" data-v="${v}">${t}</button>`, use = q => q.w ? `${WORK[q.w]}: учит до ${q.v}.` : q.x;
  /* кто мог бы написать: сначала те, чья книга научит большему */
  const pens = () => G.elves.filter(e => !deaf(e) && !writeNo(e)).sort((a, b) => { const v = e => { const w = craft(e); return w ? lvl(e.sk[w]) : 0; }; return v(b) - v(a) || b.sk.study - a.sk.study || a.id - b.id; }).slice(0, 4);
  const about = e => { const w = craft(e); return w ? `${WORK[w].toLowerCase()}, до ${lvl(e.sk[w])}` : 'о событии в роще'; };
  const card = () => {
    const s = B0(), l = s.l, n = cap(), q = s.wr, W = q ? [] : pens(); let h = `<div class="card flat"><h3>Книги: ${l.length}, место на ${n}</h3><small>Исследования: +${plus()}%.${MODS.study.know('lore1') ? `\nМесто для свитков: +${SCR}.` : ''}\nКнига о деле: +${String(GAIN).replace('.', ',')} к умению за чтение.\nКнига о событии: настроение +2 на 3 месяца.\nЧитают: не чаще раза в 3 месяца.</small>`;
    if (q) h += window.ELF.ctx.bar('Написано', q.p * 100, 100, '#ffe08a') + `<small>«${q.t}».\n${q.e ? `Пишет: ${q.a}.` : 'Автора больше нет. Книгу допишет другой.'}</small>`;
    h += '</div>'; if (n && l.length >= n) h += `<p>Полки полны. ${l.length > n ? `Не поместилось книг: ${l.length - n}, их не читают. ` : ''}Поставьте ещё одну книжную полку.</p>`;
    if (!q && n > l.length) h += W.length ? `<div class="card flat"><h3>Попросить написать книгу</h3><div class="row wrap">${W.map(e => btn('write', e.id, `${e.n}<small>${about(e)}</small>`)).join('')}</div></div>` : `<p>Писать пока некому. Нужно умение от ${MAST} или событие, которое эльф застал. После книги автор отдыхает год.</p>`;
    if (l.length) h += `<details${l.length < 5 ? ' open' : ''}><summary>Что на полках: ${l.length}</summary>${l.slice().reverse().map(q => `<div class="card flat"><h3>«${q.t}»</h3><small>${use(q)}\nАвтор: ${q.a}, год ${q.y}.\nПрочли: ${q.n}.</small></div>`).join('')}</details>`; return h;
  };
  { const f0 = MODS.room.more1; MODS.room.more1 = b => (b.as && b.as.books ? card() : '') + (f0 ? f0(b) : ''); }
  MODS.books.ui = {
    bld: b => b.k === 'lib' && b.st === 'done' && plus() ? `<p>Книги библиотеки: исследования +${plus()}%.</p>` : '',
    elf: e => { const l = B0().l.filter(q => q.ai === e.id); return l.length ? `<div class="card flat"><h3>Свои книги: ${l.length}</h3><small>${l.map(q => `«${q.t}», год ${q.y}.`).join('\n')}</small></div>` : ''; },
    act(a, v, C) { if (a !== 'write') return; const e = elf(+v); if (!e) return 'Эльфа уже нет'; const no = deaf(e) || (G.foes.length ? 'Сейчас не до книг' : writeNo(e)); if (no) return no; give(e, { k: 'book', id: rooms()[0].id, d: 'w' }); C.toast(`${e.n} идёт писать книгу`, 'good'); }
  };
}
