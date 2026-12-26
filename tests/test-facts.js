/* 課文裡寫死的數字，用求解器重算一次來核對；手算題的答案用另一條路重算。用法：node tests/test-facts.js */
'use strict';
const path = require('path'), S = require('../js/solvers.js'), root = path.join(__dirname, '..');
global.window = global;
for (const n of ['figures', 'lessons-fdm', 'lessons-fvm', 'lessons-fem', 'lessons-gen', 'resources']) require(path.join(root, 'js', n + '.js'));
let ok = 0; const bad = [];
const t = (name, got, want, tol) => { const good = typeof want === 'boolean' ? got === want : Math.abs(got - want) <= tol; if (good) ok++; else bad.push(`${name}：算出 ${got}，課文 ${want}`); };
const F = S.DUCT_FRE, fd = N => 2 / S.solveDuct(S.ductFdm(N), 1e-12).mean(), fv = N => 2 / S.solveDuct(S.ductFvm(N), 1e-12).mean();
const pc = f => (f / F - 1) * 100;

// 第 1 課
t('a1 差分 8 格', pc(fd(8)), 5.15, .01); t('a1 差分 16 格', pc(fd(16)), 1.27, .01);
t('a1 體積從下面', fv(8) < F && fv(16) < F, true);
// 第 2 課：最好的 h
const best = k => { let b = 1, h0 = 0; for (let e = -14; e <= 0; e += .25) { const h = 10 ** e; let s = 0; for (const x of [.3, .7, 1.1, 1.3]) s += Math.abs(S.diff[k](Math.sin, x, h) - Math.cos(x)); if (s < b) { b = s; h0 = e; } } return h0; };
t('d1 前向最好的 h 在 1e-8 附近', best('forward'), -8, 1); t('d1 中央最好的 h 在 1e-5 附近', best('central'), -5, 1.01);
// 第 3 課
const sineErr = N => { const f = x => Math.PI ** 2 * Math.sin(Math.PI * x), r = S.fdm1d(N, f, 0, 0), u = r.u || r; let m = 0; for (let i = 0; i <= N; i++) m = Math.max(m, Math.abs(u[i] - Math.sin(Math.PI * i / N))); return m; };
t('d2 正弦 10→20 格誤差比', sineErr(20) / sineErr(10), .25, .005);
{ const r = S.fdm1d(3, () => 1, 0, 0), u = r.u || r; t('d2 均勻熱源 3 格就正確', u[1], 1 / 9, 1e-12); }
// 第 4 課
t('d3 CN r=2 鋸齒倍率', S.heatGrowth(2, .5, Math.PI), -.6, 1e-12); t('d3 顯式', S.heatGrowth(.55, 0, Math.PI), -1.2, 1e-12);
// 第 5 課
const sweeps = (N, w) => { const s = S.ductFdm(N); let k = 0; while (k < 5000) { k++; if (s.sweep(w) < 1e-9) break; } return k; };
t('d4 16 格 ω=1', sweeps(16, 1), 387, 0); t('d4 16 格最佳 ω', sweeps(16, 1.67), 57, 0); t('d4 ω=1.95 比最佳慢', sweeps(16, 1.95) > 3 * sweeps(16, 1.67), true);
t('d4 f·Re 16 格', fd(16), 57.63, .005); t('d4 3 格 81', fd(3), 81, 1e-6); t('d4 3 格高估', pc(81), 42, .5);
// 第 6 課
for (const [m, N, w] of [['harmonic', 2, 0], ['arithmetic', 6, 12.6], ['arithmetic', 20, 3.5]]) { const r = S.rodFvm(N, 1, 10, m); t(`v1 ${m} ${N} 格`, (r.q[0] / r.exactFlux - 1) * 100, w, .06); }
// 第 7 課
const cd = (N, P, k) => { const r = S.convDiff(N, P, k); return r.phi || r.u || r; };
const wig = (N, P) => { const u = Array.from(cd(N, P, 'central')); let s = 0; for (let i = 1; i < u.length - 1; i++) if ((u[i] - u[i - 1]) * (u[i + 1] - u[i]) < -1e-12) s++; return s > 0; };
t('v2 格子 Pe 1.9 不跳', wig(10, 19), false); t('v2 格子 Pe 2.5 會跳', wig(10, 25), true); t('v2 Pe 50、26 格不跳', wig(26, 50), false);
const ce = (N, P, k) => { const r = S.convDiff(N, P, k); return Math.max(...r.x.map((x, i) => Math.abs(r.phi[i] - S.convDiffExact(x, P)))); };
t('v2 Pe 50、25 格中央較差', ce(25, 50, 'central') > ce(25, 50, 'upwind'), true); t('v2 Pe 50、60 格中央較準', ce(60, 50, 'central') < ce(60, 50, 'upwind'), true);
t('v2 Pe 10 中央剩四分之一', ce(100, 10, 'central') / ce(50, 10, 'central'), .25, .02); t('v2 Pe 10 一階迎風剩一半', ce(100, 10, 'upwind') / ce(50, 10, 'upwind'), .5, .05);
t('v2 Pe 10 二階迎風剩四分之一', ce(100, 10, 'upwind2') / ce(50, 10, 'upwind2'), .25, .03); t('v2 Pe 50，10、25、60 格都是二階迎風最準', [10, 25, 60].every(N => ce(N, 50, 'upwind2') < Math.min(ce(N, 50, 'central'), ce(N, 50, 'upwind'))), true);
{ const q = [10, 25, 60, 100].map(N => ce(N, 50, 'upwind2') / ce(N, 50, 'upwind')); t('v2 格子越細，二階贏一階越多', q.every((v, i) => v < 1 && (!i || v < q[i - 1])), true); }
t('v2 上游 1、這格和下游都是 0：二階迎風的面上值算過頭', 0 + (0 - 1) / 2, -.5, 1e-12);
// 第 8 課
{ const s = S.ductFvm(8); S.solveDuct(s, 1e-13); const a = s.budget(0, 0), m = s.budget(3, 3), w = s.budget(0, 3); t('v3 角落的鄰居拉著它', a.E < 0 && a.N < 0, true); t('v3 中間的內側沒有拖力', Math.abs(m.E) + Math.abs(m.N), 0, 1e-10); t('v3 靠牆那面超過 100 %', w.W > w.source, true); }
// 第 9 課
const run = (Re, a, b, n) => { const s = S.simpleChannel(48, 12, 6, Re); for (let k = 0; k < (n || 800) && !s.diverged; k++) { s.step(a, b); if (s.massRes + s.momRes < 1e-5) break; } return s; };
{ const a = run(20, .7, .3), b = run(20, 1, 1), c = run(20, .3, .1), d = run(100, .7, .3, 1500), e = run(20, .7, 1);
  t('v4 預設會收斂', !a.diverged && a.iters < 200, true); t('v4 最大流速 1.48', Math.max(...a.profile(46)), 1.48, .005); t('v4 1/1 發散', b.diverged, true);
  t('v4 0.3/0.1 慢很多', !c.diverged && c.iters > 2 * a.iters, true); t('v4 Re=100 梯度高於 12', d.gradient() * 100 > 12, true); t('v4 αu 降回 0.7（αp 仍是 1）救得回來', !e.diverged, true); console.log('  Re=100 梯度×Re', (d.gradient() * 100).toFixed(2), '疊代', d.iters, '；0.7/1.0 疊代', e.iters, e.diverged); }
