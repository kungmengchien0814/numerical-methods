# 對流加擴散：phi(0) = 0、phi(1) = 1，流動往右。比較中央差分、一階迎風、二階迎風
import numpy as np
np.set_printoptions(suppress=True)

def face(k, N, how):
    """第 k 個面夾在格子 k-1 和 k 中間。回傳 ({格子: 權重}, 常數)，就是面上的值怎麼猜"""
    if k == 0: return {}, 0.0                      # 入口：邊界值 0
    if how == "一階迎風": return {k-1: 1.0}, 0.0     # 直接用上游那格
    if how == "二階迎風":                            # 順著上游的斜率外推
        if k == 1: return {0: 2.0}, 0.0            # 第一格的上游是入口，只隔半格
        return {k-1: 1.5, k-2: -0.5}, 0.0
    if k == N: return {}, 1.0                      # 出口：邊界值 1
    return {k-1: 0.5, k: 0.5}, 0.0                 # 中央差分：兩格平均

def solve(N, Pe, how):
    F, D = Pe, float(N)                            # F = 對流強度，D = 擴散強度
    A, b = np.zeros((N, N)), np.zeros(N)
    for i in range(N):
        for k, sign in ((i + 1, 1), (i, -1)):      # 東面流出，西面流進
            w, c = face(k, N, how)
            for j, v in w.items(): A[i, j] += sign * F * v
            b[i] -= sign * F * c
        Dw = 2 * D if i == 0 else D                # 邊界面只有半格
        De = 2 * D if i == N - 1 else D
        A[i, i] += Dw + De
        if i > 0: A[i, i-1] -= Dw
        if i < N - 1: A[i, i+1] -= De
        else: b[i] += De * 1.0
    return np.linalg.solve(A, b)

N, Pe = 10, 50
x = (np.arange(N) + 0.5) / N
exact = np.expm1(Pe * x) / np.expm1(Pe)
print("每格的 Pe =", Pe / N)
for how in ("中央差分", "一階迎風", "二階迎風"):
    phi = solve(N, Pe, how)
    print(how, phi.round(3), "最大誤差", abs(phi - exact).max().round(3))
print("正確答案", exact.round(3))
