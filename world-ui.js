/* Песни леса: экраны мира (карта, летопись, народы, прошлое эльфов, выбор места).
   Одна глобальная ElfWorldUI. Данные мира только читаются. Всё тяжёлое режется на кусочки по ~8 мс. */
const ElfWorldUI = (() => {
  'use strict';
  const TAU = Math.PI * 2, arr = a => Array.isArray(a) ? a : [];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cap = s => { s = String(s == null ? '' : s); return s.charAt(0).toUpperCase() + s.slice(1); };
  const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  const num = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const nm = o => o ? cap(arr(o.nm)[0] || o.n || 'Без имени') : 'Неизвестно кто';
  const RM = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const call = (k, fb, ...a) => { try { const r = typeof ElfWorld !== 'undefined' && ElfWorld[k] ? ElfWorld[k](...a) : null; return r == null ? fb : r; } catch (e) { console.error('ElfWorldUI:', k, e); return fb; } };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const dative = (n, f) => { n = String(n || ''); const l = n.slice(-1), b = n.slice(0, -1); if (/ия$/.test(n)) return b + 'и'; if (l === 'а' || l === 'я') return b + 'е'; if (f) return n; if (l === 'ь' || l === 'й') return b + 'ю'; return /[бвгджзклмнпрстфхцчшщ]$/.test(n) ? n + 'у' : n; };
  const years = n => `${num(n)} ${plural(n, 'год', 'года', 'лет')}`;

  const KIND = {
    grove: { one: 'Эльфийская роща', many: 'Рощи эльфов', race: 'elf', head: 'Во главе', pop: ['эльф', 'эльфа', 'эльфов'] },
    city: { one: 'Людской город', many: 'Города людей', race: 'man', head: 'Правит', pop: ['человек', 'человека', 'человек'] },
    clan: { one: 'Клан гоблинов', many: 'Кланы гоблинов', race: 'gob', head: 'Вождь', pop: ['гоблин', 'гоблина', 'гоблинов'] },
    hold: { one: 'Город гномов', many: 'Города гномов', race: 'dwa', head: 'Старший', pop: ['гном', 'гнома', 'гномов'] }
  };
  const RACE = { elf: 'эльф', man: 'человек', gob: 'гоблин', dwa: 'гном' };
  const BEAST = { serpent: 'Змей', giant: 'Великан', worm: 'Червь', bird: 'Птица', boar: 'Вепрь', shade: 'Тень', demon: 'Демон' };
  const ART = { song: 'Песня', thing: 'Вещь', wonder: 'Чудо' };
  const EVRACE = { folkMen: 'man', folkGob: 'gob', folkDwa: 'dwa', clearing: 'man', plague: 'man', saw: 'man', coal: 'dwa' };

  /* ---------- Данные: мягкая обёртка, чтобы пустой мир не ронял экраны ---------- */
  function data(W) {
    W = W || {};
    const by = a => { const m = new Map(); for (const o of a) if (o) m.set(o.id, o); return m; };
    const X = { W, w: W.w || 44, h: W.h || 60, now: Math.max(1, W.now || 1), sites: arr(W.sites), figs: arr(W.figs), beasts: arr(W.beasts), arts: arr(W.arts), ages: arr(W.ages), reg: arr(W.reg), ev: arr(W.ev), me: W.me || null };
    X.now = Math.max(X.now, X.ev.length ? X.ev[X.ev.length - 1].y || 0 : 0);
    X.site = by(X.sites); X.fig = by(X.figs); X.beast = by(X.beasts); X.art = by(X.arts);
    X.byY = X.ev.slice().sort((a, b) => a.y - b.y || a.i - b.i);
    X.evOf = (t, id) => { if (!X.ix) { X.ix = new Map(); const put = (k, e) => { const l = X.ix.get(k); l ? l[l.length - 1] !== e && l.push(e) : X.ix.set(k, [e]); }; for (const e of X.byY) { for (const s of arr(e.s)) put('site' + s, e); for (const p of arr(e.p)) put('fig' + p, e); if (e.b >= 0) put('beast' + e.b, e); if (e.a >= 0) put('art' + e.a, e); } } return X.ix.get(t + id) || []; };
    X.age = y => X.ages.find(a => y >= a.a && y <= a.b) || null;
    X.pos = e => { /* в договоре у события поле y занято годом, поэтому место берём у участников */
      for (const id of arr(e.s)) { const s = X.site.get(id); if (s) return { x: s.x, y: s.y }; }
      if (e.x >= 0) { const py = e.py ?? e.yy ?? e.my; if (py >= 0) return { x: e.x, y: py }; }
      const b = X.beast.get(e.b); return b && b.x >= 0 ? { x: b.x, y: b.y } : null; };
    return X;
  }
  const alive = (s, y) => s.born <= y && (!s.dead || s.dead > y);

  /* ---------- Рисовальные мелочи (та же манера, что в art.js) ---------- */
  const el = (c, x, y, a, b, f, r) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r || 0, 0, TAU); c.fill(); };
  const pth = (c, d, f, st, lw) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw || 1; c.stroke(p); } };
  const INK = '#3a2140', CREAM = '#fbf1e4';
  const SEA = '#35667a', SEA2 = '#44798a', SEA3 = '#5b939c';
  const LANDC = { '.': [146, 180, 90], ',': [207, 178, 98], 'h': [160, 168, 92], '^': [150, 137, 148], 'A': [214, 218, 230], '%': [106, 143, 108], ':': [230, 207, 148], '=': [146, 180, 90] };

  /* ---------- Неподвижная часть карты ---------- */
  const PX = 32; let statics = [];
  function getStatic(X) {
    const ter = String(X.W.ter || ''), key = X.W.seed + '|' + X.w + '|' + ter;
    let s = statics.find(q => q.key === key); if (s) return s;
    s = { key, ready: false, cbs: [], w: X.w, h: X.h, base: null, trees: [], f0: null };
    statics.unshift(s); statics.length = Math.min(statics.length, 2);
    const it = build(X, s, ter), step = () => { const t = performance.now(); let r; try { do r = it.next(); while (!r.done && performance.now() - t < 7); } catch (e) { console.error('ElfWorldUI: карта', e); r = { done: true }; }
      if (r.done) { s.ready = true; const l = s.cbs; s.cbs = []; for (const f of l) f(); } else setTimeout(step, 0); };
    setTimeout(step, 0); return s;
  }
  function noise(seed) {
    const R = rng((seed | 0) ^ 0x5bd1), G = new Float32Array(4096); for (let i = 0; i < 4096; i++) G[i] = R();
    return (x, y) => { x += 512; y += 512; const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = (i & 63) + (j & 63) * 64, b = (i + 1 & 63) + (j & 63) * 64, c = (i & 63) + (j + 1 & 63) * 64, d = (i + 1 & 63) + (j + 1 & 63) * 64; return (G[a] * (1 - f) + G[b] * f) * (1 - g) + (G[c] * (1 - f) + G[d] * f) * g; };
  }
  /* сглаженный контур области: шагающие квадраты по полю, петли через середины отрезков */
  function* contour(w, h, val) {
    const Q = .5, O = -2, nx = (w + 4) / Q + 1, ny = (h + 4) / Q + 1, F = new Float32Array(nx * ny);
    for (let j = 1; j < ny - 1; j++) { for (let i = 1; i < nx - 1; i++) F[i + j * nx] = val(O + i * Q, O + j * Q); if (j % 16 === 0) yield; }
    const next = new Map(), P = new Map();
    const pt = (i, j, k) => { const id = (i + j * nx) * 2 + k; if (!P.has(id)) { const a = F[i + j * nx], b = k ? F[i + (j + 1) * nx] : F[i + 1 + j * nx], t = clamp((.5 - a) / (b - a || 1), .05, .95); P.set(id, k ? [O + i * Q, O + (j + t) * Q] : [O + (i + t) * Q, O + j * Q]); } return id; };
    for (let j = 0; j < ny - 1; j++) { for (let i = 0; i < nx - 1; i++) {
      const a = F[i + j * nx] > .5, b = F[i + 1 + j * nx] > .5, c = F[i + 1 + (j + 1) * nx] > .5, d = F[i + (j + 1) * nx] > .5; if (a === b && b === c && c === d) continue;
      const E = []; if (a !== b) E.push([pt(i, j, 0), a]); if (b !== c) E.push([pt(i + 1, j, 1), b]); if (c !== d) E.push([pt(i, j + 1, 0), c]); if (d !== a) E.push([pt(i, j, 1), d]);
      for (let k = 0; k < E.length; k++) if (E[k][1]) next.set(E[k][0], E[(k + 1) % E.length][0]); }
      if (j % 32 === 0) yield; }
    const path = new Path2D();
    while (next.size) { const s = next.keys().next().value; let k = s; const L = []; while (next.has(k)) { const n = next.get(k); next.delete(k); L.push(P.get(k)); k = n; } if (L.length < 4) continue;
      const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let q = m(L[L.length - 1], L[0]); path.moveTo(q[0], q[1]); for (let i = 0; i < L.length; i++) { q = m(L[i], L[(i + 1) % L.length]); path.quadraticCurveTo(L[i][0], L[i][1], q[0], q[1]); } path.closePath(); }
    return path;
  }
  function* build(X, S, ter) {
    const { w, h } = X, N = w * h, vn = noise(X.W.seed || 7), R = rng((X.W.seed | 0) + 99), T = i => ter[i] || '~';
    const base = mk(w * PX, h * PX), c = base.getContext('2d'); S.base = base; const one = mk(1, 1).getContext('2d'), flush = () => one.drawImage(base, 0, 0, 8, 8, 0, 0, 1, 1); /* холст рисует отложенно: заставляем по частям */ c.lineCap = c.lineJoin = 'round';
    const at = (x, y) => clamp(x, 0, w - 1) + clamp(y, 0, h - 1) * w;
    const fld = (ok, blur, amp) => { const V = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i % w, y = i / w | 0; let n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) n += ok(at(x + a, y + b)) ? 1 : 0; V[i] = (ok(i) ? 1 - blur : 0) + blur * n / 9; }
      return (x, y) => { const i = Math.floor(x - .5), j = Math.floor(y - .5), f = x - .5 - i, g = y - .5 - j; return (V[at(i, j)] * (1 - f) + V[at(i + 1, j)] * f) * (1 - g) + (V[at(i, j + 1)] * (1 - f) + V[at(i + 1, j + 1)] * f) * g + (vn(x * 1.3, y * 1.3) - .5) * amp + (vn(x * .45 + 9, y * .45) - .5) * amp * .6; }; };
    const land = yield* contour(w, h, fld(i => T(i) !== '~', .35, .42)); yield;
    const lake = yield* contour(w, h, fld(i => T(i) === '=', .2, .25)); yield;
    c.scale(PX, PX);
    /* море: глубина, отмель, две волны вдоль берега */
    c.fillStyle = SEA; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(251,241,228,.13)'; c.lineWidth = .05; for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, l = .5 + R() * .8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * .25, y - .2, x + l * .5, y); c.quadraticCurveTo(x + l * .75, y - .2, x + l, y); c.stroke(); } yield;
    for (const [lw, col] of [[4.4, 'rgba(91,147,156,.28)'], [3, SEA2], [2.12, SEA3], [1.96, SEA2], [1.2, SEA3]]) { c.strokeStyle = col; c.lineWidth = lw; c.stroke(land); flush(); yield; }
    c.fillStyle = 'rgb(146,180,90)'; c.fill(land); flush(); yield;
    /* краска земли: низкое разрешение, границы гуляют по шуму */
    const Q = 8, iw = w * Q, ih = h * Q, tmp = mk(iw, ih), tc = tmp.getContext('2d'), im = tc.createImageData(iw, ih), D = im.data, cold = String(X.W.cold || '');
    const wt = {};
    for (let py = 0; py < ih; py++) { for (let px = 0; px < iw; px++) {
      const x = px / Q, y = py / Q, a = vn(x * .9, y * .9 + 40), b = vn(x * .9 + 70, y * .9), X1 = x - .5 + (a - .5) * 1.5, Y1 = y - .5 + (b - .5) * 1.5, i = Math.floor(X1), j = Math.floor(Y1), f = X1 - i, g = Y1 - j;
      let best = '', bw = 0; for (const k in wt) wt[k] = 0;
      for (let q = 0; q < 4; q++) { const t = T(at(i + (q & 1), j + (q >> 1))); if (t === '~') continue; const v = (wt[t] || 0) + (q & 1 ? f : 1 - f) * (q >> 1 ? g : 1 - g); wt[t] = v; if (v > bw) { bw = v; best = t; } }
      const o = (px + py * iw) * 4; if (!best) continue; const C = LANDC[best] || LANDC['.'], cl = +cold[at(Math.floor(x), Math.floor(y))] || 0, s = clamp((cl - 5.4 + a * 1.4) / 5, 0, .62), n = 1 + (vn(x * 2.6, y * 2.6) - .5) * .13 + (b > .56 ? .045 : 0);
      D[o] = (C[0] * (1 - s) + 226 * s) * n; D[o + 1] = (C[1] * (1 - s) + 232 * s) * n; D[o + 2] = (C[2] * (1 - s) + 236 * s) * n; D[o + 3] = 255; } if (py % 8 === 0) yield; }
    tc.putImageData(im, 0, 0); yield;
    c.save(); c.clip(land); c.imageSmoothingEnabled = true; c.drawImage(tmp, 0, 0, w, h); flush(); yield;
    c.strokeStyle = 'rgba(243,224,170,.55)'; c.lineWidth = .62; c.stroke(land); flush(); yield;
    /* реки от истока к устью */
    const river = new Set();
    for (const r of arr(X.W.riv)) { const p = arr(r).map(i => { river.add(i); return [i % w + .5 + (vn(i * .37, 3) - .5) * .55, (i / w | 0) + .5 + (vn(i * .53, 8) - .5) * .55]; }); if (p.length < 2) continue;
      for (const [k, col] of [[.16, '#2d5568'], [0, '#5b9cab']]) for (let i = 0; i < p.length - 1; i++) { const a = i ? [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2] : p[0], b = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; c.strokeStyle = col; c.lineWidth = .13 + .3 * Math.min(1, i / 18) + k; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(p[i][0], p[i][1], b[0], b[1]); c.stroke(); } yield; }
    c.restore();
    c.fillStyle = '#5b9cab'; c.fill(lake); c.strokeStyle = '#2d5568'; c.lineWidth = .1; c.stroke(lake); yield;
    c.strokeStyle = INK; c.lineWidth = .11; c.stroke(land); flush(); yield;
    /* знаки рельефа */
    const G = []; const far = (x, y, d, k) => !G.some(g => g[2] === k && Math.hypot(g[0] - x, (g[1] - y) * 1.3) < d);
    const cells = [...Array(N).keys()].map(i => [R(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]); yield;
    for (let q = 0; q < N; q++) { const i = cells[q], t = T(i), x = i % w + .5 + (R() - .5) * .5, y = (i / w | 0) + .5 + (R() - .5) * .5; if (river.has(i) && t !== '%') continue;
      if ((t === '^' || t === 'A') && far(x, y, t === 'A' ? 1.55 : 1.4, 'm')) G.push([x, y, 'm', t === 'A', R()]); else if (t === 'h' && far(x, y, 1.45, 'h')) G.push([x, y, 'h', 0, R()]); else if (t === '%' && far(x, y, .95, 's')) G.push([x, y, 's', 0, R()]); else if (t === ',' && far(x, y, 1.25, 'g')) G.push([x, y, 'g', 0, R()]); if (q % 200 === 0) yield; }
    G.sort((a, b) => a[1] - b[1]); let gi = 0;
    for (const [x, y, k, hi, r] of G) { c.save(); c.translate(x, y);
      if (k === 'm') { const H = (hi ? 1.75 : 1.3) + r * .45, B = .85 + r * .25, p = (r - .5) * .4; c.scale(r > .5 ? 1 : -1, 1); if (r <= .5) c.scale(-1, 1);
        pth(c, `M${-B} .4L${-B * .45} ${-H * .45}L${-B * .3} ${-H * .5}L${p} ${.4 - H}L${B * .4} ${-H * .4}L${B * .6} ${-H * .3}L${B} .4Q0 .62 ${-B} .4Z`, '#a99dae', INK, .09);
        pth(c, `M${p} ${.4 - H}L${B * .4} ${-H * .4}L${B * .6} ${-H * .3}L${B} .4Q${B * .5} .52 .1 .5L.24 ${-H * .2}L${p - .06} ${-H * .4}Z`, '#74667f');
        if (hi) { pth(c, `M${p} ${.4 - H}L${B * .33} ${-H * .47}L${B * .14} ${-H * .33}L.02 ${-H * .5}L${-B * .16} ${-H * .3}L${-B * .3} ${-H * .5}Z`, '#fdfaf6'); pth(c, `M${p} ${.4 - H}L${B * .33} ${-H * .47}L${B * .14} ${-H * .33}Z`, '#cfd3e4'); } }
      else if (k === 'h') { const a = .7 + r * .2; pth(c, `M${-a} .3C${-a * .5} -.55 ${a * .4} -.6 ${a} .3Q0 .45 ${-a} .3Z`, '#adb566'); pth(c, `M${a * .1} -.3C${a * .5} -.2 ${a * .8} 0 ${a} .3Q${a * .5} .4 ${a * .2} .36Z`, '#87904d'); pth(c, `M${-a} .3C${-a * .5} -.55 ${a * .4} -.6 ${a} .3`, 0, 'rgba(58,33,64,.7)', .07); }
      else if (k === 's') { pth(c, 'M-.42 .2h.84M-.2 .36h.5', 0, '#3e6f7c', .08); pth(c, 'M-.16 .16l-.1 -.42M0 .16v-.52M.16 .16l.1 -.4', 0, '#35503f', .07); }
      else pth(c, `M-.2 .16l-.12 -.3M0 .16l.02 -.36M.18 .16l.14 -.28`, 0, 'rgba(122,84,40,.75)', .065);
      c.restore(); if (++gi % 24 === 0) { if (gi % 72 === 0) flush(); yield; } } flush(); yield;
    /* где могут стоять деревья; когда-то это было всюду */
    const f0 = arr(X.sites).length || arr(X.W.snap).length || ter ? call('at', null, X.W, 1) : null; S.f0 = f0 && f0.f || new Uint8Array(N); yield;
    for (let i = 0; i < N; i++) { const t = T(i), x = i % w, y = i / w | 0; if (t === '~' || t === '=') continue; const cl = +cold[i] || 0, n = t === '^' || t === 'A' ? 1 : 3;
      for (let k = 0; k < n; k++) { const X1 = x + .5 + [-.22, .27, -.02][k] + (R() - .5) * (k ? .34 : .62), Y1 = y + .5 + [-.18, .02, .32][k] + (R() - .5) * (k ? .26 : .5); if (river.has(i) && Math.hypot(X1 - x - .5, Y1 - y - .35) < .42) { R(); R(); R(); continue; } S.trees.push({ i, k, x: X1, y: Y1, v: cl + R() * 1.6 > 6.6 || t === '^' && R() < .7 ? 3 : R() < .2 ? 1 : R() < .5 ? 2 : 0, z: .86 + R() * .4, r: R() }); } if (i % 300 === 0) yield; }
    S.trees.sort((a, b) => a.y - b.y); yield;
    for (const t of S.trees) if (T(t.i) === '~') t.x = -99;
  }

  /* ---------- Спрайты деревьев и поселений ---------- */
  const spr = new Map();
  const cached = (key, w, h, fn) => { let s = spr.get(key); if (!s) { if (spr.size > 400) spr.clear(); s = mk(w, h); const c = s.getContext('2d'); c.lineCap = c.lineJoin = 'round'; fn(c, s.width, s.height); spr.set(key, s); } return s; };
  const CR = [['#1f5a45', '#2f7d52', '#6fb35f'], ['#437538', '#74a546', '#b4d068'], ['#1c5240', '#2a704a', '#5d9f55'], ['#1c4848', '#2a6660', '#5f9a86']];
  const treeSpr = (v, px) => { px = Math.min(96, Math.max(8, Math.ceil(px / 6) * 6)); return cached('t' + v + '_' + px, px, px * 1.25, c => { c.scale(px / 20, px / 20); const [a, b, d] = CR[v];
    el(c, 11.5, 22, 7, 2.4, 'rgba(30,20,50,.3)'); pth(c, 'M9 22V14h2.4v8z', '#6b4236');
    if (v === 3) { pth(c, 'M10 1L17 11H13.5L18 18H2L6.5 11H3Z', a); pth(c, 'M10 1L13 7L10.5 11L12 18H2L6.5 11H3Z', b); pth(c, 'M10 1L10.5 5L7 9.5H4.5Z', d); }
    else { el(c, 10.6, 10.4, 8.4, 7.8, a); el(c, 5.4, 11.5, 4.6, 4.2, a); el(c, 9.4, 8.8, 7, 6.3, b); el(c, 14, 11, 3.6, 3.3, b); el(c, 7.4, 6.4, 3.7, 2.7, d); el(c, 12.5, 8.4, 1.9, 1.3, d); } }); };
  const floorSpr = px => { px = Math.max(8, Math.ceil(px / 8) * 8); return cached('f' + px, px, px, c => { const g = c.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2); g.addColorStop(0, 'rgba(38,96,70,.75)'); g.addColorStop(.6, 'rgba(38,96,70,.6)'); g.addColorStop(1, 'rgba(38,96,70,0)'); c.fillStyle = g; c.fillRect(0, 0, px, px); }); };
  const stump = (c, x, y, s) => { el(c, x, y + s * .3, s, s * .45, 'rgba(30,20,50,.28)'); c.fillStyle = '#7a4a3a'; c.fillRect(x - s * .75, y - s * .3, s * 1.5, s * .6); el(c, x, y - s * .3, s * .75, s * .36, '#e8c48a'); };

  const home = (c, x, y, w, h, roof) => { pth(c, `M${x} ${y}v${-h}h${w}v${h}z`, '#f0dcb8'); pth(c, `M${x + w * .62} ${y}v${-h}h${w * .38}v${h}z`, '#cfae8d'); pth(c, `M${x - 1.6} ${y - h + .6}L${x + w * .5} ${y - h - w * .62}L${x + w + 1.6} ${y - h + .6}Z`, roof); pth(c, `M${x + w * .5} ${y - h - w * .62}L${x + w + 1.6} ${y - h + .6}H${x + w * .62}Z`, 'rgba(58,20,40,.28)'); pth(c, `M${x + w * .24} ${y}v${-h * .55}h${w * .26}v${h * .55}z`, '#5b3040'); };
  const ICON = {
    grove: (c, n) => { for (const x of n > 1 ? [9, 31] : n ? [31] : []) { pth(c, `M${x - 1.5} 34v-9h3v9z`, '#8a5a3c'); el(c, x, 21, 6.5, 6.5, '#4f8a45'); el(c, x - 1.5, 19, 4, 3.6, '#a4c85c'); }
      pth(c, 'M15 36Q17.5 32 17.5 24h5.5Q23 32 26 36Q20 34 15 36Z', '#8a5a3c'); el(c, 20, 15, 12.5, 10.5, '#3f7a45'); el(c, 11, 18, 6.5, 5.5, '#3f7a45'); el(c, 29, 18, 6.5, 5.5, '#3f7a45'); el(c, 18.5, 13, 10.5, 8.5, '#7fae4a'); el(c, 15, 9.5, 6, 4.2, '#c3da73'); el(c, 24, 14, 3, 2, '#c3da73'); el(c, 20.2, 28, 2, 2.7, '#ffd873'); for (const [x, y] of [[13, 16], [20, 18.5], [27, 17], [22, 9]]) el(c, x, y, 1.4, 1.4, '#fff1a8'); },
    city: (c, n) => { if (n > 1) { home(c, 24, 27, 9, 12, '#a34a3a'); home(c, 5, 27, 9, 8, '#c4633f'); } if (n) home(c, 23, 34, 11, 8, '#c4633f'); home(c, n > 1 ? 11 : 7, 35, 13, 11, '#d8743f'); if (n > 1) { pth(c, 'M16 15V8h3v7z', '#8f6a5a'); el(c, 18, 5.5, 2.6, 2, 'rgba(120,100,130,.8)'); } stump(c, 34, 35, 3.6); },
    clan: (c, n) => { pth(c, 'M2 35Q3 22 11 17L15 10L20 15L27 9L31 18Q38 24 38 35Z', '#7d6b74'); pth(c, 'M27 9L31 18Q38 24 38 35H28Q31 22 24 13Z', '#594a5c'); pth(c, 'M11 35Q11 21 20 21Q29 21 29 35Z', '#2a1630'); el(c, 17, 29, 1.7, 1.9, '#ffd84a'); el(c, 23, 29, 1.7, 1.9, '#ffd84a'); pth(c, 'M8 22V7', 0, '#4a2c30', 1.8); pth(c, 'M8 7L17 9.5L8 13Z', '#d8483a'); if (n > 1) { pth(c, 'M34 23V11', 0, '#4a2c30', 1.8); pth(c, 'M34 11L26.5 13L34 16Z', '#d8483a'); } },
    hold: (c, n) => { pth(c, 'M2 35L7 17L13 13L18 4L25 8L32 16L38 35Z', '#9c93ad'); pth(c, 'M18 4L25 8L32 16L38 35H27L24 16Z', '#6c6484'); pth(c, 'M10 35V23Q20 12 30 23V35Z', '#e0b45c'); pth(c, 'M12.5 35V24Q20 16 27.5 24V35Z', '#4a3658'); pth(c, 'M20 19V35M16 27h1.5M22.5 27h1.5', 0, '#e0b45c', 1.5); if (n > 1) { el(c, 8, 32, 2, 2.4, '#ffd873'); el(c, 32, 32, 2, 2.4, '#ffd873'); } },
    me: c => { pth(c, 'M13 37Q17 32 16.5 22h7Q23 32 27 37Q20 34 13 37Z', '#9a6350'); el(c, 20, 14, 14, 11.5, '#c9702f'); el(c, 10, 18, 7, 6, '#c9702f'); el(c, 30, 18, 7, 6, '#c9702f'); el(c, 18, 12, 11.5, 9, '#ffb84d'); el(c, 14, 8, 6.5, 4.5, '#ffe89a'); pth(c, 'M20 22C12 17 14 11 17 12c2 0 3 2 3 2 0 0 1-2 3-2 3-1 5 5-3 10z', '#e23d4c'); },
    beast: c => { pth(c, 'M5 33C4 20 12 9 22 9C31 9 36 15 36 21C36 26 31 28 27 26L30 33L22 28Q16 27 15 33Z', '#6d3f86'); pth(c, 'M22 9L25 2L28 10M14 12L13 4L20 9', '#8f5cab'); el(c, 27, 17, 2.6, 3, '#ffe08a'); el(c, 27.6, 17, 1, 2, '#2a1630'); pth(c, 'M25 26l2-3 2 3 2-3 2 2', 0, CREAM, 1.5); },
    r_grove: c => { el(c, 20, 35, 14, 3, 'rgba(30,20,50,.35)'); pth(c, 'M14 36Q17 30 16 20L13 13L18 17L19 8L22 17L27 11L24 21Q23 30 27 36Q20 33 14 36Z', '#4b3a4e'); pth(c, 'M20 34Q21 24 20.5 18L22 17L27 11L24 21Q23 30 27 36Z', '#33253a'); stump(c, 32, 34, 3); stump(c, 8, 34, 3); },
    r_city: c => { el(c, 20, 35, 16, 3, 'rgba(30,20,50,.35)'); pth(c, 'M6 35V21L10 24V18L15 22V27L19 25V35Z', '#a3949c'); pth(c, 'M23 35V25L27 28L29 17L33 20V35Z', '#82717f'); pth(c, 'M9 35v-6h4v6zM27 33v-3h3v3z', '#3f2d45'); pth(c, 'M4 36L16 32M20 36L35 33', 0, '#5b3f45', 2); }
  };
  ICON.r_clan = ICON.r_hold = c => { el(c, 20, 35, 16, 3, 'rgba(30,20,50,.35)'); pth(c, 'M3 35L8 23L15 18L18 24L24 15L31 21L37 35Z', '#8b7d90'); pth(c, 'M24 15L31 21L37 35H27Z', '#6a5c70'); pth(c, 'M12 35L15 27L20 30L25 26L28 35Z', '#33253a'); pth(c, 'M10 34L22 29M18 35L29 30', 0, '#574a5c', 2.2); };
  function icon(kind, n, px, halo) { px = Math.ceil(px); return cached(`i${kind}${n}_${px}${halo ? 'h' : ''}`, px * 1.2, px * 1.2, (c, W) => { const k = px / 40, d = () => (ICON[kind] || ICON.city)(c, n);
      if (halo) { const t = mk(W, W), q = t.getContext('2d'); q.lineCap = q.lineJoin = 'round'; q.translate(px * .1, px * .1); q.scale(k, k); (ICON[kind] || ICON.city)(q, n); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = halo; q.fillRect(0, 0, W, W); const o = 1.7 * k; for (let a = 0; a < 12; a++) c.drawImage(t, Math.cos(a / 12 * TAU) * o, Math.sin(a / 12 * TAU) * o); }
      c.translate(px * .1, px * .1); c.scale(k, k); d(); }); }
  const sizeOf = (s, y) => { const g = clamp((y - s.born) / 350, .15, 1), p = (s.pop || 60) * g, k = s.k === 'city' ? [250, 1100] : [45, 130]; return p > k[1] ? 2 : p > k[0] ? 1 : 0; };

  /* ---------- Рисование карты ---------- */
  function view(cw, ch, X, foc) { const fit = Math.min(cw / X.w, ch / X.h), s = foc ? clamp(Math.min(cw, ch) / (foc.r * 2), fit, fit * 6) : fit, x = foc ? foc.x : X.w / 2, y = foc ? foc.y : X.h / 2; return clampView({ cw, ch, s, fit, ox: cw / 2 - x * s, oy: ch / 2 - y * s }, X); }
  function clampView(v, X) { const f = (o, c, m) => m <= c ? (c - m) / 2 : clamp(o, c - m, 0); v.ox = f(v.ox, v.cw, X.w * v.s); v.oy = f(v.oy, v.ch, X.h * v.s); return v; }
  function paintLand(c, S, v, dens, D, from, to) { /* from..to: порция деревьев, чтобы первый кадр не был долгим; from === -1 только земля */
    const w = S.w, h = S.h, s = v.s * D, ox = v.ox * D, oy = v.oy * D, W = c.canvas.width, H = c.canvas.height;
    c.setTransform(1, 0, 0, 1, 0, 0); if (!(from >= 0)) { c.clearRect(0, 0, W, H); c.fillStyle = SEA; c.fillRect(ox, oy, w * s, h * s); }
    if (!S.ready || !S.base) return; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = s < PX * .5 ? 'medium' : 'low';
    const sx = clamp(-ox / s, 0, w), sy = clamp(-oy / s, 0, h), sw = Math.min(w, (W - ox) / s) - sx, sh = Math.min(h, (H - oy) / s) - sy; if (sw <= 0 || sh <= 0) return;
    if (!(from >= 0)) c.drawImage(S.base, sx * PX, sy * PX, sw * PX, sh * PX, ox + sx * s, oy + sy * s, sw * s, sh * s); if (from === -1) return;
    c.save(); c.beginPath(); c.rect(ox, oy, w * s, h * s); c.clip();
    const fl = floorSpr(s * 2.1), fs = s * 2.1;
    if (!from) for (let y = Math.max(0, sy - 1 | 0); y < Math.min(h, sy + sh + 1); y++) for (let x = Math.max(0, sx - 1 | 0); x < Math.min(w, sx + sw + 1); x++) { const d = dens[x + y * w]; if (d > .1) { c.globalAlpha = Math.min(1, d * .5); c.drawImage(fl, ox + (x + .5) * s - fs / 2, oy + (y + .5) * s - fs / 2, fs, fs); } }
    c.globalAlpha = 1; const x0 = sx - 1, x1 = sx + sw + 1, y0 = sy - .5, y1 = sy + sh + 1.5;
    const T4 = [0, 1, 2, 3].map(q => treeSpr(q, s * 1.1));
    for (let i = from || 0, n = Math.min(S.trees.length, to || 1e9); i < n; i++) { const t = S.trees[i]; if (t.x < x0 || t.x > x1 || t.y < y0 || t.y > y1) continue; const d = dens[t.i], g = clamp((d - (t.k ? t.k === 1 ? 1.05 : 1.45 : .12)) / .4, 0, 1);
      if (g > 0) { const z = s * 1.02 * t.z * (.45 + .55 * g); c.drawImage(T4[t.v], ox + t.x * s - z / 2, oy + t.y * s - z * 1.1, z, z * 1.25); }
      else if (!t.k && t.r < .42 && S.f0[t.i] && d < .1) stump(c, ox + t.x * s, oy + t.y * s, s * .15); }
    c.restore();
  }
  const font = (px, d) => `700 ${px * d}px Philosopher, Georgia, serif`;
  function paintSigns(c, X, S, v, year, o, D, t) {
    const z = v.s / v.fit, k = clamp(.82 + (v.cw - 300) / 900, .82, 1.1) * (1 + Math.min(1.1, (z - 1) * .28)) * (o.icon || 1), P = (x, y) => [v.ox + (x + .5) * v.s, v.oy + (y + .5) * v.s], hits = [], box = arr(o.avoid).map(b => [b[0] < 0 ? v.cw + b[0] : b[0], b[1], b[2], b[3]]);
    c.setTransform(D, 0, 0, D, 0, 0); c.save(); c.beginPath(); c.rect(v.ox, v.oy, X.w * v.s, X.h * v.s); c.clip();
    const seen = p => p[0] > -30 && p[1] > -30 && p[0] < v.cw + 30 && p[1] < v.ch + 40, L = [];
    const put = (img, x, y, a) => { const w = img.width / D, h = img.height / D; c.globalAlpha = a == null ? 1 : a; c.drawImage(img, x - w / 2, y - h * .72, w, h); c.globalAlpha = 1; };
    const list = X.sites.filter(s => s.born <= year).map(s => ({ s, live: alive(s, year), p: P(s.x, s.y) })).filter(q => seen(q.p)).sort((a, b) => a.live - b.live || a.p[1] - b.p[1]);
    for (const q of list) { const n = q.live ? sizeOf(q.s, year) : 0, base = (q.live ? 23 + n * 5 : 19) * k, sel = o.sel === q.s.id; q.r = base / 2;
      if (sel) { c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.beginPath(); c.ellipse(q.p[0], q.p[1], base * .8, base * .8, 0, 0, TAU); c.stroke(); }
      put(icon(q.live ? q.s.k : 'r_' + q.s.k, n, base * D, q.live ? CREAM : ''), q.p[0], q.p[1], q.live ? 1 : .88);
      hits.push({ t: 'site', id: q.s.id, x: q.p[0], y: q.p[1] - base * .15, r: base * .6, live: q.live }); box.push([q.p[0] - base * .5, q.p[1] - base * .72, base, base]);
      L.push({ n: cap(arr(q.s.nm)[0]), p: q.p, r: base / 2, w: (sel ? 1e6 : 0) + (q.live ? 1000 : -500) + (q.s.pop || 0) * (q.s.k === 'city' ? .2 : 1), live: q.live, sz: (sel ? 14.5 : q.live ? 12.5 : 11.5) * Math.min(1.25, .94 + z * .06), show: sel || q.live || z > 1.7 }); }
    // чудовище видно, только пока не спит, и там, где его видели последним
    const B = X.beasts.filter(b => b.born <= year && (!b.dead || b.dead > year) && !(b.lull && b.lull <= year)).map(b => { let e = null; for (const i of arr(b.ev)) { const q = X.ev[i]; if (q && q.y <= year) e = q; } return e && e.k !== 'beastSleep' && e.x >= 0 ? { ...b, x: e.x, y: e.py } : null; }).filter(Boolean); if (o.beasts !== false) for (const b of B) { const p = P(b.x, b.y); if (!seen(p)) continue; const r = 21 * k; put(icon('beast', 0, r * D, '#e9d3f5'), p[0], p[1]); box.push([p[0] - r / 2, p[1] - r * .72, r, r]); hits.push({ t: 'beast', id: b.id, x: p[0], y: p[1] - 3, r: r * .55, live: true }); L.push({ n: nm(b), p, r: r / 2, w: o.selB === b.id ? 2e6 : 200, live: true, col: '#4e1f63', sz: 11.5, show: z > 1.35 || o.selB === b.id }); }
    if (X.me && o.me !== false && year >= X.now - 1) { const p = P(X.me.x, X.me.y), r = 36 * k; if (t != null) { c.strokeStyle = `rgba(255,125,92,${1 - t})`; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], r * (.5 + t * .7), 0, TAU); c.stroke(); } put(icon('me', 0, r * D, '#fff6dc'), p[0], p[1]); box.push([p[0] - r / 2, p[1] - r * .72, r, r]); hits.push({ t: 'me', id: 0, x: p[0], y: p[1], r: r * .6, live: true }); L.push({ n: X.me.nm ? nm(X.me) : 'Ваша роща', p, r: r / 2, w: 9e5, live: true, col: '#a02f1c', sz: 14.5, show: true }); }
    let mark = o.mark; if (typeof mark === 'number') mark = mark >= 0 ? { x: mark % X.w, y: mark / X.w | 0 } : null;
    if (mark) { const p = P(mark.x, mark.y), g = t == null ? .4 : t; c.lineWidth = 3; c.strokeStyle = '#ff7d5c'; c.beginPath(); c.arc(p[0], p[1], 15, 0, TAU); c.stroke(); c.strokeStyle = `rgba(255,224,138,${1 - g})`; c.beginPath(); c.arc(p[0], p[1], 15 + g * 15, 0, TAU); c.stroke(); el(c, p[0], p[1], 3.5, 3.5, '#ff7d5c'); }
    if (year >= X.now - 1) for (const q of arr(o.routes)) { const a = P(X.me.x, X.me.y), b = P(q.x, q.y); c.lineCap = 'round'; c.setLineDash([2, 9]); for (const [lw, cl] of [[7, 'rgba(48,20,58,.55)'], [3.5, '#ffe08a']]) { c.lineWidth = lw; c.strokeStyle = cl; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } c.setLineDash([]); }
    for (const q of year >= X.now - 1 ? arr(o.pins) : []) { const p = P(q.x, q.y), r = q.sel ? 17 : 14, y = p[1] - r * 1.5; el(c, p[0], p[1], r * .5, r * .2, 'rgba(30,14,40,.4)'); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] - r * .3, p[1] - r * .55, p[0] - r * .87, y + r * .5); c.arc(p[0], y, r, Math.PI * .84, Math.PI * .16); c.quadraticCurveTo(p[0] + r * .3, p[1] - r * .55, p[0], p[1]); c.closePath(); c.lineWidth = 5; c.strokeStyle = CREAM; c.stroke(); c.fillStyle = q.sel ? '#ff7d5c' : INK; c.fill(); c.fillStyle = q.sel ? '#331020' : CREAM; c.font = font(q.sel ? 20 : 17, 1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.n, p[0], y + 1); box.push([p[0] - r, y - r, r * 2, r * 2.6]); hits.push({ t: 'pin', id: q.id, x: p[0], y, r: r + 6, live: true, top: 1 }); }
    c.restore();
    /* подписи: важные первыми, каждая ищет свободное место вокруг значка */
    if (o.labels !== false) { c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      for (const g of X.reg) { const p = P(g.x, g.y); if (seen(p)) L.push({ n: nm(g), p, r: 0, w: -1000 - g.id, reg: true, live: true, sz: clamp(11.5 * Math.min(1.4, .9 + z * .1), 10, 16), show: z > 1.25 || v.cw > 560 }); }
      const hit = (x, y, w, h, own) => x < 3 || y < 3 || x + w > v.cw - 3 || y + h > v.ch - 3 || box.some(b => b !== own && x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]);
      for (const l of L.sort((a, b) => b.w - a.w)) { if (!l.show) continue; c.font = (l.reg ? 'italic ' : '') + font(l.sz, 1); const w = c.measureText(l.n).width + 4, h = l.sz * 1.15, [x, y] = l.p, r = l.r;
        const at = (l.reg ? [[-w / 2, -h / 2], [-w / 2, h], [-w / 2, -h * 2]] : [[-w / 2, r * .62], [-w / 2, -r * 1.5 - h], [r + 1, -h * .7], [-r - w - 1, -h * .7], [r * .3, r * .5], [-w - r * .3, r * .5]]).find(q => !hit(x + q[0], y + q[1], w, h)); if (!at) continue;
        const X0 = x + at[0], Y0 = y + at[1]; box.push([X0, Y0, w, h]); c.globalAlpha = l.reg ? .78 : l.live ? 1 : .85; c.lineWidth = l.reg ? 2.5 : 3.5; c.strokeStyle = l.reg ? 'rgba(251,241,228,.8)' : 'rgba(251,241,228,.93)'; c.strokeText(l.n, X0 + 2, Y0 + h / 2); c.fillStyle = l.col || (l.live ? INK : '#6a5470'); c.fillText(l.n, X0 + 2, Y0 + h / 2); c.globalAlpha = 1; } }
    return hits;
  }
  const waiting = (c, D, w, h) => { c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = '#d3bfd2'; c.font = font(18, 1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Рисуем карту…', w / 2, h / 2); };
  const densOf = (X, y) => { const a = call('at', null, X.W, clamp(Math.round(y), 1, X.now)); return a && a.f ? { f: a.f, wood: +a.wood || 0 } : { f: new Uint8Array(X.w * X.h), wood: 0 }; };

  /** Разовая отрисовка в любой canvas. opts: year, mark ({x,y} или индекс клетки), focus {x,y,r}, labels, pins, sel. */
  function drawMap(canvas, W, year, opts) {
    const o = opts || {}, X = data(W), S = getStatic(X), y = clamp(o.year || year || X.now, 1, X.now), D = Math.min(2, window.devicePixelRatio || 1);
    const go = () => { const w = canvas.clientWidth || canvas.width / D, h = canvas.clientHeight || canvas.height / D; canvas.width = w * D; canvas.height = h * D; const v = view(w, h, X, o.focus), c = canvas.getContext('2d'); if (!S.ready) { paintLand(c, S, v, [], D); waiting(c, D, w, h); return; } paintLand(c, S, v, densOf(X, y).f, D); paintSigns(c, X, S, v, y, o, D, null); };
    const tok = canvas._ewTok = {}; go(); if (!S.ready) S.cbs.push(() => { if (canvas._ewTok === tok) go(); });
  }

  /* ---------- Живая карта: щипок, перетаскивание, время ---------- */
  const FXC = { groveBurn: '#ff5a3c', cityBurn: '#ff5a3c', clanBurn: '#ff5a3c', war: '#ff5a3c', warLose: '#ff5a3c', groveBeast: '#b86be0', beastRaid: '#b86be0', beastWake: '#b86be0', demon: '#b86be0' };
  class Live {
    constructor(host, X, o) {
      this.X = X; this.o = o; o.avoid = [[-56, 4, 56, 102]]; if (o.legend) o.avoid.push([4, 4, 80, 50]); this.S = getStatic(X); this.host = host; this.year = clamp(o.year || X.now, 1, X.now); this.dead = false; this.fx = []; this.pt = new Map(); this.memo = new Map();
      const cv = this.cv = document.createElement('canvas'); cv.className = 'ew-cv'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.label || 'Карта мира'); host.prepend(cv); this.lay = mk(1, 1); this.D = Math.min(2, window.devicePixelRatio || 1);
      this.dens = new Float32Array(X.w * X.h); this.goal = this.dens; this.first = true;
      this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host); this.size();
      if (!this.S.ready) this.S.cbs.push(() => { this.land = true; this.setYear(this.year); this.kick(); }); else this.setYear(this.year);
      cv.addEventListener('pointerdown', e => this.down(e)); cv.addEventListener('pointermove', e => this.move(e)); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => this.up(e, k === 'pointerup'));
      cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0016), e.offsetX, e.offsetY); }, { passive: false });
      if (document.fonts && document.fonts.load) document.fonts.load('700 14px Philosopher', 'Роща').then(() => this.kick()).catch(() => {});
    }
    size() { if (this.intro >= 0) this.intro = 9e9; const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h || this.dead) return; const D = this.D, old = this.v; this.cv.width = this.lay.width = w * D; this.cv.height = this.lay.height = h * D;
      if (old && old.s > old.fit * 1.02 && !this.o.focus) { const x = (old.cw / 2 - old.ox) / old.s, y = (old.ch / 2 - old.oy) / old.s, n = view(w, h, this.X); n.s = Math.max(n.fit, old.s); n.ox = w / 2 - x * n.s; n.oy = h / 2 - y * n.s; this.v = clampView(n, this.X); } else this.v = view(w, h, this.X, this.o.focus);
      this.land = true; if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; } this.frame(performance.now()); }
    info(y) { y = clamp(Math.round(y), 1, this.X.now); let q = this.memo.get(y); if (!q) { if (this.memo.size > 40) this.memo.clear(); this.memo.set(y, q = densOf(this.X, y)); } return q; }
    setYear(y, play) { if (this.intro >= 0 && this.intro !== 9e9 && y !== this.year) { this.intro = 9e9; this.land = true; } const p = this.year; this.year = clamp(y, 1, this.X.now); if (this.S.ready) { this.play = !!play && !RM(); this.goal = this.info(this.play ? Math.round(this.year / 10) * 10 : this.year).f; if (this.first || RM()) { this.dens = Float32Array.from(this.goal); this.first = false; this.land = true; } else this.ease = true; }
      if (play && !RM()) for (const e of this.X.byY) { if (e.y > this.year) break; if (e.y > p && (e.w || 0) >= 3) { const q = this.X.pos(e); if (q && this.fx.length < 24) this.fx.push({ x: q.x, y: q.y, t: performance.now(), c: FXC[e.k] || '#ffe08a', r: 10 + e.w * 4 }); } }
      this.kick(); }
    kick() { if (!this.raf && !this.dead) this.raf = requestAnimationFrame(t => this.frame(t)); }
    frame(now) { this.raf = 0; if (this.dead || !this.v) return; const { v, D, S, X } = this, c = this.cv.getContext('2d'), T = performance.now();
      if (this.fly) { const f = this.fly, k = Math.min(1, (T - f.t) / 420), e = 1 - Math.pow(1 - k, 3); v.s = f.s0 + (f.s - f.s0) * e; const x = f.x0 + (f.x - f.x0) * e, y = f.y0 + (f.y - f.y0) * e; v.ox = v.cw / 2 - x * v.s; v.oy = v.ch * .5 - y * v.s; clampView(v, X); this.land = true; if (k >= 1) this.fly = null; }
      // пока история проигрывается, лес и подписи перерисовываются не каждый кадр, а в меру сил телефона
      const slow = this.play && !this.pt.size && !this.fly, due = !slow || !this.landT || T - this.landT > Math.min(320, 50 + this.landC * 2.5);
      if (this.ease && due) { let m = 0; const d = this.dens, g = this.goal, kq = slow ? .5 : .22; for (let i = 0; i < d.length; i++) { const q = g[i] - d[i]; if (q) { if (Math.abs(q) < .04) d[i] = g[i]; else { d[i] += q * kq; m = 1; } } } this.land = true; if (!m) this.ease = false; }
      if (S.ready && this.intro !== 9e9) { const c2 = this.lay.getContext('2d'), a = this.intro == null ? -1 : this.intro; if (a < 0) paintLand(c2, S, v, this.dens, D, -1); else paintLand(c2, S, v, this.dens, D, a, a + 450); this.intro = a < 0 ? 0 : a + 450; this.land = false; if (this.intro >= S.trees.length) this.intro = 9e9; }
      if (this.land) { const q = performance.now(); paintLand(this.lay.getContext('2d'), S, v, this.dens, D); this.land = false; this.landT = performance.now(); this.landC = this.landT - q; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height); c.drawImage(this.lay, 0, 0); if (!S.ready) { waiting(c, D, v.cw, v.ch); return; }
      this.fx = this.fx.filter(f => T - f.t < 1100); c.setTransform(D, 0, 0, D, 0, 0);
      for (const f of this.fx) { const k = (T - f.t) / 1100; c.globalAlpha = 1 - k; c.strokeStyle = f.c; c.lineWidth = 4 - k * 2; c.beginPath(); c.arc(v.ox + (f.x + .5) * v.s, v.oy + (f.y + .5) * v.s, f.r * (.4 + k), 0, TAU); c.stroke(); } c.globalAlpha = 1;
      if (this.intro !== 9e9) { this.kick(); return; }
      if (slow) { const q = performance.now(), g = this.sg = this.sg || mk(1, 1); if (g.width !== this.cv.width || g.height !== this.cv.height) { g.width = this.cv.width; g.height = this.cv.height; this.sgT = 0; }
        if (!this.sgT || q - this.sgT > Math.min(320, 60 + this.sgC * 4)) { const k = g.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, g.width, g.height); this.hits = paintSigns(k, X, S, v, this.year, this.o, D, null); this.sgT = performance.now(); this.sgC = this.sgT - q; }
        c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(g, 0, 0); }
      else { this.sgT = 0; this.hits = paintSigns(c, X, S, v, this.year, this.o, D, null); }
      if (this.fx.length || this.ease || this.fly || this.intro !== 9e9) this.kick(); }
    down(e) { if (this.intro >= 0) { this.intro = 9e9; this.land = true; } this.cv.setPointerCapture && this.cv.setPointerCapture(e.pointerId); this.fly = null; this.pt.set(e.pointerId, [e.offsetX, e.offsetY]); if (this.pt.size === 1) this.tap = [e.offsetX, e.offsetY]; else this.tap = null; }
    move(e) { const p = this.pt.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') this.cv.style.cursor = this.pick(e.offsetX, e.offsetY) ? 'pointer' : 'grab'; return; } const x = e.offsetX, y = e.offsetY, v = this.v;
      if (this.pt.size === 1) { if (this.tap && Math.hypot(x - this.tap[0], y - this.tap[1]) < 7) return; if (this.tap) { p[0] = x; p[1] = y; this.tap = null; } v.ox += x - p[0]; v.oy += y - p[1]; clampView(v, this.X); }
      else { const o = [...this.pt].find(q => q[0] !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(x - o[0], y - o[1]), mx = (x + o[0]) / 2, my = (y + o[1]) / 2; v.ox += mx - (p[0] + o[0]) / 2; v.oy += my - (p[1] + o[1]) / 2; this.zoom(b / (a || 1), mx, my); }
      p[0] = x; p[1] = y; this.land = true; this.kick(); }
    up(e, ok) { if (!this.pt.delete(e.pointerId)) return; if (ok && this.tap && this.o.onTap) this.o.onTap(this.pick(e.offsetX, e.offsetY)); this.tap = null; }
    pick(x, y) { let b = null, m = 1e9; for (const h of this.hits || []) { const d = Math.hypot(h.x - x, h.y - y), q = d - (h.top ? 30 : h.live ? 6 : 0); if (d < Math.max(22, h.r) && q < m) { m = q; b = h; } } return b; }
    zoom(k, x, y) { const v = this.v; if (!v) return; if (this.intro >= 0) this.intro = 9e9; if (x == null) { x = v.cw / 2; y = v.ch / 2; } const s = clamp(v.s * k, v.fit, v.fit * 6); v.ox = x - (x - v.ox) * s / v.s; v.oy = y - (y - v.oy) * s / v.s; v.s = s; clampView(v, this.X); this.land = true; this.kick(); }
    to(x, y, z) { const v = this.v; if (!v) return; if (this.intro >= 0) this.intro = 9e9; const s = clamp(z ? v.fit * z : v.s, v.fit, v.fit * 6); this.fly = { t: performance.now() - (RM() ? 1e4 : 0), s0: v.s, s, x0: (v.cw / 2 - v.ox) / v.s, y0: (v.ch / 2 - v.oy) / v.s, x: x + .5, y: y + .5 }; this.kick(); }
    kill() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.cv.remove(); }
  }

  /* ---------- Слой поверх игры ---------- */
  const SVG = { x: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" stroke-width="2.5"/></svg>', back: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 3l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>', play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2l12 8-12 8z"/></svg>', stop: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3h3.5v14H5zM11.5 3H15v14h-3.5z"/></svg>', plus: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14" stroke="currentColor" stroke-width="2.5"/></svg>', minus: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14" stroke="currentColor" stroke-width="2.5"/></svg>' };
  let cur = null;
  function layer(label, onEsc) {
    if (cur) cur.close(true); const prev = document.activeElement, root = document.createElement('div'); root.className = 'ew-root'; root.id = 'ew-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', label); root.tabIndex = -1; document.body.appendChild(root);
    const L = { root, off: [], close(silent) { if (cur !== L) return; cur = null; for (const f of L.off) f(); root.remove(); if (!silent && prev && prev.isConnected && prev.focus) prev.focus({ preventScroll: true }); } };
    const vis = e => e.offsetParent !== null && !e.disabled;
    /* на окне в фазе захвата: игра не должна ловить пробел и Escape, пока открыт слой */
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onEsc(); return; }
      if (e.key === 'Tab') { const f = [...root.querySelectorAll('button,input,summary,[tabindex="0"]')].filter(vis); if (f.length) { const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } }
      if (!root.contains(document.activeElement)) { root.focus({ preventScroll: true }); if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); e.stopPropagation(); } };
    window.addEventListener('keydown', key, true); root.addEventListener('keydown', e => e.stopPropagation()); L.off.push(() => window.removeEventListener('keydown', key, true));
    root.focus({ preventScroll: true }); return cur = L;
  }
  /* длинные списки: по 60 строк, дальше по мере прокрутки */
  function lazy(box, rootEl, items, row, onAdd) {
    let i = 0; const end = document.createElement('div'); end.className = 'ew-end'; box.appendChild(end);
    const add = () => { const h = []; const to = Math.min(items.length, i + 60); for (; i < to; i++) h.push(row(items[i], i)); end.insertAdjacentHTML('beforebegin', h.join('')); if (onAdd) onAdd(box); if (i >= items.length) { io && io.disconnect(); end.remove(); } };
    const io = items.length > 60 ? new IntersectionObserver(q => { if (q.some(e => e.isIntersecting)) { add(); if (i < items.length) { io.unobserve(end); io.observe(end); } } }, { root: rootEl, rootMargin: '500px' }) : null; add(); if (io && i < items.length) io.observe(end); return () => io && io.disconnect();
  }
  const pic = (kind, n, px) => { const D = Math.min(2, window.devicePixelRatio || 1), k = kind + n + px; pic.m = pic.m || {}; return pic.m[k] = pic.m[k] || icon(kind, n, px * D, CREAM).toDataURL(); };
  const img = (kind, n, px) => `<img class="ew-ic" src="${pic(kind, n, px)}" width="${px}" height="${px}" alt="">`;

  /* ---------- Прошлое одного эльфа ---------- */
  function lifeHtml(W, life, o) {
    const L = life || {}, all = arr(L.lines).map((l, i) => ({ l, i })), link = o && o.link; if (!all.length) return '<p class="ew-life-no">О прошлом ничего не известно.</p>';
    const top = new Set(all.slice().sort((a, b) => (b.l.w || 0) - (a.l.w || 0) || b.l.y - a.l.y).slice(0, 6).map(q => q.i));
    const row = ({ l }) => { const t = `<span class="ew-ly"><b>${esc(l.y)}</b><small>${l.age > 0 ? esc(years(l.age)) : 'рождение'}</small></span><span class="ew-lt">${esc(l.t)}</span>`; return `<li class="${(l.w || 0) >= 4 ? 'ew-big' : ''}">${link && l.ev >= 0 ? `<button class="ew-lb" data-act="go" data-t="ev" data-id="${+l.ev}">${t}</button>` : `<div class="ew-lb">${t}</div>`}</li>`; };
    const cmp = (a, b) => a.l.y - b.l.y || a.i - b.i, A = all.filter(q => top.has(q.i)).sort(cmp), B = all.filter(q => !top.has(q.i)).sort(cmp);
    return `<div class="ew-life"><ol>${A.map(row).join('')}</ol>${B.length ? `<details><summary>Подробнее: ещё ${B.length}</summary><ol>${B.map(row).join('')}</ol></details>` : ''}</div>`;
  }

  /* ---------- Главный экран ---------- */
  const TABS = [['map', 'Карта'], ['chron', 'Летопись'], ['folk', 'Народы'], ['ours', 'Наши']];
  const tabKey = t => (TABS.find(q => q[0] === t || q[1] === t) || TABS[0])[0];
  function open(W, opts) {
    const o = opts || {}, X = data(W), elves = arr(o.elves), lives = o.lives || (e => call('life', null, W, e));
    const L = layer('Мир и его история', () => stack.length ? closeSheet() : bye()), root = L.root; let live = null, tab = '', stop = null, stack = [], playing = 0, year = X.now, back = null;
    const bye = () => { L.close(); if (o.onClose) o.onClose(); };
    root.innerHTML = `<header class="ew-head"><h2>Мир</h2><div class="ew-tabs" role="tablist" aria-label="Разделы">${TABS.map(([k, n]) => `<button role="tab" id="ew-tab-${k}" data-act="tab" data-k="${k}" aria-controls="ew-body">${n}</button>`).join('')}</div><button class="ew-x" data-act="close" aria-label="Закрыть">${SVG.x}</button></header><main class="ew-body" id="ew-body" role="tabpanel"></main><section class="ew-sheet" id="ew-sheet" aria-labelledby="ew-sheet-t" hidden></section>`;
    const body = root.querySelector('.ew-body'), sheet = root.querySelector('.ew-sheet'), $ = q => root.querySelector(q);

    /* прошлое эльфов считаем по одному, чтобы не занимать кадр */
    const past = new Map(), marks = new Map(); let li = 0, tm = 0;
    const lifeOf = e => { if (!past.has(e)) { let l = null; try { l = lives(e); } catch (x) { console.error('ElfWorldUI: life', x); } past.set(e, l); if (l) for (const q of arr(l.lines)) if (q.ev >= 0) { const m = marks.get(q.ev); const v = { n: e.n, f: e.f, age: q.age, id: e.id }; m ? m.push(v) : marks.set(q.ev, [v]); } } return past.get(e); };
    const work = () => { const t = performance.now(); while (li < elves.length && performance.now() - t < 6) lifeOf(elves[li++]); if (li < elves.length) tm = setTimeout(work, 0); else { putMarks(root); if (tab === 'ours') ours(); } }; tm = setTimeout(work, 30);
    L.off.push(() => { clearTimeout(tm); if (live) live.kill(); if (stop) stop(); cancelAnimationFrame(playing); clearTimeout(playT); if (back) back(); });
    const markHtml = i => { const m = marks.get(i); if (!m) return ''; return m.slice(0, 2).map(v => `<i class="ew-mk">${esc(dative(v.n, v.f))} было ${years(v.age)}</i>`).join('') + (m.length > 2 ? `<i class="ew-mk">и ещё ${m.length - 2}</i>` : ''); };
    const putMarks = box => { for (const s of box.querySelectorAll('.ew-mks:empty')) s.innerHTML = markHtml(+s.dataset.i); };

    const evRow = e => `<div class="ew-evw"><button class="ew-ev${e.w >= 5 ? ' ew-w5' : e.w >= 4 ? ' ew-w4' : ''}" data-act="ev" data-id="${+e.i}" aria-expanded="false"><b>${esc(e.y)}</b><span>${esc(cap(e.t))}<span class="ew-mks" data-i="${+e.i}">${markHtml(e.i)}</span></span></button></div>`;
    const chip = (t, id, n, sub) => `<button class="ew-chip" data-act="go" data-t="${t}" data-id="${+id}">${esc(n)}${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
    const chips = e => { const h = [], u = new Set(); const add = (t, m, id) => { const q = m.get(id); if (q && !u.has(t + id)) { u.add(t + id); h.push(chip(t, id, nm(q))); } }; arr(e.s).forEach(i => add('site', X.site, i)); arr(e.p).forEach(i => add('fig', X.fig, i)); add('beast', X.beast, e.b); add('art', X.art, e.a); if (X.pos(e)) h.push(`<button class="ew-chip ew-chip-map" data-act="onmap" data-id="${+e.i}">Показать на карте</button>`); return h.length ? `<div class="ew-chips">${h.join('')}</div>` : ''; };
    const why = e => { const c = arr(call('chain', [], W, e.i)).filter(q => q && q.i !== e.i), li = q => `<li><b>${esc(q.y)}</b><span>${esc(cap(q.t))}</span></li>`; return `<div class="ew-why"><h4>Почему так вышло</h4>${c.length ? `<ol>${c.slice(0, 3).map(li).join('')}</ol>${c.length > 3 ? `<details><summary>Подробнее: ещё ${c.length - 3}</summary><ol>${c.slice(3).map(li).join('')}</ol></details>` : ''}` : '<p>Причина не записана.</p>'}${chips(e)}</div>`; };

    /* --- карточка-шторка --- */
    function go(t, id) { stack.push([t, id]); showSheet(); }
    function closeSheet() { stack = []; sheet.hidden = true; root.classList.remove('ew-sheeted'); if (sheetStop) sheetStop(); if (live) { live.o.sel = live.o.selB = null; live.kick(); } const f = sheetFrom; sheetFrom = null; if (f && f.isConnected) f.focus({ preventScroll: true }); else root.focus({ preventScroll: true }); }
    let sheetFrom = null, sheetStop = null;
    function showSheet() {
      if (sheet.hidden) sheetFrom = document.activeElement; const [t, id] = stack[stack.length - 1]; let title = '', sub = '', extra = '', evs = null, ic = '', loc = null; if (sheetStop) sheetStop(); sheetStop = null;
      const life2 = (q, a, b) => `${a} в ${esc(q.born)} году${q.dead ? `, ${b} в ${esc(q.dead)}` : ''}`;
      if (t === 'site') { const s = X.site.get(id); if (!s) { stack.pop(); return; } const K = KIND[s.k] || KIND.city, f = X.fig.get(s.lead), p = X.site.get(s.par); title = nm(s); ic = img(s.dead ? 'r_' + s.k : s.k, s.dead ? 0 : sizeOf(s, X.now), 52); evs = X.evOf('site', id); loc = s; const fm = s.ge === 'f';
        sub = `${K.one}. ${life2(s, fm ? 'Основана' : 'Основан', s.dead ? fm ? 'погибла' : 'погиб' : '')}.${s.dead ? '' : ` ${num(s.pop)} ${plural(Math.round(s.pop || 0), ...K.pop)}.`}`;
        extra = `<div class="ew-chips">${f ? chip('fig', f.id, nm(f), s.dead ? 'последний глава' : K.head.toLowerCase()) : ''}${p ? chip('site', p.id, nm(p), 'откуда вышли') : ''}</div>`; const end = s.dead && X.ev[s.end]; if (end) extra += `<p class="ew-fate">${esc(cap(end.t))}</p>`; }
      else if (t === 'fig') { const f = X.fig.get(id); if (!f) { stack.pop(); return; } const s = X.site.get(f.s); title = nm(f); evs = X.evOf('fig', id); sub = `${cap(RACE[f.race] || 'неизвестно кто')}. Год рождения ${esc(f.born)}${f.dead ? `, год смерти ${esc(f.dead)}. Возраст ${years(f.dead - f.born)}` : `. Жив${f.f ? 'а' : ''}, ${years(X.now - f.born)}`}.`; if (/[а-яё]/i.test(f.role || '')) sub += ' ' + esc(cap(f.role)) + '.'; if (s) extra = `<div class="ew-chips">${chip('site', s.id, nm(s), 'дом')}</div>`; }
      else if (t === 'beast') { const b = X.beast.get(id); if (!b) { stack.pop(); return; } title = nm(b); ic = img('beast', 0, 52); evs = X.evOf('beast', id); loc = b.x >= 0 ? b : null; sub = `${BEAST[b.k] || 'Чудовище'}. Впервые замечен${b.ge === 'f' ? 'а' : ''} в ${esc(b.born)} году. ${b.dead ? `Погиб${b.ge === 'f' ? 'ла' : ''} в ${esc(b.dead)} году.` : b.lull ? `С ${esc(b.lull)} года спит. Усыпили ваши эльфы.` : 'Не спит и опасен' + (b.ge === 'f' ? 'а' : '') + '.'}`; }
      else if (t === 'art') { const a = X.art.get(id); if (!a) { stack.pop(); return; } const f = X.fig.get(a.by), s = X.site.get(a.at); title = nm(a); evs = X.evOf('art', id); sub = `${ART[a.k] || 'Вещь'}. Год создания ${esc(a.made)}. ${a.lost ? 'След потерян.' : a.own ? 'Её вернули домой ваши эльфы.' : ''}`; extra = `<div class="ew-chips">${f ? chip('fig', f.id, nm(f), 'кто создал') : ''}${s && !a.lost ? chip('site', s.id, nm(s), 'где теперь') : ''}</div>`; }
      else if (t === 'pin') { const p = arr(o.pins).find(q => q.id === id); if (!p) { stack.pop(); return; } title = p.t; sub = esc(p.sub || ''); loc = p; evs = null; extra = `<p class="ew-fate">${esc(p.d || '')}</p><div class="ew-chips"><button class="ew-chip ew-chip-map" data-act="trek" data-v="${esc(p.key || '')}">${p.key ? 'Собрать отряд' : 'К отряду'}</button></div>`; }
      else if (t === 'me') { title = X.me && X.me.nm ? nm(X.me) : 'Ваша роща'; ic = img('me', 0, 52); sub = 'Здесь живут ваши эльфы.'; const m = arr(X.W.mine).map(q => typeof q === 'number' ? X.ev[q] : q).filter(q => q && q.t); evs = m; }
      else { const e = X.ev[id]; if (!e) { stack.pop(); return; } title = `${esc(e.y)} год`; const a = X.age(e.y); sub = a ? esc(a.n) : ''; extra = `<p class="ew-fate">${esc(cap(e.t))}<span class="ew-mks" data-i="${+e.i}">${markHtml(e.i)}</span></p>${why(e)}`; title = title.replace(/&amp;/g, '&'); }
      sheet.innerHTML = `<div class="ew-sh">${stack.length > 1 ? `<button data-act="pop" aria-label="Назад">${SVG.back}</button>` : ''}${ic}<h3 id="ew-sheet-t" tabindex="-1">${esc(title)}</h3><button data-act="sx" aria-label="Закрыть карточку">${SVG.x}</button></div><div class="ew-sb" tabindex="-1"><p class="ew-sub">${sub}</p>${extra}${loc && tab !== 'map' ? `<div class="ew-chips"><button class="ew-chip ew-chip-map" data-act="site-map">Показать на карте</button></div>` : ''}${evs ? evs.length > 6 ? `<details class="ew-gone"><summary>Подробнее: вся история (${evs.length})</summary><div class="ew-hist"></div></details>` : `<h4 class="ew-hh">История</h4><div class="ew-hist"></div>` : ''}</div>`;
      sheet.hidden = false; root.classList.add('ew-sheeted'); const sb = sheet.querySelector('.ew-sb'); if (evs) { const box = sheet.querySelector('.ew-hist'); if (evs.length) sheetStop = lazy(box, sb, evs, evRow); else box.innerHTML = '<p class="ew-empty">Записей об этом нет.</p>'; }
      sheet.querySelector('h3').focus({ preventScroll: true }); if (live) { live.o.sel = t === 'site' ? id : null; live.o.selB = t === 'beast' ? id : null; if (loc) nudge(loc); live.kick(); }
    }
    /* на телефоне шторка закрывает низ: поднимаем выбранное место в видимую часть */
    const nudge = p => { if (!live || !live.v) return; const v = live.v, sy = v.oy + (p.y + .5) * v.s, r = live.host.getBoundingClientRect(), vis = Math.min(v.ch, sheet.getBoundingClientRect().top - r.top), narrow = root.clientWidth < 900, sx = v.ox + (p.x + .5) * v.s; if (narrow ? sy > vis - 40 || sy < 40 || sx < 10 || sx > v.cw - 10 : sx < 0 || sy < 0 || sx > v.cw || sy > v.ch) { const z = Math.max(2.2, v.s / v.fit); live.to(p.x, narrow ? p.y + (v.ch / 2 - vis / 2) / (v.fit * z) : p.y, z); } };

    /* --- карта --- */
    let playT = 0, lastEv = null, lastAt = 0;
    const w1 = () => live.w1 || (live.w1 = live.info(1).wood || 0);
    const headline = y => { let b = null, m = -1e9; for (const e of X.byY) { if (e.y < y - 18) continue; if (e.y > y + 4) break; const q = (e.w || 0) * 12 - Math.abs(e.y - y); if (q > m) { m = q; b = e; } } return b; };
    function map() {
      const n = X.ages.length, seg = n ? X.ages.map((a, i) => { const f = q => ((clamp(q, 1, X.now) - 1) / Math.max(1, X.now - 1) * 100).toFixed(2) + '%', c = i % 2 ? '#7a4f8c' : '#5c3a6b'; return `${c} ${f(a.a)},${c} ${f(i < n - 1 ? X.ages[i + 1].a : X.now)}`; }).join(',') : '#5c3a6b,#5c3a6b';
      const leg = [['grove', 1, 'роща'], ['city', 1, 'город людей'], ['clan', 1, 'клан гоблинов'], ['hold', 1, 'город гномов'], ['beast', 0, 'чудовище'], ['r_city', 0, 'руины']].concat(X.me ? [['me', 0, 'ваша роща']] : []);
      body.innerHTML = `<div class="ew-map"><div class="ew-cvw"><div class="ew-zoom"><button data-act="zi" aria-label="Приблизить">${SVG.plus}</button><button data-act="zo" aria-label="Отдалить">${SVG.minus}</button></div><button class="ew-legb" data-act="leg" aria-expanded="false" aria-controls="ew-leg">Знаки</button>${o.onTrek ? `<button class="ew-legb ew-trek" data-act="trek" data-v="">Походы${arr(o.routes).length ? ': отряд в пути' : ''}</button>` : ''}</div>
        <div class="ew-side"><div class="ew-time"><div class="ew-now"><b class="ew-year"></b><span class="ew-wood"><span class="ew-woodt"></span><i class="ew-woodb"><i></i></i></span></div><div class="ew-age"><b></b><span></span></div>
        <div class="ew-ctl"><button class="ew-play" data-act="play"></button><input class="ew-rng" type="range" min="1" max="${X.now}" step="1" value="${Math.round(year)}" aria-label="Год" style="--ew-seg:linear-gradient(90deg,${seg})"></div><button class="ew-headl" data-act="headl"></button></div>
        <div class="ew-leg" id="ew-leg"><h4>Знаки на карте</h4><ul>${leg.map(q => `<li>${img(q[0], q[1], 30)}${q[2]}</li>`).join('')}<li><canvas class="ew-legt" width="60" height="60"></canvas>лес</li><li><canvas class="ew-legs" width="60" height="60"></canvas>был лес</li>${arr(o.pins).length ? '<li><b style="display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#fbf1e4;color:#2e1a38;margin-right:8px;flex:none">1</b>цель похода</li>' : ''}</ul></div></div></div>`;
      const g = $('.ew-legt').getContext('2d'); g.drawImage(treeSpr(0, 36), 2, 8); g.drawImage(treeSpr(1, 36), 26, 12); stump($('.ew-legs').getContext('2d'), 30, 32, 13);
      live = new Live($('.ew-cvw'), X, { year, legend: root.clientWidth < 900, pins: o.pins, routes: o.routes, label: 'Карта мира. Поселения перечислены на вкладке «Народы».', onTap: h => { if (!h) { if (stack.length) closeSheet(); return; } pause(); stack = []; go(h.t, h.id); } });
      const r = $('.ew-rng'); r.addEventListener('input', () => { pause(); setY(+r.value); }); btn(); setY(year);
    }
    function setY(y, play) { year = clamp(y, 1, X.now); if (!live) return; live.setYear(year, play); const Y = Math.round(year), r = $('.ew-rng'); if (+r.value !== Y) r.value = Y; r.setAttribute('aria-valuetext', Y + ' год'); $('.ew-year').textContent = Y + ' год';
      const paint = () => { if (!live || !live.S.ready) return; const p = w1() ? Math.round(clamp(live.info(year).wood / w1(), 0, 1) * 100) : 0; $('.ew-woodt').textContent = `Леса осталось ${p}%`; $('.ew-woodb i').style.width = p + '%'; }; if (live.S.ready) paint(); else live.S.cbs.push(paint);
      const a = X.age(Y), A = $('.ew-age'); if (A.dataset.n !== (a ? a.n : '')) { A.dataset.n = a ? a.n : ''; A.firstChild.textContent = a ? a.n : 'Безымянные годы'; A.lastChild.textContent = a ? a.d : ''; }
      const t = performance.now(); let e = headline(Y); if (play && lastEv && t - lastAt < 1300 && Y - lastEv.y < 140) e = lastEv; if (e !== lastEv || !$('.ew-headl').firstChild) { lastEv = e; lastAt = t; const h = $('.ew-headl'); h.disabled = !e; h.innerHTML = e ? `<b>${esc(e.y)}</b><span>${esc(cap(e.t))}</span>` : '<span>В эти годы ничего важного не случилось.</span>'; } }
    const btn = () => { const b = $('.ew-play'); if (b) { b.innerHTML = playing ? SVG.stop + '<span>Стоп</span>' : SVG.play + '<span>Показать</span>'; b.classList.toggle('ew-on', !!playing); } };
    const pause = () => { if (!playing) return; cancelAnimationFrame(playing); clearTimeout(playT); playing = 0; lastEv = null; btn(); if (live) setY(year); };
    function play() { if (playing) return pause(); if (stack.length) closeSheet(); if (year >= X.now - 1) { live.first = true; setY(1); } lastEv = null; const span = 38000 / Math.max(1, X.now);
      if (RM()) { const st = () => { setY(year + X.now / 40, true); if (year >= X.now) return pause(); playT = setTimeout(st, 900); }; playing = -1; btn(); playT = setTimeout(st, 500); return; }
      let t0 = performance.now(); const st = () => { const t = performance.now(); const dt = Math.min(100, t - t0); t0 = t; setY(year + dt / span, true); if (year >= X.now) return pause(); playing = requestAnimationFrame(st); }; playing = requestAnimationFrame(st); btn(); }

    /* --- летопись --- */
    let allEv = false, race = '';
    const raceOf = e => { const r = new Set(); for (const i of arr(e.s)) { const s = X.site.get(i); if (s && KIND[s.k]) r.add(KIND[s.k].race); } for (const i of arr(e.p)) { const f = X.fig.get(i); if (f) r.add(f.race); } if (e.b >= 0) r.add('beast'); if (EVRACE[e.k]) r.add(EVRACE[e.k]); return r; };
    function chron(keep) {
      if (!keep) body.innerHTML = `<div class="ew-chr"><div class="ew-flt"><div class="ew-seg" role="group" aria-label="Подробность"><button data-act="all" data-v="0">Главное</button><button data-act="all" data-v="1">Всё</button></div><div class="ew-fr" role="group" aria-label="Народ">${[['', 'Все'], ['elf', 'Эльфы'], ['man', 'Люди'], ['gob', 'Гоблины'], ['dwa', 'Гномы'], ['beast', 'Чудовища']].map(q => `<button data-act="race" data-v="${q[0]}">${q[1]}</button>`).join('')}</div></div><div class="ew-list" tabindex="-1"></div></div>`;
      for (const b of root.querySelectorAll('[data-act=all]')) b.setAttribute('aria-pressed', String(!!+b.dataset.v === allEv)); for (const b of root.querySelectorAll('[data-act=race]')) b.setAttribute('aria-pressed', String(b.dataset.v === race));
      if (stop) stop(); const box = $('.ew-list'); box.innerHTML = '<div class="ew-col"></div>'; box.scrollTop = 0; const l = [], src = X.byY; let ag; for (let i = src.length - 1; i >= 0; i--) { const e = src[i]; if (!allEv && (e.w || 0) < 3 || race && !raceOf(e).has(race)) continue; const a = X.age(e.y); if (a !== ag) { ag = a; l.push({ age: a }); } l.push(e); }
      if (!l.length) { box.firstChild.innerHTML = `<p class="ew-empty">${X.ev.length ? 'Таких записей нет.' : 'Летопись пуста. Событий ещё не было.'}</p>`; return; }
      stop = lazy(box.firstChild, box, l, e => 'age' in e ? e.age ? `<div class="ew-ah"><h3>${esc(e.age.n)}</h3><small>${esc(e.age.a)}–${esc(e.age.b)}</small></div><p class="ew-ad">${esc(e.age.d)}</p>` : '<div class="ew-ah"><h3>Безымянные годы</h3></div>' : evRow(e));
    }

    /* --- народы --- */
    function folk() {
      const row = (t, id, ic, n, sub) => `<button class="ew-row" data-act="go" data-t="${t}" data-id="${+id}">${ic}<span><b>${esc(n)}</b><small>${sub}</small></span></button>`, S = [];
      for (const k in KIND) { const all = X.sites.filter(s => s.k === k), a = all.filter(s => !s.dead).sort((p, q) => (q.pop || 0) - (p.pop || 0)), d = all.filter(s => s.dead).sort((p, q) => q.dead - p.dead), K = KIND[k]; if (!all.length) continue;
        S.push([k, K.many, `<div class="ew-grid">${a.map(s => { const f = X.fig.get(s.lead); return row('site', s.id, img(k, sizeOf(s, X.now), 44), nm(s), `${num(s.pop)} ${plural(Math.round(s.pop || 0), ...K.pop)}, с ${esc(s.born)} года${f ? `<br>${K.head}: ${esc(nm(f))}` : ''}`); }).join('') || '<p class="ew-empty">Живых не осталось.</p>'}</div>${d.length ? `<details class="ew-gone"><summary>Погибшие: ${d.length}</summary><div class="ew-grid">${d.map(s => { const e = X.ev[s.end]; return row('site', s.id, img('r_' + k, 0, 44), nm(s), `${esc(s.born)}–${esc(s.dead)}${e ? '<br>' + esc(cap(e.t)) : ''}`); }).join('')}</div></details>` : ''}`, a.length]); }
      if (X.beasts.length) { const B = X.beasts.slice().sort((a, b) => (a.dead ? 1 : 0) - (b.dead ? 1 : 0) || b.born - a.born); S.push(['beast', 'Чудовища', `<div class="ew-grid">${B.map(b => row('beast', b.id, `<span class="${b.dead ? 'ew-dim' : ''}">${img('beast', 0, 44)}</span>`, nm(b), `${BEAST[b.k] || 'Чудовище'}, ${b.dead ? `${esc(b.born)}–${esc(b.dead)}` : `с ${esc(b.born)} года, на свободе`}`)).join('')}</div>`, B.filter(b => !b.dead).length]); }
      if (X.arts.length) S.push(['art', 'Знаменитые вещи и песни', `<div class="ew-grid">${X.arts.slice().sort((a, b) => a.lost - b.lost || a.made - b.made).map(a => { const s = X.site.get(a.at); return row('art', a.id, '', nm(a), `${ART[a.k] || 'Вещь'}, ${esc(a.made)} год. ${a.lost ? 'След потерян' : s ? 'Хранится: ' + esc(nm(s)) : a.own ? 'Вернули вы' : ''}`); }).join('')}</div>`, X.arts.length]);
      const short = { grove: 'Рощи', city: 'Города', clan: 'Кланы', hold: 'Гномы', beast: 'Чудовища', art: 'Вещи' };
      body.innerHTML = S.length ? `<div class="ew-chr"><nav class="ew-flt ew-fr" aria-label="Разделы народов">${S.map(s => `<button data-act="jump" data-v="${s[0]}">${short[s[0]]} <small>${s[3]}</small></button>`).join('')}</nav><div class="ew-list"><div class="ew-col ew-wide">${S.map(s => `<section class="ew-sec" data-s="${s[0]}"><h3>${s[1]}</h3>${s[2]}</section>`).join('')}</div></div></div>` : '<p class="ew-empty">В мире пока нет поселений.</p>';
    }

    /* --- наши --- */
    let openElf = null;
    const face = e => { try { if (typeof elfSpr === 'function' && e.look != null) return `<img class="ew-face" src="${elfSpr(e, 0).toDataURL()}" alt="">`; } catch (x) { /* без портрета */ } return ''; };
    function ours() {
      if (!elves.length) { body.innerHTML = '<p class="ew-empty">В роще пока нет эльфов.</p>'; return; } const l = elves.slice().sort((a, b) => b.age - a.age); if (openElf == null) openElf = l[0].id;
      const st = $('.ew-ours') ? $('.ew-list').scrollTop : 0; body.innerHTML = `<div class="ew-chr ew-ours"><div class="ew-list"><div class="ew-col">${l.map(e => { if (!past.has(e) && li < elves.length) return `<div class="ew-elf"><div class="ew-eh"><span><b>${esc(e.n)}</b><small>вспоминает…</small></span></div></div>`; const p = lifeOf(e) || {}, on = openElf === e.id, h = X.site.get(p.home);
        return `<div class="ew-elf"><button class="ew-eh" data-act="elf" data-id="${esc(e.id)}" aria-expanded="${on}">${face(e)}<span><b>${esc(e.n)}</b><small>${years(Math.floor(e.age || 0))}${p.born == null ? '' : p.born < 1 ? ', старше летописи' : `, ${e.f ? 'родилась' : 'родился'} в ${esc(p.born)} году`}</small>${p.sum ? `<em>${esc(p.sum)}</em>` : ''}</span></button>${on ? `<div class="ew-eb">${lifeHtml(W, p, { link: true })}${arr(p.gr).length ? `<h4 class="ew-hh">Не простит</h4><ul class="ew-gr">${p.gr.map(g => `<li><b>${g.w === 'goblin' ? 'Гоблинам' : 'Людям'}:</b> ${esc(g.r)}</li>`).join('')}</ul>` : ''}${h || arr(p.kin).length ? `<div class="ew-chips">${h ? chip('site', h.id, nm(h), 'родина') : ''}${arr(p.kin).map(i => X.fig.get(i)).filter(Boolean).map(f => chip('fig', f.id, nm(f), 'родня')).join('')}</div>` : ''}</div>` : ''}</div>`; }).join('')}</div></div></div>`; $('.ew-list').scrollTop = st;
    }

    function setTab(k) { pause(); if (live) { live.kill(); live = null; } if (stop) { stop(); stop = null; } if (stack.length) closeSheet(); tab = k; for (const b of root.querySelectorAll('[role=tab]')) { const on = b.dataset.k === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } body.setAttribute('aria-labelledby', 'ew-tab-' + k); body.scrollTop = 0; ({ map, chron, folk, ours })[k](); }
    $('.ew-tabs').addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const i = (TABS.findIndex(q => q[0] === tab) + d + 4) % 4; setTab(TABS[i][0]); $('#ew-tab-' + tab).focus(); } });
    root.addEventListener('click', ev => {
      const b = ev.target.closest('[data-act]'); if (!b || !root.contains(b)) return; const a = b.dataset.act, id = +b.dataset.id;
      if (a === 'tab') setTab(b.dataset.k); else if (a === 'close') bye(); else if (a === 'trek') { bye(); if (o.onTrek) o.onTrek(b.dataset.v); } else if (a === 'sx') closeSheet(); else if (a === 'pop') { stack.pop(); showSheet(); }
      else if (a === 'go') { if (!sheet.contains(b)) stack = []; go(b.dataset.t, id); }
      else if (a === 'ev') { const w = b.parentNode, on = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', !on); if (on) w.querySelector('.ew-why').remove(); else if (X.ev[id]) w.insertAdjacentHTML('beforeend', why(X.ev[id])); }
      else if (a === 'onmap' || a === 'site-map') { let y = X.now, p; const keep = a === 'site-map' ? stack.slice() : null; if (keep) { const [t, i] = keep[keep.length - 1]; p = (t === 'site' ? X.site : X.beast).get(i); if (p.dead) y = Math.max(p.born, p.dead - 1); } else { const e = X.ev[id]; p = X.pos(e); y = e.y; } year = y; setTab('map'); live.o.mark = { x: p.x, y: p.y }; const f = () => live && live.to(p.x, p.y, 2.4); f(); if (keep) { stack = keep; showSheet(); } else $('.ew-rng').focus({ preventScroll: true }); }
      else if (a === 'zi') live.zoom(1.5); else if (a === 'zo') live.zoom(1 / 1.5); else if (a === 'play') { live.o.mark = null; play(); }
      else if (a === 'leg') { const on = root.classList.toggle('ew-legon'); b.setAttribute('aria-expanded', on); }
      else if (a === 'headl') { const e = lastEv; pause(); if (e) { stack = []; go('ev', e.i); } }
      else if (a === 'all') { allEv = !!+b.dataset.v; chron(true); } else if (a === 'race') { race = b.dataset.v; chron(true); }
      else if (a === 'jump') { const s = root.querySelector(`.ew-sec[data-s="${b.dataset.v}"]`); if (s) s.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); }
      else if (a === 'elf') { const k = elves.find(e => String(e.id) === b.dataset.id); openElf = k && openElf !== k.id ? k.id : -1; ours(); const q = root.querySelector(`[data-act=elf][data-id="${CSS.escape(b.dataset.id)}"]`); if (q) q.focus({ preventScroll: true }); }
    });
    setTab(tabKey(o.tab));
    return { close: bye, tab: k => setTab(tabKey(k)) };
  }

  /* ---------- Выбор места новой рощи ---------- */
  function embark(W, opts) {
    const o = opts || {}, X = data(W), P = arr(call('embark', [], W)).filter(p => p && p.x >= 0 && p.y >= 0); let sel = 0, live = null;
    const bye = () => { L.close(); if (o.onBack) o.onBack(); }, L = layer('Где основать рощу', bye), root = L.root; root.classList.add('ew-emb'); L.off.push(() => live && live.kill());
    const card = (p, i) => `<button class="ew-card" role="radio" aria-checked="false" data-act="sel" data-i="${i}"><span class="ew-cn">${i + 1}</span><span class="ew-cb"><b>${esc(cap(p.n))}</b><span class="ew-cd">${esc(p.d)}</span><span class="ew-more">${arr(p.pro).map(t => `<span class="ew-pro">${esc(cap(t))}</span>`).join('')}${arr(p.con).map(t => `<span class="ew-con">${esc(cap(t))}</span>`).join('')}${arr(p.near).length ? `<span class="ew-near"><i>Соседи</i>${arr(p.near).map(n => { const s = X.site.get(n.s); return s ? `<span>${img(s.k, sizeOf(s, X.now), 26)}${esc(nm(s))}, ${num(n.km)} км</span>` : ''; }).join('')}</span>` : ''}</span></span></button>`;
    root.innerHTML = `<header class="ew-head"><button class="ew-x" data-act="back" aria-label="Назад">${SVG.back}</button><h2>Где основать рощу</h2></header>${o.onSeed ? `<form class="ew-sid"><label for="ewsid">Сид мира</label><input id="ewsid" value="${esc(String(o.sid ?? W.seed))}" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button type="submit">Создать</button><button type="button" data-act="rnd">Случайный</button></form>` : ''}<main class="ew-embb"><div class="ew-cvw"><div class="ew-zoom"><button data-act="zi" aria-label="Приблизить">${SVG.plus}</button><button data-act="zo" aria-label="Отдалить">${SVG.minus}</button></div></div><div class="ew-embs"><div class="ew-cards" role="radiogroup" aria-label="Места">${P.map(card).join('') || '<p class="ew-empty">Свободного места для рощи не нашлось.</p>'}</div><div class="ew-foot"><button class="ew-go" data-act="ok"${P.length ? '' : ' disabled'}>Поселиться здесь</button></div></div></main>`;
    const f = root.querySelector('.ew-sid'); if (f) { const q = f.querySelector('input'), b = f.querySelector('[type=submit]'), was = q.value, same = () => { b.disabled = !q.value.trim() || q.value.trim() === was; }; same(); q.addEventListener('input', same); q.addEventListener('focus', () => q.select()); q.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); }); f.addEventListener('submit', e => { e.preventDefault(); if (b.disabled) return; L.close(); o.onSeed(q.value.trim()); }); }
    let foc = null; if (P.length) { const xs = P.map(p => p.x), ys = P.map(p => p.y), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys); foc = { x: (a + b) / 2 + .5, y: (c + d) / 2 - .5, r: Math.max(b - a, d - c) / 2 + 5 }; }
    live = new Live(root.querySelector('.ew-cvw'), X, { focus: foc, me: false, label: 'Карта мира с тремя местами', pins: P.map((p, i) => ({ x: p.x, y: p.y, n: i + 1, id: i })), onTap: h => { if (h && h.t === 'pin') pick(h.id, true); } });
    const pick = (i, scroll) => { sel = i; live.o.pins.forEach((p, j) => p.sel = j === i); live.o.pins.sort((a, b) => (a.sel ? 1 : 0) - (b.sel ? 1 : 0)); root.querySelectorAll('.ew-card').forEach((c, j) => { c.setAttribute('aria-checked', j === i); c.tabIndex = j === i ? 0 : -1; if (j === i && scroll) c.scrollIntoView({ block: 'nearest', behavior: RM() ? 'auto' : 'smooth' }); }); live.kick(); };
    root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act; if (a === 'back') bye(); else if (a === 'rnd') { L.close(); o.onSeed(null); } else if (a === 'sel') pick(+b.dataset.i, true); else if (a === 'zi') live.zoom(1.5); else if (a === 'zo') live.zoom(1 / 1.5); else if (a === 'ok' && P[sel]) { const p = P[sel]; L.close(); if (o.onPick) o.onPick(p); } });
    root.querySelector('.ew-cards').addEventListener('keydown', e => { const d = /Down|Right/.test(e.key) ? 1 : /Up|Left/.test(e.key) ? -1 : 0; if (d && P.length) { e.preventDefault(); pick((sel + d + P.length) % P.length, true); root.querySelectorAll('.ew-card')[sel].focus(); } });
    if (P.length) pick(0); return { close: bye };
  }

  return { open, embark, drawMap, lifeHtml, close: () => cur && cur.close(), isOpen: () => !!cur };
})();
if (typeof module !== 'undefined' && typeof require !== 'undefined') module.exports = ElfWorldUI;
