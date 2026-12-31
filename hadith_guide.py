"""Bind editorial learning aids to exact excerpts from the unmodified Arabic."""
import json,re,unicodedata
from pathlib import Path
base=Path(__file__).parent
def plain(t):
    return ''.join(c for c in unicodedata.normalize('NFC',t) if not unicodedata.combining(c)).translate(str.maketrans('أإآٱ','اااا')).replace('ـ','')
sources=json.loads((base/'dist/nawawi40.json').read_text())['hadiths']
guide=(base/'hadith-guide.txt').read_text().splitlines()
aids=dict(l.split('|') for l in (base/'hadith-aids.txt').read_text().splitlines())
assert len(sources)==len(guide)==42
rows=[]
for n,(h,l) in enumerate(zip(sources,guide),1):
    title,phrase,note=l.split('|')
    matches=list(re.finditer(r'[\u0621-\u065f\u0670\u0671]+',h['arabic']))
    length=len(phrase.split())
    for i in range(len(matches)-length+1):
        excerpt=h['arabic'][matches[i].start():matches[i+length-1].end()]
        if plain(excerpt)==plain(phrase):break
    else:raise ValueError((n,phrase))
    row=dict(title=title,phrase=excerpt,note=note)
    if str(n) in aids:
        row['aid']=aids.pop(str(n))
        row['incomplete']=n in {6,8,9,10,16,19,25,31,33,36,37,40}
    rows.append(row)
assert not aids
(base/'dist/hadith-guide.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
