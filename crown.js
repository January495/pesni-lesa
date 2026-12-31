/* Песни леса: крона, второй уровень рощи.
   Клетка кроны лежит над клеткой земли: номер i + NN, y от 64 до 127. У существа уровень виден по y.
   Помост это комната { k: 'room', lv: 1, fl: клетки кроны, ps: клетка витка, vt: дерево витка на земле, wl: 'r' перила | 'b' плетень, cr: { клетка: сколько трещит } }.
   CLV что можно пройти (1 пол, 2 виток), CPT переходы, CRN сколько готовых помостов. Всё это строится заново в build1(). */
{
  const X = i => i % N, Y = i => (i / N | 0) % N, D4 = dirs(4), RCH = { oak: 3, birch: 2, apple: 2 }, EDGE = 5, TOP = 10, BIG = 81, CRACK = 8, SELF = 10, VIT = 10, SHOT = 1.5;
  const list = () => G.blds.filter(b => b.k === 'room' && b.lv), base = b => b.lv * NN, dug = () => list().filter(b => b.lv === 2 && b.st === 'done'), live = () => list().filter(b => b.st === 'done'), grown = t => !!t && !t.o && t.g >= 1, far = (a, b) => Math.hypot(X(a) - X(b), Y(a) - Y(b));
  const near4 = i => D4.map(d => i + d).filter(j => (j / NN | 0) === (i / NN | 0) && Math.abs(X(j) - X(i)) < 2);
  const CP = grid(Int16Array, 2); let OPEN = [], ver = '', any = 0;

  /* ---------- Опоры ---------- */
  /* на сколько клеток держит эта клетка земли: живой ствол, ствол или колонна комнаты */
  const holds = i => { const t = G.tree[i], w = G.wall && G.wall[i]; return grown(t) ? t.g >= 2 ? 4 : RCH[t.s] : w && w.st === 'done' && (w.k === 't' || w.k === 'c') ? w.old ? 4 : RCH[w.sp] || 2 : 0; };
  const sups = i => { const o = [], x = X(i), y = Y(i); for (let b = -4; b < 5; b++) for (let a = -4; a < 5; a++) if (inb(x + a, y + b)) { const j = ix(x + a, y + b), r = holds(j); if (r && Math.hypot(a, b) <= r + .5) o.push(j); } return o; };
  /* есть ли хоть одна опора: проверку зовут дважды в секунду на каждую клетку, весь список ей не нужен */
  const sup1 = i => { const x = X(i), y = Y(i); for (let b = -4; b < 5; b++) for (let a = -4; a < 5; a++) if (inb(x + a, y + b)) { const r = holds(ix(x + a, y + b)); if (r && Math.hypot(a, b) <= r + .5) return true; } return false; };
  const stairNo = t => t.anc ? 'Именное древо' : t.mem ? 'Древо памяти' : t.br || t.or ? 'Дерево занято' : '';
  const canStair = i => grown(G.tree[i]) && !stairNo(G.tree[i]) && !occ[i] && !(G.wall && G.wall[i]);

  /* ---------- Проходимость ---------- */
  /* клетки, витки и связные куски кроны: кусок без витка закрыт */
  const spans = () => G.span || (G.span = []), onP = i => live().some(b => b.lv === 1 && (b.fl.includes(i) || b.ps.includes(i)));
  /* висячий мост { id, a, b: комнаты, e: крайние клетки помостов, c: клетки, p, st }: пропал край, пропал и мост */
  function build1() {
    CPT.clear(); CP.fill(0); OPEN = [0]; if (!any && !list().length) { CRN = 0; return; } any = 1; CLV.fill(0); const L = live(); CRN = L.length; if (G.span && G.span.length) G.span = G.span.filter(s => s.e.every(onP));
    for (const b of L) { for (const i of b.fl) CLV[i - NN] = 1; for (const i of b.ps) CLV[i - NN] = b.vt != null && b.vt + base(b) === i ? 2 : 1; if (b.vt != null && grown(G.tree[b.vt])) { G.tree[b.vt].vt = 1; CPT.set(b.vt, [...CPT.get(b.vt) || [], b.vt + base(b)]); CPT.set(b.vt + base(b), [b.vt]); } }
    for (const s of G.span || []) if (s.st === 'done') for (const i of s.c) CLV[i - NN] = 1;
    let n = 0; for (let s = 0; s < NN * 2; s++) if (CLV[s] && !CP[s]) { const q = [s]; CP[s] = ++n; OPEN[n] = 0; while (q.length) { const c = q.pop(); if (CPT.has(c + NN)) OPEN[n] = 1; for (const j of near4(c + NN)) if (CLV[j - NN] && !CP[j - NN]) { CP[j - NN] = n; q.push(j - NN); } } }
    const v = L.map(b => b.id + ':' + b.fl.length + ':' + b.vt).join() + '|' + (G.span || []).map(s => s.id + s.st).join(); if (v !== ver) { ver = v; WV++; }
  }
  const comp = i => i >= NN ? CP[i - NN] || -1 : 0, open1 = c => c === 0 || c > 0 && !!OPEN[c];
  /* есть ли дорога между клетками разных уровней; ходят только эльфы и воры, которые лезут за едой */
  function link(s, t, u) { const a = comp(s), b = comp(t); if (a < 0 || b < 0) return false; if (a === b) return true; return !(u && !u.sk && !u.clb) && open1(a) && open1(b); }
  /* можно ли пользоваться комнатой: есть дорога и свод норы не сыплется */
  const way = b => b.st === 'done' && b.fl.some(i => open1(comp(i))), ok = b => !b.lv || way(b) && !(b.lv === 2 && b.cr);
  /* каким клеткам помостов не хватит опоры, если эти деревья уйдут */
  const need = cs => { const S = new Set(cs), t = [...S].filter(holds); return t.length > 0 && list().some(b => [...b.fl, ...b.ps].some(i => t.some(j => far(i, j) < 5) && !(b.fix && b.fix[i]) && sups(i % NN).every(j => S.has(j)))); };

  /* ---------- Замысел ---------- */
  /* p.fl клетки земли, над которыми встанет пол */
  const wet = i => { for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const x = X(i) + a, y = Y(i) + b; if (inb(x, y) && (G.gr[ix(x, y)] === 2 || G.gr[ix(x, y)] === 3 || MODS.mech.bed(ix(x, y)))) return true; } return false; };
  /* один ствол ведёт и вверх, и вниз, но на каждый уровень по одному витку */
  const used = (i, lv) => list().some(b => b.lv === lv && b.vt === i);
  /* помосту нужен большой хор, он укрепляет ветви; нору роет и один эльф */
  const choirL = (lv, n) => lv === 2 ? 1 : n <= 9 ? 3 : 2 + Math.floor(n / 4);
  function plan(p) {
    const F = new Set(p.fl), o = { err: '', at: [], fl: [], co: [], ring: [], bare: [], seeds: 0, ok: 0, young: 0, trunks: 0, vt: null, jn: [], lv: p.lv }, D = p.lv === 2, B0 = p.lv * NN, no = (i, t) => { o.err ||= t; o.at.push(i); };
    if (!F.size) { o.err = D ? 'Нарисуйте пол норы' : 'Нарисуйте пол помоста'; return o; } o.err = MODS.years.no('build'); if (F.size > BIG) no(p.fl[0], `Слишком большой пол: до ${BIG} клеток`);
    const mine = new Set([...list().flatMap(b => [...b.fl, ...b.ps]), ...(G.span || []).flatMap(s => s.c)]), S = new Set(); let near = false;
    for (const i of F) {
      const x = X(i), y = Y(i); if (x < EDGE || x >= N - EDGE || y < TOP || y >= N - EDGE) { no(i, 'Слишком близко к опушке'); continue; } if (mine.has(i + B0)) { no(i, D ? 'Здесь уже есть нора' : 'Здесь уже есть помост'); continue; }
      if (D && wet(i)) { no(i, 'Рядом вода: нору затопит'); continue; } if (D && (G.gr[i] === 4 || near4(i).some(j => occ[j] === G.blds[0].id) || occ[i] === G.blds[0].id)) { no(i, G.gr[i] === 4 ? 'Здесь скала' : 'Под Сердцем рощи не копают'); continue; }
      const b = occ[i] && byId(G.blds, occ[i]); if (!D && b && (b.k !== 'room' || b.st !== 'done')) { no(i, b.k === 'room' ? 'Комната внизу ещё растёт' : 'Под помостом стоит здание'); continue; }
      const l = sups(i); if (l.length) l.forEach(j => S.add(j)); else o.bare.push(i); if (l.length || holds(i)) near = true;
    }
    { const s = [p.fl[0]], v = new Set(s); while (s.length) for (const j of near4(s.pop())) if (F.has(j) && !v.has(j)) { v.add(j); s.push(j); } if (v.size < F.size) no(p.fl.find(i => !v.has(i)), 'Пол разорван: соедините клетки'); }
    const R = new Set(); for (const i of F) for (const j of near4(i)) if (!F.has(j)) R.add(j);
    // соседний готовый помост с витком: дорога уже есть; иначе виток обвивает взрослое дерево внутри или у края
    const L = live(); for (const j of R) if (L.some(b => b.fl.includes(j + B0) || b.ps.includes(j + B0))) o.jn.push(j);
    if (!o.jn.some(j => open1(comp(j + B0)))) { let bv = 1e9; for (const i of [...R, ...F]) if (canStair(i) && !used(i, p.lv) && !mine.has(i + B0) && !(D && wet(i)) && X(i) >= EDGE && Y(i) >= TOP) { const v = Math.hypot(X(i) + .5 - N / 2, Y(i) + .5 - N / 2) + (F.has(i) ? 3 : 0); if (v < bv && pass(X(i), Y(i))) { bv = v; o.vt = i; } } if (o.vt == null && !o.err) o.err = 'Нужно взрослое дерево под полом или у края: по нему пойдёт виток лестницы'; }
    o.fl = p.fl.filter(i => i !== o.vt); const wall = p.wl === 'b'; if (!D) for (const j of R) if (!o.jn.includes(j) && j !== o.vt) o.ring.push([j, wall ? 'b' : 'r']); if (o.vt != null) o.ring.push([o.vt, 'v']);
    o.sup = [...S]; o.trunks = S.size; const n = Math.max(1, o.fl.length); o.choir = choirL(p.lv, n); o.work = (D ? 5 * n * Math.sqrt((n <= 9 ? 2 : 1 + Math.floor(n / 4)) / 2) : 1.5 * n * Math.sqrt(o.choir)) + o.ring.reduce((s, q) => s + (q[1] === 'r' ? 1 : q[1] === 'b' ? 2 : VIT), 0); o.lab = 0; return o;
  }
  function make(p) {
    const o = plan(p); if (o.err || o.bare.length || !o.fl.length) return null; const up = i => i + p.lv * NN, all = o.fl.map(up), ps = o.vt == null ? [] : [up(o.vt)], xs = [...all, ...ps].map(i => i % N), ys = [...all, ...ps].map(i => i / N | 0), x = Math.min(...xs) - 1, y = Math.min(...ys) - 1;
    const mx = o.fl.reduce((s, i) => s + X(i), 0) / o.fl.length, my = o.fl.reduce((s, i) => s + Y(i), 0) / o.fl.length, m = o.fl.slice().sort((a, b) => Math.hypot(X(a) - mx, Y(a) - my) - Math.hypot(X(b) - mx, Y(b) - my) || a - b)[0];
    const b = { id: G.nid++, k: 'room', lv: p.lv, x, y, w: Math.max(...xs) - x + 2, h: Math.max(...ys) - y + 2, cx: X(m) + .5, cy: Y(m) + .5 + N * p.lv, st: 'sing', p: 0, hp: 300, sp: p.sp, fl: all, ps, ol: [], jn: o.jn.map(up), it: [], rm: p.rm || 'none', wl: p.wl === 'b' ? 'b' : 'r', wk: o.work, ch: o.choir, lab: Math.round(o.work), vt: o.vt };
    if (o.vt != null) G.tree[o.vt].vt = 1; any = 1; G.blds.push(b); reocc(); if (b.rm !== 'none') MODS.room.api.furnish(b, b.rm); return b;
  }

  /* ---------- Висячие мосты ---------- */
  /* куда с этого помоста дотянется прямой мост: до 5 клеток, к каждому соседу самый короткий */
  function reach(b) {
    const r = {}; if (b.lv !== 1 || b.st !== 'done') return []; const T = new Map(); for (const q of live()) if (q !== b && q.lv === 1) for (const i of [...q.fl, ...q.ps]) T.set(i, q); const busy = new Set([...b.fl, ...b.ps, ...spans().flatMap(s => s.c), ...list().filter(q => q.st !== 'done' && q.lv === 1).flatMap(q => [...q.fl, ...q.ps])]);
    const mx = b.cx, my = b.cy; for (const i of [...b.fl, ...b.ps]) for (const d of D4) { const c = []; let j = i + d; while (c.length < 6 && inb(X(j), Y(j)) && (j / NN | 0) === 1 && !T.has(j) && !busy.has(j)) { c.push(j); j += d; } const q = T.get(j); if (!q || !c.length || c.length > 5 || spans().some(s => s.a === b.id && s.b === q.id || s.a === q.id && s.b === b.id)) continue; const v = c.length + Math.hypot(X(i) + .5 - mx, Y(i) + .5 + N - my) * .01; if (!r[q.id] || v < r[q.id].v) r[q.id] = { v, q, e: [i, j], c }; }
    return Object.values(r).sort((p, q) => p.v - q.v);
  }
  function bridge(b, id) { const r = reach(b).find(q => q.q.id === +id); if (!r || MODS.years.no('build')) return null; const s = { id: G.nid++, a: b.id, b: r.q.id, e: r.e, c: r.c, p: 0, st: 'sing' }; spans().push(s); return s; }
  function unspan(id) { const s = spans().find(q => q.id === +id); if (!s) return; for (const u of aloft()) if (s.c.includes(ix(u.x | 0, u.y | 0))) down1(u, 0); G.span = G.span.filter(q => q !== s); reocc(); }

  /* ---------- Спуск и падение ---------- */
  /* ближайшая клетка земли, от которой есть дорога к Сердцу */
  function land(x, y) {
    const l = []; for (let b = -14; b < 15; b++) for (let a = -14; a < 15; a++) { const p = (x | 0) + a, q = (y | 0) + b; if (inb(p, q) && G.gr[ix(p, q)] < 2 && pass(p, q)) l.push([Math.hypot(a, b), p, q]); } l.sort((a, b) => a[0] - b[0]);
    const h = ix(N / 2, N / 2 + 2); for (const [, p, q] of l.slice(0, 40)) { const r = find(p, q, N / 2, N / 2 + 2); if (ix(p, q) === h || r.length && r[r.length - 1] === h) return { x: p + .5, y: q + .5 }; } return { x: N / 2 + .5, y: N / 2 + 2.5 };
  }
  function down1(u, dmg) {
    const p = land(u.x, flatY(u.y)); u.x = p.x; u.y = p.y; u.path = []; u.pd = -1; u.nop = 0; u.cl = 0; u.lad = 0; u.po = 0; if (!u.sk) { if (dmg) u.hp = Math.max(1, u.hp - dmg); return; }
    if (u.down) return; u.zz = 0; u.job = null; if (dmg) u.hp = Math.min(u.hp, Math.max(5, u.hp - dmg));
  }
  const aloft = () => [...G.elves, ...G.foes].filter(u => u.y >= N), under = u => CLV[ix(u.x | 0, u.y | 0) - NN];
  const untie = b => { if (b.vt != null && G.tree[b.vt] && !list().some(q => q !== b && q.vt === b.vt)) delete G.tree[b.vt].vt; };
  /* комнату отпускают: все спускаются без ран */
  function clear(b) { const S = new Set([...b.fl, ...b.ps]); for (const u of aloft()) if (S.has(ix(u.x | 0, u.y | 0))) down1(u, 0); untie(b); for (const e of G.elves) if (e.po === b.id) e.po = 0; }
  function cut(b, cs) {
    const S = new Set(cs), I = MODS.room.IT; for (const q of b.it.slice()) { const w = I[q.k].w || 1, h = I[q.k].h || 1; let hit = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (S.has(q.i + x + y * N)) hit = 1; if (hit) { if (q.p >= 1 && I[q.k].back) I[q.k].back(q); b.it = b.it.filter(z => z !== q); } }
    for (const a of G.bty && G.bty.art || []) if (a.rm === b.id && S.has(ix(a.x | 0, a.yy | 0))) { a.rm = 0; a.yy = flatY(a.yy); } b.fl = b.fl.filter(i => !S.has(i)); b.ps = b.ps.filter(i => !S.has(i));
    // оторванный кусок без витка падает вместе с остальным: остаётся тот, где есть вход, а без входа самый большой
    { const F = new Set([...b.fl, ...b.ps]), P = []; for (const s of F) { if (P.some(p => p.has(s))) continue; const p = new Set([s]), q = [s]; while (q.length) for (const j of near4(q.pop())) if (F.has(j) && !p.has(j)) { p.add(j); q.push(j); } P.push(p); } const way = p => b.ps.some(i => p.has(i)) || (b.jn || []).some(j => CLV[j - NN] && near4(j).some(i => p.has(i))); P.sort((p, q) => way(q) - way(p) || q.size - p.size); if (P.length > 1) { const lost = [...F].filter(i => !P[0].has(i)); return cut(b, [...cs, ...lost]); } }
    if (b.fl.length) { const mx = b.fl.reduce((s, i) => s + X(i), 0) / b.fl.length, my = b.fl.reduce((s, i) => s + Y(i), 0) / b.fl.length, m = b.fl.slice().sort((p, q) => Math.hypot(X(p) - mx, Y(p) - my) - Math.hypot(X(q) - mx, Y(q) - my) || p - q)[0]; b.cx = X(m) + .5; b.cy = Y(m) + .5 + N; }
    if (!b.fl.length) { untie(b); G.blds = G.blds.filter(q => q !== b); } else MODS.room.api.calc(b); reocc();
    const D = G.elves.filter(u => u.y >= N && !under(u)), F = G.foes.filter(u => u.y >= N && !under(u)); for (const u of [...D, ...F]) down1(u, 20); const hurt = D.filter(e => !e.down);
    say(`${b.fl.length ? 'Часть помоста рухнула' : 'Помост рухнул'}.${hurt.length ? ` Упали: ${hurt.map(e => e.n).join(', ')}. Здоровье: −20.` : ''}`, 'bad', b.cx, flatY(b.cy)); FX.push({ k: 'puff', x: b.cx, y: flatY(b.cy) });
    if (MODS.spark) for (const e of hurt) if (!e.wnd && rnd() < .25) MODS.spark.t.wound(e, 'leg', 'упавший помост');
  }
  /* дерево для нового витка вместо погибшего */
  const spare = b => { let r = null, bv = 1e9; for (const c of new Set(b.fl.concat(b.fl.flatMap(near4)))) { const i = c % NN; if (!canStair(i) || used(i, b.lv) || list().some(q => q !== b && q.lv === b.lv && (q.vq === i || q.fl.includes(c) || q.ps.includes(c))) || b.lv === 2 && wet(i) || b.it.some(q => { const w = MODS.room.IT[q.k].w || 1, h = MODS.room.IT[q.k].h || 1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (q.i + x + y * N === c) return true; return false; })) continue; const v = Math.hypot(X(i) - N / 2, Y(i) - N / 2) + (b.fl.includes(c) ? 3 : 0); if (v < bv) { bv = v; r = i; } } return r; };
  function check(q) {
    let ch = 0; for (const b of list()) {
      if (b.vt != null && !grown(G.tree[b.vt])) { const c = b.vt + base(b); b.vt = null; b.ps = []; if (!b.fl.includes(c) && !list().some(q => q !== b && q.lv === b.lv && q.fl.includes(c))) b.fl.push(c); ch = 1; if (b.st === 'done') say(`${MODS.room.api.name(b)}: дерево с витком погибло. ${b.lv === 2 ? 'Вход засыпан.' : 'Без витка наверх не подняться.'}`, 'bad', b.cx, b.cy); }
      const bare = [...b.fl, ...b.ps].filter(i => !(b.fix && b.fix[i]) && !sup1(i % NN));
      if (b.st !== 'done') { if (bare.length) { say(b.lv === 2 ? 'Корни над норой погибли, песня сорвалась.' : 'Опора пропала, песня помоста сорвалась.', 'bad', b.cx, b.cy); clear(b); G.blds = G.blds.filter(z => z !== b); reocc(); } continue; }
      if (!bare.length) { if (b.cr) { delete b.cr; if (b.lv === 2) say(`${MODS.room.api.name(b)}: свод снова держится.`, 'good', b.cx, b.cy); } } else if (b.lv === 2) {
        // нора не падает: внутри нельзя спать и работать, пока свод не допоют
        if (!b.cr) say(`${MODS.room.api.name(b)}: дерево над норой погибло, свод сыплется. Эльфы укрепят его песней.`, 'bad', b.cx, b.cy); b.cr = {}; for (const i of bare) b.cr[i] = 1;
      } else {
        if (!b.cr) { b.cr = {}; say(`${MODS.room.api.name(b)}: опора пропала, помост трещит. Упадёт через ${CRACK} секунд.`, 'alert', b.cx, b.cy); } for (const i in b.cr) if (!bare.includes(+i)) delete b.cr[i]; for (const i of bare) b.cr[i] = (b.cr[i] || 0) + q;
        const gone = bare.filter(i => b.cr[i] > CRACK); if (gone.length) { for (const i of gone) delete b.cr[i]; cut(b, gone); ch = 0; continue; }
        for (const e of G.elves) if (e.y >= N && e.y < N * 2 && !e.down && b.cr[ix(e.x | 0, e.y | 0)] && !(e.job && e.job.k === 'goto')) { const s = [...CPT.keys()].filter(k => k < NN && CPT.get(k).some(z => comp(z) === comp(ix(e.x | 0, e.y | 0)))).sort((p, r) => far(p, ix(e.x | 0, e.y | 0)) - far(r, ix(e.x | 0, e.y | 0)))[0]; if (s != null) { e.zz = 0; e.job = { k: 'goto', x: X(s) + .5, y: Y(s) + 1.5, t: 2 }; } }
      }
      if (b.vt == null && !open1(comp(b.fl[0])) && b.vq == null) { const i = spare(b); if (i != null) { b.vq = i; b.vp = 0; } } if (b.vq != null && !canStair(b.vq)) b.vq = null;
    }
    if (ch) reocc();
    for (const u of aloft()) { if (!u.sk && u.nop > 3) { down1(u, 0); continue; } if (!under(u)) { down1(u, u.sk ? 0 : 20); continue; } if (open1(comp(ix(u.x | 0, u.y | 0)))) { u.cl = 0; continue; } u.cl = (u.cl || 0) + q; const deep = u.y >= N * 2; if (u.cl >= (deep ? 20 : SELF)) { const w = u.sk && !u.down; down1(u, deep ? 0 : 10); if (w) say(deep ? `${u.n} ${gv(u, 'выбрался', 'выбралась')} из норы через завал.` : `${u.n}: витка нет, ${gv(u, 'слез сам', 'слезла сама')} по стволу. Здоровье: −10.`, 'warn', u.x, u.y); } }
  }

  /* ---------- Набег ---------- */
  const posts = () => live().filter(b => b.lv === 1 && b.post && ok(b)), capOf = b => Math.max(1, Math.floor(b.fl.length / 2)), rng = (e, f) => (fog() && !MODS.street.lit(f) ? 5 : 7) + (hasT(e, 'sharp') ? 1.5 : 0);
  const flatD = (a, b) => Math.hypot(a.x - b.x, flatY(a.y) - flatY(b.y));
  /* дозорный занимает помост и стреляет вниз; вниз за врагом не бежит */
  function hold(e, dt) {
    if (!CRN) return false; let b = e.po && byId(G.blds, e.po); if (!b || !b.post || !ok(b)) { e.po = 0; b = null; let bd = 1e9; for (const q of posts()) { if (G.elves.filter(z => z !== e && z.po === q.id && !z.down).length >= capOf(q)) continue; const d = Math.hypot(q.cx - e.x, flatY(q.cy) - flatY(e.y)); if (d < bd) { bd = d; b = q; } } if (!b) return false; e.po = b.id; }
    /* по «Тревоге» спускаются к дровосекам, если рядом с помостом врага нет: сверху стреляют только на 7 клеток */
    if (G.alarm === 1 && e.hp > 50 && G.foes.some(q => !q.flee && (q.chop && (q.cht = G.t + 10), q.cht > G.t)) && !G.foes.some(q => !q.flee && Math.hypot(q.x - b.cx, flatY(q.y) - flatY(b.cy)) < 12)) return false;
    const F = G.foes.filter(q => mayHit(q) && q.y < N * 2), up = e.y >= N && b.fl.includes(ix(e.x | 0, e.y | 0)); let f = null, bd = 1e9; for (const q of F) { const d = flatD(e, q); if (d < bd && (d >= SHOT || q.y >= N)) { bd = d; f = q; } }
    if (up && f && fog() && bd > rng(e, f)) for (const q of F.map(q => [flatD(e, q), q]).sort((a, b) => a[0] - b[0])) if ((q[0] >= SHOT || q[1].y >= N) && q[0] <= rng(e, q[1])) { [bd, f] = q; break; } // ближний не виден, а дальний стоит у фонаря
    if (up && f && bd <= rng(e, f)) { e.mv = 0; fire1(e, f); return true; }
    const n = G.elves.filter(z => z.po === b.id && z.id < e.id).length, c = f ? b.fl.slice().sort((p, q) => Math.hypot(X(p) + .5 - f.x, Y(p) + .5 - flatY(f.y)) - Math.hypot(X(q) + .5 - f.x, Y(q) + .5 - flatY(f.y)) || p - q)[Math.min(n, b.fl.length - 1)] : b.fl[n % b.fl.length];
    go(e, X(c) + .5, Y(c) + .5 + N, dt, .3); return true;
  }
  /* в кого попали с помоста: рубщик и поджигатель идут к его опоре */
  function shot(e, f) {
    const l = G.cwn || (G.cwn = []); if (!l.includes(e.id)) l.push(e.id); if (f.k === 'goblin' && !f.dead && !f.flee && !f.loot && !f.up && f.y < N) { const b = live().find(q => q.fl.includes(ix(e.x | 0, e.y | 0))); if (b) f.up = b.id; return; } if (f.dead || f.flee || f.loot || f.clb || !['lumber', 'saw', 'torch'].includes(f.k) || f.tp) return;
    const b = live().find(q => q.fl.includes(ix(e.x | 0, e.y | 0))); if (!b) return; const T = new Set(b.fl.flatMap(i => sups(i % NN))); let r = null, bd = 1e9; for (const i of T) { if (G.foes.some(q => q !== f && (q.ti === i || q.rt === i)) || G.tree[i] && (G.tree[i].anc && f.k !== 'saw' || G.tree[i].f)) continue; const d = Math.hypot(X(i) + .5 - f.x, Y(i) + .5 - f.y); if (d < bd) { bd = d; r = i; } }
    if (r != null) { f.tp = 1; f.p = 0; if (G.tree[r]) f.ti = r; else f.rt = r; }
  }
  /* люк: в тревогу закрыт, вору его надо выломать. Дубовый держит дольше */
  const shut = b => b.lv === 2 && !!G.alarm && !(b.hb != null && b.hb <= 0);
  const tough = b => (G.tree[b.vt] && G.tree[b.vt].s === 'birch' ? 55 : 100) * (b.hs ? 3 : 1), folk = b => { const c = new Set(b.fl.map(comp)); return G.elves.filter(e => !e.down && e.y >= N * 2 && c.has(comp(ix(e.x | 0, e.y | 0)))); };
  const near2 = (f, r) => G.elves.some(e => !e.down && !e.lk && e.y < N && Math.hypot(e.x - f.x, e.y - f.y) < r);
  /* на земле никого: есть ли кого искать в норах */
  const prey = () => dug().some(b => b.vt != null && folk(b).length) && !G.elves.some(e => !e.down && e.y < N);
  /* орк, дровосек с секирой и тролль: полминуты пустой земли, и они ломают ближайший люк и спускаются по одному */
  function hunt(f, dt) {
    if (!['orc', 'xbow', 'troll'].includes(f.k) || f.flee) return false;
    if (f.y >= N * 2) { if (f.age > DAY * .9 || G.raid0 > 1 && G.rk + (G.rout || 0) >= G.raid0 * FOE[f.k].br) return false; const c = comp(ix(f.x | 0, f.y | 0)); let t = null, td = 1e9; for (const e of G.elves) if (!e.down && e.y >= N * 2 && comp(ix(e.x | 0, e.y | 0)) === c) { const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < td) { td = d; t = e; } } if (!t || td < 6.9) return false; f.age = (f.age || 0) + dt; go(f, t.x, t.y, dt, 1); return true; }
    if (f.y >= N) return false; let b = f.hb && byId(G.blds, f.hb);
    if (near2(f, 7) || b && (b.vt == null || !folk(b).length)) { f.hb = 0; if (!b || near2(f, 7)) return false; b = null; }
    if (!b) { if (!((G.nog || 0) > 30)) return false; let bd = 1e9; for (const q of dug()) if (q.vt != null && folk(q).length) { const d = Math.hypot(X(q.vt) + .5 - f.x, Y(q.vt) + .5 - f.y); if (d < bd) { bd = d; b = q; } } if (!b) return false; f.hb = b.id; f.clb = 2; }
    f.age = (f.age || 0) + dt; if (f.age > DAY * .9 || G.raid0 > 1 && G.rk + (G.rout || 0) >= G.raid0 * FOE[f.k].br) { f.hb = 0; return false; }
    if (Math.hypot(X(b.vt) + .5 - f.x, Y(b.vt) + .5 - f.y) > 1.9) { go(f, X(b.vt) + .5, Y(b.vt) + .5, dt, 1.2); return true; } if (shut(b)) return hatch(f, dt); if (G.foes.some(q => q !== f && q.hb === b.id && q.y < N && q.lad > 0 && !(f.lad > q.lad))) { f.mv = 0; return true; }
    go(f, b.cx, b.cy, dt, .5); return true;
  }
  /* гоблин лезет по опоре: 8 секунд, по двое на ствол, в это время не дерётся */
  const CLIMB = 8;
  function climb(f, dt) {
    if (f.k !== 'goblin' || f.flee || f.loot || f.y >= N || f.noc) return false; const b = byId(G.blds, f.up || (f.clb === 1 ? f.cb : 0)); if (!b || b.lv !== 1 || b.st !== 'done') { f.ct = null; f.up = 0; return false; } if (!(f.cq > 0) && near2(f, 2.4)) return false;
    if (f.ct == null || !holds(f.ct)) { f.cq = 0; f.ct = null; let bd = 1e9; for (const i of new Set(b.fl.flatMap(c => sups(c % NN)))) { if (G.foes.filter(q => q !== f && !q.flee && q.ct === i).length > 1) continue; const d = Math.hypot(X(i) + .5 - f.x, Y(i) + .5 - f.y); if (d < bd) { bd = d; f.ct = i; } } if (f.ct == null) return false; if (!f.up && b.vt != null && Math.hypot(X(b.vt) + .5 - f.x, Y(b.vt) + .5 - f.y) / f.sp + 2 <= bd / f.sp + CLIMB) { f.ct = null; return false; } }
    const x = X(f.ct) + .5, y = Y(f.ct) + .5; f.age = (f.age || 0) + dt; f.cw = (f.cw || 0) + dt; if (f.cw > 40) { f.noc = 1; f.up = 0; f.ct = null; return false; }
    if (!(f.cq > 0) && Math.hypot(f.x - x, f.y - y) > 1.5) { go(f, x, y, dt, 1.2); return true; } f.mv = 0; f.sw = .2; f.fl = x < f.x ? 1 : 0; f.cq = (f.cq || 0) + dt; if (!G.clms) { G.clms = 1; say('Гоблины лезут по стволу на помост.', 'alert', x, y); } if (f.cq < CLIMB) return true;
    const c = [...b.fl, ...b.ps].sort((p, q) => far(p, f.ct) - far(q, f.ct) || p - q)[0]; f.x = X(c) + .5; f.y = Y(c) + .5 + N; f.path = []; f.pd = -1; f.cq = 0; f.ct = null; f.clb = f.clb || 1; f.nop = 0;
    if (f.up) { let t = null, td = 9; for (const e of G.elves) if (!e.down && e.y >= N && e.y < N * 2) { const d = flatD(e, f); if (d < td) { td = d; t = e; } } if (t) { f.mad = 20; f.tg = t.id; } f.noc = 1; f.up = 0; } return true;
  }
  /* поджигатель у открытого лаза пускает дым: один раз на нору за набег */
  function smoke(f, dt) {
    if (f.k !== 'torch' || f.flee || f.y >= N || near2(f, 2.4)) return false; const b = dug().find(q => q.vt != null && !q.smk && !shut(q) && Math.hypot(X(q.vt) + .5 - f.x, Y(q.vt) + .5 - f.y) < 14 && folk(q).length); if (!b) return false; f.age = (f.age || 0) + dt; if (f.age > DAY * .9) return false;
    if (Math.hypot(X(b.vt) + .5 - f.x, Y(b.vt) + .5 - f.y) > 1.6) { go(f, X(b.vt) + .5, Y(b.vt) + .5, dt, 1.3); f.sm = 0; return true; } f.mv = 0; f.sw = .2; f.sm = (f.sm || 0) + dt; if (f.sm < 2.5) return true;
    const C = new Set(b.fl.map(comp)), L = dug().filter(q => q.fl.some(i => C.has(comp(i)))), dm = L.filter(q => q.vt != null).length > 1 ? 7 : 15, E = folk(b); for (const q of L) q.smk = 1; for (const e of E) e.hp = Math.max(Math.min(e.hp, 15), e.hp - dm); f.sm = 0; f.got = (f.got || 0) + 1; FX.push({ k: 'puff', x: b.cx, y: b.cy }); FX.push({ k: 'puff', x: X(b.vt) + .5, y: Y(b.vt) + .5 }); say(`Дым пошёл в нору. Здоровье: −${dm}, эльфов: ${E.length}.`, 'alert', b.cx, b.cy); return true;
  }
  function hatch(f, dt) {
    if ((f.k !== 'goblin' || f.clb !== 2) && !f.hb || G.elves.some(e => !e.down && Math.hypot(e.x - f.x, e.y - f.y) < 1.4) || f.flee || f.loot || f.y >= N) return false; let b = null, bd = 2.2; for (const q of dug()) if (q.vt != null && shut(q)) { const d = Math.hypot(X(q.vt) + .5 - f.x, Y(q.vt) + .5 - f.y); if (d < bd) { bd = d; b = q; } } if (!b) return false;
    if (b.hb == null) b.hb = tough(b); f.mv = 0; f.sw = .2; b.hb -= (f.k === 'goblin' ? 8 : 11 * FOE[f.k].dmg / 12) * dt; if (b.hb <= 0) say(f.k !== 'goblin' ? 'Люк норы сломан, враг идёт вниз.' : 'Воры выломали люк норы.', 'alert', X(b.vt) + .5, Y(b.vt) + .5); return true;
  }
  /* где спрятаться: ближайшая нора со свободным местом */
  function den(e) {
    let r = null, bd = 1e9; for (const b of dug()) { if (!ok(b)) continue; const n = G.elves.filter(q => q !== e && q.dn === b.id && q.job && q.job.k === 'hide').length; if (n >= b.fl.length) continue; const d = Math.hypot(b.cx - e.x, flatY(b.cy) - flatY(e.y)); if (d < bd) { bd = d; r = b; } } if (!r) return null; e.dn = r.id; const i = r.fl[e.id % r.fl.length]; return { x: X(i) + .5, y: Y(i) + .5 + N * 2 };
  }
  /* вражеский стрелок достаёт до помоста, но вполсилы */
  function foe(f, dt) {
    const q = FOE[f.k]; if (!any) return false; if (hunt(f, dt) || climb(f, dt) || smoke(f, dt) || hatch(f, dt)) return true; if (!CRN || !q.rng || f.flee || f.y >= N) return false; let t = null, td = q.rng + 1.5; for (const e of G.elves) if (!e.down && e.y >= N && e.y < N * 2) { const d = flatD(e, f); if (d < td) { td = d; t = e; } } if (!t || G.elves.some(e => !e.down && e.y < N && hyp(e, f) < Math.min(7, td))) return false;
    f.age = (f.age || 0) + dt; if (f.age > DAY * .9 || G.raid0 > 1 && G.rk + (G.rout || 0) >= G.raid0 * q.br) return false; if (td > q.rng) { go(f, t.x, flatY(t.y), dt, .6); return true; }
    if (f.cd <= 0) { FX.push({ k: 'arrow', x: f.x, y: f.y - .4, X: t.x, Y: t.y - .4, foe: 1 }); f.cd = 1.4; f.fl = t.x < f.x ? 1 : 0; f.sw = .3; hurtElf(t, q.dmg * .5 * MODS.runef.bite(f) * (.8 + rnd() * .5), f.k); } return true;
  }

  /* что нашли, пока копали: глыба, а рядом со скалой янтарь, но не больше одного на нору */
  function found(b) {
    let st = 0, am = 0; for (const c of [...b.fl, ...b.ps]) { const i = c % NN, F = G.dugc || (G.dugc = {}); if (F[i]) continue; F[i] = 1; if (rnd() >= .05) continue; let rock = 0; for (let q = -3; q < 4; q++) for (let p = -3; p < 4; p++) if (inb(X(i) + p, Y(i) + q) && G.gr[ix(X(i) + p, Y(i) + q)] === 4) rock = 1; if (rock && !am && G.sh) { am = 1; G.sh.amber++; } else { st++; G.stone_n = (G.stone_n || 0) + 1; } }
    if (st || am) say(`В земле нашли: ${[st ? `глыб ${st}` : '', am ? 'янтарь 1' : ''].filter(Boolean).join(', ')}.`, 'good', b.cx, b.cy); if (!G.crd) { G.crd = 1; G.fame += 2; say('Первая нора готова. Слава +2. Клавиши: Q ниже, E выше.', 'good', b.cx, b.cy); } if (!b.it.length) say('Нора пуста: выберите её и нажмите «Обставить».', 'warn', b.cx, b.cy);
  }
  /* ---------- Грибные грядки в норе ---------- */
  const BED = 3, ripe = q => q.k === 'myc' && q.p >= 1 && q.g >= 1, raw = q => q.k === 'myc' && q.p >= 1 && q.g == null;
  function mycJob(e) { const T = new Set(G.elves.filter(z => z !== e && z.job && z.job.k === 'myc').map(z => z.job.q)); let r = null, bd = 1e9; for (const b of dug()) if (ok(b)) for (const q of b.it) if ((ripe(q) || raw(q)) && !T.has(q.id)) { const d = Math.hypot(X(q.i) - e.x, Y(q.i) - flatY(e.y)) + (raw(q) ? 4 : 0); if (d < bd) { bd = d; r = { k: 'myc', id: b.id, q: q.id, w: 0 }; } } return r; }
  function mycRun(e, j, dt, a) {
    const b = byId(G.blds, j.id), q = b && ok(b) && b.it.find(z => z.id === j.q); j.w += dt; if (!q || !ripe(q) && !raw(q) || G.foes.length || j.w > 60) { a.fin(); return true; } if (!go(e, X(q.i) + .5, Y(q.i) + .5 + N * 2, dt, 1)) return true; e.mv = 0;
    if (!a.act('garden', 1.5)) return true; if (raw(q)) q.g = 0; else { const y = CROPS.shroom.y * (G.lv.grow > 2 ? 1.5 : G.lv.grow > 1 ? 1.25 : 1) * MODS.years.crop() * (.9 + rnd() * .2); addFood('shroom', y); q.g = null; FX.push({ k: 'txt', x: e.x, y: e.y - .7, t: '+' + y.toFixed(1), c: '#ffe9a8' }); } a.fin(); return true;
  }
  MODS.room.IT.myc = { n: 'Грибная грядка', w: 1, l: 5, g: 'grib', flat: 1, d: `Только в норе, тень не нужна.\nЗреет: ${BED} месяца, круглый год.\nЕда: ${String(CROPS.shroom.y).replace('.', ',')} за сбор.` };
  { const R = MODS.room.ROLE, none = R.none; delete R.none; R.grib = ['Грибница', 4, 'Ремесло']; R.none = none; MODS.room.LAY.grib = b => ['mush', ...Array(Math.ceil(b.fl.length * .6)).fill('myc')]; }

  MODS.crown = {
    shut, prey, lit: b => b.it.some(q => q.p >= 1 && MODS.room.IT[q.k].lit), jobn: { myc: 'растит грибы в норе' },
    work(e, w) { return w === 'garden' && !G.foes.length ? mycJob(e) : null; }, run(e, j, dt, a) { return j.k === 'myc' ? mycRun(e, j, dt, a) : false; },
    /* тоска без неба: месяц под землёй подряд, проходит через три дня наверху */
    mood(e, a) { if (e.ug > DAY) a('Давно не видели неба', -Math.min(6, 3 + Math.floor((e.ug - DAY) / DAY))); },
    den, plan, make, ok, need, link, clear, hold, shot, foe, holds, api: { spans, reach, bridge, unspan, tough, sups, check, build1, comp, land, plan, make, live, list },
    open: () => G.elves.length > 3 && G.blds.some(b => b.k === 'room' && b.st === 'done'), any: () => list().length > 0,
    over: i => list().some(b => b.lv === 1 &&  ( b.fl.includes(i + NN) || b.ps.includes(i + NN))),
    /* холод норы: еда на этих полках портится на 60% медленнее, погреб и сова здесь ни при чём */
    cool(m) { let n = 0; for (const b of dug()) for (const k in b.fs || {}) n += b.fs[k]; if (!n) return m; const r = Math.min(1, n / Math.max(1, G.food)); return m * (1 - r) + Math.min(m, .4) * r; },
    occ() { build1(); },
    choir: b => b.lv === 2 ? 1 : b.ch ?? (b.fl.length <= 9 ? 2 : 1 + Math.floor(b.fl.length / 4)), // без b.ch помост старой партии: хор прежний
    sung(b) { reocc(); MODS.room.api.calc(b); if (b.lv === 2) return found(b); if (!G.crn) { G.crn = 1; G.fame += 2; say('Первый помост в кроне готов. Слава +2. Клавиши: E выше, Q ниже.', 'good', b.cx, b.cy); } if (!b.it.length) say('Помост пуст: выберите его и нажмите «Обставить».', 'warn', b.cx, b.cy); },
    step(dt) { if (!any) return; G.crt = (G.crt || 0) + dt; if (G.crt < .5) return; const q = G.crt; G.crt = 0; if (list().length) check(q); G.nog = G.foes.length && !G.elves.some(e => !e.down && e.y < N) ? (G.nog || 0) + q : 0; if (!G.foes.length) for (const e of G.elves) if (e.po) e.po = 0; },
    loaded() { any = 0; ver = ''; }, init() { any = 0; ver = ''; },
    raid() { G.cwn = []; G.clms = 0; G.nog = 0; for (const b of dug()) { delete b.hb; delete b.smk; } }, raided() { for (const b of dug()) { delete b.hb; delete b.smk; } G.cw = (G.cwn || []).length; G.cwn = []; },
    /* сколько очков набегу прибавили стрелки с помостов в прошлый раз */
    pow: () => (G.cw || 0) * .5,
    tasks: b => b.st !== 'done' ? [] : b.vq != null ? [{ i: b.vq, v: 1 }] : b.lv === 1 ? way(b) ? spans().filter(s => s.st !== 'done' && (s.a === b.id || s.b === b.id && !(byId(G.blds, s.a) && way(byId(G.blds, s.a))))).map(s => ({ i: s.e[s.a === b.id ? 0 : 1], s: s.id })) : [] : b.lv === 2 && b.cr && way(b) ? Object.keys(b.cr).map(i => ({ i: +i, m: 1 })) : [],
    span(id, v) { const s = spans().find(q => q.id === id); if (!s) return true; s.p += v / (3 * s.c.length); if (s.p < 1) return false; s.st = 'done'; s.p = 1; reocc(); const m = s.c[s.c.length >> 1]; say('Висячий мост готов.', 'good', X(m) + .5, Y(m) + .5 + N); return true; },
    mend(b, i, v) { b.fp1 = (b.fp1 || 0) + v / 3; if (b.fp1 < 1) return false; b.fp1 = 0; (b.fix || (b.fix = {}))[i] = 1; delete b.cr[i]; return true; },
    sing(b, v) { b.vp = (b.vp || 0) + v / VIT; if (b.vp < 1) return false; const c = b.vq + base(b); b.vt = b.vq; if (G.tree[b.vt]) G.tree[b.vt].vt = 1; b.vq = null; b.vp = 0; b.fl = b.fl.filter(i => i !== c); b.ps = [c]; reocc(); say(`${MODS.room.api.name(b)}: новый виток готов.`, 'good', b.cx, b.cy); return true; },
    slow(dt) { for (const e of G.elves) if (e.y >= N * 2) { e.ug = (e.ug || 0) + dt; e.usk = 0; } else if (e.ug) { e.usk = (e.usk || 0) + dt; if (e.usk > DAY / 10) e.ug = e.usk = 0; } for (const b of dug()) for (const q of b.it) if (q.k === 'myc' && q.g != null && q.g < 1) q.g = Math.min(1, q.g + dt / (DAY * BED) * (MODS.gnome.wet(b) ? 2 : 1)); if (!G.crs && !list().length && MODS.crown.open() && G.t > DAY * 2 && !G.foes.length) { G.crs = 1; say('Теперь можно строить выше и ниже земли. Меню «Строить», «Комнаты»: помост в кроне или нора в корнях.', 'good'); } }
  };

  /* ---------- Экран ---------- */
  const rect = (x, y, w, h) => { const o = []; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (inb(x + a, y + b)) o.push(ix(x + a, y + b)); return o; };
  const row = h => h && `<div class="row wrap">${h}</div>`, btn = (a, v, t, k) => `<button ${k ? `class="${k}" ` : ''}data-m="crown" data-a="${a}" data-v="${v}">${t}</button>`;
  const bridgeCard = b => { const nm = id => { const q = byId(G.blds, id); return q ? MODS.room.api.name(q) : ''; }, R = reach(b).slice(0, 4), S = spans().filter(s => s.a === b.id || s.b === b.id); return R.length || S.length ? `<div class="card flat"><h3>Висячие мосты</h3><small>Прямо, до 5 клеток, к соседнему помосту.\nТруд на клетку: ${labour(3)}.</small><div class="row wrap">${S.map(s => btn('cutspan', s.id, `Распустить мост: ${nm(s.a === b.id ? s.b : s.a)}<small>${s.st === 'done' ? 'готов' : `готов на ${s.p * 100 | 0}%`}</small>`)).join('')}${R.map(r => btn('span', r.q.id, `Мост: ${nm(r.q.id)}<small>клеток: ${r.c.length}, петь около ${r.c.length * 3} с</small>`)).join('')}</div></div>` : ''; };
  const RT = { t: -1, lv: 0, l: [] };
  const card2 = (b, o, n) => `${b.cr ? `<div class="card flat"><h3>Свод сыплется</h3><small>Дерево над норой погибло.\nСпать и работать здесь нельзя.\nОсталось укрепить клеток: ${Object.keys(b.cr).length}.</small></div>` : ''}${way(b) ? '' : `<div class="card flat"><h3>Вход засыпан</h3><small>${b.vq != null ? `Эльфы растят новый виток: ${(b.vp || 0) * 100 | 0}%.` : 'Нужно взрослое дерево над норой или у края.'}</small></div>`}<div class="card flat"><h3>Под землёй</h3><small>Еда на этих полках: порча −60%.\nПриказ «Укрыться»: мест ${b.fl.length}.\nВ тревогу люк закрыт. Прочность: ${Math.max(0, Math.round(b.hb ?? tough(b)))}.\nЕсли на земле никого, орки сломают люк за 30 секунд.\nДым у сломанного люка: здоровье −15, со вторым входом −7.\nМесяц без неба: настроение от −3 до −6.${MODS.crown.lit(b) ? '' : '\nНет света: работа на 20% медленнее.'}</small>${b.hs || b.vt == null ? '' : row(btn('stone', '', `Каменная оправа люка: прочность ×3<small>глыб: 2, у вас ${G.stone_n | 0}</small>`, ''))}</div>${b.it.some(q => q.k === 'myc') ? `<div class="card flat"><h3>Грибы</h3><small>Грядок: ${b.it.filter(q => q.k === 'myc' && q.p >= 1).length}, спелых: ${b.it.filter(ripe).length}.</small></div>` : ''}<p>Сейчас внизу: ${n}.</p>`;
  Object.assign(MODS.crown, {
    ROLES2: ['store', 'grib', 'home', 'temple', 'loom', 'carve', 'amber', 'hall', 'none'],
    ROLES: ['home', 'hall', 'store', 'temple', 'loom', 'carve', 'amber', 'none'],
    /* ближайшее к середине место, где помост держится */
    auto(p, cx, cy, r) { const s = p.sz; let b = null, bv = 1e9; for (let y = Math.round(cy) - r; y <= cy + r; y++) for (let x = Math.round(cx) - r; x <= cx + r; x++) { const d = Math.hypot(x + s / 2 - cx, y + s / 2 - cy); if (d >= bv || x < EDGE || y < TOP || x + s > N - EDGE || y + s > N - EDGE) continue; const fl = rect(x, y, s, s), q = plan({ ...p, fl }); if (!q.err && !q.bare.length && q.fl.length >= (MODS.room.ROLE[p.rm] || [0, 1])[1]) { bv = d; b = fl; } } if (b) p.fl = b; return !!b; },
    /* мост: доски и две верёвки, цвета те же, что у перил */
    bridges(c, V) {
      for (const s of G.span || []) for (const i of s.c) { const x = X(i) * T, y = (i / N | 0) * T, h = Math.abs(s.c[0] - s.e[0]) === 1; if (X(i) < V.x0 - 1 || X(i) > V.x1 + 1) continue; c.globalAlpha = s.st === 'done' ? 1 : .3 + s.p * .5; c.fillStyle = 'rgba(30,22,44,.28)'; c.fillRect(x + 5, y + 12, T, T); for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#b98a5e' : '#a87a50'; if (h) c.fillRect(x + k * 8 + 1, y + 6, 6, 20); else c.fillRect(x + 6, y + k * 8 + 1, 20, 6); } c.strokeStyle = '#5f3a30'; c.lineWidth = 2.6; c.beginPath(); if (h) { c.moveTo(x, y + 5); c.lineTo(x + T, y + 5); c.moveTo(x, y + 27); c.lineTo(x + T, y + 27); } else { c.moveTo(x + 5, y); c.lineTo(x + 5, y + T); c.moveTo(x + 27, y); c.lineTo(x + 27, y + T); } c.stroke(); c.globalAlpha = 1; }
    },
    /* пол из сплетённых ветвей: тень под ним, чтобы читалась высота */
    floor(c, V, b) { if (b.lv === 2) { c.fillStyle = '#2a1c22'; for (const i of [...b.fl, ...b.ps]) c.fillRect((i % N) * T - 6, (i / N | 0) * T - 12, T + 12, T + 20); return; } c.fillStyle = 'rgba(30,22,44,.28)'; for (const i of [...b.fl, ...b.ps]) c.fillRect((i % N) * T + 5, (i / N | 0) * T + 12, T, T); },
    rail(c, V, b) {
      const F = new Set([...b.fl, ...b.ps]), nb = i => CLV[i - NN] > 0, col = b.wl === 'b'; if (b.lv === 2) { for (const i of F) if (!nb(i - N)) { const x = (i % N) * T, y = (i / N | 0) * T; V.L.push([(i / N | 0) + .01, () => { c.fillStyle = '#4a3038'; c.fillRect(x, y - 12, T, 16); c.strokeStyle = '#7d5040'; c.lineWidth = 3; c.lineCap = 'round'; for (const q of [6, 17, 27]) { c.beginPath(); c.moveTo(x + q, y - 12); c.quadraticCurveTo(x + q + (i * 7 + q) % 7 - 3, y - 5, x + q + (i * 5 + q) % 5 - 2, y + 2); c.stroke(); } }]); } return; } for (const i of F) { const x = i % N, y = i / N | 0; for (const [d, x0, y0, x1, y1] of [[-N, 0, 0, 1, 0], [N, 0, 1, 1, 1], [-1, 0, 0, 0, 1], [1, 1, 0, 1, 1]]) if (!nb(i + d)) V.L.push([y + (d === N ? 1 : d === -N ? .02 : .5), () => { const h = col ? 15 : 9; c.lineCap = 'round'; for (const [q, w, s] of col ? [[0, 5, '#5f3a30'], [5, 4, '#7d5040'], [10, 4, '#5f3a30'], [15, 4, '#7d5040']] : [[h, 3.4, '#7d5040']]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo((x + x0) * T, (y + y0) * T - q); c.lineTo((x + x1) * T, (y + y1) * T - q); c.stroke(); } c.strokeStyle = '#5f3a30'; c.lineWidth = 3; for (const [a, z] of [[x0, y0], [x1, y1]]) { c.beginPath(); c.moveTo((x + a) * T, (y + z) * T + 1); c.lineTo((x + a) * T, (y + z) * T - h); c.stroke(); } }]); }
    },
    /* метки поверх карты: контур помостов с земли, витки, трещины, эльфы на другом уровне */
    marks(c, V, up, al) {
      const vis = i => X(i) >= V.x0 - 1 && X(i) <= V.x1 + 1 && Y(i) >= V.y0 - 1 && Y(i) <= V.y1 + 1;
      for (const b of list()) {
        const F = new Set([...b.fl, ...b.ps]), dn = b.st === 'done', me = b.lv === up; if (b.lv === 2 && up !== 2 && !(b.vt != null)) continue; if (!up && dn && b.lv === 1) { c.fillStyle = 'rgba(125,80,64,.3)'; for (const i of F) if (vis(i)) c.fillRect(X(i) * T, Y(i) * T, T, T); c.strokeStyle = '#f3e2c0'; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); for (const i of F) if (vis(i)) { const x = X(i) * T, y = Y(i) * T; if (!F.has(i - N)) { c.moveTo(x, y); c.lineTo(x + T, y); } if (!F.has(i + N)) { c.moveTo(x, y + T); c.lineTo(x + T, y + T); } if (!F.has(i - 1)) { c.moveTo(x, y); c.lineTo(x, y + T); } if (!F.has(i + 1)) { c.moveTo(x + T, y); c.lineTo(x + T, y + T); } } c.stroke(); c.setLineDash([]); }
        if (b.cr && (me || b.lv === 1)) for (const i in b.cr) if (vis(+i)) { c.fillStyle = `rgba(255,91,77,${.3 + .25 * Math.sin(V.time * 9)})`; c.fillRect(X(+i) * T, Y(+i) * T, T, T); }
        if (b.vt != null && dn && vis(b.vt) && (!up || me)) { const x = X(b.vt) * T + (up ? 16 : b.lv === 1 ? 6 : 26), y = Y(b.vt) * T + 16; c.fillStyle = '#2e1a38'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.fillStyle = '#ffe08a'; c.beginPath(); const s = (up ? -1 : 1) * (b.lv === 2 ? -1 : 1); c.moveTo(x, y - 6 * s); c.lineTo(x + 6, y + 4 * s); c.lineTo(x - 6, y + 4 * s); c.fill();
          if (b.lv === 2 && shut(b)) { /* закрытый люк: доски поверх лаза и полоска, пока его ломают */ c.fillStyle = b.hs ? '#9a97a8' : '#8a5a34'; c.strokeStyle = '#2e1a38'; c.lineWidth = 1.5; for (let q = -1; q < 2; q++) { c.beginPath(); c.roundRect(x - 12, y - 4 + q * 8, 24, 7, 2); c.fill(); c.stroke(); } const m = tough(b); if (b.hb != null && b.hb < m) { c.fillStyle = '#2e1a38'; c.fillRect(x - 15, y - 22, 30, 6); c.fillStyle = '#ff9d5b'; c.fillRect(x - 14, y - 21, 28 * Math.max(0, b.hb / m), 4); } } else if (b.lv === 2 && b.hb != null && b.hb <= 0) { c.strokeStyle = '#ff5b4d'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 8, y - 8); c.lineTo(x + 8, y + 8); c.moveTo(x + 8, y - 8); c.lineTo(x - 8, y + 8); c.stroke(); }
        }
      }
      if (!up) for (const s of G.span || []) for (const i of s.c) if (vis(i)) { c.fillStyle = 'rgba(125,80,64,.3)'; c.fillRect(X(i) * T + 4, Y(i) * T + 4, T - 8, T - 8); }
      if (up === 2) for (let y = V.y0; y <= V.y1; y++) for (let x = V.x0; x <= V.x1; x++) { const i = ix(x, y), h = holds(i); if (h && !CPT.has(i)) { c.fillStyle = 'rgba(190,150,110,.4)'; c.beginPath(); c.arc(x * T + 16, y * T + 16, 8, 0, 7); c.fill(); } }
      for (const e of [...G.elves, ...G.foes]) if (e.y >= N && e.y < N * 2 && !up) { const [x, y] = V.lerp(e); if (x < V.x0 || x > V.x1 || y < V.y0 || y > V.y1) continue; const p = e.sk ? elfSpr(e, 0) : foeSpr(e.k, 0); c.globalAlpha = .55; c.drawImage(p, x * T - p.w / 2, y * T - p.h * .91, p.w, p.h); c.globalAlpha = 1; c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(x * T, y * T - 52); c.lineTo(x * T + 5, y * T - 45); c.lineTo(x * T - 5, y * T - 45); c.fill(); }
    },
    putDraw(c, p, o, mark) {
      // куда достают опоры: пересчёт раз в секунду
      if (RT.t !== (G.t | 0) || RT.lv !== p.lv) { RT.t = G.t | 0; RT.lv = p.lv; RT.l = []; for (let i = 0; i < NN; i++) if (X(i) >= EDGE && X(i) < N - EDGE && Y(i) >= TOP && Y(i) < N - EDGE && sups(i).length && !(p.lv === 2 && (G.gr[i] === 4 || wet(i)))) RT.l.push(i); }
      if (p.step !== 2) { c.fillStyle = 'rgba(255,232,160,.26)'; for (const i of RT.l) c.fillRect(X(i) * T, Y(i) * T, T, T); }
      const er = new Set(o.at), br = new Set(o.bare); for (const i of o.sup || []) { const x = X(i) * T + 16, y = Y(i) * T + 16; c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 14, 0, 7); c.stroke(); }
      for (const i of p.fl) mark(X(i), Y(i), er.has(i) ? 'rgba(255,91,77,.5)' : br.has(i) ? 'rgba(255,140,90,.45)' : 'rgba(150,220,120,.5)', er.has(i) ? '#ff5b4d' : br.has(i) ? '#ff9d6a' : '#c8f0a0'); if (p.a != null) mark(X(p.a), Y(p.a), 'rgba(255,224,138,.6)', '#ffe08a');
      if (o.vt != null) { mark(X(o.vt), Y(o.vt), 'rgba(255,224,138,.75)', '#ffe08a'); const x = X(o.vt) * T + 16, y = Y(o.vt) * T + 16; c.fillStyle = '#2e1a38'; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 7, y + 5); c.lineTo(x - 7, y + 5); c.fill(); }
    },
    info(p, o, nm) { const E = G.elves.length; return { bad: '', t: `${nm}: пол ${o.fl.length}${p.lv === 2 ? '' : `, хор ${o.choir}${o.choir > E ? `, у вас ${E}` : ''}`}`, d: `${p.lv === 2 ? 'Свод держат корни' : 'Держат деревья'}: ${o.trunks}. ${o.vt != null ? 'Лестница на дереве с меткой.' : p.lv === 2 ? 'Вход из соседней норы.' : 'Вход с соседнего помоста.'} Труд ${Math.round(o.work)}.` }; },
    ui: {
      act(a, v, C) { const s = C.sel, b = s && s.t === 'bld' && byId(G.blds, s.id); if (!b || !b.lv) return; if (a === 'post') b.post = b.post ? 0 : 1; if (a === 'stone') { if (!(G.stone_n >= 2)) return C.toast('Нужно две глыбы', 'warn'); if (!b.hs) { G.stone_n -= 2; b.hs = 1; if (b.hb > 0) b.hb *= 3; } } if (a === 'span' && bridge(b, v)) C.toast('Мост намечен. Поёт один эльф с помоста.', 'good'); if (a === 'cutspan') C.sure('Распустить мост', 'Мост исчезнет, труд не вернуть.\nКто на нём стоит, спустится без ран.', 'Распустить', () => unspan(v)); if (a === 'lv') C.setLv(+v); },
      card(b) {
        const o = ok(b), n = G.elves.filter(e => e.y >= N && [...b.fl, ...b.ps].includes(ix(e.x | 0, e.y | 0))).length; if (b.lv === 2) return MODS.gnome.card(b) + card2(b, o, n); let h = b.cr ? `<div class="card flat bad"><h3>Помост трещит</h3><small>Опора пропала. Эльфы уходят.</small></div>` : '';
        if (!o) h += `<div class="card flat"><h3>Нет витка</h3><small>${b.vq != null ? `Эльфы растят новый виток: ${(b.vp || 0) * 100 | 0}%.` : 'Наверх не подняться.\nНужно взрослое дерево под полом или у края.'}</small></div>`;
        return h + `<div class="card flat"><h3>Набег</h3><small>Дозорных на помосте: до ${capOf(b)}.\nСами поднимутся эльфы с дозором 3, по «Тревоге» и остальные.\nОни стреляют вниз и не спускаются за врагом.\nВражеские стрелы: урон вдвое меньше.</small>${row(btn('post', '', b.post ? 'Дозор здесь: да' : 'Занять помост в набег', b.post ? 'sel' : ''))}</div>${bridgeCard(b)}<p>Гоблины могут залезть по опоре за 8 секунд.\nСейчас наверху: ${n}. Держат деревья: ${new Set(b.fl.flatMap(i => sups(i % NN))).size}.\nЕсли срубят опору, помост упадёт через ${CRACK} секунд.</p>`;
      }
    }
  });
}
