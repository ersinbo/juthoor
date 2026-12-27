"""One-word offline SILMA bridge. Keep the model warm briefly between cards."""
import base64, json, os, re, select, subprocess, threading
from functools import lru_cache
from pathlib import Path
base=Path.home()/'Desktop/Arabic_lute'
lock=threading.Lock()
worker=timer=None

def stop():
    global worker
    with lock:
        if worker and not worker.poll():
            worker.terminate()
            try:worker.wait(5)
            except subprocess.TimeoutExpired:worker.kill()
        worker=None

@lru_cache(maxsize=256)
def generate(word):
    global worker,timer
    if not isinstance(word,str) or not re.fullmatch(r'[\u0621-\u063a\u0641-\u065f\u0670\u0671\u06d6-\u06ed]{1,64}',word):
        raise ValueError('Expected one Arabic word.')
    with lock:
        if timer:timer.cancel()
        try:
            if worker is None or worker.poll() is not None:
                env={k:v for k,v in os.environ.items() if k!='OPENAI_API_KEY'}
                worker=subprocess.Popen([base/'.venv-silma/bin/python','-B','-u',base/'scripts/silma_worker.py'],
                    cwd=base,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,env=env)
            worker.stdin.write(json.dumps({'text':word})+'\n')
            worker.stdin.flush()
            if not select.select([worker.stdout],[],[],150)[0]:
                worker.kill();worker.wait()
                raise ValueError('Speech model timed out.')
            wav=base64.b64decode(json.loads(worker.stdout.readline())['audio'],validate=True)
            data=subprocess.run(['/usr/bin/ffmpeg','-loglevel','error','-i','pipe:0','-af','loudnorm=I=-18:TP=-2:LRA=7,apad=pad_dur=0.15','-ar','24000','-b:a','80k','-f','mp3','pipe:1'],input=wav,stdout=subprocess.PIPE,timeout=15,check=True).stdout
            if len(data)<2000:raise ValueError('Missing speech audio.')
            return {'audio':base64.b64encode(data).decode()}
        finally:
            timer=threading.Timer(90,stop)
            timer.daemon=True
            timer.start()
