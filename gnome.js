/* Песни леса: под корнями. Гномы-углежоги роют ход к норе или древнему дереву; одна пустота на карту. Правила: round4/levels.md, шаг 4.
   G.gn { t когда начнут следующий ход, n сколько ходов было, d: { k 'den' | 'tree', b номер норы, i клетка дерева, x, y выход, sx, sy откуда роют, t0, t1, n сколько гномов, a спросили ли, w 1 ход заплетён, 2 дозор ждёт у выхода }, p до какого времени мир, g ждём ли конца боя, k убито, m сколько вышло }
   G.vd { i клетка земли над пустотой, k 'stream' | 'old' | 'sleep', h намёк дан, f найдена, z 'song' | 'woke' чем кончилось со спящим }
   Своя случайность от зерна мира: общую судьбу старых партий не сдвигает. Гном это враг вне набега: G.raid0 остаётся 0. */
{
  const X = i => i % N, Y = i => (i / N | 0) % N, YEAR = DAY * 12, DIG = DAY, SAFE = YEAR * 8, FIRE = 14, ROB = 10, PAY = 40, ROOT = 25, LULL = 30, WAIT = DAY * .14;
  const hash = (a, b) => { let h = (G.seed | 0) * 69069 ^ a * 374761393 ^ b * 668265263; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, gnm = n => `${n} ${pl(n, 'гном', 'гнома', 'гномов')}`;
  /* лето года y: начало копать, пятый год самое раннее */
  const summer = (y, h) => (y - 1) * YEAR + DAY * (3 + h * 1.5);
  const S = () => G.gn || (G.gn = { t: summer(Math.max(5, year()) + (year() > 4 && month() > 3 ? 1 : 0) + (hash(1, 1) < .5 ? 0 : 1), hash(1, 2)), n: 0, d: null, p: 0, g: 0, k: 0, m: 0 });
  const later1 = () => { const s = S(); s.n++; s.t = summer(year() + (hash(s.n, 3) < .5 ? 3 : 4), hash(s.n, 4)); };
  const dens = () => G.blds.filter(b => b.k === 'room' && b.lv === 2 && b.st === 'done' && !b.cr && b.fl.length);
  const FOES = () => G.foes.filter(f => f.k === 'gnome');

  /* гном сделан из фигуры дровосека: меньше ростом, серый колпак и фонарь */
  FOE.gnome = { n: 'Гном-углежог', hp: 70, dmg: 14, spd: 1.2, c: 1.5, br: .5, h: 42, spr: fr => { const p = foeSpr('lumber', fr); return spr('fgnome' + fr, 36, 38, c => {
    c.drawImage(p, 0, 0, 33, 36); pth(c, 'M9 15Q12 1 18 0Q23 5 24 15Z', '#4a4658'); pth(c, 'M8 15h17', 0, '#2f2b3a', 2); el(c, 6, 27, 3, 3.6, '#ffd76a'); el(c, 6, 27, 1.4, 2, '#fff3c4'); }); } };

  /* ---------- Ход ---------- */
  /* цель: нора с едой, иначе самое старое дерево */
  function goal() {
    const D = dens().filter(b => MODS.haul.at(b) > 5); if (D.length) { const b = D[Math.floor(hash(S().n, 5) * D.length)]; return { k: 'den', b: b.id, x: b.cx, y: b.cy }; }
    let r = null, bv = -1; for (let i = 0; i < NN; i++) { const t = G.tree[i]; if (!t || t.f || !(t.g >= 2 || t.anc) || t.mem || t.vt || occ[i]) continue; const v = (t.anc ? 10 : 0) + Math.min(4, t.g) - Math.hypot(X(i) - N / 2, Y(i) - N / 2) / 40; if (v > bv) { bv = v; r = i; } }
    if (r == null) return null; let q = null, bd = 1e9; for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) { const x = X(r) + a, y = Y(r) + b; if (!inb(x, y) || !pass(x, y) || G.tree[ix(x, y)]) continue; const d = Math.abs(Math.hypot(a, b) - 2); if (d < bd) { bd = d; q = { x: x + .5, y: y + .5 }; } }
    return q && { k: 'tree', i: r, ...q };
  }
  const alive = d => d.k === 'den' ? dens().some(b => b.id === d.b) : !!G.tree[d.i];
  const what = d => d.k === 'den' ? byId(G.blds, d.b) ? `к норе «${MODS.room.api.name(byId(G.blds, d.b))}»` : 'к засыпанной норе' : G.tree[d.i] && G.tree[d.i].anc ? `к дереву «${G.tree[d.i].anc}»` : 'к старому дереву';
  const crew = () => { const w = power(); return Math.max(2, Math.min(5, Math.round(Math.min(w.cap, w.c) * .45 / FOE.gnome.c))); };
  function start() {
    const s = S(), q = goal(); if (!q) { s.t = G.t + YEAR; return; } const a = hash(s.n, 6) * 6.28, fast = G.vd && G.vd.f && G.vd.k === 'old', far = 11, y0 = flatY(q.y);
    s.d = { ...q, sx: Math.max(2, Math.min(N - 2, q.x + Math.cos(a) * far)), sy: Math.max(2, Math.min(N - 2, y0 + Math.sin(a) * far)), t0: G.t, t1: G.t + DIG * (fast ? .5 : 1), n: crew(), a: 0, w: 0 };
    say(`Под корнями стучат. Гномы-углежоги роют ход ${what(s.d)}. Гномов: ${s.d.n}. Выйдут через ${daysOf(s.d.t1 - G.t)}.`, 'alert', q.x, q.y); if (!G.gn1) { G.gn1 = 1; jot('Под корнями впервые услышали стук гномов.'); }
  }
  function out() {
    const s = S(), d = s.d; if (!alive(d)) { s.d = null; later1(); say('Гномы вышли к пустому месту и ушли назад.', 'good', d.x, d.y); return; }
    const b = d.k === 'den' && byId(G.blds, d.b), C = b ? b.fl.slice().sort((p, q) => Math.hypot(X(p) + .5 - d.x, Y(p) + .5 - flatY(d.y)) - Math.hypot(X(q) + .5 - d.x, Y(q) + .5 - flatY(d.y)) || p - q) : null;
    for (let i = 0; i < d.n; i++) { const a = i / d.n * 6.28, c = C && C[i % C.length]; let x = C ? X(c) + .5 : d.x + Math.cos(a) * .8, y = C ? Y(c) + .5 + N * 2 : d.y + Math.sin(a) * .8; if (!C && !pass(x | 0, y | 0)) { x = d.x; y = d.y; } G.foes.push({ id: G.nid++, k: 'gnome', x, y, sp: FOE.gnome.spd, hp: FOE.gnome.hp, cd: i * .3, got: 0, fac: 'gnome', ex: d.x, ey: C ? Y(C[0]) + .5 + N * 2 : d.y, ti: d.k === 'tree' ? d.i : null, cb: b ? b.id : 0, clb: b ? 2 : 0 }); }
    s.d = null; s.g = 1; s.k = 0; s.m = d.n; s.lost = 0; later1(); G.raid0 = 0; FX.push({ k: 'puff', x: d.x, y: d.y });
    say(`Гномы вышли из-под земли${b ? ' прямо в нору' : ''}. Их ${d.n}. ${b ? 'Им нужна еда.' : 'Они подожгут дерево.'}`, 'raid', d.x, d.y);
  }
  /* дозор собирается у выхода и ждёт */
  function meet(d) {
    const b = d.k === 'den' && byId(G.blds, d.b), E = G.elves.filter(e => !e.down && !e.zz && !e.ord && !e.pack && e.pr.guard > 1 && !(e.job && ['eat', 'rescue', 'douse', 'mend'].includes(e.job.k)));
    E.forEach((e, n) => { const c = b && b.fl[n % b.fl.length], a = n / E.length * 6.28; let x = b ? X(c) + .5 : d.x + Math.cos(a) * 2, y = b ? Y(c) + .5 + N * 2 : d.y + Math.sin(a) * 2; if (!b && !pass(x | 0, y | 0)) { x = d.x; y = d.y; } if (!e.job || e.job.k !== 'goto' || e.job.gn !== 1) e.job = { k: 'goto', x, y, t: WAIT, gn: 1 }; });
  }
  function over() {
    const s = S(); s.g = 0; G.alarm = 0; const m = s.m || 1; s.w = (s.w || 0) + 1;
    if (!s.lost) { G.fame = Math.min(100, G.fame + 2); G.stone_n = (G.stone_n || 0) + 3; think('Гномов прогнали под землю', 4, 2); say(`Гномы ушли ни с чем, ход засыпан. Убито: ${s.k} из ${m}. Слава +2, глыбы +3.`, 'good'); }
    else { think('Гномы хозяйничали у корней', -5, 3); say(`Гномы ушли своим ходом. ${s.lost < 0 ? 'Они подожгли дерево.' : `Унесли еды: ${Math.round(s.lost)}.`} Настроение −5 на 3 месяца.`, 'bad'); }
  }

  /* ---------- Бой ---------- */
  function foe(f, dt) {
    if (f.k !== 'gnome') return false; const s = S(); f.age = (f.age || 0) + dt;
    if (!f.flee && (s.k >= (s.m || 1) * FOE.gnome.br || f.age > DAY * .7 || G.elves.every(e => e.down) || f.b && !byId(G.blds, f.cb))) f.flee = 1;
    if (f.flee) { f.chop = 0; const near = Math.hypot(f.x - f.ex, f.y - f.ey) < 1.2; if (near || go(f, f.ex, f.ey, dt, 1.1) || f.age > DAY * 1.2) { f.dead = 1; if (f.loot) s.lost = Math.max(0, s.lost) + f.loot; G.foes = G.foes.filter(q => q !== f); FX.push({ k: 'puff', x: f.x, y: f.y }); if (!G.foes.length) endRaid(); } return true; }
    let t = null, td = 2.6; for (const e of G.elves) if (!e.down) { const d = hyp(e, f); if (d < td) { td = d; t = e; } } for (const e of G.ents) { const d = hyp(e, f); if (d < td) { td = d; t = e; } }
    if (t) { f.chop = 0; if (td > 1.15) go(f, t.x, t.y, dt, .6); else { f.mv = 0; if (f.cd <= 0) { f.cd = 1.5; f.fl = t.x < f.x ? 1 : 0; f.sw = .3; if (t.sk) hurtElf(t, FOE.gnome.dmg * MODS.runef.bite(f) * (.8 + rnd() * .4), 'gnome'); else { t.hp -= FOE.gnome.dmg * MODS.runef.bite(f); FX.push({ k: 'hit', x: t.x, y: t.y }); } } } return true; }
    if (f.cb) {
      const b = byId(G.blds, f.cb); if (!b || MODS.haul.at(b) < 1) { f.flee = 1; return true; } const q = b.it.find(z => z.k === 'shelf' && z.p >= 1), c = q ? q.i : b.fl[0]; const x = X(c) + .5, y = Y(c) + .5 + N * 2;
      if (Math.hypot(x - f.x, y - f.y) > 1.7 && !go(f, x, y, dt, 1.5)) return true; f.mv = 0; f.sw = .2; f.p = (f.p || 0) + dt; if (f.p > ROB) { const v = MODS.haul.rob(b, 10); f.loot = v; f.flee = 1; if (v >= .5) FX.push({ k: 'txt', x: f.x, y: f.y - .8, t: '−' + Math.round(v) + ' еды', c: '#ff9d8f' }); } return true;
    }
    const z = G.tree[f.ti]; if (!z || z.f) { f.flee = 1; return true; } const x = X(f.ti) + .5, y = Y(f.ti) + .85;
    if (Math.hypot(x - f.x, y - f.y) > 1.6 && !go(f, x, y, dt, 1.4)) return true; f.mv = 0; f.chop = 1; f.p = (f.p || 0) + dt * MODS.runef.chop(f); if (f.p > FIRE) { z.f = 1; s.lost = -1; say('Гномы подожгли старое дерево. Тушите, пока не сгорело.', 'alert', x, y); for (const q of FOES()) q.flee = 1; } return true;
  }

  /* ---------- Пустота ---------- */
  const VK = { stream: ['Подземный ручей', 'Вода холодит стены.\nГрибные грядки этой норы: зреют вдвое быстрее.\nМана: +2 в месяц.'], old: ['Старый ход гномов', 'Кто-то ушёл отсюда давно и бросил добычу.\nУглежоги теперь роют к вам вдвое быстрее.'], sleep: ['Спящий под корнями', 'Большой зверь спит и дышит раз в день.'] };
  /* место выбирают, когда готова первая нора: под деревьями, куда достанут корни */
  function hide() {
    const A = MODS.crown.api, l = [], D = dens(); for (let i = 0; i < NN; i++) { const x = X(i), y = Y(i), h = Math.hypot(x - N / 2, y - N / 2); if (h < 6 || h > 22 || x < 4 || y < 4 || x > N - 5 || y > N - 5 || G.gr[i] !== 0 && G.gr[i] !== 1 || D.some(b => b.fl.some(c => Math.hypot(X(c) - x, Y(c) - y) < 5))) continue; let wet = 0; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const g = G.gr[ix(x + a, y + b)]; if (g === 2 || g === 3) wet = 1; } if (wet) continue; const n = A.sups(i).length; if (n) l.push([Math.min(3, n) - h / 12 + hash(i, 7) * 1.5, i]); }
    if (!l.length) return; l.sort((a, b) => b[0] - a[0]);
    /* нора 3 на 3 с пустотой внутри должна получиться уже сейчас */
    const fits = i => { for (const [a, b] of [[-1, -1], [-2, -1], [0, -1], [-1, -2], [-1, 0], [-2, -2], [0, 0], [-2, 0], [0, -2]]) { const fl = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) fl.push(i + a + x + (b + y) * N); const o = A.plan({ fl, co: [], ov: {}, sp: 'oak', lv: 2, wl: 'b', rm: 'grib' }); if (!o.err && !o.bare.length && o.vt != null) return true; } return false; }, z = l.slice(0, 60).find(q => fits(q[1])); if (!z) return; const i = z[1]; G.vd = { i, k: ['stream', 'old', 'sleep'][Math.floor(hash(2, 9) * 3)], h: 1 };
    say('Рядом под землёй пусто: стены отвечают эхом. Место отмечено на уровне «Корни». Проройте туда нору.', 'good', X(i) + .5, Y(i) + .5 + N * 2);
  }
  const inV = b => !!G.vd && b.lv === 2 && [...b.fl, ...b.ps].some(c => c % NN === G.vd.i);
  function find1() {
    const v = G.vd; v.f = G.t; const [n, d] = VK[v.k], x = X(v.i) + .5, y = Y(v.i) + .5 + N * 2; jot(`Под корнями нашли: ${n.toLowerCase()}.`);
    if (v.k === 'old') { G.stone_n = (G.stone_n || 0) + 8; if (G.sh) G.sh.amber = (G.sh.amber || 0) + 2; G.know += 30; say('Найден старый ход гномов. Глыбы +8, янтарь +2, знания +30. Углежоги теперь роют к вам вдвое быстрее.', 'good', x, y); }
    else say(`Найдено: ${n.toLowerCase()}. ${d.split('\n').slice(1).join(' ') || 'Выберите нору, чтобы решить, что с ним делать.'}`, 'good', x, y);
  }
  ASK.gnomes = { x: 1, t: 'Стук под корнями', d: () => { const d = S().d; return d ? `Гномы-углежоги роют ход ${what(d)}.\nГномов: ${d.n}. Выйдут через ${daysOf(d.t1 - G.t)}.` : ''; }, o: [
    [`Заплести ход корнями<small>мана −${ROOT}, гномов вдвое меньше</small>`, () => { const d = S().d; if (!d) return; G.mana -= ROOT; d.n = Math.max(1, Math.floor(d.n / 2)); d.w = 1; say(`Корни сдавили ход. Гномов теперь: ${d.n}.`, 'good', d.x, d.y); }, () => G.mana < ROOT ? `Нужно маны: ${ROOT}, есть ${G.mana | 0}` : ''],
    [`Откупиться едой<small>еда −${PAY}, слава −3, гномы уйдут</small>`, () => { const d = S().d; if (!d) return; takeFood(PAY); G.fame = Math.max(0, G.fame - 3); S().d = null; later1(); say(`Гномы взяли еду и ушли. Еда −${PAY}, слава −3.`, '', d.x, d.y); }, () => G.food < PAY ? `Нужно еды: ${PAY}, есть ${G.food | 0}` : ''],
    ['Встретить у выхода<small>за 4 дня до выхода туда соберутся эльфы с дозором 2 и 3</small>', () => { const d = S().d; if (d) d.w = 2; }]] };
  ASK.sleeper = { x: 1, t: 'Спящий под корнями', d: 'Зверь величиной с дом. Он спит здесь дольше, чем живёт роща.', o: [
    [`Спеть ему колыбельную<small>мана −${LULL}, гномы боятся его сна и не придут 8 лет</small>`, () => { if (!G.vd) return; G.mana -= LULL; G.vd.z = 'song'; const s = S(); s.p = G.t + SAFE; s.d = null; s.t = Math.max(s.t, s.p); say('Спящему спели. Гномы не придут 8 лет.', 'good'); }, () => G.mana < LULL ? `Нужно маны: ${LULL}, есть ${G.mana | 0}` : ''],
    ['Разбудить и проводить<small>знания +40, слава +5, настроение −4 на 3 месяца</small>', () => { if (!G.vd) return; G.vd.z = 'woke'; G.know += 40; G.fame = Math.min(100, G.fame + 5); think('Земля дрожала под ногами', -4, 3); say('Спящий проснулся и ушёл в холмы. Знания +40, слава +5.', 'good'); }],
    ['Не трогать<small>решить можно позже</small>', () => { }]] };

  MODS.gnome = {
    foe, wet: b => !!(G.vd && G.vd.f && G.vd.k === 'stream') && inV(b),
    slain(f) { if (f.k === 'gnome') S().k++; },
    step() { if (!G.gn) return; const s = G.gn; if (s.g && !FOES().length) over(); if (s.d && G.t >= s.d.t1 && !G.foes.length) out(); },
    slow(dt) {
      const s = S(), v = G.vd; if (!s.d && !s.g && G.t >= s.t && !G.foes.length) { if (G.t > s.t + DAY * 3) s.t += YEAR; else start(); }
      if (s.d && !s.d.a && alive(s.d) && askFree(1)) { s.d.a = 1; G.ask = 'gnomes'; FX.push({ k: 'ask' }); }
      if (s.d && s.d.w === 2 && alive(s.d) && !G.foes.length && s.d.t1 - G.t < WAIT) meet(s.d);
      /* поиск места дорогой: перебирает сотни замыслов норы, поэтому раз в четверть месяца, а не на каждом шаге */
      if (!v) { const q = Math.floor(G.t / DAY * 4); if (s.hm !== q && dens().length && !G.foes.length) { s.hm = q; hide(); } } else if (!v.f && dens().some(inV)) find1(); else if (v.f && v.k === 'stream' && dens().some(inV)) addMana(2 * dt / DAY);
    },
    plaque: () => { const d = G.gn && G.gn.d; return d ? [{ t: `Гномы роют ход: выйдут через ${daysOf(Math.max(0, d.t1 - G.t))}`, c: 'bad', go: 'at:' + (ix(d.x | 0, flatY(d.y) | 0) + (d.k === 'den' ? NN * 2 : 0)) }] : []; },
    card(b) {
      if (!inV(b) || !G.vd.f) return ''; const v = G.vd, [n, d] = VK[v.k];
      return `<div class="card flat"><h3>${n}</h3><small>${v.z === 'song' ? 'Он спит под вашу песню.\nГномы не придут 8 лет после песни.' : v.z ? 'Он ушёл в холмы. Осталась тёплая яма.' : d}</small>${v.k === 'sleep' && !v.z ? '<div class="row"><button class="go" data-m="gnome" data-a="wake">Решить, что с ним делать</button></div>' : ''}</div>`;
    },
    /* взрытая земля тянется от начала хода к выходу, выход отмечен красным; пустота видна на уровне корней */
    drawUnder(c, V) {
      const d = G.gn && G.gn.d, lv = V.lv | 0; if (d && lv !== 1) {
        const p = Math.max(0, Math.min(1, (G.t - d.t0) / (d.t1 - d.t0))), y1 = flatY(d.y), n = 14; for (let q = 0; q <= n * p; q++) { const k = q / n, x = d.sx + (d.x - d.sx) * k + Math.sin(q * 2.1) * .35, y = d.sy + (y1 - d.sy) * k + Math.cos(q * 1.7) * .3; el(c, x * T, y * T, 13, 8, 'rgba(58,38,30,.55)'); el(c, x * T - 2, y * T - 4, 9, 5, '#8a6246'); }
        c.strokeStyle = '#ff5b4d'; c.lineWidth = 3; c.setLineDash([7, 5]); c.beginPath(); c.arc(d.x * T, y1 * T, 26 + Math.sin(V.time * 4) * 3, 0, 7); c.stroke(); c.setLineDash([]);
      }
      const v = G.vd; if (v && lv === 2 && !v.f) { const x = X(v.i) * T + 16, y = Y(v.i) * T + 16; el(c, x, y, 24, 18, 'rgba(20,12,30,.8)'); c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.ellipse(x, y, 28 + Math.sin(V.time * 2) * 2, 21, 0, 0, 7); c.stroke(); c.setLineDash([]); }
    },
    at: p => { const v = G.vd; return v && !v.f && Math.hypot(p.x - X(v.i) - .5, p.y - Y(v.i) - .5) < 1.1 ? { t: 'void' } : null; },
    ui: { act(a, v, C) { if (a === 'wake' && G.vd && G.vd.f && !G.vd.z) { if (G.ask) return 'Сначала ответьте на другой вопрос'; G.ask = 'sleeper'; C.open(''); } } },
    t: { S, start, out, goal, hide, inV, find1, dens, crew, VK }
  };
}
