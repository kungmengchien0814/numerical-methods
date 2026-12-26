/* 每一課的互動實驗。數字都由 solvers.js 現場算，沒有預先錄好的結果。 */
(function () {
  'use strict';
  const S = window.NM, { el, slider, seg, btn, reads, loop, chart, num, pct } = window.UI;
  const UI = window.UI, Labs = window.Labs = {};
  const FRE = S.DUCT_FRE, xs = (n, a, b) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  const err = f => (f / FRE - 1) * 100;
  const signed = v => (v >= 0 ? '+' : '') + pct(v);

  // ---------- 三種切法並排（首頁和第 1 課共用） ----------
  Labs.trio = function (host, opt) {
    opt = opt || {};
    const mk = () => el('canvas', { role: 'img' });
    const cv = [mk(), mk(), mk()], nums = [0, 1, 2].map(() => el('span', { class: 'num' }, '—')), sub = [0, 1, 2].map(() => el('span', { class: 'small' }));
    const names = [['fdm', '差分', '算格點上的值'], ['fvm', '體積', '算每格的平均'], ['fem', '元素', '算三角形的角']];
    const row = el('div', { class: 'trio-row' }, names.map(([k, t, d], i) => el('figure', {}, cv[i], el('figcaption', {}, el('b', {}, el('span', { class: 'key ' + k }), t), el('span', { class: 'small what' }, d), nums[i], sub[i]))));
    const meshes = {};
    let N = 8, st = [], fem = null;
    const lp = loop(() => {
      let r = 0;
      for (const s of st) r = Math.max(r, s.sweep(1.35));
      paint();
      return r > 1e-7;
    }, 45);
    function paint() {
      UI.drawNodes(cv[0], st[0]); UI.drawCells(cv[1], st[1]); UI.drawTri(cv[2], fem.mesh, fem.w);
      const f = [2 / st[0].mean(), 2 / st[1].mean(), fem.fRe];
      f.forEach((v, i) => { nums[i].textContent = v > 999 ? '計算中' : num(v, 2); sub[i].textContent = v > 999 ? '' : '差 ' + signed(err(v)); cv[i].setAttribute('aria-label', names[i][1] + '，f·Re ' + num(v, 2)); });
      if (opt.onResult) opt.onResult(N, f, [(N - 1) ** 2, N * N, fem.unknowns]);
    }
    function build(animate) {
      lp.stop();
      st = [S.ductFdm(N), S.ductFvm(N)];
      const k = N / 2;
      meshes[k] = meshes[k] || S.ringMesh(S.roundedSquare(0), k, 8);
      fem = Object.assign({ mesh: meshes[k] }, S.femPoisson(meshes[k]));
      if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(); lp.start(); }
      else { st.forEach(s => S.solveDuct(s, 1e-11)); paint(); }
    }
    const sl = slider('每邊切幾格', { min: 4, max: 32, step: 2, value: N, on: v => { N = v; build(false); } });
    host.append(row, UI.scale(), sl);
    build(opt.animate);
    return { redraw: paint, stop: lp.stop };
  };

  Labs.a1 = function (host) {
    const out = reads([['u', '未知數（差分／體積／元素）'], ['t', '理論值']]);
    let r0 = false;
    const hist = new Map(), ch = chart('切越細，越靠近理論值', 250);
    const r = Labs.trio(host, {
      onResult(N, f, u) {
        out.set({ u: u.join('／'), t: num(FRE, 2) });
        if (!r0) return;
        hist.set(N, f); plot();
      }
    });
    function plot() {
      const k = [...hist.keys()].sort((a, b) => a - b);
      ch.set({ x: { label: '每邊格數', min: 2, max: 34 }, y: { label: 'f·Re', min: 44, max: 72 }, refs: [{ y: FRE, label: '理論 56.91' }], series: ['差分', '體積', '元素'].map((n, i) => ({ name: n, color: ['fdm', 'fvm', 'fem'][i], x: k, y: k.map(q => hist.get(q)[i]), dots: true })) });
    }
    host.append(out, ch);
    r0 = true;
    for (const N of [4, 8, 16, 32]) { const k = S.ringMesh(S.roundedSquare(0), N / 2, 8); hist.set(N, [2 / S.solveDuct(S.ductFdm(N), 1e-10).mean(), 2 / S.solveDuct(S.ductFvm(N), 1e-10).mean(), S.femPoisson(k).fRe]); }
    plot();
    return r;
  };

  // ---------- 差分的誤差 ----------
  Labs.d1 = function (host) {
    let lg = -0.3;
    const x0 = 1, f = Math.sin, ex = Math.cos(1);
    const c1 = chart('sin x 在 x = 1 的斜率：用割線代替切線', 280), c2 = chart('誤差和格距的關係（兩軸都是對數）', 280);
    const out = reads([['f', '前向差分'], ['c', '中央差分'], ['e', '正確值 cos 1'], ['ef', '前向誤差'], ['ec', '中央誤差']]);
    const H = xs(96, -12, 0).map(k => 10 ** k);
    const E = k => H.map(h => Math.abs(S.diff[k](f, x0, h) - ex) || 1e-17);
    const Ef = E('forward'), Ec = E('central');
    function draw() {
      const h = 10 ** lg, F = S.diff.forward(f, x0, h), C = S.diff.central(f, x0, h);
      out.set({ f: num(F, 6), c: num(C, 6), e: num(ex, 6), ef: num(Math.abs(F - ex)), ec: num(Math.abs(C - ex)) });
      const X = xs(80, 0, 2), ln = (a, b) => { const m = (f(b) - f(a)) / (b - a); return X.map(x => f(a) + m * (x - a)); };
      c1.set({ x: { label: 'x', min: 0, max: 2 }, y: { label: 'u', min: 0, max: 1.6 }, series: [
        { name: 'sin x', color: 'ink-2', x: X, y: X.map(f) },
        { name: '前向割線', color: 'c2', x: X, y: h > 1e-7 ? ln(x0, x0 + h) : X.map(x => f(1) + F * (x - 1)) },
        { name: '中央割線', color: 'c1', x: X, y: h > 1e-7 ? ln(x0 - h, x0 + h) : X.map(x => f(1) + C * (x - 1)) },
        { name: '用到的點', color: 'ink', line: false, dots: true, x: [x0 - h, x0, x0 + h], y: [f(x0 - h), f(x0), f(x0 + h)] }] });
      c2.set({ x: { label: '格距 h', short: 'h =', log: true, min: 1e-12, max: 1 }, y: { label: '誤差', log: true, min: 1e-13, max: 1 }, refs: [{ x: h, label: '現在的 h' }], series: [
        { name: '前向差分', color: 'c2', x: H, y: Ef }, { name: '中央差分', color: 'c1', x: H, y: Ec }] });
    }
    host.append(el('div', { class: 'controls' }, slider('格距 h', { min: -12, max: 0, step: .1, value: lg, fmt: v => num(10 ** v), on: v => { lg = v; draw(); } })), out, el('div', { class: 'lab-grid' }, c1, c2));
    draw();
  };

  // ---------- 一維穩態 ----------
  Labs.d2 = function (host) {
    const F = {
      flat: { t: '均勻', f: () => 1, u: x => x * (1 - x) / 2 },
      sin: { t: '正弦', f: x => Math.PI ** 2 * Math.sin(Math.PI * x), u: x => Math.sin(Math.PI * x) },
      spot: { t: '集中在 0.3', f: x => 60 * Math.exp(-(((x - .3) / .05) ** 2)), u: null }
    };
    const ref = S.fdm1d(4000, F.spot.f, 0, 0);
    F.spot.u = x => { const q = x * 4000, i = Math.min(3999, Math.floor(q)); return ref.u[i] + (ref.u[i + 1] - ref.u[i]) * (q - i); };
    let N = 5, k = 'sin';
    const ch = chart('格點上的解和正確解', 290), mat = el('div', { class: 'mats' }), out = reads([['n', '未知數'], ['e', '格點上最大誤差'], ['r', '和格數減半相比，誤差變成']]);
    const maxErr = M => { const r = S.fdm1d(M, F[k].f, 0, 0); return Math.max(...r.x.map((x, i) => Math.abs(r.u[i] - F[k].u(x)))); };
    function draw() {
      const r = S.fdm1d(N, F[k].f, 0, 0), e = maxErr(N), X = xs(160, 0, 1), e2 = N % 2 === 0 ? maxErr(N / 2) : NaN;
      out.set({ n: N - 1, e: e < 1e-14 ? '0（捨入誤差以內）' : num(e), r: k === 'flat' ? '兩邊都是 0' : isNaN(e2) ? '格數取偶數才比' : num(e / e2, 2) + ' 倍' });
      ch.set({ x: { label: 'x', min: 0, max: 1 }, y: { label: 'u' }, series: [{ name: k === 'spot' ? '參考解（4000 格）' : '正確解', color: 'ink-2', x: X, y: X.map(F[k].u) }, { name: '差分解', color: 'fdm', dots: true, x: r.x, y: Array.from(r.u) }] });
      const n = N - 1;
      if (n > 8) { mat.innerHTML = `<p class="small">未知數超過 8 個就不列矩陣了，規律一樣：對角線 2，左右鄰居 −1，其他都是 0。</p>`; return; }
      const cell = (i, j) => i === j ? '<td class="diag">2</td>' : Math.abs(i - j) === 1 ? '<td>−1</td>' : '<td class="z">0</td>';
      const R = [...Array(n).keys()];
      mat.innerHTML = `<figure><figcaption>矩陣（乘上 1／h²）</figcaption><table class="mat">${R.map(i => `<tr>${R.map(j => cell(i, j)).join('')}</tr>`).join('')}</table></figure><figure><figcaption>未知數</figcaption><table class="mat">${R.map(i => `<tr><td>u${'₁₂₃₄₅₆₇₈'[i]}＝${num(r.u[i + 1], 3)}</td></tr>`).join('')}</table></figure><figure><figcaption>右邊 f</figcaption><table class="mat">${R.map(i => `<tr><td>${num(F[k].f(r.x[i + 1]), 2)}</td></tr>`).join('')}</table></figure>`;
    }
    host.append(el('div', { class: 'controls' }, slider('切幾格', { min: 2, max: 40, value: N, on: v => { N = v; draw(); } }), seg('熱源 f(x) 的形狀', Object.entries(F).map(([a, b]) => [a, b.t]), k, v => { k = v; draw(); })), out, el('div', { class: 'lab-grid' }, ch, mat));
    draw();
  };

  // ---------- 熱傳導：穩定性 ----------
  Labs.d3 = function (host) {
    const N = 20, KIND = [[0, '顯式', 'c2'], [.5, 'Crank–Nicolson', 'c1'], [1, '隱式', 'c3']];
    let r = 0.45, th = 0, u, step, init;
    const ch = chart('桿子上的溫度', 300), g = chart('每走一步，各種波變成幾倍', 300), out = reads([['s', '步數'], ['t', '時間 t'], ['m', '最高溫'], ['g', '鋸齒波每步的倍率']]), msg = el('p', { class: 'say', 'aria-live': 'polite' });
    const X = xs(N, 0, 1);
    const reset = () => { lp.stop(); u = Float64Array.from(X, (_, i) => (i >= 8 && i <= 12 ? 1 : 0)); init = u; step = 0; draw(); };
    const one = () => { u = S.heatStep(u, r, th); step++; };
    const lp = loop(() => { one(); draw(); return step < 400 && Math.max(...u.map(Math.abs)) < 1e4; }, 60);
    const run = btn('開始走', () => { if (step >= 400 || Math.max(...u.map(Math.abs)) >= 1e4) reset(); lp.toggle(); });
    lp.change = on => { run.textContent = on ? '暫停' : '開始走'; };
    function draw() {
      const m = Math.max(...u.map(Math.abs)), G = S.heatGrowth(r, th, Math.PI * (N - 1) / N);
      out.set({ s: step, t: num(step * r / N / N, 4), m: num(m, m < 100 ? 3 : 0), g: num(G, 2) });
      const lim = m > 1.3 ? null : 1.1;
      ch.set({ x: { label: '位置 x', min: 0, max: 1 }, y: { label: '溫度', min: lim ? -.2 : null, max: lim }, series: [{ name: '一開始', color: 'ink-2', x: X, y: Array.from(init), dash: true }, { name: '現在', color: KIND.find(k => k[0] === th)[2], x: X, y: Array.from(u), dots: true }] });
      const A = xs(60, 0, 180);
      g.set({ x: { label: '波的粗細（0° 平緩，180° 一上一下的鋸齒）', short: '角度', min: 0, max: 180 }, y: { label: '倍率 G', min: Math.min(-1.3, 1 - 4 * r - .1), max: 1.2 }, refs: [{ y: -1, label: '低於 −1 就會爆掉', left: true, below: true }], series: KIND.map(([t, name, color]) => ({ name: name + (t === th ? '（現在）' : ''), color, x: A, y: A.map(a => S.heatGrowth(r, t, a * Math.PI / 180)), width: t === th ? 3.5 : 1.5 })) });
      msg.className = 'say' + (G < -1.0001 ? ' bad' : '');
      msg.textContent = G < -1.0001 ? `鋸齒波每一步放大 ${num(-G, 2)} 倍還會變號，走幾十步就爆掉。` : G < 0 ? '鋸齒波每步都變號，但會慢慢縮小：穩定，不過可能看到短暫的抖動。' : '每種波都只會縮小，不會抖。';
    }
    host.append(el('div', { class: 'controls' }, seg('時間怎麼走', KIND.map(([t, name]) => [String(t), name]), '0', v => { th = +v; reset(); }), slider('r = αΔt／Δx²', { min: .1, max: 2, step: .05, value: r, fmt: v => v.toFixed(2), on: v => { r = v; reset(); } }), el('div', { class: 'btns' }, run, btn('走一步', () => { lp.stop(); one(); draw(); }, true), btn('重來', () => reset(), true))), out, el('div', { class: 'lab-grid' }, ch, g), msg);
    reset();
    return { stop: lp.stop };
  };

  // ---------- 二維差分：疊代 ----------
  Labs.d4 = function (host) {
    let N = 16, om = 1, st, hist, conv;
    const cv = el('canvas', { class: 'field', role: 'img', 'aria-label': '方形管截面上每個格點的流速' }), ch = chart('殘差（每次疊代還會改多少）', 270);
    const out = reads([['i', '掃了幾遍'], ['f', '現在的 f·Re'], ['a', '疊代誤差'], ['b', '離散誤差']]), msg = el('p', { class: 'say', 'aria-live': 'polite' });
    const lp = loop(() => { let r = 0; for (let k = 0; k < (N > 24 ? 4 : 1); k++) { r = st.sweep(om); hist.push(r); } draw(); return r > 1e-9 && st.iters < 6000; }, 30);
    const run = btn('開始疊代', () => lp.toggle()); lp.change = on => { run.textContent = on ? '暫停' : '開始疊代'; };
    function reset() { lp.stop(); st = S.ductFdm(N); hist = []; conv = 2 / S.solveDuct(S.ductFdm(N), 1e-12).mean(); draw(); }
    function draw() {
      const f = st.iters ? 2 / st.mean() : NaN, big = !(f < 1e4);
      out.set({ i: st.iters, f: big ? '—' : num(f, 2), a: big ? '—' : signed((f / conv - 1) * 100), b: signed(err(conv)) });
      UI.drawNodes(cv, st);
      const skip = Math.max(1, Math.ceil(hist.length / 300)), I = hist.map((_, i) => i).filter(i => i % skip === 0);
      ch.set({ x: { label: '掃過的遍數', min: 0, max: Math.max(50, hist.length) }, y: { label: '殘差', log: true, min: 1e-10, max: 1e-2 }, series: [{ name: '殘差', color: 'fdm', x: I.map(i => i + 1), y: I.map(i => hist[i]) }] });
      msg.textContent = !st.iters ? '按「開始疊代」，看流速從牆邊的 0 慢慢長出來。' : hist[hist.length - 1] < 1e-8 ? `殘差已經很小，但 f·Re 停在 ${num(f, 2)}，不是理論的 56.91。剩下的差距是格子太粗造成的，再疊代也不會變好。` : '還在改：現在停下來，讀到的數字會混進疊代誤差。';
    }
    const so = slider('鬆弛係數 ω（1 = Gauss–Seidel）', { min: 1, max: 1.95, step: .01, value: om, fmt: v => v.toFixed(2), on: v => { om = v; reset(); } });
    host.append(el('div', { class: 'controls' }, slider('每邊切幾格', { min: 4, max: 40, step: 2, value: N, on: v => { N = v; reset(); } }), so, el('div', { class: 'btns' }, run, btn('用最佳 ω', () => { om = +S.omegaOpt(N).toFixed(2); so.set(om); reset(); lp.start(); }, true), btn('重來', reset, true))), out, el('div', { class: 'lab-grid a-wide' }, ch, el('div', {}, cv, UI.scale())), msg);
    reset();
    return { redraw: draw, stop: lp.stop };
  };

  // ---------- 體積法：兩種材料的棒子 ----------
  Labs.v1 = function (host) {
    let N = 6, k2 = 10, mode = 'harmonic', pick = 2;
    const ch = chart('每格一個溫度', 290), cv = el('div', { class: 'scroll' }), out = reads([['q', '算出的熱通量'], ['e', '正確值'], ['d', '差多少']]), msg = el('p', { class: 'say', 'aria-live': 'polite' });
    function draw() {
      if (pick >= N) pick = N - 1;
      const r = S.rodFvm(N, 1, k2, mode), q = r.q[1], ex = r.exactFlux, Tm = 1 - ex * .5, gap = Math.abs(r.q[pick] - r.q[pick + 1]);
      out.set({ q: num(q, 4), e: num(ex, 4), d: Math.abs(q / ex - 1) < 1e-10 ? '0 %' : signed((q / ex - 1) * 100) }); // 小於 1e-10 只是捨入誤差
      ch.set({ x: { label: '位置 x', min: 0, max: 1 }, y: { label: '溫度', min: 0, max: 1 }, refs: [{ x: .5, label: '換材料' }], series: [{ name: '正確解', color: 'ink-2', x: [0, .5, 1], y: [1, Tm, 0] }, { name: '每格的值', color: 'fvm', x: r.x, y: Array.from(r.T), dots: true, step: true }] });
      const W = Math.max(280, Math.min(560, cv.clientWidth || 560)), s = W / N, H = 150, wide = s >= 30; // 照實際寬度畫，手機上的字才不會縮小
      let xa = Math.max(24, Math.min(W - 24, pick * s)), xb = Math.max(24, Math.min(W - 24, (pick + 1) * s));
      if (xb - xa < 42) { const c = Math.max(45, Math.min(W - 45, (xa + xb) / 2)); xa = c - 21; xb = c + 21; } // 格子很窄時，兩個數字不要疊在一起
      let g = '';
      for (let i = 0; i < N; i++) g += `<g data-i="${i}" style="cursor:pointer"><rect x="${i * s + 1}" y="46" width="${s - 2}" height="62" fill="var(--${r.k[i] === 1 ? 'fvm-soft' : 'both-soft'})" stroke="var(--${i === pick ? 'fvm' : 'rule'})" stroke-width="${i === pick ? 3 : 1}"/><circle cx="${(i + .5) * s}" cy="77" r="4" fill="var(--fvm)"/>${wide ? `<text x="${(i + .5) * s}" y="99" text-anchor="middle">${num(r.T[i], 2)}</text>` : ''}</g>`;
      for (let i = 0; i <= N; i++) if (wide || i === pick || i === pick + 1) { const x = Math.max(13, Math.min(W - 12, i * s)), on = i === pick || i === pick + 1; g += `<path d="M${x - 11} 32h16v-5l9 8-9 8v-5h-16z" fill="var(--${on ? 'fvm' : 'ink-2'})" transform="translate(-2 -6)"/>${on ? `<text x="${i === pick ? xa : xb}" y="16" text-anchor="middle" style="fill:var(--ink)">${num(r.q[i], 3)}</text>` : ''}`; }
      cv.innerHTML = `<figure class="chart"><figcaption>點一格看它的帳：左面流進，右面流出</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="棒子切成 ${N} 格，選了第 ${pick + 1} 格">${g}<text x="${W * .25}" y="134" text-anchor="middle">材料一　k = 1</text><text x="${W * .75}" y="134" text-anchor="middle">材料二　k = ${k2}</text></svg></figure>`;
      msg.textContent = `第 ${pick + 1} 格：左面流進 ${num(r.q[pick], 4)}，右面流出 ${num(r.q[pick + 1], 4)}，差 ${gap < 1e-10 ? '0' : num(gap)}。` + (mode === 'arithmetic' && k2 !== 1 ? ' 帳是平的，通量卻不對：守恆不等於準確，面上的 k 取錯平均了。' : ' 每一格的帳都平，整根棒子的帳就平。');
    }
    cv.addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (t) { pick = +t.dataset.i; draw(); } });
    host.append(el('div', { class: 'controls' }, slider('切幾格', { min: 2, max: 20, step: 2, value: N, on: v => { N = v; draw(); } }), slider('材料二的導熱係數 k', { min: 1, max: 50, value: k2, on: v => { k2 = v; draw(); } }), seg('換材料那個面的 k', [['harmonic', '調和平均'], ['arithmetic', '算術平均']], mode, v => { mode = v; draw(); })), out, el('div', { class: 'lab-grid' }, ch, cv), msg);
    draw();
    return { redraw: draw };
  };

  // ---------- 對流擴散 ----------
  Labs.v2 = function (host) {
    let N = 10, lg = 1.7, near = false;
    const nice = v => +(10 ** v).toPrecision(2);
    const KIND = [['central', '中央差分', 'c1', 'o'], ['upwind', '一階迎風', 'c2', 'sq'], ['upwind2', '二階迎風', 'c3', 'di']];
    const ch = chart('三種猜法，誰最像正確解', 320), out = reads([['p', '每格的 Pe'], ...KIND.map(([k, t]) => [k, t + '最大誤差'])]), msg = el('p', { class: 'say', 'aria-live': 'polite' }), show = v => num(v, v < .01 ? 4 : 3);
    out.classList.add('even');
    function draw() {
      const Pe = nice(lg), P = Pe / N, x0 = near ? .7 : 0, X = xs(240, x0, 1), n = N * (1 - x0), e = {};
      const series = KIND.map(([k, name, color, mark]) => {
        const r = S.convDiff(N, Pe, k), y = Array.from(r.phi);
        e[k] = Math.max(...y.map((v, i) => Math.abs(v - S.convDiffExact(r.x[i], Pe))));
        return { name, color, mark, dots: true, r: n > 45 ? 2.2 : n > 22 ? 3 : 4, x: r.x, y };
      });
      out.set({ p: num(P, 2), central: show(e.central), upwind: show(e.upwind), upwind2: show(e.upwind2) });
      const lo = Math.min(-.1, ...series[0].y) - .05, hi = Math.max(1.1, ...series[0].y) + .05;
      ch.set({ x: { label: '位置 x（流動方向往右）', short: 'x =', min: x0, max: 1 }, y: { label: 'φ', min: Math.max(lo, near ? -.25 : -1.6), max: Math.min(hi, near ? 1.1 : 1.6) }, series: [{ name: '正確解', color: 'ink-2', x: X, y: X.map(x => S.convDiffExact(x, Pe)) }, ...series] });
      msg.className = 'say' + (P > 2 ? ' bad' : '');
      msg.textContent = P > 2 ? `每格的 Pe 是 ${num(P, 1)}，超過 2：中央差分開始上下跳，跑出不該有的值。兩種迎風都不會跳，但把陡的地方抹平了，二階抹得比較少。`
        : `每格的 Pe 是 ${num(P, 2)}，沒有超過 2：中央差分不會跳。${e.central < e.upwind ? '現在它比一階迎風準' : '但陡的地方還沒抓好，誤差仍然比一階迎風大'}${e.upwind2 <= Math.min(e.central, e.upwind) ? '，二階迎風最準。' : '。'}`;
    }
    host.append(el('div', { class: 'controls' }, slider('整段的 Pe = ρuL／Γ', { min: 0, max: 2.5, step: .05, value: lg, fmt: v => String(nice(v)), on: v => { lg = v; draw(); } }), slider('切幾格', { min: 5, max: 100, value: N, on: v => { N = v; draw(); } }), seg('看哪裡', [['all', '整段'], ['out', '放大出口']], 'all', v => { near = v === 'out'; draw(); })), out, ch, msg);
    draw();
  };

  // ---------- 二維體積法：每格的帳 ----------
  Labs.v3 = function (host) {
    let N = 8, st, pick = [1, 5], geo;
    const cv = el('canvas', { class: 'field', role: 'img', 'aria-label': '方形管截面切成格子，點一格看四面的剪力', style: 'cursor:pointer' }), bud = el('div'), out = reads([['i', '掃了幾遍'], ['f', 'f·Re'], ['w', '牆面剪力總和'], ['g', '壓力推力']]), msg = el('p', { class: 'say', 'aria-live': 'polite' });
    const lp = loop(() => { const r = st.sweep(1.2); draw(); return r > 1e-9 && st.iters < 3000; }, 50);
    const run = btn('開始疊代', () => lp.toggle()); lp.change = on => { run.textContent = on ? '暫停' : '開始疊代'; };
    function reset() { lp.stop(); st = S.ductFvm(N); pick = [Math.min(pick[0], N - 1), Math.min(pick[1], N - 1)]; draw(); }
    function draw() {
      geo = UI.drawCells(cv, st, pick);
      const f = 2 / st.mean(), t = st.wallShear(), b = st.budget(...pick), V = b.source, sum = b.W + b.E + b.S + b.N;
      out.set({ i: st.iters, f: f < 1e4 ? num(f, 2) : '—', w: num(t, 5), g: '1.00000' });
      const P = v => num(Math.abs(v / V) < 1e-8 ? 0 : v / V * 100, 1) + ' %'; // 太小的只是捨入誤差
      bud.innerHTML = `<table class="t"><caption class="small" style="text-align:left">選到的格子：左邊數來第 ${pick[0] + 1} 欄、下面數來第 ${pick[1] + 1} 列。以這格的推力為 100 %</caption><tr><th>左面拖住</th><td>${P(b.W)}</td></tr><tr><th>右面拖住</th><td>${P(b.E)}</td></tr><tr><th>下面拖住</th><td>${P(b.S)}</td></tr><tr><th>上面拖住</th><td>${P(b.N)}</td></tr><tr><th>四面合計</th><td><b>${P(sum)}</b></td></tr></table><p class="small">負的表示那一側流得比較快，反過來拉著這格走。</p>`;
      msg.textContent = !st.iters ? '還沒疊代，流速都是 0，牆面沒有剪力，帳完全不平。' : Math.abs(t - 1) < 1e-6 ? '收斂了：每一格的帳都平，所以整個截面的牆面剪力剛好等於壓力推力。格子再粗也一樣。' : `牆面剪力只有推力的 ${num(t * 100, 1)} %，帳還沒平，疊代還不能停。`;
    }
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - geo.p) / geo.s), j = N - 1 - Math.floor((e.clientY - r.top - geo.p) / geo.s); if (i >= 0 && j >= 0 && i < N && j < N) { pick = [i, j]; draw(); } });
    host.append(el('div', { class: 'controls' }, slider('每邊切幾格', { min: 2, max: 24, value: N, on: v => { N = v; reset(); } }), el('div', { class: 'btns' }, run, btn('直接解到收斂', () => { lp.stop(); S.solveDuct(st, 1e-13); draw(); }, true), btn('重來', reset, true))), out, el('div', { class: 'lab-grid' }, el('div', {}, cv, UI.scale()), bud), msg);
    reset();
    return { redraw: draw, stop: lp.stop };
  };

  // ---------- SIMPLE ----------
  Labs.v4 = function (host) {
    let Re = 20, au = .7, ap = .3, s, hm, hv;
    const L = 6, nx = 48, ny = 12;
    const cv = el('canvas', { class: 'field', role: 'img', 'aria-label': '兩片平板之間的流速分布，左邊進、右邊出' }), c1 = chart('殘差', 260), c2 = chart('壓力沿流動方向的變化', 260);
    const out = reads([['i', '疊代次數'], ['m', '質量殘差'], ['g', '下游壓力梯度 × Re'], ['u', '下游最大流速']]), msg = el('p', { class: 'say', 'aria-live': 'polite' });
    const lp = loop(() => { for (let k = 0; k < 2 && !s.diverged; k++) { const r = s.step(au, ap); hm.push(r.mass); hv.push(r.mom); } draw(); return !s.diverged && s.massRes + s.momRes > 1e-5 && s.iters < 800; }, 40);
    const run = btn('開始疊代', () => { if (s.diverged) reset(); lp.toggle(); }); lp.change = on => { run.textContent = on ? '暫停' : '開始疊代'; };
    function reset() { lp.stop(); s = S.simpleChannel(nx, ny, L, Re); hm = []; hv = []; draw(); }
    function draw() {
      const { g, W, H, c } = UI.canvas(cv, .22), dx = W / nx, dy = (H - 6) / ny;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = (s.U[j * (nx + 1) + i] + s.U[j * (nx + 1) + i + 1]) / 2; g.fillStyle = s.diverged ? c.rule : UI.shade(u / 1.55); g.fillRect(i * dx, H - 3 - (j + 1) * dy, dx + .5, dy + .5); }
      g.fillStyle = c.ink; g.fillRect(0, 0, W, 3); g.fillRect(0, H - 3, W, 3);
      const ok = s.iters && !s.diverged;
      out.set({ i: s.iters, m: s.iters ? num(s.massRes) : '—', g: ok ? num(s.gradient() * Re, 2) : '—', u: ok ? num(Math.max(...s.profile(nx - 2)), 3) : '—' });
      const I = hm.map((_, i) => i + 1);
      c1.set({ x: { label: '疊代次數', min: 0, max: Math.max(150, hm.length) }, y: { label: '殘差', log: true, min: 1e-7, max: Math.max(10, Math.min(1e6, ...[Math.max(1, ...hv.filter(isFinite))])) }, series: [{ name: '質量', color: 'c1', x: I, y: hm }, { name: '動量', color: 'c3', x: I, y: hv }] });
      const X = [...Array(nx).keys()].map(i => (i + .5) * s.dx), P = X.map((_, i) => s.pAt(i));
      c2.set({ x: { label: '離入口的距離（幾個板距）', short: 'x =', min: 0, max: L }, y: { label: '平均壓力' }, series: s.diverged ? [{ name: '壓力', color: 'fvm', x: [], y: [] }] : [{ name: '算出的壓力', color: 'fvm', x: X, y: P }, { name: '完全發展的理論斜率', color: 'ink-2', dash: true, x: [0, L], y: [12 / Re * L, 0] }] });
      msg.className = 'say' + (s.diverged ? ' bad' : '');
      msg.textContent = s.diverged ? `第 ${s.iters} 次疊代就發散了。每次改太多，速度和壓力互相追過頭。把兩個鬆弛係數調小，按「開始疊代」再試。` : !s.iters ? '左邊以均勻流速進來，右邊流出。按「開始疊代」，看速度分布怎麼從方的變成拋物線。' : s.massRes + s.momRes <= 1e-5 ? '收斂了。壓力在入口段掉得比較快，下游的斜率和虛線平行：這就是完全發展。' : '每一輪都做三件事：猜壓力解動量、檢查每格質量帳、用壓力修正把帳補平。';
    }
    host.append(el('div', { class: 'controls' }, slider('Re（用板距算）', { min: 5, max: 100, step: 5, value: Re, on: v => { Re = v; reset(); } }), slider('速度鬆弛係數 αu', { min: .1, max: 1, step: .05, value: au, fmt: v => v.toFixed(2), on: v => { au = v; reset(); } }), slider('壓力鬆弛係數 αp', { min: .1, max: 1, step: .05, value: ap, fmt: v => v.toFixed(2), on: v => { ap = v; reset(); } }), el('div', { class: 'btns' }, run, btn('重來', reset, true))), out, cv, UI.scale(), el('div', { class: 'lab-grid', style: 'margin-top:18px' }, c1, c2), msg);
    reset();
    return { redraw: draw, stop: lp.stop };
  };

  // ---------- 弱形式：拖節點找最低位能 ----------
  Labs.e1 = function (host) {
    let n = 4, u, sol, nodes, drag = -1, W = 620, H = 330;
    const f = () => 1, m = { l: 46, r: 16, t: 16, b: 36 }, top = .16;
    const X = x => m.l + x * (W - m.l - m.r), Y = v => m.t + (1 - v / top) * (H - m.t - m.b);
    const box = el('div', { class: 'chart' }), out = reads([['e', '現在的位能'], ['m', '最低可能'], ['d', '還差']]), msg = el('p', { class: 'say', 'aria-live': 'polite' });
    const relax = () => { let ch = 0; for (let i = 1; i < n; i++) { const hl = nodes[i] - nodes[i - 1], hr = nodes[i + 1] - nodes[i], v = (u[i - 1] / hl + u[i + 1] / hr + sol.load[i]) / (1 / hl + 1 / hr); ch = Math.max(ch, Math.abs(v - u[i])); u[i] = v; } return ch; };
    const lp = loop(() => { const c = relax(); draw(); return c > 1e-6; }, 140);
    function reset() { lp.stop(); nodes = xs(n, 0, 1); sol = S.fem1d(nodes, f); u = nodes.map((_, i) => (i === 0 || i === n ? 0 : .03)); draw(); }
    function draw() {
      W = Math.max(270, Math.min(620, box.clientWidth || 620)); H = Math.max(230, Math.round(W * 330 / 620)); // 照實際寬度畫，手機上的字和點才夠大
      const hit = Math.min(22, (W - m.l - m.r) / n / 2);
      const E = S.energy1d(nodes, u, sol.load), E0 = S.energy1d(nodes, Array.from(sol.u), sol.load), P = xs(80, 0, 1);
      out.set({ e: num(E, 5), m: num(E0, 5), d: num(Math.max(0, E - E0), 5) });
      let g = '';
      for (let v = 0; v <= top + 1e-9; v += .04) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${v.toFixed(2)}</text>`;
      g += `<path d="M${P.map(x => X(x) + ' ' + Y(x * (1 - x) / 2)).join('L')}" fill="none" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
      for (let i = 1; i < n; i++) g += `<path d="M${X(nodes[i - 1])} ${Y(0)}L${X(nodes[i])} ${Y(u[i])}L${X(nodes[i + 1])} ${Y(0)}" fill="var(--fem)" fill-opacity=".09" stroke="var(--fem)" stroke-opacity=".45"/>`;
      g += `<path d="M${nodes.map((x, i) => X(x) + ' ' + Y(u[i])).join('L')}" fill="none" stroke="var(--fem)" stroke-width="3" stroke-linejoin="round"/>`;
      for (let i = 0; i <= n; i++) g += i === 0 || i === n ? `<circle cx="${X(nodes[i])}" cy="${Y(0)}" r="5" fill="var(--ink-2)"/>` : `<g tabindex="0" role="slider" aria-label="第 ${i} 個節點的值" aria-valuemin="0" aria-valuemax="${top}" aria-valuenow="${u[i].toFixed(4)}" data-n="${i}" style="cursor:ns-resize"><circle cx="${X(nodes[i])}" cy="${Y(u[i])}" r="${hit}" fill="transparent"/><circle cx="${X(nodes[i])}" cy="${Y(u[i])}" r="9" fill="var(--fem)" stroke="var(--sheet-2)" stroke-width="2"/></g>`;
      g += `<text x="${W - m.r}" y="${H - 8}" text-anchor="end">x</text><text x="${X(.5)}" y="${Y(.125) - 10}" text-anchor="middle">虛線是正確解</text>`;
      const foc = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.n : null;
      box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="可以上下拖的節點" style="touch-action:none">${g}</svg>`;
      if (foc) { const t = box.querySelector(`[data-n="${foc}"]`); if (t) t.focus(); }
      msg.textContent = E - E0 < 2e-6 ? '到底了。這條折線就是有限元素解；用位能來比，所有折線裡它最靠近正確解。' : '上下拖粉紅色的點（鍵盤用上下鍵），讓位能越低越好。';
    }
    const val = ev => { const r = box.querySelector('svg').getBoundingClientRect(), y = (ev.clientY - r.top) / r.height * H; return Math.max(0, Math.min(top, (1 - (y - m.t) / (H - m.t - m.b)) * top)); };
    box.addEventListener('pointerdown', ev => { const t = ev.target.closest('[data-n]'); if (!t) return; lp.stop(); drag = +t.dataset.n; box.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    box.addEventListener('pointermove', ev => { if (drag > 0) { u[drag] = val(ev); draw(); } });
    for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, () => { drag = -1; });
    box.addEventListener('keydown', ev => { const t = ev.target.closest('[data-n]'), d = { ArrowUp: 1, ArrowDown: -1 }[ev.key]; if (!t || !d) return; ev.preventDefault(); const i = +t.dataset.n; u[i] = Math.max(0, Math.min(top, u[i] + d * (ev.shiftKey ? .01 : .002))); draw(); });
    host.append(el('div', { class: 'controls' }, slider('切成幾個元素', { min: 2, max: 8, value: n, on: v => { n = v; reset(); } }), el('div', { class: 'btns' }, btn('讓每個點自己往低處走', () => lp.start()), btn('重來', reset, true))), out, box, msg);
    reset();
    return { redraw: draw, stop: lp.stop };
  };

  // ---------- 組裝 ----------
  Labs.e2 = function (host) {
    const LEN = { same: [1, 1, 1, 1], mix: [1, 2, 1, .5] };
    let kind = 'same', step = 0;
    const box = el('div', { class: 'mats' }), msg = el('p', { class: 'say', 'aria-live': 'polite' }), bar = el('div', { class: 'scroll' });
    const nx = btn('加入下一個元素', () => { step = Math.min(6, step + 1); draw(); }), bk = btn('退一步', () => { step = Math.max(0, step - 1); draw(); }, true);
    const show = v => Math.abs(v) < 1e-12 ? '0' : num(v, Number.isInteger(+v.toFixed(6)) ? 0 : 2);
    function draw() {
      const h = LEN[kind], n = h.length, K = Array.from({ length: n + 1 }, () => new Float64Array(n + 1)), F = new Float64Array(n + 1);
      const e = Math.min(step, n);
      for (let k = 0; k < e; k++) { const s = 1 / h[k]; K[k][k] += s; K[k + 1][k + 1] += s; K[k][k + 1] -= s; K[k + 1][k] -= s; F[k] += h[k] / 2; F[k + 1] += h[k] / 2; }
      const cur = step >= 1 && step <= n ? step - 1 : -1, bc = step > n, tot = h.reduce((a, b) => a + b, 0);
      const W = Math.max(270, Math.min(500, bar.clientWidth || 500)); // 照實際寬度畫，手機上的字才不會縮小
      let x = 14, g = '';
      h.forEach((L, k) => { const w = L / tot * (W - 30); g += `<line x1="${x}" x2="${x + w}" y1="28" y2="28" stroke="var(--${k === cur ? 'fem' : k < e ? 'ink' : 'rule'})" stroke-width="${k === cur ? 8 : 5}"/><text x="${x + w / 2}" y="58" text-anchor="middle">長 ${L}</text>`; h[k] && (g += `<circle cx="${x}" cy="28" r="9" fill="var(--sheet)" stroke="var(--ink)" stroke-width="2"/><text x="${x}" y="32" text-anchor="middle" style="fill:var(--ink)">${k}</text>`); x += w; });
      g += `<circle cx="${x}" cy="28" r="9" fill="var(--sheet)" stroke="var(--ink)" stroke-width="2"/><text x="${x}" y="32" text-anchor="middle" style="fill:var(--ink)">${n}</text>`;
      bar.innerHTML = `<div class="chart"><svg viewBox="0 0 ${W} 66" style="max-width:560px" role="img" aria-label="四個元素、五個節點">${g}</svg></div>`;
      const hot = (i, j) => cur >= 0 && i >= cur && i <= cur + 1 && j >= cur && j <= cur + 1;
      const off = (i, j) => bc && (i === 0 || i === n || j === 0 || j === n);
      const R = [...Array(n + 1).keys()];
      let html = '';
      if (cur >= 0) { const s = 1 / h[cur]; html += `<figure><figcaption>元素 ${cur + 1}（節點 ${cur}、${cur + 1}）</figcaption><table class="mat"><tr><td class="hot">${show(s)}</td><td class="hot">${show(-s)}</td></tr><tr><td class="hot">${show(-s)}</td><td class="hot">${show(s)}</td></tr></table></figure>`; }
      html += `<figure><figcaption>總矩陣 K</figcaption><table class="mat">${R.map(i => `<tr>${R.map(j => `<td class="${hot(i, j) ? 'hot' : off(i, j) ? 'off' : K[i][j] === 0 ? 'z' : ''}">${show(K[i][j])}</td>`).join('')}</tr>`).join('')}</table></figure>`;
      html += `<figure><figcaption>右邊 F（f = 1）</figcaption><table class="mat">${R.map(i => `<tr><td class="${cur >= 0 && (i === cur || i === cur + 1) ? 'hot' : off(i, 1) ? 'off' : ''}">${show(F[i])}</td></tr>`).join('')}</table></figure>`;
      if (step > n + 1) { let p = 0; const nd = [0].concat(h.map(v => (p += v))), r = S.fem1d(nd, () => 1); html += `<figure><figcaption>解出的 u</figcaption><table class="mat">${R.map(i => `<tr><td class="diag">${num(r.u[i], 3)}</td></tr>`).join('')}</table></figure>`; }
      box.innerHTML = html;
      nx.disabled = step >= n + 2; bk.disabled = step === 0;
      nx.textContent = step < n ? '加入下一個元素' : step === n ? '放進邊界條件' : '解方程';
      const nd = [0].concat(h.map((sum => v => (sum += v))(0)));
      msg.textContent = step === 0 ? '四個元素、五個節點，總矩陣是 5×5，現在全是 0。' : step <= n ? `元素 ${step} 只碰到節點 ${cur} 和 ${cur + 1}，所以它的 2×2 小矩陣加到總矩陣的第 ${cur}、${cur + 1} 列和行。${cur > 0 ? `節點 ${cur} 被兩個元素共用，那一格是兩邊相加。` : ''}` : step === n + 1 ? '兩端的 u 已知是 0，把節點 0 和 4 的列和行劃掉，剩下 3×3。' : `解出來的節點值和正確解 x(${tot} − x)／2 在節點上完全一樣（例如 x = ${nd[2]} 是 ${num(nd[2] * (tot - nd[2]) / 2, 3)}）。這是一維這個方程的特例，二維就不會剛好了。`;
    }
    host.append(el('div', { class: 'controls' }, seg('元素長度', [['same', '一樣長'], ['mix', '長短不一']], kind, v => { kind = v; step = 0; draw(); }), el('div', { class: 'btns' }, nx, bk)), bar, box, msg);
    draw();
    return { redraw: draw };
  };

  // ---------- 任意形狀 ----------
  const s3 = Math.sqrt(3);
  const SHAPES = {
    square: { t: '方形', th: FRE, mk: () => S.roundedSquare(0), m: 8 },
    round: { t: '方形加圓角', th: null, mk: r => S.roundedSquare(r), m: 8 },
    circle: { t: '圓形', th: 64, mk: () => S.circleShape, m: 8 },
    tri: { t: '正三角形', th: 160 / 3, mk: () => S.polygonShape([[-.5, -s3 / 6], [.5, -s3 / 6], [0, s3 / 3]]), m: 6 },
    rect: { t: '2:1 矩形', th: 62.19, mk: () => S.polygonShape([[-.5, -.25], [0, -.25], [.5, -.25], [.5, .25], [0, .25], [-.5, .25]]), m: 6 }
  };
  Labs.e3 = function (host) {
    let k = 'square', n = 5, r = .15, mesh, res, sweep = null;
    const cv = el('canvas', { class: 'field', role: 'img', 'aria-label': '截面切成三角形後的流速' }), ch = chart('圓角越大，f·Re 從方管走到圓管', 300), out = reads([['f', 'f·Re'], ['t', '理論值'], ['e', '差多少'], ['n', '三角形／未知數']]), msg = el('p', { class: 'say', 'aria-live': 'polite' });
    const sr = slider('圓角半徑（邊長的幾倍）', { min: 0, max: .5, step: .01, value: r, fmt: v => v.toFixed(2), on: v => { r = v; k = 'round'; sg.set(k); go(); } });
    const sg = seg('截面形狀', Object.entries(SHAPES).map(([a, b]) => [a, b.t]), k, v => { k = v; go(); });
    function go() { mesh = S.ringMesh(SHAPES[k].mk(r), n, SHAPES[k].m); res = S.femPoisson(mesh); draw(); }
    function draw() {
      const D = SHAPES[k], th = k === 'round' ? (r === 0 ? FRE : r === .5 ? 64 : null) : D.th;
      UI.drawTri(cv, mesh, res.w, k === 'tri' ? .85 : 1, Math.max(...res.w));
      out.set({ f: num(res.fRe, 2), t: th ? num(th, 2) : '沒有公式', e: th ? signed((res.fRe / th - 1) * 100) : '—', n: mesh.tri.length + '／' + res.unknowns });
      sweep = sweep || (() => { const R = xs(10, 0, .5); return { R, F: R.map(q => S.femPoisson(S.ringMesh(S.roundedSquare(q), 14, 8)).fRe) }; })();
      ch.set({ x: { label: '圓角半徑／邊長', short: 'r =', min: 0, max: .5 }, y: { label: 'f·Re', min: 56, max: 65 }, refs: [{ y: 64, label: '圓管 64', left: true }, { y: FRE, label: '方管 56.91' }], series: [{ name: '元素法（14 圈）', color: 'fem', x: sweep.R, y: sweep.F, dots: true }].concat(k === 'round' ? [{ name: '現在', color: 'ink', line: false, dots: true, r: 6, x: [r], y: [res.fRe] }] : []) });
      msg.textContent = k === 'round' && !th ? '這個形狀查不到現成公式，只能用算的。能信它，是因為半徑 0 和 0.5 兩端都對得上已知答案。' : `三角形跟著邊界走，換形狀不用改程式。現在差 ${th ? pct(Math.abs((res.fRe / th - 1) * 100)) : '—'}，切細會更小。`;
    }
    host.append(el('div', { class: 'controls' }, sg, slider('從中心切幾圈', { min: 2, max: 20, value: n, on: v => { n = v; go(); } }), sr), out, el('div', { class: 'lab-grid' }, el('div', {}, cv, UI.scale()), ch), msg);
    go();
    return { redraw: draw };
  };

  // ---------- 三種方法比誤差 ----------
  Labs.g1 = function (host) {
    const Ns = [4, 6, 8, 12, 16, 24, 32, 48], ch = chart('方形管：未知數越多，誤差越小', 320), out = reads([['a', '差分的階數'], ['b', '體積的階數'], ['c', '元素的階數']]);
    const D = Ns.map(N => ({ N, a: err(2 / S.solveDuct(S.ductFdm(N), 1e-11).mean()), b: err(2 / S.solveDuct(S.ductFvm(N), 1e-11).mean()), c: S.femPoisson(S.ringMesh(S.roundedSquare(0), N / 2, 8)) }));
    const ab = v => D.map(v).map(Math.abs), h = Ns.map(n => 1 / n), tail = a => S.slope(h.slice(-4), a.slice(-4));
    const A = ab(d => d.a), B = ab(d => d.b), C = ab(d => err(d.c.fRe));
    out.set({ a: num(tail(A), 2), b: num(tail(B), 2), c: num(tail(C), 2) });
    host.append(out, ch, el('p', { class: 'say' }, `每邊切 4 格時，差分算出來偏高 ${pct(D[0].a)}，體積偏低 ${pct(-D[0].b)}，從兩邊往理論值靠。階數都接近 2：格距減半，誤差剩四分之一左右。`));
    ch.set({ x: { label: '未知數的數量', short: '未知數', log: true }, y: { label: 'f·Re 的誤差（%）', log: true }, series: [{ name: '差分', color: 'fdm', dots: true, x: Ns.map(n => (n - 1) ** 2), y: A }, { name: '體積', color: 'fvm', dots: true, x: Ns.map(n => n * n), y: B }, { name: '元素', color: 'fem', dots: true, x: D.map(d => d.c.unknowns), y: C }] });
  };

  // ---------- GCI 計算機 ----------
  Labs.g2 = function (host) {
    const duct = N => 2 / S.solveDuct(S.ductFvm(N), 1e-12).mean();
    const PRE = {
      nasa: { t: 'NASA 公開範例', h: [1, 2, 4], f: [.97050, .96854, .96178], d: 'h', note: '超音速進氣道的總壓恢復率，三組網格每次加密一倍。NASA 頁面算出 p = 1.786、GCI = 0.103 %。' },
      duct: { t: '這個網站的方管', h: [1024, 256, 64], f: [32, 16, 8].map(duct), d: '2', note: '第 8 課的體積法，每邊 32、16、8 格。理論值 56.91，可以拿來檢查外插值準不準。' },
      osc: { t: '上下跳', h: [1.0, 1.4, 1.96], f: [101.2, 103.5, 99.8], d: 'h', note: '編出來的數字。加密後一下多、一下少。' },
      div: { t: '越加密差越多', h: [1.0, 1.4, 1.96], f: [118, 107, 104], d: 'h', note: '編出來的數字。第二次加密的變化比第一次還大。' }
    };
    let dim = 'h';
    const inp = (l, v) => el('input', { class: 'in', inputmode: 'decimal', 'aria-label': l, value: v });
    const H = ['細', '中', '粗'].map(t => inp(t + '網格的格距或格數', '')), F = ['細', '中', '粗'].map(t => inp(t + '網格的結果', ''));
    const out = reads([['ty', '判定'], ['p', '觀察到的階數 p'], ['x', '外插到無限細'], ['g', '細網格的 GCI']]), msg = el('p', { class: 'say', 'aria-live': 'polite' }), ch = chart('結果隨格距的變化', 270), note = el('p', { class: 'small' }), th = el('th', {}, '相對格距 h');
    const T = { monotone: '單調收斂', oscillatory: '振盪', divergent: '發散', flat: '兩組一樣' };
    const ds = seg('第一欄填的是', [['h', '格距'], ['2', '格數（二維）'], ['3', '格數（三維）']], dim, v => { dim = v; calc(); });
    function calc() {
      th.textContent = dim === 'h' ? '格距 h' : '格數';
      const raw = H.map(i => parseFloat(i.value)), f = F.map(i => parseFloat(i.value)), h = dim === 'h' ? raw : raw.map(v => v ** (-1 / +dim));
      const good = raw.concat(f).every(v => isFinite(v)) && raw.every(v => v > 0) && h[0] < h[1] && h[1] < h[2];
      if (!good) { out.set({ ty: '—', p: '—', x: '—', g: '—' }); msg.className = 'say bad'; msg.textContent = '六格都要填數字，而且第一列要是最細的網格、第三列最粗。'; ch.set({ x: { label: '格距' }, y: { label: '結果' }, series: [{ name: '結果', color: 'both', x: [], y: [] }] }); return; }
      const r = S.gci(...h, ...f), rel = h.map(v => v / h[0]), trust = r.type === 'monotone';
      out.set({ ty: T[r.type], p: num(r.p, 3), x: trust ? num(r.ext, Math.abs(r.ext) < 10 ? 4 : 2) : '不報', g: trust ? +(r.gci * 100).toPrecision(3) + ' %' : '不能用' });
      const X = xs(40, 0, rel[2]), C = (f[1] - r.ext) / (rel[1] ** r.p);
      ch.set({ x: { label: '相對格距（細網格 = 1）', short: 'h =', min: 0, max: rel[2] * 1.06 }, y: { label: '結果' }, refs: trust ? [{ y: r.ext, label: '外插值' }] : [], series: [{ name: '三組網格', color: 'both', line: !trust, dots: true, r: 5, x: rel, y: f }].concat(trust ? [{ name: '外插曲線', color: 'ink-2', dash: true, x: X, y: X.map(x => r.ext + C * x ** r.p) }] : []) });
      const w = [];
      if (r.r21 < 1.3 || r.r32 < 1.3) w.push('有一次加密比小於 1.3，兩組網格太像，估計容易不穩。');
      if (trust && (r.p > 3 || r.p < .5)) w.push(`p = ${num(r.p, 2)} 離格式的 1～2 階很遠，GCI 可能太樂觀或太悲觀。`);
      msg.className = 'say' + (trust ? '' : ' bad');
      msg.textContent = ({ monotone: `如果繼續加密，結果大約會停在 ${num(r.ext, Math.abs(r.ext) < 10 ? 4 : 2)}。細網格的離散誤差估計在 ±${+(r.gci * 100).toPrecision(3)} % 左右。`, oscillatory: '結果一下多一下少，算得出 p，但不能拿來當誤差範圍。先確認每組都疊代到底，再加一組更細的。', divergent: '加密後變化反而變大，還沒進入可以外插的範圍。這時候不能報 GCI，要再加密，或檢查哪個區域沒解析到。', flat: '有兩組結果完全一樣，算不出階數。確認檔案沒有拿錯。' })[r.type] + (w.length ? ' ' + w.join('') : '');
    }
    function load(k) { const p = PRE[k]; dim = p.d; ds.set(dim); H.forEach((i, j) => { i.value = p.h[j]; }); F.forEach((i, j) => { i.value = +p.f[j].toFixed(5); }); note.textContent = p.note; calc(); }
    [...H, ...F].forEach(i => i.addEventListener('input', () => { note.textContent = ''; calc(); }));
    const tb = el('table', { class: 't' }, el('tr', {}, el('th', {}, '網格'), th, el('th', {}, '結果')), ['細', '中', '粗'].map((t, i) => el('tr', {}, el('th', {}, t), el('td', {}, H[i]), el('td', {}, F[i]))));
    host.append(el('div', { class: 'controls' }, seg('帶入範例', Object.entries(PRE).map(([a, b]) => [a, b.t]), 'nasa', load), ds), el('div', { class: 'lab-grid' }, el('div', {}, tb, note), ch), out, msg);
    load('nasa');
  };
})();
