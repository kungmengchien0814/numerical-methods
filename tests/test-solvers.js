// node tests/test-solvers.js —— 每一項都和理論解、教科書或公開範例比對
'use strict';
const assert = require('assert');
const N = require('../js/solvers.js');
let n = 0;
function check(name, got, want, tol) {
  n++;
  const ok = Math.abs(got - want) <= tol;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + '  得到 ' + (+got).toPrecision(7) + '  應為 ' + want + ' ± ' + tol);
  if (!ok) process.exitCode = 1;
}
function is(name, cond, note) { n++; console.log((cond ? 'ok   ' : 'FAIL ') + name + (note ? '  ' + note : '')); if (!cond) process.exitCode = 1; }

// 差分的階數
const hs = [0.1, 0.05, 0.025, 0.0125];
for (const [k, p] of [['forward', 1], ['backward', 1], ['central', 2]])
  check('差分階數 ' + k, N.slope(hs, hs.map(h => Math.abs(N.diff[k](Math.sin, 1, h) - Math.cos(1)))), p, 0.05);
check('差分階數 second', N.slope(hs, hs.map(h => Math.abs(N.diff.second(Math.sin, 1, h) + Math.sin(1)))), 2, 0.02);

// 一維差分：−u'' = π² sin(πx) 的解是 sin(πx)
{
  const err = M => { const r = N.fdm1d(M, x => Math.PI ** 2 * Math.sin(Math.PI * x), 0, 0); return Math.max(...r.x.map((x, i) => Math.abs(r.u[i] - Math.sin(Math.PI * x)))); };
  check('一維差分的階數', N.slope([1 / 8, 1 / 16, 1 / 32], [err(8), err(16), err(32)]), 2, 0.03);
  const q = N.fdm1d(4, () => 1, 0, 0); check('拋物線解在格點上完全正確', q.u[2], 0.125, 1e-14);
}

// 熱傳導：單一正弦波每步的倍率 = 傅立葉分析
for (const th of [0, 0.5, 1]) {
  const M = 20; let u = Float64Array.from({ length: M + 1 }, (_, i) => Math.sin(Math.PI * i / M));
  const v = N.heatStep(u, 0.4, th); check('熱傳導倍率 θ=' + th, v[10] / u[10], N.heatGrowth(0.4, th, Math.PI / M), 1e-12);
}
{
  const run = r => { const M = 20; let u = Float64Array.from({ length: M + 1 }, (_, i) => (i > 7 && i < 13 ? 1 : 0)); for (let k = 0; k < 400; k++) u = N.heatStep(u, r, 0); return Math.max(...u.map(Math.abs)); };
  is('顯式 r = 0.5 穩定', run(0.5) < 1); is('顯式 r = 0.55 發散', run(0.55) > 1e3);
}

// 方形管流
check('方管理論 f·Re', N.DUCT_FRE, 56.908, 0.001);
check('級數解中心流速', N.ductExact(0.5, 0.5), 0.0736713, 1e-6);
for (const [name, mk] of [['FDM', N.ductFdm], ['FVM', N.ductFvm]]) {
  const e = [8, 16, 32].map(M => N.solveDuct(mk(M), 1e-13).mean() - N.DUCT_MEAN);
  check(name + ' 平均流速的階數', N.slope([1 / 8, 1 / 16, 1 / 32], e.map(Math.abs)), 2, 0.12);
  console.log('     ' + name + ' f·Re:', [4, 8, 16, 32, 64].map(M => (2 / N.solveDuct(mk(M), 1e-13).mean()).toFixed(3)).join('  '));
}
check('FVM 收斂後牆面剪力 = 壓力推力', N.solveDuct(N.ductFvm(12), 1e-14).wallShear(), 1, 1e-10);
{ const s = N.solveDuct(N.ductFvm(12), 1e-14), b = s.budget(3, 5); check('FVM 單格的帳', b.W + b.E + b.S + b.N - b.source, 0, 1e-12); }

// 兩種材料的棒子
{
  const h = N.rodFvm(10, 1, 20, 'harmonic'), a = N.rodFvm(10, 1, 20, 'arithmetic');
  check('調和平均的熱通量', h.q[4], h.exactFlux, 1e-10);
  is('每個面的熱通量都一樣', Math.max(...h.q) - Math.min(...h.q) < 1e-10);
  is('算術平均的熱通量偏高', a.q[4] > h.exactFlux * 1.05, (a.q[4] / h.exactFlux).toFixed(4) + ' 倍');
  is('算術平均仍然守恆', Math.max(...a.q) - Math.min(...a.q) < 1e-10);
}

