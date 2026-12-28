'use strict';
/* Мост между игрой и миром. Подключать после sim.js, story.js, world-text.js, world.js, world-ui.js и ПЕРЕД ui.js.
   Мир лежит в G.world и сохраняется вместе с партией. Без него игра живёт как раньше: все функции молча ничего не делают. */
const WORLD = (() => {
  const w = () => G && G.world, st = () => w().me && w().me.opt && w().me.opt.fx;
  const esc2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const names = () => typeof NAMES !== 'undefined' ? NAMES.map(n => Array.isArray(n) ? n[0] : n) : [];

  /* ---------- новая партия: мир, место, основатели ---------- */
  /* сид: число или слово, из него выходит весь мир, три места, карта каждого и основатели. null значит случайный */
  const sidNum = t => { if (/^\d{1,9}$/.test(t)) return +t; let h = 7; for (const c of String(t).toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h % 1e9; };
  function begin(sid, diff, done, back) {
    sid = sid == null || sid === '' ? String(Math.random() * 1e6 | 0) : String(sid); const seed = sidNum(sid);
    const m = document.createElement('div'); m.className = 'ew-gen'; m.innerHTML = '<div><b>Создаётся история мира</b><output>1 год</output><p>Лес покрывает весь мир.</p></div>'; document.body.append(m);
    const o = m.querySelector('output'), p = m.querySelector('p'); let last = '';
    ElfWorld.grow(seed, (y, n, e) => { o.textContent = y + ' год'; if (e && e.t !== last) p.textContent = last = e.t; }, names()).then(W => {
      m.remove();
      ElfWorldUI.embark(W, { sid, onSeed: t => begin(t, diff, done, back), onBack: back, onPick: q => { ElfWorld.choose(W, q); newGame(q.ls ?? seed, diff, q.fx); G.world = W; G.sid = sid; site(q.fx); const h = ElfWorld.hate0(W); for (const k in h) G.hate[k] = Math.max(G.hate[k] || 0, h[k]); done(); } });
    }).catch(e => { console.error(e); m.remove(); newGame(seed, diff); done(); });
  }
  /* место меняет карту рощи: больше или меньше деревьев и камня */
  function site(fx) {
    if (!fx) return; const c = N / 2, D = i => Math.hypot(i % N - c, (i / N | 0) - c), T = []; for (let i = 0; i < N * N; i++) if (G.tree[i] && !G.tree[i].anc && D(i) > 7) T.push(i);
    if (fx.wood < 1) { for (const i of T) if (rnd() > fx.wood) G.tree[i] = null; }
    else for (const i of T) if (rnd() < (fx.wood - 1) * 1.2) for (const d of [1, -1, N, -N]) { const j = i + d; if (j > 0 && j < N * N && D(j) > 7 && G.gr[j] < 2 && !G.tree[j] && !occ[j] && !G.crop[j]) { G.tree[j] = { s: G.tree[i].s, g: .5 + rnd() * .8, hp: 1 }; break; } }
    // камни стоят по одному, чтобы не перекрыть тропы
    let n = Math.round(Math.max(0, fx.stone - 1) * 70 * NN / 4096); for (let q = 0; q < 1500 && n > 0; q++) { const x = 1 + ri(N - 2), y = 1 + ri(N - 2), i = ix(x, y); if (D(i) < 13 || G.tree[i] || G.gr[i] > 1) continue; let ok = 1; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (G.gr[ix(x + a, y + b)] > 1) ok = 0; if (ok) { G.gr[i] = 4; n--; } }
    count();
  }

  /* ---------- прошлое эльфа ---------- */
  function bio(e) {
    if (!w() || e.life) return e; const l = ElfWorld.life(w(), G.from != null ? { ...e, from: G.from } : e); e.life = l;
    for (const g of l.gr) { if (g.w === 'lumber') e.gr = e.gr.filter(q => q.r !== 'пограничная война'); grudge(e, g.w, Math.max(4, Math.round(g.n * .7)), g.r); } return e;
  }
  const whyText = k => w() ? ' ' + ElfWorld.whyText(w(), k) : '';
  function depart(k, a, b) { if (w() && k && ElfWorld.whyText(w(), k)) { const e = ElfWorld.depart(w(), k, a, b); for (const q of [a, b]) if (q.life) q.life.lines.push({ y: e.y, age: e.y - q.life.born, t: e.t, ev: e.i, w: 5 }); } }
  /* старая партия получает мир задним числом: место и прошлое, без изменений карты и сил */
  function adopt(done) {
    ElfWorld.grow(G.seed | 0, null, names()).then(W => { ElfWorld.choose(W, ElfWorld.embark(W)[0]); W.me.opt = null; G.world = W; for (const e of G.elves) { const g = e.gr.slice(); e.life = ElfWorld.life(W, { ...e, age: Math.max(20, e.age - Math.min(40, year() - 1)) }); e.gr = g; } const f = G.elves.filter(e => G.bond && (e.id === G.bond.a || e.id === G.bond.b)); if (f.length > 1 && G.why) depart(G.why, f[0], f[1]); for (let y = Math.min(40, year() - 1); y > 0; y--) ElfWorld.year(W); }).catch(e => console.error(e)).then(done);
  }

  /* ---------- ход времени ---------- */
  function newYear() {
    if (!w()) return; const L = ElfWorld.year(w());
    for (const q of L) {
      const f = q.fx; if (f.hate) for (const k in f.hate) G.hate[k] = Math.min(100, (G.hate[k] || 0) + f.hate[k]);
      // отсрочка копится до ближайшего набега именно этого врага, иначе обещание было бы пустым
      let t = q.t; if (f.delay) { if (G.who === f.who && G.raidT < 1e11 && !G.foes.length) { G.raidT += DAY * f.delay; G.warned = 0; G.notch = 0; t += ' ' + f.hint; } }
      say(t, q.c);
      if (f.refugees) { w().ref = { from: f.refugees.from, by: f.refugees.by, u: year() + 1 }; if (askFree() && !G.foes.length && beds() > G.elves.length + 1 && typeof ASK !== 'undefined') { G.ask = 'refuge'; FX.push({ k: 'ask' }); } }
    }
  }
  /* беженцы из рощи, о гибели которой пришёл слух: у них та самая роща за спиной */
  if (typeof ASK !== 'undefined') ASK.refuge = { x: 1, t: 'Беженцы', d: () => { const r = w() && w().ref, g = r && w().sites[r.from]; return `На опушке двое эльфов в копоти${g ? `. Они бежали из погибшей ${g.nm[1]}` : ''}. ${r && r.by === 'clan' ? 'За ними идут гоблины. ' : r && r.by === 'city' ? 'Люди их ищут. ' : ''}Они голодны и просят приюта.`; }, o: [
    ['Принять обоих<small>эльф +2, оба истощены, настроение +6 на 3 месяца, злость их врага +10</small>', () => { const r = w() && w().ref; for (let i = 0; i < 2; i++) { G.from = r ? r.from : null; const e = arrive(); G.from = null; e.mal = 45; } think('Мы не бросили своих', 6, 3); if (r && r.by !== 'beast') { const k = r.by === 'clan' ? 'goblin' : 'lumber'; G.hate[k] = Math.min(100, (G.hate[k] || 0) + 10); } }],
    ['Накормить и проводить<small>еда −20, настроение −6 на 3 месяца</small>', () => { takeFood(20); think('Мы прогнали беженцев', -6, 3); }]] };
  const mul = who => w() && st() ? st()[who === 'goblin' ? 'goblin' : 'lumber'] || 1 : 1;
  const warm = () => w() && st() ? 1.08 - st().cold * .025 : 1; // от +8% на юге до −15% на севере
  function raidName(who) { if (!w()) return ''; const r = ElfWorld.raider(w(), who); return r ? ` ${r.t}.` : ''; }
  const note = (t, v) => { if (w()) ElfWorld.note(w(), t, v); };

  /* ---------- экраны ---------- */
  const card = e => e.life && typeof ElfWorldUI !== 'undefined' ? `<h3 class="rh">Прошлое</h3>${ElfWorldUI.lifeHtml(w(), e.life)}` : '';
  const sum = e => e.life ? `<span><i>Прожитое</i>: ${esc2(e.life.sum)}</span>` : '';
  /* ---------- походы: общее для карты мира и экрана похода ----------
     MODS.trek.map() → { aims: [{key, t, sub, d, x, y}], out: [{t, sub, x, y (где отряд сейчас), gx, gy (цель)}] } */
  function treks() {
    const T = typeof MODS !== 'undefined' && MODS.trek, m = T && T.map && w() ? T.map() : null; if (!m) return {};
    // метки в одном месте раздвигаем, иначе нижнюю не видно и не нажать
    const A = []; for (const q of m.aims) { const p = { ...q, id: A.length, n: A.length + 1 }; for (let k = 0; k < 6 && A.some(z => Math.hypot(z.x - p.x, z.y - p.y) < 2.6); k++) p.x += p.x > w().w / 2 ? -2.7 : 2.7; A.push(p); }
    return { pins: A.concat(m.out.map((q, i) => ({ ...q, key: '', id: 100 + i, n: '★', sel: 1 }))), routes: m.out.map(q => ({ x: q.gx, y: q.gy })), onTrek: key => { if (T.pick) T.pick(key); if (window.ELF && ELF.pageOf) ELF.pageOf('trek'); } };
  }
  /* итог похода: меняет мир и пишет его в летопись с причиной. q цель из trek.js, t текст записи; возвращает хвост текста */
  function deed(q, win, t, wt) { if (!w()) return ''; let r = { t: '' }; try { r = ElfWorld.touch(w(), q, win); ElfWorld.noteAt(w(), q, t + r.t, wt); } catch (e) { console.error(e); note(t, wt); } return r.t; }
  /* карта целей для панели: рисуется один раз на свой холст, дальше копируется */
  let M = null, Mk = '';
  function mini(sel) {
    if (!w() || typeof document === 'undefined') return ''; const o = treks(); if (!o.pins || !o.pins.length) return ''; const W = w(), h = 210, L = o.pins.map(p => ({ ...p, sel: p.key ? p.key === sel : 1 })).sort((a, b) => (a.sel ? 1 : 0) - (b.sel ? 1 : 0)), k = `${W.seed}:${W.now}:${W.ev.length}:${L.map(p => `${p.id}${p.sel ? '+' : ''}${p.x.toFixed(0)}.${p.y.toFixed(0)}`).join()}`;
    const put = () => {
      const c = document.getElementById('ewmini'); if (!c) return; const D = Math.min(2, window.devicePixelRatio || 1), cw = c.clientWidth || 358;
      if (!M || Mk !== k + cw) { Mk = k + cw; M = document.createElement('canvas'); M.width = cw * D; M.height = h * D; const P = L.concat(o.routes, W.me), X = P.map(p => p.x), Y = P.map(p => p.y), a = Math.min(...X), b = Math.max(...X), d = Math.min(...Y), e = Math.max(...Y); ElfWorldUI.drawMap(M, W, W.now, { pins: L, routes: o.routes, focus: { x: (a + b) / 2, y: (d + e) / 2 - 1.5, r: Math.max(6, (e - d) / 2 + 6, (b - a) / 2 * h / cw + 3) } }); }
      c.width = M.width; c.height = M.height; c.getContext('2d').drawImage(M, 0, 0);
    };
    requestAnimationFrame(put); setTimeout(put, 700); return `<canvas id="ewmini" role="img" aria-label="Карта целей похода" style="display:block;width:100%;height:${h}px;border-radius:12px;margin:8px 0;background:var(--p2)"></canvas>`;
  }
  let busy = 0;
  // hold ставит игру на паузу и возвращает функцию, которая вернёт прежнюю скорость
  function open(tab, hold) {
    if (busy || !G) return; busy = 1; const back = hold ? hold() : null, go = () => { busy = 0; ElfWorldUI.open(w(), { ...treks(), tab: tab || 'map', elves: G.elves, lives: e => e.life || bio(e).life, onClose: () => back && back() }); };
    if (w()) go(); else adopt(() => { if (w()) go(); else { busy = 0; if (back) back(); } });
  }
  return { begin, sidNum, bio, whyText, depart, newYear, mul, warm, raidName, note, card, sum, open, adopt, site, deed, mini };
})();
if (typeof module !== 'undefined' && typeof require !== 'undefined') module.exports = WORLD;
