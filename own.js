/* Песни леса: своя жизнь. Тропы, камни обиды, свои блюда, пустые места и память оружия: всё это эльфы заводят сами.
   G.own = { w след {клетка: [эльф, счёт]}, tr тропы [{id,e,n,f,c клетки,y,last когда ходили,dn хозяина нет,fr друзья,v,bl заросла,rd улица}], tt когда была последняя,
             st камни [{id,x,y,k гость,q что задели,by,bn,bf,yr год,t}], sp когда ставили, pd замысел камня {e,i,k,q,u}, rn набег, за который уже сердились,
             ev события рощи [{k,t,y,n,f,who}], ds блюда [{id,n,k,y,by,bn,bf,y0,b очаг,kn кто знает,who кто пережил,dm месяц памяти,dy,lost}], pot блюдо в котле, pc счёт готовок, hv собрано за год, hb лучший год,
             em пустые места [{i,n,f,t,fr,w}], one {что: 1} что уже случалось }
   e.ow = { wk когда снова на тропу, th мысли, sm {место: раз}, st своё место, hr чьё оно было, ck сготовил, cb {очаг: раз}, dt когда снова обрадует блюдо, rt дорога к любимому месту, to чем оно нравится, fr1 ходит по тропе погибшего друга } · e.tc клетка, где стоял. Общую случайность модуль не трогает. */
{
  const O = () => G.own, X = i => i % N, Y = i => i / N | 0, low = t => t[0].toLowerCase() + t.slice(1), num = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const TH = 5, LEN = 8, LONG = 22, TRMAX = 8, WMAX = 700, STMAX = 5, DSMAX = 6, DSK = 8, DSN = 45, KNOW = 20, SIT = 12, WALK = .7, CAP = 3;
  const TI = grid(Int32Array); // клетка: номер живой тропы, собирается из G.own.tr
  const ow = e => e.ow || (e.ow = {});
  const gen = (n, f) => !f && /й$/.test(n) ? n.slice(0, -1) + 'я' : MODS.beauty.test.gen(n, f);
  const elf = id => byId(G.elves, id), here = id => elf(id) || (G.gone.find(g => g.e.id === id) || {}).e;
  const road = i => !!(G.pth && G.pth[i]);
  const built = i => !!(occ[i] || WK[i] || G.crop[i]);
  const grass = i => G.gr[i] < 2 && !G.tree[i] && !built(i) && !road(i);
  const calm = () => !G.foes.length && !G.alarm && !(G.fire && G.fire.length);
  /* мысли модуля лежат отдельно: вместе они дают не больше +3 */
  const mind = (e, t, v, m) => { const l = ow(e).th ??= [], o = l.find(q => q.t === t); if (o) o.u = G.t + m * DAY; else l.push({ t, v, u: G.t + m * DAY }); if (l.length > 8) l.shift(); };
  const pals = (e, lim) => G.elves.filter(q => q !== e && opin(q, e) >= lim).sort((a, b) => opin(b, e) - opin(a, e) || a.id - b.id).map(q => q.id);
  const palsOf = (id, lim) => G.elves.filter(q => q.id !== id && q.op[id] && q.op[id].c + q.op[id].t + q.op[id].r + q.op[id].m - grudges(q, id) >= lim).map(q => q.id);
  /* первый раз роща слышит подробно и с объяснением */
  const tell = (k, t, more, x, y) => { const one = O().one, f = !one[k]; one[k] = 1; mild('own_' + k, f ? `${t} ${more}` : t, 'good', x, y); if (f && typeof WORLD !== 'undefined' && G.world) WORLD.note(t, 2); };

  /* ================= Тропа ================= */
  const live = t => !t.bl && !t.rd, sync = () => { TI.fill(0); if (G && G.own) for (const t of O().tr) if (!t.bl) for (const i of t.c) TI[i] = t.id; };
  const trName = t => `${t.rd ? 'Улица' : 'Тропа'} ${gen(t.n, t.f)}`, trailOf = e => O().tr.find(t => t.e === e.id && !t.bl && !t.dn);
  const mark = (e, i) => { const w = O().w, q = w[i]; if (!q) w[i] = [e.id, 1]; else if (q[0] === e.id) q[1]++; else if (--q[1] <= 0) w[i] = [e.id, 1]; };
  const D8 = dirs(8), D4 = dirs(4);
  const near8 = i => D8.map(d => i + d).filter(j => j >= 0 && j < N * N && Math.abs(X(j) - X(i)) < 2);
  /* самая длинная цепь внутри пятна: дважды идём до дальнего края */
  const far = (S, a) => { const p = new Map([[a, -1]]), q = [a]; let l = a; for (let k = 0; k < q.length; k++) { l = q[k]; for (const j of near8(l)) if (S.has(j) && !p.has(j)) { p.set(j, l); q.push(j); } } const c = []; for (let z = l; z >= 0; z = p.get(z)) c.push(z); return c; };
  const chain = id => {
    const w = O().w, S = new Set(); for (const k in w) if (w[k][0] === id && w[k][1] >= TH && !TI[k] && grass(+k)) S.add(+k); let best = [];
    while (S.size) { const a = S.values().next().value, c1 = far(S, a), c = far(S, c1[0]); if (c.length > best.length) best = c; const st = [a]; S.delete(a); while (st.length) for (const j of near8(st.pop())) if (S.has(j)) { S.delete(j); st.push(j); } }
    return best.length > LONG ? best.slice(0, LONG) : best;
  };
  /* любимое место: своя вещь, камень на двоих, память о друге, старое дерево или берег. Есть не у каждого */
  const hash = (a, b) => { let h = Math.imul(a * 31 + b * 977 + 11, 374761393); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const TO = { tree: 'к своему дереву', bed: 'к своему цветнику', carv: 'к своей фигурке', feed: 'к своей кормушке', cairn: 'к своей пирамидке', stone: 'к камню на двоих', mem: 'к дереву памяти', wild: 'к лесным цветам', old: 'к старому дереву', shore: 'к берегу' };
  const favour = e => {
    const q = ow(e), h = e.home && byId(G.blds, e.home); if (q.rt || !h || h.lv || G.t - e.came < DAY * 3 || trailOf(e)) return; const c = ctr(h), l = [], add = (k, x, y, w) => { const d = Math.hypot(x - c.x, y - c.y); if (d >= 7 && d <= 17 && Math.hypot(x - N / 2, y - N / 2) < 22) l.push([w - Math.abs(d - 11) * .04, k, x, y]); };
    for (const t of G.life ? G.life.things : []) if (!t.gone && !t.mem && (t.by === e.id || t.b === e.id)) add(t.k, t.x, t.y, 2);
    if (hash(e.id, 3) < .75) for (let i = 0; i < N * N; i++) { const t = G.tree[i]; if (t ? !(t.mem && opinDead(e, t.mem)) && !t.anc && t.g < 2 || occ[i] : G.gr[i] > 1 || !(free(i) && D4.some(d => G.gr[i + d] === 2 || G.gr[i + d] === 3))) continue; const k = t ? t.mem ? 'mem' : 'old' : 'shore'; add(k, X(i) + .5, Y(i) + .5, k === 'mem' ? 1.5 : hash(e.id, k.length) * .6 + hash(e.id, i) * .1); }
    if (hash(e.id, 3) < .75) for (const i of WILD) if (grass(i)) add('wild', X(i) + .5, Y(i) + .5, hash(e.id, 9) * .6);
    let n = 0, nf = 0; l.sort((a, b) => b[0] - a[0] || a[2] - b[2] || a[3] - b[3]); for (const [, k, x, y] of l) { if (++n > 200 || nf > 6) return; if (G.elves.some(z => z !== e && z.ow && z.ow.rt && Math.hypot(X(z.ow.rt[z.ow.rt.length - 1]) + .5 - x, Y(z.ow.rt[z.ow.rt.length - 1]) + .5 - y) < 6) || O().tr.some(t => !t.bl && [t.c[0], t.c[t.c.length - 1]].some(i => Math.hypot(X(i) + .5 - x, Y(i) + .5 - y) < 5))) continue; nf++; const p = find(c.x | 0, c.y | 0, x | 0, y | 0, e); if (p.length > 9 && p.length <= 32 && p.filter(grass).length >= LEN + 1 && Math.hypot(X(p[p.length - 1]) + .5 - x, Y(p[p.length - 1]) + .5 - y) < 2) { q.rt = p; q.to = k; return; } }
  };
  /* натоптанный кусок дороги к любимому месту; одна-две клетки с деревом или чужим следом его не рвут */
  const beaten = e => { const r = e.ow && e.ow.rt, w = O().w; if (!r) return []; let best = [], l = [], n = 0, g = 0, bn = 0; const end = () => { l.length -= g; if (n > bn) { bn = n; best = l; } l = []; n = g = 0; }; for (const i of r) { if (grass(i) && !TI[i] && w[i] && w[i][0] === e.id && w[i][1] >= TH) { l.push(i); n++; g = 0; } else if (l.length && g < 2 && !TI[i] && !built(i) && !road(i) && G.gr[i] < 2) { l.push(i); g++; } else end(); } end(); if (bn < LEN) return [];
    /* дальше по той же дороге трава уже примята: тропа тянется туда, но не длиннее LONG */
    const ok = i => i != null && !built(i) && !road(i) && !TI[i] && G.gr[i] < 2 && (G.tree[i] || w[i] && w[i][0] === e.id); let a = r.indexOf(best[0]), z = a + best.length - 1; while (z - a < LONG && ok(r[z + 1])) z++; while (z - a < LONG && ok(r[a - 1])) a--; while (G.tree[r[z]]) z--; while (G.tree[r[a]]) a++; return r.slice(a, z + 1);
  };
  const birth = () => {
    const o = O(); if (G.t < o.tt || !calm() || o.tr.filter(live).length >= TRMAX) return; let b = null, bc = [], to = '';
    for (const e of G.elves) { if (o.tr.some(t => t.e === e.id)) continue; let c = beaten(e), r = 1; if (!c.length) { c = chain(e.id); r = 0; } if (c.length >= LEN && c.length > bc.length) { b = e; bc = c; to = r ? e.ow.to : ''; } } if (!b) return;
    const t = { id: G.nid++, e: b.id, n: b.n, f: b.f, c: bc, y: year(), last: G.t, dn: 0, fr: [], v: 0, to }; if (b.ow) { delete b.ow.rt; delete b.ow.to; } o.tr.push(t); o.tt = G.t + DAY * 6; for (const i of bc) delete o.w[i]; sync(); const m = bc[bc.length >> 1];
    tell('tr', `${b.n} ${gv(b, 'натоптал', 'натоптала')} свою тропу${TO[to] ? ` ${TO[to]}` : ''}: «${trName(t)}».`, `Настроение ${gv(b, 'хозяина', 'хозяйки')}: +1. ${b.f ? 'Её' : 'Его'} скорость на ней: +10%.`, X(m) + .5, Y(m) + .5); FX.push({ k: 'bloom', x: X(m) + .5, y: Y(m) + .5, r: 1.4, soft: 1 });
  };
  const trails = m => {
    const o = O(), w = o.w; for (const k in w) { if (m === 1) w[k][1] >>= 1; if (w[k][1] < 1 || !grass(+k)) delete w[k]; }
    { const l = Object.keys(w); if (l.length > WMAX) { l.sort((a, b) => w[b][1] - w[a][1] || a - b); for (const k of l.slice(WMAX)) delete w[k]; } }
    for (const t of o.tr.slice()) {
      const own = here(t.e), i = t.c[t.c.length >> 1], x = X(i) + .5, y = Y(i) + .5; if (own && t.dn) { t.dn = 0; t.last = G.t; } else if (!own && !t.dn) { t.dn = 1; t.last = G.t; t.fr = palsOf(t.e, 30); }
      if (t.bl || t.rd) continue;
      if (t.c.filter(road).length * 2 >= t.c.length) { t.rd = 1; mild('pathroad', `По тропе легла дорожка. Теперь это «${trName(t)}», и имя останется.`, 'good', x, y); continue; }
      if (t.c.filter(built).length * 2 > t.c.length) { o.tr = o.tr.filter(q => q !== t); for (const e of G.elves) if (e.id === t.e || (t.dn ? t.fr.includes(e.id) : opin(e, own) >= 30)) mind(e, `Застроена «${trName(t)}»`, -3, 6); mild('pathlost', `«${trName(t)}» застроена, её больше нет. Настроение друзей: −3 на 6 месяцев.`, 'warn', x, y, 1); continue; }
      if (t.dn && G.t - t.last > YEAR * 3) { t.bl = 1; mild('pathold', `«${trName(t)}» заросла цветами. Имя осталось.`, '', x, y); }
    }
    for (const e of G.elves) { const f = o.tr.some(t => t.dn && live(t) && t.fr.includes(e.id)); if (f) ow(e).fr1 = 1; else if (e.ow) delete e.ow.fr1; }
    const old = o.tr.filter(t => t.bl || t.rd); if (old.length > 10) o.tr = o.tr.filter(t => t !== old[0]); if (G.t >= YEAR) birth(); sync();
    for (const e of G.elves) { const r = e.ow && e.ow.rt; if (r && r.filter(built).length > 3) delete e.ow.rt; favour(e); }
  };
  /* миг между двумя делами: раз в месяц эльф уходит на свою тропу, если ничего не горит */
  const due = e => {
    if (e.job || e.ord || e.y >= N || !calm()) return; if (O().pd && O().pd.e === e.id) { if (fit(e)) begin(e, stoneJob(e)); return; } const q = e.ow; if (!q || q.wk > G.t || !q.rt && !q.fr1 && !trailOf(e)) return;
    if (!fit(e) || e.hp < 60 || night() || foodMonths() < 1 || G.elves.some(z => z.down || z !== e && z.job && z.job.k.startsWith('own_'))) return;
    if (e.pr.garden > 0 && gardenJob(e, new Set(G.elves.filter(z => z !== e && z.job && z.job.i != null).map(z => z.job.i)), 1)) return void (q.wk = G.t + DAY * .1); begin(e, stroll(e));
  };
  const begin = (e, j) => { if (j) { e.job = j; e.jt = 0; e.pd = -1; e.th = 0; } };
  const stroll = e => {
    const q = ow(e); if (q.wk > G.t) return null; const t = trailOf(e) || O().tr.find(t => t.dn && live(t) && t.fr.includes(e.id)); if (!t) { if (!q.rt) return null; q.wk = G.t + DAY * (O().one.tr ? WALK : WALK / 2); return { k: 'own_go', q: 0, b: 0, T: 0, t: 5 }; } q.wk = G.t + DAY * (t.dn ? 1 : 2); const a = t.c[0], b = t.c[t.c.length - 1], d = i => Math.hypot(X(i) + .5 - e.x, Y(i) + .5 - e.y);
    return { k: 'own_walk', id: t.id, q: 0, r: d(b) < d(a) ? 1 : 0, T: 0 };
  };

  /* ================= Камень обиды ================= */
  const FOLK = { dwa: ['гном', 'гномов'], man: ['человек', 'людей'], nom: ['кочевник', 'кочевников'], elf: ['сосед', 'соседей'] }, BLOOM = ['фиалку', 'ромашку', 'незабудку', 'клевер', 'мак'], WILD = [], SAP = { oak: 'росток дуба', birch: 'росток берёзы', apple: 'росток яблони' };
  /* лесные цветы: место и вид зависят только от клетки, поэтому в сохранении их нет */
  const WS = new Set(); onN(() => { WILD.length = 0; WS.clear(); for (let i = 0; i < N * N; i++) if (hash(i, 7) < .03) { WILD.push(i); WS.add(i); } }); const wild = i => WS.has(i) && season() < 3 && grass(i) && !TI[i], sort = i => i * 7 % 5;
  const bedAt = i => G.life && G.life.things.find(t => t.k === 'bed' && !t.gone && ix(t.x | 0, t.y | 0) === i);
  /* уличная клумба (street.js): гостю повод, врагу не цель */
  const yardAt = i => DV[i] === 1 && G.deco.some(d => d.k === 'flower' && d.i === i && d.p >= 1);
  const old = s => G.t - s.t > YEAR * 10, price = k => Math.min(.15, O().st.reduce((a, s) => a + (s.k !== k ? 0 : old(s) ? .025 : .05), 0));
  const spotBy = i => { const l = []; for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) { const x = X(i) + a, y = Y(i) + b, j = ix(x, y); if (!a && !b || x < 1 || y < 1 || x > N - 2 || y > N - 2 || !free(j) || TI[j] || road(j) || D4.some(d => G.crop[j + d]) || G.life && G.life.things.some(t => !t.gone && Math.hypot(t.x - x - .5, t.y - y - .5) < 1.3) || O().st.some(s => Math.hypot(s.x - x - .5, s.y - y - .5) < 1.3)) continue; l.push([Math.hypot(a, b), j]); } l.sort((p, q) => p[0] - q[0] || p[1] - q[1]); return l.length ? l[0][1] : -1; };
  const trample = () => {
    const o = O(); if (G.foes.length) for (const f of G.foes) {
      const b = f.y < N && bedAt(ix(f.x | 0, f.y | 0)); if (!b) continue; b.gone = 1; b.h.push(`Год ${year()}, месяц ${month()}. Цветник вытоптал враг.`); FX.push({ k: 'puff', x: b.x, y: b.y }); const a = elf(b.by); if (a) mind(a, 'Враг вытоптал мой цветник', -6, 2); if (o.rn === G.raidN) continue; o.rn = G.raidN;
      for (const e of G.elves) if (e !== a) mind(e, 'Враг прошёл по цветам', -3, 1); say(`Враг вытоптал цветник «${b.n}». Настроение всех: −3 на месяц${a ? `, автора: −6 на 2 месяца` : ''}.`, 'bad', b.x, b.y);
    }
    if (o.pd && (!elf(o.pd.e) || G.t > o.pd.u)) o.pd = null; const c = G.tr && G.tr.car; if (!c || c.ord || o.pd || G.elves.length < 5 || G.foes.length || G.t < o.sp || o.st.length >= STMAX) return;
    for (const u of c.m) {
      if (u.w > 0 || u.y >= N) continue; const i = ix(u.x | 0, u.y | 0); if (road(i)) continue; const b = bedAt(i) || yardAt(i), t = G.tree[i]; const w = !b && wild(i); if (!b && !w && !(t && !t.o && t.g >= .05 && t.g < 1)) continue;
      let e = null, d = 6; for (const q of G.elves) if (!q.down && !q.zz && q.y < N) { const l = Math.hypot(q.x - u.x, q.y - u.y); if (l < d) { d = l; e = q; } } if (!e) continue; const at = spotBy(i); if (at < 0) continue;
      o.pd = { e: e.id, i: at, k: c.k, q: bedAt(i) ? 'цветник' : b ? 'клумбу' : w ? BLOOM[sort(i)] : SAP[t.s], u: G.t + DAY * 2 }; if (e.job && !e.ord && ['wander', 'gaze', 'chat', 'trsee'].includes(e.job.k)) e.job = null;
      FX.push({ k: 'talk', x: e.x, y: e.y, t: `Он наступил на ${o.pd.q}.` }); return;
    }
  };
  const stoneJob = e => { const p = O().pd; return p && p.e === e.id && calm() ? { k: 'own_stone', i: p.i, T: 0 } : null; };
  const put = e => {
    const o = O(), p = o.pd, F = FOLK[p.k]; o.pd = null; o.sp = G.t + YEAR; const s = { id: G.nid++, x: X(p.i) + .5, y: Y(p.i) + .5, k: p.k, q: p.q, by: e.id, bn: e.n, bf: e.f, yr: year(), t: G.t }; o.st.push(s); const T1 = MODS.trade.test; T1.shift(T1.CAR[p.k].f, -3, 'Камень обиды');
    tell('st', `${e.n} ${gv(e, 'поставил', 'поставила')} камень обиды: здесь ${F[0]} наступил на ${p.q}. Отношения: −3.`, `Пока камень стоит, настроение рощи: +1, цены ${F[1]}: +5%.`, s.x, s.y); FX.push({ k: 'bloom', x: s.x, y: s.y, r: 1.2, soft: 1 });
  };
  const unstone = s => { const o = O(), e = elf(s.by); o.st = o.st.filter(q => q !== s); if (e) mind(e, 'Мой камень обиды убрали', -4, 6); say(`Камень обиды убран.${e ? ` ${e.n}: настроение −4 на 6 месяцев.` : ''}`, '', s.x, s.y); };

  /* ================= Своё блюдо ================= */
  const EV = { hunger: 5, death: 4, raid: 3, pair: 2, crop: 1 };
  const event = (k, q) => { const l = O().ev; if (k === 'hunger' && l.some(z => z.k === k && G.t - z.t < YEAR)) return; l.push({ k, t: G.t, y: year(), who: G.elves.map(e => e.id), ...q }); if (l.length > 10) l.shift(); };
  const dishName = v => { const L = { hunger: [v.c ? 'Похлёбка голодной зимы' : 'Похлёбка голодного года'], death: [`Поминальный пирог ${v.n ? gen(v.n, v.f) : ''}`.trim()], raid: v.win ? ['Похлёбка после набега', 'Пирог отбитого набега'] : ['Суп пустых полок'], pair: ['Пирог на двоих', 'Свадебная похлёбка'], crop: ['Каша большого урожая', 'Пирог полных закромов'] }[v.k], U = O().ds.map(d => d.n); return L.find(n => !U.includes(n)) || `${L[0]}, год ${v.y}`; };
  const cooked = (e, b) => {
    const o = O(), q = ow(e); q.ck = (q.ck || 0) + 1; q.cb ??= {}; q.cb[b] = (q.cb[b] || 0) + 1; for (const k in q.cb) if (!byId(G.blds, +k)) delete q.cb[k];
    for (const d of o.ds) if (!d.lost && d.b === b && !d.kn.includes(e.id) && elf(d.by) && q.cb[b] >= KNOW) { d.kn.push(e.id); jot(`${e.n} ${gv(e, 'научился', 'научилась')} готовить «${d.n}».`, e.x, e.y); }
    if (e.sk.cook >= DSK && q.ck >= DSN && o.ds.length < DSMAX && !o.ds.some(d => d.by === e.id && G.t - d.t < YEAR * 3)) {
      const v = o.ev.filter(z => G.t - z.t < YEAR && !o.ds.some(d => d.k === z.k && d.y === z.y)).sort((a, c) => EV[c.k] - EV[a.k] || c.t - a.t)[0];
      if (v) { const d = { id: G.nid++, n: dishName(v), k: v.k, y: v.y, by: e.id, bn: e.n, bf: e.f, y0: year(), t: G.t, b, kn: [e.id], who: v.who.slice() }; o.ds.push(d); o.pot = d.id; tell('ds', `${e.n} ${gv(e, 'придумал', 'придумала')} блюдо: «${d.n}».`, 'Кто пережил то время, после обеда получит настроение +2 на месяц. Рецепт записан в карточке кухни.', e.x, e.y); FX.push({ k: 'spark', x: e.x, y: e.y - 1 }); return; }
    }
    const l = o.ds.filter(d => !d.lost && d.kn.includes(e.id)); o.pc++; o.pot = l.length && o.pc % 3 === 0 ? l[o.pc / 3 % l.length].id : 0;
  };
  const tasted = e => { const d = O().pot && O().ds.find(z => z.id === O().pot), q = ow(e); if (!d || q.dt > G.t || !d.who.includes(e.id)) return; q.dt = G.t + YEAR; mind(e, `Обед с памятью: ${low(d.n)}`, 2, 1); };
  const lose = (d, sad) => { d.lost = 1; if (O().pot === d.id) O().pot = 0; for (const id of sad) { const e = elf(id); if (e) mind(e, `Рецепт утерян: ${low(d.n)}`, -2, 3); } say(`Рецепт «${d.n}» утерян: его никто не знает.${sad.length ? ' Настроение друзей: −2 на 3 месяца.' : ''}`, 'warn'); };
  const dishes = m => {
    const o = O(); for (const d of o.ds) {
      if (d.lost) continue; d.kn = d.kn.filter(here); if (!d.kn.length) { lose(d, []); continue; }
      if (d.dm === m && year() > d.dy && MODS.shop.kit() && G.food > G.elves.length * 3) { for (const e of G.elves) mind(e, `Блюдо памяти: ${low(d.n)}`, 2, 1); mild('dishday', `На очаге «${d.n}»: в этом месяце ${gv({ f: d.bf }, 'погиб', 'погибла')} ${d.bn}. Настроение всех: +2 на месяц.`, 'good'); }
    }
  };

  /* ================= Своё место за столом ================= */
  const seats = () => G.blds.filter(b => b.k === 'room' && b.st === 'done').flatMap(b => MODS.room.api.seatsOf(b).map(s => s.i)), roomBy = i => G.blds.find(b => b.k === 'room' && b.fl.includes(i));
  const sat = (e, i) => {
    const q = ow(e), S = q.sm ??= {}; if (q.st || !i) return; S[i] = (S[i] || 0) + 1; const k = Object.keys(S); if (k.length > 4) delete S[k.sort((a, b) => S[a] - S[b] || a - b).find(z => +z !== i)];
    if (S[i] < SIT || G.elves.some(z => z !== e && z.ow && z.ow.st === i)) return; q.st = i; q.sm = {}; const t = `${e.n}: теперь у ${gv(e, 'него', 'неё')} своё место за столом.`; if (O().one.se) jot(t, e.x, e.y); else tell('se', t, 'Другие его обходят, если есть куда сесть.', e.x, e.y);
  };
  /* поправка к расстоянию при выборе места */
  const seat = (e, i) => { const q = ow(e); return q.st === i ? -8 : G.elves.some(z => z !== e && z.ow && z.ow.st === i) ? 5 : q.st ? 0 : -Math.min(3, (q.sm && q.sm[i] || 0) * .5); };
  const chairs = () => {
    const L = new Set(seats()); for (const e of G.elves) if (e.ow && e.ow.st && !L.has(e.ow.st)) { delete e.ow.st; }
  };

  /* ================= Рука помнит ================= */
  /* g.hd = { c кто носит сейчас, s с какого времени, l носившие [{id,n,f,y,t сколько носил,k врагов,v вожаков,b сроднилось,d погиб,need месяцев}], v зарубок, or осиротело {id,n,f,fr друзья,av мстители}, f родовое, nm имя дал хозяин } */
  const HOLD = 24, KIN = 12, FOES = 4, NOTCH = 5, ROD = 3, ARMN = { bow: ['Конец вожаков', 'Последнее слово', 'Тихий ответ', 'Долгая память'], blade: ['Гроза вожаков', 'Короткий разговор', 'Последний довод', 'Старый счёт'] };
  const isArm = g => g.k === 'bow' || g.k === 'blade', hand0 = g => g.hd && g.hd.l.find(q => q.id === g.hd.c), bound = (g, e) => { const q = hand0(g); return !!(q && q.b && q.id === e.id && g.e === e.id); };
  const lent = g => (G.lent || []).some(q => q.g === g.id), held = g => { const q = hand0(g); return q ? q.t + G.t - g.hd.s : 0; }, list3 = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} и ${l[l.length - 1]}`;
  const near1 = (g, id) => { const o = g.hd && g.hd.or; return !!o && (o.fr.includes(id) || o.av.includes(id)); };
  /* вещь перешла из рук в руки; взятое на время набега не считается */
  const pass1 = (g, id) => {
    const h = g.hd, o = hand0(g), e = here(id); if (o) o.t += G.t - h.s; h.s = G.t; h.c = e ? id : 0; h.l = h.l.filter(q => q.b || q.d || q.id === id || q.need || q.t > DAY * 3); while (h.l.length > 8) { const i = h.l.findIndex(q => !q.b && q.id !== id); h.l.splice(i < 0 ? 0 : i, 1); }
    if (!e) return; let q = h.l.find(z => z.id === id); if (!q) h.l.push(q = { id, n: e.n, f: e.f, y: year(), t: 0, k: 0, v: 0, b: 0 }); if (!h.or || q.need || h.or.id === id) return;
    const w = near1(g, id); q.need = w ? KIN : HOLD; mind(e, w ? `Оружие друга: «${g.n}»` : `Чужое оружие: «${g.n}»`, w ? 2 : -2, 6);
    jot(`${e.n} ${gv(e, 'взял', 'взяла')} «${g.n}». Прежде ${gv(h.or, 'его владельцем был', 'им владела')} ${h.or.n}. Настроение: ${w ? '+2' : '−2'} на 6 месяцев.`, e.x, e.y);
  };
  const bond = (g, q, e) => {
    const h = g.hd; q.b = 1; delete h.or; for (const z of h.l) if (!z.b) delete z.need; FX.push({ k: 'spark', x: e.x, y: e.y - 1 }); const t = `${e.n} и «${g.n}» сроднились.`; if (O().one.ar) jot(`${t} Урон в этих руках: +5%.`, e.x, e.y); else tell('ar', t, `Урон в этих руках: +5%. Когда хозяина не станет, оружие будет ${gv(e, 'его', 'её')} помнить.`, e.x, e.y);
    const B = h.l.filter(z => z.b); if (!h.f && B.length >= ROD) { h.f = 1; mild('kinarm', `«${g.n}» теперь родовое оружие. С ним сроднились ${list3(B.map(z => z.n))}. Настроение носящему: +1.`, 'good', e.x, e.y); }
  };
  const arms = () => {
    for (const g of G.gear || []) { if (!isArm(g)) continue; const h = g.hd ??= { c: 0, s: G.t, l: [], v: 0 }, id = lent(g) ? h.c : g.e; if (h.c !== id) pass1(g, id); const q = hand0(g), e = q && !q.b && elf(q.id); if (e && (q.k >= FOES || held(g) >= (q.need || HOLD) * DAY)) bond(g, q, e); }
  };
  /* враг убит: зовёт kill() из sim.js, поэтому яд, огонь и разряд тоже в счёт */
  const slew = (e, f) => {
    const g = MODS.runef.arm(e, f), h = g && g.hd; if (!h || !isArm(g)) return; const q = h.c === e.id ? hand0(g) : null; if (q) q.k++; if (!f.nm || f.k === 'epic' || h.v >= NOTCH) return;
    h.v++; if (q) q.v++; const old = g.n; if (h.v === 3 && !g.named && !h.nm) { const u = G.gear.map(z => z.n).concat(G.gearN || []), L = ARMN[g.k], s = g.id % L.length, n = [...L.slice(s), ...L.slice(0, s)].find(z => !u.includes(z)); if (n) { g.n = n; h.nm = 1; } }
    mild('notch', g.n !== old ? `Третий вожак, третья зарубка. ${e.n} ${gv(e, 'назвал', 'назвала')} «${old}» по-своему: «${g.n}».` : `Новая зарубка на «${g.n}»: ${f.nm}. Всего: ${h.v}.`, 'good', e.x, e.y);
  };
  const orphan = (e, P) => {
    for (const g of G.gear || []) { const q = isArm(g) && g.hd && g.hd.c === e.id && hand0(g); if (!q) continue; q.t += G.t - g.hd.s; g.hd.s = G.t; g.hd.c = 0; q.d = year(); if (!q.b) continue; g.hd.or = { id: e.id, n: e.n, f: e.f, fr: P.slice(0, 12), av: [] }; jot(`«${g.n}» осиротело. Другу оно даст настроение +2 на 6 месяцев, чужому −2.`, e.x, e.y); }
  };
  /* сиротское оружие само идёт сначала к другу, который стоит в дозоре */
  const heir = (g, l) => l.find(e => e.pr.guard > 0 && near1(g, e.id));
  const sold = g => { if (!g.hd || !g.hd.f) return; for (const e of G.elves) mind(e, `Продали родовое: «${g.n}»`, -3, 12); say(`Родовое «${g.n}» продано. Настроение всех: −3 на год.`, 'bad'); };
  const months = d => { const n = Math.max(1, Math.ceil(d / DAY)); return `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'месяц' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'месяца' : 'месяцев'}`; };
  const foes = n => `${n} ${n === 1 ? 'враг' : 'врага'}`, cuts = n => `<svg width="${n * 7 + 4}" height="14" viewBox="0 0 ${n * 7 + 4} 14" aria-hidden="true" style="display:inline-block;width:${n * 7 + 4}px;height:14px;vertical-align:-2px">${Array.from({ length: n }, (_, i) => `<path d="M${i * 7 + 6} 1L${i * 7 + 2} 13" stroke="#ffe08a" stroke-width="2.6" stroke-linecap="round"/>`).join('')}</svg>`;
  /* строки в карточке вещи */
  const armLine = g => {
    const h = isArm(g) && g.hd; if (!h) return ''; const l = [], q = hand0(g), past = h.l.filter(z => z !== q && (z.b || z.d));
    if (q) l.push(q.b ? `Сроднилось: урон у ${gv(q, 'хозяина', 'хозяйки')} +5%.` : `Сроднится через ${months((q.need || HOLD) * DAY - held(g))} или ещё ${foes(FOES - q.k)}.`);
    if (h.or) l.push(q ? `Помнит прежние руки: ${h.or.n}.` : 'Осиротело. Другу: настроение +2 на 6 месяцев, чужому −2.');
    if (past.length) l.push(`Носили: ${past.map(z => `${z.n}${z.k ? `, врагов ${z.k}` : ''}`).join('; ')}.`); if (h.v) l.push(`Зарубки за вожаков: ${cuts(h.v)} ${h.v}.`);
    if (h.f) l.push('Родовое: настроение носящему +1. Продать: всем −3 на год.'); return '\n' + l.join('\n');
  };

  /* ================= Вставки в чужие дела: обед, готовка, урожай ================= */
  { const f0 = MODS.shop.DO.meal.fin; MODS.shop.DO.meal.fin = e => { const n = G.sh.meal, b = e.job && e.job.id; f0(e); if (G.sh.meal > n) cooked(e, b); }; }
  { const f0 = MODS.shop.ate; MODS.shop.ate = (e, n, k) => { f0(e, n, k); if (k > 1) tasted(e); }; }
  { const f0 = MODS.room.ate; MODS.room.ate = e => { f0(e); sat(e, e.job && e.job.se); }; }
  { const f0 = MODS.haul.reap; MODS.haul.reap = (i, k, y) => { if (G.own) O().hv += y || 0; return f0(i, k, y); }; }

  MODS.own = {
    price, seat, sync, trName, road, slew, heir, sold, armLine, heirloom: g => !!(g.hd && g.hd.f), t: { arms, bound, held, TH, trails, birth, chain, mark, trample, put, unstone, cooked, tasted, event, dishes, chairs, sat, seats, stroll, built, trailOf, mind, pals },
    init(g) { const o = g.own ??= {}; o.w ??= {}; o.tr ??= []; o.tt ??= 0; o.st ??= []; o.sp ??= 0; o.pd ??= null; o.rn ??= 0; o.ev ??= []; o.ds ??= []; o.pot ??= 0; o.pc ??= 0; o.hv ??= 0; o.hb ??= 0; delete o.em; /* мест в память погибших больше нет: просьба Егора 28.12.2026 */ o.one ??= {}; o.pr ??= g.t || 0; sync(); },
    step() {
      const war = G.foes.length || G.alarm; for (const e of G.elves) {
        if (!e.job) due(e); if (e.y >= N) continue; const i = (e.y | 0) * N + (e.x | 0); if (i === e.tc) continue; e.tc = i; const t = TI[i]; if (e.slow === 1.1) delete e.slow; if (t) { if (!e.slow && O().tr.some(q => q.id === t && q.e === e.id)) e.slow = 1.1; continue; } if (!war && grass(i)) mark(e, i);
      }
    },
    slow() {
      trample(); arms(); const o = O();
      /* на месте камня стройка или грядка: его ставят рядом, как и прочие вещи эльфов */
      for (const s of o.st) { const i = ix(s.x | 0, s.y | 0); if (free(i)) continue; const j = spotBy(i); if (j >= 0) { s.x = X(j) + .5; s.y = Y(j) + .5; } }
      if (G.elves.some(e => e.mal >= 40)) event('hunger', { c: cold() || season() === 3 ? 1 : 0 }); },
    month(m) {
      const o = O(); for (const e of G.elves) if (e.ow && e.ow.th) { e.ow.th = e.ow.th.filter(t => t.u > G.t); if (!e.ow.th.length) delete e.ow.th; }
      for (const t of G.bty ? G.bty.tales : []) if (t.k === 'pair' && t.t > o.pr) event('pair', {}); o.pr = G.t; if (m === 10) { if (year() > 1 && (o.hv > 120 && o.hv > o.hb * 1.2 || MODS.years.t.mast() > 1)) event('crop', {}); o.hb = Math.max(o.hb, o.hv); o.hv = 0; }
      trails(m); dishes(m); chairs();
    },
    raided(win) { event('raid', { win: win ? 1 : 0 }); },
    dmg(e, f) { const g = f && MODS.runef.arm(e, f); return g && bound(g, e) ? .05 : 0; },
    /* вожак вернул вещь: тот, кто мечтал о мести, ей не чужой */
    slain(f) { if (f.nm) for (const g of G.gear || []) if (g.hd && g.hd.or) for (const e of G.elves) { const d = e.lf && e.lf.dr; if (d && d.k === 'avenge' && d.p.g === g.id && !g.hd.or.av.includes(e.id)) g.hd.or.av.push(e.id); } },
    dead(e) {
      const o = O(), q = ow(e), P = pals(e, 30); orphan(e, P); event('death', { n: e.n, f: e.f, who: G.elves.filter(z => z !== e).map(z => z.id) });
      for (const t of o.tr) if (t.e === e.id && !t.bl) { t.dn = 1; t.last = G.t; t.fr = P.slice(0, 12); if (!t.rd && P.length) jot(`«${trName(t)}» осталась. Друзья будут по ней ходить.`, X(t.c[0]) + .5, Y(t.c[0]) + .5); }
      for (const d of o.ds) if (!d.lost && d.kn.includes(e.id)) { d.kn = d.kn.filter(id => id !== e.id); if (!d.kn.length) lose(d, d.by === e.id ? P : []); else if (d.by === e.id) { d.dm = month(); d.dy = year(); } }
    },
    idle(e) { return calm() ? stoneJob(e) || stroll(e) : null; },
    run(e, j, dt, h) {
      if (j.k === 'own_go') { // туда и немного постоять
        const r = e.ow && e.ow.rt, i = r && r[Math.min(j.q, r.length - 1)]; j.T += dt; if (!r || !calm() || j.T > 90) { h.fin(); return true; } if (j.b) { e.mv = 0; if ((j.t -= dt) < 0) h.fin(); return true; }
        if (!go(e, X(i) + .5, Y(i) + .5, dt, .3)) return true; if (j.q < r.length - 1) j.q++; else j.b = 1; return true;
      }
      if (j.k === 'own_walk') {
        const t = O().tr.find(q => q.id === j.id); j.T += dt; if (!t || t.bl || !calm() || j.T > 70) { h.fin(); return true; } const n = t.c.length, i = t.c[j.r ? n - 1 - Math.min(j.q, n - 1) : Math.min(j.q, n - 1)]; if (!go(e, X(i) + .5, Y(i) + .5, dt, .4)) return true; if (j.q < n - 1) { j.q = Math.min(n - 1, j.q + 2); return true; }
        t.last = G.t; t.v++; if (t.dn) mind(e, `${gv(e, 'Прошёл', 'Прошла')} по тропе ${gen(t.n, t.f)}`, 2, 1); h.fin(); return true;
      }
      if (j.k !== 'own_stone') return false; const p = O().pd; j.T += dt; if (!p || p.e !== e.id || !calm() || j.T > 60) { h.fin(); return true; } if (!free(p.i)) { const n = spotBy(p.i); if (n < 0) O().pd = null; else p.i = n; h.fin(); return true; }
      if (!go(e, h.px, h.py, dt, .9)) return true; e.mv = 0; j.p = (j.p || 0) + dt; if (j.p > 8) { put(e); h.fin(); } return true;
    },
    jobn: { own_go: 'идёт к любимому месту', own_walk: 'идёт по тропе', own_stone: 'ставит камень обиды' },
    mood(e, a) {
      const l = []; if (trailOf(e)) l.push(['Своя тропа', 1]); if (O().st.length) l.push(['Камень обиды стоит', 1]); if ((G.gear || []).some(g => g.e === e.id && g.hd && g.hd.f)) l.push(['Родовое оружие в руках', 1]); for (const t of e.ow && e.ow.th || []) if (t.u > G.t) l.push([t.t, t.v, t.u]);
      let c = CAP; for (const q of l) { const v = q[1] > 0 ? Math.min(c, q[1]) : q[1]; if (v > 0) c -= v; if (v) a(q[0], v, q[2]); }
    }
  };

  /* ================= Рисунок ================= */
  const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, oval = (c, x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
  const COL = ['#ff9ec2', '#ffe08a', '#b7a4ff', '#fbf1e4', '#ff7a6b'];
  const line = (c, l) => { c.beginPath(); c.moveTo(l[0][0], l[0][1]); if (l.length < 3) c.lineTo(l[l.length - 1][0], l[l.length - 1][1]); for (let k = 1; k < l.length - 1; k++) c.quadraticCurveTo(l[k][0], l[k][1], k === l.length - 2 ? l[k + 1][0] : (l[k][0] + l[k + 1][0]) / 2, k === l.length - 2 ? l[k + 1][1] : (l[k][1] + l[k + 1][1]) / 2); c.stroke(); };
  /* куски тропы между тем, что на ней построили */
  const parts = t => { const o = []; let l = []; for (const i of t.c) { if (built(i) || road(i)) { if (l.length > 1) o.push(l); l = []; continue; } const w = (i * 37 % 7 - 3) * .9; l.push([(X(i) + .5) * T + w, (Y(i) + .5) * T + (i * 53 % 7 - 3) * .9]); } if (l.length > 1) o.push(l); return o; };
  const seen = (V, x, y) => x > V.x0 - 2 && x < V.x1 + 3 && y > V.y0 - 2 && y < V.y1 + 3;
  const flower = (c, x, y, k, time) => { c.strokeStyle = '#3f7a48'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1, y - 5, x + Math.sin(time + x) * .8, y - 9); c.stroke(); for (let i = 0; i < 5; i++) { const a = i * 1.257 + .3; dot(c, x + Math.cos(a) * 2.6 + Math.sin(time + x) * .8, y - 10 + Math.sin(a) * 2.6, 2, COL[k % 5]); } dot(c, x + Math.sin(time + x) * .8, y - 10, 1.5, '#ffd45c'); };
  const PET = ['#a98bff', '#fffaf0', '#7fb2ff', '#ff9ec2', '#ff6f61'];
  Object.assign(MODS.own, {
    drawUnder(c, V) {
      if (V.s < 3) for (const i of WILD) { const x = X(i), y = Y(i); if (x < V.x0 || x > V.x1 || y < V.y0 || y > V.y1 || !wild(i)) continue; const a = (x + .5) * T, b = (y + .6) * T, k = sort(i); for (const [p, q] of [[-5, 2], [4, 4], [0, -3]]) { c.fillStyle = '#4f7f3f'; c.fillRect(a + p - .7, b + q, 1.4, 5); dot(c, a + p - 1.7, b + q, 2, PET[k]); dot(c, a + p + 1.7, b + q, 2, PET[k]); dot(c, a + p, b + q - 1.8, 2, PET[k]); dot(c, a + p, b + q, 1.2, '#ffd45c'); } }
      for (const t of O().tr) {
        if (!t.c.some(i => seen(V, X(i), Y(i)))) continue; const on = V.sel && V.sel.t === 'own' && V.sel.k === 'tr' && V.sel.id === t.id, w = V.s === 3; c.save(); c.lineCap = c.lineJoin = 'round';
        const fade = t.dn ? Math.max(.45, 1 - (G.t - t.last) / (YEAR * 4)) : 1;
        for (const l of parts(t)) {
          if (on) { c.strokeStyle = '#fbf1e4'; c.lineWidth = 27; c.globalAlpha = .55; line(c, l); }
          c.globalAlpha = t.bl ? .3 : fade * .5; c.strokeStyle = w ? '#93a0ab' : '#6f7f35'; c.lineWidth = 22; line(c, l); if (t.bl) continue;
          c.globalAlpha = fade * .95; c.strokeStyle = w ? '#b7bfc4' : '#c2a06a'; c.lineWidth = 11; line(c, l); for (let k = 0; k < l.length; k++) oval(c, l[k][0] + (hash(t.c[k], 5) - .5) * 7, l[k][1] + (hash(t.c[k], 6) - .5) * 6, 7 + hash(t.c[k], 8) * 3, 6 + hash(t.c[k], 9) * 2, c.strokeStyle); c.strokeStyle = w ? '#d6dde0' : '#d9bd88'; c.lineWidth = 6; line(c, l);
          c.globalAlpha = fade * .5; for (let k = 0; k < l.length - 1; k++) for (const s of [0, .5]) { const [x, y] = [l[k][0] + (l[k + 1][0] - l[k][0]) * s, l[k][1] + (l[k + 1][1] - l[k][1]) * s], a = Math.atan2(l[k + 1][1] - l[k][1], l[k + 1][0] - l[k][0]), h = (k * 2 + (s ? 1 : 0)) % 2 ? 2.6 : -2.6; c.save(); c.translate(x - Math.sin(a) * h, y + Math.cos(a) * h); c.rotate(a); oval(c, 0, 0, 2.8, 1.5, w ? '#76838f' : '#80602f'); c.restore(); }
        }
        c.globalAlpha = 1; if (!w) t.c.forEach((i, k) => { if (built(i) || road(i)) return; const x = (X(i) + .5) * T, y = (Y(i) + .5) * T, n = t.bl ? 5 : t.dn ? 1 : 0; for (let z = 0; z < n; z++) { const a = x + (hash(i, z + 20) - .5) * 30, b = y + (hash(i, z + 40) - .5) * 28, k = hash(i, z + 60) * 5 | 0; c.fillStyle = '#3f7a48'; c.fillRect(a - .8, b, 1.6, 6); dot(c, a - 2.2, b, 2.4, COL[k]); dot(c, a + 2.2, b, 2.4, COL[k]); dot(c, a, b - 2.3, 2.4, COL[k]); dot(c, a, b, 1.4, '#ffd45c'); } }); c.restore();
      }
    },
    drawL(c, V) {
      if (V.lv) return; for (const s of O().st) if (seen(V, s.x, s.y)) V.L.push([s.y + .3, () => {
        const on = V.sel && V.sel.t === 'own' && V.sel.id === s.id, w = V.s === 3; c.save(); c.translate(s.x * T, s.y * T + 10); if (on) { c.strokeStyle = '#fbf1e4'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, 18, 8, 0, 0, 7); c.stroke(); } oval(c, 1, 1, 15, 5, 'rgba(40,25,45,.35)');
        c.fillStyle = '#7d7484'; c.strokeStyle = '#3a2a40'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-11, 1); c.lineTo(-10, -20); c.quadraticCurveTo(-8, -31, 1, -31); c.quadraticCurveTo(10, -30, 10, -19); c.lineTo(12, 1); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#a69dab'; c.beginPath(); c.moveTo(-8, -1); c.lineTo(-7, -20); c.quadraticCurveTo(-6, -28, 1, -28); c.quadraticCurveTo(3, -28, 2, -26); c.quadraticCurveTo(-3, -22, -3, -1); c.fill();
        /* на камне раздавленный цветок */ c.strokeStyle = '#d8405e'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(3, -7); c.lineTo(2, -14); c.moveTo(-2, -21); c.lineTo(7, -13); c.moveTo(7, -21); c.lineTo(-2, -13); c.stroke(); dot(c, 2.4, -17, 2.4, '#ff9ec2'); if (w) oval(c, 0, -30, 8, 2.6, '#f4f7f9'); else { oval(c, -9, -1, 4, 2.4, '#6f9a4e'); oval(c, 10, 0, 3.4, 2, '#5d8f4e'); } c.restore();
      }]);
      /* дощечка с именем у начала тропы */
      for (const t of O().tr) { const i = t.c[0], x = X(i) + .5, y = Y(i) + .5; if (!seen(V, x, y) || occ[i]) continue; V.L.push([y + .1, () => { c.save(); c.translate(x * T + 13, y * T + 4); oval(c, 0, 1, 6, 2.4, 'rgba(40,25,45,.3)'); c.fillStyle = '#6b4630'; c.fillRect(-1.6, -20, 3.2, 21); c.fillStyle = '#c08a55'; c.strokeStyle = '#4a2f26'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-10, -23); c.lineTo(8, -24); c.lineTo(13, -19); c.lineTo(8, -14); c.lineTo(-10, -13); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#7a4f34'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6, -20); c.lineTo(6, -20.6); c.moveTo(-6, -17); c.lineTo(3, -17.2); c.stroke(); if (t.dn) flower(c, -5, -22, t.id, V.time); c.restore(); }]); }
    },
    drawOver(c, V) {
      const S = V.sel && V.sel.t === 'own' && V.sel.k === 'tr' && V.sel.id; for (const t of O().tr) { const i = t.c[0]; if (t.id !== S && V.z < 1.1 || !seen(V, X(i), Y(i)) || occ[i]) continue; const s = trName(t); c.font = '700 11px "Alegreya Sans",sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(46,26,56,.85)'; c.lineJoin = 'round'; c.strokeText(s, (X(i) + .5) * T + 13, (Y(i) + .5) * T + 17); c.fillStyle = '#fbf1e4'; c.fillText(s, (X(i) + .5) * T + 13, (Y(i) + .5) * T + 17); }
    }
  });

  /* ================= Карточки ================= */
  const B = (a, v, t, k) => `<button data-m="own" data-a="${a}" data-v="${v}"${k ? ` class="${k}"` : ''}>${t}</button>`, names = l => l.map(elf).filter(Boolean).map(e => e.n), left = m => { const n = Math.max(1, Math.ceil(m / DAY)); return `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'месяц' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'месяца' : 'месяцев'}`; };
  const place = i => { const b = roomBy(i); return b ? low(MODS.room.api.name(b)) : 'за столом'; };
  const dishCard = d => { const k = names(d.kn); return `<div class="card flat"><h3>${d.lost ? `<s>${d.n}</s>` : d.n}</h3><small>${gv({ f: d.bf }, 'Придумал', 'Придумала')} ${d.bn} в ${d.y0}-м году.\n${d.lost ? 'Рецепт утерян.' : `Знают: ${d.kn.length}${k.length ? `. ${k.join(', ')}` : ''}.\nКто пережил то время: настроение +2 на месяц, раз в год.${d.dm ? `\nБлюдо памяти: месяц ${d.dm}, настроение всех +2.` : ''}`}</small></div>`; };
  { const f0 = MODS.room.more1; MODS.room.more1 = b => { let h = f0 ? f0(b) : ''; if (b.as && b.as.kitchen && O().ds.length) h += `<h3 class="rh">Свои блюда</h3>${O().ds.map(dishCard).join('')}`; return h; }; }
  { const f0 = MODS.room.itemUi; MODS.room.itemUi = (q, b) => { const e = q.k === 'stool' && G.elves.find(z => z.ow && z.ow.st === q.i); return (f0 ? f0(q, b) : '') + (e ? `<small>Здесь всегда сидит ${e.n}.</small>` : ''); }; }
  const elfAt = p => [G.elves, G.foes, G.animals].some(l => l.some(u => Math.hypot(u.x - p.x, u.y - .5 - p.y) < .8));
  MODS.own.ui = {
    elf(e) {
      const o = O(), q = ow(e), t = trailOf(e), l = []; if (t) l.push(`<div class="th"><span>${trName(t)}<small>Настроение: +1. Скорость на ней: +10%.</small></span>${B('see', 'tr:' + t.id, 'Где')}</div>`);
      for (const s of o.st) if (s.by === e.id) l.push(`<div class="th"><span>Камень обиды<small>${gv(e, 'Поставил', 'Поставила')} в ${s.yr}-м году. Там ${FOLK[s.k][0]} наступил на ${s.q}.</small></span>${B('see', 'st:' + s.id, 'Где')}</div>`);
      for (const d of o.ds) if (d.by === e.id || !d.lost && d.kn.includes(e.id)) l.push(`<div class="th"><span>${d.n}<small>${d.by === e.id ? `Своё блюдо, год ${d.y0}.${d.lost ? ' Рецепт утерян.' : ''}` : `Знает рецепт. ${gv({ f: d.bf }, 'Придумал', 'Придумала')} ${d.bn}.`}</small></span></div>`);
      if (q.st) l.push(`<div class="th"><span>${'Своё место за столом'}<small>Другие его обходят.</small></span>${B('see', 'se:' + q.st, 'Где')}</div>`);
      return l.length ? `<h3 class="rh">Своё в роще</h3><div class="card flat">${l.join('')}</div>` : '';
    },
    hit(p) {
      if (elfAt(p)) return null; let r = null, d = .75; for (const s of O().st) { const l = Math.hypot(s.x - p.x, s.y - .3 - p.y); if (l < d) { d = l; r = { t: 'own', k: 'st', id: s.id }; } } if (r) return r; const x = p.x | 0, y = p.y | 0; if (!inb(x, y)) return null;
      for (const t of O().tr) { const i = t.c[0]; if (Math.hypot(X(i) + .9 - p.x, Y(i) + .1 - p.y) < .5) return { t: 'own', k: 'tr', id: t.id }; } const i = ix(x, y); if (built(i) || road(i) || G.tree[i] || inb(x, y + 1) && G.tree[i + N] && G.tree[i + N].g >= 1) return null;
      if (G.life && G.life.things.some(t => !t.gone && Math.hypot(t.x - p.x, t.y - p.y) < .8)) return null; const t = O().tr.find(t => t.c.includes(i)); return t ? { t: 'own', k: 'tr', id: t.id } : null;
    },
    sel(s) {
      if (s.t !== 'own') return null; if (s.k === 'st') {
        const q = O().st.find(z => z.id === s.id); if (!q) return null; const e = elf(q.by); return ['Камень обиды', `<p class="say">Здесь ${FOLK[q.k][0]} наступил на ${q.q}. Год ${q.yr}.</p><p>Настроение рощи: +1, пока стоит хоть один.\nЦены ${FOLK[q.k][1]}: +${num(old(q) ? 2.5 : 5)}%${price(q.k) > .051 ? `, со всеми камнями +${num(price(q.k) * 100)}%` : ''}.\nОтношения: −3 один раз, когда его поставили.\n${gv({ f: q.bf }, 'Поставил', 'Поставила')}: ${q.bn}.</p><div class="row">${e ? B('who', e.id, e.n) : ''}${B('rm', q.id, 'Убрать камень')}</div>${e ? `<small>${e.n} получит настроение −4 на 6 месяцев.</small>` : ''}`];
      }
      const t = O().tr.find(z => z.id === s.id); if (!t) return null; const e = elf(t.e), H = gv(t, 'хозяина', 'хозяйки'), F = names(t.fr);
      return [trName(t), t.bl ? `<p class="say">Тропа заросла цветами. Имя осталось.</p><p>${gv(t, 'Натоптал', 'Натоптала')}: ${t.n}, год ${t.y}.</p>` : t.dn ? `<p class="say">${gv(t, 'Хозяина', 'Хозяйки')} нет, а тропа есть.</p><p>${F.length ? `По ней ходят друзья: ${F.join(', ')}.\nНастроение после прогулки: +2 на месяц.` : 'Ходить по ней некому.'}${t.rd ? '' : `\nЗарастёт, если не ходить: через ${left(YEAR * 3 - (G.t - t.last))}.`}</p>` : `<p class="say">Сюда ${gv(t, 'он ходит сам', 'она ходит сама')}.</p><p>Настроение ${H}: +1.\n${t.f ? 'Её' : 'Его'} скорость: +10%.\n${TO[t.to] ? `Ведёт ${TO[t.to]}.\n` : ''}${gv(t, 'Натоптал', 'Натоптала')} в ${t.y}-м году.</p><div class="row">${e ? B('who', e.id, e.n, 'go') : ''}</div>${t.rd ? '' : '<small>Застроите больше половины: тропа пропадёт, настроение друзей −3 на 6 месяцев.</small>'}`];
    },
    act(a, v, C) {
      if (a === 'who') { C.sel = { t: 'elf', id: +v }; C.repaint(); return; }
      if (a === 'see') { const [k, id] = v.split(':'), n = +id; if (k === 'se') { const b = roomBy(n); if (!b) return; C.lookAt(X(n) + .5, Y(n) + .5); const q = b.it.find(z => z.i === n); C.sel = { t: 'bld', id: b.id, it: q ? q.id : 0 }; } else { const q = (k === 'tr' ? O().tr : O().st).find(z => z.id === n); if (!q) return; const i = q.c && q.c[q.c.length >> 1]; C.lookAt(q.c ? X(i) + .5 : q.x, q.c ? Y(i) + .5 : q.y); C.sel = { t: 'own', k, id: n }; } C.repaint(); return; }
      if (a === 'rm') { const q = O().st.find(z => z.id === +v); if (q) C.sure('Убрать камень обиды?', `Настроение рощи +1 пропадёт, если других камней нет.${elf(q.by) ? ` ${q.bn}: настроение −4 на 6 месяцев.` : ''}`, 'Убрать', () => { if (O().st.includes(q)) unstone(q); C.repaint(); }); return; }
    }
  };
}
