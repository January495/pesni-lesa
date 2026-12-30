/* Песни леса: последствия. Скверна глушит лес, вожди помнят, отпущенные рассказывают, роща растёт ступенями.
   G.vz вожди по народам {n, ti сколько раз ушёл живым, k наших убил, av за кого мстит} · G.mercy не стрелять в спину · G.sp сколько отпустили в этом набеге · G.rout перелом после гибели вождя · G.rg ступень рощи */
const gloom = () => Math.max(0, 1 - (G.taint || 0) / 60);
const mayHit = f => !(G.duel && (G.duel.on || G.duel.f === f.id)) && !(G.mercy && f.flee && !f.loot);
{
  const LUM = ['Гаврила Два Топора', 'Рыжий Мирон', 'Осип Щепа', 'Кузьма Пень', 'Фрол Без Уха', 'Матвей Клин', 'Тихон Обух', 'Яков Стружка', 'Прохор Коряга', 'Савва Горбыль'];
  const GOB = ['Грызь', 'Шмыг Кривой Зуб', 'Уграк', 'Хрящ', 'Баш Три Мешка', 'Зурка Хитрый', 'Крох Обжора', 'Мырга', 'Дрык Ночной', 'Вонк Старший'];
  const TI = { lumber: 'старший артели', goblin: 'вожак гоблинов' }, ORD = ['orc', 'xbow', 'bow', 'lumber', 'goblin'], low = s => s[0].toLowerCase() + s.slice(1);
  const RUNG = [
    { at: 6, n: 'Круг', d: 'Есть у кого учиться.\nРост умений: +10%.\nГлава рощи: можно выбрать.' },
    { at: 12, n: 'Роща', d: 'Голоса звучат вместе.\nСкорость песен: +5%.\nСадов ветвей: 2.\nЗимой деревья у Сердца зелёные: 6 клеток.' },
    { at: 20, n: 'Народ', d: 'Младшие рощи шлют дары.\nСкорость песен: +12%.\nКаждую весну: семена +5, мана +20.\nЗимой деревья у Сердца зелёные: 9 клеток.' }
  ];
  const thn = t => `${MODS.craft.t.gn(t.g)}, прежний хозяин ${t.of}`;
  const rungOf = n => RUNG.reduce((s, q) => s + (n >= q.at ? 1 : 0), 0);
  const boss = () => G.foes.find(f => f.nm);
  MODS.fate = {
    RUNG, boss, ever: () => (G.rg | 0) > 2 ? 9 : (G.rg | 0) > 1 ? 6 : 0,
    init(G) { G.vz ??= {}; G.mercy ??= G.log.length ? 0 : 1; if (G.rg == null) G.rg = rungOf(G.elves.length); },
    /* у набега от четырёх чужаков есть тот, кто его привёл */
    raid() {
      G.sp = 0; G.rout = 0; const w = G.who; if (year() < 2 || G.foes.length < 4 || !TI[w]) return;
      const f = G.foes.slice().sort((a, b) => ORD.indexOf(a.k) - ORD.indexOf(b.k)).find(q => ORD.includes(q.k)); if (!f) return;
      if (!G.vz[w]) { const L = w === 'lumber' ? LUM : GOB, used = G.vzd || [], l = L.filter(n => !used.includes(n)), av = G.vzl && G.vzl[w]; G.vz[w] = { n: pick(l.length ? l : L), ti: 0, k: 0, av: av || '' }; }
      const v = G.vz[w]; f.nm = v.n; f.hp = f.mh = Math.round(FOE[f.k].hp * 1.5) + 15 * Math.min(4, v.ti); v.k0 = G.lost.length;
    },
    /* строка к вести о набеге */
    lead() { const f = boss(); if (!f) return ''; const v = G.vz[f.fac]; return `Ведёт ${TI[f.fac]} ${f.nm}${v && v.ti ? `, уже уходил от нас живым (раз: ${v.ti})` : v && v.av ? `, мстит за имя ${v.av}` : ''}. ${v && v.th ? `У него ${thn(v.th)}. ` : v && v.nm && v.nm.length ? `Хвалится, что от его рук погиб эльф: ${v.nm[v.nm.length - 1]}. ` : ''}`; },
    slain(f) {
      if (!f.nm || !TI[f.fac]) return; const e = byId(G.elves, f.hit), w = f.fac, v = G.vz[w] || {}; delete G.vz[w]; (G.vzd ||= []).push(f.nm); if (G.vzd.length > 6) G.vzd.shift(); (G.vzl ||= {})[w] = f.nm; G.vzq = 1;
      G.rout = (G.raid0 || 0) * .5; G.st.boss = (G.st.boss || 0) + 1; G.fame = Math.min(100, G.fame + 3); think('Вожак чужаков повержен', 4, 3); if (e) feel(e, `Победа: ${f.nm}`, 8, 12);
      const t = `Повержен ${low(TI[w])} ${f.nm}${e ? `. ${gv(e, 'Сразил', 'Сразила')} ${e.n}` : ''}.`; say(`${t} Многие враги побегут, следующий набег придёт на месяц позже.${v.k ? ` На его счету было наших: ${v.k}.` : ''}`, 'good', f.x, f.y);
      if (v.th) { G.gear.push(v.th.g); v.th.g.fr = 0; for (const q of G.elves) if (opinDead(q, v.th.of)) feel(q, `Вещь друга вернулась: ${v.th.of}`, 6, 12); say(`Вернулась вещь павшего: ${thn(v.th)}. Друзья: настроение +6 на год.`, 'good', f.x, f.y); }
      if (typeof WORLD !== 'undefined') WORLD.note(t, 4);
    },
    fled(f) {
      if (f.nm && TI[f.fac]) { const v = G.vz[f.fac]; if (v) { v.ti++; const nw = G.lost.slice(v.k0 || 0).filter(q => q.c === 'war').map(q => q.n); v.k += nw.length; v.nm = [...(v.nm || []), ...nw].slice(-6);
        const g = !v.th && G.gear && G.gear.find(q => !q.e && nw.includes(q.of)); if (g) { G.gear = G.gear.filter(q => q !== g); v.th = { g, of: g.of }; const w = MODS.life.avenge(g.of, g.id); say(`${f.nm} унёс вещь павшего: ${thn(v.th)}. Одолейте вождя, и она вернётся.${w ? ` ${w} мечтает её вернуть.` : ''}`, 'bad', f.x, f.y); }
        say(`${f.nm} ${v.ti > 1 ? 'снова ' : ''}ушёл живым. В следующий раз его здоровье будет выше на 15.`, 'warn'); } }
      if (G.mercy && !f.loot) G.sp = (G.sp || 0) + 1;
    },
    /* набег кончился, следующий уже назначен */
    raided(win) {
      if (G.vzq) { G.vzq = 0; G.raidT += DAY; }
      const h = G.hate[G.lastFac]; if (win && G.mercy && G.sp > 1 && h != null) { const n = Math.min(h, 6, G.sp); if (n >= 1) { G.hate[G.lastFac] = h - n; jot(`Отпущенные враги рассказали о нас дома. Злость ${G.lastFac === 'lumber' ? 'людей' : 'гоблинов'} −${Math.round(n)}.`); } } G.sp = 0; G.rout = 0;
    },
    slow() {
      const n = G.elves.length; while (G.rg < 3 && n >= RUNG[G.rg].at) { G.rg++; const q = RUNG[G.rg - 1]; if (G.rg > (G.rgx || 0)) { G.rgx = G.rg; G.fame = Math.min(100, G.fame + 3); FX.push({ k: 'chord' }); } say(`Нас ${n}. Теперь это ${low(q.n)}. ${q.d.replace(/\n/g, ' ')}`, 'good'); }
      if (G.rg && n < RUNG[G.rg - 1].at - 2) { G.rg--; say(`Нас осталось ${n}. Ступень «${RUNG[G.rg].n}» потеряна, нужны новые эльфы.`, 'warn'); }
    },
    month(m) { if (m === 1 && G.rg > 2) { G.seeds = Math.min(99, G.seeds + 5); addMana(20); jot('Младшие рощи прислали дары: 5 семян и 20 маны.'); } },
    voice: () => G.rg > 2 ? 1.12 : G.rg > 1 ? 1.05 : 1,
    learn: () => G.rg > 0 ? 1.1 : 1,
    drawOver(c, V) {
      for (const f of G.foes) if (f.nm) { const [x, y] = V.lerp(f), X = x * T, Y = y * T - (f.k === 'orc' ? 66 : 55); c.fillStyle = '#5f3a30'; c.fillRect(X + 13, Y - 6, 3, 46); c.fillStyle = f.fac === 'lumber' ? '#c4513a' : '#7a9a2c'; c.beginPath(); c.moveTo(X + 16, Y - 6); c.lineTo(X + 34, Y); c.lineTo(X + 16, Y + 8); c.fill(); c.font = '800 13px "Alegreya Sans",sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#2e1a38'; c.strokeText(f.nm, X, Y - 10); c.fillStyle = '#ffe08a'; c.fillText(f.nm, X, Y - 10); }
    },
    ui: {
      rung() { const n = G.elves.length, q = RUNG[G.rg - 1], z = RUNG[G.rg]; return `<div class="card flat"><h3>${q ? `Ступень рощи: ${low(q.n)}` : 'Ступеней пока нет'}</h3>${q ? `<small>${q.d}</small>` : ''}${z ? `<span class="m">Ещё ${Math.max(1, z.at - n)} ${(k => k % 10 === 1 && k % 100 !== 11 ? 'эльф' : k % 10 > 1 && k % 10 < 5 && (k % 100 < 10 || k % 100 > 20) ? 'эльфа' : 'эльфов')(Math.max(1, z.at - n))} до ступени «${z.n}»</span><small>${z.d}</small>` : ''}</div>`; },
      mercy: () => !G.st.raids ? '' : `<div class="card flat"><h3>Бегущие враги</h3><div class="row"><button data-m="fate" data-a="mercy" data-v="1" class="${G.mercy ? 'sel' : ''}">Отпускать</button><button data-m="fate" data-a="mercy" data-v="0" class="${G.mercy ? '' : 'sel'}">Добивать</button></div><small>${G.mercy ? 'В бегущих не стреляют, если они не несут еду.\nОтпустили двоих и больше: злость их народа −1 за каждого, до −6.' : 'В бегущих стреляют.\nКаждый убитый в спину: злость +2.'}</small></div>`,
      act(a, v) { if (a === 'mercy') G.mercy = +v; },
      gloom: () => G.taint >= 1 ? `Рост леса от скверны: −${Math.min(100, Math.round(G.taint / .6))}%.` : '',
      foes() { const l = Object.entries(G.vz); return l.length ? `<div class="card flat"><h3>Кто нас помнит</h3><small>${l.map(([w, v]) => `${v.n}, ${TI[w]}: уходил живым: ${v.ti}${v.k ? `, убил наших: ${v.k}${v.nm && v.nm.length ? ` (${v.nm.join(', ')})` : ''}` : ''}${v.th ? `. Унёс ${thn(v.th)}` : ''}`).join('. ')}.</small></div>` : ''; }
    }
  };
}
