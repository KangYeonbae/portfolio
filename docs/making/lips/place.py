# Puts a mouth from mouth.py onto a pose picture, moved, scaled and turned to that pose's face, with the skin tone matched at the edge.
import json, numpy as np
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from mouth import draw, BOX
HERE = Path(__file__).parent; POSES = json.loads((HERE / "poses.json").read_text())
oval = Image.new("L", (1024, 1536)); ImageDraw.Draw(oval).polygon([(480,450),(662,450),(655,495),(630,535),(605,572),(571,584),(537,572),(512,535),(488,495)], fill=255); OVAL = oval.filter(ImageFilter.GaussianBlur(6))   # inside the jaw line only: hair and fingers stay the pose's own
def load(name): return Image.open(HERE / POSES[name]["file"]).convert("RGBA")
def put(im, name, amount):
    p = POSES[name]; a, s = np.radians(p["angle"]), p["scale"]; patch = draw(*amount); layer = Image.new("RGBA", (1024, 1536)); layer.paste(patch, BOX[:2]); layer.putalpha(ImageChops.multiply(layer.getchannel("A"), OVAL))
    c, d = np.cos(a) / s, np.sin(a) / s; tx, ty = 572 + p["dx"], 430 + p["dy"]
    layer = layer.transform(im.size, Image.AFFINE, (c, d, 572 - c * tx - d * ty, -d, c, 430 + d * tx - c * ty), Image.BICUBIC)
    L, I = np.asarray(layer, float).copy(), np.asarray(im, float); al = L[..., 3]; ring = (al > 30) & (al < 225) & (I[..., :3].mean(-1) > 150) & (L[..., :3].mean(-1) > 150)
    L[..., :3] = np.clip(L[..., :3] + np.median(I[ring][:, :3] - L[ring][:, :3], 0), 0, 255); out = im.copy(); out.alpha_composite(Image.fromarray(L.astype("uint8"), "RGBA")); return out
if __name__ == "__main__":
    s = Image.new("RGB", (4 * 420, 3 * 420))
    for r, n in enumerate(POSES):
        im = load(n); p = POSES[n]; cx, cy = 572 + p["dx"], 455 + p["dy"]; h = 160 * p["scale"]
        for c, v in enumerate([None, (0, 0, 0), (.6, .1, 0), (0, 0, .7)]):
            o = im if v is None else put(im, n, v); s.paste(o.convert("RGB").crop((int(cx - h), int(cy - h), int(cx + h), int(cy + h))).resize((420, 420)), (c * 420, r * 420))
    s.save(HERE / "place.png")