// 第 10 課
for (const n of [2, 4, 8, 64]) { const x = Array.from({ length: n + 1 }, (_, i) => i / n), r = S.fem1d(x, () => 1), E = S.energy1d(x, Array.from(r.u), r.load); if (n === 64) t('e1 位能趨近 −1/24', E, -1 / 24, 2e-5); else t(`e1 ${n} 元素位能`, E > -1 / 24, true); }
// 第 12 課：同面積同流量，圓管壓降小於方管
t('e3 圓管壓降較小', 8 * Math.PI < 2 * F / 4, true);
// 第 14 課
{ const g = S.gci(1, 2, 4, 32, 16, 8); const r = S.gci(1, 2, 4, fv(32), fv(16), fv(8)); t('g2 方管外插更接近', Math.abs(r.ext - F) < Math.abs(fv(32) - F) / 4, true); t('g2 最細差 0.37 %', Math.abs(pc(fv(32))), .37, .01);
  const p = m => S.gci(1, 2, 4, .97050, m, .96178); console.log('  NASA 中網格改 0.9695：', p(.9695).type, p(.9695).p.toFixed(2), (p(.9695).gci * 100).toFixed(3), '%；0.9680：', p(.9680).type, p(.9680).p.toFixed(2), (p(.9680).gci * 100).toFixed(3), '%；原本', p(.96854).p.toFixed(2), (p(.96854).gci * 100).toFixed(3)); }
