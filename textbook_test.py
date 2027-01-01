"""Check the textbook layout against a running local site."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--no-sandbox"])
    for width in (320, 390, 1280):
        for dark in (False, True):
            page = browser.new_page(viewport={"width": width, "height": 850})
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(sys.argv[1] + "#lessons")
            expect(page.locator(".lessonTopic")).to_have_count(6)
            if dark:
                page.locator("#themeToggle").click()
            index = page.locator("#lessonIndex")
            if width < 1100:
                index.locator("summary").click()
            expect(index.locator(".indexOverview")).to_have_attribute("aria-current", "page")
            index.locator('a[href="#lessons/2"]').click()
            expect(page.locator("main h1")).to_contain_text("Lesson 2")
            if width < 1100:
                expect(index.locator("details")).not_to_have_attribute("open", "")
                index.locator("summary").click()
            expect(index.locator('a[href="#lessons/2"]')).to_have_attribute("aria-current", "location")
            page.locator(".lessonCard").first.click()
            expect(page.locator(".reading")).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.evaluate("document.body.classList.add('focusReader')")
            expect(index).to_be_hidden()
            assert not errors, errors
            print(width, "dark" if dark else "light", "passed")
            page.close()
    browser.close()
