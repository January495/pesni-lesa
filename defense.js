/* Песни леса: живые стены, калитки, мосты и половодье.
   G.wall = { клетка: { s: отрезок, sp: порода, st: 'grow' | 'gap' | 'done', p: песня, hp, mh, gate, tg: станет калиткой, br: мост, v: мост вдоль оси y, sc: шрам } }, G.wsegs = [{ id, k, fix, lo: мост всегда опущен, up: поднят на 0..1, wt: сколько ждёт, пока с него сойдут }]
   Реку везде переходят вброд, поэтому поднятый мост не запирает рощу: клетка снова становится бродом (WK 5), чужие и свои идут по воде. */
{
  const MH = { oak: 300, birch: 160, apple: 200 }, WK8 = 8, GATE = 12, GAP = 4, BR = 4, LEN = 12, EDGE = 4;
  /* удар по дереву в секунду игры и время, за которое гоблин перелезает стену */
  const CHOP = { lumber: 11.2, goblin: 3, bow: 3, torch: 3, xbow: 6, orc: 10.6, troll: 36, saw: 64, demon: 60 }, CLIMB = 3.2;
  const light = u => u.k === 'goblin' || u.k === 'bow' || u.k === 'torch';
  const D4 = dirs(4), D8 = dirs(8), X = i => i % N, Y = i => i / N | 0;
  let WL = [], SEG = new Map(), gates = [];
  const sq = grid(Int32Array);
  const mhOf = w => (MH[w.sp] || 200) * (w.gate ? .5 : 1) * (w.sc ? .8 : 1);

  /* ---------- Массивы для поиска пути ---------- */
  function sync() {
    const was = WN; WN = 0; WK.fill(0); WH.fill(0); WL = []; gates = [];
    FL = month() === 2;
    const UP = new Set((G.wsegs || []).filter(s => s.up > 0).map(s => s.id));
    if (G.wall) for (const k in G.wall) { const i = +k, w = G.wall[k]; WL.push([i, w]); if (w.st !== 'done') WK[i] = 1; else if (w.br) WK[i] = UP.has(w.s) ? 5 : 4; else { WK[i] = w.gate ? 3 : 2; WH[i] = Math.max(1, w.hp); WN++; if (w.gate && !w.hs) gates.push(i); } }
    if (MODS.mech) MODS.mech.walls();
    if (WN || was) { WV++; regions(); } else RG.fill(0);
    WL.sort((a, b) => a[0] - b[0]); segs();
  }
  /* области: 0 снаружи, дальше по номеру на каждое замкнутое место, -1 сама стена */
  function regions() {
    RG.fill(-2); for (let i = 0; i < N * N; i++) if (G.gr[i] >= 3) RG[i] = 0; else if (WH[i]) RG[i] = -1;
    const flow = (s, id) => { let n = 0; if (RG[s] !== -2) return; RG[s] = id; sq[n++] = s; while (n) { const c = sq[--n], x = X(c); if (x < N - 1 && RG[c + 1] === -2) { RG[c + 1] = id; sq[n++] = c + 1; } if (x && RG[c - 1] === -2) { RG[c - 1] = id; sq[n++] = c - 1; } if (c + N < N * N && RG[c + N] === -2) { RG[c + N] = id; sq[n++] = c + N; } if (c >= N && RG[c - N] === -2) { RG[c - N] = id; sq[n++] = c - N; } } };
    for (let q = 0; q < N; q++) { flow(q, 0); flow(q + N * (N - 1), 0); flow(q * N, 0); flow(q * N + N - 1, 0); }
    let id = 0; for (let i = 0; i < N * N; i++) if (RG[i] === -2) flow(i, ++id);
  }
  const closed = i => i >= 0 && i < N * N && WH[i] > 0 && !(G.wall[i] || { hs: 1 }).hs; // дом не крепость: укрытия не даёт
  const hugs = i => D4.filter(d => closed(i + d)).length;
  /* можно ли уже петь этой клетке и сколько работы */
  const need = w => w.br ? BR : w.tg || w.gate ? GATE : w.st === 'gap' ? GAP : WK8;
  const ready = (i, w) => { if (w.st === 'done') return !!w.tg; if (w.br) return true; if (w.st === 'gap') return true; const t = G.tree[i]; return !!t && !t.o && !t.f && t.g >= 1; };
  function segs() {
    SEG = new Map(); if (!G.wsegs) return; for (const s of G.wsegs) SEG.set(s.id, { s, all: [], ready: [], hurt: [], done: 0, hp: 0, mh: 0 });
    for (const q of WL) { const [i, w] = q, g = SEG.get(w.s); if (!g) continue; g.all.push(q); if (ready(i, w)) g.ready.push(q); if (w.st === 'done') { g.done++; g.hp += w.hp; g.mh += w.mh; if (w.hp < w.mh - .5) g.hurt.push(q); } }
    for (const g of SEG.values()) if (g.s.fix && !g.hurt.length) g.s.fix = 0;
  }
  const busy = g => g.ready.length || g.s.fix && g.hurt.length;

  /* ---------- Подъёмный мост ---------- */
  const LIFT = 5, WAIT = 10; // секунды: подъём и сколько ждать тех, кто ещё на мосту
  const decks = () => { const o = []; for (const g of SEG.values()) if (g.s.k === 'bridge' && g.all.length && g.done === g.all.length) o.push(g); return o; };
  const lift = dt => {
    for (const g of decks()) {
      const s = g.s, up = s.up || 0, want = MODS.mech.up(s); if (want ? up >= 1 : !up) { if (s.wt && !want) delete s.wt; continue; }
      if (want && !up) {
        const C = new Set(g.all.map(q => q[0])), on = u => u.y < N && C.has((u.y | 0) * N + (u.x | 0)), l = G.elves.filter(on);
        if ((l.length || G.animals.some(a => a.tame && on(a)) || (G.kids || []).some(on)) && (s.wt = (s.wt || 0) + dt) < WAIT) { for (const e of l) if (!e.down && !e.mv && !(e.job && ['fight', 'attack', 'rescue', 'dstep'].includes(e.job.k))) { e.job = { k: 'dstep', i: bankOf(g, e), T: 0 }; e.jt = 0; e.zz = 0; e.pd = -1; } continue; }
        delete s.wt; s.up = 1e-6; sync(); cry('lift', MD[g.all[0][0]] ? 'Мост поднимается. Чужим придётся плыть.' : 'Мост поднимается. Чужим идти бродом.', 'good', g.all[g.all.length >> 1][0]);
      }
      s.up = Math.max(0, Math.min(1, (s.up || 0) + (want ? dt : -dt) / LIFT)); if (!s.up) { delete s.up; sync(); }
    }
  };
  /* ближний берег моста */
  const bankOf = (g, e) => { const c = g.all.map(q => q[0]).sort((a, b) => a - b), d = g.all[0][1].v ? N : 1, a = c[0] - d, b = c[c.length - 1] + d, r = i => Math.hypot(X(i) + .5 - e.x, Y(i) + .5 - e.y); return r(a) <= r(b) && pass(X(a), Y(a)) || !pass(X(b), Y(b)) ? a : b; };

  /* ---------- Враг у стены ---------- */
  const team = (u, r) => { let n = 1; for (const f of G.foes) if (f !== u && n < 3 && Math.abs(f.x - u.x) < r && Math.abs(f.y - u.y) < r && !f.flee === !u.flee) n++; return n; };
  const pair = u => G.foes.some(f => f !== u && light(f) && hyp(f, u) < 9);
  const climbT = u => { if (!light(u)) return 1e6; const p = pair(u); return CLIMB * (p && !u.loot ? 1 : 2); }; // вдвоём подсаживают друг друга
  /* цена стены в клетках пути: прочность / урон × скорость, у гоблинов ещё и время лазания */
  function cost(u) { const sp = u.sp * (u.slow || 1), c = climbT(u) * sp; return { k: sp / ((CHOP[u.k] || 5) * team(u, 5)), c, g: u.flee || u.loot ? Math.min(c, CLIMB * sp) : c }; }
  const archer = i => G.elves.some(e => !e.down && Math.abs(e.x - X(i) - .5) < 2.2 && Math.abs(e.y - Y(i) - .5) < 2.2);
  const thorny = i => D8.some(d => { const o = occ[i + d], b = o && byId(G.blds, o); return b && b.k === 'hedge' && b.st === 'done'; });
  const cry = (k, t, c, i) => { G.wcry ??= {}; if (G.wcry[k] > G.t) return; G.wcry[k] = G.t + 30; say(t, c, X(i) + .5, Y(i) + .5); };
  /* враг упёрся в клетку n: true, если теперь может войти */
  function siege(u, n, dt) {
    const w = G.wall[n]; if (!w && WH[n]) return MODS.mech.siege(u, n, dt); if (!w || !WH[n]) return true;
    if (u.on === n && G.t - u.ot < 4) return true;
    if (u.wi !== n) { u.wi = n; u.cp = 0; } u.wt = G.t; u.mv = 0; u.fl = X(n) + .5 < u.x ? 1 : 0;
    const out = u.flee || u.loot, inside = RG[ix(u.x | 0, u.y | 0)] > 0;
    let ct = climbT(u); if (ct < 1e6) ct = ct * (archer(n) ? 2 : 1) + (thorny(n) ? CLIMB : 0); if (w.hs) ct /= 2; if (w.gate && out && inside) ct = Math.min(ct, CLIMB);
    const crew = G.foes.filter(f => f.wi === n && G.t - f.wt < .5), d = CHOP[u.k] || 5;
    if (ct <= WH[n] / (d * Math.min(3, crew.length)) || u.cp > 0 && ct < 1e6) {
      u.cp += dt; if (light(u) && !out) cry('climb', 'Гоблины лезут через стену.', 'alert', n);
      if (u.cp < ct) return false; u.cp = 0; u.on = n; u.ot = G.t; return true;
    }
    if (crew.indexOf(u) > 2) return false; // у одной клетки помещаются трое
    cry('chop', w.gate ? 'Враг ломает калитку.' : 'Враг рубит живую стену.', 'alert', n);
    w.hp -= d * dt * MODS.runef.chop(u); if (w.hs) G.st.hew = 1; WH[n] = Math.max(1, w.hp); if (u.cd <= 0) { u.cd = 1.2; u.sw = .3; FX.push({ k: 'hit', x: X(n) + .5, y: Y(n) + .5 }); }
    if (w.hp <= 0) { w.hp = 0; w.st = 'gap'; w.p = 0; w.tg = 0; FX.push({ k: 'fall', x: X(n) + .5, y: Y(n) + .5, s: w.sp }); sync(); if (w.hs) { MODS.room.broke(n, w); return false; } say(w.gate ? 'Враг выломал калитку.' : 'В стене пролом.', 'bad', X(n) + .5, Y(n) + .5); }
    return false;
  }

  /* ---------- Постановка ---------- */
  function bad(i) {
    const x = X(i), y = Y(i), t = G.tree[i]; if (x < EDGE || y < EDGE || x >= N - EDGE || y >= N - EDGE) return 'Слишком близко к опушке';
    if (G.gr[i] >= 2) return G.gr[i] === 4 ? 'Здесь камень' : 'В воде стена не растёт'; if (occ[i]) return 'Место занято'; if (DV[i]) return DEC_NO; if (G.crop[i]) return 'Здесь грядка'; if (t && t.anc) return 'Это именное древо, в стену оно не пойдёт'; if (t && t.gd) return 'Здесь спит страж'; if (t && t.wv) return memNo(t); if (t && t.mem) return `Это Древо памяти: ${t.mem}. Его не трогают`; if (t && (t.br || t.or)) return 'Дерево занято: растит вещь или руду'; return '';
  }
  /* отрезок всегда прямой, вдоль большей стороны */
  function line(a, b) { const dx = X(b) - X(a), dy = Y(b) - Y(a), h = Math.abs(dx) >= Math.abs(dy), n = Math.min(LEN - 1, Math.max(Math.abs(dx), Math.abs(dy))), d = h ? Math.sign(dx) : N * Math.sign(dy), o = []; for (let q = 0; q <= n; q++) o.push(a + d * q); return o; }
  const newSeg = k => { const s = { id: G.nid++, k, fix: 0 }; G.wsegs.push(s); return s; };
  function wall(cs, sp, gate) {
    const l = cs.filter(i => !bad(i) && !WK[i]); if (!l.length) return 0; const s = newSeg('wall');
    for (const i of l) { const t = G.tree[i]; if (!t) G.tree[i] = { s: sp, g: 0, hp: 1, o: 1 }; else if (t.o) t.s = sp; G.wall[i] = { s: s.id, sp: G.tree[i].s, st: 'grow', p: 0, hp: 0, mh: 0, gate: gate ? 1 : 0 }; }
    reocc(); return l.length;
  }
  function gate(i, sp) { const w = G.wall[i]; if (w && w.br) return 'Это мост'; if (w && w.hs) return 'Это стена дома'; if (w) { if (w.gate || w.tg) return 'Здесь уже калитка'; if (w.st === 'done') w.tg = 1; else w.gate = 1; w.p = 0; segs(); return ''; } const b = bad(i); if (b) return b; wall([i], sp, 1); return ''; }
  /* мост: кратчайший прямой переход через мель, оба конца на суше */
  function span(i) {
    if (G.gr[i] !== 2) return { bad: 'Коснитесь брода: светлой мелкой воды' }; if (WK[i]) return { bad: 'Здесь уже есть мост' }; let best = null, mc = 0;
    for (const d of [1, N]) { let a = i, b = i, n = 1; while (n < 9 && G.gr[a - d] === 2) { a -= d; n++; } while (n < 9 && G.gr[b + d] === 2) { b += d; n++; } if (n > 6 || !(G.gr[a - d] < 2) || !(G.gr[b + d] < 2) || d === 1 && (Y(a - 1) !== Y(i) || Y(b + 1) !== Y(i))) continue; if (!best || n < best.cs.length) { const cs = []; for (let q = a; q <= b; q += d) cs.push(q); if (cs.some(q => MODS.mech.at(q))) mc = 1; else if (!cs.some(q => WK[q])) best = { cs, v: d === N ? 1 : 0 }; } }
    return best || { bad: mc ? 'Здесь механизм' : 'Здесь слишком широко. Мост держит до 6 клеток, и оба берега должны быть сушей' };
  }
  function bridge(i) { const q = span(i); if (q.bad) return q.bad; const s = newSeg('bridge'); for (const c of q.cs) G.wall[c] = { s: s.id, sp: 'oak', st: 'grow', p: 0, hp: 0, mh: 0, br: 1, v: q.v }; reocc(); return ''; }
  function remove(id) {
    if (G.foes.length) return 'Сначала прогоните чужаков';
    for (const k in G.wall) { const w = G.wall[k], t = G.tree[k]; if (w.s !== id) continue; if (!w.br) { if (w.st === 'done') G.tree[k] = { s: w.sp, g: 1.05, hp: 1 }; else if (t && t.o) G.tree[k] = null; } delete G.wall[k]; }
    G.wsegs = G.wsegs.filter(s => s.id !== id); for (const e of G.elves) if (e.job && (e.job.k === 'dwall' || e.job.k === 'dpost')) e.job = null; reocc(); return '';
  }
  /* когда допоют: рост, семена и песня двумя лучшими голосами */
  function eta(cs, sp) {
    const l = cs.filter(i => !bad(i) && !WK[i]); let m = 0, seeds = 0; for (const i of l) { const t = G.tree[i]; if (!t || t.o) seeds++; let g = t && !t.o ? t.g : 0, q = 0; const s = t && !t.o ? t.s : sp; while (g < 1 && q < 60) { g += (G.lv.grow > 0 ? 1.5 : 1) * [1.4, 1.2, .9, .5][Math.floor((G.t / DAY + q) / SEASON_DAYS) % 4] * DAY / SPECIES[s].grow; q++; } m = Math.max(m, q); }
    const wait = Math.max(0, seeds - G.seeds) / Math.max(.5, Math.sqrt(G.nt) * .0006 * DAY), v = G.elves.filter(e => e.pr.sing > 0).map(voice).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) || 1;
    m += wait + l.length * WK8 * UNIT / v / (62 * PACE); return { n: l.length, seeds, skip: cs.filter(i => bad(i)), y: dateOf(G.t + m * DAY).y, m };
  }

  /* ---------- Труд ---------- */
  /* где встать у клетки: на суше, лучше внутри кольца, ближе к Сердцу */
  function spotAt(i, e) { let b = null, bv = 1e9; for (const d of D8) { const c = i + d, x = X(c), y = Y(c); if (Math.abs(x - X(i)) > 1 || !pass(x, y) || WK[c] === 3) continue; const v = Math.hypot(x - N / 2, y - N / 2) * .4 + (RG[c] > 0 ? -9 : 0) + (G.gr[c] === 2 && WK[c] !== 4 ? 6 : 0) + (Math.abs(d) === 1 || Math.abs(d) === N ? 0 : 1.5) + (e ? Math.hypot(x - e.x, y - e.y) * .02 : 0); if (v < bv) { bv = v; b = { x: x + .5, y: y + .5 }; } } return b; }
  const aimOf = g => { if (g.ready.length) return g.ready.reduce((a, b) => (b[1].p || 0) > (a[1].p || 0) ? b : a); return g.s.fix && g.hurt.length ? g.hurt.reduce((a, b) => b[1].hp / b[1].mh < a[1].hp / a[1].mh ? b : a) : null; };
  function finish(i, w) {
    w.p = 0; if (w.br) { w.st = 'done'; w.hp = w.mh = 100; } else { if (w.st === 'gap') w.sc = 1; if (w.tg) { w.tg = 0; w.gate = 1; } w.st = 'done'; w.hp = w.mh = mhOf(w); G.tree[i] = null; }
    G.st.wall = (G.st.wall || 0) + 1; FX.push({ k: 'bloom', x: X(i) + .5, y: Y(i) + .5, r: 1 }); const old = RG[ix(N / 2, N / 2)]; sync(); const g = SEG.get(w.s), h = RG[ix(N / 2, N / 2)];
    if (g && g.done === g.all.length && !g.ready.length) say(w.br ? 'Мост готов. По нему можно ходить и в половодье.' : g.all.length > 1 ? `Стена готова: ${g.all.length} ${pl(g.all.length, 'ствол', 'ствола', 'стволов')}.` : w.gate ? 'Калитка готова. Свои проходят, чужим придётся ломать.' : 'Стена срослась.', 'good', X(i) + .5, Y(i) + .5);
    if (!w.br && h > 0 && !(old > 0)) { if (!G.wring) { G.wring = 1; G.fame = Math.min(100, G.fame + 5); } say(gates.length ? 'Стена замкнулась кольцом. Роща защищена со всех сторон.' : 'Стена замкнулась без калитки. Эльфы будут долго пролезать сквозь ветви.', gates.length ? 'good' : 'warn', X(i) + .5, Y(i) + .5); }
  }
  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  function runWall(e, j, dt, fin) {
    const g = SEG.get(j.s), q = g && aimOf(g); j.t = (j.t || 0) + dt; if (!q || j.t > 45) { fin(); return true; }
    const [i, w] = q, p = spotAt(i, e); if (!p) { g.s.no = G.t + DAY; fin(); return true; }
    if (!go(e, p.x, p.y, dt, .5)) return true; e.mv = 0;
    if (Math.hypot(e.x - p.x, e.y - p.y) > 2.2) { g.s.no = G.t + DAY; if (e.ord && e.ord.k === 'dwall') e.ord = null; fin(); return true; }
    e.singing = 1; e.fl = X(i) + .5 < e.x ? 1 : 0; learnSk(e, 'sing', dt);
    const v = voice(e) * dt * MODS.tune.air() * MODS.tune.near(e) * (G.lv.grow > 2 ? 1.3 : 1);
    if (ready(i, w)) { w.p = (w.p || 0) + v * (w.sp === 'birch' ? 1.25 : 1) / (need(w) * UNIT); if (w.p >= 1) finish(i, w); }
    else { w.hp = Math.min(w.mh, w.hp + v * 1.7); WH[i] = w.hp; if (w.hp >= w.mh - .5) segs(); }
    return true;
  }
  function runPost(e, j, dt, fin) {
    const o = e.ord, end = () => { e.ord = null; fin(); return true; }; if (!o || o.k !== 'dpost' || !G.wall[o.i]) return end();
    if (G.foes.length) o.f = 1; else if (o.f || G.t > o.u) return end(); if (e.hp < 30) return end();
    let f = null, d = 9; const sh = hasT(e, 'sharp') ? 1.5 : 0, F = fog(); for (const q of G.foes) if (mayHit(q)) { const l = hyp(q, e); if (l < d && l < (F && !MODS.street.lit(q) ? 4 : 6.5) + sh) { d = l; f = q; } }
    if (f && e.cd <= 0) { e.mv = 0; e.fl = f.x < e.x ? 1 : 0; struck(e, f, hitDmg(e, f)); }
    const p = spotAt(o.i); if (p && !(f && d < 1.6)) { if (go(e, p.x, p.y, dt, .4)) e.mv = 0; } else e.mv = 0; return true;
  }
  const atWall = e => { const i = ix(e.x | 0, e.y | 0); return WN > 0 && (closed(i) || D8.some(d => closed(i + d))); };
  /* поставить стрелков вдоль отрезка */
  function post(id) {
    const g = SEG.get(id); if (!g) return 'Стены уже нет'; const l = g.all.filter(q => q[1].st === 'done' && !q[1].gate); if (!l.length) return 'Стена ещё не готова';
    const es = G.elves.filter(e => !deaf(e) && e.pr.guard > 0 && e.hp > 40).sort((a, b) => b.sk.guard - a.sk.guard).slice(0, Math.min(6, l.length)); if (!es.length) return 'Некому стоять: важность «Дозор» у всех 0';
    es.forEach((e, n) => give(e, { k: 'dpost', i: l[Math.floor((n + .5) * l.length / es.length)][0], u: G.t + DAY })); return '';
  }

  MODS.defense = {
    cost, siege, sync, CHOP, arr: { WK, WH, RG }, t: { lift, decks }, api: { wall, gate, bridge, span, remove, line, eta, post, seg: id => SEG.get(id), bad },
    init(g) { g.wall ??= {}; g.wsegs ??= []; },
    step(dt) { if (SEG.size) lift(dt); },
    slow(dt) {
      const f = month() === 2; if (f !== FL) { FL = f; WV++; } if (!WL.length) return;
      const h = G.foes.length ? 0 : [3, 3, 1.5, 0][season()] / (DAY / MONTH_DAYS) * dt; let ch = 0;
      for (const [i, w] of WL) {
        if (w.st === 'done') { if (h && !w.br && w.hp < w.mh) { w.hp = Math.min(w.mh, w.hp + h); WH[i] = w.hp; } continue; }
        if (w.br || w.hs || G.foes.length) continue;
        if (w.st === 'gap' && hugs(i) < 2) { w.st = 'grow'; ch = 1; } // широкой дыре нужны новые стволы
        if (w.st === 'grow') { const t = G.tree[i]; if (!t) { G.tree[i] = { s: w.sp, g: 0, hp: 1, o: 1 }; w.p = 0; } else w.sp = t.s; }
      }
      segs();
    },
    month(m) { if (m === 2) (year() < 3 ? say : jot)(`Половодье на месяц. Вброд реку почти не перейти.${Object.values(G.wall).some(w => w.br && w.st === 'done') ? ' По мосту можно.' : ''}`, ...(year() < 3 ? ['warn'] : [])); },
    work(e, w) {
      if (w !== 'sing' || !SEG.size || G.foes.length) return null; let b = null, bd = 1e9;
      for (const g of SEG.values()) { if (!busy(g) || g.s.no > G.t) continue; if (G.elves.filter(q => q !== e && q.job && q.job.k === 'dwall' && q.job.s === g.s.id).length >= (e.pr.sing > 2 ? 8 : 3)) continue; const i = aimOf(g)[0], d = Math.hypot(X(i) - e.x, Y(i) - e.y); if (d < bd) { bd = d; b = g; } }
      return b && { k: 'dwall', s: b.s.id };
    },
    command(e, t) {
      const w = t.i != null && G.wall[t.i]; if (!w) return null; const g = SEG.get(w.s); if (!g) return null;
      if (!G.foes.length && g.hurt.length && !g.ready.length) g.s.fix = 1;
      if (!G.foes.length && busy(g)) { g.s.no = 0; give(e, { k: 'dwall', s: w.s }); return 'ok'; }
      if (w.br || w.st !== 'done') return null; give(e, { k: 'dpost', i: t.i, u: G.t + DAY }); return 'ok';
    },
    obey(e, o) {
      if (o.k === 'dwall') { const g = SEG.get(o.s); return g && busy(g) && !(g.s.no > G.t) ? { k: 'dwall', s: o.s } : null; }
      if (o.k === 'dpost') return G.wall[o.i] && (G.foes.length || !o.f && G.t < o.u) ? { k: 'dpost' } : null; return null;
    },
    run(e, j, dt, a) { if (j.k === 'dstep') { j.T += dt; if (go(e, X(j.i) + .5, Y(j.i) + .5, dt, .3) || j.T > 8) a.fin(); return true; } return j.k === 'dwall' ? runWall(e, j, dt, a.fin) : j.k === 'dpost' ? runPost(e, j, dt, a.fin) : false; },
    dmg(e, f) { return f && atWall(e) && RG[ix(e.x | 0, e.y | 0)] !== RG[ix(f.x | 0, f.y | 0)] ? .1 : 0; },
    armor(e) { return atWall(e) && !G.foes.some(f => hyp(f, e) < 1.6) ? 99 : 0; }, // стрелок за стеной получает половину урона, это предел любой защиты
    jobn: { dstep: 'сходит с моста', dwall: 'поёт стене', dpost: 'стоит у стены' },

    /* ---------- Рисунок ---------- */
    drawUnder(c, V) {
      if (FL) { c.fillStyle = `rgba(38,84,150,${.34 + .05 * Math.sin(V.time * 1.7)})`; for (let y = Math.max(0, V.y0 | 0); y <= Math.min(N - 1, V.y1); y++) for (let x = Math.max(0, V.x0 | 0); x <= Math.min(N - 1, V.x1); x++) if (G.gr[ix(x, y)] === 2) c.fillRect(x * T, y * T, T, T); }
      for (const [i, w] of WL) {
        if (w.hs) continue; const x = X(i), y = Y(i); if (x < V.x0 - 1 || x > V.x1 + 1 || y < V.y0 - 1 || y > V.y1 + 1) continue;
        if (w.br && (SEG.get(w.s) || { s: {} }).s.up > 0) continue;
        if (w.br) { const p = bridgeSpr(w.sp, w.v); c.globalAlpha = w.st === 'done' ? 1 : .3 + .6 * (w.p || 0); c.drawImage(p, x * T - p.px, y * T - p.py, p.w, p.h); c.globalAlpha = 1; }
        else if (w.st !== 'done') { c.fillStyle = w.st === 'gap' ? 'rgba(255,91,77,.25)' : ready(i, w) ? 'rgba(255,224,138,.3)' : 'rgba(251,241,228,.2)'; c.strokeStyle = w.st === 'gap' ? '#ff8d7f' : ready(i, w) ? '#ffe08a' : '#fbf1e4'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(x * T + 2, y * T + 2, T - 4, T - 4, 9); c.fill(); c.stroke(); }
      }
    },
    drawL(c, V) {
      /* поднятый мост: две половины встают у берегов */
      for (const g of decks()) if (g.s.up > 0) {
        const l = g.all.map(q => q[0]).sort((a, b) => a - b), n = l.length, h = Math.ceil(n / 2), v = g.all[0][1].v, sp = bridgeSpr(g.all[0][1].sp, v), a = g.s.up * g.s.up * (3 - 2 * g.s.up) * 1.2, x0 = X(l[0]), y0 = Y(l[0]); if (x0 > V.x1 + 1 || x0 + n < V.x0 - 1 || y0 > V.y1 + 3 || y0 + n < V.y0 - 1) continue;
        for (const [m, sg] of [[h, 1], [n - h, -1]]) if (m) V.L.push([v ? sg > 0 ? y0 : y0 + n - .1 : y0 + .8, () => {
          c.save(); if (v) { c.translate(x0 * T, (sg > 0 ? y0 : y0 + n) * T); c.transform(1, 0, 0, sg > 0 ? Math.cos(a) - .75 * Math.sin(a) : 1 - .75 * a / 1.2, 0, 0); } else { c.translate((sg > 0 ? x0 : x0 + n) * T, y0 * T); c.transform(Math.cos(a), -sg * Math.sin(a), 0, 1, 0, 0); }
          for (let k = 0; k < m; k++) { const d = sg > 0 ? k : -k - 1; c.drawImage(sp, (v ? 0 : d) * T - sp.px, (v ? d : 0) * T - sp.py, sp.w, sp.h); } c.restore();
        }]);
      }
      const on = i => { const w = G.wall[i]; return w && w.st === 'done' && !w.br; };
      for (const [i, w] of WL) {
        if (w.br || w.hs || w.st !== 'done' && !(w.p > 0)) continue; const x = X(i), y = Y(i); if (x < V.x0 - 1 || x > V.x1 + 1 || y < V.y0 - 1 || y > V.y1 + 2) continue;
        const m = (on(i - N) ? 1 : 0) | (on(i + 1) ? 2 : 0) | (on(i + N) ? 4 : 0) | (on(i - 1) ? 8 : 0);
        V.L.push([y + .9, () => {
          let p; if (w.gate) { const open = w.st === 'done' && !G.foes.some(f => Math.hypot(f.x - x - .5, f.y - y - .5) < 2.5) && (G.elves.some(e => Math.hypot(e.x - x - .5, e.y - y - .5) < 1.5) || G.animals.some(a => a.tame && Math.hypot(a.x - x - .5, a.y - y - .5) < 1.3)); p = gateSpr(w.sp, open, (m & 5) && !(m & 10), V.s); } else p = wallSpr(w.sp, m, V.s);
          c.globalAlpha = w.st === 'done' ? 1 : .25 + .65 * w.p; c.drawImage(p, x * T - p.px, y * T - p.py, p.w, p.h); c.globalAlpha = 1;
        }]);
      }
    },
    drawOver(c, V) {
      for (const [i, w] of WL) { if (w.br || w.st !== 'done' || w.hp > w.mh * .98) continue; const x = X(i), y = Y(i); if (x < V.x0 - 1 || x > V.x1 + 1 || y < V.y0 - 1 || y > V.y1 + 1) continue; const k = Math.max(0, w.hp / w.mh); c.fillStyle = 'rgba(40,18,36,.75)'; c.beginPath(); c.roundRect(x * T + 4, y * T - 20, 24, 5, 2.5); c.fill(); c.fillStyle = k > .5 ? '#cdf0a0' : k > .25 ? '#ffe08a' : '#ff7a6a'; c.beginPath(); c.roundRect(x * T + 5, y * T - 19, 22 * k, 3, 1.5); c.fill(); }
    },
    ui: {
      thumb: v => thumb(v),
      build() {
        const card = (v, n, d, m) => `<button class="card" data-m="defense" data-a="put" data-v="${v}"><img src="${thumb(v)}" alt=""><h3>${n}</h3><small>${d}</small><span class="m">${m}</span></button>`;
        return (has(['guard', 1]) ? card('wall', 'Живая стена', `Стволы преграждают врагу путь.\nПрочность дуба: ${MH.oak}.\nПрочность берёзы: ${MH.birch}.\nДлина отрезка: до ${LEN} клеток.`, 'Цена: 1 семя на ствол') + card('gate', 'Калитка', 'Свои проходят, чужие ломают.\nПрочность: вдвое меньше стены.\nМожно поставить прямо в стену.', 'Цена: 1 семя') : '') + (has(['guard', 2]) ? card('bridge', 'Мост', 'Корни ложатся поперёк брода.\nДлина: до 6 клеток.\nВо 2-м месяце, в половодье, выручает.\nПо тревоге поднимается сам: чужие идут бродом.', 'Семена не нужны') : '');
      },
      act(a, v, X2) {
        const s = X2.sel, w = s && s.t === 'wall' && G.wall[s.i];
        if (a === 'put') { X2.startPut({ m: 'mod', mod: 'defense', what: v, v: 'oak', a: null, b: null }); return; } if (!w) return;
        if (a === 'fix') { const g = SEG.get(w.s); g.s.fix = g.s.fix ? 0 : 1; g.s.no = 0; return; }
        if (a === 'auto') { const q = SEG.get(w.s); if (q) { if (+v) delete q.s.lo; else q.s.lo = 1; } return; }
        if (a === 'post') { const r = post(w.s); if (!r) X2.toast('Дозорные идут к стене', 'good'); return r; }
        if (a === 'gate') return gate(s.i, w.sp);
        if (a === 'del') X2.sure(w.br ? 'Убрать мост' : 'Отпустить отрезок', w.br ? 'Мост исчезнет.' : 'Готовые стволы снова станут деревьями. Незасаженные клетки освободятся.', 'Отпустить', () => { const r = remove(w.s); if (r) X2.toast(r, 'bad'); else X2.open(''); });
      },
      hit(p) {
        if (!WL.length) return null; for (const l of [G.elves, G.foes, G.animals]) for (const u of l) if (Math.hypot(u.x - p.x, u.y - .5 - p.y) < .6) return null;
        const x = p.x | 0, y = p.y | 0; if (!inb(x, y)) return null; const i = ix(x, y); if (G.wall[i]) return G.wall[i].hs ? { t: 'bld', id: G.wall[i].hs } : { t: 'wall', i }; if (!occ[i] && !G.crop[i] && !G.tree[i] && p.y - y > .55 && WH[i + N] > 0 && !(G.wall[i + N] || {}).hs) return { t: 'wall', i: i + N }; return null;
      },
      sel(s) {
        if (s.t !== 'wall') return null; const w = G.wall[s.i], g = w && SEG.get(w.s); if (!g) return null; const B = (a, t, k) => `<button ${k ? `class="${k}"` : ''} data-m="defense" data-a="${a}">${t}</button>`, n = g.all.length, dn = g.done;
        const bars = (t, v, m, c) => `<div class="bar"><span>${t}</span><div><i style="width:${Math.max(0, Math.min(100, v / (m || 1) * 100))}%;background:${c}"></i></div><b>${Math.round(v)}</b></div>`;
        const song = g.ready.length ? aimOf(g)[1].p || 0 : 0, on = G.elves.filter(e => e.job && e.job.k === 'dwall' && e.job.s === w.s).length, who = on ? ` Поют: ${on}.` : ' Никто не поёт: нужен эльф с пением выше нуля или ваш приказ.';
        if (w.br) return ['Мост', dn === n ? deckHtml(g.s) + MODS.mech.ui.bridge(g.s) + `<div class="row">${B('del', 'Убрать мост')}</div>` : `<p>Готово клеток: ${dn} из ${n}.${who}</p>${bars('Песня', song * 100, 100, '#ffe08a')}<div class="row">${B('del', 'Отменить')}</div>`];
        const tr = g.all.filter(q => q[1].st === 'grow' && !ready(...q)), wait = tr.filter(([i]) => !G.tree[i] || G.tree[i].o).length, grow = tr.length - wait;
        let h = `<p>${w.gate ? 'Свои и ручные звери проходят.\nЧужим придётся ломать.' : w.tg ? 'Этот ствол станет калиткой, когда песню закончат.' : 'Чужие рубят стену, гоблины лезут через неё.\nУрон эльфа у стены: +10%.\nУрон по эльфу за стеной: −50%.\nДоспех при этом защиту не добавляет.'}${w.sc ? '\nШрам от пролома: прочность −20%.' : ''}</p>`;
        if (w.st === 'done') h += bars('Этот ствол', w.hp, w.mh, '#ff9d8f'); if (dn && n > 1) h += bars('Отрезок', g.hp, g.mh, '#ff9d8f');
        if (dn < n) h += `<p>Готово ${dn} из ${n}.${grow ? ` Растёт: ${grow}.` : ''}${wait ? ` Ждёт посадки: ${wait}${G.seeds < 1 ? ', нет семян' : ''}.` : ''}${g.ready.length ? who : ''}</p>`; if (g.ready.length) h += bars('Песня', song * 100, 100, '#ffe08a');
        h += '<div class="row wrap">'; if (dn) h += B('post', 'Дозор к стене', 'go'); if (g.hurt.length) h += B('fix', g.s.fix ? 'Не чинить' : 'Починить песней', g.s.fix ? '' : 'go'); if (!w.gate && !w.tg) h += B('gate', 'Сделать калиткой'); h += B('del', dn ? 'Отпустить отрезок' : 'Отменить отрезок') + '</div>';
        return [w.gate ? 'Калитка' : `Живая стена, ${SPECIES[w.sp].n.toLowerCase()}`, h + (g.hurt.length ? '<small>Без песни стена чинится сама, но медленно. Зимой не чинится.</small>' : '')];
      },
      chips: p => p.what === 'bridge' ? [] : [['v', 'oak', 'Дуб'], ['v', 'birch', 'Берёза']],
      tap(p, q) { const i = ix(Math.max(0, Math.min(N - 1, q.x | 0)), Math.max(0, Math.min(N - 1, q.y | 0))); if (p.what !== 'wall') { p.a = i; return; } if (p.a == null) p.a = i; else if (i === p.a) p.a = p.b = null; else p.b = line(p.a, i).pop(); },
      putInfo(p) {
        if (p.what === 'bridge') { if (p.a == null) return { bad: 1, t: 'Мост. Коснитесь брода, где нужна переправа.', d: '' }; const s = span(p.a); return s.bad ? { bad: 1, t: 'Мост', d: s.bad + '.' } : { bad: '', t: `Вырастить мост в ${s.cs.length} ${pl(s.cs.length, 'клетку', 'клетки', 'клеток')}?`, d: 'Семена не нужны. Хватит одного певца.' }; }
        if (p.what === 'gate') { if (p.a == null) return { bad: 1, t: 'Калитка. Коснитесь стены или свободного места.', d: '' }; const w = G.wall[p.a], b = w ? w.gate || w.tg ? 'Здесь уже калитка' : w.br ? 'Это мост' : '' : bad(p.a); return { bad: b, t: 'Калитка', d: b ? b + '.' : w ? 'Этот ствол стены станет калиткой.' : `Цена: 1 семя, есть ${G.seeds | 0}. Затем калитку вырастят песней.` }; }
        if (p.a == null) return { bad: 1, t: 'Стена. Коснитесь, где она начнётся.', d: '' }; if (p.b == null) return { bad: 1, t: p.n ? 'Отрезок намечен. Стена продолжится от этого угла.' : 'Теперь коснитесь, где она закончится.', d: p.n ? 'Коснитесь следующего конца или нажмите «Готово».' : '' };
        const cs = line(p.a, p.b), q = eta(cs, p.v); if (!q.n) return { bad: 1, t: 'Здесь стене не встать', d: q.skip.length ? bad(q.skip[0]) + '.' : 'Стена здесь уже есть.' };
        const lack = Math.ceil(q.seeds - G.seeds), hole = q.skip.length; return { bad: '', t: `Вырастить стену в ${q.n} ${pl(q.n, 'клетку', 'клетки', 'клеток')}? Будет готова к ${q.y}-му году.`, d: `${q.seeds ? lack > 0 ? `Семян нужно ${q.seeds}, не хватает ${lack}: посадят, когда накопятся.` : `Семян нужно ${q.seeds}, их хватает.` : 'Деревья уже стоят, семена не нужны.'}${hole ? ` Пропустим клеток: ${hole}. ${bad(q.skip[0])}.` : ''}\nПрочность ствола: ${p.v === 'oak' ? MH.oak : MH.birch}. ${p.v === 'oak' ? 'Дуб растёт медленно.' : 'Берёза растёт быстро.'}` };
      },
      confirm(p, X2) {
        if (p.what === 'bridge') { const r = bridge(p.a); if (r) X2.toast(r, 'bad'); return !r; } if (p.what === 'gate') { const r = gate(p.a, p.v); if (r) X2.toast(r, 'bad'); return !r; }
        const n = wall(line(p.a, p.b), p.v); if (n) { X2.note(330, .4, .06); p.n = n; } p.a = p.b; p.b = null; return false;
      },
      putDraw(c, p, mark) {
        const cs = p.what === 'bridge' ? p.a == null ? [] : span(p.a).cs || [p.a] : p.a == null ? [] : p.b == null ? [p.a] : line(p.a, p.b), br = p.what === 'bridge';
        for (const i of cs) { const no = br ? !!span(i).bad : !WK[i] && bad(i); no ? mark(X(i), Y(i), 'rgba(255,91,77,.45)', '#ff5b4d') : mark(X(i), Y(i), 'rgba(255,224,138,.55)', '#ffe08a'); }
      }
    }
  };
  const wade = i => MD[i] && !iced() ? 'Через ров плывут, скорость: −90%.' : iced() ? 'Сейчас лёд: по нему идут, как по суше.' : FL ? 'Сейчас половодье, скорость в воде: −85%.' : 'Скорость в воде: −45%, в половодье −85%.';
  const deckHtml = s => {
    const st = s.up > 0 ? MODS.mech.up(s) ? s.up < 1 ? 'Поднимается.' : MD[SEG.get(s.id).all[0][0]] ? 'Поднят. Чужие и свои плывут.' : 'Поднят. Чужие и свои идут бродом.' : 'Опускается.' : s.wt ? 'Ждёт, пока с него сойдут.' : 'Опущен. По нему быстро идут и свои, и чужие.', b = (v, t, on) => `<button data-m="defense" data-a="auto" data-v="${v}" class="${on ? 'sel' : ''}">${t}</button>`;
    return `<p>${st}\n${wade(SEG.get(s.id).all[0][0])}${s.up > 0 ? '' : '\nПоловодье мосту не мешает.'}</p><div class="card flat"><h3>По тревоге</h3><div class="row">${b(1, 'Поднимать сам', !s.lo)}${b(0, 'Всегда опущен', s.lo)}</div><small>${s.lo ? 'Чужие пройдут по мосту, как по дороге.' : `Подъём: ${LIFT} секунд, эльфы сначала сойдут.\nЧужих мост не остановит, только заставит ${MD[SEG.get(s.id).all[0][0]] ? 'плыть' : 'идти бродом'}.\nС отбоем опустится сам.`}</small></div>`;
  };
  const TH = {};
  function thumb(k) {
    return TH[k] ||= (() => { const c = document.createElement('canvas'), z = c.getContext('2d'); c.width = 144; c.height = 168; z.scale(1.9, 1.9); z.translate(6, 48); const d = (p, x, y) => z.drawImage(p, x * T - p.px, y * T - p.py, p.w, p.h); if (k === 'wall') { d(wallSpr('oak', 2, 1), 0, 0); d(wallSpr('oak', 8, 1), 1, 0); } else if (k === 'gate') d(gateSpr('oak', 0, 0, 1), .5, 0); else { z.fillStyle = '#5b9fc4'; z.fillRect(-2, -10, 68, 44); d(bridgeSpr('oak', 0), 0, -.1); d(bridgeSpr('oak', 0), 1, -.1); } return c.toDataURL(); })();
  }
}
