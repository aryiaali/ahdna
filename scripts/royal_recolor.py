# نسخ «ملكية» من الصور: أي أخضر يتحوّل لألوان القائمة الملكية حسب درجة إضاءته
# (الغامق: عنابي داكن #2B0B0E ← أحمر ملكي #4A0E17، والفاتح: كهرماني #8B4513 ← عاجي #E6D5B8)، والذهبي يبقى ذهبي.
# صور الإمام عليه السلام (karam-tile و hero): ثوبه الأخضر يبقى كما هو.
# الاستخدام: python3 scripts/royal_recolor.py [--ivory] SRC DST [SRC DST ...]   (--ivory: كله عاجي)
import sys, numpy as np
from PIL import Image

DARK = np.array([176, 152, 112], float)   # عاجي بالظل
LIGHT = np.array([246, 237, 220], float)  # عاجي بالنور

def recolor(src, dst, keep=None):
    im = Image.open(src); mode = im.mode
    a = np.asarray(im.convert("RGBA")).astype(float)
    rgb = a[..., :3] / 255
    mx, mn = rgb.max(-1), rgb.min(-1); d = mx - mn + 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = d / (mx + 1e-6)
    # وزن الأخضر: درجة اللون بين ~75 و~200 (أخضر إلى أخضر مزرق)، ونعومة على الأطراف
    hw = np.clip(1 - np.maximum(0, np.abs(h - 140) - 58) / 18, 0, 1)
    sw = np.clip((s - 0.05) / 0.12, 0, 1)
    w = hw * sw
    if keep:  # منطقة تبقى على ألوانها الأصلية (ثوب الإمام عليه السلام الأخضر): بيضاوي cx,cy,rx,ry بنسب الصورة
        cx, cy, rx, ry = keep; H, Wd = w.shape
        yy, xx = np.mgrid[0:H, 0:Wd]
        dd = ((xx / Wd - cx) / rx) ** 2 + ((yy / H - cy) / ry) ** 2
        w = w * np.clip((dd - 0.75) / 0.25, 0, 1)
    w = w[..., None]
    lum = (0.299 * r + 0.587 * g + 0.114 * b)
    t = np.clip((lum - 0.04) / 0.55, 0, 1)[..., None] ** 0.8
    if IVORY:
        ivory = (DARK + (LIGHT - DARK) * t)
    else:
        L = np.clip(lum, 0, 1)[..., None]
        ivory = np.zeros(L.shape[:-1] + (3,))
        ivory[...] = 0
        for (l0, c0), (l1, c1) in zip(RAMP, RAMP[1:]):
            k = np.clip((L - l0) / (l1 - l0), 0, 1)
            m = (L >= l0) & (L <= l1)
            ivory = np.where(m, np.array(c0) + (np.array(c1) - np.array(c0)) * k, ivory)
    out = a.copy(); out[..., :3] = a[..., :3] * (1 - w) + ivory * w
    o = Image.fromarray(out.clip(0, 255).astype(np.uint8), "RGBA")
    if mode != "RGBA": o = o.convert("RGB")
    fmt = "WEBP" if dst.endswith(".webp") else "PNG"
    o.save(dst, fmt, **({"quality": 90} if fmt == "WEBP" else {"optimize": True}))

RAMP = [(0.0, (22, 5, 7)), (0.12, (43, 11, 14)), (0.28, (88, 18, 30)), (0.45, (128, 40, 34)), (0.62, (166, 92, 44)), (0.8, (214, 180, 132)), (1.0, (246, 237, 220))]
args = sys.argv[1:]
IVORY = "--ivory" in args
args = [a for a in args if a != "--ivory"]
KEEP = {"karam-tile": (0.835, 0.5, 0.075, 0.6), "hero": (0.475, 0.37, 0.115, 0.24)}
for i in range(0, len(args), 2):
    k = next((v for n, v in KEEP.items() if args[i].endswith(n + ".webp")), None)
    recolor(args[i], args[i + 1], k)
