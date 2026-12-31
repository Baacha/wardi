import sys,gzip,os
from al import heard
s,i,a,b,st=sys.argv[1],*map(int,sys.argv[2:6]); f=f'x-{s}-{i}-{a}.tmp'; open(f,'wb').write(gzip.open(f'../job/out/{s}-{i}.json.gz').read()); W,d=heard(f); os.remove(f)
for t in range(a*60,min(b*60,int(d)),st): print(f'{t//60}:{t%60:02d}',' '.join(w[3] for w in W if t<=w[0]<t+st)[:int(sys.argv[6])])
