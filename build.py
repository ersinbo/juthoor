from pathlib import Path
import json,shutil,sys,re
src=Path(sys.argv[1]).resolve()
dst=Path(__file__).parent/'dist'
def write(name,obj):
 (dst/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
for folder in ['fonts','icons']:shutil.copytree(src/'app/static'/folder,dst/folder,dirs_exist_ok=True)
for f in ['arabic.json','chapters.json','english-saheeh.json','NOTICE.txt','ROOT-NOTICE.txt','root-index.json']:shutil.copy(src/'data/quran'/f,dst/f)
shutil.copy(src/'data/hadith/nawawi40.json',dst)
write('samples.json',[f.read_text().strip().split('\n',1) for f in sorted((src/'sample_texts').glob('0[12]-*.txt'))])
(dst/'manifest.webmanifest').write_text((src/'app/static/manifest.webmanifest').read_text().replace('/static/','./').replace('"/"','"./"'))
db=next((src/'.camel_tools/data/morphology_db').glob('*/morphology.db'))
shutil.copy(db.parent/'LICENSE',dst/'dictionary-LICENSE.txt')
lex={}
for line in db.read_text().split('###STEMS###')[1].split('###')[0].strip().splitlines():
 k,_,s=line.split('\t',2)
 d=dict(x.split(':',1) for x in s.split() if ':' in x)
 r=d.get('root','').replace('.','')
 a=[d['lex'].split('_')[0].split('-')[0],r if r.isalpha() and '#' not in r else '',d['gloss'].replace('_',' '),d['pos']]
 lex.setdefault(k,{})[tuple(a)]=float(d.get('pos_lex_logprob',-99))
write('lex.json',{k:sorted(v,key=v.get,reverse=True)[:6] for k,v in lex.items()})
# Reuse the desktop editor's curated connections and Anki templates.
import ast
tree=ast.parse((src/'app/services/islamic_connections.py').read_text())
notes=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and n.targets[0].id=='CONNECTIONS')
write('extras.json',dict(notes=notes,templates={f:(src/'app/static/anki'/f).read_text() for f in ('front.html','back.html','style.css')}))
formation=ast.parse((src/'app/services/word_formation.py').read_text())
rules={n.targets[0].id:ast.literal_eval(n.value) for n in formation.body if isinstance(n,ast.Assign) and n.targets[0].id in ('PATTERNS','PREFIXES')}
(dst/'formation.js').write_text('const formationRules = '+json.dumps(rules,ensure_ascii=False,indent=2)+';\n')
