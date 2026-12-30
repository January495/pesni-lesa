/* Песни леса: заказ у торговцев. Гостей просят привезти вещь, через год они возвращаются и меняют её на плату.
   Состояние в G.tr: ord [{ id, w кто везёт, k что, x какой зверь или вещь, n партий, pay [[чем, сколько]], at когда заказали, due когда ждать,
     on номер обоза, который сейчас стоит с заказом, t0 когда этот обоз пришёл, got вещь найдена, nf раз не нашли, no раз не было платы, rm напомнили, kp { ring, coat } сколько вещей отложено }],
   наковальня G.sh.anvil = 1, горные камни G.sh.peak, salt до какого времени действует соль, or своя случайность.
   Обоз с заказом это обычный G.tr.car с полем ord (номер заказа); год визита s.cy и s.last он не меняет. */
{
  /* горный камень нужен только великим кольцам (ring.js) */
  const GREAT = !!MODS.ring;
  const Y1 = DAY * 12, MAX = 2, LOTS = 3, LOW = -30, S = () => G.tr, T = () => MODS.trade.test, low = t => t[0].toLowerCase() + t.slice(1), up = t => t[0].toUpperCase() + t.slice(1);
  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  const WHO = { dwa: ['гномы', 'гномов'], man: ['люди', 'людей'], nom: ['кочевники', 'кочевников'], elf: ['соседи', 'соседей'] }, who = w => WHO[w][0], relW = w => T().relOf(T().CAR[w].f);
  /* своя случайность: пока идёт f, счётчик общей подменён, потом возвращён на место */
  const own = (f, ...a) => { const s = S(), q = G.rs; G.rs = s.or ?? (G.seed | 0) + 4177; try { return f(...a); } finally { s.or = G.rs; G.rs = q; } };

  /* ---------- Плата ---------- */
  const jews = k => G.sh.jew.filter(q => !q.e && q.k === k && !q.my && !q.rn && !(G.sh.rq || []).some(z => z.t === 'j' && z.id === q.id)).sort((a, b) => (b.sale ? 1 : 0) - (a.sale ? 1 : 0)), runed = q => q.rn || (G.sh.rq || []).some(z => z.t === 'c' && z.id === q.id), coats = () => G.coats.filter(q => !q.e && q.s >= 50 && !q.my && !runed(q)).sort((a, b) => (b.sale ? 1 : 0) - (a.sale ? 1 : 0) || a.q - b.q), arts = q => G.bty.art.filter(a => a.q >= q && !a.named).sort((a, b) => a.q - b.q);
  const cut = (l, n) => { const o = new Set(l.slice(0, n)); return q => !o.has(q); };
  const takeJ = (k, n) => { G.sh.jew = G.sh.jew.filter(cut(jews(k), n)); }, takeA = (q, n, w) => { for (const a of arts(q).slice(0, n)) T().giveArt(a.id, T().CAR[w].g); };
  /* в плату не идут: плащ с руной или ждущий руну, плащ с q.my (игрок сказал «Оставить себе»), именной образ озарённого.
     t подпись с числом, h сколько есть, x отдать, l что именно уйдёт */
  const PAY = {
    wine: { t: n => `${n} вина`, h: () => Math.floor(T().wineQ() + 1e-6), x: n => T().loseWine(n) },
    food: { t: n => `${n} еды`, h: () => Math.floor(G.food), x: n => takeFood(n) },
    mana: { t: n => `${n} маны`, h: () => Math.floor(G.mana), x: n => { G.mana -= n; } },
    ring: { t: n => `${n} ${pl(n, 'кольцо', 'кольца', 'колец')}`, h: () => jews('ring').length, x: n => takeJ('ring', n) },
    crown: { t: () => 'венец', h: () => jews('crown').length, x: n => takeJ('crown', n) },
    coat: { t: n => `${n} ${pl(n, 'плащ', 'плаща', 'плащей')}`, h: () => coats().length, x: n => { G.coats = G.coats.filter(cut(coats(), n)); }, l: n => coats().slice(0, n).map(q => low(MODS.wear.name(q))) },
    art1: { t: n => `${n} ${pl(n, 'простой образ', 'простых образа', 'простых образов')}`, h: () => arts(1).length, x: (n, w) => takeA(1, n, w), l: n => arts(1).slice(0, n).map(a => `образ «${a.t}»`) },
    art2: { t: n => `${n} ${pl(n, 'ладный образ', 'ладных образа', 'ладных образов')}`, h: () => arts(2).length, x: (n, w) => takeA(2, n, w), l: n => arts(2).slice(0, n).map(a => `образ «${a.t}»`) }
  };
  const payT = (p, sep = ', ') => p.map(([k, n]) => PAY[k].t(n)).join(sep), haveT = p => p.map(([k]) => PAY[k].h()).join(' и '), short = p => p.filter(([k, n]) => PAY[k].h() < n), goesT = p => (l => l.length ? `Уйдёт: ${l.join(', ')}.` : '')(p.flatMap(([k, n]) => PAY[k].l ? PAY[k].l(n) : [])), lackT = p => short(p).map(([k, n]) => PAY[k].t(n - PAY[k].h())).join(', ');

  /* ---------- Что можно заказать ---------- */
  const BEAST = ['hare', 'deer', 'owl', 'wolf', 'bear', 'goat'], BA = { hare: 'зайца', deer: 'оленя', owl: 'сову', wolf: 'волка', bear: 'медведя', goat: 'горную козу' }, GEAR = { bow: ['Лук', 'лук'], blade: ['Клинок', 'клинок'], mail: ['Кора', 'кору'] };
  const SONG = ['Гость у чужого огня', 'Тропа между рощами', 'Вторая луна', 'Кто сажал эти буки', 'Длинный путь домой', 'Имя старой реки', 'Снег на свадебном венке', 'Песня, которую не дослушали'];
  const tameN = () => G.animals.filter(a => a.tame).length;
  /* w чей заказ, n имя, a что привезут, d что даёт, pay две платы, rare могут не найти, pick выбор, no почему нельзя заказать, full почему некуда принять, x получить */
  const W = {
    anvil: { w: 'dwa', n: 'Наковальня', a: () => 'наковальню', d: () => 'Вплетение металла и переплавка: на 25% быстрее.\nРаботает в Живой кузне. Одна на рощу.', pay: [[['wine', 20], ['ring', 1]], [['ring', 5]]], no: () => G.sh.anvil ? 'Наковальня уже есть' : '', x() { G.sh.anvil = 1; } },
    stone: { w: 'dwa', n: 'Горный камень', a: () => 'горный камень', rare: 1, yr: 2, hid: !GREAT, d: () => `Нужен для великого кольца.\nИщут его 2 года.\nЕсть: ${G.sh.peak || 0}.`, pay: [[['wine', 20], ['ring', 3]], [['crown', 1], ['ring', 3]]], no: () => relW('dwa') < 40 ? `Нужно отношение гномов +40, сейчас ${Math.round(relW('dwa'))}` : '', x() { G.sh.peak = (G.sh.peak || 0) + 1; } },
    sky: { w: 'dwa', n: 'Небесный слиток', a: () => 'небесный слиток', rare: 1, d: () => `Металл для кузницы.\nЕсть: ${G.bar[3] || 0}.`, pay: [[['wine', 15], ['ring', 1]], [['ring', 4]]], x() { G.bar[3] = (G.bar[3] || 0) + 1; } },
    book: { w: 'man', n: 'Книги', a: () => 'книги', d: () => 'Знания: +40.', pay: [[['wine', 25]], [['ring', 4]]], x() { G.know += 40; } },
    salt: { w: 'man', n: 'Соль', a: () => 'соль', d: () => `Еда портится на 30% медленнее, 1 год.${S().salt > G.t ? `\nСейчас соли хватит ещё на ${Math.ceil((S().salt - G.t) / DAY)} мес.` : ''}`, pay: [[['wine', 15]], [['ring', 3]]], x() { S().salt = Math.max(G.t, S().salt) + Y1; } },
    wool: { w: 'man', n: 'Шерсть, 10', a: () => 'шерсть', d: () => `Для плащей. На плащ идёт ${MODS.captive.api.COAT}.\nЕсть: ${G.wool | 0}.`, pay: [[['wine', 10]], [['ring', 2]]], x() { G.wool += 10; } },
    beast: { w: 'nom', n: 'Ручной зверь', nx: x => ANIMAL[x].n, a: x => BA[x], rare: 1, pick: BEAST, pn: x => ANIMAL[x].n, d: x => ANIMAL[x].d, pay: [[['food', 60], ['coat', 1]], [['ring', 5]]], full: () => tameN() >= tameCap() ? `Нет места для зверя: ${tameN()} из ${tameCap()}. Место даёт Звериная поляна` : '',
      x(o, c) { const a = mkAnimal(o.x, c.cx + .8, c.cy + .6, 1); if (SEXED[o.x]) a.f = o.x === 'goat' ? 1 : 0; own(each, 'tamed', a); } },
    gear: { w: 'elf', n: 'Вещь с именем', nx: x => `${x === 'mail' ? 'Ладная' : 'Ладный'} ${low(GEAR[x][0])}`, a: x => `${x === 'mail' ? 'ладную' : 'ладный'} ${GEAR[x][1]}`, rare: 1, pick: ['bow', 'blade', 'mail'], pn: x => GEAR[x][0], d: x => T().gearHint({ k: x, q: 2 }), pay: [[['art2', 1]], [['art1', 2]]],
      x(o) { let n = own(pick, T().TN); if (G.gear.some(g => g.n === n)) n += ' II'; G.gear.push({ id: G.nid++, k: o.x, q: 2, n, sp: 'birch', by: T().nameOf('elf'), y: year(), e: 0, m: 0, named: 1 }); return `Имя: «${n}».`; } },
    song: { w: 'elf', n: 'Старая песня', a: () => 'старую песню', d: () => 'Готовая ладная песня для вечера.\nНастроение слушателей: +3 на месяц.', pay: [[['mana', 40]], [['art1', 1]]],
      x() { const b = G.bty, l = SONG.filter(t => !b.used.includes(t)); let t = l.length ? own(pick, l) : `${own(pick, SONG)}, год ${year()}`; b.used.push(t); b.songs.push({ t, q: 2, n: 0, by: 0, bn: T().nameOf('elf'), y: year() }); return `Песня «${t}».`; } }
  };
  /* обычный товар народа и то, что этот народ любит */
  const GOODS = { dwa: ['bar1', 'know'], man: ['food', 'seeds', 'know'], nom: ['seeds', 'sap', 'food'], elf: ['sap', 'know', 'mana', 'wine'] }, LOVE = { dwa: ['wine', 'ring'], man: ['wine', 'ring'], nom: ['food', 'coat', 'ring'], elf: ['mana', 'art1', 'ring'] };
  const UNIT = { wine: ['wine', 4], food: ['food', 1], mana: ['mana', 1.2], ring: ['jew', 24], coat: ['wear', 14], art1: ['art', 18] }, GA = { food: 'еду', seeds: 'семена', know: 'знания', bar1: 'болотные слитки', sap: 'редкий саженец', mana: 'ману', wine: 'вино' }, bk = k => k.slice(0, 3) === 'bar' ? 'bar' : k;
  /* yr: сколько лет ищут вещь, обычно год */
  const yrs = d => d && d.yr || 1, yrT = d => yrs(d) > 1 ? `${yrs(d)} года` : 'год';
  const def = k => W[k], nameO = o => { const d = def(o.k), g = d || T().GOOD[o.k]; return d ? d.nx && o.x ? d.nx(o.x) : d.n : `${g.n}, ${g.l * o.n}`; }, accO = o => { const d = def(o.k); return d ? d.a(o.x) : GA[o.k]; };
  /* цена обычного товара: на 20% выше их цены, в единицах того, что они любят */
  const goodPay = (w, k, n) => { const c = { k: w }, p = T().sellP(c, bk(k), T().GOOD[k].p) * n * 1.2; const l = LOVE[w].filter(z => z !== k).map(z => [z, Math.max(1, Math.ceil(p / (UNIT[z][1] * T().CAR[w].want[UNIT[z][0]] * T().terms(w).m) - 1e-6))]); return l.filter(([z, m]) => z !== 'mana' || m <= manaCap()).slice(0, 2).map(q => [q]); };
  const goodNo = (k, n) => k === 'sap' && T().sapN() + n > 4 ? 'В роще не больше 4 редких деревьев' : '', wineRoom = () => MODS.winery.room();
  const fullO = o => { const d = def(o.k); if (d) return d.full ? d.full() : ''; if (o.k === 'wine') return wineRoom() < o.n * 5 ? MODS.winery.cap() ? 'Для вина нет места' : 'Нужен Корневой погреб или бочка' : ''; return o.k === 'sap' ? goodNo('sap', o.n) : ''; };

  const orderNo = w => { const l = S().ord; return l.some(o => o.w === w) ? `У ${WHO[w][1]} уже есть заказ` : l.length >= MAX ? 'Уже два заказа. Больше нельзя' : relW(w) < LOW ? 'Отношение ниже −30: заказов не берут' : ''; };
  /* заказать: k вещь или товар, v какая из двух плат, x выбор, n партий */
  const placeO = (w, k, v, x, n) => {
    const c = S().car; if (!c || c.k !== w || c.st !== 'stay') return 'Гости ушли'; if (G.foes.length) return 'Сейчас не до заказов'; const d = def(k); if (d ? d.w !== w || d.hid : !GOODS[w].includes(k)) return 'Такого не везут';
    const no = orderNo(w) || (d ? d.no && d.no() : goodNo(k, n)); if (no) return no; if (d && d.pick && !d.pick.includes(x)) return 'Выберите, что привезти'; if (!d && !(n >= 1 && n <= LOTS)) return `Не больше ${LOTS} партий`; const p = (d ? d.pay : goodPay(w, k, n))[v]; if (!p) return 'Выберите плату';
    const o = { id: G.nid++, w, k, pay: p.map(q => [...q]), at: G.t, due: G.t + Y1 * yrs(d), n: d ? 1 : n, kp: {} }; if (d && d.pick) o.x = x; S().ord.push(o); reserve(); say(`Заказ: ${low(nameO(o))}. ${up(who(w))} привезут через ${yrT(d)}. Просят: ${payT(o.pay)}.`, ''); return '';
  }

  /* ---------- Вещи под заказ откладывают ---------- */
  const LAID = { ring: () => jews('ring'), crown: () => jews('crown'), coat: coats }, MK = { ring: 'ring', cloak: 'coat', crown: 'crown', wine: 'wine' };
  const need = k => S().ord.reduce((a, o) => a + o.pay.reduce((b, [q, n]) => b + (q === k ? n : 0), 0), 0);
  const reserve = () => { for (const o of S().ord) for (const [k, n] of o.pay) if (LAID[k]) for (const q of LAID[k]()) { if (LAID[k]().filter(z => z.sale).length >= need(k)) break; if (!q.sale) { q.sale = 1; o.kp[k] = (o.kp[k] || 0) + 1; } } };
  /* новая вещь сразу идёт в плату, если её не хватает; зовёт forSale в shop.js */
  const save = k => { const q = MK[k]; if (!LAID[q]) return false; const o = S().ord.find(o => o.pay.some(p => p[0] === q)); if (!o || LAID[q]().length >= need(q)) return false; o.kp[q] = (o.kp[q] || 0) + 1; return true; };
  /* заказ закрыт: лишнее отложенное снова обычный запас */
  const freeUp = (o, paid) => { for (const k in o.kp) { let n = o.kp[k] - (paid ? (o.pay.find(p => p[0] === k) || [0, 0])[1] : 0); for (const q of LAID[k]()) if (q.sale && n-- > 0) delete q.sale; } };

  /* сколько останется этому заказу после тех, чей срок раньше: одно кольцо нельзя обещать дважды */
  const left = (o, k) => o.on ? PAY[k].h() : Math.max(0, PAY[k].h() - S().ord.filter(z => z !== o && (z.due < o.due || z.due === o.due && z.id < o.id)).reduce((a, z) => a + z.pay.reduce((b, [q, n]) => b + (q === k ? n : 0), 0), 0)), lackO = o => o.pay.filter(([k, n]) => left(o, k) < n).map(([k, n]) => PAY[k].t(n - left(o, k))).join(', ');

  /* ---------- Срок и визит ---------- */
  const drop = o => { S().ord = S().ord.filter(q => q !== o); };
  const lateNo = o => S().car ? 'Рощу навестили другие гости' : T().comeNo() || (o.w === 'elf' && G.taint > 40 ? 'Скверна выше 40, соседи не едут' : '');
  /* в каком месяце ждать: зимой не ездят */
  const whenO = o => { let m = Math.floor(Math.max(o.due, G.t) / DAY); const k = m % 12 + 1; if (EV()); else if (k > 9) m += 14 - k; else if (k < 2) m++; return { m: m % 12 + 1, y: Math.floor(m / 12) + 1 }; };
  const come = (o) => {
    if (relW(o.w) < LOW) { drop(o); freeUp(o); say(`${up(who(o.w))} отменили заказ: ${low(nameO(o))}. Отношение ниже −30.`, 'warn'); return; }
    const d = def(o.k), c = own(T().arrive, o.w, o.id), miss = d && d.rare && !o.got && !o.nf && own(rnd) >= .8; o.on = c.id; o.t0 = G.t; o.rm = 0;
    if (miss) { o.nf = 1; o.on = 0; o.due = G.t + Y1; o.pay = o.pay.map(([k, n]) => [k, n - Math.floor(n / 3)]); c.nf = 1; say(`${up(who(o.w))} идут к роще без заказа. Не нашли: ${low(nameO(o))}. Плату сбавили на треть: ${payT(o.pay)}. Привезут через год.`, 'warn', c.cx, c.cy); }
    else { o.got = 1; say(`${up(who(o.w))} идут к роще и везут заказ: ${low(nameO(o))}. Просят: ${payT(o.pay)}.${short(o.pay).length ? ` Не хватает: ${lackT(o.pay)}.` : ''}`, short(o.pay).length ? 'warn' : 'good', c.cx, c.cy); }
  }
  /* обоз ушёл, а заказ не забрали */
  const over = (o, c) => {
    o.on = 0; if (!c || c.run) { o.due = G.t + DAY; say(`${up(who(o.w))} унесли заказ с собой: ${low(nameO(o))}. Вернутся, когда станет тихо.`, 'warn'); return; }
    o.no = (o.no || 0) + 1; if (o.no > 1) { drop(o); freeUp(o); T().shift(T().CAR[o.w].f, -8, 'Заказ без платы'); say(`Заказ отменён: ${low(nameO(o))}. Роща не заплатила второй раз. Отношение −8.`, 'bad'); return; }
    o.due = o.t0 + Y1; say(`${up(who(o.w))} увезли заказ: ${low(nameO(o))}. Приедут ещё раз через год. Просят: ${payT(o.pay)}.`, 'warn');
  }
  const payNo = o => { const c = S().car; return !c || c.ord !== o.id || o.on !== c.id ? 'Гостей с этим заказом нет' : c.st !== 'stay' ? c.st === 'in' ? 'Гости ещё идут' : 'Гости уже уходят' : G.foes.length ? 'Сейчас не до обмена' : fullO(o) || (short(o.pay).length ? `Не хватает: ${lackT(o.pay)}` : ''); };
  const pay = (id) => {
    const o = byId(S().ord, id); if (!o) return 'Заказа уже нет'; const no = payNo(o); if (no) return no; const c = S().car, d = def(o.k); for (const [k, n] of o.pay) PAY[k].x(n, o.w); drop(o); freeUp(o, 1); c.od = 1;
    const more = d ? d.x(o, c) || '' : (own(T().gain, o.k, o.n * T().GOOD[o.k].l, null), ''); G.st.ordn = (G.st.ordn || 0) + 1; FX.push({ k: 'bloom', x: c.cx, y: c.cy, r: 1.5, soft: 1 });
    last = `Заказ получен: ${low(nameO(o))}.${more ? ' ' + more : ''} Отдали: ${payT(o.pay)}.`; say(last, 'good', c.cx, c.cy); return '';
  }
  let last = '';

  /* ---------- Экран ---------- */
  const U = { x: { beast: 'hare', gear: 'bow' }, g: {}, n: 1 };
  const btn = (a, v, t, c, no) => `<button data-m="order" data-a="${a}" data-v="${v}" class="${c || ''}" ${no ? 'disabled' : ''}>${t}</button>`;
  const VINE = 'Новая лоза даст вино только через полтора года.', wineLine = p => short(p).some(q => q[0] === 'wine') ? VINE : '', laidLine = p => short(p).some(q => LAID[q[0]]) ? 'Вещи на эльфах и плащи с рунами не в счёт. Новые кольца, венец и плащи отложат для гостей.' : '';
  const lines = l => l.filter(Boolean).join('\n'), box = (t, h) => `<div class="card flat"><h3>${t}</h3>${h}</div>`, payBtns = (k, l, no) => `<div class="row">${l.map((p, i) => btn('ask', k + ':' + i, `За ${payT(p, ' и ')}<small>есть ${haveT(p)}</small>`, '', no)).join('')}</div>`;
  /* «Заказать» на экране гостей */
  const shopH = (c) => {
    const w = c.k, no = orderNo(w); let h = '<h3 class="rh">Заказать</h3>'; if (no) return h + `<div class="card flat"><small>${no}.</small></div>`; h += '<p>Выберите плату, чтобы сделать заказ. Привезут обычно через год, тогда и заплатите.</p>'; const far = [];
    for (const k in W) { const d = W[k]; if (d.w !== w || d.hid) continue; if (year() < 4 && d.pay.every(p => p.every(([z]) => PAY[z].h() < 1))) { far.push(low(d.n)); continue; } const x = d.pick && U.x[k], q = d.no && d.no(); h += box(d.n, `${d.pick ? `<div class="row wrap">${d.pick.map(z => btn('pick', k + ':' + z, d.pn(z), z === x ? 'sel' : '')).join('')}</div>` : ''}<small>${d.d(x)}${d.rare ? '\nРедкость: к сроку находят в 4 случаях из 5.' : ''}</small>${q ? `<span class="lock">${q}.</span>` : payBtns(k, d.pay)}`); }
    if (far.length) h += `<p>Ещё привозят: ${far.join(', ')}. За это платят вином или вещами, которых в роще пока нет.</p>`;
    const l = GOODS[w], g = l.includes(U.g[w]) ? U.g[w] : l[0], q = T().GOOD[g], r = goodNo(g, U.n);
    return h + box('Обычный товар', `<div class="row wrap">${l.map(z => btn('good', w + ':' + z, T().GOOD[z].n, z === g ? 'sel' : '')).join('')}</div><small>${q.d || T().HINT[g] || ''}${q.d || T().HINT[g] ? '\n' : ''}Цена: на 20% выше обычной.</small><div class="row" style="flex-wrap:nowrap;align-items:center">${btn('less', '', '−', '', U.n < 2)}<b style="min-width:64px;text-align:center">${U.n * q.l}</b>${btn('more', '', '+', '', U.n >= LOTS)}</div>${r ? `<span class="lock">${r}.</span>` : payBtns(g, goodPay(w, g, U.n))}`);
  }
  const askT = o => `Просят: ${payT(o.pay)}. Есть: ${o.pay.map(([k]) => left(o, k)).join(' и ')}${o.pay.some(([k]) => left(o, k) < PAY[k].h()) ? ', остальное уйдёт раньше на другой заказ' : ''}.`;
  /* гости стоят с заказом */
  const hereH = (c) => {
    if (c.st === 'out') return '';
    if (c.nf) { const o = S().ord.find(o => o.id === c.ord); return o ? `<div class="card flat" style="box-shadow:inset 0 0 0 2px var(--gold)"><h3>Не нашли: ${low(nameO(o))}</h3><small>Плату сбавили на треть. Привезут через год.</small><span class="m">${askT(o)}</span></div>` : ''; }
    const o = S().ord.find(o => o.on === c.id); if (!o) return ''; const no = payNo(o);
    return `<div class="card flat" style="box-shadow:inset 0 0 0 2px var(--gold)"><h3>Привезли заказ: ${low(nameO(o))}</h3><span class="m">${askT(o)}</span><div class="row">${btn('pay', o.id, 'Отдать плату и забрать', 'go', no)}</div>${no ? `<span class="lock">${no}.</span>` : ''}<small>${lines([goesT(o.pay), o.k === 'mana' && G.mana + o.n * 10 > manaCap() ? `Запас маны почти полон: ${Math.floor(G.mana)} из ${manaCap()}, лишнее пропадёт.` : '', wineLine(o.pay), laidLine(o.pay), o.no ? 'Не отдадим сейчас: заказ отменят, отношение −8.' : 'Не отдадим сейчас: приедут ещё раз через год.'])}</small></div>`;
  }
  const openH = () => {
    const c = S().car, l = S().ord.filter(o => !(c && (o.on === c.id || c.nf && c.ord === o.id))); if (!l.length) return '';
    return `<h3 class="rh">Заказы у торговцев</h3>${l.map(o => { const q = whenO(o), r = relW(o.w), late = G.t >= o.due ? lateNo(o) : ''; return box(nameO(o), `<small>${up(who(o.w))} привезут ${accO(o)} около ${q.m}-го месяца${q.y > year() ? `, год\u00a0${q.y}` : ''}.${late ? ` Задерживаются: ${low(late)}.` : ''}</small><span class="m">${askT(o)}</span><small>${lines([wineLine(o.pay), laidLine(o.pay), fullO(o) ? fullO(o) + '.' : '', o.no ? 'Это последний раз. Без платы заказ отменят, отношение −8.' : 'Нет платы: приедут ещё раз через год.', r < LOW ? `Отношение −${-r}: ниже −30 заказ отменят, когда придёт срок.` : r < -10 ? `Отношение −${-r}. Ниже −30 заказ отменят.` : ''])}</small>`); }).join('')}`;
  }
  /* пометка в «Ремесле»: «Просят гномы: 2 из 3» */
  const mark = k => { const l = []; for (const o of S().ord) for (const [q, n] of o.pay) if (k === 'art' ? q === 'art1' || q === 'art2' : MK[k] === q) l.push(`Просят ${who(o.w)}: ${Math.min(n, left(o, q))} из ${n}${q === 'art2' ? ', не хуже ладного' : ''}.${q === 'wine' && left(o, q) < n ? '\n' + VINE : ''}`); return l.length ? `<span class="m" style="grid-column:1/-1">${l.join('\n')}</span>` : ''; };

  MODS.order = {
    own, save, on: () => G.tr.ord.length > 0,
    init(g) { const s = g.tr; s.ord ??= []; s.salt ??= 0; for (const o of s.ord) o.kp ??= {}; },
    slow() {
      const s = S(); if (!s.ord.length) return; const c = s.car; reserve();
      for (const o of s.ord.slice()) {
        if (o.on) { if (!c || c.id !== o.on || c.st === 'out') over(o, c && c.id === o.on ? c : null); continue; }
        if (!o.rm && G.t < o.due && G.t > o.due - DAY * 2 && lackO(o)) { o.rm = 1; say(`${up(who(o.w))} скоро привезут заказ: ${low(nameO(o))}. Не хватает: ${lackO(o)}.`, 'warn'); }
        if (G.t >= o.due && (relW(o.w) < LOW || !s.car && !G.ask && !lateNo(o))) come(o); // ниже −30 отменяют сразу, даже если ехать нельзя
      }
    },
    /* наковальня: вплетение металла и переплавка */
    spd: (e, w) => w === 'craft' && G.sh.anvil && e.job && (e.job.k === 'weave' || e.job.k === 'melt') ? 1.25 : 1,
    /* плашка: гости стоят и ждут */
    plaque() { const c = S().car, o = c && c.st === 'stay' && S().ord.find(o => o.on === c.id); return !o ? '' : payNo(o) ? `${up(who(o.w))} ждут плату: ${payT(o.pay)}` : `Заказ у рощи: ${low(nameO(o))}. Заберите`; },
    line: () => { const n = S().ord.length; return n ? `Заказов у торговцев: ${n}` : ''; },
    ui: {
      here: hereH, shop: shopH, open: openH, mark,
      bld: b => b.k === 'forge' && b.st === 'done' && G.sh.anvil ? '<p>Наковальня гномов: вплетение металла и переплавка на 25% быстрее.</p>' : '',
      stock: () => S().salt > G.t ? `<div class="card flat"><h3>Соль</h3><small>Еда портится на 30% медленнее.\nХватит ещё на ${Math.ceil((S().salt - G.t) / DAY)} мес.</small></div>` : '',
      act(a, v, X) {
        const c = S().car, t = T().U, told = (r, ok) => { t.told = r || ok; t.bad = r ? 1 : 0; X.top(); }; t.told = '';
        if (a === 'pick') { const [k, x] = v.split(':'); U.x[k] = x; return; } if (a === 'good') { const [w, k] = v.split(':'); U.g[w] = k; U.n = 1; return; } if (a === 'less') { U.n = Math.max(1, U.n - 1); return; } if (a === 'more') { U.n = Math.min(LOTS, U.n + 1); return; }
        if (a === 'pay') { const r = pay(+v); told(r, last); return; }
        if (a === 'ask') {
          if (!c) return; const [k, i] = v.split(':'), d = def(k), w = c.k, x = d && d.pick ? U.x[k] : undefined, n = d ? 1 : U.n, p = (d ? d.pay : goodPay(w, k, n))[+i], f = { k, x, n, w, pay: p, due: G.t + Y1 * yrs(d) }, q = whenO(f);
          X.sure(`Заказать: ${low(nameO(f))}?`, lines([`${up(who(w))} привезут около ${q.m}-го месяца, год\u00a0${q.y}.`, `Отдать тогда: ${payT(p)}.`, `Есть: ${haveT(p)}.`, wineLine(p), 'Дважды без платы: заказ отменят, отношение −8.']), 'Заказать', () => { told(placeO(w, k, +i, x, n), `Заказано: ${low(nameO(f))}. ${up(who(w))} привезут через ${yrT(d)}.`); X.repaint(); });
        }
      }
    },
    test: { W, GOODS, PAY, place: placeO, pay, payNo, come, goodPay, need, have: k => PAY[k].h(), whenO, lateNo, nameO, U }
  };
  /* соль: еда портится на 30% медленнее */
  const rot0 = MODS.years.rot; MODS.years.rot = () => rot0() * (G.tr.salt > G.t ? .7 : 1);
}
