"""Verify every Arabic passage, guide, reference and English display offline."""
from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    for width in [360,1280]:
        p=browser.new_page(viewport={'width':width,'height':845})
        p.set_default_timeout(12000)
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        url=sys.argv[1]
        p.goto(url+'#hadith')
        expect(p.locator('#results .item')).to_have_count(42)
        p.fill('main input[type=search]','بالنيات')
        expect(p.locator('#results .item').first).to_contain_text('Actions and intentions')
        p.fill('main input[type=search]','claims and evidence')
        expect(p.locator('#results .item')).to_have_count(1)
        p.wait_for_function('navigator.serviceWorker.controller != null',timeout=60000)
        p.context.set_offline(True)
        p.reload()
        p.wait_for_selector('#results .item')
        p.evaluate('db.continuous=true')
        for i in range(42):
            p.goto(url+'#read/h'+str(i))
            p.wait_for_function('id=>active?.x.id===id && !!document.querySelector(".reading")',arg='h'+str(i))
            assert p.evaluate('''i=>{
              const h=hadith[i],guide=h.guide,natural=main.querySelectorAll('.hadithEnglish')
              const words=Array.from(main.querySelectorAll('.reading section p.ar'),x=>x.textContent).join('')
              const copy=natural[0]?.textContent
              return words===h.arabic && natural.length===1 && (guide.incomplete?
                  copy.includes(guide.aid)&&!infos.some(w=>w.phrase||w.part.b):copy.includes('Full hadith translation'))
                && main.querySelector('.guide p.ar').textContent===guide.phrase
                && main.querySelector('.guide a').href==='https://sunnah.com/nawawi40:'+(i+1)
                && document.documentElement.scrollWidth<=innerWidth
            }''',i),i+1
        p.get_by_text('English off',exact=True).click()
        assert not p.locator('.hadithEnglish').count()
        assert not errors,errors
        print(width,'42 hadiths with original Arabic and offline guides passed',flush=True)
        p.close()
