"""Measure the actual helper request without sending any API traffic."""
from playwright.sync_api import sync_playwright
import sys,json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(service_workers='block')
 p.set_default_timeout(10000)
 p.context.route('http://127.0.0.1:8787/**',lambda r:r.fulfill(json={'reply':{'changes':[]},'input':0,'output':0},headers={'Access-Control-Allow-Origin':'*'}))
 for key in ['s1','s0','h0']:
  p.goto(sys.argv[1]+'#read/'+key)
  p.get_by_text('Reading options',exact=True).first.click()
  p.get_by_text('Review text & words',exact=True).click()
  with p.expect_request('http://127.0.0.1:8787/review') as req:p.click('#autoReview')
  body=req.value.post_data
  print(key,len(body.encode()),'bytes')
  p.wait_for_function("document.querySelector('#reviewError').textContent.includes('No changes')")
  if key=='s1' and len(sys.argv)==2:
   part=json.loads(body)['passages'][0]
   assert part['literal']
   words=part['words']
   assert [words[i-1]['root'] for i in [7,13,15,20,22,28]]==['رأي','تحت','قرأ','هدأ','دفأ','شيأ']
   for i,tag in [(4,'Definite'),(13,'Accusative'),(28,'Genitive')]:assert tag in words[i-1]['grammar']
   assert all('notes' not in w for w in words)
  p.locator('dialog').get_by_text('Close',exact=True).click()
