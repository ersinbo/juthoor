"""Render public samples with Juthoor's existing offline speech worker."""
from pathlib import Path
import base64, json, os, subprocess, sys, time, hashlib
base=Path(sys.argv[1]).resolve()
out=Path(__file__).parent/'dist'
assets=out/'speech'
assets.mkdir(exist_ok=True)
samples=json.loads((out/'readings.json').read_text())
texts=json.loads((out/'samples.json').read_text())
targets={**{'s'+str(i):t[1] for i,t in enumerate(texts)}}
targets.update({w[0]:w[0] for k in ('s0','s1') for w in samples[k]})
env=dict(os.environ,NUMBA_CACHE_DIR='/tmp/juthoor-numba',MPLCONFIGDIR='/tmp/juthoor-mpl',PYTHONDONTWRITEBYTECODE='1')
proc=subprocess.Popen([base/'.venv-silma/bin/python','-u',base/'scripts/silma_worker.py'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env=env)
items={}
try:
 for key,t in targets.items():
  file=assets/(hashlib.sha256(t.encode()).hexdigest()[:16]+'.mp3')
  if not file.exists():
   start=time.time()
   print(json.dumps({'text':t}),file=proc.stdin,flush=True)
   response=json.loads(proc.stdout.readline())
   if 'error' in response:raise RuntimeError(response['error'])
   result=subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:0','-af','loudnorm=I=-18:TP=-2:LRA=7,apad=pad_dur=0.15','-ar','24000','-b:a','80k','-f','mp3','pipe:1'],input=base64.b64decode(response['audio']),stdout=subprocess.PIPE,check=True)
   assert len(result.stdout)>2000
   file.write_bytes(result.stdout)
   print(len(items)+1,len(targets),key,round(time.time()-start,1),len(result.stdout),flush=True)
  items[key]='speech/'+file.name
finally:
 proc.stdin.close()
 proc.wait()
(assets/'NOTICE.txt').write_text('Synthetic speech generated with the Juthoor SILMA worker.\n'+(base/'data/tts/silma/NOTICE.txt').read_text().replace('Local CPU synthesis','Local synthesis').replace('See REFERENCE-NOTICE.txt.', 'See attribution below.')+(base/'data/tts/silma/REFERENCE-NOTICE.txt').read_text()+'\n\nIndividual word packs, First lessons and sentence recordings use locally synthesized Piper Arabic (Jordan), Kareem medium.\nModel and training data information:\nhttps://huggingface.co/rhasspy/piper-voices/tree/v1.0.0/ar/ar_JO/kareem/medium\nhttps://github.com/AliMokhammad/arabicttstrain/\n')
(out/'voices.js').write_text('const clips='+json.dumps(items,ensure_ascii=False)+';\n')
