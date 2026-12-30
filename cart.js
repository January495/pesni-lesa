/* Песни леса: сборы в дорогу и повозка основателей. Крючки описаны в MODS.md.
   Новая партия: settle(a, b, связь, причина, поклажа), поклажа = { вещь: сколько, pet: зверь, bare: 1 }.
   G.cart: { x, y, items: [[вещь, штук]], p } пока не разгружена, потом null. Без поклажи (боты, старые партии) повозки нет. */
{
  const CAP = 100;
  /* c: сколько сил нести, max: предел, give: что получит роща, когда вещь вынут */
  const THING = {
    food: { n: 'Медовые лепёшки', c: 10, max: 3, t: 'Сытный хлеб, долго лежит.\nЕда: +20.\nПорча: 3% в месяц.', give: () => addFood('grain', 20) },
    berry: { n: 'Ягодник в кадках', c: 12, max: 2, t: 'Живые кусты с вашей старой грядки.\nГрядка ягод: 3 на 3.\nУрожай: через 1 месяц.', give: () => bed() },
    seeds: { n: 'Мешочек семян', c: 6, max: 4, t: 'Семена для новых деревьев.\nСемена: +5.', give: () => { G.seeds += 5; } },
    coat: { n: 'Шерстяной плащ', c: 8, max: 2, t: 'Тёплый плащ из шерсти.\nНастроение зимой: +4.\nВ другие месяцы: +1.\nСрок: 4 года.', give: () => coat() },
    bow: { n: 'Ладный лук', c: 16, max: 2, t: 'Берёзовый лук хорошей работы.\nУрон: +5%.', give: () => gear('bow', 'birch') },
    blade: { n: 'Ладный клинок', c: 16, max: 1, t: 'Дубовый клинок для ближнего боя.\nУрон вблизи: +10%.', give: () => gear('blade', 'oak') },
    mail: { n: 'Доспех из коры', c: 26, max: 1, t: 'Сплетённая кора защищает тело, но сковывает дыхание.\nЗащита: +40%.\nЗдоровье: +21 в месяц.\nПение: −10%.', give: () => gear('mail', 'oak') },
    know: { n: 'Свитки летописца', c: 12, max: 3, t: 'Записи из старой библиотеки.\nЗнания: +30.\nИсследование идёт втрое быстрее, пока есть запас.', give: () => { G.know += 30; } },
    mana: { n: 'Фляга лунной росы', c: 6, max: 3, t: 'Роса, набранная при луне.\nМана: +15.', give: () => addMana(15) },
    bar: { n: 'Болотный слиток', c: 10, max: 2, t: 'Железо из болотной руды.\nСлитки: +1.\nНужен для Живой кузни.', give: () => { G.bar[1]++; } }
  };
  const PET = { hare: ['Заяц', 4, 'Тихий мягкий друг.\nНастроение: +2.\nЕда зимой: −1 в месяц.'], deer: ['Олень', 14, 'Носит семена на рогах.\nСемена: +0,4 в месяц.\nМолока не даёт.\nЕда зимой: −2 в месяц.'], goat: ['Горная коза', 16, 'Делится тем, что есть.\nШерсть: +3 за сезон.\nМолоко: около +9 за сезон.'], owl: ['Сова', 18, 'Не спит и всё видит.\nЗнания: +3 в месяц.\nПорча еды: −20%.\nО набеге предупреждает раньше.'], wolf: ['Волк', 24, 'Стережёт рощу.\nУрон: 9.\nЕда: −3 в месяц.'] };
  const SET = {
    calm: { n: 'Обдуманный переезд', d: 'Всего понемногу.', l: { food: 2, berry: 1, seeds: 1, coat: 2, bow: 1, know: 1, pet: 'deer' } },
    garden: { n: 'Садовники', d: 'Больше еды и семян на первый год.', l: { food: 3, berry: 2, seeds: 4, pet: 'goat' } },
    guard: { n: 'Стража', d: 'Оружие, доспех и волк к первым набегам.', l: { food: 1, bow: 2, mail: 1, coat: 1, pet: 'wolf' } },
    book: { n: 'Книжники', d: 'Знания и мана для ранних исследований.', l: { food: 2, know: 3, mana: 3, seeds: 1, pet: 'owl' } },
    bare: { n: 'Налегке', d: 'Трудное начало без повозки.\nЕда: −50%.\nНастроение основателей: +8 на год.', l: { bare: 1 } }
  };
  const load1 = l => Object.keys(THING).reduce((a, k) => a + (l[k] || 0) * THING[k].c, 0) + (l.pet ? PET[l.pet][1] : 0);
  const NAMES1 = { bow: ['Прощальный Подарок', 'Долгая Дорога'], blade: ['Память о Пороге'], mail: ['Кора Старого Дома'] }, PETN = { hare: 'Пушинка', deer: 'Росник', goat: 'Госпожа', owl: 'Полночь', wolf: 'Тень' };
  function gear1(k, sp) { const u = G.gear.map(g => g.n), n = NAMES1[k].find(q => !u.includes(q)) || NAMES1[k][0]; const g = { id: G.nid++, k, q: 2, n, sp, by: 'из старой рощи', y: year(), e: 0, m: 0 }; G.gear.push(g); G.gearN.push(n); MODS.craft.t.dress(g); }
  const gear = gear1;
  const coat = () => { const e = G.elves.find(q => !G.coats.some(c => c.e === q.id)); G.coats.push({ id: G.nid++, e: e ? e.id : 0, q: 2, s: 100, by: 'из старой рощи' }); };
  /* кадки ставят рядом с Сердцем: девять ближайших свободных клеток квадратом.
     MODS.cart.hold(i) задаёт ui.js: клетка под контуром комнаты, который игрок сейчас рисует; туда кадки не ставят */
  const bed = () => {
    let b = null, bs = 1e9; for (let y = N / 2 - 10; y < N / 2 + 9; y++) for (let x = N / 2 - 10; x < N / 2 + 9; x++) { let n = 0; const hold = MODS.cart.hold; for (let q = 0; q < 9; q++) { const i = ix(x + q % 3, y + (q / 3 | 0)); if (hold && hold(i)) { n = 0; break; } if (free(i)) n++; } const v = Math.hypot(x + 1.5 - N / 2, y + 1.5 - N / 2) + (9 - n) * 4; if (n > 5 && v < bs) { bs = v; b = [x, y]; } }
    if (!b) { addFood('berry', 20); return; } plot(b[0], b[1], 'berry'); for (let q = 0; q < 9; q++) { const c = G.crop[ix(b[0] + q % 3, b[1] + (q / 3 | 0))]; if (c && c.k === 'berry' && c.g < 0) c.g = .5; }
  };
  const count1 = () => G.cart ? G.cart.items.reduce((a, q) => a + q[1], 0) : 0;
  const listTxt = l => l.map(([k, n]) => THING[k].n.toLowerCase() + (n > 1 ? ` ×${n}` : '')).join(', ');

  MODS.cart = { bed,
    jobn: { unpack: 'разгружает повозку' },
    init(G) { G.cart ??= null; },
    /* основатели приехали: l поклажа с экрана сборов */
    arrive(a, b, l) {
      if (!l) return;
      if (l.bare) { for (const k in G.pan) G.pan[k] = Math.round(G.pan[k] * .5); sumFood(); for (const e of [a, b]) feel(e, 'Всё своими руками', 8, 12); say('Основатели пришли без поклажи. Еда: −50%, настроение основателей: +8 на год.', 'good'); return; }
      const c = N / 2; if (load1(l) > CAP) return; let sp = null;
      for (const [x, y] of [[-1, 3], [-4, 2], [-4, 3], [-1, 4], [2, 3], [-5, 1], [3, 2]]) if (!sp && [0, 1].every(i => pass(c + x + i, c + y) && !G.tree[ix(c + x + i, c + y)] && !occ[ix(c + x + i, c + y)])) sp = [c + x, c + y]; sp ||= [c - 1, c + 3];
      const items = Object.keys(THING).filter(k => l[k] > 0).map(k => [k, Math.min(l[k], THING[k].max)]);
      if (items.length) { G.cart = { x: sp[0], y: sp[1], items, p: 0 }; a.x = sp[0] - .9; a.y = sp[1] + 1; b.x = sp[0] + 3; b.y = sp[1] + 1; }
      if (l.pet && PET[l.pet]) { const q = mkAnimal(l.pet, sp[0] + 1, sp[1] + 2.1, 1); q.nm = PETN[l.pet]; if (SEXED[l.pet]) q.f = l.pet === 'goat' ? 1 : 0; feel(a, `${q.nm} пришёл с нами`.replace(/пришёл/, l.pet === 'deer' ? 'пришёл' : 'пришла'), 4, 12); }
      G.memo = 'Повозка из старой рощи стоит у Сердца. Снимите паузу, и эльфы её разгрузят.';
      say(`Повозка из старой рощи встала у Сердца.${items.length ? ` В ней: ${listTxt(items)}.` : ''}${l.pet ? ` С вами ${PET[l.pet][0].toLowerCase()} по имени ${PETN[l.pet]}.` : ''}`, 'good', sp[0], sp[1]);
    },
    job(e) { return G.cart && !G.foes.length && !G.elves.some(q => q !== e && q.job && q.job.k === 'unpack' && G.elves.length > 2 && count1() < 2) ? { k: 'unpack' } : null; },
    command(e, t) { return t.t === 'cart' ? G.cart ? give(e, { k: 'unpack' }) || 'ok' : 'Повозка уже пуста' : null; },
    obey(e, o) { return o.k === 'unpack' && G.cart ? { k: 'unpack' } : null; },
    run(e, j, dt, h) {
      if (j.k !== 'unpack') return false; const c = G.cart; if (!c) { h.fin(); return true; }
      j.w = (j.w || 0) + dt; if (!go(e, c.x + (e.x > c.x + 1 ? 2.8 : -.8), c.y + 1, dt, .5) && j.w < 25) return true;
      j.p = (j.p || 0) + dt; if (j.p < 3) return true;
      const it = c.items[0]; it[1]--; THING[it[0]].give(); FX.push({ k: 'txt', x: c.x + 1, y: c.y - .4, t: THING[it[0]].n, c: '#ffe9a8' }); if (!it[1]) c.items.shift();
      if (!c.items.length) { G.cart = null; G.seeds += 2; FX.push({ k: 'bloom', x: c.x + 1, y: c.y + .6, r: 2 }); say('Повозка разгружена и разобрана. Семена: +2.', 'good', c.x, c.y); }
      h.fin(); return true;
    }
  };

  /* ---------- Рисунок: сани-лодка из живых ветвей, на них поклажа ---------- */
  const cartSpr = () => xAt(spr('xcart', 100, 76, c => {
    c.translate(12, 30); shade(c, 34, 33, 38, 8);
    pth(c, 'M-4 30Q-8 18 2 12M70 30Q80 24 78 8Q76 0 70 4', 0, '#7a4a2c', 4); pth(c, 'M-2 14H72Q70 32 58 34H12Q0 32 -2 14Z', '#a06a48'); pth(c, 'M-2 14H72Q71 21 69 24H1Q-1 20 -2 14Z', '#d29a60');
    for (const x of [10, 24, 38, 52, 64]) pth(c, `M${x} 14V33`, 0, '#7a4a2c', 1.6); pth(c, 'M-4 13H74', 0, '#f0cf95', 3.4);
    for (const [x, y, w, r] of [[-2, 14, 14, -.4], [20, 13, 12, .2], [46, 13, 13, -.2], [72, 13, 14, .4]]) xLeaf(c, x, y, w, 8, r, '#4b9457', '#cdf0a0');
    for (const x of [12, 58]) { el(c, x, 34, 9, 9, '#6a4030'); el(c, x, 34, 6, 6, '#c98d55'); el(c, x, 34, 2.4, 2.4, '#6a4030'); }
  }), 12, 30);
  const PACK = {
    food: c => { el(c, 0, -5, 8, 6, '#e3b878'); el(c, -2, -8, 5, 2.4, '#fff3d6'); }, berry: c => { pth(c, 'M-7 -8H7L5 0H-5Z', '#8a5a3c'); el(c, 0, -12, 8, 6, '#4b9457'); for (const x of [-4, 0, 4]) el(c, x, -12 + x % 3, 1.8, 1.8, '#d8344f'); },
    seeds: c => { el(c, 0, -5, 6, 6, '#c9a070'); pth(c, 'M-3 -10H3', 0, '#7a4a2c', 2); }, coat: c => { pth(c, 'M-8 0V-6Q0 -10 8 -6V0Z', '#f6efe2'); pth(c, 'M-8 -3H8', 0, '#c9bba8', 1.6); }, bow: c => { pth(c, 'M-4 -18Q8 -9 -4 0', 0, '#d8a870', 2.6); pth(c, 'M-4 -18V0', 0, '#fff6e0', 1); },
    blade: c => { pth(c, 'M-1 -18Q4 -10 1 -4H-3Q-4 -10 -1 -18Z', '#dff3ff'); pth(c, 'M-4 -3H4', 0, '#8a5a3c', 2.4); }, mail: c => { el(c, 0, -8, 7, 8, '#8a5a3c'); el(c, 0, -8, 4.6, 5.6, '#b9825a'); }, know: c => { for (const y of [-3, -7]) { pth(c, `M-7 ${y}H7`, 0, '#fff3d6', 4); el(c, -7, y, 1.6, 2.2, '#b9774a'); el(c, 7, y, 1.6, 2.2, '#b9774a'); } },
    mana: c => { el(c, 0, -5, 5, 5.4, '#8fd3ee'); pth(c, 'M0 -10V-13', 0, '#5a7fa8', 3); }, bar: c => pth(c, 'M-7 0L-4 -6H4L7 0Z', '#e9a15a')
  };
  MODS.cart.drawL = (c, V) => {
    const k = G.cart; if (!k || k.x < V.x0 - 3 || k.x > V.x1 + 1 || k.y < V.y0 - 2 || k.y > V.y1 + 2) return;
    V.L.push([k.y + .9, () => { const s = cartSpr(), X = k.x * T, Y = k.y * T; let i = 0; for (const [q, n] of k.items) for (let m = 0; m < n && i < 12; m++, i++) { c.save(); c.translate(X + 8 + i % 6 * 10, Y + 14 - (i / 6 | 0) * 9); PACK[q](c); c.restore(); } c.drawImage(s, X - s.px, Y - s.py + 2, s.w, s.h); }]);
  };

  MODS.cart.ui = {
    CAP, SET, THING, PET, load: load1,
    hit(p) { const c = G.cart; if (!c || [...G.elves, ...G.foes, ...G.animals].some(u => Math.hypot(u.x - p.x, u.y - .5 - p.y) < .5)) return null; return p.x > c.x - .3 && p.x < c.x + 2.4 && p.y > c.y - .6 && p.y < c.y + 1.4 ? { t: 'cart' } : null; },
    sel(s) { if (s.t !== 'cart' || !G.cart) return null; return ['Повозка из старой рощи', `<p>Эльфы разгрузят её сами, когда освободятся.</p>${G.cart.items.map(([k, n]) => `<div class="th req"><span>${THING[k].n}${n > 1 ? ` ×${n}` : ''}<small style="display:block">${THING[k].t}</small></span></div>`).join('')}<div class="row"><button class="go" data-m="cart" data-a="now" data-v="">Разгрузить сейчас</button></div>`]; },
    act(a, v, C) { if (a === 'now') { let n = 0; for (const e of G.elves) if (!e.down && !refuse(e)) { give(e, { k: 'unpack' }); n++; } if (!n) return 'Сейчас послать некого'; C.toast('Основатели разбирают поклажу', 'good'); } },
    /* экран сборов перед началом: l поклажа, k выбранный готовый набор */
    pack(l, k) {
      const w = load1(l), left = CAP - w, step = (a, v, t, off, s) => `<button data-${a}="${v}" ${off ? 'disabled' : ''} aria-label="${s}">${t}</button>`;
      return `<h2>Что взять в дорогу</h2><p>Вам дают одну повозку. Возьмите готовый набор или соберите свой. Дорожная еда и 10 семян уже с вами.</p>${Object.keys(SET).map(q => `<button class="fnd ${q === k ? 'on' : ''}" data-set="${q}" aria-pressed="${q === k}"><b>${SET[q].n}</b><span>${SET[q].d}</span>${SET[q].l.bare ? '' : `<span><i>С собой:</i> ${listTxt(Object.keys(THING).filter(k => SET[q].l[k]).map(k => [k, SET[q].l[k]]))}, ${PET[SET[q].l.pet][0].toLowerCase()}.</span>`}</button>`).join('')}
      ${l.bare ? '' : `<h3>Поклажа</h3>${Object.keys(THING).map(q => { const t = THING[q], n = l[q] || 0; return `<div class="pk"><span><b>${t.n}</b><small>${t.t}\nВес: ${t.c}.</small></span>${step('dn', q, '−', !n, 'Убрать: ' + t.n)}<i>${n}</i>${step('up', q, '+', n >= t.max || t.c > left, 'Добавить: ' + t.n)}</div>`; }).join('')}<h3>Спутник</h3><div class="pets">${[['', ['Никого', 0, 'Идём без зверя.']], ...Object.entries(PET)].map(([q, [n, c, d]]) => `<button class="${(l.pet || '') === q ? 'on' : ''}" data-pet="${q}" ${c - (l.pet ? PET[l.pet][1] : 0) > left ? 'disabled' : ''}>${n}<small>${d}${c ? `\nВес: ${c}.` : ''}</small></button>`).join('')}</div>`}
      <div class="ft pkf">${l.bare ? '' : `<p class="wt"><b>Вес ${w} из ${CAP}</b><s><u style="width:${w}%"></u></s></p>`}<button data-bk="1">Назад</button><button class="go" data-ok="1">В путь</button></div>`;
    }
  };
}
