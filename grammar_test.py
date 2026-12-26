from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845})
  p.set_default_timeout(6000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(sys.argv[1]+'#read/s0')
  p.locator('.word').nth(2).click()
  bar=p.locator('#word-bar')
  panel=p.locator('#grammar-section')
  expect(bar.locator('#picked-meaning')).to_have_text('a book')
  expect(p.locator('#grammar-lesson')).to_be_hidden()
  if len(sys.argv)>2:bar.screenshot(path=sys.argv[2]+str(width)+'.png')
  panel.locator('summary').click()
  expect(panel).to_contain_text('direct object of كَتَبَ')
  expect(panel).to_contain_text('tanwīn')
  expect(panel).to_contain_text('Masculine')
  expect(panel).to_contain_text('Singular')
  assert bar.evaluate('e=>e.scrollWidth<=e.clientWidth')
  if len(sys.argv)>2:bar.screenshot(path=sys.argv[2]+str(width)+'open.png')
  panel.locator('summary').click()
  bar.locator('#quick-levels button').last.click()
  expect(bar.locator('[aria-pressed=true]')).to_contain_text('✓')
  p.get_by_role('button',name='Next word').click()
  panel.locator('summary').click()
  expect(panel).to_contain_text('where the writing happened')
  expect(panel).not_to_contain_text('direct object of')
  assert not errors,errors
  print('Grammar passed',width)
  p.close()
