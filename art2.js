/* Песни леса: спрайты стен, мостов, мастерских, образов, снаряжения, погоды и руды. Подключать после art.js.
   Всё, что стоит на карте, рисуется так: c.drawImage(p, x * T - p.px, y * T - p.py, p.w, p.h), где x, y — левая верхняя клетка. */

const xAt = (o, px, py) => { o.px = px; o.py = py; return o; };
const xLeaf = (c, x, y, w, h, r, f, l) => { c.save(); c.translate(x, y); c.rotate(r); pth(c, `M${-w / 2} 0Q${-w * .15} ${-h} ${w / 2} 0Q${-w * .1} ${h * .7} ${-w / 2} 0Z`, f); if (l) pth(c, `M${-w / 2} 0Q0 ${-h * .3} ${w / 2} 0`, 0, l, Math.max(.7, w / 30)); c.restore(); };
const xLeaves = (sp, s) => PAL[sp][s] || SNOW;
/* клуб листвы: тень, тело, блик; зимой снежная шапка */
const xPuff = (c, x, y, r, p) => { el(c, x + .6, y + 1.2, r, r * .85, p[0]); el(c, x - .3, y - .3, r * .86, r * .72, p[1]); el(c, x - r * .28, y - r * .35, r * .42, r * .3, p[2]); };
const xSpark = (c, x, y, r, f) => pth(c, `M${x} ${y - r}Q${x + r * .2} ${y - r * .2} ${x + r} ${y}Q${x + r * .2} ${y + r * .2} ${x} ${y + r}Q${x - r * .2} ${y + r * .2} ${x - r} ${y}Q${x - r * .2} ${y - r * .2} ${x} ${y - r}Z`, f || '#fff8d0');
const xGlow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},.85)`); g.addColorStop(.45, `rgba(${col},.35)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const xFlower = (c, x, y, r, f, m) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; el(c, x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7, r * .62, r * .62, f); } el(c, x, y, r * .45, r * .45, m || '#ffd45c'); };

/* ---------- Живая стена ---------- */
const XW = { H: 26, f0: 12, f1: 30, v0: 5, v1: 27 };

/* верх стены вдоль оси север-юг: от y0 до y1 (уже поднято на высоту стены) */
function xWallRun(c, y0, y1, sp, s) {
  const { v0, v1 } = XW, [a, d] = WOOD[sp], p = xLeaves(sp, s);
  c.fillStyle = d; c.fillRect(v0, y0, v1 - v0, y1 - y0);
  c.fillStyle = a; c.fillRect(v0 + 1, y0, v1 - v0 - 6, y1 - y0);
  c.save(); c.beginPath(); c.rect(v0 - 6, y0, v1 - v0 + 12, y1 - y0); c.clip();
  for (let y = -40; y <= 40; y += 8) { el(c, v0 + 1, y + 3, 3.4, 4.6, a); el(c, v1 - 1, y + 7, 3.4, 4.6, d); }
  for (const [ph, col, lw] of [[0, d, 4], [3.14, d, 4], [0, a, 2], [3.14, a, 2]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let y = -40; y <= 40; y += 2) c[y > -40 ? 'lineTo' : 'moveTo'](16 + 5 * Math.sin(y * .19635 + ph), y); c.stroke(); }
  if (s === 3) { for (let y = -40; y <= 40; y += 16) { el(c, 13, y, 6.6, 4.6, '#cfdcec'); el(c, 12.4, y - 1, 5.2, 3.2, '#fff'); el(c, 20, y + 8, 6, 4, '#cfdcec'); el(c, 19.5, y + 7, 4.6, 2.8, '#fff'); el(c, 16, y + 4, 3, 2, '#eef4fa'); } }
  else { c.fillStyle = p[0]; c.fillRect(v0 + 1, y0, v1 - v0 - 2, y1 - y0); for (let y = -40; y <= 40; y += 8) { const o = y & 8 ? 1 : -1; xPuff(c, 16 - o * 4.5, y, 6.6, p); xPuff(c, 16 + o * 5, y + 4, 5.8, p); xLeaf(c, v1 - 1, y + 1, 8, 4.5, .5, p[1], p[2]); xLeaf(c, v0 + 1, y + 5, 8, 4.5, 2.6, p[1], p[2]); } }
  if (sp === 'apple' && s === 0) for (let y = -32; y <= 40; y += 16) xFlower(c, 17, y + 2, 2.4, '#fff0f4');
  c.restore();
}

