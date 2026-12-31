/* Песни леса: вехи Мирового древа, чудовище мира и сказание рощи. Крючки описаны в MODS.md. Подключать после cart.js.
   G.epic: ms сколько вех прошло, g гость {k, ...}, gs какие гости уже были, ro перепись эльфов, left ушедшие, free отпущенные пленники,
     next срок чудовища, n сколько их приходило, m нынешнее {id, nm, ge, k, st 'warn'|'here', way 'lull'|'lead'|'war', at, hp, paid, ...}, root встреча со старыми корнями.
   G.saga: [{t время, k вид, w важность 1..5, ...}] не больше 60 записей. G.past: выжимка прошлой партии, её кладёт экран. */
{
  const E = () => G.epic, W = () => G.world, WD = () => typeof WORLD !== 'undefined' && !!W();
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), pct = p => cl(Math.round(p * 10), 1, 9) + ' из 10';
  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' и ' + a[a.length - 1];
  const yOf = t => dateOf(t).y, one = s => s.replace(/\.$/, ''), low = s => s[0].toLowerCase() + s.slice(1);
  const home = c => WD() && W().me && W().me.nm ? W().me.nm[c || 0] : ['Роща', 'рощи', 'роще', 'рощу', 'рощей', 'роще'][c || 0];
  const tree = () => G.blds.find(b => b.k === 'world' && b.st === 'done'), stage = () => { const b = G.blds.find(q => q.k === 'world' && q.st !== 'grow'); return b ? b.st === 'done' ? 1 : b.p : 0; };
  const hate = (k, d) => { if (G.hate[k] != null) G.hate[k] = cl(G.hate[k] + d, 0, 100); }, fame = d => { G.fame = cl(G.fame + d, 0, 100); };
  const calmRaid = m => { if (G.raidT < 1e11 && !G.foes.length) { G.raidT = Math.max(G.raidT, G.t) + DAY * m; G.warned = G.notch = 0; } };
  const cost = c => list(Object.keys(c).map(k => k === 'taint' ? `скверна +${c[k]}` : `${{ food: 'еда', mana: 'мана', seeds: 'семена', bar: 'слитки' }[k]} −${c[k]}`));
  const have = k => k === 'bar' ? G.bar[1] : G[k], lackOf = c => { for (const k in c) if (k !== 'taint' && have(k) < c[k]) return `Не хватает: ${{ food: 'еды', mana: 'маны', seeds: 'семян', bar: 'слитков' }[k]}, есть ${Math.floor(have(k))} из ${c[k]}`; return ''; };
  const pay = (c, s) => { for (const k in c) { const v = c[k] * s; if (k === 'food') s > 0 ? takeFood(v) : addFood('wild', -v); else if (k === 'bar') G.bar[1] -= v; else if (k === 'taint') G.taint = cl(G.taint + v, 0, 100); else G[k] -= v; } };

  /* ---------- Сказание: память рощи ---------- */
  const CAP = 60;
  const rec = (k, w, o) => { const s = G.saga; s.push({ t: Math.round(G.t), k, w, ...o }); while (s.length > CAP) { let b = 0; for (let i = 1; i < s.length; i++) if (s[i].w < s[b].w) b = i; s.splice(b, 1); } };
  const nmF = n => { const q = NAMES.find(z => z[0] === n); return q ? q[1] : 0; }; // род погибшего из старых партий: в G.lost лежит только имя
  const founders = () => {
    const all = everyone1(), b = G.bond; let l = b ? [b.a, b.b].map(i => all.find(e => e.id === i)).filter(Boolean) : all.slice(0, 2);
    if (l.length < 2) l = all.slice().sort((p, q) => p.id - q.id).slice(0, 2); return l;
  };
  const birth = () => { const l = founders(); if (!l.length) return; E().born = 1; rec('found', 9, { n: l.map(e => e.n), b: G.bond && l.length > 1 ? low(bondName(G.bond.k, l[0], l[1])) : '', why: G.why, t: 1 }); };
  /* старая партия: летопись собирается из того, что уцелело */
  const recall = () => {
    birth(); E().fc = G.elves.length; for (const b of G.blds) if (b.st === 'done' && b.k !== 'heart' && b.k !== 'hedge') { if (!E().bl[b.k]) rec('sung', BUILD[b.k].choir > 4 ? 3 : 2, { b: b.k, t: 0 }); E().bl[b.k] = 1; }
    for (const q of G.lost.slice(-12)) rec('dead', 4, { n: q.n, f: nmF(q.n), how: '', t: (q.d - 1) * DAY });
    if (WD() && W().ev) { let best = 0, at = 0; for (const i of W().mine || []) { const e = W().ev[i], m = e && /(?:Чужаков было|Их было) (\d+)/.exec(e.t); if (m && +m[1] > best) { best = +m[1]; at = e.y - (W().t0 || 0); } } if (best) { rec('raid', 4, { c: best, who: '', dead: 0, cut: 0, win: 1, t: Math.max(0, at) * 12 * DAY + 1 }); E().worst = best; } }
    G.saga.sort((a, b) => a.t - b.t);
  };
  const folk = e => { const w = Object.keys(WORK).sort((a, b) => e.sk[b] - e.sk[a])[0]; return { n: e.n, f: e.f, age: e.age, look: e.look, hair: e.hair, ag: e.ag, past: e.past, tr: e.tr, w, v: Math.round(e.sk[w]) }; };
  /* раз в день: набеги, новые песни */
  const watch = () => {
    const m = E(), r = m.rd;
    if (G.raid0 && G.foes.length && (!r || r.n !== G.raidN)) m.rd = { n: G.raidN, c: G.raid0, l: G.lost.length, who: G.who, big: G.siege ? 1 : 0 };
    else if (r && !G.raid0 && !G.foes.length) {
      const dead = G.lost.slice(r.l).map(q => q.n), sev = r.c + dead.length * 6 + G.cut / 2; m.rd = null; m.rc = (m.rc || 0) + 1;
      if (sev > (m.worst || 0) || dead.length || r.big) { rec('raid', sev > (m.worst || 0) || r.big ? 4 : 2, { c: r.c, who: r.who, dead: dead.length, dn: dead.slice(0, 3), cut: G.cut, big: r.big, sev: Math.round(sev), win: G.rsum && !G.rsum.win && !dead.length ? 0 : 1 }); m.worst = Math.max(m.worst || 0, sev); }
    }
    for (const b of G.blds) if (b.st === 'done' && b.k !== 'heart' && b.k !== 'hedge' && !m.bl[b.k]) { m.bl[b.k] = 1; rec('sung', b.k === 'world' ? 5 : BUILD[b.k].choir > 4 ? 3 : 2, { b: b.k }); }
  };
  const monthly = () => {
    const m = E(), all = everyone1(), ro = {}; for (const e of all) ro[e.id] = folk(e);
    for (const i in m.ro) if (!ro[i] && !G.lost.some(q => q.n === m.ro[i].n) && !(G.vis && G.vis.id === +i)) { const q = { ...m.ro[i], y: year() }; m.left.push(q); if (m.left.length > 5) m.left.shift(); rec('left', 3, { n: q.n, f: q.f }); }
    m.ro = ro; m.left = m.left.filter(q => !all.some(e => e.n === q.n));
    for (const c of [9, 15, 20, 26]) if (G.elves.length >= c && (m.fc || 0) < c) { m.fc = c; rec('folk', 2, { c }); }
    const h = G.trek && G.trek.hist && G.trek.hist[0]; if (h && h.won && h.t !== m.tk) { m.tk = h.t; rec('trek', 2, { s: h.t.split('. ').slice(0, 2).join('. ').slice(0, 220) }); }
  };

  /* ---------- Вехи Мирового древа ---------- */
  const MS = [
    ['Корни', 'Корни Мирового древа дошли до воды. Мана: +4 в месяц.'],
    ['Ствол', 'Ствол Мирового древа сросся. Лечение всех эльфов: +31 здоровья в месяц.'],
    ['Крона', 'Крона Мирового древа раскрылась. Пение: +10%. Настроение всех: +4.']
  ];
  const near = k => { if (!WD() || !W().me) return null; const p = W().me, l = W().sites.filter(s => !s.dead && (!k || s.k === k)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)); return l[0] || null; };
  /* гость из прошлого: сначала те, кого роща знала на самом деле */
  const guest = () => {
    const m = E(), l = {}, q = m.left[m.left.length - 1], z = m.free[m.free.length - 1], d = G.lost.filter(o => o.n !== m.kin).slice(-1)[0], from = s => { const a = W().figs[s.lead]; return { s: s.id, g: s.k, nm: s.nm[0], n1: s.nm[1], h: a && !a.dead ? a.nm[0] : '', hf: a && a.f ? 1 : 0 }; }, s = near('grove'), c = near('city');
    if (q) l.left = { e: q }; if (d) l.kin = { n: d.n, f: nmF(d.n), y: Math.floor((d.d - 1) / 12) + 1 }; if (z) l.capt = { c: z.k, y: z.y };
    if (s) l.site = from(s); if (c) l.town = from(c); l.old = {};
    const k = ['left', 'kin', 'capt', 'site', 'town', 'old'].find(k => l[k] && !m.gs.includes(k)) || 'old'; m.gs.push(k); if (k === 'kin') m.kin = d.n; return { k, ...l[k] };
  };
  const newcomer = o => { // o: что известно о пришедшем
    const p = spot(12, 18); let e; for (let i = 0; i < 40; i++) { e = mkElf(p.x, p.y); G.elves.pop(); if (o || e.f) break; } if (o) { Object.assign(e, { n: o.n, f: o.f, age: o.age, look: o.look, hair: o.hair, ag: o.ag, past: o.past, tr: o.tr }); e.sk[o.w] = Math.max(e.sk[o.w], o.v); e.pr[o.w] = Math.max(2, e.pr[o.w]); e.kn = lore(e); } return join(e);
  };
  const noBed = () => beds() <= G.elves.length ? 'Нет места для сна' : '', noFood = n => () => G.food < n ? `Нужно еды: ${n}` : '', noMana = n => () => G.mana < n ? `Нужно маны: ${n}` : '';
  const boost = v => { const b = G.blds.find(q => q.k === 'world' && q.st === 'sing'); if (b) b.p = cl(b.p + v, 1e-4, .999); return b; };
  const GUEST = {
    left: {
      t: g => `${gv(g.e, 'Вернулся', 'Вернулась')} ${g.e.n}`, d: g => `${g.e.n} ${gv(g.e, 'ушёл', 'ушла')} из рощи в ${g.e.y} году. Теперь ${gv(g.e, 'он услышал', 'она услышала')} песню древа и ${gv(g.e, 'пришёл', 'пришла')} снова. ${gv(g.e, 'Ему', 'Ей')} нужен ваш ответ.`,
      o: g => [
        [`Принять обратно<small>нужно место для сна; ${WORK[g.e.w].toLowerCase()} ${g.e.v}; настроение всех −2 на 3 месяца</small>`, () => { const e = newcomer(g.e); E().left = E().left.filter(q => q.n !== e.n); feel(e, 'Меня приняли обратно', 10, 12); think('Ушедшие вернулись', -2, 3); return `${gv(g.e, 'вернулся', 'вернулась')} и ${gv(g.e, 'остался', 'осталась')}`; }, noBed],
        ['Спеть и проститься<small>мана −20; настроение всех +6 на 6 месяцев</small>', () => { G.mana -= 20; think('Простились как следует', 6, 6); return `${gv(g.e, 'спел', 'спела')} с нами и ${gv(g.e, 'ушёл', 'ушла')} без обиды`; }, noMana(20)],
        ['Не узнать гостя<small>слава +2; настроение всех −3 на 3 месяца</small>', () => { fame(2); think('Мы не узнали своего', -3, 3); return `${gv(g.e, 'приходил', 'приходила')}, но мы сделали вид, что не узнали`; }]]
    },
    kin: {
      t: () => 'Родня павшего', d: g => `Из дальнего леса пришла родня. ${g.n} ${gv(g, 'погиб', 'погибла')} у нас в ${g.y} году. Гостья хочет знать, как это было.`,
      o: g => [
        ['Предложить остаться<small>нужно место для сна; придёт новый эльф; горе всех эльфов −33%</small>', () => { const e = newcomer(null); feel(e, `Здесь ${g.f ? 'жила' : 'жил'} ${g.n}`, 6, 24); for (const q of G.elves) for (const t of q.tt) if (t.loss) t.v *= .67; return `${gv(e, 'остался', 'осталась')} с нами: ${e.n}, родня павшего`.replace('родня павшего', gv(g, 'родня павшего', 'родня павшей')); }, noBed],
        ['Рассказать всю правду<small>удача 6 из 10: знания +50, слава +3; иначе настроение всех −4 на 3 месяца</small>', () => { if (rnd() < .6) { G.know += 50; fame(3); return 'выслушала правду и записала её для своих'; } think('Правда далась тяжело', -4, 3); return 'выслушала правду и ушла молча'; }],
        ['Подарить яблоко памяти<small>настроение всех +3 на 6 месяцев</small>', () => { think('Нас помнят и за лесом', 3, 6); return 'унесла яблоко с Древа памяти и посадит семечко'; }]]
    },
    capt: {
      t: g => `${FOE[g.c].n} без оружия`, d: g => `На опушке стоит ${FOE[g.c].n.toLowerCase()} без оружия. В ${g.y} году роща отпустила его живым. Он просит показать ему древо и обещает рассказать новости.`,
      o: g => { const f = ['lumber', 'xbow'].includes(g.c) ? 'lumber' : 'goblin'; return [
        [`Показать древо<small>еда −10; следующий набег позже на 4 месяца; ${f === 'lumber' ? 'злость людей' : 'злость гоблинов'} −12</small>`, () => { takeFood(10); calmRaid(4); hate(f, -12); return 'увидел древо и увёл своих подальше'; }, noFood(10)],
        [`Взять плату железом<small>слитки +2; ${f === 'lumber' ? 'злость людей' : 'злость гоблинов'} +6</small>`, () => { G.bar[1] += 2; hate(f, 6); return 'отдал за это болотное железо'; }],
        [`Прогнать<small>слава +3; ${f === 'lumber' ? 'злость людей' : 'злость гоблинов'} +10</small>`, () => { fame(3); hate(f, 10); return 'ушёл ни с чем и всем рассказал'; }]]; }
    },
    site: {
      t: g => g.g === 'grove' ? 'Гости из соседней рощи' : 'Люди у опушки', d: g => g.g === 'grove' ? `${g.nm} прислала послов${g.h ? `, впереди ${g.h}` : ''}. Они услышали песню нашего древа и хотят его увидеть.` : `Из города ${g.nm} пришли люди${g.h ? `, их послал ${g.h}` : ''}. От нашей песни у них зацвели заборы. Они хотят увидеть древо.`.replace('их послал ', g.hf ? 'их послала ' : 'их послал '),
      o: g => [
        [`Пустить к древу<small>еда −20; знания +40, слава +4${g.g === 'grove' ? '' : ', злость людей −10'}</small>`, () => { takeFood(20); G.know += 40; fame(4); if (g.g !== 'grove') hate('lumber', -10); return 'посмотрели на древо и ушли довольные'; }, noFood(20)],
        ['Спеть им строчку<small>мана −25; семена +15, слитки +1</small>', () => { G.mana -= 25; G.seeds = Math.min(99, G.seeds + 15); G.bar[1]++; return 'выучили строчку песни и оставили подарки'; }, noMana(25)],
        [`Не пускать<small>песня древа +2%${g.g === 'grove' ? ', слава −3' : ', злость людей +5'}</small>`, () => { boost(.02); g.g === 'grove' ? fame(-3) : hate('lumber', 5); return 'постояли у опушки и ушли'; }]]
    },
    old: {
      t: () => 'Старик из чащи', d: () => { const f = G.saga.find(q => q.k === 'found'), n = f && f.n[0]; return `Из чащи вышел старик старше всех наших. Он видел, как ${f && f.n.length > 1 ? `${list(f.n)} пришли` : 'мы пришли'} в этот лес. ${n ? 'Он рад, что роща выросла. ' : ''}Мировое древо он помнит ещё жёлудем.`; },
      o: () => [
        ['Накормить и слушать<small>еда −10; знания +45</small>', () => { takeFood(10); G.know += 45; return 'всю ночь рассказывал, и знаний прибавилось'; }, noFood(10)],
        ['Попросить подпеть<small>удача 7 из 10: песня древа +4%; иначе −2%</small>', () => { if (rnd() < .7) { boost(.04); return 'подпел древу, и песня продвинулась'; } boost(-.02); return 'подпел древу так, что хор сбился'; }],
        ['Проводить с почётом<small>настроение всех +3 на 6 месяцев</small>', () => { think('Нас видели с самого начала', 3, 6); return 'посидел у Сердца и ушёл'; }]]
    }
  };
  GUEST.town = GUEST.site;
  const WHO = { left: g => g.e.n, kin: () => 'Гостья из дальнего леса', capt: g => FOE[g.c].n, site: g => `Послы рощи (${g.nm})`, town: g => `Люди из города (${g.nm})`, old: () => 'Старик из чащи' };
  const gast = () => E() && E().g;
  ASK.epguest = {
    x: 1, get t() { const g = gast(); return g ? GUEST[g.k].t(g) : 'Гость'; },
    d: () => { const g = gast(); return g ? `${MS[g.s - 1][1]} ${GUEST[g.k].d(g)}` : 'Гость уже ушёл.'; },
    get o() { const g = gast(); if (!g) return [['Дальше', () => { }]]; return GUEST[g.k].o(g).map(([l, f, no]) => [l, () => { const s = f(), t = `${WHO[g.k](g)}: ${s}.`; E().g = null; say(t, 'good'); rec('guest', 3, { s: t, p: g.s }); }, no]); }
  };
  const mile = () => {
    const m = E(); if (m.ms > 2 || stage() < .25 * (m.ms + 1) || !askFree() || G.foes.length) return; m.ms++; const b = G.blds.find(q => q.k === 'world'), c = ctr(b), q = MS[m.ms - 1]; say(q[1], 'good', c.x, c.y); FX.push({ k: 'bloom', x: c.x, y: c.y, r: 4 });
    if (WD()) WORLD.note(`Мировое древо выросло на ${m.ms === 1 ? 'четверть' : m.ms === 2 ? 'половину' : 'три четверти'}. Соседи это заметили.`, 4); rec('tree', 3, { p: m.ms }); m.g = { ...guest(), s: m.ms }; G.ask = 'epguest'; FX.push({ k: 'ask' });
  };

  /* ---------- Цели после Мирового древа ---------- */
  /* предлагаем только то, чего роща ещё не делала. E().aim = { k ключ, t когда выбрана } | null, E().aimN с какого времени можно спросить. r: строка для сказания, c: можно ли ещё, n: [сколько есть, сколько нужно], w: чья заслуга */
  const bestOf = (l, v) => l.map(e => [e, v(e)]).sort((a, b) => b[1] - a[1])[0];
  const AIM = {
    ring: { t: 'Сделайте великое кольцо', r: 'сделала великое кольцо', s: 'лето круглый год, еда без порчи или туман от врагов', h: 'Мастер работает над кольцом год, потом хор поёт одну ночь. За силу кольца придёт долг.\nЧто нужно, написано в меню «Ремесло», «Украшения».', b: 'Показать путь к кольцу', go: 'make:jew', n: () => [G.gring ? G.gring.l.length : 0, 1], w: () => { const q = G.gring.l[0]; return q ? `Мастер: ${q.by}.` : ''; } },
    lull: { t: 'Усыпите чудовище песней', r: 'усыпила чудовище песней', s: 'обойтись без боя, оно придёт в первый год после древа', h: 'Когда придёт весть о чудовище, выберите «Усыпить хором».\nПесне помогают сильные голоса и ступени Песни луны.', c: () => !E().n || !!E().m, n: () => [G.saga.some(q => q.k === 'bend' && q.end === 'lull') ? 1 : 0, 1], w: () => { const q = bestOf(G.elves, voice); return q ? `Лучший голос рощи: ${q[0].n}.` : ''; } },
    books: { t: 'Соберите библиотеку из шести книг', r: 'собрала библиотеку из шести книг', s: 'исследования +24%, умения эльфов останутся роще', h: 'Поставьте в комнате от 9 клеток две книжные полки. Мастера и очевидцы напишут книги сами, а можно их попросить: коснитесь библиотеки.', b: 'Показать мебель', go: 'build:item', n: () => [MODS.books.open().length, 6], w: () => { const q = bestOf(everyone1(), e => G.lib.l.filter(z => z.ai === e.id).length); return q && q[1] ? `Больше всех написал${q[0].f ? 'а' : ''} ${q[0].n}: ${q[1]}.` : ''; } },
    vow: { t: 'Сдержите обет три года подряд', r: 'сдержала обет три года подряд', s: 'со второго года польза обета в полтора раза больше', h: 'В начале года роща даёт обет, а через год его можно продлить.\nУсловия нынешнего обета: меню «Летопись», «Книги рощи».', b: 'Показать обет', go: 'log:book', n: () => { const v = G.ye && G.ye.v, k = G.ye && G.ye.kp; return [G.ye && G.ye.v3 ? 3 : Math.max(k ? k.n : 0, v ? (v.n || 1) - 1 : 0), 3]; }, w: () => '' },
    trek: { t: 'Вернитесь с удачей из трёх походов', r: 'трижды сходила в поход с удачей', s: 'добыча и новости из-за леса', h: 'Отряд собирают в меню «Мир», «Походы».\nПока он в пути, рощу защищают оставшиеся.', b: 'Показать походы', go: 'world:trek', n: () => [G.trek ? G.trek.wn ?? G.trek.hist.filter(q => q.won).length : 0, 3], w: () => '' }
  };
  const aimOk = k => (q => q[0] >= q[1])(AIM[k].n()), aims = () => Object.keys(AIM).filter(k => !E().did.includes(k) && !aimOk(k) && (!AIM[k].c || AIM[k].c())), aimOn = () => G && G.won && E() && E().aim ? AIM[E().aim.k] : null;
  ASK.epaim = {
    x: 1, t: 'Что дальше?', d: () => `Мировое древо поёт, а роще ${year()} ${pl(year(), 'год', 'года', 'лет')}. Вот чего она ещё не делала. Выберите дело, оно станет целью рощи.`,
    get o() { const a = E().aim, l = aims().sort((p, q) => (a && a.k === q) - (a && a.k === p)).slice(0, 3); return [...l.map(k => [`${AIM[k].t}<small>${AIM[k].s}</small>`, () => { E().aim = { k, t: G.t }; E().aimN = G.t + YEAR * 3; }]), ['Просто жить<small>спросим снова через год</small>', () => { E().aim = null; E().aimN = G.t + YEAR; }]]; }
  };
  const aimTick = () => {
    const m = E(), a = aimOn(); if (!G.won) return; m.aimN ||= G.t + DAY / 2;
    if (a && aimOk(m.aim.k)) { const w = a.w(); m.did.push(m.aim.k); m.aim = null; m.aimN = G.t + DAY; think('Роща сделала то, чего ещё не делала', 6, 12); say(`Цель выполнена: «${a.t}». ${w ? w + ' ' : ''}Настроение всех: +6 на год.`, 'good'); rec('aim', 4, { s: a.r }); FX.push({ k: 'chord' }); }
    else if (a && !aims().includes(m.aim.k)) { m.aim = null; m.aimN = G.t + DAY; say('Чудовища больше нет, колыбельная не понадобилась. Скоро роща выберет новую цель.'); }
    else if (G.t >= m.aimN && G.quest >= AIMQ && !G.foes.length && !m.m && aims().length && askFree()) { G.ask = 'epaim'; FX.push({ k: 'ask' }); }
  };
  /* плашка цели берёт QUESTS[G.quest]: после последнего задания там выбранное дело; считает его aimTick */
  const AIMQ = QUESTS.length; Object.defineProperty(QUESTS, AIMQ, { get() { const a = aimOn(); if (!a) return undefined; const [n, z] = a.n(); return { t: a.t, h: a.h + (z > 1 ? `\nСделано: ${n} из ${z}.` : ''), b: a.b, go: a.go, f: () => false }; } });

  /* ---------- Чудовище мира ---------- */
  /* r во сколько раз роща должна быть крепче для ничьей (меряно боями), hp прочность, d удар, cd между ударами, v шаг, l и w прибавка к шансу усыпить и увести, b приманка, n нрав */
  const KIND = {
    serpent: { r: 1.0, hp: 1, d: 24, cd: 1.3, v: 1.45, l: .06, w: 0, b: { food: 90 }, n: 'Бьёт одного, пока тот не упадёт.\nУрон: 24.\nУдар: раз в 1,3 секунды.' },
    giant: { r: 2.2, hp: 1.05, d: 27, cd: 1.9, v: 1.05, l: 0, w: .06, b: { food: 120 }, n: 'Медленный, бьёт всех вокруг и дома.\nУрон: 27.\nУрон стоящим рядом: 11.\nУдар: раз в 1,9 секунды.' },
    bird: { r: 1.65, hp: .85, d: 21, cd: 1.1, v: 2.3, l: -.04, w: 0, b: { food: 60, bar: 1 }, n: 'Быстрая, нападает на самых раненых.\nУрон: 21.\nУдар: раз в 1,1 секунды.' },
    boar: { r: 1.9, hp: 1, d: 23, cd: 1.4, v: 1.9, l: -.06, w: .1, b: { food: 70, seeds: 8 }, n: 'Идёт напролом и топчет грядки.\nУрон: 23.\nУдар: раз в 1,4 секунды.' },
    worm: { r: 1.65, hp: 1.1, d: 25, cd: 1.6, v: 1.2, l: .12, w: -.06, b: { mana: 50 }, n: 'Слепой, слышит песню и валит деревья.\nУрон: 25.\nУдар: раз в 1,6 секунды.' },
    shade: { r: 1.4, hp: .85, d: 20, cd: 1.2, v: 1.6, l: .08, w: -.04, b: { mana: 60 }, n: 'Пьёт ману с каждым ударом.\nУрон: 20.\nМана за удар: −2.\nУдар: раз в 1,2 секунды.' },
    demon: { r: 1.85, hp: 1.1, d: 27, cd: 1.5, v: 1.5, l: -.1, w: .04, b: { mana: 35, taint: 12 }, n: 'Пачкает рощу скверной.\nУрон: 27.\nСкверна за удар: +0,4.\nУдар: раз в 1,5 секунды.' }
  };
  const SOLO = { serpent: ['Горелый Полоз', 'Горелого Полоза', 'Горелому Полозу', 'Горелого Полоза', 'Горелым Полозом', 'Горелом Полозе'], giant: ['Каменный Дед', 'Каменного Деда', 'Каменному Деду', 'Каменного Деда', 'Каменным Дедом', 'Каменном Деде'], bird: ['Плешивый Гриф', 'Плешивого Грифа', 'Плешивому Грифу', 'Плешивого Грифа', 'Плешивым Грифом', 'Плешивом Грифе'], boar: ['Желудёвый Вепрь', 'Желудёвого Вепря', 'Желудёвому Вепрю', 'Желудёвого Вепря', 'Желудёвым Вепрем', 'Желудёвом Вепре'] };
  const KN = { serpent: 'змей', giant: 'великан', bird: 'птица', boar: 'вепрь', worm: 'подземный червь', shade: 'тень', demon: 'демон' };
  /* кто придёт: живой и не усыплённый из истории мира; если всех перебили, наследник убитого; без мира одно из старых имён */
  const pickBeast = () => {
    const m = E(), w = W(); if (!w || !w.beasts || !w.me) { const k = Object.keys(SOLO)[(G.seed + m.n) % 4 | 0] || 'giant'; return { id: -1, nm: SOLO[k], ge: 'm', k, did: ['В летописях о нём ничего нет.'] }; }
    const d = b => Math.hypot(b.x - w.me.x, b.y - w.me.y), txt = b => { const l = (b.ev || []).map(i => w.ev[i]).filter(Boolean), v = { groveBeast: 5, cityBeast: 5, beastRaid: 4, demon: 4, beastWake: 2, holdDeep: 3, mine: 3 }, r = l.filter(e => v[e.k]).map((e, i) => [v[e.k] + i * .01, e]).sort((p, q) => q[0] - p[0]).slice(0, 2).map(q => q[1]).sort((p, q) => p.y - q.y); return r.map(e => `Год ${e.y}. ${e.t}`); };
    const l = w.beasts.filter(b => !b.dead && !b.lull && KIND[b.k] && b.x != null && b.id !== m.last).sort((a, b) => (b.up ? 1 : 0) - (a.up ? 1 : 0) || d(a) - d(b)); const any = l[0] || w.beasts.find(b => !b.dead && !b.lull && KIND[b.k]);
    if (any) return { id: any.id, nm: any.nm, ge: any.ge, k: any.k, did: txt(any) };
    const p = w.beasts.filter(b => b.dead && KIND[b.k] && !m.heirs.includes(b.id)).sort((a, b) => b.dead - a.dead)[0]; if (!p) return null;
    const e = (p.ev || []).map(i => w.ev[i]).filter(q => q && (q.k === 'beastSlain' || q.k === 'beastKilled' || q.k === 'mine')).pop();
    return { id: -1, hr: p.id, nm: ['Наследник', 'Наследника', 'Наследнику', 'Наследника', 'Наследником', 'Наследнике'].map(s => `${s} ${p.nm[1]}`), ge: 'm', k: p.k, did: [e ? `Год ${e.y}. ${e.t}` : `Родитель погиб в ${p.dead} году.`, 'Наследник вырос и пришёл по тому же следу.'] };
  };
  const bg = (m, a, b) => m.ge === 'f' ? b : a, armed = e => (G.gear || []).some(g => g.e === e.id && (g.k === 'bow' || g.k === 'blade')), BARE = .5;
  const ready = () => G.elves.filter(e => !e.down && e.hp > 30 && !(e.mal >= 80));
  const beastHp = k => Math.round(KIND[k].hp * (1200 + 140 * Math.max(4, G.elves.length)) * (1 + .12 * Math.min(4, E().n)) * (.8 + .2 * G.diff));
  const place = () => { const b = tree(); return b ? { ...ctr(b), R: 3.6, w: 1 } : { ...ctr(G.blds[0]), R: 2.4, w: 0 }; };
  /* три пути: шанс, цена и почему нельзя */
  const ways = m => {
    const K = KIND[m.k], L = ready(), F = { k: 'epic', fac: '-', x: -99, y: -99 }, D = L.reduce((s, e) => s + hitDmg(e, F), 0) / 1.5 + done('tower').length * 3, T1 = m.hp / Math.max(1, D), T2 = L.length * 118 * K.cd / K.d / (m.k === 'giant' ? 1.7 : 1), r = T2 / T1;
    const war = cl(1 / (1 + Math.pow(r / K.r, -5)), .03, .95);
    const need = cl(Math.ceil(G.elves.length * .4), 3, 12), at = place(), can = G.elves.filter(e => !deaf(e) && e.hp > 30).sort((a, b) => voice(b) - voice(a)), S = can.slice(0, need).reduce((s, e) => s + voice(e), 0) / need;
    const lull = cl(.08 + .32 * S + .04 * G.lv.moon + (at.w ? .1 : 0) + K.l - .04 * Math.min(4, E().n), .1, .92), mana = 50 + 10 * Math.min(4, E().n);
    const z = v => (Math.max(v.sk.beast, v.sk.guard) + (v.tr.includes('kind') ? 3 : 0)) * (v.hp > 60 ? 1 : .6), lead = can.slice().sort((a, b) => z(b) - z(a))[0], s = near('city') || near('clan');
    return { war: { p: war, r, arm: L.filter(armed).length, all: L.length }, lull: { p: lull, need, c: { mana }, tree: at.w, no: can.length < need ? `Нужно певцов: ${need}, могут петь: ${can.length}` : '' }, lead: { p: cl(.2 + .035 * (lead ? z(lead) : 0) + K.w, .2, .92), e: lead, c: K.b, to: s, no: lead ? '' : 'Некому вести' } };
  };
  const no = (m, k) => { const w = ways(m)[k]; if (k === 'war' || m.way === k) return w.no || ''; const back = m.paid; if (back) pay(back, -1); const r = w.no || lackOf(w.c); if (back) pay(back, 1); return r; };
  const label = (m, k) => {
    const w = ways(m), q = w[k];
    if (k === 'lull') return `Усыпить хором<small>${cost(q.c)}; хор из ${q.need} эльфов у ${q.tree ? 'Мирового древа' : 'Сердца рощи'}; удача ${pct(q.p)}: чудовище уснёт; иначе бой, ${bg(m, 'его', 'её')} прочность −25%</small>`;
    if (k === 'lead') return `Увести приманкой<small>${cost(q.c)}; ${q.e ? `поведёт ${q.e.n}` : 'некому вести'}${q.to ? ` к жителям ${q.to.nm[1]}` : ' за дальний лес'}; удача ${pct(q.p)}: чудовище уйдёт, но сможет вернуться; иначе провожатый ранен, будет бой</small>`;
    return `Встретить боем<small>удача ${pct(q.p)}; возможны раненые и погибшие; с луком или клинком ${q.arm} из ${q.all}, без оружия урон −50%</small>`;
  };
  const setWay = (m, k) => {
    if (m.paid) { pay(m.paid, -1); m.paid = null; } m.way = k; const c = k === 'war' ? null : ways(m)[k].c; if (c) { pay(c, 1); m.paid = c; }
    say(k === 'lull' ? `Хор учит колыбельную для ${m.nm[1]}.` : k === 'lead' ? `Приманка для ${m.nm[1]} готова.` : `Роща готовится к бою с ${m.nm[4]}. Оружие выдают в меню «Ремесло», «Оружие».`, 'warn');
  };
  ASK.epbeast = {
    x: 1, get t() { return E() && E().m ? E().m.nm[0] : 'Чудовище'; },
    d: () => { const m = E() && E().m; if (!m) return 'Чудовище ушло.'; return `К роще идёт ${KN[m.k]}: ${m.nm[0]}. ${bg(m, 'Он', 'Она')} будет здесь через месяц. Выберите, как встретить. ${m.id >= 0 || m.hr != null ? 'Летопись мира знает о чудовище. ' : ''}${m.did.join(' ')}\nНрав: ${low(KIND[m.k].n)}`; },
    get o() { const m = E() && E().m; if (!m) return [['Дальше', () => { }]]; return ['lull', 'lead', 'war'].map(k => [label(m, k), () => { if (E().m) setWay(E().m, k); }, k === 'war' ? null : () => E().m ? no(E().m, k) : '']); }
  };
  const warn = () => {
    const m = E(), b = pickBeast(); if (!b) { m.next = 0; return; }
    m.m = { ...b, st: 'warn', way: 'war', at: G.t + DAY, paid: null, hp: beastHp(b.k), p: 0, w: 0, bad: 0 }; m.n++; m.next = 0; m.last = b.id; if (b.hr != null) m.heirs.push(b.hr);
    say(`${b.nm[0]} идёт к роще, будет здесь через месяц. Передумать можно в меню «Летопись», «Книги рощи».`, 'warn'); rec('beast', 4, { n: b.nm[0], n1: b.nm[1], bk: b.k, f: b.ge === 'f' ? 1 : 0, s: b.id >= 0 || b.hr != null ? b.did[0] || '' : '' }); G.ask = 'epbeast'; FX.push({ k: 'ask' });
  };
  const beastOf = m => WD() && m.id >= 0 ? W().beasts[m.id] : null;
  const wnote = (m, win, t) => { if (!WD()) return; const b = beastOf(m); if (b) WORLD.deed({ k: 'beast', b: b.id, x: b.x, y: b.y }, win, t, 5); else WORLD.note(t, 5); };
  /* чем кончилось: end 'slain' | 'lull' | 'lead' | 'lost' | 'tired' | 'none' */
  const finish = (end, x) => {
    const e = E(), m = e.m, b = beastOf(m), f = G.foes.find(q => q.k === 'epic'); if (!m) return; e.m = null; if (end !== 'none') G.alarm = 0; let t = '', wt = 5; const N0 = m.nm[0], dead = G.lost.length - (m.l0 == null ? G.lost.length : m.l0);
    for (const q of G.elves) if (q.ord && (q.ord.k === 'eplull' || q.ord.k === 'eplead')) { q.ord = null; q.job = null; }
    if (G.won) e.next = G.t + DAY * 12 * (4 + rnd() * 3);
    if (end === 'slain') { fame(12); G.know += 40; G.seeds = Math.min(99, G.seeds + 10); think(`${N0}: мы победили`, 12, 12); t = `${N0} ${bg(m, 'убит', 'убита')} у ${home(1)}.${dead ? ` Погибло наших: ${dead}.` : ' Из наших никто не погиб.'}`; if (b) b.dead = W().now; wnote(m, false, t); say(`${t} Слава +12, знания +40, семена +10.`, 'good'); }
    if (end === 'lull') { fame(10); addMana(30); think('Чудовище спит под нашу песню', 10, 12); t = `${N0} ${bg(m, 'уснул', 'уснула')} под песню ${home(1)}. Проспит долго.`; wnote(m, true, t); if (f) { FX.push({ k: 'bloom', x: f.x, y: f.y, r: 5 }); drop(f); } say(`${t} Слава +10, мана +30.`, 'good'); }
    if (end === 'lead') { fame(3); calmRaid(4); const s = near('city') || near('clan'); t = `${x.n} ${gv(x, 'увёл', 'увела')} чудовище прочь: ${N0}.${s ? ` Теперь это забота жителей ${s.nm[1]}.` : ' Оно ушло в дальний лес.'}`; if (b && s) { b.x = s.x; b.y = s.y; b.up = 1; b.since = W().now; } if (s) hate(s.k === 'city' ? 'lumber' : 'goblin', 5); wnote(m, false, t); feel(x, gv(x, 'Я гулял с чудовищем', 'Я гуляла с чудовищем'), 12, 12); think('Беда ушла к соседям', 5, 6); if (f) f.out = 1; say(`${t} Следующий набег позже на 4 месяца.`, 'good'); }
    if (end === 'lost') { const n = Math.round(takeFood(G.food * .35)); let c = 0; if (f) for (let r = 0; r < 4 && c < 8; r++) for (let i = 0; i < N * N && c < 8; i++) { const q = G.tree[i]; if (q && q.g >= 1 && !q.anc && !q.mem && !occ[i] && Math.hypot(i % N - f.x, (i / N | 0) - f.y) < 2 + r * 1.5) { fell(i); c++; } } fame(-8); G.lostT = G.t; think('Чудовище прошло по нам', -10, 6); calmRaid(5); t = `${N0} ${bg(m, 'прошёл', 'прошла')} по ${home(5)} и ${bg(m, 'ушёл сытым', 'ушла сытой')}.${dead ? ` Погибло наших: ${dead}.` : ' Все наши живы.'}`; if (b) { b.up = 1; b.since = W().now; } wnote(m, false, t); if (f) f.out = 1; say(`${t} Еда: −${n}. Повалено деревьев: ${c}. Следующий набег позже на 5 месяцев.`, 'bad'); }
    if (end === 'tired') { fame(3); think('Чудовище отступило', 4, 6); t = `${N0} ${bg(m, 'отступил', 'отступила')} от ${home(1)} в ранах.`; wnote(m, false, t); if (f) f.out = 1; say(t, 'warn'); }
    if (end === 'none') { t = `${N0} к нам не ${bg(m, 'дошёл', 'дошла')}: ${b && b.lull ? bg(m, 'его усыпили раньше', 'её усыпили раньше') : 'кто-то успел раньше'}.`; if (m.paid) pay(m.paid, -1); wt = 3; say(`${t} Всё приготовленное вернулось.`, 'good'); }
    rec('bend', wt, { n: N0, end, dead, s: t }); if (f && G.foes.length && f.out) G.alarm = 0;
  };
  const drop = f => { f.dead = 1; G.foes = G.foes.filter(q => q !== f); if (!G.foes.length) endRaid(); };
  const come = m => {
    const b = beastOf(m); if (b && (b.dead || b.lull)) return finish('none'); if (G.foes.length) { m.at = G.t + 8; return; }
    if (!m.way) m.way = 'war'; const p = edge(), K = KIND[m.k]; m.st = 'here'; m.w = m.p = 0; m.l0 = G.lost.length; m.hp = Math.round(m.hp * (.65 + rnd() * .8)); if (G.raidT < G.t + DAY * 3) { G.raidT = G.t + DAY * 3; G.warned = G.notch = 0; }
    G.foes.push({ id: G.nid++, k: 'epic', bk: m.k, nm: m.nm[0], mh: m.hp, x: p.x, y: p.y, sp: K.v, hp: m.hp, cd: 0, got: 0, fac: '', ex: p.x, ey: p.y });
    say(`${m.nm[0]} на опушке. ${m.way === 'lull' ? 'Хор идёт петь.' : m.way === 'lead' ? 'Провожатый несёт приманку.' : 'Роща идёт в бой.'}`, 'raid', p.x, p.y);
    if (m.way === 'war') G.alarm = 1;
    if (m.way === 'lull') { const n = ways(m).lull.need, l = G.elves.filter(e => !deaf(e) && e.hp > 30).sort((a, b) => voice(b) - voice(a)).slice(0, n + 2); m.need = n; for (const e of l) give(e, { k: 'eplull' }); }
    if (m.way === 'lead') { const w = ways(m).lead; m.pr = w.p; if (w.e) give(w.e, { k: 'eplead' }); }
  };
  const fail = (m, t) => { m.way = 'war'; m.bad = 1; m.paid = null; for (const e of G.elves) if (e.ord && (e.ord.k === 'eplull' || e.ord.k === 'eplead')) { e.ord = null; e.job = null; } G.alarm = 1; say(t, 'alert'); };
  /* раненого, до которого дотянулись, иногда уже не спасти; роща не гибнет целиком: heldOn */
  const maul = e => { if (!e.down || heldOn() || G.elves.length < 3 || rnd() > .22) return; die(e); G.dz = G.dz && G.dz.u > G.t ? { u: G.dz.u, n: G.dz.n + 1 } : { u: G.t + DAY, n: 1 }; };
  const strike = (f, e, d) => { hurtElf(e, d * MODS.runef.bite(f) * (.8 + rnd() * .4)); maul(e); };
  const war = (f, m, dt) => {
    const K = KIND[f.bk], up = G.elves.filter(e => !e.down); if (!up.length) return finish('lost'); if (f.age > 170) return finish(f.hp < f.mh * .6 ? 'tired' : 'lost');
    let t = f.tg && up.find(e => e.id === f.tg && hyp(e, f) < 12); if (!t || f.bk !== 'serpent' && f.cd <= 0) { let bd = 1e9; t = null; for (const e of up) { const d = hyp(e, f) + (f.bk === 'bird' ? e.hp * .06 : 0); if (d < 10 && d < bd) { bd = d; t = e; } } f.tg = t ? t.id : 0; }
    const al = [...G.ents, ...G.animals.filter(a => a.tame && ANIMAL[a.k].dmg)].find(a => hyp(a, f) < 1.4); if (al && f.cd <= 0 && (!t || hyp(t, f) > 1.4)) { f.cd = K.cd; f.sw = .3; al.hp -= K.d * MODS.runef.bite(f); FX.push({ k: 'hit', x: al.x, y: al.y }); return; }
    if (t) {
      if (hyp(t, f) > 1.35) { go(f, t.x, t.y, dt, .8); return; } f.mv = 0; f.fl = t.x < f.x ? 1 : 0; if (f.cd > 0) return; f.cd = K.cd; f.sw = .3; strike(f, t, K.d);
      if (f.bk === 'giant') for (const e of up) if (e !== t && !e.down && hyp(e, f) < 1.7) strike(f, e, K.d * .4);
      if (f.bk === 'shade') G.mana = Math.max(0, G.mana - 2); if (f.bk === 'demon') G.taint = Math.min(100, G.taint + .4);
      const i = ix(f.x | 0, f.y | 0); if (f.bk === 'boar' && G.crop[i] && G.crop[i].g > 0) G.crop[i].g = -1; if (f.bk === 'worm' && rnd() < .15) { const j = [i + 1, i - 1, i + N, i - N].find(q => G.tree[q] && G.tree[q].g >= 1 && !G.tree[q].anc && !G.tree[q].mem && !occ[q]); if (j != null) fell(j); } return;
    }
    let b = null, bd = 1e9; for (const z of G.blds) if (z.st === 'done' && z.k !== 'hedge' && z.k !== 'world' && !z.lv) { const c = ctr(z), d = Math.hypot(c.x - f.x, c.y - f.y) - (z.k === 'heart' && f.bk !== 'giant' ? 9 : 0); if (d < bd) { bd = d; b = z; } }
    if (b) { const c = ctr(b), s = b.k === 'heart' ? 2 : maskOf(b).length; if (Math.hypot(c.x - f.x, c.y - f.y) < s / 2 + 1.1 || go(f, c.x, c.y, dt, s / 2 + 1)) { f.mv = 0; if (f.cd <= 0) { f.cd = K.cd; f.sw = .3; b.hp -= K.d * (f.bk === 'giant' ? 2 : .7); FX.push({ k: 'hit', x: c.x, y: c.y }); if (b.hp <= 0) raze(b); f.flee = 0; } } }
  };
  Object.defineProperty(FOE, 'epic', { enumerable: false, value: { get n() { const f = G && G.foes.find(q => q.k === 'epic'); return f ? f.nm : 'Чудовище'; }, get hp() { const f = G && G.foes.find(q => q.k === 'epic'); return f ? f.mh : 1000; }, dmg: 24, spd: 1.5, c: 999, br: 1, h: 106, d: 'Чудовище из истории мира.\nБез лука и клинка урон по нему: −50%.\nПока поют или ведут приманкой, оно не бьёт.', spr: fr => beastSpr((G.foes.find(q => q.k === 'epic') || {}).bk || 'giant', fr) } });

  /* ---------- Старые корни: память прошлой партии ---------- */
  const rooty = () => { const m = E(); if (m.root || !G.past || G.t < DAY * (12 + (G.seed >>> 0) % 30) || G.t > DAY * 72 || !askFree() || G.foes.length) return; m.root = 1; G.ask = 'eproot'; FX.push({ k: 'ask' }); };
  ASK.eproot = {
    x: 1, t: 'Старые корни', d: () => { const p = G.past; if (!p) return 'Под мхом нашлись старые корни.'; return `Под мхом нашлись корни прежней рощи. Здесь стояла ${p.nm}.${p.a ? ` Её основали ${p.a}${p.b ? ` и ${p.b}` : ''}.` : ''} Она прожила ${p.y} ${pl(p.y, 'год', 'года', 'лет')} и ${p.won ? 'вырастила Мировое древо' : 'умолкла'}.${p.best ? ` ${p.best}` : ''} ${p.lost ? `Погибших за всё время: ${p.lost}.` : 'Там никто не погиб.'}`; },
    get o() { const e = G.elves.filter(q => !q.down).sort((a, b) => b.sk.sing - a.sk.sing)[0], p = e ? cl(.3 + .05 * e.sk.sing, .3, .9) : .3, fin = (k, t) => { say(t, 'good'); rec('root', 4, { n: G.past ? G.past.nm : 'прежняя роща', c: k }); if (WD()) WORLD.note(`Под мхом нашли корни старой рощи: ${G.past ? G.past.nm : 'имя стёрлось'}.`, 3); }; return [
      [`Допеть их песню<small>мана −10, поёт ${e ? e.n : 'хор'}; удача ${pct(p)}: знания +60, мана +25; иначе знания +15</small>`, () => { G.mana -= 10; if (rnd() < p) { G.know += 60; addMana(25); fin('song', 'Песня прежней рощи допета. Знания: +60, мана: +25.'); } else { G.know += 15; fin('song', 'Песню допеть не вышло, но кое-что записали. Знания: +15.'); } }, noMana(10)],
      ['Взять их семена<small>семена +14; настроение всех −2 на 3 месяца</small>', () => { G.seeds = Math.min(99, G.seeds + 14); think('Мы взяли чужие семена', -2, 3); fin('seeds', 'Семена прежней рощи теперь наши. Семена: +14.'); }],
      ['Почтить память<small>настроение всех +5 на год; слава +3</small>', () => { fame(3); think('Здесь жили до нас', 5, 12); fin('honor', 'Корни прежней рощи укрыли мхом и спели у них.'); }]]; }
  };

  /* ---------- Рассказ по главам ---------- */
  const WHYT = { burn: 'Старую рощу сжёг Пилоход, и им пришлось уйти.', blood: 'Их изгнали из старой рощи за кровь на корнях.', flower: 'Они ушли из старой рощи после ссоры из-за цветка.', bored: 'В старой роще им стало скучно, и они ушли.', flee: 'Они сбежали от родни.', proph: 'Им предсказали новый лес, и они пошли его искать.' };
  const HOW = { hung: 'от голода', war: 'в бою', beast: 'в бою с чудовищем', gift: 'отдано корням', trek: 'в походе' };
  const chapters = () => {
    const s = G.saga || [], of = k => s.filter(q => q.k === k), y = q => q.t > 2 ? `, год ${yOf(q.t)}` : '', o = [], yr = year(), f = of('found')[0], h = of('sung').find(q => BUILD[q.b] && BUILD[q.b].beds) || of('sung')[0];
    { const p = []; if (f && f.n.length) { p.push(f.n.length > 1 ? `В этот лес пришли двое: ${list(f.n)}${f.b ? `, ${f.b}` : ''}.` : `Первым в роще ${nmF(f.n[0]) ? 'была' : 'был'} ${f.n[0]}.`); p.push(WHYT[f.why] || 'Почему они ушли из старой рощи, уже никто точно не помнит.'); } else p.push('Кто пришёл сюда первым, никто не помнит.');
      if (WD() && W().me && W().me.nm) p.push(`Место назвали: ${home(0)}.`); p.push(h ? `Первое здание: ${BUILD[h.b].n}${y(h)}.` : 'Ни одного дома пока нет.'); const r = of('root')[0]; if (r) p.push(`Под мхом нашлись корни прежней рощи, её звали ${r.n}. ${{ song: 'Мы пробовали допеть её песню.', seeds: 'Мы взяли её семена.', honor: 'Мы укрыли корни мхом.' }[r.c]}`); o.push(['Начало', p]); }
    { const p = [], l = of('sung').filter(q => q !== h && q.b !== 'world').sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 4).sort((a, b) => a.t - b.t), c = of('folk').slice(-1)[0], g = of('left').slice(-2), t = of('trek').slice(-1)[0]; p.push(l.length ? `Потом построили: ${list(l.map(q => BUILD[q.b].n + (q.t > 2 ? ` (год ${yOf(q.t)})` : '')))}. Всего выращено зданий: ${G.st.sung}.` : 'Больших зданий ещё нет.'); if (c) p.push(`В ${yOf(c.t)} году нас стало ${c.c}.`); if (g.length) p.push(g.length > 1 ? `Из рощи ушли ${list(g.map(q => q.n))}.` : `${g[0].n} ${gv(g[0], 'ушёл', 'ушла')} из рощи.`); for (const q of of('kid').sort((a, b) => b.w - a.w || b.t - a.t).slice(0, 3).sort((a, b) => a.t - b.t)) p.push(q.s); for (const q of of('lore').sort((a, b) => b.w - a.w || b.t - a.t).slice(0, 3).sort((a, b) => a.t - b.t)) p.push(q.s); if (t) p.push(t.s.replace(/\.?$/, '.')); o.push(['Голоса', p]); }
    { const w = of('raid').sort((a, b) => (b.sev || b.c) - (a.sev || a.c))[0], n = G.st.raids; if (w || n) { const p = []; if (w) { p.push(`Самый тяжёлый набег был${w.t > 2 ? ` в ${yOf(w.t)} году` : ' давно'}: ${w.c} ${pl(w.c, 'чужак', 'чужака', 'чужаков')}.${w.big ? ' Это был Железный поход, он пришёл на песню древа.' : w.who === 'lumber' ? ' Люди пришли за деревом.' : w.who === 'goblin' ? ' Гоблины пришли за едой.' : ''}`); p.push(w.dead ? `Погибло наших: ${w.dead}${w.dn && w.dn.length ? ` (${w.dn.join(', ')})` : ''}.` : 'Из наших тогда никто не погиб.'); if (w.cut > 2) p.push(`Они срубили деревьев: ${w.cut}.`); } if (n) p.push(`Всего набегов было ${n}, чужаков убито ${G.st.killed}.`); o.push(['Железо', p]); } }
    { const l = of('dead'), n = G.lost.length; if (n) { const p = [], v = l.slice(-6); p.push(n > 1 ? `Мы потеряли ${n} ${pl(n, 'эльфа', 'эльфов', 'эльфов')}.` : 'Мы потеряли одного эльфа.'); for (const q of v) p.push(`${q.n} ${q.how === 'hung' ? gv(q, 'умер', 'умерла') : q.how === 'gift' ? gv(q, 'отдан корням', 'отдана корням') : gv(q, 'погиб', 'погибла')}${q.how && q.how !== 'gift' ? ' ' + HOW[q.how] : ''}${y(q)}.`); p.push(n > v.length ? 'В память о каждом растёт яблоня.' : n > 1 ? 'Для каждого выросло Древо памяти.' : 'На том месте растёт Древо памяти.'); o.push(['Павшие', p]); } }
    { const b = of('beast'), z = of('bend'); if (b.length) { const p = []; for (const q of b.slice(-2)) { p.push(`Пришло чудовище${y(q)}: ${q.n}.`); if (q.s && b.length < 3) p.push(`О ${q.f ? 'ней' : 'нём'} уже писали в летописи. ${q.s}`); const e = z.find(k => k.t >= q.t); p.push(e ? e.s : 'Чем всё кончится, пока неизвестно.'); } o.push(['Чудовище', p]); } }
    { const p = [], a = stage(), g = of('guest'); if (a > 0 && a < 1) p.push(`Мировое древо выросло на ${Math.floor(a * 100)}%. Враги уже слышат его песню.`); if (G.won) { const w = of('sung').find(q => q.b === 'world'); p.push(`Мировое древо выросло${w ? y(w) : ''}. Его корни держат весь лес.`); } for (const q of g.filter((q, i) => g.findIndex(z => z.s === q.s) === i).slice(-3)) p.push(`К древу приходили. ${q.s}`); if (g.length > 1) for (let i = 1, k = 0; i < p.length; i++) if (p[i].startsWith('К древу приходили. ') && k++) p[i] = p[i].slice(19);
      { const l = of('aim'); if (l.length) p.push(`После древа роща ${l.map(q => `${q.s} (год ${yOf(q.t)})`).join(', ')}.`); }
      if (G.over) p.push(`На ${yr}-м году роща умолкла. Лес остался.`); else p.push(`Идёт ${yr}-й год. Нас ${G.elves.length}, взрослых деревьев ${G.nt}${G.won || a > 0 ? '' : '. Мировое древо ещё не начато'}.`); o.push([G.over ? 'Последняя глава' : G.won || a > 0 ? 'Древо' : 'Сегодня', p]); }
    if (o.length > 6) o.length = 6; return o.map(([t, p]) => [t, p.join(' ')]);
  };
  /* кто чем славен: лучшие по делам, и живые, и ушедшие */
  const heroes = () => {
    const L = [...everyone1().map(e => ({ n: e.n, id: e.id, s: e.sg || 0, k: e.kl || 0 })), ...G.lost.map(q => ({ n: q.n, s: q.s || 0, k: q.k || 0, x: q.c === 'hunger' ? gv(q, 'умер', 'умерла') : q.c === 'offer' ? gv(q, 'отдан в жертву', 'отдана в жертву') : q.c === 'trek' ? gv(q, 'не вернулся', 'не вернулась') : q.c === 'war' ? gv(q, 'погиб', 'погибла') : 'в памяти рощи' }))], by = (l, k) => q => l.filter(z => z[k] === q.id && q.id != null).length, o = [];
    const row = (t, v, min) => { const m = Math.max(0, ...L.map(v)), l = L.filter(q => v(q) === m); if (m >= min && l.length < 4) o.push([t, `${l.map(q => q.n + (q.x ? ` (${q.x})` : '')).join(', ')}: ${l.length > 1 ? 'по ' : ''}${m}`]); };
    row('Песен для домов', q => q.s, 2); row('Побед над врагами', q => q.k, 2); if (G.bty) row('Образов', by(G.bty.art, 'by'), 2); if (G.life) row('Своих вещей', by(G.life.things.filter(t => t.k !== 'tree' && t.k !== 'stone'), 'by'), 2); if (G.lib) row('Книг', by(G.lib.l, 'ai'), 1);
    for (const r of G.gring ? G.gring.l : []) o.push([MODS.ring.K[r.k].n, r.by]);
    for (const k in MODS.trace.NICK) { const l = G.elves.filter(e => e.nk === k).map(e => e.n); if (l.length) o.push([MODS.trace.NICK[k].n, l.length > 3 ? `${l.slice(0, 2).join(', ')} и ещё ${l.length - 2}` : l.join(', ')]); }
    return !o.length ? '' : `<h3 class="rh">Кто чем славен</h3>${o.map(([t, v]) => `<div class="th"><span>${t}</span><b style="text-align:right">${esc3(v)}</b></div>`).join('')}`;
  };
  const esc3 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /* выжимка партии для следующей: короткая и без разметки */
  /* дневник: записи от лица последнего эльфа, только то, что случилось в партии */
  const diary = () => {
    const L = G.lost, me = L[L.length - 1] || G.elves[0], f = (G.saga || []).find(q => q.k === 'found'), o = [], end = {}, add = (y, t) => o.push([y, t]); if (!me) return [];
    if (f && f.n.length) add(1, f.n.length > 1 ? `${list(f.n)} пришли к Сердцу рощи. ${WHYT[f.why] || ''}`.trim() : `${f.n[0]} у Сердца рощи.`);
    for (const l of L.slice(0, -1).slice(-7)) add(dateOf((l.d - 1) * DAY).y, `Сегодня не стало ${ge1(l)}. ${{ hunger: 'Есть было нечего.', offer: 'Мы отдали жизнь корням. Лучше бы не писать об этом.', trek: 'Поход кончился бедой.', war: 'Враг стоял у самых домов.' }[l.c] || ''}`.trim());
    const w = (G.saga || []).filter(q => q.k === 'raid').sort((p, q) => q.c - p.c)[0]; if (w) add(yOf(w.t), `Чужаков пришло ${w.c}. Столько мы ещё не видели.`);
    const b = G.blds.filter(q => q.k !== 'heart' && q.st === 'done').length; const last = `Год ${year()}. ${G.won ? `Мировое древо поёт. Домов у нас ${b}.` : `Пишет ${me.n}. ${b ? `Домов ${b}, и все пустые` : 'Домов мы так и не вырастили'}. Кто найдёт это, спойте здесь хоть раз.`}`;
    return [...o.sort((p, q) => p[0] - q[0]).map(([y, t]) => `Год ${y}. ${t}`.slice(0, 220)).slice(0, 11), last];
  };
  const ge1 = l => { try { return ElfWorld.decl(l.n, l.f ? 1 : 0)[1] || l.n; } catch (e) { return l.n; } };
  const digest = () => { const f = (G.saga || []).find(q => q.k === 'found'), b = (G.saga || []).filter(q => q.k === 'bend').pop(), w = (G.saga || []).filter(q => q.k === 'raid').sort((p, q) => q.c - p.c)[0]; const g = (G.gear || []).filter(q => !q.w && q.n).sort((p, q) => q.q - p.q || p.id - q.id)[0]; return { v: 1, tp: MODS.cloth.last(), kid: MODS.kids.digest(), d: diary(), rl: g ? { k: g.k, n: g.n, q: g.q, sp: g.sp, by: g.by, ...MODS.runef.has(g) && { rn: g.rn } } : null, nm: WD() && W().me && W().me.nm ? home(0) : 'безымянная роща', a: f && f.n[0] || '', b: f && f.n[1] || '', y: year(), won: G.won ? 1 : 0, lost: G.lost.length, best: b && b.end !== 'none' ? b.s.slice(0, 200) : w ? `Самый тяжёлый набег был в ${yOf(w.t)} году, чужаков ${w.c}.` : '' }; };
  const clean = o => { if (!o || typeof o !== 'object' || typeof o.nm !== 'string') return null; const s = (v, n) => typeof v === 'string' ? v.replace(/[<>&"]/g, '').slice(0, n) : '', i = v => cl(Math.round(+v) || 0, 0, 9999); return { v: 1, tp: s(o.tp, 90), kid: o.kid && MODS.kids.gifts[o.kid.g] && s(o.kid.n, 30) ? { n: s(o.kid.n, 30), f: o.kid.f ? 1 : 0, g: o.kid.g } : null, nm: s(o.nm, 60), a: s(o.a, 30), b: s(o.b, 30), y: Math.max(1, i(o.y)), won: o.won ? 1 : 0, lost: i(o.lost), best: s(o.best, 220), d: Array.isArray(o.d) ? o.d.slice(0, 12).map(q => s(q, 220)).filter(Boolean) : [], rl: o.rl && ['bow', 'blade', 'mail', 'shield', 'flute', 'lyre'].includes(o.rl.k) && s(o.rl.n, 40) ? { k: o.rl.k, n: s(o.rl.n, 40), q: cl(i(o.rl.q), 0, 3), sp: o.rl.sp === 'birch' ? 'birch' : 'oak', by: s(o.rl.by, 30), ...['bow', 'blade'].includes(o.rl.k) && Object.keys(MODS.runef.R).includes(o.rl.rn) && { rn: o.rl.rn } } : null }; };

  /* ---------- Рисунок ---------- */
  const EYE = '#ffdf4d';
  const beastSpr = (k, fr) => spr('xepic' + k + fr, 128, 112, c => {
    const x = 62, y = 101, s = fr === 1 ? 3 : fr === 2 ? -3 : 0; shade(c, x, y, k === 'giant' || k === 'demon' ? 27 : 42, 8);
    if (k === 'serpent') { pth(c, `M${x - 52} ${y - 5 + s}Q${x - 36} ${y - 26} ${x - 20} ${y - 9}Q${x - 4} ${y + 8} ${x + 10} ${y - 12}Q${x + 22} ${y - 36} ${x + 8} ${y - 54}Q${x} ${y - 76} ${x + 24} ${y - 78}`, 0, '#4d2b2a', 24); pth(c, `M${x - 52} ${y - 6 + s}Q${x - 36} ${y - 27} ${x - 20} ${y - 10}Q${x - 4} ${y + 6} ${x + 9} ${y - 13}Q${x + 20} ${y - 36} ${x + 7} ${y - 54}Q${x} ${y - 75} ${x + 24} ${y - 78}`, 0, '#a8483a', 18); for (const [a, b] of [[-40, -17], [-24, -13], [-6, -4], [8, -16], [13, -34], [7, -52]]) el(c, x + a, y + b, 4.4, 3, '#e79a4e', .5); el(c, x + 30, y - 79, 16, 10, '#a8483a', .1); el(c, x + 38, y - 75, 10, 5, '#4d2b2a', .1); el(c, x + 32, y - 83, 3, 3.4, EYE); el(c, x + 33, y - 83, 1, 3, '#2c1636'); pth(c, `M${x + 46} ${y - 75}l10 ${3 + s}l6 -4m-6 4l5 5`, 0, '#ff5b4d', 2); pth(c, `M${x + 22} ${y - 87}l-8 -9l12 5l2 -10l6 11z`, '#e79a4e'); }
    else if (k === 'giant') { for (const q of [-1, 1]) pth(c, `M${x + q * 10} ${y - 28}L${x + q * 12 + q * s} ${y - 3}`, 0, '#5d5566', 15); pth(c, `M${x - 26} ${y - 22}Q${x - 34} ${y - 66} ${x} ${y - 72}Q${x + 34} ${y - 66} ${x + 26} ${y - 22}Z`, '#85798f'); pth(c, `M${x} ${y - 20}V${y - 72}Q${x + 34} ${y - 66} ${x + 26} ${y - 22}Z`, '#6b6076'); pth(c, `M${x - 26} ${y - 58}Q${x - 44} ${y - 44} ${x - 38 + s} ${y - 18}M${x + 26} ${y - 58}Q${x + 46} ${y - 46} ${x + 40 - s} ${y - 18}`, 0, '#85798f', 14); el(c, x - 38 + s, y - 14, 9, 8, '#6b6076'); el(c, x + 40 - s, y - 14, 9, 8, '#6b6076'); el(c, x + 2, y - 80, 15, 14, '#a094aa'); pth(c, `M${x - 14} ${y - 84}Q${x} ${y - 104} ${x + 17} ${y - 84}Q${x + 2} ${y - 91} ${x - 14} ${y - 84}Z`, '#5f8a45'); el(c, x - 20, y - 60, 12, 6, '#7aa653', -.4); el(c, x + 18, y - 64, 11, 5, '#5f8a45', .4); el(c, x - 1, y - 80, 2.4, 2.4, EYE); el(c, x + 9, y - 80, 2.4, 2.4, EYE); pth(c, `M${x - 3} ${y - 71}h13`, 0, '#3a2f45', 2.6); pth(c, `M${x - 14} ${y - 48}l8 9l-4 10M${x + 12} ${y - 56}l-5 10l7 8`, 0, '#4b4356', 2); }
    else if (k === 'bird') { const w = fr === 1 ? -14 : fr === 2 ? 10 : 0; pth(c, `M${x - 6} ${y - 46}Q${x - 38} ${y - 80 + w} ${x - 60} ${y - 52 + w}Q${x - 44} ${y - 50 + w / 2} ${x - 46} ${y - 38 + w / 2}Q${x - 30} ${y - 42} ${x - 28} ${y - 28}Q${x - 16} ${y - 36} ${x - 4} ${y - 26}Z`, '#5b4456'); pth(c, `M${x + 6} ${y - 46}Q${x + 34} ${y - 84 + w} ${x + 60} ${y - 56 + w}Q${x + 44} ${y - 54 + w / 2} ${x + 46} ${y - 42 + w / 2}Q${x + 32} ${y - 44} ${x + 28} ${y - 30}Q${x + 16} ${y - 36} ${x + 4} ${y - 26}Z`, '#7b5d70'); pth(c, `M${x - 5} ${y - 16}l-3 14l-5 1m5 -1l5 1M${x + 7} ${y - 16}l3 14l-5 1m5 -1l5 1`, 0, '#d8a04a', 3); el(c, x, y - 34, 15, 22, '#6b5062'); el(c, x + 2, y - 30, 9, 15, '#a98c96'); el(c, x + 6, y - 64, 10, 9, '#d9a7a0'); pth(c, `M${x - 6} ${y - 54}Q${x + 4} ${y - 46} ${x + 15} ${y - 54}L${x + 13} ${y - 46}H${x - 3}Z`, '#fff3e0'); pth(c, `M${x + 14} ${y - 67}Q${x + 30} ${y - 66} ${x + 25} ${y - 54}Q${x + 20} ${y - 60} ${x + 13} ${y - 60}Z`, '#e3a23c'); el(c, x + 9, y - 66, 2.6, 2.6, EYE); el(c, x + 9.6, y - 66, 1, 1.4, '#2c1636'); }
    else if (k === 'boar') { for (const [a, b] of [[-26, s], [-16, -s], [14, -s], [24, s]]) pth(c, `M${x + a} ${y - 22}L${x + a + b} ${y - 2}`, 0, '#3d2830', 9); el(c, x - 4, y - 38, 38, 25, '#5c3b3a'); el(c, x - 7, y - 45, 33, 16, '#7d5449'); for (let i = 0; i < 9; i++) pth(c, `M${x - 36 + i * 7} ${y - 56 - (i > 3 ? 5 : i)}l3 -10l4 9z`, '#2f1f28'); el(c, x + 34, y - 36, 19, 17, '#6d4742'); el(c, x + 50, y - 31, 8, 7, '#b67f74'); el(c, x + 53, y - 32, 1.4, 1.8, '#2c1636'); pth(c, `M${x + 40} ${y - 24}Q${x + 54} ${y - 24} ${x + 54} ${y - 42}Q${x + 46} ${y - 32} ${x + 39} ${y - 31}Z`, '#fff3e0'); el(c, x + 36, y - 42, 2.8, 2.8, EYE); pth(c, `M${x + 24} ${y - 50}l-4 -12l12 7z`, '#3d2830'); el(c, x - 20, y - 60, 5, 6, '#d8a04a'); el(c, x - 20, y - 64, 6, 3, '#7a4a2c'); }
    else if (k === 'worm') { for (let i = 0; i < 6; i++) { const a = i * 11, r = 13 + i * 1.8; el(c, x - 42 + a, y - 10 - Math.sin(i * .9 + s * .2) * 9 - i * 4.4, r, r * .92, i % 2 ? '#c58a8f' : '#a86a76'); } el(c, x + 24, y - 44, 23, 22, '#c58a8f'); el(c, x + 32, y - 44, 15, 16, '#4a1f33'); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; pth(c, `M${x + 32 + Math.cos(a) * 15} ${y - 44 + Math.sin(a) * 16}L${x + 32 + Math.cos(a + .25) * 8} ${y - 44 + Math.sin(a + .25) * 9}L${x + 32 + Math.cos(a + .5) * 15} ${y - 44 + Math.sin(a + .5) * 16}Z`, '#fff3e0'); } pth(c, `M${x - 58} ${y + 1}Q${x - 44} ${y - 16} ${x - 26} ${y + 1}Z`, '#6b4438'); }
    else if (k === 'shade') { pth(c, `M${x} ${y - 88}Q${x - 26} ${y - 84} ${x - 24} ${y - 46}Q${x - 34 + s} ${y - 20} ${x - 30} ${y - 1}Q${x - 20} ${y - 13} ${x - 13} ${y}Q${x - 5} ${y - 13} ${x + 2} ${y}Q${x + 10} ${y - 13} ${x + 17} ${y}Q${x + 24} ${y - 12} ${x + 32} ${y - 1}Q${x + 34 - s} ${y - 22} ${x + 24} ${y - 46}Q${x + 26} ${y - 84} ${x} ${y - 88}Z`, '#33284f'); pth(c, `M${x} ${y - 82}Q${x - 18} ${y - 78} ${x - 15} ${y - 58}Q${x} ${y - 46} ${x + 15} ${y - 58}Q${x + 18} ${y - 78} ${x} ${y - 82}Z`, '#150f28'); el(c, x - 5, y - 67, 2.6, 3.8, '#bfe9ff'); el(c, x + 7, y - 67, 2.6, 3.8, '#bfe9ff'); pth(c, `M${x - 22} ${y - 48}Q${x - 44} ${y - 42 + s} ${x - 46} ${y - 24 + s}M${x + 22} ${y - 48}Q${x + 44} ${y - 42 - s} ${x + 46} ${y - 24 - s}`, 0, '#4b3b72', 7); for (const [a, b] of [[-20, -30], [4, -34], [16, -22]]) pth(c, `M${x + a} ${y + b}q3 10 -1 18`, 0, '#5d4b8a', 2); }
    else { for (const q of [-1, 1]) { pth(c, `M${x + q * 8} ${y - 30}L${x + q * 11 + q * s} ${y - 3}`, 0, '#4a1226', 10); pth(c, `M${x + q * 10} ${y - 60}L${x + q * 52} ${y - 88 + s}L${x + q * 44} ${y - 62}L${x + q * 50} ${y - 44 + s}L${x + q * 32} ${y - 46}L${x + q * 14} ${y - 34}Z`, q < 0 ? '#5c1730' : '#7a2040'); } pth(c, `M${x - 17} ${y - 24}Q${x - 22} ${y - 64} ${x} ${y - 68}Q${x + 22} ${y - 64} ${x + 17} ${y - 24}Z`, '#a3243f'); pth(c, `M${x - 13} ${y - 26}Q${x} ${y - 12} ${x + 13} ${y - 26}L${x + 8} ${y - 58}H${x - 8}Z`, '#2c1024'); el(c, x + 1, y - 76, 12, 12, '#b3324c'); for (const q of [-1, 1]) pth(c, `M${x + 1 + q * 8} ${y - 83}Q${x + 1 + q * 22} ${y - 88} ${x + 1 + q * 17} ${y - 102}`, 0, '#f3e0c8', 5); el(c, x - 2, y - 77, 2.2, 2.6, EYE); el(c, x + 7, y - 77, 2.2, 2.6, EYE); pth(c, `M${x - 3} ${y - 69}q6 4 11 -1`, 0, '#2c1024', 2.2); pth(c, `M${x - 16} ${y - 54}L${x - 27 + s} ${y - 30}M${x + 16} ${y - 54}L${x + 27 - s} ${y - 30}`, 0, '#a3243f', 7); }
  });

  /* ---------- Крючки ---------- */
  MODS.epic = {
    jobn: { eplull: 'поёт колыбельную чудовищу', eplead: 'уводит чудовище' },
    init(G) {
      const e = G.epic ??= {}, old = !G.saga && G.t > DAY; G.saga ??= []; G.past ??= null; e.ms ??= G.won ? 3 : 0; e.g ??= null; e.gs ??= []; e.ro ??= {}; e.left ??= []; e.free ??= []; e.next ??= 0; e.n ??= 0; e.m ??= null; e.heirs ??= []; e.root ??= 0; e.bl ??= {}; e.rd ??= null; e.born ??= 0; e.chk ??= 0; e.aim ??= null; e.aimN ??= 0; e.did ??= []; if (old) e.old = 1;
    },
    loaded() { if (E().old) { delete E().old; recall(); } },
    dead(e, c) { const b = E().m, h = c === 'trek' ? 'trek' : c === 'offer' ? 'gift' : e.mal >= 100 ? 'hung' : b && b.st === 'here' ? 'beast' : G.foes.length ? 'war' : !e.down && e.hp > 0 ? 'gift' : ''; rec('dead', 4, { n: e.n, f: e.f, how: h }); },
    freed(z) { if (z.n || !FOE[z.k]) return; const l = E().free; l.push({ k: z.k, y: year() }); if (l.length > 4) l.shift(); },
    month() {
      const m = E(); monthly(); if (m.m) return;
      if (G.won && !m.next) m.next = G.t + DAY * (4 + rnd() * 4);
      else if (!G.won && !m.n && !m.next && year() >= 12 && worth().l >= 3 && rnd() < .03) m.next = G.t + DAY;
    },
    slow(dt) {
      const m = E(); if (!m.born && G.elves.length) birth();
      if (m.ms > 0) addMana(4 * dt / DAY); if (m.ms > 1) for (const e of G.elves) if (!e.down && e.hp < 100) e.hp = Math.min(100, e.hp + dt * PACE * .25);
      const b = m.m; if (b) { if (b.st === 'here' && !G.foes.some(f => f.k === 'epic')) finish('slain'); else if (b.st === 'warn' && G.t >= b.at && G.ask !== 'epbeast') come(b); }
      if (G.t < m.chk) return; m.chk = G.t + DAY / 30; watch(); mile(); aimTick(); if (m.next && !m.m && G.t >= m.next - DAY && askFree(1) && !G.foes.length) { if (starving()) m.next = G.t + DAY * 3; else warn(); } rooty();
    },
    voice: () => G.epic.ms > 2 ? 1.1 : 1,
    mood(e, add) { if (G.epic.ms > 2) add('Крона Мирового древа', 4); },
    hit: (e, f) => !f || f.k !== 'epic' ? 1 : f.out || G.epic.m && G.epic.m.st === 'here' && G.epic.m.way !== 'war' ? 1e-9 : armed(e) ? 1 : BARE,
    obey(e, o) { return (o.k === 'eplull' || o.k === 'eplead') && E().m && E().m.st === 'here' && E().m.way !== 'war' ? { k: o.k } : null; },
    run(e, j, dt, h) {
      if (j.k !== 'eplull' && j.k !== 'eplead') return false; const m = E().m, f = G.foes.find(q => q.k === 'epic'); if (!m || !f || m.way === 'war') { h.fin(); return true; }
      if (j.k === 'eplull') { const c = place(), l = G.elves.filter(q => q.ord && q.ord.k === 'eplull'), a = l.indexOf(e) / Math.max(1, l.length) * 6.283 + .4; j.w = (j.w || 0) + dt; j.at = j.at || go(e, c.x + Math.cos(a) * c.R, c.y + Math.sin(a) * c.R * .8, dt, .9) || j.w > 25 ? 1 : 0; if (j.at) { e.mv = 0; e.singing = 1; e.fl = f.x < e.x ? 1 : 0; learnSk(e, 'sing', dt); } return true; }
      if (!go(e, f.x, f.y, dt, 2.4)) return true; e.mv = 0; e.singing = 1; e.fl = f.x < e.x ? 1 : 0; j.p = (j.p || 0) + dt; if (j.p < 5) return true; h.fin(); e.ord = null;
      if (rnd() < (m.pr || .5)) finish('lead', e); else { hurtElf(e, 45); fail(m, `${m.nm[0]} ${bg(m, 'съел', 'съела')} приманку и не ${bg(m, 'ушёл', 'ушла')}. ${e.n} ${gv(e, 'ранен', 'ранена')}. Теперь только бой.`); } return true;
    },
    foe(f, dt) {
      if (f.k !== 'epic') return false; f.age = (f.age || 0) + dt; f.slow = 1; const m = E().m;
      if (f.out || !m) { f.oa = (f.oa || 0) + dt; if (go(f, f.ex, f.ey, dt, 1.4) || f.oa > 60) drop(f); return true; }
      if (m.way === 'war') { war(f, m, dt); return true; }
      m.w += dt; if (m.way === 'lead') { f.mv = 0; if (!G.elves.some(e => e.ord && e.ord.k === 'eplead' && !e.down)) { const e = ways(m).lead.e; if (e) give(e, { k: 'eplead' }); } if (m.w > 90) fail(m, `Приманку не донесли. ${m.nm[0]} идёт к роще, будет бой.`); return true; }
      const c = place(), l = G.elves.filter(e => e.job && e.job.k === 'eplull' && e.job.at && !e.down); if (Math.hypot(f.x - c.x, f.y - c.y) > c.R + 3.5) { f.slow = .8; go(f, c.x, c.y, dt, c.R + 3); } else f.mv = 0;
      m.p += dt * Math.min(1, l.length / (m.need || 1)) / 26; if (m.p >= 1) { const q = ways(m).lull.p * Math.min(1, .5 + .5 * l.length / (m.need || 1)); if (rnd() < q) finish('lull'); else { f.hp *= .75; f.age = 0; fail(m, `Колыбельная сорвалась. ${m.nm[0]} ${bg(m, 'злится', 'злится')}, но ${bg(m, 'ослаб', 'ослабла')}: прочность −25%. Будет бой.`); } } else if (m.w > 110) { f.age = 0; fail(m, `Хор не успел собраться. ${m.nm[0]} ${bg(m, 'напал', 'напала')} на рощу.`); } return true;
    },
    drawOver(c, V) {
      const f = G.foes.find(q => q.k === 'epic'), m = G.epic.m; if (!f) return; const [x, y] = V.lerp(f), lab = (x, y, t, q) => { c.font = '800 14px "Alegreya Sans",sans-serif'; c.textAlign = 'center'; const w = c.measureText(t).width + 14; c.fillStyle = q; c.beginPath(); c.roundRect(x * T - w / 2, y * T - 14, w, 20, 10); c.fill(); c.fillStyle = '#331a38'; c.fillText(t, x * T, y * T + 1); };
      lab(x, y - 3.7, f.nm, '#ff9d8f'); if (m && m.st === 'here' && m.way === 'lull') { const p = place(); lab(p.x, p.y + p.R + 1.2, `Колыбельная ${Math.floor(m.p * 100)}%`, '#ffe08a'); }
    }
  };

  /* ---------- Экран ---------- */
  const KEY2 = 'elfworld-saga', story = () => chapters().map(([t, p], i) => `<h3 class="rh">${i + 1}. ${t}</h3><p style="font-size:16px;line-height:1.45">${esc3(p)}</p>`).join('') + heroes();
  MODS.epic.ui = {
    page() {
      const m = E().m, w = m && m.st === 'warn' ? `<div class="card flat"><h3>${esc3(m.nm[0])}</h3><small>Придёт через ${daysOf(Math.max(1, m.at - G.t))}.\nНрав: ${esc3(low(KIND[m.k].n))}</small>${['lull', 'lead', 'war'].map(k => { const r = no(m, k); return `<div class="row"><button data-m="epic" data-a="way" data-v="${k}" class="${m.way === k ? 'sel' : ''}" ${r && m.way !== k ? 'disabled' : ''} aria-pressed="${m.way === k}">${label(m, k)}${r && m.way !== k ? `<small>${r}</small>` : ''}</button></div>`; }).join('')}<small>Если передумать до прихода, всё приготовленное вернётся.</small></div>` : '';
      return ['Сказание', `${w}<div class="card flat" style="display:block">${story()}</div>${G.past && G.past.rd ? `<div class="card flat" style="display:block"><h3>Дневник прежней рощи: ${esc3(G.past.nm)}</h3>${G.past.d.map(t => `<p>${esc3(t)}</p>`).join('')}</div>` : ''}<div class="row"><button data-m="epic" data-a="log" data-v="">К летописи</button></div>`];
    },
    act(a, v, C) { if (a === 'log') { C.open('log'); return; } const m = E().m; if (a === 'way') { if (!m || m.st !== 'warn') return 'Менять решение уже поздно'; if (m.way === v) return; const r = v === 'war' ? '' : no(m, v); if (r) return r; setWay(m, v); } },
    /* конец партии или победа: рассказ для окна и память для следующей партии */
    end() { try { localStorage.setItem(KEY2, JSON.stringify(digest())); } catch (e) { } const d = G.won ? [] : diary(); return (d.length ? `<h3 class="rh">Дневник рощи</h3>${d.map(t => `<p style="font-size:16px;line-height:1.45">${esc3(t)}</p>`).join('')}<p><small>Следующая роща сможет найти это пепелище и дневник.</small></p>` : '') + story(); },
    /* каждый год: если рощу сменят на новую, та найдёт след этой */
    keep() { if (G.won || year() > 5) try { localStorage.setItem(KEY2, JSON.stringify(digest())); } catch (e) { } },
    /* начало новой партии: мир вспоминает прошлую */
    start() { try { G.past = clean(JSON.parse(localStorage.getItem(KEY2))); } catch (e) { G.past = null; } }
  };
  MODS.epic.t = { AIM, aims, aimTick, heroes, chapters, ways, warn, come, finish, setWay, digest, clean, rec, recall, watch, monthly, mile, rooty, KIND, GUEST, pickBeast, beastHp, stage, beastSpr, GK: k => { const m = E(); m.gs = ['left', 'kin', 'capt', 'site', 'town', 'old'].filter(q => q !== k); return guest(); } };
}
