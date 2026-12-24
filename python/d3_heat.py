# u_t = u_xx 的顯式走法：r 超過 0.5 就爆掉
import numpy as np

N = 20
for r in [0.45, 0.50, 0.55]:                    # r = dt / dx^2
    u = np.zeros(N + 1)
    u[8:13] = 1.0                               # 中間一段是熱的
    for step in range(200):
        u[1:-1] += r * (u[2:] - 2 * u[1:-1] + u[:-2])
    print(f"r = {r:.2f}  走 200 步後最大值 {abs(u).max():.3e}")
