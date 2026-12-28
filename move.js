/* Перенос партии между адресами игры. Сохранения живут в браузере и привязаны к адресу сайта,
   поэтому партию забирают кодом (или файлом) на одном адресе и вставляют на другом.
   Код: «PL1.» + base64 от gzip от {save, saga}. Подключать до ui.js: menu() рисует MOVE.btn, нажатие зовёт MOVE.open(окна и действия экрана). */
const MOVE = (() => {
  const $ = i => document.getElementById(i);
  const TAG = 'PL1.', KEYS = { save: 'elfworld-2', saga: 'elfworld-saga' };
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const pipe = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
  const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function code() {
    const o = {}; for (const k in KEYS) { const v = get(KEYS[k]); if (v) o[k] = v; }
    return o.save ? TAG + b64(await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('gzip'))) : '';
  }
  /* возвращает {o, g}: что записать и разобранную партию; иначе бросает ошибку с понятным текстом */
  async function read(t) {
    t = String(t).replace(/\s+/g, '');
    if (!t) throw Error('Сначала вставьте код.');
    if (!t.startsWith(TAG)) throw Error(`Это не код партии. Он начинается с «${TAG}».`);
    let o, g; try { o = JSON.parse(new TextDecoder().decode(await pipe(un64(t.slice(TAG.length)), new DecompressionStream('gzip')))); g = JSON.parse(o.save); } catch (e) { throw Error('Код скопирован не целиком. Скопируйте его ещё раз.'); }
    if (g.v > 6) throw Error('Партия из более новой версии игры. Обновите страницу.');
    if (!(g.v >= 2) || !Array.isArray(g.elves) || !(g.elves.length + (g.gone || []).length)) throw Error('В коде нет партии.');
    return { o, g };
  }
  function put(o) {
    const was = get(KEYS.save);
    try { localStorage.setItem(KEYS.save, o.save); } catch (e) { try { if (was) localStorage.setItem(KEYS.save, was); } catch (q) { } throw Error('В браузере не хватило места для партии.'); }
    if (o.saga) try { localStorage.setItem(KEYS.saga, o.saga); } catch (e) { }
  }
  const say = g => { const d = dateOf(g.t); return `год ${d.y}, месяц ${d.m}, эльфов ${g.elves.length}`; };
  function open({ saved, sure, toast, done }) {
    const framed = window.self !== window.top; // внутри чужой страницы (claude.ai) скачивание запрещено: там только код
    const has = !!saved(), box = 'width:100%;box-sizing:border-box;height:84px;border-radius:12px;border:2px solid #dcc3cf;background:#fff8f4;color:#3a2140;padding:8px;font:14px/1.3 monospace;resize:none;user-select:text;-webkit-user-select:text';
    $('mb').innerHTML = `<h2>Перенести партию</h2><p>Партия хранится в этом браузере и только для этого адреса. Код переносит её на другой адрес или устройство.</p>${has ? `<h3 style="margin-top:10px">Забрать отсюда</h3><textarea id="mvo" readonly aria-label="Код партии" style="${box}">Готовлю код…</textarea><button class="go" data-v="copy">Скопировать код</button>${framed ? '' : '<button data-v="file">Сохранить файлом</button>'}` : ''}<h3 style="margin-top:10px">Вставить сюда</h3><textarea id="mvi" aria-label="Вставьте код партии" placeholder="Вставьте код партии" style="${box}"></textarea><button ${has ? '' : 'class="go"'} data-v="in">Открыть партию из кода</button><button data-v="pick">Открыть из файла</button><input id="mvf" type="file" accept=".txt,text/plain" hidden><p id="mvs" role="status" style="font-weight:700"></p><button data-v="no">Закрыть</button>`;
    $('modal').hidden = false; $('mb').scrollTop = 0;
    const st = t => { const e = $('mvs'); if (e) { e.textContent = t; e.scrollIntoView({ block: 'nearest' }); } };
    if (has) code().then(c => { const e = $('mvo'); if (e) e.value = c; }).catch(() => st('Этот браузер не умеет собирать код. Обновите браузер.'));
    const take = async t => {
      let r; try { r = await read(t); } catch (e) { return st(e.message); }
      const go = () => { try { put(r.o); } catch (e) { toast(e.message, 'bad'); return; } $('modal').hidden = true; done(); toast(`Партия перенесена: ${say(r.g)}.`, 'good'); };
      const s = saved(); if (s) sure('Заменить партию', `Здесь уже есть партия: ${say(s)}. Она исчезнет, вместо неё откроется: ${say(r.g)}.`, 'Заменить', go); else go();
    };
    $('mvf').onchange = async e => { const f = e.target.files[0]; if (f) take(await f.text()); e.target.value = ''; };
    $('mb').onclick = async ev => {
      const b = ev.target.closest('button'), v = b && b.dataset.v; if (!v) return;
      if (v === 'no') { $('modal').hidden = true; return; }
      if (v === 'in') return take($('mvi').value);
      if (v === 'pick') return $('mvf').click();
      const c = $('mvo').value; if (!c.startsWith(TAG)) return st('Код ещё готовится.');
      if (v === 'copy') { let ok = false; try { await navigator.clipboard.writeText(c); ok = true; } catch (e) { $('mvo').select(); try { ok = document.execCommand('copy'); } catch (q) { } } return st(ok ? 'Код скопирован. Откройте игру на новом адресе и вставьте его там.' : 'Скопировать не вышло. Выделите код и скопируйте вручную.'); }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c], { type: 'text/plain' })); a.download = 'pesni-lesa.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); st('Файл pesni-lesa.txt сохранён в загрузки.');
    };
  }
  return { open, code, read, btn: '<button data-mv="1">Перенести партию</button>' };
})();
