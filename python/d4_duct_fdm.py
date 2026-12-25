# 方形管流：∇²w = -1，管壁 w = 0。用 SOR 疊代，再換成摩擦係數乘雷諾數 f·Re
import numpy as np

def duct(N, omega=None, tol=1e-9):
    w = np.zeros((N + 1, N + 1))
    h2 = 1 / N**2
    omega = omega or 2 / (1 + np.sin(np.pi / N))
    for it in range(1, 20000):
        res = 0.0
        for j in range(1, N):
            for i in range(1, N):
                r = (w[j, i-1] + w[j, i+1] + w[j-1, i] + w[j+1, i] + h2) / 4 - w[j, i]
                w[j, i] += omega * r
                res = max(res, abs(r))
        if res < tol:
            break
    return 2 / (w.sum() * h2), it               # f·Re = 2 / 平均流速

for N in [4, 8, 16]:
    fre, it = duct(N)
    print(f"{N:2d} 格  f·Re = {fre:.3f}  疊代 {it} 遍  （理論 56.908）")
