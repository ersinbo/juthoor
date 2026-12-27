from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--no-sandbox'])
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845})
  p.set_default_timeout(12000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(sys.argv[1])
  p.locator('a[href="#fiqh"]').first.click()
  expect(p.locator('.item')).to_have_count(31)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert p.evaluate("""fiqhBooks.every(x=>x.parts.every(p=>tokensOf(p.a).length===p.info.length))""")
  assert p.evaluate("""fiqhBooks.filter(x=>x.level.startsWith('Review')).every(x=>{
   let i=fiqhBooks.indexOf(x),old=occurrences(fiqhBooks.slice(i-4,i).flatMap(y=>y.parts))
   return [...occurrences(x.parts).keys()].every(k=>old.has(k))})""")
  p.locator('.item').first.click()
  p.locator('.word').first.click()
  p.get_by_text('Finish reading',exact=True).click()
  expect(p.locator('main')).to_contain_text('1 / 31 complete')
  p.reload()
  expect(p.locator('main')).to_contain_text('1 / 31 complete')
  p.locator('.item').last.click()
  expect(p.locator('.word').first).to_be_visible()
  assert p.evaluate("""(()=>{let x=fiqhBooks.at(-1),n=active.pages.length
   for(let id of occurrences(x.parts).keys())db.cards[id]={rating:5}
   return pathStats(x)===100&&adaptivePages(structuredClone(x.parts)).length<n})()""")
  p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
  p.context.set_offline(True)
  p.reload()
  expect(p.locator('.word').first).to_be_visible()
  assert not errors,errors
  print(width,'passed')
  p.close()
