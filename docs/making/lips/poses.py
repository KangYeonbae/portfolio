# Finds where each pose's face sits compared with character-01.png (scale, shift), so the same mouth drawings and face box fit it.
import json, numpy as np
from pathlib import Path
from PIL import Image
from scipy.optimize import minimize
from scipy.ndimage import map_coordinates, gaussian_filter
HERE = Path(__file__).parent
FILES = {"hands": "pose-hands3/out.png", "point": "pose-point4/out.png", "palm": "pose-palm/out.png", "mid-chin": "mid-chin/out.png", "mid-palm": "mid-palm/out.png", "mid-low": "mid-low/out.png", "mid-clasp": "mid-clasp/out.png", "think": "pose-think2/out.png"}
g = lambda p: np.asarray(Image.open(HERE / p).convert("L"), float)
base = g("character-01.png")
def fit(name, blur):
    im = gaussian_filter(g(FILES[name]), blur); b = gaussian_filter(base, blur)
    yy, xx = np.mgrid[330:520:3, 455:690:3]; r = b[yy, xx]; r = (r - r.mean()) / r.std()     # eyes, nose, mouth
    def cost(p):
        s, a, dx, dy = p; X, Y = xx - 572., yy - 430.; q = map_coordinates(im, [s * (np.sin(a) * X + np.cos(a) * Y) + 430 + dy, s * (np.cos(a) * X - np.sin(a) * Y) + 572 + dx], order=1, mode="nearest")
        return -((q - q.mean()) / (q.std() + 1e-6) * r).mean()
    return cost
if __name__ == "__main__":
    out = {}
    for n in FILES:
        W = Image.open(HERE / FILES[n]).width; c = fit(n, 6)
        grid = min((c((s, 0, dx, dy)), s, dx, dy) for s in np.arange(.9, 1.16, .05) for dx in range(-80, W - 572 - 100, 12) for dy in range(-90, 91, 12))
        p = minimize(c, (grid[1], 0, *grid[2:]), method="Nelder-Mead", options=dict(initial_simplex=np.array([(grid[1], 0, *grid[2:])] * 5) + np.vstack([np.zeros(4), np.diag([.03, .03, 8, 8])]))).x
        c = fit(n, 1.5); p = minimize(c, p, method="Nelder-Mead", options=dict(initial_simplex=np.array([p] * 5) + np.vstack([np.zeros(4), np.diag([.01, .01, 3, 3])]))).x
        out[n] = dict(file=FILES[n], scale=round(p[0], 4), angle=round(float(np.degrees(p[1])), 2), dx=round(p[2], 1), dy=round(p[3], 1)); print(n, out[n], "match", round(-c(p), 3))
    (HERE / "poses.json").write_text(json.dumps(out, indent=1))
