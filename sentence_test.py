import sys,csv
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845})
  p.set_default_timeout(5000)
  p.goto(sys.argv[1]+'#read/s1')
  p.locator('.word').nth(6).click()
  p.locator('#quick-levels button').nth(2).click()
  p.locator('[aria-label="Close word panel"]').click()
  def click(t):p.get_by_text(t,exact=True).first.click()
  for reader in [True,False]:
   if reader:click('Reading options')
   else:click('Vocabulary')
   click('Export to Anki');click('Preview')
   expect(p.locator('#ankiList p').first).to_have_text('She saw a large tree and beautiful flowers.')
   expect(p.locator('#ankiList mark')).to_contain_text(['She','saw'])
   with p.expect_download() as dl:click('Download Anki CSV')
   row=next(csv.reader(dl.value.path().read_text().splitlines()[2:]))
   assert row[3]=='<b>رَأَتْ</b> شَجَرَةً كَبِيرَةً وَزُهُورًا جَمِيلَةً.',row[3]
   assert '>saw</mark>' in row[4] and 'morning' not in row[4]
   click('Close')
  print('Sentence examples passed',width)
