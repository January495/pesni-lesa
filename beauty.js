/* Красота двора, образы, вечера песни, лоза и вино, праздники. Всё состояние в G.bty и e.bty. */
{
const QN = ['кривое', 'простое', 'ладное', 'дивное'], QV = [-2, 1, 2, 4], CAP = 12, WARE = 60, COSTM = 5;
const B = () => G.bty, eb = e => e.bty || (e.bty = { th: [] });
const nom = (e, m, f) => (e && e.f ? f : m);
/* родительный падеж имени */
const gen = (n, f) => f ? /а$/.test(n) ? n.slice(0, -1) + (/[гкхжшчщ]а$/.test(n) ? 'и' : 'ы') : /ь$/.test(n) ? n.slice(0, -1) + 'и' : n : /ь$/.test(n) ? n.slice(0, -1) + 'я' : /[бвгджзклмнпрстфхцчшщ]$/.test(n) ? n + 'а' : n;
const femOf = n => (NAMES.find(q => q[0] === n) || [0, 0])[1];

/* ---------- Лоза: многолетняя, зрелость считает этот модуль, поэтому days огромный ---------- */
CROPS.vine = { n: 'Лоза', days: 1e9, y: 1.8, m: [1, 6], rot: 0, w: [2.4, 2.8], dry: .5, tip: 'Сажают один раз, дальше живёт сама.\nПосадка: с 1-го по 6-й месяц.\nВиноград: со второго года, в 10-м месяце.\nВина с клетки: около 1,8 при полном уходе.\nВино делают в винодельне или в Корневом погребе.' };

/* ---------- Сюжеты ---------- */
/* w: вес сюжета. a: образы, s: песни, w0: имена вина. {n} имя, {g} имя в родительном, {o} второе имя, {b} здание, [м|ж] по полу {n} */
const TALE = {
  death: { w: 10, a: ['Гибель {g}, вид с лучшей стороны', '{n} отказывается вставать', 'Здесь [был|была] {n}. Было лучше', 'Небо, которое не извинилось', 'Последний упрёк {g}', 'Место, где стало слишком просторно', 'Тысяча лет, обрезанная снизу', '{n} уже не спорит'],
    s: ['Колыбельная для {g}', 'Пустое место в хоре', 'Кому теперь возражать', 'Песня, которую {n} [испортил бы|испортила бы]', 'Тише, корни слушают'], w0: ['Год без {g}', 'Год, когда теней стало меньше', 'Год, который мы не простили'] },
  meal: { w: 8, a: ['Ужин, о котором не спрашивают', 'Натюрморт с опущенными глазами', 'Голод, портрет в профиль', 'Нож лежит справа', 'Мы и наши принципы, до и после'], s: ['Баллада о полной тарелке', 'Не спрашивай, что в котле', 'Песня с закрытым ртом'], w0: ['Год, о котором молчат', 'Год странного ужина', 'Год чистых тарелок'] },
  raid: { w: 6, a: ['Отбитый набег, или Уборка двора', 'Они пришли без приглашения', 'Вид чужой спины', 'Урок вежливости на опушке', 'Топоры уходят домой пешком', 'Пыль, которая считала себя войском', 'Гоблин понимает свою ошибку', 'Чужая храбрость, вид сзади', 'Бегство в девяти оттенках зелёного', 'Стрела знает адрес'],
    s: ['Марш чужих пяток', 'Топор забыл дорогу', 'Вы наступили на незабудку', 'Идите, откуда росли', 'Ода меткости, негромкая'], w0: ['Год чужих спин', 'Год брошенных топоров', 'Год невежливых гостей', 'Год коротких визитов', 'Год затоптанных незабудок', 'Год быстрых ног'] },
  loss: { w: 6, a: ['Чужие руки в наших закромах', 'Пустая полка, вид спереди', 'Долг, который запомнят', 'Поражение, увиденное издали', 'Следы сапог на мху'], s: ['Они унесли даже корзину', 'Список украденного, в рифму', 'Мы вернёмся к этому разговору'], w0: ['Год пустых полок', 'Год сапог на мху', 'Год неоплаченного долга'] },
  home: { w: 5, a: ['Первый дом, пока без сквозняков', 'Крыша как уступка погоде', 'Дерево соглашается нас терпеть'], s: ['Теперь у дождя есть конкурент', 'Две комнаты и вечность'], w0: ['Год первой крыши'] },
  build: { w: 5, a: ['{b} до того, как там намусорили', '{b}. Мы вежливо попросили', 'Как росло: {b}', 'Терпение ствола', 'Плотник смотрит и плачет', 'Ни одного гвоздя', '{b} глазами завистливого гнома', 'Архитектура для тех, кто умеет ждать'],
    s: ['Гвоздь нам не нужен', 'Спето на века, проверим', 'Дуб сказал да', 'Стены, которые подпевали'], w0: ['Год большой песни', 'Год сговорчивых дубов', 'Год высоких крыш', 'Год, когда деревья встали как просили'] },
  star: { w: 5, a: ['Звезда, упавшая удачно', 'Небо роняет лишнее', 'Свет под водой и наши лица, в основном лица'], s: ['Подарок без записки', 'Небо обронило, мы подняли'], w0: ['Год упавшей звезды', 'Год щедрого неба'] },
  duel: { w: 4, a: ['{n} берёт ноту, {o} берёт паузу', 'Спор двух горл', '{o} ещё не знает, чем кончится', 'Победа {g} в среднем регистре'], s: ['Кто громче, тот и прав', 'Дуэль для двух самолюбий'], w0: ['Год двух упрямых голосов', 'Год взятой ноты'] },
  drought: { w: 4, a: ['Ручей в худшем своём виде', 'Лето без манер', 'Туча проходит мимо и знает об этом'], s: ['Дождь, ты где воспитывался', 'Песок в горле'], w0: ['Год сухого ручья', 'Год трёх капель', 'Год гордой тучи'] },
  frost: { w: 4, a: ['Мороз пришёл к ужину первым', 'Колос, который нас не дождался', 'Иней без приглашения'], s: ['Кто звал зиму', 'Белое на золотом, некстати'], w0: ['Год раннего мороза', 'Год торопливой зимы', 'Год белого колоса'] },
  oldtree: { w: 6, a: ['Тень дерева, которого нет', 'Тысяча лет и одно мгновение', '{n}, каким мы его не ценили'], s: ['Прощание с терпеливым деревом', '{n} больше не шумит'], w0: ['Год упавшего великана', 'Год лишнего света'] },
  join: { w: 3, a: ['{n} у опушки, ещё в чужом плаще', 'Прибытие {g}: мох примят', 'Новое лицо, старые привычки', '{n} хвалит наш ручей недостаточно', 'Гость, который остался'], s: ['Ещё один голос, увы, высокий', '{n} [принёс|принесла] свою ложку', 'Подвиньтесь на одну вечность'], w0: ['Год новых лиц', 'Год чужого плаща', 'Год лишней ложки'] },
  pair: { w: 4, a: ['{n} и {o} делят одну тень', 'Полтора года взглядов', 'Двое нашли, на кого смотреть'], s: ['Наконец-то вы заметили', 'Одна тень на двоих'], w0: ['Год одной тени на двоих', 'Год долгих взглядов'] },
  quiet: { w: 4, a: ['Ромашка в три четверти', 'Фиалка думает обо мне', 'Мох, каким его не видят гномы', 'Автопортрет без лишней скромности', 'Роса до того, как её стряхнули', 'Лист, с которым мы знакомы лично', 'Бабочка уходит от разговора', 'Портрет ветра, по памяти', 'Сон корня', 'Куст, переживший три империи', 'Улитка спешит', 'Одуванчик накануне', 'Полдень, гномам вход закрыт', 'Семя перед важным решением', 'Гусеница и её планы', 'Незабудка вспомнила', 'Шмель превышает полномочия', 'Лужа, льстящая луне', 'Папоротник разворачивается к лучшим', 'Крапива, тоже чья-то любовь', 'Семьдесят лет, или Человек целиком', 'Ландыш не раздаёт автографов', 'Паутина, работа скромной коллеги', 'Гриб, который знал меру'],
    s: ['Жалоба на громкий дождь', 'Ода собственной тени', 'Ромашка превыше царств', 'Комар, ты не в хоре', 'Двести куплетов о листе', 'Утро, начни сначала', 'Мох помнит вежливых', 'Гномы копают, мы цветём', 'Луна сегодня в моём вкусе', 'Песня для одной улитки', 'Не дыши на лилию', 'Ручей повторяет за мной', 'Люди приходят и проходят', 'Скучно только смертным'],
    w0: ['Год, когда ничего не случилось. Лучший из лет', 'Год удачных ромашек', 'Год длинных теней', 'Год ленивых шмелей', 'Год тихого ручья', 'Год особенно хорошего мха', 'Год без единого гостя', 'Год поздних одуванчиков', 'Год хорошо выспавшихся сов', 'Год одинокой улитки'] }
};
const ANSW = ['То же событие, но без вранья', 'Как было на самом деле', 'Поправка к чужому вдохновению', 'Уточнение в трёх ветвях', 'Мой профиль, для сравнения', 'Автор прошлого образа, вид снизу', 'Я не держу зла. Вот оно, отдельно стоит', 'Свидетель вспомнил всё', 'Возражение, расцветает в мае'];
const OLDS = ['Девять ив и одна обида', 'Песня о ручье, длинная редакция', 'Серебряный мох', 'Когда мир был вежливее', 'Прогулка вокруг дуба, за сто лет', 'Луна в чужом саду', 'Сестра тумана', 'Лето, четвёртое тысячелетие', 'Я видел горы ещё холмами', 'Венок для старой рощи', 'Танец опавшей листвы', 'Кто трогал мою арфу', 'Рассвет для избранных', 'Тень олова и тень листа', 'Колыбельная для желудя', 'Танцы на спине кита', 'Семь поклонов воде', 'Берёза у чужого порога', 'Возвращение аиста', 'Осень в две свирели', 'Перстень из травы', 'Прощальная, шестая по счёту', 'Песня без припева и надежды', 'Звон над белой заводью'];
/* что изображено, по качеству */
const SHOW = [
  ['Ветви торчат в разные стороны.', 'Больше всего это похоже на куст.', 'Даже белка обходит это стороной.', 'Свет падает не туда, куда надо.', 'Автор доволен, остальные молчат.'],
  ['Простая и честная работа.', 'Узнать можно, восхищаться нечем.', 'Свет ровный, ветви на месте.', 'Ничего лишнего и ничего особенного.', 'Гномы назвали бы это шедевром.'],
  ['На закате ветви светятся изнутри.', 'Мимо не проходят, многие возвращаются.', 'Листья поворачиваются вслед за смотрящим.', 'Вечером здесь стоит очередь.', 'Свет мягко лежит на ветвях.'],
  ['Даже птицы замолкают, подлетая сюда.', 'Глядя на это, эльф поднимает бровь.', 'Ветви цветут в такт дыханию.', 'Ради такого стоит жить вечно.', 'Свет не гаснет даже в новолуние.']];
const LOOK = [
  ['Смотрю третий раз. Не помогает.', 'Очень смело. Даже слишком.', 'Это задумано или само выросло?', 'Куст рядом и то красивее.', 'Скажу автору, что было темно.'],
  ['Мило. Для первого раза.', 'Левая ветвь удалась.', 'Я бы сделал тоньше. Но не делал.', 'Гному такое только снится.', 'Стоит ровно. Уже хорошо.'],
  ['Четвёртый раз за утро сюда прихожу.', 'Хорошо. Но вслух не повторю.', 'Свет почти такой же умный, как я.', 'Ради этого мы и терпим зиму.', 'Хорошо. Даже досадно.'],
  ['Молчи. Просто стой и смотри.', 'Триста лет ждал. Не зря.', 'Одна такая ветвь дороже королевства.', 'Мне нужно присесть.', 'Пусть горы рухнут, а это стоит.']];
const LOOKF = { 'Я бы сделал тоньше. Но не делал.': 'Я бы сделала тоньше. Но не делала.', 'Триста лет ждал. Не зря.': 'Триста лет ждала. Не зря.' };
/* {n} автор, {t} название, [м|ж] по автору */
const MADE = [
  ['{n} [показал|показала] образ «{t}». Вышло криво.', 'Новый образ «{t}» вышел кривым. Автор {n}.', '{n} [снял|сняла] покрывало с образа «{t}». Работа кривая.', 'В саду стоит кривой образ «{t}». Автор {n}.'],
  ['Новый образ в саду: «{t}». Автор {n}. Работа простая.', '{n} [закончил|закончила] «{t}». Работа простая, без позора.', '«{t}» стоит в саду. {n} ждёт похвалы за простую работу.', '{n} [вырастил|вырастила] простой образ «{t}».'],
  ['{n} [вырастил|вырастила] «{t}». Ладная работа, к ней уже ходят.', 'Новый образ: «{t}». Автор {n}. Работа ладная.', '«{t}» готов. Работа ладная, и {n} этим гордится.', '{n} [показал|показала] ладный образ «{t}». Возражений нет.'],
  ['{n} [закончил|закончила] «{t}». Дивная вещь, роща замолчала.', '«{t}»: дивный образ. Автор {n}.', '{n} [отошёл|отошла] от образа «{t}». Поправлять нечего, он дивный.']];
const SUNG = [
  ['Спели «{t}». Песня вышла кривой.', 'Прозвучала кривая песня «{t}».', 'Спели «{t}». Все хлопали, когда она кончилась.'],
  ['Вечер песни: «{t}». Дослушали до конца.', 'У Сердца пели «{t}». Простая песня и хороший закат.', 'Спели «{t}». Простая, но складная песня.', '«{t}» звучала у Сердца. Слушать было приятно.'],
  ['Вечер песни: «{t}». Ладная песня всем понравилась.', 'Пели «{t}». Рядом сидели даже те, кто в ссоре.', '«{t}» у Сердца рощи. Послушать вышли и олени.'],
  ['Вечер песни: «{t}». Дивная песня, никто не встал.', 'Спели «{t}». Такую дивную песню запомнят навсегда.']];
/* строка из набора, но не та же, что в прошлый раз */
const said = {}; const vary = (l, e, t) => { let i = ri(l.length); if (said[l[0]] === i) i = (i + 1) % l.length; said[l[0]] = i; return fill(l[i], e || {}).replace('{t}', t); };

const fill = (t, q) => t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => q.f ? f : m).replace(/\{n\}/g, q.n || 'Никто').replace(/\{g\}/g, gen(q.n || 'Никто', q.f)).replace(/\{o\}/g, q.o || 'соперник').replace(/\{b\}/g, q.b || 'Дом');
/* название, которого ещё не было */
function title(k, part, q) { const l = TALE[k][part].map(t => fill(t, q || {})).filter(t => !B().used.includes(t)); if (!l.length) return ''; const t = pick(l); B().used.push(t); return t; }
function anyTitle(l) { const f = l.filter(t => !B().used.includes(t)); let t = f.length ? pick(f) : ''; if (!t) for (let i = 2; !t; i++) { const q = `${pick(l)}, ${['', '', 'вторая', 'третья', 'четвёртая'][i] || i + '-я'} попытка`; if (!B().used.includes(q)) t = q; } B().used.push(t); return t; }