function wallSpr(sp, mask, s) {
  return spr(`xw${sp}${mask}${s}`, 42, 70, c => {
    c.translate(4, 34);
    const { H, f0, f1, v0, v1 } = XW, n = mask & 1, e = mask & 2, so = mask & 4, w = mask & 8, [a, d] = WOOD[sp], p = xLeaves(sp, s), x0 = w ? 0 : v0, x1 = e ? 32 : v1, lite = sp === 'birch' ? '#fbf6ea' : sp === 'apple' ? '#bd826a' : '#ae7a4e';
    c.fillStyle = 'rgba(24,26,52,.24)';
    c.beginPath(); c.roundRect(x0 + (w ? 0 : 2), f1 - 7, x1 - x0 + (e ? 0 : 3), 11, [0, e ? 0 : 6, e ? 0 : 6, 0]); c.fill();
    if (n || so) c.fillRect(v1, n ? 0 : f0, 5, (so ? 32 : f1) - (n ? 0 : f0));
    if (n) xWallRun(c, -H, f0 - H + 5, sp, s);
    /* лицевая сторона: сросшиеся стволы, по четыре на клетку */
    const top = f1 - H, face = new Path2D(`M${x0} ${top}H${x1}V${e ? f1 : f1 - 5}${e ? '' : `Q${x1} ${f1} ${x1 - 5} ${f1}`}H${w ? x0 : x0 + 5}${w ? '' : `Q${x0} ${f1} ${x0} ${f1 - 5}`}Z`);
    for (let i = 0; i < 4; i++) { const x = i * 8 + 4; if (x > x0 && x < x1) el(c, x, f1 - .5, 5.6, 3, i % 2 ? d : a); }
    c.fillStyle = a; c.fill(face); c.save(); c.clip(face);
    for (let i = 0; i < 4; i++) { const x = i * 8; pth(c, `M${x + 6.2} ${top}Q${x + 4.6} ${top + 13} ${x + 6.8} ${f1}H${x + 9}V${top}Z`, d); pth(c, `M${x + 2} ${top + 2}Q${x + 1} ${top + 14} ${x + 2.4} ${f1 - 3}`, 0, lite, 1.8); }
    if (sp === 'birch') for (const [x, y] of [[2, 8], [11, 17], [19, 11], [27, 21], [12, 4], [28, 6]]) pth(c, `M${x} ${top + y}h4`, 0, '#4b4148', 1.7);
    /* сплетённый пояс-корень, период ровно в клетку */
    for (const [ph, y, lw] of [[0, f1 - 11, 3.2], [3.14, f1 - 9, 2.6]]) for (const [dy, col, k] of [[1.3, d, 1], [0, ph ? a : lite, .7]]) { c.strokeStyle = col; c.lineWidth = lw * k; c.beginPath(); for (let x = -2; x <= 34; x += 2) c[x > -2 ? 'lineTo' : 'moveTo'](x, y + dy + 4 * Math.sin(x * .19635 + ph)); c.stroke(); }
    if (!e) { c.fillStyle = 'rgba(40,18,36,.24)'; c.fillRect(x1 - 4, top, 4, H); }
    c.fillStyle = 'rgba(40,18,36,.28)'; c.fillRect(x0, top, x1 - x0, 6);
    if (s !== 3) { el(c, 8, f1, 6, 2.4, p[0]); el(c, 25, f1 + .5, 4.5, 2, p[1]); } else { el(c, 8, f1, 8, 2.6, '#eef4fa'); el(c, 25, f1 + .5, 6, 2, '#fff'); }
    c.restore();
    /* верх: живая изгородь из переплетённых ветвей */
    const t0 = f0 - H, t1 = f1 - H;
    c.fillStyle = s === 3 ? d : p[0]; c.beginPath(); c.roundRect(x0, t0, x1 - x0, t1 - t0 + 1, [w || n ? 0 : 8, e || n ? 0 : 8, e || so ? 0 : 4, w || so ? 0 : 4]); c.fill();
    const xs = [0, 8, 16, 24, 32].filter(x => (x > x0 || w) && (x < x1 || e));
    if (!w) xs.push(x0 + 5); if (!e) xs.push(x1 - 5); xs.sort((q, r) => q - r);
    c.save(); c.beginPath(); c.rect(w ? 0 : -4, -34, (e ? 32 : 38) - (w ? 0 : -4), 70); c.clip();
    if (s === 3) { for (const x of xs) pth(c, `M${x - 6} ${t1 - 2}Q${x} ${t0 - 4} ${x + 7} ${t0 + 8}`, 0, a, 2.6); for (const x of xs) { el(c, x, t0 + 6, 6.4, 4.4, '#cfdcec'); el(c, x - .6, t0 + 5, 5.2, 3.2, '#fff'); } for (const x of xs) el(c, x + 3, t1 - 2, 4.6, 2.6, '#eef4fa'); }
    else {
      for (const x of xs) xPuff(c, x, t0 + 4 + (x % 16 ? 1 : -1.5), 6.8, p);
      for (const x of xs) xPuff(c, x + (x % 16 ? 0 : 1), t1 - 3, 5.6, p);
      for (const [x, y, r] of [[4, 3, 2.2], [20, 4, 1.9], [12, 1, 1.5]]) if (x > x0 && x < x1) xLeaf(c, x, t1 + y, 9, 5.5, r, p[1], p[2]);
      if (sp === 'apple') for (const [x, y] of [[10, 5], [25, 12]]) if (x > x0 && x < x1) s === 0 ? xFlower(c, x, t0 + y, 2.6, '#fff0f4') : el(c, x, t0 + y, 2.6, 2.6, '#e8433f');
      if (sp !== 'apple' && s === 0 && x1 > 22) xFlower(c, 22, t0 + 9, 1.9, '#fff6e0');
    }
    c.restore();
    if (so) xWallRun(c, t1 - 3, 32 - H + 1, sp, s);
    /* живые побеги по концам стены */
    if (!w && !n) xLeaf(c, x0 + 1, t0 + 1, 11, 7, -2.5, s === 3 ? '#cfdcec' : p[1], s === 3 ? 0 : p[2]);
    if (!e && !n) xLeaf(c, x1 - 1, t0 + 1, 11, 7, -.6, s === 3 ? '#cfdcec' : p[1], s === 3 ? 0 : p[2]);
  }) && xAt(sprites[`xw${sp}${mask}${s}`], 4, 34);
}

/* ---------- Живые ворота ---------- */
/* vert = false: стена идёт запад-восток, проход сверху вниз; vert = true: стена идёт север-юг, проход слева направо */
function gateSpr(sp, open, vert, s = 1) {
  const key = `xg${sp}${+!!open}${+!!vert}${s}`;
  return xAt(spr(key, 48, 80, c => {
    c.translate(8, 44);
    const [a, d] = WOOD[sp], p = xLeaves(sp, s), lite = sp === 'birch' ? '#fbf6ea' : '#c99a66';
    const post = (x, y, h) => { trunk(c, x, y, 9, h, a, d); pth(c, `M${x - 2} ${y - 3}Q${x + 3} ${y - h * .4} ${x - 2} ${y - h * .7}T${x + 1} ${y - h}`, 0, lite, 1.5); };
    const knot = (x, y) => { xGlow(c, x, y, 8, '255,214,110'); el(c, x, y, 2.8, 3.4, '#ffe28a'); el(c, x - .7, y - 1, 1, 1.2, '#fff'); };
    const puffs = l => { for (const [x, y, r] of l) if (s === 3) { el(c, x, y, r, r * .7, '#cfdcec'); el(c, x - .5, y - 1, r * .8, r * .5, '#fff'); } else xPuff(c, x, y, r, p); };
    if (!vert) {
      shade(c, 4, 29, 6, 3); shade(c, 31, 29, 6, 3);
      if (open) { c.fillStyle = 'rgba(50,28,40,.22)'; c.beginPath(); c.ellipse(16, 24, 10, 6, 0, 0, 7); c.fill(); }
      else {
        pth(c, 'M5 30V8Q16 -6 27 8V30Z', '#4e2c38');
        for (const [x, q] of [[8, 1], [12, 1.6], [20, -1.6], [24, -1]]) { pth(c, `M${x} 30C${x - 3 * q} 20 ${x + 3 * q} 12 ${x + q} ${x > 8 && x < 24 ? 1 : 6}`, 0, '#8a5a3c', 3.6); pth(c, `M${x - .8} 29C${x - 3 * q - .8} 20 ${x + 3 * q - .8} 12 ${x + q - .8} 8`, 0, '#d8a870', 1.3); }
        pth(c, 'M6 13Q16 20 26 13M6 24Q16 17 26 24', 0, '#d8a870', 2.4); pth(c, 'M16 2V30', 0, '#3a1f2a', 1.2); knot(16, 18.5);
      }
      post(3, 29, 34); post(29, 29, 34);
      if (open) for (const [x, q] of [[6, 1], [26, -1]]) { pth(c, `M${x} 29C${x + q * 4} 20 ${x - q * 2} 12 ${x + q * 5} 3`, 0, '#8a5a3c', 3); pth(c, `M${x + q} 22q${q * 6} -2 ${q * 2} -7`, 0, '#d8a870', 1.8); xLeaf(c, x + q * 3, 13, 8, 5, q * .9, s === 3 ? '#cfdcec' : p[1]); }
      for (const [k, col, lw] of [[0, d, 6], [-1.4, a, 3.6], [4, lite, 1.6]]) pth(c, `M2 ${-3 + k}C8 ${-18 + k} 24 ${-18 + k} 30 ${-3 + k}`, 0, col, lw);
      puffs([[1, -7, 6], [31, -7, 6], [7, -12, 6.4], [25, -12, 6.4], [13, -15.5, 6], [19, -15.5, 6]]);
      knot(16, -8);
      if (s === 0) for (const [x, y] of [[5, -9], [22, -17], [28, -10]]) xFlower(c, x, y, 2.3, '#fff0f4');
    } else {
      /* южный сосед закрывает всё ниже y = 6, поэтому дверь лежит на уровне верха стены */
      const cap = y => { pth(c, `M11 ${y + 4}Q10 ${y - 6} 16 ${y - 9}Q22 ${y - 6} 21 ${y + 4}Z`, a); pth(c, `M16 ${y - 9}Q22 ${y - 6} 21 ${y + 4}H16Z`, d); };
      if (open) {
        /* тропа поперёк стены: читается как проход */
        c.fillStyle = s === 3 ? '#b9c3d3' : '#a98a58'; c.beginPath(); c.roundRect(-5, -21, 42, 27, 8); c.fill();
        c.fillStyle = s === 3 ? '#eef4fa' : '#e3c891'; c.beginPath(); c.roundRect(-5, -18, 42, 21, 8); c.fill();
        for (const [x, y, r] of [[1, -9, 3], [10, -4, 2.4], [17, -11, 2.8], [26, -5, 3], [33, -10, 2.2]]) el(c, x, y, r, r * .55, s === 3 ? '#cfdcec' : '#c4a36c');
        cap(-24); cap(6); puffs([[9, -26, 5.4], [23, -26, 5.4], [8, 6, 5], [24, 6, 5]]); knot(16, -26); knot(16, 3);
      } else {
        c.fillStyle = d; c.beginPath(); c.roundRect(5, -24, 22, 31, 6); c.fill();
        pth(c, 'M8 -20H24V4H8Z', '#e3b878');
        for (let y = -18; y < 6; y += 8) { pth(c, `M8 ${y - 2}L24 ${y + 6}M24 ${y - 2}L8 ${y + 6}`, 0, '#8a5a3c', 2.6); }
        pth(c, 'M7 -22V5M25 -22V5', 0, lite, 2.4); el(c, 16, -8, 6, 7, '#5f3a30'); knot(16, -8);
        cap(-24); cap(6); puffs([[8, -25, 5], [24, -25, 5], [8, 6, 5], [24, 6, 5]]); knot(16, -26);
      }
    }
  }), 8, 44);
}

