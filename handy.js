/* Песни леса: удобство. От причины настроения к делу, где взять недостающее, закреплённое здание, трофейное железо, полки для сырья и вещей, сад в комнате, подставка.
   G.pin { t: 'bld' | 'node', id | b, l }, G.iron [{ id, k: 'blade' | 'mail', x, y }] железо у павших врагов, e.iron 'blade' | 'mail' пока идёт бой,
   G.lent [{ g, e, s, keep }] вещи, взятые в набег с полок и подставок. Предмет stand: gi номер вещи; предмет gbed: g рост 0..1, null не засеяно. */
{
  const X = i => i % N, Y = i => (i / N | 0) % N, IT = MODS.room.IT, A = MODS.room.api, n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const rooms = () => G.blds.filter(b => b.k === 'room' && b.st === 'done' && MODS.crown.ok(b)), items = k => rooms().flatMap(b => b.it.filter(q => q.k === k && q.p >= 1).map(q => [q, b]));
  const btn = (a, v, t, k) => `<button ${k ? `class="${k}" ` : ''}data-m="handy" data-a="${a}" data-v="${v}">${t}</button>`;

  /* ---------- Причина настроения и что с ней делать ---------- */
  /* [начало причины, что поможет, куда вести: дело, подпись] */
  const FIX = [
    [/^(Есть нечего|Голодная порция|Скудная порция)/, 'Поможет: полная порция и больше еды.', 'open:plant:store'],
    [/^Усталость веков/, 'Сон не поможет. При усталости 80 эльф сам придёт с просьбой: новое дело или долгий сон.', ''],
    [/^Усталость/, 'Поможет: сон.', 'sleep'],
    [/^(Спать негде|Замерзаю без крыши)/, 'Поможет: ещё одно место для сна.', 'open:build:home'],
    [/^Живу с тем, кого не выношу/, 'Поможет: назначить другой дом.', 'home'],
    [/^(Сквозняк|Дом под землёй|Ветер в доме|Дома дыра|До дома не добраться)/, 'Причина в доме. Посмотрите его карточку.', 'home'],
    [/^Нас расселили/, 'Поможет: дом, где хватит места двоим.', 'open:build:home'],
    [/^(Лес редеет|Скорбь о срубленных|Отбились, но лес)/, 'Поможет: новые рощицы. Лес вырастет, и мысль уйдёт.', 'open:plant:beds'],
    [/^Скверна в корнях/, 'Уходит сама по 1 в месяц. Не добавляйте новой.', 'term:taint'],
    [/^Давно не видели неба/, 'Поможет: три дня на земле. Прикажите идти наверх.', 'sky'],
    [/^Сад для простых/, 'Поможет: важность «Сад» 1 или 0.', 'imp'],
    [/^Кто-то лучше в главном деле/, 'Поможет: больше такой работы. Умение растёт от неё.', 'imp'],
    [/^Ребёнок у родни/, 'Ребёнок вернётся, когда еды будет на 3 месяца.', 'open:plant:beds'],
    [/^Кровь при ребёнке/, 'Уйдёт сама. Поможет: ритуалы без крови.', ''],
    [/^Дар: мало скверны/, 'Пройдёт, когда скверны будет 5 и больше.', 'term:taint'],
    [/^Мою просьбу забыли/, 'Следите за просьбами в карточке эльфа.', '']
  ];
  const fixOf = t => FIX.find(q => q[0].test(t)), until = u => { const s = u - G.t; return s >= DAY * 1.5 ? `${Math.round(s / DAY)} мес` : `${Math.max(1, Math.ceil(s / DAY * MONTH_DAYS))} дн`; };
  const line = (e, q, rich) => { const f = q[1] < 0 && fixOf(q[0]), t = `<span>${q[0]}${q[2] > G.t ? `<small>ещё ${until(q[2])}</small>` : ''}${f && rich ? `<small>${f[1]}</small>` : ''}</span><b class="${q[1] > 0 ? 'pl' : 'mi'}">${q[1] > 0 ? '+' : '−'}${Math.abs(q[1])}</b>`; return f && f[2].startsWith('term:') ? `<button class="rel" data-tm="${f[2].slice(5)}">${t}</button>` : f && f[2] ? `<button class="rel" data-m="handy" data-a="fix" data-v="${e.id}|${f[2]}">${t}</button>` : `<div class="th">${t}</div>`; };
  /* чего ещё нет, а настроение оно подняло бы */
  const lift = e => {
    const l = [], add = (n, v, go) => l.push([n, v, go]), kinds = Object.keys(G.pan).filter(k => k !== 'flesh' && k !== 'dry' && G.pan[k] > 5).length, h = byId(G.blds, e.home);
    if (kinds < 3) add(`Разная еда: видов ${kinds} из 3`, kinds > 1 ? 3 : 7, 'open:plant:beds'); if (!A.hallV() && G.elves.length > 3) add('Зал собраний', 4, 'open:build:home'); if (h && h.k === 'room' && h.bt && h.bt.l < 2) add('Красивый дом', h.bt.l ? 1 : 2, 'home'); if (h && h.hut && G.elves.length > 2) add('Настоящий дом вместо шалаша', 2, 'open:build:home');
    if (!G.animals.some(a => a.tame && a.k === 'hare') && G.animals.some(a => !a.tame && a.k === 'hare' && !tameOk(a))) add('Ручной заяц', 2, 'hare'); return l.sort((a, b) => b[1] - a[1]).slice(0, 2);
  };
  const liftHtml = e => { const l = e.mood < 60 ? lift(e) : []; return l.length ? `<small>Что ещё поднимет:</small>${l.map(q => `<button class="rel" data-m="handy" data-a="fix" data-v="${e.id}|${q[2]}"><span>${q[0]}</span><b class="pl">+${q[1]}</b></button>`).join('')}` : ''; };
  const goFix = (v, C) => {
    const [id, w] = v.split('|'), e = byId(G.elves, +id), [k, p] = w.split(':'); if (k === 'open') return void C.open(w.slice(5)); if (!e) return;
    if (k === 'sleep') { const r = command(e, { t: 'sleep' }); if (r) return r; C.toast(`${e.n} идёт спать`, 'good'); return; } if (k === 'sky') { const r = refuse(e); if (r) return r; C.setLv(0); C.startPut({ m: 'ord', id: e.id }); return; }
    if (k === 'imp') { C.open('elves:prio'); setTimeout(() => { const i = G.elves.indexOf(e), d = document.querySelectorAll('#sheet details.prio')[i], r = d || document.querySelectorAll('#sheet table tr')[i + 1]; if (d) d.open = true; if (r) { r.classList.add('hl'); r.scrollIntoView({ block: d ? 'start' : 'center' }); } }, 80); return; }
    if (k === 'home') { const b = byId(G.blds, e.home); if (!b) return 'Дома пока нет'; const s = { t: 'bld', id: b.id }, c = ctr(b); C.open('sel'); C.sel = s; C.lookAt(c.x, c.y); return; }
    if (k === 'hare') { const a = G.animals.find(a => !a.tame && a.k === 'hare' && !tameOk(a)); if (!a) return 'Зайцев рядом нет'; C.open('sel'); C.sel = { t: 'animal', id: a.id }; C.lookAt(a.x, a.y); }
  };

  /* ---------- Где взять недостающее ---------- */
  const near = l => { let r = null, bd = 1e9; for (const i of l) { const d = Math.hypot(X(i) - N / 2, Y(i) - N / 2); if (d < bd) { bd = d; r = i; } } return r; };
  const rock = () => { const l = []; for (let i = 0; i < NN; i++) if (G.gr[i] === 4 && !G.tree[i]) l.push(i); return near(l); };
  const herdN = () => G.animals.filter(a => a.tame).length;
  const NEED = {
    vine: { r: /чутк[а-я]+ лоз/, n: 'Чуткая лоза', t: () => 'Её растят в мастерской лиан: комната с лиановой рамой.', go: () => 'item:vframe', b: 'Поставить раму' },
    mana: { r: /ман[ыу]/, n: 'Мана', t: () => `Её дают взрослые деревья: сейчас ${n1(manaSrc() * MANA_IN * DAY * (G.lv.moon > 3 ? 2 : 1))} в месяц. Сажайте рощицы.`, go: () => 'open:plant:beds', b: 'Посадить' },
    stone: { r: /глыб/, n: 'Глыбы', t: () => 'Их ломают у серых скал. Нужен эльф с ремеслом или пленник.', go: () => rock() == null ? '' : 'at:' + rock(), b: 'Показать скалу' },
    fib: { r: /волокн/, n: 'Волокно', t: () => 'Его дают кусты крапивы: +2 с куста. Кнопка «Собрать всё» есть здесь, в разделе «Одежда», и в меню «Сад», «Дикая еда».', go: () => { const i = near((G.sh && G.sh.nt || []).map(p => p.i)); return i == null ? '' : 'net:' + i; }, b: 'Показать крапиву' },
    shelf: { r: /полка для вещей/, n: 'Полка для вещей', t: () => 'Вмещает 6 вещей. Её ставят в любой комнате.', go: () => 'item:sgear', b: 'Поставить полку' },
    amber: { r: /янтар[яь]/i, n: 'Янтарь', t: () => 'Его дают вековые деревья в 6-м месяце и деревья рядом с погибшими в набеге.', go: () => { const l = []; G.tree.forEach((t, i) => { if (t && (t.g >= 2 || t.anc)) l.push(i); }); const i = near(l); return i == null ? '' : 'at:' + i; }, b: 'Показать дерево' },
    wool: { r: /шерст/, n: 'Шерсть', t: () => herdN() ? 'Её дают ручные звери весной, летом и осенью. Нужен эльф с важностью «Звери».' : 'Её дают ручные звери, а их у нас нет. Коснитесь козы, оленя или зайца и выберите «Спеть зверю».', go: () => herdN() ? 'open:plant:herd' : (a => a ? 'an:' + a.id : '')(G.animals.filter(a => !a.tame && ['goat', 'deer', 'hare'].includes(a.k)).sort((p, q) => Math.hypot(p.x - N / 2, p.y - N / 2) - Math.hypot(q.x - N / 2, q.y - N / 2))[0]), get b() { return herdN() ? 'Стадо' : 'Показать зверя'; } },
    logs: { r: /упавших ветвей/, n: 'Упавшие ветви', t: () => 'Их оставляют деревья, погибшие в набеге. Сами их не рубят.', go: () => '', b: '' },
    bars: { r: /слит(ок|к)/, n: 'Слитки', t: () => 'Их плавят из болотной руды, находят в небесном камне и поднимают песней дуба.', go: () => 'open:make:raw', b: 'Руда и камень' },
    seeds: { r: /сем(ян|ени)/, n: 'Семена', t: () => 'Они падают со взрослых деревьев и попадаются при уборке урожая.', go: () => 'open:plant:beds', b: 'Сад' },
    trees: { r: /взросл[а-я]+ дерев/, n: 'Взрослые деревья', t: () => 'Берёза растёт 7 месяцев, яблоня 12, дуб 17. Песнь роста ускоряет.', go: () => 'open:plant:beds', b: 'Посадить' },
    beds: { r: /мест[а]? для сна/, n: 'Место для сна', t: () => 'Его дают шалаш и ложе в доме.', go: () => 'open:build:home', b: 'Вырастить здание' },
    folk: { r: /голосов|в хор/, n: 'Голоса', t: () => 'Новые эльфы приходят, если есть место для сна, еда и настроение выше 42.', go: () => 'open:build:home', b: 'Вырастить здание' }
  };
  const LACK = /(^|[^а-яё])(нужн|не хватает|нет |мало |ждут посадки|ждёт семени)/i, wants = t => LACK.test(t) && !/их хватает|есть у всех/.test(t) && !(m => m && +m[2] >= +m[1])(/: (\d+), есть (\d+)/.exec(t)) ? Object.keys(NEED).filter(k => NEED[k].r.test(t)) : [];
  const goWhere = (g, C) => { const [k, p] = g.split(':'); if (k === 'an') { const a = byId(G.animals, +p); if (!a) return; C.setLv(0); const s = C.sel = { t: 'animal', id: a.id }; C.open('sel'); C.sel = s; C.repaint(); return void C.lookAt(a.x, a.y); } if (k === 'net') return void MODS.shop.ui.see(+p, C); if (k === 'item') return void MODS.make.ui.act('item', p, C); if (k === 'open') return void C.open(g.slice(5)); if (k === 'at') { C.setLv(0); return void C.lookAt(X(+p) + .5, Y(+p) + .5); } };
  /* под текстом отказа ставим строку «где взять», каждый товар один раз на экран */
  /* строка «где взять» для одного текста, её вставляет сама карточка */
  const srcOf = t => t.split(/[.\n]/).flatMap(wants)[0], srcHtml = k => { const q = NEED[k], g = q.go(); return `<div class="wh" data-k="${k}"><small><b>${q.n}.</b> ${q.t()}</small>${g ? `<button data-m="${g.startsWith('page:') ? g.slice(5) : 'handy'}" data-a="${g.startsWith('page:') ? '' : 'where'}" data-v="${g}"${g.startsWith('page:') ? ' data-pg="1"' : ''}>${q.b}</button>` : ''}</div>`; };
  function where(box) {
    if (document.getElementById('sheet').dataset.p === 'make') return; // «Ремесло» показывает это само, по касанию
    const had = new Set([...box.querySelectorAll('.wh')].map(q => q.dataset.k)); for (const el of box.querySelectorAll('.lock,button:disabled,small,p')) {
      if (el.closest('.wh,.say') || el.closest('details:not([open])') && !el.matches('.lock') || el.tagName !== 'BUTTON' && el.closest('button') && !el.closest('button:disabled') && !el.matches('.lock')) continue; const own = el.textContent; if (own.length > 420) continue; const parts = own.split(/[.\n]/).filter(s => LACK.test(s)); if (!parts.length) continue;
      for (const s of parts) for (const k of wants(s)) { if (had.has(k)) continue; had.add(k); const q = NEED[k], g = q.go(), at = el.closest('button') || el, d = document.createElement('div'); d.className = 'wh'; d.dataset.k = k; d.innerHTML = `<small><b>${q.n}.</b> ${q.t()}</small>${g ? `<button data-m="${g.startsWith('page:') ? g.slice(5) : 'handy'}" data-a="${g.startsWith('page:') ? '' : 'where'}" data-v="${g}"${g.startsWith('page:') ? ' data-pg="1"' : ''}>${q.b}</button>` : ''}`; at.after(d); }
    }
  }
  MODS.handySrc = { of: srcOf, html: srcHtml };
  /* то же самое словами, для всплывающих отказов */
  const hint = t => { const k = t.split(/[.\n]/).flatMap(wants)[0]; return k ? `${NEED[k].n}: ${NEED[k].t()}` : ''; };

  /* ---------- Закреплённое ---------- */
  const pinned = () => { const p = G.pin; if (!p) return null; if (p.t === 'node') return p; return byId(G.blds, p.id) ? p : null; };
  const pinIs = (t, id) => { const p = pinned(); return !!p && p.t === t && (t === 'node' ? p.b + p.l === id : p.id === id); };
  const pinBtn = (t, id) => btn('pin', t + ':' + id, pinIs(t, t === 'node' ? id.replace(':', '') : id) ? 'Открепить' : 'Закрепить на экране');
  function pinText() {
    const p = pinned(); if (!p) return ''; if (p.t === 'node') { const T = MODS.study.test, n = T.now(), on = n && n[0] === p.b && n[1] === p.l, c = T.costAt(p.b, p.l), g = MODS.study.got(p.b, p.l) | 0; return `${MODS.study.title(p.b, p.l)}: ${g} из ${c}${on ? '' : ', сейчас не изучают'}`; }
    const b = byId(G.blds, p.id), nm = b.k === 'room' ? A.name(b) : bInfo(b).n, s = sites().find(q => q.id === b.id), on = s ? G.elves.filter(e => e.job && e.job.k === 'sing' && e.job.id === s.id).length : 0;
    if (s && b.st !== 'grow') return `${nm}: хор ${on} из ${s.need}, спето ${(b.st === 'done' ? b.up || 0 : b.p || 0) * 100 | 0}%`; if (b.k === 'room' && b.st === 'grow') return `${nm}: ${MODS.room.ui.lab(b).replace(/^С/, 'с').replace(/^Р/, 'р').replace(/^Н/, 'н')}`;
    if (b.st === 'grow') { const c = maskOf(b).join('').replace(/[^#]/g, '').length, ok = cellsOf(b).filter(([x, y]) => (t => t && !t.o && t.g >= 1)(G.tree[ix(x, y)])).length; return `${nm}: выросло деревьев ${ok} из ${c}`; }
    if (b.k === 'room') { const w = b.it.filter(q => q.p < 1).length; return w ? `${nm}: ждут мастера ${w}` : `${nm}: всё готово`; } return `${nm}: прочность ${Math.round(b.hp)}`;
  }

  /* ---------- Трофейное железо ---------- */
  const IRON = { blade: { n: 'Клинок врага', d: 'Урон: +10%. Вещи, магия и обида вместе: до +15%.' }, mail: { n: 'Кольчуга врага', d: 'Защита: +40%. Вместе с корой: до 50%.' } }, DROP = { orc: 'mail', xbow: 'blade' };
  const wearers = () => G.elves.filter(e => e.iron || e.job && e.job.k === 'iron' || e.ord && e.ord.k === 'iron').length, ironCap = () => Math.max(1, Math.floor(G.elves.length / 6));
  /* бой беды: врагов не меньше, чем бойцов, или кто-то уже лежит */
  const dire = () => G.foes.length > 0 && !!G.raid0 && (G.foes.length >= G.elves.filter(e => !e.down && e.pr.guard > 0 && e.hp > 30).length || G.elves.some(e => e.down));
  const ironNo = e => !dire() ? 'Только в тяжёлом бою: врагов не меньше, чем бойцов, или есть раненый' : e.iron ? 'Железо уже на нём' : wearers() >= ironCap() ? `Железо носят не больше ${ironCap()}` : refuse(e);
  function bury() {
    const l = G.elves.filter(e => e.iron); for (const e of l) { delete e.iron; feel(e, 'Носил железо врага', -4, 3); for (const q of G.elves) if (q !== e) { const r = rel(q, e.id); r.m -= 10; } } G.iron = [];
    if (l.length) say(`Железо врага зарыли. ${l.map(e => e.n).join(', ')}: настроение −4 на 3 месяца, мнение остальных −10.`, 'warn');
  }

  /* ---------- Полки и подставка ---------- */
  Object.assign(IT, {
    sraw: { n: 'Полка для сырья', w: 1, l: 4, g: 'store', flat: 1, d: 'На ней лежат волокно, шерсть, глыбы, слитки и янтарь.\nВ одной комнате со станком: работа на 10% быстрее.' },
    sgear: { n: 'Полка для вещей', w: 1, l: 4, g: 'store', flat: 1, d: 'Место для вещей впрок: 6.\nНа ней лежат оружие, кора, одежда, украшения и скульптуры.\nВ набег оружие берут дозорные, потом возвращают.' },
    stand: { n: 'Подставка', w: 1, l: 6, g: 'deco', flat: 1, d: 'На неё ставят ладную или дивную вещь.\nКрасота комнаты: +2.\nВ набег вещь берёт дозорный, потом возвращает.' },
    flowers: { n: 'Цветник под просветом', w: 1, l: 3, g: 'deco', bt: .5, pass: 1, flat: 1, seed: 1, d: 'Кроны над ним расступаются.\nКрасота комнаты: +0,5, не больше трёх.\nВ храме Лесу: мана +0,5 в месяц, до +1,5.\nПод просветами: до четверти пола.\nЦена: 1 семя.' },
    gbed: { n: 'Грядка под просветом', w: 1, l: 5, g: 'deco', flat: 1, d: `Ягоды в комнате.\nСев: с 1-го по 6-й месяц.\nЗреет: 2 месяца.\nЕда: ${CROPS.berry.y} за сбор.\nПод просветами: до четверти пола.` }
  });
  const open1 = b => b.it.filter(q => q.k === 'flowers' || q.k === 'gbed').length;
  /* почему нельзя поставить; вызывает cant1 в room.js */
  const cant = (b, k, skip) => k !== 'flowers' && k !== 'gbed' ? '' : b.lv === 2 ? 'Под землёй просвета нет' : open1(b) - (skip && (skip.k === 'flowers' || skip.k === 'gbed') ? 1 : 0) >= Math.floor(b.fl.length / 4) ? 'Под просветами уже четверть пола' : '';
  const free1 = () => G.gear.filter(g => !g.e && !g.w && !(g.fr > G.t)), allSt = () => G.blds.flatMap(b => (b.it || []).filter(q => q.k === 'stand').map(q => [q, b])), onStand = g => allSt().some(([q]) => q.gi === g.id), stands = q => { const g = q.gi && byId(G.gear, q.gi); return g && !g.w && (!g.e || (G.lent || []).some(l => l.g === g.id)) ? g : null; };
  const shelved = () => free1().filter(g => !onStand(g)).slice(0, items('sgear').length * 6);
  const rawN = () => [['fib', 'волокно', G.sh.fib], ['wool', 'шерсть', G.wool | 0], ['stone', 'глыбы', G.stone_n | 0], ['bars', 'слитки', Object.values(G.bar).reduce((a, b) => a + b, 0)], ['amber', 'янтарь', G.sh.amber], ['logs', 'упавшие ветви', G.sh.logs]].filter(q => q[2] > 0);
  const lend = () => { G.lent = []; for (const g of [...items('stand').map(([q]) => stands(q)).filter(Boolean), ...shelved()]) { if (g.e || G.lent.some(l => l.g === g.id) || g.k !== 'mail' && g.q < 1 || MODS.craft.mk.KIND[g.k].tool) continue; const e = G.elves.filter(z => !z.down && z.pr.guard > 0 && !G.gear.some(q => q.e === z.id && q.k === g.k)).sort((a, b) => b.pr.guard - a.pr.guard || b.sk.guard - a.sk.guard || a.id - b.id)[0]; if (!e) continue; G.lent.push({ g: g.id, e: e.id, keep: g.keep | 0 }); g.e = e.id; } };
  const back = () => { for (const l of G.lent || []) { const g = byId(G.gear, l.g); if (g && (g.e === l.e || !g.e)) { g.e = 0; g.keep = l.keep; delete g.fr; } } G.lent = []; };
  const sync = () => { for (const [q, b] of allSt()) { const g = q.gi && byId(G.gear, q.gi), on = stands(q) ? 1 : 0; if (q.gi && !on && !(g && g.w)) q.gi = 0; if ((q.on | 0) !== on) { q.on = on; A.calc(b); } } };

  /* ---------- Грядка в комнате ---------- */
  const ripe = q => q.g != null && q.g >= 1, sowOk = q => q.g == null && EV() || q.g == null && !WI() && month() >= CROPS.berry.m[0] && month() <= CROPS.berry.m[1];
  function bedJob(e) { const T = new Set(G.elves.filter(z => z !== e && z.job && z.job.k === 'gbed').map(z => z.job.q)); let r = null, bd = 1e9; for (const [q, b] of items('gbed')) if ((ripe(q) || sowOk(q)) && !T.has(q.id)) { const d = Math.hypot(X(q.i) - e.x, Y(q.i) - flatY(e.y)); if (d < bd) { bd = d; r = { k: 'gbed', id: b.id, q: q.id, w: 0 }; } } return r; }
  function bedRun(e, j, dt, a) {
    const b = byId(G.blds, j.id), q = b && b.it && MODS.crown.ok(b) && b.it.find(z => z.id === j.q); j.w += dt; if (!q || !ripe(q) && !sowOk(q) || G.foes.length || j.w > 60) { a.fin(); return true; } const p = { x: X(q.i) + .5, y: (q.i / N | 0) + .5 }; if (!go(e, p.x, p.y, dt, 1)) return true; e.mv = 0;
    if (hyp(e, p) > 1.6) { a.fin(); return true; } if (!a.act('garden', 1.5)) return true; if (!ripe(q)) q.g = 0; else { const y = CROPS.berry.y * (G.lv.grow > 2 ? 1.5 : G.lv.grow > 1 ? 1.25 : 1) * MODS.years.crop(); addFood('berry', y); q.g = null; FX.push({ k: 'txt', x: e.x, y: e.y - .7, t: '+' + y.toFixed(1).replace('.', ','), c: '#ffe9a8' }); } a.fin(); return true;
  }

  MODS.handy = {
    shelfN: () => items('sgear').length, cant, where, hint, line, liftHtml, pinBtn, pinText, pinned, stands, onStand, t: { wants, FIX, NEED, lift, dire, ironNo, bury, lend, back, shelved, rawN },
    init(g) { g.iron ??= []; g.lent ??= []; },
    jobn: { iron: 'идёт за железом врага', gbed: 'работает на грядке в комнате' },
    dmg: e => e.iron === 'blade' ? .1 : 0, share: e => e.iron === 'mail' ? .4 : 0,
    raid() { back(); lend(); }, raided() { back(); bury(); },
    slain(f) { const k = DROP[f.k]; if (!k || !G.raid0 || f.y >= N || G.iron.length > 3 || !dire()) return; G.iron.push({ id: G.nid++, k, x: f.x, y: f.y }); if (!G.iron1) { G.iron1 = 1; say(`У павшего врага осталось железо: ${IRON[k].n.toLowerCase()}. Надеть его можно в карточке эльфа, пока идёт бой.`, 'warn', f.x, f.y); } },
    obey(e, o) { if (o.k !== 'iron') return null; const w = G.iron.find(q => q.id === o.id); if (!w || !G.foes.length) { e.ord = null; return null; } return { k: 'iron', id: o.id }; },
    work(e, w) { return w === 'garden' && !G.foes.length ? bedJob(e) : null; },
    run(e, j, dt, a) {
      if (j.k === 'gbed') return bedRun(e, j, dt, a); if (j.k !== 'iron') return false; const w = G.iron.find(q => q.id === j.id); j.T = (j.T || 0) + dt; if (!w || !G.foes.length || j.T > 40) { e.ord = null; a.fin(); return true; }
      if (!go(e, w.x, w.y, dt, .7)) return true; if (hyp(e, w) > 1.5) { e.ord = null; a.fin(); return true; } G.iron = G.iron.filter(q => q !== w); e.iron = w.k; e.ord = null; say(`${e.n} ${gv(e, 'надел', 'надела')}: ${IRON[w.k].n.toLowerCase()}. ${IRON[w.k].d}`, 'warn', e.x, e.y); a.fin(); return true;
    },
    slow(dt) {
      if (!G.foes.length && (G.iron.length || G.elves.some(e => e.iron))) bury(); if (!G.foes.length && G.lent.length) back(); sync();
      for (const [q] of items('gbed')) if (q.g != null) { if (q.g < 1 && season() === 3) q.g = null; else if (q.g < 1) q.g = Math.min(1, q.g + dt / (DAY * CROPS.berry.days)); }
      const p = G.pin; if (p) { if (p.t === 'node' ? MODS.study.lvOf(p.b) >= p.l : !byId(G.blds, p.id)) G.pin = null; else if (p.t === 'bld' && !p.k0) { const b = byId(G.blds, p.id); if (b.st === 'done' && !(b.it || []).some(q => q.p < 1)) G.pin = null; } }
    },
    /* сырьё под рукой: сколько труда добавить мастерской */
    raw: b => b.it.some(q => q.k === 'sraw' && q.p >= 1) ? .1 : 0,
    ui: {
      act(a, v, C) {
        if (a === 'fix') return goFix(v, C); if (a === 'where') return goWhere(v, C);
        if (a === 'pin') { const [t, x, l] = v.split(':'); if (t === 'node') { G.pin = pinIs('node', x + l) ? null : { t, b: x, l: +l }; } else { const b = byId(G.blds, +x); G.pin = pinIs('bld', +x) || !b ? null : { t, id: +x, k0: b.st === 'done' && !(b.it || []).some(q => q.p < 1) ? 1 : 0 }; } C.toast(G.pin ? 'Закреплено на экране' : 'Откреплено', 'good'); return; }
        const s = C.sel; if (a === 'iron') { const e = s && byId(G.elves, s.id), w = G.iron.find(q => q.id === +v); if (!e || !w) return 'Железа здесь уже нет'; const no = ironNo(e); if (no) return no; give(e, { k: 'iron', id: w.id }); C.toast(`${e.n} идёт за железом`, 'warn'); return; }
        const b = s && s.t === 'bld' && byId(G.blds, s.id); if (a === 'set' && b && b.it) { const q = b.it.find(z => z.id === s.it && z.k === 'stand'), g = byId(G.gear, +v); if (!q || G.foes.length) return 'Сейчас не до этого'; const o = stands(q); if (o) o.keep = 1; q.gi = 0; if (g) { if (g.w) return 'Эта вещь у мастера'; g.e = 0; g.keep = 1; delete g.fr; for (const [z] of allSt()) if (z.gi === g.id) z.gi = 0; q.gi = g.id; } for (const r of rooms()) if (r.it.some(z => z.k === 'stand')) A.calc(r); }
      },
      elf(e) {
        const h = e.iron ? `<div class="th"><span>${IRON[e.iron].n}<small>После боя его зароют.</small></span><b>${IRON[e.iron].d}</b></div>` : ''; if (!G.foes.length || !G.iron.length || e.down || e.iron) return h; if (e.ord && e.ord.k === 'iron') return '<div class="th"><span>Идёт за железом врага</span></div>'; const no = ironNo(e);
        return h + `<div class="card flat"><h3>Железо врага</h3><small>После боя: настроение −4 на 3 месяца, мнение остальных −10.\nНосят не больше: ${ironCap()}.${no ? `\n${no}.` : ''}</small>${no ? '' : `<div class="row wrap">${G.iron.slice(0, 3).map(w => btn('iron', w.id, `${IRON[w.k].n}<small>${IRON[w.k].d}</small>`)).join('')}</div>`}</div>`;
      },
      /* сколько выстрелов до победы */
      foe(f) { const sg = MODS.runef.signs(f), now = sg.length ? `<p><b>Руны на нём:</b> ${sg.join(', ').toLowerCase()}.</p>` : '', G1 = G.elves.filter(e => !e.down && (e.pr.guard > 0 || G.alarm === 1)); if (!G1.length || !mayHit(f)) return now; const d = G1.reduce((s, e) => s + hitDmg(e, f), 0) / G1.length, n = Math.max(1, Math.ceil(f.hp / Math.max(.1, d))), w = Math.ceil(n / G1.length); return now + `<p>Выстрелов до победы: около ${n}.\nБойцов: ${G1.length}. Если стреляют все: по ${w} на каждого.</p>`; }
    }
  };

  /* предмет в карточке комнаты; виды полок и подставки */
  MODS.room.look = (q, b) => q.k === 'sraw' ? { kind: 'raw', fill: Math.min(3, rawN().length) } : q.k === 'sgear' ? { kind: 'gear', fill: Math.min(3, Math.ceil((shelved().length + MODS.shop.spareN()) / 2)) }  : q.k === 'stand' ? { fill: stands(q) ? 1 : 0 } : null;
  for (const k of ['loom', 'carve', 'amber']) { const f = MODS.room.LAY[k]; MODS.room.LAY[k] = b => [...f(b), 'sraw']; }
  const was = MODS.room.itemUi; MODS.room.itemUi = (q, b) => {
    const h = was ? was(q, b) || '' : ''; if (q.p < 1) return h; if (q.k === 'sraw') return h + `<small>${rawN().map(z => `${z[1][0].toUpperCase() + z[1].slice(1)}: ${z[2]}.`).join('\n') || 'Сырья пока нет.'}</small>`;
    if (q.k === 'sgear') return h + `<small>${[...shelved().map(g => `«${g.n}»`), ...MODS.shop.goods().map(z => `${z.n.toLowerCase()}: ${z.max}`)].join(', ') || 'Свободных вещей нет.'}</small>`; if (q.k === 'gbed') return h + `<small>${q.g == null ? sowOk(q) ? 'Ждёт сева.' : 'Сеют с 1-го по 6-й месяц.' : ripe(q) ? 'Ягоды созрели.' : `Растёт: ${q.g * 100 | 0}%.`}</small>`;
    if (q.k !== 'stand') return h; const g = stands(q), l = free1().filter(z => z.q > 1 && z !== g && !onStand(z)).slice(0, 6); return h + `<small>${g ? `Здесь: «${g.n}»${g.e ? ', сейчас в бою' : ''}.` : q.gi ? 'Вещь у мастера, скоро вернётся.' : 'Пусто.'}</small><div class="row wrap">${g ? btn('set', 0, 'Снять вещь') : ''}${l.map(z => btn('set', z.id, `Поставить «${z.n}»`)).join('')}</div>${!g && !l.length ? '<small>Свободных ладных и дивных вещей нет.</small>' : ''}`;
  };
}
