import sys,gzip,json
from al import heard,align,opening,words
from seg import starts
from build import ALL,jobs
s,i=sys.argv[1],int(sys.argv[2]); n=int(sys.argv[3]) if len(sys.argv)>3 else 999
j=[a for a in jobs(s,'','') if a[1]==i][0]; f=f'l-{s}-{i}.tmp'; open(f,'wb').write(gzip.open(f'../job/out/{s}-{i}.json.gz').read())
W,d=heard(f); import os; os.remove(f); K=ALL[j[2]:j[3]]; o=opening(W); P=align(W,K,o); S=starts(P,K,o,d)
m=lambda t:f'{int(t//60)}:{int(t%60):02d}'
print(s,i,'dur',m(d),'opening',m(o))
for k in K[:n]:
    if k in S: t=S[k][0]; print(k,m(t),S[k][1],'|',' '.join(w[3] for w in W if t<=w[0]<t+14)[:120])
    else: print(k,'--',len(words(k)),[(w,m(t),h) for w,t,q,h in P.get(k,[])][:8])
