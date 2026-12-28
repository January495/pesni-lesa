/* Песни леса: рунный стол, руны одежды и нанесение рун на любые вещи. Боевые руны в деле описаны в runefight.js.
   У вещи rn: одежда firm, warm, ever; трофей firm; лук и клинок fire, bolt, ice, venom, moon, quiet, fear.
   G.sh.rq [{ t, id, rn }] заказанные руны: t это c плащ, s рубаха, t трофей, g оружие. G.sh.ra '' | firm | warm наносить самим на надетое. */
{
  const S = () => G.sh, low = t => t[0].toLowerCase() + t.slice(1), has1 = n => has(['rune', n]);
  const R = {
    firm: { n: 'Руна крепости', d: 'Знак держит нить и ремень.', l: ['Служит: вдвое дольше.'], weak: 'Для одежды, людских, гоблинских и орочьих вещей.', mana: 10, amber: 1, work: 20, p: 30, lv: 1 },
    warm: { n: 'Руна тепла', d: 'Плащ греет, даже если его внесли с мороза.', l: ['Настроение зимой: +2 сверх плаща.', 'Настроение в другие месяцы: +1.'], weak: 'Только для плаща.', mana: 15, amber: 1, work: 24, p: 36, lv: 3 },
    ever: { n: 'Вечная руна', d: 'Время обходит этот плащ стороной.', l: ['Плащ: не изнашивается, раны его не рвут.', 'Прочность: сразу 100.'], weak: 'Только для ладного и дивного плаща.', mana: 40, amber: 3, work: 40, p: 95, lv: 3 }
  };
  Object.assign(R, {
    hand: { n: 'Руна мастера', d: 'Рука сама находит верное движение.', l: ['Лучшее умение эльфа: на 10% быстрее.'] }, step: { n: 'Руна шага', d: 'Ноги идут легко.', l: ['Ходьба: +10%, прибавка от дорожки остаётся.'] },
    mend: { n: 'Руна целителя', d: 'Янтарь держит тепло у раны.', l: ['Здоровье восстанавливается вдвое быстрее.'] }, calm: { n: 'Руна тихого сердца', d: 'Боль остаётся, но не кричит.', l: ['Горе и обиды: вдвое слабее.'] }
  });
  for (const k of ['hand', 'step', 'mend', 'calm']) Object.assign(R[k], { weak: 'Для кольца и венца. На венце ещё: настроение всех +1.', mana: 15, amber: 1, work: 20, p: 20, lv: 5, jew: 1 });
  for (const k in MODS.runef.R) R[k] = { ...MODS.runef.R[k], n: MODS.runef.R[k].n[0].toUpperCase() + MODS.runef.R[k].n.slice(1), war: 1, lv: ['fire', 'bolt', 'ice'].includes(k) ? 2 : 4 };
  const jn = z => z.k === 'crown' ? 'Венец главы' : 'Янтарное кольцо';
  const LIST = { c: () => G.coats, s: () => S().wear, t: () => G.tro, g: () => G.gear, j: () => S().jew }, get = q => (LIST[q.t] ? LIST[q.t]() : []).find(z => z.id === q.id), rooms = () => G.blds.filter(b => b.k === 'room' && b.st === 'done' && b.as && b.as.rune && MODS.crown.ok(b));
  const nm = (t, z) => t === 'g' ? `${MODS.craft.mk.KIND[z.k].n} «${z.n}»` : t === 't' ? MODS.wear.TRO[z.k].n : t === 'j' ? jn(z) : MODS.wear.name(z);
  /* подходит ли руна вещи */
  const unfit = (t, z, k) => { const q = R[k]; if (q.jew || t === 'j') return q.jew && t === 'j' ? '' : t === 'j' ? 'На украшение эта руна не ложится' : 'Только для кольца и венца'; if (q.war) return t !== 'g' || z.k === 'mail' ? 'Только для лука и клинка' : ''; if (t === 'g') return 'Эльфийское оружие и так не изнашивается'; if (k === 'firm') return t === 't' && !MODS.wear.TRO[z.k].y ? 'Гномья вещь и так не изнашивается' : z.rn === 'ever' ? 'Плащ и так вечный' : ''; return t !== 'c' ? 'Только для плаща' : k === 'ever' && z.q < 2 ? 'Плащ должен быть ладным или дивным' : ''; };
  const inQ = (t, id) => S().rq.find(q => q.t === t && q.id === id), clean = () => { S().rq = S().rq.filter(q => { const z = get(q); return z && z.rn !== q.rn && !unfit(q.t, z, q.rn); }); if (S().rq.length) S().ord.rune = S().rq.length; else delete S().ord.rune; };
  const paid = q => G.mana >= R[q.rn].mana && S().amber >= R[q.rn].amber, busy = z => z.w ? 'Эта вещь у мастера' : '', first = () => S().rq.find(q => paid(q) && get(q) && !busy(get(q)));
  const lackT = k => { const o = []; if (G.mana < R[k].mana) o.push(`маны ${R[k].mana}, есть ${G.mana | 0}`); if (S().amber < R[k].amber) o.push(`янтаря ${R[k].amber}, есть ${S().amber}`); return o.length ? `Нужно ${o.join(' и ')}` : ''; };
  const know = k => has1(R[k].lv), order = (t, id, k) => { const z = get({ t, id }), no = !z ? 'Этой вещи уже нет' : !know(k) ? 'Эту руну ещё не изучили' : !rooms().length ? 'Нужен рунный стол' : unfit(t, z, k) || (z.rn === k ? 'Эта руна уже на вещи' : ''); if (no) return no; S().rq = S().rq.filter(q => q.t !== t || q.id !== id); S().rq.push({ t, id, rn: k }); clean(); return ''; };

  Object.assign(MODS.room.IT, { rune: { n: 'Рунный стол', w: 1, l: 12, g: 'work', as: 'rune', min: 9, flat: 1, lit: 1, hide: () => !has1(1), cost: t => S().amber >= 2 && (t || (S().amber -= 2, true)), d: 'Делает комнату рунной.\nПола нужно: от 9 клеток.\nЗдесь наносят руны на одежду, оружие и трофеи.\nЦена: 2 янтаря.' } });
  MODS.room.ROLE.rune = ['Рунная', 9, 'Ремесло']; MODS.room.LAY.rune = () => ['rune', 'mush', 'pot'];
  for (const k of ['ROLES', 'ROLES2']) { const l = MODS.crown[k]; l.splice(l.indexOf('amber') + 1, 0, 'rune'); }
  const DO = MODS.shop.DO; DO.rune = {
    at: 'rune', n: 'Руна', w: 'study', get t() { const q = first(); return q ? R[q.rn].work : 20; }, no: () => !S().rq.length ? 'Рун не заказано: выберите вещь' : first() ? '' : lackT(S().rq[0].rn) || 'Вещь у мастера', d: () => `Знаки для одежды, оружия и трофеев.\nЗаказано: ${S().rq.length}.`,
    fin(e) {
      const q = first(); if (!q) return; const z = get(q), r = R[q.rn]; G.mana -= r.mana; S().amber -= r.amber; S().rq = S().rq.filter(p => p !== q); z.rn = q.rn; if (q.rn === 'ever') z.s = 100;
      FX.push({ k: 'bloom', x: e.x, y: e.y, r: 1, soft: 1 }); const t = `${e.n} ${gv(e, 'нанёс', 'нанесла')} знак. ${nm(q.t, z)}: ${low(r.n)}.`; if (r.war) say(t, 'good', e.x, e.y); else jot(t, e.x, e.y);
    }
  };
  /* сами: только надетая одежда и только когда маны и янтаря с запасом */
  function auto() { const k = S().ra; if (!k || !know(k) || S().rq.length || MODS.ring.saving() || G.foes.length || !rooms().length || G.mana < R[k].mana + 40 || S().amber < R[k].amber + 3) return; const l = [...G.coats.map(z => ['c', z]), ...S().wear.map(z => ['s', z])].filter(([t, z]) => z.e && byId(G.elves, z.e) && !z.rn && !z.sale && z.s > 40 && !unfit(t, z, k)).sort((a, b) => (b[1].q || 0) - (a[1].q || 0) || a[1].id - b[1].id)[0]; if (l) order(l[0], l[1].id, k); }

  /* ---------- Экран ---------- */
  let pick = '', item = ''; const B = (a, v, t, k, d) => `<button data-m="rune" data-a="${a}" data-v="${v}" ${k ? `class="${k}" ` : ''}${d ? 'disabled' : ''}>${t}</button>`;
  const who = z => { const e = z.e && byId(G.elves, z.e); return e ? `носит ${e.n}` : z.e ? 'в походе' : 'лежит впрок'; }, sub = (t, z) => [who(z), t === 'g' || t === 'j' ? '' : `прочность ${Math.max(1, Math.round(z.s))}`, z.rn ? `сейчас ${low(R[z.rn].n)}` : ''].filter(Boolean).join(', ');
  const all = () => Object.keys(LIST).flatMap(t => LIST[t]().map(z => [t, z])), cost = k => `Цена: ${R[k].mana} маны и ${R[k].amber} янтаря.`;
  const row = (t, z, k) => `<button class="rel" data-m="rune" data-a="set" data-v="${t}:${z.id}:${k}"><span>${nm(t, z)}<small>${sub(t, z)}</small></span><b>нанести</b></button>`;
  /* руна в списке: имя, главное действие и цена одной строкой. Коснулись: всё остальное и вещи */
  const price = k => `${R[k].mana} маны<br>${R[k].amber} янтаря`, tag = k => `<button class="rel" data-m="rune" data-a="pick" data-v="${k}"><span>${R[k].n}<small>${R[k].l[0]}</small></span><b style="white-space:nowrap;text-align:right;font-size:14px">${price(k)}</b></button>`;
  const full = (k, body, row) => `<div class="card flat hl"><h3>${R[k].n}</h3><small>${[...R[k].l, R[k].weak, ...R[k].war ? ['Набеги сильнее: +0,1.'] : []].join('\n')}</small><span class="m">${cost(k)}</span>${lackT(k) ? `<span class="lock">${lackT(k)}. Нанесут, когда хватит.</span>` : ''}${body}<div class="row">${row || ''}${B('pick', k, 'Свернуть')}</div></div>`;
  /* вещи нет: где её сделать */
  const none = k => { const [t, n, b] = R[k].war ? ['arms', 'Свободного от этой руны лука или клинка нет.', 'Вырастить оружие'] : R[k].jew ? ['jew', 'Кольца или венца пока нет.', 'Сделать украшение'] : ['wear', `${k === 'firm' ? 'Одежды и трофеев' : k === 'ever' ? 'Ладного или дивного плаща' : 'Плаща'} без этой руны нет.`, 'Сшить одежду']; return `<span class="lock">${n}</span><div class="row"><button class="go" data-m="make" data-a="tab" data-v="${t}">${b}</button></div>`; };
  function view() {
    clean(); const T = rooms().length, wait = !T && G.blds.some(b => b.k === 'room' && b.it.some(q => q.k === 'rune')), ks = Object.keys(R).filter(know); let h = '';
    if (!T) h += `<div class="card flat"><h3>Нужен рунный стол</h3><small>${wait ? 'Стол уже намечен. Его закончат, и руны можно будет наносить.' : 'Цена: 2 янтаря.\nКомната: от 9 клеток пола.'}</small>${wait ? '' : '<div class="row"><button class="go" data-m="room" data-a="draw" data-v="rune">Нарисовать рунную</button><button data-m="make" data-a="item" data-v="rune">Поставить стол в комнату</button></div>'}</div>`;
    const [it, id] = item.split(':'), z = item && get({ t: it, id: +id }); h += `<p>Коснитесь руны, чтобы выбрать вещь. Мана: ${G.mana | 0}. Янтарь: ${S().amber}.</p>`;
    /* без стола рун не нанести: длинный список не нужен */
    if (!T && !S().rq.length && !z) return h + `<p>Роща знает рун: ${ks.length}. Список появится, когда будет стол.</p>`;
    if (S().rq.length) h += `<div class="card flat"><h3>Заказано: ${S().rq.length}</h3>${S().rq.map(q => { const z = get(q); return `<div class="th"><span>${nm(q.t, z)}<small>${low(R[q.rn].n)}${lackT(q.rn) ? `. ${lackT(q.rn)}` : ''}</small></span>${B('un', q.t + ':' + q.id, 'Отменить')}</div>`; }).join('')}</div>`;
    if (z) { const l = ks.filter(k => !unfit(it, z, k) && z.rn !== k); h += `<div class="card flat"><h3>${nm(it, z)}</h3><small>${sub(it, z)}.\nВыберите руну ниже. На вещи одна руна.</small><div class="row">${B('item', '', 'Другая вещь')}</div></div>${l.map(k => pick === k ? full(k, '', B('set', `${it}:${z.id}:${k}`, 'Нанести', 'go', !T)) : tag(k)).join('') || '<p>Подходящих рун роща пока не знает. Изучите их в меню «Древо».</p>'}`; return h; }
    for (const [w, t] of [[0, 'Для одежды и трофеев'], [1, 'Для лука и клинка'], [2, 'Для колец и венца']]) { const l = ks.filter(k => (R[k].war ? 1 : R[k].jew ? 2 : 0) === w); if (!l.length) continue; h += `<h3 class="rh">${t}</h3>`; for (const k of l) { if (pick !== k) { h += tag(k); continue; } const a = all().filter(([t, z]) => !unfit(t, z, k) && z.rn !== k && !inQ(t, z.id)).sort((p, q) => !!q[1].e - !!p[1].e || (q[1].q || 0) - (p[1].q || 0)); h += full(k, !a.length ? none(k) : !T ? '<span class="lock">Сначала рунный стол, кнопка выше.</span>' : a.slice(0, 24).map(q => row(...q, k)).join('')); } }
    if (ks.includes('firm')) h += `<div class="card flat"><h3>Наносить без приказа</h3><small>На надетую одежду, если останется 40 маны и 3 янтаря.${MODS.ring.saving() ? '\nСейчас янтарь копят на великое кольцо.' : ''}</small><div class="row">${[['', 'Ничего'], ['firm', 'Крепость'], ...know('warm') ? [['warm', 'Тепло']] : []].map(([k, t]) => B('auto', k, t, (S().ra || '') === k ? 'sel' : '')).join('')}</div></div>`;
    const more = !has1(2) ? 'Руны стихий' : !has1(3) ? 'Руны одежды' : !has1(4) ? 'Тайные руны' : !has1(5) ? 'Руны украшений' : ''; if (more) h += `<p>Дальше в меню «Древо»: ${more}.</p>`; return h;
  }
  /* строка руны и кнопка на карточке вещи */
  const line = (t, z) => { const q = inQ(t, z.id); return z.rn ? `<br><small>${R[z.rn].n}: ${low(R[z.rn].l[0])}${R[z.rn].war && MODS.runef.off(z.rn) ? `\n${MODS.runef.off(z.rn)}.` : ''}${R[z.rn].war && z.k === 'blade' ? '\nРуна клинка: только вблизи.' : ''}</small>` : q ? `<br><small>Ждёт руну: ${low(R[q.rn].n)}.</small>` : ''; };
  const link = (t, z) => has1(1) && Object.keys(R).some(k => know(k) && !unfit(t, z, k)) ? B('open', t + ':' + z.id, z.rn ? 'Сменить руну' : 'Нанести руну') : '';

  /* украшение на эльфе и его руна */
  const on = e => S().jew.find(q => q.e === e.id), jew = (e, k) => { const q = on(e); return !!q && q.rn === k; }; let give1 = 0;
  const putJ = (q, e) => { const o = on(e), a = byId(G.elves, q.e); if (o === q || MODS.ring.has(e)) return; if (o) o.e = 0; q.e = e.id; delete q.sale; delete q.kp; if (a && o) o.e = a.id; };
  function jewels() {
    const l = S().jew.slice().sort((a, b) => !a.e - !b.e); if (!l.length) return ''; return '<h3 class="rh">Украшения рощи</h3>' + l.map(q => { const e = byId(G.elves, q.e), pk = give1 === q.id ? G.elves.filter(z => z !== e && !MODS.ring.has(z)).map(z => { const o = on(z); return `<button class="rel" data-m="rune" data-a="put" data-v="${q.id}:${z.id}"><span>${z.n}<small>${o ? `носит: ${low(o.rn ? R[o.rn].n : jn(o))}` : 'без украшения'}</small></span><b>надеть</b></button>`; }).join('') : ''; return `<div class="card flat"><h3>${jn(q)}${q.rn ? `, ${low(R[q.rn].n)}` : ''}</h3><small>${e ? `Носит: ${e.n}` : 'Лежит впрок'}.${q.rn ? `\n${R[q.rn].l[0]}` : ''}</small>${pk}<div class="row">${B('who', q.id, give1 === q.id ? 'Свернуть' : 'Надеть на…')}${e ? B('off', q.id, 'Снять') : ''}${link('j', q)}</div></div>`; }).join('');
  }

  MODS.rune = {
    jew, jewels, gait: e => jew(e, 'step') ? 1.1 : 1, heal: e => jew(e, 'mend') ? 2 : 1, spd: (e, w) => jew(e, 'hand') && mainSk(e) === w ? 1.1 : 1,
    mood(e, a) { const c = G.head && S().jew.find(q => q.k === 'crown' && q.rn && q.e === G.head.id); if (c) a('Рунный венец главы', 1); },
    R, LIST, order, unfit, clean, auto, nm, line, link, view, rooms, open1: () => has1(1), worth: () => [...G.coats, ...S().wear].reduce((a, z) => a + (z.e && z.rn ? R[z.rn].p / 2 : 0), 0),
    init(g) { if (g.sh) { g.sh.rq ??= []; g.sh.ra ??= ''; } }, slow() { if (S().rq.length || S().ord.rune) clean(); }, month() { auto(); },
    ui: { act(a, v, C) {
      const [t, id, k] = String(v).split(':');
      if (a === 'who') { give1 = give1 === +v ? 0 : +v; return; } /* снятое лежит впрок: kp не даёт раздать его снова само */
      if (a === 'off') { const q = S().jew.find(z => z.id === +v), e = q && byId(G.elves, q.e); if (!e) return; q.e = 0; q.kp = 1; C.toast(`${jn(q)} лежит впрок, ${e.n} его больше не носит`, 'good'); return; }
      if (a === 'put') { const q = S().jew.find(z => z.id === +t), e = byId(G.elves, +id); if (q && e) { putJ(q, e); give1 = 0; C.toast(`${e.n}: ${low(jn(q))}`, 'good'); } return; }
      if (a === 'pick') { pick = pick === v ? '' : v; return; } if (a === 'item') { item = v; return; } if (a === 'auto') { S().ra = v; auto(); return; } if (a === 'un') { S().rq = S().rq.filter(q => q.t !== t || q.id !== +id); clean(); return; }
      if (a === 'open') { item = v; pick = ''; C.open('make'); MODS.make.ui.act('tab', 'rune', C); return; }
      if (a === 'set') { const z = get({ t, id: +id }); if (!z) return 'Этой вещи уже нет'; const go1 = () => { const no = order(t, +id, k); if (no) { C.toast(no, 'warn'); return; } item = ''; pick = ''; C.toast(`${nm(t, z)}: ${low(R[k].n)}, заказано`, 'good'); }; if (z.rn) { C.sure('Сменить руну', `${R[z.rn].n} пропадёт.\nНовая: ${low(R[k].n)}.`, 'Сменить', go1); return; } go1(); }
    } }
  };
}
