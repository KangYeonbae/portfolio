# Makes the character clips for index.html: fits each scene's frames to the picture height and, except in the greeting, replaces the grey backdrop with the film's own dark ground.
# Face, hair and neck move as one piece: the expression comes from frames/, the movement is put on the whole drawing here. Run with ../liveportrait/.venv (needs cv2).
# "still" uses the pose picture alone, for checking the layout.
import sys, json, glob, subprocess, cv2, bvh, numpy as np
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy.ndimage import label, binary_opening, binary_fill_holes, distance_transform_edt, gaussian_filter, gaussian_filter1d, median_filter
HERE = Path(__file__).parent; CH = HERE.parent / "character"; H = 1080; TALL = 1180; FPS = 25
GROUND, GLOW = np.array([3, 20, 28.]), np.array([20, 62, 70.])
# scenes are drawn TALL and cut to H, so shrinking one while it glides in leaves no gap at the bottom
NOISE = np.random.default_rng(1).uniform(-1, 1, (TALL, 1400, 1))      # breaks up banding in the soft light
# scene: pose picture, seconds, left edge, right edge and top edge in the picture, scale, keep the grey backdrop
C = {"s1": ("pose-hands3", 4.4, 0, 1024, 62, .745, True), "s2": ("pose-think2", 3.9, 0, 1024, -20, .8, False), "s3": ("pose-point4", 4.2, -130, 1536, -55, .8, False), "s4": ("pose-palm", 5.0, -130, 1536, -27, .782, False),
     "s6": ("pose-point4", 5.6, -130, 1536, -55, .8, False), "s7": ("pose-hands3", 6.0, -500, 1024, 62, .745, False)}
CROP = {"s3": 196, "s4": 122, "s6": 196}      # film pixels drawn beyond the right edge of the screen, needed while a scene slides in
FACE = {p["file"].split("/")[0]: (572 + p["dx"], 430 + p["dy"]) for p in json.loads((CH / "poses.json").read_text()).values()}      # where each pose's face sits
def cut(im, fx, fy):
    a = np.asarray(im, float); bg = np.median(np.concatenate([a[:30].reshape(-1, 3), a[:300, :30].reshape(-1, 3)]), 0); d = np.abs(a - bg).max(-1)
    lab, n = label(gaussian_filter(d, 1) < 8); size = np.bincount(lab.ravel()); keep = size > 400; keep[0] = False; out = keep[lab]      # big flat grey areas, also between arm and body
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; face = ((xx - fx) / 135) ** 2 + ((yy - fy - 50) / 270) ** 2 < 1      # eyes, teeth and pendant are grey too: leave them
    mid = size > 60; mid[0] = False; out |= mid[lab] & ~face
    grey = (a.max(-1) - a.min(-1) < 26) & (a.mean(-1) > 120) & ~face
    # backdrop seen between loose outer hairs counts as backdrop, and so do those hairs: they would flicker on a dark ground
    body = binary_opening(~(out | grey), iterations=3); lab2, _ = label(body); n2 = np.bincount(lab2.ravel()); n2[0] = 0; body = binary_fill_holes(lab2 == n2.argmax()) & ~(mid[lab] & ~face)
    hair = (np.abs(xx - fx) < 260) & (yy < fy + 260); b = body.astype(float)
    body = np.where(hair, gaussian_filter(b, 15) > .56, gaussian_filter(b, 1.5) > .5)      # smooth the stepped outline, most around the hair
    dist = distance_transform_edt(body); alpha = gaussian_filter(np.clip((dist - 1) / 2, 0, 1), 1)
    fill = np.clip(gaussian_filter((grey & body).astype(float), 1.2) * 1.8, 0, 1)[..., None]      # slivers inside the hair take its tone
    return a * (1 - fill) + np.array([112, 82, 68.]) * fill, alpha
