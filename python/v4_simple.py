# 最小的 SIMPLE：兩片平板之間的二維層流（交錯網格、一階迎風）
import numpy as np

nx, ny, L, Re = 48, 12, 6.0, 20.0
au, ap = 0.7, 0.3                               # 鬆弛係數
dx, dy, mu = L / nx, 1 / ny, 1 / Re
u = np.ones((ny, nx + 1)); v = np.zeros((ny + 1, nx)); p = np.zeros((ny, nx))
Dx, Dy = mu * dy / dx, mu * dx / dy
pos = lambda a: np.maximum(a, 0)

for it in range(1, 1001):
    # 1 猜壓力，解動量（每輪只掃一次 Jacobi，還不守恆沒關係）
    ue = np.hstack([u, u[:, -1:]])              # 出口外補一欄，梯度 = 0
    Fw, Fe = .5*(ue[:, :-2] + ue[:, 1:-1])*dy, .5*(ue[:, 1:-1] + ue[:, 2:])*dy
    ve = np.hstack([v, v[:, -1:]])
    Fs, Fn = .5*(ve[:-1, :-1] + ve[:-1, 1:])*dx, .5*(ve[1:, :-1] + ve[1:, 1:])*dx
    aW, aE, aS, aN = Dx + pos(Fw), Dx + pos(-Fe), Dy + pos(Fs), Dy + pos(-Fn)
    aS[0], aN[-1] = 2 * Dy, 2 * Dy              # 牆：半格距離、速度 0
    aP = aW + aE + aS + aN + pos(Fe - Fw + Fn - Fs)
    pe = np.hstack([p, np.zeros((ny, 1))])      # 出口外的壓力 = 0
    up = np.vstack([np.zeros((1, nx + 2)), ue, np.zeros((1, nx + 2))])
    r = (aW*ue[:, :-2] + aE*ue[:, 2:] + aS*up[:-2, 1:-1] + aN*up[2:, 1:-1]
         + (pe[:, :-1] - pe[:, 1:])*dy - aP*ue[:, 1:-1])
    mom = abs(r).sum()
    u_new = u.copy(); u_new[:, 1:] += au * r / aP
    du = au * dy / aP

    vi = v[1:-1]                                # 內部的 v
    Fw, Fe = .5*(u[:-1, :-1] + u[1:, :-1])*dy, .5*(u[:-1, 1:] + u[1:, 1:])*dy
    Fs, Fn = .5*(v[:-2] + vi)*dx, .5*(vi + v[2:])*dx
    aW, aE, aS, aN = Dx + pos(Fw), Dx + pos(-Fe), Dy + pos(Fs), Dy + pos(-Fn)
    aW[:, 0] += Dx; aE[:, -1] = 0
    aP = aW + aE + aS + aN + pos(Fe - Fw + Fn - Fs)
    vw = np.hstack([np.zeros((ny-1, 1)), vi[:, :-1]]); vE = np.hstack([vi[:, 1:], vi[:, -1:]])
    r = aW*vw + aE*vE + aS*v[:-2] + aN*v[2:] + (p[:-1] - p[1:])*dx - aP*vi
    mom += abs(r).sum()
    v_new = v.copy(); v_new[1:-1] += au * r / aP
    dv = np.zeros((ny + 1, nx)); dv[1:-1] = au * dx / aP

    # 2 每格的質量帳差多少，就解壓力修正 pc 來補
    b = (u_new[:, :-1] - u_new[:, 1:])*dy + (v_new[:-1] - v_new[1:])*dx
    mass = abs(b).sum()
    cE, cN = du*dy, dv[1:]*dx                   # 東面、北面的係數
    cW = np.hstack([np.zeros((ny, 1)), cE[:, :-1]]); cS = dv[:-1]*dx
    A = np.diag((cE + cW + cN + cS).ravel())
    k = np.arange(nx * ny).reshape(ny, nx)
    A[k[:, 1:], k[:, :-1]] -= cW[:, 1:]; A[k[:, :-1], k[:, 1:]] -= cE[:, :-1]
    A[k[1:], k[:-1]] -= cS[1:]; A[k[:-1], k[1:]] -= cN[:-1]
    pc = np.linalg.solve(A, b.ravel()).reshape(ny, nx)

    # 3 修正壓力和速度，帳就平了
    p += ap * pc
    u, v = u_new, v_new
    u[:, 1:] += du * (pc - np.hstack([pc[:, 1:], np.zeros((ny, 1))]))
    v[1:-1] += dv[1:-1] * (pc[:-1] - pc[1:])
    if mass + mom < 1e-5:
        break

i, j = round(nx * .7), nx - 2
print("疊代", it, "次，質量殘差", f"{mass:.1e}")
print("下游壓力梯度 × Re =", round((p[:, i].mean() - p[:, j].mean()) / ((j - i)*dx) * Re, 3), "（無限細網格是 12）")
print("下游最大流速 =", round(u[:, nx - 2].max(), 3), "（無限細網格是 1.5）")
