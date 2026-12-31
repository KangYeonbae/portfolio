# The whole entrance greeting, copying the way the user speaks in their own recording: python own.py threads take:seed ...
# "감사합니다" is spoken after it and cut later, so the rising ending is not clipped. No pitch or tone processing (it made the voice crack).
import sys, time, torch, soundfile as sf
from pathlib import Path
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(int(sys.argv[1])); out = Path(__file__).parent
model = Qwen3TTSModel.from_pretrained("C:/tsAiWorkspace/voice-clone/models/1.7B-Base", device_map="cpu", dtype=torch.float32)
text = "안녕하세요, AI 프로덕트 엔지니어 강연배입니다!! 번거롭던 일들을 쉽게 풀어낸 이야기, 저와 함께 둘러보실까요~? 감사합니다!"
for a in sys.argv[2:]:
    take, seed = a.split(":"); torch.manual_seed(int(seed)); t = time.time()
    wavs, sr = model.generate_voice_clone(text=text, language="Korean", ref_audio=str(out / f"ref-{take}.wav"), ref_text="안녕하세요, AI 프로덕트 엔지니어 강연배입니다!", max_new_tokens=200)
    sf.write(out / f"own-{take}-{seed}-full.wav", wavs[0], sr); print("done", take, seed, f"{len(wavs[0])/sr:.1f}s", f"{time.time()-t:.0f}s to make", flush=True)
