/* Песни леса: память места. Прозвища за пережитое, следы набега на земле, лента роста рощи, ближайшие события, неточный прогноз набега.
   G.trc = { ny год последнего прозвища, k {эльф: врагов за набег}, m следы [{k:'foe'|'cut'|'ash',x,y,n,by,t}], film [{y,t лес, r стены и дома}], dn {эльф: раз поднят}, tr {эльф: походов} } · e.nk прозвище */
{
  const Q = () => G.trc, TTL = 3, NKUP = 2;
  const NICK = {
    last:  { n: 'Последний Голос', w: 'sing', d: e => `${gv(e, 'Пережил', 'Пережила')} того, с кем ${gv(e, 'основал', 'основала')} рощу.` },
    wall:  { n: 'Щит Рощи', w: 'guard', d: e => `За один набег ${gv(e, 'остановил', 'остановила')} троих врагов.` },
    crown: { n: 'Строитель Крон', w: 'sing', d: e => `${gv(e, 'Вырастил', 'Вырастила')} десять домов.` },
    root:  { n: 'Живучий Корень', w: 'garden', d: e => `Три раза ${gv(e, 'падал', 'падала')} без сил и ${gv(e, 'вставал', 'вставала')}.` },
    frost: { n: 'Голодная Зима', w: 'garden', d: e => `Почти ${gv(e, 'умер', 'умерла')} от голода и ${gv(e, 'выжил', 'выжила')}.` },
    track: { n: 'Дальний След', w: 'beast', d: e => `Три раза ${gv(e, 'вернулся', 'вернулась')} из похода.` },
    hands: { n: 'Золотые Руки', w: 'craft', d: e => `${gv(e, 'Сделал', 'Сделала')} шесть своих вещей и образов.` }
  };
  const works = e => (G.life ? G.life.things.filter(t => t.by === e.id && t.k !== 'tree' && t.k !== 'stone').length : 0) + (G.bty ? G.bty.art.filter(a => a.by === e.id).length : 0);
  /* одно на эльфа, не чаще раза в год на рощу */
  const award = (e, k) => {
    if (!e || e.nk || Q().ny === year() || !G.elves.includes(e)) return; const q = NICK[k]; e.nk = k; Q().ny = year(); e.sk[q.w] = Math.min(20, e.sk[q.w] + NKUP); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 2 });
    mild('nick', `${e.n} теперь ${q.n}. ${q.d(e)} ${WORK[q.w]}: +${NKUP}.`, 'good', e.x, e.y); if (typeof WORLD !== 'undefined') WORLD.note(`${e.n} получает прозвище «${q.n}».`, 3);
  };
  const full = e => e.nk ? `${e.n} ${NICK[e.nk].n}` : e.n;
  const check = () => {
    const q = Q(); for (const e of G.elves) { if (e.nk) continue; if (e.mal >= 60) e.nm = 1; if ((q.dn[e.id] || 0) >= 3 && !e.down) award(e, 'root'); else if (e.nm && e.mal < 5) award(e, 'frost'); else if ((e.sg || 0) >= 10) award(e, 'crown'); else if ((q.tr[e.id] || 0) >= 3) award(e, 'track'); else if (works(e) >= 6) award(e, 'hands'); }
  };
  const mark = m => { const l = Q().m; l.push({ t: G.t, ...m }); if (l.length > 70) l.shift(); };

  /* лента: год это 64×64 клетки по биту, четыре клетки в шестнадцатеричной цифре */
  const pack = f => { let s = ''; for (let i = 0; i < N * N; i += 4) { let v = 0; for (let j = 0; j < 4; j++) if (f(i + j)) v |= 1 << j; s += v.toString(16); } return s; };
  const bit = (s, i) => parseInt(s[i >> 2], 16) >> (i & 3) & 1;
  const shot = () => ({ y: year(), t: pack(i => G.tree[i] && G.tree[i].g >= 1), r: pack(i => occ[i] || G.wall && G.wall[i] && !G.wall[i].br && G.wall[i].st === 'done'), n: G.elves.length, nt: G.nt });
  const snap = () => { const f = Q().film; f.push(shot()); if (f.length > 40) Q().film = f.filter((q, i) => i % 2 === 0 || i === f.length - 1); };
  const pl2 = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  let film0 = 0;
  const film = () => { film0 = 0; return `<div class="card flat"><h3>Как росла роща</h3><canvas id="film" width="256" height="280" style="grid-column:1/-1;width:100%;max-width:384px;height:auto;display:block;border-radius:8px;margin:6px auto"></canvas><small>Зелёное: лес. Золотое: дома и стены.</small></div>`; };
  const play = time => {
    const cv = document.getElementById('film'); if (!cv) return; const l = [...Q().film, shot()], c = cv.getContext('2d'); if (!film0) film0 = time; const step = Math.min(1.2, 10 / l.length), k = Math.min(l.length - 1, Math.floor((time - film0) % (step * l.length + 3) / step)); if (+cv.dataset.k === k && cv.dataset.n === String(l.length)) return; cv.dataset.k = k; cv.dataset.n = l.length;
    const q = l[k]; c.fillStyle = '#86a84f'; c.fillRect(0, 0, 256, 256); const z = 256 / N, w = Math.ceil(z); for (let i = 0; i < N * N; i++) { const x = i % N * z, y = (i / N | 0) * z; if (G.gr[i] >= 2) { c.fillStyle = G.gr[i] === 4 ? '#8d8790' : '#4a86a8'; c.fillRect(x, y, w, w); } if (bit(q.t, i)) { c.fillStyle = k && !bit(l[k - 1].t, i) ? '#58b36a' : '#2f6b45'; c.fillRect(x, y, w, w); } else if (k && bit(l[k - 1].t, i) && !bit(q.r, i)) { c.fillStyle = '#a3563f'; c.fillRect(x, y, w, w); } if (bit(q.r, i)) { c.fillStyle = '#ffd87a'; c.fillRect(x, y, w, w); } }
    c.fillStyle = '#2e1a38'; c.fillRect(0, 256, 256, 24); c.fillStyle = '#fbf1e4'; c.font = '700 15px "Alegreya Sans",sans-serif'; c.textAlign = 'left'; c.fillText(`Год ${q.y}. Эльфов ${q.n}, деревьев ${q.nt}`, 8, 273);
  };

  /* что случится скоро: только то, что уже видно по состоянию */
  const soon = () => {
    const l = [], left = m => m < 1.4 ? daysOf(Math.max(1, m * DAY)) : `${Math.round(m)} ${pl2(Math.round(m), 'месяц', 'месяца', 'месяцев')}`;
    for (const b of G.blds) if (b.st === 'sing' && b.p > 0 && G.elves.some(e => e.job && e.job.k === 'sing' && e.job.id === b.id)) { const m = forecast({ choir: choirOf(b), work: workOf(b) }, b.sp) * (1 - b.p), need = choirOf(b), on = G.elves.filter(e => e.job && e.job.k === 'sing' && e.job.id === b.id).length; if (m > 0) l.push(on < need ? [m, `${bInfo(b).n}: ${Math.floor(b.p * 100)}%, поют ${on} из ${need}`, 1] : [m, `${bInfo(b).n}: вырастет не раньше чем через`]); }
    if (G.wait) l.push([(G.wait.t - G.t) / DAY, 'Ребёнок родится через']);
    const a = foodAhead(); if (a.wait > 0 && a.wait < 90 && !G.crop.some(c => c && c.g >= 1)) l.push([Math.max(0, a.wait), 'Урожай созреет через']);
    if (G.epic && G.epic.m && G.epic.m.st === 'warn') l.push([(G.epic.m.at - G.t) / DAY, 'Чудовище придёт через']); if (G.notch && !G.foes.length && G.raidT > G.t) l.push([sight() || MODS.kids.sees() ? (G.raidT - G.t) / DAY : Math.ceil((G.raidT - G.t) / DAY) + 1, sight() || MODS.kids.sees() ? 'Набег через' : 'Набег не позже чем через']);
    for (const b of G.brs || []) { const t = G.tree[b], r = t && t.br; if (r && r.g > 0 && r.st !== 'ripe') l.push([MODS.craft.mk.need(t, r) - r.g, 'Ветвь дозреет через']); }
    if (EV()) l.push([99, 'Вечное лето от кольца']); else if (WI()) l.push([G.wint, 'Конец зимы долга через']); else l.push([3 - G.t / DAY % 3, ['Лето', 'Осень и уборка:', 'Зима', 'Весна'][Math.floor(G.t / DAY / 3) % 4] + ' через']);
    return l.filter(q => isFinite(q[0]) && q[0] >= 0).sort((p, q) => p[0] - q[0]).slice(0, 3).map(q => q[0] === 99 || q[2] ? q[1] : `${q[1]} ${left(q[0])}`);
  };
  /* насколько точно известна сила набега: 0 наугад, 1 есть дозорное древо, 2 на дозоре стоит опытный */
  const sight = () => !G.blds.some(b => b.k === 'tower' && b.st === 'done') ? 0 : G.elves.some(e => e.pr.guard > 2 && e.sk.guard >= 6 && !e.down) ? 2 : 1;
  const guess = () => {
    const c = power().c, s = sight(); if (s === 2) return { s, a: c, b: c, t: c.toFixed(1).replace('.', ',') }; const w = s ? .2 : .4; let h = Math.imul(G.raidN * 97 + 13, 374761393); h = ((h ^ h >>> 15) >>> 0) / 4294967296; const m = c * (1 + (h - .5) * w), a = Math.max(1, Math.floor(m * (1 - w))), b = Math.max(a + 1, Math.ceil(m * (1 + w)));
    return { s, a, b, t: `от ${a} до ${b}` };
  };
  const whenRaid = () => { const k = MODS.kids.sees(); if (k) return `в ${k.m}-м месяце, ${k.side}`; const s = sight(), d = dateOf(G.raidT), m = (G.raidT - G.t) / DAY; return s ? `к ${monN(G.raidT)}-му месяцу${(z => z != null ? `, ${SIDEN[z]}` : '')(sideTo())}` : `в ближайшие ${m < 1 ? 'дни' : `${Math.ceil(m) + 1} ${pl2(Math.ceil(m) + 1, 'месяц', 'месяца', 'месяцев')}`}`; };

  MODS.trace = {
    NICK, full, soon, guess, whenRaid, sight, test: { award, check, snap, bit, film },
    init(g) { const q = g.trc ??= {}; q.ny ??= 0; q.k ??= {}; q.m ??= []; q.film ??= []; q.dn ??= {}; q.tr ??= {}; q.away ??= []; q.lay ??= []; },
    raid() { Q().k = {}; },
    slain(f) {
      const e = byId(G.elves, f.hit); mark({ k: 'foe', f: f.k, x: f.x, y: f.y, n: f.nm || FOE[f.k].n, by: e ? e.n : '', bf: e ? e.f : 0 }); if (e) { const n = Q().k[e.id] = (Q().k[e.id] || 0) + 1; if (n === 3) award(e, 'wall'); }
    },
    fell(i, burnt) { if (burnt || G.raid0) mark({ k: burnt ? 'ash' : 'cut', x: i % N + .5, y: (i / N | 0) + .5 }); },
    dead(e) { const b = G.bond, o = b && (b.a === e.id ? b.b : b.b === e.id ? b.a : 0), q = o && byId(G.elves, o); if (q) award(q, 'last'); },
    month(m) {
      const q = Q(); q.m = q.m.filter(z => G.t - z.t < TTL * DAY); if (m === 1 && G.t > DAY) snap(); check();
      for (const id of q.away) if (byId(G.elves, id)) q.tr[id] = (q.tr[id] || 0) + 1; q.away = G.gone.filter(g => g.trek).map(g => g.e.id);
    },
    slow() { const q = Q(), l = G.elves.filter(e => e.down).map(e => e.id); for (const id of q.lay) if (!l.includes(id) && byId(G.elves, id)) q.dn[id] = (q.dn[id] || 0) + 1; q.lay = l; },
    drawUnder(c, V) {
      for (const z of Q().m) {
        if (z.x < V.x0 - 1 || z.x > V.x1 + 1 || z.y < V.y0 - 1 || z.y > V.y1 + 1) continue; const i = ix(z.x | 0, z.y | 0); if (occ[i] || G.tree[i] && z.k !== 'foe') continue; const a = Math.min(1, (TTL - (G.t - z.t) / DAY) * 1.2), X = z.x * T, Y = z.y * T; c.save(); c.globalAlpha = Math.max(0, a); c.translate(X, Y);
        if (z.k === 'ash') { c.fillStyle = 'rgba(38,28,34,.55)'; c.beginPath(); c.ellipse(0, 4, 14, 8, 0, 0, 7); c.fill(); c.fillStyle = '#3a2b30'; c.fillRect(-3, -8, 6, 12); }
        else if (z.k === 'cut') { c.fillStyle = 'rgba(40,25,45,.28)'; c.beginPath(); c.ellipse(0, 7, 11, 5, 0, 0, 7); c.fill(); c.fillStyle = '#7a5238'; c.fillRect(-7, -1, 14, 8); c.fillStyle = '#e0b98a'; c.beginPath(); c.ellipse(0, -1, 7, 3.6, 0, 0, 7); c.fill(); c.strokeStyle = '#a8734c'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -1, 3.6, 1.8, 0, 0, 7); c.stroke(); }
        else { c.fillStyle = 'rgba(90,40,40,.3)'; c.beginPath(); c.ellipse(0, 3, 12, 6, 0, 0, 7); c.fill(); c.rotate(.5); c.fillStyle = '#7a5238'; c.fillRect(-11, 0, 9, 2.6); c.rotate(-.9); c.fillRect(2, 1, 9, 2.6); c.fillStyle = '#b9b3ad'; c.beginPath(); c.moveTo(10, -3); c.lineTo(17, -1); c.lineTo(16, 6); c.lineTo(10, 4); c.fill(); }
        c.restore();
      }
    },
    drawOver(c, V) { play(V.time); },
    ui: {
      film, soon: () => soon().map(t => `<div>${t}</div>`).join(''),
      hit(p) { const i = ix(p.x | 0, p.y | 0); if (occ[i] || G.tree[i] || G.crop[i] || G.elves.some(e => Math.hypot(e.x - p.x, e.y - .5 - p.y) < .9) || G.foes.some(e => Math.hypot(e.x - p.x, e.y - .5 - p.y) < .9)) return null; const z = Q().m.find(z => Math.hypot(z.x - p.x, z.y - p.y) < .55); return z ? { t: 'trc', z } : null; },
      sel(s) {
        if (s.t !== 'trc') return null; const z = s.z, m = TTL - (G.t - z.t) / DAY; if (!(m > 0)) return null; const g = `<small>Зарастёт через ${daysOf(m * DAY)}.</small>`;
        return z.k === 'foe' ? ['След боя', `<p>Здесь остановлен враг: ${z.n}.${z.by ? `\n${gv({ f: z.bf }, 'Остановил', 'Остановила')}: ${z.by}.` : ''}</p>${g}`] : z.k === 'cut' ? ['Пень', `<p>Это дерево срубили в набег. Место можно засадить снова.</p>${g}`] : ['Гарь', `<p>Здесь горело дерево. Место можно засадить снова.</p>${g}`];
      },
      elf: e => e.nk ? `<h3 class="rh">Прозвище</h3><div class="card flat"><h3>${NICK[e.nk].n}</h3><small>${NICK[e.nk].d(e)}</small><b class="fx pl">${WORK[NICK[e.nk].w]}: +${NKUP}.</b></div>` : ''
    }
  };
}
