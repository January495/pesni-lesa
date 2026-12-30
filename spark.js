/* Песни леса: озарение, раны, звери у опушки, усталость веков. Крючки описаны в MODS.md.
   G.spark: mood озарение {e,x,y,st,u,need:[{k,p,ok}],p,sn когда снова возьмёт сам}, list именные вещи, pack стая {ids,st,way,...}, meet весенняя встреча, q очередь вопросов, bed спящие корнями
   e.insp: 1 озарение уже было · e.wnd рана {k,left,by,y,m,deep,tr} · e.scar шрамы [{k,by,y,m}] · e.wy усталость веков 0..100 */
{
  const D = DAY / MONTH_DAYS, SP = () => G.spark, HC = () => ctr(G.blds[0]);
  const hashf = n => { let h = Math.imul(n + 17, 374761393) ^ Math.imul((G && G.seed | 0) + 5, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const cap1 = t => t[0].toUpperCase() + t.slice(1), low = t => t[0].toLowerCase() + t.slice(1);
  const when = (y, m) => `${m}-й месяц, год ${y}`, mos = s => `${Math.max(1, Math.ceil(s / DAY))} мес`;
  const is = (e, k) => e.ord && e.ord.k === k, drop = (e, h) => { e.ord = null; h.fin(); return true; };
  const askQ = (k, d) => { if (!SP().q.some(q => q.k === k)) SP().q.push({ k, d: d || 0 }); };
  const quiet = () => !G.foes.length && !(G.raidT - G.t < DAY * .8);
  const near = (l, p) => l.slice().sort((a, b) => hyp(a, p) - hyp(b, p))[0];
  /* свободное место рядом с точкой, куда можно дойти */
  function stand(x, y, r) { for (const R of [r, r + 1, r + 2]) for (let a = 0; a < 12; a++) { const X = x + Math.cos(a * .52 + 1.2) * R, Y = y + Math.sin(a * .52 + 1.2) * R; if (pass(X | 0, Y | 0) && !occ[ix(X | 0, Y | 0)] && !G.tree[ix(X | 0, Y | 0)] && RG[ix(X | 0, Y | 0)] === RG[ix(HC().x | 0, HC().y + 2 | 0)]) return { x: X, y: Y }; } return { x: HC().x, y: HC().y + 2.4 }; }
  /* дойти или признать, что дальше не пускают */
  const reach = (e, j, x, y, dt, r) => { if (go(e, x, y, dt, r)) return 1; j.wk = (j.wk || 0) + dt; return j.wk > 30 ? 2 : 0; };

  /* ================= Озарение ================= */
  const moodE = () => { const m = SP() && SP().mood; return m ? byId(G.elves, m.e) : null; };
  const gives = (t, no, f) => ({ b: t, no, f }), got = n => { n.ok = 1; };
  const barN = () => Object.values(G.bar || {}).reduce((a, b) => a + b, 0), wineN = () => G.bty && G.bty.wine ? G.bty.wine.reduce((s, w) => s + w.q, 0) : 0;
  const relic = () => (G.gear || []).find(g => g.of && !MODS.runef.has(g) && !(MODS.own && MODS.own.heirloom(g)) && !G.elves.some(e => e.n === g.of));
  const oldTree = p => { let b = -1, bd = 24; for (let i = 0; i < N * N; i++) { const t = G.tree[i]; if (!t || !(t.g >= 2 || t.anc) || t.f || occ[i]) continue; const d = Math.hypot(i % N - p.x, (i / N | 0) - p.y); if (d < bd) { bd = d; b = i; } } return b; };
  const voices = m => G.elves.filter(e => e.id !== m.e && !refuse(e) && !(e.ord && e.ord.k !== 'sp_choir')).sort((a, b) => voice(b) - voice(a)).slice(0, 3);
  const NEED = {
    bar:   { n: 'слиток', t: 'слиток рядом с собой', w: 3, ok: () => barN() >= 1, ...gives('Отдать слиток<small>сначала болотный</small>', () => barN() < 1 ? 'Слитков нет. Откройте меню «Ремесло», «Руда и камень»' : '', () => { const p = [1, 3, 4].find(q => G.bar[q] > 0); G.bar[p]--; return p; }) },
    wine:  { n: 'вино', t: '2 меры вина: не пить, а любоваться', w: 3, ok: () => wineN() >= 2, ...gives('Отдать вино', () => wineN() < 2 ? 'Вина меньше двух мер' : '', () => { let q = 2; for (const w of G.bty.wine) { const t = Math.min(w.q, q); w.q -= t; q -= t; } }) },
    mana:  { n: '30 маны', t: '30 маны, пролитые на мох', w: 3, ok: () => manaCap() >= 45, ...gives('Вылить 30 маны', () => G.mana < 30 ? `Нужно 30 маны, есть ${G.mana | 0}` : '', () => { G.mana -= 30; }) },
    seed:  { n: 'семена', t: '6 разных семян', w: 2, ok: () => 1, ...gives('Отдать 6 семян', () => G.seeds < 6 ? `Нужно 6 семян, есть ${G.seeds | 0}` : '', () => { G.seeds -= 6; }) },
    food:  { n: 'еду', t: '15 еды', w: 2, ok: () => foodMonths() > 2, ...gives('Отдать 15 еды', () => G.food < 15 ? 'Еды меньше 15' : '', () => { takeFood(15); }) },
    relic: { n: 'вещь павшего', t: 'вещь павшего эльфа', w: 4, ok: () => !!relic(), ...gives('Отдать вещь павшего', () => relic() ? '' : 'Такой вещи больше нет', m => { const g = relic(); G.gear = G.gear.filter(q => q !== g); m.rel = g.n; }) },
    hush:  { n: 'тишину', t: '10 дней тишины: никто не поёт ближе 9 клеток', w: 3, ok: () => 1, how: n => `Тихих дней: ${Math.min(10, n.p / D | 0)} из 10. Не пойте рядом.` },
    choir: { n: 'чужой хор', t: 'песню трёх голосов без слов', w: 3, ok: () => 1, how: n => n.p > 0 ? 'Трое уже поют.' : '', ...gives('Позвать троих спеть', m => G.foes.length ? 'В роще враги, не до песен' : G.elves.some(e => is(e, 'sp_choir')) ? 'Певцы уже идут' : voices(m).length < 3 ? 'Нет трёх свободных голосов' : '', m => { for (const e of voices(m)) give(e, { k: 'sp_choir', t: G.t + DAY * .8 }); return 'wait'; }) },
    tree:  { n: 'вековое дерево', t: 'вековое дерево рядом', w: 2, ok: m => oldTree(m) >= 0, how: (n, m) => m.tr ? 'Дерево найдено, осталось дойти.' : '', ...gives('Отвести к вековому дереву', m => m.tr ? 'Уже в пути' : oldTree(m) < 0 ? 'Рядом нет векового дерева. Поможет Песнь роста' : '', m => { const i = oldTree(m), p = stand(i % N + .5, (i / N | 0) + .5, 1.4); m.tr = 1; m.ti = i; m.x = p.x; m.y = p.y; m.wt = 0; return 'wait'; }) },
    sorry: { n: 'извинения главы', t: 'извинения от главы рощи', w: 2, ok: m => { const c = G.head && byId(G.elves, G.head.id); return c && c.id !== m.e; }, how: () => '', ...gives('Послать главу извиняться', m => { const c = G.head && byId(G.elves, G.head.id); return !c || c.id === m.e ? 'Главы сейчас нет' : is(c, 'sp_sorry') ? 'Глава уже идёт извиняться' : refuse(c) || (G.foes.length ? 'В роще враги' : ''); }, () => { give(byId(G.elves, G.head.id), { k: 'sp_sorry', t: G.t + DAY * .8 }); return 'wait'; }) },
    moon:  { n: 'темноту', t: 'темноту, чтобы ничто не мешало', w: 1, ok: () => 1, how: () => 'Наступит само, в конце месяца.' },
    blood: { n: 'кровь', t: 'немного крови, всё равно чьей', w: 0, ok: () => 1, ...gives('Дать крови<small>один эльф: здоровье −25, настроение −6 на полгода; скверна +10</small>', m => G.elves.some(e => e.id !== m.e && !e.down && e.hp > 60) ? '' : 'Нет эльфа со здоровьем выше 60', m => { const e = G.elves.filter(q => q.id !== m.e && !q.down && q.hp > 60).sort((a, b) => b.hp - a.hp)[0]; e.hp -= 25; G.taint = Math.min(100, G.taint + 10); feel(e, gv(e, 'Дал крови для озарения', 'Дала крови для озарения'), -6, 6); FX.push({ k: 'blood', x: e.x, y: e.y }); m.dark = 1; }) }
  };
  /* что озарённый добывает сам, когда полсрока прошло. Кровь, вещь павшего и извинения главы решает игрок */
  const SELF = {
    tree:  { c: 'вековое дерево рядом', ok: m => !m.tr && oldTree(m) >= 0, t: e => `${gv(e, 'сам пошёл', 'сама пошла')} к вековому дереву` },
    bar:   { c: 'болотных слитков от 2', ok: () => (G.bar[1] || 0) >= 2, t: e => `${gv(e, 'сам взял', 'сама взяла')} слиток со склада` },
    wine:  { c: 'вина от 6 мер сверх заказа гостей', ok: () => wineN() >= 6 + MODS.order.test.need('wine'), t: e => `${gv(e, 'сам взял', 'сама взяла')} вино из погреба` },
    mana:  { c: 'маны от 60', ok: () => G.mana >= 60, t: e => `${gv(e, 'сам вылил', 'сама вылила')} на мох 30 маны` },
    seed:  { c: 'семян от 12', ok: () => G.seeds >= 12, t: e => `${gv(e, 'сам взял', 'сама взяла')} 6 семян из запаса` },
    food:  { c: 'еды больше чем на 3 месяца', ok: () => foodMonths() > 3, t: e => `${gv(e, 'сам взял', 'сама взяла')} 15 еды из закромов` },
    choir: { c: 'три свободных голоса', ok: m => voices(m).length > 2, t: e => `${gv(e, 'сам позвал', 'сама позвала')} троих спеть` }
  };
  const selfT = m => m.u - DAY; // лежал без сил: срок сдвинут, и это время тоже
  function helpSelf(e, m) {
    if (G.t < selfT(m) || m.sn > G.t || G.foes.length || m.tr && m.need.some(n => n.k === 'tree' && !n.ok)) return;
    for (const k in SELF) { const n = m.need.find(q => q.k === k && !q.ok); if (!n || !SELF[k].ok(m) || offerNeed(k)) continue; m.sn = G.t + DAY / 4; mild('sp_self', `${e.n} ${SELF[k].t(e)}.`, '', e.x, e.y); return; }
  }
  const TITLE = {
    craft: ['Никому Не Дам', 'Спор с Ветром', 'Сон Старого Гула', 'Имя Скажу Потом', 'Седьмая Попытка', 'Трещина в Небе', 'Утро Без Гостей', 'Терпение Вышло'],
    guard: ['Слово, После Которого Тихо', 'Дальняя Соседка', 'Здесь Не Проход', 'Последний Довод Ольхи', 'Долгая Память', 'Тень на Опушке'],
    sing: ['Дождь, который не извинился', 'Всё, о чём промолчал мох', 'Колыбельная для топора', 'Сорок зим и одна весна', 'Песня, от которой расцвёл порог', 'Счёт до первого листа'],
    art: ['Свет, забывший уйти', 'Олень, которого не было', 'Три столетия за одну ночь', 'Портрет ветра со спины', 'То, что видел дуб', 'Вода думает о камне'],
    cook: ['Похлёбка Трёх Лун', 'Пирог Молчания', 'Тёплый Ответ Зиме', 'Суп, Который Помнят'],
    garden: ['Лунное Упрямство', 'Золото Без Спроса', 'Колос Молчальника', 'Тихий Урожай', 'Поздний Гость'],
    beast: ['Пепельный', 'Снежная Тропа', 'Тихоход', 'Рассветный', 'Старая Клятва'],
    study: ['Песнь, забытая дважды', 'О чём молчат семена', 'Наука падающих листьев', 'Ответ без вопроса', 'Книга, которую читают спиной']
  };
  const title = w => { const u = SP().list.map(q => q.n), f = TITLE[w].filter(n => !u.includes(n)); if (f.length) return pick(f); const b = pick(TITLE[w]); let i = 2; while (u.includes(`${b}, ${i}-й раз`)) i++; return `${b}, ${i}-й раз`; };
  const fit10 = e => e.call && TITLE[e.call] && e.sk[e.call] >= 10 && !e.down && !(e.mal > 40) && !refuse(e) && !is(e, 'vow') && !MODS.ring.maker(e);
  /* без призвания озарение берёт лучшее умение */
  const gift = e => TITLE[e.call] ? e.call : Object.keys(TITLE).reduce((a, w) => (e.sk[w] || 0) > (e.sk[a] || 0) ? w : a);
  const able10 = () => G.elves.filter(e => e.sk[gift(e)] >= 8 && !e.insp && !e.down && !(e.mal > 40) && !refuse(e) && !is(e, 'vow') && !MODS.ring.maker(e));
  function kindle(e) {
    const w = gift(e), c = HC(), lib = done('lib')[0], gd = (G.brs || []).find(i => G.tree[i] && G.tree[i].br), at = w === 'study' && lib ? ctr(lib) : (w === 'craft' || w === 'guard') && gd != null ? { x: gd % N + .5, y: (gd / N | 0) + .5 } : c;
    const p = stand(at.x, at.y, at === c ? 2.6 : 2), m = { e: e.id, n: e.n, f: e.f, w, x: p.x, y: p.y, pl: at === c ? 'у Сердца рощи' : lib && w === 'study' ? 'у Древа знаний' : 'в саду ветвей', st: 'want', t: G.t, u: G.t + DAY * 2, p: 0, need: [], warn: 0 };
    let l = Object.keys(NEED).filter(k => NEED[k].w && NEED[k].ok(m)); const n = e.sk[w] >= 14 ? 3 : 2;
    if (G.taint >= 40) m.need.push({ k: 'blood', p: 0 });
    while (m.need.length < n && l.length) { let r = rnd() * l.reduce((s, k) => s + NEED[k].w, 0), i = 0; while (i < l.length - 1 && (r -= NEED[l[i]].w) > 0) i++; const k = l.splice(i, 1)[0]; m.need.push({ k, p: 0 }); if (k === 'moon' || k === 'hush') l = l.filter(q => q !== 'moon' && q !== 'hush'); }
    /* хотя бы одно из просимого добудет сам */
    if (!m.need.some(q => SELF[q.k] && SELF[q.k].ok(m))) { const s = l.filter(k => SELF[k] && SELF[k].ok(m)); if (s.length) m.need[m.need.length - 1] = { k: pick(s), p: 0 }; }
    SP().mood = m; SP().ever = 1; e.insp = 1; give(e, { k: 'sp_muse' }); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 2 });
    say(`Озарение! ${e.n} просит ${m.need.map(q => NEED[q.k].n).join(', ').replace(/, ([^,]+)$/, ' и $1')}. Помогите за 2 месяца: откройте карточку эльфа.`, 'warn', e.x, e.y); return m;
  }
  const word = m => m.need.map(q => q.k === 'relic' && m.rel ? `вещь павшего, «${m.rel}»` : NEED[q.k].n).join(', ');
  const TAIL = ['Как это вышло, не объясняет.', 'Говорит, что вышло само.', 'Эти недели не помнит.', 'Просит больше не мешать.', 'Сам замысел удивляет и автора.'];
  function bless(e, m) {
    const w = m.w, n = title(w), y = year(), mo = month(), rec = { n, w, by: e.n, id: e.id, y, m: mo }; let what = '', ref = 0;
    if (w === 'craft' || w === 'guard') { const k = pick(w === 'craft' ? ['bow', 'blade', 'mail'] : ['bow', 'blade']); if (G.gear) { const g = { id: G.nid++, k, q: 3, n, sp: 'oak', by: e.n, y, e: 0, m: m.gift || 0, named: 1 }; G.gear.push(g); ref = g.id; if (w === 'guard' && !G.gear.some(q => q.e === e.id && q.k === k)) g.e = e.id; } what = { bow: 'лук', blade: 'клинок', mail: 'живую кору' }[k]; rec.k = { bow: 'Лук', blade: 'Клинок', mail: 'Живая кора' }[k]; }
    else if (w === 'sing') { if (G.bty) G.bty.songs.push({ t: n, q: 3, n: 0, by: e.id, bn: e.n, y, named: 1 }); what = 'песню'; rec.k = 'Песня, которая не приедается'; }
    else if (w === 'art') { const o = G.bty && MODS.beauty && MODS.beauty.test.plan(e, 0), p = o || stand(HC().x, HC().y, 4.5); if (G.bty) { ref = G.nid++; G.bty.art.push({ id: ref, t: n, k: 'quiet', q: 3, by: e.id, bn: e.n, y, t0: G.t, x: p.x, yy: p.y, hero: 0, blame: 0, z: ri(5), d: 'Перед ним все говорят тише.', named: 1 }); } what = 'образ'; rec.k = 'Образ, который не приедается'; }
    else if (w === 'cook') { G.sh.dish = Math.min(.2, (G.sh.dish || 0) + .1); what = 'блюдо рощи'; rec.k = 'Блюдо рощи. Сытость обедов: +10%'; }
    else if (w === 'garden') { what = 'сорт колоса'; rec.k = 'Сорт колоса. Еда: +30 каждую осень'; /* сорт по зову сменяет прежний: еды в год больше не станет */ if (m.call) { const o = SP().list.filter(q => q.w === 'garden' && !q.old).pop(); if (o) { o.old = 1; o.k = `Прежний сорт колоса, его сменил «${n}»`; } } }
    else if (w === 'beast') { const a = mkAnimal(rnd() < .4 && G.lv.beast > 0 ? 'wolf' : 'deer', m.x + 1.5, m.y + .6, 1); a.nm = n; ref = a.id; what = `зверя из леса: ${low(aName(a))}`; rec.k = `${aName(a)} с именем, друг рощи`; }
    else { const b = ['moon', 'grow', 'beast', 'thorn'].filter(q => G.lv[q] < 4).sort((p, q) => G.lv[p] - G.lv[q])[0]; what = 'забытую песню'; if (b) { G.lv[b]++; rec.k = `${BRANCH[b].n}, ступень ${G.lv[b]}`; } else { G.know += 100; rec.k = 'Знаний +100'; } }
    rec.ref = ref; rec.h = `Срок работы: ${daysOf(G.t - m.t)}. Понадобилось: ${word(m)}. ${pick(TAIL)}`; SP().list.push(rec); SP().mood = null;
    if (is(e, 'sp_muse')) e.ord = null; e.job = null; e.sk[w] = Math.min(20, e.sk[w] + 2); e.wy = Math.max(0, (e.wy || 0) - 12); G.fame = Math.min(100, G.fame + 5);
    feel(e, `Я ${gv(e, 'создал', 'создала')} «${n}»`, 12, 48); think(`В роще появилось «${n}»`, 5, 3); if (m.dark) feel(e, 'Озарение стоило крови', -4, 24);
    const c = { x: e.x, y: e.y }; FX.push({ k: 'bloom', x: c.x, y: c.y, r: 5 }); say(`${e.n} ${gv(e, 'закончил', 'закончила')}. Роща получила ${what}${what.includes(':') ? ',' : ''} «${n}». Слава +5, настроение +5 на 3 месяца.`, 'good', c.x, c.y); return rec;
  }
  function doom(e, m) {
    SP().mood = null; if (is(e, 'sp_muse')) e.ord = null; e.job = null; e.dim = G.t + YEAR; e.dw = m.w; feel(e, 'Озарение погасло', -15, 12); think('Мы не помогли озарённому', -3, 3); const lost = m.need.filter(q => !q.ok).map(q => NEED[q.k].n).join(', ');
    SP().fails.push({ e: e.n, w: m.w, y: year(), l: lost }); if (SP().fails.length > 8) SP().fails.shift();
    const s = G.elves.length, head = `Озарение погасло. ${e.n}: настроение −15, ${WORK[m.w].toLowerCase()} −70% на год. Не хватило: ${lost}.`;
    if ((hasT(e, 'proud') || hasT(e, 'old')) && s > 3) { if (e.mood < 40 && s > 6 && rnd() < .5) return MODS.clear.packUp(e, `${head} ${e.n} собирает вещи.`); G.elves = G.elves.filter(q => q !== e); e.path = []; e.pd = -1; e.zz = 0; G.gone.push({ e, u: G.t + DAY * 5 }); return say(`${head} ${gv(e, 'Ушёл', 'Ушла')} в чащу на 5 месяцев.`, 'bad', e.x, e.y); }
    if (hasT(e, 'cruel') || hasT(e, 'merry') || hasT(e, 'sage')) { const l = G.elves.filter(q => q !== e).sort((a, b) => hyp(a, e) - hyp(b, e)).slice(0, 3), k = Math.min(20, G.know | 0); for (const q of l) insult(e, q); G.know -= k; e.cath = G.t + DAY; return say(`${head} ${gv(e, 'Сломал', 'Сломала')} начатое и оскорбил${e.f ? 'а' : ''} соседей.${k ? ` Знания −${k}.` : ''}`, 'bad', e.x, e.y); }
    e.mute = G.t + DAY * 2; say(`${head} Два месяца ${gv(e, 'он', 'она')} не поёт и не слушает приказов.`, 'bad', e.x, e.y);
  }
  function moodTick(dt) {
    const S = SP(), m = S.mood; if (!m) return; const e = moodE();
    if (!e) { S.mood = null; say(`Озарение пропало: ${m.n} больше не в роще.`, 'bad', m.x, m.y); return; }
    if (e.down) { m.u += dt; return; } e.mute = e.idle = 0;
    if (!is(e, 'sp_muse') && !refuse(e)) { if (e.job && ['eat', 'sleep', 'lie', 'mend'].includes(e.job.k)) e.ord = { k: 'sp_muse' }; else give(e, { k: 'sp_muse' }); }
    if (m.st !== 'want') return; const at = Math.hypot(e.x - m.x, e.y - m.y) < 1.6;
    for (const n of m.need) { if (n.ok) continue;
      if (n.k === 'hush' && at && !G.elves.some(q => q !== e && q.singing && q.job && (q.job.k === 'sing' || q.job.k === 'eve') && Math.hypot(q.x - m.x, q.y - m.y) < 9)) { n.p += dt; if (n.p >= 10 * D) got(n); }
      if (n.k === 'moon' && at && night()) got(n); if (n.k === 'tree' && m.tr && at) got(n); if (n.k === 'tree' && m.tr && !(G.tree[m.ti] && !G.tree[m.ti].o)) m.tr = 0;
      if (n.ok) mild('sp_got', `${e.n} ${gv(e, 'получил', 'получила')} ${NEED[n.k].n}. ${m.need.every(q => q.ok) ? '' : 'Нужно ещё.'}`, '', e.x, e.y); }
    helpSelf(e, m);
    if (m.need.every(q => q.ok)) { m.st = 'work'; m.wt = G.t; say(`${e.n} ${gv(e, 'получил', 'получила')} всё нужное и ${gv(e, 'взялся', 'взялась')} за работу на 20 дней.`, 'good', e.x, e.y); return; }
    if (!m.warn && G.t > m.u - DAY * .7) { m.warn = 1; say(`${e.n} ещё ждёт: ${m.need.filter(q => !q.ok).map(q => NEED[q.k].n).join(', ')}. Осталось ${daysOf(m.u - G.t)}.`, 'alert', e.x, e.y); }
    if (G.t > m.u) doom(e, m);
  }
  function offerNeed(k) { const m = SP().mood, n = m && m.need.find(q => q.k === k && !q.ok), q = NEED[k]; if (!n || !q.f) return ''; const no = q.no(m); if (no) return no; const r = q.f(m, n); if (r !== 'wait') { got(n); if (k === 'bar') m.gift = r; const e = moodE(); if (e) FX.push({ k: 'spark', x: m.x, y: m.y - .5 }); } return ''; }

  /* ================= Раны ================= */
  const WND = {
    arm:    { n: 'Рука', a: 'руку', d: 'Рана мешает рукам.\nРемесло: −45%.\nИскусство: −45%.\nСад: −25%.\nУрон: −40%.', m: 2, w: 30, sc: .1, sd: 'ремесло −8%, урон −6%' },
    leg:    { n: 'Нога', a: 'ногу', d: 'Нога не держит.\nСкорость: −35%.', m: 2, w: 30, sc: .1, sd: 'скорость −8%' },
    back:   { n: 'Спина', a: 'спину', d: 'Спина не разгибается.\nРабота: −25%.\nСкорость: −15%.', m: 3, w: 18, sc: .08, sd: 'работа −5%' },
    throat: { n: 'Горло', a: 'горло', d: 'Голос почти пропал.\nПение: −50%, после глубокой раны −88%.\nЗвери: −60%.', m: 1, w: 13, sc: .12, sd: 'пение −18%, после глубокой раны −30%' },
    eye:    { n: 'Глаз', a: 'глаз', d: 'Один глаз не видит.\nУрон: −25%.', m: 3, w: 7, sc: .35, sd: 'урон −12%' }
  };
  const scar = (e, k) => e.scar && e.scar.some(s => s.k === k), singer = e => e.call === 'sing' || mainSk(e) === 'sing';
  const FROM = { lumber: 'дровосек', goblin: 'гоблин', gnome: 'гном-углежог', bow: 'гоблин-лучник', xbow: 'дровосек с секирой', torch: 'поджигатель', orc: 'орк', troll: 'тролль', demon: 'демон', saw: 'Пилоход', wolf: 'волк', bear: 'медведица' };
  const blame = w => `${Object.values(FROM).includes(w.by) ? w.by === 'медведица' ? 'Ранила' : w.by === 'волк' ? 'Укусил' : 'Ранил' : 'Виновата'} ${w.by}`;
  let mark = {}, lastG = null; // здоровье перед ударом, живёт один шаг
  function wound(e, k, src, fac) {
    const g = MODS.craft && MODS.craft.bark ? MODS.craft.bark(e) || 0 : 0, W = WND[k], deep = k === 'throat' && rnd() < .4 ? 1 : 0, saved1 = rnd() < g; let left = (deep ? 6 : W.m) * (.85 + rnd() * .3); if (saved1) left = Math.min(1, left);
    e.wnd = { k, left, n: left, by: FROM[src] || src || 'старая ветка', fac: fac || '', y: year(), m: month(), deep: saved1 ? 0 : deep, tr: 0, bark: saved1 ? 1 : 0 }; e.wt = G.t + DAY * 6; if (G.rnow) (G.rnow.wd ??= []).push(e.n);
    const sad = k === 'throat' && singer(e); feel(e, sad ? 'Голос пропал' : `Рана: ${W.a}`, sad ? -14 : -4, sad ? Math.max(2, left) : 2); if (sad) think(`${e.n} не поёт`, -3, 2);
    say(`${e.n} ${gv(e, 'ранен', 'ранена')} в ${W.a}. ${blame(e.wnd)}. ${saved1 ? 'Кора смягчила удар: заживёт за месяц.' : deep ? 'Рана глубокая: без лечения голос не вернётся целиком.' : `Заживёт за ${mos(left * DAY)}.`}${sad ? ' Роща: настроение −3.' : ''}`, 'bad', e.x, e.y); return e.wnd;
  }
  const anyWound = () => { let r = rnd() * 98; for (const k in WND) if ((r -= WND[k].w) <= 0) return k; return 'arm'; };
  function hits() {
    for (const id in mark) {
      const [hp, src, fac] = mark[id], e = byId(G.elves, +id); if (!e || !src || e.wnd || e.wt > G.t) continue; const d = hp - e.hp; if (d < 5 && !e.down) continue;
      const S = SP(), key = src === 'wolf' || src === 'bear' ? 'w' + Math.floor(G.t / DAY) : 'r' + G.raidN; if (S.cnt.k !== key) S.cnt = { k: key, n: 0 }; if (S.cnt.n >= Math.max(1, Math.floor(G.elves.length / 3))) continue;
      if (rnd() < (e.down ? .4 : d >= 13 ? .22 : d >= 9 ? .1 : .035)) { S.cnt.n++; wound(e, anyWound(), src, fac); }
    }
    mark = {};
  }
  /* целитель: знает песню луны или помнит прежнее ремесло */
  const canHeal = e => e.past === 'heal' || e.kn && e.kn.moon > 0;
  const healers = q => G.elves.filter(e => e !== q && !e.down && canHeal(e) && !refuse(e) && !(e.wnd && e.wnd.k === 'throat') && !(SP().mood && SP().mood.e === e.id)).sort((a, b) => (b.past === 'heal') - (a.past === 'heal') || (b.kn && b.kn.moon || 0) - (a.kn && a.kn.moon || 0));
  const salveNo = e => !e.wnd ? 'Раны уже нет' : e.down ? 'Сначала поднимите раненого' : G.foes.length ? 'Сначала прогоните чужаков' : e.wnd.sv > G.t ? `Ране нужен покой. Снова через ${daysOf(e.wnd.sv - G.t)}` : G.elves.some(q => is(q, 'sp_salve') && q.ord.id === e.id || q.job && q.job.k === 'sp_salve' && q.job.id === e.id) ? 'Целитель уже идёт' : !healers(e).length ? 'Никто не знает целебной песни. Поможет Песнь луны' : '';
  function healed(e) {
    const w = e.wnd, W = WND[w.k]; e.wnd = null; if (e.slow) delete e.slow; if (is(e, 'sp_bed')) { e.ord = null; e.job = null; }
    const p = w.bark ? .03 : w.deep ? w.tr ? .25 : 1 : W.sc * (w.tr ? .5 : 1); if (rnd() >= p || scar(e, w.k)) { mild('heal', `${e.n}: рана зажила. Настроение +4 на 2 месяца.`, 'good', e.x, e.y); feel(e, 'Рана зажила', 4, 2); return; }
    (e.scar ||= []).push({ k: w.k, by: w.by, y: w.y, m: w.m, t: w.deep && !w.tr ? 2 : 1 }); if (RACE[w.fac]) grudge(e, w.fac, 15, 'шрам на память'); const sad = w.k === 'throat' && singer(e);
    feel(e, sad ? 'Голос не вернулся' : `Шрам на память: ${w.by}`, sad ? -12 : -3, sad ? 48 : 6); say(`${e.n}: остался шрам. ${cap1(W.sd)}. Обидчик: ${w.by}, год ${w.y}.`, sad ? 'bad' : 'warn', e.x, e.y);
  }
  const rate = e => 1 + (e.zz || is(e, 'sp_bed') ? .8 : 0) + (done('bath').length ? .7 : 0);
  function woundTick(dt) {
    for (const e of G.elves) {
      const w = e.wnd, s = w && w.k === 'leg' ? .65 : w && w.k === 'back' ? .85 : scar(e, 'leg') ? .92 : 0; if (s) e.slow = s; else if (e.slow) delete e.slow;
      if (!w) continue; if (done('bath').length) w.tr = 1; if (!e.down) w.left -= dt / DAY * rate(e); if (w.left <= 0) healed(e);
    }
  }

  /* ================= Звери у опушки ================= */
  const wolves = () => { const P = SP().pack; return P ? P.ids.map(i => byId(G.animals, i)).filter(a => a && !a.tame) : []; };
  const guards = () => G.elves.filter(e => !refuse(e) && e.hp > 45 && !(moodE() === e) && !(e.wnd && (e.wnd.k === 'arm' || e.wnd.k === 'eye'))).sort((a, b) => b.sk.guard - a.sk.guard).slice(0, 3);
  const crooner = () => G.elves.filter(e => !refuse(e) && e.hp > 45 && moodE() !== e && !(e.wnd && e.wnd.k === 'throat')).sort((a, b) => b.sk.beast * tf(b, 'beast') - a.sk.beast * tf(a, 'beast'))[0];
  const feedN = () => 5 * Math.max(2, wolves().length), kill = 'Кровь зверя на наших руках';
  function packIn(n) {
    const p = edge(), S = SP(), c = HC(), ids = []; n = n || 3 + ri(3); for (let i = 0; i < n; i++) { const a = mkAnimal('wolf', Math.max(1, Math.min(N - 2, p.x + (i % 2 ? .8 : -.8) * i * .5)), p.y); if (!pass(a.x | 0, a.y | 0)) { a.x = p.x; a.y = p.y; } a.pack = 1; ids.push(a.id); }
    const d = Math.hypot(p.x - c.x, p.y - c.y); S.pack = { ids, st: 'come', ex: p.x, ey: p.y, wx: c.x + (p.x - c.x) / d * 13, wy: c.y + (p.y - c.y) / d * 13, t: G.t, u: G.t + 40, way: '', p: 0, tg: 0, tt: 0, bit: 0 }; S.packY = year(); return S.pack;
  }
  function packOut(t, c) { const P = SP().pack; if (!P || P.st === 'out') return; P.st = 'out'; P.u = G.t + 30; for (const e of G.elves) if (is(e, 'sp_wolf')) { e.ord = null; e.job = null; } const L = wolves()[0]; if (t) say(t, c || '', L && L.x, L && L.y); }
  function slay(a) { G.animals = G.animals.filter(q => q !== a); G.st.hunted++; FX.push({ k: 'blood', x: a.x, y: a.y }); think(kill, -10, 3, 2); }
  function prey(L) {
    const c = HC(), t = G.animals.filter(a => a.tame && !ANIMAL[a.k].dmg && hyp(a, L) < 40), l = G.elves.filter(e => !e.down && Math.hypot(e.x - c.x, e.y - c.y) > 10 && !G.elves.some(q => q !== e && hyp(q, e) < 4)); const b = near([...t, ...l], L); return b ? b.id : 0;
  }
  function packTick(dt) {
    const P = SP().pack; if (!P) return; const L = wolves(), a0 = L[0]; if (!a0) { SP().pack = null; for (const e of G.elves) if (is(e, 'sp_wolf')) { e.ord = null; e.job = null; } return; }
    for (const a of L) { a.hold = 1; a.sp = P.st === 'out' ? 2.8 : 2; } if (G.foes.length && P.st !== 'out') packOut('Начался набег, и волки ушли.');
    const line = (x, y, r) => { L.forEach((a, i) => { go(a, x + (i ? Math.cos(i * 2.1) * 1.3 : 0), y + (i ? Math.sin(i * 2.1) * 1.1 : 0), dt, r || .5); }); };
    if (P.st === 'out') { line(P.ex, P.ey, 1); if (G.t > P.u || hyp(a0, { x: P.ex, y: P.ey }) < 2.5) { G.animals = G.animals.filter(a => !L.includes(a)); SP().pack = null; } return; }
    if (P.st === 'come') { line(P.wx, P.wy); if ((G.t > P.u || Math.hypot(a0.x - P.wx, a0.y - P.wy) < 3) && !P.ask) { P.ask = 1; askQ('sparkwolf'); } if (P.ask && G.t > P.u + DAY * 2) packOut(); return; }
    if (G.t > P.u) return packOut(P.way === 'none' ? 'Волки повыли и ушли голодными.' : 'Никто не успел, но волки ушли сами.');
    const big = G.animals.find(a => a.tame && ANIMAL[a.k].dmg && a.k !== 'stag' && L.some(q => hyp(a, q) < 6)); if (big) { P.own = (P.own || 0) + dt; if (P.own > 5) return packOut(`Наш ${low(aName(big))} вышел к стае, и она ушла.`, 'good'); }
    if (P.p > 0 && P.near > G.t) { for (const a of L) a.mv = 0; return; } // слушают или пятятся
    P.tt -= dt; if (P.tt <= 0) { P.tt = 2; P.tg = prey(a0); }
    const t = byId(G.animals, P.tg) || byId(G.elves, P.tg), c = HC(); if (!t) { const a = G.t * .12; line(c.x + Math.cos(a) * 11, c.y + Math.sin(a) * 11); return; }
    L.forEach((a, i) => { if (hyp(a, t) > 1.15) go(a, t.x + (i ? Math.cos(i * 2) * .8 : 0), t.y + (i ? Math.sin(i * 2) * .7 : 0), dt, .5); else if (a.cd <= 0) { a.cd = 1.8; if (t.sk) { bite(t, 6 + rnd() * 3, 'wolf'); P.bit++; } else { t.hp -= 7; FX.push({ k: 'hit', x: t.x, y: t.y }); } } });
    if (t.sk) { if (!t.down && P.bit && !(t.job && (t.job.k === 'flee' || t.job.k === 'sp_wolf'))) { t.ord = moodE() === t ? t.ord : null; t.job = { k: 'flee', t: 8 }; } if (t.down || P.bit > 5) packOut(`Стая ранила эльфа по имени ${t.n} и ушла.`, 'bad'); }
    else if (t.hp <= 0) { G.animals = G.animals.filter(q => q !== t); FX.push({ k: 'blood', x: t.x, y: t.y }); MODS.trail.petDead(t, 3); packOut(`Волки задрали ручного зверя: ${low(aName(t))}${t.nm ? ` по имени ${t.nm}` : ''}. Настроение −6 на 3 месяца.`, 'bad'); }
  }
  const bite = (e, d, src) => { mark[e.id] = [e.hp, src, '']; hurtElf(e, d); };
  const wolfGo = (l, way) => { const P = SP().pack; if (!P) return; P.st = 'prowl'; P.way = way; P.u = G.t + DAY * .55; for (const e of l) give(e, { k: 'sp_wolf', way }); };
  const wn = () => wolves().length, bigN = () => `Волков ${wn()}`;
  ASK.sparkwolf = { x: 1, t: 'Голодная стая', d: () => { const a = G.animals.some(q => q.tame && !ANIMAL[q.k].dmg), s = crooner(); return `Зимой из чащи вышли голодные волки. ${bigN()}. ${a ? 'Они охотятся на ручных зверей.' : 'Они ищут того, кто гуляет один.'}${s ? ` Лучший со зверями: ${s.n}, навык ${s.sk.beast | 0}.` : ''}`; }, o: [
    ['Спеть им<small>один эльф; при успехе настроение +4 на 2 месяца; навык Звери ниже 5: могут укусить</small>', () => wolfGo([crooner()], 'sing'), () => crooner() ? '' : 'Некому петь'],
    ['Выслать дозор<small>до трёх эльфов; стая уйдёт; 2 из 10: кого-то укусят; настроение +3 на месяц</small>', () => wolfGo(guards(), 'guard'), () => guards().length < 2 ? 'Нужны хотя бы двое' : ''],
    ['Накормить стаю<small>еда −5 за волка, не меньше −10; настроение +3 на 2 месяца; с Песнью зверя 3 из 10: волк останется; стая будет приходить чаще</small>', () => { const n = feedN(); takeFood(n); SP().fed = (SP().fed || 0) + 1; const l = wolves(), a = l[0]; if (a && G.lv.beast > 0 && rnd() < .3 && G.animals.filter(q => q.tame).length < tameCap()) { a.tame = 1; a.pack = 0; a.nm = pick(['Должок', 'Серый Гость', 'Лишний Рот']); say(`Один волк остался в роще. Его зовут ${a.nm}.`, 'good', a.x, a.y); } think('Накормили стаю', 3, 2); packOut(`Стая съела ${n} еды и ушла. Настроение +3 на 2 месяца.`, 'good'); }, () => G.food < feedN() + 5 ? `Нужно ${feedN()} еды` : ''],
    ['Стрелять<small>стая уйдёт; убит волк: настроение −10 на 3 месяца, у добрых вдвое сильнее</small>', () => wolfGo(guards(), 'shoot'), () => guards().length ? '' : 'Стрелять некому'],
    ['Ничего не делать<small>волки нападут на ручных зверей и одиноких эльфов, потом уйдут</small>', () => { wolfGo([], 'none'); }]] };

  /* весенние встречи */
  function meetIn(k) {
    const S = SP(), p = spot(10, 15), a = mkAnimal(k === 'bear' ? 'bear' : 'stag', p.x, p.y), M = S.meet = { k, id: a.id, st: 'wait', u: G.t + DAY, cubs: [] }; a.meet = 1; S.meetY = year();
    if (k === 'bear') for (let i = 0; i < 2; i++) M.cubs.push({ id: G.nid++, k: 'bear', x: p.x + (i ? .9 : -.9), y: p.y + .5, sp: 1.5, pc: 0 }); else { const f = spot(15, 23); M.fx = f.x; M.fy = f.y; } askQ('spark' + k); return M;
  }
  function meetOut(t, c) { const M = SP().meet; if (!M) return; const a = byId(G.animals, M.id); SP().meet = null; for (const e of G.elves) if (is(e, 'sp_stag')) { e.ord = null; e.job = null; } if (a) { a.meet = 0; if (!a.tame) { FX.push({ k: 'puff', x: a.x, y: a.y }); G.animals = G.animals.filter(q => q !== a); } } if (t) say(t, c || '', a && a.x, a && a.y); }
  const FIND = [
    ['Под корнями лежал слиток.', () => { if (!G.bar) { G.know += 25; return; } G.bar[3] = (G.bar[3] || 0) + 1; }, 'Слитки: +1'],
    ['На поляне нашлись редкие семена.', () => { G.seeds = Math.min(99, G.seeds + 8); }, 'Семена: +8'],
    ['Там бьёт волшебный родник.', () => { G.mana = Math.min(manaCap(), G.mana + 30); }, 'Мана: +30'],
    ['На камне вырезана древняя песня.', () => { G.know += 35; }, 'Знания: +35'],
    ['Там нашёлся мёд диких пчёл.', () => addFood('wild', 25), 'Еда: +25']
  ];
  function meetTick(dt) {
    const M = SP().meet; if (!M) return; const a = byId(G.animals, M.id); if (!a) { SP().meet = null; return; } if (G.foes.length) return meetOut('Начался набег, и лесные гости ушли.');
    if (M.k === 'bear') {
      M.cubs.forEach((q, i) => { q.pc -= dt; const an = G.t * .25 + i * 3; if (hyp(q, a) > 1) go(q, a.x + Math.cos(an) * 1.3, a.y + Math.sin(an) * .9, dt, .3); }); if (M.st === 'wait') a.hold = 1;
      if (M.st === 'mad') { const e = byId(G.elves, M.e); a.hold = 1; a.sp = 2.6; if (!e || e.down || G.t > M.u) return meetOut('Медведица увела медвежат в лес.'); if (hyp(a, e) > 1.2) go(a, e.x, e.y, dt, .6); else { bite(e, 15, 'bear'); meetOut(`Медведица напала на эльфа по имени ${e.n} и ушла.`, 'bad'); } return; }
      if (M.st === 'stay' && G.t > M.u) { if (a.tame) { a.meet = 0; SP().meet = null; return say('Медвежата подросли и ушли. Медведица осталась в роще.', 'good', a.x, a.y); } return meetOut('Медвежата подросли, и медведица увела их в чащу.'); } return;
    }
    a.hold = 1; if (M.st === 'wait') return; const e = byId(G.elves, M.e); if (!e || e.down || G.t > M.u) return meetOut('Белый олень ушёл. Находки не будет.');
    if (!is(e, 'sp_stag') && !(e.job && (e.job.k === 'eat' || e.job.k === 'sleep'))) { M.off = (M.off || 0) + dt; if (M.off > 3) return meetOut(`${e.n} ${gv(e, 'отвлёкся', 'отвлеклась')}, и олень ушёл.`); }
    a.sp = 2.1; const d = Math.hypot(a.x - M.fx, a.y - M.fy); if (d > 1 && hyp(a, e) < 4.5) go(a, M.fx, M.fy, dt, .8);
    if (d <= 1.6 && hyp(e, a) < 3.2) { const f = FIND[ri(FIND.length)]; f[1](); feel(e, 'Меня вёл белый олень', 8, 12); FX.push({ k: 'bloom', x: a.x, y: a.y, r: 3 }); const t = `${e.n} ${gv(e, 'прошёл', 'прошла')} за белым оленем до конца. ${f[0]} ${f[2]}, настроение эльфа +8 на год.`; meetOut(t, 'good'); }
  }
  const walker = () => G.elves.filter(e => !refuse(e) && e.hp > 45 && moodE() !== e && e.food > 25 && e.rest > 20 && !(e.wnd && e.wnd.k === 'leg')).sort((a, b) => b.sk.beast - a.sk.beast)[0];
  ASK.sparkbear = { x: 1, t: 'Медведица с медвежатами', d: () => 'У опушки медведица играет с двумя медвежатами. Нас она не боится.', o: [
    ['Не мешать<small>настроение +5 на 2 месяца</small>', () => { const M = SP().meet; if (!M) return; M.st = 'stay'; M.u = G.t + DAY * 1.5; think('Медвежата у опушки', 5, 2); }],
    ['Угостить ягодами<small>еда −8, настроение +7 на 3 месяца, приручение медведицы 60%</small>', () => { const M = SP().meet; if (!M) return; takeFood(8); M.st = 'stay'; M.u = G.t + DAY * 2; const a = byId(G.animals, M.id); if (a) a.p = Math.max(a.p || 0, .6); think('Медвежата ели у нас с рук', 7, 3); }, () => G.food < 8 ? 'Самим не хватает' : ''],
    ['Прогнать<small>настроение −4 на 3 месяца; 5 из 10: медведица нападёт</small>', () => { const M = SP().meet, a = M && byId(G.animals, M.id); if (!a) return; think('Прогнали медвежат', -4, 3); const e = near(G.elves.filter(q => !q.down), a); if (e && rnd() < .5) { M.st = 'mad'; M.e = e.id; M.u = G.t + 25; say('Медведица разозлилась и нападает!', 'alert', a.x, a.y); } else meetOut('Медведица увела медвежат в лес.'); }]] };
  ASK.sparkstag = { x: 1, t: 'Белый олень', d: () => 'Между деревьями стоит белый олень и ждёт. Старые песни говорят, что за ним надо идти.', o: [
    ['Пойти за ним<small>один эльф уходит не дольше месяца; найдёт подарок, настроение +8 на год</small>', () => { const M = SP().meet, e = walker(); if (!M || !e) return; M.st = 'lead'; M.e = e.id; M.u = G.t + DAY; give(e, { k: 'sp_stag' }); say(`${e.n} идёт за белым оленем.`, '', e.x, e.y); }, () => walker() ? '' : 'Некому идти'],
    ['Поклониться издали<small>настроение +4 на 3 месяца</small>', () => { think('Белый олень принял поклон', 4, 3); meetOut('Олень кивнул и ушёл. Настроение +4 на 3 месяца.', 'good'); }]] };

  /* ================= Усталость веков ================= */
  const wearyE = () => byId(G.elves, SP().wy) || null, other2 = e => { const l = Object.keys(WORK).filter(w => w !== e.call && !(e.was || []).includes(w)); const k = (e.love || []).find(w => l.includes(w)); return k || l.sort((a, b) => e.sk[b] - e.sk[a])[0]; };
  ASK.sparkweary = { x: 1, t: 'Усталость веков', d: () => { const e = wearyE(); return e ? `${e.n}, возраст ${e.age}, ${gv(e, 'устал', 'устала')}: все вёсны кажутся одинаковыми. Просит уснуть под корнями на год. ${e.call ? `Или сменить дело: сейчас это ${WORK[e.call].toLowerCase()}.` : 'Или заняться чем-то новым.'}` : 'Просьба отозвана.'; }, o: [
    ['Отпустить спать<small>эльф уходит на год; проснётся здоровым, усталость 0, настроение +10 на полтора года</small>', () => { const e = wearyE(); if (e) sleepIn(e); }, () => !wearyE() ? '' : G.elves.length < 4 ? 'В роще слишком мало рук' : ''],
    ['Дать новое дело<small>усталость станет 35, настроение +6 на год</small>', () => { const e = wearyE(); if (!e) return; const w = other2(e); if (e.call) { e.was = [...(e.was || []).filter(q => q !== e.call), e.call].slice(-3); e.call = w; e.ct = G.t; e.ao = e.ad = e.a0 = 0; e.rk = MODS.calling ? MODS.calling.rankOf(e.sk[w]) : 0; } for (const q in e.pr) if (e.pr[q] > 2) e.pr[q] = 2; e.pr[w] = 3; if (G.duty && G.duty.pr[e.id]) { const p = G.duty.pr[e.id]; for (const q in p) if (p[q] > 2) p[q] = 2; p[w] = 3; } e.sk[w] = Math.min(20, Math.max(e.sk[w], 3)); e.wy = 35; feel(e, 'Новое дело', 6, 12); say(`${e.n}: новое дело, ${WORK[w].toLowerCase()}. Настроение +6 на год.`, 'good', e.x, e.y); }],
    ['Уговорить потерпеть<small>усталость станет 55, настроение эльфа −5 на 8 месяцев</small>', () => { const e = wearyE(); if (!e) return; e.wy = 55; feel(e, 'Уговорили ещё потерпеть', -5, 8); say(`${e.n} потерпит. Настроение −5 на 8 месяцев.`, '', e.x, e.y); }]] };
  function sleepIn(e) { const p = stand(e.x, e.y, .4); G.elves = G.elves.filter(q => q !== e); e.job = e.ord = null; e.zz = 0; e.path = []; e.pd = -1; e.home = 0; e.wnd = null; if (e.slow) delete e.slow; G.gone.push({ e, u: 1e12 }); SP().bed.push({ id: e.id, n: e.n, x: p.x, y: p.y, u: G.t + YEAR }); for (const g of e.gr) g.n -= 10; e.gr = e.gr.filter(g => g.n > 0); say(`${e.n} ${gv(e, 'уснул', 'уснула')} под корнями. Проснётся через год.`, '', p.x, p.y); }
  function wake() {
    for (const b of SP().bed.slice()) { const g = G.gone.find(q => q.e.id === b.id); if (!g) { SP().bed = SP().bed.filter(q => q !== b); continue; } if (G.t < b.u || G.foes.length) continue; const e = g.e; SP().bed = SP().bed.filter(q => q !== b); G.gone = G.gone.filter(q => q !== g);
      e.x = b.x; e.y = b.y; if (!pass(e.x | 0, e.y | 0)) { e.x = HC().x; e.y = HC().y + 2.4; } e.path = []; e.pd = -1; e.food = 60; e.rest = 100; e.hp = 100; e.down = 0; e.mal = 0; e.wy = 0; e.mood = 75; G.elves.push(e); feel(e, 'Выспался корнями', 10, 18); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 2 }); say(`${e.n} ${gv(e, 'проснулся бодрым', 'проснулась бодрой')}. Усталость 0, настроение +10.`, 'good', e.x, e.y); }
  }
  const agew = e => [.08, .22, .75][e.ag] * (hasT(e, 'old') ? 1.3 : 1);

  /* ================= Работа ================= */
  function run1(e, j, dt, h) {
    const S = SP(), hungry = e.food < 26 && G.food >= 2, sleepy = e.rest < 14, m = S.mood; e.mv = 0;
    switch (j.k) {
      case 'sp_muse': {
        if (!m || m.e !== e.id) return drop(e, h); if (hungry || sleepy || e.mal >= 80) { h.fin(); return true; }
        const r = Math.hypot(e.x - m.x, e.y - m.y) < .8 ? 1 : reach(e, j, m.x, m.y, dt, .6); if (!r) return true; if (r === 2) { m.x = e.x; m.y = e.y; } e.mv = 0; e.fl = HC().x < e.x ? 1 : 0; if (m.st !== 'work') return true;
        e.singing = 1; learnSk(e, m.w, dt); m.p += dt / (20 * D); if (m.p >= 1) bless(e, m); return true;
      }
      case 'sp_choir': {
        const n = m && m.need.find(q => q.k === 'choir' && !q.ok); if (!n || G.t > e.ord?.t || G.foes.length || !e.ord) return drop(e, h); if (hungry || sleepy) { h.fin(); return true; }
        const all = G.elves.filter(q => q.job && q.job.k === 'sp_choir'), a = all.indexOf(e) * 1.7 + 2.2; j.at = j.at || reach(e, j, m.x + Math.cos(a) * 1.7, m.y + Math.sin(a) * 1.4, dt, .4); if (!j.at) return true; e.fl = m.x < e.x ? 1 : 0;
        const c = all.filter(q => q.job.at).length; if (c >= 3) { e.singing = 1; learnSk(e, 'sing', dt); n.p += dt / c; if (n.p > 8) { got(n); mild('sp_song', `Песня трёх голосов спета. ${m.n} ${m.f ? 'довольна' : 'доволен'}.`, 'good', m.x, m.y); for (const q of all) { q.ord = null; if (q !== e) q.job = null; } h.fin(); } } return true;
      }
      case 'sp_sorry': {
        const n = m && m.need.find(q => q.k === 'sorry' && !q.ok); if (!n || !e.ord || G.t > e.ord.t || G.foes.length) return drop(e, h); if (hungry || sleepy) { h.fin(); return true; }
        if (!reach(e, j, m.x + 1, m.y + .3, dt, .5)) return true; e.fl = 1; j.p = (j.p || 0) + dt; if (j.p > 4) { got(n); feel(e, gv(e, 'Извинился ни за что', 'Извинилась ни за что'), -4, 3); const q = moodE(); if (q) rel(q, e.id).m = Math.min(70, rel(q, e.id).m + 10); mild('sp_sorry', `${e.n} ${gv(e, 'извинился', 'извинилась')}. Настроение главы −4 на 3 месяца.`, 'good', e.x, e.y); return drop(e, h); } return true;
      }
      case 'sp_bed': {
        if (!e.wnd || !e.ord) return drop(e, h); if (hungry || sleepy || G.t > (j.u ||= G.t + DAY * .3)) { h.fin(); return true; } const b = done('bath')[0], q = e.home && byId(G.blds, e.home), c = b ? ctr(b) : q ? ctr(q) : HC();
        if (reach(e, j, c.x + (e.id % 3 - 1) * .7, c.y + 1.3, dt, .5)) { e.mv = 0; e.hp = Math.min(100, e.hp + dt * .4); } return true;
      }
      case 'sp_salve': {
        const q = byId(G.elves, j.id); if (!q || !q.wnd || q.down || q.wnd.sv > G.t || G.foes.length || G.t > (j.u ||= G.t + DAY * .5)) return drop(e, h); if (!(hyp(e, q) < 1.7 || go(e, q.x, q.y, dt, 1.2))) return true;
        e.mv = 0; e.singing = 1; e.fl = q.x < e.x ? 1 : 0; j.p = (j.p || 0) + dt; if (j.p < 6) return true; const l = e.past === 'heal' ? 3 : e.kn && e.kn.moon || 1; q.wnd.left -= .25 + .12 * l; q.wnd.tr = 1; q.wnd.sv = G.t + DAY * .8; feel(q, `${gv(e, 'Лечил', 'Лечила')} ${e.n}`, 3, 3); rel(q, e.id).m = Math.min(70, rel(q, e.id).m + 3); FX.push({ k: 'spark', x: q.x, y: q.y - .6 }); jot(`${e.n} ${gv(e, 'спел', 'спела')} целебную песню. ${q.n}: рана заживает быстрее.`, q.x, q.y); return drop(e, h);
      }
      case 'sp_wolf': {
        const P = S.pack, L = wolves(), a = L.length && near(L, e); if (!P || P.st !== 'prowl' || !a || !e.ord) return drop(e, h); const w = e.ord.way, d = hyp(a, e); if (d > (w === 'shoot' ? 5 : 3.4)) { go(e, a.x, a.y, dt, .8); return true; }
        e.mv = 0; e.fl = a.x < e.x ? 1 : 0; P.near = G.t + .5;
        if (w === 'sing') { e.singing = 1; learnSk(e, 'beast', dt * 3); P.p += dt * spd(e, 'beast') / (6 + 2.2 * L.length); if (e.sk.beast < 5 && !P.nip && rnd() < dt * .035) { P.nip = 1; bite(e, 7, 'wolf'); say(`${e.n} ${gv(e, 'сфальшивил', 'сфальшивила')}, и волк укусил.`, 'warn', e.x, e.y); }
          if (P.p >= 1) { feel(e, 'Стая меня слушала', 8, 6); think('Стаю успокоили песней', 4, 2); const t = G.lv.beast > 0 && rnd() < .15 + e.sk.beast * .015 && G.animals.filter(q => q.tame).length < tameCap(); if (t) { a.tame = 1; a.pack = 0; a.hp = ANIMAL.wolf.hp; } packOut(`${e.n} ${gv(e, 'спел', 'спела')} стае, и волки ушли.${t ? ' Один волк остался в роще.' : ''}`, 'good'); } }
        else if (w === 'guard') { P.p += dt * (.5 + e.sk.guard * .05) / 9; learnSk(e, 'guard', dt); if (P.p >= 1) { if (rnd() < .2) bite(e, 8, 'wolf'); think('Дозор прогнал стаю', 3, 1); packOut('Дозор отогнал стаю.', 'good'); } }
        else { P.p = Math.max(P.p, .01); if (e.cd <= 0) { e.cd = 1.5; FX.push({ k: 'arrow', x: e.x, y: e.y - .5, X: a.x, Y: a.y - .3 }); a.hp -= 9 + e.sk.guard; learnSk(e, 'guard', 1); if (a.hp <= 0) { slay(a); packOut('Волк убит, стая ушла. Настроение −10 на 3 месяца.', 'bad'); } } }
        return true;
      }
      case 'sp_stag': { const M = S.meet, a = M && M.k === 'stag' && byId(G.animals, M.id); if (!a || M.e !== e.id || !e.ord) return drop(e, h); if (hyp(a, e) > 2) go(e, a.x, a.y, dt, 1.2); return true; }
    }
    return false;
  }

  /* ================= Экран ================= */
  const btn = (a, v, t, no, c) => `<button data-m="spark" data-a="${a}" data-v="${v}" class="${c || ''}" ${no ? 'disabled' : ''}>${t}${no ? `<small>${no}</small>` : ''}</button>`;
  const selfHtml = (m, e) => { const l = m.need.filter(n => !n.ok && SELF[n.k] && !(n.k === 'tree' && m.tr)); if (!l.length) return ''; const d = selfT(m) - G.t; return `<small>${d > DAY * .9 ? 'Через месяц' : d > 0 ? `Через ${daysOf(d)}` : 'Теперь'} возьмёт ${gv(e, 'сам', 'сама')}, если запас позволяет.\nУсловия: ${l.map(n => SELF[n.k].c).join('; ')}.</small>`; };
  function moodHtml(m, full) {
    const e = moodE(); if (!e) return ''; if (m.st === 'work') return `<div class="card flat"><h3>Озарение: ${e.n}</h3><small>Всё получено. Работа готова на ${Math.floor(m.p * 100)}%.</small></div>`;
    return `<div class="card flat"><h3>Озарение: ${e.n}</h3><small>Сидит ${m.tr ? 'под вековым деревом' : m.pl}, не слышит приказов. Осталось ${daysOf(Math.max(0, m.u - G.t))}. Успех: навык +2, слава +5. Провал: настроение −15, ${WORK[m.w].toLowerCase()} −70% на год.</small>${selfHtml(m, e)}${m.need.map(n => { const q = NEED[n.k], t = q.how ? q.how(n, m) : ''; return `<p style="margin:8px 0 2px"><b style="color:var(${n.ok ? '--ok' : '--gold'})">${n.ok ? 'Есть' : 'Нужно'}:</b> ${q.t}.${!n.ok && t ? ` ${t}` : ''}</p>${n.ok || !q.b ? '' : `<div class="row">${btn('need', n.k, q.b, q.no(m), 'go')}</div>`}`; }).join('')}</div>`;
  }
  const own = e => SP().list.filter(q => q.id === e.id);
  function elfHtml(e) {
    const S = SP(), w = e.wnd, m = S.mood; let h = m && m.e === e.id ? moodHtml(m, 1) : ''; if (!byId(G.elves, e.id)) return '';
    if (w) { const W = WND[w.k], hl = salveNo(e); h += `<div class="card flat"><h3>Рана: ${W.n.toLowerCase()}</h3><small>${blame(w)}, ${when(w.y, w.m)}. ${W.d}${w.k === 'throat' && w.deep ? w.tr ? ' Рана глубокая, но её лечат: голос, скорее всего, вернётся.' : ' Рана глубокая. Без лечения голос не вернётся целиком.' : ''}</small><span class="m">Заживёт через ${mos(w.left / rate(e) * DAY)}${done('bath').length ? ', помогает Купель росы' : ''}</span><div class="row">${btn('salve', e.id, hl ? 'Позвать целителя' : 'Позвать целителя<small>срок заметно короче</small>', hl, 'go')}${is(e, 'sp_bed') ? btn('up', e.id, 'Пусть встаёт') : btn('bed', e.id, S.mood && S.mood.e === e.id ? 'Пусть отлежится' : 'Пусть отлежится<small>заживает на 80% быстрее, не работает</small>', S.mood && S.mood.e === e.id ? 'Не слышит' : '')}</div></div>`; }
    if (e.scar && e.scar.length) h += `<p>${e.scar.map(s => `Шрам, ${WND[s.k].n.toLowerCase()}: ${s.by}, год ${s.y}. ${cap1(WND[s.k].sd)}.`).join(' ')}</p>`;
    if (e.dim > G.t) h += `<p>Озарение погасло. ${WORK[e.dw || e.call] || 'Дело'}: −70% ещё ${mos(e.dim - G.t)}.</p>`;
    if (e.wy >= 50) h += `<p>Усталость веков: ${e.wy | 0} из 100. ${e.wy >= 80 ? 'Настроение: −6. Скоро попросит покоя.' : e.wy >= 60 ? 'Настроение: −3.' : 'Пока не мешает.'}</p>`;
    for (const q of own(e)) h += `<div class="card flat"><h3>«${q.n}»</h3><small>${q.k}. ${q.h}</small></div>`; return h;
  }
  const page = () => { const S = SP(), hurt = G.elves.filter(e => e.wnd), sc = G.elves.filter(e => e.scar && e.scar.length); return ['Диковины и раны', `${S.mood ? moodHtml(S.mood) : ''}<h3 class="rh">Именные вещи</h3>${S.list.length ? S.list.slice().reverse().map(q => { const g = q.ref && (G.gear || []).find(z => z.id === q.ref), o = g && byId(G.elves, g.e); return `<div class="card flat"><h3>«${q.n}»</h3><small>${q.k}. ${when(q.y, q.m)}. ${q.h}</small>${o ? `<span class="m">Сейчас при себе держит ${o.n}</span>` : ''}</div>`; }).join('') : '<p>Пока ни одной. Озарение приходит само, раз в жизни.\nНужно: 4 эльфа и у кого-то умение от 8.\nШанс: 15% три раза в год.\nМесяц ждёт помощи, потом берёт нужное сам, если запас позволяет.</p>'}${S.fails.length ? `<p>Не случилось: ${S.fails.map(q => `${q.e}, год ${q.y}, не хватило: ${q.l}`).join('; ')}.</p>` : ''}<h3 class="rh">Раны и шрамы</h3>${hurt.map(e => `<div class="row"><button data-e="${e.id}">${e.n}: ${WND[e.wnd.k].n.toLowerCase()}, ещё ${mos(e.wnd.left / rate(e) * DAY)}</button></div>`).join('') || '<p>Раненых нет.</p>'}${sc.map(e => `<p>${e.n}: ${e.scar.map(s => `${WND[s.k].n.toLowerCase()}, ${s.by}, год ${s.y}`).join('; ')}.</p>`).join('')}${S.bed.length ? `<h3 class="rh">Спят под корнями</h3>${S.bed.map(b => `<p>${b.n}, ещё ${mos(b.u - G.t)}.</p>`).join('')}` : ''}`]; };

  MODS.spark = {
    needN: k => NEED[k] ? NEED[k].n : '',
    init(g) { const s = g.spark ??= {}; s.mood ??= null; s.list ??= []; s.fails ??= []; s.pack ??= null; s.meet ??= null; s.q ??= []; s.bed ??= []; s.cnt ??= { k: '', n: 0 }; s.packY ??= 0; s.meetY ??= 0; s.wy ??= 0; s.wyT ??= 0; s.fed ??= 0; s.ever ??= s.mood || s.list.length || s.fails.length || g.elves.some(e => e.insp) ? 1 : 0; for (const e of [...g.elves, ...(g.gone || []).map(q => q.e), ...(g.vis ? [g.vis] : [])]) MODS.spark.elf(e); mark = {}; },
    elf(e) { e.wy ??= e.ag > 1 ? 15 + Math.floor(hashf(e.id) * 40) : 0; e.insp ??= 0; e.wnd ??= null; e.scar ??= []; },
    loaded() { mark = {}; const S = SP(); if (G.ask && G.ask.startsWith('spark') && !ASK[G.ask]) G.ask = null; if (S.mood && !NEED[(S.mood.need[0] || {}).k]) S.mood = null; },
    dead(e) { const m = SP().mood; if (m && m.e === e.id) { SP().mood = null; say(`${e.n} ${gv(e, 'погиб', 'погибла')}, озарение пропало.`, 'bad', e.x, e.y); } },
    month(m) {
      const S = SP(), E = G.elves;
      for (const q of S.list) { if (q.w === 'art' && G.bty) { const a = G.bty.art.find(z => z.id === q.ref); if (a) a.t0 = G.t; } if (q.w === 'sing' && G.bty) { const s = G.bty.songs.find(z => z.named && z.t === q.n); if (s && s.n > 1) s.n = 1; } if (q.w === 'garden' && !q.old && m === 9) { addFood('grain', 30); jot(`Сорт «${q.n}» дал урожай. Еда +30.`); } }
      const fun = m === 1 && G.bty ? (G.bty.feast && G.bty.feast[0] === year() - 1 ? 3 : 0) + (G.bty.made && G.bty.made[0] === year() - 1 && G.bty.made[1] ? 3 : 0) : 0;
      for (const e of E) { if (e.wy == null) MODS.spark.elf(e); e.wy = Math.max(0, Math.min(100, e.wy + agew(e) - fun)); if (e.tt.some(t => t.t === 'Выспался корнями')) e.wy = Math.min(e.wy, 20); }
      if (E.length >= 4 && !G.foes.length && rnd() < .025) { const e = pick(E); if (!e.down && !e.wnd && !(e.wt > G.t) && moodE() !== e) wound(e, pick(['arm', 'leg', 'back']), 'старая ветка'); }
      /* четыре года без озарений: с пятого первое приходит само, как только есть кому */
      if (!S.mood && E.length >= 4 && !G.foes.length) { const due = !S.ever && year() > 4; if (due || m % 3 === 1 && m !== 7) { const l = able10(); if (l.length && (due || rnd() < .15)) kindle(pick(l)); } }
      if (!S.pack && !S.meet && !G.foes.length && quiet() && year() > 1) {
        if (m >= 10 && year() - S.packY > 2 && E.length > 1) { const t = G.animals.some(a => a.tame && !ANIMAL[a.k].dmg), big = G.animals.some(a => a.tame && ANIMAL[a.k].dmg); if (rnd() < (t ? .17 : .09) * (big ? .6 : 1) * (S.fed ? 1.6 : 1)) { S.fed = 0; packIn(); say('За рекой воют голодные волки. Скоро придут к роще.', 'warn'); } }
        else if (m <= 3 && S.meetY !== year() && rnd() < .13) meetIn(rnd() < .5 ? 'bear' : 'stag');
      }
      if (G.t > S.wyT && E.length >= 3 && !S.mood && quiet()) { const e = E.filter(q => q.wy >= 80 && !q.down && !(G.head && G.head.id === q.id && E.length < 5)).sort((a, b) => b.wy - a.wy)[0]; if (e && !(G.story && G.story.u && G.story.u.sleep > G.t - YEAR)) { S.wy = e.id; S.wyT = G.t + YEAR * 2; askQ('sparkweary'); } }
    },
    slow(dt) {
      const S = SP(); moodTick(dt); woundTick(dt); if (S.bed.length) wake();
      const qi = G.foes.length ? -1 : S.q.findIndex(q => askFree(q.k === 'sparkwolf')); if (qi >= 0) { const k = S.q.splice(qi, 1)[0].k; if (k === 'sparkwolf' ? S.pack && S.pack.st === 'come' : k === 'sparkweary' ? wearyE() : S.meet && S.meet.st === 'wait') { G.ask = k; FX.push({ k: 'ask' }); } }
      if (S.meet && S.meet.st === 'wait' && !S.q.length && G.ask !== 'spark' + S.meet.k && G.t > S.meet.u) meetOut();
    },
    step(dt) { if (lastG !== G) { lastG = G; mark = {}; } packTick(dt); meetTick(dt); for (const k in mark) { hits(); break; } },
    armor(e) { if (e && e.id && !mark[e.id]) { const f = near(G.foes.filter(q => hyp(q, e) < (FOE[q.k].rng || 1.6) + .8), e) || null, s = f && (G.foes.find(q => q.cd > 1.3 && hyp(q, e) < (FOE[q.k].rng || 1.6) + .8) || f); mark[e.id] = [e.hp, s ? s.k : '', s ? s.fac : '']; } return 0; },
    idle(e) { if (!canHeal(e) || e.wnd && e.wnd.k === 'throat') return null; const q = G.elves.find(z => z !== e && z.wnd && !salveNo(z)); return q ? { k: 'sp_salve', id: q.id } : null; },
    obey(e, o) {
      if (!o.k.startsWith('sp_')) return null; const S = SP(), ok = o.k === 'sp_muse' ? S.mood && S.mood.e === e.id : o.k === 'sp_bed' ? e.wnd : o.k === 'sp_salve' ? byId(G.elves, o.id) : o.k === 'sp_wolf' ? S.pack && S.pack.st === 'prowl' : o.k === 'sp_stag' ? S.meet : S.mood && o.t > G.t; if (!ok) return null;
      if (o.k !== 'sp_wolf' && o.k !== 'sp_stag') { if (e.food < 32 && G.food >= 2) return { k: 'eat' }; if (e.rest < 20) return { k: 'sleep' }; } return { k: o.k, id: o.id };
    },
    deaf(e) { const m = SP() && SP().mood; return m && m.e === e.id ? `${e.n} в озарении и не слышит приказов` : ''; },
    command(e) { const m = SP().mood; return m && m.e === e.id ? `${e.n} в озарении и не слышит приказов` : null; },
    run: run1,
    mood(e, add) { const S = SP(), m = S.mood; if (m && m.e === e.id) add(`Озарение: ${gv(e, 'занят', 'занята')} своим замыслом`, 22); const w = e.wnd; if (w) add('Болит рана', -3); if (e.wy >= 80) add('Усталость веков', -6); else if (e.wy >= 60) add('Усталость веков', -3); if (e.scar && scar(e, 'throat') && singer(e)) add('Голос уже не тот', -3); },
    spd(e, w) { const q = e.wnd && e.wnd.k; let v = 1; if (q === 'arm') v *= w === 'craft' || w === 'art' ? .55 : w === 'garden' ? .75 : 1; if (q === 'back') v *= .75; if (q === 'throat') v *= w === 'beast' ? .4 : 1; if (scar(e, 'back')) v *= .95; if (scar(e, 'arm') && w === 'craft') v *= .92; if (e.dim > G.t && (e.dw || e.call) === w) v *= .3; return v; },
    voice(e) { const w = e.wnd, s = e.scar && e.scar.find(q => q.k === 'throat'); return (w && w.k === 'throat' ? w.deep ? .12 : .5 : 1) * (s ? s.t > 1 ? .7 : .82 : 1) * (e.dim > G.t && (e.dw || e.call) === 'sing' ? .5 : 1); },
    hit(e) { const q = e.wnd && e.wnd.k; return (q === 'arm' ? .6 : q === 'eye' ? .75 : 1) * (scar(e, 'eye') ? .88 : 1) * (scar(e, 'arm') ? .94 : 1); },
    jobn: { sp_muse: 'в озарении', sp_choir: 'поёт для озарённого', sp_sorry: 'идёт извиняться', sp_bed: 'лежит с раной', sp_salve: 'лечит песней', sp_wolf: 'говорит с волками', sp_stag: 'идёт за белым оленем' },

    /* ---------- Рисунок ---------- */
    drawUnder(c, V) { const m = SP().mood; if (!m) return; const e = moodE(), at = e && Math.hypot(e.x - m.x, e.y - m.y) < 1.6 ? e : m, x = at.x * T, y = at.y * T, r = 40 + Math.sin(V.time * 2) * 4, g = c.createRadialGradient(x, y, 3, x, y, r), k = m.st === 'work' ? '255,232,150' : '214,160,255'; g.addColorStop(0, `rgba(${k},.6)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * .6, 0, 0, 7); c.fill(); },
    drawL(c, V) {
      const S = SP(), M = S.meet; if (M && M.k === 'bear') for (const q of M.cubs) V.L.push([q.y, () => { const p = animSpr('bear', q.mv ? Math.floor(V.time * 6) % 2 : 0); c.save(); c.translate(q.x * T, q.y * T); c.scale(q.fl ? -.5 : .5, .5); c.drawImage(p, -26, -46, p.w, p.h); c.restore(); }]);
      for (const b of S.bed) V.L.push([b.y, () => { const x = b.x * T, y = b.y * T; c.save(); c.fillStyle = '#5b4030'; c.beginPath(); c.ellipse(x, y - 2, 17, 8, 0, 0, 7); c.fill(); c.fillStyle = '#7fae5a'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(x - 13 + i * 4.3, y - 6 - Math.sin(i / 6 * 3.14) * 5, 5, 3, i, 0, 7); c.fill(); } c.fillStyle = '#ffd6ec'; c.beginPath(); c.arc(x + 1, y - 13, 3, 0, 7); c.fill(); c.restore(); }]);
    },
    drawElf(c, e, fr, ax, ay) { if (!e.wnd) return; const k = e.wnd.k, p = { arm: [-9, -17, 5, 4], leg: [-4, -6, 5, 4], back: [-5, -16, 10, 3], throat: [-4, -21, 8, 3], eye: [-1, -29, 7, 3] }[k]; c.fillStyle = '#fff8ec'; c.fillRect(...p); c.fillStyle = '#e2566a'; c.fillRect(p[0] + p[2] / 2 - 1, p[1] + 1, 2, 1.6); },
    drawOver(c, V) { const m = SP().mood, e = m && moodE(); if (!e) return; const x = e.x * T, y = e.y * T - 60; c.save(); if (m.st === 'work') { c.fillStyle = '#ffe9a0'; for (let i = 0; i < 6; i++) { const a = V.time * 1.6 + i * 1.05; c.beginPath(); c.arc(x + Math.cos(a) * 17, y + 14 + Math.sin(a) * 9, 2.2, 0, 7); c.fill(); } } else { const b = Math.sin(V.time * 3) * 2; c.fillStyle = 'rgba(58,28,74,.88)'; c.beginPath(); c.arc(x, y + b, 10, 0, 7); c.fill(); c.fillStyle = '#ffe08a'; c.font = '800 15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + b + 1); } c.restore(); },

    ui: {
      elf: elfHtml, page,
      elves: () => { const S = SP(), n = G.elves.filter(e => e.wnd).length; return `${S.mood ? moodHtml(S.mood) : ''}<button class="card flat" data-m="spark" data-a="open" data-pg="1"><h3>Диковины и раны</h3><small>Именные вещи, раны и шрамы.</small><span class="m">Вещей с именем ${S.list.length}, раненых ${n}</span></button>`; },
      animal: a => a.pack ? '<p>Голодный волк из стаи.</p>' : a.meet && a.k === 'bear' ? '<p>С ней двое медвежат.</p>' : '',
      act(a, v) {
        if (a === 'need') return offerNeed(v); const e = byId(G.elves, +v); if (!e) return; if (a === 'salve') { const no = salveNo(e); if (no) return no; give(healers(e)[0], { k: 'sp_salve', id: e.id }); return; }
        if (a === 'bed') { const no = refuse(e); if (no) return no; if (SP().mood && SP().mood.e === e.id) return 'Не слышит'; give(e, { k: 'sp_bed' }); return; } if (a === 'up' && is(e, 'sp_bed')) { e.ord = null; e.job = null; }
      }
    },
    t: { anyWound, kindle, bless, doom, offerNeed, NEED, SELF, selfT, wound, healed, WND, packIn, packOut, meetIn, sleepIn, able10, fit10, salveNo, moodE, wolves, FIND, elfHtml, page, moodHtml }
  };
}
