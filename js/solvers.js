/* 數值核心：網頁的互動實驗和 tests/test-solvers.js 用同一份程式。
   全部是無因次問題；沒有用到任何外部套件。 */
(function (root) {
  'use strict';

  // ---------- 共用工具 ----------

  // 三對角方程組（Thomas 法）：a 下對角、b 主對角、c 上對角、d 右邊
  function thomas(a, b, c, d) {
    const n = b.length, cp = new Float64Array(n), dp = new Float64Array(n), x = new Float64Array(n);
    cp[0] = c[0] / b[0];
    dp[0] = d[0] / b[0];
    for (let i = 1; i < n; i++) {
      const m = b[i] - a[i] * cp[i - 1];
      cp[i] = i < n - 1 ? c[i] / m : 0;
      dp[i] = (d[i] - a[i] * dp[i - 1]) / m;
    }
    x[n - 1] = dp[n - 1];
    for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1];
    return x;
  }

  // log-log 斜率（最小平方），用來看收斂階數
  function slope(hs, es) {
    const n = hs.length, X = hs.map(Math.log), Y = es.map(Math.log);
    const mx = X.reduce((s, v) => s + v, 0) / n, my = Y.reduce((s, v) => s + v, 0) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { num += (X[i] - mx) * (Y[i] - my); den += (X[i] - mx) ** 2; }
    return num / den;
  }

  // ---------- 有限差分法 ----------

  const diff = {
    forward: (f, x, h) => (f(x + h) - f(x)) / h,
    backward: (f, x, h) => (f(x) - f(x - h)) / h,
    central: (f, x, h) => (f(x + h) - f(x - h)) / (2 * h),
    second: (f, x, h) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h)
  };

  // −u'' = f(x)，0 < x < 1，u(0) = ua、u(1) = ub；N 個間隔
  function fdm1d(N, f, ua, ub) {
    const h = 1 / N, n = N - 1;
    const a = new Float64Array(n).fill(-1), b = new Float64Array(n).fill(2), c = new Float64Array(n).fill(-1);
    const d = new Float64Array(n);
    for (let i = 0; i < n; i++) d[i] = h * h * f((i + 1) * h);
    d[0] += ua;
    d[n - 1] += ub;
    const s = thomas(a, b, c, d), u = new Float64Array(N + 1);
    u[0] = ua; u[N] = ub;
    for (let i = 0; i < n; i++) u[i + 1] = s[i];
    return { x: Array.from({ length: N + 1 }, (_, i) => i * h), u, h };
  }

  // u_t = u_xx 走一步，兩端固定為 0；r = Δt/Δx²
  // theta = 0 顯式、0.5 Crank–Nicolson、1 隱式
  function heatStep(u, r, theta) {
    const N = u.length - 1, n = N - 1, out = new Float64Array(N + 1), d = new Float64Array(n);
    const e = (1 - theta) * r;
    for (let i = 1; i < N; i++) d[i - 1] = u[i] + e * (u[i + 1] - 2 * u[i] + u[i - 1]);
    if (theta === 0) { for (let i = 0; i < n; i++) out[i + 1] = d[i]; return out; }
    const t = theta * r;
    const s = thomas(new Float64Array(n).fill(-t), new Float64Array(n).fill(1 + 2 * t), new Float64Array(n).fill(-t), d);
    for (let i = 0; i < n; i++) out[i + 1] = s[i];
    return out;
  }

  // 傅立葉分析：第 k 個波（θ = kπ/N）每走一步放大幾倍
  function heatGrowth(r, theta, angle) {
    const s = 4 * r * Math.sin(angle / 2) ** 2;
    return (1 - (1 - theta) * s) / (1 + theta * s);
  }

  // ---------- 方形管流：∇²w = −1，管壁 w = 0，邊長 1 ----------
  // 平均流速 Um 換成摩擦係數乘雷諾數：f·Re = 2/Um（水力直徑 = 邊長 = 1）

  function ductExactMean() {
    let s = 0;
    for (let n = 1; n < 200; n += 2) s += Math.tanh(n * Math.PI / 2) / n ** 5;
    return (1 - 192 / Math.PI ** 5 * s) / 12;
  }
  const DUCT_MEAN = ductExactMean();
  const DUCT_FRE = 2 / DUCT_MEAN;

  function ductExact(x, y) {
    let s = 0;
    for (let n = 1; n < 80; n += 2) {
      const k = n * Math.PI, e = 1 - Math.cosh(k * (y - 0.5)) / Math.cosh(k / 2);
      s += 4 / k ** 3 * e * Math.sin(k * x);
    }
    return s;
  }

  // 差分法的狀態：未知數在格點，(N+1)×(N+1)，每次呼叫 sweep 掃一遍
  function ductFdm(N) {
    const m = N + 1, w = new Float64Array(m * m), h2 = 1 / (N * N);
    return {
      N, m, w, kind: 'fdm', iters: 0,
      sweep(omega) {
        let res = 0;
        for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) {
          const p = j * m + i;
          const r = (w[p - 1] + w[p + 1] + w[p - m] + w[p + m] + h2) / 4 - w[p];
          w[p] += omega * r;
          if (Math.abs(r) > res) res = Math.abs(r);
        }
        this.iters++;
        return res;
      },
      mean() { let s = 0; for (const v of w) s += v; return s * h2; }
    };
  }

  // 體積法的狀態：未知數在格子中心，N×N；靠牆的面距離只有半格，所以係數是 2
  function ductFvm(N) {
    const w = new Float64Array(N * N), V = 1 / (N * N);
    return {
      N, m: N, w, kind: 'fvm', iters: 0,
      sweep(omega) {
        let res = 0;
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const p = j * N + i;
          let ap = 0, s = V;
          if (i > 0) { ap += 1; s += w[p - 1]; } else ap += 2;
          if (i < N - 1) { ap += 1; s += w[p + 1]; } else ap += 2;
          if (j > 0) { ap += 1; s += w[p - N]; } else ap += 2;
          if (j < N - 1) { ap += 1; s += w[p + N]; } else ap += 2;
          const r = s / ap - w[p];
          w[p] += omega * r;
          if (Math.abs(r) > res) res = Math.abs(r);
        }
        this.iters++;
        return res;
      },
      mean() { let s = 0; for (const v of w) s += v; return s * V; },
      // 四面牆的剪力總和；算到收斂時等於壓力推力（= 1）
      wallShear() {
        let s = 0;
        for (let k = 0; k < N; k++) s += 2 * (w[k] + w[(N - 1) * N + k] + w[k * N] + w[k * N + N - 1]);
        return s;
      },
      // 單一格子四個面的進出帳：流出去的剪力（東西南北）和這格的推力
      budget(i, j) {
        const p = j * N + i, c = w[p];
        return {
          W: i > 0 ? c - w[p - 1] : 2 * c, E: i < N - 1 ? c - w[p + 1] : 2 * c,
          S: j > 0 ? c - w[p - N] : 2 * c, N: j < N - 1 ? c - w[p + N] : 2 * c, source: V
        };
      }
    };
  }

  function omegaOpt(N) { return 2 / (1 + Math.sin(Math.PI / N)); }

  function solveDuct(state, tol, maxIter) {
    const om = omegaOpt(state.N);
    for (let k = 0; k < (maxIter || 20000); k++) if (state.sweep(om) < (tol || 1e-12)) break;
    return state;
  }

  // ---------- 有限體積法（一維） ----------

  // 兩種材料的棒子：左半 k1、右半 k2，兩端溫度 1 和 0，沒有熱源
  // mode = 'harmonic' 面上取調和平均；'arithmetic' 取算術平均
  function rodFvm(N, k1, k2, mode) {
    const dx = 1 / N, k = Array.from({ length: N }, (_, i) => ((i + 0.5) * dx < 0.5 ? k1 : k2));
    const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N);
    const face = new Float64Array(N + 1);
    face[0] = 2 * k[0] / dx; face[N] = 2 * k[N - 1] / dx;
    for (let i = 1; i < N; i++) {
      face[i] = (mode === 'arithmetic' ? (k[i - 1] + k[i]) / 2 : 2 * k[i - 1] * k[i] / (k[i - 1] + k[i])) / dx;
    }
    for (let i = 0; i < N; i++) {
      b[i] = face[i] + face[i + 1];
      if (i > 0) a[i] = -face[i];
      if (i < N - 1) c[i] = -face[i + 1];
    }
    d[0] = face[0] * 1;
    const T = thomas(a, b, c, d), q = new Float64Array(N + 1);
    q[0] = face[0] * (1 - T[0]);
    for (let i = 1; i < N; i++) q[i] = face[i] * (T[i - 1] - T[i]);
    q[N] = face[N] * T[N - 1];
    return { x: Array.from({ length: N }, (_, i) => (i + 0.5) * dx), T, q, k, exactFlux: 1 / (0.5 / k1 + 0.5 / k2) };
  }

  // 對流擴散：流速由左往右，φ(0) = 0、φ(1) = 1；Pe = ρuL/Γ
  // 每格的帳：東面流出 [F·φe − De(φE − φP)] = 西面流入 [F·φw − Dw(φP − φW)]
  // scheme：central 中央差分、upwind 一階迎風、upwind2 二階迎風
  function convDiff(N, Pe, scheme) {
    const F = Pe, D = N;           // F = ρu、D = Γ/Δx（取 Γ = 1、L = 1）
    const [e, a, b, c, d, phi] = Array.from({ length: 6 }, () => new Float64Array(N)); // 第 i 列：φ(i−2)、φ(i−1)、φ(i)、φ(i+1) 的係數，右邊，答案
    // 第 k 個面夾在格子 k−1 和 k 中間。面上的值怎麼猜：[φ(k−2), φ(k−1), φ(k), 常數] 的權重
    const face = k => {
      if (k === 0) return [0, 0, 0, 0];                                             // 入口：邊界值 0
      if (scheme === 'upwind') return [0, 1, 0, 0];                                 // 直接用上游那格
      if (scheme === 'upwind2') return k === 1 ? [0, 2, 0, 0] : [-0.5, 1.5, 0, 0];  // 順著上游的斜率外推；第一格的上游是入口，只隔半格
      return k === N ? [0, 0, 0, 1] : [0, 0.5, 0.5, 0];                             // 兩格平均；出口是邊界值 1
    };
    for (let i = 0; i < N; i++) {
      const E = face(i + 1), W = face(i), last = i === N - 1, Dw = i ? D : 2 * D, De = last ? 2 * D : D; // 邊界到格子中心只有半格
      e[i] = -F * W[0];
      a[i] = F * (E[0] - W[1]) - (i ? Dw : 0);
      b[i] = F * (E[1] - W[2]) + Dw + De;
      c[i] = F * E[2] - (last ? 0 : De);
      d[i] = F * (W[3] - E[3]) + (last ? De : 0);
    }
    for (let i = 1; i < N; i++) {   // 由上往下消去，再由下往上代回
      if (e[i]) { const m = e[i] / b[i - 2]; a[i] -= m * c[i - 2]; d[i] -= m * d[i - 2]; }
      const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1];
    }
    for (let i = N - 1; i >= 0; i--) phi[i] = (d[i] - (i < N - 1 ? c[i] * phi[i + 1] : 0)) / b[i];
    return { x: Array.from({ length: N }, (_, i) => (i + 0.5) / N), phi, cellPe: Pe / N };
  }
  function convDiffExact(x, Pe) {
    if (Math.abs(Pe) < 1e-9) return x;
    return Pe > 50 ? Math.exp(Pe * (x - 1)) * (1 - Math.exp(-Pe * x)) / (1 - Math.exp(-Pe)) : Math.expm1(Pe * x) / Math.expm1(Pe);
  }

  // ---------- SIMPLE：兩平板之間的二維入口段（交錯網格） ----------
  // 高度 H = 1、長度 L、入口均勻流速 1、出口壓力 0；Re = ρUH/μ
  function simpleChannel(nx, ny, L, Re) {
    const dx = L / nx, dy = 1 / ny, mu = 1 / Re;
    const U = new Float64Array((nx + 1) * ny).fill(1);      // u 在直立的面
    const V = new Float64Array(nx * (ny + 1));              // v 在水平的面
    const P = new Float64Array(nx * ny), dU = new Float64Array(U.length), dV = new Float64Array(V.length);
    const iu = (i, j) => j * (nx + 1) + i, iv = (i, j) => j * nx + i, ip = (i, j) => j * nx + i;
    const Dx = mu * dy / dx, Dy = mu * dx / dy;
    const s = {
      nx, ny, L, Re, dx, dy, U, V, P, iters: 0, massRes: 1, momRes: 1, diverged: false,
      step(au, ap) {
        // 1 先猜壓力，解動量方程，得到還不守恆的速度
        let mom = 0;
        const Uo = U.slice(), Vo = V.slice();
        for (let j = 0; j < ny; j++) for (let i = 1; i <= nx; i++) {
          const k = iu(i, j), last = i === nx, w = last ? dx / 2 : dx;
          const Fw = 0.5 * (Uo[k] + Uo[k - 1]) * dy, Fe = last ? Uo[k] * dy : 0.5 * (Uo[k] + Uo[k + 1]) * dy;
          const vs = last ? Vo[iv(nx - 1, j)] : 0.5 * (Vo[iv(i - 1, j)] + Vo[iv(i, j)]);
          const vn = last ? Vo[iv(nx - 1, j + 1)] : 0.5 * (Vo[iv(i - 1, j + 1)] + Vo[iv(i, j + 1)]);
          const Fs = vs * w, Fn = vn * w, dyw = Dy * w / dx;
          const aW = Dx + Math.max(Fw, 0), aE = last ? 0 : Dx + Math.max(-Fe, 0);
          const aS = j > 0 ? dyw + Math.max(Fs, 0) : 2 * dyw, aN = j < ny - 1 ? dyw + Math.max(-Fn, 0) : 2 * dyw;
          const aP = aW + aE + aS + aN + Math.max(Fe - Fw + Fn - Fs, 0);
          const nb = aW * U[k - 1] + (last ? 0 : aE * U[k + 1]) + (j > 0 ? aS * U[k - nx - 1] : 0) + (j < ny - 1 ? aN * U[k + nx + 1] : 0);
          const dp = (P[ip(i - 1, j)] - (last ? 0 : P[ip(i, j)])) * dy;
          const r = nb + dp - aP * U[k];
          mom += Math.abs(r);
          U[k] += au * r / aP;
          dU[k] = au * dy / aP;
        }
        for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) {
          const k = iv(i, j);
          const Fw = 0.5 * (Uo[iu(i, j - 1)] + Uo[iu(i, j)]) * dy, Fe = 0.5 * (Uo[iu(i + 1, j - 1)] + Uo[iu(i + 1, j)]) * dy;
          const Fs = 0.5 * (Vo[k] + Vo[k - nx]) * dx, Fn = 0.5 * (Vo[k] + Vo[k + nx]) * dx;
          const aW = i > 0 ? Dx + Math.max(Fw, 0) : 2 * Dx + Math.max(Fw, 0), aE = i < nx - 1 ? Dx + Math.max(-Fe, 0) : 0;
          const aS = Dy + Math.max(Fs, 0), aN = Dy + Math.max(-Fn, 0);
          const aP = aW + aE + aS + aN + Math.max(Fe - Fw + Fn - Fs, 0);
          const nb = (i > 0 ? aW * V[k - 1] : 0) + (i < nx - 1 ? aE * V[k + 1] : 0) + aS * V[k - nx] + aN * V[k + nx];
          const r = nb + (P[ip(i, j - 1)] - P[ip(i, j)]) * dx - aP * V[k];
          mom += Math.abs(r);
          V[k] += au * r / aP;
          dV[k] = au * dx / aP;
        }
        // 2 檢查每一格的質量帳，差多少就用壓力修正 p' 補
        const pc = new Float64Array(nx * ny), b = new Float64Array(nx * ny);
        let mass = 0;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          b[ip(i, j)] = (U[iu(i, j)] - U[iu(i + 1, j)]) * dy + (V[iv(i, j)] - V[iv(i, j + 1)]) * dx;
          mass += Math.abs(b[ip(i, j)]);
        }
        const om = 1.7;
        for (let it = 0; it < 60; it++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const k = ip(i, j);
          const aw = i > 0 ? dU[iu(i, j)] * dy : 0, ae = dU[iu(i + 1, j)] * dy;
          const as = j > 0 ? dV[iv(i, j)] * dx : 0, an = j < ny - 1 ? dV[iv(i, j + 1)] * dx : 0;
          const g = (aw && aw * pc[k - 1]) + (i < nx - 1 ? ae * pc[k + 1] : 0) + (as && as * pc[k - nx]) + (an && an * pc[k + nx]);
          pc[k] += om * ((g + b[k]) / (aw + ae + as + an) - pc[k]);
        }
        // 3 修正壓力和速度
        for (let k = 0; k < P.length; k++) P[k] += ap * pc[k];
        for (let j = 0; j < ny; j++) for (let i = 1; i <= nx; i++) U[iu(i, j)] += dU[iu(i, j)] * (pc[ip(i - 1, j)] - (i < nx ? pc[ip(i, j)] : 0));
        for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) V[iv(i, j)] += dV[iv(i, j)] * (pc[ip(i, j - 1)] - pc[ip(i, j)]);
        this.iters++;
        this.massRes = mass; this.momRes = mom;
        if (!isFinite(mass) || !isFinite(mom) || mass > 1e6) this.diverged = true;
        return { mass, mom };
      },
      // 某個截面的平均壓力
      pAt(i) { let t = 0; for (let j = 0; j < ny; j++) t += P[ip(i, j)]; return t / ny; },
      // 出口前的壓力梯度；完全發展時理論值 12/Re
      gradient() { const a = Math.round(nx * 0.7), b = nx - 2; return (this.pAt(a) - this.pAt(b)) / ((b - a) * dx); },
      profile(i) { return Array.from({ length: ny }, (_, j) => U[iu(i, j)]); }
    };
    return s;
  }

  // ---------- 有限元素法 ----------

  // 一維 −u'' = f，兩端固定 0，線性元素；nodes 可以不等距
  function fem1d(nodes, f) {
    const n = nodes.length - 1, a = new Float64Array(n - 1), b = new Float64Array(n - 1), c = new Float64Array(n - 1), d = new Float64Array(n - 1);
    const load = new Float64Array(n + 1), gp = [0.5 - Math.sqrt(3 / 5) / 2, 0.5, 0.5 + Math.sqrt(3 / 5) / 2], gw = [5 / 18, 8 / 18, 5 / 18];
    for (let e = 0; e < n; e++) {
      const h = nodes[e + 1] - nodes[e];
      for (let q = 0; q < 3; q++) {
        const v = f(nodes[e] + gp[q] * h) * gw[q] * h;
        load[e] += v * (1 - gp[q]); load[e + 1] += v * gp[q];
      }
    }
    for (let i = 1; i < n; i++) {
      const hl = nodes[i] - nodes[i - 1], hr = nodes[i + 1] - nodes[i];
      b[i - 1] = 1 / hl + 1 / hr;
      if (i > 1) a[i - 1] = -1 / hl;
      if (i < n - 1) c[i - 1] = -1 / hr;
      d[i - 1] = load[i];
    }
    const s = thomas(a, b, c, d), u = new Float64Array(n + 1);
    for (let i = 1; i < n; i++) u[i] = s[i - 1];
    return { x: nodes, u, load };
  }

  // 位能 Π(u) = ½∫u'² − ∫fu；真正的有限元素解讓它最小
  function energy1d(nodes, u, load) {
    let s = 0;
    for (let e = 0; e < nodes.length - 1; e++) s += (u[e + 1] - u[e]) ** 2 / (nodes[e + 1] - nodes[e]) / 2;
    for (let i = 0; i < nodes.length; i++) s -= load[i] * u[i];
    return s;
  }

  // 截面形狀：給 0～1 的繞一圈參數，回傳邊界上的點；沒有理論值的 fRe 是 null
  function roundedSquare(r) {
    const half = 0.5, straight = 1 - 2 * r, arc = Math.PI * r / 2;
    // 從右邊中點開始逆時針；每 1/8 圈對應「半段直邊＋半個圓角」，讓角落一定落在節點上
    return function (s) {
      const oct = Math.floor(s * 8 + 1e-9) % 8, t = s * 8 - Math.floor(s * 8 + 1e-9);
      const seg = straight / 2 + arc / 2, forward = oct % 2 === 0;
      const d = (forward ? t : 1 - t) * seg;
      let x, y;
      if (d <= straight / 2 + 1e-12) { x = half; y = d; }
      else { const a = (d - straight / 2) / (r || 1); x = half - r + r * Math.cos(a); y = half - r + r * Math.sin(a); }
      // 第一象限下半段 (x, y)，用對稱和旋轉鋪滿八個八分之一
      const q = Math.floor(oct / 2);
      let px = x, py = y;
      if (!forward) { px = y; py = x; }
      // 每個象限的範圍是 −45°～+45° 轉過來的，所以先處理 0～90° 再旋轉
      const c = [1, 0, -1, 0][q], n = [0, 1, 0, -1][q];
      return [px * c - py * n, px * n + py * c];
    };
  }
  function polygonShape(pts) {
    const n = pts.length;
    return function (s) {
      const k = Math.floor(s * n + 1e-9) % n, t = s * n - Math.floor(s * n + 1e-9), a = pts[k], b = pts[(k + 1) % n];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
  }
  const circleShape = s => [0.5 * Math.cos(2 * Math.PI * s), 0.5 * Math.sin(2 * Math.PI * s)];

  // 由中心往外一圈一圈排節點再連成三角形；第 k 圈有 m·k 個點
  function ringMesh(shape, rings, m) {
    const pts = [[0, 0]], start = [0, 1], tri = [];
    for (let k = 1; k <= rings; k++) {
      for (let i = 0; i < m * k; i++) { const b = shape(i / (m * k)); pts.push([b[0] * k / rings, b[1] * k / rings]); }
      start.push(pts.length);
    }
    for (let k = 1; k <= rings; k++) {
      const inner = k === 1 ? 1 : m * (k - 1), outer = m * k;
      for (let s = 0; s < m; s++) for (let i = 0; i < k; i++) {
        const o1 = start[k] + s * k + i, o2 = start[k] + (s * k + i + 1) % outer;
        const n1 = k === 1 ? 0 : start[k - 1] + (s * (k - 1) + i) % inner;
        tri.push([n1, o1, o2]);
        if (i < k - 1) { const n2 = start[k - 1] + (s * (k - 1) + i + 1) % inner; tri.push([n1, o2, n2]); }
      }
    }
    return { pts, tri, boundary: start[rings] };           // 編號 ≥ boundary 的點都在管壁上
  }

  // ∇²w = −1，管壁 w = 0；線性三角形元素＋共軛梯度法
  function femPoisson(mesh) {
    const { pts, tri, boundary } = mesh, n = pts.length;
    const rows = Array.from({ length: n }, () => new Map()), F = new Float64Array(n);
    let area = 0;
    for (const t of tri) {
      const [p, q, r] = t.map(i => pts[i]);
      const bx = [q[1] - r[1], r[1] - p[1], p[1] - q[1]], cx = [r[0] - q[0], p[0] - r[0], q[0] - p[0]];
      const A = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2;
      area += A;
      for (let a = 0; a < 3; a++) {
        F[t[a]] += A / 3;
        for (let b = 0; b < 3; b++) rows[t[a]].set(t[b], (rows[t[a]].get(t[b]) || 0) + (bx[a] * bx[b] + cx[a] * cx[b]) / (4 * A));
      }
    }
    const nf = boundary, ptr = [0], col = [], val = [];
    for (let i = 0; i < nf; i++) { for (const [j, v] of rows[i]) if (j < nf) { col.push(j); val.push(v); } ptr.push(col.length); }
    const w = new Float64Array(n), r = F.slice(0, nf), d = r.slice(), Ad = new Float64Array(nf);
    let rr = r.reduce((s, v) => s + v * v, 0), it = 0;
    const stop = rr * 1e-22;
    while (rr > stop && it < 4 * nf + 50) {
      let dAd = 0;
      for (let i = 0; i < nf; i++) { let s = 0; for (let k = ptr[i]; k < ptr[i + 1]; k++) s += val[k] * d[col[k]]; Ad[i] = s; dAd += s * d[i]; }
      const al = rr / dAd; let r2 = 0;
      for (let i = 0; i < nf; i++) { w[i] += al * d[i]; r[i] -= al * Ad[i]; r2 += r[i] * r[i]; }
      for (let i = 0; i < nf; i++) d[i] = r[i] + r2 / rr * d[i];
      rr = r2; it++;
    }
    let Q = 0, per = 0;
    for (let i = 0; i < n; i++) Q += F[i] * w[i];
    for (let i = boundary; i < n; i++) { const a = pts[i], b = pts[i + 1 < n ? i + 1 : boundary]; per += Math.hypot(a[0] - b[0], a[1] - b[1]); }
    const Um = Q / area, Dh = 4 * area / per;
    return { w, area, perimeter: per, Dh, Um, fRe: 2 * Dh * Dh / Um, iters: it, unknowns: nf };
  }

  // ---------- 網格收斂 ----------

  // 三組網格的 GCI（Celik 等人 2008 的做法）；h1 最細、h3 最粗
  function gci(h1, h2, h3, f1, f2, f3, Fs) {
    const r21 = h2 / h1, r32 = h3 / h2, e21 = f2 - f1, e32 = f3 - f2;
    const out = { r21, r32, e21, e32, type: '', p: NaN, ext: NaN, ea: NaN, eext: NaN, gci: NaN };
    if (e21 === 0 || e32 === 0) { out.type = 'flat'; return out; }
    const s = Math.sign(e32 / e21), R = e21 / e32;
    let p = Math.abs(Math.log(Math.abs(e32 / e21))) / Math.log(r21);
    for (let k = 0; k < 500; k++) {
      const num = r21 ** p - s, den = r32 ** p - s;
      if (num <= 0 || den <= 0) break;
      const q = Math.log(num / den), pn = Math.abs(Math.log(Math.abs(e32 / e21)) + q) / Math.log(r21);
      if (Math.abs(pn - p) < 1e-12) { p = pn; break; }
      p = 0.5 * (p + pn);
    }
    // p → 0 時 e21/e32 的極限是 ln r21/ln r32；比它大就表示加密後差距反而變大
    const limit = Math.log(r21) / Math.log(r32);
    out.type = R < 0 ? 'oscillatory' : (R >= limit ? 'divergent' : 'monotone');
    out.p = p;
    out.ext = (r21 ** p * f1 - f2) / (r21 ** p - 1);
    out.ea = Math.abs((f1 - f2) / f1);
    out.eext = Math.abs((out.ext - f1) / out.ext);
    out.gci = (Fs || 1.25) * out.ea / (r21 ** p - 1);
    return out;
  }

  const api = {
    thomas, slope, diff, fdm1d, heatStep, heatGrowth, ductExact, DUCT_MEAN, DUCT_FRE, ductFdm, ductFvm, omegaOpt, solveDuct,
    rodFvm, convDiff, convDiffExact, simpleChannel, fem1d, energy1d, roundedSquare, polygonShape, circleShape, ringMesh, femPoisson, gci
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NM = api;
})(typeof window !== 'undefined' ? window : this);
