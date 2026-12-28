/* Песни леса: арена. Живой круг из корней, где пленники бьются, а роща смотрит (просьба Егора, 28.12.2026).
   G.arena { a: null | { id, i левая верхняя клетка, p готово 0..1, no когда снова пробовать, y год }, ev: null | бой, last когда был бой, au: 1 устраивать самим, sum итог прошлого боя, rs своя случайность, n боёв }
   Бой { a, b: { t: 'c' пленник | 'e' эльф, id, hp 0..100, cd, p сила }, m: 'yield' | 'death', st: 'go' | 'fight' | 'end', w, t, th угол, win: 'a' | 'b', plot: сговор }
   Пленник: z.win победы, z.los поражения, z.hurt до какого времени лечится. Место 7 на 7 без углов помечено DV = 3 (street.js): ходить можно, строить и сажать нельзя.
   Общую случайность модуль не трогает. */
{
  const W = 7, R = 3.5, X = i => i % N, Y = i => i / N | 0, CHOIR = 3, LAB = 45 * UNIT, REST = 3 * DAY, FRESH = 6 * DAY, EDGE = 4, CROWN = 3, PLOT = .06;
  const SHAPE = []; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (Math.min(x, W - 1 - x) + Math.min(y, W - 1 - y) > 1) SHAPE.push([x, y]);
  const S = () => G.arena, A = () => G.arena && G.arena.a, ready = () => !!(A() && A().p >= 1), ev = () => G.arena && G.arena.ev, mid = t => ({ x: X(t.i) + R, y: Y(t.i) + R });
  const cellsA = i => SHAPE.map(([x, y]) => i + x + y * N), folk = z => z.k === 'lumber' || z.k === 'xbow' ? 'lumber' : 'goblin';
  const roll = () => { const s = S(); let t = s.rs = (s.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const soft = e => hasT(e, 'pure') || hasT(e, 'kind'), sgn = v => (v < 0 ? '−' : '+') + String(Math.abs(v)).replace('.', ',');

  /* ---------- Место ---------- */
  const way = i => { const x = X(i) + 3, y = Y(i) + 3, w = find(x, y, N / 2, N / 2 + 2); return w.length > 0 && w[w.length - 1] === ix(N / 2, N / 2 + 2); };
  const no = (x, y, r) => {
    if (x < EDGE || y < EDGE || x + W > N - EDGE || y + W > N - EDGE) return 'Слишком близко к опушке'; const i0 = ix(x, y);
    for (const i of cellsA(i0)) { if (DV[i]) return DEC_NO; if (G.crop[i]) return 'Здесь грядка'; const e = MODS.street.layNo(i); if (e) return e; }
    return r && !way(i0) ? 'Сюда нет дороги' : '';
  };
  /* у самого Сердца тесно: такое место берём последним */
  const spotFor = (cx, cy) => { const l = []; for (let y = Math.max(EDGE, cy - 20 | 0); y < Math.min(N - EDGE - W + 1, cy + 20); y++) for (let x = Math.max(EDGE, cx - 20 | 0); x < Math.min(N - EDGE - W + 1, cx + 20); x++) if (!no(x, y)) l.push([Math.hypot(x + R - cx, y + R - cy) + (Math.hypot(x + R - N / 2, y + R - N / 2) < 8 ? 9 : 0), x, y]); l.sort((a, b) => a[0] - b[0]); for (const q of l.slice(0, 12)) if (way(ix(q[1], q[2]))) return [q[1], q[2]]; return null; };
  const put1 = (x, y) => { const e = A() ? 'Арена в роще уже есть' : no(x, y, 1); if (e) return e; S().a = { id: G.nid++, i: ix(x, y), p: 0, no: 0, y: year() }; reocc(); return ''; };
  const take1 = () => { stop(''); S().a = null; for (const e of G.elves) if (e.job && e.job.k === 'arsing') e.job = null; reocc(); };
  const need = () => Math.min(CHOIR, Math.max(1, G.elves.length)), choirA = () => G.elves.filter(e => e.job && e.job.k === 'arsing');
  const job = e => { const t = A(); return t && t.p < 1 && !(t.no > G.t) && !G.foes.length && choirA().filter(q => q !== e).length < need() ? { k: 'arsing', T: 0 } : null; };

  /* ---------- Бойцы ---------- */
  const MIGHT = { goblin: 1, bow: .9, torch: .95, lumber: 1.1, xbow: 1.05, orc: 1.45 }, foeN = z => FOE[z.k].n.toLowerCase();
  const get = f => f && byId(f.t === 'e' ? G.elves : G.capt, f.id), nameF = f => { const u = get(f); return !u ? '' : f.t === 'e' ? u.n : MODS.captive.who(u).split(',')[0]; };
  /* сломленный бьётся вяло, упрямый яростно: рабочий и боец из одного пленника не выходят */
  const might = f => { const u = get(f); if (!u) return 0; if (f.t === 'e') return .7 + u.sk.guard * .06; const w = u.will ?? 80; return (MIGHT[u.k] || 1) * (w > 60 ? 1.1 : w > 30 ? .95 : w > 10 ? .8 : .6) * (1 + Math.min(3, u.win || 0) * .05); };
  const deal = z => z.md === 'deal' && z.dl > 0;
  const cant = f => {
    const u = get(f); if (!u) return 'Бойца больше нет'; if (f.t === 'e') return u.kid ? 'Детей на арену не пускают' : !fit(u) || u.hp < 60 ? 'Нужны силы: здоровье от 60' : u.ord ? 'Занят вашим приказом' : '';
    return u.n ? 'Своих на арену не пускают' : u.st === 'run' ? 'В бегах' : deal(u) ? 'Работает по договору, биться не обязан' : u.hurt > G.t ? `Лечится ещё ${daysOf(u.hurt - G.t)}` : u.hg > 1 ? 'Ослаб от голода' : '';
  };
  const wards = () => G.elves.filter(e => !e.kid && !deaf(e) && e.sk.guard >= 4).sort((a, b) => b.sk.guard - a.sk.guard || a.id - b.id).slice(0, 2);
  const roster = () => [...G.capt.filter(z => !z.n).map(z => ({ t: 'c', id: z.id })), ...wards().map(e => ({ t: 'e', id: e.id }))];

  /* почему бой сейчас нельзя начать; без бойцов: можно ли вообще */
  const noFight = (a, b, m) => {
    if (!ready()) return 'Арена ещё не готова'; const h = MODS.years.no('hands'); if (h) return h; if (ev()) return 'Бой уже идёт'; if (G.foes.length || G.alarm) return 'Сначала прогоните чужаков';
    if (G.bty && G.bty.eve || G.rit) return 'Роща уже собралась на другое дело'; if (night()) return 'Ночью все спят. Дождитесь утра'; if (G.elves.filter(fit).length < 2) return 'Нужно хотя бы два эльфа'; if (S().last + REST > G.t) return `Следующий бой через ${daysOf(S().last + REST - G.t)}`;
    if (a === undefined) return ''; if (!a || !b) return 'Выберите двух бойцов'; if (a.t === 'e' && b.t === 'e') return 'Эльфы друг с другом на арене не бьются'; for (const f of [a, b]) { const c = cant(f); if (c) return `${nameF(f)}: ${c[0].toLowerCase() + c.slice(1)}`; } return '';
  };
  const start = (a, b, m) => {
    const r = noFight(a || null, b || null, m); if (r) return r; const mk = f => ({ t: f.t, id: f.id, hp: 100, cd: .6 + roll() * .6, p: might(f) });
    const v = S().ev = { a: mk(a), b: mk(b), m: m === 'death' ? 'death' : 'yield', st: 'go', w: 0, t: 0, th: roll() * 6, win: '', plot: 0, cry: 0 };
    if (a.t === 'c' && b.t === 'c') { const p = get(a), q = get(b); if (p.will > 60 && q.will > 60 && folk(p) === folk(q) && roll() < PLOT) v.plot = 1; }
    for (const f of [v.a, v.b]) { const u = get(f); u.job = f.t === 'e' ? { k: 'arfight' } : null; u.path = []; u.pd = -1; if (f.t === 'e') { u.zz = 0; u.read = 0; } }
    const c = mid(A()); say(`Бой на арене: ${nameF(a)} и ${nameF(b)}. Роща идёт смотреть.`, 'good', c.x, c.y); call(); return '';
  };
  const BUSY = ['eat', 'sleep', 'rescue', 'douse', 'mend', 'fight', 'flee', 'goto', 'cast', 'lie', 'attack', 'cchase', 'arfight', 'arena'];
  const call = () => { for (const e of G.elves) { if (!fit(e) || e.ord || e.job && BUSY.includes(e.job.k)) continue; e.job = { k: 'arena', w: 0 }; e.path = []; e.pd = -1; e.zz = 0; e.read = 0; } };
  const crowd = () => G.elves.filter(e => e.job && e.job.k === 'arena'), side = (e, v) => (e.id * 7 + v.a.id + v.b.id) % 2 ? 'a' : 'b';
  const clear1 = () => { const v = ev(); if (!v) return; for (const f of [v.a, v.b]) { const u = get(f); if (u) { u.pd = -1; u.path = []; u.mv = 0; if (f.t === 'c') u.hold = 0; } } S().ev = null; for (const e of G.elves) if (e.job && (e.job.k === 'arena' || e.job.k === 'arfight')) e.job = null; };
  const stop = why => { if (!ev()) return; const c = A() ? mid(A()) : HC(); clear1(); if (why) say(why, 'warn', c.x, c.y); };

  /* ---------- Радость: из чего складывается ---------- */
  const joyOf = (v, near) => {
    const l = [['Зрелище', 4]], cs = [v.a, v.b].map(get); if (near) l.push(['Равный бой до последнего', 2]); if ([v.a, v.b].some((f, k) => f.t === 'c' && cs[k] && (cs[k].win || 0) >= CROWN)) l.push(['Бился любимец', 1]); if (v.m === 'death') l.push(['Бой насмерть', 1]);
    if ([v.a, v.b].some((f, k) => f.t === 'c' && cs[k] && cs[k].will <= 10)) l.push(['Сломленный бился вяло', -2]); let s = l.reduce((q, z) => q + z[1], 0); if (S().last > -1e8 && G.t - S().last < FRESH) { l.push(['Недавно уже бились', -s / 2]); s /= 2; } return { v: s, l };
  };
  const kill = z => { G.capt = G.capt.filter(q => q !== z); for (const e of G.elves) if (e.ord && (e.ord.k === 'cwill' || e.ord.k === 'cchase') && e.ord.id === z.id) e.ord = null; G.taint = Math.min(100, G.taint + 1); if (MODS.meat) MODS.meat.body(z); FX.push({ k: 'blood', x: z.x, y: z.y }); };
  const over = v => {
    const s = S(), w = v[v.win], l = v[v.win === 'a' ? 'b' : 'a'], U = get(w), L = get(l), c = mid(A()), nw = nameF(w), nl = nameF(l), J = joyOf(v, w.hp < 35), at = crowd().filter(e => e.job.at), dead = v.m === 'death' && l.t === 'c';
    for (const e of at) {
      if (dead && soft(e)) { feel(e, 'На арене убили пленника', -5, 3); continue; }
      let q = J.v; if (side(e, v) === v.win) q += 1; if (hasT(e, 'cruel')) q += 2; if (l.t === 'e' && hasT(e, 'proud')) q = -3; feel(e, l.t === 'e' && hasT(e, 'proud') ? 'Чужак побил эльфа' : 'Бой на арене', q, 3);
    }
    if (w.t === 'e') { U.hp = Math.max(Math.min(U.hp, 45), U.hp - (100 - w.hp) * .3); feel(U, 'Победа на арене', 5, 3); learnSk(U, 'guard', 25); } else { U.win = (U.win || 0) + 1; U.will = Math.min(100, U.will + 10); U.hurt = G.t + DAY * (w.hp < 35 ? 1 : .5); }
    if (l.t === 'e') { L.hp = Math.max(Math.min(L.hp, 40), L.hp - 35); feel(L, 'Проигрыш на арене', -3, 2); learnSk(L, 'guard', 25); }
    else { G.cons = Math.min(100, (G.cons || 0) + (dead ? 6 : 2)); const f = folk(L); G.hate[f] = Math.min(100, G.hate[f] + (dead ? 6 : 1)); if (dead) kill(L); else { L.los = (L.los || 0) + 1; L.will = Math.max(0, L.will - 10); L.hurt = G.t + DAY * 2; } }
    s.last = G.t; s.n++; s.sum = { y: year(), m: month(), w: nw, l: nl, d: dead ? 1 : 0, v: J.v, r: J.l, n: at.length }; const champ = w.t === 'c' && U.win === CROWN;
    say(`${nw}: победа на арене. ${dead ? `${nl} погиб.` : `${nl} ${l.t === 'e' && L.f ? 'сдалась' : 'сдался'}.`} Настроение зрителей: ${sgn(J.v)} на 3 месяца.`, 'good', c.x, c.y); if (champ) say(`${nw} победил трижды и стал любимцем рощи. Отпустите его, и настроение всех вырастет на 3.`, 'good', c.x, c.y);
    FX.push({ k: 'bloom', x: c.x, y: c.y, r: 3 }); clear1();
  };

  /* ---------- Ход боя ---------- */
  const CRY = ['Бей!', 'Моя ставка: {a}!', 'Моя ставка: {b}!', 'Как они неуклюжи!', 'Ещё!', 'Красиво упал!', 'Мой локоть, не толкайте!', 'И это называют боем?', 'Вставай, {b}!', 'Вставай, {a}!'], HEY = ['Ура!', '{w}!', 'Я же говорила!', 'Ещё бой!', 'Лучше любой баллады!'];
  const shout = (v, l) => { const at = crowd().filter(e => e.job.at); if (!at.length) return; const e = at[Math.floor(roll() * at.length)], t = l[Math.floor(roll() * l.length)].replace('{a}', nameF(v.a)).replace('{b}', nameF(v.b)).replace('{w}', v.win ? nameF(v[v.win]) : ''); FX.push({ k: 'talk', x: e.x, y: e.y, t: e.f ? t : t.replace('говорила', 'говорил') }); };
  const walkC = (z, x, y, dt, r) => { const k = z.k; z.k = 'capt'; const q = go(z, x, y, dt, r); z.k = k; return q; };
  const fight = dt => {
    const v = ev(); if (!v) return; if (!ready()) return stop(''); if (G.foes.length || G.alarm) return stop('Бой прерван: пришли чужаки. Пленники вернулись под замок.');
    const c = mid(A()), F = [v.a, v.b], U = F.map(get); if (U.some((u, k) => !u || u.st === 'run' || u.down || F[k].t === 'c' && deal(u) || F[k].t === 'e' && (!u.job || u.job.k !== 'arfight'))) return stop('Бой не состоялся: один из бойцов выбыл.');
    U.forEach((u, k) => { if (F[k].t === 'c') { u.hold = .5; u.hd = 0; u.job = null; } }); v.t += dt; v.cry -= dt;
    if (v.st === 'go') {
      let ok = 0; U.forEach((u, k) => { const x = c.x + (k ? 1 : -1), y = c.y + .2; F[k].t === 'e' ? go(u, x, y, dt, .3) : walkC(u, x, y, dt, .3); if (Math.hypot(u.x - x, u.y - y) < .8) { u.mv = 0; u.fl = k; ok++; } });
      call(); const all = crowd(), at = all.filter(e => e.job.at); if (v.t > 45 && ok < 2) return stop('Бой не состоялся: бойцы не дошли до арены.'); if (ok < 2 || at.length < all.length && v.t < 22) return; if (!at.length) { if (v.t > 45) stop('Бой не состоялся: смотреть никто не пришёл.'); return; }
      v.st = 'fight'; v.t = 0; v.th = Math.PI; v.cry = 1.5; return;
    }
    if (v.st === 'fight') {
      call(); if (v.cry <= 0) { v.cry = 4 + roll() * 3; shout(v, CRY); }
      if (v.plot && v.t > 4) { const l = U.slice(); clear1(); S().last = G.t; say('Бойцы сговорились и бросились на зрителей!', 'alert', c.x, c.y); MODS.captive.api.riot(l); return; }
      v.th += dt * .55; F.forEach((f, k) => {
        const u = U[k], g = F[1 - k], a = v.th + k * Math.PI, d = .95 - Math.max(0, f.lg || 0) * 1.6 + (f.bk > 0 ? f.bk : 0), x = c.x + Math.cos(a) * d, y = c.y + .2 + Math.sin(a) * d * .75, q = Math.min(1, dt * 7); u.x += (x - u.x) * q; u.y += (y - u.y) * q; u.mv = 1; u.fl = U[1 - k].x < u.x ? 1 : 0;
        if (f.lg > 0) f.lg -= dt; if (f.bk > 0) f.bk -= dt; f.cd -= dt; if (f.cd > 0 || v.win) return; f.cd = .95 + roll() * .5; f.lg = .22; u.sw = .2;
        if (roll() < .16) { FX.push({ k: 'txt', x: U[1 - k].x, y: U[1 - k].y - .4, t: 'мимо', c: '#e3dcec' }); return; } g.hp -= (7 + roll() * 11) * f.p; g.bk = .25; FX.push({ k: 'hit', x: U[1 - k].x, y: U[1 - k].y }); if (g.hp <= 0) { g.hp = 0; v.win = k ? 'b' : 'a'; }
      });
      if (v.win) { v.st = 'end'; v.t = 0; v.cry = .3; } return;
    }
    U.forEach((u, k) => { u.mv = 0; if (F[k].hp > 0) u.fl = U[1 - k].x < u.x ? 1 : 0; }); if (v.cry <= 0) { v.cry = 9; shout(v, HEY); } if (v.t > 4) over(v);
  };
  /* место зрителя: по кругу у края, второй ряд чуть дальше */
  const seat = (e, l) => { const c = mid(A()), n = l.indexOf(e), k = l.length, two = k > 14, r = two && n % 2 ? 3.35 : 2.75, a = Math.PI * (1.5 + 2 * (n + .5) / k); let x = c.x + Math.cos(a) * r, y = c.y + .15 + Math.sin(a) * r * .95; if (!pass(x | 0, y | 0)) { x = c.x + Math.cos(a) * 2.6; y = c.y + Math.sin(a) * 2.5; } return { x, y }; };
  /* сами устраивают раз в полгода: самая равная пара, только до сдачи */
  const auto = () => { const s = S(); if (!s.au || s.last + FRESH > G.t || !ready() || noFight()) return; const l = roster().filter(f => f.t === 'c' && !cant(f) && get(f).will != null && !get(f).nw); let b = null, bv = 9; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const d = Math.abs(might(l[i]) - might(l[j])); if (d < bv) { bv = d; b = [l[i], l[j]]; } } if (b) start(b[0], b[1], 'yield'); };

  MODS.arena = {
    on: ev, ready, no, put: put1, take: take1, spotFor, cells: cellsA, LAB, start, noFight, might, cant, roster, joyOf, get,
    /* пленник лечится после боя: спрашивает captive.js */
    hurt: z => z.hurt > G.t,
    init(g) { const s = g.arena ??= {}; s.a ??= null; s.ev ??= null; s.last ??= -1e9; s.au ??= 0; s.sum ??= null; s.rs ??= (g.seed | 0) ^ 0x5a17; s.n ??= 0; },
    /* зовёт street.js после своей разметки */
    mark() { if (A()) for (const i of cellsA(A().i)) if (!DV[i]) DV[i] = 3; },
    step(dt) { if (G.arena && G.arena.ev) fight(dt); },
    slow() { if (S().au) auto(); },
    freed(z) { if ((z.win || 0) >= CROWN) think('Любимца арены отпустили', 3, 3); },
    work: (e, w) => w === 'sing' && G.arena && G.arena.a ? job(e) : null,
    command(e, t) { if (t.t !== 'arena' || !A()) return null; if (A().p >= 1) return null; if (G.foes.length) return 'Сейчас не до этого'; A().no = 0; if (!job(e)) return 'Хор уже полон'; give(e, { k: 'arsing' }); return 'ok'; },
    obey: (e, o) => o.k === 'arsing' ? job(e) : null,
    run(e, j, dt, h) {
      if (j.k === 'arfight') { if (!ev()) h.fin(); return true; }
      if (j.k === 'arena') {
        const v = ev(); if (!v || !A()) { h.fin(); return true; } const l = crowd(), c = mid(A()), s = seat(e, l); j.w += dt; if (go(e, s.x, s.y, dt, .3) || j.w > 25 && Math.hypot(e.x - c.x, e.y - c.y) < 5) j.at = 1;
        if (j.at && !e.mv) { e.fl = c.x < e.x ? 1 : 0; if (v.st === 'end' || v.st === 'fight' && (e.id + Math.floor(v.t / 2)) % 4 === 0) e.singing = 1; } if (j.w > 40 && !j.at || j.w > 160) h.fin(); return true;
      }
      if (j.k !== 'arsing') return false; const t = A(), end = () => { if (e.ord && e.ord.k === 'arsing') e.ord = null; h.fin(); return true; }; if (!t || t.p >= 1 || G.foes.length) return end();
      const c = mid(t), l = choirA(), n = l.indexOf(e), a = Math.PI * (.5 + 2 * n / need()), x = c.x + Math.cos(a) * 2.4, y = c.y + Math.sin(a) * 2.3; j.T += dt; if (!j.at && !go(e, x, y, dt, .5)) { if (j.T > 60) { t.no = G.t + DAY * .5; return end(); } return true; }
      if (!j.at) { if (Math.hypot(e.x - c.x, e.y - c.y) > 4) { t.no = G.t + DAY; return end(); } j.at = 1; j.T = 0; } e.mv = 0; e.fl = c.x < e.x ? 1 : 0; const at = l.filter(q => q.job.at);
      if (at.length < need()) { if (j.T > 40) { t.no = G.t + DAY * .25; return end(); } return true; } j.T = 0; e.singing = 1; learnSk(e, 'sing', dt); t.p = Math.min(1, t.p + voice(e) * dt / LAB); if (t.p < 1) return true;
      t.y = year(); reocc(); FX.push({ k: 'bloom', x: c.x, y: c.y, r: 3 }); say('Арена выросла. Коснитесь её, чтобы выбрать бойцов.', 'good', c.x, c.y); return end();
    },
    jobn: { arsing: 'поёт арену', arena: 'смотрит бой', arfight: 'бьётся на арене' }
  };

  /* ---------- Рисунок ---------- */
  const INK = '#2e1a38', D2 = '#4a2c2c', DK = '#6b4630', MD = '#9a6840', LT = '#cf9c62', FLAG = ['#c8455c', '#4f86c6'];
  const oval = (c, x, y, a, b, f, s, w) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
  const pit = (c, x, y, s) => {
    oval(c, x, y + 4, 110, 106, 'rgba(24,14,34,.3)'); oval(c, x, y, 108, 103, DK, INK, 2.4); oval(c, x, y, 101, 96, MD); oval(c, x, y, 101, 96, null, LT, 1.4); oval(c, x, y, 88, 83, DK, D2, 2); oval(c, x, y, 84, 79, '#8a5b39'); oval(c, x, y, 84, 79, null, LT, 1.2);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; c.strokeStyle = 'rgba(46,26,56,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + Math.cos(a) * 72, y + Math.sin(a) * 67); c.lineTo(x + Math.cos(a) * 105, y + Math.sin(a) * 100); c.stroke(); }
    oval(c, x, y, 70, 65, D2, INK, 2); oval(c, x, y + 3, 65, 59, s === 3 ? '#e4e3e6' : '#dcb779'); oval(c, x, y + 6, 54, 46, s === 3 ? '#eeedf0' : '#e8c88e');
    for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 34) * 56; oval(c, x + Math.cos(a) * r, y + 4 + Math.sin(a) * r * .88, 1.6 + i % 3 * .5, 1, i % 2 ? 'rgba(140,96,52,.4)' : 'rgba(255,244,214,.6)'); }
    c.strokeStyle = 'rgba(140,96,52,.4)'; c.lineWidth = 1.8; for (const [a, b, d] of [[-24, -10, 15], [12, 20, 18], [20, -20, 11]]) { c.beginPath(); c.arc(x + a, y + b, d, .4, 1.7); c.stroke(); }
    const G1 = s === 3 ? ['#a9b9bd', '#dfe9ea'] : s === 2 ? ['#b3662b', '#e8a545'] : ['#3f7f47', '#83bd62']; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + .1, px = x + Math.cos(a) * 107, py = y + Math.sin(a) * 102; c.save(); c.translate(px, py); c.rotate(a + 1.57 + (i % 2 ? .5 : -.5)); oval(c, 0, 0, 4.6, 7, G1[0]); oval(c, -.6, -.8, 2.6, 4.6, G1[1]); c.restore(); }
  };
  /* шест с флажком стороны */
  const pole = (c, x, y, col, t) => {
    c.lineCap = 'round'; for (const [q, w] of [[INK, 7], [MD, 4.4]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 50); c.stroke(); } c.strokeStyle = LT; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 1, y - 2); c.lineTo(x - 1, y - 48); c.stroke();
    const w = Math.sin(t * 2 + x) * 2; c.beginPath(); c.moveTo(x + 2, y - 48); c.quadraticCurveTo(x + 10, y - 50 + w, x + 19, y - 46 + w); c.lineTo(x + 14, y - 39 + w); c.lineTo(x + 19, y - 32 + w); c.quadraticCurveTo(x + 10, y - 33 + w, x + 2, y - 31); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); oval(c, x, y - 52, 4, 4, '#ffe08a', INK, 1.3); c.lineCap = 'butt';
  };
  const POLE = [[-2.35, -2.25, 0], [2.35, -2.25, 1], [-2.35, 2.35, 1], [2.35, 2.35, 0]], sprs = {}, SC1 = 2;
  const pitSpr = s => sprs[s] ||= (() => { const o = document.createElement('canvas'); o.width = o.height = 232 * SC1; const c = o.getContext('2d'); c.scale(SC1, SC1); pit(c, 116, 114, s); return o; })();
  const seenA = (V, x, y) => !(V.lv || x > V.x1 + 2 || x + W < V.x0 - 1 || y > V.y1 + 3 || y + W < V.y0 - 1);
  Object.assign(MODS.arena, {
    drawUnder(c, V) {
      const t = A(); if (!t) return; const x = X(t.i), y = Y(t.i), m = mid(t); if (!seenA(V, x, y)) return; const k = t.p >= 1 ? 1 : .35 + .55 * t.p, z = t.p >= 1 ? 1 : .55 + .45 * t.p; c.save(); c.globalAlpha = k; c.drawImage(pitSpr(V.s), m.x * T - 116 * z, m.y * T - 114 * z, 232 * z, 232 * z); c.restore();
      if (t.p < 1 || V.sel && V.sel.t === 'arena') { c.save(); if (t.p < 1) c.setLineDash([7, 6]); oval(c, m.x * T, m.y * T, 111, 106, null, '#ffe08a', 2); c.restore(); } if (ev()) V.lights.push([m.x, m.y, 6]); else if (t.p >= 1) V.lights.push([m.x, m.y, 3]);
    },
    drawL(c, V) { const t = A(); if (!t || t.p < 1 || !seenA(V, X(t.i), Y(t.i))) return; const m = mid(t); for (const [x, y, f] of POLE) V.L.push([m.y + y, () => pole(c, (m.x + x) * T, (m.y + y) * T, FLAG[f], V.time)]); },
    drawOver(c, V) {
      const v = ev(); if (!v || V.lv || v.st === 'go') return; [v.a, v.b].forEach((f, k) => { const u = get(f); if (!u) return; const [x, y] = V.lerp(u), px = x * T - 17, py = y * T - (u.k === 'orc' ? 66 : 54); c.fillStyle = INK; c.beginPath(); c.roundRect(px - 1.5, py - 1.5, 37, 8, 3); c.fill(); c.fillStyle = FLAG[k]; c.beginPath(); c.roundRect(px, py, Math.max(2, 34 * f.hp / 100), 5, 2); c.fill(); if (v.st === 'end' && f.hp > 0) { c.fillStyle = '#ffc24a'; c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); [[-8, 0], [-9, -9], [-4, -5], [0, -11], [4, -5], [9, -9], [8, 0]].forEach(([a, b], n) => n ? c.lineTo(x * T + a, py - 4 + b) : c.moveTo(x * T + a, py - 4 + b)); c.closePath(); c.fill(); c.stroke(); } });
    }
  });

  /* ---------- Экран ---------- */
  let th = ''; const thumb = () => th ||= (() => { const o = document.createElement('canvas'), c = o.getContext('2d'); o.width = 144; o.height = 168; c.scale(.62, .62); c.translate(116, 150); pit(c, 0, 0, 1); for (const [x, y, f] of POLE) pole(c, x * T, y * T, FLAG[f], 1); return o.toDataURL(); })();
  const U = { a: null, b: null, m: 'yield' }, btn = (a, v, t, k, off) => `<button data-m="arena" data-a="${a}" data-v="${v}"${k ? ` class="${k}"` : ''}${off ? ' disabled' : ''}>${t}</button>`, same = (a, b) => a && b && a.t === b.t && a.id === b.id, key = f => f.t + ':' + f.id;
  const tidy = () => { for (const k of ['a', 'b']) if (U[k] && !get(U[k])) U[k] = null; if (!U.a && U.b) { U.a = U.b; U.b = null; } };
  const pickF = f => { tidy(); if (same(U.a, f)) { U.a = U.b; U.b = null; } else if (same(U.b, f)) U.b = null; else if (!U.a) U.a = f; else if (f.t === 'e' && U.a.t === 'e') U.a = f; else U.b = f; };
  const INFO = 'Пленники бьются, вся роща смотрит.', score = u => u.win || u.los ? ` Побед: ${u.win || 0}, поражений: ${u.los || 0}.` : '', P100 = f => Math.round(might(f) * 100);
  const row = f => { const u = get(f), c = cant(f), on = same(U.a, f) || same(U.b, f); return `<button class="rel${on ? ' sel' : ''}" data-m="arena" data-a="pick" data-v="${key(f)}"${c && !on ? ' disabled' : ''}><span>${f.t === 'e' ? `${u.n}, эльф` : MODS.captive.who(u)}<small>${c ? `${c}.` : f.t === 'e' ? `Дозор: ${u.sk.guard | 0}. Бьётся только до сдачи.` : `Воля: ${Math.round(u.will ?? 80)}.${score(u)}`}</small></span><b>Сила: ${P100(f)}</b></button>`; };
  const last = () => { const q = S().sum; return q ? `<div class="card flat"><h3>Прошлый бой</h3><small>${q.w} и ${q.l}. Победа: ${q.w}.${q.d ? ` ${q.l} погиб.` : ''}\nЗрителей: ${q.n}.\n${q.r.map(z => `${z[0]}: ${sgn(z[1])}.`).join('\n')}\nНастроение зрителей: ${sgn(q.v)} на 3 месяца.</small></div>` : ''; };
  const goSel = C => { C.setLv(0); C.open(''); const m = mid(A()); C.lookAt(m.x, m.y + .5); C.sel = { t: 'arena' }; C.repaint(); };
  const known = () => !!(A() || G.capt.length || G.cages && G.cages.length);
  MODS.arena.ui = {
    build() { return !known() ? '' : `<button class="card" data-m="arena" data-a="${A() ? 'see' : 'put'}"><img src="${thumb()}" alt=""><h3>Арена</h3><small>${INFO}\nНастроение зрителей: от +4 до +8 на 3 месяца.\nБои: не чаще раза в 3 месяца.</small><span class="m">${A() ? 'Уже есть. Показать' : `Место: 7 на 7 без углов. Хор: ${need()}. Труд: ${labour(LAB / UNIT)}`}</span></button>`; },
    capt(z) { if (z.n || !ready()) return ''; const f = { t: 'c', id: z.id }, c = cant(f); return `<h3 style="margin-top:10px">Арена</h3><p>Сила: ${P100(f)}.${score(z)}${(z.win || 0) >= CROWN ? '\nЛюбимец рощи. Если отпустить, настроение всех: +3.' : ''}${c ? `\n${c}.` : ''}</p><div class="row">${btn('send', key(f), 'Выставить на бой', '', c || ev())}</div>`; },
    act(a, v, C) {
      const t = A(), [k, id] = String(v).split(':'), f = { t: k, id: +id };
      if (a === 'put') { if (t) return goSel(C); C.setLv(0); const s = spotFor(C.cam.x, C.cam.y) || spotFor(N / 2, N / 2) || [Math.round(C.cam.x) - 3, Math.round(C.cam.y) - 3]; C.startPut({ m: 'mod', mod: 'arena', w: W, h: W, px: s[0], py: s[1], at: { x: s[0] + R, y: s[1] + R } }); return; }
      if (!t) return; if (a === 'see') return goSel(C); if (a === 'pick') { pickF(f); C.repaint(); return; } if (a === 'send') { tidy(); if (!same(U.a, f) && !same(U.b, f)) pickF(f); return goSel(C); }
      if (a === 'mode') { U.m = v === 'death' ? 'death' : 'yield'; C.repaint(); return; } if (a === 'auto') { S().au = S().au ? 0 : 1; C.repaint(); return; }
      if (a === 'go') { tidy(); const r = start(U.a, U.b, U.m); if (r) return r; U.a = U.b = null; C.toast('Роща идёт смотреть бой', 'good'); C.repaint(); return; }
      if (a === 'sing') { const l = G.elves.filter(q => !q.down && !deaf(q) && !(q.job && q.job.k === 'arsing')).sort((p, q) => q.sk.sing - p.sk.sing || p.id - q.id); let n = 0; for (const e of l) { if (choirA().length + n >= need()) break; if (MODS.arena.command(e, { t: 'arena' }) === 'ok') n++; } if (!n) return G.foes.length ? 'Сейчас не до этого' : 'Хор уже полон'; C.toast('Хор идёт петь арену', 'good'); return; }
      if (a === 'rm') C.sure('Убрать арену?', t.p < 1 ? 'Песня пропадёт.' : 'Корни уйдут в землю. Чтобы вернуть арену, её придётся петь заново.', 'Убрать', () => { take1(); C.open(''); });
    },
    hit(p) { const t = A(); if (!t || [G.elves, G.foes, G.animals, G.capt].some(l => l.some(u => u.y < N && Math.hypot(u.x - p.x, u.y - .5 - p.y) < .6))) return null; const m = mid(t); return Math.hypot(p.x - m.x, p.y - m.y) < 3.4 ? { t: 'arena' } : null; },
    sel(s) {
      const t = A(); if (s.t !== 'arena' || !t) return null; const bar = window.ELF.ctx.bar;
      if (t.p < 1) return ['Арена', `${bar('Готово', t.p * 100, 100, '#ffe08a')}<p>${t.no > G.t ? 'Хор не собрался. Попробует позже.' : G.foes.length ? 'Ждёт конца набега.' : `Поют: ${choirA().length} из ${need()}.`}</p><div class="row">${btn('sing', '', 'Позвать хор', 'go')}${btn('rm', '', 'Отменить')}</div>`];
      const v = ev(); if (v) return ['Арена', `<p>${v.st === 'go' ? 'Зрители собираются.' : v.st === 'end' ? `Победа: ${nameF(v[v.win])}.` : v.m === 'death' ? 'Бой насмерть.' : 'Бой до сдачи.'}\nЗрителей: ${crowd().length}.</p>${[v.a, v.b].map((f, k) => bar(nameF(f), f.hp, 100, FLAG[k])).join('')}`];
      tidy(); const l = roster(), el = [U.a, U.b].some(f => f && f.t === 'e'), n = noFight(), r = n || noFight(U.a, U.b, U.m), two = [U.a, U.b].every(f => f && f.t === 'c');
      return ['Арена', `<p>${INFO}</p>${last()}<h3>Бойцы</h3>${l.length ? l.map(row).join('') : ''}${G.capt.some(z => !z.n) ? '' : '<small class="lock">Пленников нет. Их берут в набегах, включив «Брать живыми».</small>'}<h3 style="margin-top:10px">Условие</h3><div class="row">${btn('mode', 'yield', 'До сдачи', U.m === 'yield' ? 'sel' : '')}${btn('mode', 'death', 'Насмерть', U.m === 'death' ? 'sel' : '')}</div><p>${U.m === 'yield' ? `Проигравший лечится 2 месяца.\nЗлость его народа: +1.` : `Проигравший пленник погибает, его разделают на мясо.${el ? ' Эльф только сдаётся.' : ''}\nНастроение зрителей: ещё +1.\n«Чистая душа» и «Друг зверей»: −5.\nСкверна: +1.\nЗлость его народа: +6.`}${two && U.m && get(U.a).will > 60 && get(U.b).will > 60 && folk(get(U.a)) === folk(get(U.b)) ? '\nОба упрямы и одного народа: могут сговориться и напасть.' : ''}</p><div class="row">${btn('go', '', 'Начать бой', 'go', r)}</div>${r ? `<small class="lock">${r}.</small>` : ''}<div class="card flat"><h3>Раз в полгода сами</h3><small>Роща сама выставит двух пленников с близкой силой, до сдачи.</small><div class="row">${btn('auto', '', S().au ? 'Устраивают сами: да' : 'Устраивают сами: нет', S().au ? 'sel' : '')}</div></div><details><summary>Как это работает</summary><p>Зрелище: +4.\nРавный бой до последнего: +2.\nБился любимец, 3 победы и больше: +1.\nСломленный боец, воля до 10: −2.\nПрошлый бой меньше полугода назад: радость вдвое меньше.\nУгадал победителя: +1.\nЖестокосердный: +2.\nПобедитель: воля +10. Проигравший: воля −10.</p></details><div class="row">${btn('rm', '', 'Убрать арену')}</div>`];
    },
    putInfo(p) { const e = no(p.x, p.y, 1); return e ? { bad: e, t: 'Арена', d: `${e}.` } : { bad: '', t: 'Арена', d: `Вырастить здесь? Хор: ${need()}. Труд: ${labour(LAB / UNIT)}.` }; },
    confirm(p, C) { const e = put1(p.x, p.y); if (e) { C.toast(e, 'bad'); return false; } C.note(294, .4, .06); C.toast('Место для арены намечено. Хор придёт сам.', 'good'); return true; },
    putDraw(c, p, mark) { const e = no(p.x, p.y); for (const [x, y] of SHAPE) if (inb(p.x + x, p.y + y)) mark(p.x + x, p.y + y, e ? 'rgba(255,91,77,.45)' : 'rgba(255,224,138,.4)', e ? '#ff5b4d' : '#ffe08a'); c.save(); c.globalAlpha = .75; c.drawImage(pitSpr(season()), (p.x + R) * T - 116, (p.y + R) * T - 114, 232, 232); c.restore(); }
  };
}
