/* Песни леса: купцы, соседи, перемирия и поручения. Всё состояние в G.tr:
   v доброе отношение по народам, h последняя известная обида, why причины, car обоз {k,st,m[],cx,cy,ex,ey,u,food,wine,stock,off},
   q поручения, tru перемирия, help обещанный союзник, al союзный отряд, dem требование дани, rum последний слух.
   Отношение людей и гоблинов это v минус G.hate: растёт доброе, сначала гаснет обида. */
{
const YR = DAY * 12, cl = (v, a, b) => Math.max(a, Math.min(b, v)), S = () => G.tr;
const FOLK = {
  man: { n: 'люди', r: 'людей', d: 'людям', nm: 'Город Недорубск', hk: 'lumber', wk: 'city', c: '#e0a24a',
    say: ['Считают, что лес у них украли вы.', 'Пишут на вас жалобы.', 'Видят в вас стихию: красиво, но опасно.', 'Уважают вас и пытаются пожать руку.', 'Хвастаются в трактирах знакомством с вами.'] },
  gob: { n: 'гоблины', r: 'гоблинов', d: 'гоблинам', nm: 'Клан Мокрого Мешка', hk: 'goblin', wk: 'clan', c: '#9ab84e',
    say: ['Пугают вами своих детей.', 'Уверены, что вы жадные.', 'Считают рощу своей кладовой.', 'Кивают при встрече и воруют меньше.', 'Зовут вас «длинные свои». Это большая честь.'] },
  dwa: { n: 'гномы', r: 'гномов', d: 'гномам', nm: 'Холд Нижний Счёт', wk: 'hold', c: '#d9694a',
    say: ['Высекли ваши долги на скале.', 'Говорят о вас коротко и сердито.', 'Не понимают, как можно жить в дереве.', 'Признают, что дерево тоже материал.', 'Держат для вас высокую скамью у печи.'] },
  elf: { n: 'эльфы соседней рощи', r: 'соседней рощи', d: 'соседней роще', nm: 'Роща Позднего Света', wk: 'grove', c: '#a765b8',
    say: ['Не хотят произносить ваше имя.', 'Считают вас деревенщиной.', 'Пока приглядываются к вам.', 'Считают вас почти равными себе.', 'Сложили о вас песню.'] }
};
/* гости. want: сколько дают от обычной цены, 0 не берут. have: что привозят, [меньше, больше] партий */
const CAR = {
  dwa: { f: 'dwa', n: 'Гномы', g: 'гномов', d: 'Гномы приехали торговать железом.\nВезут: слитки и знания.\nДороже всего берут вино.', want: { tro: 1.2, wear: .9, jew: 1.2, food: 1.1, wine: 1.5, gear: .9, art: .8, mana: .8 }, have: { bar1: [2, 3], bar3: [0, 1], know: [1, 2] },
    hi: ['К роще пришёл гномий обоз с железом.', 'Гномы стоят у рощи и ждут обмена.'], no: { seeds: 'Под горой не сеют', know: 'Своих книг хватает', bar: 'Своего железа хватает' } },
  man: { f: 'man', n: 'Люди-менялы', g: 'людей-менял', d: 'Люди пришли с тюками товара.\nВезут: еду, семена, слухи, знания.\nДороже всего берут вещи, вино и образы.', want: { tro: .9, wear: 1.2, jew: 1.3, food: .9, wine: 1.3, gear: 1.4, art: 1.3, seeds: .8, bar: .8, know: .7 }, have: { food: [4, 6], seeds: [2, 4], rumor: [1, 1], know: [0, 1] },
    hi: ['К роще пришли люди-менялы.', 'У рощи люди с тюками. Топоров при них нет.'], no: { mana: 'Боятся росинок' } },
  nom: { f: 'gob', n: 'Лесные кочевники', g: 'кочевников', d: 'Кочевники торгуют и с гоблинами.\nВезут: семена, саженцы, еду, слухи.\nДороже всего берут еду.\nТорг с ними улучшает отношение гоблинов.', want: { tro: 1.1, wear: 1.3, jew: .8, food: 1.2, wine: .9, gear: 1, art: .5, bar: .9 }, have: { seeds: [2, 4], sap: [1, 1], rumor: [1, 1], food: [2, 3] },
    hi: ['У рощи встали лесные кочевники.', 'Кочевники пришли меняться.'], no: { mana: 'Боятся снов от росинок', seeds: 'Своих семян хватает', know: 'Знаний им хватает' } },
  elf: { f: 'elf', n: 'Гости из другой рощи', g: 'соседей', d: 'Эльфы другой рощи пришли меняться.\nВезут: саженцы, знания, ману, вино, вещи.\nДороже всего берут образы.', want: { wear: .5, jew: 1, food: .7, wine: .8, gear: .7, art: 1.3, mana: 1, seeds: .6, know: 1 }, have: { sap: [1, 2], know: [2, 3], mana: [2, 4], wine: [2, 4], tgear: [0, 1] },
    hi: ['Пришли эльфы из другой рощи.', 'К роще пришли дальние родичи.'], no: { bar: 'Железо им не нужно' } }
};
/* цена в листьях за партию */
const GOOD = {
  food: { n: 'Еда', l: 10, p: 10 }, wine: { n: 'Вино', l: 5, p: 20 }, mana: { n: 'Мана', l: 10, p: 12 }, seeds: { n: 'Семена', l: 5, p: 10 }, know: { n: 'Знания', l: 10, p: 25 },
  bar1: { n: 'Слиток болотный', l: 1, p: 30 }, bar3: { n: 'Слиток небесный', l: 1, p: 75 }, bar4: { n: 'Слиток, поднятый песней', l: 1, p: 110 }, amber: { n: 'Янтарь', l: 1, p: 14 }, sap: { n: 'Редкий саженец', l: 1, p: 55 }, rumor: { n: 'Слух о набеге', l: 1, p: 12 }
};
const HINT = { wine: 'Хранится в погребе и бочках.', mana: 'Пополнит запас маны.', seeds: 'Для посадок.', know: 'Для изучения древа.', bar1: 'Металл для кузницы.', bar3: 'Металл для кузницы.', sap: 'Мана: +3 в месяц, когда вырастет.', rumor: 'Месяц и сила набега.' };
const gearHint = g => g.k === 'mail' ? `Защита: +${g.q > 1 ? 35 : 25}%.\nПение: −10%.` : g.k === 'blade' ? `Урон: +${g.q > 1 ? 10 : 5}% вблизи.` : g.q > 1 ? 'Урон: +5%.' : 'Урон: без прибавки.';
const FMAX = 60, WMAX = 20, KMAX = 40, BMAX = 1, TMAX = 6, BFOOD = { bar1: 12, bar3: 25, bar4: 35 }, CELL = 60, SAPN = ['Плакса', 'Лунная', 'Молчунья', 'Гордячка', 'Стеклянная', 'Рассветная'], SAPMAX = 4;
const GK = { bow: 'Лук', blade: 'Клинок', mail: 'Кора', flute: 'Флейта', lyre: 'Лира' }, GP = [6, 20, 45, 100], AP = [4, 18, 40, 90];
const TN = ['Чужая Похвала', 'Перевязь Туманов', 'Дар с Намёком', 'Почти Как у Нас', 'Соседская Спесь', 'Вежливая Зависть'], WN2 = ['Позднее Одолжение', 'Чужой Закат', 'Сдержанный Восторг', 'Тёща Луны'];

/* ---------- Отношение ---------- */
const hk = k => FOLK[k].hk;
const relOf = k => { const s = S(); return Math.round(cl(s.v[k] - (hk(k) ? G.hate[hk(k)] : 0), -100, 100)); };
const nameOf = k => S().nm[k] || FOLK[k].nm;
function note1(k, t, v) { const l = S().why[k], m = `${year()}.${month()}`, o = l[0]; if (o && o.t === t && o.m === m) o.v += v; else l.unshift({ t, v, y: year(), m }); if (l.length > 5) l.length = 5; }
function shift(k, d, why) {
  const s = S(); if (!d) return; if (k === 'nom') { k = 'gob'; d /= 2; } const h = hk(k);
  if (!h) s.v[k] = cl(s.v[k] + d, -100, 100);
  else if (d > 0) { const c = Math.min(G.hate[h], d); G.hate[h] -= c; s.v[k] = Math.min(100, s.v[k] + d - c); s.h[h] = G.hate[h]; }
  else { const c = Math.min(s.v[k], -d); s.v[k] -= c; G.hate[h] = Math.min(100, G.hate[h] - d - c); s.h[h] = G.hate[h]; }
  if (why) note1(k, why, d);
}
/* обиду меняют и набеги, и события: замечаем это и записываем причину */
function watch() {
  const s = S(); for (const k of ['man', 'gob']) {
    const h = hk(k), d = G.hate[h] - s.h[h]; if (Math.abs(d) >= .5) note1(k, d > 0 ? G.t < DAY * 1.3 ? 'Обида старше рощи' : d <= 3 && G.st.killed ? 'Их люди не вернулись домой' : 'Наши дела' : d <= -12 ? 'Взяли добычу и подобрели' : month() === 1 ? 'Прошло время' : 'Наши дела', -d);
    if (G.hate[h] > 0 && s.v[k] > 0) { const c = Math.min(G.hate[h], s.v[k]); G.hate[h] -= c; s.v[k] -= c; } s.h[h] = G.hate[h];
  }
}
/* имена городов и рощ из истории мира, если она есть */
function names() {
  const s = S(), W = G.world; if (!W || !W.sites || s.nmW) return;
  try {
    for (const k in FOLK) { const l = W.sites.filter(q => q.k === FOLK[k].wk && !q.dead && q.id !== W.home); let z = null; if (hk(k) && typeof ElfWorld !== 'undefined') { const r = ElfWorld.raider(W, hk(k)); z = r && (typeof r.s === 'object' ? r.s : W.sites.find(q => q.id === r.s)); } if (!z && W.me) l.sort((a, b) => Math.hypot(a.x - W.me.x, a.y - W.me.y) - Math.hypot(b.x - W.me.x, b.y - W.me.y)); z = z || l[0]; if (z && z.nm && z.nm[0]) s.nm[k] = z.nm[0][0].toUpperCase() + z.nm[0].slice(1); } s.nmW = 1;
  } catch (e) { s.nmW = 1; }
}

/* ---------- Обоз ---------- */
const free0 = (x, y) => { const i = ix(x | 0, y | 0); return inb(x | 0, y | 0) && G.gr[i] < 2 && !occ[i] && !WK[i] && !G.crop[i] && !G.tree[i] && !PB[i]; };
function camp(p) {
  const st = MODS.shop.camp(p); if (st) return st;
  const r0 = RG[ix(p.x | 0, p.y | 0)]; for (let q = 0; q < 24; q++) { const c = spot(6, 9 + q * .6), x = c.x | 0, y = c.y | 0; if (!free0(x, y) || !free0(x + 1, y) || !free0(x, y + 1) || RG[ix(x, y)] !== r0) continue; const w = find(p.x | 0, p.y | 0, x, y); if (w.length && w[w.length - 1] === ix(x, y)) return { x: x + .5, y: y + .5 }; }
  const w = find(p.x | 0, p.y | 0, N / 2, N / 2 + 2), i = w[Math.min(w.length - 1, 5)]; return i == null ? { x: p.x, y: p.y } : { x: i % N + .5, y: (i / N | 0) + .5 };
}
function comeNo() { const s = S(); return s.car ? 'Гости уже здесь' : MODS.tbeast.misty() ? 'Туман прячет рощу, гости не найдут дороги' : G.foes.length || G.raidT < 1e11 && G.raidT - G.t < DAY * 1.35 ? 'Близко набег' : cold() ? 'Зимой не ездят' : ''; }
/* ord: номер заказа, с которым идёт обоз (order.js). Это лишний визит, год и очередь народов он не меняет; товара и пределов у него вдвое меньше */
function arrive1(k, ord) {
  const s = S(), c = CAR[k], p = edge(), a = camp(p), st = {}; for (const g in c.have) { const [lo, hi] = c.have[g], n = lo + ri(hi - lo + 1); if (n) st[g] = n; }
  const car = { id: G.nid++, k, st: 'in', m: [], cx: a.x, cy: a.y, ex: p.x, ey: p.y, t: 0, u: 0, food: 0, wine: 0, good: 0, stock: st, off: null };
  if (st.tgear) { const kd = pick(['bow', 'blade', 'mail']); car.tg = { k: kd, q: 1 + (rnd() < .35 ? 1 : 0), n: pick(TN), sp: 'birch' }; } if (st.wine) car.wn = pick(WN2); if (st.sap) car.sp = pick(SAPN);
  for (let i = 0; i < 4; i++) car.m.push({ id: G.nid++, r: i === 2 ? 'pack' : k, x: p.x, y: p.y, sp: 1.5 - i * .06, hx: a.x + [0, 1.3, .9, -1.1][i], hy: a.y + [0, .5, -.9, .9][i], wt: 4 + i * 5, w: i * .7, fl: 0, mv: 0, pc: 0, look: ri(6), hair: ri(5), f: i & 1 });
  s.car = car; if (ord) { car.ord = ord; car.food = FMAX / 2; car.wine = WMAX / 2; car.th = TMAX / 2; for (const g in st) st[g] = Math.ceil(st[g] / 2); return car; } s.cy = year(); s.last = k; car.off = offer1(k); say(pick(c.hi), 'good', a.x, a.y); return car;
}
function part1(why) { const c = S().car; if (!c || c.st === 'out') return; c.st = 'out'; c.t = 0; c.run = why === 'raid' ? 1 : 0; for (const u of c.m) { u.pd = -1; u.pc = 0; } if (why === 'raid') say(`${CAR[c.k].n} бегут от набега.`, 'warn', c.cx, c.cy); else say(`${CAR[c.k].n} ушли. ${c.good || c.od ? 'Обмен состоялся.' : 'Ничего не обменяли.'}`, '', c.cx, c.cy); }
function moveCar(dt) {
  const s = S(), c = s.car; c.t += dt; let n = 0;
  if (G.foes.length && c.st !== 'out') part1('raid');
  for (const u of c.m) {
    u.ox = u.x; u.oy = u.y; u.pc -= dt; u.mv = 0; if (u.w > 0) { u.w -= dt; continue; }
    if (c.st === 'in') { if (Math.hypot(u.x - u.hx, u.y - u.hy) < .5 || go(u, u.hx, u.hy, dt, .4)) n++; }
    else if (c.st === 'stay') { if (u.r === 'pack') continue; u.wt -= dt; if (u.wt < 0) { u.wt = 7 + rnd() * 9; const x = c.cx + rnd() * 5 - 2.5, y = c.cy + rnd() * 4 - 2; if (free0(x, y)) { u.gx = x; u.gy = y; u.gt = 6; } } if (u.gt > 0) { u.gt -= dt; if (go(u, u.gx, u.gy, dt, .3)) u.gt = 0; } }
    else { const q = u.sp; if (c.run) u.sp *= 1.6; const a = go(u, c.ex, c.ey, dt, 1.2); u.sp = q; if (a) u.gone = 1; }
  }
  if (c.st === 'in' && (n === c.m.length || c.t > 70)) { c.st = 'stay'; c.t = 0; c.u = G.t + DAY * (MODS.shop.stall() ? 1.5 : 1); const u = c.m[0]; if (n < c.m.length) { c.cx = u.x; c.cy = u.y; } }
  else if (c.st === 'stay' && G.t > c.u) part1('');
  else if (c.st === 'out') { c.m = c.m.filter(u => !u.gone); if (!c.m.length || c.t > 70) s.car = null; }
}
function choose1() {
  const l = Object.keys(CAR).filter(k => k !== S().last && relOf(CAR[k].f) > -60 && !(k === 'elf' && G.taint > 40)); return l.length ? pick(l) : '';
}

/* ---------- Цены и обмен ---------- */
const wineQ = () => G.bty ? G.bty.wine.reduce((a, w) => a + w.q, 0) : 0;
const chief1 = () => { const h = G.head, e = h && byId(G.elves, h.id); return e ? h : null; };
function terms(k) { const l = [], r = relOf(CAR[k].f), h = chief1(), f = (t, v) => { if (Math.abs(v) >= .005) l.push([t, v]); }; f(`Отношение ${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r)}`, r / 500); f(`Слава ${G.fame | 0}`, Math.min(100, G.fame) / 700); if (MODS.shop.stall()) f('Торговый навес', .1); { const v = MODS.own ? MODS.own.price(k) : 0; if (v) f('Камни обиды', -v); } if (h && h.b === 'miser') f('Глава рощи скуп', .06); if (h && h.b === 'giver') f('Глава рощи щедр', -.03); return { l, m: cl(1 + l.reduce((a, q) => a + q[1], 0), .7, 1.25) }; }
const gearP = g => GP[g.q] * (g.k === 'mail' ? 1.6 : 1) + (g.m ? 25 : 0) + MODS.runef.price(g);
const buyP = (c, key, base) => { const w = CAR[c.k].want[key] || 0; return w ? Math.max(1, Math.floor(base * w * terms(c.k).m)) : 0; };
/* гость всегда продаёт дороже, чем берёт сам: по кругу ничего не выторговать */
const sellP = (c, key, base) => Math.max(Math.ceil(base * 1.3 / terms(c.k).m), buyP(c, key, base) + 1);
const bk = k => k.slice(0, 3) === 'bar' ? 'bar' : k;
/* что роща может дать */
function giveList(c) {
  const l = [], no = CAR[c.k].no, have = { food: G.food - MODS.garden.dry(), wine: wineQ(), mana: G.mana, seeds: G.seeds, know: G.know, amber: G.sh.amber, bar1: (G.bar || {})[1], bar3: (G.bar || {})[3], bar4: (G.bar || {})[4] };
  for (const k in have) { const q = GOOD[k], p = buyP(c, bk(k), q.p * (k === 'wine' ? MODS.winery.price() : 1)), n = Math.floor(Math.min(have[k] || 0, k === 'know' ? KMAX - (c.kn || 0) : 1e9) / q.l + 1e-6); if (p) { if (n || k === 'food') l.push({ k, n: q.n, l: q.l, p, max: n }); } else if (n && no[bk(k)] && !l.some(z => z.no === no[bk(k)])) l.push({ k, n: bk(k) === 'bar' ? 'Слитки' : q.n, no: no[bk(k)] }); }
  for (const g of G.gear || []) if (!g.e && !g.w) { const no = MODS.runef.sellNo(g, c.k); l.push({ k: 'g' + g.id, n: `${GK[g.k]} «${g.n}»${MODS.handy.onStand(g) ? ', с подставки' : ''}${MODS.own && MODS.own.heirloom(g) ? ', родовое: всем −3 на год' : ''}`, l: 1, p: no ? 0 : buyP(c, 'gear', gearP(g)), max: 1, ...no && { no } }); }
  for (const z of MODS.shop.goods()) l.push({ k: z.k, n: z.n, l: 1, p: buyP(c, z.w, z.p), max: z.max });
  for (const a of G.bty ? G.bty.art : []) l.push({ k: 'a' + a.id, n: `Образ «${a.t}»`, l: 1, p: buyP(c, 'art', AP[a.q]), max: 1 }); return l;
}
const sapN = () => G.tree.filter(t => t && t.rare).length;
function takeList(c) {
  const l = []; for (const k in c.stock) { const n = c.stock[k]; if (!n) continue; if (k === 'tgear') { l.push({ k, n: `${GK[c.tg.k]} «${c.tg.n}»`, l: 1, p: sellP(c, 'gear', gearP(c.tg)), max: 1, d: gearHint(c.tg) }); continue; }
    const q = GOOD[k]; let max = n, no = ''; if (k === 'mana') { max = Math.min(n, Math.floor(Math.max(0, manaCap() - G.mana) / 10)); if (!max) no = 'Запас маны полон'; } if (k === 'wine') { max = Math.min(n, Math.floor(MODS.winery.room() / 5)); if (!max) no = MODS.winery.cap() ? 'Для вина нет места' : 'Нужен Корневой погреб или бочка'; }
    if (k === 'sap' && sapN() >= SAPMAX) { max = 0; no = `В роще уже ${SAPMAX} редких дерева. Больше нельзя`; } if (k === 'rumor' && G.raidT > 1e11) { max = 0; no = 'Набег уже здесь'; }
    l.push({ k, n: k === 'wine' ? `Вино «${c.wn}»` : k === 'sap' ? `Саженец «${c.sp}»` : q.n, l: q.l, p: sellP(c, bk(k), q.p * (k === 'wine' ? MODS.winery.price() : 1)), max, no: max ? '' : no, d: HINT[k] || '' }); } return l;
}
/* одежда и трофеи: не больше TMAX за визит */
const isT = k => /^(shirt|cloak|tro|g\d)/.test(k), thAll = (c, g) => (c.th || 0) + Object.keys(g).reduce((a, k) => a + (isT(k) ? g[k] : 0), 0);
const sum = (l, o) => l.reduce((a, q) => a + (o[q.k] || 0) * (q.p || 0), 0);
const lots = (o, k) => o[k] || 0;
/* слиток гостям: не больше одного за визит, и он занимает место в общих 60 еды */
const barAll = (c, g) => (c.bars || 0) + lots(g, 'bar1') + lots(g, 'bar3') + lots(g, 'bar4');
const foodAll = (c, g, t) => c.food + (lots(g, 'food') + lots(t, 'food')) * 10 + Object.keys(BFOOD).reduce((a, k) => a + lots(g, k) * BFOOD[k], 0), wineAll = (c, g, t) => c.wine + (lots(g, 'wine') + lots(t, 'wine')) * 5;
/* проверка сделки по нынешним запасам */
function dealNo(g, t) {
  const c = S().car; if (!c) return 'Гости ушли'; if (c.st !== 'stay') return c.st === 'in' ? 'Гости ещё идут' : 'Гости уже уходят'; if (G.foes.length) return 'Сейчас не до обмена';
  const A = giveList(c), B1 = takeList(c); let any = 0;
  for (const [o, l] of [[g, A], [t, B1]]) for (const k in o) { if (!o[k]) continue; const q = l.find(z => z.k === k), n = o[k]; if (!q || q.no || !(q.p > 0) || n < 0 || n !== Math.floor(n) || n > q.max) return q && q.no ? `${q.n}: ${q.no[0].toLowerCase()}${q.no.slice(1)}` : `${q ? q.n : 'Товар'}: столько уже нет`; any = 1; }
  if (!any) return 'Выберите, что дать и что взять'; if (thAll(c, g) > TMAX) return `За визит гости берут не больше ${TMAX} вещей: одежды, оружия и трофеев`; if (barAll(c, g) > BMAX) return `За визит гости берут не больше ${BMAX} слитка`; if (foodAll(c, g, t) > FMAX) return `За визит меняют не больше ${FMAX} еды${barAll(c, g) ? ', слиток тоже в счёт' : ''}`; if (wineAll(c, g, t) > WMAX) return `За визит меняют не больше ${WMAX} вина`;
  const d = sum(B1, t) - sum(A, g); return d > 0 ? `Не хватает листьев: ${d}` : '';
}
function plantSap(n) {
  let b = -1, bd = 1e9; const c = N / 2; for (let y = 8; y < N - 8; y++) for (let x = 8; x < N - 8; x++) { const i = ix(x, y), d = Math.abs(Math.hypot(x - c, y - c) - 6) + (i * 7 % 13) / 9; if (d < bd && bare(i)) { bd = d; b = i; } } if (b < 0) return false; let q = n, r = 2; const used = G.tree.filter(t => t && t.rare).map(t => t.rare); while (used.includes(q)) q = `${n} ${'I'.repeat(r++)}`; G.tree[b] = { s: 'birch', g: .4, hp: 1, rare: q }; FX.push({ k: 'bloom', x: b % N + .5, y: (b / N | 0) + .5, r: 1, soft: 1 }); return true;
}
/* роща получает; отсюда же идут награды за поручения */
function gain(k, n, c) {
  if (k === 'food') addFood('grain', n); else if (k === 'wine') { const w = G.bty.wine, nm = c && c.wn || pick(WN2), y = year() - 2, o = w.find(q => q.n === nm); if (o) o.q += n; else w.push({ y, n: nm, q: n }); }
  else if (k === 'mana') G.mana = Math.min(Math.max(G.mana, manaCap()), G.mana + n); else if (k === 'seeds') G.seeds = Math.min(Math.max(99, G.seeds), G.seeds + n); else if (k === 'know') G.know += n;
  else if (bk(k) === 'bar') G.bar[k[3]] += n; else if (k === 'sap') { for (let i = 0; i < n; i++) if (!plantSap(c && c.sp || pick(SAPN))) G.seeds += 5; }
  else if (k === 'tgear') { const g = c.tg; let m = g.n; if (G.gear.some(q => q.n === m)) m += ' II'; G.gear.push({ id: G.nid++, k: g.k, q: g.q, n: m, sp: g.sp, by: nameOf('elf'), y: year(), e: 0, m: 0 }); }
  else if (k === 'rumor') { S().rum = { t: G.raidT, w: G.who, c: power().c, at: G.t }; say(`Слух: ${G.who === 'lumber' ? 'люди с топорами' : 'гоблины'} нападут на рощу в ${monN(G.raidT)}-м месяце. Сила около ${power().c.toFixed(1).replace('.', ',')}.`, 'warn'); }
}
function loseWine(n) { const w = G.bty.wine; for (const q of w) { const t = Math.min(q.q, n); q.q -= t; n -= t; } G.bty.wine = w.filter(q => q.q > .5 || q.y === year()); }
function giveArt(id, to) { const b = G.bty, a = b.art.find(q => q.id === id); if (!a) return; b.art = b.art.filter(q => q !== a); if (b.bl && b.bl.a === id) b.bl = null; const e = byId(G.elves, a.by); if (e) e.tr.includes('proud') ? feel(e, `Мой образ отдали за листья`, -3, 3) : feel(e, `Мой образ теперь у ${to}`, 2, 3); jot(`Образ «${a.t}» отдан. Теперь он у ${to}.`); }
function deal(g, t) {
  const no = dealNo(g, t); if (no) return no; const s = S(), c = s.car, A = giveList(c), B1 = takeList(c), over = sum(A, g) - sum(B1, t), val = sum(A, g);
  const f = foodAll(c, g, t), w = wineAll(c, g, t), bs = barAll(c, g), ths = thAll(c, g); if (g.food) takeFood(g.food * 10); if (g.wine) loseWine(g.wine * 5); if (g.mana) G.mana -= g.mana * 10; if (g.seeds) G.seeds -= g.seeds * 5; if (g.know) { G.know -= g.know * 10; c.kn = (c.kn || 0) + g.know * 10; } if (g.amber) G.sh.amber -= g.amber; for (const b of [1, 3, 4]) if (g['bar' + b]) G.bar[b] -= g['bar' + b];
  for (const k in g) if (g[k] && /^[ga]\d/.test(k)) { const id = +k.slice(1); if (k[0] === 'a') giveArt(id, CAR[c.k].g); else { const q = byId(G.gear, id); G.gear = G.gear.filter(z => z !== q); if (MODS.own) MODS.own.sold(q); if ((q.k === 'bow' || q.k === 'blade') && q.q > 0 && (c.k === 'man' || c.k === 'nom')) { const h = hk(CAR[c.k].f); s.arms[h] = Math.min(3, (s.arms[h] || 0) + 1); } } }
  for (const z of MODS.shop.goods()) if (g[z.k]) MODS.shop.sell(z.k, g[z.k]);
  for (const k in t) if (t[k]) { gain(k, t[k] * (GOOD[k] ? GOOD[k].l : 1), c); c.stock[k] -= t[k]; }
  c.food = f; c.wine = w; c.bars = bs; c.th = ths; const gf = Math.min(12 - (c.gf || 0), Math.max(0, over) / 8), up = Math.min(10 - c.good, val / 20) + gf; c.gf = (c.gf || 0) + gf; if (up > 0) { c.good = Math.min(10, c.good + val / 20); shift(c.k, Math.round(up * 10) / 10, over > val * .5 ? 'Щедрые дары' : 'Обмен у рощи'); }
  if (!c.hag) { c.hag = 1; for (const e of G.elves) if (e.tr.includes('proud')) feel(e, 'Мы торговались, как люди', -2, 1.5); } G.st.deals = (G.st.deals || 0) + 1;
  jot(over > val * .5 ? `${CAR[c.k].n} получили подарок. Отношение выросло.` : `${CAR[c.k].n} и роща обменялись товаром.`, c.cx, c.cy); return '';
}

/* ---------- Поручения ---------- */
const tame1 = () => G.animals.filter(a => a.tame).length, spareGear = () => (G.gear || []).filter(g => !g.e && !g.w && g.q > 0 && !MODS.runef.has(g) && !(MODS.own && MODS.own.heirloom(g)) && !MODS.handy.onStand(g)).sort((a, b) => a.q - b.q)[0], spareArt = () => (G.bty ? G.bty.art : []).filter(a => a.q > 0).sort((a, b) => a.q - b.q)[0];
/* w: кто просит, mo: срок в месяцах, ok: можно ли предложить, b: точка отсчёта, f: готово ли, x: провал раньше срока, h: отдать руками */
const QS = {
  feed: { w: ['dwa', 'man', 'nom'], mo: 5, t: 'Передать еду', d: q => `Отдайте ${q.n} еды их семьям.`, n: () => 30 + ri(2) * 10, has: q => G.food, h: q => G.food < q.n ? `Нужно ${q.n} еды` : (takeFood(q.n), ''), bad: 'Обещанную еду не отдали.' },
  hide: { w: ['man', 'elf', 'nom'], mo: 4, t: 'Приютить больного', d: () => 'Их больной 4 месяца живёт у Сердца и ест 4 еды в месяц. Без еды или после проигранного набега он погибнет.', n: () => 1, ok: () => G.food > 60, x: q => q.hu ? 'Больному гостю не хватило еды, и он умер.' : G.rsum && !G.rsum.win && G.rsum.t > q.at ? 'Враги ушли с добычей и забрали больного гостя.' : '', live: 1, bad: '' },
  trees: { w: ['elf', 'nom'], mo: 14, t: 'Вырастить лес', d: q => `Вырастите новые деревья: взрослых должно стать ${q.b + q.n}.`, n: () => 12, b: () => G.nt, has: q => G.nt - q.b, f: q => G.nt >= q.b + q.n, bad: 'Деревьев вовремя не вырастили.' },
  craft: { w: ['elf', 'dwa', 'man'], mo: 14, t: 'Подарить вещь', d: () => 'Отдайте свободную вещь или образ. Кривые не годятся.', n: () => 1, has: () => spareGear() || spareArt() ? 1 : 0, h: q => { const a = spareArt(), g = spareGear(); if (g) { G.gear = G.gear.filter(z => z !== g); return ''; } if (a) { giveArt(a.id, CAR[q.w].g); return ''; } return 'Нет свободной вещи или образа. Кривые не годятся'; }, bad: 'Обещанный подарок не отдали.' },
  clean: { w: ['elf', 'dwa'], mo: 8, t: 'Не копить скверну', d: () => 'За восемь месяцев скверна не должна вырасти больше чем на 1,5.', n: () => 1, b: () => Math.max(1, G.taint), ok: () => G.taint < 40, x: q => G.taint > q.b + 1.5 ? 'Скверна выросла. Обещание нарушено.' : '', live: 1, bad: '' },
  kill: { w: ['dwa', 'man', 'elf'], mo: 14, t: 'Убить врагов', d: q => `Убейте ${q.n} врагов в набегах.`, n: () => 4 + ri(3), b: () => G.st.killed, has: q => G.st.killed - q.b, f: q => G.st.killed >= q.b + q.n, bad: 'Врагов вовремя не перебили.' },
  tame: { w: ['nom', 'elf'], mo: 8, t: 'Приручить зверя', d: () => 'Приручите ещё одного зверя, любого.', n: () => 1, b: tame1, ok: () => tame1() < tameCap() - 1, has: q => Math.max(0, tame1() - q.b), f: q => tame1() > q.b, bad: 'Зверя вовремя не приручили.' },
  capt: { w: ['man', 'nom'], mo: 3, t: 'Вернуть пленника', d: () => 'Отпустите пленника их народа.', n: () => 1, ok: k => G.capt.some(z => !z.n && capOf(z) === CAR[k].f), b: () => 0, x: q => !q.fr && !G.capt.some(z => !z.n && capOf(z) === CAR[q.w].f) ? 'Отпускать больше некого. Обещание сорвано.' : '', f: q => q.fr, bad: 'Пленника вовремя не отпустили.' },
  dues: { w: [], mo: 3, t: 'Обещанная дань', d: q => `Отдайте ${q.n} еды, как обещали.`, n: () => 30, has: () => G.food, h: q => G.food < q.n ? `Нужно ${q.n} еды` : (takeFood(q.n), ''), bad: 'Дань не отдали. За ней скоро придут.' }
};
const capOf = z => z.k === 'lumber' || z.k === 'xbow' ? 'man' : 'gob';
const REW = { dwa: [['bar1', 2], ['bar3', 1], ['know', 25]], man: [['seeds', 15], ['food', 50], ['know', 15]], nom: [['food', 30], ['sap', 1], ['mana', 30]], elf: [['sap', 1], ['know', 30], ['mana', 40]] };
const rwTxt = r => { const [k, n] = r; return k === 'food' ? `${n} еды` : k === 'mana' ? `${n} маны` : k === 'know' ? `${n} знаний` : k === 'seeds' ? `${n} семян` : k === 'sap' ? 'редкий саженец' : k === 'bar1' ? `болотных слитков: ${n}` : `небесных слитков: ${n}`; };
const folk = w => CAR[w] ? CAR[w].f : w;
function offer1(k) { const s = S(), l = Object.keys(QS).filter(q => QS[q].w.includes(k) && !s.q.some(z => z.k === q) && (!QS[q].ok || QS[q].ok(k))); if (!l.length) return null; const q = pick(l), d = QS[q]; return { k: q, w: k, n: d.n(), r: pick(REW[k]) }; }
function takeQ(o) { const s = S(); if (!o) return 'Поручения нет'; if (s.q.length >= 3) return 'Уже три обещания. Больше нельзя'; const d = QS[o.k]; if (d.ok && CAR[o.w] && !d.ok(o.w)) return 'Поручение уже не выполнить'; const q = { id: G.nid++, k: o.k, w: o.w, n: o.n, r: o.r, at: G.t, u: G.t + d.mo * DAY, b: d.b ? d.b() : 0 }; if (o.k === 'hide') { const p = spot(2.6, 4); q.x = p.x; q.y = p.y; q.look = ri(3); } s.q.push(q); say(`Роща дала слово: ${d.t.toLowerCase()}. Срок: до ${monN(q.u)}-го месяца.`, ''); return ''; }
function endQ(q, ok, why) {
  const s = S(), d = QS[q.k], f = folk(q.w); s.q = s.q.filter(z => z !== q);
  if (ok) { if (q.r) gain(q.r[0], q.r[1], { sp: pick(SAPN), wn: pick(WN2) }); shift(f, q.k === 'dues' ? 8 : 12, 'Мы сдержали слово'); G.fame = Math.min(100, G.fame + 2); think('Слово рощи сдержано', 2, 2); G.st.qok = (G.st.qok || 0) + 1; say(`Обещание выполнено: ${d.t.toLowerCase()}. Отношение +${q.k === 'dues' ? 8 : 12}, слава +2.${q.r ? ` Награда: ${rwTxt(q.r)}.` : ''}`, 'good'); }
  else { shift(f, q.k === 'hide' ? -22 : -15, 'Нарушенное обещание'); G.fame = Math.max(0, G.fame - 3); think('Роща нарушила слово', -3, 3); G.st.qbad = (G.st.qbad || 0) + 1; say(`${why || d.bad} Отношение −${q.k === 'hide' ? 22 : 15}, слава −3.`, 'bad'); if (q.k === 'dues') soon(f); }
}
function tickQ() { for (const q of S().q.slice()) { const d = QS[q.k], x = d.x && d.x(q); if (x) endQ(q, 0, x); else if (d.f && d.f(q)) endQ(q, 1); else if (G.t > q.u) endQ(q, d.live ? 1 : 0); } }
function handQ(id) { const q = byId(S().q, id); if (!q || !QS[q.k].h) return 'Поручения уже нет'; const no = QS[q.k].h(q); if (no) return no; endQ(q, 1); return ''; }

/* ---------- Договоры ---------- */
const soon = f => { if (hk(f) && !G.foes.length && G.raidT < 1e11) { G.raidT = Math.min(G.raidT, G.t + DAY * 2); G.who = hk(f); G.warned = 0; G.notch = 0; } };
const giftNo = f => { const s = S(); return G.t < (s.gift[f] || 0) ? `Следующий дар через ${Math.ceil((s.gift[f] - G.t) / DAY)} мес` : G.food < 20 ? 'Нужно 20 еды' : ''; };
function gift(f) { const no = giftNo(f); if (no) return no; takeFood(20); S().gift[f] = G.t + DAY * 6; shift(f, 8, 'Дар рощи'); say(`Роща отправила ${FOLK[f].d} 20 еды в дар. Отношение +8.`, ''); return ''; }
const truceP = f => cl(35 + Math.round(-relOf(f) / 4 / 5) * 5, 30, 60);
const truceNo = f => { const s = S(); return s.tru[f] ? 'Перемирие уже есть' : G.t < (s.truT[f] || 0) ? `Новое можно через ${Math.ceil((s.truT[f] - G.t) / DAY)} мес` : relOf(f) < -70 ? 'Нас не станут слушать. Начните с даров' : G.foes.length ? 'Поздно: враг уже здесь' : G.food < truceP(f) ? `Нужно ${truceP(f)} еды` : ''; };
function truce(f) { const no = truceNo(f); if (no) return no; takeFood(truceP(f)); const s = S(); s.tru[f] = G.t + YR * 2; s.truT[f] = G.t + YR * 3; shift(f, 4, 'Перемирие'); for (const e of G.elves) if (e.tr.includes('proud')) feel(e, 'Мы заплатили за тишину', -3, 3); say(`Перемирие: ${FOLK[f].n} пропустят один набег. Срок: 2 года.`, 'good'); keepTruce(); return ''; }
/* следующий набег этого народа отменяется, и перемирие кончается */
function keepTruce() {
  const s = S(); for (const f in s.tru) { if (G.t > s.tru[f]) { delete s.tru[f]; say(`Срок перемирия вышел. ${FOLK[f].n[0].toUpperCase() + FOLK[f].n.slice(1)} снова могут напасть.`, 'warn'); continue; }
    if (G.who !== hk(f) || G.foes.length || G.raidT > 1e11 || G.t < G.raidT - DAY * 3.05 || G.raidT > s.tru[f]) continue; delete s.tru[f]; G.st.truce = (G.st.truce || 0) + 1; nextRaid(); say(f === 'man' ? 'Люди вспомнили о перемирии и повернули назад. Перемирие кончилось.' : 'Гоблины вспомнили о перемирии и не напали. Перемирие кончилось.', 'good'); }
}
const helpNo = f => { const s = S(); return s.help ? 'Подмогу уже обещали' : G.t < s.helpT ? `Просить снова можно через ${Math.ceil((s.helpT - G.t) / DAY)} мес` : relOf(f) < 30 ? 'Нужно отношение +30' : G.foes.length ? 'Гонец не проскочит' : ''; };
function help(f) { const no = helpNo(f); if (no) return no; const s = S(); s.help = { f, u: G.t + YR * 1.5 }; s.helpT = G.t + YR * 2; shift(f, -15, 'Просили о помощи'); say(f === 'dwa' ? 'Гномы придут на помощь в следующий набег.' : 'Соседняя роща пришлёт лучников в следующий набег.', 'good'); return ''; }
function rally1() {
  const s = S(), f = s.help.f, p = edge(), n = 3 + (relOf(f) > 50 ? 1 : 0); s.help = null; for (let i = 0; i < n; i++) s.al.push({ id: G.nid++, r: f, x: p.x, y: p.y, w: 1 + i * .8, sp: f === 'dwa' ? 1.5 : 2, hp: 130, cd: 0, pc: 0, mv: 0, fl: 0, t: 0, ex: p.x, ey: p.y, look: ri(6), hair: ri(5), f: i & 1 });
  G.st.allies = (G.st.allies || 0) + 1; say(f === 'dwa' ? `Гномы пришли на помощь: ${n}.` : `Лучники соседней рощи пришли на помощь: ${n}.`, 'good', p.x, p.y);
}
function moveAl(dt) {
  const s = S(); for (const u of s.al.slice()) {
    u.ox = u.x; u.oy = u.y; u.pc -= dt; u.cd -= dt; u.mv = 0; if (u.sw > 0) u.sw -= dt; if (u.w > 0) { u.w -= dt; continue; } u.t += dt; if (u.hp <= 0 && !u.out) { u.out = 1; u.t = 0; FX.push({ k: 'puff', x: u.x, y: u.y }); jot('Союзник ранен и уходит домой.', u.x, u.y); }
    if (!u.out && (!G.foes.length || u.t > DAY * 2.6)) { u.out = 1; u.t = 0; }
    if (u.out) { if (go(u, u.ex, u.ey, dt, 1.2) || u.t > 70) { s.al = s.al.filter(q => q !== u); if (!s.al.length) say('Союзники ушли домой.', ''); } continue; }
    let f = null, d = 1e9; for (const q of G.foes) { const l = hyp(u, q); if (l < d) { d = l; f = q; } } if (!f) continue; const rg = u.r === 'elf' ? 6 : 1.25;
    if (d > rg) go(u, f.x, f.y, dt, rg * .8); else if (u.cd <= 0) { u.cd = 1.3; u.sw = .25; u.fl = f.x < u.x ? 1 : 0; if (u.r === 'elf') FX.push({ k: 'arrow', x: u.x, y: u.y - .5, X: f.x, Y: f.y - .4 }); hurtFoe(f, u.r === 'elf' ? 9 : 13); }
  }
}
const demN = () => Math.round(cl(25 + G.food * .05, 25, 60) / 5) * 5;
function demand(f) { S().dem = { f, n: demN() }; S().demT = G.t + YR * 2; G.ask = 'trdues'; FX.push({ k: 'ask' }); }
const dm = () => S().dem || { f: 'man', n: 30 };
ASK.trdues = { x: 1, get t() { return G && G.tr && dm().f === 'gob' ? 'Гоблин с большим мешком' : 'Сборщик с печатью'; }, d: () => dm().f === 'gob' ? `Гоблины требуют дань: ${dm().n} еды. Гоблин с пустым мешком ждёт у опушки.` : `Люди требуют за пользование лесом ${dm().n} еды. Сборщик ждёт ответа.`,
  o: [['Отдать еду<small>отношение +14, настроение −4 на 3 месяца, слава −2, их набег позже на 3 месяца</small>', () => { const d = dm(); S().dem = null; takeFood(d.n); shift(d.f, 14, 'Получили дань'); if (hk(d.f) === G.who && G.raidT < 1e11) G.raidT += DAY * 3; think('Мы платим чужакам', -4, 3); G.fame = Math.max(0, G.fame - 2); say(`Дань отдана: ${d.n} еды. Отношение +14.`, 'bad'); }, () => G.food < dm().n ? `Нужно ${dm().n} еды` : ''],
    ['Обещать дань<small>еду отдать за 3 месяца, до тех пор они не нападут; обманем: отношение −15, слава −3 и набег</small>', () => { const d = dm(); S().dem = null; S().q.push({ id: G.nid++, k: 'dues', w: d.f, n: d.n, r: null, at: G.t, u: G.t + DAY * 3, b: 0 }); if (hk(d.f) === G.who && G.raidT < 1e11) G.raidT = Math.max(G.raidT, G.t + DAY * 3.4); say(`Роща пообещала ${d.n} еды за 3 месяца. Отдать можно в меню «Мир», «Гости и соседи».`, 'warn'); }],
    ['Отказать<small>отношение −8, настроение +3 на 3 месяца; в 4 случаях из 10 набег придёт в ближайшие 2 месяца</small>', () => { const d = dm(); S().dem = null; shift(d.f, -8, 'Отказали в дани'); think('Мы не платим за свой лес', 3, 3); if (rnd() < .4) { soon(d.f); say('Сборщик ушёл злой. Скоро они придут с набегом.', 'warn'); } else say('Сборщик ушёл ни с чем.', ''); }],
    ['Вручить счёт за вырубку<small>отношение −14, слава +3, настроение +5 на 3 месяца</small>', () => { const d = dm(); S().dem = null; shift(d.f, -14, 'Насмешка вместо дани'); G.fame = Math.min(100, G.fame + 3); think('Счёт за вырубку был безупречен', 5, 3); say('Сборщику вручили встречный счёт за вырубку. Он ушёл без еды.', ''); }]] };

/* отпущенный пленник: повод записать причину и выполнить поручение */
const free1 = freeCapt; freeCapt = id => {
  const z = byId(G.capt, id), r = free1(id); if (z && !z.n && G.tr && !G.capt.includes(z)) { const f = capOf(z), s = S(); s.h[hk(f)] = G.hate[hk(f)]; s.v[f] = Math.min(100, s.v[f] + 4); note1(f, 'Отпустили пленника', 10); const q = s.q.find(q => q.k === 'capt' && folk(q.w) === f); if (q) q.fr = 1; } return r;
};

/* ---------- Экран ---------- */
const U = { tab: '', g: {}, t: {}, id: 0, told: '', bad: 0 };
const btn = (a, v, t, c, no, x) => `<button data-m="trade" data-a="${a}" data-v="${v}" class="${c || ''}" ${no ? 'disabled' : ''} ${x || ''}>${t}</button>`;
const sg = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v))}`;
const leaf = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'лист' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'листа' : 'листьев'}`;
const moN = n => { const v = Math.max(1, Math.ceil(n)); return `${v} мес`; };
function fresh1() { const c = S().car, id = c ? c.id : 0; if (U.id !== id) { U.id = id; U.g = {}; U.t = {}; U.told = ''; } }
function col(c, side) {
  const o = U[side], l = side === 'g' ? giveList(c).filter(q => q.p) : takeList(c); return l.map(q => {
    if (q.no) return `<div class="card flat" style="opacity:.65;padding:8px"><b>${q.n}</b><small>${q.no}</small></div>`; const n = o[q.k] || 0, full = q.k === 'food' && foodAll(c, U.g, U.t) >= FMAX || q.k === 'wine' && wineAll(c, U.g, U.t) >= WMAX || side === 'g' && isT(q.k) && thAll(c, U.g) >= TMAX || side === 'g' && BFOOD[q.k] && (barAll(c, U.g) >= BMAX || foodAll(c, U.g, U.t) + BFOOD[q.k] > FMAX);
    return `<div class="card flat" style="padding:8px;${n ? 'box-shadow:inset 0 0 0 2px var(--gold)' : ''}"><b style="line-height:1.15">${q.n}</b>${q.d ? `<small>${q.d}</small>` : ''}<span class="m">${leaf(q.p)}${q.l > 1 ? ` за ${q.l}` : ''}</span><small>${side === 'g' ? 'У нас' : 'У них'} ${q.max * q.l}${full ? ', предел визита' : ''}</small><div class="row" style="flex-wrap:nowrap;gap:4px;align-items:center;margin:2px 0 0">${btn(side + '-', q.k, '−', '', !n, `aria-label="Меньше: ${q.n.replace(/"/g, '')}" style="padding:0"`)}<b style="min-width:30px;text-align:center">${n * q.l}</b>${btn(side + '+', q.k, '+', '', n >= q.max || full, `aria-label="Больше: ${q.n.replace(/"/g, '')}" style="padding:0"`)}</div></div>`;
  }).join('') || '<small>Нечего.</small>';
}
const terms2 = k => `Выполним: отношение +${k === 'dues' ? 8 : 12}, слава +2, настроение +2 на 2 месяца. Нарушим: отношение −${k === 'hide' ? 22 : 15}, слава −3, настроение −3 на 3 месяца${k === 'dues' ? ', набег' : ''}.`;
const qCard = q => { const d = QS[q.k], has = d.has && Math.min(q.n, Math.floor(d.has(q))); return `<div class="card flat"><h3>${d.t}</h3><small>${CAR[q.w] ? CAR[q.w].n : FOLK[q.w].n[0].toUpperCase() + FOLK[q.w].n.slice(1)} просят. ${d.d(q)}</small><span class="m">Осталось ${moN((q.u - G.t) / DAY)}${has != null ? `. Есть ${has} из ${q.n}` : ''}</span><small>${q.r ? `Награда: ${rwTxt(q.r)}. ` : ''}${terms2(q.k)}</small>${d.h ? `<div class="row">${btn('hand', q.id, 'Отдать', 'go', has < q.n)}</div>` : ''}</div>`; };
function guests() {
  const s = S(), c = s.car; fresh1(); let h = '';
  if (!c) h += `<div class="card flat"><h3>Гостей нет</h3><small>${year() < 2 ? 'В первый год гости не приезжают.' : s.cy === year() ? 'В этом году гости уже были. Ждите следующего года.' : 'Обоз приходит примерно раз в год, с весны до осени. Зимой и перед набегом не ездят.'}</small></div>` + MODS.lore.ui.guests();
  else {
    const q = CAR[c.k], T1 = terms(c.k); h += MODS.order.ui.here(c) + `<div class="card flat"><h3>${q.n}</h3>${c.st === 'stay' ? '' : `<small>${q.d}</small>`}<span class="m">${c.st === 'in' ? 'Идут к роще' : c.st === 'out' ? 'Уходят' : `Уйдут через ${daysOf(Math.max(1, c.u - G.t))}`}</span><small>${T1.l.length ? `Цены для вас: ${T1.l.map(z => `${z[0].toLowerCase()}: ${z[1] > 0 ? '+' : '−'}${Math.max(1, Math.abs(Math.round(z[1] * 100)))}%`).join(', ')}.` : 'Цены обычные. Отношение и слава сделают их выгоднее.'}</small></div>`;
    if (c.st === 'stay') {
      const A = sum(giveList(c), U.g), B1 = sum(takeList(c), U.t), no = dealNo(U.g, U.t), only = A && !B1;
      h += `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:start"><div><h3 class="rh" style="margin-top:4px">Дать</h3>${col(c, 'g')}</div><div><h3 class="rh" style="margin-top:4px">Взять</h3>${col(c, 't')}</div></div>
<div class="deal" style="position:sticky;bottom:-16px;background:var(--p);padding:8px 0 16px"><div class="th"><b>Даём ${A}</b><b>Берём ${B1}</b></div><div class="row">${btn('clear', '', 'Убрать всё', '', !A && !B1)}${btn('deal', '', `${only ? 'Подарить' : 'Обменять'}<small>даём ${A}, берём ${B1}</small>`, 'go', no)}</div><small style="display:block;margin:6px 4px 0;color:var(--dim)">${no || (A > B1 ? `Лишнее, ${leaf(A - B1)}, пойдёт в подарок.` : 'Цена сошлась.')}</small></div><details><summary>Пределы и правила обмена</summary><small style="color:var(--dim)">Цены считаются в листьях. ${c.ord || c.od ? 'Обоз везёт заказ, поэтому половина обычных пределов уже занята. ' : ''}За визит меняют не больше ${FMAX} еды (уже ${c.food}) и ${WMAX} вина (уже ${c.wine}). Знаний берут не больше ${KMAX} (уже ${c.kn || 0}). Одежды и трофеев берут не больше ${TMAX}. Гости берут не больше ${BMAX} слитка (уже ${c.bars || 0}). В счёт еды: болотный ${BFOOD.bar1}, небесный ${BFOOD.bar3}, поднятый песней ${BFOOD.bar4}. Отношение: +1 за каждые 20 листьев обмена, до +10 за визит; +1 за каждые 8 листьев подарка, до +12 за визит. Первый обмен за визит: у гордецов настроение −2 на 1,5 месяца. Лук или клинок, проданный людям или кочевникам, вернётся в набеге: здоровье врага +25%.${(l => l.length ? ` Не берут: ${l.map(z => z.n.toLowerCase()).join(', ')}. ${l[0].no ? l[0].no + '.' : ''}` : '')(giveList(c).filter(z => !z.p))}</small></details>`;
      if (c.off) { const d = QS[c.off.k], o = { ...c.off, b: d.b ? d.b() : 0 }; h += `<h3 class="rh">Просьба гостей</h3><div class="card flat"><h3>${d.t}</h3><small>${d.d(o)}</small><span class="m">Срок ${d.mo} мес. Награда: ${rwTxt(c.off.r)}</span><small>${terms2(c.off.k)}</small><div class="row">${btn('quest', '', 'Дать слово', 'go', s.q.length >= 3)}${btn('noquest', '', 'Отказать')}</div>${s.q.length >= 3 ? '<small>Уже три обещания. Больше нельзя.</small>' : ''}</div>`; }
    }
  }
  if (c) h += MODS.lore.ui.guests(); if (s.q.length) h += `<h3 class="rh">Обещания рощи</h3>${s.q.map(qCard).join('')}`; return h + MODS.order.ui.open();
}
function near1() {
  names(); const s = S(), lv = r => r <= -60 ? 0 : r <= -20 ? 1 : r < 20 ? 2 : r < 60 ? 3 : 4; let h = '';
  if (s.rum && s.rum.t > G.t && s.rum.t < 1e11) h += `<div class="card flat"><h3>Последний слух</h3><small>${s.rum.w === 'lumber' ? 'Люди с топорами' : 'Гоблины'} собирались напасть в ${monN(s.rum.t)}-м месяце, сила около ${s.rum.c.toFixed(1).replace('.', ',')}. Слышали ${moN((G.t - s.rum.at) / DAY)} назад.</small></div>`;
  h += `<details><summary>Что даёт отношение</summary><p>Чем оно выше, тем выгоднее обмен.\n+30 и выше: у гномов и эльфов можно просить помощи.\n−15 и ниже: люди и гоблины могут потребовать дань.\n−60 и ниже: обоз не приедет.\nНиже −70: перемирия не дадут.\nДоброе отношение: −10% в год.\nСкверна выше 30: отношение эльфов −2 в месяц.\nСкверна выше 40: обоз эльфов не приедет.</p></details>`;
  for (const f in FOLK) {
    const F = FOLK[f], r = relOf(f), w = s.why[f], g = giftNo(f), al = !hk(f), n = al ? helpNo(f) : truceNo(f);
    h += `<div class="card flat"><h3>${nameOf(f)}</h3><small>${F.n[0].toUpperCase() + F.n.slice(1)}. ${F.say[lv(r)]}</small><div class="bar" style="margin:4px 0"><span>Отношение</span><div style="position:relative"><i style="position:absolute;left:${r < 0 ? 50 + r / 2 : 50}%;width:${Math.abs(r) / 2}%;background:${r < 0 ? 'var(--bad)' : 'var(--ok)'}"></i><i style="position:absolute;left:50%;width:2px;background:var(--dim)"></i></div><b class="${r < 0 ? 'mi' : 'pl'}">${sg(r)}</b></div>${w.length ? '<small>Последние дела. Старые тоже учтены:</small>' : ''}${w.slice(0, 3).map(q => `<div class="th" style="font-size:15px;padding:0"><span>${q.t}, год ${q.y}</span><b class="${q.v < 0 ? 'mi' : 'pl'}">${sg(q.v) === '0' ? '0' : sg(q.v)}</b></div>`).join('') || '<small>Пока им нечего вспомнить.</small>'}${s.tru[f] ? `<span class="m">Перемирие: пропустят один набег, срок ещё ${moN((s.tru[f] - G.t) / DAY)}</span>` : ''}${s.help && s.help.f === f ? '<span class="m">Придут на помощь в следующий набег</span>' : ''}
<div class="row">${btn('gift', f, `Дар: 20 еды<small>${g || 'отношение +8, раз в 6 месяцев'}</small>`, '', g)}${al ? btn('help', f, `Просить помощи<small>${n || 'отношение −15, придут в следующий набег'}</small>`, '', n) : btn('truce', f, `Перемирие: ${truceP(f)} еды<small>${n || 'отменит один набег в течение 2 лет, отношение +4'}</small>`, '', n)}</div>${MODS.lore.ui.gift(f)}</div>`;
  } return h;
}
function page() { const t = U.tab || 'car', s = S(), n = s.q.length; return ['Гости и соседи', `<div class="row" style="margin-bottom:8px">${btn('tab', 'car', `Гости${n ? `, обещаний ${n}` : ''}`, t === 'car' ? 'sel' : '')}${s.car && s.car.st === 'stay' || s.ord.length ? btn('tab', 'ord', 'Заказать', t === 'ord' ? 'sel' : '') : ''}${btn('tab', 'near', 'Соседи', t === 'near' ? 'sel' : '')}</div>${U.told ? `<div class="card flat" role="status" style="background:${U.bad ? '#8f2438' : '#2c5a49'}">${U.told}</div>` : ''}${t === 'near' ? near1() : t === 'ord' ? (s.car && s.car.st === 'stay' ? MODS.order.ui.shop(s.car) : '<p>Новый заказ берут, когда гости стоят у рощи.</p>') + MODS.order.ui.open() : guests()}`]; }
const tell = (r, ok) => { U.told = r || ok; U.bad = r ? 1 : 0; };
const line = () => { const s = S(), c = s.car; return c ? c.st === 'stay' ? `${CAR[c.k].n} у рощи, уйдут через ${daysOf(Math.max(1, c.u - G.t))}` : `${CAR[c.k].n} ${c.st === 'in' ? 'идут к роще' : 'уходят'}` : s.q.length ? `Обещаний рощи: ${s.q.length}` : MODS.order.line() || 'Гостей сейчас нет'; };

