/* Песни леса: забытые просьбы. Охота с карточки зверя, съесть своего в голод, цель «Спойте зайцу или оленю», к чему эльф тянется, обряды храмов.
   G.qv 1: цель о звере стоит четвёртой, счёт старых партий сдвинут. Крючки описаны в MODS.md.
   a.want === 2 зверь приговорён (дело hunt в sim.js), e.ord { k: 'hunt', id } охотник.
   Обряд: e.ord { k: 'arite', id храма }, G.ryt { вид: год последнего обряда } на всю рощу, G.woods до какого срока лес растёт быстрее. */
{
  const B = (a, v, t, k, no) => `<button data-m="ask" data-a="${a}" data-v="${v}" class="${k || ''}" ${no ? 'disabled' : ''}>${t}</button>`;
  const why = no => no ? `<small class="lock">${no}.</small>` : '';

  /* ---------- Убить зверя ---------- */
  const hunterOf = a => G.elves.find(e => e.ord && e.ord.k === 'hunt' && e.ord.id === a.id || e.job && e.job.k === 'hunt' && e.job.id === a.id);
  const hunter = () => G.elves.filter(e => !deaf(e) && !e.ord && e.hp > 35).sort((a, b) => hasT(a, 'kind') - hasT(b, 'kind') || b.sk.guard - a.sk.guard || a.id - b.id)[0];
  const killNo = a => MODS.years.no('hands') || (a.pack || a.meet ? 'Он пришёл сам. Дождитесь, чем кончится встреча' : G.foes.length ? 'В роще враги, не до охоты' : !hunterOf(a) && !hunter() ? 'Послать некого: все заняты приказами или без сил' : '');

  /* ---------- Съесть своего ---------- */
  /* видно без Песни крови: истощение от 80 и склад пуст (sim.js, despair) */
  const eatNo = () => MODS.years.no('hands') || (G.elves.length < 2 ? 'Больше никого не осталось' : '');
  const eatOwn = e => { offer(e); const z = G.capt.find(q => q.n === e.n); if (z) eatCapt(z.id, 1); };

  /* ---------- К чему тянется ---------- */
  const DAT = { sing: 'пению', garden: 'саду', beast: 'зверям', study: 'учёбе', guard: 'дозору', craft: 'ремеслу', art: 'искусству', cook: 'кухне' };
  const pull = e => { if (e.call || !byId(G.elves, e.id)) return ''; if (!Array.isArray(e.love) || !e.love.length) MODS.calling.loveTxt(e); return DAT[e.love[0]] ? `Тянется к ${DAT[e.love[0]]}` : ''; };

  /* ближайший к Сердцу заяц или олень, которому можно спеть */
  const beast = () => G.animals.filter(a => (a.k === 'hare' || a.k === 'deer') && !a.tame && !a.pack && !a.meet && !tameOk(a) && pass(a.x | 0, a.y | 0)).sort((a, b) => (b.want === 1) - (a.want === 1) || Math.hypot(a.x - N / 2, a.y - N / 2) - Math.hypot(b.x - N / 2, b.y - N / 2))[0];

  /* ---------- Обряд храма: раз в год, 20 маны, поёт один эльф ---------- */
  const RM = 20, RT = 12, altar = b => b && b.as && b.as.temple && b.st === 'done' && b.it.find(q => q.k === 'altar' && q.p >= 1) || null;
  const kids = () => (G.kids || []).some(k => !k.aw), sad = e => e.tt.some(t => t.loss && t.u > G.t), hurt = e => e.wnd || e.hp < 99;
  /* свой, отданный в жертву, стоит последним: по умолчанию называют чужого */
  const victims = () => G.capt.filter(q => !(q.md === 'deal' && q.dl > 0) && q.st !== 'run').sort((a, b) => (a.n ? 1 : 0) - (b.n ? 1 : 0)), whoC = z => MODS.captive.who(z);
  const RITE = {
    wood: { n: 'Обряд леса', d: () => 'Лес растёт: +15% на 3 месяца.', no: () => G.woods > G.t ? `Лес уже слышал песню, ещё ${daysOf(G.woods - G.t)}` : '', f() { G.woods = G.t + 3 * DAY; return 'Лес растёт быстрее: +15% на 3 месяца.'; } },
    dead: { n: 'Обряд павших', d: () => `Горе уходит у всех.\nГорюют сейчас: ${G.elves.filter(sad).length}.`, no: () => G.elves.some(sad) ? '' : 'Сейчас никто не горюет', f() { const l = G.elves.filter(sad); for (const e of l) e.tt = e.tt.filter(t => !t.loss); return `Горе ушло. Утешены: ${l.map(e => e.n).join(', ')}.`; } },
    moon: { n: 'Обряд луны', d: () => `Раны заживают сразу, здоровье: 100.\nРаненых сейчас: ${G.elves.filter(hurt).length}.`, no: () => G.elves.some(hurt) ? '' : 'Раненых нет', f() { const l = G.elves.filter(hurt); for (const e of l) { if (e.wnd) { e.wnd.bark = 1; MODS.spark.t.healed(e); } e.hp = Math.max(e.hp, 100); e.down = 0; } return `Луна вылечила: ${l.map(e => e.n).join(', ')}.`; } },
    /* жертва только пленник; дети в G.capt не бывают */
    blood: { n: 'Обряд крови', d: z => `${z ? `Уходит: ${whoC(z)}.\n` : 'Уходит один пленник, его выберете вы.\n'}Скверна: −10.\nНастроение всех: −5 на 3 месяца, «Чистая душа» вдвое хуже.${kids() ? '\nРодители детей: −8 на полгода.' : ''}\nПленников для обряда: ${victims().length}.`, no: () => MODS.years.no('hands') || (!victims().length ? G.capt.length ? 'Нужен пленник без договора' : 'Нужен пленник' : G.taint < 1 ? 'Скверны нет' : ''), f(z) { z ||= victims()[0]; const w = whoC(z); G.capt = G.capt.filter(q => q !== z); G.taint = Math.max(0, G.taint - 10); G.st.blood = (G.st.blood || 0) + 1; FX.push({ k: 'blood', x: z.x, y: z.y }); think('Кровавый ритуал', -5, 3, 1); each('rite', { k: 'gore', r: 0 }); return `Его кровь приняли корни: ${w}. Скверна: −10, осталось ${G.taint | 0}.`; } }
  };
  const priest = k => G.elves.filter(e => !deaf(e) && !e.ord && !(k === 'blood' && hasT(e, 'pure'))).sort((a, b) => MODS.ring.maker(a) - MODS.ring.maker(b) || voice(b) - voice(a) || a.id - b.id)[0];
  const onRite = b => G.elves.find(e => e.ord && e.ord.k === 'arite' && e.ord.id === b.id);
  /* раз в год каждый вид обряда на всю рощу, сколько бы ни было храмов */
  const did = k => G.ryt[k] === year(), sung = (k, b) => G.elves.some(e => e.ord && e.ord.k === 'arite' && e.ord.id !== b.id && MODS.shop.ded(byId(G.blds, e.ord.id) || b) === k);
  const riteNo = b => { const q = altar(b); if (!q) return 'Нужен алтарь'; const k = MODS.shop.ded(b), a = RITE[k].no(); return did(k) ? 'В этом году такой обряд уже был' : sung(k, b) ? 'Этот обряд уже поют в другом храме' : !MODS.crown.ok(b) ? 'В храм сейчас не войти' : G.foes.length ? 'В роще враги, не до обрядов' : a || (G.mana < RM ? `Нужно маны: ${RM}, есть ${G.mana | 0}` : !priest(k) ? 'Петь некому: все заняты приказами или без сил' : ''); };
  const riteHtml = b => { const q = altar(b); if (!q) return ''; const R = RITE[MODS.shop.ded(b)], e = onRite(b), no = e ? '' : riteNo(b); return `<div class="card flat"><h3>${R.n}</h3><small>Раз в год на всю рощу.\nМана: −${RM}.\n${R.d()}</small>${e ? `<span class="m">${e.n} ${e.job && e.job.sg ? 'поёт у алтаря' : 'идёт к алтарю'}.</span>` : `<div class="row">${B('rite', b.id, 'Провести обряд', 'go', no)}</div>${why(no)}`}</div>`; };

  MODS.ask = {
    riteHtml, woods: () => G.woods > G.t ? 1.15 : 1,
    pull,
    init(g) { if (!g.ryt) { g.ryt = {}; for (const b of g.blds || []) for (const q of b.it || []) if (q.k === 'altar' && q.ry) { const k = q.ded || 'wood'; g.ryt[k] = Math.max(g.ryt[k] || 0, q.ry); delete q.ry; } } if (g.qv) return; g.qv = 1; if (g.log.length && g.quest > 2 && g.quest < 7) g.quest++; },
    obey(e, o) { if (o.k === 'arite') { const b = byId(G.blds, o.id); return altar(b) && !G.foes.length ? { k: 'arite', id: o.id, z: o.z } : null; } if (o.k !== 'hunt') return null; const a = byId(G.animals, o.id); return a && a.want === 2 ? { k: 'hunt', id: a.id } : null; },
    /* охотник погиб или сбился: приказ берёт другой; за два месяца не дошёл: зверя оставляют */
    slow() {
      for (const e of G.elves) if (e.ord && e.ord.k === 'hunt') { e.ord.t ??= G.t; if (G.t - e.ord.t < DAY * 2 || G.foes.length) continue; const a = byId(G.animals, e.ord.id); if (a) a.want = 0; freeOrd(e); say(`${e.n} не ${gv(e, 'добрался', 'добралась')} до зверя. Охота отменена.`, 'warn', e.x, e.y); }
      for (const a of G.animals) if (a.want === 2 && !G.foes.length && !hunterOf(a)) { const e = hunter(); if (e) give(e, { k: 'hunt', id: a.id }); }
    },
    run(e, j, dt, a) {
      if (j.k !== 'arite') return false; const b = byId(G.blds, j.id), q = altar(b), stop = t => { if (e.ord && e.ord.k === 'arite') e.ord = null; a.fin(); if (t) say(t, 'warn', e.x, e.y); return true; }; j.T = (j.T || 0) + dt;
      if (!q || G.foes.length || j.T > 90) return stop('Обряд прервался. Мана цела.'); if (!j.sg) { const x = q.i % N, y = q.i / N | 0, p = b.lv && !pass(x, y + 1) ? ctr(b) : { x: x + .5, y: y + 1.4 }; if (!go(e, p.x, p.y, dt, .6)) return true; if (hyp(e, p) > 2) return stop('До алтаря не дойти. Мана цела.'); j.sg = 1; }
      e.mv = 0; e.singing = 1; j.p = (j.p || 0) + dt; learnSk(e, 'sing', dt); if (j.p < RT) return true;
      const k = MODS.shop.ded(b), z = j.z && victims().find(c => c.id === j.z), no = did(k) ? 'В этом году такой обряд уже был' : RITE[k].no() || (k === 'blood' && j.z && !z ? 'Выбранного пленника больше нет' : '') || (G.mana < RM ? `нужно маны: ${RM}` : ''); if (no) return stop(`Обряд не состоялся: ${no[0].toLowerCase() + no.slice(1)}.`);
      G.mana -= RM; G.ryt[k] = year(); const t = RITE[k].f(z); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 4 }); stop(); say(`${RITE[k].n}, поёт ${e.n}. ${t}`, k === 'blood' ? 'warn' : 'good', e.x, e.y); return true;
    },
    jobn: { arite: 'поёт обряд в храме' },
    ui: {
      /* первая карточка в «Сад и еда» */
      dire() { if (!despair(80)) return ''; const no = eatNo(); return `<div class="card flat"><h3>Крайняя мера: съесть своего</h3><small>Склад пуст, истощение дошло до 80.\nЕда: +30. Истощение всех: −15.\nНастроение всех: −14 на 5 месяцев и −25 на год.\nСкверна: +10.\nКого:</small><div class="row wrap">${G.elves.map(e => B('eat', e.id, e.n, '', no)).join('')}</div>${why(no)}</div>`; },
      elf(e) { if (!despair(80) || !byId(G.elves, e.id)) return ''; const no = eatNo(); return `<h3 class="rh">Крайняя мера</h3><div class="row">${B('eat', e.id, 'Съесть своего', '', no)}</div>${why(no)}`; },
      animal(a) {
        if (a.want === 2) { const e = hunterOf(a); return `<p>${e ? `${e.n} идёт его убить.` : 'Приговорён. Ждёт свободного эльфа.'}</p><div class="row">${B('spare', a.id, 'Пощадить')}</div>`; }
        const no = killNo(a); return `<div class="row">${B('kill', a.id, `Убить<small>настроение всех −${a.tame ? 16 : 10}, еды не даёт</small>`, '', no)}</div>${why(no)}`;
      },
      act(a, v, C) {
        if (a === 'spare') { const q = byId(G.animals, +v); if (!q) return; q.want = 0; for (const e of G.elves) if (e.ord && e.ord.k === 'hunt' && e.ord.id === q.id) freeOrd(e); C.toast('Зверя пощадили', 'good'); return; }
        if (a === 'rite') { const b = byId(G.blds, +v); if (!b) return; if (onRite(b)) return; const no = riteNo(b); if (no) return no; const e = priest(MODS.shop.ded(b)), go1 = z => { const no = riteNo(b); if (no) return C.toast(no, 'bad'); if (z && !victims().includes(z)) return C.toast('Этого пленника больше нет', 'bad'); give(e, { k: 'arite', id: b.id, ...(z ? { z: z.id } : {}) }); C.toast(`${e.n} идёт к алтарю`, 'good'); }; if (MODS.shop.ded(b) !== 'blood') return void go1();
          const l = victims(), askB = z => C.modal(`<h2>Обряд крови</h2><p>Поёт ${e.n}. Мана: −${RM}.\n${RITE.blood.d(z)}</p>${l.length > 1 ? `<p>Отдать другого:</p><div class="row wrap">${l.map((q, i) => q === z ? '' : `<button data-o="${i + 2}">${whoC(q)}</button>`).join('')}</div>` : ''}<button data-o="1" class="go">Провести</button><button data-o="0">Нет</button>`, i => { if (i > 1) return askB(l[i - 2]); if (i) go1(z); C.repaint(); }); askB(l[0]); return; }
        if (a === 'beast') { const q = beast(); if (!q) return 'Зайцев и оленей сейчас не видно. Они приходят с опушки'; C.setLv(0); C.sel = { t: 'animal', id: q.id }; C.open('sel'); C.lookAt(q.x, q.y); return; }
        if (a === 'eat') {
          const e = byId(G.elves, +v); if (!e) return; if (!despair(80)) return 'Уже есть что есть'; const no = eatNo(); if (no) return no;
          C.sure('Съесть своего', `${e.n}, ${e.age} ${C.plural(e.age, 'год', 'года', 'лет')}. Вернуть будет нельзя.\nЕда: +30. Истощение всех: −15.\nНастроение всех: −14 на 5 месяцев и −25 на год.\nСкверна: +10.`, 'Съесть', () => { if (!byId(G.elves, e.id)) return; const no = eatNo(); if (no) return C.toast(no, 'bad'); eatOwn(e); C.open(''); }); return;
        }
        if (a === 'kill') {
          const q = byId(G.animals, +v); if (!q) return 'Зверь ушёл'; const no = killNo(q); if (no) return no; const e = hunter(), n = q.tame ? 16 : 10;
          C.sure('Убить зверя', `${q.nm ? `${q.nm}, ${aName(q).toLowerCase()}` : aName(q)}${q.tame ? ', друг рощи' : ''}. Идёт ${e.n}.\nНастроение всех: −${n} на 3 месяца.\n«Друг зверей»: −${n * 2}.\nЕды не даёт.`, 'Убить', () => {
            const w = byId(G.animals, q.id); if (!w) return C.toast('Зверь ушёл', 'bad'); const no = killNo(w); if (no) return C.toast(no, 'bad'); const h = hunter(); w.want = 2; give(h, { k: 'hunt', id: w.id }); C.toast(`${h.n} ${gv(h, 'пошёл', 'пошла')} убивать зверя`, 'warn');
          });
        }
      }
    }
  };
}
