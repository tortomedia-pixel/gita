# Rebuilds app/src/main/assets/www/data.js from the files in content/.
# Usage (from the project folder):  pip install indic_transliteration && python3 tools/build_data.py
import json,re,sys,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(os.path.join(ROOT,'content'))
OUT=os.path.join(ROOT,'app','src','main','assets','www','data.js')
from indic_transliteration.sanscript import transliterate as tr
d=json.load(open('verses.json'))
cnt={}
for x in d: cnt[x['c']]=cnt.get(x['c'],0)+1
M={}
errs=[]
for c in range(1,19):
    lines=[l for l in open(f'meanings/{c:02d}.txt',encoding='utf-8').read().split('\n') if l.strip()]
    nums=[]
    for l in lines:
        n,t=l.split('|',1); n=int(n); nums.append(n); M[(c,n)]=t.strip()
    if nums!=list(range(1,cnt[c]+1)): errs.append((c,len(nums),cnt[c],[n for n in range(1,cnt[c]+1) if n not in nums]))
print('errors:',errs)
ch=[]
for l in open('chapters.txt',encoding='utf-8'):
    if not l.strip(): continue
    n,name,sub,summ=l.rstrip('\n').split('|')
    ch.append(dict(n=int(n),name=name,sub=sub,sum=summ,count=cnt[int(n)]))
V=[]
for x in d:
    dv='\n'.join(x['lines'])
    te=tr(dv,'devanagari','telugu')
    ia=tr(dv,'devanagari','iast').replace('|','')
    V.append([x['c'],x['v'],x['spk'] or '',dv,te,ia.strip(),M[(x['c'],x['v'])]])
js='window.GITA='+json.dumps(dict(chapters=ch,verses=V),ensure_ascii=False,separators=(',',':'))+';'
open(OUT,'w',encoding='utf-8').write(js)
print(len(V),'verses', round(len(js.encode())/1e6,2),'MB')
print(V[0]); print(V[100][4]); print(V[100][5])
