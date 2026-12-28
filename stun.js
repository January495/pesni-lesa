/* Песни леса: тактика боя «Брать живыми» и судьба оглушённых (просьба Егора, 28.12.2026).
   Тактика одна на всю рощу, действует, пока её не сменят: G.alive 1 (хранит captive.js). Эльфы бьют слабее, упавший враг чаще оглушён, а не убит.
   G.stun { l: [{ id, k, x, y, na имя, t когда закончился бой, d: '' ждёт решения | 'cage' нести в плен, no: до какого времени не браться, by: кто несёт }], n всего оглушено }
   После боя игрок решает судьбу каждого: в плен, на еду или отпустить. Общую случайность модуль тратит, только когда берут живыми. */
{
  const CHANCE = .75, SOFT = .8, WAKE = DAY, HOME = 2, ROOM = 2, LIFT = 2;
  const S = () => G.stun, at = id => S().l.find(q => q.id === id), who = q => MODS.captive.who(q), folk = q => q.k === 'lumber' || q.k === 'xbow' ? 'lumber' : 'goblin', kindE = e => hasT(e, 'pure') || hasT(e, 'kind');
  const banned = () => MODS.years.no('hands'), can = f => HUM.includes(f.k) && !f.nm && !banned();
  const cages = () => G.cages.filter(c => c.st === 'done'), inC = c => G.capt.filter(z => z.cg === c.id).length;
  /* мест в плену: два у Сердца и по два в клетке; кого уже решили нести, считаем */
  const free = () => Math.max(0, HOME + ROOM * cages().length - G.capt.filter(z => !z.n).length - S().l.filter(q => q.d === 'cage').length);
  const waits = () => S().l.filter(q => !q.d), busy = () => G.foes.length ? 'Сначала отбейте набег' : '';
  const noCage = q => banned() || (q.d === 'cage' || free() ? '' : 'Мест для пленных нет: нужна корневая клетка'), noMeat = () => banned() || (G.meat.on ? '' : 'Разделка выключена: меню «Сад», «Запасы»');
  const drop = q => { S().l = S().l.filter(z => z !== q); for (const e of G.elves) if (e.job && e.job.k === 'stake' && e.job.id === q.id) e.job = null; };
  const target = () => { const c = cages().find(c => inC(c) < ROOM); return c ? { x: c.x + 1, y: c.y + 2.3 } : { x: N / 2 - 1.5, y: N / 2 + 2.8 }; };
  const job = e => {
    if (G.foes.length || !S().l.length) return null; let b = null, bd = 1e9;
    for (const q of S().l) { if (q.d !== 'cage' || q.no > G.t || G.elves.some(z => z !== e && z.job && z.job.k === 'stake' && z.job.id === q.id)) continue; const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; b = q; } }
    return b && { k: 'stake', id: b.id, T: 0 };
  };
  /* ближайшие свободные идут сразу, остальных разберут по важности работ */
  const send = () => {
    if (G.foes.length) return []; const l = S().l.filter(q => q.d === 'cage'), out = [];
    for (const q of l) { const e = G.elves.filter(e => !deaf(e) && !e.down && !e.ord && !(e.job && ['sleep', 'eat', 'rescue', 'sing', 'lie', 'stake'].includes(e.job.k))).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]; if (!e || out.length > 2) break; give(e, { k: 'stake' }); out.push(e); }
    return out;
  };

  /* ---------- Решения игрока ---------- */
  const cage = q => { const no = noCage(q); if (no) return no; q.d = 'cage'; q.no = 0; return ''; };
  const eat = l => { const no = noMeat(); if (no) return no; for (const q of l) { drop(q); FX.push({ k: 'blood', x: q.x, y: q.y }); MODS.meat.fall(q, 0); } for (const e of G.elves) if (kindE(e)) feel(e, 'Добили беззащитных', -3, 2); jot(`Оглушённых добили на еду: ${l.length}.`); return ''; };
  const loose = q => { drop(q); FX.push({ k: 'puff', x: q.x, y: q.y }); };
  const release = l => { for (const q of l) { loose(q); G.hate[folk(q)] = Math.max(0, G.hate[folk(q)] - 3); } for (const e of G.elves) if (kindE(e)) feel(e, 'Оглушённых отпустили', 3, 2); jot(`Оглушённых отпустили: ${l.length}. Злость их народа: −3 за каждого.`); };

  MODS.stun = {
    at, free, waits, cage, eat, release, can, CHANCE,
    /* враг упал от удара: true, если он жив и лежит оглушённый */
    take(f, d) {
      if (!G.alive || d > 9000 || !can(f) || f.y >= N || !pass(f.x | 0, f.y | 0) || rnd() >= CHANCE) return false;
      const q = { id: G.nid++, k: f.k, x: f.x, y: f.y, t: G.t, d: '', no: 0, by: 0 }; who(q); S().l.push(q); S().n++; FX.push({ k: 'txt', x: f.x, y: f.y - .8, t: 'Оглушён', c: '#ffe08a' }); return true;
    },
    hit: (e, f) => G.alive && can(f) ? SOFT : 1,
    init(g) { const s = g.stun ??= {}; s.l ??= []; s.n ??= 0; },
    raided() { const n = waits().length; if (n) say(`Оглушено врагов: ${n}. Решите их судьбу: взять в плен, пустить на еду или отпустить.`, 'warn', S().l[0].x, S().l[0].y); },
    slow() {
      const l = S().l; if (!l.length) return; if (G.foes.length) { for (const q of l) q.t = G.t; return; }
      for (const q of l) if (q.by && !G.elves.some(e => e.id === q.by && e.job && e.job.k === 'stake' && e.job.id === q.id)) q.by = 0;
      /* без решения лежит месяц, выбранный в плен ждёт носильщика втрое дольше */
      const up = l.filter(q => !q.by && G.t - q.t > WAKE * (q.d ? 3 : 1)); if (!up.length) return; for (const q of up) loose(q); say(up.length > 1 ? `Оглушённые очнулись и ушли: ${up.length}.` : `${who(up[0]).split(',')[0]} очнулся и ушёл.`, 'warn', up[0].x, up[0].y);
    },
    work: (e, w) => G.stun && G.stun.l.length && (w === 'guard' || w === 'craft' || w === 'beast' || w === 'garden') ? job(e) : null,
    command(e, t) { if (t.t !== 'stun') return null; const q = at(t.id); if (!q) return null; const r = busy() || cage(q); if (r) return r; give(e, { k: 'stake', id: q.id }); return 'ok'; },
    obey(e, o) { if (o.k !== 'stake') return null; const q = o.id && at(o.id); if (o.id && !G.foes.length && q && q.d === 'cage' && !q.by) return { k: 'stake', id: q.id, T: 0 }; const j = o.id ? null : job(e); if (!j) e.ord = null; return j; },
    run(e, j, dt, h) {
      if (j.k !== 'stake') return false; const q = at(j.id), end = () => { if (q) q.by = 0; if (e.ord && e.ord.k === 'stake' && e.ord.id) e.ord = null; h.fin(); return true; }, fail = () => { q.no = G.t + DAY * .3; return end(); };
      if (!q || q.d !== 'cage' || G.foes.length) return end(); j.T += dt; if (j.T > 90) return fail();
      if (!j.on) {
        if (!j.at) { if (!go(e, q.x + (e.id % 2 ? .6 : -.6), q.y + .1, dt, .7)) return true; if (Math.hypot(e.x - q.x, e.y - q.y) > 1.8) return fail(); j.at = 1; j.p = 0; }
        e.mv = 0; e.fl = q.x < e.x ? 1 : 0; j.p += dt; if (j.p < LIFT) return true; j.on = 1; q.by = e.id; e.pd = -1;
      }
      const p = target(), done = go(e, p.x, p.y, dt, .8); q.x = e.x; q.y = e.y; if (!done) return true; if (Math.hypot(e.x - p.x, e.y - p.y) > 2.5) return fail();
      S().l = S().l.filter(z => z !== q); G.capt.push({ id: q.id, k: q.k, x: q.x, y: q.y, na: q.na }); return end();
    },
    jobn: { stake: 'несёт пленника' },
    plaque() { const n = G.foes.length ? 0 : waits().length; return n ? `Оглушённые ждут решения: ${n}` : ''; }
  };

  /* ---------- Рисунок: лежит связанный, над головой кружат искры ---------- */
  MODS.stun.drawL = (c, V) => {
    if (V.lv) return; for (const q of S().l) {
      if (q.x < V.x0 - 2 || q.x > V.x1 + 2 || q.y < V.y0 - 2 || q.y > V.y1 + 2) continue; const e = q.by && byId(G.elves, q.by);
      V.L.push([e ? e.y + .05 : q.y - .3, () => {
        const p = foeSpr(q.k, 0), on = V.sel && V.sel.t === 'stun' && V.sel.id === q.id, [x, y] = e ? V.lerp(e) : [q.x, q.y], r = q.id % 2 ? 1.5 : -1.5, h = p.h * .46;
        c.save(); c.translate(x * T, y * T - (e ? 30 : 0)); if (!e) { c.beginPath(); c.ellipse(0, 4, h, 8, 0, 0, 7); c.fillStyle = 'rgba(24,26,52,.28)'; c.fill(); if (on || !q.d) { c.strokeStyle = on ? '#fff6e0' : '#ffe08a'; c.lineWidth = on ? 3 : 2; c.stroke(); } }
        c.save(); c.rotate(r); c.scale(.92, .92); c.drawImage(p, -p.w / 2, -p.h * .5, p.w, p.h); c.strokeStyle = '#5f8f4a'; c.lineWidth = 3; for (const k of [-.02, .16]) { c.beginPath(); c.moveTo(-9, p.h * k); c.lineTo(9, p.h * k + 2); c.stroke(); } c.restore();
        if (!e) for (let i = 0; i < 3; i++) { const a = (V.time || 0) * 2.4 + i * 2.1; c.fillStyle = '#ffe08a'; c.beginPath(); c.arc((q.id % 2 ? 1 : -1) * h * .75 + Math.cos(a) * 8, -13 + Math.sin(a) * 3, 2.2, 0, 7); c.fill(); }
        c.restore();
      }]);
    }
  };

  /* ---------- Экран ---------- */
  const B = (a, v, t, k, off) => `<button data-m="stun" data-a="${a}" data-v="${v}"${k ? ` class="${k}"` : ''}${off ? ' disabled' : ''}>${t}</button>`;
  const left = q => daysOf(Math.max(1, q.t + WAKE * (q.d ? 3 : 1) - G.t)), food = q => MODS.meat.FOODM[q.k];
  const fate = q => { const b = busy(), c = b || noCage(q), m = b || noMeat(); return `<small>${b ? 'Лежит оглушённый.' : q.d ? q.by ? 'Его несут в плен.' : `Ждёт, пока его унесут в плен. Очнётся через ${left(q)}.` : `Очнётся и уйдёт через ${left(q)}.`}</small><div class="row wil">${B('cage', q.id, 'В плен', q.d ? 'sel' : '', c)}${B('eat', q.id, `На еду: +${food(q)}`, '', m)}${B('free', q.id, 'Отпустить', '', b)}</div>${[...new Set([c, m])].filter(Boolean).map(t => `<small class="lock">${t}.</small>`).join('')}`; };
  const tactic = bare => { const no = G.alive ? '' : MODS.captive.aliveNo(); return `<div class="card flat">${bare === 1 ? '' : '<h3>Тактика боя</h3>'}<div class="row">${B('mode', 0, 'Бить насмерть', G.alive ? '' : 'sel')}${B('mode', 1, 'Брать живыми', G.alive ? 'sel' : '', no)}</div><small>${G.alive ? `Действует в каждом бою, пока не смените.\nШанс оглушить вместо смертельного удара: ${CHANCE * 100}%.\nУрон эльфов по тем, кого берут в плен: −${Math.round((1 - SOFT) * 100)}%.\nТроллей, Пилоходов, гномов и вожаков всегда бьют насмерть.` : 'Эльфы бьют в полную силу. В плен враги попадают редко и случайно.'}</small>${no ? `<small class="lock">${no}.</small>` : ''}</div>`; };
  const seen = () => !!(G.st.raids || G.warned || G.alive || G.foes.length || G.capt.length);
  const refresh = C => { if (C.sel && C.sel.t === 'stun' && !at(C.sel.id)) C.open(''); else C.repaint(); };
  MODS.stun.ui = {
    tactic, seen,
    page() {
      const l = S().l, w = waits(), b = busy(), f = free(), n = Math.min(f, w.length);
      if (!l.length) return ['Тактика боя', tactic(1) + '<small>Оглушённых сейчас нет. После боя здесь можно решить судьбу каждого: взять в плен, пустить на еду или отпустить.</small>']; return ['Оглушённые враги', `<div class="card flat"><h3>Ждут решения: ${w.length}</h3><small>Свободных мест в плену: ${f}.\nУ Сердца держат двоих, каждая клетка даёт ещё ${ROOM}.\nНа еду: «Чистая душа» и «Друг зверей» −3 на 2 месяца.\nОтпустить: злость их народа −3 за каждого.</small>${w.length > 1 ? `<div class="row wil">${B('allcage', '', n < w.length ? `В плен: ${n}` : 'Всех в плен', '', b || !n)}${B('alleat', '', 'Всех на еду', '', b || noMeat())}${B('allfree', '', 'Всех отпустить', '', b)}</div>` : ''}${b ? `<small class="lock">${b}.</small>` : ''}</div>${[...w, ...l.filter(q => q.d)].map(q => `<div class="card flat"><h3>${who(q)}</h3>${fate(q)}</div>`).join('')}${tactic()}`];
    },
    hit(p) { const l = S().l; if (!l.length || [G.elves, G.foes, G.animals, G.capt].some(z => z.some(u => Math.hypot(u.x - p.x, u.y - .5 - p.y) < .5))) return null; let b = null, bd = .75; for (const q of l) { const d = q.by ? 9 : Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = q; } } return b && { t: 'stun', id: b.id }; },
    sel(s) { if (s.t !== 'stun') return null; const q = at(s.id); if (!q) return null; return [who(q), `<p>Оглушён и связан лозой.</p>${fate(q)}${S().l.length > 1 ? `<div class="row"><button data-m="stun" data-a="page" data-pg="1">Все оглушённые: ${S().l.length}</button></div>` : ''}`]; },
    act(a, v, C) {
      if (a === 'mode') { const r = MODS.captive.setAlive(+v); if (r) return r; C.toast(G.alive ? 'Эльфы берут врагов живыми. Урон эльфов: −20%.' : 'Эльфы бьют насмерть.', 'good'); C.repaint(); return; }
      if (a === 'page') return; const b = busy(); if (b) return b; const q = at(+v), w = waits(); let r = '';
      const went = () => { const l = send(); C.toast(l.length ? `Несут в плен: ${l.map(e => e.n).join(', ')}` : 'Эльфы унесут его, когда освободятся', 'good'); };
      if (a === 'allcage') { for (const z of w.slice(0, free())) cage(z); went(); }
      else if (a === 'alleat') r = eat(w); else if (a === 'allfree') release(w);
      else if (!q) return; else if (a === 'cage') { if (q.d) return; r = cage(q); if (!r) went(); } else if (a === 'eat') r = eat([q]); else if (a === 'free') release([q]);
      if (r) return r; refresh(C);
    }
  };
}
