/* Песни леса: симуляция без DOM. Всё состояние лежит в простом JSON-объекте G. */
/* Время как в Dwarf Fortress: месяц 28 дней, 12 месяцев, 4 сезона. DAY это длина одного месяца в секундах при обычной скорости:
   единственная настройка темпа партии. 100 даёт год за 20 минут, помноженных на PACE. Внутри месяца луна растёт и гаснет, в новолуние темно и эльфы спят. */
/* PACE: во сколько раз календарь медленнее рук. Эльфы ходят и работают по часам игрока, а луна, голод, грядки и деревья
   живут по G.t. Год идёт 20 * PACE минут, старые сохранения при этом не сдвигаются. */
const PACE = 1.25;
/* Ошибки игры: последние 10 уходят в «Отправить летопись». Только текст и место, отдельным ключом, сохранение не трогают. */
const ERRS = (() => {
  const KEY = 'elfworld-errors', clean = s => String(s).replace(/(?:[a-z-]+:\/\/|blob:|[a-z]:\\)[^\s'"()]*[\/\\]/gi, '').replace(/(\.(?:js|html|css))\?[^\s:)]*/gi, '$1').replace(/[\w.+-]+@[\w-]+\.\w+/g, 'адрес').slice(0, 200); let list = [];
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(o)) list = o.slice(-10); } catch (e) { }
  /* повтор той же ошибки только считается: кадр с поломкой не забьёт все десять мест и не будет писать в память без конца */
  const add = (text, at) => { try { const t = clean(text || 'без текста'), w = clean(at || 'место неизвестно'), q = list.find(z => z.t === t && z.w === w); if (q) { q.n++; return; } list.push({ t, w, n: 1 }); if (list.length > 10) list.shift(); localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { } };
  const fail = (r, at) => add(r && r.message ? `${r.name || 'Error'}: ${r.message}` : r, at || (String(r && r.stack || '').match(/[^\s()@]+:\d+:\d+/) || [])[0]);
  if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('error', e => fail(e.error || e.message, e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : '')); window.addEventListener('unhandledrejection', e => fail(e.reason)); }
  return { add, fail, text: () => list.map(q => `${q.t}. Место: ${q.w}${q.n > 1 ? `. Раз: ${q.n}` : ''}`).join('\n') };
})();
/* сторона карты: новые партии NEWN, старые остаются на своей (64). Меняет только setN при новой партии и загрузке; сетки сразу под самую большую.
   Массивы соседей, которые живут вне функций, брать из dirs(4) и dirs(8), сетки из grid(тип, сколько уровней): setN их обновит. onN(f) зовётся после смены размера */
const NEWN = 96, NMAX = 96; let N = NEWN, NN = N * N; const DIRS = [], GRIDS = [], ONN = [];
const dset = a => { const v = [1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1]; for (let i = 0; i < a.length; i++) a[i] = v[i]; return a; }, dirs = k => { const a = dset(Array(k).fill(0)); DIRS.push(a); return a; };
const grid = (A, k) => { const g = new A(NMAX * NMAX * (k || 1)); GRIDS.push(g); return g; }, onN = f => { ONN.push(f); f(); };
function setN(n) { if (n === N) return; N = n; NN = n * n; DIRS.forEach(dset); for (const g of GRIDS) g.fill(0); CPT.clear(); for (const f of ONN) f(); }
const DAY = 100, SEASON_DAYS = 3, MONTH_DAYS = 28;
const MONTHS = ['Почек', 'Ручьёв', 'Цвета', 'Травы', 'Солнца', 'Ягод', 'Золота', 'Листопада', 'Туманов', 'Инея', 'Снега', 'Звёзд'];
const monN = t => Math.floor(t / DAY) % 12 + 1, dateOf = t => { const m = Math.floor(t / DAY); return { y: Math.floor(m / 12) + 1, m: MONTHS[m % 12], d: Math.floor(t % DAY / DAY * MONTH_DAYS) + 1 }; };
const daysOf = s => { const n = Math.max(1, Math.ceil(s / DAY * MONTH_DAYS)), a = n % 10, b = n % 100; return n + (a === 1 && b !== 11 ? ' день' : a > 1 && a < 5 && (b < 10 || b > 20) ? ' дня' : ' дней'); };
const SEASONS = ['Весна', 'Лето', 'Осень', 'Зима'];

/* ---------- Справочники ---------- */
const SPECIES = { // grow: секунд до взрослого дерева без ухода
  oak:   { n: 'Дуб', grow: 1800, mana: 1.4, tip: 'Растёт медленно, стоит веками.\nВырастает: за 17 месяцев, с уходом за 12.\nПрочность здания: +50%.\nМана: больше других.' },
  birch: { n: 'Берёза', grow: 750, mana: 1, tip: 'Тонкая и быстрая.\nВырастает: за 7 месяцев, с уходом за 5.\nПение здания: +25%.\nПрочность здания: −20%.' },
  apple: { n: 'Яблоня', grow: 1300, mana: .8, tip: 'Цветёт весной и кормит осенью.\nВырастает: за 12 месяцев, с уходом за 8.\nЕда: до 12 в 8-м месяце.\nНастроение жильцов: +9 вместо +5.' }
};
/* m: месяцы сева, days: месяцев до урожая, y: еды с клетки, rot: порча в месяц, w: труд сева и уборки в секундах */
const CROPS = {
  berry: { n: 'Ягодник', days: 2, y: 3, m: [1, 6], rot: .2, w: [1.4, 1.6], dry: .5, cold: 1, soon: 1, tip: 'Низкие кусты для быстрой еды.\nСев: с 1-го по 6-й месяц.\nЗреет: 2 месяца.\nЕда с клетки: 3.\nПорча: 20% в месяц.' },
  grain: { n: 'Серебряный колос', days: 6.4, y: 6.4, m: [1, 2], rot: .03, w: [2.4, 3.4], dry: .4, cold: 1, rush: 1, fr: .45, tip: 'Главный хлеб зимы.\nСев: 1-й и 2-й месяцы.\nУборка: 8-й и 9-й месяцы.\nЕда с клетки: 6,4.\nПорча: 3% в месяц.' },
  shroom:{ n: 'Грибница', days: 3, y: 2.2, m: [1, 12], rot: .1, winter: 1, w: [1.4, 1.6], dry: .8, shade: 1, free: 1, tip: 'Любит тень взрослых деревьев.\nСев: круглый год.\nЗреет: 3 месяца, без тени почти втрое дольше.\nЕда с клетки: 2,2.\nПорча: 10% в месяц.' },
  moon:  { n: 'Лунный корень', days: 4, y: 4.6, m: [3, 6], rot: .05, winter: .5, w: [1.4, 2.2], dry: .7, need: ['grow', 2], tip: 'Сытный корень, растёт даже зимой.\nСев: с 3-го по 6-й месяц.\nЗреет: 4 месяца.\nЕда с клетки: 4,6.\nПорча: 5% в месяц.' }
};
const ROT = { berry: .2, grain: .03, shroom: .1, moon: .05, wild: .15, fruit: .02, flesh: .3 };
/* имена еды, которая появляется с узлами сада (tree-garden.js) */
const FOOD2 = { dry: 'припас', duskb: 'тенеягода', wgrain: 'зимний колос', bberry: 'хлебная ягода', bshroom: 'хлебный гриб' };
/* mask: форма рощи, из которой поётся здание. # это дерево */
/* choir и max: минимум и предел певцов. work: единицы работы, одна единица = рабочий день голоса силой 1 */
const UNIT = 4.7;
const BUILD = {
  bud:    { n: 'Шалаш', mask: ['#'], choir: 1, max: 2, work: 8, hp: 70, beds: 2, d: 'Ветки и листья на одном стволе. На первое время.\nМеста для сна: 2.\nНастроение жильцов: +3.' },
  desk:   { n: 'Стол знаний', mask: ['#'], choir: 1, max: 2, work: 10, hp: 70, d: 'Простой стол из живых корней. Учиться можно с первых дней.\nУзлы: до 100 знаний.\nМеста для учёбы: 1.\nСкорость учёбы: −30%.' },
  cellar: { n: 'Корневой погреб', mask: ['##'], choir: 2, max: 4, work: 40, hp: 160, d: 'Прохладная яма под корнями.\nЗапас еды: +100.\nПорча еды: −30%.' },
  tower:  { n: 'Дозорное древо', mask: ['#', '#'], choir: 2, max: 4, work: 45, hp: 240, d: 'Ветви сами стреляют по врагам.\nУрон: 9.\nДальность: 8 клеток.\nО набеге узнаете раньше.\nПятое и дальше: сила набега +0,5.' },
  leaf:   { n: 'Дом-лист', mask: ['#.', '##'], choir: 3, max: 6, work: 65, hp: 200, beds: 5, old: 1, d: 'Три ствола под общей крышей.\nМеста для сна: 5.' },
  store:  { n: 'Закрома', mask: ['##', '##'], choir: 3, max: 6, work: 80, hp: 220, old: 1, d: 'Большое сухое дупло.\nЗапас еды: +200.' },
  lib:    { n: 'Древо знаний', mask: ['###', '.#.'], choir: 4, max: 8, work: 100, hp: 200, d: 'Здесь изучают магию и узоры.\nМеста для учёбы: 4.' },
  forge:  { n: 'Живая кузня', mask: ['###', '#.#'], choir: 3, max: 6, work: 75, hp: 230, need: ['metal', 1], get d() { return 'В дупле горит торф и плавится руда.\nПлавка болотной руды: в любой месяц.\nВплетение металла в вещи: ' + (G && G.res && has(['metal', 2]) ? 'доступно.' : 'нужен узел «Вплетение металла».'); } },
  ring:   { n: 'Круг песен', mask: ['.#.', '#.#', '.#.'], choir: 5, max: 10, work: 180, hp: 260, need: ['home', 1], d: 'Поляна, где голоса звучат вместе.\nБольшие ритуалы: доступны.\nЗапас маны: +60.\nПесня зданий в 8 клетках от круга: +10%.' },
  pen:    { n: 'Звериная поляна', mask: ['#.#', '###'], choir: 3, max: 8, work: 80, hp: 220, need: ['beast', 1], d: 'Сюда уходят раненые звери-защитники.\nМеста для зверей: +6.\nРаненый в бою зверь лечится в 3 раза быстрее.\nВозвращается в бой со здоровьем от 70%.' },
  bath:   { n: 'Купель росы', mask: ['#.#', '.#.'], choir: 3, max: 6, work: 60, hp: 180, need: ['moon', 1], d: 'Чаша с росой, которая лечит.\nЛечение: в 2 раза быстрее.\nРаны заживают: на 70% быстрее.' },
  clan:   { n: 'Дом рода', mask: ['###', '###'], choir: 6, max: 12, work: 300, hp: 380, beds: 10, old: 1, need: ['home', 3], d: 'Шесть стволов и общий очаг.\nМеста для сна: 10.' },
  hall:   { n: 'Зал собраний', mask: ['###', '#.#', '###'], choir: 9, max: 16, work: 450, hp: 500, old: 1, need: ['grow', 2], d: 'Место, где роща собирается вместе.\nНастроение всех: +10.\nСлава: +10.\nВеликие ритуалы: доступны.' },
  hedge:  { n: 'Терновник', mask: ['#'], choir: 1, max: 2, work: 6, hp: 120, need: ['thorn', 1], d: 'Живая колючая изгородь.\nСкорость врага внутри: −75%.\nУрон врагу: 4 в секунду.\nСвои проходят свободно.' },
  world:  { n: 'Мировое древо', mask: ['.###.', '#####', '#####', '#####', '.###.'], choir: 18, max: 26, work: 1600, hp: 2500, mana: 150, need: ['grow', 4], d: 'Главная песня рощи.\nНастроение всех: +20.\nСлава: +40.\nКогда начнёте ему петь, придёт Железный поход.' },
  room:   { n: 'Комната', mask: ['#'], choir: 2, max: 4, work: 45, hp: 300, old: 1, d: 'Стены из живых стволов и плетня, крыша из крон.' }
};
const STAGES = [[.1, 'Пробуждение'], [.4, 'Изгиб'], [.8, 'Срастание'], [1.01, 'Застывание']];
const stageOf = p => STAGES.findIndex(q => p < q[0]);
/* причуда о сне и жильцах там, где не спят, ни на что не влияет */
const quirkT = b => `${QUIRK[b.q][0].toLowerCase()}, ${/^(draft|moan|bloom)$/.test(b.q) && b.k !== 'room' && !BUILD[b.k].beds ? 'здесь не спят, поэтому ни на что не влияет' : QUIRK[b.q][1]}`;
const QUIRK = { draft: ['Сквозняк', 'настроение жильцов −2'], moan: ['Стонет в новолуние', 'сон на 25% медленнее'], bloom: ['Цветёт круглый год', 'настроение жильцов +3'], echo: ['Эхо', 'все песни на 5% быстрее'], ears: ['Слышит чужие шаги', 'о набеге узнаете почти вдвое раньше'] };
const TIER = { bud: 'Места для сна: +2.', leaf: 'Места для сна: +4.', store: 'Запас еды: +200.', tower: 'Урон: +4. Дальность: +2 клетки.', lib: 'Места для учёбы: +3.', clan: 'Места для сна: +6.' };
const bedsOf = b => b.k === 'room' ? MODS.room.beds(b) : b.st === 'done' && BUILD[b.k] && BUILD[b.k].beds ? BUILD[b.k].beds + ((b.tier || 1) - 1) * (b.k === 'bud' ? 2 : b.k === 'clan' ? 6 : 4) : 0;
/* комнату рисует игрок, поэтому её хор, труд и размер считает room.js */
const choirOf = b => b.k === 'room' ? MODS.room.choir(b) : BUILD[b.k].choir, maxOf = b => b.k === 'room' ? MODS.room.most(b) : BUILD[b.k].max, workOf = b => b.k === 'room' ? MODS.room.crown(b) : BUILD[b.k].work, maskOf = b => b.k === 'room' ? MODS.room.mask(b) : BUILD[b.k].mask;
const cellsOf = b => b.k === 'room' ? MODS.room.cells(b) : cells(b.k, b.x, b.y);
const upNeed = b => b.rn ? Math.max(2, BUILD[b.k].choir) : BUILD[b.k].choir + 2 * (b.tier || 1);
/* «Обновить песню»: зданию от 5 лет поют заново, 40% труда. b.rn = 1, пока поют; b.rc сколько раз обновили (прочность растёт не больше трёх раз), b.yr год последней песни */
const renewNo = b => b.st !== 'done' || b.up || b.u || ['heart', 'world', 'hedge', 'room'].includes(b.k) ? 'x' : year() - (b.yr || 1) < 5 ? 'x' : '';
const HEART = { n: 'Сердце рощи', hp: 700, d: 'Древнее дерево в середине рощи.\nПрочность: 700.\nЕсли его расколют: настроение −20, великие ритуалы закрыты на 3 года.' };
const BRANCH = {
  grow:  { n: 'Песнь роста', lv: ['Лес тянется вверх быстрее.\nРост деревьев: +50%.', 'Земля щедрее.\nУрожай: +25%.\nЛунный корень: можно сажать.', 'Стройка идёт под общий напев.\nСкорость песен над домами и ритуалами: +30%.\nУрожай: +50%.\nРост стен: +30%.', 'Главная песня рощи.\nМировое древо: можно строить.\nХор: от 18.'] },
  beast: { n: 'Песнь зверей', lv: ['Лес отзывается на песню.\nПриручение: совы и волки.', 'Песню слышат большие звери.\nПриручение: медведи.', 'Друзья крепнут.\nУрон ручных зверей: +50%.\nЗдоровье ручных зверей: +50%.', 'Легенда леса.\nПриручение: Белый олень.\nНастроение с ним: +12.'] },
  thorn: { n: 'Песнь терний', lv: ['Колючки против чужих.\nТерновник: можно сажать.', 'Стрелы бьют больнее.\nУрон эльфов: +10%, вместе с оружием не больше +15%.\nУрон дозорных древ: +15%.', 'Старые деревья встают на защиту.\nДревни: можно будить.', 'Дозорные древа стреляют чаще.\nВыстрел: раз в 0,8 секунды вместо 1,6.'] },
  blood: { n: 'Песнь крови', lv: ['Роща берёт силу из крови.\nЖертвы: пленные.\nМана на Кровавую жатву: не нужна.', 'Кровь падает на врагов.\nУрон всем врагам: от 15.', 'Из крови встаёт демон.\nСрок службы: полтора месяца.', 'Лес ест врагов.\nПоглощает врагов: до 25.'] },
  moon:  { n: 'Песнь луны и вод', lv: ['Вода и луна лечат.\nЛечение: ритуал и чары.', 'Роща умеет звать дождь.\nДождь: тушит огонь и поит сад.', 'Ночью поётся легче.\nПение ночью: +60%.', 'Мана копится быстрее.\nПрирост маны: +100%.'] }
};
const COST = [50, 140, 300, 520];
const RANKS = ['Малый', 'Большой', 'Великий'];
const RITUAL = {
  call:  { n: 'Зов рода', b: null, u: 0, choir: [2, 5, 9], get mana() { const m = Math.max(20, 3 * (G ? G.elves.length : 5)); return [m, 2 * m, 4 * m]; }, work: [60, 150, 300], d: ['Новых эльфов: 1', 'Новых эльфов: 2', 'Новых эльфов: 4'] },
  grow:  { n: 'Ритуал роста', tip: 'Урожай созреет раньше, но больше не станет. Помогает голодной весной.', b: 'grow', u: 1, aim: [4, 7, 11], choir: [2, 5, 9], mana: [20, 45, 80], work: [25, 80, 180], d: ['Круг 4 клетки, деревья и грядки: +20% роста', 'Круг 7 клеток, рост +40%', 'Круг 11 клеток, рост +70%'] },
  thorn: { n: 'Ритуал оков', tip: 'Хор поёт прямо в бою, там, где стоит. Один раз за набег.', b: 'thorn', u: 1, choir: [2, 5, 9], mana: [20, 45, 80], work: [12, 40, 100], d: ['Держит врагов 8 секунд, урон 15', 'Держит 14 секунд, урон 30', 'Держит 20 секунд, урон 75'] },
  heal:  { n: 'Ритуал исцеления', b: 'moon', u: 1, choir: [2, 5, 9], mana: [20, 45, 80], work: [18, 50, 110], d: ['Здоровье всех: +30, раненые встают', 'Здоровье всех: +60, раненые встают', 'Здоровье всех: +100, настроение +12 на 3 месяца'] },
  rain:  { n: 'Ритуал дождя', tip: 'В засуху хватит малого: урожай колоса 80% вместо 40%.', b: 'moon', u: 2, choir: [3, 6, 10], mana: [25, 50, 90], work: [22, 60, 130], d: ['Дождь полмесяца: гасит огонь, растения растут быстрее', 'Дождь месяц', 'Дождь 2 месяца'] },
  beast: { n: 'Зов стаи', b: 'beast', u: 2, choir: [3, 6, 10], mana: [30, 60, 100], work: [40, 100, 200], d: ['Ручных зверей: 1', 'Ручных зверей: 2', 'Ручных зверей: 4'], no: r => { const n = tameCap() - G.animals.filter(a => a.tame).length; return n >= [1, 2, 4][r] ? '' : `Мест для ручных зверей: ${Math.max(0, n)}. Нужна Звериная поляна`; } },
  reap:  { n: 'Кровавая жатва', b: 'blood', u: 1, vic: [1, 1, 2], choir: [1, 3, 5], mana: [0, 0, 0], work: [15, 40, 90], d: ['Рост всего леса и сада: +15%, мана +25', 'Рост +35%, мана +60', 'Рост +70%, мана +120'] },
  gore:  { n: 'Багровый ливень', b: 'blood', u: 2, vic: [1, 1, 2], choir: [1, 3, 5], mana: [0, 0, 0], work: [10, 25, 60], d: ['Урон всем врагам: 15', 'Урон всем врагам: 35', 'Урон всем врагам: 70'] },
  demon: { n: 'Призыв демона', b: 'blood', u: 3, vic: [1, 2, 3], choir: [2, 4, 7], mana: [10, 20, 40], work: [30, 70, 140], d: ['Демонов: 1 на полтора месяца. Потом может напасть на рощу', 'Демонов: 2', 'Демонов: 3'] },
  maw:   { n: 'Голод древнего леса', b: 'blood', u: 4, vic: [1, 2, 3], choir: [3, 5, 8], mana: [20, 40, 60], work: [30, 60, 110], d: ['Убивает до 6 врагов, на их месте встают дубы', 'Убивает до 14 врагов', 'Убивает до 25 врагов'] },
  ent:   { n: 'Пробуждение древней', b: 'thorn', u: 3, choir: [4, 7, 11], mana: [40, 75, 120], work: [50, 120, 260], d: ['Древней: 1 на 2 месяца', 'Древней: 2 на 2 месяца', 'Древней: 4 на 2 месяца'] }
};
const ANIMAL = {
  hare: { n: 'Заяц', hp: 15, spd: 2.4, choir: 1, work: 10, lv: 0, meat: 15, d: 'Мягкий и пугливый.\nРучной, настроение всех: +2, до +6 за трёх.' },
  deer: { n: 'Олень', hp: 45, spd: 2.2, choir: 1, work: 18, lv: 0, meat: 45, d: 'Приносит семена на рогах.\nРучной: 4 семени за 10 месяцев.\nМолока не даёт.\nЗимний корм: 2 еды в месяц.' },
  owl:  { n: 'Сова', hp: 20, spd: 2, choir: 1, work: 20, lv: 1, meat: 8, d: 'Видит ночью и помнит дороги.\nРучная: знания +3 в месяц.\nПорча еды: −20%.\nО набеге узнаете в 2,5 раза раньше.' },
  wolf: { n: 'Волк', hp: 80, spd: 2.7, choir: 2, work: 36, lv: 1, meat: 35, dmg: 9, d: 'Верный сторож.\nУрон: 9.\nЗдоровье: 80.\nКорм: 3 еды в месяц.' },
  bear: { n: 'Медведь', hp: 190, spd: 1.9, choir: 3, work: 70, lv: 2, meat: 90, dmg: 18, d: 'Самый сильный защитник.\nУрон: 18.\nЗдоровье: 190.\nКорм: 5 еды в месяц, зимой спит.' },
  stag: { n: 'Белый олень', hp: 160, spd: 2.6, choir: 5, work: 150, lv: 4, meat: 60, dmg: 14, d: 'Легенда леса.\nРучной, настроение всех: +12.\nУрон: 14.\nЗдоровье: 160.' }
};
const FOE = {
  lumber: { n: 'Дровосек', hp: 42, dmg: 7, spd: 1.35, c: 1, br: .5 },
  goblin: { n: 'Гоблин', hp: 34, dmg: 6, spd: 1.75, c: .8, br: .5 },
  bow:    { n: 'Гоблин-лучник', hp: 26, dmg: 6, spd: 1.6, c: 1, br: .5, rng: 6 },
  xbow:   { n: 'Дровосек с секирой', hp: 48, dmg: 9, spd: 1.3, c: 1.5, br: .6 }, // люди не стреляют (Егор); ключ прежний из-за старых партий
  torch:  { n: 'Гоблин-поджигатель', hp: 30, dmg: 4, spd: 1.8, c: 1, br: .5 },
  orc:    { n: 'Орк', hp: 100, dmg: 12, spd: 1.35, c: 2, br: .6 },
  troll:  { n: 'Тролль', hp: 300, dmg: 24, spd: 1.0, c: 5, br: .8 },
  demon:  { n: 'Взбесившийся демон', hp: 420, dmg: 28, spd: 1.7, c: 999, br: 1 },
  saw:    { n: 'Пилоход', hp: 480, dmg: 20, spd: .85, c: 10, br: 1 }
};
const WORK = { sing: 'Пение', garden: 'Сад', beast: 'Звери', study: 'Учёба', guard: 'Дозор', craft: 'Ремесло', art: 'Искусство', cook: 'Кухня' };
/* ---------- Модули ----------
   Каждый файл-модуль кладёт в MODS объект с крючками; пустой крючок не вызывается. Список крючков в MODS.md */
const MODS = {};
/* у кого есть крючок, узнаём один раз: крючки зовут тысячи раз в секунду. Первый зов идёт уже после загрузки всех модулей */
const HK = {}, hk = n => HK[n] || (HK[n] = Object.values(MODS).filter(m => m[n]));
/* доводов не больше пяти: перечислены поимённо, чтобы не собирать массив при каждом зове */
const hook = (n, a, b, c, d, f) => { const l = hk(n); for (let i = 0; i < l.length; i++) if (l[i][n]) { const r = l[i][n](a, b, c, d, f); if (r) return r; } return null; };
const each = (n, a, b, c, d, f) => { const l = hk(n); for (let i = 0; i < l.length; i++) if (l[i][n]) l[i][n](a, b, c, d, f); };
const hsum = (n, ...a) => { let v = 0; for (const m of hk(n)) if (m[n]) v += m[n](...a) || 0; return v; };
const hmul = (n, a, b) => { const l = hk(n); let v = 1; for (let i = 0; i < l.length; i++) if (l[i][n]) v *= l[i][n](a, b) || 1; return v; };
const TRAITS = { // у каждой черты есть плюс и минус; числа это множители, mood прибавляется
  voice:  { n: 'Запевала', d: 'поёт на 40% быстрее, но ест на 25% больше', sing: 1.4, food: 1.25 },
  green:  { n: 'Зелёные руки', d: 'в саду быстрее на 40%, но стреляет на 30% слабее', garden: 1.4, guard: .7 },
  sharp:  { n: 'Меткий глаз', d: 'стреляет на полторы клетки дальше, но поёт на 25% хуже', sing: .75 },
  sage:   { n: 'Книжник', d: 'учится на 40% быстрее, но в саду медленнее на 30%', study: 1.4, garden: .7 },
  kind:   { n: 'Друг зверей', d: 'приручает на 40% быстрее, ручные звери бьют на 10% сильнее, если в бой их ведёт этот эльф, но учится на 30% медленнее, а гибель зверя ранит вдвое сильнее', beast: 1.4, study: .7 },
  merry:  { n: 'Весельчак', d: 'настроение +10, но учится на 25% медленнее, а меланхолики и древние его не выносят', mood: 10, study: .75 },
  gloomy: { n: 'Меланхолик', d: 'поёт на 25% лучше и не срывается всерьёз, но настроение −10', sing: 1.25, mood: -10 },
  early:  { n: 'Полуночник', d: 'устаёт на 35% медленнее, но настроение −4', rest: .65, mood: -4 },
  proud:  { n: 'Гордец', d: 'учится на 20% лучше и стреляет на 10% сильнее, но настроение −7, пока кто-то лучше в главном деле', guard: 1.1, study: 1.2 },
  old:    { n: 'Древняя кровь', d: 'поёт и учится на 25% лучше, но ходит на четверть медленнее', sing: 1.25, study: 1.25, walk: .75 },
  cruel:  { n: 'Жестокосердный', d: 'кровавые ритуалы его радуют, но звери боятся: приручает вдвое хуже', beast: .5 },
  pure:   { n: 'Чистая душа', d: 'настроение +6, но кровь и жертвы ранят вдвое сильнее', mood: 6 }
};
const CLASH = [['merry', 'gloomy'], ['cruel', 'pure'], ['cruel', 'kind']];
const tf = (e, k) => e.tr.reduce((m, t) => m * (TRAITS[t][k] || 1), 1);
const NAMES = [['Тиарэль',1],['Таэрин',0],['Йорвэль',1],['Ойсин',0],['Сольвира',1],['Велдрик',0],['Веллита',1],['Корвэн',0],['Нуарэ',1],['Ильмар',0],['Ильмэйра',1],['Дэргаст',0],['Омирэль',1],['Сайвэн',0],['Кайлисса',1],['Орлинд',0],['Риэвен',1],['Фьёрен',0],['Шаэла',1],['Эйдар',0],['Увиэль',1],['Талвир',0],['Эйрисса',1],['Ровэйн',0],['Лиавэн',1],['Кэйлор',0],['Мейрэт',1],['Астеран',0],['Орнелла',1],['Луингар',0],['Селидвен',1],['Мэйрон',0],['Тавиэ',1],['Йолдар',0],['Фьорисса',1],['Вэртан',0],['Ниввэль',1],['Нэйлис',0],['Аррэла',1],['Осгаэр',0],['Иолвэн',1],['Тирвэл',0],['Вэйтэль',1],['Хальвэн',0],['Дэйриэ',1],['Брэннир',0],['Осиэль',1],['Каэдмор',0],['Лоринэй',1],['Селвин',0],['Ауринэ',1],['Араст',0],['Синвара',1],['Ульвэн',0],['Эстиэра',1],['Рэйнар',0],['Кирвэнна',1],['Дорвэль',0],['Мойрэль',1],['Эйнорт',0],['Таллис',1],['Вистан',0],['Ювиэнна',1],['Гаэлвор',0],['Рэйдва',1],['Лисандор',0],['Элуинэ',1],['Ниртаэл',0],['Хельвира',1],['Скаэрин',0],['Ноэллин',1],['Торвэй',0]];

