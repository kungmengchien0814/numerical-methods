/* 換頁、課程頁、題目、進度與複習 */
(function () {
  'use strict';
  const { el, math } = window.UI, L = window.LESSONS, RES = window.RES, UI = window.UI;
  const $ = s => document.querySelector(s), app = $('#app');
  const UNITS = {
    both: { t: '共通' }, fdm: { t: '有限差分法', d: '從微分的定義出發，算格點上的值。' },
    fvm: { t: '有限體積法', d: '每一格記帳，流進等於流出。' }, fem: { t: '有限元素法', d: '用小三角形拼出形狀和答案。' }
  };
  const no = l => L.indexOf(l) + 1, byId = id => L.find(l => l.id === id);
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  // ---------- 進度（只存在這個瀏覽器） ----------
  const KEY = 'numerical-methods-v1', GAP = [0, 1, 2, 4, 7, 15, 30];
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  let db = { v: 1, q: {}, c: {}, last: null }, canSave = true;
  const clean = o => {
    const r = { v: 1, q: {}, c: {}, last: byId(o && o.last) ? o.last : null };
    for (const l of L) {
      l.quiz.forEach((_, i) => { const k = l.id + '-q' + i, v = o && o.q && o.q[k]; if (v && Number.isFinite(v.d)) r.q[k] = { b: Math.max(0, Math.min(GAP.length - 1, v.b | 0)), d: Math.floor(v.d), ok: !!v.ok }; });
      l.calc.forEach((_, i) => { const k = l.id + '-c' + i, v = o && o.c && o.c[k]; if (v > 0) r.c[k] = Math.floor(v); });
    }
    return r;
  };
  try { const s = localStorage.getItem(KEY); if (s) db = clean(JSON.parse(s)); } catch (e) { canSave = false; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); canSave = true; } catch (e) { canSave = false; } };
  function mark(id, right) {
    const o = db.q[id] || { b: 0, d: 0, ok: false };
    if (right) { if (o.d <= today()) o.b = Math.min(GAP.length - 1, o.b + 1); o.ok = true; } else o.b = 0;
    o.d = today() + GAP[o.b]; db.q[id] = o; save();
  }
  const parts = l => ({ q: l.quiz.filter((_, i) => (db.q[l.id + '-q' + i] || {}).ok).length, c: l.calc.filter((_, i) => db.c[l.id + '-c' + i]).length });
  const isDone = l => { const p = parts(l); return p.q === l.quiz.length && p.c === l.calc.length; };
  const nextLesson = () => L.find(l => !isDone(l)) || null;
  // 「繼續」先回上次看的課；那一課做完了，就接後面第一個還沒做完的
  const resume = () => { const l = byId(db.last); return (l && L.slice(no(l) - 1).find(x => !isDone(x))) || nextLesson(); };
  const due = () => Object.keys(db.q).filter(k => db.q[k].d <= today());
  const quizOf = k => { const [id, q] = k.split('-q'); return { l: byId(id), i: +q, q: byId(id).quiz[+q] }; };

  // ---------- 題目 ----------
  function parseNum(s) {
    s = s.trim().replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/．/g, '.').replace(/[－−–]/g, '-').replace(/[＋]/g, '+').replace(/[,，\s%％]/g, '').replace(/[×xX*]10\^?\(?(-?\d+)\)?/, 'e$1');
    const m = /^(-?[\d.]+)[/／]([\d.]+)$/.exec(s);
    if (m) return +m[1] / +m[2];
    return s === '' ? NaN : Number(s);
  }
  const near = (v, c) => Math.abs(v - c.ans) <= Math.max(c.abs || 0, (c.rel || 0) * Math.abs(c.ans)) + 1e-12;

  function calcCard(l, i, o) {
    o = o || {};
    const box = el('div', { class: 'q calc' }), id = l.id + '-c' + i;
    function deal() {
      const c = l.calc[i]();
      let shown = false;
      const inp = el('input', { type: 'text', inputmode: 'text', autocomplete: 'off', 'aria-label': '你的答案' }), fb = el('div', { class: 'fb', 'aria-live': 'polite' });
      const go = el('button', { type: 'submit', class: 'btn' }, '對答案'), look = el('button', { type: 'button', class: 'btn quiet', onclick: () => { shown = true; reveal('<b>解法</b>　' + math(c.sol) + '<br>看過解法這題不算，換一組數字再試。'); } }, '看解法');
      const again = el('button', { type: 'button', class: 'btn quiet', onclick: () => { deal(); box.querySelector('input').focus({ preventScroll: true }); } }, '換一組數字');
      function reveal(html) { fb.innerHTML = html; go.disabled = look.disabled = inp.disabled = true; row.append(again); UI.fit(box.parentNode); }
      const row = el('div', { class: 'num-in' }, inp, c.unit ? el('span', {}, c.unit) : null, go, look);
      const form = el('form', { onsubmit: e => {
        e.preventDefault(); if (shown) return;
        const v = parseNum(inp.value);
        if (!Number.isFinite(v)) { fb.textContent = '請填一個數字，例如 0.125、1/8 或 1.25e-1。'; return; }
        if (near(v, c)) { shown = true; db.c[id] = (db.c[id] || 0) + 1; save(); reveal('<b class="ok">對了。</b>　' + math(c.sol)); if (o.change) o.change(); }
        else {
          const k = v / c.ans;
          const hint = v === -c.ans || near(-v, c) ? '數字對，正負號反了。' : Math.abs(k) > 0 && [10, 100, 1000, 1e4, 1e6].some(p => Math.abs(k / p - 1) < .02 || Math.abs(k * p - 1) < .02) ? '只差 10 的次方，檢查單位換算或小數點。' : Math.abs(k - 2) < .02 || Math.abs(k - .5) < .01 ? '剛好差兩倍，檢查有沒有漏掉一個 2。' : Math.abs(k - 1) < .06 ? '很接近，多留幾位小數再算一次。' : '再檢查一次算式，或看解法。';
          fb.innerHTML = '<b class="no">還不對。</b>　' + hint;
        }
      } }, row);
      box.replaceChildren(el('p', { html: (o.tag ? `<span class="small">第 ${no(l)} 課　</span>` : '') + math(c.q) }), form, fb);
      if (box.isConnected) UI.fit(box.parentNode);
    }
    deal();
    return box;
  }

  function quizCard(l, i, o) {
    o = o || {};
    const q = l.quiz[i], id = l.id + '-q' + i, box = el('div', { class: 'q quiz' });
    function deal() {
      const fb = el('div', { class: 'fb', 'aria-live': 'polite' }), list = shuffle(q.a.map((t, k) => [t, k === 0]));
      const bs = list.map(([t, right]) => el('button', { type: 'button', class: 'opt' }, t));
      bs.forEach((b, k) => b.addEventListener('click', () => {
        const right = list[k][1];
        bs.forEach((x, j) => { x.disabled = true; if (list[j][1]) x.classList.add('right'); });
        if (!right) b.classList.add('wrong');
        mark(id, right);
        fb.replaceChildren(el('span', { html: (right ? '<b class="ok">對了。</b>　' : '<b class="no">不對，綠框的才是。</b>　') + q.why }));
        const btns = el('div', { class: 'btns', style: 'margin-top:12px' });
        if (!right && !o.next) btns.append(el('button', { type: 'button', class: 'btn quiet', onclick: deal }, '再答一次'));
        if (o.next) btns.append(el('button', { type: 'button', class: 'btn', onclick: o.next }, o.nextText || '下一題'));
        if (o.next) btns.append(el('a', { class: 'btn quiet', href: '#/l/' + l.id }, `回到第 ${no(l)} 課`));
        if (btns.childNodes.length) fb.append(btns);
        if (o.change) o.change();
      }));
      box.replaceChildren(el('p', { html: math(q.q) }), el('div', { class: 'opts' }, bs), fb);
    }
    deal();
    return box;
  }

  // ---------- 首頁 ----------
  // 每一課的標記照著那個方法放未知數的方式畫：差分是線上的點，體積是相連的格子，元素是三角形帶
  function marker(unit, n, i, len, done, cur) {
    const fill = done ? 'var(--m)' : cur ? 'var(--ms)' : 'var(--sheet)', ink = done ? 'var(--sheet)' : 'var(--ink)', sw = cur ? 3 : 1.8;
    const last = i === len - 1;
    let g = '';
    if (unit === 'fdm') g = `<line x1="23" x2="23" y1="${i ? '0' : '50%'}" y2="${last ? '50%' : '100%'}" stroke="var(--m)" stroke-width="1.8"/><line x1="2" x2="44" y1="50%" y2="50%" stroke="var(--m)" stroke-width="1.8"/><circle cx="23" cy="50%" r="14" fill="${fill}" stroke="var(--m)" stroke-width="${sw}"/><text x="23" y="50%" dy=".36em" text-anchor="middle" fill="${ink}">${n}</text>`;
    if (unit === 'fvm') g = `<rect x="3" y="1" width="40" height="100%" fill="${fill}" stroke="var(--m)" stroke-width="${sw}"/><text x="23" y="50%" dy=".36em" text-anchor="middle" fill="${ink}">${n}</text>`;
    if (unit === 'fem') g = `<svg x="0" y="0" width="46" height="100%" viewBox="0 0 46 100" preserveAspectRatio="none" overflow="visible">${last ? '' : '<path d="M43 50L3 100L43 150Z" fill="none" stroke="var(--m)" stroke-width="1.2" vector-effect="non-scaling-stroke" opacity=".55"/>'}<path d="M3 0L43 50L3 100Z" fill="${fill}" stroke="var(--m)" stroke-width="${sw}" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><text x="16" y="50%" dy=".36em" text-anchor="middle" fill="${ink}">${n}</text>`;
    return `<svg aria-hidden="true" class="mk">${g}</svg>`;
  }
  function home() {
    const nx = resume(), done = L.filter(isDone).length, d = due().length, started = done > 0 || db.last || Object.keys(db.q).length || Object.keys(db.c).length;
    const trio = el('div', { class: 'trio' }), cur = nx && nx.id;
    const cta = el('div', { class: 'cta' }, nx ? el('a', { class: 'btn', href: '#/l/' + nx.id }, started ? `繼續第 ${no(nx)} 課` : '從第 1 課開始') : el('a', { class: 'btn', href: '#/practice' }, '15 課都完成了，去練習'), d ? el('a', { class: 'btn quiet', href: '#/practice' }, `今天要複習 ${d} 題`) : el('a', { class: 'btn quiet', href: '#/resources' }, '看教材清單'));
    const row = l => el('a', { href: '#/l/' + l.id, class: 'both' + (isDone(l) ? ' done' : '') }, el('span', { class: 't' }, `${no(l)}　${l.short}`), el('span', { class: 's' }, isDone(l) ? '已完成' : l.sub));
    const both = L.filter(l => l.unit === 'both');
    const col = u => { const ls = L.filter(l => l.unit === u); return el('section', { class: 'unit ' + u }, el('h3', {}, UNITS[u].t), el('p', { class: 'small' }, UNITS[u].d), el('ol', {}, ls.map((l, i) => el('li', {}, el('a', { href: '#/l/' + l.id, html: marker(u, no(l), i, ls.length, isDone(l), l.id === cur) + `<span><span class="t">${l.short}</span><span class="s">${isDone(l) ? '已完成' : l.sub}</span></span>` }))))); };
    const who = el('dl', { class: 'who' },
      el('dt', {}, '適合誰'), el('dd', {}, '正在修數值方法、計算流體力學（CFD）或有限元素的人，還有用模擬軟體、想知道它在算什麼的人。這裡只教怎麼解微分方程，沒有求根和內插。'),
      el('dt', {}, '要先會什麼'), el('dd', {}, '大一微積分和矩陣乘法。學過流體力學更好，沒學過也能看懂大部分。不用會寫程式。'));
    app.replaceChildren(el('div', { class: 'wrap' },
      el('section', { class: 'hero' },
        el('div', { class: 'intro' }, el('h1', { class: 'big' }, el('span', {}, '同一個方形，'), el('span', {}, '三種切法')), el('p', { class: 'lead' }, '這是數值方法的互動教材，教你用電腦解微分方程。最常用的三種方法是有限差分、有限體積、有限元素，差在怎麼切、怎麼算。15 課從手算開始，每一步都能動手試。'), cta),
        trio, who),
      el('section', { class: 'map' },
        el('div', { class: 'map-head' }, el('h2', {}, '15 課'), el('p', { class: 'small', style: 'margin:0' }, started ? `完成 ${done} 課。手算和觀念題都答對，才算完成。` : '照順序學：先共通概念，再差分、體積、元素，最後放在一起比。')),
        el('div', { class: 'row-unit' }, both.slice(0, 1).map(row)),
        el('div', { class: 'cols' }, ['fdm', 'fvm', 'fem'].map(col)),
        el('div', { class: 'unit-line' }, el('h3', {}, '放在一起'), el('div', { class: 'row-unit' }, both.slice(1).map(row))))));
    const lab = window.Labs.trio(trio, { animate: true });
    trio.append(el('p', { class: 'small', style: 'margin:10px 0 0' }, '水在方形管裡流，算出來的 f·Re（摩擦係數 × 雷諾數）。理論值是 56.91，格子越細越靠近。'));
    return lab;
  }

  // ---------- 課程頁 ----------
  // 「試試看」的按鈕：照標籤找到實驗裡的拉桿、選項、欄位或按鈕，替讀者操作一次
  function setup(lab, steps) {
    for (const s of steps) {
      const [name, v] = [].concat(s), c = v === undefined ? [...lab.querySelectorAll('button')].find(b => b.textContent === name) : [...lab.querySelectorAll('[aria-label]')].find(e => e.getAttribute('aria-label') === name);
      if (v === undefined) c.click();
      else if (c.tagName === 'INPUT') { c.value = v; c.dispatchEvent(new Event('input')); }
      else { const i = [...c.querySelectorAll('input')].find(x => x.value === String(v)); i.checked = true; i.dispatchEvent(new Event('change')); }
    }
    lab.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function lesson(l) {
    const n = no(l), sec = [], main = el('div', { class: 'lesson-main' });
    const part = (id, t, ...kids) => { sec.push([id, t]); const s = el('section', { class: 'part', id: 's-' + id }, el('h2', {}, t), ...kids); main.append(s); return s; };
    db.last = l.id; save();
    main.append(el('p', { class: 'where' }, `第 ${n} 課，${UNITS[l.unit].t}`), el('h1', { tabindex: '-1' }, l.title), el('p', { class: 'lead' }, l.lead));
    part('idea', '觀念', el('div', { class: 'prose', html: math(l.body) }));
    let lab = null, host = null;
    if (l.lab) {
      host = el('div', { class: 'lab' });
      const go = o => el('div', { class: 'btns' }, Object.entries(o).map(([t, steps]) => el('button', { type: 'button', class: 'btn quiet', onclick: () => setup(host, steps) }, t)));
      const s = part('lab', l.labTitle, el('h3', {}, '試試看'), el('ol', { class: 'try' }, l.tries.map(([q, a, set]) => el('li', {}, q, set ? go(set) : null, el('details', { class: 'ans' }, el('summary', {}, '看說明'), el('p', {}, a))))), host);
      s.style.maxWidth = 'none';
    }
    const fin = el('div', { class: 'finish-slot' });
    const upd = () => {
      const p = parts(l), ok = isDone(l), nx = L[n];
      fin.replaceChildren(ok ? el('div', { class: 'finish' }, el('p', {}, el('b', {}, `第 ${n} 課完成了。`), '觀念題會排進複習，隔幾天再問你一次。'), el('div', { class: 'btns' }, nx ? el('a', { class: 'btn', href: '#/l/' + nx.id }, `到第 ${n + 1} 課`) : el('a', { class: 'btn', href: '#/practice' }, '去練習頁'))) : el('p', { class: 'small' }, `這一課還差：手算 ${l.calc.length - p.c} 題、觀念題 ${l.quiz.length - p.q} 題。`));
    };
    if (l.ex) part('ex', '例題', el('p', { class: 'small' }, '先看一題怎麼算，再換你算下面的。'), el('div', { class: 'prose steps', html: math(`<div class="note">${l.ex.q[0] === '<' ? l.ex.q : `<p>${l.ex.q}</p>`}</div>` + l.ex.steps.map(([t, s], i) => `<h3><b>${i + 1}</b>${t}</h3>${s}`).join('')) }));
    part('calc', '手算', el('p', { class: 'small' }, '拿紙筆算。每次的數字都不一樣，可以一直換。'), l.calc.map((_, i) => calcCard(l, i, { change: upd })));
    part('quiz', '觀念題', l.quiz.map((_, i) => quizCard(l, i, { change: upd })), fin);
    if (l.py) {
      const code = window.PY[l.py], bt = el('button', { type: 'button', class: 'btn quiet', onclick: async () => { try { await navigator.clipboard.writeText(code); bt.textContent = '已複製'; } catch (e) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); bt.textContent = '已選取，按 Ctrl+C 複製'; } setTimeout(() => { bt.textContent = '複製程式'; }, 2500); } }, '複製程式');
      const pre = el('pre', { class: 'code', tabindex: '0' }, code);
      part('code', '自己跑一次', el('p', {}, '同樣的計算，用 Python 寫只要幾十行，只需要 numpy。改改看數字，結果應該和上面的實驗一致。'), el('details', { class: 'more' }, el('summary', {}, `看 ${l.py}.py`), pre), el('div', { class: 'btns', style: 'margin-top:12px' }, bt, el('a', { class: 'btn quiet', href: `python/${l.py}.py`, download: '' }, '下載檔案')));
    }
    part('say', '說給別人聽', el('p', {}, '不看上面的內容，用一分鐘回答這個問題。講得出來才是真的懂。'), el('div', { class: 'note ' + l.unit }, el('p', {}, el('b', {}, l.say.q))), el('details', { class: 'more' }, el('summary', {}, '講完了，對一下重點'), el('ul', {}, l.say.pts.map(p => el('li', {}, p)))));
    part('more', '延伸', el('ul', { class: 'prose-ul' }, l.read.map(([k, t]) => { const r = RES[k]; return el('li', {}, r.url ? el('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.t) : el('span', {}, `《${r.t}》`), `：${t}`); })), el('h3', {}, '這一課的名詞'), el('dl', { class: 'terms' }, l.terms.map(termRow)));
    main.append(el('nav', { class: 'pager', 'aria-label': '上一課與下一課' }, n > 1 ? el('a', { href: '#/l/' + L[n - 2].id }, `上一課：${L[n - 2].short}`) : el('a', { href: '#/' }, '回課程地圖'), L[n] ? el('a', { href: '#/l/' + L[n].id }, `下一課：${L[n].short}`) : el('a', { href: '#/' }, '回課程地圖')));
    const side = el('nav', { class: 'side', 'aria-label': '這一課的段落' }, el('ul', {}, sec.map(([id, t]) => el('li', {}, el('a', { href: `#/l/${l.id}/${id}`, onclick: () => document.getElementById('s-' + id).scrollIntoView() }, id === 'lab' ? '實驗' : t)))));
    app.replaceChildren(el('div', { class: 'wrap' }, el('article', { class: 'lesson ' + l.unit }, side, main)));
    upd(); UI.fit(app);
    if (host) lab = window.Labs[l.lab](host);
    return lab;
  }
  const termRow = ([zh, en, d, l]) => el('div', {}, el('dt', {}, zh, el('span', { lang: 'en' }, en)), el('dd', {}, d, l ? el('span', {}, ' ', el('a', { class: 'small', href: '#/l/' + l.id }, `第 ${no(l)} 課`)) : null));

  // ---------- 練習 ----------
  function practice() {
    const nQ = L.reduce((s, l) => s + l.quiz.length, 0), nC = L.reduce((s, l) => s + l.calc.length, 0);
    const st = UI.reads([['d', '完成的課'], ['t', '今天要複習'], ['c', '手算答對']]), rev = el('div'), cal = el('div');
    const stat = () => st.set({ d: `${L.filter(isDone).length}／${L.length}`, t: due().length + ' 題', c: Object.values(db.c).reduce((a, b) => a + b, 0) + ' 次' });
    let queue = shuffle(due()), free = false;
    function next() {
      const k = queue.shift();
      if (k) { const { l, i } = quizOf(k); rev.replaceChildren(el('p', { class: 'small' }, `第 ${no(l)} 課。${free ? '隨機抽題' : `還有 ${queue.length + 1} 題`}`), quizCard(l, i, { next: () => { if (free && !queue.length) queue = [any()]; next(); }, nextText: queue.length || free ? '下一題' : '看結果', change: stat })); return; }
      const seen = Object.values(db.q), soon = seen.length ? Math.min(...seen.map(o => o.d)) - today() : 0;
      rev.replaceChildren(el('p', {}, !seen.length ? '還沒有要複習的題目。做完任何一課的觀念題，題目就會排進來。' : soon <= 0 ? `剛才答錯的 ${due().length} 題，可以馬上再問一次。` : `今天沒有要複習的題目，下一次在 ${soon} 天後。`), el('div', { class: 'btns' }, seen.length && soon <= 0 ? el('button', { type: 'button', class: 'btn', onclick: () => { queue = shuffle(due()); next(); } }, '再問一次') : !seen.length ? el('a', { class: 'btn', href: '#/l/' + (resume() || L[0]).id }, '去上課') : null, el('button', { type: 'button', class: 'btn quiet', onclick: () => { free = true; queue = [any()]; next(); } }, '隨機抽一題')));
    }
    const any = () => { const l = L[Math.floor(Math.random() * L.length)]; return l.id + '-q' + Math.floor(Math.random() * l.quiz.length); };
    let unit = 'all', lastC = '';
    function deal() {
      const pool = L.filter(l => unit === 'all' || l.unit === unit).flatMap(l => l.calc.map((_, i) => [l, i])), P = pool.length > 1 ? pool.filter(([l, i]) => l.id + i !== lastC) : pool, [l, i] = P[Math.floor(Math.random() * P.length)];
      lastC = l.id + i;
      cal.replaceChildren(calcCard(l, i, { tag: true, change: stat }), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn quiet', onclick: deal }, '換一種題目')));
      UI.fit(cal);
    }
    const msg = el('p', { class: 'small', 'aria-live': 'polite' }), file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      try {
        const o = JSON.parse(await f.text()); if (!o || o.v !== 1 || !o.q || !o.c) throw 0;
        const inc = clean(o);
        for (const k in inc.q) if (!db.q[k] || inc.q[k].d > db.q[k].d) db.q[k] = { ...inc.q[k], ok: inc.q[k].ok || !!(db.q[k] || {}).ok }; else db.q[k].ok = db.q[k].ok || inc.q[k].ok;
        for (const k in inc.c) db.c[k] = Math.max(db.c[k] || 0, inc.c[k]);
        if (!db.last) db.last = inc.last;
        save(); stat(); queue = shuffle(due()); free = false; next(); msg.textContent = '匯入完成，和這台原有的紀錄合併了。';
      } catch (x) { msg.textContent = '這個檔案不是從這裡匯出的紀錄，沒有匯入任何東西。'; }
    } });
    const exp = () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' })), download: `數值方法進度_${new Date().toLocaleDateString('sv')}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); msg.textContent = '已匯出。到另一台裝置打開這一頁，按「匯入」選這個檔案。'; };
    app.replaceChildren(el('div', { class: 'wrap' }, el('div', { class: 'sheet both' }, el('h1', { tabindex: '-1' }, '練習'),
      canSave ? null : el('p', { class: 'note' }, '這個瀏覽器不讓網站存資料，關掉之後進度會消失。請離開無痕模式再用。'), st,
      el('section', { class: 'part' }, el('h2', {}, '複習觀念題'), el('p', { class: 'small prose' }, `答對的題目隔 1、2、4、7、15、30 天再問，答錯就重來。觀念題一共 ${nQ} 題，選項每次打散；做久了會背起來，所以也要做下面的手算。`), rev),
      el('section', { class: 'part' }, el('h2', {}, '手算'), el('p', { class: 'small prose' }, `一共 ${nC} 種題型，數字每次重新產生，不會背到答案。`), el('div', { style: 'margin-bottom:16px' }, UI.seg('範圍', [['all', '全部'], ['fdm', '差分'], ['fvm', '體積'], ['fem', '元素'], ['both', '共通']], 'all', v => { unit = v; lastC = ''; deal(); })), cal),
      el('section', { class: 'part' }, el('h2', {}, '搬到另一台裝置'), el('p', { class: 'small prose' }, '進度只存在這個瀏覽器裡，不會上傳。換裝置或清除瀏覽資料之前，先匯出。'), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'btn quiet', onclick: exp }, '匯出紀錄'), el('button', { type: 'button', class: 'btn quiet', onclick: () => file.click() }, '匯入紀錄'), file), msg))));
    stat(); next(); deal();
  }

  // ---------- 教材 ----------
  function resources() {
    const G = [['fdm', '有限差分'], ['fvm', '有限體積'], ['fem', '有限元素'], ['both', '誤差與網格收斂']];
    const row = r => el('div', { class: 'res' }, el('div', {}, el('h3', {}, r.url ? el('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.t) : r.t), el('p', { class: 'small' }, `${r.by}。${r.lang}，${r.cost}。`)), el('div', {}, el('p', {}, r.d), el('p', { class: 'small' }, r.use)));
    app.replaceChildren(el('div', { class: 'wrap' }, el('div', { class: 'sheet' }, el('h1', { tabindex: '-1' }, '教材清單'),
      el('div', { class: 'prose' }, el('p', {}, '網路上的教材很多，這裡只挑和這 15 課對得起來的。連結在 2026 年 12 月檢查過；沒有連結的是教科書。'), el('p', {}, el('b', {}, '時間有限的話，先看三個：'), '中文講解看臺大的數值分析，寫程式跟著 CFD Python 走，有限元素看密西根大學的錄影。')),
      G.map(([u, t]) => el('section', { class: 'part ' + u }, el('h2', {}, t), Object.values(RES).filter(r => r.u[0] === u).map(row))))));
  }

  // ---------- 名詞 ----------
  function terms() {
    const all = L.flatMap(l => l.terms.map(t => [...t, l])), dl = el('dl', { class: 'terms' }), none = el('p', { hidden: true }, '找不到這個詞。換個說法，或用英文找找看。');
    const show = s => { s = s.trim().toLowerCase(); const r = all.filter(t => !s || (t[0] + t[1] + t[2]).toLowerCase().includes(s)); dl.replaceChildren(...r.map(termRow)); none.hidden = r.length > 0; };
    app.replaceChildren(el('div', { class: 'wrap' }, el('div', { class: 'sheet' }, el('h1', { tabindex: '-1' }, '名詞對照'), el('p', { class: 'prose' }, `讀英文教材和軟體選單時用，一共 ${all.length} 個。`), el('input', { class: 'in find', type: 'search', placeholder: '找中文或英文', 'aria-label': '找名詞', oninput: e => show(e.target.value) }), dl, none)));
    show('');
  }

  // ---------- 換頁 ----------
  let cur = null, at = '';
  // 段落捷徑標出現在讀到哪一段；窄螢幕那一排會自己捲到看得見的位置
  let tick = 0;
  function where() {
    tick = 0;
    const ul = app.querySelector('.side ul'); if (!ul) return;
    const A = [...ul.querySelectorAll('a')], line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 24, end = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const k = end ? A.length - 1 : [...app.querySelectorAll('section.part')].filter(s => s.getBoundingClientRect().top <= line).length - 1;
    if (A[k] && A[k].hasAttribute('aria-current')) return;
    A.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
    ul.scrollLeft = A[k] ? A[k].offsetLeft - (ul.clientWidth - A[k].offsetWidth) / 2 : 0;
  }
  addEventListener('scroll', () => { tick = tick || requestAnimationFrame(where); }, { passive: true });
  function route() {
    const p = location.hash.replace(/^#\/?/, '').split('/'), key = p[0] === 'l' ? 'l/' + p[1] : p[0] || '';
    const jump = () => { const s = p[0] === 'l' && p[2] && document.getElementById('s-' + p[2]); if (s) s.scrollIntoView(); return !!s; };
    if (key === at && app.childNodes.length && p[2]) { jump(); return; }
    if (cur && cur.stop) cur.stop();
    cur = null; at = key;
    const l = p[0] === 'l' && byId(p[1]);
    const page = l ? ['', l.title] : { practice: ['practice', '練習'], resources: ['resources', '教材清單'], terms: ['terms', '名詞對照'] }[p[0]] || ['', null];
    document.title = page[1] ? page[1] + '｜切格子' : '切格子｜數值方法互動教材';
    document.querySelectorAll('nav.main a').forEach(a => a.dataset.p === page[0] ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    cur = (l ? lesson(l) : page[0] === 'practice' ? practice() : page[0] === 'resources' ? resources() : page[0] === 'terms' ? terms() : home()) || null;
    if (!jump()) { scrollTo(0, 0); const h = app.querySelector('h1[tabindex]'); if (h && route.ran) h.focus({ preventScroll: true }); }
    route.ran = true; where();
  }
  addEventListener('hashchange', route);

  // ---------- 白天／黑板 ----------
  const TK = 'numerical-methods-theme', tb = $('#theme');
  function theme(t) { document.documentElement.dataset.theme = t; tb.textContent = t === 'dark' ? '換成計算紙' : '換成黑板'; UI.resetRamp(); if (cur && cur.redraw) cur.redraw(); }
  let saved = null; try { saved = localStorage.getItem(TK); } catch (e) { /* 存不了就跟著系統 */ }
  const mq = matchMedia('(prefers-color-scheme: dark)');
  theme(saved || (mq.matches ? 'dark' : 'light'));
  mq.addEventListener('change', e => { if (!saved) theme(e.matches ? 'dark' : 'light'); });
  tb.addEventListener('click', () => { saved = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(TK, saved); } catch (e) { /* 同上 */ } theme(saved); });

  $('.skip').addEventListener('click', e => { e.preventDefault(); app.setAttribute('tabindex', '-1'); app.focus(); });
  let rw; addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => { UI.fit(app); if (cur && cur.redraw) cur.redraw(); }, 150); });
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => UI.fit(app)); // 數學字型載入後寬度會變，再量一次
  route();
})();
