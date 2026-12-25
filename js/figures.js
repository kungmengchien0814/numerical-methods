/* 觀念段落的示意圖。顏色全部用 css 變數，白天和黑板都能看；說明文字裡的 $…$ 和課文一樣會排成數學式。 */
(function () {
  'use strict';
  // 數學符號（斜體＋下標）、一般文字、箭頭
  const m = (x, y, s, sub, a, fill) => `<text class="m" x="${x}" y="${y}" text-anchor="${a || 'middle'}"${fill ? ` style="fill:${fill}"` : ''}>${s}${sub ? `<tspan class="sub${+sub ? ' n' : ''}" dy="5">${sub}</tspan>` : ''}</text>`;
  const t = (x, y, s, a, cls) => `<text${cls ? ` class="${cls}"` : ''} x="${x}" y="${y}" text-anchor="${a || 'middle'}">${s}</text>`;
  const arrow = (x1, y1, x2, y2, c, w) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (r, d) => `${(x2 - r * Math.cos(a) + d * Math.sin(a)).toFixed(1)} ${(y2 - r * Math.sin(a) - d * Math.cos(a)).toFixed(1)}`; return `<path d="M${x1} ${y1}L${p(8, 0)}" fill="none" stroke="${c}" stroke-width="${w || 2.5}"/><path d="M${x2} ${y2}L${p(9, 5)}L${p(9, -5)}Z" fill="${c}"/>`; };
  const line = (x1, y1, x2, y2, c, more) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" ${more || ''}/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const cell = (x, y, w, h, on, u) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--${on ? u + '-soft' : 'sheet-2'})" stroke="var(--${on ? u : 'rule'})" stroke-width="${on ? 2 : 1.2}"/>`;
  const size = (x1, x2, y, s) => line(x1, y, x2, y, 'var(--ink-2)') + line(x1, y - 5, x1, y + 5, 'var(--ink-2)') + line(x2, y - 5, x2, y + 5, 'var(--ink-2)') + m((x1 + x2) / 2, y + 18, s);
  const fig = (h, label, body, cap) => `<figure class="fig"><svg viewBox="0 0 340 ${h}" role="img" aria-label="${label}">${body}</svg><figcaption>${cap}</figcaption></figure>`;
  const INK = 'var(--ink)', INK2 = 'var(--ink-2)', FDM = 'var(--fdm)', FVM = 'var(--fvm)', FEM = 'var(--fem)', GRID = 'var(--rule)';
  const FIG = window.FIG = {};

  // 第 4 課：鋸齒波走一步，倍率 1 − 4r
  {
    const wave = (x0, A) => Array.from({ length: 7 }, (_, i) => [x0 + 21 * i, 88 - A * (i % 2 ? -1 : 1)]);
    const path = p => 'M' + p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L');
    const panel = (x0, r) => { const G = 1 - 4 * r, now = wave(x0, 24), nxt = wave(x0, 24 * G); return line(x0 - 6, 88, x0 + 132, 88, GRID) + `<path d="${path(now)}" fill="none" stroke="${INK2}" stroke-width="1.5" stroke-dasharray="5 4"/><path d="${path(nxt)}" fill="none" stroke="${FDM}" stroke-width="2.5" stroke-linejoin="round"/>` + nxt.map(q => dot(q[0], q[1].toFixed(1), 3.5, FDM)).join('') + t(x0 + 63, 24, `r = ${r}`) + t(x0 + 63, 154, `每步乘 ${G.toFixed(1).replace('-', '−')}`) + t(x0 + 63, 173, Math.abs(G) < 1 ? '越來越小' : '越來越大', 'middle', 's'); };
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
    const X = [20, 120, 220], lab = (x, s, w) => `<text x="${x}" y="30" text-anchor="middle"><tspan class="m">q</tspan><tspan class="sub m" dy="5">${s}</tspan><tspan dy="-5"> ${w}</tspan></text>`;
    FIG.cell = fig(182, '三個相連的格子，中間是正在記帳的 P，西鄰 W、東鄰 E。熱從西面流進 P，從東面流出。', cell(X[0], 46, 100, 84) + cell(X[2], 46, 100, 84) + cell(X[1], 46, 100, 84, true, 'fvm') + dot(70, 92, 4, INK2) + dot(170, 92, 5, FVM) + dot(270, 92, 4, INK2) + m(70, 118, 'T', 'W') + m(170, 118, 'T', 'P') + m(270, 118, 'T', 'E')
      + arrow(95, 66, 145, 66, FVM, 3) + arrow(195, 66, 245, 66, FVM, 3) + lab(120, 'w', '流進') + lab(220, 'e', '流出') + size(170, 270, 150, 'Δx'), '大寫的 W、P、E 是格子中心，小寫的 w、e 是格子之間的面。$q_e$ 是 P 格流出的，也是 E 格流進的，兩格共用。');
  }

  // 第 7 課：面上的值怎麼猜
  FIG.face = fig(206, 'P、E 兩格相鄰，流動往右。面上的值，中央差分取兩邊平均，一階迎風直接用上游 P 的值。', arrow(34, 22, 104, 22, INK, 2.5) + t(114, 27, '流動方向', 'start') + line(30, 176, 310, 176, INK2) + line(170, 44, 170, 176, INK2, 'stroke-dasharray="5 4"')
    + line(100, 142, 240, 66, FDM, 'stroke-width="2.5"') + line(100, 142, 170, 142, FVM, 'stroke-width="2.5"') + dot(100, 142, 5, INK) + dot(240, 66, 5, INK) + m(78, 140, 'ϕ', 'P') + m(262, 64, 'ϕ', 'E')
    + dot(170, 104, 7, FDM) + `<rect x="163.5" y="135.5" width="13" height="13" fill="${FVM}"/>` + t(186, 118, '中央：兩邊平均', 'start') + t(186, 147, '迎風：上游的值', 'start') + t(100, 196, '格子 P', 'middle', 's') + t(170, 196, '面 e', 'middle', 's') + t(240, 196, '格子 E', 'middle', 's'), '$\\phi_e$ 在面上，沒有存起來，只能猜。圓點是中央差分的猜法，方塊是一階迎風的猜法。');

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
    const mid = (a, b) => [0, 1].map(k => (P[k] + a[k] + b[k]) / 3), c1 = mid(V[1], V[2]), c2 = mid(V[2], V[0]), c3 = mid(V[0], V[1]), two = (c, i, dx) => m(c[0] + (dx || 0), c[1] - 2, 'L', i) + t(c[0] + (dx || 0), c[1] + 20, '= ' + L[i - 1]);
    FIG.area = fig(214, '三角形裡的一點把它分成三塊。和節點 1 相對的那塊占 0.4，和節點 2、節點 3 相對的各占 0.3。', tri(V[1], V[2], .3) + tri(V[2], V[0], .16) + tri(V[0], V[1], .06) + `<path d="M${V[0]}L${V[1]}L${V[2]}Z" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` + dot(P[0], P[1], 6, FEM)
      + two(c1, 1) + two(c2, 2, 2) + `<text x="${c3[0]}" y="${c3[1] + 5}" text-anchor="middle"><tspan class="m">L</tspan><tspan class="sub n" dy="5">3</tspan><tspan dy="-5"> = ${L[2]}</tspan></text>` + t(26, 196, '1') + t(320, 196, '2') + t(206, 15, '3'), '從圓點看，三角形分成三塊，每一塊對著一個節點。對著節點 1 的占四成，所以 $L_1=0.4$。三塊加起來一定是 1。');
  }
})();
