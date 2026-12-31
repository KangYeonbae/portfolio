# The greeting (frames/s8) with a see-through background, for the gallery doors. Colour sits on the doors' brown, so a browser that ignores the see-through part still looks right.
import subprocess, sys, numpy as np
from pathlib import Path
HERE = Path(__file__).parent; TALK = HERE.parent / "department-ai-talk"; sys.path[:0] = [str(HERE.parent / "character"), str(TALK)]
import clips
clips.C["s8"] = ("pose-hands3", 8.6, 0, 1024, 62, .745, False); clips.START["s8"] = 0
real = clips.plate; BROWN = np.array([90, 69, 51], np.float32)
def on(value):
    def plate(*a):
        p, al, back = real(*a); return p, al, np.full_like(back, value)
    return plate
clips.plate = on(0); black = clips.frames("s8"); first = next(black); clips.plate = on(255); white = clips.frames("s8"); w0 = next(white)
out = HERE.parent / "voice/listen/greeting-alpha.mov"; p = None; k = 0
def pairs():
    yield first[0], w0[0]
    for b, w in zip(black, white): yield b[0], w[0]
for b, w in pairs():
    b, w = b[:1080].astype(np.float32), w[:1080].astype(np.float32); a = np.clip(1 - (w - b).mean(-1, keepdims=True) / 255, 0, 1); rgb = np.clip(b + BROWN * (1 - a), 0, 255)
    f = np.concatenate([rgb, a * 255], -1).round().astype(np.uint8)
    if p is None: p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{f.shape[1]}x1080", "-r", "25", "-i", "-", "-c:v", "qtrle", str(out)], stdin=subprocess.PIPE)
    p.stdin.write(f.tobytes()); k += 1
p.stdin.close(); assert p.wait() == 0; print("frames", k, f.shape)