def plate(im, pose, x0, x1, y0, k, grey):      # the still pose at film size: picture times cut-out, cut-out, and what lies behind
    im = im.convert("RGB"); W = round((x1 - x0) * k) // 2 * 2
    def place(ch, fill): return np.asarray(Image.fromarray(ch).resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).transform((W, TALL), Image.AFFINE, (1, 0, x0 * k, 0, 1, y0 * k), Image.BICUBIC, fillcolor=fill), np.float32)
    if grey: return place(np.asarray(im), (232, 232, 232)), np.ones((TALL, W), np.float32), np.zeros((TALL, W, 3), np.float32)
    rgb, al = cut(im, *FACE[pose]); yy, xx = np.mgrid[0:TALL, 0:W]; cx = (FACE[pose][0] - x0) * k; g = np.exp(-(((xx - cx) / 330) ** 2 + ((yy - 560) / 480) ** 2)); g *= (lambda t: t * t * (3 - 2 * t))(np.clip(xx / 300, 0, 1)); g = g[..., None]      # soft light behind the dark suit
    return place(np.clip(rgb * al[..., None], 0, 255).astype("uint8"), (0, 0, 0)), place((al * 255).astype("uint8"), 0) / 255, (GROUND * (1 - g) + GLOW * g + NOISE[:TALL, :W]).astype(np.float32)
def track(ref, fs, cx, cy, z):      # the face's own shift and turn in every frame, from eyes, brows and nose (lips move on their own)
    g0 = cv2.cvtColor(ref, cv2.COLOR_RGB2GRAY); m = np.zeros_like(g0); cv2.ellipse(m, (int(cx), int(cy - 5 * z)), (int(125 * z), int(85 * z)), 0, 0, 360, 255, -1); pt = cv2.goodFeaturesToTrack(g0, 200, .01, 5, mask=m); o = np.array([cx, cy]); out = []
    for f in fs:
        q, ok, _ = cv2.calcOpticalFlowPyrLK(g0, cv2.imread(f, 0), pt, None, winSize=(31, 31), maxLevel=3); ok = ok[:, 0] > 0
        A, _ = cv2.estimateAffinePartial2D(pt[ok][:, 0] - o, q[ok][:, 0] - o, ransacReprojThreshold=2); out.append((A[0, 2], A[1, 2], np.arctan2(A[1, 0], A[0, 0]), np.hypot(A[0, 0], A[1, 0])))
    return gaussian_filter1d(median_filter(np.array(out), (7, 1), mode="nearest"), 1.5, axis=0, mode="nearest")
# The pointing forearm is its own layer, turned about the elbow by motions made with Kimodo (../kimodo/*.bvh, read by bvh.py).
# pose: elbow, and an outline round the whole arm below mid upper arm. The arm bends like cloth round the elbow: two stiff pieces looked broken.
ELBOW = {"pose-point4": ((590, 1165), [(0, 600), (420, 600), (480, 880), (640, 880), (672, 940), (690, 1060), (715, 1110), (700, 1200), (690, 1330), (690, 1536), (0, 1536)]),
         "pose-palm": ((675, 1215), [(0, 780), (480, 780), (560, 960), (725, 950), (760, 1000), (772, 1090), (795, 1150), (775, 1250), (760, 1400), (760, 1536), (0, 1536)])}
PHI = np.linspace(35, 395, 721); PART = np.interp(PHI, [35, 105, 124.5, 215, 395], [0, 0, 1, 1, 0])      # direction seen from the elbow (degrees): upper arm stays, forearm turns fully, inside of the elbow stretches, outside folds
SLIM = np.interp(PHI, [35, 95, 114, 135, 215, 262, 330, 395], [0, 0, 1, 0, 0, 1, 1, 0])                       # where the bent elbow sticks out and has to draw in as the arm straightens
def bend(turn, xx, yy, ex, ey):      # for every film pixel, where in the drawing it comes from
    dx, dy = xx - ex, ey - yy; r = np.hypot(dx, dy); th = (np.degrees(np.arctan2(dy, dx)) - 35) % 360 + 35
    src = np.interp(th, PHI + turn * PART, PHI); r = r / (1 - .3 * np.clip(turn / 95, 0, 1) * np.interp(src, PHI, SLIM)); src = np.radians(src)
    return (ex + r * np.cos(src)).astype(np.float32), (ey - r * np.sin(src)).astype(np.float32)
