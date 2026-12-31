# Mouth amounts for every video frame, from the script and the real sound: syllable edges are placed where the voice dips.
import wave, numpy as np
from scipy.ndimage import gaussian_filter1d
# Lip shapes follow how each Korean letter is made. Order of a shape: a, e, o, i, u, tongue tip (same as mouth.draw).
def shape(a=0., e=0., o=0., i=0., u=0., tip=0.): return np.array([a, e, o, i, u, tip])
AH, EH, OH, EE, OO, EO, EU = shape(a=.95), shape(a=.1, e=.85), shape(o=1.), shape(i=.95), shape(u=1.), shape(a=.5, o=.35), shape(e=.1, i=.45)
# the 21 vowels as (start, end): plain ones hold one shape, y- glides start spread, w- glides start puckered
V = [(AH,AH),(EH,EH),(EE,AH),(EE,EH),(EO,EO),(EH,EH),(EE,EO),(EE,EH),(OH,OH),(OH,AH),(OO,EH),(OO,EH),(EE,OH),(OO,OO),(OO,EO),(OO,EH),(OO,EE),(EE,OO),(EU,EU),(EU,EE),(EE,EE)]
LIP, TIP, TEETH, BACK = {6, 7, 8, 17}, {2, 3, 4, 5, 16}, {9, 10, 12, 13, 14}, {0, 1, 15}      # first consonants: m b pp p / n d tt r t / s ss j jj ch / g kk k (ng and h have no lip shape of their own)
LIP_END, TIP_END = {10, 14, 16, 17, 18, 26}, {4, 5, 6, 7, 8, 11, 12, 13, 15, 19, 20, 22, 23, 25}      # final consonants; s, j, ch at the end are said as t
def consonant(kind, v):      # the lips already take the rounding of the vowel beside it
    if kind == "lip": return shape()
    rnd = shape(o=v[2], u=v[4]) * .85; flat = 1 - min(1, (v[2] + v[4]) * 1.1)
    if kind == "tip": return rnd + (v * .45 + shape(i=.2)) * flat + shape(tip=1)      # keeps part of the vowel, else every consonant shuts the mouth and vowels look small
    if kind == "teeth": return rnd + (v * .3 + shape(i=.35)) * flat
    return v * .85
# how open (first band) and how "front" (second band) each vowel should sound, -1..1: tells a / i / o apart so edges are not guessed from loudness alone
A = dict(zip(range(21), [(1,-.4),(.5,.6),(.9,0),(.4,.7),(.6,-.6),(.1,.8),(.4,0),(0,.8),(-.3,-1),(.8,-.5),(.4,.4),(0,.4),(-.4,-.7),(-.7,-.8),(.2,-.6),(.1,.4),(-.7,.4),(-.7,-.4),(-.6,0),(-.6,.6),(-.9,1)]))
def timbre(x, sr, n):
    f = np.fft.rfftfreq(1200, 1 / 24000); y = x[::sr // 24000]; win = np.hanning(600); out = np.zeros((n, 2))
    for i in range(n):
        c = y[max(0, i * 240 - 180): i * 240 + 420]; m = np.abs(np.fft.rfft(np.pad(c, (0, 600 - len(c))) * win, 1200)) ** 2
        e = lambda a, b: np.log(m[(f >= a) & (f < b)].sum() + 1e-9)
        out[i] = e(650, 1200) - e(180, 480), e(1900, 3200) - e(650, 1500)
    return out
def rests(db, spans, text):      # quiet stretches (1/100 s) where the mouth should be shut, with the number of the syllable that follows
    quiet = db < np.percentile(db, 90) - 18; out = []; i = 0; word = {0, len(spans)} | {len([c for c in text[:p] if "가" <= c <= "힣"]) for p, c in enumerate(text) if c == " "}
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j] == quiet[i]: j += 1
        if quiet[i]:
            end = j; mid = (i + j) / 200; k = 0 if i == 0 else len(spans) if j == len(quiet) else min(range(1, len(spans)), key=lambda q: abs((spans[q - 1][2] + spans[q][1]) / 2 - mid))
            if k == 0: j = min(j, round(spans[0][1] * 100))      # the first sound starts softly: open with it, not once it is loud
            if k in (0, len(spans)) or (k in word and j - i >= 9): out.append((i, j, k))
        i = end if quiet[i] else j
    if not out or out[-1][2] != len(spans): out.append((len(db), len(db), len(spans)))
    return out
