/* Песни леса: переноска урожая и порядок на складе.
   G.pan остаётся счётом всей еды. Здесь учёт, где она лежит: полки комнаты b.fs { вид: сколько }, кучи у грядок H().h, остальное у Сердца и в старых закромах.
   Комната-склад: b.pr важность (0 в последнюю очередь, 2 обычная, 3 сначала сюда), b.no1 { вид: 1 } что сюда не класть.
   Пока в роще нет ни одной готовой полки, урожай уходит сразу к Сердцу, как раньше. */
{
  const X = i => i % N, Y = i => i / N | 0, CARRY = 30, MIN = 15, NM = { grain: 'колос', berry: 'ягоды', shroom: 'грибы', moon: 'корень', wild: 'дикое', fruit: 'яблоки', milk: 'молоко', flesh: 'плоть', ...FOOD2 };
  const H = () => G.hl || (G.hl = { h: [], m: {} }), sum = o => { let n = 0; for (const k in o || {}) n += o[k]; return n; };
  const capR = b => b.st === 'done' && !b.bait ? b.it.reduce((s, q) => s + (q.p >= 1 && MODS.room.IT[q.k].food || 0), 0) : 0;
  const rooms = () => G.blds.filter(b => b.k === 'room' && b.st === 'done' && b.as && b.as.food && !b.bait && MODS.crown.ok(b)), prOf = b => b.pr ?? 2, room1 = b => capR(b) - sum(b.fs);
  /* раскладку не ведём, пока нет ни полок, ни куч; еда в засыпанной норе всё ещё считается */
  const none = () => !H().h.length && !rooms().length && !G.blds.some(b => b.fs && sum(b.fs) > 0);
  const laid = k => H().h.reduce((s, h) => s + (h.k === k ? h.n : 0), 0) + G.blds.reduce((s, b) => s + (b.fs && b.fs[k] || 0), 0);
  /* еду едят и портят через G.pan; убыль снимается со всех мест поровну */
  function sync() {
    const L = H(); for (const k of new Set([...Object.keys(L.m), ...Object.keys(G.pan)])) { const a = L.m[k] || 0, b = G.pan[k] || 0; if (b < a) { const f = a > 0 ? b / a : 0; for (const h of L.h) if (h.k === k) h.n *= f; for (const q of G.blds) if (q.fs && q.fs[k]) q.fs[k] *= f; } L.m[k] = b; }
    L.h = L.h.filter(h => h.n > .3); for (const q of G.blds) if (q.fs) { const c = capR(q), s = sum(q.fs); if (s > c) for (const k in q.fs) q.fs[k] *= c / s; for (const k in q.fs) if (q.fs[k] < .05) delete q.fs[k]; }
  }
  const pool = k => Math.max(0, (G.pan[k] || 0) - laid(k)), poolAll = () => Object.keys(G.pan).reduce((s, k) => s + pool(k), 0), poolCap = () => foodCap() - MODS.room.cap('food');
  /* куда нести: важность, потом близость; «в последнюю очередь» только при полном Сердце */
  function dest(k, x, y, over, flat) {
    let r = null, bp = over, bd = 1e9; for (const b of rooms()) { const p = prOf(b); if (flat && b.lv || b.no1 && b.no1[k] || p < bp || p <= over || !p && poolAll() < poolCap()) continue; const inc = haulers().reduce((s, e) => s + (e.job.to === b.id ? e.job.n || CARRY : 0), 0); if (room1(b) - inc < MIN) continue; const d = Math.hypot(b.cx - x, flatY(b.cy) - flatY(y)) + (b.lv ? 6 : 0); if (p > bp || d < bd) { bp = p; bd = d; r = b; } } return r;
  }
  const slaveK = e => e.will != null, haulers = () => [...G.elves, ...G.capt].filter(e => e.job && e.job.k === 'haul');
  function heapJob(e) {
    const T = haulers(); let r = null, bd = 1e9; for (const h of H().h) { if (h.no > G.t || T.filter(q => q !== e && q.job.h === h.id && !q.job.ph).length * CARRY >= h.n) continue; const b = dest(h.k, X(h.i), Y(h.i), -1, slaveK(e)), d = Math.hypot(X(h.i) - e.x, Y(h.i) - e.y); if (slaveK(e) && h.i >= NN) continue; if (d < bd && (b || poolAll() < poolCap())) { bd = d; r = { k: 'haul', h: h.id, f: 0, to: b ? b.id : 0, kd: h.k, w: 0 }; } } return r;
  }
  /* в свободное время один эльф перекладывает запас туда, где важность выше */
  function sortJob(e) {
    if (haulers().length) return null; const P = [[0, 1, G.blds[0].x + 1, G.blds[0].y + 1, pool], ...rooms().filter(b => !(slaveK(e) && b.lv)).map(b => [b.id, prOf(b), b.cx, b.cy, k => b.fs && b.fs[k] || 0])];
    for (const [id, p, x, y, at] of P) for (const k of Object.keys(G.pan).sort((a, b) => ROT[b] - ROT[a])) { if (at(k) < MIN) continue; const b = byId(G.blds, id), d = dest(k, x, y, b && b.no1 && b.no1[k] ? -1 : p, slaveK(e)); if (d && d.id !== id) return { k: 'haul', h: 0, f: id, to: d.id, kd: k, w: 0 }; } return null;
  }
  const spot = (b, e) => { if (!b) { const c = ctr(G.blds[0]); return { x: c.x, y: c.y + 1.2 }; } let r = null, bd = 1e9; for (const q of b.it) if (q.k === 'shelf' && q.p >= 1) { const d = Math.hypot(X(q.i) - e.x, Y(q.i) - e.y); if (d < bd) { bd = d; r = q; } } return r ? { x: X(r.i) + .5, y: Y(r.i) + .5 } : ctr(b); };
  const drop1 = (o, k, n) => { o[k] = (o[k] || 0) - n; if (o[k] < .05) delete o[k]; };

  MODS.haul = {
    /* дело для пленника и есть ли вообще куда носить */
    capt: z => G.foes.length || G.alarm ? null : H().h.length && heapJob(z) || (rooms().length ? sortJob(z) : null), shelves: () => rooms().some(b => !b.lv),
    test: { H, sync, pool, laid, sum, capR, dest },
    jobn: { haul: 'носит еду на склад' },
    /* урожай с грядки: в кучу рядом, если есть куда носить */
    reap(i, k, y) {
      if (!rooms().length) { addFood(k, y); return; } sync(); addFood(k, y); const L = H(); L.m[k] = G.pan[k]; const h = L.h.find(q => q.k === k && G.t - q.t < DAY && Math.hypot(X(q.i) - X(i), Y(q.i) - Y(i)) < 3);
      if (h) { h.t = (h.t * h.n + G.t * y) / (h.n + y); h.n += y; } else L.h.push({ id: G.nid++, i, k, n: y, t: G.t }); if (!L.s) { L.s = 1; say('Урожай сложен у грядки. Эльфы с работой «Сад» отнесут его на полки.', 'good', X(i) + .5, Y(i) + .5); }
    },
    slow(dt) { if (none()) { H().m = {}; return; } sync(); let c = 0; for (const h of H().h) if (G.t - h.t > DAY) { const n = Math.min(h.n, h.n * ROT[h.k] * 2 * dt / DAY); h.n -= n; G.pan[h.k] -= n; H().m[h.k] = G.pan[h.k]; c = 1; } if (c) sumFood(); },
    work(e, w) { return w === 'garden' && !G.foes.length && !G.alarm && H().h.length ? heapJob(e) : null; },
    idle(e) { return e.pr.garden > 0 && !G.alarm && rooms().length ? sortJob(e) : null; },
    run(e, j, dt, a) {
      if (j.k !== 'haul') return false; const mv = a.go || ((x, y, r) => go(e, x, y, dt, r)), to = j.to ? byId(G.blds, j.to) : null, h = j.h && H().h.find(q => q.id === j.h), fr = j.f ? byId(G.blds, j.f) : null; j.w += dt; const bad = () => { if (h) h.no = G.t + DAY / 2; a.fin(); return true; };
      if (G.foes.length || j.to && (!to || to.st !== 'done') || !j.ph && (j.h ? !h : j.f && !fr) || j.w > 50) return bad();
      if (!j.ph) {
        const p = h ? { x: X(h.i) + .5, y: Y(h.i) + .5 } : spot(fr, e); if (!mv(p.x, p.y, 1)) return true; sync(); const k = j.kd, n = Math.min(CARRY, h ? h.n : fr ? fr.fs && fr.fs[k] || 0 : pool(k), to ? Math.max(0, room1(to)) : CARRY); if (n < 1) return bad();
        if (h) { h.n -= n; if (h.n < .3) H().h = H().h.filter(q => q !== h); } else if (fr) drop1(fr.fs, k, n); j.n = n; j.ph = 1; j.w = 0; e.path = []; e.pd = -1; return true;
      }
      const p = spot(to, e); if (!mv(p.x, p.y, 1)) return true; sync();
      if (to) { const n = Math.min(j.n, room1(to), pool(j.kd)); if (n > 0) { to.fs = to.fs || {}; to.fs[j.kd] = (to.fs[j.kd] || 0) + n; FX.push({ k: 'txt', x: p.x, y: p.y - .8, t: '+' + Math.round(n), c: '#ffe9a8' }); } } a.fin(); return true;
    },
    /* вор берёт только то, что лежит в этом месте */
    at(b) { if (none()) return G.food; sync(); return b.k === 'room' ? sum(b.fs) : poolAll(); },
    rob(b, n) {
      if (none()) return takeFood(n); sync(); let q = n, got = 0; for (const k of Object.keys(G.pan).sort((a, b) => ROT[b] - ROT[a])) { const t = Math.min(q, b.k === 'room' ? b.fs && b.fs[k] || 0 : pool(k)); if (t <= 0) continue; if (b.k === 'room') drop1(b.fs, k, t); G.pan[k] -= t; H().m[k] = G.pan[k]; q -= t; got += t; } sumFood(); return got;
    },
    stone: () => G.blds.reduce((s, b) => s + (b.fs && b.fd === 'stone' ? sum(b.fs) : 0), 0),
    /* насколько полна полка q: полки заполняют по порядку */
    fill(b, q) { let s = sum(b.fs); for (const z of b.it) if (z.k === 'shelf' && z.p >= 1) { if (z === q) return s < 1 ? 0 : Math.max(1, Math.min(3, Math.ceil(s / 20 - .01))); s -= 60; } return 0; },
    ui: {
      act(a, v, C) { const s = C.sel, b = s && s.t === 'bld' && byId(G.blds, s.id); if (!b) return; if (a === 'pr') b.pr = +v; if (a === 'no') { b.no1 = b.no1 || {}; if (b.no1[v]) delete b.no1[v]; else b.no1[v] = 1; } },
      room(b) {
        const c = capR(b); if (!c) return ''; sync(); const K = Object.keys(NM).filter(k => k !== 'flesh' && !FOOD2[k] || G.pan[k] > 0), l = K.filter(k => b.fs && b.fs[k] >= .5), t = (a, v, n, on) => `<button data-m="haul" data-a="${a}" data-v="${v}" class="${on ? 'sel' : ''}" aria-pressed="${!!on}">${n}</button>`;
        return `<div class="card flat"><h3>На полках: ${Math.round(sum(b.fs))} из ${c}</h3><small>${l.length ? l.map(k => `${NM[k]} ${Math.round(b.fs[k])}`).join(', ') + '.' : 'Пусто. Еду приносят эльфы с работой «Сад».'}${b.fd === 'stone' ? '\nПорча на этих полках: −20%.' : ''}</small></div><div class="card flat"><h3>Когда нести сюда</h3><div class="row wrap">${t('pr', 3, 'Сначала', prOf(b) === 3)}${t('pr', 2, 'Обычно', prOf(b) === 2)}${t('pr', 0, 'Последним', !prOf(b))}</div><h3>Что класть</h3><div class="row wrap">${K.map(k => t('no', k, NM[k][0].toUpperCase() + NM[k].slice(1), !(b.no1 && b.no1[k]))).join('')}</div></div>`;
      },
      stock() { if (!rooms().length && !H().h.length) return ''; sync(); const h = sum(H().h.map(q => q.n)); return `<div class="card flat"><h3>Где лежит еда</h3><small>У Сердца и в закромах: ${Math.round(poolAll())}.\nНа полках: ${Math.round(G.blds.reduce((s, b) => s + sum(b.fs), 0))} из ${MODS.room.cap('food')}.\nУ грядок: ${Math.round(h)}.${h >= 1 ? '\nЧерез месяц под открытым небом портится втрое быстрее.' : ''}</small></div>`; },
      hit(p) { const h = H().h.find(q => Math.hypot(X(q.i) + .5 - p.x, Y(q.i) + .5 - p.y) < .6); return h && !G.elves.some(e => Math.hypot(e.x - p.x, e.y - .5 - p.y) < .5) ? { t: 'heap', id: h.id } : null; },
      sel(s) { if (s.t !== 'heap') return null; const h = H().h.find(q => q.id === s.id); if (!h) return ['Корзина', '<p>Уже унесли.</p>']; const l = Math.max(0, DAY - (G.t - h.t)) / DAY * 30 | 0; return ['Корзина с урожаем', `<p>${NM[h.k]}: ${Math.round(h.n)}.\n${l ? `Начнёт портиться через ${l} дн.` : 'Портится втрое быстрее обычного.'}\nНа полки носят эльфы с работой «Сад».</p>`]; }
    }
  };

  /* ---------- Рисунок ---------- */
  const FC = { grain: '#e9c75a', berry: '#c02c50', shroom: '#b5532f', moon: '#cfd6ff', wild: '#d8573c', fruit: '#e0483a', milk: '#fff', flesh: '#8c2f3a' };
  const bask = k => spr('hbask' + k, 32, 28, c => { el(c, 16, 24, 12, 3.5, 'rgba(40,24,44,.25)'); for (const [x, y] of [[9, 13], [16, 11], [23, 13], [12, 9], [20, 9], [16, 7]]) el(c, x, y, 4.4, 3.8, FC[k] || '#e9c75a'); c.fillStyle = '#8a5a34'; c.beginPath(); c.moveTo(4, 13); c.lineTo(28, 13); c.lineTo(24, 25); c.lineTo(8, 25); c.fill(); c.strokeStyle = '#c08a54'; c.lineWidth = 1.5; for (const y of [16, 20]) { c.beginPath(); c.moveTo(5, y); c.lineTo(27, y); c.stroke(); } });
  const blit = (c, s, x, y, k) => { c.drawImage(s, x * T - 16 * k, y * T - 22 * k, 32 * k, 28 * k); };
  MODS.haul.drawL = (c, V) => {
    for (const h of H().h) { const x = X(h.i), y = Y(h.i); if (x < V.x0 - 1 || x > V.x1 + 1 || y < V.y0 - 1 || y > V.y1 + 1) continue; V.L.push([y + .7, () => { if (h.n > 30) blit(c, bask(h.k), x + .15, y + .6, .8); blit(c, bask(h.k), x + .55, y + .75, .9); }]); }
    for (const e of haulers()) if (e.job.ph) V.L.push([e.y + .02, () => blit(c, bask(e.job.kd), e.x + (e.fl ? -.28 : .28), e.y - .15, .62)]);
  };
}
