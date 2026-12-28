'use strict';
/* Песни леса: мир и его история. Рельеф, реки, лес, потом около 2000 лет по году за шаг.
   Состояние W это чистый JSON. У каждого события есть c: номер события, из-за которого оно случилось. */
var ElfWorld = (() => {
  const TX = typeof ElfText !== 'undefined' ? ElfText : require('./world-text.js');
  /* события, которые появились после проверки логики: тексты рядом с кодом */
  const MORE = {
    cityFree: ['Жители {c.r} подняли восстание и больше не платят дань. {d} потерял власть над ними.', 'Жители {c.r} прогнали сборщиков дани. {d} остался без досок и зерна.', '{c} снова свободен. {d} проиграл войну против восставших.'],
    cityHeld: ['Жители {c.r} восстали против {d.r} и проиграли. Дань выросла вдвое.', 'Восстание не удалось: {d} снова собирает дань с жителей {c.r}.', 'Жители {c.r} хотели свободы, но проиграли. {d} сохранил власть.'],
    dieHero: ['{f} {f|умер|умерла} от ран после боя с чудовищем. Эльфы посадили дерево в память о {f|нём|ней}.', '{f} {f|убил|убила} чудовище, но {f|прожил|прожила} после боя всего три дня.', '{f} {f|умер|умерла} от ран, полученных в бою с чудовищем.'],
    dieDemon: ['{f} {f|стал|стала} первой жертвой демона, которого {f|призвал|призвала}.', 'Демон, которого {f|призвал|призвала} {f}, убил {f|его|её}.', '{f} {f|погиб|погибла} от демона и не {f|успел|успела} его остановить.'],
    loot: ['Пришельцы из {e.r} унесли из {g.r} {r}. Эльфы это запомнили.', 'Воины {e.r} разорили {g.v} и вынесли {r}.', 'Жители {e.r} забрали у {g.r} {r}. Эльфы хотят это вернуть.'],
    found: ['Эльфы {g.r} нашли у врага чужую вещь, {w.v}. Прежний дом сгорел, поэтому вещь оставили себе.', 'Эльфы {g.r} нашли в логове врага {w.v} и взяли на хранение.'],
    passed: ['Теперь у жителей {e.r} есть {w}. Это их добыча.', 'Жители {e.r} отняли чужую добычу. Теперь у них {w}.'],
    sawBuy: ['Жители {c.r} купили Пилоход и начали рубить лес быстрее.', 'Жители {c.r} купили Пилоход и заплатили за него досками.', 'Жители {c.r} купили свой Пилоход. Теперь он валит лес вокруг.'] };
  MORE.passed = ['Хозяин сменился: теперь у жителей {e.r} есть {w}.', 'Жители {e.r} отняли чужую добычу. Теперь у них {w}.'];
  const TT = k => TX.T[k] || MORE[k];
  const w = 44, h = 60, N = w * h, KM = 15;

  /* ---------- случайность, шум, слова ---------- */
  let W = null, X = null, FO = null; // мир, рабочее состояние (W.x), лес сейчас
  const mix = t => { t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rnd = () => mix(W.rs = (W.rs + 0x6D2B79F5) | 0);
  const ri = n => Math.floor(rnd() * n), pick = a => a[ri(a.length)], ch = p => rnd() < p;
  const hash = (a, b) => mix(Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function noise(seed) { const q = (x, y) => hash(x * 7919 + y, seed + y * 31); const s = t => t * t * (3 - 2 * t); return (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = s(x - a), v = s(y - b); return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v; }; }
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  /* склонение имён: муж. на согласную, жен. на а, я и ь; остальные не склоняются */
  function decl(n, f, inanim) {
    const l = n.slice(-1), s = n.slice(0, -1);
    if (l === 'а') return [n, s + ('гкхжшчщ'.includes(s.slice(-1)) ? 'и' : 'ы'), s + 'е', s + 'у', s + 'ой', s + 'е'];
    if (l === 'я') return [n, s + 'и', s + 'е', s + 'ю', s + 'ей', s + 'е'];
    if (l === 'ь' && f) return [n, s + 'и', s + 'и', n, s + 'ью', s + 'и'];
    if (l === 'й' && !f) return [n, s + 'я', s + 'ю', inanim ? n : s + 'я', s + 'ем', s + 'е'];
    if (!f && /[бвгджзклмнпрстфхцчшщ]/.test(l)) return [n, n + 'а', n + 'у', inanim ? n : n + 'а', n + 'ом', n + 'е'];
    return [n, n, n, n, n, n];
  }
  const adj = n => { const s = n.slice(0, -2); return /ая$/.test(n) ? [n, s + 'ой', s + 'ой', s + 'ую', s + 'ой', s + 'ой'] : [n, s + 'ого', s + 'ому', s + 'ого', s + 'ым', s + 'ом']; };
  const two = (a, b) => a.map((q, i) => q + ' ' + b[i]);
  const groveNm = a => two(adj(a), ['роща', 'рощи', 'роще', 'рощу', 'рощей', 'роще']);
  const clanNm = g => ['клан', 'клана', 'клану', 'клан', 'кланом', 'клане'].map(q => q + ' ' + g);
  const CASE = { r: 1, d: 2, v: 3, t: 4, p: 5 };
  function fill(t, o) {
    const s = t.replace(/\{(\w+)(?:\.(\w))?(?:\|([^|}]*)\|([^}]*))?\}/g, (z, k, c, m, f) => { const q = o[k]; if (q == null) return z; if (m != null) return q.f || q.ge === 'f' ? f : m; return q.nm ? q.nm[c ? CASE[c] : 0] : q; });
    return s.replace(/(^|[^а-яё])с (?=[сзшж][бвгджзклмнпрстфхцчшщ]|мш)/gi, (z, a) => a + (z.slice(a.length)[0] === 'С' ? 'Со ' : 'со ')).replace(/(^|[.!?]\s+)([а-яё])/g, (z, a, b) => a + b.toUpperCase());
  }

  /* ---------- рельеф ---------- */
  const xy = i => [i % w, i / w | 0], ix = (x, y) => y * w + x, inb = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const near4 = i => { const x = i % w, y = i / w | 0, o = []; if (x) o.push(i - 1); if (x < w - 1) o.push(i + 1); if (y) o.push(i - w); if (y < h - 1) o.push(i + w); return o; };
  const near8 = i => { const x = i % w, y = i / w | 0, o = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && inb(x + a, y + b)) o.push(ix(x + a, y + b)); return o; };
  function terrain(seed) {
    let E, T;
    for (let q = 0; q < 12; q++) {
      const n = noise(seed + q * 977), rg = noise(seed + 5 + q * 977), sx = (hash(seed, q) - .5) * 8; E = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const x = i % w, y = i / w | 0, dx = Math.abs(x - w / 2 - sx * (y / h - .5)) / (w / 2), dy = Math.abs(y - h / 2) / (h / 2), ed = Math.min(x, y, w - 1 - x, h - 1 - y);
        const v = n(x / 13, y / 13) * .5 + n(x / 6 + 9, y / 6) * .27 + n(x / 3, y / 3 + 9) * .13, r = 1 - Math.abs(rg(x / 11, y / 15) * 2 - 1);
        E[i] = v + .28 * r * r - .62 * Math.pow(Math.max(dx, dy), 3) - (ed < 2 ? 1 : 0);
      }
      const srt = [...E].sort((a, b) => a - b), sea = srt[N * .4 | 0];
      T = new Array(N).fill('.'); for (let i = 0; i < N; i++) if (E[i] < sea) T[i] = '=';
      const st = [0]; T[0] = '~'; while (st.length) for (const j of near4(st.pop())) if (T[j] === '=') { T[j] = '~'; st.push(j); }
      // самый большой остров оставляем, мелочь тонет
      const seen = new Uint8Array(N); let best = []; const isl = []; for (let i = 0; i < N; i++) if (T[i] !== '~' && !seen[i]) { const l = [i]; seen[i] = 1; for (let k = 0; k < l.length; k++) for (const j of near4(l[k])) if (T[j] !== '~' && !seen[j]) { seen[j] = 1; l.push(j); } isl.push(l); if (l.length > best.length) best = l; }
      for (const l of isl) if (l !== best && l.length < 9) for (const i of l) T[i] = '~';
      if (best.length > N * .44) break;
    }
    // сток: заливка от моря, каждая клетка знает, куда течёт
    const down = new Int32Array(N).fill(-1), done = new Uint8Array(N), Q = []; const push = (e, i) => { let a = 0, b = Q.length; while (a < b) { const m = a + b >> 1; Q[m][0] > e ? a = m + 1 : b = m; } Q.splice(a, 0, [e, i]); };
    for (let i = 0; i < N; i++) if (T[i] === '~') { done[i] = 1; if (near8(i).some(j => T[j] !== '~')) push(E[i], i); }
    const ord = []; while (Q.length) { const [e, i] = Q.pop(); ord.push(i); for (const j of near8(i)) if (!done[j]) { done[j] = 1; down[j] = i; push(Math.max(e, E[j]), j); } }
    const land = []; for (let i = 0; i < N; i++) if (T[i] !== '~' && T[i] !== '=') land.push(i);
    const ls = land.map(i => E[i]).sort((a, b) => a - b), q = p => ls[ls.length * p | 0], hl = q(.76), mt = q(.89), wt = noise(seed + 41), cd = noise(seed + 77), low = q(.45), cold = [];
    const wet = new Float32Array(N); for (let i = 0; i < N; i++) { const [x, y] = xy(i); wet[i] = wt(x / 8, y / 8) * .7 + wt(x / 3 + 5, y / 3) * .3; cold.push(clamp(Math.round((1 - y / h) * 8 + (cd(x / 7, y / 7) - .5) * 2 + (E[i] > mt ? 1.5 : 0)), 0, 9)); }
    for (const i of land) T[i] = E[i] >= mt ? (E[i] > q(.975) || cold[i] > 6 && E[i] > q(.94) ? 'A' : '^') : E[i] >= hl ? 'h' : E[i] < low && wet[i] > .63 ? '%' : wet[i] < .33 ? ',' : near4(i).some(j => T[j] === '~') && E[i] < low ? ':' : '.';
    // реки: от самых дальних истоков, пока не встретят воду или другую реку
    const len = new Int32Array(N); for (const i of ord) if (down[i] >= 0) len[i] = len[down[i]] + 1;
    const src = land.filter(i => '^Ah'.includes(T[i])).sort((a, b) => len[b] - len[a]), riv = [], on = new Set(); 
    for (const s of src) { if (riv.length > 8) break; if (len[s] < 6) break; const p = [s]; let i = s, bad = 0; while (down[i] >= 0) { i = down[i]; p.push(i); if (T[i] === '~' || T[i] === '=' || on.has(i)) break; } const own = p.filter(j => !on.has(j)); if (own.length < 6) continue; for (const j of own.slice(0, 6)) if (near8(j).some(k => on.has(k))) bad++; if (bad > 1) continue; riv.push(p); for (const j of p) on.add(j); }
    return { T, cold, riv, on };
  }

  /* ---------- лес: 0 нет, 1 редкий, 2 густой; три клетки в одном знаке ---------- */
  const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const pack = f => { let s = ''; for (let i = 0; i < N; i += 3) s += A64[f[i] | (f[i + 1] || 0) << 2 | (f[i + 2] || 0) << 4]; return s; };
  const unpack = s => { const f = new Uint8Array(N); for (let i = 0, k = 0; k < s.length; k++) { const v = A64.indexOf(s[k]); f[i++] = v & 3; if (i < N) f[i++] = v >> 2 & 3; if (i < N) f[i++] = v >> 4 & 3; } return f; };
  const maxF = c => c === '.' || c === 'h' ? 2 : c === '^' || c === '%' || c === ',' || c === ':' ? 1 : 0;

  /* ---------- доступ ---------- */
  const S = id => W.sites[id], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), alive = k => X.al.filter(s => s.k === k);
  const relK = (a, b) => Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id);
  const rel = (a, b) => X.rel[relK(a, b)] || (X.rel[relK(a, b)] = { v: 0, c: -1, war: 0, wc: -1, pact: 0, n: 0 });
  const place = (x, y) => { let b = W.reg[0], d = 1e9; for (const r of W.reg) { const q = Math.hypot(r.x - x, r.y - y); if (q < d) { d = q; b = r; } } return b; };
  const force = s => ({ grove: s.pop / 13, city: s.pop / 125 * (s.saw ? 1.3 : 1), clan: s.pop / 60 * (X.horde && X.horde.k === s.id ? 2 : 1), hold: s.pop / 45 })[s.k];

  /* событие: o это слоты текста, из них же берутся участники */
  const VAR = {};
  function ev(k, o, c, wt, at) {
    let L = TT(k); const early = t => (W.now < X.ym && /люд|челове|город|дровосек|топор/i.test(t)) || (W.now < X.yg && /гоблин/i.test(t)) || (W.now < X.yd && /гном/i.test(t)), own = { folkMen: 1, folkGob: 1, folkDwa: 1, cityFirst: 1, clanFirst: 1, holdFirst: 1 }[k];
    if (!own) { const q = L.filter(t => !early(t)); if (q.length) L = q; } const seen = VAR[k] = VAR[k] || [], fr = L.filter(t => !seen.includes(t)), tp = pick(fr.length ? fr : L); seen.push(tp); while (seen.length > Math.min(6, L.length - 1)) seen.shift(); const v = 0, vals = Object.values(o), ss = vals.filter(q => q.pop != null).map(q => q.id), p = at || vals.find(q => q.pop != null) || vals.find(q => q.x != null);
    const e = { i: W.ev.length, y: W.now, k, t: fill(tp, o), c: c == null ? -1 : c, w: wt, s: ss, p: vals.filter(q => q.race).map(q => q.id), b: o.b ? o.b.id : -1, a: o.w ? o.w.id : -1, x: p ? p.x : -1, py: p ? p.y : -1 };
    const mt = o.m ? o.m.id : -1; if (mt >= 0) e.m = mt; if (typeof o.r === 'string') e.r = o.r;
    W.ev.push(e); for (const i of e.p) W.figs[i].ev.push(e.i); if ({ groveFirst: 1, groveNew: 1, groveSplit: 1, cityFirst: 1, cityNew: 1, clanFirst: 1, clanNew: 1, holdFirst: 1, holdNew: 1 }[k]) vals[0].be = e.i; if (o.b) o.b.ev.push(e.i); if (o.w) o.w.ev.push(e.i);
    return e.i;
  }

  /* ---------- люди, эльфы, вещи ---------- */
  const used = n => X.un[n], use = n => { X.un[n] = 1; return n; };
  const free = l => { const f = l.filter(n => !used(Array.isArray(n) ? n[0] : n)); return f.length ? f : null; };
  const take = l => { const f = free(l); if (!f) return null; const n = pick(f); use(Array.isArray(n) ? n[0] : n); return n; };
  function fig(race, s, role, born) {
    let f, nm;
    if (race === 'elf') { f = ri(2); let n = take(f ? TX.elfF : TX.elfM) || take(f ? TX.elfM : TX.elfF); if (n) f = /[ая]$/.test(n) ? 1 : 0; else { f = ri(2); n = pick(f ? TX.elfF : TX.elfM); nm = decl(n, f).map(q => q + (f ? ' Младшая' : ' Младший')); } nm = nm || decl(n, f); }
    else if (race === 'man') { f = ch(.25) ? 1 : 0; for (let q = 0; q < 30; q++) { const n = pick(f ? TX.manF : TX.manM), k = pick(TX.nick)[f]; if (!used(n + k)) { use(n + k); nm = two(decl(n, f), adj(k)); break; } } nm = nm || decl(pick(TX.manM), 0); }
    else { f = 0; const L = race === 'gob' ? TX.gobM : TX.dwaM, n = take(L); if (n) nm = decl(n, 0); else for (let q = 0; q < 40 && !nm; q++) { const a = pick(L), k = pick(TX.nick)[0]; if (!used(a + k)) { use(a + k); nm = two(decl(a, 0), adj(k)); } } nm = nm || decl(pick(L), 0); }
    const o = { id: W.figs.length, nm, f, race, born, dead: 0, s: s ? s.id : -1, role, ev: [] }; W.figs.push(o); return o;
  }
  /* знакомые лица: летопись держится на том, что герои возвращаются */
  function elder(s) { const l = W.figs.filter(f => f.race === 'elf' && !f.dead && f.s === s.id && W.now - f.born > 90 && !f.gone); if (l.length && (l.length > 3 || ch(.6))) return pick(l); return fig('elf', s, 'житель', Math.max(-300, W.now - 100 - ri(400))); }
  function lead(s) { const f = W.figs[s.lead]; return f && !f.dead ? f : ruler(s, 1); }
  function ruler(s, quiet, c) {
    const old = W.figs[s.lead], race = { grove: 'elf', city: 'man', clan: 'gob', hold: 'dwa' }[s.k];
    if (old && race !== 'elf') old.dead = old.dead || W.now;
    let f; if (race === 'elf') f = elder(s); else { const role = { city: 'правитель', clan: 'вождь', hold: 'старший холда' }[s.k]; f = fig(race, s, role, W.now - (race === 'dwa' ? 90 : 25) - ri(20)); if (old && !old.ev.length && old.id === W.figs.length - 2) { W.figs.pop(); f.id = old.id; W.figs[old.id] = f; } }
    if (race === 'elf') f.role = 'глава рощи'; s.lead = f.id; s.till = W.now + ({ grove: 200 + ri(500), city: 18 + ri(30), clan: 8 + ri(20), hold: 80 + ri(120) })[s.k];
    if (!quiet) { if (s.k === 'grove') ev('speaker', { f, g: s }, c, 1); else if (s.k === 'city' && ch(.4)) ev('king', { f, c: s }, c, 1); }
    return f;
  }
  function art(k, by, s) { const L = { song: TX.song, thing: TX.thing, wonder: TX.wonder }[k], n = take(L.filter(q => !(W.now < X.ym && /люд|челове|дровосек|топор|город|пил/i.test(q[0])) && !(W.now < X.yg && /гоблин/i.test(q[0])))); if (!n) return null; const o = { id: W.arts.length, nm: n.slice(0, 6), ge: n[6], k, made: W.now, by: by.id, at: s.id, lost: 0, ev: [] }; W.arts.push(o); return o; }
  const petty = () => pick(TX.petty.filter(t => !(W.now < X.ym && /люд|челове|дровосек|город/i.test(t)) && !(W.now < X.yg && /гоблин/i.test(t)) && !(W.now < X.yd && /гном/i.test(t))));
  function site(k, x, y, pop, par) {
    const n = { grove: () => { const a = take(TX.grove); return a && groveNm(a); }, city: () => { const a = take(TX.city); return a && decl(a, 0, 1); }, clan: () => { const a = take(TX.clan); return a && clanNm(a); }, hold: () => { const a = take(TX.hold); return a && decl(a, 0, 1); } }[k](); if (!n) return null;
    const s = { id: W.sites.length, k, nm: n, ge: k === 'grove' ? 'f' : 'm', x, y, born: W.now, dead: 0, par: par ? par.id : -1, pop, lead: -1, end: -1, till: 0, cut: 0, cl: -1, cy: 0, last: -1 }; W.sites.push(s); X.al.push(s); return s;
  }
  /* место для поселения: хорошая клетка не ближе gap к другим */
  function spotFor(k, ox, oy, rad, gap) {
    let b = -1, bs = -1e9; for (let i = 0; i < N; i++) { const [x, y] = xy(i), t = W.ter[i]; if ('~=A'.includes(t)) continue; const d = ox < 0 ? 0 : Math.hypot(x - ox, y - oy); if (d > rad) continue; if (X.al.some(s => Math.hypot(s.x - x, s.y - y) < gap) || W.me && Math.hypot(W.me.x - x, W.me.y - y) < 4) continue;
      const r = X.rv[i] ? 1 : 0, mt = near8(i).filter(j => '^Ah'.includes(W.ter[j])).length;
      const v = (k === 'grove' ? FO[i] * 2 + r + (t === '.' ? 1 : 0) - mt * .2 : k === 'city' ? r * 3 + (t === '.' ? 2 : t === ',' || t === ':' ? 1.5 : 0) - (t === '%' ? 3 : 0) - (+W.cold[i] > 7 ? 2 : 0) + (FO[i] ? 1 : 0) : k === 'clan' ? mt * .5 + (t === 'h' || t === '%' ? 2 : 0) : mt * .7 + (t === '^' ? 3 : 0)) - d * .06 + rnd() * 2.5;
      if (v > bs) { bs = v; b = i; } } return b < 0 ? null : xy(b);
  }
  const fell = (x, y, r, n) => { const l = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (inb(x + a, y + b) && FO[ix(x + a, y + b)] && a * a + b * b <= r * r) l.push(ix(x + a, y + b)); let c = 0; while (c < n && l.length) { const i = l.splice(ri(l.length), 1)[0]; FO[i] = 0; c++; } return c; };
  const wood = (s, r) => { let n = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (inb(s.x + a, s.y + b)) n += FO[ix(s.x + a, s.y + b)]; return n; };
  const nearest = (s, l) => l.filter(q => q !== s).sort((a, b) => dist(a, s) - dist(b, s))[0];

  function die(f, k, c, s) { ev(k, { f }, c, 2, s); f.dead = W.now; if (s.lead === f.id && !s.dead) ruler(s, 0, W.ev.length - 1); }

  /* ---------- гибель поселения ---------- */
  const FLOOR = { grove: 3, city: 3, clan: 2, hold: 1 };
  const mortal = s => !(W.t0 && s.id === W.home) && alive(s.k).length > FLOOR[s.k];
  function fall(s, e, by) {
    s.dead = W.now; s.end = e; s.pop = 0; for (const q of X.al) if (q.lord === s.id) q.lord = null; X.al = X.al.filter(q => q !== s); if (X.horde && X.horde.k === s.id) X.horde = null;
    const heirs = X.al.filter(q => q.k === s.k), to = heirs.length ? nearest(s, heirs) : null;
    for (const f of W.figs) if (f.s === s.id && !f.dead) { if (f.race !== 'elf') f.dead = W.now; else if (by && ch(.35)) { f.dead = W.now; if (by.pop != null) { ev('fallen', { f, e: by }, e, 2, s); } } else if (to) f.s = to.id; }
    if (to && s.k === 'grove') to.pop += 12;
    const bag = [], who = by && by.pop != null && !by.dead ? by : null;
    for (const a of W.arts) if (a.at === s.id && !a.lost) {
      if (a.k === 'song') { if (to) a.at = to.id; continue; }
      if (a.k === 'wonder') { a.lost = 1; a.at = -1; continue; }
      if (!who || ch(.4)) { a.lost = 1; a.at = -1; ev('artLost', { w: a }, e, 2, s); continue; }
      a.at = who.id; const heir = a.from != null && a.from >= 0 && !S(a.from).dead ? a.from : -1;
      if (who.k === 'grove') { const back = heir === who.id; ev(back ? 'regain' : 'found', back ? { w: a, g: who, e: s } : { w: a, g: who }, e, back ? 3 : 2); a.from = -1; }
      else if (s.k === 'grove') { a.from = to ? to.id : -1; bag.push(a); }
      else ev('passed', { w: a, e: who }, e, 1);
    }
    if (bag.length === 1) bag[0].sc = ev('steal', { w: bag[0], e: who, g: s }, e, 3); else if (bag.length) { const q = ev('loot', { e: who, g: s, r: bag.map(a => a.nm[3]).join(', ') }, e, 3); for (const a of bag) { a.sc = q; a.ev.push(q); } }
    for (const k in X.rel) if (k.split('-').includes('' + s.id)) { delete X.rel[k]; }
    if (s.k === 'grove') fell(s.x, s.y, 3, by ? 14 : 0);
  }

  /* ---------- год рощи ---------- */
  function groveYear(s) {
    const y = W.now; s.pop += s.pop * .007 * (1 - s.pop / 240) + .05;
    if (y > s.till) ruler(s);
    const G = alive('grove');
    if (s.pop > 100 && G.length < 9 && ch(.004 * (y < 1000 ? 1.6 : 1) * (G.length < 4 ? 2.5 : 1))) {
      const p = spotFor('grove', s.x, s.y, 24, 6); if (p) {
        const n = site('grove', p[0], p[1], s.pop * .3, s); if (n) {
          const f = elder(s), q = s.last >= 0 && y - W.ev[s.last].y < 90; f.s = n.id; n.lead = f.id; f.role = 'глава рощи'; n.till = y + 300 + ri(300); if (s.lead === f.id) s.till = 0; s.pop *= .7;
          if (ch(.4)) { const e = ev('groveSplit', { g: n, h: s, f, r: petty() }, q ? s.last : s.be, 4); rel(s, n).v = -40; rel(s, n).c = rel(s, n).q = e; } else ev('groveNew', { g: n, h: s, f }, s.be, 3);
        } } }
    if (ch(.0028)) { const f = elder(s), a = art('song', f, s); if (a) ev('song', { f, g: s, w: a }, recent(s, 60), y < 700 ? 3 : 2); }
    if (ch(.0018)) { const f = elder(s), a = art('thing', f, s); if (a) ev('craft', { f, g: s, w: a }, recent(s, 25), 2); }
    if (s.pop > 100 && !s.won && ch(.0025)) { const f = elder(s), a = art('wonder', f, s); if (a) { s.won = 1; ev('wonder', { g: s, f, w: a }, s.be, 4); } }
    if (G.length > 1 && ch(.0022)) { const o = nearest(s, G.filter(q => q !== s && (ch(.6) || G.length < 3))); if (o) { const r = rel(s, o); if (r.v > -60) { r.v -= 25; r.c = s.last = o.last = ev('quarrel', { g: s, h: o, r: petty() }, r.q != null && y - W.ev[r.q].y < 250 ? r.q : -1, 1); r.q = r.c; } } }
    for (const o of G) if (o.id > s.id) { const r = X.rel[relK(s, o)]; if (r && r.v < -20 && ch(.004)) { r.v = 10; r.c = ev('peaceElf', { g: s, h: o }, r.q == null ? r.c : r.q, 1); r.q = null; } }
    // кровь: чаще от отчаяния
    const des = s.wound != null && y - W.ev[s.wound].y < 80;
    if (y > 350 && ch(des ? .0016 : .0002)) {
      const f = elder(s), e = ev('blood', { f, g: s }, des ? s.wound : -1, 3); f.role = 'чародей крови';
      if (ch(.4)) { const n = take(TX.demon); if (n) { const b = { id: W.beasts.length, nm: n.slice(0, 6), ge: n[6], k: 'demon', born: y, dead: 0, x: s.x, y: s.y, up: 1, since: y, ev: [] }; W.beasts.push(b); b.c = ev('demon', { f, b, g: s }, e, 5); s.pop *= .75; if (ch(.5)) die(f, 'dieDemon', b.c, s); } }
      if (!f.dead) { ev('exile', { f, g: s }, e, 2); f.s = -1; f.gone = 1; f.role = 'изгнанник'; if (s.lead === f.id) ruler(s, 0, W.ev.length - 1); }
    }
    if (y > 900 && s.pop < 26 && ch(.02) && mortal(s)) { const e = ev('groveFade', { g: s }, s.wound == null ? -1 : s.wound, 4); fall(s, e); return; }
    for (const a of W.arts) if (a.k === 'thing' && a.from === s.id && a.at >= 0 && a.at !== s.id && !a.lost && !S(a.at).dead && ch(.006)) { const e = S(a.at); ev('regain', { w: a, g: s, e }, a.sc, 3); a.at = s.id; a.from = -1; rel(s, e).v -= 8; }
    if (ch(.4)) { const a = ri(9) - 4, b = ri(9) - 4; grow(s.x + a, s.y + b, .5); }
  }
  /* недавняя беда рощи, из-за которой поют и мастерят */
  const recent = (s, n) => s.wound != null && W.now - W.ev[s.wound].y < n ? s.wound : -1;
  const grow = (x, y, p) => { if (!inb(x, y)) return; const i = ix(x, y); if (FO[i] < maxF(W.ter[i]) && !X.al.some(q => q.k !== 'grove' && Math.hypot(q.x - x, q.y - y) < 2.5) && ch(p)) FO[i]++; };

  /* ---------- год тех, кто рубит ---------- */
  function cutYear(s, rate, R) {
    if (!ch(rate)) return; let b = -1, bd = 1e9; const pg = alive('grove').filter(g => { const r = X.rel[relK(s, g)]; return r && r.pact; });
    for (let q = -R; q <= R; q++) for (let p = -R; p <= R; p++) { const x = s.x + p, y = s.y + q; if (!inb(x, y) || !FO[ix(x, y)]) continue; const d = Math.hypot(p, q) + rnd() * 1.2; if (d < bd && d <= R && !pg.some(g => Math.hypot(g.x - x, g.y - y) < 4.5)) { bd = d; b = ix(x, y); } }
    if (b < 0) return; FO[b]--; s.cut++; const [x, y] = xy(b); s.cx = x; s.cyy = y;
    const g = alive('grove').find(q => Math.hypot(q.x - x, q.y - y) < 6.5), old = W.now - s.cy;
    if ((s.cut > 14 && old > 45) || (g && old > 30 && s.cut > 3)) { s.cut = 0; s.cy = W.now; const m = place(x, y); s.cl = s.k === 'hold' ? ev('coal', { z: s, m }, s.be, 2) : ev('clearing', { c: s, m }, s.saw && s.sawE != null ? s.sawE : s.be, g ? 2 : 1, { x, y }); if (s.k === 'hold') { W.ev[s.cl].x = x; W.ev[s.cl].py = y; } }
    if (g) { const r = rel(s, g); r.v -= 5; if (s.cl >= 0 && W.now - s.cy < 60) r.c = s.cl; }
  }
  function cityYear(s) {
    const y = W.now, C = alive('city'), wd = wood(s, 6), cp = 500 + wd * 34 + (X.rv[ix(s.x, s.y)] ? 1800 : 0) + C.filter(q => q.lord === s.id).length * 700;
    s.pop += s.pop * .016 * (1 - s.pop / cp); if (y > s.till) ruler(s);
    cutYear(s, Math.min(.85, s.pop / 7000 + .05) * (s.saw ? 1.7 : 1), s.saw ? 8 : 7);
    if (s.pop > 1300 && C.length < 11 && ch(.012 * (C.length < 5 ? 2 : 1))) { const p = spotFor('city', s.x, s.y, 17, 5); if (p) { const n = site('city', p[0], p[1], 220, s); if (n) { const f = ruler(n, 1); ev('cityNew', { c: n, d: s, f }, s.cl >= 0 && y - s.cy < 60 ? s.cl : s.be, 2); s.pop *= .85; } } }
    if (wd < 26 && s.pop > 200 && ch(.012 * (X.dry > y - 6 ? 4 : 1)) && mortal(s)) { const e = ev('cityStarve', { c: s }, X.dry > y - 6 ? X.dryE : s.cl >= 0 ? s.cl : s.be, 2); fall(s, e); return; }
    if (ch(.0012 + s.pop / 4e6)) { const e = ev('plague', { c: s }, -1, 2); s.pop *= .45; if (ch(.3)) { const o = nearest(s, C); if (o && dist(o, s) < 14) { ev('plague', { c: o }, e, 2); o.pop *= .5; } } }
    if (C.length > 2 && ch(.006)) { const o = nearest(s, C); if (o && dist(o, s) < 13 && o.lord !== s.id && (s.lord == null || s.lord === o.id)) { const r = rel(s, o); if (!r.war && r.n < y - 30) { const cs = s.cl >= 0 && y - s.cy < 50 ? s.cl : r.c; r.war = y; r.wc = r.c = ev('cityWar', { c: s, d: o }, cs, 2); } } }
    for (const o of C) if (o.id > s.id && !o.dead && !s.dead) { const r = X.rel[relK(s, o)]; if (r && r.war && y > r.war && ch(.3)) { const a = force(s) * (.5 + rnd()), b = force(o) * (.5 + rnd()), [v, l] = a > b ? [s, o] : [o, s]; const wc = r.wc; r.war = 0; r.n = y; if (ch(.22) && mortal(l)) { const e = ev('cityBurn', { c: l, e: v }, wc, 4); fall(l, e, v); } else if (l.lord === v.id) { ev('cityHeld', { c: l, d: v }, wc, 2); l.pop *= .8; } else if (v.lord === l.id) { ev('cityFree', { c: v, d: l }, wc, 3); v.lord = null; } else { ev('cityTake', { c: v, d: l }, wc, 2); l.lord = v.id; v.pop += l.pop * .1; l.pop *= .75; } } }
    if (s.dead) return;
    if (!X.saw && y > X.sawY && s.pop > 1500 && ch(.05)) { X.saw = 1; s.saw = 1; s.sawE = ev('saw', { c: s }, s.cl, 4); }
    else if (X.saw && !s.saw && s.pop > 700 && ch(.008)) { s.saw = 1; s.sawE = ev('sawBuy', { c: s }, W.ev.map(q => q.k).lastIndexOf('saw'), 2); }
    foes(s);
  }
  /* рощи против тех, кто рубит: обида, договор, нарушение, война, пепел */
  function foes(s) {
    const y = W.now;
    for (const g of alive('grove')) {
      if (s.dead) return; const r = X.rel[relK(s, g)]; if (!r) continue;
      if (r.war) { if (y > r.war && ch(.3)) battle(g, s, r); continue; }
      if (r.pact && ch(wood(s, 6) < 40 ? .05 : .012)) { r.c = ev('pactBreak', { c: s, g }, r.pc, 3); r.pact = 0; r.v = Math.min(r.v, -45); }
      if (r.v < -30 && !r.pact && y > r.n && ch(.06)) {
        if (s.k === 'city' && r.v > -70 && !r.had && ch(.45)) { r.pact = y; r.had = 1; r.pc = r.c = ev('pact', { c: s, g }, r.c, 3); r.v = 0; }
        else { r.war = y; r.wc = r.c = ev('war', { e: s, g }, r.c, 3); }
      } else if (!r.war && r.v < 0) r.v += .25;
    }
  }
  function battle(g, s, r) {
    const y = W.now, a = force(g) * (.55 + rnd() * .9), b = force(s) * (.55 + rnd() * .9), wc = r.wc;
    if (a >= b) { const f = elder(g); if (f.role === 'житель') f.role = 'полководец'; r.c = ev('warWin', { g, e: s, f }, wc, 3); s.pop *= .72; r.war = 0; r.v = -10; r.n = y + 25 + ri(50); const t = W.arts.find(q => q.at === s.id && q.from === g.id); if (t) { ev('regain', { w: t, g, e: s }, r.c, 3); t.at = g.id; t.from = -1; } return; }
    if ((b > a * 1.9 || g.pop < 45) && ch(.55) && mortal(g)) { const e = ev('groveBurn', { g, e: s }, wc, 5); fall(g, e, s); for (const o of alive('grove')) if (dist(o, g) < 22) { rel(s, o).v -= 18; rel(s, o).c = e; o.wound = e; } return; }
    const e = ev('warLose', { g, e: s }, wc, 3); g.pop *= .74; g.wound = e; r.c = e; fell(g.x, g.y, 5, 9); if (ch(.6)) { const f = elder(g); f.dead = y; ev('fallen', { f, e: s }, wc, 2, g); if (g.lead === f.id) ruler(g, 0, W.ev.length - 1); }
    if (ch(.5)) { r.war = 0; r.v = -32; r.n = y + 20 + ri(40); if (ch(.5)) ev('warEnd', { g, e: s }, e, 1); }
  }

  /* ---------- год гоблинов и гномов ---------- */
  function clanYear(s) {
    const y = W.now, hd = X.horde && X.horde.k === s.id; s.pop += s.pop * .02 * (1 - s.pop / (hd ? 2200 : 900));
    if (y > s.till) { const f = W.figs[s.lead]; if (f && !f.dead && ch(.15)) { f.dead = y; const e = ev('chiefDead', { f, k: s }, hd ? X.horde.e : -1, 1); if (hd) X.horde = null; ruler(s, 1, e); } else ruler(s, 1); }
    const K = alive('clan');
    if (s.pop > 500 && K.length < 6 && ch(.01)) { const p = spotFor('clan', s.x, s.y, 20, 5); if (p) { const n = site('clan', p[0], p[1], s.pop * .4, s); if (n) { s.pop *= .6; ev('clanNew', { k: n, l: s, f: ruler(n, 1) }, s.be, 2); } } }
    if (!X.horde && K.length > 2 && y > X.hn && ch(.0022)) { const e = ev('horde', { k: s, f: lead(s) }, X.icy > y - 10 ? X.icyE : s.be, 5); X.horde = { k: s.id, e, till: y + 8 + ri(14) }; X.hn = y + 180; s.pop += 700; s.till = X.horde.till; }
    if (ch(hd ? .3 : X.icy > y - 5 ? .05 : .017)) {
      const T = X.al.filter(q => q.k !== 'clan' && q.k !== 'hold' && dist(q, s) < (hd ? 32 : 20)); if (!T.length) return; T.sort((a, b) => dist(a, s) - dist(b, s)); const t = T[Math.min(T.length - 1, ri(3))], r = rel(s, t), c = hd ? X.horde.e : X.icy > y - 5 ? X.icyE : r.rd != null && y - W.ev[r.rd].y < 60 ? r.rd : W.ev[s.be] && y - W.ev[s.be].y < 60 ? s.be : -1;
      if (hd && force(s) * (.4 + rnd()) > force(t) * 1.25 && ch(.4) && mortal(t)) { const e = ev(t.k === 'city' ? 'cityBurn' : 'groveBurn', t.k === 'city' ? { c: t, e: s } : { g: t, e: s }, c, 5); fall(t, e, s); return; }
      const e = ev(t.k === 'city' ? 'raidCity' : 'raidGrove', t.k === 'city' ? { k: s, c: t } : { k: s, g: t }, c, t.k === 'grove' ? 2 : 1); r.c = r.rd = e; r.v -= 14; t.pop *= t.k === 'grove' ? .97 : .94; s.pop *= .96;
      if (t.k === 'grove') { t.wound = e; const a = W.arts.find(q => q.k === 'thing' && q.at === t.id && !q.lost); if (a && ch(.45)) { a.at = s.id; a.from = t.id; a.sc = ev('steal', { w: a, e: s, g: t }, e, 3); r.c = a.sc; } }
      if (r.v < -40 && force(t) > force(s) * 1.1 && ch(.35) && mortal(s)) { const q = ev('clanBurn', { k: s, e: t }, r.c, 3); fall(s, q, t); }
    }
  }
  function holdYear(s) {
    const y = W.now; s.pop += s.pop * .006 * (1 - s.pop / 1100); if (y > s.till) ruler(s, 1); cutYear(s, .16, 5);
    const H = alive('hold'); if (s.pop > 600 && H.length < 4 && ch(.004)) { const p = spotFor('hold', s.x, s.y, 40, 8); if (p) { const n = site('hold', p[0], p[1], 200, s); if (n) { s.pop *= .75; ev('holdNew', { z: n, f: ruler(n, 1) }, s.be, 2); } } }
    if (ch(.0016)) { const b = W.beasts.find(q => !q.dead && !q.up && !q.lull && q.k !== 'demon' && Math.hypot(q.x - s.x, q.y - s.y) < 40); if (b) { b.x = s.x; b.y = s.y; b.up = 1; b.since = y; b.c = ev('holdDeep', { z: s, b }, s.be, 4); s.pop *= .5; if (ch(.35) && mortal(s)) { const e = ev('holdShut', { z: s }, b.c, 3); fall(s, e); return; } } }
    const g = nearest(s, alive('grove')); if (g && dist(g, s) < 18 && ch(.003)) { const r = rel(s, g); if (r.v > -10) { r.t = ev('trade', { g, z: s }, r.t == null ? -1 : r.t, 1); r.v += 15; } }
    foes(s);
  }

  /* ---------- чудовища, небо, лес ---------- */
  function beastYear(b) {
    if (b.dead || b.lull) return; const y = W.now;
    if (!b.up) { if (y > 150 && ch(.0016)) { let c = -1; for (let i = W.ev.length - 1; i >= 0 && W.ev[i].y > y - 40; i--) if ((W.ev[i].k === 'clearing' || W.ev[i].k === 'coal') && Math.hypot(W.ev[i].x - b.x, W.ev[i].py - b.y) < 9) { c = i; break; } b.up = 1; b.since = y; b.c = ev('beastWake', { b, m: place(b.x, b.y) }, c, 3); } return; }
    if (y === b.since) return; const t = X.al.slice().sort((p, q) => dist(p, b) - dist(q, b))[ri(3)];
    if (t && ch(.24)) {
      b.x = t.x; b.y = t.y;
      if (ch((b.k === 'demon' ? .3 : .16) * (t && t.k === 'grove' ? .4 : 1)) && mortal(t) && (t.k === 'city' || t.k === 'grove')) { const e = ev(t.k === 'city' ? 'cityBeast' : 'groveBeast', t.k === 'city' ? { c: t, b } : { g: t, b }, b.c, t.k === 'grove' ? 5 : 4); fall(t, e); }
      else if (t.k === 'grove' && ch(.3)) { const f = elder(t); if (f.role === 'житель') f.role = 'победитель чудовищ'; ev('beastSlain', { b, f, g: t }, b.c, 5); b.dead = y; if (ch(.35)) die(f, 'dieHero', W.ev.length - 1, t); return; }
      else if (t.k !== 'grove' && ch(.16)) { ev('beastKilled', { b, e: t }, b.c, 4); t.pop *= .7; b.dead = y; return; }
      else { ev('beastRaid', { b, e: t }, b.c, 3); t.pop *= .7; if (t.k === 'grove') t.wound = W.ev.length - 1; }
    } else if (y - b.since > 12 && ch(.12)) { b.up = 0; ev('beastSleep', { b, m: place(b.x, b.y) }, -1, 1); }
  }
  function skyYear() {
    const y = W.now;
    if (ch(.0016)) { const l = []; for (let i = 0; i < N; i++) if (W.ter[i] !== '~') l.push(i); const [x, sy] = xy(pick(l)); X.star = [x, sy, ev('star', { m: place(x, sy) }, -1, 2, { x, y: sy })]; }
    if (y > X.icn && ch(.003)) { X.icy = y; X.icn = y + 220; X.icyE = ev('winter', {}, -1, 4); for (const s of X.al) s.pop *= s.k === 'grove' ? .93 : .75; }
    if (y > X.icn && ch(.003)) { X.dry = y; X.icn = y + 220; X.dryE = ev('drought', {}, -1, 4); for (const s of X.al) if (s.k === 'city') s.pop *= .7; }
    for (let q = 0; q < 7; q++) { const i = ri(N), f = FO[i]; if (W.ter[i] !== '~' && f < maxF(W.ter[i])) { const [x, yy] = xy(i); if (near8(i).some(j => FO[j])) grow(x, yy, .5); } }
  }

  /* ---------- один год ---------- */
  function step() {
    const y = ++W.now;
    if (y === X.y1) { const p = spotFor('grove', w / 2, h / 2, 14, 1), g = site('grove', p[0], p[1], 60); const f = fig('elf', g, 'глава рощи', -200); g.lead = f.id; g.till = 700; ev('groveFirst', { g, f }, -1, 5); }
    const first = (at, k, fk, tk, pop) => { if (y !== at) return; let ox = -1, oy = -1; if (k === 'city') { ox = w / 2 + (ri(17) - 8); oy = h * .8; } const p = spotFor(k, ox, oy, 26, 5) || spotFor(k, -1, -1, 99, 3); const m = place(p[0], p[1]), a = ev(fk, { m }, -1, 5, { x: p[0], y: p[1] }); X.fe[k] = [p, a]; };
    first(X.yd, 'hold', 'folkDwa'); first(X.yg, 'clan', 'folkGob'); first(X.ym, 'city', 'folkMen');
    const est = (at, k, tk, pop, sl) => { if (y !== at) return; const [p, a] = X.fe[k], s = site(k, p[0], p[1], pop); const f = ruler(s, 1); ev(tk, { [sl]: s, f }, a, 4); };
    est(X.yd + 9, 'hold', 'holdFirst', 200, 'z'); est(X.yg + 12, 'clan', 'clanFirst', 260, 'k'); est(X.ym + 4, 'city', 'cityFirst', 400, 'c');
    if (y < X.y1) return; skyYear(); if (X.horde && y > X.horde.till) X.horde = null;
    for (const s of X.al.slice()) if (!s.dead) ({ grove: groveYear, city: cityYear, clan: clanYear, hold: holdYear })[s.k](s);
    for (const b of W.beasts) beastYear(b);
    if (y % 50 === 0) W.snap.push({ y, f: pack(FO) });
  }

  /* ---------- века ---------- */
  function ages() {
    const men = X.ym, out = [], got = {}, SC = { axe: { clearing: 1, cityNew: 1.5, saw: 0, coal: .7 }, blood: { blood: 3, demon: 7, exile: 1 }, beast: { beastWake: 3, beastRaid: 2, groveBeast: 5, cityBeast: 4, beastSlain: 3 }, war: { war: 2, warWin: 2, warLose: 2, cityWar: 1.2, cityBurn: 2 }, goblin: { horde: 9, raidCity: .5, raidGrove: .8, clanNew: 1 }, ash: { groveBurn: 7, groveBeast: 3, groveFade: 4 }, saw: { saw: 16 } };
    const push = (k, a, b) => { const l = out[out.length - 1]; if (l && l.k === k) { l.b = b; return; } got[k] = got[k] == null ? hash(W.seed, k.length * 7 + k.charCodeAt(0)) * 5 | 0 : got[k] + 1; if (got[k] - 5 >= 0 && out.filter(q => q.k === k).length >= 5) { l.b = b; return; } const [n, d] = TX.ages[k][got[k] % 5]; out.push({ k, a, b, n, d }); };
    const step = 110; let a = 1; push('song', 1, Math.min(X.yd, X.yg) - 1); a = Math.min(X.yd, X.yg);
    while (a <= W.now) { let b = Math.min(W.now, a + step - 1 + Math.floor(hash(W.seed, a) * 50)); if (W.now - b < 50) b = W.now; const sc = { quiet: 6.5 }; for (const e of W.ev) if (e.y >= a && e.y <= b) for (const k in SC) sc[k] = (sc[k] || 0) + (SC[k][e.k] || 0); sc.war = (sc.war || 0) * .75; const pv = out[out.length - 1]; if (pv && pv.b - pv.a > 160) sc[pv.k] = (sc[pv.k] || 0) * .5; const k = Object.keys(sc).sort((p, q) => sc[q] - sc[p])[0]; push(k, a, b); a = b + 1; }
    W.ages = out;
  }

  /* ---------- сотворение ---------- */
  function start(seed, busy) { // busy: имена, занятые эльфами игры
    seed = seed | 0; const t = terrain(seed); for (const k in VAR) delete VAR[k];
    W = { v: 1, seed, rs: seed ^ 0x5bd1e995, now: 0, t0: 0, w, h, ter: t.T.join(''), cold: t.cold.join(''), riv: t.riv, snap: [], reg: [], sites: [], figs: [], beasts: [], arts: [], ev: [], ages: [], home: -1, me: null, mine: [], x: null };
    X = W.x = { al: [], rel: {}, un: {}, rv: {}, fe: {}, y1: 3 + ri(20), yd: 480 + ri(260), yg: 780 + ri(220), ym: 1120 + ri(180), end: 1990 + ri(60), sawY: 0, saw: 0, horde: null, hn: 0, icy: -99, dry: -99, icn: 100 };
    X.sawY = X.end - 90 - ri(80); for (const i of t.on) X.rv[i] = 1;
    FO = new Uint8Array(N); for (let i = 0; i < N; i++) FO[i] = Math.max(0, maxF(W.ter[i]) - (hash(i, seed) < .1 ? 1 : 0) + (W.ter[i] === ',' && hash(i, seed + 1) < .5 ? -1 : 0));
    for (const n of busy || []) X.un[n] = 1;
    // места с именами
    const L = []; for (let i = 0; i < N; i++) if (W.ter[i] !== '~' && W.ter[i] !== '=') L.push(i); const pn = {};
    for (let q = 0; q < 900 && W.reg.length < 48; q++) { const i = pick(L), [x, y] = xy(i), c = W.ter[i]; if (W.reg.some(r => Math.hypot(r.x - x, r.y - y) < 4.6)) continue; const k = c === 'A' || c === '^' ? 'mount' : near8(i).some(j => W.ter[j] === '=') ? 'lake' : c === '%' ? 'marsh' : X.rv[i] ? 'river' : c === 'h' ? 'hill' : c === ':' ? 'coast' : c === ',' ? 'steppe' : 'forest'; pn[k] = pn[k] || TX.place[k].slice(); if (!pn[k].length) continue; const n = pn[k].splice(ri(pn[k].length), 1)[0]; W.reg.push({ id: W.reg.length, nm: n.slice(0, 6), ge: n[6], k, x, y }); }
    for (let q = 0; q < 6; q++) { const n = take(TX.beast), i = pick(L); W.beasts.push({ id: q, nm: n.slice(0, 6), ge: n[6], k: n[7], born: -900 - ri(4000), dead: 0, x: i % w, y: i / w | 0, up: 0, since: 0, c: -1, ev: [] }); }
    W.snap.push({ y: 0, f: pack(FO) });
  }
  function finish() {
    ages(); const C = alive('city'); // старая роща: старая, с историей и недалеко от людей
    W.home = alive('grove').sort((a, b) => sc(b) - sc(a))[0].id; function sc(g) { const c = nearest(g, C); return (W.now - g.born) / 400 + W.ev.filter(e => e.s.includes(g.id)).length / 12 - (c ? dist(c, g) / 8 : 3); }
    W.snap.push({ y: W.now, f: pack(FO) }); W.t0 = W.now; seal(); return W;
  }
  /* рабочее состояние хранит номера, а не ссылки, чтобы мир оставался чистым JSON */
  function seal() { W.f = pack(FO); X.al = X.al.map(s => s.id); W.x = X; }
  function wake(o) { W = o; X = W.x; FO = unpack(W.f); X.al = X.al.map(i => W.sites[i]); }
  function gen(seed, busy) { start(seed, busy); while (W.now < X.end) step(); return finish(); }
  /* то же самое порциями, чтобы телефон не замирал: cb(год, всего, последнее важное событие) */
  function grow_(seed, cb, busy) { return new Promise((ok, no) => { start(seed, busy); let my = [W, X, FO], n = 0; const go = () => { try { [W, X, FO] = my; const t = Date.now(); while (W.now < X.end && Date.now() - t < 24) step(); my = [W, X, FO]; if (cb) { for (; n < W.ev.length - 1 && W.ev[n + 1]; n++); let e = null; for (let i = W.ev.length - 1; i >= 0; i--) if (W.ev[i].w > 3) { e = W.ev[i]; break; } cb(W.now, X.end, e); } if (W.now < X.end) setTimeout(go, 0); else ok(finish()); } catch (q) { no(q); } }; go(); }); }

  /* ---------- чтение ---------- */
  const CC = new Map(); const snapF = s => { let f = CC.get(s.f); if (!f) { if (CC.size > 60) CC.clear(); CC.set(s.f, f = unpack(s.f)); } return f; };
  const HS = Float32Array.from({ length: N }, (z, i) => hash(i, 4242));
  function at(o, y) {
    const S = o.snap; let a = S[0], b = S[S.length - 1]; for (const s of S) { if (s.y <= y) a = s; if (s.y >= y) { b = s; break; } }
    const fa = snapF(a), fb = snapF(b), k = b.y > a.y ? clamp((y - a.y) / (b.y - a.y), 0, 1) : 0, f = new Uint8Array(N); let n = 0, m = 0; for (let i = 0; i < N; i++) { f[i] = HS[i] < k ? fb[i] : fa[i]; n += f[i]; if (o.ter[i] !== '~' && o.ter[i] !== '=') m += 2; }
    return { f, sites: o.sites.filter(s => s.born <= y && (!s.dead || s.dead > y)), wood: n / m };
  }
  function chain(o, i) { const l = [], q = new Set(); while (i != null && i >= 0 && o.ev[i] && !q.has(i) && l.length < 7) { q.add(i); l.push(o.ev[i]); i = o.ev[i].c; } return l; }
  const pos = o => o.me || o.sites[o.home];
  function raider(o, who) {
    const p = pos(o), L = o.sites.filter(s => !s.dead && s.k === (who === 'goblin' ? 'clan' : 'city')).sort((a, b) => dist(a, p) - dist(b, p)); if (!L.length) return null; const s = who === 'lumber' && o.by != null && !o.sites[o.by].dead ? o.sites[o.by] : L[0], f = o.figs[s.lead];
    return { s, lead: f || null, km: Math.round(dist(s, p) * KM), t: who === 'goblin' ? `${cap(s.nm[0])}${f ? ', вождь ' + f.nm[0] : ''}` : `Артель из ${s.nm[1]}${f ? `, где правит ${f.nm[0]}` : ''}` };
  }

  /* ---------- место новой рощи: у каждого есть цена, как у регионов в Songs of Syx ---------- */
  function embark(o) {
    const F = at(o, o.now).f, al = o.sites.filter(s => !s.dead && s.id !== o.home), rv = new Set([].concat(...o.riv)), cand = [];
    for (let i = 0; i < N; i++) { const [x, y] = xy(i), t = o.ter[i]; if (!'.h%,:'.includes(t)) continue; const nr = k => al.filter(s => s.k === k).reduce((m, s) => Math.min(m, Math.hypot(s.x - x, s.y - y)), 40), c = nr('city'), g = nr('clan'); if (al.some(s => Math.hypot(s.x - x, s.y - y) < 3.5) || dist({ x, y }, o.sites[o.home]) < 4) continue; let f = 0, st = 0, wt = 0, n = 0; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if (inb(x + a, y + b)) { const j = ix(x + a, y + b), q = o.ter[j]; n++; f += F[j]; if ('^Ah'.includes(q)) st++; if ('=%'.includes(q) || rv.has(j)) wt++; } cand.push({ i, x, y, t, c, g, f: f / n / 2, st: st / n, wt: wt / n, cd: +o.cold[i], r: hash(i, o.seed + 9) }); }
    const pickBy = (fn, got) => cand.filter(q => got.every(p => Math.hypot(p.x - q.x, p.y - q.y) > 8)).sort((a, b) => fn(b) - fn(a))[0], got = [];
    const fns = [q => Math.min(q.c, 14) * .35 + Math.min(q.g, 14) * .25 - q.f * .5 - Math.abs(q.cd - 4) * .1 + q.r, q => q.f * 6 + q.wt * 2 - Math.max(0, q.c - 9) * .4 - Math.abs(q.cd - 3) * .3 + q.r, q => q.st * 6 + q.wt * 3 - Math.max(0, q.g - 9) * .4 + q.f + q.r];
    for (const f of fns) { const q = pickBy(f, got); if (q) got.push(q); }
    const kinds = new Set(), land = (q, fx) => { if (typeof LAND === 'undefined') return {}; let s = o.seed + q.i * 7919; for (let n = 0; n < 40 && kinds.has(LAND.plan(s, fx).k); n++) s += 104729; kinds.add(LAND.plan(s, fx).k); return { ls: s, t: ' ' + LAND.text(s, fx) }; }; // у трёх мест разная земля
    return got.map((q, z) => {
      const m = o.reg.slice().sort((a, b) => dist(a, q) - dist(b, q))[0], near = al.map(s => ({ s: s.id, km: Math.round(dist(s, q) * KM) })).sort((a, b) => a.km - b.km).filter((n, i, l) => l.findIndex(z => o.sites[z.s].k === o.sites[n.s].k) === i), pro = [], con = [], k = Math.round, city = o.sites[(near.find(n => o.sites[n.s].k === 'city') || {}).s], clan = o.sites[(near.find(n => o.sites[n.s].k === 'clan') || {}).s];
      const fx = { lumber: +clamp(1.45 - q.c * .055, .7, 1.4).toFixed(2), goblin: +clamp(1.45 - q.g * .055, .7, 1.4).toFixed(2), wood: +clamp(.7 + q.f * .6, .7, 1.3).toFixed(2), stone: +clamp(.6 + q.st * 1.6, .6, 1.8).toFixed(2), wet: +clamp(q.wt * 2.4, 0, 1).toFixed(2), cold: q.cd }, ld = land(q, fx);
      if (q.f > .7) pro.push('Густой старый лес: много деревьев для домов.'); else if (q.f < .4) con.push('Леса мало: деревья для домов придётся растить.');
      if (q.c > 11) pro.push(`Люди далеко: до ближайшего города ${k(q.c * KM)} км, дровосеки будут слабее.`); else con.push(`Люди рядом: ${city ? city.nm[0] : 'город'} в ${k(q.c * KM)} км, ${fx.lumber > 1 ? 'дровосеки будут сильнее' : 'сила дровосеков обычная'}.`);
      if (q.g > 11) pro.push('Гоблины далеко: их набеги будут слабее.'); else con.push(`Гоблины близко: ${clan ? clan.nm[0] : 'клан'} в ${k(q.g * KM)} км.`);
      if (q.st > .35) pro.push('Холмы вокруг: в роще будет больше камня.'); if (q.wt > .28) pro.push('Рядом много воды и болот.');
      if (q.cd >= 7) con.push('Холод: грядки растут медленнее.'); else if (q.cd <= 2) pro.push('Тепло: грядки растут быстрее.');
      return { x: q.x, y: q.y, m: m.id, n: 'У ' + m.nm[1], d: `${['Тихое место. Соседей мало.', 'Старый лес, который люди ещё не тронули.', 'Каменистое место, жить здесь труднее.'][z]}${ld.t || ''}`, ls: ld.ls, near, pro, con, fx };
    });
  }
  function choose(o, q) { wake(o); const a = take(TX.grove) || 'Новая'; W.me = { x: q.x, y: q.y, nm: groveNm(a), ge: 'f', opt: q }; seal(); return W.me; }

  /* ---------- уход из старой рощи ---------- */
  const culprit = o => { const g = o.sites[o.home], r = s => { const q = o.x.rel[relK(s, g)]; return dist(s, g) + (q ? q.v / 8 : 0) - (s.saw ? 9 : 0); }; return o.sites.filter(s => !s.dead && s.k === 'city').sort((a, b) => r(a) - r(b))[0]; };
  function whyText(o, k) {
    const g = o.sites[o.home], c = culprit(o), kin = o.figs[g.lead], n = o.now - g.born, age = `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'год' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'года' : 'лет'}`;
    return ({ burn: `Пилоход из ${c ? c.nm[1] : 'людского города'} сожжёт ${g.nm[3]}. Роще ${age}.`, blood: `${g.nm[0]} изгонит вас за кровавый ритуал.`, flower: `Вы поссоритесь с рощей из-за цветка и уйдёте.`, bored: `${g.nm[0]} стоит уже ${age}. Вам стало там скучно.`, flee: `Вы уйдёте жить отдельно от родни. Ваш прежний дом: ${g.nm[0]}.`, proph: `В ${o.now} году ${g.nm[0]} услышит пророчество: двое вырастят новый лес.` })[k] || '';
  }
  function depart(o, k, a, b) {
    wake(o); const g = S(W.home), c = culprit(o), nm = e => ({ nm: decl(e.n, e.f), f: e.f }), r = c && X.rel[relK(c, g)], vs = TX.WHY[k], t = fill(vs[ri(vs.length)], { a: nm(a), q: nm(b), g, c });
    if (k === 'burn' && !c.saw) { c.saw = 1; c.sawE = ev('sawBuy', { c }, W.ev.map(q => q.k).lastIndexOf('saw'), 3); }
    if (k === 'burn') { // мир больше не держит эту рощу под защитой
      const e = { i: W.ev.length, y: W.now, k: 'depart', t, c: r && r.c >= 0 && W.now - W.ev[r.c].y < 120 ? r.c : c.sawE != null ? c.sawE : c.cl, w: 5, s: [g.id, c.id], p: [], b: -1, a: -1, x: g.x, py: g.y }; W.ev.push(e); W.by = c.id; fall(g, e.i, c);
    } else W.ev.push({ i: W.ev.length, y: W.now, k: 'depart', t, c: -1, w: 5, s: [g.id], p: [], b: -1, a: -1, x: g.x, py: g.y });
    W.snap[W.snap.length - 1].f = pack(FO); W.why = k; const e = W.ev.filter(q => q.k === 'depart').pop(); W.mine.push(e.i); seal(); return e;
  }
  /* событие рощи игрока попадает в ту же летопись */
  function note(o, t, wt, c) { const p = pos(o), e = { i: o.ev.length, y: o.now, k: 'mine', t, c: c == null ? -1 : c, w: wt || 3, s: [], p: [], b: -1, a: -1, x: p.x, py: p.y }; o.ev.push(e); o.mine.push(e.i); return e.i; }

  /* ---------- прожитая жизнь одного эльфа ---------- */
  const SHORT = { groveBurn: (e, o) => [`${o.sites[e.s[0]].nm[0]} сожжена`, 25], depart: (e, o) => [`${o.sites[e.s[0]].nm[0]} сожжена`, 25], fallen: () => ['гибель родни', 12], warLose: (e, o) => [`потерянный лес, ${o.sites[e.s[0]].nm[0]}`, 8], pactBreak: (e, o) => ['нарушенный договор', 8], clearing: () => ['вырубленный лес', 5], saw: () => ['визг Пилохода', 4], raidGrove: () => ['вытоптанный цветник', 6], steal: () => ['украденная реликвия', 10], horde: () => ['орда', 5] };
  function life(o, e) {
    const born = o.now - Math.round(e.age), end = o.now, R = (() => { let s = (Math.imul(o.seed, 31) + Math.imul(e.id + 7, 7919) + Math.round(e.age)) | 0; return () => mix(s = (s + 0x6D2B79F5) | 0); })(), rp = a => a[Math.floor(R() * a.length)], n = { nm: decl(e.n, e.f), f: e.f }, lines = [], seen = {};
    const home = o.sites[e.from != null ? e.from : o.home], up = (s, y) => s.born <= y && (!s.dead || s.dead > y), groves = o.sites.filter(s => s.k === 'grove'), gv = y => groves.filter(s => up(s, y));
    const add = (y, t, ev, wt) => { if (y > end || y < born) return; lines.push({ y, age: y - born, t, ev: ev == null ? -1 : ev, w: wt }); }, nmOf = i => o.sites[i];
    const ctx = q => { const c = { n }, s = q.s.map(nmOf), sl = { grove: ['g', 'h'], city: ['c', 'd'], clan: ['k', 'l'], hold: ['z', 'z'] }, ct = {}; for (const t of s) { const z = ct[t.k] = (ct[t.k] || 0); if (sl[t.k][z]) c[sl[t.k][z]] = t; ct[t.k]++; } const foe = s.find(t => t.k !== 'grove') || s[1] || s[0]; c.e = ['groveBurn', 'war', 'warWin', 'warLose', 'warEnd', 'steal', 'regain', 'fallen', 'cityBurn', 'clanBurn'].includes(q.k) && q.k === 'cityBurn' ? s[1] : q.k === 'beastRaid' ? s[0] : foe; if (q.k === 'fallen') c.e = s[0]; if (q.k === 'cityBurn') c.c = s[0]; if (q.p.length) c.f = o.figs[q.p[0]]; if (q.b >= 0) c.b = o.beasts[q.b]; if (q.a >= 0) c.w = o.arts[q.a]; if (q.m != null) c.m = o.reg[q.m]; if (q.r) c.r = q.r; return c; };
    const put = (T, c, ev, y, wt) => { const v = T.map(t => fill(t, c)).filter(t => !t.includes('{') && !seen[t]); if (!v.length) return 0; const t = rp(v); seen[t] = 1; add(y, t, ev, wt); return 1; };
    // сон корнями: триста лет, которых для него не было
    let zz = null; if (e.past === 'sleep' && e.age > 340) { const b = end - 2 - Math.floor(R() * Math.min(40, e.age - 338)); zz = [b - 300, b]; }
    const slept = y => zz && y >= zz[0] && y <= zz[1];
    // где жил: родная роща, переезды, старая роща
    const b0 = gv(Math.max(born, o.x.y1)); let cur = b0.includes(home) && R() < .5 ? home : rp(b0) || home; const stay = [{ s: cur, a: born, b: end }]; const y1 = groves[0].born, elder0 = born < y1; // старше первой рощи: рождение было до летописи
    if (elder0) add(y1, fill(rp(['{n|Старше|Старше} первой рощи. {n|Помнит|Помнит} лес до первых поселений.', '{n|Стоял|Стояла} рядом, когда эльфы впервые спели дубу. До этого домов не было.', '{n|Пришёл|Пришла} в эти леса раньше, чем начали вести летопись.']), { n, g: cur }), groves[0].be, 5); else put(TX.BORN, { n, g: cur }, -1, born, 5);
    for (let y = born, q = 0; q < 12; q++) {
      const last = stay[stay.length - 1], d = cur.dead && cur.dead <= end ? cur.dead : 0;
      if (!d) { // ушёл сам
        const hi = home.dead && home.dead <= end ? home.dead : end, lo = Math.max(y + 20, home.born + 1); if (cur === home || lo > hi - 3) break;
        let my = Math.min(hi - 1, Math.floor(lo + R() * (hi - lo - 1))); if (slept(my)) { my = zz[1] + 1; if (my >= hi) break; }
        last.b = my; add(my, fill(rp(['{n|Перебрался|Перебралась} из {g.r} под кроны {h.r}. Сначала {n|думал|думала}, что ненадолго.', '{n|Ушёл|Ушла} из {g.r}, где стало тесно от родни. Приют дала {h}.', '{n|Сменил|Сменила} {g.v} на {h.v}. Причину никому не {n|объяснил|объяснила}.']), { n, g: cur, h: home }), -1, 3); cur = home; stay.push({ s: home, a: my, b: end }); y = my; continue;
      }
      const nx = cur !== home && up(home, d) ? home : gv(d).sort((a, b) => dist(a, cur) - dist(b, cur))[0]; last.b = d; if (!nx) break;
      if (slept(d)) { add(d, fill('{g} погибла, пока {n|он|она} {n|спал|спала}. {n|Его|Её} перенесли под кроны {h.r}.', { n, g: cur, h: nx }), cur.end, 5); seen['e' + cur.end] = 1; }
      else {
        if (o.ev[cur.end] && o.ev[cur.end].k === 'depart') add(d, fill(rp(['{n|Видел|Видела}, как горела {g}. Спаслись немногие.', '{n|Уходил|Уходила} из огня последней тропой. От {g.r} остались угли.', '{n|Помнит|Помнит}, где стояло каждое дерево {g.r}. Теперь там пни.']), { n, g: cur }), cur.end, 5);
        put(TX.MOVED, { n, g: cur, h: nx }, cur.end, Math.min(end, d + Math.floor(R() * 2)), 5);
      }
      lines[lines.length - 1].z = 1; cur = nx; stay.push({ s: cur, a: d, b: end }); y = d;
    }
    const away = [], where = y => (away.find(s => y >= s.a && y <= s.b) || stay.find(s => y >= s.a && y <= s.b) || stay[stay.length - 1]).s, adult = born + 40;
    if (zz) { add(zz[0], fill('{n|Уснул|Уснула} корнями в {g.p} на триста лет.', { n, g: where(zz[0]) }), -1, 4); add(zz[1], fill('{n|Проснулся|Проснулась} и сразу {n|спросил|спросила}, что стало с лесом.', { n }), -1, 4); }
    const Y = o.ev.filter(q => q.y >= born && q.y <= end && q.k !== 'depart' && q.k !== 'mine');

    if (e.past === 'roam') { const C = o.sites.filter(s => s.k === 'city' && s.born < end - 2 && (!s.dead || s.dead > adult)); if (C.length) { const c = rp(C), y = clamp(Math.floor(Math.max(adult, c.born + 1) + R() * ((c.dead || end) - Math.max(adult, c.born + 1))), born + 20, end - 1); if (!slept(y)) { put(TX.ROAMED, { n, c }, -1, y, 5); away.push({ s: c, a: y, b: Math.min(y + 12, c.dead || end) }); } if (c.dead) add(c.dead, fill('Город {c}, где {n|жил|жила} среди людей, погиб. {n|Сказал|Сказала}, что не жалеет.', { n, c }), c.end, 4); } }
    if (e.past === 'exile') { const y = Math.max(born + 30, end - 5 - Math.floor(R() * 50)), hm = where(y), oth = gv(y - 15).filter(g => g !== hm && up(g, y + 1)), g = oth.length ? rp(oth) : hm; if (g !== hm && y - 15 > born + 20) away.push({ s: g, a: y - 15, b: y }); if (g !== hm && y - 15 > born + 20) add(y - 15, fill('{n|Ушёл|Ушла} под кроны {g.r} учить запретные песни.', { n, g }), -1, 3); put(TX.EXILED, { n, g }, -1, y, 5); if (g !== hm) add(y + 1, fill('{n|Вернулся|Вернулась} домой. {h} приняла {n|его|её} обратно без вопросов.', { n, h: hm }), -1, 3); }
    const mineAt = q => q.s.includes(where(q.y).id), wars = Y.filter(q => ['warWin', 'warLose'].includes(q.k) && q.y >= adult && !slept(q.y)), wh = wars.filter(mineAt), pool = wh.length ? wh : wars.length ? wars : Y.filter(q => q.k === 'raidGrove' && q.y >= adult && !slept(q.y)), got = new Set(), GR = {};
    const griev = (q, x) => { const f = SHORT[q.k]; if (!f) return; const s = q.s.map(nmOf).find(t => t.k === 'city' || t.k === 'clan'); if (!s) return; const who = s.k === 'city' ? 'lumber' : 'goblin', [r, v] = f(q, o); const c = GR[who] = GR[who] || []; if (!c.some(z => z.r === r)) c.push({ w: who, n: Math.round(v * (x || 1)), r, y: q.y, s: s.id }); };
    if ((e.past === 'ward' || e.past === 'heal') && pool.length) for (let k = 0; k < Math.min(3, pool.length); k++) { const q = pool[pool.length - 1 - k * Math.max(1, Math.floor(pool.length / 3))]; if (!q || got.has(q.i)) continue; const c = ctx(q); if (put(e.past === 'ward' ? TX.FOUGHT : TX.HEALED, { n, g: c.g, e: c.e }, q.i, q.y, 5)) { got.add(q.i); griev(q); } }
    const ay = Math.min(end - 1, born + 60 + Math.floor(R() * Math.max(5, Math.min(300, e.age - 70)))), job = { court: TX.COURT, annal: TX.CHRON, gard: TX.GARDEN, herd: TX.HERD, noble: TX.NOBLE }[e.past]; if (job) { const y = e.past === 'noble' ? born + 18 : ay; put(job, { n, g: where(y) }, -1, slept(y) ? born + 60 : y, 4); }
    if (home.dead && lines.some(q => q.ev === home.end) && o.ev[home.end].k === 'depart') griev(o.ev[home.end]);
    // родня среди тех, кто уже в летописи
    const kin = [], ids = new Set(stay.map(s => s.s.id)), KN = o.figs.filter(f => f.race === 'elf' && f.ev.length && f.ev.some(i => o.ev[i].s.some(s => ids.has(s)))), dead = KN.filter(f => f.dead > born + 12 && !slept(f.dead) && f.ev.some(i => o.ev[i].k === 'fallen')), live = KN.filter(f => !f.dead && !f.gone);
    if (dead.length && R() < .5) { const q = rp(dead), v = o.ev[q.ev.find(i => o.ev[i].k === 'fallen')], s = o.sites[v.s[0]]; if (s && put(TX.LOSTKIN, { n, q, e: s }, v.i, v.y, 5)) { got.add(v.i); kin.push(q.id); griev(v, 1.4); } } if (live.length) kin.push(rp(live).id);
    // свидетель: своя роща и то, что видел весь мир
    const WORLD = { folkMen: 1, folkGob: 1, folkDwa: 1, star: .5, winter: 1, drought: 1, horde: .7, saw: .8 }, cnt = {}, cand = [];
    for (const q of Y) { if (got.has(q.i) || seen['e' + q.i] || q.y < born + 10) continue; const m = mineAt(q), wd = WORLD[q.k]; if (!m && !wd && !(q.w > 4 && e.past === 'annal')) { const p = where(q.y); if (!(q.x >= 0 && Math.hypot(q.x - p.x, q.py - p.y) < 6 && ['clearing', 'coal', 'cityBurn', 'beastRaid'].includes(q.k))) continue; } if (slept(q.y)) { if (q.w > 3) cand.push([q, 3 + R(), 1]); continue; } if (!TX.MEM[q.k]) continue; cand.push([q, q.w + (m ? 1 : 0) + ({ folkMen: 3, saw: 1, demon: 1, groveBurn: 2 }[q.k] || 0) + R() * 2, 0]); }
    cand.sort((a, b) => b[1] - a[1]); const lim = Math.round(4 + Math.min(9, e.age / 130)); let k = 0, sl = 0;
    for (const [q, , z] of cand) { if (k >= lim) break; if ((cnt[q.k] = (cnt[q.k] || 0) + 1) > (q.k === 'horde' || q.k === 'winter' || q.k === 'drought' ? 1 : 2)) continue; if (z) { if (sl++ < 2 && put(TX.SLEPT.map(t => q.t.split('. ')[0].replace(/\.$/, '') + '. ' + t), { n }, q.i, q.y, 4)) k++; continue; } const yg = q.y < born + 40, M = yg ? TX.MEM[q.k].filter(t => /^\{n\|(Видел|Слышал|Проснулся|Запомнил|Чувствовал|Помнит)/.test(t)) : TX.MEM[q.k]; if (M.length && put(M, ctx(q), q.i, q.y, q.w)) { k++; griev(q); } }
    lines.sort((a, b) => a.y - b.y || (a.z || 0) - (b.z || 0) || a.ev - b.ev);
    const gr = []; for (const x in GR) { const l = GR[x].sort((a, b) => b.n - a.n), v = Math.min(40, l.reduce((a, g, i) => a + g.n / (i + 1), 0)); if (l[0].n > 0) gr.push({ w: x, n: Math.round(v), r: `${l[0].r}, ${l[0].y} год`, y: l[0].y, s: l[0].s }); }
    const men = o.x.ym, lost = groves.filter(s => s.dead && s.dead >= born + 5 && s.dead <= end).length, ownl = stay.filter(q => q.s.dead && q.s.dead <= end && q.b >= q.s.dead - 1).length, a0 = at(o, Math.max(born, 1)).wood, a1 = at(o, end).wood, dl = Math.round((1 - a1 / a0) * 100), pl = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);
    const sum = fill(`${elder0 ? `{n|Старше|Старше} летописи: {n|увидел|увидела} первую рощу в ${pl(y1 - born, 'год', 'года', 'лет')}` : `{n|Родился|Родилась} в ${born} году`}${born < men - 5 ? `, за ${pl(men - born, 'год', 'года', 'лет')} до прихода людей` : ''}.${ownl ? ` {n|Потерял|Потеряла} ${ownl === 1 ? 'свою рощу' : 'свои рощи: ' + ownl}.` : ''}${lost > ownl ? ` На {n|его|её} веку погибло рощ: ${lost}.` : ''}${dl > 4 ? ` За эту жизнь леса стало меньше на ${dl}%.` : dl < -4 ? ` За эту жизнь леса стало больше на ${-dl}%.` : ''}`, { n });
    return { born, home: stay[0].s.id, lines, gr, kin, sum };
  }

  /* ---------- мир живёт дальше: раз в год игры ---------- */
  function year(o) {
    if (!o || !o.x) return []; wake(o); const n0 = W.ev.length, p = pos(W); step(); W.snap = W.snap.filter(s => s.y !== W.now && (s.y % 50 === 0 || s.y === W.t0)); W.snap.push({ y: W.now, f: pack(FO) }); if (W.me) { const l = W.ages[W.ages.length - 1]; if (l.k === 'mine') l.b = W.now; else W.ages.push({ k: 'mine', a: W.t0 + 1, b: W.now, n: 'Век ' + W.me.nm[1].replace(/^./, q => q.toUpperCase()), d: 'Эти годы пишете вы.' }); } const lu = raider(W, 'lumber'), go = raider(W, 'goblin'), out = [];
    for (const e of W.ev.slice(n0)) { const own0 = TT(e.k) && !['fallen', 'warEnd', 'holdNew', 'beastSleep', 'depart', 'mine', 'passed', 'found', 'dieHero', 'dieDemon'].includes(e.k), T = TX.NEWS[e.k]; if (!T && !own0) continue; const d = e.x < 0 ? 9 : Math.hypot(e.x - p.x, e.py - p.y), s = e.s.map(S), city = s[0], fx = {}, own = lu && s.some(q => q.id === lu.s.id), ogo = go && s.some(q => q.id === go.s.id);
      if (d > 34 && e.w < 3) continue; // далёкие мелочи до рощи не долетают
      if (e.k === 'cityBurn' && d < 14) { fx.delay = 6; fx.by = e.i; fx.who = 'lumber'; fx.hint = 'Набег дровосеков отложится: людям сейчас не до вас.'; } else if ((e.k === 'plague' || e.k === 'cityWar' || e.k === 'raidCity') && own) { fx.delay = 4; fx.who = 'lumber'; fx.hint = 'Набег дровосеков отложится.'; } else if (e.k === 'horde') { fx.hate = { goblin: 15 }; fx.hint = 'Гоблины станут сильнее.'; } else if (e.k === 'chiefDead' && ogo) { fx.delay = 4; fx.who = 'goblin'; fx.hint = 'Набег гоблинов отложится.'; } else if (e.k === 'groveBurn' || e.k === 'groveBeast') { fx.refugees = { from: s[0].id, by: s[1] ? s[1].k : 'beast' }; fx.hint = 'К вам могут прийти беженцы.'; } else if (e.k === 'saw' && d < 16) { fx.hate = { lumber: 10 }; fx.hint = 'Дровосеки станут смелее.'; } else if (e.k === 'star' && d < 10) { fx.star = 1; } else if (e.k === 'clearing' && own) { fx.hate = { lumber: 3 }; }
      const q = { n: null }, L = {}, sl = { grove: ['g', 'h'], city: ['c', 'd'], clan: ['k', 'l'], hold: ['z'] }, ct = {}; for (const t of s) { const z = ct[t.k] = ct[t.k] || 0; if (sl[t.k][z]) L[sl[t.k][z]] = t; ct[t.k]++; } L.e = s[1] || s[0]; if (e.p.length) L.f = W.figs[e.p[0]]; if (e.b >= 0) L.b = W.beasts[e.b]; if (e.m != null) L.m = W.reg[e.m];
      const t = !T ? ['Дошла весть. ' + e.t] : T.map(z => fill(z, L)).filter(z => !z.includes('{')); if (t.length) out.push({ t: pick(t) + (fx.hint && !fx.delay ? ' ' + fx.hint : ''), c: fx.hate ? 'warn' : fx.delay ? 'good' : '', ev: e.i, d: Math.round(d * KM), fx, v: (Object.keys(fx).length ? 5 : 0) + e.w - d / 10 }); }
    out.sort((a, b) => b.v - a.v); seal(); return out.slice(0, 2);
  }
  /* ---------- походы игрока: что они меняют в мире ----------
     touch(o, цель, удача) → {t, i?}. Цель: {k, s?, a?, b?, e?, f?, r?, x, y}, номера из летописи; k как в trek.js.
     Меняет лес, войны, договоры, Пилоход, чудовищ и глав; t это хвост к записи похода, если случилось что-то заметное. */
  function touch(o, q, win) {
    wake(o); const s = q.s != null ? S(q.s) : null, live = s && !s.dead, G1 = alive('grove'), T = (k, v) => ' ' + fill(k, v); let t = '';
    if (win && q.k === 'ruin') { let n = 0; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) if (a * a + b * b < 6 && inb(q.x + a, q.y + b)) { const i = ix(q.x + a, q.y + b), m = maxF(W.ter[i]); if (FO[i] < m) { FO[i] = m; n++; } } if (n > 3) t = ' Эльфы спели над пепелищем, и там снова вырос лес.'; }
    if (win && q.k === 'sneak' && live) { if (s.saw) { s.saw = 0; t = T('Жители {s.r} лишились Пилохода и снова рубят топорами.', { s }); } else s.pop *= .92; }
    if (win && q.k === 'beast') { const b = W.beasts[q.b]; b.up = 0; b.lull = W.now; }
    if (win && q.k === 'embassy' && live) {
      const l = G1.map(g => ({ g, r: X.rel[relK(s, g)] })).filter(z => z.r).sort((a, b) => (b.r.war ? 1e4 : 0) - (a.r.war ? 1e4 : 0) || a.r.v - b.r.v)[0];
      if (l && (l.r.war || l.r.v < -10)) { const g = l.g, r = l.r; t = r.war ? T('Заодно {g} и жители {s.r} прекратили войну.', { g, s }) : T('Заодно {g} и жители {s.r} помирились.', { g, s }); if (r.war) { r.war = 0; r.n = W.now + 40; } r.v = 0; if (s.k === 'city') { r.pact = W.now; r.had = 1; r.pc = W.ev.length; } r.c = W.ev.length; }
    }
    if (win && q.k === 'grove' && live) { let e = null; for (const z of X.al) { const r = X.rel[relK(z, s)]; if (z !== s && r && r.war) { e = z; r.war = 0; r.v = -10; r.n = W.now + 30; r.c = W.ev.length; z.pop *= .8; break; } } if (e) t = T('Пока эльфы гостили, они помогли хозяевам отбить войско {e.r}.', { e }); else s.pop += 6; }
    if (win && q.k === 'kin') { const f = W.figs[q.f]; f.s = -1; f.gone = 1; for (const z of X.al) if (z.lead === f.id) ruler(z, 1); }
    const z = W.snap[W.snap.length - 1]; if (z.y === W.now) z.f = pack(FO); else W.snap.push({ y: W.now, f: pack(FO) }); seal(); return { t };
  }
  /* запись о походе: место, участники и причина, чтобы летопись отвечала «почему так вышло» */
  function noteAt(o, q, t, wt) {
    const a = q.a != null ? o.arts[q.a] : null, b = q.b != null ? o.beasts[q.b] : null, s = q.s != null ? o.sites[q.s] : null, c = q.e != null ? q.e : a ? (a.sc != null ? a.sc : a.ev[a.ev.length - 1]) : b ? (b.ev.length ? b.ev[b.ev.length - 1] : b.c) : q.k === 'ruin' && s ? s.end : -1;
    const i = note(o, t, wt, c == null ? -1 : c), e = o.ev[i]; e.x = q.x; e.py = q.y; if (s) e.s = [s.id]; if (q.f != null) { e.p = [q.f]; o.figs[q.f].ev.push(i); } if (a) { e.a = a.id; a.ev.push(i); } if (b) { e.b = b.id; b.ev.push(i); } if (q.r != null) e.m = q.r; return i;
  }

  /* скрытый лимит: сколько враждебности накопила история к началу игры */
  function start0(o) { const r = {}; for (const [k, w] of [['lumber', 'lumber'], ['goblin', 'goblin']]) { const q = raider(o, w); if (!q) continue; const n = o.ev.filter(e => e.y > o.now - 120 && e.s.includes(q.s.id) && e.s.some(i => o.sites[i].k === 'grove')).length; r[k] = Math.min(20, n * 4); } return r; }
  return { gen, grow: grow_, at, chain, embark, choose, life, whyText, depart, year, raider, note, touch, noteAt, hate0: start0, decl, KM };
})();
if (typeof module !== 'undefined' && typeof require !== 'undefined') module.exports = ElfWorld;
