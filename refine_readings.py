"""Conservative corrections to CAMeL output. Run after prepare.py."""
import json
from pathlib import Path
path=Path(__file__).parent/'dist/readings.json'
data=json.loads(path.read_text())
# Exact lemma AND expected original root. Never replace alif globally.
roots={('رَأَى','راي'):'رأي',('قَرَأ','قرا'):'قرأ',('شَيْء','شيا'):'شيأ',
       ('هادِئ',''):'هدأ',('دافِئ',''):'دفأ',('قِراءَة',''):'قرأ',('لُغَة',''):'لغو'}
changed=0
for rows in data.values():
 for row in rows:
  key=(row[1],row[2])
  if key in roots:
   row[2]=roots[key]
   changed+=1
# Case and syntactic state are occurrence-specific.
for i,word,features in [(3,'لَيْلَى',dict(stt='d',cas='n')),(12,'تَحْتَ',dict(stt='c',cas='a')),(27,'شَيْءٍ',dict(cas='g'))]:
 row=data['s1'][i]
 assert row[0]==word
 row[5].update(features)
path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
print('Corrected roots:',changed)
