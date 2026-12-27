from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for width in [390,1280]:
  p=b.new_page(viewport={'width':width,'height':845})
  p.set_default_timeout(5000)
  p.goto(sys.argv[1]+'#read/s0')
  words=p.locator('.word')
  marks=p.locator('.naturalLine mark')
  original=p.locator('.naturalLine p').inner_text()
  words.first.hover()
  expect(marks).to_have_text('wrote')
  words.first.click()
  p.keyboard.press('ArrowLeft')
  expect(marks).to_have_text('The writer')
  p.get_by_role('button',name='Next word').click()
  expect(marks).to_have_text('a book')
  words.nth(8).click()
  expect(marks).to_have_text('the library')
  assert 'went to' in marks.evaluate('m=>m.previousSibling.textContent')
  p.keyboard.press('Escape')
  expect(marks).to_have_count(0)
  assert original==p.locator('.naturalLine p').inner_text()
  for key,count in [('s0',23),('s1',29)]:
   p.goto(sys.argv[1]+'#read/'+key)
   expect(words).to_have_count(count)
   assert p.evaluate("""()=>[...document.querySelectorAll('.word')].every(el=>{
    highlightTranslation(el)
    return document.querySelector('.naturalLine mark')&&document.querySelector('.literalLine mark')
   })""")
  p.goto(sys.argv[1]+'#read/q0')
  words.first.click()
  expect(marks.first).to_have_text('In')
  p.goto(sys.argv[1]+'#read/f14')
  p.wait_for_function("active.x.id==='f14'")
  words.nth(5).click()
  expect(marks).to_have_text('something')
  p.keyboard.press('Escape')
  expect(marks).to_have_count(0)
  p.evaluate("db.continuous=true")
  for n in range(1,31):
   p.goto(sys.argv[1]+'#read/f'+str(n))
   p.wait_for_function('id=>active.x.id===id',arg='f'+str(n))
   assert p.evaluate('''()=>{
    const original=main.innerText
    const buttons=[...main.querySelectorAll('.word')]
    if(!buttons.length)return false
    for(const el of buttons){
     highlightTranslation(el)
     const a=infos[+el.dataset.index]
     const marks=[...main.querySelectorAll('.naturalLine mark')]
     if(!marks.length||marks.some(m=>+m.parentElement.dataset.part!==a.part.order))return false
     const actual=marks.flatMap(m=>englishTokens(m.textContent).map(t=>t.value))
     const expected=a.englishPositions.map(i=>englishTokens(a.part.b)[i].value)
     if(JSON.stringify(actual)!==JSON.stringify(expected))return false
    }
    clearTranslation()
    return main.innerText===original
   }'''),n
  print('Highlight passed',width)
