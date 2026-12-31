# mk.py <segdir> [outdir]: data/tafsir.json + data/tv-<sheikh>.json from the starts found
import json, glob, os, re, sys, statistics as st
from build import ALL
d = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else '/home/user/wardi-app-src/data/'
src = json.load(open('/tmp/claude-0/s/719146163574/scratchpad/asr/src.json')); T = {}
# Al-Fatiha, set by hand from the transcripts: both sheikhs go through it more than once
HAND = {'dirir': {'1:1': [0, 3808.5, 4694], '1:2': [0, 2465.5, 2555.8], '1:3': [0, 2555.8, 2684.8], '1:4': [0, 2684.8, 2949.6], '1:5': [0, 2949.6, 3237.7], '1:6': [0, 3237.7, 3313.1], '1:7': [0, 3313.1, 3807.9]},
        'faruq': {'1:1': [0, 3545.8, 3585.2], '1:2': [0, 3585.2, 3629.9], '1:3': [0, 3629.9, 3650.4], '1:4': [0, 3650.4, 3675.2], '1:5': [0, 3675.2, 3690.3], '1:6': [0, 3690.3, 3698.9], '1:7': [0, 3698.9, 3745.5]}}
EARLY = {'dirir': {'49:9': 53}, 'faruq': {'2:256': 46, '4:7': 70, '5:11': 31, '19:77': 92, '32:18': 112}}
def put(o, n): json.dump(o, open(os.path.join(out, n), 'w'), ensure_ascii=False, separators=(',', ':'))
for s in src:
    V = {}; own = grp = 0; D = []; B = []
    for f in glob.glob(f'{d}/{s}-*.json'):
        i = int(re.search(r'-(\d+)\.json', f)[1]); x = json.load(open(f)); keys = ALL[x['lo']:x['hi']]; S = x['s']
        if not S: continue
        for k, dt in EARLY.get(s, {}).items(): # he tells why the verse was revealed before he recites it
            if k in S: S[k][0] -= dt
        o = [k for k in keys if k in S]
        a = None
        for b in o: # only recited, then explained with the next verse
            if a and S[b][0] - S[a][0] < 8 and a.split(':')[0] == b.split(':')[0]: del S[b]
            else: a = b
        # the opening verse of a surah was not matched: begin where its words are first heard, not at the next verse
        lead = {}
        for n, k in enumerate(keys):
            if k in S or not (n == 0 or k.endswith(':1')): continue
            nx = next((q for q in keys[n:] if q in S), None); pv = next((q for q in reversed(keys[:n]) if q in S), None)
            if not nx or nx.split(':')[0] != k.split(':')[0]: continue
            m = [x['first'][q] for q in keys[n:keys.index(nx)] if q in x.get('first', {})]
            at = x['open'] if n == 0 and x['open'] else min(m) - .6 if m else 0 if n == 0 else None
            if at is not None and at < S[nx][0] and (not pv or at > S[pv][0] + 3): S[nx][0] = max(at, 0)
        found = [k for k in keys if k in S]; end = {k: (S[found[j + 1]][0] if j + 1 < len(found) else x['dur']) for j, k in enumerate(found)}
        G = {k: [k] for k in found}; cur = None; wait = []
        for k in keys:
            if k in S: cur = k; G[k] = wait + G[k] if wait and wait[0].split(':')[0] == k.split(':')[0] else G[k]; wait = []
            elif cur and cur.split(':')[0] == k.split(':')[0]: G[cur].append(k)
            else:
                if wait and wait[0].split(':')[0] != k.split(':')[0]: wait = []
                wait.append(k); cur = None
        for k, g in G.items():
            n = [int(q.split(':')[1]) for q in g]; a = S[k][0]; b = end[k]; r = [i, round(a, 1), round(b, 1)] + ([min(n), max(n)] if len(g) > 1 else [])
            for q in g: V[q] = r
            own += len(g) == 1; grp += len(g) if len(g) > 1 else 0; D.append(b - a); B.append(len(g))
    V.update({k: v for k, v in HAND.get(s, {}).items() if k in V})
    A = []
    for k in ALL:
        c, n = map(int, k.split(':'))
        if n == 1: A.append([])
        A[c - 1].append(V.get(k, 0))
    T[s] = {'base': src[s]['base'], 'f': [x[0] for x in src[s]['l']]}; put(A, f'tv-{s}.json')
    if len(V) < len(ALL): T[s]['part'] = 1
    if D: print(s, 'on their own', own, 'in groups', grp, 'none', sum(k not in V for k in ALL), 'median s', round(st.median(D)), 'under 6s', sum(x < 6 for x in D), 'over 15 min', sum(x > 900 for x in D), 'largest group', max(B))
put(T, 'tafsir.json')
