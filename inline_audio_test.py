"""Verify direct sentence controls independently of the page player."""
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport={'width':360,'height':810})
 p.set_default_timeout(12000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 url=sys.argv[1]
 p.goto(url+'#read/m1')
 p.wait_for_selector('.sentencePlay')
 p.wait_for_function('navigator.serviceWorker.controller != null',timeout=120000)
 if url.startswith('https'):
  p.goto(url+'#read/q0')
  p.get_by_role('button',name='Play verse 2',exact=True).click()
  p.wait_for_function('player?.currentTime>0 && player.src.includes("001002.mp3")')
  p.click('#stopPage')
 p.context.set_offline(True)
 p.reload()
 for id in ['m1','m6','s0','s1','s2','s6','s12','s25','f1','f31','h0','h1','s26']:
  p.goto(url+'#read/'+id)
  p.wait_for_function('id=>active?.x.id===id&&document.querySelector(".sentencePlay")',arg=id)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),id
  if id.startswith('m'):
   assert p.locator('section[data-page] p.ar').count()==p.locator('.naturalLine').count()
   assert p.locator('section[data-page] p.ar').first.locator('.sentencePlay').count()>1
  assert p.evaluate(r"""()=>listeningParts().every(p=>{
   const els=Array.from(document.querySelectorAll('[data-sentence="'+p.order+'"]'))
   return els.map(e=>e.textContent).join('').replace(/\s/g,'')===p.a.replace(/\s/g,'')&&
    els.flatMap(e=>Array.from(e.querySelectorAll('.word'))).every((e,i)=>infos[e.dataset.index].wordIndex===i)
  })"""),id
  if id=='s26':
   p.get_by_role('button',name='Play line 1',exact=True).click()
   p.wait_for_function('player?.currentTime>0 && player.src.includes("/speech/")')
   p.click('#stopPage')
   continue
  buttons=p.locator('.sentencePlay')
  btn=buttons.nth(min(1,buttons.count()-1))
  btn.click()
  p.wait_for_function('player?.currentTime>0 && player.src.startsWith("data:audio/")')
  assert p.evaluate("""()=>session.queue.length===1&&session.queue[0].text===document.querySelector('[data-audio].playingLine').textContent.trim()"""),id
  assert btn.get_attribute('aria-label')=='Stop audio'
  if id=='m1':
   p.wait_for_function('!session&&!player')
  else:
   btn.click()
   assert p.evaluate('!session&&!player&&!document.querySelector(".playingLine")')
  if id=='f1':
   p.locator('.word').first.click()
   p.locator('#word-bar .word-actions button').first.click()
   p.wait_for_function('player?.currentTime>0')
  print(id,'passed',flush=True)
 assert not errors,errors
