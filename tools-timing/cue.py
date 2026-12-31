import json,gzip,re,glob,os,sys
from multiprocessing import Pool
from al import heard
C=re.compile(r'^(sabab|sababu|sababta|sababki|sabaabu)\w*$'); N=re.compile(r'n[uo]+[sz]+[uo]+l|muzuul|musuu|nuzuul|usuul|soo ?deg|kusoo')
def one(g):
    k,i=re.search(r'(\w+)-(\d+)\.json',g).groups(); t=f'c-{k}-{i}.tmp'; open(t,'wb').write(gzip.open(f'../job/out/{k}-{i}.json.gz').read()); W,d=heard(t); os.remove(t)
    x=json.load(open(g)); s=sorted((v[0],q) for q,v in x['s'].items()); o=[]
    for (a,p),(b,q) in zip(s,s[1:]):
        for j,w in enumerate(W):
            if max(a+20,b-120)<=w[0]<b-4 and C.match(w[3]) and N.search(' '.join(y[3] for y in W[j+1:j+4])):
                o.append((k,int(i),p,q,round(b-w[0]),round(w[0]-a),' '.join(y[3] for y in W[max(0,j-5):j+9]))); break
    return o
if __name__=='__main__':
    with Pool(4) as p: R=[y for z in p.imap_unordered(one,glob.glob('seg1/*.json')) for y in z]
    json.dump(R,open('cue.json','w'),ensure_ascii=False); print(len(R),'dirir',sum(r[0]=='dirir' for r in R))
    for r in sorted(R)[::max(1,len(R)//45)]: print(*r)
