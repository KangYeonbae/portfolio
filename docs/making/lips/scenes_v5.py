# Renders the character's frames for every scene: pose picture + our own lips timed to the voice + eyes, brows, cheeks and head from motion.mp4.
# Only LivePortrait's own (MIT) models are used. Finished frames are kept, so it can be stopped and started again.
# use: python scenes.py part parts [frames per scene, for a quick look]
import sys, time
from pathlib import Path
import numpy as np, cv2, torch, imageio.v2 as imageio
HERE = Path(__file__).parent; GT = HERE.parent; TALK = GT / "department-ai-talk-v5"
sys.path[:0] = [str(HERE / "repo"), str(GT / "character"), str(TALK)]
from src.config.inference_config import InferenceConfig
from src.live_portrait_wrapper import LivePortraitWrapper
from src.utils.camera import get_rotation_matrix
from place import load, put, POSES
from sync import sync
from lines import LINES
FPS, LEAD, SPEED = 25, .35, .6          # voice starts 0.35s into a scene; motion slowed because the sample person blinks and nods too often
# name, pose, seconds, [(line number, scene second it starts)]
SCENES = [("s1", "hands", 4.4, [(1, LEAD)]), ("s2", "think", 3.9, [(2, LEAD)]), ("s3", "point", 4.2, [(3, LEAD)]), ("s4", "palm", 5.0, [(4, LEAD)]), ("s6", "point", 5.6, [(6, LEAD)]), ("s7", "hands", 6.0, [(7, LEAD)])]
BLINKS = {"s1": [2.2], "s2": [1.3, 3.1], "s3": [1.6], "s4": [1.2, 3.7], "s6": [1.8, 4.4], "s7": [1.4, 4.4]}      # the sample person blinks too often, so blinks are placed by hand
SHUT, BLINK = 86, [.5, 1, .9, .4]       # motion.mp4 frame with closed eyes; how closed on each frame of a blink
LIPS, EYES = [6, 12, 14, 17, 19, 20], [11, 13, 15, 16, 18]      # LivePortrait's own point numbers
if __name__ == "__main__":
    part, parts, quick = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 0
    torch.set_num_threads(7); w = HERE / "weights"
    lp = LivePortraitWrapper(InferenceConfig(flag_force_cpu=True, flag_use_half_precision=False, checkpoint_F=str(w / "base_models/appearance_feature_extractor.pth"), checkpoint_M=str(w / "base_models/motion_extractor.pth"),
        checkpoint_G=str(w / "base_models/spade_generator.pth"), checkpoint_W=str(w / "base_models/warping_module.pth"), checkpoint_S=str(w / "retargeting_models/stitching_retargeting_module.pth")))
    prep = lambda im: lp.prepare_source(cv2.resize(im, (256, 256), interpolation=cv2.INTER_AREA))
    cache = HERE / f"motion-{part}.pt"
    if not cache.exists(): torch.save([lp.get_kp_info(prep(f)) for f in imageio.get_reader(HERE / "motion.mp4")], cache)
    M = torch.load(cache); d0 = M[0]; rot = lambda k: get_rotation_matrix(k["pitch"], k["yaw"], k["roll"]); N = len(M) - 1; clock = 0
    mask = cv2.imread(str(HERE / "repo/src/utils/resources/mask_template.png")).astype(np.float32) / 255; done, t0 = 0, time.time()
    for name, pose, secs, says in SCENES:
        out = TALK / "frames" / name; out.mkdir(parents=True, exist_ok=True); n = round(secs * FPS); p = POSES[pose]; S = round(600 * p["scale"]); X, Y = round(572 + p["dx"] - S / 2), round(390 + p["dy"] - S / 2)
        amount = np.zeros((n, 6))
        for line, at in says:
            m = sync(TALK / f"assets/v{line}.wav", LINES[line - 1], FPS)[0]; a = round(at * FPS); m = m[:n - a]; amount[a:a + len(m)] = m
        pic = load(pose); full = np.asarray(pic.convert("RGB")); box = lambda im: im[Y:Y+S, X:X+S]; src = prep(box(full)); s = lp.get_kp_info(src); kp_s = lp.transform_keypoint(s); Rs = rot(s); mk = cv2.resize(mask, (S, S))
        todo = np.linspace(0, n - 1, quick).astype(int) if quick else range(n)
        for i in todo:
            f = out / f"{i:04d}.png"
            if i % parts != part or f.exists(): continue
            q = ((clock + i) * SPEED) % (2 * N); q = q if q <= N else 2 * N - q; lo = min(int(q), N - 1); mix = q - lo
            d = {k: M[lo][k] * (1 - mix) + M[lo + 1][k] * mix for k in ("exp", "t", "scale", "pitch", "yaw", "roll")}
            e = d["exp"] - d0["exp"]; b = max([BLINK[i - round(x * FPS)] for x in BLINKS[name] if 0 <= i - round(x * FPS) < len(BLINK)], default=0)
            e[:, LIPS] = 0; e[:, EYES] = (M[SHUT]["exp"] - d0["exp"])[:, EYES] * 1.3 * b
            feat = lp.extract_feature_3d(prep(box(np.asarray(put(pic, pose, tuple(map(float, amount[i]))).convert("RGB")))))
            t = s["t"] + d["t"] - d0["t"]; t[..., 2] = 0
            kp = s["scale"] * (d["scale"] / d0["scale"])[..., None] * (s["kp"] @ (rot(d) @ rot(d0).permute(0, 2, 1) @ Rs) + s["exp"] + e) + t[:, None]
            face = cv2.resize(lp.parse_output(lp.warp_decode(feat, kp_s, lp.stitching(kp_s, kp))["out"])[0], (S, S), interpolation=cv2.INTER_CUBIC)
            img = full.copy(); img[Y:Y+S, X:X+S] = np.clip(face * mk + box(full) * (1 - mk), 0, 255).astype(np.uint8)
            tmp = f.with_suffix(".tmp.png"); cv2.imwrite(str(tmp), img[..., ::-1]); tmp.replace(f); done += 1
        clock += n
    print("part", part, done, "frames", f"{time.time() - t0:.0f}s", flush=True)
