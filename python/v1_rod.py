# 有限體積法：兩種材料的棒子，兩端溫度 1 和 0
import numpy as np

def rod(N, k1, k2, harmonic=True):
    dx = 1 / N
    k = np.where((np.arange(N) + 0.5) * dx < 0.5, k1, k2).astype(float)
    g = np.empty(N + 1)                         # 每個面的「導熱能力」k/dx
    g[0], g[-1] = 2 * k[0] / dx, 2 * k[-1] / dx # 牆到格子中心只有半格
    a, b = k[:-1], k[1:]
    g[1:-1] = (2 * a * b / (a + b) if harmonic else (a + b) / 2) / dx
    A = np.diag(g[:-1] + g[1:]) - np.diag(g[1:-1], 1) - np.diag(g[1:-1], -1)
    rhs = np.zeros(N); rhs[0] = g[0] * 1.0
    T = np.linalg.solve(A, rhs)
    q = g * -np.diff(np.concatenate([[1.0], T, [0.0]]))
    return T, q

exact = 1 / (0.5 / 1 + 0.5 / 10)
for name, h in [("調和平均", True), ("算術平均", False)]:
    T, q = rod(6, 1, 10, h)
    print(name, "每個面的通量", q.round(4), " 正確值", round(exact, 4))
