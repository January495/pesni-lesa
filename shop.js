/* Песни леса: мастерские и храмы. Это комнаты из room.js, их назначение задаёт предмет внутри.
   G.sh = { meal порций обеда, mk видов еды в нём, fib волокно, amber янтарь, logs упавшие ветви, am [когда созреет янтарь], nt крапива [{i,g,want игрок просил собрать}], wear рубахи [{id,e,c,s,by}]; e 0 значит вещь лежит впрок, s прочность, см. wear.js,
   jew украшения [{id,e,k,by}], stat скульптуры без места [{q,v,t,bn,y}], off { дело: 1 } что делать запретили, r своя случайность } */
{
  const X = i => i % N, Y = i => i / N | 0, S = () => G.sh, IT = MODS.room.IT, A = MODS.room.api, n1 = v => String(Math.round(v * 10) / 10).replace('.', ','), pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  const COLOR = ['#d9546b', '#e8a13c', '#5b9bd0', '#7d5bc0', '#4fa37a', '#e88fb0'], SHIRT = 4, NET = 6;
  const DED = { wood: { n: 'Лесу', d: 'Мана: +2 в месяц.\nУрожай с грядок в 6 клетках: +10%.' }, dead: { n: 'Павшим', d: 'Горе проходит: на четверть быстрее.\nСкульптура павшего здесь ценится на ступень выше.' }, moon: { n: 'Луне', d: 'Раны заживают: на 15% быстрее.' }, blood: { n: 'Крови', d: 'Скверна от кровавых ритуалов: −20%.\nЧистые душой сюда не ходят.', need: () => G.lv.blood > 0 } };
  const pay = (k, n) => t => (S()[k] || 0) >= n && (t || (S()[k] -= n, true));
  Object.assign(IT, {
    hearth: { n: 'Очаг', w: 1, l: 10, g: 'work', as: 'kitchen', min: 9, flat: 1, lit: 1, d: 'Делает комнату общим очагом.\nПола нужно: от 9 клеток.\nЗдесь варят обеды.\nСытость: от +33% до +90%, зависит от повара.\nНастроение: +2 или +3.' },
    loom: { n: 'Ткацкий станок', w: 2, l: 12, g: 'work', as: 'loom', min: 6, flat: 1, d: 'Делает комнату ткацкой.\nПола нужно: от 6 клеток.\nЗдесь шьют рубахи и плащи.' },
    carver: { n: 'Камень ваятеля', w: 1, l: 10, g: 'work', as: 'carve', min: 9, flat: 1, d: 'Делает комнату мастерской ваятеля.\nПола нужно: от 9 клеток.\nЗдесь делают скульптуры.' },
    amber: { n: 'Янтарный стол', w: 1, l: 12, g: 'work', as: 'amber', min: 6, flat: 1, d: 'Делает комнату янтарной.\nПола нужно: от 6 клеток.\nЗдесь делают украшения.' },
    stall: { n: 'Прилавок', w: 2, l: 10, g: 'work', as: 'stall', min: 9, flat: 1, d: 'Делает комнату торговым навесом.\nПола нужно: от 9 клеток, проходов не меньше трёх.\nГости стоят здесь в 1,5 раза дольше.\nЦены: на 10% лучше.', hide: () => 1 },
    altar: { n: 'Алтарь', w: 1, l: 20, g: 'temple', as: 'temple', min: 16, flat: 1, lit: 1, cost: t => G.mana >= 30 && (t || (G.mana -= 30, true)), d: 'Делает комнату храмом.\nПола нужно: от 16 клеток.\nЦена: 30 маны.\nЭльфы заходят сюда раз в сезон: настроение от +2 до +5.' },
    lamp: { n: 'Янтарный светильник', w: 1, l: 6, g: 'deco', bt: 1, lit: 1, cost: pay('amber', 1), d: 'Красота комнаты: +1.\nНочью светло.\nЦена: 1 янтарь.' },
    drape: { n: 'Тканый полог', w: 1, l: 8, g: 'deco', bt: 1, pass: 1, cost: pay('fib', 6), d: 'Висит на верхней стене и не занимает пол.\nКрасота комнаты: +1.\nЦена: 6 волокна.' },
    harp: { n: 'Арфа', w: 1, l: 12, g: 'deco', bt: .5, cost: pay('fib', 2), d: 'Струны помнят песню.\nКрасота комнаты: +0,5.\nВ мастерской: работа на 10% быстрее, если рядом никто не поёт.\nЭльфы играют на досуге: настроение +2, пение растёт.\nЦена: 2 волокна.' },
    statue: { n: 'Скульптура', w: 1, l: 1, g: 'none', flat: 1, d: 'Украшает комнату сильнее мебели.', back: 1 }
  });
  IT.statue.back = q => S().stat.push({ q: q.q, v: q.v, t: q.t, bn: q.bn, y: q.y, who: q.who });
  const R = MODS.room.ROLE; for (const k in R) R[k][2] = 'Что внутри'; const none = R.none; delete R.none; Object.assign(R, { temple: ['Храм', 16, 'Что внутри'], none, kitchen: ['Кухня с очагом', 9, 'Ремесло'], loom: ['Ткацкая', 6, 'Ремесло'], carve: ['Ваятель', 9, 'Ремесло'], amber: ['Янтарь', 6, 'Ремесло'], stall: ['Навес', 9, 'Ремесло'] });
  Object.assign(MODS.room.LAY, { kitchen: b => ['hearth', b.fl.length > 14 ? 'tab2' : 'table', 'stool', 'stool', ...b.fl.length > 14 ? ['stool', 'stool'] : [], 'pot'], loom: () => ['loom', 'mush', 'pot'], carve: () => ['carver', 'mush', 'pot'], amber: () => ['amber', 'mush', 'pot'], stall: () => ['stall', 'pot', 'pot'], temple: () => ['altar', 'mush', 'mush', 'pot', 'pot'] });

  const rooms = k => G.blds.filter(b => b.k === 'room' && b.st === 'done' && b.as && b.as[k] && MODS.crown.ok(b)), kinds = () => Object.keys(G.pan).filter(k => k !== 'flesh' && k !== 'dry' && G.pan[k] > 5).length, rich = () => foodMonths() > 1.5 && !G.foes.length;
  const statues = () => S().stat.length + G.blds.reduce((s, b) => s + (b.it ? b.it.filter(q => q.k === 'statue').length : 0), 0), roomy = () => G.blds.filter(b => b.k === 'room' && b.st === 'done').length;
  const jewOf = e => S().jew.find(q => q.e === e.id), wearOf = e => S().wear.find(q => q.e === e.id), nude = () => G.elves.filter(e => !wearOf(e)), bareJ = () => G.elves.filter(e => !jewOf(e) && !MODS.ring.has(e)).sort((a, b) => a.mood - b.mood || a.id - b.id), chief = () => G.head && byId(G.elves, G.head.id);
  /* вещи впрок: их никто не носит, они не изнашиваются. Шесть лежат у Сердца рощи, остальным нужны полки */
  const spare = () => ({ wear: S().wear.filter(q => !q.e), coat: G.coats.filter(q => !q.e), jew: S().jew.filter(q => !q.e), stat: S().stat, tro: (G.tro || []).filter(t => !t.e) }), spareN = () => Object.values(spare()).reduce((a, l) => a + l.length, 0), roomN = () => 6 + MODS.handy.shelfN() * 6 - MODS.handy.t.shelved().length;
  /* enough: сами больше не делают, но заказать можно. cant: нельзя и по заказу */
  const enough = k => DO[k].ask ? 'Делают только по заказу' : DO[k].en ? DO[k].en() : '', cant = k => DO[k].no() || (k !== 'meal' && k !== 'dry' && !DO[k].ask && !DO[k].bulk && enough(k) && spareN() >= roomN() ? 'Нужна полка для вещей: лишнее класть некуда' : '');
  /* часть заказа, помеченная на продажу */
  const forSale = k => { const n = S().sl[k] || 0; if (n) S().sl[k] = n - 1; return n > 0 || MODS.order.save(k); };
  /* лежащее впрок достаётся тем, кому нечего носить */
  function hand() {
    for (const q of spare().wear) { if (q.sale) continue; const e = nude()[0]; if (!e) break; q.e = e.id; }
    for (const q of spare().jew) { if (q.sale || q.rn || q.kp) continue; if (q.k === 'crown') { const c = chief(), o = c && jewOf(c); if (!c || o && (o.k === 'crown' || o.rn) || MODS.ring.has(c)) continue; if (o) o.e = 0; q.e = c.id; G.fame = Math.min(100, G.fame + 5); } else { const e = bareJ()[0]; if (e) q.e = e.id; } }
  }
  const SAVE = 'Янтарь копят на великое кольцо';
  /* дело: какая мастерская, труд в секундах, навык, причина простоя, что получится */
  const DO = {
    mend: { at: 'loom', n: 'Починка', w: 'craft', t: 8, no: () => MODS.wear.mendNo(), d: () => 'Прочность надетой вещи: +50, не больше двух раз.\nЦена: 2 шерсти для плаща, 1 волокно для рубахи.', fin: e => MODS.wear.mend(e) },
    meal: { at: 'kitchen', n: 'Обед', w: 'cook', t: 8, no: () => G.food < 4 ? 'Закрома пусты, варить не из чего' : '', en: () => S().meal >= Math.min(G.elves.length * 10, G.food - 6) ? 'Обедов хватает' : '', d: () => `Порций: ${S().meal | 0}.\nНастроение тому, кто ел: +${kinds() > 2 ? 3 : 2}.\nСытость обеда: ${S().meal >= 1 ? `+${Math.round(S().mq * 100)}%` : 'от +33% до +90%'}.\nЕду расходуют медленнее.`, fin(e) { const s = S(), n = Math.min(30, G.food - s.meal); if (n < 1) return; s.mq = (s.mq * s.meal + food1(e) * n) / (s.meal + n); s.meal += n; s.mk = kinds(); learnSk(e, 'cook', 25); FX.push({ k: 'txt', x: e.x, y: e.y - .8, t: `+${Math.round(n)} порций`, c: '#ffe08a' }); if (!S().m1) { S().m1 = 1; say(`${e.n} ${gv(e, 'сварил', 'сварила')} первый обед.`, 'good', e.x, e.y); } } },
    shirt: { at: 'loom', n: 'Рубаха', w: 'craft', t: 20, can: () => S().fib / SHIRT | 0, no: () => S().fib < SHIRT ? `Нужно волокна: ${SHIRT}, есть ${S().fib}. Крапиву собирают в лесу` : '', en: () => nude().length || MODS.wear.holdLow('shirt') ? '' : 'Рубахи есть у всех', d: () => `Цена: ${SHIRT} волокна.\nНастроение: +1.\nСлужит: 4 года.\nЦвет видно на эльфе.`, fin(e) { const s = S(), z = s.fib >= SHIRT && forSale('shirt'), q = z ? null : nude().sort((a, b) => a.mood - b.mood || a.id - b.id)[0]; if (s.fib < SHIRT) return; s.fib -= SHIRT; const id = G.nid++; s.wear.push(q ? { id, e: q.id, c: q.id % COLOR.length, s: 100, by: e.n } : { id, e: 0, c: id % COLOR.length, s: 100, by: e.n, ...z ? { sale: 1 } : {} }); jot(`${e.n} ${gv(e, 'сшил', 'сшила')} рубаху. ${q ? `Носит: ${q.n}` : 'Она лежит впрок'}.`, e.x, e.y); } },
    cloak: { at: 'loom', n: 'Плащ', w: 'craft', t: 16, can: () => G.wool / MODS.captive.api.COAT | 0, no: () => G.wool >= MODS.captive.api.COAT ? '' : `Нужно шерсти: ${MODS.captive.api.COAT}, есть ${G.wool | 0}`, en: () => MODS.captive.api.bare() > 0 || MODS.wear.holdLow('cloak') ? '' : 'Плащи есть у всех', d: () => `Цена: ${MODS.captive.api.COAT} шерсти.\nНа станке: в 1,5 раза быстрее и на ступень лучше.\nСлужит: от 2 до 6 лет.`, fin(e) { if (G.wool >= MODS.captive.api.COAT) MODS.captive.api.sewn(e, 1); } },
    stone: { at: 'carve', n: 'Скульптура из камня', w: 'art', t: 40, can: () => G.stone_n / 4 | 0, no: () => G.stone_n < 4 ? `Нужно глыб: 4, есть ${G.stone_n | 0}` : '', en: lush, d: () => 'Скульптура стоит в комнате. Образ живой и стоит во дворе.\nЦена: 4 глыбы.\nНастроение мастера: −2 на месяц, он уговаривал мёртвый камень.', fin(e) { if (G.stone_n < 4) return; G.stone_n -= 4; feel(e, 'Уговаривал мёртвый камень', -2, 1); sculpt(e); } },
    log: { at: 'carve', n: 'Скульптура из ветви', w: 'art', t: 34, can: () => S().logs, en: lush, no: () => S().logs < 1 ? 'Нет упавших ветвей. Они остаются от деревьев, погибших в набеге' : '', d: () => `Скульптура стоит в комнате. Образ живой и стоит во дворе.\nЦена: 1 упавшая ветвь, есть ${S().logs}.`, fin(e) { if (S().logs < 1) return; S().logs--; sculpt(e); } },
    ring: { at: 'amber', n: 'Янтарное кольцо', w: 'craft', t: 24, can: () => S().amber, no: () => S().amber < 1 ? 'Нет янтаря' : '', en: () => !bareJ().length ? 'Украшения есть у всех' : MODS.ring.saving() ? SAVE : '', d: () => 'Цена: 1 янтарь.\nНастроение: +2, пока носит.', fin(e) { if (S().amber < 1) return; const z = forSale('ring'), q = z ? null : bareJ()[0]; S().amber--; S().jew.push({ id: G.nid++, e: q ? q.id : 0, k: 'ring', by: e.n, ...z ? { sale: 1 } : {} }); jot(`${e.n} ${gv(e, 'сделал', 'сделала')} кольцо. ${q ? `Носит: ${q.n}` : 'Оно лежит впрок'}.`, e.x, e.y); } },
    crown: { at: 'amber', n: 'Венец главы', w: 'craft', t: 40, can: () => Math.min(S().amber / 3 | 0, [1, 3, 4].reduce((a, k) => a + ((G.bar || {})[k] || 0), 0)), en: () => S().jew.some(q => q.k === 'crown') ? 'Венец уже есть' : !chief() ? 'В роще нет главы' : MODS.ring.saving() ? SAVE : !((G.bar || {})[1] > 0) && bar1() ? 'Остались небесные и поднятые песней слитки. Венец из них только по заказу' : '', no: () => S().amber < 3 ? `Нужно янтаря: 3, есть ${S().amber}` : !bar1() ? 'Нужен 1 слиток' : '', d: () => 'Цена: 3 янтаря и 1 слиток.\nНастроение главы: +4.\nСлава: +5.', fin(e) { const b = bar1(); if (!b || S().amber < 3) return; S().amber -= 3; G.bar[b]--; const q = { id: G.nid++, e: 0, k: 'crown', by: e.n, ...forSale('crown') ? { sale: 1 } : {} }; S().jew.push(q); hand(); say(`${e.n} ${gv(e, 'сделал', 'сделала')} венец главы. ${q.e ? 'Слава +5' : 'Он лежит впрок'}.`, 'good', e.x, e.y); } }
  };
  /* насколько обед сытнее сырой еды: зависит от умения повара */
  const AMB = n => `Янтарь: +${n}. Его дают вековые и раненые деревья.`;
  const food1 = e => .3 + .03 * Math.min(20, Math.floor(e.sk.cook)) + (S().dish || 0);
  function lush() { return statues() >= roomy() * 2 ? 'Комнаты уже украшены: две скульптуры на комнату' : ''; }
  const bar1 = () => [1, 3, 4].find(k => (G.bar || {})[k] > 0);
  const SUBJ = [['Тот, кто пел первым', 'Молчание после песни', 'Хозяйка рощи'], ['Олень на рассвете', 'Белый олень', 'Гость из чащи'], ['Сова, которая всё видела', 'Ночной сторож', 'Мудрость не спит'], ['Дерево до топоров', 'Первая крона', 'Корни помнят']];
  function sculpt(e) {
    const s = Math.floor(e.sk.art) + 1 + ri(10) - 5, q = s <= 3 ? 0 : s <= 8 ? 1 : s <= 13 ? 2 : 3, had = new Set(G.blds.flatMap(b => b.it || []).map(z => z.who).concat(S().stat.map(z => z.who))), d = G.lost.find(z => z.n && !had.has(z.n)), v = d ? 0 : ri(4), o = { q, v, t: d ? `Скульптура: ${d.n}` : `Скульптура «${pick(SUBJ[v])}»`, bn: e.n, y: year(), who: d ? d.n : '' };
    mild('sculpt', `${e.n} ${gv(e, 'сделал', 'сделала')}: ${o.t.toLowerCase().replace(/«(.)/, (m, c) => '«' + c.toUpperCase()).replace(d ? d.n.toLowerCase() : '\u0000', d ? d.n : '')}. ${q ? `Работа ${['', 'простая', 'ладная', 'дивная'][q]}.` : 'Вышло криво, её разобрали.'}`, q ? 'good' : '', e.x, e.y); learnSk(e, 'art', 100); if (q) { S().stat.push(o); settle1(); } else feel(e, 'Скульптура не удалась', -2, 2);
  }
  /* скульптура встаёт туда, где красоты не хватает сильнее всего; павшие в первую очередь в свой храм */
  function settle1() {
    const full = new Set(); for (const o of S().stat.slice()) { // комнату без места не обходят заново для каждой скульптуры
      const l = G.blds.filter(b => b.k === 'room' && b.st === 'done' && b.bt && b.it.filter(q => q.k === 'statue').length < 2 && !(b.as.food && !b.as.bed)).sort((a, b) => (o.who && ded(b) === 'dead' ? 1 : 0) - (o.who && ded(a) === 'dead' ? 1 : 0) || (b.as.hall || b.as.temple || b.as.bed ? 1 : 0) - (a.as.hall || a.as.temple || a.as.bed ? 1 : 0) || a.bt.v / a.bt.n - b.bt.v / b.bt.n);
      for (const b of l) { if (full.has(b)) continue; const F = new Set(b.fl), nr = i => b.it.some(z => IT[z.k].as && [i, i - N, i + 1, i - 1].some(j => j === z.i || IT[z.k].w > 1 && j === z.i + 1)) ? 1 : 0, c = b.fl.filter(i => !A.cant1(b, 'statue', i)).sort((p, q) => nr(p) - nr(q) || (F.has(p - N) ? 1 : 0) - (F.has(q - N) ? 1 : 0) || p - q)[0]; if (c == null) { full.add(b); continue; } const q = { ...o, id: G.nid++, k: 'statue', i: c, p: 1 }; b.it.push(q); S().stat = S().stat.filter(z => z !== o); A.calc(b); break; }
    }
  }
  const ded = b => { const q = b.it.find(z => z.k === 'altar' && z.p >= 1); return q && b.as && b.as.temple ? q.ded || 'wood' : ''; }, temple = d => rooms('temple').find(b => ded(b) === d);

  /* ---------- Труд ---------- */
  const spotOf = (b, k) => { const q = b.it.find(z => IT[z.k].as === k && z.p >= 1); if (!q) return null; const cs = [q.i, ...IT[q.k].w > 1 ? [q.i + 1] : []], U = new Set(b.it.filter(z => !IT[z.k].pass).flatMap(z => [z.i, ...IT[z.k].w > 1 ? [z.i + 1] : []])), F = new Set(b.fl), i = cs.flatMap(c => [c + N, c - 1, c + 1, c - N]).find(j => F.has(j) && !U.has(j)); return i == null ? { x: X(q.i) + .5, y: Y(q.i) + .9, q } : { x: X(i) + .5, y: Y(i) + .5, q }; };
  const crew = (b, e) => G.elves.some(q => q !== e && q.job && q.job.k === 'shop' && q.job.id === b.id);
  /* сырьё сначала тому, что поставил или обещал игрок: вещи в комнате, стройке из камня, венцу по заказу. Сами берут только то, что останется */
  const WAITS = { fib: { tape: 6, drape: 6, harp: 2 }, wool: { tape: 2 }, amber: { lamp: 1, rune: 2 } }, TAKES = { shirt: ['fib', SHIRT], cloak: ['wool', MODS.captive.api.COAT], ring: ['amber', 1], stone: ['stone', 4] };
  const kept = r => {
    if (r === 'stone') return MODS.captive.api.demand() + G.blds.reduce((s, b) => s + (b.k === 'room' && b.ff === 'stone' && b.fd !== 'stone' && !b.sp1 ? Math.ceil(b.fl.length / 2) : 0), 0);
    let n = 0; for (const b of G.blds) if (b.k === 'room') for (const q of b.it) if (!(q.p > 0) && !q.pd) n += WAITS[r][q.k] || 0;
    return n + (r === 'amber' && (S().ord.crown > 0 || G.tr.ord.some(o => o.pay.some(p => p[0] === 'crown')) && !S().jew.some(q => q.k === 'crown' && !q.e)) ? 3 : 0);
  };
  const held = k => { const t = TAKES[k]; if (!t) return false; const n = kept(t[0]); return n > 0 && ({ fib: S().fib, wool: G.wool, amber: S().amber, stone: G.stone_n }[t[0]] - n < t[1]); };
  /* заказ игрока, который можно выполнить уже сейчас: без сырья он своих вещей не задерживает */
  const asked = () => Object.keys(S().ord).some(k => S().ord[k] > 0 && !cant(k));
  /* спелое гибнет, а сеять пора: сначала сад, потом передышка и своя вещь */
  const field = e => e.pr.garden > 0 && gardenJob(e, new Set(G.elves.filter(q => q !== e && q.job && q.job.i != null).map(q => q.job.i)), 1);
  function jobFor(e, w) { for (const k in DO) { const d = DO[k]; if (S().off[k] || held(k) || (w ? d.w !== w : d.w === 'cook') || d.no() || enough(k)) continue; const b = rooms(d.at).find(b => !crew(b, e) && spotOf(b, d.at)); if (b) return { k: 'shop', id: b.id, d: k }; } return null; }
  /* Полного безделья в роще почти не бывает, и дела «на досуге» не делались годами (замер: за 7 лет ни рубахи, ни кольца, в храм никто не зашёл).
     Поэтому один из трёх лучших мастеров сам берётся за одну вещь: ремесло раз в месяц, искусство раз в два. S().ug: когда снова; бросил начатое, возьмутся через четверть месяца. Ноль в «Важности дел» и «Не делать» запрещают, как и раньше */
  const TURN = { craft: 1, art: 2 }, hands = w => G.elves.filter(e => e.pr[w] > 0 && !refuse(e) && !(e.mal > 30)).sort((a, b) => b.sk[w] - a.sk[w] || a.id - b.id).slice(0, 3), wait1 = w => Math.max(0, ((S().ug || {})[w] || 0) - G.t);
  function turn(e) {
    if (e.food < 60 || e.rest < 35) return null;
    if (asked()) return null; // сначала заказы игрока
    for (const w in TURN) { if (wait1(w) || !hands(w).includes(e)) continue; const net = w === 'craft' && nude().length && S().fib < SHIRT && !S().off.shirt && nJob(e, null, 1), j = net || jobFor(e, w); if (j) { if (field(e)) return null; (S().ug ||= {})[w] = G.t + DAY * .25; if (!net) j.own = 1; return j; } }
    return null;
  }
  const toTemple = e => { if (e.pry > G.t) return null; const l = rooms('temple').filter(b => !(ded(b) === 'blood' && hasT(e, 'pure'))); return l.length ? { k: 'pray', id: l.sort((p, q) => q.bt.l - p.bt.l)[0].id } : null; };
  const toHarp = e => { if (e.hrp > G.t) return null; const b = G.blds.find(b => b.k === 'room' && b.st === 'done' && MODS.crown.ok(b) && b.it.some(q => q.k === 'harp' && q.p >= 1) && !G.elves.some(z => z.job && z.job.k === 'harp' && z.job.id === b.id)); return b ? { k: 'harp', id: b.id, t: 9 } : null; };
  /* передышка раз в полтора месяца, если есть где: храм, арфа или скамья. e.lzr: когда снова */
  const rest1 = e => { if (e.lzr > G.t) return null; const j = toTemple(e) || toHarp(e) || MODS.street.idle(e); if (!j || field(e)) return null; e.lzr = G.t + DAY * 1.5; j.br = 1; return j; };
  const dice = () => { const s = S(); s.r = (Math.imul(s.r ?? (G.seed | 0) + 991, 1664525) + 1013904223) >>> 0; return s.r / 4294967296; };
  function nettle(g) { for (let t = 0; t < 300; t++) { const a = dice() * 7, r = 7 + dice() * 12, x = N / 2 + Math.cos(a) * r | 0, y = N / 2 + Math.sin(a) * r | 0, i = ix(x, y); if (!inb(x, y) || !bare(i) || !pass(x, y) || (G.bog || []).some(b => b.i === i) || (G.wp || []).some(p => p.i === i) || S().nt.some(p => Math.hypot(X(p.i) - x, Y(p.i) - y) < 3)) continue; S().nt.push({ i, g }); return; } }
  /* крапива: по просьбе игрока её собирают и без ткацкой, сами только для станка */
  const nJob = (e, taken, own) => { if (season() === 3) return null; const all = own && S().fib < 30 && rooms('loom').length; let b = null, bd = 1e9; for (const p of S().nt) if (p.g >= 1 && (all || p.want) && !(taken && taken.has(p.i)) && !G.elves.some(q => q !== e && q.job && q.job.i === p.i)) { const d = Math.hypot(X(p.i) - e.x, Y(p.i) - e.y) - (p.want ? 100 : 0); if (d < bd) { bd = d; b = p; } } return b && { k: 'nettle', i: b.i }; };

  /* заказ с вкладки «Ремесло»: лучший свободный мастер берётся сразу и доделывает всё заказанное */
  function deal(k) {
    const d = DO[k]; if (!(S().ord[k] > 0) || G.foes.length || cant(k) || G.elves.some(e => e.job && e.job.k === 'shop' && e.job.d === k || e.ord && e.ord.k === 'shop' && e.ord.d === k)) return null; const sew = k === 'cloak' && !rooms('loom').length, b = !sew && rooms(d.at).find(b => !crew(b, null) && spotOf(b, d.at)); if (!b && !sew || sew && G.elves.some(e => e.job && e.job.k === 'csew' || e.ord && e.ord.k === 'csew')) return null;
    const e = G.elves.filter(e => !deaf(e) && !e.ord && e.food > 15 && e.rest > 15 && !(e.job && ['sleep', 'eat', 'rescue', 'sing', 'lie'].includes(e.job.k))).sort((p, q) => q.sk[d.w] - p.sk[d.w] || p.id - q.id).find(e => !d.who || d.who(e)); if (!e) return null; give(e, sew ? { k: 'csew' } : { k: 'shop', id: b.id, d: k }); return e;
  }
  /* одно дело из заказа готово */
  const less = k => { if (S().ord[k] > 0 && !--S().ord[k]) delete S().ord[k]; };

  /* ---------- Лишнее на продажу: цена в листьях, w чего хотят гости ---------- */
  const CQ = [6, 14, 24, 50], SQ = [0, 14, 30, 65];
  const RT = c => c.rn && MODS.rune ? `, ${low1(MODS.rune.R[c.rn].n)}` : '', RP = c => c.rn && MODS.rune ? MODS.rune.R[c.rn].p : 0, low1 = t => t[0].toLowerCase() + t.slice(1);
  function goods() {
    const p = spare(), l = [], add = (k, n, w, c, a, d) => { if (a.length) l.push({ k, n, w, p: c, max: a.length, a, d }); };
    /* одежда и трофеи дешевеют с износом, ниже 50 прочности одежду не берут */
    const worn = (key, n, w, c, a, min) => { for (const rn of [...new Set(a.map(q => q.rn || ''))].sort()) for (let z = 10; z >= min; z--) { const l = a.filter(q => (q.rn || '') === rn && Math.max(1, Math.min(10, Math.round(q.s / 10))) === z); if (l.length) add(key + (z < 10 ? '_' + z : '') + (rn ? '_' + rn : ''), n + RT(l[0]) + (z < 10 ? `, прочность ${z * 10}` : ''), w, Math.max(1, Math.round(c * z / 10)) + (w === 'tro' ? 0 : RP(l[0])), l); } };
    worn('shirt', 'Рубаха', 'wear', 8, p.wear, 5); for (let q = 3; q >= 0; q--) worn('cloak' + q, `${MODS.captive.api.QN[q]} плащ`, 'wear', CQ[q], p.coat.filter(c => c.q === q), 5);
    for (const k in MODS.wear.TRO) worn('tro' + k, MODS.wear.TRO[k].n, 'tro', MODS.wear.TRO[k].p, p.tro.filter(t => t.k === k), 1);
    add('ring', 'Янтарное кольцо', 'jew', 24, p.jew.filter(q => q.k === 'ring' && !q.rn)); add('crown', 'Венец', 'jew', 110, p.jew.filter(q => q.k === 'crown' && !q.rn));
    for (const q of p.jew) if (q.rn) add('jew' + q.id, (q.k === 'crown' ? 'Венец' : 'Янтарное кольцо') + RT(q), 'jew', (q.k === 'crown' ? 110 : 24) + RP(q), [q]);
    for (let q = 3; q > 0; q--) add('stat' + q, `Скульптура, ${['', 'простая', 'ладная', 'дивная'][q]}`, 'art', SQ[q], p.stat.filter(o => o.q === q)); return l;
  }
  function sell(k, n) { const g = goods().find(z => z.k === k); if (!g) return; const s = S(), out = new Set(g.a.slice(0, n)), cut = l => l.filter(q => !out.has(q)); s.wear = cut(s.wear); s.jew = cut(s.jew); s.stat = cut(s.stat); G.coats = cut(G.coats); G.tro = cut(G.tro); }
  /* куст крапивы: высокие стебли, зубчатые листья парами, у готовой сиреневые кисти */
  const plant = g => xAt(spr('nettle' + g, 48, 56, c => {
    el(c, 24, 50, 17, 5, 'rgba(24,30,40,.3)'); const H = [14, 26, 38][g];
    for (const [x, k, h] of [[13, -5, .72], [35, 5, .72], [18, -2, .9], [30, 3, .88], [24, 0, 1]]) {
      const t = H * h, X1 = x + k; c.strokeStyle = '#143f38'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 50); c.quadraticCurveTo(x, 50 - t / 2, X1, 50 - t); c.stroke();
      const n = [2, 3, 4][g]; for (let z = 0; z < n; z++) { const f = (z + .6) / n, y = 50 - t * f, w = 9.5 - z * 1.3, cx = x + k * f * f; for (const d of [-1, 1]) { c.fillStyle = '#123a35'; c.beginPath(); c.moveTo(cx, y + 2.4); c.lineTo(cx + d * w * .55, y - 3.6); c.lineTo(cx + d * (w + 1.4), y + 2.6); c.lineTo(cx + d * w * .5, y + 4.2); c.fill(); c.fillStyle = z === n - 1 ? '#5fc08a' : '#2f8a68'; c.beginPath(); c.moveTo(cx, y + 1.4); c.lineTo(cx + d * w * .55, y - 2.3); c.lineTo(cx + d * w, y + 1.9); c.lineTo(cx + d * w * .5, y + 2.7); c.fill(); } }
      if (g === 2) for (let z = 0; z < 4; z++) { el(c, X1 + (z % 2 ? 1.5 : -1.5), 51 - t - z * 2.6, 2.9 - z * .4, 2.4, '#6d4a9e'); el(c, X1 + (z % 2 ? 1 : -2), 50.2 - t - z * 2.6, 1.8 - z * .25, 1.4, '#d9b8ff'); }
    }
  }), 8, 24);
  MODS.shop = {
    /* храм Лесу помогает грядкам рядом */
    wood: i => rooms('temple').some(b => ded(b) === 'wood' && Math.hypot(b.cx - (i % N + .5), flatY(b.cy) - ((i / N | 0) + .5)) <= 6) ? 1.1 : 1,
    DO, DED, COLOR, ded, temple, deal, less, enough, cant, goods, sell, spareN, roomN, forSale, t: { hand,  sculpt, settle1, spotOf },
    init(g) { g.sh ??= {}; const s = g.sh; if (s.mq === undefined) s.meal = 0; for (const k of ['meal', 'mk', 'mq', 'cr', 'fib', 'amber', 'logs']) s[k] ??= 0; for (const k of ['am', 'wear', 'jew', 'stat']) s[k] ??= []; s.off ??= {}; s.ord ??= {}; if (!s.nt && g === G) { s.nt = []; for (let i = 0; i < NET; i++) nettle(1); } s.nt ??= []; },
    dead(e) { for (const q of S().jew.slice()) if (q.e === e.id) { if (q.rn) { q.e = 0; continue; } S().jew = S().jew.filter(z => z !== q); if (q.k === 'ring') S().amber++; else S().amber += 3; } },
    fell(i, burnt) { const s = S(); if (!burnt && s.logs < 12) s.logs++; const d = [1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1].some(o => G.tree[i + o] && G.tree[i + o].g >= 1); if (d && s.am.length < 6 && G.foes.length) s.am.push(G.t + 3 * DAY); },
    month(m) {
      const s = S(); while (s.nt.length < Math.max(NET, Math.ceil(G.elves.length / 2))) { const n = s.nt.length; nettle(0); if (s.nt.length === n) break; } for (const q of s.jew) if (q.e && !byId(G.elves, q.e) && !G.gone.some(g => g.e.id === q.e)) q.e = 0; s.meal = Math.floor(s.meal * .85); hand();
      if (m === 6) { const n = Math.min(3, Math.floor(G.tree.filter(t => t && (t.g >= 2 || t.anc)).length / 4)); if (n) { s.amber += n; if (G.hs && G.hs.o.amber) heap('amber', n, AMB, 'good'); else mild('amber', `Вековые деревья отдали янтарь: ${n}. Так бывает каждый год, пока они стоят.`, 'good'); } }
      { const w = temple('wood'); if (w) addMana(2 + .5 * Math.min(3, w.it.filter(q => q.k === 'flowers' && q.p >= 1).length)); } { const m = temple('dead'); if (m) for (const e of G.elves) for (const t of e.tt) if (t.loss) t.u -= DAY / 3 * (m.lv === 2 ? 1.25 : 1); } settle1();
    },
    slow(dt) { const s = S(); if (s.meal > G.food) s.meal = G.food; for (const k in s.ord) if (s.ord[k] > 0) deal(k); for (const p of s.nt) if (p.g < 1 && season() < 3) p.g = Math.min(1, p.g + dt / (DAY * 6)); s.nt = s.nt.filter(p => free(p.i)); if (s.am.length && s.am[0] < G.t) { s.am.shift(); s.amber++; heap('amber', 1, AMB, 'good'); } { const m = temple('moon'); if (m) for (const e of G.elves) if (e.wnd && !e.down) e.wnd.left -= dt / DAY * .15 * (m.lv === 1 ? 1.25 : 1); } },
    mood(e, a) { if (wearOf(e) && wearOf(e).s >= 15) a('Своя рубаха', 1); const j = jewOf(e); if (j) a(j.k === 'crown' ? 'Венец главы' : 'Янтарное кольцо', j.k === 'crown' ? 4 : 2); },
    /* обед с очага сытнее: во столько раз меньше еды уходит. sated: насколько дольше хватит запаса, если есть как в последний месяц */
    hot: n => { const s = S(); return s.meal >= n / (1 + s.mq) && s.mq > 0 ? 1 + s.mq : 1; }, sated: () => { const s = G.sh; return s && s.mq ? 1 + s.mq * (s.cr || 0) : 1; }, kit: () => rooms('kitchen').find(b => spotOf(b, 'kitchen')) || null, cook: e => S().ord.meal > 0 ? null : jobFor(e, 'cook'), food1,
    ate(e, n, k) { const s = S(); s.cr += ((k > 1 ? 1 : 0) - s.cr) * .15; if (!(k > 1)) return; s.meal = Math.max(0, s.meal - n); const v = s.mk > 2 ? 3 : 2; if (!(e.hot > G.t)) { e.hot = G.t + DAY * .9; feel(e, 'Горячий обед', v, 1); } },
    /* где встать обозу: под навесом, если туда есть дорога */
    camp(p) { const t = MODS.tent && MODS.tent.camp(p); if (t) return t; for (const b of rooms('stall')) { if (b.ps.length < 3) continue; const q = spotOf(b, 'stall'), w = q && find(p.x | 0, p.y | 0, q.x | 0, q.y | 0); if (w && w.length && w[w.length - 1] === ix(q.x | 0, q.y | 0)) return { x: q.x, y: q.y }; } return null; },
    stall: () => MODS.tent && MODS.tent.ready() || rooms('stall').some(b => b.ps.length >= 3),
    work(e, w, taken) { if (G.foes.length) return null; if (w === 'cook') return S().meal >= G.elves.length * 3 && G.elves.some(q => q !== e && q.pr.cook > 2 && !refuse(q)) ? null : jobFor(e, 'cook'); if (w === 'craft' || w === 'art') { const j = rich() && jobFor(e, w === 'art' ? 'art' : ''); if (j) return j; } if (w === 'craft' || w === 'garden') return nJob(e, taken, w === 'craft'); return null; },
    /* зовёт choose() в sim.js перед обычной работой: короткая передышка и своя вещь по очереди */
    urge: e => G.foes.length || night() || e.mal > 30 || !rich() ? null : rest1(e) || turn(e),
    idle(e) {
      return toTemple(e) || toHarp(e);
    },
    command(e, t) { const b = t.t === 'bld' && byId(G.blds, t.id); if (!b || !b.as || b.st !== 'done') return null; if (b.as.temple) { give(e, { k: 'pray', id: b.id }); return 'ok'; } const k = Object.keys(DO).find(k => b.as[DO[k].at] && !DO[k].no() && !enough(k)); if (k) { give(e, { k: 'shop', id: b.id }); return 'ok'; } { const k = Object.keys(DO).find(k => b.as[DO[k].at] && !cant(k)); if (k) { S().ord[k] = Math.max(1, S().ord[k] || 0); give(e, { k: 'shop', id: b.id, d: k }); return 'ok'; } } const w = Object.keys(DO).find(k => b.as[DO[k].at]); return w ? cant(w) : null; },
    obey(e, o) { if (o.k === 'nettle') { const j = nJob(e); if (!j) e.ord = null; return j; } const b = (o.k === 'shop' || o.k === 'pray') && byId(G.blds, o.id); if (!b || !b.as) return null; if (o.k === 'pray') { e.ord = null; return { k: 'pray', id: b.id }; } if (o.d) { if (S().ord[o.d] > 0 && !cant(o.d) && b.as[DO[o.d].at] && !crew(b, e)) return { k: 'shop', id: b.id, d: o.d }; e.ord = null; return null; } const k = Object.keys(DO).find(k => b.as[DO[k].at] && !DO[k].no() && !enough(k)); return k ? { k: 'shop', id: b.id, d: k } : null; },
    run(e, j, dt, a) {
      if (j.k === 'nettle') { const p = S().nt.find(q => q.i === j.i); if (!p || p.g < 1) { a.fin(); return true; } if (go(e, X(j.i) + .5, Y(j.i) + .7, dt, .6)) { e.mv = 0; if (a.act('garden', 4)) { p.g = 0; p.want = 0; S().fib += 2; FX.push({ k: 'txt', x: e.x, y: e.y - .7, t: '+2 волокна', c: '#bfe39a' }); a.fin(); } } else if ((j.T = (j.T || 0) + dt) > 60) { p.g = .5; p.want = 0; a.fin(); } return true; }
      if (j.k !== 'shop' && j.k !== 'pray' && j.k !== 'harp') return false; const b = byId(G.blds, j.id); j.T = (j.T || 0) + dt; if (!b || b.st !== 'done' || j.T > 150 || G.foes.length) { a.fin(); return true; }
      if (j.k === 'shop') { const d = DO[j.d], p = d && b.as[d.at] && spotOf(b, d.at); if (!p || (S().ord[j.d] > 0 ? cant(j.d) : d.no() || enough(j.d))) { a.fin(); return true; } if (!go(e, p.x, p.y, dt, .35)) return true; e.mv = 0; e.fl = X(p.q.i) + .5 < e.x ? 1 : 0; j.on = 1; { const r = MODS.handy.raw(b); if (r) j.p = (j.p || 0) + dt * r * spd(e, d.w); } if (b.lv) j.p = (j.p || 0) + dt * (b.lv === 1 ? .05 : MODS.crown.lit(b) ? 0 : -.2) * spd(e, d.w); if (a.act(d.w, d.t)) { d.fin(e); if (j.own) (S().ug ||= {})[d.w] = G.t + DAY * TURN[d.w]; less(j.d); if (!S().ord[j.d]) { if (e.ord && e.ord.d === j.d) e.ord = null; } a.fin(); } return true; }
      const q = b.it.find(z => z.k === (j.k === 'pray' ? 'altar' : 'harp') && z.p >= 1); if (!q) { a.fin(); return true; } { const p = b.lv && !pass(X(q.i), Y(q.i) + 1) ? ctr(b) : { x: X(q.i) + .5, y: Y(q.i) + 1.4 }; if (!go(e, p.x, p.y, dt, .5) && (j.T < 25 || b.lv)) return true; } e.mv = 0; j.t = (j.t ?? 6) - dt; e.singing = 1;
      if (j.t < 0) { if (j.k === 'pray') { e.pry = G.t + DAY * 3; feel(e, `Храм: ${DED[ded(b) || 'wood'].n.toLowerCase()}`, [2, 2, 3, 5][b.bt.l], 3); } else { e.hrp = G.t + DAY * 2; learnSk(e, 'sing', 20); feel(e, 'Игра на арфе', 2, 1); } a.fin(); } return true;
    },
    jobn: { shop: 'работает в мастерской', pray: 'в храме', harp: 'играет на арфе', nettle: 'собирает крапиву' },
    jobName: j => j.k === 'shop' && DO[j.d] ? DO[j.d].n.toLowerCase() : '',
    drawL(c, V) {
      for (const p of S().nt) {
        const x = X(p.i), y = Y(p.i); if (x < V.x0 - 1 || x > V.x1 + 1 || y < V.y0 - 1 || y > V.y1 + 1) continue; const on = V.sel && V.sel.t === 'nettle';
        V.L.push([y + .8, () => { if (on || p.want) { const me = on && V.sel.i === p.i; c.strokeStyle = me ? '#fff6e0' : '#ffe08a'; c.lineWidth = me ? 3 : 2; c.beginPath(); c.ellipse(x * T + 16, y * T + 27, me ? 21 : 17, me ? 9 : 6, 0, 0, 7); c.stroke(); } const s = plant(p.g >= 1 ? 2 : p.g > .45 ? 1 : 0); c.drawImage(s, x * T - s.px, y * T - s.py, s.w, s.h); }]);
      }
    },
    drawElf(c, e, fr, ax, ay) { const w = wearOf(e), j = jewOf(e); if (!w && !j) return; c.save(); c.translate(15 - ax, 37 - ay); if (w) { c.fillStyle = COLOR[w.c]; c.beginPath(); c.roundRect(-5.5, -12.5, 11, 3, 1.4); c.fill(); c.beginPath(); c.roundRect(1.5, -11, 2.6, 6.5, 1.2); c.fill(); } if (j) { c.fillStyle = '#ffc24a'; if (j.k === 'crown') { c.beginPath(); c.moveTo(-6, -33); c.lineTo(-6, -38); c.lineTo(-3, -35.5); c.lineTo(0, -39.5); c.lineTo(3, -35.5); c.lineTo(6, -38); c.lineTo(6, -33); c.closePath(); c.fill(); } else { c.beginPath(); c.arc(0, -17.5, 1.9, 0, 7); c.fill(); } } c.restore(); },
    drawOver(c, V) { for (const e of G.elves) if (e.job && e.job.k === 'shop' && e.job.on) { const d = DO[e.job.d]; if (!d || e.x < V.x0 || e.x > V.x1 || e.y < V.y0 || e.y > V.y1) continue; for (let i = 0; i < 3; i++) { const p = (V.time * .5 + i / 3) % 1; c.globalAlpha = (1 - p) * .7; c.fillStyle = { kitchen: '#f4eee6', loom: '#e6b8ff', carve: '#d8d2e6', amber: '#ffcf5c', rune: '#9fe8ff' }[d.at] || '#fff'; c.beginPath(); c.arc(e.x * T + Math.sin(p * 6 + i * 2) * 6, e.y * T - 34 - p * 22, 2 + p * 4, 0, 7); c.fill(); } c.globalAlpha = 1; } }
  };

  /* ---------- Карточка комнаты ---------- */
  const B = (a, v, t, k) => `<button ${k ? `class="${k}" ` : ''}data-m="shop" data-a="${a}" data-v="${v}">${t}</button>`;
  /* повар: назначить можно любого, умение растёт от работы */
  let allC = 0; const cooks = () => {
    const l = G.elves.slice().sort((a, b) => (b.pr.cook > 2) - (a.pr.cook > 2) || b.sk.cook - a.sk.cook || a.id - b.id), on = l.filter(e => e.pr.cook > 2), of = l.filter(e => !on.includes(e)), row = e => `<button class="rel${e.pr.cook > 2 ? ' sel' : ''}" data-m="shop" data-a="cook" data-v="${e.id}"><span>${e.n}<small>Сытость обеда: +${Math.round(food1(e) * 100)}%</small></span><b>кухня ${e.sk.cook | 0}, ${e.pr.cook > 2 ? 'снять' : 'назначить'}</b></button>`;
    return `<div class="card flat"><h3>Повар${on.length ? '' : ' не назначен'}</h3><small>${on.length ? 'Повар сначала готовит, потом делает обычную работу.' : 'Без повара готовят, только когда нет других дел.'}\nУмение медленно растёт от готовки.</small>${on.map(row).join('')}${(allC || !on.length ? of.slice(0, allC ? 99 : 3) : []).map(row).join('')}${of.length > (on.length ? 0 : 3) || allC ? `<div class="row">${B('cooks', '', allC ? 'Свернуть' : on.length ? 'Назначить другого' : 'Показать всех')}</div>` : ''}</div>`;
  };
  MODS.room.more1 = b => {
    let h = ''; const s = S(); for (const k in DO) { const d = DO[k]; if (!b.as || !b.as[d.at] || d.hide && d.hide() || d.hid && d.hid()) continue; const no = d.no() || (enough(k) && enough(k) + (d.ask ? '. Меню «Ремесло»' : '. Впрок закажите в меню «Ремесло»')), e = G.elves.find(q => q.job && q.job.k === 'shop' && q.job.id === b.id && q.job.d === k); h += `<div class="card flat"><h3>${d.n}</h3><small>${d.d()}\n${s.off[k] ? e ? 'Доделают начатое. Новых не будет: вы запретили.' : 'Не делают: вы запретили.' : e ? `Делает: ${e.n}, ${Math.min(99, (e.job.p || 0) / d.t * 100) | 0}%.` : no ? no + '.' : d.w !== 'cook' && foodMonths() <= 1.5 ? 'Ждёт: еды меньше чем на 1,5 месяца. По заказу сделают и сейчас.' : d.w && !G.elves.some(q => q.pr[d.w] > 0) ? `Некому: у всех «${WORK[d.w]}» на нуле.` : held(k) ? 'Ждёт: сырьё нужно для стройки, вещи в комнате или венца по заказу.' : asked() ? 'Ждёт: сначала выполнят ваши заказы.' : TURN[d.w] && hands(d.w)[0] ? `Сами возьмутся ${wait1(d.w) ? `через ${daysOf(wait1(d.w))}` : 'скоро'}. Лучший мастер: ${hands(d.w)[0].n}.` : 'Можно делать, ждёт свободных рук.'}</small>${d.ask ? '' : `<div class="row">${B('off', k, s.off[k] ? 'Разрешить' : 'Не делать')}</div>`}</div>`; }
    if (b.as && b.as.kitchen) h = cooks() + h; if (b.as && b.as.loom) h += MODS.cloth.ui.hue();
    if (b.as && (b.as.loom || b.as.amber || b.as.carve)) h += `<p>${b.as.loom ? `Волокно: ${s.fib}. Шерсть: ${G.wool | 0}.` : b.as.amber ? `Янтарь: ${s.amber}. Его дают вековые деревья в 6-м месяце и деревья рядом с погибшими в набеге.` : `Глыбы: ${G.stone_n | 0}. Упавшие ветви: ${s.logs}.`}</p>`;
    if (b.as && b.as.stall) h += `<p>${b.ps.length < 3 ? 'Гостям не пройти: нужно не меньше трёх дверей.' : 'Гости встают здесь.\nСтоят: в 1,5 раза дольше.\nЦены: на 10% лучше.'}</p>`;
    if (b.as && b.as.temple) { const k = ded(b), al = b.it.find(q => q.k === 'altar'), lock = al.dt > G.t; h += `<div class="card flat"><h3>Храм посвящён ${DED[k].n}</h3><small>${DED[k].d}\nКто зашёл: настроение +${[2, 2, 3, 5][b.bt.l]} на 3 месяца.</small>${lock ? `<small>Сменить можно через ${daysOf(al.dt - G.t)}.</small>` : `<div class="row wrap">${Object.keys(DED).filter(q => q !== k && (!DED[q].need || DED[q].need())).map(q => B('ded', q, 'Посвятить ' + DED[q].n)).join('')}</div>`}</div>`; h += MODS.ask.riteHtml(b); if (k === 'dead' && G.lost.length) h += `<p>Имена на стенах: ${G.lost.slice(-12).map(q => q.n).join(', ')}.</p>`; }
    const o = S().stat.length; if (o) h += `<p>Скульптур без места: ${o}. Они встанут, когда в комнатах найдётся клетка.</p>`; return h;
  };
  const ripe = () => S().nt.filter(p => p.g >= 1);
  const pickAll = () => { for (const p of ripe()) p.want = 1; const e = G.elves.filter(e => !deaf(e) && !e.ord && !(e.job && ['sleep', 'eat', 'rescue', 'sing', 'lie'].includes(e.job.k))).sort((a, b) => b.sk.garden - a.sk.garden || a.id - b.id)[0]; if (e) give(e, { k: 'nettle' }); return e; };
  MODS.shop.ui = {
    /* крапива: та же карточка, что у дикой еды. Стоит в «Саде» и в «Ремесле» */
    net() {
      const l = S().nt, r = ripe(), w = r.filter(p => p.want).length, cold = season() === 3;
      return `<div class="card flat"><h3>Крапива в лесу</h3><small>Кустов: ${l.length}. Готово: ${r.length}.\nВолокно: +${r.length * 2}, сейчас есть ${S().fib}.\n${cold ? 'Зимой крапиву не собирают.' : r.length ? 'Из волокна шьют рубахи и пологи.' : 'Всё собрано. Новая вырастет сама.'}</small>${l.length ? `<div class="row">${!r.length || cold ? '' : w < r.length ? B('nall', 1, 'Собрать всё', 'go') : B('nall', 0, 'Не собирать')}${B('nshow', 0, 'Показать')}</div>` : ''}</div>`;
    },
    hit(p) {
      if (p.x < 0 || p.y < 0 || p.x >= N || p.y >= N || [...G.elves, ...G.foes, ...G.animals].some(u => Math.hypot(u.x - p.x, u.y - .5 - p.y) < .6)) return null; const at = y => S().nt.find(q => q.i === ix(p.x | 0, y | 0)), q = at(p.y) || p.y % 1 > .45 && p.y + 1 < N && DV[ix(p.x | 0, p.y | 0)] !== 3 && at(p.y + 1); return q ? { t: 'nettle', i: q.i } : null;
    },
    sel(s) {
      if (s.t !== 'nettle') return null; const p = S().nt.find(q => q.i === s.i); if (!p) return null; const on = G.elves.find(e => e.job && e.job.k === 'nettle' && e.job.i === p.i), cold = season() === 3;
      return ['Куст крапивы', `<p>${p.g >= 1 ? cold ? 'Готова. Зимой её не собирают.' : 'Готова, можно собирать.' : cold ? 'Зимой не растёт.' : `Вырастет через ${daysOf((1 - p.g) * 6 * DAY)}.`}\nВолокно за сбор: +2.\nИз волокна: рубахи, пологи, арфы.\nНовая: через 6 месяцев.</p>${p.g < 1 || cold ? '' : on ? `<p>${on.n} уже собирает.</p>` : `<div class="row">${B('ngo', p.i, 'Собрать сейчас', 'go')}${ripe().length > 1 ? B('nall', 1, 'Собрать всё') : ''}</div>`}`];
    },
    see(i, C) { C.setLv(0); C.sel = { t: 'nettle', i }; C.open('sel'); C.lookAt(X(i) + .5, Y(i) + .5); },
    act(a, v, C) {
      if (a === 'cooks') { allC = allC ? 0 : 1; return; }
      if (a === 'cook') { const e = byId(G.elves, +v); if (!e) return; const on = e.pr.cook > 2; e.pr.cook = on ? 1 : 3; allC = 0; if (!on && !e.ord && e.job && !['sleep', 'eat', 'fight', 'rescue', 'flee', 'sing'].includes(e.job.k)) e.job = null; C.toast(on ? `${e.n} больше не повар` : `${e.n} теперь ${gv(e, 'повар', 'повариха')}`, 'good'); return; }
      if (a === 'nshow') { const p = S().nt.slice().sort((a, b) => (b.g >= 1) - (a.g >= 1) || Math.hypot(X(a.i) - N / 2, Y(a.i) - N / 2) - Math.hypot(X(b.i) - N / 2, Y(b.i) - N / 2))[0]; if (p) MODS.shop.ui.see(p.i, C); return; }
      if (a === 'nall') { if (!+v) { for (const p of S().nt) p.want = 0; for (const e of G.elves) if (e.ord && e.ord.k === 'nettle') freeOrd(e); return; } const e = pickAll(); C.toast(e ? `${e.n} ${gv(e, 'пошёл', 'пошла')} за крапивой` : 'Соберут, когда освободятся', 'good'); return; }
      if (a === 'ngo') { const p = S().nt.find(q => q.i === +v); if (!p) return; p.want = 1; const e = G.elves.filter(e => !deaf(e) && !e.ord).sort((a, b) => Math.hypot(a.x - X(p.i), a.y - Y(p.i)) - Math.hypot(b.x - X(p.i), b.y - Y(p.i)))[0]; if (!e) return 'Все заняты вашими приказами'; give(e, { k: 'nettle' }); C.toast(`${e.n} ${gv(e, 'пошёл', 'пошла')} за крапивой`, 'good'); return; } if (a === 'off') { S().off[v] = S().off[v] ? 0 : 1; return; } const s = C.sel, b = s && s.t === 'bld' && byId(G.blds, s.id); if (a === 'ded' && b && b.it) { const q = b.it.find(z => z.k === 'altar'); if (q && !(q.dt > G.t)) C.sure('Посвятить храм ' + DED[v].n, DED[v].d + '\nСменить можно будет через 5 лет.', 'Посвятить', () => { if (b.it.includes(q) && !(q.dt > G.t)) { q.ded = v; q.dt = G.t + YEAR * 5; A.calc(b); } }); } },
    elf(e) { const w = wearOf(e), j = jewOf(e); return (w ? `<div class="th"><span>Рубаха<small>Прочность: ${Math.max(1, Math.round(w.s))}. Мастер: ${w.by}.</small></span><b class="pl">настроение +1</b></div>` : '') + (j ? `<div class="th"><span>${j.k === 'crown' ? 'Венец главы' : 'Янтарное кольцо'}. Мастер: ${j.by}${MODS.rune.line('j', j)}</span><b class="pl">настроение +${j.k === 'crown' ? 4 : 2}</b></div>` : ''); }
  };
}
