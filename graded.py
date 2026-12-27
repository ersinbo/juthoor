"""Build the graded collection from sentence-aligned original texts."""
import re,json,os,sys
from pathlib import Path
out=Path(__file__).parent/'dist'
stories=[]
for block in (Path('graded.txt').read_text().strip()+'\n\n'+Path('beginners.txt').read_text().strip()).split('\n\n'):
 head,*lines=block.splitlines()
 level,ar,en,*focus=head[2:].split('|')
 parts=[]
 for line in lines:
  a,b,literal,*glosses=line.split('|')
  words=re.findall(r'[\u0621-\u065f\u0670\u0671]+',a)
  assert len(words)==len(glosses),(a,len(words),len(glosses))
  parts.append(dict(a=a,b=b,literal=literal,glosses=glosses))
 stories.append(dict(id='s'+str(len(stories)+2),level=level,ar=ar,en=en,parts=parts))
 if focus:stories[-1]['focus']=focus[0].split()
print(len(stories),'readings',sum(len(p['glosses']) for x in stories for p in x['parts']),'words',flush=True)
if len(sys.argv)<2:sys.exit()
src=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(src))
os.environ.update(DATABASE_URL='sqlite:///:memory:',CAMELTOOLS_DATA=str(src/'.camel_tools'),HF_HUB_OFFLINE='1',PYTHONDONTWRITEBYTECODE='1')
from app.services.contextual import analyze_document,context_model
assert context_model()
for x in stories:
 if '--only-new' in sys.argv and 'focus' not in x:
  x.update(json.loads((out/'graded.json').read_text())[int(x['id'][1:])-2])
  continue
 tokens,analyses=analyze_document('\n'.join(p['a'] for p in x['parts']))
 items=iter([(t['surface'],a) for t,a in zip(tokens,analyses) if a])
 for p in x['parts']:
  p['info']=[]
  for word,gloss in zip(re.findall(r'[\u0621-\u065f\u0670\u0671]+',p['a']),p.pop('glosses')):
   surface,a=next(items)
   assert surface==word,(surface,word)
   if not a.get('pos'):
    # Lexical entries absent from the bundled analyzer for these new stories.
    fallback={'سِنَّارَاتٍ':('سِنَّارَة','','noun'),'شَايًا':('شَاي','','noun'),'مِثْقَابٍ':('مِثْقَاب','ثقب','noun'),'مُسْرِعًا':('مُسْرِع','سرع','adj')}.get(word)
    if not fallback:raise ValueError('Missing word analysis: '+word)
    lemma,root,pos=fallback
    a=dict(lemma=lemma,root=root,pos=pos,features=dict(cas='g' if word.endswith('ٍ') else 'a',stt='i',gen='f' if lemma.endswith('ة') else 'm',num='p' if word.endswith('اتٍ') else 's'))
   p['info'].append(dict(gloss=gloss,lemma=a.get('lemma'),root=a.get('root'),pos=a.get('pos'),features=a.get('features',{}),source='Graded reading · word analysis'))
 assert next(items,None) is None
 print(x['id'],flush=True)
(out/'graded.json').write_text(json.dumps(stories,ensure_ascii=False,separators=(',',':')))