/* ---------- Мост из корней ---------- */
/* vert = false: мост идёт запад-восток, true: север-юг */
function bridgeSpr(sp, vert) {
  return xAt(spr(`xbr${sp}${+!!vert}`, 40, 40, c => {
    c.translate(4, 4); if (vert) { c.translate(32, 0); c.rotate(Math.PI / 2); }
    const [a, d] = sp === 'birch' ? ['#d6cbb4', '#978a80'] : WOOD[sp], lite = sp === 'birch' ? '#f6efdf' : '#cf9e68';
    c.beginPath(); c.rect(0, -4, 32, 40); c.clip();
    c.fillStyle = 'rgba(18,30,60,.3)'; c.fillRect(0, 7, 32, 24);
    c.fillStyle = d; c.fillRect(0, 4, 32, 23);
    for (let x = 0; x <= 32; x += 8) { pth(c, `M${x - 1} 4Q${x + 3} 15 ${x - 1} 27`, 0, a, 6); pth(c, `M${x - 2.4} 6Q${x + 1.4} 15 ${x - 2.4} 25`, 0, lite, 1.8); }
    const wave = (y, amp, ph, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let x = -2; x <= 34; x += 2) c[x > -2 ? 'lineTo' : 'moveTo'](x, y + amp * Math.sin(x * .19635 + ph)); c.stroke(); };
    for (const [y, ph] of [[4, 0], [27, 3.14]]) { wave(y + 1, 1.6, ph, d, 6); wave(y, 1.6, ph, a, 4.4); wave(y - .9, 1.6, ph, lite, 1.5); wave(y, 2.6, ph + 3.14, d, 1.8); }
    for (const [x, y, r] of [[5, 2, -.8], [21, 29.5, .7]]) { xLeaf(c, x, y, 8, 5, r, '#4b9457', '#8cc46c'); }
    el(c, 24, 3, 2.4, 1.6, '#8cc46c'); el(c, 9, 28, 3, 1.8, '#6fb35f');
  }), 4, 4);
}

/* ---------- Мастерская ветвей, 3x2 ---------- */
function shopSpr(sp, s) {
  return xAt(spr(`xsh${sp}${s}`, 128, 160, c => {
    c.translate(16, 84);
    const [a, d] = WOOD[sp], p = xLeaves(sp, s), B = 60, winter = s === 3;
    shade(c, 53, B - 5, 52, 13);
    crown(c, 16, B - 66, 21, p, 131); crown(c, 80, B - 64, 22, p, 132); crown(c, 48, B - 80, 27, p, 133);
    pth(c, `M8 ${B - 4}Q10 ${B - 34} 14 ${B - 46}H82Q86 ${B - 34} 88 ${B - 4}Q48 ${B + 4} 8 ${B - 4}Z`, '#6a3f44');
    pth(c, `M14 ${B - 6}V${B - 40}H82V${B - 6}Q48 ${B} 14 ${B - 6}Z`, '#4e2c38'); xGlow(c, 34, B - 24, 28, '255,190,100');
    /* ветви на сушке: лук, щит, заготовки */
    pth(c, `M17 ${B - 38}H52`, 0, '#d8a870', 2.4);
    pth(c, `M23 ${B - 38}Q35 ${B - 27} 23 ${B - 14}`, 0, '#f0cf95', 3); pth(c, `M23 ${B - 38}V${B - 14}`, 0, '#fff6e0', .9);
    pth(c, `M37 ${B - 38}q-3 9 1 16t-1 6M45 ${B - 38}q4 8 0 14`, 0, '#c99a66', 2.6); xLeaf(c, 47, B - 23, 9, 5, 1.2, p[1], p[2]);
    el(c, 66, B - 27, 10, 12, '#8a5a3c'); el(c, 66, B - 27, 7.6, 9.6, '#d8a870'); xLeaf(c, 66, B - 27, 17, 10, -1.45, '#4b9457', '#cdf0a0');
    /* стволы-опоры и верстак */
    for (const x of [10, 54, 86]) trunk(c, x, B - 1, 10, 46, a, d, x === 54 ? 2 : 0);
    pth(c, `M14 ${B - 7}h38l-3 6h-32z`, '#8a5a3c'); pth(c, `M13 ${B - 13}h40v6h-40z`, '#e3b878'); pth(c, `M16 ${B - 17}q14 -6 30 1`, 0, '#f0cf95', 3); el(c, 46, B - 15, 3, 2, '#d3d7e2'); pth(c, `M46 ${B - 15}l6 -4`, 0, '#7a4a2c', 2);
    door(c, 71, B - 2, 13, 19); win(c, 71, B - 36, 4);
    /* крыша из больших листьев */
    const L = (x, y, w, h, r, f, l) => { xLeaf(c, x, y, w, h, r, f, l); if (winter) xLeaf(c, x, y - 3, w * .8, h * .55, r, '#fff'); };
    L(22, B - 49, 48, 30, -.28, p[1], p[2]); L(74, B - 49, 48, 30, .3, p[0], p[1]); L(48, B - 56, 52, 32, -.03, p[1], p[2]); L(48, B - 68, 34, 20, .05, p[2], p[1]);
    /* знак: натянутый лук в круге */
    el(c, 48, B - 51, 9.5, 9.5, '#8a5a3c'); el(c, 48, B - 51, 7.6, 7.6, '#fff3d6'); pth(c, `M45 ${B - 57}Q55 ${B - 51} 45 ${B - 45}M45 ${B - 57}V${B - 45}M42 ${B - 51}H54`, 0, '#7a4a2c', 1.6); xLeaf(c, 55, B - 52, 6, 4, 0, '#4b9457');
    for (const [x, y] of [[6, -46], [90, -44]]) { pth(c, `M${x} ${B + y - 6}v7`, 0, d, 1); xGlow(c, x, B + y + 4, 8, '255,220,120'); el(c, x, B + y + 4, 2.8, 3.6, '#ffe28a'); }
    /* свежие ветви у стены */
    for (const [x, y, r] of [[88, -2, -.5], [92, 0, -.2], [95, -1, .15]]) pth(c, `M${x} ${B + y}l${r * 14} -20`, 0, '#c99a66', 2.6);
    xLeaf(c, 90, B - 22, 9, 5, -.6, p[1], p[2]); el(c, 3, B - 2, 6, 4, winter ? '#fff' : '#6fb35f');
  }), 16, 84);
}