/* ---------- Утилиты ---------- */
let G = null, FX = [], occ = grid(Int32Array);
const ix = (x, y) => y * N + x, inb = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
/* уровни (crown.js): клетка i + NN лежит над клеткой i (крона), i + 2 * NN под ней (корни). CLV что там можно пройти, CPT витки (клетка земли <-> клетка кроны), CRN сколько готовых помостов */
const CLV = grid(Uint8Array, 2), CPT = new Map(); let CRN = 0; const flatY = y => y >= N ? y % N : y;
/* существа на разных уровнях друг друга не видят */
const hyp = (a, b) => a.y < N && b.y < N || (a.y / N | 0) === (b.y / N | 0) ? Math.hypot(a.x - b.x, a.y - b.y) : 1000 + Math.hypot(a.x - b.x, flatY(a.y) - flatY(b.y));
function rnd() { let t = G.rs = (G.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ri = n => Math.floor(rnd() * n), pick = a => a[ri(a.length)];
const day = () => Math.floor(G.t / DAY) + 1, hour = () => (G.t % DAY) / DAY;
/* вечное лето от кольца и зима долга после него (ring.js). Мороз и сроки посева спрашивать у cold() и sowOk() */
const EV = () => !!MODS.ring && MODS.ring.on('sum'), WI = () => G.wint > 0 && !EV();
const season = () => EV() ? 1 : WI() ? 3 : Math.floor((G.t / DAY) / SEASON_DAYS) % 4;
const cold = () => WI() || !EV() && (month() > 9 || month() < 2), sowOk = k => { const q = CROPS[k].m, m = month(); return EV() || (!WI() || CROPS[k].winter === 1) && m >= q[0] && m <= q[1]; };
const night = () => { const h = hour(); return h > .78 || h < .1; };
const say = (t, c, x, y) => { G.log.unshift({ d: day(), a: G.t, t, c: c || '', x, y }); if (G.log.length > 300) { const i = G.log.findLastIndex(l => !l.c); G.log.splice(i > 60 ? i : 299, 1); } FX.push({ k: 'log', t, c, x, y }); };
/* запись в летопись без всплывающей надписи */
const jot = (t, x, y) => { G.log.unshift({ d: day(), a: G.t, t, c: '', x, y }); if (G.log.length > 300) { const i = G.log.findLastIndex(l => !l.c); G.log.splice(i > 60 ? i : 299, 1); } };
/* бытовое: на экран первое своего рода k и не больше трёх в месяц, остальное с тем же цветом в летопись. must: игрок может помочь или что-то теряет, показывать всегда (но в счёт месяца идёт) */
const keep = (t, c, x, y) => { jot(t, x, y); G.log[0].c = c || ''; };
const mild = (k, t, c, x, y, must) => { const s = G.hs ??= { o: {}, m: -1, n: 0 }, m = Math.floor(G.t / DAY); if (s.m !== m) { s.m = m; s.n = 0; } if (!must && (s.o[k] || s.n > 2)) return keep(t, c, x, y); s.o[k] = 1; s.n++; say(t, c, x, y); };
/* одинаковое за последний месяц складывается в одну строку летописи: f(сумма) */
const heap = (k, n, f, c) => { const i = G.log.findIndex(l => l.hp === k && G.t - l.a < DAY), o = i < 0 ? null : G.log.splice(i, 1)[0], z = n + (o ? o.hn : 0); keep(f(z), c); G.log[0].hp = k; G.log[0].hn = z; };
const month = () => Math.floor(G.t / DAY) % 12 + 1, year = () => dateOf(G.t).y;
/* запас еды: по видам, сначала едят то, что портится быстрее */
const sumFood = () => { let n = 0; for (const k in G.pan) n += G.pan[k]; G.food = n; };
const addFood = (k, n) => { G.pan[k] = (G.pan[k] || 0) + n; sumFood(); };
const takeFood = n => { let q = Math.min(n, G.food), got = q; for (const k of Object.keys(G.pan).sort((a, b) => ROT[b] - ROT[a])) { const t = Math.min(G.pan[k], q); G.pan[k] -= t; q -= t; } sumFood(); return got; };
const RATION = [[1, 'Полная'], [.7, 'Скудная'], [.45, 'Голодная']];
const foodMonths = () => G.food * .92 * MODS.shop.sated() / Math.max(1, G.elves.length * 10 * G.rat + MODS.kids.eats());
const wasteRate = r => r >= 1 ? -10 : r >= .7 ? 4 : r >= .45 ? 15 : 35;
const hungerF = e => 1 - .25 * Math.max(0, Math.min(60, (e.mal || 0) - 20)) / 60;
const despair = lim => G.elves.some(e => e.mal >= lim) && G.food < G.elves.length * 3.6;
const quirk = k => G.blds.some(b => b.q === k && b.st === 'done');
/* ступень ветви: песни лежат в G.lv, узоры (study.js) в G.res.lv */
const lvOf = b => b in G.lv ? G.lv[b] : G.res && G.res.lv ? G.res.lv[b] || 0 : 9;
const has = q => !q || (q[0] === 'mix' ? !!MODS.garden && MODS.garden.got(q[1]) : lvOf(q[0]) >= q[1]);
const done = k => G.blds.filter(b => (b.k === k || b.as && b.as[k]) && b.st === 'done');
const byId = (a, id) => a.find(q => q.id === id);
const gv = (e, m, f) => e.f ? f : m;
const OLDBUD = { ...BUILD.bud, n: 'Дом-почка', hp: 90, d: 'Тёплый кокон на одном стволе.\nМеста для сна: 2.' };
const bInfo = b => b.k === 'heart' ? HEART : b.k === 'room' ? MODS.room.info(b) : b.k === 'bud' && !b.hut ? OLDBUD : BUILD[b.k];
const cells = (k, x, y) => { const o = []; BUILD[k].mask.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') o.push([x + i, y + j]); })); return o; };
const ctr = b => b.k === 'heart' ? { x: b.x + 1, y: b.y + 1 } : b.k === 'room' ? { x: b.cx, y: b.cy } : { x: b.x + BUILD[b.k].mask[0].length / 2, y: b.y + BUILD[b.k].mask.length / 2 };
const beds = () => G.blds.reduce((s, b) => s + bedsOf(b), 0);
const foodCap = () => 200 + 200 * done('store').reduce((s, b) => s + (b.tier || 1), 0) + 100 * done('cellar').length + MODS.room.cap('food') - hsum('nofood');
/* сила сверх предела (певчий камень) не пропадает, но и сама не растёт */
const addMana = n => { G.mana = Math.max(G.mana, Math.min(manaCap(), G.mana + n)); };
const MANA_IN = .0003;
/* большой лес даёт больше, но всё медленнее: мана не должна лежать у потолка */
const manaSrc = () => Math.min(G.mp, 150 + G.mp * .1);
const manaCap = () => 40 + G.nt * .12 + 60 * done('ring').length;
const tameCap = () => 4 + 6 * done('pen').length - MODS.tbeast.away();
/* стены (defense.js): WK 1 замысел, 2 стена, 3 калитка, 4 мост, 5 поднятый мост (брод); WH прочность преграды; RG область карты за стенами, 0 снаружи; WN сколько преград; WV растёт, когда стены меняются; FL половодье */
const WK = grid(Uint8Array), WH = grid(Float32Array), RG = grid(Int16Array); let WN = 0, WV = 1, FL = 0;
/* глубокий ров (mech.js): через него плывут */
const MD = grid(Uint8Array);
const pass = (x, y) => y >= N ? x >= 0 && x < N && y < N * 3 && CLV[ix(x, y) - NN] > 0 : inb(x, y) && G.gr[ix(x, y)] < 3 && WK[ix(x, y)] !== 2;
/* кто идёт: 0 эльф или древень, 1 враг, 2 дикий зверь, 3 ручной */
const kin = u => FOE[u.k] ? 1 : ANIMAL[u.k] ? u.tame ? 3 : 2 : 0;
const solid = i => G.gr[i] >= 2;
/* в 11-м и 12-м месяцах мелкая вода замёрзла и не задерживает */
const iced = () => WI() || month() > 10 && !EV();
/* полынья: здесь лёд вскрыт песней (years.js), вода снова задерживает */
const thaw = i => !!(G.ye && G.ye.ic && G.ye.ic[i] > G.t);

/* улица (street.js): PV вид дорожки на клетке, DV украшение (1 обходят, 2 арка), PB занято улицей, и намеченное тоже; PM лучший множитель на карте, DN сколько украшений обходят */
const PV = grid(Uint8Array), DV = grid(Uint8Array), PB = grid(Uint8Array), PK = [1, 1.2, 1.2, 1.5]; let PM = 1, DN = 0;
/* во сколько раз клетка быстрее; врагу помогает только галька */
const pathK = (u, i) => { const k = PV[i]; return !k || u && FOE[u.k] && k < 3 ? 1 : PK[k]; };

/* ---------- Поиск пути (A*) ---------- */
const gs = grid(Float32Array, 3), from = grid(Int32Array, 3), seen = grid(Uint8Array, 3), HV = grid(Float64Array, 27), HN = grid(Int32Array, 27); // куча поиска: цена и клетка; каждая клетка кладёт не больше восьми соседей
function find(sx, sy, tx, ty, u) {
  const m = u && WN ? kin(u) : 0, q = m === 1 ? MODS.defense.cost(u) : null, ok = (x, y) => { if (y >= N) return pass(x, y); if (!inb(x, y)) return false; const i = ix(x, y); return GR[i] < 3 && !(m > 1 && WH[i] && !(m === 3 && WK[i] === 3)); };
  const GR = G.gr, TR = G.tree, hk = PM > 1.2 || !(u && FOE[u.k]) ? PM : 1, ice = iced(), up = sy >= N || ty >= N, L = up ? NN * 3 : NN, s = ix(sx, sy), t = ix(tx, ty); if (up && !MODS.crown.link(s, t, u)) return [];
  gs.fill(1e9, 0, L); seen.fill(0, 0, L); let hl = 1; HV[0] = 0; HN[0] = s; gs[s] = 0; from[s] = -1;
  const push = (v, n) => { let i = hl++; while (i) { const p = i - 1 >> 1; if (HV[p] <= v) break; HV[i] = HV[p]; HN[i] = HN[p]; i = p; } HV[i] = v; HN[i] = n; };
  const h = i => { const a = Math.abs(i % N - tx), b = Math.abs((i / N | 0) % N - ty % N); return (Math.max(a, b) + .41 * Math.min(a, b)) / hk; };
  const mn = 1 / (hk > 1 ? PM : 1); // дешевле этого шаг не бывает: соседа, до которого уже есть путь не хуже, не проверяют
  let best = s, bh = h(s);
  while (hl) {
    const c = HN[0], v = HV[--hl], l = HN[hl];
    if (hl) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hl) break; if (c + 1 < hl && HV[c + 1] < HV[c]) c++; if (HV[c] >= v) break; HV[i] = HV[c]; HN[i] = HN[c]; i = c; } HV[i] = v; HN[i] = l; }
    if (seen[c]) continue; seen[c] = 1;
    const hc = h(c); if (hc < bh) { bh = hc; best = c; }
    if (c === t) { best = c; break; }
    const cx = c % N, cy = c / N | 0;
    if (up && CPT.has(c)) for (const n of CPT.get(c)) { const g = gs[c] + 4; if (g < gs[n]) { gs[n] = g; from[n] = c; push(g + h(n), n); } }
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
      if (!dx && !dy || gs[c] + (dx && dy ? 1.41 : 1) * mn >= gs[ix(cx + dx, cy + dy)] || !ok(cx + dx, cy + dy)) continue;
      if (dx && dy && (!ok(cx + dx, cy) || !ok(cx, cy + dy) || WN && (WH[ix(cx + dx, cy)] || WH[ix(cx, cy + dy)]))) continue;
      const n = ix(cx + dx, cy + dy), g = gs[c] + (dx && dy ? 1.41 : 1) * (GR[n] === 2 ? WK[n] === 4 || ice && !thaw(n) ? 1 : MD[n] ? 18 : FL ? 14 : 2.5 : (TR[n] ? 1.35 : 1) * (DN && DV[n] === 1 ? 2 : 1) / (hk > 1 ? pathK(u, n) : 1)) + (WH[n] ? q ? Math.min(WH[n] * q.k, WK[n] === 3 ? q.g : q.c) : WK[n] === 2 ? 40 : 0 : 0);
      if (g < gs[n]) { gs[n] = g; from[n] = c; push(g + h(n), n); }
    }
  }
  if (up && best !== t && (t >= NN || best >= NN)) return []; const p = []; for (let c = best; c !== s && c >= 0; c = from[c]) p.push(c); return p.reverse();
}
/* напрямик между двумя скалами или омутами не протиснуться: в такой карман вошли бы, а выйти уже нельзя */
const wedged = (u, x, y) => { if (u.y >= N || y >= N) return false; const R = (a, b) => G.gr[ix(a | 0, b | 0)] > 2; return (x | 0) !== (u.x | 0) && (y | 0) !== (u.y | 0) ? R(x, u.y) || R(u.x, y) : R((u.x + x) / 2, (u.y + y) / 2); };
function go(u, x, y, dt, r) {
  const d = Math.hypot(u.x - x, u.y - y); u.mv = 0;
  if (d <= (r || .15)) return true;
  const k = ix(Math.max(0, Math.min(N - 1, x | 0)), Math.max(0, Math.min(y >= N + 2 ? N * 3 - 1 : N - 1, y | 0)));
  if ((u.pd !== k || (WN || CRN) && u.pv !== WV) && !(u.pc > 0)) { u.path = find(u.x | 0, u.y | 0, k % N, k / N | 0, u); u.pd = k; u.pv = WV; u.pc = .6; }
  let tx, ty;
  if (u.path && u.path.length) { tx = u.path[0] % N + .5; ty = (u.path[0] / N | 0) + .5; }
  else if (d < 2 && pass(x | 0, y | 0) && !wedged(u, x, y)) { tx = x; ty = y; }
  else if (u.y >= N || y >= N) { u.nop = (u.nop || 0) + dt; return false; } // на чужой уровень дороги нет: это не «дошёл»
  else return u.pd === k;
  if (u.nop) u.nop = 0; if (Math.abs(ty - u.y) > N / 2) { u.lad = (u.lad || 0) + dt; u.mv = 1; if (u.lad < (u.job && u.job.ph ? 4 : 2)) return false; u.lad = 0; u.x = tx; u.y = ty; u.path.shift(); return false; } if (u.lad) u.lad = 0;
  let sp = u.sp * dt; { const i = ix(u.x | 0, u.y | 0); if (G.gr[i] === 2 && WK[i] !== 4 && (!iced() || thaw(i))) sp *= MD[i] ? .1 : FL ? .15 : .55; if (WK[i] === 2 && !FOE[u.k]) sp *= .15; if (PM > 1) sp *= pathK(u, i); if (u.sk) sp *= MODS.rune.gait(u); } if (u.slow) sp *= u.slow;
  const a = tx - u.x, b = ty - u.y, l = Math.hypot(a, b);
  if (WN) { // в стену нельзя войти: её обходят, ломают или перелезают
    const f = l <= sp + .02 ? 1 : sp / l, X = u.x + a * f | 0, Y = u.y + b * f | 0, x0 = u.x | 0, y0 = u.y | 0;
    if ((X !== x0 || Y !== y0) && inb(X, Y)) { const m = kin(u), d1 = ix(X, y0), d2 = ix(x0, Y), dg = X !== x0 && Y !== y0, n = dg && WH[d1] ? d1 : dg && WH[d2] ? d2 : ix(X, Y); if (m && WH[n] && !(m === 3 && WK[n] === 3)) { if (m > 1) { u.path = []; return true; } if (!MODS.defense.siege(u, n, dt)) return false; } }
  }
  if (l <= sp + .02) { u.x = tx; u.y = ty; if (u.path && u.path.length) u.path.shift(); } else { u.x += a / l * sp; u.y += b / l * sp; }
  if (Math.abs(a) > .05) u.fl = a < 0 ? 1 : 0; u.mv = 1; return false;
}

/* ---------- Создание мира ---------- */
function noise(seed, sc) { const v = {}; const q = (x, y) => v[x + ',' + y] ??= (() => { let h = (x * 374761393 + y * 668265263 + seed * 69069) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; })(); let A = NaN, B = 0, c0, c1, c2, c3; /* соседние точки берут те же углы */ return (x, y) => { x /= sc; y /= sc; const a = Math.floor(x), b = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - a), w = s(y - b); if (a !== A || b !== B) { A = a; B = b; c0 = q(a, b); c1 = q(a + 1, b); c2 = q(a, b + 1); c3 = q(a + 1, b + 1); } return (c0 * (1 - u) + c1 * u) * (1 - w) + (c2 * (1 - u) + c3 * u) * w; }; }
const ANCIENT = ['Хмурень', 'Белая Мать', 'Старый Гул', 'Тысячелист', 'Молчун'];
function mkElf(x, y, old) {
  const used = [...G.elves, ...G.lost, ...G.gone.map(g => g.e), ...(G.vis ? [G.vis] : []), ...(G.kids || [])].map(e => e.n), fr = NAMES.filter(n => !used.includes(n[0])), [n, f] = pick(fr.length ? fr : NAMES);
  const tr = []; while (tr.length < 2) { const t = pick(Object.keys(TRAITS)); if (!tr.includes(t) && !CLASH.some(c => c.includes(t) && c.some(q => q !== t && tr.includes(q)))) tr.push(t); }
  const a0 = old ? 1 : rnd(), ag = a0 < .3 ? 0 : a0 < .75 ? 1 : 2, age = [60 + ri(90), 150 + ri(350), 500 + ri(1500)][ag] + (old ? 200 : 0), past = pick(Object.keys(PAST).filter(k => k !== 'grove' && age >= ({ sleep: 400, annal: 250, heal: 250, exile: 180 }[k] || 0))), sk = {}, pr = {};
  if (ag > 1) { const l = Object.keys(TRAITS).filter(t => !tr.includes(t) && !CLASH.some(c => c.includes(t) && c.some(q => q !== t && tr.includes(q)))); tr.push(pick(l)); }
  for (const w in WORK) if (w !== 'cook') { sk[w] = 1 + ri(4) + ag + (PAST[past].sk[w] || 0); pr[w] = 2; }
  // за сотни лет эльф становится мастером хотя бы одного дела
  { const o = Object.keys(sk).filter(w => w !== 'craft' && w !== 'art').sort((a, b) => sk[b] - sk[a]); sk[o[0]] = Math.max(sk[o[0]], [0, 8, 11][ag] + (ag ? ri(ag + 2) : 0)); sk[o[1]] = Math.max(sk[o[1]], [0, 5, 8][ag] + (ag ? ri(3) : 0)); }
  pr.craft = pr.art = 1; const bs = Object.keys(sk).sort((a, b) => sk[b] - sk[a])[0]; pr[bs] = bs === 'sing' ? 2 : 3;
  const e = { id: G.nid++, n, f, age, x, y, sp: 2.1 * tr.reduce((m, t) => m * (TRAITS[t].walk || 1), 1), hp: 100, food: 85, rest: 90, mood: 60, mal: 0, ra: 1, tr, sk, pr, job: null, cd: 0, home: 0, look: ri(6), hair: ri(5), ag, past, came: G.t, op: {}, gr: [], tt: [], mate: 0 };
  e.sk.cook = 1 + (e.id * 7 + 4) % 4 + ag; e.pr.cook = 1; e.kn = lore(e); each('elf', e);
  if (past === 'ward') grudge(e, 'lumber', 20, 'пограничная война');
  G.elves.push(e); return e;
}
/* самка: только у оленей и коз, у остальных видов всегда ложь. Поля a.f нет у зверей из старых партий: ручные там давали молоко, значит самки, дикие делятся по номеру */
const SEXED = { deer: 1, goat: 1 }, fem = a => !!a && !!SEXED[a.k] && (a.f == null ? a.tame && a.nm !== 'Росник' || !a.tame && a.id % 2 === 0 : !!a.f);
const aName = a => a.k === 'deer' && fem(a) ? 'Оленуха' : a.k === 'goat' && !fem(a) ? 'Горный козёл' : ANIMAL[a.k].n;
const aText = a => a.k === 'deer' && fem(a) ? 'Рогов нет, семена приносит в шерсти.\nРучная: 4 семени за 10 месяцев.\nЗимний корм: 2 еды в месяц.' : a.k === 'goat' ? 'Живёт у серых скал.' : ANIMAL[a.k].d.replace('Молока не даёт.\n', '');
function mkAnimal(k, x, y, tame) { const a = { id: G.nid++, k, x, y, sp: ANIMAL[k].spd * .55, hp: ANIMAL[k].hp, tame: tame ? 1 : 0, p: 0, w: 0, cd: 0 }; if (SEXED[k]) { let d = 0; for (const q of G.animals) if (q.k === k) d += fem(q) ? 1 : -1; a.f = d > 0 ? 0 : 1; } G.animals.push(a); return a; }
function newGame(seed, diff, fx, size) { // fx: место на карте мира, меняет воду и камень; size: сторона карты
  setN(size || NEWN);
  G = { v: 6, gd3: 1, wx: null, bond: null, why: '', gone: [], vis: null, pan: { grain: 60 }, rat: 1, harv: 1, fame: 0, hate: { lumber: 0, goblin: 0 }, bad: null, who: 'lumber', lostT: -1e9, joined: 0, taint: 0, capt: [], rs: seed | 0, seed, diff: diff || 1.3, t: DAY * .14, nid: 1, gr: Array(N * N).fill(0), tree: Array(N * N).fill(null), crop: Array(N * N).fill(null), blds: [], elves: [], animals: [], foes: [], ents: [], lost: [],
    food: 60, seeds: 10, mana: 25, know: 0, lv: { grow: 0, beast: 0, thorn: 0, moon: 0, blood: 0 }, log: [], th: [], rit: null, rally: null, alarm: 0, raidT: DAY * (7.3 + (seed % 10) / 8), raidN: 0, warned: 0, wand: DAY * 5, ev: DAY * 4.4, ask: null, rain: 0, quest: 0, won: 0, over: 0, siege: 0, nt: 0, st: { felled: 0, killed: 0, grown: 0, hunted: 0, sung: 0, raids: 0 } };
  FX = [];
  const c = N / 2, L = LAND.lay(seed, fx); G.gr = L.gr; // вода, скалы и лес: land.js, у каждого зерна своя земля
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = ix(x, y); if (G.gr[i] < 2 && rnd() < L.tree(x, y)) G.tree[i] = { s: L.birch(x, y) ? 'birch' : 'oak', g: .75 + rnd() * .9, hp: 1 }; }
  { const l = []; let n = 0; for (let i = 0; i < N * N; i++) { const d = Math.hypot(i % N - c, (i / N | 0) - c); if (d > 6 && d < 13 && G.gr[i] < 2) { if (G.tree[i]) n++; else l.push(i); } } for (; n < 10; n++) { const i = l.splice(ri(l.length), 1)[0]; G.tree[i] = { s: rnd() < .7 ? 'oak' : 'birch', g: .8 + rnd() * .6, hp: 1 }; } } // у Сердца не бывает совсем голо
  G.blds.push({ id: G.nid++, k: 'heart', x: c - 1, y: c - 1, st: 'done', hp: HEART.hp, sp: 'oak' });
  // готовая рощица рядом, чтобы первую песню можно было спеть сразу
  for (const [a, b] of L.start) { const i = ix(c + a, c + b); G.gr[i] = 0; G.tree[i] = { s: 'oak', g: 1.1, hp: 1 }; }
  reocc();
  for (let i = 0; i < 2; i++) mkElf(c - 1 + i * 2, c + 2.4).came = -1e9;
  { const l = []; for (let i = 0; i < N * N; i++) { const d = Math.hypot(i % N - c, (i / N | 0) - c); if (G.tree[i] && d > 7 && d < 24) l.push(i); } for (const n of ANCIENT.slice(0, G.diff > 1.6 ? 2 : 4)) { const i = pick(l.filter(q => !G.tree[q].anc)); G.tree[i] = { s: 'oak', g: 2.2, hp: 1, anc: n }; } }
  for (let i = 0; i < 9; i++) { const p = spot(9, 26); mkAnimal(i < 3 ? 'hare' : i < 6 ? 'deer' : i < 7 ? 'owl' : 'wolf', p.x, p.y); }
  each('init', G); count(); say('Двое эльфов основали рощу у Сердца леса.', 'good');
}
function spot(a, b) { const c = N / 2; for (let q = 0; q < 200; q++) { const r = a + rnd() * (b - a), t = rnd() * 6.283, x = c + Math.cos(t) * r, y = c + Math.sin(t) * r; if (pass(x | 0, y | 0)) { const p = find(x | 0, y | 0, c, c + 2); if (p.length && p[p.length - 1] === ix(c, c + 2)) return { x, y }; } } return { x: c, y: c + 3 }; }
function reocc() { each('sync'); occ.fill(0); for (const b of G.blds) if (b.k === 'heart') { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) occ[ix(b.x + i, b.y + j)] = b.id; } else for (const [x, y] of cellsOf(b)) occ[ix(x, y)] = b.id; each('occ', occ); }
function count() { let n = 0, m = 0, a = 0; const TR = G.tree; for (let y = N / 2 - 32; y < N / 2 + 32; y++) for (let x = N / 2 - 32; x < N / 2 + 32; x++) { const t = TR[y * N + x]; if (!t || !(t.g >= 1)) continue; /* ману и семена даёт лес не дальше 32 клеток от Сердца: большая карта не делает рощу богаче */  n++; m += SPECIES[t.s].mana * (t.g >= 2 ? 1.6 : 1); if (t.s === 'apple') a++; } G.nt = n; G.mp = m; G.ap = a; }

/* ---------- Команды игрока ---------- */
/* прогноз песни в месяцах: хор из минимума, голоса текущих эльфов */
function forecast(k, sp, up, cs) { const K = typeof k === 'string' ? BUILD[k] : k, need = up || K.choir, v = G.elves.filter(e => e.pr.sing > 0).map(voice).sort((a, b) => b - a).slice(0, need); if (v.length < need) return 0; return K.work * UNIT / (v.reduce((a, b) => a + b, 0) * (sp === 'birch' ? 1.25 : 1) * (G.lv.grow > 2 ? 1.3 : 1) * MODS.tune.air() * MODS.tune.age(cs)) / (62 * PACE); }
function candidates() { G.elves = []; let q = 0; do { G.elves = []; for (let i = 0; i < 8; i++) mkElf(N / 2, N / 2 + 2, 1); // основатели прожили не меньше семисот лет
 q++; } while (q < 60 && !(G.elves.filter(e => e.sk.sing >= 5.5).length > 1 && G.elves.some(e => e.sk.garden >= 5.5))); const l = G.elves; G.elves = []; if (typeof WORLD !== 'undefined') l.forEach(WORLD.bio); return l; }
/* кто в связи первый: наставник опытнее в учёбе, спаситель в дозоре */
const roles = (k, a, b) => k === 'mentor' && Math.abs(a.age - b.age) > 100 ? (a.age > b.age ? [a, b] : [b, a]) : BOND[k].w && b.sk[BOND[k].w] > a.sk[BOND[k].w] ? [b, a] : [a, b];
const bondName = (k, a, b) => k === 'kin' && a.f === b.f ? BOND.kin[a.f ? 'n2' : 'n1'] : k === 'wed' && Math.min(a.age, b.age) < 330 ? 'Супруги' : BOND[k].n;
function settle(a, b, bond, why, pack) {
  a.x = N / 2 - 1; b.x = N / 2 + 1; G.elves = [a, b]; a.came = b.came = -1e9; if (a.pr.guard < 3 && b.pr.guard < 3) (a.sk.guard >= b.sk.guard ? a : b).pr.guard = 3;
  for (const e of [a, b]) if (e.past === 'exile') G.taint += 15;
  { const k = pool([a, b]); for (const q in k) G.lv[q] = Math.max(G.lv[q], k[q]); }
  // у прошлого есть сроки «первые два года», поэтому основатели считаются пришедшими сейчас, но не новичками друг для друга
  a.came = b.came = G.t;
  if (bond) { const [p, q] = roles(bond, a, b); G.bond = { k: bond, a: p.id, b: q.id }; rel(p, q.id).m = BOND[bond].a; rel(q, p.id).m = BOND[bond].b; if (bond === 'wed') { a.mate = b.id; b.mate = a.id; } if (bond === 'ex') { grudge(a, b.id, 20, 'расставание'); grudge(b, a.id, 20, 'расставание'); } }
  G.why = why || ''; const both = (t, v, m) => { feel(a, t, v, m); feel(b, t, v, m); };
  if (why === 'burn') { grudge(a, 'lumber', 30, 'сожжённая роща'); grudge(b, 'lumber', 30, 'сожжённая роща'); both('Старая роща сгорела', -5, 12); }
  if (why === 'blood') G.taint += 10; if (why === 'flower') { G.seeds += 6; G.wand = Math.max(G.wand, YEAR * 2 + DAY); } if (why === 'bored') { G.pan.grain = Math.round(G.pan.grain * .67); G.seeds = Math.round(G.seeds * .67); sumFood(); both('Всё в новинку', 6, 24); }
  if (MODS.study) MODS.study.start([a, b]);
  if (MODS.cart) MODS.cart.arrive(a, b, pack);
  if (typeof WORLD !== 'undefined') WORLD.depart(why, a, b);
  if (why === 'flee') both('Родня далеко', 5, 12); if (why === 'proph') G.know += 40;
}
const costOf = b => COST[G.lv[b]] * (b === 'blood' && G.why === 'blood' && G.st.disc !== 1 ? .5 : 1);
const manaOf = (k, r) => RITUAL[k].mana[r] * (k === 'call' && (G.why === 'blood' || G.kinNo) ? 1.5 : 1);
const memNo = t => t.wv ? 'В этом дереве живёт дело мастера. Его не трогают' : `Здесь лежит ${t.mem}. Это место не трогают`;
function canBuild(k, x, y) {
  if (!has(BUILD[k].need)) return 'Сначала изучите это: меню «Древо»'; { const v = MODS.years.no('build'); if (v) return v; }
  if (k === 'world' && G.blds.some(b => b.k === 'world')) return 'Мировое древо только одно';
  for (const [a, b] of cells(k, x, y)) { const i = ix(a, b); if (!inb(a, b)) return 'За краем леса'; if (solid(i)) return 'Здесь вода или камень'; if (occ[i] || WK[i]) return 'Место занято'; if (DV[i]) return DEC_NO; if (G.tree[i] && G.tree[i].anc) return 'Это именное древо, его не трогают'; if (G.tree[i] && G.tree[i].mem) return memNo(G.tree[i]); if (G.tree[i] && (G.tree[i].br || G.tree[i].or)) return 'Дерево растит вещь, его не отвлекают'; if (G.tree[i] && G.tree[i].gd) return 'Здесь спит страж'; if (CRN && G.tree[i] && (G.tree[i].vt || MODS.crown.over(i))) return 'Это дерево держит помост'; if (G.crop[i]) return 'Здесь грядка'; }
  if (CRN && MODS.crown.need(cells(k, x, y).map(([a, b]) => ix(a, b)))) return 'Эти деревья держат помост';
  return '';
}
/* чего ждёт контур: деревья ещё не посажены (none), растут (young), сколько месяцев до песни (m) */
function waits(k, x, y) {
  const c = cells(k, x, y).map(([a, b]) => G.tree[ix(a, b)]), young = c.filter(t => t && !t.o && t.g < 1), none = c.filter(t => !t || t.o).length, sp = young[0] || c.find(t => t) || { s: 'oak' };
  let m = 0; for (const t of none ? [...young, { s: sp.s, g: 0 }] : young) { let g = t.g, q = 0; while (g < 1 && q < 60) { g += (G.lv.grow > 0 ? 1.5 : 1) * [1.4, 1.2, .9, .5][Math.floor((G.t / DAY + q) / SEASON_DAYS) % 4] * DAY / SPECIES[t.s].grow; q++; } m = Math.max(m, q); }
  return { n: c.length, ok: c.length - young.length - none, young: young.length, none, m };
}
/* лучшее место для здания, чтобы оно росло на дереве i */
function onTree(k, i) {
  const X = i % N, Y = i / N | 0; let b = null; for (const [a, d] of cells(k, 0, 0)) { const x = X - a, y = Y - d; if (canBuild(k, x, y)) continue; const w = waits(k, x, y), v = (w.none * 2 + w.young) * 100 + w.m; if (!b || v < b.v) b = { x, y, v, w }; } return b;
}
function build(k, x, y, sp) {
  if (canBuild(k, x, y)) return null;
  const b = { id: G.nid++, k, x, y, st: 'grow', p: 0, hp: BUILD[k].hp, sp: sp || 'oak' }; if (k === 'bud') b.hut = 1; G.blds.push(b); reocc(); return b;
}
function cancel(b) { if (b.st === 'done' && b.k !== 'hedge' || b.p >= .4) return; if (b.k === 'room') MODS.room.drop(b); G.blds = G.blds.filter(q => q !== b); reocc(); }
/* песня отпускает здание: на его месте снова стоят взрослые деревья */
function release(b) { if (b.u) return 'Быстрые тернии осыплются сами'; if (b.k === 'heart' || b.k === 'world' || b.st !== 'done') return 'Это здание не отпустить'; if (G.mana < 10) return 'Нужно маны: 10'; G.mana -= 10; if (b.k === 'room') MODS.room.drop(b); G.blds = G.blds.filter(q => q !== b); if (b.k !== 'room') for (const [x, y] of cells(b.k, b.x, b.y)) G.tree[ix(x, y)] = { s: b.sp || 'oak', g: 1.05, hp: 1 }; if (G.rit && G.rit.b === b.id) stopRitual(); reocc(); say(b.lv ? b.lv > 1 ? 'Нора засыпана.' : 'Помост распущен.' : `${bInfo(b).n}: здание снова стало деревьями.`, 'good', b.x, flatY(b.y)); return ''; }
const GROVE = [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]];
const free = i => G.gr[i] < 2 && !G.tree[i] && !G.crop[i] && !occ[i] && !WK[i] && !DV[i];
/* bare: и дорожки здесь нет. Для всего, что всходит или выбирает место само */
const bare = i => free(i) && !PB[i], DEC_NO = 'Здесь украшение улицы, механизм или русло. Сначала уберите';
function plantGrove(x, y, sp) { let n = 0; for (const [a, b] of GROVE) if (inb(x + a, y + b)) { const i = ix(x + a, y + b); if (free(i)) { G.tree[i] = { s: sp, g: 0, hp: 1, o: 1 }; n++; } } if (n) MODS.street.wipe(); return n; }
function plot(x, y, k) { let n = 0; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (inb(x + a, y + b)) { const i = ix(x + a, y + b); if (free(i)) { G.crop[i] = { k, g: -1 }; n++; } } if (n) MODS.street.wipe(); return n; }
/* спелое сперва уберут, потом сменят культуру (nx, меняет tree-garden.js): иначе спелая ягода становилась спелым колосом даром */
function setCrop(i, k) { const s = [i], v = new Set(s), was = G.crop[i].k, own = MODS.garden && MODS.garden.apart(); while (s.length) { const c = s.pop(), q = G.crop[c]; delete q.nx; if (q.g >= 1 && q.k !== 'vine') { if (q.k !== k) q.nx = k; } else { q.k = k; delete q.was; q.g = -1; } for (const d of [1, -1, N, -N]) if (G.crop[c + d] && !v.has(c + d) && !(own && G.crop[c + d].k !== was)) { v.add(c + d); s.push(c + d); } } }
const canEarly = i => { const c = G.crop[i]; return c && CROPS[c.k].fr && c.g >= .75 && c.g < 1; };
function early(i) { const s = [i], v = new Set(s); while (s.length) { const c = s.pop(); if (canEarly(c)) { G.crop[c].g = 1; G.crop[c].e = .7; } for (const d of [1, -1, N, -N]) if (G.crop[c + d] && !v.has(c + d)) { v.add(c + d); s.push(c + d); } } }
function dropCrop(i) { const s = [i], k = G.crop[i] && G.crop[i].k, own = MODS.garden && MODS.garden.apart(); while (s.length) { const c = s.pop(); if (!G.crop[c]) continue; G.crop[c] = null; for (const d of [1, -1, N, -N]) if (G.crop[c + d] && !(own && G.crop[c + d].k !== k)) s.push(c + d); } }
/* ступень песни для ритуала: at (ступень напрямую, узлы древа), one (ярус один) */
const rankAt = (q, r) => q.one && r ? 99 : q.at || Math.min(4, q.u + r);
function rankOk(k, r) { const q = RITUAL[k]; if (r && !done('ring').length) return 'Нужен Круг песен'; if (r === 2 && !done('hall').length) return 'Нужен Зал собраний'; if (r === 2 && G.lv.grow < 2) return 'Нужна вторая ступень Песни роста'; if (r === 2 && G.blds[0].brk > G.t) return 'Сердце рощи ещё расколото'; if (!q.b) { const s = Object.values(G.lv).reduce((a, b) => a + b, 0), n = [0, 2, 6][r]; return s >= n ? '' : 'Нужно изучить ступеней магии: ' + n; } const n = rankAt(q, r); return G.lv[q.b] >= n ? '' : BRANCH[q.b].n + ', ступень ' + n; }
function ritual(k, r, x, y) {
  const q = RITUAL[k]; let e = rankOk(k, r) || q.b === 'blood' && MODS.years.no('hands'); if (e) return e;
  if (G.rit) return 'Один ритуал уже идёт'; { const no = q.no && q.no(r, x, y); if (no) return no; }
  if (!choirPay(manaOf(k, r), RITUAL[k].choir[r])) return 'Не хватает маны, и телом хор столько не отдаст';
  if (k === 'call' && G.callT > G.t) return 'Род ещё в пути. Снова через ' + daysOf(G.callT - G.t);
  if (k === 'call' && beds() <= G.elves.length) return 'Нужны свободные места для сна';
  if (G.elves.length < q.choir[r]) return 'Нужно эльфов: ' + q.choir[r];
  if (q.vic && G.capt.length < q.vic[r]) return 'Нужно жертв: ' + q.vic[r];
  const war = G.foes.length; if (WARR.includes(k) && !war) return 'Врагов нет'; if (k === 'thorn' && G.thr) return 'Ритуал оков поют один раз за набег'; if (war && G.elves.filter(e => !deaf(e) && !noSing(e)).length < q.choir[r]) return 'Нужно певцов: ' + q.choir[r];
  const pay = choirPay(manaOf(k, r), q.choir[r]); G.mana -= manaOf(k, r) - pay.m; if (pay.m) { payBody(pay.l, pay.v); say(`Маны не хватило, и хор доплатил телом. Истощение +${Math.round(pay.v)}: ${pay.l.map(e => e.n).join(', ')}.`, 'warn'); }
  const b = done('ring')[0] || G.blds[0]; G.rit = { k, r, x, y, p: 0, b: b.id, pd: manaOf(k, r) - pay.m }; if (war) callChoir(b); if (q.pay) q.pay(1); return '';
}
const WARR = ['thorn', 'gore', 'maw']; // поют только по врагам
function stopRitual() { if (G.rit) { G.mana += manaOf(G.rit.k, G.rit.r) * .7; if (RITUAL[G.rit.k].pay) RITUAL[G.rit.k].pay(-1); G.rit = null; } }
function learn(b) { const l = G.lv[b]; if (l > 3 || G.know < costOf(b)) return false; G.know -= costOf(b); levelUp(b); return true; }
function levelUp(b) { const l = G.lv[b]; if (b === 'blood' && G.why === 'blood') G.st.disc = 1; G.lv[b]++; G.st.learn = (G.st.learn || 0) + 1; say(`${BRANCH[b].n}: ступень ${l + 1}. ${BRANCH[b].lv[l]}`, 'good'); if (b === 'beast' && l === 3) { const p = spot(8, 14); mkAnimal('stag', p.x, p.y); } }
function tameOk(a) { const q = ANIMAL[a.k]; if (a.tame) return 'Уже друг'; if (G.lv.beast < q.lv) return 'Нужна Песнь зверей, ступень ' + q.lv; if (G.animals.filter(z => z.tame).length >= tameCap()) return done('pen').length ? 'Нужна ещё одна Звериная поляна' : 'Нужна Звериная поляна'; if (G.elves.length < q.choir) return 'Нужно эльфов: ' + q.choir; return ''; }

