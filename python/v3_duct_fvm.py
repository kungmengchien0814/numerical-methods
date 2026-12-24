# 方形管流的有限體積法：算完檢查「牆面剪力 = 壓力推力」
import numpy as np

def duct(N):
    n = N * N
    A, b = np.zeros((n, n)), np.full(n, 1 / n)  # 每格的推力 = 格子面積
    for j in range(N):
        for i in range(N):
            p = j * N + i
            for di, dj in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                a, c = i + di, j + dj
                if 0 <= a < N and 0 <= c < N:
                    A[p, p] += 1; A[p, c * N + a] -= 1
                else:
                    A[p, p] += 2                # 靠牆：距離只有半格
    w = np.linalg.solve(A, b).reshape(N, N)
    shear = 2 * (w[0].sum() + w[-1].sum() + w[:, 0].sum() + w[:, -1].sum())
    return 2 / w.mean(), shear

for N in [4, 8, 16, 32]:
    fre, shear = duct(N)
    print(f"{N:2d} 格  f·Re = {fre:.3f}  牆面剪力 = {shear:.10f}")
