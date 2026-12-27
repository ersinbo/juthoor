"""Index the corpus by verse, rejecting uncertain word boundaries."""
import sys,json,re,unicodedata as ud
from pathlib import Path
src=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(src))
from app.services.lexical_support import EXTRA_BUCKWALTER
from camel_tools.utils.charmap import CharMapper
mapper=CharMapper.builtin_mapper('bw2ar')
def bw(s):return mapper(s).translate(EXTRA_BUCKWALTER)
def clean(s):
 s=s.replace('وٰ','ا').replace('ىٰ','ى').replace('ٰ','ا').replace('هاذا','هذا').replace('هاذه','هذه').replace('ذالك','ذلك')
 return ''.join(c for c in s if ud.category(c).startswith('L') and c not in 'ـۥۦ').replace('ٱ','ا').replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ى','ي')
dst=Path(__file__).parent/'dist'
words={}
vocatives={}
for line in (src/'data/quran/morphology-source.txt').read_text().splitlines():
 if not line.startswith('('):continue
 loc,form,pos,features=line.split('\t')
 c,v,w,n=map(int,re.findall('[0-9]+',loc))
 a=words.setdefault((c,v),{}).setdefault(w,['','','',[],[]])
 a[0]+=bw(form)
 if pos=='VOC' and 'ya+' in features:vocatives[c,v,w]=(a[0],len(a[3])+1)
 a[3].append(pos)
 for f in features.split('|'):
  if f.startswith('LEM:'):a[1]=bw(f[4:])
  elif f.startswith('ROOT:'):a[2]=bw(f[5:]).translate(str.maketrans('أإآءؤئ','ا'*6))
  elif f not in ('PREFIX','SUFFIX','STEM') and ':' not in f and '+' not in f:a[4].append(f)
res=[];total=bad=0
from difflib import SequenceMatcher
for chapter in json.loads((dst/'arabic.json').read_text()):
 rows=[]
 for verse in chapter['verses']:
  original=[w for w in verse['text'].split() if clean(w)]
  data=list(words[chapter['id'],verse['id']].values())
  # The Uthmani corpus joins the vocative prefix to the following noun.
  # Split only where the displayed edition has a standalone matching particle.
  offset=4 if verse['id']==1 and chapter['id'] not in (1,9) and list(map(clean,original[:4]))==list(map(clean,first)) else 0
  expanded=[]
  for j,item in enumerate(data,1):
   prefix=vocatives.get((chapter['id'],verse['id'],j))
   if prefix and offset+len(expanded)<len(original) and clean(original[offset+len(expanded)])==clean(prefix[0]):
    form,n=prefix
    expanded.append([form,'يَا','',item[3][:n],[]])
    item=[item[0][len(form):],item[1],item[2],item[3][n:],item[4]]
   expanded.append(item)
  data=expanded
  row=[None]*len(original)
  if offset:data=list(words[1,1].values())+data
  if chapter['id']==1 and verse['id']==1:first=original
  def assign(j,p):
   _,l,r,t,f=data[j];row[p]=[l,r,' + '.join(t),' · '.join(f)]
  if len(data)==len(original):
   for j,(x,y) in enumerate(zip(original,data)):
    if SequenceMatcher(None,clean(x),clean(y[0])).ratio()>=.66:assign(j,j)
  if len(data)!=len(original):
   for i,j,n in SequenceMatcher(None,[clean(w) for w in original],[clean(a[0]) for a in data],autojunk=False).get_matching_blocks():
    for p in range(n):assign(j+p,i+p)
  total+=len(row);bad+=row.count(None);rows.append(row)
 res.append(rows)
print('matched',total-bad,'of',total)
assert bad<total*.05
(dst/'grammar.json').write_text(json.dumps({'notice':(dst/'ROOT-NOTICE.txt').read_text(),'verses':res},ensure_ascii=False,separators=(',',':')))
