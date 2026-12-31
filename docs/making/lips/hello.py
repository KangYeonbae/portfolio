# The entrance greeting (voice/listen/2.wav, chosen 12-31) as one scene "s8", made by scenes.py and clips.py without changing them.
# use: python hello.py check | python hello.py PART PARTS [quick] | python hello.py clip
import re, sys
from pathlib import Path
HERE = Path(__file__).parent; TALK = HERE.parent / "department-ai-talk"; sys.path[:0] = [str(HERE.parent / "character"), str(TALK)]
LINE = "안녕하세요, 에이아이 프로덕트 엔지니어 강연배입니다! 번거롭던 일들을 쉽게 풀어낸 이야기, 저와 함께 둘러보실까요?"
SECS = 8.6
if sys.argv[1] == "check":
    from sync import sync
    m, spans = sync(TALK / "assets/v8.wav", LINE, 25); print(len(m), " ".join(f"{c}{a:.2f}" for c, a, b in spans))
elif sys.argv[1] == "clip":
    import clips
    clips.C["s8"] = ("pose-hands3", SECS, 0, 1024, 62, .745, True); clips.START["s8"] = 0; print(clips.make("s8"))
else:
    src = (HERE / "scenes.py").read_text(encoding="utf8")
    src = re.sub(r"^SCENES = .*$", f'SCENES = [("s8", "hands", {SECS}, [(8, LEAD)])]', src, flags=re.M)
    src = re.sub(r"^BLINKS = .*$", 'BLINKS = {"s8": [1.4, 3.6, 6.2, 8.2]}', src, flags=re.M).replace("from lines import LINES", f"from lines import LINES; LINES = LINES + [{LINE!r}]")
    exec(compile(src, str(HERE / "scenes.py"), "exec"), {"__name__": "__main__", "__file__": str(HERE / "scenes.py")})
