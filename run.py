import json,subprocess,sys,urllib.parse as u,gzip,os,time
n,k=int(sys.argv[1]),int(sys.argv[2]); T=json.load(open('tafsir.json')); L=[(s,i,T[s]['base']+u.quote(x[0])) for s in T for i,x in enumerate(T[s]['l'])]
os.makedirs('out',exist_ok=True)
for s,i,url in L[k::n]:
    for a in range(4):
        if subprocess.run(['curl','-sfL','--retry','3','--max-time','600','-o','in.mp3',url]).returncode==0: break
        time.sleep(20)
    else: print('missing',s,i,flush=True); continue
    subprocess.run([sys.executable,'tx.py','in.mp3','o.json'],check=False)
    if os.path.exists('o.json'): gzip.open(f'out/{s}-{i}.json.gz','wb').write(open('o.json','rb').read()); os.remove('o.json')
