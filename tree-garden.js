/* Песни леса: узоры сада, узлы sad1–sad5 (tree.js). Подключён после years.js.
   G.mix { got: { росток: { by, y } }, on: { k росток, a клетки первой грядки, b второй, u когда готов, by } | null, y год последнего сращивания }
   G.feast { n сколько оставляют каждый год, q оставлено этой осенью, y год } · G.warm { u до какого времени круг держит лето }.
   Клетки сращиваемых грядок не засеяны и закрыты сроком c.no, поэтому сами освободятся, что бы ни случилось. */
{
  const X = i => i % N, Y = i => i / N | 0, know = l => MODS.study.know('sad' + l), n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, cl = n => `${n} ${pl(n, 'клетка', 'клетки', 'клеток')}`;

  /* ---------- sad3: ростки. Признаки: shade тень, free без семян, cold гибнет в 10-м месяце, fr доля урожая в ранний мороз, yr еды с клетки за год с учётом порчи, soon кормит до осени ---------- */
  const P = [['berry', 'shroom', 'duskb'], ['grain', 'moon', 'wgrain'], ['berry', 'grain', 'bberry'], ['shroom', 'grain', 'bshroom']], SEED = 20, MANA = 40, TERM3 = 3, HALF = .5, MINC = 4;
  const new1 = (k, o) => { CROPS[k] = { need: ['mix', k], ...o }; ROT[k] = o.rot; };
  new1('duskb', { n: 'Тенеягода', im: 'berry', hue: { '#e2405a': '#8a5be0', '#5f9e46': '#4a7f86' }, soon: 1, yr: 6, days: 3, y: 2.2, m: [1, 12], rot: .15, winter: 1, w: [1.4, 1.6], dry: .65, tip: 'Ягода, которая не ждёт ни солнца, ни весны.\nСев: круглый год, тень не нужна.\nЗреет: 3 месяца, и зимой тоже.\nЕда с клетки: 2,2.\nПорча: 15% в месяц.' });
  new1('wgrain', { n: 'Зимний колос', im: 'grain', hue: { '#e9d9a0': '#dff0ff', '#c9ad62': '#8fb3d0', '#9fc487': '#9cccc6', '#6fa35c': '#5f9c9c' }, yr: 4.8, days: 6.4, y: 5, m: [9, 10], rot: .03, winter: 1, w: [2.4, 3.4], dry: .7, tip: 'Колос, который спит под снегом и встаёт весной.\nСев: 9-й и 10-й месяцы.\nУборка: с 3-го по 5-й месяц.\nЕда с клетки: 5.\nПорча: 3% в месяц.' });
  new1('bberry', { n: 'Хлебная ягода', im: 'berry', hue: { '#e2405a': '#f0b13e', '#5f9e46': '#94a545' }, cold: 1, yr: 7.2, days: 4, y: 4.2, m: [1, 5], rot: .04, w: [1.8, 2.4], dry: .45, tip: 'Сытная ягода, из неё пекут.\nСев: с 1-го по 5-й месяц.\nЗреет: 4 месяца. Мороз 10-го месяца её губит.\nЕда с клетки: 4,2.\nПорча: 4% в месяц.' });
  new1('bshroom', { n: 'Хлебный гриб', im: 'shroom', hue: { '#c06ad0': '#e0a648', '#8f6a9c': '#a98c5c' }, shade: 1, yr: 7, days: 5, y: 3.4, m: [1, 12], rot: .04, winter: 1, w: [1.8, 2.4], dry: .6, tip: 'Гриб с хлебной мякотью, любит тень взрослых деревьев.\nСев: круглый год.\nЗреет: 5 месяцев, без тени почти втрое дольше.\nЕда с клетки: 3,4.\nПорча: 4% в месяц.' });
  const WITH = { berry: 'ягодником', shroom: 'грибницей', grain: 'колосом', moon: 'лунным корнем' }, NEAR = { berry: 'ягодник', shroom: 'грибницу', grain: 'колос', moon: 'лунный корень' };
  const pair = (a, b) => (P.find(q => q[0] === a && q[1] === b || q[0] === b && q[1] === a) || [])[2], M = () => G.mix, busy = i => !!M().on && (M().on.a.includes(i) || M().on.b.includes(i));
  /* соседние клетки той же культуры, готовые к сращиванию */
  const patch = i => { const k = G.crop[i].k, s = [i], v = new Set(s); while (s.length) { const c = s.pop(); for (const d of [1, -1, N, -N]) if (G.crop[c + d] && G.crop[c + d].k === k && !v.has(c + d)) { v.add(c + d); s.push(c + d); } } return [...v]; };
  /* с чем можно срастить грядку: соседи не дальше двух клеток */
  const mates = i => {
    const c0 = G.crop[i]; if (!c0 || busy(i)) return []; const best = {}, A = patch(i);
    for (const a of A) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { if (!inb(X(a) + x, Y(a) + y)) continue; const j = ix(X(a) + x, Y(a) + y), c = G.crop[j], k = c && !busy(j) && pair(c0.k, c.k), d = Math.hypot(x, y) + Math.hypot(X(a) - X(i), Y(a) - Y(i)) * .1; if (k && !M().got[k] && (!best[k] || d < best[k].d)) best[k] = { k, a, j, d, o: c.k }; }
    return Object.values(best).map(q => { const mx = (X(q.a) + X(q.j)) / 2, my = (Y(q.a) + Y(q.j)) / 2, cut = l => l.filter(z => G.crop[z].g >= HALF).sort((p, r) => Math.hypot(X(p) - mx, Y(p) - my) - Math.hypot(X(r) - mx, Y(r) - my) || p - r).slice(0, 9); return { ...q, A: cut(A), B: cut(patch(q.j)) }; });
  };
  const wait3 = () => M().on ? `Уже сращивают: ${CROPS[M().on.k].n}. Осталось: ${daysOf(M().on.u - G.t)}` : M().y === year() ? 'В этом году росток уже выводили. Следующий после нового года' : '';
  const mixNo = q => wait3() || (q.A.length < MINC || q.B.length < MINC ? `Обе грядки должны созреть хотя бы наполовину. Готовых клеток: ${q.A.length} и ${q.B.length}, нужно по ${MINC}` : G.seeds < SEED ? `Нужно семян: ${SEED}, есть ${G.seeds | 0}` : G.mana < MANA ? `Нужно маны: ${MANA}, есть ${G.mana | 0}` : '');
  function mix(i, k) {
    if (!know(3)) return 'Этого роща ещё не умеет'; const q = mates(i).find(z => z.k === k); if (!q) return 'Подходящей грядки рядом нет'; const no = mixNo(q); if (no) return no;
    const e = G.elves.slice().sort((a, b) => b.sk.garden - a.sk.garden || a.id - b.id)[0], u = G.t + TERM3 * DAY; G.seeds -= SEED; G.mana -= MANA;
    for (const c of [...q.A, ...q.B]) Object.assign(G.crop[c], { g: -1, e: 0, no: u }); M().on = { k, a: q.A, b: q.B, u, by: e.n }; M().y = year(); say(`${e.n} сращивает две грядки. Выйдет: ${CROPS[k].n}. Срок: ${TERM3} месяца.`, 'good', X(i) + .5, Y(i) + .5); return '';
  }
  function ripen() {
    const o = M().on; if (!o) return; const left = l => l.filter(i => G.crop[i]).length;
    if (!left(o.a) || !left(o.b)) { M().on = null; M().y = 0; for (const i of [...o.a, ...o.b]) if (G.crop[i]) delete G.crop[i].no; say(`Грядку убрали, ${CROPS[o.k].n} не выйдет. Можно начать заново.`, 'bad'); return; }
    if (G.t < o.u) return; for (const i of o.a) { const c = G.crop[i]; if (c) { c.k = o.k; c.g = -1; delete c.was; delete c.nx; } } for (const i of [...o.a, ...o.b]) if (G.crop[i]) delete G.crop[i].no;
    M().got[o.k] = { by: o.by, y: year() }; M().on = null; say(`Новый росток: ${CROPS[o.k].n}. Вывел садовник: ${o.by}. Первая грядка уже есть, новые размечайте в меню «Сад».`, 'good', X(o.a[0]) + .5, Y(o.a[0]) + .5);
  }

  /* ---------- sad1: вода не дальше двух клеток ---------- */
  const water = i => { for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) if (inb(X(i) + x, Y(i) + y)) { const g = G.gr[ix(X(i) + x, Y(i) + y)]; if (g === 2 || g === 3) return true; } return false; }, wet = i => know(1) && water(i);

  /* ---------- sad2: припас ---------- */
  const DRY = 30, OUT = 20; ROT.dry = .01; const dryN = () => G.pan.dry || 0, raw = () => Object.keys(G.pan).filter(k => k !== 'dry' && k !== 'flesh' && G.pan[k] > 0).sort((a, b) => ROT[b] - ROT[a]), rawN = () => raw().reduce((s, k) => s + G.pan[k], 0);
  MODS.shop.DO.dry = {
    at: 'kitchen', n: 'Сушёный припас', w: 'cook', t: 10, hide: () => !know(2), can: () => rawN() / DRY | 0, no: () => !know(2) ? 'Этого роща ещё не умеет' : rawN() < DRY ? `Нужно еды, кроме припаса: ${DRY}, есть ${rawN() | 0}` : '', en: () => 'Без заказа не вялят',
    d: () => `Берут: ${DRY} еды, сначала самую скоропортящуюся.\nВыходит: ${OUT} еды.\nПорча: 1% в месяц.\nЕдят последним, купцам не отдают.\nНовых эльфов не привлекает.`,
    fin(e) { let q = DRY; if (rawN() < DRY) return; for (const k of raw()) { const t = Math.min(G.pan[k], q); G.pan[k] -= t; q -= t; if (q <= 0) break; } addFood('dry', OUT); learnSk(e, 'cook', 25); FX.push({ k: 'txt', x: e.x, y: e.y - .8, t: `+${OUT} припаса`, c: '#ffe08a' }); if (!G.st.dry) say(`${e.n} ${gv(e, 'навялил', 'навялила')} первый припас. Его съедят последним.`, 'good', e.x, e.y); G.st.dry = (G.st.dry || 0) + OUT; }
  };

  /* ---------- sad4: звериный стол ---------- */
  const F = () => G.feast, GIFT = { 30: 8, 60: 14 }, KEEP = 3, after = n => foodMonths() * Math.max(0, G.food - n) / Math.max(1, G.food);
  function serve(own) {
    const f = F(); if (!f.n || f.y === year() || month() < 9 || month() > 11) return ''; if (G.food < f.n || !own && after(f.n) < KEEP) return `Нужно еды: ${f.n}, есть ${G.food | 0}`;
    takeFood(f.n); f.q = f.n; f.y = year(); say(`Звериный стол накрыт. Еда: −${f.n}. Лес ответит весной.`, 'good'); return '';
  }
  function thank() {
    const f = F(), q = f.q; if (!q) return; f.q = 0; G.seeds = Math.min(99, G.seeds + GIFT[q]); let t = `Звери вернули долг семенами: +${GIFT[q]}.`;
    if (q === 60) { if (G.animals.filter(a => a.tame).length < tameCap()) { const p = spot(5, 9), a = mkAnimal(rnd() < .5 ? 'hare' : 'deer', p.x, p.y, 1); each('tamed', a); t += ` ${a.k === 'hare' ? 'Заяц пришёл сам и остался' : 'Олень пришёл сам и остался'}.`; } else t += ' Зверь приходил, но места ему нет. Нужна Звериная поляна.'; } say(t, 'good');
  }

  /* ---------- sad5: тёплый круг ---------- */
  const RAD = 6, WM = 100, WA = 3, hc = () => ctr(G.blds[0]), inR = i => { const c = hc(); return Math.hypot(X(i) + .5 - c.x, Y(i) + .5 - c.y) <= RAD; }, isOn = () => !!G.warm && G.warm.u > G.t, warm = i => isOn() && inR(i);
  const warmNo = () => isOn() ? 'Круг уже держит лето' : EV() ? 'Кольцо Лета и так держит лето' : month() < 9 || month() > 11 ? 'Поют с 9-го по 11-й месяц. До мороза успейте в 9-м' : G.foes.length ? 'Враг у рощи, сейчас не до песен' : G.mana < WM ? `Нужно маны: ${WM}, есть ${G.mana | 0}` : G.sh.amber < WA ? `Нужно янтаря: ${WA}, есть ${G.sh.amber}` : '';
  function kindle() { const no = !know(5) ? 'Этого роща ещё не умеет' : warmNo(); if (no) return no; G.mana -= WM; G.sh.amber -= WA; G.warm = { u: (Math.floor(G.t / YEAR) + 1) * YEAR }; say('Тёплый круг держится. До конца года мороз не тронет грядки у Сердца, ягоды можно сеять.', 'good', hc().x, hc().y); return ''; }
  const inWarm = () => { let n = 0; for (let i = 0; i < N * N; i++) if (G.crop[i] && G.crop[i].k !== 'vine' && inR(i)) n++; return n; };

  let show = 0; const B = (a, v, t, k, d) => `<button ${k ? `class="${k}" ` : ''}${d ? 'disabled ' : ''}data-m="garden" data-a="${a}" data-v="${v}">${t}</button>`;
  MODS.garden = {
    t: { mates, mixNo, mix, ripen, serve, thank, kindle, warmNo, inWarm, water, P, rawN }, wet, warm, busy: i => !!G.mix && busy(i),
    /* узел срастил культуры: соседние грядки меняют порознь */
    apart: () => know(3), got: k => !!(G.mix && G.mix.got[k]),
    /* можно ли сеять k на клетке i сейчас; ягодам в круге зима не помеха */
    sow: (i, k) => sowOk(k) || k === 'berry' && month() > 9 && warm(i),
    /* доля запаса, которую видят гости: припас их не приманит */
    open: () => G.food > 0 ? 1 - Math.min(1, dryN() / G.food) : 1, dry: dryN,
    init(G) { G.mix ??= { got: {}, on: null, y: 0 }; G.feast ??= { n: 0, q: 0, y: 0 }; G.warm ??= null; },
    month(m) { if (m === 3) thank(); if (m === 10 && serve()) say(`Звериный стол не накрыли: запас мал. Нужно, чтобы еды осталось на ${KEEP} месяца.`, 'warn'); },
    slow() { if (M().on) ripen(); for (const c of G.crop) if (c && c.nx && c.g < 0) { c.k = c.nx; delete c.nx; delete c.was; } if (G.warm && G.warm.u <= G.t) G.warm = null; },
    /* подпись под грядкой, которую размечают */
    put(p) {
      const l = []; for (let q = 0; q < 9; q++) { const x = p.x + q % 3, y = p.y + (q / 3 | 0); if (inb(x, y) && free(ix(x, y))) l.push(ix(x, y)); } const w = l.filter(wet).length, r = l.filter(warm).length;
      return (w ? ` У воды: ${cl(w)}, засуха не тронет.` : '') + (r && p.crop === 'berry' && month() > 9 ? ` В Тёплом круге: ${cl(r)}, посеют сейчас.` : '');
    }
  };
  MODS.garden.ui = {
    crop(i, c) {
      let h = ''; if (c.k !== 'vine' && wet(i)) h += '<p>Жилы ручья поят эту грядку. Засуха её не тронет.</p>'; if (c.k !== 'vine' && warm(i)) h += '<p>Тёплый круг держит здесь лето до конца года.</p>'; const g = M().got[c.k]; if (g) h += `<p>Росток вывели в ${g.y}-м году. Имя садовника: ${g.by}.</p>`;
      if (!know(3)) return h; if (busy(i)) return h + `<div class="card flat"><h3>Срастается: ${CROPS[M().on.k].n}</h3><small>Осталось: ${daysOf(M().on.u - G.t)}.\nДо тех пор здесь не сеют.</small></div>`;
      const l = mates(i), can = P.filter(q => (q[0] === c.k || q[1] === c.k) && !M().got[q[2]]); if (!can.length) return h;
      if (!l.length) return h + `<div class="card flat"><h3>Срастить</h3><small>Рядом нет пары. Посадите не дальше 2 клеток:\n${can.map(q => { const o = q[0] === c.k ? q[1] : q[0]; return `${NEAR[o]}, выйдет ${CROPS[q[2]].n}`; }).join('\n')}.</small></div>`;
      return h + l.map(q => { const no = mixNo(q); return `<div class="card flat"><h3>Срастить с ${WITH[q.o]}: ${CROPS[q.k].n}</h3><small>${CROPS[q.k].tip}\n\nЦена: ${SEED} семян и ${MANA} маны.\nСрок: ${TERM3} месяца. Урожай обеих грядок пропадёт.</small>${no ? `<span class="lock">${no}.</span>` : ''}<div class="row">${B('mix', i + ':' + q.k, 'Срастить', 'go', !!no)}</div></div>`; }).join('');
    },
    plant() {
      let h = '';
      if (know(3)) { const o = M().on, w = wait3(); h += `<div class="card flat"><h3>Сращённые ростки: ${Object.keys(M().got).length} из ${P.length}</h3><small>${P.map(q => `${CROPS[q[2]].n}: ${M().got[q[2]] ? 'есть, сажайте как обычную грядку' : o && o.k === q[2] ? `срастается, ещё ${daysOf(o.u - G.t)}` : `${CROPS[q[0]].n.toLowerCase()} и ${CROPS[q[1]].n.toLowerCase()}`}.`).join('\n')}</small>${Object.keys(M().got).length < P.length ? `<small>${w ? w + '.' : 'Коснитесь грядки, рядом с которой растёт пара.'}</small>` : ''}</div>`; }
      if (know(4)) { const f = F(), y = f.y === year(); h += `<div class="card flat"><h3>Звериный стол</h3><small>Осенью роща оставляет еду лесу, весной лес отвечает.\n30 еды: 8 семян.\n60 еды: 14 семян, заяц или олень придёт сам.\n${y ? `В этом году оставили: ${f.q || f.n}. Выбор действует со следующего.` : month() > 8 && month() < 12 ? 'Стол накроют сразу.' : 'Стол накроют в 10-м месяце, если еды останется на 3 месяца.'}</small><div class="row">${[0, 30, 60].map(n => B('feast', n, n ? `${n} еды` : 'Не накрывать', f.n === n ? 'sel' : '')).join('')}</div></div>`; }
      if (know(5)) { const no = warmNo(); h += `<div class="card flat"><h3>Тёплый круг</h3><small>${isOn() ? `Лето у Сердца держится ещё ${daysOf(G.warm.u - G.t)}.` : `До конца года мороз не губит грядки у Сердца, а ягоды сеют и зимой.\nКруг: ${RAD} клеток.\nЦена: ${WM} маны и ${WA} янтаря.`}\nГрядок в круге: ${cl(inWarm())}.</small>${no && !isOn() ? `<span class="lock">${no}.</span>` : ''}<div class="row">${isOn() ? '' : B('warm', 1, 'Спеть песню', 'go', !!no)}${B('show', 1, 'Показать круг')}</div></div>`; }
      return h;
    },
    act(a, v, C) {
      if (a === 'mix') { const [i, k] = v.split(':'), no = mix(+i, k); if (no) return no; C.toast(`Срастается: ${CROPS[k].n}`, 'good'); return; }
      if (a === 'feast') { if (!know(4) || !(+v in GIFT) && +v) return; F().n = +v; const no = serve(1); if (no) { F().n = 0; return no; } return; }
      if (a === 'warm') { const no = kindle(); if (no) return no; C.toast('Тёплый круг держится', 'good'); return; }
      if (a === 'show') { show = performance.now() + 9000; C.open(''); C.lookAt(hc().x, hc().y); }
    }
  };

  /* ---------- Рисунок: готовый росток поменьше, капли у воды, свет круга ---------- */
  MODS.garden.drawUnder = (c, V) => {
    if (V.lv) return; const see = (x, y) => x >= V.x0 - 1 && x <= V.x1 + 1 && y >= V.y0 - 1 && y <= V.y1 + 1, o = M().on;
    if (isOn() || show > performance.now()) { const h = hc(); c.save(); c.fillStyle = 'rgba(255,206,110,.16)'; c.strokeStyle = 'rgba(255,224,138,.75)'; c.lineWidth = 2; c.setLineDash([7, 7]); c.beginPath(); c.arc(h.x * T, h.y * T, RAD * T, 0, 7); c.fill(); c.stroke(); c.restore(); }
    if (o) { const g = Math.min(.99, 1 - (o.u - G.t) / (TERM3 * DAY)); for (const i of [...o.a, ...o.b]) if (G.crop[i] && see(X(i), Y(i))) { c.drawImage(cropSpr(o.k, Math.max(.01, g), V.s), X(i) * T, Y(i) * T - 6, 32, 40); c.fillStyle = 'rgba(200,170,255,.18)'; c.fillRect(X(i) * T, Y(i) * T, T, T); } }
    if (V.put && V.put.m === 'plot' && know(1)) for (let y = Math.max(0, V.y0); y <= Math.min(N - 1, V.y1); y++) for (let x = Math.max(0, V.x0); x <= Math.min(N - 1, V.x1); x++) { const i = ix(x, y); if (!(free(i) || G.crop[i]) || G.gr[i] > 1 || !water(i)) continue; const X1 = x * T + 16, Y1 = y * T + 17; c.fillStyle = 'rgba(20,60,90,.55)'; c.beginPath(); c.arc(X1, Y1 + 1, 5.6, 0, 7); c.fill(); c.fillStyle = '#8fd8ff'; c.beginPath(); c.moveTo(X1, Y1 - 7); c.quadraticCurveTo(X1 + 7, Y1 + 5, X1, Y1 + 5); c.quadraticCurveTo(X1 - 7, Y1 + 5, X1, Y1 - 7); c.fill(); }
  };
}
