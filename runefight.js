/* Песни леса: боевые руны оружия.
   g.rn у лука и клинка: fire, bolt, ice, venom, moon, quiet, fear. Без руны всё как раньше: ни одного лишнего поля и ни одного rnd().
   У врага: bu сколько ещё гореть, bd урон в секунду, bb кто поджёг, lit уже поджёг дерево · po сколько ещё действует яд, pb кто отравил · co мёрзнет, fz корень холода уже был · bl ослеплён · rf испуган.
   Выстрел с земли, со стены и с помоста один: struck() в sim.js. Имена функций здесь не должны совпадать с крючками модулей (hit, struck, slow и другие). */
{
  const R = {
    fire: { n: 'руна огня', d: 'Враг загорается.', l: ['Горение: 14 урона за 5 секунд.', 'Тролль и Пилоход: 28.', 'Урон оружия: +20%.'], weak: 'Дождь, мелкая вода: не горит.\nОпасность: догорая рядом с взрослым деревом, враг поджигает его. С 11-го месяца не поджигает.', mana: 20, amber: 2, work: 30, p: 50 },
    bolt: { n: 'руна молнии', d: 'Разряд бьёт и соседа.', l: ['Второй враг в 3 клетках: 40% урона.', 'Дождь, мелкая вода: бьёт двух соседей, по 30%.', 'Орк, дровосек с секирой, гном, Пилоход: +30% урона, на них железо.'], weak: 'Удар: раз в 2 секунды вместо 1,5.', mana: 20, amber: 2, work: 30, p: 50 },
    ice: { n: 'руна холода', d: 'Враг коченеет.', l: ['Скорость: −35%, удары реже на 40%, 3 секунды.', 'Дождь, мелкая вода, зима: первое попадание держит на месте 2 секунды.', 'Урон оружия: +20%.'], weak: 'Сухим летом действует слабее.', mana: 20, amber: 2, work: 30, p: 50 },
    venom: { n: 'руна тернового яда', d: 'Шипы отравляют.', l: ['Яд: 24 урона за 10 секунд. Второй раз не складывается.', 'Рубит и поджигает: вдвое медленнее, пока отравлен.', 'Урон оружия: +20%.'], weak: 'Не действует: Пилоход, демон, тень.', mana: 30, amber: 3, work: 40, p: 80 },
    moon: { n: 'руна лунного света', d: 'Ночью стрела слепит.', l: ['Урон ослеплённого: −40%, 3 секунды.', 'Демон и тень: +50% урона, ночью.', 'Урон оружия: +20%.'], weak: 'Днём не действует.', mana: 30, amber: 3, work: 40, p: 80 },
    quiet: { n: 'руна тишины', d: 'Стрелу не слышат.', l: ['Соседи раненого врага: не бросаются на стрелка.', 'Против дровосеков. Гоблины и орки идут в бой и без шума.', 'Урон оружия: +20%.'], weak: 'С помоста не нужна: оттуда соседи и так не злятся.', mana: 30, amber: 3, work: 40, p: 80 },
    fear: { n: 'руна страха', d: 'Раненый враг теряет смелость.', l: ['Здоровье врага ниже 20%: убегает.', 'Меньше трофеев и пленных.', 'Урон оружия: +20%.'], weak: 'Не действует: вожди, тролли, Пилоход, чудовища.', mana: 30, amber: 3, work: 40, p: 80 }
  };
  const IRON = ['orc', 'xbow', 'gnome', 'saw'], UP = .1, MAX = 6, NEAR = 2.3, D4 = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const has1 = g => !!(g && R[g.rn]), dark = f => f.k === 'demon' || f.k === 'epic' && (f.bk === 'demon' || f.bk === 'shade');
  /* мокро: дождь или мелкая вода под ногами. В норе дождя нет, на помосте и на мосту ноги сухие */
  const wet = f => { if (f.y >= N * 2) return false; if (G.rain > 0) return true; const i = f.y < N ? ix(f.x | 0, f.y | 0) : -1; return i >= 0 && G.gr[i] === 2 && WK[i] !== 4 && (!iced() || thaw(i)); };
  /* чем эльф бьёт сейчас: вблизи клинком, если он не хуже лука, иначе луком */
  const arm = (e, f) => { let w = null, b = null; for (const g of G.gear) if (g.e === e.id) { if (g.k === 'bow') w = g; else if (g.k === 'blade') b = g; } if (!b || !(hyp(e, f) < NEAR)) return w; const P = MODS.craft.t.power1; return w && P(w) > P(b) + .05 ? w : b; };
  const now = (e, f) => { const g = arm(e, f); return has1(g) ? g.rn : ''; };
  /* множитель урона самого удара, поверх предела +15% */
  const mul = (rn, f) => (rn && rn !== 'bolt' ? 1.2 : 1) * (rn === 'bolt' && IRON.includes(f.k) ? 1.3 : rn === 'moon' && dark(f) && night() ? 1.5 : 1);

  /* удар попал: что делает руна. dm урон удара */
  function land(e, f, rn, dm) {
    if (dm < .01) return; // чудовище под песней или приманкой
    if (rn === 'bolt') {
      if (G.duel && G.duel.on) return; // поединок один на один: разряд не бьёт тех, кто смотрит
      const w = wet(f), l = G.foes.filter(q => q !== f && !q.dead && (!q.flee || q.loot) && hyp(q, f) < 3).sort((a, b) => hyp(a, f) - hyp(b, f) || a.id - b.id).slice(0, w ? 2 : 1);
      for (const z of l) { FX.push({ k: 'arrow', x: f.x, y: f.y - .5, X: z.x, Y: z.y - .5 }); z.hit = e.id; hurtFoe(z, dm * (w ? .3 : .4)); if (z.dead) kill(e, z); } return;
    }
    if (f.dead) return;
    if (rn === 'fire' && !(f.bu > 0) && !wet(f)) { f.bu = 5; f.bd = (f.k === 'troll' || f.k === 'saw' ? 28 : 14) / 5; f.bb = e.id; }
    if (rn === 'ice') { f.co = 3; if (!f.fz && (wet(f) || iced())) { f.fz = 1; f.root = Math.max(f.root || 0, 2); } }
    if (rn === 'venom' && !(f.po > 0) && f.k !== 'saw' && !dark(f)) { f.po = 10; f.pb = e.id; }
    if (rn === 'moon' && night()) f.bl = 3;
    if (rn === 'fear' && !f.flee && !f.nm && !['troll', 'saw', 'demon', 'epic'].includes(f.k) && f.hp < (f.mh || FOE[f.k].hp) * .2) { f.flee = 1; f.chop = 0; f.rf = 1; G.rout = (G.rout || 0) + 1; }
  }
  /* урон снимается раз в секунду, иначе вспышки идут каждый кадр */
  function sting(f, k, dt, d, by) {
    const a = Math.ceil(f[k]); f[k] = f[k] - dt < 1e-6 ? 0 : f[k] - dt; const n = a - Math.ceil(f[k]); if (!n) return false;
    const e = byId(G.elves, by); const D = G.duel, own = D && D.on && D.e === by && D.f === f.id; if (e) f.hit = e.id; if (own) D.hit = 1; hurtFoe(f, d * n); if (own) D.hit = 0; if (f.dead && e) kill(e, f); return !!f.dead;
  }
  function spread(f) {
    if (f.lit || iced() || f.y >= N * 2) return; const x = f.x | 0, y = flatY(f.y) | 0;
    for (const [a, b] of D4) { const t = inb(x + a, y + b) && G.tree[ix(x + a, y + b)]; if (!t || t.g < 1 || t.f || t.anc) continue; t.f = 1; f.lit = 1; G.st.lit = (G.st.lit || 0) + 1; if (G.st.lit < 2 || !(G.fsay > G.t)) { G.fsay = G.t + DAY; say('Горящий враг поджёг дерево. Потушите его.', 'alert', x + a + .5, y + b + .5); } return; }
  }
  /* раз в шаг у каждого врага; true, если он умер */
  function tick(f, dt) {
    if (f.bu > 0) { if (wet(f)) f.bu = 0; else { if (sting(f, 'bu', dt, f.bd, f.bb)) return true; if (!(f.bu > 0)) spread(f); } }
    if (f.po > 0 && sting(f, 'po', dt, 2.4, f.pb)) return true;
    if (f.co > 0) f.co -= dt; if (f.bl > 0) f.bl -= dt; return false;
  }
  /* множители врага: шаг, частота ударов, топор и огонь, сила удара */
  const gait = f => f.co > 0 ? .65 : 1, beat = f => f.co > 0 ? .6 : 1, chop = f => f.po > 0 ? .5 : 1, bite = f => f.bl > 0 ? .6 : 1;

  const signs = f => [f.bu > 0 && 'Горит', f.po > 0 && 'Отравлен', f.co > 0 && 'Мёрзнет', f.bl > 0 && 'Ослеплён', f.rf && f.flee && 'Испуган'].filter(Boolean);
  const off = rn => rn === 'fire' && G.rain > 0 ? 'Дождь: огонь не горит' : rn === 'moon' && !night() ? 'День: лунный свет спит' : '';
  const count = () => { let n = 0; for (const g of G.gear) if (has1(g)) n++; return n; };

  /* ---------- Рисунок ---------- */
  const TONE = { 'Горит': '#ffb45c', 'Отравлен': '#bfe07a', 'Мёрзнет': '#bfe6ff', 'Ослеплён': '#e2ccff', 'Испуган': '#fbf1e4' };
  function mark(c, f, x, y, t) {
    if (f.co > 0) { c.strokeStyle = '#e6f6ff'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const a = x - 11 + i * 11, b = y - 6 - (i & 1) * 15; c.beginPath(); for (let q = 0; q < 3; q++) { const u = q * 1.047; c.moveTo(a - Math.cos(u) * 4, b - Math.sin(u) * 4); c.lineTo(a + Math.cos(u) * 4, b + Math.sin(u) * 4); } c.stroke(); } }
    if (f.po > 0) for (let i = 0; i < 3; i++) { const p = (t * .7 + i / 3) % 1; c.globalAlpha = 1 - p; el(c, x - 8 + i * 8, y - 14 - p * 18, 2.4, 2.4, '#9ccf4a'); } c.globalAlpha = 1;
    if (f.bu > 0) for (let i = 0; i < 3; i++) { const a = x - 9 + i * 9, h = 13 + Math.sin(t * 11 + i * 2 + f.id) * 4; pth(c, `M${a - 5} ${y - 1}Q${a - 6} ${y - h * .6} ${a} ${y - h - 4}Q${a + 6} ${y - h * .6} ${a + 5} ${y - 1}Z`, '#ff8a2c'); pth(c, `M${a - 2.5} ${y - 1}Q${a - 3} ${y - h * .4} ${a} ${y - h * .7}Q${a + 3} ${y - h * .4} ${a + 2.5} ${y - 1}Z`, '#ffe08a'); }
  }
  /* зовёт ui.js после ночи и слоя уровня, lv видимый уровень */
  function marks(c, V, lv) {
    for (const f of G.foes) {
      const l = signs(f); if (!l.length || (f.y / N | 0) !== lv) continue; const [a, b] = V.lerp(f), x = a * T, y = b * T; if (x < V.x0 * T - T || x > V.x1 * T + T * 2 || y < V.y0 * T - T || y > V.y1 * T + T * 3) continue;
      c.save(); mark(c, f, x, y, V.time); const t = l.map((q, i) => i ? q.toLowerCase() : q).join(', '), Y = y - (FOE[f.k].h || (f.k === 'troll' ? 76 : f.k === 'saw' ? 74 : f.k === 'orc' ? 58 : 47)) - (f.nm ? 40 : 12);
      c.font = '800 12px "Alegreya Sans",sans-serif'; c.textAlign = 'center'; const w = c.measureText(t).width + 12; c.fillStyle = TONE[l[0]]; c.beginPath(); c.roundRect(x - w / 2, Y - 9, w, 17, 8); c.fill(); c.fillStyle = '#331a38'; c.fillText(t, x, Y + 4); c.restore();
    }
  }

  MODS.runef = {
    R, has: has1, now, arm, mul, land, tick, gait, beat, chop, bite, wet, signs, off, count, marks,
    cd: rn => rn === 'bolt' ? 2 : 1.5,
    /* сила набега: руны в запасе и на стойках тоже считаются */
    force: () => Math.min(MAX, count()) * UP,
    price: g => has1(g) ? R[g.rn].p : 0, worth: g => has1(g) ? R[g.rn].p / 2 : 0,
    sellNo: (g, k) => has1(g) && (k === 'man' || k === 'nom') ? 'Это оружие вернётся с набегом' : '',
    soil: g => has1(g) ? 'Руна пропадёт.' : ''
  };
  /* «Вернуть земле»: вопрос задаёт craft.js, строку про руну добавляем здесь */
  const U = MODS.craft.ui, act0 = U.act;
  U.act = (a, v, C, ...r) => { const s = a === 'soil' ? MODS.runef.soil(byId(G.gear, +v)) : ''; return act0(a, v, s ? Object.create(C, { sure: { value: (t, d, ...q) => C.sure(t, d.includes(s) ? d : `${d}\n${s}`, ...q) } }) : C, ...r); };
}
