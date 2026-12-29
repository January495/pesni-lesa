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

  MODS.tune = {
    OLD, air, age, near, text, old: share, cellsAt, song: b => air() * age(cellsAt(b)),
    spd: (e, w) => CRAFT.includes(w) && e.job && AT.includes(e.job.k) && !e.mv ? near(e) : 1,
    /* досуг: подпеть тому, кто рядом мастерит */
    idle(e) {
      if (!(e.pr.sing > 0) || e.mute > G.t || e.hm > G.t || G.foes.length || G.alarm) return null; e.hm = G.t + DAY * .2;
      const q = G.elves.find(q => q !== e && works(q) && lvl(q) === lvl(e) && Math.hypot(q.x - e.x, q.y - e.y) < 22 && near(q) === 1 && !G.elves.some(z => z.job && z.job.k === 'hum' && z.job.to === q.id)); return q ? { k: 'hum', to: q.id, t: LAST } : null;
    },
    obey(e, o) {
      if (o.k !== 'hum') return null; const b = byId(G.blds, o.id), w = b && G.elves.find(q => q !== e && inRoom(b, q)); if (w) o.u = G.t; else if (o.u == null) o.u = G.t;
      if (!b || G.t - o.u > DAY) { e.ord = null; return null; } return { k: 'hum', id: b.id, to: w ? w.id : 0, t: LAST };
    },
    run(e, j, dt, h) {
      if (j.k !== 'hum') return false; if (G.foes.length) { h.fin(); return true; }
      const w = j.to && byId(G.elves, j.to), b = j.id && byId(G.blds, j.id); j.t -= dt; j.T = (j.T || 0) + dt;
      if (j.t < 0 || j.T > 60 || !w && !b || w && !b && (!w.job || !AT.includes(w.job.k))) { h.fin(); return true; }
      const c = w && !w.mv ? w : b ? { x: b.cx, y: b.cy } : null; if (!c) { e.mv = 0; return true; }
      if (!j.p1 || Math.hypot(j.cx - c.x, j.cy - c.y) > 2) { const p = spot(c.x, c.y); if (!p) { h.fin(); return true; } j.p1 = p; j.cx = c.x; j.cy = c.y; }
      if (!go(e, j.p1.x, j.p1.y, dt, .5) && Math.hypot(e.x - c.x, e.y - c.y) > 2.6) { j.t += dt; return true; }
      e.mv = 0; e.singing = 1; e.fl = c.x < e.x ? 1 : 0; learnSk(e, 'sing', dt * .5); return true;
    },
    jobn: { hum: 'поёт рядом с мастером' },
    ui: {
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
