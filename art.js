/* Песни леса: рисование. Спрайты строятся кодом один раз и кэшируются. */
const T = 32, SC = 2, sprites = {};
function spr(key, w, h, fn) { let s = sprites[key]; if (!s) { s = document.createElement('canvas'); s.width = w * SC; s.height = h * SC; const c = s.getContext('2d'); c.scale(SC, SC); c.lineCap = c.lineJoin = 'round'; fn(c, w, h); s.w = w; s.h = h; sprites[key] = s; } return s; }
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const el = (c, x, y, a, b, f, r) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r || 0, 0, 7); c.fill(); };
const pth = (c, d, f, st, lw) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw || 1; c.stroke(p); } return p; };

/* крона: тень, тело, свет слева сверху */
const PAL = {
  oak: [['#1f5a45', '#2f7d52', '#6fb35f'], ['#1c5240', '#2a704a', '#5d9f55'], ['#7c2f2b', '#b24a30', '#e0803f'], null],
  birch: [['#4a7d3c', '#7fae4a', '#c3da73'], ['#437538', '#74a546', '#b4d068'], ['#b07a1e', '#dca52c', '#f8d865'], null],
  apple: [['#b0567c', '#e58cab', '#ffd3de'], ['#2f6b45', '#4b9457', '#8cc46c'], ['#5c6b2c', '#93963a', '#cdbb55'], null]
};
const SNOW = ['#8fa3bd', '#cfdcec', '#ffffff'], SILVER = ['#5f8f9c', '#9ccfca', '#eafff0'];
function crown(c, x, y, r, pal, seed, flat) {
  const R = rng(seed), b = []; const n = 7 + r / 6 | 0;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(), d = r * (.45 + R() * .2); b.push([x + Math.cos(a) * d, y + Math.sin(a) * d * (flat || .72), r * (.42 + R() * .16)]); }
  b.push([x, y, r * .62]); for (const q of b) el(c, q[0] + r * .06, q[1] + r * .13, q[2], q[2] * .95, pal[0]);
  for (const q of b) el(c, q[0] - r * .05, q[1] - r * .06, q[2] * .86, q[2] * .8, pal[1]);
  for (const q of b) if (q[1] < y + r * .2) el(c, q[0] - r * .16, q[1] - r * .2, q[2] * .45, q[2] * .36, pal[2]);
  for (let i = 0; i < r * .9; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r * .92; el(c, x + Math.cos(a) * d - r * .05, y + Math.sin(a) * d * .8 - r * .05, 1.5, .9, pal[R() < .5 ? 2 : 0], R() * 3); }
}
function trunk(c, x, y, w, h, col, dark, lean) {
  const l = lean || 0, t = w * .62;
  pth(c, `M${x - w * .95} ${y + 2}Q${x - w * .5} ${y - 2} ${x - w / 2} ${y - h * .3}Q${x - t / 2 + l * .4} ${y - h * .7} ${x - t / 2 + l} ${y - h}L${x + t / 2 + l} ${y - h}Q${x + t / 2 + l * .4} ${y - h * .6} ${x + w / 2} ${y - h * .3}Q${x + w * .5} ${y - 2} ${x + w} ${y + 2}Q${x + w * .4} ${y + 1} ${x + w * .1} ${y + 3}Q${x - w * .5} ${y + 1} ${x - w * .95} ${y + 2}Z`, col);
  pth(c, `M${x + w * .12} ${y + 2}Q${x + w * .1} ${y - h * .5} ${x + t * .2 + l} ${y - h}L${x + t / 2 + l} ${y - h}Q${x + t / 2 + l * .4} ${y - h * .6} ${x + w / 2} ${y - h * .3}Q${x + w * .5} ${y - 2} ${x + w} ${y + 2}Z`, dark);
}
const win = (c, x, y, r) => { el(c, x, y, r + 1.5, r * 1.3 + 1.5, '#4a2c24'); const g = c.createRadialGradient(x, y, 0, x, y, r * 1.4); g.addColorStop(0, '#fff6c9'); g.addColorStop(1, '#ffb84d'); el(c, x, y, r, r * 1.3, g); pth(c, `M${x} ${y - r * 1.3}V${y + r * 1.3}M${x - r} ${y}H${x + r}`, 0, '#7a4a2c', .9); };
const door = (c, x, y, w, h) => { pth(c, `M${x - w / 2 - 2} ${y}V${y - h * .5}Q${x} ${y - h * 1.45} ${x + w / 2 + 2} ${y - h * .5}V${y}Z`, '#e8c48a'); pth(c, `M${x - w / 2} ${y}V${y - h * .5}Q${x} ${y - h * 1.25} ${x + w / 2} ${y - h * .5}V${y}Z`, '#5b3040'); el(c, x + w * .25, y - h * .4, 1, 1, '#ffe28a'); };
const shade = (c, x, y, a, b) => el(c, x, y, a, b, 'rgba(24,26,52,.26)');
const WOOD = { oak: ['#8a5a3c', '#5f3a30'], birch: ['#e4dccb', '#a89f9b'], apple: ['#9a6350', '#6a3f3e'] };

function treeSpr(t, i, s) {
  const st = t.g < .33 ? 0 : t.g < 1 ? 1 : t.g < 2 ? 2 : 3, v = i * 7919 % 3, sp = t.s;
  return spr(`t${sp}${st}${v}${s}${t.mem ? 'm' : ''}`, 72, 92, c => {
    const pal = t.mem ? SILVER : PAL[sp][s] || SNOW, [w1, w2] = WOOD[sp], x = 36, y = 84, R = rng(v * 31 + st * 7 + 5);
    if (st === 0) { shade(c, x + 2, y, 7, 3); pth(c, `M${x} ${y}Q${x - 1} ${y - 8} ${x + 1} ${y - 13}`, 0, w1, 2); el(c, x - 4, y - 12, 4.5, 2.3, pal[1], .5); el(c, x + 5, y - 14, 4.5, 2.3, pal[2], -.5); el(c, x, y - 18, 2.6, 4, pal[1]); return; }
    const k = [0, .58, .88, 1.05][st], h = 34 * k, r = 21 * k; shade(c, x + 5, y, r * .85, r * .34);
    trunk(c, x, y, 8.5 * k, h, w1, w2, (v - 1) * 3);
    if (sp === 'birch') for (let q = 0; q < 5; q++) pth(c, `M${x - 3 * k + R() * 3} ${y - 4 - q * h / 6}h${2 + R() * 2}`, 0, '#4b4148', 1.3);
    const cy = y - h - r * .5;
    if (s === 3 && !t.mem) { for (let q = 0; q < 9; q++) { const a = -2.7 + q * .28 + R() * .1, l = r * (.8 + R() * .35), X = x + (v - 1) * 3 + Math.cos(a) * l, Y = y - h + 2 + Math.sin(a) * l * 1.25; pth(c, `M${x + (v - 1) * 3} ${y - h + 3}Q${(x + X) / 2} ${(y - h + Y) / 2 - 4} ${X} ${Y}`, 0, q % 2 ? w2 : w1, 2.3 * k); el(c, X, Y - 1, 5.5 * k, 3 * k, '#dfe9f5'); el(c, X - 1, Y - 2, 4 * k, 2 * k, '#fff'); } return; }
    crown(c, x + (v - 1) * 3, cy, r, pal, v * 13 + st + 3, sp === 'birch' ? .95 : .72);
    if (sp === 'apple' && s && st > 1) for (let q = 0; q < 7; q++) el(c, x + (R() - .5) * r * 1.5, cy + (R() - .4) * r, 2.3, 2.3, '#e8433f');
    if (st === 3) for (let q = 0; q < 5; q++) el(c, x + (R() - .5) * r * 1.4, cy + (R() - .5) * r, 1.4, 1.4, '#fff4b0');
  });
}

