"""Check the practice bank, progress and the actual offline media element."""
import json,sys
from playwright.sync_api import sync_playwright,expect
bank=json.load(open('dist/practice.json'))
url=sys.argv[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    for width in (360,1280):
        ctx=browser.new_context(viewport={'width':width,'height':845})
        p=ctx.new_page()
        p.set_default_timeout(10000)
        errors=[]
        p.on('pageerror',lambda error:errors.append(str(error)))
        p.goto(url+'#read/s2')
        p.wait_for_selector('#listenPage')
        p.wait_for_function('navigator.serviceWorker.controller != null',timeout=60000)
        assert not p.locator('.copyLink,#partChoice').count()
        assert p.locator('#listenStatus').inner_text()==''
        assert p.locator('.listenBar select').count()==1
        ctx.set_offline(True)
        p.reload()
        p.select_option('#pageRate','0.85')
        p.click('#listenPage')
        p.wait_for_function('player?.currentTime>0 && player.playbackRate===0.85 && player.src.startsWith("data:audio/")')
        p.wait_for_selector('[data-sentence="1"].playingLine')
        p.click('[data-sentence="4"] .sentencePlay')
        p.wait_for_selector('[data-sentence="4"].playingLine')
        p.wait_for_function('player?.currentTime>0')
        p.click('#stopPage')
        assert p.evaluate('!player&&!session&&!document.querySelector(".playingLine")')
        for key,x in bank.items():
            p.goto(url+'#read/'+key)
            p.wait_for_function('key=>active.x.id===key && !!document.querySelector(".reading")',arg=key)
            if p.locator('#questions').count()==0:
                p.evaluate('jump(active.pages.length-1)')
            for i,question in enumerate(x['questions']):
                item=p.locator('#questions fieldset').nth(i)
                for n in (1,2,0):
                    item.get_by_text(question['choices'][n],exact=True).last.click()
                    expected=question['explain'] if n==0 else 'Try again'
                    expect(item.locator('.explanation')).to_contain_text(expected)
            expect(p.locator('#score')).to_have_text('Both correct ✓')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),key
        p.goto(url+'#samples')
        p.reload()
        expect(p.locator('main')).to_contain_text('Practice completed for 26 of 26 stories')
        p.goto(url+'#conversations')
        expect(p.locator('main')).to_contain_text('12 of 12 conversations practised')
        assert not errors,errors
        print(width,'offline speech, toolbar and 76 exercises passed',flush=True)
        ctx.close()
