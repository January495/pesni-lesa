/* Песни леса: почерк мастера. С 5-го года у эльфа с умением 12 в пении, саду или дозоре появляется свой почерк: один на всю жизнь.
   e.hwr { w дело, k 'self' | 'lead' | '' пока не выбран, u до какого срока ждёт игрока, y год, t когда снова за своё } · G.hwT раньше этого срока новых нет.
   Общую случайность не тратит. Урожай у цветов: крючок cropAt(клетка), сбор в sim.js. Подключать после lull.js. */
{
  const NEED = 12, LOW = 8, OLD = 1.5, LEAD = 1.3, SOIL = ['reap', 'sow', 'plant', 'tend'], WS = ['sing', 'garden', 'guard']; let LD = [];
  const HW = {
    sing: { self: ['Песня молодым деревьям', 'Между делами поёт деревьям у Сердца, раньше всех тем, что ждёт стройка.\nРост дерева за песню: +8%, до трёх песен в месяц.\nСтарое дерево усилит песню рядом: до +15%.'], lead: ['Ведёт хор', `Слабые голоса тянутся за мастером.\nПение тех, у кого умение ниже ${LOW}, в одном хоре с мастером: +30%.`] },
    garden: { self: ['Цветы у грядок', 'Сажает цветники рядом с грядками, не больше двух.\nУрожай в 3 клетках от цветника: +10%.\nЦветник может вытоптать враг.'], lead: ['Ведёт сад', `Показывает, как держать колос.\nРабота в саду рядом с мастером у тех, чьё умение ниже ${LOW}: +30%.`] },
    guard: { self: ['Первая стрела', 'Встречает каждого врага лучшим выстрелом.\nУрон первой стрелы мастера по врагу: вдвое больше.'], lead: ['Ведёт стрелков', `Говорит, куда целить.\nУрон рядом с мастером у тех, чей дозор ниже ${LOW}: +30%.`] }
  };
  const main = e => WS.filter(w => e.sk[w] >= NEED).sort((a, b) => e.sk[b] - e.sk[a])[0], beds = e => G.life.things.filter(t => t.hw && t.by === e.id && !t.gone);
  const soul = e => ['proud', 'gloomy', 'old', 'cruel'].some(t => hasT(e, t)) ? 'self' : ['merry', 'kind', 'pure'].some(t => hasT(e, t)) || e.id % 2 ? 'lead' : 'self';
  const set = (e, k, own) => { const h = e.hwr, q = HW[h.w][k]; h.k = k; h.y = year(); if (!own && k !== soul(e)) feel(e, 'Почерк выбрали за меня', -3, 6); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 2 }); MODS.trail.add(e, `${gv(e, 'Нашёл', 'Нашла')} свой почерк: «${q[0]}».`, 4); say(`${e.n} ${gv(e, 'нашёл', 'нашла')} свой почерк: «${q[0]}».`, 'good', e.x, e.y); };
  /* рядом мастер, который ведёт, и он занят тем же делом */
  const led = (e, w, ok) => LD.length && e.sk[w] < LOW && LD.some(m => m !== e && m.hwr.w === w && !m.down && m.job && ok(m)) ? LEAD : 1;
  const young = () => { const c = ctr(G.blds[0]), s = new Set(G.blds.filter(b => b.st === 'grow' || b.st === 'sing').flatMap(b => MODS.tune.cellsAt(b))); let b = -1, bd = 14; for (let i = 0; i < NN; i++) { const t = G.tree[i]; if (!t || t.o || t.f || t.g >= OLD || MODS.room.trunk(i)) continue; const d = Math.hypot(i % N + .5 - c.x, (i / N | 0) + .5 - c.y) - (s.has(i) ? 9 : 0); if (d < bd) { bd = d; b = i; } } return b; };
  const edge = e => { let b = -1, bd = 1e9; for (let i = N; i < NN - N; i++) { if (!bare(i) || G.pth && G.pth[i] || [1, -1, N, -N].some(o => G.crop[i + o]) || ![2, -2, 2 * N, -2 * N].some(o => G.crop[i + o])) continue; const x = i % N + .5, y = (i / N | 0) + .5, d = Math.hypot(x - e.x, y - e.y); if (d < bd && !G.life.things.some(t => !t.gone && Math.hypot(t.x - x, t.y - y) < 4)) { bd = d; b = i; } } return b; };
  MODS.hand = {
    HW, t: { set, soul, led, young, edge, beds },
    cropAt: i => G.life.things.some(t => t.hw && !t.gone && Math.max(Math.abs(t.x - .5 - i % N), Math.abs(t.y - .5 - (i / N | 0))) <= 3) ? 1.1 : 1,
    init(g) { LD = g.elves.filter(e => e.hwr && e.hwr.k === 'lead'); },
    slow() { LD = G.elves.filter(e => e.hwr && e.hwr.k === 'lead'); },
    month() {
      for (const e of G.elves) if (e.hwr && !e.hwr.k && G.t > e.hwr.u) set(e, soul(e), 1); if (G.t < YEAR * 4 || G.t < (G.hwT || 0) || G.foes.length) return;
      const e = G.elves.filter(q => !q.hwr && !q.down && main(q)).sort((a, b) => b.sk[main(b)] - a.sk[main(a)] || a.id - b.id)[0]; if (!e) return; G.hwT = G.t + DAY * 6; e.hwr = { w: main(e), k: '', u: G.t + YEAR, y: 0, t: 0 };
      say(`${e.n} ищет свой почерк в деле: ${WORK[e.hwr.w].toLowerCase()}. Помогите выбрать в карточке эльфа. Через год ${gv(e, 'выберет сам', 'выберет сама')}.`, 'good', e.x, e.y);
    },
    voice: e => led(e, 'sing', m => m.job.k === 'sing' && e.job && e.job.k === 'sing' && m.job.id === e.job.id), spd: (e, w) => w === 'garden' ? led(e, w, m => SOIL.includes(m.job.k) && hyp(m, e) < 6) : 1,
    /* первая стрела мастера по врагу: зовёт struck, поэтому просмотр карточки врага её не тратит */
    first(e, f) { const h = e.hwr; if (!h || h.k !== 'self' || h.w !== 'guard' || f.hwf) return 1; f.hwf = 1; FX.push({ k: 'txt', x: e.x, y: e.y - 1, t: '×2', c: '#ffe08a' }); return 2; },
    hit(e, f) { return led(e, 'guard', m => m.job.k === 'fight' && hyp(m, e) < 5); },
    work(e, w) { return e.hwr && e.hwr.w === w && !night() && !G.foes.length ? MODS.hand.idle(e) : null; },
    idle(e) {
      const h = e.hwr; if (!h || h.k !== 'self' || h.t > G.t || e.y >= N || G.alarm) return null; const i = h.w === 'sing' ? young() : h.w === 'garden' && month() > 2 && month() < 9 && beds(e).length < 2 ? edge(e) : -1; h.t = G.t + DAY * (i < 0 ? 1 : .3); return i < 0 ? null : { k: 'hw_' + h.w, i, p: 0, w0: 0 };
    },
    run(e, j, dt, { fin, px, py }) {
      if (!j.k.startsWith('hw_')) return false; j.w0 += dt; if (G.foes.length || j.w0 > 50) { fin(); return true; } if (!go(e, px, py, dt, .9)) return true; e.mv = 0; e.singing = 1; j.p += dt; if (j.p < 8) return true; fin(); const t = G.tree[j.i];
      if (j.k === 'hw_sing') { if (t && t.g < OLD) { const y = t.g < 1; t.g = Math.min(OLD, t.g + .08); FX.push({ k: 'bloom', x: px, y: py - .9, r: 1.5 }); if (y && t.g >= 1) jot(`${e.n} ${gv(e, 'допел', 'допела')} песню дереву: оно стало взрослым.`, px, py); else if (t.g >= OLD) jot(`${e.n} ${gv(e, 'спел', 'спела')} дереву до самой старости. Песня рядом с ним сильнее.`, px, py); } }
      else if (bare(j.i)) { G.life.things.push({ id: G.nid++, k: 'bed', hw: 1, x: px, y: (j.i / N | 0) + .5, n: 'Цветы у грядки', by: e.id, bn: e.n, q: 2, y0: year(), h: [`Год ${year()}, месяц ${month()}. Почерк мастера. Урожай в 3 клетках: +10%.`], v: 0 }); FX.push({ k: 'bloom', x: px, y: py, r: 1.5 }); jot(`${e.n} ${gv(e, 'посадил', 'посадила')} цветы у грядки. Урожай рядом: +10%.`, px, py); } return true;
    },
    jobn: { hw_sing: 'поёт молодому дереву', hw_garden: 'сажает цветы у грядки' },
    ui: {
      elf(e) { const h = e.hwr; if (!h) return ''; const T = k => `<h3>${HW[h.w][k][0]}</h3><small>${HW[h.w][k][1]}</small>`; return `<h3 class="rh">Почерк мастера</h3>` + (h.k ? `<div class="card flat">${T(h.k)}</div>` : ['self', 'lead'].map(k => `<div class="card flat">${T(k)}${k === soul(e) ? '<b class="fx pl">К этому лежит душа.</b>' : '<b class="fx mi">Настроение: −3 на 6 месяцев.</b>'}<div class="row"><button data-m="hand" data-a="set" data-v="${e.id}:${k}">Выбрать</button></div></div>`).join('') + `<small>Почерк один на всю жизнь. ${gv(e, 'Сам', 'Сама')} выберет через ${daysOf(Math.max(1, h.u - G.t))}.</small>`); },
      act(a, v, C) { const [id, k] = String(v).split(':'), e = byId(G.elves, +id); if (a !== 'set' || !e || !e.hwr || e.hwr.k || !HW[e.hwr.w][k]) return; set(e, k); C.repaint(); }
    }
  };
}
