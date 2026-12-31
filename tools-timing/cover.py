import json
S=json.load(open('/home/user/wardi-app-src/data/surahs.json'))
for k in('dirir','faruq'):
    full=[];part=[]
    for i,a in enumerate(json.load(open(f'/home/user/wardi-app-src/data/tv-{k}.json'))):
        n=sum(1 for x in a if x)
        if n==len(a): full.append(S[i][0])
        elif n: part.append(f'{S[i][0]} {n}/{len(a)}')
    print(k,'FULL',full,'PART',part)
