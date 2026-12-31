/* Песни леса: узлы древа про войну и кровь. Засада, ложные закрома, ложный след, вызов вожаку, быстрые тернии, спящий страж, узы крови, тёмный договор.
   e.ord { k: 'lurk', i: дерево, u: ждать до } и e.lk = 1, пока эльфа не видно; G.amb: номер набега, в котором засада уже выстрелила.
   b.bait = 1 ложное хранилище, b.btT сезон последней перемены; у вора f.bt = 1, когда он уже обыскал пустое место.
   G.lie { w: народ, s: 0 запад, 1 восток, 2 север, 3 юг, u: срок, p: точка, sd: сказано }, G.lieT { народ: когда можно обмануть снова }, G.lieN: номер обманутого набега.
   G.duel { f: вожак, e: эльф, on: бой идёт, t: секунд, hit: сейчас бьёт боец }, G.duY { народ: год последнего вызова }.
   Терновник b.u: быстрый, стоит до срока. Дерево t.gd = 1: спящий страж; G.slp { hp, y: год, когда вставал, id: номер бодрствующего }, древень u.gd = 1.
   z.bd и e.bd: узы пленника и эльфа. G.pact { id: демон, u: когда платить }, демон u.pt = 1, G.pq: демон, о котором спрашивают. */
{
  const X = i => i % N, Y = i => i / N | 0, know = id => MODS.study.know(id), flat = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const sI = () => Math.floor(G.t / DAY / SEASON_DAYS), mon = s => { const n = Math.max(1, Math.ceil(s / DAY)); return `${n} мес`; };
  const PPL = f => f === 'lumber' ? 'людей' : 'гоблинов', folk = z => z.k === 'lumber' || z.k === 'xbow' ? 'lumber' : 'goblin', big = f => f.k === 'troll' || f.k === 'saw' || f.nm || FOE[f.k].big;
  const wood = i => { const t = G.tree[i]; return !!t && !t.o && !t.f && t.g >= 1 && !occ[i] && pass(X(i), Y(i)); };

  /* ---------- Засада в листве ---------- */
  const LURK = 6, HOLD = 2 * DAY, SEE = 5.5, FAR = 10, FRZ = 2, PER = 2, lurkers = () => G.elves.filter(e => e.ord && e.ord.k === 'lurk');
  const spent = () => G.foes.length > 0 && G.amb === G.raidN;
  const lurkNo = () => spent() ? 'Засада уже выстрелила, враги начеку' : lurkers().length >= LURK ? `В засаде уже ${LURK} эльфов` : '';
  /* дальше FAR клеток от Сердца засада дерётся одна против всего набега: прогон показал, что упавших тогда больше, чем без неё */
  const near0 = j => Math.hypot(X(j) - N / 2, Y(j) - N / 2) <= FAR, busy2 = e => { const T = {}; for (const q of lurkers()) if (q !== e) T[q.ord.i] = (T[q.ord.i] || 0) + 1; return T; };
  const treesAt = i => { const T = busy2(); let n = 0; for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) if (inb(X(i) + x, Y(i) + y) && Math.hypot(x, y) < 4.6) { const j = ix(X(i) + x, Y(i) + y); if (wood(j) && near0(j)) n += PER - (T[j] || 0); } return n; };
  const treeFor = (i, e) => { const T = busy2(e); let r = -1, bd = 4.6; for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { if (!inb(X(i) + x, Y(i) + y)) continue; const j = ix(X(i) + x, Y(i) + y), d = Math.hypot(x, y); if (d < bd && wood(j) && near0(j) && !(T[j] >= PER)) { bd = d; r = j; } } return r; };
  const lurk = (e, i) => { const no = deaf(e) || (e.ord && e.ord.k === 'lurk' ? spent() ? lurkNo() : '' : lurkNo()); if (no) return no; const j = treeFor(i, e); if (j < 0) return near0(i) ? 'Рядом нет свободных взрослых деревьев' : FARNO; e.lk = 0; give(e, { k: 'lurk', i: j, u: G.t + HOLD }); return ''; };
  const FARNO = `Дальше ${FAR} клеток от Сердца засаде никто не поможет`;
  const ready1 = () => G.elves.filter(e => !deaf(e) && e.pr.guard > 0 && e.hp > 40 && !(e.ord && e.ord.k === 'lurk')).sort((a, b) => b.sk.guard - a.sk.guard);
  const aim = e => { let f = null, d = 7 + (hasT(e, 'sharp') ? 1.5 : 0); for (const q of G.foes) if (mayHit(q) && q.y < N) { const l = flat(e, q); if (l < d) { d = l; f = q; } } return f; };
  const volley = f0 => {
    const L = G.elves.filter(e => e.lk && !e.down); G.amb = G.raidN; let n = 0;
    const S = G.foes.filter(f => flat(f, f0) < 3).sort((a, b) => flat(a, f0) - flat(b, f0)).slice(0, 6); for (const f of S) f.root = Math.max(f.root || 0, big(f) ? FRZ / 2 : FRZ);
    for (const e of L) { const f = aim(e); e.lk = 0; e.ord = null; e.job = null; if (f) { e.cd = 0; fire1(e, f); n++; } }
    for (const e of G.elves) if (e.ord && e.ord.k === 'lurk') { e.ord = null; e.job = null; }
    say(`Залп из листвы: стрел ${n}, врагов замерло ${S.length}. Засаду теперь видно.`, 'good', f0.x, f0.y);
  };
  /* залп ждёт, пока врага увидят почти все, но не дольше 4 секунд; если враги прошли к Сердцу мимо, засада идёт в общий бой */
  const runLurk = (e, dt, fin) => {
    const o = e.ord, end = () => { e.lk = 0; e.ord = null; fin(); return true; }; if (!o || o.k !== 'lurk' || !wood(o.i) || e.hp < 30 || spent()) return end();
    if (G.foes.length) o.f = 1; else if (o.f || G.t > o.u) return end();
    if (!e.lk) { o.w = (o.w || 0) + dt; if (o.w > 60) return end(); if (!go(e, X(o.i) + .5, Y(o.i) + .45, dt, .3)) return true; if (Math.hypot(e.x - X(o.i) - .5, e.y - Y(o.i) - .5) > 1.2) return end(); e.lk = 1; }
    e.mv = 0; const F = G.foes.filter(q => mayHit(q) && q.y < N), f = F.find(q => flat(q, e) < SEE);
    if (f) { o.z = (o.z || 0) + dt; const L = G.elves.filter(q => q.lk && !q.down); if (o.z > 4 || F.some(q => flat(q, e) < 2.6) || L.filter(aim).length >= L.length * .75) volley(f); return true; }
    const c = ctr(G.blds[0]), d = Math.max(4.5, flat(e, c) - 2); /* у самого Сердца враг мимо не пройдёт, но бить там надо */ if (F.some(q => flat(q, c) < d)) { o.q = (o.q || 0) + dt; if (o.q > 3) return end(); } return true;
  };

  /* ---------- Ложные закрома ---------- */
  const baitOk = b => b.st === 'done' && !b.lv && (b.k === 'cellar' || b.k === 'store' || b.k === 'room' && b.it.some(q => q.p >= 1 && MODS.room.IT[q.k].food)), baits = () => G.blds.filter(b => b.bait && baitOk(b));
  const holdsF = b => b.k === 'cellar' ? 100 : b.k === 'store' ? 200 * (b.tier || 1) : b.it.reduce((s, q) => s + (q.p >= 1 && MODS.room.IT[q.k].food || 0), 0);
  const baitNo = b => G.foes.length ? 'Враги в роще, менять поздно' : b.btT === sI() ? 'В этом сезоне уже меняли' : '';
  const thief = (f, dt) => {
    if (f.k !== 'goblin' || f.bt || f.flee || f.loot || f.y >= N || f.mad > 0 || G.stolen >= G.pot || f.age > DAY * .9 || G.raid0 > 1 && G.rk + (G.rout || 0) >= G.raid0 * FOE.goblin.br || G.elves.some(e => !e.down && !e.lk && hyp(e, f) < 2.4) || G.elves.every(e => e.down)) return false;
    let b = null, bd = 1e9; for (const q of baits()) { const c = ctr(q), d = flat(c, f); if (d < bd) { bd = d; b = q; } } if (!b) return false;
    f.age = (f.age || 0) + dt; f.bw = (f.bw || 0) + dt; if (f.bw > 60) { f.bt = 1; return false; } const c = ctr(b), in1 = RG[ix(c.x | 0, c.y | 0)] === RG[ix(f.x | 0, f.y | 0)];
    if (in1 ? flat(c, f) < 1.9 || go(f, c.x, c.y + 1, dt, 1) : go(f, c.x, c.y, dt, .3) && !WN) { f.mv = 0; f.sw = .2; f.bp = (f.bp || 0) + dt; if (f.bp > 8) { f.bt = 1; FX.push({ k: 'txt', x: f.x, y: f.y - .8, t: 'Пусто', c: '#cdf0a0' }); if (G.btN !== G.raidN) { G.btN = G.raidN; say('Гоблины обыскали ложные закрома и ничего не нашли.', 'good', f.x, f.y); } } }
    return true;
  };

  /* ---------- Ложный след ---------- */
  const SIDE = ['Запад', 'Восток', 'Север', 'Юг'], FROM = ['с запада', 'с востока', 'с севера', 'с юга'];
  const edgeAt = s => { for (let q = 0; q < 120; q++) { const t = rnd() * N, x = s === 0 ? 1.5 : s === 1 ? N - 1.5 : t, y = s === 2 ? 1.5 : s === 3 ? N - 1.5 : t; if (!pass(x | 0, y | 0) || RG[ix(x | 0, y | 0)]) continue; const p = find(x | 0, y | 0, N / 2, N / 2 + 2); if (p.length && p[p.length - 1] === ix(N / 2, N / 2 + 2)) return { x, y }; } return null; };
  const lied = () => G.lie && G.lie.w === G.who && G.t < G.lie.u ? G.lie : null;
  const peek = () => { const l = lied(); if (!l) return null; if (!l.p) l.p = edgeAt(l.s) || edge(); return l.p; };
  const lieNo = z => { const w = folk(z); return z.will > 60 ? `Воля: ${Math.round(z.will)}. Нужно не выше 60, спойте ему` : z.md === 'deal' && z.dl > 0 ? 'С ним договор, лгать поздно' : G.foes.length ? 'Сначала прогоните чужаков' : G.lieT[w] > G.t ? `Этот народ помнит обман. Снова через ${mon(G.lieT[w] - G.t)}` : ''; };
  const letGo = (z, s) => {
    const no = lieNo(z), w = folk(z); if (no) return no; G.capt = G.capt.filter(q => q !== z); for (const e of G.elves) if (e.ord && e.ord.id === z.id && (e.ord.k === 'cwill' || e.ord.k === 'cchase')) e.ord = null;
    G.lie = { w, s, u: G.t + 24 * DAY }; G.lieT[w] = G.t + 36 * DAY; if (G.kd) G.kd.eg = null; MODS.captive.freed(z); say(`${FOE[z.k].n} ушёл домой с чужой песней в голове. Набег ${PPL(w)} ждите ${FROM[s]}. Пленнику верят 2 года.`, 'good', z.x, z.y); return '';
  };

  /* ---------- Вызов вожаку ---------- */
  const DT = 30, on = () => !!(G.duel && G.duel.on);
  /* вожак принял вызов: сам идёт навстречу, не бежит вместе с остальными, и наши его не трогают. Без этого до трети вызовов срывалось: пока эльф шёл, набег ломался и вожак уходил, или его убивали другие */
  const chief1 = f => !!f.nm && (f.fac === 'lumber' || f.fac === 'goblin') && f.k !== 'epic', taken = f => !!G.duel && G.duel.f === f.id;
  const duelNo = f => !chief1(f) ? 'Он не вожак' : G.duel ? 'Вызов уже брошен' : f.flee ? 'Он бежит, вызывать поздно' : f.y >= N ? 'Он забрался туда, где не сражаются' : G.duY[f.fac] === year() ? 'В этом году этот народ уже вызывали' : '';
  const champs = () => G.elves.filter(e => !deaf(e) && e.hp >= 60 && e.y < N);
  /* во сколько раз эльф успеет раньше: сколько живёт он и сколько вожак; пока вожак подходит, стреляет один эльф */
  const odds = (e, f) => { const q = FOE[f.k], rn = MODS.runef.now(e, f), a = hitDmg(e, f) * MODS.runef.mul(rn, f) / MODS.runef.cd(rn), b = q.dmg * 1.05 * Math.max(.5, 1 - hsum('share', e)) / 1.4, far = q.rng ? 0 : 4.8 / f.sp; return (e.hp / b + far) / (f.hp / a); };
  const word = r => r > 1.35 ? 'скорее победит' : r > 1.1 ? 'силы равны' : 'скорее проиграет';
  const stopDuel = (t, c) => { const D = G.duel; if (!D) return; const f = byId(G.foes, D.f), e = byId(G.elves, D.e); G.duel = null; if (e) { if (e.ord && e.ord.k === 'duel') e.ord = null; if (e.job && e.job.k === 'duel') e.job = null; } for (const q of G.foes) if (q !== f && q.tg === D.e) q.mad = 0; if (t) say(t, c, e ? e.x : N / 2, e ? e.y : N / 2); };
  const tickDuel = dt => {
    const D = G.duel; if (!D) return; const f = byId(G.foes, D.f), e = byId(G.elves, D.e); D.t += dt; if (!f || !e) return stopDuel();
    if (e.down) { if (!D.on) return stopDuel(`${e.n} не ${gv(e, 'дошёл', 'дошла')} до вожака.`, 'bad'); G.rout = -.2 * (G.raid0 || 0); return stopDuel(`${f.nm} победил в поединке. ${e.n} лежит без сил, враги будут держаться дольше.`, 'alert'); }
    if (!e.ord || e.ord.k !== 'duel') return stopDuel(D.on ? 'Поединок прерван, снова общий бой.' : '', 'warn'); 
    if (!D.on && flat(e, f) < 6) { D.on = 1; D.t = 0; f.root = 0; say(`${e.n} ${gv(e, 'вызвал', 'вызвала')} вожака на поединок: это ${f.nm}. Остальные смотрят.`, 'raid', f.x, f.y); }
    if (D.t > (D.on ? DT : 45)) stopDuel(D.on ? 'Поединок затянулся, снова общий бой.' : `${e.n} не ${gv(e, 'догнал', 'догнала')} вожака.`, 'warn');
  };
  const meet = (f, dt) => { const e = byId(G.elves, G.duel.e); f.chop = 0; if (f.root > 0) { f.root -= dt; return; } f.slow = MODS.runef.gait(f); if (e && !e.down && flat(e, f) > 5) go(f, e.x, e.y, dt, .6); };
  const boss1 = (f, dt) => { const e = byId(G.elves, G.duel.e), q = FOE[f.k]; f.chop = 0; if (!e || e.down) return; if (flat(e, f) > (q.rng || 1.15)) { go(f, e.x, e.y, dt, .6); return; } if (f.cd > 0) return; if (q.rng) FX.push({ k: 'arrow', x: f.x, y: f.y - .4, X: e.x, Y: e.y - .4, foe: 1 }); f.cd = 1.4; f.fl = e.x < f.x ? 1 : 0; f.sw = .3; hurtElf(e, q.dmg * MODS.runef.bite(f) * (.8 + rnd() * .5), f.k); };
  const runDuel = (e, dt, fin) => { const D = G.duel, f = D && D.e === e.id && byId(G.foes, D.f); if (!f) { e.ord = null; fin(); return true; } if (flat(e, f) > (fog() ? 4 : 5.8)) { go(e, f.x, f.y, dt); return true; } e.mv = 0; if (!D.on) return true; D.hit = 1; fire1(e, f); if (G.duel) G.duel.hit = 0; return true; };

  /* ---------- Быстрые тернии ---------- */
  const BMAX = 20, BLEN = 5, quick = () => G.blds.filter(b => b.k === 'hedge' && b.u);
  const spotNo = i => G.gr[i] >= 2 ? 'Здесь вода или камень' : G.tree[i] ? 'Здесь дерево' : !free(i) ? 'Место занято' : G.foes.some(f => f.y < N && ix(f.x | 0, f.y | 0) === i) ? 'Здесь стоит враг' : '';
  /* ряд встаёт поперёк пути ближайшего врага, а без врагов поперёк дороги к Сердцу */
  const rowAt = i => { const c = { x: X(i) + .5, y: Y(i) + .5 }; let f = null, d = 1e9; for (const q of G.foes) if (q.y < N) { const l = flat(q, c); if (l < d) { d = l; f = q; } } const p = f && d > .8 ? f : ctr(G.blds[0]), v = Math.abs(p.x - c.x) >= Math.abs(p.y - c.y), o = []; for (const q of [0, 1, -1, 2, -2]) { for (const w of [0, 1]) { const s = v ? Math.sign(c.x - p.x) || 1 : Math.sign(c.y - p.y) || 1, x = X(i) + (v ? w * s : q), y = Y(i) + (v ? q : w * s); if (inb(x, y)) o.push(ix(x, y)); } } return o; };
  SPELL.brier = { b: 'thorn', lvl: 5, n: 'Быстрые тернии', mana: 20, d: `Колючки встают там, куда вы показали.\nПолоса: ${BLEN} клеток поперёк пути врага, глубина 2.\nСкорость врага внутри: −75%.\nУрона нет.\nСтоят: 1 месяц.\nВсего в роще: до ${BMAX} клеток.`, aim: 'свободную клетку',
    at: j => ({ x: X(j.i) + .5, y: Y(j.i) + .5 }), ok: j => on() ? 'Идёт поединок, чары молчат' : quick().length >= BMAX ? `Быстрых терний уже ${BMAX} клеток, больше роща не удержит` : rowAt(j.i).some(i => !spotNo(i)) ? '' : spotNo(j.i),
    f: (e, j) => { let n = 0; for (const i of rowAt(j.i)) if (!spotNo(i) && quick().length < BMAX) { G.blds.push({ id: G.nid++, k: 'hedge', x: X(i), y: Y(i), st: 'done', p: 1, hp: 40, mh: 40, sp: 'oak', u: G.t + DAY }); n++; } if (n) { reocc(); FX.push({ k: 'bloom', x: X(j.i) + .5, y: Y(j.i) + .5, r: 2 }); say(`${e.n} ${gv(e, 'поднял', 'подняла')} тернии, клеток: ${n}. Через месяц осыплются.`, 'good', X(j.i) + .5, Y(j.i) + .5); } } };

  /* ---------- Спящий страж и демон по договору ---------- */
  const EHP = 320, DHP = 420, LEASH = 8, FEE = 3, THREAT = 2;
  const bed = () => G.tree.findIndex(t => t && t.gd), awake = () => G.ents.find(u => u.gd), demon = () => G.ents.find(u => u.pt);
  const sleepNo = u => u.gd ? 'Он и так страж' : G.slp ? 'Страж в роще уже есть' : G.pact ? 'В роще демон по договору, они не уживутся' : G.foes.length ? 'Идёт бой' : restAt(u) < 0 ? 'Здесь дереву не встать' : '';
  const restAt = u => { let r = -1, bd = 3.5; for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) { const a = (u.x | 0) + x, b = (u.y | 0) + y; if (inb(a, b) && free(ix(a, b)) && Math.hypot(x, y) < bd) { bd = Math.hypot(x, y); r = ix(a, b); } } return r; };
  const lay = u => { const h = u.hx != null ? { x: u.hx, y: u.hy } : u, i = restAt(h) < 0 ? restAt(u) : restAt(h); if (i < 0) return false; G.ents = G.ents.filter(q => q !== u); G.tree[i] = { s: u.s, g: 1.5, hp: 1, gd: 1 }; G.slp = { hp: Math.min(EHP, u.hp), y: G.slp ? G.slp.y : 0, id: 0 }; return true; };
  const wake = () => { const i = bed(), s = G.slp, t = G.tree[i]; if (!s || i < 0 || s.y === year() || t.br || t.or || t.f || t.g < 1) return; G.tree[i] = null; const u = { id: G.nid++, x: X(i) + .5, y: Y(i) + .5, hx: X(i) + .5, hy: Y(i) + .5, sp: 1.25, hp: s.hp, s: t.s, life: 1e9, cd: 0, gd: 1 }; G.ents.push(u); s.id = u.id; s.y = year(); say(`Спящий страж проснулся. Здоровье: ${Math.round(u.hp)}.`, 'good', u.x, u.y); };
  /* бьёт только рядом со своим местом и возвращается на него */
  const stand = (u, dt, dmg) => {
    const h = { x: u.hx, y: u.hy }; let f = null, d = 1e9; if (!on()) for (const q of G.foes) if (q.y < N && flat(q, h) < LEASH) { const l = flat(q, u); if (l < d) { d = l; f = q; } }
    if (!f) { u.at = go(u, h.x, h.y, dt, .4) ? 1 : 0; return; } u.at = 0; if (d > 1.1) go(u, f.x, f.y, dt, .6); else if (u.cd <= 0) { u.cd = 1.2; u.fl = f.x < u.x ? 1 : 0; hurtFoe(f, dmg); }
  };
  const dropPact = () => { const u = demon(); if (u) G.ents = G.ents.filter(q => q !== u); G.pact = null; return u; };
  const refusePact = () => { const u = dropPact(); if (!u) return; if (MODS.kids.peace() > 0) { spawnFoe('demon', { x: u.x, y: u.y }); say('Демон не получил платы и напал на рощу!', 'raid', u.x, u.y); } else { FX.push({ k: 'puff', x: u.x, y: u.y }); say('Демон не получил платы, но багряное дитя велело ему уйти.', 'warn', u.x, u.y); } };
  const paid = () => { const u = demon(); if (!G.pact || !u) return; G.pact.u = G.t + 12 * DAY; u.hp = DHP; G.st.blood = (G.st.blood || 0) + 1; FX.push({ k: 'blood', x: u.x, y: u.y }); say('Демон принял плату. Служит ещё год, раны его закрылись.', 'warn', u.x, u.y); };
  const prey = () => { const l = G.capt.filter(z => !z.n && z.st !== 'run'); return l.find(z => !z.bd) || l[0]; }, own = () => G.elves.filter(e => !e.down).sort((a, b) => a.mood - b.mood)[0];
  ASK.pact = { x: 1, t: 'Срок демона вышел', d: 'Он не спешит уходить и предлагает договор. Каждый год: одна жертва. Пока он здесь, скверна не убывает, а чистые душой несчастны. Без платы он нападёт.', o: [
    ['Отпустить<small>уйдёт или нападёт, как решит скверна</small>', () => { const u = byId(G.ents, G.pq); G.pq = 0; if (u) { u.nq = 1; u.life = 0; } }],
    ['Заключить договор<small>плата: жертва в год, Лунная тропа закрыта</small>', () => { const u = byId(G.ents, G.pq), c = ctr(G.blds[0]); G.pq = 0; if (!u) return; Object.assign(u, { pt: 1, life: 1e9, hx: pass(c.x - 3 | 0, c.y + 3 | 0) ? c.x - 3 : u.x, hy: pass(c.x - 3 | 0, c.y + 3 | 0) ? c.y + 3 : u.y }); G.pact = { id: u.id, u: G.t + 12 * DAY }; say('Договор заключён. Демон остаётся у Сердца рощи и ждёт первую жертву через год.', 'warn', u.x, u.y); }, () => MODS.years.no('hands') || (G.slp ? 'В роще спит страж, они не уживутся' : '')]] };
  ASK.pactpay = { x: 1, t: 'Демон ждёт плату', d: 'Прошёл год. Договор требует одну жертву.', get o() { const e = own(); return [
    ['Отдать пленника<small>договор продлится на год</small>', () => { const z = prey(); if (!z) return; G.capt = G.capt.filter(q => q !== z); paid(); }, () => MODS.years.no('hands') || (prey() ? '' : 'Пленников нет')],
    ['Отказать<small>демон нападёт на рощу</small>', refusePact],
    [`Отдать своего<small>${e ? e.n : 'некого'}, настроение всех −14</small>`, () => { const q = own(); if (!q) return; offer(q); G.capt = G.capt.filter(z => z.n !== q.n); paid(); }, () => MODS.years.no('hands') || (G.elves.length < 3 || !own() ? 'Нас слишком мало' : '')]]; } };

  /* ---------- Узы крови ---------- */
  const bonds = () => G.capt.filter(z => z.bd), bondMax = () => MODS.shop.temple('blood') ? 2 : 1, amber = () => Math.floor(G.sh && G.sh.amber || 0);
  const bondNo = z => MODS.years.no('hands') || (z.n ? 'Своих не связывают' : z.st === 'run' ? 'Он бежит' : bonds().length >= bondMax() ? `Уз в роще уже ${bondMax()}${bondMax() < 2 ? '. С храмом Крови можно 2' : ''}` : amber() < 2 ? `Нужно янтаря: 2, есть ${amber()}` : !tied().length ? 'Некого связать: нужно здоровье выше 50' : '');
  const tied = () => G.elves.filter(e => !e.down && !e.bd && e.hp > 50).sort((a, b) => b.sk.guard - a.sk.guard);
  const bondIt = (z, e) => { const no = bondNo(z); if (no) return no; if (!e || e.bd || e.down || e.hp <= 50) return 'Этого эльфа сейчас не связать'; G.sh.amber -= 2; e.hp -= 25; G.taint = Math.min(100, G.taint + 3); z.bd = e.id; e.bd = z.id; FX.push({ k: 'blood', x: e.x, y: e.y }); say(`Узы крови: ${e.n} и пленник. Смерть эльфа достанется пленнику. Скверна: +3.`, 'warn', e.x, e.y); return ''; };
  const untie = () => { for (const e of everyone1()) if (e.bd && !G.capt.some(z => z.id === e.bd && z.bd === e.id)) { delete e.bd; say(`${e.n}: узы крови порвались, пленника больше нет.`, 'warn', e.x, e.y); } for (const z of G.capt) if (z.bd && !everyone1().some(e => e.id === z.bd && e.bd === z.id)) delete z.bd; };

  MODS.war = {
    test: { lurk, lurkNo, treesAt, prey, volley, baitOk, letGo, lieNo, peek, duelNo, odds, champs, rowAt, quick, sleepNo, lay, wake, bed, bondIt, bondNo, stopDuel, own },
    quiet: on,
    init(G) { G.amb ??= -1; G.lie ??= null; G.lieT ??= {}; G.lieN ??= -1; G.duel ??= null; G.duY ??= {}; G.slp ??= null; G.pact ??= null; G.st.ent ??= (G.ents || []).some(u => u.s !== 'demon') ? 1 : 0; },
    side1: b => { const p = !b && peek(); if (!p) return null; G.lie = null; G.lieN = G.raidN + 1; return p; }, peek,
    nofood: () => baits().reduce((s, b) => s + (b.k === 'room' ? 0 : holdsF(b)), 0),
    threat: () => G.slp || G.pact ? THREAT : 0, foul: () => !!G.pact,
    rite(r) { if (r.k === 'ent') G.st.ent = (G.st.ent || 0) + 1; },
    /* чужим рукам вожака не достать, пока его ждёт поединок; в самом поединке бьёт только боец */
    hush: f => !!G.duel && (G.duel.on ? !G.duel.hit : G.duel.f === f.id),
    /* враг в поединке: остальные стоят, вожак занят бойцом */
    still(f, dt) { if (!on()) { if (!taken(f)) return false; meet(f, dt); return true; } if (f.id === G.duel.f) boss1(f, dt); return true; },
    foe: (f, dt) => thief(f, dt),
    slain(f) { if (G.duel && G.duel.f === f.id) { const was = G.duel.on, e = byId(G.elves, G.duel.e); stopDuel(was && e ? `${e.n} ${gv(e, 'победил', 'победила')} в поединке.` : '', 'good'); } },
    obey(e, o) { return o.k === 'lurk' && !spent() && wood(o.i) ? { k: 'lurk' } : o.k === 'duel' && G.duel && G.duel.e === e.id ? { k: 'duel' } : null; },
    run(e, j, dt, a) { return j.k === 'lurk' ? runLurk(e, dt, a.fin) : j.k === 'duel' ? runDuel(e, dt, a.fin) : false; },
    jobn: { lurk: 'сидит в засаде', duel: 'идёт на поединок' },
    raid() { if (G.slp) wake(); },
    raided() { if (G.duel) stopDuel(); if (G.lieN === G.raidN) { const f = G.lastFac; G.lieN = -1; if (G.hate[f] != null) { G.hate[f] = Math.min(100, G.hate[f] + 5); jot(`Чужаки поняли, что пленник им солгал. Злость ${PPL(f)}: +5.`); } } },
    /* шаг древня или демона: true, если дальше им занимаюсь я */
    entStep(u, dt) {
      if (u.gd) { stand(u, dt, 26); if (!G.foes.length) { u.hw = (u.hw || 0) + dt; if (u.at || u.hw > 40) { if (lay(u)) say('Страж вернулся на место и уснул.', '', u.hx, u.hy); else if (u.hw > 60) u.gd = u.hx = 0, u.life = 0, G.slp = null; } } return true; }
      if (u.pt) { stand(u, dt, 38); return true; }
      if (u.s === 'demon' && u.life <= 0 && !u.nq && know('blood6') && !G.pact && !G.ents.some(q => q !== u && q.id === G.pq)) { if (G.foes.length) { brawl(u, 38, dt, 40); return true; } if (askFree(1)) { G.pq = u.id; G.ask = 'pact'; FX.push({ k: 'ask' }); return true; } return G.t - (u.wt ??= G.t) < 2 * DAY; }
      return false;
    },
    step(dt) { if (G.duel) tickDuel(dt); },
    slow() {
      for (const e of G.elves) if (e.lk && !(e.job && e.job.k === 'lurk')) e.lk = 0;
      if (G.elves.some(e => e.bd) || G.capt.some(z => z.bd)) untie();
      if (quick().some(b => G.t > b.u)) { G.blds = G.blds.filter(b => !(b.k === 'hedge' && b.u && G.t > b.u)); reocc(); }
      if (G.lie) { if (G.t > G.lie.u) { G.lie = null; jot('Чужаки забыли слова отпущенного пленника.'); } else if (G.notch && !G.lie.sd && lied()) { G.lie.sd = 1; say(`Пленнику поверили. Набег придёт ${FROM[G.lie.s]}.`, 'good'); } }
      if (G.slp && (G.slp.id ? !awake() : bed() < 0)) { G.slp = null; say('Спящий страж погиб.', 'bad'); }
      if (G.pact) { if (!demon()) { G.pact = null; say('Демона больше нет, договор окончен.', 'warn'); } else if (G.t > G.pact.u && !G.foes.length && askFree(1)) { G.ask = 'pactpay'; FX.push({ k: 'ask' }); } }
    },
    month() { const s = G.slp; if (!s || s.id) return; if (G.mana < FEE) { const t = G.tree[bed()]; if (t) delete t.gd; G.slp = null; say('Маны на стража не хватило. Он стал обычным деревом.', 'bad'); return; } G.mana -= FEE; s.hp = Math.min(EHP, s.hp + 30); },
    mood(e, add) { if (G.pact && hasT(e, 'pure')) add('Демон живёт в роще', -4); },
    /* узы: смертельный удар уходит в пленника. Зовётся раньше певчего камня */
    save(e) { const z = e.bd && G.capt.find(q => q.id === e.bd && q.bd === e.id); if (!z) return false; G.capt = G.capt.filter(q => q !== z); delete e.bd; e.hp = 25; G.taint = Math.min(100, G.taint + 6); MODS.kids.trace('blood'); if (MODS.meat) MODS.meat.body(z); FX.push({ k: 'blood', x: z.x, y: z.y }); say(`${FOE[z.k].n} умер в плену вместо эльфа. ${e.n} на ногах. Скверна: +6.`, 'warn', e.x, e.y); return true; }
  };

  /* ---------- Экран ---------- */
  const B = (a, v, t, no, k) => `<button data-m="war" data-a="${a}" data-v="${v}" ${k ? `class="${k}"` : ''} ${no ? 'disabled' : ''}>${t}</button>`, why = no => no ? `<span class="lock">${no}.</span>` : '', U = { z: 0, m: '' };
  const near1 = p => { let r = -1, bd = 1.7; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const a = (p.x | 0) + x, b = (p.y | 0) + y; if (!inb(a, b) || !wood(ix(a, b))) continue; const d = Math.min(Math.hypot(a + .5 - p.x, b + .5 - p.y), Math.hypot(a + .5 - p.x, b - .5 - p.y)); if (d < bd) { bd = d; r = ix(a, b); } } return r; };
  const baitHtml = b => {
    if (!know('guard4') || !baitOk(b)) return ''; const no = baitNo(b), n = holdsF(b);
    return `<div class="card flat"><h3>${b.bait ? 'Ложные закрома' : 'Обман для воров'}</h3><small>${b.bait ? 'Гоблины идут сначала сюда и теряют 8 секунд.\nЕда здесь: не хранится.' : `Гоблины пойдут сначала сюда.\nЕда: уйдёт к Сердцу и на другие полки.\nЗапас еды: −${n}.${G.food > foodCap() - n ? '\nНе всё поместится, лишнее испортится быстрее.' : ''}`}</small><div class="row">${B('bait', b.id, b.bait ? 'Снова хранить еду' : 'Сделать ложными', no)}</div>${why(no)}</div>`;
  };
  MODS.war.ui = {
    elf(e) {
      let h = ''; const z = e.bd && G.capt.find(q => q.id === e.bd); if (z) h += `<div class="th"><span>Узы крови<small>Смертельный удар примет пленник: ${FOE[z.k].n.toLowerCase()}.</small></span></div>`;
      if (know('guard3') && !(e.ord && e.ord.k === 'lurk')) { const no = deaf(e) || lurkNo(); h += `<div class="row">${B('lurk1', e.id, 'В засаду', no)}</div>${no ? why(no) : `<small>Выберите взрослое дерево на пути врага, не дальше ${FAR} клеток от Сердца. До первого выстрела эльфа не видно. Ждёт до 2 месяцев.</small>`}`; }
      return h;
    },
    tree(i, t) {
      if (t.gd) return `<p>Проснётся сам, когда придёт набег, один раз в год.${G.slp && G.slp.y === year() ? '\nВ этом году уже вставал.' : ''}\nЗдоровье: ${Math.round(G.slp ? G.slp.hp : 0)} из ${EHP}.\nМана: ${FEE} в месяц.\nБьёт: не дальше ${LEASH} клеток отсюда.\nСила набега: +${THREAT}.</p><div class="row">${B('free', i, 'Отпустить стража')}</div>`;
      if (!know('guard3') || !wood(i)) return ''; const l = ready1(), m = treesAt(i), n = Math.min(l.length, m, LURK - lurkers().length), no = lurkNo() || (!near0(i) ? FARNO : m < 1 ? 'Рядом все деревья заняты' : n < 1 ? 'Некому сидеть: важность «Дозор» у всех 0' : ''), on1 = lurkers().filter(e => Math.hypot(X(e.ord.i) - X(i), Y(e.ord.i) - Y(i)) < 5);
      return `<div class="card flat"><h3>Засада</h3><small>${on1.length ? `Сидят рядом: ${on1.map(e => e.n).join(', ')}.\n` : ''}До первого выстрела чужие их не видят.\nВ засаде эльфы не работают, ждут до 2 месяцев.</small><div class="row">${B('lurk', i, n > 0 ? `В засаду: эльфов ${n}` : 'В засаду', no, 'go')}${on1.length ? B('unlurk', i, 'Снять засаду') : ''}</div>${why(no)}</div>`;
    },
    bld(b) { if (b.k === 'hedge' && b.u) return `<p>Осыплются через ${daysOf(Math.max(0, b.u - G.t))}.</p>`; return b.k === 'room' ? '' : baitHtml(b); }, bait: baitHtml,
    /* судьбы пленника, которых раньше не было */
    capt1(z) {
      if (z.n || z.will == null || z.st === 'run') return ''; let h = ''; const on1 = m => U.z === z.id && U.m === m, L = know('guard5'), K = know('blood5');
      if (L) { const no = lieNo(z); h += `<div class="row">${B('ask', z.id + ':lie', 'Отпустить с ложью', no, on1('lie') ? 'sel' : '')}</div>${why(no)}`; if (on1('lie') && !no) h += `<small>Следующий набег ${PPL(folk(z))} придёт с этой стороны.\nПленнику верят: 2 года.\nПосле обмана злость: +5.</small><div class="row">${SIDE.map((n, s) => B('lie', z.id + ':' + s, n)).join('')}</div>`; }
      if (K && z.bd) { const e = byId(everyone1(), z.bd); h += `<p>Связан кровью: ${e ? e.n : 'никто'}. Умрёт вместо этого эльфа.</p>`; }
      else if (K) { const no = bondNo(z); h += `<div class="row">${B('ask', z.id + ':bond', 'Связать кровью', no, on1('bond') ? 'sel' : '')}</div>${why(no)}`; if (on1('bond') && !no) h += `<small>Пленник умрёт вместо эльфа.\nЗдоровье эльфа: −25.\nЯнтарь: −2, есть ${amber()}.\nСкверна: +3 сейчас и +6 потом.</small><div class="row wrap">${tied().slice(0, 6).map(e => B('bond', z.id + ':' + e.id, `${e.n}<small>дозор ${e.sk.guard | 0}</small>`)).join('')}</div>`; }
      return h;
    },
    foe(f) {
      if (G.duel && G.duel.f === f.id) { const e = byId(G.elves, G.duel.e); return `<p><b>${G.duel.on ? 'Идёт поединок' : 'Вызов брошен'}.</b> Боец: ${e ? e.n : ''}.</p>${G.duel.on ? '' : `<div class="row">${B('nodu', f.id, 'Отозвать вызов')}</div><small>Вожак идёт навстречу. Отозвать можно, но в этом году его больше не вызвать.</small>`}`; }
      if (!chief1(f) || !know('guard6')) return ''; const no = duelNo(f) || (champs().length ? '' : 'Некого послать: нужно здоровье от 60'), l = no ? [] : champs().map(e => [e, odds(e, f)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
      return `<div class="card flat"><h3>Вызвать на поединок</h3><small>Вожак примет вызов и выйдет навстречу. Откажется, только если уже бежит.\nОстальные смотрят, чары молчат.\nПобеда: часть врагов побежит.\nПоражение: эльф лежит без сил, враги держатся дольше.</small>${no ? why(no) : `<div class="row wrap">${l.map(([e, r]) => B('duel', f.id + ':' + e.id, `${e.n}<small>${word(r)}</small>`)).join('')}</div>`}</div>`;
    },
    ent(u) {
      if (u.pt) return `<p><b>Договор.</b>\nПлата: через ${mon(G.pact ? G.pact.u - G.t : 0)}, пленник или свой.\nБьёт: не дальше ${LEASH} клеток от своего места.\nСила набега: +${THREAT}.</p>`;
      if (u.gd) return `<p>Страж рощи. После боя вернётся на место и уснёт.\nБьёт: не дальше ${LEASH} клеток от своего места.</p>`;
      if (u.s === 'demon' || !know('thorn6')) return ''; const no = sleepNo(u); return `<div class="card flat"><h3>Спящий страж</h3><small>Уснёт здесь и проснётся, когда придёт набег, один раз в год.\nМана: ${FEE} в месяц.\nБьёт: не дальше ${LEASH} клеток от этого места.\nСила набега: +${THREAT}.</small><div class="row">${B('sleep', u.id, 'Усыпить здесь', no, 'go')}</div>${why(no)}</div>`;
    },
    act(a, v, C) {
      const [p, q] = String(v).split(':'), z = byId(G.capt, +p);
      if (a === 'lurk1') { C.startPut({ m: 'mod', mod: 'war', id: +p }); return; }
      if (a === 'lurk') { const no = lurkNo(); if (no) return no; let n = 0, r = ''; for (const e of ready1().slice(0, LURK - lurkers().length)) { const no1 = lurk(e, +p); if (no1) r = no1; else n++; } if (!n) return r || 'Некому сидеть в засаде'; C.toast(`В засаду идут: ${n}`, 'good'); return; }
      if (a === 'unlurk') { for (const e of lurkers()) if (Math.hypot(X(e.ord.i) - X(+p), Y(e.ord.i) - Y(+p)) < 5) { e.ord = null; e.job = null; e.lk = 0; } return; }
      if (a === 'bait') { const b = byId(G.blds, +p); if (!b || !know('guard4') || !baitOk(b)) return; const no = baitNo(b); if (no) return no; b.bait = b.bait ? 0 : 1; b.btT = sI(); const c = ctr(b); say(b.bait ? 'Ложные закрома готовы. Гоблины пойдут сначала сюда.' : 'Здесь снова хранят еду.', '', c.x, c.y); return; }
      if (a === 'free') { const t = G.tree[+p]; if (t && t.gd) { delete t.gd; G.slp = null; C.toast('Страж стал обычным деревом', ''); } return; }
      if (a === 'ask') { const on1 = U.z === +p && U.m === q; U.z = on1 ? 0 : +p; U.m = on1 ? '' : q; return; }
      if (a === 'lie') { if (!z || !know('guard5')) return; const r = letGo(z, +q); if (r) return r; if (C.sel && C.sel.t === 'capt') C.open(''); return; }
      if (a === 'bond') { if (!z || !know('blood5')) return; U.z = 0; return bondIt(z, byId(G.elves, +q)); }
      if (a === 'duel') { const f = byId(G.foes, +p), e = byId(G.elves, +q); if (!f || !chief1(f) || !e || !know('guard6')) return; const no = duelNo(f) || deaf(e); if (no) return no; G.duel = { f: f.id, e: e.id, on: 0, t: 0 }; G.duY[f.fac] = year(); e.lk = 0; give(e, { k: 'duel', id: f.id }); C.toast(`${e.n} идёт к вожаку`, 'good'); return; }
      if (a === 'nodu') { if (G.duel && !G.duel.on) stopDuel(); return; }
      if (a === 'sleep') { const u = byId(G.ents, +p); if (!u || !know('thorn6')) return; const no = sleepNo(u); if (no) return no; if (lay(u)) { say(`Древень уснул и ждёт. Мана: ${FEE} в месяц.`, 'good', u.x, u.y); C.open(''); } return; }
    },
    putInfo(p) { const e = byId(G.elves, p.id); return { bad: 1, soft: 1, t: `В засаду: ${e ? e.n : ''}`, d: `Коснитесь взрослого дерева на пути врага, не дальше ${FAR} клеток от Сердца.` }; },
    tap(p, t, C) { const e = byId(G.elves, p.id), i = near1(t); if (!e) return C.endPut(); if (i < 0) return C.toast('Здесь нет взрослого дерева', 'bad'); const r = lurk(e, i); if (r) return C.toast(r, 'bad'); C.toast(`${e.n} идёт в засаду`, 'good'); C.endPut(); },
    confirm: () => false
  };
}