// 對流擴散：Versteeg & Malalasekera 例 5.1、5.2（該書邊界是 1 → 0，這裡是 0 → 1，所以取 1 − φ）
{
  const cd = (Pe, s) => Array.from(N.convDiff(5, Pe, s).phi, v => 1 - v);
  [0.9421, 0.8006, 0.6276, 0.4163, 0.1579].forEach((v, i) => check('例 5.1 中央 Pe=1 第 ' + (i + 1) + ' 格', cd(1, 'central')[i], v, 6e-4));
  [1.0356, 0.8694, 1.2573, 0.3521, 2.4644].forEach((v, i) => check('例 5.1 中央 Pe=25 第 ' + (i + 1) + ' 格', cd(25, 'central')[i], v, 6e-4));
  [0.9998, 0.9987, 0.9921, 0.9524, 0.7143].forEach((v, i) => check('例 5.2 迎風 Pe=25 第 ' + (i + 1) + ' 格', cd(25, 'upwind')[i], v, 6e-4));
  const e = (M, s) => { const r = N.convDiff(M, 10, s); return Math.max(...r.x.map((x, i) => Math.abs(r.phi[i] - N.convDiffExact(x, 10)))); };
  check('中央的階數', N.slope([1 / 40, 1 / 80, 1 / 160], [40, 80, 160].map(M => e(M, 'central'))), 2, 0.15);
  check('一階迎風的階數', N.slope([1 / 40, 1 / 80, 1 / 160], [40, 80, 160].map(M => e(M, 'upwind'))), 1, 0.15);
  check('二階迎風的階數', N.slope([1 / 80, 1 / 160, 1 / 320], [80, 160, 320].map(M => e(M, 'upwind2'))), 2, 0.1);
  // 穩態、沒有熱源時，每個面的淨流量都要一樣。面上的值照課文的公式另外算一次，不拿求解器裡的係數
  for (const [k, name, g] of [['central', '中央差分', (w, p, q) => (p + q) / 2], ['upwind', '一階迎風', (w, p) => p], ['upwind2', '二階迎風', (w, p) => p + (p - w) / 2]]) {
    const M = 12, Pe = 25, p = N.convDiff(M, Pe, k).phi, J = [-2 * M * p[0]];
    for (let i = 1; i < M; i++) J.push(Pe * (k === 'upwind2' && i === 1 ? 2 * p[0] : g(p[i - 2], p[i - 1], p[i])) - M * (p[i] - p[i - 1]));
    J.push(Pe * (k === 'central' ? 1 : g(p[M - 2], p[M - 1])) - 2 * M * (1 - p[M - 1]));
    is(name + '每個面的淨流量都一樣', Math.max(...J) - Math.min(...J) < 1e-11, (Math.max(...J) - Math.min(...J)).toExponential(1));
  }
  // 實驗的拉桿能拉到的每一種組合：Pe 1 到 320、5 到 100 格
  let jump = 0, lose = 0;
  for (let a = 0; a <= 50; a++) for (let M = 5; M <= 100; M++) {
    const Pe = +(10 ** (a / 20)).toPrecision(2), E = k => { const r = N.convDiff(M, Pe, k); if (k === 'upwind2' && r.phi.some((v, i) => v < (i ? r.phi[i - 1] : 0) - 1e-12 || v > 1)) jump++; return Math.max(...r.x.map((x, i) => Math.abs(r.phi[i] - N.convDiffExact(x, Pe)))); };
    if (E('upwind2') > Math.min(E('central'), E('upwind')) * (1 + 1e-9)) lose++;
  }
  is('二階迎風在實驗的範圍裡都不會跳', jump === 0, jump + ' 組會跳'); is('二階迎風在實驗的範圍裡都最準', lose === 0, lose + ' 組輸給別人');
}

