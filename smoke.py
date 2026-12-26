from playwright.sync_api import sync_playwright
import sys,json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':850})
  p.set_default_timeout(12000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('response',lambda r:errors.append(str(r.status)+r.url) if r.status>=400 else None)
  url=sys.argv[1]
  p.goto(url+'#add');p.wait_for_selector('.hero');assert not p.locator('textarea').count() and 'Add text' not in p.inner_text('main')
  def click(t):p.get_by_text(t,exact=True).first.click()
  def check():assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.url
  check();click('Open reader →');p.locator('.word').first.click();click('Details');p.wait_for_selector('.analysis');assert 'كتب' in p.inner_text('dialog')
  click('Hard');p.wait_for_selector('.word.level2');p.reload();p.wait_for_selector('.word.level2')
  p.locator('.word').nth(1).click();click('Details');p.locator('dialog').get_by_text('Save word',exact=True).click();click('Review');click('Reveal answer');click('Good');p.reload();p.wait_for_selector('h2');assert 'All caught up' in p.inner_text('main')
  click('Library');click('Qur’an');click('1. Al-Faatiha');p.wait_for_selector('.word');check();assert p.locator('.reading .ar').first.evaluate('e=>getComputedStyle(e).direction')=='rtl'
  p.locator('.word').first.click();click('Details');p.wait_for_selector('.analysis');assert 'سمو' in p.inner_text('dialog');assert 'Estimated English match' in p.inner_text('dialog');assert p.get_by_text('Play recording',exact=True).is_visible();click('Close')
  click('Library');click('Nawawi’s Forty');click('1. Hadith 1');p.wait_for_selector('.word');check();p.locator('.word').first.click();click('Details');p.wait_for_selector('.analysis');click('Close')
  click('Roots');p.fill('main input','كتب');click('كتب');p.wait_for_selector('.big');check()
  click('Vocabulary');p.wait_for_selector('.item');check()
  with p.expect_download() as dl:click('Download CSV')
  p.click('#settings');p.wait_for_selector('#offline');p.wait_for_function('navigator.serviceWorker.controller != null')
  with p.expect_download() as dl:click('Download backup')
  data=json.load(open(dl.value.path()));assert len(data['data']['reviews'])==2
  data['data']['texts']=[dict(id='u999',en='Injected text',body='كتاب',ar='كتاب')]
  p.on('dialog',lambda d:d.accept());p.set_input_files('main input[type=file]',dict(name='test.json',mimeType='application/json',buffer=json.dumps(data).encode()));p.wait_for_selector('.hero')
  assert 'Injected text' not in p.inner_text('main')
  p.context.set_offline(True);p.reload();p.wait_for_selector('.hero');click('Resume →');p.wait_for_selector('.word')
  click('Library');click('Qur’an');click('2. Al-Baqara');p.wait_for_selector('.word');click('Next page →');p.reload();p.wait_for_selector('.word');assert 'Page 2 /' in p.inner_text('main');assert not errors,errors
  print('PASS',width);p.close()