/* ---------- Образы ---------- */
/* живая статуя: деревянная фигура, выросшая из пня; pose 0 танец, 1 певец, 2 олень */
function xStatue(c, x, y, k, pose, s) {
  const p = xLeaves('oak', s === 2 ? 2 : s), wood = '#e0b482', dk = '#a8744e', lt = '#f7dcae';
  c.save(); c.translate(x, y); c.scale(k, k);
  shade(c, 3, 1, 13, 5);
  pth(c, 'M-12 1Q-7 -1 -8 -8H8Q7 -1 12 1Q0 5 -12 1Z', '#8a5a3c'); el(c, 0, -8, 8, 3, '#c99a66'); el(c, 0, -8, 4.5, 1.6, '#e3b878'); el(c, -7, -1, 4, 2.4, s === 3 ? '#fff' : '#6fb35f');
  if (pose === 2) {
    pth(c, 'M-7 -9L-7 -20M-3 -9L-4 -19M4 -9L4 -19M8 -9L7 -20', 0, dk, 2.6); el(c, 0, -21, 10, 6, wood); el(c, -1, -23, 8, 3, lt);
    pth(c, 'M6 -22L10 -33', 0, wood, 4.6); el(c, 11, -34, 4.4, 3.8, wood); el(c, 14, -33, 2.6, 2, dk);
    pth(c, 'M10 -37q-8 -4 -5 -12M6 -43l-5 -2M12 -37q6 -4 5 -12M16 -43l4 -3', 0, dk, 1.8);
    for (const [a, b] of [[4, -50], [0, -45], [18, -50], [22, -46]]) xPuff(c, a, b, 3.2, p);
  } else {
    pth(c, 'M-7 -9Q-3 -16 -4 -24L-3 -30H3L4 -24Q3 -16 7 -9Z', wood); pth(c, 'M1 -9Q2 -20 1 -30H3L4 -24Q3 -16 7 -9Z', dk); pth(c, 'M-3 -11Q-1 -20 -2 -28', 0, lt, 1.4);
    el(c, 0, -34, 4.4, 4.8, wood); el(c, -1.2, -35.5, 2.4, 2.4, lt);
    if (pose === 1) { pth(c, 'M-3 -28Q-11 -30 -10 -41M3 -28Q11 -30 10 -41', 0, wood, 2.8); for (const [a, b] of [[-10, -43], [10, -43], [-13, -39], [13, -39]]) xPuff(c, a, b, 3.6, p); el(c, 0, -32.5, 1.2, 1.6, '#6a3f3e'); xGlow(c, 0, -46, 8, '255,224,138'); xSpark(c, 0, -46, 3.4); }
    else { pth(c, 'M-3 -28Q-10 -22 -13 -28M3 -27Q10 -30 9 -41', 0, wood, 2.8); pth(c, 'M-4 -14Q-13 -12 -12 -20', 0, dk, 2); xPuff(c, 10, -43, 3.8, p); xPuff(c, -14, -29, 3.2, p); xPuff(c, -12, -21, 2.6, p); }
    xPuff(c, -3, -38, 3.8, p); xPuff(c, 2, -39, 3.4, p); xFlower(c, 3.5, -37, 2, '#ffd3de');
  }
  c.restore();
}
function xArch(c, x, y, w, h, s) {
  const p = xLeaves('oak', s), l = x - w / 2, r = x + w / 2;
  shade(c, l + 2, y, 6, 2.6); shade(c, r + 2, y, 6, 2.6);
  for (const [off, col, lw] of [[0, '#5f3a30', 5], [-1, '#a8744e', 2.6]]) pth(c, `M${l + off} ${y}C${l - 3 + off} ${y - h * 1.3} ${r + 3 + off} ${y - h * 1.3} ${r + off} ${y}`, 0, col, lw);
  const R = rng(w * 7 + 3), B = t => { const u = 1 - t; return [u * u * u * l + 3 * u * u * t * (l - 3) + 3 * u * t * t * (r + 3) + t * t * t * r, u * u * u * y + 3 * u * u * t * (y - h * 1.3) + 3 * u * t * t * (y - h * 1.3) + t * t * t * y]; };
  for (let i = 1; i < 14; i++) { const [a, b] = B(i / 14); if (s === 3) { el(c, a, b - 2, 4, 2.6, '#fff'); continue; } xPuff(c, a + (R() - .5) * 3, b + (R() - .5) * 3, 3.6, p); }
  const F = s === 3 ? ['#bfe4ff', '#e8f6ff'] : ['#ff9db5', '#fff0f4', '#c9a4ec', '#ffd45c'];
  for (let i = 1; i < 10; i++) { const [a, b] = B(i / 10); xFlower(c, a, b + (i % 2 ? -2 : 1.5), 2.7 + (i % 3) * .3, F[i % F.length], i % 4 === 3 ? '#e07a3c' : '#ffd45c'); }
}
function xLamp(c, x, y, k) {
  c.save(); c.translate(x, y); c.scale(k, k); shade(c, 2, 0, 7, 2.8);
  pth(c, 'M0 0C-3 -14 -4 -34 3 -38C9 -41 12 -36 10 -32', 0, '#4b7a3a', 2.8); xLeaf(c, -5, -8, 12, 7, -.6, '#4b9457', '#8cc46c'); xLeaf(c, 4, -4, 10, 6, .4, '#6fb35f', '#c4f0a4');
  xGlow(c, 10, -25, 17, '255,224,110'); pth(c, 'M10 -33C17 -30 16 -18 10 -17C4 -18 3 -30 10 -33Z', '#ffd45c'); el(c, 10, -24, 3.6, 5, '#fff6c9'); pth(c, 'M5 -30q5 -6 10 0q-5 -1.5 -10 0z', '#4b7a3a'); pth(c, 'M7.5 -29q-2 6 1 11M12.5 -29q2 6 -1 11', 0, 'rgba(224,122,60,.7)', .9);
  for (const [a, b] of [[0, -20], [19, -18], [17, -34]]) { xGlow(c, a, b, 4, '220,255,150'); el(c, a, b, 1.2, 1.2, '#f2ffb0'); }
  c.restore();
}
const XART = ['statue', 'arch', 'stone', 'lamp', 'moss'];
function artSpr(k, s = 1) {
  if (typeof k === 'number') k = XART[k % 5];
  return xAt(spr(`xa${k}${s}`, 48, 64, c => {
    c.translate(8, 28);
    if (k === 'statue') xStatue(c, 16, 28, 1.05, 0, s);
    else if (k === 'arch') xArch(c, 16, 29, 30, 40, s);
    else if (k === 'stone') {
      shade(c, 19, 29, 14, 5);
      pth(c, 'M5 28Q2 10 9 -2Q15 -12 23 -5Q30 3 27 28Q16 33 5 28Z', '#8d8199'); pth(c, 'M5 28Q2 10 9 -2Q13 -8 17 -7Q9 4 11 30Z', '#b9aebf'); pth(c, 'M22 -5Q30 3 27 28L20 30Q26 14 22 -5Z', '#6d617c');
      xGlow(c, 16, 10, 13, '150,240,255'); pth(c, 'M16 3a7 7 0 1 1 -7 7a5 5 0 1 1 5 5a3 3 0 1 1 3 -3', 0, '#d8fbff', 1.8);
      el(c, 9, 27, 6, 3, s === 3 ? '#fff' : '#6fb35f'); el(c, 24, 28, 4.5, 2.4, s === 3 ? '#eef4fa' : '#8cc46c'); if (s === 3) el(c, 15, -6, 8, 3.4, '#fff');
      for (const [x, y, col] of [[27, -8, '#aef0ff'], [3, -4, '#ffe08a'], [30, -20, '#ffc4d4']]) { el(c, x, y, 3, 2.2, col, -.4); pth(c, `M${x + 2.6} ${y}v-9l4 3`, 0, col, 1.6); }
    } else if (k === 'lamp') xLamp(c, 12, 28, 1.05);
    else {
      el(c, 16, 17, 16, 13, '#4f7a3c'); for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283; el(c, 16 + Math.cos(q) * 14, 17 + Math.sin(q) * 11, 3.6, 3, i % 2 ? '#4f7a3c' : '#5f8f43'); }
      el(c, 16, 17, 13, 10.4, '#8fbf55');
      /* тройная спираль из светлого и тёмного мха */
      for (let j = 0; j < 3; j++) { c.strokeStyle = j ? (j === 1 ? '#2f6b45' : '#d6ee8c') : '#f3e7b0'; c.lineWidth = 2.2; c.beginPath(); for (let t = 0; t <= 1; t += .05) { const q = j * 2.094 + t * 4, r = 1.5 + t * 10.5; c[t ? 'lineTo' : 'moveTo'](16 + Math.cos(q) * r, 17 + Math.sin(q) * r * .8); } c.stroke(); }
      for (let i = 0; i < 6; i++) { const q = i * 1.047; xFlower(c, 16 + Math.cos(q) * 14.5, 17 + Math.sin(q) * 11.6, 1.9, i % 2 ? '#fff0f4' : '#c9a4ec'); } el(c, 16, 17, 2.4, 2, '#ffd45c');
      if (s === 3) { el(c, 8, 12, 7, 4, 'rgba(255,255,255,.75)'); el(c, 24, 23, 6, 3.4, 'rgba(255,255,255,.7)'); }
    }
  }), 8, 28);
}

