"""Measure the copied prompt without sending any API traffic."""
from playwright.sync_api import sync_playwright
import sys,json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(service_workers='block')
 p.set_default_timeout(10000)
 p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.promptText=t}})")
 for key in ['s1','s0','h0']:
  p.goto(sys.argv[1]+'#read/'+key)
  p.get_by_text('Reading options',exact=True).first.click()
  p.get_by_text('Review text & words',exact=True).click()
  p.click('#copyReview')
  body=p.evaluate('window.promptText').split('\n\n')[-1]
  print(key,len(body.encode()),'bytes')
  if key=='s1' and len(sys.argv)==2:
   part=json.loads(body)['passages'][0]
   assert not part['literal']
   words=part['words']
   assert all('notes' not in w for w in words)
  p.locator('dialog').get_by_text('Close',exact=True).click()
