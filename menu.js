/* Песни леса: устройство меню. Где что лежит, решается только здесь.
   Порядок взят у RimWorld и Dwarf Fortress: всё, что ставят на карту, в меню «Строить» по видам;
   всё, что делают руками, в «Ремесле»; война, соседи и эльфы отдельно.
   Раздел открывают так: C.open('build:wall'). Кнопка в разметке: data-m="menu" data-a="go" data-v="build:wall". */
{
  const SECT = {
    build: [['home', 'Комнаты'], ['wall', 'Стены и двери'], ['item', 'Мебель'], ['work', 'Мастерские'], ['lore', 'Знания и магия'], ['guard', 'Оборона'], ['mech', 'Механизмы'], ['yard', 'Двор']],
    plant: [['beds', 'Грядки'], ['store', 'Запасы'], ['wild', 'Дикая еда'], ['herd', 'Звери']],
    make: [['food', 'Кухня и вино'], ['wear', 'Одежда'], ['arms', 'Оружие'], ['jew', 'Украшения'], ['stat', 'Скульптуры'], ['rune', 'Руны'], ['vine', 'Лианы'], ['raw', 'Руда и камень']],
    magic: [['spell', 'Чары'], ['rit', 'Ритуалы']],
    elves: [['list', 'Все эльфы'], ['prio', 'Важность дел'], ['call', 'Призвания'], ['bed', 'Кто где спит'], ['fun', 'Красота и праздники'], ['hurt', 'Раны и диковины']],
    war: [['raid', 'Набеги'], ['tact', 'Тактика'], ['capt', 'Пленники']],
    world: [['folk', 'Гости и соседи'], ['trek', 'Походы']],
    log: [['rec', 'Записи'], ['book', 'Книги рощи'], ['help', 'Обучение'], ['set', 'Настройки']]
  };
  const cur = {}; for (const p in SECT) cur[p] = SECT[p][0][0];
  /* страницы модулей, у которых теперь есть своё место в меню */
  const PAGE = { calling: 'elves:call', bed: 'elves:bed', beauty: 'elves:fun', spark: 'elves:hurt', stun: 'war:tact', captive: 'war:capt', trade: 'world:folk', trek: 'world:trek', craft: 'make:raw' };
  const seen = p => SECT[p].filter(t => p !== 'make' || (t[0] !== 'rune' || MODS.rune.open1()) && (t[0] !== 'vine' || has(['vine', 1])));
  const go = (v, t, k) => `<button ${k ? `class="${k}" ` : ''}data-m="menu" data-a="go" data-v="${v}">${t}</button>`;
  const head = t => `<h3 class="rh">${t}</h3>`, pageOf = m => MODS[m].ui.page()[1], hook = (m, n) => MODS[m] && MODS[m].ui[n] ? MODS[m].ui[n]() || '' : '';
  const link = (v, t, d) => `<button class="card flat" data-m="menu" data-a="go" data-v="${v}"><h3>${t}</h3><small>${d}</small></button>`;

  /* здание из дерева: одна карточка для всех разделов */
  const lock = () => MODS.years.no('build'), can = k => !BUILD[k].old && has(BUILD[k].need);
  const bld = (C, ...l) => l.map(k => {
    const b = BUILD[k], no = lock(); if (b.old) return '';
    if (!has(b.need)) return `<button class="card pale" data-m="menu" data-a="node" data-v="${b.need.join('')}"><img src="${C.pic(k)}" alt=""><h3>${b.n}</h3><small>${b.d.split('\n')[0]}</small><span class="lock">Сначала изучите в меню «Древо»</span></button>`;
    return `<button class="card" data-tip="${C.btip(k)}" data-b="${k}" ${no ? 'disabled' : ''}><img src="${C.pic(k)}" alt=""><h3>${b.n}</h3><small>${b.d}</small><span class="${no ? 'lock' : 'm'}">${no ? 'Обет сада' : `${C.mask(b.mask)}Хор от ${b.choir} до ${b.max}${b.mana ? ', мана ' + b.mana : ''}`}</span></button>`;
  }).join('');

  /* комнаты: сразу ясно, зачем каждая и что в неё поставить */
  const ROOM = {
    home: ['bed', 'Дом', 'Здесь спят. Внутри нужны ложа.\nКрасивый дом поднимает настроение.'], hall: ['seat', 'Зал собраний', 'Здесь собирается вся роща.\nНастроение всех: до +10.'], store: ['shelf', 'Склад', 'Еда и вещи лежат на полках.\nПолка для еды: запас +60.'],
    temple: ['altar', 'Храм', 'Здесь поют Лесу, Луне и павшим.\nВнутри нужен алтарь.'], books: ['book', 'Библиотека', 'Эльфы пишут и читают книги.\nИсследования идут быстрее.'], none: ['stool', 'Пустая комната', 'Назначение решите потом. Подойдёт любая мебель.']
  };
  const WORK = {
    kitchen: ['hearth', 'Кухня с очагом', 'Варят обеды.\nСытость: от +33% до +90%.', 'food'], loom: ['loom', 'Ткацкая', 'Шьют рубахи и плащи, чинят одежду.', 'wear'], carve: ['carver', 'Мастерская ваятеля', 'Делают скульптуры для комнат.', 'stat'], amber: ['amber', 'Янтарная', 'Делают кольца, венец и янтарь с чарами.', 'jew'],
    rune: ['rune', 'Рунная', 'Наносят руны на оружие и одежду.', 'rune'], winery: ['press', 'Винодельня', 'Давят виноград и держат вино в бочках.', 'food'], vines: ['vframe', 'Мастерская лиан', 'Растят чуткую лозу для механизмов.', 'vine']
  };
  const cells = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'клетки' : 'клеток'}`, rooms = () => G.blds.filter(b => b.k === 'room'), icon = k => MODS.room.kit.icon(k);
  const open1 = k => (k !== 'rune' || has(['rune', 1])) && (k !== 'vines' || has(['vine', 1]));
  const room = k => { const q = ROOM[k], R = MODS.room.ROLE[k], n = rooms().filter(b => b.rm === k).length; return R ? `<button class="card" ${lock() ? 'disabled' : ''} data-m="room" data-a="draw" data-v="${k}"><img src="${icon(q[0])}" alt=""><h3>${q[1]}${n ? `, есть ${n}` : ''}</h3><small>${q[2]}</small><span class="m">Пол от ${cells(R[1])}. Стены рисуете вы</span></button>` : ''; };
  const work = k => {
    const q = WORK[k], R = MODS.room.ROLE[k]; if (!R || !open1(k)) return ''; const on = rooms().some(b => b.it.some(z => z.k === q[0]));
    return `<div class="card mk"><img src="${icon(q[0])}" alt=""><h3>${q[1]}${on ? ', есть' : ''}</h3><small>${q[2]}\nПол от ${cells(R[1])}.</small><div class="row">${on ? go('make:' + q[3], 'Заказать вещи', 'go') : ''}<button ${on ? '' : 'class="go" '}${lock() ? 'disabled ' : ''}data-m="room" data-a="draw" data-v="${k}">Новая комната</button>${rooms().length ? `<button data-m="make" data-a="item" data-v="${q[0]}">В готовую комнату</button>` : ''}</div></div>`;
  };
  /* дверь в любую стену любой комнаты */
  const door = () => { const l = rooms().filter(b => !b.lv), bad = l.filter(b => b.nd).length; return `<button class="card" ${l.length ? '' : 'disabled'} data-m="menu" data-a="door"><img src="${MODS.defense.ui.thumb('gate')}" alt=""><h3>Дверь комнаты</h3><small>Коснитесь любой стены комнаты, и в ней появится проход.\nКоснитесь двери, чтобы убрать её.</small><span class="${l.length && !bad ? 'm' : 'lock'}">${!l.length ? 'Сначала нарисуйте комнату' : bad ? `Комнат без выхода: ${bad}` : 'Бесплатно, открывается сразу'}</span></button>`; };

  const B = {
    home: C => `<p data-intro="build">Выберите комнату и нарисуйте её стены на карте. Крыша появится сама. Дверь и мебель ставят потом, в соседних разделах.</p>${rooms().length ? '' : head('Первый дом') + bld(C, 'bud') + head('Комнаты')}${room('home')}${room('store')}${room('hall')}${room('temple')}${room('books')}${room('none')}${MODS.room.ui.levels()}${head('Из одного дерева')}${rooms().length ? bld(C, 'bud', 'cellar', 'pen') : bld(C, 'cellar', 'pen')}`,
    wall: C => `${door()}${hook('defense', 'build') || link('tree', 'Стены вокруг рощи', 'Живую стену, калитку и мост откроет меню «Древо», «Узоры стражи».')}${has(['vine', 1]) ? head('Из лиан') + MODS.mech.ui.dev('door') + MODS.mech.ui.lift() : ''}<p>Стены комнаты рисуют вместе с комнатой. Полы кладут из карточки комнаты: коснитесь её на карте.</p>`,
    item: () => MODS.make.ui.furn(),
    work: C => `<p data-intro="work">Мастерская это комната со станком. Вещи потом заказывают в меню «Ремесло».</p>${Object.keys(WORK).map(work).join('')}${bld(C, 'forge')}${hook('tent', 'build')}`,
    lore: C => bld(C, 'desk', 'lib', 'ring', 'bath', 'world') + link('tree', 'Древо исследований', 'Новые здания, песни и умения.'),
    guard: C => `${bld(C, 'tower', 'hedge')}${hook('captive', 'build')}${has(['vine', 1]) ? head('Ловушки') + MODS.mech.ui.dev('snare') + MODS.mech.ui.dev('thorn') + MODS.mech.ui.dev('moss') + head('Ров') + MODS.mech.ui.moat() : ''}${link('build:wall', 'Стены, калитка и мост', 'Лежат в разделе «Стены и двери».')}${link('war:raid', 'Набеги и тревога', 'Когда ждать врага и что приказать эльфам.')}`,
    mech: () => MODS.mech.ui.view(),
    yard: () => `${hook('arena', 'build')}${MODS.street.ui.view()}`
  };

  const VIEW = {
    build: (t, P, C) => (lock() ? `<p class="lock">${lock()} начинать стройку.</p>` : '') + B[t](C),
    plant: (t, P) => ({ beds: P.beds, store: P.store, wild: P.wild, herd: () => MODS.captive.ui.part('herd') + link('build:home', 'Звериная поляна', 'Место для ручных зверей: +6. Лежит в меню «Строить», «Комнаты».') })[t](),
    make: t => t === 'raw' ? MODS.captive.ui.part('stone') + pageOf('craft') : MODS.make.ui.tab(t),
    magic: (t, P) => t === 'rit' ? P.rit() : MODS.study.ui.magicPage(),
    elves: (t, P) => ({ list: P.list, prio: P.prio, call: () => pageOf('calling'), bed: () => pageOf('bed'), fun: () => pageOf('beauty'), hurt: () => pageOf('spark') })[t](),
    war: (t, P) => ({ raid: P.raid, tact: () => pageOf('stun'), capt: () => MODS.captive.ui.part('capt') })[t](),
    world: t => `${t === 'trek' && !G.world ? '' : '<div class="row"><button data-act="world">Карта и история мира</button></div>'}${pageOf(t === 'folk' ? 'trade' : 'trek')}`,
    log: (t, P) => ({ rec: P.rec, book: P.book, set: P.set, help: () => MODS.tutor ? MODS.tutor.ui.help() : '' })[t]()
  };

  MODS.menu = {
    SECT, PAGE, what: k => (ROOM[k] || WORK[k] || [])[2] || '', STN: Object.values(WORK).map(q => q[0]),
    /* 'build:wall' -> панель 'build' с открытым разделом; 'mod' со страницей модуля -> её место в меню */
    route(p, mod) { if (p === 'mod' && PAGE[mod]) p = PAGE[mod]; if (p === 'rit') p = 'magic:rit'; const [a, t] = p.split(':'); if (t && SECT[a] && seen(a).some(q => q[0] === t)) cur[a] = t; return a; },
    list: seen,
    at: p => SECT[p] ? `${p}:${cur[p]}` : p,
    view(p, P, C) { if (!seen(p).some(t => t[0] === cur[p])) cur[p] = seen(p)[0][0]; return VIEW[p](cur[p], P, C); },
    /* столбец разделов слева от содержимого */
    rail: p => SECT[p] ? seen(p).map(t => `<button data-m="menu" data-a="go" data-v="${p}:${t[0]}" class="${t[0] === cur[p] ? 'on' : ''}" ${t[0] === cur[p] ? 'aria-current="true"' : ''}>${t[1]}</button>`).join('') : '',
    ui: {
      act(a, v, C) {
        if (a === 'go') { C.open(v); return; }
        if (a === 'node') { MODS.study.ui.show(v); C.open('tree'); setTimeout(() => { const n = document.querySelector('#sheet .tr .on'); if (n) n.scrollIntoView({ block: 'center' }); }, 80); return; }
        if (a === 'door') { const D = b => Math.hypot(b.cx - C.cam.x, b.cy - C.cam.y) - (b.nd ? 1e3 : 0), b = rooms().filter(q => !q.lv).sort((p, q) => D(p) - D(q))[0]; if (!b) return 'Сначала нарисуйте комнату'; C.setLv(0); if (Math.hypot(b.cx - C.cam.x, b.cy - C.cam.y) > 6) C.lookAt(b.cx, b.cy); C.startPut({ m: 'mod', mod: 'room', what: 'door', id: b.id, all: 1, a: null, n: 1 }); }
      }
    }
  };
}
