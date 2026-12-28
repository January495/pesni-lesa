'use strict';
/* Земля новой рощи: вода, скалы и густота леса. Всё выводится из зерна карты, своя случайность, rnd() игры не трогаем.
   LAND.plan(seed, fx) решает, что за место (fx от места на карте мира: wet вода, stone камень, wood лес);
   LAND.lay(seed, fx) возвращает { gr, tree(x, y) } для newGame; LAND.text(seed, fx) одна строка для выбора места.
   Сердце всегда в середине. Рядом с ним нет ни воды, ни скал, и с опушки до него всегда можно дойти. */
const LAND = (() => {
  const KINDS = { side: 'Река и озеро', bend: 'Излучина реки', twin: 'Две реки', fork: 'Слияние рек', lake: 'Большое озеро', ponds: 'Лесные пруды', marsh: 'Болотистый край' };
  const ROCKS = { few: 'Скал мало.', loose: 'Скалы россыпью.', ridge: 'Каменная гряда', mass: 'Большие скалы' };
  const DIR = ['востоке', 'юго-востоке', 'юге', 'юго-западе', 'западе', 'северо-западе', 'севере', 'северо-востоке'], TAU = Math.PI * 2;
  const dir = a => DIR[Math.round(((a % TAU + TAU) % TAU) / TAU * 8) % 8];
  const dice = seed => { let s = Math.imul(seed | 0, 1664525) ^ 0x2f6e2b1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const draw = (r, w) => { const k = Object.keys(w); let s = r() * k.reduce((a, q) => a + w[q], 0); for (const q of k) if ((s -= w[q]) < 0) return q; return k[0]; };

  function plan(seed, fx) {
    const r = dice(seed), wet = fx ? fx.wet : .5, st = fx ? fx.stone : 1, a = r() * TAU, s = r() < .5 ? -1 : 1, at = (q, d) => [Math.cos(q) * d, Math.sin(q) * d], P = { k: draw(r, { side: 2, bend: 2, twin: .6 + wet, fork: .6 + wet, lake: 1 + wet, ponds: 1.4, marsh: .3 + wet * 1.6 }), riv: [], lakes: [], a };
    // река: a куда лежит её берег от Сердца, off как далеко, bow насколько она огибает Сердце
    const river = (q, off, bow, w) => { P.riv.push({ a: q, off, bow: bow || 0, w: w || 1.3, ph: r() * 6, amp: 1.5 + r() * 2 }); }, lake = (q, d, R) => { const [x, y] = at(q, d); P.lakes.push({ x, y, R, st: .75 + r() * .6, t: r() * 3 }); };
    if (P.k === 'side') { const o = 11 + r() * 5, l = s * (9 + r() * 12); river(a, o, 0); lake(a + Math.atan2(l, o), Math.hypot(o, l), 6.5 + r() * 2.5); }
    if (P.k === 'bend') { river(a, 2 + r() * 4, 9 + r() * 3); lake(a + s * 1.45, 22 + r() * 4, 6.5 + r() * 2); }
    if (P.k === 'twin') { river(a, 12 + r() * 3, 0); river(a + Math.PI + (r() - .5) * .7, 13 + r() * 5, 0, 1.1); lake(a + s * .8, 21 + r() * 3, 6 + r() * 2); }
    if (P.k === 'fork') { const d = 15 + r() * 3; river(a - .75, d * .74, 0); river(a + .75, d * .74, 0); lake(a, d + 3, 6 + r() * 2); }
    if (P.k === 'lake') lake(a, 22 + r() * 3, 12.5 + r() * 3);
    if (P.k === 'ponds') { const n = 5 + (r() * 3 | 0); for (let i = 0; i < n; i++) lake(a + (i + r() * .6) * TAU / n, 14 + r() * 13, 4.6 + r() * 2); }
    if (P.k === 'marsh') lake(a, 24 + r() * 3, 6 + r() * 2);
    // дальняя полоса большой карты: ещё озёра и скалы, чтобы за рощей было на что смотреть
    P.far = []; if (N > 64) { const n = 2 + (r() * 3 | 0), b = r() * TAU; for (let i = 0; i < n; i++) { const q = b + (i + r() * .5) * TAU / n, [x, y] = at(q, 37 + r() * 9); (i % 2 || r() < .4 ? P.far : P.lakes).push({ x, y, R: 4.5 + r() * 4, st: .7 + r() * .7, t: r() * 3 }); } }
    P.rk = draw(r, { few: st < .9 ? 2 : .5, loose: 1.2, ridge: .6 + st, mass: .4 + st }); P.ra = a + Math.PI + (r() - .5) * 2.4; P.ro = 17 + r() * 5;
    P.fs = 6 + r() * 7; P.fd = (r() - .5) * .1; P.fa = r() * TAU; P.fl = r() * .16; P.bi = .4 + r() * .35; P.fn = .3 + r() * .35; P.sa = Math.PI * (1.05 + r() * .9); P.sb = 1.2 + r() * 2; // лес: размер рощ, густота, с какой стороны гуще, доля берёз, густота у Сердца, где стоят первые дубы
    return P;
  }
  function text(seed, fx) {
    const P = plan(seed, fx), d = dir(P.a), w = { side: `Река на ${d}, рядом озеро.`, bend: `Река огибает рощу на ${d}.`, twin: 'Две реки по сторонам рощи.', fork: `Две реки сходятся на ${d}.`, lake: `Большое озеро на ${d}, рек нет.`, ponds: 'Несколько прудов, рек нет.', marsh: `Болото на ${d}, рек нет.` }[P.k];
    return `${w} ${ROCKS[P.rk]}${P.rk === 'ridge' || P.rk === 'mass' ? ` на ${dir(P.ra)}.` : ''}`;
  }
  function lay(seed, fx) {
    const P = plan(seed, fx), c = N / 2, gr = Array(N * N).fill(0), f = noise(seed, P.fs), f2 = noise(seed + 7, 4), f3 = noise(seed + 21, 2.3), w = noise(seed + 3, 14), m = noise(seed + 5, 6.5), cr = Math.cos(.6), sr = Math.sin(.6);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = ix(x, y), X = x - c, Y = y - c, d = Math.hypot(X, Y), u = X * cr - Y * sr + 90, v = X * sr + Y * cr + 90; let g = f(x, y) > .55 ? 1 : 0; // шум повёрнут: иначе скалы встают рядами по сетке
      for (const q of P.riv) { const p = X * Math.cos(q.a) + Y * Math.sin(q.a), s = -X * Math.sin(q.a) + Y * Math.cos(q.a); if (Math.abs(p - q.off - q.bow * Math.exp(-s * s / 130) - Math.sin(s / 8 + q.ph) * q.amp * Math.min(1, Math.abs(s) / 10 + .3) - (w(x, y) - .5) * 4) < q.w) g = 2; }
      if (P.k === 'marsh') { const p = X * Math.cos(P.a) + Y * Math.sin(P.a), z = m(u, v) + Math.min(.12, (p - 14) * .02); if (p > 7 && (p < 34 || N < 65) && z > .52) g = z > .74 ? 3 : 2; }
      for (const q of P.lakes) { const a = Math.cos(q.t), b = Math.sin(q.t), dx = X - q.x, dy = Y - q.y, l = Math.hypot((dx * a + dy * b) * q.st, (dy * a - dx * b) / q.st) + f2(u, v) * 3; if (l < q.R) g = 3; else if (l < q.R + 1.5 && g < 3) g = 2; }
      if (d < 7 && g > 1) g = 0;
      const p = X * Math.cos(P.ra) + Y * Math.sin(P.ra), s = -X * Math.sin(P.ra) + Y * Math.cos(P.ra), n = f2(u + 50, v) * .7 + f3(u, v) * .3;
      if (g < 2 && d > 11.5 && (P.rk === 'ridge' && Math.abs(p - P.ro - Math.sin(s / 7 + P.a) * 3) < 1.9 && n > .45 || P.rk === 'mass' && Math.hypot(p - P.ro - 1, Math.abs(s) - 8) + n * 6 < 6.6 || n > { few: .78, loose: .7, ridge: .79, mass: .79 }[P.rk] + (N > 64 && d > 36 ? .04 : 0))) g = 4;
      for (const q of P.far) if (g < 2 && Math.hypot((X - q.x) * q.st, (Y - q.y) / q.st) + n * 6 < q.R + 2.5) g = 4;
      gr[i] = g;
    }
    // куда от Сердца не дойти, там вода или камень: иначе звери и враги застрянут
    const S = new Uint8Array(N * N), Q = [ix(c, c + 2)]; S[Q[0]] = 1; while (Q.length) { const i = Q.pop(), x = i % N; for (const j of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < N * N && !S[j] && gr[j] < 3) { S[j] = 1; Q.push(j); } }
    for (let i = 0; i < N * N; i++) if (!S[i] && gr[i] < 3) gr[i] = [i - 1, i + 1, i - N, i + N].some(j => gr[j] === 4) ? 4 : 3;
    // шанс дерева и порода в клетке
    const tree = (x, y) => { const X = x - c, Y = y - c, d = Math.hypot(X, Y); if (d <= 5.5) return 0; const dn = f(x + 90, y) * .75 + f2(x, y + 40) * .35 + Math.min(.12, (d - 8) * .012) + P.fd + (q => N > 64 ? Math.max(-1, Math.min(1, q)) : q)((X * Math.cos(P.fa) + Y * Math.sin(P.fa)) / 32) * P.fl; return (dn > .8 ? .5 : dn > .69 ? .14 : .015) * (d < 15 ? P.fn : 1); };
    // пять взрослых дубов у Сердца: три кучкой с одной стороны, два с другой
    const start = [], put = (a, n) => { for (let q = 0; start.length < n && q < 60; q++) { const z = a + ((q * 7 % 5) - 2) * .13, e = 4.6 + q * 5 % 3 * .8, X = Math.round(Math.cos(z) * e), Y = Math.round(Math.sin(z) * e); if (gr[ix(c + X, c + Y)] < 2 && !start.some(s => s[0] === X && s[1] === Y)) start.push([X, Y]); } }; put(P.sa, 3); put(P.sa + P.sb, 5);
    return { P, gr, tree, start, birch: (x, y) => f2(x + 20, y) > P.bi };
  }
  return { plan, lay, text, KINDS };
})();
if (typeof module !== 'undefined' && typeof require !== 'undefined') module.exports = LAND;
