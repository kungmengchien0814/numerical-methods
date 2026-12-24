# 三組網格的 GCI（Celik 等人 2008 的做法）。h1 最細
import numpy as np

def gci(h, f, Fs=1.25):
    r21, r32 = h[1] / h[0], h[2] / h[1]
    e21, e32 = f[1] - f[0], f[2] - f[1]
    s = np.sign(e32 / e21)
    p = abs(np.log(abs(e32 / e21))) / np.log(r21)
    for _ in range(200):                        # 加密比不相等時，p 要疊代
        q = np.log((r21**p - s) / (r32**p - s))
        p = 0.5 * (p + abs(np.log(abs(e32 / e21)) + q) / np.log(r21))
    kind = "振盪" if s < 0 else "發散" if e21 / e32 >= np.log(r21) / np.log(r32) else "單調收斂"
    ext = (r21**p * f[0] - f[1]) / (r21**p - 1)
    return kind, p, ext, Fs * abs((f[0] - f[1]) / f[0]) / (r21**p - 1) * 100

# NASA NPARC 教學頁的公開範例
kind, p, ext, g = gci([1, 2, 4], [0.97050, 0.96854, 0.96178])
print(f"{kind}  p = {p:.4f}  外插值 = {ext:.5f}  GCI = {g:.4f} %")
