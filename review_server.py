"""Loopback-only Juthoor review helper. No dependencies or text logs."""
import json, os, re, threading, time, urllib.error, urllib.request
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from collections import deque
HOST='127.0.0.1:8787'
ORIGIN='https://ersinbo.github.io'
MODEL='gpt-6-luna'
ROOT=Path(__file__).resolve().parent
lock=threading.Lock()
recent=deque()
def credential():
    value=os.getenv('OPENAI_API_KEY','').strip()
    path=Path.home()/'Desktop/Arabic_lute/.env'
    if not value and path.is_file():
        m=re.search(r'^\s*OPENAI_API_KEY\s*=\s*([^\n]+)',path.read_text(),re.M)
        if m:value=m[1].strip().strip('"\'')
    if not value:raise ValueError('Configure OPENAI_API_KEY on the computer running the helper.')
    return value

def review(data):
    passages=data.get('passages')
    if not isinstance(passages,list) or not passages:raise ValueError('Select a passage.')
    count=sum(len(p['words']) for p in passages)
    if not 1<=count<=180:raise ValueError('Review up to 180 words at once. Select a passage or split a long text.')
    source=(ROOT/'dist/text-review.js').read_text()
    prompt=source.split('const reviewPrompt=`',1)[1].split('`\n',1)[0]
    prompt+=' Complete missing analysis for each Arabic word. Keep explanations concise and use English for meaning and grammar. Return valid JSON.'
    payload=dict(model=MODEL,store=False,instructions=prompt,input=json.dumps(data,ensure_ascii=False,separators=(',',':')),
                 reasoning={'effort':'low'},max_output_tokens=min(30000,1200+count*160))
    req=urllib.request.Request('https://api.openai.com/v1/responses',data=json.dumps(payload).encode(),
        headers={'Authorization':'Bearer '+credential(),'Content-Type':'application/json'})
    now=time.monotonic()
    while recent and recent[0]<now-3600:recent.popleft()
    if len(recent)>=12:raise ValueError('Hourly limit reached. Try later or use manual review.')
    recent.append(now)
    try:
        with urllib.request.urlopen(req,timeout=170) as response:
            result=json.load(response)
    except urllib.error.HTTPError as e:
        raise ValueError(f'OpenAI returned {e.code}. Check API access, quota and model availability.') from None
    if result.get('status')!='completed':raise ValueError('Incomplete response. Use a shorter passage. Nothing applied.')
    raw=''.join(c['text'] for item in result['output'] for c in item.get('content',[]) if c['type']=='output_text')
    reply=json.loads(raw.strip().removeprefix('```json').removeprefix('```').removesuffix('```').strip())
    if not isinstance(reply.get('changes'),list):raise ValueError('No valid changes received.')
    usage=result['usage']
    return {'reply':reply,'input':usage['input_tokens'],'output':usage['output_tokens']}

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def allowed(self):
        return self.path in ('/review','/speech') and self.headers.get('Host')==HOST and self.headers.get('Origin')==ORIGIN
    def send(self,status,data):
        body=json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type','application/json')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        if self.allowed():
            self.send_header('Access-Control-Allow-Origin',ORIGIN)
            self.send_header('Access-Control-Allow-Headers','Content-Type, X-Juthoor-Review')
            self.send_header('Access-Control-Allow-Methods','POST, OPTIONS')
            self.send_header('Access-Control-Allow-Private-Network','true')
        self.end_headers()
        self.wfile.write(body)
    def do_OPTIONS(self):
        self.send(200 if self.allowed() else 403,{})
    def do_POST(self):
        if not self.allowed() or self.headers.get('X-Juthoor-Review')!='1' or self.headers.get_content_type()!='application/json':
            return self.send(403,{})
        if not lock.acquire(False):return self.send(409,{'error':'A review is already running.'})
        try:
            self.connection.settimeout(10)
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=96000:raise ValueError('Select a smaller passage.')
            data=json.loads(self.rfile.read(size))
            if self.path=='/speech':
                from local_audio import generate
                result=generate(data['word'])
            else:result=review(data)
        except json.JSONDecodeError:
            return self.send(422,{'error':'Invalid JSON. Nothing applied.'})
        except ValueError as e:
            return self.send(422,{'error':str(e)})
        except Exception:
            return self.send(502,{'error':'Review unavailable. Check your connection. No automatic retry.'})
        finally:lock.release()
        self.send(200,result)
if __name__=='__main__':
    credential()
    ThreadingHTTPServer(('127.0.0.1',8787),Handler).serve_forever()