/* ---------- Прошлое, связь основателей, отношения ---------- */
const AGES = [['юный', 'юная', 1.5, 'рост умений +50%'], ['зрелый', 'зрелая', 1, ''], ['древний', 'древняя', .6, 'умений больше, рост умений −40%']];
const PAST = { // sk: прибавка к навыкам
  court:  { n: 'Придворный певец', f: 'Придворная певица', d: 'Годы песен при большом дворе.\nПение: +5.\nНастроение: −3, пока сад важнее 1.', sk: { sing: 5 } },
  gard:   { n: 'Садовник старой рощи', f: 'Садовница старой рощи', d: 'Целая жизнь в чужом саду.\nСад: +6.\nНастроение: −3 первые 2 года.', sk: { garden: 6 } },
  ward:   { n: 'Пограничный страж', f: 'Пограничный страж', d: 'Долгая служба у опушки.\nДозор: +5.\nУрон по дровосекам: +10%, пока жива обида.', sk: { guard: 5 } },
  exile:  { n: 'Чародей, изгнанный за кровь', f: 'Чародейка, изгнанная за кровь', d: 'Знает запретную песню.\nУчёба: +5.\nПеснь крови: ступень 1, с 500 лет ступень 2.\nСкверна рощи: +15.', sk: { study: 5 } },
  herd:   { n: 'Звериный пастырь', f: 'Звериная пастырша', d: 'С волками проще, чем с эльфами.\nЗвери: +6.\nОскорбляет других вдвое чаще.', sk: { beast: 6 } },
  annal:  { n: 'Летописец', f: 'Летописец', d: 'Помнит, кто и когда был неправ.\nУчёба: +4. Сад: +1.\nВ чужой ссоре: обида обоих +5.', sk: { study: 4, garden: 1 } },
  heal:   { n: 'Целитель войны', f: 'Целительница войны', d: 'Видел много ран.\nУчёба: +2. Сад: +2.\nПоднимает раненых: в 2 раза быстрее.\nГоре от смертей: вдвое слабее.', sk: { study: 2, garden: 2 } },
  noble:  { n: 'Младший отпрыск знатного дома', f: 'Младшая дочь знатного дома', d: 'Умеет всё понемногу.\nПение: +2. Сад, Звери, Учёба, Дозор: +1.\nСкорость в саду: −50% первый год.', sk: { sing: 2, garden: 1, beast: 1, study: 1, guard: 1 } },
  roam:   { n: 'Странник среди чужих рас', f: 'Странница среди чужих рас', d: 'Долгие годы среди людей.\nДозор: +3. Звери: +2.\nМнение других: −15.', sk: { guard: 3, beast: 2 } },
  sleep:  { n: 'Спавший корнями 300 лет', f: 'Спавшая корнями 300 лет', d: 'Три века сна под дубом.\nПение: +3. Учёба: +3.\nРост умений: −30% первые 2 года.', sk: { sing: 3, study: 3 } },
  grove:  { n: 'Вырос в роще', f: 'Выросла в роще', d: 'Здесь дом, и другого не было.', sk: {} }
};
const BOND = { // первый и второй: кому какое мнение
  wed:    { n: 'Супруги 300 лет', a: 70, b: 70, d: () => 'Настроение рядом друг с другом: +8.\nПение вдвоём: +15%.\nЕсли один погибнет: настроение другого −25 на 2 года.' },
  kin:    { n: 'Брат и сестра', n1: 'Братья', n2: 'Сёстры', a: 50, b: 50, d: () => 'Обиды друг на друга: гаснут в 2 раза быстрее.\nПарой не станут.' },
  mentor: { n: 'Наставник и ученик', a: 40, b: 60, w: 'study', d: (a, b) => `Наставник: ${a.n}. Ученик: ${b.n}.\nРост умений ученика рядом с наставником: +30%.\nЕсли ученик обгонит в учёбе: настроение наставника −7.` },
  ex:     { n: 'Бывшие любовники', a: 20, b: 20, d: () => 'Пение вдвоём: +10%.\nОбида друг на друга: 20.\nНовая любовь одного: настроение другого −10 на год.' },
  rival:  { n: 'Соперники', a: -20, b: -20, d: () => 'Скорость работы обоих: +15%, пока жив второй.\nМнение друг о друге: −20.' },
  debt:   { n: 'Должник и спаситель', a: -10, b: 30, w: 'guard', d: (a, b) => `Спаситель: ${a.n}. Должник: ${b.n}.\nДолжник не уйдёт из рощи, пока жив спаситель.\nРаз в год: настроение должника −3 на 2 месяца.` }
};
const WHY = {
  burn:   { n: 'Рощу сжёг Пилоход', d: 'Дом сгорел, осталась обида.\nУрон по дровосекам: +10%.\nНастроение: −5 на первый год.' },
  blood:  { n: 'Изгнаны за кровь', d: 'Роща не простила запретной песни.\nПервая изученная ступень Песни крови: −50% цены.\nСкверна: +10.\nМана на «Зов рода»: +50%.' },
  flower: { n: 'Спор о цветке', d: 'Поссорились и забрали семена с собой.\nСемена: +6.\nНовые эльфы: 2 года сами не приходят.' },
  bored:  { n: 'Скука', d: 'Надоело, и ушли.\nНастроение: +6 на 2 года.\nЕда и семена на старте: −33%.' },
  flee:   { n: 'Бегство от родни', d: 'Наконец-то одни.\nНастроение: +5 на первый год.\nНа третий год родня найдёт.' },
  proph:  { n: 'Пророчество', d: 'Обещали великую рощу.\nЗнания: +40.\nНет Зала собраний через 10 лет: настроение −10 навсегда.' }
};
/* песни, которые эльф знает с прежней жизни: главная ветвь от прошлого, вторая от лучшего навыка */
const PASTSONG = { court: 'grow', gard: 'grow', ward: 'thorn', exile: 'blood', herd: 'beast', annal: 'moon', heal: 'moon', roam: 'thorn', sleep: 'moon' }, SKSONG = { sing: 'grow', garden: 'grow', beast: 'beast', study: 'moon', guard: 'thorn' };
function lore(e) {
  const by = Object.keys(e.sk).sort((a, b) => e.sk[b] - e.sk[a]).map(w => SKSONG[w]).filter(Boolean), a = PASTSONG[e.past] || by[0], b = by.find(q => q !== a), [m, n] = e.age < 150 ? [1, 0] : e.age < 500 ? [1, 1] : e.age < 1000 ? [2, 1] : [2, 2];
  return n ? { [a]: m, [b]: n } : { [a]: m };
}
const loreTxt = kn => Object.keys(kn).map(b => `${BRANCH[b].n} ${kn[b]}`).join(', ');
/* роща помнит лучшее из того, что принесли её эльфы */
const pool = l => { const o = {}; for (const e of l) for (const b in e.kn) o[b] = Math.max(o[b] || 0, e.kn[b]); return o; };
/* новичок учит рощу одной ступени, которой она ещё не знает */
function teach(e) { const b = Object.keys(e.kn).find(q => e.kn[q] > G.lv[q]); if (b) { G.lv[b]++; say(`${e.n} ${gv(e, 'научил', 'научила')} рощу старой песне. ${BRANCH[b].n}, ступень ${G.lv[b]}: ${BRANCH[b].lv[G.lv[b] - 1]}`, 'good', e.x, e.y); } }
const RACE = { lumber: 'Дровосеки', goblin: 'Гоблины' };
const OLDWRONG = ['непочтительный поклон в 412 году', 'сломанная ветка в чужом саду', 'спетая не в той тональности баллада', 'невозвращённая книга', 'насмешка над венком', 'занятое место у ручья'];
const YEAR = DAY * 12;
const addTh = (l, t, v, months, k) => { const o = l.find(q => q.t === t); if (o) { o.n = (o.n || 1) + 1; o.v += v * (o.n === 2 ? .5 : o.n === 3 ? .25 : 0); o.u = G.t + months * DAY; } else l.push({ t, v, k: k || 0, u: G.t + months * DAY }); };
const think = (t, v, months, k) => addTh(G.th, t, v, months, k), feel = (e, t, v, months, k) => addTh(e.tt, t, v, months, k);
/* мнение складывается из хора (c), черт (t), набегов (r) и поступков (m); обиды лежат отдельно и вычитаются */
const rel = (a, id) => a.op[id] || (a.op[id] = { c: 0, t: 0, r: 0, m: 0 });
const grudges = (a, id) => a.gr.reduce((s, g) => s + (g.w === id ? g.n : 0), 0);
const fresh = (a, b) => G.t - b.came < YEAR && a.came < b.came - DAY;
const opin = (a, b) => { const r = rel(a, b.id); return Math.max(-100, Math.min(100, r.c + r.t + r.r + r.m - grudges(a, b.id) - (a.tr.includes('pure') && b.tr.includes('cruel') ? 30 : 0) - (b.past === 'roam' ? 15 : 0) - (fresh(a, b) ? 10 : 0))); };
function grudge(a, w, n, why) { const o = a.gr.find(g => g.w === w && g.r === why); if (o) o.n = Math.min(60, o.n + n); else { a.gr.push({ w, n, r: why }); if (a.gr.length > 5) { a.gr.sort((p, q) => q.n - p.n); a.gr.pop(); } } }
const bonded = (k, a, b) => G.bond && G.bond.k === k && (!b || G.bond.a === a.id && G.bond.b === b.id || G.bond.a === b.id && G.bond.b === a.id) && (G.bond.a === a.id || G.bond.b === a.id);
const other = e => G.bond && byId(G.elves, G.bond.a === e.id ? G.bond.b : G.bond.b === e.id ? G.bond.a : -1);
const mateOf = e => e.mate && byId(G.elves, e.mate);
const pupil = e => { const m = bonded('mentor', e) && G.bond.b === e.id && other(e); return m && hyp(m, e) < 12; };
const zeal = e => bonded('rival', e) && other(e) ? 1.15 : 1;
const growth = e => AGES[e.ag][2] * (e.past === 'sleep' && G.t - e.came < YEAR * 2 ? .7 : 1) * (pupil(e) ? 1.3 : 1);
const mainSk = e => Object.keys(e.sk).reduce((a, b) => e.sk[b] > e.sk[a] ? b : a);
const duet = l => l.length !== 2 ? 1 : l[0].mate === l[1].id && !l[0].apart ? 1.15 : bonded('ex', l[0], l[1]) ? 1.1 : 1;
const feud = (a, b) => Math.min(opin(a, b), opin(b, a)) <= -40;
const feuds = l => { let n = 0; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (feud(l[i], l[j])) n++; return n; };
function insult(a, b) { rel(b, a.id).m = Math.max(-60, rel(b, a.id).m - 8); grudge(b, a.id, 5, 'оскорбление'); }
function saved(q, e) { q.gr = q.gr.filter(g => g.w !== e.id); const r = rel(q, e.id); r.m = Math.min(70, r.m + 25); feel(q, `${gv(e, 'Меня спас', 'Меня спасла')} ${e.n}`, 6, 3); }
function unite(a, b) {
  a.mate = b.id; b.mate = a.id; a.apart = b.apart = 0; say(`${a.n} и ${b.n} теперь пара. Рядом друг с другом: настроение +8.`, 'good', a.x, a.y);
  for (const e of [a, b]) if (bonded('ex', e)) { const o = other(e); if (o && o !== a && o !== b) feel(o, 'Бывшая любовь нашла другого', -10, 12); }
}
/* смерть и уход из рощи задевают каждого по-своему */
/* все потери лежат одной мыслью: самая тяжёлая целиком, вторая вполовину, третья в четверть, остальные уже не добавляют */
function grieve(q, n, v, months, t) {
  let o = q.tt.find(z => z.loss); if (o && o.u <= G.t) { q.tt = q.tt.filter(z => z !== o); o = null; } if (!o) q.tt.push(o = { t: '', v: 0, k: 0, u: 0, loss: [], l: [] });
  o.loss.push(n); o.l = [...o.l, v].sort((a, b) => a - b).slice(0, 3); o.v = o.l.reduce((s, w, i) => s + w * [1, .5, .25][i], 0); o.u = Math.max(o.u, G.t + months * DAY);
  const L = o.loss, k = L.length; o.t = k < 2 ? `${t}: ${n}` : `Потери: ${k < 4 ? L.slice(0, -1).join(', ') + ' и ' + n : `${L[k - 1]}, ${L[k - 2]} и ещё ${k - 2}`}`;
}
function mourn(e, dead) {
  for (const q of G.elves) {
    if (q === e) continue; const near = q.mate === e.id || bonded('kin', q, e) || bonded('wed', q, e), h = q.past === 'heal' ? .5 : 1, o = opin(q, e);
    if (near) dead ? grieve(q, e.n, -25 * h, 24, 'Горе') : feel(q, `Разлука: ${e.n}`, -12 * h, 24);
    else if (o <= -40) feel(q, `${e.n}: стало тише`, 3, 3);
    else if (dead) grieve(q, e.n, (o >= 40 ? -16 : -12) * h, 12, 'Смерть друга'); else if (o >= 40) feel(q, `Не хватает друга: ${e.n}`, -8, 6);
    if (q.mate === e.id) { q.mate = 0; q.apart = 0; }
  }
  /* пара того, кто сейчас в чаще, спит или в походе: иначе он вернётся в паре с погибшим и новой уже не найдёт */
  for (const { e: q } of G.gone) if (q !== e && q.mate === e.id) { const h = q.past === 'heal' ? .5 : 1; dead ? grieve(q, e.n, -25 * h, 24, 'Горе') : feel(q, `Разлука: ${e.n}`, -12 * h, 24); q.mate = 0; q.apart = 0; }
}
function quarrel(a, b, s) {
  const c = s.c, w = s.id > 0 && byId(G.blds, s.id);
  if (w && !w.up) { const g = stageOf(w.p), lo = g ? STAGES[g - 1][0] : 0; w.p = Math.max(lo + 1e-4, w.p * .75); } else if (w) w.up = Math.max(.001, w.up * .75); else if (G.rit) G.rit.p *= .75;
  feel(a, `Ссора в хоре: ${b.n}`, -6, 3); feel(b, `Ссора в хоре: ${a.n}`, -6, 3); say(`${a.n} и ${b.n} поссорились посреди песни. Четверть сделанного потеряна.`, 'bad', c.x, c.y);
  const l = G.elves.find(e => e.past === 'annal' && e !== a && e !== b); if (l) { grudge(a, b.id, 5, 'подробности старой ссоры'); grudge(b, a.id, 5, 'подробности старой ссоры'); mild('gossip', `${l.n} ${gv(l, 'уточнил', 'уточнила')} подробности их ссоры. Обида обоих +5.`, ''); }
}
function duel(a, b) {
  const p = voice(a), w = rnd() < p / (p + voice(b)) ? a : b, l = w === a ? b : a; for (const e of [a, b]) { e.idle = e.mute = G.t + DAY * 3 / MONTH_DAYS; if (e.job && e.job.k !== 'sleep') e.job = null; }
  feel(l, `Проигранная дуэль: ${w.n}`, -10, 12); grudge(l, w.id, 15, 'проигранная дуэль'); feel(w, 'Победа в песенной дуэли', 5, 6); say(`Песенная дуэль: ${a.n} и ${b.n}. ${gv(w, 'Победил', 'Победила')} ${w.n}. Проигравший: настроение −10 на год.`, 'warn', a.x, a.y);
}
function leave(e, t) { each('left', e); mourn(e, 0); G.elves = G.elves.filter(q => q !== e); say(t, 'bad', e.x, e.y); }
/* срывы: раз в день, чем ниже настроение, тем тяжелее; после любого месяц легче */
function snap(e) {
  if (e.down || e.pack || e.cath > G.t || G.foes.length) return; const m = e.mood, r = rnd(), D = DAY / MONTH_DAYS, s = G.elves.length, x = e.x, y = e.y;
  let lv = m < 5 && r < .1 ? 3 : m < 20 && r < .06 ? 2 : m < 35 && r < .04 ? 1 : 0; if (!lv) return; if (hasT(e, 'gloomy')) lv = 1; if (lv === 3) { if (G.leftT > G.t) lv = 2; else G.leftT = G.t + DAY * 1.5; } // уходят по одному, не всей рощей
  const last = moodOf(e).sort((a, b) => a[1] - b[1])[0], tell = (t, ...a) => say(`${t}${last && last[1] < 0 ? ` Последняя капля: ${last[0][0].toLowerCase() + last[0].slice(1)}.` : ''}`, ...a);
  e.cath = G.t + DAY; const drop = () => { if (e.job && e.job.k !== 'sleep' && e.job.k !== 'eat') e.job = null; };
  if (lv === 3) {
    const owes = bonded('debt', e) && G.bond.b === e.id && other(e);
    if (s > 2 && !owes && rnd() < .5) return MODS.clear.packUp(e);
    if (G.revT > G.t) lv = 2; else { G.revT = G.t + YEAR; G.taint = Math.min(100, G.taint + 20); return tell(`Тёмное откровение: ${e.n} всю ночь ${gv(e, 'слушал', 'слушала')} корни и ${gv(e, 'услышал', 'услышала')} лишнее. Скверна +20.`, 'bad', x, y); } // одно откровение на рощу в год, иначе скверна кормит сама себя
  }
  if (lv === 2) {
    const foe = G.elves.filter(q => q !== e && !q.down && opin(e, q) < 0).sort((a, b) => opin(e, a) - opin(e, b))[0], z = G.capt.find(q => !q.n), o = []; if (s > 2) o.push('wood'); if (G.know >= 20) o.push('burn'); if (foe) o.push('duel'); if (z) o.push('kill'); const k = o.length ? pick(o) : '';
    if (k === 'wood') { G.elves = G.elves.filter(q => q !== e); e.job = null; G.gone.push({ e, u: G.t + DAY }); return tell(`${e.n} ${gv(e, 'ушёл', 'ушла')} в чащу. Вернётся через месяц, если захочет.`, 'bad', x, y); }
    if (k === 'burn') { G.know -= 20; return tell(`${e.n} ${gv(e, 'сжёг', 'сожгла')} свои труды. Знаний −20.`, 'bad', x, y); }
    if (k === 'duel') return duel(e, foe);
    if (k === 'kill') { G.capt = G.capt.filter(q => q !== z); if (MODS.meat) MODS.meat.body(z); FX.push({ k: 'blood', x: z.x, y: z.y }); return tell(`${e.n} ${gv(e, 'сорвался', 'сорвалась')} и ${gv(e, 'убил', 'убила')} пленника. Тело разделают на мясо.`, 'bad', x, y); }
  }
  const k = ri(3); if (k < 2 || s < 2) { e.mute = G.t + 3 * D; if (k) { e.idle = e.mute; drop(); return jot(`${e.n} три дня просидит у цветов. С ними есть о чём помолчать.`, 'warn', x, y); } if (e.job && e.job.k === 'sing') e.job = null; return tell(`${e.n} ${gv(e, 'обиделся', 'обиделась')} и три дня не будет петь.`, 'warn', x, y); }
  const l = G.elves.filter(q => q !== e).sort((a, b) => hyp(a, e) - hyp(b, e)).slice(0, 3); for (const q of l) insult(e, q); tell(`${e.n} язвит всем подряд. ${l.length > 1 ? 'Обиделись' : 'Обиду запомнит'}: ${l.map(q => q.n).join(', ')}.`, 'warn', x, y);
}
function back(g) {
  const e = g.e, p = spot(12, 18); G.gone = G.gone.filter(q => q !== g); e.x = p.x; e.y = p.y; e.path = []; e.pd = -1; if (e.home && !(room(byId(G.blds, e.home)) > 0)) e.home = 0; e.food = 70; e.rest = 80; e.mood = Math.max(e.mood, 45); e.cath = G.t + DAY; G.elves.push(e); const r = rnd();
  if (r < .2) { mkAnimal(pick(['hare', 'deer', 'wolf']), p.x, p.y, 1); say(`${e.n} ${gv(e, 'вернулся', 'вернулась')} из чащи. И не ${gv(e, 'один', 'одна')}: за ${gv(e, 'ним', 'ней')} идёт зверь.`, 'good', p.x, p.y); } else if (r < .4) { G.taint = Math.min(100, G.taint + 10); say(`${e.n} ${gv(e, 'вернулся', 'вернулась')} из чащи и не говорит, что там ${gv(e, 'видел', 'видела')}. Скверна +10.`, 'bad', p.x, p.y); } else say(`${e.n} ${gv(e, 'вернулся', 'вернулась')} из чащи.`, 'good', p.x, p.y);
}
/* раз в полсекунды: кто с кем поёт. 5% ссор в месяц, а поют примерно четверть времени, отсюда 20% */
function relTick(dt) {
  for (const s of sites()) {
    const l = G.elves.filter(e => e.singing && e.job && e.job.k === 'sing' && e.job.id === s.id);
    for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { const a = l[i], b = l[j]; rel(a, b.id).s = rel(b, a.id).s = 1; if (feud(a, b) && rnd() < .2 * dt / DAY) { quarrel(a, b, s); return; } }
  }
  for (const e of G.elves) if (e.tt.length) e.tt = e.tt.filter(t => t.u > G.t);
  for (const g of G.gone.slice()) if (G.t > g.u || !G.elves.length) back(g);
  const d = Math.floor(G.t / DAY * MONTH_DAYS); if (G.di == null) G.di = d; if (d > G.di) { G.di = d; for (const e of G.elves.slice()) if (G.elves.includes(e)) snap(e); }
}
const irks = (a, b) => CLASH.some(c => a.tr.includes(c[0]) && b.tr.includes(c[1]) || a.tr.includes(c[1]) && b.tr.includes(c[0])) || b.tr.includes('merry') && a.ag > 1;
function relMonth(m) {
  const E = G.elves, all = [...E, ...G.gone.map(g => g.e)], live = new Set(all.map(e => e.id)); let fought = 0;
  for (const a of all) {
    for (const id in a.op) if (!live.has(+id)) delete a.op[id];
    for (const g of a.gr) g.n -= (bonded('kin', a) && (g.w === G.bond.a || g.w === G.bond.b) ? 2 : 1) / 12; a.gr = a.gr.filter(g => g.n > 0 && (RACE[g.w] || live.has(g.w)));
  }
  // раз в несколько лет эльф говорит вслух, что думает о самом неприятном соседе
  for (const a of E) if (rnd() < (a.past === 'herd' ? .025 : .012)) { const b = E.filter(q => q !== a && opin(a, q) < -10).sort((p, q) => opin(a, p) - opin(a, q))[0]; if (b) { insult(a, b); mild('insult', `${a.n} ${gv(a, 'оскорбил', 'оскорбила')} эльфа по имени ${b.n}. Обида: +5.`, '', a.x, a.y); } }
  for (const a of E) for (const b of E) {
    if (a === b) continue; const r = rel(a, b.id); if (r.s) { r.s = 0; r.c = Math.min(30, r.c + 1); } if (irks(a, b)) r.t = Math.max(-30, r.t - 1);
    if (a.id > b.id) continue; const lo = Math.min(opin(a, b), opin(b, a));
    if (a.mate === b.id) { if (!a.apart && lo < 20) { a.apart = b.apart = 1; mild('rift', `Размолвка: ${a.n} и ${b.n} больше не разговаривают. Настроение обоих: −6.`, 'warn', a.x, a.y); } else if (a.apart && lo >= 30) { a.apart = b.apart = 0; mild('peace', `${a.n} и ${b.n} помирились.`, 'good', a.x, a.y); } }
    else if (!a.mate && !b.mate && a.age >= 60 && b.age >= 60 && !a.gift && !b.gift && !bonded('kin', a, b) && !bonded('mentor', a, b)) { if (lo >= 50) { r.l = (r.l || 0) + 1; if (r.l >= 18) unite(a, b); } else r.l = 0; }
    if (lo <= -70 && !fought && !a.down && !b.down && !G.foes.length && rnd() < .1) { fought = 1; duel(a, b); }
  }
  if (G.bond && G.bond.k === 'debt' && m === 5) { const a = byId(E, G.bond.a), b = byId(E, G.bond.b); if (a && b) { feel(b, 'Снова напомнили о долге', -3, 2); mild('debt', `${a.n} снова ${gv(a, 'напомнил', 'напомнила')} о долге. ${b.n}: настроение −3 на 2 месяца.`, ''); } }
  if (G.why === 'proph' && !G.fail && G.t > YEAR * 10 && !done('hall').length) { G.fail = 1; say('Прошло десять лет, а Зала собраний нет. Настроение основателей: −10 навсегда.', 'bad'); }
  if (G.why === 'flee' && !G.kinD && G.t > YEAR * 2 && !G.foes.length && askFree()) { G.kinD = 1; let e; for (let i = 0; i < 40; i++) { e = mkElf(N / 2, N / 2 + 3); G.elves.pop(); if (e.f) break; } e.sk.sing = 18; e.pr.sing = 3; e.ag = 2; e.age = Math.max(900, ...G.elves.map(q => q.age + 200)); e.kn = lore(e); G.vis = e; G.ask = 'aunt'; FX.push({ k: 'ask' }); }
}
/* новичок: у каждого пятого старая обида на кого-то из жителей */
function visitor() {
  const p = spot(16, 24), e = mkElf(p.x, p.y); G.elves.pop();
  if (rnd() < .2 && G.elves.length) { const q = pick(G.elves); grudge(e, q.id, 20 + ri(21), pick(OLDWRONG)); G.vis = e; G.visTo = q.id; G.ask = 'known'; FX.push({ k: 'ask' }); return; }
  G.vis = e; G.ask = 'guest'; FX.push({ k: 'ask' });
}
function join(e) { if (typeof WORLD !== 'undefined') WORLD.bio(e); e.came = G.t; G.elves.push(e); if (e.past === 'exile') G.taint = Math.min(100, G.taint + 15); say(`${e.n} ${gv(e, 'пришёл', 'пришла')} жить в рощу.`, 'good', e.x, e.y); teach(e); return e; }
const LINES = [['Он наступил на фиалку. Нет, хоронить его не нужно. Нужно пересадить фиалку.'], ['Люди живут семьдесят лет. Я дольше выбирал занавески.', 'Люди живут семьдесят лет. Я дольше выбирала занавески.'], ['Гоблин кричал. Ромашки этого не любят.'], ['Мы не едим мясо. Это был не обед, это была необходимость.'], ['Я не злопамятен. Я просто помню. Всё. С датами.', 'Я не злопамятна. Я просто помню. Всё. С датами.'], ['Гном сказал, что камень красивее мха. Дальше я не слушал. Он, впрочем, тоже.', 'Гном сказал, что камень красивее мха. Дальше я не слушала. Он, впрочем, тоже.'], ['Не трогай. Этот колокольчик старше твоего государства.'], ['Я устал. Разбудите, когда люди вымрут или научатся стучаться.', 'Я устала. Разбудите, когда люди вымрут или научатся стучаться.'], ['Мы в ссоре с третьей эпохи. Причину я забыл. Позицию помню.', 'Мы в ссоре с третьей эпохи. Причину я забыла. Позицию помню.'], ['Жаль человека? Нет. Жаль, что он упал на клумбу.']];
const lineOf = e => { const l = LINES[(e.id * 7 + Math.floor(G.t / DAY / 3)) % LINES.length]; return l[e.f ? l.length - 1 : 0]; };

