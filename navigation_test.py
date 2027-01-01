"""Browser checks for site navigation. Run against a local site URL."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--no-sandbox"])
    for width in (320, 390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(sys.argv[1])
        expect(page.locator("main .hero")).to_be_visible()
        toggle = page.locator("#browseToggle")
        toggle.click()
        expect(toggle).to_have_attribute("aria-expanded", "true")
        page.keyboard.press("Escape")
        expect(toggle).to_be_focused()
        expect(page.locator("#browsePanel")).to_be_hidden()
        toggle.click()
        page.locator("#browsePanel a[href='#lessons']").click()
        expect(page.locator("main .lessonTopic")).to_have_count(6)
        expect(toggle).to_have_class("active")
        page.locator(".lessonTopic").first.click()
        expect(page.locator(".breadcrumbs a[href='#lessons']")).to_be_visible()
        page.locator(".lessonCard").first.click()
        expect(page.locator(".breadcrumbs a[href='#lessons/1']")).to_be_visible()
        expect(page.locator(".breadcrumbs a[href='#lessons']")).to_be_visible()
        page.locator(".breadcrumbs a[href='#lessons/1']").click()
        expect(page.locator("main h1")).to_contain_text("Lesson 1")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.goto(sys.argv[1] + "#read/missing")
        expect(page.locator("main h1")).to_contain_text("Reading not found")
        page.goto(sys.argv[1] + "#add")
        expect(page.locator("main .hero")).to_be_visible()
        page.goto(sys.argv[1] + "#review")
        expect(page.locator(".breadcrumbs")).to_be_visible()
        assert not errors, errors
        print(width, "passed")
        page.close()
    browser.close()
