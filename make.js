/* Песни леса: вкладка «Ремесло». Всё, что можно сделать сейчас, в одном месте.
   Своего состояния у вкладки нет: заказы мастерским лежат в G.sh.ord { дело: сколько }, их раздаёт shop.js.
   Закрытое исследованиями не показываем. Открытое, но невозможное сейчас стоит ниже, бледным, с причиной. */
{
  const S = () => G.sh, IT = MODS.room.IT, R = MODS.room.kit, low = t => t[0].toLowerCase() + t.slice(1), up = t => t[0].toUpperCase() + t.slice(1);
  const TABS = [['room', 'Мебель'], ['wear', 'Одежда'], ['arms', 'Оружие'], ['stat', 'Скульптуры'], ['jew', 'Украшения'], ['rune', 'Руны'], ['food', 'Кухня и вино'], ['vine', 'Лианы']]; let tab = 'room'; const qty = {}, Q = k => qty[k] || 1;
  const SHOP = { kitchen: ['hearth', 'Очаг', 'Нужен общий очаг'], loom: ['loom', 'Ткацкая', 'Нужна ткацкая'], carve: ['carver', 'Мастерская ваятеля', 'Нужна мастерская ваятеля'], amber: ['amber', 'Янтарная', 'Нужна янтарная'], vines: ['vframe', 'Мастерская лиан', 'Нужна мастерская лиан'] };
  const rooms = () => G.blds.filter(b => b.k === 'room'), ready = at => rooms().some(b => b.st === 'done' && b.as && b.as[at] && MODS.crown.ok(b)), soon = at => rooms().find(b => b.it.some(q => q.k === SHOP[at][0]));
  const best = (w, f) => G.elves.filter(e => !deaf(e) && (!f || f(e))).sort((a, b) => b.sk[w] - a.sk[w] || a.id - b.id)[0], SKN = { craft: 'ремесло', art: 'искусство', garden: 'сад', sing: 'пение', cook: 'кухня', study: 'учёба' };
  const who = (w, f) => { const e = best(w, f); return e ? `Лучший мастер: ${e.n}, ${SKN[w]} ${e.sk[w] | 0}.` : ''; };
  const btn = (a, v, t, k, d) => `<button ${k ? `class="${k}" ` : ''}${d ? 'disabled ' : ''}data-m="make" data-a="${a}" data-v="${v}">${t}</button>`;
  /* карточка вещи: z.no причина, почему сейчас нельзя. Такая карточка короткая: польза z.u, причина и одна кнопка */
  const src = t => (MODS.handySrc.of(t) || ''); let why = '';
  const card = z => {
    if (!z.no) return { no: false, h: `<div class="card mk"><img src="${z.i}" alt=""><h3>${z.n}</h3><small>${z.d}${z.st ? '\n' + z.st : ''}</small>${MODS.order.ui.mark(z.mk)}<span class="m">${z.m || ''}</span><div class="row">${z.b || ''}</div></div>` };
    const k = z.b ? '' : src(z.no), on = k && why === z.n; return { no: true, h: `<div class="card mk pale"><img src="${z.i}" alt=""><h3>${z.n}</h3><small>${z.u}</small><span class="lock">${z.no.split('. ')[0]}.</span>${MODS.order.ui.mark(z.mk)}${on ? MODS.handySrc.html(k) : ''}<div class="row">${z.b || (k ? btn('why', z.n, on ? 'Свернуть' : 'Где взять') : '')}${z.x || ''}</div></div>` };
  };
  const list = l => { const a = l.filter(z => !z.no), b = l.filter(z => z.no); return a.map(z => z.h).join('') + (b.length ? `<h3 class="rh">Пока не сделать</h3>${b.map(z => z.h).join('')}` : ''); };

  /* дело мастерской из shop.js */
  const worn = (l, one) => { const n = l.filter(q => !q.e).length; return `${one ? `У главы: ${l.length - n ? 'есть' : 'нет'}` : `Носят: ${l.length - n} из ${G.elves.length}`}. Впрок: ${n}.`; };
  const SALE = ['shirt', 'cloak', 'ring'], HOLD = ['shirt', 'cloak'], held = k => HOLD.includes(k) && has1(k) ? `<div class="hold"><small>Держать в запасе:</small><div class="row">${[0, 1, 2, 3, 5].map(n => btn('hold', k + ':' + n, n, (S().hold[k] || 0) === n ? 'sel' : '')).join('')}</div></div>` : '', has1 = k => ready(SHOP[MODS.shop.DO[k].at][0] === 'loom' ? 'loom' : MODS.shop.DO[k].at);
  /* сколько штук заказать */
  const step = (k, max) => `<span class="qty">${btn('less', k, '−', '', Q(k) < 2)}<b>${Q(k)}</b>${btn('more', k, '+', '', Q(k) >= max)}</span>`;
  const HAVE = { vine: () => '', mend: () => '', meal: () => `Есть порций: ${S().meal | 0}.`, dry: () => `Есть припаса: ${G.pan.dry | 0}.`, shirt: () => worn(S().wear), cloak: () => worn(G.coats), ring: () => worn(S().jew.filter(q => q.k === 'ring')), crown: () => worn(S().jew.filter(q => q.k === 'crown'), 1), stone: () => '', log: () => '' };
  const USE = { vine: 'Из неё растут живые механизмы.', mend: 'Прочность надетой вещи: +50.', dry: 'Еда на голодный год. Порча: 1% в месяц.', meal: 'Сытость: от +33% до +90%. Настроение: +2 или +3.', shirt: 'Настроение: +1.', cloak: 'Настроение зимой: от +2 до +5.', ring: 'Настроение: +2, пока носит.', crown: 'Настроение главы: +4. Слава: +5.', stone: 'Красота комнаты: до +4.', log: 'Красота комнаты: до +4.' };
  const have = k => HAVE[k] ? HAVE[k]() : '', maxQ = k => MODS.shop.DO[k].max ? MODS.shop.DO[k].max() : 20;
  const now = k => G.elves.find(e => e.job && e.job.k === 'shop' && e.job.d === k);
  function shopCard(k) {
    const d = MODS.shop.DO[k], at = d.at, r = SHOP[at], ok = ready(at), n = S().ord[k] || 0, e = now(k), bare = k === 'cloak' && !ok, sew = bare && G.elves.find(q => q.job && q.job.k === 'csew'), wait = !ok && soon(at), no = (ok || bare ? '' : wait ? `${r[1]}: ${wait.nd ? 'нет двери' : wait.st !== 'done' ? 'стены ещё растут' : `${low(IT[r[0]].n)} готов на ${(wait.it.find(q => q.k === r[0]).p * 100) | 0}%`}` : r[2]) || MODS.shop.cant(k), en = MODS.shop.enough(k);
    const st = e ? `Делает: ${e.n}, ${Math.min(99, (e.job.p || 0) / d.t * 100) | 0}%.` : sew ? `Шьёт: ${sew.n}.` : '', x = n ? btn('un', k, `Заказано: ${n}, отменить`) : '', b = no ? wait && !bare ? btn('see', wait.id, wait.nd ? 'Поставить дверь' : 'Показать комнату', 'go') : !ok && !wait && !bare ? `<button data-m="room" data-a="draw" data-v="${at}">Нарисовать: ${low(r[1])}</button>` : '' : (k === 'mend' || maxQ(k) < 2 ? '' : step(k, Math.min(9, maxQ(k)))) + btn('do', k, k === 'mend' ? 'Починить' : 'Сделать', 'go') + (SALE.includes(k) ? btn('do', k + ':sale', 'На продажу') : '') + x + (ok && !n && k !== 'dry' && !d.ask ? `<button data-m="shop" data-a="off" data-v="${k}">${S().off[k] ? 'Разрешить делать самим' : 'Не делать самим'}</button>` : '');
    return card({ mk: k, i: R.icon(at === 'carve' ? 'statue' : r[0]), n: d.n, d: `${d.d()}${have(k) && !d.d().includes('Порций') ? '\n' + have(k) : ''}\nГде: ${bare ? 'у Сердца рощи, в ткацкой быстрее' : low(r[1])}.${d.can ? `\nСырья хватит на: ${d.can()}.` : ''}`, st: st || (no ? '' : k === 'meal' ? (c => c.length ? `Повар: ${c.map(e => e.n).join(', ')}.` : 'Повара нет: назначьте его, коснувшись очага.')(G.elves.filter(e => e.pr.cook > 2)) : who(d.w, d.who)), m: S().off[k] ? 'Сами не делают: вы запретили.' : en ? `${en}.${d.ask ? '' : ' Новые пойдут впрок.'}` : ok ? 'Делают и сами, когда свободны.' : '', no, b: b && !no ? b + held(k) : b, x: no ? x : '', u: USE[k] || d.u });
  }

  /* мебель: выбрать предмет и коснуться клетки в любой комнате */
  const itemNo = k => { const min = R.min(k), l = rooms().filter(b => !R.unfit(b, k)), big = l.some(b => b.fl.length >= min); return !rooms().length ? 'Сначала нарисуйте комнату' : k === 'stall' && !l.length ? 'Нужна комната с тремя дверями' : k === 'myc' && !l.length ? 'Нужна нора' : !l.length ? 'Нет подходящей комнаты' : !big ? `Нужна комната от ${min} ${min % 10 === 1 && min % 100 !== 11 ? 'клетки' : 'клеток'} пола` : ''; };
  function furn() {
    let h = rooms().length ? '<p>Выберите предмет, затем светлую клетку в комнате.</p>' : `<div class="card flat"><h3>Комнат пока нет</h3><small>Сначала нарисуйте комнату. Потом сюда добавится мебель для неё.</small><div class="row"><button class="go" data-m="room" data-a="draw" data-v="home">Рисовать комнату</button></div></div>`; const pale = [];
    for (const g in R.GRP) {
      const o = []; for (const k in IT) { const q = IT[k]; if (q.g !== g || q.hide && q.hide()) continue; const no = itemNo(k), lack = !no && q.cost && !q.cost(1) ? R.lack(k).replace(/\.$/, '') : !no && q.seed && G.seeds < 1 ? 'Нужно семя' : '', n = rooms().reduce((s, b) => s + b.it.filter(z => z.k === k && z.p >= 1).length, 0), w = rooms().reduce((s, b) => s + b.it.filter(z => z.k === k && z.p < 1).length, 0);
        const c = `<button class="card${no || lack ? ' pale' : ''}" ${no ? 'disabled' : ''} data-m="make" data-a="item" data-v="${k}"><img src="${R.icon(k)}" alt=""><h3>${q.n}</h3><small>${no || lack ? q.d.split('\n').filter(t => !/^(Цена|Пола нужно)/.test(t))[0] : q.d}</small><span class="${no || lack ? 'lock' : 'm'}">${no ? no + '.' : lack ? `${lack}. Поставить можно, сделают позже.` : `Труд: ${labour(q.l)}.${n ? ` Уже есть: ${n}.` : ''}${w ? ` Ждут мастера: ${w}.` : ''}`}</span></button>`; (no || lack ? pale : o).push(c); }
      if (o.length) h += `<h3 class="rh">${R.GRP[g]}</h3>${o.join('')}`;
    }
    return h + (pale.length && rooms().length ? `<h3 class="rh">Пока не сделать</h3>${pale.join('')}` : '');
  }

  /* оружие и кора растут на ветвях */
  const TOOL = { flute: 'Кто носит: раз в год дикий зверь подходит к роще сам.', lyre: 'Кто носит: каждую песню можно спеть на один вечер больше.' };
  function arms() {
    const C = MODS.craft.mk, l = Object.keys(C.KIND).filter(C.canK).map(k => { const i = C.tree(k), all = G.gear.filter(g => g.k === k), fr = all.filter(g => !g.e).length, gr = G.brs.filter(j => G.tree[j] && G.tree[j].br && G.tree[j].br.k === k).length;
      return card({ i: C.icon(k, 2), n: C.KIND[k].n, d: `${{ bow: 'Урон: от −10% до +10%.', blade: 'Урон вблизи: от −5% до +15%.', mail: 'Защита: от +15% до +50%.\nПение: −10%.', ...TOOL }[k] || C.KIND[k].d}\n${{ flute: 'Растит только берёза: 1 месяц.', lyre: 'Растит только дуб: 2,5 месяца.' }[k] || `Срок на берёзе: ${{ bow: '1 месяц', blade: '1,5 месяца', mail: '2 месяца' }[k] || '1 месяц'}. На дубе на месяц дольше.`}\nПесни ускоряют рост.\nЕсть: ${all.length}, свободно ${fr}.${gr ? ` Растёт: ${gr}.` : ''}`, st: i < 0 ? '' : who('sing'), m: i < 0 ? '' : `Вырастит ${G.tree[i].s === 'oak' ? 'дуб' : 'берёза'}.`, no: i < 0 ? C.why(k) : '', u: { bow: 'Урон: от −10% до +10%.', blade: 'Урон вблизи: от −5% до +15%.', mail: 'Защита: от +15% до +50%.', ...TOOL }[k], b: i < 0 ? '' : step(k, 9) + btn('grow', k, 'Вырастить', 'go') }); });
    const rp = G.brs.filter(j => G.tree[j] && G.tree[j].br && G.tree[j].br.st === 'ripe' && !G.tree[j].br.hold).length;
    return (rp ? `<div class="card flat"><h3>Созрело: ${rp}</h3><small>Решите, снять сейчас или подождать ради качества.</small><div class="row"><button class="go" data-m="craft" data-a="page" data-pg="1">Посмотреть</button></div></div>` : '') + (G.loot.length || G.tro.length ? MODS.wear.ui.tro() + '<h3 class="rh">Живое оружие</h3>' : '') + list(l) + (G.loot.length || G.tro.length ? '' : MODS.wear.ui.tro()) + `<div class="row"><button data-m="craft" data-a="page" data-pg="1">Все вещи, руда и слитки</button></div>`;
  }
  function stat() {
    const a = G.elves.filter(e => e.bty && e.bty.wip && !e.bty.wip.s), M = MODS.beauty.cost, no = G.mana < M ? `Нужно маны: ${M}, есть ${G.mana | 0}` : !best('art') ? 'Некому взяться' : '', o = S().stat.length;
    return list([shopCard('stone'), shopCard('log'), card({ mk: 'art', i: R.icon('mush'), n: 'Образ', d: `Образ живой и стоит во дворе. Скульптура стоит в комнате.\nКрасота двора: от −2 до +4.\nЦена: ${M} маны.\nВо дворе: ${(G.bty.art || []).length}.`, st: a.length ? a.map(e => `Делает: ${e.n}, ${e.bty.wip.p * 100 | 0}%.`).join('\n') : no ? '' : who('art'), m: 'Мастерская не нужна.', no, u: 'Красота двора: от −2 до +4.', b: no ? '' : btn('art', 0, 'Сделать', 'go') })]) + (o ? `<p>Скульптур без места: ${o}. Они встанут, когда в комнатах найдётся клетка, или уйдут купцам.</p>` : '') + `<div class="row"><button data-m="beauty" data-a="open" data-pg="1">Вся красота двора</button></div>`;
  }
  function wine() {
    if (!has(CROPS.vine.need)) return ''; const n = Math.round(MODS.beauty.test.wineN()), cel = MODS.winery.cap(), vin = MODS.winery.rooms().length, wip = rooms().find(b => b.it.some(q => q.k === 'press')), v = G.crop.filter(c => c && c.k === 'vine').length, no = !cel ? 'Нужна винодельня или Корневой погреб' : !v ? 'Нужна лоза' : '';
    return card({ mk: 'wine', i: R.icon('cask'), n: 'Вино', d: `Виноград созревает на второй год, сбор в 10-м и 11-м месяцах.\nПраздник с вином: настроение ещё от +2 до +5.\nЕсть мер: ${n}. Кустов лозы: ${v}.${MODS.winery.ui.line()}${vin ? '' : '\nВинодельня: вина на 20% больше, и оно лучше.'}`, m: vin ? 'Винодел сам давит виноград и ходит за бочками.' : 'Без винодельни вино получается само при сборе.', no, u: 'Праздник с вином: настроение ещё от +2 до +5.', b: (wip ? btn('see', wip.id, 'Показать винодельню') : `<button class="${v ? 'go' : ''}" data-m="room" data-a="draw" data-v="winery">Нарисовать: винодельня</button>`) + btn('vine', 0, 'Посадить лозу', v ? '' : 'go') });
  }
  const stock = () => { const n = MODS.shop.spareN(), m = MODS.shop.roomN(); return `<div class="card flat"><h3>Вещи впрок: ${n} из ${m}</h3><small>${n ? MODS.shop.goods().map(z => `${z.n}: ${z.max}.`).join('\n') + '\n' : ''}Они не изнашиваются и достаются новым эльфам.\nКупцы покупают их при обмене.\nПолка для вещей: ещё 6 мест.</small></div>`; };
  const VIEWS = { vine: () => list([shopCard('vine')]) + '<div class="row"><button data-m="street" data-a="tab" data-v="2" data-go="build">Поставить механизм</button></div>', rune: () => MODS.rune.view(), room: furn, wear: () => MODS.shop.ui.net() + list([shopCard('shirt'), shopCard('cloak'), shopCard('mend'), ...MODS.cloth.list('loom').map(shopCard)]) + MODS.cloth.ui.hue() + MODS.wear.ui.stock(), arms, stat, jew: () => (MODS.ring.live() ? MODS.ring.view() : '') + list([shopCard('ring'), shopCard('crown'), ...MODS.cloth.list('amber').map(shopCard)]) + MODS.rune.jewels() + (MODS.ring.live() ? '' : MODS.ring.view()) + stock() + '<p>Янтарные светильники и другие украшения комнат ищите в разделе «Мебель».</p>', food: () => list([shopCard('meal'), MODS.study.know('sad2') && shopCard('dry'), wine()].filter(Boolean)) };

  /* что делают прямо сейчас */
  function queue() {
    const l = [], row = (t, b) => `<div class="th"><span>${t}</span><b>${b}</b></div>`, D = MODS.shop.DO;
    for (const e of G.elves) { const j = e.job; if (!j) continue; if (j.k === 'shop' && D[j.d]) l.push(row(`${e.n}: ${low(D[j.d].n)}`, `${Math.min(99, (j.p || 0) / D[j.d].t * 100) | 0}%`)); else if (j.k === 'csew') l.push(row(`${e.n}: плащ`, 'шьёт')); else if (j.k === 'smelt' || j.k === 'weave') l.push(row(e.n, j.k === 'smelt' ? 'плавит руду' : 'вплетает металл')); else if (j.k === 'art' && e.bty && e.bty.wip) l.push(row(`${e.n}: ${e.bty.wip.s ? 'песня' : 'образ'}`, `${e.bty.wip.p * 100 | 0}%`)); else if (j.k === 'room') { const b = byId(G.blds, j.id), q = b && b.it.find(z => z.i === j.i && z.p < 1); if (q && b.st === 'done') l.push(row(`${e.n}: ${low(IT[q.k].n)}`, `${q.p * 100 | 0}%`)); } }
    for (const k in S().ord) if (S().ord[k] > 0 && !now(k) && !(k === 'cloak' && G.elves.some(e => e.job && e.job.k === 'csew'))) l.push(row(`Заказ: ${low(D[k].n)}, ${S().ord[k]}`, D[k].no() ? 'ждёт сырья' : 'ждёт мастера'));
    const w = rooms().reduce((s, b) => s + b.it.filter(q => q.p < 1).length, 0); if (w) l.push(row('Мебель ждёт мастера', w)); for (const i of G.brs) { const t = G.tree[i]; if (t && t.br) l.push(row(`${MODS.craft.mk.KIND[t.br.k].n} на ветви`, { ask: 'просят дерево', grow: 'растёт', ripe: 'созрело', cut: 'снимают' }[t.br.st])); }
    return `<details class="mkq"><summary>Сейчас делают: ${l.length || 'никто'}</summary>${l.length ? l.join('') : '<small>Закажите что-нибудь ниже.</small>'}</details>`;
  }

  MODS.make = { ui: {
    view: () => ['Ремесло', `<div class="row wrap mkt">${TABS.filter(t => (t[0] !== 'rune' || MODS.rune.open1()) && (t[0] !== 'vine' || has(['vine', 1]))).map(t => btn('tab', t[0], t[1], tab === t[0] ? 'sel' : '')).join('')}</div>${G.tr && G.tr.car && G.tr.car.st === 'stay' ? '<div class="row"><button class="go" data-m="trade" data-a="open" data-pg="1">Гости у рощи: обмен и заказ</button></div>' : ''}${queue()}${VIEWS[tab]()}`],
    act(a, v, C) {
      if (a === 'tab') { tab = v; C.top(); return; }
      if (a === 'why') { why = why === v ? '' : v; return; }
      if (a === 'see') { const b = byId(G.blds, +v); if (!b) return; C.lookAt(b.cx, b.cy); if (b.nd) C.startPut({ m: 'mod', mod: 'room', what: 'door', id: b.id, a: null, n: 1 }); else { const s = C.sel = { t: 'bld', id: b.id }; C.open('sel'); C.sel = s; C.repaint(); } return; }
      if (a === 'more' || a === 'less') { qty[v] = Math.max(1, Math.min(9, Q(v) + (a === 'more' ? 1 : -1))); return; }
      if (a === 'item') {
        /* камера сама идёт к ближайшей комнате, где предмет встанет, если такой нет перед глазами */
        const D = s => Math.hypot(s.i % N + .5 - C.cam.x, flatY((s.i / N | 0) + .5) - C.cam.y) + ((s.b.lv | 0) === (C.lv | 0) ? 0 : 1000), l = R.spots(v).slice().sort((p, q) => D(p) - D(q)), s = l[0]; if (!s) return 'Свободного места нет: предмет загородит проход в каждой комнате. Нарисуйте новую или уберите лишнее';
        if (D(s) > 900) C.setLv(s.b.lv | 0); C.startPut({ m: 'mod', mod: 'room', what: 'item', k1: v, id: 0, any: 1, a: null, n: 1, ...(D(s) > 6 ? { at: { x: s.b.cx, y: s.b.cy } } : {}) }); return;
      }
      if (a === 'hold') { const [k, n] = v.split(':'); S().hold[k] = +n; return; }
      if (a === 'do') { const sale = v.endsWith(':sale'); if (sale) v = v.slice(0, -5); const d = MODS.shop.DO[v], no = MODS.shop.cant(v) || (sale && MODS.shop.spareN() >= MODS.shop.roomN() ? 'Нужна полка для вещей: лишнее класть некуда' : ''); if (no) return no; if (sale) S().sl[v] = Math.min(20, (S().sl[v] || 0) + Q(v)); S().ord[v] = Math.min(maxQ(v), (S().ord[v] || 0) + Q(v)); delete qty[v]; const e = MODS.shop.deal(v); C.toast(`Заказано: ${low(d.n)}, ${S().ord[v]}.${e ? ` Мастер: ${e.n}.` : ''}`, 'good'); return; }
      if (a === 'un') { delete S().ord[v]; delete S().sl[v]; for (const e of G.elves) if (e.ord && (e.ord.k === 'shop' && e.ord.d === v || v === 'cloak' && e.ord.k === 'csew')) freeOrd(e); return; }
      if (a === 'grow') { const M = MODS.craft.mk, w = Q(v); let n = 0, r = ''; while (n < w) { const i = M.tree(v); if (i < 0) { r = M.why(); break; } r = M.ask(i, v); if (r) break; n++; } if (!n) return r; delete qty[v]; C.toast(`Попросим деревьев: ${n}${n < w ? ` из ${w}. ${r}` : ''}`, 'good'); return; }
      if (a === 'art') { const e = G.elves.filter(q => !deaf(q) && !(q.bty && q.bty.wip && q.bty.wip.s) && !(q.ord && q.ord.k === 'art')).sort((p, q) => q.sk.art - p.sk.art || p.id - q.id)[0]; return e ? MODS.beauty.ui.act('make', e.id + ':0', C) : 'Некому взяться'; }
      if (a === 'vine') C.startPut({ m: 'plot', crop: 'vine' });
    }
  } };
}
