/* Песни леса: лишний урожай. В 9-м и 10-м месяцах, если еды больше, чем входит в закрома, и до весны всё равно хватит,
   роща спрашивает, куда деть лишнее. G.fl { y год вопроса, n сколько еды лишние, s: год с удобренной землёй, u: до какого времени поёт сытый хор, w: до какого времени сыты звери }.
   Случайность не тратим. */
{
  const S = () => G.fl || (G.fl = { y: 0, n: 0, s: 0, u: 0, w: 0 });
  /* берём только то, что не влезло, и оставляем запас: едокам до первых ягод и месяц на порчу */
  const extra = () => { const eat = G.food / Math.max(.1, foodMonths()), left = Math.max(2, 18 - month()) * eat; return Math.floor(Math.min(G.food - foodCap(), G.food - left)); };
  const pay = f => () => { const n = Math.min(S().n, Math.floor(G.food)); if (n > 0) takeFood(n); f(n); };
  ASK.surplus = {
    x: 1, t: 'Урожай не помещается', d: () => `Закрома полны: ${G.food | 0} еды, места на ${foodCap()}. Часть лишнего сгниёт. Отдать можно ${S().n} еды, останется на ${Math.floor((G.food - S().n) / Math.max(1, G.food) * foodMonths())} мес. На что её пустить?`, o: [
      ['Накрыть общий стол<small>настроение всех +6 на 4 месяца, песни сильнее на 15% на 3 месяца</small>', pay(() => { S().u = G.t + DAY * 3; think('Стол ломился от урожая', 6, 4); say('Роща отпраздновала урожай. Песни сильнее на 15%, на 3 месяца.', 'good'); })],
      ['Закопать под грядками<small>урожай следующего года +15%</small>', pay(() => { S().s = year() + 1; say(`Земля удобрена. Урожай ${year() + 1}-го года: +15%.`, 'good'); })],
      ['Оставить зверям у опушки<small>полгода звери привыкают к песне вдвое быстрее, птицы принесут 6 семян</small>', pay(() => { S().w = G.t + DAY * 6; G.seeds = Math.max(G.seeds, Math.min(99, G.seeds + 6)); say('Звери сыты и подходят ближе. Приручать их вдвое быстрее, полгода.', 'good'); })],
      ['Отослать соседям<small>слава +4, злость людей и гоблинов −8</small>', pay(() => { G.fame = Math.min(100, G.fame + 4); for (const f of ['lumber', 'goblin']) G.hate[f] = Math.max(0, G.hate[f] - 8); say('Соседи получили обозы с едой. Слава +4, злость врагов −8.', 'good'); })],
      ['Оставить в закромах<small>лишнее портится быстрее</small>', () => { }]
    ]
  };
  MODS.fall = {
    t: { S, extra },
    voice: e => (G.fl && G.fl.u > G.t ? 1.15 : 1),
    tame: () => G.fl && G.fl.w > G.t ? 2 : 1,
    crop: () => G.fl && G.fl.s === year() ? 1.15 : 1,
    slow() { const m = month(); if (m < 9 || m > 10 || year() < 2 || EV() || S().y === year() || G.foes.length || G.rit || !askFree(1)) return; const n = extra(); if (n < 25) return; S().y = year(); S().n = n; G.ask = 'surplus'; FX.push({ k: 'ask' }); },
    ui: { plant() { const f = G.fl; if (!f) return ''; const l = [f.s === year() ? 'Удобрённая земля: урожай +15% в этом году.' : '', f.w > G.t ? 'Звери у опушки сыты: приручать вдвое быстрее.' : ''].filter(Boolean); return l.length ? `<p>${l.join('\n')}</p>` : ''; } }
  };
}