/* ---------- Здания ---------- */
const PADT = 104, PADB = 14;
function buildSpr(k, sp, s) {
  const m = k === 'heart' ? ['##', '##'] : BUILD[k].mask, W = m[0].length * T, H = m.length * T, tall = k === 'world' ? 330 : PADT, PADX = k === 'world' ? 70 : 36;
  const o = spr(`b${k}${sp}${s}`, W + PADX * 2, H + tall + PADB, c => {
    c.translate(PADX, tall); const pal = PAL[sp][s] || SNOW, [a, d] = WOOD[sp], B = H - 4, M = W / 2;
    const roots = (x, y, n, w) => { for (let i = 0; i < n; i++) { const q = i / (n - 1) * 2 - 1; pth(c, `M${x + q * w * .5} ${y - 6}Q${x + q * w} ${y - 3} ${x + q * w * 1.25} ${y + 4 - Math.abs(q) * 4}`, 0, i % 2 ? d : a, 4); } };
    const leafR = (x, y, w, h, r, f, l) => { c.save(); c.translate(x, y); c.rotate(r); pth(c, `M${-w / 2} 0Q${-w * .2} ${-h} ${w / 2} 0Q${-w * .1} ${h * .5} ${-w / 2} 0Z`, f); pth(c, `M${-w / 2} 0Q0 ${-h * .3} ${w / 2} 0M${-w * .15} ${-h * .1}l${w * .08} ${-h * .3}M${w * .1} ${-h * .12}l${w * .07} ${-h * .2}M${-w * .05} ${-h * .05}l${w * .1} ${h * .22}`, 0, l, 1.3); c.restore(); };
    if (k === 'bud') {
      shade(c, M + 4, B, 19, 7); crown(c, M + 2, B - 58, 17, pal, 4); trunk(c, M, B, 9, 50, a, d, 2);
      pth(c, `M${M} ${B - 52}C${M + 24} ${B - 40} ${M + 21} ${B - 4} ${M} ${B - 1}C${M - 21} ${B - 4} ${M - 24} ${B - 40} ${M} ${B - 52}Z`, '#c98d55');
      pth(c, `M${M} ${B - 52}C${M + 24} ${B - 40} ${M + 21} ${B - 4} ${M} ${B - 1}C${M + 14} ${B - 12} ${M + 13} ${B - 38} ${M} ${B - 52}Z`, '#8f5a40');
      for (let i = 0; i < 4; i++) pth(c, `M${M - 15 + i} ${B - 12 - i * 9}Q${M} ${B - 5 - i * 10} ${M + 15 - i} ${B - 14 - i * 9}`, 0, 'rgba(255,226,170,.5)', 1.2);
      door(c, M - 2, B - 1, 9, 13); win(c, M - 1, B - 29, 4.5); leafR(M - 9, B - 47, 24, 13, -.7, pal[1], pal[2]); leafR(M + 9, B - 47, 24, 13, .7, pal[0], pal[1]);
    } else if (k === 'desk') {
      /* живой ствол позади, его корни сплелись в стол с раскрытой книгой и свечой */
      shade(c, M + 3, B, 20, 7); crown(c, M + 1, B - 56, 17, pal, 17); trunk(c, M, B - 8, 9, 42, a, d, 1);
      for (const x of [-13, 13]) pth(c, `M${M + x} ${B}Q${M + x * 1.25} ${B - 9} ${M + x * .8} ${B - 15}`, 0, d, 4.5);
      pth(c, `M${M - 19} ${B - 17}Q${M} ${B - 25} ${M + 19} ${B - 17}Q${M + 20} ${B - 11} ${M} ${B - 10}Q${M - 20} ${B - 11} ${M - 19} ${B - 17}Z`, '#d29a60', '#8f5a40', 1.2);
      pth(c, `M${M - 11} ${B - 16}q5 -4 10 -1q5 -3 10 1v-5q-5 -4 -10 -1q-5 -3 -10 1z`, '#fff3d6', '#b9774a', 1); pth(c, `M${M - 1} ${B - 17}v-5`, 0, '#b9774a', 1);
      pth(c, `M${M + 13} ${B - 17}v-6h3v6z`, '#f3e7d2'); el(c, M + 14.5, B - 25, 1.7, 2.8, '#ffd45e');
    } else if (k === 'leaf') {
      shade(c, M + 4, B + 1, 36, 10); roots(M, B, 5, 26); trunk(c, 14, B - 26, 11, 40, a, d, -2); trunk(c, 13, B, 13, 38, a, d); trunk(c, 50, B, 13, 38, a, d);
      pth(c, `M8 ${B}Q4 ${B - 40} 32 ${B - 44}Q60 ${B - 40} 57 ${B}Z`, '#d29a60'); pth(c, `M34 ${B}V${B - 44}Q60 ${B - 40} 57 ${B}Z`, '#a06a48');
      door(c, 30, B, 12, 17); win(c, 14, B - 20, 4.5); win(c, 47, B - 20, 4.5);
      leafR(18, B - 40, 60, 34, -.42, pal[1], pal[2]); leafR(46, B - 40, 60, 34, .5, pal[0], pal[1]); leafR(32, B - 54, 46, 26, -.1, pal[2], pal[1]);
    } else if (k === 'cellar') {
      shade(c, M + 3, B, 36, 9); crown(c, 12, B - 44, 15, pal, 14); crown(c, 53, B - 40, 13, pal, 15); trunk(c, 12, B - 4, 9, 34, a, d, -1); trunk(c, 53, B - 4, 9, 31, a, d, 1); pth(c, `M0 ${B + 1}Q4 ${B - 27} 32 ${B - 29}Q60 ${B - 27} 64 ${B + 1}Z`, s === 3 ? '#e8eff7' : '#7f9b4c'); pth(c, `M34 ${B + 1}V${B - 29}Q60 ${B - 27} 64 ${B + 1}Z`, s === 3 ? '#c3d0e0' : '#64803d'); door(c, 32, B + 1, 19, 17); roots(M, B + 2, 7, 27); el(c, 14, B - 8, 3.4, 2.4, '#e8564a'); el(c, 50, B - 7, 3, 2.2, '#e8564a');
    } else if (k === 'clan') {
      shade(c, M + 6, B - 2, 56, 14); crown(c, 14, B - 62, 21, pal, 91); crown(c, 82, B - 62, 21, pal, 92); crown(c, M, B - 76, 27, pal, 93); roots(M, B, 9, 42); pth(c, `M2 ${B}Q8 ${B - 48} 48 ${B - 56}Q88 ${B - 48} 94 ${B}Z`, '#d29a60'); pth(c, `M56 ${B}Q62 ${B - 40} 54 ${B - 55}Q88 ${B - 46} 94 ${B}Z`, '#a06a48'); for (const x of [6, 32, 64, 90]) trunk(c, x, B, 9, 46, a, d); door(c, M, B + 1, 17, 24); for (const [x, y] of [[19, -20], [19, -38], [77, -20], [77, -38]]) win(c, x, B + y, 4.6); win(c, M, B - 42, 5.5); leafR(20, B - 50, 62, 30, -.35, pal[1], pal[2]); leafR(76, B - 50, 62, 30, .4, pal[0], pal[1]); leafR(48, B - 62, 50, 24, 0, pal[2], pal[1]); el(c, 68, B - 84, 4, 6, 'rgba(255,255,255,.5)'); el(c, 72, B - 95, 6, 7, 'rgba(255,255,255,.35)');
    } else if (k === 'store') {
      shade(c, M + 5, B, 38, 12); crown(c, M, B - 62, 26, pal, 9); roots(M, B, 7, 27);
      pth(c, `M6 ${B}Q14 ${B - 30} 12 ${B - 56}Q32 ${B - 68} 52 ${B - 56}Q50 ${B - 30} 58 ${B}Q32 ${B + 6} 6 ${B}Z`, a); pth(c, `M38 ${B + 3}Q42 ${B - 30} 40 ${B - 62}Q50 ${B - 60} 52 ${B - 56}Q50 ${B - 30} 58 ${B}Z`, d);
      el(c, 30, B - 20, 13, 17, '#3a1f2a'); el(c, 25, B - 9, 6, 5, '#e07a3c'); el(c, 34, B - 8, 6, 5, '#d8b04a'); el(c, 30, B - 14, 5, 4, '#b04a5e'); pth(c, `M17 ${B - 4}h27l-3 6h-21z`, '#e3b878');
      for (const [x, y, r] of [[8, -6, 7], [54, -10, 6], [11, -44, 5]]) { el(c, x, B + y + 3, r * .35, r * .7, '#f3e7d2'); el(c, x, B + y - 2, r, r * .6, '#e8564a'); el(c, x - 2, B + y - 3, 1.3, 1, '#fff'); }
    } else if (k === 'tower') {
      shade(c, M + 6, B, 20, 7); roots(M, B, 5, 12); trunk(c, M, B, 17, 92, a, d, 0); for (let i = 0; i < 8; i++) pth(c, `M${M - 5} ${B - 6 - i * 10}h9`, 0, '#f0cf95', 1.8);
      crown(c, M, B - 122, 19, pal, 21, .6); for (const x of [-15, 15]) pth(c, `M${M + x} ${B - 90}Q${M + x * 1.2} ${B - 104} ${M + x * .7} ${B - 116}`, 0, a, 3);
      pth(c, `M${M - 21} ${B - 88}h42l-7 9h-28z`, '#d29a60'); for (let i = 0; i < 6; i++) pth(c, `M${M - 19 + i * 7.6} ${B - 88}v-9`, 0, '#f0cf95', 1.7); pth(c, `M${M - 20} ${B - 97}h40`, 0, '#f0cf95', 2); el(c, M, B - 100, 3.4, 4, '#ffe28a');
    } else if (k === 'forge') {
      shade(c, M + 5, B - 3, 54, 15); crown(c, 15, B - 66, 21, pal, 81); crown(c, 82, B - 64, 21, pal, 82);
      pth(c, `M8 ${B - 3}Q8 ${B - 34} 14 ${B - 48}H82Q88 ${B - 34} 88 ${B - 3}Q48 ${B + 4} 8 ${B - 3}Z`, '#4a2a34'); xGlow(c, M, B - 20, 44, '255,150,70');
      /* глиняный горн с трубой */
      pth(c, `M40 ${B - 44}Q42 ${B - 78} 41 ${B - 98}H56Q55 ${B - 78} 58 ${B - 44}Z`, '#b9785a'); pth(c, `M50 ${B - 44}Q51 ${B - 78} 50 ${B - 98}H56Q55 ${B - 78} 58 ${B - 44}Z`, '#8d5344'); el(c, 48.5, B - 98, 8.5, 3.4, '#d99a74'); el(c, 48.5, B - 98, 5.4, 2, '#3a1f2a');
      pth(c, `M24 ${B}Q22 ${B - 44} 48 ${B - 48}Q74 ${B - 44} 72 ${B}Q48 ${B + 6} 24 ${B}Z`, '#c98a66'); pth(c, `M54 ${B + 2}Q62 ${B - 24} 50 ${B - 48}Q74 ${B - 44} 72 ${B}Q64 ${B + 2} 54 ${B + 2}Z`, '#9a5f4b');
      for (const [x, y, r] of [[31, -9, 4], [66, -11, 4.5], [34, -31, 3.6], [62, -32, 4]]) el(c, x, B + y, r, r * .7, '#a9c0a0');
      pth(c, `M34 ${B}V${B - 16}Q35 ${B - 31} 48 ${B - 31}Q61 ${B - 31} 62 ${B - 16}V${B}Q48 ${B + 4} 34 ${B}Z`, '#3a1420'); const g = c.createRadialGradient(M, B - 6, 1, M, B - 6, 20); g.addColorStop(0, '#fff6c0'); g.addColorStop(.4, '#ffb34d'); g.addColorStop(1, '#d6452f'); pth(c, `M37 ${B}V${B - 15}Q38 ${B - 27} 48 ${B - 27}Q58 ${B - 27} 59 ${B - 15}V${B}Q48 ${B + 3} 37 ${B}Z`, g);
      pth(c, `M42 ${B}Q39 ${B - 9} 45 ${B - 19}Q46 ${B - 12} 50 ${B - 15}Q57 ${B - 8} 53 ${B}Z`, '#fff3b0');
      for (const x of [9, 87]) trunk(c, x, B - 1, 11, 50, a, d, x > 48 ? -2 : 2); pth(c, `M9 ${B - 40}Q48 ${B - 60} 87 ${B - 40}`, 0, a, 5);
      /* оружие на просушке */
      pth(c, `M17 ${B - 41}Q29 ${B - 29} 17 ${B - 15}`, 0, '#f0cf95', 3); pth(c, `M17 ${B - 41}V${B - 15}`, 0, '#fff6e0', 1); pth(c, `M78 ${B - 40}q4 11 -1 21q-5 -9 -2 -21z`, '#dff3ff', '#7f98b8', 1); pth(c, `M75 ${B - 19}h5v6h-4z`, '#8a5a3c');
      /* крыша из больших листьев */
      leafR(20, B - 46, 54, 30, -.3, pal[1], pal[2]); leafR(76, B - 46, 54, 30, .32, pal[0], pal[1]); leafR(26, B - 60, 40, 24, -.12, pal[2], pal[1]); leafR(70, B - 60, 40, 24, .16, pal[1], pal[2]);
      /* наковальня-валун и слитки */
      el(c, 83, B - 1, 10, 6, '#7f7a92'); el(c, 82, B - 4, 9, 4.4, '#b3aec6'); pth(c, `M75 ${B - 7}l12 -2`, 0, '#ffb25a', 3); pth(c, `M7 ${B + 1}l3 -5h9l3 5zM11 ${B - 5}l3 -5h8l3 5z`, '#e9a15a', '#8d5344', 1);
    } else if (k === 'lib') {
      shade(c, M + 6, B - 6, 52, 15); crown(c, 20, B - 66, 24, pal, 33); crown(c, 76, B - 66, 24, pal, 34); crown(c, M, B - 84, 28, pal, 35); roots(M, B - 4, 7, 38);
      pth(c, `M8 ${B - 22}Q14 ${B - 50} 18 ${B - 66}Q48 ${B - 82} 78 ${B - 66}Q82 ${B - 50} 88 ${B - 22}Q70 ${B} 48 ${B}Q26 ${B} 8 ${B - 22}Z`, a); pth(c, `M58 ${B - 1}Q62 ${B - 40} 58 ${B - 74}Q72 ${B - 72} 78 ${B - 66}Q82 ${B - 50} 88 ${B - 22}Q74 ${B - 3} 58 ${B - 1}Z`, d);
      door(c, 46, B - 1, 15, 23); for (const [x, y] of [[24, -34], [34, -54], [58, -54], [71, -34]]) win(c, x, B + y, 5);
      pth(c, `M28 ${B - 72}Q38 ${B - 82} 48 ${B - 74}Q58 ${B - 82} 68 ${B - 72}V${B - 88}Q58 ${B - 98} 48 ${B - 90}Q38 ${B - 98} 28 ${B - 88}Z`, '#fff3d6', '#b9774a', 1.6); for (let i = 0; i < 3; i++) pth(c, `M33 ${B - 86 + i * 4}q6 -3 12 0M52 ${B - 86 + i * 4}q6 -3 12 0`, 0, '#b6688a', 1.2);
    } else if (k === 'ring') {
      el(c, M, H / 2 + 6, 46, 34, 'rgba(24,26,52,.25)'); el(c, M, H / 2 + 4, 37, 26, '#d9c9e8'); el(c, M, H / 2 + 4, 30, 20, '#f7eccb'); el(c, M, H / 2 + 4, 16, 10.5, '#b490d8'); el(c, M, H / 2 + 4, 10, 6.5, '#fff7c4');
      const P = [[M, 20], [14, 52], [82, 52], [M, 88]]; const arch = (p, q) => pth(c, `M${p[0]} ${p[1] - 34}Q${(p[0] + q[0]) / 2} ${Math.min(p[1], q[1]) - 66} ${q[0]} ${q[1] - 34}`, 0, a, 5.5);
      trunk(c, ...P[0], 11, 40, a, d); arch(P[0], P[1]); arch(P[0], P[2]); crown(c, P[0][0], P[0][1] - 48, 15, pal, 41); for (const p of [P[1], P[2]]) { trunk(c, ...p, 11, 40, a, d); crown(c, p[0], p[1] - 48, 15, pal, 42); } pth(c, `M14 18Q18 40 40 52M82 18Q78 40 56 52`, 0, a, 4); trunk(c, ...P[3], 11, 26, a, d); crown(c, P[3][0], P[3][1] - 31, 11, pal, 44); for (const p of P) el(c, p[0], p[1] - 17, 2.4, 3.2, '#ffe28a');
    } else if (k === 'pen') {
      shade(c, M, H / 2 + 6, 52, 32); el(c, M, H / 2 + 2, 42, 24, s === 3 ? '#dfe7ef' : '#a9c55c'); el(c, M - 8, H / 2, 18, 8, s === 3 ? '#fff' : '#cbdc7e'); el(c, M + 16, H / 2 + 6, 10, 5, '#6fb7c9');
      for (const [x, y, h] of [[14, 28, 30], [82, 28, 30], [14, 60, 26], [M, 62, 22], [82, 60, 26]]) { trunk(c, x, y, 11, h, a, d); crown(c, x, y - h - 6, 15, pal, x + y); } pth(c, `M14 40Q30 30 ${M} 48Q66 30 82 40M14 48Q30 40 ${M} 56Q66 40 82 48`, 0, a, 3.5);
    } else if (k === 'bath') {
      shade(c, M, H / 2 + 6, 50, 30); el(c, M, H / 2 + 2, 38, 21, '#cbbfd8'); const g = c.createLinearGradient(0, 14, 0, 56); g.addColorStop(0, '#8fe3e0'); g.addColorStop(1, '#3f9fc0'); el(c, M, H / 2 + 2, 32, 16.5, g); pth(c, `M30 32q9 -4 18 0M48 40q9 -4 18 0`, 0, '#e9fffb', 1.6);
      for (const [x, y] of [[14, 28], [82, 28], [M, 62]]) { trunk(c, x, y, 9, y > 50 ? 18 : 38, a, d); const t = y - (y > 50 ? 22 : 46); crown(c, x, t, y > 50 ? 11 : 16, pal, x); if (y < 50) for (let i = -3; i < 4; i++) pth(c, `M${x + i * 4.5} ${t + 4}q${i} 12 ${i * 1.4} ${22 - Math.abs(i) * 3}`, 0, pal[i % 2 ? 1 : 2], 2.4); }
    } else if (k === 'hall') {
      shade(c, M + 6, B - 8, 58, 22); crown(c, 18, B - 88, 25, pal, 61); crown(c, 78, B - 88, 25, pal, 62); crown(c, M, B - 108, 38, pal, 63); roots(M, B - 1, 9, 44);
      pth(c, `M4 ${B - 6}Q8 ${B - 56} 14 ${B - 76}Q48 ${B - 112} 82 ${B - 76}Q88 ${B - 56} 92 ${B - 6}Q48 ${B + 8} 4 ${B - 6}Z`, '#d29a60'); pth(c, `M62 ${B}Q68 ${B - 50} 60 ${B - 92}Q74 ${B - 86} 82 ${B - 76}Q88 ${B - 56} 92 ${B - 6}Q78 ${B} 62 ${B}Z`, '#a06a48');
      for (const x of [8, 28, 68, 88]) trunk(c, x, B - 2, 10, 74, a, d); door(c, M, B + 1, 24, 36); for (const x of [18, 78]) { win(c, x, B - 34, 6); win(c, x, B - 58, 5); } win(c, M, B - 72, 9);
      leafR(24, B - 82, 62, 34, -.5, pal[1], pal[2]); leafR(72, B - 82, 62, 34, .5, pal[0], pal[1]);
      for (const x of [30, 66]) { pth(c, `M${x - 6} ${B - 52}h12v22l-6 -6l-6 6z`, '#8c3f7d'); el(c, x, B - 43, 2.6, 2.6, '#ffe28a'); }
    } else if (k === 'hedge') {
      shade(c, M + 2, B - 3, 18, 8); const R = rng(8); for (let i = 0; i < 9; i++) { const x = 2 + R() * 28, X = 2 + R() * 28, h = 16 + R() * 12; pth(c, `M${x} ${B}C${x - 8} ${B - h} ${X + 8} ${B - h * 1.4} ${X} ${B - 2}`, 0, i % 2 ? '#5b2f45' : '#7d4256', 3); pth(c, `M${(x + X) / 2} ${B - h * .8}l-2 -6`, 0, '#e9c9c0', 1.4); } for (let i = 0; i < 7; i++) el(c, 4 + R() * 24, B - 4 - R() * 18, 4, 2.4, (s === 3 ? SNOW : PAL.oak[1])[1 + i % 2], R() * 3); for (let i = 0; i < 4; i++) el(c, 5 + R() * 22, B - 6 - R() * 17, 2.4, 2.4, '#ff6f61');
    } else if (k === 'heart') {
      shade(c, M + 6, B - 2, 46, 14); crown(c, 4, B - 62, 25, pal, 71); crown(c, 60, B - 62, 25, pal, 72); crown(c, M, B - 84, 32, pal, 73); roots(M, B, 9, 33);
      pth(c, `M10 ${B}Q22 ${B - 24} 16 ${B - 56}L48 ${B - 56}Q42 ${B - 24} 54 ${B}Q32 ${B + 7} 10 ${B}Z`, a); pth(c, `M36 ${B + 3}Q38 ${B - 24} 36 ${B - 56}H48Q42 ${B - 24} 54 ${B}Z`, d); const g = c.createRadialGradient(M, B - 26, 0, M, B - 26, 16); g.addColorStop(0, '#fffbe0'); g.addColorStop(.5, '#ffd36b'); g.addColorStop(1, '#f0785a'); pth(c, `M${M} ${B - 12}C${M - 20} ${B - 26} ${M - 9} ${B - 42} ${M} ${B - 33}C${M + 9} ${B - 42} ${M + 20} ${B - 26} ${M} ${B - 12}Z`, g);
    } else if (k === 'world') {
      shade(c, M + 8, B - 26, 96, 42); const P = SILVER; for (const [x, y, r, q] of [[2, -150, 42, 1], [158, -150, 42, 2], [M, -210, 62, 3], [34, -196, 46, 4], [126, -196, 46, 5]]) crown(c, x, B + y, r, P, q * 9); roots(M, B - 14, 13, 74);
      pth(c, `M14 ${B - 10}Q54 ${B - 60} 48 ${B - 170}H112Q106 ${B - 60} 146 ${B - 10}Q80 ${B + 14} 14 ${B - 10}Z`, '#e9dfd6'); pth(c, `M92 ${B + 2}Q90 ${B - 70} 90 ${B - 170}H112Q106 ${B - 60} 146 ${B - 10}Q120 ${B} 92 ${B + 2}Z`, '#b5a3b8');
      for (let i = 0; i < 5; i++) pth(c, `M${44 + i * 14} ${B - 14}Q${60 + i * 9} ${B - 80} ${54 + i * 12} ${B - 160}`, 0, 'rgba(255,238,160,.75)', 1.6); door(c, M - 4, B, 24, 38); for (const [x, y] of [[64, -72], [92, -84], [70, -110], [94, -124]]) win(c, x, B + y, 6); crown(c, M, B - 176, 34, P, 77); crown(c, 40, B - 158, 24, P, 78); crown(c, 120, B - 158, 24, P, 79);
    }
  }); o.px = PADX; o.py = tall; return o;
}

