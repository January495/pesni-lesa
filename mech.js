/* Песни леса: живые механизмы из лиан. Образец: рычаги, плиты, мосты, шлюзы и ловушки Dwarf Fortress.
   G.mech = { v чуткой лозы в запасе, d механизмы, l связи, ch русла, n }.
   d: { id, k: flower | moss | gate | door | snare | thorn | wheel, i клетка, cs клетки затвора, v затвор вдоль оси y, p готово 0..1, pd лоза уплачена,
        m поднят или закрыт приказом, al слушать тревогу, nv по сигналу открываться (затвор), on сигнал идёт, md на что отзывается мох: foe | own | water,
        sh насколько закрыт 0..1, c закрыт, hp прочность двери, br сломана, set петля взведена, q ударов осталось у шипов, no когда снова пробовать }
   l: { id, a цветок, мох или колесо, b кого слушается: номер механизма, 'b' + отрезок моста, 'r' + комната, p, pd }
   ch: { клетка: { dp: 2 ручей | 3 ров, p } }, n: { клетка: какой земля была до нас }. Вода и сушь пишутся в G.gr, а natural(i) помнит прежнее.
   Вода идёт от истока и озёр по руслу, пока её не остановит закрытый затвор. Глубокая клетка помечена MD (sim.js): по ней плывут, а не идут.
   Общую случайность модуль не трогает. */
{
  const X = i => i % N, Y = i => i / N | 0, D4 = dirs(4), D8 = dirs(8), M = () => G.mech, know = l => MODS.study.know('vine' + l);
  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, cl = n => `${n} ${pl(n, 'клетка', 'клетки', 'клеток')}`, low = t => t[0].toLowerCase() + t.slice(1);
  const near = (i, D) => D.map(d => i + d).filter(j => j >= 0 && j < NN && Math.abs(X(j) - X(i)) < 2), near4 = i => near(i, D4), near8 = i => near(i, D8), far = (u, i) => Math.hypot(u.x - X(i) - .5, u.y - Y(i) - .5);
  const HOLD = 14, SPIKE = 16, STRIKES = 10, DOOR = 120, GSPAN = 8, FLOOD = 15, POWER = 1.3, LINK = 3, REARM = 3, HOLDON = 6, HOLDW = 45;
  /* c лоз, l труд, need узел древа, t подсказка установки */
  const KIND = {
    flower: { n: 'Певчий цветок', c: 1, l: 6, need: 1, d: 'Эльф поёт цветку, и связанные механизмы срабатывают.\nУправляет: мостом, дверью, затвором, петлёй, шипами.\nМеханизмов на один цветок: сколько угодно.', t: 'Ставьте там, куда враг не дойдёт.' },
    door: { n: 'Чуткая дверь', c: 1, l: 8, need: 1, d: `Лианы сами сплетаются перед чужим и расходятся перед своим.\nПрочность: ${DOOR}.\nЗакрывается: в тревогу и когда враг ближе 7 клеток.`, t: 'Коснитесь двери комнаты.' },
    moss: { n: 'Чуткий мох', c: 1, l: 6, need: 2, d: 'Подаёт сигнал, когда на него наступят или подойдёт вода.\nСигнал держится: ещё 6 секунд, от воды 45.\nНа кого отзывается: выбираете вы.', t: 'Ставьте на пути врага.' },
    snare: { n: 'Лиановая петля', c: 1, l: 5, need: 2, d: `Хватает чужого за ноги.\nДержит: ${HOLD} секунд, тролля вдвое меньше.\nПосле рывка: эльф взводит её песней.`, t: 'Ставьте на пути врага.' },
    thorn: { n: 'Шипы', c: 1, l: 6, need: 2, d: `Колючки бьют из земли.\nУрон: ${SPIKE}.\nПовтор: раз в 5 секунд.\nХватает на ударов: ${STRIKES}, потом нужна песня.`, t: 'Ставьте на пути врага.' },
    gate: { n: 'Затвор', c: 1, l: 10, need: 3, d: `Корни перекрывают воду.\nЗакрыт: ниже по течению русло сохнет.\nОткрыт: вода возвращается и сбивает чужих, каждого один раз.\nУрон: ${FLOOD}.\nДлина: до ${GSPAN} клеток.`, t: 'Коснитесь реки или русла.' },
    wheel: { n: 'Живое колесо', c: 3, l: 16, need: 4, d: 'Кувшинка вращается в текущей воде и помогает мастерским.\nРабота в мастерской: на 30% быстрее.\nМастерских на колесо: 2.\nНе вращается: в стоячей воде и подо льдом.', t: 'Коснитесь текущей мелкой воды.' }
  };
  const CH = { 2: { n: 'Ручей', l: 5, d: 'Вода течёт туда, куда вы её поведёте.\nСкорость в воде: −45% у всех.\nЗимой: замерзает и не держит.\nС узлом «Жилы ручья»: грядкам у воды не страшна засуха.' }, 3: { n: 'Глубокий ров', l: 12, d: 'Через ров не идут, а плывут.\nСкорость в воде: −90% у всех.\nПроход для своих: мост.\nЗимой: замерзает и не держит.' } };
  const SIG = { flower: 1, moss: 1 }, AIM = { door: 1, gate: 1, snare: 1, thorn: 1 }, MODE = { foe: 'Чужие', own: 'Свои', water: 'Вода' };
  const costOf = d => KIND[d.k].c * (d.cs ? d.cs.length : 1), ready = d => d.p >= 1, get = id => M().d.find(d => d.id === +id), cellsM = d => d.cs || [d.i], mid = d => { const c = cellsM(d); return { x: c.reduce((s, i) => s + X(i), 0) / c.length + .5, y: c.reduce((s, i) => s + Y(i), 0) / c.length + .5 }; };
  const at = i => M() && M().d.find(d => d.i === i || d.cs && d.cs.includes(i)) || null, seg = id => MODS.defense.api.seg(id), hasNet = () => Object.keys(M().ch).length || M().d.some(d => d.k === 'gate') || Object.keys(M().n).length;

  /* ---------- Вода ---------- */
  const SRC = grid(Uint8Array), FLOW = grid(Uint8Array), DIR = grid(Float32Array); let srcOk = 0, dirty = 1, moving = 0;
  onN(() => { srcOk = 0; dirty = 1; });
  const natural = i => { const v = M() && M().n[i]; return v == null ? G.gr[i] : v; }, river = i => { const g = natural(i); return g === 2 || g === 3; }, chan = i => !!M().ch[i] && M().ch[i].p >= 1, bed = i => river(i) || chan(i), wet = i => G.gr[i] === 2 || G.gr[i] === 3;
  /* истоки: у реки верхний край карты (склон у каждой карты свой), у озёр их глубина, у пруда он весь. 2 вода течёт, 1 стоит */
  const springs = () => {
    if (srcOk) return; srcOk = 1; SRC.fill(0); const seen = new Uint8Array(NN), a = ((G.seed | 0) % 628) / 100, c = N / 2, slope = l => l.reduce((s, i) => s + (X(i) - c) * Math.cos(a) + (Y(i) - c) * Math.sin(a), 0) / l.length;
    const flood = (s, ok, was) => { const o = [s]; was.add(s); for (let n = 0; n < o.length; n++) for (const j of near8(o[n])) if (!was.has(j) && ok(j)) { was.add(j); o.push(j); } return o; };
    for (let i = 0; i < NN; i++) {
      if (seen[i] || !river(i)) continue; const pool = flood(i, river, new Set()); for (const j of pool) seen[j] = 1;
      const rim = new Set(pool.filter(j => !X(j) || !Y(j) || X(j) === N - 1 || Y(j) === N - 1)), was = new Set(), ends = []; for (const j of rim) if (!was.has(j)) ends.push(flood(j, q => rim.has(q), was)); ends.sort((p, q) => slope(p) - slope(q));
      const deep = pool.filter(j => natural(j) === 3), run = ends.length > 1; if (!deep.length && !run) { for (const j of pool) SRC[j] = 1; continue; }
      for (const j of deep) for (const q of [j, ...near8(j)]) if (river(q)) SRC[q] = ends.length ? 2 : 1;
      if (run) { const lo = slope(ends[0]), hi = slope(ends[ends.length - 1]); for (const e of ends) if (slope(e) - lo < (hi - lo) / 2) for (const j of e) SRC[j] = 2; }
    }
  };
  /* куда дойдёт вода; shut и add: проверить затвор или русло, которых ещё нет. 0 сухо, 1 стоит, 2 течёт */
  const spread = (shut, add) => {
    springs(); const W = new Uint8Array(NN), from = new Int32Array(NN).fill(-1), B = new Set(shut), A = new Set(add), dug = i => chan(i) || A.has(i), is = i => (river(i) || dug(i)) && !B.has(i); for (const d of M().d) if (d.k === 'gate' && d.c) for (const i of d.cs) B.add(i);
    for (const k of [2, 1]) { const q = []; for (let i = 0; i < NN; i++) if (SRC[i] === k && !W[i] && is(i)) { W[i] = k; q.push(i); } for (let n = 0; n < q.length; n++) { const i = q[n]; for (const j of river(i) ? near8(i) : near4(i)) if (!W[j] && is(j) && (X(j) === X(i) || Y(j) === Y(i) || river(j))) { W[j] = k; from[j] = i; q.push(j); } } }
    return { W, from };
  };
  let want = null;
  const plot1 = () => { const o = spread(); want = o.W; FLOW.set(o.W); for (let i = 0; i < NN; i++) DIR[i] = o.from[i] < 0 ? NaN : Math.atan2(Y(i) - Y(o.from[i]), X(i) - X(o.from[i])); dirty = 0; moving = 1; };
  const setCell = (i, on) => { const n = M().n; if (n[i] == null) n[i] = G.gr[i]; const g = n[i], w = g === 2 || g === 3; G.gr[i] = on ? w ? g : 2 : w ? 0 : g; if (G.gr[i] === g && !M().ch[i]) delete n[i]; };
  /* вода прибывает и уходит по клетке за шаг, от края к краю */
  const tide = () => {
    if (!hasNet()) { moving = 0; return; } if (dirty) plot1(); if (!moving) return;
    const L = []; for (let i = 0; i < NN; i++) if (bed(i) && !!want[i] !== wet(i)) L.push(i); if (!L.length) { moving = 0; return; }
    const gate = new Set(M().d.filter(d => d.k === 'gate' && d.c).flatMap(d => d.cs)); let F = L.filter(i => want[i] ? SRC[i] || near8(i).some(j => bed(j) && wet(j) && want[j]) : gate.has(i) || near8(i).some(j => bed(j) && !wet(j) || gate.has(j))); if (!F.length) F = L;
    for (const i of F) setCell(i, !!want[i]); mark(); WV++;
    const up = new Set(F.filter(i => want[i])); if (up.size && !iced()) { let n = 0, p = null; for (const f of G.foes.slice()) if (f.y < N && up.has(ix(f.x | 0, f.y | 0)) && !f.swept) { f.swept = 1; f.root = Math.max(f.root || 0, 2.5); n++; p = { x: f.x, y: f.y }; hurtFoe(f, FLOOD); } if (n) say(`Вода сбила чужих: ${n}.`, 'good', p.x, p.y); }
  };

  /* ---------- Земля под механизмами ---------- */
  const mark = () => {
    MD.fill(0); if (!M()) return; const put = i => { if (!DV[i]) DV[i] = 3; };
    for (const k in M().ch) { const i = +k; if (chan(i) && G.gr[i] === 2 && M().ch[i].dp === 3) MD[i] = 1; put(i); } for (const k in M().n) if (river(+k) && G.gr[k] < 2) put(+k); for (const d of M().d) if (d.k !== 'door') for (const i of cellsM(d)) put(i);
  };
  /* закрытая дверь для чужих преграда. Зовёт defense.js, когда пересчитывает стены */
  const walls = () => { if (M()) for (const d of M().d) if (d.k === 'door' && ready(d) && d.c && !d.br) { WK[d.i] = 3; WH[d.i] = Math.max(1, d.hp); WN++; } };
  const siege = (u, n, dt) => {
    const d = at(n); if (!d || d.k !== 'door' || !d.c || d.br) return true; u.mv = 0; u.fl = X(n) + .5 < u.x ? 1 : 0; d.hp -= (MODS.defense.CHOP[u.k] || 5) * dt * MODS.runef.chop(u); WH[n] = Math.max(1, d.hp);
    if (u.cd <= 0) { u.cd = 1.2; u.sw = .3; FX.push({ k: 'hit', x: X(n) + .5, y: Y(n) + .5 }); } if (d.hp <= 0) { d.hp = 0; d.br = 1; d.c = 0; MODS.defense.sync(); say('Враг порвал чуткую дверь.', 'bad', X(n) + .5, Y(n) + .5); } return false;
  };

  /* ---------- Куда можно поставить ---------- */
  const doorCell = i => !occ[i] ? false : G.blds.some(b => b.k === 'room' && !b.lv && b.ps.includes(i)), dens = i => G.blds.some(b => b.lv === 2 && b.fl.some(c => Math.abs(X(c % NN) - X(i)) < 3 && Math.abs(Y(c % NN) - Y(i)) < 3));
  const edge = i => X(i) < 1 || Y(i) < 1 || X(i) > N - 2 || Y(i) > N - 2, heart = i => Math.hypot(X(i) + .5 - N / 2, Y(i) + .5 - N / 2);
  const land = i => { const e = MODS.street.layNo(i); return e ? e : G.crop[i] ? 'Здесь грядка' : DV[i] === 3 ? 'Место занято' : ''; };
  const digNo = i => M().ch[i] ? 'Русло здесь уже есть' : river(i) ? 'Здесь и так вода' : edge(i) ? 'За краем леса' : heart(i) < 3 ? 'Слишком близко к Сердцу рощи' : land(i) || (PB[i] ? 'Здесь дорожка' : dens(i) ? 'Рядом нора, её затопит' : '');
  /* затвор: кратчайшая прямая от берега до берега */
  const damLine = i => {
    if (!bed(i)) return { bad: 'Коснитесь реки или русла' }; let b = null, lake = 0;
    for (const d of [1, N]) { let a = i, z = i; const ok = (p, q) => q >= 0 && q < NN && (d === N || Y(p) === Y(q)) && bed(q); while (ok(a, a - d)) a -= d; while (ok(z, z + d)) z += d; const cs = []; for (let q = a; q <= z; q += d) cs.push(q); if (cs.some(q => natural(q) === 3)) { lake = 1; continue; } if (!b || cs.length < b.cs.length) b = { cs, v: d === N ? 1 : 0 }; }
    if (!b) return { bad: lake ? 'Озеро не перекрыть' : 'Здесь затвору не встать' }; if (b.cs.length > GSPAN) return { bad: `Здесь слишком широко: ${cl(b.cs.length)}, а можно до ${GSPAN}` }; return b.cs.some(q => WK[q]) ? { bad: 'Здесь мост' } : b.cs.some(at) ? { bad: 'Здесь уже есть механизм' } : b;
  };
  const putNo = (k, i) => {
    if (i < 0 || i >= NN) return 'За краем леса'; if (!know(KIND[k].need)) return 'Сначала нужен узор в меню «Древо»'; if (k === 'gate') return damLine(i).bad || ''; if (k === 'door') return !doorCell(i) ? 'Коснитесь двери комнаты' : at(i) ? 'Эта дверь уже чуткая' : ''; if (at(i)) return 'Здесь уже есть механизм';
    if (k === 'wheel') { if (G.gr[i] !== 2) return 'Колесу нужна мелкая вода'; if (WK[i]) return 'Здесь мост'; if (dirty || !want) plot1(); return want[i] === 2 ? '' : 'Вода здесь стоит, колесо не повернётся'; }
    if (k === 'moss' && chan(i) && !wet(i)) return ''; return edge(i) ? 'За краем леса' : land(i);
  };
  const put1 = (k, i, o) => { const e = putNo(k, i); if (e) return e; const d = { id: G.nid++, k, i, p: 0, ...(k === 'moss' ? { md: 'foe' } : k === 'door' ? { al: 1, hp: DOOR } : {}), ...o }; if (k === 'gate') { const l = damLine(i); d.cs = l.cs; d.v = l.v; } M().d.push(d); dirty = 1; reocc(); return ''; };
  const dig = (cs, dp) => { let n = 0; for (const i of cs) if (!digNo(i)) { M().ch[i] = { dp, p: 0 }; n++; } reocc(); return n; };
  const fill = cs => { let n = 0; for (const i of cs) { const q = M().ch[i]; if (!q || G.wall[i] && G.wall[i].br) continue; for (const d of M().d.filter(d => cellsM(d).includes(i))) drop(d); delete M().ch[i]; if (M().n[i] != null) { G.gr[i] = M().n[i]; delete M().n[i]; } n++; } dirty = 1; WV++; reocc(); return n; };
  const unlink = l => { if (l.pd) M().v += 1; M().l = M().l.filter(q => q !== l); }, drop = d => { if (d.pd && !d.br) M().v += costOf(d); for (const l of M().l.filter(l => l.a === d.id || l.b === d.id)) unlink(l); M().d = M().d.filter(q => q !== d); dirty = 1; reocc(); };
  /* кто слушается этого цветка, мха или колеса */
  const linksOf = id => M().l.filter(l => l.a === id), heard = id => M().l.filter(l => l.b === id);
  const alive = b => typeof b === 'number' ? !!get(b) : b[0] === 'b' ? !!seg(+b.slice(1)) : G.blds.some(q => q.id === +b.slice(1));
  const targetAt = (a, i) => { const d = get(a); if (!d) return null; const w = G.wall[i]; if (d.k === 'wheel') { const b = G.blds.find(q => q.k === 'room' && !q.lv && (q.fl.includes(i) || q.ps.includes(i))); return b ? 'r' + b.id : null; } if (w && w.br) return 'b' + w.s; const q = at(i); return q && AIM[q.k] ? q.id : null; };
  const linkNo = (a, b) => { const d = get(a); if (!d || b == null) return d && d.k === 'wheel' ? 'Коснитесь мастерской' : 'Коснитесь моста, двери, затвора, петли или шипов'; if (d.k === 'wheel') { const r = byId(G.blds, +String(b).slice(1)); if (!r || !r.as || !shopOf(r)) return 'Это не мастерская'; } return ''; };
  const shopOf = b => !!(b.as && b.as.winery) || Object.values(MODS.shop.DO).some(q => b.as && b.as[q.at]);
  const link = (a, b) => { const o = M().l.find(l => l.a === a && l.b === b); if (o) { unlink(o); return ''; } const e = linkNo(a, b); if (e) return e; if (get(a).k === 'wheel' && linksOf(a).length >= 2) return 'Колесо тянет только две мастерские'; M().l.push({ id: G.nid++, a, b, p: 0 }); return ''; };

  /* ---------- Сигналы ---------- */
  let ON = new Set();
  const signals = () => { ON = new Set(); for (const l of M().l) if (l.p >= 1) { const t = get(l.a); if (t && t.k === 'moss' && t.on) ON.add(l.b); } };
  /* песня «откройся» сильнее тревоги и мха, но только пока они длятся (fr) */
  const freed = (o, a) => { if (!a) delete o.fr; return a && !o.fr; }, song = (o, v, a) => { if (v) { o.m = 1; delete o.fr; } else { delete o.m; if (a) o.fr = 1; } };
  const autoB = s => ON.has('b' + s.id) || !!G.alarm && !s.lo, up = s => { const a = freed(s, autoB(s)); return !!(s.m || a); };
  const autoD = d => ON.has(d.id) || !!d.al && (!!G.alarm || d.k === 'door' && onIt(G.foes, d.i, d.c ? 8.5 : 7)), held = d => { const a = freed(d, autoD(d)); return !!(d.m || a); };
  /* цветок и песня меняют приказ механизма; петля и шипы срабатывают разом */
  const push1 = (b, v) => { if (typeof b === 'string') { const g = b[0] === 'b' && seg(+b.slice(1)); if (g) song(g.s, v, autoB(g.s)); return; } const d = get(b); if (!d || !ready(d)) return; if (d.k === 'snare' || d.k === 'thorn') d.go = 1; else song(d, v, autoD(d)); }, isOn = b => { if (typeof b === 'string') { const g = b[0] === 'b' && seg(+b.slice(1)); return g ? up(g.s) : null; } const d = get(b); return d && ready(d) && (d.k === 'door' || d.k === 'gate') ? held(d) : null; };
  const toggle = id => {
    if (typeof id === 'string') { const g = seg(+id.slice(1)); if (g) push1(id, !up(g.s)); return g ? up(g.s) ? 'Мост поднимается.' : 'Мост опускается.' : ''; }
    const d = get(id); if (!d) return ''; if (d.k === 'flower') { const l = linksOf(d.id).filter(l => l.p >= 1), now = l.map(q => isOn(q.b)).filter(v => v != null); d.on = now.length ? now.every(v => v) ? 0 : now.some(v => v) ? d.on ? 0 : 1 : 1 : d.on ? 0 : 1; for (const q of l) push1(q.b, d.on); return l.length ? `Цветок ${d.on ? 'раскрылся' : 'закрылся'}. Механизмов сработало: ${l.length}.` : 'Цветок ни с чем не связан.'; }
    if (d.k === 'gate' || d.k === 'door') { song(d, !held(d), autoD(d)); return d.k === 'door' ? held(d) ? 'Дверь закрывается.' : 'Дверь открывается.' : gateWant(d) ? 'Затвор закрывается.' : 'Затвор открывается.'; } d.go = 1; return '';
  };
  const gateWant = d => held(d) !== !!d.nv;
  const onIt = (l, i, r) => l.some(u => u.y < N && !u.down && far(u, i) < r);
  const act1 = (d, dt) => {
    if (!ready(d)) return;
    if (d.k === 'moss') { const hit = d.md === 'water' ? near4(d.i).some(j => bed(j) && wet(j)) || wet(d.i) : d.md === 'own' ? onIt(G.elves, d.i, .75) || onIt(G.animals.filter(a => a.tame), d.i, .75) : onIt(G.foes, d.i, .75); if (hit) d.t = d.md === 'water' ? HOLDW : HOLDON; else d.t = Math.max(0, (d.t || 0) - dt); const on = d.t > 0 ? 1 : 0; if (on !== (d.on || 0)) { d.on = on; if (on && linksOf(d.id).length) FX.push({ k: 'spark', x: X(d.i) + .5, y: Y(d.i) + .5 }); } }
    if (d.k === 'door') { if (d.br) { d.sh = 0; return; } const v = held(d) ? 1 : 0; d.sh = Math.max(0, Math.min(1, (d.sh || 0) + (v ? dt : -dt) * 2)); if (v !== (d.c || 0)) { d.c = v; MODS.defense.sync(); } }
    if (d.k === 'gate') { const v = gateWant(d); d.sh = Math.max(0, Math.min(1, (d.sh || 0) + (v ? dt : -dt) / 5)); const c = d.sh >= 1 ? 1 : d.sh <= 0 ? 0 : d.c || 0; if (c !== (d.c || 0)) { d.c = c; dirty = 1; const m = mid(d); const w = c ? 'Затвор закрыт. Вода ниже уходит.' : 'Затвор открыт. Вода пошла.'; if (heard(d.id).some(l => (get(l.a) || {}).k === 'moss')) mild('gate' + c, w, '', m.x, m.y); else say(w, '', m.x, m.y); } }
    if (d.k === 'snare') { if (d.set) { const r = d.go || ON.has(d.id) ? 1.6 : .7, f = G.foes.find(f => f.y < N && mayHit(f) && !(f.root > 0) && far(f, d.i) < r); if (f) { bind(f, HOLD); d.set = 0; FX.push({ k: 'spark', x: X(d.i) + .5, y: Y(d.i) + .5 }); mild('snare', `Лиановая петля схватила: ${low(FOE[f.k].n)}.`, 'good', f.x, f.y); } } d.go = 0; }
    if (d.k === 'thorn') { d.cd = Math.max(0, (d.cd || 0) - dt); d.sh = Math.max(0, (d.sh || 0) - dt / 1.5); if (d.q > 0 && !d.cd) { const s = d.go || ON.has(d.id), r = s ? 1.2 : .7, l = G.foes.filter(f => f.y < N && mayHit(f) && far(f, d.i) < r); if (l.length || d.go) { d.cd = 5; d.sh = 1; if (l.length) d.q--; for (const f of l) hurtFoe(f, SPIKE); } } d.go = 0; }
    if (d.k === 'wheel') d.on = !iced() && G.gr[d.i] === 2 && FLOW[d.i] === 2 ? 1 : 0;
  };
  const powered = id => M() && M().l.some(l => l.p >= 1 && l.b === 'r' + id && (get(l.a) || {}).on);

  /* ---------- Песня механизмам ---------- */
  /* ключ дела: d механизм, c клетка русла, l связь, p приказ сработать */
  const owes = d => !d.pd && !ready(d) ? costOf(d) : 0, needV = () => M().d.reduce((s, d) => s + owes(d), 0) + M().l.filter(l => !l.pd).length;
  const needs = d => !ready(d) || d.k === 'snare' && !d.set || d.k === 'thorn' && !(d.q > 0) || d.k === 'door' && (d.br || d.hp < DOOR);
  const taskOf = w => {
    const k = w[0], r = w.slice(1);
    if (k === 'd') { const d = get(r); if (!d || !needs(d) || owes(d) > M().v) return null; const c = cellsM(d), m = c[c.length >> 1]; return { i: m, o: d, l: ready(d) ? d.k === 'door' ? 6 : REARM : KIND[d.k].l * c.length, r: d.k === 'gate' || d.k === 'wheel' ? 1.7 : 1.3, pay: owes(d) }; }
    if (k === 'c') { const q = M().ch[r]; return q && q.p < 1 ? { i: +r, o: q, l: CH[q.dp].l, r: 1.5 } : null; }
    if (k === 'l') { const l = M().l.find(l => l.id === +r), t = l && get(l.a), b = l && typeof l.b === 'number' ? get(l.b) : 1; return l && l.p < 1 && t && ready(t) && b && (b === 1 || ready(b)) && (l.pd || M().v >= 1) ? { i: t.i, o: l, l: LINK, r: t.k === 'wheel' ? 1.7 : 1.3, pay: l.pd ? 0 : 1 } : null; }
    if (k === 'p') { if (r[0] === 'b') { const g = seg(+r.slice(1)); return g && g.done === g.all.length ? { b: g.all.map(q => q[0]), r: 1.7, pull: r, l: 0 } : null; } const d = get(r); return d && ready(d) && !d.br ? { i: cellsM(d)[cellsM(d).length >> 1], b: d.cs, r: d.k === 'gate' ? 1.7 : 1.2, pull: +r, l: 0 } : null; } return null;
  };
  const nextFor = e => {
    const T1 = new Set(G.elves.filter(q => q !== e && q.job && q.job.k === 'mech').map(q => q.job.w)); let b = null, bv = 1e9; const see = (w, o, i, base) => { if (T1.has(w) || o.no > G.t) return; const v = base + far(e, i) * .3; if (v < bv && taskOf(w)) { bv = v; b = w; } };
    for (const d of M().d) if (needs(d)) see('d' + d.id, d, d.i, ready(d) ? 0 : 10); for (const l of M().l) if (l.p < 1) { const t = get(l.a); if (t) see('l' + l.id, l, t.i, 5); } for (const i in M().ch) if (M().ch[i].p < 1) see('c' + i, M().ch[i], +i, 20 + (near4(+i).some(j => bed(j)) ? 0 : 6)); return b;
  };
  const job = w => w && taskOf(w) ? { k: 'mech', w, t: 0 } : null, close = (e, l) => l.reduce((a, b) => far(e, b) < far(e, a) ? b : a);
  const finish = (e, w, q) => {
    const o = q.o, x = X(q.i) + .5, y = Y(q.i) + .5; FX.push({ k: 'bloom', x, y, r: .8, soft: 1 });
    if (w[0] === 'c') { const i = q.i; M().n[i] ??= G.gr[i]; dirty = 1; reocc(); if (!Object.values(M().ch).some(c => c.p < 1)) say('Русло готово. Вода идёт сама, если есть откуда.', 'good', x, y); return; }
    if (w[0] === 'l') return jot('Лиана связала механизмы.', x, y);
    if (o.k === 'snare') o.set = 1; if (o.k === 'thorn') o.q = STRIKES; if (o.k === 'door') { o.hp = DOOR; o.br = 0; if (o.c) MODS.defense.sync(); } dirty = 1; if (!o.said) { o.said = 1; say(`${KIND[o.k].n}: готово. ${e.n} ${gv(e, 'спел', 'спела')}.`, 'good', x, y); }
  };
  const run = (e, j, dt, h) => {
    if (j.k !== 'mech') return false; const q = taskOf(j.w), own = () => { if (e.ord && e.ord.k === 'mech') e.ord = null; }; if (!q || G.foes.length && !q.pull) { own(); h.fin(); return true; } const i = q.b ? close(e, q.b) : q.i; j.t += dt;
    const there = go(e, X(i) + .5, Y(i) + .5, dt, q.r); if (!there && j.t < 60) return true; e.mv = 0; if (far(e, i) > q.r + .9) { if (q.o) q.o.no = G.t + DAY; if (q.pull) say(`${e.n} не может подойти к механизму.`, 'warn', e.x, e.y); own(); h.fin(); return true; }
    e.singing = 1; e.fl = X(i) + .5 < e.x ? 1 : 0; learnSk(e, 'sing', dt);
    if (q.pull) { j.s = (j.s || 0) + dt; if (j.s < 1.5) return true; const t = toggle(q.pull); if (t) say(t, '', X(i) + .5, Y(i) + .5); own(); h.fin(); return true; }
    j.t = 0; if (q.pay) { M().v -= q.pay; q.o.pd = 1; } const re = q.o.k && ready(q.o); const v = voice(e) * dt * (G.lv.grow > 2 ? 1.3 : 1) / (q.l * UNIT);
    if (re) { q.o.rp = (q.o.rp || 0) + v; if (q.o.rp < 1) return true; delete q.o.rp; } else { q.o.p = Math.min(1, q.o.p + v); if (q.o.p < 1) return true; }
    finish(e, j.w, q); if (e.ord && e.ord.k === 'mech') { const n = nextFor(e); if (n) { e.ord.w = n; j.w = n; j.t = 0; return true; } } own(); h.fin(); return true;
  };
  const best = (w, i) => { const o = G.elves.find(q => q.ord && q.ord.k === 'mech' && q.ord.w === w); if (o && !o.down) return o; let no = ''; const l = G.elves.filter(e => !e.down).sort((a, b) => far(a, i) - far(b, i)); for (const e of l) { const r = deaf(e); if (r) { no = r; continue; } give(e, { k: 'mech', w }); return e; } return no || 'Некому взяться'; };
  const pull = b => { const q = taskOf('p' + b); if (!q) return 'Механизм ещё не готов'; return best('p' + b, q.b ? q.b[0] : q.i); };

  /* ---------- Мастерская ---------- */
  const IT = MODS.room.IT, VS = 2, VM = 3;
  IT.vframe = { n: 'Лиановая рама', w: 2, l: 10, g: 'work', as: 'vines', min: 6, flat: 1, hide: () => !know(1), d: 'Делает комнату мастерской лиан.\nПола нужно: от 6 клеток.\nЗдесь растят чуткую лозу для живых механизмов.' };
  { const R = MODS.room.ROLE, none = R.none; delete R.none; R.vines = ['Мастерская лиан', 6, 'Ремесло']; R.none = none; MODS.room.LAY.vines = () => ['vframe', 'mush', 'pot']; for (const k of ['ROLES', 'ROLES2']) { const l = MODS.crown[k]; l.splice(l.indexOf('amber') + 1, 0, 'vines'); } }
  MODS.shop.DO.vine = { at: 'vines', n: 'Чуткая лоза', w: 'craft', t: 14, bulk: 1, can: () => Math.min(G.seeds / VS, G.mana / VM) | 0, no: () => !know(1) ? 'Нужен узел «Чуткая лоза»' : G.seeds < VS ? `Нужно семян: ${VS}, есть ${G.seeds | 0}` : G.mana < VM ? `Нужно маны: ${VM}, есть ${G.mana | 0}` : '', en: () => M().v >= needV() + 2 ? 'Чуткой лозы хватает' : G.seeds < 10 + VS ? 'Десять семян берегут для посадок' : '', d: () => `Из неё растут живые механизмы.\nЦена: ${VS} семени и ${VM} маны.\nПолучится лоз: 2.\nЕсть: ${M().v}.${needV() ? ` Нужно: ${needV()}.` : ''}`, fin(e) { if (G.seeds < VS || G.mana < VM) return; G.seeds -= VS; G.mana -= VM; M().v += 2; FX.push({ k: 'txt', x: e.x, y: e.y - .8, t: '+2 лозы', c: '#c4f0a4' }); } };

  MODS.mech = {
    KIND, CH, natural, mark, walls, siege, up, at, bed: i => !!M() && (!!M().ch[i] || river(i)), powered, jobn: { mech: 'поёт лианам' },
    init(g) { const m = g.mech ??= {}; m.v ??= 0; m.d ??= []; m.l ??= []; m.ch ??= {}; m.n ??= {}; srcOk = 0; dirty = 1; want = null; ON = new Set(); },
    occ() { mark(); },
    step(dt) { const m = M(); if (!m.d.length && !m.l.length) return; signals(); for (const d of m.d) act1(d, dt); },
    slow() {
      const m = M(); tide(); if (!m.d.length && !m.l.length) return;
      for (const d of m.d.slice()) if (d.k === 'door' && !doorCell(d.i)) { const b = d.pd && !d.br; drop(d); jot(b ? 'Двери больше нет, чуткая лоза вернулась в запас.' : 'Двери больше нет, чуткой двери тоже.'); } for (const l of m.l.slice()) if (!get(l.a) || !alive(l.b)) unlink(l);
    },
    spd: (e, w) => e.job && (e.job.k === 'shop' || e.job.k === 'vino') && M().l.length && powered(e.job.id) ? POWER : 1,
    work(e, w) { const m = M(); return w !== 'sing' || G.foes.length || !m.d.length && !m.l.length && !Object.keys(m.ch).length ? null : job(nextFor(e)); },
    command(e, t) {
      const w = t.t === 'wall' && G.wall[t.i]; if (w && w.br && seg(w.s) && seg(w.s).done === seg(w.s).all.length) { give(e, { k: 'mech', w: 'pb' + w.s }); return 'ok'; }
      if (t.t === 'mch') { const q = M().ch[t.i]; if (!q || q.p >= 1) return null; if (G.foes.length) return 'Сейчас не до этого'; delete q.no; give(e, { k: 'mech', w: 'c' + t.i }); return 'ok'; }
      if (t.t !== 'mech') return null; const d = get(t.id); if (!d) return 'Механизма уже нет';
      if (needs(d) && !(ready(d) && d.k === 'door' && !d.br)) { if (G.foes.length) return 'Сейчас не до этого'; if (owes(d) > M().v) return `Нужно чуткой лозы: ${owes(d)}, есть ${M().v}`; delete d.no; give(e, { k: 'mech', w: 'd' + d.id }); return 'ok'; } if (d.k === 'moss' || d.k === 'wheel') return null; give(e, { k: 'mech', w: 'p' + d.id }); return 'ok';
    },
    obey: (e, o) => { if (o.k !== 'mech') return null; const j = job(o.w); if (!j) e.ord = null; return j; },
    run,
    test: { putNo, put1, dig, digNo, fill, link, linkNo, toggle, damLine, spread, drop, get, tide, targetAt, pull, best, linksOf, needV, FLOW, SRC, springs, river, chan, wet, seg, know, needs, owes, heard, unlink }
  };

  /* ---------- Рисунок ---------- */
  const A = () => MECHART, nb = (i, f) => { const x = X(i), y = Y(i), t = (a, b) => inb(x + a, y + b) ? f(ix(x + a, y + b)) : f(i); return { n: t(0, -1), s: t(0, 1), w: t(-1, 0), e: t(1, 0), nw: t(-1, -1), ne: t(1, -1), sw: t(-1, 1), se: t(1, 1) }; };
  const seen = (V, i) => { const x = X(i), y = Y(i); return x >= V.x0 - 1 && x <= V.x1 + 1 && y >= V.y0 - 1 && y <= V.y1 + 1; }, midB = b => { if (typeof b === 'number') { const d = get(b); return d && mid(d); } if (b[0] === 'b') { const g = seg(+b.slice(1)); if (!g || !g.all.length) return null; const c = g.all.map(q => q[0]); return { x: c.reduce((s, i) => s + X(i), 0) / c.length + .5, y: c.reduce((s, i) => s + Y(i), 0) / c.length + .5 }; } const r = byId(G.blds, +b.slice(1)); return r && { x: r.cx, y: r.cy }; };
  const rope = (c, a, b, o) => { const p = midB(a), q = midB(b); if (p && q) A().link(c, p.x * T, p.y * T, q.x * T, q.y * T, o); };
  Object.assign(MODS.mech, {
    /* вода и сушь под всем остальным: рисуются поверх прежней земли, её саму не перерисовываем */
    ground(c, V) {
      const m = M(); if (!m) return; const any = i => bed(i) || !!m.ch[i], ice = V.s === 3;
      for (const k in m.n) { const i = +k; if (river(i) && G.gr[i] < 2 && seen(V, i)) A().bed(c, X(i) * T, Y(i) * T, { ...nb(i, any), ice }); }
      for (const k in m.ch) { const i = +k, q = m.ch[i]; if (seen(V, i)) A().channel(c, X(i) * T, Y(i) * T, { ...nb(i, any), wet: chan(i) && wet(i) ? 1 : 0, deep: q.dp === 3, time: V.time, dir: FLOW[i] === 2 && DIR[i] === DIR[i] ? DIR[i] : undefined, p: q.p, ice }); }
      for (const d of m.d) if (seen(V, d.i)) { const x = X(d.i) * T, y = Y(d.i) * T; if (d.k === 'moss') A().moss(c, x, y, { on: d.on, time: V.time, p: d.p, mode: d.md }); else if (d.k === 'snare' && (d.set || !ready(d))) A().snare(c, x, y, { set: 1, time: V.time, p: d.p }); }
      const s = V.sel && V.sel.t === 'mech' ? V.sel.id : V.sel && V.sel.t === 'wall' && G.wall[V.sel.i] && G.wall[V.sel.i].br ? 'b' + G.wall[V.sel.i].s : 0; for (const l of m.l) { const t = get(l.a), on = t && t.on && t.k !== 'wheel'; if (s && (l.a === s || l.b === s) || on || l.p < 1 && l.p > 0 || V.put && V.put.mod === 'mech' && V.put.what === 'link') rope(c, l.a, l.b, { on, time: V.time, p: l.p < 1 ? Math.max(.15, l.p) : 1 }); }
    },
    drawL(c, V) {
      for (const d of M().d) { if (!cellsM(d).some(i => seen(V, i))) continue; const x = X(d.i) * T, y = Y(d.i) * T, o = { time: V.time, p: d.p };
        if (d.k === 'flower') { V.L.push([Y(d.i) + .8, () => A().flower(c, x, y, { ...o, on: d.on })]); if (d.on) V.lights.push([X(d.i) + .5, Y(d.i), 2.2, .7]); }
        if (d.k === 'snare' && ready(d) && !d.set) V.L.push([Y(d.i) + .7, () => A().snare(c, x, y, { ...o, set: 0 })]); if (d.k === 'thorn') V.L.push([Y(d.i) + .7, () => A().thorn(c, x, y, { ...o, out: d.sh || 0 })]); if (d.k === 'wheel') V.L.push([Y(d.i) + .5, () => A().wheel(c, x, y, { ...o, spin: d.on ? V.time * 1.4 : .3 })]);
        if (d.k === 'gate') for (const i of d.cs) V.L.push([Y(i) + .8, () => A().gate(c, X(i) * T, Y(i) * T, { ...o, shut: d.sh || 0, v: !!d.v, l: d.cs.includes(i - (d.v ? N : 1)), r: d.cs.includes(i + (d.v ? N : 1)) })]); }
    },
    drawOver(c, V) { const s = V.sel; if (V.put || !s || s.t !== 'mech' && s.t !== 'mch') return; const l = s.t === 'mch' ? [s.i] : get(s.id) ? cellsM(get(s.id)) : []; c.strokeStyle = '#ffe08a'; c.lineWidth = 2; for (const i of l) { c.beginPath(); c.roundRect(X(i) * T + 1, Y(i) * T + 1, T - 2, T - 2, 9); c.stroke(); } },
    /* true: дверь нарисована здесь, обычную рисовать не надо */
    door(c, i, v, V, open) { const d = M() && at(i); if (!d || d.k !== 'door') return false; A().door(c, X(i) * T, Y(i) * T, { shut: open ? Math.min(.25, d.sh || 0) : d.sh || 0, v, time: V.time, p: d.p, hurt: d.br ? 1 : 1 - d.hp / DOOR }); return true; }
  });

  /* ---------- Экран ---------- */
  const btn = (a, v, t, k, off) => `<button data-m="mech" data-a="${a}" data-v="${v}" ${k ? `class="${k}"` : ''} ${off ? 'disabled' : ''}>${t}</button>`, C1 = () => window.ELF.ctx, ic = {}, icon = k => ic[k] ||= MECHART.icon(k).toDataURL(), cellAt = q => { const x = Math.floor(q.x), y = Math.floor(q.y); return inb(x, y) ? ix(x, y) : -1; };
  const nameB = b => { if (typeof b === 'number') { const d = get(b); return d ? KIND[d.k].n : ''; } if (b[0] === 'b') return 'Мост'; const r = byId(G.blds, +b.slice(1)); return r ? MODS.room.api.name(r) : ''; };
  const shopReady = () => G.blds.some(b => b.k === 'room' && b.st === 'done' && b.as && b.as.vines), NODES = ['Чуткая лоза', 'Чуткий мох', 'Песня руслу', 'Живое колесо'];
  const devCard = k => { const q = KIND[k], n = M().d.filter(d => d.k === k).length; return `<button class="card" style="grid-column:span 2" data-m="mech" data-a="put" data-v="${k}"><img src="${icon(k)}" alt=""><h3>${q.n}${n ? `, есть ${n}` : ''}</h3><small>${q.d}</small><span class="m">Чуткой лозы: ${q.c}${k === 'gate' ? ' на клетку' : ''}</span></button>`; };
  const chCard = dp => `<button class="card" style="grid-column:span 2" data-m="mech" data-a="dig" data-v="${dp}"><img src="${icon(dp > 2 ? 'moat' : 'stream')}" alt=""><h3>${CH[dp].n}</h3><small>${CH[dp].d}</small><span class="m">Лоза не нужна, только песня</span></button>`;
  const stockHtml = () => { const n = needV(), v = M().v, short = n > v; return `<div class="card flat"><h3>Чуткая лоза: ${v}${n ? `, нужно ещё ${n}` : ''}</h3><small>${shopReady() ? short ? 'Мастер вырастит недостающую сам, когда будет свободен.' : 'Её растят в мастерской лиан.' : 'Сначала нужна мастерская лиан: комната от 6 клеток с лиановой рамой.'}</small><div class="row">${shopReady() ? `<button class="go" data-m="mech" data-a="grow">Вырастить лозу</button>` : `<button class="go" data-m="room" data-a="draw" data-v="vines">Рисовать мастерскую</button>`}</div></div>`; };
  const lines = t => `<p>${t}</p>`, state = d => {
    if (!ready(d)) return d.p > 0 ? `Готово на ${Math.round(d.p * 100)}%.` : owes(d) > M().v ? `Нужно чуткой лозы: ${owes(d)}, есть ${M().v}.` : d.no > G.t ? 'Эльф не смог подойти. Попробует через месяц.' : 'Ждёт певца.';
    return { flower: () => linksOf(d.id).length ? d.on ? 'Раскрыт.' : 'Закрыт.' : 'Ни с чем не связан.', moss: () => linksOf(d.id).length ? d.on ? 'Подаёт сигнал.' : 'Ждёт.' : 'Ни с чем не связан.', door: () => d.br ? 'Порвана. Ждёт певца.' : d.c ? 'Закрыта для чужих.' : 'Открыта.', gate: () => d.sh > 0 && d.sh < 1 ? 'Движется.' : d.c ? 'Закрыт.' : 'Открыт.', snare: () => d.set ? 'Взведена.' : 'Сработала. Ждёт певца.', thorn: () => d.q > 0 ? `Ударов осталось: ${d.q}.` : 'Затупились. Ждут певца.', wheel: () => d.on ? linksOf(d.id).length ? 'Вращается.' : 'Вращается, но ни с чем не связано.' : iced() ? 'Стоит: вода замёрзла.' : 'Стоит: вода не течёт.' }[d.k]();
  };
  const linkHtml = d => { const l = linksOf(d.id); return (l.length ? `<h3 class="rh">Связано</h3>${l.map(q => `<div class="th"><span>${nameB(q.b)}${q.p < 1 ? `<small>${!q.pd && M().v < 1 ? 'нужна чуткая лоза' : 'ждёт певца'}</small>` : ''}</span>${btn('see', q.b, 'Показать')}${btn('cut', q.id, 'Отвязать')}</div>`).join('')}` : '') + (d.k === 'wheel' && l.length > 1 ? '' : `<div class="row">${btn('link', d.id, d.k === 'wheel' ? 'Связать с мастерской' : 'Связать с механизмом', l.length ? '' : 'go')}</div><small>Цена связи: 1 чуткая лоза.</small>`); };
  const whoHtml = id => { const l = heard(id).map(q => get(q.a)).filter(Boolean); return l.length ? `<p>Слушается: ${l.map(d => low(KIND[d.k].n)).join(', ')}.</p>` : ''; };
  const chip2 = (a, on, x, y) => `<div class="row">${btn(a, 1, x, on ? 'sel' : '')}${btn(a, 0, y, on ? '' : 'sel')}</div>`;
  const askPull = (b, C) => { const e = pull(b); if (typeof e === 'string') return e; C.toast(`${e.n} идёт петь механизму`, 'good'); };
  const showNode = C => { const n = [1, 2, 3, 4].find(l => !know(l)) || 1; MODS.study.ui.show('vine' + n); C.open('tree'); setTimeout(() => { const q = document.querySelector('#sheet .tr .on'); if (q) q.scrollIntoView({ block: 'center' }); }, 80); };
  const start = (C, o, i) => { C.setLv(0); const x = i == null ? Math.round(C.cam.x) : X(i), y = i == null ? Math.round(C.cam.y) : Y(i); C.startPut({ m: 'mod', mod: 'mech', px: x, py: y, w: 1, h: 1, at: { x: x + .5, y: y + .5 }, ...o }); };
  const line = (a, b) => { let x = X(a), y = Y(a); const X1 = X(b), Y1 = Y(b), dx = Math.abs(X1 - x), dy = Math.abs(Y1 - y), o = [a]; let ex = 0, ey = 0; while (x !== X1 || y !== Y1) { if (y === Y1 || x !== X1 && (ex + .5) / dx <= (ey + .5) / dy) { x += Math.sign(X1 - x); ex++; } else { y += Math.sign(Y1 - y); ey++; } o.push(ix(x, y)); } return o; };
  const addCh = (p, cs) => { const w = new Set(p.wa), g = new Set(p.gap); let bad = ''; for (const i of cs) { if (g.delete(i)) continue; const e = digNo(i); if (e) { if (!river(i) && !M().ch[i]) bad = e; continue; } w.add(i); } p.wa = [...w]; p.gap = [...g]; p.bd = bad || p.bd; return bad; }, cutCh = (p, cs) => { const w = new Set(p.wa), g = new Set(p.gap); for (const i of cs) if (!w.delete(i) && M().ch[i]) g.add(i); p.wa = [...w]; p.gap = [...g]; };
  let calc = { k: '', v: null }; const once = (k, f) => { if (calc.k !== k) calc = { k, v: f() }; return calc.v; };
  /* что высохнет, если закрыть здесь; сколько клеток нового русла наполнится */
  const dryBy = cs => once('g' + cs.join() + dirty, () => { const a = spread().W, b = spread(cs).W, o = []; for (let i = 0; i < NN; i++) if (a[i] && !b[i] && !cs.includes(i)) o.push(i); return o; }), wetBy = wa => once('c' + wa.join() + dirty, () => { const b = spread([], wa).W; return wa.filter(i => b[i]).length; });
  const unitNear = p => [G.elves, G.foes, G.animals].some(l => l.some(u => u.y < N && Math.hypot(u.x - p.x, u.y - .5 - p.y) < .5));

  const liftCard = () => has(['guard', 2]) ? `<button class="card" style="grid-column:span 2" data-m="defense" data-a="put" data-v="bridge"><img src="${MODS.defense.ui.thumb('bridge')}" alt=""><h3>Подъёмный мост</h3><small>Поднимается по тревоге, песне цветка или сигналу мха.\nДлина: до 6 клеток.\nНад глубоким рвом: без моста чужие плывут.</small><span class="m">Лоза не нужна</span></button>` : '<p>Подъёмный мост откроет узор «Мост» в «Узорах стражи».</p>';
  MODS.mech.ui = {
    icon,
    /* карточки по одной: их же ставит menu.js в «Стены и двери» и «Оборону» */
    dev: k => know(KIND[k].need) ? devCard(k) : '', lift: () => has(['guard', 2]) ? liftCard() : '', moat: () => know(3) ? chCard(3) : '',
    view() {
      const h = ''; if (!know(1)) return h + `<p>Мосты, двери и затворы из лиан, которые слушаются песни.</p><button class="card flat" data-m="mech" data-a="node"><h3>Живые механизмы</h3><small>Цветок-рычаг, чуткие двери, петли, отвод реки, живое колесо.</small><span class="lock">Нужен узор «Чуткая лоза»: меню «Древо»</span></button>`;
      const K = Object.keys(KIND).filter(k => know(KIND[k].need)), S = K.filter(k => SIG[k]), W = K.filter(k => k === 'gate' || k === 'wheel'), T1 = K.filter(k => k === 'snare' || k === 'thorn'), hid = [2, 3, 4].filter(l => !know(l)), doors = G.blds.filter(b => b.k === 'room' && !b.lv).flatMap(b => b.ps).filter(i => !putNo('door', i)), wait = M().d.filter(d => !ready(d)).length + M().l.filter(l => l.p < 1).length + Object.values(M().ch).filter(c => c.p < 1).length;
      return h + `<p data-intro="mech">Поставьте механизм, потом цветок или мох, и свяжите их: коснитесь цветка, «Связать с механизмом».\nМеханизмы растят эльфы, у которых важность пения выше нуля.</p>${stockHtml()}${wait ? `<p>Ждут певца: ${wait}.</p>` : ''}<h3 class="rh">Сигнал</h3>${S.map(devCard).join('')}<h3 class="rh">Двери и мосты</h3>${devCard('door')}${doors.length ? `<div class="row">${btn('doors', '', `Оплести все двери: ${doors.length}`)}</div>` : ''}${liftCard()}${T1.length ? `<h3 class="rh">Ловушки</h3>${T1.map(devCard).join('')}` : ''}${know(3) ? `<h3 class="rh">Вода</h3>${chCard(2)}${chCard(3)}${W.map(devCard).join('')}` : ''}${hid.length ? `<button class="card flat" data-m="mech" data-a="node"><h3>Ещё узоров лиан: ${hid.length}</h3><small>${hid.map(l => NODES[l - 1]).join(', ')}.</small><span class="lock">Меню «Древо», «Узоры лиан»</span></button>` : ''}`;
    },
    act(a, v, C) {
      const s = C.sel, d = s && s.t === 'mech' && get(s.id);
      if (a === 'node') return void showNode(C); if (a === 'put') return void start(C, { what: 'dev', v }); if (a === 'dig') return void start(C, { what: 'chan', rm: String(v), v: 'b', wa: [], gap: [] }); if (a === 'erase') return void start(C, { what: 'chan', rm: '2', v: 'e', wa: [], gap: [] }, s && s.i);
      if (a === 'grow') return MODS.make.ui.act('do', 'vine', C); if (a === 'link') { const t = get(v); return void start(C, { what: 'link', a: t.id }, t.i); }
      if (a === 'doors') { let n = 0; for (const b of G.blds) if (b.k === 'room' && !b.lv) for (const i of b.ps) if (!put1('door', i)) n++; C.toast(`Чутких дверей намечено: ${n}`, 'good'); return; }
      if (a === 'pull') return askPull(d ? d.id : v, C); if (a === 'see') { const m = midB(/^\d/.test(v) ? +v : v); if (m) C.lookAt(m.x, m.y); return; } if (a === 'cut') { const l = M().l.find(l => l.id === +v); if (l) unlink(l); return; }
      if (a === 'now') { if (s.t === 'mch') { const e = best('c' + s.i, s.i); if (typeof e === 'string') return e; C.toast(`${e.n} займётся этим сейчас`, 'good'); return; } if (owes(d) > M().v) return state(d); delete d.no; const e = best('d' + d.id, d.i); if (typeof e === 'string') return e; C.toast(`${e.n} займётся этим сейчас`, 'good'); return; }
      if (a === 'fill') { const n = fill([s.i]); C.open(''); C.toast(n ? `Засыпано: ${cl(n)}` : 'Под мостом русло засыпать нельзя', n ? 'good' : 'bad'); return; }
      if (!d) return; if (a === 'mode') { d.md = v; d.t = 0; return; } if (a === 'al') { d.al = +v; return; } if (a === 'nv') { d.nv = +v; return; } if (a === 'del') { drop(d); C.open(''); C.toast(`${KIND[d.k].n}: убрано.${d.pd && !d.br ? ' Лоза вернулась.' : ''}`, 'good'); }
    },
    touch(p) { const i = cellAt(p); if (i < 0 || !M() || unitNear(p)) return null; const d = at(i) || (i + N < NN && (q => q && q.k === 'flower' && p.y - Math.floor(p.y) > .4 && free(i) ? q : null)(at(i + N))); return d ? { t: 'mech', id: d.id } : M().ch[i] && !(G.wall[i] && G.wall[i].br) ? { t: 'mch', i } : null; },
    under(h) { if (h.t === 'mech') { const d = get(h.id); return d ? `<b>${KIND[d.k].n}.</b> ${state(d)}` : ''; } if (h.t === 'mch') { const q = M().ch[h.i]; return q ? `<b>${CH[q.dp].n}.</b> ${q.p < 1 ? 'Ждёт певца.' : wet(h.i) ? 'Вода есть.' : 'Сухо.'}` : ''; } return ''; },
    /* связи моста: добавка к его карточке в defense.js */
    bridge(s) { return know(1) ? `${whoHtml('b' + s.id)}<div class="row">${btn('pull', 'b' + s.id, up(s) ? 'Опустить песней' : 'Поднять песней')}</div>` : ''; },
    sel(s) {
      if (s.t === 'mch') { const q = M().ch[s.i]; if (!q) return null; return [CH[q.dp].n, `${lines(CH[q.dp].d)}<p>${q.p < 1 ? `Готово на ${Math.round(q.p * 100)}%. Ждёт певца.` : wet(s.i) ? iced() ? 'Вода замёрзла.' : FLOW[s.i] === 2 ? 'Вода течёт.' : 'Вода стоит.' : 'Сухо: вода сюда не доходит.'}</p><div class="row wrap">${q.p < 1 && !G.foes.length ? btn('now', '', 'Копать сейчас', 'go') : ''}${btn('dig', q.dp, 'Рисовать дальше')}${btn('fill', '', q.p < 1 ? 'Отменить клетку' : 'Засыпать клетку', '', G.foes.length)}${btn('erase', '', 'Стереть кистью')}</div>`]; }
      if (s.t !== 'mech') return null; const d = get(s.id); if (!d) return null; const q = KIND[d.k]; let h = `${lines(q.d)}<p><b>${state(d)}</b></p>`;
      if (!ready(d)) return [q.n, h + (d.p > 0 ? C1().bar('Песня', d.p * 100, 100, '#ffe08a') : '') + `<div class="row">${owes(d) > M().v ? shopReady() ? btn('grow', '', 'Вырастить лозу', 'go') : '<button class="go" data-m="room" data-a="draw" data-v="vines">Рисовать мастерскую</button>' : G.foes.length ? '' : btn('now', '', 'Петь сейчас', 'go')}${btn('del', '', 'Отменить')}</div>`];
      if (d.k === 'door') h += C1().bar('Прочность', d.hp, DOOR, '#ff9d8f'); if (AIM[d.k]) h += whoHtml(d.id);
      if (d.k === 'flower') h += `<div class="row">${btn('pull', '', 'Спеть цветку', 'go', !linksOf(d.id).some(l => l.p >= 1))}</div>`; if (d.k === 'gate') h += `<div class="row">${btn('pull', '', gateWant(d) ? 'Открыть песней' : 'Закрыть песней', 'go')}</div><p>По сигналу и по тревоге:</p>${chip2('nv', !!d.nv, 'Открываться', 'Закрываться')}<p>Слушать тревогу:</p>${chip2('al', !!d.al, 'Да', 'Нет')}`;
      if (d.k === 'door' && !d.br) h += `<div class="row">${btn('pull', '', held(d) ? 'Открыть песней' : 'Закрыть песней')}</div><p>Закрываться перед врагом самой:</p>${chip2('al', !!d.al, 'Да', 'Нет')}<small>Свои проходят и через закрытую.</small>`; if (d.k === 'moss') h += `<p>Отзывается на:</p><div class="row">${Object.keys(MODE).map(k => btn('mode', k, MODE[k], d.md === k ? 'sel' : '')).join('')}</div>`;
      if (needs(d) && !G.foes.length) h += `<div class="row">${btn('now', '', d.k === 'snare' ? 'Взвести сейчас' : 'Починить сейчас', 'go')}</div>`; if (SIG[d.k] || d.k === 'wheel') h += linkHtml(d); return [q.n, h + `<div class="row">${btn('del', '', 'Убрать')}</div><small>${d.br ? 'Порванная лоза не вернётся.' : `Вернётся чуткой лозы: ${costOf(d)}.`}</small>`];
    },
    chips(p) { const g = (a, b) => typeof innerWidth === 'number' && innerWidth < 700 ? b : a; return p.what === 'dev' ? Object.keys(KIND).filter(k => know(KIND[k].need)).map((k, i) => ['v', k, KIND[k].n.split(' ').pop().replace(/^./, c => c.toUpperCase()), i < 4 ? '~1' : '~2']) : p.what === 'chan' ? [['rm', '2', 'Ручей', g('Русло', '~0')], ['rm', '3', 'Ров', g('Русло', '~0')], ['v', 'b', 'Кисть', g('Рисовать', '~1')], ['v', 'l', 'Линия', g('Рисовать', '~1')], ['v', 'e', 'Стереть', g('Рисовать', '~1')], ...(p.hs && p.hs.length ? [['v', 'undo', 'Шаг назад', '~2']] : [])] : []; },
    chip(p, k, v) { if (p.what === 'dev') { p.v = v; p.j = ''; return true; } if (v === 'undo') { const z = p.hs && p.hs.pop(); if (z) { [p.wa, p.gap] = JSON.parse(z); p.hl = z; p.a = null; } return true; } p.a = null; return false; },
    keep(p) { if (p.what !== 'chan') return false; const z = JSON.stringify([p.wa, p.gap]); if (p.hl === z) return false; if (p.hl != null) { (p.hs || (p.hs = [])).push(p.hl); if (p.hs.length > 40) p.hs.shift(); } p.hl = z; return p.hs && p.hs.length === 1; },
    paint(p, a, q, first) {
      if (p.what !== 'chan') return false; const i = cellAt(a), j = cellAt(q); if (first) { p.bj = i; p.l0 = { wa: p.wa, gap: p.gap }; p.a = null; } if (i < 0 || j < 0 || p.bj < 0) return true; if (p.v === 'l') { p.wa = p.l0.wa; p.gap = p.l0.gap; addCh(p, line(i, j)); return true; }
      const l = line(p.bj, j); p.v === 'e' ? cutCh(p, l) : addCh(p, l); p.bj = j; return true;
    },
    tap(p, q, C) {
      const i = cellAt(q); if (i < 0) return;
      if (p.what === 'link') { const b = targetAt(p.a, i), e = linkNo(p.a, b) || link(p.a, b); if (e) C.toast(e, 'warn'); else { p.n = 1; C.note(392, .3, .05); } return; }
      if (p.what === 'dev') { p.x = X(i); p.y = Y(i); if (matchMedia('(pointer:coarse)').matches && p.last !== i) { p.last = i; return; } MODS.mech.ui.confirm(p, C); return; }
      if (p.v === 'e') return cutCh(p, [i]); if (p.v === 'l') { if (p.a == null) { p.a = i; return; } addCh(p, line(p.a, i)); p.a = null; return; } if (p.wa.includes(i)) p.wa = p.wa.filter(z => z !== i); else { const e = addCh(p, [i]) || (digNo(i) && !p.gap.includes(i) ? digNo(i) : ''); if (e) C.toast(e, 'warn'); }
    },
    steps: p => p.what === 'chan' ? ['Отмена', !p.wa.length && p.gap.length ? 'Засыпать' : 'Копать'] : p.what === 'link' ? ['Отмена', 'Готово'] : [p.n ? 'Готово' : 'Отмена', 'Поставить'],
    putInfo(p) {
      if (p.what === 'link') { const n = linksOf(p.a).length, d = get(p.a); return d ? { bad: n ? '' : 1, soft: 1, t: n ? `Связано: ${n}` : `${KIND[d.k].n}: с чем связать?`, d: d.k === 'wheel' ? 'Коснитесь мастерской. Ещё раз: отвязать.' : 'Коснитесь моста, двери, затвора, петли или шипов. Ещё раз: отвязать.' } : { bad: 1, t: 'Механизма уже нет', d: '' }; }
      if (p.what === 'chan') {
        const n = p.wa.length, g = p.gap.length, q = CH[+p.rm]; if (!n && !g) return { bad: 1, soft: 1, t: p.v === 'e' ? 'Засыпать русло' : `${q.n}: нарисуйте русло`, d: p.v === 'l' && p.a != null ? 'Коснитесь конца линии.' : p.v === 'e' ? 'Ведите по руслу.' : 'Ведите от реки или озера. Деревья придётся обойти.' };
        const w = n ? wetBy(p.wa) : 0; return { bad: '', t: [n ? cl(n) : '', g ? `засыпать ${cl(g)}` : ''].filter(Boolean).join(', '), d: n ? `Труд: ${labour(q.l * n)}. ${p.bd && w < n ? `Пропуск в линии: ${low(p.bd)}. ` : ''}${w === n ? 'Вода придёт сама.' : w ? `Вода дойдёт до клеток: ${w} из ${n}.` : 'Вода сюда не дойдёт: русло не касается реки или озера.'}` : 'Вода отсюда уйдёт.' };
      }
      const q = KIND[p.v], i = ix(p.x, p.y); if (p.j === i + p.v) return { bad: 1, soft: 1, t: `${q.n}: место намечено`, d: 'Коснитесь другого места, чтобы поставить ещё.' }; const e = putNo(p.v, i); if (e) return { bad: e, t: q.n, d: `${e}.${e.startsWith('Коснитесь') ? '' : ' ' + q.t}` };
      const c = p.v === 'gate' ? damLine(i).cs : [i], n = q.c * c.length, lack = n + needV() > M().v; let t = ''; if (p.v === 'gate') { const o = dryBy(c); t = o.length ? ` Закрытый осушит клеток: ${o.length}.` : ' Вода его обойдёт: здесь есть другой путь.'; } return { bad: '', t: q.n + (c.length > 1 ? `, ${cl(c.length)}` : ''), d: `Чуткой лозы: ${n}, есть ${M().v}.${lack ? ' Недостающую вырастят в мастерской.' : ''}${t}` };
    },
    confirm(p, C) {
      if (p.what === 'link') return true; if (p.what === 'chan') { if (p.gap.length) { if (G.foes.length) { C.toast('Сначала прогоните чужаков', 'bad'); return false; } fill(p.gap); } const n = dig(p.wa, +p.rm); C.note(330, .4, .06); if (n) C.toast(`Русло намечено: ${cl(n)}. Копают эльфы с пением.`, 'good'); return true; }
      const i = ix(p.x, p.y), e = p.j === i + p.v ? 'Место уже намечено' : put1(p.v, i); if (e) { C.toast(e, 'bad'); return false; } C.note(294, .4, .06); p.n = 1; p.j = i + p.v; return false;
    },
    putDraw(c, p, mark, time) {
      if (p.what === 'link') { const d = get(p.a); if (!d) return; for (const i of cellsM(d)) mark(X(i), Y(i), 'rgba(255,224,138,.4)', '#ffe08a'); const l = new Set(linksOf(p.a).map(q => q.b)), box = (b, cs) => { for (const i of cs) mark(X(i), Y(i), l.has(b) ? 'rgba(160,230,150,.45)' : 'rgba(255,224,138,.16)', l.has(b) ? '#a9e0a0' : '#ffe08a'); }; if (d.k === 'wheel') { for (const b of G.blds) if (b.k === 'room' && !b.lv && shopOf(b)) box('r' + b.id, b.fl); return; } for (const q of M().d) if (AIM[q.k]) box(q.id, cellsM(q)); const B = {}; for (const k in G.wall) if (G.wall[k].br) (B[G.wall[k].s] ||= []).push(+k); for (const s in B) box('b' + s, B[s]); return; }
      if (p.what === 'chan') { const W = new Set(p.wa), f = i => W.has(i) || bed(i) || !!M().ch[i]; for (const i of p.wa) { A().channel(c, X(i) * T, Y(i) * T, { ...nb(i, f), wet: 1, deep: p.rm === '3', time, p: .8 }); mark(X(i), Y(i), 'rgba(255,224,138,.1)', 'rgba(255,240,180,.4)'); } for (const i of p.gap) mark(X(i), Y(i), 'rgba(255,91,77,.4)', '#ff5b4d'); if (p.a != null) mark(X(p.a), Y(p.a), 'rgba(255,224,138,.6)', '#ffe08a'); return; }
      const i = ix(p.x, p.y); if (p.j === i + p.v) return; if (p.v === 'door') for (const b of G.blds) if (b.k === 'room' && !b.lv) for (const j of b.ps) if (!at(j)) mark(X(j), Y(j), 'rgba(255,224,138,.35)', '#ffe08a'); const e = putNo(p.v, i), cs = p.v === 'gate' && !e ? damLine(i).cs : [i]; if (p.v === 'gate' && !e) for (const j of dryBy(cs)) mark(X(j), Y(j), 'rgba(200,160,90,.4)', 'rgba(200,160,90,.5)');
      for (const j of cs) mark(X(j), Y(j), e ? 'rgba(255,91,77,.45)' : 'rgba(255,224,138,.5)', e ? '#ff5b4d' : '#ffe08a'); if (!e) c.drawImage(MECHART.icon(p.v), p.x * T, p.y * T, 32, 32);
    }
  };
}
