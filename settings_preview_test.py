from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport={'width':1233,'height':820})
 p.set_default_timeout(12000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(sys.argv[1]+'#settings')
 p.wait_for_selector('#readingPreview .word')
 p.evaluate('document.fonts.ready')
 def check():
  p.wait_for_function('''()=>{const box=document.querySelector('#readingPreview');return box.children.length===2&&[...box.children].every(row=>row.scrollWidth<=row.clientWidth+1&&row.getBoundingClientRect().height<1.5*parseFloat(getComputedStyle(row).lineHeight))&&document.documentElement.scrollWidth<=innerWidth}''',timeout=3000)
  assert p.evaluate('''()=>{
    const bars=[...document.querySelectorAll('#previewRatings .mixBar>span')]
    const sample=document.querySelectorAll('#readingPreview .word')
    return bars.length===6&&[...sample].every((word,i)=>word.classList.contains("level"+i%6))&&bars.reduce((sum,b)=>sum+Number(b.style.flexGrow),0)===sample.length&&
      bars.every(b=>{const i=levels.findIndex(label=>b.title.startsWith(label+' '))
        return i>=0&&Number(b.style.flexGrow)===document.querySelectorAll('#readingPreview .level'+i).length&&
          getComputedStyle(b).backgroundColor===getComputedStyle(document.querySelector('.badge.level'+i)).backgroundColor})
  }''')
 check()
 p.get_by_text('Toggle dark mode',exact=True).click()
 assert p.input_value('#wordHighlights')=='full'
 assert p.evaluate('document.body.dataset.highlights')=='full'
 p.locator('.prefs select').first.select_option('1.6')
 check()
 if not sys.argv[1].startswith('https'):p.locator('.panel').first.screenshot(path='../qa/preview-desktop.png')
 assert p.locator('#readingPreview + #previewColors .colorPickers input').count()==6
 for preset in ['Sage gradient','Colorful','Original soft colors','Muted earth']:
  button=p.get_by_role('button',name=preset,exact=True)
  button.click()
  assert button.get_attribute('aria-pressed')=='true'
  check()
 p.locator('#previewColors input').nth(3).fill('#aa55cc')
 assert p.locator('#previewColors .actions [aria-pressed=true]').count()==0
 assert p.evaluate("getComputedStyle(document.querySelector('#readingPreview .level3')).backgroundColor==='rgb(170, 85, 204)'")
 check()
 p.get_by_role('button',name='Muted earth',exact=True).click()
 p.locator('#readingPreview .sentencePlay').first.click()
 p.wait_for_function('player?.currentTime>0')
 p.get_by_text('Hide diacritics',exact=True).click()
 assert p.evaluate(r"!/\p{M}/u.test(document.querySelector('#readingPreview').textContent)")
 p.get_by_text('Show diacritics',exact=True).click()
 assert p.evaluate(r"/\p{M}/u.test(document.querySelector('#readingPreview').textContent)")
 for width in [320,360,390,768,1233]:
  p.set_viewport_size({'width':width,'height':830})
  for size in [30,56,20]:
   p.evaluate('size=>resizeText(size-(db.size||30))',size)
   p.wait_for_timeout(120)
   check()
   if width==360 and size==30 and not sys.argv[1].startswith('https'):p.locator('.panel').first.screenshot(path='../qa/preview-mobile.png')
  print(width,'passed',flush=True)
 for mode in ('subtle','none','full'):
  p.select_option('#wordHighlights',mode)
  assert p.evaluate('document.body.dataset.highlights')==mode
 p.locator('.prefs select').first.select_option('2.5')
 check()
 assert p.evaluate('words.length===0&&Object.keys(db.cards).length===0&&db.reviews.length===0')
 p.evaluate('''()=>{
   for (const part of lessonBooks.find(x=>x.id==='m7').parts)
    tokensOf(part.a).forEach((w,i)=>{const id=cardId(w,part.info[i]);db.cards[id]={id,w,rating:5}})
   settings()
 }''')
 check()
 assert p.evaluate('Object.values(db.cards).every(c=>c.rating===5)')
 assert not errors,errors
