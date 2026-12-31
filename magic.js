/* Песни леса: цена магии. Песня ничего не даёт даром, она только меняет, кто и когда платит:
   лес (мана), тело певца (истощение), камень (отложенная сила) или чужая жизнь. */
{
const CAP = 20, WARD = 15;
const RUSH = DAY * .12;
const pour = () => G.elves.filter(e => fit(e) && e.mal + 12 <= BODYCAP).sort((a, b) => a.mal - b.mal)[0];
const act = {
  // влить: один эльф отдаёт телом 12 истощения, камень получает 4 маны
  pour() { const s = G.gem; if (s.m >= CAP) return 'Камень полон'; const e = pour(); if (!e) return 'Некому: все слишком истощены'; if (s.t > G.t) return `Камень остывает, ещё ${daysOf(s.t - G.t)}`; payBody([e], 12); s.m = Math.min(CAP, s.m + 4); s.t = G.t + DAY * .15; mild('pour', `${e.n} ${gv(e, 'влил', 'влила')} силу в певчий камень. Мана в камне: +4.`, '', e.x, e.y); },
  open() { const s = G.gem; if (s.m < 1) return 'Камень пуст'; G.mana += s.m; say(`Певчий камень открыт. Мана: +${Math.round(s.m)}.`, 'good', N / 2, N / 2); s.m = 0; FX.push({ k: 'bloom', x: N / 2, y: N / 2, r: 2, soft: 1 }); },
  ward() { G.gem.w = G.gem.w ? 0 : 1; },
  rush(v) {
    const e = byId(G.elves, +v); if (!e) return; const no = refuse(e); if (no) return no; if (e.rushT > G.t) return `Голос отдыхает ещё ${daysOf(e.rushT - G.t)}`; if (e.mal + 6 > BODYCAP) return `${e.n} ${gv(e, 'слишком истощён', 'слишком истощена')}`;
    e.rush = G.t + RUSH; e.rushT = G.t + DAY; e.rest = Math.max(e.rest, 40); payBody([e], 6); say(`${e.n} поёт спешную песню. Скорость работы на ${daysOf(RUSH)}: +300%.`, '', e.x, e.y);
  },
  take(v, C) {
    const i = +v, t = G.tree[i]; if (!t || t.g < 1) return 'Здесь нечего брать';
    C.sure('Взять силу у дерева', 'Дерево сразу засохнет.\nМана: +15.\nСкверна: +1.\nНастроение всех: −6 на 2 месяца.', 'Взять', () => {
      if (G.tree[i] !== t) return; G.tree[i] = null; G.mana = Math.min(Math.max(manaCap(), G.mana), G.mana + 15); G.taint = Math.min(100, G.taint + 1); think('Мы убили дерево ради маны', -6, 2); FX.push({ k: 'fall', x: i % N + .5, y: (i / N | 0) + .5, s: t.s }); say('Дерево засохло. Мана: +15, скверна: +1.', 'bad', i % N, i / N | 0); C.open('');
    });
  }
};
MODS.magic = {
  init(G) { G.gem ??= { m: 0, w: 1, t: 0 }; },
  slow(dt) { const s = G.gem; if (s && s.m < CAP && G.mana >= manaCap() - .01) { s.m = Math.min(CAP, s.m + dt * manaSrc() * MANA_IN * (G.lv.moon > 3 ? 2 : 1) / 4); if (s.m >= CAP) jot('Певчий камень полон: в него ушла лишняя мана.', N / 2, N / 2); } for (const e of G.elves) if (e.rush && G.t > e.rush) { e.rush = 0; e.rest = Math.min(e.rest, 14); jot(`${e.n}: спешная песня кончилась, пора спать.`, e.x, e.y); } },
  spd(e) { return e.rush > G.t ? 4 : 1; }, voice(e) { return e.rush > G.t ? 2 : 1; },
  // оберег: первый смертельный удар камень берёт на себя
  spare(e) { if (e.bd && MODS.war && MODS.war.save(e)) return true; const s = G.gem; if (!s || !s.w || s.m < WARD) return false; s.m -= WARD; e.hp = 25; say(`Певчий камень принял смертельный удар. ${e.n} на ногах, камень: −${WARD} маны.`, 'good', e.x, e.y); FX.push({ k: 'bloom', x: e.x, y: e.y, r: 1.5, soft: 1 }); return true; },
  ui: {
    act: (a, v, C) => act[a](v, C),
    elf(e) { const n = e.rush > G.t ? 'поёт сейчас' : e.rushT > G.t ? 'ещё ' + daysOf(e.rushT - G.t) : e.mal + 6 > BODYCAP ? 'тело не выдержит' : 'истощение +6'; return `<div class="row"><button data-m="magic" data-a="rush" data-v="${e.id}" ${n === 'истощение +6' ? '' : 'disabled'}>Спешная песня<small>${n}</small></button></div><small>Всю работу вложить в один рывок.\nСкорость работы: +300% на ${daysOf(RUSH)}.\nПение: +100%.\nПотом эльф идёт спать.\nСрок до новой: ${daysOf(DAY)}.</small>`; },
    tree(i, t) { return t.g >= 1 && !t.f && !t.mem && !t.o && !t.anc && !t.gd && !occ[i] ? `<div class="row"><button data-m="magic" data-a="take" data-v="${i}">Взять силу: мана +15</button></div>` : ''; },
    bld(b) { return b.k === 'heart' ? stone() : ''; },
    magic() { return `<p>Если маны мало, певцы платят телом.\nИстощение: +3 за каждую недостающую ману.\nПредел истощения: ${BODYCAP}.</p>` + stone(); }
  }
};
function stone() {
  const s = G.gem, e = pour(), c = s.t > G.t; return `<div class="card flat"><h3>Певчий камень: ${Math.round(s.m)} из ${CAP}</h3><small>Камень копит силу про запас.\nКогда мана на пределе: четверть прироста идёт сюда.\nЗапас маны: до ${CAP}.\nЭту ману можно взять сверх предела.</small><div class="row"><button data-m="magic" data-a="pour" ${s.m >= CAP || !e || c ? 'disabled' : ''}>Влить силу<small>${s.m >= CAP ? 'полон' : c ? 'остывает' : e ? `${e.n}: истощение +12, в камне +4` : 'все истощены'}</small></button><button data-m="magic" data-a="open" ${s.m < 1 ? 'disabled' : ''}>Вскрыть<small>мана +${Math.round(s.m)}</small></button></div><div class="row"><button data-m="magic" data-a="ward" class="${s.w ? 'sel' : ''}">Оберег: ${s.w ? 'включён' : 'выключен'}<small>эльф выживет после смертельного удара, камень −${WARD} маны</small></button></div></div>`;
}
}
