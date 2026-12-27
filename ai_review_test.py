"""The only AI review path is a clipboard exchange. Test grammar on every shelf."""
from playwright.sync_api import sync_playwright,expect
import sys,json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(service_workers='block')
 p.set_default_timeout(7000)
 errors=[];sent=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:sent.append(r.url) if r.method=='POST' else None)
 p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.promptText=t}})")
 for key,word,phrase in [('f1',0,'topic'),('f3',8,'subject'),('f31',0,''),('s2',0,''),('h0',0,''),('q0',0,'preposition')]:
  p.goto(sys.argv[1]+'#read/'+key)
  p.wait_for_function('id=>typeof active!=="undefined"&&active?.x.id===id',arg=key)
  if key=='f1':
   p.evaluate('''()=>{const id=cardId(words[0],infos[0]);db.cards[id]={id,w:words[0],m:"my saved gloss",rating:4}}''')
  p.locator('.word').nth(word).click()
  p.locator('#grammar-section summary').click()
  assert phrase.lower() in p.locator('#grammar-lesson').inner_text().lower()
  if key=='f1':
   expect(p.locator('#grammar-lesson')).not_to_contain_text('Indefinite')
   expect(p.locator('#picked-meaning')).to_have_text('Allah')
   expect(p.locator('#word-context')).to_contain_text('my saved gloss')
  p.get_by_text('Reading options',exact=True).first.click()
  p.get_by_text('Review text & words',exact=True).click()
  p.click('#copyReview')
  assert not p.locator('#autoReview').count()
  v=json.loads(p.evaluate('window.promptText').split('\n\n')[-1])
  assert any(w.get('grammar') for w in v['passages'][0]['words'])
  if key.startswith('f'):
   original=p.evaluate('active.x.parts[0].info')
   for source,copied in zip(original,v['passages'][0]['words'],strict=True):
    assert copied['meaning']==source['gloss'] and copied['grammar'].startswith(source['grammar'])
  p.locator('dialog').get_by_text('Close',exact=True).first.click()
 counts=p.evaluate('''async()=>{
   let total=0
   for(const x of fiqhBooks){
    const draft=await draftReview(x.en,x.parts)
    const result=reviewInput(draft,null)
    if(result.passages.length!==x.parts.length)throw Error(x.id)
    result.passages.forEach((p,i)=>{
     if(p.words.length!==x.parts[i].info.length)throw Error(x.id)
     p.words.forEach((w,j)=>{
      const a=x.parts[i].info[j]
      if(w.meaning!==a.gloss||!w.grammar.startsWith(a.grammar))throw Error(x.id+' '+i+' '+j)
      total++
     })
    })
   }
   return [fiqhBooks.length,total]
 }''')
 assert counts==[31,2860],counts
 assert not errors and not sent,(errors,sent)
 print('Copy-only review and grammar passed on every collection')
