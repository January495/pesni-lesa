/* Песни леса: дикие ягодники и грибные места. Растут в лесу сами и готовы с первого дня.
   G.wp: [{i клетка, k 'berry'|'shroom', g зрелость 0..1, want игрок просил собрать}]. Крючки описаны в MODS.md. */
{
  const KIND = {
    berry: { n: 'Дикий ягодник', y: 4, months: 4, from: 4, to: 9, max: 10, d: 'Кусты со спелыми ягодами в лесу.\nЕда за сбор: +4.\nНовый урожай: через 4 месяца.\nРастёт: с 4-го по 9-й месяц.' },
    shroom: { n: 'Грибное место', y: 3, months: 3, from: 3, to: 11, max: 8, d: 'Грибная поляна в тени деревьев.\nЕда за сбор: +3.\nНовый урожай: через 3 месяца.\nРастёт: с 3-го по 11-й месяц.' }
  };
  const X = i => i % N, Y = i => i / N | 0, far = i => Math.hypot(X(i) + .5 - N / 2, Y(i) + .5 - N / 2);
  const at = i => (G.wp || []).find(p => p.i === i), ripe = p => p.g >= 1;
  const canGrow = i => bare(i) && !(G.bog || []).some(b => b.i === i);
  /* своя случайность: общий ряд rnd() не сдвигается, набеги и события старой партии остаются прежними */
  const dice = () => { G.ws = (Math.imul(G.ws ?? (G.seed | 0) + 77, 1664525) + 1013904223) >>> 0; return G.ws / 4294967296; };
  /* место в лесу: рядом взрослое дерево, другие дикие места не ближе трёх клеток */
  const spot = () => {
    for (let t = 0; t < 400; t++) {
      const a = dice() * 7, r = 6 + dice() * 14, x = N / 2 + Math.cos(a) * r | 0, y = N / 2 + Math.sin(a) * r | 0; if (!inb(x, y)) continue;
      const i = ix(x, y); if (!canGrow(i) || !pass(x, y) || !shady(i) || G.wp.some(p => Math.hypot(X(p.i) - x, Y(p.i) - y) < 3)) continue; return i;
    }
    return -1;
  };
  const grow1 = (k, g) => { const i = spot(); if (i >= 0) G.wp.push({ i, k, g, want: 0 }); };
  const best = () => G.elves.filter(e => !e.down && !e.ord).sort((a, b) => spd(b, 'garden') - spd(a, 'garden'))[0];
  const send = i => { const e = best(); if (!e) return 'Все заняты вашими приказами'; const no = refuse(e); if (no) return typeof no === 'string' ? no : `${e.n} сейчас не слушает`; give(e, { k: 'gather', i }); return e; };

  /* ---------- Сад: хватит ли его на год ---------- */
  const EAT = 130, lush = () => G.lv.grow > 2 ? 1.5 : G.lv.grow > 1 ? 1.25 : 1;
  /* сколько еды клетка даст за год с учётом порчи: ягоды успевают две-три смены, грибы в тени четыре */
  const cellYear = (k, i) => ({ grain: 6, berry: 5.4, shroom: shady(i) ? 6.6 : 2.2, moon: 4.4 })[k] || (CROPS[k].yr || 0) * (CROPS[k].shade && !shady(i) ? .35 : 1);
  /* сколько из этого доживёт до зимы: с 9-го месяца до первых ягод весной эльф съедает COLD. Ягоды почти все гниют раньше */
  const COLD = 75, cellCold = (k, i) => ({ grain: 6, berry: 1, shroom: shady(i) ? 4.4 : 1.5, moon: 4.4, duskb: 3, wgrain: 1.5, bberry: 5, bshroom: shady(i) ? 5 : 1.7 })[k] || 0;
  const sum1 = f => { let n = 0; for (let i = 0; i < N * N; i++) { const c = G.crop[i]; if (c) n += f(c.was || c.k, i); } return n * lush(); };
  /* зимний запас сверх места в закромах на треть сгниёт до весны; full: сколько прокормил бы сад, если места хватает */
  const full = () => sum1(cellCold) * MODS.shop.sated() / COLD, cold = () => { if (EV()) return 1e9; const n = sum1(cellCold), c = foodCap(); return (n - Math.max(0, n - c) * .35) * MODS.shop.sated() / COLD; }, fed = () => Math.min(sum1(cellYear) * MODS.shop.sated() / EAT, cold()), mouths = () => G.elves.length + MODS.kids.eats() / 10;
  /* зиму кормят колос, корень и грибы: их сеют раньше ягод */
  const season1 = () => { const m = month(); return EV() || m < 3 ? 'grain' : m < 7 && has(CROPS.moon.need) ? 'moon' : 'shroom'; };
  /* место под грядку: рядом с Сердцем, не ломая рощу; грибам нужна тень */
  /* круг у Сердца (FREE клеток) и крест из проходов в 2 клетки свободны: там встанут дома и пройдут эльфы */
  const FREE = 5, clear2 = (x, y) => { for (let b = y; b < y + 3; b++) for (let a = x; a < x + 3; a++) if (a === N / 2 || a === N / 2 - 1 || b === N / 2 || b === N / 2 - 1 || Math.hypot(a + .5 - N / 2, b + .5 - N / 2) < FREE) return false; return true; };
  const bed = k => bed1(k, 1) || bed1(k);
  const bed1 = (k, wide) => {
    let b = null, bs = 1e9; for (let y = 10; y < N - 12; y++) for (let x = 10; x < N - 12; x++) { if (wide && !clear2(x, y)) continue; let n = 0; for (let q = 0; q < 9; q++) { const i = ix(x + q % 3, y + (q / 3 | 0)); if (bare(i) && !at(i) && (!CROPS[k].shade || shady(i))) n++; else if (PB[i]) n = -9; } if (n < 7) continue; const v = Math.hypot(x + 1.5 - N / 2, y + 1.5 - N / 2 - 1) + (9 - n) * 3; if (v < bs) { bs = v; b = { x, y }; } } return b;
  };
  /* колос кормит с осени, до него живут ягодами: по грядке ягод на эльфа, с очагом меньше */
  const thin = () => (month() < 7 || EV()) && G.crop.filter(c => c && CROPS[c.k].soon).length < G.elves.length * 8 / MODS.shop.sated(), few = () => fed() < mouths() + 1 || thin(), next = () => thin() && !(month() < 3 && cold() < mouths() + 1) ? 'berry' : season1();
  /* сколько месяцев запаса нужно сейчас, чтобы дожить до первых ягод */
  const toSpring = () => { const m = month(); return m > 8 && !EV() ? 16 - m : 3; };
  /* хватит ли зимой: в 10-м месяце нужно 6 месяцев запаса. Пустая строка, если хватит */
  const short = (gap = 0) => { const m = month(), a = foodMonths(), t = m > 9 ? 16 - G.t / DAY % 12 - 1 : 0; return year() > 1 && !EV() && t && a < t - gap && a >= 1 ? `Еды до первых ягод не хватит: есть на ${a.toFixed(1).replace('.', ',')} мес, нужно на ${t.toFixed(1).replace('.', ',')}` : ''; };
  /* досадить, чтобы сад кормил всех и ещё одного */
  const fill = () => { let n = 0, k = next(); while (n < 14 && few()) { k = next(); const b = bed(k); if (!b || !plot(b.x, b.y, k)) break; n++; } return [n, k]; };
  /* колос, который не успели посеять, до весны уступает место ягодам */
  const fallow = m => {
    if (m === 3) { let n = 0; for (const c of G.crop) if (c && c.k === 'grain' && c.g < 0) { c.k = 'berry'; c.was = 'grain'; n++; } if (n) say(`Колос сеять поздно. Пустых клеток отдано ягодам: ${n}. Весной там снова будет колос.`); }
    if (m === 1 || m === 2) for (const c of G.crop) if (c && c.was && c.g < 0) { c.k = c.was; delete c.was; }
  };

  /* прокормит ли роща ещё одного: запас на 3 месяца, осенью до весны, и сад на всех, либо запас на 9 месяцев */
  const guest = () => {
    if (MODS.ring.on('mist')) return 'дорогу скрывает Кольцо Тумана';
    const n = mouths(), m = foodMonths() * MODS.garden.open() * n / (n + 1), f = fed(), t = toSpring(); if (beds() <= G.elves.length) return 'нужно свободное место для сна'; if (m < t) return `вместе с новичком нужен запас еды ${t > 3 ? 'до весны, месяцев: ' + t : 'на 3 месяца'}, сейчас ${Math.max(0, Math.floor(m * 10) / 10).toFixed(1).replace('.', ',')}`;
    return m < 9 && f < (n + 1) * .95 ? `сад прокормит ${Math.floor(f)} из ${Math.ceil(n + 1)} ${Math.ceil(n + 1) % 10 === 1 && Math.ceil(n + 1) % 100 !== 11 ? 'эльфа' : 'эльфов'}` : '';
  };
  MODS.wild = {
    clear2, t: { fed, fill, cold, toSpring }, guest, few, short, mouths,
    jobn: { gather: 'собирает дикое в лесу' },
    init(G) {
      if (!G.wp) { reocc(); G.wp = []; for (const k in KIND) for (let n = 0; n < KIND[k].max; n++) grow1(k, 1); }
      if (G.gardenOk) return; G.gardenOk = 1; if (!G.log.length) return;
      // партия со старыми урожаями: пустые клетки колоса уходят под ягоды, а голодающей роще один раз помогает лес
      if (month() > 2 && month() < 7 && !EV()) for (const c of G.crop) if (c && c.k === 'grain' && c.g < 0) { c.k = 'berry'; c.was = 'grain'; }
      if (foodMonths() >= 2) return; const n = G.elves.length * 25; addFood('wild', n); for (const p of G.wp) p.g = 1; for (const c of G.crop) if (c && c.g >= 0 && c.g < .75 && (c.k === 'berry' || c.k === 'shroom')) c.g = .75;
      G.memo = `Роща голодала, и лес помог. Еда: +${n}. Ягоды и грибы почти поспели.`;
    },
    month(m) {
      fallow(m); const f = fed(), n = mouths(); if ((m === 1 || m === 2 && G.crop.some(c => c) || m === 4) && G.t > DAY && (f < n * .9 || thin())) say(`${f < n * .9 ? `${f === cold() ? 'Зимой сад' : 'Сад'} ${Math.floor(f) ? `прокормит только ${Math.floor(f)} из ${Math.ceil(n)} ${Math.ceil(n) % 10 === 1 && Math.ceil(n) % 100 !== 11 ? 'эльфа' : 'эльфов'}` : 'никого не прокормит'}` : 'До осени не хватит ягод'}. Откройте меню «Сад» и нажмите «Посадить недостающее».`, 'warn');
      if (m === 9 && year() > 6 && G.food > foodCap() * 1.25) say(`Урожай не помещается: ${Math.round(G.food)} еды, места на ${foodCap()}. Лишнее портится в несколько раз быстрее. Нужны полки или погреб.`, 'warn');
      if (m === 10 && short()) say(`${short()}. Посейте грибы, они растут и зимой.${MODS.shop.kit() ? '' : ' С очагом еды хватит дольше.'}`, 'alert');
      G.wp = G.wp.filter(p => canGrow(p.i));
      for (const k in KIND) { const q = KIND[k]; if (m >= q.from && m <= q.to && G.wp.filter(p => p.k === k).length < q.max) grow1(k, 0); }
    },
    slow(dt) { const m = EV() ? 6 : WI() ? 12 : month(); for (const p of G.wp) { const q = KIND[p.k]; if (p.g < 1 && m >= q.from && m <= q.to) p.g = Math.min(1, p.g + dt / (DAY * q.months)); } },
    /* ближайшее спелое место: сначала то, о чём просил игрок, остальное при малом запасе */
    near(e, taken, urgent) {
      const low = foodMonths() * G.rat < (urgent ? 1.2 : 3); let b = null, bd = 1e9;
      for (const p of G.wp) { if (!ripe(p) || taken.has(p.i) || p.no > G.t || !low && !p.want) continue; const d = Math.hypot(X(p.i) - e.x, Y(p.i) - e.y) - (p.want ? 100 : 0); if (d < bd) { bd = d; b = p; } }
      return b && { k: 'gather', i: b.i };
    },
    command(e, t) { if (t.t !== 'wild') return null; const p = at(t.i); if (!p || !ripe(p)) return 'Здесь ещё ничего не созрело'; return give(e, { k: 'gather', i: t.i }) || 'ok'; },
    obey(e, o) { if (o.k !== 'gather') return null; const p = at(o.i); return p && ripe(p) ? { k: 'gather', i: o.i } : null; },
    run(e, j, dt, h) {
      if (j.k !== 'gather') return false; const p = at(j.i); if (!p || !ripe(p)) { h.fin(); return true; }
      j.w = (j.w || 0) + dt; if (j.w > 60) { p.no = G.t + DAY * .5; if (e.ord && e.ord.k === 'gather') e.ord = null; h.fin(); return true; }
      if (!go(e, X(j.i) + .5, Y(j.i) + .9, dt, .7) || !h.act('garden', 8)) return true;
      const q = KIND[p.k], n = Math.round(q.y * MODS.years.mast()); p.g = 0; p.want = 0; MODS.haul.reap(j.i, 'wild', n); G.st.wild = (G.st.wild || 0) + n; FX.push({ k: 'txt', x: e.x, y: e.y - .6, t: '+' + n, c: '#ffe9a8' }); h.fin(); return true;
    }
  };

  /* ---------- Рисунок ---------- */
  const bush = (r, s) => xAt(spr(`wildb${r}${s === 3 ? 3 : 1}`, 40, 38, c => {
    const l = s === 3 ? ['#5d6f86', '#8fa3b5', '#dfe7ef'] : ['#2f5f38', '#4a8a45', '#7dbb5e'];
    el(c, 20, 32, 15, 4.5, 'rgba(40,24,44,.25)'); for (const [x, y, q] of [[11, 24, 8], [29, 24, 8], [20, 19, 11], [20, 27, 9]]) xPuff(c, x, y, q, l);
    if (r) for (const [x, y] of [[10, 21], [15, 26], [20, 14], [26, 19], [31, 24], [22, 24], [15, 16], [27, 29]]) { el(c, x, y, 2.7, 2.7, '#a93f5a'); el(c, x - .8, y - .9, .9, .9, '#dfa0ab'); }
  }), 4, 8);
  const caps = (r, s) => xAt(spr(`wilds${r}${s === 3 ? 3 : 1}`, 40, 38, c => {
    el(c, 20, 31, 14, 4.5, 'rgba(40,24,44,.22)'); for (const [x, y, q] of [[8, 30, 4], [32, 31, 4], [20, 33, 4]]) xPuff(c, x, y, q, s === 3 ? ['#aebfd2', '#dfe7ef', '#fff'] : ['#3f5e2f', '#6c8a3a', '#a9c568']);
    for (const [x, y, z] of r ? [[13, 29, 1], [27, 30, 1.1], [20, 25, 1.45]] : [[14, 30, .45], [26, 31, .5]]) { el(c, x, y - 3 * z, 2.3 * z, 5 * z, '#f5e8d6'); el(c, x, y - 8 * z, 7.5 * z, 4.8 * z, '#ad6245'); el(c, x - 2 * z, y - 9.4 * z, 3 * z, 1.4 * z, '#c89672'); el(c, x + 3 * z, y - 8 * z, 1.1 * z, .9 * z, '#ffe9c8'); }
  }), 4, 8);
  MODS.wild.drawL = (c, V) => {
    for (const p of G.wp) {
      const x = X(p.i), y = Y(p.i); if (x < V.x0 - 1 || x > V.x1 + 1 || y < V.y0 - 1 || y > V.y1 + 1) continue;
      V.L.push([y + .8, () => { const s = (p.k === 'berry' ? bush : caps)(ripe(p) ? 1 : 0, V.s); c.drawImage(s, x * T - s.px, y * T - s.py, s.w, s.h); if (p.want && ripe(p)) { c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.beginPath(); c.ellipse(x * T + 16, y * T + 24, 17, 6, 0, 0, 7); c.stroke(); } }]);
    }
  };

  /* ---------- Экран ---------- */
  const B = (a, v, t, k) => `<button data-m="wild" data-a="${a}" data-v="${v}" ${k ? `class="${k}"` : ''}>${t}</button>`;
  MODS.wild.ui = {
    garden() {
      const f = fed(), n = Math.ceil(mouths()), w = f === cold(), ok = f >= n && !thin(), k = next(), ripe = G.crop.filter(c => c && c.g >= 1).length, who = G.elves.filter(e => e.pr.garden > 0 && !e.down).length, now = G.elves.filter(e => e.job && e.job.k === 'reap').length; let bare = 0; for (const c of G.crop) if (c && c.g < 0) bare++;
      return `<div class="card flat"><h3>${w ? 'Зимой сад' : 'Сад'} ${f < 1 ? 'никого не прокормит' : `прокормит ${Math.floor(f)} ${Math.floor(f) % 10 > 0 && Math.floor(f) % 10 < 5 && (Math.floor(f) % 100 < 11 || Math.floor(f) % 100 > 14) ? 'эльфа' : 'эльфов'}`}${f < 1 ? '' : `, в роще их ${n}`}</h3><small>${ok ? few() ? 'Всем, кто живёт в роще, грядок хватает на год, если есть кому сеять и убирать.\nНовый эльф придёт, когда их хватит и на него. Кнопка добавит грядку.' : 'Грядок хватает на год и на одного новичка, если есть кому сеять и убирать.' : f >= n ? 'На год хватит, но колос поспеет только осенью, а ягод до неё мало. Кнопка разметит грядки у Сердца рощи.' : `Не хватает грядок: ${Math.max(1, Math.ceil((n - f) * (w ? COLD : EAT) / (9 * (w && k !== 'berry' ? cellCold : cellYear)(k, G.blds[0].x + G.blds[0].y * N) * lush() * MODS.shop.sated())))}. Кнопка разметит их у Сердца рощи с небольшим запасом.${w ? '\nЗимой кормят колос, корень и грибы, ягоды сгниют.' : ''}`}${w && Math.floor(full()) > Math.floor(f) ? `\nС новыми полками и погребом прокормит: ${Math.floor(full())}.` : ''}${bare ? ` Клеток без посева: ${bare}.` : ''}${ripe ? `\nСпелых клеток: ${ripe}, ${who ? `убирают: ${now}` : 'убирать некому'}.` : ''}</small>${who ? '' : '<small class="mi">У всех работа «Сад» на 0. Откройте эльфа, «Умения», и поставьте «Сад» 3.</small>'}${few() ? `<div class="row">${B('fill', 1, `Посадить недостающее: ${({ grain: 'колос', berry: 'ягоды', shroom: 'грибы', moon: 'корень' })[k]}${k === 'grain' && thin() ? ' и ягоды' : ''}`, ok ? '' : 'go')}</div>` : ''}</div>`;
    },
    plant() {
      const r = G.wp.filter(ripe), w = r.filter(p => p.want).length, sum = r.reduce((a, p) => a + KIND[p.k].y, 0);
      return `<div class="card flat"><h3>Дикая еда в лесу</h3><small>${r.length ? `Спелых мест: ${r.length}.\nЕда: +${sum}.\nКогда запас мал, эльфы собирают сами.` : 'Всё спелое собрано. Новое вырастет само.'}</small>${r.length ? `<div class="row">${w < r.length ? B('all', 1, 'Собрать всё', 'go') : B('all', 0, 'Не собирать')}${B('show', 0, 'Показать')}</div>` : ''}</div>`;
    },
    hit(p) {
      if ([...G.elves, ...G.foes, ...G.animals].some(u => Math.hypot(u.x - p.x, u.y - .5 - p.y) < .6)) return null;
      const q = G.wp.find(q => q.i === ix(Math.max(0, Math.min(N - 1, p.x | 0)), Math.max(0, Math.min(N - 1, p.y | 0)))); return q ? { t: 'wild', i: q.i } : null;
    },
    sel(s) {
      if (s.t !== 'wild') return null; const p = at(s.i); if (!p) return null; const q = KIND[p.k], m = month(), on = G.elves.find(e => e.job && e.job.k === 'gather' && e.job.i === p.i);
      return [q.n, ripe(p) ? `<p>Поспело, можно собирать.\n${q.d}</p>${on ? `<p>${on.n} уже собирает.</p>` : `<div class="row">${B('go', p.i, 'Собрать сейчас', 'go')}</div>`}`
        : `<p>${m >= q.from && m <= q.to ? `Поспеет через ${daysOf((1 - p.g) * q.months * DAY)}.` : 'Сейчас холодно, не растёт.'}\n${q.d}</p><small>Созрело на ${Math.floor(p.g * 100)}%.</small>`];
    },
    act(a, v, C) {
      if (a === 'fill') { const [n, k] = fill(); if (!n) return k === 'shroom' ? 'Рядом нет тени для грибов. Соберите дикое, а весной посейте колос.' : 'Рядом нет свободной земли'; C.toast(`Размечено грядок: ${n}. ${G.seeds >= n ? 'Эльфы скоро посеют.' : `Семян нужно: ${n}, есть ${G.seeds | 0}. Семена дают олени, урожай и лес.`}`, G.seeds >= n ? 'good' : 'warn'); return; }
      if (a === 'all') { for (const p of G.wp) p.want = +v && ripe(p) ? 1 : 0; if (+v) C.toast('Эльфы идут за дикой едой', 'good'); return; }
      if (a === 'go') { const r = send(+v); if (typeof r === 'string') return r; C.toast(`${r.n} ${gv(r, 'пошёл', 'пошла')} собирать`, 'good'); return; }
      if (a === 'show') { const p = G.wp.filter(ripe).sort((a, b) => far(a.i) - far(b.i))[0]; if (!p) return; C.sel = { t: 'wild', i: p.i }; C.open('sel'); C.lookAt(X(p.i), Y(p.i)); }
    }
  };
}
