/* Песни леса: сад ветвей, живое оружие и руда.
   Поля: дерево t.br {k вещь, st, g месяцев роста, s пение, m чистота металла, ...}, t.or рудная песня, t.rest до какого времени отдыхает;
   G.gear вещи, G.bar слитки по чистоте, G.bog кочки, G.sky камень с неба, G.brs клетки деревьев с ветвью или рудной песней. */
{
const D1 = 4.7, DD = DAY / MONTH_DAYS, YR = DAY * 12, WAIT = DAY * 3, REST = DAY * 6;
const KIND = {
  bow:   { n: 'Лук', a: 'лук', f: 0, w: 21, bars: 1, d: 'Гибкая ветвь с тетивой для стрельбы.' },
  blade: { n: 'Клинок', a: 'клинок', f: 0, w: 28, bars: 1, d: 'Живой клинок помогает, когда враг подошёл близко.' },
  mail:  { n: 'Кора', a: 'кору', f: 1, w: 42, bars: 2, d: 'Сплетённая кора принимает удары на себя.' },
  /* инструменты: растит только своё дерево, металл им мешает */
  flute: { n: 'Флейта', a: 'флейту', f: 1, w: 18, bars: 1, sp: 'birch', tool: 1, d: 'Берёза поёт, если оставить в ветви место для дыхания.' },
  lyre:  { n: 'Лира', a: 'лиру', f: 1, w: 24, bars: 1, sp: 'oak', tool: 1, d: 'Дуб держит струны и ни разу не сфальшивил.' }
};
const QA = [['кривой', 'кривая', 'кривую'], ['простой', 'простая', 'простую'], ['ладный', 'ладная', 'ладную'], ['дивный', 'дивная', 'дивную']];
const qn = (g, acc) => QA[g.q][KIND[g.k].f ? (acc ? 2 : 1) : 0];
const QN = ['кривое', 'простое', 'ладное', 'дивное'], QC = ['#d8a870', '#b4dc7c', '#cdf6ff', '#eecbff'];
const BARS = { 1: ['болотный', 'болотных'], 3: ['небесный', 'небесных'], 4: ['поднятый песней', 'поднятых песней'] };
const DM = [-.1, 0, .05, .1], AR = [.2, .4, .6, .8], GROW = { birch: 1, oak: 2 }, LONG = { bow: 0, blade: .5, mail: 1, flute: 0, lyre: .5 }, SONG = .2;
const ON = { birch: 'берёзе', oak: 'дубе' }, OF = { birch: 'берёзы', oak: 'дуба' };
const NAME = {
  bow: [['Почти Лук', 'Зато Свой', 'Первая Попытка', 'Благое Намерение', 'Так Задумано', 'Дерево Старалось'], ['Вежливый Отказ', 'Просьба Удалиться', 'Второе Предупреждение', 'Шорох в Листве', 'Не Сегодня', 'Долгий Взгляд', 'Утренний Сквозняк'], ['Тихий Упрёк', 'Последнее Слово', 'Письмо Соседям', 'Точный Ответ', 'Голос из Чащи', 'Незваному Гостю', 'Пауза в Разговоре'], ['Бессонница Гоблина', 'Песня без Припева', 'Триста Лет Терпения', 'Лунная Тетива', 'Прощальный Поклон', 'Имя Ветра']],
  blade: [['Кочерга', 'Почти Прямой', 'Скромный Намёк', 'Нож для Грибов', 'Лучше Чем Ничего'], ['Короткий Разговор', 'Садовый Довод', 'Острое Слово', 'Лишняя Ветка', 'Ранняя Прополка'], ['Точка в Споре', 'Холодная Вежливость', 'Зимний Лист', 'Урок Манер', 'Честный Ответ'], ['Полумесяц без Неба', 'Тень Ивы', 'Последний Аргумент', 'Молчание Леса', 'Росчерк']],
  mail: [['Криво Но Тепло', 'Корзина', 'Осенний Сквозняк', 'Старый Пень'], ['Вторая Кожа', 'Дубовое Терпение', 'Толстая Книга', 'Не Царапать', 'Зимняя Спячка'], ['Холодный Приём', 'Обитель', 'Глухая Стена', 'Равнодушие', 'Тысяча Листьев'], ['Сон Мирового Древа', 'Непочтительность к Стрелам', 'Тишина под Корой', 'Сердце Чащи', 'Нерушимый Покой']],
  flute: [['Сквозняк в Щели', 'Почти Мелодия', 'Свист без Причины'], ['Утренний Дрозд', 'Просьба Выйти', 'Тонкий Намёк', 'Ветер в Кармане'], ['Голос Опушки', 'Лисья Вежливость', 'Тростник Завидует', 'Роса на Ноте'], ['Дыхание Белого Оленя', 'Тишина до Рассвета', 'Зов без Слов']],
  lyre: [['Три Струны из Семи', 'Комар в Чаше', 'Спор с Мелодией'], ['Старый Напев', 'Вечер у Воды', 'Знакомый Припев', 'Седьмая Струна'], ['Лунная Дорожка', 'Медленный Мёд', 'Песня для Своих', 'Дуб Вспоминает'], ['Голос Первого Леса', 'Осень в Серебре', 'Струны Рассвета']]
};
const BOGMO = m => m >= 4 && m <= 7, SMELT = m => m >= 10 || m === 1;
const mos = n => { const c = Math.max(1, Math.ceil(n)); return `${c} мес`; };
const days = n => { const d = Math.max(1, Math.ceil(n * MONTH_DAYS)); return d > 40 ? `${Math.round(d / 15) / 2}`.replace('.', ',') + ' мес' : `${d} дн`; };
const pct = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 100))}%`;
const XY = i => ({ x: i % N + .5, y: (i / N | 0) + .5 });
const dist = (i, j) => Math.hypot(i % N - j % N, (i / N | 0) - (j / N | 0));

/* ---------- Качество ---------- */
/* балл = (пение + ремесло) / 2 + поправки + два броска 0..3 минус 3 */
const tierOf = v => v < 4 ? 0 : v < 8 ? 1 : v < 12 ? 2 : 3;
const years = b => b.rt == null ? 0 : Math.min(2, Math.floor((G.t - b.rt) / WAIT + 1e-6));
const score = (t, b, m, plus) => ((b.s || 1) + (m ? Math.floor(m.sk.craft) : 1)) / 2 + (t.g >= 2 ? 1 : 0) + 2 * Math.min(2, years(b) + (plus || 0)) - 2 * Math.min(2, b.miss || 0) + (b.m > 2 ? b.m - 2 : 0) - (m && m.mood < 35 ? 2 : 0);
function odds(v) {
  const n = [0, 0, 0, 0]; for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) n[tierOf(v + a + c - 3)]++;
  const p = n.map(q => q * 6.25), o = p.map(Math.floor); let r = 100 - o.reduce((a, c) => a + c, 0);
  for (const i of [0, 1, 2, 3].sort((a, c) => p[c] - o[c] - p[a] + o[a])) if (r > 0 && p[i] > 0) { o[i]++; r--; } return o;
}
const able = () => G.elves.filter(e => !e.down && e.pr.craft > 0);
const best = w => { const l = able(); return (l.length ? l : G.elves.filter(e => !e.down)).slice().sort((a, b) => b.sk[w] - a.sk[w])[0] || null; };

/* ---------- Сад ветвей ---------- */
const gardenMax = () => Math.max(1, Math.floor(G.elves.length / 6));
/* сад это круг 4 клетки вокруг первого дерева; пока на ветвях что-то растёт, сад стоит на месте */
function gardens() { const o = []; for (const i of G.brs) { const t = G.tree[i]; if (t && t.br && !o.includes(t.br.gd)) o.push(t.br.gd); } return o; }
const inGarden = c => { let n = 0; for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const X = c % N + x, Y = (c / N | 0) + y; if (!inb(X, Y) || Math.hypot(x, y) > 4.01) continue; const t = G.tree[ix(X, Y)]; if (t && (t.br || t.rest > G.t && !t.root)) n++; } return n; };
const gardenFor = i => { const l = gardens(), c = l.find(q => dist(q, i) <= 4.01); return c != null ? c : l.length < gardenMax() ? i : -1; };
function askNo(i, k) {
  const t = G.tree[i]; if (!t || t.o || t.g < 1) return 'Нужно взрослое дерево'; if (!GROW[t.s]) return 'Вещи растят только дуб и берёза'; if (KIND[k] && KIND[k].sp && KIND[k].sp !== t.s) return KIND[k].sp === 'oak' ? 'Лиру растит только дуб' : 'Флейту растит только берёза'; if (t.anc || t.mem || t.gd) return 'Это особое дерево, вещей у него не просят'; if (t.f) return 'Дерево горит'; if (occ[i]) return 'Дерево отведено под здание'; if (WK[i]) return 'Дерево отведено под стену';
  if (t.br) return 'Дерево уже растит вещь'; if (t.or) return 'Дерево добывает руду'; if (t.rest > G.t) return `Дерево отдыхает ещё ${mos((t.rest - G.t) / DAY)}`;
  const g = gardenFor(i); if (g < 0) return `Сад ветвей слишком далеко: его радиус 4 клетки. ${G.elves.length < 12 ? 'Для второго сада нужно 12 эльфов' : 'На каждый сад нужно 6 эльфов'}`; if (inGarden(g) >= 8) return 'В этом саду уже заняты все 8 деревьев'; return '';
}
function ask(i, k) { const no = canK(k) ? askNo(i, k) : `Нужен узел «${KIND[k].tool ? 'Поющая ветвь' : KIND[k].n}»: меню «Древо»`; if (no) return no; const gd = gardenFor(i); G.tree[i].br = { k, st: 'ask', g: 0, s: 0, n: 0, miss: 0, row: 0, m: 0, gd, at: G.t }; G.brs.push(i); return ''; }
const need = (t, b) => b.old ? MODS.homes.grown(t) : GROW[t.s] + (LONG[b.k] || 0) + (b.m ? .5 : 0);
const drop = i => { G.brs = G.brs.filter(q => q !== i); };
const careFree = () => month() === 8 || month() === 9;
const wantsCare = b => b.st === 'grow' && !b.old && !(b.care > G.t) && !careFree();
function nameFor(k, q) { const u = G.gear.map(g => g.n).concat(G.gearN), l = NAME[k][q], f = l.filter(n => !u.includes(n)); let n = f.length ? pick(f) : '', r = 2; if (!n) { const b = pick(l); while (u.includes(`${b} ${'I'.repeat(r)}`) && r < 9) r++; n = `${b} ${'I'.repeat(r)}`; } G.gearN.push(n); if (G.gearN.length > 80) G.gearN.shift(); return n; }
const Nm = g => `«${g.n}»`;
function make(i, e) {
  if (G.tree[i].br.old) return MODS.homes.regrown(i, e);
  const t = G.tree[i], b = t.br, v = score(t, b, e) + ri(4) + ri(4) - 3, q = tierOf(v), g = { id: G.nid++, k: b.k, q, n: '', sp: t.s, by: e.n, y: year(), e: 0, m: b.m || 0 };
  g.n = nameFor(g.k, q); G.gear.push(g); G.st.gear = (G.st.gear || 0) + 1; t.br = null; t.rest = G.t + REST; drop(i);
  FX.push({ k: 'bloom', x: i % N + .5, y: (i / N | 0), r: 1 + q * .4, soft: 1 });
  const got = `${e.n} ${gv(e, 'принял', 'приняла')} от ${OF[t.s]} ${qn(g, 1)} ${KIND[g.k].a} ${Nm(g)}.`;
  say(got + [' Настроение мастера: −3 на 3 месяца.', '', ' Настроение мастера: +4 на полгода.', ' Настроение мастера: +8 на год.'][q], q > 1 ? 'good' : '', e.x, e.y);
  if (q === 3) feel(e, `Моя работа: ${Nm(g)}`, 8, 12); else if (q === 2) feel(e, `Моя работа: ${Nm(g)}`, 4, 6); else if (!q) feel(e, 'Вещь вышла кривой', -3, 3);
  dress(g); return g;
}

/* ---------- Кто что носит ---------- */
const worn = (e, k) => G.gear.find(g => g.e === e.id && (!k || g.k === k)), wornAll = e => G.gear.filter(g => g.e === e.id);
const power1 = g => DM[g.q] + (g.m ? .05 : 0), barkCut = g => [.15, .25, .35, .45][g.q] + (g.m ? .05 : 0) + (g.sp === 'oak' ? .05 : 0), guard1 = g => Math.min(1, AR[g.q] + (g.m ? .2 : 0) + (g.sp === 'oak' ? .1 : 0));
const useless = g => g.k !== 'mail' && !KIND[g.k].tool && power1(g) < 0;
/* сама вещь идёт к лучшему бойцу, у которого такой нет. Кривое оружие хуже привычного, его не навязывают */
function dress(g) {
  if (useless(g)) return null; const l = G.elves.filter(e => !e.down && !worn(e, g.k)); if (KIND[g.k].tool) l.sort((a, b) => b.sk.sing - a.sk.sing || a.id - b.id); else l.sort((a, b) => (b.pr.guard > 0) - (a.pr.guard > 0) || b.sk.guard - a.sk.guard); const e = MODS.own && MODS.own.heir(g, l) || l[0]; if (!e) return null;
  g.e = e.id; g.keep = 0; feel(e, `Теперь со мной ${Nm(g)}`, 2 + g.q, 6); jot(`Новый хозяин вещи ${Nm(g)}: ${e.n}.`, e.x, e.y); return e;
}
function hand(g, e) {
  const o = byId(G.elves, g.e); if (o === e) return; const h = e && worn(e, g.k); if (h) { const l = (G.lent || []).some(q => q.g === h.id); h.e = o && !l ? o.id : 0; h.keep = o && !l ? 0 : 1; }
  if (o && o !== e && !h) feel(o, `Забрали ${Nm(g)}`, -3, 3); g.e = e ? e.id : 0; g.keep = e ? 0 : 1; if (e) feel(e, `Теперь со мной ${Nm(g)}`, 2 + g.q, 6);
}
function strip(e, why) { for (const g of wornAll(e)) { g.e = 0; g.keep = 0; g.of = e.n; g.fr = G.t + DAY; if (why) say(`${KIND[g.k].n} ${Nm(g)} ${KIND[g.k].f ? 'вернулась' : 'вернулся'} в закрома. Прежний хозяин: ${e.n}.`, '', e.x, e.y); } }
const canK = k => KIND[k].tool ? MODS.study.know('wood3') : k === 'bow' || has(['wood', k === 'blade' ? 1 : 2]);
const barN = () => Object.values(G.bar).reduce((a, b) => a + b, 0);
function weaveNo(k, p, item) { return KIND[k].tool ? 'Инструменту металл только мешает' : item && !forges().length ? 'Для вплетения нужна Живая кузня' : !has(['metal', 2]) ? 'Нужен узел «Вплетение металла»: меню «Древо»' : (G.bar[p] || 0) < KIND[k].bars ? `Нужно слитков: ${KIND[k].bars}` : ''; }

/* ---------- Руда ---------- */
function findBogs() {
  const c = N / 2, l = []; for (let i = 0; i < N * N; i++) { if (G.gr[i] !== 2 || occ[i]) continue; const x = i % N, y = i / N | 0; if (N > 64 && (Math.abs(x - c) > 31 || Math.abs(y - c) > 31)) continue; let w = 0; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if (inb(x + a, y + b) && G.gr[ix(x + a, y + b)] === 3) w++; if (w > 3) l.push([(i * 7919 + (G.seed | 0) * 31) % 9973, i]); }
  l.sort((a, b) => a[0] - b[0]); const o = []; for (const sp of [4, 2.5, 1.5]) for (const [, i] of l) { if (o.length >= 6) break; if (o.some(q => dist(q.i, i) < sp)) continue; const p = find(c, c + 2, i % N, i / N | 0); if (p.length && p[p.length - 1] === i) o.push({ i, st: 0 }); } return o;
}
const wounds = () => G.bog.filter(b => b.w).length;
const nearRock = i => { const x = i % N, y = i / N | 0; for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) if (Math.hypot(a, b) < 3.2 && inb(x + a, y + b) && G.gr[ix(x + a, y + b)] === 4) return true; return false; };
const oreAble = e => e.sk.sing >= 8;
function oreNo(i) {
  const t = G.tree[i]; if (!t || t.s !== 'oak' || t.g < 1 || t.o || t.anc || t.mem || t.gd || t.f || occ[i] || WK[i]) return 'Нужен взрослый свободный дуб'; if (!nearRock(i)) return 'Дуб должен расти у серого камня'; if (t.br) return 'Дуб растит вещь'; if (t.or) return 'Дуб уже добывает руду'; if (t.rest > G.t) return `Дуб отдыхает ещё ${mos((t.rest - G.t) / DAY)}`;
  if (!has(['metal', 3])) return 'Нужен узел «Рудная песня»'; if (G.lv.grow < 1) return 'Нужна Песнь роста, ступень 1'; const n = G.elves.filter(oreAble).length; if (!n) return 'Нужен эльф с пением 8'; if (G.brs.filter(q => G.tree[q] && G.tree[q].or).length >= n * 2) return 'На каждого такого певца не больше двух дубов'; return '';
}
function oreStart(i) { const no = oreNo(i); if (no) return no; const t = G.tree[i]; t.or = { m: t.root ? 6 : 0, p: 0, row: 0, at: G.t }; G.brs.push(i); return ''; }
function rootOaks() { const l = []; for (let i = 0; i < N * N; i++) { const t = G.tree[i]; if (t && t.s === 'oak' && t.g >= 1 && !t.anc && !t.mem && !t.gd && !t.o && !t.f && !t.br && !t.or && !(t.rest > G.t) && !occ[i] && !WK[i] && nearRock(i)) l.push(i); } return l.sort((a, b) => dist(a, ix(N / 2, N / 2)) - dist(b, ix(N / 2, N / 2))); }
/* камень с неба */
function fallAt() { for (let q = 0; q < 60; q++) { const p = spot(8, 21), x = p.x | 0, y = p.y | 0; let ok = 1; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { if (!inb(x + a, y + b)) { ok = 0; continue; } const i = ix(x + a, y + b), t = G.tree[i]; if (occ[i] || G.gr[i] > 1 || G.crop[i] || t && (t.anc || t.mem || t.br || t.or || t.gd)) ok = 0; } if (ok || q > 50 && !occ[ix(x, y)]) return { x, y }; } return null; }
function fall() {
  const s = G.sky, p = MODS.homes.star(s.p) || fallAt(); delete s.p; if (!p) { G.sky = null; return; } const r = rnd(); Object.assign(s, { st: 'down', x: p.x + .5, y: p.y + .5, n: r < .5 ? 3 : r < .8 ? 4 : 5, at: G.t, want: 1, th: [] }); s.n0 = s.n; G.skyY = year(); let cut = 0;
  for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { if (Math.hypot(a, b) > 2.3 || !inb(p.x + a, p.y + b)) continue; const i = ix(p.x + a, p.y + b), t = G.tree[i]; if (t && !t.anc && !t.mem && !t.gd) { G.tree[i] = null; cut++; think('Звезда упала на деревья', -6, 3); } }
  for (const e of G.elves) if (Math.hypot(e.x - s.x, e.y - s.y) < 1.6) e.hp = Math.max(20, e.hp - 30);
  FX.push({ k: 'puff', x: s.x, y: s.y }, { k: 'puff', x: s.x, y: s.y + .4 }, { k: 'bloom', x: s.x, y: s.y, r: 3 });
  const calm = G.t - G.lostT < DAY * 9 || G.laidT && G.t - G.laidT < DAY * 4 || G.raidT > 1e11;
  if (!calm) { G.raidT = Math.min(G.raidT, G.t + DD * (10 + rnd() * 10)); G.notch = 1; G.warned = 0; s.raid = 1; } else s.pick = G.t + DD * 15;
  say(`С неба упал камень с железом. Слитков в нём: ${s.n}.${cut ? ` Деревьев погибло: ${cut}.` : ''} ${calm ? 'Через 15 дней чужие собиратели унесут до 2 слитков.' : `${G.who === 'lumber' ? 'Дровосеки' : 'Гоблины'} идут за ним, будут через ${daysOf(G.raidT - G.t)}.`}`, 'alert', s.x, s.y);
}
const skyOn = e => G.elves.filter(q => q !== e && q.job && q.job.k === 'sky').length;

/* ---------- Работа ---------- */
const busy = (e, f) => G.elves.some(q => q !== e && q.job && f(q.job));
/* что сейчас можно делать с целью; сюда приходят и свободные руки, и приказ */
function treeJob(e, i) {
  const t = G.tree[i]; if (!t) return null; const b = t.br, o = t.or;
  if (b) { if (b.st === 'ask') return { k: 'brask', i }; if (wantsCare(b)) return busy(e, j => j.k === 'brcare' && G.tree[j.i] && G.tree[j.i].br && G.tree[j.i].br.gd === b.gd) ? null : { k: 'brcare', i }; if (b.st === 'cut') return { k: 'brcut', i }; }
  if (o && !(o.care > G.t) && oreAble(e)) return { k: 'oresing', i }; return null;
}
/* Кузня. Руда сохнет два месяца, потом её плавят на торфе в любую пору. b.free: кочка из партии, где кузни ещё не было, её доплавят прямо на болоте */
const forges = () => done('forge'), DRY = 2 * DAY;
const smiths = f => (f ? [f] : forges()).flatMap(q => (q.who || []).map(id => byId(G.elves, id)).filter(Boolean));
const dryLeft = b => Math.max(0, (b.dt ?? -1e9) + DRY - G.t);
const smeltNo = b => b.free && SMELT(month()) ? '' : !forges().length ? b.free ? 'Плавить можно зимой с 10-го месяца или в кузне' : 'Для плавки нужна Живая кузня' : dryLeft(b) ? `Руда ещё сохнет, ${daysOf(dryLeft(b))}` : '';
const bogJob = b => b.st === 1 && BOGMO(month()) ? { k: 'bogdig', i: b.i } : b.st === 2 && !smeltNo(b) ? { k: 'smelt', i: b.i } : null;
const dugUp = b => { const p = XY(b.i), clean = G.bog.filter(q => q.sodded).length; b.st = 2; b.p = 0; b.dt = G.t; b.sodded = b.sod && 1; b.w = b.sod && clean < 3 ? 0 : 1; say(`Кочку вскрыли, руда сохнет 2 месяца. ${forges().length || b.free ? '' : 'Для плавки нужна Живая кузня. '}${b.w ? b.sod ? 'Болото уже высохло: у него новая рана.' : 'Дёрн порван: у болота новая рана.' : 'Дёрн вернули, раны нет.'}`, b.w ? 'warn' : '', p.x, p.y); };
const weaveAt = g => forges().length > 0 || g.w.free;
/* место у горна: каждому своё */
const hearth = e => { const f = forges().find(q => (q.who || []).includes(e.id)) || forges()[0]; return f ? { x: f.x + 1.5 + (e.id % 3 - 1) * .7, y: f.y + 2.35 } : null; };
/* назначенный кузнец берёт дело кузни первым; без назначенного работает лучший мастер */
const mine = e => { const l = smiths().filter(q => !q.down && q.hp > 40); return l.length ? l.includes(e) : null; };
const skyJob = e => { const s = G.sky; return s && s.st === 'down' && s.n > 0 && G.t > s.at + 2 * DD && skyOn(e) < Math.min(3, s.n) ? { k: 'sky' } : null; };
const weaveJob = (e, g) => g && g.w && weaveAt(g) && !busy(e, j => j.k === 'weave' && j.g === g.id) ? { k: 'weave', g: g.id } : null;
/* лучший мастер берёт дело первым; если он занят дольше трети месяца, берёт любой */
const turn = (e, w, at) => best(w) === e || G.t - (at || 0) > DAY * .35;
function seek(e, taken, late) {
  let r = null, bd = 1e9; const put = (j, p, add) => { const d = Math.hypot(p.x - e.x, p.y - e.y) + add; if (d < bd) { bd = d; r = j; } };
  for (const i of G.brs) {
    const t = G.tree[i]; if (!t || taken.has(i) || t.no > G.t) continue; const j = treeJob(e, i); if (!j) continue; const q = t.br || t.or, at = j.k === 'brcare' || j.k === 'oresing' ? q.due || q.at : q.at;
    if (late && G.t - at < DAY * .5 || !turn(e, j.k === 'brcut' ? 'craft' : 'sing', at)) continue; put(j, XY(i), j.k === 'brcut' ? 8 : 0);
  }
  if (late) return r;
  if (G.sky && G.sky.want) { const j = skyJob(e); if (j) put(j, G.sky, -20); }
  const M = mine(e), H = hearth(e) || { x: N / 2, y: N / 2 };
  for (const g of G.gear) if (g.w && (M ?? turn(e, 'craft', g.w.at))) { const j = weaveJob(e, g); if (j) put(j, H, M ? -30 : 10); }
  for (const b of G.bog) if (!taken.has(b.i) && !(b.no > G.t)) { const j = bogJob(b), at = j && j.k === 'smelt' && forges().length; if (j && !(at && M === false)) put(j, at ? H : XY(b.i), at ? M ? -20 : 6 : 14); }
  return r;
}
/* просьба игрока не ждёт вечно: через четверть месяца зовут того, кто гуляет, учится или в хоре сверх нужного. Еду, сон и нужные голоса не трогают */
function nudge(i, t) {
  const q = t.br || t.or; if (G.foes.length || t.no > G.t || (q.nd || 0) > G.t || night()) return; q.nd = G.t + 4;
  const ask = t.br && t.br.st === 'ask' || t.br && t.br.st === 'cut', at = ask ? q.at : q.due || q.at; if (G.t - at < DAY * .25 || busy({}, j => j.i === i)) return;
  const spare = e => { const j = e.job; if (!j || ['wander', 'gaze', 'chat', 'study', 'carve'].includes(j.k)) return true; if (j.k !== 'sing') return false; const s = sites().find(z => z.id === j.id); return !!s && G.elves.filter(z => z.job && z.job.k === 'sing' && z.job.id === j.id).length > s.need; };
  const w = t.br && t.br.st === 'cut' ? 'craft' : 'sing', l = able().filter(e => !e.ord && !refuse(e) && e.food > 35 && e.rest > 25 && e.hp > 50 && spare(e)).sort((a, b) => b.sk[w] - a.sk[w]);
  for (const e of l) { const j = treeJob(e, i); if (j) { e.job = j; e.jt = 0; e.pd = -1; e.zz = 0; e.read = 0; return; } }
}
/* дело назначенного кузнеца: только работа кузни и снятие готовых вещей */
function smithJob(e) {
  if (!forges().some(f => (f.who || []).includes(e.id))) return null;
  for (const g of G.gear) if (g.w) { const j = weaveJob(e, g); if (j) return j; }
  for (const b of G.bog) if (b.st === 2 && !(b.no > G.t) && forges().length && !smeltNo(b) && !busy(e, j => j.k === 'smelt' && j.i === b.i)) return { k: 'smelt', i: b.i };
  for (const i of G.brs) { const t = G.tree[i]; if (t && t.br && t.br.st === 'cut' && !(t.no > G.t) && !busy(e, j => j.k === 'brcut' && j.i === i)) return { k: 'brcut', i }; }
  return null;
}
const goal = o => o.i != null ? o.i : -1;
function orderJob(e, o) { if (o.sky) return skyJob(e); if (o.g) return weaveJob(e, byId(G.gear, o.g)); const b = G.bog.find(q => q.i === o.i); return b ? bogJob(b) : treeJob(e, goal(o)); }
function orderNo(e, o) {
  if (o.sky) { const s = G.sky; return !s || !(s.n > 0) ? 'Камень уже разобран' : G.t <= s.at + 2 * DD ? 'Камень ещё не остыл' : 'У камня уже трое'; } if (o.g) { const g = byId(G.gear, o.g); return g && g.w && !weaveAt(g) ? 'Для вплетения нужна Живая кузня' : 'Этой вещью уже занят другой мастер'; }
  const b = G.bog.find(q => q.i === o.i); if (b) return !b.st ? 'Сначала решите, как копать эту кочку' : b.st === 1 ? 'Копать можно с 4-го по 7-й месяц' : b.st === 2 ? smeltNo(b) || 'Эту руду уже плавят' : 'Кочка пуста';
  const t = G.tree[o.i], q = t && (t.br || t.or); if (!q) return 'Здесь нечего делать'; if (t.or && !oreAble(e)) return `${e.n}: для руды нужно пение 8`; if (t.br && t.br.st === 'ripe') return 'Сначала решите, снимать ли вещь'; return 'В этом месяце дереву уже спели';
}
function giveCraft(e, o) { const no = deaf(e); if (no) return no; o.k = 'craft'; if (!orderJob(e, o)) return orderNo(e, o); give(e, o); return ''; }
function assign(o) { const w = o.i != null && G.tree[o.i] && G.tree[o.i].br && G.tree[o.i].br.st !== 'cut' || o.i != null && G.tree[o.i] && G.tree[o.i].or ? 'sing' : 'craft'; const F = o.g || o.i != null && G.bog.some(q => q.i === o.i && q.st === 2) ? smiths() : [], l = G.elves.filter(e => !deaf(e) && e.hp > 30).sort((a, b) => F.includes(b) - F.includes(a) || b.sk[w] - a.sk[w]); if (!l.length) return 'Сейчас некого послать'; const no = giveCraft(l[0], o); return no || { e: l[0] }; }

function runTree(e, j, dt, h) {
  const t = G.tree[j.i], b = t && t.br, o = t && t.or, k = j.k; if (!t || (k === 'oresing' ? !o : !b) || t.f) return h.fin();
  if (k === 'brask' && b.st !== 'ask' || k === 'brcut' && b.st !== 'cut' || k === 'brcare' && !(wantsCare(b)) || k === 'oresing' && o.care > G.t) return h.fin();
  if (!reach(e, j, h.px, h.py, dt, .8, () => { t.no = G.t + DAY * .5; }, h.fin)) return; e.fl = j.i % N + .5 < e.x ? 1 : 0;
  if (k === 'brcut') { if (h.act('craft', KIND[b.k].w * (b.m ? 1.3 : 1))) { learnSk(e, 'craft', KIND[b.k].w * 2); make(j.i, e); h.fin(); } return; }
  e.singing = 1;
  if (k === 'oresing') {
    const w = season() === 3 ? 1 : 2; if (!h.act('sing', o.m < 6 ? D1 : D1 * w)) return; o.care = nextMonth(); o.due = o.care; o.row = 0;
    if (o.m < 6) { if (++o.m === 6) say('Корень дуба дошёл до руды. Пойте ему дальше, и он даст слиток.', 'good', e.x, e.y); } else { o.p += w; FX.push({ k: 'spark', x: h.px, y: h.py - .8 }); if (o.p >= 24) { t.or = null; t.root = 1; t.rest = G.t + 4 * YR; drop(j.i); G.bar[4]++; learnSk(e, 'craft', 8); feel(e, 'Дуб дал слиток', 4, 6); say(`${e.n} ${gv(e, 'спаял', 'спаяла')} железо с дуба в поднятый песней слиток. Дуб отдыхает 4 года.`, 'good', e.x, e.y); } } return h.fin();
  }
  if (!h.act('craft', D1)) return; learnSk(e, 'sing', D1); const s = Math.floor(e.sk.sing);
  if (k === 'brask') { b.st = 'grow'; b.s = s; b.n = 1; b.care = nextSong(); b.due = b.care; mild('branch', `${e.n} ${gv(e, 'попросил', 'попросила')} у ${OF[t.s]} ${KIND[b.k].a}. Срок: ${mos(need(t, b))}. С песнями быстрее.`, '', e.x, e.y); }
  else for (const i of G.brs) { const q = G.tree[i] && G.tree[i].br; if (q && q.gd === b.gd && wantsCare(q)) { q.s = (q.s * q.n + s) / (q.n + 1); q.n++; q.g += SONG; q.care = nextSong(); q.due = q.care; q.row = 0; FX.push({ k: 'spark', ...XY(i) }); } }
  h.fin();
}
const nextSong = () => G.t + DAY / 3;
const nextMonth = () => (Math.floor(G.t / DAY) + 1) * DAY;
/* дойти до места; не дошёл за 50 секунд или упёрся: бросить */
function reach(e, j, x, y, dt, r, no, fin) { const d = Math.hypot(e.x - x, e.y - y); if (d < r + .1) { e.mv = 0; return true; } const a = go(e, x, y, dt, r); if (a && Math.hypot(e.x - x, e.y - y) < r + 1.2) return true; j.w = (j.w || 0) + dt; if (a || j.w > 50) { no && no(); if (e.ord && e.ord.k === 'craft') { e.ord = null; say(`${e.n} не может туда пройти. Приказ отменён.`, 'warn', e.x, e.y); } fin(); } return false; }

MODS.craft = {
  jobn: { brask: 'просит у дерева ветвь', brcare: 'поёт ветвям', brcut: 'снимает вещь с ветви', oresing: 'поёт дубу о руде', bogdig: 'копает болотную руду', smelt: 'плавит руду на торфе', sky: 'ломает небесный камень', weave: 'вплетает металл', carve: 'режет ложку из опавшей ветки', craft: 'занят ремеслом' },
  init(G) { G.gear ??= []; G.gearN ??= []; G.bar ??= {}; for (const p of [1, 3, 4]) G.bar[p] ??= 0; G.brs ??= []; if (!G.brv) { G.brv = 2; for (const t of G.tree) if (t) { if (t.rest > G.t + REST && !t.root) t.rest = G.t + REST; const b = t.br; if (b) { if (b.care > G.t + DAY / 3) b.care = b.due = G.t; if (b.hold > G.t + WAIT) b.hold = G.t + WAIT; } } } if (!G.bog) { reocc(); G.bog = findBogs(); } if (G.sky === undefined) G.sky = null; G.skyY ??= year();
    if (!G.forgeOk) { G.forgeOk = 1; for (const b of G.bog) if (b.st === 1 || b.st === 2) b.free = 1; for (const g of G.gear) if (g.w) g.w.free = 1; } },
  smith: smithJob,
  dead(e) { strip(e, 1); },
  month(m) {
    for (const i of G.brs.slice()) {
      const t = G.tree[i]; if (!t) continue; const b = t.br, o = t.or;
      if (b && b.st === 'grow' && !b.old) { const pm = m === 1 ? 12 : m - 1; if (pm !== 8 && pm !== 9 && b.care < G.t - DAY * .5) { b.miss++; b.due = G.t; } }
      if (o && o.care < G.t - DAY * .5) { o.row++; o.due = G.t; if (o.row === 3) { o.row = 0; if (o.m >= 6 && o.p > 0) { o.p = Math.max(0, o.p - 6); say('Дубу три месяца не пели о руде. Собранная руда: −25%.', 'warn', i % N, i / N | 0); } } }
      if (b && b.st === 'ripe' && b.hold && G.t >= b.hold) { b.hold = 0; say(`${KIND[b.k].n} на ${ON[t.s]} ${KIND[b.k].f ? 'провисела' : 'провисел'} ещё 3 месяца. Шанс хорошего качества вырос. Снимать?`, 'good', i % N, i / N | 0); }
    }
    for (const g of G.gear) if (!g.e && !g.keep && !(g.fr > G.t) && !g.w) dress(g);
    const y = year(); if (m === 1 && y > 1 && (!G.sky || G.sky.st === 'old')) { const due = G.skyY < 2 && y > 3; if (rnd() < .12 || due || y - G.skyY >= 8) G.sky = { st: 'omen', at: G.t + (.5 + rnd() * (due ? 7 : 10)) * DAY }; }
    if (G.sky && G.sky.st === 'down' && G.t - G.sky.at > 3 * YR && !(G.sky.n > 0)) G.sky = null;
    for (const b of G.bog) if (b.st === 3 && G.t > b.u) { b.st = 0; b.w = 0; b.old = 1; }
    if (m >= 5 && m <= 9 && wounds() > 2) { let first = 1; for (const e of G.elves) if (!e.down && rnd() < (wounds() > 4 ? .06 : .04)) { e.hp = Math.min(e.hp, 50); feel(e, 'Болею от болотного тумана', -5, 2); (first ? say : keep)(`Туман с израненного болота. ${e.n} ${gv(e, 'заболел', 'заболела')}: здоровье упало.`, 'bad', e.x, e.y); first = 0; } }
  },
  slow(dt) {
    for (const i of G.brs.slice()) {
      const t = G.tree[i]; if (!t || !t.br && !t.or) { drop(i); say('Дерево погибло. Вещь на нём пропала.', 'bad', i % N, i / N | 0); think('Погибла вещь на ветви', -3, 3); continue; }
      nudge(i, t);
      const b = t.br; if (b && b.st === 'grow') { b.g += dt / DAY * (season() === 3 && !b.old ? .5 : 1); if (b.old && b.g >= need(t, b)) { b.st = 'cut'; b.at = G.t; say(`Вещь «${b.old.n}» дозрела на ветви. Мастер снимет.`, 'good', i % N, i / N | 0); } else if (b.g >= need(t, b)) { b.st = 'ripe'; b.rt = G.t; b.miss = b.miss || 0; say(`${KIND[b.k].n} на ${ON[t.s]} ${KIND[b.k].f ? 'дозрела' : 'дозрел'}. Снять сейчас или подождать 3 месяца?`, 'good', i % N, i / N | 0); } }
    }
    for (const g of G.gear) if (g.e) { const e = byId(G.elves, g.e); if (e) { if (g.k === 'mail' && !e.down && e.hp > 0 && e.hp < 100) e.hp = Math.min(100, e.hp + dt * .3 * guard1(g)); } else if (!G.gone.some(q => q.e.id === g.e)) { g.e = 0; g.keep = 0; g.fr = G.t + DAY; } }
    const s = G.sky; if (!s) return;
    if (s.st === 'omen') { if (!s.seen && G.t > s.at - 3 * DD) { s.seen = 1; say('К роще летит камень с неба. Он упадёт через 3 дня.', 'warn'); } if (G.t > s.at) { if (G.foes.length) s.at = G.t + 5 * DD; else fall(); } return; }
    if (s.st !== 'down') return;
    if (s.pick && G.t > s.pick && s.n > 0) { const k = Math.min(2, s.n); s.n -= k; s.pick = 0; say(`Чужие собиратели унесли небесное железо. Слитки: −${k}.`, 'bad', s.x, s.y); }
    for (const h of s.th.slice()) if (!G.foes.some(f => f.id === h.id)) { s.th = s.th.filter(q => q !== h); if (Math.hypot(h.x - h.ex, h.y - h.ey) < 3) { G.st.oreLost = (G.st.oreLost || 0) + 1; say('Чужак унёс слиток небесного железа. Слитки: −1.', 'bad', h.x, h.y); } else { G.bar[3]++; say('Небесное железо отбито у вора. Слитки: +1.', 'good', h.x, h.y); } }
    if (s.raid && G.raidT > G.t + DAY && G.raidT < 1e11 && !G.foes.length) s.raid = 0;
  },
  foe(f, dt) {
    const s = G.sky; if (f.ore && s) { const h = s.th && s.th.find(q => q.id === f.id); if (h) { h.x = f.x; h.y = f.y; } return false; }
    if (f.k === 'lumber' && f.ti == null && !f.flee && G.brs.length) { let b = -1, bd = 10; for (const i of G.brs) { if (!G.tree[i] || G.foes.some(w => w !== f && w.ti === i)) continue; const d = Math.hypot(i % N - f.x, (i / N | 0) - f.y); if (d < bd) { bd = d; b = i; } } if (b >= 0) { f.ti = b; f.p = 0; } }
    if (!s || s.st !== 'down' || !s.raid || !(s.n > 0) || f.flee || f.mad > 0 || f.k !== 'goblin' && f.k !== 'lumber' || f.nos) return false;
    if (!f.sky) { if (G.foes.filter(q => q.sky && !q.ore).length >= s.n) return false; f.sky = 1; }
    f.skt = (f.skt || 0) + dt; if (f.skt > 90) { f.nos = 1; f.sky = 0; return false; }
    if (Math.hypot(f.x - s.x, f.y - s.y) > 1.3 && !go(f, s.x, s.y + .8, dt, .9)) return true; f.mv = 0; f.sw = .2; f.sp2 = (f.sp2 || 0) + dt; if (f.sp2 > 5) { s.n--; f.ore = 1; f.flee = 1; s.th.push({ id: f.id, x: f.x, y: f.y, ex: f.ex, ey: f.ey }); } return true;
  },
  work(e, w, taken, lvl) {
    if (G.foes.length || !(e.pr.craft > 0)) return null; if (w === 'craft') return seek(e, taken, 0);
    // то, о чём игрок уже попросил, не ждёт дольше половины месяца: песня ветвям занимает день
    if (G.brs.length && (w === 'garden' || !e.pr.garden && w === 'sing') && lvl > e.pr.craft) return seek(e, taken, 1); return null;
  },
  /* в простое режут ложки из опавших веток: так учатся, не портя живых */
  idle(e) { return e.pr.craft > 0 && e.sk.craft < 9 && !(e.cv > G.t) && rnd() < .5 ? { k: 'carve', t: 16 } : null; },
  command(e, t) {
    if (t.t === 'bog') return giveCraft(e, { i: t.i }) || 'ok'; if (t.t === 'sky') return giveCraft(e, { sky: 1 }) || 'ok';
    if (t.t === 'tile' && t.i != null && G.tree[t.i] && (G.tree[t.i].br || G.tree[t.i].or)) return giveCraft(e, { i: t.i }) || 'ok'; return null;
  },
  obey(e, o) { return o.k === 'craft' ? orderJob(e, o) : null; },
  run(e, j, dt, h) {
    switch (j.k) {
      case 'brask': case 'brcare': case 'brcut': case 'oresing': runTree(e, j, dt, h); return true;
      case 'bogdig': case 'smelt': {
        const b = G.bog.find(q => q.i === j.i), dig = j.k === 'bogdig'; if (!b || b.st !== (dig ? 1 : 2) || (dig ? !BOGMO(month()) : smeltNo(b))) { h.fin(); return true; }
        const H = !dig && !(b.free && SMELT(month()) && b.p > 0) && hearth(e) || { x: h.px, y: h.py - .4 }, at = !dig && H.y !== h.py - .4;
        if (!reach(e, j, H.x, H.y, dt, .6, () => { b.no = G.t + DAY * .5; }, h.fin)) return true;
        // сделанное остаётся в кочке, если эльфа отозвали
        const v = dt * spd(e, 'craft'); learnSk(e, 'craft', dt); b.p = (b.p || 0) + v; j.s = (j.s || 0) + dt; if (!dig && j.s > 1.5) { j.s = 0; FX.push({ k: 'puff', x: at ? H.x + .3 : h.px, y: at ? H.y - 2 : h.py - .5 }); }
        if (b.p < (dig ? (b.sod ? 14 : 8) : 5) * D1) return true; b.p = 0;
        if (dig) dugUp(b);
        else { b.st = 3; b.u = G.t + (b.sod ? 20 : 40) * YR; G.bar[1] += 2; FX.push({ k: 'txt', x: e.x, y: e.y - 1.2, t: '+2 слитка', c: '#ffb27a' }); b.free = 0; say(`${e.n} ${gv(e, 'выплавил', 'выплавила')} болотное железо. Слитки: +2.`, 'good', e.x, e.y); }
        h.fin(); return true;
      }
      case 'carve': { if (j.x == null) { const a = e.id * 1.3; j.x = N / 2 + Math.cos(a) * 3.4; j.y = N / 2 + .6 + Math.sin(a) * 2.8; } if (!reach(e, j, j.x, j.y, dt, .5, () => { e.cv = G.t + DAY; }, h.fin)) return true; learnSk(e, 'craft', dt * 4); j.t -= dt; if (j.t < 0) { e.cv = G.t + DAY * .3; h.fin(); } return true; }
      case 'sky': { const s = G.sky; if (!s || s.st !== 'down' || !(s.n > 0)) { h.fin(); return true; } const a = e.id * 2.1; if (!reach(e, j, s.x + Math.cos(a) * 1.15, s.y + Math.sin(a) * .9 + .2, dt, .5, null, h.fin)) return true; e.fl = s.x < e.x ? 1 : 0; j.s = (j.s || 0) + dt; if (j.s > 1.4) { j.s = 0; FX.push({ k: 'spark', x: s.x, y: s.y }); } if (h.act('craft', 4 * D1)) { s.n--; G.bar[3]++; FX.push({ k: 'txt', x: s.x, y: s.y - .6, t: '+1 слиток', c: '#cdf6ff' }); if (!s.n) say('Небесный камень разобран. Железа в нём больше нет.', 'good', s.x, s.y); h.fin(); } return true; }
      case 'weave': { const g = byId(G.gear, j.g); if (!g || !g.w || !weaveAt(g)) { h.fin(); return true; } const H = hearth(e) || { x: N / 2 + 1.8, y: N / 2 + 1.6 }; if (!reach(e, j, H.x, H.y, dt, .6, null, h.fin)) return true; e.singing = 1; j.s = (j.s || 0) + dt; if (j.s > 1.4) { j.s = 0; FX.push({ k: 'spark', x: H.x, y: H.y - .7 }); } const v = dt * spd(e, 'craft'); learnSk(e, 'craft', dt); g.w.p = (g.w.p || 0) + v; if (g.w.p >= 21 * KIND[g.k].bars) { g.m = g.w.m; g.w = null; say(`${e.n} ${gv(e, 'вплёл', 'вплела')} металл в ${KIND[g.k].a} ${Nm(g)}. ${KIND[g.k].f ? 'Защита: +5%.' : 'Урон: +5%, всего не выше +15%.'}`, 'good', e.x, e.y); feel(e, 'Металл вплетён', 2, 3); if (!g.e && !g.keep) dress(g); h.fin(); } return true; }
    }
    return false;
  },
  mood(e, add) { for (const g of wornAll(e)) { if (g.q === 3) add(`При себе ${Nm(g)}`, 3); else if (g.q === 2) add(`При себе ${Nm(g)}`, 1); else if (!g.q) add(`Стыдно: ${KIND[g.k].n.toLowerCase()} ${qn(g)}`, hasT(e, 'proud') ? -3 : -1); } },
  voice(e) { const g = worn(e, 'mail'); return !g ? 1 : g.m === 4 ? 1 : g.m === 1 ? .85 : .9; },
  dmg(e, f) { const w = worn(e, 'bow'), b = f && hyp(e, f) < 2.3 && worn(e, 'blade'), v = []; if (w) v.push(power1(w)); if (b) v.push(power1(b) + .05); return v.length ? Math.max(...v) : 0; },
  bark(e) { const g = worn(e, 'mail'); return g ? guard1(g) : 0; },
  share(e) { const g = worn(e, 'mail'); return g ? barkCut(g) : 0; }
};

/* ---------- Рисунок ---------- */
const own = {}; let ownT = -1;
const sprAt = (c, p, x, y) => c.drawImage(p, x * T - p.px, y * T - p.py, p.w, p.h);
MODS.craft.drawUnder = (c, V) => {
  const s = G.sky; if (s && s.st === 'down' && !(s.n > 0)) { c.save(); c.globalAlpha = .75; el(c, s.x * T, s.y * T, 52, 34, 'rgba(70,46,58,.55)'); el(c, s.x * T, s.y * T + 3, 38, 23, 'rgba(48,30,44,.6)'); c.restore(); }
  for (const b of G.bog) { const x = b.i % N, y = b.i / N | 0; if (x < V.x0 - 1 || x > V.x1 + 1 || y < V.y0 - 1 || y > V.y1 + 1) continue; if (b.st === 3 || b.st === 2) { el(c, x * T + 16, y * T + 18, 14, 9, b.w ? '#2b1f26' : '#5d6b3e'); if (b.st === 2) for (const [a, d] of [[10, 15], [18, 13], [22, 19], [14, 20]]) el(c, x * T + a, y * T + d, 3.6, 2.8, '#b5532f'); } else { sprAt(c, bogSpr(V.s), x, y); if (b.st === 1) { c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.beginPath(); c.ellipse(x * T + 16, y * T + 17, 17, 12, 0, 0, 7); c.stroke(); } } }
};
MODS.craft.drawL = (c, V) => {
  for (const f of forges()) {
    if (f.x < V.x0 - 3 || f.x > V.x1 + 1 || f.y < V.y0 - 2 || f.y > V.y1 + 3) continue; const on = G.elves.some(e => e.job && (e.job.k === 'smelt' || e.job.k === 'weave') && !e.mv && Math.hypot(e.x - f.x - 1.5, e.y - f.y - 2.35) < 1.6), X = (f.x + 1.5) * T, Y = (f.y + 2) * T;
    // дым из трубы всегда, пламя сильнее, когда у горна работают
    V.L.push([f.y + 2, () => { for (let i = 0; i < (on ? 5 : 2); i++) { const q = (V.time * (on ? .5 : .25) + i / (on ? 5 : 2)) % 1; c.globalAlpha = .4 * (1 - q); el(c, X + 1 + Math.sin(q * 5 + i) * 5, Y - 104 - q * 38, 4 + q * 9, 3.4 + q * 7, '#efe6ea'); } c.globalAlpha = 1; if (on) { const k = 1 + Math.sin(V.time * 13) * .08; xGlow(c, X, Y - 12, 34 * k, '255,176,80'); } }]);
  }
  const s = G.sky; if (s && s.st === 'down' && s.n > 0 && s.x > V.x0 - 3 && s.x < V.x1 + 3) V.L.push([s.y + .3, () => { const p = meteorSpr(V.s); c.drawImage(p, s.x * T - p.w / 2, s.y * T - p.h * .62, p.w, p.h); }]);
  for (const i of G.brs) {
    const t = G.tree[i], x = i % N, y = i / N | 0; if (!t || x < V.x0 - 1 || x > V.x1 + 1 || y < V.y0 - 1 || y > V.y1 + 2) continue;
    if (t.or) V.L.push([y + .83, () => { const n = t.or.m < 6 ? t.or.m / 2 : 3 + t.or.p / 3; for (let k = 0; k < n; k++) { const a = k * 2.4 + i, r = 5 + k * 1.6; el(c, x * T + 16 + Math.cos(a) * r, y * T - 22 + Math.sin(a) * r * .9, 2.6, 3.4, k % 3 ? '#c96a35' : '#ffb27a'); } }]);
    if (t.br) V.L.push([y + .84, () => { const b = t.br, r = b.st === 'ripe' || b.st === 'cut', k = r ? 1 : b.st === 'ask' ? .35 : .4 + .5 * Math.min(1, b.g / need(t, b)), p = gearSpr(b.k, r ? 2 : 1), w = 30 * k, X = x * T + 17, Y = y * T - 9 + (r && !b.hold ? Math.sin(V.time * 2.4 + i) * 2 : 0); pth(c, `M${X} ${Y - w / 2 - 3}V${Y - w / 2 + 3}`, 0, '#7a4a2c', 2.5); if (r && !b.hold) el(c, X, Y, 19, 19, 'rgba(255,224,138,.45)'); c.drawImage(p, X - w / 2, Y - w / 2, w, w); }]);
  }
};
MODS.craft.drawElf = (c, e, fr, ax, ay) => { let o = null; for (const g of G.gear) if (g.e === e.id) (o ||= {})[g.k] = g.q; if (!o) return; c.save(); c.translate(-ax, -ay); drawGear(c, o, fr); c.restore(); };

/* ---------- Экран ---------- */
let passG = 0; const imgs = {};
const icon = (k, q) => imgs[k + q] ||= gearSpr(k, q).toDataURL();
const B = (a, v, t, c, dis) => `<button data-m="craft" data-a="${a}" data-v="${v ?? ''}" ${c ? `class="${c}"` : ''} ${dis ? 'disabled' : ''}>${t}</button>`;
const oddTxt = o => o.map((v, i) => v ? `<span style="color:${QC[i]}">${QN[i]} ${v}%</span>` : '').filter(Boolean).reverse().join(', ');
const dec = v => v.toFixed(1).replace('.', ',');
const stat = g => {
  const l = [];
  if (g.k === 'mail') { const a = guard1(g); l.push(`Защита: +${Math.round(Math.min(.5, barkCut(g)) * 100)}%.`, `Здоровье: +${Math.round(30 * a)} в месяц.`, `Рана заживёт за месяц: шанс ${Math.round(a * 100)}%.`); if (g.m !== 4) l.push(`Пение: −${g.m === 1 ? 15 : 10}%.`); }
  else if (KIND[g.k].tool) l.push(g.k === 'flute' ? 'Раз в год дикий зверь подходит сам.\nВ походе: помогает там, где нужна песня.' : 'Каждую песню можно спеть на один вечер больше.\nВ походе: помогает там, где нужна песня.');
  else { const v = Math.min(.15, power1(g) + (g.k === 'blade' ? .05 : 0)); l.push(`Урон${g.k === 'blade' ? ' вблизи' : ''}: ${pct(v)}.`); }
  if (g.q !== 1) l.push(`Настроение хозяина: ${['−1 (у гордого −3)', '', '+1', '+3'][g.q]}.`);
  if (g.m) l.push(`Металл: ${BARS[g.m][0]}.`);
  return l.join('\n');
};
const title = g => `<h3>«${g.n}»${g.rn ? `, ${MODS.runef.R[g.rn].n}` : ''}</h3><small><b style="color:${QC[g.q]}">${KIND[g.k].n} ${qn(g)}.</b>${`\n${KIND[g.k].d}\n${stat(g)}\n${g.sp === 'oak' ? 'Дуб' : 'Берёза'}, год ${g.y}. Мастер: ${g.by}.${g.of && !(g.hd && g.hd.l.some(q => q.n === g.of)) ? `\nПрежний хозяин: ${g.of}.` : ''}${MODS.own ? MODS.own.armLine(g) : ''}`}</small>`;
const weaveBtns = g => KIND[g.k].tool ? '' : g.w ? `<small>${weaveAt(g) ? 'Вплетают металл' : 'Металл ждёт кузни'}: ${Math.min(99, (g.w.p || 0) / (21 * KIND[g.k].bars) * 100 | 0)}%.</small><div class="row">${B('do', 'g' + g.id, 'Поручить лучшему мастеру')}</div>` : g.m || !has(['metal', 2]) ? '' : [4, 3, 1].filter(p => G.bar[p] >= KIND[g.k].bars).map(p => B('weave', g.id + ':' + p, `Вплести: ${BARS[p][0]}${KIND[g.k].bars > 1 ? ', 2 слитка' : ' слиток'}`)).join('');
const wrap = h => h ? `<div class="row wrap">${h}</div>` : '';
function itemCard(g, who) {
  const o = byId(G.elves, g.e), w1 = KIND[g.k].tool ? 'sing' : 'guard', l = G.elves.filter(q => q.id !== g.e).sort((a, b) => b.sk[w1] - a.sk[w1]);
  return `<div class="card flat"><div style="display:flex;gap:10px;align-items:center"><img src="${icon(g.k, g.q)}" alt="" style="width:52px;height:52px;flex:none"><div>${title(g)}${MODS.rune.line('g', g)}${who ? `<span class="m" style="display:block">${o ? `Носит: ${o.n}` : g.e ? 'Унесли в чащу' : 'Лежит в закромах'}</span>` : ''}</div></div>${passG === g.id ? `<small>Кому отдать? Число рядом с именем: ${KIND[g.k].tool ? 'пение' : 'дозор'}.</small>${wrap(l.map(q => B('to', g.id + ':' + q.id, `${q.n} ${q.sk[w1] | 0}${worn(q, g.k) ? ', обмен' : ''}`)).join('') + (g.e ? B('to', g.id + ':0', 'В закрома') : '') + B('pass', 0, 'Оставить как есть'))}` : wrap(B('pass', g.id, g.e ? 'Передать' : 'Отдать эльфу') + (!g.e && !g.w ? B('soil', g.id, 'Вернуть земле') : '') + (g.w ? '' : MODS.rune.link('g', g))) + (g.w ? weaveBtns(g) : wrap(weaveBtns(g)))}${MODS.homes.item(g)}</div>`;
}
function brHtml(i, t) {
  if (t.br.old) return MODS.homes.brCard(i, t);
  const b = t.br, m = best('craft'), K = KIND[b.k], n = need(t, b); let h = `<div class="card flat"><h3>${K.n} на ветви</h3>`;
  if (b.st === 'ask') h += `<small>Эльф придёт и попросит у дерева ветвь.\nСрок: 1 день.</small>${wrap(B('do', 'i' + i, 'Поручить лучшему голосу') + B('off', i, 'Передумать'))}`;
  if (b.st === 'grow') { const o = odds(score(t, b, m)); h += `<small>${K.d}${`\nПесня раз в 10 дней: созреет на 6 дней раньше. ${wantsCare(b) ? 'Пора спеть.' : careFree() ? 'В 8-м и 9-м месяцах не поют: идёт сбор урожая.' : 'Недавно спели.'}${b.miss ? `\nПропущено месяцев: ${b.miss}. Качество ниже.` : ''}\nСозреет через ${days(n - b.g)}.\nЗимой рост: −50%.`}</small>${bar_(b.g / n * 100)}<small>Качество, если снять сейчас: ${oddTxt(o)}.</small>` + wrap((wantsCare(b) ? B('do', 'i' + i, 'Спеть сейчас') : '') + (b.m || K.tool || !has(['metal', 2]) ? '' : [4, 3, 1].filter(p => G.bar[p] >= K.bars).map(p => B('brm', i + ':' + p, `Вложить: ${BARS[p][0]}${K.bars > 1 ? ', 2 слитка' : ' слиток'}`)).join(''))) + (b.m ? `<small>Металл в ветви: ${BARS[b.m][0]}.\nСрок роста: +15 дней.</small>` : ''); }
  if (b.st === 'ripe') { const y = years(b), o = odds(score(t, b, m)), l = odds(score(t, b, m, 1)); h += `<p><b>Снять сейчас${y < 2 ? ' или ждать' : ''}?</b></p><small>Сейчас: ${oddTxt(o)}.</small>${y < 2 ? `<small>Через 3 месяца: ${oddTxt(l)}.</small>` : '<small>Ждать дальше бесполезно: качество уже не вырастет.</small>'}${b.hold ? `<small>Решено ждать. Срок: ${mos((b.hold - G.t) / DAY)}.</small>` : ''}` + `<div class="row">${B('cut', i, 'Снять', 'go')}${y < 2 && !b.hold ? B('hold', i, 'Ждать 3 месяца') : ''}</div><small>${m ? `Снимет: ${m.n}, ремесло ${m.sk.craft | 0}.` : 'Снимет свободный эльф.'}${'\n'}Потом дерево отдыхает полгода.</small>`; }
  if (b.st === 'cut') h += `<small>Вещь снимают с ветви. ${m ? `Лучший мастер: ${m.n}, ремесло ${m.sk.craft | 0}.` : ''} Качество: ${oddTxt(odds(score(t, b, m)))}.</small>${wrap(B('do', 'i' + i, 'Поручить лучшему мастеру'))}`;
  return h + '</div>';
}
const bar_ = v => `<div class="bar"><span>Рост</span><div><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div><b>${v | 0}%</b></div>`;
function oreHtml(i, t) {
  const o = t.or; if (o) return `<div class="card flat"><h3>Рудная песня</h3><small>${o.m < 6 ? `Корень ищет руду. Осталось песен: ${6 - o.m}, по одной в месяц.` : `Дуб поднимает железо. Собрано: ${Math.min(99, o.p / 24 * 100 | 0)}%. Срок: около ${mos((24 - o.p) / 1.75)}.`}${`\n${o.care > G.t ? 'В этом месяце уже пели.' : 'В этом месяце ещё не пели.'}\nНужно пение 8.`}</small>${bar_((o.m + o.p) / 30 * 100)}${wrap((o.care > G.t ? '' : B('do', 'i' + i, 'Спеть сейчас')) + B('oroff', i, 'Прекратить'))}</div>`;
  if (t.s !== 'oak' || !nearRock(i) || !has(['metal', 3])) return ''; const no = oreNo(i); if (t.br || t.rest > G.t) return '';
  return `<div class="card flat"><h3>Под корнями железо</h3><small>${'Дуб может поднять руду корнями, если ему петь.\nСрок: около 2 лет.\nСлитки: +1, самого чистого железа.\nПотом дуб отдыхает 4 года.'}</small>${no ? `<span class="lock">${no}</span>` : `<div class="row">${B('ore', i, 'Петь о руде')}</div>`}</div>`;
}
const bogTxt = b => !b.st ? 'нетронута' : b.st === 1 ? `ждёт ${BOGMO(month()) ? 'копателя' : '4-го месяца'}` : b.st === 2 ? smeltNo(b) ? dryLeft(b) ? 'руда сохнет' : 'руда ждёт кузни' : 'можно плавить' : 'пуста';
function bogHtml(b, n) {
  const w = wounds(), clean = G.bog.filter(q => q.sodded).length;
  if (!b.st) return `<p>${'В болоте лежит железная руда.\nСлитки: +2, болотные.\nКопать: с 4-го по 7-й месяц.\nСушить: 2 месяца.\nПлавить: в Живой кузне.'}</p>${forges().length ? '' : '<p><b>Кузни пока нет.</b> Без неё руду не расплавить.</p>'}<p>Ран у болота: ${w}. При трёх ранах в месяцы с 5-го по 9-й эльфы могут заболеть от тумана.${clean >= 3 ? ' Болото высохло: рана останется даже с дёрном.' : ''}</p><div class="row">${B('bog', n + ':1', `Копать с дёрном<small>около 19 дней, ${clean >= 3 ? 'болоту новая рана' : 'раны не будет'}</small>`, 'go')}${B('bog', n + ':0', 'Рвать дёрн<small>около 13 дней, болоту новая рана</small>')}</div>`;
  if (b.st === 1) return `<p>${b.sod ? 'Дёрн снимут и вернут на место.' : 'Дёрн решено рвать.'} ${BOGMO(month()) ? 'Можно копать сейчас.' : 'Копать начнут в 4-м месяце.'}${b.p ? ` Сделано ${Math.min(99, b.p / ((b.sod ? 14 : 8) * D1) * 100 | 0)}%.` : ''}</p><div class="row">${BOGMO(month()) ? B('do', 'i' + b.i, 'Поручить лучшему мастеру', 'go') : ''}${b.p ? '' : B('bogno', n, 'Не трогать')}</div>`;
  if (b.st === 2) { const no = smeltNo(b); return `<p>${no ? no + '.' : `Руда высохла, можно плавить${b.free && SMELT(month()) && !forges().length ? ' прямо здесь' : ' в кузне'}. На плавку идёт торф, деревья не рубят.`}</p><div class="row">${no ? '' : B('do', 'i' + b.i, 'Поручить лучшему мастеру', 'go')}${forges().length ? B('forge', '', 'Показать кузню') : ''}</div>`; }
  return `<p>${b.w ? 'На болоте осталась рана.' : 'Дёрн прижился, раны нет.'} Руда вырастет снова. Лет до этого: ${Math.max(1, Math.ceil((b.u - G.t) / YR))}.</p>`;
}
const skyHtml = () => { const s = G.sky, on = skyOn(null); return s.n > 0 ? `<p>Железо с неба можно взять без кузни. Осталось слитков: ${s.n}. ${G.t <= s.at + 2 * DD ? 'Камень горячий, подойти пока нельзя. ' : ''}${G.foes.length ? 'Чужие уже здесь.' : s.raid ? `Чужие будут через ${daysOf(Math.max(1, G.raidT - G.t))}.` : s.pick ? `Собиратели придут через ${daysOf(Math.max(1, s.pick - G.t))}.` : ''} Работают: ${on} из 3.</p><div class="row">${B('do', 's', 'Послать мастера', 'go')}${B('skyw', '', s.want ? 'Не трогать камень' : 'Ломать, когда свободны')}</div>` : '<p>Железо разобрано. Яма зарастёт через три года после падения.</p>'; };

/* куда идти, если кузни ещё нет */
const forgeRow = () => { const f = forges()[0], b = f || G.blds.find(q => q.k === 'forge'); return `<div class="card flat"><h3>Живая кузня</h3><small>${f ? `Слитки: ${barN()}. ${smiths().length ? `Кузнец: ${smiths().map(e => e.n).join(', ')}.` : 'Кузнец не назначен.'}` : b ? 'Кузня ещё растёт.' : has(BUILD.forge.need) ? 'Здесь плавят руду и вплетают металл в вещи. Чтобы её вырастить, нужны хор из трёх эльфов и пять деревьев.' : 'Здесь плавят руду и вплетают металл в вещи. Сначала изучите её узор в древе исследований.'}</small><div class="row">${b ? B('forge', '', f ? 'Открыть кузню' : 'Показать', 'go') : has(BUILD.forge.need) ? B('sing', '', 'Вырастить кузню', 'go') : B('know', '', 'Открыть древо исследований', 'go')}</div></div>`; };
/* ближайшее к кузне дерево, которое согласится растить вещь; коре лучше дуб */
const kin4 = i => { let n = 0; const x = i % N, y = i / N | 0; for (let b = Math.max(0, y - 4); b <= Math.min(N - 1, y + 4); b++) for (let a = Math.max(0, x - 4); a <= Math.min(N - 1, x + 4); a++) { const j = b * N + a, q = G.tree[j]; if (j !== i && q && q.g >= 1 && GROW[q.s] && !q.o && !q.anc && !q.mem && dist(i, j) <= 4.01) n++; } return n; }; // соседи в круге 4 клетки, а не по всей карте
const askTree = (k, f) => { let r = -1, bd = 1e9; const c = ctr(f); for (let i = 0; i < N * N; i++) { const t = G.tree[i]; if (!t || t.g < 1 || askNo(i, k)) continue; const d = Math.hypot(i % N - c.x, (i / N | 0) - c.y) + (k === 'mail' ? t.s !== 'oak' ? 12 : 0 : t.s === 'oak' ? 10 : 0) - (G.brs.length ? 0 : 2 * Math.min(7, kin4(i))); if (d < bd) { bd = d; r = i; } } return r; };
let who1 = 0;
function forgeHtml(f) {
  const w = smiths(f), all = G.elves.slice().sort((a, b) => b.sk.craft - a.sk.craft), at = G.elves.filter(e => e.job && (e.job.k === 'smelt' || e.job.k === 'weave')), row = e => `<button class="rel${w.includes(e) ? ' sel' : ''}" data-m="craft" data-a="smith" data-v="${f.id}:${e.id}"><span>${e.n}<small>${e.down ? 'лежит без сил' : window.ELF.ctx.ordTxt(e)}</small></span><b>ремесло ${e.sk.craft | 0}${w.includes(e) ? ', снять' : ''}</b></button>`;
  const now = at.map(e => { const j = e.job; if (j.k === 'smelt') { const b = G.bog.find(q => q.i === j.i); return `<div class="th"><span>${e.n} плавит руду</span><b>${Math.min(99, (b && b.p || 0) / (5 * D1) * 100 | 0)}%</b></div>`; } const g = byId(G.gear, j.g); return g && g.w ? `<div class="th"><span>${e.n} вплетает металл в ${KIND[g.k].a} «${g.n}»</span><b>${Math.min(99, (g.w.p || 0) / (21 * KIND[g.k].bars) * 100 | 0)}%</b></div>` : ''; }).join('');
  const ore = G.bog.map((b, n) => [b, n]).filter(q => q[0].st === 1 || q[0].st === 2), free1 = G.bog.findIndex(b => !b.st), idle = G.gear.filter(g => !g.m && !g.w && !KIND[g.k].tool), wv = G.gear.filter(g => g.w && !at.some(e => e.job.g === g.id)), br = G.brs.filter(i => G.tree[i] && G.tree[i].br), T = Object.keys(KIND).filter(canK);
  let h = `<div class="card flat"><h3>${now ? 'Сейчас в кузне' : 'В кузне никого'}</h3>${now || `<small>${ore.some(q => q[0].st === 2 && !smeltNo(q[0])) || wv.length ? 'Работа есть, мастер скоро придёт.' : 'Работы нет. Нужна сухая руда или вещь под металл.'}</small>`}</div>`;
  h += `<div class="card flat"><h3>Кузнец${w.length ? '' : ' не назначен'}</h3>${w.map(row).join('')}${who1 || !w.length ? all.filter(e => !w.includes(e)).slice(0, who1 ? 99 : 3).map(row).join('') : ''}<div class="row">${B('swho', '', who1 ? 'Свернуть' : w.length ? 'Назначить ещё' : 'Показать всех')}</div><small>${w.length ? 'Назначенный сначала делает дела кузни, потом обычную работу.' : 'Без кузнеца в кузне работает лучший свободный мастер.'}</small></div>`;
  h += `<div class="card flat"><h3>Руда</h3>${ore.map(([b, n]) => `<button class="rel" data-m="craft" data-a="gobog" data-v="${n}"><span>Кочка ${n + 1}</span><b>${bogTxt(b)}</b></button>`).join('')}${ore.filter(q => q[0].st === 2 && !smeltNo(q[0])).slice(0, 1).map(([b]) => `<div class="row">${B('do', 'i' + b.i, 'Плавить сейчас', 'go')}</div>`).join('')}${ore.length ? '' : '<small>Руды нет. Копайте болотные кочки с 4-го по 7-й месяц.</small>'}${free1 >= 0 ? `<div class="row">${B('gobog', free1, 'Показать нетронутую кочку')}</div>` : ''}</div>`;
  h += MODS.homes.forge() + `<div class="card flat"><h3>Слитки: ${barN()}</h3><small>${[4, 3, 1].filter(p => G.bar[p]).map(p => `${BARS[p][G.bar[p] === 1 ? 0 : 1]} ${G.bar[p]}`).join(', ') || 'Пока ни одного'}. ${has(['metal', 2]) ? 'Вплести в лук или клинок: 1 слиток, в кору: 2.' : 'Чтобы вплетать слитки, изучите узел «Вплетение металла».'}</small>${has(['metal', 2]) ? '' : `<div class="row">${B('know', '', 'Открыть древо исследований')}</div>`}</div>`;
  h += `<h3 class="rh">Оружие</h3><p data-intro="craft">Вещи растут на ветвях. Кузня вплетает в них металл.</p><div class="card flat"><h3>Попросить новое</h3><small>Вещь вырастит ближайшее к кузне подходящее дерево.${br.length ? ` Уже растут: ${br.map(i => KIND[G.tree[i].br.k].n.toLowerCase()).join(', ')}.` : ''}</small><div class="row">${T.map(k => B('near', f.id + ':' + k, `<img src="${icon(k, 2)}" alt="" style="width:34px;height:34px;display:block;margin:0 auto">${KIND[k].n}`)).join('')}</div>${T.length < 3 ? '<small>Клинок и кору откроют «Узоры ветвей» в древе исследований.</small>' : ''}</div>`;
  h += wv.map(g => itemCard(g, 1)).join('') + (idle.length ? idle.slice(0, 6).map(g => itemCard(g, 1)).join('') : '') + `<div class="row">${`<button data-m="craft" data-a="page" data-pg="1">Всё оружие и руда</button>`}</div>`;
  return h;
}
/* для вкладки «Ремесло»: дерево ищем от кузни или от Сердца рощи */
let near2 = { t: -1 }; const why2 = k => { const sp = KIND[k] && KIND[k].sp, l = G.tree.map((t, i) => t && t.g >= 1 && GROW[t.s] && (!sp || t.s === sp) && !t.anc && !t.mem ? i : -1).filter(i => i >= 0); if (!l.length) return sp ? sp === 'oak' ? 'Нужен взрослый дуб' : 'Нужна взрослая берёза' : 'Нужен взрослый дуб или берёза'; const m = l.map(i => askNo(i, k)), g = m.find(q => /^В этом саду/.test(q)) || m.find(q => /^Сад ветвей/.test(q)); return g ? /^В этом саду/.test(g) ? `Сад ветвей полон: занято 8 деревьев` : `В саду ветвей нет свободного дерева: посадите дуб или берёзу в 4 клетках от него` : 'Подходящие деревья заняты или отдыхают'; };
MODS.craft.mk = { KIND, need, canK, ask: (i, k) => { near2.t = -1; return ask(i, k); }, icon, why: why2, tree: k => { if (near2.t !== G.t || near2.n !== G.brs.length) near2 = { t: G.t, n: G.brs.length }; return near2[k] ??= askTree(k, forges()[0] || { k: 'heart', x: N / 2 - 1, y: N / 2 - 1 }); } };
MODS.craft.ui = {
  forge: forgeHtml,
  tree(i, t) {
    if (t.o || t.g < 1 || t.mem || t.anc) return ''; if (t.br) return brHtml(i, t); if (t.or) return oreHtml(i, t);
    if (t.rest > G.t) return `<p>Дерево отдыхает после вещи. Срок: ${mos((t.rest - G.t) / DAY)}.</p>`; if (!GROW[t.s] || t.f || occ[i]) return '';
    const no = askNo(i), s = best('sing'), m = best('craft'), o = odds(score(t, { s: s ? Math.floor(s.sk.sing) : 1 }, m));
    return `<div class="card flat"><h3>Попросить ветвь</h3><small>Дерево само вырастит вещь, без топора.${`\nСрок. ${t.s === 'birch' ? 'Лук: 1 месяц. Клинок: 1,5. Кора: 2.' : 'Лук: 2 месяца. Клинок: 2,5. Кора: 3.\nНа берёзе на месяц быстрее.'}${t.s === 'oak' ? '\nЗащита коры из дуба: +5%.' : ''}\nПесня раз в 10 дней: созреет на 6 дней раньше.\nКачество, если снять сейчас: `}${oddTxt(o)}.</small>${no ? `<span class="lock">${no}.</span>` : `<div class="row">${Object.keys(KIND).filter(k => canK(k) && !(KIND[k].sp && KIND[k].sp !== t.s)).map(k => B('ask', i + ':' + k, `<img src="${icon(k, 2)}" alt="" style="width:34px;height:34px;display:block;margin:0 auto">${KIND[k].n}`)).join('')}</div><small>${['Лук: урон от −10% до +10%.', 'Клинок: урон вблизи от −5% до +15%.', 'Кора: защита от 15% до 50%, пение −10%.'].join('\n')}${canK('flute') ? t.s === 'birch' ? '\nФлейта: 1 месяц, раз в год подзовёт зверя.' : '\nЛира: 2,5 месяца, песню можно петь на вечер дольше.' : ''}${canK('blade') && canK('mail') ? '' : '\nКлинок и кору откроют «Узоры ветвей» в меню «Древо».'}</small>`}</div>${oreHtml(i, t)}`;
  },
  elf(e) {
    const l = wornAll(e), f = G.gear.filter(g => !g.e && !g.w && !worn(e, g.k)); if (!l.length && !f.length) return '';
    return `<h3 class="rh">Снаряжение</h3>${l.map(g => itemCard(g)).join('')}${f.length ? wrap(f.slice(0, 4).map(g => B('to', g.id + ':' + e.id, `Надеть: ${KIND[g.k].a} «${g.n}», ${qn(g, 1)}`)).join('')) : ''}`;
  },
  elves() { return `<div class="row"><button data-m="craft" data-a="page" data-pg="1">Ветви и руда: оружие и доспехи</button></div>`; },
  /* w: 'gear' ветви и вещи (меню «Ремесло», «Оружие»), иначе руда и слитки («Руда и камень») */
  page(w) {
    const br = G.brs.filter(i => G.tree[i] && G.tree[i].br), or = G.brs.filter(i => G.tree[i] && G.tree[i].or), ks = G.gear.slice().sort((a, b) => !!a.e - !!b.e || b.q - a.q), oak = rootOaks(), s = G.sky;
    const st = b => ({ ask: 'ждёт просьбы', grow: `растёт, ещё ${days(need(G.tree[b.i], b) - b.g)}`, ripe: b.hold ? 'висит ради качества' : 'можно снимать', cut: 'снимают' })[b.st];
    if (w === 'gear') {
    let h = `<h3 class="rh">Сад ветвей</h3><p>Садов: ${gardens().length} из ${gardenMax()}. ${br.length ? '' : 'Коснитесь взрослого дуба или берёзы и попросите вещь.'} В одном саду до 8 деревьев, в радиусе 4 клеток.</p>`;
    h += br.map(i => { const b = { ...G.tree[i].br, i }; return `<button class="rel" data-m="craft" data-a="tree" data-v="${i}"><span>${KIND[b.k].n} на ${ON[G.tree[i].s]}</span><b class="${b.st === 'ripe' && !b.hold ? 'pl' : ''}">${st(b)}</b></button>`; }).join('');
    h += `<h3 class="rh">Вещи</h3>${ks.length ? ks.map(g => itemCard(g, 1)).join('') : '<p>Пока ни одной вещи. Эльфы воюют тем, что было.</p>'}`;
    return ['Оружие', h]; }
    let h = forgeRow();
    h += `<h3 class="rh">Слитки</h3><p>${[4, 3, 1].filter(p => G.bar[p]).map(p => `${BARS[p][G.bar[p] === 1 ? 0 : 1]} ${G.bar[p]}`).join(', ') || 'Нет ни одного'}.</p><p>${'Оружие с металлом: урон +5%.\nКора с металлом: защита +5%.\nНебесный и поднятый песней металл, вложенный в ветвь, повышает качество.'}</p>`;
    if (s && s.st === 'down' && s.n > 0) h += `<button class="rel" data-m="craft" data-a="sky"><span>Камень с неба</span><b class="pl">слитков ${s.n}</b></button>`;
    h += `<h3 class="rh">Болото</h3>${G.bog.map((b, n) => `<button class="rel" data-m="craft" data-a="gobog" data-v="${n}"><span>Кочка ${n + 1}</span><b class="${b.w ? 'mi' : ''}">${bogTxt(b)}</b></button>`).join('') || '<p>В этих краях болотной руды нет.</p>'}`;
    if (has(['metal', 3])) h += `<h3 class="rh">Рудная песня</h3><p>Дуб у серого камня поднимает железо корнями. Это долго, зато металл самый чистый.</p>${or.map(i => `<button class="rel" data-m="craft" data-a="tree" data-v="${i}"><span>Поющий дуб</span><b>${Math.min(99, (G.tree[i].or.m + G.tree[i].or.p) / 30 * 100 | 0)}%</b></button>`).join('')}${oak.length ? `<div class="row">${B('tree', oak[0], `Показать ближайший дуб, всего их ${oak.length}`)}</div>` : '<p>Свободных взрослых дубов у камней нет.</p>'}`;
    return ['Руда и слитки', h];
  },
  sel(s) { if (s.t === 'bog') { const n = G.bog.findIndex(b => b.i === s.i); return n < 0 ? null : [`Кочка ${n + 1}`, bogHtml(G.bog[n], n)]; } if (s.t === 'sky') return G.sky && G.sky.st === 'down' ? ['Камень с неба', skyHtml()] : null; return null; },
  hit(p) {
    if ([...G.elves, ...G.foes, ...G.animals].some(u => Math.hypot(u.x - p.x, u.y - .5 - p.y) < .6)) return null; const i = ix(Math.max(0, Math.min(N - 1, p.x | 0)), Math.max(0, Math.min(N - 1, p.y | 0)));
    if (G.bog.some(b => b.i === i)) return { t: 'bog', i }; const s = G.sky; if (s && s.st === 'down' && Math.hypot(s.x - p.x, s.y - p.y) < (s.n > 0 ? 1.3 : 1) && !occ[i] && !G.crop[i] && !G.tree[i]) return { t: 'sky' }; return null;
  },
  act(a, v, C) {
    const [x, y] = String(v || '').split(':'), show = (q, X, Y) => { C.sel = q; C.open('sel'); C.lookAt(X, Y); };
    if (a === 'smith') { const f = byId(G.blds, +x), e = byId(G.elves, +y); if (!f || !e) return; f.who ||= []; const on = f.who.includes(e.id); for (const q of G.blds) if (q.who) q.who = q.who.filter(i => i !== e.id); if (!on) { f.who.push(e.id); if (!e.ord && e.job && !['sleep', 'eat', 'fight', 'rescue', 'flee'].includes(e.job.k)) e.job = null; C.toast(`${e.n} теперь кузнец`, 'good'); } return; }
    if (a === 'swho') { who1 = who1 ? 0 : 1; return; } if (a === 'know') { C.open('tree'); return; } if (a === 'sing') { C.startPut({ m: 'build', k: 'forge', sp: 'oak' }); return; }
    if (a === 'forge') { const b = forges()[0] || G.blds.find(q => q.k === 'forge'), c = b && ctr(b); return b && void show({ t: 'bld', id: b.id }, c.x, c.y); }
    if (a === 'near') { const f = byId(G.blds, +x), i = f ? askTree(y, f) : -1; if (i < 0) return 'Нет подходящего дерева: сад полон или деревья малы'; const r = ask(i, y); if (r) return r; C.toast(`Попросим у дерева: ${KIND[y].n.toLowerCase()}`, 'good'); return; }
    if (a === 'ask') { const r = ask(+x, y); if (r) return r; C.toast('Эльф пойдёт просить ветвь', 'good'); return; }
    if (a === 'off') { const t = G.tree[+x]; if (t && t.br && t.br.st === 'ask') { t.br = null; drop(+x); } return; }
    if (a === 'ore') return oreStart(+x); if (a === 'oroff') { const t = G.tree[+x]; if (t && t.or) C.sure('Прекратить песню', 'Собранная руда пропадёт.', 'Прекратить', () => { t.or = null; drop(+x); }); return; }
    if (a === 'cut') { const b = G.tree[+x] && G.tree[+x].br; if (b && b.st === 'ripe') { b.st = 'cut'; b.hold = 0; b.at = G.t; assign({ i: +x }); } return; }
    if (a === 'hold') { const b = G.tree[+x] && G.tree[+x].br; if (b && b.st === 'ripe') b.hold = b.rt + WAIT * (years(b) + 1); return; }
    if (a === 'brm') { const b = G.tree[+x] && G.tree[+x].br; if (!b || b.m) return; const no = weaveNo(b.k, +y); if (no) return no; G.bar[y] -= KIND[b.k].bars; b.m = +y; return; }
    if (a === 'weave') { const g = byId(G.gear, +x); if (!g || g.m || g.w) return; const no = weaveNo(g.k, +y, 1); if (no) return no; G.bar[y] -= KIND[g.k].bars; g.w = { m: +y, p: 0, at: G.t }; return; }
    if (a === 'do') { const o = x[0] === 's' ? { sky: 1 } : x[0] === 'g' ? { g: +x.slice(1) } : { i: +x.slice(1) }, r = assign(o); if (typeof r === 'string') return r; C.toast(`${r.e.n} ${gv(r.e, 'послан', 'послана')} работать`, 'good'); return; }
    if (a === 'pass') { passG = +x; return; } if (a === 'to') { const g = byId(G.gear, +x), e = byId(G.elves, +y); passG = 0; if (g) hand(g, e || null); return; }
    if (a === 'soil') { const g = byId(G.gear, +x); if (g) C.sure('Вернуть земле', `«${g.n}» исчезнет навсегда.\nСемена: +2.${g.m ? `\nСлитки: +${KIND[g.k].bars}.` : ''}`, 'Вернуть', () => { G.gear = G.gear.filter(q => q !== g); G.seeds = Math.min(99, G.seeds + 2); for (const p of [g.m]) if (p) G.bar[p] += KIND[g.k].bars; }); return; }
    if (a === 'bog') { const b = G.bog[+x]; if (b && !b.st) { b.st = 1; b.sod = +y; b.p = 0; } return; } if (a === 'bogno') { const b = G.bog[+x]; if (b && b.st === 1 && !b.p) b.st = 0; return; }
    if (a === 'skyw') { if (G.sky) G.sky.want = G.sky.want ? 0 : 1; return; }
    if (a === 'tree') return void show({ t: 'tile', i: +x }, +x % N, +x / N | 0); if (a === 'gobog') { const b = G.bog[+x]; return void show({ t: 'bog', i: b.i }, b.i % N, b.i / N | 0); } if (a === 'sky' && G.sky) return void show({ t: 'sky' }, G.sky.x, G.sky.y);
  }
};
/* для проверок в node */
MODS.craft.t = { dugUp, bogLeft: b => (b.sod ? 14 : 8) * D1, BOGMO, gn: g => `${KIND[g.k].n.toLowerCase()} ${Nm(g)}`, smithJob, smeltNo, forges, odds, score, ask, askNo, oreStart, oreNo, rootOaks, make, dress, hand, fall, worn, gardens, gardenMax, power1, guard1, assign, giveCraft, best, drop, gardenFor };
}