/* ---------- Существа ---------- */
/* Плащи: без цветов, которыми занята земля (летняя трава, осенняя охра) */
const CLOAK = [['#7a3f8f', '#a765b8'], ['#2f7f86', '#58b0ad'], ['#b34a55', '#df7a72'], ['#3f5fa8', '#6f90d6'], ['#b0487e', '#e283ab'], ['#443c72', '#7267a6']], HAIR = ['#f4e3a3', '#5b3327', '#e9e6ee', '#c4622f', '#2f2a45'];
/* наряд по занятию: призвание, а пока его нет, самый сильный навык. Дети, пленники и гости в простом плаще */
const garbOf = e => { if (!e.sk || typeof e.sk !== 'object') return ''; const k = e.call || Object.keys(e.sk).reduce((a, b) => e.sk[b] > e.sk[a] ? b : a, 'sing'); return k === 'garden' && e.call && e.pth === 'wine' ? 'wine' : k; };
/* слой с переходом светлоты: светлые плечи, тёмный подол */
function shaded(c, w, h, y0, y1, fn) {
  const o = document.createElement('canvas'); o.width = w * SC; o.height = h * SC; const q = o.getContext('2d'); q.scale(SC, SC); q.lineCap = q.lineJoin = 'round'; fn(q);
  q.globalCompositeOperation = 'source-atop'; const g = q.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(255,240,205,.34)'); g.addColorStop(.38, 'rgba(255,240,205,0)'); g.addColorStop(.45, 'rgba(34,20,62,0)'); g.addColorStop(1, 'rgba(34,20,62,.6)'); q.fillStyle = g; q.fillRect(0, 0, w, h); c.drawImage(o, 0, 0, w, h);
}
function elfSpr(e, fr) {
  const g = garbOf(e);
  return spr(`e${e.look}${e.hair}${e.f}${g}${fr}`, 30, 40, c => {
    const [d, l] = CLOAK[e.look], h = HAIR[e.hair], x = 15, y = 37, s = fr === 1 ? 2.4 : fr === 2 ? -2.4 : 0, SKIN = '#ffd9b8', SK2 = '#e9b48f', GOLD = '#ffe28a', WD = '#7a4a2c'; shade(c, x, y, 7.5, 2.8);
    const short = g === 'guard' || g === 'craft' || g === 'beast', hem = short ? y - 8 : y - 4;
    shaded(c, 30, 40, y - 23, y, c => {
      if (g === 'guard') { pth(c, `M${x - 5} ${y - 21}L${x - 11} ${y - 7}L${x - 5} ${y - 6}Z`, d); pth(c, `M${x - 9} ${y - 25}L${x - 4} ${y - 12}`, 0, WD, 4); pth(c, `M${x - 10.5} ${y - 25}l-1.500 -4M${x - 8.500} ${y - 26}l-.5 -4`, 0, '#fbf1e4', 1.5); }
      if (g === 'study') pth(c, `M${x - 3} ${y - 22}Q${x - 12} ${y - 14} ${x - 10} ${y - 3}L${x} ${y - 4}Z`, d);
      const lw = short ? 3.6 : 3; pth(c, `M${x - 2.4} ${y - 10}L${x - 2.700 + s} ${y - 1}M${x + 2.4} ${y - 10}L${x + 2.700 - s} ${y - 1}`, 0, '#4a3040', lw); if (short) pth(c, `M${x - 2.6 + s * .7} ${y - 4}L${x - 2.700 + s} ${y - 1}M${x + 2.6 - s * .7} ${y - 4}L${x + 2.700 - s} ${y - 1}`, 0, '#6b4636', 4);
      if (short) {
        pth(c, `M${x} ${y - 23}Q${x - 7} ${y - 19} ${x - 6} ${y - 13}L${x - 7.500} ${hem + 1}Q${x} ${hem + 3} ${x + 7.500} ${hem + 1}L${x + 6} ${y - 13}Q${x + 7} ${y - 19} ${x} ${y - 23}Z`, d); pth(c, `M${x} ${y - 23}Q${x - 7} ${y - 19} ${x - 6} ${y - 13}L${x - 7.500} ${hem + 1}Q${x - 4} ${hem + 2.4} ${x - .5} ${hem + 2.2}L${x} ${y - 14}Z`, l); pth(c, `M${x - 5.8} ${y - 13}h11.600`, 0, '#5f3a30', 2);
      } else {
        const w = g === 'sing' ? 10 : 7.5; pth(c, `M${x} ${y - 23}Q${x - 8} ${y - 16} ${x - w} ${hem}Q${x} ${y - 1} ${x + w} ${hem}Q${x + 8} ${y - 16} ${x} ${y - 23}Z`, d); pth(c, `M${x} ${y - 23}Q${x - 8} ${y - 16} ${x - w} ${hem}Q${x - 4} ${y - 2.6} ${x - 1} ${y - 3}Z`, l);
        if (g === 'sing' || g === 'study') pth(c, `M${x - w + .6} ${hem - .8}Q${x} ${y - 2.200} ${x + w - .6} ${hem - .8}`, 0, GOLD, 1.3);
      }
      if (g === 'sing') { pth(c, `M${x + 3} ${y - 19}Q${x + 9} ${y - 17} ${x + 12} ${y - 10}L${x + 7} ${y - 11}Z`, d); pth(c, `M${x - 3} ${y - 19}Q${x - 9} ${y - 17} ${x - 12} ${y - 10}L${x - 7} ${y - 11}Z`, l); }
      if (g === 'cook' || g === 'craft') { const A = g === 'cook' ? ['#f7efe2', '#d8cbbd'] : ['#b98454', '#8f5f3e']; pth(c, `M${x - 3.6} ${y - 19}h7.600l1.400 7l.6 ${hem - y + 11}q-5 1.600 -10.600 0l.4 ${y - 11 - hem}z`, A[0]); pth(c, `M${x + 1.500} ${y - 19}h2.500l1.400 7l.6 ${hem - y + 11}q-2 .8 -4.500 .9z`, A[1]); pth(c, `M${x - 5} ${y - 12.500}h10.500`, 0, A[1], 1.2); }
    });
    if (short || g === 'cook') { pth(c, `M${x - 5.500} ${y - 18.500}L${x - 8.500} ${y - 13}M${x + 5.500} ${y - 18.500}L${x + 9} ${y - 13.500}`, 0, l, 3.4); el(c, x - 8.800, y - 12, 1.7, 1.7, SKIN); el(c, x + 9.400, y - 12.600, 1.7, 1.7, SKIN); }
    if (g === 'sing') { el(c, x - 10.300, y - 10, 1.6, 1.6, SKIN); el(c, x + 10.300, y - 10, 1.6, 1.6, SKIN); }
    if (g === 'craft') { pth(c, `M${x + 9.400} ${y - 9}V${y - 18}`, 0, WD, 1.8); pth(c, `M${x + 6.400} ${y - 19.500}h6.400`, 0, '#c9b8a6', 3.6); }
    if (g === 'beast') { pth(c, `M${x + 9.600} ${y - 1}Q${x + 11} ${y - 16} ${x + 9.500} ${y - 25}q-.4 -4.500 3 -3.500q2 1.600 -.6 3`, 0, WD, 1.9); for (let i = 0; i < 6; i++) el(c, x - 6.600 + i * 2.600, y - 20.500 + Math.sin(i / 5 * 3.14) * 2.2, 2.5, 2.2, i % 2 ? '#cdb79c' : '#efe2cc'); }
    if (g === 'guard') for (const q of [-1, 1]) { el(c, x + q * 6.600, y - 19.500, 4.1, 3.1, '#5b6b78', q * .4); el(c, x + q * 6.900 - .5, y - 20.500, 2.9, 1.7, '#a9bfc6', q * .4); }
    if (g === 'study') { pth(c, `M${x + 3} ${y - 15}l6.500 -1.500v7l-6.500 1.500z`, '#5b3040'); pth(c, `M${x + 4.200} ${y - 14}l4.300 -1v5l-4.300 1z`, '#f7e9c8'); el(c, x + 6, y - 7.600, 1.6, 1.4, SKIN); }
    if (g === 'art') { pth(c, `M${x - 5} ${y - 20.500}Q${x} ${y - 17.500} ${x + 5} ${y - 20.500}`, 0, GOLD, 3.2); pth(c, `M${x - 4} ${y - 20}Q${x - 9} ${y - 18} ${x - 11.500 - Math.abs(s) * .4} ${y - 12}`, 0, GOLD, 2.8); }
    if (!g || g === 'study' || g === 'wine') el(c, x + 1.500, y - 18, 1.5, 1.5, GOLD);
    /* голова */
    const hood = g === 'study';
    if (e.f && !hood) { pth(c, `M${x - 5.500} ${y - 29}Q${x - 10.500} ${y - 20} ${x - 7} ${y - 12.500}Q${x - 4} ${y - 14} ${x - 2.800} ${y - 21.500}Z`, h); pth(c, `M${x - 6} ${y - 25}Q${x - 7.500} ${y - 19} ${x - 6.200} ${y - 14.500}`, 0, 'rgba(40,20,50,.22)', 1); }
    if (!hood) pth(c, `M${x - 5} ${y - 27}L${x - 12} ${y - 31.5}L${x - 4} ${y - 24}ZM${x + 5} ${y - 27}L${x + 12} ${y - 31.5}L${x + 4} ${y - 24}Z`, SK2);
    el(c, x, y - 27, 5.8, 6, SKIN); pth(c, `M${x - 5.200} ${y - 24.500}Q${x - 2} ${y - 20.600} ${x + 3} ${y - 22}Q${x - 2} ${y - 22.200} ${x - 5.200} ${y - 24.500}Z`, SK2);
    pth(c, `M${x - 6.3} ${y - 26}Q${x - 7} ${y - 35} ${x} ${y - 34.5}Q${x + 7} ${y - 35} ${x + 6.2} ${y - 27}Q${x + 3} ${y - 31} ${x - 2} ${y - 30.5}Q${x - 5} ${y - 30} ${x - 6.3} ${y - 26}Z`, h); pth(c, `M${x - 3.500} ${y - 32.400}Q${x} ${y - 34} ${x + 3} ${y - 32.600}`, 0, 'rgba(255,255,255,.4)', 1.2);
    el(c, x + .2, y - 26.3, .9, 1.3, '#38253f'); el(c, x + 3.6, y - 26.3, .9, 1.3, '#38253f'); el(c, x + 4.800, y - 24.300, 1, .6, 'rgba(226,110,100,.5)'); el(c, x - 1.300, y - 24.300, 1, .6, 'rgba(226,110,100,.5)');
    /* головной убор: по нему занятие видно издалека */
    if (g === 'garden' || g === 'wine') { el(c, x, y - 30.500, 11.500, 3, '#b98a3e'); el(c, x - .4, y - 31.200, 11, 2.400, '#efd68c'); pth(c, `M${x - 5.600} ${y - 31}Q${x - 5} ${y - 36} ${x} ${y - 35.800}Q${x + 5} ${y - 36} ${x + 5.600} ${y - 31}Q${x} ${y - 29.400} ${x - 5.600} ${y - 31}Z`, '#f6e3a6'); pth(c, `M${x - 5.500} ${y - 31.800}Q${x} ${y - 30} ${x + 5.500} ${y - 31.800}`, 0, g === 'wine' ? '#7b3a93' : '#c2504a', 1.8); if (g === 'wine') for (const [a, b] of [[-7, -32], [-5, -33], [-6, -30]]) el(c, x + a, y + b, 1.6, 1.6, '#7b3a93'); }
    if (g === 'sing') { for (let i = 0; i < 7; i++) { const a = -2.900 + i * .44, X = x + Math.cos(a) * 6.4, Y = y - 29.500 + Math.sin(a) * 3.8; c.save(); c.translate(X, Y); c.rotate(a); el(c, 1.6, 0, 2.700, 1.3, i % 2 ? '#8fd06a' : '#5aa552'); c.restore(); } el(c, x + 2, y - 33.800, 1.7, 1.7, '#ffb3c8'); el(c, x - 3, y - 33.800, 1.4, 1.4, '#fff6e0'); }
    if (g === 'beast') { pth(c, `M${x - 3.500} ${y - 33}q-1 -2 -6 -2.800M${x - 6} ${y - 34.800}l-3.500 2M${x + 3.500} ${y - 33}q1 -2 6 -2.800M${x + 6} ${y - 34.800}l3.500 2`, 0, '#e9d3ae', 1.7); pth(c, `M${x - 6} ${y - 31}Q${x} ${y - 33.500} ${x + 6} ${y - 31}`, 0, WD, 1.5); }
    if (hood) { pth(c, `M${x + 6.200} ${y - 27}Q${x + 6} ${y - 36.500} ${x - 2} ${y - 36}L${x - 13} ${y - 33.500}Q${x - 9} ${y - 31} ${x - 8} ${y - 25}Q${x - 7} ${y - 20.500} ${x} ${y - 20.300}Q${x - 5} ${y - 23} ${x - 4.800} ${y - 27.500}Q${x - 4} ${y - 32.500} ${x + 1} ${y - 32.500}Q${x + 5} ${y - 32} ${x + 6.200} ${y - 27}Z`, l); pth(c, `M${x - 13} ${y - 33.500}Q${x - 9} ${y - 31} ${x - 8} ${y - 25}Q${x - 7} ${y - 20.500} ${x} ${y - 20.300}Q${x - 6.500} ${y - 23} ${x - 6.600} ${y - 28}Q${x - 7} ${y - 32} ${x - 13} ${y - 33.500}Z`, d); pth(c, `M${x + 6} ${y - 27.500}Q${x + 5} ${y - 32.200} ${x + 1} ${y - 32.500}Q${x - 4} ${y - 32.500} ${x - 4.800} ${y - 27.500}`, 0, GOLD, 1); }
    if (g === 'guard') { pth(c, `M${x - 6.300} ${y - 29.500}Q${x} ${y - 32.800} ${x + 6.300} ${y - 29.500}`, 0, '#a9bfc6', 2); pth(c, `M${x - 5} ${y - 31}Q${x - 10} ${y - 34} ${x - 11} ${y - 36}Q${x - 5} ${y - 36} ${x - 3} ${y - 32}Z`, '#fbf1e4'); }
    if (g === 'craft') { pth(c, `M${x - 6.200} ${y - 30}Q${x} ${y - 33} ${x + 6.200} ${y - 30}`, 0, '#c2504a', 2.4); pth(c, `M${x - 6} ${y - 30}l-4.500 1.500M${x - 6} ${y - 30}l-3.500 3.500`, 0, '#c2504a', 1.6); }
    if (g === 'art') { el(c, x - 1.500, y - 32.500, 8.500, 3.2, d, -.14); el(c, x - 2.500, y - 33.400, 6.500, 1.8, l, -.14); pth(c, `M${x + 3} ${y - 34}Q${x + 7} ${y - 36.500} ${x + 10} ${y - 35}Q${x + 7} ${y - 33} ${x + 3} ${y - 33}Z`, '#fbf1e4'); }
    if (g === 'cook') { el(c, x - 3.500, y - 33.400, 4, 2.600, '#f7efe2'); el(c, x + 3.500, y - 33.400, 4, 2.600, '#e3d7c8'); el(c, x, y - 34, 4.500, 2, '#fffaf0'); pth(c, `M${x - 5.500} ${y - 31.500}Q${x} ${y - 33.200} ${x + 5.500} ${y - 31.500}`, 0, '#d8cbbd', 2); }
  });
}
function foeSpr(k, fr) {
  if (FOE[k].spr) return FOE[k].spr(fr);
  const big = k === 'demon' ? 1.7 : k === 'troll' ? 1.75 : k === 'orc' ? 1.3 : 1;
  if (k === 'saw') return spr('fsaw' + fr, 92, 80, c => { shade(c, 46, 72, 38, 9); pth(c, 'M14 66V40h44v26z', '#7b4a3c'); pth(c, 'M36 66V40h22v26z', '#57342f'); pth(c, 'M20 40V18h9v22z', '#4a4452'); for (let i = 0; i < 3; i++) el(c, 25 + i * 3 + fr * 2, 12 - i * 5, 5 + i * 2, 4 + i, 'rgba(90,84,104,.55)'); for (const x of [20, 40, 54]) { el(c, x, 67, 8, 8, '#3a3342'); el(c, x, 67, 3, 3, '#c9b7a0'); } pth(c, 'M50 46L70 44v6H50z', '#8b8596'); c.save(); c.translate(72, 47); c.rotate(fr * .3); let p = ''; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, r = i % 2 ? 17 : 13; p += (i ? 'L' : 'M') + Math.cos(a) * r + ' ' + Math.sin(a) * r; } pth(c, p + 'Z', '#cfd3de', '#8b8596', 1); c.restore(); el(c, 72, 47, 4, 4, '#57342f'); el(c, 48, 34, 6, 7, '#8fae5a'); pth(c, 'M41 30Q48 22 55 30z', '#b03a3a'); });
  return spr('f' + k + fr, 40 * big, 44 * big, c => {
    c.scale(big, big); const x = 20, y = 40, s = fr === 1 ? 2.6 : fr === 2 ? -2.6 : 0, G1 = k !== 'lumber' && k !== 'xbow', sk = !G1 ? '#f0c3a0' : k === 'orc' ? '#6f8a5c' : k === 'demon' ? '#b3263f' : k === 'troll' ? '#7f8a93' : '#9ab84e', cl = { lumber: '#c23b36', goblin: '#6b4a3a', bow: '#4d5a6b', xbow: '#4a5468', torch: '#5a3350', orc: '#3f3a48', troll: '#6d5a44', demon: '#3a1026' }[k]; shade(c, x, y, 9, 3);
    pth(c, `M${x - 3} ${y - 9}L${x - 3 + s} ${y - 1}M${x + 3} ${y - 9}L${x + 3 - s} ${y - 1}`, 0, k === 'lumber' ? '#3c4a70' : '#3b2b33', 4);
    pth(c, `M${x - 7.5} ${y - 7}Q${x - 9} ${y - 20} ${x} ${y - 21}Q${x + 9} ${y - 20} ${x + 7.5} ${y - 7}Z`, cl); if (!G1) pth(c, `M${x - 8} ${y - 13}h16M${x - 3} ${y - 20}v13M${x + 3} ${y - 20}v13`, 0, '#7a1f2a', 1.6);
    if (k === 'demon') { pth(c, `M${x - 7} ${y - 18}L${x - 19} ${y - 30}L${x - 17} ${y - 10}ZM${x + 7} ${y - 18}L${x + 19} ${y - 30}L${x + 17} ${y - 10}Z`, '#5c1730'); pth(c, `M${x - 4} ${y - 29}Q${x - 11} ${y - 32} ${x - 9} ${y - 39}M${x + 4} ${y - 29}Q${x + 11} ${y - 32} ${x + 9} ${y - 39}`, 0, '#f3e0c8', 2.6); } else if (G1 && k !== 'troll') pth(c, `M${x - 5} ${y - 26}L${x - 15} ${y - 30}L${x - 5} ${y - 21}ZM${x + 5} ${y - 26}L${x + 15} ${y - 30}L${x + 5} ${y - 21}Z`, sk);
    el(c, x, y - 25, 6.5, 6.3, sk); if (!G1) { pth(c, `M${x - 6.5} ${y - 25}Q${x} ${y - 11} ${x + 6.5} ${y - 25}Q${x} ${y - 21} ${x - 6.5} ${y - 25}Z`, '#6b3a22'); pth(c, `M${x - 7} ${y - 27}Q${x} ${y - 38} ${x + 7} ${y - 27}Z`, '#3f5f4a'); } else pth(c, `M${x - 1} ${y - 21}l1.5 -3l1.5 3M${x + 2} ${y - 21}l1.5 -3l1.5 3`, '#fff6e0'); if (k === 'orc') pth(c, `M${x - 7} ${y - 27}Q${x} ${y - 37} ${x + 7} ${y - 27}z`, '#8d8794');
    el(c, x + .5, y - 26, 1.1, 1.2, G1 ? '#ffdf4d' : '#33222a'); el(c, x + 4, y - 26, 1.1, 1.2, G1 ? '#ffdf4d' : '#33222a');
    if (k === 'demon') pth(c, `M${x + 7} ${y - 12}l7 3M${x - 7} ${y - 12}l-7 3`, 0, sk, 3.4); else if (k === 'xbow') { pth(c, `M${x + 7} ${y - 4}L${x + 13} ${y - 33}`, 0, '#6b4028', 2.8); pth(c, `M${x + 12} ${y - 33}l9 -4q3 7 -1 14l-10 -4z`, '#d3d7e2'); pth(c, `M${x + 12} ${y - 33}l-8 -5q-4 6 -1 12l8 -1z`, '#b4bccb'); } else if (k === 'bow') pth(c, `M${x + 9} ${y - 24}Q${x + 17} ${y - 15} ${x + 9} ${y - 6}V${y - 24}`, 0, '#e3b878', 1.6); else if (k === 'torch') { pth(c, `M${x + 8} ${y - 12}L${x + 13} ${y - 25}`, 0, '#7a4a2c', 2.5); el(c, x + 13.5, y - 29, 4, 6, '#ff7a3c'); el(c, x + 13.5, y - 28, 2, 3.6, '#ffe28a'); } else if (k === 'troll') pth(c, `M${x + 8} ${y - 10}L${x + 15} ${y - 30}`, 0, '#5f3a30', 5.5); else { pth(c, `M${x + 8} ${y - 8}L${x + 13} ${y - 27}`, 0, '#7a4a2c', 2.3); if (k !== 'goblin') pth(c, `M${x + 11} ${y - 29}l8 0l-1.5 8l-7.5 -3z`, '#d3d7e2'); else pth(c, `M${x + 12} ${y - 25}l2 -8l2 7z`, '#d3d7e2'); }
  });
}
function animSpr(k, fr, fm) {
  return spr('a' + k + (fm ? 'f' : '') + fr, 56, 50, c => {
    const x = 26, y = 46, s = fr === 1 ? 2 : fr === 2 ? -2 : 0;
    if (k === 'hare') { shade(c, x, y, 8, 3); const o = fr ? -3 : 0; el(c, x - 1, y - 5 + o, 7, 5, '#b99a7e'); el(c, x - 7, y - 6 + o, 2.4, 2.4, '#fff'); el(c, x + 6, y - 9 + o, 4, 3.8, '#c9ab8d'); el(c, x + 4, y - 16 + o, 1.6, 5, '#b99a7e', -.2); el(c, x + 7, y - 16 + o, 1.6, 5, '#d9bda2', .1); el(c, x + 7.4, y - 9.6 + o, .8, .9, '#30202a'); return; }
    if (k === 'owl') { shade(c, x, y, 7, 2.6); const o = -10 - (fr ? 3 : 0); if (fr) { el(c, x - 9, y + o - 1, 8, 3.4, '#8f6a4c', fr === 1 ? -.5 : .4); el(c, x + 9, y + o - 1, 8, 3.4, '#8f6a4c', fr === 1 ? .5 : -.4); } el(c, x, y + o, 6.5, 8, '#a57c58'); el(c, x, y + o + 2, 4, 5, '#ecd9b8'); el(c, x - 2.6, y + o - 4, 2.8, 2.8, '#fff3cf'); el(c, x + 2.6, y + o - 4, 2.8, 2.8, '#fff3cf'); el(c, x - 2.4, y + o - 4, 1.2, 1.4, '#30202a'); el(c, x + 2.4, y + o - 4, 1.2, 1.4, '#30202a'); return; }
    const q = { deer: ['#b9763f', '#dba066', 1], stag: ['#dfe6f2', '#ffffff', 1.12], wolf: ['#6d7387', '#a4abc0', .9], bear: ['#5e3b30', '#8a5b45', 1.35], goat: fm ? ['#cfc0ad', '#fbf5ea', .8] : ['#94816f', '#c9b69f', .95] }[k]; if (k === 'deer') { if (fm) q[0] = '#c08a58', q[1] = '#e8bd86', q[2] = .92; else q[0] = '#9c5f33', q[1] = '#c98a50', q[2] = 1.06; } const z = q[2], L = k === 'bear' ? 8 : k === 'wolf' ? 9 : k === 'goat' ? 10 : 14, by = y - L - 5 * z; shade(c, x, y, 15 * z, 4);
    for (const [a, b] of [[-9, s], [-5, -s], [6, -s], [10, s]]) pth(c, `M${x + a * z} ${by + 3}L${x + a * z + b} ${y - 1}`, 0, q[0], k === 'bear' ? 6 : 3); el(c, x, by, 13 * z, 6.6 * z, q[0]); el(c, x - 1, by - 2 * z, 11 * z, 4 * z, q[1]);
    if (k === 'wolf') pth(c, `M${x - 11} ${by - 1}Q${x - 20} ${by - 4} ${x - 21} ${by + 5}Q${x - 16} ${by + 2} ${x - 10} ${by + 3}Z`, q[0]);
    const hx = x + 14 * z, hy = by - (k === 'deer' || k === 'stag' ? 12 : 5); if (hy < by - 8) pth(c, `M${x + 8} ${by - 2}L${hx} ${hy + 2}`, 0, q[0], 6); el(c, hx, hy, 5.5 * z, 4.6 * z, q[1]); el(c, hx + 5 * z, hy + 1.4 * z, 3.4 * z, 2.5 * z, q[0]);
    if (k === 'deer' && fm) {
      for (const [a, b] of [[-8, -3], [-3, -4.500], [2, -3.500], [-5.500, -.5], [0, -1], [5, -.5]]) el(c, x + a, by + b, 1.2, 1, '#fff6e0'); el(c, x - 12, by - .5, 2.4, 3, '#fff6e0');
      el(c, hx - 6, hy - 4.500, 4.6, 2, q[0], .5); el(c, hx - 5.800, hy - 4.400, 3, 1.1, '#f0b8a0', .5); el(c, hx - .5, hy - 6.500, 1.7, 4.2, q[0], -.15);
    } else if (k === 'deer' || k === 'stag') {
      const h = k === 'stag' ? 1.4 : 1.25, v = k === 'stag' ? .62 : .74; if (k === 'deer') { pth(c, `M${x + 7} ${by - 4}L${hx - 3} ${hy + 1}L${hx + 2} ${hy + 5}Q${x + 14} ${by + 1} ${x + 12} ${by + 5}Q${x + 7} ${by + 4} ${x + 7} ${by - 4}Z`, '#7a4627'); el(c, hx - 5, hy - 1.500, 3.2, 1.5, q[0], .3); }
      pth(c, `M${hx - 2} ${hy - 4}q${-6 * h} ${-6 * v} ${-3 * h} ${-13 * v}M${hx - 4.4 * h} ${hy - 4 - 6 * v}l${-5 * h} ${-3 * v}M${hx + 1} ${hy - 4}q${5 * h} ${-5 * v} ${4 * h} ${-13 * v}M${hx + 4 * h} ${hy - 4 - 6 * v}l${5 * h} ${-3 * v}`, 0, k === 'stag' ? '#ffe28a' : '#f0dcb4', 2);
    } else if (k === 'goat' && fm) {
      for (let i = 0; i < 5; i++) el(c, x - 9 + i * 4.300, by + 3.600 + i % 2, 2.6, 2.4, i % 2 ? '#e8dcc8' : '#fbf5ea'); el(c, x - 4.500, by + 6.800, 3.4, 2.7, '#f0a9a0'); pth(c, `M${x - 6} ${by + 8.500}v2M${x - 3} ${by + 8.500}v2`, 0, '#e08c86', 1.4);
      el(c, x - 11, by - 3.4, 2.4, 2, '#fffaf0', -.5); pth(c, `M${hx - 1.500} ${hy - 3}q-.5 -3.500 -3 -4.500M${hx + 1.2} ${hy - 3.4}q.5 -3.500 -1 -5`, 0, '#a08d7c', 1.8); el(c, hx - 5, hy + .6, 3.4, 1.4, q[0], -.4);
    } else if (k === 'goat') {
      for (let i = 0; i < 6; i++) pth(c, `M${x - 10 + i * 4} ${by + 3}l1 6l2 -5.500z`, i % 2 ? '#94816f' : '#b5a28c'); for (let i = 0; i < 4; i++) pth(c, `M${x + 5 + i * 2} ${by - 5 + i}l-1 7l3 -4z`, '#6d5a4b'); el(c, x - 12, by - 4.500, 2.4, 2, '#c9b69f', -.5);
      pth(c, `M${hx - 2} ${hy - 3}Q${hx - 4} ${hy - 14} ${hx - 12} ${hy - 13}Q${hx - 17} ${hy - 11} ${hx - 15} ${hy - 5}M${hx + 1.500} ${hy - 3.4}Q${hx + 1} ${hy - 17} ${hx - 9} ${hy - 17}`, 0, '#4f4038', 3); pth(c, `M${hx - 3.300} ${hy - 7}l2.400 -.8M${hx - 6} ${hy - 11}l1.700 -2M${hx + .2} ${hy - 9}l2 -.4`, 0, '#a08d7c', 1); el(c, hx - 5, hy + .4, 3.2, 1.4, q[0], .3); pth(c, `M${hx + 1.500} ${hy + 3}l1.500 8l3.500 -7.500z`, '#efe2cc');
    } else if (k === 'wolf') pth(c, `M${hx - 4} ${hy - 3}l0 -7l4 4zM${hx} ${hy - 4}l2 -6l2 5z`, q[0]); else { el(c, hx - 4, hy - 6, 3, 3, q[0]); el(c, hx + 3, hy - 6, 3, 3, q[0]); } el(c, hx + 1.5, hy - .8, 1, 1.1, '#2a1a24');
  });
}
function tierSpr(sp, s, k) {
  return spr(`tier${sp}${s}${k}`, 76, 84, c => {
    const pal = PAL[sp][s] || SNOW, [a, d] = WOOD[sp], x = 38, y = 74; trunk(c, x, y + 8, 12, 24, a, d); for (const q of [-1, 1]) pth(c, `M${x + q * 3} ${y + 2}Q${x + q * 14} ${y - 2} ${x + q * 24} ${y - 10}`, 0, d, 3.4);
    crown(c, x + 3, y - 52, 17, pal, 88); pth(c, `M${x - 30} ${y - 14}h60l-8 9h-44z`, '#d29a60'); pth(c, `M${x + 4} ${y - 14}h26l-8 9h-18z`, '#a06a48');
    pth(c, `M${x - 17} ${y - 14}Q${x - 21} ${y - 40} ${x} ${y - 44}Q${x + 21} ${y - 40} ${x + 17} ${y - 14}Z`, '#c98d55'); pth(c, `M${x + 5} ${y - 14}Q${x + 8} ${y - 34} ${x} ${y - 44}Q${x + 21} ${y - 40} ${x + 17} ${y - 14}Z`, '#8f5a40'); win(c, x - 7, y - 26, 3.8); win(c, x + 8, y - 26, 3.4);
    pth(c, `M${x - 26} ${y - 36}Q${x - 14} ${y - 58} ${x + 2} ${y - 50}Q${x - 6} ${y - 36} ${x - 26} ${y - 36}Z`, pal[1]); pth(c, `M${x + 26} ${y - 36}Q${x + 14} ${y - 58} ${x - 2} ${y - 50}Q${x + 6} ${y - 36} ${x + 26} ${y - 36}Z`, pal[0]);
    for (let i = 0; i < 8; i++) pth(c, `M${x - 28 + i * 8} ${y - 14}v-7`, 0, '#f0cf95', 1.5); pth(c, `M${x - 29} ${y - 21}h58`, 0, '#f0cf95', 1.7);
  });
}
const TIERY = { bud: 56, leaf: 56, store: 66, tower: 112, lib: 84, clan: 72 };
function entSpr(s, fr) { return spr('ent' + s + fr, 80, 100, c => { const [a, d] = WOOD[s], x = 40, y = 94, q = fr === 1 ? 4 : fr === 2 ? -4 : 0; shade(c, x, y, 22, 6); trunk(c, x - 8 + q, y, 9, 32, a, d, 4 - q); trunk(c, x + 8 - q, y, 9, 32, a, d, -4 + q); pth(c, `M${x - 12} ${y - 24}Q${x - 15} ${y - 58} ${x} ${y - 62}Q${x + 15} ${y - 58} ${x + 12} ${y - 24}Q${x} ${y - 18} ${x - 12} ${y - 24}Z`, a); pth(c, `M${x + 2} ${y - 20}V${y - 62}Q${x + 15} ${y - 58} ${x + 12} ${y - 24}Z`, d); pth(c, `M${x - 11} ${y - 48}Q${x - 27} ${y - 42 + q} ${x - 26} ${y - 20 + q}M${x + 11} ${y - 48}Q${x + 27} ${y - 42 - q} ${x + 26} ${y - 20 - q}`, 0, a, 7); crown(c, x, y - 72, 19, PAL[s][1], 5); el(c, x - 4, y - 48, 2.4, 3, '#ffe97a'); el(c, x + 5, y - 48, 2.4, 3, '#ffe97a'); pth(c, `M${x - 6} ${y - 38}q6 5 13 0`, 0, '#3a1f2a', 2); }); }
function cropSpr(k0, g, s) { const q0 = CROPS[k0] || {}, k = q0.im || k0, u = c => q0.hue && q0.hue[c] || c, st = g < 0 ? 0 : g < .35 ? 1 : g < 1 ? 2 : 3; return spr(`c${k0}${st}`, 32, 40, c => { pth(c, 'M2 11Q16 7 30 11V36Q16 39 2 36Z', '#6b4438'); for (let i = 0; i < 3; i++) pth(c, `M4 ${17 + i * 8}q12 -3 24 0`, 0, '#8a5b46', 2.4); if (!st || k === 'vine') return; for (const [x, y] of [[9, 20], [23, 20], [9, 34], [23, 34]]) { if (k === 'shroom') { const z = [0, .4, .75, 1.1][st]; el(c, x, y - 2 * z, 1.8 * z, 4 * z, '#f5e8d6'); el(c, x, y - 6 * z, 6 * z, 4 * z, st > 2 ? u('#c06ad0') : u('#8f6a9c')); el(c, x - 2 * z, y - 7 * z, 1.4 * z, z, '#fff'); } else if (k === 'grain') { const h = [0, 5, 13, 17][st], f = st > 2 ? u('#e9d9a0') : u('#9fc487'); for (const q of [-3, 0, 3]) { pth(c, `M${x + q} ${y}q${q * .3} ${-h * .6} ${q * .6} ${-h}`, 0, st > 2 ? u('#c9ad62') : u('#6fa35c'), 1.4); if (st > 1) el(c, x + q * 1.7, y - h - 1, 1.9, 4, f, q * .1); } } else { const h = [0, 5, 10, 13][st], f = k === 'moon' ? '#7fc7c4' : u('#5f9e46'); pth(c, `M${x} ${y}v${-h}`, 0, f, 1.8); for (const q of [-1, 1]) el(c, x + q * h * .3, y - h * .6, h * .36, h * .2, f, q * -.6); if (st > 2) { if (k === 'moon') { el(c, x, y - h - 1, 4, 4, '#f3fbff'); el(c, x + 1.6, y - h - 2, 3, 3, '#9fd8e6'); } else for (const [a, b] of [[-3, -6], [3, -8], [0, -12]]) el(c, x + a, y + b, 2.5, 2.5, u('#e2405a')); } } } }); }

