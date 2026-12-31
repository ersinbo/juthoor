"""Render Juthoor's branded Open Graph card from the deployed font and art."""
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).parent.resolve()/'dist'
markup="""<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Naskh;src:url('fonts/NotoNaskhArabic-Regular.ttf')}
body{margin:0;background:#153f35;color:#fff9e6;font-family:Georgia,serif}
main{width:1200px;height:630px;position:relative;overflow:hidden}
main:before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#153f35 36%,transparent 62%),url('garden.svg') right -170px bottom / 950px auto no-repeat}
article{position:relative;margin:90px 0 0 76px}
.brand{display:flex;align-items:center;font-size:66px;font-weight:bold;gap:20px}
bdi{font:normal 68px/1 Naskh;color:#f8dfab;border-left:1px solid #91ad94;padding-left:22px}
h1{font-size:82px;line-height:1.04;font-weight:400;letter-spacing:-2px;margin:60px 0 40px}
p{font:500 27px/1.35 system-ui;color:#f8dfab;margin:0}
</style><main><article><div class="brand"><img src="icons/juthoor.svg" width="72">Juthoor <bdi lang="ar">جذور</bdi></div>
<h1>Read Arabic<br>in context</h1><p>Stories, conversations<br>and guided practice</p></article></main>"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':1200,'height':630})
    page.route('http://localhost/card',lambda route:route.fulfill(content_type='text/html',body=markup))
    for asset in ('icons/juthoor.svg','garden.svg','fonts/NotoNaskhArabic-Regular.ttf'):
        page.route('http://localhost/'+asset,lambda route:route.fulfill(path=base/route.request.url.split("localhost/")[1]))
    page.goto('http://localhost/card')
    page.evaluate('document.fonts.ready')
    page.screenshot(path=str(base/'share.png'))
    browser.close()
