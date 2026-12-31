/* Песни леса: обучение. Три части:
   STEP: шаги для новой рощи. Шаг засчитывает сама игра, когда игрок сделал дело (открыть меню мало), а нужная кнопка обведена.
   О сделанном сообщают ui.js и room.js: MODS.tutor.did('prio' | 'item' | 'hide').
   LES: уроки по случаю. Урок приходит, когда случилось новое (пленник, раненый, гости), и каждый один раз.
   help(): раздел «Летопись», «Обучение»: все уроки и список, где что лежит.
   Что пройдено, помнит браузер (elfworld-tut), а не партия. Шаг новой рощи лежит в G.tut. */
{
  const KEY = 'elfworld-tut', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  let M = null; const mem = () => M || (M = { seen: {}, ...read() }), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) { } };
  const rooms = () => G.blds.filter(b => b.k === 'room'), sown = () => G.crop.filter(Boolean).length, pc = () => document.body.classList.contains('pc'), sheet = () => document.getElementById('sheet').dataset.p, nav = p => `#nav [data-p=${p}]`, rail = v => `#rail [data-v="${v}"]`;
  const at = p => MODS.menu.at(p);
  /* D: что игрок сделал сам с начала обучения; cast0: сколько чар спето до него */
  let D = {}, cast0 = 0; const bud = () => G.blds.find(b => b.k === 'bud'), pct = b => Math.floor(Math.min(1, b.p) * 100), reset = () => { D = {}; cast0 = G.st.cast || 0; };
  /* первый предмет, для которого в комнатах есть место; место ищем не чаще раза в секунду */
  let fit = { t: 0, k: '' }; const fits = () => { if (sheet() !== 'build' || at('build') !== 'build:item') return ''; if (Date.now() - fit.t > 1000) { const l = [...document.querySelectorAll('#sb [data-m=make][data-a=item]:not(:disabled)')].map(b => b.dataset.v); fit = { t: Date.now(), k: ['flowers', 'pot', 'stool'].concat(l).find(k => l.includes(k) && MODS.room.kit.spots(k).length) || '' }; } return fit.k && `#sb [data-a=item][data-v="${fit.k}"]`; };
  /* s: что обвести, от самого близкого к делу; go: что открыть кнопкой «Показать» */
  const STEP = [
    { t: 'Осмотритесь', h: () => pc() ? 'Двигайте карту мышью или клавишами WASD. Колесо: ближе и дальше.' : 'Ведите по карте пальцем. Двумя пальцами: ближе и дальше.', f: v => v.moved, s: [] },
    { t: 'Выберите эльфа', h: () => 'Коснитесь эльфа на карте или вверху экрана. В карточке видно, чем он занят, что умеет и что ему мешает.', f: v => v.elf, s: ['#qe button'] },
    { t: 'Посадите четыре грядки', h: () => 'Диких ягод надолго не хватит, зимой кормит сад. Меню «Сад»: нажмите «Посадить недостающее», и грядки лягут сами. Или ставьте их по одной.', n: () => `Грядок: ${Math.min(4, Math.round(sown() / 8))} из 4.`, f: () => sown() >= 28, s: ['#py', '#sb [data-m=wild][data-a=fill]', '#sb [data-pl=plot]', rail('plant:beds'), nav('plant')], go: 'plant:beds' },
    { t: 'Вырастите шалаш', h: () => 'Меню «Строить», «Комнаты»: выберите «Шалаш» и коснитесь взрослого дерева. Оно станет первым домом.', f: () => G.blds.some(b => b.k === 'bud'), s: ['#py', '#sb [data-b=bud]', rail('build:home'), nav('build')], go: 'build:home' },
    { t: 'Пустите время', h: () => `Пока время стоит, эльфы ждут. Нажмите ×1${pc() ? ' или пробел' : ''}. На паузе можно спокойно строить и приказывать.`, f: v => v.spd > 0, s: ['#speed [data-s="1"]'] },
    { t: 'Спойте дереву', h: () => 'Песня эльфов превращает дерево в дом. Коснитесь шалаша и нажмите «Созвать хор».', n: () => { const b = bud(); return !b ? 'Шалаша нет. Поставьте его: меню «Строить», «Комнаты».' : b.st === 'grow' ? cells(b.k, b.x, b.y).every(([x, y]) => (G.tree[ix(x, y)] || {}).g >= 1) ? 'Пустите время, и песня начнётся.' : 'Дерево ещё растёт, песня начнётся позже.' : G.elves.some(e => e.ord && e.ord.k === 'sing') ? `Эльф поёт, и дерево меняется. Готово: ${pct(b)}%.` : `Песня: ${pct(b)}%.`; }, f: () => G.blds.some(b => b.k === 'bud' && b.st === 'done'), s: ['#sb [data-ch="1"]'], go: '@song' },
    { t: 'Спойте грядке', h: () => 'Песней ускоряют и урожай. Меню «Магия», «Чары»: у чары «Рост» выберите эльфа, потом коснитесь грядки с зелёными ростками.', n: () => G.mana < SPELL.grow.mana ? `Нужно маны: ${SPELL.grow.mana}, есть ${G.mana | 0}. Она копится от деревьев.` : !G.crop.some(c => c && c.g >= 0 && c.g < 1) ? 'Грядки ещё не засеяны, подождите немного.' : '', f: () => (G.st.cast || 0) > cast0 || !G.elves.some(e => knows(e, 'grow')), s: ['#sb [data-sp=grow]', rail('magic:spell'), nav('magic')], go: 'magic:spell' },
    { t: 'Нарисуйте дом', h: () => 'Меню «Строить», «Комнаты»: выберите «Дом» и нарисуйте стены. Крыша вырастет сама.', f: () => rooms().length > 0, s: ['#py', '#sb [data-m=room][data-a=draw][data-v=home]', rail('build:home'), nav('build')], go: 'build:home' },
    { t: 'Сделайте дверь', h: () => 'Без двери в дом не войти. Меню «Строить», «Стены и двери»: выберите «Дверь комнаты» и коснитесь стены.', f: () => rooms().some(b => b.ps.length > 0), s: ['#py', '#sb [data-m=menu][data-a=door]', rail('build:wall'), nav('build')], go: 'build:wall' },
    { t: 'Решите, кто что делает', h: () => 'Стены растут под песню, а певцы заняты садом. Пусть лучший певец поёт раньше: меню «Эльфы», «Важность дел». ' + (document.body.classList.contains('ph') ? 'Откройте эльфа и смените важность одного дела. «Сначала»: берётся раньше всего. «Нет»: никогда.' : 'Коснитесь клетки и смените одну цифру. Чем она выше, тем раньше эльф берётся за дело. Ноль: никогда.'), f: () => D.prio, s: ['#sb [data-w=sing][data-pv="3"]:not(.on)', '#sb table [data-w=sing]:is(.p1,.p2)', '#sb details.prio summary', rail('elves:prio'), nav('elves')], go: 'elves:prio' },
    { t: 'Поставьте мебель', h: () => 'Ложа в новый дом эльфы сделают сами. Меню «Строить», «Мебель»: выберите, например, «Цветник под просветом» и коснитесь светлой клетки в доме.', f: () => D.item, s: ['#py', fits, rail('build:item'), nav('build')], go: 'build:item' },
    { t: 'Вырастите Стол знаний', h: () => 'За ним эльфы изучают новые постройки и песни. Меню «Строить», «Знания и магия». Поставьте стол, коснитесь его и нажмите «Созвать хор». Потом выберите узел в меню «Древо».', f: () => G.blds.some(b => b.k === 'desk' || b.k === 'lib'), s: ['#py', '#sb [data-b=desk]', rail('build:lore'), nav('build')], go: 'build:lore' },
    { t: 'Учебная тревога', h: () => 'Осенью придут враги. Меню «Война», «Набеги»: нажмите «Укрыться», и все, кроме дозора 3, побегут к Сердцу. Там урон вдвое меньше.', n: () => G.alarm === 2 ? 'Эльфы прячутся. Нажмите ещё раз, чтобы вернуть их к делам.' : '', f: () => D.hide && G.alarm !== 2, s: ['#sb [data-act=hide]', rail('war:raid'), nav('war'), '#qr [data-act=more]'], go: 'war:raid' }
  ];
  const SHP = { kitchen: 'food', loom: 'wear', carve: 'stat', amber: 'jew' }, sk = b => Object.keys(SHP).find(k => b.as[k]), shop = () => rooms().find(b => b.st === 'done' && b.as && sk(b));
  const caps = () => G.capt.length > 0, sad = () => G.elves.find(e => e.mood < (les === 'mood' ? 40 : 35));
  const LES = {
    door: ['Комната без двери', 'В закрытую комнату никто не войдёт.\nВыберите «Дверь комнаты» и коснитесь любой стены.', 'build:wall', () => rooms().some(b => b.st === 'done' && !b.lv && b.nd)],
    food: ['Еды мало', 'Урежьте порцию, соберите дикую еду и посадите грибы: они растут быстро и не боятся мороза.', 'plant:store', () => foodMonths() < 1.5 && G.t > DAY * 1.5],
    shop: ['Мастерская готова', 'Теперь здесь можно заказать вещи.\nВыберите вещь, число и нажмите «Сделать».', '@shop', () => !!shop()],
    raid: ['Скоро набег', 'Дозор 3 идёт навстречу врагу.\n«Тревога»: в бой идут все.\n«Укрыться»: прячутся все, кроме дозора 3.\nЗаранее вырастите Дозорное древо: меню «Строить», «Оборона».', 'war:raid', () => G.notch && !G.foes.length],
    hurt: ['Эльф ранен', 'Лежачего нужно поднять, иначе он погибнет: коснитесь его и нажмите «Позвать помощь».\nРана заживает сама, во сне быстрее. С целителем срок короче.', 'elves:hurt', () => !G.foes.length && G.elves.some(e => e.down || e.wnd)],
    capt: ['У вас пленник', 'Его можно сломить песней, договориться с ним, обменять или отпустить.\nБез клетки держат только двоих.', 'war:capt', caps],
    guest: ['Пришли гости', 'С ними меняются вещами и едой.\nЗдесь же заказывают то, чего в роще нет.', 'world:folk', () => G.tr && G.tr.car && G.tr.car.st === 'stay'],
    mood: ['Эльфу плохо', 'Ниже 35 настроения он может сорваться.\nКоснитесь эльфа: в карточке написано, что его огорчает и что поможет.', 'elves:list', () => !!sad()],
    cold: ['Запасайтесь к зиме', 'На эльфа нужно 60 еды и крыша.\nЯгоды сеют до конца 6-го месяца, грибы и зимой.', 'plant:beds', () => month() >= 5 && month() <= 6 && G.food < 60 * G.elves.length && MODS.wild.t.fed() < G.elves.length],
    tune: ['Песня и погода', 'Весной и в дождь песня растит здания быстрее, зимой и в грозу медленнее. У старых деревьев она сильнее.\nСила песни видна в карточке стройки.', 'build:home', () => year() > 1 && G.blds.some(b => b.st === 'sing')],
    hum: ['Песня для мастера', 'Пока рядом поёт эльф, вещи делают на 20% быстрее.\nОткройте карточку мастерской и нажмите «Позвать певца».', '@hum', () => year() > 1 && !!shop()],
    study: ['Выберите, что изучать', 'За Столом знаний изучают узлы до 100 знаний.\nКоснитесь узла и нажмите «Изучать сейчас».', 'tree', () => MODS.study.labs().length > 0 && MODS.study.idle()],
    again: ['Нужен ещё дом', 'Новый эльф придёт, только если есть место для сна.\nКоснитесь готового дома и нажмите «Повторить рядом»: рисовать заново не нужно.', '@room', () => beds() <= G.elves.length && rooms().some(b => b.st === 'done' && !b.lv && b.as && b.as.bed)],
    bard: ['Пойте дозору', 'В набег нажмите «Петь дозору», и певцы встанут за стрелками.\nОдин певец: стреляют чаще на 20%.\nДвое: на 30%.', 'war:raid', () => G.notch && !G.foes.length && G.st.raids > 0 && !G.st.bard && G.elves.length > 2],
    pair: ['Эльфы спелись', 'Они трижды допели песню вместе.\nТеперь вдвоём поют на 15% сильнее. Зовите их в один хор.', 'elves:list', () => MODS.tune.pairs() > 0],
    lvl: ['Крона и корни', 'Помост в кроне держится на деревьях, нора под землёй хранит еду и укрывает в набег.\nОба рисуют так же, как комнату.', 'build:home', () => !!G.crs && year() > 2],
    feast: ['Устройте праздник', 'Праздник собирает всю рощу.\nНастроение: +5 на 3 месяца, без новинок вдвое меньше.\nЕда: по 3 на эльфа. Не больше двух праздников в год.', 'elves:fun', () => year() > 1 && month() > 2 && !G.bty.feast[0] && !G.foes.length && G.elves.length > 2 && foodMonths() > 4 && !MODS.years.no('eve')],
    trek: ['Отправьте отряд в поход', 'Из похода приносят вещи, знания и мир с соседями.\nПока эльфы в пути, дома они не работают.\nПеред выходом виден шанс на успех.', 'world:trek', () => year() > 1 && !G.trek.n && !G.notch && !G.foes.length && G.elves.length > 4 && foodMonths() > 3],
    live: ['Врага можно взять живым', 'Меню «Война», «Тактика», «Брать живыми».\nПленник работает на рощу, или его меняют у соседей.\nУрон эльфов: −20%.', 'war:tact', () => year() > 2 && G.st.raids > 1 && !G.alive && !G.foes.length && !G.capt.length && !MODS.captive.aliveNo()]
  };
  const URG = ['food', 'raid', 'hurt', 'mood']; /* эти уроки идут первыми */
  const WHERE = { build: 'Всё, что ставят на карту.', plant: 'Еда и звери.', make: 'Заказы: что эльфы делают руками.', magic: 'Чары и ритуалы.', elves: 'Кто что делает, где спит и чем болен.', war: 'Враги, приказы и пленники.', world: 'Соседи, гости, походы и карта.', log: 'Записи, книги, обучение и настройки.' };
  const on = () => G && G.tut != null && G.tut < STEP.length;
  let c0 = null, les = '', key = '', lsW = '', lsT = 0, lsR = 0, lsQ = 0; /* когда урок появился: по игре и по часам */
  const leave = () => { delete G.tut; mem().done = 1; keep(); };

  MODS.tutor = {
    STEP, LES, on,
    /* новая роща: обучение начинается само, если его ещё не проходили и не пропустили */
    begin(fresh) { reset(); c0 = null; les = ''; if (!fresh && !mem().met) { for (const k in LES) if (LES[k][3]()) M.seen[k] = 1; /* старая партия: о том, что уже есть, не рассказываем */ } mem().met = 1; keep(); if (fresh && !mem().done && G.tut == null) G.tut = 0; return on(); },
    /* игрок сделал дело k */
    did(k) { if (on()) D[k] = 1; },
    /* что показать вместо цели: шаг обучения или урок по случаю. v: { cam, sel, spd } */
    now(v, C) {
      if (on()) {
        c0 ||= { x: v.cam.x, y: v.cam.y, z: v.cam.z };
        const q = { spd: v.spd, elf: v.sel && v.sel.t === 'elf', moved: Math.hypot(v.cam.x - c0.x, v.cam.y - c0.y) > 1.5 || Math.abs(v.cam.z / c0.z - 1) > .1 }; let n = 0;
        while (on() && STEP[G.tut].f(q)) { G.tut++; n++; }
        if (n) C.note(392, .25, .05);
        if (!on()) { leave(); C.toast('Обучение пройдено. Дальше ведёт цель на экране. Все уроки: меню «Летопись», «Обучение».', 'good'); return null; }
        const s = STEP[G.tut]; return { k: 'step', t: s.t, h: s.h() + (s.n && s.n() ? `\n${s.n()}` : ''), top: `Обучение, ${G.tut + 1} из ${STEP.length}`, b: [s.go && !document.body.classList.contains('open') ? ['tgo', s.go, 'Показать'] : 0, ['tskip', '', 'Пропустить']].filter(Boolean) };
      }
      if (mem().off) return null; if (les && (mem().seen[les] || !LES[les][3]())) les = '';
      if (les && !URG.includes(les) && URG.some(k => !mem().seen[k] && LES[k][3]())) les = '';
      les ||= Object.keys(LES).sort((a, b) => URG.includes(b) - URG.includes(a)).find(k => !mem().seen[k] && LES[k][3]()) || '';
      if (!URG.includes(les) && lsQ > G.t && lsQ - G.t <= DAY) les = ''; if (!les) return null;
      /* урок не заслоняет цель дольше месяца и минуты: дальше он лежит в «Летописи», «Обучение» */
      if (lsW !== les || lsT > G.t) { lsW = les; lsT = G.t; lsR = Date.now(); } else if (G.t - lsT > DAY && Date.now() - lsR > 6e4) { mem().seen[les] = 1; keep(); les = ''; lsQ = G.t + DAY; return null; }
      const l = LES[les]; return { k: 'les', t: l[0], h: l[1], top: 'Урок', b: [['tgo', l[2], 'Показать'], ['tok', '', 'Понятно']] };
    },
    /* обводит кнопку, которая нужна для шага */
    mark(busy, put) {
      const s = on() && !busy ? STEP[G.tut].s : [], open = document.body.classList.contains('open') || document.body.classList.contains('put'); let el = null, eq = '';
      for (const q0 of s) { const q = typeof q0 === 'function' ? q0() : q0; if (!q) continue; if (q === '#py' && pc() && put && put.m !== 'mod') break; /* мышью ставят щелчком по карте */ const e = document.querySelector(q); if (e && e.offsetWidth && (!e.checkVisibility || e.checkVisibility()) /* не внутри свёрнутой строки */ && !e.disabled && !(q.startsWith('#rail') && e.classList.contains('on')) && !(q.startsWith('#nav') && e.classList.contains('on') && open)) { el = e; eq = q; break; } }
      for (const e of document.querySelectorAll('.tuh')) if (e !== el) e.classList.remove('tuh'); if (el && !el.classList.contains('tuh')) { el.classList.add('tuh'); if (key !== eq + G.tut && el.closest('#sb')) el.scrollIntoView({ block: 'nearest' }); key = eq + G.tut; }
    },
    press(a, v, C) {
      if (v === '@shop') { const b = shop(); v = b ? 'make:' + SHP[sk(b)] : 'build:work'; }
      if (v === '@room' || v === '@hum') { const b = v === '@hum' ? shop() : rooms().find(b => b.st === 'done' && !b.lv && b.as && b.as.bed); if (les && !on()) { mem().seen[les] = 1; keep(); } if (!b) { C.open('build:home'); return; } C.setLv(b.lv || 0); C.lookAt(b.cx, b.cy); C.sel = { t: 'bld', id: b.id }; const s = C.sel; C.open('sel'); C.sel = s; return; }
      if (v === '@song') { const b = bud(); if (!b) { C.open('build:home'); return; } const c = ctr(b); C.setLv(0); C.lookAt(c.x, c.y); C.sel = { t: 'bld', id: b.id }; C.open('sel'); return; }
      if (a === 'tgo') { if (les && !on()) { mem().seen[les] = 1; keep(); } C.open(v); return; }
      if (a === 'tok') { mem().seen[les] = 1; keep(); les = ''; return; }
      if (a === 'tskip') { leave(); C.toast('Обучение можно открыть снова: меню «Летопись», «Обучение».', 'good'); }
    },
    ui: {
      help() {
        const B = (a, v, t, k) => `<button ${k ? `class="${k}" ` : ''}data-m="tutor" data-a="${a}" data-v="${v}">${t}</button>`, go = v => `data-m="menu" data-a="go" data-v="${v}"`;
        return `<div class="card flat"><h3>Первые шаги</h3><small>${on() ? `Сейчас шаг ${G.tut + 1} из ${STEP.length}: ${STEP[G.tut].t.toLowerCase()}.` : `${STEP.length} коротких шагов: от грядки до обороны.`}</small><div class="row">${on() ? B('skip', '', 'Пропустить обучение') : B('start', '', 'Пройти обучение', 'go')}${B('off', '', mem().off ? 'Уроки по случаю: нет' : 'Уроки по случаю: да')}</div></div>`
          + `<h3 class="rh">Где что лежит</h3>${Object.keys(WHERE).map(p => `<div class="card flat"><h3>${{ build: 'Строить', plant: 'Сад', make: 'Ремесло', magic: 'Магия', elves: 'Эльфы', war: 'Война', world: 'Мир', log: 'Летопись' }[p]}</h3><small>${WHERE[p]}</small><div class="row wrap">${MODS.menu.list(p).map(t => `<button ${go(`${p}:${t[0]}`)}>${t[1]}</button>`).join('')}</div></div>`).join('')}`
          + `<h3 class="rh">Уроки</h3>${Object.values(LES).map(l => `<details><summary>${l[0]}</summary><p>${l[1]}</p><div class="row"><button ${go({ '@room': 'build:home', '@shop': 'build:work', '@hum': 'build:work' }[l[2]] || l[2])}>Показать</button></div></details>`).join('')}`;
      },
      act(a, v, C) {
        if (a === 'start') { G.tut = 0; reset(); c0 = null; C.open(''); C.toast('Обучение началось: следите за подсказкой.', 'good'); return; }
        if (a === 'skip') { leave(); return; }
        if (a === 'off') { mem().off = mem().off ? 0 : 1; keep(); }
      }
    }
  };
}