/* ---------- Эльфы ---------- */
const hasT = (e, t) => e.tr.includes(t);
const moodF = e => .65 + e.mood / 160;
const spd = (e, w) => (.7 + e.sk[w] * .07) * moodF(e) * tf(e, w) * hungerF(e) * zeal(e) * (w === 'garden' && e.past === 'noble' && G.t - e.came < YEAR ? .5 : 1) * (w === 'garden' && snowy() ? .5 : 1) * hmul('spd', e, w);
/* труд l в днях работы одного эльфа: средняя по роще скорость, без сна, еды и дороги. w: 'sing' песня над стеной и мебелью (room.js, runR), 'craft' руки (навес) */
const labour = (l, w) => { const E = G.elves.filter(e => !e.down && (w === 'craft' ? e.pr.craft > 0 : e.pr.craft > 0 || e.pr.sing > 0)), Q = E.length ? E : G.elves, v = Q.reduce((s, e) => s + (w === 'craft' ? spd(e, 'craft') : voice(e) * (G.lv.grow > 2 ? 1.3 : 1) / UNIT), 0) / Math.max(1, Q.length), n = Math.max(1, Math.round(l / Math.max(.05, v) / PACE / DAY * MONTH_DAYS)); return `около ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'дня' : 'дней'} одному эльфу`; };
const voice = e => (.5 + .1 * e.sk.sing) * (.75 + e.mood / 200) * tf(e, 'sing') * hungerF(e) * zeal(e) * hmul('voice', e);
const learnSk = (e, w, dt) => { if (e.sk[w] < 20) { const o = Math.floor(e.sk[w]); e.sk[w] += dt * (e.sk[w] < 10 ? .007 : .0035) * growth(e) * hmul('learn', e, w) / (1 + e.sk[w] * .12); if (Math.floor(e.sk[w]) > o) FX.push({ k: 'up', x: e.x, y: e.y, t: WORK[w] + ' ' + (o + 1) }); } };
const fit = e => !e.down && !(e.mal >= 80) && e.food > 20 && e.rest > 18 && e.hp > 35 && !(e.mute > G.t) && !(e.idle > G.t);
function sites() {
  const o = []; if (G.rit) { const b = byId(G.blds, G.rit.b); if (b) o.push({ id: -1, need: RITUAL[G.rit.k].choir[G.rit.r], max: RITUAL[G.rit.k].choir[G.rit.r] + 2, c: ctr(b), R: 1.9 }); }
  for (const b of G.blds) if (b.st === 'sing' || b.up) { const m = maskOf(b); o.push({ id: b.id, any: b.lv === 2 && b.st === 'sing', p: b.up || b.p, need: b.up ? upNeed(b) : choirOf(b), max: b.up ? upNeed(b) * 2 : maxOf(b), c: { x: ctr(b).x, y: flatY(ctr(b).y) }, R: b.lv ? Math.sqrt(b.fl.length) / 2 + .9 : Math.max(m.length, m[0].length) / 2 + .7 }); }
  return o;
}
function moodOf(e) {
  const l = [], a = (t, v, u) => l.push([t, v, u]);
  for (const t of e.tr) if (TRAITS[t].mood) a(TRAITS[t].n, TRAITS[t].mood); if (G.taint > 7) a('Скверна в корнях', hasT(e, 'cruel') ? 3 : -Math.min(15, G.taint / 7 | 0));
  if (e.cath > G.t) a('После срыва полегчало', 15); if (e.ra < .1) a('Есть нечего', -16); else if (e.ra < .5) a('Голодная порция', -10); else if (e.ra < .9) a('Скудная порция', -4); if (e.rest < 20) a('Усталость', -10);
  const h = e.home && byId(G.blds, e.home); if (h && h.k === 'room') MODS.room.home(e, h, a); else if (h && h.hut) a('Живу в шалаше', h.sp === 'apple' ? 5 : 3); else if (h) a(h.sp === 'apple' ? 'Дом в цвету' : 'Свой дом', h.sp === 'apple' ? 9 : 5); else a('Спать негде', G.wx && G.wx.k === 'snow' ? -14 : -9); if (h) { const l = G.elves.filter(q => q !== e && q.home === h.id); if (l.some(q => opin(e, q) <= -40)) a('Живу с тем, кого не выношу', -4); } if (h && h.q === 'bloom') a('Дом цветёт круглый год', 3); if (h && h.q === 'draft') a('Сквозняк', -2);
  { const v = MODS.room.hallV(); if (v) a('Зал собраний', v); }
  const kinds = Object.keys(G.pan).filter(k => k !== 'flesh' && k !== 'dry' && G.pan[k] > 5).length; if (kinds > 1) a('Разная еда', kinds > 2 ? 7 : 4);
  const f = G.nt - (G.nt0 || G.nt); if (f > 15) a('Лес разрастается', Math.min(12, 3 + f / 15 | 0)); if (f < -15) a('Лес редеет', Math.max(-20, f / 6 | 0));
  const ha = G.animals.filter(q => q.tame && q.k === 'hare').length; if (ha) a('Ручные зайцы', Math.min(6, ha * 2)); if (G.animals.some(q => q.tame && q.k === 'stag')) a('Белый олень с нами', 12);
  if (G.won) a('Мировое древо', 20);
  if (hasT(e, 'proud')) { const w = mainSk(e); if (G.elves.some(q => q !== e && q.sk[w] > e.sk[w])) a('Кто-то лучше в главном деле', -7); }
  const mt = mateOf(e); if (mt) { if (e.apart) a('Размолвка в паре', -6); else if (hyp(mt, e) < 7) a('Любовь рядом', 8); }
  if (e.past === 'court' && e.pr.garden > 1) a('Сад для простых', -3); if (e.past === 'gard' && G.t - e.came < YEAR * 2) a('Там почва была лучше', -3);
  if (bonded('mentor', e) && G.bond.a === e.id && other(e) && other(e).sk.study > e.sk.study) a('Ученик превзошёл', -7); if (G.fail && G.bond && (G.bond.a === e.id || G.bond.b === e.id)) a('Пророчество не сбылось', -10);
  each('mood', e, a);
  const soft = MODS.rune.jew(e, 'calm') ? .5 : 1; for (const t of [...e.tt, ...G.th]) a(t.t, Math.round((t.v < 0 ? soft : 1) * (!t.k ? t.v : t.k === 2 ? t.v * (hasT(e, 'kind') ? 2 : 1) : hasT(e, 'cruel') ? -t.v * .5 : hasT(e, 'pure') ? t.v * 2 : t.v)), t.u); return l;
}
/* ближайшая работа в саду; urgent: только сев, уборка и сбор при пустых закромах */
function gardenJob(e, taken, urgent) {
      let b = null, bs = 1e9; const lean = foodMonths() < 1.5 ? 12 : 0, own = MODS.room.trunk, CR = G.crop, TR = G.tree, sd = G.seeds, X = e.x, Y = e.y; // при малом запасе спелое важнее посева
      for (let i = 0; i < NN; i++) {
        const c = CR[i], t = TR[i]; if (!c && !t) { const o = occ[i]; if (!o || taken.has(i) || sd < 1) continue; const bl = byId(G.blds, o); if (!bl || bl.st !== 'grow' || bl.k === 'room') continue; const d = Math.hypot(i % N - e.x, (i / N | 0) - e.y) + 3; if (d < bs) { bs = d; b = { k: 'plant', i }; } continue; }
        if (c ? c.g >= 0 && c.g < 1 : !t.o && t.g >= 1) continue; // растёт или уже выросло
        if (Math.abs(i % N - X) - lean > bs || Math.abs((i / N | 0) - Y) - lean > bs || taken.has(i)) continue; const d0 = Math.hypot(i % N - X, (i / N | 0) - Y); // дальше уже найденного не меряем
        let k, d; if (c) { if (c.g >= 1) { k = 'reap'; d = d0 - lean; } else if (c.g < 0) { if (!MODS.garden.sow(i, c.k) || c.no > G.t) continue; k = 'sow'; d = d0 + (CROPS[c.k].rush ? 0 : 3); } else continue; }
        else if (t.o) { if (sd < 1 || own(i)) continue; k = 'plant'; d = d0 + 6; } else if (t.g < 1 && (occ[i] || t.pl) && !(t.care > G.t) && !own(i)) { k = 'tend'; d = d0 + 14; } else continue;
        if (d < bs) { bs = d; b = { k, i }; }
      }
      if (b && (b.k === 'sow' || b.k === 'reap' || (b.k === 'plant' && !urgent))) return b;
      const w = MODS.wild && MODS.wild.near(e, taken, urgent); if (w) return w;
      return urgent ? null : b;
}
/* ---------- Чары: один голос, без Круга песен ---------- */
const treeAt = j => j.i != null && (G.tree[j.i] || G.crop[j.i]) ? { x: j.i % N + .5, y: (j.i / N | 0) + .5 } : null;
/* враг, ближайший к месту касания, до 6 клеток; бегущий только если других рядом нет */
const foeBy = j => { let b = null, d = 1e9; for (const f of G.foes) { const l = Math.hypot(f.x - j.x, f.y - j.y), v = l + (f.flee ? 9 : 0); if (l < 6 && v < d) { d = v; b = f; } } return b; };
const SPELL = {
  grow:  { n: 'Рост', mana: 10, d: 'Песня торопит ростки.\nГрядки 3 на 3 и саженец: рост от +28%.', aim: 'дерево или грядку', at: treeAt, ok: j => { const t = G.tree[j.i], c = G.crop[j.i]; return t && !t.o && t.g < 1 || c && c.g >= 0 && c.g < 1 ? '' : 'Здесь нечему расти'; }, f: (e, j, l) => { const v = .2 + .08 * l; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const x = j.i % N + a, y = (j.i / N | 0) + b; if (!inb(x, y)) continue; const c = G.crop[ix(x, y)], t = G.tree[ix(x, y)]; if (c && c.g >= 0) c.g = Math.min(1, c.g + v); if (t && !t.o && !a && !b) t.g = Math.min(2.5, t.g + v); } } },
  moon:  { n: 'Исцеление', mana: 12, d: 'Лунная песня закрывает раны.\nЗдоровье: от +37.\nРаненого поднимает на ноги.', aim: 'эльфа или ручного зверя', at: j => byId(G.elves, j.id) || byId(G.animals, j.id), ok: j => { const q = byId(G.elves, j.id) || byId(G.animals, j.id); return !q ? 'Лечить некого' : q.hp >= (q.sk ? 100 : ANIMAL[q.k].hp * (G.lv.beast > 2 ? 1.5 : 1)) && !q.down ? 'Здоровье и так полное' : ''; }, f: (e, j, l) => { const q = byId(G.elves, j.id) || byId(G.animals, j.id), up = q.down; q.hp = Math.min(q.sk ? 100 : ANIMAL[q.k].hp * (G.lv.beast > 2 ? 1.5 : 1), q.hp + (25 + 12 * l) * MODS.kids.heal(e)); if (up) { q.down = 0; if (q !== e) saved(q, e); say(`${e.n} песней луны ${gv(e, 'поднял', 'подняла')} раненого: ${q.n}.`, 'good', q.x, q.y); } } },
  thorn: { n: 'Оковы', mana: 12, d: 'Корни хватают врагов за ноги.\nКруг: 3 клетки.\nДержит: от 6 секунд.\nПовтор: держит на 40% меньше.\nТролля и Пилоход: вдвое меньше.', aim: 'врага', /* песня идёт за выбранным врагом: пока певец дойдёт, тот уже в другом месте */ at: j => { const f = j.f && byId(G.foes, j.f) || foeBy(j); if (!f) return null; j.f = f.id; j.x = f.x; j.y = f.y; return { x: f.x, y: f.y }; }, ok: j => G.duel && G.duel.on ? 'Идёт поединок, чары молчат' : !G.foes.length ? 'Врагов нет' : foeBy(j) ? '' : 'Здесь нет врага', f: (e, j, l) => { for (const f of G.foes.slice()) if (Math.hypot(f.x - j.x, f.y - j.y) < 3.2) { bind(f, 4 + 2 * l); hurtFoe(f, 3 * l); } } },
  beast: { n: 'Зов зверя', mana: 8, d: 'Дикий зверь подходит ближе.\nПриручение: сразу 50%.', aim: 'дикого зверя', at: j => byId(G.animals, j.id), ok: j => { const a = byId(G.animals, j.id); return a ? tameOk(a) : 'Зверя нет'; }, f: (e, j) => { const a = byId(G.animals, j.id); a.p = Math.max(a.p || 0, .5); a.want = 1; } },
  blood: { n: 'Своя кровь', mana: 0, self: 1, d: 'Эльф платит собой.\nЗдоровье: −25.\nМана: +15.\nСкверна: +2.', at: () => ({ x: N / 2, y: N / 2 }), ok: () => G.mana >= manaCap() - 1 ? 'Запас маны полон' : '', f: e => { e.hp -= 25; addMana(15); G.taint = Math.min(100, G.taint + 2); FX.push({ k: 'blood', x: e.x, y: e.y }); } }
};
/* песню знает тот, кто принёс её с собой, или учёный эльф рощи, где она известна */
const knows = (e, b) => { if (e.gift === 'quiet') return 0; if (SPELL[b] && SPELL[b].b) { if (SPELL[b].lvl && G.lv[SPELL[b].b] < SPELL[b].lvl) return 0; b = SPELL[b].b; } return Math.max(e.kn && e.kn[b] || 0, e.sk.study >= 8 ? Math.min(2, G.lv[b]) : 0); };
/* магия ничего не даёт даром: недостающую ману певцы доплачивают телом, но никто не поёт за истощение 40 */
const BODY = 3, BODYCAP = 40;
const lack = need => Math.max(0, need - Math.floor(G.mana));
const choirPay = (need, n) => { const m = lack(need); if (!m) return { m: 0, v: 0, l: [] }; const l = G.elves.filter(fit).sort((a, b) => a.mal - b.mal).slice(0, n), v = m * BODY / Math.max(1, l.length); return l.length < n || l.some(e => e.mal + v > BODYCAP) ? null : { m, v, l }; };
const payBody = (l, v) => { for (const e of l) { e.mal += v; FX.push({ k: 'txt', x: e.x, y: e.y - .8, t: '+' + Math.round(v) + ' истощения', c: '#ff9d8f' }); } };
const castNo = (e, b) => b === 'blood' && MODS.years.no('hands') ? MODS.years.no('hands') : !knows(e, b) ? `${e.n} не знает этой песни` : e.mal + lack(SPELL[b].mana) * BODY > BODYCAP ? !lack(SPELL[b].mana) ? `Истощение: ${Math.round(e.mal)}. Выше ${BODYCAP} чары не поют` : `Нужно маны: ${SPELL[b].mana}, есть ${G.mana | 0}. Телом столько не заплатить` : e.spell && e.spell[b] > G.t ? `Голос отдыхает ещё ${daysOf(e.spell[b] - G.t)}` : b === 'blood' && e.hp < 50 ? 'Слишком мало здоровья' : SPELL[b].no ? SPELL[b].no() : '';
function cast(e, b, t) { const j = { k: 'cast', b, id: t.id, i: t.i, x: t.x, y: t.y }; return deaf(e) || castNo(e, b) || SPELL[b].ok(j) || give(e, j); }

