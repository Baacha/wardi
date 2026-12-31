# Finds where each verse is explained in a lesson: aligns the verse words, in order, with what was heard.
import json, re, sys, unicodedata, bisect
R = '/tmp/claude-0/s/719146163574/scratchpad/'
AR = dict(zip('بتثجحخدذرزسشصضطظعغفقكلمنه', 'BTTJHHDDRDSXSDTD0KFKKLMNH')); AR['ة'] = 'T'
def ar(w):
    w = re.sub('[\u064b-\u065f\u06d6-\u06ed\u0640]', '', w)
    return ''.join(AR.get(c, '') for c in w).replace('0', '')
LA = [('sh', 'X'), ('kh', 'H'), ('dh', 'D'), ('th', 'T'), ('gh', 'K')]
L1 = dict(zip('btjxdrzsgfqklmnhvp', 'BTJHDRDSKFKKLMNHFB'))
def la(w):
    w = unicodedata.normalize('NFKD', w.lower())
    for a, b in LA: w = w.replace(a, b)
    return ''.join(c if c.isupper() else L1.get(c, '') for c in w)
def sk(w):
    s = ar(w) if re.search('[\u0621-\u064a]', w) else la(w)
    return re.sub(r'(.)\1+', r'\1', s)
def heard(f):
    """words heard: [time, skeleton, is_arabic_script, text], overlapping windows cut at their middle"""
    d = json.load(open(f)); W = []
    for i, (t0, _, ts, tk) in enumerate(d['w']):
        lo = t0 + (1 if i else 0); hi = t0 + 19; cur = ''; ct = None
        for t, c in list(zip(ts, tk)) + [(1e9, ' ')]:
            for ch in c:
                if ch in ' ▁|':
                    if cur and lo <= ct < hi: W.append([ct, sk(cur), bool(re.search('[\u0621-\u064a]', cur)), cur])
                    cur = ''; ct = None
                else:
                    if ct is None: ct = t
                    cur += ch
    return W, d['dur']
Q = {v['verse_key']: v['text_uthmani'] for v in json.load(open(R + 'q/qcu.json'))['verses']}
def words(k):
    t = Q[k].replace('\u0670', '\u0627')
    return [s for s in (sk(w) for w in t.split()) if s]
def sim(a, b):
    """similarity of two skeletons, 0..1; the start of a heard word may hold the whole verse word"""
    if a == b: return 1.0
    n, m = len(a), len(b)
    if abs(n - m) > 2: return 0.0
    p = list(range(m + 1))
    for i in range(1, n + 1):
        q = [i] + [0] * m
        for j in range(1, m + 1): q[j] = min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] != b[j - 1]))
        p = q
    return 1 - p[m] / max(n, m)
def opening(W):
    """seconds of plain recitation at the start (Faruq): the last early stretch written in Arabic letters"""
    end = 0
    for t in range(0, 1500, 20):
        x = [w for w in W if t <= w[0] < t + 20]
        if len(x) > 4 and sum(w[2] for w in x) / len(x) > .6: end = t + 20
        elif t - end > 100 and t > 60: break
    return end if end > 60 else 0
def align(W, keys, start=0, gapcost=.0015):
    H = [w for w in W if w[0] >= start and w[1]]; V = [(k, i, s) for k in keys for i, s in enumerate(words(k))]
    # also join neighbouring short heard words, since the recogniser splits Arabic differently
    S = []; 
    for j, w in enumerate(H):
        c = [w[1]]
        if j + 1 < len(H): c.append(w[1] + H[j + 1][1])
        S.append(c)
    memo = {}
    def score(s, c):
        b = 0
        for x in c:
            if (s, x) not in memo:
                v = sim(s, x); memo[s, x] = v if v >= .72 else 0
            b = max(b, memo[s, x])
        return b * min(len(s), 6) * (.35 if len(s) < 3 else 1)
    n, m = len(V), len(H); NEG = -1e9
    # best[i][j]: best total with verse words up to i, ending with word i matched to heard word j
    import numpy as np
    prev = np.zeros(m + 1); back = []
    T = np.array([h[0] for h in H]); B = np.full((n, m), -2, dtype=np.int32); sc = np.zeros((n, m))
    G = np.zeros(m); Gi = np.full(m, -1); last = np.full((n, m), 0.0)
    # state: F[j] = best total over all earlier verse words with last match before heard j
    F = np.zeros(m + 1); Fi = [(-1, -1)] * (m + 1); ptr = {}
    M_prev = None
    for i in range(n):
        s = V[i][2]; nF = F.copy(); nFi = list(Fi); 
        for j in range(m):
            q = score(s, S[j])
            if q <= 0: continue
            tot = F[j] + q; pj = Fi[j]
            # neighbours: the previous verse word was matched just before
            if M_prev is not None:
                a = max(0, j - 14)
                for g in range(j - 1, a - 1, -1):
                    if M_prev[g] > 0:
                        t2 = M_prev[g] + q + 2.0 * (1 - (j - g - 1) / 14)
                        if t2 > tot: tot = t2; pj = (i - 1, g)
            sc[i, j] = tot; ptr[i, j] = pj
        M_prev = sc[i].copy()
        run = -1; rj = None
        for j in range(m):
            if sc[i, j] > run: run = sc[i, j]; rj = (i, j)
            if run > nF[j + 1]: nF[j + 1] = run; nFi[j + 1] = rj
        F, Fi = nF, nFi
    p = Fi[m]; path = []
    while p and p[0] >= 0: path.append(p); p = ptr[p]
    path.reverse(); out = {}
    for i, j in path: out.setdefault(V[i][0], []).append((V[i][1], H[j][0], round(float(score(V[i][2], S[j])), 1), H[j][3]))
    return out
if __name__ == '__main__':
    f, s, a, b = sys.argv[1], *map(int, sys.argv[2:5]); W, dur = heard(f); o = opening(W); print('opening recitation', o, 'words', len(W), 'dur', round(dur))
    P = align(W, [f'{s}:{i}' for i in range(a, b + 1)], o)
    for i in range(a, b + 1):
        k = f'{s}:{i}'; x = P.get(k, []); print(k, f'{len(x)}/{len(words(k))}', [(w, f'{int(t // 60)}:{int(t % 60):02d}', h) for w, t, q, h in x][:7])
