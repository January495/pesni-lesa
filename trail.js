/* Песни леса: след эльфа. Что с кем случилось в этой роще, как зовут зверя и кто его друг, кто спел здание.
   e.ln строки [{y, m, t, w}] (не больше 30, лёгких не больше 3 за год); e.tl снимок счётчиков, по нему slow() замечает новое
   a.nm имя зверя, a.fr друг (id эльфа), a.fy год дружбы · b.by кто спел здание (имена), b.bi их id, b.yr год, b.wr спето в набег
   Общую случайность не тратит. Проверка tests/trail.js. */
{
  const NAMES = { deer: ['Ясень', 'Туман', 'Мох', 'Клён', 'Бурелом', 'Стрелок'], doe: ['Роса', 'Рябинка', 'Ива', 'Малинка', 'Тишь', 'Заря'], goat: ['Утёс', 'Кремень', 'Пик', 'Щебень'], she: ['Белка', 'Горчинка', 'Снежка', 'Дымка'], hare: ['Пух', 'Кувырок', 'Щавель', 'Быстрая Лапа', 'Одуван'], wolf: ['Серый', 'Дым', 'Полынь', 'Вьюга'], bear: ['Валежник', 'Бурый', 'Медуница'], owl: ['Уголёк', 'Полночь', 'Пёрышко'] };
  const other = ['Искра', 'Шорох', 'Листок', 'Янтарь'], CAP = 30, PETS = 2;
  const add = (e, t, w = 1) => {
    const l = e.ln ||= [], y = year(); if (l.some(q => q.y === y && q.t === t)) return; if (w < 3 && l.filter(q => q.y === y && q.w < 3).length >= 3) return;
    l.push({ y, m: month(), t, w }); while (l.length > CAP) { let k = 0; for (let i = 0; i < l.length; i++) if (l[i].w < l[k].w) k = i; l.splice(k, 1); }
  };
  const nameOf = b => b.k === 'room' ? MODS.room.api.name(b) : bInfo(b).n, snap = e => ({ sg: e.sg || 0, kl: e.kl || 0, sc: (e.scar || []).length, mt: e.mate || 0, nk: e.nk || 0, hd: G.head && G.head.id === e.id ? 1 : 0, ins: e.insp ? 1 : 0 });
  function look(e) {
    const a = e.tl, b = snap(e); if (!a) { e.tl = b; return; } const g = (m, f) => gv(e, m, f);
    if (b.sg > a.sg) { const z = G.blds.filter(q => q.st === 'done' && q.bi && q.bi.includes(e.id)).sort((p, q) => q.bt0 - p.bt0)[0], n = z ? `: ${nameOf(z)}` : ''; if (!a.sg) add(e, `${g('Спел', 'Спела')} первую песню рощи${n}.`, 3); else if (Math.floor(b.sg / 5) > Math.floor(a.sg / 5)) add(e, `Песен допето: ${b.sg}. Последняя${n || ' удалась'}.`, 2); }
    for (const k of [1, 10, 25, 50]) if (a.kl < k && b.kl >= k) add(e, k === 1 ? `${g('Одолел', 'Одолела')} первого врага.` : `Врагов повержено: ${b.kl}.`, 3);
    if (b.sc > a.sc) { const s = e.scar[b.sc - 1], f = s && s.by && FOE[s.by]; add(e, `Рана оставила шрам${f ? `. Враг: ${f.n.toLowerCase()}` : ''}.`, 3); }
    if (b.mt && b.mt !== a.mt) { const q = byId(G.elves, b.mt); if (q) add(e, `Теперь пара: ${q.n}.`, 4); }
    if (b.nk && !a.nk && MODS.trace.NICK[b.nk]) add(e, `${g('Получил', 'Получила')} прозвище «${MODS.trace.NICK[b.nk].n}».`, 4);
    if (b.hd > a.hd) add(e, `Роща выбрала ${g('его', 'её')} главой.`, 4); if (b.ins > a.ins) add(e, 'Пришло озарение.', 3);
    e.tl = b;
  }
  const friend = a => a.fr ? byId(G.elves, a.fr) : null, pets = e => G.animals.filter(a => a.tame && a.fr === e.id);
  const row = q => `<div class="th"><span>${q.t}</span><b>год ${q.y}</b></div>`;

  MODS.trail = {
    pal(a) { const e = friend(a); return e ? `<p>Друг: ${e.n}, с ${a.fy}-го года.\nЕсли зверь погибнет, настроение друга: −8 на 3 месяца.</p>` : ''; },
    add, look, friend, pets, test: { NAMES, CAP },
    init(G) { for (const e of G.elves) e.tl ||= snap(e); },
    slow() { for (const e of G.elves) look(e); },
    /* навестить раненого: друг или пара на досуге садится рядом. e.vsT: до какого времени больше не навещает */
    visit(e) {
      if (e.vsT > G.t || G.foes.length || G.alarm || e.ord || e.wnd || e.hp < 60) return null;
      const q = G.elves.find(z => z !== e && !z.down && (z.wnd || z.hp < 55) && z.y < N === e.y < N && (e.mate === z.id || opin(e, z) >= 25) && !(z.job && z.job.k === 'fight')); if (!q) return null;
      e.vsT = G.t + DAY * 1.5; const l = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [Math.floor(q.x) + d[0], Math.floor(q.y) + d[1]]).find(p => p[1] >= 0 && pass(p[0], p[1])); return l ? { k: 'gaze', x: l[0] + .5, y: l[1] + .5, t: 6, m: 3, id: q.id } : null;
    },
    visited(e, q) { if (!q || q.down) return; e.fl = q.x < e.x ? 1 : 0; feel(q, `${gv(e, 'Навестил', 'Навестила')} ${e.n}`, 4, 2); feel(e, `${gv(e, 'Посидел', 'Посидела')} рядом с раненым: ${q.n}`, 2, 2); add(q, `Лечил${q.f ? 'а' : ''} раны, рядом сидел${e.f ? 'а' : ''} ${e.n}.`, 2); FX.push({ k: 'txt', x: q.x, y: q.y, t: '+4', c: '#a9e0a0' }); },
    /* песня допета: кто пел, когда и не в набег ли */
    built(b, cho) {
      b.by = cho.slice().sort((p, q) => voice(q) - voice(p)).slice(0, 5).map(e => e.n); b.bi = cho.map(e => e.id); b.yr = year(); b.bt0 = G.t; if (G.raid0 && G.foes.length) { b.wr = 1; b.hp = b.mh = Math.round(b.mh * 1.2); }
    },
    tamed(a) {
      const l = G.elves.filter(e => e.job && e.job.k === 'tame' && e.job.id === a.id).sort((p, q) => q.sk.beast - p.sk.beast || p.id - q.id), e = l.find(q => pets(q).length < PETS) || l[0]; if (!e) return;
      if (!a.nm) { const L = NAMES[a.k === 'deer' && fem(a) ? 'doe' : a.k === 'goat' && fem(a) ? 'she' : a.k] || other, u = G.animals.map(z => z.nm), f = L.concat(other).filter(n => !u.includes(n)); a.nm = f.length ? f[a.id % Math.min(f.length, L.length)] : `${L[a.id % L.length]} ${year()}`; }
      a.fr = e.id; a.fy = year(); say(`${e.n} даёт зверю имя: ${a.nm}. ${aName(a)} признаёт ${gv(e, 'его', 'её')} другом.`, 'good', a.x, a.y); add(e, `${gv(e, 'Подружился', 'Подружилась')} со зверем: ${a.nm}, ${aName(a).toLowerCase()}.`, 3);
    },
    /* гибель ручного зверя: другу тяжело, остальным легче */
    petDead(a, mo = 2) { const e = friend(a); if (!e) return think('Гибель ручного зверя', -6, mo, 2); for (const q of G.elves) if (q !== e) feel(q, 'Гибель ручного зверя', -3 * (hasT(q, 'kind') ? 2 : 1), 2); feel(e, `Погиб друг: ${a.nm}`, hasT(e, 'kind') ? -16 : -8, 3); add(e, `${gv(e, 'Потерял', 'Потеряла')} друга: ${a.nm}, ${aName(a).toLowerCase()}.`, 4); },
    dead(e) { for (const q of G.elves) if (q !== e && (q.mate === e.id || opin(q, e) >= 40)) add(q, `${gv(q, 'Потерял', 'Потеряла')} ${q.mate === e.id ? 'пару' : 'друга'}: ${e.n}.`, 5); for (const a of G.animals) if (a.fr === e.id) a.fr = 0; },
    slain(f) { if (!f.nm || !['lumber', 'goblin'].includes(f.fac)) return; const e = byId(G.elves, f.hit); if (e) add(e, `${gv(e, 'Сразил', 'Сразила')} вожака: ${f.nm}.`, 5); },
    ui: {
      elf(e) { const l = (e.ln || []).slice().reverse(), p = pets(e), n = l.length; return `${p.length ? `<p>Зверь-друг: ${p.map(a => `${a.nm}, ${aName(a).toLowerCase()}`).join('; ')}.</p>` : ''}${n ? `<h3 class="rh">В этой роще</h3>${l.slice(0, 5).map(row).join('')}${n > 5 ? `<details><summary>Раньше: ${n - 5}</summary>${l.slice(5).map(row).join('')}</details>` : ''}` : ''}`; },
      bld(b) { return b.by && b.by.length && b.st === 'done' ? `<p>${b.by.length > 1 ? 'Спели' : 'Песня одного голоса'}: ${b.by.join(', ')}. Год ${b.yr}.${b.wr ? '\nДопели в набег. Прочность: +20%.' : ''}</p>` : ''; }
    }
  };
}
