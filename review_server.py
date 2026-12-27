"""Loopback-only audio helper for Anki. No text review endpoint."""
import json, threading
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
HOST='127.0.0.1:8787'
ORIGIN='https://ersinbo.github.io'
lock=threading.Lock()

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def allowed(self):
        return self.path=='/speech' and self.headers.get('Host')==HOST and self.headers.get('Origin')==ORIGIN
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
        if not lock.acquire(False):return self.send(409,{'error':'Audio generation is busy.'})
        try:
            self.connection.settimeout(10)
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=96000:raise ValueError('Select a smaller passage.')
            data=json.loads(self.rfile.read(size))
            from local_audio import generate
            result=generate(data['word'])
        except json.JSONDecodeError:
            return self.send(422,{'error':'Invalid JSON. Nothing applied.'})
        except ValueError as e:
            return self.send(422,{'error':str(e)})
        except Exception:
            return self.send(502,{'error':'Audio generation unavailable.'})
        finally:lock.release()
        self.send(200,result)
if __name__=='__main__':
    ThreadingHTTPServer(('127.0.0.1',8787),Handler).serve_forever()
