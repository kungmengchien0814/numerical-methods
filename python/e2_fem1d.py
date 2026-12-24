# 一維有限元素：-u'' = 1，兩端 u = 0；元素可以長短不一
import numpy as np

nodes = np.array([0, 1, 3, 4, 4.5])
n = len(nodes)
K, F = np.zeros((n, n)), np.zeros(n)
for e in range(n - 1):                          # 一個一個元素加進去
    h = nodes[e + 1] - nodes[e]
    K[e:e+2, e:e+2] += np.array([[1, -1], [-1, 1]]) / h
    F[e:e+2] += h / 2                           # f = 1 的負載，兩個節點各分一半
free = np.arange(1, n - 1)                      # 兩端已知，不用解
u = np.zeros(n)
u[free] = np.linalg.solve(K[np.ix_(free, free)], F[free])
print("總矩陣 K\n", K)
print("元素解", u)
print("正確解", nodes * (nodes[-1] - nodes) / 2)
