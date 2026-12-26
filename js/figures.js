/* 觀念段落和例題的示意圖。顏色全部用 css 變數，白天和黑板都能看；說明文字裡的 $…$ 和課文一樣會排成數學式。 */
(function () {
  'use strict';
  // 數學符號（斜體＋下標）、一般文字、箭頭
  const m = (x, y, s, sub, a, fill) => `<text class="m" x="${x}" y="${y}" text-anchor="${a || 'middle'}"${fill ? ` style="fill:${fill}"` : ''}>${s}${sub ? `<tspan class="sub${isNaN(sub) ? '' : ' n'}" dy="5">${sub}</tspan>` : ''}</text>`;
  const mix = (x, y, s, sub, rest, a) => `<text x="${x}" y="${y}" text-anchor="${a || 'middle'}"><tspan class="m">${s}</tspan><tspan class="sub ${isNaN(sub) ? 'm' : 'n'}" dy="5">${sub}</tspan><tspan dy="-5"> ${rest}</tspan></text>`;
  const t = (x, y, s, a, cls) => `<text${cls ? ` class="${cls}"` : ''} x="${x}" y="${y}" text-anchor="${a || 'middle'}">${s}</text>`;
  const arrow = (x1, y1, x2, y2, c, w) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (r, d) => `${(x2 - r * Math.cos(a) + d * Math.sin(a)).toFixed(1)} ${(y2 - r * Math.sin(a) - d * Math.cos(a)).toFixed(1)}`; return `<path d="M${x1} ${y1}L${p(8, 0)}" fill="none" stroke="${c}" stroke-width="${w || 2.5}"/><path d="M${x2} ${y2}L${p(9, 5)}L${p(9, -5)}Z" fill="${c}"/>`; };
  const line = (x1, y1, x2, y2, c, more) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" ${more || ''}/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const cell = (x, y, w, h, on, u) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--${on ? u + '-soft' : 'sheet-2'})" stroke="var(--${on ? u : 'rule'})" stroke-width="${on ? 2 : 1.2}"/>`;
  const bar = (x1, x2, y) => line(x1, y, x2, y, 'var(--ink-2)') + line(x1, y - 5, x1, y + 5, 'var(--ink-2)') + line(x2, y - 5, x2, y + 5, 'var(--ink-2)');
  const size = (x1, x2, y, s) => bar(x1, x2, y) + m((x1 + x2) / 2, y + 18, s), gap = (x1, x2, y, s) => bar(x1, x2, y) + t((x1 + x2) / 2, y + 18, s, 'middle', 's');
  const path = (q, c, more) => `<path d="M${q.map(v => v.map(k => +k.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${c}" stroke-linejoin="round" ${more || 'stroke-width="2.5"'}/>`, DASH = 'stroke-width="1.5" stroke-dasharray="5 4"';
  const box = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--${fill})" stroke="var(--rule)"/>`;
  const fig = (h, label, body, cap) => `<figure class="fig"><svg viewBox="0 0 340 ${h}" role="img" aria-label="${label}">${body}</svg><figcaption>${cap}</figcaption></figure>`;
  const INK = 'var(--ink)', INK2 = 'var(--ink-2)', FDM = 'var(--fdm)', FVM = 'var(--fvm)', FEM = 'var(--fem)', GRID = 'var(--rule)';
  const FIG = window.FIG = {};

  // 第 3 課例題：五個格點，再畫解出來的樣子。正確解 2 + 4x + 8x(1 − x) 是拋物線，控制點在 (0.5, 8)
  {
    const X = i => 34 + 68 * i, T = ['0', '1/4', '1/2', '3/4', '1'], tick = y => T.map((s, i) => t(X(i), y, s, 'middle', 's')).join('');
    FIG.rod = fig(84, '一條線上有五個格點。兩端已知，左邊是 2，右邊是 6；中間三點 u1、u2、u3 要算。', line(X(0), 44, X(4), 44, INK2) + [0, 1, 2, 3, 4].map(i => i % 4 ? `<circle cx="${X(i)}" cy="44" r="7" fill="var(--sheet)" stroke="${FDM}" stroke-width="2.5"/>` + m(X(i), 24, 'u', String(i)) : dot(X(i), 44, 7, INK) + mix(X(i), 24, 'u', String(i), '= ' + (i ? 6 : 2))).join('') + tick(76), '實心的是已知的溫度，空心的是要算的。下面是位置 $x$。');
    const Y = v => 172 - 20 * v, u = [2, 4.5, 6, 6.5, 6];
    FIG.rodSol = fig(204, '位置和溫度的圖。算出來的五點是 2、4.5、6、6.5、6，都在正確解的曲線上，也都在 2 到 6 的直線上方。', line(X(0), Y(0), X(4), Y(0), INK2) + tick(194) + line(X(0), Y(2), X(4), Y(6), INK2, 'stroke-width="1.5" stroke-dasharray="5 4"') + `<path d="M${X(0)} ${Y(2)}Q${X(2)} ${Y(8)} ${X(4)} ${Y(6)}" fill="none" stroke="${FDM}" stroke-width="2"/>`
      + u.map((v, i) => dot(X(i), Y(v), 5, FDM) + t(X(i), Y(v) - 12, v)).join('') + t(X(2) + 8, Y(4) + 20, '沒有發熱', 'start', 's'), '圓點是算出來的，實線是正確解，虛線是沒有發熱的時候。');
  }

  // 第 4 課：鋸齒波走一步，倍率 1 − 4r
  {
    const wave = (x0, A) => Array.from({ length: 7 }, (_, i) => [x0 + 21 * i, 88 - A * (i % 2 ? -1 : 1)]);
    const panel = (x0, r) => { const G = 1 - 4 * r, now = wave(x0, 24), nxt = wave(x0, 24 * G); return line(x0 - 6, 88, x0 + 132, 88, GRID) + path(now, INK2, DASH) + path(nxt, FDM) + nxt.map(q => dot(q[0], q[1].toFixed(1), 3.5, FDM)).join('') + t(x0 + 63, 24, `r = ${r}`) + t(x0 + 63, 154, `每步乘 ${G.toFixed(1).replace('-', '−')}`) + t(x0 + 63, 173, Math.abs(G) < 1 ? '越來越小' : '越來越大', 'middle', 's'); };
    FIG.saw = fig(182, '兩張鋸齒波的圖。r 是 0.4 時走一步變成負 0.6 倍，波變小；r 是 0.6 時變成負 1.4 倍，波變大。', panel(16, .4) + panel(198, .6), '虛線是現在，實線是下一步。兩邊都會上下翻轉，但左邊變小，右邊變大。');
  }

  // 第 5 課：五點公式
  {
    const X = [92, 170, 248], Y = [40, 118, 196], g = X.map(x => line(x, 8, x, 228, GRID)).join('') + Y.map(y => line(52, y, 288, y, GRID)).join('');
    const node = (x, y, s, on) => `<circle cx="${x}" cy="${y}" r="19" fill="var(--${on ? 'fdm' : 'fdm-soft'})" stroke="${FDM}" stroke-width="2"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" class="c"${on ? ' style="fill:var(--sheet)"' : ''}>${s}</text>`;
    FIG.five = fig(236, '五點公式的五個格點：中間的 P 乘負 4，東西南北四個鄰居各乘 1，相鄰兩點的距離是 h。', g + node(170, 40, '1') + node(92, 118, '1') + node(248, 118, '1') + node(170, 196, '1') + node(170, 118, '−4', true)
      + m(194, 26, 'w', 'N', 'start') + m(272, 104, 'w', 'E', 'start') + m(116, 104, 'w', 'W', 'start') + m(194, 218, 'w', 'S', 'start') + m(194, 104, 'w', 'P', 'start') + size(170, 248, 150, 'h'), '圈裡的數字是係數：四個鄰居各乘 1，自己乘 −4，加起來再除以 $h^2$。');
  }

  // 第 6 課：一格的帳
  {
    const X = [20, 120, 220];
    FIG.cell = fig(182, '三個相連的格子，中間是正在記帳的 P，西鄰 W、東鄰 E。熱從西面流進 P，從東面流出。', cell(X[0], 46, 100, 84) + cell(X[2], 46, 100, 84) + cell(X[1], 46, 100, 84, true, 'fvm') + dot(70, 92, 4, INK2) + dot(170, 92, 5, FVM) + dot(270, 92, 4, INK2) + m(70, 118, 'T', 'W') + m(170, 118, 'T', 'P') + m(270, 118, 'T', 'E')
      + arrow(95, 66, 145, 66, FVM, 3) + arrow(195, 66, 245, 66, FVM, 3) + mix(120, 30, 'q', 'w', '流進') + mix(220, 30, 'q', 'e', '流出') + size(170, 270, 150, 'Δx'), '大寫的 W、P、E 是格子中心，小寫的 w、e 是格子之間的面。$q_e$ 是 P 格流出的，也是 E 格流進的，兩格共用。');
  }

  // 第 7 課：面上的值怎麼猜。三種記號和顏色跟實驗裡的一樣
  const C1 = 'var(--c1)', C2 = 'var(--c2)', C3 = 'var(--c3)', sq = (x, y, r, c) => `<rect x="${(x - r).toFixed(1)}" y="${(y - r).toFixed(1)}" width="${2 * r}" height="${2 * r}" fill="${c}"/>`, di = (x, y, r, c) => `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z" fill="${c}"/>`;
  {
    const W = 56, P = 140, e = 182, E = 224, y = { W: 172, P: 136, E: 44 }, at = (x, k, a, dx, dy) => dot(x, y[k], 5, INK) + m(x + dx, y[k] + dy, 'ϕ', k, a), wall = [14, 98, 266].map(x => line(x, 178, x, 190, INK2)).join('');
    FIG.face = fig(214, 'W、P、E 三格排成一排，流動往右。P 和 E 中間的面 e 上，中央差分取 P 和 E 的平均，一階迎風直接用上游 P 的值，二階迎風順著 W 到 P 的斜率往前推。', arrow(34, 22, 104, 22, INK, 2.5) + t(114, 27, '流動方向', 'start') + line(14, 184, 266, 184, INK2) + wall + line(e, 44, e, 190, INK2, 'stroke-dasharray="5 4"')
      + line(P, y.P, E, y.E, C1, 'stroke-width="2.5"') + line(P, y.P, e, y.P, C2, 'stroke-width="2.5"') + line(W, y.W, e, 118, C3, 'stroke-width="2.5"') + at(W, 'W', 'end', -12, 3) + at(P, 'P', 'end', -8, -9) + at(E, 'E', 'start', 12, 3)
      + dot(e, 90, 7, C1) + sq(e, y.P, 6.5, C2) + di(e, 118, 9, C3) + t(e + 16, 95, '中央：兩邊平均', 'start') + t(e + 16, 122, '二階迎風：順著斜率', 'start') + t(e + 16, 141, '一階迎風：上游的值', 'start') + t(W, 206, '格子 W', 'middle', 's') + t(P, 206, '格子 P', 'middle', 's') + t(e, 206, '面 e', 'middle', 's') + t(E, 206, '格子 E', 'middle', 's'), '$\\phi_W$、$\\phi_P$、$\\phi_E$ 在格子中心，有存起來。$\\phi_e$ 在面上，沒有存，只能猜。');
  }

  // 第 9 課：交錯網格
  {
    const X = [44, 128, 212, 296], Y = [18, 106, 194], cx = i => (X[i] + X[i + 1]) / 2, cy = j => (Y[j] + Y[j + 1]) / 2; let g = '';
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) g += cell(X[i], Y[j], 84, 88);
    g += cell(X[1], Y[0], 84, 88, true, 'fvm');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) g += dot(cx(i), cy(j), 5, FVM);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) g += arrow(X[i] - 13, cy(j), X[i] + 13, cy(j), INK, 2.5);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) g += arrow(cx(i), Y[j] + 11, cx(i), Y[j] - 11, INK2, 2);
    FIG.stagger = fig(210, '三乘二個格子。壓力在格子中心，左右方向的速度在直的面上，上下方向的速度在橫的面上。', g + m(cx(1), cy(0) + 21, 'p', 'P') + m(cx(2), cy(0) + 21, 'p', 'E') + m(X[2] + 6, cy(0) - 12, 'u', 'e', 'start'), '圓點是壓力，存在格子中心；箭頭是速度，存在格子的面上。$u_e$ 夾在 $p_P$ 和 $p_E$ 中間，兩邊的壓力差直接推它。');
  }

  // 第 12 課：面積座標。圓點 = 0.4 × 節點 1 ＋ 0.3 × 節點 2 ＋ 0.3 × 節點 3
  {
    const V = [[40, 184], [306, 184], [206, 24]], L = [.4, .3, .3], P = [0, 1].map(k => L.reduce((s, l, i) => s + l * V[i][k], 0)), tri = (a, b, o) => `<path d="M${P}L${a}L${b}Z" fill="${FEM}" fill-opacity="${o}" stroke="${FEM}" stroke-width="1.5" stroke-linejoin="round"/>`;
    const mid = (a, b) => [0, 1].map(k => (P[k] + a[k] + b[k]) / 3), c1 = mid(V[1], V[2]), c2 = mid(V[2], V[0]), c3 = mid(V[0], V[1]), two = (c, i, dx) => m(c[0] + (dx || 0), c[1] - 2, 'L', String(i)) + t(c[0] + (dx || 0), c[1] + 20, '= ' + L[i - 1]);
    FIG.area = fig(214, '三角形裡的一點把它分成三塊。和節點 1 相對的那塊占 0.4，和節點 2、節點 3 相對的各占 0.3。', tri(V[1], V[2], .3) + tri(V[2], V[0], .16) + tri(V[0], V[1], .06) + `<path d="M${V[0]}L${V[1]}L${V[2]}Z" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` + dot(P[0], P[1], 6, FEM)
      + two(c1, 1) + two(c2, 2, 2) + mix(c3[0], c3[1] + 5, 'L', '3', '= ' + L[2]) + t(26, 196, '1') + t(320, 196, '2') + t(206, 15, '3'), '從圓點看，三角形分成三塊，每一塊對著一個節點。對著節點 1 的占四成，所以 $L_1=0.4$。三塊加起來一定是 1。');
  }

  // ---------- 例題的圖 ----------
  // 第 1 課：離理論值多遠
  {
    const X = v => 44 + (v - 56.91) * 75, P = [[56.91, '理論'], [57.63, '16 格'], [59.84, '8 格']];
    FIG.ruler = fig(128, 'f·Re 的數線。理論是 56.91，切 16 格得到 57.63，切 8 格得到 59.84。', line(20, 44, 320, 44, INK2) + P.map(([v, s], i) => dot(X(v), 44, 6, i ? FDM : INK) + t(X(v), 26, s) + t(X(v), 68, v)).join('')
      + bar(X(56.91), X(57.63), 90) + t(X(57.63) + 10, 95, '差 1.27 %', 'start', 's') + bar(X(56.91), X(59.84), 116) + t(X(59.84) + 10, 121, '差 5.15 %', 'start', 's'), '切細一倍，離理論的距離剩四分之一。');
  }

  // 第 4 課：步長夠小和太大，各走兩步
  {
    const start = [0, 0, 100, 0, 0], two = r => { let u = start; for (let k = 0; k < 2; k++) u = u.map((v, i) => i % 4 ? v + r * (u[i - 1] - 2 * v + u[i + 1]) : v); return u; };
    const panel = (x0, r) => { const u = two(r), X = i => x0 + 30 * i, Y = v => 104 - .24 * v, big = r > .5; return line(X(0) - 6, 104, X(4) + 6, 104, GRID) + path(start.map((v, i) => [X(i), Y(v)]), INK2, DASH) + path(u.map((v, i) => [X(i), Y(v)]), FDM) + u.map((v, i) => dot(X(i), Y(v).toFixed(1), 3.5, FDM)).join('')
      + [1, 2, 3].map(i => big && i === 2 ? t(X(i) + 10, Y(u[i]) + 5, u[i], 'start') : t(X(i), big ? Y(u[i]) + 19 : 123, String(u[i]).replace('-', '−'))).join('') + t(X(2), 16, `r = ${r}`); };
    FIG.twoSteps = fig(178, '兩張走兩步之後的溫度圖。r 是 0.25 時是 25、37.5、25 度，平順降溫；r 是 1 時是負 200、300、負 200 度，上下亂跳。', panel(22, .25) + panel(198, 1), '虛線是一開始，實線是走兩步之後，兩張圖的高度比例一樣。');
  }

  // 第 5 課、第 8 課：同一個方形，格點和格子各有三種
  {
    const X = i => 82 + 44 * i, Y = j => 14 + 44 * j, name = ['a', 'b', 'c']; let g = '', q = '';
    for (let i = 1; i < 4; i++) g += line(X(i), Y(0), X(i), Y(4), GRID) + line(X(0), Y(i), X(4), Y(i), GRID);
    g += `<rect x="${X(0)}" y="${Y(0)}" width="176" height="176" fill="none" stroke="${INK}" stroke-width="2"/>`;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const wall = !(i % 4 && j % 4), k = (i === 2) + (j === 2); g += wall ? dot(X(i), Y(j), 3.5, INK) : `<circle cx="${X(i)}" cy="${Y(j)}" r="14" fill="var(--${['sheet', 'fdm-soft', 'fdm'][k]})" stroke="${FDM}" stroke-width="2"/>` + m(X(i), Y(j) + 5, name[k], '', 'middle', k === 2 ? 'var(--sheet)' : ''); }
    FIG.nine = fig(204, '每邊切 4 格，內部有 9 個格點：四個角落是 a，四個邊上是 b，正中間是 c。牆上的格點都是 0。', g + t(270, 98, '牆上', 'start', 's') + t(270, 116, '都是 0', 'start', 's'), '同一個字母的格點，值一定一樣。');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const k = (i === 1) + (j === 1), x = 83 + 58 * i, y = 14 + 58 * j; q += box(x, y, 58, 58, ['sheet-2', 'fvm-soft', 'fvm'][k]) + m(x + 29, y + 34, name[k], '', 'middle', k === 2 ? 'var(--sheet)' : ''); }
    FIG.nineCell = fig(202, '每邊切 3 格，共 9 格：四個角落是 a，四個邊上是 b，正中間是 c，四周是牆。', q + `<rect x="83" y="14" width="174" height="174" fill="none" stroke="${INK}" stroke-width="4"/>` + t(270, 98, '四周', 'start', 's') + t(270, 116, '是牆', 'start', 's'), '字母是每一格的流速。角落那格有兩面靠牆，邊上那格有一面。');
  }

  // 第 6 課：兩段材料，各一格
  {
    const two = box(50, 40, 120, 78, 'sheet-2') + box(170, 40, 120, 78, 'fvm-soft'), wall = line(50, 36, 50, 122, INK, 'stroke-width="4"') + line(290, 36, 290, 122, INK, 'stroke-width="4"');
    FIG.twoCell = fig(162, '左右兩格，左格 k 是 10、右格 k 是 40，各寬 10 mm。左牆 100 度，右牆 0 度，熱往右流過三個面。', two + wall + t(50, 26, '100 度') + t(290, 26, '0 度') + t(110, 58, 'k = 10', 'middle', 's') + t(230, 58, 'k = 40', 'middle', 's') + m(110, 82, 'T', '1') + m(230, 82, 'T', '2') + dot(110, 102, 5, FVM) + dot(230, 102, 5, FVM)
      + [50, 170, 290].map(x => arrow(x - 22, 102, x + 22, 102, FVM, 3)).join('') + gap(50, 170, 138, '10 mm') + gap(170, 290, 138, '10 mm'), '三個箭頭就是三個面的通量。溫度存在格子中心。');
    const X = v => 50 + 12 * v, Y = T => 136 - 1.12 * T;
    FIG.twoProfile = fig(150, '溫度沿著棒子的變化：左端 100 度，交界 20 度，右端 0 度。算出來的兩點 60 度和 10 度都在線上。', box(50, 14, 120, 122, 'sheet-2') + box(170, 14, 120, 122, 'fvm-soft') + path([[X(0), Y(100)], [X(10), Y(20)], [X(20), Y(0)]], INK) + dot(X(5), Y(60), 5, FVM) + dot(X(15), Y(10), 5, FVM)
      + t(42, 29, '100', 'end') + t(X(5) + 10, Y(60) - 2, '60 度', 'start') + dot(X(10), Y(20), 3.5, INK) + t(X(10) + 8, Y(20) - 22, '交界 20 度', 'start', 's') + t(X(15), Y(10) - 11, '10 度') + t(298, 141, '0', 'start') + t(110, 126, 'k = 10', 'middle', 's') + t(230, 34, 'k = 40', 'middle', 's'), '線是正確的溫度，兩點是算出來的。比較不導熱的那段，降得比較陡。');
  }

  // 第 7 課：左鄰居 0、右鄰居 1，中間猜多少。正確解 (e^(4s) − 1)/(e^8 − 1)，s 是離左鄰居幾格
  {
    const X = s => 60 + 110 * s, Y = v => 112 - 80 * v, ex = Array.from({ length: 41 }, (_, i) => [X(i / 20), Y((Math.exp(i / 5) - 1) / (Math.exp(8) - 1))]), key = (y, mark, s) => mark + t(62, y + 5, s, 'start');
    FIG.guess = fig(176, '左鄰居是 0、右鄰居是 1。中央差分猜負 0.5，一階迎風猜 0.167，正確是 0.018。', line(40, 112, 300, 112, GRID) + path([[X(0), Y(0)], [X(1), Y(-.5)], [X(2), Y(1)]], C1, DASH) + path([[X(0), Y(0)], [X(1), Y(1 / 6)], [X(2), Y(1)]], C2, DASH) + path(ex, INK) + dot(X(0), Y(0), 5, INK) + dot(X(2), Y(1), 5, INK) + dot(X(1), Y(-.5), 6, C1) + sq(X(1), Y(1 / 6), 6, C2)
      + key(18, line(36, 18, 54, 18, INK, 'stroke-width="2"'), '正確 0.018') + key(40, sq(45, 40, 6, C2), '一階迎風 0.167') + key(62, dot(45, 62, 6, C1), '中央 −0.5') + t(60, 134, '左鄰居', 'middle', 's') + t(170, 172, '這一格', 'middle', 's') + t(280, 134, '右鄰居', 'middle', 's'), '實線是正確解。中央差分跑到負的，一階迎風太高。');
  }

  // 第 9 課：三格的管子
  {
    const X = [40, 130, 220, 310];
    FIG.simple3 = fig(136, '一排三格 A、B、C。入口流速 1，A 和 B 中間 0.8，B 和 C 中間 0.9，C 的壓力固定。', X.slice(0, 3).map((x, i) => box(x, 44, 90, 78, i < 2 ? 'fvm-soft' : 'sheet-2') + t(x + 45, 66, 'ABC'[i]) + dot(x + 45, 88, 5, FVM)).join('') + [[40, '1'], [130, '0.8'], [220, '0.9']].map(([x, s]) => arrow(x - 16, 88, x + 16, 88, INK, 2.5) + t(x, 34, s)).join('') + t(265, 112, '壓力固定', 'middle', 's'), '箭頭上是用猜的壓力算出的流速，圓點是壓力。');
  }

  // 第 10 課：兩頂不一樣寬的帳篷，和解出來的折線。正確解 4x(1 − x)，控制點在 (0.5, 2)
  {
    const X = v => 30 + 280 * v, N = [0, .25, .5, 1], tick = y => N.map(v => t(X(v), y, v, 'middle', 's')).join(''), tent = (a, b, c) => `<path d="M${X(a)} 104L${X(b)} 34L${X(c)} 104Z" fill="${FEM}" fill-opacity=".14" stroke="${FEM}" stroke-width="2" stroke-linejoin="round"/>`;
    FIG.tents = fig(164, '兩頂帳篷。第一頂從 0 到 0.5，尖端在 0.25；第二頂從 0.25 到 1，尖端在 0.5。', tent(0, .25, .5) + tent(.25, .5, 1) + line(X(0), 104, X(1), 104, INK2) + m(X(.25), 25, 'φ', '1') + m(X(.5), 25, 'φ', '2') + tick(122) + gap(X(0), X(.25), 138, '第 1 段') + gap(X(.25), X(.5), 138, '第 2 段') + gap(X(.5), X(1), 138, '第 3 段'), '每頂帳篷在自己的節點是 1，在其他節點是 0。');
    const Y = v => 128 - 96 * v, U = [0, .75, 1, 0];
    FIG.polyline = fig(156, '算出來的折線經過 0.75 和 1，正確解是拋物線。兩者在節點重合，在 0.75 那裡差 0.25。', line(X(0), 128, X(1), 128, INK2) + tick(148) + `<path d="M${X(0)} ${Y(0)}Q${X(.5)} ${Y(2)} ${X(1)} ${Y(0)}" fill="none" stroke="${INK2}" ${DASH}/>` + path(N.map((v, i) => [X(v), Y(U[i])]), FEM) + N.map((v, i) => dot(X(v), Y(U[i]), 5, FEM)).join('') + t(X(.25) - 10, Y(.75) - 4, '0.75', 'end') + t(X(.5), Y(1) - 11, '1')
      + line(X(.75), Y(.75), X(.75), Y(.5), INK, 'stroke-width="2"') + t(X(.75) + 6, Y(.75) - 10, '差 0.25', 'start', 's'), '實線是算出來的折線，虛線是正確解。');
  }

  // 第 11 課：三個元素、四個節點
  {
    const X = [34, 104, 174, 314];
    FIG.bars = fig(112, '三個元素接成一根棒子，節點 1 到 4。k/h 依序是 2、4、2。左端 100 度，右端 0 度。', [2, 4, 2].map((v, i) => box(X[i], 48, X[i + 1] - X[i], 26, i === 1 ? 'fem-soft' : 'sheet-2') + t((X[i] + X[i + 1]) / 2, 36, 'k/h = ' + v) + t((X[i] + X[i + 1]) / 2, 66, '元素 ' + (i + 1), 'middle', 's')).join('') + X.map((x, i) => `<circle cx="${x}" cy="61" r="11" fill="var(--sheet)" stroke="${FEM}" stroke-width="2"/>` + t(x, 66, i + 1) + t(x, 98, ['100 度', '？', '？', '0 度'][i])).join(''), '圓圈是節點。元素 2 又短又導熱，$k/h$ 最大。');
  }

  // 第 12 課：直角三角形的座標和面積座標
  {
    const V = [[70, 144], [286, 144], [70, 36]], P = [124, 90], tri = (a, b, o) => `<path d="M${P}L${a}L${b}Z" fill="${FEM}" fill-opacity="${o}" stroke="${FEM}" stroke-width="1.5" stroke-linejoin="round"/>`, edge = f => `<path d="M${V[0]}L${V[1]}L${V[2]}Z" fill="${f}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
    const lab = (a, b, c) => t(70, 165, a) + t(286, 165, b) + t(80, 34, c, 'start');
    FIG.tri = fig(172, '直角三角形，節點 1 在 (0, 0)，節點 2 在 (4, 0)，節點 3 在 (0, 2)。', edge('var(--fem-soft)') + V.map(v => dot(v[0], v[1], 5, FEM)).join('') + lab('1：(0, 0)', '2：(4, 0)', '3：(0, 2)'), '節點照逆時針編號。');
    FIG.triPoint = fig(172, '同一個三角形，點 (1, 1) 把它分成三塊：對著節點 1 的占 0.25，對著節點 2 的占 0.25，對著節點 3 的占 0.5。', tri(V[1], V[2], .16) + tri(V[2], V[0], .16) + tri(V[0], V[1], .3) + edge('none') + dot(P[0], P[1], 6, FEM) + line(166, 90, 196, 66, INK2) + mix(200, 66, 'L', '1', '= 0.25', 'start') + m(88, 88, 'L', '2') + t(90, 106, '0.25') + mix(160, 134, 'L', '3', '= 0.5') + lab('值 2', '值 6', '值 4'), '每一塊占的比例，就是對面那個節點的權重。');
  }

  // 第 14 課：結果對格距平方畫，是一條直線
  {
    const X = v => 44 + 16.2 * v, Y = f => 158 - 7.6 * (f - 100), P = [[1, 101, '細 101'], [4, 104, '中 104'], [16, 116, '粗 116']];
    FIG.extrap = fig(198, '壓降對格距的平方畫圖。三點 101、104、116 在一條直線上，延長到格距是 0 的地方是 100。', line(44, 174, 316, 174, INK2) + line(44, 24, 44, 174, INK2) + path([[X(0), Y(100)], [X(16), Y(116)]], INK2, DASH) + P.map(([h, f, s], i) => dot(X(h), Y(f), 5, INK) + t(X(h) + (i === 2 ? -10 : 9), Y(f) + (i === 2 ? 0 : 13), s, i === 2 ? 'end' : 'start') + line(X(h), 170, X(h), 178, INK2) + t(X(h), 193, h, 'middle', 's')).join('') + `<circle cx="${X(0)}" cy="${Y(100)}" r="5" fill="var(--sheet)" stroke="${INK}" stroke-width="2"/>` + t(X(0) - 9, Y(100) + 5, '100', 'end') + t(44, 16, '壓降（Pa）', 'middle', 's'), '橫軸是格距的平方（最細的當作 1）。虛線延長到 0，就是無限細的答案。');
  }

  // 第 15 課：入口段和完全發展
  {
    const y0 = 34, y1 = 104, yc = 69, U = [-26, -13, 0, 13, 26];
    FIG.pipe = fig(172, '一根圓管。左邊均勻流進來，經過 20 mm 的入口段，速度變成中間快、牆邊慢的拋物線。管子全長 500 mm。', box(30, y0, 290, 70, 'sheet-2') + line(30, y0, 320, y0, INK, 'stroke-width="3"') + line(30, y1, 320, y1, INK, 'stroke-width="3"') + `<path d="M36 ${y0}Q70 ${yc} 150 ${yc}M36 ${y1}Q70 ${yc} 150 ${yc}" fill="none" stroke="${INK2}" ${DASH}/>`
      + U.map(d => arrow(34, yc + d, 62, yc + d, INK, 2)).join('') + U.map(d => arrow(210, yc + d, 210 + 56 * (1 - (d / 35) ** 2), yc + d, INK, 2)).join('') + `<path d="M210 ${y0}Q322 ${yc} 210 ${y1}" fill="none" stroke="${INK2}" stroke-width="1.5"/>` + gap(30, 150, 120, '入口段 20 mm') + gap(30, 320, 148, '全長 500 mm'), '沒有照比例畫。過了入口段，速度分布就不再變。');
  }
})();