// SIMPLE：平板入口段，下游要回到完全發展的理論值
{
  const s = N.simpleChannel(48, 12, 6, 20); let t = Date.now();
  for (let k = 0; k < 600 && s.massRes + s.momRes > 1e-9; k++) s.step(0.7, 0.3);
  console.log('     SIMPLE 疊代', s.iters, '次', Date.now() - t, 'ms  質量殘差', s.massRes.toExponential(1), '動量殘差', s.momRes.toExponential(1));
  // 只有 ny 格時，離散方程自己的完全發展解可以手推：梯度 × Re = 12/(1 + 2Δy²)，最大流速 = 1.5/(1 + 2Δy²)（ny 為偶數）
  const disc = ny => 1 / (1 + 2 / ny ** 2);
  check('下游壓力梯度 × Re（12 格的離散精確解）', s.gradient() * 20, 12 * disc(12), 2e-3);
  const p = s.profile(46); check('下游最大流速（12 格的離散精確解）', Math.max(...p), 1.5 * disc(12), 2e-3);
  const g = [6, 12, 20].map(ny => { const c = N.simpleChannel(ny * 3, ny, 6, 10); for (let k = 0; k < 900 && c.massRes + c.momRes > 1e-8; k++) c.step(0.7, 0.3); return 12 - c.gradient() * 10; });
  check('加密後趨近 12 的階數', N.slope([1 / 6, 1 / 12, 1 / 20], g), 2, 0.1);
  let q = 0; for (const v of p) q += v / 12; check('流量守恆', q, 1, 1e-6);
  is('入口段的壓力梯度比下游大', (s.pAt(1) - s.pAt(5)) / (4 * s.dx) > 1.3 * s.gradient());
}

// 有限元素
{
  const nodes = [0, 0.15, 0.4, 0.7, 1], f = N.fem1d(nodes, () => 1);
  nodes.forEach((x, i) => check('一維元素節點值 x=' + x, f.u[i], x * (1 - x) / 2, 1e-13));
  const E = N.energy1d(nodes, f.u, f.load), g = f.u.slice(); g[2] += 0.01; is('元素解的位能最低', N.energy1d(nodes, g, f.load) > E);
  const fre = (sh, k, m) => N.femPoisson(N.ringMesh(sh, k, m));
  check('圓管 f·Re', fre(N.circleShape, 24, 8).fRe, 64, 0.15);
  check('方管 f·Re', fre(N.roundedSquare(0), 24, 8).fRe, N.DUCT_FRE, 0.15);
  check('圓角到底 = 圓管', fre(N.roundedSquare(0.5), 24, 8).fRe, fre(N.circleShape, 24, 8).fRe, 1e-6);
  const s3 = Math.sqrt(3); check('正三角形管 f·Re', fre(N.polygonShape([[-0.5, -s3 / 6], [0.5, -s3 / 6], [0, s3 / 3]]), 24, 6).fRe, 160 / 3, 0.15);
  // 2:1 矩形的級數解
  let sr = 0; for (let k = 1; k < 100; k += 2) sr += Math.tanh(k * Math.PI) / k ** 5;
  const fr2 = 2 * (4 / 3) ** 2 / ((1 - 96 / Math.PI ** 5 * sr) / 12); check('2:1 矩形級數解', fr2, 62.19, 0.01);
  check('2:1 矩形管 f·Re', fre(N.polygonShape([[-1, -.5], [0, -.5], [1, -.5], [1, .5], [0, .5], [-1, .5]]), 24, 6).fRe, fr2, 0.15);
  const e = [6, 12, 24].map(k => Math.abs(fre(N.circleShape, k, 8).fRe - 64)); check('二維元素的階數', N.slope([1 / 6, 1 / 12, 1 / 24], e), 2, 0.1);
  const r1 = fre(N.roundedSquare(0.2), 16, 8); is('圓角方管介於方管和圓管', r1.fRe > N.DUCT_FRE && r1.fRe < 64, r1.fRe.toFixed(2)); check('圓角方管面積', r1.area, 1 - (4 - Math.PI) * 0.04, 1e-3);
  const t0 = Date.now(); fre(N.circleShape, 24, 8); console.log('     24 圈元素求解', Date.now() - t0, 'ms');
}

// GCI：NASA NPARC 教學頁的公開範例（p = 1.786、GCI12 = 0.103 %、外插 0.97130）
{
  const g = N.gci(1, 2, 4, 0.97050, 0.96854, 0.96178); check('NPARC 收斂階數', g.p, 1.786170, 1e-6); check('NPARC 外插值', g.ext, 0.97130, 1e-5); check('NPARC GCI %', g.gci * 100, 0.103083, 2e-6);
  is('NPARC 判定單調收斂', g.type === 'monotone');
  is('加密後變化變大判定發散', N.gci(1, 1.4, 1.96, 110, 103, 100).type === 'divergent'); is('上下跳判定振盪', N.gci(1, 1.4, 1.96, 100, 104, 98).type === 'oscillatory');
}
console.log('\n共 ' + n + ' 項' + (process.exitCode ? '，有失敗' : '，全部通過'));
