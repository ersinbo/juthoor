from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845})
  p.set_default_timeout(10000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(sys.argv[1])
  p.get_by_text('Short readings',exact=True).click()
  expect(p.locator('#results .item')).to_have_count(26)
  p.check('#offlineAudio')
  offline=p.locator('#results .item')
  assert offline.count()>=6 and all('Offline audio' in v for v in offline.all_inner_texts())
  p.uncheck('#offlineAudio')
  p.check('#longBeginner')
  expect(p.locator('#results .item')).to_have_count(12)
  p.uncheck('#longBeginner')
  for level in ['A1','A2','B1','B2','C1','C2']:
   p.locator('#readingLevels').get_by_text(level,exact=True).click()
   expect(p.locator('#results .item')).to_have_count(9 if level.startswith('A') else 2)
  p.fill('main input[type=search]','map')
  expect(p.locator('#results .item')).to_have_count(1)
  p.locator('#results .item').click()
  p.wait_for_selector('.word')
  p.wait_for_function('navigator.serviceWorker.controller != null',timeout=90000)
  p.context.set_offline(True)
  p.reload()
  for i in range(2,26):
   p.goto(sys.argv[1]+'#read/s'+str(i))
   p.wait_for_function('i=>active.x.id==="s"+i && !!document.querySelector(".reading .word")',arg=i)
   assert p.locator('.naturalLine p').count()==p.locator('.literalLine p').count()==1
   assert p.locator('.reading section[data-page] > p.ar').count()==1
   assert p.evaluate('document.querySelector(".naturalLine p").textContent===active.pages[0].map(p=>p.b).join(" ")')
   if i>=14:
    expect(p.locator('.focusRoots a')).to_have_count(3)
    p.click('.focusRoots summary')
    expect(p.locator('.focusRoots a').first).to_be_visible()
   if i==2:
    p.locator('.word').nth(4).click()
    expect(p.locator('.naturalLine [data-part="1"] mark')).to_have_text('Where')
    expect(p.locator('.literalLine [data-part="1"] mark')).to_have_text('Where')
    p.keyboard.press('Escape')
    assert p.locator('.naturalLine [data-part]').count()==6
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   p.locator('.word').first.click()
   expect(p.locator('#picked-meaning')).not_to_be_empty()
   p.keyboard.press('Escape')
  p.locator('.focusRoots a').first.click()
  expect(p.locator('main')).to_contain_text('Qur’an occurrences')
  assert not errors,errors
  print('All graded readings offline',width)
