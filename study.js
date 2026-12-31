/* Песни леса: древо исследований (отдельный экран) и карточки зданий. Крючки описаны в MODS.md.
   Ветви двух родов: песни (BRANCH, ступень в G.lv) и узоры (PAT, ступень в G.res.lv). Общую ступень даёт lvOf, условие проверяет has.
   G.res: {q: [[ветвь, ступень]] очередь, первая изучается; p: {'grow2': накоплено}; lv: узоры; dark: запретная ветвь показана}.
   b.who у Древа знаний: эльфы, которых игрок назначил изучать. Пока выбрано исследование, учёба идёт прямо в него,
   а запас знаний G.know (находки, награды, обмен) ускоряет её втрое. Без выбранного исследования учёба копит запас. */
{
  const NODE = {
    grow: ['Быстрый рост', 'Лунный корень', 'Лёгкая песня', 'Мировое древо'], beast: ['Совы и волки', 'Зов стаи', 'Сила зверя', 'Белый олень'],
    thorn: ['Терновник', 'Меткие стрелы', 'Древни', 'Частые стрелы'], moon: ['Купель росы', 'Песнь дождя', 'Песни в темноте', 'Лунный прилив'],
    blood: ['Кровавая жатва', 'Багровый ливень', 'Призыв демона', 'Голод леса']
  };
  /* узоры: эльфийские чертежи. [имя, знаний, что даёт, зачем] */
  const PAT = {
    home: { n: 'Узоры домов', d: 'Новые здания и крепкие стены.', w: 'sing', l: [
      ['Круг песен', 60, 'Место, где поют вместе.\nКруг песен: можно строить.\nЗапас маны в нём: +60.'], ['Каменные корни', 90, 'Камень укрепляет то, что выросло.\nПрочность здания: +50%.\nПрочность ствола стены: до +150.\nПобег из клетки: −60%.'],
      ['Тонкое плетение', 130, 'Плетень плотнее, мебель изящнее.\nПрочность плетня дома: вдвое больше.\nНовая мебель: на ступень лучше.'], ['Третий ярус', 200, 'Здания растут выше.\nЯрус здания: до третьего.\nПрочность за ярус: +30%.']] },
    wood: { n: 'Узоры ветвей', d: 'Оружие и доспехи на ветвях. Лук эльфы помнят и так.', w: 'craft', l: [
      ['Клинок', 45, 'Дуб или берёза растят клинок.\nУрон вблизи: на 5% больше, чем у такого же лука.\nИздалека не бьёт.'], ['Кора', 90, 'Сплетённая кора защищает тело, но сковывает дыхание.\nЗащита: от +15% до +50%.\nЗдоровье: растёт само.\nПение: −10%.']] },
    metal: { n: 'Узоры огня', d: 'Руда, слитки и металл для оружия.', w: 'craft', l: [
      ['Живая кузня', 70, 'Здесь плавят болотную руду.\nЖивая кузня: можно строить.\nСлитки: 2 из одной кочки.'], ['Вплетение металла', 120, 'Металл в ветви, луке, клинке и коре.\nУрон оружия: +5%.\nЗащита коры: +5%.\nЦена: 1 слиток, для коры 2.'],
      ['Рудная песня', 180, 'Дуб у серых камней поднимает железо корнями.\nСлитки: самые чистые.\nПение в коре из них: без штрафа.\nНужно: Песнь роста 1 и певец с пением 8.']] },
    guard: { n: 'Узоры стражи', d: 'Стены против чужих и переправы для своих.', w: 'guard', l: [
      ['Живая стена', 45, 'Стволы встают стеной, свои ходят через калитку.\nПрочность дуба: 300.\nПрочность берёзы: 160.\nГде: меню «Строить», «Стены и двери».'], ['Мост', 60, 'Корни перекинуты через брод.\nДлина: до 6 клеток.\nГде: меню «Строить», «Стены и двери».']] }
  };
  const ABOUT = {
    grow: 'Лес, урожай и быстрая стройка. Ведёт к Мировому древу.', beast: 'Дружба со зверями и их сила.',
    thorn: 'Защита рощи: колючки, стрелы и древни.', moon: 'Лечение, дождь, ночное пение и мана.', blood: 'Запретная песня. Голосов нужно мало, но нужны жертвы.'
  };
  /* описания ступеней песен для экрана. Здания, ритуалы и чары ступени перечисляет opens() */
  const SONG = {
    grow: ['Лес тянется вверх быстрее.\nРост деревьев: +50%.', 'Земля щедрее.\nУрожай: +25%.\nЛунный корень: можно сажать.', 'Стройка идёт под общий напев.\nСкорость песен над домами и ритуалами: +30%.\nУрожай: +50%.\nРост стен: +30%.', 'Главная песня рощи.\nМировое древо: можно строить.\nХор: от 18.'],
    beast: ['Лес отзывается на песню.\nПриручение: совы и волки.', 'Песню слышат большие звери.\nПриручение: медведи.', 'Друзья крепнут.\nУрон ручных зверей: +50%.\nЗдоровье ручных зверей: +50%.', 'Легенда леса.\nПриручение: Белый олень.\nНастроение с ним: +12.'],
    thorn: ['Колючки против чужих.\nТерновник: можно сажать.', 'Стрелы бьют больнее.\nУрон эльфов: +10%, вместе с оружием не больше +15%.\nУрон дозорных древ: +15%.', 'Старые деревья встают на защиту.\nДревни: можно будить.', 'Дозорные древа стреляют чаще.\nВыстрел: раз в 0,8 секунды вместо 1,6.'],
    moon: ['Вода и луна лечат.\nЛечение: ритуал и чары.', 'Роща умеет звать дождь.\nДождь: тушит огонь и поит сад.', 'Ночью поётся легче.\nПение ночью: +60%.', 'Мана копится быстрее.\nПрирост маны: +100%.'],
    blood: ['Роща берёт силу из крови.\nЖертвы: пленные.\nМана на Кровавую жатву: не нужна.', 'Кровь падает на врагов.\nУрон всем врагам: от 15.', 'Из крови встаёт демон.\nСрок службы: полтора месяца.', 'Лес ест врагов.\nПоглощает врагов: до 25.']
  };
  /* новые узлы из tree.js дописываются в конец своих ветвей. Ветвь обрывается на первом узле без on: пропусков в ступенях быть не должно */
  const OLD = Object.fromEntries(Object.keys(PAT).map(b => [b, PAT[b].l.length])), X = {}, SC = {};
  { const stop = {}; for (const q of TREE_NEW) { const b = q.b; if (!q.on) stop[b] = 1; if (stop[b]) continue; X[q.id] = q;
    if (BRANCH[b]) { NODE[b].push(q.n); SONG[b].push(q.t); BRANCH[b].lv.push(q.t); SC[q.id] = q.c; } else { PAT[b] ||= { n: TREE_HEAD[b][0], d: TREE_HEAD[b][1], w: TREE_HEAD[b][2], l: [] }; PAT[b].l.push([q.n, q.c, q.t]); } } }
  for (const b in PAT) NODE[b] = PAT[b].l.map(q => q[0]);
  /* Стол знаний (BUILD.desk): одно место, только узлы не дороже SIMPLE, медленнее в DESK. Учит первый такой узел очереди, даже если впереди стоит дорогой */
  const SIMPLE = 100, DESK = .7, labs = () => [...done('lib'), ...done('desk')], simple = (b, l) => costAt(b, l) <= SIMPLE && !rest(b, l);
  const ready = (b, l) => lvOf(b) + 1 === l && !closed(b, l) && (X[b + l] && X[b + l].req || []).every(r => !NODE[split(r)[0]] || lvOf(split(r)[0]) >= split(r)[1]);
  const nowAt = b => b && b.k === 'desk' ? clean().find(q => simple(...q) && ready(...q)) || null : now();
  const lv = lvOf, name = b => (PAT[b] || BRANCH[b]).n, title = (b, l) => NODE[b][l - 1], what = (b, l) => PAT[b] ? PAT[b].l[l - 1][2] : SONG[b][l - 1];
  const ALL = () => [...Object.keys(PAT), ...Object.keys(BRANCH).filter(b => b !== 'blood' || dark())];
  /* новым узлам нужно: req узлы других ветвей, lock вещь в роще, alt не взята другая сторона развилки.
     exp пережитое: снимает четверть цены и срока и запоминается навсегда. rest: месяцев, раньше которых узел не созреет */
  const split = id => [id.slice(0, -1), +id.slice(-1)], lived = (b, l) => !!(G.res.x && G.res.x[b + l]);
  const rest = (b, l) => { const q = X[b + l]; return !q || q.c < 250 ? 0 : (q.c <= 400 ? 4 : q.c <= 700 ? 6 : 8) * (lived(b, l) ? .75 : 1); };
  const aged = (b, l) => (G.res.m && G.res.m[b + l] || 0) / DAY;
  const closed = (b, l) => { const q = X[b + l]; if (!q || lvOf(b) >= l) return ''; if (q.alt && lvOf(split(q.alt)[0]) >= split(q.alt)[1]) return `Закрыто навсегда: роща выбрала «${title(...split(q.alt))}»`; return q.lock && !q.lock[1]() ? `${q.lock[0]}: пока нет` : ''; };
  const RATE = .4, BOOST = 2, R = () => G.res, key = (b, l) => b + l;
  const costAt = (b, l) => X[b + l] ? Math.round(X[b + l].c * (lived(b, l) ? .75 : 1)) : PAT[b] ? PAT[b].l[l - 1][1] : COST[l - 1] * (b === 'blood' && G.why === 'blood' && G.st.disc !== 1 && l === G.lv.blood + 1 ? .5 : 1);
  const got = (b, l) => R().p[key(b, l)] || 0;
  const clean = () => { const r = R(); r.q = r.q.filter(([b, l]) => lv(b) < l); return r.q; };
  const now = () => clean()[0] || null;
  /* ступени одной ветви учат по порядку: вместе с целью в очередь встают и недостающие */
  const chain = (b, l, o = []) => { for (let i = lv(b) + 1; i <= l; i++) { if (o.some(q => q[0] === b && q[1] === i)) continue; for (const r of X[b + i] && X[b + i].req || []) if (NODE[split(r)[0]] && lv(split(r)[0]) < split(r)[1]) chain(...split(r), o); o.push([b, i]); } return o; };
  /* почему узел нельзя поставить в очередь: замок на нём самом или на том, что стоит до него */
  const barred = (b, l) => { const c = chain(b, l), w = c.map(q => closed(...q)).find(Boolean); if (w) return w; for (const q of c) { const a = X[q[0] + q[1]] && X[q[0] + q[1]].alt; if (a && inQ(...split(a)) >= 0) return `В очереди уже стоит «${title(...split(a))}», а выбрать можно одно`; } return ''; };
  const inQ = (b, l) => R().q.findIndex(q => q[0] === b && q[1] === l);
  const add = (b, l, first) => { if (!NODE[b] || l > NODE[b].length) return 'Такого узора нет'; const no = barred(b, l); if (no) return no; const c = chain(b, l), rest = clean().filter(q => !c.some(z => z[0] === q[0] && z[1] === q[1])); R().q = first ? [...c, ...rest] : [...R().q, ...c.filter(z => inQ(z[0], z[1]) < 0)]; };
  const drop = (b, l) => { const n = clean().filter(q => !(q[0] === b && q[1] >= l)); R().q = n.filter(q => !chain(...q).some(z => z[0] === b && z[1] >= l)); };
  const seats = b => b.k === 'desk' ? 1 : 1 + 3 * (b.tier || 1) - MODS.lore.seat(b), labOf = e => labs().find(b => b.who && b.who.includes(e.id));
  const whoOf = b => (b.who || []).map(id => byId(G.elves, id)).filter(Boolean);
  const reading = b => G.elves.filter(e => e.job && e.job.k === 'study' && e.job.id === b.id);
  const assign = (b, e) => { b.who ||= []; if (b.who.includes(e.id)) { b.who = b.who.filter(i => i !== e.id); if (e.job && e.job.k === 'study') e.job = null; return ''; } if (whoOf(b).length >= seats(b)) return b.k === 'desk' ? 'За столом одно место. Сначала снимите того, кто учится' : 'Все места заняты. Новый ярус даёт ещё 3 места.'; for (const q of G.blds) if (q.who) q.who = q.who.filter(i => i !== e.id); b.who.push(e.id); if (!e.ord && e.job && !['sleep', 'eat', 'fight', 'rescue', 'flee'].includes(e.job.k)) e.job = null; return ''; };
  const dark = () => G.lv.blood > 0 || R().dark;

  MODS.study = {
    /* изучен ли узел: MODS.study.know('sad3') */
    know: id => !!X[id] && lvOf(X[id].b) >= split(id)[1],
    got, title, lvOf, labs, nowAt,
    /* есть ли там что изучать: у Древа знаний всегда (без выбора копят запас), у стола только простой узел очереди */
    canAt: b => b.k !== 'desk' || !!nowAt(b),
    /* узел выбран, место есть, а учить некому: сами эльфы за стол не садятся */
    alone: () => { const l = labs().filter(nowAt); return l.length && !l.some(b => whoOf(b).length || reading(b).length) ? title(...nowAt(l[0])) : ''; },
    idle: e => !e && !labs().some(nowAt) && (done('lib').length || cans().length > 0) && ALL().some(b => b !== 'blood' && lv(b) < NODE[b].length),
    init(G) {
      G.res ??= { q: [], p: {} }; if (G.res.lv) return;
      // партии до появления узоров уже умеют всё, что раньше было открыто сразу
      G.res.lv = {}; for (const b in PAT) G.res.lv[b] = G.log.length ? OLD[b] || 0 : 0; // у новой игры летопись ещё пуста
      if (G.log.length && G.quest >= FORGE_Q) G.quest++;
    },
    /* основателям по семь сотен лет, что-то они помнят и без Древа знаний */
    start(l) {
      const m = Object.keys(OLD).filter(b => b !== 'metal').map(b => [b, Math.max(...l.map(e => e.sk[PAT[b].w]))]).sort((x, y) => y[1] - x[1]), o = m.filter((q, i) => !i || q[1] >= 6).map(q => q[0]);
      if (Math.max(...l.map(e => e.sk.craft)) >= 9) o.push('metal'); for (const b of o) R().lv[b] = Math.max(R().lv[b], 1);
      say(`Основатели помнят узоры: ${o.map(b => title(b, 1)).join(', ')}. Остальное изучают за Столом знаний и в Древе знаний.`);
    },
    dead(e) { for (const b of G.blds) if (b.who) b.who = b.who.filter(i => i !== e.id); },
    slow(dt) {
      /* выросло Древо знаний: тот, кто учился за столом, сам переходит туда, один раз */
      { const L = done('lib')[0], d = L && !R().mv && done('desk').find(b => whoOf(b).length); if (L && !R().mv) { R().mv = 1; if (d && !whoOf(L).length) { const e = whoOf(d)[0]; assign(L, e); if (e.job && e.job.k === 'study') e.job = null; say(`Теперь учится в Древе знаний: ${e.n}. Там можно изучать любые узлы.`, 'good', ctr(L).x, ctr(L).y); } } }
      const n = now(); if (n && rest(...n) && G.t - (R().s ?? -1e9) < DAY / 2) { R().m ??= {}; const k = key(...n); R().m[k] = (R().m[k] || 0) + dt; }
      if (!R().dark && done('lib').length && (G.capt.length || G.taint >= 5 || G.elves.some(e => e.kn && e.kn.blood))) { R().dark = 1; if (!G.lv.blood) say('В Древе знаний открылась запретная ветвь: Песнь крови. Теперь её можно изучать.', 'warn'); }
    },
    month() {
      for (const id in X) { const q = X[id]; if (q.exp && lv(q.b) < split(id)[1] && !lived(...split(id)) && q.exp[1]()) { R().x ??= {}; R().x[id] = 1; say(`${q.exp[0]}. Узел «${q.n}» теперь изучат на четверть быстрее.`, 'good'); } }
      const D = labs().find(b => whoOf(b).length); if (!D || labs().some(b => whoOf(b).length && nowAt(b)) || ALL().every(b => lv(b) >= NODE[b].length || b === 'blood')) return;
      if (!now() || R().nt > G.t) return; R().nt = G.t + DAY * 6; const c = ctr(D); say('Простые узлы кончились, за столом ждут. Для остальных нужно Древо знаний.', 'warn', c.x, c.y);
    },
    /* работа назначенного: важнее прочих дел, но не голода, сна, боя и спасения урожая */
    job(e) { const z = MODS.lore.job(e); if (z) return z; const b = labOf(e); return b && nowAt(b) ? { k: 'study', id: b.id } : null; },
    room(b, e) { if (b.k === 'desk' && !nowAt(b)) return false; return whoOf(b).includes(e) || new Set([...reading(b).filter(q => q !== e), ...(nowAt(b) ? whoOf(b) : [])]).size < seats(b); },
    /* v знаний принёс эльф за шаг учёбы */
    gain(v, at) {
      const q = nowAt(at); if (at && at.k === 'desk') v *= DESK; if (!q) { G.know += v; return; }
      const [b, l] = q, k = key(b, l), need = costAt(b, l) - got(b, l), top = R().q[0] === q; if (top) R().s = G.t;
      /* знаний хватает, но узел ещё не созрел: труд учёных идёт в следующий по очереди, а без очереди в запас */
      if (need <= 0 && aged(b, l) < rest(b, l)) { const z = R().q[1], y = z && costAt(...z) - got(...z); if (z && y > 0) R().p[key(...z)] = got(...z) + v; else G.know += v; return; }
      const x = need > 0 ? Math.min(G.know, v * BOOST) : 0; G.know -= x; R().p[k] = got(b, l) + v + x;
      if (R().p[k] < costAt(b, l) || aged(b, l) < rest(b, l)) return; delete R().p[k]; if (R().m) delete R().m[k]; R().q = R().q.filter(z => z !== q); if (PAT[b]) { R().lv[b] = l; G.st.learn = (G.st.learn || 0) + 1; say(`Узор разгадан: ${title(b, l)}. ${what(b, l).split('\n').join(' ')}`, 'good'); } else levelUp(b); FX.push({ k: 'chord' });
      const n = nowAt(at), c = ctr(at || done('lib')[0] || G.blds[0]); if (n) say(`Дальше изучают: ${title(...n)}.`, ''); else if (now() && done('lib').length) say(`Дальше в очереди: ${title(...now())}. Изучат у Древа знаний.`, ''); else if (now()) say(`Дальше «${title(...now())}», для него нужно Древо знаний. Или выберите узел до ${SIMPLE} знаний.`, 'warn', c.x, c.y);
    },
    test: { X, OLD, rest, aged, barred, lived, title, add, drop, now, assign, costAt, NODE, PAT, full: () => { for (const b in PAT) G.res.lv[b] = PAT[b].l.length; } }
  };

  /* одна строка пользы для плитки узла; полный текст в карточке */
  const GIVE = {
    vine: ['Цветок-рычаг, чуткая дверь, мастерская лиан', 'Мох, что чует врага. Петля и шипы', 'Отвод реки, ров и затвор', 'Мастерские у реки: на 30% быстрее'],
    home: ['Здание «Круг песен», запас маны +60', 'Прочность зданий: +50%', 'Новая мебель: на ступень лучше', 'Здания до третьего яруса', 'Дом переезжает на новое место', 'Своя комната для пары: настроение +2', 'Раз в год храм лечит горе или раны', 'Дом сам закрывает пролом в набег'],
    wood: ['Клинок: вблизи на 5% сильнее лука', 'Кора: защита от +15% до +50%', 'Флейта манит зверей, лира продлевает песни', 'Старая вещь: на ступень лучше'],
    metal: ['Живая кузня: 2 слитка из кочки руды', 'Урон оружия и защита коры: +5%', 'Самые чистые слитки из-под корней', 'Небесные слитки: от 3 до 5, раз в 4 года'],
    guard: ['Стены и калитки', 'Мост через брод: до 6 клеток', 'Засада: до 6 эльфов в листве', 'Воры сначала обыщут пустой дом', 'Набег придёт, откуда вы скажете', 'Поединок с вожаком'],
    road: ['Галька: ходьба +50%. Арки и родник'],
    sad: ['Грядкам у воды не страшна засуха', 'Припас: портится на 1% в месяц', 'Новый росток из двух растений', '30 еды осенью: 8 семян весной', 'Грядки у Сердца живут и зимой'],
    rune: ['Рунный стол. Одежда служит вдвое дольше', 'Огонь, молния и холод на оружии', 'Плащ теплее или вечный', 'Яд, лунный свет, тишина, страх', 'Руны для колец и венца', 'Великие кольца: Лета, Росы, Тумана'],
    cloth: ['Цвет рубах и праздничный наряд', 'Гобелен: красота комнаты +2', 'Чары в янтаре: поёт любой, без маны', 'Мастер создаёт лучшую вещь жизни'],
    lore: ['Свитки: навык +1, до 6', 'Навык ученика растёт вдвое быстрее', 'Торговцы приходят по вашему зову', 'Указ главы выбираете вы', 'Усталость веков: −20', 'Чужой учёный или дело, вплетённое в дерево'],
    grow: ['Рост деревьев: +50%', 'Урожай: +25%. Лунный корень', 'Песни над домами: +30%. Урожай: +50%', 'Здание «Мировое древо»', 'Взрослое дерево переходит на новое место', 'Сад созревает второй раз за год'],
    beast: ['Приручение: совы и волки', 'Приручение: медведи', 'Ручные звери: на 50% сильнее', 'Белый олень: настроение +12', 'Волк или медведь на посту', 'Зверь идёт в поход с отрядом'],
    thorn: ['Терновник против врагов', 'Урон эльфов: +10%', 'Древни встают на защиту', 'Дозорные древа: выстрелы вдвое чаще', 'Колючки сразу там, где покажете', 'Древень сам встаёт в набег'],
    moon: ['Лечение: ритуал и чары', 'Дождь по вашему зову', 'Пение ночью: +60%', 'Прирост маны: +100%', 'Набег приходит позже', 'Скверна: от −10 до −45', 'Ушедший эльф возвращается'],
    blood: ['Жертвы вместо маны', 'Урон всем врагам: от 15', 'Демон на полтора месяца', 'Поглощает до 25 врагов', 'Пленник умирает вместо эльфа', 'Демон служит, пока ему платят']
  };
  const gives = (b, l) => GIVE[b] && GIVE[b][l - 1] || what(b, l).split('\n')[1] || what(b, l);
  /* ---------- Экран ---------- */
  const B = (a, v, t, k, off) => `<button data-m="study" data-a="${a}" data-v="${v}" ${k ? `class="${k}"` : ''} ${off ? 'disabled' : ''}>${t}</button>`;
  const card = (t, h) => `<div class="card flat"><h3>${t}</h3>${h}</div>`, U = { n: '', who: 0 };
  const bar = (...a) => window.ELF.ctx.bar(...a), ordTxt = e => window.ELF.ctx.ordTxt(e); // помощники экрана живут внутри ui.js
  const doing = e => e.down ? 'лежит без сил' : ordTxt(e);
  const mon = m => m < 1 ? 'меньше месяца' : `около ${Math.ceil(m)} мес`;
  const speed = b => [...new Set([...whoOf(b), ...reading(b)])].reduce((a, e) => a + RATE * spd(e, 'study'), 0) * 62 * PACE * (b.k === 'desk' ? DESK : 1);
  /* темп: как учат сейчас, а если никто не назначен, как учил бы лучший */
  const same = (p, q) => !!p && !!q && p[0] === q[0] && p[1] === q[1], onIt = n => labs().filter(b => same(nowAt(b), n)), noLib = (b, l) => !done('lib').length && !simple(b, l);
  const pace = () => { const v = labs().reduce((a, b) => a + speed(b), 0); return v || Math.max(...G.elves.map(e => RATE * spd(e, 'study')), .1) * 62 * PACE; };
  /* сколько ещё учить: запас знаний покрывает до двух третей остатка */
  const left = (b, l, v) => { const n = costAt(b, l) - got(b, l), s = Math.min(G.know, n * BOOST / (BOOST + 1)); return Math.max(n > 0 ? (n - s) / v : 0, rest(b, l) - aged(b, l)); };
  const opens = (b, l) => {
    const o = []; for (const k in BUILD) { const q = BUILD[k].need; if (q && !BUILD[k].old && q[0] === b && q[1] === l) o.push(`здание «${BUILD[k].n}», хор от ${BUILD[k].choir}`); }
    for (const k in RITUAL) { const q = RITUAL[k], r = q.b === b ? [0, 1, 2].filter(r => rankAt(q, r) === l) : []; if (r.length) o.push(q.one ? q.n : `${q.n}: ${r.map(i => RANKS[i].toLowerCase()).join(', ')}`); }
    if (l === 1 && SPELL[b]) o.push(`чары «${SPELL[b].n}»`); for (const k in SPELL) if (SPELL[k].b === b && (SPELL[k].lvl || 1) === l) o.push(`чары «${SPELL[k].n}»`); return o;
  };
  /* подсказки узла: что нужно, чтобы изучить, и чего не хватит потом, чтобы применить */
  const plur = (...a) => window.ELF.ctx.plural(...a), folk = n => { const m = n - G.elves.length; return m > 0 ? `ещё ${m} ${plur(m, 'эльф', 'эльфа', 'эльфов')} в хор` : ''; };
  const row = (ok, t, more, go) => { const h = `<span>${ok ? '<s class="ck y"></s>' : '<s class="ck n"></s>'} ${t}</span><b class="${ok ? 'pl' : 'mi'}">${more}</b>`; return go ? `<button class="rel" data-m="study" ${go}>${h}</button>` : `<div class="th req">${h}</div>`; };
  const toLearn = (b, l) => {
    const o = [], L = simple(b, l) ? labs() : done('lib'), n = costAt(b, l), x = Math.min(n, got(b, l)) | 0;
    for (let i = 1; i < l; i++) { if (lv(b) < i) o.push(row(0, `Узел «${title(b, i)}»`, 'сначала он', `data-a="node" data-v="${key(b, i)}"`)); }
    const q = X[key(b, l)] || {};
    for (const r of q.req || []) { const z = split(r); if (!NODE[z[0]]) continue; const ok = lv(z[0]) >= z[1]; o.push(row(ok, `Узел «${title(...z)}»`, ok ? 'изучен' : 'сначала он', ok ? '' : `data-a="node" data-v="${r}"`)); }
    if (q.lock) { const ok = q.lock[1](); o.push(row(ok, q.lock[0], ok ? 'есть' : q.lock[2])); }
    if (q.alt && NODE[split(q.alt)[0]] && lv(split(q.alt)[0]) >= split(q.alt)[1]) o.push(row(0, `Не выбран узел «${title(...split(q.alt))}»`, 'уже выбран, это навсегда'));
    if (q.exp) { const ok = lived(b, l); o.push(`<div class="th req"><span>${ok ? '<s class="ck y"></s>' : '<s class="ck o"></s>'} ${q.exp[0]}</span><b class="${ok ? 'pl' : ''}">${ok ? 'цена и срок меньше на четверть' : 'если случится, будет на четверть быстрее'}</b></div>`); }
    if (!L.length) o.push(row(0, simple(b, l) ? 'Здание «Стол знаний»' : 'Здание «Древо знаний»', !simple(b, l) && folk(BUILD.lib.choir) || 'постройте его', 'data-a="go" data-v="build"'));
    const w = L.some(q => whoOf(q).length || reading(q).length); if (!w) o.push(row(0, 'Эльф, который изучает', L.length ? 'назначьте вверху экрана' : 'после здания'));
    o.push(`<div class="th req"><span>Уже изучено</span><b>${x} из ${n}</b></div>`, `<div class="th req"><span>${w ? 'Осталось' : 'Займёт у лучшего знатока'}</span><b>${mon(left(b, l, pace()))}</b></div>`); if (G.know >= 1) o.push(`<div class="th req"><span>Знаний в запасе, с ними быстрее</span><b>${G.know | 0}</b></div>`); if (rest(b, l)) o.push(`<div class="th req"><span>Созревает, месяцев учёбы</span><b>${Math.min(rest(b, l), aged(b, l)).toFixed(1).replace('.', ',')} из ${String(rest(b, l)).replace('.', ',')}</b></div>`); return o.join('');
  };
  const EXTRA = {
    home2: () => [['Камень', G.stone_n > 0 ? '' : 'добыть у скал']], home4: () => [['Здание второго яруса', G.blds.some(b => b.tier > 1) ? '' : 'вырастить второй ярус']],
    metal1: () => [['Болотная руда', G.bog.some(b => b.st === 2) || G.bar[1] ? '' : 'выкопать с 4-го по 7-й месяц']],
    metal2: () => [['Живая кузня', done('forge').length ? '' : 'вырастить'], ['Слиток', Object.values(G.bar).some(v => v > 0) ? '' : 'выплавить в кузне']],
    metal3: () => [['Песнь роста, узел «Быстрый рост»', G.lv.grow > 0 ? '' : 'изучить'], ['Певец с пением 8', G.elves.some(e => e.sk.sing >= 8) ? '' : 'такого пока нет']],
    wood1: () => TREE(), wood2: () => TREE()
  };
  const TREE = () => [['Взрослый дуб или берёза', G.tree.some(t => t && t.g >= 1 && t.s !== 'apple') ? '' : 'вырастить']];
  const toUse = (b, l) => {
    const o = (EXTRA[key(b, l)] || (() => []))();
    for (const k in BUILD) { const q = BUILD[k], n = q.need; if (!q.old && n && n[0] === b && n[1] === l) o.push([`${q.n}: хор ${q.choir}, деревьев ${q.mask.join('').replace(/[^#]/g, '').length}`, [folk(q.choir), q.mana > manaCap() ? 'больше запас маны' : ''].filter(Boolean).join(', ')]); }
    for (const k in RITUAL) { const q = RITUAL[k]; if (q.b === b) for (const r of [0, 1, 2]) if (rankAt(q, r) === l) o.push([`${q.n}${q.one ? '' : ', ' + RANKS[r].toLowerCase()}: хор ${q.choir[r]}`, [folk(q.choir[r]), r && !done('ring').length ? 'Круг песен' : '', r > 1 && !done('hall').length ? 'Зал собраний' : '', q.vic && G.capt.length < q.vic[r] ? `жертв ${q.vic[r]}` : ''].filter(Boolean).join(', ')]); }
    return o.map(([t, no]) => row(!no, t, no || 'хватает')).join('');
  };
  const nodeHtml = (b, l) => {
    const q = inQ(b, l), no = q < 0 && lv(b) < l ? barred(b, l) : '', at = lv(b), o = opens(b, l), use = toUse(b, l), txt = `<h3>${title(b, l)}</h3><small>${what(b, l)}</small>${o.length ? `<small>${at >= l ? 'Открыто' : 'Откроет'}: ${o.join('; ')}.</small>` : ''}`, after = use ? `<h3 class="rh">${at >= l ? 'Чтобы применить' : 'А чтобы потом применить'}</h3>${use}` : '';
    if (at >= l) return `<div class="card flat tinf">${txt}<span class="m">Уже изучено.</span>${MODS.lore.ui.node(b, l)}${after}</div>`;
    return `<div class="card flat tinf">${txt}<div class="row">${q === 0 || no ? '' : B('now', b + ':' + l, l - at > 1 ? 'Изучать, начиная с предыдущих' : 'Изучать сейчас', 'go')}${q < 0 ? now() && !no ? B('add', b + ':' + l, 'В очередь') : '' : B('drop', b + ':' + l, q ? 'Убрать из очереди' : 'Прекратить')}${MODS.handy.pinBtn('node', b + ':' + l)}</div>${no ? `<small class="mi">${no}.</small>` : ''}<h3 class="rh">Чтобы изучить</h3>${toLearn(b, l)}${after}</div>`;
  };
  /* чего ждёт узел: [класс, строка]. can: можно начать прямо сейчас */
  const LOCKT = t => t.replace(/^(Есть|Готов) /, '').replace(/^Разбужен хоть один древень/, 'разбуженный древень');
  const state = (b, l) => {
    const q = inQ(b, l), x = X[key(b, l)] || {}, m = left(b, l, pace()), t = `${Math.ceil(costAt(b, l) - got(b, l))} знаний, ${m < 1 ? 'меньше месяца' : Math.ceil(m) + ' мес'}`; if (lv(b) >= l) return ['have', 'изучено']; if (q >= 0 && !(q === 0 && !noLib(b, l)) && labs().some(d => d.k === 'desk' && whoOf(d).length && same(nowAt(d), [b, l]))) return ['cur', `изучают: ещё ${m < 1 ? 'меньше месяца' : Math.ceil(m) + ' мес'}`]; if (!q && noLib(b, l)) return ['que', 'выбрано, ждёт Древа знаний']; if (!q) return ['cur', `изучают: ещё ${m < 1 ? 'меньше месяца' : Math.ceil(m) + ' мес'}`]; if (q > 0) return ['que', `${q + 1}-е в очереди`];
    if (x.alt && lvOf(split(x.alt)[0]) >= split(x.alt)[1]) return ['far', 'закрыто навсегда']; const o = []; if (lv(b) + 1 < l) o.push(`«${title(b, l - 1)}»`); for (const r of x.req || []) { const z = split(r); if (NODE[z[0]] && lv(z[0]) < z[1]) o.push(`«${title(...z)}»`); }
    if (x.lock && !x.lock[1]()) o.push(LOCKT(x.lock[0])); return o.length ? ['far', `Сначала: ${o.join(', ')}`] : barred(b, l) ? ['far', 'занято соседним выбором'] : noLib(b, l) ? ['far', 'Нужно Древо знаний'] : ['can', t];
  };
  const tile = (b, l, full) => { const [c, t] = state(b, l), id = key(b, l), pr = c === 'have' ? 0 : Math.min(1, got(b, l) / costAt(b, l)) * 100, on = U.n === id; return `<button class="${c}${on ? ' on' : ''}" data-m="study" data-a="node" data-v="${id}">${full ? `<em>${name(b)}</em>` : ''}${title(b, l)}<u>${gives(b, l)}</u><i>${t}</i>${pr ? `<s style="width:${pr}%"></s>` : ''}</button>${on ? nodeHtml(b, l) : ''}`; };
  /* изученное свёрнуто. Из следующих узлов новичку видны три, остальные, когда изучены два или игрок раскрыл ветвь */
  const far = (b, n) => n > 3 && lv(b) < 2 && !U['m' + b];
  const tree = l => l.map(b => { const n = NODE[b].length, h = Math.min(lv(b), n), all = NODE[b].map((q, i) => i + 1), next = all.filter(l => l > h), cut = far(b, next.length), show = [...(U['h' + b] ? all.filter(l => l <= h) : []), ...(cut ? next.slice(0, 3) : next)];
    return `<div class="tb"><div class="tbh"><span><b>${name(b)}</b><small>${PAT[b] ? PAT[b].d : ABOUT[b]}</small></span>${h ? B('have', b, `${h < n ? `Изучено ${h} из ${n}` : 'Изучено всё'}${U['h' + b] ? '<s class="ck u"></s>' : '<s class="ck d"></s>'}`) : ''}</div>${show.length ? `<div class="tr">${show.map(l => tile(b, l)).join('')}</div>` : ''}${cut ? `<div class="row">${B('more', b, `Дальше в ветви: ${next.length - 3}`)}</div>` : ''}</div>`; }).join('');
  const cans = () => ALL().flatMap(b => NODE[b].map((n, i) => [b, i + 1])).filter(q => state(...q)[0] === 'can').sort((p, q) => costAt(...p) - got(...p) - costAt(...q) + got(...q));
  /* что изучают сейчас: одинаково на экране древа и в карточке Древа знаний */
  const cur = who => {
    const n = now(); if (!n) return ''; const l = labs(), T = []; for (const b of l) { const q = nowAt(b); if (q && !T.some(z => same(z, q)) && (b.k !== 'desk' || whoOf(b).length || reading(b).length || !done('lib').length)) T.push(q); } if (!T.length) T.push(n);
    const say1 = (q, v) => v ? `Осталось ${mon(left(q[0], q[1], v))}, если не отвлекать.` : !l.length ? 'Начнут, когда будет где учиться.' : !onIt(q).length ? 'Ждёт Древа знаний: за столом изучают узлы до ' + SIMPLE + ' знаний.' : 'Никто не изучает, назначьте эльфа.';
    const wait = R().q.filter(q => !T.some(z => same(z, q)));
    return T.map((q, i) => card(`${onIt(q).some(b => whoOf(b).length || reading(b).length) ? 'Изучают' : 'Выбрано'}: ${title(...q)}`, `${bar('Готово', got(...q), costAt(...q), '#ffe08a', `${got(...q) | 0} из ${costAt(...q)}`)}<small>${say1(q, onIt(q).reduce((a, b) => a + speed(b), 0))}${i === T.length - 1 && wait.length ? ` Потом: ${wait.map(z => title(...z)).join(', ')}.` : ''}</small>${who && i === T.length - 1 ? `<div class="wh" style="margin-bottom:0"><small>Учит: ${who.map(e => e.n).join(', ')}.</small>${B('lib', l.find(b => whoOf(b).length).id, 'Кто изучает')}</div>` : ''}`)).join('');
  };
  const elfRow = (b, e) => { const on = whoOf(b).includes(e); return `<button class="rel${on ? ' sel' : ''}" data-m="study" data-a="who" data-v="${b.id}:${e.id}"><span>${e.n}<small>${doing(e)}</small></span><b>учёба ${e.sk.study | 0}${on ? ', снять' : ''}</b></button>`; };
  const lab = b => {
    const w = whoOf(b), all = G.elves.slice().sort((x, y) => y.sk.study - x.sk.study);
    let h = (b.k === 'desk' ? `<p>Узлы: до ${SIMPLE} знаний.\nСкорость учёбы: −30%.\nОстальное изучают в Древе знаний.</p>` : `<p>Назначенные эльфы изучают здесь то, что выбрано в древе исследований.</p>`) + (cur() || card('Исследование не выбрано', '<small>Откройте древо и выберите, что изучать.</small>')) + `<div class="row">${B('go', 'tree', 'Открыть древо исследований', 'go')}</div>`;
    h += card(`Назначены: ${w.length} из ${seats(b)}`, `${w.map(e => elfRow(b, e)).join('')}${!w.length || U.who && b.k !== 'desk' ? all.filter(e => !w.includes(e)).slice(0, U.who ? 99 : 3).map(e => elfRow(b, e)).join('') : ''}${b.k === 'desk' && w.length ? '' : `<div class="row">${B('list', 1, U.who ? 'Свернуть' : w.length ? 'Назначить ещё' : 'Показать всех')}</div>`}<small>${b.k === 'desk' && w.length ? 'Место одно: чтобы сменить эльфа, снимите этого. ' : ''}${w.length ? 'Назначенный изучает постоянно. Отвлекут его еда, сон, бой, гибнущий урожай и хор, где не хватает голоса.' : 'Коснитесь имени, чтобы назначить. Чем выше учёба, тем быстрее.'}</small>`);
    if (G.know >= 1) h += `<p>Запас знаний: ${G.know | 0}. Пока он есть, исследование идёт втрое быстрее.</p>`;
    return h;
  };
  const elfB = e => `<button data-e="${e.id}">${e.n}</button>`;
  const anim = () => { const l = G.animals.filter(a => !a.tame && !tameOk(a)); return l.slice(0, 8).map(a => `<button class="rel" data-m="study" data-a="tame" data-v="${a.id}"><span>${aName(a)}<small>хор ${ANIMAL[a.k].choir}</small></span><b>${a.want === 1 ? `поют, ${(a.p || 0) * 100 | 0}%` : 'приручить'}</b></button>`).join(''); };
  const rites = () => { const n = open1().length; return `<div class="row">${n || G.rit ? B('rit', 1, G.rit ? 'Идёт ритуал: показать' : `Провести ритуал, доступно ${n}`, 'go') : ''}</div>${n || G.rit ? '' : '<p>Пока ни один ритуал не доступен: не хватает голосов, знаний или жертв.</p>'}`; };
  /* ритуалы, для которых всё есть: знания, здания, голоса и жертвы. Мана не в счёт, она копится сама */
  const open1 = () => Object.keys(RITUAL).flatMap(k => [0, 1, 2].filter(r => fitR(k, r) && (G.foes.length || !WARR.includes(k))).map(r => [k, r]));
  const fitR = (k, r) => !rankOk(k, r) && G.elves.length >= RITUAL[k].choir[r] && !(RITUAL[k].vic && G.capt.length < RITUAL[k].vic[r]);
  const food = b => { const p = Object.keys(G.pan).filter(k => G.pan[k] >= 1).sort((x, y) => G.pan[y] - G.pan[x]); return card(`Еда: ${G.food | 0} из ${foodCap()}`, `<small>Хватит на ${foodMonths().toFixed(1).replace('.', ',')} мес. ${p.length ? p.map(k => `${FOODN[k] || k} ${Math.round(G.pan[k])}`).join(', ') + '.' : 'Пусто.'}</small><small>${b.k === 'cellar' ? '' : `${b.tier > 1 ? `Запас еды с ярусами: +${200 * b.tier}.\n` : ''}Сверх запаса еда портится быстрее.`}</small><div class="row">${B('go', 'plant:store', 'Порции и запас')}</div>`); };
  const HOME = b => MODS.bed.card(b) + `<small>${bedsOf(b) > G.elves.filter(e => e.home === b.id).length ? 'На свободные места могут прийти новые эльфы.' : 'Чтобы пришли новые эльфы, нужен ещё дом или ярус.'}</small>`;
  const CARD = {
    lib: lab, desk: lab, forge: b => MODS.craft.ui.forge(b), cellar: food, store: food, bud: HOME, leaf: HOME, clan: HOME,
    heart: () => rites(), ring: () => `<p>Мана ${G.mana | 0} из ${manaCap() | 0}.</p>` + rites(),
    hall: () => rites() + `<div class="row"><button data-m="calling" data-a="" data-pg="1">Глава, наряды и призвания</button></div>`,
    tower: b => `<p>Дальность: ${6 + 2 * (b.tier || 1)} клеток.\nУрон: ${Math.round((5 + 4 * (b.tier || 1)) * (G.lv.thorn > 1 ? 1.15 : 1))}.\nВыстрел: раз в ${G.lv.thorn > 3 ? '0,8' : '1,6'} секунды.</p>`,
    pen: () => { const t = G.animals.filter(a => a.tame), a = anim(); return card(`Звери-друзья: ${t.length} из ${tameCap()}`, `${t.slice(0, 12).map(a => `<button class="rel" data-m="study" data-a="see" data-v="${a.id}"><span>${a.nm || aName(a)}</span><b>показать</b></button>`).join('')}${a ? `<h3 class="rh">Можно приручить</h3>${a}` : '<small>Рядом нет зверей, которых можно приручить.</small>'}`); },
    bath: () => { const l = G.elves.filter(e => e.hp < 95 || e.wnd); return card(l.length ? `Раненых: ${l.length}` : 'Все здоровы', `${l.length ? `<div class="row wrap">${l.map(e => `<button data-e="${e.id}">${e.n}<small>${e.wnd ? 'рана' : 'здоровье ' + (e.hp | 0)}</small></button>`).join('')}</div>` : ''}<small>Эльфы со здоровьем ниже 55 приходят сами.</small>`); }
  };
  const FOODN = { berry: 'ягоды', grain: 'колос', shroom: 'грибы', moon: 'корень', wild: 'дикое', fruit: 'яблоки', flesh: 'плоть', milk: 'молоко', ...FOOD2 };
  const goLib = () => { const b = labs()[0], w = labs().flatMap(whoOf); if (!b) return `<div class="card flat"><h3>Изучать пока негде</h3><small>Вырастите Стол знаний, хватит одного эльфа и одного дерева. За ним изучают узлы до ${SIMPLE} знаний.\nДля остальных нужно Древо знаний, хор из четырёх эльфов.</small><div class="row">${G.blds.some(q => q.k === 'desk') ? '' : B('desk', 1, 'Вырастить Стол знаний', 'go')}${B('go', 'build:lore', 'Все здания')}</div></div>`;
    if (w.length) return `<div class="wh"><small>${w.length > 1 ? 'Изучают' : 'Изучает'}: ${w.map(e => e.n).join(', ')}.${now() ? '' : ' Выберите узел ниже.'}</small>${B('lib', b.id, 'Кто изучает')}</div>`; const l = G.elves.slice().sort((x, y) => y.sk.study - x.sk.study).slice(0, 3);
    return `<div class="card flat"><h3>Кто будет изучать?</h3><div class="row wrap">${l.map(e => B('who', `${b.id}:${e.id}`, `${e.n}<small>учёба ${e.sk.study | 0}</small>`)).join('')}${B('lib', b.id, 'Другой эльф')}</div></div>`; };
  MODS.study.ui = {
    main: b => CARD[b.k] ? CARD[b.k](b) : '', fitR, goLib,
    /* пункты меню, которым пока нечего показать, скрыты */
    menu: () => ({ magic: !!(G.rit || G.capt.length || open1().length || Object.values(G.lv).some(v => v) || G.elves.some(e => e.kn && Object.values(e.kn).some(v => v))) }),
    treePage() {
      const c = cans(), t = U.tab || 'now', tabs = `<div class="tabs">${[['now', `Можно сейчас: ${c.length}`], ['pat', 'Все узоры'], ['song', 'Все песни']].map(q => B('tab', q[0], q[1], t === q[0] ? 'on' : '')).join('')}</div>`;
      const hid = dark() ? '' : `<div class="card flat"><h3>Скрытая ветвь</h3><small>Откроется, когда есть Древо знаний и пленник, или скверна 5 (сейчас ${G.taint | 0}), или эльф, знающий запретное.</small></div>`;
      return ['Древо исследований', '<p data-intro="tree">Узел открывает здание, вещь или умение.' + (t === 'pat' || t === 'song' ? ' Светлые можно изучать сейчас, пунктирные пока нет.' : '') + '</p>' + (now() && labs().flatMap(whoOf).length ? cur(labs().flatMap(whoOf)) : cur() + goLib()) + tabs + (t === 'pat' ? tree(Object.keys(PAT)) : t === 'song' ? tree(ALL().filter(b => !PAT[b])) + hid : c.length ? `<div class="tr">${c.map(q => tile(...q, 1)).join('')}</div>` : '<p>Сейчас начать нечего. Чего не хватает, написано на узлах в разделах «Все узоры» и «Все песни».</p>')];
    },
    /* магия: только то, что роща уже умеет */
    magicPage() {
      const l = Object.keys(BRANCH).filter(b => G.lv[b] > 0), s = Object.keys(SPELL).filter(b => b !== 'ice' || month() > 10).map(b => [b, G.elves.filter(e => knows(e, b))]).filter(q => q[1].length); if (G.foes.length) { const n = G.elves.some(e => e.down) ? ['moon', 'thorn'] : ['thorn', 'moon'], w = b => n.includes(b) ? n.indexOf(b) : 2; s.sort((p, q) => w(p[0]) - w(q[0])); } // в набег первыми Оковы и Исцеление
      return rites() + (s.length ? `<h3 class="rh">Чары</h3>${s.map(([b, w]) => card(SPELL[b].n, `<small>${SPELL[b].d}</small><span class="m">${SPELL[b].mana ? 'Мана ' + SPELL[b].mana : 'Мана не нужна'}. Коснитесь того, кто споёт:</span><div class="row wrap">${w.sort((p, q) => q.sk.sing - p.sk.sing).slice(0, 6).map(e => `<button data-sp="${b}" data-who="${e.id}">${e.n}<small>пение ${e.sk.sing | 0}</small></button>`).join('')}</div>`)).join('')}<p>Если маны мало, певец платит телом.\nИстощение: +3 за каждую недостающую единицу маны.</p>` : '') + (l.length ? `<h3 class="rh">Роща умеет</h3>${l.map(b => card(BRANCH[b].n, SONG[b].slice(0, G.lv[b]).map(t => `<small>${t}</small>`).join(''))).join('')}` : '') + `<div class="row">${B('go', 'tree', 'Чему ещё можно научиться')}</div>`;
    },
    /* открыть узел: раздел и свёрнутая ветвь раскрываются сами */
    show(v) { const [b, l] = split(v); if (!NODE[b]) return; U.n = v; U.tab = PAT[b] ? 'pat' : 'song'; if (lv(b) >= l) U['h' + b] = 1; else U['m' + b] = 1; },
    act(a, v, C) {
      const [x, y] = String(v || '').split(':'), look = c => C.lookAt(c.x, c.y);
      if (a === 'more') { U['m' + v] = 1; return; } if (a === 'have') { U['h' + v] = !U['h' + v]; return; } if (a === 'tab') { U.tab = v; U.n = ''; C.top(); return; } if (a === 'node') { if (U.n === v) U.n = ''; else if (typeof document !== 'undefined' && document.querySelector(`#sheet .tr [data-v="${v}"]`)) U.n = v; else MODS.study.ui.show(v); if (U.n && typeof document !== 'undefined') setTimeout(() => { const n = document.querySelector('#sheet .tr .on'), sb = document.getElementById('sb'), z = sb && sb.querySelector('.tabs'); if (n && sb) sb.scrollTop += (n.getBoundingClientRect().top - sb.getBoundingClientRect().top - (z ? z.getBoundingClientRect().height : 0)) / (n.getBoundingClientRect().width / n.offsetWidth || 1) - 4; }, 60); return; } if (a === 'list') { U.who = U.who ? 0 : 1; return; }
      if (a === 'now') { const no = add(x, +y, 1); if (no) return no; const n = now(), w = onIt(n).flatMap(whoOf); C.toast(w.length ? `Изучают «${title(...n)}»: ${w.map(e => e.n).join(', ')}` : 'Исследование выбрано. ' + (onIt(n).length ? 'Теперь назначьте эльфа изучать.' : simple(...n) ? 'Его начнут, когда будет Стол знаний.' : 'Для него нужно Древо знаний.'), w.length ? 'good' : 'warn'); if (!w.length) C.top(); return; } if (a === 'add') return add(x, +y); if (a === 'drop') { drop(x, +y); return; }
      if (a === 'who') { const b = byId(G.blds, +x), e = byId(G.elves, +y); return b && e ? assign(b, e) : ''; }
      if (a === 'desk') { C.startPut({ m: 'build', k: 'desk' }); return; }
      if (a === 'rit' || a === 'go') { C.open(a === 'rit' ? 'rit' : v); return; }
      if (a === 'lib') { const b = byId(G.blds, +v); if (b) { C.sel = { t: 'bld', id: b.id }; const s = C.sel; C.open('sel'); C.sel = s; look(ctr(b)); } return; }
      if (a === 'see') { const q = byId(G.animals, +v); if (q) { C.sel = { t: 'animal', id: q.id }; C.open('sel'); look(q); } return; }
      if (a === 'tame') { const q = byId(G.animals, +v); if (q) q.want = q.want === 1 ? 0 : 1; }
    }
  };
}