LOW = 38      # the sleeve looks real down to about 45 degrees, so the arm only dips to level; the hand opens while it is there
DROP = {"s3": 24}      # how far down the arm goes at the end, if not LOW: level with the opening hand
LOW_AT = {"s3": -16, "s4": 17}      # where the arm comes from, if not LOW: from the chin it comes down (minus), after the opening hand it goes on up
MID = {"s3": [("mid-chin", 4)], "s4": [("mid-palm", 4)], "s7": [("mid-low", 4), ("mid-clasp", 4)]}      # in-between drawings shown first, and for how many frames; melting two poses showed ghost arms
ARM = {"s3": (.04, 3.58), "s4": (.04, None), "s6": (.0, 4.98)}      # second the arm starts to rise, second it starts to drop
START = {"s1": 0, "s2": 4.4, "s3": 8.3, "s4": 12.5, "s6": 22.1, "s7": 27.7}; JOIN = {"s3": "s2", "s4": "s3", "s7": "s6"}      # scenes that follow on from the last picture of another
def forearm(name, a, b):      # the right forearm's angle in degrees from the front, for seconds a..b of a motion
    J, m, dt = bvh.load(HERE.parent / "kimodo" / f"{name}.bvh"); out = []
    for f in m[round(a / dt):round(b / dt) + 1]:
        P = bvh.fk(J, f); side = P["RightArm"] - P["LeftArm"]; side[1] = 0; side /= np.linalg.norm(side); d = P["RightHand"] - P["RightForeArm"]; out.append(np.arctan2(d[1], d @ side))
    return np.degrees(np.unwrap(out))
def swing(s, n):      # degrees the forearm is turned down from the drawing in every frame
    up, down = ARM.get(s, (None, None)); t = np.arange(n) / FPS; a = 1.2 * np.sin(2 * np.pi * (t + START[s]) / 3.1)      # never quite still
    if up is not None: r = forearm("palm", .8, 2.6); r = r - r[-1]; low = LOW_AT.get(s, LOW); r = np.where(r > 0, r * .25 * np.sign(low), r * low / -r.min()); a = a + np.interp(t - up, np.arange(len(r)) / 30, r)      # keeps the small overshoot of a real arm
    if down is not None: r = forearm("clasp", .3, 1.0); r = np.maximum(r - r[0], -90) * DROP.get(s, LOW) / 90; a = a + np.interp(t - down, np.arange(len(r)) / 30, r)
    return -a
