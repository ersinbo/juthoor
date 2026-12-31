from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import http.server, threading, subprocess, tempfile, zipfile, io
import json
# Use the release from before guided practice and conversations.
archive=subprocess.check_output(['git','archive','--format=zip','e373b759a3d8a1fff00206d5a7d4d60560f77f1e','dist'])
temp=tempfile.TemporaryDirectory()
with zipfile.ZipFile(io.BytesIO(archive)) as source:source.extractall(temp.name)
root=Path(temp.name)/'dist'
class Server(http.server.SimpleHTTPRequestHandler):
 def translate_path(self,path):
  return str(root/Path(super().translate_path(path)).relative_to(Path.cwd()))
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page()
 p.set_default_timeout(12000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(url+'#read/s0')
 p.wait_for_selector('.word')
 p.wait_for_function('navigator.serviceWorker.controller != null',timeout=90000)
 p.locator('.word').first.click()
 p.locator('#quick-levels button').nth(3).click()
 p.keyboard.press('Escape')
 old=p.evaluate('''()=>{db.texts.push({id:'u123',body:'بَاب',ar:'بَاب',en:'My text'});db.pos.s1={page:0,total:1,done:true};db.dark=true;save();return JSON.stringify(db)}''')
 root=Path('dist').resolve()
 p.evaluate("""()=>new Promise(async resolve=>{navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(true),{once:true});(await navigator.serviceWorker.ready).update()})""")
 p.goto(url+'#settings')
 p.reload()
 p.wait_for_selector('#offline')
 expect(p.locator('#offline')).to_have_text('Offline library cached')
 assert json.loads(p.evaluate("localStorage.getItem('juthoor-1')"))==json.loads(old)
 p.context.set_offline(True)
 p.goto(url+'?source=share#conversations')
 p.wait_for_selector('.dialogueCard')
 assert p.locator('.dialogueCard').count()==12
 p.goto(url+'#read/u123')
 p.wait_for_selector('.word')
 assert p.locator('.copyLink').count()==0
 p.goto(url+'#vocabulary')
 p.wait_for_selector('#results .entry')
 assert p.evaluate("!!db.dark&&db.reviews.length===1&&db.pos.s1.done")
 assert not errors,errors
 print('Upgrade, offline deep link, saved vocabulary, privacy, history and preferences passed',flush=True)
 for mode in ['invalid','blocked']:
  page=b.new_page()
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.add_init_script("localStorage.setItem('juthoor-1','broken')" if mode=='invalid' else "Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}})")
  page.goto(url+'#read/s0')
  page.wait_for_selector('.word')
  expect(page.locator('#storageNotice')).to_be_visible()
  if mode=='invalid':assert page.evaluate("localStorage.getItem('juthoor-1')")=='broken'
  assert not errors,errors
 print('Unreadable or blocked storage keeps reading available without overwriting existing state')
server.shutdown()
server.server_close()
temp.cleanup()