/* ---------- Сад образов, 3x3 ---------- */
function galSpr(sp, s) {
  return xAt(spr(`xgl${sp}${s}`, 128, 168, c => {
    c.translate(16, 64);
    const [a, d] = WOOD[sp], p = xLeaves(sp, s), winter = s === 3, R = rng(204);
    el(c, 48, 55, 50, 41, 'rgba(24,26,52,.2)'); el(c, 48, 52, 48, 40, winter ? '#dfe7ef' : '#6f9a48'); el(c, 48, 52, 43, 35.5, winter ? '#eef4fa' : '#9cbc5e');
    /* дорожка из древесных спилов */
    for (const [x, y, r] of [[48, 89, 7], [49, 77, 6], [46, 66, 5.5], [48, 55, 9], [32, 56, 4.5], [64, 55, 4.5]]) { el(c, x, y + 1, r, r * .6, '#a8744e'); el(c, x, y, r * .85, r * .48, '#e3c598'); el(c, x, y, r * .35, r * .18, '#c99a66'); }
    for (const [x, sd] of [[8, 1], [88, 2]]) { trunk(c, x, 33, 9, 30, a, d); crown(c, x, -4, 14, p, 210 + sd); }
    xArch(c, 48, 27, 36, 46, s);
    xStatue(c, 48, 34, 1.05, 1, s);
    xStatue(c, 17, 58, .95, 0, s);
    xStatue(c, 76, 61, .95, 2, s);
    /* бортик из корня и цветы спереди */
    for (const q of [-1, 1]) { const X = v => 48 + q * v; pth(c, `M${X(44)} 58Q${X(44)} 88 ${X(13)} 90`, 0, d, 5); pth(c, `M${X(44)} 57Q${X(44)} 86 ${X(13)} 88.5`, 0, a, 2.6); }
    const F = winter ? ['#e8f6ff', '#bfe4ff'] : ['#ff9db5', '#fff0f4', '#c9a4ec', '#ffd45c'];
    for (let i = 0; i < 22; i++) { const q = .35 + R() * 2.45, x = 48 + Math.cos(q) * (39 + R() * 7), y = 54 + Math.sin(q) * (31 + R() * 6); if (Math.abs(x - 48) < 11) continue; el(c, x, y + 1, 3.6, 2.4, winter ? '#cfdcec' : '#4b9457'); xFlower(c, x, y - 1, 2.2, F[i % F.length]); }
    xLamp(c, 30, 87, .68); c.save(); c.translate(66, 87); c.scale(-1, 1); xLamp(c, 0, 0, .68); c.restore();
  }), 16, 64);
}

/* ---------- Лоза ---------- */
function vineSpr(g, s = 1) {
  const st = g < .2 ? 0 : g < .55 ? 1 : g < 1 ? 2 : 3;
  return xAt(spr(`xv${st}${s}`, 36, 48, c => {
    c.translate(2, 16);
    const leaf = s === 2 ? ['#a8522c', '#dd8a35', '#f8d865'] : ['#2f7d52', '#5f9e46', '#b4d068'], winter = s === 3;
    el(c, 16, 27, 14, 4.5, '#6b4438'); el(c, 16, 26, 11, 3, '#8a5b46');
    const hoop = (col, lw) => pth(c, 'M5 27C3 -12 29 -12 27 27', 0, col, lw);
    if (st) { hoop('#8a5a3c', 3); pth(c, 'M5.5 9Q16 14 26.5 9', 0, '#8a5a3c', 2); }
    if (!st) { pth(c, 'M16 26q-2 -5 1 -9', 0, '#5f9e46', 2); xLeaf(c, 12, 19, 9, 6, .5, leaf[1], leaf[2]); xLeaf(c, 21, 16, 9, 6, -.6, leaf[1], leaf[2]); return; }
    pth(c, 'M8 27C0 18 14 15 6 8S10 -6 18 -2', 0, '#4b7a3a', 2.2); if (st > 1) pth(c, 'M25 27C33 18 20 14 27 7S22 -5 15 -2', 0, '#4b7a3a', 2.2);
    const L = [[[5, 18], [7, 7], [9, 23]], [[5, 18], [7, 7], [10, -1], [17, -3], [27, 18], [11, 11]], [[5, 19], [6, 8], [9, -1], [16, -4], [23, -1], [27, 8], [28, 19], [12, 10], [21, 11], [16, 2]]][st - 1];
    for (const [x, y] of L) { if (winter) { el(c, x, y, 3.4, 2, '#fff'); continue; } for (const q of [-1, 0, 1]) el(c, x + q * 3, y + Math.abs(q) * 1.6, 3.4, 3, leaf[q < 0 ? 1 : 0], q * .5); el(c, x - 1, y - 1.5, 2.4, 1.8, leaf[2]); }
    if (st === 3 && !winter) for (const [x, y] of [[9, 12], [22, 15], [16, 6]]) { pth(c, `M${x} ${y - 4}v3`, 0, '#5f3a30', 1.2); for (const [a, b] of [[-3, 0], [0, 0], [3, 0], [-1.5, 3], [1.5, 3], [0, 6]]) { el(c, x + a, y + b, 2.2, 2.2, '#6a2f86'); el(c, x + a - .6, y + b - .7, .8, .8, '#d9aef2'); } }
  }), 2, 16);
}