/* саженец стройки, которому можно спеть «Рост», и лучший певец; null, если некому, нечему или не хватает маны */
function sapOf(b) {
  if (b.st !== 'grow' || b.k === 'room' || G.mana < G.elves.reduce((s, e) => { const j = [e.ord, e.job].find(z => z && z.k === 'cast' && !z.am && SPELL[z.b]); return s + (j ? SPELL[j.b].mana : 0); }, SPELL.grow.mana)) return null; const l = cells(b.k, b.x, b.y).map(([x, y]) => ix(x, y)).filter(i => G.tree[i] && !G.tree[i].o && G.tree[i].g < 1 && !G.elves.some(e => (e.ord && e.ord.k === 'cast' && e.ord.i === i) || (e.job && e.job.k === 'cast' && e.job.i === i))).sort((p, q) => G.tree[q].g - G.tree[p].g); if (!l.length) return null;
  const e = G.elves.filter(q => knows(q, 'grow') && !deaf(q) && !q.ord && !(q.job && ['rescue', 'fight'].includes(q.job.k)) && !castNo(q, 'grow')).sort((p, q) => q.sk.sing - p.sk.sing)[0]; return e ? { e, i: l[0] } : null;
}
/* ---------- Прямые приказы ---------- */
/* приказ важнее важности работ, ночи и страха; прерывают его только крайний голод и усталость, потом эльф возвращается */
const fieldOf = i => { const s = [i], v = new Set(s); while (s.length) { const c = s.pop(); for (const d of [1, -1, N, -N]) if (G.crop[c + d] && !v.has(c + d)) { v.add(c + d); s.push(c + d); } } return [...v]; };
const siteOf = b => G.rit && G.rit.b === b.id ? -1 : b.st === 'sing' || b.up ? b.id : 0;
function plotJob(e, cs) {
  let b = null, bs = 1e9; const taken = new Set(G.elves.filter(q => q !== e && q.job && q.job.i != null).map(q => q.job.i));
  for (const i of cs) {
    if (taken.has(i)) continue; const c = G.crop[i], t = G.tree[i], o = occ[i] && byId(G.blds, occ[i]); let k = '';
    if (c) { if (c.g >= 1) k = 'reap'; else if (c.g < 0 && MODS.garden.sow(i, c.k) && !(c.no > G.t)) k = 'sow'; }
    else if (t ? t.o : o && o.st === 'grow' && o.k !== 'room') { if (G.seeds >= 1) k = 'plant'; } else if (t && t.g < 1 && !(t.care > G.t)) k = 'tend';
    if (!k) continue; const d = Math.hypot(i % N - e.x, (i / N | 0) - e.y); if (d < bs) { bs = d; b = { k, i }; }
  }
  return b;
}
const refuse = e => e.down ? `${e.n} лежит без сил` : e.mal >= 80 ? `${e.n} едва жив${e.f ? 'а' : ''} от голода` : e.idle > G.t || e.mute > G.t ? `${e.n} в обиде и не слушает. Ещё ${daysOf(Math.max(e.idle || 0, e.mute || 0) - G.t)}` : '';
/* кого приказ не догонит, даже если он здоров: озарение и подобное решают модули крючком deaf(e) */
const deaf = e => refuse(e) || hook('deaf', e) || '';
function give(e, o) { e.ord = o; e.job = null; e.zz = 0; e.read = 0; e.th = 0; e.path = []; e.pd = -1; e.pc = 0; return ''; }
/* цель t: { t: 'bld' | 'tile' | 'animal' | 'foe' | 'elf', id, i, x, y }; вернёт причину отказа или '' */
function command(e, t) {
  const no = refuse(e); if (no) return no;
  { const h = hook('command', e, t); if (h) return h === 'ok' ? '' : h; }
  if (t.t === 'eat') return G.food < 2 ? 'Закрома пусты' : give(e, { k: 'eat' }); if (t.t === 'sleep') return e.rest > 95 ? `${e.n} не хочет спать` : give(e, { k: 'sleep' });
  if (t.t === 'elf') { const q = byId(G.elves, t.id); return q && q !== e && q.down ? give(e, { k: 'rescue', id: q.id }) : 'Помогать можно только раненому'; }
  if (t.t === 'foe') return byId(G.foes, t.id) ? give(e, { k: 'attack', id: t.id }) : 'Враг уже ушёл';
  if (t.t === 'animal') { const a = byId(G.animals, t.id), r = a ? tameOk(a) : 'Зверь ушёл'; if (r) return r; a.want = 1; return give(e, { k: 'tame', id: a.id }); }
  if (t.t === 'bld') {
    const b = byId(G.blds, t.id); if (!b) return 'Здания уже нет'; const id = siteOf(b);
    if (id) { const s = sites().find(q => q.id === id), on = G.elves.filter(q => q !== e && q.job && q.job.k === 'sing' && q.job.id === id).length; return on >= s.max ? 'Хор уже полон' : give(e, { k: 'sing', id }); }
    if (b.st === 'grow') { const cs = cells(b.k, b.x, b.y).map(([x, y]) => ix(x, y)); return plotJob(e, cs) ? give(e, { k: 'field', cs, b: b.id }) : G.seeds < 1 ? 'Нет семян' : 'Деревья здесь растут сами, работы пока нет'; }
    if (b.k === 'lib' || b.k === 'desk') return !MODS.study.canAt(b) ? 'Сначала выберите в древе узел до 100 знаний' : give(e, { k: 'study', id: b.id }); if (b.k === 'heart' || b.k === 'store' || b.k === 'cellar' || b.as && b.as.food && !b.as.bed) return command(e, { t: 'eat' }); if (bedsOf(b)) return command(e, { t: 'sleep' });
  }
  if (t.i != null && (G.crop[t.i] || G.tree[t.i] && (G.tree[t.i].o || G.tree[t.i].g < 1))) { const cs = G.crop[t.i] ? fieldOf(t.i) : [t.i]; return plotJob(e, cs) ? give(e, { k: 'field', cs }) : G.crop[t.i] ? 'На этой грядке сейчас нечего делать' : G.seeds < 1 && G.tree[t.i].o ? 'Нет семян' : 'Саженцу уже спели, он растёт'; }
  return pass(t.x | 0, t.y | 0) ? give(e, { k: 'goto', x: t.x, y: t.y }) : 'Туда не пройти';
}
/* собрать хор: лучшие из свободных голосов, пока не наберётся минимум */
const noSing = e => !!G.foes.length && ['rescue', 'duel', 'lurk', 'eplull', 'eplead'].includes((e.ord || e.job || {}).k);
function callChoir(b) {
  const s = sites().find(q => q.id === siteOf(b)); if (!s) return 'Здесь сейчас не поют'; const w = s.id === -1 ? G.rit : b;
  const l = G.elves.filter(e => !deaf(e) && !noSing(e)), mine = e => e.ord && e.ord.k === 'sing' && e.ord.id === s.id; if (l.length < s.need) return `Нужно певцов: ${s.need}. Могут петь: ${l.length}`;
  const war = G.foes.length, tired = e => (e.zz && e.rest < 60 ? 1 : 0); l.sort((p, q) => mine(q) - mine(p) || (war ? p.sk.guard - q.sk.guard : 0) || tired(p) - tired(q) || voice(q) - voice(p)); if (s.id === -1 && !war && MODS.tune.great(G.rit.k, G.rit.r)) { l.splice(0, l.length, ...MODS.tune.tuneUp(l)); for (const e of l.slice(Math.min(s.max, s.need + (l.length > s.need + 2 ? 2 : 0)))) if (mine(e) || e.job && e.job.k === 'sing' && e.job.id === -1) { if (mine(e)) e.ord = null; e.job = null; e.singing = 0; } } for (const e of l.slice(0, Math.min(s.max, s.need + (l.length > s.need + 2 && !war ? 2 : 0)))) if (!(e.job && e.job.k === 'sing' && e.job.id === s.id)) give(e, { k: 'sing', id: s.id }); else e.ord = { k: 'sing', id: s.id }; delete w.hw; return '';
}
/* хор ждал ушедших в поход или в чащу: вернулись, и он собирается сам */
function rejoin(w, s) { if (G.elves.length >= s.need) { if (!G.foes.length && !G.alarm) callChoir(s.id === -1 ? byId(G.blds, G.rit.b) : w); } else if (G.elves.length + G.gone.filter(g => g.u < 1e11 || g.trek).length < s.need) delete w.hw; }
function freeOrd(e) { e.ord = null; e.job = null; e.zz = 0; }
function obey(e) {
  const o = e.ord, end = () => { e.ord = null; return null; };
  if (o.k === 'eat' || o.k === 'sleep') { e.ord = null; return { k: o.k }; }
  if (e.food < 5 && G.food >= 2) return { k: 'eat' }; if (e.rest < 5) return { k: 'sleep' };
  if (o.k === 'sing') {
    const s = sites().find(s => s.id === o.id); if (s && G.elves.length >= s.need) return { k: 'sing', id: o.id };
    if (s) { const w = s.id === -1 ? G.rit : byId(G.blds, s.id), far = G.gone.filter(g => g.u < 1e11 || g.trek); if (w && G.elves.length + far.length >= s.need) { if (!w.hw) say(`Хор ждёт. Нужно певцов: ${s.need}, эльфов в роще: ${G.elves.length}. Соберётся сам, когда вернутся: ${far.map(g => g.e.n).join(', ')}.`, '', s.c.x, s.c.y); w.hw = 1; } else say(`Хор распущен. Нужно певцов: ${s.need}, эльфов в роще: ${G.elves.length}.`, 'warn', s.c.x, s.c.y); for (const q of G.elves) if (q !== e && q.ord && q.ord.k === 'sing' && q.ord.id === s.id) { q.ord = null; if (q.job && q.job.k === 'sing') q.job = null; } } return end(); // голосов уже не собрать
  }
  if (o.k === 'field') { const b = o.b && byId(G.blds, o.b); if (b && b.st === 'sing') { e.ord = { k: 'sing', id: b.id }; return obey(e); } return plotJob(e, o.cs) || end(); }
  if (o.k === 'study') return byId(G.blds, o.id) ? { k: 'study', id: o.id } : end();
  if (o.k === 'tame') { const a = byId(G.animals, o.id); return a && a.want === 1 ? { k: 'tame', id: o.id } : end(); }
  if (o.k === 'rescue') { const q = byId(G.elves, o.id); return q && q.down ? { k: 'rescue', id: o.id, w: 0 } : end(); }
  if (o.k === 'attack') return byId(G.foes, o.id) ? { k: 'attack', id: o.id } : end();
  { const h = hook('obey', e, o); if (h) return h; }
  if (o.k === 'cast') { e.ord = null; return { ...o }; }
  if (o.k === 'goto') { e.ord = null; return { k: 'goto', x: o.x, y: o.y, t: 12 }; }
  return end();
}
/* приказ работать ждёт конца набега: в бою такое дело всё равно не делают, и эльф стоял бы столбом. PARK ждёт всегда, WORKO только в «Тревогу» и «Укрыться»: они зовут всех */
const PARK = new Set(['shop', 'pray', 'room', 'deco', 'pave', 'look', 'art', 'melt', 'loot', 'tent']), WORKO = new Set(['field', 'study', 'tame', 'craft', 'hunt', 'gather', 'nettle', 'butcher', 'unpack', 'cage', 'cwill', 'ccare', 'cfort', 'csew', 'cmine', 'dwall']);
const parked = e => !!e.ord && G.foes.length > 0 && (PARK.has(e.ord.k) || G.alarm > 0 && WORKO.has(e.ord.k));
/* дозор: 3 идёт навстречу врагу, 1 и 2 защищают себя и соседа, 0 убегает. G.alarm: 1 «Тревога» зовёт всех, 2 «Укрыться» уводит к Сердцу всех, кроме тройки */
const called = e => G.alarm === 1 || e.pr.guard === 3 || !G.alarm && !!G.rally && e.pr.guard > 0;
const menace = e => { const r = 7; const D = G.foes.map(f => mayHit(f) ? hyp(e, f) : 1e9); let b = null, bd = r; for (let i = 0; i < D.length; i++) if (D[i] < bd) { bd = D[i]; b = G.foes[i]; } if (b || G.alarm === 2) return b; bd = 1e9; for (const q of G.elves) if (q !== e && Math.abs(q.x - e.x) < 10 && hyp(q, e) < 10) for (let i = 0; i < D.length; i++) if (D[i] < bd && Math.abs(q.x - G.foes[i].x) < 5 && hyp(q, G.foes[i]) < 5) { bd = D[i]; b = G.foes[i]; } return b; };
const busyWar = q => G.foes.length && (called(q) || G.alarm === 2); // не считать певцом того, кто уйдёт в бой или в укрытие
/* дела выбирают по плоской карте: с помоста до грядки под ним рукой подать */
/* перед хором поесть: голодный уйдёт с середины песни, и остальные будут ждать */
const biteF = (e, v) => !e.ord && e.food < v && !G.foes.length && G.food >= G.elves.length * 4;
function choose(e) { if (e.y < N) { const j = choose0(e); return j && j.k === 'sing' && biteF(e, 44) ? { k: 'eat' } : j; } const y = e.y; e.y = flatY(y); try { const j = choose0(e); return j && j.k === 'sing' && biteF(e, 44) ? { k: 'eat' } : j; } finally { e.y = y; } }
function choose0(e) {
  if (e.ord && !parked(e)) { if (refuse(e)) e.ord = null; else { const j = obey(e); if (j) return j; } }
  const near = (arr, f) => { let b = null, bd = 1e9; for (const q of arr) { if (f && !f(q)) continue; const d = hyp(e, q); if (d < bd) { bd = d; b = q; } } return b; };
  const dn = near(G.elves, q => q.down && !(e.hp <= 30 && hot(q)) && !G.elves.some(z => z !== e && z.job && z.job.k === 'rescue' && z.job.id === q.id)); if (dn && !(e.pr.guard === 3 && G.foes.length && e.hp > 30 && foeFor(e))) return { k: 'rescue', id: dn.id, w: 0 };
  if (e.mal >= 80) { if (e.food < 32 && G.food >= 2) return { k: 'eat' }; return e.rest > 30 && e.pr.garden > 0 && gardenJob(e, new Set(G.elves.filter(q => q !== e && q.job && q.job.i != null).map(q => q.job.i)), 1) || { k: 'lie', t: 6 }; }
  if (e.food < 32 && G.food >= 2) return { k: 'eat' };
  if (G.alarm === 2) return { k: 'hide' };
  if (e.hp < 35 && G.foes.some(f => !f.flee)) return { k: 'hide' }; // раненый не идёт работать, пока враг в роще
  if (e.rest < 18 || (night() && e.rest < 68 && !G.foes.length)) return { k: 'sleep' };
  if (e.hp < 55 && G.foes.every(f => f.flee)) return { k: 'mend' };
  if (e.idle > G.t) return { k: 'wander', t: 4 };
  const ps = e.mute > G.t ? 0 : e.pr.sing;
  const taken = new Set(G.elves.filter(q => q !== e && q.job && q.job.i != null).map(q => q.job.i));
  let fi = -1, fd = 18; for (const i of G.fire || []) if (!taken.has(i)) { const d = Math.hypot(i % N - e.x, (i / N | 0) - e.y); if (d < fd) { fd = d; fi = i; } } if (fi >= 0) return { k: 'douse', i: fi, w: 0 };
  { const j = MODS.cart && MODS.cart.job(e); if (j) return j; }
  // повар сначала готовит: это недолго, а еды уходит заметно меньше
  { const j = MODS.ring.job(e); if (j) return j; }
  if (e.pr.cook > 2 && !G.foes.length) { const j = MODS.shop.cook(e); if (j) return j; }
  // пение на 3 важнее сада, пока еды хотя бы на полмесяца
  const songs = ps > 0 ? sites() : [], first = ps === 3 && e.pr.garden < 3 && songs.length && G.food > G.elves.length * 5;
  if (G.harv && e.pr.garden > 0 && !first) { const b = gardenJob(e, taken, 1); if (b) return b; }
  // сбор хора: начатую песню добирают до полного состава, даже если есть другие дела
  if (ps > 0) for (const s of songs) {
    const on = G.elves.filter(q => q.job && q.job.k === 'sing' && q.job.id === s.id).length;
    if (on < s.need && (first || on > 0 || (ps > 1 && !(e.pr.garden > ps))) && G.elves.filter(q => fit(q) && q.pr.sing > 0 && !busyWar(q)).length >= s.need) return { k: 'sing', id: s.id };
  }
  // винодел у давильни: виноград долго не ждёт
  { const j = MODS.winery.urge(e); if (j) return j; }
  // своя книга или чтение: недолго, поэтому раньше обычной работы
  { const j = MODS.books.urge(e); if (j) return j; }
  { const j = MODS.shop.urge(e); if (j) return j; }
  // назначенный к Древу знаний: добирает начатый хор, остальное время изучает
  { const j = !G.foes.length && MODS.craft && MODS.craft.smith(e); if (j) return j; }
  { const j = !G.foes.length && MODS.study && MODS.study.job(e); if (j) { if (ps > 0) for (const s of songs) { const on = G.elves.filter(q => q.job && q.job.k === 'sing' && q.job.id === s.id).length; if (on > 0 && on < s.need) return { k: 'sing', id: s.id }; } return j; } }
  if (e.pr.beast > 0) for (const a of G.animals) if (a.want === 1) { const on = G.elves.filter(q => q.job && q.job.k === 'tame' && q.job.id === a.id).length, nd = ANIMAL[a.k].choir; if (on > 0 && on < nd) return { k: 'tame', id: a.id }; }
  for (const lvl of [3, 2, 1]) for (const w in WORK) {
    if ((w === 'sing' ? ps : e.pr[w]) !== lvl) continue;
    if (w === 'sing') for (const s of sites()) {
      const on = G.elves.filter(q => q.job && q.job.k === 'sing' && q.job.id === s.id).length;
      if (on >= (e.pr.sing > 2 || s.any ? s.max : s.need)) continue;
      if (on < s.need) { const can = G.elves.filter(q => fit(q) && q.pr.sing > 0 && !busyWar(q)).length; if (can < s.need) { FX.push({ k: 'few', id: s.id }); continue; } }
      return { k: 'sing', id: s.id };
    }
    if (w === 'garden') { const b = gardenJob(e, taken); if (b) return b; }
    if (w === 'beast') for (const a of G.animals) if (a.want === 1) { const on = G.elves.filter(q => q.job && q.job.k === 'tame' && q.job.id === a.id).length, nd = ANIMAL[a.k].choir; if (on >= nd + 1) continue; if (on < nd && G.elves.filter(q => fit(q) && q.pr.beast > 0).length < nd) continue; return { k: 'tame', id: a.id }; }
    if (w === 'guard') { const a = near(G.animals, q => q.want === 2 && !G.elves.some(z => z !== e && z.job && z.job.k === 'hunt' && z.job.id === q.id)); if (a) return { k: 'hunt', id: a.id }; }
    if (w === 'study') { const b = near(MODS.study ? MODS.study.labs() : done('lib'), q => MODS.study ? MODS.study.room(q, e) : G.elves.filter(z => z.job && z.job.k === 'study' && z.job.id === q.id).length < 1 + 3 * (q.tier || 1)); if (b) return { k: 'study', id: b.id }; }
    { const j = hook('work', e, w, taken, lvl); if (j) return j; }
  }
  { const v = MODS.trail.visit(e); if (v) return v; }
  // досуг: поговорить, посмотреть на цветы, посидеть у древа памяти
  if (!G.foes.length && !night()) {
    { const j = hook('idle', e); if (j) return j; }
    const r = rnd(); if (r < .3 && !(e.talk > G.t)) { const q = near(G.elves, z => z !== e && !z.down && z.job && (z.job.k === 'wander' || z.job.k === 'gaze') && hyp(z, e) < 12); if (q) return { k: 'chat', id: q.id, t: 5 }; }
    if (r < .45) { const i = G.tree.findIndex(t => t && t.mem && opinDead(e, t.mem)); if (i >= 0) return { k: 'gaze', x: i % N + .5, y: (i / N | 0) + 1.3, t: 7, m: 1 }; }
    if (r < .7) { const a = ri(628) / 100, d = 4 + ri(6), x = N / 2 + Math.cos(a) * d, y = N / 2 + Math.sin(a) * d; if (pass(x | 0, y | 0)) return { k: 'gaze', x, y, t: 6 }; }
  }
  return { k: 'wander', t: 3 + rnd() * 4 };
}
const opinDead = (e, n) => e.tt.some(t => t.t.endsWith(n));
/* дозорных на 3 мало против толпы: ждут её у рощи, под прикрытием башни и соседей, а не бегут одни на опушку */
function foeFor(e) { let b = null, bd = 1e9; const hidn = G.alarm === 2, alone = !G.rally && G.alarm !== 1 && (hidn || G.foes.filter(f => !f.flee).length > 2 * G.elves.filter(q => q.pr.guard === 3 && !q.down && q.hp > 30).length); for (const f of G.foes) { if (!mayHit(f)) continue; if (alone && Math.hypot(f.x - N / 2, f.y - N / 2) > (hidn ? 12 : 22) && !G.elves.some(q => q !== e && q.pr.guard < 3 && !q.down && hyp(q, f) < 9)) continue; if (G.rally && Math.hypot(f.x - G.rally.x, f.y - G.rally.y) > 11) continue; const d = hyp(e, f); if (d < bd) { bd = d; b = f; } } return b; }
/* где жить: сначала с парой, потом с тем, кто приятен, и подальше от врага */
const room = b => b ? bedsOf(b) - G.elves.filter(q => q.home === b.id).length : 0;
function homeFor(e) { const o = MODS.homes.mine(e) || MODS.bed.pin(e); if (o) return o; let b = 0, bv = -1e9; const m = mateOf(e); for (const q of G.blds) if (room(q) > 0 && MODS.crown.ok(q) && !MODS.homes.shut(q, e)) { const l = G.elves.filter(z => z !== e && z.home === q.id); let v = l.reduce((s, z) => s + opin(e, z) + opin(z, e), 0) / 10; if (m && !e.apart && l.includes(m)) v += 100; if (q.nd === 2) v -= 50; if (v > bv) { bv = v; b = q.id; } } return b; }
/* рядом с раненым стоит враг: сначала бой, потом песня */
const hot = q => !!q && G.foes.some(f => !f.flee && hyp(f, q) < 5);
const lying = () => { const E = G.elves; for (let i = 0; i < E.length; i++) if (E[i].down) return true; return false; };
function updElf(e, dt) {
  const ct = dt / PACE; e.pc -= dt; e.cd -= dt * (G.foes.length ? MODS.tune.war(e) : 1); e.singing = 0;
  if (e.down) { e.mv = 0; if (G.wake) return; if (G.elves.some(q => q.job && q.job.k === 'rescue' && q.job.id === e.id && q.job.p > 0)) return; if (G.elves.some(q => !q.down)) { if (heldOn() || MODS.ring.dew()) return; { const hold = G.mana >= 1 ? .5 : 1; if (hold < 1) G.mana -= dt * .5; e.down -= dt * hold * (G.foes.length ? grim() ? .5 : .3 : 1); } if (e.down > 0 && !e.b30 && bleedS(e) <= 30) { e.b30 = 1; if (!helper(e)) say(`${e.n}: осталось 30 секунд, и никто не идёт. Нажмите плашку с именем, потом «Позвать помощь».`, 'alert', e.x, e.y); } if (e.down <= 0) { const q = helper(e); e.late = q ? `${q.n} не ${gv(q, 'успел', 'успела')} помочь` : 'На помощь никто не пришёл'; die(e); delete e.late; G.dz = G.dz && G.dz.u > G.t ? { u: G.dz.u, n: G.dz.n + 1 } : { u: G.t + DAY, n: 1 }; if (heldOn() && G.elves.some(q => q.down)) say('Остальные раненые дождутся помощи, больше сегодня никто не умрёт.', 'warn'); } } else if (!G.foes.length && G.elves.length === 1) { e.lay = (e.lay || 0) + dt; if (e.lay > 6) { e.lay = 0; die(e); } } return; }
  e.food = Math.max(0, e.food - ct * 90 / DAY * tf(e, 'food')); if (e.food <= 0) e.ra = 0; e.mal = Math.max(0, (e.mal || 0) + ct / DAY * wasteRate(e.ra)); if (e.mal >= 100) { die(e, 1); return; } if (!e.job || e.job.k !== 'sleep') e.rest = Math.max(0, e.rest - ct * 75 * tf(e, 'rest') / DAY);
  if (e.hp < 100) e.hp = Math.min(100, e.hp + dt * .25 * MODS.rune.heal(e) * (MODS.ring.dew() ? 2 : 1));
  { const h = e.mal > 75 ? 2 : e.mal > 40 ? 1 : e.mal < 25 ? 0 : Math.min(e.hs || 0, 1); if (h > (e.hs || 0)) { const w1 = h > 1 || !(G.hsT > G.t); if (h < 2 && w1) G.hsT = G.t + DAY; (w1 ? say : keep)(h > 1 ? `${e.n} при смерти от голода. ${G.rat < 1 && G.food > 10 * G.elves.length ? 'Верните полную порцию в меню «Сад», «Запасы».' : 'Нужна еда.'}` : `${e.n} слабеет от голода.${G.rat < 1 && G.food > 10 * G.elves.length ? ' Порции урезаны, а еда есть.' : ''}`, h > 1 ? 'alert' : 'bad', e.x, e.y); } e.hs = h; }
  e.mc = (e.mc || 0) - dt; if (e.mc <= 0) { e.mc = 2; if (!e.home || !byId(G.blds, e.home) || room(byId(G.blds, e.home)) < 0) { e.home = homeFor(e); } else { const m = mateOf(e); if (m && !e.apart && m.home !== e.home && m.home && room(byId(G.blds, m.home)) > 0 && !MODS.homes.mine(e) && !MODS.bed.pin(e) && !MODS.homes.shut(byId(G.blds, m.home), e)) e.home = m.home; } const tg = Math.max(0, Math.min(100, 50 + moodOf(e).reduce((s, q) => s + q[1], 0))); e.mood += (tg - e.mood) * .1; }
  // бой важнее работы
  const sav1 = e.job && e.job.k === 'rescue' && !hot(byId(G.elves, e.job.id)) && !G.foes.some(q => hyp(q, e) < 3.5), ord1 = e.ord && !parked(e), free1 = !ord1 && !sav1 && !(e.job && (e.job.k === 'goto' || e.job.k === 'cast')), go1 = free1 && G.foes.length && called(e), near1 = free1 && !go1 && G.foes.length && e.pr.guard > 0 ? menace(e) : null, fighter = go1 || near1;
  if (G.alarm === 2 && free1 && !go1 && e.job && !['hide', 'rescue', 'flee', 'eat', 'fight'].includes(e.job.k)) { e.job = null; e.zz = 0; }
  if (G.foes.length && fighter && e.hp > 30 && !(e.mal >= 80)) {
    const singingRit = e.job && e.job.k === 'sing' && (e.job.id === -1 || (byId(G.blds, e.job.id) || {}).k === 'world') && e.pr.guard < 3;
    const f = near1 || foeFor(e); if (!singingRit && MODS.crown.hold(e, dt)) { if (!e.job || e.job.k !== 'fight') e.job = { k: 'fight' }; return; } if (!singingRit && (f || G.rally)) { if (!e.job || e.job.k !== 'fight') e.job = { k: 'fight' }; fight(e, f, dt); return; }
  } else if (G.foes.length && !ord1 && !(e.job && (e.job.k === 'flee' || e.job.k === 'goto' || e.job.k === 'cast'))) { const f = G.foes.find(q => hyp(q, e) < 3.2); if (f) e.job = { k: 'flee', t: 5 }; }
  if (e.job && e.job.k === 'fight') e.job = null;
  if (e.job && e.job.k !== 'eat' && e.job.k !== 'sleep' && e.job.k !== 'flee' && e.job.k !== 'lie' && e.job.k !== 'rescue') { const cr = e.job.k === 'sing' || e.job.k === 'tame', o = ord1 || e.job.k === 'cast' || e.job.k === 'goto' /* приказ уже стал делом, голод не должен его молча отменить */; if ((e.food < (o ? 4 : cr ? 10 : 22) && G.food >= 2) || e.rest < (o ? 4 : cr ? 6 : 12)) e.job = null; }
  // рядом умирают: начатое дело бросают, если за раненого ещё никто не взялся. В набег рана тянется вчетверо медленнее, поэтому порог другой: иначе сеяли бы ещё 40 секунд
  if (e.job && !ord1 && lying() && !(e.pr.guard === 3 && G.foes.length && e.hp > 30 && foeFor(e)) && !['rescue', 'flee', 'cast', 'goto'].includes(e.job.k) && G.elves.some(q => q.down && (q.down < 45 || G.foes.length && q.down < 54 && !hot(q)) && !(e.hp <= 30 && hot(q)) && !G.elves.some(z => z.job && z.job.k === 'rescue' && z.job.id === q.id))) { e.job = null; e.zz = 0; }
  if (!e.job) { e.th = (e.th || 0) - dt; if (e.th > 0) { e.mv = 0; return; } e.th = .3; e.job = choose(e); e.jt = 0; e.pd = -1; }
  run(e, e.job, dt); if (e.nop > 1) { e.nop = 0; e.job = e.ord = null; e.zz = 0; e.th = 1.5; }
}
/* один разгром не забирает больше двух-четырёх эльфов: дальше раненые ждут помощи сколько нужно */
const heldOn = () => !!G.dz && G.dz.u > G.t && G.dz.n >= 1 + Math.ceil((G.elves.length + G.dz.n) / 10);
/* после разгрома, когда лежали все, никто не умирает: встают по одному раз в 6 секунд */
function rise(dt) {
  if (!lying()) { G.wake = 0; return; } const l = G.elves.filter(e => e.down); if (!l.length || G.foes.length) { G.wake = 0; return; }
  if (!G.wake) { if (l.length < G.elves.length || l.length < 2) return; G.wake = 1e-6; for (const e of l) e.down = Math.max(e.down, 30); }
  G.wake += dt; if (G.wake < 6) return; const e = l[0], first = l.length === G.elves.length; G.wake = l.length > 1 ? 1e-6 : 0; e.down = 0; e.hp = 30;
  say(`${e.n} ${first ? gv(e, 'поднялся первым', 'поднялась первой') + ' и идёт к остальным' : gv(e, 'поднялся', 'поднялась') + ' на ноги'}.`, 'good', e.x, e.y);
}
/* вещи, магия и обида вместе не больше +15%, черта сверх этого */
const dmgPlus = (e, f) => Math.max(0, tf(e, 'guard') - 1) + Math.min(.15, (G.lv.thorn > 1 ? .1 : 0) + (f && e.gr.some(g => g.w === f.fac) ? .1 : 0) + hsum('dmg', e, f));
const hitDmg = (e, f) => (5 + e.sk.guard * .5) * MODS.tune.green(e) * Math.min(1, tf(e, 'guard')) * (1 + dmgPlus(e, f)) * moodF(e) * zeal(e) * hmul('hit', e, f);
function fight(e, f, dt) {
  if (!f) { go(e, G.rally.x + ((e.id * 7) % 5 - 2) * .6, G.rally.y + ((e.id * 3) % 5 - 2) * .6, dt); return; }
  const d = hyp(e, f); if (d > (fog() && !MODS.street.lit(f) ? 4 : 6) + (hasT(e, 'sharp') ? 1.5 : 0)) { go(e, f.x, f.y, dt); return; } e.mv = 0; fire1(e, f);
}
/* враг повержен: счёт стрелка один для удара, разряда, огня и яда */
const kill = (e, f) => { e.kl = (e.kl || 0) + 1; if (G.rnow) G.rnow.k[e.id] = (G.rnow.k[e.id] || 0) + 1; if (MODS.own) MODS.own.slew(e, f); };
/* удар эльфа с земли, со стены и с помоста; руны оружия в runefight.js */
function struck(e, f, dm) {
  if (G.rnow && MODS.tune.war(e) > 1) G.rnow.bs = (G.rnow.bs || 0) + 1;
  if (MODS.war.hush(f)) return; if (MODS.hand) dm *= MODS.hand.first(e, f);
  const Q = MODS.runef, rn = Q.now(e, f), up = e.y >= N && e.y < N * 2 && f.y < N; e.cd = Q.cd(rn); dm *= Q.mul(rn, f); FX.push({ k: 'arrow', x: e.x, y: e.y - .5, X: f.x, Y: f.y - .4 });
  if (!up) for (const q of G.foes) if (q === f || rn !== 'quiet' && !q.loot && !(q.mad > 0) && hyp(q, f) < 5) { q.mad = 6; q.tg = e.id; }
  f.hit = e.id; hurtFoe(f, dm); if (rn) Q.land(e, f, rn, dm); if (up) MODS.crown.shot(e, f); if (f.dead) kill(e, f); learnSk(e, 'guard', 2.5);
}
function fire1(e, f) {
  e.fl = f.x < e.x ? 1 : 0;
  if (e.cd <= 0) struck(e, f, hitDmg(e, f));
}
function shed(e) { const s = [...done('store'), ...G.blds.filter(q => q.as && q.as.food && q.st === 'done' && MODS.haul.at(q) > 1)]; let b = G.blds[0], d = 1e9; for (const q of [G.blds[0], ...s]) { if (!MODS.crown.ok(q)) continue; const c = ctr(q), l = Math.hypot(c.x - e.x, flatY(c.y) - flatY(e.y)) + ((c.y / N | 0) === (e.y / N | 0) ? 0 : 6); if (l < d) { d = l; b = q; } } const c = ctr(b); return b.lv ? { x: c.x, y: c.y - 1.2 } : c; }
const RESCUE = 14; // секунд песни над раненым, целителю вдвое меньше
function run(e, j, dt) {
  const fin = () => { e.job = null; };
  const px = j.i != null ? j.i % N + .5 : 0, py = j.i != null ? (j.i / N | 0) + .9 : 0;
  const act = (w, t) => { j.p = (j.p || 0) + dt * spd(e, w); learnSk(e, w, dt); return j.p >= t; };
  if (hook('run', e, j, dt, { fin, act, px, py })) return;
  switch (j.k) {
    case 'eat': { const c = MODS.room.seatFor(e, j) || (j.at1 ||= shed(e)) /* склад выбирают один раз, иначе у стены эльф мечется между двумя и умирает с голоду */; if (go(e, c.x, c.y + 1.2, dt, .7)) { j.p = (j.p || 0) + dt; if (j.p > 2) { const k = MODS.shop.hot(6.9 * G.rat), n = 6.9 * G.rat, g = takeFood(n / k) * k; e.ra = g / 6.9 > .97 ? 1 : g / 6.9; e.food = Math.min(100, e.food + 62 * Math.max(.4, g / n)); if (j.se) MODS.room.ate(e); MODS.shop.ate(e, n / k, k); fin(); if (!e.ord && !(e.talk > G.t) && !G.foes.length && !G.alarm && e.rest > 25 && e.mal < 40) { const z = G.elves.find(z => z !== e && !z.down && !z.zz && !(z.talk > G.t) && z.job && ['eat', 'chat', 'wander', 'gaze'].includes(z.job.k) && hyp(z, e) < 4); if (z) { e.job = { k: 'chat', id: z.id, t: 4 }; e.pd = -1; } } } } break; }
    case 'sleep': { let h = e.home && byId(G.blds, e.home); if (h && !MODS.crown.ok(h)) h = null; const c = h ? h.k === 'room' ? MODS.room.bedAt(e, h) : ctr(h) : { x: N / 2 + Math.cos(e.id * 2.4) * 2.7, y: N / 2 + 1 + Math.sin(e.id * 2.4) * 2 }; if (go(e, c.x, c.y + (h ? .3 : 0), dt, .5)) { e.zz = h ? 2 : 1; e.rest = Math.min(100, e.rest + dt * (h ? (h.q === 'moan' ? 3 : 4) * (h.k === 'room' ? MODS.room.rest(h) : 1) : 2.6)); e.hp = Math.min(100, e.hp + dt * (h ? .7 : .3)); if (e.rest >= 99 || (e.food < 12 && G.food > 5) || (G.foes.length && e.rest > 30 && G.alarm)) { e.zz = 0; fin(); } } break; }
    case 'mend': { const b = done('bath')[0], c = b ? ctr(b) : ctr(G.blds[0]); if (go(e, c.x + (e.id % 3 - 1) * .7, c.y + 1.3, dt, .5)) { e.hp += dt * (b ? 2.6 : 1.3) * MODS.rune.heal(e); if (e.hp >= 95) fin(); } if (G.foes.some(f => !f.flee)) fin(); break; }
    case 'rescue': { const q = byId(G.elves, j.id); if (!q || !q.down) return fin(); if (go(e, q.x, q.y, dt, .9)) { e.singing = 1; j.p = (j.p || 0) + dt * (e.past === 'heal' ? 2 : 1); if (j.p > RESCUE) { q.down = 0; q.hp = 30; q.wk = G.t + DAY; feel(q, gv(q, 'Еле выбрался с того края', 'Еле выбралась с того края'), -4, 2); saved(q, e); say(`${e.n} ${gv(e, 'поднял', 'подняла')} раненого: ${q.n}.`, 'good', q.x, q.y); fin(); } } break; }
    case 'douse': { const t = G.tree[j.i]; if (!t || !t.f) return fin(); if (go(e, px, py, dt, 1.2)) { j.p = (j.p || 0) + dt; if (j.p > 2.5) { t.f = 0; fin(); } } break; }
    case 'lie': { e.zz = 1; j.t -= dt; if (e.food < 60 && G.food > 2) { const g = takeFood(6.9 * G.rat); e.ra = g / 6.9; e.food = 90; } if (j.t < 0) fin(); break; }
    case 'forage': return fin(); // из старых сохранений: дикое теперь растёт в лесу, см. wild.js
    case 'chat': { const q = byId(G.elves, j.id); if (!q || q.down || q.zz) return fin(); if (hyp(q, e) < 1.6 || go(e, q.x, q.y, dt, 1.3)) { e.mv = 0; e.fl = q.x < e.x ? 1 : 0; if (q.job && (q.job.k === 'wander' || q.job.k === 'gaze')) { q.job = { k: 'gaze', x: q.x, y: q.y, t: 3 }; q.fl = e.x < q.x ? 1 : 0; } j.t -= dt; if (j.t < 0) { e.talk = q.talk = G.t + DAY * .4; const t = typeof STORY !== 'undefined' ? STORY.chat(e, q) : ''; if (t) { G.said = { t, a: G.t }; FX.push({ k: 'talk', x: (e.x + q.x) / 2, y: Math.min(e.y, q.y), t }); if (rnd() < .3) jot(t, e.x, e.y); } fin(); } } else if ((j.w = (j.w || 0) + dt) > 15) fin(); break; }
    case 'gaze': { if (go(e, j.x, j.y, dt, .5)) { j.t -= dt; if (j.t < 0) { if (j.m === 3) MODS.trail.visited(e, byId(G.elves, j.id)); else if (!(e.gz > G.t)) { e.gz = G.t + DAY; feel(e, j.m === 2 ? 'Любовались новым зданием' : j.m ? 'Посидели у древа памяти' : 'Смотрели на цветы', j.m ? 3 : 2, 1); } fin(); } } break; }
    case 'cast': { const S = SPELL[j.b], p = S.at(j); if (!p || j.am && (j.w = (j.w || 0) + dt) > 60) return fin(); if (!S.self && Math.hypot(p.x - e.x, p.y - e.y) > 6) { go(e, p.x, p.y, dt, 5.5); return; } e.mv = 0; e.singing = 1; e.fl = p.x < e.x ? 1 : 0; j.p = (j.p || 0) + dt; if (j.p > 3) { const no = j.am ? MODS.cloth.amuNo(j) : castNo(e, j.b); if (no) say(no, 'warn'); else { if (j.am) MODS.cloth.useA(e, j.am); else { const m = lack(S.mana); G.mana -= S.mana - m; if (m) payBody([e], m * BODY); (e.spell || (e.spell = {}))[j.b] = G.t + DAY; } S.f(e, j, j.am ? 1 : knows(e, j.b), p); MODS.kids.trace(j.b); FX.push({ k: 'bloom', x: p.x, y: p.y, r: 1.5, soft: 1 }); G.st.cast = (G.st.cast || 0) + 1; } fin(); } break; }
    case 'attack': { const f = byId(G.foes, j.id); if (!f) return fin(); fight(e, f, dt); break; }
    case 'goto': { if (go(e, j.x, j.y, dt, .4) || !e.mv) { j.t -= dt; if (j.t < 0) fin(); } break; }
    case 'hide': { const hid = G.alarm === 2 || e.hp < 35 && G.foes.some(f => !f.flee); if (!(e.food < 32 && G.food >= 2)) { const p = MODS.crown.den(e); if (p) { /* внизу можно вздремнуть */ if (go(e, p.x, p.y, dt, .5) && e.rest < 60) e.rest += dt * 2; if (!hid) fin(); break; } } if (e.y >= N && !(e.food < 32 && G.food >= 2)) { e.mv = 0; if (!hid) fin(); break; } const c = ctr(G.blds[0]), a = e.id * 2.4; go(e, c.x + Math.cos(a) * 1.9, c.y + .6 + Math.sin(a) * 1.4, dt, .5); if (!hid || e.food < 32 && G.food >= 2 || G.elves.some(q => q.down && !(e.hp <= 30 && hot(q)) && !G.elves.some(z => z !== e && z.job && z.job.k === 'rescue' && z.job.id === q.id))) fin(); break; }
    case 'flee': { const c = ctr(G.blds[0]); go(e, c.x, c.y + 1.5, dt, .6); j.t -= dt; if (j.t < 0) fin(); break; }
    case 'wander': { if (j.x == null) { const c = N / 2; j.x = c + (rnd() - .5) * 9; j.y = c + (rnd() - .5) * 8; if (!pass(j.x | 0, j.y | 0)) { j.x = c; j.y = c + 2; } } go(e, j.x, j.y, dt); j.t -= dt; if (j.t < 0) fin(); break; }
    case 'sing': {
      const s = sites().find(q => q.id === j.id); if (!s) return fin();
      // еды меньше месяца, а в саду есть дело: хор здания подождёт
      if (j.id !== -1 && G.harv && !e.ord && e.pr.garden > 0 && foodMonths() < 1 && !(e.pr.sing === 3 && e.pr.garden < 3 && G.food > G.elves.length * 5)) { e.hk = (e.hk || 0) - dt; if (e.hk <= 0) { e.hk = 3; if (gardenJob(e, new Set(G.elves.filter(q => q !== e && q.job && q.job.i != null).map(q => q.job.i)), 1)) return fin(); } }
      const all = G.elves.filter(q => q.job && q.job.k === 'sing' && q.job.id === j.id), me = all.indexOf(e), a = me / Math.max(all.length, s.need) * 6.283 + .8;
      const x = s.c.x + Math.cos(a) * s.R, y = s.c.y + .2 + Math.sin(a) * s.R * .85;
      if (s.id < 0 && G.foes.length) { e.mv = 0; j.at = 1; } // в набег ритуал поют там, где стоят
      else j.at = go(e, x, y, dt, .3) || Math.hypot(e.x - s.c.x, e.y - s.c.y) < s.R + .6 && !e.mv ? 1 : 0;
      if (j.at) { e.fl = s.c.x < e.x ? 1 : 0; const n = all.filter(q => q.job.at).length; if (n >= s.need) { learnSk(e, 'sing', dt); j.w = 0; } else if (n < s.need / 2 || !(s.p > 0)) { j.w = (j.w || 0) + dt; if (j.w > 40) fin(); } }
      break; }
    case 'plant': { const t = G.tree[j.i], o = occ[j.i] && byId(G.blds, occ[j.i]); if ((t && !t.o) || (!t && !(o && o.st === 'grow' && o.k !== 'room')) || G.seeds < 1) return fin(); if (go(e, px, py, dt, .6) && act('garden', 2)) { G.seeds--; G.tree[j.i] = { s: t ? t.s : o.sp, g: .03, hp: 1, pl: 1 }; G.st.grown++; FX.push({ k: 'spark', x: px, y: py }); fin(); } break; }
    case 'tend': { const t = G.tree[j.i]; if (!t || t.g >= 1 || t.f) return fin(); if (go(e, px, py, dt, .9)) { e.singing = 1; if (act('garden', 4)) { t.care = G.t + DAY; fin(); } } break; }
    case 'sow': { const c = G.crop[j.i]; if (!c || c.g >= 0) return fin(); const ok = go(e, px, py - .4, dt, .5); if (ok && Math.hypot(e.x - px, e.y - py) > 2) { c.no = G.t + DAY; return fin(); } if (ok && act('garden', CROPS[c.k].w[0])) { c.g = 0; if (!CROPS[c.k].free) { if (G.seeds >= 1 / 9) G.seeds -= 1 / 9; else takeFood(2 / 9); } fin(); } break; }
    case 'reap': { const c = G.crop[j.i]; if (!c || c.g < 1) return fin(); if (go(e, px, py - .4, dt, .5) && act('garden', CROPS[c.k].w[1])) { const B = G.bad && G.bad.on, q = CROPS[c.k], bad = !B ? 1 : B === 'drought' ? MODS.garden.wet(j.i) ? 1 : (G.bad.wet ? 1 - (1 - q.dry) / 3 : MODS.street.wet(j.i) ? 1 - (1 - q.dry) / 2 : q.dry) : q.fr && month() >= 8 && !MODS.garden.warm(j.i) ? q.fr : 1, y = q.y * (G.lv.grow > 2 ? 1.5 : G.lv.grow > 1 ? 1.25 : 1) * (c.e || 1) * bad * MODS.years.crop() * MODS.fall.crop() * MODS.shop.wood(j.i) * MODS.street.crop(j.i) * hmul('cropAt', j.i) * (MODS.calling.pth(e) === 'soil' ? 1.1 : 1) * (.9 + rnd() * .2); MODS.haul.reap(j.i, c.k, y); c.g = -1; c.e = 0; c.rt = Math.round(G.t); if (c.nx) { c.k = c.nx; delete c.nx; delete c.was; } FX.push({ k: 'txt', x: px, y: py - .6, t: '+' + y.toFixed(1), c: '#ffe9a8' }); if (rnd() < .06) G.seeds++; fin(); } break; }
    case 'study': { const b = byId(G.blds, j.id); if (!b || !MODS.study.canAt(b)) return fin(); const c = ctr(b), a = e.id * 1.7; if (go(e, c.x + Math.cos(a) * 1.4, c.y + .9 + Math.abs(Math.sin(a)) * .5, dt, .4)) { e.read = 1; { const v = dt * .4 * spd(e, 'study'); if (MODS.study) MODS.study.gain(v, b); else G.know += v; } learnSk(e, 'study', dt); j.p = (j.p || 0) + dt; if (j.p > 14) fin(); } break; }
    case 'tame': {
      const a = byId(G.animals, j.id); if (!a || a.want !== 1) return fin(); const q = ANIMAL[a.k], all = G.elves.filter(z => z.job && z.job.k === 'tame' && z.job.id === a.id), an = all.indexOf(e) * 2.1 + e.id;
      if (hyp(e, a) < 1.9 || go(e, a.x + Math.cos(an) * 1.1, a.y + Math.sin(an) * .9, dt, .4)) { e.mv = 0; j.at = hyp(e, a) < 2.4 ? 1 : 0; a.hold = 1; if (all.filter(z => z.job.at).length >= q.choir) { e.singing = 1; a.p += dt * spd(e, 'beast') * MODS.fall.tame() / q.work; learnSk(e, 'beast', dt); if (a.p >= 1) { a.tame = 1; each('tamed', a); a.want = 0; a.hp = q.hp; say(`${aName(a)} теперь друг рощи.`, 'good', a.x, a.y); FX.push({ k: 'heart', x: a.x, y: a.y }); } } else { j.w = (j.w || 0) + dt; if (j.w > 30) fin(); } } break; }
    case 'hunt': { const a = byId(G.animals, j.id); if (!a || a.want !== 2) return fin(); if (hyp(e, a) > 5) go(e, a.x, a.y, dt); else { e.mv = 0; if (e.cd <= 0) { e.cd = 1.5; FX.push({ k: 'arrow', x: e.x, y: e.y - .5, X: a.x, Y: a.y - .3 }); a.hp -= 8 + e.sk.guard; if (a.hp <= 0) { G.animals = G.animals.filter(q => q !== a); G.st.hunted++; think('Кровь зверя на наших руках', a.tame ? -16 : -10, 3, 2); say(`Зверь убит. Настроение всех падает на 3 месяца.`, 'bad', a.x, a.y); fin(); } } } break; }
    default: fin();
  }
  if (j.k !== 'sleep' || e.mv) e.zz = 0; if (j.k !== 'study' && j.k !== 'book' || e.mv) e.read = 0;
}
/* сильнейшие голоса до минимума звучат полностью, остальные до предела на 60%. Меньше минимума, но не меньше половины: хор держит ноту. */
const errChance = l => Math.max(.005, Math.min(.25, .02 + .02 * feuds(l) + l.reduce((a, e) => a + (e.sk.sing < 3 ? .015 : 0) + (e.mood < 35 ? .03 : 0), 0) - Math.max(0, ...l.map(e => e.sk.sing - 10)) * .002));
function choirs(dt) {
  for (const s of sites()) {
    const l = G.elves.filter(e => e.job && e.job.k === 'sing' && e.job.id === s.id && e.job.at && !e.down), b = s.id < 0 ? null : byId(G.blds, s.id); { const w = b || G.rit; if (w && w.hw) rejoin(w, s); }
    if (l.length >= s.need) {
      const v = l.map(voice).sort((p, q) => q - p).reduce((a, x, i) => a + (i < s.need ? x : i < s.max ? x * .6 : 0), 0) * (night() && G.lv.moon > 2 ? 1.6 : 1) * (quirk('echo') ? 1.05 : 1) * (b && b.x != null && done('ring').some(q => q !== b && Math.hypot(q.x - b.x, q.y - b.y) <= 8) ? 1.1 : 1) * Math.max(duet(l), MODS.tune.duo(l));
      for (const e of l) e.singing = 1; if (b) { b.hush = 0; b.hold = 0; }
      addSong(s.id, v * dt * (b ? MODS.tune.song(b) : 1));
      if (b && b.st === 'sing' && b.k !== 'hedge') { b.sh = (b.sh || 0) + dt; if (b.sh > UNIT) { b.sh = 0; if (rnd() < errChance(l)) slip(b, l); } }
    } else if (b && b.p > 0 && b.st === 'sing') {
      if (l.length >= s.need / 2 && l.length) { for (const e of l) e.singing = 1; b.hold = 1; b.hush = 0; addSong(s.id, l.map(voice).reduce((a, x) => a + x, 0) * (l.length / s.need) ** 2 * dt * (b ? MODS.tune.song(b) : season() === 3 ? .7 : 1)); } // неполный хор слабеет по доле в квадрате: половина голосов ещё вчетверо тише
      else if (!night() && !(l.length && G.elves.some(e => e.ord && e.ord.k === 'sing' && e.ord.id === b.id))) { b.hold = 0; b.hush = (b.hush || 0) + dt; const d = DAY / MONTH_DAYS, g = stageOf(b.p), lo = g ? STAGES[g - 1][0] : 0; if (b.hush > 3 * d) b.p = Math.max(lo + 1e-4, b.p - dt / d * (g === 2 ? .04 : .02) * (STAGES[g][0] - lo)); if (g === 2 && b.hush > 14 * d && !b.q) { b.q = pick(Object.keys(QUIRK)); say(`${bInfo(b).n}: песню бросили на срастании. У здания будет причуда.`, 'bad', s.c.x, s.c.y); } }
    }
  }
}
function slip(b, l) {
  const g = stageOf(b.p), lo = g ? STAGES[g - 1][0] : 0, r = rnd(), c = ctr(b), w = l.slice().sort((p, q) => p.sk.sing + p.mood / 20 - q.sk.sing - q.mood / 20)[0];
  if (r < .6) { b.p = Math.max(lo + 1e-4, b.p - 2 * l.reduce((a, e) => a + voice(e), 0) / workOf(b)); say(`Хор сбился: ${w.n} не ${gv(w, 'попал', 'попала')} в ноту. Песня откатилась на два дня.`, '', c.x, c.y); }
  else if (r < .9) { if (!b.q) { b.q = pick(Object.keys(QUIRK)); say(`${bInfo(b).n}: хор сбился. У здания будет причуда.`, '', c.x, c.y); } }
  else { b.p = lo + (b.p - lo) / 2; say(`Песня сорвалась на стадии «${STAGES[g][1]}». Половина стадии потеряна.`, 'bad', c.x, c.y); }
}
function addSong(id, v) {
  if (G.lv.grow > 2) v *= 1.3;
  if (id === -1) { const r = G.rit; if (!r || G.duel && G.duel.on) return; r.p += v / RITUAL[r.k].work[r.r]; if (r.p >= 1) { const l = G.elves.filter(e => e.singing && e.job && e.job.k === 'sing' && e.job.id === -1); MODS.tune.clean(r, l); MODS.tune.sung(l); G.rit = null; r.by = l.slice().sort((p, q) => q.sk.sing - p.sk.sing)[0]; perform(r); } return; }
  const b = byId(G.blds, id); if (b && b.up) { b.up += v / (BUILD[b.k].work * UNIT * (b.rn ? .4 : (b.tier || 1) * 1.3)); if (b.up >= 1.001) { b.up = 0; if (b.rn) { b.rn = 0; const c = ctr(b), l = G.elves.filter(e => e.job && e.job.k === 'sing' && e.job.id === b.id); b.rc = (b.rc || 0) + 1; if (b.rc < 4) b.mh = Math.round((b.mh || BUILD[b.k].hp) * 1.2); b.hp = b.mh || BUILD[b.k].hp; b.yr = year(); b.by = l.slice(0, 5).map(e => e.n); b.bi = l.map(e => e.id); MODS.tune.sung(l); think('Песню дома обновили', 2, 6); say(`${BUILD[b.k].n}: песню обновили. Здание исцелено${b.rc < 4 ? ', прочность +20%' : ''}.`, 'good', c.x, c.y); FX.push({ k: 'bloom', x: c.x, y: c.y - 1, r: 3 }); return; } b.tier = (b.tier || 1) + 1; b.mh = (b.mh || BUILD[b.k].hp) * 1.3; b.hp = b.mh; const c = ctr(b); say(`${BUILD[b.k].n}: вырос ярус ${b.tier}.`, 'good', c.x, c.y); FX.push({ k: 'bloom', x: c.x, y: c.y - 2, r: 3 }); } return; } if (!b || b.st !== 'sing') return; if (b.sp === 'birch') v *= 1.25;
  if (b.k === 'world' && !b.sg) { b.sg = 1; G.siege = 1; say('Песню Мирового древа услышали враги. На рощу идёт Железный поход!', 'bad'); raid(1); }
  { const g = stageOf(b.p); b.p += v / (workOf(b) * UNIT); if (stageOf(b.p) > g && b.p < 1 && choirOf(b) > 4) jot(`${bInfo(b).n}: стадия «${STAGES[g + 1][1]}».`, ctr(b).x, ctr(b).y); }
  if (b.p >= 1) {
    b.st = 'done'; b.p = 1; b.hp = b.mh = BUILD[b.k].hp * (b.sp === 'oak' ? 1.5 : b.sp === 'birch' ? .8 : 1); if (b.k !== 'room') for (const [x, y] of cells(b.k, b.x, b.y)) { G.tree[ix(x, y)] = null; book().sung++; } G.st.sung++; const c = ctr(b); FX.push({ k: 'bloom', x: c.x, y: c.y, r: maskOf(b).length }); if (b.k === 'room') MODS.room.sung(b);
    if (b.k !== 'hedge') { const cho = G.elves.filter(e => e.job && e.job.k === 'sing' && e.job.id === b.id); for (const e of cho) e.sg = (e.sg || 0) + 1; MODS.tune.sung(cho); MODS.trail.built(b, cho); if (!G.foes.length) for (const e of cho) if (!e.ord && e.food > 25) { e.job = { k: 'gaze', x: e.x, y: e.y, t: 4, m: 2 }; e.pd = -1; } say(`Песня допета: ${bInfo(b).n}.${b.q ? ' Причуда: ' + quirkT(b) + '.' : ''}`, 'good', c.x, c.y); think('Новое здание', 4, 1); if (b.k === 'lib' && done('lib').length === 1) say('Древо знаний готово. Коснитесь его, выберите исследование и назначьте эльфа.', 'good', c.x, c.y); }
    if (typeof WORLD !== 'undefined' && b.k !== 'hedge' && choirOf(b) > 4) WORLD.note(`Песня допета: ${bInfo(b).n}.`, b.k === 'world' ? 5 : 3); if (b.k === 'hall') G.fame += 10; if (b.k === 'world') { G.fame += 40; G.won = 1; FX.push({ k: 'win' }); }
  }
}
/* строка в книгу ушедших: кто, от чего и что успел */
const grave = (e, c) => { const w = mainSk(e); return { n: e.n, d: day(), c, by: c === 'war' ? e.by || '' : '', ...(e.late ? { late: e.late } : {}), a: e.age, f: e.f, k: e.kl || 0, s: e.sg || 0, w, wv: e.sk[w] | 0, ...(e.ln && e.ln.length ? { ln: e.ln.slice().sort((a, b) => b.w - a.w || b.y - a.y).slice(0, 4).sort((a, b) => a.y - b.y).map(q => [q.y, q.t]) } : {}) }; };
function die(e, hung, c) {
  if (e.y >= N) { e.y = flatY(e.y); e.path = []; e.pd = -1; }
  if (G.elves.length === 1) { const i = G.tree.findIndex(t => t && t.anc); if (i >= 0) { const n = G.tree[i].anc; G.tree[i] = null; e.down = 0; e.hp = 40; e.mal = Math.min(e.mal, 40); if (hung) addFood('wild', 20); say(`Древо «${n}» засохло и спасло последнего эльфа. ${e.n} встаёт.`, 'bad', i % N, i / N | 0); return; } }
  if (hung) for (const q of G.elves) q.mal = Math.min(q.mal, 78);
  let at = -1, ad = 1e9; for (let i = 0; i < N * N; i++) { const d = Math.hypot(i % N + .5 - e.x, (i / N | 0) + .5 - e.y); if (d < ad && bare(i)) { ad = d; at = i; } } const i0 = ix(e.x | 0, e.y | 0); if (bare(i0)) at = i0;
  say(`${hung ? `${e.n} ${gv(e, 'умер', 'умерла')} от голода` : `${e.n} ${gv(e, 'погиб', 'погибла')}${c === 'trek' ? ' в походе' : e.by && FOE[e.by] ? ` от ран. Враг: ${FOE[e.by].n.toLowerCase()}` : ' от ран'}`}.${e.late ? ` ${e.late}.` : ''}${e.sg || e.kl ? ` ${gv(e, 'Успел', 'Успела')}: ${[e.sg ? `вырастить домов ${e.sg}` : '', e.kl ? `одолеть врагов ${e.kl}` : ''].filter(Boolean).join(', ')}.` : ''}${at < 0 ? '' : ` ${at === i0 ? 'На этом месте' : 'Рядом'} вырастет Древо памяти.`}`, 'alert', e.x, e.y);
  each('dead', e, c);
  if (typeof WORLD !== 'undefined') WORLD.note(`${e.n} ${gv(e, 'погиб', 'погибла')}. Роща помнит.`, 4);
  mourn(e, 1); G.lostT = Math.max(G.lostT, G.t); G.elves = G.elves.filter(q => q !== e); G.lost.push(grave(e, c || (hung ? 'hunger' : 'war')));
  if (at >= 0) G.tree[at] = { s: 'apple', g: .3, hp: 1, mem: e.n };
  if (!G.elves.length && !G.gone.length) { G.over = 1; FX.push({ k: 'over', t: 'В роще не осталось ни одного эльфа.' + MODS.kids.last() }); }
}
/* голод в роще: истощена треть эльфов. Чудовище не приходит, песни вечером сами не собирают */
const starving = () => G.elves.filter(e => e.mal > 30).length * 3 > G.elves.length;
/* «Укрыться» без норы: ветви Сердца прикрывают тех, кто добежал */
const heartSafe = e => G.alarm === 2 && e.y < N && e.pr.guard < 3 && Math.hypot(e.x - (G.blds[0].x + 1.5), e.y - (G.blds[0].y + 1.5)) < 6;
function hurtElf(e, d, by) { if (e.down) return; d = Math.max(d * .5, d * (1 - hsum('share', e)) - hsum('armor', e)); if (heartSafe(e)) d *= .5; G.st.hurt = Math.round((G.st.hurt || 0) + d); e.hp -= d; FX.push({ k: 'hit', x: e.x, y: e.y }); if (e.hp <= 0 && hook('spare', e)) return; if (e.hp <= 0) { e.hp = 0; e.down = 55; e.b30 = 0; e.by = by || ''; if (G.rnow) G.rnow.dn.push(e.n); G.st.downs = (G.st.downs || 0) + 1; e.job = null; if (e.ord && (e.ord.k === 'attack' || e.ord.k === 'rescue')) e.ord = null; /* иначе поднятый с 30 здоровья сразу бежал бы обратно в бой */ e.zz = 0; e.path = []; e.pd = -1; say(`${e.n} ${gv(e, 'ранен', 'ранена')} и не может встать. ${safe1(e) ? 'Нужна помощь!' : `Без помощи проживёт ${secs(bleedS(e))}.${G.mana >= 1 && !(G.hs && G.hs.o.down) ? ` Мана рощи держит ${gv(e, 'его', 'её')}: без неё было бы вдвое меньше.` : ''}`}${(G.hs ??= { o: {}, m: -1, n: 0 }).o.down ? '' : ' Помогает тот, кто ближе. Чтобы послать самому, нажмите плашку с именем, потом «Позвать помощь».'}`, 'alert', e.x, e.y); G.hs.o.down = 1; each('struck', e); } }

