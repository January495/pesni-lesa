/* Песни леса: кто где спит (просьба Егора, 28.12.2026).
   Образцы: владелец кровати в RimWorld, назначенная спальня в Dwarf Fortress. Игрок назначает эльфа в дом, остальные выбирают сами.
   Эльф: e.bed дом, который назначил игрок, e.bdt когда назначен. G.gone хранит своих эльфов целиком, место за ушедшим в поход остаётся.
   e.bi ложе в этом доме, если игрок выбрал именно его (Егор, 28.12.2026: назначать касанием кровати).
   Закрытая комната (узел home6, b.own) главнее: чужих туда не назначают. */
{
  const IT = MODS.room.IT || MODS.room.api.IT;
  const homeOf = e => e.home && byId(G.blds, e.home), usable = b => bedsOf(b) > 0 && MODS.crown.ok(b), low = t => t[0].toLowerCase() + t.slice(1);
  const name0 = b => b.k === 'room' ? MODS.room.api.name(b) : BUILD[b.k].n, names = l => l.map(e => e.n).join(', '), list = () => G.blds.filter(b => bedsOf(b) > 0);
  /* одинаковые дома различаем номером: «Шалаш 2» */
  const nameOf = b => { const n = name0(b), l = list().filter(q => name0(q) === n); return l.length > 1 && l.includes(b) ? `${n} ${l.indexOf(b) + 1}` : n; };
  const pins = b => [...G.elves, ...G.gone.map(g => g.e)].filter(e => e.bed === b.id).sort((p, q) => (p.bdt || 0) - (q.bdt || 0) || p.id - q.id);
  const fits = (b, e) => pins(b).indexOf(e) < bedsOf(b);
  /* дом, где эльф обязан спать, или 0: дом недоступен, закрыт или лож стало меньше */
  const pin = e => { const b = e.bed && byId(G.blds, e.bed); return b && usable(b) && !MODS.homes.shut(b, e) && fits(b, e) ? b.id : 0; };
  const drop = e => { delete e.bed; delete e.bdt; delete e.bi; };
  /* ложе: дом, к которому эльф приписан (назначен или хозяин), готовые ложа дома, кому отдано ложе */
  const seatB = e => e.bed || MODS.homes.mine(e), isBed = q => q.p >= 1 && !!IT[q.k].beds, cellsQ = q => Array.from({ length: IT[q.k].beds }, (_, x) => q.i + x);
  const held = (b, q) => [...G.elves, ...G.gone.map(g => g.e)].filter(e => e.bi === q.id && seatB(e) === b.id).sort((p, z) => (p.bdt || 0) - (z.bdt || 0) || p.id - z.id);
  /* кто на какой клетке спит: сначала назначенные на ложе, потом их пары рядом, потом остальные. Никто не назначен на ложе: null, решает room.js */
  const seats = b => {
    const L = G.elves.filter(e => e.home === b.id).sort((p, q) => p.id - q.id); if (!b.it || !L.some(e => e.bi && seatB(e) === b.id)) return null; const o = new Map(), used = new Set(), Q = b.it.filter(isBed);
    const take = (e, q) => { const c = cellsQ(q).find(i => !used.has(i)); if (c == null) return false; used.add(c); o.set(e.id, c); return true; };
    for (const q of Q) for (const e of held(b, q)) if (L.includes(e)) take(e, q);
    for (const e of L) { const m = mateOf(e); if (!o.has(e.id) && m && !e.apart && o.has(m.id)) take(e, Q.find(q => cellsQ(q).includes(o.get(m.id)))); }
    for (const e of L) if (!o.has(e.id)) Q.some(q => take(e, q)); return o;
  };
  const sleeps = (b, q) => G.elves.filter(e => { if (e.home !== b.id) return false; const c = MODS.room.bedAt(e, b); return cellsQ(q).includes(ix(c.x | 0, c.y | 0)); });
  /* пара входит вдвоём, если второму хватает места и ему не назначен другой дом */
  const pair = (b, e) => { const m = mateOf(e); return m && !e.apart && !m.bed && !MODS.homes.mine(m) && pins(b).length + 2 <= bedsOf(b) ? [e, m] : [e]; };
  const no = (b, e) => MODS.homes.mine(e) ? (o => o === b.id ? `${e.n} и так ${gv(e, 'хозяин', 'хозяйка')} этой комнаты` : `У ${gv(e, 'него', 'неё')} именная комната. Сначала сделайте её общей`)(MODS.homes.mine(e)) : MODS.homes.shut(b, e) ? 'Комната закрыта для чужих. Сначала сделайте её общей' : !bedsOf(b) ? 'Здесь негде спать' : !MODS.crown.ok(b) ? 'Сюда сейчас не попасть' : e.bed !== b.id && pins(b).length >= bedsOf(b) ? 'Все места здесь назначены. Сначала снимите кого-нибудь' : '';
  /* кто уступит место: выбравшие сами, пара назначенного последней, новички раньше старожилов */
  const guests = (b, keep = []) => G.elves.filter(q => q.home === b.id && !keep.includes(q) && pin(q) !== b.id).sort((p, q) => { const w = e => { const m = mateOf(e); return m && !e.apart && (m.bed === b.id || keep.includes(m)) ? 1 : 0; }; return w(p) - w(q) || q.id - p.id; });
  const settle1 = () => {
    const out = [];
    for (const e of G.elves) { const id = pin(e); if (!id || e.home === id) continue; const b = byId(G.blds, id); if (room(b) <= 0) { const q = guests(b)[0]; if (!q) continue; q.home = 0; out.push(q); } e.home = id; }
    for (const q of out) q.home = homeFor(q); return out;
  };
  const assign = (b, e) => { const w = no(b, e); if (w) return w; for (const q of pair(b, e)) { if (q.bed !== b.id) delete q.bi; q.bed = b.id; q.bdt = G.t; } settle1(); return ''; };
  /* отдать ложе q: пара ложится вдвоём на двойное, прежний хозяин ложа уступает и, если в доме нет места, ищет другой дом */
  const giveBed = (b, q, e) => {
    const own = MODS.homes.mine(e) === b.id, w = own || e.bed === b.id ? '' : no(b, e), cap = IT[q.k].beds, m = mateOf(e); if (w && !/^Все места/.test(w)) return w;
    const put = l => {
      const H = held(b, q).filter(z => !l.includes(z)), out = H.slice(0, Math.max(0, H.length + l.length - cap)), P = pins(b).filter(z => !l.includes(z)).length, extra = own ? 0 : Math.max(0, P + l.length - bedsOf(b)); if (extra > out.length) return false;
      out.forEach((z, i) => i < extra ? drop(z) : delete z.bi); for (const z of l) { if (!own) { z.bed = b.id; z.bdt = G.t; } z.bi = q.id; } settle1(); for (const z of out) if (!z.home) z.home = homeFor(z); return true;
    };
    const two = cap > 1 && m && !e.apart && G.elves.includes(m) && !m.bi && (own ? MODS.homes.mine(m) === b.id : !MODS.homes.mine(m) && (!m.bed || m.bed === b.id));
    return two && put([e, m]) || put([e]) ? '' : w || 'Все места здесь назначены. Сначала снимите кого-нибудь';
  };
  /* проба: что выйдет из назначения. Состояние возвращается как было */
  const tryBed = (b, q, e) => {
    const K = ['home', 'bed', 'bdt', 'bi'], A = [...G.elves, ...G.gone.map(g => g.e)], S = A.map(z => K.map(k => z[k])), w = giveBed(b, q, e), l = A.filter(z => z.bi === q.id && (z === e || mateOf(e) === z)), out = A.filter((z, i) => !l.includes(z) && S[i][0] && z.home !== S[i][0]), bad = out.filter(z => !z.home).length;
    A.forEach((z, i) => K.forEach((k, j) => { if (S[i][j] === undefined) delete z[k]; else z[k] = S[i][j]; })); return { w, l, out, bad };
  };
  /* кто потеряет ложе, если назначить e в b: места считаем без тех, кто переезжает */
  const pushed = (b, e) => { const l = pair(b, e), inn = l.filter(q => q.home !== b.id), n = Math.max(0, inn.length - room(b)), out = guests(b, l).slice(0, n), free = G.blds.reduce((s, q) => s + (q === b || !usable(q) ? 0 : Math.max(0, bedsOf(q) - G.elves.filter(z => z.home === q.id && !l.includes(z)).length)), 0); return { l, out, bad: Math.max(0, out.length - free) }; };

  let openB = 0, openE = 0, openQ = 0;
  const B = (a, v, t, c = '') => `<button data-m="bed" data-a="${a}" data-v="${v}" class="${c}">${t}</button>`;
  const rel = (a, v, t, s, r, on) => `<button class="rel${on ? ' sel' : ''}" data-m="bed" data-a="${a}" data-v="${v}" aria-pressed="${!!on}"><span>${t}<small>${s}</small></span><b>${r}</b></button>`;
  const whereT = (e, b) => { const h = homeOf(e); return h === b ? e.bed === b.id ? 'спит здесь, назначили вы' : `спит здесь, место ${gv(e, 'выбрал', 'выбрала')} ${gv(e, 'сам', 'сама')}` : !h ? 'спит под открытым небом' : `${nameOf(h).includes(e.n) ? 'спит в своём доме' : `где спит: ${low(nameOf(h))}`}${e.bed ? ', назначили вы' : ''}`; };
  /* назначить или, если для кого-то не останется ложа, сперва спросить */
  const ask = (b, e, C, done) => {
    const w = no(b, e); if (w) return w; const q = pushed(b, e), go = () => { const r = assign(b, e); if (r) C.toast(r, 'bad'); else { C.toast(`${q.l.map(z => z.n).join(' и ')} теперь ${q.l.length > 1 ? 'спят' : 'спит'} здесь: ${low(nameOf(b))}${q.out.length && !q.bad ? `. Место ${q.out.length > 1 ? 'сменят' : 'сменит'}: ${names(q.out)}` : ''}`, 'good'); if (done) done(); } C.repaint(); };
    if (!q.bad) return void go(); C.sure('Назначить место', `Сюда: ${q.l.map(z => z.n).join(' и ')}.\nУступят место: ${names(q.out)}.\nОстанутся без ложа: ${q.bad}.`, 'Назначить', go);
  };
  const askBed = (b, q, e, C, done) => {
    const t = tryBed(b, q, e); if (t.w) return t.w; const two = t.l.length > 1, go = () => { const r = giveBed(b, q, e); if (r) C.toast(r, 'bad'); else { C.toast(`${t.l.map(z => z.n).join(' и ')} теперь ${two ? 'спят' : 'спит'} на этом ложе${t.out.length && !t.bad ? `. Дом ${t.out.length > 1 ? 'сменят' : 'сменит'}: ${names(t.out)}` : ''}`, 'good'); if (done) done(); } C.repaint(); };
    if (!t.bad) return void go(); C.sure('Назначить ложе', `Сюда: ${t.l.map(z => z.n).join(' и ')}.\nУступят место: ${names(t.out)}.\nОстанутся без ложа: ${t.bad}.`, 'Назначить', go);
  };
  /* в карточке кровати: чьё это ложе и кого на него назначить */
  const bedUi = (q, b) => {
    if (!isBed(q) || b.st !== 'done' || !bedsOf(b)) return ''; const H = held(b, q), S = sleeps(b, q), op = openQ === q.id, off = H.filter(e => !G.elves.includes(e)), auto = S.filter(e => !H.includes(e));
    let h = `<small>${H.length ? `Назначили вы: ${names(H)}.` : ''}${off.length ? ` В пути: ${names(off)}.` : ''}${auto.length ? `${H.length ? ' ' : ''}Сейчас здесь ${auto.length > 1 ? 'спят' : 'спит'}: ${names(auto)}.` : ''}${!H.length && !auto.length ? 'Ложе свободно.' : ''}</small><div class="row">${B('bopen', q.id, op ? 'Свернуть' : H.length ? 'Сменить эльфа' : 'Назначить эльфа', op ? '' : 'go')}</div>`; if (!op) return h;
    const w = e => H.includes(e) ? off.includes(e) ? 'в пути' : 'это ложе, назначили вы' : S.includes(e) ? 'спит на этом ложе' : e.home === b.id ? 'спит в этом доме на другом ложе' : whereT(e, b), rank = e => H.includes(e) ? 0 : S.includes(e) ? 1 : e.home === b.id ? 2 : 3;
    return h + [...(b.own ? G.elves.filter(e => b.own.includes(e.id)) : G.elves), ...off].sort((p, z) => rank(p) - rank(z) || p.id - z.id).map(e => rel('bed', `${b.id}:${e.id}:${q.id}`, e.n, w(e), H.includes(e) ? 'снять' : 'назначить', H.includes(e))).join('');
  };
  { const was = MODS.room.itemUi; MODS.room.itemUi = (q, b) => (was ? was(q, b) || '' : '') + bedUi(q, b); }
  const show = (b, C) => { C.setLv(b.lv | 0); const s = { t: 'bld', id: b.id }, c = ctr(b); C.open('sel'); C.sel = s; C.repaint(); C.lookAt(c.x, flatY(c.y)); };
  const at = p => { const x = p.x | 0, y = p.y | 0, L = typeof VL === 'undefined' ? 0 : VL, l = list().filter(b => (b.lv | 0) === L), d = b => { const c = ctr(b); return Math.hypot(c.x - p.x, flatY(c.y) - .5 - p.y); }; return l.find(b => cellsOf(b).some(c => c[0] === x && flatY(c[1]) === flatY(y))) || l.filter(b => b.k !== 'room' && d(b) < 1.4).sort((a, b) => d(a) - d(b))[0] || null; };

  MODS.bed = {
    pin, pins, assign, drop, pushed, settle1, giveBed, held, sleeps,
    /* клетка ложа для room.js или null */
    cell(e, b) { const s = seats(b); return s ? s.get(e.id) ?? null : null; },
    slow() {
      const lost = [];
      for (const e of G.elves) if (e.bed) { const b = byId(G.blds, e.bed); if (!b) { lost.push(e); drop(e); } else if (MODS.homes.mine(e)) { delete e.bed; delete e.bdt; } else if (MODS.homes.shut(b, e)) drop(e); }
      for (const e of G.elves) if (e.bi) { const b = byId(G.blds, seatB(e)); if (!b || !b.it || !b.it.some(q => q.id === e.bi && isBed(q))) delete e.bi; }
      if (lost.length) say(`${names(lost)}: назначенного дома больше нет. Место ${lost.length > 1 ? 'выберут сами' : `выберет ${gv(lost[0], 'сам', 'сама')}`}.`, 'warn', lost[0].x, lost[0].y);
      if (G.elves.some(e => e.bed)) settle1();
    },
    /* карточка дома: кто живёт и кого сюда назначить */
    card(b, head) {
      const l = G.elves.filter(e => e.home === b.id), n = bedsOf(b), P = pins(b), off = P.filter(e => !G.elves.includes(e)), late = P.filter(e => !off.includes(e) && !fits(b, e)), op = openB === b.id;
      let h = `<div class="card flat"><h3>${head ? `${head}: ` : 'Живут: '}${l.length} из ${n}</h3>${l.length ? `<div class="row wrap">${l.map(e => `<button data-e="${e.id}">${e.n}${e.bed === b.id ? '<small>назначили вы</small>' : ''}</button>`).join('')}</div>` : ''}`;
      if (off.length) h += `<small>${names(off)}: в пути, место ждёт.</small>`; if (late.length) h += `<small>${names(late)}: лож не хватает, пока спят в другом месте.</small>`;
      if (b.own) return h + (head ? '<small>Комната закрыта для чужих.</small>' : '') + '</div>';
      if (n && !op) h += `<small>${P.length ? '' : 'Эльфы выбирают место сами. '}${l.length < n ? `Свободно мест: ${n - l.length}.` : 'Свободных мест нет.'}</small>`;
      if (n || P.length) h += `<div class="row">${B('open', b.id, op ? 'Свернуть' : 'Назначить, кто здесь спит')}${head ? B('see', b.id, 'Показать') : ''}</div>`;
      if (op) { const all = [...G.elves, ...off].sort((p, q) => (q.bed === b.id) - (p.bed === b.id) || (q.home === b.id) - (p.home === b.id) || p.id - q.id); h += `<small>Назначено: ${P.length} из ${n}. Остальные места эльфы займут сами.</small>` + all.map(e => rel('tog', b.id + ':' + e.id, e.n, off.includes(e) ? 'в пути, место ждёт' : whereT(e, b), e.bed === b.id ? 'снять' : 'назначить', e.bed === b.id)).join(''); }
      return h + '</div>';
    },
    ui: {
      line(e) {
        const h = homeOf(e), own = MODS.homes.mine(e), op = openE === e.id, wait = e.bed && e.bed !== e.home && byId(G.blds, e.bed);
        let s = rel('elf', e.id, 'Где спит', `${h ? nameOf(h) : 'Под открытым небом'}${own ? ', именная комната' : wait ? `. Назначенный дом недоступен: ${low(nameOf(wait))}` : e.bed ? `${e.bi ? ', своё ложе' : ''}, назначили вы` : h ? `, ${gv(e, 'выбрал сам', 'выбрала сама')}` : ''}`, op ? 'свернуть' : 'сменить'); if (!op) return s;
        const l = list(); s += `<div class="card flat">${l.length ? l.map(b => { const q = G.elves.filter(z => z.home === b.id && z !== e), f = bedsOf(b) - q.length - (b === h ? 1 : 0); return rel('put', b.id + ':' + e.id, nameOf(b), `${q.length ? `Спят: ${names(q)}. ` : ''}Свободно: ${Math.max(0, f)}.`, e.bed === b.id ? 'назначен' + gv(e, '', 'а') : b === h ? 'спит здесь' : 'сюда', e.bed === b.id); }).join('') : '<p>Спать пока негде. Вырастите шалаш или поставьте ложе в комнате.</p>'}<div class="row">${l.length ? B('map', e.id, 'Указать на карте') : ''}${e.bed ? B('free', e.id, gv(e, 'Пусть выбирает сам', 'Пусть выбирает сама')) : ''}</div></div>`; return s;
      },
      page() {
        const l = list(), out = G.elves.filter(e => !e.home), k = G.elves.filter(e => e.bed).length;
        return ['Кто где спит', `<p>Мест для сна: ${l.reduce((s, b) => s + bedsOf(b), 0)}, эльфов: ${G.elves.length}. Назначено вами: ${k}.</p>${out.length ? `<div class="card flat bad"><h3>Под открытым небом: ${out.length}</h3><div class="row wrap">${out.map(e => `<button data-e="${e.id}">${e.n}</button>`).join('')}</div></div>` : ''}${l.map(b => MODS.bed.card(b, nameOf(b))).join('')}`];
      },
      act(a, v, C) {
        const [x, y, z] = String(v || '').split(':'), b = byId(G.blds, +x), who = i => byId(G.elves, +i);
        if (a === 'open') { openB = openB === +x ? 0 : +x; return; } if (a === 'elf') { openE = openE === +x ? 0 : +x; return; } if (a === 'see' && b) return void show(b, C);
        if (a === 'bopen') { openQ = openQ === +x ? 0 : +x; return; }
        if (a === 'bed' && b) { const e = who(y) || (G.gone.find(g => g.e.id === +y) || {}).e, q = b.it.find(i => i.id === +z); if (!e || !q || !isBed(q)) return; if (held(b, q).includes(e)) { if (e.bed) drop(e); else delete e.bi; C.toast(`${e.n}: ложе выберет ${gv(e, 'сам', 'сама')}`, 'good'); return; } return askBed(b, q, e, C, () => { openQ = 0; }); }
        if (a === 'free') { const e = who(x); if (e) { drop(e); C.toast(`${e.n}: место для сна выберет ${gv(e, 'сам', 'сама')}`, 'good'); } return; }
        if (a === 'tog' && b) { const e = who(y) || (G.gone.find(g => g.e.id === +y) || {}).e; if (!e) return; if (e.bed === b.id) { drop(e); C.toast(`${e.n}: место для сна выберет ${gv(e, 'сам', 'сама')}`, 'good'); return; } return ask(b, e, C); }
        if (a === 'put' && b) { const e = who(y); if (!e) return; if (e.bed === b.id) { openE = 0; return; } return ask(b, e, C, () => { openE = 0; }); }
        if (a === 'map') { const e = who(x); if (e) C.startPut({ m: 'mod', mod: 'bed', id: e.id }); }
      },
      tap(p, q, C) {
        const e = byId(G.elves, p.id), b = at(q); if (!e) return C.endPut(); if (!b) return C.toast('Здесь негде спать', 'bad');
        const back = () => { openE = 0; C.endPut(); C.open('sel'); C.sel = { t: 'elf', id: e.id }; }, i = ix(q.x | 0, (b.lv | 0) * N + flatY(q.y | 0)), it = b.k === 'room' && b.it.find(z => isBed(z) && cellsQ(z).includes(i)), r = it ? held(b, it).includes(e) ? (back(), C.repaint(), '') : askBed(b, it, e, C, back) : e.bed === b.id ? (back(), C.repaint(), '') : ask(b, e, C, back); if (r) C.toast(r, 'bad');
      },
      putInfo(p) { const e = byId(G.elves, p.id); return { bad: 1, soft: 1, t: 'Место для сна', d: `Коснитесь дома или самого ложа, где будет спать ${e ? e.n : 'эльф'}. Подходящие дома подсвечены.` }; },
      steps: () => ['Отмена', 'Коснитесь дома'],
      confirm: () => false,
      putDraw(c, p, mark) { const e = byId(G.elves, p.id), L = typeof VL === 'undefined' ? 0 : VL; if (e) for (const b of list()) if ((b.lv | 0) === L) { const n = no(b, e); for (const [x, y] of cellsOf(b)) mark(x, flatY(y), n ? 'rgba(255,91,77,.3)' : 'rgba(255,224,138,.35)', n ? '#ff5b4d' : '#ffe08a'); } }
    }
  };
}