/* ---------- Память о событиях: читаем летопись ---------- */
function tale(k, o) { const T = B().tales; if (T.length && k !== 'death' && T.some(t => t.k === k && t.n === o.n && t.b === o.b && (o.t || G.t) - t.t < DAY)) return; T.unshift({ k, y: dateOf(o.t || G.t).y, t: G.t, who: G.elves.map(e => e.id), ...o }); if (T.length > 60) T.pop(); }
const named = n => G.elves.find(e => e.n === n), top = w => { const l = G.elves.filter(e => !e.down); return l.length ? l.reduce((a, b) => b.sk[w] > a.sk[w] ? b : a).id : 0; };
const READ = [
  [/^Набег отбит/, () => ['raid', { hero: top('guard') }]], [/^Враги ушли с добычей/, () => ['loss', {}]],
  [/^Песня допета: (.+?)\./, m => { const k = Object.keys(BUILD).find(q => BUILD[q].n === m[1]); return !k ? 0 : BUILD[k].beds && !B().tales.some(t => t.k === 'home') ? ['home', { hero: top('sing') }] : BUILD[k].choir > 2 ? ['build', { b: m[1], hero: top('sing') }] : 0; }],
  [/^Запретная трапеза|роща съела своего/, () => ['meal', {}]], [/упала звезда|камень с неба|С неба упал|[Мм]етеорит/, () => ['star', {}]],
  [/^Песенная дуэль: (.+?) против (.+?)\. (?:Перепел|Победил)а? (.+?)\./, m => { const w = m[3], e = named(w); return ['duel', { n: w, f: femOf(w), o: m[1] === w ? m[2] : m[1], hero: e ? e.id : 0 }]; }],
  [/Летом будет засуха/, () => ['drought', {}]], [/^Ранний мороз лёг/, () => ['frost', {}]],
  [/^(.+?) больше нет\. Такого дерева/, m => ['oldtree', { n: m[1], f: +/Мать/.test(m[1]) }]],
  [/^(.+?) приш(?:ёл|ла) жить в рощу/, m => { const e = named(m[1]); return ['join', { n: m[1], f: femOf(m[1]), hero: e ? e.id : 0 }]; }],
  [/^(.+?) и (.+?) теперь пара/, m => { const e = named(m[1]); return ['pair', { n: m[1], f: femOf(m[1]), o: m[2], hero: e ? e.id : 0 }]; }]
];
function read() {
  const b = B(), to = G.t, l = []; for (const q of G.log) { if (q.a < b.last) break; if (q.a < to) l.push(q); } b.last = to;
  for (const q of l.reverse()) for (const [rx, f] of READ) { const m = rx.exec(q.t); if (m) { const r = f(m); if (r) tale(r[0], { t: q.a, ...r[1] }); break; } }
  if (G.le === 'star' && b.star !== G.ev) { b.star = G.ev; tale('star', {}); }
}

