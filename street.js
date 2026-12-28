/* Песни леса: улица. Дорожки ускоряют шаг, украшения дают красоту, свет, отдых и урожай. Правила: round4/streets.md.
   G.pth { клетка: вид } уложенные дорожки, G.pthp { клетка: вид } намеченные, виды 1 мох, 2 грибы, 3 галька; G.deco [{ id, k вид, i левая верхняя клетка, p готово 0..1, pd цена уплачена }];
   G.trod { клетка: сколько раз видели идущего эльфа }, раз в год вдвое меньше; G.pst клеток гальки, уже оплаченных последней глыбой; (G.dec занят указом главы, calling.js) G.pno { клетка: до какого времени туда не ходят }.
   Быстрые массивы PV, DV, PB и числа PM, DN живут в sim.js и пересобираются здесь (sync). Своей случайности у модуля нет: rnd() он не зовёт. */
{
  const X = i => i % N, Y = i => i / N | 0, D4 = dirs(4), near4 = i => D4.map(d => i + d).filter(j => j >= 0 && j < NN && Math.abs(X(j) - X(i)) < 2), low1 = t => t[0].toLowerCase() + t.slice(1);
  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, cl = n => `${n} ${pl(n, 'клетка', 'клетки', 'клеток')}`, gl = n => `${n} ${pl(n, 'глыба', 'глыбы', 'глыб')}`, num = v => String(Math.round(v * 10) / 10).replace('.', ',');
  let HX = 0, HY = 0; onN(() => { HX = HY = N / 2; });
  const FARR = 9, UZ = ['road', 1], heart = i => Math.hypot(X(i) + .5 - HX, Y(i) + .5 - HY);
  /* w работа, l труд клетки */
  const PATH = {
    1: { n: 'Моховая дорожка', s: 'Мох', w: 'garden', l: 1.5, d: 'Мягкий мох ведёт к дому.\nСкорость ходьбы: +20%.', c: 'Бесплатно', cost: () => true, pay() { } },
    2: { n: 'Грибная дорожка', s: 'Грибы', w: 'garden', l: 2, need: UZ, d: 'Грибы светятся под ногами.\nСкорость ходьбы: +20%.\nНочью светится.', c: '1 мана на 2 клетки', cost: () => G.mana >= .5, pay() { G.mana -= .5; } },
    3: { n: 'Галечная дорожка', s: 'Галька', w: 'craft', l: 4, need: UZ, d: 'Ровная галька, идти легко.\nСкорость ходьбы: +50%.\nВраги по ней тоже идут быстрее.', c: '1 глыба на 5 клеток', cost: () => G.pst > 0 || G.stone_n >= 1, pay() { if (G.pst < 1) { G.stone_n--; G.pst = 5; } G.pst--; } }
  };
  const amberOn = () => done('amber').length > 0;
  /* b красота, g размер, t высокий (касание верхушки тоже считается), r свет в клетках */
  const DEC = {
    flower: { n: 'Клумба', w: 'garden', l: 3, g: [1, 1], b: .5, d: 'Низкие цветы в кольце камней.\nКрасота двора: +0,5, зимой 0.', c: '1 семя', has: () => G.seeds >= 1, no: () => 'Нужно семян: 1', pay: s => { G.seeds -= s; } },
    bench: { n: 'Скамья', w: 'craft', l: 6, g: [2, 1], b: .5, d: 'Здесь отдыхают вдвоём.\nКрасота двора: +0,5.\nНастроение того, кто посидел: +3 на месяц.\nДружба двоих рядом: +2.', c: '1 мана', has: () => G.mana >= 1, no: () => 'Нужно маны: 1', pay: s => { G.mana -= s; } },
    lamp: { n: 'Уличный фонарь', s: 'Фонарь', w: 'craft', l: 4, g: [1, 1], b: .5, t: 1, r: 4, d: 'Светлячки в клетке из веток.\nКрасота двора: +0,5.\nНочью светло: 4 клетки.\nВраг рядом виден и в тумане.', c: '2 маны', has: () => G.mana >= 2, no: () => 'Нужно маны: 2', pay: s => { G.mana -= 2 * s; } },
    amber: { n: 'Янтарный фонарь', s: 'Янтарь', w: 'craft', l: 8, g: [1, 1], b: 1, t: 1, r: 6, open: amberOn, lock: 'Нужна янтарная мастерская', d: 'Большой янтарь светит изнутри.\nКрасота двора: +1.\nНочью светло: 6 клеток.\nВраг рядом виден и в тумане.', c: '1 янтарь', has: () => G.sh.amber >= 1, no: () => 'Нужно янтаря: 1', pay: s => { G.sh.amber -= s; } },
    arch: { n: 'Арка из ветвей', s: 'Арка', w: 'craft', l: 10, g: [1, 1], b: .5, t: 1, need: UZ, d: 'Живые ветви сходятся над дорожкой.\nКрасота двора: +0,5.\nГде: на дорожке, под ней ходят.', c: '3 маны', has: () => G.mana >= 3, no: () => 'Нужно маны: 3', pay: s => { G.mana -= 3 * s; } },
    spring: { n: 'Родник', w: 'craft', l: 30, g: [2, 2], b: 1.5, need: UZ, d: 'Чистая вода поднялась к корням.\nКрасота двора: +1,5.\nУрожай в 4 клетках: +5%.\nПотеря урожая там в засуху: вдвое меньше.', c: '4 глыбы и 10 маны', has: () => G.stone_n >= 4 && G.mana >= 10, no: () => G.stone_n < 4 ? `Нужно глыб: 4, есть ${G.stone_n | 0}` : 'Нужно маны: 10', pay: s => { G.stone_n -= 4 * s; G.mana -= 10 * s; } }
  };
  const open1 = q => has(q.need) && (!q.open || q.open()), lockT = q => !has(q.need) ? 'Нужен узел «Галька и арки»: меню «Древо»' : q.open && !q.open() ? q.lock : '';
  const cellsD = (k, i) => { const [w, h] = DEC[k].g, o = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o.push(i + x + y * N); return o; }, midD = d => { const [w, h] = DEC[d.k].g; return { x: X(d.i) + w / 2, y: Y(d.i) + h / 2 }; };
  const decAt = i => DV[i] ? G.deco.find(d => cellsD(d.k, d.i).includes(i)) : null, ready = d => d.p >= 1;

  /* ---------- Земля под улицей ---------- */
  /* дорога и посадки сильнее дорожки: такая клетка чистится сразу */
  const over = i => G.gr[i] >= 2 || G.tree[i] || G.crop[i] || occ[i] || WK[i];
  let LAMPS = [], SPR = [], ver = 0;
  const sync = () => {
    PV.fill(0); DV.fill(0); PB.fill(0); PM = 1; DN = 0; LAMPS = []; SPR = []; ver++; if (!G.pth) return;
    for (const o of [G.pth, G.pthp]) for (const i in o) if (over(i)) delete o[i]; else { PB[i] = 1; if (o === G.pth) { PV[i] = o[i]; PM = Math.max(PM, PK[o[i]]); } }
    for (const d of G.deco) { const v = d.k === 'arch' ? 2 : 1; if (v < 2) DN++; for (const i of cellsD(d.k, d.i)) DV[i] = v, PB[i] = 1; if (ready(d)) { if (DEC[d.k].r) LAMPS.push([...Object.values(midD(d)), DEC[d.k].r]); if (d.k === 'spring') SPR.push(d.i); } } if (MODS.tent) MODS.tent.mark(); if (MODS.mech) MODS.mech.mark(); if (MODS.arena) MODS.arena.mark();
  };
  const wipe = () => { for (const o of [G.pth, G.pthp]) for (const i in o) if (over(i)) return sync(); };
  /* что уже лежит на клетке и дорожку не пустит */
  const thing = i => { const b = G.bty || {}, at = (x, y) => (x | 0) === X(i) && (y | 0) === Y(i); return (b.stump || []).some(s => at(s.x, s.y)) ? 'Здесь пень' : (b.art || []).some(a => !(a.yy >= N) && !a.rm && at(a.x, a.yy)) || G.elves.some(e => { const w = e.bty && e.bty.wip; return w && at(w.x, w.y); }) ? 'Здесь образ' : (G.wp || []).some(p => p.i === i) || G.sh && (G.sh.nt || []).some(p => p.i === i) ? 'Здесь дикий куст' : (G.bog || []).some(p => p.i === i) ? 'Здесь болотная кочка' : (G.life && G.life.things || []).some(t => !t.gone && at(t.x, t.y)) ? 'Здесь вещь эльфа' : ''; };
  const layNo = i => G.gr[i] === 4 ? 'Здесь камень' : G.gr[i] >= 2 ? 'Здесь вода' : G.tree[i] ? 'Здесь дерево' : occ[i] ? 'Место занято' : WK[i] ? 'Здесь стена' : G.crop[i] && G.crop[i].g >= 0 ? 'Здесь растёт урожай' : DV[i] === 1 ? 'Здесь украшение' : MODS.mech.at(i) || MODS.mech.bed(i) ? 'Здесь механизм или русло' : thing(i);
  /* bed: пустую грядку игрок заменить может, сама дорожка её не трогает */
  const wild = i => !layNo(i) && !G.crop[i];
  /* намечает клетки, вернёт сколько */
  const plan = (cs, k) => { let n = 0; for (const i of cs) { if (layNo(i) || G.pth[i] === k && !G.pthp[i]) continue; if (G.pth[i] === k) { delete G.pthp[i]; continue; } if (G.crop[i]) G.crop[i] = null; G.pthp[i] = k; delete G.pno[i]; n++; } sync(); return n; };
  const rub = cs => { for (const i of cs) if (DV[i] !== 2) { delete G.pth[i]; delete G.pthp[i]; } sync(); };
  const decNo = (k, x, y) => {
    const [w, h] = DEC[k].g; if (x < 0 || y < 0 || x + w > N || y + h > N) return 'За краем леса';
    for (const i of cellsD(k, ix(x, y))) { if (DV[i]) return 'Здесь уже есть украшение'; const e = G.crop[i] ? 'Здесь грядка' : layNo(i); if (e) return e; if (k === 'arch' ? !PB[i] : PB[i]) return k === 'arch' ? 'Арку ставят на дорожку' : 'Здесь дорожка. Поставьте рядом'; } return '';
  };
  const put1 = (k, x, y) => { const e = decNo(k, x, y); if (e) return e; G.deco.push({ id: G.nid++, k, i: ix(x, y), p: 0 }); sync(); return ''; };
  const take1 = d => { if (d.pd && !ready(d)) DEC[d.k].pay(-1); G.deco = G.deco.filter(q => q !== d); sync(); };

  /* ---------- По натоптанному ---------- */
  /* от самых хоженых клеток к сети дешёвым путём; нехоженая клетка дороже, через грядку можно, но сама грядка остаётся */
  const net = max => {
    const tr = i => G.trod[i] || 0, on = new Uint8Array(NN), o = []; let any = 0, mx = 0; for (let i = 0; i < NN; i++) { if (PB[i] && DV[i] !== 1) { on[i] = 1; if (heart(i) < 20) any = 1; } }
    const L = Object.keys(G.trod).map(Number).filter(i => tr(i) > 3 && heart(i) < 20 && !on[i] && wild(i)).sort((a, b) => tr(b) - tr(a) || a - b); for (const i of L) mx = Math.max(mx, tr(i)); if (!L.length) return o;
    if (!any) { const f = L.find(i => heart(i) < 4) ?? L[0]; on[f] = 1; o.push(f); }
    const d = new Float64Array(NN), f = new Int32Array(NN), dn = new Uint8Array(NN);
    for (const t of L.slice(0, 200)) {
      if (o.length >= max) break; if (on[t]) continue; d.fill(1e9); f.fill(-1); dn.fill(0); d[t] = 0; const H = [[0, t]]; let e = -1;
      while (H.length) {
        const top = H[0], l = H.pop(); if (H.length) { let i = 0; H[0] = l; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= H[i][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } }
        const c = top[1]; if (dn[c]) continue; dn[c] = 1; if (on[c]) { e = c; break; } if (d[c] > 20) break;
        for (const z of near4(c)) { if (dn[z]) continue; const bed = G.crop[z] && !occ[z]; if (!on[z] && !bed && !wild(z)) continue; const v = d[c] + (on[z] ? 0 : bed ? 1.5 : 1 + 2 * (1 - Math.min(1, tr(z) / mx * 4))); if (v < d[z]) { d[z] = v; f[z] = c; H.push([v, z]); let i = H.length - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } } }
      }
      if (e < 0) continue; const p = []; for (let c = e; c >= 0; c = f[c]) if (!on[c] && !G.crop[c]) p.push(c); if (p.length > 12 || o.length + p.length > max) continue;
      /* улица, а не площадь: клетка, которая замкнула бы квадрат 2 на 2, не нужна */
      for (const c of p) on[c] = 1; if (p.some(c => [[1, N], [1, -N], [-1, N], [-1, -N]].some(([a, b]) => on[c + a] && on[c + b] && on[c + a + b]))) { for (const c of p) on[c] = 0; continue; } for (const c of p) { on[c] = 1; o.push(c); }
    }
    return o;
  };

  /* ---------- Работа ---------- */
  const busy = (e, k, f) => G.elves.filter(q => q !== e && q.job && q.job.k === k && f(q.job));
  const stones = () => { let n = 0; for (const i in G.pthp) if (G.pthp[i] === 3) n++; return Math.max(0, Math.ceil((n - G.pst) / 5)) + 4 * G.deco.filter(d => d.k === 'spring' && !d.pd).length; };
  /* ближняя к Сердцу клетка; at: продолжать рядом с уже уложенной */
  const cellFor = (e, w, at) => {
    const T1 = new Set(G.elves.filter(q => q !== e && q.job && q.job.i != null).map(q => q.job.i)); let b = -1, bd = 1e9;
    for (const s in G.pthp) { const i = +s, q = PATH[G.pthp[i]]; if (q.w !== w || T1.has(i) || G.pno[i] > G.t || !q.cost()) continue; const d = at == null ? heart(i) + Math.hypot(X(i) - e.x, Y(i) - e.y) * .15 : Math.hypot(X(i) - X(at), Y(i) - Y(at)); if (at != null && d > 3) continue; if (d < bd) { bd = d; b = i; } } return b;
  };
  const decFor = (e, w) => { let b = null, bd = 1e9; for (const d of G.deco) { const q = DEC[d.k]; if (ready(d) || q.w !== w || G.pno[d.i] > G.t || !d.pd && !q.has() || busy(e, 'deco', j => j.id === d.id).length) continue; const l = heart(d.i) + Math.hypot(X(d.i) - e.x, Y(d.i) - e.y) * .15; if (l < bd) { bd = l; b = d; } } return b; };
  /* пока на грядках есть что сеять или убирать, садовники мох и грибы не кладут */
  const sowing = q => q.w === 'garden' && !G.foes.length && G.crop.some((c, i) => c && CROPS[c.k] && (c.g >= 1 || !(c.g >= 0) && MODS.garden.sow(i, c.k))), WAITS = 'Садовники сначала сеют и убирают';
  const jobFor = (e, w) => { const i = cellFor(e, w); if (i >= 0) return { k: 'pave', i, n: 0, t: 0, w }; const d = decFor(e, w); return d ? { k: 'deco', id: d.id, i: d.i, t: 0 } : null; };
  /* хор ждёт голоса и собрать его можно: стройка дома важнее улицы */
  const choir = e => e.pr.sing > 0 && sites().some(s => G.elves.filter(q => q.job && q.job.k === 'sing' && q.job.id === s.id).length < s.need && G.elves.filter(q => !q.down && q.pr.sing > 0).length >= s.need);
  const seat = (d, s) => ({ x: X(d.i) + .5 + s, y: Y(d.i) + .72 }), benchFor = (e, only) => { let b = null, bd = 1e9; for (const d of G.deco) { if (d.k !== 'bench' || !ready(d) || only && d !== only || !only && G.pno[d.i] > G.t) continue; const on = busy(e, 'bench', j => j.id === d.id).map(q => q.job.s); if (on.length > 1) continue; const l = Math.hypot(X(d.i) + 1 - e.x, Y(d.i) + .5 - e.y) - (on.length ? 12 : 0); if (l < bd && l < 24) { bd = l; b = { k: 'bench', id: d.id, s: on[0] === 0 ? 1 : 0, t: 7, w: 0 }; } } return b; };

  MODS.street = {
    jobn: { pave: 'кладёт дорожку', deco: 'украшает улицу', bench: 'отдыхает на скамье' },
    PATH, DEC, sync, wipe, layNo, workOf: j => { const d = j.k === 'deco' && byId(G.deco, j.id); return d ? DEC[d.k].w : ''; }, stone: () => G.pthp ? stones() : 0,
    lit: f => { if (f.y < N) for (const l of LAMPS) if (Math.hypot(f.x - l[0], f.y - l[1]) <= l[2]) return true; return false; },
    wet: i => SPR.some(j => Math.hypot(Math.max(X(j) - X(i), 0, X(i) - X(j) - 1), Math.max(Y(j) - Y(i), 0, Y(i) - Y(j) - 1)) <= 4),
    crop: i => SPR.length && MODS.street.wet(i) ? 1.05 : 1,
    /* красота улицы во дворе: по одному украшению каждого вида и дорожки, вместе не больше +4 */
    yard() { const K = {}; let n = 0; if (!G.pth) return { K, n, v: 0 }; for (const d of G.deco) { const m = midD(d); if (ready(d) && Math.hypot(m.x - HX, m.y - HY) <= FARR) K[d.k] = 1; } for (const i in G.pth) if (heart(+i) <= FARR) n++; let v = Math.min(1.5, Math.floor(n / 15) * .5); for (const k in K) v += k === 'flower' && season() === 3 ? 0 : DEC[k].b; return { K, n, v: Math.min(4, v), all: v }; },
    pretty: () => MODS.street.yard().v,
    init(g) { g.pth ??= {}; g.pthp ??= {}; g.deco ??= []; g.trod ??= {}; g.pst ??= 0; g.pno ??= {}; sync(); },
    occ() { sync(); },
    slow() {
      for (const e of G.elves) if (e.mv && e.y < N && !e.down) { const i = ix(e.x | 0, e.y | 0); G.trod[i] = (G.trod[i] || 0) + 1; }
      wipe();
    },
    month(m) {
      for (const i in G.pno) if (!(G.pno[i] > G.t)) delete G.pno[i]; for (const i in G.trod) { if (m === 1) G.trod[i] = G.trod[i] >> 1; if (G.trod[i] < 2) delete G.trod[i]; }
      if (!G.trodS && G.t > YEAR * .7 && !Object.keys(G.pth).length && Object.values(G.trod).some(v => v > 40)) { G.trodS = 1; say('Эльфы протоптали тропы. По ним можно проложить дорожку: меню «Петь», вкладка «Улица».', 'good'); }
    },
    work(e, w) { if (w !== 'garden' && w !== 'craft' || G.foes.length || !DN && !Object.keys(G.pthp).length && !G.deco.length) return null; const j = jobFor(e, w); return j && !choir(e) ? j : null; },
    idle(e) { return e && DN && !(e.gz > G.t) ? benchFor(e) : null; },
    command(e, t) {
      if (t.t === 'street' && G.pthp[t.i]) { const w = PATH[G.pthp[t.i]].w, i = cellFor(e, w); if (i < 0) return PATH[G.pthp[t.i]].cost() ? 'Эту дорожку уже кладут' : 'Не хватает: ' + low1(PATH[G.pthp[t.i]].c); give(e, { k: 'pave', w }); return 'ok'; }
      if (t.t !== 'deco') return null; const d = byId(G.deco, t.id); if (!d) return 'Украшения уже нет';
      if (ready(d)) { if (d.k !== 'bench') return null; if (!benchFor(e, d)) return 'Скамья занята'; give(e, { k: 'bench', id: d.id }); return 'ok'; }
      if (!d.pd && !DEC[d.k].has()) return DEC[d.k].no(); if (busy(e, 'deco', j => j.id === d.id).length) return 'Над этим уже работают'; delete G.pno[d.i]; give(e, { k: 'deco', id: d.id }); return 'ok';
    },
    obey(e, o) {
      if (o.k === 'pave') { const i = cellFor(e, o.w); return i >= 0 ? { k: 'pave', i, n: 0, t: 0, w: o.w } : null; }
      if (o.k === 'deco') { const d = byId(G.deco, o.id); return d && !ready(d) && (d.pd || DEC[d.k].has()) && !(G.pno[d.i] > G.t) ? { k: 'deco', id: d.id, i: d.i, t: 0 } : null; }
      if (o.k === 'bench') { e.ord = null; const d = byId(G.deco, o.id); return d ? benchFor(e, d) : null; } return null;
    },
    run(e, j, dt, h) {
      if (j.k === 'bench') {
        const d = byId(G.deco, j.id); if (!d || !ready(d) || G.foes.length) { h.fin(); return true; } const p = seat(d, j.s); j.w += dt; if (j.w > 40) { G.pno[d.i] = G.t + DAY; h.fin(); return true; }
        if (!go(e, p.x, p.y, dt, .3)) return true; e.mv = 0; if (Math.hypot(e.x - p.x, e.y - p.y) > 1.2) { G.pno[d.i] = G.t + DAY; h.fin(); return true; }
        if (!j.at) { j.at = 1; e.x = p.x; e.y = p.y; } j.w = 0; const q = busy(e, 'bench', z => z.id === d.id && z.at)[0]; e.fl = q ? q.x < e.x ? 1 : 0 : e.fl; j.t -= dt; if (j.t > 0) return true;
        if (!(e.gz > G.t)) { e.gz = G.t + DAY; feel(e, 'Посидели на скамье', 3, 1); if (q) { for (const [a, b] of [[e, q], [q, e]]) { const r = rel(a, b.id); r.m = Math.max(r.m, Math.min(70, r.m + 2)); } FX.push({ k: 'heart', x: X(d.i) + 1, y: e.y }); } } h.fin(); return true;
      }
      if (j.k === 'pave') {
        const k = G.pthp[j.i]; if (!k || G.foes.length || !PATH[k].cost()) { h.fin(); return true; } const x = X(j.i) + .5, y = Y(j.i) + .5, q = PATH[k]; j.t += dt;
        if (!go(e, x, y, dt, .8) && j.t < 60) return true; e.mv = 0; if (Math.hypot(e.x - x, e.y - y) > 1.5) { G.pno[j.i] = G.t + DAY; h.fin(); return true; }
        if (!h.act(q.w, q.l)) return true; q.pay(); G.pth[j.i] = k; delete G.pthp[j.i]; sync(); FX.push({ k: 'spark', x, y: y + .3 });
        if (!Object.keys(G.pthp).length) say(`Дорожка готова. Клеток в роще: ${Object.keys(G.pth).length}.`, 'good', x, y);
        const n = j.n < 5 ? cellFor(e, q.w, j.i) : -1; if (n < 0) { h.fin(); return true; } j.i = n; j.n++; j.p = 0; j.t = 0; return true;
      }
      if (j.k === 'deco') {
        const d = byId(G.deco, j.id); if (!d || ready(d) || G.foes.length) { h.fin(); return true; } const q = DEC[d.k], m = midD(d); j.t += dt;
        if (!go(e, m.x, Y(d.i) + q.g[1] + .3, dt, 1) && j.t < 60) return true; e.mv = 0; if (Math.hypot(e.x - m.x, e.y - m.y) > 3) { G.pno[d.i] = G.t + DAY; h.fin(); return true; }
        if (!d.pd) { if (!q.has()) { h.fin(); return true; } q.pay(1); d.pd = 1; } j.t = 0; e.fl = m.x < e.x ? 1 : 0; d.p = Math.min(1, d.p + dt * spd(e, q.w) / q.l); learnSk(e, q.w, dt); if (d.p < 1) return true;
        sync(); FX.push({ k: 'spark', x: m.x, y: m.y }); say(`${q.n}: готово. ${e.n} ${gv(e, 'сделал', 'сделала')}.`, 'good', m.x, m.y); h.fin(); return true;
      }
      return false;
    },
    test: { plan, rub, net, layNo, decNo, put1, take1, cellFor, near4 }
  };

  /* ---------- Рисунок ---------- */
  /* соседи: 1 верх, 2 право, 4 низ, 8 лево, и углы 16 32 64 128, когда заняты обе стороны */
  const maskAt = (x, y, on) => { const n = on(x, y - 1), e = on(x + 1, y), s = on(x, y + 1), w = on(x - 1, y); return (n ? 1 : 0) | (e ? 2 : 0) | (s ? 4 : 0) | (w ? 8 : 0) | (n && e && on(x + 1, y - 1) ? 16 : 0) | (s && e && on(x + 1, y + 1) ? 32 : 0) | (s && w && on(x - 1, y + 1) ? 64 : 0) | (n && w && on(x - 1, y - 1) ? 128 : 0); };
  const shape = (m, a, r) => {
    const b = 32 - a, k = 5, [n, e, s, w] = [m & 1, m & 2, m & 4, m & 8]; let d = '';
    d = n ? `M${m & 128 && w ? 0 : a} 0` : `M${w ? 0 : a + r} ${a}`;
    if (n) d += m & 16 && e ? 'L32 0' : e ? `L${b} 0L${b} ${a - k > 0 ? a - k : 0}Q${b} ${a} 32 ${a}` : `L${b} 0`; else d += e ? `L32 ${a}` : `L${b - r} ${a}Q${b} ${a} ${b} ${a + r}`;
    if (e) d += m & 32 && s ? 'L32 32' : s ? `L32 ${b}Q${b} ${b} ${b} 32` : `L32 ${b}`; else d += s ? `L${b} 32` : `L${b} ${b - r}Q${b} ${b} ${b - r} ${b}`;
    if (s) d += m & 64 && w ? 'L0 32' : w ? `L${a} 32Q${a} ${b} 0 ${b}` : `L${a} 32`; else d += w ? `L0 ${b}` : `L${a + r} ${b}Q${a} ${b} ${a} ${b - r}`;
    if (w) d += m & 128 && n ? 'L0 0' : n ? `L0 ${a}Q${a} ${a} ${a} 0` : `L0 ${a}`; else d += n ? `L${a} 0` : `L${a} ${a + r}Q${a} ${a} ${a + r} ${a}`; return d + 'Z';
  };
  const COL = { 1: ['#3f7048', '#2c5338', '#6da85a', '#a8d072'], 2: ['#6a4f5e', '#4b3646', '#8a6c78'], 3: ['#87786a', '#62564c', '#cfc7ba'] };
  const pathSpr = (k, m, v, s) => spr(`st${k}_${m}_${v}_${s}`, 32, 32, c => {
    const C = COL[k], R = rng(k * 977 + v * 131 + 7), a = 3; c.save(); pth(c, shape(m, a, 9), C[1]); { c.save(); c.translate(0, -1.4); pth(c, shape(m, a + 1.2, 8.5), C[0]); c.restore(); }
    c.clip(new Path2D(shape(m, a + .6, 9))); const dot = (n, f) => { for (let i = 0; i < n; i++) f(R() * 32, R() * 32, R()); };
    if (k === 1) { dot(15, (x, y, q) => el(c, x, y, 3 + q * 2, 2.2 + q, q < .5 ? '#4d8350' : C[2])); dot(12, (x, y, q) => el(c, x, y - 1, 1.6, 1.1, C[3])); if (s === 2) dot(4, (x, y, q) => el(c, x, y, 2.6, 1.3, q < .5 ? '#d98a3c' : '#c4582f', q * 3)); }
    if (k === 2) { dot(7, (x, y, q) => el(c, x, y, 3, 1.4, C[q < .5 ? 1 : 2])); for (let i = 0; i < 5; i++) { const x = 5 + (i * 11 + v * 7) % 23, y = 7 + (i * 13 + v * 5) % 21, r = 2.6 + R() * 1.6, f = ['#ffd9a8', '#f2a6c0', '#bfe3ff', '#ffe9b8'][(i + v) % 4]; el(c, x, y + 2, 1.2, 2, '#efe2d0'); el(c, x, y, r, r * .72, f); el(c, x - r * .3, y - r * .25, r * .35, r * .22, '#fffdf2'); } }
    if (k === 3) for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const X0 = x * 7 + (y % 2) * 3.2 + R() * 1.6 - .5, Y0 = y * 6.6 + 2.6 + R() * 1.4, r = 2.7 + R() * .9; el(c, X0 + .5, Y0 + .9, r, r * .8, C[1]); el(c, X0, Y0, r, r * .78, ['#cfc7ba', '#b2a89b', '#e3dccf', '#a99c9a'][(x * 3 + y + v) % 4]); el(c, X0 - .8, Y0 - .8, r * .4, r * .25, 'rgba(255,255,255,.55)'); }
    if (s === 3) dot(k === 1 ? 9 : 6, (x, y, q) => el(c, x, y, 2.4 + q * 2.4, 1.6 + q, 'rgba(240,246,255,.85)')); c.restore();
  });
  /* тропа: мягкое пятно примятой травы, соседние сливаются */
  const wornSpr = v => spr('stw' + v, 56, 56, c => { const R = rng(v * 71 + 5); for (const [x, y, r] of [[28, 28, 27], [22 + R() * 12, 24 + R() * 8, 17]]) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(176,160,98,.6)'); g.addColorStop(.55, 'rgba(176,160,98,.36)'); g.addColorStop(1, 'rgba(176,160,98,0)'); el(c, x, y, r, r, g); } for (let i = 0; i < 7; i++) el(c, 14 + R() * 28, 15 + R() * 26, 2.4, .9, R() < .5 ? 'rgba(120,112,60,.45)' : 'rgba(214,200,140,.55)', R() * 3); });
  const drawCell = (c, k, x, y, on, s, a) => { if (a < 1) c.globalAlpha = a; c.drawImage(pathSpr(k, maskAt(x, y, on), (x * 7 + y * 13) % 3, s), x * T, y * T, 32, 32); if (a < 1) c.globalAlpha = 1; };
  const lit1 = (x, y) => (x + y * 2) % 3 === 0;
  /* натоптанное: восемьдесят самых хоженых клеток, где ничего нет */
  let WC = { t: -1, v: -1, g: null, m: new Map() };
  const worn = () => {
    const t = Math.floor(G.t / 20); if (WC.t === t && WC.v === ver && WC.g === G.trod) return WC.m; const m = new Map(), L = Object.entries(G.trod).map(q => [+q[0], q[1]]).filter(q => q[1] > 9 && !PB[q[0]] && free(q[0])).sort((a, b) => b[1] - a[1]), top = L.length ? L[Math.min(79, L.length - 1)][1] : 0;
    for (const [i, v] of L.slice(0, 160)) if (v >= top * .55) m.set(i, Math.min(.85, .3 + .3 * v / Math.max(top, 10))); WC = { t, v: ver, g: G.trod, m }; return m;
  };
  const S2 = '#8a5a3c', S1 = '#5f3a30', S3 = '#b98a58';
  const shadow = (c, x, y, a, b) => el(c, x, y, a, b, 'rgba(24,26,52,.26)');
  const LEAF = [['#2f6b45', '#4b9457', '#8cc46c'], ['#2a6040', '#3f8450', '#79b45f'], ['#8c4a26', '#c47a34', '#efb25a'], ['#6f7f8f', '#cfdcec', '#ffffff']];
  /* рисунок украшения: размер и точка левого верхнего угла клетки */
  const DRAW = {
    flower: [40, 40, 4, 6, (c, s) => { shadow(c, 20, 30, 17, 8); el(c, 20, 26, 16, 10, '#7d6f63'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; el(c, 20 + Math.cos(a) * 14.4, 26 + Math.sin(a) * 8.6, 3.6, 2.8, ['#cfc7ba', '#b2a89b', '#e3dccf'][i % 3]); } el(c, 20, 25, 11.5, 6.6, s === 3 ? '#e6eefa' : '#4f7f45'); if (s === 3) { for (const x of [13, 18, 24, 28]) pth(c, `M${x} 26l${x % 3 - 1} -7`, 0, '#7a5a48', 1.2); return; } const F = [['#fff', '#ffd45c'], ['#f58fb2', '#fff0b8'], ['#ffd45c', '#c97a2a'], ['#b79af0', '#fff6c9']], P = [[11, 23], [16, 27], [21, 22], [26, 26], [30, 23], [15, 20], [25, 19], [20, 29]]; for (const [x, y] of P) pth(c, `M${x} ${y + 3}v-6`, 0, '#3f7a42', 1.4); P.forEach(([x, y], i) => { const f = F[(i + s) % 4]; for (let a = 0; a < 5; a++) el(c, x + Math.cos(a * 1.257) * 2.3, y - 4 + Math.sin(a * 1.257) * 2, 1.7, 1.6, f[0]); el(c, x, y - 4, 1.3, 1.2, f[1]); }); }],
    bench: [72, 40, 4, 10, (c, s) => { shadow(c, 36, 34, 31, 6); pth(c, 'M8 13Q36 7 64 13L63 19Q36 13 9 19Z', S2, S1, 1.4); pth(c, 'M10 12Q36 8 60 12', 0, S3, 1.6); for (const x of [13, 36, 59]) pth(c, `M${x} 17v9`, 0, S1, 3); pth(c, 'M10 31v5M62 31v5M36 31v6', 0, S1, 5); pth(c, 'M5 24Q36 20 67 24L66 32Q36 29 6 32Z', S2, S1, 1.4); pth(c, 'M7 25.4Q36 21.6 65 25.4', 0, S3, 2.2); pth(c, 'M14 29Q36 26.400 58 29', 0, S1, .9); const L = LEAF[s]; for (const [x, y] of [[6, 13], [10, 9], [65, 14], [61, 9]]) el(c, x, y, 4, 3, L[1]); for (const [x, y] of [[8, 11], [63, 11]]) el(c, x, y, 2, 1.4, L[2]); if (s === 3) pth(c, 'M8 23Q36 19 64 23Q36 25 8 23Z', '#f4f8ff'); }],
    lamp: [44, 72, 6, 38, (c, s) => { shadow(c, 23, 64, 11, 5); pth(c, 'M20 64Q17 44 20 30Q21 14 33 14', 0, S1, 6); pth(c, 'M20 64Q17 44 20 30Q21 14 33 14', 0, S2, 3.8); pth(c, 'M18.500 60Q16.500 44 19 31', 0, S3, 1.1); pth(c, 'M33 14v6', 0, S1, 1.6); el(c, 33, 28, 8, 9.5, S1); const g = c.createRadialGradient(33, 28, 0, 33, 28, 8); g.addColorStop(0, '#fffbe0'); g.addColorStop(.55, '#ffe08a'); g.addColorStop(1, '#e0a03c'); el(c, 33, 28, 6.4, 8, g); pth(c, 'M33 19v18M28 21Q25.500 28 28 35M38 21Q40.500 28 38 35', 0, S1, 1.3); pth(c, 'M15 65Q20 58 26 65Z', S1); const L = LEAF[s]; for (const [x, y] of [[20, 20], [15, 25], [24, 15], [30, 12]]) el(c, x, y, 5, 3.400, L[0], -.6); for (const [x, y] of [[19, 19], [23, 14], [29, 11]]) el(c, x, y, 2.8, 1.6, L[2], -.6); }],
    amber: [44, 72, 6, 38, (c, s) => { shadow(c, 22, 64, 13, 5.5); trunk(c, 22, 63, 13, 26, S2, S1, 0); pth(c, 'M12 63Q22 57 32 63', 0, S1, 2); pth(c, 'M17 40Q8 34 9 22M27 40Q36 34 35 22', 0, S1, 4.4); pth(c, 'M17 40Q8 34 9 22M27 40Q36 34 35 22', 0, S2, 2.6); const g = c.createRadialGradient(20, 23, 1, 22, 25, 15); g.addColorStop(0, '#fff3c0'); g.addColorStop(.45, '#ffb93f'); g.addColorStop(1, '#c0661c'); pth(c, 'M22 6L31 16L29 34L22 40L15 34L13 16Z', g, '#8a4416', 1.6); pth(c, 'M22 6L19 18L22 40M19 18L13 16M19 18L31 16', 0, 'rgba(255,246,210,.75)', 1.1); el(c, 18, 15, 2, 3, 'rgba(255,255,255,.7)', .4); const L = LEAF[s]; for (const [x, y] of [[9, 21], [35, 21], [12, 34], [33, 35]]) { el(c, x, y, 4.4, 3, L[0]); el(c, x - .6, y - .8, 2.6, 1.6, L[2]); } }],
    arch: [60, 84, 14, 50, (c, s) => { shadow(c, 11, 76, 9, 4); shadow(c, 49, 76, 9, 4); for (const [w, f] of [[8, S1], [5.6, S2]]) pth(c, 'M11 76Q7 48 12 32Q18 14 30 13Q42 14 48 32Q53 48 49 76', 0, f, w); pth(c, 'M9.500 70Q7 48 12 33', 0, S3, 1.300); const L = LEAF[s]; for (const [x, y, r] of [[8, 42, 7], [11, 30, 8], [18, 20, 8.500], [30, 14, 9.500], [42, 20, 8.500], [49, 30, 8], [52, 42, 7]]) { el(c, x + .6, y + 1.4, r, r * .8, L[0]); el(c, x, y, r * .85, r * .66, L[1]); el(c, x - r * .25, y - r * .25, r * .42, r * .3, L[2]); } if (s < 2) for (const [x, y] of [[13, 25], [24, 13], [37, 14], [47, 26], [8, 39], [52, 38]]) { el(c, x, y, 2.4, 2.2, s ? '#ffd45c' : '#ffd3de'); el(c, x, y, .9, .9, '#fff6c9'); } }],
    archS: [52, 92, 10, 58, (c, s) => { shadow(c, 26, 86, 9, 4); shadow(c, 26, 60, 7, 3); for (const [w, f] of [[7, S1], [4.800, S2]]) { pth(c, 'M27 60Q30 40 26 24', 0, f, w * .85); pth(c, 'M25 86Q20 56 24 26', 0, f, w); } const L = LEAF[s]; for (const [x, y, r] of [[30, 42, 6], [16, 30, 8], [35, 28, 8.500], [21, 20, 9.500], [31, 16, 9], [20, 46, 6]]) { el(c, x + .6, y + 1.400, r, r * .85, L[0]); el(c, x, y, r * .85, r * .7, L[1]); el(c, x - r * .25, y - r * .25, r * .42, r * .3, L[2]); } if (s < 2) for (const [x, y] of [[18, 26], [30, 13], [36, 27], [22, 42]]) { el(c, x, y, 2.4, 2.2, s ? '#ffd45c' : '#ffd3de'); el(c, x, y, .9, .9, '#fff6c9'); } }],
    spring: [80, 80, 8, 10, (c, s) => { shadow(c, 40, 50, 34, 24); el(c, 40, 45, 32, 23, '#62564c'); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = 5 + i % 3; el(c, 40 + Math.cos(a) * 28, 44 + Math.sin(a) * 19.5 + 1, r, r * .8, '#7d7166'); el(c, 40 + Math.cos(a) * 28, 43 + Math.sin(a) * 19.5, r * .92, r * .7, ['#cfc7ba', '#b2a89b', '#e3dccf'][i % 3]); } const g = c.createRadialGradient(38, 40, 2, 40, 44, 24); g.addColorStop(0, s === 3 ? '#f2f9ff' : '#c9f3f2'); g.addColorStop(.5, s === 3 ? '#cfe3f2' : '#6fc3d0'); g.addColorStop(1, s === 3 ? '#a9c6de' : '#3a87a5'); el(c, 40, 44, 23, 15, g); pth(c, 'M24 40Q32 35 40 38M42 51Q51 52 57 46M30 50Q34 53 38 52', 0, 'rgba(255,255,255,.65)', 1.2); for (const [x, y] of [[14, 32], [66, 34], [18, 58], [60, 60]]) { el(c, x, y, 6, 3.6, LEAF[s][0]); el(c, x - 1, y - 1, 3.8, 2.200, LEAF[s][2]); } el(c, 40, 41, 7, 5, '#8d8176'); el(c, 39, 39.500, 6, 4, '#cfc7ba'); if (s < 3) for (const [x, y, r] of [[40, 34, 3], [37, 37, 2.200], [43, 37, 2.200], [40, 29, 1.800]]) el(c, x, y, r, r * 1.2, 'rgba(236,253,255,.9)'); }]
  };
  const decSpr = (k, s) => { const q = DRAW[k], p = spr(`dc${k}_${s}`, q[0], q[1], c => q[4](c, s)); p.px = q[2]; p.py = q[3]; return p; };
  /* арка стоит поперёк дорожки: где соседи слева и справа, видна сбоку */
  const archK = i => (PB[i - 1] && !DV[i - 1] || PB[i + 1] && !DV[i + 1]) && !(PB[i - N] && !DV[i - N] || PB[i + N] && !DV[i + N]) ? 'archS' : 'arch';
  const drawD = (c, k, i, s) => { const p = decSpr(k === 'arch' ? archK(i) : k, s); c.drawImage(p, X(i) * T - p.px, Y(i) * T - p.py, p.w, p.h); };
  const icons = {}, icon = k => icons[k] ||= (() => {
    const v = document.createElement('canvas'), c = v.getContext('2d'); v.width = 144; v.height = 168; if (DEC[k]) { const p = decSpr(k, 1), z = Math.min(132 / p.w, 150 / p.h); c.drawImage(p, 72 - p.w * z / 2, 160 - p.h * z, p.w * z, p.h * z); return v.toDataURL(); }
    c.scale(1.5, 1.5); const on = (x, y) => [[0, 2], [0, 3], [1, 2], [1, 1], [2, 1], [2, 0]].some(q => q[0] === x && q[1] === y); for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) if (on(x, y)) c.drawImage(pathSpr(+k, maskAt(x, y, on), (x + y) % 3, 1), x * 32, y * 32 - 8, 32, 32); return v.toDataURL();
  })();
  Object.assign(MODS.street, {
    ground(c, V) {
      if (!G.pth) return; const W1 = worn(), P = G.pthp, on = (x, y) => inb(x, y) && !!(PV[ix(x, y)] || P[ix(x, y)]);
      if (W1.size) for (let y = V.y0 - 1; y <= V.y1; y++) for (let x = V.x0; x <= V.x1; x++) { const a = inb(x, y) && W1.get(ix(x, y)); if (a) { c.globalAlpha = V.s === 3 ? a * .7 : a; c.drawImage(wornSpr((x * 7 + y * 13) % 4), x * T - 12, y * T - 12, 56, 56); c.globalAlpha = 1; } }
      for (let y = V.y0; y <= V.y1; y++) for (let x = V.x0; x <= V.x1; x++) { const i = ix(x, y), k = PV[i], n = P[i]; if (!k && !n) continue; if (k) { drawCell(c, k, x, y, on, V.s, 1); if (k === 2 && lit1(x, y)) V.lights.push([x + .5, y + .5, 1.5, .55]); } if (n) { drawCell(c, n, x, y, on, V.s, k ? .6 : .45); c.fillStyle = 'rgba(255,246,201,.8)'; for (const q of [12, 16, 20]) c.fillRect(x * T + q - 1, y * T + 15, 2, 2); } }
    },
    drawL(c, V) {
      for (const d of G.deco) { const [w, h] = DEC[d.k].g, x = X(d.i), y = Y(d.i); if (x + w < V.x0 - 1 || x > V.x1 + 1 || y + h < V.y0 - 1 || y > V.y1 + 3) continue; const on = ready(d);
        V.L.push([y + (d.k === 'flower' ? .5 : d.k === 'spring' ? 1.1 : d.k === 'bench' ? .6 : d.k === 'arch' ? .97 : .85), () => { c.globalAlpha = on ? 1 : .35 + d.p * .5; drawD(c, d.k, d.i, V.s); c.globalAlpha = 1; if (on && d.k === 'spring' && V.s < 3) { const q = V.time * .9 % 1; c.strokeStyle = `rgba(255,255,255,${.6 * (1 - q)})`; c.lineWidth = 1.3; c.beginPath(); c.ellipse(x * T + 32, y * T + 33, 8 + q * 13, 5 + q * 8, 0, 0, 7); c.stroke(); } }]);
        if (on && DEC[d.k].r) V.lights.push([x + (d.k === 'lamp' ? .85 : .5), y - (d.k === 'lamp' ? .3 : .4), DEC[d.k].r]);
      }
    },
    drawOver(c, V) {
      const q = V.sel; if (V.put || !q || q.t !== 'deco' && q.t !== 'street') return; c.strokeStyle = '#ffe08a'; c.lineWidth = 2; const box = (x, y, w, h) => { c.beginPath(); c.roundRect(x * T + 1, y * T + 1, w * T - 2, h * T - 2, 9); c.stroke(); };
      if (q.t === 'street') return PB[q.i] ? box(X(q.i), Y(q.i), 1, 1) : 0; const d = byId(G.deco, q.id); if (!d) return; box(X(d.i), Y(d.i), ...DEC[d.k].g); if (d.k === 'spring') { const m = midD(d); c.strokeStyle = 'rgba(160,225,235,.8)'; c.setLineDash([6, 6]); c.beginPath(); c.roundRect((m.x - 5) * T, (m.y - 5) * T, 10 * T, 10 * T, 4 * T); c.stroke(); c.setLineDash([]); }
    }
  });

  /* ---------- Экран ---------- */
  let tab = 0; const btn = (a, v, t, k, off) => `<button data-m="street" data-a="${a}" data-v="${v}" ${k ? `class="${k}"` : ''} ${off ? 'disabled' : ''}>${t}</button>`;
  const cellAt = q => { const x = Math.floor(q.x), y = Math.floor(q.y); return inb(x, y) ? ix(x, y) : -1; };
  const near = p => [G.elves, G.foes, G.animals].some(l => l.some(u => u.y < N && Math.hypot(u.x - p.x, u.y - .5 - p.y) < .5));
  /* соседние клетки одной дорожки */
  const stretch = i => { const s = [i], v = new Set(s); while (s.length) for (const j of near4(s.pop())) if (!v.has(j) && (G.pth[j] || G.pthp[j])) { v.add(j); s.push(j); } return [...v]; };
  /* клетки от a до b без косых шагов: дорожка нигде не рвётся */
  const line = (a, b) => { let x = X(a), y = Y(a); const X1 = X(b), Y1 = Y(b), dx = Math.abs(X1 - x), dy = Math.abs(Y1 - y), o = [a]; let ex = 0, ey = 0; while (x !== X1 || y !== Y1) { if (y === Y1 || x !== X1 && (ex + .5) / dx <= (ey + .5) / dy) { x += Math.sign(X1 - x); ex++; } else { y += Math.sign(Y1 - y); ey++; } o.push(ix(x, y)); } return o; };
  const add = (p, cs) => { const g = new Set(p.gap), w = new Set(p.wa); let bad = ''; for (const i of cs) { if (g.delete(i)) continue; const e = layNo(i); if (e) { bad = e; continue; } w.add(i); } p.gap = [...g]; p.wa = [...w]; return bad; };
  const cut = (p, cs) => { const w = new Set(p.wa), g = new Set(p.gap); for (const i of cs) if (!w.delete(i) && (G.pth[i] || G.pthp[i]) && DV[i] !== 2) g.add(i); p.wa = [...w]; p.gap = [...g]; };
  const fresh1 = p => p.wa.filter(i => G.pth[i] !== +p.rm && G.pthp[i] !== +p.rm);
  const draw = (C, k, i, o) => { C.setLv(0); C.startPut({ m: 'mod', mod: 'street', what: 'path', rm: String(k), v: 'b', wa: [], gap: [], ov: {}, co: [], a: null, at: i == null ? { x: C.cam.x, y: C.cam.y } : { x: X(i) + .5, y: Y(i) + .5 }, ...o }); };
  const spotFor = (k, cx, cy) => { let b = null, bd = 1e9; for (let y = Math.max(0, cy - 16 | 0); y < Math.min(N, cy + 17); y++) for (let x = Math.max(0, cx - 16 | 0); x < Math.min(N, cx + 17); x++) { if (decNo(k, x, y)) continue; const side = k !== 'arch' && cellsD(k, ix(x, y)).some(i => near4(i).some(j => PB[j] && !DV[j])) ? 1.5 : 0, hid = [1, 2, 3].some(n => y + n < N && (occ[ix(x, y + n)] || n < 3 && G.tree[ix(x, y + n)] && G.tree[ix(x, y + n)].g >= 1)) ? 6 : 0, d = Math.hypot(x + .5 - cx, y + .5 - cy) - side + hid; if (d < bd) { bd = d; b = [x, y]; } } return b; };
  const place = (C, k) => { C.setLv(0); const s = spotFor(k, C.cam.x, C.cam.y) || spotFor(k, HX, HY) || [Math.round(C.cam.x), Math.round(C.cam.y)]; C.startPut({ m: 'mod', mod: 'deco', what: 'deco', v: k, w: DEC[k].g[0], h: DEC[k].g[1], px: s[0], py: s[1], at: { x: s[0] + .5, y: s[1] + .5 } }); };
  /* хватает ли на всё намеченное */
  const price = (k, n) => k === 1 ? 'Бесплатно' : k === 2 ? `Маны: ${num(n * .5)}, есть ${G.mana | 0}` : `${gl(Math.max(0, Math.ceil((n - G.pst) / 5)))}, есть ${G.stone_n | 0}`;
  const have = () => { const n = Object.keys(G.pth).length, m = Object.keys(G.pthp).length, d = G.deco.filter(q => !ready(q)).length; return n + m + G.deco.length ? `<p>Дорожек: ${cl(n)}.${m ? `\nЖдут укладки: ${cl(m)}.` : ''}${d ? `\nЖдут мастера украшений: ${d}.` : ''}</p>` : ''; };
  const pcard = k => { const q = PATH[k], l = lockT(q); return `<button class="card" style="grid-column:span 2" data-m="street" ${l ? 'data-a="node"' : `data-a="path" data-v="${k}"`}><img src="${icon(k)}" alt=""><h3>${q.n}</h3><small>${q.d}</small><span class="${l ? 'lock' : 'm'}">${l || q.c}</span></button>`; };
  const dcard = k => { const q = DEC[k], l = lockT(q), a = !l && k === 'arch' && !Object.keys(G.pth).length && !Object.keys(G.pthp).length ? 'Сначала проложите дорожку' : '', n = G.deco.filter(d => d.k === k).length; return `<button class="card" style="grid-column:span 2" data-m="street" ${l ? `data-a="${has(q.need) ? 'jew' : 'node'}"` : `data-a="put" data-v="${k}"`} ${a ? 'disabled' : ''}><img src="${icon(k)}" alt=""><h3>${q.n}${n ? `, есть ${n}` : ''}</h3><small>${q.d}</small><span class="${l || a ? 'lock' : 'm'}">${l || a || `${q.c}${q.has() ? '' : `. ${q.no()}`}`}</span></button>`; };
  /* закрытое одной строкой: названия и что для них нужно */
  const later = () => { const nm = l => l.map(q => low1(q.n)).join(', '), A = [...Object.values(PATH), ...Object.values(DEC)], a = A.filter(q => q.n && !has(q.need)), b = A.filter(q => q.n && has(q.need) && q.open && !q.open()); return (a.length ? `<button class="card flat" data-m="street" data-a="node"><h3>Ещё для улицы: ${a.length}</h3><small>${cap1(nm(a))}.</small><span class="lock">Нужен узор «Галька и арки»: меню «Древо»</span></button>` : '') + b.map(q => `<p>${q.n}: ${low1(q.lock)}.</p>`).join(''); };
  const cap1 = s => s[0].toUpperCase() + s.slice(1);
  MODS.street.ui = {
    tab: () => tab, tabs: () => `<div class="tabs" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[['0', 'Здания'], ['1', 'Улица'], ['2', 'Механизмы']].map(t => `<button data-m="street" data-a="tab" data-v="${t[0]}" class="${tab === +t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>`,
    view: () => `${MODS.street.ui.tabs()}<p data-intro="street">Дорожку рисуют пальцем или мышью прямо на карте. По ней эльфы ходят быстрее.\nМох, грибы и клумба: работа садовника.\nОстальное: работа ремесленника.</p>${have()}<h3 class="rh">Дорожки</h3>${[1, 2, 3].filter(k => open1(PATH[k])).map(pcard).join('')}<div class="row"><button class="go" data-m="street" data-a="trod">По натоптанному</button>${Object.keys(G.pth).length + Object.keys(G.pthp).length ? btn('erase', '', 'Стереть дорожку') : ''}</div><small style="display:block;margin:2px 4px 8px">Роща сама наметит дорожку там, где эльфы ходят чаще.</small><h3 class="rh">Украшения</h3><p>${MODS.street.ui.sum()}</p>${Object.keys(DEC).filter(k => open1(DEC[k])).map(dcard).join('')}${later()}`,
    sum: () => { const y = MODS.street.yard(); return `Улица даёт красоте двора: +${num(y.v)} из +4.\nСчитается то, что не дальше ${FARR} клеток от Сердца. Украшения: по одному каждого вида.`; },
    yard() { const y = MODS.street.yard(), on = Object.keys(DEC).filter(k => y.K[k]), no = Object.keys(DEC).filter(k => !y.K[k]), nm = l => l.map(k => `${low1(DEC[k].n)} +${num(DEC[k].b)}`).join(', '); return `<div class="card flat"><h3>Улица: +${num(y.v)} из +4</h3><small>${on.length ? `Уже есть: ${nm(on)}.\n` : ''}${no.length ? `Не хватает: ${nm(no)}.\n` : ''}Дорожки: ${cl(y.n)} рядом с Сердцем, красота +${num(Math.min(1.5, Math.floor(y.n / 15) * .5))}.${y.n < 45 ? ` Ещё +0,5 через ${cl(15 - y.n % 15)}.` : ''}</small><div class="row">${btn('open', '', 'Украсить улицу', 'go')}</div></div>`; },
    act(a, v, C, D) {
      const s = C.sel, d = s && s.t === 'deco' && byId(G.deco, s.id);
      if (a === 'tab') { tab = +v; if (D && D.go) C.open('build'); else C.top(); return; } if (a === 'open') { tab = 1; C.open('build'); return; } if (a === 'node') { MODS.study.ui.show('road1'); C.open('tree'); setTimeout(() => { const n = document.querySelector('#sheet .tr .on'); if (n) n.scrollIntoView({ block: 'center' }); }, 80); return; } if (a === 'jew') return 'Поставьте в комнате янтарный стол: он сделает её янтарной мастерской';
      if (a === 'path') return void draw(C, v); if (a === 'erase') return void draw(C, 1, null, { v: 'e' }); if (a === 'put') return void place(C, v); if (a === 'more') return void draw(C, G.pthp[s.i] || G.pth[s.i], s.i);
      if (a === 'trod') { const l = net(80); if (!l.length) return Object.keys(G.pth).length ? 'Все хоженые места уже с дорожкой' : 'Троп пока нет. Подождите несколько месяцев, пока эльфы их протопчут'; draw(C, [3, 2, 1].find(k => G.pth[Object.keys(G.pth)[0]] === k) || 1, ix(HX, HY), { wa: l, td: 1 }); return; }
      /* первый, кто возьмётся: лучший в этом деле и послушный */
      if (a === 'now') { const w = d ? DEC[d.k].w : PATH[G.pthp[s.i] || 1].w; let no = 'Некому взяться'; for (const e of G.elves.filter(e => !e.down && !e.ord).sort((p, q) => q.sk[w] - p.sk[w])) { const r = deaf(e) || command(e, d ? { t: 'deco', id: d.id } : { t: 'street', i: s.i }); if (r === 'ok' || !r) { C.toast(`${e.n} займётся этим сейчас`, 'good'); return; } no = r; } return no; }
      if (a === 'rm1') { if (DV[s.i] === 2) return 'Сначала уберите арку'; rub([s.i]); C.open(''); return; }
      if (a === 'rmall') { const l = stretch(s.i); C.sure('Убрать дорожку', `Клеток: ${l.length}.\nМана и глыбы не вернутся.`, 'Убрать', () => { rub(l); C.open(''); }); return; }
      if (a === 'rmd' && d) { take1(d); C.open(''); C.toast(`${DEC[d.k].n}: убрано.`, 'good'); }
    },
    hit(p) { const i = cellAt(p); if (i < 0 || C1().lv) return null; let d = decAt(i); if (!d && i + N < NN && free(i)) { d = decAt(i + N); if (d && !DEC[d.k].t) d = null; } return d && !near(p) ? { t: 'deco', id: d.id } : null; },
    ground(p) { const i = cellAt(p); return i >= 0 && G.pth && (G.pth[i] || G.pthp[i]) ? { t: 'street', i } : null; },
    under(h) { if (h.t === 'deco') { const d = byId(G.deco, h.id); return d ? `<b>${DEC[d.k].n}.</b> ${ready(d) ? '' : d.p > 0 ? `Готово на ${Math.round(d.p * 100)}%.` : 'Ждёт мастера.'}` : ''; } if (h.t === 'street') { const k = G.pthp[h.i] || G.pth[h.i]; return k ? `<b>${PATH[k].n}.</b> ${G.pthp[h.i] ? sowing(PATH[k]) ? WAITS + '.' : 'Ждёт укладки.' : `Скорость ходьбы +${Math.round((PK[k] - 1) * 100)}%.`}` : ''; } return ''; },
    sel(s) {
      if (s.t === 'deco') { const d = byId(G.deco, s.id); if (!d) return null; const q = DEC[d.k], m = midD(d), far = Math.hypot(m.x - HX, m.y - HY) > FARR, twin = G.deco.some(z => z !== d && z.k === d.k && ready(z) && z.id < d.id && Math.hypot(midD(z).x - HX, midD(z).y - HY) <= FARR), who = q.w === 'garden' ? 'садовника' : 'ремесленника'; return [q.n, `<p>${q.d}</p>${ready(d) ? '' : `${d.p > 0 ? C1().bar('Готово', d.p * 100, 100, '#ffe08a') : ''}<p>${G.pno[d.i] > G.t ? 'Мастер не смог подойти. Попробует через месяц.' : !d.pd && !q.has() ? `${q.no()}.` : G.foes.length ? 'Ждёт конца набега.' : `Ждёт ${who}: он возьмётся, когда не будет дел важнее. Цена: ${q.c}.`}</p>`}${far ? '<p>Далеко от Сердца, красоту не даёт.</p>' : twin ? '<p>Такое украшение во дворе уже есть. Второе красоты не прибавляет.</p>' : ''}<div class="row">${ready(d) || G.foes.length || !d.pd && !q.has() ? '' : btn('now', '', 'Сделать сейчас', 'go')}${btn('put', d.k, 'Поставить ещё')}${btn('rmd', '', ready(d) ? 'Убрать' : 'Отменить')}</div><small>${ready(d) ? 'Цена не возвращается.' : d.pd ? 'Цена вернётся.' : ''}</small>`]; }
      if (s.t === 'street') { const k = G.pthp[s.i] || G.pth[s.i]; if (!k) return null; const q = PATH[k], l = stretch(s.i), w = l.filter(i => G.pthp[i]).length; return [q.n, `<p>${q.d}</p><p>Длина этой дорожки: ${cl(l.length)}.${w ? `\nЖдут укладки: ${cl(w)}. ${G.pthp[s.i] && !q.cost() ? `Не хватает: ${low1(q.c)}.` : sowing(q) ? `${WAITS}, потом положат дорожку. «Класть сейчас» пошлёт одного сразу.` : `Кладёт ${q.w === 'garden' ? 'садовник' : 'ремесленник'}, когда нет дел важнее.`}` : ''}</p><div class="row two">${G.pthp[s.i] && !G.foes.length && q.cost() ? btn('now', '', 'Класть сейчас', 'go') : ''}${btn('more', '', 'Рисовать дальше', G.pthp[s.i] ? '' : 'go')}${btn('rm1', '', 'Убрать клетку')}${btn('rmall', '', 'Убрать всю')}</div>`]; }
      return null;
    },
    chips(p) { const g = (a, b) => typeof innerWidth === 'number' && innerWidth < 700 ? b : a, K = [1, 2, 3].filter(k => open1(PATH[k])); return [...(K.length > 1 ? K.map(k => ['rm', String(k), PATH[k].s, g('Дорожка', '~0')]) : []), ['v', 'b', 'Кисть', g('Рисовать', '~1')], ['v', 'l', 'Линия', g('Рисовать', '~1')], ['v', 'e', 'Стереть', g('Рисовать', '~1')], ['v', 'trod', 'По натоптанному', '~2'], ...(p.hs && p.hs.length ? [['v', 'undo', 'Шаг назад', '~2']] : [])]; },
    chip(p, k, v, C) {
      if (v === 'undo') { const z = p.hs && p.hs.pop(); if (z) { [p.wa, p.gap] = JSON.parse(z); p.hl = z; p.a = null; } return true; }
      if (v === 'trod') { const l = net(80).filter(i => !p.wa.includes(i)); if (!l.length) C.toast(Object.keys(G.pth).length ? 'Все хоженые места уже с дорожкой' : 'Троп пока нет. Подождите несколько месяцев', 'warn'); else { p.wa = [...p.wa, ...l]; p.td = 1; if (p.v === 'e') p.v = 'b'; } return true; } p.a = null; return false;
    },
    keep(p) { const z = JSON.stringify([p.wa, p.gap]); if (p.hl === z) return false; if (p.hl != null) { (p.hs || (p.hs = [])).push(p.hl); if (p.hs.length > 40) p.hs.shift(); } p.hl = z; return p.hs && p.hs.length === 1; },
    paint(p, a, q, first) {
      const i = cellAt(a), j = cellAt(q); if (first) { p.bj = i; p.l0 = { wa: p.wa, gap: p.gap }; p.a = null; } if (i < 0 || j < 0 || p.bj < 0) return true;
      if (p.v === 'l') { p.wa = p.l0.wa; p.gap = p.l0.gap; add(p, line(i, j)); return true; } const l = line(p.bj, j); p.v === 'e' ? cut(p, l) : add(p, l); p.bj = j; return true;
    },
    tap(p, q, C) {
      const i = cellAt(q); if (i < 0) return; if (p.v === 'e') return cut(p, [i]);
      if (p.v === 'l') { if (p.a == null) { p.a = i; return; } add(p, line(p.a, i)); p.a = null; return; } if (p.wa.includes(i)) p.wa = p.wa.filter(z => z !== i); else { const e = add(p, [i]); if (e) C.toast(`${e}. Дорожка сюда не ляжет`, 'warn'); }
    },
    steps: p => ['Отмена', !fresh1(p).length && p.gap.length ? 'Стереть' : 'Проложить'],
    putInfo(p) {
      const k = +p.rm, q = PATH[k], n = fresh1(p).length, g = p.gap.length, fin = matchMedia('(pointer:coarse)').matches, tip = { b: 'Ведите по земле.', l: p.a != null ? 'Коснитесь конца линии.' : 'Протяните линию от начала до конца.', e: 'Ведите по дорожке: лишнее сотрётся.' }[p.v], mv = `Карту двигают ${fin ? 'двумя пальцами' : 'клавишами WASD'}.`;
      if (!n && !g) return { bad: 1, soft: 1, t: p.v === 'e' ? 'Стереть дорожку' : `${q.n}: нарисуйте её`, d: `${tip} ${mv}` };
      return { bad: '', t: [n ? cl(n) : '', g ? `стереть ${cl(g)}` : ''].filter(Boolean).join(', '), d: `${n ? `${price(k, n)}.` : ''}${n && !q.cost() ? ' Остальное положат, когда хватит.' : ''} ${p.td ? 'Это самые хоженые места. Лишнее можно стереть.' : tip}`.trim() };
    },
    confirm(p, C) { const k = +p.rm; if (p.gap.length) rub(p.gap); const n = plan(p.wa, k); C.note(330, .4, .06); if (n) C.toast(`Дорожка намечена: ${cl(n)}. Кладёт ${PATH[k].w === 'garden' ? 'садовник' : 'ремесленник'}.${G.elves.some(e => e.pr[PATH[k].w] > 0) ? '' : ' Сейчас важность этой работы у всех 0.'}${sowing(PATH[k]) ? ` ${WAITS}.` : ''}`, 'good'); return true; },
    putDraw(c, p, mark, time) {
      const W1 = new Set(p.wa), g = new Set(p.gap), on = (x, y) => { const i = ix(x, y); return inb(x, y) && !g.has(i) && (W1.has(i) || !!(PV[i] || G.pthp[i])); }, s = season(); for (const i of p.wa) { drawCell(c, +p.rm, X(i), Y(i), on, s, .9); mark(X(i), Y(i), 'rgba(255,224,138,.14)', 'rgba(255,240,180,.4)'); }
      for (const i of p.gap) mark(X(i), Y(i), 'rgba(255,91,77,.4)', '#ff5b4d'); if (p.a != null) mark(X(p.a), Y(p.a), 'rgba(255,224,138,.6)', '#ffe08a');
    }
  };
  const C1 = () => window.ELF.ctx;
  /* установка украшений: своего касания нет, поэтому работают общие правила. Мышь ставит сразу, палец сначала двигает, потом подтверждает */
  MODS.deco = { ui: {
    chips: () => Object.keys(DEC).filter(k => open1(DEC[k])).map((k, i) => ['v', k, DEC[k].s || DEC[k].n, i < 3 ? '~1' : '~2']),
    chip(p, k, v, C) { if (!DEC[v]) return false; p.v = v; p.w = DEC[v].g[0]; p.h = DEC[v].g[1]; p.j = ''; p.x = Math.min(p.x, N - p.w); p.y = Math.min(p.y, N - p.h); if (decNo(v, p.x, p.y)) { const s = spotFor(v, p.x + .5, p.y + .5); if (s) [p.x, p.y] = s; else C.toast(v === 'arch' ? 'Арку ставят на дорожку. Рядом её нет' : 'Рядом нет места', 'warn'); } return true; },
    putInfo(p) {
      const q = DEC[p.v]; if (p.j === p.x + ',' + p.y + p.v) return { bad: 1, soft: 1, t: `${q.n}: место намечено`, d: 'Коснитесь другого места, чтобы поставить ещё.' }; const e = decNo(p.v, p.x, p.y); if (e) return { bad: e, t: q.n, d: `${e}.` };
      const far = Math.hypot(p.x + p.w / 2 - HX, p.y + p.h / 2 - HY) > FARR, two = MODS.street.yard().K[p.v]; return { bad: '', t: q.n, d: `Цена: ${q.c}.${q.has() ? '' : ` ${q.no()}, начнут позже.`} ${far ? 'Далеко от Сердца, красоту не даёт.' : two ? 'Такое во дворе уже есть, красоты не прибавит.' : `Красота двора: +${num(q.b)}.`}` };
    },
    confirm(p, C) { const e = put1(p.v, p.x, p.y); if (e) { C.toast(e, 'bad'); return false; } C.note(294, .4, .06); p.n = 1; p.j = p.x + ',' + p.y + p.v; return false; },
    putDraw(c, p, mark) {
      const e = decNo(p.v, p.x, p.y), just = p.j === p.x + ',' + p.y + p.v; if (just) return; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (inb(p.x + x, p.y + y)) mark(p.x + x, p.y + y, e ? 'rgba(255,91,77,.45)' : 'rgba(255,224,138,.5)', e ? '#ff5b4d' : '#ffe08a'); c.globalAlpha = .85; drawD(c, p.v, ix(p.x, p.y), season()); c.globalAlpha = 1;
      if (DEC[p.v].r || p.v === 'spring') { const r = DEC[p.v].r || 5; c.strokeStyle = 'rgba(255,224,138,.7)'; c.lineWidth = 1.6; c.setLineDash([6, 6]); c.beginPath(); c.arc((p.x + p.w / 2) * T, (p.y + p.h / 2) * T, r * T, 0, 7); c.stroke(); c.setLineDash([]); }
    }
  } };
}
