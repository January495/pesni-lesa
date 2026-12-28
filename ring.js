/* Песни леса: великие кольца. Правила: round4/rings-orders.md, разделы 3–5.
   G.gring { l: кольца [{ id, k, by, m сколько месяцев действует, e носитель, u до какого времени ждёт нового, to кому передают, no когда можно надеть снова }],
     w: работа { k, e мастер, m готовых месяцев из 12, s труд за этот месяц, st 'work' | 'night' | 'song' | 'raid', no когда можно повторить ночь, mn маны в месяц }, by: кто уже делал кольцо, rd второй набег долга }
   G.wint сколько месяцев ещё идёт зима долга, G.wnx сколько начнётся в новом месяце. Времена года спрашивают cold() и sowOk() из sim.js. */
{
  const S = () => G.sh, low = t => t[0].toLowerCase() + t.slice(1), M = () => G.gring, MAX = 3, SING = 8, NEED = 40, SK = 13, AMB = 24, YR1 = 12;
  const K = {
    sum: { n: 'Кольцо Лета', d: 'В роще всегда лето.', l: ['Сеять и убирать: круглый год.', 'Мороза, льда и метели нет.', 'Еда зимой портится как летом.'], debt: n => `зима на ${Math.min(3, n)} мес., посевы погибнут`, c: '#ffd45c' },
    dew: { n: 'Кольцо Росы', d: 'Ничего не увядает.', l: ['Еда портится: в 5 раз медленнее, с погребом и солью ещё медленнее.', 'Одежда и трофеи не изнашиваются и без рун.', 'Раны заживают: вдвое быстрее.', 'Упавшие не умирают.', 'Дети не взрослеют, молодые деревья растут вдвое медленнее.'], debt: () => 'пропадёт треть еды, одежда потеряет 50 прочности', c: '#8fe8f0' },
    mist: { n: 'Кольцо Тумана', d: 'Чужие не находят дорогу.', l: ['Набеги: вдвое реже. Песнь мглы откладывает их ещё дальше.', 'Треть врагов теряется в пути.', 'Гости, торговцы и новые эльфы не приходят, «Зов обоза» тоже не поможет.', 'Торговцы с вашим заказом дорогу найдут.'], debt: () => 'два набега подряд', c: '#c9b8ee' }
  };
  const worn = () => M() ? M().l.filter(r => r.m0 && (r.e || r.u > G.t)) : [], on = k => worn().some(r => r.k === k), who = r => byId(everyone1(), r.e), years = r => Math.max(1, Math.ceil((r.m || 0) / 12)), pay = r => Math.min(10, 3 + Math.floor((r.m || 0) / 12)), mult = () => 1.5 ** M().l.length;
  const bars = () => (G.bar[3] || 0) >= 1 && (G.bar[4] || 0) >= 2, amb = () => Math.round(AMB * mult()), mana = () => Math.round(50 * mult()), forge = () => MODS.craft.t.forges()[0], mused = e => !!(G.spark && G.spark.mood && G.spark.mood.e === e.id), masters = () => G.elves.filter(e => e.sk.craft >= SK && !M().by.includes(e.id)).sort((a, b) => mused(a) - mused(b) || b.sk.craft - a.sk.craft), best = () => G.elves.slice().sort((a, b) => b.sk.craft - a.sk.craft)[0];
  /* лес даёт в месяц столько же, сколько копит slow() в sim.js */
  const purse = () => `Сейчас: ${Math.floor(G.mana)}, лес даёт в месяц около ${Math.round(manaSrc() * MANA_IN * DAY * (G.lv.moon > 3 ? 2 : 1))}.`;
  const jewel = () => S().anvil && S().peak > 0;
  /* шаги пути: [выполнен, что нужно, где взять, куда ведёт касание] */
  const TR = 'data-m="trade" data-a="open" data-pg="1"';
  const steps = () => { const b = best(); return [
    [has(['rune', 6]), 'Узел «Песнь кольца»', 'меню «Древо»'], [!!forge(), 'Живая кузня', 'вырастить её', 'data-m="ring" data-a="go" data-v="build"'], [!!S().anvil, 'Наковальня', 'заказать у гномов', TR], [S().peak > 0, 'Горный камень', `заказать у гномов при отношении от +40, сейчас ${Math.round(MODS.trade.test.relOf(MODS.trade.test.CAR.dwa.f))}`, TR],
    [bars(), `Слитки: поднятых песней ${G.bar[4] || 0} из 2, небесных ${G.bar[3] || 0} из 1`, 'руда из-под корней и камень с неба', 'data-m="craft" data-a="page" data-pg="1"'], [S().amber >= amb(), `Янтарь: ${S().amber} из ${amb()}`, 'вековые деревья отдают его в 6-м месяце'],
    [masters().length > 0, `Мастер с ремеслом ${SK}${b && !masters().length ? `, лучший ${b.n}: ${Math.floor(b.sk.craft)}${M().by.includes(b.id) ? ', но кольцо уже сделано' : ''}` : ''}`, 'растёт от работы в мастерских и на ветвях. С призванием к ремеслу и любимым делом растёт быстрее']]; };
  const noStart = () => M().w ? 'Одно кольцо уже делают' : M().l.length >= MAX ? `Больше ${MAX} великих колец роща не удержит` : !steps().every(q => q[0]) ? 'Выполнены не все шаги' : mused(masters()[0]) ? `${masters()[0].n}: озарение. Дождитесь его конца` : '';
  const start = k => { if (noStart() || M().l.some(r => r.k === k)) return; const e = masters()[0]; G.bar[4] -= 2; G.bar[3]--; S().amber -= amb(); S().peak--; M().w = { k, e: e.id, m: 0, s: 0, st: 'work', mn: mana() }; if (e.job && !e.ord) e.job = null; say(`${e.n} ${gv(e, 'начал', 'начала')} великую работу: ${K[k].n}. Это займёт год.`, 'good', e.x, e.y); };
  const ready = () => { const w = M().w; return w && w.st === 'work' && w.m >= YR1; }, choir = () => G.elves.filter(e => !e.down && e.pr.sing > 0 && !(e.mute > G.t) && !mused(e));
  const noNight = () => { const w = M().w; return !ready() ? 'Кольцо ещё не готово' : !forge() ? 'Нужна Живая кузня' : w.no > G.t ? `Повторить можно через ${Math.ceil((w.no - G.t) / DAY)} мес.` : G.foes.length || G.raidT > 1e11 ? 'Сначала отбейте набег' : choir().length < SING ? `Нужно певцов: ${SING}, есть ${choir().length}` : ''; };
  const night1 = () => { if (noNight()) return; const w = M().w; w.st = 'song'; w.p = 0; w.t0 = G.t; for (const e of choir().slice(0, SING)) give(e, { k: 'gsing' }); say('Ночь кольца началась. Свет видно издалека, враг уже идёт.', 'alert', forge().x + 1.5, forge().y + 1); };
  const done1 = (ok, why) => {
    const w = M().w, f = forge(), e = byId(G.elves, w.e); if (!ok) { w.st = 'work'; w.no = G.t + YEAR; say(`Ночь кольца сорвана${why ? `. ${why}` : ''}. Кольцо цело, повторить можно через год.`, 'bad'); return; }
    M().l.push({ id: G.nid++, k: w.k, by: e ? e.n : 'мастер', m: 0, e: 0 }); M().by.push(w.e); M().w = null; if (e) { e.sk.craft = Math.max(0, e.sk.craft - 3); feel(e, 'Вложил себя в кольцо', 8, 12); }
    G.fame = Math.min(100, G.fame + 8); say(`${K[w.k].n} готово. ${e ? `Мастер ${e.n}: ремесло −3 навсегда. ` : ''}Выберите носителя: меню «Ремесло», «Украшения».`, 'good', f ? f.x + 1.5 : N / 2, f ? f.y + 1 : N / 2); FX.push({ k: 'chord' });
  };
  /* надеть: обычное украшение возвращается в запас */
  const free = e => !e.down && !M().l.some(r => r.e === e.id || r.to === e.id), putOn = (r, e) => { const j = S().jew.find(q => q.e === e.id); if (j) j.e = 0; r.e = e.id; r.u = 0; r.to = 0; };
  const wear = (r, e) => { if (r.no > G.t || r.e || !free(e)) return; const n = !r.m0; putOn(r, e); if (n) { r.m0 = 1; r.m = 0; if (r.k === 'mist' && G.raidT < 1e11 && !G.foes.length) G.raidT = G.t + (G.raidT - G.t) * 2; if (r.k === 'sum') G.wnx = 0; } say(`${e.n} носит ${low(K[r.k].n)}. ${K[r.k].d}`, 'good', e.x, e.y); };
  /* снято или погасло: приходит долг за каждый начатый год */
  function off(r, why) {
    const e = who(r), n = years(r); if (e) e.wy = 80; r.e = r.to = r.u = 0; r.m0 = 0; r.no = G.t + YEAR; const d = K[r.k].debt(n);
    if (r.k === 'sum') G.wnx = Math.min(3, n);
    if (r.k === 'dew') { for (const k in G.pan) G.pan[k] *= 2 / 3; sumFood(); for (const c of [...G.coats, ...S().wear]) if (c.e && c.rn !== 'ever') c.s = Math.max(1, c.s - 50); }
    if (r.k === 'mist' && G.raidT < 1e11) { if (!G.foes.length) { G.raidT = Math.min(G.t + (G.raidT - G.t) / 2, G.t + DAY * 1.5); G.warned = G.notch = 0; } M().rd = 1; }
    r.m = 0; say(`${K[r.k].n} ${why || 'снято'}. Долг: ${d}.${r.k === 'sum' ? ' Зима начнётся в новом месяце.' : ''}`, 'alert', e ? e.x : N / 2, e ? e.y : N / 2);
  }

  let sel = 0; const B = (a, v, t, k, d) => `<button data-m="ring" data-a="${a}" data-v="${v}" ${k ? `class="${k}" ` : ''}${d ? 'disabled' : ''}>${t}</button>`, info = k => `${K[k].d}\n${K[k].l.join('\n')}`;
  const rcard = r => {
    const e = who(r), t = r.to && byId(G.elves, r.to), cut = r.no > G.t, l = [info(r.k)];
    if (r.m0) l.push(`Плата: ${pay(r)} маны в месяц, растёт на 1 в год.`, 'Набеги сильнее: +1,5.', `Если снять: ${K[r.k].debt(years(r))}, у носителя усталость веков 80.`); if (e) l.push(`Носит: ${e.n}${t ? `. Через месяц: ${t.n}` : ''}.`); else if (r.u > G.t) l.push(`Носитель погиб. Выберите нового за ${daysOf(r.u - G.t)}.`); else l.push(cut ? `Надеть снова: через ${Math.ceil((r.no - G.t) / DAY)} мес.` : 'Плата: 3 маны в месяц, +1 каждый год.\nНабеги сильнее: +1,5.\nКольцо ждёт носителя.');
    const pickL = sel === r.id ? G.elves.filter(free).sort((a, b) => (b.wy || 0) - (a.wy || 0)).map(q => `<button class="rel" data-m="ring" data-a="to" data-v="${r.id}:${q.id}"><span>${q.n}<small>усталость веков ${Math.round(q.wy || 0)}</small></span><b>${e ? 'передать' : 'надеть'}</b></button>`).join('') : '';
    return `<div class="card flat"><h3>${K[r.k].n}</h3><small>${l.join('\n')}</small>${pickL}<div class="row">${cut ? '' : B('pick', r.id, sel === r.id ? 'Свернуть' : e ? 'Передать' : 'Выбрать носителя', e || sel === r.id ? '' : 'go', !!t)}${e ? B('off', r.id, 'Снять') : ''}</div></div>`;
  };
  function view() {
    const m = M(); if (!has(['rune', 6]) && !m.l.length && !m.w) return ''; let h = '<h3 class="rh">Великие кольца</h3>' + m.l.map(rcard).join('');
    if (m.w) { const w = m.w, e = byId(G.elves, w.e), no = noNight(), l = w.st !== 'work' ? ['Идёт ночь кольца. Отбейте набег, и чтобы никто не погиб.'] : [`Мастер: ${e ? e.n : 'нужен новый'}.`, `Готово месяцев: ${w.m} из ${YR1}.`, w.m < YR1 ? `Каждый месяц: ${w.mn} маны. ${purse()} Не хватит маны: месяц не в счёт.` : `Дальше ночь кольца.\nПоют: ${SING} эльфов.\nСразу придёт набег: в 1,5 раза сильнее обычного.\nВраг сейчас: сила ${Math.round(power().c * 1.5)}.\nПровал: если роща не отбилась или кто-то погиб. Кольцо уцелеет.`];
      h += `<div class="card flat"><h3>${K[w.k].n}: ${w.m < YR1 ? 'год у огня' : 'ночь кольца'}</h3><small>${l.join('\n')}</small>${!e && w.st === 'work' && !masters().length ? `<span class="lock">Нужен мастер с ремеслом ${SK}.</span>` : ''}${w.m >= YR1 && w.st === 'work' ? (no ? `<span class="lock">${no}.</span>` : '') + `<div class="row">${B('night', '', 'Начать ночь кольца', 'go', !!no)}</div>` : ''}</div>`; return h; }
    if (m.l.length >= MAX) return h; const st = steps(), ok = st.every(q => q[0]);
    h += `<div class="card flat"><h3>${m.l.length ? 'Ещё одно кольцо' : 'Путь к великому кольцу'}</h3><small>Готово шагов: ${st.filter(q => q[0]).length} из ${st.length}.</small>${st.map(q => !q[0] && q[3] ? `<button class="rel" ${q[3]}><span>○ ${q[1]}<small>${q[2]}</small></span><b>открыть</b></button>` : `<div class="th"><span>${q[0] ? '<s class="ck y"></s>' : '<s class="ck o"></s>'} ${q[1]}${q[0] ? '' : `<small>${q[2]}</small>`}</span></div>`).join('')}<small>Потом мастер год работает только над кольцом: ${mana()} маны каждый месяц. ${purse()}\nВ конце ночь кольца: поют ${SING} эльфов, у вас петь могут ${choir().length}. Сразу придёт сильный набег.\nМастер теряет: ремесло −3 навсегда.</small></div>`;
    for (const k in K) if (!m.l.some(r => r.k === k)) h += `<div class="card flat"><h3>${K[k].n}</h3><small>${info(k)}\nЕсли снять: ${K[k].debt(4)}.</small>${ok ? `<div class="row">${B('start', k, 'Начать работу', 'go')}</div>` : ''}</div>`; return h;
  }
  const line = () => worn().map(r => K[r.k].n);

  MODS.ring = {
    K, low: () => { const l = worn(), c = l.reduce((a, r) => a + pay(r), 0); return l.length > 0 && G.mana < c * 4; }, live: () => !!M() && (M().l.length > 0 || !!M().w), on, worn, start, night1, wear, off, view, steps, ready, noNight, noStart, pay, line, dew: () => on('dew'), has: e => !!(M() && M().l.some(r => r.e === e.id)), force: () => worn().length * 1.5, maker: e => { const w = M() && M().w; return !!w && w.st === 'work' && w.m < YR1 && w.e === e.id; },
    /* камень гномов уже лежит, а янтаря на кольцо мало: сама роща янтарь не тратит */
    saving: () => !!M() && !M().w && M().l.length < MAX && S().peak > 0 && S().amber <= amb(), t: { done1 },
    init(g) { g.gring ??= { l: [], w: null, by: [], rd: 0 }; g.wint ??= 0; g.wnx ??= 0; },
    month(m) {
      const q = M(); if (G.wint > 0 && !(m - 1 >= 10 || m === 1)) { G.wint--; if (!G.wint) say('Зима долга кончилась.', 'good'); }
      if (G.wnx) { G.wint = G.wnx; G.wnx = 0; let n = 0; for (const c of G.crop) if (c && c.g >= 0 && !CROPS[c.k].winter) { c.g = -1; c.e = 0; n++; } say(`Пришла зима долга, месяцев: ${G.wint}. Погибло посевов: ${n}.`, 'bad'); }
      for (const r of q.l) if (r.m0) {
        if (r.to) { const a = who(r), b = byId(G.elves, r.to); r.to = 0; if (b && !b.down) { if (a) a.wy = 80; putOn(r, b); say(`${K[r.k].n} теперь носит ${b.n}.`, '', b.x, b.y); } }
        const c = pay(r); r.m++; if (G.mana < c) off(r, 'погасло, маны не хватило'); else { G.mana -= c; if (G.mana < c * 4 && !(r.wr > G.t)) { r.wr = G.t + DAY * 6; say(`${K[r.k].n}: маны меньше чем на 4 месяца. Без неё кольцо погаснет, и придёт долг: ${K[r.k].debt(years(r))}.`, 'alert'); } }
      }
      const w = q.w; if (w && w.st === 'work' && w.m < YR1) { const e = byId(G.elves, w.e); if (!e) { const z = masters()[0]; w.e = z ? z.id : 0; w.s = 0; if (z) say(`Кольцо доделает ${z.n}.`, '', z.x, z.y); return; } const a = w.s >= NEED, b = G.mana >= w.mn; w.s = 0; if (a && b) { G.mana -= w.mn; w.m++; if (w.m === YR1) say(`${K[w.k].n}: год у огня позади. Можно начинать ночь кольца.`, 'good', e.x, e.y); } else jot(`${K[w.k].n}: месяц не идёт в счёт. ${a ? `Нужно маны: ${w.mn}` : `${e.n} мало ${gv(e, 'работал', 'работала')} у огня`}.`, e.x, e.y); }
    },
    slow(dt) {
      const q = M(); if (on('dew')) { for (const k of G.kids || []) k.b += dt; for (const e of G.elves) if (e.wnd && !e.down) e.wnd.left -= dt / DAY; } for (const r of q.l) if (r.m0) { const e = who(r); if (!e && r.e) { r.e = r.to = 0; r.u = G.t + DAY; say(`${K[r.k].n} без носителя. Выберите нового за месяц.`, 'alert'); } if (!r.e && r.u && r.u <= G.t) off(r, 'погасло без носителя'); else if (e && r.k0 !== r.e) { r.k0 = r.e; r.wy = e.wy || 0; } else if (e) e.wy = Math.min(e.wy || 0, r.wy); }
      const w = q.w; if (w && w.st === 'song') { if (!forge()) { done1(0); return; } if (w.p >= SING * 12 || G.t - w.t0 > DAY * .7) { w.st = 'raid'; for (const e of G.elves) if (e.ord && e.ord.k === 'gsing') { e.ord = null; e.job = null; } G.raidT = 1e12; w.x = 1; w.l0 = G.lost.length; raid(0); w.x = 0; } }
    },
    raided(win) { const q = M(), w = q.w; if (w && w.st === 'raid') done1(win && G.lost.length <= w.l0, win ? 'Погиб эльф' : 'Враги ушли с добычей'); if (q.rd && G.raidT < 1e11) { G.raidT = G.t + DAY * 2; G.warned = G.notch = 0; q.rd = 0; say('Туман рассеялся, и дорогу помнят. Ждите второй набег через 2 месяца.', 'warn'); } },
    big: () => M() && M().w && M().w.x ? 1.5 : 1,
    /* мастер у огня: вместо любого другого дела */
    job(e) { const w = M().w; return w && w.st === 'work' && w.m < YR1 && w.e === e.id && w.s < NEED + 10 && !G.foes.length && forge() ? { k: 'gwork' } : null; },
    obey(e, o) { return o.k === 'gsing' ? M().w && M().w.st === 'song' ? { k: 'gsing' } : (e.ord = null) : null; },
    run(e, j, dt, a) {
      if (j.k !== 'gwork' && j.k !== 'gsing') return false; const w = M().w, f = forge(); j.T = (j.T || 0) + dt; if (!w || !f) { a.fin(); return true; }
      if (j.k === 'gwork') { if (w.st !== 'work' || w.s >= NEED + 10 || j.T > 30) { a.fin(); return true; } if (!go(e, f.x + 1.5, f.y + 2.35, dt, .6)) return true; e.mv = 0; w.s += dt; learnSk(e, 'craft', dt * .3); return true; }
      if (w.st !== 'song') { a.fin(); return true; } const n = e.id * 2.399; if (!go(e, f.x + 1.5 + Math.cos(n) * 2.6, f.y + 1.6 + Math.sin(n) * 1.8, dt, .9) && j.T < 20) return true; e.mv = 0; e.singing = 1; w.p += dt; return true;
    },
    drawElf(c, e, fr, ax, ay) { if (!M()) return; const r = M().l.find(r => r.e === e.id && r.m0); if (!r) return; c.save(); c.translate(15 - ax, 37 - ay); c.fillStyle = K[r.k].c; c.strokeStyle = '#2a1636'; c.lineWidth = 1; c.beginPath(); c.arc(7, -9, 2.6, 0, 7); c.stroke(); c.fill(); c.restore(); },
    ui: {
      elf(e) { const r = M().l.find(r => r.e === e.id); return r ? `<div class="th"><span>${K[r.k].n}<small>${K[r.k].d}</small></span></div>` : ''; },
      act(a, v, C) {
        const [i, j] = String(v).split(':').map(Number), r = M().l.find(q => q.id === i), e = byId(G.elves, j);
        if (a === 'go') { C.open(v); return; }
        if (a === 'pick') { sel = sel === i ? 0 : i; return; }
        if (a === 'to' && r && e) { sel = 0; if (r.e) { r.to = e.id; C.toast(`${e.n} примет кольцо в новом месяце`, 'good'); return; } if (r.m0) { wear(r, e); return; } C.sure(K[r.k].n, `${info(r.k)}\nПлата: 3 маны в месяц, +1 каждый год.\nСнять без долга нельзя.${S().jew.some(q => q.e === e.id) ? '\nСвоё кольцо или венец вернётся в запас.' : ''}`, 'Надеть', () => wear(r, e)); return; }
        if (a === 'off' && r) { C.sure('Снять ' + low(K[r.k].n), `Долг: ${K[r.k].debt(years(r))}.\nУ носителя: усталость веков 80.\nНадеть снова: через год.`, 'Снять', () => { if (r.m0) off(r); }); return; }
        if (a === 'start') { const e = masters()[0]; if (noStart() || !e) return noStart(); C.sure(K[v].n, `Мастер: ${e.n}, целый год занят только кольцом.\nЦена: 3 слитка, горный камень и ${amb()} янтаря.\nЗа год: ${mana() * 12} маны. ${purse()}\nВ конце: ${SING} поющих эльфов (сейчас ${choir().length}) и сильный набег.`, 'Начать', () => start(v)); return; }
        if (a === 'night') { const no = noNight(); if (no) return no; C.sure('Ночь кольца', `Поют: ${SING} эльфов.\nСразу придёт набег силой ${Math.round(power().c * 1.5)}.\nНабег нужно отбить, и никто не должен погибнуть.`, 'Начать', night1); }
      }
    }
  };
}
