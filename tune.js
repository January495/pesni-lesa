/* Песни леса: сила песни (по статье Фабрикаторе, 29.12.2026: песня должна меняться от того, что вокруг).
   air()      время года и погода: весна ×1,15, зима ×0,7 (как было раньше), дождь ×1,1, гроза ×0,85.
   age(cs)    старые деревья (t.g от OLD) под зданием: до ×1,15 по доле старых среди клеток cs.
   near(e)    кто-то ещё поёт в пяти шагах: стены, мебель и вещи делаются на 20% быстрее, от двух певцов на 30%.
   Дело hum: эльф поёт рядом с мастером. Зовёт игрок из карточки комнаты (e.ord {k:'hum',id,u}) или сам эльф на досуге.
   Общую случайность модуль не тратит, в сохранении ничего своего не держит, кроме e.hm: до какого времени эльф не напевает сам. */
{
  const OLD = 1.5, R = 5, LAST = 14, CRAFT = ['craft', 'art', 'cook'], AT = ['shop', 'weave', 'smelt', 'art', 'melt', 'csew'], lvl = u => u.y / N | 0;
  const wx = () => G.wx && G.wx.on && G.wx.k === 'storm' ? ['Гроза', .85] : G.rain > 0 ? ['Дождь', 1.1] : null, sea = () => season() === 0 ? ['Весна', 1.15] : season() === 3 ? ['Зима', .7] : null;
  const air = () => [sea(), wx()].reduce((a, q) => q ? a * q[1] : a, 1);
  const share = cs => { let n = 0, o = 0; for (const i of cs || []) { const t = G.tree[i]; if (t && !t.o) { n++; if (t.g >= OLD) o++; } } return n ? o / n : 0; }, age = cs => 1 + .15 * share(cs);
  const cellsAt = b => b.k === 'room' || b.up ? [] : cells(b.k, b.x, b.y).map(([x, y]) => ix(x, y));
  const near = e => { let n = 0; for (const q of G.elves) if (q !== e && q.singing && !q.down && lvl(q) === lvl(e) && Math.hypot(q.x - e.x, q.y - e.y) < R) n++; return n ? n > 1 ? 1.3 : 1.2 : 1; };
  const pct = v => `${v > 1 ? '+' : '−'}${Math.abs(Math.round((v - 1) * 100))}%`;
  /* строки для карточки: сила и из чего она сложилась */
  const text = cs => { const a = age(cs), l = [sea(), wx(), a > 1.001 ? [cs.length > 1 ? 'Старые деревья' : 'Старое дерево', a] : null].filter(Boolean); return l.length ? `Сила песни: ${Math.round(air() * a * 100)}%.\n${l.map(q => `${q[0]}: ${pct(q[1])}.`).join('\n')}` : 'Сила песни: 100%.\nСильнее весной, в дождь и у старых деревьев.'; };
  const works = q => !q.down && !q.mv && q.job && AT.includes(q.job.k);
  const inRoom = (b, q) => q.job && q.job.id === b.id && (q.job.k === 'shop' || q.job.k === 'room') && !q.down, hums = b => G.elves.filter(e => e.ord && e.ord.k === 'hum' && e.ord.id === b.id);
  const shopOf = b => b.st === 'done' && b.as && ['kitchen', 'loom', 'carve', 'amber', 'rune', 'vines'].some(k => b.as[k]) || b.st === 'done' && b.it.some(q => q.p < 1);
  const spot = (x, y) => { let p = null, d = 1e9; for (let a = -2; a < 3; a++) for (let c = -2; c < 3; c++) { const X = Math.floor(x) + a, Y = Math.floor(y) + c, l = Math.hypot(X + .5 - x, Y + .5 - y); if (l > 1 && l < d && Y >= 0 && pass(X, Y)) { d = l; p = { x: X + .5, y: Y + .5 }; } } return p; };

  /* ---------- Песня дозору: по приказу двое певцов встают за стрелками, и те бьют чаще (near). Приказ e.ord {k:'wsong'} ---------- */
  const bards = () => G.elves.filter(e => e.ord && e.ord.k === 'wsong'), enemies = () => G.foes.filter(f => !f.flee && !f.out);
  const guards = () => G.elves.filter(e => !e.down && e.job && (e.job.k === 'fight' || e.job.k === 'guard' || e.job.k === 'post') && !(e.ord && e.ord.k === 'wsong'));
  const front = e => { let r = null, d = 1e9; for (const q of guards()) { if (lvl(q) !== lvl(e)) continue; const v = Math.min(...enemies().map(f => hyp(f, q)), 40) + hyp(e, q) * .3; if (v < d) { d = v; r = q; } } return r; };
  const war = e => enemies().length && !(e.ord && e.ord.k === 'wsong') && bards().length ? near(e) : 1;
  /* Дозорное древо слышит песню так же, как стрелки */
  const tow = c => bards().length ? near({ x: c.x, y: c.y + 1 }) : 1, towers = () => done('tower').map(ctr);
  const warNo = () => !enemies().length ? 'Враг ещё не пришёл' : G.alarm === 2 ? 'Все укрылись' : bards().length ? '' : G.elves.some(canBard) ? '' : 'Свободных певцов нет: нужны работа «Пение» от 1 и здоровье от 50';
  const fallen = e => G.elves.find(q => q !== e && q.down && !hot(q) && !G.elves.some(z => z !== e && z.job && z.job.k === 'rescue' && z.job.id === q.id));
  const canBard = e => e.pr.sing > 0 && e.pr.guard < 3 && e.hp > 50 && !e.ord && !refuse(e);
  const warOn = () => { const no = warNo(); if (no) return no; if (bards().length) { for (const e of bards()) freeOrd(e); return ''; } const l = G.elves.filter(canBard).sort((p, q) => (p.pr.guard === 3) - (q.pr.guard === 3) || voice(q) - voice(p)).slice(0, G.elves.length > 3 ? 2 : 1); for (const e of l) give(e, { k: 'wsong' }); return ''; };

  /* ---------- Спевшиеся: трижды допели песню вместе. rel(a, b).sg счёт, 3 и больше: вместе песня на 15% сильнее ---------- */
  const PAIR = 3, sang = (a, b) => (rel(a, b.id).sg || 0) >= PAIR, pals = e => G.elves.filter(q => q !== e && sang(e, q));
  const duo = l => { for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (sang(l[i], l[j])) return 1.15; return 1; };
  const sung = l => { const nw = []; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { const a = l[i], b = l[j], p = rel(a, b.id), q = rel(b, a.id); p.sg = q.sg = (p.sg || 0) + 1; if (p.sg === PAIR) { p.r = Math.min(35, p.r + 5); q.r = Math.min(35, q.r + 5); nw.push([a, b]); } } if (nw.length) say(`${nw.length > 1 ? `Спелись новые пары: ${nw.length}` : `${nw[0][0].n} и ${nw[0][1].n} спелись`}. Когда они поют вместе, песня сильнее на 15%.`, 'good', nw[0][0].x, nw[0][0].y); };

  /* ---------- Чистая песня: великий ритуал (третья ступень) поёт подобранный хор. Три условия: запевала от 12, три спевшиеся пары, ни одной ссоры ---------- */
  const LEAD = 12, NP = 3, great = (k, r) => r === 2 && !WARR.includes(k) && !RITUAL[k].vic && RITUAL[k].mana[2] > 0;
  const pure = l => { let n = 0; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (sang(l[i], l[j]) && rel(l[i], l[j].id).pc !== year()) n++; const a = Math.max(0, ...l.map(e => e.sk.sing | 0)), f = feuds(l); return { a, n, f, ok: (a >= LEAD) + (n >= NP) + !f }; };
  const back = (k, pd) => Math.round((pd ?? manaOf(k, 2)) * .3);
  const clean = (r, l) => {
    if (!great(r.k, r.r) || !l.length) return; const q = pure(l); if (q.ok < 2) { if (G.foes.length) return; const t = l.filter(e => e.mal < 40); for (const e of t) e.mal = Math.min(40, e.mal + 5); say(`Хор пел вразнобой: ${[q.a < LEAD && 'нет сильного запевалы', q.n < NP && 'мало спевшихся пар', q.f && 'в хоре ссора'].filter(Boolean).join(', ')}. Истощение певцов: +5.`, 'warn'); return; }
    if (q.ok < 3) return; const m = Math.max(0, Math.min(back(r.k, r.pd), manaCap() - G.mana)); G.mana += m; think('Чистая песня', 3, 2); say(`Песня вышла чистой. Настроение +3. ${m >= 1 ? `Маны вернулось: ${Math.round(m)}.` : back(r.k, r.pd) < 1 ? 'Ману за хор отдало тело, возвращать нечего.' : 'Запас маны и так полон.'}`, 'good'); G.st.pure = (G.st.pure || 0) + 1; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (sang(l[i], l[j])) rel(l[i], l[j].id).pc = rel(l[j], l[i].id).pc = year();
  };

  MODS.tune = {
    great, pure, clean, LEAD, NP,
    /* подобрать хор великого ритуала: запевала, затем те, кто с ним спелся и ни с кем не в ссоре */
    tuneUp(l) { const r = l.slice().sort((p, q) => q.sk.sing - p.sk.sing), o = r.length ? [r.shift()] : []; while (r.length) { let b = 0, bs = -1e9; r.forEach((e, i) => { const s = voice(e) + Math.min(3, pals(e).filter(q => l.includes(q) && rel(e, q.id).pc !== year()).length) * .4 + o.reduce((n, q) => n + (sang(e, q) && rel(e, q.id).pc !== year() ? .8 : 0) - (feud(e, q) ? 2 : 0), 0) - (e.zz && e.rest < 60 ? 1 : 0); if (s > bs) { bs = s; b = i; } }); o.push(r.splice(b, 1)[0]); } return o; },
    /* строка у кнопки великого ритуала и ход хора */
    pureTip: (k, r) => great(k, r) ? `Чистая песня вернёт ману: ${back(k)}.\nДля неё нужны: запевала с пением ${LEAD}, новых спевшихся пар: ${NP}, хор без ссор.` : '',
    pureNow: l => { if (!l.length) return 'Хор ещё не собрался. Нажмите «Созвать хор».'; const q = pure(l); return `Запевала с пением ${LEAD}: ${q.a >= LEAD ? 'есть' : 'нет'}.\nНовых спевшихся пар: ${q.n} из ${NP}. Пара считается раз в год.\nСсор в хоре: ${q.f || 'нет'}.\n${q.ok > 2 ? 'Песня будет чистой.' : q.ok > 1 ? 'Ритуал пройдёт как обычно.' : 'Хор поёт вразнобой: истощение певцов +5.'}`; },
    /* с 4-го года поднятые тревогой, кто не в дозоре 3, бьют на 25% слабее; рядом с певцом в полную силу */
    green: e => G.alarm === 1 && grim() && G.raid0 && e.pr.guard < 3 && war(e) === 1 ? .75 : 1,
    /* кто лучше понимает зверей, тот ведёт их в бой: урон ручных +3% за ступень умения «Звери», у «Друга зверей» ещё +10% */
    beastHit: () => 1 + Math.max(0, ...G.elves.filter(e => !e.down).map(e => e.sk.beast * .03 + (hasT(e, 'kind') ? .1 : 0))),
    war, tow, warOn, warNo, bards, duo, pairs: () => G.elves.reduce((n, a, i) => n + G.elves.slice(0, i).filter(b => sang(a, b)).length, 0), sung, pals, sang,
    drawOver(c, V) {
      const S = G.elves.filter(e => e.singing && !e.down && e.job); if (S.length < 2) return; c.save(); c.lineWidth = 2;
      for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) { const a = S[i], b = S[j]; if (a.job.id !== b.job.id || a.job.k !== b.job.k || lvl(a) !== lvl(b) || (V.up || 0) !== lvl(a) || hyp(a, b) > 9 || !sang(a, b)) continue; const y0 = lvl(a) * N, X = (a.x + b.x) / 2 * T, Y = ((a.y + b.y) / 2 - y0 - 1.5) * T; c.strokeStyle = `rgba(255,216,122,${.45 + .25 * Math.sin((V.time || 0) * 3)})`; c.beginPath(); c.moveTo(a.x * T, (a.y - y0 - .9) * T); c.quadraticCurveTo(X, Y, b.x * T, (b.y - y0 - .9) * T); c.stroke(); }
      c.restore();
    },
    OLD, air, age, near, text, old: share, cellsAt, song: b => air() * age(cellsAt(b)),
    spd: (e, w) => CRAFT.includes(w) && e.job && AT.includes(e.job.k) && !e.mv ? near(e) : 1,
    /* досуг: подпеть тому, кто рядом мастерит */
    idle(e) {
      if (!(e.pr.sing > 0) || e.mute > G.t || e.hm > G.t || G.foes.length || G.alarm) return null; e.hm = G.t + DAY * .2;
      const q = G.elves.find(q => q !== e && works(q) && lvl(q) === lvl(e) && Math.hypot(q.x - e.x, q.y - e.y) < 22 && near(q) === 1 && !G.elves.some(z => z.job && z.job.k === 'hum' && z.job.to === q.id)); return q ? { k: 'hum', to: q.id, t: LAST } : null;
    },
    obey(e, o) {
      if (o.k === 'wsong') { if (!enemies().length || G.alarm === 2 || e.hp < 40) { e.ord = null; return null; } const d = fallen(e); return d ? { k: 'rescue', id: d.id, w: 0 } : { k: 'wsong' }; }
      if (o.k !== 'hum') return null; const b = byId(G.blds, o.id), w = b && G.elves.find(q => q !== e && inRoom(b, q)); if (w) o.u = G.t; else if (o.u == null) o.u = G.t;
      if (!b || G.t - o.u > DAY) { e.ord = null; return null; } return { k: 'hum', id: b.id, to: w ? w.id : 0, t: LAST };
    },
    run(e, j, dt, h) {
      if (j.k === 'wsong') {
        if (!enemies().length || G.alarm === 2 || e.hp < 40) { e.ord = null; h.fin(); return true; } if (fallen(e)) { h.fin(); return true; }
        const q = front(e), tw = q ? null : towers().sort((a, b) => Math.min(...enemies().map(f => hyp(f, a))) - Math.min(...enemies().map(f => hyp(f, b))))[0], c = q || tw || (G.rally ? G.rally : { x: N / 2, y: N / 2 + 2 }), f = enemies().sort((a, b) => hyp(a, c) - hyp(b, c))[0], L = Math.max(.1, hyp(f, c)), k = 2.6 + (e.id % 2) * .8, x = c.x - (f.x - c.x) / L * k + (e.id % 3 - 1) * .7, y = c.y - (f.y - c.y) / L * k;
        const at = pass(x | 0, y | 0) ? { x, y } : c; if (hyp(e, at) > 1.6) { go(e, at.x, at.y, dt, .6); if (!q && !tw || hyp(e, c) > R - .6) return true; }
        else e.mv = 0; e.singing = 1; learnSk(e, 'sing', dt * .5); return true;
      }
      if (j.k !== 'hum') return false; if (G.foes.length) { h.fin(); return true; }
      const w = j.to && byId(G.elves, j.to), b = j.id && byId(G.blds, j.id); j.t -= dt; j.T = (j.T || 0) + dt;
      if (j.t < 0 || j.T > 60 || !w && !b || w && !b && (!w.job || !AT.includes(w.job.k))) { h.fin(); return true; }
      const c = w && !w.mv ? w : b ? { x: b.cx, y: b.cy } : null; if (!c) { e.mv = 0; return true; }
      if (!j.p1 || Math.hypot(j.cx - c.x, j.cy - c.y) > 2) { const p = spot(c.x, c.y); if (!p) { h.fin(); return true; } j.p1 = p; j.cx = c.x; j.cy = c.y; }
      if (!go(e, j.p1.x, j.p1.y, dt, .5) && Math.hypot(e.x - c.x, e.y - c.y) > 2.6) { j.t += dt; return true; }
      e.mv = 0; e.singing = 1; e.fl = c.x < e.x ? 1 : 0; learnSk(e, 'sing', dt * .5); return true;
    },
    jobn: { hum: 'поёт рядом с мастером', wsong: 'поёт дозору' },
    ui: {
      elf(e) { const l = pals(e), h = G.elves.map(q => q === e ? null : [q, rel(e, q.id).sg || 0]).filter(q => q && q[1] > 0 && q[1] < PAIR).sort((a, b) => b[1] - a[1])[0]; return (l.length ? '' : h ? `<p>Поют вместе: ${h[0].n}, ${h[1]} из ${PAIR}.\nПосле ${PAIR} песен вместе: сила песни +15%.</p>` : '') + (l.length ? `<p>Спелись: ${l.map(q => q.n).join(', ')}.\nВместе песня сильнее на 15%.</p>` : ''); },
      /* карточка комнаты: позвать певца к мастерам */
      card(b) {
        if (!shopOf(b)) return ''; const l = hums(b), B = (a, t, k) => `<button ${k ? `class="${k}" ` : ''}data-m="tune" data-a="${a}" data-v="${b.id}">${t}</button>`;
        return `<div class="card flat"><h3>Песня рядом</h3><small>${l.length ? `Поёт: ${l.map(e => e.n).join(', ')}.` : 'Пока рядом поёт эльф, вещи и мебель делают быстрее.'}\nОдин певец: +20%. Двое: +30%.</small><div class="row">${l.length < 2 ? B('call', 'Позвать певца', l.length ? '' : 'go') : ''}${l.length ? B('free', 'Отпустить') : ''}</div></div>`;
      },
      act(a, v, C) {
        const b = byId(G.blds, +v); if (!b) return; if (a === 'free') { for (const e of hums(b)) freeOrd(e); C.repaint(); return; }
        if (a === 'call') {
          if (G.foes.length) return 'Сейчас не до песен'; const l = G.elves.filter(e => !refuse(e) && !(e.ord) && !inRoom(b, e)).sort((p, q) => (q.pr.sing > 0) - (p.pr.sing > 0) || voice(q) - voice(p)); if (!l.length) return 'Свободных певцов нет';
          const no = give(l[0], { k: 'hum', id: b.id, u: G.t }); if (no) return no; C.toast(`${l[0].n} будет петь рядом. Если месяц нет работы, уйдёт ${l[0].f ? 'сама' : 'сам'}.`, 'good'); C.repaint();
        }
      }
    }
  };
}
