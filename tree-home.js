/* Песни леса: действия узлов древа home5–home8, wood3, wood4, metal4.
   G.hm = { vy: когда спето последнее бдение, vp: { m, a } плата за начатое бдение, fl: когда флейта снова позовёт зверя, st: когда звали звезду }.
   Комната: b.from из какой комнаты сюда переезжают и b.mv сдвиг клеток (на новом месте), b.own хозяева, b.aw дом разбужен, b.az уснул без маны.
   Ветвь: t.br.old вещь, которая растёт второй раз; у вещи g.up = 1, второй раз её уже не вернуть.
   Переезд: у старой комнаты остаётся её запись (жильцы, посвящение, запас, хозяева), меняются только стены и пол, поэтому ничего не теряется. */
{
  const X = i => i % N, Y = i => i / N | 0, D4 = dirs(4), near4 = i => D4.map(d => i + d).filter(j => j >= 0 && j < NN && Math.abs(X(j) - X(i)) < 2), far = (a, b) => Math.hypot(X(a) - X(b), Y(a) - Y(b));
  const A = MODS.room.api, IT = MODS.room.IT, C = MODS.craft.t, know = id => MODS.study.know(id), H = () => G.hm, rooms = () => G.blds.filter(b => b.k === 'room'), live = b => b.st === 'done', term = t => { const m = Math.ceil(t / DAY), y = Math.ceil(m / 12); return m < 3 ? daysOf(t) : m <= 24 ? `${m} мес` : `${y} ${y < 5 ? 'года' : 'лет'}`; }, lack = (n, need, have) => `Нужно ${n}: ${need}, есть ${have | 0}`;
  const cellsIt = (k, i) => { const q = IT[k], o = []; for (let y = 0; y < (q.h || 1); y++) for (let x = 0; x < (q.w || 1); x++) o.push(i + x + y * N); return o; }, wallsOf = b => Object.keys(G.wall).filter(i => G.wall[i].hs === b.id).map(i => [+i, G.wall[i]]);
  const B = (a, v, t, k, off) => `<button ${k ? `class="${k}" ` : ''}${off ? 'disabled ' : ''}data-m="homes" data-a="${a}" data-v="${v}">${t}</button>`, box = (t, s, r) => `<div class="card flat"><h3>${t}</h3><small>${s}</small>${r ? `<div class="row wrap">${r}</div>` : ''}</div>`;

  /* ---------- Кочевые стены ---------- */
  const target = b => rooms().find(q => q.from === b.id), costOf = b => 20 + b.fl.length;
  /* сколько пола нужно тому, что внутри: иначе храм или зал на новом месте перестанет им быть */
  const minOf = b => Math.max(1, ...b.it.map(q => IT[q.k].as ? IT[q.k].min || 1 : q.k === 'seat' ? 25 : IT[q.k].beds ? 4 : 1));
  /* где встанет каждый предмет: сперва на своё место, потом на ближайшую свободную клетку. fl пол, ps двери, d сдвиг */
  const hung = q => q.k === 'drape' || q.k === 'tape', fit = (items, fl, ps, d, U = new Set()) => {
    const F = new Set(fl), door = new Set(ps.flatMap(near4)), put = [], lost = [], wait = [];
    const ok = (q, i, soft) => { if (hung(q)) return F.has(i) && !F.has(i - N) && !ps.includes(i - N) && !put.some(z => hung(z[0]) && z[1] === i); const l = cellsIt(q.k, i); return l.every(c => F.has(c) && !U.has(c) && Math.abs(X(c) - X(i)) < 3 && !(soft && !IT[q.k].pass && door.has(c))); };
    const set = (q, i) => { put.push([q, i]); if (!hung(q)) for (const c of cellsIt(q.k, i)) U.add(c); };
    for (const q of items) ok(q, q.i + d) ? set(q, q.i + d) : wait.push(q);
    for (const q of wait) { const l = fl.slice().sort((a, b) => far(a, q.i + d) - far(b, q.i + d) || a - b), i = l.find(i => ok(q, i, 1)) ?? l.find(i => ok(q, i)); i == null ? lost.push(q) : set(q, i); }
    return { put, lost, U };
  }
  /* предмет, которому нет места: вернуть то, из чего он сделан */
  const refund = (q) => {
    if (MODS.cloth.keep(q)) return; if (IT[q.k].back) return IT[q.k].back(q); if (q.p < 1 && !q.pd) return; if (IT[q.k].seed) { G.seeds = Math.min(99, G.seeds + 1); return; }
    const m = /Цена: ([^.\n]+)/.exec(IT[q.k].d); if (!m) return; for (const c of m[1].split(', ')) { const n = parseInt(c) || 0; if (/ман/.test(c)) addMana(n); else if (/янтар/.test(c)) G.sh.amber += n; else if (/волокн/.test(c)) G.sh.fib += n; else if (/шерст/.test(c)) G.wool += n; }
  }
  const doorsOf = b => { const D = new Set(rooms().flatMap(q => q.lv ? [] : q.ps)); return [...new Set(b.fl.flatMap(near4))].filter(i => D.has(i)); };
  const moveNo = b => b.lv ? 'Помосты и норы не переезжают' : !live(b) ? 'Сначала комната должна вырасти' : target(b) ? 'Эта комната уже переезжает' : b.from ? 'Сюда уже переезжает другая комната' : MODS.years.no('build') || (costOf(b) > manaCap() ? `Переезд стоит ${costOf(b)} маны, а запас рощи до ${manaCap() | 0}. Нужен Круг песен или больше деревьев` : '');
  /* черновик: тот же контур, двери и дерево; ставим его на ближайшее подходящее место */
  const draft = (b, C1) => {
    const col = wallsOf(b).filter(q => q[1].k === 'c').map(q => q[0]), full = [...b.fl, ...col], F = new Set(full), wa = [...new Set([...full.flatMap(near4).filter(j => !F.has(j)), ...wallsOf(b).filter(q => q[1].k !== 'c').map(q => q[0])])], ov0 = {};
    for (const i of doorsOf(b)) if (wa.includes(i)) ov0[i] = 'p'; for (const i of wa) if (G.wall[i] && G.wall[i].gate) ov0[i] = 'g';
    const p = { m: 'mod', mod: 'room', what: 'draw', from: b.id, w0: wa[0], v: 'm', step: C1 && C1.small ? 1 : 0, wl: 'b', sp: b.sp, rm: b.rm, r0: b.rm, sz: 0, fl: [], co: [], wa, ov: {} };
    const at = (dx, dy) => { const d = dx + dy * N; p.wa = wa.map(i => i + d); p.ov = {}; for (const k in ov0) p.ov[+k + d] = ov0[k]; A.upd(p, 1); }, inn = (i, dx, dy) => { const x = X(i) + dx, y = Y(i) + dy; return x > 3 && y > 3 && x < N - 4 && y < N - 4; }, L = []; let tries = 0;
    for (let dy = -22; dy < 23; dy++) for (let dx = -22; dx < 23; dx++) if (Math.abs(dx) >= b.w - 1 || Math.abs(dy) >= b.h - 1) L.push([dx, dy]); L.sort((a, c) => Math.hypot(...a) - Math.hypot(...c));
    for (const [dx, dy] of L) {
      const d = dx + dy * N; if (!wa.every(i => inn(i, dx, dy)) || full.some(i => G.gr[i + d] >= 2 || occ[i + d] || DV[i + d] || WK[i + d] || G.crop[i + d] || G.tree[i + d]) || wa.some(i => WK[i + d] || DV[i + d] || occ[i + d] || G.gr[i + d] >= 2 || G.crop[i + d])) continue;
      if (++tries > 60) break; at(dx, dy); const o = A.plan(p); if (!o.err && !o.bare.length && o.fl.length >= minOf(b)) return p;
    }
    const [dx, dy] = L.find(([dx, dy]) => wa.every(i => inn(i, dx, dy))) || [0, 0]; at(dx, dy); return p;
  }
  /* причина, по которой переезд ждёт; пусто: можно переносить вещи */
  const waits1 = (n, b) => {
    if (n.st === 'grow') return 'Стены на новом месте растут'; if (G.foes.length || G.alarm) return 'Ждут конца тревоги'; if (n.nd === 1) return 'На новом месте нет двери'; if (n.fl.length < minOf(b)) return `На новом месте мало пола: нужно ${minOf(b)}, есть ${n.fl.length}`;
    if (G.bty && G.bty.eve && G.bty.eve.b === b.id || G.rit && G.rit.b === b.id) return 'В комнате идёт обряд'; return G.mana < costOf(b) ? lack('маны', costOf(b), G.mana) : '';
  }
  const shiftRoom = (n, b) => {
    const d = n.mv, cost = costOf(b), nm = A.name(b), old = new Set([...b.fl, ...b.ps]), arts = (G.bty && G.bty.art || []); G.mana -= cost;
    for (const k of ['x', 'y', 'w', 'h', 'cx', 'cy', 'fl', 'ps', 'ol', 'sp', 'cv', 'gp', 'nd', 'hp', 'mh', 'lab']) { const v = b[k]; b[k] = n[k]; n[k] = v; }
    for (const k in G.wall) { const w = G.wall[k]; w.hs = w.hs === b.id ? n.id : w.hs === n.id ? b.id : w.hs; }
    const r = fit(b.it, b.fl, b.ps, d), z = fit(n.it, b.fl, b.ps, 0, r.U), lost = [...r.lost, ...z.lost]; const seat = new Map(r.put.map(([q, i]) => [q.i, i])); /* своё место за столом едет вместе со стулом */ for (const e of G.elves) if (e.ow && e.ow.st && old.has(e.ow.st) && seat.has(e.ow.st)) e.ow.st = seat.get(e.ow.st); b.it = [...r.put, ...z.put].map(([q, i]) => { q.i = i; return q; }); n.it = []; for (const q of lost) refund(q);
    for (const a of arts) if (a.rm === b.id || a.rm === n.id) { let i = ix(a.x | 0, a.yy | 0) + (a.rm === b.id ? d : 0); a.rm = b.id; if (!b.fl.includes(i) || r.U.has(i)) i = b.fl.filter(j => !r.U.has(j)).sort((p, q) => far(p, i) - far(q, i))[0] ?? -1; if (i < 0) { a.rm = 0; continue; } r.U.add(i); a.x = X(i) + .5; a.yy = Y(i) + .8; }
    b.fd ||= n.fd; if (n.aw && !b.aw) { b.aw = 1; b.az = n.az | 0; } if (n.own && !b.own) b.own = n.own; delete n.from; delete n.mv; MODS.room.drop(n); G.blds = G.blds.filter(q => q !== n); reocc(); for (const q of rooms()) A.calc(q); b.no = 0;
    for (const e of G.elves) { const j = e.job; if (j && (j.id === b.id || j.to === b.id || j.f === b.id || old.has(j.se) || j.k === 'sleep' && e.home === b.id) && !['rescue', 'fight', 'flee', 'lie'].includes(j.k)) { e.job = null; e.path = []; e.pd = -1; e.zz = 0; } }
    FX.push({ k: 'bloom', x: b.cx, y: b.cy, r: Math.max(b.w, b.h) }); say(`${nm}: переезд закончен, вещи на новых местах. Мана: −${cost}.${lost.length ? ` Не поместилось: ${lost.map(q => (q.t || IT[q.k].n).toLowerCase()).join(', ')}. Материалы вернулись.` : ''}`, 'good', b.cx, b.cy); return b;
  }
  /* старой комнаты больше нет: новая становится обычной */
  const orphan = n => { delete n.from; delete n.mv; delete n.nm; delete n.wt; };
  const moves = () => {
    for (const n of rooms()) {
      if (!n.from) continue; const b = byId(G.blds, n.from); if (!b || !live(b)) { orphan(n); say('Старой комнаты больше нет, переезжать нечему. Новое место осталось обычной комнатой.', 'warn', n.cx, n.cy); continue; }
      const w = waits1(n, b); if (!w) { shiftRoom(n, b); return; } if (live(n) && n.wt !== w && !G.foes.length) { n.wt = w; say(`${A.name(b)}: переезд ждёт. ${w}.`, 'warn', n.cx, n.cy); }
    }
  }
  /* отказ от переезда: старая комната как была */
  const stop = (b) => { const n = target(b); if (!n) return ''; const up = live(n); orphan(n); if (!up) cancel(n); return up ? 'Комната остаётся. Новое место стало обычной комнатой' : 'Комната остаётся на месте'; }

  /* ---------- Именной порог ---------- */
  const away = id => G.gone.some(g => g.e.id === id), ownNo = b => G.foes.length ? 'Сначала прогоните чужаков' : !(b.as && b.as.bed) ? 'Здесь нет ложа' : '', bedsAll = b => b.it.reduce((s, q) => s + (q.p >= 1 && IT[q.k].beds || 0), 0), size = b => Math.min(bedsAll(b), Math.floor(b.fl.length / 3));
  const pairFor = (b, e) => { const m = mateOf(e); return m && !e.apart && size(b) > 1 ? [e.id, m.id] : [e.id]; };
  const give1 = (b, e) => { const l = pairFor(b, e); for (const q of rooms()) if (q !== b && q.own) { q.own = q.own.filter(i => !l.includes(i)); if (!q.own.length) delete q.own; } b.own = l; doors(); }
  /* хозяева живут у себя, чужие ищут другое место; ушедших и погибших хозяев снимаем */
  const doors = () => {
    for (const b of rooms()) {
      if (!b.own) continue; b.own = b.own.filter(i => byId(G.elves, i) || away(i)); if (!b.own.length) { delete b.own; say(`${A.name(b)}: хозяев больше нет, комната снова общая.`, '', b.cx, b.cy); continue; }
      if (b.own.length < 2) { const e = byId(G.elves, b.own[0]); if (e) { b.own = pairFor(b, e); /* поженились владельцы двух комнат: дом у пары один */ if (b.own.length > 1) for (const q of rooms()) if (q !== b && q.own && q.own.some(i => b.own.includes(i))) { q.own = q.own.filter(i => !b.own.includes(i)); if (!q.own.length) delete q.own; } } } if (!bedsOf(b) || !MODS.crown.ok(b)) continue;
      for (const e of G.elves) if (b.own.includes(e.id)) { if (b.own.indexOf(e.id) < size(b)) e.home = b.id; } else if (e.home === b.id) e.home = 0;
    }
  }
  const room1 = e => rooms().find(b => b.own && b.own.includes(e.id) && b.own.indexOf(e.id) < size(b) && live(b) && b.nd !== 1) || null;

  /* ---------- Песнь бдения ---------- */
  const VG = { dead: { n: 'Павшим', d: 'Горе по ушедшим: проходит у всех.', c: () => G.elves.some(e => e.tt.some(t => t.loss)), no: 'Сейчас никто не горюет' }, moon: { n: 'Луне', d: 'Долгие раны: затягиваются у всех.', c: () => G.elves.some(e => e.wnd), no: 'Долгих ран сейчас ни у кого нет' } }, VM = 80, VA = 2;
  const vigilNo = b => { const k = MODS.shop.ded(b), v = VG[k]; if (!v) return 'Для бдения нужен храм Павшим или Луне'; const t = (H().vy ?? -1e9) + YEAR - G.t; return t > 0 ? `Бдение уже было. Снова через ${term(t)}` : !v.c() ? v.no : MODS.beauty.test.eveNo() || (G.rit ? 'Идёт ритуал' : G.mana < VM ? lack('маны', VM, G.mana) + (manaCap() < VM ? `. Запас рощи только до ${manaCap() | 0}` : '') : G.sh.amber < VA ? lack('янтаря', VA, G.sh.amber) : ''); };
  const vigilOn = (b) => { const no = vigilNo(b); if (no) return no; const k = MODS.shop.ded(b); G.mana -= VM; G.sh.amber -= VA; H().vp = { m: VM, a: VA }; MODS.beauty.test.startEve('vigil', 1, k); G.bty.eve.b = b.id; say(`Роща сходится в храм ${VG[k].n} на бдение.`, 'good', b.cx, b.cy); return ''; }

  /* ---------- Бессонный дом ---------- */
  const WM = 100, WA = 6, KEEP = 4, wakeNo = b => b.lv ? 'У помостов и нор нет стен, которые заращивают пролом' : G.foes.length ? 'Сначала прогоните чужаков' : G.mana < WM ? lack('маны', WM, G.mana) + (manaCap() < WM ? `. Запас рощи только до ${manaCap() | 0}` : '') : G.sh.amber < WA ? lack('янтаря', WA, G.sh.amber) : '';
  const mend = (dt) => {
    for (const b of rooms()) if (b.aw && !b.az && live(b) && !b.lv) for (const i of new Set([...wallsOf(b).map(q => q[0]), ...b.ol])) {
      const w = G.wall[i]; if (!w || w.st !== 'gap') continue; const c = { x: X(i) + .5, y: Y(i) + .5 }; if (G.foes.some(f => hyp(f, c) <= 2) || [...G.elves, ...G.animals].some(u => hyp(u, c) < .8)) continue;
      w.p = (w.p || 0) + dt / (DAY / 2); if (w.p >= 1) { const o = byId(G.blds, w.hs) || b; A.wallDone(o, i, w); if (G.foes.length) jot(`${A.name(b)}: дом сам закрыл пролом.`, 'good', c.x, c.y); }
    }
  }

  /* ---------- Поющая ветвь ---------- */
  const plays = k => G.gear.map(g => g.k === k && g.e ? byId(G.elves, g.e) : null).find(e => e && !e.down) || null;
  const flute = () => {
    const e = plays('flute'); if (!e || H().fl > G.t || G.foes.length) return; const l = G.animals.filter(a => !a.tame && !a.want && !tameOk(a)).sort((a, b) => Math.hypot(a.x - N / 2, a.y - N / 2) - Math.hypot(b.x - N / 2, b.y - N / 2) || a.id - b.id), a = l[0]; if (!a) return;
    const p = spot(5, 9); if (!p) return; a.x = p.x; a.y = p.y; a.path = []; a.p = Math.max(a.p || 0, .8); a.want = 1; H().fl = G.t + YEAR; FX.push({ k: 'chord' }); say(`${e.n} играет на флейте, и ${aName(a).toLowerCase()} выходит к роще. Осталось его приручить.`, 'good', a.x, a.y);
  }

  /* ---------- Вторая весна ---------- */
  const BACK = { birch: 4, oak: 9 }, SM = 20, SPN = { birch: 'берёза', oak: 'дуб' }, SPO = { birch: 'берёзе', oak: 'дубе' }; let mem = { t: -1 };
  const bough = sp => { if (mem.t !== G.t || mem.n !== G.brs.length) mem = { t: G.t, n: G.brs.length }; if (mem[sp] != null) return mem[sp]; const f = done('forge')[0], c = f ? ctr(f) : { x: N / 2, y: N / 2 }; let r = -1, bd = 1e9; for (let i = 0; i < NN; i++) { const t = G.tree[i]; if (!t || t.s !== sp || t.g < 1) continue; const d = Math.hypot(X(i) - c.x, Y(i) - c.y); if (d < bd && !C.askNo(i)) { bd = d; r = i; } } return mem[sp] = r; };
  const backNo = g => g.w ? 'В неё вплетают металл' : (G.sh.rq || []).some(q => q.t === 'g' && q.id === g.id) ? 'Вещь ждёт руну' : G.foes.length ? 'Сначала прогоните чужаков' : g.e && !byId(G.elves, g.e) ? 'Хозяин с этой вещью далеко' : G.mana < SM ? lack('маны', SM, G.mana) : bough(g.sp) < 0 ? `Нужна свободная взрослая ${g.sp === 'oak' ? 'ветвь дуба' : 'ветвь берёзы'} в саду ветвей` : '';
  const sendBack = (g) => { mem.t = -1; /* на паузе дерево могло исчезнуть */ const no = backNo(g); if (no) return no; const i = bough(g.sp), e = byId(G.elves, g.e); G.mana -= SM; G.gear = G.gear.filter(q => q !== g); G.tree[i].br = { k: g.k, st: 'grow', g: 0, s: 0, n: 0, miss: 0, row: 0, m: 0, gd: C.gardenFor(i), at: G.t, old: g }; G.brs.push(i); mem.t = -1; say(`«${g.n}» снова на ветви. Вернётся через ${BACK[g.sp]} мес.`, 'good', X(i) + .5, Y(i) + .5); if (e) feel(e, `Жду «${g.n}» с ветви`, 1, BACK[g.sp]); return ''; }
  /* вещь снова в роще: прежнему хозяину, если у него нет другой такой */
  const takeOff = (i, plus, by) => {
    const t = G.tree[i], g = t.br.old, o = byId(G.elves, g.e), own = o && !C.worn(o, g.k); t.br = null; C.drop(i); if (plus) { g.q = Math.min(3, g.q + 1); g.up = 1; t.rest = G.t + DAY * 6; FX.push({ k: 'bloom', x: X(i) + .5, y: Y(i), r: 1.6, soft: 1 }); } G.gear.push(g); mem.t = -1;
    if (!own) { g.e = 0; if (!g.keep) C.dress(g); } const h = byId(G.elves, g.e); say(`${by ? `${by.n} ${gv(by, 'снял', 'сняла')} с ветви` : 'С ветви сняли'}: «${g.n}». ${plus ? `Теперь работа ${['кривая', 'простая', 'ладная', 'дивная'][g.q]}.` : 'Вещь осталась прежней.'}${h ? ` Хозяин: ${h.n}.` : ''}`, 'good', X(i) + .5, Y(i) + .5); if (plus && by) feel(by, `Вторая весна: «${g.n}»`, g.q > 2 ? 6 : 3, 6); return g;
  }

  /* ---------- Зов звезды ---------- */
  const TM = 150, TA = 5, near2 = (x, y) => { const o = []; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if (Math.hypot(a, b) < 2.4) o.push([x + a, y + b]); return o; };
  const starNo = () => { const s = G.sky, t = (H().st ?? -1e9) + YEAR * 4 - G.t; return s && s.st === 'omen' ? 'Камень уже летит к роще' : s && s.st === 'down' && s.n > 0 ? 'Прежний камень ещё не разобран' : t > 0 ? `Небо отдыхает. Снова через ${term(t)}` : G.foes.length || G.alarm ? 'Сначала прогоните чужаков' : G.t - G.lostT < DAY * 9 ? `Роща ещё не оправилась от потерь. Можно через ${term(DAY * 9 - G.t + G.lostT)}` : G.mana < TM ? lack('маны', TM, G.mana) + (manaCap() < TM ? `. Запас рощи только до ${manaCap() | 0}` : '') : G.sh.amber < TA ? lack('янтаря', TA, G.sh.amber) : ''; };
  const starBad = p => { if (Math.hypot(p.x + .5 - N / 2, p.y + .5 - N / 2) < 8) return 'Слишком близко к Сердцу рощи: нужно 8 клеток'; for (const [x, y] of near2(p.x, p.y)) { if (!inb(x, y) || x < 2 || y < 2 || x > N - 3 || y > N - 3) return 'Слишком близко к опушке'; const i = ix(x, y), t = G.tree[i]; if (occ[i]) return 'Рядом постройка'; if (WK[i]) return 'Рядом стена или мост'; if (G.gr[i] > 1) return 'Камень не должен попасть в воду или скалу'; if (G.crop[i]) return 'Рядом грядка'; if (t && (t.anc || t.mem)) return 'Рядом именное дерево'; if (t && t.gd) return 'Рядом спит страж'; if (DV[i]) return 'Рядом украшение улицы'; if (t && (t.br || t.or)) return 'Рядом дерево растит вещь или руду'; if (t && MODS.crown.need([i])) return 'Рядом дерево, на котором держится помост'; } return pass(p.x, p.y) && find(N / 2 | 0, N / 2 + 2 | 0, p.x, p.y).length ? '' : 'Туда не дойти'; };
  const trees2 = p => near2(p.x, p.y).filter(([x, y]) => inb(x, y) && G.tree[ix(x, y)]).length;

  MODS.homes = {
    init(g) { g.hm ??= {}; },
    dead() { if (rooms().some(b => b.own)) doors(); },
    slow(dt) { moves(); if (rooms().some(b => b.own)) doors(); if (rooms().some(b => b.aw)) mend(dt); if (H().vp && !(G.bty.eve && G.bty.eve.k === 'vigil')) MODS.homes.vigilOff(); },
    month() {
      for (const b of rooms()) if (b.aw) { if (G.mana >= KEEP) { G.mana -= KEEP; if (b.az) { b.az = 0; say(`${A.name(b)}: дом снова не спит.`, 'good', b.cx, b.cy); } } else if (!b.az) { b.az = 1; say(`${A.name(b)}: маны нет, дом уснул. Проснётся сам, когда будет ${KEEP} маны.`, 'warn', b.cx, b.cy); } }
      flute();
    },
    mood(e, add) { const b = e.home && byId(G.blds, e.home); if (b && b.own && b.own.includes(e.id) && (b.own.length > 1 || G.head && G.head.id === e.id)) add('Именной порог', 2); },
    /* для sim.js: своя комната эльфа, и пускают ли его в чужую */
    mine: e => { const b = room1(e); return b ? b.id : 0; }, shut: (b, e) => !!b.own && !b.own.includes(e.id), slots: (b, n) => b.own ? Math.min(n, b.own.filter(i => byId(G.elves, i)).length) : n,
    lyre: () => !!plays('lyre'),
    vigil(v, at, z) { const k = v.n, w = VG[k], c = v.b && byId(G.blds, v.b); if (!w || !c) return MODS.homes.vigilOff(); H().vp = null; H().vy = G.t; if (k === 'dead') for (const e of G.elves) e.tt = e.tt.filter(t => !t.loss); else for (const e of G.elves) e.wnd = null; for (const e of G.elves) feel(e, 'Пели на бдении', 4, 3); say(`Бдение окончено${z ? `, ${gv(z, 'вёл', 'вела')} его ${z.n}` : ''}. ${k === 'dead' ? 'Горе всех прошло.' : 'Долгие раны затянулись.'}`, 'good', c.cx, c.cy); FX.push({ k: 'bloom', x: c.cx, y: c.cy, r: 4 }); },
    vigilOff() { const p = H().vp; if (!p) return; H().vp = null; G.mana += p.m; G.sh.amber += p.a; say('Бдение прервано. Мана и янтарь вернулись.', 'warn'); },
    grown: t => BACK[t.s], regrown: (i, e) => takeOff(i, 1, e),
    star: p => p && !starBad(p) ? p : null,
    t: { draft, fit, moves, shiftRoom, target, waits1, stop, moveNo, give1, doors, vigilNo, vigilOn, wakeNo, mend, flute, backNo, sendBack, takeOff, bough, starNo, starBad },

    /* ---------- Экран ---------- */
    /* сверху в карточке комнаты: идёт ли переезд */
    top(b) {
      const n = target(b), o = b.from && byId(G.blds, b.from); if (n) return box(`Переезжает: стены ${live(n) ? 'готовы' : MODS.room.ui.lab(n).match(/\d+%/)}`, `${waits1(n, b) || 'Сейчас переедет'}.\nМана при переезде: ${costOf(b)}.\nДо переезда комната работает как обычно.`, B('seen', n.id, 'Показать место') + B('stay', b.id, 'Не переезжать'));
      return o ? box(`Сюда переедет: ${A.name(o)}`, `${waits1(b, o) || 'Сейчас переедет'}.\nМебель и вещи придут сами, обставлять не нужно.\nМана при переезде: ${costOf(o)}.`, B('seen', o.id, 'Показать старую') + B('stay', o.id, 'Не переезжать')) : '';
    },
    btn: b => know('home5') && !b.lv && live(b) && !b.from && !target(b) ? B('move', b.id, 'Переселить') : '',
    card(b) {
      let h = ''; const bed = b.as && b.as.bed;
      if (know('home6') && bed) {
        const l = (b.own || []).map(i => byId(G.elves, i) || (G.gone.find(g => g.e.id === i) || {}).e).filter(Boolean), empty = b.own ? size(b) - l.length : 0;
        h += b.own ? box(`Хозяева: ${l.map(e => e.n).join(' и ')}`, `Чужих сюда не пускают.${empty > 0 ? `\nЛожа пустуют: ${empty}.` : ''}${l.length > 1 || G.head && l.some(e => G.head.id === e.id) ? '\nНастроение хозяев: +2.' : '\nНастроение +2 получает только пара или глава.'}`, B('pick', b.id, pick === b.id ? 'Свернуть' : 'Отдать другому') + B('free', b.id, 'Сделать общей')) : box('Именной порог', 'Комнату можно закрыть для всех, кроме одного эльфа или пары.\nНастроение пары и главы: +2.\nЧужие сюда не вселятся, даже если ложа пустуют.', B('pick', b.id, pick === b.id ? 'Свернуть' : 'Отдать эльфу'));
        if (pick === b.id) h += `<div class="card flat"><small>Кому отдать? Пара вселится вместе, если в комнате два ложа.</small><div class="row wrap">${G.elves.filter(e => !(b.own || []).includes(e.id) && !(pairFor(b, e).length > 1 && mateOf(e).id < e.id)).sort((x, y) => (y.home === b.id) - (x.home === b.id) || x.id - y.id).map(e => { const m = pairFor(b, e).length > 1 ? mateOf(e) : null; return B('own', b.id + ':' + e.id, `${e.n}${m ? ` и ${m.n}` : ''}${G.head && (G.head.id === e.id || m && G.head.id === m.id) ? ', глава' : ''}`); }).join('')}</div></div>`;
      }
      if (know('home7') && b.as && b.as.temple) { const k = MODS.shop.ded(b), v = VG[k], no = vigilNo(b), on = G.bty.eve && G.bty.eve.k === 'vigil'; h += box('Бдение', `${v ? v.d : 'Обряд помогает в храме Павшим и в храме Луне.'}\nЦена: ${VM} маны и ${VA} янтаря.\nРаз в год на всю рощу.${on ? '\nПоют прямо сейчас.' : no ? `\n${no}.` : ''}`, on ? '' : B('vigil', b.id, 'Начать бдение', no ? '' : 'go', !!no)); }
      if (know('home8') && !b.lv && live(b)) { const no = wakeNo(b); h += b.aw ? box(b.az ? 'Дом уснул' : 'Дом не спит', `${b.az ? `Маны не хватило. Проснётся сам, когда будет ${KEEP}.` : 'Пролом в стене зарастает за полмесяца, даже в набег.\nЕсли враг стоит вплотную, дом ждёт.'}\nПлата: ${KEEP} маны в месяц.`, B('sleep', b.id, 'Усыпить дом')) : `<details class="mkq"><summary>Бессонный дом</summary>` + box('Бессонный дом', `Пролом в стене будет зарастать сам за полмесяца, даже в набег.\nПробудить: ${WM} маны и ${WA} янтаря.\nПлата: ${KEEP} маны в месяц.${no ? `\n${no}.` : ''}`, B('wake', b.id, 'Разбудить', '', !!no)) + '</details>'; }
      return h;
    },
    /* строки под черновиком переезда */
    info(p, o) {
      const b = byId(G.blds, p.from), bad = (d, s) => ({ bad: 1, soft: s, t: b ? `Переезд: ${A.name(b)}` : 'Переезд', d }), tip = p.v === 'w' ? 'Коснитесь стены: здесь будет дверь.' : 'Тяните комнату или коснитесь нового места.'; if (!b) return bad('Комнаты уже нет.'); const no = moveNo(b); if (no) return bad(no + '.');
      if (o.err) return bad(`${o.err.replace(/\.$/, '')}. ${tip}`); if (!p.fl.length) return bad(`${p.open || 'Контур не замкнут'}. ${tip}`); if (o.bare.length) return bad(`Кроны не достают до клеток: ${o.bare.length}. ${tip}`); if (o.fl.length < minOf(b)) return bad(`Деревья займут пол: нужно клеток ${minOf(b)}, останется ${o.fl.length}. ${tip}`);
      const l = fit(b.it, o.fl, o.ring.filter(z => z[1] === 'p').map(z => z[0]), p.wa[0] - p.w0).lost;
      return { bad: '', t: `Переезд: ${A.name(b)}`, d: `Семян на стены: ${Math.ceil(o.seeds)}, есть ${G.seeds | 0}. Мана, когда стены вырастут: ${costOf(b)}, есть ${G.mana | 0}. ${l.length ? `Не поместится: ${l.map(q => (q.t || IT[q.k].n).toLowerCase()).join(', ')}. ` : 'Всё встанет на свои места. '}${o.nd ? 'Двери нет: переезд будет ждать её. ' : ''}${tip}` };
    },
    confirm(p, C1) {
      const b = byId(G.blds, p.from); if (!b) return true; const no = moveNo(b); if (no) { C1.toast(no, 'bad'); return false; } const n = A.make({ ...p, rm: 'none' }); if (!n) return false;
      n.from = b.id; n.mv = p.wa[0] - p.w0; n.nm = `${A.name(b)}, новое место`; C1.note(330, .4, .06); C1.toast('Новое место намечено. Когда стены вырастут, вещи переедут сами.', 'good'); return true;
    },
    /* карточка дерева, на котором вещь растёт второй раз */
    brCard(i, t) { const b = t.br, g = b.old, n = BACK[t.s], left = Math.max(0, n - b.g); return `<div class="card flat"><h3>«${g.n}» на ветви</h3><small>${b.st === 'cut' ? 'Вещь созрела, её сейчас снимут.' : `Вещь растёт дальше.\nОсталось: ${term(Math.max(left, .03) * DAY)}.`}\nКачество станет на ступень выше.\nСрубят дерево: вещь пропадёт.</small><div class="bar"><span>Рост</span><div><i style="width:${Math.min(100, b.g / n * 100)}%"></i></div><b>${Math.min(100, b.g / n * 100) | 0}%</b></div><div class="row">${B('undo', i, 'Снять как есть')}</div></div>`; },
    /* строка в карточке вещи */
    item(g) { if (!know('wood4') || !BACK[g.sp] || g.q > 2) return ''; if (g.up) return '<small>Вторую весну эта вещь уже видела.</small>'; const no = backNo(g); return `<div class="row">${B('back', g.id, `Вернуть на ветвь: ${BACK[g.sp]} мес`, '', !!no)}</div>${no ? `<small>${no}.</small>` : ''}`; },
    forge() { if (!know('metal4')) return ''; const no = starNo(); return box('Зов звезды', `Роща просит у неба камень с железом, место выбираете вы.\nЦена: ${TM} маны и ${TA} янтаря.\nСлитки: от 3 до 5, небесные.\nДеревья в 2 клетках погибнут.\nЧужие придут за железом раньше срока.${no ? `\n${no}.` : ''}`, B('star', '', 'Выбрать место', no ? '' : 'go', !!no)); },
    ui: {
      act(a, v, C1) {
        const [x, y] = String(v || '').split(':'), b = byId(G.blds, +x), show = q => { C1.setLv(q.lv | 0); C1.sel = { t: 'bld', id: q.id }; const s = C1.sel; C1.open('sel'); C1.sel = s; C1.lookAt(q.cx, flatY(q.cy)); };
        if (a === 'move' && b) { const no = moveNo(b); if (no) return no; const p = draft(b, C1), f = p.fl.length ? p.fl[p.fl.length >> 1] : p.wa[0]; C1.setLv(0); p.at = { x: X(f) + .5, y: Y(f) + .5 }; C1.startPut(p); C1.cam.x = p.at.x; C1.cam.y = p.at.y; C1.seeAt(); return; }
        if (a === 'seen' && b) return void show(b); if (a === 'stay' && b) { const n = target(b); if (n) C1.sure('Не переезжать', live(n) ? 'Старая комната останется как была.\nНовое место станет обычной пустой комнатой.' : 'Старая комната останется как была.\nНовые стены исчезнут, готовые стволы станут деревьями.', 'Остаться', () => { const t = stop(b); if (t) C1.toast(t, 'good'); C1.repaint(); }); return; }
        if (a === 'pick') { pick = pick === +x ? 0 : +x; return; } if (a === 'free' && b) { delete b.own; pick = 0; C1.toast('Комната снова общая', 'good'); return; }
        if (a === 'own' && b) {
          const e = byId(G.elves, +y), no = ownNo(b); if (no) return no; if (!e) return; const l = pairFor(b, e), out = G.elves.filter(q => q.home === b.id && !l.includes(q.id)), free1 = G.blds.reduce((s, q) => s + (q === b ? 0 : Math.max(0, bedsOf(q) - G.elves.filter(z => z.home === q.id && !l.includes(z.id)).length)), 0), bad = Math.max(0, out.length - free1), go = () => { give1(b, e); pick = 0; C1.toast(`Порог теперь именной: ${l.map(i => byId(G.elves, i).n).join(' и ')}`, 'good'); C1.repaint(); };
          if (!out.length) { go(); return; } C1.sure('Отдать комнату', `Хозяева: ${l.map(i => byId(G.elves, i).n).join(' и ')}.\nВыселят: ${out.map(q => q.n).join(', ')}.${bad ? `\nОстанутся без ложа: ${bad}.` : '\nДругое ложе найдётся всем.'}`, 'Отдать', go); return;
        }
        if (a === 'vigil' && b) { const no = vigilOn(b); if (no) return no; C1.toast('Все идут в храм', 'good'); return; }
        if (a === 'wake' && b) { const no = wakeNo(b); if (no) return no; C1.sure('Разбудить дом', `Пролом в стене будет зарастать сам за полмесяца.\nЦена: ${WM} маны и ${WA} янтаря.\nПлата: ${KEEP} маны в месяц.`, 'Разбудить', () => { if (b.aw || wakeNo(b)) return; G.mana -= WM; G.sh.amber -= WA; b.aw = 1; b.az = 0; say(`${A.name(b)}: дом проснулся и больше не спит.`, 'good', b.cx, b.cy); C1.repaint(); }); return; }
        if (a === 'sleep' && b) { C1.sure('Усыпить дом', `Плата прекратится.\nРазбудить снова: ${WM} маны и ${WA} янтаря.`, 'Усыпить', () => { delete b.aw; delete b.az; C1.repaint(); }); return; }
        if (a === 'back') { const g = byId(G.gear, +x); if (!g) return; const no = backNo(g), o = byId(G.elves, g.e); if (no) return no; C1.sure('Вернуть на ветвь', `«${g.n}» растёт дальше: ${BACK[g.sp]} мес, ${g.sp === 'oak' ? 'на дубе' : 'на берёзе'}.\nКачество: на ступень выше.\nМана: ${SM}.${o ? `\n${o.n} всё это время без вещи.` : ''}\nСрубят дерево: вещь пропадёт.`, 'Вернуть', () => { const r = G.gear.includes(g) && sendBack(g); if (r) C1.toast(r, 'bad'); C1.repaint(); }); return; }
        if (a === 'undo') { const t = G.tree[+x]; if (t && t.br && t.br.old) C1.sure('Снять как есть', `«${t.br.old.n}» вернётся такой, какой была.\nМана не вернётся.`, 'Снять', () => { if (G.tree[+x] && G.tree[+x].br && G.tree[+x].br.old) takeOff(+x, 0); C1.repaint(); }); return; }
        if (a === 'star') { const no = starNo(); if (no) return no; C1.setLv(0); C1.startPut({ m: 'mod', mod: 'homes', what: 'star', a: null }); }
      },
      tap(p, q) { const x = q.x | 0, y = q.y | 0; if (inb(x, y)) p.a = { x, y }; },
      putInfo(p) { const t = 'Зов звезды', no = starNo(); if (no) return { bad: 1, t, d: no + '.' }; if (!p.a) return { bad: 1, soft: 1, t, d: 'Коснитесь места, куда упадёт камень. От Сердца рощи нужно 8 клеток.' }; const e = starBad(p.a), n = trees2(p.a); return e ? { bad: 1, t, d: e + '.' } : { bad: '', t, d: `Камень упадёт сюда через 3 дня. ${n ? `Деревьев погибнет: ${n}.` : 'Деревья не пострадают.'} Чужие придут за железом. Мана ${TM}, янтарь ${TA}.` }; },
      steps: () => ['Отмена', 'Позвать'],
      confirm(p, C1) { const no = starNo() || !p.a || starBad(p.a); if (no) return false; G.mana -= TM; G.sh.amber -= TA; H().st = G.t; G.sky = { st: 'omen', at: G.t + DAY / 10, seen: 1, p: { ...p.a } }; say('Роща позвала звезду. Камень упадёт через 3 дня.', 'warn', p.a.x + .5, p.a.y + .5); C1.toast('Небо услышало', 'good'); return true; },
      putDraw(c, p, mark) { if (!p.a) return; const e = starBad(p.a); for (const [x, y] of near2(p.a.x, p.a.y)) if (inb(x, y)) mark(x, y, e ? 'rgba(255,91,77,.45)' : G.tree[ix(x, y)] ? 'rgba(255,140,90,.55)' : 'rgba(143,217,255,.35)', e ? '#ff5b4d' : '#8fd9ff'); }
    }
  };
  let pick = 0;
}
