# The department film's lines 2-7 in the voice the user chose (own-5-2: ref-5.wav, seed 2). Line 1 is cut from listen/2.wav.
import sys, time, torch, soundfile as sf
from pathlib import Path
from qwen_tts import Qwen3TTSModel
out = Path(__file__).parent; sys.path.insert(0, str(out.parent / "department-ai-talk")); from lines import LINES
torch.set_num_threads(6); part = int(sys.argv[1])
model = Qwen3TTSModel.from_pretrained("C:/tsAiWorkspace/voice-clone/models/1.7B-Base", device_map="cpu", dtype=torch.float32)
for n in range(2 + part, 8, 2):
    torch.manual_seed(2); t = time.time()
    wavs, sr = model.generate_voice_clone(text=LINES[n-1].replace("에이아이", "AI") + " 감사합니다!", language="Korean", ref_audio=str(out / "ref-5.wav"), ref_text="안녕하세요, AI 프로덕트 엔지니어 강연배입니다!", max_new_tokens=160)
    sf.write(out / f"dept/{n}-full.wav", wavs[0], sr); print("line", n, f"{len(wavs[0])/sr:.1f}s", f"{time.time()-t:.0f}s to make", flush=True)
