"""Build the practice bank. The first choice in the source is the key."""
import json
from pathlib import Path
src=Path(__file__).parent
out=src/'dist'
lines=(src/'practice.txt').read_text().splitlines()
stories={'s'+str(i):t[1] for i,t in enumerate(json.loads((out/'samples.json').read_text()))}
stories.update({x['id']:' '.join(p['a'] for p in x['parts']) for x in json.loads((out/'graded.json').read_text())})
stories.update({x['id']:' '.join(p['a'] for p in x['parts']) for x in json.loads((out/'conversations.json').read_text())})
bank={}
assert len(lines)==3*len(stories)
for i in range(0,len(lines),3):
    key,topic,phrase=lines[i].split('|')
    assert key not in bank and phrase in stories[key],key
    questions=[]
    for line in lines[i+1:i+3]:
        q,right,a,b,explain=line.split('|')
        assert len({right,a,b})==3 and all([q,right,a,b,explain])
        questions.append(dict(prompt=q,choices=[right,a,b],explain=explain))
    bank[key]=dict(topic=topic,phrase=phrase,questions=questions)
assert bank.keys()==stories.keys()
(out/'practice.json').write_text(json.dumps(bank,ensure_ascii=False,indent=2)+'\n')
