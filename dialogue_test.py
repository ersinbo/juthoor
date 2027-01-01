"""Role switching, speech selection, hidden-word navigation and alignment."""
from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    for width in [360,1280]:
        p=browser.new_page(viewport={'width':width,'height':865})
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(10000)
        p.add_init_script("""Object.defineProperty(window,'speechSynthesis',{value:{
          getVoices:()=>[],cancel:()=>{},addEventListener:()=>{},
          speak:u=>{window.spoken=u.text}
        }})""")
        url=sys.argv[1]
        p.goto(url)
        p.get_by_text('Everyday conversations',exact=True).click()
        expect(p.locator('.dialogueCard')).to_have_count(12)
        p.wait_for_function('navigator.serviceWorker.controller != null',timeout=60000)
        p.context.set_offline(True)
        p.reload()
        p.get_by_text('B1',exact=True).click()
        expect(p.locator('.dialogueCard')).to_have_count(4)
        p.fill('main input[type=search]','خمس دقائق')
        expect(p.locator('.dialogueCard')).to_have_count(1)
        p.fill('main input[type=search]','')
        for n in range(26,38):
            p.goto(url+'#read/s'+str(n))
            p.wait_for_function('id=>active?.x.id===id && !!document.querySelector("#roleSelect")',arg='s'+str(n))
            assert p.evaluate('''()=>[...main.querySelectorAll('.word')].every(button=>{
              highlightTranslation(button)
              const a=infos[+button.dataset.index],line=button.closest('.turn')
              const matches=[...line.querySelectorAll('.naturalLine mark')]
              const actual=matches.flatMap(m=>englishTokens(m.textContent).map(t=>t.value))
              const expected=a.englishPositions.map(i=>englishTokens(a.part.b)[i].value)
              clearTranslation()
              return expected.length && JSON.stringify(actual)===JSON.stringify(expected) && !!a.grammar
            })'''),n
            p.select_option('#roleSelect',index=1)
            assert not p.locator('.turn').first.locator('.word').first.is_visible()
            p.keyboard.press('ArrowLeft')
            assert p.evaluate('currentWord?.closest(".turn")===main.querySelectorAll(".turn")[1]')
            p.keyboard.press('Escape')
            p.get_by_text('Reveal Arabic',exact=True).first.click()
            assert p.locator('.turn').first.locator('.word').first.is_visible()
            p.select_option('#roleSelect',index=2)
            assert not p.locator('.turn').nth(1).locator('.word').first.is_visible()
            if n==26:
                p.get_by_role('button',name='Play line 2',exact=True).click()
                assert p.evaluate('window.spoken===active.x.parts[1].a || player?.src.includes("/speech/")')
                p.click('#stopPage')
            p.select_option('#roleSelect',index=0)
            assert not p.locator('.spoken[hidden]').count()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),n
        p.get_by_text('Finish reading',exact=True).click()
        expect(p.locator('.dialogueCard')).to_have_count(12)
        assert not errors,errors
        print(width,'all dialogue roles and English spans passed',flush=True)
        p.close()