/* ---------- Снаряжение ---------- */
/* q 0..4: [тень, тело, блик, свечение] */
const XQ = [['#5f3a30', '#a8744e', '#d8a870', ''], ['#2f6b45', '#5f9e56', '#b4dc7c', ''], ['#2b6478', '#58b0c4', '#cdf6ff', '130,225,255'], ['#5b2f80', '#a765c8', '#eecbff', '205,140,255'], ['#a8651c', '#f2b731', '#fff3a8', '255,212,80']];
const xQ = q => Math.max(0, Math.min(4, q | 0));
function gearSpr(kind, q) {
  q = xQ(q);
  return spr(`xge${kind}${q}`, 32, 32, c => {
    const [d, m, l, g] = XQ[q], wd = '#7a4a2c';
    if (g) xGlow(c, 16, 16, 16 + (q - 2) * .5, g);
    if (kind === 'bow') {
      pth(c, 'M7 4L28 25', 0, '#fff6e0', 1.3);
      pth(c, 'M6 5C20 1 31 12 27 26', 0, d, 5); pth(c, 'M6 5C20 1 31 12 27 26', 0, m, 3); pth(c, 'M8 4.3C19 2.5 27 9 27.5 18', 0, l, 1.2);
      pth(c, 'M20.5 6.5l5 5', 0, wd, 5); pth(c, 'M4 27L21 10', 0, d, 2); pth(c, 'M22.5 8.5l-6 1.5l4.5 4.5z', l, d, 1); pth(c, 'M4 27l1 -6M4 27l6 -1M7 24l1 -5M7 24l5 -1', 0, m, 1.8);
      if (q) xLeaf(c, 29, 27, 8, 5, .7, m, l);
    } else if (kind === 'blade') {
      pth(c, 'M27 3C29 13 23 20 14 23L10 19C14 9 19 5 27 3Z', m, d, 1.6); pth(c, 'M27 3C21 6 15 11 12 19L14 20C16 13 20 8 27 3Z', l); pth(c, 'M25 7C22 13 18 18 13 21', 0, d, 1.1);
      pth(c, 'M7 16Q12 20 17 26', 0, d, 4.6); pth(c, 'M7 16Q12 20 17 26', 0, l, 1.8); pth(c, 'M11 22L5 28', 0, wd, 5); pth(c, 'M10.5 21l2 2M8 23.5l2 2', 0, '#e3b878', 1.3); el(c, 4.6, 28.4, 2.8, 2.8, m);
    } else if (kind === 'mail') {
      pth(c, 'M10 4Q16 9 22 4L30 9L27 16L24 14Q25 23 24 28Q16 31 8 28Q7 23 8 14L5 16L2 9Z', d);
      for (const [y, o] of [[24, 0], [18.5, 1], [13, 0]]) for (let x = 11 + o * 2.5; x <= 22; x += 5) { pth(c, `M${x - 3} ${y - 4}Q${x} ${y - 6} ${x + 3} ${y - 4}Q${x + 3} ${y + 1} ${x} ${y + 3.5}Q${x - 3} ${y + 1} ${x - 3} ${y - 4}Z`, m); pth(c, `M${x - 1} ${y - 3}V${y + 1}`, 0, l, 1.2); }
      for (const k of [-1, 1]) { xLeaf(c, 16 + k * 10, 9, 12, 9, k * .45, m, l); xLeaf(c, 16 + k * 9, 8, 7, 4, k * .45, l); }
      pth(c, 'M10 4Q16 11 22 4', 0, l, 1.8); pth(c, 'M9 26Q16 28.5 23 26', 0, wd, 2.6); el(c, 16, 27, 2, 2, l);
    } else if (kind === 'shield') {
      pth(c, 'M16 2C25 6 29 8 28 14Q26 25 16 30Q6 25 4 14C3 8 7 6 16 2Z', d); pth(c, 'M16 5C23 8 26 10 25.5 14.5Q23.500 23 16 27Q8.500 23 6.500 14.500C6 10 9 8 16 5Z', m);
      xLeaf(c, 16, 16, 20, 11, -1.571, d); xLeaf(c, 16, 15.4, 17, 8.5, -1.571, l, d); pth(c, 'M16 24l-6 -6M16 24l6 -6', 0, d, 1.4); el(c, 16, 15, 2.6, 3.2, q > 1 ? '#fff' : '#ffd45c');
    } else if (kind === 'flute') {
      pth(c, 'M5 27L26 6', 0, d, 7); pth(c, 'M5 27L26 6', 0, m, 4.6); pth(c, 'M6 24.500L23.500 7', 0, l, 1.3);
      for (const t of [.3, .46, .62]) el(c, 5 + 21 * t + .4, 27 - 21 * t + .4, 1.5, 1.5, '#3a1f2a');
      pth(c, 'M22 7l3 3M8 21l3 3', 0, '#e3b878', 2); xLeaf(c, 28, 10, 9, 5.500, .9, '#5f9e46', '#cdf0a0'); el(c, 23, 24, 3, 2.3, l, -.4); pth(c, 'M25.500 24V15l4 3', 0, l, 1.6);
    } else { /* lyre; 'instrument' тоже сюда */
      pth(c, 'M10 26C1 21 3 9 8 8C12 7 11 3 7 3M22 26C31 21 29 9 24 8C20 7 21 3 25 3', 0, d, 4.6); pth(c, 'M10 26C1 21 3 9 8 8C12 7 11 3 7 3M22 26C31 21 29 9 24 8C20 7 21 3 25 3', 0, m, 2.6);
      pth(c, 'M12 10V25M16 10V25M20 10V25', 0, '#fff6e0', 1); pth(c, 'M8 10Q16 7 24 10', 0, m, 3); pth(c, 'M8 9.400Q16 6.500 24 9.400', 0, l, 1.1);
      pth(c, 'M8 25Q16 22 24 25Q23 30 16 30Q9 30 8 25Z', m, d, 1.4); el(c, 16, 26.500, 2.4, 1.8, l);
    }
    if (q >= 3) { xSpark(c, 4.500, 11, 3.2); xSpark(c, 28, 19, 2.6); if (q === 4) { xSpark(c, 17, 3.500, 2.8, '#fff'); xSpark(c, 24, 29, 2.2, '#fff'); } }
  });
}

