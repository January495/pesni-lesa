/* Песни леса: комнаты, которые игрок рисует по клеткам.
   Запись в G.blds: { k: 'room', x, y, w, h: рамка со стенами, cx, cy: середина, fl: клетки пола, ps: проходы, it: предметы, rm: назначение, ff/fp/fd: пол }.
   Стены лежат в G.wall с пометкой hs (номер комнаты) и видом k: 't' ствол, 'b' плетень, 'c' колонна, 'g' калитка.
   Предмет: { id, k, i: клетка, p: песня, q: работа 0..3, by, bn, y }. Поля as, cv, gp, bt считает calc(). */
{
  const X = i => i % N, Y = i => i / N | 0, D4 = dirs(4), D8 = dirs(8);
  const near8 = i => D8.map(d => i + d).filter(j => j >= 0 && (j / NN | 0) === (i / NN | 0) && Math.abs(X(j) - X(i)) < 2), near4 = i => D4.map(d => i + d).filter(j => j >= 0 && (j / NN | 0) === (i / NN | 0) && Math.abs(X(j) - X(i)) < 2);
  const far = (a, b) => Math.hypot(X(a) - X(b), Y(a) % N - Y(b) % N), pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const LAB = { t: 3, b: 2, c: 4, g: 4 }, HP = { oak: 100, birch: 55, apple: 75 }, REACH = { oak: 3, birch: 2, apple: 2 }, EDGE = 4, BIG = 81;
  const QN = ['кривая работа', 'простая работа', 'ладная работа', 'дивная работа'], QB = [-.5, 0, .5, 1], ART = [-2, 1, 2, 4];
  const ROLE = { home: ['Дом', 4], hall: ['Зал', 25], store: ['Склад', 6], none: ['Пусто', 1] };
  /* предметы: w, h размер, l труд, d что даёт, g группа, btw красота, pass проход не закрывает */
  const IT = {
    bed: { n: 'Ложе', w: 1, l: 5, g: 'home', beds: 1, d: 'Место для сна: 1.\nПола нужно: от 3 клеток на ложе, комната от 4.' },
    dbed: { n: 'Двойное ложе', w: 2, l: 9, g: 'home', beds: 2, d: 'Места для сна: 2.\nНастроение пары: +1.' },
    chest: { n: 'Ларь', w: 1, l: 5, g: 'home', d: 'Сон в этом доме: на 10% быстрее.' },
    table: { n: 'Столик', w: 1, l: 5, g: 'home', seats: 2, d: 'Мест за столом: 2, рядом нужны сиденья.\nНастроение после еды за столом: +2 на месяц.' },
    tab2: { n: 'Стол', w: 2, l: 8, g: 'home', seats: 4, d: 'Мест за столом: 4, рядом нужны сиденья.\nНастроение после еды за столом: +2 на месяц.' },
    stool: { n: 'Сиденье', w: 1, l: 3, g: 'home', pass: 1, d: 'Место у стола.' },
    mush: { n: 'Грибной фонарь', w: 1, l: 4, g: 'deco', bt: .5, lit: 1, d: 'Красота комнаты: +0,5.\nНочью светло.' },
    pot: { n: 'Кадка с цветком', w: 1, l: 3, g: 'deco', bt: .5, pass: 1, seed: 1, d: 'Красота комнаты: +0,5.\nЦена: 1 семя.' },
    seat: { n: 'Круг сидений', w: 2, h: 2, l: 20, g: 'hall', d: 'Делает комнату залом собраний.\nПола нужно: от 25 клеток.\nНастроение всех: от +4 до +10.\nВ тесном зале меньше: нужно 3 клетки на эльфа, но не больше 75.' },
    shelf: { n: 'Полка для еды', w: 1, l: 4, g: 'store', food: 60, d: 'Запас еды: +60.' },
    rack: { n: 'Полка для вина', w: 1, l: 4, g: 'store', wine: 30, d: 'Запас вина: +30 мер.' }
  };
  const SHF = { rack: 'wine', sraw: 'raw', sgear: 'gear' };
  const list = () => G.blds.filter(b => b.k === 'room'), live = b => b.st === 'done', cellsIt = (k, i) => { const q = IT[k], o = []; for (let y = 0; y < (q.h || 1); y++) for (let x = 0; x < q.w; x++) o.push(i + x + y * N); return o; };
  const wallsOf = b => { const o = [], id = b.id, W = G.wall; for (const i in W) { const w = W[i]; if (w.hs === id) o.push([+i, w]); } return o; };
  /* все стены разом по комнатам: один проход вместо прохода на каждую. st: только недоделанные */
  const wallsBy = st => { const m = new Map(), W = G.wall; for (const i in W) { const w = W[i]; if (!w.hs || st && w.st === 'done') continue; const l = m.get(w.hs); l ? l.push([+i, w]) : m.set(w.hs, [[+i, w]]); } return b => m.get(b.id) || []; };

  /* ---------- Замысел ---------- */
  const covers = (sup, i) => { for (const s of sup) if (far(s[0], i) <= s[1] + .5) return true; return false; };
  const badTree = t => t.gd ? 'Здесь спит страж' : t.vt ? 'По этому дереву идёт виток' : t.anc ? 'Именное древо в дом не пойдёт' : t.wv ? memNo(t) : t.mem ? `Это Древо памяти: ${t.mem}. Его не трогают` : t.br || t.or ? 'Это дерево занято: растит вещь или руду' : '';
  /* труд крыши считают по прежнему хору, он идёт в цену комнаты; сама крыша на земле появляется без песни */
  const choirN = n => n <= 9 ? 2 : 1 + Math.floor(n / 4);
  /* Дерево на полу или на месте двери не губят: ему поют, и оно уходит к стенам (Егор, 28.12.2026). b.tgo: [{ i откуда, to куда, p песня 0..1, n труд }].
     Само дерево до конца пути числится в клетке i, рисунок ведёт walks(). Если дерево погибло, запись пропадает сама. */
  const goer = m => { const t = G.tree[m.i]; return !!t && !t.o; }, mvs = b => b.tgo ? b.tgo.filter(goer) : [], mvAt = (b, i) => mvs(b).find(m => m.i === i), mvTo = (b, i) => mvs(b).find(m => m.to === i), HEAVY = t => t.g >= 2 ? 3 : t.g >= 1 ? 1.5 : .8;
  const rT = t => t.g >= 2 ? 4 : REACH[t.s];
  /* куда уйдут деревья l: сначала пустые места стволов в стене, потом плетень, потом земля снаружи. Именное дерево эльфа в стену не идёт. Кому места нет, остаётся колонной */
  function goals(l, F, R, ov, sp, out) {
    const mv = [], stay = [], U = new Set(), seat = k => [...R.keys()].filter(j => R.get(j) === k && !(G.tree[j] && !G.tree[j].o)), T1 = seat('t').filter(j => !ov[j]), B1 = seat('b').filter(j => !ov[j]), doors = new Set([...R.keys()].filter(j => 'pgy'.includes(R.get(j) || '-')).flatMap(near4));
    const near = (a, i, ok) => { let r = -1, bd = 1e9; for (const j of a) { if (U.has(j) || !ok(j)) continue; const d = far(i, j); if (d < bd) { bd = d; r = j; } } return r; };
    const land = i => { const o = []; for (let y = Y(i) - 9; y <= Y(i) + 9; y++) for (let x = X(i) - 9; x <= X(i) + 9; x++) { if (x < 2 || y < 2 || x > N - 3 || y > N - 3) continue; const j = ix(x, y); if (!F.has(j) && !R.has(j) && !doors.has(j) && free(j) && !(G.pth && G.pth[j]) && !(G.pthp && G.pthp[j]) && !(G.wp || []).some(w => w.i === j)) o.push(j); } return o; };
    // кто ближе к стене, выбирает первым
    const d0 = i => { let d = 1e9; for (const j of R.keys()) d = Math.min(d, far(i, j)); return d; };
    for (const [i] of l.map(i => [i, d0(i)]).sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
      const t = G.tree[i], r = rT(t), wall = !t.lf, reach = j => r >= REACH[sp] || out(j, r, mv); let j = wall ? near(T1, i, reach) : -1; if (j < 0 && wall) j = near(B1, i, () => true); if (j < 0) j = near(land(i), i, () => true);
      if (j < 0) { stay.push(i); continue; } U.add(j); mv.push([i, j]); if (R.get(j) === 'b') R.set(j, 't');
    }
    return { mv, stay };
  }
  /* p: { fl: клетки, co: колонны, ov: { клетка: вид }, sp }. Возвращает раскладку контура и счёт */
  function plan(p) {
    if (p.lv) return MODS.crown.plan(p);
    const F = new Set(p.fl), o = { err: '', at: [], fl: [], co: [], ring: [], bare: [], seeds: 0, ok: 0, young: 0, mv: [] }, go1 = [], no = (i, t) => { o.err ||= t; o.at.push(i); };
    if (!F.size) { o.err = p.wa && p.wa.length ? p.open || 'Контур не замкнут' : 'Нарисуйте стены комнаты'; return o; } o.err = MODS.years.no('build'); if (F.size > BIG) no(p.fl[0], `Комната слишком большая: до ${BIG} клеток`);
    for (const i of F) {
      const x = X(i), y = Y(i), t = G.tree[i]; if (x < EDGE || y < EDGE || x >= N - EDGE || y >= N - EDGE) { no(i, 'Слишком близко к опушке'); continue; }
      if (G.gr[i] >= 2) no(i, G.gr[i] === 4 ? 'Здесь камень' : 'Здесь вода'); else if (occ[i]) no(i, 'Место занято'); else if (DV[i]) no(i, DEC_NO); else if (WK[i]) no(i, 'Здесь стена'); else if (G.crop[i]) no(i, 'Здесь грядка');
      const keep = p.co && p.co.includes(i); if (t && !t.o) { const e = badTree(t); if (e) no(i, e); if (e || keep || CRN && MODS.crown.need([i])) o.co.push(i); else { go1.push(i); o.fl.push(i); } } else if (keep) o.co.push(i); else o.fl.push(i);
    }
    { const s = [o.fl[0]], v = new Set(s); while (s.length) for (const j of near4(s.pop())) if (F.has(j) && !v.has(j)) { v.add(j); s.push(j); } if (o.fl.length && o.fl.some(i => !v.has(i))) no(o.fl.find(i => !v.has(i)), p.wa ? 'Стена делит пол на части. Рисуйте комнаты по одной' : 'Пол разорван: соедините клетки'); }
    const R = new Map(), ov = p.ov || {}; for (const i of F) for (const j of near4(i)) if (!F.has(j) && !R.has(j)) R.set(j, ''); const W = !!p.wa; if (W) for (const j of p.wa) if (!F.has(j) && !R.has(j) && !G.wall[j]) R.set(j, '');
    for (const j of R.keys()) {
      const w = G.wall[j], t = G.tree[j], x = X(j), y = Y(j);
      if (w) { if (w.br) no(j, 'Здесь мост'); R.set(j, w.hs ? 'x' : 'f'); continue; }
      if (DV[j]) { no(j, DEC_NO); continue; }
      if (occ[j]) { const b = byId(G.blds, occ[j]); if (b && b.k === 'room' && b.ps.includes(j)) R.set(j, 'y'); else no(j, b && b.k === 'room' ? 'Комнатам нужна общая стена: отступите на клетку' : 'Стена упирается в здание'); continue; }
      if (G.gr[j] === 4) { R.set(j, 'r'); continue; } if (G.gr[j] >= 2) { no(j, 'Стена попадает в воду'); continue; } if (G.crop[j]) { no(j, 'Стена попадает на грядку'); continue; }
      if (x < EDGE - 1 || y < EDGE - 1 || x > N - EDGE || y > N - EDGE) { no(j, 'Слишком близко к опушке'); continue; }
      if (t && !t.o) { const e = badTree(t); if (e) { no(j, e); continue; } }
      if (ov[j] && near4(j).some(z => F.has(z))) R.set(j, ov[j]); else if (t && !t.o) R.set(j, 't');
    }
    const op1 = p.wl === 'o', open = j => 'pgy'.includes(R.get(j) || '-') || R.get(j) === 'x' && G.wall[j].gate;
    // дверь ставит только игрок (Егор, 27.12.2026); комната без двери разрешена, o.nd просит предупредить
    const arc = j => G.arch && R.get(j) === 'y' && G.arch[j];
    const hard = j => { const k = R.get(j), w = G.wall[j]; return k === 't' || k === 'r' || arc(j) || o.co.includes(j) || !!w && !w.gate && w.k !== 'b'; };
    // стены рисовал игрок: плетень между стволами, у каждого плетня ствол рядом, стволы держат и крышу
    if (W) {
      const Z = [...R.keys()].filter(j => !R.get(j)), rch = j => { const t = G.tree[j]; return (t && !t.o ? t.g >= 2 ? 4 : REACH[t.s] : REACH[p.sp]) + .5; }; for (const j of Z) R.set(j, 'b');
      const bs = () => [...R.keys()].filter(j => R.get(j) === 'b' && !near8(j).some(hard)), sp0 = () => { const s = []; for (const j of R.keys()) if (hard(j) && R.get(j) !== 'r') s.push([j, arc(j) ? arc(j).r : G.wall[j] ? G.wall[j].old ? 4 : REACH[G.wall[j].sp] : rch(j) - .5]); for (const j of o.co) s.push([j, rch(j) - .5]); return s; };
      for (let n = 0; n < 200; n++) { const U = new Set(bs()), S = sp0(), O = o.fl.filter(i => !covers(S, i)); if (!U.size && !O.length) break; let c = -1, cv = 0; for (const j of Z) if (R.get(j) === 'b') { const v = (U.has(j) ? 1 : 0) + near8(j).filter(z => U.has(z)).length + O.filter(i => far(i, j) <= rch(j)).length * .5; if (v > cv) { cv = v; c = j; } } if (c < 0) break; R.set(c, 't'); }
    }
    // между стволами плетень: двух плетней подряд не бывает
    const soft = j => 'bpgy'.includes(R.get(j) || '-'), q = [...R.keys()].filter(j => R.get(j)), seen = new Set(q); if (!q.length) q.push(R.keys().next().value);
    for (let n = 0; n < q.length; n++) { const j = q[n]; if (!R.get(j)) R.set(j, near8(j).some(z => R.has(z) && soft(z)) ? 't' : 'b'); for (const z of near8(j)) if (R.has(z) && !seen.has(z)) { seen.add(z); q.push(z); } }
    for (const j of R.keys()) if (!R.get(j)) R.set(j, near8(j).some(z => R.has(z) && soft(z)) ? 't' : 'b');
    { const l = [...R.keys()].filter(j => R.get(j) === 'b' && !near8(j).some(hard)); if (l.length) no(l[0], 'Плетню нужен ствол рядом'); }
    if (op1) for (const j of R.keys()) if (R.get(j) === 'b' && !ov[j]) R.set(j, 'p');
    o.nd = ![...R.keys()].some(open);
    { const l = [...R].filter(q => q[1] === 'p' && G.tree[q[0]]).map(q => q[0]); if (CRN && l.length && MODS.crown.need(l)) no(l[0], 'Это дерево держит помост, дверь здесь не сделать'); }
    for (const [j, k] of R) if ('pgb'.includes(k || '-') && G.tree[j] && !G.tree[j].o) go1.push(j);
    if (go1.length) { // берёза на месте дуба держит меньше: в такую клетку она идёт, только если крыша не пострадает
      const sp1 = (skip, r, mv) => { const s = o.co.map(i => [i, G.tree[i] && !G.tree[i].o ? rT(G.tree[i]) : REACH[p.sp]]), M = new Map(mv.map(m => [m[1], rT(G.tree[m[0]])])); for (const [j, k] of R) { const t = G.tree[j], w = G.wall[j]; if (k === 't') s.push([j, j === skip ? r : M.get(j) || (t && !t.o ? rT(t) : REACH[p.sp])]); else if (arc(j)) s.push([j, arc(j).r]); else if (w && !w.gate && w.k !== 'b') s.push([j, w.old ? 4 : REACH[w.sp]]); } return s; };
      const hole = s => o.fl.filter(i => !covers(s, i)).length, h0 = hole(sp1(-1, 0, [])), q = goals(go1, F, R, ov, p.sp, (j, r, mv) => hole(sp1(j, r, mv)) <= h0); o.mv = q.mv; for (const i of q.stay) if (F.has(i)) { o.co.push(i); o.fl = o.fl.filter(j => j !== i); }
    }
    const inc = new Map(o.mv.map(m => [m[1], G.tree[m[0]]])), sup = []; for (const [j, k] of R) { o.ring.push([j, k]); const t = inc.get(j) || G.tree[j], w = G.wall[j]; if (k === 't') sup.push([j, t && !t.o ? t.g >= 2 ? 4 : REACH[t.s] : REACH[p.sp]]); else if (arc(j)) sup.push([j, arc(j).r]); else if (w && !w.gate && w.k !== 'b') sup.push([j, w.old ? 4 : REACH[w.sp]]); }
    for (const i of o.co) { const t = G.tree[i]; sup.push([i, t && !t.o ? t.g >= 2 ? 4 : REACH[t.s] : REACH[p.sp]]); }
    o.bare = o.fl.filter(i => !covers(sup, i));
    for (const i of [...o.co, ...o.ring.filter(z => z[1] === 't').map(z => z[0])]) { const t = inc.get(i) || G.tree[i]; !t || t.o ? o.seeds++ : t.g >= 1 ? o.ok++ : o.young++; }
    o.choir = 0; o.trunks = o.seeds + o.ok + o.young; const ks = o.ring.map(z => z[1]); o.lab = o.co.length * 4 + ks.reduce((s, k) => s + (LAB[k] || 0), 0); o.work = 2.5 * o.fl.length * Math.sqrt(choirN(o.fl.length));
    return o;
  }
  /* колонны там, куда не достают кроны стен */
  function columns(p) { if (p.lv) return []; const co = (p.co || []).slice(); for (let n = 0; n < 12; n++) { const o = plan({ ...p, co }); if (!o.bare.length) break; const r = REACH[p.sp] + .5; let b = -1, bv = -1e9; const mx = p.fl.reduce((s, i) => s + X(i), 0) / p.fl.length, my = p.fl.reduce((s, i) => s + Y(i), 0) / p.fl.length; for (const i of o.fl) { const v = o.bare.filter(j => far(i, j) <= r).length * 10 - Math.hypot(X(i) - mx, Y(i) - my) - (near4(i).some(j => o.ring.some(z => z[0] === j && 'pg'.includes(z[1]))) ? 30 : 0) + (G.tree[i] && !G.tree[i].o ? 5 : 0); /* колонной лучше станет дерево, которое уже здесь */ if (v > bv) { bv = v; b = i; } } if (b < 0) break; co.push(b); } return co; }
  function make(p) {
    if (p.lv) return MODS.crown.make(p);
    const o = plan(p); if (o.err || o.bare.length || o.fl.length < 1) return null; const id = G.nid++, all = [...p.fl, ...o.ring.map(z => z[0])], xs = all.map(X), ys = all.map(Y), x = Math.min(...xs), y = Math.min(...ys);
    const mx = o.fl.reduce((s, i) => s + X(i), 0) / o.fl.length, my = o.fl.reduce((s, i) => s + Y(i), 0) / o.fl.length, m = o.fl.slice().sort((a, b) => Math.hypot(X(a) - mx, Y(a) - my) - Math.hypot(X(b) - mx, Y(b) - my) || a - b)[0];
    const b = { id, k: 'room', x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1, cx: X(m) + .5, cy: Y(m) + .5, st: 'grow', p: 0, hp: 300, sp: p.sp, fl: o.fl, ps: o.ring.filter(z => z[1] === 'p').map(z => z[0]), ol: o.ring.filter(z => z[1] === 'x' || z[1] === 'f').map(z => z[0]), it: [], rm: p.rm || 'none', lab: Math.round(o.lab + o.work) };
    const go2 = new Set(o.mv.map(m => m[0])); if (o.mv.length) b.tgo = o.mv.map(([i, to]) => ({ i, to, p: 0, n: HEAVY(G.tree[i]) }));
    for (const [i, k] of [...o.co.map(i => [i, 'c']), ...o.ring]) {
      if (!LAB[k]) { const t = G.tree[i]; if (k === 'p' && t && !go2.has(i)) G.tree[i] = null; continue; } let t = G.tree[i]; const tr = k === 't' || k === 'c';
      if (tr) { if (!t || t.o) t = G.tree[i] = { s: p.sp, g: 0, hp: 1, o: 1 }; else if (t.g < 1) t.pl = 1; } else if (t && !go2.has(i)) { G.tree[i] = null; }
      G.wall[i] = { hs: id, s: 0, k, sp: tr ? t.s : p.sp, st: 'grow', p: 0, hp: 0, mh: 0, gate: k === 'g' ? 1 : 0, old: tr && t.g >= 2 ? 1 : 0 };
    }
    for (const i of o.fl) if (G.tree[i] && !go2.has(i)) G.tree[i] = null;
    reocc(); // дикие кусты с пола и из-под стен пересаживают на ближайшее свободное место
    { const A = new Set(all); for (const w of G.wp || []) if (A.has(w.i)) { let bi = -1, bd = 1e9; G.blds.push(b); reocc(); for (let i = 0; i < N * N; i++) { const d = far(i, w.i); if (d < bd && d > 0 && X(i) > 3 && Y(i) > 3 && X(i) < N - 4 && Y(i) < N - 4 && free(i) && !A.has(i) && !G.wp.some(q => q.i === i)) { bd = d; bi = i; } } G.blds.pop(); if (bi >= 0) w.i = bi; } }
    G.blds.push(b); reocc(); if (p.rm && p.rm !== 'none') furnish(b, p.rm); return b;
  }

  /* ---------- Счёт ---------- */
  const share = i => list().filter(b => b.ol.includes(i));
  const roof = b => { if (b.lv) return 1; const s = []; for (const k in G.wall) { const i = +k, w = G.wall[k]; if (w.st !== 'done' || w.br || w.gate || w.k === 'b') continue; if (X(i) < b.x - 4 || X(i) > b.x + b.w + 4 || Y(i) < b.y - 4 || Y(i) > b.y + b.h + 4) continue; s.push([i, w.old ? 4 : REACH[w.sp] || 2]); } for (const k in G.arch) s.push([+k, G.arch[k].r]); return b.fl.filter(i => covers(s, i)).length / b.fl.length; };
  /* что даёт комната: пересчёт только при перемене */
  function calc(b) {
    const it = b.it.filter(q => q.p >= 1), cnt = k => it.filter(q => q.k === k).length, was = b.as; b.cv = Math.round(roof(b) * 100) / 100; b.gp = wallsOf(b).filter(q => q[1].st === 'gap').length; b.nd = noWay(b);
    b.as = {}; if (live(b) && b.nd !== 1) { if (b.fl.length >= 4 && it.some(q => IT[q.k].beds)) b.as.bed = 1; if (cnt('seat') && b.fl.length >= 25) b.as.hall = 1; if (cnt('shelf')) b.as.food = 1; if (cnt('rack')) b.as.wine = 1; for (const q of it) if (IT[q.k].as && b.fl.length >= IT[q.k].min) b.as[IT[q.k].as] = 1; }
    // красота: всё, кроме скульптур и образов, вместе даёт не больше половины нужного
    const P = [], n = 2 + b.fl.length / 8, add = (t, v) => { if (v) P.push([t, v]); }, W = wallsOf(b), col = W.filter(q => q[1].k === 'c').length, old = W.filter(q => q[1].old).length;
    add('Колонны', Math.min(4, col)); add('Вековые стволы', Math.min(3, old)); add('Раненые стволы', -W.filter(q => q[1].st === 'done' && q[1].hp < q[1].mh * .5 || q[1].st === 'gap').length); if (b.fd === 'root') add('Пол из корней', 1); if (b.lv && b.as.hall) b.lv > 1 ? add('Темно и низко', -2) : add('Вид с высоты', 2);
    { let v = 0, bad = 0; /* кривая работа отдельной строкой: иначе ноль нечем объяснить */ const c = {}; for (const q of it) if (!(q.k === 'stand' && !MODS.handy.stands(q)) && (c[q.k] = (c[q.k] || 0) + 1) < 4) { const m = IT[q.k].flat ? 0 : QB[q.q || 0]; v += (IT[q.k].bt || 0) + (q.k === 'stand' && MODS.handy.stands(q) ? 2 : 0) + Math.max(0, m); bad -= Math.min(0, m); } add('Мебель и огни', Math.round(v * 10) / 10); add('Кривая работа', -Math.round(bad * 10) / 10); }
    let v = P.reduce((s, q) => s + q[1], 0); const over = v > n / 2; if (over) v = n / 2;
    for (const a of G.bty && G.bty.art || []) if (a.rm === b.id) { add(`Образ «${a.t}»`, ART[a.q]); v += ART[a.q]; }
    for (const q of it) if (q.k === 'statue') { const z = Math.min(3, q.q + (q.who && b.as.temple && it.some(a => a.k === 'altar' && a.ded === 'dead') ? 1 : 0)); add(q.t || 'Скульптура', ART[z]); v += ART[z]; }
    if (b.dr) { add('Детский рисунок', 1); v += 1; }
    b.bt = { v: Math.round(v * 10) / 10, n: Math.round(n * 10) / 10, P, over, l: v < n / 2 ? 0 : v < n ? 1 : v < n * 1.5 ? 2 : 3 };
    if (b.as.hall && !(was && was.hall) && !G.hallF && !G.blds.some(q => q.k === 'hall' && q.st === 'done')) { G.hallF = 1; G.fame += 10; say('У рощи появился зал собраний. Слава +10.', 'good', b.cx, b.cy); }
  }
  const BT = ['голо', 'опрятно', 'красиво', 'дивно'];
  const bedsR = b => { if (!live(b) || !b.as || !b.as.bed) return 0; return MODS.homes.slots(b, Math.min(Math.floor(b.fl.length / 3), b.it.reduce((s, q) => s + (q.p >= 1 && IT[q.k].beds || 0), 0))); };
  const cap = k => list().reduce((s, b) => s + (live(b) && b.nd !== 1 && !(k === 'food' && b.bait) ? b.it.reduce((z, q) => z + (q.p >= 1 && IT[q.k][k] || 0), 0) : 0), 0);
  const name = b => { const n = name0(b); return b.lv && !b.nm && !n.includes(':') && n !== 'Помост' && n !== 'Нора' ? `${n} в ${b.lv > 1 ? 'корнях' : 'кроне'}` : n; }, name0 = b => { if (b.nm) return b.nm; if (b.lv && b.rm === 'none' && !b.it.length) return b.lv > 1 ? 'Нора' : 'Помост'; if (b.rm === 'grib' && !(b.as && Object.keys(b.as).length)) return 'Грибница'; const a = b.as || {}, l = G.elves.filter(e => e.home === b.id); return a.hall ? 'Зал собраний' : a.temple ? 'Храм' : a.kitchen ? 'Кухня с очагом' : a.loom ? 'Ткацкая' : a.carve ? 'Мастерская ваятеля' : a.amber ? 'Янтарная' : a.rune ? 'Рунная' : a.books ? 'Библиотека' : a.winery ? 'Винодельня' : a.vines ? 'Мастерская лиан' : a.stall ? 'Торговый навес' : a.bed ? l.length && l.length < 3 ? `Дом: ${l.map(e => e.n).join(' и ')}` : 'Жилой дом' : a.food || a.wine ? 'Склад' : { home: 'Дом', hall: 'Зал собраний', store: 'Склад', kitchen: 'Кухня с очагом', loom: 'Ткацкая', carve: 'Мастерская ваятеля', amber: 'Янтарная', rune: 'Рунная', books: 'Библиотека', stall: 'Торговый навес', temple: 'Храм', winery: 'Винодельня', vines: 'Мастерская лиан' }[b.rm] || 'Комната'; };
  const hallV = () => { if (G.blds.some(b => b.k === 'hall' && b.st === 'done')) return 10; let v = 0; for (const b of list()) if (live(b) && b.as && b.as.hall && MODS.crown.ok(b)) v = Math.max(v, Math.round((4 + [0, 2, 4, 6][b.bt.l]) * Math.min(1, b.fl.length / Math.min(75, 3 * G.elves.length)))); return v; };

  /* ---------- Мебель ---------- */
  const hung = k => k === 'drape' || k === 'tape'; // висит на верхней стене, пол свободен
  const used = b => { const s = new Map(); for (const q of b.it) if (!hung(q.k)) for (const c of cellsIt(q.k, q.i)) s.set(c, q); for (const a of G.bty && G.bty.art || []) if (a.rm === b.id) s.set(ix(a.x | 0, a.yy | 0), a); return s; };
  /* можно ли поставить: место, материал и подход ко всему, что внутри */
  function cant1(b, k, i, skip) {
    const cs = cellsIt(k, i), U = used(b); if (skip) for (const [c, q] of U) if (q === skip) U.delete(c); if (cs.some((c, n) => !b.fl.includes(c) || Math.abs(X(c) - X(i)) > 2)) return 'Предмет ставят на пол комнаты'; { const z = MODS.handy.cant(b, k, skip); if (z) return z; }
    if (b.vq != null && cs.includes(b.vq + b.lv * NN)) return 'Здесь вырастет виток'; if (b.lv && k === 'hearth') return b.lv > 1 ? 'Под землёй очаг не поставить: будет дымно' : 'В кроне очаг не поставить: будет пожар'; if (b.lv && k === 'stall') return 'Гости сюда не дойдут'; if (k === 'stall' && b.ps.length < 3) return `Прилавку нужно 3 двери в комнате, есть ${b.ps.length}`; if (k === 'myc' && b.lv !== 2) return 'Грибная грядка растёт только в норе';
    if (hung(k)) return b.it.some(q => hung(q.k) && q.i === i && q !== skip) ? k === 'drape' && b.it.some(q => q.k === k && q.i === i) ? 'Полог здесь уже висит' : 'На этой стене уже висит полотно' : G.wall[i - N] ? '' : `${IT[k].n.split(' ').pop().replace(/^п/, 'П')} вешают на верхнюю стену`; if (cs.some(c => U.has(c))) return 'Клетка занята';
    const blk = new Set(); for (const [c, q] of U) if (!(q.k && IT[q.k] && IT[q.k].pass)) blk.add(c); if (!IT[k] || !IT[k].pass) cs.forEach(c => blk.add(c));
    const F = new Set(b.fl), door = [...b.ps, ...(b.lv ? [] : doorsOf(b)), ...(b.jn || []), ...wallsOf(b).filter(q => q[1].gate).map(q => q[0]), ...b.ol.filter(j => G.wall[j] && G.wall[j].gate)].flatMap(near4).filter(j => F.has(j)), s = door.filter(j => !blk.has(j)), v = new Set(s); if (door.length && !s.length) return 'Предмет закроет дверь'; if (!door.length) { const j = b.fl.find(z => !blk.has(z)); if (j == null) return 'Нужно оставить проход'; s.push(j); v.add(j); }
    const walk = (from, stop) => { const r = new Set(from), q = [...from]; while (q.length) for (const j of near4(q.pop())) if (F.has(j) && !stop(j) && !r.has(j)) { r.add(j); q.push(j); } return r; }, was = [...U].filter(([, q]) => !(q.k && IT[q.k] && IT[q.k].pass)).map(z => z[0]), old = new Set(was);
    for (const j of walk(s, j => blk.has(j))) v.add(j);
    /* угол, отрезанный колоннами или старой мебелью, не мешает: важен только новый отрез */
    const v0 = walk(door.length ? door.filter(j => !old.has(j)) : s, j => old.has(j)); if (b.fl.some(j => !blk.has(j) && !v.has(j) && v0.has(j))) return 'Предмет перегородит комнату'; const all = [...b.it.filter(q => q !== skip && !hung(q.k)).map(q => cellsIt(q.k, q.i)), cs]; if (all.some(l => !l.some(c => v.has(c) || near4(c).some(j => v.has(j))))) return 'К предмету не будет подхода'; return '';
  }
  function put1(b, k, i) { const e = cant1(b, k, i); if (e) return e; b.it.push({ id: G.nid++, k, i, p: 0, q: 1 }); return ''; }
  const LAY = {
    home: b => { const n = Math.min(Math.floor(b.fl.length / 3), 8); return [...Array(Math.max(1, b.fl.length < 12 ? Math.min(2, n) : n)).fill('bed'), 'chest', 'table', 'stool', 'stool', 'mush', ...b.fl.length > 14 ? ['table', 'stool', 'stool', 'mush', 'pot'] : []]; },
    hall: b => ['seat', 'mush', 'mush', 'pot', 'pot', 'tab2', 'stool', 'stool', 'stool', ...b.fl.length > 35 ? ['tab2', 'stool', 'stool', 'stool', 'mush', 'pot'] : []],
    store: b => Array(Math.ceil(b.fl.length * .6)).fill('shelf')
  };
  /* чего в этой комнате не бывает: такое в списке не показываем */
  const back1 = p => p.hs && p.hs.length ? [['v', 'undo', 'Шаг назад', 'Исправить']] : [];
  /* Двери. Дверь ставят в любую стену, растущую и готовую (Егор, 27.12.2026). Это клетка прохода в b.ps, у соседей она общая.
     Ствол расступается аркой и дальше держит крышу: G.arch = { клетка: { r: вылет кроны, sp, old, g } } */
  const isDoor = i => list().some(q => !q.lv && q.ps.includes(i)) || !!(G.wall[i] && G.wall[i].gate), touch4 = i => list().filter(q => !q.lv && near4(i).some(j => q.fl.includes(j))), doorsOf = b => { const P = new Set(); for (const q of list()) if (!q.lv) for (const i of q.ps) P.add(i); return [...new Set(b.fl.flatMap(near4))].filter(i => P.has(i) || !!(G.wall[i] && G.wall[i].gate)); };
  /* можно ли выйти наружу: 0 да, 1 двери нет, 2 двери есть, но ведут в тупик */
  function noWay(b) {
    if (b.lv) return 0; const D = doorsOf(b); if (!D.length) return 1; const v = new Set([b]), q = [b];
    while (q.length) { const c = q.pop(); for (const i of c === b ? D : doorsOf(c)) for (const j of near4(i)) { if (c.fl.includes(j)) continue; const n = touch4(i).find(z => z.fl.includes(j)); if (!n) { if (pass(X(j), Y(j)) && !(G.wall[j] && G.wall[j].st !== 'done')) return 0; } else if (!v.has(n)) { v.add(n); q.push(n); } } }
    return 2;
  }
  const isWall = i => isDoor(i) || !!G.wall[i] && !G.wall[i].br && G.wall[i].k !== 'c';
  function doorErr(b, i) {
    const w = G.wall[i], T = touch4(i); if (isDoor(i)) { if (!w && b && !T.includes(b)) return 'Дверь ставят на стену этой комнаты'; return w ? 'Это калитка: она запирается в тревогу, её не убрать' : ''; }
    if (!w) return G.gr[i] === 4 ? 'Это скала, дверь в ней не вырастить' : list().some(q => q.fl.includes(i)) ? 'Это пол. Коснитесь стены' : 'Дверь ставят на стену'; if (w.br) return 'Здесь мост'; if (w.k === 'c') return 'Это колонна, она держит крышу';
    if (b && w.hs !== b.id && !b.ol.includes(i)) return 'Дверь ставят на стену этой комнаты'; if (!w.hs) return w.tg ? 'Здесь уже калитка' : ''; if (!T.length || b && !T.includes(b)) return 'Это угол. Возьмите стену рядом';
    if (CRN && MODS.crown.need([i])) return 'Это дерево держит помост'; if (T.some(q => q.it.some(t => hung(t.k) && t.i - N === i))) return 'Здесь висит полог. Сначала уберите его';
    return '';
  }
  /* предмет у новой двери сам отходит: намеченное расставляем заново, готовое двигаем или меняем местами с сиденьем либо кадкой */
  function makeWay(q, i) {
    const c = near4(i).filter(j => q.fl.includes(j)), at = () => { const U = used(q), f = z => !z || z.k && IT[z.k] && IT[z.k].pass; return c.some(j => f(U.get(j))) ? null : U.get(c[0]); };
    let t = at(); if (!t) return 0; if (q.it.some(z => z.au && !z.p && !z.pd)) { const was = q.it, l = was.map(z => z.k); q.it = was.filter(z => !z.au || z.p || z.pd); furnish(q, '', l); /* расставляем то же самое: убранное не возвращаем, намеченное не теряем */ if (q.it.length < was.length) q.it = was; else if (!(t = at())) return 1; }
    if (!t.k || !IT[t.k]) return -1; const o = t.i, by = (x, y) => far(x, o) - far(y, o) || x - y, l = q.fl.filter(j => !cant1(q, t.k, j, t)).sort(by); if (l.length) { t.i = l[0]; return 1; }
    if ((IT[t.k].w || 1) < 2) for (const z of q.it.filter(z => IT[z.k].pass).sort((x, y) => by(x.i, y.i))) { const a = z.i; z.i = o; if (!cant1(q, t.k, a, t)) { t.i = a; return 1; } z.i = a; }
    return -1;
  }
  /* клетка без стены у пола или на углу готовой либо растущей комнаты: её можно дорастить без нового контура */
  const touch8 = i => list().filter(q => !q.lv && near8(i).some(j => q.fl.includes(j)));
  const fixErr = i => { const t = G.tree[i]; return G.gr[i] === 4 ? 'Здесь скала, она и служит стеной' : G.gr[i] >= 2 ? 'Стена попадает в воду' : occ[i] ? 'Место занято' : DV[i] ? DEC_NO : G.crop[i] ? 'Стена попадает на грядку' : t && !t.o ? badTree(t) : ''; };
  /* дыра у пола это пролом, угол просто растёт. door: игрок отметил здесь дверь */
  function sew(i, door) {
    const T = touch4(i), A = T.length ? T : touch8(i), b = A[0]; if (!b) return null; const t = G.tree[i], live1 = t && !t.o;
    if (door && T.length) { G.tree[i] = null; b.ps.push(i); for (const q of T) makeWay(q, i); }
    else { if (!live1) G.tree[i] = null; G.wall[i] = { hs: b.id, s: 0, k: live1 ? 't' : 'b', sp: live1 ? t.s : b.sp, st: T.length && live(b) ? 'gap' : 'grow', p: 0, hp: 0, mh: 0, gate: 0, old: live1 && t.g >= 2 ? 1 : 0 }; for (const q of A) if (q !== b && !q.ol.includes(i)) q.ol.push(i); }
    reocc(); for (const q of A) { calc(q); crownTime(q); } return b;
  }
  let moved = 0;
  /* b можно не называть: тогда дверь ставят в любую стену, чья бы она ни была */
  function setDoor(b, i) {
    const e = doorErr(b, i); if (e) return e; const T = touch4(i), w = G.wall[i]; moved = 0; b = b || T.find(q => w && w.hs === q.id) || T[0];
    if (isDoor(i)) {
      const a = G.arch && G.arch[i]; for (const q of list()) if (!q.lv) q.ps = q.ps.filter(j => j !== i); if (a) { delete G.arch[i]; G.tree[i] = { s: a.sp, g: Math.max(.5, Math.min(1, a.g)), hp: 1, pl: 1 }; }
      G.wall[i] = { hs: b.id, s: 0, k: a ? 't' : 'b', sp: a ? a.sp : b.sp, st: 'grow', p: 0, hp: 0, mh: 0, gate: 0, old: a && a.old || 0 }; for (const q of T) if (q !== b && !q.ol.includes(i)) q.ol.push(i);
    }
    else if (!w.hs) return MODS.defense.api.gate(i, w.sp);
    else {
      const t = G.tree[i]; delete G.wall[i]; if (!list().some(q => mvAt(q, i))) G.tree[i] = null; for (const q of list()) q.ol = q.ol.filter(j => j !== i); b.ps.push(i);
      for (const q of T) { const m = makeWay(q, i); if (m) moved = m; } // мебель хода не закрывает, поэтому тесная комната двери не мешает
      if (w.k === 't') (G.arch ||= {})[i] = { r: w.old ? 4 : REACH[w.sp] || 2, sp: w.sp, old: w.old || 0, g: w.st === 'done' ? 1.05 : t && !t.o ? t.g : .5 };
    }
    reocc(); for (const q of list()) if (!q.lv) calc(q); for (const q of T) crownTime(q); return '';
  }
  /* запертые внутри: из комнаты без выхода эльф и зверь выходят сквозь живую стену */
  function letOut(b) {
    const A = list().filter(q => !q.lv && q.nd), F = new Set(A.flatMap(q => [...q.fl, ...q.ps])); if ([...new Set(b.fl.flatMap(near4))].some(j => !F.has(j) && pass(X(j), Y(j)))) return;
    for (const u of [...G.elves, ...G.foes, ...G.animals]) { const i = ix(u.x | 0, u.y | 0); if (!b.fl.includes(i)) continue; let o = -1, d = 1e9; for (let j = 0; j < NN; j++) if (!F.has(j) && far(i, j) < d && pass(X(j), Y(j)) && !(G.wall[j] && G.wall[j].st !== 'done')) { d = far(i, j); o = j; } if (o < 0) continue; u.x = X(o) + .5; u.y = Y(o) + .5; u.path = []; if (u.job && G.elves.includes(u)) u.job = null; FX.push({ k: 'bloom', x: u.x, y: u.y, r: 1, soft: 1 }); }
  }
  const greenR = i => list().some(b => b.st !== 'done' && b.ps && b.ps.includes(i)); /* дом ещё растёт */
  const doorSay = (i, o) => !o && greenR(i) ? 'Дверь намечена. Она откроется, когда вырастут стены.' : o ? 'Дверь убрана. Здесь вырастет стена.' : G.wall[i] ? 'Здесь будет калитка.' : `${touch4(i).length > 1 ? 'Дверь соединила две комнаты.' : 'Дверь готова.'}${moved > 0 ? ' Мебель отодвинута.' : moved < 0 ? ' Мебель стоит вплотную, но пройти можно.' : ''}`;
  const lackIt = k => { if (IT[k].lack) return IT[k].lack(); const m = /Цена: (\d+) ([^.\n]+)/.exec(IT[k].d), S = G.sh || {}, h = !m ? 0 : /ман/.test(m[2]) ? G.mana : /янтар/.test(m[2]) ? S.amber : /волокн/.test(m[2]) ? S.fib : null; return m ? `Нужно ${m[1]} ${m[2]}${h == null ? '' : `, есть ${h | 0}`}.` : 'Не хватает сырья.'; };
  let full = '';
  const unfit = (b, k) => k === 'stall' ? b.lv || b.ps.length < 3 : b.lv ? k === 'hearth' || b.lv === 2 && (k === 'flowers' || k === 'gbed') : k === 'myc';
  function furnish(b, r, l) {
    const F = new Set(b.fl), door = (b.lv ? b.ps : doorsOf(b))[0] ?? b.fl[0]; let n = 0; const has1 = {}; for (const q of b.it) has1[q.k] = (has1[q.k] || 0) + 1;
    for (const k of l || (LAY[r] || (() => []))(b)) {
      if (has1[k] > 0) { has1[k]--; continue; } let bi = -1, bv = -1e9;
      for (const i of b.fl) {
        if (cant1(b, k, i)) continue; const cs = cellsIt(k, i), w = near4(i).filter(j => !F.has(j)).length, up = !F.has(i - N) ? 1 : 0, d = far(i, door), m = Math.hypot(X(i) + .5 - b.cx, Y(i) + .5 - b.cy);
        const tb = b.it.find(q => IT[q.k].seats && cellsIt(q.k, q.i).some(c => cs.some(z => near4(c).includes(z))) && b.it.filter(z => z.k === 'stool' && near4(z.i).some(c => cellsIt(q.k, q.i).includes(c))).length < IT[q.k].seats);
        let v = k === 'bed' || k === 'dbed' ? up * 3 + w + d * .6 : k === 'shelf' || k === 'rack' || k === 'book' ? w + up + d * .3 : k === 'stool' ? tb ? 9 - d * .1 : -99 : k === 'seat' ? -Math.hypot(X(i) + 1 - b.cx, Y(i) + 1 - b.cy) * 3 : IT[k].seats ? (up ? -1 : 0) + near4(i).filter(j => F.has(j) && !used(b).has(j)).length * 1.5 - w * .2 + (Y(i) > b.cy ? .5 : 0) : k === 'altar' ? up * 6 - Math.abs(X(i) + .5 - b.cx) * 2 + d * .5 : k === 'chest' ? w + (b.it.some(q => IT[q.k].beds && far(q.i, i) < 1.5) ? 2 : 0) : w * 2 + up + d * .1;
        if (v > bv + 1e-9) { bv = v; bi = i; }
      }
      if (bi >= 0 && bv > -90) { put1(b, k, bi); b.it[b.it.length - 1].au = 1; n++; }
    }
    return n;
  }

  /* ---------- Труд ---------- */
  const ready = (i, w) => { if (w.st !== 'done') { const b = byId(G.blds, w.hs); if (b && b.tgo && (mvAt(b, i) || mvTo(b, i))) return false; } if (w.st === 'gap' || w.k === 'g') return true; const t = G.tree[i]; if (w.k === 'b') { const l = near8(i).map(j => G.wall[j]).filter(q => q && q.k !== 'b' && !q.gate); return !l.length || l.some(q => q.st === 'done'); } /* ствола рядом нет совсем: старая разметка, поют и так */ return t && !t.o ? !t.f : G.seeds >= 1; };
  /* труд песни над стеной; LAB остаётся в цене комнаты */
  const SONG = { t: 2, b: 1.2, c: 2.6, g: 2.6 }, need = w => w.st === 'gap' ? 2 : SONG[w.k];
  /* ствол поднимается от песни, а не сам: уже выросшая часть дерева засчитана как половина труда */
  const trunk = w => w.st === 'grow' && (w.k === 't' || w.k === 'c'), pOf = (i, w) => { const t = trunk(w) && G.tree[i]; return Math.max(w.p || 0, t && !t.o ? .5 * Math.min(1, t.g) : 0); };
  /* дела комнаты по порядку: стены, потом пол и мебель */
  const tasks = (b, W = wallsOf) => { const o = b.lv ? MODS.crown.tasks(b) : []; if (b.lv && !MODS.crown.ok(b)) return o; for (const m of mvs(b)) if (!G.tree[m.i].f) o.push({ i: m.i, mv: m }); const go = o.length; for (const [i, w] of W(b)) if (w.st !== 'done' && ready(i, w)) o.push({ i, w }); if (o.length || b.st === 'grow') return o; if (!live(b) || b.nd === 1) return o; for (const q of b.it) if (q.p < 1 && !(IT[q.k].seed && !q.pd && G.seeds < 1) && !(IT[q.k].cost && !q.pd && !IT[q.k].cost(1))) o.push({ i: q.i, q }); if (b.ff && b.ff !== b.fd) { if (b.ff !== 'stone' || b.sp1 || G.stone_n >= Math.ceil(b.fl.length / 2)) o.push({ i: b.fl[Math.min(b.fl.length - 1, Math.floor((b.fp || 0) * b.fl.length))], f: 1 }); } return o; };
  const onIt = (i, e) => G.elves.filter(q => q !== e && q.job && q.job.k === 'room' && q.job.i === i).length;
  /* без этого комната не работает: очаг, станок, ложе, полка. Такое делают первым */
  const main1 = k => !!(IT[k].as || IT[k].beds || k === 'seat' || k === 'shelf');
  const doing1 = j => { const b = byId(G.blds, j.id), q = b && b.st === 'done' && b.it.find(z => z.i === j.i && z.p < 1); return q ? `делает: ${low1(IT[q.k].n)}` : ''; };
  function pickT(b, e, W) { let r = null, bd = 1e9; for (const t of tasks(b, W)) { const n = onIt(t.i, e); if (n > (t.w || t.mv ? 1 : 0)) continue; const d = far(t.i, ix(e.x | 0, e.y | 0)) + n * 30 - (t.mv ? 8 : 0) - (t.q && main1(t.q.k) ? 12 : 0); if (d < bd) { bd = d; r = t; } } return r; }
  const spot1 = (i, e) => { let b = null, bv = 1e9; for (const j of [i, ...near8(i)]) { if (!pass(X(j), Y(j)) || j === i && WK[i] || WK[j] === 3) continue; const v = far(j, i) + Math.hypot(X(j) + .5 - e.x, Y(j) + .5 - e.y) * .3 + (G.gr[j] === 2 ? 5 : 0); if (v < bv) { bv = v; b = { x: X(j) + .5, y: Y(j) + .5 }; } } return b; };
  function wallDone(b, i, w) {
    const gap = w.st === 'gap'; w.p = 0; w.st = 'done'; w.hp = w.mh = w.k === 'b' || w.k === 'g' ? (lvOf('home') > 2 ? 80 : 40) : HP[w.sp] || 60; if (w.k === 't' || w.k === 'c') { G.tree[i] = null; if (!gap) book().sung++; } FX.push({ k: 'bloom', x: X(i) + .5, y: Y(i) + .5, r: 1 }); reocc();
    for (const q of [b, ...share(i)]) { calc(q); if (live(q) && gap && !q.gp) say(`${name(q)}: стена снова цела.`, 'good', q.cx, q.cy); }
    crownTime(b);
  }
  /* стены целы и стволы достают до всего пола: кроны смыкаются сами, петь не нужно */
  const wallsUp = b => wallsOf(b).every(q => q[1].st === 'done') && !b.ol.some(i => G.wall[i] && G.wall[i].st !== 'done');
  const crownTime = b => {
    if (b.lv || b.st !== 'grow' && b.st !== 'sing' || mvs(b).length) return; if (b.st === 'grow') { if (!wallsUp(b) || roof(b) < 1) return; const m = {}; for (const [, w] of wallsOf(b)) if (w.k !== 'b') m[w.sp] = (m[w.sp] || 0) + 1; b.sp = Object.keys(m).sort((p, q) => m[q] - m[p])[0] || b.sp; }
    b.st = 'done'; b.p = 1; b.hold = b.hush = 0; b.hp = b.mh = BUILD.room.hp * (b.sp === 'oak' ? 1.5 : b.sp === 'birch' ? .8 : 1); G.st.sung++; FX.push({ k: 'bloom', x: b.cx, y: b.cy, r: Math.max(b.w, b.h) });
    say(`${name(b)}: стены выросли, кроны сомкнулись в крышу.`, 'good', b.cx, b.cy); { const l = G.elves.filter(e => b.sgs && b.sgs[e.id]); delete b.sgs; MODS.tune.sung(l); MODS.trail.built(b, l); } think('Новое здание', 4, 1); if (typeof WORLD !== 'undefined' && b.fl.length > 15) WORLD.note(`Выросло здание: ${name(b)}.`, 3); MODS.room.sung(b);
  };
  /* стены выросли, а кроны не достают (вместо дуба выросла берёза): роща сама намечает колонну внутри */
  function prop(b) {
    const s = [...wallsOf(b), ...b.ol.map(i => [i, G.wall[i]])].filter(q => q[1] && !q[1].gate && q[1].k !== 'b').map(([i, w]) => [i, w.old ? 4 : REACH[w.sp] || 2]).concat(Object.keys(G.arch || {}).map(k => [+k, G.arch[k].r])), bare = b.fl.filter(i => !covers(s, i)); if (!bare.length) return; const d = i => b.ps.some(j => near4(j).includes(i)) ? 30 : 0;
    const i = b.fl.slice().sort((p, q) => bare.filter(j => far(q, j) <= 2.5).length * 10 - d(q) - bare.filter(j => far(p, j) <= 2.5).length * 10 + d(p) || p - q)[0];
    b.fl = b.fl.filter(j => j !== i); b.it = b.it.filter(q => !cellsIt(q.k, q.i).includes(i)); const t0 = mvAt(b, i) && G.tree[i]; /* уходящее дерево остаётся колонной */ if (t0) b.tgo = b.tgo.filter(m => m.i !== i); else G.tree[i] = { s: b.sp, g: 0, hp: 1, o: 1 }; G.wall[i] = { hs: b.id, s: 0, k: 'c', sp: t0 ? t0.s : b.sp, st: 'grow', p: 0, hp: 0, mh: 0, gate: 0, old: 0 }; reocc(); say(`${name(b)}: кроны не достают до середины. Внутри посадят колонну.`, 'warn', X(i) + .5, Y(i) + .5);
  }
  /* дерево дошло: ствол встаёт в стену, лишнее пускает корни снаружи */
  const at1 = m => [X(m.i) + (X(m.to) - X(m.i)) * m.p, Y(m.i) + (Y(m.to) - Y(m.i)) * m.p];
  function wallCome(b, m) {
    const t = G.tree[m.i], w = G.wall[m.to]; b.tgo = b.tgo.filter(q => q !== m); G.tree[m.i] = null; let j = m.to;
    if (w && w.hs && trunk(w) && (!G.tree[j] || G.tree[j].o)) { G.tree[j] = t; if (t.g < 1) t.pl = 1; w.sp = t.s; w.old = t.g >= 2 ? 1 : 0; }
    else { if (!free(j)) { let bd = 1e9; j = -1; for (let i = 0; i < N * N; i++) { const d = far(i, m.to); if (d < bd && X(i) > 1 && Y(i) > 1 && X(i) < N - 2 && Y(i) < N - 2 && free(i)) { bd = d; j = i; } } } if (j < 0) j = m.i; G.tree[j] = t; MODS.street.wipe(); }
    if (t.lf && MODS.life.trod) MODS.life.trod(m.i, j); FX.push({ k: 'bloom', x: X(j) + .5, y: Y(j) + .5, r: 1, soft: 1 }); reocc();
    if (!mvs(b).length) { delete b.tgo; say(`${name(b)}: место свободно, деревья ушли к стенам.`, 'good', b.cx, b.cy); crownTime(b); }
  }
  function itemDone(b, q, e) {
    const s = Math.max(e.sk.craft || 0, e.sk.art || 0) + ri(10) - 5 + (lvOf('home') > 2 ? 5 : 0); q.p = 1; q.q = IT[q.k].flat ? 1 : s <= 1 ? 0 : s <= 8 ? 1 : s <= 13 ? 2 : 3; q.by = e.id; q.bn = e.n; q.y = year(); calc(b); FX.push({ k: 'bloom', x: X(q.i) + .5, y: Y(q.i) + .5, r: 1, soft: 1 });
    if (!b.it.some(z => z.p < 1)) say(`${name(b)}: вся мебель на месте. ${b.bt.l ? `Красота: ${BT[b.bt.l]}.` : 'Комната пока голая, красоты мало.'}`, 'good', b.cx, b.cy);
  }
  function runR(e, j, dt, fin) {
    const b = byId(G.blds, j.id), t = b && tasks(b).find(q => q.i === j.i); j.t = (j.t || 0) + dt; if (!t || j.t > 60 || G.foes.length) { fin(); return true; } const mz = t.mv && at1(t.mv), p = spot1(mz ? ix(Math.round(mz[0]), Math.round(mz[1])) : j.i, e) || mz && spot1(j.i, e); /* певец идёт рядом с деревом */ if (!p) { b.no = G.t + DAY; fin(); return true; }
    if (!go(e, p.x, p.y, dt, .45)) return true; e.mv = 0; if (Math.hypot(e.x - p.x, e.y - p.y) > 2.2) { b.no = G.t + DAY; fin(); return true; }
    e.singing = 1; e.fl = (mz ? mz[0] : X(j.i)) + .5 < e.x ? 1 : 0; const v = voice(e) * dt * (G.lv.grow > 2 ? 1.3 : 1) * (t.w || t.mv ? MODS.tune.air() * (t.w && t.w.old ? 1.15 : 1) : 1) * MODS.tune.near(e) / UNIT; learnSk(e, t.q ? 'craft' : 'sing', dt); if (!t.q) (b.sgs ||= {})[e.id] = 1;
    if (t.mv) { t.mv.p = Math.min(1, t.mv.p + v / t.mv.n); if (t.mv.p >= 1) { wallCome(b, t.mv); fin(); } return true; }
    if (t.v) { if (MODS.crown.sing(b, v)) fin(); return true; } if (t.s) { if (MODS.crown.span(t.s, v)) fin(); return true; } if (t.m) { if (MODS.crown.mend(b, j.i, v)) fin(); return true; } if (t.w) { if (trunk(t.w)) { const q = G.tree[j.i]; if (!q || q.o) { if (G.seeds < 1) { fin(); return true; } G.seeds--; G.tree[j.i] = { s: t.w.sp, g: .03, hp: 1, pl: 1 }; G.st.grown++; FX.push({ k: 'spark', x: X(j.i) + .5, y: Y(j.i) + .5 }); } t.w.p = pOf(j.i, t.w); } t.w.p = (t.w.p || 0) + v * (t.w.sp === 'birch' ? 1.25 : 1) / need(t.w); if (trunk(t.w) && G.tree[j.i]) G.tree[j.i].g = Math.max(G.tree[j.i].g, Math.min(1, t.w.p)); if (t.w.p >= 1) { wallDone(b, j.i, t.w); fin(); } }
    else if (t.q) { if (!t.q.pd) { if (IT[t.q.k].seed) { if (G.seeds < 1) { fin(); return true; } G.seeds--; } if (IT[t.q.k].cost && !IT[t.q.k].cost()) { fin(); return true; } t.q.pd = 1; } t.q.p += v / IT[t.q.k].l; if (t.q.p >= 1) { itemDone(b, t.q, e); fin(); } }
    else { if (b.ff === 'stone' && !b.sp1) { const n = Math.ceil(b.fl.length / 2); if (G.stone_n < n) { fin(); return true; } G.stone_n -= n; b.sp1 = 1; } b.fp = (b.fp || 0) + v / b.fl.length; if (b.fp >= 1) { b.fd = b.ff; b.fp = 0; b.sp1 = 0; calc(b); say(`${name(b)}: пол ${b.fd === 'root' ? 'из корней сплёлся' : 'выложен камнем'}.`, 'good', b.cx, b.cy); fin(); } }
    return true;
  }
  /* снос: стволы снова деревья, плетень исчезает; общие стены остаются соседям */
  function drop(b, wreck) {
    delete b.tgo; // кто не дошёл, остаётся на своём месте
    for (const q of b.it) MODS.cloth.keep(q);
    for (const q of b.it) if (q.p >= 1 && IT[q.k].back) IT[q.k].back(q); // скульптура остаётся у рощи, как при уборке из комнаты
    if (b.lv) MODS.crown.clear(b); else for (const i of b.ps) { const h = touch4(i).find(q => q !== b); if (h) { if (!h.ps.includes(i)) h.ps.push(i); continue; } const a = G.arch && G.arch[i]; if (a) { delete G.arch[i]; if (!wreck && !G.tree[i]) G.tree[i] = { s: a.sp, g: a.old ? 2 : a.g, hp: 1 }; } }
    for (const [i, w] of wallsOf(b)) { const h = share(i).find(q => q !== b); if (h) { w.hs = h.id; h.ol = h.ol.filter(j => j !== i); continue; } const t = G.tree[i]; if (w.k === 't' || w.k === 'c') { if (w.st === 'done') G.tree[i] = wreck ? null : { s: w.sp, g: w.old ? 2 : 1.05, hp: 1 }; else if (t && t.o) G.tree[i] = null; } delete G.wall[i]; }
    for (const a of G.bty && G.bty.art || []) if (a.rm === b.id) { a.rm = 0; a.yy = flatY(a.yy); } for (const e of G.elves) if (e.job && e.job.k === 'room' && e.job.id === b.id) e.job = null;
  }
  const seatsOf = b => { const T = b.it.filter(q => q.p >= 1 && IT[q.k].seats), o = []; for (const s of b.it) if (s.k === 'stool' && s.p >= 1) { const t = T.find(q => cellsIt(q.k, q.i).some(c => near4(c).includes(s.i)) && o.filter(z => z.t === q).length < IT[q.k].seats); if (t) o.push({ i: s.i, t }); } return o; };
  const say1 = {};

  MODS.room = {
    IT, LAY, ROLE, api: { hallV, plan, make, columns, furnish, put1, cant1, calc, tasks, name, seatsOf, roof, wallDone, upd: (...a) => upd(...a) },
    choir: b => b.lv ? MODS.crown.choir(b) : 0, most: b => 2 * Math.max(MODS.room.choir(b), choirN(b.fl.length)), crown: b => b.lv ? b.wk : 2.5 * b.fl.length * Math.sqrt(choirN(b.fl.length)), mask: b => Array(b.h).fill('.'.repeat(b.w)), cells: b => b.fl.map(i => [X(i), Y(i)]), price: b => b.lab / 2, beds: bedsR, cap, hallV, drop, info: b => ({ ...BUILD.room, n: name(b) }),
    occ(o) { for (const b of list()) for (const i of b.ps) o[i] = b.id; },
    sung(b) { if (b.lv) return MODS.crown.sung(b); calc(b); if (!b.it.length && !b.from) say(`${name(b)}: внутри пусто. Выберите здание и нажмите «Обставить».`, 'warn', b.cx, b.cy); },
    /* скала была стеной комнаты, и её выбрали до конца: на её месте дыра, певцы заплетут её как любую другую */
    rock(i) { if (G.wall[i] || isDoor(i)) return; const b = sew(i); if (b) say(`${name(b)}: скалу в стене выломали целиком. Певцы закроют проём.`, 'warn', X(i) + .5, Y(i) + .5); },
    /* дома, где скалу выбрали в прежних версиях, стояли с проходом вместо стены: закрываем и их */
    loaded() { reocc(); const n = new Map(); for (const q of list()) if (!q.lv) for (const i of new Set(q.fl.flatMap(near4))) if (!isWall(i) && !G.wall[i] && !fixErr(i)) { const b = sew(i); if (b) n.set(b, i); } for (const [b, i] of n) say(`${name(b)}: в стене проём. Певцы закроют его.`, 'warn', X(i) + .5, Y(i) + .5); },
    broke(i, w) { G.st.breach = (G.st.breach || 0) + 1; for (const b of [byId(G.blds, w.hs), ...share(i)]) if (b) { calc(b); say(`${name(b)}: в стене дыра. Жильцам дует, но крыша держится.`, 'bad', X(i) + .5, Y(i) + .5); } },
    /* ---------- Польза ---------- */
    home(e, h, a) {
      const ap = h.sp === 'apple' ? 2 : 0, v0 = Math.min(9, 5 + ap + [0, 1, 2, 4][h.bt ? h.bt.l : 0]), v = v0; if (h.lv) { if (h.lv > 1) a('Дом под землёй', -2); else if (v0 < 9) a('Дом в кроне', Math.min(2, 9 - v0)); if (h.lv === 1 && season() === 3 && h.wl !== 'b') a('Ветер в доме, нет плетня', -3); if (!MODS.crown.ok(h)) a('До дома не добраться', -5); } a(ap ? 'Дом в цвету' : 'Свой дом', 5 + ap); if (v > 5 + ap) a(['', 'Дома опрятно', 'Дома красиво', 'Дома дивно'][h.bt.l], v - 5 - ap); if (h.gp || h.cv < .75) a('Дома дыра в стене', -1);
      const m = mateOf(e); if (m && m.home === h.id && !e.apart && h.it.some(q => q.k === 'dbed' && q.p >= 1)) a('Общее ложе', 1);
    },
    bedAt(e, h) { const l = G.elves.filter(q => q.home === h.id).map(q => q.id).sort((p, q) => p - q), n = l.indexOf(e.id), o = []; for (const q of h.it) if (q.p >= 1 && IT[q.k].beds) for (const c of cellsIt(q.k, q.i)) o.push(c); const i = MODS.bed.cell(e, h) ?? o[n % Math.max(1, o.length)]; return i == null ? ctr(h) : { x: X(i) + .5, y: Y(i) + .35 }; },
    rest: h => h.it.some(q => q.k === 'chest' && q.p >= 1) ? 1.1 : 1,
    /* место за столом, если он недалеко; решают один раз за трапезу */
    seatFor(e, j) { if (j.se === undefined) { j.se = 0; let bd = 14; for (const b of list()) if (live(b) && b.nd !== 1 && MODS.crown.ok(b)) for (const s of seatsOf(b)) { if (G.elves.some(q => q !== e && q.job && q.job.se === s.i)) continue; const w = MODS.own ? MODS.own.seat(e, s.i) : 0; if (w === null) continue; const d = Math.hypot(X(s.i) + .5 - e.x, Y(s.i) + .5 - e.y) + w; if (d < bd) { bd = d; j.se = s.i; } } } return j.se ? { x: X(j.se) + .5, y: Y(j.se) - .65 } : null; },
    ate(e) { if (!(e.tbl > G.t)) { e.tbl = G.t + DAY * .9; feel(e, 'Еда за столом', 2, 1); } },
    /* стройке не хватает саженцев: семена идут сначала ей, старые пни ждут */
    /* стволы стен сажают и растят сами певцы, саду они не дело */
    trunk: i => { const w = G.wall && G.wall[i]; return !!w && !!w.hs && trunk(w); },
    /* каменный пол холодит свою долю запаса */
    cool() { const s = MODS.haul.stone(); return s ? 1 - .2 * Math.min(1, s / Math.max(1, G.food)) : 1; },

    /* ---------- Ход игры ---------- */
    slow(dt) {
      if (G.foes.length) return; for (const b of list()) {
        if (b.tgo && !mvs(b).length) delete b.tgo; for (const i of b.fl) if (G.tree[i] && !mvAt(b, i)) { if (!G.tree[i].o) G.seeds = Math.min(99, G.seeds + 1); G.tree[i] = null; } // до ночи 22 семена зря сажали в пол
        if (b.st === 'grow') { for (const [i, w] of wallsOf(b)) if (w.st === 'grow' && (w.k === 't' || w.k === 'c')) { const t = G.tree[i]; if (!t) G.tree[i] = { s: w.sp, g: 0, hp: 1, o: 1 }; else w.sp = t.s; } if (wallsUp(b) && roof(b) < 1) prop(b); }
        crownTime(b);
        if (!b.bt || b.cv == null || !b.lv && (b.nd | 0) !== noWay(b)) calc(b); if (b.nd === 1) letOut(b);
      }
    },
    work(e, w) { if (w !== 'sing' && w !== 'craft' || G.foes.length) return null; let b = null, bd = 1e9, i; const W = wallsBy(1); for (const q of list()) { if (q.no > G.t) continue; const t = pickT(q, e, W); if (!t || w === 'craft' && (t.w || t.mv)) continue; const d = far(t.i, ix(e.x | 0, e.y | 0)) + (t.w ? 0 : 15); if (d < bd) { bd = d; b = q; i = t.i; } } return b && { k: 'room', id: b.id, i }; },
    command(e, t) { const b = t.t === 'bld' && byId(G.blds, t.id); if (!b || b.k !== 'room' || b.st === 'sing') return null; b.no = 0; const q = pickT(b, e); if (!q) return b.st === 'grow' ? 'Деревья ещё растут' : null; give(e, { k: 'room', id: b.id }); return 'ok'; },
    obey(e, o) { if (o.k !== 'room') return null; const b = byId(G.blds, o.id), t = b && pickT(b, e); return t ? { k: 'room', id: b.id, i: t.i } : null; },
    run(e, j, dt, a) { return j.k === 'room' ? runR(e, j, dt, a.fin) : false; },
    jobn: { room: 'растит комнату' }, doing: doing1,
    /* каждый третий рубщик и поджигатель идёт к стволу дома, если он ближе леса */
    foe(f, dt) {
      if (f.flee || f.mad > 0 || !['lumber', 'saw', 'torch'].includes(f.k) || f.id % 3 && !(f.tp && f.rt >= 0)) return false;
      if (f.rt === undefined) { f.rt = -1; let bd = 26; for (const k in G.wall) { const w = G.wall[k]; if (!w.hs || w.k !== 't' || w.st !== 'done' || G.foes.some(q => q.rt === +k)) continue; const d = Math.hypot(X(+k) + .5 - f.x, Y(+k) + .5 - f.y); if (d < bd) { bd = d; f.rt = +k; } } }
      const w = f.rt >= 0 && G.wall[f.rt]; if (!w || w.st !== 'done') { f.rt = -1; return false; } if (G.elves.some(e => !e.down && hyp(e, f) < 2)) return false;
      const x = X(f.rt) + .5, y = Y(f.rt) + .5; if (Math.hypot(f.x - x, f.y - y) > 1.45) { if (go(f, x, y, dt, 1.3)) f.rt = Math.hypot(f.x - x, f.y - y) > 1.6 ? -1 : f.rt; return true; }
      f.mv = 0; f.chop = 1; f.fl = x < f.x ? 1 : 0; w.hp -= (f.k === 'torch' ? 16 : f.k === 'saw' ? 40 : 11) * dt * MODS.runef.chop(f); G.st.hew = 1; WH[f.rt] = Math.max(1, w.hp); if (w.hp <= 0) { const i = f.rt; w.hp = 0; w.st = 'gap'; w.p = 0; FX.push({ k: 'fall', x, y, s: w.sp }); reocc(); MODS.room.broke(i, w); f.got++; f.rt = -1; f.chop = 0; } return true;
    }
  };

  /* ---------- Рисунок ---------- */
  const seen1 = (V, b) => b.x + b.w > V.x0 - 2 && b.x < V.x1 + 2 && b.y + b.h > V.y0 - 2 && b.y < V.y1 + 3;
  const im = (c, p, x, y) => c.drawImage(p, x * T - p.px, y * T - p.py, p.w, p.h), colAt = i => { const w = G.wall[i]; return w && w.k === 'c'; };
  Object.assign(MODS.room, {
    doorErr, setDoor, noWay,
    /* деревья в пути: клетка → { dx, dy, on: поют сейчас } */
    walks() { const o = new Map(); for (const b of G.blds) if (b.tgo) for (const m of mvs(b)) { const p = m.p * m.p * (3 - 2 * m.p); o.set(m.i, { dx: (X(m.to) - X(m.i)) * p, dy: (Y(m.to) - Y(m.i)) * p, on: G.elves.some(e => e.singing && e.job && e.job.k === 'room' && e.job.i === m.i) }); } return o; },
    leaves: i => G.blds.some(b => b.tgo && mvAt(b, i)),
    drawUnder(c, V) {
      if (V.lv === 1) MODS.crown.bridges(c, V);
      const W = wallsBy(); for (const b of list()) {
        if (!seen1(V, b) || (b.lv | 0) !== (V.lv | 0) || b.lv && b.st !== 'done') continue; if (b.lv) MODS.crown.floor(c, V, b); const F = new Set([...b.fl, ...b.ps]), n = b.ff && b.ff !== b.fd ? Math.floor((b.fp || 0) * b.fl.length) : 0; if (b.st !== 'grow') {
          b.fl.concat(b.ps).forEach((i, q) => { im(c, rmFloor(b.lv === 1 ? 'root' : q < n ? b.ff : b.fd || 'earth', (X(i) * 7 + Y(i) * 3) & 3), X(i), Y(i)); });
          for (const [i, w] of W(b)) if (w.k === 'c') im(c, rmFloor(b.fd || 'earth', 0), X(i), Y(i));
          // тень стен на полу: комната читается как углубление
          if (!b.lv) { c.fillStyle = 'rgba(38,20,36,.2)'; for (const i of b.fl) { if (!F.has(i - N) && !colAt(i - N)) c.fillRect(X(i) * T, Y(i) * T, T, 6); if (!F.has(i - 1) && !colAt(i - 1)) c.fillRect(X(i) * T, Y(i) * T, 4, T); } }
        } else { c.fillStyle = 'rgba(251,241,228,.24)'; for (const i of b.fl) c.fillRect(X(i) * T, Y(i) * T, T, T); }
        const at = i => { const w = G.wall[i]; return w && !w.br && w.k !== 'c'; }, sees = (x, y) => G.elves.some(e => Math.hypot(e.x - x - .5, e.y - y - .5) < 1.1);
        for (const [i, w] of W(b)) {
          const x = X(i), y = Y(i), v = at(i - N) && at(i + N) && !(at(i - 1) && at(i + 1)); if (w.st === 'done' || w.p > 0) { c.globalAlpha = w.st === 'done' ? 1 : .2 + .5 * w.p; const m = [i - N, i + 1, i + N, i - 1].reduce((s, j, n) => s | (at(j) ? 1 << n : 0), 0); im(c, w.k === 'g' ? rmDoor(v, sees(x, y), V.s, 1) : rmTop(w.k, w.sp, m, V.s, w.old), x, y); c.globalAlpha = 1; }
          if (w.st === 'done') continue; const r = ready(i, w), gap = w.st === 'gap'; c.fillStyle = gap ? 'rgba(255,91,77,.25)' : `rgba(110,66,36,${w.p > 0 ? .3 : .62})`; c.strokeStyle = gap ? '#ff8d7f' : r ? '#ffe08a' : 'rgba(251,241,228,.8)'; c.lineWidth = 1.8; c.setLineDash([4, 3]); c.beginPath(); c.roundRect(x * T + 2, y * T + 2, T - 4, T - 4, 4); c.fill(); c.stroke(); c.setLineDash([]);
        }
        if (b.lv) continue; const pav = b.ps.length > 3 && b.ps.length * 2 > W(b).length;
        for (const i of b.ps) { const x = X(i), y = Y(i), v = at(i - N) && at(i + N) && !(at(i - 1) && at(i + 1)); c.globalAlpha = b.st === 'done' ? 1 : .4; if (pav) { c.strokeStyle = 'rgba(78,46,56,.55)'; c.lineWidth = 1.5; c.strokeRect(x * T + 1, y * T + 1, T - 2, T - 2); } else if (!MODS.mech.door(c, i, v, V, sees(x, y))) im(c, rmDoor(v, sees(x, y), V.s), x, y); c.globalAlpha = 1; }
      }
    },
    drawL(c, V) {
      for (const b of list()) {
        if (!seen1(V, b) || (b.lv | 0) !== (V.lv | 0) || b.lv && b.st !== 'done') continue; if (b.lv) MODS.crown.rail(c, V, b); if (live(b)) V.lights.push([b.cx, b.cy, 1.5 + Math.sqrt(b.fl.length) * .7, .22]);
        if (b.st !== 'grow') for (const q of b.it) {
          const x = X(q.i), y = Y(q.i), o = MODS.room.look && MODS.room.look(q, b) || (q.k === 'shelf' ? { kind: 'food', fill: MODS.haul.fill(b, q) } : q.k === 'rack' ? { kind: 'wine', fill: Math.min(3, Math.ceil((G.bty && G.bty.wine || []).length / 2)) } : q), k = SHF[q.k] ? 'shelf' : q.k;
          V.L.push([y + (hung(q.k) ? .04 : q.k === 'seat' ? 1.1 : q.k === 'bed' || q.k === 'dbed' ? .3 : .8), () => { if (q.p < 1) { const z = IT[q.k]; c.strokeStyle = '#fff3d6'; c.lineWidth = 1.6; c.setLineDash([4, 3]); c.strokeRect(x * T + 2.5, y * T + 2.5, z.w * T - 5, (z.h || 1) * T - 5); c.setLineDash([]); } c.globalAlpha = q.p >= 1 ? 1 : .22 + q.p * .4; im(c, rmItem(k, V.s, o), x, y); c.globalAlpha = 1; }]); if (q.p >= 1 && IT[q.k].lit) V.lights.push([x + .5, y + .3, 2.6, .55]);
        }
      }
    },
/* крышу поверх комнаты не рисуем (Егор, 27.12.2026: «Комната плохо видна») */
  });

  /* ---------- Экран ---------- */
  /* рунную не показываем, пока руны не изучены. Новый навес ставят целиком, см. stall.js; прежние комнаты-навесы работают */
  const seeR = k => k !== 'stall' && (k !== 'rune' || has(['rune', 1])) && (k !== 'vines' || has(['vine', 1]));
  const btn = (a, v, t, k, d) => `<button ${k ? `class="${k}" ` : ''}${d ? 'disabled ' : ''}data-m="room" data-a="${a}" data-v="${v}">${t}</button>`, GRP = { home: 'Жильё', store: 'Склад', hall: 'Зал', work: 'Ремесло', temple: 'Храм', grib: 'Грибница', deco: 'Украшения' };
  const IC = {}, icon = k => IC[k] ||= rmIcon(SHF[k] ? 'shelf' : k, SHF[k] ? { kind: SHF[k], fill: 2 } : undefined);
  /* клетки, где предмет встанет: { i, b }. Помним, пока не изменились комнаты и мебель */
  let spot0 = { key: '', l: [] }; const spots = k => { const L = list(), key = k + L.map(b => b.id + ':' + b.st[0] + b.fl.length + ':' + b.it.map(q => q.k[0] + q.i).join()).join(';'); if (spot0.key !== key) spot0 = { key, l: L.flatMap(b => unfit(b, k) || b.fl.length < MODS.room.kit.min(k) ? [] : b.fl.filter(i => !cant1(b, k, i)).map(i => ({ i, b }))) }; return spot0.l; };
  MODS.room.kit = { spots, icon, GRP, unfit, lack: lackIt, min: k => IT[k].min || (k === 'seat' ? 25 : 1) };
  const rect = (x, y, w, h) => { const o = []; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (inb(x + a, y + b)) o.push(ix(x + a, y + b)); return o; };
  const sizeFor = r => r === 'hall' ? Math.min(9, Math.max(5, Math.ceil(Math.sqrt(3 * G.elves.length)))) : r === 'temple' ? 4 : 3;
  /* лучшее место рядом с Сердцем: меньше саженцев, ближе идти */
  /* клетки по краю прямоугольника */
  const line = (x, y, w, h) => rect(x, y, w, h).filter(i => X(i) === x || X(i) === x + w - 1 || Y(i) === y || Y(i) === y + h - 1);
  /* игрок рисует стены p.wa, пол p.fl это всё, что они замкнули; p.gap где разрыв, p.open почему пола нет */
  function upd(p, fresh) {
    const wa = new Set(p.wa), dr = new Set(p.lv ? [] : list().flatMap(b => b.lv ? [] : b.ps)), old1 = i => !p.lv && (G.wall[i] && !G.wall[i].br || G.gr[i] === 4 || dr.has(i)), B = i => wa.has(i) || old1(i), seen = new Set(), L = []; let bad = 0; p.gap = []; p.open = ''; p.fix = null;
    for (const c of p.wa) for (const s of near4(c)) {
      if (B(s) || seen.has(s)) continue; const q = [s], v = new Set(q); let out = 0; while (q.length && !out) { const i = q.pop(), x = X(i), y = Y(i); if (x < 1 || y < 1 || x > N - 2 || y > N - 2 || v.size > 400 || seen.has(i)) { out = 1; break; } for (const j of near4(i)) if (!B(j) && !v.has(j)) { v.add(j); q.push(j); } } for (const i of v) seen.add(i);
      if (!out) { const l = [...v]; if (!p.lv && l.some(i => occ[i])) { if (!l.every(i => occ[i])) bad = 1; } else L.push(l); }
    }
    p.fl = L.flat().sort((a, b) => a - b); if (!p.fl.length && p.wa.length) {
      p.open = bad ? 'Внутри контура стоит здание' : 'Контур не замкнут';
      // дорисовали недостающую стену комнаты, которая уже есть: новый контур не нужен
      if (!p.lv && !p.from) { const nw = p.wa.filter(i => !old1(i)); if (nw.length && nw.every(i => touch8(i).length)) { p.fix = nw; bad = 1; p.open = ''; } else if (!nw.length) { bad = 1; p.open = p.wa.some(i => G.gr[i] === 4) ? 'Здесь скала, она и служит стеной' : 'Здесь стена уже есть'; } }
      // концы стены: соседи по одну сторону; красным показываем путь между ближайшими концами
      const E = p.wa.filter(i => { const n = near8(i).filter(B); if (n.length < 2) return true; const v = new Set([n[0]]), q = [n[0]]; while (q.length) for (const j of near4(q.pop())) if (n.includes(j) && !v.has(j)) { v.add(j); q.push(j); } return v.size === n.length && !near4(i).some(j => old1(j)); }); let a = null, bd = 1e9; if (!bad) for (const i of E) for (const j of E) if (i < j) { const d = far(i, j); if (d > 1.5 && d < bd) { bd = d; a = [i, j]; } }
      if (a) { let x = X(a[0]), y = Y(a[0]); for (let n = 0; n < 40 && (x !== X(a[1]) || y !== Y(a[1])); n++) { const dx = X(a[1]) - x, dy = Y(a[1]) - y; if (Math.abs(dx) >= Math.abs(dy)) x += Math.sign(dx); else y += Math.sign(dy); const i = ix(x, y); if (!B(i)) p.gap.push(i); } if (p.gap.length) p.open = `Контур не замкнут, разрыв: ${p.gap.length}. Он отмечен красным`; }
    }
    for (const k in p.ov) if (!wa.has(+k)) delete p.ov[k]; p.co = p.lv || !p.fl.length ? fresh ? [] : p.co.filter(i => p.fl.includes(i)) : columns({ ...p, co: fresh ? [] : p.co.filter(i => p.fl.includes(i)) });
  }
  function auto(p, cx, cy, r) {
    const s = p.sz; if (p.lv) { if (!MODS.crown.auto(p, cx, cy, r)) return false; p.wa = line(Math.min(...p.fl.map(X)) - 1, Math.min(...p.fl.map(Y)) - 1, s + 2, s + 2); upd(p, 1); return true; }
    let b = null, bv = 1e9; for (let y = Math.round(cy) - r; y <= cy + r; y++) for (let x = Math.round(cx) - r; x <= cx + r; x++) { const fl = rect(x, y, s, s), wa = line(x - 1, y - 1, s + 2, s + 2); if (fl.length < s * s || wa.length < 4 * s + 4 || fl.some(i => G.gr[i] >= 2 || occ[i] || WK[i] || G.crop[i]) || wa.some(i => WK[i])) continue; const o = plan({ fl, wa, co: [], ov: {}, sp: p.sp }); if (o.err) continue; const v = o.seeds * 2 + o.young + (o.co.length + o.mv.length) * 2 + Math.hypot(x + s / 2 - cx, y + s / 2 - cy) * .8; if (v < bv) { bv = v; b = wa; } } if (b) { p.wa = b; p.ov = {}; upd(p, 1); } return !!b;
  }
  /* хор нужен только помосту: он укрепляет ветви */
  const sings = o => { const E = G.elves.length; if (!o.lv) return o.co.length ? `Колонн: ${o.co.length}. Крыша появится сама.` : 'Крыша появится сама.'; if (o.lv > 1) return 'Рыть может и один эльф.'; return o.choir <= E ? `Ветви укрепляет хор: ${o.choir}.` : `Ветви укрепляет хор: ${o.choir}, у вас ${E}. Помост подождёт новых эльфов.${E < 3 ? '' : ` Сейчас хватит голосов на пол до ${E < 4 ? 9 : 4 * E - 5} клеток.`}`; };
  const goTxt = o => o.mv && o.mv.length ? `Уйдут к стенам под песню: ${o.mv.length} ${pl(o.mv.length, 'дерево', 'дерева', 'деревьев')}. ` : '';
  /* сколько осталось до крыши и почему не поют: срок по голосам тех, кто поёт или может петь */
  const low1 = t => t[0].toLowerCase() + t.slice(1);
  function left(b) {
    const near = b.ol.filter(i => G.wall[i] && G.wall[i].st !== 'done').map(i => [i, G.wall[i].k ? G.wall[i] : { ...G.wall[i], k: G.wall[i].gate ? 'g' : 't' }]), W = [...wallsOf(b), ...near]; /* у ограды вида стены нет, там стволы */ /* крыша ждёт и чужую стену рядом */ let all = 0, d = 0; for (const [i, w] of W) { all += need(w); d += need(w) * (w.st === 'done' ? 1 : pOf(i, w)); } for (const m of mvs(b)) { all += m.n; d += m.n * m.p; }
    const E = G.elves, S = E.filter(e => e.job && e.job.k === 'room' && e.job.id === b.id), can = E.filter(e => !e.down && e.pr.sing > 0), on = S.length, V = (on ? S : can).map(voice).reduce((a, v) => a + v, 0) * (G.lv.grow > 2 ? 1.3 : 1) * MODS.tune.air() * (on > 2 ? 1.3 : on > 1 ? 1.2 : 1);
    let why = ''; if (!on) { const n = f => can.filter(f).length, bare = W.some(([i, w]) => trunk(w) && (!G.tree[i] || G.tree[i].o) && !mvTo(b, i)), z = n(e => e.zz || e.job && e.job.k === 'sleep'), c = {}; for (const e of can) if (e.job && !['sleep', 'wander', 'gaze', 'chat'].includes(e.job.k)) { const t = window.ELF.ctx.jobN(e.job.k); c[t] = (c[t] || 0) + 1; }
      const top = Object.keys(c).sort((p, q) => c[q] - c[p])[0]; why = G.foes.length ? 'Ждут конца набега' : bare && G.seeds < 1 && !tasks(b).length ? 'Нет семян' : !can.length ? 'Петь некому: у всех пение на 0' : near.length && near.length === W.filter(q => q[1].st !== 'done').length ? near.some(q => !q[1].hs) ? 'Ждут, пока вырастет стена ограды' : 'Ждут, пока вырастет стена соседней комнаты' : z * 2 >= can.length ? 'Певцы спят' : top ? `Певцы заняты: ${top}` : 'Певцы скоро подойдут'; }
    return { p: all ? Math.floor(d / all * 100) : 100, on, why, t: V > 0 ? (all - d) * UNIT / V / (62 * PACE) * DAY : 0 };
  }
  /* где не хватает колонн: те же места, что игра выбрала бы сама */
  const memC = { k: '', v: [] }, needCo = p => { const k = JSON.stringify([p.fl, p.co, p.ov, p.sp, p.wl, p.wa, G.t | 0]); if (memC.k !== k) { memC.k = k; memC.v = columns(p).filter(i => !p.co.includes(i)); } return memC.v; };
  const memo = { k: '', v: null }, planP = p => { const k = JSON.stringify([p.lv, p.wa, p.fl, p.co, p.ov, p.sp, p.wl, list().map(b => b.lv ? 0 : b.ps), G.t | 0, p.lv ? 0 : [...p.fl, ...p.wa].filter(i => G.crop[i])]); if (memo.k !== k) { memo.k = k; memo.v = plan(p); } return memo.v; };
  const NOD = 'Двери нет, эльфы не войдут. Нажмите «Дверь» и коснитесь стены. Можно и позже.', cellAt = q => { const x = q.x | 0, y = q.y | 0; return inb(x, flatY(y)) ? ix(x, y) : -1; }, upOf = p => { const b = p.what !== 'draw' && byId(G.blds, p.id); return b && b.lv ? NN * b.lv : 0; };
  const roomAt = i => list().find(b => b.fl.includes(i));
  Object.assign(MODS.room, {
    ui: {
      /* помост и нора: карточки меню «Строить», «Комнаты» */
      levels: () => `${MODS.crown.open() || MODS.crown.any() ? `<button class="card" ${MODS.years.no('build') ? 'disabled' : ''} data-m="room" data-a="up" data-v="home"><img src="${rmIcon('house')}" alt=""><h3>Рисовать помост в кроне</h3><small>Дом, зал, склад или площадка для стрелков на втором уровне.\nДержится на взрослых деревьях, земля под ним свободна.\nВетви укрепляет хор: чем больше помост, тем больше певцов.\nЕсли опору срубят, помост упадёт.</small><span class="m">Помост 3 на 3: хор 3, виток на дереве</span></button><button class="card" ${MODS.years.no('build') ? 'disabled' : ''} data-m="room" data-a="down" data-v="store"><img src="${rmIcon('shelf')}" alt=""><h3>Рисовать нору в корнях</h3><small>Склад: еда портится на 60% медленнее.\nГрибница: тень не нужна.\nУкрытие в набег.\nЖить внизу тоскливо, копать дольше.</small><span class="m">Нора 3 на 3: роет и один эльф, виток на дереве</span></button>` : ''}`,
      act(a, v, C, d) {
        const s = C.sel, b = s && s.t === 'bld' && byId(G.blds, s.id);
        /* пустая разметка: пол рисует игрок. На телефоне два шага: 1 рисуем, 2 что внутри */
        if (a === 'draw' || a === 'up' || a === 'down') return C.setLv(0), void C.startPut({ m: 'mod', mod: 'room', what: 'draw', v: 'r', wa: [], lv: a === 'up' ? 1 : a === 'down' ? 2 : 0, wl: a === 'up' ? 'r' : 'b', sp: G.elves.length < 4 ? 'birch' : 'oak', rm: v, r0: v, sz: 0, fl: [], co: [], ov: {}, step: C.small ? 1 : 0 });
        if (!b || b.k !== 'room') return; if (a === 'item') { C.startPut({ m: 'mod', mod: 'room', what: 'item', k1: v, id: b.id, a: null, at: { x: b.x + b.w / 2, y: b.y + b.h / 2 } }); return; }
        if (a === 'door') { C.startPut({ m: 'mod', mod: 'room', what: 'door', id: b.id, a: null, n: 1, at: { x: b.x + b.w / 2, y: b.y + b.h / 2 } }); return; }
        if (a === 'art') { C.startPut({ m: 'mod', mod: 'room', what: 'art', art: +v, id: b.id, a: null }); return; }
        if (a === 'fur') { const n = furnish(b, v); b.rm = v; full = n ? '' : b.id + ':' + b.it.length; C.toast(n ? `Намечено предметов: ${n}` : 'Больше ничего не поместится', n ? 'good' : 'warn'); return; }
        if (a === 'role') { b.it = b.it.filter(q => q.p > 0); b.rm = v; full = ''; const n = furnish(b, v); calc(b); C.toast(`Теперь здесь: ${ROLE[v][0].toLowerCase()}. Намечено предметов: ${n}. Готовая мебель осталась.`, 'good'); return; }
        if (a === 'floor') { if (b.ff === v) b.ff = b.fd; else b.ff = v; b.fp = 0; if (v === 'stone' && b.ff === v && G.stone_n < Math.ceil(b.fl.length / 2)) return `Нужно глыб: ${Math.ceil(b.fl.length / 2)}, есть ${G.stone_n}. Начнут, когда их хватит`; return; }
        if (a === 'rmit') { const q = b.it.find(z => z.id === +v); if (q && q.k === 'tape' && q.old) { C.sure('Убрать гобелен', 'Его соткали в прежней роще, второго такого не будет.\nПолотно распустят, материалы не вернутся.', 'Убрать', () => { b.it = b.it.filter(z => z !== q); s.it = 0; calc(b); C.repaint(); }); return; } if (q) { if (q.p >= 1 && IT[q.k].back) IT[q.k].back(q); b.it = b.it.filter(z => z !== q); s.it = 0; calc(b); } return; }
        if (a === 'mvit') { const q = b.it.find(z => z.id === +v); if (q) C.startPut({ m: 'mod', mod: 'room', what: 'move', q1: q.id, k1: q.k, id: b.id, a: null, at: { x: b.x + b.w / 2, y: b.y + b.h / 2 } }); return; }
        if (a === 'del') { C.sure(live(b) ? b.lv ? b.lv > 1 ? 'Отпустить нору' : 'Отпустить помост' : 'Отпустить комнату' : 'Отменить стройку', live(b) ? b.lv ? `${b.lv > 1 ? 'Нора и мебель исчезнут, деревья останутся.\nЭльфы выйдут.' : 'Помост и мебель исчезнут, деревья останутся.\nЭльфы спустятся без ран.'}\nМана: −10.` : 'Стволы снова станут деревьями.\nПлетень и мебель исчезнут.\nМана: −10.' : 'Готовые стволы снова станут деревьями.\nПлетень исчезнет.', live(b) ? 'Отпустить' : 'Отменить', () => { if (live(b)) { const r = release(b); if (r) C.toast(r, 'bad'); } else if (b.p >= .4) C.toast('Песня почти допета, её не отменить', 'bad'); else cancel(b); C.open(''); }); }
        if (a === 'rep') { let p0 = null; for (const [dx, dy] of [[b.w - 1, 0], [1 - b.w, 0], [0, b.h - 1], [0, 1 - b.h]]) { const sh = i => i + dx + dy * N, p = { step: C.small ? 1 : 0, m: 'mod', mod: 'room', what: 'draw', v: 'm', wl: b.ps.length > 2 ? 'o' : 'b', sp: b.sp, rm: b.rm, r0: b.rm, sz: 0, fl: [], wa: [...new Set(b.fl.flatMap(near8))].filter(i => !b.fl.includes(i) && !(G.wall[i] && G.wall[i].k === 'c') && inb(X(i) + dx, Y(i) + dy)).map(sh), co: [], ov: {} }; if (p.wl === 'b') for (const i of b.ps) p.ov[sh(i)] = 'p'; upd(p, 1); p0 ||= p; if (p.fl.length === b.fl.length && !planP(p).err) { p0 = p; break; } } C.startPut({ ...p0, at: { x: (Math.min(...p0.wa.map(X)) + Math.max(...p0.wa.map(X)) + 1) / 2, y: (Math.min(...p0.wa.map(Y)) + Math.max(...p0.wa.map(Y)) + 1) / 2 } }); }
      },
      hit(p) { const i = cellAt(p); if (i < 0) return null; for (const l of [G.elves, G.foes, G.animals]) for (const u of l) if (Math.hypot(u.x - p.x, u.y - .5 - p.y) < .5) return null; const b = roomAt(i); if (!b) return null; /* пока дом растёт, первое касание открывает сам дом, второе будущую мебель */ const s0 = window.ELF.ctx.sel, q = (b.st === 'done' || s0 && s0.t === 'bld' && s0.id === b.id && !s0.it) && b.it.find(z => cellsIt(z.k, z.i).includes(i)); return { t: 'bld', id: b.id, it: q ? q.id : 0 }; },
      lab(b) { const q = left(b); return `Стены ${q.p}%, ${q.on ? `поют: ${q.on}` : low1(q.why)}`; },
      card(b, s, C1) {
        const B = C => C1.bar('Прочность', C, b.mh || 300, '#ff9d8f'), it = b.it.find(q => q.id === s.it), W = wallsOf(b); let h = MODS.homes.top(b);
        if (it) { const q = IT[it.k]; h += `<div class="card flat"><h3>${it.t || q.n}</h3><small>${it.p >= 1 ? `${QN[it.q || 0][0].toUpperCase() + QN[it.q || 0].slice(1)}. ${it.bn}, год ${it.y}.` : it.p > 0 ? `Готово: ${it.p * 100 | 0}%.` : IT[it.k].seed && G.seeds < 1 ? 'Ждёт семени.' : IT[it.k].cost && !it.pd && !IT[it.k].cost(1) ? lackIt(it.k) : 'Ждёт мастера.'}\n${q.d}</small>${MODS.room.itemUi ? MODS.room.itemUi(it, b) : ''}<div class="row">${btn('mvit', it.id, 'Передвинуть')}${btn('rmit', it.id, 'Убрать')}</div></div>`; }
        if (b.st === 'grow') { const q = left(b), gone = mvs(b).length, sd = W.filter(([i, w]) => trunk(w) && (!G.tree[i] || G.tree[i].o) && !mvTo(b, i)).length; return [name(b), h + `<p>${q.on ? `Поют: ${q.on}.` : `Сейчас не поют. ${q.why}.`}\n${q.t ? `Осталось петь: примерно ${daysOf(Math.max(q.t, DAY / 30))}.` : ''}${sd && G.seeds < sd ? `\nНужно семян: ${sd}, есть ${G.seeds | 0}.` : ''}${gone ? `\nУходят к стенам: ${gone} ${pl(gone, 'дерево', 'дерева', 'деревьев')}. Им тоже поют.` : ''}\nКрыша появится сама, когда вырастут стены.</p>${C1.bar('Стены', q.p, 100, '#ffe08a')}<p>${MODS.tune.text()}\nПоют рядом двое: +20% каждому. От трёх: +30%.\nВажность пения меняется в карточке эльфа.</p><div class="row">${b.lv ? '' : btn('door', '', 'Двери')}${btn('del', '', 'Отменить')}</div>`]; }
        if (b.st === 'sing') { const n = MODS.room.choir(b), on = G.elves.filter(e => e.job && e.job.k === 'sing' && e.job.id === b.id).length; return [name(b), h + `<p>${b.lv > 1 ? 'Земля расступается под песню. Поют сверху.' : 'Хор укрепляет ветви и сплетает помост. Поют с земли.'}\nПоют: ${on} из ${n}.</p>${C1.bar('Песня', b.p * 100, 100, '#ffe08a')}${C1.choirHtml(b)}<div class="row">${btn('del', '', 'Отменить')}</div>`]; }
        if (b.nd) h = `<div class="card flat bad"><h3>${b.nd > 1 ? 'Нет выхода наружу' : 'Нет двери'}</h3><small>${b.nd > 1 ? 'Двери ведут в тупик. Поставьте дверь в другую стену.' : 'Эльфы не могут войти. Комната не работает.'}</small><div class="row">${btn('door', '', 'Поставить дверь', 'go')}</div></div>` + h;
        const l = G.elves.filter(e => e.home === b.id), n = bedsR(b), wait = b.it.filter(q => q.p < 1).length, t = b.bt || { v: 0, n: 1, P: [], l: 0 }; if (b.as && b.as.hall) h += `<p>Настроение всех: +${hallV()}.${b.fl.length < Math.min(75, 3 * G.elves.length) ? `\nТесно: на ${G.elves.length} эльфов нужно ${Math.min(75, 3 * G.elves.length)} клеток, есть ${b.fl.length}.` : ''}</p>` + MODS.study.ui.main({ k: 'hall', id: b.id });
        if (n || b.rm === 'home') h += MODS.bed.card(b);
        const wc = b.it.reduce((z, q) => z + (q.p >= 1 && IT[q.k].wine || 0), 0); h += MODS.tune.ui.card(b) + MODS.haul.ui.room(b) + (MODS.war ? MODS.war.ui.bait(b) : ''); if (wc) h += `<div class="card flat"><h3>Хранит</h3><small>Вино: место на ${wc} мер.</small></div>`;
        if (MODS.room.more1) h += MODS.room.more1(b); h += MODS.homes.card(b);
        if (b.lv) h += MODS.crown.ui.card(b); if (b.gp || b.cv < .75) h += `<p>Дыр в стене: ${b.gp}. Эльфы зарастят их после набега.</p>`; if (wait) h += `<p>${(q => q ? `<b>Комната ещё не работает, нужно сделать: ${low1(IT[q.k].n)}.</b>\n` : '')(b.it.find(q => q.p < 1 && main1(q.k) && !b.it.some(z => z.p >= 1 && z.k === q.k)))}Ждут мастера: ${wait}. Мебель делают эльфы с работой «Пение» или «Ремесло».</p>`;
        h += `<div class="card flat"><h3>Красота: ${BT[t.l]}</h3>${C1.bar('Красота', Math.max(0, t.v / t.n * 100), 150, '#ffb3c8', `${n1(t.v)} из ${n1(t.n)}`)}<small>${b.as && b.as.bed ? `Настроение жильцов: +${[0, 1, 2, 4][t.l]}.` : ''}${b.as && b.as.hall ? `${b.as.bed ? '\n' : ''}Настроение всех от красоты: +${[0, 2, 4, 6][t.l]}.` : ''}</small>${t.over ? `<small>Мебель, пол и колонны вместе дают не больше ${n1(t.n / 2)}. Дальше нужны образы и скульптуры.</small>` : ''}${t.P.map(q => `<div class="th"><span>${q[0]}</span><b class="${q[1] < 0 ? 'mi' : 'pl'}">${q[1] < 0 ? '−' : '+'}${n1(Math.abs(q[1]))}</b></div>`).join('')}</div>`;
        const can = Object.keys(ROLE).filter(k => k !== 'none' && seeR(k) && (!b.lv && k !== 'grib' || b.lv && (b.lv > 1 ? MODS.crown.ROLES2 : MODS.crown.ROLES).includes(k)) && b.fl.length >= ROLE[k][1] && !(k === 'stall' && b.ps.length < 3)), r = b.rm === 'none' ? can : [b.rm]; h += `<div class="row wrap">${full === b.id + ':' + b.it.length ? '' : r.map(k => btn('fur', k, `Обставить: ${ROLE[k] ? ROLE[k][0].toLowerCase() : GRP[k]}`, b.it.length ? '' : 'go')).join('')}</div>`;
        if (b.rm !== 'none' && can.length > 1) h += `<details><summary>Сменить назначение</summary><div class="row wrap">${can.filter(k => k !== b.rm).map(k => btn('role', k, ROLE[k][0])).join('')}</div></details>`;
        const gr = Object.keys(GRP).filter(g => g === 'hall' ? b.fl.length >= 25 : g === 'temple' ? b.fl.length >= 16 : g === 'grib' ? b.lv === 2 : 1); h += `<details${b.it.length ? '' : ' open'}><summary>Поставить самому</summary>${gr.map(g => { const l = Object.keys(IT).filter(k => IT[k].g === g && !(IT[k].hide && IT[k].hide()) && !unfit(b, k)); return l.length ? `<h3 class="rh">${GRP[g]}</h3>${l.map(k => `<button class="card" data-m="room" data-a="item" data-v="${k}" data-tip="${C1.esc(IT[k].n + '\n' + IT[k].d + '\nТруд: ' + labour(IT[k].l) + '.')}"><img src="${icon(k)}" alt=""><h3>${IT[k].n}</h3><small>${IT[k].d}</small><span class="m">Труд: ${labour(IT[k].l)}</span></button>`).join('')}` : ''; }).join('')}</details>`;
        const A = (G.bty && G.bty.art || []).filter(a => a.rm !== b.id && a.q); if (A.length) h += `<details><summary>Перенести сюда образ: ${A.length}</summary><div class="row wrap">${A.map(a => btn('art', a.id, `«${a.t}», красота +${ART[a.q]}`)).join('')}</div></details>`;
        const nd = Math.ceil(b.fl.length / 2); if (!b.lv) h += `<div class="card flat"><h3>Пол: ${{ root: 'корни', stone: 'камень' }[b.fd] || 'земля'}</h3>${b.ff && b.ff !== b.fd ? `<small>Стелют ${b.ff === 'root' ? 'корни' : 'камень'}: ${(b.fp || 0) * 100 | 0}%.${b.ff === 'stone' && !b.sp1 && G.stone_n < nd ? ` Не хватает глыб: ${nd - G.stone_n}.` : ''}</small>` : ''}<small>Корни: красота +1, работа около ${b.fl.length} с.\nКамень: порча еды на полках −20%, глыб ${nd}, есть ${G.stone_n | 0}.</small><div class="row">${b.fd === 'root' ? '' : btn('floor', 'root', b.ff === 'root' ? 'Отменить корни' : 'Пол из корней')}${b.fd === 'stone' ? '' : btn('floor', 'stone', b.ff === 'stone' && b.fd !== 'stone' ? 'Отменить камень' : 'Каменный пол')}</div></div>`;
        return [name(b), (MODS.menu && MODS.menu.what(b.rm) ? `<p>${MODS.menu.what(b.rm)}</p>` : '') + (b.lv || b.nd ? '' : `<div class="row">${btn('door', '', 'Двери')}</div>`) + h + MODS.trail.ui.bld(b) + (b.hp < (b.mh || 300) - 1 ? B(b.hp) : '') + `<p>Пол: ${b.fl.length} ${pl(b.fl.length, 'клетка', 'клетки', 'клеток')}. ${b.lv > 1 ? 'Свод: корни' : b.lv ? `Край: ${b.wl === 'b' ? 'плетень' : 'перила'}` : `Стены: ${SPECIES[b.sp].n.toLowerCase()}`}.</p><div class="row">${b.lv ? '' : btn('rep', '', 'Повторить рядом') + MODS.homes.btn(b)}${btn('del', '', b.lv ? b.lv > 1 ? 'Отпустить нору' : 'Отпустить помост' : 'Отпустить комнату')}</div>`];
      },
      chips(p) {
        if (p.what !== 'draw') return p.k1 === 'tape' && p.what === 'item' ? MODS.cloth.ui.evChips(p) : []; if (p.from) return [['v', 'm', 'Двигать', 'Место'], ['v', 'w', 'Дверь', 'Место'], ...p.step ? [] : Object.keys(SPECIES).map(k => ['sp', k, SPECIES[k].n, 'Дерево'])]; const l = MODS.room.ui.chipsAll(p); if (!p.step) return l; if (p.step === 2) return l.filter(c => c[0] !== 'v');
        return [...l.filter(c => c[0] === 'v' && (p.mr || c[1] === 'undo' || (p.lv ? 'rbme' : 'rbwe').includes(c[1]))).map(c => [c[0], c[1], c[2], c[1] === 'm' && !p.lv || c[1] === 'c' || c[1] === 'auto' || c[1] === 'undo' ? '~2' : '~1']), ...(p.mr ? [] : [['v', 'more', 'Ещё', '~1']])];
      },
      /* шаги рисования: до 40, возвращает кнопка «Шаг назад» */
      keep(p) { if (p.what !== 'draw') return false; const z = JSON.stringify([p.wa || [], p.ov || {}, p.co || []]); if (p.hl === z) return false; if (p.hl != null) { (p.hs || (p.hs = [])).push(p.hl); if (p.hs.length > 40) p.hs.shift(); } p.hl = z; return p.hs && p.hs.length === 1; },
      chipsAll(p) { return p.lv ? [...(p.lv > 1 ? MODS.crown.ROLES2 : MODS.crown.ROLES).filter(seeR).map(k => ['rm', k, ROLE[k][0], ROLE[k][2] || 'Что внутри']), ...(p.lv > 1 ? [] : [['wl', 'r', 'Перила', 'Край'], ['wl', 'b', 'Плетень от ветра', 'Край']]), ['v', 'r', 'Рамка', 'Рисовать'], ['v', 'b', 'Кисть', 'Рисовать'], ['v', 'e', 'Стереть', 'Рисовать'], ['v', 'm', 'Двигать', 'Рисовать'], ['v', 'auto', 'Готовая', 'Рисовать'], ...back1(p)] : [...Object.keys(ROLE).filter(k => k !== 'grib' && seeR(k)).map(k => ['rm', k, ROLE[k][0], ROLE[k][2] || 'Что внутри']), ['wl', 'b', 'Плетень', 'Стены'], ['wl', 'o', 'Открытые, как павильон', 'Стены'], ['v', 'r', 'Рамка', 'Рисовать'], ['v', 'b', 'Кисть', 'Рисовать'], ['v', 'w', 'Дверь', 'Рисовать'], ['v', 'e', 'Стереть', 'Рисовать'], ['v', 'm', 'Двигать', 'Рисовать'], ['v', 'c', 'Колонна', 'Добавить'], ['v', 'auto', 'Готовая', 'Добавить'], ...back1(p), ...Object.keys(SPECIES).map(k => ['sp', k, SPECIES[k].n, 'Дерево'])]; },
      /* нажали кнопку в панели стройки; правда: дальше делать нечего */
      chip(p, k, v, C) {
        if (k !== 'v') return false; if (v === 'more') { p.mr = 1; return true; } if (v === 'undo') { const z = p.hs && p.hs.pop(); if (z) { [p.wa, p.ov, p.co] = JSON.parse(z); p.hl = z; p.sz = 0; p.at = null; upd(p, 1); } return true; } if (v !== 'auto') return false;
        const o = JSON.stringify([p.wa, p.ov]); p.sz = sizeFor(p.rm); p.a = null; if (auto(p, C.cam.x, C.cam.y, p.lv ? 14 : 9) || auto(p, N / 2, N / 2, p.lv ? 26 : 16)) { p.v = 'm'; const m = p.fl[p.fl.length >> 1]; p.at = { x: X(m) + .5, y: Y(m) + .5 }; C.seeAt(); } else { [p.wa, p.ov] = JSON.parse(o); upd(p, 1); p.sz = 0; C.toast('Рядом нет подходящего места', 'warn'); } return true;
      },
      /* кнопки «Дальше» и «Назад» на телефоне */
      steps: p => p.from ? ['Отмена', 'Переселить'] : p.fix ? ['Отмена', 'Достроить'] : p.what === 'door' ? ['Готово', p.a != null && isDoor(p.a) ? 'Убрать дверь' : 'Сделать дверь'] : p.step === 1 ? ['Отмена', 'Дальше'] : p.step === 2 ? ['Назад', 'Поставить'] : null,
      /* a клетка, где палец начал, q где он сейчас, first начало мазка */
      paint(p, a, q, first) {
        if (p.what !== 'draw' || p.step === 2 || !'rbme'.includes(p.v)) return false; const i = cellAt(a), j = cellAt(q); if (first) { p.m0 = null; p.er = null; p.bj = null; } if (i < 0 || j < 0) return p.v !== 'm' || !!p.m0;
        if (p.v === 'm') {
          if (first && [...p.wa, ...p.fl].some(z => Math.abs(X(z) - X(i)) < 2 && Math.abs(Y(z) - Y(i)) < 2)) p.m0 = { wa: p.wa, ov: p.ov, co: p.co, d: 0 }; const m = p.m0; if (!m) return false; const dx = X(j) - X(i), dy = Y(j) - Y(i); if (m.d === dx + dy * 100) return true; if (shift(p, m, dx, dy)) m.d = dx + dy * 100; return true;
        }
        p.sz = 0; if (p.v === 'r') { frame(p, i, j); return true; }
        if (p.er == null) { p.er = p.v === 'e'; p.bj = i; } const c = p.bj, n = Math.max(1, Math.abs(X(j) - X(c)), Math.abs(Y(j) - Y(c))); let ch = 0; for (let s = 0; s <= n; s++) { const z = ix(Math.round(X(c) + (X(j) - X(c)) * s / n), Math.round(Y(c) + (Y(j) - Y(c)) * s / n)); if (p.er === p.wa.includes(z)) { ch = 1; p.wa = p.er ? p.wa.filter(q => q !== z) : [...p.wa, z]; } } p.bj = j; if (ch) upd(p); return true;
      },
      tap(p, q, C) {
        let i = cellAt(q); if (i < 0) return; if (p.any) { const f = i + NN * (C.lv | 0), b = roomAt(f); p.id = b ? b.id : 0; if (!b) { p.a = f; return; } } if (p.what === 'door') { if (p.all) { const o = [i, ...near8(i)].flatMap(j => touch4(j)), c = byId(G.blds, p.id); if (o.length && !o.includes(c)) p.id = o[0].id; } const b = byId(G.blds, p.id); if (b) { const near = [i, ...near8(i)].filter(j => touch4(j).includes(b) && !b.fl.includes(j) && (isDoor(j) || G.wall[j])).sort((s, t) => Math.hypot(X(s) + .5 - q.x, Y(s) + .5 - q.y) - Math.hypot(X(t) + .5 - q.x, Y(t) + .5 - q.y)); p.a = !near.includes(i) && near.length ? near[0] : i; } return; } i += upOf(p); if (p.what !== 'draw') { p.a = i; if (p.what === 'item' && IT[p.k1].h) { const b = byId(G.blds, p.id); for (const d of [0, -1, -N, -N - 1]) if (b && !cant1(b, p.k1, i + d)) { p.a = i + d; break; } } return; }
        if (p.step === 2) return; if (p.v === 'm') { if (!p.wa.length) return; const xs = p.wa.map(X), ys = p.wa.map(Y); shift(p, { wa: p.wa, ov: p.ov, co: p.co }, X(i) - Math.round((Math.min(...xs) + Math.max(...xs)) / 2), Y(i) - Math.round((Math.min(...ys) + Math.max(...ys)) / 2)); }
        else if (p.v === 'r') { if (p.a == null) { p.a = i; return; } const a = p.a; p.sz = 0; frame(p, a, i); }
        else if (p.v === 'b' || p.v === 'e') { if (p.v === 'e' && !p.lv && !p.wa.includes(i) && isWall(i)) { C.toast('Готовую стену не стереть. В ней можно сделать дверь, а всю комнату отпустить в её карточке', 'warn'); return; } p.sz = 0; p.wa = p.wa.includes(i) || p.v === 'e' ? p.wa.filter(z => z !== i) : [...p.wa, i]; upd(p); }
        else if (p.v === 'c') { if (p.fl.includes(i)) p.co = p.co.includes(i) ? p.co.filter(z => z !== i) : [...p.co, i]; }
        else if (p.v === 'w') {
          // нарисованная клетка отмечается дверью, а в стене, которая уже есть, дверь появляется сразу
          const F = p.fl, mine = j => p.wa.includes(j) && !G.wall[j] && !isDoor(j) && (!F.length || near4(j).some(z => F.includes(z))), any = j => mine(j) || isWall(j) && (isDoor(j) || !G.wall[j].hs || touch4(j).length > 0), dist = j => Math.hypot(X(j) + .5 - q.x, Y(j) + .5 - q.y);
          if (!any(i)) i = near8(i).filter(any).sort((s, t) => dist(s) - dist(t))[0] ?? -1; if (i < 0) { C.toast(p.wa.includes(cellAt(q)) ? 'Здесь дверь не откроется: за стеной угол или скала. Возьмите стену рядом' : 'Дверь ставят на стену: коснитесь её', 'warn'); return; }
          if (!mine(i)) { const o = isDoor(i), e = setDoor(null, i); if (e) C.toast(e, 'warn'); else { C.note(o ? 262 : 330, .4, .06); C.toast(doorSay(i, o), 'good'); p.hl = null; upd(p); } return; }
          if (!p.ov[i]) p.ov[i] = 'p'; else if (p.ov[i] === 'p' && has(['guard', 1])) p.ov[i] = 'g'; else delete p.ov[i]; if (F.length) p.co = columns(p);
        }
      },
      putInfo(p) {
        if (p.what === 'door') { const b = byId(G.blds, p.id); if (!b) return { bad: 1, t: 'Дверь', d: 'Комнаты уже нет.' }; if (p.a == null) return { bad: 1, soft: 1, t: 'Двери', d: `Сейчас дверей: ${doorsOf(b).length}. Коснитесь стены, чтобы сделать дверь, или двери, чтобы убрать её.` }; const e = doorErr(b, p.a); return { bad: e, t: isDoor(p.a) ? 'Убрать дверь?' : 'Сделать дверь?', d: e ? e + '.' : isDoor(p.a) ? 'Эльфы вырастят здесь стену.' : b.st === 'done' ? 'Проход откроется сразу.' : 'Проход откроется, когда вырастут стены.' }; }
        if (p.what !== 'draw') {
          const b = byId(G.blds, p.id), q = p.what === 'art' ? null : IT[p.k1], n = p.what === 'art' ? 'Образ' : q.n; if (p.any) { if (!b) return { bad: 1, soft: p.a == null, t: n, d: p.a == null ? 'Коснитесь светлой клетки, и предмет встанет туда.' : 'Здесь нет комнаты. Коснитесь светлой клетки.' }; const m = MODS.room.kit.min(p.k1); if (b.fl.length < m) return { bad: 1, t: n, d: `Нужна комната от ${m} клеток пола, здесь ${b.fl.length}.` }; } if (!b) return { bad: 1, t: n, d: 'Комнаты уже нет.' }; if (p.a == null) return { bad: 1, soft: 1, t: `${n}: коснитесь клетки пола.`, d: q ? q.d.split('\n')[0] : '' };
          const e = cant1(b, p.what === 'art' ? 'table' : p.k1, p.a, p.what === 'move' ? b.it.find(z => z.id === p.q1) : null) || (p.k1 === 'tape' && p.what === 'item' ? MODS.cloth.ui.evBad(p) : ''); return { bad: e, t: n, d: e ? e + '.' : p.what === 'item' ? `Поставить сюда? Труд: ${labour(q.l)}.` : 'Перенести сюда?' };
        }
        if (p.rm !== p.r0) { p.r0 = p.rm; if (p.sz && sizeFor(p.rm) !== p.sz) { const m = p.fl[p.fl.length >> 1] ?? ix(N / 2, N / 2); p.sz = sizeFor(p.rm); auto(p, X(m), Y(m), 8); } }
        if (p.s0 && p.s0 !== p.sp && p.fl.length) p.co = columns({ ...p, co: [] }); p.s0 = p.sp;
        if (p.from) return MODS.homes.info(p, planP(p));
        if (p.fix) { const e = p.fix.map(fixErr).find(Boolean), n = p.fix.length; return { bad: e ? 1 : '', t: `${name(touch8(p.fix[0])[0] || {})}: достроить стену`, d: e ? `${e}.` : `Клеток стены: ${n}. Певцы дорастят ${n > 1 ? 'их' : 'её'}, новый контур не нужен.` }; }
        const o = planP(p), nm = p.rm === 'none' ? 'Комната' : ROLE[p.rm][0], fin = matchMedia('(pointer:coarse)').matches, tip = p.step === 2 ? 'Чтобы изменить стены, нажмите «Назад».' : { m: !p.wa.length ? 'Сначала нарисуйте стены рамкой.' : 'Тяните комнату или коснитесь нового места.', r: p.a != null ? 'Теперь коснитесь второго угла.' : 'Протяните рамку от угла до угла.', b: 'Ведите по клеткам, там вырастет стена. Замкните её, и внутри будет пол.', e: 'Ведите по стене: лишнее сотрётся.', w: 'Коснитесь стены, чтобы сделать дверь. Коснитесь ещё раз, чтобы убрать.', c: 'Коснитесь пола, и там вырастет колонна. Дерево в этой клетке останется на месте.' }[p.v]; if (!p.wa.length) return { bad: 1, soft: 1, t: `${nm}: нарисуйте ${p.lv ? 'край' : 'стены'}`, d: `${tip}${p.lv ? ` До светлых клеток достают ${p.lv > 1 ? 'корни' : 'опоры'}.` : ''} Карту двигают ${fin ? 'двумя пальцами' : 'клавиши WASD'}.` }; if (o.err) return { bad: 1, t: nm, d: `${o.err.replace(/\.$/, '')}. ${p.fl.length ? tip : ''}` };
        if (!p.fl.length) return { bad: 1, t: nm, d: `${p.open}. ${tip}` }; const lo = ROLE[p.rm][1], bad = p.lv && o.bare.length ? `Деревья не держат клеток: ${o.bare.length}. Сдвиньте ${p.lv > 1 ? 'нору' : 'помост'}` : o.fl.length < lo && p.step !== 1 ? `Для назначения «${ROLE[p.rm][0]}» нужно клеток пола: ${lo}, есть ${o.fl.length}` : p.rm === 'stall' && p.step !== 1 && o.ring && o.ring.filter(z => z[1] === 'p').length < 3 ? `Навесу нужно 3 двери, есть ${o.ring.filter(z => z[1] === 'p').length}. Отметьте двери кнопкой «Дверь» или выберите открытые стены` : o.bare.length ? `Кроны не достают до клеток: ${o.bare.length}. Поставьте колонны: ${needCo(p).length}, места отмечены` : ''; if (bad) return { bad: 1, t: nm, d: `${bad}. ${tip}` };
        if (p.step === 1) { const xs = p.fl.map(X), ys = p.fl.map(Y); return { bad: '', t: `Пол внутри: ${Math.max(...xs) - Math.min(...xs) + 1} на ${Math.max(...ys) - Math.min(...ys) + 1}, клеток ${o.fl.length}`, d: `${p.lv ? '' : `Семян нужно: ${Math.ceil(o.seeds)}, есть ${G.seeds | 0}. `}${goTxt(o)}${sings(o)} ${o.nd ? NOD : tip}` }; }
        if (p.lv) return MODS.crown.info(p, o, nm); return { bad: '', t: `${nm}: пол ${o.fl.length}`, d: `${goTxt(o)}${sings(o)}\nСемян нужно: ${o.seeds}, есть ${G.seeds | 0}. ${o.nd ? NOD : tip}` };
      },
      confirm(p, C) {
        if (p.from) return MODS.homes.confirm(p, C); if (p.fix) { if (p.fix.some(fixErr)) return false; for (const i of p.fix) sew(i, p.ov[i]); C.note(330, .4, .06); C.toast('Стена намечена. Певцы дорастят её.', 'good'); return true; } if (p.what === 'draw' && p.step === 1) { p.step = 2; return false; } if (p.what === 'draw') { const nd = !p.lv && planP(p).nd, b = make(p); if (!b) return false; C.note(330, .4, .06); if (nd) C.toast('Комната намечена без двери. Сделайте дверь в любой стене.', 'warn'); else C.toast(b.lv ? `${b.lv > 1 ? 'Нора намечена' : 'Помост намечен'}. ${b.lv > 1 ? 'Рыть может и один эльф' : `Ветви укрепит хор: ${MODS.room.choir(b)}`}.` : 'Комната намечена. Сначала вырастут стены.', 'good'); return true; }
        const b = byId(G.blds, p.id); if (!b) return true; if (p.what === 'door') { const o = isDoor(p.a), e = setDoor(b, p.a); if (e) C.toast(e, 'bad'); else { C.note(o ? 262 : 330, .4, .06); C.toast(doorSay(p.a, o), 'good'); p.a = null; } return false; } if (p.what === 'item') { const e = put1(b, p.k1, p.a); if (e) { C.toast(e, 'bad'); return false; } if (MODS.tutor) MODS.tutor.did('item'); if (p.k1 === 'tape') MODS.cloth.weave(b, p); C.note(294, .4, .06); p.a = null; p.n = 1; return false; }
        if (p.what === 'move') { const q = b.it.find(z => z.id === p.q1); if (q) q.i = p.a; calc(b); return true; } const a = G.bty.art.find(z => z.id === p.art); if (a) { const o = byId(G.blds, a.rm); a.rm = b.id; a.x = X(p.a) + .5; a.yy = Y(p.a) + .8; if (o) calc(o); calc(b); } return true;
      },
      putDraw(c, p, mark, time) {
        if (p.what === 'door') { const b = byId(G.blds, p.id); if (!b) return; for (const b1 of p.all ? G.blds.filter(q => q.k === 'room' && !q.lv) : [b]) { for (const i of doorsOf(b1)) mark(X(i), Y(i), 'rgba(255,224,138,.75)', '#fff3c4'); for (const i of new Set(b1.fl.flatMap(near4))) if (G.wall[i] && !isDoor(i) && !doorErr(b1, i)) mark(X(i), Y(i), 'rgba(251,241,228,.22)', 'rgba(251,241,228,.7)'); } if (p.a != null) { const e = doorErr(b, p.a); mark(X(p.a), Y(p.a), e ? 'rgba(255,91,77,.5)' : 'rgba(143,217,255,.5)', e ? '#ff5b4d' : '#8fd9ff'); } return; }
        if (p.any) for (const { i } of MODS.room.kit.spots(p.k1)) mark(X(i), Y(i), 'rgba(255,224,138,.3)', 'rgba(255,224,138,.8)');
        if (p.what !== 'draw') { const b = byId(G.blds, p.id); if (!b) return; if (!p.any) for (const i of b.fl) mark(X(i), Y(i), 'rgba(255,224,138,.16)', 'rgba(255,224,138,.5)'); if (p.a != null) { const k = p.what === 'art' ? 'table' : p.k1, e = cant1(b, k, p.a, p.what === 'move' ? b.it.find(z => z.id === p.q1) : null); for (const i of cellsIt(k, p.a)) mark(X(i), Y(i), e ? 'rgba(255,91,77,.45)' : 'rgba(255,224,138,.6)', e ? '#ff5b4d' : '#ffe08a'); if (p.what !== 'art') { c.globalAlpha = .75; im(c, rmItem(SHF[k] ? 'shelf' : k, season(), { kind: k === 'rack' ? 'wine' : 'food', fill: 1 }), X(p.a), Y(p.a)); c.globalAlpha = 1; } } return; }
        const o = planP(p), er = new Set(o.at), K = new Map(o.ring); if (p.lv) MODS.crown.putDraw(c, p, o, mark); else for (const i of p.fl) er.has(i) ? mark(X(i), Y(i), 'rgba(255,91,77,.5)', '#ff5b4d') : o.co.includes(i) ? mark(X(i), Y(i), 'rgba(86,58,34,.92)', '#ffe08a') : mark(X(i), Y(i), o.bare.includes(i) ? 'rgba(255,140,90,.5)' : 'rgba(251,241,228,.3)', 'rgba(251,241,228,.45)');
        for (const i of p.wa) { const k = K.get(i); if (er.has(i)) mark(X(i), Y(i), 'rgba(255,91,77,.75)', '#ff5b4d'); else if (!p.lv && (k === 'p' || k === 'g')) mark(X(i), Y(i), k === 'g' ? 'rgba(201,164,236,.9)' : 'rgba(255,224,138,.9)', '#fff'); else if (o.vt !== i) mark(X(i), Y(i), p.ov[i] && !k ? 'rgba(255,224,138,.9)' : 'rgba(150,98,58,.92)', p.ov[i] && !k ? '#fff' : '#e9c9a0'); }
        if (p.v === 'w' && !p.lv && p.step !== 2) for (const b of list()) if (!b.lv) for (const i of new Set(b.fl.flatMap(near4))) isDoor(i) ? mark(X(i), Y(i), 'rgba(255,224,138,.75)', '#fff3c4') : isWall(i) && !doorErr(null, i) && mark(X(i), Y(i), 'rgba(251,241,228,.22)', 'rgba(251,241,228,.7)');
        if (!p.lv && !o.err && o.mv.length) { c.save(); c.lineCap = 'round'; for (const [i, j] of o.mv) { const x = X(i) * T + 16, y = Y(i) * T + 16, u = X(j) * T + 16, v = Y(j) * T + 16, a = Math.atan2(v - y, u - x); for (const [w, s] of [[5, 'rgba(38,52,30,.8)'], [2.4, '#b9f08f']]) { c.lineWidth = w; c.strokeStyle = s; c.setLineDash([7, 6]); c.lineDashOffset = -time * 14; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(u - Math.cos(a - .6) * 9, v - Math.sin(a - .6) * 9); c.lineTo(u, v); c.lineTo(u - Math.cos(a + .6) * 9, v - Math.sin(a + .6) * 9); c.stroke(); } } c.restore(); }
        if (!p.lv && o.bare.length && !o.err) for (const i of needCo(p)) mark(X(i), Y(i), `rgba(255,224,138,${.55 + .3 * Math.sin(time * 4)})`, '#fff');
        for (const i of p.gap || []) mark(X(i), Y(i), 'rgba(255,91,77,.35)', '#ff5b4d'); if (p.a != null) mark(X(p.a), Y(p.a), 'rgba(255,224,138,.6)', '#ffe08a');
      }
    }
  });
  /* кисть: одна клетка пола туда или обратно */
  const frame = (p, i, j) => { const x = Math.min(X(i), X(j)), y = Math.min(Y(i), Y(j)), w = Math.min(14, Math.abs(X(i) - X(j)) + 1), h = Math.min(14, Math.abs(Y(i) - Y(j)) + 1); p.wa = line(X(j) < X(i) ? Math.max(x, X(i) - 13) : x, Y(j) < Y(i) ? Math.max(y, Y(i) - 13) : y, w, h); p.ov = {}; p.a = null; upd(p, 1); if (!p.fl.length && !p.gap.length) p.open = w < 3 || h < 3 ? 'Рамка от 3 на 3 клетки: внутри нужен пол' : p.open; };
  const shift = (p, m, dx, dy) => { const mv = z => inb(X(z) + dx, Y(z) + dy) ? z + dx + dy * N : -1, l = m.wa.map(mv); if (l.includes(-1)) return false; p.wa = l; p.ov = {}; for (const k in m.ov) p.ov[mv(+k)] = m.ov[k]; upd(p, 1); return true; };
}