/* ---------- Рисунок ---------- */
const tSpr = (k, fr) => spr(`tr${k}${fr}`, 40, 46, c => {
  const x = 20, y = 42, s = fr === 1 ? 2.4 : fr === 2 ? -2.4 : 0, dwarf = k === 'dwa', h = dwarf ? 5 : 0; shade(c, x, y, dwarf ? 9.5 : 8.5, 3);
  pth(c, `M${x - 3} ${y - 8}L${x - 3 + s} ${y - 1}M${x + 3} ${y - 8}L${x + 3 - s} ${y - 1}`, 0, dwarf ? '#3a2b3a' : '#4a3040', dwarf ? 5 : 4);
  if (k === 'nom') { // кочевник: латаный плащ, капюшон, посох с перьями
    pth(c, `M${x + 11} ${y - 1}L${x + 12} ${y - 34}`, 0, '#7a4a2c', 2.4); pth(c, `M${x + 12} ${y - 34}q7 -2 6 -9q-6 2 -6 9ZM${x + 12} ${y - 33}q-5 -3 -4 -8q5 3 4 8Z`, '#7fc7b4');
    pth(c, `M${x} ${y - 25}Q${x - 11} ${y - 17} ${x - 9} ${y - 3}Q${x} ${y} ${x + 9} ${y - 3}Q${x + 11} ${y - 17} ${x} ${y - 25}Z`, '#3f6f66'); pth(c, `M${x - 8} ${y - 12}l7 -2l1 6l-7 2ZM${x + 3} ${y - 17}l5 1l-1 5l-5 -1Z`, '#d9925a'); pth(c, `M${x - 1} ${y - 9}l5 1l-1 5l-5 -1Z`, '#c9b36a');
    el(c, x, y - 28, 7.4, 7.6, '#2f5650'); pth(c, `M${x - 6} ${y - 31}Q${x - 2} ${y - 42} ${x - 9} ${y - 40}Q${x - 9} ${y - 32} ${x - 6} ${y - 27}Z`, '#2f5650'); el(c, x + 1.6, y - 27, 4.8, 5.2, '#d8a67c'); pth(c, `M${x - 3} ${y - 24.5}Q${x + 2} ${y - 20} ${x + 6} ${y - 24.5}Q${x + 2} ${y - 22.5} ${x - 3} ${y - 24.5}Z`, '#e8dcc4');
  } else {
    if (dwarf) { pth(c, `M${x - 17} ${y - 22}h12v14h-12Z`, '#7a5136'); pth(c, `M${x - 17} ${y - 18}h12M${x - 17} ${y - 12}h12`, 0, '#c9a24f', 1.6); } else { el(c, x - 9, y - 17, 6.5, 8.5, '#8a5a3c'); pth(c, `M${x - 15} ${y - 18}h12`, 0, '#e6c06a', 1.6); el(c, x - 9, y - 27, 7, 2.8, '#d86b6b'); }
    pth(c, `M${x - 8.5} ${y - 5}Q${x - 11} ${y - 19 + h} ${x} ${y - 22 + h}Q${x + 11} ${y - 19 + h} ${x + 8.5} ${y - 5}Q${x} ${y - 2} ${x - 8.5} ${y - 5}Z`, dwarf ? '#b0452f' : '#3e7f8c'); pth(c, `M${x - 8.6} ${y - 9}h17.2`, 0, '#f0c75a', 2.2);
    if (!dwarf) pth(c, `M${x} ${y - 20}V${y - 5}`, 0, '#f0c75a', 1.4); const hy = y - 26 + h; el(c, x, hy, 6.6, 6.2, '#f0c3a0');
    if (dwarf) { pth(c, `M${x - 7} ${hy}Q${x - 8} ${hy + 14} ${x + 1} ${hy + 16}Q${x + 9} ${hy + 13} ${x + 7} ${hy}Q${x + 1} ${hy + 5} ${x - 7} ${hy}Z`, '#e0862f'); pth(c, `M${x - 2} ${hy + 6}v7M${x + 3} ${hy + 6}v7`, 0, '#b8621d', 1.2); pth(c, `M${x - 7.5} ${hy - 1.5}Q${x - 6} ${hy - 11} ${x} ${hy - 11}Q${x + 6} ${hy - 11} ${x + 7.5} ${hy - 1.5}Z`, '#a9afbd'); pth(c, `M${x - 7.5} ${hy - 2}h15M${x} ${hy - 11}v9`, 0, '#f0c75a', 1.8); el(c, x + 1.6, hy + 2, 2.2, 1.7, '#e39c80'); }
    else { pth(c, `M${x + 1} ${hy + 3}q3 1.6 5 -.6M${x + 1} ${hy + 3}q-3 1.6 -5 -.6`, 0, '#5a3322', 2); pth(c, `M${x - 13} ${hy - 3}Q${x} ${hy - 7} ${x + 13} ${hy - 3}Q${x} ${hy + .5} ${x - 13} ${hy - 3}Z`, '#6a3d6b'); pth(c, `M${x - 6.5} ${hy - 4}Q${x - 5} ${hy - 13} ${x + 2} ${hy - 11}Q${x + 7} ${hy - 11} ${x + 6.5} ${hy - 4}Z`, '#814d82'); pth(c, `M${x + 5} ${hy - 6}q7 -3 8 -9q-8 1 -9 6Z`, '#ffd45c'); }
  }
  const ey = k === 'nom' ? y - 27.5 : y - 26 + h; el(c, x + .4, ey, 1, 1.3, '#33222a'); el(c, x + 4.2, ey, 1, 1.3, '#33222a');
});
/* вьючный зверь у каждого народа свой */
const packSpr = (k, fr) => spr(`trp${k}${fr}`, 60, 54, c => {
  const y = 50, s = fr === 1 ? 2.6 : fr === 2 ? -2.6 : 0, P = { dwa: ['#8d8794', '#6d6776'], man: ['#a98563', '#84644a'], nom: ['#6d5a4a', '#514136'], elf: ['#e9dfd0', '#c4b3ae'] }[k]; shade(c, 28, y, 19, 4.5);
  pth(c, `M17 ${y - 14}L${17 + s} ${y - 1}M22 ${y - 14}L${22 - s} ${y - 1}M36 ${y - 14}L${36 + s} ${y - 1}M41 ${y - 14}L${41 - s} ${y - 1}`, 0, P[1], 4); el(c, 29, y - 18, 17, 8.5, P[0]); pth(c, `M41 ${y - 20}L50 ${y - 33}`, 0, P[0], 8); el(c, 51, y - 34, 6.4, 4.8, P[0], .35); el(c, 52, y - 35, 1, 1.2, '#33222a'); pth(c, `M13 ${y - 20}q-5 3 -4 9`, 0, P[1], 2.6);
  if (k === 'man') pth(c, `M47 ${y - 38}l-3 -8l5 5ZM51 ${y - 39}l1 -8l3 7Z`, P[1]); else if (k === 'dwa') { pth(c, `M47 ${y - 38}q-7 -6 -11 0M50 ${y - 39}q-3 -8 -9 -6`, 0, '#e6d3a8', 3); pth(c, `M55 ${y - 31}l-1 7l-3 -6Z`, '#d8d2dc'); } else pth(c, `M48 ${y - 38}q-6 -4 -6 -11M45 ${y - 42}l-5 -1M51 ${y - 39}q2 -5 -1 -12M51 ${y - 45}l5 -3`, 0, k === 'elf' ? '#ffe9a8' : '#c9a57a', 2.2);
  const q = { dwa: ['#7a5136', '#c9a24f', '#cfd3de'], man: ['#c2543f', '#f0c75a', '#e8dcc4'], nom: ['#3f6f66', '#d9925a', '#c9b36a'], elf: ['#7a3f8f', '#ffe28a', '#a9e0a0'] }[k]; pth(c, `M17 ${y - 25}h23l2 12h-27Z`, q[0]); pth(c, `M17 ${y - 20}h24`, 0, q[1], 1.8); el(c, 23, y - 29, 7, 5.5, q[2]); el(c, 34, y - 29, 6.5, 6, q[1]); pth(c, `M23 ${y - 34}v10M34 ${y - 35}v11`, 0, 'rgba(46,26,56,.35)', 1.4);
});
const show = (c, V, u, p, ax, ay) => { const [x, y] = V.lerp(u); if (x < V.x0 - 1 || x > V.x1 + 1 || y < V.y0 - 1 || y > V.y1 + 2) return; V.L.push([y, () => { c.save(); c.translate(x * T, y * T - (u.mv ? Math.abs(Math.sin(V.time * 11 + u.id)) * 1.6 : 0)); if (u.fl) c.scale(-1, 1); if (u.sw > 0) c.rotate(.22); if (u.lie) c.rotate(-.35); c.drawImage(p, -ax, -ay, p.w, p.h); c.restore(); }]); };
const fr1 = (u, V) => u.mv ? 1 + Math.floor(V.time * 7 + u.id) % 2 : 0;
const pic2 = (u, k, V) => u.r === 'pack' ? [packSpr(k, fr1(u, V)), 28, 50] : u.r === 'elf' ? [elfSpr(u, fr1(u, V)), 15, 37] : [tSpr(u.r, fr1(u, V)), 20, 42];