/* ---------- Земля ---------- */
/* земля это фон: пятна близкие по светлоте и не яркие, чтобы взгляд шёл к эльфам и постройкам */
const GROUND = [['#86a557', '#92b15f', '#9fbd6a'], ['#809d50', '#8da957', '#9bb462'], ['#a8915a', '#b39b60', '#bfa76b'], ['#d0dae7', '#dae4ef', '#e8eff7']];
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
let ground = null, gKey = '', gNext = null; // gNext: земля следующего времени года, её пишут по частям заранее
const gSig = () => { let h = 0; for (let i = 0; i < NN; i++) h = Math.imul(h, 31) + MODS.mech.natural(i) * 8 + G.gr[i] | 0; return h; };
function drawGround(s) {
  const key = G.seed + ':' + s + ':' + N; if (gKey === key) return; const q = gNext; gNext = null; gKey = key;
  if (q && q.key === key && q.sig === gSig()) { while (!q.it.next().done); const o = ground; ground = q.cv; if (o) o.width = o.height = 0; return; }
  if (!ground) ground = document.createElement('canvas'); for (const _ of groundGen(s, ground));
}
/* за полмесяца до смены времени года готовим землю и спрайты понемногу, по 3 мс за кадр: иначе первый кадр сезона замирает */
function warmSeason() {
  const a = season(), at = t => Math.floor(t / DAY / SEASON_DAYS) % 4; if (at(G.t) !== a || at(G.t + 45) === a) { if (gNext && gNext.key !== G.seed + ':' + (a + 1) % 4 + ':' + N) gNext = null; return; }
  const s = (a + 1) % 4, key = G.seed + ':' + s + ':' + N, t0 = performance.now();
  if (!gNext || gNext.key !== key) { const cv = document.createElement('canvas'); gNext = { key, sig: gSig(), cv, it: groundGen(s, cv), i: 0 }; }
  const q = gNext; while (performance.now() - t0 < 3) {
    if (q.i < NN) { const i = q.i++, w = G.tree[i], c = G.crop[i]; if (w && !w.o) treeSpr(w, i, s); if (c) cropSpr(c.k, c.g, s); }
    else if (q.i < NN + G.blds.length) { const b = G.blds[q.i++ - NN]; if (b.k !== 'room') b.hut ? rmHut(s) : buildSpr(b.k, b.sp, s); }
    else if (q.it.next().done) return;
  }
}
function* groundGen(s, ground) {
  const Q = 8, n = N * Q, a = document.createElement('canvas'); a.width = a.height = n; const c = a.getContext('2d'), im = c.createImageData(n, n), D = im.data;
  const n1 = noise(G.seed + 11, 26), n2 = noise(G.seed + 12, 7), P = GROUND[s].map(hex), W = s === 3 ? [hex('#a9c6dc'), hex('#7fa6c8'), hex('#5f8bb5')] : [hex('#7cc3c4'), hex('#4d9fb4'), hex('#2f7396')], bank = s === 3 ? hex('#b9c3d3') : hex('#d8c48c');
  const GN = G.gr.map((v, i) => MODS.mech.natural(i)); // отвод воды рисует mech.js поверх
  const K = N + 2, mk = f => { const m = new Uint8Array(K * K); for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) m[y * K + x] = f(GN[ix(Math.max(0, Math.min(N - 1, x - 1)), Math.max(0, Math.min(N - 1, y - 1)))]) ? 1 : 0; return m; }; // с каймой в клетку: край повторяется
  const bil = (x, y, m) => { x -= .5; y -= .5; const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, i = (Y + 1) * K + X + 1; return (m[i] * (1 - u) + m[i + 1] * u) * (1 - v) + (m[i + K] * (1 - u) + m[i + K + 1] * u) * v; };
  const wet = mk(q => q === 2 || q === 3), dp = mk(q => q === 3), md = mk(q => q === 1);
  yield; for (let y = 0; y < n; y++) { if (!(y % 8)) yield; for (let x = 0; x < n; x++) { const X = x / Q, Y = y / Q, w = bil(X, Y, wet) + (n2(x, y) - .5) * .16; let o;
    if (w > .5) { const d = bil(X, Y, dp) + (n1(x, y) - .5) * .2; o = d > .6 ? W[2] : w > .72 ? W[1] : W[0]; } else if (w > .36) o = bank; else { const v = n1(x, y) * .7 + n2(x, y) * .3 + bil(X, Y, md) * .22; o = v > .72 ? P[2] : v > .46 ? P[1] : P[0]; }
    const i = (y * n + x) * 4; D[i] = o[0]; D[i + 1] = o[1]; D[i + 2] = o[2]; D[i + 3] = 255; } }
  c.putImageData(im, 0, 0); if (ground.width !== N * T) ground.width = ground.height = N * T; const g = ground.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(a, 0, 0, N * T, N * T); yield;
  const R = rng(G.seed + s); g.lineCap = 'round';
  for (let i = 0; i < 5200 * NN / 4096; i++) { if (!(i % 200)) yield; const x = R() * N, y = R() * N, k = GN[ix(x | 0, y | 0)], px = x * T, py = y * T; if (k > 1) { if (k < 4 && R() < .35) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 5, py - 3, px + 11, py); g.stroke(); } continue; }
    if (s === 3) { if (R() < .3) el(g, px, py, 5, 1.8, 'rgba(255,255,255,.7)'); continue; } g.strokeStyle = GROUND[s][R() < .5 ? 0 : 2]; if (n2(x * Q + 40, y * Q) < .5) { R(); continue; } /* трава кучками, между ними пусто */ g.lineWidth = 1.4; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 2, py - 5); g.moveTo(px + 2, py); g.lineTo(px + 3, py - 6); g.moveTo(px + 4, py); g.lineTo(px + 7, py - 4); g.stroke();
    if (k === 1 && R() < (s === 2 ? .12 : .4)) { const f = ['#f3ecd8', '#dfa9bb', '#bda6d6', '#e5c878'][R() * 4 | 0]; el(g, px - 2, py - 6, 2, 2, f); el(g, px + 7, py - 5, 1.7, 1.7, f); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (G.gr[ix(x, y)] === 4) { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(q => inb(x + q[0], y + q[1]) && G.gr[ix(x + q[0], y + q[1])] === 4).length, r = 11 + R() * 7 + nb * 1.6, X = x * T + 16 + (y % 2 ? 7 : -7) + (R() - .5) * 12, Y = y * T + 18 + (R() - .5) * 12; /* внутри скалы камни крупнее и заходят друг на друга, чтобы не стояли рядами */ el(g, X + 4, Y + 9, r * 1.1, r * .5, 'rgba(24,26,52,.25)'); pth(g, `M${X - r} ${Y + 9}L${X - r * .8} ${Y - r * .5}L${X - r * .1} ${Y - r}L${X + r * .8} ${Y - r * .4}L${X + r} ${Y + 9}Z`, '#8d8199'); pth(g, `M${X - r * .8} ${Y - r * .5}L${X - r * .1} ${Y - r}L${X + r * .8} ${Y - r * .4}L${X} ${Y - 1}Z`, s === 3 ? '#fff' : '#b9aebf'); pth(g, `M${X} ${Y - 1}L${X + r * .8} ${Y - r * .4}L${X + r} ${Y + 9}L${X + 3} ${Y + 9}Z`, '#6d617c'); }
}
