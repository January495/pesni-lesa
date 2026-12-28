/* Песни леса: рисунки живых механизмов из лиан, мха и корней. Подключать после art3.js.
 x, y: левый верхний угол клетки в пикселях карты, T = 32. Всё неподвижное кэшируется через spr(), при загрузке ничего не рисуется.
 Общее поле p 0..1: стадия роста; нет p значит выросло. */
const MECHART = (() => {
 const { sin, cos, min, max, round, floor, PI } = Math;
 const DK = '#3a1f2a', D0 = '#4e2c38', D1 = '#5f3a30', D2 = '#8a5a3c', D3 = '#a8744e', D5 = '#e3b878', V0 = '#234a35', V1 = '#3f7f45', V2 = '#6fb35f', V3 = '#b4dc7c', L0 = '#2f6b45', L1 = '#4b9457', L2 = '#8cc46c', YE = '#ffe28a';
 const cl = v => max(0, min(1, v == null || v !== v ? 0 : +v)), P1 = p => p == null ? 1 : cl(p);
 const S = (key, w, h, px, py, fn) => sprites['mc' + key] || xAt(spr('mc' + key, w, h, c => { c.translate(px, py); fn(c); }), px, py);
 const put = (c, p, x, y) => c.drawImage(p, x - p.px, y - p.py, p.w, p.h);
 const fade = (c, a, f) => { if (a <= .01) return; const o = c.globalAlpha; c.globalAlpha = o * min(1, a); f(); c.globalAlpha = o; };
 const hash = (x, y, k) => { const q = sin(x * 12.99 + y * 78.23 + k * 37.7) * 43758.5; return q - floor(q); };
 /* фигура с тёмным контуром и лиана: контур, тело, блик */
 const ol = (c, d, f, w = 2) => { pth(c, d, 0, DK, w); pth(c, d, f); };
 const vine = (c, d, w = 3, m = V1, l = V2, k = V0) => { pth(c, d, 0, k, w + 1.8); pth(c, d, 0, m, w); c.save(); c.translate(-w * .16, -w * .2); pth(c, d, 0, l, w * .34); c.restore(); };
 const root = (c, d, w) => vine(c, d, w, D2, D5, DK);
 const leaf = (c, x, y, r, z = 1, i = 0) => { xLeaf(c, x, y, 10.5 * z, 7 * z, r, V0); xLeaf(c, x, y, 8.6 * z, 5.2 * z, r, i ? L0 : L1, i ? L1 : L2); };
 const glow = (c, x, y, r, col, a = 1) => fade(c, a, () => { const p = S('gl' + col, 32, 32, 16, 16, g => xGlow(g, 0, 0, 16, col)); c.drawImage(p, x - r, y - r, r * 2, r * 2); });
 /* рост: сперва росток на вскопанной земле, потом сама вещь, бледнее и меньше */
 const sprout = () => S('spr', 32, 32, 0, 0, c => { el(c, 16, 25, 9, 3.8, '#6b4438'); el(c, 15.6, 24.4, 7, 2.6, '#8a5b46'); vine(c, 'M16 25Q14 19 17 14', 1.8); leaf(c, 12, 16, .5, .8); leaf(c, 21, 13.5, -.6, .8); });
 const grow = (c, x, y, p, f) => { p = P1(p); if (p >= 1) return f(); fade(c, p < .35 ? .9 : (1 - p) * 1.4, () => put(c, sprout(), x, y)); if (p < .2) return; const z = .4 + .5 * p; c.save(); c.translate(x + 16, y + 27); c.scale(z, z); c.translate(-x - 16, -y - 27); fade(c, .3 + .5 * p, f); c.restore(); };

 /* ---------- Певчий цветок ---------- */
 const bell = on => S('fl' + +on, 48, 60, 8, 26, c => {
  shade(c, 18, 28.5, 9, 3.2);
  if (on) {
   vine(c, 'M16 28C8 21 21 16 16 4', 3); vine(c, 'M15 27C21 23 11 18 18 12', 1.4);
   leaf(c, 9.5, 24, 2.7, 1.15); leaf(c, 23, 22, -.5, 1.15); leaf(c, 11, 13, -2.4, .7, 1);
   /* раструб смотрит вверх и на нас: пять лепестков, внутри свет */
   ol(c, 'M16 6Q8 3 5-8L2-14L9-13L11-18L16-14.5L21-18L23-13L30-14L27-8Q24 3 16 6Z', '#6f4bb8', 2.6);
   pth(c, 'M16 5Q9 2 6-8L4-12.5L9.6-12L11-16L16-13Q13-3 16 5Z', '#a583ea'); pth(c, 'M10-5Q12 1 15 3', 0, '#d9c4ff', 1.6);
   el(c, 16, -10, 9.4, 4.4, '#4d2f88'); el(c, 16, -9.6, 8, 3.5, '#ffc95a'); el(c, 15.6, -9.8, 5.2, 2.2, '#fff6c9');
   for (const q of [-3.5, 0, 3.5]) { pth(c, `M${16 + q * .5}-9L${16 + q}-15`, 0, '#fff3b0', 1.2); el(c, 16 + q, -15.5, 1.5, 1.3, YE); }
  } else {
   vine(c, 'M14 28C7 20 13 6 20 3Q26 1 26 7', 3); vine(c, 'M14 27C19 22 8 18 13 12', 1.4);
   leaf(c, 8, 24, 2.7, 1.05); leaf(c, 20.5, 23.5, -.4, 1.05); leaf(c, 11, 9, -2.2, .7, 1);
   c.save(); c.translate(26, 6); c.rotate(-.16);
   ol(c, 'M0-1Q8 1 7 10Q6 15 0 19Q-6 15-7 10Q-8 1 0-1Z', '#6a4a96', 2.4); pth(c, 'M0-1Q-8 1-7 10Q-6 15 0 19Q-4 8 0-1Z', '#8f6fbc'); pth(c, 'M0 1Q3 10 0 18M-4.4 4Q-5 9-3.6 13', 0, '#4d2f88', 1); pth(c, 'M-5 4Q-6 8-5 11', 0, '#c2a8e4', 1.3);
   ol(c, 'M-6 3Q-3-4 0-3Q3-4 6 3L3 2L0 5L-3 2Z', L1, 1.6); c.restore();
  }
 });
 const flower = (c, x, y, { on, time = 0, p } = {}) => grow(c, x, y, p, () => {
  const a = sin(time * 1.3 + x * .7) * (on ? .045 : .025); if (on) glow(c, x + 16, y - 7, 23 + sin(time * 3) * 1.5, '255,214,110', .8);
  c.save(); c.translate(x + 16, y + 28); c.rotate(a); put(c, bell(!!on), -16, -28); c.restore();
  if (on) for (let i = 0; i < 2; i++) { const q = (time * .45 + i * .5) % 1; fade(c, sin(q * PI), () => { const X = x + 16 + (i ? 9 : -9) + sin(q * 6 + i) * 3, Y = y - 14 - q * 11; c.fillStyle = '#fff6c9'; c.fillRect(X + 1.2, Y - 6, 1.2, 6); c.beginPath(); c.ellipse(X, Y, 2.2, 1.7, -.3, 0, 7); c.fill(); }); }
 });

 /* ---------- Чуткий мох ---------- */
 const MOSS = { foe: ['#4a4a36', '#76703f', '#a99a55', '#ff8f6f', '255,130,96'], own: ['#1f5a45', '#2f7d52', '#7fc26a', '#ffe28a', '255,226,138'], water: ['#1f5560', '#2f7f80', '#74c2b0', '#a8ecff', '130,225,255'] };
 const mossS = (m, on) => S('mo' + m + +on, 40, 40, 4, 4, c => {
  const [d, b, l, t] = MOSS[m], y = on ? 19.5 : 18; shade(c, 17.5, 21.5, 14, 8.5);
  const R = rng(9), rim = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; rim.push([16 + cos(a) * 10, y + sin(a) * 6.4, 3.6 + R() * 1.2]); }
  for (const [X, Y, r] of rim) el(c, X, Y + 1.2, r + 1.2, r + 1, DK); for (const [X, Y, r] of rim) el(c, X, Y + (on ? .6 : 1), r, r * .9, d); el(c, 16, y, 11.4, 7.6, d);
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, q = Math.sqrt(R()), X = 16 + cos(a) * q * 11, Y = y - (on ? 0 : 1.2) + sin(a) * q * 6.6; el(c, X, Y, 2.7, 2, b); if (i % 2) el(c, X - .8, Y - .8, 1.5, 1, l); }
  if (on) { el(c, 16, y + .4, 7.4, 4.4, d); el(c, 16, y + .8, 5.8, 3.2, b); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .35, X = 16 + cos(a) * 9.4, Y = y - .5 + sin(a) * 5.6, k = cos(a);
   if (on) { const e = [X + k * 1.5, Y - 4]; pth(c, `M${X + k * 2} ${Y}q${k * 5}-5 ${-k * 2}-4.5`, 0, DK, 2.4); pth(c, `M${X + k * 2} ${Y}q${k * 5}-5 ${-k * 2}-4.5`, 0, t, 1.3); el(c, e[0] - k * 1.2, e[1] - .4, 1.9, 1.7, '#fffbe6'); }
   else { const e = [X + k * 5, Y - 9 - (i % 2) * 2]; pth(c, `M${X} ${Y}Q${X + k} ${Y - 7} ${e[0]} ${e[1]}`, 0, d, 1.9); pth(c, `M${X} ${Y}Q${X + k} ${Y - 7} ${e[0]} ${e[1]}`, 0, l, .9); el(c, e[0], e[1], 2, 2, DK); el(c, e[0], e[1], 1.4, 1.4, t); } }
 });
 const moss = (c, x, y, { on, time = 0, p, mode } = {}) => { const m = MOSS[mode] ? mode : 'foe'; grow(c, x, y, p, () => { put(c, mossS(m, !!on), x, y); if (on) glow(c, x + 16, y + 17, 18, MOSS[m][4], .6 + .2 * sin(time * 5)); }); };

 /* ---------- Завеса ---------- */
 const DOORN = 8, doorS = (k, v, h) => S(`do${k}${+v}${h}`, 32, 32, 0, 0, c => {
  if (v) { c.translate(32, 0); c.rotate(PI / 2); }
  const box = (x, y, w, H, f) => { c.fillStyle = f; c.fillRect(x, y, w, H); }, q = k / DOORN, R = rng(31);
  box(0, 0, 32, 32, DK); box(0, 2.5, 32, 26, '#7a5238'); box(0, 8, 32, 16, '#96694a');
  const n = 6, wave = (i, m, X0, X1) => { let d = ''; for (let X = X0; X <= X1 + .01; X += 1.5) d += `${d ? 'L' : 'M'}${X} ${5 + i * 4.5 + sin(X * .5 + i * PI + (m ? .6 : 0)) * 1.9}`; return d; };
  if (q) box(5, 3, 11 * q, 26, 'rgba(35,50,40,.75)'), box(27 - 11 * q, 3, 11 * q, 26, 'rgba(35,50,40,.75)');
  for (let i = 0; i < n; i++) { const cut = h && (i * 5 + 2) % 6 < h * 1.4 ? 3 + h * 1.4 : 0, len = max(3.5, 11.5 * q - cut + (q && q < 1 ? R() * 2 - 1 : 0)), col = h > 1 && i % 2 ? ['#7d7a3e', '#b3a65a'] : i % 2 ? [L1, L2] : [V1, V2];
   for (const m of [0, 1]) { const d = m ? wave(i, 0, 27.5 - len, 28) : wave(i, 0, 4, 4.5 + len); vine(c, d, 3.1, ...col); if (cut) { const X = m ? 27.5 - len : 4.5 + len; pth(c, `M${X} ${5 + i * 4.5}l${m ? -2 : 2}-1.5m${m ? 2 : -2} 1.5l${m ? -2 : 2} 1.8`, 0, '#d8c07a', 1); } } }
  if (q > .8) { for (const [a, b] of [['M7 4L25 28', V1], ['M25 4L7 28', L1]]) if (!h || h < 2 || b === V1) vine(c, a, 2.4, b, V3); }
  if (q > .4) for (const [X, Y, r, z] of [[9, 9, .5, .8], [23, 22, 3.5, .8], [22, 8, 2.4, .7], [10, 24, -.5, .7]]) if (R() > h * .22) leaf(c, X, Y, r, z);
  if (k === DOORN && h < 3) { xFlower(c, 16, 16, 5.4, DK); xFlower(c, 16, 16, 4.4, h ? '#c9a0ae' : '#ff9db5', YE); }
  /* косяки: корни, увитые лианой; у открытой завесы здесь лежат её клубки */
  for (const X of [0, 27]) { box(X, 0, 5, 32, DK); box(X + 1.1, 1, 2.8, 30, D3); for (let Y = 3; Y < 32; Y += 7) pth(c, `M${X + .6} ${Y + 2}L${X + 4.4} ${Y - 1}`, 0, V1, 2.4), pth(c, `M${X + .8} ${Y + 1.4}L${X + 4} ${Y - 1.2}`, 0, V2, .9); }
  if (q < .5) for (const [X, Y] of [[6.5, 7], [6, 16], [6.5, 25], [25.5, 7], [26, 16], [25.5, 25]]) { xPuff(c, X, Y, 3.7, [V0, L1, L2]); }
 });
 const door = (c, x, y, { shut = 0, v, p, hurt } = {}) => { const g = P1(p); fade(c, g < 1 ? .3 + .55 * g : 1, () => put(c, doorS(round((g < 1 ? min(cl(shut), g) : cl(shut)) * DOORN), !!v, min(3, Math.ceil(cl(hurt) * 3 - .15))), x, y)); };

 /* ---------- Затвор ---------- */
 const GATEN = 8, gateS = (k, v, l, r) => S(`ga${k}${+v}${+l}${+r}`, 48, 56, 8, 16, c => {
  const q = k / GATEN, foam = 'rgba(235,250,255,.75)';
  const stump = (X, Y) => { shade(c, X + 2, Y + 1, 7, 3); trunk(c, X, Y, 9, 26, D2, D1); pth(c, `M${X - 2} ${Y - 3}Q${X + 1} ${Y - 12} ${X - 2} ${Y - 23}`, 0, D5, 1.3); el(c, X, Y - 26, 4.8, 2.8, DK); el(c, X - .3, Y - 26.4, 3.8, 2, D5); leaf(c, X - 3, Y - 25, -2.5, .8); leaf(c, X + 3.5, Y - 24, -.5, .8, 1); };
  if (!v) {
   const a = l ? -1 : 3, b = r ? 33 : 29, top = 1, len = 5 + 22 * q;
   c.save(); c.beginPath(); c.rect(l ? 0 : -8, -16, (r ? 32 : 40) - (l ? 0 : -8), 60); c.clip();
   c.fillStyle = 'rgba(18,30,60,.32)'; q > .05 ? c.fillRect(a, 6, b - a, 25 * max(.45, q)) : el(c, (a + b) / 2, 19, (b - a) / 2, 3, 'rgba(18,30,60,.22)');
   if (q > .9) { c.fillStyle = D0; c.fillRect(a, 2, b - a, 25); }
   /* корни опущены в воду или подтянуты к перекладине */
   for (let i = 0; i < 5; i++) { const X = 3.2 + i * 6.4, s = i % 2 ? 1 : -1, Y = top + len + (i % 2 ? 0 : 1.5); root(c, q > .15 ? `M${X} ${top}C${X + s * 3} ${top + len * .35} ${X - s * 3} ${top + len * .7} ${X} ${Y}` : `M${X} ${top}q${s * 1} 6 ${s * 3} 6.5q${s * 2.5}-.5 ${s * 1}-3`, q > .15 ? 4.6 : 3); if (q > .15) el(c, X, Y + .6, 4.2, 1.6, foam); }
   if (q > .55) { vine(c, 'M-2 12Q4 7 8 12T16 12T24 12T34 12', 2.4); if (q > .85) vine(c, 'M-2 20Q4 25 8 20T16 20T24 20T34 20', 2.4); }
   root(c, `M${a - 1} ${top - 1}Q8 ${top - 3} 16 ${top - 1}T${b + 1} ${top - 1}`, 6.4); vine(c, `M${a} ${top + 1}Q4 ${top - 6} 9 ${top}T18 ${top}T27 ${top}T${b + 1} ${top - 1}`, 1.9); leaf(c, 13, -2, -.7, .8); leaf(c, 24, -1, -2.3, .7, 1); c.restore();
   if (!l) stump(2, 27); if (!r) stump(30, 27);
  } else {
   const a = l ? 0 : 2, b = r ? 32 : 27, w = 3 + 8.5 * q;
   c.save(); c.beginPath(); c.rect(-8, l ? 0 : -16, 48, (r ? 32 : 40) - (l ? 0 : -16)); c.clip();
   c.fillStyle = 'rgba(18,30,60,.32)'; c.fillRect(q > .5 ? 7 : q > .15 ? 15 : 23, a, q > .5 ? 24 : q > .15 ? 10 : 5, b - a + 2);
   if (q > .9) { c.fillStyle = D0; c.fillRect(6, a, 20, b - a); }
   for (let i = 0; i < 5; i++) { const Y = 3.2 + i * 6.4; if (Y > b) continue; for (const s of [-1, 1]) { const X = 16 + s * w; if (q > .15) { el(c, X + s * 1.2, Y + 2, 2, 3, foam); root(c, `M16 ${Y - 1}Q${16 + s * w * .6} ${Y - 3} ${X} ${Y + 2}`, 4.2); } else if ((i + (s > 0)) % 2) root(c, `M16 ${Y}q${s * 4.5}-1 ${s * 4.5} 2`, 1.8); } }
   if (q > .55) for (const X of [9.5, 22.5]) vine(c, `M${X}-2Q${X - 4} 4 ${X} 8T${X} 16T${X} 24T${X} 34`, 2.2);
   root(c, `M16 ${a - 2}Q13 8 16 16T16 ${b + 2}`, q > .15 ? 6.4 : 3.8); vine(c, `M16 ${a - 1}Q21 4 16 8T16 16T16 24T16 ${b + 2}`, 1.9); leaf(c, 20, 11, .5, .8); leaf(c, 12, 23, 2.6, .8, 1); c.restore();
   if (!l) stump(16, 8); if (!r) stump(16, 31);
  }
 });
 const gate = (c, x, y, { shut = 0, v, time = 0, p, l, r } = {}) => { const g = P1(p), q = min(cl(shut), g);
  if (q < .3 && g >= 1) for (let i = 0; i < 2; i++) { const t = (time * .6 + i * .5 + hash(x, y, i)) % 1; fade(c, sin(t * PI) * .6, () => { c.fillStyle = '#eafcff'; v ? c.fillRect(x + -1 + t * 28, y + 9 + i * 12, 6, 1.4) : c.fillRect(x + 9 + i * 12, y + 12 + t * 13, 1.4, 6); }); }
  fade(c, g < 1 ? .3 + .55 * g : 1, () => put(c, gateS(round(q * GATEN), !!v, !!l, !!r), x, y)); };

 /* ---------- Лиановая петля ---------- */
 const snareS = set => S('sn' + +set, 48, 48, 8, 12, c => {
  if (set) {
   const ring = 'M27 19C27 25 21 27.5 15 27C7 26.5 4 22 5 18C6 13 11 11 17 11C24 11 27 14.5 27 19Z';
   c.save(); c.translate(.8, 1.4); pth(c, ring, 0, 'rgba(30,50,34,.4)', 2.6); c.restore(); pth(c, ring, 0, '#4f7a3c', 2.5); c.setLineDash([5, 4]); pth(c, ring, 0, '#93b85c', 1); c.setLineDash([]);
   pth(c, 'M26 21Q31 24 30 29', 0, '#4f7a3c', 2.2); el(c, 26.4, 20.6, 2.4, 2.2, '#3f6a38'); el(c, 26, 20, 1.2, 1, '#a9c568');
   for (const [X, Y, r] of [[9, 12.4, -2.4], [6, 23, 2.4], [20, 27, .5]]) xLeaf(c, X, Y, 6.5, 4, r, '#5f8f45', '#a9c568'); for (const X of [12, 18]) pth(c, `M${X} 20l-1.6-4M${X + 1} 20l1.6-4.6`, 0, '#6f9448', 1.2);
  } else {
   shade(c, 17, 26, 12, 4.4); el(c, 16, 16, 10.8, 11.8, DK); el(c, 16, 16, 9.6, 10.6, V0);
   for (const d of ['M7 11Q16 19 25 10', 'M6.4 17Q16 26 25.6 16', 'M8.5 23Q17 28 23.5 22', 'M10 7.5Q5 17 12 26', 'M21 7Q28 16 20 26', 'M14 5.5Q18 16 14 27']) vine(c, d, 2.8);
   vine(c, 'M16 6Q14-2 19-6Q24-7 23-2.5Q21 1 16 5', 2.4); el(c, 16, 6, 3.6, 2.8, DK); el(c, 15.6, 5.6, 2.6, 1.9, V3);
   leaf(c, 6, 12, 2.7, .95); leaf(c, 27, 14, -.4, .95); leaf(c, 24, 25, .5, .85, 1); leaf(c, 8, 26, 2.6, .85, 1); vine(c, 'M23 25Q29 25 31 29', 1.8);
  }
 });
 const snare = (c, x, y, { set, time = 0, p } = {}) => grow(c, x, y, p, () => {
  if (!set) { c.save(); c.translate(x + 16, y + 27); c.rotate(sin(time * 7) * .025); put(c, snareS(false), -16, -27); c.restore(); return; }
  put(c, snareS(true), x, y); const q = (time * .3 + hash(x, y, 3)) % 1; if (q < .35) { const a = q / .35 * 6.283; fade(c, sin(q / .35 * PI) * .8, () => el(c, x + 16 + cos(a) * 11, y + 19 + sin(a) * 8, 1.4, 1.1, '#fff6c9')); }
 });

 /* ---------- Шипы ---------- */
 const THN = 8, STK = [[8, 12, -2.5], [17, 10.5, .6], [26, 12.5, 2.4], [4.5, 20, -3.2], [13, 19, -1], [21.5, 19.5, 1.4], [28.5, 21, 3], [9, 27.5, -2], [18, 28, .4], [25.5, 28, 2]];
 const thornS = k => S('th' + k, 48, 52, 8, 16, c => {
  const q = k / THN, z = q ? .25 + .75 * q : 0;
  if (q) { shade(c, 18, 21, 15 * (.6 + .4 * q), 10); vine(c, 'M2 14Q10 8 17 13T31 14M1 23Q9 17 16 22T31 23M5 30Q12 25 19 30T29 29', 1.8, '#5a4a3a', '#8a6b4a', DK); }
  for (const [X, Y, n] of STK) {
   if (!q) { el(c, X, Y, 3, 1.7, 'rgba(46,60,34,.55)'); pth(c, `M${X - 2.4} ${Y + .6}l-1.4-4.4M${X} ${Y + 1}l.3-5M${X + 2.4} ${Y + .6}l1.6-4`, 0, '#6b8f45', 1.3); el(c, X + .2, Y - .4, 1.1, 1.4, '#9a5a6c'); continue; }
   const h = 17 * z, t = n * z; el(c, X, Y, 3.4, 1.7, 'rgba(40,24,34,.6)');
   ol(c, `M${X - 2.5} ${Y}Q${X - 1.4 + t * .3} ${Y - h * .5} ${X + t} ${Y - h}Q${X + 2 + t * .3} ${Y - h * .5} ${X + 2.5} ${Y}Q${X} ${Y + 1.4} ${X - 2.5} ${Y}Z`, '#8c4a56', 1.8);
   pth(c, `M${X - 2.3} ${Y}Q${X - 1.4 + t * .3} ${Y - h * .5} ${X + t} ${Y - h}L${X} ${Y}Z`, '#c88672'); pth(c, `M${X + t * .75 - 1} ${Y - h * .66}L${X + t} ${Y - h}L${X + t * .75 + 1} ${Y - h * .66}Z`, '#fff3d6');
   if (q > .6) pth(c, `M${X + 1.6} ${Y - h * .32}l3.2-2.4M${X - 1.4} ${Y - h * .45}l-2.8-2`, 0, DK, 1.6);
  }
  if (q) { leaf(c, 3, 27, 2.4, .7); leaf(c, 29, 16, -.4, .7); }
 });
 const thorn = (c, x, y, { out = 0, p } = {}) => grow(c, x, y, p, () => put(c, thornS(round(cl(out) * THN)), x, y));

 /* ---------- Живое колесо ---------- */
 const wheelS = () => S('wh', 48, 48, 24, 24, c => {
  for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * PI / 4); const d = 'M7-3Q12-8 19-5Q22 0 19 4Q12 6 7 3Z', o = i % 4 === 0; ol(c, d, o ? '#a9c94e' : i % 2 ? '#3f8a52' : '#57a35a', 2); pth(c, 'M8 0Q14-2 19.5-.5M12-1l2-3M15.5-1l1.6-2.6M12.5-.6l2.4 2.6', 0, o ? '#eaf5a0' : L2, 1.1); c.restore(); }
  c.beginPath(); c.arc(0, 0, 10.5, 0, 7); c.strokeStyle = DK; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = D2; c.lineWidth = 3; c.stroke(); c.strokeStyle = D5; c.lineWidth = 1; c.setLineDash([4, 2.6]); c.stroke(); c.setLineDash([]);
 });
 const lily = () => S('li', 24, 24, 12, 12, c => { el(c, 0, .8, 7.6, 6, DK); for (let i = 0; i < 8; i++) { const a = i * .785 + .2; el(c, cos(a) * 4, sin(a) * 2.9, 3.6, 1.9, i % 2 ? '#f7a8c4' : '#ffd3de', Math.atan2(sin(a) * .72, cos(a))); } for (let i = 0; i < 5; i++) { const a = i * 1.257; el(c, cos(a) * 1.9, sin(a) * 1.3 - .8, 2.4, 1.5, '#fff6f8', a); } el(c, 0, -.8, 1.9, 1.5, '#ffd45c'); });
 const wheel = (c, x, y, { spin = 0, time = 0, p } = {}) => grow(c, x, y, p, () => {
  put(c, S('whs', 48, 44, 24, 22, g => { el(g, 1.5, 3.4, 20, 15, 'rgba(18,30,60,.34)'); g.beginPath(); g.ellipse(0, 1, 21.5, 16, 0, 0, 7); g.strokeStyle = 'rgba(235,250,255,.55)'; g.lineWidth = 1.3; g.setLineDash([9, 7]); g.stroke(); }), x + 16, y + 17);
  c.save(); c.translate(x + 16, y + 16); c.scale(.92, .7); c.rotate(spin); const w = wheelS(); put(c, w, 0, 0); c.restore(); put(c, lily(), x + 16, y + 14.6 + sin(time * 2) * .3);
 });

 /* ---------- Русло и сухое дно ---------- */
 /* прямоугольник клетки с отступом d там, где соседа нет; углы скругляются только между двумя берегами */
 const cell = (c, m, d, r, o = 0) => { const n = m & 1, e = m & 2, s = m & 4, w = m & 8, a = w ? -1 : d, b = n ? -1 : d, A = e ? 33 : 32 - d, B = s ? 33 : 32 - d + o; c.beginPath(); c.roundRect(a, b, A - a, B - b, [n || w ? 0 : r, n || e ? 0 : r, s || e ? 0 : r, s || w ? 0 : r]); };
 const mask = o => (o.n ? 1 : 0) | (o.e ? 2 : 0) | (o.s ? 4 : 0) | (o.w ? 8 : 0), notch = o => ['nw', 'ne', 'se', 'sw'].reduce((z, k, i) => z | (o[k] === false ? 1 << i : 0), 0), NC = [[0, 0, 9], [32, 0, 3], [32, 32, 6], [0, 32, 12]];
 const WAT = [['#7cc3c4', '#4d9fb4', '#2f7396', '#d8c48c', '#a08a5c'], ['#a9c6dc', '#7fa6c8', '#5f8bb5', '#b9c3d3', '#8794aa']];
 const chanS = (m, wet, deep, ice, k) => S(`ch${m}_${+wet}${+deep}${+ice}_${k}`, 32, 32, 0, 0, c => {
  const [W0, W1, W2, bank, bd] = WAT[+ice], R = rng(m * 7 + 3), f = q => { c.fillStyle = q; c.fill(); }; c.beginPath(); c.rect(0, 0, 32, 32); c.clip();
  cell(c, m, .4, 11); f(bd); cell(c, m, 1.6, 10); f(bank);
  const inner = () => cell(c, m, 5, 8);
  inner(); c.save(); c.clip();
  if (wet) { f(deep ? W1 : W0); cell(c, m, deep ? 7 : 8, 6.5); f(deep ? W2 : W1); }
  else { f(deep ? '#5b3a32' : '#7a5240'); cell(c, m, 8, 6.5); f(deep ? '#6b4438' : '#946a4c'); for (let i = 0; i < 7; i++) el(c, 7 + R() * 18, 8 + R() * 17, 1.6 + R(), 1 + R() * .5, i % 2 ? '#a88462' : '#5f3f34'); }
  /* тень от северного и западного берега */
  c.fillStyle = `rgba(24,26,52,${wet ? .22 : .34})`; if (!(m & 1)) c.fillRect(0, 0, 32, deep ? 9.5 : 7.6); if (!(m & 8)) c.fillRect(0, 0, deep ? 8.5 : 7, 32);
  if (!wet) { if (!(m & 1)) for (const X of [9, 15, 23]) pth(c, `M${X} 4q${X % 2 ? 2 : -2} 4 1 8m-.6-3l3 2`, 0, '#c99a66', 1.2); if (!(m & 8)) pth(c, 'M4 12q5 0 7 4M4 21q4 2 8 0', 0, '#c99a66', 1.1); if (!(m & 4)) pth(c, 'M12 29q0-4 3-6M22 29q1-3-1-5', 0, '#b5835a', 1.1); if (!(m & 2)) pth(c, 'M28 14q-4 0-6 3', 0, '#b5835a', 1.1); pth(c, 'M13 17l3 2l4-1M16 19l0 4', 0, 'rgba(58,31,42,.4)', 1); }
  else if (!ice) pth(c, 'M12 13q3-2 7 0M15 22q3-2 6 0', 0, 'rgba(255,255,255,.16)', 1.3);
  c.restore(); inner(); if (!(m === 15)) { c.strokeStyle = wet ? 'rgba(40,80,90,.35)' : 'rgba(58,31,42,.55)'; c.lineWidth = 1; c.stroke(); }
  NC.forEach(([X, Y, q], i) => { if (k & 1 << i && (m & q) === q) { el(c, X, Y, 5, 5, wet ? '#5f7f78' : D0); el(c, X, Y, 4.4, 4.4, bank); el(c, X, Y, 1.6, 1.6, bd); } });
  /* травинки и камешки по берегу */
  const g = ice ? '#eef4fa' : '#79994a'; if (!(m & 1)) pth(c, 'M10 4l-1-3.4M12 4l1-3.6M24 3.6l1-3', 0, g, 1.3); if (!(m & 4)) { el(c, 11, 29.4, 2.1, 1.3, '#b9aebf'); el(c, 22, 30, 1.5, 1, '#8d8199'); pth(c, 'M17 32l-1-4M19 32l1.6-3.6', 0, g, 1.3); } if (!(m & 8)) el(c, 2.8, 20, 1.2, 1.6, '#b9aebf'); if (!(m & 2)) pth(c, 'M30.6 14l-1-3.6M30.4 24l1-3', 0, g, 1.2);
 });
 const channel = (c, x, y, o = {}) => { const { deep, time = 0, dir } = o, m = mask(o), k = notch(o), w = cl(o.wet), g = P1(o.p), ice = !!o.ice; fade(c, g < 1 ? .3 + .6 * g : 1, () => {
  if (w < 1) put(c, chanS(m, false, !!deep, ice, k), x, y); if (w > 0) fade(c, w, () => put(c, chanS(m, true, !!deep, ice, k), x, y)); });
  if (w > .4 && dir != null && !ice) { const a = cos(dir), b = sin(dir), O = c.globalAlpha; c.strokeStyle = '#eafcff'; c.lineWidth = 1.4; c.lineCap = 'round';
   for (let i = 0; i < 2; i++) { const t = (time * .42 + i * .5 + hash(x, y, i)) % 1, u = -15 + t * 26, h = (i ? 4.5 : -4) + (hash(y, x, i) - .5) * 4, X = x + 16 + a * u - b * h, Y = y + 16.5 + b * u + a * h; c.globalAlpha = O * sin(t * PI) * .6 * w; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + a * 6, Y + b * 6); c.stroke(); } c.globalAlpha = O; } };
 const bedS = (m, v, ice, k) => S(`be${m}_${v}${+ice}_${k}`, 48, 48, 8, 8, c => {
  const R = rng(v * 7919 + 5), E = ice ? ['#b9c3d3', '#a3a9b8', '#8f95a8'] : ['#d8c48c', '#bfa275', '#a98a66'];
  /* во внутреннем углу вода карты заходит за клетку: прикрываем песком */
  NC.forEach(([X, Y, q], i) => { if (k & 1 << i && (m & q) === q) { c.save(); c.beginPath(); c.rect(X ? 32 : -8, Y ? 32 : -8, 8, 8); c.clip(); el(c, X, Y, 8, 8, E[0]); c.restore(); } });
  c.beginPath(); c.rect(m & 8 ? 0 : -4, m & 1 ? 0 : -4, (m & 2 ? 32 : 36) - (m & 8 ? 0 : -4), (m & 4 ? 32 : 36) - (m & 1 ? 0 : -4)); c.clip();
  [[-2.6, 10], [2.5, 10], [7, 9]].forEach(([d, r], i) => { cell(c, m, d, r); c.fillStyle = E[i]; c.fill(); }); cell(c, m, -2.6, 10); c.clip();
  for (let i = 0; i < 5; i++) el(c, 5 + R() * 22, 5 + R() * 22, 3 + R() * 2.5, 1.5 + R(), i % 2 ? 'rgba(125,95,75,.35)' : 'rgba(232,208,160,.4)');
  /* трещины ила: многоугольники, края сходятся с соседней клеткой */
  const X = 10 + R() * 5, Y = 11 + R() * 9, A = 20 + R() * 4, B = 12 + R() * 9, cr = `M${v % 3 ? 0 : 5} ${v % 3 ? 14 : Y + 4}L${X} ${Y}L${A} ${B}${v % 4 ? 'L32 14' : 'l4-5'}M${X} ${Y}L13 ${v % 2 ? 0 : 5}M${A} ${B}L${21 + R() * 3} ${27 - R() * 3}${v % 3 ? 'L13 32' : ''}`; c.save(); cell(c, m, 4, 9); c.clip(); c.translate(.6, .9); pth(c, cr, 0, 'rgba(255,240,205,.4)', 1); c.translate(-.6, -.9); pth(c, cr, 0, 'rgba(95,68,60,.6)', 1); c.restore();
  for (let i = 0; i < 4; i++) { const a = 5 + R() * 22, b = 5 + R() * 22, r = 1 + R() * 1.7; el(c, a + .5, b + .8, r + .3, r * .75, 'rgba(58,31,42,.35)'); el(c, a, b, r, r * .7, i % 2 ? '#8d8199' : '#b9aebf'); el(c, a - r * .3, b - r * .25, r * .4, r * .25, '#e4dce8'); }
  if (v === 1) el(c, 23, 24, 4, 2, 'rgba(77,159,180,.55)'), el(c, 22, 23.6, 1.6, .6, 'rgba(255,255,255,.6)'); if (v === 2) pth(c, 'M7 25q3-4 1-8m0 5l-3-2', 0, '#6f8f4a', 1.4);
 });
 const bed = (c, x, y, o = {}) => fade(c, o.p == null ? 1 : cl(o.p), () => put(c, bedS(mask(o), floor(hash(x / 32, y / 32, 1) * 8), !!o.ice, notch(o)), x, y));

 /* ---------- Лиана между устройствами ---------- */
 const LK = new Map(), linkP = (a, b, A, B) => { const k = a + ',' + b + ',' + A + ',' + B; let q = LK.get(k); if (q) return q; if (LK.size > 500) LK.clear();
  const L = Math.hypot(A - a, B - b) || 1, nx = -(B - b) / L, ny = (A - a) / L, sg = hash(a + A, b + B, 2) > .5 ? 1 : -1, H = min(14, L * .1) * sg, at = t => { const e = min(1, t * L / 14, (1 - t) * L / 14), h = sin(t * PI) * H + sin(t * L * .16) * 1.7 * e; return [a + (A - a) * t + nx * h, b + (B - b) * t + ny * h]; };
  const v = new Path2D(), lf = new Path2D(), n = max(2, Math.ceil(L / 4)); for (let i = 0; i <= n; i++) { const [X, Y] = at(i / n); i ? v.lineTo(X, Y) : v.moveTo(X, Y); }
  for (let d = 18, i = 0; d < L - 12; d += 19, i++) { const [X, Y] = at(d / L), g = Math.atan2(B - b, A - a) + (i % 2 ? .9 : -.9); lf.moveTo(X, Y); const e = X + cos(g) * 6, f = Y + sin(g) * 6; lf.quadraticCurveTo(X + cos(g - .7) * 4.4, Y + sin(g - .7) * 4.4, e, f); lf.quadraticCurveTo(X + cos(g + .7) * 4.4, Y + sin(g + .7) * 4.4, X, Y); }
  LK.set(k, q = { v, lf, at, L }); return q; };
 const link = (c, x1, y1, x2, y2, { on, time = 0, p } = {}) => { const q = linkP(x1, y1, x2, y2), g = P1(p), o = c.globalAlpha; c.save(); c.lineCap = c.lineJoin = 'round'; if (g < 1) { c.globalAlpha = o * .75; c.setLineDash([q.L * 1.15 * g, 1e5]); }
  c.strokeStyle = 'rgba(35,58,40,.8)'; c.lineWidth = 2.9; c.stroke(q.v); c.strokeStyle = on ? '#d5e87a' : '#5f9a4c'; c.lineWidth = 1.5; c.stroke(q.v); if (g >= 1) { c.fillStyle = on ? '#a9d36a' : '#4f8a48'; c.strokeStyle = 'rgba(35,58,40,.7)'; c.lineWidth = .8; c.fill(q.lf); c.stroke(q.lf); } c.restore();
  if (on && g >= 1) for (let i = 0, n = max(1, round(q.L / 160)); i < n; i++) { const [X, Y] = q.at((time * 70 / q.L + i / n) % 1); glow(c, X, Y, 10, '255,226,138'); el(c, X, Y, 2.1, 2.1, '#fffbe6'); } };

 /* ---------- Лиановая рама: станок, 2 клетки ---------- */
 const frame = () => S('frame', 76, 68, 6, 34, c => {
  shade(c, 34, 28, 32, 4.6);
  /* два живых столба срослись дугой */
  for (const [X, l] of [[5, 1], [43, -1]]) { root(c, `M${X} 24Q${X - l * 3} 27 ${X - l * 6} 28M${X} 24Q${X + l * 3} 28 ${X + l * 6} 28.5`, 3); }
  root(c, 'M5 27C2 8 0-12 12-20Q24-28 36-20C48-12 46 8 43 27', 5.4);
  /* обруч с сеткой растущей лозы */
  el(c, 24, 1, 17, 18, 'rgba(58,31,42,.42)');
  for (let i = 0; i < 8; i++) { const a = i * .785 + .2; pth(c, `M24 1L${24 + cos(a) * 17} ${1 + sin(a) * 18}`, 0, '#fff3d6', 1.1); }
  let d = ''; for (let i = 0; i <= 74; i++) { const a = i * .25, r = 2.5 + i * .182; d += `${i ? 'L' : 'M'}${24 + cos(a) * r} ${1 + sin(a) * r * 1.05}`; } vine(c, d, 2.1, '#4f9a4c', '#c9ee8c');
  c.beginPath(); c.ellipse(24, 1, 17, 18, 0, 0, 7); for (const [f, w] of [[DK, 5], [D3, 3.2], [D5, 1.1]]) { c.strokeStyle = f; c.lineWidth = w; c.stroke(); }
  for (const [X, Y, r, z] of [[12, -9, -2.3, .9], [37, -7, -.6, .9], [36, 10, .5, .9], [11, 11, 2.6, .9], [4, -10, -2.7, 1.1], [44, -11, -.4, 1.1], [15, -22, -2.2, 1], [32, -23, -.8, 1], [3, 9, 2.9, .8]]) leaf(c, X, Y, r, z);
  xGlow(c, 24, 1, 11, '255,226,138'); xFlower(c, 24, 1, 4.8, DK, DK); xFlower(c, 24, 1, 3.9, '#c9a4ec', YE);
  /* корыто с землёй, откуда поднимается лоза */
  ol(c, 'M13 21H35L33 29Q24 31 15 29Z', D2, 2); pth(c, 'M13 21H35L34.4 23.6H13.6Z', D5); el(c, 24, 21, 10.5, 2, '#6b4438'); vine(c, 'M20 21Q17 19 19 16M28 21Q31 19 29 16', 1.7);
  /* готовый моток справа */
  coil(c, 55, 21, .86);
 });
 const coil = (c, x, y, z) => { c.save(); c.translate(x, y); c.scale(z, z); el(c, 1, 6.5, 13, 4.5, 'rgba(24,26,52,.26)'); for (const [Y, r] of [[4, 11], [0, 10.4], [-4, 9.6]]) { c.beginPath(); c.ellipse(0, Y, r, r * .46, 0, 0, 7); c.fillStyle = V0; c.fill(); for (const [f, w] of [[V0, 5.4], [Y ? V1 : L1, 3.8]]) { c.strokeStyle = f; c.lineWidth = w; c.stroke(); } c.beginPath(); c.ellipse(-.4, Y - .9, r, r * .46, 0, 1.2, 4.6); c.strokeStyle = V3; c.lineWidth = 1.1; c.stroke(); } vine(c, 'M8-5Q14-9 11-13Q7-15 6-11', 2.2); leaf(c, -8, -8, -2.4, .95); leaf(c, 11, 2, .3, .9); c.restore(); };
 const item = (c, x, y, time = 0) => { put(c, frame(), x, y); glow(c, x + 24, y + 1, 13, '255,226,138', .35 + .3 * sin(time * 2)); };

 /* ---------- Значки ---------- */
 const ring = (c, wet, deep, s) => { for (const [x, y, m] of [[0, 0, 6], [1, 0, 10], [2, 0, 12], [0, 1, 5], [2, 1, 5], [0, 2, 3], [1, 2, 10], [2, 2, 9]]) { put(c, chanS(m, wet, deep, false, m === 6 ? 4 : m === 12 ? 8 : m === 3 ? 2 : m === 9 ? 1 : 0), x * 32, y * 32); } };
 const ICON = {
  flower: c => { c.translate(6.2, 13.4); c.scale(.61, .61); xGlow(c, 16, -8, 21, '255,214,110'); put(c, bell(true), 0, 0); },
  moss: c => { c.translate(0, 1.5); put(c, mossS('own', false), 0, 0); },
  door: c => put(c, doorS(DOORN, false, 0), 0, 0),
  gate: c => { c.beginPath(); c.roundRect(0, 0, 32, 32, 6); c.clip(); c.fillStyle = '#4d9fb4'; c.fillRect(0, 0, 32, 32); c.fillStyle = '#7cc3c4'; c.fillRect(0, 26, 32, 6); c.translate(3.5, 7); c.scale(.78, .78); put(c, gateS(GATEN, false, false, false), 0, 0); },
  snare: c => { c.translate(2.5, 5); c.scale(.85, .85); put(c, snareS(false), 0, 0); },
  thorn: c => { c.translate(1, 4.5); c.scale(.92, .88); put(c, thornS(THN), 0, 0); },
  wheel: c => { c.beginPath(); c.roundRect(0, 0, 32, 32, 6); c.clip(); c.fillStyle = '#4d9fb4'; c.fillRect(0, 0, 32, 32); c.translate(2, 1.5); c.scale(.88, .9); wheel(c, 0, 0, { spin: .25 }); },
  stream: c => { c.scale(.5, .5); for (const [x, y, m, k] of [[0, 0, 5, 0], [0, 1, 3, 2], [1, 1, 12, 8]]) put(c, chanS(m, true, false, false, k), x * 32, y * 32); pth(c, 'M16 6V24M20 30V42M36 48H44M48 52V58', 0, '#eafcff', 3); leaf(c, 46, 14, -.6, 2.2); leaf(c, 38, 22, .6, 1.5, 1); },
  moat: c => { c.scale(1 / 3, 1 / 3); el(c, 48, 48, 20, 20, '#92b45a'); ring(c, true, true); trunk(c, 48, 58, 9, 18, D2, D1); crown(c, 48, 32, 17, PAL.oak[1], 5); },
  vine: c => coil(c, 15, 19, 1.12),
  frame: c => { const p = frame(), z = .45; c.drawImage(p, 0, 1.6, p.w * z, p.h * z); }
 };
 const icon = k => ICON[k] ? S('ic' + k, 32, 32, 0, 0, ICON[k]) : null;

 return { flower, moss, door, gate, snare, thorn, wheel, channel, bed, link, item, icon, frame };
})();