def sync(path, text, fps=30, lead=.04):
    w = wave.open(str(path)); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    hop = sr // 100; r = np.array([np.sqrt((x[i:i+hop] ** 2).mean()) for i in range(0, len(x) - hop, hop)]); r = gaussian_filter1d(r, 1)
    db = 20 * np.log10(r + 1e-6); on = db > np.percentile(db, 90) - 28
    def flip(value, shorter):              # remove runs of `value` shorter than this many 1/100 s
        i = 0
        while i < len(on):
            j = i
            while j < len(on) and on[j] == on[i]: j += 1
            if on[i] == value and i and j < len(on) and j - i < shorter: on[i:j] = not value
            i = j
    flip(False, 10); flip(True, 14)        # short gaps are consonants, short sounds inside a pause are breath
    voiced = np.flatnonzero(on); syl = [c for c in text if "가" <= c <= "힣"]; n, T = len(syl), len(voiced); mean = T / n
    dip = np.append((db[voiced] - db[voiced].min()) / np.ptp(db[voiced]), 0)
    # a pause may only fall after punctuation: every other place it could land is made expensive
    pause = np.zeros(T + 1); pause[1:T] = np.diff(voiced) > 1; seen = np.concatenate([[0], np.cumsum(pause)])
    stops = {len([c for c in text[:i] if "가" <= c <= "힣"]) for i, c in enumerate(text) if c in ",.?!"}
    tb = timbre(x, sr, len(r))[voiced]; tb = np.clip((tb - np.median(tb, 0)) / (np.percentile(tb, 85, 0) - np.percentile(tb, 15, 0)) * 1.6, -1.5, 1.5)
    loudw = np.clip((db[voiced] - np.percentile(db[voiced], 30)) / 8, 0, 1)      # vowels are the loud part, ignore the rest
    vow = [(ord(c) - 0xAC00) % 588 // 28 for c in syl]
    miss = np.stack([np.concatenate([[0], np.cumsum(loudw * ((tb - np.array(A[v])) ** 2).sum(1))]) for v in range(21)]); wsum = np.concatenate([[0], np.cumsum(loudw)])
    lo, hi = max(4, int(mean * .5)), int(mean * 2); INF = 1e9
    cost = np.full((n + 1, T + 1), INF); back = np.zeros((n + 1, T + 1), int); cost[0, 0] = 0
    for k in range(1, n + 1):
        for t in range(k * lo, min(T, k * hi) + 1):
            s = np.arange(max(0, t - hi), t - lo + 1); c = cost[k-1, s] + ((t - s) / mean - 1) ** 2 * 1.2 + .45 * (miss[vow[k-1], t] - miss[vow[k-1], s]) / (wsum[t] - wsum[s] + 1.5) + 9 * (seen[t] - seen[s + 1])
            m = int(c.argmin()); cost[k, t] = c[m] + (9 * (k not in stops) if pause[t] else dip[t]); back[k, t] = s[m]
    assert cost[n, T] < INF, "script does not fit the sound"
    cut = [T]
    for k in range(n, 0, -1): cut.append(back[k, cut[-1]])
    cut = cut[::-1]; rest = shape(); keys = []; level = np.percentile(r[voiced], 80);       # keys: (time, syllable number, shape)
    spans = [(ch, round(float(voiced[a] / 100), 2), round(float((voiced[b - 1] + 1) / 100), 2)) for ch, a, b in zip(syl, cut, cut[1:])]; gaps = rests(db, spans, text); T_ = [[a, b] for _, a, b in spans]
    for i, j, k in gaps:      # a syllable never reaches into a rest: the one before ends, and the one after starts, where its sound does
        if k: T_[k-1][1] = min(T_[k-1][1], i / 100); T_[k-1][0] = min(T_[k-1][0], T_[k-1][1] - .07)
        if k > 1: T_[k-2][1] = min(T_[k-2][1], T_[k-1][0])
        if k < n: T_[k][0] = min(max(T_[k][0], j / 100), T_[k][1] - .07)
    spans = [(ch, round(a, 2), round(b, 2)) for ch, (a, b) in zip(syl, T_)]
    for k, (ch, a, b) in enumerate(zip(syl, cut, cut[1:])):
        c = ord(ch) - 0xAC00; on_, v, coda = c // 588, c % 588 // 28, c % 28; ta, tb = T_[k]; d = tb - ta
        g = np.clip((r[voiced[a:b]].max() / level) ** .5, .85, 1.); v0, v1 = V[v][0] * g, V[v][1] * g
        kind = "lip" if on_ in LIP else "tip" if on_ in TIP else "teeth" if on_ in TEETH else "back" if on_ in BACK else None
        if kind: keys += [(ta, k, consonant(kind, v0)), (ta + .035, k, consonant(kind, v0))]
        if not np.allclose(v0, v1): keys += [(ta + (.04 if kind else 0), k, v0), (ta + d * .42, k, v0), (ta + d * .7, k, v1)] if V[v][0] is OO else [(ta + d * .25, k, v0), (ta + d * .52, k, v1), (ta + d * .68, k, v1)]      # w- glides hold the pucker long enough to be seen
        else: keys += [(ta + d * .35, k, v1), (ta + d * .68, k, v1)]
        if coda in LIP_END: keys.append((tb - .02, k, rest))
        elif coda in TIP_END: keys.append((tb - .02, k, consonant("tip", v1)))
    # The mouth rests only where the speaker does: before and after the line, and in quiet gaps between words. A gap inside a word is a held consonant, so the lips just wait there.
    for i, j, k in gaps:      # k: first syllable after the gap
        shut, start = i / 100 + (.04 if 0 < k < n else .1), j / 100 - .01
        keys = [(max(t_, start + .03) if q >= k else t_, q, m_) for t_, q, m_ in keys if q >= k or t_ < i / 100 + .01]
        if k: keys.append((shut, k - 1, rest))
        else: keys.append((0., -1, rest))
        if k < n: keys.append((max(start, shut) if k else max(start, 0.), k - .5, rest))
    keys.sort(key=lambda k: k[:2])
    t = np.arange(int((len(x) / sr + .2) * fps) + 1) / fps + lead; kt = [k[0] for k in keys]
    m = np.stack([np.interp(t, kt, [k[2][i] for k in keys]) for i in range(6)], 1)
    return gaussian_filter1d(m, .5, axis=0), spans
if __name__ == "__main__":      # each letter group must reach its own shape in a real line, or the rule table is wired wrong
    import sys; from pathlib import Path; T = Path(__file__).parent.parent / "department-ai-talk"; sys.path.insert(0, str(T)); from lines import LINES
    for n, line in enumerate(LINES, 1):
        m, sp = sync(T / f"assets/v{n}.wav", line, 100, 0); assert m[:, :5].sum(1).max() <= 1.0 and m.min() >= -1e-9
        w = wave.open(str(T / f"assets/v{n}.wav")); h = w.getframerate() // 100; x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
        db = 20 * np.log10(gaussian_filter1d(np.array([np.sqrt((x[i:i+h] ** 2).mean()) for i in range(0, len(x) - h, h)]), 1) + 1e-6); o = m[:, :5].sum(1)
        for i, j, k in rests(db, sp, line):      # nothing is said here, so the mouth must be shut and still
            a, b = (0 if k == 0 else i + 6), (j - 4 if k < len(sp) else j + 15)
            if k == len(sp): a = i + 13
            assert o[a:b].max(initial=0) < .05, (n, k, i, j, "mouth moves while nothing is said", o[i:j].round(2))
            print(n, f"{i/100:.2f}-{j/100:.2f}", "rest before", sp[k][0] if k < len(sp) else "end")
        for ch, a, b in sp:
            c = ord(ch) - 0xAC00; seg = m[int(a * 100):int(b * 100)]; on_, v = c // 588, c % 588 // 28
            if on_ in LIP: assert seg[:6, :5].sum(1).min() < .15, (n, ch, "lips must close")
            if on_ in TIP: assert seg[:6, 5].max() > .5, (n, ch, "tongue tip must rise")
            if v in (8, 13): assert seg[:, 2].max() + seg[:, 4].max() > .5, (n, ch, "lips must round")
            if v in (9, 14): assert (seg[:, 2] + seg[:, 4]).max() > .6 and seg[-(len(seg) * 2 // 3):, 0].max() > .3, (n, ch, "wa / wo must pucker, then open")
            if v == 20: assert seg[:, 3].max() > .45, (n, ch, "lips must spread")
            if v == 0: assert seg[:, 0].max() > .55, (n, ch, "mouth must open")
    print("ok")