/* ---------- Ритуалы ---------- */
const lead = r => r.r === 2 && r.by ? ` ${gv(r.by, 'Запевал', 'Запевала')} ${r.by.n}.` : '';
function perform(r) {
  const q = RITUAL[r.k], c = ctr(byId(G.blds, r.b) || G.blds[0]); if (r.r === 2) G.st.great = (G.st.great || 0) + 1; say(`Ритуал завершён: ${q.n}.`, 'good', c.x, c.y); FX.push({ k: 'bloom', x: r.x ?? c.x, y: r.y ?? c.y, r: q.aim ? q.aim[r.r] : 4 + r.r * 2 }); each('rite', r);
  if (r.k === 'call') G.callT = G.t + DAY * [6, 12, 18][r.r];
  if (r.k === 'call') for (let i = 0; i < [1, 2, 4][r.r] && G.elves.length < beds(); i++) arrive();
  if (r.k === 'grow') { let up = 0, ripe = 0, tr = 0; const R = q.aim[r.r], v = [.2, .4, .7][r.r]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x + .5 - r.x, y + .5 - r.y) <= R) { const i = ix(x, y), t = G.tree[i], k = G.crop[i]; if (t && !t.o) { if (t.g < 1) tr++; t.g = Math.min(2.5, t.g + v); t.f = 0; } if (k && k.g >= 0 && k.g < 1) { up++; k.g = Math.min(1, k.g + v); if (k.g >= 1) ripe++; } } say(`Подросло грядок: ${up}, из них созрело: ${ripe}. Молодых деревьев: ${tr}.${lead(r)}`, 'good', r.x, r.y); }
  if (r.k === 'thorn' && G.foes.length) G.thr = 1; if (r.k === 'thorn') for (const f of G.foes.slice()) { bind(f, [8, 14, 20][r.r]); hurtFoe(f, [15, 30, 75][r.r]); }
  if (r.k === 'heal') { const v = [30, 60, 100][r.r], h = G.elves.filter(e => e.hp < 100).length, dn = G.elves.filter(e => e.down).length; say(`Раненых исцелено: ${h}, поднялось на ноги: ${dn}.${lead(r)}`, 'good', c.x, c.y); for (const e of G.elves) { e.hp = Math.min(100, e.hp + v); e.down = 0; } for (const a of G.animals) a.hp = Math.min(ANIMAL[a.k].hp * 1.5, a.hp + v); if (r.r > 1) think('Великое исцеление', 12, 3); }
  if (r.k === 'rain') { G.rain = [.5, 1, 2][r.r] * DAY; if (G.bad) G.bad.wet = 1; for (const t of G.tree) if (t) t.f = 0; }
  if (r.k === 'beast') for (let i = 0; i < [1, 2, 4][r.r]; i++) { const p = spot(6, 12), full = G.animals.filter(a => a.tame).length >= tameCap(), k = pick(['hare', 'deer', 'owl', 'wolf', 'wolf', 'bear']); mkAnimal(k, p.x, p.y, !full); }
  if (q.vic) {
    const v = G.capt.splice(0, q.vic[r.r]); for (const z of v) FX.push({ k: 'blood', x: z.x, y: z.y });
    G.taint = Math.min(100, G.taint + [9, 16, 28][r.r] * (MODS.shop.temple('blood') ? .8 : 1)); G.st.blood = (G.st.blood || 0) + v.length; think('Кровавый ритуал', [-5, -8, -12][r.r], 3, 1);
    if (r.k === 'reap') { const g = [.15, .35, .7][r.r]; for (let i = 0; i < N * N; i++) { const t = G.tree[i], k = G.crop[i]; if (t && !t.o) t.g = Math.min(2.5, t.g + g); if (k && k.g >= 0) k.g = Math.min(1, k.g + g); } addMana([25, 60, 120][r.r]); }
    if (r.k === 'gore') { G.gore = 6; for (const f of G.foes.slice()) hurtFoe(f, [15, 35, 70][r.r], 1); }
    if (r.k === 'demon') for (let i = 0; i <= r.r; i++) G.ents.push({ id: G.nid++, x: c.x + i - 1, y: c.y + 2, sp: 1.9, hp: 420, s: 'demon', life: DAY * 1.5, cd: 0 });
    if (r.k === 'maw') for (const f of G.foes.slice(0, [6, 14, 25][r.r])) { const i = ix(f.x | 0, f.y | 0); hurtFoe(f, 9999, 1); if (bare(i)) G.tree[i] = { s: 'oak', g: 1.2, hp: 1 }; }
  }
  if (r.k === 'ent') { const l = []; G.tree.forEach((t, i) => { if (t && t.g >= 1 && !t.anc && !t.mem && !t.br && !t.or && !t.rare && !t.vt && !t.gd && !occ[i] && pass(i % N, i / N | 0)) l.push([Math.hypot(i % N - c.x, (i / N | 0) - c.y), i]); }); l.sort((a, b) => a[0] - b[0]); for (const [, i] of l.slice(0, [1, 2, 4][r.r])) { const s = G.tree[i].s; G.tree[i] = null; G.ents.push({ id: G.nid++, x: i % N + .5, y: (i / N | 0) + .5, sp: 1.25, hp: 320, s, life: DAY * 2, cd: 0 }); } }
}
function arrive() { const p = spot(16, 24), e = mkElf(p.x, p.y); G.elves.pop(); return join(e); }