t('g2 200/100 萬格距比', Math.cbrt(2), 1.26, .001); t('g2 1.3 的立方', 1.3 ** 3, 2.2, .01);

// 手算題：解法文字裡一定要出現答案（四捨五入後），答案才不會和解法不同步
for (const l of LESSONS) l.calc.forEach((g, i) => { for (let k = 0; k < 200; k++) { const c = g(), nums = (c.sol.replace(/\{,\}/g, '').match(/-?\d+(\.\d+)?/g) || []).map(Number), tol = Math.max(c.abs || 0, (c.rel || 0) * Math.abs(c.ans)) + 1e-9; if (!nums.some(v => Math.abs(v - c.ans) <= tol)) { bad.push(`${l.id} 手算 ${i} 解法裡沒有答案 ${c.ans}：${c.sol}`); break; } } ok++; });
// 手算題：從題目文字抽出數字，用求解器或公式獨立重算
const N = s => (s.replace(/\\times10\^\{(-?\d+)\}/g, 'e$1').match(/-?\d+(\.\d+)?(e-?\d+)?/g) || []).map(Number);
const re = {
  d2: [c => { const [ , cc] = /=(\d+)\$/.exec(c.q), A = +/u\(0\)=(\d+)/.exec(c.q)[1], B = +/u\(1\)=(\d+)/.exec(c.q)[1], r = S.fdm1d(3, () => +cc, A, B); return (r.u || r)[1]; }],
  e1: [c => { const m = /f=(\d+)[\s\S]*長 \$([\d.]+)\$、右邊的長 \$([\d.]+)/.exec(c.q); const a = +m[2], b = +m[3]; return S.fem1d([0, a, a + b], () => +m[1]).load[1]; }, c => { const m = /''=(\d+)[\s\S]*x=([\d.]+)/.exec(c.q); return S.fem1d([0, +m[2], 1], () => +m[1]).u[1]; }],
  g2: [c => { const m = /結果是 \$([\d.]+)\$、\$([\d.]+)\$、\$([\d.]+)/.exec(c.q); return S.gci(1, 2, 4, +m[1], +m[2], +m[3]).p; }],
  d4: [null, () => fd(3)], v3: [() => fv(2)],
  // 入口段（0.05 Re D）要比管子短很多，層流公式才能用
  g3: [null, c => { const m = /直徑 \$(\d+)\$ mm、長 \$([\d.]+)\$ m[\s\S]*流速 \$([\d.]+)\$/.exec(c.q), D = +m[1] / 1000, Le = +m[2], V = +m[3], Re = 1000 * V * D / .001; return .05 * Re * D < .2 * Le ? 64 / Re * Le / D * 1000 * V * V / 2 : NaN; }]
};
for (const id in re) re[id].forEach((h, i) => { if (!h) return; const g = LESSONS.find(l => l.id === id).calc[i]; for (let k = 0; k < 40; k++) { const c = g(), v = h(c); if (!(Math.abs(v - c.ans) <= 1e-6 * Math.max(1, Math.abs(c.ans)))) { bad.push(`${id} 手算 ${i}：獨立重算 ${v}，題庫 ${c.ans}，${c.q}`); break; } } ok++; });
// 例題：每個數字都重算一次，而且課文真的這樣寫
{
  const text = id => { const e = LESSONS.find(l => l.id === id).ex; return (e.q + e.steps.map(x => x.join(' ')).join(' ')).replace(/<svg[\s\S]*?<\/svg>/g, ''); };
  const says = (id, ...w) => w.forEach(v => t(`${id} 例題寫著 ${v}`, text(id).includes(v), true)), mean = N => S.solveDuct(S.ductFdm(N), 1e-13).mean(), F0 = +F.toFixed(2);
  // 1：照課文印出來的位數往下算，也要得到課文的結果
  for (const [N, w, f, e, more] of [[8, '0.033423', '59.84', '5.15', '高了 '], [16, '0.034703', '57.63', '1.27', '只高 ']]) { says('a1', mean(N).toFixed(6), w, '=' + f, more + e + ' %'); t(`a1 例題 ${N} 格`, (2 / w).toFixed(2) === f && ((f / F0 - 1) * 100).toFixed(2) === e, true); }
  // 2
  { const u = x => x ** 4, D = h => [(u(1 + h) - 1) / h, (u(1 + h) - u(1 - h)) / 2 / h, (u(1 + h) - 2 + u(1 - h)) / h / h], a = D(.1), b = D(.05), tr = (v, d) => String(+v.toFixed(d));
    says('d1', tr(u(.9), 4), tr(u(1.1), 4), tr(a[0], 3), tr(a[1], 3), tr(a[2], 3), ...[[a, 3], [b, 3]].map(([q]) => `<td>${(q[0] - 4).toFixed(3)}</td>`), `<td>${tr(a[1] - 4, 4)}</td><td>${tr(b[1] - 4, 4)}</td>`, `<td>${tr(a[2] - 12, 4)}</td><td>${tr(b[2] - 12, 4)}</td>`); t('d1 例題 泰勒預測', .01 / 6 * 24, a[1] - 4, 1e-12); }
  // 3
  { const U = (f, a, b) => { const r = S.fdm1d(4, f, a, b); return Array.from(r.u || r); }; U(() => 16, 2, 6).forEach((v, i) => t(`d2 例題 u${i}`, v, [2, 4.5, 6, 6.5, 6][i], 1e-9)); U(() => 0, 2, 6).forEach((v, i) => t(`d2 例題 沒有發熱 u${i}`, v, 2 + i, 1e-9)); says('d2', 'u_3=6.5', '=6}', '=4.5}', '是 3、4、5'); }
  // 4
  { const go = r => { let u = [0, 0, 100, 0, 0]; const o = []; for (let k = 0; k < 2; k++) { u = u.map((v, i) => i % 4 ? v + r * (u[i - 1] - 2 * v + u[i + 1]) : v); o.push(u.join('、').replace(/-/g, '−')); } return o; }; says('d3', ...go(.25), go(1)[1]); t('d3 例題 步長上限', .01 ** 2 / 2e-5, 5, 1e-9); t('d3 例題 r', 1e-5 * 2.5 / .01 ** 2, .25, 1e-12); }
  // 5：三種格點一遍一遍掃，停住的值和求解器一樣
  { let a = 0, b = 0, c = 0; const q = 1 / 16, row = n => `<tr><td>${n}</td><td>${a.toFixed(4)}</td><td>${b.toFixed(4)}</td><td>${c.toFixed(4)}</td></tr>`; for (let k = 1; k < 80; k++) { a = (2 * b + q) / 4; b = (2 * a + c + q) / 4; c = (4 * b + q) / 4; if (k < 4) says('d4', row(k)); } says('d4', row('停住'), '=' + mean(4).toFixed(5), '=' + (2 / mean(4)).toFixed(2), (2 / mean(4)).toFixed(2) + ' 比理論', '高 ' + pc(fd(4)).toFixed(0) + ' %', (4 * b + q).toFixed(4)); t('d4 例題 平均', (4 * a + 4 * b + c) / 16, mean(4), 1e-10); t('d4 例題 照印出來的位數', (2 / .02881).toFixed(2) === '69.42', true); }
  // 6：網站的棒子長 1、溫度 1 到 0，換算成 20 mm、100 度
  { const r = S.rodFvm(2, 10, 40, 'harmonic'); t('v1 例題 T1', r.T[0] * 100, 60, 1e-9); t('v1 例題 T2', r.T[1] * 100, 10, 1e-9); t('v1 例題 通量', r.q[0] * 100 / .02, 80000, 1e-6); says('v1', 'T_2=10$ 度', 'T_1=60$ 度', '80 kW/m²'); }
  // 7
  { const D = .001 / .0001, G = 1000 * .04; t('v2 例題 中央', (D - G / 2) / (2 * D), -.5, 1e-12); t('v2 例題 迎風', D / (2 * D + G), .167, 4e-4); t('v2 例題 正確解', S.convDiffExact(.5, 8), .018, 5e-5); t('v2 例題 假的擴散', G * .0001 / 2, .002, 1e-12); says('v2', '-0.5$', '0.167', '0.018', '0.002'); }
  // 8
  { const v = S.ductFvm(3); S.solveDuct(v, 1e-14); const [a, b, c] = [13 / 360, 19 / 360, 29 / 360]; t('v3 例題 平均', v.mean(), (4 * a + 4 * b + c) / 9, 1e-10); t('v3 例題 角', 4 * a + 2 * (a - b), 1 / 9, 1e-12); t('v3 例題 邊', 2 * b + 2 * (b - a) + b - c, 1 / 9, 1e-12); t('v3 例題 中', 4 * (c - b), 1 / 9, 1e-12); t('v3 例題 總帳', 16 * a + 8 * b, 1, 1e-12); says('v3', '=' + v.mean().toFixed(5), '=' + fv(3).toFixed(2), fv(3).toFixed(2) + ' 比理論', '低了 ' + (-pc(fv(3))).toFixed(0) + ' %'); }
  // 9：修正後兩個面都是 1
  t('v4 例題', .9 + .5 * .2 === 1 && Math.abs(.8 + .5 * (.6 - .2) - 1) < 1e-12, true); says('v4', "p'_B=0.2", "p'_A=0.6", '0.18', '0.06');
  // 10
  { const r = S.fem1d([0, .25, .5, 1], () => 8); t('e1 例題 u1', r.u[1], .75, 1e-12); t('e1 例題 u2', r.u[2], 1, 1e-12); t('e1 例題 F1', r.load[1], 2, 1e-12); t('e1 例題 F2', r.load[2], 3, 1e-12); }
  // 11
  { const g = [1 / .5, 2 / .5, 2 / 1], q = 100 / g.reduce((s, v) => s + 1 / v, 0); t('e2 例題 通量', q, 80, 1e-9); t('e2 例題 T2', 100 - q / g[0], 60, 1e-9); t('e2 例題 T3', q / g[2], 40, 1e-9); says('e2', 'T_3=40$ 度', 'T_2=60$ 度'); }
  // 12
  { const P = [[0, 0], [4, 0], [0, 2]], b = [0, 1, 2].map(i => P[(i + 1) % 3][1] - P[(i + 2) % 3][1]), c = [0, 1, 2].map(i => P[(i + 2) % 3][0] - P[(i + 1) % 3][0]), K = b.map((_, i) => b.map((_, j) => (b[i] * b[j] + c[i] * c[j]) / 16)); says('e3', K.map(r => r.map(v => v + 0 || 0).join('&')).join('\\\\')); t('e3 例題 內插', .25 * 2 + .25 * 6 + .5 * 4, 4, 1e-12); [0, 1, 2].forEach(i => says('e3', `<tr><td>${i + 1}</td><td>${String(b[i]).replace('-', '−')}</td><td>${String(c[i]).replace('-', '−')}</td></tr>`)); }
  // 13
  { const E = N => [pc(fd(N)), -pc(fv(N)), (S.femPoisson(S.ringMesh(S.roundedSquare(0), N / 2, 8)).fRe / F - 1) * 100].map(v => v.toFixed(2)), a = E(8), b = E(16); says('g1', `ln(${a[0]}/${b[0]})`, '從 ' + b[0] + ' %', a.map(v => `<td>${v} %</td>`).join(''), b.map(v => `<td>${v} %</td>`).join(''), ...a.map((v, i) => Math.log2(v / b[i]).toFixed(2)), pc(fd(57)).toFixed(3) + ' %'); t('g1 例題 格數', 16 * Math.sqrt(b[0] / .1), 57, .1); t('g1 例題 三維', 3.56 ** 3, 45, .5); t('g1 例題 未知數', 56 ** 2 / 15 ** 2, 14, .1); }
  // 14
  { const r = S.gci(1, 2, 4, 101, 104, 116); t('g2 例題 p', r.p, 2, 1e-9); t('g2 例題 外插', r.ext, 100, 1e-9); const G = 1.25 / 3 * 3 / 101; t('g2 例題 GCI', G * 100, 1.24, .005); t('g2 例題 Pa', G * 101, 1.25, 1e-9); t('g2 例題 格距比', Math.cbrt(800 / 100) - Math.cbrt(100 / 12.5), 0, 1e-12); }
  // 15：1.5 % 來自入口段，多掉的大約是 1.25 個動壓
  t('g3 例題 Re', 1000 * .1 * .002 / .001, 200, 1e-9); t('g3 例題 入口段', .05 * 200 * 2, 20, 1e-9); t('g3 例題 壓降', 64 / 200 * .5 / .002 * 1000 * .1 ** 2 / 2, 400, 1e-9); t('g3 例題 入口多掉的', 400 + 1.25 * 1000 * .1 ** 2 / 2, 406, .5);
}
// 延伸欄的代號都找得到教材；每份教材都有被用到或列在教材頁
for (const l of LESSONS) for (const [k] of l.read) t(`${l.id} 延伸 ${k}`, !!RES[k], true);
console.log(`${ok} 項通過`); if (bad.length) { console.log('有問題：\n' + bad.join('\n')); process.exit(1); }