SWAY, BREATH = 1.5, 2.5      # head motion against the tracked face; rise of the shoulders in film pixels
smooth = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))
def frames(s, only=None):      # every finished picture of a scene; only: just that one
    pose, secs, x0, x1, y0, k, grey = C[s]; n = round(secs * FPS); fs = sorted(glob.glob(str(HERE / f"frames/{s}/????.png"))); im = Image.open(CH / pose / "out.png").convert("RGB")
    still = "still" in sys.argv
    assert still or len(fs) == n, f"{s}: {len(fs)} of {n} frames"
    pm, al, back = plate(im, pose, x0, x1, y0, k, grey); W = pm.shape[1]; P = next(p for p in json.loads((CH / "poses.json").read_text()).values() if p["file"].startswith(pose + "/")); z = P["scale"]; cx, cy = 572 + P["dx"], 390 + P["dy"]
    T = np.tile([0, 0, 0, 1.], (n, 1)) if still else track(np.asarray(im), fs, cx, cy, z); M = gaussian_filter1d(T, 3, axis=0, mode="nearest") * SWAY
    # some scenes hardly move at all, which reads as a frozen head: add a slow tilt and nod, different in each scene
    t = np.arange(n) / FPS; ph = list(C).index(s) * 1.7; M[:, 2] += np.radians(1.0 * np.sin(2 * np.pi * t / 4.3 + ph) + .45 * np.sin(2 * np.pi * t / 2.3 + 2 * ph)); M[:, 1] += 2.5 * np.sin(2 * np.pi * t / 2.9 + ph)
    at0 = None
    if s in JOIN: _, m0, at0 = next(frames(JOIN[s], -1)); M += (m0 - M[0]) * smooth(1 - t / .8)[:, None]      # carry on from where the head was
    yy, xx = np.mgrid[0:TALL, 0:W].astype(np.float32); u, v, q = (cx - x0) * k, (cy - y0) * k, z * k
    mask = smooth((1 - np.hypot((xx - u) / (122 * q), (yy - v - 8 * q) / (166 * q))) / .13)[..., None]                    # only the face comes from the frames; hair, neck and clothes stay the sharp drawing
    head = smooth((470 * q - (yy - v)) / (330 * q)) * smooth((470 * q - abs(xx - u)) / (190 * q)); pv = v + 230 * q          # one piece down to the chin, easing out over neck and shoulders; turns about the neck
    chest = smooth((H + 40 - yy) / (H + 40 - v - 300 * q));
    turn = swing(s, n); arm = pose in ELBOW
    if arm:
        (ex, ey), poly = ELBOW[pose]; ex, ey = (ex - x0) * k, (ey - y0) * k; F = np.zeros((TALL, W), np.uint8); cv2.fillPoly(F, [np.round((np.array(poly) - (x0, y0)) * k).astype(np.int32)], 255); F = gaussian_filter(F / 255., 1).astype(np.float32)
        fp, fa = (pm * F[..., None]).astype(np.float32), (al * F).astype(np.float32); bp, ba = pm - fp, al - fa
    mids = []
    for m, count in MID.get(s, []):      # drawn at the scene's own size, with the face on the same spot
        g = next(p for p in json.loads((CH / "poses.json").read_text()).values() if p["file"].startswith(m + "/")); km = q / g["scale"]; xm, ym = 572 + g["dx"] - u / km, 390 + g["dy"] - v / km
        mp, ma, _ = plate(Image.open(CH / m / "out.png"), m, xm, xm + (W + .5) / km, ym, km, False); mids += [(mp, ma)] * count
    for i in ([only % n] if only is not None else range(n)):
        full, alf = mids[i] if i < len(mids) else (pm, al)
        if arm and i >= len(mids):
            bx, by = bend(turn[i], xx, yy, ex, ey); rot = lambda t: cv2.remap(t, bx, by, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT); ra = np.clip(rot(fa), 0, 1); hide = 1 - np.clip(ra - fa, 0, 1) * (ba > .02); full = np.clip(rot(fp), 0, 255) + bp * hide[..., None]; alf = np.clip(ra + ba * hide, 0, 1)
        if not still:      # bring the face back to where the drawing has it, so only its expression is left
            tx, ty, r, c = T[i]; R = np.array([[np.cos(r), -np.sin(r)], [np.sin(r), np.cos(r)]]) * c; o = np.array([cx, cy]); A = np.column_stack([R / k, R @ (np.array([x0, y0]) - o) + o + (tx, ty)])
            face = cv2.warpAffine(cv2.imread(fs[i])[..., ::-1].astype(np.float32), A, (W, TALL), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE); full = full * (1 - mask) + face * mask
        tx, ty, r = M[i, 0] * k, M[i, 1] * k, M[i, 2]; dx = tx - r * (yy - pv); dy = ty + r * (xx - u); up = BREATH * (.5 - .5 * np.cos(2 * np.pi * (i / FPS + START[s]) / 3.6))
        mx, my = (xx - head * dx).astype(np.float32), (yy - head * dy + chest * up).astype(np.float32); warp = lambda t: cv2.remap(t, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        img = np.clip(warp(full.astype(np.float32)) + back * (1 - np.clip(warp(alf.astype(np.float32)), 0, 1))[..., None], 0, 255)
        at = np.array([u - (W - CROP.get(s, 0)), v, q]); N = 5 if s == "s4" else 10      # head place, counted from the right edge of the screen, and head size
        if at0 is not None and i < N:      # glide from where the head was in the scene before
            to = at0 + (at - at0) * smooth((i + 1) / (N + 1)); X = W - CROP.get(s, 0); r = to[2] / at[2]
            img = cv2.warpAffine(img.astype(np.float32), np.float32([[r, 0, X + to[0] - r * (X + at[0])], [0, r, to[1] - r * at[1]]]), (W, TALL), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        yield img, M[i], at
def make(s):
    p = None; k = 0
    for img, *_ in frames(s):
        img = img[:H, :(img.shape[1] - CROP.get(s, 0)) // 2 * 2]
        if p is None: W = img.shape[1]; p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-crf", "10", "-g", "5", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(HERE / f"assets/char-{s}.mp4")], stdin=subprocess.PIPE)
        p.stdin.write(np.ascontiguousarray(img.astype("uint8")).tobytes()); k += 1
    p.stdin.close(); assert p.wait() == 0; return s, k, W
if __name__ == "__main__":
    with ProcessPoolExecutor(3) as ex: print(list(ex.map(make, [a for a in sys.argv[1:] if a in C] or C)))
