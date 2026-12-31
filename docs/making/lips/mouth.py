# Continuous mouth: moves lip outline points between the four drawings, so any amount of a / e / o can be drawn, not only the full shapes.
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import map_coordinates
HERE = Path(__file__).parent
BOX = (425, 452, 712, 612)        # same patch as layers.py
SS = 2                            # work at 2x, the clip shows the face slightly smaller than 1x
base = Image.open(HERE / "character-01.png").convert("RGBA")
def drawn(n):
    im = base.copy()
    if n: im.alpha_composite(Image.open(HERE / f"layer-mouth-{n}.png"))
    im = im.convert("RGB").crop(BOX); return np.asarray(im.resize((im.width * SS, im.height * SS), Image.LANCZOS), float)
TEX = {k: drawn(k if k != "c" else None) for k in "caeo"}
H, W = TEX["c"].shape[:2]
# read off the zoomed drawings: corners(2), upper lip(peak, dip, peak), opening top(3), opening bottom(3), lower lip(3)
Z = {
 "c": [(130,230),(497,220),(270,220),(318,228),(365,215),(220,252),(312,262),(405,250),(220,253),(312,264),(405,251),(200,295),(310,326),(420,295)],
 "e": [(146,240),(478,232),(271,202),(321,208),(356,200),(226,244),(312,244),(401,240),(235,272),(312,285),(395,268),(205,315),(312,350),(425,312)],
 "a": [(149,243),(477,233),(262,192),(315,198),(352,188),(227,238),(312,232),(402,234),(212,305),(312,338),(412,300),(202,345),(312,400),(427,335)],
 "i": [(128,235),(496,226),(272,210),(320,216),(358,208),(226,245),(312,246),(401,241),(228,264),(312,270),(400,261),(200,302),(312,336),(428,299)],
 "u": [(196,262),(430,254),(292,206),(316,214),(341,205),(272,264),(316,262),(361,262),(272,270),(316,279),(361,268),(242,331),(316,357),(393,327)],
 "o": [(172,260),(453,250),(283,212),(316,220),(350,210),(253,264),(316,262),(380,262),(253,272),(316,287),(380,268),(228,335),(316,362),(408,330)]}
P = {k: ((np.array(v, float) * 2720 / 2576 / 4) + (490 - BOX[0], 420 - BOX[1])) * SS for k, v in Z.items()}
b = 10 * SS
FIX = np.array([(x, y) for x in np.linspace(b, W - b, 6) for y in (b * .6, H - b)] + [(b, y) for y in np.linspace(b, H - b, 5)[1:-1]] + [(W - b, y) for y in np.linspace(b, H - b, 5)[1:-1]])
gy, gx = np.mgrid[0:H, 0:W]; grid = np.stack([gx.ravel(), gy.ravel()], 1).astype(float)
cg = grid.reshape(H, W, 2)[::6, ::6].reshape(-1, 2); cs = (len(range(0, H, 6)), len(range(0, W, 6)))
def warp(tex, src, dst):
    keep = [i for i in range(len(src)) if i not in (8, 9, 10)]      # opening top/bottom coincide when closed
    f = RBFInterpolator(np.vstack([dst[keep], FIX]), np.vstack([src[keep], FIX]), kernel="thin_plate_spline", smoothing=.5)(cg)
    c = [map_coordinates(f[:, i].reshape(cs), [gy / 6, gx / 6], order=1, mode="nearest") for i in (1, 0)]
    return np.stack([map_coordinates(tex[..., i], c, order=1, mode="nearest") for i in range(3)], -1)
def warp_low(tex, src, dst):
    keep = [i for i in range(len(src)) if i not in (5, 6, 7)]
    f = RBFInterpolator(np.vstack([dst[keep], FIX]), np.vstack([src[keep], FIX]), kernel="thin_plate_spline", smoothing=.5)(cg)
    c = [map_coordinates(f[:, i].reshape(cs), [gy / 6, gx / 6], order=1, mode="nearest") for i in (1, 0)]
    return np.stack([map_coordinates(tex[..., i], c, order=1, mode="nearest") for i in range(3)], -1)
def jaw():
    # dark jaw line under the lips, found on the closed drawing and then followed on the others, else blends show two chins
    lum = {k: TEX[k].mean(-1) for k in TEX}; cols = np.linspace(W * .27, W * .77, 7).astype(int); pts = {k: [] for k in TEX}
    for x in cols:
        col = {k: lum[k][:, x-2:x+3].mean(1) for k in TEX}; dark = {k: col[k] - np.convolve(col[k], np.ones(21) / 21, "same") for k in TEX}
        lo = int(P["a"][12, 1]) + 12 if abs(x - W / 2) < W * .2 else int(H * .5); y0 = lo + int(dark["c"][lo:H-24].argmin())
        for k in TEX: a = max(lo, y0 - 16); pts[k].append((x, a + int(dark[k][a:min(H - 12, y0 + 24)].argmin())))
    return {k: np.array(v, float) for k, v in pts.items()}