/* ---------- Мысли этого модуля: своя полка, общий потолок ---------- */
function mind(e, t, v, m, k) { const l = eb(e).th; if (k) for (let i = l.length; i--;) if (l[i].k === k) l.splice(i, 1); l.push({ t, v, u: G.t + m * DAY, k: k || '' }); }
function moods(e) {
  const b = B(), L = []; if (!b) return L; const m = b.v ? b.v.m : 0; if (m) L.push([m > 0 ? 'Красивый двор' : 'Некрасивый двор', m]);
  if (b.art.some(a => a.hero === e.id)) L.push(['Обо мне есть образ', 4]); if (b.art.some(a => a.blame === e.id)) L.push(['Образ винит меня', -6]);
  for (const t of (e.bty && e.bty.th) || []) if (t.u > G.t) L.push([t.t, Math.round(t.v)]);
  let over = L.reduce((s, q) => s + q[1], 0) - CAP; for (let i = L.length - 1; i >= 0 && over > 0; i--) if (L[i][1] > 0) { const c = Math.min(over, L[i][1]); L[i][1] -= c; over -= c; }
  return L.filter(q => q[1]);
}

/* ---------- Красота двора ---------- */
const HC = () => ctr(G.blds[0]), RAD = 9;
const worn = (n, v) => (n > 0 ? v : 0) + (n > 1 ? v * .5 : 0) + (n > 2 ? v * .25 : 0);
const qOf = a => a.q < 2 ? a.q : Math.max(1, a.q - Math.floor((G.t - a.t0) / (YEAR * 5)));
const scars = c => { let n = 0; for (const k in G.wall || {}) if (G.wall[k].sc && Math.hypot(k % N - c.x, (k / N | 0) - c.y) < RAD + 3) n++; return n; };
function beauty() {
  const c = HC(), P = [], b = B(), E = G.elves.length; let ber = 0, ap = 0, old = 0, vin = 0, fire = 0;
  for (let y = Math.max(0, c.y - RAD | 0); y <= Math.min(N - 1, c.y + RAD); y++) for (let x = Math.max(0, c.x - RAD | 0); x <= Math.min(N - 1, c.x + RAD); x++) {
    if (Math.hypot(x + .5 - c.x, y + .5 - c.y) > RAD) continue; const i = ix(x, y), t = G.tree[i], q = G.crop[i];
    if (q && q.k === 'berry' && q.g >= 0) ber++; if (q && q.k === 'vine' && q.g >= .3) vin++;
    if (t) { if (t.f) fire++; if (t.g >= 2 || t.anc) old++; else if (t.s === 'apple' && t.g >= 1) ap++; }
  }
  const add = (t, v) => { v = Math.round(v * 10) / 10; if (v) P.push([t, v]); }, plots = (n, v) => { const f = Math.min(3, n / 9), k = Math.floor(f); return worn(k, v) + (f - k) * v * [1, .5, .25, 0][k]; };
  add('Сердце рощи', G.blds[0].brk > G.t ? 1 : 3); add('Вековые деревья', worn(old, 1.5)); add('Яблони', Math.min(2, ap * .5)); add('Ягодники в цвету', plots(ber, 2)); add('Лоза', plots(vin, 1));
  add('Дом цветёт круглый год', G.blds.some(q => q.q === 'bloom' && q.st === 'done') ? 1 : 0);
  const yards = Math.max(1, Math.ceil(E / 5)), good = b.art.filter(a => a.q && !a.rm).map(a => QV[qOf(a)]).sort((p, q) => q - p).slice(0, 3 * yards).reduce((s, v) => s + v, 0), bad = Math.min(2 * yards, b.art.filter(a => !a.q && !a.rm).length);
  add(yards > 1 ? `Образы, на ${yards} двора` : 'Образы', good / yards); add('Кривые образы', bad * -2 / yards);
  add('Улица', MODS.street.pretty()); add('Пни', -worn(b.stump.filter(s => Math.hypot(s.x - c.x, s.y - c.y) < RAD).length, 3)); add('Раненые на виду', -worn(G.elves.filter(e => e.down).length, 2)); add('Пленники на виду', -worn(G.capt.length, 2)); add('Шрамы на стенах', -worn(scars(c), 1)); add('Пожар', fire ? -3 : 0);
  const D = [['Эльфийский вкус', 2], [`Эльфов: ${E}`, E / 4], ['Слава', G.fame / 20], ['Прожитые годы', Math.min(3, (year() - 1) * .2)], ['Привыкли к дивному', Math.min(3, b.art.filter(a => a.q > 2).length / 5)]].map(q => [q[0], Math.round(q[1] * 10) / 10]).filter(q => q[1]);
  const v = P.reduce((s, q) => s + q[1], 0), d = D.reduce((s, q) => s + q[1], 0);
  b.v = { b: Math.round(v * 10) / 10, d: Math.round(d * 10) / 10, m: Math.max(-6, Math.min(8, Math.round(v - d))), P, D };
}