/* ---------- Враги ---------- */
const HUM = ['xbow', 'lumber', 'goblin', 'bow', 'torch', 'orc'];
const eatBan = z => MODS.years.no('hands') ? MODS.years.no('hands') : despair(z.n ? 80 : 60) ? '' : `Только в отчаянии: истощение ${z.n ? 80 : 60}+ и еды меньше чем на 10 дней`;
function eatCapt(id, own) { const z = byId(G.capt, id); if (!z || !own && eatBan(z)) return; G.capt = G.capt.filter(q => q !== z); addFood('flesh', z.k === 'goblin' || z.k === 'bow' || z.k === 'torch' ? 15 : 30); if (z.n) think('Мы съели своего', -25, 12); else think('Запретная трапеза', -8, 3, 1); G.taint = Math.min(100, G.taint + (z.n ? 10 : 2)); for (const e of G.elves) e.mal = Math.max(0, e.mal - 15); say(z.n ? `${z.n}: роща съела своего. Об этом не будут говорить.` : 'Запретная трапеза. Гоблин или человек, какая разница: лишь бы не олень.', 'bad'); }
function freeCapt(id) { const z = byId(G.capt, id); if (!z || z.n) return; G.capt = G.capt.filter(q => q !== z); const f = z.k === 'lumber' || z.k === 'xbow' ? 'lumber' : 'goblin'; G.hate[f] = Math.max(0, G.hate[f] - 10); G.fame += 2; each('freed', z); say('Пленник отпущен. Злость его народа −10, слава +2.', ''); }
function offer(e) { if (G.elves.length < 2 || MODS.years.no('hands')) return; each('dead', e, 'offer'); mourn(e, 1); G.elves = G.elves.filter(q => q !== e); G.lost.push(grave(e, 'offer')); G.capt.unshift({ id: G.nid++, k: 'elf', n: e.n, look: e.look, hair: e.hair, f: e.f, x: N / 2 - 2.2, y: N / 2 + 2 }); think('Своего отдали в жертву', -14, 5); say(`${e.n}: роща отдала своего в жертву. Настроение всех −14 на 5 месяцев.`, 'bad'); }
function hurtFoe(f, d, noCap) { if (MODS.war.hush(f)) return; G.bled = 1; f.hp -= d; FX.push({ k: 'hit', x: f.x, y: f.y }); if (f.hp <= 0 && !f.dead) { f.dead = 1; G.foes = G.foes.filter(q => q !== f); each('slain', f); if (!noCap && MODS.stun && MODS.stun.take(f, d)) ; else if (!noCap && !G.alive && !MODS.years.no('hands') && !f.nm && HUM.includes(f.k) && G.capt.length < (MODS.captive ? MODS.captive.max() : 4) && rnd() < (MODS.captive ? MODS.captive.chance() : .16)) { G.capt.push({ id: G.nid++, k: f.k, x: N / 2 - 2.6 + G.capt.length * 1.5, y: N / 2 + 2.6 }); jot(`${FOE[f.k].n} взят в плен. Он сидит у Сердца рощи.`); } else { FX.push({ k: 'puff', x: f.x, y: f.y }); if (MODS.meat) MODS.meat.fall(f, d); } G.st.killed++; G.rk = (G.rk || 0) + 1; if (f.loot) { addFood('wild', f.loot); G.stolen -= f.loot; FX.push({ k: 'txt', x: f.x, y: f.y - .8, t: 'Еда отбита', c: '#cdf0a0' }); } if (f.flee && G.hate[f.fac] != null) G.hate[f.fac] = Math.min(100, G.hate[f.fac] + 2); if (!G.foes.length) endRaid(); } }
function endRaid() {
  G.thr = 0; if (G.rit && WARR.includes(G.rit.k)) { stopRitual(); say('Враги ушли раньше, чем хор допел ритуал. Маны вернулось: 70%.', ''); }
  if (!G.raid0) { G.alarm = 0; return; } // демон или зверь, а не набег
  if (grim()) G.grd = 1;
  const n0 = G.raid0 || 1, lost = G.stolen > 1 || G.cut > 2, win = !lost || G.rk + (G.rout || 0) >= n0 * (grim() ? .5 : .6), f = G.who; for (const a of G.elves) for (const b of G.elves) if (a !== b) { const r = rel(a, b.id); r.r = Math.min(35, r.r + 5); } G.alarm = 0; G.siege = 0; G.raid0 = 0;
  const gone = G.cut + (G.burn || 0), cost = `${G.cut ? ` Срублено деревьев: ${G.cut}.` : ''}${G.burn ? ` Сгорело: ${G.burn}.` : ''}`;
  const laid = !!G.rnow && G.elves.every(e => G.rnow.dn.includes(e.n)) && G.rk + (G.rout || 0) < n0 * .9; if (laid) G.laidT = G.t; /* все легли: месяцы передышки у небесного камня */
  MODS.clear.raidEnd(win, n0, gone, laid); G.rnow = null; G.rsw = win && !laid ? 1 : 0; if (win && !laid && G.rsum && G.rsum.bs) G.st.bard = (G.st.bard || 0) + 1;
  if (win && laid) { say(`Враги ушли, но все эльфы были ранены.${cost} Слава не растёт. ${done('tower').length ? 'Проверьте, стоят ли Дозорные древа с той стороны, откуда пришли враги.' : 'Нужны дозорные, оружие или Дозорное древо.'}`, 'warn'); }
  else if (win && G.nt1 && gone > G.nt1 * .05) { think('Отбились, но лес поредел', -4, 2); G.hate[f] = Math.min(100, G.hate[f] + 2); if (typeof WORLD !== 'undefined') WORLD.note(`Набег отбит дорогой ценой. Чужаков было ${n0}, деревьев пало ${gone}.`, 3); say(`Набег отбит дорогой ценой.${cost} Слава не растёт.`, 'warn'); }
  else if (win) { think('Чужаки получили своё', 5, 1); const was = G.fame; G.fame = Math.min(100, was + 3); G.hate[f] = Math.min(100, G.hate[f] + 2); if (typeof WORLD !== 'undefined') WORLD.note(`Набег отбит. Чужаков было ${n0}.`, 3); say(`Набег отбит.${cost} ${was > 99 ? 'Слава уже наибольшая.' : 'Слава +3.'}`, 'good'); }
  else { think('Чужаки ушли с добычей', -8, 3); G.fame = Math.max(0, G.fame - 10); G.hate[f] = Math.max(0, G.hate[f] - 15); if (year() < 3 || gone > (G.nt1 || 0) * .05 || G.stolen > G.pot * .7) G.lostT = G.t; if (typeof WORLD !== 'undefined') WORLD.note(`Чужаки ушли с добычей. Их было ${n0}.`, 3); say(`Враги ушли с добычей. Слава −10.${cost}${G.stolen > 1 ? ` Украдено еды: ${Math.round(G.stolen)}.` : ''}`, 'bad'); }
  G.lastFac = f; nextRaid(); each('raided', win);
}
/* рассказчик: сезон тишины после набега, три после смерти или большой потери (леса 5%, еды 70% добычи; до 3-го года после любой), потом проверка раз в сезон, пять пустых сезонов подряд невозможны */
function nextRaid() {
  const T = teller(), hurt = G.t - Math.max(G.lostT, -1e9) < DAY * 2, rate = hurt ? 1 : WLV[worth().l].f; // чем дороже роща, тем короче тишина; после потерь она не сокращается
  let m = Math.floor(G.t / DAY / 3) * 3 + (hurt ? 9 : 3), k = 0; do { m += 3; k++; } while (k < 4 && rnd() > .4 + Math.max(G.hate.lumber, G.hate.goblin) / 400);
  let gap = T.wild ? (hurt ? 8 : 3.5) * DAY + rnd() * 15 * DAY : (m + rnd() * 2.6) * DAY - G.t; if (T.gap !== 1 || rate !== 1) gap = Math.max(DAY * 4.2, gap * T.gap * rate); if (year() < 3) gap = Math.max(DAY * 8, gap);
  if (MODS.ring.on('mist')) gap *= 2; G.raidT = G.t + gap; G.who = (T.wild ? rnd() < .5 : [0, 0, 1, 1][Math.floor(G.raidT / DAY / 3) % 4]) ? 'lumber' : 'goblin'; G.warned = 0; G.notch = 0; G.rsd = sideNext(); if (G.ye) G.ye.fr = 0;
}
const seen12 = () => { let n = 0; for (let i = 0; i < N * N; i++) { const t = G.tree[i], x = (i % N) - N / 2 + 32, y = (i / N | 0) - N / 2 + 32, q = Math.min(x, y, 63 - x, 63 - y); if (t && t.g >= 1 && q >= 0 && q < 12) n++; /* 20–32 клетки от Сердца, на любой карте одинаково */ } return n; };
function power() {
  const E = G.elves.length, V = seen12(), ago = G.lost.filter(l => l.d > day() - 12).length, hurt = G.elves.filter(e => e.hp < 40).length, y = year(), P = { base: 1, forest: .6 * Math.sqrt(V / 10), fame: G.fame / 12, hate: G.hate[G.who] / 15, folk: .45 * Math.max(0, E - 2), years: .9 * Math.max(0, y - (G.diff > 1.6 ? 4 : 5)) };
  let c = (P.base + P.forest + P.fame + P.hate + P.folk + P.years) * (1 + G.taint / 200) * Math.max(.4, 1 - .15 * ago - .05 * hurt) * G.diff * (typeof WORLD !== 'undefined' ? WORLD.mul(G.who) : 1); const full = c, cap = y < 2 ? (G.diff < 1 ? 1 : G.diff > 1.6 ? 3.3 : 2) : (2 + 2.7 * (y - 1) - (y < 4 ? 2.7 * (4 - y) / 2 * (1 - G.t / DAY % 12 / 12) : 0)) * Math.max(1, G.diff); c = Math.min(c, cap, y > 1 && y < 4 ? E + 1 : 1e9); if (G.t - G.lostT < DAY * 24) c = Math.min(c, Math.max(1, E - hurt));
  const k = y > 1 ? 1 + 1.35 / (G.diff < 1 ? 5 : G.diff > 1.6 ? 2.5 : 3.2) : 1, tp = y > 1 ? teller().pow : 1; // со 2-го года часть силы составляет охрана: лучники, секиры, орки: они входят и в силу, и в потолок
  const cw = MODS.crown.pow(), rw = MODS.runef.force() + MODS.ring.force(), th = hsum('threat'), xw = cw + rw + th; return { P, V, cw, rw, th, full: full * k * tp + xw, cap: cap * k * tp + xw, c: Math.max(1, c) * k * tp + xw, k, tp, taint: G.taint };
}
function raid(big, only) {
  const S = !only && (hook('side1', big) || MODS.kids.side(big)), sd = !big && !only && !S ? G.rsd : null, p = S || edge(sd), y = year(); if (!big && !only) { G.rsl = [p.x, N - p.x, p.y, N - p.y].reduce((b, v, i, a) => v < a[b] ? i : b, 0); } const W = big ? null : power(); let bud = big ? Math.max(24 * G.diff, Math.min(60 * G.diff, 1.3 * power().c)) : Math.min(W.cap, W.c * (G.raidN ? teller().wild ? .5 + rnd() : .85 + rnd() * .3 : 1)) * MODS.ring.big(), esc = big ? (bud - 24 * G.diff) / 2 : bud * (1 - 1 / W.k); bud -= esc; G.who = only || (big ? 'lumber' : G.who); G.raid0 = G.rk = G.cut = G.thr = 0; G.stolen = 0; const fat = !big && G.who === 'goblin' && MODS.years.feast(); G.pot = G.food * (fat ? .35 : .25); G.cutMax = Math.ceil(seen12() * .15);
  const kinds = big ? ['lumber', 'torch', 'orc', 'lumber'] : G.who === 'lumber' ? (y > 6 ? ['lumber', 'lumber', 'lumber', 'orc'] : ['lumber']) : fat ? ['goblin', 'goblin', 'goblin', 'bow'] : bud > 9 ? ['goblin', 'goblin', 'bow', 'torch', 'orc', 'troll'] : ['goblin', 'goblin', 'bow', 'torch'];
  const fe = !big && !only && y > 5 && G.who === 'goblin' && G.raidN % 3 === 2 && !S && !fat && esc >= FOE.bow.c; if (fe) G.pot = Math.min(G.pot, G.food * .15); // отвлекающий удар: стрелки спереди, воры с другой стороны
  const p2 = fe ? edge(G.rsl ^ 1) : !big && !S && G.raidN % 3 === 2 && bud > 4 ? edge() : p; let n = 0; const seen = {}; if (big) { spawnFoe('saw', p); bud -= 10; seen.saw = 1; n++; }
  const min = FOE[kinds[0]].c; while ((bud > min - 1e-6 || !n) && n < 34) { let k = !n ? kinds[0] : pick(kinds); if (FOE[k].c > bud || (k === 'torch' && seen.torch >= 3) || (k === 'troll' && seen.troll)) k = kinds[0]; spawnFoe(k, fe ? k === 'goblin' ? p2 : p : n % 2 ? p2 : p); if (fe && k === 'goblin') G.foes[G.foes.length - 1].hold = 12; seen[k] = (seen[k] || 0) + 1; bud -= FOE[k].c; n++; }
  if (esc) esc += Math.max(0, bud); for (let i = 0; i < 9; i++) { const sh = G.who === 'goblin' ? 'bow' : 'xbow', k = i % 3 === 2 && FOE.orc.c <= esc ? 'orc' : sh; if (FOE[k].c > esc) break; esc -= FOE[k].c; spawnFoe(k, p); seen[k] = (seen[k] || 0) + 1; }
  if (MODS.ring.on('mist') && G.foes.length > 2) { const l = G.foes.length; G.foes = G.foes.filter((f, i) => i % 3 !== 2); jot(`Туман увёл врагов в сторону: ${l - G.foes.length}.`); }
  G.raidN++; G.st.raids++; G.raid0 = G.foes.length; G.burn = 0; G.rnow = { l: G.lost.length, dn: [], k: {}, h: G.st.hurt || 0 }; each('raid', big); if (big && G.a0) G.a0.iron = 1; G.nt1 = G.tree.reduce((s, t) => s + (t ? 1 : 0), 0); const nm = { lumber: 'дровосеки', goblin: 'гоблины', bow: 'лучники', xbow: 'дровосеки с секирами', torch: 'поджигатели', orc: 'орки', troll: 'тролль', saw: 'Пилоход' };
  say(`Нападение: ${Object.keys(seen).map(k => nm[k] + (seen[k] > 1 ? ' (' + seen[k] + ')' : '')).join(', ')}. ${MODS.fate.lead()}${big ? 'Они идут за всем лесом.' : G.who === 'lumber' ? 'Им нужны стволы.' : fat ? 'Им нужны запасы тучного года.' : 'Им нужна ваша еда.'}${typeof WORLD !== 'undefined' && !big ? WORLD.raidName(G.who) : ''}${fe ? ' Это обман: стрелки отвлекают, а воры зайдут с другой стороны. Оставьте дозорных у еды.' : p2 !== p ? ' Идут с двух сторон.' : ` Идут ${(a => Math.abs(a[0]) > Math.abs(a[1]) * 2 ? a[0] > 0 ? 'с востока' : 'с запада' : Math.abs(a[1]) > Math.abs(a[0]) * 2 ? a[1] > 0 ? 'с юга' : 'с севера' : `с ${a[1] > 0 ? 'юго' : 'северо'}-${a[0] > 0 ? 'востока' : 'запада'}`)([p.x - N / 2, p.y - N / 2])}.`}`, 'raid', p.x, p.y);
}
/* сторона следующего набега: разбитые идут с другой стороны, победившие той же дорогой. G.rsd куда придут, G.rsl откуда шли, G.rsw отбились ли */
const SIDEN = ['с запада', 'с востока', 'с севера', 'с юга'], sideNext = () => { const h = (Math.imul((G.seed | 0) + 17, 69069) ^ Math.imul(G.raidN + 3, 374761393)) >>> 5; return G.rsl == null ? h % 4 : G.rsw ? (G.rsl + 1 + h % 3) % 4 : G.rsl; };
/* сторона в прогнозе: ложный след сильнее; каждый третий набег идёт с двух сторон, тогда не обещаем */
const sideTo = () => MODS.war && MODS.war.peek && MODS.war.peek() || G.raidN % 3 === 2 ? null : G.rsd ?? null;
function edge(sd) { const c = N / 2; for (let q = 0; q < 300; q++) { const own = sd != null && q < 150, t = own ? N * (.26 + rnd() * .48) : rnd() * N, s = own ? (ri(4), sd) : ri(4), x = s === 0 ? 1.5 : s === 1 ? N - 1.5 : t, y = s === 2 ? 1.5 : s === 3 ? N - 1.5 : t; if (!pass(x | 0, y | 0) || RG[ix(x | 0, y | 0)]) continue; const p = find(x | 0, y | 0, c, c + 2); if (p.length && p[p.length - 1] === ix(c, c + 2)) return { x, y }; } if (WN) for (let i = 0; i < N; i++) for (const [x, y] of [[i, 1], [i, N - 2], [1, i], [N - 2, i]]) if (pass(x, y) && !RG[ix(x, y)]) return { x: x + .5, y: y + .5 }; return spot(20, 28); }
/* корни держат каждый следующий раз слабее, а тролля и Пилоход вдвое меньше */
const bind = (f, s) => { if (G.duel && G.duel.on) return; f.root = Math.max(f.root || 0, s * (f.k === 'troll' || f.k === 'saw' || FOE[f.k].big ? .5 : 1) * .6 ** (f.rn || 0)); f.rn = (f.rn || 0) + 1; };
function spawnFoe(k, p) { const x = Math.max(.5, Math.min(N - .5, p.x + (rnd() - .5) * 4)), y = Math.max(.5, Math.min(N - .5, p.y + (rnd() - .5) * 4)), o = pass(x | 0, y | 0) && RG[ix(x | 0, y | 0)] === RG[ix(p.x | 0, p.y | 0)] ? { x, y } : p; G.foes.push({ id: G.nid++, k, x: o.x, y: o.y, sp: FOE[k].spd, hp: FOE[k].hp, cd: 0, got: 0, fac: G.who, ex: p.x, ey: p.y }); }
function fell(i, burnt) { const t = G.tree[i]; if (!t) return; if (t.g >= 1) each('fell', i, burnt); G.tree[i] = null; if (t.g >= 1) book()[burnt ? 'burn' : 'cut']++; if (!burnt) G.st.felled++; else if (G.raid0) G.burn = (G.burn || 0) + 1; FX.push({ k: 'fall', x: i % N + .5, y: (i / N | 0) + .5, s: t.s }); if (t.anc) { think('Погибло древнее древо', -20, 12); say(`Древо «${t.anc}» погибло. Настроение всех −20 на год.`, 'bad', i % N, i / N | 0); } else burnt ? think('Лес горел', -5, 2) : think('Скорбь о срубленных деревьях', -6, 3); }
/* раненый: сколько секунд он проживёт без помощи, кто к нему идёт (j.p > 0: уже поёт над раной), ждёт ли он без срока */
const bleedS = e => { const c = G.foes.length ? grim() ? .5 : .3 : 1, n = Math.max(1, G.elves.filter(q => q.down).length), m = G.mana >= 1 ? (G.mana - 1) * 2 / n : 0, t = e.down / (.5 * c); return Math.ceil(t <= m ? t : m + (e.down - m * .5 * c) / c); }, helper = e => G.elves.find(q => [q.job, q.ord].some(o => o && o.k === 'rescue' && o.id === e.id)), safe1 = e => heldOn() || MODS.ring.dew() || !!G.wake || !G.elves.some(q => !q.down), secs = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'секунду' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'секунды' : 'секунд'}`;
/* первый набег, который придёт в 4-й год или позже, ещё впереди */
const grimNew = () => !G.grd && G.raidT < 1e11 && G.notch && !G.foes.length && dateOf(G.raidT).y > 3 && year() < 6;
/* с 4-го года набеги всерьёз: охрана ищет боя и уходит на 45-й секунде, а не на 12-й; раненый в бою слабеет не втрое медленнее */
const grim = () => year() > 3;
function updFoe(f, dt) {
  if (f.hold > 0 && !f.flee) { f.hold -= dt; if (f.hp >= FOE[f.k].hp && !G.elves.some(e => !e.down && !e.lk && hyp(e, f) < 7)) return; f.hold = 0; } // воры ждут, пока стрелки отвлекут дозор
  if (MODS.runef.tick(f, dt)) return;
  const q = FOE[f.k], thief = f.k === 'goblin', cutter = f.k === 'lumber' || f.k === 'saw'; f.pc -= dt; f.cd -= dt * MODS.runef.beat(f); f.mv = 0; if (hook('still', f, dt)) return; f.slow = (f.loot || (f.got && f.flee) ? .6 : 1) * MODS.kids.snare(f) * MODS.runef.gait(f);
  const o = occ[ix(f.x | 0, f.y | 0)]; if (o) { const b = byId(G.blds, o); if (b && b.k === 'hedge' && b.st === 'done') { f.slow = .25; if (!b.u) hurtFoe(f, dt * 4); if (f.dead) return; b.hp -= dt * q.dmg * .35; if (b.hp <= 0) raze(b); } }
  if (f.root > 0) { f.root -= dt; return; }
  if (hook('foe', f, dt)) return;
  const me = RG[ix(f.x | 0, f.y | 0)], same = (x, y) => RG[ix(x | 0, y | 0)] === me; // за стеной ничего не достать
  if (N > 64 && !f.flee && !f.near) { // большая карта: сначала быстрый путь от опушки к роще, счёт времени набега идёт с 31 клетки от Сердца
    const c = N / 2; if (Math.max(Math.abs(f.x - c), Math.abs(f.y - c)) < 31 || G.elves.some(e => !e.down && !e.lk && hyp(e, f) < 7) || (f.wt = (f.wt || 0) + dt) > 40) f.near = 1; else { f.slow = (f.slow || 1) * 1.5; go(f, c + .5, c + 2.5, dt, .3); return; }
  }
  f.age = (f.age || 0) + dt; const siege = G.siege && f.k !== 'demon';
  if (!f.flee && f.k !== 'demon') {
    const down = G.elves.every(e => e.down), done = siege ? 0 : f.k === 'lumber' ? f.got >= 2 || G.cut >= G.cutMax : thief ? f.loot > 0 || G.stolen >= G.pot : f.k === 'torch' ? f.got >= 1 : !G.foes.some(w => !w.flee && (w.k === 'goblin' || w.k === 'lumber' || w.k === 'torch')) && f.age > (grim() ? 45 : 12) && !(f.k !== 'bow' && MODS.crown.prey());
    if (down || done || (G.raid0 > 1 && G.rk + (G.rout || 0) >= G.raid0 * q.br && !(siege && f.k === 'saw')) || f.age > (siege ? DAY * 2.5 : DAY * .9)) { f.flee = 1; f.chop = 0; }
  }
  if (f.flee) { if (go(f, f.ex, f.ey, dt, 1.2)) { f.dead = 1; G.foes = G.foes.filter(z => z !== f); each('fled', f); if (!G.foes.length) endRaid(); } return; }
  if (f.mad > 0) f.mad -= dt; const an = f.mad > 0 && !f.loot && byId(G.elves, f.tg);
  let t = null, td = cutter || thief ? 2.4 : f.k === 'torch' ? 1.6 : 7; if (an && !an.down && !an.lk && hyp(an, f) < 9) { t = an; td = Math.max(.5, hyp(an, f)); } for (const e of G.elves) if (!e.down && !e.lk) { const d = hyp(e, f); if (d < td) { td = d; t = e; } } for (const e of G.ents) { const d = hyp(e, f); if (d < td) { td = d; t = e; } } for (const a of G.animals) if (a.tame && ANIMAL[a.k].dmg) { const d = hyp(a, f); if (d < td) { td = d; t = a; } }
  if (t) { if (td > (q.rng || 1.15)) go(f, t.x, t.y, dt, .6); else if (f.cd <= 0) { if (q.rng) FX.push({ k: 'arrow', x: f.x, y: f.y - .4, X: t.x, Y: t.y - .4, foe: 1 }); f.cd = 1.4; f.fl = t.x < f.x ? 1 : 0; f.sw = .3; if (t.sk) hurtElf(t, q.dmg * MODS.runef.bite(f) * (.8 + rnd() * .5), f.k); else { t.hp -= q.dmg * MODS.runef.bite(f); FX.push({ k: 'hit', x: t.x, y: t.y }); } } return; }
  if (cutter || f.k === 'torch') {
    if (f.ti == null || !G.tree[f.ti] || (f.k === 'torch' && G.tree[f.ti].f)) { f.ti = null; let bd = 1e9; const c = N / 2; for (let i = 0; i < N * N; i++) { const z = G.tree[i]; if (!z || z.g < 1 || z.f || (z.anc && f.k !== 'saw') || G.foes.some(w => w !== f && w.ti === i)) continue; const x = i % N, y = i / N | 0; if (Math.abs(x - c) > 32 || Math.abs(y - c) > 32) continue; const d = Math.hypot(x - f.x, y - f.y) + Math.hypot(x - c, y - c) * (f.k === 'torch' ? .5 : siege ? .7 : .2) + (WN && RG[i] !== me ? 60 : 0); if (d < bd) { bd = d; f.ti = i; } } f.p = 0; }
    if (f.ti != null) { const x = f.ti % N + .5, y = (f.ti / N | 0) + .85; if (same(x, y) ? Math.hypot(f.x - x, f.y - y) < 1.1 || go(f, x, y, dt, .9) : go(f, x, y, dt, .3) && !WN) { f.mv = 0; f.chop = 1; f.fl = x < f.x ? 1 : 0; f.p += dt * MODS.runef.chop(f); if (f.k === 'torch') { if (f.p > 2.5) { G.tree[f.ti].f = 1; if (!(G.fsay > G.t)) { G.fsay = G.t + DAY; say('Поджигатель зажёг дерево. Огонь пойдёт на соседние.', 'alert', x, y); } f.ti = null; f.got++; } } else if (f.p > (f.k === 'saw' ? 2.5 : 9)) { fell(f.ti); G.cut++; f.got++; f.ti = null; } } else f.chop = 0; return; }
  }
  f.chop = 0;
  if (thief) { let b = null, bd = 1e9; for (const z of G.blds) if (z.st === 'done' && !z.bait && (z.k === 'store' || z.k === 'cellar' || z.k === 'heart' || z.as && z.as.food && (z.lv === 1 && !f.noc || MODS.crown.ok(z)) && MODS.haul.at(z) > 1)) { const c = ctr(z), d = Math.hypot(c.x - f.x, flatY(c.y) - flatY(f.y)) + (z.lv ? 6 : 0) + (z.k === 'heart' && MODS.haul.at(z) <= 1 ? 1000 : 0); if (d < bd) { bd = d; b = z; } } const c = ctr(b); if (b.lv) { f.clb = b.lv; f.cb = b.id; } if (b.lv || same(c.x, c.y) ? Math.hypot(c.x - f.x, c.y - f.y) < 1.9 || go(f, c.x, c.y + (b.lv ? 0 : 1), dt, 1) : go(f, c.x, c.y, dt, .3) && !WN) { f.mv = 0; f.sw = .2; f.p = (f.p || 0) + dt; if (f.p > 4) { const n = MODS.haul.rob(b, Math.min(10, G.pot - G.stolen)); G.stolen += n; f.loot = n; f.p = 0; if (n < .5) f.flee = 1; else FX.push({ k: 'txt', x: f.x, y: f.y - .8, t: '−' + Math.round(n) + ' еды', c: '#ff9d8f' }); } } return; }
  // охрана (лучники, секиры, орки, тролли) с 4-го года идёт на ближайшего эльфа, раньше к Сердцу; здания ломают только в осаду
  if (grim() && !siege && f.k !== 'demon') { let e = null, ed = 1e9; for (const z of G.elves) if (!z.down && !z.lk && z.y < N && same(z.x, z.y)) { const d = hyp(z, f); if (d < ed) { ed = d; e = z; } } if (e) { go(f, e.x, e.y, dt, 1); return; } }
  let b = null, bd = 1e9; for (const z of G.blds) if (z.st === 'done' && z.k !== 'hedge' && !z.lv) { const c = ctr(z), d = Math.hypot(c.x - f.x, c.y - f.y) + (z.k === 'heart' ? siege ? 4 : f.k === 'demon' ? 0 : -9 : 0); if (d < bd) { bd = d; b = z; } }
  if (b) { const c = ctr(b), s = b.k === 'heart' ? 2 : maskOf(b).length; if (same(c.x, c.y) ? Math.hypot(c.x - f.x, c.y - f.y) < s / 2 + .9 || go(f, c.x, c.y, dt, s / 2 + .8) : go(f, c.x, c.y, dt, .3) && !WN) { f.mv = 0; if (f.cd <= 0 && (siege || f.k === 'demon')) { f.cd = 1.4; f.sw = .3; b.hp -= q.dmg; FX.push({ k: 'hit', x: c.x, y: c.y }); if (b.hp <= 0) raze(b); } } }
}
function raze(b) {
  const c = ctr(b); FX.push({ k: 'puff', x: c.x, y: c.y });
  if (b.k === 'heart') { if (!(b.brk > G.t)) { say('Сердце рощи расколото. Настроение −20 на год. Великие ритуалы закрыты на 3 года, пока не вырастет новый росток.', 'bad', c.x, c.y); think('Сердце расколото', -20, 12); b.brk = G.t + 36 * DAY; } b.hp = 60; for (const f of G.foes) f.flee = 1; return; }
  const nm = bInfo(b).n; if (b.k === 'room') MODS.room.drop(b, 1); G.blds = G.blds.filter(q => q !== b); if (G.rit && G.rit.b === b.id) stopRitual(); reocc(); if (b.k === 'hedge') return; say(`Разрушено: ${nm}.`, 'bad', c.x, c.y); think('Потеря здания', -8, 6);
}
function brawl(u, dmg, dt, rng, home) { if (G.duel && G.duel.on) return false; let f = null, d = rng; for (const q of G.foes) { const l = hyp(u, q); if (l < d) { d = l; f = q; } } if (!f) return false; if (d > 1.1) go(u, f.x, f.y, dt, .6); else if (u.cd <= 0) { u.cd = 1.2; u.fl = f.x < u.x ? 1 : 0; hurtFoe(f, dmg); } return true; }
function updAnimal(a, dt) {
  const q = ANIMAL[a.k]; a.pc -= dt; a.cd -= dt; a.mv = 0;
  if (a.tame && q.dmg) { const h = G.lv.beast > 2 ? 1.5 : 1, m = h * hmul('beastHit', a); if (a.hp <= 0) { G.animals = G.animals.filter(z => z !== a); say(`${a.nm ? `${a.nm}, ручной зверь, погиб` : 'Ручной зверь погиб'}, защищая рощу: ${q.n.toLowerCase()}.`, 'bad', a.x, a.y); MODS.trail.petDead(a); return; } a.sp = q.spd * .8; if (a.post && MODS.tbeast.guard(a, q.dmg * m, dt)) return; if (G.foes.some(f => !f.flee)) { if (a.hp < q.hp * h * .35) a.lame = 1; if (a.lame) { if (brawl(a, q.dmg * m, dt, 2)) return; const p = done('pen').sort((x, y) => hyp(a, ctr(x)) - hyp(a, ctr(y)))[0], c = p ? ctr(p) : { x: N / 2, y: N / 2 + .7 }; if (go(a, c.x + (a.id % 3 - 1), c.y + 1.3, dt, 1) && p) { a.hp += dt * .8; if (a.hp >= q.hp * h * .7) delete a.lame; } a.hp = Math.min(q.hp * h, a.hp + dt * .4); return; } if (brawl(a, q.dmg * m, dt, 14)) return; } else if (a.lame) delete a.lame; a.hp = Math.min(q.hp * h, a.hp + dt * .4); }
  a.sp = q.spd * .5;
  if (a.hold) { a.hold = 0; return; }
  a.w -= dt; if (a.w <= 0) { a.w = 3 + rnd() * 6; const c = N / 2, r = a.tame ? 7 : 5, bx = a.tame ? c : a.x, by = a.tame ? c : a.y; const x = Math.max(1, Math.min(N - 2, bx + (rnd() - .5) * 2 * r)), y = Math.max(1, Math.min(N - 2, by + (rnd() - .5) * 2 * r)); if (pass(x | 0, y | 0) && (a.tame || Math.hypot(x - c, y - c) > 7)) { a.tx = x; a.ty = y; } }
  if (a.tx != null) go(a, a.tx, a.ty, dt);
}

/* ---------- Выборы и случайности ---------- */
const ASK = {
  envoy: { c: () => G.who === 'lumber' && !G.notch && !G.foes.length && G.nt > 40, t: 'Посланец дровосеков', d: 'Дровосеки просят шесть деревьев с опушки. Взамен обещают полгода не нападать.', o: [['Отдать шесть деревьев<small>набега не будет полгода, настроение −12, слава −5, злость людей −15</small>', () => { const l = []; G.tree.forEach((t, i) => { if (t && t.g >= 1 && !occ[i] && !t.anc && !t.mem && !t.gd && !t.br && !t.or && !t.rare) l.push([-Math.hypot(i % N - N / 2, (i / N | 0) - N / 2), i]); }); l.sort((a, b) => a[0] - b[0]); l.slice(0, 6).forEach(q => { G.tree[q[1]] = null; }); G.st.felled += 6; book().cut += 6; think('Мы отдали деревья на сруб', -12, 3); G.fame = Math.max(0, G.fame - 5); G.hate.lumber = Math.max(0, G.hate.lumber - 15); say('Шесть деревьев отданы. Набег позже на 6 месяцев, настроение −12.', 'bad'); G.raidT += DAY * 6; }], ['Осмеять его<small>настроение +3, слава +2, злость людей +10</small>', () => { think('Мы посмеялись над людьми', 3, 3); G.fame += 2; G.hate.lumber = Math.min(100, G.hate.lumber + 10); say('Посланца осмеяли. Злость людей +10.', ''); }]] },
  fugitives: { t: 'Беженцы из сожжённой рощи', d: 'Двое голодных эльфов просят приюта. Их лес сожгли гоблины и идут по следу.', o: [['Принять обоих<small>эльфов +2, оба истощены, настроение +6 на 3 месяца, злость гоблинов +10</small>', () => { arrive().mal = 45; arrive().mal = 45; think('Мы не бросили своих', 6, 3); G.hate.goblin = Math.min(100, G.hate.goblin + 10); }], ['Накормить и проводить<small>еда −20, настроение −2 на 2 месяца</small>', () => { takeFood(20); think('Мы не взяли беженцев', -2, 2); }, () => G.food < 20 ? 'Нужно 20 еды' : '']] },
  beast: { t: 'Зверь в капкане', d: 'В капкан попал волк. Его можно вылечить или убить.', o: [['Вылечить<small>еда −15, волк останется в роще</small>', () => { takeFood(15); const p = spot(5, 8); mkAnimal('wolf', p.x, p.y, 1); say('Волк выхожен и остался с рощей.', 'good'); }, () => G.food < 15 ? 'Нужно 15 еды' : G.animals.filter(z => z.tame).length >= tameCap() ? 'Нет места для зверя' : ''], ['Убить<small>настроение −10 на 3 месяца, у добрых вдвое хуже</small>', () => { G.st.hunted++; think('Кровь зверя на наших руках', -10, 3, 2); }]] },
  star: { t: 'Падающая звезда', d: 'В озеро упала звезда. Она ещё светится под водой.', o: [['Выпить свет<small>мана +40</small>', () => { addMana(40); }], ['Изучить свет<small>знания +35</small>', () => { G.know += 35; }]] },
  known: { x: 1, t: 'Старый знакомый', d: () => { const e = G.vis, q = byId(G.elves, G.visTo), g = e.gr.find(r => r.w === G.visTo); return `${e.n} просится в рощу. ${PAST[e.past][gv(e, 'n', 'f')]}, лучше всего: ${WORK[mainSk(e)].toLowerCase()} ${e.sk[mainSk(e)] | 0}. Но здесь живёт ${q ? q.n : 'старый враг'}, и между ними обида ${g ? Math.round(g.n) : 0}: ${g ? g.r : ''}.`; }, o: [
    ['Принять<small>эльф +1, обида между ними останется</small>', () => { join(G.vis); G.vis = null; }],
    ['Потребовать извинений<small>Согласится каждый второй, гордец никогда. При отказе год никто не придёт</small>', () => { const e = G.vis, g = e.gr.find(r => r.w === G.visTo); G.vis = null; if (!hasT(e, 'proud') && rnd() < .5) { g.n = Math.max(1, g.n - 20); join(e); say(`${e.n} ${gv(e, 'извинился', 'извинилась')} и теперь живёт с нами.`, 'good'); } else { G.wand = Math.max(G.wand, G.t + YEAR); say(`${e.n} ${gv(e, 'обиделся и ушёл', 'обиделась и ушла')}. Год никто не придёт.`, 'bad'); } }],
    ['Отказать<small>настроение жителя +5 на полгода</small>', () => { const q = byId(G.elves, G.visTo); if (q) feel(q, 'Старого врага не пустили', 5, 6); G.vis = null; }, () => MODS.years.no('refuse')]] },
  guest: { x: 1, t: 'Гость на опушке', d: () => { const e = G.vis, l = G.elves.filter(q => irks(q, e) || irks(e, q)).map(q => q.n), o = Object.keys(e.sk).sort((a, b) => e.sk[b] - e.sk[a]); return `${e.n}, возраст ${e.age}. ${PAST[e.past][gv(e, 'n', 'f')]}. ${WORK[o[0]]} ${e.sk[o[0]] | 0}, ${WORK[o[1]].toLowerCase()} ${e.sk[o[1]] | 0}. Знает: ${loreTxt(e.kn)}. ${e.tr.map(t => TRAITS[t].n).join(', ')}.${l.length ? ` Не поладит: ${l.slice(0, 3).join(', ')}${l.length > 3 ? ` и ещё ${l.length - 3}` : ''}.` : ''}${e.past === 'exile' ? ' Вместе с запретной песней придёт скверна.' : ''}`; }, o: [
    ['Принять в рощу<small>эльф +1, ест и спит вместе с нами</small>', () => { join(G.vis); G.vis = null; }],
    ['Накормить и проводить<small>еда −10, слава +1</small>', () => { takeFood(10); G.fame += 1; G.vis = null; say('Гость поел и ушёл дальше. Слава +1.', ''); }, () => MODS.years.no('refuse') || (G.food < 10 ? 'Самим не хватает' : '')],
    ['Не заметить<small>настроение −2 на месяц</small>', () => { G.vis = null; think('Мы не заметили гостя', -2, 1); }, () => MODS.years.no('refuse')]] },
  aunt: { x: 1, t: 'Родня нашла', d: () => `Пришла тётушка ${G.vis.n} и хочет жить с нами. Пение: 18. Характер тяжёлый.`, o: [
    ['Принять тётушку<small>эльф +1, её мнение обо всех −20, их о ней −10</small>', () => { const e = join(G.vis); for (const q of G.elves) if (q !== e) { rel(e, q.id).m = -20; rel(q, e.id).m = -10; } G.vis = null; }],
    ['Не открывать<small>мана на «Зов рода» +50% навсегда</small>', () => { G.kinNo = 1; G.vis = null; say('Тётушка обиделась и ушла. Мана на «Зов рода»: +50%.', 'warn'); }, () => MODS.years.no('refuse')]] }
};
const cant = (k, i) => { const o = ASK[k].o[i]; return o && o[2] ? o[2]() : ''; };
function answer(i) { const k = G.ask; if (!k) return; if (!ALARMQ[k] && ASK[k].o.length > 1) { if (G.askY !== year()) { G.askY = year(); G.askN = 0; } G.askN = (G.askN || 0) + 1; } while (i < ASK[k].o.length - 1 && cant(k, i)) i++; { const q = ASK[k].t, o = ASK[k].o[i][0]; if (G.ans) { G.ans.push({ a: G.t, q, o: String(typeof o === 'function' ? o() : o).split('<')[0] }); if (G.ans.length > 60) G.ans.shift(); } } G.ask = null; G.askT = G.t + DAY * ASKGAP; ASK[k].o[i][1](); }
/* общая очередь окон: после каждого ответа месяц тишины, остальные события ждут своей очереди */
const ASKGAP = 1, ASKMAX = 6, ALARMQ = { epbeast: 1, sparkwolf: 1 };
/* в год не больше ASKMAX вопросов, остальные ждут нового года. now: тревога или отряд в пути, им предел не мешает */
const askFull = () => G.askY === year() && G.askN >= (year() > 3 ? Math.min(ASKMAX, 1 + Math.ceil(month() / 2)) : ASKMAX), /* с 4-го года вопросы не сгорают к лету */ askFree = now => !G.ask && !(G.askT > G.t) && (!!now || !askFull());

/* почему новый эльф не идёт и где это исправить */
const greatL = () => done('ring').length ? Object.keys(RITUAL).filter(k => RITUAL[k].b !== 'blood' && !WARR.includes(k) && !rankOk(k, 2)) : [];
/* напомнить о «Зове рода», когда гостей держит еда: только с девяти эльфов и если его можно спеть сейчас */
const callNow = () => G.elves.length >= 9 && beds() > G.elves.length && !G.rit && !(G.callT > G.t) && G.mana >= manaOf('call', 0) && !rankOk('call', 0) && foodMonths() >= 1.5;
const lure = () => { const w = MODS.wild.guest(); return !w ? (G.wand > G.t && G.wand - G.t < YEAR ? `Всё готово. Гостя ждём примерно через ${Math.max(1, Math.ceil((G.wand - G.t) / DAY))} мес.` : 'Всё готово, ждите гостя.') + (lureDo() ? `\nА пока постройте ${lureDo()}.` : '') : `Пока никто не придёт: ${w}. ${/сна/.test(w) ? bedB() ? 'Его уже готовят, нажмите «Показать».' : 'Меню «Строить», «Комнаты»: вырастите ещё один шалаш или дом.'   : /сад|ед[ыа]/.test(w) ? G.food > foodCap() && !/сад/.test(w) ? 'Еда не помещается и портится: нужны полки или погреб.' : cold() ? 'Зимой сеют только грибы. Весной добавьте грядки.' : MODS.wild.few() ? 'Меню «Сад»: нажмите «Посадить недостающее».' : /сад/.test(w) ? 'Добавьте грядку: меню «Сад», «Грядки».' : (r => r ? `Грядок хватает. Спелых клеток: ${r}, их нужно убрать.` : 'Грядок хватает, дождитесь урожая. Пока соберите ягоды и грибы: меню «Сад», «Дикая еда».')(G.crop.filter(c => c && c.g >= 1).length) : ''}${callNow() ? ` Или спойте «Зов рода»: эльф придёт и при малом запасе, но еды станет уходить больше. Мана: ${manaOf('call', 0)}.` : ''}`; };
/* цель знает, что уже начато: где стройка, сколько выросло и допето; кнопка цели ведёт туда же */
const goalB = k => G.blds.find(b => b.k === k && b.st !== 'done');
const goalGo = (k, menu) => { const b = goalB(k); return b ? 'bld:' + b.id : menu; };
const goalNow = k => { const b = goalB(k); if (!b) return ''; const l = cells(b.k, b.x, b.y).map(([x, y]) => G.tree[ix(x, y)]), n = l.filter(t => t && !t.o && t.g >= 1).length; if (b.st !== 'grow') return `Место выбрано. Песня: ${Math.floor(b.p * 100)}%.`; return n >= l.length ? 'Место выбрано, деревья выросли. Нажмите «Показать», потом «Созвать хор».' : `Место выбрано. Выросло деревьев: ${n} из ${l.length}.${l.some(t => t && !t.o && t.g < 1) ? `\nЧтобы росло быстрее, нажмите «Показать», потом «Спеть саженцу». Мана: ${SPELL.grow.mana}, есть ${G.mana | 0}.` : G.seeds < 1 ? ' Чтобы посадить недостающие, нужны семена.' : ' Эльфы скоро посадят недостающие.'}`; };
/* куда ведёт кнопка, пока ждут нового эльфа, и чем заняться, если всё готово */
/* место для сна уже готовят: дом растёт или в нём делают ложе */
const bedB = () => G.blds.find(b => b.k === 'room' ? b.st !== 'done' ? b.rm === 'home' : b.it.some(q => !(q.p >= 1) && MODS.room.IT[q.k].beds) : b.st !== 'done' && BUILD[b.k] && BUILD[b.k].beds);
const lureGo = () => { const w = MODS.wild.guest(); if (/сна/.test(w) && bedB()) return 'bld:' + bedB().id; return /сна/.test(w) || /ед[ыа]/.test(w) && !/сад/.test(w) && G.food > foodCap() ? 'build:home' : /сад|ед[ыа]/.test(w) ? 'plant:beds' : !w && lureDo() ? 'build:work' : ''; };
const lureDo = () => has(BUILD.forge.need) && G.elves.length >= BUILD.forge.choir && !G.blds.some(b => b.k === 'forge') ? 'Живую кузню: в ней плавят металл' : !G.blds.some(b => b.k === 'room' && b.rm === 'kitchen') ? 'кухню с очагом: обеды сытнее' : '';
const QUESTS = [
  { t: 'Вырастите шалаш', get h() { return 'Без крыши настроение падает, а зимой ещё и холодно.\nВ меню «Строить», «Комнаты» выберите «Шалаш» и поставьте контур на взрослое дерево.' + (G.blds.some(b => b.k === 'bud') ? '\nНикто не поёт? Коснитесь шалаша и нажмите «Созвать хор».' : ''); }, f: () => G.blds.some(b => b.k === 'bud' && b.st === 'done') || beds() > 1, r: { food: 8 } },
  { t: 'Засейте четыре грядки колоса', h: 'Без колоса зимой будет голод. Сеют его в меню «Сад», только в 1-й и 2-й месяцы. Он кормит всю зиму.', f: () => G.crop.filter(c => c && c.k === 'grain' && c.g >= 0).length >= 28, late: () => month() > 6 ? 1 : month() > 2 && 'Срок вышел: колос сеют только до конца 2-го месяца. Год спасут ягоды до 6-го месяца, грибы и дикая еда.', r: { seeds: 2 } },
  { t: 'Засейте ещё две грядки ягод', h: 'Ягоды зреют два месяца и выручают весной. Грядки можно ставить подряд.', f: () => G.crop.filter(c => c && c.k === 'berry' && c.g >= 0).length >= 15, late: () => month() > 6 && 'Срок вышел: ягод посеяно мало. Осенью придётся собирать дикое.', r: { mana: 10 } },
  { t: 'Приручите второго зверя', get h() { const a = G.animals.find(q => q.want === 1 && !q.tame); if (a) return `${aName(a)} слушает песню: ${Math.floor((a.p || 0) * 100)}%.\nЭльф поёт, когда нет дел важнее. Чтобы пел раньше, поднимите «Звери»: меню «Эльфы», «Важность дел».`; return 'Олень уже с вами. Позовите зайца или другого зверя: он останется с рощей. Коснитесь его и выберите «Спеть зверю».\nЗаяц, настроение всех: +2.\nОлень: 4 семени за 10 месяцев.'; }, b: 'Показать зверя', f: () => G.animals.filter(a => a.tame).length > 1, late: () => (year() > 1 || month() > 9) && 'Зверя пока никто не позвал. Заяц и олень подождут: коснитесь их и выберите «Спеть зверю».', r: { seeds: 3 } },
  { t: 'Вырастите Корневой погреб', get h() { return 'Еда портится, а погреб замедляет порчу и вмещает ещё 100 еды. Меню «Строить», «Комнаты»: нужны два взрослых дерева рядом и двое певцов.' + (goalB('cellar') ? '\n' + goalNow('cellar') : ''); }, b: 'Показать', get go() { return goalGo('cellar', 'build:home'); }, f: () => done('cellar').length || foodCap() > 200, late: () => G.elves.length < 2 && 'Погреб выращивают вдвоём, а в роще один эльф. Сначала дождитесь новых жителей.', r: { stone_n: 5 } },
  { t: 'Запасите к зиме по 60 еды на эльфа', get h() { return 'Зимой почти ничего не растёт. Каждому эльфу нужны две грядки колоса, а если их меньше, то ещё ягоды и грибы. Меню «Сад» покажет, скольких прокормит сад, а кнопка «Посадить недостающее» добавит грядки. Колос убирают в 8-м и 9-м месяцах, позже он гибнет.' + `\nЕды сейчас: ${G.food | 0} из ${60 * G.elves.length}.`; }, b: 'Показать сад', go: 'plant:beds', f: () => G.food >= 60 * G.elves.length, late: () => (year() > 1 || month() > 10) && (month() < 10 ? 'Год прошёл, а закрома не наполнились. Весной сейте по две грядки колоса на эльфа.' : 'Зима пришла, а запас мал. Урежьте порции в меню «Сад», «Запасы» и посадите грибы: им мороз не страшен.'), r: { mana: 15 } },
  { t: 'Переживите первый набег', h: 'Осенью придут двое дровосеков и унесут деревья, если им не мешать. Дозорные стреляют сами. Кнопка «Тревога» поднимет всех.', f: () => G.st.raids > 0 && !G.foes.length, r: { fame: 3 } },
  { t: 'Соберите в роще четырёх эльфов', get h() { return 'Новому эльфу нужны место для сна, еда на 3 месяца и сад, который прокормит всех.\n' + lure(); }, get b() { return lureGo() ? 'Показать' : ''; }, get go() { return lureGo(); }, f: () => G.elves.length >= 4, r: { food: 12 } },
  { t: 'Проведите первое исследование', h: 'Нужен Стол или Древо знаний, там изучают узлы до 100 знаний. Меню «Древо»: коснитесь узла и нажмите «Изучать сейчас».\nДля начала подойдёт «Живая кузня»: она понадобится для оружия.', b: 'Показать', get go() { return MODS.study.labs().length ? 'tree' : goalGo('desk', 'build:lore'); }, f: () => G.st.learn > 0, r: { mana: 20 } },
  { t: 'Вырастите Древо знаний', get h() { return 'Здесь изучают узлы дороже 100 знаний.\n' + (goalB('lib') ? goalNow('lib') + ' Для песни нужны четверо.' : 'Меню «Строить», «Знания и магия»: ставьте туда, где выросли все 4 дерева, иначе ждать до года.\nСаженцу помогает «Спеть саженцу». Когда деревья выросли, нажмите «Созвать хор»: нужны четверо.'); }, b: 'Показать', get go() { return goalGo('lib', 'build:lore'); }, f: () => done('lib').length, r: { know: 25 } },
  { t: 'Вырастите Круг песен', get h() { return 'Круг открывает большие ритуалы.\nЗапас маны: +60.\nНужен хор из пяти эльфов.' + (G.elves.length < 5 ? `\nЭльфов сейчас: ${G.elves.length}. ${lure()}` : '') + (has(BUILD.ring.need) ? G.elves.length < 5 ? '' : goalB('ring') ? '\n' + goalNow('ring') : ' Меню «Строить», «Знания и магия».' : '\nСначала изучите узор: меню «Древо», «Узоры домов».'); }, b: 'Показать', get go() { return has(BUILD.ring.need) ? goalGo('ring', G.elves.length < 5 && lureGo() || 'build:lore') : 'node:' + BUILD.ring.need.join(':'); }, f: () => done('ring').length, r: { mana: 40 } },
  { t: 'Проведите ритуал', h: 'Ритуал помогает сразу всей роще. Коснитесь Круга песен и выберите ритуал. «Зов рода» приведёт нового эльфа, если есть место для сна.', f: () => G.log.some(l => /^Ритуал завершён/.test(l.t)), r: { know: 25 } },
  { t: 'Вырастите Живую кузню', get h() { return 'Металл делает оружие сильнее. Нужен хор из трёх эльфов.' + (has(BUILD.forge.need) ? goalB('forge') ? '\n' + goalNow('forge') : ' Меню «Строить», «Мастерские».' : '\nСначала изучите узор: меню «Древо», «Узоры огня».'); }, b: 'Показать', get go() { return has(BUILD.forge.need) ? goalGo('forge', 'build:work') : 'node:' + BUILD.forge.need.join(':'); }, f: () => done('forge').length, r: { bar1: 1 } },
  { t: 'Соберите в роще девять эльфов', get h() { return `Девяти голосам по силам большой зал и сложные ритуалы.\nЭльфов сейчас: ${G.elves.length}. ${lure()}`; }, get b() { return lureGo() ? 'Показать' : ''; }, get go() { return lureGo(); }, f: () => G.elves.length >= 9, r: { food: 20 } },
  { t: 'Вырастите зал собраний', h: 'В меню «Строить», «Комнаты» выберите «Зал собраний». Нужны 25 клеток пола и круг сидений внутри. Настроение всех: до +10.', f: () => done('hall').length, r: { mana: 60 } },
  { t: 'Проведите великий ритуал', get h() { const l = greatL(); return G.rit && G.rit.r === 2 ? 'Хор поёт великий ритуал. Не отвлекайте певцов.' : l.length ? `Зал собраний открыл великие ритуалы. Нужен хор от девяти эльфов.\nДоступны: ${l.map(k => RITUAL[k].n).join(', ')}.` : 'Зал собраний открыл великие ритуалы, но нужен ещё узел в меню «Древо»: вторая ступень Песни роста, затем третья ступень любой Песни.'; }, get b() { return greatL().length ? 'Показать Круг песен' : 'Показать узел'; }, get go() { return greatL().length ? 'bld:' + done('ring')[0].id : G.lv.grow < 3 ? 'node:grow:' + (G.lv.grow + 1) : 'tree'; }, f: () => (G.st.great || 0) > 0, r: { seeds: 5 } },
  { t: 'Вырастите помост в кроне', h: 'Второй этаж рощи: дом, склад или площадка для стрелков на ветвях. Секиры туда не достанут, пока целы деревья-опоры.', b: 'Рисовать помост', go: 'deck', f: () => G.blds.some(b => b.k === 'room' && b.lv === 1 && b.st === 'done'), r: { know: 40 } },
  { t: 'Отбейте набег с песней дозору', get h() { return `В набег нажмите «Петь дозору»: двое певцов встанут за стрелками.\nСтреляют чаще: до +30%.\nПоднятые «Тревогой» бьют рядом с ними в полную силу.\nНабег ждём ${MODS.trace.whenRaid()}.`; }, f: () => (G.st.bard || 0) > 0, r: { mana: 40 } },
  { t: 'Пусть споются три пары', get h() { return `Кто трижды допел песню вместе, поёт сильнее на 15%. Считаются здания, комнаты и ритуалы.\nПар сейчас: ${MODS.tune.pairs()} из 3. Кто с кем поёт, видно в карточке эльфа, «Характер».`; }, f: () => MODS.tune.pairs() > 2, r: { know: 40 } },
  { t: 'Соберите в роще двенадцать эльфов', get h() { return `Роща станет ступенью «Роща».\nСкорость песен: +5%.\nСадов ветвей: 2.\nЭльфов сейчас: ${G.elves.length}. ${lure()}`; }, get b() { return lureGo() ? 'Показать' : ''; }, get go() { return lureGo(); }, f: () => G.elves.length >= 12, r: { food: 30 } },
  { t: 'Повергните вожака чужаков', h: 'Отряд от четырёх врагов ведёт вожак: в набеге он подписан именем. Коснитесь его, чтобы увидеть здоровье. Когда он погибнет, многие побегут, а следующий набег придёт на месяц позже.\nПомогут оружие, Дозорное древо, «Тревога» и песня дозору.', f: () => { if (G.qb == null) G.qb = G.st.boss || 0; return (G.st.boss || 0) > G.qb; }, r: { fame: 3 } },
  { t: 'Изучите четвёртую ступень Песни роста', get h() { return `Без неё Мировое древо не вырастет.\nСтупень сейчас: ${G.lv.grow}.`; }, b: 'Показать узел', get go() { return 'node:grow:' + (G.lv.grow + 1); }, f: () => G.lv.grow > 3, r: { mana: 60 } },
  { t: 'Соберите пятнадцать эльфов', get h() { return `Мировому древу нужно восемнадцать голосов.\nЭльфов сейчас: ${G.elves.length}. ${lure()}`; }, get b() { return lureGo() ? 'Показать' : ''; }, get go() { return lureGo(); }, f: () => G.elves.length >= 15, r: { food: 30 } },
  { t: 'Соберите восемнадцать голосов', get h() { return `Столько певцов нужно Мировому древу.\nЭльфов сейчас: ${G.elves.length}. ${lure()}`; }, get b() { return lureGo() ? 'Показать' : ''; }, get go() { return lureGo(); }, f: () => G.elves.length >= 18, r: { food: 40 } },
  { t: 'Вырастите Мировое древо', get h() { return `Это главная песня рощи. Нужны ${G && G.lv.grow < 4 ? 'четвёртая ступень Песни роста, ' : ''}21 дерево рядом и хор из 18 эльфов${G && G.elves.length < 18 ? `, сейчас их ${G.elves.length}` : ''}. Готовьтесь к осаде.`; }, f: () => G.won, r: {} }
];

/* место задания о кузне: в старых партиях, прошедших его, счёт сдвигается на одно */
const FORGE_Q = QUESTS.findIndex(q => /кузню/.test(q.t));

/* ---------- Шаг симуляции ---------- */
function step(dt) {
  if (G.over || G.ask) return;
  if (!G.nt0) { count(); G.nt0 = G.nt; }
  const ct = dt / PACE; G.t += ct; if (G.rain > 0) G.rain -= ct;
  rise(dt); for (const e of G.elves.slice()) updElf(e, dt);
  choirs(dt);
  for (const a of G.animals.slice()) updAnimal(a, dt);
  for (const f of G.foes.slice()) if (!f.dead) updFoe(f, dt);
  for (const u of G.ents.slice()) { u.pc = (u.pc || 0) - dt; u.cd -= dt; u.mv = 0; u.life -= ct; if (u.hp <= 0) { G.ents = G.ents.filter(q => q !== u); say(u.s === 'demon' ? 'Демон пал.' : 'Древень пал.', 'bad', u.x, u.y); continue; } if (hook('entStep', u, dt)) continue; if (u.s === 'demon') { if (u.life <= 0) { G.ents = G.ents.filter(q => q !== u); if (rnd() < (.3 + G.taint / 200) * MODS.kids.peace()) { spawnFoe('demon', u); say('Демон вышел из-под власти и напал на рощу!', 'raid', u.x, u.y); } else { FX.push({ k: 'puff', x: u.x, y: u.y }); say('Срок службы демона кончился. Он ушёл.', ''); } continue; } brawl(u, 38, dt, 40); continue; } if (u.life <= 0 && !G.foes.length) { const i = ix(u.x | 0, u.y | 0); G.ents = G.ents.filter(q => q !== u); if (bare(i)) G.tree[i] = { s: u.s, g: 1.5, hp: 1 }; continue; } brawl(u, 26, dt, 40); }
  const E = []; for (const e of G.elves) if (!(e.mv || e.singing || e.zz)) E.push(e); for (let i = 1; i < E.length; i++) { const a = E[i]; for (let j = 0; j < i; j++) { const b = E[j], x = a.x - b.x, y = a.y - b.y; if (x >= .62 || x <= -.62 || y >= .62 || y <= -.62) continue; const d = Math.hypot(x, y); if (d < .62) { const k = d > .01 ? dt * .5 / d : 0, X = a.x + (x * k || dt), Y = a.y + y * k; if (pass(X | 0, Y | 0)) { a.x = X; a.y = Y; } } } }
  for (const b of G.blds) {
    if (b.k === 'tower' && b.st === 'done') { const c = ctr(b); b.cd = (b.cd || 0) - dt * (G.foes.length ? MODS.tune.tow(c) : 1); if (b.cd <= 0 && G.foes.length) { const tr = b.tier || 1; let f = null, d = 6 + 2 * tr; for (const q of G.foes) if (mayHit(q)) { const l = Math.hypot(q.x - c.x, q.y - c.y); if (l < d) { d = l; f = q; } } if (f) { b.cd = G.lv.thorn > 3 ? .8 : 1.6; FX.push({ k: 'arrow', x: c.x, y: c.y - 1.2 - 1.3 * tr, X: f.x, Y: f.y - .3 }); hurtFoe(f, (5 + 4 * tr) * (G.lv.thorn > 1 ? 1.15 : 1)); } } }
  }
  each('step', dt); G.acc = (G.acc || 0) + dt; if (G.acc >= .5) { const q = G.acc; G.acc = 0; slow(q / PACE); }
  G.wv = WV; // счёт перемен в стенах нужен после загрузки: иначе все идущие разом сменят дорогу
}
const shady = i => { const x = i % N, y = i / N | 0; for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) if (inb(x + a, y + b)) { const j = ix(x + a, y + b); if ((G.tree[j] && G.tree[j].g >= 1) || occ[j]) return true; } return false; };
/* погода: дождь поит сад, гроза поджигает, туман прячет врага, метель гонит под крышу */
function weather(m) {
  const s = season(), r = rnd(), D = DAY / MONTH_DAYS, dry = G.bad && G.bad.on === 'drought'; G.wx = null; if (year() < 2 && m < 3) return;
  const at = G.t + rnd() * DAY * .5, set = (k, d) => { G.wx = { k, a: at, u: at + d * D, on: 0 }; };
  if (s < 3 && !dry) { if (s === 1 && r > .92) return set('storm', 5); if (s === 2 && r > .8) return set('fog', 6); if (r < [.35, .22, .45][s]) set('rain', 4 + ri(7)); } else if (s === 3 && r < .3) set('snow', 5); else if (dry && r > .88) set('storm', 4);
}
function weatherTick() {
  const w = G.wx; if (!w) return; if (G.t > w.u) { G.wx = null; return; }
  if (!w.on && G.t > w.a) { w.on = 1; if (w.k === 'rain') G.rain = Math.max(G.rain, w.u - G.t); if (w.k === 'snow') (year() < 3 ? say : jot)('Метель. Скорость в саду: −50%. Без крыши холодно.', ...(year() < 3 ? ['warn'] : [])); if (w.k === 'fog') say('Туман. Дальность стрельбы: 4 клетки вместо 6. Врагов видно позже.', '');
    if (w.k === 'storm') { const l = []; G.tree.forEach((t, i) => { if (t && t.g >= 1 && !t.anc && !t.mem && !occ[i]) l.push(i); }); if (l.length) { const i = pick(l); G.tree[i].f = 1; w.fire = G.t + 9; say('Гроза. Молния ударила в дерево!', 'alert', i % N, i / N | 0); } } }
  if (w.fire && G.t > w.fire) { w.fire = 0; G.rain = Math.max(G.rain, w.u - G.t); }
}
const fog = () => G.wx && G.wx.on && G.wx.k === 'fog', snowy = () => G.wx && G.wx.on && G.wx.k === 'snow';
function newMonth(m) {
  weather(m); if (typeof STORY !== 'undefined') STORY.month(m); each('month', m);
  if (foodMonths() < 1 && !(G.hungry > G.t)) { G.hungry = G.t + DAY * 2; say(G.food < 1 ? 'Закрома пусты. Скоро начнётся голод.' : 'Еды осталось меньше чем на месяц.', 'alert'); }
  const y = year();
  if (m === 1) { G.bad = null; G.fame = Math.max(0, G.fame - 3); G.hate.lumber = Math.max(0, G.hate.lumber - 5); G.hate.goblin = Math.max(0, G.hate.goblin - 10); if (typeof WORLD !== 'undefined') WORLD.newYear(); }
  if (m === 4 && y > 2 && rnd() < 1 / 6 + (y > 8 ? .08 : 0)) { G.bad = { k: rnd() < .55 ? 'drought' : 'frost', on: '' }; if (G.bad.k === 'drought') { G.bad.on = 'drought'; G.st.bad = (G.st.bad || 0) + 1; say('Летом будет засуха. Урожай колоса: −60%, ягод: −50%. Помогут грибы и ритуал дождя.', 'warn'); } }
  if (m === 7 && G.bad && G.bad.k === 'frost') say('В 8-м месяце ударит ранний мороз. Урожай колоса: −55%. Его можно снять раньше, незрелым.', 'warn');
  if (m === 8 && G.bad && G.bad.k === 'frost') { G.bad.on = 'frost'; G.st.bad = (G.st.bad || 0) + 1; say('Ранний мороз. Урожай колоса: −55%.', 'bad'); }
  if (m === 9) G.bad && (G.bad.on = G.bad.k === 'drought' ? '' : G.bad.on);
  if (m === 7 || m === 8) { const n = G.crop.filter(c => c && c.k === 'grain' && c.g > .5).length; if (n && m === 8 && !EV()) say('Пора убирать колос. В 10-м месяце несобранное погибнет.', 'warn'); }
  if (m === 8) { let n = 0; for (const t of G.tree) if (t && t.s === 'apple' && t.g >= 1) n++; if (n) { const f = Math.min(n * 12, G.elves.length * 60) * MODS.years.mast(); addFood('fruit', f); say(`Яблони отдали урожай: ${Math.round(f)} еды.`, 'good'); } }
  if (m === 10 && !EV()) { let n = 0; for (const [i, c] of G.crop.entries()) if (c && c.g >= 0 && CROPS[c.k].cold && !MODS.garden.warm(i)) { if (c.g >= .9) n++; c.g = -1; c.e = 0; } if (n) say(`Мороз погубил неубранное, клеток: ${n}.`, 'bad'); }
  // пленники едят, без еды слабеют
  for (const z of G.capt.slice()) if (!z.n) { const got = takeFood(5); z.hg = got < 4.5 ? (z.hg || 0) + 1 : 0; if (z.hg > 2) { G.capt = G.capt.filter(q => q !== z); if (MODS.meat) MODS.meat.body(z); say(`${FOE[z.k].n} умер в плену от голода. Скверна +1.`, 'bad', z.x, z.y); G.taint = Math.min(100, G.taint + 1); } }
  // зима без крыши
  if (cold()) for (const e of G.elves) if (!e.home && !e.down) { e.hp = Math.max(12, e.hp - 14); feel(e, 'Замерзаю без крыши', -6, 1.5); if (m === 11) say(`${e.n} зимует без крыши. Здоровье −14 каждый месяц. Нужен дом.`, 'warn', e.x, e.y); }
  if (m === 2 && !G.crop.some(c => c)) say('Пора сеять, а грядок нет. Посадите колос, иначе зимой будет голод.', 'alert');
  // корм ручным зверям
  for (const a of G.animals.slice()) if (a.tame) { const f = a.k === 'wolf' ? 3 : a.k === 'bear' ? (cold() && m !== 1 ? 0 : 5) : cold() && m !== 1 ? { hare: 1, deer: 2 }[a.k] || 0 : 0; if (f && takeFood(f) < f * .9) { if (rnd() < .4) { a.tame = 0; a.p = 0; say(`${aName(a)} ${fem(a) ? 'ушла' : 'ушёл'}: кормить нечем.`, 'bad', a.x, a.y); think('Отпустили голодного друга', -3, 2); } } }
}
function slow(dt) {
  const mi = Math.floor(G.t / DAY); if (G.mi == null) G.mi = mi; if (mi > G.mi) { G.mi = mi; newMonth(mi % 12 + 1); relMonth(mi % 12 + 1); } relTick(dt); weatherTick(); each('slow', dt);
  { const over = Math.max(0, G.food - foodCap()) / Math.max(1, G.food), chill = cold() ? .5 : 1, cel = done('cellar').length ? .7 : 1, owl = G.animals.some(a => a.tame && a.k === 'owl') ? .8 : 1; for (const k in G.pan) G.pan[k] *= 1 - ROT[k] * MODS.years.rot() * chill * (MODS.ring.dew() ? .2 : 1) * MODS.crown.cool(Math.max(.5, cel * owl * MODS.room.cool())) * (1 + 8 * over) * dt / DAY; sumFood(); }
  const s = season(), tg = (G.lv.grow > 0 ? 1.5 : 1) * [1.4, 1.2, .9, .5][s] * (G.rain > 0 ? 1.3 : 1) * gloom() * hmul('woods'), dew = MODS.ring.dew() ? .5 : 1, fire = [];
  const TR = G.tree, CR = G.crop, own = MODS.room.trunk, seed = dt * .00048, old = dt / (DAY * 180);
  for (let i = 0; i < NN; i++) {
    const t = TR[i]; if (t && !t.o) {
      if (t.g < 1 && own(i)) { /* ствол стены растёт только от песни */ } else if (t.g < 1) t.g = Math.min(1, t.g + dt * dew * Math.min(2.5, tg * (t.care > G.t ? 1.5 : 1))  * (t.n ? 1.3 : 1) * (.85 + (i * 7919 % 97) / 320) / SPECIES[t.s].grow); else if (t.g < 2) t.g += old;
      if (t.f) { if (G.rain > 0) t.f = 0; else { fire.push(i); t.f += dt; if (rnd() < dt * .022) { const n = i + pick([1, -1, N, -N, N + 1, N - 1]); if (G.tree[n] && !G.tree[n].f && G.tree[n].g > .3) G.tree[n].f = 1; } if (t.f > 28) { fell(i, 1); } } }
      else if (t.g >= 1 && s !== 3 && rnd() < seed && rnd() < sprout(nearTrees(i)) / 6 * gloom()) { const n = i + pick([2, -2, 2 * N, -2 * N, N + 1, N - 1]); if (n >= 0 && n < N * N && bare(n) && Math.hypot(n % N - N / 2, (n / N | 0) - N / 2) > 9) G.tree[n] = { s: t.s, g: .03, hp: 1 }; }
    }
    const c = CR[i]; if (c && c.g >= 0 && c.g < 1) { const q = CROPS[c.k]; c.g = Math.min(1, c.g + dt / (q.days * DAY) * MODS.tbeast.crop() * (typeof WORLD !== 'undefined' ? WORLD.warm() : 1) * (s === 3 && !(c.g >= 1) ? q.winter || 1 : 1) * (G.rain > 0 ? 1.15 : 1) * (q.shade && !shady(i) ? .35 : 1)); }
  }
  G.fire = fire; count();
  G.seeds += dt * Math.sqrt(G.nt) * .0006 + dt * .004 * G.animals.filter(a => a.tame && a.k === 'deer').length; G.seeds = Math.min(99, G.seeds);
  G.mana = Math.max(G.mana, 0); addMana(dt * manaSrc() * MANA_IN * (G.lv.moon > 3 ? 2 : 1)); G.know += dt * .03 * G.animals.filter(a => a.tame && a.k === 'owl').length;
  G.th = G.th.filter(t => t.u > G.t); G.taint = Math.max(0, G.taint - (hook('foul') ? 0 : dt) / DAY); if (G.gore > 0) G.gore -= dt;
  for (const b of G.blds) {
    if (b.k === 'room') { if (b.st === 'done' && !G.foes.length) b.hp = Math.min(b.mh || 300, b.hp + dt * .5); continue; }
    if (b.st === 'grow' && cells(b.k, b.x, b.y).every(([x, y]) => { const t = G.tree[ix(x, y)]; return t && t.g >= 1 && !t.f; })) { if (BUILD[b.k].mana) { if (G.mana < BUILD[b.k].mana) { b.wm = 1; continue; } G.mana -= BUILD[b.k].mana; } b.wm = 0; b.st = 'sing'; const m = {}; for (const [x, y] of cells(b.k, b.x, b.y)) { const q = G.tree[ix(x, y)].s; m[q] = (m[q] || 0) + 1; } b.sp = Object.keys(m).sort((p, q) => m[q] - m[p])[0]; }
    else if (b.st === 'sing' && !cells(b.k, b.x, b.y).every(([x, y]) => G.tree[ix(x, y)])) b.st = 'grow';
    if (b.st === 'done' && !G.foes.length) b.hp = Math.min(b.mh || bInfo(b).hp, b.hp + dt * .5);
  }
  const yr = dateOf(G.t).y; if (yr > (G.yr || 1)) { G.yr = yr; for (const e of G.elves) e.age++; for (const g of G.gone) g.e.age++; jot(`Начался год ${yr}.`); }
  // набеги
  const owl = G.animals.some(a => a.tame && a.k === 'owl') ? 45 : quirk('ears') ? 34 : done('tower').length ? 26 : 18;
  if (!G.notch && G.t > G.raidT - DAY * 3 && !G.foes.length) { G.notch = 1; say(G.who === 'lumber' ? `Зарубки на опушке: люди метят деревья. Ждите их ${MODS.trace.whenRaid()}.` : `Гоблины считали ваши закрома. Ждите их ${MODS.trace.whenRaid()}.`, 'warn'); }
  if (!G.warned && G.t > G.raidT - (fog() ? owl * .4 : owl) && !G.foes.length) { G.warned = 1; say(owl > 40 ? 'Сова видит чужаков за лесом. Скоро нападение.' : owl > 30 ? 'Дом слышит чужие шаги. Скоро нападение.' : owl > 20 ? 'С Дозорного древа видят чужаков. Скоро нападение.' : 'Птицы смолкли. Кто-то идёт к роще.', 'warn'); }
  if (G.t > G.raidT && !G.foes.length) { G.raidT = 1e12; raid(0); }
  // странники
  if (G.t > G.wand && askFree()) { G.wand = G.t + DAY * (G.elves.length < 5 ? 5 + rnd() * 4 : 8 + rnd() * 6); const m = G.elves.reduce((a, e) => a + e.mood, 0) / G.elves.length; if (!MODS.wild.guest() && m > 42 && !G.foes.length) visitor(); else G.wand = Math.min(G.wand, G.t + DAY * 2); }
  if (G.t > G.ev && askFree() && !G.foes.length && !G.rit) { G.ev = G.t + DAY * (teller().ev[0] + rnd() * teller().ev[1]); const st = typeof STORY !== 'undefined' && rnd() < .75 ? STORY.next() : ''; let l = Object.keys(ASK).filter(k => k !== G.le && !ASK[k].x && (!ASK[k].c || ASK[k].c())); if (beds() < G.elves.length + 1) l = l.filter(k => k !== 'fugitives'); if (st) { STORY.used(st); G.ask = G.le = st; } else G.ask = G.le = pick(l); FX.push({ k: 'ask' }); }
  if (rnd() < dt * .0012 && G.animals.filter(a => !a.tame).length < 9) { const p = N > 64 ? spot(22, 31) : edge(); mkAnimal(pick(['hare', 'hare', 'deer', 'deer', 'owl', 'wolf', 'bear']), p.x, p.y); }
  const Q = QUESTS[G.quest], late = Q && !Q.f() && Q.late && Q.late(); if (late) { if (late !== 1) say(late, 'warn'); G.quest++; } else if (Q && Q.f()) { for (const k in Q.r) k === 'food' ? addFood('wild', Q.r[k]) : k === 'bar1' ? G.bar[1] += Q.r[k] : G[k] = k === 'fame' ? Math.min(100, G.fame + Q.r[k]) : (G[k] || 0) + Q.r[k]; const nm = { seeds: 'к семенам', food: 'к еде', mana: 'к мане', know: 'к знаниям', fame: 'к славе', stone_n: 'к глыбам камня', bar1: 'к болотным слиткам' }; say(`Цель выполнена: «${Q.t}».${Object.keys(Q.r).map(k => ` +${Q.r[k]} ${nm[k]}`).join('')}`, 'good'); G.quest++; }
}
function migrate(o) { // партии первой версии продолжаются по новым правилам
  if (o.v === 2) { Object.assign(o, { v: 3, pan: { grain: o.food }, rat: 1, harv: 1, fame: 0, hate: { lumber: 0, goblin: 0 }, bad: null, who: 'lumber', lostT: -1e9, diff: { .6: .8, 1.3: 1.3, 2.4: 1.9 }[o.diff] || 1.3, foes: [], siege: 0, raidT: Math.max(o.raidT, o.t + DAY * 4), ev: o.t + DAY * 4, wand: o.t + DAY * 5 }); for (const e of o.elves) { e.mal = 0; e.ra = 1; e.job = null; } o.th = []; o.quest = 0; }
  if (o.v === 3) { Object.assign(o, { v: 4, bond: null, why: '', gone: [], vis: null }); for (const e of o.elves) Object.assign(e, { ag: e.age < 150 ? 0 : e.age < 500 ? 1 : 2, past: '', came: -1e9, op: {}, gr: [], tt: [], mate: 0 }); }
  if (o.v === 5) o.v = 6;
  if (o.v === 4) { // эльфы вспоминают песни прежней жизни
    o.v = 6; o.st.learn = Object.values(o.lv).reduce((a, b) => a + b, 0); const all = [...o.elves, ...o.gone.map(g => g.e), ...(o.vis ? [o.vis] : [])]; for (const e of all) e.kn = lore(e);
    const k = pool(o.elves), got = Object.keys(k).filter(b => k[b] > o.lv[b]); for (const b of got) o.lv[b] = k[b]; if (got.length) o.memo = `Эльфы вспомнили песни прежней жизни: ${got.map(b => `${BRANCH[b].n}, ступень ${k[b]}`).join('; ')}.`;
  }
  return o;
}
const everyone1 = () => [...G.elves, ...G.gone.map(g => g.e)];
function load(o) { setN(Math.round(Math.sqrt(o.gr.length))); G = migrate(o); if (G.rit && !byId(G.blds, G.rit.b)) stopRitual(); const wv = G.wv; for (const e of [...G.elves, ...G.gone.map(g => g.e), ...(G.vis ? [G.vis] : [])]) for (const w in WORK) if (e.sk[w] == null) { e.sk[w] = 1 + (e.id * 7 + w.length) % 4 + e.ag; e.pr[w] = 1; } for (const e of everyone1()) if (e.mate && !byId(everyone1(), e.mate)) e.mate = e.apart = 0; each('init', G); for (const a of G.animals) if (SEXED[a.k] && a.f == null) a.f = fem(a) ? 1 : 0; each('loaded', G); reocc(); if (wv) WV = wv; FX = []; count(); sumFood(); if (!G.gd3) { G.gd3 = 1; if (!G.elves.some(e => e.pr.guard === 3)) { const e = G.elves.slice().sort((a, b) => b.sk.guard - a.sk.guard)[0]; if (e && e.pr.guard > 0) e.pr.guard = 3; } for (const e of everyone1()) { const l = e.tt.filter(t => !t.loss && t.u > G.t && /^(Горе|Смерть друга): /.test(t.t)); if (l.length > 1) { e.tt = e.tt.filter(t => !l.includes(t)); for (const t of l) grieve(e, t.t.split(': ')[1], t.v, (t.u - G.t) / DAY, t.t.split(': ')[0]); } } } if (G.memo) { G.log.unshift({ d: day(), a: G.t, t: G.memo, c: 'good' }); } }
const fxTake = () => { const f = FX; FX = []; return f; };
if (typeof module !== 'undefined') module.exports = { addSong, fem, aName, aText, mkAnimal, rankAt, choirPay, MODS, WORK, give, hurtElf, updFoe, hitDmg, dmgPlus, raid, find, SPELL, cast, knows, release, ASK, weather, cant, power,  get G() { return G; }, newGame, step, build, canBuild, plot, plantGrove, ritual, rankOk, learn, tameOk, answer, load, fxTake, beds, foodCap, day, done, cells, manaCap, get N() { return N; }, setN, NEWN, DAY, COST, BUILD, RITUAL, ANIMAL, moodOf, free, bare, PV, DV, PB, pathK, go, choose, ix, season, upNeed, month, year, foodMonths, addFood, hurtFoe, waits, onTree, command, callChoir, sites, power, eatBan, setCrop, pool, lore, candidates, settle, opin, grudge, rel, feel, duel, snap, relMonth, costOf, BOND, WHY, PAST, die, visitor, mkElf, slow, perform, leave, unite, get foodAhead() { return foodAhead; }, eatCapt, offer, menace, called };
