# 二維三角形元素：圓管截面，f·Re 的理論值是 64
import numpy as np

def disk(rings, m=8):                           # 第 k 圈放 m*k 個點
    pts, start, tri = [(0, 0)], [0, 1], []
    for k in range(1, rings + 1):
        a = 2 * np.pi * np.arange(m * k) / (m * k)
        pts += list(zip(.5 * k / rings * np.cos(a), .5 * k / rings * np.sin(a)))
        start.append(len(pts))
    for k in range(1, rings + 1):
        for s in range(m):
            for i in range(k):
                o1, o2 = start[k] + s*k + i, start[k] + (s*k + i + 1) % (m*k)
                n1 = 0 if k == 1 else start[k-1] + (s*(k-1) + i) % (m*(k-1))
                tri.append((n1, o1, o2))
                if i < k - 1:
                    tri.append((n1, o2, start[k-1] + (s*(k-1) + i + 1) % (m*(k-1))))
    return np.array(pts), tri, start[rings]     # 編號 >= start[rings] 的點在牆上

def solve(pts, tri, nf):
    n = len(pts)
    K, F, area = np.zeros((n, n)), np.zeros(n), 0.0
    for t in map(list, tri):
        x, y = pts[t].T
        b = np.array([y[1]-y[2], y[2]-y[0], y[0]-y[1]])
        c = np.array([x[2]-x[1], x[0]-x[2], x[1]-x[0]])
        A = abs(b[0]*c[1] - b[1]*c[0]) / 2      # 三角形面積
        K[np.ix_(t, t)] += (np.outer(b, b) + np.outer(c, c)) / (4 * A)
        F[t] += A / 3
        area += A
    w = np.zeros(n)
    w[:nf] = np.linalg.solve(K[:nf, :nf], F[:nf])
    wall = pts[nf:]
    per = np.linalg.norm(wall - np.roll(wall, -1, axis=0), axis=1).sum()
    return 2 * (4 * area / per)**2 / (F @ w / area)

for r in [3, 6, 12]:
    pts, tri, nf = disk(r)
    print(f"{r:2d} 圈，{len(tri):4d} 個三角形  f·Re = {solve(pts, tri, nf):.3f}")
