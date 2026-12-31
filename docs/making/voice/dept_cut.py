# Cuts "감사합니다" off lines 2-7 and brings every line to the same loudness as the greeting -> department-ai-talk-v5/assets/v1..v7.wav
import soundfile as sf, numpy as np
g, sr = sf.read('listen/2.wav'); lines = {1: (g, 0, 3.27)} | {n: (sf.read(f'dept/{n}-full.wav')[0], 0, e) for n, e in {2: 2.58, 3: 2.84, 4: 3.12, 5: 3.30, 6: 4.58, 7: 4.96}.items()}
loud = lambda x: np.sqrt((x[np.abs(x) > .02] ** 2).mean()); want = loud(g[:int(3.2 * sr)])
for n, (x, a, b) in lines.items():
    x = x[int(a * sr):int(b * sr)].copy(); k = int(.07 * sr); tail = np.abs(x[-k:]).max(); x[-k:] *= np.linspace(1, 0, k); x *= min(want / loud(x), .95 / np.abs(x).max())
    sf.write(f'../department-ai-talk-v5/assets/v{n}.wav', np.concatenate([x, np.zeros(int(.15 * sr))]), sr, subtype='PCM_16'); print(n, round(len(x) / sr, 2), 'before the fade', round(tail, 3), 'loud', round(loud(x), 3))
