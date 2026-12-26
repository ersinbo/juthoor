"""Generate offline word data from allowlisted public readings only."""
import os,sys,json,re
from pathlib import Path
src=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(src))
os.environ.update(DATABASE_URL='sqlite:///:memory:',CAMELTOOLS_DATA=str(src/'.camel_tools'),HF_HUB_OFFLINE='1',PYTHONDONTWRITEBYTECODE='1')
from app.services.contextual import analyze_document,context_model
out=Path(__file__).parent/'dist'
def read(f):return json.loads((out/f).read_text())
def write(f,x):(out/f).write_text(json.dumps(x,ensure_ascii=False,separators=(',',':')))
assert context_model() is not None
data={}
for k,texts in [('s',[s[1] for s in read('samples.json')]),('h',[h['arabic'] for h in read('nawawi40.json')['hadiths']])]:
 for i,text in enumerate(texts):
  tokens,analyses=analyze_document(text)
  data[k+str(i)]=[[t['surface'],a.get('lemma'),a.get('root'),a.get('gloss'),a.get('pos'),a.get('features',{}),a.get('analysis_mode')] for t,a in zip(tokens,analyses) if a]
  if i%10==0:print(k,i,len(tokens),flush=True)
write('readings.json',data)
