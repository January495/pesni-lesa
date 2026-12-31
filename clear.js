/* Песни леса: понятность. Почему эльф это делает, что его гнетёт, что срочно, кого потеряли и каким был год. Чистые функции от G, кнопки внизу */
{
  const leftT = u => { const s = u - G.t; return s >= DAY * 1.5 ? `${Math.round(s / DAY)} мес` : `${Math.max(1, Math.ceil(s / DAY * MONTH_DAYS))} дн`; };
  const low = s => s ? s[0].toLowerCase() + s.slice(1) : s, cap = s => s[0].toUpperCase() + s.slice(1);
  const names = l => l.length < 2 ? l.join('') : l.length > 4 ? `${l.slice(0, 3).join(', ')} и ещё ${l.length - 3}` : l.slice(0, -1).join(', ') + ' и ' + l[l.length - 1];
  /* что тянет вниз, что держит */
  const pulls = e => { const m = moodOf(e).filter(q => q[1]).sort((a, b) => a[1] - b[1]); return { bad: m.filter(q => q[1] < 0), good: m.filter(q => q[1] > 0).reverse(), to: Math.max(0, Math.min(100, 50 + m.reduce((s, q) => s + q[1], 0))) }; };
  const inChoir = s => G.elves.filter(q => q.job && q.job.k === 'sing' && q.job.id === s.id).length;
  const siteName = s => s.id < 0 ? 'ритуал' : (b => b ? BUILD[b.k].n : 'здание')(byId(G.blds, s.id));
  const nVoice = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'голоса' : 'голосов'}`;
  /* песни, на которые не хватает голосов */
  const short = () => sites().map(s => ({ s, n: s.need - G.elves.filter(q => !q.down && q.pr.sing > 0).length })).filter(q => q.n > 0);
  /* «Звери» на 3, а петь некому: дикого зверя выбирает только игрок, сам эльф к нему не пойдёт */
  const herd = e => {
    if (e.pr.beast < 3 || G.animals.some(a => a.want === 1)) return ''; const l = G.animals.filter(a => !a.tame), no = l.length && l.every(a => tameOk(a)) ? tameOk(l[0]) : '';
    return ` «Звери» на 3, но ${!l.length ? 'диких зверей сейчас нет' : no ? `приручать нельзя: ${low(no)}` : 'зверя выбираете вы: коснитесь дикого и нажмите «Спеть зверю»'}.`;
  };
  /* есть ли сейчас работа для этого эльфа: 1 есть, строка: есть, но это дело у него на нуле */
  const todo = e => {
    const p = e.pr, no = [], busy = new Set(G.elves.filter(q => q !== e && q.job && q.job.i != null).map(q => q.job.i)), T = {
      sing: () => sites().some(s => inChoir(s) < s.need && G.elves.filter(q => !q.down && q.pr.sing > 0 || q === e).length >= s.need), garden: () => gardenJob(e, busy),
      beast: () => G.animals.some(a => a.want === 1 && G.elves.filter(q => !q.down && q.pr.beast > 0 || q === e).length >= ANIMAL[a.k].choir), study: () => MODS.study.labs().some(b => MODS.study.room(b, e)) };
    for (const w in T) if (!p[w] || w !== 'study') { if (!T[w]()) continue; if (p[w] > 0) return 1; no.push(WORK[w]); }
    return no.length ? no.map(w => `«${w}»`).join(', ') : '';
  };
  /* дела, которые раздают модули: чья это работа. Несколько: та, что у эльфа важнее */
  const ROLE1 = { room: ['sing', 'craft'], loot: ['craft', 'guard', 'garden'], stake: ['guard', 'craft', 'beast', 'garden'], haul: ['garden'], gbed: ['garden'], myc: ['garden'], nettle: ['garden', 'craft'], melt: ['craft'], tent: ['craft'], cmine: ['craft'], cfort: ['craft'], cage: ['sing'], arsing: ['sing'], vino: ['garden', 'craft'] };
  const WHY1 = { own_go: 'Есть свободный час, а место любимое.', own_walk: 'Есть свободный час, а тропа своя.', own_stone: 'Обида не прошла, камень её запомнит.', book: 'Книга отнимает мало времени, потом вернётся к делам.', butcher: 'Павших врагов разделывают, пока мясо свежее.', cchase: 'Пленник сбежал, его нужно догнать.', unpack: 'Повозку разгружают раньше других дел.', pray: 'Время для себя, потом вернётся к делам.', harp: 'Время для себя, потом вернётся к делам.', eve: 'Вечером рощу собирает песня.', kidf: 'Ребёнок потерялся, это важнее всего.', arena: 'Бой смотрят все, кто свободен.', hear: 'Клятву слушает глава.', trsee: 'Гости приходят нечасто.', cwill: 'Пленник ещё не сломлен.', dstep: 'Мост сейчас поднимут.', lo_ch: 'Прожитое поют вместе.', lo_ap: 'Учится у мастера, пока тот работает.', lo_wr: 'Свиток поручили вы.', hum: 'Под песню мастер работает быстрее.', hw_sing: 'У эльфа свой почерк.', hw_garden: 'У эльфа свой почерк.', carve: 'Срочных дел нет, время для себя.' };
  const why = e => {
    const j = e.job, p = e.pr; if (e.down) return G.elves.some(q => q.job && q.job.k === 'rescue' && q.job.id === e.id) ? 'К раненому уже идут.' : 'Ждёт, пока кто-нибудь поднимет.';
    if (e.ord && e.ord.k === 'sp_muse') return 'Озарение: ждёт, пока ему помогут.'.replace('ему', gv(e, 'ему', 'ей')); if (e.ord && parked(e)) return 'Ваш приказ подождёт, пока враг в роще.'; if (e.ord) return 'Так велели вы. Приказ важнее обычных дел.'; if (!j) return '';
    const w = j.k === 'shop' && j.d === 'meal' ? 'cook' : { sow: 'garden', reap: 'garden', plant: 'garden', tend: 'garden', gather: 'garden', forage: 'garden', tame: 'beast', ccare: 'beast', study: 'study', art: 'art', vine: 'art', smelt: 'craft', bogdig: 'craft', oresing: 'craft', weave: 'craft', brcut: 'craft', brcare: 'craft', brask: 'craft', craft: 'craft', sky: 'craft', csew: 'craft', dwall: 'sing', mech: 'sing', pave: j.w, deco: MODS.street.workOf(j) }[j.k] || (j.k === 'shop' ? (MODS.shop.DO[j.d] || {}).w : ROLE1[j.k] && ROLE1[j.k].slice().sort((a, b) => p[b] - p[a])[0]);
    if (j.k.startsWith('lf_')) { const l = e.lf, q = byId(G.elves, j.id); return { lf_plant: l.dr && l.dr.k === 'tree' ? 'Мечтает вырастить своё дерево.' : 'Захотелось своё дерево.', lf_make: l.urge && l.urge.re ? 'Хочет сделать лучше соперника.' : 'Внезапно захотелось сделать своё.', lf_gift: q ? `Готовит подарок для друга: ${q.n}.` : 'Готовит тайный подарок.', lf_stone: 'Хочет место, где можно сидеть вдвоём.', lf_party: 'Есть что отпраздновать.' }[j.k] || 'Срочных дел нет, время для себя.'; }
    if (j.br) return 'Передышка раз в полтора месяца, потом вернётся к делам.'; if (j.own) return MODS.shop.DO[j.d].w === 'art' ? 'Раз в два месяца лучший мастер сам берётся за работу.' : 'Раз в месяц лучший мастер сам берётся за вещь.'; if (WHY1[j.k]) return WHY1[j.k];
    switch (j.k) {
      case 'eat': return `Сытость ${e.food | 0}. Ниже 32 идут есть, бросая остальное.`;
      case 'sleep': return night() ? 'Ночь, эльфы спят.' : 'Бодрость была ниже 18.';
      case 'rescue': return 'Раненых поднимают раньше любых дел.';
      case 'mend': return 'Здоровья меньше 55, сначала раны.';
      case 'lie': return 'От голода не держат ноги.';
      case 'hide': return 'Вы велели укрыться.';
      case 'flee': return p.guard ? 'Враг слишком близко.' : 'Дозор на 0, с врагом не дерётся.';
      case 'fight': return p.guard === 3 ? 'Дозор на 3: идёт навстречу врагу.' : G.alarm === 1 ? 'Поднят тревогой.' : 'Защищает себя и соседа.';
      case 'douse': return 'Пожар тушат все, кто рядом.';
      case 'sing': { const s = sites().find(q => q.id === j.id); if (!s) return ''; const n = inChoir(s); return n < s.need ? `Собирает хор: ${n} из ${s.need}, ждёт остальных.` : `Хор полон: ${n} из ${s.need}. Песня: ${siteName(s)}.`; }
      case 'bench': case 'wander': case 'gaze': case 'chat': case 'look': case 'trsee': {
        if (e.idle > G.t || e.mute > G.t) return `В обиде, работать не хочет ещё ${leftT(Math.max(e.idle || 0, e.mute || 0))}.`;
        const z = short()[0]; if (z && p.sing > 0) return `Свободен. Спел бы, но для песни «${siteName(z.s)}» не хватает ${nVoice(z.n)}.`;
        const off = Object.keys(WORK).filter(k => !p[k]).map(k => WORK[k].toLowerCase()); const t = !G.foes.length && !night() && todo(e); if (t) return t === 1 ? 'Недолго отдыхает, потом вернётся к делам.' : `Отдыхает. Работа есть, но на нуле стоит: ${t}.`; return `Срочных дел сейчас нет, отдыхает.${off.length ? ` На нуле: ${off.join(', ')}.` : ''}`;
      }
    }
    if (j.k === 'study' && G.blds.some(b => b.who && b.who.includes(e.id))) return 'Назначен сюда вами.';
    if (w === 'garden' && G.harv && (j.k === 'sow' || j.k === 'reap' || j.k === 'plant')) return 'У вас стоит «Сначала сад»: сев и уборка раньше песен.' + herd(e);
    if (w) return `${WORK[w]} стоит на ${p[w]}${p[w] < 3 ? ', а дел важнее не нашлось' : ''}.${p[w] < 3 ? herd(e) : ''}`;
    return '';
  };
  /* насколько плохо: по этому числу список сортируется */
  const bad = e => (e.down ? 1000 : 0) + (e.pack ? 400 : 0) + (e.mal > 40 ? 200 + e.mal : e.mal) + (100 - e.hp) * 1.2 + (e.mood < 20 ? 150 : e.mood < 35 ? 60 : 0) + (100 - e.mood) * .4 + (e.wnd ? 50 : 0) + (e.food < 32 ? 40 : 0);
  const idle = e => !e.ord && (!e.job || ['wander', 'gaze', 'chat', 'bench'].includes(e.job.k));
  const ill = e => e.down ? gv(e, 'ранен и лежит', 'ранена и лежит') : e.pack ? `собирает вещи, осталось ${leftT(e.pack)}` : e.mal > 40 ? 'истощение' : e.wnd ? 'лечит рану' : e.hp < 55 ? `здоровье ${e.hp | 0}` : e.food < 32 ? 'хочет есть' : e.mood < 20 ? 'на грани срыва' : e.mood < 35 ? 'может сорваться' : '';
  const dot = m => m < 5 ? '#e23d4c' : m < 20 ? '#ff7d5c' : m < 35 ? '#ffb45c' : m < 60 ? '#ffe08a' : '#a9e0a0';
  /* уход в два шага */
  const packUp = (e, t) => { if (e.pack) return; e.pack = G.t + DAY; e.beg = 0; say(`${t || `${e.n} собирает вещи.`} Уйдёт навсегда через месяц, если настроение не поднимется до 35. ${(q => q ? `Больше всего гнетёт: ${low(q[0])}.` : '')(pulls(e).bad[0])}`, 'alert', e.x, e.y); };
  const friend = e => G.elves.filter(q => q !== e && !q.down && opin(e, q) >= 10).sort((a, b) => opin(e, b) - opin(e, a))[0];
  /* год рощи */
  const shot = () => ({ y: year(), el: G.elves.length, nt: G.nt, sung: G.st.sung, raids: G.st.raids, kill: G.st.killed, lost: G.lost.length, learn: G.st.learn || 0, cut: G.st.felled, all: worth().all, tame: G.animals.filter(a => a.tame).length, hung: 0, won: G.won ? 1 : 0, blds: G.blds.filter(b => b.st === 'done').map(b => b.id) });
  const tally = a => {
    const b = shot(), d = k => b[k] - a[k], dead = G.lost.slice(a.lost), nb = G.blds.filter(q => q.st === 'done' && q.k !== 'hedge' && !a.blds.includes(q.id)).sort((p, q) => BUILD[q.k] && BUILD[p.k] ? BUILD[q.k].work - BUILD[p.k].work : 0), born = b.el - a.el + dead.length, F = [];
    const name = !a.won && b.won ? 'Год Мирового древа' : dead.length > 2 ? 'Год скорби' : dead.length ? `Год памяти: ${dead[0].n}` : a.hung > 2 ? 'Голодный год' : a.iron ? 'Год Железного похода' : nb.some(q => q.k === 'hall') ? 'Год Зала' : d('raids') > 2 ? 'Год топоров' : born > 2 ? 'Год новых голосов' : nb.length > 3 ? 'Год песен' : b.nt > a.nt * 1.25 && d('nt') > 20 ? 'Год молодой листвы' : d('learn') > 2 ? 'Год открытий' : d('raids') ? 'Год на страже' : 'Тихий год';
    if (dead.length) F.push(`Ушли навсегда: ${names(dead.map(q => q.n))}.`); if (nb.length) F.push(`Выросло: ${names(nb.map(q => bInfo(q).n))}.`); if (d('raids')) F.push(`Набегов ${d('raids')}, врагов пало ${d('kill')}.`); if (born > 0) F.push(`Новых жителей: ${born}.`); if (d('learn')) F.push(`Открытий: ${d('learn')}.`); if (a.hung) F.push(`Голодных месяцев: ${a.hung}.`); if (d('tame') > 0) F.push(`Новых друзей среди зверей: ${d('tame')}.`); if (!F.length) F.push('Ничего не случилось.');
    return { y: a.y, n: name, f: F.slice(0, 3), l: [['Эльфы', b.el, b.el - a.el], ['Взрослые деревья', b.nt, d('nt')], ['Цена рощи. От неё зависит, как часто приходят набеги', b.all, d('all')], ['Еды, месяцев', +foodMonths().toFixed(1), null]] };
  };
  const yrHtml = q => `<p><b>${q.n}.</b> ${q.f.map(esc1).join(' ')}</p>${q.l.map(z => `<div class="th"><span>${z[0]}</span><b>${String(z[1]).replace('.', ',')}${z[2] ? ` <span class="${z[2] > 0 ? 'pl' : 'mi'}">${z[2] > 0 ? '+' : '−'}${Math.abs(z[2])}</span>` : ''}</b></div>`).join('')}`;
  const esc1 = s => String(s).replace(/[&<>]/g, c => '&#' + c.charCodeAt(0) + ';');
  /* итог набега в трёх строках */
  const raidEnd = (win, n0, gone, laid) => {
    const s = G.rnow || {}, k = Object.entries(s.k || {}).sort((a, b) => b[1] - a[1])[0], best = k && byId(G.elves, +k[0]);
    G.rsum = { t: G.t, hard: win && laid ? 1 : 0, win: win ? 1 : 0, n0, rk: G.rk || 0, gone, st: Math.round(G.stolen), dn: [...new Set([...(s.dn || []), ...(s.wd || [])])], l0: s.l || 0, best: best ? [best.n, k[1], best.f] : null, seen: 0, bs: s.bs || 0, hw: (G.st.hurt || 0) > (s.h ?? 1e9) ? 1 : 0 };
  };
  const raidLines = q => { const dead = G.lost.slice(q.l0).filter(l => l.by || l.c === 'war').map(l => l.n), hurt = q.dn.filter(n => !dead.includes(n)); return [`Пришло ${q.n0}, остановлено ${Math.min(q.rk, q.n0)}, ушло ${Math.max(0, q.n0 - q.rk)}.`, `Деревьев потеряно ${q.gone}, еды ${Math.max(0, q.st)}.`, `${dead.length ? `Погибли: ${names(dead)}. ${G.lost.slice(q.l0).some(l => l.late) ? 'Раненым не успели помочь. ' : ''}` : ''}${hurt.length ? `Ранены: ${names(hurt)}. ` : dead.length ? '' : q.hw ? 'Никто не упал, но есть раны. ' : 'Все целы. '}${q.best ? `Больше всех ${q.best[2] ? 'одолела' : 'одолел'} ${q.best[0]}: ${q.best[1]}.` : ''}`, ...(q.bs ? [`Песня дозору помогла: выстрелов под песню ${q.bs}.`] : []), ...(tip => tip ? [`<b>На будущее.</b> ${tip}`] : [])(G.lost.slice(q.l0).some(l => l.late) ? 'Нажмите плашку раненого и «Позвать помощь»: так к нему придут раньше.' : q.st > 0 ? 'Поставьте «Сбор дозорных» у еды: меню «Война», «Набеги».' : q.gone > 2 ? 'Поставьте «Сбор дозорных» на той опушке, откуда идут враги.' : hurt.length > 1 && !q.bs ? 'Нажмите «Петь дозору»: стрелки бьют чаще, и врагов дойдёт меньше.' : '')]; };
  /* мана полна: на что её потратить прямо сейчас. Только то, что правда поможет; иначе null */
  const singing = () => G.elves.some(e => [e.ord, e.job].some(j => j && j.k === 'cast'));
  const bestOf = b => G.elves.filter(e => knows(e, b) && !deaf(e) && !e.ord && !castNo(e, b)).sort((p, q) => q.sk.sing - p.sk.sing)[0];
  /* клетка, где «Рост» даст больше всего еды. Колос жнут раз в год: ему песня нужна, только если он опаздывает или еды мало */
  const cropTip = v => {
    if (G.food > foodCap()) return null; const m = month(), hun = foodMonths() < 2, late = m > 6 && m < 10; let b = null, bs = 3;
    const w = i => { const c = G.crop[i], q = c && CROPS[c.k]; return !q || !(c.g >= 0) || c.g >= .9 || (cold() || m > 9) && !q.winter || c.k === 'grain' && !hun && !(late && c.g < .8) ? 0 : Math.min(v, 1 - c.g) * q.y; };
    G.crop.forEach((c, i) => { if (!w(i)) return; let s = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (inb(i % N + x, (i / N | 0) + y)) s += w(i + x + y * N); if (s > bs) { bs = s; b = i; } }); return b;
  };
  const manaTip = () => {
    if (G.foes.length || G.tut != null || G.mana < manaCap() - 1 || singing()) return null;
    for (const b of G.blds) { const q = sapOf(b); if (q && G.tree[q.i].g < .85) return { t: `Мана полна: спойте саженцу, и «${BUILD[b.k].n}» вырастет раньше`, go: 'bld:' + b.id }; }
    if (!rankOk('call', 0) && !G.rit && !(G.callT > G.t) && beds() > G.elves.length && G.mana >= manaOf('call', 0) && (callNow() || !MODS.wild.guest())) return { t: 'Мана полна: спойте «Зов рода», придёт новый эльф', go: 'rit' };
    { const a = G.animals.find(q => q.want === 1 && !q.tame && (q.p || 0) < .4), e = a && bestOf('beast'); if (e && !SPELL.beast.ok({ id: a.id })) return { t: `Мана полна: споёт ${e.n}, и ${low(ANIMAL[a.k].n)} приручится быстрее`, go: `cast:beast:${e.id}:${ix(a.x | 0, a.y | 0)}` }; }
    const e = bestOf('grow'), i = e ? cropTip(.2 + .08 * knows(e, 'grow')) : null; return i == null ? null : { t: `Мана полна: ${e.n} споёт грядке «Рост», и еда созреет раньше`, go: `cast:grow:${e.id}:${i}` };
  };
  /* зима, хор свободен, ничего не растят: что успеть до весны */
  const winterTip = () => {
    if (month() < 10 || EV() || G.foes.length || G.tut != null || foodMonths() < 1.5 || MODS.years.no('build') || G.rit || G.blds.some(b => b.st !== 'done' || b.up)) return null; const E = G.elves;
    if (beds() === E.length) return { t: 'Зимой хор свободен: вырастите дом, чтобы весной пришёл новый эльф', go: 'build:home' };
    if (!done('tower').length && E.length >= BUILD.tower.choir) return { t: 'Зимой хор свободен: вырастите Дозорное древо до новых набегов', go: 'build:guard' };
    { const d = lureDo(); if (d) return { t: `Зимой хор свободен: вырастите ${d.split(':')[0]}`, go: 'build:work' }; }
    const b = G.blds.find(q => q.k === 'room' && q.as && q.as.bed && q.bt && !q.bt.l && !q.nd && E.some(e => e.home === q.id)); return b ? { t: `Зимой руки свободны: украсьте ${b.nm ? `«${b.nm}»` : 'дом'}, жильцам станет веселее`, go: 'bld:' + b.id } : null;
  };
  /* совет висит не больше месяца; без ответа мана молчит ещё три (потратили и накопили снова: совет вернётся раньше), зима до следующей. G.tip: m, w когда показан, mq, wq до какого времени молчит */
  const tipOn = (k, q, rest) => { const s = G.tip ||= {}; if (!q) return null; if (s[k + 'q'] > G.t) return s[k] <= G.t && G.t - s[k] < DAY ? q : null; s[k] = G.t; s[k + 'q'] = G.t + rest * DAY; return q; };
  /* срочное: до трёх плашек, всё считается из состояния */
  /* хватит ли защиты: дозорный с оружием за 1,5 врага, без оружия за 1, Дозорное древо за 2 */
  /* древо прикрывает сторону sd (0 запад, 1 восток, 2 север, 3 юг): стоит в той же четверти или у самого Сердца */
  const near2 = (q, sd) => { const c = ctr(q), x = c.x - N / 2, y = c.y - N / 2; return Math.hypot(x, y) < 6 || (sd === 0 ? -x : sd === 1 ? x : sd === 2 ? -y : y) >= Math.max(Math.abs(x), Math.abs(y)) * .8; };
  const ready = () => { if (!(G.raidT < 1e11)) return null; const g = G.elves.filter(e => e.pr.guard === 3 && !e.down && e.hp > 30), T = done('tower'), t = T.length, sd = sideTo(), ts = sd == null ? null : T.filter(q => near2(q, sd)).length, b = MODS.trace.guess().b, v = g.reduce((s, e) => s + (G.gear.some(q => q.e === e.id && (q.k === 'bow' || q.k === 'blade' || q.k === 'spear')) ? 1.5 : 1), 0) + (ts == null ? t * 2 : ts * 2 + (t - ts) * .7); return { g: g.length, t, ts, sd, b, v, weak: v < b * .5 }; };
  const urgent = () => {
    const l = [], E = G.elves, a = (v, t, go, c) => l.push({ v, t, go, c: c || '' });
    /* раненые: сколько осталось и кто идёт, до двух плашек */
    const down = E.filter(e => e.down).sort((p, q) => p.down - q.down); down.slice(0, 2).forEach((e, i) => { const q = helper(e), t = safe1(e), w = gv(e, 'ранен', 'ранена'), up = q && q.job && q.job.k === 'rescue' && q.job.p > 0; a(100 - i, up ? `${e.n}: ${q.n} уже поднимает` : q ? `${e.n} ${w}${t ? '' : `, осталось ${bleedS(e)} с`}. Идёт ${q.n}` : `${e.n} ${w}${t ? ' и ждёт помощи' : `, осталось ${bleedS(e)} с. Позовите помощь`}`, 'elf:' + e.id, up || t ? 'warn' : 'bad'); l[l.length - 1].dn = 1; }); if (down.length > 2) a(98.5, `Ещё раненых: ${down.length - 2}`, 'elf:' + down[2].id, 'bad');
    { const r = ready(); if (r && r.weak && G.notch && !G.foes.length && G.raidT - G.t < DAY * 1.5) a(56, `Скоро набег. Дозорных: ${r.g}, ${r.ts != null && r.t ? `враги придут ${SIDEN[r.sd]}, древ там: ${r.ts} из ${r.t}` : `Дозорных древ: ${r.t}`}. Без «Тревоги» не удержать`, 'war:raid', 'warn'); }
    if (grimNew()) a(64, 'Следующий набег опаснее прежних. Что делать?', 'grim', 'warn');
    if (G.fire && G.fire.length) a(98, `Горит лес: деревьев ${G.fire.length}. Тушат все, кто рядом`, 'at:' + G.fire[0], 'bad');
    const hw = MODS.years.hewn(); if (hw.length) a(92, `${G.foes.some(f => f.chop && hw.includes(f.ti)) ? 'Рубят корневую сеть' : 'Идут рубить корневую сеть'}, деревьев: ${hw.length}`, 'at:' + hw[0], 'bad');
    const fm = foodMonths(), hung = E.filter(e => e.mal > 40); if (hung.length) a(95, `Истощены: ${names(hung.map(e => e.n))}`, 'plant:store', 'bad'); if (fm < 1 && G.t > DAY) { const rp = G.crop.filter(c => c && c.g >= 1).length, nb = !E.some(e => e.pr.garden > 0 && !e.down); a(90, `Еды меньше чем на месяц. ${nb ? `Работа «Сад» у всех на 0${rp ? `, спелых клеток ${rp}` : ''}: назначьте эльфа` : rp ? `Спелых клеток: ${rp}. Откройте сад и выберите «Сначала сад»` : 'Откройте сад: нажмите «Посадить недостающее», а для дикой еды «Собрать всё»'}`, nb ? 'elves' : 'plant:beds', 'bad'); }
    { const z = !G.foes.length && G.capt.find(q => q.nw); if (z) a(62, 'Пленник ждёт решения', 'capt', 'warn'); }
    { const q = G.gring; if (q && !G.foes.length) { if (q.l.some(r => !r.e && !(r.no > G.t))) a(60, 'Великое кольцо ждёт носителя: меню «Ремесло», «Украшения»', 'make:jew', 'warn'); else if (MODS.ring.low()) a(75, 'Кольцу скоро не хватит маны. Погаснет, и придёт долг', 'make:jew', 'warn'); else if (MODS.ring.ready() && !MODS.ring.noNight()) a(40, 'Можно начать ночь кольца: меню «Ремесло», «Украшения»', 'make:jew'); } }
    { const t = MODS.stun.plaque(); if (t) a(64, t, 'stun', 'warn'); }
    { const m = G.spark && G.spark.mood, q = m && m.st === 'want' && m.need.find(z => !z.ok && z.k !== 'moon'), e = m && byId(G.elves, m.e); if (q && e && !G.foes.length) a(63, `${e.n} ждёт: ${MODS.spark.needN(q.k)}. Осталось ${daysOf(Math.max(1, m.u - G.t))}`, 'elf:' + e.id, 'warn'); }
    { const s = MODS.wild.short(.7); if (s) a(58, s, 'plant:store', 'warn'); }
    { const k = MODS.shop.kit(); if (k && !G.foes.length && !E.some(e => e.pr.cook > 2) && !G.sh.off.meal && !(fm >= 1.5 && G.sh.meal >= E.length)) a(fm < 1.5 ? 91 : 44, `${G.sh.meal >= 1 ? 'Обеды скоро кончатся' : 'Готовых обедов нет'}. Назначьте повара`, 'bld:' + k.id, 'warn'); }
    for (const e of E) if (e.pack) a(85, `${e.n} собирает вещи, осталось ${leftT(e.pack)}`, 'elf:' + e.id, 'bad');
    for (const e of E) if (!e.pack && e.mood < 20 && !e.down) { a(70, `${e.n} на грани срыва`, 'elf:' + e.id, 'warn'); break; }
    if (G.rat < 1 && G.food >= 30 * E.length) a(65, 'Еды хватает, верните полную порцию', 'plant:store', 'warn');
    if (G.rsum && !G.rsum.seen && G.t - G.rsum.t < DAY) a(60, `${G.rsum.hard ? 'Враги ушли, все ранены' : G.rsum.win ? 'Набег отбит' : 'Враги ушли с добычей'}. Итог`, 'raid', G.rsum.win && !G.rsum.hard ? 'good' : 'warn');
    if (month() < 3 && G.t > DAY * 3) { const n = G.crop.reduce((s, c) => s + (c && c.k === 'grain' && !(c.g >= 0) ? 1 : 0), 0); if (n) a(55, `Колос сеют ещё ${Math.max(1, Math.ceil((2 - G.t / DAY % 12) * MONTH_DAYS))} дн. Пустых мест: ${n}`, 'plant:beds', 'warn'); }
    { const e = MODS.hand && G.elves.find(q => q.hwr && !q.hwr.k && !q.down); if (e) a(42, `${e.n} ищет свой почерк. Помогите выбрать`, 'elf:' + e.id, ''); }
    const z = short()[0]; if (z) a(50, `«${cap(siteName(z.s))}»: хору не хватает ${nVoice(z.n)}`, z.s.id < 0 ? 'rit' : 'bld:' + z.s.id, 'warn');
    { const q = G.blds.find(z => z.k === 'room' && !z.lv && z.st === 'done' && z.nd); if (q) a(48, `${q.nd > 1 ? 'Нет выхода' : 'Нет двери'}: ${MODS.room.api.name(q)}`, 'door:' + q.id, 'warn'); }
    { const z = !G.foes.length && !G.capt.some(q => q.nw) && (G.capt || []).find(z => z.will != null && !z.md && z.st !== 'run'); if (z && !(G.t - (G.rsum ? G.rsum.t : 0) > DAY * 2)) a(53, `Пленник ждёт решения: ${MODS.captive.who(z).split(',')[0]}`, 'capt', 'warn'); }
    { const l = (G.brs || []).filter(i => { const t = G.tree[i]; return t && t.br && t.br.st === 'ripe' && !t.br.hold; }); if (l.length && !G.foes.length) a(49, l.length > 1 ? `Вещи дозрели на ветвях: ${l.length}. Снять?` : `${MODS.craft.mk.KIND[G.tree[l[0]].br.k].n}: вещь дозрела на ветви. Снять?`, 'branch:' + l[0], 'good'); if (!l.length && (G.brs || []).some(i => { const t = G.tree[i]; return t && t.br && t.br.st === 'cut'; }) && !E.some(e => e.pr.craft > 0 && !e.down)) a(49, 'Снять вещь с ветви некому. Работа «Ремесло» у всех на 0', 'elves:prio', 'warn'); }
    if (G.food > foodCap() * 1.25 && (month() === 9 || month() === 10) && year() < 7 && !(G.fl && G.fl.y === year())) a(33, `Еда не помещается: ${G.food | 0} из ${foodCap()}. Лишнее портится быстрее. Поможет склад`, 'build:home', 'warn');
    if (beds() < E.length) a(45, `Спать негде: ${E.length - beds()}`, 'build:home', 'warn');
    if (MODS.study.labs().length && MODS.study.idle()) a(40, 'Исследование не выбрано', 'tree', ''); { const t = MODS.study.alone(); if (t) a(46, `Изучать некому: ${t}. Назначьте эльфа`, 'tree', 'warn'); }
    if (!MODS.study.labs().length && !G.blds.some(b => b.k === 'desk' || b.k === 'lib') && G.t > DAY * 1.5 && beds() >= E.length) a(35, 'Учиться можно уже сейчас: Стол знаний', 'build:lore', '');
    { const t = !G.foes.length && MODS.wear && MODS.wear.ui.plaque(); if (t) a(42, t, 'loot', 'good'); }
    { const t = !G.foes.length && MODS.order.plaque(); if (t) a(63, t, 'order', 'good'); else { const c = !G.foes.length && G.tr && G.tr.car; if (c && c.st === 'stay') a(52, `Купцы у рощи, уйдут через ${daysOf(Math.max(1, c.u - G.t))}`, 'order', 'good'); } }
    if (G.ann && G.ann.length && !G.ann[G.ann.length - 1].seen && G.t % YEAR < DAY * 2) { const q = G.ann[G.ann.length - 1]; a(30, `Год ${q.y} прожит: ${q.n}`, 'year', 'good'); }
    /* советы ждут, пока нет дел важнее: на телефоне видны две плашки */
    if (G.tip && G.mana < manaCap() - 5) G.tip.mq = 0; if (l.length < 2) { const w = tipOn('w', winterTip(), 9); if (w) a(34, w.t, w.go, ''); } if (l.length < 2) { const q = tipOn('m', manaTip(), 4); if (q) a(32, q.t, q.go, ''); }
    return l.filter(q => !G.foes.length || q.v >= 60).sort((p, q) => q.v - p.v).slice(0, 3);
  };
  /* книга ушедших */
  const how = l => l.why || (l.c === 'hunger' ? 'Голод' : l.c === 'offer' ? gv(l, 'Отдан в жертву', 'Отдана в жертву') : l.c === 'trek' ? 'Поход, из которого не возвращаются' : l.by && FOE[l.by] ? `Рана в бою. Враг: ${FOE[l.by].n.toLowerCase()}` : l.c === 'war' ? 'Рана в бою' : 'Причину не записали');
  const deeds = l => [l.k ? `врагов одолел${gv(l, '', 'а')} ${l.k}` : '', l.s ? `вырастил${gv(l, '', 'а')} домов ${l.s}` : '', l.w ? `лучше всего: ${WORK[l.w].toLowerCase()} ${l.wv}` : ''].filter(Boolean).join(', ');
  const lostRow = l => `<div class="card flat"><h3>${esc1(l.n)}${l.a ? `, ${l.a} лет` : ''}</h3><small>Год ${Math.floor((l.d - 1) / 12) + 1}, месяц ${(l.d - 1) % 12 + 1}. ${how(l)}.</small>${deeds(l) ? `<small>${cap(deeds(l))}.</small>` : ''}${(l.ln || []).map(q => `<small>Год ${q[0]}. ${esc1(q[1])}</small>`).join('')}</div>`;
  let pg = 'lost', all = 0;
  const text = () => `Песни леса. Год ${year()}, месяц ${month()}. Эльфов ${G.elves.length}, взрослых деревьев ${G.nt}, цена рощи ${worth().all}. Сложность ${G.diff}, сказитель ${teller().n}.\n\nНаши решения:\n${(G.ans || []).slice(-40).map(a => `Год ${dateOf(a.a).y}, ${dateOf(a.a).m}. ${a.q}: ${a.o}`).join('\n') || 'нет'}${ERRS.text() ? `\n\nОшибки игры:\n${ERRS.text()}` : ''}\n\nЛетопись, сверху новое:\n${G.log.slice(0, 150).map(l => (q => `${q.d} ${q.m}, год ${q.y}. ${l.t}`)(dateOf(l.a || (l.d - 1) * DAY))).join('\n')}`;
  MODS.clear = {
    why, pulls, urgent, ready, bad, packUp, raidEnd, raidLines, tally, text,
    init(G) { G.ans ??= []; G.ann ??= []; },
    slow() {
      for (const e of G.elves.slice()) if (e.pack) {
        if (e.mood >= 35) { e.pack = 0; say(`${e.n} ${gv(e, 'развязал', 'развязала')} вещи и ${gv(e, 'остался', 'осталась')}. Настроение выше 35.`, 'good', e.x, e.y); }
        else if (G.t > e.pack && !G.foes.length) { if (G.elves.length < 3) { e.pack = 0; e.cath = G.t + DAY; say(`${e.n} ${gv(e, 'дошёл', 'дошла')} до опушки и ${gv(e, 'вернулся', 'вернулась')}. В роще слишком мало эльфов, чтобы уходить.`, '', e.x, e.y); } else { const q = pulls(e).bad[0]; (G.left ||= []).push({ n: e.n, d: day(), a: e.age, f: e.f, why: `${gv(e, 'Ушёл', 'Ушла')} из рощи${q ? `. Последняя капля: ${low(q[0])}` : ''}` }); if (G.left.length > 40) G.left.shift(); leave(e, `${e.n} ${gv(e, 'ушёл', 'ушла')} из рощи навсегда.`); } }
      }
    },
    month(m) {
      if (!G.a0) G.a0 = shot(); if (G.elves.some(e => e.mal > 40)) G.a0.hung++;
      if (m === 1 && G.a0.y < year()) { G.ann.push(tally(G.a0)); if (G.ann.length > 60) G.ann.shift(); G.a0 = shot(); }
    },
    ui: {
      page() {
        if (pg === 'years') return ['Годы рощи', MODS.trace.ui.film() + (G.ann.slice().reverse().map(q => `<div class="card flat"><h3>Год ${q.y}</h3>${yrHtml(q)}</div>`).join('') || '<p>Пока пусто. Страница года появится, когда он кончится.</p>')];
        if (pg === 'copy') return ['Отправить летопись', `<p>Скопируйте текст и пришлите тому, с кем обсуждаете игру. Внутри последние записи, ваши ответы на вопросы и ошибки игры, если они были.</p><div class="row"><button class="go" data-m="clear" data-a="copy">Скопировать</button></div><textarea id="ctx" readonly>${esc1(text())}</textarea>`];
        const w = G.left || []; return ['Книга ушедших', (G.lost.length ? G.lost.slice().reverse().map(lostRow).join('') : '<p>Никто не погиб.</p>') + (w.length ? `<h3 class="rh">Покинули рощу</h3>${w.slice().reverse().map(lostRow).join('')}` : '') + MODS.tbeast.ui.gone()];
      },
      act(a, v, C) {
        if (a === 'lost' || a === 'years') pg = a; if (a === 'text') pg = 'copy'; if (a === 'all') all = !all;
        if (a === 'copy') { const t = document.getElementById('ctx'); if (!t) return; const ok = () => C.toast('Летопись скопирована', 'good'), hand = () => { t.focus(); t.select(); let r = 0; try { r = document.execCommand('copy'); } catch (e) { } r ? ok() : C.toast('Браузер не дал скопировать. Текст выделен: удержите его пальцем.', 'warn'); }; try { navigator.clipboard.writeText(t.value).then(ok, hand); } catch (e) { hand(); } }
        if (a === 'beg') { const e = byId(G.elves, +v), q = e && friend(e); if (!e || !e.pack || e.beg) return 'Уже поздно'; if (!q) return 'Некому уговаривать: друзей нет'; e.beg = 1; feel(e, `Уговаривает остаться: ${q.n}`, 14, 3); feel(q, `Тяжёлый разговор: ${e.n}`, -4, 2); e.mood = Math.min(100, e.mood + 6); C.toast(`${e.n}: настроение +14 на 3 месяца`, 'good'); }
      },
      /* верх карточки эльфа */
      top(e) {
        const p = pulls(e), t = q => `${q[0]} ${q[1] > 0 ? '+' : '−'}${Math.abs(q[1])}${q[2] > G.t ? ` (ещё ${leftT(q[2])})` : ''}`, m = e.mood, f = friend(e);
        return `<div class="card flat"><div class="ms"><b>${TERM.term('mood')} ${m | 0}</b><span>${Math.abs(p.to - m) < 3 ? 'держится' : p.to > m ? `растёт к ${p.to | 0}` : `падает к ${p.to | 0}`}</span></div><div class="mb"><i style="width:${m}%;background:${dot(m)}"></i><u style="left:5%"></u><u style="left:20%"></u><u style="left:35%"></u></div><small>${m < 5 ? 'Меньше 5: может уйти из рощи.' : m < 20 ? 'Меньше 20: может уйти в чащу, сжечь знания или затеять поединок.' : m < 35 ? 'Меньше 35: может обидеться и бросить песни.' : 'Выше 35: срывов не будет.'}</small>${p.bad.length ? `<small class="mi">Гнетёт:</small>${p.bad.slice(0, 3).map(q => MODS.handy.line(e, q, 1)).join('')}` : ''}${p.good.length ? `<small class="pl">Радует:</small>${p.good.slice(0, 3).map(q => MODS.handy.line(e, q, 1)).join('')}` : ''}${MODS.handy.liftHtml(e)}${e.pack ? `<small class="mi"><b>Собирает вещи. Уйдёт через ${leftT(e.pack)}, если настроение не поднимется до 35.</b></small><div class="row"><button class="go" data-m="clear" data-a="beg" data-v="${e.id}" ${e.beg || !f ? 'disabled' : ''}>${e.beg ? 'Уже уговаривали' : f ? `Пусть уговорит ${f.n}` : 'Некому уговаривать'}</button></div><small>Уговоры: настроение +14 на 3 месяца.\nЕщё помогают: разная еда, свой дом, праздник, образ.</small>` : ''}</div>`;
      },
      list() {
        const l = G.elves.slice().sort((a, b) => bad(b) - bad(a)), n = all || typeof document !== 'undefined' && document.body.classList.contains('pc') && l.length < 25 ? l.length : 6, C = window.ELF.ctx; return `<h3 class="rh">Кому хуже, тот выше</h3><small>Число справа: настроение.</small>${l.slice(0, n).map(e => `<button class="el" data-e="${e.id}"><i style="background:${dot(e.mood)}"></i><span><b>${e.n}</b><small>${ill(e) ? `<em>${ill(e)}</em>, ` : ''}${idle(e) ? 'без дела: ' : ''}${low(C.ordTxt(e))}${(p => p && `, ${low(p)}`)(MODS.ask.pull(e))}</small></span><b>${e.hp < 60 ? `<small>здоровье ${e.hp | 0}</small> ` : ''}${e.mood | 0}</b></button>`).join('')}${l.length > 6 && (all || n < l.length) ? `<div class="row"><button data-m="clear" data-a="all">${all ? 'Свернуть' : `Показать всех: ${l.length}`}</button></div>` : ''}`;
      },
      plaques: () => (G.foes.length ? [...urgent(), ...MODS.gnome.plaque()] : [...MODS.gnome.plaque(), ...urgent()]).map(q => `<button data-go="${q.go}"${q.dn ? ' data-dn="1"' : ''} class="${q.c}">${q.t}</button>`).join(''),
      raid: () => `<h2>${G.rsum.hard ? 'Враги ушли, все ранены' : G.rsum.win ? 'Набег отбит' : 'Враги ушли с добычей'}</h2>${raidLines(G.rsum).map(t => `<p>${t}</p>`).join('')}`,
      /* памятка перед первым набегом 4-го года; числа из updElf и RESCUE */
      grim: () => { const g = G.elves.filter(e => e.pr.guard === 3).length, d = G.blds.some(b => b.k === 'room' && b.lv === 2 && b.st === 'done'); return `<h2>Набеги с 4-го года</h2><p>Лучники, секиры и орки сами ищут эльфов.\nРаненый без помощи живёт ${Math.ceil(55 / .5)} секунд, пока в роще есть мана: ${Math.ceil(110 / .5)}.\nПоднять раненого: ${RESCUE} секунд песни.</p><h3 class="rh">До набега</h3><p>Когда: ${MODS.trace.whenRaid()}.\nЭльфы с дозором 3 первыми идут на врага. Сейчас таких: ${g}.\nЛуки: меню «Ремесло», «Оружие».</p><h3 class="rh">Когда придут</h3><p>«Тревога»: в бой идут все.\n«Укрыться»: ${d ? 'все в нору, стрелки найдут её не сразу.' : 'у Сердца урон вдвое меньше.'}</p><h3 class="rh">Эльф упал</h3><p>На плашке с именем видно, сколько осталось и кто идёт.\nЕсли никто не идёт, нажмите её, потом «Позвать помощь».</p>`; },
      year: () => { const q = G.ann[G.ann.length - 1]; return `<h2>Год ${q.y}</h2>${yrHtml(q)}`; },
      /* напоминание тому, кто вернулся в игру */
      back() { const q = G.ann[G.ann.length - 1], s = sites()[0]; return `${q ? `Прошлый год: ${low(q.n)}. ` : ''}${s ? `Идёт песня: ${siteName(s)}.` : 'Сейчас ничего не поют.'}`; }
    }
  };
}