/* ---------- Образы и песни ---------- */
const HOME = q => q.st === 'done' && BUILD[q.k] && BUILD[q.k].beds;
function place() {
  const c = HC(), b = B(), hs = G.blds.filter(HOME).map(ctr); let best = null, bs = -1e9;
  for (let y = c.y - 9 | 0; y < c.y + 10; y++) for (let x = c.x - 9 | 0; x < c.x + 10; x++) {
    if (!inb(x, y) || !inb(x, y + 2)) continue; const i = ix(x, y), d = Math.hypot(x + .5 - c.x, y + .5 - c.y); if (d < 3.6 || d > 9 || !bare(i)) continue;
    if (occ[i + N] || occ[i + 2 * N] || G.tree[i + N] || b.art.some(a => Math.hypot(a.x - x - .5, a.y - y - .8) < 1.9) || G.elves.some(e => { const w = e.bty && e.bty.wip; return w && Math.hypot(w.x - x - .5, w.y - y - .8) < 1.9; })) continue;
    let s = rnd() * 2 - d * .25; if (hs.some(h => Math.hypot(h.x - x, h.y - y) < 3.4)) s += 2; for (const o of [1, -1, N, -N]) if (G.crop[i + o]) { s += 1.2; break; }
    if (s > bs) { bs = s; best = { x: x + .5, y: y + .8 }; }
  }
  return best;
}
const quota = () => 1 + Math.floor(G.elves.length / 4);
const madeY = () => B().made[0] === year() ? B().made[1] : 0;
const fresh1 = s => s.n < (MODS.homes.lyre() ? 4 : 3) && (s.q > 0 || !s.n && !s.old); // кривую терпят один раз, на премьере
const freshS = () => B().songs.filter(fresh1).length;
const mine = (t, e) => t.hero === e.id || (t.k === 'raid' || t.k === 'death' || t.k === 'meal') && t.who.includes(e.id);
/* замысел: сюжет, название, место. song: 1 песня */
function plan(e, song) {
  const b = B(), w = eb(e), part = song ? 's' : 'a', ans = !song && w.ans && b.art.find(a => a.id === w.ans); w.ans = 0;
  const pos = song ? { x: e.x, y: e.y } : place(); if (!pos) return null;
  let o; if (ans) { const k = byId(G.elves, ans.by); o = { k: ans.k, t: anyTitle(ANSW), hero: e.id, blame: k ? k.id : 0, re: ans.t }; }
  else {
    const L = b.tales.filter(t => !t['u' + part] && G.t - t.t < YEAR * 10).map(t => [t, TALE[t.k].w * (mine(t, e) ? 3 : 1)]); L.push([{ k: 'quiet', who: [] }, 5]);
    while (!o && L.length) { let r = rnd() * L.reduce((s, q) => s + q[1], 0), i = 0; while (i < L.length - 1 && (r -= L[i][1]) > 0) i++; const t = L.splice(i, 1)[0][0], n = title(t.k, part, t); if (!n) continue; if (t.k !== 'quiet') t['u' + part] = 1; o = { k: t.k, t: n, hero: t.hero || 0, own: mine(t, e) ? 1 : 0, heavy: t.k === 'death' || t.k === 'meal' ? 1 : 0 }; }
    if (!o) o = { k: 'quiet', t: anyTitle(TALE.quiet[part]), hero: 0 };
  }
  return { ...o, s: song ? 1 : 0, p: 0, x: pos.x, y: pos.y, z: ri(5) };
}
const roll = (e, o) => { const s = Math.floor(e.sk.art) + 1 + ri(10) - 5 + (o.own ? 2 : 0); return Math.min(3, (s <= 3 ? 0 : s <= 8 ? 1 : s <= 13 ? 2 : 3) + (!o.s && MODS.calling.pth(e) === 'paint' ? 1 : 0)); };
function finish(e) {
  const b = B(), w = eb(e), o = w.wip, q = roll(e, o); w.wip = null; w.last = G.t; b.madeT = G.t; b.made = [year(), madeY() + 1]; learnSk(e, 'art', 130); if (e.ord && e.ord.k === 'art') e.ord = null;
  if (o.s) { b.songs.push({ t: o.t, q, n: 0, by: e.id, bn: e.n, y: year(), ...(MODS.calling.pth(e) === 'song' ? { sp: 1 } : {}) }); jot(`${e.n} ${nom(e, 'сложил', 'сложила')} песню «${o.t}». Её споют на вечере.`, e.x, e.y); FX.push({ k: 'spark', x: e.x, y: e.y - 1 }); return; }
  const a = { id: G.nid++, t: o.t, k: o.k, q, by: e.id, bn: e.n, y: year(), t0: G.t, x: o.x, yy: o.y, hero: q && o.hero !== e.id ? o.hero : o.re ? o.hero : 0, blame: 0, z: o.z, d: pick(SHOW[q]) }; if (o.re) a.re = o.re;
  b.art.push(a); mind(e, q ? 'Новый образ удался' : 'Образ крив, но я горжусь', q ? 2 + q : 4, 3, 'made');
  mild('art', vary(MADE[q], e, a.t), q ? 'good' : '', a.x, a.y); FX.push({ k: 'bloom', x: a.x, y: a.y, r: 1 + q * .5, soft: 1 }); if (q === 3 && b.fameY !== year()) { b.fameY = year(); G.fame = Math.min(100, G.fame + 1); }
  if (o.re && o.blame) { const z = byId(G.elves, o.blame); a.blame = o.blame; if (z) grudge(z, e.id, 10, 'ответный образ'); }
  else if (o.heavy && b.blY !== year() && askFree()) { const l = G.elves.filter(z => z !== e && z.id !== o.hero).sort((p, z) => opin(e, p) - opin(e, z))[0]; if (l) { b.blY = year(); b.bl = { a: a.id, w: l.id }; G.ask = 'artblame'; FX.push({ k: 'ask' }); } }
  if (b.art.length > 8 + G.elves.length) { const z = b.art.slice().sort((p, r) => qOf(p) - qOf(r) || p.t0 - r.t0)[0]; b.art = b.art.filter(r => r !== z); jot(`Образ «${z.t}» вернули в корни. Освободилось место для нового.`); }
  beauty();
}
function drop(a) { const b = B(), e = byId(G.elves, a.by); b.art = b.art.filter(q => q !== a); if (e && !(a.q === 0 && G.t - a.t0 > YEAR * 5)) mind(e, 'Мой образ убрали', a.q ? -8 : -6, 12, 'drop'); mild('artold', `Образ «${a.t}» вернулся в корни. Автор: ${a.bn}.`, '', a.x, a.yy); beauty(); }
ASK.artblame = { x: 1, t: 'Образ с намёком', d: () => { const b = B(), a = b.bl && b.art.find(q => q.id === b.bl.a), e = b.bl && byId(G.elves, b.bl.w); return a && e ? `${a.bn} показывает роще «${a.t}». ${a.k === 'meal' ? 'Это о той трапезе.' : 'Это о том, что все помнят.'} Виноватым на образе ${nom(e, 'вышел', 'вышла')} ${e.n}. Что делать с образом?` : 'Образа больше нет.'; }, o: [
  ['Оставить как есть<small>виноватый: настроение −6, пока образ стоит; шанс 35%, что ответит своим</small>', () => blame(rnd() < .35)],
  ['Вернуть образ в корни<small>настроение автора −8 на год, за кривой образ −6</small>', () => { const b = B(), a = b.bl && b.art.find(q => q.id === b.bl.a); if (a) drop(a); b.bl = null; }],
  ['Пусть виноватый ответит своим<small>его настроение −6; он сделает образ в ответ</small>', () => blame(1)]] };
function blame(ans) { const b = B(), a = b.bl && b.art.find(q => q.id === b.bl.a), e = b.bl && byId(G.elves, b.bl.w); b.bl = null; if (!a || !e) return; a.blame = e.id; grudge(e, a.by, 10, 'образ с намёком'); if (ans) { eb(e).ans = a.id; if (!eb(e).wip && !refuse(e) && !e.ord) give(e, { k: 'art', s: 0 }); mild('artre', `${e.n} ${nom(e, 'пошёл', 'пошла')} делать ответный образ.`, 'warn', e.x, e.y); } }

/* без особого указания творят только самые способные */
const gifted = e => G.elves.filter(z => z.pr.art > 0 && z.sk.art > e.sk.art).length < Math.max(2, quota());
/* взяться за работу: 5 маны уходит на свет */
const calm = () => !G.foes.length && !G.alarm && !(G.fire && G.fire.length);
function takeUp(e, song) { const w = eb(e); if (w.wip) return ''; if (G.mana < COSTM) return `Нужно маны: ${COSTM}`; const p = plan(e, song); if (!p) return 'У Сердца нет места для образа'; G.mana -= COSTM; w.wip = p; return ''; }

