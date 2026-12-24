# 差分的誤差：格距減半，前向誤差剩 1/2，中央誤差剩 1/4
import numpy as np

x, exact = 1.0, np.cos(1.0)
for h in [0.1, 0.05, 0.025, 1e-8, 1e-12]:
    fwd = (np.sin(x + h) - np.sin(x)) / h
    cen = (np.sin(x + h) - np.sin(x - h)) / (2 * h)
    print(f"h = {h:<8g} 前向誤差 {abs(fwd - exact):.2e}   中央誤差 {abs(cen - exact):.2e}")
