# How far each picture of the Epixo library is from LVGL's. The two draw their components differently, so it looks at
# the picture in blocks of eight pixels: a part that is missing, moved or in another colour stands out.
import os, sys
import numpy as np
from PIL import Image
out, cases = sys.argv[1:3]
rows = []
for n in sorted(os.listdir(out)):
    kind, screens, w, h, mono = open(f'{out}/{n}/info.txt').read().split()
    w, h = int(w), int(h)
    for i in range(int(screens)):
        ours, theirs = f'{out}/{n}/{i}.ppm', f'{cases}/{n}/out_v9.2.2/rt_{i}.raw'
        if not os.path.exists(ours) or not os.path.exists(theirs): rows.append((999, n, i, 0, 12)); continue
        a = np.asarray(Image.open(ours).convert('RGB')).astype(float)
        v = np.fromfile(theirs, dtype='<u2').reshape(h, w)
        b = np.dstack([(v >> 11 & 31) * 255 / 31, (v >> 5 & 63) * 255 / 63, (v & 31) * 255 / 31])
        k = 8; H, W = h // k * k, w // k * k
        small = lambda x: x[:H, :W].reshape(H // k, k, W // k, k, 3).mean((1, 3))
        d = np.abs(small(a) - small(b)).mean(2)
        rows.append((float((d > 40).mean() * 100), n, i, float(d.mean()), 20 if mono == '1' else 12))
rows.sort(reverse=True)
# One-colour displays turn soft edges into dots. The case "fonts" is overfull on purpose, so its text is cut off elsewhere.
bad = [r for r in rows if r[0] > r[4] and r[1] != 'fonts']
for part, n, i, mean, _ in rows[:12]: print(f'{part:6.2f}% of the picture differs, on average {mean:5.2f}: {n} screen {i}')
print(f'{len(rows)} pictures compared, {len(bad)} too far off')
sys.exit(1 if bad else 0)