/* Поверх эльфа, в локальных координатах elfSpr (30x40, ноги 15,37): сначала c.translate(левый верхний угол спрайта), потом drawGear. */
function drawGear(c, gear, fr) {
  if (!gear) return;
  const x = 15, y = 37, k = fr === 1 ? 1 : fr === 2 ? -1 : 0, has = v => v !== undefined && v !== null;
  c.save(); c.lineCap = c.lineJoin = 'round';
  if (has(gear.bow)) {
    const [d, m, l, g] = XQ[xQ(gear.bow)]; c.save();
    const hole = new Path2D('M-10 -10H40V50H-10Z'); hole.addPath(new Path2D(`M${x} ${y - 23}Q${x - 8} ${y - 16} ${x - 7.5} ${y - 4}Q${x} ${y - 1} ${x + 7.5} ${y - 4}Q${x + 8} ${y - 16} ${x} ${y - 23}Z`)); c.clip(hole, 'evenodd');
    const head = new Path2D('M-10 -10H40V50H-10Z'); head.ellipse(x, y - 28, 6.4, 6.8, 0, 0, 7); c.clip(head, 'evenodd');
    if (g) pth(c, 'M17 3C2 5 -1 22 8 34', 0, `rgba(${g},.45)`, 6.5);
    pth(c, 'M17 3L8 34', 0, '#fff6e0', .9); pth(c, 'M17 3C2 5 -1 22 8 34', 0, d, 4.2); pth(c, 'M17 3C2 5 -1 22 8 34', 0, m, 2.6); pth(c, 'M13 4C5 8 3 15 3.600 21', 0, l, 1.1);
    pth(c, 'M22 14l3 -9M24.500 15l4 -8', 0, '#e3b878', 1.3); pth(c, 'M25 5l2 -3M28.500 7l2 -3', 0, l, 2.4);
    c.restore();
  }
  if (has(gear.mail)) {
    const [d, m, l, g] = XQ[xQ(gear.mail)];
    pth(c, `M${x - 4.600} ${y - 21}Q${x} ${y - 18} ${x + 4.600} ${y - 21}Q${x + 7} ${y - 16} ${x + 6.400} ${y - 8}Q${x} ${y - 5.500} ${x - 6.400} ${y - 8}Q${x - 7} ${y - 16} ${x - 4.600} ${y - 21}Z`, m, d, 1);
    pth(c, `M${x - 6} ${y - 14}q3 3 6 0t6 0M${x - 6} ${y - 10}q3 3 6 0t6 0`, 0, d, 1); pth(c, `M${x - 3} ${y - 18}v2.500M${x + 2} ${y - 18}v2.500`, 0, l, 1.2);
    for (const q of [-1, 1]) { xLeaf(c, x + q * 6, y - 19.500, 8, 6, q * .6, d); xLeaf(c, x + q * 5.800, y - 20.300, 6.500, 4.400, q * .6, l); }
    pth(c, `M${x - 6.500} ${y - 9}Q${x} ${y - 6.500} ${x + 6.500} ${y - 9}`, 0, '#5f3a30', 1.6); el(c, x, y - 7.800, 1.5, 1.5, g ? '#fff' : l); if (g) xGlow(c, x, y - 14, 7, g);
  }
  if (has(gear.blade)) {
    const [d, m, l, g] = XQ[xQ(gear.blade)], hx = x + 8.200 + k * .8, hy = y - 11 - Math.abs(k) * .6;
    c.translate(hx, hy); c.rotate(.5 + k * .1);
    if (g) xGlow(c, 0, -9, 9, g);
    pth(c, 'M-1.800 -2Q-2.600 -12 2.500 -18Q4.500 -9 1.800 -2Z', m, d, 1.1); pth(c, 'M-.8 -3Q-1.400 -11 2 -16.500Q.6 -9 .4 -3Z', l);
    pth(c, 'M-3.600 -1.500Q0 -.2 3.600 -1.500', 0, d, 2.2); pth(c, 'M0 0V3.600', 0, '#5f3a30', 2.6); el(c, 0, 0, 1.9, 1.9, '#ffd9b8');
  }
  c.restore();
}

