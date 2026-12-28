/* Песни леса: торговый навес. Четыре столба и прилавок, 9 клеток, без стен и дверей. Прежние навесы-комнаты живут в room.js и работают как раньше.
   G.tent = null | { id, i левая верхняя клетка, p готово 0..1, y год, by кто строил, no когда снова пробовать }. Пол занят пометкой DV = 3 (street.js): ходить можно, строить и сажать нельзя.
   Общую случайность модуль не трогает. Враги навес не трогают. */
{
  const X = i => i % N, Y = i => i / N | 0, LAB = 20, SHOW = 6, EDGE = 4, low = t => t[0].toLowerCase() + t.slice(1);
  const cellsT = i => { const o = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) o.push(i + x + y * N); return o; }, G1 = () => G.tent, ready = () => !!(G.tent && G.tent.p >= 1), mid = t => ({ x: X(t.i) + 1.5, y: Y(t.i) + 1.05 });
  const way = i => { const x = X(i) + 1, y = Y(i) + 1, w = find(x, y, N / 2, N / 2 + 2); return w.length > 0 && w[w.length - 1] === ix(N / 2, N / 2 + 2); };
  /* почему здесь нельзя; r: проверить и дорогу */
  const no = (x, y, r) => {
    if (x < EDGE || y < EDGE || x + 3 > N - EDGE || y + 3 > N - EDGE) return 'Слишком близко к опушке'; const i0 = ix(x, y), own = G.tent ? cellsT(G.tent.i) : [];
    for (const i of cellsT(i0)) { if (DV[i] && !own.includes(i)) return DEC_NO; if (G.crop[i]) return 'Здесь грядка'; const e = MODS.street.layNo(i); if (e) return e; }
    return r && !way(i0) ? 'Сюда нет дороги' : '';
  };
  /* снизу прилавок закроют дерево или куст */
  const hid = (x, y) => [0, 1, 2].some(a => [3, 4].some(b => { const i = ix(x + a, y + b), t = G.tree[i]; return t && t.g >= 1 || b < 4 && (occ[i] || (G.sh && G.sh.nt || []).some(q => q.i === i)); }));
  const spotFor = (cx, cy) => { const l = []; for (let y = Math.max(EDGE, cy - 18 | 0); y < Math.min(N - EDGE - 2, cy + 18); y++) for (let x = Math.max(EDGE, cx - 18 | 0); x < Math.min(N - EDGE - 2, cx + 18); x++) if (!no(x, y)) l.push([Math.hypot(x + 1.5 - cx, y + 1.5 - cy) + (hid(x, y) ? 6 : 0), x, y]); l.sort((a, b) => a[0] - b[0]); for (const q of l.slice(0, 12)) if (way(ix(q[1], q[2]))) return [q[1], q[2]]; return null; };
  const put1 = (x, y) => { const e = G.tent ? 'Навес в роще уже есть' : no(x, y, 1); if (e) return e; G.tent = { id: G.nid++, i: ix(x, y), p: 0, y: year(), by: '' }; reocc(); return ''; };
  const take1 = () => { G.tent = null; for (const e of G.elves) if (e.job && e.job.k === 'tent') e.job = null; reocc(); };
  /* на прилавке лежит то, что помечено «На продажу», по порядку номеров */
  const wares = () => {
    const o = [], add = (l, f) => { for (const q of l || []) if (!q.e && q.sale) o.push({ id: q.id, ...f(q) }); };
    add(G.sh && G.sh.wear, q => ({ k: 'shirt', c: q.c, n: 'Рубаха' })); add(G.coats, q => ({ k: 'cloak', c: q.q, n: 'Плащ' })); add(G.sh && G.sh.jew, q => q.k === 'crown' ? { k: 'crown', n: 'Венец' } : { k: 'ring', n: 'Янтарное кольцо' }); return o.sort((a, b) => a.id - b.id);
  };
  const job = e => { const t = G.tent; return t && t.p < 1 && !(t.no > G.t) && !G.foes.length && G.elves.filter(q => q !== e && q.job && q.job.k === 'tent').length < 2 ? { k: 'tent', T: 0 } : null; };

  MODS.tent = {
    LAB, ready, wares, cells: cellsT, no, put: put1, take: take1, spotFor,
    init(g) { if (g.tent === undefined) g.tent = null; },
    /* зовёт street.js после своей разметки */
    mark() { if (G.tent) for (const i of cellsT(G.tent.i)) if (!DV[i]) DV[i] = 3; },
    camp(p) { if (!ready()) return null; const m = mid(G.tent), w = find(p.x | 0, p.y | 0, m.x | 0, m.y | 0); return w.length && w[w.length - 1] === ix(m.x | 0, m.y | 0) ? m : null; },
    work: (e, w) => w === 'craft' ? job(e) : null,
    command(e, t) { if (t.t !== 'tent' || !G.tent || G.tent.p >= 1) return null; if (G.foes.length) return 'Сейчас не до этого'; G.tent.no = 0; if (!job(e)) return 'Над этим уже работают'; give(e, { k: 'tent' }); return 'ok'; },
    obey: (e, o) => o.k === 'tent' ? job(e) : null,
    run(e, j, dt, h) {
      if (j.k !== 'tent') return false; const t = G.tent; if (!t || t.p >= 1 || G.foes.length) { h.fin(); return true; } const m = mid(t), a = e.id % 2 ? .7 : -.7; j.T += dt; if (!go(e, m.x + a, m.y + .5, dt, .4) && j.T < 60) return true; e.mv = 0; if (Math.hypot(e.x - m.x, e.y - m.y) > 2) { t.no = G.t + DAY; if (e.ord && e.ord.k === 'tent') e.ord = null; h.fin(); return true; }
      e.fl = a > 0 ? 1 : 0; t.p = Math.min(1, t.p + dt * spd(e, 'craft') / LAB); learnSk(e, 'craft', dt); if (t.p < 1) return true; t.by = e.n; FX.push({ k: 'bloom', x: m.x, y: m.y, r: 1.6, soft: 1 }); say('Торговый навес готов. Гости встанут под ним, цены лучше на 10%.', 'good', m.x, m.y); if (e.ord && e.ord.k === 'tent') e.ord = null; h.fin(); return true;
    },
    jobn: { tent: 'ставит навес' }
  };

  /* ---------- Рисунок ---------- */
  const COLOR = ['#d9546b', '#e8a13c', '#5b9bd0', '#7d5bc0', '#4fa37a', '#e88fb0'], WOOL = ['#8d8276', '#a9977f', '#c9b48e', '#f0e2bf'], D1 = '#3a2430', DK = '#6b4630', MD = '#a06d43', LT = '#d9a56a', INK = '#2e1a38';
  const poly = (c, a, f, s, w) => { c.beginPath(); a.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w || 1.4; c.stroke(); } };
  const stroke = (c, a, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); a.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  /* вещь на прилавке, низ в точке x, y */
  const ware = (c, q, x, y) => {
    c.save(); c.translate(x, y); c.lineJoin = 'round';
    if (q.k === 'shirt') { poly(c, [[-4, 0], [-4, -8], [-8, -5], [-9.5, -8.5], [-4, -13], [4, -13], [9.5, -8.5], [8, -5], [4, -8], [4, 0]], COLOR[q.c % COLOR.length] || COLOR[0], INK); stroke(c, [[-2, -12.6], [0, -10.4], [2, -12.6]], '#fff6e0', 1.4); }
    else if (q.k === 'cloak') { poly(c, [[-3, -14], [3, -14], [7.5, 0], [-7.5, 0]], WOOL[q.c] || WOOL[1], INK); stroke(c, [[0, -11], [-1.4, -1.5]], 'rgba(46,26,56,.45)', 1.2); stroke(c, [[3, -10], [4, -1.5]], 'rgba(46,26,56,.45)', 1.2); c.fillStyle = '#ffc24a'; c.beginPath(); c.arc(0, -12.6, 1.9, 0, 7); c.fill(); }
    else if (q.k === 'crown') { poly(c, [[-7, 0], [-7.5, -9], [-3.6, -5], [0, -11], [3.6, -5], [7.5, -9], [7, 0]], '#ffc24a', INK); c.fillStyle = '#d8504f'; c.beginPath(); c.arc(0, -3, 1.7, 0, 7); c.fill(); }
    else { poly(c, [[-6, 0], [6, 0], [5, -3], [-5, -3]], '#6f4f9c', INK, 1.2); c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.arc(0, -7, 3.8, 0, 7); c.stroke(); c.strokeStyle = '#ffc24a'; c.lineWidth = 2.6; c.beginPath(); c.arc(0, -7, 3.8, 0, 7); c.stroke(); c.fillStyle = '#ff9a3c'; c.beginPath(); c.arc(0, -11.4, 2.2, 0, 7); c.fill(); }
    c.restore();
  };
  const post = (c, x, y, h) => { stroke(c, [[x, y], [x, y - h]], INK, 9); stroke(c, [[x, y - 1], [x, y - h]], MD, 6.4); stroke(c, [[x - 1.4, y - 2], [x - 1.4, y - h + 1]], LT, 1.7); poly(c, [[x - 7, y + 1], [x - 3, y - 6], [x + 3, y - 6], [x + 7, y + 1]], DK, INK, 1.2); };
  const beam = (c, x, y, X1, Y1) => { stroke(c, [[x, y], [X1, Y1]], INK, 6.6); stroke(c, [[x, y], [X1, Y1]], MD, 4.2); stroke(c, [[x, y - 1], [X1, Y1 - 1]], LT, 1.2); };
  const leafs = (c, x, X1, y, s) => { const A = s === 3 ? ['#a9b9bd', '#dfe9ea'] : s === 2 ? ['#b3662b', '#e8a545'] : ['#3f7f47', '#83bd62'], n = Math.round((X1 - x) / 8); for (let k = 0; k <= n; k++) { const a = x + (X1 - x) * k / n, b = y + 2 + Math.sin(k * 1.9) * 1.6; c.save(); c.translate(a, b); c.rotate((k % 2 ? .5 : -.5)); c.fillStyle = A[0]; c.beginPath(); c.ellipse(0, 2, 5.2, 7.2, 0, 0, 7); c.fill(); c.fillStyle = A[1]; c.beginPath(); c.ellipse(-.6, .6, 3.2, 4.8, 0, 0, 7); c.fill(); c.restore(); } };
  const H = 60;
  /* слои от дальнего к ближнему: пол, задние столбы, прилавок с товаром, передние столбы с лёгкой кровлей */
  const floor = (c, x, y) => { c.fillStyle = 'rgba(40,25,45,.22)'; c.beginPath(); c.roundRect(x + 1, y + 3, 94, 92, 12); c.fill(); c.fillStyle = 'rgba(203,166,110,.55)'; c.beginPath(); c.roundRect(x + 4, y + 5, 88, 86, 9); c.fill(); c.strokeStyle = 'rgba(120,80,48,.45)'; c.lineWidth = 1.4; for (let k = 1; k < 7; k++) stroke(c, [[x + 6, y + 5 + k * 12.3], [x + 90, y + 5 + k * 12.3]], 'rgba(120,80,48,.38)', 1.3); };
  const back = (c, x, y, s) => { post(c, x + 9, y + 22, H); post(c, x + 87, y + 22, H); beam(c, x + 5, y + 22 - H, x + 91, y + 22 - H); leafs(c, x + 8, x + 88, y + 23 - H, s); };
  const table = (c, x, y, W) => {
    c.fillStyle = 'rgba(40,25,45,.35)'; c.beginPath(); c.ellipse(x + 48, y + 90, 36, 5, 0, 0, 7); c.fill(); poly(c, [[x + 15, y + 70], [x + 81, y + 70], [x + 79, y + 89], [x + 17, y + 89]], DK, INK); for (let k = 0; k < 6; k++) stroke(c, [[x + 24 + k * 9.6, y + 74], [x + 24 + k * 9.6, y + 87]], 'rgba(217,165,106,.5)', 1.4);
    poly(c, [[x + 34, y + 72], [x + 62, y + 72], [x + 62, y + 83], [x + 55, y + 79], [x + 48, y + 84], [x + 41, y + 79], [x + 34, y + 83]], '#b34a55', INK, 1.1); poly(c, [[x + 12, y + 58], [x + 84, y + 58], [x + 86, y + 71], [x + 10, y + 71]], LT, INK); stroke(c, [[x + 13, y + 68.5], [x + 83, y + 68.5]], 'rgba(107,70,48,.6)', 1.4);
    const l = W.slice(0, SHOW); l.forEach((q, k) => ware(c, q, x + 48 + (k - (l.length - 1) / 2) * 12, y + 66));
  };
  const front = (c, x, y, s) => {
    /* кровля почти прозрачная: под ней видно и гостей, и товар */
    c.save(); c.globalAlpha *= .26; poly(c, [[x + 5, y + 22 - H], [x + 91, y + 22 - H], [x + 93, y + 93 - H], [x + 3, y + 93 - H]], s === 3 ? '#e6eef2' : s === 2 ? '#d98d3c' : '#6fa552'); c.restore();
    for (const f of [.33, .66]) { c.save(); c.globalAlpha *= .8; stroke(c, [[x + 5 + 86 * f, y + 22 - H], [x + 5 + 86 * f, y + 92 - H]], MD, 2.2); c.restore(); }
    beam(c, x + 9, y + 22 - H, x + 7, y + 93 - H); beam(c, x + 87, y + 22 - H, x + 89, y + 93 - H); post(c, x + 7, y + 93, H); post(c, x + 89, y + 93, H); beam(c, x + 2, y + 93 - H, x + 94, y + 93 - H); leafs(c, x + 5, x + 91, y + 94 - H, s);
  };
  const all = (c, x, y, s, W) => { floor(c, x, y); back(c, x, y, s); table(c, x, y, W); front(c, x, y, s); };
  Object.assign(MODS.tent, {
    drawUnder(c, V) { const t = G.tent; if (!t || V.lv) return; const x = X(t.i), y = Y(t.i); if (x > V.x1 + 1 || x + 3 < V.x0 || y > V.y1 + 2 || y + 3 < V.y0) return; c.save(); if (t.p < 1) c.globalAlpha = .45; floor(c, x * T, y * T); if (V.sel && V.sel.t === 'tent') { c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.beginPath(); c.roundRect(x * T + 1, y * T + 1, 94, 94, 10); c.stroke(); } c.restore(); },
    drawL(c, V) {
      const t = G.tent; if (!t || V.lv) return; const x = X(t.i), y = Y(t.i), a = t.p >= 1 ? 1 : .3 + .55 * t.p, W = t.p >= 1 ? wares() : []; if (x > V.x1 + 1 || x + 3 < V.x0 || y > V.y1 + 3 || y + 3 < V.y0 - 1) return;
      const L = (d, f) => V.L.push([y + d, () => { c.save(); c.globalAlpha = a; f(); c.restore(); }]); L(.7, () => back(c, x * T, y * T, V.s)); L(2.7, () => table(c, x * T, y * T, W)); L(2.93, () => front(c, x * T, y * T, V.s));
    }
  });

  /* ---------- Экран ---------- */
  let th = ''; const thumb = () => th ||= (() => { const c = document.createElement('canvas'), z = c.getContext('2d'); c.width = 144; c.height = 168; z.scale(1.36, 1.36); z.translate(5, 26); all(z, 0, 0, 1, [{ k: 'shirt', c: 2 }, { k: 'cloak', c: 3 }, { k: 'ring' }]); return c.toDataURL(); })();
  const btn = (a, t, k) => `<button ${k ? `class="${k}" ` : ''}data-m="tent" data-a="${a}">${t}</button>`;
  const INFO = 'Гости стоят здесь в 1,5 раза дольше.\nЦены: на 10% лучше.';
  MODS.tent.ui = {
    build() { const t = G.tent; return !t && year() < 2 ? '' : `<button class="card" data-m="tent" data-a="${t ? 'see' : 'put'}"><img src="${thumb()}" alt=""><h3>Торговый навес</h3><small>Четыре столба и прилавок, без стен и дверей.\n${INFO}\nНа прилавке видно, что отложено на продажу.</small><span class="m">${t ? 'Уже есть. Показать' : `Место: 3 на 3. Труд: ${labour(LAB, 'craft')}`}</span></button>`; },
    act(a, v, C) {
      const t = G.tent, see = () => { C.setLv(0); C.open(''); const m = mid(t); C.lookAt(m.x, m.y + .5); C.sel = { t: 'tent' }; C.repaint(); };
      if (a === 'put') { if (t) return see(); C.setLv(0); const s = spotFor(C.cam.x, C.cam.y) || spotFor(N / 2, N / 2) || [Math.round(C.cam.x) - 1, Math.round(C.cam.y) - 1]; C.startPut({ m: 'mod', mod: 'tent', w: 3, h: 3, px: s[0], py: s[1], at: { x: s[0] + 1.5, y: s[1] + 1.5 } }); return; }
      if (a === 'see' && t) return see(); if (a === 'go' && t) { const e = G.elves.filter(q => !q.down && !deaf(q)).sort((p, q) => q.sk.craft - p.sk.craft || p.id - q.id)[0], r = e ? MODS.tent.command(e, { t: 'tent' }) : 'Некому строить'; if (r !== 'ok') return r; C.toast(`Идёт ставить навес: ${e.n}`, 'good'); return; }
      if (a === 'rm' && t) C.sure('Убрать навес?', t.p < 1 ? 'Работа пропадёт.' : 'Товар останется в запасах. Гости будут стоять у Сердца, цены станут обычными.', 'Убрать', () => { take1(); C.open(''); });
    },
    hit(p) { const t = G.tent; if (!t || [G.elves, G.foes, G.animals].some(l => l.some(u => u.y < N && Math.hypot(u.x - p.x, u.y - .5 - p.y) < .6)) || G.tr && G.tr.car && G.tr.car.m.some(u => Math.hypot(u.x - p.x, u.y - .5 - p.y) < .7)) return null; const x = p.x - X(t.i), y = p.y - Y(t.i); return x >= 0 && x < 3 && y >= 0 && y < 3 ? { t: 'tent' } : null; },
    sel(s) {
      const t = G.tent; if (s.t !== 'tent' || !t) return null; if (t.p < 1) return ['Торговый навес', `${t.p > 0 ? window.ELF.ctx.bar('Готово', t.p * 100, 100, '#ffe08a') : ''}<p>${t.no > G.t ? 'Мастер не смог подойти. Попробует через месяц.' : G.foes.length ? 'Ждёт конца набега.' : 'Ждёт ремесленника.'}</p><div class="row">${btn('go', 'Послать лучшего мастера', 'go')}${btn('rm', 'Отменить')}</div>`];
      const W = wares(), m = new Map(); for (const q of W) m.set(q.n, (m.get(q.n) || 0) + 1);
      return ['Торговый навес', `<p>${INFO}</p><div class="card flat"><h3>На прилавке: ${W.length}</h3><small>${W.length ? [...m].map(([n, k]) => `${n}: ${k}.`).join('\n') + (W.length > SHOW ? `\nВидно первые ${SHOW}.` : '') : 'Пусто. Отложите вещь кнопкой «На продажу» в меню «Ремесло».'}</small></div><div class="row">${btn('rm', 'Убрать навес')}</div>`];
    },
    putInfo(p) { const e = no(p.x, p.y, 1); return e ? { bad: e, t: 'Торговый навес', d: `${e}.` } : { bad: '', t: 'Торговый навес', d: `Поставить сюда? Труд: ${labour(LAB, 'craft')}. Стены и двери не нужны.` }; },
    confirm(p, C) { const e = put1(p.x, p.y); if (e) { C.toast(e, 'bad'); return false; } C.note(294, .4, .06); C.toast(`Навес намечен. Поставит ремесленник.${G.elves.some(q => q.pr.craft > 0) ? '' : ' Сейчас такая работа у всех на нуле.'}`, 'good'); return true; },
    putDraw(c, p, mark) { const e = no(p.x, p.y); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (inb(p.x + x, p.y + y)) mark(p.x + x, p.y + y, e ? 'rgba(255,91,77,.45)' : 'rgba(255,224,138,.4)', e ? '#ff5b4d' : '#ffe08a'); c.save(); c.globalAlpha = .8; all(c, p.x * T, p.y * T, season(), []); c.restore(); }
  };
}
