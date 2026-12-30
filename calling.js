/* Песни леса: страсти, призвания, наряды и глава рощи. Крючки описаны в MODS.md.
   e.love, e.cold: любимые и чужие навыки · e.call: призвание, e.pth путь внутри него (soil, wine, paint, song), e.ct когда дано, e.was прежние пути, e.rk ступень
   e.ao, e.ad: секунды чужого дела за сезон по приказу и по наряду, e.a0 ступень обиды за прошлый сезон, e.fr до какого срока обида за снятие
   G.head глава {id,n,f,b,t,u}, G.headT раньше не выбирать, G.vote идущие выборы, G.dec указ на столе, G.duty наряд {k,t,pr}, G.vows обряды сезона */
{
  const NEED = 6, PRICE = 15, CAP = 14, YEARS = 5, PER = 2, D = DAY / MONTH_DAYS;
  const PATH = {
    sing: ['Певец-растильщик', 'Певица-растильщица', 'песней растит дома'], garden: ['Садовник', 'Садовница', 'кормит рощу'], beast: ['Зверопевец', 'Зверопевица', 'поёт зверям'],
    study: ['Хранитель знаний', 'Хранительница знаний', 'помнит за всех'], guard: ['Лучник', 'Лучница', 'защищает рощу от чужих'], craft: ['Ветвянщик', 'Ветвянщица', 'растит вещи из ветвей'], art: ['Творец', 'Творец', 'делает образы и песни'], cook: ['Повар', 'Повариха', 'варит обеды для всех']
  };
  /* два пути внутри одного призвания; у старых партий пути нет, его выбирают на карточке без обряда */
  const WAYS = {
    garden: { soil: ['Садовник', 'Садовница', 'кормит рощу', 'Урожай с грядок: +10%'], wine: ['Винодел', 'Винодел', 'делает вино', 'Вина с лозы: +30%'] },
    art: { paint: ['Художник', 'Художница', 'делает образы', 'Образ: на ступень лучше'], song: ['Песнопевец', 'Песнопевица', 'складывает песни', 'Песня на вечере: настроение ещё +1'] }
  };
  const wayOf = (e, w, p) => WAYS[w] && WAYS[w][p || e.call === w && e.pth] || null, pth = e => WAYS[e.call] && WAYS[e.call][e.pth] ? e.pth : ''; // призвание могли сменить без обряда (усталость веков): чужой путь не в счёт
  const RANK = [['Новичок', 'Новичок'], ['Ученик', 'Ученица'], ['Посвящённый', 'Посвящённая'], ['Мастер', 'Мастер'], ['Великий мастер', 'Великий мастер']];
  const rankOf = v => v >= 17 ? 4 : v >= 12 ? 3 : v >= 6 ? 2 : v >= 3 ? 1 : 0;
  const bonus = (e, w) => e.call === w ? rankOf(e.sk[w]) : 0;
  const path = (e, w, p) => (wayOf(e, w, p) || PATH[w])[e.f ? 1 : 0], low = t => t[0].toLowerCase() + t.slice(1), rankN = e => RANK[rankOf(e.sk[e.call])][e.f ? 1 : 0];
  const names = l => l.map(q => q.n).join(', '), days = s => Math.floor(s / D);
  const seas = () => Math.floor(G.t / DAY / SEASON_DAYS);

  /* ---------- страсть: от id, без общей случайности, чтобы старые партии и новые считались одинаково ---------- */
  const hash = (a, b) => { let h = Math.imul(a + 11, 374761393) + Math.imul(b + 7, 668265263) + ((G && G.seed | 0) * 69069 | 0) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function heart(e) {
    if (!Array.isArray(e.love)) {
      const by = Object.keys(WORK).sort((a, b) => e.sk[b] - e.sk[a]), l = [by[0]], rest = by.slice(1);
      if (hash(e.id, 1) < .5) l.push(rest[Math.floor(hash(e.id, 2) ** 1.5 * rest.length)]);
      const c = by.filter(w => !l.includes(w)), k = [c[c.length - 1]]; if (hash(e.id, 3) < .5) k.push(c[c.length - 2]); e.love = l; e.cold = k;
    }
    e.cold ??= []; e.call ??= ''; e.ct ??= 0; e.was ??= []; e.rk ??= 0; e.ao ??= 0; e.ad ??= 0; e.a0 ??= 0; e.fr ??= 0; e.dl ??= 0;
  }
  const flame = '<svg viewBox="0 0 20 20" aria-label="огонёк" style="width:15px;height:15px;display:inline-block;vertical-align:-2px;fill:#f0663f"><path d="M10 1c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-4 1-8z"/></svg>';
  const list = l => l.map(w => WORK[w].toLowerCase()).join(', ');
  const loveTxt = e => { if (!e.love) heart(e); return `${flame} ${list(e.love)}${e.cold.length ? `. Не любит: ${list(e.cold)}` : ''}`; };

  /* ---------- глава ---------- */
  const BENT = {
    war:    { n: ['воинственный', 'воинственная'], d: 'Всех будит рогом и учит бить точнее.\nУрон по врагам: +5%.\nНастроение всех, кроме главы: −1.' },
    miser:  { n: ['скупой', 'скупая'], d: 'Бережёт еду и вслух считает крошки.\nЕда: +0,5 на эльфа в месяц.\nНастроение всех, кроме главы: −1.' },
    giver:  { n: ['щедрый', 'щедрая'], d: 'Раздаёт запасы и радует всех.\nНастроение: +2.\nЕда: до −0,4 на эльфа в месяц.' },
    song:   { n: ['напевный', 'напевная'], d: 'Задаёт хору верную ноту.\nПение: +5%.' },
    sage:   { n: ['книжный', 'книжная'], d: 'Заставляет всех читать и повторять.\nРост всех умений: +10%.' },
    garden: { n: ['садовый', 'садовая'], d: 'Знает, где и что у нас растёт.\nСад: +8%.' }
  };
  const TB = { sharp: 'war', cruel: 'war', proud: 'war', merry: 'giver', kind: 'giver', pure: 'giver', gloomy: 'miser', old: 'miser', early: 'miser', sage: 'sage', voice: 'song', green: 'garden' };
  const WB = { guard: 'war', sing: 'song', garden: 'garden', study: 'sage', beast: 'giver', craft: 'miser', art: 'song', cook: 'giver' };
  const bentN = (b, f) => BENT[b].n[f ? 1 : 0];
  const chief = () => G.head && byId(G.elves, G.head.id) || null;
  const rules = b => { const c = G.head && G.head.b === b && chief(); return c && !c.down; };
  const founder = e => G.bond && (G.bond.a === e.id || G.bond.b === e.id);
  const likes = (q, c) => opin(q, c) + [0, 5, 10][c.ag] + (founder(c) ? 5 : 0);
  const choice = (q, L) => hasT(q, 'proud') && L.includes(q) ? q : L.filter(c => c !== q).sort((a, b) => likes(q, b) - likes(q, a) || b.age - a.age)[0] || q;
  function election(why, no) {
    const E = G.elves, L = E.filter(e => !e.down && !(e.mal >= 80) && e.id !== no).map(c => [c, E.reduce((s, q) => s + (q === c ? 0 : likes(q, c)), 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(q => q[0]);
    if (!L.length) return; const used = [], c = L.map(e => {
      const own = G.head && G.head.id === e.id ? [G.head.b] : [], b = [...own, ...e.tr.map(t => TB[t]), ...e.love.map(w => WB[w]), ...Object.keys(BENT)].find(q => q && !used.includes(q)); used.push(b);
      return { id: e.id, b, v: E.filter(q => choice(q, L) === e).length };
    }).sort((a, b) => b.v - a.v);
    G.vote = { why, c, old: why === 'new' || why === 'lost' ? 0 : G.head ? G.head.id : no || 0 }; G.ask = 'headvote'; FX.push({ k: 'ask' });
  }
  function crown(c) {
    const v = G.vote, e = c && byId(G.elves, c.id); G.vote = null; if (!v || !e) return; const L = v.c.map(q => byId(G.elves, q.id)).filter(Boolean), old = v.old && v.old !== e.id && byId(G.elves, v.old);
    if (c !== v.c[0] && c.v < v.c[0].v) for (const q of G.elves) if (q !== e && choice(q, L) !== e) { feel(q, 'Выбрали не нашего главу', -3, 3); const r = rel(q, e.id); r.m = Math.max(-60, r.m - 10); }
    if (old) { feel(old, 'Меня сменили', -8, 12); grudge(old, e.id, 15, 'отнятое место главы'); }
    const again = v.old === e.id; G.head = { id: e.id, n: e.n, f: e.f, b: c.b, t: again && G.head ? G.head.t : G.t, u: G.t + YEAR * YEARS }; const h = ctr(G.blds[0]); FX.push({ k: 'bloom', x: h.x, y: h.y, r: 3 });
    say(again ? `${e.n} снова глава рощи. Следующие выборы через 5 лет.` : `${e.n} теперь глава рощи. Нрав: ${bentN(c.b, 0)}.\n${BENT[c.b].d}`, 'good', e.x, e.y); think('У рощи есть глава', 2, 2);
  }
  const later = () => { const old = G.vote && G.vote.old && byId(G.elves, G.vote.old); if (old && G.vote.why === 'term') feel(old, 'Меня не переизбрали', -4, 6); G.vote = null; G.head = null; G.headT = G.t + YEAR; say('Роща осталась без главы. Через год предложит выборы снова.', ''); };
  const dropNo = () => { const c = chief(); return !c ? 'Главы сейчас нет' : G.ask || G.foes.length ? 'Сейчас не до выборов' : G.t - G.head.t < YEAR ? `Сменить можно через ${Math.ceil((G.head.t + YEAR - G.t) / DAY)} мес` : G.elves.length < 2 ? 'Больше некого выбрать' : ''; };
  const fans = () => { const c = chief(); return c ? G.elves.filter(q => q !== c && opin(q, c) >= 25) : []; };
  function depose() { const no = dropNo(); if (no) return no; const c = chief(); for (const q of fans()) feel(q, `Сместили главу: ${c.n}`, -3, 3); G.head = null; election('fired', c.id); return ''; }

  /* ---------- указы: раз в год, глава предлагает по своему уклону ---------- */
  const all = (t, v, m) => { const c = chief(); for (const e of G.elves) if (e !== c) feel(e, t, v, m); };
  /* место для рощицы: на стороне набега (G.rsd: 0 запад, 1 восток, 2 север, 3 юг), в 13–24 клетках от Сердца, хотя бы четыре из пяти клеток свободны, до построек от 3 клеток */
  let plantLast = null;
  const plantAt = () => {
    const c = N / 2, a0 = [Math.PI, 0, -Math.PI / 2, Math.PI / 2][G.rsd != null ? G.rsd : 0]; for (let r = 14; r < 25; r += 2) for (let k = 0; k < 17; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .13, x = Math.round(c + Math.cos(a) * r), y = Math.round(c + Math.sin(a) * r);
      if (GROVE.filter(([u, v]) => inb(x + u, y + v) && free(ix(x + u, y + v)) && !G.wall[ix(x + u, y + v)]).length >= 4 && !G.blds.some(b => b.x != null && Math.hypot(b.x - x, b.y - y) < 5)) return plantLast = [x, y]; }
    return null;
  };
  const DEC = {
    drill:  { b: 'war', t: 'Учения', d: 'Все пойдут на опушку стрелять по шишкам.\nДозор: +0,5 каждому.\nНастроение: −2 на 2 месяца.', f: () => { for (const e of G.elves) if (e.sk.guard < 19) e.sk.guard += .5; all('Учения на рассвете', -2, 2); } },
    gather: { b: 'miser', t: 'Обойти каждый куст', d: 'Все пойдут собирать то, что растёт само.\nЕда: +6 на каждого эльфа.\nНастроение: −3 на 3 месяца.', f: () => { addFood('wild', Math.max(20, G.elves.length * 6)); all('Послали собирать еду', -3, 3); } },
    feast:  { b: 'giver', t: 'Пир без повода', d: 'Накрыть столы просто так.\nЕда: −20.\nНастроение: +5 на 3 месяца.', no: () => G.food < 20 + G.elves.length * 10 ? 'Еды слишком мало для пира' : '', f: () => { takeFood(20); all('Пир без повода', 5, 3); } },
    vigil:  { b: 'song', t: 'Ночь песен', d: 'Роща поёт до рассвета.\nМана: +15.\nБодрость: −35.', f: () => { G.mana = Math.max(G.mana, Math.min(manaCap(), G.mana + 15)); for (const e of G.elves) e.rest = Math.max(20, e.rest - 35); } },
    census: { b: 'sage', t: 'Перепись обидчиков', d: 'Все записывают, кто и когда был неправ.\nЗнания: +20.\nНастроение: −1 на 2 месяца.', f: () => { G.know += 20; all('Перепись обидчиков', -1, 2); } },
    round:  { b: 'garden', t: 'Обход саженцев', d: 'Каждому саженцу споют отдельно.\nСемена: +4.\nНастроение: −2 на месяц.', f: () => { G.seeds = Math.max(G.seeds, Math.min(99, G.seeds + 4)); for (const t of G.tree) if (t && !t.o && t.g < 1) t.care = Math.max(t.care || 0, G.t + DAY); all('Обход саженцев', -2, 1); } },
    /* поздние семена копятся без дела: пусть идут в лес на той стороне, откуда придут враги */
    planting: { b: 'garden', t: 'Большая посадка', d: 'Эльфы посадят лес там, откуда ждут врагов. Дровосеки задержатся у этих деревьев.\nНовых деревьев: до 40, по семени на каждое.\nНастроение: +2 на 3 месяца.', c: () => G.seeds >= 60 && !!plantAt(), f: () => {
      let n = 0; for (let k = 0; k < 8; k++) { const p = plantAt(); if (!p) break; const was = G.tree.filter(Boolean).length; plantGrove(p[0], p[1], ['oak', 'birch', 'oak', 'apple'][k % 4]); n += G.tree.filter(Boolean).length - was; }
      all('Посадили новый лес', 2, 3); const q = plantLast; say(`Большая посадка: отмечено деревьев ${n}. Эльфы посадят их сами.`, 'good', q && q[0], q && q[1]); } },
    hush:   { b: '', t: 'Три дня тишины', d: 'Роща просто молчит и отдыхает.\nРабота и песни: стоят 3 дня.\nНастроение: +4 на 3 месяца.', f: () => { for (const e of G.elves) { e.idle = Math.max(e.idle || 0, G.t + 3 * D); if (e.job && !['sleep', 'eat', 'lie', 'rescue'].includes(e.job.k)) e.job = null; } all('Три дня тишины', 4, 3); } },
    court:  { b: '', t: 'Суд о старых обидах', d: 'Глава выслушает каждого по очереди.\nОбиды эльфов друг на друга: −33%.\nНастроение: −2 на месяц.', c: () => G.elves.some(e => e.gr.some(g => !RACE[g.w] && g.n > 6)), f: () => { for (const e of G.elves) for (const g of e.gr) if (!RACE[g.w]) g.n *= .67; all('Суд о старых обидах', -2, 1); } }
  };
  function decree() {
    const h = G.head, l = Object.keys(DEC).filter(k => k !== G.decL && !(G.decH || []).includes(k) && (!DEC[k].c || DEC[k].c())); const own = l.find(k => DEC[k].b === h.b); if (!l.length) return;
    G.dec = { k: own && rnd() < .6 ? own : pick(l) }; G.ask = 'decree'; FX.push({ k: 'ask' });
  }
  const signed = yes => {
    const q = G.dec && DEC[G.dec.k], c = chief(); G.decY = year(); if (!q) return; G.decL = G.dec.k; G.decH = [...(G.decH || []), G.dec.k].slice(-4); G.dec = null;
    if (yes) { q.f(); if (c) feel(c, 'Мой указ исполнен', 4, 6); say(`Указ принят: ${low(q.t)}. Настроение главы: +4 на полгода.`, 'good'); }
    else if (c) { feel(c, 'Мой указ отвергли', -6, 6); say(`${c.n} ${gv(c, 'обиделся', 'обиделась')}: указ отвергнут. Настроение главы: −6 на полгода.`, 'warn', c.x, c.y); }
  };
  const WHYV = { new: () => `Эльфов уже ${G.elves.length}. Роще нужен глава: он раздаёт призвания.`, lost: () => 'Траур окончен. Выберите нового главу.', term: () => 'Прошло пять лет. Выберите главу снова.', fired: () => 'Прежнего главу сместили. Выберите нового.' };
  Object.assign(ASK, {
    headvote: { x: 1, t: 'Выборы главы', d: () => G.vote ? `${WHYV[G.vote.why]()}\nЕсли взять не первого по голосам, несогласные обидятся: настроение −3 на 3 месяца.` : 'Выборы отменены.',
      get o() { const v = G && G.vote; return v ? [...v.c.filter(c => byId(G.elves, c.id)).map(c => { const e = byId(G.elves, c.id); return [`${e.n}, ${bentN(c.b, e.f)}<small>${e.age} ${e.age % 10 === 1 && e.age % 100 !== 11 ? 'год' : [2, 3, 4].includes(e.age % 10) && ![12, 13, 14].includes(e.age % 100) ? 'года' : 'лет'}, голосов ${c.v} из ${G.elves.length}.${'\n'}${BENT[c.b].d}</small>`, () => crown(c)]; }), ['Пожить год без главы<small>призвания год никто не раздаёт</small>', later]] : [['Хорошо', () => { }]]; } },
    decree: { x: 1, get t() { return G && G.dec ? `Указ: ${low(DEC[G.dec.k].t)}` : 'Указ'; }, d: () => { const c = chief(); return G.dec && c ? `${c.n}, глава рощи, предлагает указ «${DEC[G.dec.k].t}».\n${DEC[G.dec.k].d}` : 'Указ отменён.'; },
      o: [['Принять указ<small>настроение главы +4 на полгода</small>', () => signed(1), () => G.dec && DEC[G.dec.k].no ? DEC[G.dec.k].no() : ''], ['Отвергнуть<small>настроение главы −6 на полгода</small>', () => signed(0)]] }
  });
  /* следит за главой: смерть, уход, срок, порог */
  function council() {
    const h = G.head;
    if (h && !byId(G.elves, h.id)) {
      if (G.gone.some(g => g.e.id === h.id)) return; const dead = G.lost.some(l => l.n === h.n && l.d >= day() - 1);
      G.head = null; G.dec = null; G.headT = G.t + DAY * 3; G.headL = 1; think(dead ? 'Траур по главе' : 'Глава нас оставил', dead ? -6 : -4, 3); say(`${dead ? `Роща потеряла главу: ${h.n}.` : `${h.n} больше не глава рощи.`} Через 3 месяца будут выборы.`, 'bad'); return;
    }
    if (h && G.elves.length < 4) { G.head = null; say(`Эльфов меньше четырёх. ${h.n} больше не глава.`, ''); return; }
    if (!askFree() || G.foes.length || G.alarm || G.rit) return;
    if (h) { if (G.t > h.u) return election('term'); if (month() === 4 && G.decY !== year() && G.t - h.t > DAY * 2) decree(); return; }
    if (G.elves.length >= NEED && G.t >= G.headT) { const lost = G.headL; G.headL = 0; election(lost ? 'lost' : 'new'); }
  }

  /* ---------- обряд ---------- */
  const waiting = () => G.elves.filter(q => q.ord && q.ord.k === 'vow').length;
  const sung = () => G.vows && G.vows.s === seas() ? G.vows.n : 0;
  const headless = () => chief() ? '' : G.head ? 'Глава в чаще. Без него призвание не дать' : G.elves.length < NEED ? `Нужен глава. Его выбирают, когда в роще ${NEED} эльфов` : 'Нужен глава, а его сейчас нет';
  function vowNo(e, w, p) {
    const h = headless() || MODS.years.no('call'); if (h) return h; if (e.call === w && (!p || e.pth === p)) return 'Это уже призвание'; if (e.ord && e.ord.k === 'vow') return `${e.n} уже идёт к Сердцу`;
    const r = deaf(e); if (r) return r; if (e.sk[w] < 3) return `Рано: нужен навык 3`;
    if (e.ct && G.t - e.ct < YEAR * YEARS && !orphan(w)) return `Сменить путь можно через ${Math.ceil((e.ct + YEAR * YEARS - G.t) / DAY)} мес`;
    if (G.foes.length) return 'Сначала прогоните чужаков'; if (sung() + waiting() >= PER) return 'Не больше двух обрядов за сезон'; if (G.mana < PRICE * (waiting() + 1)) return `Нужно маны: ${PRICE}`; return '';
  }
  const orphan = w => G.orph && G.orph[w] > G.t; // мастер погиб: сменить дело можно без срока
  function vow(e, w, p) { const no = MODS.years.no('call') || vowNo(e, w, p); if (no) return no; give(e, { k: 'vow', w, p: p || '' }); const c = chief(); if (c && c !== e && !c.ord && !refuse(c) && !(c.job && ['eat', 'sleep', 'mend', 'rescue', 'sing'].includes(c.job.k))) c.job = { k: 'hear', id: e.id, t: 45 }; return ''; }
  const base = e => G.duty && G.duty.pr[e.id] || e.pr;
  function sworn(e, w, p1) {
    G.mana -= PRICE; if (G.vows.s !== seas()) G.vows = { s: seas(), n: 0 }; G.vows.n++;
    if (e.call && e.call !== w) e.was = [...e.was.filter(q => q !== e.call), e.call].slice(-3); const again = e.was.length; e.call = w; e.pth = WAYS[w] && WAYS[w][p1] ? p1 : ''; e.ct = G.t; e.ao = e.ad = e.a0 = e.fr = 0; e.rk = rankOf(e.sk[w]);
    const p = base(e); for (const q in p) if (p[q] > 2) p[q] = 2; p[w] = 3; if (G.duty) detail(e);
    const h = chief(), k = e.love.includes(w) ? 1 : e.cold.includes(w) ? -1 : 0, c = ctr(G.blds[0]);
    if (k) feel(e, k > 0 ? 'Призвание по сердцу' : 'Призвание не по душе', k > 0 ? 6 : -5, 6); if (h && h !== e && k) { const r = rel(e, h.id); r.m = Math.max(-60, Math.min(70, r.m + (k > 0 ? 5 : -8))); }
    for (const q of G.elves) if (q !== e) feel(q, 'Слышали клятву у Сердца', 2, 1); FX.push({ k: 'bloom', x: c.x, y: c.y, r: 4 });
    say(`${e.n} теперь ${low(path(e, w))}, ступень: ${low(rankN(e))}. Навык в деле: +${rankOf(e.sk[w])}.${again ? ' Прежний навык остаётся.' : k < 0 ? ' Дело не по душе: настроение −5.' : ''}`, 'good', e.x, e.y);
  }
  function release1(e) { if (!e.call) return; e.was = [...e.was.filter(q => q !== e.call), e.call].slice(-3); e.call = ''; e.rk = 0; e.ao = e.ad = e.a0 = 0; e.fr = G.t + DAY * 3; say(`${e.n} больше не связан${e.f ? 'а' : ''} клятвой. Настроение: −4 на 3 месяца.`, 'warn', e.x, e.y); }

  /* ---------- чем занят и чужое ли это дело ---------- */
  const JW = { sing: 'sing', plant: 'garden', tend: 'garden', sow: 'garden', reap: 'garden', gather: 'garden', study: 'study', tame: 'beast', fight: 'guard', attack: 'guard', hunt: 'guard' };
  const doing = e => e.lw && G.t - e.lw[1] < 1 && G.t >= e.lw[1] ? e.lw[0] : e.job && (e.job.at || e.job.p > 0) && JW[e.job.k] || '';
  const own = w => w === 'sing' ? sites().length > 0 : w === 'garden' ? G.crop.some(c => c) && (!cold() || month() === 1) : w === 'beast' ? G.animals.some(a => a.want === 1) : w === 'study' ? MODS.study.labs().some(MODS.study.canAt) : w === 'guard' ? G.foes.length > 0 : !!MODS[w] && done('lib').length + done('ring').length > 0;
  const grace = () => chief() ? 8 : 4, step2 = d => d >= 15 ? 2 : d >= 5 ? 1 : 0;
  const hurtBy = e => Math.max(e.a0, step2(days(e.ao) + Math.max(0, days(e.ad) - grace())));
  function pride(e) { // все минусы одной строкой, не ниже −10
    let v = 0; if (e.call) { const m = rankOf(e.sk[e.call]) >= 3; v -= (m ? [0, 5, 9] : [0, 3, 6])[hurtBy(e)]; if (m && e.ov > G.t) v -= 4; } if (e.fr > G.t) v -= 4; return Math.max(-10, v);
  }

  /* ---------- наряды ---------- */
  const DUTY = { harv: { n: 'Страда', w: 'garden', d: 'Сад у всех на первом месте.' }, choir: { n: 'Большой хор', w: 'sing', d: 'Пение у всех на первом месте, сад на втором.' } };
  function detail(e) { const o = G.duty.pr[e.id] ||= { ...e.pr }, k = G.duty.k; for (const w in WORK) e.pr[w] = !o[w] ? 0 : w === 'guard' ? o[w] : w === DUTY[k].w ? 3 : k === 'choir' && w === 'garden' ? 2 : 1; }
  const everyone = () => [...G.elves, ...G.gone.map(g => g.e)];
  function duty(k) {
    if (G.duty) { for (const e of everyone()) if (G.duty.pr[e.id]) e.pr = { ...G.duty.pr[e.id] }; const was = G.duty.k; G.duty = null; if (!DUTY[k] || was === k) { say('Наряд снят. Важность дел снова прежняя.', ''); return; } }
    if (!DUTY[k]) return; G.duty = { k, t: G.t, pr: {} }; for (const e of G.elves) detail(e); say(`Наряд: ${low(DUTY[k].n)}. ${DUTY[k].d}`, 'warn');
  }
  const minds = k => G.elves.filter(e => e.call && e.call !== DUTY[k].w && e.call !== 'guard');

  /* ---------- руки ---------- */
  const mainOf = e => Object.keys(WORK).sort((a, b) => e.pr[b] - e.pr[a] || (e.call === b) - (e.call === a) || e.love.includes(b) - e.love.includes(a) || e.sk[b] - e.sk[a])[0];
  function wanted() {
    const n = G.elves.length, m = EV() ? 8 : WI() ? 11 : month(), s = sites(), lib = done('lib').reduce((a, q) => a + 1 + 3 * (q.tier || 1), 0) || +MODS.study.labs().some(MODS.study.canAt), want = G.animals.filter(a => a.want === 1).map(a => ANIMAL[a.k].choir), near = G.foes.length || G.notch, o = {};
    o.garden = [Math.min(n, (m < 3 || m === 8 || m === 9 ? Math.ceil(n / 2) : m > 9 ? 0 : Math.ceil(n / 4)) + (foodMonths() < 3 ? 1 : 0)), foodMonths() < 3 ? 'еды мало' : m < 3 ? 'сев' : m === 8 || m === 9 ? 'уборка' : m > 9 ? 'зима, грядки спят' : 'уход и ягоды'];
    o.sing = [s.length ? Math.max(...s.map(q => q.need)) : 0, s.length ? s.length > 1 ? `начато песен: ${s.length}, хор нужен для самой большой` : 'хор для начатой песни' : 'петь пока нечего'];
    o.guard = [near ? Math.min(n, Math.max(1, Math.ceil(power().c / power().k / power().tp * .7))) : n > 3 ? 1 : 0, G.foes.length ? 'враг в роще' : near ? 'скоро набег' : 'пока тихо'];
    o.beast = [want.length ? Math.max(...want) : 0, want.length ? 'зверь ждёт песни' : 'зверей пока не зовут']; o.study = [lib ? Math.min(lib, Math.max(1, Math.ceil(n / 6))) : 0, lib ? done('lib').length ? 'есть места у Древа знаний' : 'есть место за Столом знаний' : 'учиться негде или нечему'];
    o.craft = [MODS.craft && n >= NEED ? 1 : 0, 'вещи из ветвей']; o.art = [MODS.beauty && n >= 9 ? 1 : 0, 'образы и песни, когда есть силы']; { const k = MODS.shop.kit(); o.cook = [k ? 1 : 0, k ? 'обеды сытнее сырой еды' : 'нет очага']; } return o;
  }
  const worth = (e, w) => e.sk[w] + (e.love.includes(w) ? 3 : 0) - (e.cold.includes(w) ? 3 : 0);
  const heir = (w, no) => G.elves.filter(e => !e.call && e !== no && e.sk[w] >= 3).sort((a, b) => worth(b, w) - worth(a, w))[0];
  function hand(w, up) {
    if (G.duty) return 'Сначала верните «Как обычно»'; const n = wanted(), cnt = q => G.elves.filter(e => mainOf(e) === q).length;
    if (up) {
      const l = G.elves.filter(e => mainOf(e) !== w && (!e.call || e.call === w)); if (!l.length) return 'Свободных рук нет: у остальных свои призвания'; const v = e => { const o = mainOf(e); return worth(e, w) + (e.call === w ? 20 : 0) - (cnt(o) <= n[o][0] ? 6 : 0) - e.sk[o] * .3; };
      const e = l.sort((a, b) => v(b) - v(a))[0]; for (const q in e.pr) if (e.pr[q] > 2) e.pr[q] = 2; e.pr[w] = 3; return `+${e.n}: ${WORK[w].toLowerCase()} теперь на первом месте`;
    }
    const l = G.elves.filter(e => mainOf(e) === w && e.call !== w).sort((a, b) => worth(a, w) - worth(b, w)); if (!l.length) return 'Остались только призванные, с этого дела их не снимают'; l[0].pr[w] = 1; const o = mainOf(l[0]); return `+${l[0].n}: теперь ${WORK[o].toLowerCase()}`;
  }

  /* ---------- экран ---------- */
  const btn = (a, v, t, c, dis, more) => `<button data-m="calling" data-a="${a}" data-v="${v}" class="${c || ''}" ${dis ? 'disabled' : ''} ${more || ''}>${t}</button>`;
  let told = ''; // ответ на последнее нажатие: под открытой панелью всплывающие надписи на телефоне не видны
  let openFor = 0; // чья смена пути раскрыта на карточке; только экран
  function vowBtns(e) {
    const ws = Object.keys(WORK).filter(w => w !== e.call).sort((a, b) => worth(e, b) - worth(e, a)).slice(0, 3).flatMap(w => WAYS[w] ? Object.keys(WAYS[w]).map(p => [w, p]) : [[w, '']]), h = headless(); if (pth(e)) ws.push(...Object.keys(WAYS[e.call]).filter(p => p !== e.pth).map(p => [e.call, p])); if (h) return `<span class="lock">${h}.</span>`;
    const same = ws.map(([w, p]) => vowNo(e, w, p)), one = same.every(q => q === same[0]) && same[0];
    return ws.map(([w, p], i) => btn('vow', `${e.id}:${w}:${p}`, `<span>${e.love.includes(w) ? flame + ' ' : ''}${path(e, w, p)}<small>${WORK[w]}: ${e.sk[w] | 0}.${p && WAYS[w][p][3] ? `\n${WAYS[w][p][3]}.` : ''}${`\nНавык в деле: +${rankOf(e.sk[w])}.`}${e.love.includes(w) ? `\nЛюбимое: настроение +6 на полгода.` : e.cold.includes(w) ? `\nНе любит: настроение −5 на полгода.` : ''}${same[i] && !one ? `\n${same[i]}.` : ''}</small></span><b>${PRICE} маны</b>`, 'rel', same[i], 'style="background:var(--p3)"')).join('') + (one ? `<span class="lock">${one}.</span>` : '');
  }
  function elfCard(e) {
    if (!e.love) heart(e); const hd = G.head && G.head.id === e.id ? `<h3>Глава рощи</h3><small>Нрав: ${bentN(G.head.b, e.f)}.${'\n'}${BENT[G.head.b].d}</small>` : '';
    const lv = `<small>Любит: ${loveTxt(e).trim()}.${`\nЛюбимое дело: учёба +50%.${e.cold.length ? '\nНелюбимое дело: учёба −50%.' : ''}`}</small>`; if (!byId(G.elves, e.id)) return `<div class="card flat">${lv}</div>`; if (e.ord && e.ord.k === 'vow') return `<div class="card flat">${hd}<h3>Обряд</h3>${lv}<span class="m">${e.n} идёт к Сердцу рощи давать клятву.</span></div>`;
    if (!e.call) return `<div class="card flat">${hd}<h3>Призвание</h3>${lv}<small>Призвание даёт прибавку к навыку в деле.${`\nБез призвания навык растёт до ${CAP}, кроме дозора.`}</small>${vowBtns(e)}</div>`;
    const v = e.sk[e.call], r = rankOf(v), nx = [3, 6, 12, 17][r], a = days(e.ao + e.ad);
    return `<div class="card flat">${hd}<h3>${path(e, e.call)}, ${low(rankN(e))}</h3>${lv}<span class="m">Навык в своём деле: +${r}.${nx ? `${'\n'}До новой ступени: ${Math.ceil(nx - v)} навыка.` : `${'\n'}Это высшая ступень.`}${wayOf(e, e.call) && wayOf(e, e.call)[3] ? `${'\n'}${wayOf(e, e.call)[3]}.` : ''}${'\n'}Прочие дела, кроме дозора: учёба −50%.</span>${WAYS[e.call] && !pth(e) ? `<small>Выберите путь, обряд не нужен:</small><div class="row wrap">${Object.keys(WAYS[e.call]).map(p => btn('way', `${e.id}:${p}`, `${path(e, e.call, p)}${WAYS[e.call][p][3] ? `<small>${low(WAYS[e.call][p][3])}</small>` : ''}`)).join('')}</div>` : ''}${a ? `<small>Дней чужого дела за сезон: ${a}.${`\nОт ${G.duty ? grace() + 5 : 5} дней: настроение ${r >= 3 ? '−5' : '−3'}.`}</small>` : ''}${e.was.length ? `<small>Прежние пути: ${e.was.map(w => low(path(e, w))).join(', ')}.</small>` : ''}<div class="row">${btn('chg', e.id, openFor === e.id ? 'Оставить как есть' : 'Сменить путь')}${btn('free', e.id, 'Снять клятву')}</div>${openFor === e.id ? vowBtns(e) : ''}</div>`;
  }
  function page() {
    const c = chief(), need = wanted(), no = dropNo(), E = G.elves;
    let h = `<div class="card flat"><h3>${c ? `Глава рощи: ${c.n}` : 'Глава рощи'}</h3>${c ? `<small>Нрав: ${bentN(G.head.b, c.f)}.${`\n${BENT[G.head.b].d}\nВыборы через ${Math.max(1, Math.ceil((G.head.u - G.t) / DAY))} мес.`}</small><div class="row">${btn('elf', c.id, 'Карточка')}${btn('depose', 1, 'Сменить главу', '', no)}</div>${no ? `<small>${no}.</small>` : ''}` : `<small>${G.head ? `${G.head.n} бродит в чаще.` : E.length < NEED ? `Главу выбирают, когда в роще ${NEED} эльфов. Сейчас: ${E.length}.` : G.headT > G.t ? `Главы нет. Роща предложит выборы через ${Math.max(1, Math.ceil((G.headT - G.t) / DAY))} мес.` : 'Скоро роща предложит выборы.'} Глава раздаёт призвания.</small>${!G.head && E.length >= NEED && G.headL !== 1 && G.headT > G.t ? `<div class="row">${btn('elect', 1, 'Выбрать сейчас', 'go')}</div>` : ''}`}</div>`;
    h += MODS.lore.ui.order(); const k = G.duty && G.duty.k, warn = q => { const l = minds(q); return l.length ? `${DUTY[q].n}: своё призвание ${l.length === 1 ? 'бросит' : 'бросят'} ${names(l)}.` : ''; };
    h += `<div class="card flat"><h3>Наряд для всех</h3><div class="row">${btn('duty', 'harv', 'Страда', k === 'harv' ? 'sel' : '')}${btn('duty', 'choir', 'Большой хор', k === 'choir' ? 'sel' : '')}${btn('duty', '', 'Как обычно', k ? '' : 'sel')}</div><small>${k ? `${DUTY[k].d} «Как обычно» вернёт прежнее.` : 'Меняет важность дел сразу у всех, кроме дел с нулём.'} ${[k ? warn(k) : [warn('harv'), warn('choir')].filter(Boolean).join(' ')].filter(Boolean).map(t => `${t} Первые ${grace()} дней никто не обидится.`).join('')}</small></div>`;
    h += `<p${told ? '' : ' data-intro="calling"'}>${told ? `<b>${told}.</b>` : 'Плюс и минус меняют важность дел. Эльфа выберет сама роща. Призванных от их дела не снимают.'}</p>`;
    h += Object.keys(WORK).filter(w => !['craft', 'art'].includes(w) || MODS[w === 'craft' ? 'craft' : 'beauty'] || E.some(e => e.call === w)).map(w => {
      const l = E.filter(e => mainOf(e) === w), called = E.filter(e => e.call === w), b = heir(w), n = need[w][0], bn = b && vowNo(b, w), few = l.length < n;
      return `<div class="card flat"><div style="display:grid;grid-template-columns:minmax(0,1fr) 46px 46px;gap:6px;align-items:center"><div><h3>${PATH[w][0]}</h3><span class="${few ? 'lock' : 'm'}">Рук ${l.length}, нужно ${n}</span></div>${btn('less', w, '−', '', !!k, 'style="padding:0;background:var(--p3)" aria-label="Меньше рук"')}${btn('more', w, '+', '', !!k, 'style="padding:0;background:var(--p3)" aria-label="Больше рук"')}</div><small>${need[w][1][0].toUpperCase() + need[w][1].slice(1)}. ${called.length ? `По призванию: ${called.map(e => `${e.n} (${low(rankN(e))})`).join(', ')}.` : 'Призванных нет.'}${l.some(e => e.call !== w) ? ` Помогают: ${names(l.filter(e => e.call !== w))}.` : ''}</small>${b ? c ? `<div class="row">${btn('vow', `${b.id}:${w}`, `Дать призвание: ${b.n}, ${WORK[w].toLowerCase()} ${b.sk[w] | 0}${b.love.includes(w) ? ' ' + flame : ''}<small>${bn || `мана −${PRICE}, навык в деле +${rankOf(b.sk[w])}`}</small>`, '', bn)}</div>` : `<small>Лучший без призвания: ${b.n}, ${b.sk[w] | 0}${b.love.includes(w) ? ' ' + flame : ''}</small>` : `<small>Свободных эльфов с навыком 3 нет.</small>`}</div>`;
    }).join('');
    return ['Дела', h];
  }
  const vowSure = (e, w, p, CTX) => CTX.sure('Дать призвание', `${e.n}: ${low(path(e, w, p))}.\n${p && WAYS[w][p][3] ? `${WAYS[w][p][3]}.\n` : ''}Навык в деле: +${rankOf(e.sk[w])}.\nМана: −${PRICE}.\nПрочие навыки, кроме дозора: учёба −50%.\nСменить путь можно через 5 лет.${e.cold.includes(w) ? '\nДело не по душе: настроение −5 на полгода.' : e.love.includes(w) ? '\nЛюбимое дело: настроение +6 на полгода.' : ''}`, 'Дать', () => { const r = byId(G.elves, e.id) ? vow(e, w, p) : 'Эльфа уже нет'; openFor = 0; CTX.toast(r || `${e.n} идёт к Сердцу рощи`, r ? 'bad' : 'good'); CTX.repaint(); });

  MODS.calling = {
    init(g) { g.head ??= null; g.headT ??= 0; g.vote ??= null; g.dec ??= null; g.duty ??= null; g.vows ??= { s: -1, n: 0 }; g.orph ??= {}; g.decY ??= 0; for (const e of [...g.elves, ...(g.gone || []).map(q => q.e), ...(g.vis ? [g.vis] : [])]) heart(e); },
    elf: heart,
    dead(e) {
      const m = e.call && rankOf(e.sk[e.call]) >= 3; if (G.duty) delete G.duty.pr[e.id]; if (!m || G.elves.some(q => q !== e && q.call === e.call && rankOf(q.sk[q.call]) >= 3)) return;
      (G.orph ||= {})[e.call] = G.t + YEAR; const h = heir(e.call, e); say(`В роще больше нет мастера: ${low(PATH[e.call][0])}.${h ? ` Лучший на замену: ${h.n}.` : ''} Целый год призвание можно менять, не дожидаясь срока.`, 'alert');
    },
    month() {
      const turn = G.sn != null && G.sn !== seas(); G.sn = seas();
      for (const e of everyone()) {
        if (!e.love) heart(e); if (turn) { const q = step2(days(e.ao) + Math.max(0, days(e.ad) - grace())); e.a0 = q; e.ao = e.ad = 0; }
        if (e.dl > 5 * D) feel(e, 'Занимаюсь любимым делом', 3, 1.05); e.dl = 0; if (!e.call) continue; const r = rankOf(e.sk[e.call]);
        if (r > (e.rk || 0)) { mild('rank', `${e.n}: новая ступень. ${path(e, e.call)}, ${low(rankN(e))}.`, 'good', e.x, e.y); feel(e, 'Новая ступень', 5, 3); if (r > 2) think(r > 3 ? 'В роще великий мастер' : 'В роще новый мастер', r > 3 ? 4 : 2, 1); } e.rk = r;
        const top = G.elves.some(q => q !== e && q.call === e.call && q.sk[q.call] > e.sk[e.call]); if (top && e.top === 1 && r > 2) { e.ov = G.t + YEAR; mild('top', `${e.n} уже не лучш${gv(e, 'ий', 'ая')} в своём деле. Настроение: −4 на год.`, ''); } e.top = top ? 0 : 1;
      }
      if (rules('miser') && G.elves.length) addFood('wild', G.elves.length * .5); if (rules('giver')) takeFood(Math.min(G.food * .1, G.elves.length * .4));
    },
    slow(dt) {
      for (const e of G.elves) {
        if (!e.love) heart(e); if (G.duty && !G.duty.pr[e.id]) detail(e); const w = doing(e); if (!w) continue; if (e.love.includes(w)) e.dl = (e.dl || 0) + dt;
        if (!e.call || w === e.call || w === 'guard' || !own(e.call)) continue; if (e.ord && e.ord.k !== 'vow' || !e.pr[e.call]) e.ao += dt; else if (G.duty && DUTY[G.duty.k].w === w) e.ad += dt;
      }
      council();
    },
    learn(e, w) { // ноль в общем произведении считается единицей, поэтому предел это почти ноль
      e.lw = [w, G.t]; if (!e.love) return 1; if (e.call !== w && w !== 'guard' && e.sk[w] >= CAP) return 1e-9;
      return (e.love.includes(w) ? 1.5 : e.cold.includes(w) ? .5 : 1) * (e.call && e.call !== w && w !== 'guard' && !e.cold.includes(w) ? .5 : 1) * (rules('sage') ? 1.1 : 1);
    },
    spd: (e, w) => (.7 + .07 * (e.sk[w] + bonus(e, w))) / (.7 + .07 * e.sk[w]) * (w === 'garden' && rules('garden') ? 1.08 : 1),
    voice: e => (.5 + .1 * (e.sk.sing + bonus(e, 'sing'))) / (.5 + .1 * e.sk.sing) * (rules('song') ? 1.05 : 1),
    hit: e => (5 + .5 * (e.sk.guard + bonus(e, 'guard'))) / (5 + .5 * e.sk.guard),
    dmg: () => rules('war') ? .05 : 0,
    mood(e, add) {
      const p = pride(e); if (p) add('Гордость мастера', p); if (e.call && rankOf(e.sk[e.call]) > 1 && G.elves.some(q => q !== e && q.call === e.call) && !G.elves.some(q => q !== e && q.call === e.call && q.sk[q.call] >= e.sk[e.call])) add('Первый в своём деле', 3);
      const c = chief(); if (!c) return; if (c === e) add('Я глава рощи', 3); else if (G.head.b === 'miser') add('Скупой глава', -1); else if (G.head.b === 'war') add('Глава будит рогом', -1); if (G.head.b === 'giver') add('Щедрый глава', 2);
    },
    obey: (e, o) => o.k === 'vow' ? { k: 'vow', w: o.w, p1: o.p } : null,
    idle: e => { const v = G.elves.find(q => q !== e && q.job && q.job.k === 'vow' && !(q.job.p > 5)); return v && !(e.hr > G.t) ? { k: 'hear', id: v.id, t: 20 } : null; },
    run(e, j, dt, { fin }) {
      if (j.k === 'hear') {
        const q = byId(G.elves, j.id), c = ctr(G.blds[0]), a = e.id * 2.4, n = q && q.ord && q.ord.k === 'vow'; j.t -= dt; if (j.t < 0 || !n || G.foes.length) { e.hr = G.t + DAY * .1; fin(); return true; }
        if (go(e, c.x + Math.cos(a) * 3, c.y + 1.9 + Math.abs(Math.sin(a)) * 1.6, dt, .5)) { e.mv = 0; e.fl = q.x < e.x ? 1 : 0; if (q.job && q.job.p > 5) e.singing = 1; } return true;
      }
      if (j.k !== 'vow') return false; const c = ctr(G.blds[0]), stop = t => { e.ord = null; fin(); if (t) say(t, 'warn', e.x, e.y); };
      if (!WORK[j.w]) { stop(); return true; } if (G.foes.length) { stop(`${e.n} ${gv(e, 'прервал', 'прервала')} клятву: в роще чужие.`); return true; }
      j.w0 = (j.w0 || 0) + dt; if (j.w0 > 60) { stop(`${e.n} не ${gv(e, 'дошёл', 'дошла')} до Сердца. Клятву придётся назначить снова.`); return true; }
      if (j.p > 0 || go(e, c.x, c.y + 1.7, dt, .6)) { e.mv = 0; e.singing = 1; j.p = (j.p || 0) + dt; if (j.p > 9) { if (G.mana < PRICE) stop('Маны на клятву не хватило. Призвание не дано.'); else { stop(); sworn(e, j.w, j.p1); } } } return true;
    },
    jobn: { vow: 'даёт клятву у Сердца', hear: 'слушает клятву' },
    // для экрана основателей, тестов и других модулей
    loveTxt, pth, WAYS, rankOf, bonus, vow, vowNo, duty, depose, election, pride, mainOf, wanted, hand, chief, free: release1, PATH, BENT, DEC,
    ui: {
      elf: elfCard, page,
      elves: () => `<div class="row" style="margin-bottom:8px">${btn('page', 1, `Дела и призвания${G.duty ? `: ${low(DUTY[G.duty.k].n)}` : ''}`, 'go', 0, 'data-pg="1"')}</div>`,
      act(a, v, CTX) {
        if (a === 'vow') { const [i, w, p] = v.split(':'), e = byId(G.elves, +i); if (!e) return 'Эльфа уже нет'; const no = vowNo(e, w, p); if (no) return no; vowSure(e, w, p, CTX); return; }
        if (a === 'way') { const [i, p] = v.split(':'), e = byId(G.elves, +i); if (!e || pth(e) || !WAYS[e.call] || !WAYS[e.call][p]) return; e.pth = p; CTX.toast(`${e.n} теперь ${low(path(e, e.call))}`, 'good'); return; }
        told = ''; if (a === 'duty') { if (v ? G.duty && G.duty.k === v : !G.duty) return; duty(v); return; }
        if (a === 'more' || a === 'less') { const r = hand(v, a === 'more'); told = r[0] === '+' ? r.slice(1) : r; return; }
        if (a === 'chg') { openFor = openFor === +v ? 0 : +v; return; } if (a === 'elf') { CTX.sel = { t: 'elf', id: +v }; CTX.open('sel'); return; }
        if (a === 'free') { const e = byId(G.elves, +v); if (e) CTX.sure('Снять клятву', `${e.n} больше не ${low(path(e, e.call))}.\nПрибавка к навыку пропадёт.\nНастроение: −4 на 3 месяца.\nНовую клятву можно дать через 5 лет после прежней.`, 'Снять', () => { release1(e); CTX.repaint(); }); return; }
        if (a === 'elect') { if (!G.ask && !G.foes.length && !G.head && G.elves.length >= NEED) election('new'); else return 'Сейчас не до выборов'; return; }
        if (a === 'depose') { const no = dropNo(); if (no) return no; const l = fans(), c = chief(); CTX.sure('Сменить главу', `${c.n}: настроение −8 на год, обида на преемника.${l.length ? `\n${names(l)}: настроение −3 на 3 месяца.` : ''}\nВыборы начнутся сразу.`, 'Сменить', () => { const r = depose(); if (r) CTX.toast(r, 'bad'); CTX.repaint(); }); return; }
      }
    }
  };
}
