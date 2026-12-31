/* Песни леса: своя жизнь. Эльфы сами заводят мечты, увлечения, именные деревья, вещи, подарки, камни на двоих и маленькие праздники.
   G.life: things места и вещи [{id,k:tree|stone|carv|bed|feed|cairn,x,y,i?,n,by,bn,b?,b2?,q,y0,h[],v встреч,see смотрели,hab,ab,mem,gone,best}], next когда следующий порыв,
           n счётчики порывов, sec тайные подарки [{q,e,n,u}], judge спор, ждущий игрока {a,b}, jt когда можно спросить снова, fs счёт праздников
   e.lf: hob увлечение, hn занятий, ht когда было последнее, dr мечта {k,p,t0}, nd когда появится новая, old исполненные [{k,t,y}], has подарки [{n,fn,y,s}],
         urge порыв {k,u,...}, last, fete повод для праздника, fr когда снова можно дать свободный месяц, inv зовут к камню, owe кому хочет ответить подарком */
{
  const LF = () => G.life, low = t => t[0].toLowerCase() + t.slice(1), sg = n => (n < 0 ? '−' : '+') + Math.abs(n);
  const hsh = (n, k) => { let h = Math.imul(n * 31 + (k || 0) * 977 + 11, 374761393); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const QN = ['кривая', 'простая', 'ладная', 'дивная'], QV = [-1, 1, 2, 3], LV = ['новичок', 'любитель', 'знаток', 'мастер'], LVN = [8, 24, 60], CAPM = 40;
  const HOB = {
    carve:  { n: 'Резьба по дереву', v: 'режет по дереву', w: 'craft', th: 'carv', T: ['Сова, которая всё видела', 'Заяц в раздумье', 'Спящий ёж', 'Лис без хвоста', 'Олень на одной ноге', 'Гном, только добрый', 'Сойка с жёлудем', 'Сытый медведь'], g: ['гребень из ясеня', 'ложка с совой', 'резная пуговица'] },
    flower: { n: 'Цветы', v: 'возится с цветами', w: 'garden', th: 'bed', T: ['Синий угол', 'Колокольчики для своих', 'Три мака и сорняк', 'Грядка без пользы', 'Ромашки наперекор', 'Фиалки у тропы', 'Клевер по ошибке'], g: ['венок из клевера', 'сухой букет', 'семена мака в листе'] },
    birds:  { n: 'Птицы', v: 'кормит птиц', w: 'beast', th: 'feed', T: ['Стол для синиц', 'Без ворон', 'Приют сойки', 'Зимняя столовая', 'Насест для гостей', 'Крошки по счёту'], g: ['перо сойки', 'гнездо в ладонь', 'свистулька'] },
    stones: { n: 'Камни', v: 'складывает камни', w: 'study', th: 'cairn', T: ['Семь камней и терпение', 'Башня до первого ветра', 'Счёт лет', 'Равновесие', 'Столбик у тропы', 'Спор с ветром'], g: ['камень с дыркой', 'речная галька', 'камень в форме листа'] },
    song:   { n: 'Свои песни', v: 'сочиняет песни', w: 'sing', th: '', T: [], g: ['куплет на бересте', 'песенка в одну строку', 'свирель из тростника'] },
    image:  { n: 'Образы из ветвей', v: 'плетёт из ветвей', w: 'art', th: '', T: [], g: ['светлячок в смоле', 'плетёная птица', 'узор на листе'] }
  };
  const KIND = {
    tree:  { n: 'Именное дерево', d: 'Дерево, у которого есть хозяин.' },
    stone: { n: 'Камень на двоих', d: 'Плоский камень, на котором сидят вдвоём.' },
    carv:  { n: 'Фигурка', a: 'фигурку', d: 'Фигурка из упавшей ветки.' },
    bed:   { n: 'Цветник', a: 'цветник', d: 'Клочок цветов без всякой пользы.' },
    feed:  { n: 'Кормушка', a: 'кормушку', d: 'Доска на шесте, на ней крошки и семена.' },
    cairn: { n: 'Пирамидка', a: 'пирамидку из камней', d: 'Камни, сложенные один на другой.' }
  };
  const WANT = { tree: 'посадить своё дерево', make: 'сделать свою вещь', gift: 'сделать тайный подарок', stone: 'поставить камень на двоих', party: 'позвать друзей на маленький праздник' };
  const FETE = { dream: 'исполнилась мечта', tree: 'выросло своё дерево' };
  const lf = e => e.lf || MODS.life.elf(e);
  const fav = e => e.love && e.love[0] || mainSk(e);
  const hobOf = e => { const l = lf(e); if (!HOB[l.hob]) { const m = { craft: 'carve', garden: 'flower', beast: 'birds', study: 'stones', sing: 'song', art: 'image', guard: 'stones', cook: 'flower' }, k = Object.keys(HOB); l.hob = hsh(e.id, 1) < .6 ? m[fav(e)] : k[Math.floor(hsh(e.id, 2) * k.length)]; } return l.hob; };
  const lvl = e => { const n = lf(e).hn; return n >= LVN[2] ? 3 : n >= LVN[1] ? 2 : n >= LVN[0] ? 1 : 0; };
  const note = (th, t) => { th.h.push(`Год ${year()}, месяц ${month()}. ${t}`); if (th.h.length > 8) th.h.splice(1, 1); };
  const cnt = k => { LF().n[k] = (LF().n[k] || 0) + 1; };
  const live = t => !t.gone, things = e => LF().things.filter(t => t.by === e.id && live(t) && !t.hw);
  const ownTree = e => LF().things.find(t => t.k === 'tree' && t.by === e.id && live(t));
  const stoneOf = e => LF().things.find(t => t.k === 'stone' && live(t) && !t.mem && (t.by === e.id || t.b === e.id));
  const mate2 = (th, e) => byId(G.elves, th.by === e.id ? th.b : th.by);
  const madeN = e => LF().things.filter(t => t.by === e.id && t.k !== 'tree' && t.k !== 'stone').length + (G.bty ? G.bty.art.filter(a => a.by === e.id).length + G.bty.songs.filter(s => s.by === e.id && !s.old).length : 0) + (G.spark ? G.spark.list.filter(q => q.id === e.id).length : 0);
  const HC = () => ctr(G.blds[0]), homeC = e => { const b = e.home && byId(G.blds, e.home); return b ? ctr(b) : HC(); };
  const calmOk = () => !G.foes.length && !G.alarm && !(G.fire && G.fire.length) && G.raidT - G.t > DAY * .3 && foodMonths() >= 1.5 && G.elves.length > 1;
  const capN = () => Math.max(1, Math.floor(G.elves.length / 6));
  const busyN = () => G.elves.filter(e => e.job && e.job.u === 1 && e.job.k.startsWith('lf_') || e.lf && e.lf.on > G.t).length;
  const up = (a, b, n) => { const r = rel(a, b.id); r.m = Math.max(r.m, Math.min(CAPM, r.m + n)); };
  /* свободная клетка в кольце вокруг точки, куда можно дойти от Сердца */
  const place = (c, r0, r1, tree) => {
    const hr = RG[ix(HC().x | 0, HC().y + 2 | 0)], l = [], A = G.bty ? G.bty.art : [];
    for (let y = Math.max(1, c.y - r1 | 0); y <= Math.min(N - 2, c.y + r1); y++) for (let x = Math.max(1, c.x - r1 | 0); x <= Math.min(N - 2, c.x + r1); x++) {
      const i = ix(x, y), d = Math.hypot(x + .5 - c.x, y + .5 - c.y); if (d < r0 || d > r1 || !bare(i) || RG[i] !== hr) continue;
      if (LF().things.some(t => live(t) && Math.hypot(t.x - x - .5, t.y - y - .5) < 1.7) || A.some(a => Math.hypot(a.x - x - .5, a.yy - y - .8) < 1.7)) continue;
      if ([1, -1, N, -N].some(o => G.crop[i + o] || tree && (occ[i + o] || G.tree[i + o]))) continue; l.push(i);
    }
    return l.length ? pick(l) : -1;
  };
  const spotFor = e => { let i = place(homeC(e), 1.6, 5); if (i < 0) i = place(HC(), 3.6, 11); return i; };

  /* ================= Мечты ================= */
  const best = (e, f) => G.elves.reduce((m, q) => q === e ? m : Math.max(m, f(q)), 0);
  const DR = {
    skill:  { ok: e => e.sk[fav(e)] < 16, mk: e => { const w = fav(e); return { w, s0: e.sk[w], n: Math.min(18, Math.floor(e.sk[w]) + 3) }; }, t: p => `Стать лучше в любимом деле. ${WORK[p.w]}: ${p.n}`, pr: (e, p) => (e.sk[p.w] - p.s0) / (p.n - p.s0), how: p => `Поставьте делу «${WORK[p.w]}» важность 3 или дайте призвание.` },
    tree:   { ok: e => !ownTree(e), mk: () => ({}), t: () => 'Вырастить своё дерево', pr: e => { const t = ownTree(e), q = t && G.tree[t.i]; return q ? .15 + q.g * .85 : 0; }, how: () => 'Нужно 1 семя из запаса и свободное время. Посадит и вырастит без приказа.' },
    make:   { ok: () => 1, mk: e => ({ s0: madeN(e) }), t: () => 'Сделать три своих вещи', pr: (e, p) => (madeN(e) - p.s0) / 3, how: () => 'Нужно свободное время. Свободный месяц ускорит.' },
    friend: { ok: e => G.elves.length > 2 && best(e, q => Math.min(opin(e, q), opin(q, e))) < 40, mk: () => ({}), t: () => 'Найти близкого друга', pr: e => best(e, q => Math.min(opin(e, q), opin(q, e))) / 40, how: () => 'Нужно взаимное мнение +40. Общий хор: +1 в месяц. Подарки и общий камень тоже сближают.' },
    pair:   { ok: e => !e.mate && e.age >= 60 && !e.gift && G.elves.length > 3, mk: () => ({}), t: () => 'Найти пару', pr: e => e.mate ? 1 : best(e, q => (((e.id < q.id ? e.op[q.id] : q.op[e.id]) || {}).l || 0) / 18), how: () => 'Пара складывается, когда двое 18 месяцев держат взаимное мнение от +50.' },
    grove:  { ok: () => G.elves.length < 30, mk: () => ({ s0: G.elves.length, n: G.elves.length + 3 }), t: p => `Увидеть в роще эльфов: ${p.n}`, pr: (e, p) => (G.elves.length - p.s0) / (p.n - p.s0), how: () => 'Принимайте гостей и зовите новых эльфов ритуалом.' },
    gear:   { ok: e => !!G.gear && !G.gear.some(g => g.e === e.id && !MODS.craft.mk.KIND[g.k].tool) && (fav(e) === 'guard' || e.pr.guard > 2), mk: () => ({}), t: () => 'Носить свой лук, клинок или кору', pr: e => G.gear && G.gear.some(g => g.e === e.id && !MODS.craft.mk.KIND[g.k].tool && !(G.lent || []).some(l => l.g === g.id)) ? 1 : 0, how: () => 'Вырастите вещь в саду ветвей и отдайте этому эльфу.' },
    avenge: { ok: () => 0, mk: () => ({}), t: p => `Вернуть вещь друга: ${p.n}`, pr: (e, p) => G.gear.some(g => g.id === p.g) ? 1 : 0, how: () => 'Её унёс вождь врагов. Он придёт с одним из набегов: одолейте его.' },
    feast:  { ok: () => !!G.bty, mk: () => ({ c: 0 }), t: () => 'Побывать на трёх праздниках', pr: (e, p) => p.c / 3, how: () => 'Праздник собирают на экране «Красота двора». Не больше двух в год.' }
  };
  const dream = e => {
    const l = lf(e), ks = Object.keys(DR).filter(k => DR[k].ok(e) && !l.old.some(o => o.k === k)); if (!ks.length) { l.nd = G.t + YEAR; return; }
    const k = ks[Math.floor(hsh(e.id, 5 + l.old.length) * ks.length)]; l.dr = { k, p: DR[k].mk(e), t0: G.t };
    if (G.t > DAY) jot(`${e.n}: новая мечта. ${DR[k].t(l.dr.p)}.`, e.x, e.y);
  };
  const prog = e => { const d = lf(e).dr; return d ? Math.max(0, Math.min(1, DR[d.k].pr(e, d.p) || 0)) : 0; };
  const fulfil = e => {
    const l = lf(e), d = l.dr, t = DR[d.k].t(d.p), w = fav(e); l.old.push({ k: d.k, t, y: year() }); l.dr = null; l.nd = G.t + YEAR; l.fete = 'dream'; e.sk[w] = Math.min(20, e.sk[w] + 1); G.fame = Math.min(100, G.fame + 1);
    feel(e, 'Мечта исполнилась', 8, 36); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 2 }); cnt('dream');
    mild('dream', `${e.n}: мечта исполнилась. ${t}. Настроение +8 на 3 года, ${low(WORK[w])} +1, слава +1.`, 'good', e.x, e.y);
  };

  /* ================= Порывы ================= */
  const wpick = o => { let r = rnd() * o.reduce((s, q) => s + q[1], 0), i = 0; while (i < o.length - 1 && (r -= o[i][1]) > 0) i++; return o[i][0]; };
  const deadPal = e => { const o = e.tt.find(t => t.loss && t.loss.length), n = o && o.loss[o.loss.length - 1]; return n && !LF().things.some(t => t.mem === n) ? n : ''; };
  const guests = e => G.elves.filter(q => q !== e && fit(q) && !q.ord && !q.pack && !lf(q).urge && opin(q, e) >= 15).sort((a, b) => opin(b, e) - opin(a, e)).slice(0, 3);
  /* чего он хочет сейчас: вернёт порыв или null */
  const wants = e => {
    const l = lf(e), d = l.dr && l.dr.k, o = [], E = G.elves.length, u = G.t + DAY * 2;
    if (l.fete) { if (foodMonths() >= 3 && guests(e).length) return { k: 'party', u: G.t + DAY * .5 }; if (G.t > (l.fu ||= G.t + DAY * 3)) l.fete = l.fu = 0; }
    if (!ownTree(e) && G.seeds >= 3) o.push(['tree', 2 * (d === 'tree' ? 3 : 1) * (deadPal(e) ? 2 : 1)]);
    if (things(e).filter(t => t.k !== 'tree' && t.k !== 'stone').length < 3) if (d === 'make' || G.t - (l.mt || -1e9) > DAY * 9) o.push(['make', d === 'make' ? 4 : 2]);
    const g = G.elves.filter(q => q !== e && opin(e, q) >= 8), ow = l.owe && byId(G.elves, l.owe); if (g.length || ow) o.push(['gift', ow ? 5 : 2]);
    const p = stoneOf(e) ? [] : G.elves.filter(q => q !== e && !q.down && !stoneOf(q) && opin(e, q) >= 20 && opin(q, e) >= 20); if (p.length && LF().things.filter(t => t.k === 'stone' && live(t)).length < 1 + E / 4) o.push(['stone', d === 'friend' ? 4 : 2]);
    if (!o.length) return null; const k = wpick(o);
    if (k === 'gift') { const q = ow || wpick(g.map(q => [q, opin(e, q) + (q.gr.some(z => z.w === e.id) ? 30 : 0)])); l.owe = 0; return { k, u, to: q.id }; }
    if (k === 'stone') return { k, u, w: wpick(p.map(q => [q, opin(e, q)])).id };
    return { k, u };
  };
  const drop = (e, miss) => { const l = lf(e); if (miss) cnt('miss'); l.urge = null; l.on = 0; return null; };
  const done = (e, k) => { const l = lf(e); l.urge = null; l.on = 0; l.last = G.t; cnt(k); };
  const hobUp = (e, n) => { const l = lf(e), a = lvl(e); l.hn += n; l.ht = G.t; const b = lvl(e), H = HOB[hobOf(e)]; if (b > a) { if (b > 1) mild('hob', `${e.n} теперь ${LV[b]} в своём увлечении: ${low(H.n)}. Настроение ${sg(b - 1)}, пока находит на него время.`, '', e.x, e.y); else jot(`${e.n} ${H.v} всё чаще. Это уже увлечение.`, e.x, e.y); } };
  const roll = (e, w) => { const s = Math.floor(e.sk[w]) + 1 + ri(10) - 5; return s <= 3 ? 0 : s <= 8 ? 1 : s <= 13 ? 2 : 3; };

  /* спор двух творцов */
  const elfOf = th => byId(G.elves, th.by);
  const verdict = (W, Z, tie) => {
    const w = elfOf(W), z = elfOf(Z);
    if (tie) { note(W, `Спор с работой «${Z.n}» кончился миром.`); note(Z, `Спор с работой «${W.n}» кончился миром.`); if (w && z) { up(w, z, 6); up(z, w, 6); } return; }
    W.best = 1; note(W, `Признана лучше, чем «${Z.n}».`); note(Z, `Проиграла спор работе «${W.n}».`); if (w) feel(w, 'Мою работу признали лучшей', 6, 12);
    if (z) { feel(z, 'Мою работу признали худшей', -5, 6); if (w) grudge(z, w.id, 8, 'спор творцов'); if (hasT(z, 'proud')) { Z.gone = 1; jot(`${z.n} ${gv(z, 'убрал', 'убрала')} свою работу «${Z.n}». Проигрывать ${gv(z, 'он', 'она')} не умеет.`, Z.x, Z.y); } }
  };
  const judge = (A, Bt) => {
    cnt('feud'); const L = LF();
    if (askFree() && month() !== 3 && month() !== 4 && G.t > L.jt && elfOf(A) && elfOf(Bt)) { L.judge = { a: A.id, b: Bt.id }; L.jt = G.t + YEAR * 3; G.ask = 'lifejudge'; FX.push({ k: 'ask' }); return; }
    if (A.q === Bt.q) { verdict(A, Bt, 1); return mild('judge', `Спор творцов: «${A.n}» и «${Bt.n}» вышли равными. ${A.bn} и ${Bt.bn}: мнение друг о друге +6.`, '', Bt.x, Bt.y); }
    const [W, Z] = A.q > Bt.q ? [A, Bt] : [Bt, A]; verdict(W, Z);
    mild('judge', `Спор творцов: роща выбрала «${W.n}». ${W.bn}: настроение +6 на год. ${Z.bn}: настроение −5 на полгода, обида +8.`, '', W.x, W.y);
  };
  const pair2 = () => { const j = LF().judge, f = id => LF().things.find(t => t.id === id); return j ? [f(j.a), f(j.b)] : []; };
  const jOpt = i => [`Лучше ${i ? 'вторая' : 'первая'} работа<small>её автор: настроение +6 на год; другой: настроение −5 на полгода, обида +8</small>`, () => { const p = pair2(); LF().judge = null; if (p[0] && p[1]) { verdict(p[i], p[1 - i]); jot(`Спор творцов решён: лучше «${p[i].n}».`, p[i].x, p[i].y); } }];
  ASK.lifejudge = { x: 1, t: 'Спор творцов', d: () => { const [a, b] = pair2(); return a && b ? `${a.bn} и ${b.bn} сделали по вещи, и каждый считает свою лучше. Просят рассудить.\nПервая, «${a.n}» (${a.bn}): работа ${QN[a.q]}.\nВторая, «${b.n}» (${b.bn}): работа ${QN[b.q]}.` : 'Спор утих сам.'; }, o: [jOpt(0), jOpt(1),
    ['Обе хороши<small>оба: настроение −2 на 3 месяца, мнение друг о друге +6</small>', () => { const p = pair2(); LF().judge = null; if (!p[0] || !p[1]) return; verdict(p[0], p[1], 1); for (const t of p) { const e = elfOf(t); if (e) feel(e, 'Судья ушёл от ответа', -2, 3); } }]] };

  /* готовая вещь на карте */
  const mkThing = (e, u) => {
    const H = HOB[u.f], q = roll(e, H.w), used = LF().things.map(t => t.n), fr = H.T.filter(n => !used.includes(n)), b = pick(fr.length ? fr : H.T); let n = b, k = 2; while (used.includes(n)) n = `${b}, ${k++}-й раз`;
    const th = { id: G.nid++, k: H.th, x: u.x, y: u.y, n, by: e.id, bn: e.n, q, y0: year(), h: [], v: 0 }, K = KIND[H.th]; LF().things.push(th); note(th, `${e.n} ${gv(e, 'сделал', 'сделала')} это без приказа.`);
    feel(e, q ? `Своя работа: «${n}»` : 'Вышло криво, но своё', q ? 2 + q : 3, 6); FX.push({ k: 'bloom', x: th.x, y: th.y, r: 1 + q * .4, soft: 1 });
    mild('make', `${e.n} ${gv(e, 'поставил', 'поставила')} ${K.a} «${n}». Работа ${QN[q]}. Кто посмотрит: настроение ${sg(QV[q])} на месяц.`, q > 1 ? 'good' : '', th.x, th.y);
    const old = things(e).filter(t => t.k === th.k && t !== th).sort((a, c) => a.q - c.q || a.y0 - c.y0); if (old.length > 1) { old[0].gone = 1; jot(`${e.n} ${gv(e, 'убрал', 'убрала')} свою старую работу «${old[0].n}».`, th.x, th.y); }
    if (u.re) { const A = LF().things.find(t => t.id === u.re && live(t)); if (A) { th.re = A.n; note(th, `Ответ на «${A.n}».`); judge(A, th); } return th; }
    const z = G.elves.filter(q2 => q2 !== e && hobOf(q2) === u.f && !lf(q2).urge && !q2.ord && fit(q2) && opin(q2, e) < 30 && lf(q2).hn > 0)[0];
    if (z && G.t > (LF().ft || 0) && rnd() < .6) { LF().ft = G.t + YEAR * 1.5; lf(z).urge = { k: 'make', u: G.t + DAY * 2, re: th.id, f: u.f }; jot(`${z.n} ${gv(z, 'увидел', 'увидела')} «${n}» и ${gv(z, 'решил', 'решила')} сделать лучше.`, th.x, th.y); }
    return th;
  };
  const plantTree = (e, i) => {
    const mem = deadPal(e), s = mem ? 'apple' : ['oak', 'birch', 'apple'][Math.floor(hsh(e.id, 3) * 3)], id = G.nid++; G.seeds -= 1; G.tree[i] = { s, g: .12, hp: 1, lf: id };
    const th = { id, k: 'tree', i, x: i % N + .5, y: (i / N | 0) + .5, n: mem ? `Дерево памяти: ${mem}` : `${SPECIES[s].n}, хозяин: ${e.n}`, by: e.id, bn: e.n, q: 2, y0: year(), h: [], v: 0, mem }; LF().things.push(th);
    note(th, mem ? `${e.n} ${gv(e, 'посадил', 'посадила')} саженец в память о друге.` : `${e.n} ${gv(e, 'посадил', 'посадила')} саженец для себя.`); feel(e, mem ? `Дерево в память: ${mem}` : 'Своё дерево посажено', 4, 6);
    mild('tree', `${e.n} ${gv(e, 'посадил', 'посадила')} ${mem ? `дерево в память об эльфе по имени ${mem}` : 'своё дерево'}. Семена −1. Когда вырастет: настроение +6 на год.`, '', th.x, th.y);
  };
  /* поправился после раны: ближайшее взрослое дерево становится своим */
  const adopt = e => {
    let b = -1, bd = 7; for (let i = 0; i < N * N; i++) { const t = G.tree[i]; if (!t || t.g < 1 || t.lf || t.mem || t.anc || t.gd || t.f || occ[i]) continue; const d = Math.hypot(i % N + .5 - e.x, (i / N | 0) + .5 - e.y); if (d < bd) { bd = d; b = i; } } if (b < 0) return;
    const t = G.tree[b], id = G.nid++; t.lf = id; const th = { id, k: 'tree', i: b, x: b % N + .5, y: (b / N | 0) + .5, n: `${SPECIES[t.s].n}, хозяин: ${e.n}`, by: e.id, bn: e.n, q: 2, y0: year(), h: [], v: 0, ad: 1 }; LF().things.push(th);
    note(th, `${e.n} ${gv(e, 'поправился', 'поправилась')} здесь после раны и с тех пор любит это дерево.`); jot(`${e.n} ${gv(e, 'поправился', 'поправилась')} после раны. Это дерево теперь для ${e.f ? 'неё' : 'него'} своё.`, th.x, th.y);
  };
  const deliver = (e, q, n) => {
    const h = lf(q).has; h.push({ n, fn: e.n, from: e.id, y: year(), s: 1 }); if (h.length > 3) h.shift(); feel(q, `Тайный подарок: ${n}`, 4, 3); LF().sec.push({ q: q.id, e: e.id, en: e.n, n, u: G.t + DAY * (.8 + rnd()) });
    feel(e, 'Подарок оставлен', 2, 2); jot(`${q.n} ${gv(q, 'нашёл', 'нашла')} у порога подарок: ${n}. От кого, пока не знает. Настроение +4 на 3 месяца.`, q.x, q.y); FX.push({ k: 'spark', x: q.x, y: q.y - 1 });
  };
  const reveal = s => {
    const q = byId(G.elves, s.q), e = byId(G.elves, s.e); if (!q) return; const g = lf(q).has.find(h => h.from === s.e && h.s); if (g) g.s = 0;
    if (!e) return jot(`${q.n} ${gv(q, 'узнал', 'узнала')}, от кого был подарок: ${s.en}. Сказать спасибо уже некому.`, q.x, q.y);
    up(q, e, 12); const had = q.gr.some(z => z.w === e.id); for (const z of q.gr) if (z.w === e.id) z.n /= 2; lf(q).owe = e.id;
    mild('gift', `${q.n} ${gv(q, 'узнал', 'узнала')}, кто оставил подарок (${s.n}): ${e.n}. Мнение: +12.${had ? ' Старая обида стала вдвое меньше.' : ''}`, '', q.x, q.y);
  };
  const sat = (e, th) => {
    const l = lf(e), o = mate2(th, e); l.sc = G.t + DAY * .7; l.st = G.t;
    if (o && G.t - (lf(o).st || -99) < 14 && hyp(o, e) < 2.5) {
      if (G.t - (th.vt || -99) < 14) return; th.vt = G.t; th.v++; up(e, o, 2); up(o, e, 2); feel(e, 'Посидели у своего камня', 3, 2); feel(o, 'Посидели у своего камня', 3, 2); cnt('sit');
      if (th.v === 5) { th.hab = 1; note(th, 'Сидеть здесь вдвоём стало привычкой.'); mild('sit', `${th.bn} и ${th.b2} завели привычку: сидят у своего камня. Каждый раз мнение друг о друге +2, настроение +3 на 2 месяца.`, 'good', th.x, th.y); }
    } else feel(e, th.mem ? `У камня памяти: ${th.mem}` : 'Время у своего камня', 2, 2);
  };
  const feast = (e, j) => {
    const came = G.elves.filter(q => q !== e && lf(q).pa === e.id && hyp(q, e) < 4), all = [e, ...came], l = lf(e), why = FETE[l.fete] || l.fete, n = Math.min(G.food, all.length * 2); l.fete = l.fu = 0;
    for (const q of G.elves) { const z = lf(q); if (z.pa === e.id) z.pa = 0; if (z.urge && z.urge.k === 'party' && z.urge.host === e.id) z.urge = null; }
    if (!came.length) return jot(`${e.n} ${gv(e, 'ждал', 'ждала')} гостей на свой праздник, но все были заняты.`, e.x, e.y);
    takeFood(n); for (const a of all) { feel(a, `Маленький праздник: ${e.n}`, 4, 2); for (const b of all) if (a !== b) up(a, b, 3); } cnt('party');
    const th = LF().things.find(t => live(t) && Math.hypot(t.x - j.x, t.y - j.y) < 1.6); if (th) note(th, `Здесь праздновали: ${why}.`);
    mild('party', `${e.n} ${gv(e, 'устроил', 'устроила')} маленький праздник: ${why}. Гости: ${came.map(q => q.n).join(', ')}. Еда −${Math.round(n)}, каждому настроение +4 на 2 месяца.`, '', e.x, e.y);
  };

  /* порыв превращается в работу */
  const START = {
    tree(e, u) { if (G.seeds < 1) return drop(e); if (u.i == null || !bare(u.i)) { u.i = place(homeC(e), 2, 6, 1); if (u.i < 0) u.i = place(HC(), 4, 11, 1); if (u.i < 0) return drop(e); } return { k: 'lf_plant', i: u.i, u: 1 }; },
    make(e, u) {
      u.f ||= hobOf(e); const bt = MODS.beauty && G.bty && MODS.beauty.test;
      if (!HOB[u.f].th) {
        const w = bt && bt.eb(e); if (u.art && !w.wip) { done(e, 'make'); lf(e).mt = G.t; hobUp(e, 2); return null; }
        if (bt && !w.wip && !G.bty.eve) { const p = bt.plan(e, u.f === 'song' ? 1 : 0); if (p) { w.wip = p; u.art = 1; } }
        if (bt && w.wip) { lf(e).on = G.t + 30; return { k: 'art', t: 25 }; } u.f = 'carve';
      }
      if (u.x == null) { const i = spotFor(e); if (i < 0) return drop(e); u.x = i % N + .5; u.y = (i / N | 0) + .5; } return { k: 'lf_make', x: u.x, y: u.y, u: 1 };
    },
    gift(e, u) { return byId(G.elves, u.to) ? { k: 'lf_gift', id: u.to, st: 0, u: 1 } : drop(e); },
    stone(e, u) { const q = byId(G.elves, u.w); if (!q || stoneOf(e) || stoneOf(q)) return drop(e); if (u.x == null) { const i = place(HC(), 5, 12); if (i < 0) return drop(e); u.x = i % N + .5; u.y = (i / N | 0) + .5; } return { k: 'lf_stone', x: u.x, y: u.y, w: u.w, u: 1 }; },
    party(e, u) { return { k: 'lf_party', x: u.x, y: u.y, host: u.host, t: 16 }; }
  };
  const start = e => {
    const l = lf(e), u = l.urge; if (!u) return null; if (G.t > u.u) { if (u.art) { done(e, 'make'); lf(e).mt = G.t; hobUp(e, 2); return null; } return drop(e, u.k !== 'party'); }
    return START[u.k](e, u);
  };
  const invite = (e, why) => {
    const l = lf(e), g = guests(e), th = ownTree(e) || stoneOf(e) || things(e)[0], c = th ? { x: th.x, y: th.y + .9 } : { x: homeC(e).x, y: homeC(e).y + 1.8 }; l.urge = { k: 'party', u: G.t + DAY * .5, x: c.x, y: c.y, host: e.id }; l.pa = 0;
    g.forEach((q, i) => { lf(q).urge = { k: 'party', u: G.t + DAY * .4, x: c.x + [-.9, .9, 0][i], y: c.y + [.3, .3, .8][i], host: e.id }; });
  };
  const arrive = (e, j, x, y, dt, r) => { if (go(e, x, y, dt, r)) return 1; j.wk = (j.wk || 0) + dt; if (j.wk > 40) { if (j.u) drop(e, 1); e.job = null; } return 0; };
  const RUN = {
    lf_plant(e, j, dt, h) { if (!bare(j.i) || G.seeds < 1) { drop(e); return h.fin(); } if (arrive(e, j, h.px, h.py, dt, .9) && h.act('garden', 8)) { plantTree(e, j.i); done(e, 'tree'); h.fin(); } },
    lf_make(e, j, dt, h) { const u = lf(e).urge; if (!u) return h.fin(); if (arrive(e, j, j.x, j.y + .7, dt, .8) && h.act(HOB[u.f].w, 30)) { mkThing(e, u); if (lf(e).urge === u) done(e, 'make'); else { lf(e).last = G.t; cnt('make'); } lf(e).mt = G.t; hobUp(e, 2); h.fin(); } },
    lf_gift(e, j, dt, h) {
      const q = byId(G.elves, j.id), H = HOB[hobOf(e)]; if (!q) { drop(e); return h.fin(); }
      if (!j.st) { e.mv = 0; if (h.act(H.w, 16)) { j.st = 1; j.n = pick(H.g); } return; }
      j.w2 = (j.w2 || 0) + dt; if (go(e, q.x, q.y, dt, 1.4) || j.w2 > 35) { deliver(e, q, j.n); done(e, 'gift'); h.fin(); }
    },
    lf_stone(e, j, dt, h) {
      const q = byId(G.elves, j.w); if (!q) { drop(e); return h.fin(); } if (!arrive(e, j, j.x, j.y + .6, dt, .8)) return; j.p = (j.p || 0) + dt; if (j.p < 10) return;
      const th = { id: G.nid++, k: 'stone', x: j.x, y: j.y, n: `Камень: ${e.n} и ${q.n}`, by: e.id, bn: e.n, b: q.id, b2: q.n, q: 2, y0: year(), h: [], v: 0 }; LF().things.push(th); note(th, `${e.n} ${gv(e, 'прикатил', 'прикатила')} камень и ${gv(e, 'позвал', 'позвала')} друга: ${q.n}.`);
      mild('stone', `${e.n} ${gv(e, 'прикатил', 'прикатила')} плоский камень для двоих. Второе место: ${q.n}. Когда сидят вместе: мнение друг о друге +2.`, '', th.x, th.y); done(e, 'stone'); lf(q).inv = { id: th.id, u: G.t + 60 }; e.job = { k: 'lf_sit', id: th.id, t: 12 };
    },
    lf_sit(e, j, dt, h) { const th = LF().things.find(t => t.id === j.id && live(t)); if (!th) return h.fin(); if (!arrive(e, j, th.x + (th.by === e.id ? -.5 : .5), th.y + .35, dt, .3)) return; e.fl = th.by === e.id ? 0 : 1; lf(e).st = G.t; j.t -= dt; if (j.t < 0) { sat(e, th); h.fin(); } },
    lf_hob(e, j, dt, h) {
      const H = HOB[hobOf(e)]; if (!arrive(e, j, j.x, j.y, dt, .9)) return; learnSk(e, H.w, dt * 2); j.t -= dt; if (j.t > 0) return;
      const l = lf(e), tr = ownTree(e), t = tr && G.tree[tr.i]; l.hc = G.t + DAY * .8; if (t && t.g < 1 && t.lf === tr.id) t.care = G.t + DAY; feel(e, `Своё время: ${H.v}`, 1, 2); hobUp(e, 1); cnt('hob'); h.fin();
    },
    lf_look(e, j, dt, h) {
      const th = LF().things.find(t => t.id === j.id && live(t)); if (!th) return h.fin(); if (!arrive(e, j, th.x, th.y + .9, dt, .9)) return; j.t -= dt; if (j.t > 0) return; const a = elfOf(th); lf(e).lc = G.t + DAY; th.see = (th.see || 0) + 1;
      if (th.mem && opinDead(e, th.mem)) feel(e, `У памяти: ${th.mem}`, 2, 2); else if (th.k === 'tree' || th.k === 'stone') feel(e, 'Тихое место в роще', 1, 1); else { feel(e, `Работа «${th.n}»`, QV[th.q], 1); if (a && th.q > 1) up(e, a, 1); } h.fin();
    },
    lf_party(e, j, dt, h) {
      const host = byId(G.elves, j.host), l = lf(e); if (!host || !lf(host).urge || lf(host).urge.k !== 'party') { if (l.urge && l.urge.k === 'party') l.urge = null; return h.fin(); }
      if (!arrive(e, j, j.x, j.y, dt, .5)) return; if (e !== host) { l.pa = host.id; e.fl = e.x > host.x ? 1 : 0; j.t -= dt; if (j.t < -20) { l.urge = null; h.fin(); } return; }
      e.singing = 1; j.t -= dt; if (j.t < 0) { feast(e, j); done(e, 'fete'); h.fin(); }
    }
  };
  /* досуг без порыва: своё увлечение, свой камень, чужая работа */
  const leisure = e => {
    const l = lf(e), inv = l.inv; if (inv) { l.inv = null; if (inv.u > G.t && LF().things.some(t => t.id === inv.id && live(t))) return { k: 'lf_sit', id: inv.id, t: 10 }; }
    const r = rnd();
    if (r < .28 && !(l.hc > G.t)) { const th = things(e).find(t => t.k !== 'stone'), c = th ? { x: th.x, y: th.y + .8 } : { x: homeC(e).x + Math.cos(e.id * 2.1) * 2.6, y: homeC(e).y + 1 + Math.abs(Math.sin(e.id * 2.1)) * 2 }; return { k: 'lf_hob', x: c.x, y: c.y, t: 10 }; }
    if (r < .42 && !(l.sc > G.t)) { const th = LF().things.find(t => t.k === 'stone' && live(t) && !t.ab && (t.by === e.id || t.b === e.id)); if (th) { const o = !th.mem && mate2(th, e); if (o && !o.ord && fit(o)) lf(o).inv = { id: th.id, u: G.t + 40 }; return { k: 'lf_sit', id: th.id, t: 10 }; } }
    if (r < .52 && !(l.lc > G.t)) { const o = LF().things.filter(t => live(t) && t.by !== e.id && t.b !== e.id && (t.k !== 'tree' || t.mem && opinDead(e, t.mem))); if (o.length) return { k: 'lf_look', id: o[Math.floor(rnd() * o.length)].id, t: 5 }; }
    return null;
  };
  const freeNo = e => refuse(e) || (G.foes.length ? 'В роще враги' : e.ord ? `${e.n} занят приказом` : lf(e).fr > G.t ? `Следующий свободный месяц через ${daysOf(lf(e).fr - G.t)}` : foodMonths() < 1.5 ? 'Еды меньше, чем на полтора месяца' : '');

  /* раз в месяц: мечты, деревья, камни, тайны */
  const monthly = () => {
    const L = LF(), E = G.elves;
    for (const e of E) {
      const l = lf(e); hobOf(e); if (!l.dr && G.t >= l.nd) dream(e); if (l.dr && prog(e) >= 1) fulfil(e);
      if (l.dr && G.t - l.dr.t0 > YEAR * 8) { jot(`${e.n} больше не ждёт прежней мечты: ${low(DR[l.dr.k].t(l.dr.p))}.`, e.x, e.y); l.old.push({ k: l.dr.k, t: '', y: 0 }); l.dr = null; l.nd = G.t + DAY * 6; }
      const yrs = Math.floor((G.t - (e.came || 0)) / YEAR); if (yrs > 0 && yrs % 5 === 0 && l.an !== yrs) { l.an = yrs; if (!l.fete) l.fete = `${yrs} лет в роще`; }
    }
    if (G.bty && G.bty.feast) { const f = G.bty.feast[0] * 10 + G.bty.feast[1]; if (f > L.fs && L.fs) for (const e of E) { const d = lf(e).dr; if (d && d.k === 'feast') d.p.c++; } L.fs = f; }
    for (const s of L.sec.slice()) if (G.t > s.u) { L.sec = L.sec.filter(q => q !== s); reveal(s); }
    for (const th of L.things) {
      if (th.gone) continue; const a = elfOf(th);
      if (th.k === 'tree') {
        const t = G.tree[th.i], b = occ[th.i] && !MODS.room.leaves(th.i) && byId(G.blds, occ[th.i]);
        if (!t || t.lf !== th.id) { th.gone = 1; note(th, 'Дерева больше нет.'); if (a) { feel(a, 'Моё дерево погибло', -8, 12); mild('treelost', `Именное дерево погибло. ${a.n}: настроение −8 на год.`, 'warn', th.x, th.y, 1); } }
        else if (b && !th.bl) { th.bl = 1; const own = a && a.home === b.id; note(th, `Дерево стало зданием: ${BUILD[b.k].n}.`); if (a) { feel(a, own ? 'Живу в своём дереве' : 'Моё дерево забрали под здание', own ? 4 : -6, 12); mild('treehome', `Именное дерево стало зданием. ${a.n}: настроение ${own ? '+4' : '−6'} на год.`, own ? '' : 'warn', th.x, th.y); } }
        else if (t.g >= 1 && !th.ad) { th.ad = 1; note(th, 'Дерево стало взрослым.'); if (a) { feel(a, th.mem ? `Дерево памяти выросло: ${th.mem}` : 'Моё дерево выросло', 6, 12); lf(a).fete ||= 'tree'; mild('grown', `${th.n}: дерево выросло. ${a.n}: настроение +6 на год.`, 'good', th.x, th.y); } }
        continue;
      }
      if (!free(ix(th.x | 0, th.y | 0))) { const i = place({ x: th.x, y: th.y }, 0, 4); if (i < 0) { th.gone = 1; continue; } th.x = i % N + .5; th.y = (i / N | 0) + .5; note(th, 'Перенесли на новое место.'); }
      if (th.k === 'stone' && !th.mem) {
        const b = byId(E, th.b), dead = [[a, th.bn], [b, th.b2]].find(q => !q[0] && G.lost.some(z => z.n === q[1]));
        if (dead) { th.mem = dead[1]; th.ab = 0; th.n = `Камень памяти: ${dead[1]}`; note(th, `${dead[1]} больше не придёт. Камень остался.`); jot(`Камень на двоих стал камнем памяти: ${dead[1]}.`, th.x, th.y); }
        else if ((!a || !b) && [[a, th.by], [b, th.b]].every(q => q[0] || G.gone.some(g => g.e.id === q[1]))) { } // в походе или в отлучке: вернётся, это не уход
        else if (!a || !b) { if (!th.ab) { th.ab = 1; note(th, 'Один из двоих ушёл из рощи.'); } }
        else { const lo = Math.min(opin(a, b), opin(b, a)); if (!th.ab && lo < -10) { th.ab = 1; th.hab = 0; note(th, 'Двое поссорились. Камень зарастает мхом.'); mild('stoneoff', `${a.n} и ${b.n} поссорились и больше не ходят к своему камню.`, 'warn', th.x, th.y); } else if (th.ab && lo >= 20) { th.ab = 0; note(th, 'Двое помирились и вернулись.'); say(`${a.n} и ${b.n} снова сидят у своего камня.`, 'good', th.x, th.y); } }
      }
    }
    const old = L.things.filter(t => t.gone); if (old.length > 12) L.things = L.things.filter(t => t !== old[0]);
  };

  /* ================= Рисунок ================= */
  const el2 = (c, x, y, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const DRAW = {
    stone(c, t, s, time) { const m = t.ab ? '#6f8f52' : s === 3 ? '#eef3f6' : '#b9b3ad'; el2(c, 0, 1, 15, 5, 'rgba(40,25,45,.28)'); el2(c, 0, -4, 13, 7, '#8d8790'); el2(c, -1, -6, 11, 4.6, m); if (t.mem) { c.fillStyle = '#fbf1e4'; c.fillRect(-1, -17, 2, 9); el2(c, 0, -18 + Math.sin(time * 5) * .6, 1.8, 2.6, '#ffe08a'); } else if (t.hab && s !== 3) for (const [x, k] of [[-13, '#ff9ec2'], [12, '#ffe08a'], [9, '#fbf1e4']]) el2(c, x, 1 - Math.abs(x) % 3, 1.8, 1.8, k); },
    carv(c, t) { el2(c, 0, 1, 8, 3, 'rgba(40,25,45,.28)'); c.fillStyle = '#8a5a3c'; c.beginPath(); c.roundRect(-4, -15, 8, 16, 3); c.fill(); el2(c, 0, -19, 5.4, 5.4, '#a8734c'); c.fillStyle = '#8a5a3c'; c.beginPath(); c.moveTo(-5, -22); c.lineTo(-3, -27); c.lineTo(-1, -23); c.moveTo(5, -22); c.lineTo(3, -27); c.lineTo(1, -23); c.fill(); el2(c, -2, -19.5, 1, 1.2, '#2e1a38'); el2(c, 2, -19.5, 1, 1.2, '#2e1a38'); },
    bed(c, t, s, time) { el2(c, 0, -1, 13, 6, s === 3 ? '#e9eff2' : '#5d8f4e'); if (s === 3) return; const K = ['#ff9ec2', '#ffe08a', '#b7a4ff', '#fbf1e4', '#ff7a6b']; for (let i = 0; i < 6; i++) { const x = -9 + i * 3.7, y = -3 - (i * 5 + t.id) % 5 + Math.sin(time * 1.4 + i) * .5; c.fillStyle = '#3f6b3a'; c.fillRect(x - .5, y, 1, 4); el2(c, x, y, 2.2, 2.2, K[(i + t.id) % 5]); } },
    feed(c, t, s, time) { el2(c, 0, 1, 7, 2.6, 'rgba(40,25,45,.28)'); c.fillStyle = '#7a5238'; c.fillRect(-1.5, -20, 3, 21); c.fillRect(-9, -22, 18, 3); c.fillStyle = '#a8734c'; c.beginPath(); c.moveTo(-11, -27); c.lineTo(0, -34); c.lineTo(11, -27); c.fill(); if (Math.sin(time * .7 + t.id) > -.3) { const b = Math.sin(time * 9 + t.id) > .6 ? 1 : 0; el2(c, 4, -25 - b, 2.6, 2.2, '#f2c14e'); el2(c, 6.2, -26.2 - b, 1.3, 1.3, '#f2c14e'); } },
    cairn(c) { el2(c, 0, 1, 10, 3, 'rgba(40,25,45,.28)'); el2(c, 0, -3, 9, 4.6, '#8d8790'); el2(c, .6, -9, 6.6, 3.6, '#a49ea6'); el2(c, -.4, -14, 4.6, 2.8, '#b9b3ad'); el2(c, .2, -18, 2.8, 2, '#cfc9cf'); }
  };

  /* ================= Карточки ================= */
  const pct = (t, v) => `<div class="th"><span>${t}</span><b>${Math.round(v * 100)}%</b></div>`;
  const story = th => `<h3 class="rh">История</h3><p>${th.h.join('\n')}</p>`;
  const urgeTxt = e => { const u = lf(e).urge; return u ? `Сейчас хочет: ${WANT[u.k]}.${e.job && (e.job.k.startsWith('lf_') || u.art) ? ' Уже занят этим.' : ' Ждёт свободной минуты.'}` : ''; };
  const elfCard = e => {
    const l = lf(e), d = l.dr, H = HOB[hobOf(e)], lv = lvl(e), nx = LVN[lv], no = freeNo(e), w = fav(e), dry = l.hn && G.t - l.ht > YEAR * 2;
    const mine = [...LF().things.filter(t => t.by === e.id || t.b === e.id).map(t => [`«${t.n}»`, `${KIND[t.k].n}${t.gone ? ', не сохранилось' : ''}, год ${t.y0}`, t.gone ? 0 : t.id]), ...(G.bty ? G.bty.art.filter(a => a.by === e.id).map(a => [`«${a.t}»`, `Образ, год ${a.y}`, 0]) : []), ...(G.bty ? G.bty.songs.filter(s => s.by === e.id && !s.old).map(s => [`«${s.t}»`, `Песня, год ${s.y}`, 0]) : []), ...(G.spark ? G.spark.list.filter(q => q.id === e.id).map(q => [`«${q.n}»`, `Озарение, год ${q.y}`, 0]) : [])];
    return `<h3 class="rh">Своя жизнь</h3><div class="card flat"><h3>${d ? `Мечта: ${low(DR[d.k].t(d.p))}` : 'Мечты сейчас нет'}</h3>${d ? `<small>${DR[d.k].how(d.p)}</small>${pct('Исполнено', prog(e))}<b class="fx pl">Исполнится: настроение +8 на 3 года, ${low(WORK[w])} +1.</b>` : `<small>Новая появится через ${daysOf(Math.max(DAY, l.nd - G.t))}.</small>`}${l.old.filter(o => o.t).map(o => `<span class="m">Исполнено в году ${o.y}: ${low(o.t)}</span>`).join('')}</div>
<div class="card flat"><h3>Увлечение: ${low(H.n)}</h3><small>В свободное время ${H.v}. Ступень: ${LV[lv]}.${nx ? ` Занятий: ${l.hn} из ${nx}.` : ''}</small>${lv > 1 && !dry ? `<b class="fx pl">Настроение: +${lv - 1}.</b>` : ''}${dry ? '<b class="fx mi">Два года без своего времени: настроение −2.</b>' : ''}${l.urge ? `<span class="m">${urgeTxt(e)}</span>` : ''}<div class="row"><button data-m="life" data-a="free" data-v="${e.id}" ${no ? 'disabled' : ''}>Дать свободный месяц</button></div><small>${no ? `${no}.` : 'Месяц без работы: сразу берётся за своё.\nНастроение: +3 на 3 месяца.\nНе чаще раза в год.'}</small></div>
${mine.length || l.has.length ? `<div class="card flat"><h3>Своё</h3>${mine.map(q => `<div class="th"><span>${q[0]}<br><small>${q[1]}</small></span>${q[2] ? `<button data-m="life" data-a="see" data-v="${q[2]}">Где</button>` : ''}</div>`).join('')}${l.has.map(h => `<span class="m">Хранит подарок: ${h.n}, год ${h.y}. ${h.s ? 'От кого, не знает.' : `Подарил${G.lost.some(z => z.n === h.fn && z.f) || (byId(G.elves, h.from) || {}).f ? 'а' : ''}: ${h.fn}.`}</span>`).join('')}</div>` : ''}`;
  };
  const thingCard = th => {
    const K = KIND[th.k], a = elfOf(th), b = th.k === 'stone' && byId(G.elves, th.b), ln = th.k === 'stone' ? [th.mem ? 'Сюда приходят вспомнить.' : th.ab ? 'Заброшен: двое в ссоре или один ушёл.' : `Сидели вдвоём: ${th.v}.`, th.mem || th.ab ? '' : 'Вдвоём: мнение друг о друге +2, настроение +3 на 2 месяца.', th.hab ? 'Привычка: уже есть.' : th.mem || th.ab ? '' : 'Привычка: после 5 встреч.'] : [`Работа: ${QN[th.q]}.`, `Зритель: настроение ${sg(QV[th.q])} на месяц.`, `Смотрели: ${th.see || 0}.`, th.best ? 'Победила в споре творцов.' : '', th.re ? `Ответ на «${th.re}».` : ''];
    return [th.k === 'stone' ? th.n : `«${th.n}»`, `<p class="say">${K.d}</p><p>${[...ln.filter(Boolean), `Автор: ${th.bn}, год ${th.y0}.`].join('\n')}</p>${story(th)}<div class="row">${a ? `<button data-m="life" data-a="who" data-v="${a.id}">${a.n}</button>` : ''}${b ? `<button data-m="life" data-a="who" data-v="${b.id}">${b.n}</button>` : ''}</div>`];
  };

  MODS.life = {
    HOB, DR, t: { lf, wants, start, monthly, prog, dream, fulfil, mkThing, plantTree, judge, invite, lvl, hobOf, freeNo, place, busyN, capN, elfCard, thingCard },
    /* вождь унёс вещь павшего: друг хочет её вернуть */
    /* именное дерево эльфа ушло под песню со стройки */
    trod(i, j) { for (const th of LF().things) if (th.k === 'tree' && th.i === i && !th.gone) { th.i = j; th.x = j % N + .5; th.y = (j / N | 0) + .5; note(th, 'Ушло под песню на новое место.'); } },
    avenge(n, g) { const q = G.elves.filter(e => opinDead(e, n) && !(e.lf.dr && e.lf.dr.k === 'avenge')).sort((a, b) => b.sk.guard - a.sk.guard)[0]; if (!q) return ''; lf(q).dr = { k: 'avenge', p: { n, g }, t0: G.t }; return q.n; },
    init(g) { const L = g.life ??= {}; L.things ??= []; L.next ??= (g.t || 0) + DAY * 1.5; L.n ??= {}; L.sec ??= []; L.judge ??= null; L.jt ??= 0; L.fs ??= 0; for (const e of [...g.elves, ...(g.gone || []).map(q => q.e), ...(g.vis ? [g.vis] : [])]) MODS.life.elf(e); },
    elf(e) { const l = e.lf ??= {}; l.hob ??= ''; l.hn ??= 0; l.ht ??= 0; l.dr ??= null; l.nd ??= (G ? G.t : 0) + DAY * (2 + hsh(e.id, 4) * 10); l.old ??= []; l.has ??= []; l.urge ??= null; l.last ??= 0; l.fete ??= 0; l.fr ??= 0; return l; },
    dead(e) {
      for (const th of LF().things) { if (th.gone || th.by !== e.id) continue; if (th.k === 'tree') { th.n = `Дерево памяти: ${e.n}`; th.mem = e.n; note(th, `Хозяин пал. Дерево осталось в память.`); } else if (th.k !== 'stone') note(th, 'Автор пал. Вещь осталась.'); }
      for (const q of G.elves) if (q !== e && lf(q).has.some(h => h.from === e.id)) feel(q, `Хранит подарок: ${e.n}`, 2, 12);
    },
    month() { monthly(); },
    slow() {
      const L = LF(); if (!L) return;
      for (const e of G.elves) { const l = lf(e); if (e.hp < 45) l.hu = 1; else if (l.hu && e.hp > 85 && !e.down) { l.hu = 0; if (!ownTree(e)) adopt(e); } }
      if (G.t < L.next) return; const E = G.elves.length; L.next = G.t + DAY * 12 / (3.5 + E * .6) * (.7 + rnd() * .6); if (!calmOk()) return;
      const c = G.elves.filter(e => fit(e) && !e.ord && !e.pack && !e.wnd && !lf(e).urge && e.mood >= 25 && G.t - (e.came || 0) > DAY); if (!c.length) return;
      const e = c.find(q => lf(q).fete) || wpick(c.map(q => [q, DAY + G.t - lf(q).last])), u = wants(e); if (!u) return; if (u.k === 'party') invite(e); else lf(e).urge = u; cnt('urge');
    },
    /* порыв уступает делам важности 3, севу и уборке; не больше одного из шести разом */
    work(e, w, taken, lvl2) {
      const l = e.lf, u = l && l.urge; if (!u || lvl2 > 2 || night()) return null; if (!calmOk()) return null;
      if (u.k !== 'party' && !(l.on > G.t) && busyN() >= capN()) return null;
      if (e.pr.garden > 0 && gardenJob(e, taken, 1)) return null; return start(e);
    },
    idle(e) { if (!e.lf || !calmOk()) return null; const u = e.lf.urge; return u && (u.k === 'party' || e.lf.on > G.t || busyN() < capN()) && start(e) || leisure(e); },
    obey(e, o) {
      if (o.k !== 'lf_free') return null; if (G.t > o.u || G.foes.length) { e.ord = null; return null; }
      if (e.food < 32 && G.food >= 2) return { k: 'eat' }; if (e.rest < 18 || night() && e.rest < 68) return { k: 'sleep' }; if (e.hp < 55) return { k: 'mend' };
      const l = lf(e); if (!l.urge) { const u = wants(e); if (u && u.k === 'party') invite(e); else if (u) l.urge = u; }
      return l.urge && start(e) || leisure(e) || { k: 'lf_hob', x: homeC(e).x + Math.cos(e.id * 2.1) * 2.6, y: homeC(e).y + 2, t: 10 };
    },
    run(e, j, dt, h) { const f = RUN[j.k]; if (!f) return false; if (G.foes.length) { h.fin(); return true; } f(e, j, dt, h); return true; },
    mood(e, add) {
      const l = e.lf; if (!l) return; const lv = lvl(e), dry = l.hn && G.t - l.ht > YEAR * 2;
      if (dry) add('Давно нет времени на своё', -2); else if (lv > 1) add(`Увлечение: ${low(HOB[hobOf(e)].n)}`, lv - 1);
      if (l.dr && G.t - l.dr.t0 > YEAR * 5) add('Мечта всё не сбывается', -3);
    },
    jobn: { lf_plant: 'сажает своё дерево', lf_make: 'мастерит для себя', lf_gift: 'готовит тайный подарок', lf_stone: 'ставит камень на двоих', lf_sit: 'сидит у своего камня', lf_hob: 'занят увлечением', lf_look: 'смотрит чужую работу', lf_party: 'на маленьком празднике', lf_free: 'живёт для себя' },
    drawL(c, V) {
      const { x0, x1, y0, y1, s, time, L } = V;
      for (const t of LF().things) {
        if (t.gone || t.x < x0 - 1 || t.x > x1 + 2 || t.y < y0 - 1 || t.y > y1 + 2) continue;
        if (t.k === 'tree') { const q = G.tree[t.i]; if (q && !occ[t.i]) L.push([t.y + .4, () => { const X = t.x * T, Y = (t.y + .5) * T - 9; c.fillStyle = t.mem ? '#fbf1e4' : '#ff7a6b'; c.fillRect(X - 5, Y, 10, 3); c.beginPath(); c.moveTo(X + 3, Y + 2); c.lineTo(X + 8, Y + 9 + Math.sin(time * 2 + t.id)); c.lineTo(X + 4, Y + 9); c.fill(); }]); continue; }
        L.push([t.y + .2, () => { c.save(); c.translate(t.x * T, t.y * T + 8); DRAW[t.k](c, t, s, time); if (t.q === 3 || t.best) for (let i = 0; i < 3; i++) { const a = time * .8 + i * 2.1 + t.id; el2(c, Math.cos(a) * 13, -14 + Math.sin(a * 1.3) * 10, 1.3, 1.3, 'rgba(255,250,210,.9)'); } c.restore(); }]);
      }
    },
    ui: {
      elf: e => elfCard(e),
      tree(i, t) { const th = t.lf && LF().things.find(q => q.id === t.lf && live(q)); if (!th) return ''; const a = elfOf(th); return `<div class="card flat"><h3>${th.n}</h3><small>${KIND.tree.d}${a ? `\nХозяин: ${a.n}.` : ''}${a && !th.ad ? '\nКогда вырастет: настроение хозяина +6 на год.' : ''}</small>${a && !th.bl ? '<b class="fx mi">Станет чужим зданием: настроение хозяина −6 на год.</b><b class="fx pl">Станет домом хозяина: настроение +4 на год.</b><b class="fx mi">Погибнет: настроение хозяина −8 на год.</b>' : ''}${story(th)}</div>`; },
      hit(p) { let r = null, d = .8; for (const t of LF().things) { if (t.gone || t.k === 'tree') continue; const l = Math.hypot(t.x - p.x, t.y - .1 - p.y); if (l < d) { d = l; r = t; } } return r && !G.elves.some(e => Math.hypot(e.x - p.x, e.y - .5 - p.y) < d) ? { t: 'lf', id: r.id } : null; },
      sel(s) { if (s.t !== 'lf') return null; const th = LF().things.find(t => t.id === s.id); return th ? thingCard(th) : null; },
      act(a, v, X) {
        if (a === 'free') { const e = byId(G.elves, +v); if (!e) return; const no = freeNo(e); if (no) return no; give(e, { k: 'lf_free', u: G.t + DAY }); lf(e).fr = G.t + YEAR; feel(e, 'Свободный месяц', 3, 3); X.toast(`${e.n}: месяц для себя`, 'good'); }
        if (a === 'who') { X.sel = { t: 'elf', id: +v }; X.repaint(); }
        if (a === 'see') { const th = LF().things.find(t => t.id === +v); if (th) { X.lookAt(th.x, th.y); X.sel = th.k === 'tree' ? { t: 'tile', i: th.i } : { t: 'lf', id: th.id }; X.repaint(); } }
      }
    }
  };
}
