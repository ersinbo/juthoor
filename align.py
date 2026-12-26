import os,sys,json,re,time
from pathlib import Path
src=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(src))
os.environ.update(DATABASE_URL='sqlite:///:memory:',CAMELTOOLS_DATA=str(src/'.camel_tools'),HF_HUB_OFFLINE='1')
from app.services.bilingual import align_words,model
from app.services.hadith_alignment import alignment
out=Path(__file__).parent/'dist'
def read(f):return json.loads((out/f).read_text())
assert model()
def pairs(a,e):
 e=re.sub(r'^\(\d+\)|\[\d+\]','',e)
 return {str(t['start']):t['phrase'] for t in align_words(a,e)['words'] if t['score']>=.2 and t['phrase']}
data={}
for i,h in enumerate(read('nawawi40.json')['hadiths']):
 a=h['arabic'];e='\n\n'.join(filter(None,[h['english']['narrator'],h['english']['text']]))
 data['h'+str(i)]={str(int(k)+p['start']):v for p in alignment(a,e) for k,v in pairs(a[p['start']:p['end']],p['text']).items()}
eng=read('english-saheeh.json')
start=time.time()
for i,c in enumerate(read('arabic.json')):
 data['q'+str(i)]=[pairs(v['text'],u['translation']) for v,u in zip(c['verses'],eng[i]['verses'])]
 if i%5==0 or i==1:print(i,round(time.time()-start),flush=True)
(out/'align.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
