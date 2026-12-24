# 對流加擴散：phi(0) = 0、phi(1) = 1，流動往右。比較中央和一階迎風
import numpy as np
np.set_printoptions(suppress=True)

def solve(N, Pe, upwind):
    F, D = Pe, float(N)                         # F = 對流強度，D = 擴散強度
    A, b = np.zeros((N, N)), np.zeros(N)
    for i in range(N):
        Dw = 2 * D if i == 0 else D             # 邊界面只有半格
        De = 2 * D if i == N - 1 else D
        A[i, i] += De + Dw
        if upwind:
            A[i, i] += F                        # 東面用自己的值
            if i > 0: A[i, i-1] -= F            # 西面用上游的值
        else:
            if i < N - 1: A[i, i] += F/2; A[i, i+1] += F/2
            else: b[i] -= F * 1.0
            if i > 0: A[i, i] -= F/2; A[i, i-1] -= F/2
        if i > 0: A[i, i-1] -= Dw
        if i < N - 1: A[i, i+1] -= De
        else: b[i] += De * 1.0
    return np.linalg.solve(A, b)

N, Pe = 10, 50
x = (np.arange(N) + 0.5) / N
exact = np.expm1(Pe * x) / np.expm1(Pe)
print("每格的 Pe =", Pe / N)
print("中央", solve(N, Pe, False).round(3))
print("迎風", solve(N, Pe, True).round(3))
print("正確", exact.round(3))
