# Compares two folders of stills taken by capture.mjs, pixel by pixel, to show that a change to how the
# page runs has not changed how it looks.
#
#   python3 scripts/compare-stills.py <before dir> <after dir> [names...]
#
# For each image: the largest difference in any channel, the mean difference, and the share of pixels that
# differ by more than 2, 8 and 24 levels out of 255.
import sys, os
import numpy as np
from PIL import Image
a, b = sys.argv[1], sys.argv[2]
names = sys.argv[3:] or sorted(f for f in os.listdir(a) if f.endswith('.png') and os.path.exists(os.path.join(b, f)))
for name in names:
    if not name.endswith('.png'): name += '.png'
    A = np.asarray(Image.open(os.path.join(a, name)).convert('RGB')).astype(np.int16)
    B = np.asarray(Image.open(os.path.join(b, name)).convert('RGB')).astype(np.int16)
    if A.shape != B.shape:
        print(f"{name:14s} size differs {A.shape} vs {B.shape}"); continue
    D = np.abs(A - B)
    m = D.max(axis=2)
    print(f"{name:14s} max {int(D.max()):3d}  mean {D.mean():.4f}  >2: {100*(m>2).mean():.3f}%  >8: {100*(m>8).mean():.4f}%  >24: {100*(m>24).mean():.4f}%")