/* ---------- Вечера: песня, плач, праздник ---------- */
const BUSY = ['eat', 'sleep', 'rescue', 'douse', 'mend', 'fight', 'flee', 'goto', 'cast', 'lie', 'attack', 'cchase'], BUSY2 = [...BUSY, 'sing', 'tame', 'reap', 'sow', 'hunt', 'plant'];
const feasts = () => B().feast[0] === year() ? B().feast[1] : 0;
const wineN = () => B().wine.reduce((s, w) => s + w.q, 0);
const eveNo = () => MODS.years.no('eve') || ( G.elves.filter(fit).length < 2 ? 'Нужно хотя бы два эльфа' : G.foes.length || G.alarm ? 'Сначала прогоните чужаков' : B().eve || MODS.arena && MODS.arena.on() ? 'Все уже собираются' : night() ? 'Ночью все спят. Дождитесь утра' : '');
const songNo = () => eveNo() || (B().eveT > G.t ? `Голоса отдыхают ещё ${daysOf(B().eveT - G.t)}` : !freshS() ? 'Нет неспетых песен. Сложите новую' : '');
const feastNo = () => feasts() > 1 ? 'Праздников не больше двух в год' : eveNo() || (G.food < G.elves.length * 3 + 5 ? `Нужно еды: ${G.elves.length * 3 + 5}` : '');
/* где собираются: в зале, если он есть и вмещает хоть половину рощи, иначе у Сердца */
const hallE = () => { let r = null; for (const q of G.blds) if (q.st === 'done' && MODS.crown.ok(q) && (q.k === 'hall' || q.as && q.as.hall && q.fl.length * 2 >= G.elves.length) && (!r || q.k === 'room' && (r.k !== 'room' || q.bt.v > r.bt.v))) r = q; return r; };
const EB = () => { const v = B().eve; return v && v.b && byId(G.blds, v.b) || null; }, EC = () => { const b = EB(); return b ? ctr(b) : HC(); }, inHall = () => EB() ? 'в зале собраний' : 'у Сердца рощи';
/* место слушателя: свободная от мебели клетка пола, ближе к середине */
const seatE = (b, n, c) => { const U = new Set(b.it.filter(q => q.p >= 1 && !['stool', 'pot', 'seat', 'drape', 'tape'].includes(q.k)).flatMap(q => [q.i, ...((MODS.room.IT[q.k].w || 1) > 1 ? [q.i + 1] : [])])), l = b.fl.filter(i => !U.has(i)).map(i => [i, Math.hypot(i % N + .5 - c.x, (i / N | 0) + .5 - c.y)]).sort((p, q) => p[1] - q[1] || p[0] - q[0]); if (!l.length) return c; const i = l[n % l.length][0]; return { x: i % N + .5, y: (i / N | 0) + .5 }; };
function startEve(k, force, n) {
  const b = B(); b.eve = { k, f: force ? 1 : 0, w: 0, p: 0, on: 0, n: n || '', s: 0, b: (hallE() || {}).id || 0 };
  if (k === 'feast') say(EB() ? 'Объявлен праздник. Все идут в зал собраний.' : 'Объявлен праздник. Все идут к Сердцу рощи.', 'good', EC().x, EC().y); else if (k === 'lament') say(`Сегодня поют плач. Вспоминают: ${n}.`, '', EC().x, EC().y); summon();
}
function summon() { const v = B().eve; if (!v) return; const no = v.f || v.k !== 'song' ? BUSY : BUSY2; for (const e of G.elves) { if (!fit(e) || e.ord || e.job && (e.job.k === 'eve' || no.includes(e.job.k))) continue; e.job = { k: 'eve', w: 0 }; e.path = []; e.pd = -1; e.zz = 0; e.read = 0; } }
const nextSong = () => { const l = B().songs.filter(fresh1), f = l.filter(s => !s.n && !s.old); return f[0] || l.sort((a, b) => sval(b) - sval(a))[0]; };
/* песнь песнопевца радует на 1 больше, даже если автора уже нет */
const sval = s => [-2, 2, 3, 5][s.q] * [1, .5, .25, .25][s.n] + (s.sp || (a => a && MODS.calling.pth(a) === 'song')(byId(G.elves, s.by)) ? 1 : 0);
function dropEve(why) { const v = B().eve; if (!v) return; B().eve = null; for (const e of G.elves) if (e.job && e.job.k === 'eve') e.job = null; if (why) say(why, 'warn'); if (v.k === 'vigil') MODS.homes.vigilOff(); else if (v.k !== 'feast') B().want = v.k + ':' + v.n; }
function eve(dt) {
  const b = B(), v = b.eve; if (!v) return; if (G.foes.length || G.alarm) return dropEve(v.k === 'feast' ? 'Праздник сорван: пришли чужаки. Еда цела.' : 'Песня оборвалась: пришли чужаки. Допоют потом.');
  summon(); const all = G.elves.filter(e => e.job && e.job.k === 'eve'), at = all.filter(e => e.job.at);
  if (!v.on) { v.w += dt; if (!(v.w > 4 && at.length > 1 && at.length === all.length) && v.w < 16) return; if (at.length < 2) { b.eve = null; if (v.k === 'vigil') MODS.homes.vigilOff(); b.eveT = G.t + DAY * .5; for (const e of all) e.job = null; if (v.f) say('Вечер не состоялся: слушать никто не пришёл.', 'warn'); return; }
    v.on = 1; const s = v.k === 'lament' || v.k === 'vigil' ? null : nextSong(); v.song = s ? s.t : ''; const au = s && at.find(e => e.id === s.by); v.s = (au || at.reduce((p, q) => q.sk.sing + q.sk.art > p.sk.sing + p.sk.art ? q : p)).id; }
  v.p += dt; if (v.p < (v.k === 'feast' ? 20 : 12)) return;
  const c = EC(), wh = inHall(); b.eve = null; b.eveT = G.t + DAY; for (const e of all) e.job = null; const z = byId(G.elves, v.s); if (z) learnSk(z, 'art', 12);
  if (v.k === 'vigil') return MODS.homes.vigil(v, at, z);
  if (v.k === 'lament') { for (const e of at) { mind(e, `Плач: ${v.n}`, 2, 1, 'song'); for (const t of e.tt) if (t.v < 0 && t.t.endsWith(': ' + v.n)) t.u = G.t; } lamented(z, v.n, c); return; }
  const s = b.songs.find(q => q.t === v.song); let first = 0, sv = 0; if (s) { first = !s.n && !s.old; sv = sval(s); s.n++; }
  if (v.k === 'song') { if (s) { for (const e of at) mind(e, sv < 0 ? `Терпели песню «${s.t}»` : `Слушали «${s.t}»`, sv, 1, 'song'); jot(vary(SUNG[s.q], null, s.t) + (!fresh1(s) ? ' Больше эту песню петь не будут.' : ''), c.x, c.y); } return; }
  // праздник
  const E = G.elves.length, ate = takeFood(E * 3), pr = []; if (first) pr.push(`новую песню «${s.t}»`);
  const art = b.art.filter(a => !a.show).sort((p, q) => q.q - p.q)[0]; if (art) { pr.push(`образ «${art.t}»`); for (const a of b.art) a.show = 1; }
  let wine = null; if (b.norm && !MODS.years.no('wine') && wineN() >= E) { wine = b.wine.filter(w => w.q > 0).sort((p, q) => !p.show - !q.show ? !q.show - !p.show : q.q - p.q)[0]; if (!wine.show) { pr.push(`вино «${wine.n}»`); wine.show = 1; } drink(Math.min(wineN(), E * 2), wine); }
  const dr = pr.length ? '' : MODS.cloth.feast(); b.feast = [year(), feasts() + 1]; const val = 5 * (pr.length || dr ? 1 : .5) * (ate >= E * 2.5 ? 1 : .5) + (wine ? 2 + MODS.winery.lv(wine) : 0);
  for (const e of at) mind(e, 'Праздник ' + wh, val, 3, 'feast'); say(`Праздник удался. Настроение: +${num(val)} на 3 месяца. ${pr.length ? 'Показали впервые: ' + pr.join(', ') + '.' : dr || 'Нового не показали, радость вдвое меньше.'}${wine ? '' : ' Вина не было.'}`, 'good', c.x, c.y); FX.push({ k: 'bloom', x: c.x, y: c.y, r: 4 });
}
function lamented(z, n, c) { say(`Плач допет. Кто слушал, больше не горюет. Вспоминали: ${n}.${z ? ` Пел${z.f ? 'а' : ''} ${z.n}.` : ''}`, '', c.x, c.y); }

/* ---------- Вино ---------- */
function vintage(y = 0) { /* y: год сбора, если вино из винодельни */
  const own = !y; y ||= year(); const b = B(); let w = b.wine.find(q => q.y === y); if (w) return w;
  const l = b.tales.filter(t => t.y === y).sort((p, q) => TALE[q.k].w - TALE[p.k].w); let n = ''; for (const t of l) if ((n = title(t.k, 'w0', t))) break; n = n || title('quiet', 'w0') || `Год ${y}, просто хороший`;
  w = { y, n, q: 0 }; b.wine.push(w); if (own) say(`Виноград убран в погреб. Новое вино: «${n}».`, 'good'); return w;
}
function drink(n, first) { const b = B(); for (const w of [first, ...b.wine]) { if (!w || n <= 0) continue; const t = Math.min(w.q, n); w.q -= t; n -= t; } b.wine = b.wine.filter(w => w.q > .5 || w.y === year()); }
function cups() {
  const b = B(), E = G.elves.length; if (b.norm !== 2 || MODS.years.no('wine') || G.foes.length || wineN() < E + MODS.order.test.need('wine')) return; /* вино под заказ не пьют */ const se = Math.floor(G.t / DAY / 3);
  const used = w => w.c && w.c[0] === se ? w.c[1] : 0, w = b.wine.filter(q => q.q >= E).sort((p, q) => used(p) - used(q) || q.q - p.q)[0]; if (!w) return;
  const v = (2 + MODS.winery.lv(w) / 2) * [1, .5, .25][Math.min(2, used(w))]; w.c = [se, used(w) + 1]; drink(E, w); for (const e of G.elves) mind(e, `Чаша вина «${w.n}»`, v, 1, 'cup');
}
/* зрелость лозы по месяцу: до второго года без винограда, в 10-м и 11-м месяцах спелая */
function vine(c) {
  if (c.k !== 'vine') { if (c.va != null) { delete c.va; delete c.vc; delete c.vh; if (c.g >= 1) c.g = -1; } return; }
  if (c.g < 0) { c.va = null; return; } if (c.va == null) { c.va = G.t; c.vc = 0; c.vh = 0; c.g = 0; }
  const m = month(), old = year() - dateOf(c.va).y, age = (G.t - c.va) / DAY;
  if (old < 1) { const t = Math.min(.5, age * .06); if (c.g > t + .1) c.va -= DAY * 3; c.g = t; return; }
  if (m === 10 || m === 11) { c.g = c.vh === year() ? .6 : 1; return; }
  if (c.g >= 1 && m === 12) B().lostV = 1; c.g = m === 12 || m < 3 ? .3 : m < 6 ? .4 + (m - 3) * .1 : Math.min(.95, .6 + (m - 6) * .11);
}
const vineCare = c => c && c.k === 'vine' && c.g >= .25 && (month() === 12 || month() === 5) && c.vt !== day();

