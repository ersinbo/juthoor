from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845},has_touch=width==390)
  p.set_default_timeout(6000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(sys.argv[1]+'#read/s0')
  p.locator('.word').nth(2).click()
  tip=p.locator('#control-help')
  bar=p.locator('#word-bar')
  for label,content in [('Root','letters'),('Lemma','dictionary'),('Part of speech','noun'),('Grammar','case'),('Rate this word','schedules')]:
   dot=bar.get_by_role('button',name='About '+label,exact=True)
   if width==390:dot.tap()
   else:dot.hover()
   expect(tip).to_be_visible()
   expect(tip).to_contain_text(content)
   r=tip.bounding_box()
   assert r['x']>=0 and r['x']+r['width']<=width and 0<=r['y']<=845-r['height']
   expect(bar).to_be_visible()
  expect(p.locator('#grammar-lesson')).to_be_hidden()
  bar.locator('#quick-levels button').first.hover()
  expect(tip).to_contain_text('10 minutes')
  p.mouse.move(1,1)
  expect(tip).to_be_hidden()
  p.keyboard.press('Tab')
  bar.locator('.info-dot').first.focus()
  expect(tip).to_contain_text('Listen')
  p.keyboard.press('Escape')
  expect(tip).to_be_hidden()
  expect(bar).to_be_visible()
  assert not errors,errors
  print('Help passed',width)
  p.close()
