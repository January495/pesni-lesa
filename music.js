/* Песни леса: музыка. Только слушает игру и ничего в ней не меняет.
   Новая тема: файл music/<имя>.mp3 и строка в TR (длина петли в секундах), затем имя в CALM или в want(). */
const MUSIC = (() => {
  const TR = {
    grove: 128, spring: 109.56521541950113, summer: 116.36362811791383, autumn: 130.90909297052156, winter: 120,
    night: 128.57142857142858, lullaby: 108, work: 128, roots: 137.14285714285714,
    alarm: 101.81818594104308, raid: 101.81818594104308, ritual: 147.69231292517006,
    theme: 137.14285714285714, goldwood: 144, mirror: 142.22222222222223, lament: 144, treesong1: 120, treesong2: 120, treesong3: 120,
    farewell: 142.22222222222223, heartsong: 145.45453514739228, feast: 101.05263038548753
  };
  // спокойные темы по кругу: четыре времени года и ночь
  const CALM = ['spring', 'summer', 'autumn', 'winter'].map(s => [s, 'goldwood', s, 'work', s, 'grove', s, 'mirror']), DARK = ['night', 'lullaby', 'night', 'mirror'];
  const LEAD = .25, KEEP = 3, GAP = [120, 240]; // полсекунды запаса по краям файла; расшифрованная тема весит около 45 МБ, больше трёх не держим
  /* песнь деревьям: [с скольких певцов, тема]. Длина петель у них одна */
  const SONG = [[5, 'treesong3'], [2, 'treesong2'], [1, 'treesong1']], HOLD = 5, FIRST = 'theme'; // FIRST: заставка и начало новой партии
  const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  let on = get('elfworld-music', '1') !== '0', vol = Math.max(.1, Math.min(1, +get('elfworld-musvol', .7) || .7));
  let ac = null, bus = null, cur = null, wait = 3, turn = 0, busy = '', mem = null, lost = 0, headId = 0, peace = 0, fightT = 0, rootsT = 0, heartT = 0, rootsAt = 0, sang = -99, songEnd = 0, songOff = 0, lowT = 0, upT = 0, askK = '', seenV = null, seenA = null, seenR = null;
  const buf = new Map(), bad = {}, queue = [];

  /* ---------- Загрузка по надобности ---------- */
  const spare = k => { for (const q of buf.keys()) { if (buf.size <= KEEP) return; if (q !== k && !(cur && cur.k === q)) buf.delete(q); } };
  const have = k => { const b = buf.get(k); if (b) { buf.delete(k); buf.set(k, b); } return b; };
  async function fetchT(k) { // no-cache: браузер сверяет файл с сайтом, старая запись из кэша не заиграет
    if (busy || bad[k] > performance.now()) return; busy = k; const c = ac;
    try { const r = await fetch(`music/${k}.mp3`, { cache: 'no-cache' }); if (!r.ok) throw r.status; const b = await c.decodeAudioData(await r.arrayBuffer()); buf.set(k, b); spare(k); } catch (e) { if (c === ac) bad[k] = performance.now() + 60000; }
    busy = '';
  }

  /* ---------- Голоса ---------- */
  const where = v => ((ac.currentTime - v.t0) % TR[v.k] + TR[v.k]) % TR[v.k];
  function drop(f) { if (!cur) return; const v = cur, t = ac.currentTime; cur = null; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, f / 4); v.src.stop(t + f * 1.5); v.src.onended = () => v.g.disconnect(); }
  /* once: одна петля и затихнуть; pos: место в петле, с которого начать */
  function play(k, f, once, pos = 0, same) {
    const b = have(k); if (!b) { askK = k; return false; }
    drop(f); const t = ac.currentTime + .03; if (same) pos = (pos + .03) % TR[k]; // в такт прежней записи, без эха
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.loop = true; src.loopStart = LEAD; src.loopEnd = LEAD + TR[k];
    g.gain.value = 0; g.gain.setTargetAtTime(1, t, f / 4); src.connect(g).connect(bus); src.start(t, LEAD + pos); cur = { k, src, g, t0: t - pos, end: once ? t - pos + TR[k] : 0 }; return true;
  }
  const level = () => { if (bus) bus.gain.setTargetAtTime(on ? vol * vol : 0, ac.currentTime, .15); };
  /* звук пересоздан (Android глушит его после звонка): продолжить с того же места */
  function attach(a) { const v = cur && { k: cur.k, once: !!cur.end, pos: where(cur) }; ac = a; cur = null; bus = ac.createGain(); bus.gain.value = on ? vol * vol : 0; bus.connect(ac.destination); if (v) play(v.k, 1, v.once, v.pos); }

  /* ---------- Что сейчас в роще ---------- */
  const foes = () => G.foes.filter(f => !f.flee), fight = l => l.some(f => G.elves.some(e => !e.down && Math.abs(e.x - f.x) < 7 && Math.abs(e.y - f.y) < 7));
  const singers = () => G.elves.filter(e => e.singing && e.job && e.job.k === 'sing' && e.job.id >= 0).length;
  const add = (k, u) => { if (!queue.some(q => q.k === k)) queue.push({ k, u }); };
  function watch(dt, roots) {
    if (mem !== G) { mem = G; lost = G.lost.length; queue.length = 0; } // другая партия
    if (G.lost.length > lost) { const n = G.lost.length - lost, was = queue.some(q => q.k === 'farewell') || cur && cur.k === 'farewell', chief = headId && !G.elves.some(e => e.id === headId); queue.length = 0; add(n > 1 || was || chief || cur && cur.k === 'lament' ? 'lament' : 'farewell', 180); } lost = G.lost.length; headId = G.head ? G.head.id : 0;
    const v = G.bty && G.bty.eve; if (v && v.k === 'feast' && v.on && seenV !== v) { seenV = v; add('feast', 20); } const ar = MODS.arena && MODS.arena.on(); if (ar && ar.st === 'fight' && seenA !== ar) { seenA = ar; add('feast', 20); }
    const r = G.rit; if (r && RITUAL[r.k].vic && seenR !== r) { seenR = r; add('ritual', 20); }
    heartT -= dt; if (heartT <= 0 && v && v.k === 'song' && v.on) { heartT = 600; add('heartsong', 20); } // вечер песни у Сердца
    rootsT = roots ? rootsT + dt : 0;
    for (const q of queue) q.u -= dt; for (let i = queue.length; i--;) if (queue[i].u <= 0) queue.splice(i, 1);
  }

  function tick(a, dt, started, roots) {
    if (!a || a.state !== 'running') return; if (a !== ac) attach(a);
    if (askK && !busy) { const k = askK; askK = ''; if (!buf.has(k)) fetchT(k); }
    if (started) watch(dt, roots); if (!on) { if (cur) drop(.6); return; }
    if (!started) { if (!cur || cur.k !== FIRST || cur.end) play(FIRST, 3); return; }
    if (cur && !cur.end && cur.k === FIRST) { if (G.t < DAY * .5) cur.end = cur.t0 + TR[FIRST] * Math.ceil((ac.currentTime - cur.t0 + 40) / TR[FIRST]); else { drop(6); wait = 12; } } // новая роща дослушивает главную тему
    const l = foes(); if (l.length) {
      peace = 0; fightT = fight(l) ? 8 : fightT - dt; const k = fightT > 0 ? 'raid' : 'alarm', war = cur && TR[cur.k] === TR.raid;
      if (!cur || cur.k !== k) { if (!play(k, 2, 0, war ? where(cur) : 0, war) && !war && buf.has('alarm')) play('alarm', 2); } else if (!buf.has('raid')) askK = 'raid'; return;
    }
    if (cur && (cur.k === 'raid' || cur.k === 'alarm')) { if ((peace += dt) > 4) { drop(5); fightT = 0; wait = 15; } return; }
    // событие перебивает спокойную тему; плач по многим сменяет плач по одному
    const q = queue[0]; if (q && (!cur || cur.k !== q.k) && !(cur && cur.ev && q.k !== 'lament')) { if (play(q.k, 4, 1)) { cur.ev = 1; queue.splice(queue.indexOf(q), 1); } else if (bad[q.k] > performance.now()) queue.splice(queue.indexOf(q), 1); return; }
    // песнь деревьям: сила по числу певцов, короткая пауза не обрывает, после двух кругов подряд хор отдыхает
    const now = ac.currentTime, tree = cur && cur.k.startsWith('treesong');
    if (!(cur && cur.ev)) {
      // все хоры рощи вместе это одна запись. Силу меняем не чаще раза в 4 секунды, слабеет хор только после 4 секунд: иначе наплывы копятся
      const n = singers(); if (n) sang = now; let k = n ? SONG.find(q => n >= q[0])[1] : tree ? cur.k : '';
      if (!tree || k >= cur.k) lowT = now; if (tree && k !== cur.k && (now - upT < 4 || k < cur.k && now - lowT < 4)) k = cur.k;
      if (tree && (now - sang > HOLD || now > songEnd)) { if (now > songEnd) songOff = now + GAP[0]; drop(3.5); wait = Math.max(wait, 20); return; }
      if (k && now > songOff && (!cur || cur.k !== k)) { if (play(k, 2, 0, tree ? where(cur) : 0, tree)) { upT = now; if (!tree) songEnd = now + TR[k] * 2; } return; }
      if (tree) return;
    }
    if (rootsT > 5 && !(cur && (cur.k === 'roots' || cur.ev)) && !(rootsAt > ac.currentTime)) { if (play('roots', 4, 1)) rootsAt = ac.currentTime + 420; return; }
    if (cur) { if (cur.end && ac.currentTime > cur.end - 4) { drop(6); wait = GAP[0] + Math.random() * (GAP[1] - GAP[0]); } return; }
    if ((wait -= dt) > 0) return; const c = night() ? DARK : CALM[season()], k = c[turn % c.length]; if (play(k, 5, 1)) turn++; else if (bad[k] > performance.now()) { turn++; wait = 20; }
  }
  return {
    tick, TR, get on() { return on; }, get vol() { return vol; },
    /* звучит ли тема: тогда случайные ноты хора молчат, чтобы не спорить с ней */
    get plays() { return !!(on && cur && ac && ac.state === 'running'); },
    flip() { on = !on; put('elfworld-music', on ? '1' : '0'); if (on) wait = Math.min(wait, 1); else buf.clear(); if (ac) level(); },
    turn(d) { vol = Math.max(.1, Math.min(1, Math.round((vol + d) * 10) / 10)); put('elfworld-musvol', vol); if (ac) level(); },
    get bus() { return bus; }, get state() { return { k: cur && cur.k, pos: cur ? where(cur) : 0, wait, buf: [...buf.keys()], queue: queue.map(q => q.k), busy, t: ac && ac.currentTime }; }, skip(s) { wait = s; }
  };
})();
