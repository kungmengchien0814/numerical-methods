/* 畫面共用零件：控制項、折線圖、截面圖 */
(function () {
  'use strict';
  const UI = window.UI = {};

  UI.el = function (tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null) e.append(c);
    return e;
  };
  const el = UI.el;

  // ---------- 數字 ----------
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = n => String(n).split('').map(c => SUP[c]).join('');
  UI.num = function (v, d) {
    if (!isFinite(v)) return '算不出來';
    const a = Math.abs(v);
    if (a !== 0 && (a < 1e-3 || a >= 1e5)) {
      let e = Math.floor(Math.log10(a)), m = v / 10 ** e;
      if (Math.abs(+m.toFixed(1)) >= 10) { m /= 10; e++; }
      return m.toFixed(1).replace('-', '−') + '×10' + sup(e);
    }
    return v.toFixed(d == null ? (a >= 100 ? 1 : a >= 1 ? 2 : 4) : d).replace('-', '−');
  };
  UI.pct = v => (Math.abs(v) >= 1e4 ? '超過 10000' : UI.num(v, Math.abs(v) < 0.1 ? 3 : Math.abs(v) < 10 ? 2 : 1)) + ' %';

  // ---------- 控制項 ----------
  UI.slider = function (label, o) {
    const out = el('output'), fmt = o.fmt || (v => v);
    const inp = el('input', { type: 'range', min: o.min, max: o.max, step: o.step || 1, value: o.value, 'aria-label': label });
    const show = () => { out.textContent = fmt(+inp.value); inp.setAttribute('aria-valuetext', fmt(+inp.value)); };
    inp.addEventListener('input', () => { show(); o.on(+inp.value); });
    show();
    const box = el('label', { class: 'ctl' }, el('span', { class: 'lab-t' }, el('span', {}, label), out), inp);
    box.set = v => { inp.value = v; show(); };
    box.get = () => +inp.value;
    return box;
  };
  let segId = 0;
  UI.seg = function (label, items, value, on) {
    const name = 'seg' + (++segId), g = el('span', { class: 'seg', role: 'radiogroup', 'aria-label': label });
    for (const [v, t] of items) {
      const i = el('input', { type: 'radio', name, value: v, checked: v === value });
      i.addEventListener('change', () => on(v));
      g.append(el('label', {}, i, el('span', {}, t)));
    }
    const box = el('div', { class: 'seg-wrap' }, el('span', { class: 'seg-t' }, label), g);
    box.set = v => { for (const i of g.querySelectorAll('input')) i.checked = i.value === v; };
    return box;
  };
  UI.btn = (t, on, quiet) => el('button', { type: 'button', class: 'btn' + (quiet ? ' quiet' : ''), onclick: on }, t);
  UI.reads = function (items) {
    const box = el('div', { class: 'reads' }), v = {};
    for (const [k, label] of items) { v[k] = el('div', { class: 'v' }, '—'); box.append(el('div', {}, el('div', { class: 'k' }, label), v[k])); }
    box.set = o => { for (const k in o) v[k].textContent = o[k]; };
    return box;
  };

  // 反覆執行；離開頁面或按停止時結束
  UI.loop = function (fn, ms) {
    let t = null;
    const api = {
      get on() { return t !== null; },
      start() { if (t === null) t = setInterval(() => { if (fn() === false) api.stop(); }, ms || 40); if (api.change) api.change(true); },
      stop() { if (t !== null) clearInterval(t); t = null; if (api.change) api.change(false); },
      toggle() { t === null ? api.start() : api.stop(); }
    };
    return api;
  };

  // ---------- 折線圖 ----------
  function niceTicks(a, b, n) {
    const span = b - a || 1, raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
    const st = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p, out = [];
    for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-9; v += st) out.push(Math.abs(v) < st * 1e-9 ? 0 : v);
    return { ticks: out, dec: Math.max(0, -Math.floor(Math.log10(st) + 1e-9)) };
  }
  function logTicks(a, b, n) {
    const lo = Math.ceil(Math.log10(a) - 1e-9), hi = Math.floor(Math.log10(b) + 1e-9), st = Math.max(1, Math.ceil((hi - lo + 1) / n)), out = [];
    for (let k = lo; k <= hi; k += st) out.push(10 ** k);
    if (out.length < 2) for (const m of [2, 5]) for (let k = lo - 1; k <= hi; k++) { const v = m * 10 ** k; if (v >= a && v <= b) out.push(v); }
    return out.sort((x, y) => x - y);
  }
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  UI.chart = function (title, height) {
    const fig = el('figure', { class: 'chart' }), cap = el('figcaption', {}, title), leg = el('div', { class: 'legend' }), box = el('div', { style: 'position:relative' });
    const tip = el('div', { class: 'tip', hidden: true }), tblBody = el('div'), tbl = el('details', { class: 'tbl' }, el('summary', {}, '看數據'), tblBody);
    fig.append(cap, leg, box, tbl); box.append(tip);
    let o = null, svg = null, geo = null;
    const H = height || 270;
    const mk = (k, x, y, r, a) => k === 'sq' ? `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" ${a}/>` : k === 'di' ? `<path d="M${x} ${y - r * 1.45}L${x + r * 1.45} ${y}L${x} ${y + r * 1.45}L${x - r * 1.45} ${y}Z" ${a}/>` : `<circle cx="${x}" cy="${y}" r="${r}" ${a}/>`; // 記號：圓、方 sq、菱形 di

    function draw() {
      if (!o) return;
      const W = Math.max(260, box.clientWidth || 420), S = o.series.filter(s => s.x.length);
      const lx = o.x.log, ly = o.y.log;
      const vals = (k, lg) => S.flatMap(s => Array.from(s[k])).filter(v => isFinite(v) && (!lg || v > 0));
      const range = (ax, k, lg) => {
        const v = vals(k, lg);
        let a = ax.min != null ? ax.min : v.length ? Math.min(...v) : (lg ? 1e-3 : 0), b = ax.max != null ? ax.max : v.length ? Math.max(...v) : 1;
        if (lg) { a = Math.max(a, 1e-18); if (ax.min == null) a = 10 ** (Math.floor(Math.log10(a) * 2) / 2); if (ax.max == null) b = 10 ** (Math.ceil(Math.log10(b) * 2) / 2); if (b <= a) b = a * 10; }
        else { if (b - a < 1e-12) { a -= .5; b += .5; } const pad = (b - a) * .06; if (ax.min == null) a -= pad; if (ax.max == null) b += pad; }
        return [a, b];
      };
      const [x0, x1] = range(o.x, 'x', lx), [y0, y1] = range(o.y, 'y', ly);
      const m = { l: 54, r: 14, t: 24, b: 44 }, w = W - m.l - m.r, h = H - m.t - m.b;
      const T = (v, a, b, lg) => lg ? (Math.log10(v) - Math.log10(a)) / (Math.log10(b) - Math.log10(a)) : (v - a) / (b - a);
      const X = v => m.l + T(v, x0, x1, lx) * w, Y = v => m.t + (1 - T(v, y0, y1, ly)) * h;
      const Yc = v => Math.max(m.t - 6, Math.min(m.t + h + 6, Y(v)));
      const tk = (a, b, lg, n) => {
        if (lg) return logTicks(a, b, n).map(v => { const e = Math.log10(v), k = Math.round(e); return [v, Math.abs(e - k) < 1e-6 ? (k >= 0 && k <= 3 ? String(10 ** k) : '10' + sup(k)) : String(+v.toPrecision(1))]; });
        const t = niceTicks(a, b, n); return t.ticks.map(v => [v, v.toFixed(t.dec).replace('-', '−')]);
      };
      let g = '';
      for (const [v, t] of tk(y0, y1, ly, 5)) g += `<line x1="${m.l}" x2="${m.l + w}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text class="tick" x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${t}</text>`;
      for (const [v, t] of tk(x0, x1, lx, W < 420 ? 4 : 6)) g += `<text class="tick" x="${X(v)}" y="${m.t + h + 18}" text-anchor="middle">${t}</text><line x1="${X(v)}" x2="${X(v)}" y1="${m.t + h}" y2="${m.t + h + 4}" stroke="var(--rule)"/>`;
      g += `<line x1="${m.l}" x2="${m.l + w}" y1="${m.t + h}" y2="${m.t + h}" stroke="var(--ink-2)"/>`;
      g += `<text x="${m.l + w}" y="${H - 6}" text-anchor="end">${esc(o.x.label)}</text><text x="${m.l - 46}" y="13">${esc(o.y.label)}</text>`;
      for (const r of o.refs || []) {
        if (r.y != null && r.y >= y0 && r.y <= y1) g += `<line x1="${m.l}" x2="${m.l + w}" y1="${Y(r.y)}" y2="${Y(r.y)}" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${r.left ? m.l + 6 : m.l + w}" y="${Y(r.y) + (r.below ? 16 : -6)}" text-anchor="${r.left ? 'start' : 'end'}">${esc(r.label)}</text>`;
        if (r.x != null && r.x >= x0 && r.x <= x1) { const end = X(r.x) > m.l + w * .7; g += `<line x1="${X(r.x)}" x2="${X(r.x)}" y1="${m.t}" y2="${m.t + h}" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${X(r.x) + (end ? -6 : 6)}" y="${m.t + 12}" text-anchor="${end ? 'end' : 'start'}">${esc(r.label)}</text>`; }
      }
      for (const s of S) {
        const c = `var(--${s.color})`;
        if (s.line !== false) {
          let d = '', pen = false;
          for (let i = 0; i < s.x.length; i++) {
            const v = s.y[i];
            if (!isFinite(v) || (ly && v <= 0)) { pen = false; continue; }
            const yy = Math.max(-4000, Math.min(4000, Y(v)));
            if (s.step) { const half = (s.x[1] - s.x[0]) / 2; d += `${pen ? 'L' : 'M'}${X(s.x[i] - half).toFixed(1)} ${yy.toFixed(1)}L${X(s.x[i] + half).toFixed(1)} ${yy.toFixed(1)}`; }
            else d += `${pen ? 'L' : 'M'}${X(s.x[i]).toFixed(1)} ${yy.toFixed(1)}`;
            pen = true;
          }
          g += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${s.width || 2}" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ' stroke-dasharray="6 5"' : ''} clip-path="url(#${clip})"/>`;
        }
        if (s.dots) {
          const on = [...s.x.keys()].filter(i => s.x[i] >= x0 && s.x[i] <= x1), ring = on.length > 45 ? 0 : 1.5;
          for (const i of on) { const v = s.y[i]; if (isFinite(v) && (!ly || v > 0) && v >= y0 && v <= y1) g += mk(s.mark, X(s.x[i]), Y(v), s.r || 4, `fill="${c}" stroke="var(--sheet-2)" stroke-width="${ring}"`); }
        }
      }
      const html = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(cap.textContent)}"><defs><clipPath id="${clip}"><rect x="${m.l}" y="${m.t - 2}" width="${w}" height="${h + 3}"/></clipPath></defs>${g}<line class="hair" y1="${m.t}" y2="${m.t + h}" stroke="var(--ink-2)" visibility="hidden"/></svg>`;
      if (svg) svg.remove();
      box.insertAdjacentHTML('afterbegin', html);
      svg = box.querySelector('svg');
      geo = { X, Y: Yc, S, m, w, W, h, x0, x1 };
      const many = o.series.length > 1;
      leg.hidden = !many;
      leg.innerHTML = many ? o.series.map(s => s.mark ? `<span><svg viewBox="0 0 24 12" aria-hidden="true"><line x1="0" x2="24" y1="6" y2="6" stroke="var(--${s.color})" stroke-width="2.5"/>${mk(s.mark, 12, 6, 4, `fill="var(--${s.color})"`)}</svg>${esc(s.name)}</span>` : `<span><i class="${s.line === false ? 'dot' : s.dash ? 'dash' : ''}" style="${s.line === false ? 'background' : 'border-color'}:var(--${s.color})"></i>${esc(s.name)}</span>`).join('') : '';
      if (tbl.open) table();
    }
    const clip = 'c' + Math.random().toString(36).slice(2, 9);

    function table() {
      const S = o.series.filter(s => s.x.length);
      tblBody.innerHTML = S.map(s => {
        const st = Math.max(1, Math.ceil(s.x.length / 40)), idx = Array.from(s.x.keys ? s.x.keys() : s.x, (_, i) => i).filter(i => i % st === 0 || i === s.x.length - 1);
        return `<table><tr><th>${esc(o.x.label)}</th><th>${esc(s.name)}</th></tr>${idx.map(i => `<tr><td>${UI.num(s.x[i])}</td><td>${UI.num(s.y[i])}</td></tr>`).join('')}</table>`;
      }).join('<br>');
    }
    tbl.addEventListener('toggle', () => { if (tbl.open && o) table(); });

    box.addEventListener('pointermove', ev => {
      if (!geo || !geo.S.length) return;
      const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * geo.W;
      if (px < geo.m.l - 4 || px > geo.m.l + geo.w + 4) return hide();
      let best = null, bd = 1e9;
      for (const s of geo.S) for (let i = 0; i < s.x.length; i++) { const d = Math.abs(geo.X(s.x[i]) - px); if (d < bd && isFinite(s.y[i]) && s.x[i] >= geo.x0 && s.x[i] <= geo.x1) { bd = d; best = s.x[i]; } }
      if (best == null) return hide();
      const rows = geo.S.map(s => { let k = -1, kd = Infinity; for (let i = 0; i < s.x.length; i++) { const d = Math.abs(geo.X(s.x[i]) - geo.X(best)); if (d < kd) { kd = d; k = i; } } return kd < 6 ? `${esc(s.name)}　${UI.num(s.y[k])}` : null; }).filter(Boolean);
      tip.innerHTML = `${esc(o.x.short || o.x.label)} ${UI.num(best)}<br>${rows.join('<br>')}`;
      tip.hidden = false;
      const hx = geo.X(best) / geo.W * r.width, tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(r.width - tw, hx + 12 + tw > r.width ? hx - tw - 12 : hx + 12)) + 'px';
      tip.style.top = '26px';
      const hr = svg.querySelector('.hair'); hr.setAttribute('x1', geo.X(best)); hr.setAttribute('x2', geo.X(best)); hr.setAttribute('visibility', 'visible');
    });
    const hide = () => { tip.hidden = true; if (svg) svg.querySelector('.hair').setAttribute('visibility', 'hidden'); };
    box.addEventListener('pointerleave', hide);
    let lastW = 0;
    new ResizeObserver(() => { if (Math.abs(box.clientWidth - lastW) > 2) { lastW = box.clientWidth; draw(); } }).observe(box);
    fig.set = opts => { o = opts; if (opts.title) cap.textContent = opts.title; draw(); };
    return fig;
  };

  // ---------- 截面圖（canvas） ----------
  // 流速圖的顏色說明；黑板模式的色階會反過來，所以用同一組變數畫
  UI.scale = () => el('div', { class: 'scale', role: 'img', 'aria-label': '顏色說明：左端流得慢，右端流得快' }, el('span', {}, '慢'), el('i'), el('span', {}, '快'));

  let ramp = null;
  UI.resetRamp = () => { ramp = null; };
  function colors() {
    if (ramp) return ramp;
    const cs = getComputedStyle(document.documentElement), hex = k => cs.getPropertyValue(k).trim();
    const c = [0, 1, 2, 3, 4, 5, 6].map(i => { const h = hex('--f' + i); return [1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16)); });
    ramp = { c, ink: hex('--ink'), ink2: hex('--ink-2'), sheet: hex('--sheet'), rule: hex('--rule'), fdm: hex('--fdm'), fvm: hex('--fvm'), fem: hex('--fem') };
    return ramp;
  }
  UI.shade = function (t) {
    const c = colors().c, v = Math.max(0, Math.min(1, t)) * 6, i = Math.min(5, Math.floor(v)), f = v - i;
    return `rgb(${[0, 1, 2].map(k => Math.round(c[i][k] + (c[i + 1][k] - c[i][k]) * f)).join(',')})`;
  };
  UI.canvas = function (cv, ratio) {
    const W = cv.clientWidth || 240, H = W * (ratio || 1), d = Math.min(3, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    if (ratio) cv.style.height = H + 'px';
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    return { g, W, H, c: colors() };
  };
  const WMAX = 0.0737;

  // 差分：值在格點上
  UI.drawNodes = function (cv, st) {
    const { g, W, c } = UI.canvas(cv), p = Math.min(9, W * .03), s = (W - 2 * p) / st.N, m = st.N + 1;
    g.strokeStyle = c.rule; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i <= st.N; i++) { const q = p + i * s; g.moveTo(q, p); g.lineTo(q, W - p); g.moveTo(p, q); g.lineTo(W - p, q); }
    g.stroke();
    const r = Math.max(1.6, Math.min(8, s * .36));
    for (let j = 0; j <= st.N; j++) for (let i = 0; i <= st.N; i++) {
      const wall = i === 0 || j === 0 || i === st.N || j === st.N;
      g.beginPath(); g.arc(p + i * s, W - p - j * s, wall ? Math.min(r, 3) : r, 0, 7);
      g.fillStyle = wall ? c.ink2 : UI.shade(.12 + .88 * st.w[j * m + i] / WMAX); g.fill();
    }
    g.strokeStyle = c.ink; g.lineWidth = 2; g.strokeRect(p, p, W - 2 * p, W - 2 * p);
  };
  // 體積：值屬於整個格子
  UI.drawCells = function (cv, st, pick) {
    const { g, W, c } = UI.canvas(cv), p = Math.min(9, W * .03), s = (W - 2 * p) / st.N, gap = s > 9 ? 1 : .5;
    for (let j = 0; j < st.N; j++) for (let i = 0; i < st.N; i++) { g.fillStyle = UI.shade(st.w[j * st.N + i] / WMAX); g.fillRect(p + i * s + gap / 2, W - p - (j + 1) * s + gap / 2, s - gap, s - gap); }
    g.strokeStyle = c.ink; g.lineWidth = 2; g.strokeRect(p, p, W - 2 * p, W - 2 * p);
    if (pick) { g.strokeStyle = c.fvm; g.lineWidth = 3; g.strokeRect(p + pick[0] * s, W - p - (pick[1] + 1) * s, s, s); }
    return { p, s };
  };
  // 元素：值在三角形的角上，裡面內插
  UI.drawTri = function (cv, mesh, w, scale, wmax) {
    const { g, W, c } = UI.canvas(cv), p = Math.min(9, W * .03), k = (W - 2 * p) * (scale || 1), X = v => W / 2 + v * k, Y = v => W / 2 - v * k;
    g.lineWidth = mesh.tri.length > 2500 ? .4 : .8; g.lineJoin = 'round';
    for (const t of mesh.tri) {
      const [a, b, d] = t.map(i => mesh.pts[i]);
      g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.lineTo(X(d[0]), Y(d[1])); g.closePath();
      g.fillStyle = UI.shade((w[t[0]] + w[t[1]] + w[t[2]]) / 3 / (wmax || WMAX)); g.fill(); g.strokeStyle = c.sheet; g.stroke();
    }
    g.beginPath();
    for (let i = mesh.boundary; i < mesh.pts.length; i++) { const q = mesh.pts[i]; i === mesh.boundary ? g.moveTo(X(q[0]), Y(q[1])) : g.lineTo(X(q[0]), Y(q[1])); }
    g.closePath(); g.strokeStyle = c.ink; g.lineWidth = 2; g.stroke();
  };

  // 手機上放不下的式子：寬很多就在等號或加號後面換行，只寬一點就縮小字
  UI.fit = function (root) {
    for (const e of root.querySelectorAll('.eq')) {
      e.classList.remove('fold'); e.style.fontSize = '';
      let k = e.clientWidth / e.scrollWidth;
      if (k < .85) { e.classList.add('fold'); k = e.clientWidth / e.scrollWidth; }
      if (k < 1) e.style.fontSize = Math.max(80, k * 98) + '%';
    }
    for (const e of root.querySelectorAll('.q .katex, .steps .katex')) { // 題目、解法和例題裡的
      if (e.closest('.eq')) continue;
      const box = e.closest('p, li, td, figcaption, .fb'), nb = e.closest('.nb'), W = box ? box.clientWidth : 0;
      if (!W) continue;
      e.style.fontSize = '';
      if (nb) { nb.classList.remove('fold'); if (nb.offsetWidth > W) nb.classList.add('fold'); }
      const w = Math.max(...[...e.querySelectorAll('.katex-base')].map(b => b.offsetWidth));
      if (w > W) e.style.fontSize = 110 * W / w + '%'; // 平常是 112 %
    }
  };

  // ---------- 數學式：$…$ 行內、$$…$$ 獨立一行 ----------
  UI.math = function (s) {
    const r = (t, d) => window.katex.renderToString(t, { displayMode: d, throwOnError: false, strict: false });
    s = s.replace(/(\d) (?=(%|度|秒|mm|m\/s|m²|Pa|kW|W\/|kg\/|m[，。、；：])(?![a-z]))/g, '$1\u00a0') // 數字和單位不要拆到兩行
      .replace(/([一-龥]{3}[。？！：；」）]*)(?=<\/(?:p|li|figcaption)>|$)/g, '<span class="nb">$1</span>'); // 段落最後三個字綁在一起，不要只剩一個字掉到最後一行
    return s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => `<div class="eq">${r(t, true)}</div>`)
      .replace(/\$([^$\n]+?)\$( (?:%|度|秒|[a-zA-Zμ°][\w²³·/()μ°]*))?([，。、；：）」？！,.;:)?!]*)/g, (_, t, u = '', p) => { // 標點和單位（例如 $\rho=1000$ kg/m³）跟著式子，不要掉到下一行
        const nb = (t, p) => t.length + p.length < 34 ? `<span class="nb">${r(t, false)}${p}</span>` : r(t, false) + p;
        return u && !/\d$/.test(t) ? nb(t, '') + u + p : nb(t, u + p);
      });
  };
})();
