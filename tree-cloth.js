/* Песни леса: действия ветви «Узоры рук» (узлы cloth1..cloth4 из tree.js). Подключать после years.js.
   Всё лежит в G.sh: hue цвет рубах рощи (нет поля = у каждого свой), fest [{ id, s прочность, ry год последнего показа, by }] праздничный наряд,
     amu [{ id, b чары, by, y }] чары в янтаре, не больше AMAX, tpo полотно прежней рощи, которому ещё не нашлось стены.
   Гобелен это предмет комнаты tape: q.ev событие, q.t подпись. Срок зова озарения G.spark.callT.
   Чары из янтаря идут обычной работой cast с полем am (номер янтаря): без маны и отдыха голоса, сила как у первой ступени. */
{
  const S = () => G.sh, SP = () => G.spark, know = id => MODS.study.know(id), D = MODS.shop.DO, IT = MODS.room.IT, COLOR = MODS.shop.COLOR, low = t => t[0].toLowerCase() + t.slice(1);
  const need = (t, n, h) => h >= n ? '' : `Нужно ${t}: ${n}, есть ${Math.floor(h)}`, B = (a, v, t, k, d) => `<button data-m="cloth" data-a="${a}" data-v="${v}" ${k ? `class="${k}" ` : ''}${d ? 'disabled' : ''}>${t}</button>`;

  /* ---------- Травяные краски ---------- */
  const HUE = ['Мак', 'Янтарь', 'Василёк', 'Ежевика', 'Мята', 'Шиповник'], WORN = 25;
  const paint = () => { const h = S().hue; for (const c of S().wear) c.c = h == null ? (c.e || c.id) % COLOR.length : h; };
  { const f = D.shirt.fin; D.shirt.fin = e => { f(e); if (S().hue != null) paint(); }; }
  const gala = () => S().fest.find(q => q.ry !== year());
  D.fest = {
    at: 'loom', n: 'Праздничный наряд', w: 'craft', t: 24, ask: 1, hid: () => !know('cloth1'), max: () => 1,
    no: () => S().fest.length ? `Наряд уже есть. Праздников он ещё прослужит: ${Math.ceil(S().fest[0].s / WORN)}` : need('волокна', 4, S().fib) || need('шерсти', 2, G.wool) || need('ягод', 5, G.pan.berry || 0),
    d: () => 'Цена: 4 волокна, 2 шерсти, 5 ягод.\nПраздник без новинок: радость полная, а не половина.\nНадевают: раз в год.\nСлужит: 4 праздника.', u: 'Праздник без новинок: радость полная, а не половина.',
    fin(e) { if (D.fest.no()) return; S().fib -= 4; G.wool -= 2; G.pan.berry -= 5; sumFood(); S().fest.push({ id: G.nid++, s: 100, ry: 0, by: e.n }); say(`${e.n} ${gv(e, 'сшил', 'сшила')} праздничный наряд. Его наденут на праздник, где нет других новинок.`, 'good', e.x, e.y); }
  };
  /* праздник без песни, образа и вина впервые: надевают наряд, если в этом году его ещё не видели */
  const feast = () => { const q = gala(); if (!q) return ''; q.ry = year(); q.s -= WORN; if (q.s > 0) return 'Надели праздничный наряд.'; S().fest = S().fest.filter(z => z !== q); return 'Надели праздничный наряд. Это был его последний праздник.'; };

  /* ---------- Тканая память ---------- */
  const one = t => { const s = String(t || '').replace(/\.$/, ''); return s.length < 71 ? s : s.split('. ')[0]; };
  const word = q => {
    const t = { found: () => q.n && q.n.length > 1 ? `${q.n[0]} и ${q.n[1]} пришли в лес` : q.n && q.n.length ? `${q.n[0]} у Сердца рощи` : '', sung: () => BUILD[q.b] && q.b !== 'room' ? `Выросло: ${BUILD[q.b].n}` : '',
      dead: () => `${q.n} ${q.how === 'hung' ? gv(q, 'умер от голода', 'умерла от голода') : q.how === 'gift' ? gv(q, 'отдан корням', 'отдана корням') : gv(q, 'погиб', 'погибла')}`, raid: () => `Набег, чужаков ${q.c}${q.win ? ', мы отбились' : ''}`, left: () => `${q.n} ${gv(q, 'ушёл', 'ушла')} из рощи`,
      folk: () => `Нас стало ${q.c}`, trek: () => one(q.s), beast: () => `Чудовище: ${q.n}`, bend: () => one(q.s), kid: () => one(q.s), root: () => `Корни прежней рощи: ${q.n}` }[q.k], s = t ? t().replace(/["<>&]/g, '') : '';
    return s && s.length < 71 ? s + (q.t > 2 && !/ году /.test(s) ? `, год ${dateOf(q.t).y}` : '') : '';
  };
  const tapes = () => G.blds.flatMap(b => b.it || []).filter(q => q.k === 'tape'), evs = () => { const had = new Set(tapes().map(q => q.ev)), l = []; for (const q of (G.saga || []).slice().sort((a, b) => b.w - a.w || b.t - a.t)) { const t = word(q); if (t && !had.has(t)) { had.add(t); l.push(t); } } return l.slice(0, 8); };
  IT.tape = { n: 'Гобелен', w: 1, l: 14, g: 'deco', bt: 2, pass: 1, hang: 1, hide: () => !know('cloth2'), cost: t => S().fib >= 6 && G.wool >= 2 && (t || (S().fib -= 6, G.wool -= 2, true)), lack: () => (need('волокна', 6, S().fib) || need('шерсти', 2, G.wool)) + '.', d: 'Событие рощи, вытканное на полотне. Событие выбираете вы.\nВисит на верхней стене и не занимает пол.\nКрасота комнаты: +2.\nСледующая роща: найдёт полотно на пепелище.\nЦена: 6 волокна, 2 шерсти.' };
  /* что соткать, выбирают там же, где стену */
  const EV = 'ev:', pickEv = p => { const l = evs(); if (!l.some(t => EV + t === p.v)) p.v = l.length ? EV + l[0] : ''; return l; };
  const last = () => { const l = tapes().filter(q => q.p >= 1).sort((a, b) => b.id - a.id)[0]; return l ? l.ev : ''; };
  const hang = () => {
    const R = MODS.room.api, l = G.blds.filter(b => b.k === 'room' && b.st === 'done' && b.fl && MODS.crown.ok(b)).sort((a, b) => (b.as && b.as.hall ? 1 : 0) - (a.as && a.as.hall ? 1 : 0) || a.id - b.id); if (!S().tpo) return;
    for (const b of l) { const i = b.fl.find(i => !R.cant1(b, 'tape', i)); if (i == null) continue; const o = S().tpo; S().tpo = null; b.it.push({ id: G.nid++, k: 'tape', i, p: 1, pd: 1, q: 1, ev: o.ev, t: o.t || `Гобелен рощи «${o.nm}»: ${o.ev}`, old: 1, bn: 'Соткан до нас', y: o.y }); R.calc(b); say(`Полотно прежней рощи повесили. ${R.name(b)}: красота +2.`, 'good', b.cx, b.cy); return; }
  };

  /* ---------- Янтарный голос ---------- */
  const AMAX = 2, VOX = { grow: 'рост', moon: 'исцеление', beast: 'зов зверя' }, amuN = () => S().amu.length;
  for (const b in VOX) {
    const k = 'vox_' + b, q = SPELL[b]; D[k] = {
      at: 'amber', n: `Янтарь: ${VOX[b]}`, w: 'craft', t: 40, ask: 1, hid: () => !know('cloth3'), max: () => Math.max(1, AMAX - amuN()), who: e => knows(e, b) > 0,
      no: () => amuN() >= AMAX ? `В роще уже ${AMAX} голоса в янтаре, больше не удержать` : !G.elves.some(e => knows(e, b)) ? `Песню «${q.n}» в роще никто не знает` : need('янтаря', 2, S().amber) || need('маны', q.mana * 2, G.mana),
      d: () => `Чары внутри: ${low(q.n)}.\nРазбить может любой эльф: один раз, без маны.\nЦена: 2 янтаря и ${q.mana * 2} маны.\nВ роще: ${amuN()} из ${AMAX}.`, u: `Чары «${q.n}» для любого эльфа, один раз.`,
      fin(e) { if (D[k].no() || !knows(e, b)) return; S().amber -= 2; G.mana -= q.mana * 2; S().amu.push({ id: G.nid++, b, by: e.n, y: year() }); if (amuN() >= AMAX) unorder(); say(`${e.n} ${gv(e, 'запечатал', 'запечатала')} песню в янтаре: ${VOX[b]}. Разбить её может любой эльф, кнопка в его карточке.`, 'good', e.x, e.y); }
    };
  }
  const unorder = () => { for (const b in VOX) delete S().ord['vox_' + b]; };
  /* янтарь, к которому ещё никто не идёт */
  const spareA = (b, e) => S().amu.find(a => a.b === b && !G.elves.some(q => q !== e && [q.job, q.ord].some(j => j && j.am === a.id)));
  const smash = (e, b, t) => { const a = spareA(b, e), j = a && { k: 'cast', b, am: a.id, id: t.id, i: t.i, x: t.x, y: t.y }; return deaf(e) || (!a ? 'Этого янтаря больше нет' : SPELL[b].ok(j) || give(e, j)); };
  const useA = (e, id) => { const a = S().amu.find(q => q.id === id); S().amu = S().amu.filter(q => q !== a); say(`${e.n} ${gv(e, 'разбил', 'разбила')} янтарь. Песня: ${VOX[a.b]}.`, 'good', e.x, e.y); };

  /* ---------- Зов озарения ---------- */
  const CALL = { mana: 100, amber: 4, gap: 3 };
  const callNo = e => { const m = SP().mood; return m ? `Озарение уже пришло: ${m.n}` : SP().callT > G.t ? `Озарение звали недавно. Снова через ${Math.max(1, Math.ceil((SP().callT - G.t) / DAY))} мес` : e.sk[e.call] < 10 ? `Навык призвания: ${e.sk[e.call] | 0}, нужно 10` : refuse(e) || (e.pack ? `${e.n} собирается уходить` : G.foes.length ? 'Сначала прогоните чужаков' : e.mal > 40 ? `Истощение: ${Math.round(e.mal)}. Нужно не больше 40` : !MODS.spark.t.fit10(e) ? `${e.n} сейчас занят${e.f ? 'а' : ''}` : need('маны', CALL.mana, G.mana) || need('янтаря', CALL.amber, S().amber)); };
  const GIFT1 = { craft: 'дивное оружие или кора', guard: 'дивный лук или клинок', sing: 'песня, которая не приедается', art: 'образ, который не приедается', cook: 'сытость обедов +10%', garden: 'сорт колоса, еда +30 в год', beast: 'зверь из леса, друг рощи', study: 'ступень песни или 100 знаний' };
  const summon1 = e => { const no = callNo(e); if (no) return no; G.mana -= CALL.mana; S().amber -= CALL.amber; SP().callT = G.t + YEAR * CALL.gap; MODS.spark.t.kindle(e).call = 1; return ''; };

  MODS.cloth = {
    feast, gala, weave: (b, p) => { const q = b.it[b.it.length - 1]; q.ev = String(p.v).slice(EV.length); q.t = 'Гобелен: ' + q.ev; p.v = ''; pickEv(p); }, last, smash, useA,
    /* почему работа cast с янтарём не удалась */
    amuNo: j => S().amu.some(a => a.id === j.am) ? SPELL[j.b].ok(j) : 'Янтарь уже разбит',
    /* полотно из прошлой партии нашли в походе */
    found() { const p = G.past; if (!p || !p.tp) return ''; S().tpo = { ev: p.tp, nm: p.nm, y: p.y }; const t = ` Найдено полотно: ${p.tp}. Его повесят на верхнюю стену комнаты.`; hang(); return t; },
    /* комнаты не стало или стена коротка: полотно прежней рощи ждёт другой стены, повесит month() */
    keep(q) { if (q.k !== 'tape' || !q.old) return false; S().tpo = { ev: q.ev, t: q.t, y: q.y }; say('Полотно прежней рощи сняли. Ему найдут другую верхнюю стену.', ''); return true; },
    init(g) { const s = g.sh; if (s) { s.fest ??= []; s.amu ??= []; } },
    month() { if (S().tpo) hang(); if (amuN() >= AMAX) unorder(); },
    /* дела по заказу для вкладки «Ремесло» */
    list: at => Object.keys(D).filter(k => D[k].ask && D[k].at === at && !D[k].hid()),
    ui: {
      hue: () => know('cloth1') ? `<div class="card flat"><h3>Цвет рубах</h3><small>Рубах: ${S().wear.length}. Новые сошьют выбранного цвета.</small><div class="row wrap">${HUE.map((n, i) => B('hue', i, `<i style="display:inline-block;width:14px;height:14px;border-radius:7px;margin-right:6px;vertical-align:-2px;background:${COLOR[i]}"></i>${n}`, S().hue === i ? 'sel' : '')).join('')}${B('hue', 'no', 'У каждого свой', S().hue == null ? 'sel' : '')}</div></div>` : '',
      evChips: p => pickEv(p).map(t => ['v', EV + t, t, 'Событие']),
      evBad: p => pickEv(p).length ? '' : 'Все события рощи уже вытканы',
      elf(e) {
        let h = ''; const l = Object.keys(VOX).filter(b => S().amu.some(a => a.b === b)), no = l.length && deaf(e);
        if (l.length) h += `<h3 class="rh">Голос в янтаре</h3><div class="row wrap">${l.map(b => { const n = no || !spareA(b, e) && 'Этот янтарь уже несут'; return B('smash', e.id + ':' + b, `Разбить янтарь: ${VOX[b]}<small>${n || 'без маны, один раз'}</small>`, '', !!n); }).join('')}</div>`;
        if (know('cloth4') && GIFT1[e.call] && !(SP().mood && SP().mood.e === e.id)) { const n = callNo(e); h += `<div class="card flat"><h3>Зов озарения</h3><small>Мастер попросит странного и создаст лучшее в жизни.\nВыйдет: ${GIFT1[e.call]}.\nЦена: ${CALL.mana} маны и ${CALL.amber} янтаря.</small>${n ? `<span class="lock">${n}.</span>` : ''}<div class="row">${B('call', e.id, 'Звать озарение', 'go', !!n)}</div></div>`; }
        return h;
      },
      act(a, v, C) {
        if (a === 'hue') { if (!know('cloth1')) return; if (v === 'no') delete S().hue; else S().hue = +v; paint(); C.toast(v === 'no' ? 'Рубахи снова разные' : `Цвет рубах: ${low(HUE[+v])}`, 'good'); return; }
        if (a === 'smash') { const [id, b] = v.split(':'), e = byId(G.elves, +id); if (!e) return; const no = deaf(e) || (spareA(b, e) ? '' : 'Этого янтаря больше нет'); if (no) return no; C.startPut({ m: 'cast', id: e.id, b, am: 1 }); return; }
        if (a === 'call') {
          const e = byId(G.elves, +v); if (!e || !know('cloth4')) return; const no = callNo(e); if (no) return no; const old = e.call === 'garden' && SP().list.some(q => q.w === 'garden' && !q.old);
          C.sure(`Звать озарение: ${e.n}`, `Выйдет: ${GIFT1[e.call]}.\nЦена: ${CALL.mana} маны и ${CALL.amber} янтаря.\nПросьбы мастера: ${e.sk[e.call] >= 14 ? 3 : 2}, срок 2 месяца.${old ? '\nПрежний сорт сменится новым, еды от этого не прибавится.' : ''}\nНе поможете: настроение −15 на год${hasT(e, 'proud') || hasT(e, 'old') ? ', и мастер может уйти' : ''}.\nСнова позвать: через ${CALL.gap} года.`, 'Звать', () => { const n = summon1(e); if (n) C.toast(n, 'bad'); });
        }
      }
    },
    t: { evs, word, paint, callNo, summon1, spareA, hang, tapes, VOX, AMAX, HUE, CALL }
  };
}
