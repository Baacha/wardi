# seg(): start second of every verse in a lesson, with a measure of how sure it is.
import sys
from al import heard, align, opening, words
def starts(P, keys, lo, hi):
    """For each verse take the first word of its first solid run; a lone early match does not count."""
    S = {}
    for k in keys:
        x = P.get(k, []); n = len(words(k)); b = None
        if not x: continue
        need = min(3, max(1, n - 1))
        for i in range(len(x)):
            run = [y for y in x[i:] if y[1] - x[i][1] <= 25]
            if len(run) >= min(need, len(x)) and x[i][0] <= max(3, n * .4): b = x[i]; break
        cov = len({y[0] for y in x}) / n
        if not b and n > 2: # two of its first words close together, in their right order, are enough
            for y, z in zip(x, x[1:]):
                if y[0] <= 1 and z[0] - y[0] <= 2 and z[1] - y[1] <= 5 and len(y[3]) > 2 and len(z[3]) > 2: b = y; cov = max(cov, .4); break
        if b and cov >= .4: S[k] = (max(lo, b[1] - .6 - .45 * b[0]), round(cov, 2), len(x))
    return S
def lesson(f, keys):
    W, dur = heard(f); o = opening(W); P = align(W, keys, o); lesson.first = {k: round(P[k][0][1], 1) for k in keys if P.get(k)}; return starts(P, keys, o, dur), o, dur, W
if __name__ == '__main__':
    f, s, a, b = sys.argv[1], *map(int, sys.argv[2:5]); keys = [f'{s}:{i}' for i in range(a, b + 1)]
    S, o, dur, W = lesson(f, keys); print('found', len(S), 'of', len(keys), 'opening', o); L = [(k, *S[k]) for k in keys if k in S]
    for i, (k, t, c, n) in enumerate(L):
        e = L[i + 1][1] if i + 1 < len(L) else dur
        print(k, f'{int(t//60)}:{int(t%60):02d}', f'{e-t:.0f}s', c, '|', ' '.join(w[3] for w in W if t - 5 <= w[0] < t)[-50:], '>>', ' '.join(w[3] for w in W if t <= w[0] < t + 14)[:110])
    print('missing', [k for k in keys if k not in S])
