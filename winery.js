/* Песни леса: винодельня. Это комната из room.js, её назначение задаёт предмет press («Давильня»), польза b.as.winery.
   Виноград с лозы идёт сюда (reap), винодел давит его ногами, сусло бродит в бочках (cask), потом становится вином в G.bty.wine.
   Без винодельни всё по-старому: вино получается само при сборе, если есть Корневой погреб.
   G.vin: { gr виноград, gy год сбора, m сусло [{ y год сбора, q мер, s среднее умение, c сколько раз ухаживали, e когда готово, nx когда снова ухаживать }], who кого назначил игрок, f винодельня уже открывалась }.
   У вина в G.bty.wine: lv качество 0..3 (нет поля: 0), ag когда станет на ступень лучше. */
{
  const X = i => i % N, Y = i => i / N | 0, IT = MODS.room.IT, V0 = () => G.vin, W = () => G.bty.wine, sum = l => l.reduce((a, q) => a + q.q, 0), n1 = v => String(Math.round(v * 10) / 10).replace('.', ','), low = t => t[0].toLowerCase() + t.slice(1);
  const CELLAR = 60, HOLD = 30, BATCH = 5, OUT = 1.2, GIFT = 1.3, PRESS = 10, TEND = 8, FERM = 3, CARE = 3, OLD = [3, 2], PAY = .15, QN = ['Простое', 'Доброе', 'Тонкое', 'Дивное'];
  Object.assign(IT, {
    press: { n: 'Давильня', w: 2, l: 12, g: 'work', as: 'winery', min: 9, flat: 1, d: `Делает комнату винодельней.\nПола нужно: от 9 клеток.\nВина из винограда: на 20% больше.\nВино бродит в бочках, поставьте хотя бы одну.` },
    cask: { n: 'Бочка', w: 1, l: 6, g: 'work', wine: HOLD, d: `Запас вина: +${HOLD} мер.\nВ винодельне здесь бродит сусло.` }
  });
  { const R = MODS.room.ROLE, none = R.none; delete R.none; R.winery = ['Винодельня', 9, 'Ремесло']; R.none = none; MODS.room.LAY.winery = b => ['press', ...Array(b.fl.length > 14 ? 4 : 2).fill('cask'), 'mush']; for (const k of ['ROLES', 'ROLES2']) { const l = MODS.crown[k]; l.splice(l.indexOf('amber') + 1, 0, 'winery'); } }

  const rooms = () => G.blds.filter(b => b.k === 'room' && b.st === 'done' && b.as && b.as.winery && MODS.crown.ok(b)), casks = b => b.it.filter(q => q.k === 'cask' && q.p >= 1), must = () => sum(V0().m);
  /* cap место под вино и сусло вместе, room сколько ещё влезет, vat сколько сусла ещё возьмут бочки */
  const cap = () => CELLAR * done('cellar').length + MODS.room.cap('wine'), room = () => Math.max(0, cap() - sum(W()) - must()), vats = () => rooms().reduce((s, b) => s + casks(b).length, 0) * HOLD, vat = () => Math.max(0, Math.min(room(), vats() - must()));
  const lvOf = (s, c) => Math.max(0, Math.min(3, Math.floor(s / 7 + c * .4 + 1e-6))), named = e => MODS.calling.pth(e) === 'wine';

  /* ---------- Винодел ---------- */
  const can = () => G.elves.filter(e => !e.down && !deaf(e) && (e.pr.garden > 0 || e.id === V0().who)).sort((a, b) => (b.id === V0().who) - (a.id === V0().who) || named(b) - named(a) || b.sk.garden - a.sk.garden || a.id - b.id), master = () => can()[0] || null;
  const pressNo = () => !rooms().length ? 'Винодельня не готова' : V0().gr < .1 ? 'Винограда нет. Его снимают в 10-м и 11-м месяцах' : !vats() ? 'Нужна бочка' : vat() < .1 ? 'Для сусла нет места. Поставьте ещё одну бочку' : '';
  const ripe = () => V0().m.find(q => q.c < CARE && q.nx <= G.t && q.e > G.t), tendNo = () => !rooms().length ? 'Винодельня не готова' : !V0().m.length ? 'Бочки пусты' : !ripe() ? 'Сусло пока не нужно мешать' : '';
  const busy = (e, d) => G.elves.some(q => q !== e && q.job && q.job.k === 'vino' && q.job.d === d);
  /* в давильне стоят внутри чана, у бочки рядом */
  const spot = (b, d) => {
    if (d === 'p') { const q = b.it.find(z => z.k === 'press' && z.p >= 1); return q && { x: X(q.i) + 1, y: Y(q.i) + .42 }; }
    const U = new Set(b.it.filter(q => !IT[q.k].pass).flatMap(q => Array.from({ length: IT[q.k].w }, (_, k) => q.i + k))), F = new Set(b.fl); for (const q of casks(b)) for (const j of [q.i + N, q.i - 1, q.i + 1, q.i - N]) if (F.has(j) && !U.has(j)) return { x: X(j) + .5, y: Y(j) + .5, fx: X(q.i) + .5 }; const q = casks(b)[0]; return q && { x: X(q.i) + .5, y: Y(q.i) + .9, fx: X(q.i) + .5 };
  };
  const job = (e, id) => { const d = !pressNo() && !busy(e, 'p') ? 'p' : !tendNo() && !busy(e, 't') ? 't' : ''; if (!d || e.vno > G.t) return null; for (const b of rooms()) if ((!id || b.id === id) && spot(b, d)) return { k: 'vino', d, id: b.id, t: 0, T: 0 }; return null; };
  function pressed(e) {
    const s = V0(), mul = OUT * (named(e) ? GIFT : 1), g = Math.min(BATCH, s.gr, vat() / mul), q = g * mul; if (g <= 0) return; s.gr -= g; if (s.gr < .05) s.gr = 0;
    let m = s.m.find(z => z.y === s.gy && z.e > G.t); if (!m) s.m.push(m = { y: s.gy, q: 0, s: 0, c: 0 }); m.s = (m.s * m.q + e.sk.garden * q) / (m.q + q); m.q += q; m.e = G.t + DAY * FERM; m.nx = G.t + DAY * .8;
    FX.push({ k: 'txt', x: e.x, y: e.y - .9, t: `+${n1(q)} сусла`, c: '#e3b0f2' });
  }
  function tended(e) { const m = ripe(); if (!m) return; m.c++; m.nx = G.t + DAY * .8; m.s = m.s * .8 + e.sk.garden * .2; FX.push({ k: 'txt', x: e.x, y: e.y - .8, t: 'Сусло перемешано', c: '#e3b0f2' }); }
  function born(m) {
    const w = MODS.beauty.vintage(m.y), lv = lvOf(m.s, m.c), b = rooms()[0], e = master(); w.lv = Math.round(((w.lv || 0) * w.q + lv * m.q) / (w.q + m.q)); w.q += m.q; w.ag = G.t + age() * YEAR;
    mild('wine', `Вино «${w.n}» готово: ${n1(m.q)} мер. Качество: ${low(QN[lv])}.${lv < 3 ? m.c < CARE ? ` За бочками ухаживали ${m.c} из ${CARE} раз.` : ' Опытный винодел сделал бы лучше.' : ''}`, 'good', b && b.cx, b && b.cy); if (lv > 1 && e) feel(e, `Моё вино: «${w.n}»`, lv + 1, 6);
  }
  const age = () => OLD[rooms().some(b => b.lv === 2) ? 1 : 0];

  MODS.winery = {
    rooms, cap, room, QN, lv: w => w && w.lv || 0, ready: () => rooms().length > 0 && vats() > 0,
    /* средняя цена вина: +15% за ступень качества */
    price() { const l = W().filter(w => w.q > 0), q = sum(l); return q ? 1 + PAY * l.reduce((a, w) => a + (w.lv || 0) * w.q, 0) / q : 1; },
    /* виноград снят. true: его взяла винодельня */
    reap(q, x, y) { if (!MODS.winery.ready()) return false; const s = V0(); s.gr += q; s.gy = year(); FX.push({ k: 'txt', x, y: y - .6, t: `+${n1(q)} винограда`, c: '#e3b0f2' }); return true; },
    init(g) { const s = g.vin ??= {}; s.gr ??= 0; s.gy ??= 0; s.m ??= []; s.who ??= 0; s.f ??= 0; },
    /* винодел идёт к давильне раньше обычной работы: зовёт choose0() в sim.js */
    urge: e => G.foes.length || !rooms().length || e.mal > 30 || foodMonths() < .5 || pressNo() && tendNo() || master() !== e ? null : job(e),
    slow(dt) {
      const s = V0(), l = rooms(); if (s.who && !G.elves.some(e => e.id === s.who) && !G.gone.some(g => g.e.id === s.who)) s.who = 0;
      if (!s.f && l.length) { s.f = 1; say(`Винодельня готова. ${vats() ? 'Виноград этого года понесут сюда' : 'Поставьте в неё бочку'}.`, 'good', l[0].cx, l[0].cy); }
      if (s.m.length && !vats()) for (const m of s.m) { m.e += dt; m.nx += dt; } /* бочек нет: брожение ждёт */
      for (const m of s.m.slice()) if (m.e <= G.t) { s.m = s.m.filter(q => q !== m); born(m); }
    },
    month(m) {
      const s = V0(); if (m === 1 && s.gr > 0) { addFood('fruit', s.gr); mild('grape', `Виноград не успели отжать, его съедят. Еда: +${n1(s.gr)}.`, ''); s.gr = 0; }
      if (rooms().length) for (const w of W()) { if (!(w.q > .5) || (w.lv || 0) > 2) continue; w.ag ??= G.t + age() * YEAR; if (w.ag <= G.t) { w.lv = (w.lv || 0) + 1; w.ag = G.t + age() * YEAR; mild('oldwine', `Вино «${w.n}» выдержалось. Качество: ${low(QN[w.lv])}.`, 'good'); } }
    },
    command(e, t) { const b = t.t === 'bld' && byId(G.blds, t.id); if (!b || !b.as || !b.as.winery) return null; if (G.foes.length) return 'Сейчас не до вина'; const no = pressNo(), n2 = tendNo(); if (no && n2) return V0().m.length ? n2 : no; e.vno = 0; if (!job(e, b.id)) return 'Там уже работают'; give(e, { k: 'vino', id: b.id }); return 'ok'; },
    obey(e, o) { if (o.k !== 'vino') return null; const j = G.foes.length ? null : job(e, o.id); if (!j) e.ord = null; return j; },
    run(e, j, dt, { fin }) {
      if (j.k !== 'vino') return false; const b = byId(G.blds, j.id), p = b && b.as && b.as.winery && spot(b, j.d), end = () => { j.on = 0; fin(); return true; }; if (!p || G.foes.length || (j.d === 'p' ? pressNo() : tendNo())) return end();
      if (!j.on) { if (!go(e, p.x, p.y, dt, .35)) { if ((j.T += dt) > 60) { e.vno = G.t + DAY / 2; return end(); } return true; } if (Math.hypot(e.x - p.x, e.y - p.y) > 1) { e.vno = G.t + DAY / 2; return end(); } j.on = 1; }
      e.mv = 0; const v = spd(e, 'garden'); j.t += dt * v; learnSk(e, 'garden', dt);
      if (j.d === 'p') { e.x = p.x + Math.sin(j.t * 2) * .22; e.y = p.y - Math.abs(Math.sin(j.t * 6)) * .14; e.fl = Math.cos(j.t * 2) < 0 ? 1 : 0; if (j.t >= PRESS) { pressed(e); return end(); } return true; }
      e.fl = p.fx < e.x ? 1 : 0; if (j.t >= TEND) { tended(e); return end(); } return true;
    },
    jobn: { vino: 'делает вино' }, jobName: j => j.k === 'vino' ? j.d === 'p' ? 'давит виноград' : 'мешает сусло' : '',
    drawL(c, V) {
      const s = V0(), T1 = V.time; for (const b of rooms()) {
        if ((b.lv | 0) !== (V.lv | 0)) continue; const on = G.elves.find(e => e.job && e.job.k === 'vino' && e.job.id === b.id && e.job.d === 'p' && e.job.on), dot = (x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
        for (const q of b.it) {
          if (q.p < 1 || X(q.i) < V.x0 - 2 || X(q.i) > V.x1 + 1 || Y(q.i) < V.y0 - 1 || Y(q.i) > V.y1 + 2) continue; const x = X(q.i) * T, y = Y(q.i) * T;
          /* кто давит, стоит в чане: рисуем его поверх заднего края, по пояс */
          if (q.k === 'press' && on) V.L.push([Y(q.i) + .805, () => { const [ex, ey] = V.lerp(on), p = elfSpr(on, 0); c.save(); c.beginPath(); c.rect(x - 8, y - 60, 80, 68); c.clip(); c.translate(ex * T, ey * T); if (on.fl) c.scale(-1, 1); c.drawImage(p, -15, -37, p.w, p.h); each('drawElf', c, on, 0, 15, 37); c.restore(); }]);
          /* гроздья в чане и брызги */
          if (q.k === 'press' && (s.gr > .1 || on)) V.L.push([Y(q.i) + .81, () => { for (let i = 0; i < 17; i++) { const a = i * 2.4, r = Math.sqrt(i / 17); dot(x + 32 + Math.cos(a) * r * 23, y + 8 + Math.sin(a) * r * 4.6, 3, i % 3 ? '#7a3f8f' : '#a765b8'); dot(x + 31 + Math.cos(a) * r * 23, y + 7 + Math.sin(a) * r * 4.6, .9, '#e3b0f2'); } if (on) for (let i = 0; i < 5; i++) { const p = (T1 * 1.3 + i / 5) % 1; c.globalAlpha = 1 - p; dot(x + 32 + Math.sin(i * 2.6) * (8 + p * 22), y + 4 - Math.sin(p * 3.1) * 15, 2.1, '#c06ad0'); } c.globalAlpha = 1; }]);
          /* сусло бродит: пузырьки над бочкой */
          if (q.k === 'cask' && s.m.length) V.L.push([Y(q.i) + .82, () => { for (let i = 0; i < 3; i++) { const p = (T1 * .45 + i / 3 + q.i * .37) % 1; c.globalAlpha = (1 - p) * .85; dot(x + 16 + Math.sin(p * 7 + i * 2) * 4, y - 9 - p * 15, 1.5 + p * 1.8, '#e3b0f2'); } c.globalAlpha = 1; }]);
        }
      }
    },
    t: { job, master, can, pressed, tended, born, lvOf, pressNo, tendNo, vat, must, spot, FERM, CARE }
  };

  /* ---------- Экран ---------- */
  let all = 0; const B = (a, v, t, k) => `<button ${k ? `class="${k}" ` : ''}data-m="winery" data-a="${a}" data-v="${v}">${t}</button>`;
  const fern = m => `Сусло ${m.y}-го года: ${n1(m.q)} мер.\nБудет готово: через ${daysOf(Math.max(1, m.e - G.t))}.\nУход: ${m.c} из ${CARE}.\nСейчас качество: ${low(QN[lvOf(m.s, m.c)])}${m.c < CARE && lvOf(m.s, CARE) > lvOf(m.s, m.c) ? `, при полном уходе ${low(QN[lvOf(m.s, CARE)])}` : ''}.`;
  const card = () => {
    const s = V0(), w = G.elves.find(e => e.job && e.job.k === 'vino'), no = pressNo(), l = can(), M = l[0], own = M && M.id === s.who, row = e => `<button class="rel${e === M ? ' sel' : ''}" data-m="winery" data-a="who" data-v="${e.id}"><span>${e.n}<small>${named(e) ? 'Призвание «Винодел»: вина на 30% больше' : `Качество при полном уходе: ${low(QN[lvOf(e.sk.garden, CARE)])}`}</small></span><b>сад ${e.sk.garden | 0}, ${e === M ? own ? 'снять' : 'работает' : 'назначить'}</b></button>`;
    let h = `<div class="card flat"><h3>Давильня</h3><small>Винограда: ${n1(s.gr)}.\nВина из него: на 20% больше, чем без винодельни.\n${w ? `${w.n} ${w.job.d === 'p' ? 'давит виноград' : 'мешает сусло'}.` : s.gr >= .1 && no ? no + '.' : s.gr >= .1 ? 'Ждёт винодела. Что не отожмут до 1-го месяца, съедят.' : 'Виноград снимают в 10-м и 11-м месяцах.'}</small></div>`;
    h += `<div class="card flat"><h3>Бочки: ${n1(must())} из ${vats()}</h3><small>${s.m.length ? s.m.map(fern).join('\n') : vats() ? 'Пусты.\nСусло бродит 3 месяца.\nУход раз в месяц делает вино лучше.' : 'Нужна бочка: поставьте её ниже.'}</small></div>`;
    h += `<div class="card flat"><h3>Винодел${M ? '' : ': некому'}</h3><small>Чем выше «Сад», тем лучше вино.\n${s.who ? 'Вы назначили винодела сами.' : 'Сейчас выбран лучший, можно назначить другого.'}</small>${l.slice(0, all ? 99 : 3).map(row).join('')}${l.length > 3 ? `<div class="row">${B('all', '', all ? 'Свернуть' : 'Показать всех')}</div>` : ''}</div>`;
    const v = W().filter(q => q.q >= .5); return h + `<div class="card flat"><h3>Вино: ${Math.round(sum(W()))}, место на ${cap()}</h3>${v.map(q => `<div class="th"><span>«${q.n}», год ${q.y}<br><small>${QN[q.lv || 0]}</small></span><b>${Math.round(q.q)}</b></div>`).join('')}<small>Каждая ступень качества:\nПраздник: настроение ещё +1.\nЧаша в месяц: ещё +0,5.\nЦена у гостей: +${PAY * 100}%.\nВыдержка: ступень за ${age() === 2 ? '2 года, в корнях быстрее' : '3 года, в корнях за 2'}.</small></div>`;
  };
  { const f0 = MODS.room.more1; MODS.room.more1 = b => (b.as && b.as.winery ? card() : '') + (f0 ? f0(b) : ''); }
  MODS.winery.ui = {
    act(a, v) { if (a === 'all') { all = !all; return; } if (a === 'who') { const s = V0(); s.who = s.who === +v ? 0 : +v; } },
    /* строки о винодельне для вкладки «Ремесло» */
    line: () => { const s = V0(); return rooms().length ? `\nВинограда в давильне: ${n1(s.gr)}. Бродит сусла: ${n1(must())}.` : ''; }
  };
}
