from playwright.sync_api import sync_playwright,expect
import sys,json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845})
  p.set_default_timeout(6000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  def click(t):p.get_by_text(t,exact=True).first.click()
  def export():
   with p.expect_download() as dl:p.click('#downloadReview')
   return json.loads(dl.value.path().read_text())
  p.goto(sys.argv[1]);click('+ Add text')
  p.fill('#textTitle','Two senses')
  p.fill('#arabicDraft','كَتَبَ كَتَبَ.\nكِتَابًا')
  p.fill('#englishDraft','He wrote, he wrote.\nA book')
  p.click('#draftWords')
  p.click('#exchangeBox summary')
  data=export()
  assert len(data['passages'])==2
  words=data['passages'][0]['words']
  assert words[0]['root']=='كتب' and words[0]['meaning']
  p.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.promptText=t}})")
  p.check('#singlePassage');p.click('#copyReview')
  src=json.loads(p.evaluate('window.promptText').split('\n\n')[-1])
  assert len(src['passages'])==1 and src['passages'][0]['words'][1]['number']==2
  pid=src['passages'][0]['passage']
  def patch(items):
   p.fill('#exchange',json.dumps({'changes':items}));p.click('#applyReview')
  patch([]);expect(p.locator('#reviewError')).to_contain_text('No changes')
  edit=dict(passage=pid,number=2,word=words[1]['word'],set={'meaning':'test change'})
  patch([edit,dict(edit,number=1,word='خطأ')])
  expect(p.locator('#reviewError')).to_contain_text('Word mismatch')
  assert export()['passages']==data['passages'][:1]
  patch([dict(edit,set={'phrase':'كتب كتب','phraseMeaning':'repetition','meaning':'test change'})])
  expect(p.locator('#phraseIssues')).to_contain_text('Word 2')
  expect(p.locator('#phraseIssues mark')).to_have_text(words[1]['word'])
  p.click('#saveReview');expect(p.locator('#phraseIssues')).to_be_visible()
  p.click('[data-use="0"]')
  expect(p.locator('#phraseIssues')).to_be_hidden()
  expect(p.locator('#changeList')).to_contain_text('كَتَبَ كَتَبَ')
  p.locator('.fixCard').filter(has_text='Meaning in context').get_by_text('Revert this field').click()
  expect(p.locator('#changeList')).not_to_contain_text('test change')
  p.click('#undoReview');p.click('#exchangeBox summary');p.check('#singlePassage')
  patch([dict(edit,set={'phrase':'غير موجود','phraseMeaning':'missing','meaning':'test change'})])
  p.click('[data-skip="0"]')
  expect(p.locator('#changeList')).to_contain_text('test change')
  expect(p.locator('#changeList')).not_to_contain_text('missing')
  p.click('#undoReview');p.click('#exchangeBox summary');p.check('#singlePassage')
  patch([edit,dict(passage=pid,set={'english':'Corrected English'})])
  p.click('#exchangeBox summary')
  updated=export()
  assert updated['passages'][1]==data['passages'][1]
  assert updated['passages'][0]['words']==[words[0],dict(words[1],meaning='test change')]
  assert updated['passages'][0]['english']=='Corrected English'
  patch([edit]);expect(p.locator('#reviewError')).to_contain_text('different draft')
  p.click('#changeList summary');p.click('#undoReview');p.click('#exchangeBox summary')
  assert export()==data
  words[1].update(meaning='he composed',grammar='Past tense',phrase='كَتَبَ كَتَبَ',phraseMeaning='Repeated action',notes='<img src=x onerror=alert()>')
  p.fill('#exchange',json.dumps(data,ensure_ascii=False).replace('كَتَبَ','X',1));p.click('#applyReview')
  expect(p.locator('#reviewError')).to_contain_text('Arabic changed')
  p.fill('#exchange',json.dumps(data));p.click('#applyReview')
  expect(p.locator('#changeList')).to_contain_text('he composed')
  p.locator('.wordEdit summary').first.click()
  p.fill('[data-j="0"][data-field="meaning"]','he wrote')
  assert p.evaluate('dlg.scrollWidth<=dlg.clientWidth+1')
  p.click('#saveReview');p.wait_for_selector('.word');p.reload()
  expect(p.locator('.word')).to_have_count(3)
  p.locator('.word').nth(1).click()
  expect(p.locator('#picked-meaning')).to_have_text('he composed')
  expect(p.locator('#word-context')).to_contain_text('Repeated action')
  assert not p.locator('#word-context img').count()
  expect(p.locator('#grammar-lesson')).to_contain_text('Past tense')
  p.locator('.word').first.click()
  expect(p.locator('#picked-meaning')).to_have_text('he wrote')
  p.goto(sys.argv[1]+'#read/s0');p.wait_for_selector('.readingTools')
  click('Reading options');click('Review text & words');p.click('#exchangeBox summary')
  sample=export();assert sample['passages'][0]['words'][0]['root']=='كتب'
  click('Close');p.goto(sys.argv[1]);click('+ Add text');click('Import a complete analysis')
  p.fill('#exchange',json.dumps(sample));p.click('#wholeImport');p.wait_for_selector('#saveReview')
  p.click('#saveReview');p.wait_for_selector('.readingTools');assert '#read/u' in p.url
  p.goto(sys.argv[1]);click('+ Add text')
  p.fill('#arabicDraft','كَتَبَ الْكَاتِبُ كِتَابًا.')
  p.click('#draftWords')
  expect(p.locator('#reviewEnglish')).to_have_value('')
  expect(p.locator('#draftLine p')).to_contain_text(' · ')
  p.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.promptText=t}})")
  p.click('#exchangeBox summary');p.click('#copyReview')
  prompt=p.evaluate('window.promptText')
  assert '"literal"' in prompt and 'idiomatic' in prompt
  pid=json.loads(prompt.split('\n\n')[-1])['passages'][0]['passage']
  patch([dict(passage=pid,set={'literal':'Wrote the writer a book.','english':'The writer wrote a book.'})])
  expect(p.locator('#reviewLiteral')).to_have_value('Wrote the writer a book.')
  p.click('#saveReview');p.wait_for_selector('.readingTools');p.reload()
  expect(p.locator('.naturalLine p')).to_have_text('The writer wrote a book.')
  expect(p.locator('.literalLine p')).to_have_text('Wrote the writer a book.')
  click('Reading options');click('Review text & words');p.click('#exchangeBox summary')
  check=export()['passages'][0]
  assert check['literal']=='Wrote the writer a book.' and check['english']=='The writer wrote a book.'
  assert not errors,errors
  print('Text review passed',width)
