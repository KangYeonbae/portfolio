# What each recording says, with word times (runs on this PC only)
import sys, numpy as np, soundfile as sf; from faster_whisper import WhisperModel
def load(f):
    x, sr = sf.read(f); n = int(len(x) / sr * 16000)
    return np.interp(np.arange(n) / 16000, np.arange(len(x)) / sr, x).astype(np.float32)
m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=6)
for f in sys.argv[1:]:
    s, _ = m.transcribe(load(f), language='ko', word_timestamps=True, beam_size=5)
    for x in s: print(f, x.text, '|', ' '.join(f'{w.word.strip()}[{w.start:.2f}-{w.end:.2f}]' for w in x.words))
