/* Песни леса: разделка. Павших врагов и мёртвых пленников разделывают на мясо, зверей не трогают (правило Егора, 28.12.2026).
   G.meat { on: 1 разделывать, l: [{ id, k, x, y, t, no, c: 1 пленник }] тела на земле, hs: [месяц, сколько злости добавлено], n всего разделано, say: 1 подсказка показана }
   Мясо это G.pan.flesh, портится быстро. Общую случайность модуль не трогает. */
{
  const FOODM = { goblin: 10, bow: 10, torch: 10, lumber: 20, xbow: 20, gnome: 15, orc: 30, troll: 60 }, LIE = DAY, CUT = 6, MAX = 30, ANGER = 5;
  const S = () => G.meat, soft = e => hasT(e, 'pure') || hasT(e, 'kind'), folk = k => k === 'lumber' || k === 'xbow' ? 'lumber' : k === 'gnome' ? '' : 'goblin', at = id => S().l.find(q => q.id === id), nm = q => FOE[q.k].n.toLowerCase();
  const no = () => !S().on ? 'Разделка выключена' : MODS.years.no('hands') || (G.foes.length ? 'Сначала отбейте набег' : ''), skill = e => 1 + (e.sk.cook || 0) * .02;
  const lay = (k, x, y, c) => { if (!FOODM[k] || y >= N || !pass(x | 0, y | 0)) return; S().l.push({ id: G.nid++, k, x, y, t: G.t, no: 0, ...(c ? { c: 1 } : {}) }); if (S().l.length > MAX) S().l.shift(); };
  const job = (e, one) => { if (!S().l.length || soft(e) || no()) return null; let b = null, bd = 1e9; for (const q of S().l) { if (one ? q.id !== one : q.no > G.t || G.elves.some(z => z !== e && z.job && z.job.k === 'butcher' && z.job.id === q.id)) continue; const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; b = q; } } return b && { k: 'butcher', id: b.id, T: 0 }; };
  const cut = (e, q) => {
    const s = S(), n = Math.round(FOODM[q.k] * skill(e)), f = folk(q.k), m = Math.floor(G.t / DAY); s.l = s.l.filter(z => z !== q); s.n++; addFood('flesh', n); learnSk(e, 'cook', 6); FX.push({ k: 'txt', x: q.x, y: q.y - .6, t: `+${n} мяса`, c: '#ffb0a0' }); heap('meat', n, v => `Мясо врагов: +${v} еды.`, '');
    if (f) { if (s.hs[0] !== m) s.hs = [m, 0]; if (s.hs[1] < ANGER) { s.hs[1]++; G.hate[f] = Math.min(100, G.hate[f] + 1); } }
    if (!s.say) { s.say = 1; say('Павших врагов разделывают на мясо. Отключить можно в разделе «Сад и еда».', '', q.x, q.y); }
  };
  MODS.meat = {
    FOODM, no, job, at,
    /* враг пал и в плен не взят; d > 9000: его забрала земля */
    fall(f, d) { if (!(d > 9000)) lay(f.k, f.x, f.y); },
    /* пленник умер */
    body(z) { if (!z.n) lay(z.k, z.x, z.y, 1); },
    init(g) { const s = g.meat ??= {}; s.on ??= 1; s.l ??= []; s.hs ??= [-1, 0]; s.n ??= 0; s.say ??= 0; },
    month() { const s = S(), n = s.l.length; s.l = s.l.filter(q => G.t - q.t < LIE); if (n > s.l.length) jot(`Тела ушли в землю: ${n - s.l.length}.`); },
    mood(e, add) { if (!(G.pan.flesh >= 1)) return; if (soft(e)) add('На столе мясо врагов', -4); else if (hasT(e, 'cruel')) add('На столе мясо врагов', 2); },
    work: (e, w) => G.meat && G.meat.l.length && (w === 'craft' || w === 'guard' || w === 'garden') ? job(e) : null,
    command(e, t) { if (t.t !== 'body') return null; const q = at(t.id); if (!q) return null; const r = no() || (soft(e) ? `${e.n}: такое делать не станет` : ''); if (r) return r; q.no = 0; give(e, { k: 'butcher', id: q.id }); return 'ok'; },
    obey(e, o) { if (o.k !== 'butcher') return null; const j = job(e, o.id); if (!j) e.ord = null; return j; },
    run(e, j, dt, h) {
      if (j.k !== 'butcher') return false; const q = at(j.id), end = () => { if (e.ord && e.ord.k === 'butcher') e.ord = null; h.fin(); return true; }; if (!q || no()) return end(); j.T += dt;
      if (!j.on) { if (!go(e, q.x + (e.id % 2 ? .6 : -.6), q.y + .1, dt, .7)) { if (j.T > 70) { q.no = G.t + DAY * .5; return end(); } return true; } if (Math.hypot(e.x - q.x, e.y - q.y) > 1.8) { q.no = G.t + DAY * .5; return end(); } j.on = 1; j.p = 0; }
      e.mv = 0; e.fl = q.x < e.x ? 1 : 0; j.p += dt * skill(e); j.h = (j.h || 0) - dt; if (j.h <= 0) { j.h = 1.1; FX.push({ k: 'hit', x: q.x, y: q.y }); } if (j.p < CUT) return true; cut(e, q); return end();
    },
    jobn: { butcher: 'разделывает тело' }
  };

  /* ---------- Рисунок: тело лежит на боку ---------- */
  MODS.meat.drawL = (c, V) => {
    if (V.lv) return; for (const q of S().l) { if (q.x < V.x0 - 2 || q.x > V.x1 + 2 || q.y < V.y0 - 2 || q.y > V.y1 + 2) continue; V.L.push([q.y - .3, () => { const p = foeSpr(q.k, 0), on = V.sel && V.sel.t === 'body' && V.sel.id === q.id; c.save(); c.translate(q.x * T, q.y * T); c.fillStyle = 'rgba(110,20,40,.35)'; c.beginPath(); c.ellipse(0, 3, p.h * .45, 8, 0, 0, 7); c.fill(); if (on) { c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.stroke(); } c.globalAlpha = .85; c.rotate(q.id % 2 ? 1.5 : -1.5); c.scale(.92, .92); c.drawImage(p, -p.w / 2, -p.h * .5, p.w, p.h); c.restore(); }]); }
  };

  /* ---------- Экран ---------- */
  const btn = (a, v, t, k, off) => `<button data-m="meat" data-a="${a}" data-v="${v}"${k ? ` class="${k}"` : ''}${off ? ' disabled' : ''}>${t}</button>`;
  const hand = () => G.elves.filter(e => !e.down && !deaf(e) && !soft(e)).sort((a, b) => (b.sk.cook || 0) - (a.sk.cook || 0) || a.id - b.id)[0], toggle = () => btn('on', '', S().on ? 'Разделывать: да' : 'Разделывать: нет', S().on ? 'sel' : '');
  MODS.meat.ui = {
    plant() { const s = S(); return !(G.st.raids || G.capt.length || s.n || s.l.length) ? '' : `<div class="card flat"><h3>Мясо врагов</h3><small>Павших врагов и мёртвых пленников разделывают на еду. Лесных зверей не трогают.\nГоблин: +10. Гном: +15. Человек: +20. Орк: +30. Тролль: +60.\nУмение «Кухня»: до +40%.\nПортится: 30% в месяц.\n«Чистая душа» и «Друг зверей»: −4, пока мясо в запасе.\n«Жестокосердный»: +2.\nЗлость их народа: +1 за тело, до +${ANGER} в месяц.${s.l.length ? `\nТел на земле: ${s.l.length}.` : ''}</small><div class="row">${toggle()}</div></div>`; },
    act(a, v, C) { if (a === 'on') { S().on = S().on ? 0 : 1; for (const e of G.elves) if (!S().on && e.job && e.job.k === 'butcher') e.job = null; C.repaint(); return; } if (a === 'go') { const e = hand(); if (!e) return 'Некому: все заняты или не станут'; const r = MODS.meat.command(e, { t: 'body', id: +v }); if (r !== 'ok') return r; C.toast(`Идёт разделывать: ${e.n}`, 'good'); } },
    hit(p) { const l = S().l; if (!l.length || [G.elves, G.foes, G.animals, G.capt].some(z => z.some(u => Math.hypot(u.x - p.x, u.y - .5 - p.y) < .5))) return null; let b = null, bd = .75; for (const q of l) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = q; } } return b && { t: 'body', id: b.id }; },
    sel(s) { if (s.t !== 'body') return null; const q = at(s.id); if (!q) return null; const e = hand(), r = no(); return [`Тело: ${nm(q)}`, `<p>${q.c ? 'Умер в плену.' : 'Пал в бою.'}\nЕда: +${FOODM[q.k]}.\nИстлеет через ${daysOf(Math.max(1, q.t + LIE - G.t))}.</p><div class="row">${e ? btn('go', q.id, `Разделает ${e.n}`, 'go', r) : ''}${toggle()}</div>${r ? `<small class="lock">${r}.</small>` : ''}`]; }
  };
}
