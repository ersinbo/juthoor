from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page()
 p.set_default_timeout(15000)
 p.goto(sys.argv[1]+'#read/m5')
 p.wait_for_selector('.sceneTitle')
 p.evaluate('document.fonts.ready')
 for width in [320,351,390,851,931,1240]:
  p.set_viewport_size({'width':width,'height':820})
  assert p.evaluate("""()=>{const r=s=>document.querySelector(s).getBoundingClientRect()
   return r('#themeToggle').right<=r('#settings').left&&r('#settings').right<=innerWidth&&r('.brand').right<=r('#themeToggle').left&&document.documentElement.scrollWidth<=innerWidth}"""),width
 p.click('.wordProfile summary')
 p.get_by_role('button',name='Switch to dark mode').click()
 assert p.locator('.wordProfile').evaluate('e=>e.open')
 assert p.locator('body.dark #themeToggle .sun').is_visible()
 p.reload()
 p.wait_for_selector('body.dark .sceneTitle')
 p.click('#settings')
 p.wait_for_selector('#previewColors')
 assert 'dark theme' in p.inner_text('#previewColors')
 p.get_by_role('button',name='Switch to light mode').click()
 assert 'light theme' in p.inner_text('#previewColors')
 p.get_by_text('Toggle dark mode',exact=True).click()
 assert p.get_by_role('button',name='Switch to light mode').is_visible()
 print('Header layout, reader state, persistence and Settings synchronization passed')