/* ---------- Крючки ---------- */
MODS.beauty = {
  vintage,
  init(g) {
    const b = g.bty ??= {}; b.art ??= []; b.songs ??= []; b.tales ??= []; b.used ??= []; b.wine ??= []; b.stump ??= []; b.norm ??= 1; b.made ??= [0, 0]; b.feast ??= [0, 0]; b.madeT ??= -1e9; b.eveT ??= 0; b.eve ??= null; b.want ??= ''; b.last ??= -1e12;
    b.v ??= null; for (const e of g.elves) eb(e);
  },
  loaded() { if (!B().v) { read(); beauty(); } }, // пересчёт при каждой загрузке менял бы судьбу партии
  dead(e) { if (!B()) return; const b = B(); tale('death', { n: e.n, f: e.f, hero: 0 }); if (b.eve) dropEve(''); },
  step() { // срубленные деревья оставляют пни
    if (!B()) return; const b = B(); if (fxa !== FX) { fxa = FX; fxi = 0; } for (; fxi < FX.length; fxi++) { const f = FX[fxi]; if (f.k === 'fall' && Math.hypot(f.x - N / 2, f.y - N / 2) < 20) { b.stump.push({ x: f.x, y: f.y, u: G.t + YEAR * 3 }); if (b.stump.length > 60) b.stump.shift(); } }
  },
  month(m) {
    const b = B(), E = G.elves; if (!/^lament/.test(b.want)) b.want = ''; /* неспетый плач ждёт следующего месяца */
    if (E.length > 1) { const l = G.lost.filter(q => day() > q.d && (day() - q.d) % 12 === 0); if (l.length) b.want = 'lament:' + l[l.length - 1].n; else if (!b.want && m % 3 === 2 && freshS()) b.want = 'song:'; }
    cups(); if (m === 1) for (const a of b.art.slice()) if (!a.q && G.t - a.t0 > YEAR * 5) { b.art = b.art.filter(q => q !== a); jot(`Кривой образ «${a.t}» простоял пять лет и вернулся в корни.`); }
  },
  slow(dt) {
    const b = B(); if (!b) return; read(); b.tk = (b.tk || 0) - dt;
    for (const e of G.elves) { const w = eb(e); if (w.th.length) w.th = w.th.filter(t => t.u > G.t); if (!w.sg) { w.sg = 1; const s = Math.floor(e.sk.sing) + ri(10) - 4; b.songs.push({ t: anyTitle(OLDS), q: s <= 9 ? 1 : 2, n: 0, by: e.id, bn: e.n, y: 0, old: 1 }); } if (G.foes.length && e.ord && e.ord.k === 'art') { e.ord = null; e.job = null; } }
    if (b.eve) eve(dt); else if (b.want) { const h = hour(); if (h > .52 && h < .7 && calm() && !starving() && !G.rit && G.elves.filter(fit).length > 1 && !(b.eveT > G.t)) { const [k, n] = b.want.split(':'); b.want = ''; if (k === 'lament' || freshS()) startEve(k, 0, n); } }
    if (b.tk > 0) return; b.tk = 3; beauty();
    for (let i = 0; i < N * N; i++) if (G.crop[i]) vine(G.crop[i]); if (b.lostV) { b.lostV = 0; say('Виноград не успели снять, и урожай побил мороз.', 'bad'); }
    b.stump = b.stump.filter(s => { const i = ix(s.x | 0, s.y | 0); return s.u > G.t && free(i); });
    for (const a of b.art) if (!(a.yy >= N) && !free(ix(a.x | 0, a.yy | 0))) { const p = place(); if (p) { a.x = p.x; a.yy = p.y; } }
    if (b.songs.length > 40) b.songs = b.songs.filter(s => fresh1(s) || s.t === (b.eve && b.eve.song));
  },
  mood(e, add) { for (const [t, v] of moods(e)) add(t, v); },
  work(e, w, taken, lvl) {
    if (w === 'garden') { let r = null, d = 30; if (month() !== 12 && month() !== 5) return null; for (let i = 0; i < N * N; i++) if (G.crop[i] && vineCare(G.crop[i]) && !taken.has(i)) { const l = Math.hypot(i % N - e.x, (i / N | 0) - e.y); if (l < d) { d = l; r = i; } } return r == null ? null : { k: 'vine', i: r, t: 25 }; }
    if (w !== 'art' || !calm() || night() || B().eve) return null; const b = B(), q = eb(e); if (q.wip) return { k: 'art', t: 25 };
    if (foodMonths() < 1.5 || G.mana < COSTM * 3 || !q.ans && (madeY() + G.elves.filter(z => z.bty && z.bty.wip).length >= quota() || G.t - b.madeT < DAY * 3 || G.t - (q.last || -1e9) < YEAR * (lvl > 1 ? .5 : .8) || G.t < DAY * 2 || lvl < 2 && !gifted(e))) return null;
    return takeUp(e, q.ans ? 0 : rnd() < (freshS() ? .25 : .7) ? 1 : 0) ? null : { k: 'art', t: 25 };
  },
  idle(e) { const b = B(); if (!b || !b.art.length || eb(e).look > G.t || rnd() > .35) return null; const a = pick(b.art); return { k: 'look', id: a.id, t: 6, w: 0 }; },
  obey(e, o) {
    if (o.k === 'look') { e.ord = null; return { k: 'look', id: o.id, t: 6, w: 0 }; } if (o.k !== 'art') return null; const no = takeUp(e, o.s); if (no) { say(`${e.n}: ${no.toLowerCase()}.`, 'warn'); return null; } return { k: 'art', t: 25 };
  },
  command(e, t) { return t.t === 'art' ? (give(e, { k: 'look', id: t.id }), 'ok') : null; },
  run(e, j, dt, { fin, act, px, py }) {
    if (j.k === 'reap') {
      const c = G.crop[j.i]; if (!c || c.k !== 'vine') return false; if (c.g < 1) { fin(); return true; }
      if (go(e, px, py - .4, dt, .5) && act('garden', CROPS.vine.w[1])) {
        const bad = G.bad && G.bad.k ? .6 : 1, y = CROPS.vine.y * (.6 + .2 * Math.min(2, c.vc || 0)) * (G.lv.grow > 2 ? 1.5 : G.lv.grow > 1 ? 1.25 : 1) * bad * (.9 + rnd() * .2), b = B(), cel = MODS.winery.cap() > 0;
        if (MODS.winery.reap(y, px, py)) {} else if (cel && MODS.winery.room() > 0) { const q = y * (MODS.calling.pth(e) === 'wine' ? 1.3 : 1); vintage().q += q; FX.push({ k: 'txt', x: px, y: py - .6, t: '+' + q.toFixed(1) + ' вина', c: '#e3b0f2' }); } else { addFood('fruit', y); if (b.noC !== year()) { b.noC = year(); say(cel ? 'Для вина нет места. Остальной виноград пошёл в еду.' : 'Виноград съели. Для вина нужна винодельня или Корневой погреб.', ''); } }
        c.vh = year(); c.vc = 0; c.g = .6; fin();
      } return true;
    }
    if (j.k === 'vine') { const c = G.crop[j.i]; j.t -= dt; if (!vineCare(c) || j.t < 0 || G.foes.length) { fin(); return true; } if (go(e, px, py - .4, dt, .5) && act('garden', 1.2)) { c.vt = day(); c.vc = (c.vc || 0) + 1; fin(); } return true; }
    if (j.k === 'look') { const a = B().art.find(q => q.id === j.id); if (!a || G.foes.length || (j.w += dt) > 25) { fin(); return true; }
      if (go(e, a.x + (e.id % 3 - 1) * .8, a.yy + .9, dt, .45)) { e.fl = a.x < e.x ? 1 : 0; j.t -= dt; if (j.t < 0) { const q = qOf(a), w = eb(e); w.look = G.t + DAY; mind(e, q ? `Любовались: «${a.t}»` : `Пришлось смотреть на «${a.t}»`, [-1, 1, 2, 3][q], 1, 'look'); if (rnd() < .5) { let t = pick(LOOK[q]); if (e.f) t = LOOKF[t] || t; G.said = { t, a: G.t }; FX.push({ k: 'talk', x: e.x, y: e.y, t }); } fin(); } } return true; }
    if (j.k === 'art') { const w = eb(e).wip; j.t -= dt; if (!w || G.foes.length || j.t < 0) { fin(); return true; }
      if (go(e, w.s ? e.x : w.x + .7, w.s ? e.y : w.y + .3, dt, .5)) { e.fl = w.s ? e.fl : 1; e.singing = 1; w.p += dt * spd(e, 'art') / (w.s ? 21 : 36); learnSk(e, 'art', dt); j.p = (j.p || 0) + dt; if (w.p >= 1) { finish(e); fin(); } else if (j.p > 5) fin(); } return true; }
    if (j.k === 'eve') { const v = B().eve; if (!v || G.foes.length) { fin(); return true; } const l = G.elves.filter(q => q.job && q.job.k === 'eve'), n = l.indexOf(e), hb = EB(), c = EC(), lead = v.on && v.s === e.id, R = 2.5 + (n % 2) * .9, a = n / l.length * 5 - .95; let x = lead ? c.x : c.x + Math.cos(a) * R * 1.15, y = lead ? c.y + 1.5 : c.y + .3 + Math.sin(a) * R; if (hb && hb.k === 'room') { const s = seatE(hb, lead ? 0 : n + 1, c); x = s.x; y = s.y; } else if (!pass(x | 0, y | 0)) { x = c.x; y = c.y + 2; }
      j.w += dt; if (go(e, x, y, dt, .35) || j.w > 10 && Math.hypot(e.x - c.x, e.y - c.y) < 6) j.at = 1; if (j.at && !e.mv) { e.fl = c.x < e.x ? 1 : 0; if (lead || v.on && v.k !== 'song' && n % 2) e.singing = 1; } if (j.w > 60) fin(); return true; }
    return false;
  },
  jobn: { art: 'делает образ или песню', look: 'разглядывает образ', eve: 'слушает песню', vine: 'ухаживает за лозой' },

  /* ---------- Рисунок ---------- */
  drawUnder(c, V) { for (const s of B().stump) { if (s.x < V.x0 - 1 || s.x > V.x1 + 1 || s.y < V.y0 - 1 || s.y > V.y1 + 1) continue; const x = s.x * T, y = s.y * T + 6; const el = (a, b, w, h, k) => { c.fillStyle = k; c.beginPath(); c.ellipse(a, b, w, h, 0, 0, 7); c.fill(); }; el(x + 2, y + 5, 12, 5, 'rgba(24,26,52,.25)'); c.fillStyle = '#5f3a30'; c.fillRect(x - 8, y - 4, 16, 8); el(x, y + 4, 8, 4, '#5f3a30'); el(x, y - 4, 8, 4.4, '#e3c598'); el(x, y - 4, 4.6, 2.4, '#c99a66'); el(x, y - 4, 1.6, .9, '#8a5a3c'); } },
  drawL(c, V) {
    const { x0, x1, y0, y1, s, time, L } = V, one = (k, q, x, y, z) => { const p = artSpr(k, s); c.save(); c.translate(x * T, y * T); if (q === 3) { const g = c.createRadialGradient(0, -14, 2, 0, -14, 34 + Math.sin(time * 1.6 + x) * 3); g.addColorStop(0, 'rgba(255,240,160,.55)'); g.addColorStop(1, 'rgba(255,240,160,0)'); c.fillStyle = g; c.fillRect(-40, -54, 80, 80); } if (!q) c.rotate(.2); c.scale(z, z); c.drawImage(p, -16 - p.px, -29 - p.py, p.w, p.h); c.restore(); if (q === 3) for (let i = 0; i < 4; i++) { const a = time * .7 + i * 1.6 + x; c.fillStyle = 'rgba(255,250,210,.9)'; c.beginPath(); c.arc(x * T + Math.cos(a) * 17, y * T - 16 + Math.sin(a * 1.3) * 15, 1.4, 0, 7); c.fill(); } };
    const see = (x, y) => x > x0 - 1 && x < x1 + 2 && y > y0 - 1 && y < y1 + 2;
    for (const a of B().art) if (see(a.x, a.yy)) L.push([a.yy, () => one(a.z, a.q, a.x, a.yy, [.95, .95, 1.08, 1.22][a.q])]);
    for (const e of G.elves) { const w = e.bty && e.bty.wip; if (w && !w.s && w.p > 0 && see(w.x, w.y)) L.push([w.y, () => { c.globalAlpha = .55 + w.p * .4; one(w.z, 1, w.x, w.y, .25 + w.p * .65); c.globalAlpha = 1; }]); }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = G.crop[ix(x, y)]; if (q && q.k === 'vine' && q.g >= 0) L.push([y + .85, () => { const p = vineSpr(q.g, q.g >= 1 && s === 3 ? 2 : s); // спелый виноград виден и под первым снегом
        c.drawImage(p, x * T - p.px, y * T - p.py, p.w, p.h); }]); }
  },
  drawOver(c, V) { const v = B().eve; if (!v || !v.on) return; const h = HC(), x = h.x * T, y = h.y * T; c.save(); c.font = '700 15px sans-serif'; for (let i = 0; i < 7; i++) { const p = (V.time * .28 + i / 7) % 1, a = i * 2.3; c.globalAlpha = Math.sin(p * 3.14) * .9; c.fillStyle = ['#ffe08a', '#ffc4d4', '#aef0ff'][i % 3]; c.fillText(i % 2 ? '♪' : '♫', x + Math.cos(a) * (30 + p * 34), y - p * 70 + Math.sin(a) * 14); } c.restore(); },

  /* ---------- Экран ---------- */
  ui: {
    elves: () => `<button class="card flat" data-m="beauty" data-a="open" data-pg="1"><h3>Красота двора</h3><small>Образы, песни, вино и праздники.</small><span class="m">${sum()}</span></button>`,
    stock: () => { const n = Math.round(wineN()); return `<button class="card flat" data-m="beauty" data-a="open" data-pg="1"><h3>Красота двора: ${num(B().v ? B().v.b : 0)}</h3><small>${sum()}${n ? ` Вина в погребе ${n}.` : ''}</small></button>`; },
    elf(e) {
      const w = eb(e), on = e.ord && e.ord.k === 'art', b = (s, t) => `<button data-m="beauty" data-a="make" data-v="${e.id}:${s}">${t}</button>`;
      return w.wip ? `<p>Работа: «${w.wip.t}», ${w.wip.s ? 'песня' : 'образ'}, готово на ${Math.floor(w.wip.p * 100)}%.</p>${on ? '' : `<div class="row">${b(w.wip.s, w.wip.s ? 'Допиши песню' : 'Закончи образ')}</div>`}` : `<div class="row">${b(0, 'Создай образ')}${b(1, 'Сложи песню')}</div><p>${`Образ украшает двор. Песню поют на вечере.\nМана: −${COSTM}.`}</p>`;
    },
    crop: (i, c) => { if (!c || c.k !== 'vine' || c.g < 0) return ''; return `<p>${year() - dateOf(c.va ?? G.t).y < 1 ? 'Молодая лоза. Виноград будет на второй год.' : c.g >= 1 ? 'Виноград созрел, пора снимать.' : c.vh === year() ? 'Виноград этого года снят.' : 'Сбор: в 10-м и 11-м месяцах.\nОбрезка в 12-м месяце: вина +33%.\nПодвязка в 5-м месяце: вина +33%.'}${MODS.winery.cap() ? '' : ' Для вина нужна винодельня или Корневой погреб.'}</p>`; },
    hit(p) { let r = null, d = .75; for (const a of B().art) { const l = Math.hypot(a.x - p.x, a.yy - .5 - p.y); if (l < d) { d = l; r = a; } } return r && !G.elves.some(e => Math.hypot(e.x - p.x, e.y - .5 - p.y) < d) ? { t: 'art', id: r.id } : null; },
    sel(s) {
      if (s.t !== 'art') return null; const a = B().art.find(q => q.id === s.id); if (!a) return null; const q = qOf(a), h = a.hero && byId(G.elves, a.hero), z = a.blame && byId(G.elves, a.blame);
      return [`«${a.t}»`, `<p class="say">${a.d}</p><p>${`Образ из живых ветвей и света.\nРабота: ${['кривая', 'простая', 'ладная', 'дивная'][a.q]}.${q < a.q ? '\nК нему привыкли: красоты меньше.' : ''}\nКрасота двора: ${QV[q] > 0 ? '+' : '−'}${Math.abs(QV[q])}.\nЗритель: настроение ${['−1', '+1', '+2', '+3'][q]} на месяц.\nАвтор: ${a.bn}, год ${a.y}.${a.re ? `\nОтвет на «${a.re}».` : ''}${h ? `\nГерой: ${h.n}, настроение +4.` : ''}${z ? `\nВиноватый: ${z.n}, настроение −6.` : ''}`}</p><div class="row"><button data-m="beauty" data-a="drop" data-v="${a.id}">Вернуть в корни</button><button data-m="beauty" data-a="open" data-pg="1">Вся красота</button></div>`];
    },
    page() {
      const b = B(); if (!b.v) beauty(); const v = b.v, m = v.m, r = l => l.map(([t, n]) => `<div class="th"><span>${t}</span><b class="${n < 0 ? 'mi' : 'pl'}">${n < 0 ? '−' : '+'}${num(Math.abs(n))}</b></div>`).join(''), sn = songNo(), fn = feastNo(), wn = wineN(), E = G.elves.length;
      const songs = b.songs.filter(fresh1), bt = (a, t, no) => `<button class="go" data-m="beauty" data-a="${a}" ${no ? 'disabled' : ''}>${t}</button>`;
      return ['Красота двора', `<div class="card flat"><h3>Красота: ${num(v.b)}. Нужно: ${num(v.d)}.</h3><small>${sum()}${`\nСчитается всё в ${RAD} клетках от Сердца.`}</small>${r(v.P)}<small>${hint(v)}</small></div>${MODS.street.ui.yard()}
<div class="card flat"><h3>Откуда взялось «нужно»</h3>${v.D.map(([t, n]) => `<div class="th"><span>${t}</span><b>${num(n)}</b></div>`).join('')}<small>Повторы радуют меньше: второй ягодник вдвое слабее первого.</small></div>
<div class="card flat"><h3>${b.eve ? (b.eve.k === 'feast' ? 'Идёт праздник' : b.eve.k === 'vigil' ? 'Идёт бдение' : b.eve.k === 'lament' ? 'Поют плач' : 'Идёт вечер песни') : `Собрать всех ${hallE() ? 'в зале собраний' : 'у Сердца рощи'}`}</h3><div class="row">${bt('song', 'Вечер песни', sn)}${bt('feast', 'Праздник', fn)}</div><small>${sn ? `Песня: ${low(sn)}.` : `Споют «${nextSong().t}».${'\n'}Хорошая песня на месяц поднимет настроение слушателям.`}</small><small>${fn ? `Праздник: ${low(fn)}.` : `Праздник.\nЕда: −${E * 3}.${b.norm && wn >= E ? `\nВино: −${Math.min(wn | 0, E * 2)}, настроение ещё от +2 до +5.${MODS.order.test.need('wine') ? ` Заказ ждёт вина: ${MODS.order.test.need('wine')}, есть ${wn | 0}.` : ''}` : '\nВина на праздник нет.'}\nНастроение: +5 на 3 месяца.\nВ этом году: ${feasts()} из 2.${b.songs.some(s => !s.n && !s.old) || b.art.some(a => !a.show) || b.norm && wn >= E && b.wine.some(w => !w.show && w.q > 0) ? '\nЕсть что показать впервые.' : MODS.cloth.gala() ? '\nНаденут праздничный наряд, он заменит новинку.' : '\nНового нет: радость вдвое меньше.'}`}</small></div>
<div class="card flat"><h3>Вино: ${Math.round(wn)}${MODS.winery.cap() ? ` из ${MODS.winery.cap()}` : ''}</h3>${b.wine.filter(w => w.q >= .5).map(w => `<div class="th"><span>«${w.n}», год ${w.y}<br><small>${MODS.winery.QN[MODS.winery.lv(w)]}</small></span><b>${Math.round(w.q)}</b></div>`).join('') || `<small>${MODS.winery.cap() ? 'Вина нет. Посадите лозу в меню «Ремесло», «Кухня и вино», виноград будет на второй год.' : 'Нужны лоза и винодельня. Подойдёт и Корневой погреб, но вина в нём меньше, и оно проще.'}</small>`}<div class="row">${[[0, 'Не пить'], [1, 'По праздникам'], [2, 'Чаша в месяц']].map(q => `<button data-m="beauty" data-a="norm" data-v="${q[0]}" class="${b.norm === q[0] ? 'sel' : ''}">${q[1]}</button>`).join('')}</div><small>${'Вино на празднике: настроение от +2 до +5, зависит от качества.\nЧаша в месяц: от +2 до +3,5 на месяц, повтор того же вина слабее. Вино под заказ гостей не пьют.'}</small></div>
<div class="card flat"><h3>Песни для вечеров: ${songs.length}</h3>${songs.slice().reverse().slice(0, 8).map(s => `<div class="th"><span>«${s.t}», ${s.bn}</span><b>${s.n ? `спета ${s.n} из 3` : s.old ? 'старая' : 'новая'}</b></div>`).join('') || '<small>Песен не осталось. Коснитесь эльфа и прикажите сложить новую.</small>'}<small>${'Каждую песню поют до трёх раз.\nКаждый повтор радует вдвое меньше.'}</small></div>
<h3 class="rh">Образы: ${b.art.length}</h3>${b.art.slice().reverse().map(a => `<button class="card" data-m="beauty" data-a="see" data-v="${a.id}"><img src="${pic1(a)}" alt=""><h3>${a.t}</h3><small>${a.bn}, год ${a.y}</small><span class="${a.q ? 'm' : 'lock'}">${QN[a.q][0].toUpperCase() + QN[a.q].slice(1)}</span></button>`).join('') || '<p>Пока ни одного. Коснитесь эльфа и прикажите создать образ.</p>'}`];
    },
    act(a, v, X) {
      const b = B(); if (a === 'norm') { b.norm = +v; return; }
      if (a === 'see') { const q = b.art.find(z => z.id === +v); if (q) { X.sel = { t: 'art', id: q.id }; X.lookAt(q.x, q.yy); X.open('sel'); } return; }
      if (a === 'drop') { const q = b.art.find(z => z.id === +v); if (!q) return 'Образа уже нет'; X.sure('Вернуть в корни?', `«${q.t}» исчезнет навсегда. ${byId(G.elves, q.by) ? q.bn + ': настроение ' + (q.q ? '−8' : '−6') + ' на год.' : 'Автора в роще уже нет.'}`, 'Вернуть', () => { drop(q); X.open(''); }); return; }
      if (a === 'song') { const n = songNo(); if (n) return n; startEve('song', 1); X.toast(EB() ? 'Все идут в зал собраний' : 'Все идут к Сердцу рощи', 'good'); return; }
      if (a === 'feast') { const n = feastNo(); if (n) return n; startEve('feast', 1); X.toast('Праздник объявлен', 'good'); return; }
      if (a === 'make') { const [id, s] = v.split(':'), e = byId(G.elves, +id); if (!e) return; const n = refuse(e) || (!calm() ? 'Сейчас не до красоты' : !eb(e).wip && G.mana < COSTM ? `Нужно маны: ${COSTM}` : ''); if (n) return n; give(e, { k: 'art', s: eb(e).wip ? eb(e).wip.s : +s }); X.toast(`${e.n} берётся за работу`, 'good'); }
    }
  },
  // для проверки в node
  cost: COSTM,
  test: { beauty, moods, plan, finish, startEve, eveNo, vine, feastNo, songNo, eb, gen, wineN, tale, qOf }
};
let fxa = null, fxi = 0; const thumbs = {};
const num = v => (Math.round(v * 10) / 10 + '').replace('.', ','), low = t => t[0].toLowerCase() + t.slice(1);
const sum = () => { const v = B().v; if (!v) return 'Эльфы ещё осматриваются.'; return v.m > 0 ? `Двор красив: настроение +${v.m} каждому.` : v.m < 0 ? `Двор некрасив: настроение −${-v.m} каждому.` : 'Двор обычный: настроение не меняет.'; };
/* чего двору не хватает в первую очередь */
const hint = v => { const h = t => v.P.some(q => q[0].startsWith(t)); return v.m > 7 ? 'Настроение от двора уже почти наибольшее.' : h('Пожар') ? 'Сначала потушите пожар: красота −3.' : h('Пленники') ? 'Пленники на виду портят красоту. Отпустите их.' : h('Раненые') ? 'Поднимите раненых: они портят красоту.' : !h('Ягодники') ? 'Посадите у Сердца рощи ягодник 3×3: красота +2.' : !h('Улица') ? 'Украсьте улицу: дорожки и украшения дадут до +4. Меню «Строить», «Двор».' : !h('Образы') ? 'Не хватает образа. Прикажите создать его эльфу с лучшим Искусством.' : !h('Яблони') ? 'Четыре взрослые яблони у Сердца рощи: красота +2.' : !h('Лоза') ? 'Посадите лозу: через 5 месяцев она украсит двор.' : h('Пни') ? 'Засадите пни: они портят красоту.' : 'Ладные и дивные образы поднимут красоту.'; };
const pic1 = a => thumbs[a.z] ||= (() => { const s = artSpr(a.z, 1), k = document.createElement('canvas'), z = Math.min(144 / s.width, 168 / s.height); k.width = 144; k.height = 168; k.getContext('2d').drawImage(s, 72 - s.width * z / 2, 84 - s.height * z / 2, s.width * z, s.height * z); return k.toDataURL(); })();
}
