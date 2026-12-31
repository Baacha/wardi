import json,glob,re
S={k:[] for k in('dirir','faruq')}
for f in sorted(glob.glob('seg1/*.json')):
    x=json.load(open(f)); n=x['hi']-x['lo']; r=len(x['s'])/n; k,i=re.search(r'(\w+)-(\d+)\.json',f).groups()
    if r<.8: print('low',k,i,f"{len(x['s'])}/{n}")
for k in('dirir','faruq'):
    v=json.load(open(f'/home/user/wardi-app-src/data/tv-{k}.json'));seen=set()
    for s,a in enumerate(v):
        for n,x in enumerate(a):
            if x and (x[0],x[1]) not in seen:
                seen.add((x[0],x[1])); d=x[2]-x[1]
                if d>900 or d<5 or (len(x)>3 and x[4]-x[3]>4): print(k,f'{s+1}:{n+1}',x,round(d))
