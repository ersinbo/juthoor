"""Run against the local Pages preview or public URL in clean browser contexts."""
from playwright.sync_api import sync_playwright
import sys,json,csv
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845})
  p.set_default_timeout(7000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('response',lambda r:errors.append(str(r.status)+r.url) if r.status>=400 else None)
  def click(t):p.get_by_text(t,exact=True).first.click()
  def check():assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.url
  def state():return p.evaluate('JSON.parse(localStorage.getItem("juthoor-1"))')
  p.goto(sys.argv[1]);click('Open reader →');p.wait_for_selector('.word');check()
  first=p.locator('.word').first
  first.hover();p.keyboard.press('2');p.wait_for_selector('.word.level2');assert len(state()['reviews'])==1
  first.click();click('Details');click('Qur’an examples & root connections');p.wait_for_selector('#examples summary')
  assert 'More root connections' in p.inner_text('#examples')
  p.locator('#examples summary').first.click();p.wait_for_selector('#examples mark');check()
  click('Close');click('Reading options');click('Hide diacritics');assert first.inner_text()=='كتب'
  click('Reading options');click('Focus mode');click('Exit focus');check()
  click('Reading options');click('Export to Anki');p.wait_for_selector('#count')
  assert '1 cards ready' in p.inner_text('#count')
  click('Anki setup & card templates');p.wait_for_selector('#templates textarea')
  with p.expect_download() as dl:click('Download Anki CSV')
  rows=list(csv.reader(dl.value.path().read_text().splitlines()[2:]))
  assert len(rows)==1 and len(rows[0])==9 and '<b>' in rows[0][3]
  assert len(state()['reviews'])==1;click('Close');click('Vocabulary')
  p.select_option('#difficulty','3');assert '0 of 1' in p.inner_text('#results')
  p.select_option('#difficulty','2');p.locator('#results button').first.click();click('Lemma and part of speech')
  p.fill('#pos','verb 3');p.fill('#lemma','كَتَبَ');p.locator('dialog').get_by_text('Save word',exact=True).click()
  p.wait_for_selector('#results button');assert 'verb 3' in p.inner_text('#results')
  assert len(state()['reviews'])==1
  click('Review history');p.wait_for_selector('dialog .item');click('Close');p.click('#settings')
  click('Sage gradient');assert state()['colors']['light'][0]=='#303532'
  click('Library');p.wait_for_selector('.week');check();assert p.locator('.week>div').count()==7
  click('Qur’an');click('2. Al-Baqara');click('Reading options');p.locator('.readingTools select').last.select_option('60')
  assert state()['limit']==60
  click('Next page →');p.reload();p.wait_for_selector('.word');assert 'Page 2 /' in p.inner_text('main')
  click('Reading options');click('Continuous reading');p.wait_for_selector('.reading section:nth-of-type(200)');check();p.evaluate('scrollTo(0,0)');click('Reading options');click('Page mode');assert len(p.locator('.reading section').all())<200
  check();assert not errors,errors;print('FEATURES PASS',width);p.close()
