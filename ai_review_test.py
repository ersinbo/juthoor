"""Always intercept the helper. No OpenAI calls."""
from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845},service_workers='block')
  p.set_default_timeout(6000)
  calls=[]
  def respond(route):
   body=route.request.post_data_json
   calls.append(body)
   item=body['passages'][0]
   assert 'key' not in body and len(body['passages'])==1
   change={'passage':item['passage'],'set':{'literal':'Read Sami a book.','english':'Sami read a book.'},
           'words':[{'word':item['words'][0]['word'],'number':1,'set':{'meaning':'he read'}}]}
   route.fulfill(json={'input':463,'output':471,'reply':{'changes':[change]}},headers={'Access-Control-Allow-Origin':'*'})
  p.context.route('http://127.0.0.1:8787/**',respond)
  p.goto(sys.argv[1]);p.get_by_text('+ Add text',exact=True).click()
  p.fill('#arabicDraft','قَرَأَ سَامِي كِتَابًا.')
  p.click('#draftWords');p.click('#autoReview')
  expect(p.locator('#reviewEnglish')).to_have_value('Sami read a book.')
  expect(p.locator('#reviewLiteral')).to_have_value('Read Sami a book.')
  expect(p.locator('#reviewError')).to_contain_text('$0.00028')
  p.click('#changeList summary');p.click('#undoReview')
  p.click('#autoReview');expect(p.locator('#reviewError')).to_contain_text('Reused')
  assert len(calls)==1
  print('Simulated review passed',width)