MODS.trade = {
  draw: (c, V, u, k) => show(c, V, u, ...pic2(u, k, V)),
  jobn: { trsee: 'разглядывает гостей' },
  init(g) {
    const s = g.tr ??= {}; s.v ??= { man: 0, gob: 0, dwa: 5, elf: 10 }; s.h ??= { lumber: g.hate.lumber, goblin: g.hate.goblin }; s.why ??= {}; for (const k in FOLK) { s.v[k] ??= 0; s.why[k] ??= []; } s.nm ??= {}; s.car ??= null; s.cy ??= 1; s.last ??= ''; s.q ??= []; s.tru ??= {}; s.truT ??= {}; s.gift ??= {}; s.help ??= null; s.helpT ??= 0; s.al ??= []; s.dem ??= null; s.demT ??= 0; s.rum ??= null; s.arms ??= {}; s.rn ??= g.st.raids;
    U.id = -1; U.tab = '';
  },
  month(m) {
    const s = S(), y = year(); names(); if (m === 1) for (const k of ['dwa', 'elf', 'man', 'gob']) s.v[k] = Math.round(s.v[k] * 90) / 100;
    if (G.taint > 30) shift('elf', -2, 'Скверна в роще');
    for (const q of s.q) if (q.k === 'hide' && G.t - q.at > DAY * .3 && takeFood(4) < 3.5) q.hu = 1;
    for (const t of G.tree) if (t && t.rare && t.g >= 1 && !t.f) G.mana = Math.max(G.mana, Math.min(manaCap(), G.mana + 3));
    if (s.help && G.t > s.help.u) { s.help = null; say('Набега не было, и обещание помощи кончилось.', ''); }
    if (y > 1 && s.cy < y && m > 2 && !MODS.ring.on('mist') && !comeNo() && !G.ask && rnd() < (m > 6 ? .6 : .35)) { const k = choose1(); if (k) arrive1(k); }
    if (y > 2 && G.t > s.demT && askFree() && !G.foes.length && !s.car && s.q.length < 3 && rnd() < .12) { const l = ['man', 'gob'].filter(f => relOf(f) <= -15 && !s.tru[f]); if (l.length) demand(pick(l)); }
  },
  slow() {
    const s = S(); watch(); keepTruce(); tickQ();
    if (G.st.raids > s.rn) { s.rn = G.st.raids; if (G.foes.length) { if (s.help) rally1(); const a = s.arms[G.who]; if (a) { s.arms[G.who] = 0; G.foes.slice(0, a).forEach(f => { f.hp *= 1.25; }); say('У врагов оружие вашей работы. Их здоровье +25%.', 'warn'); } } }
  },
  step(dt) { const s = S(); if (s.car) s.car.ord ? MODS.order.own(moveCar, dt) : moveCar(dt); if (s.al.length) moveAl(dt); },
  foe(f, dt) {
    const s = S(); if (!s.al.length || f.flee || f.k === 'demon' || f.k === 'saw' || (f.ah || 0) > 7) return false; const u = s.al.find(q => !q.out && !(q.w > 0) && hyp(q, f) < 1.4); if (!u) return false;
    f.mv = 0; f.chop = 0; f.ah = (f.ah || 0) + dt; if (f.cd <= 0) { f.cd = 1.4; f.sw = .3; f.fl = u.x < f.x ? 1 : 0; u.hp -= FOE[f.k].dmg; FX.push({ k: 'hit', x: u.x, y: u.y }); } return true;
  },
  idle(e) { const c = S().car; if (!c || c.st !== 'stay' || e.trv === c.id || rnd() > .3) return null; e.trv = c.id; return { k: 'trsee', t: 9, w: 0 }; },
  run(e, j, dt, h) {
    if (j.k !== 'trsee') return false; const c = S().car; if (!c || c.st !== 'stay' || G.foes.length || (j.w += dt) > 40) { h.fin(); return true; }
    if (Math.hypot(e.x - c.cx, e.y - c.cy) > 2.2 && !go(e, c.cx - .8, c.cy + 1.2, dt, 1.6)) return true; e.mv = 0; e.fl = c.cx < e.x ? 1 : 0; if ((j.t -= dt) < 0) { const o = { dwa: ['Гномы похвалили корни', 1], man: ['Люди пытались пожать мне руку', -1], nom: ['Кочевники рассказали сплетню', 1], elf: ['Соседи одеты лучше нас', -1] }[c.k]; feel(e, o[0], o[1], 2); h.fin(); } return true;
  },
  drawL(c, V) {
    const s = S(); if (s.car) for (const u of s.car.m) if (!(u.w > 0)) show(c, V, u, ...pic2(u, s.car.k, V)); for (const u of s.al) if (!(u.w > 0)) show(c, V, u, ...pic2(u, u.r, V));
    for (const q of s.q) if (q.k === 'hide') { const u = { id: q.id, x: q.x, y: q.y, lie: 1, look: q.look, hair: 2, f: 0, r: q.w }; show(c, V, u, ...pic2(u, q.w, V)); }
  },
  drawOver(c, V) {
    const s = S(), lab = (x, y, t, f) => { c.font = '800 14px "Alegreya Sans",sans-serif'; c.textAlign = 'center'; const w = c.measureText(t).width + 14; c.fillStyle = f; c.beginPath(); c.roundRect(x * T - w / 2, y * T - 14, w, 20, 10); c.fill(); c.fillStyle = '#331a38'; c.fillText(t, x * T, y * T + 1); };
    if (s.car && s.car.m[0] && s.car.st !== 'out') { const [x, y] = V.lerp(s.car.m[0]); lab(x, y - 1.75, 'Гости', '#ffe08a'); } if (s.al[0]) { const [x, y] = V.lerp(s.al[0]); lab(x, y - 1.75, 'Союзники', '#a9e0a0'); }
    for (let y = V.y0; y <= V.y1; y++) for (let x = V.x0; x <= V.x1; x++) { const t = G.tree[ix(x, y)]; if (!t || !t.rare) continue; const g = Math.min(1, t.g); for (let i = 0; i < 4; i++) { const a = V.time * .8 + i * 1.57, X = x * T + 16 + Math.cos(a) * 17 * g, Y = y * T + 4 - 44 * g + Math.sin(a * 1.3) * 10 * g; el(c, X, Y, 2, 2, i & 1 ? '#fff6c9' : '#e2ccff'); } }
  },
  ui: {
    page,
    stock: () => `<button class="card flat" data-m="trade" data-a="open" data-pg="1"><h3>Гости и соседи</h3><small>Обмен, поручения и перемирия. Здесь можно сбыть лишние еду и ману.</small><span class="m">${line()}</span></button>`,
    elves: () => `<div class="row" style="margin-bottom:8px">${btn('open', '', `Гости и соседи${S().car ? ': к нам пришли' : ''}`, '', 0, 'data-pg="1"')}</div>`,
    tree: (i, t) => t.rare ? `<p>Редкое дерево «${t.rare}».\nМана: +3 в месяц, когда вырастет.</p>` : '',
    hit(p) { const c = S().car, a = S().al; let d = .9, r = null; for (const u of [...(c ? c.m : []), ...a]) { const l = Math.hypot(u.x - p.x, u.y - .6 - p.y); if (l < d) { d = l; r = a.includes(u) ? { t: 'tral', id: u.id } : { t: 'trcar', id: c.id }; } } return r && !G.elves.some(e => Math.hypot(e.x - p.x, e.y - .5 - p.y) < d) ? r : null; },
    sel(q) {
      if (q.t === 'tral') { const u = byId(S().al, q.id); return u && ['Союзник', `<p>${u.r === 'dwa' ? 'Гном пришёл помочь в набеге.\nУрон: 13 вблизи.\nЗдоровье: 130.' : 'Лучник соседней рощи.\nУрон: 9.\nДальность: 6.\nЗдоровье: 130.'}</p>`]; }
      if (q.t !== 'trcar') return null; const c = S().car; return c && c.id === q.id ? [CAR[c.k].n, `<p>${CAR[c.k].d}</p><p>${line()}.</p><div class="row">${btn('open', '', c.st === 'stay' ? 'Меняться' : 'Гости и соседи', 'go', 0, 'data-pg="1"')}</div>`] : null;
    },
    act(a, v, X) {
      fresh1(); const c = S().car, had = U.told; U.told = ''; if (a === 'open') { U.tab = 'car'; return; } if (a === 'tab') { U.tab = v; return; } if (a === 'clear') { U.g = {}; U.t = {}; return; }
      if (/^[gt][+-]$/.test(a) && c) { const o = U[a[0]], q = (a[0] === 'g' ? giveList(c) : takeList(c)).find(z => z.k === v), n = (o[v] || 0) + (a[1] === '+' ? 1 : -1); if (!q || n < 0 || n > q.max) return; o[v] = n; if (foodAll(c, U.g, U.t) > FMAX || wineAll(c, U.g, U.t) > WMAX || barAll(c, U.g) > BMAX || thAll(c, U.g) > TMAX) o[v] = n - 1; if (!o[v]) delete o[v]; return; }
      if (a === 'deal') { const r = deal(U.g, U.t); if (!r) { U.g = {}; U.t = {}; } tell(r, `Обмен состоялся. Отношение теперь ${sg(relOf(CAR[c.k].f))}.`); return; }
      if (a === 'quest') { const r = c ? takeQ(c.off) : 'Гости ушли'; if (!r) c.off = null; tell(r, 'Слово дано.'); return; } if (a === 'noquest') { if (c) c.off = null; return; }
      if (a === 'hand') { tell(handQ(+v), 'Отдано. Слово рощи сдержано.'); return; } if (a === 'gift') { tell(gift(v), `Дар отправлен. Отношение теперь ${sg(relOf(v))}.`); return; }
      if (a === 'truce') { X.sure('Заплатить за перемирие?', `${nameOf(v)} получит ${truceP(v)} еды и пропустит один набег. Слово держится 2 года, новое перемирие можно заключить через 3 года. Осаду Мирового древа оно не остановит.`, 'Заплатить', () => { tell(truce(v), 'Перемирие заключено.'); X.repaint(); }); return; }
      if (a === 'help') { tell(help(v), 'Подмогу обещали.'); return; } U.told = had;
    }
  },
  test: { comeNo, relOf, shift, arrive: arrive1, part: part1, deal, dealNo, giveList, takeList, takeQ, endQ, handQ, truce, truceNo, truceP, help, helpNo, gift, demand, offer: offer1, QS, CAR, FOLK, U, sapN, wineQ, comeNo, free: id => freeCapt(id), nameOf, terms, sellP, gain, loseWine, giveArt, gearHint, GOOD, HINT, TN }
};
}
