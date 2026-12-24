# -u'' = f(x)，0 < x < 1，兩端 u = 0
import numpy as np

def solve(N, f):
    h = 1 / N
    x = np.linspace(0, 1, N + 1)
    n = N - 1                                   # 未知數只有內部的點
    A = (2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1)) / h**2
    u = np.zeros(N + 1)
    u[1:-1] = np.linalg.solve(A, f(x[1:-1]))
    return x, u

f = lambda x: np.pi**2 * np.sin(np.pi * x)      # 正確解是 sin(pi x)
for N in [5, 10, 20, 40]:
    x, u = solve(N, f)
    print(N, "格，最大誤差", f"{abs(u - np.sin(np.pi * x)).max():.6f}")