/* ---------- Погода (экранные координаты) ---------- */
let xFogImg = null;
function weatherDraw(c, W, H, kind, t) {
  const wrap = (v, m) => ((v % m) + m) % m;
  c.save(); c.lineCap = 'round';
  if (kind === 'rain' || kind === 'storm') {
    const st = kind === 'storm'; c.fillStyle = st ? 'rgba(30,30,70,.3)' : 'rgba(60,90,140,.13)'; c.fillRect(0, 0, W, H);
    const n = st ? 110 : 85, sl = st ? 7 : 3, len = st ? 20 : 14;
    for (let b = 0; b < 2; b++) { c.strokeStyle = b ? 'rgba(225,240,255,.65)' : 'rgba(190,215,250,.38)'; c.lineWidth = b ? 1.5 : 1; c.beginPath(); for (let i = b; i < n; i += 2) { const v = (st ? 820 : 600) * (b ? 1.15 : .85), y = wrap(i * 91.7 + t * v, H + 30) - 15, x = wrap(i * 137.5 - t * v * sl / len, W + 30) - 15; c.moveTo(x, y); c.lineTo(x - sl * (b ? 1.1 : .8), y + len * (b ? 1.1 : .8)); } c.stroke(); }
    if (st) { const q = wrap(t, 6.5), f = q < .08 ? .55 : q > .16 && q < .24 ? .3 : 0; if (f) { c.fillStyle = `rgba(230,235,255,${f})`; c.fillRect(0, 0, W, H); const x = wrap(Math.floor(t / 6.5) * 211 + 80, W); pth(c, `M${x} -5L${x - 18} ${H * .12}L${x + 4} ${H * .15}L${x - 22} ${H * .31}`, 0, '#fffbe6', 2.5); } }
  } else if (kind === 'snow') {
    c.fillStyle = 'rgba(215,228,248,.2)'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 30; i++) { const x = wrap(i * 173.3 + t * 260, W + 80) - 40, y = wrap(i * 67.9 + t * 70, H + 20) - 10; c.moveTo(x, y); c.lineTo(x - 22, y - 6); } c.stroke();
    c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); for (let i = 0; i < 90; i++) { const r = 1.2 + i % 4 * .6, x = wrap(i * 137.5 + t * (90 + i % 5 * 22) + Math.sin(t * 2 + i) * 9, W + 20) - 10, y = wrap(i * 91.7 + t * (45 + i % 7 * 12), H + 20) - 10; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill();
  } else if (kind === 'fog') {
    if (!xFogImg) { xFogImg = document.createElement('canvas'); xFogImg.width = xFogImg.height = 128; const g = xFogImg.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(226,232,240,.75)'); q.addColorStop(.55, 'rgba(226,232,240,.35)'); q.addColorStop(1, 'rgba(226,232,240,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
    c.fillStyle = 'rgba(205,214,228,.22)'; c.fillRect(0, 0, W, H);
    const r = Math.max(W, H) * .24;
    for (let i = 0; i < 14; i++) { const x = wrap(i * 233.7 + t * (6 + i % 4 * 4), W + r * 2) - r, y = wrap(i * 149.3, H) + Math.sin(t * .15 + i) * 18; c.drawImage(xFogImg, x - r, y - r * .5, r * 2, r); }
  }
  c.restore();
}

/* ---------- Руда ---------- */
const xNugget = (c, x, y, r, col) => { const [d, m, l] = col; pth(c, `M${x - r} ${y + r * .4}L${x - r * .6} ${y - r * .6}L${x + r * .2} ${y - r}L${x + r} ${y - r * .2}L${x + r * .7} ${y + r * .6}Z`, m); pth(c, `M${x + r * .2} ${y - r}L${x + r} ${y - r * .2}L${x + r * .7} ${y + r * .6}L${x} ${y + r * .5}Z`, d); el(c, x - r * .3, y - r * .3, r * .3, r * .22, l); };
const XRUST = ['#8c3f24', '#d8742f', '#ffd08a'];
function bogSpr(s = 1) {
  return xAt(spr(`xbog${s}`, 40, 44, c => {
    c.translate(4, 8);
    const moss = s === 3 ? ['#aebfd2', '#dfe7ef', '#fff'] : s === 2 ? ['#6b5a2c', '#a58a45', '#d9bc62'] : ['#3f5e2f', '#6c8a3a', '#a9c568'];
    pth(c, 'M1 17Q0 4 11 5Q18 0 26 5Q34 8 31 19Q33 29 21 29Q10 33 4 27Q-1 23 1 17Z', moss[0]);
    pth(c, 'M5 17Q4 9 12 9Q19 5 25 9Q30 12 27 19Q28 26 20 25Q11 28 8 23Q4 21 5 17Z', '#2a2430');
    c.globalAlpha = .75; pth(c, 'M8 15q6 -5 13 -2', 0, '#c06ad0', 2); pth(c, 'M10 18q6 -4 13 -1', 0, '#4fc0c4', 2); pth(c, 'M13 21q5 -3 10 -1', 0, '#e9c24a', 1.8); c.globalAlpha = 1;
    for (const [x, y, r] of [[21, 18, 4.6], [13, 22, 3.6], [25, 23, 3]]) { el(c, x, y + r * .6, r * 1.2, r * .5, 'rgba(216,116,47,.5)'); xNugget(c, x, y, r, XRUST); }
    for (const [x, y, r] of [[3, 24, 4.5], [29, 8, 4], [28, 28, 3.6], [7, 6, 3.4]]) xPuff(c, x, y, r, moss);
    for (const [x, y, h] of [[4, 11, 14], [7, 10, 10], [29, 22, 13], [26, 7, 8]]) { pth(c, `M${x} ${y}q1 ${-h * .6} ${-1} ${-h}`, 0, s === 3 ? '#8d8199' : '#8cab50', 1.5); el(c, x - 1, y - h + 1, 1.6, 3.4, '#8a4a2c'); }
    el(c, 17, 12, 1.6, 1, 'rgba(255,255,255,.8)');
  }), 4, 8);
}
function meteorSpr(s = 1) {
  return xAt(spr(`xmet${s}`, 48, 52, c => {
    c.translate(8, 14);
    el(c, 16, 21, 21, 13, s === 3 ? '#b9c3d3' : '#8a6a4c'); el(c, 16, 21, 17, 10, '#4e3440'); el(c, 16, 22.500, 13, 7, '#35222e');
    for (const [x, y, r] of [[-2, 22, 3], [33, 18, 2.6], [30, 30, 2.2], [3, 11, 2]]) xNugget(c, x, y, r, ['#3a3346', '#6d617c', '#b9aebf']);
    xGlow(c, 16, 16, 20, '130,210,255');
    pth(c, 'M5 22L4 12L11 3L21 2L28 10L27 21L18 27L10 26Z', '#4a4560'); pth(c, 'M4 12L11 3L21 2L16 11L9 15Z', '#8f8aa8'); pth(c, 'M21 2L28 10L27 21L18 27L20 17L16 11Z', '#2f2b42');
    pth(c, 'M9 15L16 11L20 17L18 27M20 17L27 15M9 15L7 22', 0, '#7fe0ff', 1.7); pth(c, 'M9 15L16 11L20 17', 0, '#e8fcff', .8);
    el(c, 11, 8, 2.6, 1.8, '#e6e9f5', -.6); xSpark(c, 24, 5, 4, '#fff'); xSpark(c, 6, 2, 2.6, '#bfeaff');
    pth(c, 'M22 -3q-2 -4 1 -8M14 -2q2 -3 0 -6', 0, 'rgba(217,207,224,.7)', 1.8);
  }), 8, 14);
}
function oreTreeSpr(s) {
  return xAt(spr(`xot${s}`, 72, 92, c => {
    const [a, d] = WOOD.oak, x = 36, y = 82, p = [['#3d6a48', '#6f9a4e', '#e8a04a'], ['#355f44', '#5f8f48', '#e09040'], ['#7c2f2b', '#c0602c', '#ffb45c'], null][s] || SNOW;
    shade(c, x + 4, y + 2, 22, 7);
    trunk(c, x, y - 7, 11, 26, a, d);
    for (const q of [-1, 1]) { pth(c, `M${x + q * 2} ${y - 16}Q${x + q * 14} ${y - 14} ${x + q * 13} ${y - 2}T${x + q * 20} ${y + 5}`, 0, d, 4.6); pth(c, `M${x + q * 2} ${y - 17}Q${x + q * 13} ${y - 15} ${x + q * 12} ${y - 3}`, 0, a, 2.4); }
    xGlow(c, x, y - 6, 17, '255,170,70');
    xNugget(c, x, y - 4, 9.500, XRUST); xNugget(c, x - 8, y + 1, 4.500, XRUST); xNugget(c, x + 9, y + 2, 3.600, XRUST); xSpark(c, x - 4, y - 9, 3.500);
    pth(c, `M${x - 4} ${y - 14}Q${x - 14} ${y - 6} ${x - 6} ${y + 1}M${x + 4} ${y - 14}Q${x + 13} ${y - 8} ${x + 8} ${y - 1}`, 0, a, 2.8);
    if (s === 3) { for (let q = 0; q < 8; q++) { const g = -2.800 + q * .37, X = x + Math.cos(g) * 24, Y = y - 32 + Math.sin(g) * 28; pth(c, `M${x} ${y - 30}Q${(x + X) / 2} ${(y - 30 + Y) / 2 - 4} ${X} ${Y}`, 0, q % 2 ? d : a, 2.6); el(c, X, Y - 1, 5.500, 3, '#dfe9f5'); el(c, X - 1, Y - 2, 4, 2, '#fff'); el(c, X, Y + 2, 1.500, 1.500, '#e8a04a'); } return; }
    crown(c, x, y - 46, 22, p, 311);
    for (const [q, r] of [[-12, -48], [6, -58], [13, -42], [-3, -38], [-6, -55]]) el(c, x + q, y + r, 1.700, 1.700, '#ffd08a');
  }), 20, 55);
}
