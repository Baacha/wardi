import json,subprocess,sys,urllib.parse as u,gzip,os,time
n,k=int(sys.argv[1]),int(sys.argv[2]); T=json.load(open('tafsir.json')); os.makedirs('new',exist_ok=True)
L=[(s,i,T[s]['base']+u.quote(x[0]),x[1]) for s in T for i,x in enumerate(T[s]['l']) if x[1] and not os.path.exists(f'out/{s}-{i}.json.gz')]
# most-read surahs first: Al-Fatiha, Juz Amma, Al-Kahf, Ya-Sin to Al-Mulk, then the rest
def pr(x): c=x[3]; return 0 if c==1 or c>=78 else 1 if c in(18,36,67) else 2 if c>=50 else 3
L.sort(key=lambda x:(pr(x),x[3],x[1],x[0])); z=-(-len(L)//n)
for s,i,url,_ in L[k*z:(k+1)*z]:
    for a in range(4):
        if subprocess.run(['curl','-sfL','--retry','3','--max-time','600','-o','in.mp3',url]).returncode==0: break
        time.sleep(20)
    else: print('missing',s,i,flush=True); continue
    subprocess.run([sys.executable,'tx.py','in.mp3','o.json'],check=False)
    if os.path.exists('o.json'): gzip.open(f'new/{s}-{i}.json.gz','wb').write(open('o.json','rb').read()); os.remove('o.json')
