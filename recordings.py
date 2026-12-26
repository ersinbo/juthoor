"""Generate verified recording coordinates only, without copying audio."""
import os,sys,json
from pathlib import Path
src=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(src))
os.environ['DATABASE_URL']='sqlite:///:memory:'
from app.services.quran import basmala_prefix_end
from app.services.quran_audio import matched_words
out=Path(__file__).parent/'dist'
audio=[]
grammar=json.loads((out/'grammar.json').read_text())['verses']
for chapter in json.loads((out/'arabic.json').read_text()):
 c=chapter['id']
 metadata=json.loads((src/f'data/audio-audit/{c}.json').read_text())
 assert len(metadata)==len(chapter['verses'])
 rows=[]
 for verse,remote in zip(chapter['verses'],metadata):
  a=verse['id']
  assert remote['verse_key']==f'{c}:{a}'
  line=verse['text']
  cut=basmala_prefix_end(line) if a==1 and c not in (1,9) else None
  row=audio[0][0].copy() if cut else []
  tokens,matches=matched_words(line[cut or 0:],[w for w in remote['words'] if w['char_type_name']=='word'])
  for hit in matches:
   coords=[w['location'] for w in hit['recording_words']]
   assert all(x.startswith(f'{c}:{a}:') and int(x.split(':')[2])>0 for x in coords)
   row.append([coords,hit['recorded_text'] if hit['shared_recording'] else ''])
  assert len(row)==len(grammar[c-1][a-1])
  rows.append(row)
 audio.append(rows)
(out/'recordings.json').write_text(json.dumps(audio,ensure_ascii=False,separators=(',',':')))
