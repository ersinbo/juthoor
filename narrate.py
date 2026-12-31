"""Generate one reusable narration clip per graded sentence using the local SILMA worker."""
import base64, hashlib, json, os, subprocess, sys, time
from pathlib import Path
out=Path(__file__).parent/'dist'
stories=json.loads((out/'conversations.json').read_text())+json.loads((out/'graded.json').read_text())
def filename(t):
    return 'speech/'+hashlib.sha256(t.encode()).hexdigest()[:16]+'.mp3'
def index():
    mapping={p['a']:filename(p['a']) for x in stories if all((out/filename(v['a'])).is_file() for v in x['parts']) for p in x['parts']}
    (out/'narration.js').write_text('const narration='+json.dumps(mapping,ensure_ascii=False,indent=2)+';\n')
    print(len(mapping),'sentences indexed')
if __name__=='__main__':
    if sys.argv[1]=='--index':
        index()
        sys.exit()
    base=Path(sys.argv[1]).resolve()
    env=dict(os.environ,NUMBA_CACHE_DIR='/tmp/juthoor-numba',MPLCONFIGDIR='/tmp/juthoor-mpl',PYTHONDONTWRITEBYTECODE='1',HF_HUB_OFFLINE='1',JUTHOOR_SPEECH_DEVICE='cpu')
    proc=subprocess.Popen([base/'.venv-silma/bin/python','-u',base/'scripts/silma_worker.py'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env=env)
    try:
        for x in stories:
            if '--dialogues' in sys.argv and not x.get('task'):continue
            for j,p in enumerate(x['parts']):
                t=p['a']
                path=out/filename(t)
                if path.exists():continue
                start=time.monotonic()
                print(json.dumps({'text':t}),file=proc.stdin,flush=True)
                result=json.loads(proc.stdout.readline())
                if 'error' in result:raise RuntimeError(result['error'])
                data=subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:0','-af','loudnorm=I=-18:TP=-2:LRA=7,apad=pad_dur=0.18','-ar','24000','-b:a','80k','-f','mp3','pipe:1'],input=base64.b64decode(result['audio']),stdout=subprocess.PIPE,check=True).stdout
                if len(data)<5000:raise ValueError(t)
                path.write_bytes(data)
                print(x['id'],j,round(time.monotonic()-start,1),len(data),flush=True)
    finally:
        proc.stdin.close()
        proc.wait()