SRC = {"c": "c", "a": "a", "e": "e", "o": "o", "i": "e", "u": "o"}      # which drawing each shape is painted from
J = jaw(); J["i"], J["u"] = J["c"] * .6 + J["e"] * .4, J["o"]; P = {k: np.vstack([P[k], J[k]]) for k in P}
# the drawn "o" is almost shut and does not read as round at film size, so o and u are pulled into a rounder, narrower, more open ring (the drawing stays the paint source)
ROUND = {"o": [(200,264),(426,256),(288,198),(316,207),(344,196),(236,250),(314,243),(390,246),(236,292),(314,314),(390,288),(236,352),(316,388),(398,346)],
         "u": [(222,264),(406,258),(290,202),(316,210),(342,200),(250,257),(314,252),(376,254),(250,279),(314,291),(376,275),(252,338),(316,366),(382,334)]}
D = P | {k: np.vstack([((np.array(v, float) * 2720 / 2576 / 4) + (490 - BOX[0], 420 - BOX[1])) * SS, J["o"]]) for k, v in ROUND.items()}
def curve(p, idx, xs):
    pts = np.vstack([p[0], p[list(idx)], p[1]]); from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(pts[:, 0], pts[:, 1])(np.clip(xs, pts[0, 0], pts[-1, 0]))
def blur(m, r): return np.asarray(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(r)), float) / 255
xs = np.arange(W, dtype=float)
def draw(a=0., e=0., o=0., i=0., u=0., tip=0.):      # tip: tongue tip raised behind the upper teeth (n, d, t, l)
    w = {"a": a, "e": e, "o": o, "i": i, "u": u}; w["c"] = max(0., 1 - sum(w.values()))
    q = sum(w[k] * D[k] for k in w)
    top, bot = curve(q, (5, 6, 7), xs), curve(q, (8, 9, 10), xs)
    live = [k for k in w if w[k] > .02]; tot = sum(w[k] for k in live)
    up = sum(w[k] / tot * warp(TEX[SRC[k]], P[SRC[k]], q) for k in live); low = sum(w[k] / tot * warp_low(TEX[SRC[k]], P[SRC[k]], q) for k in live)
    mid = (top + bot) / 2; out = np.where((gy < mid[None])[..., None], up, low)
    gap = max(0., bot[W // 2 - 1] - top[W // 2 - 1])
    if gap > 1.5:
        # inside: teeth hang from the upper lip at their real size, the lower lip covers the rest
        qa = P["a"]; sx = (xs - q[0, 0]) / (q[1, 0] - q[0, 0]) * (qa[1, 0] - qa[0, 0]) + qa[0, 0]
        sy = gy - top[None] + curve(qa, (5, 6, 7), sx)[None] + 1
        inside = np.stack([map_coordinates(TEX["a"][..., i], [sy, np.broadcast_to(sx, (H, W))], order=1, mode="nearest") for i in range(3)], -1)
        r = min(1., (o + u) / max(a + e + o + i + u, 1e-6)); deep = np.clip((gy - top[None]) / gap, 0, 1)[..., None]; inside = inside * (1 - r) + (np.array([62, 32, 32.]) * (1 - deep) + np.array([134, 72, 66.]) * deep) * r
        if tip > .02:
            mx = (q[0, 0] + q[1, 0]) / 2; tg = np.exp(-((gx - mx) / (W * .085)) ** 4) * np.clip((gy - top[None] - 9) / 6, 0, 1) * tip * .9
            inside = inside * (1 - tg[..., None]) + np.array([208, 112, 106.]) * tg[..., None]
        m = blur(((gy > top[None]) & (gy < bot[None]) & (gx > q[0, 0]) & (gx < q[1, 0])).astype(float), .8)[..., None]
        out = out * (1 - m) + inside * m
        edge = np.exp(-((gy - bot[None]) / 1.6) ** 2) * ((gx > q[0, 0]) & (gx < q[1, 0])) * min(1, gap / 8) * .6
        out = out * (1 - edge[..., None]) + np.array([105, 45, 42.]) * edge[..., None]
    im = Image.fromarray(np.clip(out, 0, 255).astype("uint8")).resize((W // SS, H // SS), Image.LANCZOS)
    mask = Image.new("L", im.size, 0); ImageDraw.Draw(mask).rounded_rectangle((12, 12, im.width - 12, im.height - 12), 36, fill=255)
    im = im.convert("RGBA"); im.putalpha(mask.filter(ImageFilter.GaussianBlur(5))); return im
if __name__ == "__main__":
    print({k: J[k][:, 1].astype(int).tolist() for k in J})
    S = [[("a", .95), ("e", .95), ("i", .95), ("o", .95), ("u", .95), ("c", 0)], [("a", .6), ("i", .6), ("e", .6), ("o", .6), ("u", .6), ("n", 0)]]
    sheet = Image.new("RGB", (6 * 400, 2 * 330))
    for r, row in enumerate(S):
        for c, (k, v) in enumerate(row):
            kw = {} if k == "c" else dict(a=.2, i=.35, tip=1.) if k == "n" else {k: v}
            im = base.copy(); im.alpha_composite(draw(**kw), BOX[:2]); sheet.paste(im.convert("RGB").crop((470, 400, 670, 565)).resize((400, 330)), (c * 400, r * 330))
    sheet.save(HERE / "mouth-sheet.png")
