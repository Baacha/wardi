# build.py <sheikh> <dir of transcripts> <outdir>: writes seg-<sheikh>.json (raw starts), resumable per lesson
import json, gzip, os, sys, tempfile
from multiprocessing import Pool
from seg import lesson
A = '/home/user/wardi-app-src/data/'
Q = json.load(open('/tmp/claude-0/s/719146163574/scratchpad/q/qcu.json'))['verses']; ALL = [v['verse_key'] for v in Q]; IX = {k: i for i, k in enumerate(ALL)}
def one(a):
    s, i, lo, hi, d, out = a; o = f'{out}/{s}-{i}.json'
    if os.path.exists(o): return
    f = f'{d}/{s}-{i}.json.gz'
    if not os.path.exists(f): print('no transcript', s, i, flush=True); return
    t = f'{out}/{s}-{i}.tmp'; open(t, 'wb').write(gzip.open(f).read())
    S, op, dur, W = lesson(t, ALL[lo:hi]); os.remove(t)
    json.dump({'lo': lo, 'hi': hi, 'open': op, 'dur': dur, 's': S, 'first': lesson.first}, open(o, 'w')); print(s, i, ALL[lo], ALL[hi - 1], 'found', len(S), '/', hi - lo, 'opening', op, flush=True)
def jobs(s, d, out):
    L = [(i, x) for i, x in enumerate(json.load(open('/tmp/claude-0/s/719146163574/scratchpad/asr/src.json'))[s]['l']) if x[1]]; J = []
    L.sort(key=lambda a: IX[f'{a[1][1]}:{a[1][2]}'])
    for j, (i, x) in enumerate(L):
        lo = IX[f'{x[1]}:{x[2]}']; hi = IX[f'{L[j+1][1][1]}:{L[j+1][1][2]}'] if j + 1 < len(L) else len(ALL)
        J.append((s, i, lo, hi, d, out))
    return J
if __name__ == '__main__':
    s, d, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
    with Pool(4) as p: list(p.imap_unordered(one, sorted(jobs(s, d, out), key=lambda a: a[3] - a[2]), chunksize=1))
