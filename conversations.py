"""Compile original conversation scripts with word-specific teaching notes."""
from pathlib import Path
import json,re
base=Path(__file__).parent
def compile_dialogues():
    stories=[]
    for number,block in enumerate((base/'conversations.txt').read_text().strip().split('\n\n'),26):
        header,*lines=block.splitlines()
        level,ar,en,left,right,task=header[2:].split('|')
        parts=[]
        while lines:
            a,b,literal=lines.pop(0).split('|')
            words=re.findall(r'[\u0621-\u065f\u0670\u0671]+',a)
            english=re.findall(r"\w+(?:['’]\w+)*",b)
            info=[]
            for w in words:
                gloss,lemma,root,pos,positions,note=lines.pop(0).split('|')
                indices=list(map(int,positions.split()))
                assert indices==sorted(set(indices)) and 0<=min(indices)<=max(indices)<len(english),(a,w,b,indices,english)
                assert gloss and lemma and pos and note,(a,w)
                info.append(dict(gloss=gloss,lemma=lemma,root=root,pos=pos,englishPositions=indices,
                    features={},grammar=note,source='Juthoor · dialogue notes',reviewed=True))
            assert set(range(len(english)))=={n for w in info for n in w['englishPositions']},(a,b)
            parts.append(dict(a=a,b=b,literal=literal,speaker=[left,right][len(parts)%2],info=info))
        assert len(parts)>=4
        stories.append(dict(id='s'+str(number),level=level,ar=ar,en=en,task=task,parts=parts))
    return stories
if __name__=='__main__':
    stories=compile_dialogues()
    print(len(stories),'dialogues',sum(len(p['info']) for x in stories for p in x['parts']),'words')
    (base/'dist/conversations.json').write_text(json.dumps(stories,ensure_ascii=False,indent=2)+'\n')
