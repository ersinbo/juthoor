"""Simulate approved corrections and verify subsequent requests contain only new work."""
from playwright.sync_api import sync_playwright,expect
import sys,json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(service_workers='block')
 p.set_default_timeout(5000)
 calls=[]
 p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.promptText=t}})")
 def copy():
  p.evaluate('window.promptText=null')
  p.click('#copyReview')
  text=p.evaluate('window.promptText')
  if not text:return
  parts=json.loads(text.split('\n\n')[-1])['passages']
  calls.append(parts)
  edits=[]
  if len(calls)==1:
   item=parts[0]
   edits=[dict(passage=item['passage'],set={'literal':'He read a book.','english':'He read a book.'})]
   for i,w in enumerate(item['words']):
    fields={'meaning':['he read','a book'][i]}
    if not i:fields['root']='قرأ'
    edits.append(dict(passage=item['passage'],number=i+1,word=w['word'],set=fields))
  p.click('#exchangeBox summary')
  p.fill('#exchange',json.dumps({'changes':edits}))
  p.click('#applyReview')
 def draft(text):
  p.goto(sys.argv[1])
  p.get_by_text('+ Add text',exact=True).click()
  p.fill('#arabicDraft',text)
  p.click('#draftWords')
  p.wait_for_selector('#copyReview')
 text='قَرَأَ كِتَابًا.'
 draft(text)
 copy()
 expect(p.locator('#reviewEnglish')).to_have_value('He read a book.')
 p.click('#saveReview');p.wait_for_selector('.readingTools')
 p.reload()
 draft(text)
 expect(p.locator('#reviewEnglish')).to_have_value('He read a book.')
 copy()
 expect(p.locator('#reviewError')).to_contain_text('Already reviewed')
 assert len(calls)==1
 p.locator('dialog').get_by_text('Close',exact=True).click()
 draft(text+'\nقَرَأَ الطَّالِبُ.')
 copy()
 expect(p.locator('#reviewError')).to_contain_text('No changes')
 assert len(calls)==2 and len(calls[1])==1
 assert calls[1][0]['words'][0]['root']=='قرأ'
 assert calls[1][0]['english']==''
 print('Saved root reused. Identical reading skipped. Mixed reading sent only new passage.')
