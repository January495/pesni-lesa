/* Песни леса: пленники, камень, шерсть и молоко.
   Пленник G.capt[]: { id, k, x, y, na имя, will 0..100, md: '' | 'break' | 'deal' | 'ransom', wk: 'stone' | 'bog' | 'haul' (работа), dl: конец договора, cg: клетка, st: '' | 'run', job, out }
   G.cages [{ id, x, y, st: 'grow' | 'done', p, sn }] 2 на 2 клетки, G.stone_n глыбы, G.rock { клетка: осталось }, G.forts укрепление,
   G.alive брать живыми до конца набега, G.bled враг уже ранен (выбор закрыт), G.wool, G.coats [{ id, e, q, s, by }] (износ в wear.js), G.cons жалость добрых 0..100, a.cr сезон последнего ухода за зверем. */
{
  const ROOM = 2, CW = 12 * UNIT, LOAD = 2, DIG = 7, PER = 4, OK = 30, COAT = 5, X = i => i % N, Y = i => i / N | 0;
  const D4 = dirs(4), D8 = dirs(8);
  const WILL = { goblin: 70, bow: 70, torch: 70, lumber: 85, xbow: 85, orc: 100 };
  const YIELD = { hare: [1, 0], deer: [2, 5], goat: [3, 6], wolf: [1, 0], bear: [1, 0], stag: [1, 0] };
  const QN = ['Кривой', 'Простой', 'Ладный', 'Дивный'], QW = [2, 3, 4, 5];
  ANIMAL.goat = { n: 'Горная коза', hp: 40, spd: 2.1, choir: 1, work: 16, lv: 0, meat: 30, d: 'Живёт у серых скал.\nШерсть: +3 за сезон.\nМолоко: около +6 за сезон.' };
  ROT.milk = .2;

  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  const glyb = n => `${n} ${pl(n, 'глыба', 'глыбы', 'глыб')}`;
  const folk = z => z.k === 'lumber' || z.k === 'xbow' ? 'lumber' : 'goblin';
  const nm = z => FOE[z.k].n;
  /* имя пленника: из номера, без общей случайности; na хранится, чтобы не сменилось */
  const NAMEC = { lumber: ['Прохор', 'Степан', 'Лука', 'Игнат', 'Савва', 'Фома', 'Ефим', 'Кузьма', 'Архип', 'Назар', 'Тихон', 'Мирон'], goblin: ['Хрящ', 'Шнырь', 'Гвоздь', 'Кривозуб', 'Чмых', 'Репей', 'Жмых', 'Сопля', 'Клык', 'Ржавый', 'Хват', 'Бородавка'] };
  const nameC = z => { if (z.n) return z.n; if (!z.na) { const l = NAMEC[folk(z)], u = G.capt.map(q => q.na); let i = 0; while (i < l.length - 1 && u.includes(l[(z.id + i) % l.length])) i++; z.na = l[(z.id + i) % l.length]; } return z.na; };
  const who = z => `${nameC(z)}, ${z.n ? 'эльф' : nm(z).toLowerCase()}`;
  const caps = () => G.capt.filter(z => !z.n);
  const cage = z => z.cg && G.cages.find(c => c.id === z.cg && c.st === 'done');
  const doneC = () => G.cages.filter(c => c.st === 'done');
  const hold = () => 2 + ROOM * doneC().length;
  const deal = z => z.md === 'deal' && z.dl > 0;
  const slave = z => !z.n && !deal(z) && z.will <= 60 && z.md === 'break';
  const works = z => !z.n && z.st !== 'run' && (deal(z) || z.md === 'break' && z.will <= OK && !(z.deep && z.will > 10));
  const stage = z => z.will > 60 ? 'Упрямый' : z.will > OK ? 'Надломленный' : z.will > 10 ? 'Покорный' : 'Пустой';
  const soft = e => hasT(e, 'pure') || hasT(e, 'kind');
  const guards = () => G.elves.filter(e => !e.down && e.pr.guard > 0 && e.hp > 35).length + G.animals.filter(a => a.tame && ANIMAL[a.k].dmg).length;
  const weak = () => caps().filter(z => !deal(z)).length > guards() * 3;
  const sI = () => Math.floor(G.t / DAY / SEASON_DAYS);
  const pile = () => ({ x: N / 2 + 2.7, y: N / 2 + .4 });
  /* пленник ходит как свой: ветви стены его придержат, но рубить её он не станет */
  const walk = (z, x, y, dt, r) => { const k = z.k; z.k = 'capt'; const q = go(z, x, y, dt, r); z.k = k; return q; };
  const slotOf = z => { const c = cage(z); if (c) { const n = caps().filter(q => q.cg === c.id).indexOf(z); return { x: c.x + (n ? 1.42 : .62), y: c.y + 1.3 }; } const n = Math.max(0, caps().filter(q => !cage(q)).indexOf(z)); return { x: N / 2 - 2.6 + n * 1.3, y: N / 2 + 2.6 }; };
  const norm = z => { z.will ??= WILL[z.k] || 80; z.md ??= ''; z.wk ??= 'stone'; z.st ??= ''; z.cg ??= 0; if (z.st !== 'run') z.sp = FOE[z.k].spd * .8; z.pc ??= 0; z.path ??= []; z.pd ??= -1; z.hd ??= 1; };
  /* раздать места: занятые остаются, свободные достаются тем, кто у Сердца */
  const settleC = () => { for (const z of caps()) { norm(z); if (z.cg && !cage(z)) z.cg = 0; } for (const c of doneC()) for (const z of caps()) if (!z.cg && caps().filter(q => q.cg === c.id).length < ROOM) z.cg = c.id; };
  const mark = () => { for (const c of G.cages) for (const i of cellsOf(c)) if (!WK[i]) WK[i] = 1; };
  const cellsOf = c => [ix(c.x, c.y), ix(c.x + 1, c.y), ix(c.x, c.y + 1), ix(c.x + 1, c.y + 1)];
  const drop = z => { G.capt = G.capt.filter(q => q !== z); for (const e of G.elves) if (e.ord && (e.ord.k === 'cwill' || e.ord.k === 'cchase') && e.ord.id === z.id) e.ord = null; };
  const hate = (f, v) => { G.hate[f] = Math.max(0, Math.min(100, G.hate[f] + v)); };

  /* ---------- Скалы ---------- */
  const badR = new Map();
  const beside = (i, near) => { let b = -1, bv = 1e9; for (const d of D4) { const c = i + d; if (c < 0 || c >= N * N || Math.abs(X(c) - X(i)) > 1 || !pass(X(c), Y(c)) || G.gr[c] === 2) continue; const v = near ? Math.hypot(X(c) - near.x, Y(c) - near.y) : 0; if (v < bv) { bv = v; b = c; } } return b; };
  const rockFor = u => { let b = -1, bv = 1e9; for (let i = 0; i < N * N; i++) { if (G.gr[i] !== 4 || badR.get(i) > G.t) continue; const v = Math.hypot(X(i) - N / 2, Y(i) - N / 2) + Math.hypot(X(i) - u.x, Y(i) - u.y) * .4; if (v < bv && beside(i) >= 0) { bv = v; b = i; } } return b; };
  const left = i => G.rock[i] ?? PER;
  const rocksLeft = () => { let n = 0; for (let i = 0; i < N * N; i++) if (G.gr[i] === 4) n += left(i); return n; };
  const dig = i => { const n = left(i) - 1; G.st.dug = (G.st.dug || 0) + 1; if (n > 0) { G.rock[i] = n; return; } delete G.rock[i]; G.gr[i] = 0; FX.push({ k: 'puff', x: X(i) + .5, y: Y(i) + .5 }); MODS.room.rock(i); reocc(); if (typeof gKey !== 'undefined') gKey = ''; };
  /* общий труд эльфа и пленника у скалы: идти, ломать, нести. mv(x, y, r) ведёт; вернёт 'done', 'fail' или '' */
  const quarry = (u, j, dt, rate, mv) => {
    j.t = (j.t || 0) + dt; if (j.t > 110) { if (!j.ph) badR.set(j.i, G.t + DAY); return 'fail'; }
    if (!j.ph) { if (G.gr[j.i] !== 4) return 'fail'; const s = beside(j.i, u); if (s < 0) return 'fail'; if (!mv(X(s) + .5, Y(s) + .6, .35)) return ''; if (Math.hypot(u.x - X(j.i) - .5, u.y - Y(j.i) - .5) > 2) { badR.set(j.i, G.t + DAY * 2); return 'fail'; } j.ph = 1; j.p = 0; }
    if (j.ph === 1) {
      u.mv = 0; u.fl = X(j.i) + .5 < u.x ? 1 : 0; if (G.gr[j.i] !== 4) { if (!u.stn) return 'fail'; j.ph = 2; j.t = 0; return ''; }
      j.p += dt * rate; j.h = (j.h || 0) - dt; if (j.h <= 0) { j.h = 1.3; u.sw = .25; FX.push({ k: 'spark', x: X(j.i) + .5, y: Y(j.i) + .3 }); }
      if (j.p >= DIG) { j.p = 0; dig(j.i); u.stn = (u.stn || 0) + 1; if (u.stn >= (u.sk ? LOAD : LOAD + 1)) { j.ph = 2; j.t = 0; } } return '';
    }
    const p = pile(); if (!mv(p.x, p.y, 1.1)) return ''; const n = u.stn || 0; u.stn = 0; if (!n) return 'fail'; G.stone_n += n; FX.push({ k: 'txt', x: u.x, y: u.y - .6, t: '+' + glyb(n), c: '#e3dcec' }); return 'done';
  };

  /* ---------- Укрепление ---------- */
  const segW = id => { const g = MODS.defense.api.seg(id); return g ? g.all.filter(q => q[1].st === 'done' && !q[1].br) : []; };
  const costB = b => b.k === 'heart' ? 40 : 2 + 4 * cells(b.k, b.x, b.y).length;
  const fortOf = (t, ref) => G.forts.find(f => f.t === t && f.ref === ref);
  const target = f => f.t === 'bld' ? G.blds.find(b => b.id === f.ref && b.st === 'done') : f.t === 'cage' ? G.cages.find(c => c.id === f.ref && c.st === 'done') : segW(f.ref).find(q => !q[1].sn);
  const needF = f => f.t === 'wall' ? segW(f.ref).filter(q => !q[1].sn).length * 3 : f.need - f.got;
  const demand = () => G.forts.reduce((s, f) => s + needF(f), 0) + MODS.street.stone();
  const fort = (t, ref) => {
    if (fortOf(t, ref)) { G.forts = G.forts.filter(f => !(f.t === t && f.ref === ref)); return 'off'; }
    const f = { id: G.nid++, t, ref, need: 0, got: 0 }, q = target(f); if (!q) return 'Здесь нечего укреплять камнем'; f.need = t === 'bld' ? costB(q) : t === 'cage' ? 6 : 0; G.forts.push(f); return '';
  };
  const laid = f => {
    G.forts = G.forts.filter(q => q !== f); G.st.fort = (G.st.fort || 0) + 1; const q = f.t !== 'wall' && target(f);
    if (f.t === 'bld' && q) { const add = Math.round(bInfo(q).hp * .5); q.sn = G.t; q.mh = (q.mh || bInfo(q).hp) + add; q.hp += add; const c = ctr(q); say(`${bInfo(q).n}: укреплено камнем. Прочность: +50%.`, 'good', c.x, c.y); }
    else if (f.t === 'cage' && q) { q.sn = G.t; say('Клетка укреплена камнем. Побег из неё: −60%.', 'good', q.x + 1, q.y + 1); }
    else if (f.t === 'wall') say('Стена обложена камнем. Прочность ствола: +75 сейчас и +75 через 2 года.', 'good');
  };
  const lay = f => { // одна ходка: до трёх глыб
    const q = target(f), n = Math.min(3, needF(f)); if (!q || G.stone_n < n) return 0; G.stone_n -= n;
    if (f.t === 'wall') { const [i, w] = q; w.sn = G.t; w.sg = w.gate ? 1 : 0; w.s2 = 0; w.mh += 75; w.hp += 75; WH[i] = w.hp; } else f.got += n;
    if (needF(f) <= 0) laid(f); return n;
  };
  const spotF = f => { const q = target(f); if (!q) return null; if (f.t === 'bld') { const c = ctr(q), h = q.k === 'heart' ? 2 : maskOf(q).length; return { x: c.x, y: c.y, r: h / 2 + 1.2 }; } if (f.t === 'cage') return { x: q.x + 1, y: q.y + 1, r: 1.7 }; const i = q[0]; let b = null, bv = 1e9; for (const d of D8) { const c = i + d, x = X(c), y = Y(c); if (Math.abs(x - X(i)) > 1 || !pass(x, y) || G.gr[c] === 2) continue; const v = Math.hypot(x - N / 2, y - N / 2); if (v < bv) { bv = v; b = { x: x + .5, y: y + .5, r: .7 }; } } return b; };
  const onF = (f, u) => [...G.elves, ...G.capt].filter(q => q !== u && q.job && (q.job.k === 'cfort' || q.job.k === 'fort') && q.job.f === f.id).length;
  const fortFor = u => G.forts.find(f => !(f.no > G.t) && target(f) && needF(f) > 0 && G.stone_n >= Math.min(3, needF(f)) && onF(f, u) < 2);
  const layRun = (u, j, dt, rate, mv) => {
    const f = G.forts.find(q => q.id === j.f); j.t = (j.t || 0) + dt; if (!f || !target(f)) return 'fail'; if (j.t > 70) { f.no = G.t + DAY; return 'fail'; }
    if (!j.ph) { const p = pile(); if (!mv(p.x, p.y, 1.1)) return ''; if (G.stone_n < Math.min(3, needF(f))) return 'fail'; j.ph = 1; j.c = 1; return ''; }
    const s = spotF(f); if (!s) { f.no = G.t + DAY; return 'fail'; } if (!mv(s.x, s.y, s.r)) return ''; if (Math.hypot(u.x - s.x, u.y - s.y) > s.r + 2) { f.no = G.t + DAY; return 'fail'; }
    u.mv = 0; j.c = 0; j.p = (j.p || 0) + dt * rate; if (j.p < 5) return ''; return lay(f) ? 'done' : 'fail';
  };

  /* ---------- Работа пленника: своя, а если её нет, любая другая ---------- */
  const WKN = { stone: 'Камень', bog: 'Руда', haul: 'Урожай' }, bogs = () => G.bog || [], bogM = () => MODS.craft.t.BOGMO(month());
  /* сам берёт только то, что не ранит болото; остальное решает игрок на карточке кочки */
  const bogFor = z => { if (!bogM()) return null; const near = l => l.filter(b => !(b.no > G.t) && ![...G.elves, ...G.capt].some(q => q !== z && q.job && (q.job.k === 'bogdig' || q.job.k === 'bog') && q.job.i === b.i)).sort((a, b) => Math.hypot(X(a.i) - z.x, Y(a.i) - z.y) - Math.hypot(X(b.i) - z.x, Y(b.i) - z.y))[0]; return near(bogs().filter(b => b.st === 1)) || (bogs().filter(q => q.sodded || q.st === 1 && q.sod).length < 3 ? near(bogs().filter(b => !b.st)) : null); };
  const JOBC = {
    stone: z => { const f = fortFor(z); if (f) return { k: 'fort', f: f.id }; if (G.stone_n >= 80 + demand()) return null; const i = rockFor(z); return i >= 0 ? { k: 'mine', i } : null; },
    bog: z => { const b = bogFor(z); return b && { k: 'bog', i: b.i }; },
    haul: z => MODS.haul.capt(z)
  };
  const pickC = z => { if (z.stn) return { k: 'mine', ph: 2, i: 0 }; for (const k of [z.wk ??= 'stone', 'stone', 'haul', 'bog']) { const j = JOBC[k](z); if (j) return j; } if (z.wk === 'stone' && G.stone_n < 80 && !G.noRock && rockFor(z) < 0) { G.noRock = 1; say('Скалы кончились. Дайте пленникам другую работу: руду или урожай.', 'warn'); } return null; };
  /* почему выбранной работы сейчас нет */
  const noC = k => k === 'stone' ? G.stone_n >= 80 + demand() ? 'Камня уже 80, больше не нужно' : rocksLeft() ? '' : 'Скалы кончились' : k === 'haul' ? MODS.haul.shelves() ? '' : 'Носить некуда: нужны полки для еды' : !bogs().length ? 'Болота поблизости нет' : !bogM() ? 'Копают с 4-го по 7-й месяц' : bogs().some(b => b.st === 1) || bogs().some(b => !b.st) && bogs().filter(q => q.sodded).length < 3 ? '' : bogs().some(b => !b.st) ? 'Ещё одна кочка, и у болота будет рана. Решите сами на карточке кочки' : 'Все кочки выкопаны';
  const digBog = (z, j, dt, rate, mv) => {
    const b = bogs().find(q => q.i === j.i); j.t = (j.t || 0) + dt; if (!b || b.st > 1 || !bogM()) return 'fail'; const x = X(j.i) + .5, y = Y(j.i) + .5;
    if (!j.ph) { if (j.t > 60) { b.no = G.t + DAY; return 'fail'; } if (!mv(x, y - .4, .6)) return ''; if (Math.hypot(z.x - x, z.y - y) > 1.8) { b.no = G.t + DAY; return 'fail'; } j.ph = 1; if (!b.st) { b.st = 1; b.sod = 1; b.p = 0; } }
    z.mv = 0; b.p = (b.p || 0) + dt * rate * .7; j.h = (j.h || 0) - dt; if (j.h <= 0) { j.h = 1.3; z.sw = .25; } if (b.p < MODS.craft.t.bogLeft(b)) return ''; MODS.craft.t.dugUp(b); return 'done';
  };
  const hauled = (z, j, dt, mv) => { let r = ''; MODS.haul.run(z, j, dt, { go: mv, fin() { r = j.n ? 'done' : 'fail'; } }); return r; };
  /* ---------- Брать живыми ---------- */
  const freeC = () => ROOM * doneC().length - caps().length, alive = () => !!G.alive && freeC() > 0 && !MODS.years.no('hands');
  /* решают до первой крови: после раны выбор закрыт до конца набега */
  const aliveLock = () => G.foes.length && G.bled ? 'Враг уже ранен. Менять можно после набега' : '';
  const aliveNo = () => aliveLock() || MODS.years.no('hands') || (!doneC().length ? 'Нужна корневая клетка' : freeC() <= 0 ? 'Клетки заняты: нужна свободная' : '');
  const setAlive = v => { const lock = aliveLock(); if (lock) return lock; if (!v) { G.alive = 0; return ''; } const no = aliveNo(); if (no) return no; G.alive = 1; return ''; };

  /* ---------- Побег, бунт, свобода ---------- */
  const pEsc = z => { const c = cage(z); let p = deal(z) ? .01 : z.will <= 10 ? 0 : z.will <= OK ? .01 : .03; if (!c) { p = p * 2.2; if (caps().filter(q => !cage(q)).indexOf(z) >= 2) p = .2; } else if (c.sn) p *= .4; return Math.min(.5, p * (weak() ? 2 : 1)); };
  const escape = z => {
    norm(z); const p = edge(); Object.assign(z, { st: 'run', job: null, stn: 0, ex: p.x, ey: p.y, rt: -1 - rnd() * 7, hd: 0, pd: -1, path: [], sp: Math.min(1.95, FOE[z.k].spd * 1.25) });
    G.st.esc = (G.st.esc || 0) + 1;
  };
  const spotted = z => { // хватились не сразу
    say(`${nm(z)} сбежал! ${guards() ? 'Дозорные идут следом.' : 'Дозора нет, догнать некому.'}`, 'alert', z.x, z.y);
    G.elves.filter(e => fit(e) && e.pr.guard > 0 && !e.ord && !e.zz).sort((a, b) => hyp(a, z) - hyp(b, z)).slice(0, 2).forEach(e => { e.job = { k: 'cchase', id: z.id }; e.pd = -1; });
  };
  const runaway = (z, dt) => {
    const was = z.rt; z.rt += dt; if (was <= 0 && z.rt > 0) spotted(z); if (walk(z, z.ex, z.ey, dt, 1.3) || z.rt > 80) { drop(z); hate(folk(z), 5); say(`${nm(z)} добрался до дома. ${folk(z) === 'lumber' ? 'Злость людей' : 'Злость гоблинов'}: +5.`, 'bad', z.x, z.y); }
  };
  const caught = (z, e) => { Object.assign(z, { st: '', pd: -1, path: [], sp: FOE[z.k].spd * .8 }); z.will = Math.min(100, z.will + 5); z.calm = G.t + 4 * DAY; for (const q of G.elves) if (q.job && q.job.k === 'cchase' && q.job.id === z.id) q.job = null; if (e.ord && e.ord.k === 'cchase') e.ord = null; say(`${e.n} ${gv(e, 'догнал', 'догнала')} беглеца. ${nm(z)} снова в плену.`, 'good', z.x, z.y); };
  /* бунтовщик становится обычным врагом: бой и уход дальше ведёт сам движок */
  const riot = l => {
    if (!l.length) return; const raid = G.foes.length && G.raid0; if (!G.foes.length) { G.raid0 = 0; G.cut = G.stolen = 0; G.cutMax = 2; G.pot = Math.min(20, G.food * .1); }
    for (const z of l) { drop(z); const p = edge(), k = { xbow: 'lumber', bow: 'goblin', torch: 'goblin' }[z.k] || z.k; G.foes.push({ id: G.nid++, k, x: z.x, y: z.y, sp: FOE[k].spd, hp: FOE[k].hp * .7, cd: 1, got: 0, fac: folk(z), ex: p.x, ey: p.y, reb: 1 }); if (raid) G.raid0++; }
    G.st.riot = (G.st.riot || 0) + 1; say(l.length > 1 ? `Бунт: ${l.length} ${pl(l.length, 'пленник', 'пленника', 'пленников')} напали на рощу. Теперь это враги.` : `${nm(l[0])} взбунтовался и теперь враг.${raid ? ' Он услышал своих.' : ''}`, 'raid', l[0].x, l[0].y);
  };
  const freed = z => { for (const e of G.elves) soft(e) ? feel(e, 'Пленника отпустили', 5, 4) : hasT(e, 'cruel') && feel(e, 'Пленника отпустили даром', -3, 2); if (z && slave(z)) G.cons = Math.max(0, G.cons - 12); };
  const broke = (z, e) => {
    z.bk = 1; say(`${nm(z)} больше не спорит. ${z.md === 'break' ? 'Теперь он будет работать.' : ''}`, 'good', z.x, z.y); if (hasT(e, 'cruel') || soft(e)) feel(e, 'Пришлось ломать чужую волю', soft(e) ? -8 : 2, 3); G.cons = Math.min(100, G.cons + 5);
    for (const q of G.elves) if (q !== e) { if (soft(q)) { feel(q, 'В роще сломали чужую волю', -4, 3); grudge(q, e.id, 6, gv(e, 'сломал чужую волю', 'сломала чужую волю')); } else if (hasT(q, 'cruel')) feel(q, 'Пленника поставили на место', 3, 2); }
  };
  /* кто споёт: лучший голос для этого дела, добрых не посылаем */
  const singer = z => G.elves.filter(e => !deaf(e) && (z.md === 'deal' || !soft(e))).sort((a, b) => Math.max(b.sk.beast, b.sk.study) - Math.max(a.sk.beast, a.sk.study))[0];
  const floor = z => z.deep ? 0 : 15;
  const wantsSong = z => !z.n && z.st !== 'run' && !works2(z) && (z.md === 'break' ? z.will > (z.bk ? z.deep ? 1 : OK - 4 : floor(z)) : z.md === 'deal' && !z.dl);
  const works2 = z => !!z.job; // уже у скалы: песня подождёт
  const setMode = (z, m) => { if (deal(z) && m !== 'deal') { G.fame = Math.max(0, G.fame - 5); hate(folk(z), 8); z.dl = 0; for (const e of G.elves) if (soft(e)) feel(e, 'Мы обманули пленника', -5, 6); } z.md = m; z.dp = 0; z.job = null; if (m === 'ransom') z.rt2 = G.t + DAY * (2 + rnd()); };

  /* ---------- Пленник каждый шаг ---------- */
  const capStep = (z, dt) => {
    if (z.will == null) { norm(z); settleC(); z.nw = 1; say(`${nm(z)} в плену и ждёт решения: экран «Сажать», карточка «Пленники и стадо».`, 'warn', z.x, z.y); }
    z.pc -= dt; z.mv = 0; if (z.sw > 0) z.sw -= dt; if (z.st === 'run') return runaway(z, dt); if (z.hold > 0) { z.hold -= dt; return; }
    if (works(z) && !z.lazy && !(z.hurt > G.t) && !night() && !G.foes.length && !(z.hg > 1)) {
      const rate = deal(z) ? .6 : z.will <= 10 ? .7 : .85, mv = (x, y, r) => walk(z, x, y, dt, r);
      if (!z.job && !(z.nx > G.t)) { z.job = pickC(z); if (!z.job) z.nx = G.t + 6; }
      if (z.job) { z.hd = 0; const r = z.job.k === 'fort' ? layRun(z, z.job, dt, rate, mv) : z.job.k === 'bog' ? digBog(z, z.job, dt, rate, mv) : z.job.k === 'haul' ? hauled(z, z.job, dt, mv) : quarry(z, z.job, dt, rate, mv); if (r) { z.job = null; z.pd = -1; if (r === 'fail') z.nx = G.t + 3; else G.st.slave = (G.st.slave || 0) + 1; } return; }
    } else if (z.job && !(z.stn && z.job.ph === 2)) z.job = null;
    const s = slotOf(z), d = Math.hypot(z.x - s.x, z.y - s.y); if (d > .3) { z.hd = 0; if (walk(z, s.x, s.y, dt, .25) && d > .3) { if (d < 3 || (z.hw = (z.hw || 0) + dt) > 8) { z.x = s.x; z.y = s.y; z.hw = 0; } } } else { z.hw = 0; z.fl = 0; z.hd = cage(z) ? 0 : 1; }
  };

  /* ---------- Стадо и одежда ---------- */
  const ripe = a => a.tame && YIELD[a.k] && season() < 3 && !(a.cr >= sI());
  const coatOf = e => G.coats.find(c => c.e === e.id);
  const shear = (a, e) => {
    a.cr = sI(); const [w, m] = YIELD[a.k], k = (.85 + e.sk.beast * .025) * (a.k === 'hare' || m === 0 ? 1 : 1), dry = G.bad && G.bad.on === 'drought' ? .6 : 1, mk = Math.round(m * k * dry), wo = w * k; G.wool += wo; if (mk) addFood('milk', mk);
    G.st.wool = (G.st.wool || 0) + wo; G.st.milk = (G.st.milk || 0) + mk; FX.push({ k: 'txt', x: a.x, y: a.y - .9, t: mk ? `+${mk} молока, шерсть` : 'Шерсть', c: '#fff6e0' }); FX.push({ k: 'heart', x: a.x, y: a.y }); feel(e, 'Зверь поделился сам', 2, 1);
    if (!G.st.wo1) { G.st.wo1 = 1; say(`${ANIMAL[a.k].n}: ${mk ? 'первые молоко и шерсть' : 'первая шерсть'} для рощи. Так будет каждый сезон, кроме зимы.`, 'good', a.x, a.y); }
  };
  const dress = c => MODS.wear.dress(c);
  const bare = () => { const n = G.coats.filter(c => !c.e && !c.sale).length; return G.elves.filter(e => !coatOf(e)).length - n; };
  const sewn = (e, up) => { G.wool -= COAT; const s = e.sk.craft * .7 + e.sk.beast * .2 + rnd() * 4, q = Math.min(3, (s > 13 ? 3 : s > 8 ? 2 : s > 4 ? 1 : 0) + (up ? 1 : 0)), c = { id: G.nid++, e: 0, q, s: 100, by: e.n }; if (MODS.shop.forSale('cloak')) c.sale = 1; G.coats.push(c); G.st.coat = (G.st.coat || 0) + 1; dress(c); if (!up) MODS.shop.less('cloak'); const o = byId(G.elves, c.e); say(`${QN[q]} шерстяной плащ сшит${o ? `. Носит: ${o.n}` : ', он лежит впрок'}. Настроение зимой: +${QW[q]}.`, q > 1 ? 'good' : '', e.x, e.y); };
  const goats = () => {
    const w = G.animals.filter(a => a.k === 'goat' && !a.tame).length, t = G.animals.filter(a => a.k === 'goat' && a.tame).length; if (w > 1 || t + w >= Math.max(1, Math.ceil(G.elves.length / 3))) return;
    const l = []; for (let i = 0; i < N * N; i++) if (G.gr[i] === 4 && beside(i) >= 0) l.push(i); if (!l.length) return;
    for (let q = 0; q < 8; q++) { const s = beside(pick(l)), p = find(X(s), Y(s), N / 2, N / 2 + 2); if (!p.length || p[p.length - 1] !== ix(N / 2, N / 2 + 2)) continue; mkAnimal('goat', X(s) + .5, Y(s) + .5); if (!G.st.goat) { G.st.goat = 1; say('У скал видели горную козу. Приручённая даст молоко и шерсть.', '', X(s) + .5, Y(s) + .5); } return; }
  };

  /* ---------- Дела эльфов ---------- */
  const MINE = { cage: 1, cwill: 1, cmine: 1, cfort: 1, cchase: 1, ccare: 1, csew: 1 };
  const busyOn = (e, k, f) => G.elves.filter(q => q !== e && q.job && q.job.k === k && (!f || f(q.job))).length;
  const near = (e, l) => l.reduce((b, q) => !b || hyp(q, e) < hyp(b, e) ? q : b, null);
  const willW = e => e.sk.study > e.sk.beast ? 'study' : 'beast';

  MODS.captive = {
    max: () => 4 + ROOM * doneC().length,
    /* есть пустая клетка: дозор старается брать живьём */
    chance: () => alive() ? .45 : doneC().length && caps().length < hold() ? .3 : .16,
    /* берут живыми: бьют слабее, пока есть свободная клетка */
    hit: () => alive() ? .8 : 1, raided() { G.alive = G.bled = 0; }, alive, aliveNo, aliveLock, who, setAlive,
    api: { noC, pickC, freeC, fort, fortOf, setMode, escape, riot, pEsc, works, stage, demand, costB, rocksLeft, place: (x, y) => { G.cages.push({ id: G.nid++, x, y, st: 'grow', p: 0, sn: 0 }); reocc(); }, badAt: (x, y) => badAt(x, y), coatOf, shear, sewn, bare, COAT, QN, goats, hold, singer, lay, dig },
    init(g) { g.cages ??= []; g.stone_n ??= 0; g.rock ??= {}; g.forts ??= []; g.wool ??= 0; g.coats ??= []; g.cons ??= 0; g.elst ??= 1; g.alive ??= 0; g.bled ??= 0; badR.clear(); },
    loaded() { for (const z of caps()) norm(z); settleC(); if (typeof gKey !== 'undefined') gKey = ''; },
    sync() { if (G.cages) mark(); },
    freed,
    step(dt) { for (const z of G.capt.slice()) if (!z.n) capStep(z, dt); },
    slow(dt) {
      if (G.bled && !G.foes.length) G.bled = 0; if (G.cages.length) mark(); for (const e of G.elves) if (e.sw > 0 && !(e.job && e.job.k === 'cmine')) e.sw = 0; const l = caps(); if (l.length) settleC();
      for (const z of l) {
        if (z.st === 'run') continue;
        if (z.md === 'break' && !z.job && !(z.hold > 0) && z.will < 95) z.will = Math.min(95, z.will + dt * 3 / DAY); else if (z.job && !deal(z) && z.will > 12) z.will -= dt * 3 / DAY;
        if (deal(z) && G.t > z.dl) { drop(z); hate(folk(z), -6); G.fame = Math.min(100, G.fame + 1); const f = takeFood(8); freed(z); say(`Договор выполнен, ${nm(z)} ушёл домой. Еда: −${Math.round(f)}.`, 'good', z.x, z.y); continue; }
        if (z.md === 'ransom' && G.t > z.rt2 && !G.foes.length) {
          if (rnd() < .8 - G.hate[folk(z)] / 300) { const n = z.k === 'orc' ? 34 : folk(z) === 'lumber' ? 28 : 18; drop(z); addFood('wild', n); hate(folk(z), -4); say(`${nm(z)} ушёл к своим за выкуп. Еда: +${n}.`, 'good', z.x, z.y); for (const e of G.elves) if (soft(e)) feel(e, 'Пленника вернули домой', 2, 2); }
          else { z.md = ''; say(`${nm(z)}: выкуп не принесли. Решите заново, что с ним делать.`, 'warn', z.x, z.y); }
        }
      }
      if (l.length && G.foes.length && G.raid0) { if (G.rebN !== G.raidN) { G.rebN = G.raidN; for (const z of l) if (z.st !== 'run' && !deal(z) && folk(z) === G.who) z.will = Math.min(100, z.will + 10); const r = caps().filter(z => z.st !== 'run' && !deal(z) && z.will > 10 && rnd() < (weak() ? .25 : .06) * (cage(z) ? cage(z).sn ? .5 : 1 : 1.5)); if (r.length) riot(r); } }
      for (const k in G.wall) { const w = G.wall[k]; if (!w.sn) continue; if (w.st !== 'done' || (w.gate ? 1 : 0) !== w.sg) w.sn = w.s2 = 0; else if (!w.s2 && G.t - w.sn > 24 * DAY) { w.s2 = 1; w.mh += 75; w.hp += 75; WH[k] = w.hp; } }
      G.forts = G.forts.filter(f => f.t === 'wall' ? segW(f.ref).some(q => !q[1].sn) : target(f));
    },
    month(m) {
      const l = caps(), sl = l.filter(slave), em = sl.filter(z => z.will <= 10); G.cons = Math.max(0, Math.min(100, G.cons + sl.length * 1.5 + em.length * 3 - 2)); if (em.length) G.taint = Math.min(100, G.taint + .4 * em.length);
      const br = sl.filter(z => z.will > 10 && z.st !== 'run'); if (br.length && !G.foes.length && rnd() < (weak() ? .12 : .015) * Math.sqrt(br.length)) riot(br.slice(0, 1 + ri(br.length)));
      else if (!G.foes.length && G.t - (G.escT || -1e9) > DAY * .5) for (const z of caps()) if (z.st !== 'run' && z.will != null && !(z.calm > G.t) && rnd() < pEsc(z)) { G.escT = G.t; escape(z); break; }
      if (G.cons > 30 && caps().length) { const e = G.elves.find(q => soft(q) && !q.down && q.mood < 45), z = e && caps().find(q => slave(q) && q.st !== 'run'); if (z && rnd() < .05) { drop(z); hate(folk(z), -5); G.cons = Math.max(0, G.cons - 15); for (const q of G.elves) if (hasT(q, 'cruel')) grudge(q, e.id, 10, gv(e, 'открыл чужую клетку', 'открыла чужую клетку')); say(`${e.n} ${gv(e, 'открыл', 'открыла')} клетку ночью. ${nm(z)} сбежал.`, 'warn', z.x, z.y); } }
      if (m === 3 || m === 6 || m === 9) goats();
      if (cold() && m !== 1) { for (const a of G.animals.slice()) if (a.tame && a.k === 'goat' && takeFood(1) < .9 && rnd() < .4) { a.tame = 0; a.p = 0; say('Горная коза ушла: кормить нечем.', 'bad', a.x, a.y); think('Отпустили голодного друга', -3, 2); } }
      if (cold()) for (const e of G.elves) if (!e.home && !e.down && coatOf(e)) e.hp = Math.min(100, e.hp + 8);
    },
    mood(e, add) {
      const c = coatOf(e); if (c) { const w = MODS.wear.warm(c), k = MODS.wear.cool(c); if (season() === 3) { if (w) add('Шерстяной плащ греет', w); } else if (k) add('Хороший плащ', k); }
      const n = G.capt.length ? caps().filter(slave).length : 0; if (hasT(e, 'cruel')) { if (n) add('Пленники работают за нас', 3); return; } if (soft(e)) { if (n) add('Клетки в роще', -Math.min(8, 2 + 2 * n)); return; }
      if (hasT(e, 'proud') && n) add('Чёрную работу делают пленники', 2);
    },
    work(e, w) {
      if (G.foes.length) return null; const run1 = G.capt.length && caps().filter(z => z.st === 'run' && z.rt > 0);
      if (w === 'guard' && run1 && run1.length) { const z = near(e, run1); if (busyOn(e, 'cchase', j => j.id === z.id) < 3) return { k: 'cchase', id: z.id }; }
      if (w === 'sing') { const c = G.cages.find(c => c.st === 'grow' && !(c.no > G.t) && busyOn(e, 'cage', j => j.id === c.id) < 2); if (c) return { k: 'cage', id: c.id }; }
      if (w === 'beast') { const l = G.animals.filter(a => ripe(a) && !busyOn(e, 'ccare', j => j.id === a.id)); if (l.length) return { k: 'ccare', id: near(e, l).id }; }
      if ((w === 'beast' || w === 'study') && G.capt.length) { const l = caps().filter(z => wantsSong(z) && !(z.md === 'break' && soft(e)) && !busyOn(e, 'cwill', j => j.id === z.id)); if (l.length) return { k: 'cwill', id: near(e, l).id, w }; }
      if (w === 'craft') {
        if (e.stn) return { k: 'cmine', ph: 2, i: 0 };
        if (e.mood > 35 && G.elst) { const f = fortFor(e); if (f) return { k: 'cfort', f: f.id }; if (demand() > G.stone_n && busyOn(e, 'cmine') < 2) { const i = rockFor(e); if (i >= 0) return { k: 'cmine', i }; } }
        if (G.wool >= COAT && bare() > 0 && !busyOn(e, 'csew') && !G.blds.some(b => b.as && b.as.loom && b.st === 'done')) return { k: 'csew' };
      }
      return null;
    },
    command(e, t) {
      if (t.t === 'rock' || t.i != null && G.gr[t.i] === 4 && !G.tree[t.i]) { if (beside(t.i) < 0) return 'К этой скале не подойти'; badR.delete(t.i); give(e, { k: 'cmine', i: t.i, n: 3 }); return 'ok'; }
      if (t.t === 'cage') { const c = G.cages.find(q => q.id === t.id); if (!c) return null; if (c.st === 'grow') { c.no = 0; give(e, { k: 'cage', id: c.id }); return 'ok'; } const f = fortOf('cage', c.id); if (f && G.stone_n >= 1) { give(e, { k: 'cfort', f: f.id }); return 'ok'; } const z = caps().find(q => q.cg === c.id); if (!z) return 'В клетке никого нет'; return MODS.captive.command(e, { t: 'capt', id: z.id }); }
      if (t.t === 'capt') { const z = byId(G.capt, t.id); if (!z || z.n) return null; if (z.st === 'run') { give(e, { k: 'cchase', id: z.id }); return 'ok'; } if (!z.md) return 'Сначала решите, что делать с пленником'; if (z.md === 'ransom') return 'Он ждёт выкупа, петь не нужно'; if (deal(z)) return 'Договор уже заключён'; if (z.md === 'break' && z.will <= floor(z) + 1) return 'Воля уже сломлена, петь не нужно'; if (soft(e) && z.md === 'break') feel(e, 'Меня заставили петь пленнику', -5, 3); z.job = null; give(e, { k: 'cwill', id: z.id }); return 'ok'; }
      if (t.t === 'animal') { const a = byId(G.animals, t.id); if (a && a.tame && YIELD[a.k]) { if (!ripe(a)) return season() === 3 ? 'Зимой шерсть и молоко не берут' : 'В этом сезоне шерсть уже взяли'; give(e, { k: 'ccare', id: a.id }); return 'ok'; } }
      if (t.t === 'bld') { const f = fortOf('bld', t.id); if (f && fortFor(e) && G.stone_n >= Math.min(3, needF(f))) { f.no = 0; give(e, { k: 'cfort', f: f.id }); return 'ok'; } }
      return null;
    },
    obey(e, o) {
      if (!MINE[o.k]) return null;
      if (o.k === 'cmine') { if (e.stn) return { k: 'cmine', ph: 2, i: 0 }; if (!(o.n > 0)) return null; let i = o.i; if (i == null || G.gr[i] !== 4 || badR.get(i) > G.t) i = rockFor(e); if (i < 0) return null; o.n--; return { k: 'cmine', i }; }
      if (o.k === 'cage') return G.cages.some(c => c.id === o.id && c.st === 'grow' && !(c.no > G.t)) ? { k: 'cage', id: o.id } : null;
      if (o.k === 'cwill') { const z = byId(G.capt, o.id); return z && z.st !== 'run' && (z.md === 'deal' && !z.dl || z.md === 'break' && z.will > floor(z) + 1) ? { k: 'cwill', id: o.id, w: willW(e) } : null; }
      if (o.k === 'cchase') { const z = byId(G.capt, o.id); return z && z.st === 'run' ? { k: 'cchase', id: o.id } : null; }
      if (o.k === 'ccare') { const a = byId(G.animals, o.id); return a && ripe(a) ? { k: 'ccare', id: o.id } : null; }
      if (o.k === 'cfort') { const f = G.forts.find(q => q.id === o.f); return f && !(f.no > G.t) && target(f) && G.stone_n >= Math.min(3, needF(f)) ? { k: 'cfort', f: o.f } : null; }
      if (o.k === 'csew') return G.wool >= COAT ? (e.ord = null, { k: 'csew' }) : null; return null;
    },
    run(e, j, dt, a) {
      if (!MINE[j.k]) return false; const mv = (x, y, r) => go(e, x, y, dt, r); if (e.sw > 0) e.sw -= dt; j.T = (j.T || 0) + dt;
      if (j.k === 'cmine') {
        const r = quarry(e, j, dt, spd(e, 'craft') * .8 * (season() === 3 ? 1.6 : 1), mv); if (j.ph === 1) learnSk(e, 'craft', dt * .5);
        if (r) { if (r === 'done') { const g = hasT(e, 'gloomy'), p = hasT(e, 'proud') || e.ag > 1; feel(e, g ? 'Камень хоть не болтает' : 'Это работа для гномов', g ? -1 : p ? -7 : -4, 1); } a.fin(); } return true;
      }
      if (j.k === 'cfort') { const r = layRun(e, j, dt, spd(e, 'craft'), mv); if (j.ph) learnSk(e, 'craft', dt * .3); if (r) { if (r === 'done') feel(e, hasT(e, 'gloomy') ? 'Камень хоть не болтает' : 'Пришлось таскать камень', hasT(e, 'gloomy') ? -1 : -2, 1); a.fin(); } return true; }
      if (j.k === 'cage') {
        const c = G.cages.find(q => q.id === j.id); if (!c || c.st !== 'grow') { a.fin(); return true; } if (j.T > 60) { a.fin(); return true; }
        const s = busyOn(e, 'cage', q => q.id === c.id) && e.id % 2 ? 2.7 : -.7; if (!j.at && !mv(c.x + s, c.y + 1.2, .5)) return true; if (Math.hypot(e.x - c.x - 1, e.y - c.y - 1) > 4) { c.no = G.t + DAY; a.fin(); return true; }
        j.at = 1; e.mv = 0; e.singing = 1; e.fl = c.x + 1 < e.x ? 1 : 0; learnSk(e, 'sing', dt); c.p += voice(e) * dt / CW;
        if (c.p >= 1) { c.p = 1; c.st = 'done'; settleC(); FX.push({ k: 'bloom', x: c.x + 1, y: c.y + 1, r: 1.3 }); say('Корневая клетка готова. Мест для пленных: +2.', 'good', c.x + 1, c.y + 1); a.fin(); } return true;
      }
      if (j.k === 'cwill') {
        const z = byId(G.capt, j.id), w = j.w || willW(e); if (!z || z.st === 'run' || G.foes.length || j.T > 40 || !(z.md === 'break' || z.md === 'deal' && !z.dl)) { a.fin(); return true; }
        z.hold = Math.max(z.hold || 0, .3); if (hyp(e, z) > 1.9 && !mv(z.x + (e.id % 2 ? 1.1 : -1.1), z.y + .5, .5)) return true; if (hyp(e, z) > 3.5) { a.fin(); return true; }
        z.hold = .6; e.mv = 0; e.singing = 1; e.fl = z.x < e.x ? 1 : 0; learnSk(e, w, dt); G.mana = Math.max(0, G.mana - dt * .04); j.s = (j.s || 0) + dt; const v = dt * spd(e, w) * (cage(z) ? 1 : .6);
        if (z.md === 'deal') { z.dp = (z.dp || 0) + v * .03; if (z.dp >= 1) { z.dl = G.t + 8 * DAY; settleC(); say(`${nm(z)} согласился отработать 8 месяцев и уйти свободным.`, 'good', z.x, z.y); if (hasT(e, 'cruel')) feel(e, 'Пришлось торговаться с пленником', -2, 2); a.fin(); } return true; }
        z.will = Math.max(floor(z), z.will - v * .6); if (!z.bk && z.will <= OK) broke(z, e); if (z.will <= 10 && !z.em) { z.em = 1; say(`${nm(z)} сломлен до конца и не сбежит. Скверна от него растёт каждый месяц.`, 'warn', z.x, z.y); for (const q of G.elves) if (soft(q)) feel(q, 'Пленника сломили до пустоты', -3, 4); }
        if (z.will <= floor(z) + .5 || j.s > 18) { if (!(e.wlT > G.t)) { e.wlT = G.t + DAY; if (soft(e)) feel(e, 'Пришлось петь пленнику', -5, 1); } a.fin(); } return true;
      }
      if (j.k === 'cchase') { const z = byId(G.capt, j.id); if (!z || z.st !== 'run' || j.T > 60) { a.fin(); return true; } if (hyp(e, z) < 1.2) { caught(z, e); a.fin(); return true; } j.r = (j.r || 0) - dt; if (j.r <= 0) { j.r = .5; e.pd = -1; } mv(z.x, z.y, .8); return true; }
      if (j.k === 'ccare') { const q = byId(G.animals, j.id); if (!q || !ripe(q) || j.T > 45) { a.fin(); return true; } if (hyp(e, q) > 1.7 && !mv(q.x + .9, q.y + .2, .5)) { if (hyp(e, q) < 5) q.hold = 1; return true; } if (hyp(e, q) > 3) { a.fin(); return true; } q.hold = 1; e.mv = 0; e.singing = 1; e.fl = q.x < e.x ? 1 : 0; if (a.act('beast', 6)) { shear(q, e); a.fin(); } return true; }
      if (j.k === 'csew') { if (G.wool < COAT || j.T > 120) { a.fin(); return true; } if (!j.at && !mv(N / 2 - 2.4, N / 2 + .6, .7)) return true; j.at = 1; e.mv = 0; e.sew = G.t; if (a.act('craft', 24)) { sewn(e); a.fin(); } return true; }
      return false;
    },
    jobn: { cage: 'растит клетку', cwill: 'поёт пленнику', cmine: 'добывает камень', cfort: 'укладывает камень', cchase: 'догоняет беглеца', ccare: 'чешет и доит зверя', csew: 'шьёт плащ' }
  };
  const badAt = (x, y) => { if (x < 2 || y < 2 || x > N - 4 || y > N - 4) return 'Слишком близко к опушке'; for (const i of [ix(x, y), ix(x + 1, y), ix(x, y + 1), ix(x + 1, y + 1)]) if (!free(i)) return G.tree[i] ? 'Мешает дерево: клетке нужна пустая земля' : G.gr[i] === 4 ? 'Здесь скала' : G.gr[i] > 1 ? 'Здесь вода, клетка не встанет' : 'Место занято'; return ''; };

  /* ---------- Рисунок ---------- */
  const stone = (c, x, y, r, sn) => { el(c, x + 1, y + r * .6, r * 1.1, r * .45, 'rgba(24,26,52,.25)'); pth(c, `M${x - r} ${y + r * .6}L${x - r * .8} ${y - r * .4}L${x - r * .1} ${y - r * .8}L${x + r * .8} ${y - r * .3}L${x + r} ${y + r * .6}Z`, '#8d8199'); pth(c, `M${x - r * .8} ${y - r * .4}L${x - r * .1} ${y - r * .8}L${x + r * .8} ${y - r * .3}L${x} ${y}Z`, sn ? '#fff' : '#b9aebf'); pth(c, `M${x} ${y}L${x + r * .8} ${y - r * .3}L${x + r} ${y + r * .6}L${x + r * .2} ${y + r * .6}Z`, '#6d617c'); };
  /* корневая клетка 80 на 84: сзади дуга, спереди живые прутья */
  const cageSpr = (front, sn, s) => spr(`ccage${front}${sn}${s}`, 80, 84, c => {
    const B = '#6b4438', M1 = '#8f6048', H = '#b98a5e', leaf = s === 3 ? '#e6eef6' : s === 2 ? '#d99a3a' : '#7fae55', y1 = 74;
    const root = (d, w) => { pth(c, d, 0, B, w); pth(c, d, 0, M1, w * .6); c.save(); c.translate(-.8, -.6); pth(c, d, 0, H, w * .18); c.restore(); };
    if (!front) { el(c, 40, 62, 34, 15, 'rgba(24,26,52,.28)'); el(c, 40, 60, 31, 12, '#7a5a44'); el(c, 40, 59, 27, 9.5, '#8f6e52'); if (sn) for (let i = 0; i < 6; i++) stone(c, 12 + i * 11, 50 - Math.sin(i / 5 * 3.14) * 6, 5.5, s === 3); root('M10 58Q12 22 40 16Q68 22 70 58', 6); root('M22 52Q24 28 40 17', 3.6); root('M58 52Q56 28 40 17', 3.6); root('M40 50V18', 3.4); return; }
    root(`M7 ${y1 - 8}Q8 28 40 13`, 6.5); root(`M73 ${y1 - 8}Q72 28 40 13`, 6.5); root(`M20 ${y1 - 2}Q18 40 34 15`, 4.2); root(`M60 ${y1 - 2}Q62 40 46 15`, 4.2); root(`M33 ${y1}Q32 44 38 14`, 3.8); root(`M47 ${y1}Q48 44 42 14`, 3.8); root('M10 46Q40 58 70 46', 3.4);
    root(`M4 ${y1 - 6}Q20 ${y1 + 5} 40 ${y1}Q60 ${y1 + 5} 76 ${y1 - 6}`, 5); if (sn) for (let i = 0; i < 6; i++) stone(c, 11 + i * 11.6, y1 + 1 + Math.sin(i / 5 * 3.14) * 3, 6, s === 3);
    for (const [x, y, r] of [[40, 12, .2], [33, 15, -.7], [47, 14, .8], [12, 40, -.9], [68, 38, .9], [22, 24, -.5], [59, 24, .6]]) { c.save(); c.translate(x, y); c.rotate(r); pth(c, 'M0 3Q-5 -2 0 -8Q5 -2 0 3Z', leaf); pth(c, 'M0 3Q-2.5 -2 0 -7', 0, 'rgba(255,255,255,.35)', 1); c.restore(); }
  });
  const seen1 = (V, x, y) => x > V.x0 - 3 && x < V.x1 + 3 && y > V.y0 - 3 && y < V.y1 + 4;
  Object.assign(MODS.captive, {
    drawL(c, V) {
      for (const q of G.cages) {
        if (!seen1(V, q.x, q.y)) continue; const d = f => { const p = cageSpr(f, q.sn ? 1 : 0, V.s), k = q.st === 'done' ? 1 : q.p > .3 ? q.p : .3, H = 84 * (q.st === 'done' || q.p > .3 ? k : 1); c.globalAlpha = q.st === 'done' ? 1 : .35 + k * .6; c.drawImage(p, 0, (84 - H) * SC, 80 * SC, H * SC, q.x * T - 8, q.y * T - 24 + 84 - H, 80, H); c.globalAlpha = 1; };
        V.L.push([q.y + .7, () => d(0)]); V.L.push([q.y + 1.62, () => d(1)]);
      }
      if (G.stone_n >= 1) { const p = pile(), n = Math.min(9, Math.ceil(G.stone_n / 3)); if (seen1(V, p.x, p.y)) V.L.push([p.y + .3, () => { for (let i = 0; i < n; i++) { const r = i < 5 ? 0 : i < 8 ? 1 : 2, k = i - [0, 5, 8][r]; stone(c, p.x * T + 4 + (k - [2, 1, 0][r]) * 10, p.y * T + 6 - r * 7, 6, V.s === 3); } }]); }
      for (const b of G.blds) if (b.sn && b.st === 'done') { const w = b.k === 'heart' ? 2 : maskOf(b)[0].length, h = b.k === 'heart' ? 2 : maskOf(b).length; if (seen1(V, b.x, b.y)) V.L.push([b.y + h - .05, () => { const n = w * 3 + 1; for (let i = 0; i < n; i++) stone(c, b.x * T + 3 + i * (w * T - 6) / (n - 1), (b.y + h) * T + 1 + (i * 5 + b.id) % 3, 5.2, V.s === 3); }]); }
      for (const k in G.wall) if (G.wall[k].sn) { const x = X(+k), y = Y(+k); if (seen1(V, x, y)) V.L.push([y + .92, () => { for (let i = 0; i < 3; i++) stone(c, x * T + 6 + i * 10, y * T + 29 + (i + x) % 2 * 2, 5.4, V.s === 3); }]); }
    },
    drawOver(c, V) { for (const l of [G.elves, G.capt]) for (const u of l) if (u.job && u.job.k && (u.stn && u.job.ph === 2 || u.job.c)) { const [x, y] = V.lerp(u), h = u.sk ? 41 : 44; stone(c, x * T - 3, y * T - h, 5.5); stone(c, x * T + 4, y * T - h + 1, 5); } },
    drawElf(c, e, fr, ax, ay) { if (!G.coats.length) return; const o = coatOf(e); if (!o) return; c.save(); c.translate(15 - ax, 37 - ay); const [m, l] = [['#a99a8a', '#c4b6a4'], ['#cdbfa9', '#e6dcc9'], ['#e9dfcd', '#fffaf0'], ['#f3ecff', '#ffffff']][o.q]; for (let i = 0; i < 5; i++) el(c, -5.6 + i * 2.8, -19.2 + Math.sin(i / 4 * 3.14) * 2, 2.5, 2.3, i % 2 ? m : l); for (let i = 0; i < 5; i++) el(c, -6.2 + i * 3.1, -4 + Math.sin(i / 4 * 3.14) * 1.4, 2.1, 1.6, i % 2 ? m : l); c.restore(); }
  });

  /* ---------- Экран ---------- */
  const B = (a, v, t, k, off) => `<button data-m="captive" data-a="${a}" data-v="${v}" ${k ? `class="${k}"` : ''} ${off ? 'disabled' : ''}>${t}</button>`;
  const img = {}, pic1 = (k, f) => img[k] ||= (() => { const s = f(), c = document.createElement('canvas'), z = Math.min(144 / s.width, 168 / s.height); c.width = 144; c.height = 168; c.getContext('2d').drawImage(s, 72 - s.width * z / 2, 160 - s.height * z, s.width * z, s.height * z); return c.toDataURL(); })();
  const cagePic = () => pic1('cage', () => { const o = document.createElement('canvas'); o.width = 160; o.height = 168; const c = o.getContext('2d'); c.drawImage(cageSpr(0, 0, 1), 0, 0); c.drawImage(cageSpr(1, 0, 1), 0, 0); return o; });
  const bar1 = (n, v, m, col) => `<div class="bar"><span>${n}</span><div><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%;background:${col}"></i></div><b>${Math.round(v)}</b></div>`;
  const doing = z => z.st === 'run' ? 'Бежит к опушке.' : deal(z) ? `Работает по договору, свобода через ${daysOf(z.dl - G.t)}.` : z.md === 'deal' ? `Идут переговоры: ${Math.round((z.dp || 0) * 100)}%.` : z.md === 'ransom' ? `Ждём выкуп, ещё ${daysOf(Math.max(1, z.rt2 - G.t))}.` : z.job ? { fort: 'Укладывает камень.', bog: 'Копает болотную руду.', haul: 'Носит урожай на полки.' }[z.job.k] || 'Добывает камень.' : works(z) ? z.hurt > G.t ? 'Лечится после боя на арене.' : night() ? 'Спит. Ночью пленники не работают.' : 'Готов работать.' : z.md === 'break' ? z.will > OK ? 'Ему поют. Начнёт работать при воле 30.' : 'Песню ему допевают.' : 'Ждёт вашего решения.';
  const WKD = { stone: () => `Ломает скалы и укрепляет постройки.\nВ скалах осталось: ${rocksLeft()}.`, bog: () => 'Вскрывает кочки, дёрн кладёт на место.\nС кочки: 2 слитка. Сушить 2 месяца, плавят на торфе в Живой кузне.', haul: () => 'Носит урожай с грядок на полки.\nЗа ходку: до 30 еды.' };
  const aliveHtml = () => { const no = G.alive ? aliveLock() : aliveNo(); return `<div class="card flat"><h3>Брать живыми</h3><small>Действует один набег. Менять можно, пока ни один враг не ранен.\nШанс взять павшего врага в плен: 45%.\nУрон эльфов: −20%.\nСвободных мест в клетках: ${Math.max(0, freeC())}.${G.alive && !alive() ? '\nКлетки заняты: пока бьют как обычно.' : ''}</small><div class="row">${B('alive', G.alive ? 0 : 1, G.alive ? 'Бить насмерть' : 'Брать живыми', G.alive ? 'sel' : 'go', no)}</div>${no ? `<small class="lock">${no}.</small>` : ''}</div>`; };
  const capHtml = (z, card) => {
    if (z.will == null) return ''; const o = (m, t) => B('mode', z.id + ':' + m, t, z.md === m ? 'sel' : ''), s = z.md === 'break' || z.md === 'deal' && !z.dl ? singer(z) : null;
    const ask = z.st === 'run' ? '' : `<div class="row wil">${o('break', 'Сломить песней')}${o('deal', 'Договориться')}${o('ransom', 'Обменять')}</div>`;
    const why = { '': 'Сломить: работает, пока жив.\nДоговор: 8 месяцев работы, потом свобода.\nОбмен: еда через 2–3 месяца.', break: 'Работает, пока жив.\nНастроение жестоких: +3, гордых: +2.\n«Чистая душа» и «Друг зверей»: до −8.\nОстальным эльфам безразлично.', deal: 'Работает за будущую свободу.\nСкорость работы: ниже, чем у сломленного.\nБунт: не бывает.\nНарушить слово: слава −5, злость его народа +8.', ransom: `Свои могут его выкупить.\nЕда: +${z.k === 'orc' ? 34 : folk(z) === 'lumber' ? 28 : 18}.\nШанс: ${Math.round((.8 - G.hate[folk(z)] / 300) * 10)} из 10.` }[z.md];
    return `${bar1('Воля', z.will, 100, z.will > 60 ? '#ff9d8f' : z.will > 30 ? '#ffe08a' : '#a9b8e8')}<small>${stage(z)}. ${doing(z)} ${cage(z) ? 'Клетка есть.' : 'Без клетки, держим у Сердца.'}</small>${ask}<small>${why}</small>${z.st === 'run' || z.md !== 'break' && z.md !== 'deal' ? '' : `<h3 style="margin-top:10px">Работа</h3><div class="row wil">${Object.keys(WKN).map(k => B('work', z.id + ':' + k, WKN[k], z.wk === k ? 'sel' : '')).join('')}</div><small style="white-space:pre-line">${WKD[z.wk]()}${(no => no ? `\n${no}.` : '')(noC(z.wk))}\nКогда своего дела нет, берётся за другое.</small>`}<div class="row">${s && z.will > floor(z) + 1 ? B('sing', z.id, `Споёт ${s.n}`, 'go') : ''}${z.md === 'break' ? B('deep', z.id, z.deep ? 'Петь до дна: да' : 'Петь до дна: нет', z.deep ? 'sel' : '') : ''}${card ? '' : B('free', z.id, 'Отпустить')}</div>${z.md === 'break' && (card || z.deep) ? '<small>Петь до дна: воля падает ниже 10.\nПобег и бунт: не бывает.\nСкорость работы: ниже.\nСкверна: +0,4 в месяц.</small>' : ''}${MODS.war ? MODS.war.ui.capt1(z) : ''}`;
  };
  const fortBtn = (t, ref, cost) => { const f = fortOf(t, ref); if (!f && !has(['home', 2])) return ''; return f ? `${bar1(`Глыб из ${t === 'wall' ? segW(ref).length * 3 : f.need}`, t === 'wall' ? segW(ref).filter(q => q[1].sn).length * 3 : f.got, t === 'wall' ? segW(ref).length * 3 : f.need, '#c9bfd6')}<div class="row">${B('fort', t + ':' + ref, 'Не укреплять')}</div><small>В запасе ${glyb(G.stone_n)}. Камень кладут пленники или эльфы с ремеслом.</small>` : `<div class="row">${B('fort', t + ':' + ref, `Укрепить камнем: ${glyb(cost)}, есть ${G.stone_n}`)}</div>`; };
  const herd = () => G.animals.filter(a => a.tame && YIELD[a.k]);
  const share = a => season() === 3 ? 'зимой ничего не даёт' : ripe(a) ? 'можно брать' : 'в этом сезоне уже взяли';

  MODS.captive.ui = {
    plant() { const n = caps().length; return `<button class="card" data-m="captive" data-a="page" data-pg="1"><img src="${pic1('goat', () => animSpr('goat', 0))}" alt=""><h3>Пленники и стадо</h3><small>${n ? `Пленников ${n}. ` : ''}Камня ${G.stone_n}, шерсти ${G.wool | 0}, молока ${Math.round(G.pan.milk || 0)}. Здесь клетки, камень для стен и плащи на зиму.</small><span class="m">${caps().some(z => !z.md) ? 'Пленник ждёт решения' : 'Открыть'}</span></button>`; },
    build() { return !G.st.raids && !G.capt.length && !G.cages.length ? '' : `<button class="card" data-m="captive" data-a="put"><img src="${cagePic()}" alt=""><h3>Корневая клетка</h3><small>Живые корни держат пленных.\nМеста для пленных: +2.\nПобег: в 2 раза реже, чем без клетки.</small><span class="m">Пустая земля 2 на 2, хватит одного певца</span></button>`; },
    elf(e) { const c = coatOf(e); let h = ''; if (c) h += `<div class="th"><span>${QN[c.q]} шерстяной плащ${c.rn ? `, ${MODS.rune.R[c.rn].n.toLowerCase()}` : ''}<small>Прочность: ${Math.max(1, Math.round(c.s))}. Мастер: ${c.by}.</small></span><b class="pl">настроение зимой +${MODS.wear.warm(c)}</b></div>`; else if (G.coats.length || G.wool >= 1) h += `<small>Плаща нет. Цена плаща: шерсть ${COAT}, есть ${G.wool | 0}.</small>`; return h; },
    capt: z => z.n ? '' : capHtml(z, 1),
    animal(a) { if (!YIELD[a.k]) return ''; const [w, m] = YIELD[a.k]; if (!a.tame) return `<p>Приручённый даёт ${m ? 'молоко и шерсть' : 'шерсть'} раз в сезон, кроме зимы.</p>`; const e = ripe(a) && G.elves.filter(q => !deaf(q)).sort((p, q) => q.sk.beast - p.sk.beast)[0]; return `<p>Шерсть: +${w} за сезон.${m ? `\nМолоко: около +${m} за сезон.` : ''}\nСейчас: ${share(a)}.\nУхаживают эльфы с важностью «Звери» выше нуля.</p>${e ? `<div class="row">${B('care', a.id, `Пойдёт ${e.n}`, 'go')}</div>` : ''}`; },
    bld(b) { if (b.st !== 'done' || b.k === 'hedge') return ''; return b.sn ? '<p>Укреплено камнем.\nПрочность: +50%.</p>' : fortBtn('bld', b.id, costB(b)); },
    more(s) { const w = s.t === 'wall' && G.wall[s.i]; if (!w || w.br || !segW(w.s).length) return ''; const n = segW(w.s).filter(q => !q[1].sn).length; return n ? `<div class="card flat" style="margin-top:8px">${fortBtn('wall', w.s, n * 3)}</div><small>Камень укрепляет стволы.\nПрочность ствола: +75 сразу.\nЕщё +75: через 2 года.</small>` : '<p>Отрезок обложен камнем.</p>'; },
    hit(p) {
      for (const l of [G.elves, G.foes, G.animals, G.capt]) for (const u of l) if (Math.hypot(u.x - p.x, u.y - .5 - p.y) < .6) return null; const c = G.cages.find(c => p.x > c.x - .1 && p.x < c.x + 2.1 && p.y > c.y - .7 && p.y < c.y + 2.2); if (c) return { t: 'cage', id: c.id };
      const x = p.x | 0, y = p.y | 0; return inb(x, y) && G.gr[ix(x, y)] === 4 ? { t: 'rock', i: ix(x, y) } : null;
    },
    sel(s) {
      if (s.t === 'rock') { if (G.gr[s.i] !== 4) return null; const e = G.elves.filter(q => !deaf(q)).sort((a, b) => b.sk.craft - a.sk.craft)[0]; return ['Скала', `<p>Мёртвый камень, новый не вырастет.\nЗдесь осталось: ${glyb(left(s.i))}.\nНа всей карте: ${rocksLeft()}.</p>${e ? `<div class="row">${B('rock', s.i, `Пойдёт ${e.n}, принесёт шесть глыб`, 'go')}</div>` : ''}<small>Эльфы не любят камень: настроение −4 на месяц после ходки. Сломленный пленник ходит сюда сам. Зимой эльфы ломают камень на 60% быстрее.</small>`]; }
      if (s.t !== 'cage') return null; const c = G.cages.find(q => q.id === s.id); if (!c) return null;
      if (c.st === 'grow') return ['Корневая клетка', `<p>${G.elves.some(e => e.job && e.job.k === 'cage' && e.job.id === c.id) ? 'Клетка растёт.' : 'Нужен эльф с пением выше нуля.'}</p>${bar1('Песня', c.p * 100, 100, '#ffe08a')}<div class="row">${B('del', c.id, 'Отменить')}</div>`];
      const l = caps().filter(z => z.cg === c.id); return ['Корневая клетка', `<p>Занято мест: ${l.length} из ${ROOM}. ${c.sn ? 'Укреплена камнем, побег −60%.' : ''}</p>${l.map(z => `<div class="card flat"><h3>${who(z)}</h3>${capHtml(z)}</div>`).join('')}${c.sn ? '' : fortBtn('cage', c.id, 6)}<div class="row">${B('del', c.id, 'Убрать клетку')}</div>`];
    },
    page() {
      const l = caps(), hd = herd(), un = G.elves.filter(e => !coatOf(e)).length, wk = weak();
      for (const z of l) z.nw = 0; let h = `<div class="card flat"><h3>Пленники: ${l.length}, мест ${hold()}</h3><small>Их берут в плен во время набегов. Каждый ест 5 еды в месяц.${l.length > hold() ? ' Мест не хватает: лишние скоро сбегут.' : ''}${l.length ? wk ? ' Дозора мало: нужен один дозорный или ручной хищник на троих.' : ' Дозора хватает.' : ''}</small>${G.cons >= 1 && G.elves.some(soft) ? bar1('Жалость добрых', G.cons, 100, '#c9a4ec') + '<small>Жалеют только «Чистая душа» и «Друг зверей».\nВыше 30: недовольный из них может ночью открыть клетку.\nПадает, когда сломленных нет.</small>' : ''}</div>`;
      h += l.map(z => `<div class="card flat"><h3>${who(z)}</h3>${capHtml(z)}</div>`).join('');
      h += `<div class="card flat"><h3>Клетки: ${doneC().length}${G.cages.length > doneC().length ? `, строится: ${G.cages.length - doneC().length}` : ''}</h3><div class="row">${B('put', '', 'Поставить клетку', 'go')}</div></div>`;
      h += aliveHtml(); const f = G.forts, e = G.elves.filter(q => !deaf(q)).sort((a, b) => b.sk.craft - a.sk.craft)[0];
      h += `<div class="card flat"><h3>Камень: ${glyb(G.stone_n)}</h3><small>${f.length ? `Укрепляем построек: ${f.length}, нужно ещё ${glyb(demand() - MODS.street.stone())}.` : 'Чтобы укрепить здание, клетку или стену, коснитесь их на карте.'} В скалах осталось: ${rocksLeft()}.</small><div class="row">${B('elst', 1, 'Эльфы помогают', G.elst ? 'sel' : '')}${B('elst', 0, 'Только пленники', G.elst ? '' : 'sel')}</div><small>Эльфы идут за камнем, только когда заказано укрепление. Настроение от этой работы падает.</small>${e ? `<div class="row">${B('rock', '', `Пойдёт ${e.n}, принесёт шесть глыб`)}</div>` : ''}</div>`;
      h += `<div class="card flat"><h3>Стадо: ${hd.length}</h3><small>${hd.length ? 'Весной, летом и осенью ручные звери дают шерсть, олени и козы ещё и молоко. Нужен эльф с важностью «Звери».' : 'Приручите оленя, зайца или горную козу у скал.'} Молоко портится на 20% в месяц.</small>${hd.map(a => `<div class="th"><span>${ANIMAL[a.k].n}</span><b class="${ripe(a) ? 'pl' : ''}">${share(a)}</b></div>`).join('')}</div>`;
      h += `<div class="card flat"><h3>Шерсть: ${G.wool | 0}</h3><small>Тёплая одежда на зиму.\nЦена: шерсть ${COAT}.\nНастроение зимой: от +2 до +5.\nСрок: от 2 до 6 лет, починка продлевает.\nШьют эльфы с ремеслом. Без плаща: ${un}.</small>${G.coats.map(c => { const o = byId(G.elves, c.e); return `<div class="th"><span>${QN[c.q]}, ${o ? 'носит ' + o.n : 'лежит без хозяина'}</span><b>прочность ${Math.max(1, Math.round(c.s))}</b></div>`; }).join('')}</div>`;
      return ['Пленники и стадо', h];
    },
    act(a, v, C) {
      const [k, m] = String(v || '').split(':'), z = byId(G.capt, +k), best = f => G.elves.filter(e => !deaf(e)).sort((p, q) => q.sk[f] - p.sk[f])[0];
      if (a === 'put') { let b = null, bv = 1e9; const cx = C.cam.x, cy = C.cam.y; for (let y = 3; y < N - 5; y++) for (let x = 3; x < N - 5; x++) { const d = Math.hypot(x - cx, y - cy); if (d < bv && !badAt(x, y)) { bv = d; b = [x, y]; } } C.startPut({ m: 'mod', mod: 'captive', w: 2, h: 2, ...(b ? { px: b[0], py: b[1] } : {}) }); return; }
      if (a === 'alive') { const r = setAlive(+v); if (r) return r; C.toast(G.alive ? 'Берём живыми. Урон эльфов: −20%' : 'Бьём насмерть', 'good'); return; }
      if (a === 'elst') { G.elst = +v; return; }
      if (a === 'fort') { const r = fort(k, +m); return r && r !== 'off' ? r : undefined; }
      if (a === 'del') { const c = G.cages.find(q => q.id === +k); if (!c) return; const f = () => { G.cages = G.cages.filter(q => q !== c); for (const q of caps()) if (q.cg === c.id) q.cg = 0; reocc(); C.open(''); }; if (c.st === 'grow') return f(); C.sure('Убрать клетку', 'Клетка уйдёт в землю. Пленные вернутся к Сердцу, а там удержать можно только двоих.', 'Убрать', f); return; }
      if (a === 'rock') { const e = best('craft'); if (!e) return 'Сейчас послать некого'; let i = v === '' || v == null ? rockFor(e) : +v; if (!(i >= 0)) return 'Скал рядом не осталось'; const r = command(e, { t: 'rock', i }); if (!r) C.toast(`${e.n} идёт к скале`, 'good'); return r; }
      if (a === 'care') { const e = best('beast'); return e ? command(e, { t: 'animal', id: +k }) : 'Сейчас послать некого'; }
      if (!z) return;
      if (a === 'mode') { if (z.md === m) return; const f = () => { setMode(z, m); C.repaint(); }; if (deal(z)) C.sure('Нарушить слово', 'Он работает за обещанную свободу. Если обмануть: слава −5, злость его народа +8, добрые эльфы огорчатся.', 'Нарушить', () => { f(); C.open('sel'); }); else f(); return; }
      if (a === 'work') { if (z.wk === m || !WKN[m]) return; z.wk = m; z.nx = 0; if (z.job && !z.stn && z.job.k !== 'fort' && !(z.job.k === 'haul' && z.job.ph)) { z.job = null; z.pd = -1; } return; }
      if (a === 'deep') { z.deep = z.deep ? 0 : 1; return; }
      if (a === 'free') { freeCapt(z.id); return; }
      if (a === 'sing') { const e = singer(z); if (!e) return 'Петь некому: добрые отказываются, остальные без сил'; const r = command(e, { t: 'capt', id: z.id }); if (!r) C.toast(`${e.n} идёт петь`, 'good'); return r; }
    },
    putInfo(p) { const b = badAt(p.x, p.y); return { bad: b, t: 'Корневая клетка, 2 на 2', d: b ? b + '.' : `Мест для пленных: +2. Хватит одного певца. ${Math.hypot(p.x - N / 2, p.y - N / 2) > 14 ? 'Далеко от Сердца: певцу долго идти.' : 'Близко к Сердцу.'}` }; },
    confirm(p, C) { const b = badAt(p.x, p.y); if (b) { C.toast(b, 'bad'); return false; } MODS.captive.api.place(p.x, p.y); C.note(294, .4, .06); return true; },
    putDraw(c, p, mk) { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const i = ix(p.x + x, p.y + y); inb(p.x + x, p.y + y) && free(i) ? mk(p.x + x, p.y + y, 'rgba(255,224,138,.5)', '#ffe08a') : mk(p.x + x, p.y + y, 'rgba(255,91,77,.35)', '#ff5b4d'); } c.globalAlpha = .55; for (const f of [0, 1]) c.drawImage(cageSpr(f, 0, season()), p.x * T - 8, p.y * T - 24, 80, 84); c.globalAlpha = 1; }
  };
}
