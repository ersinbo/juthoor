"""Check scoped lesson navigation and study paths against a local site."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--no-sandbox"])
    for width in (390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850})
        page.goto(sys.argv[1])
        expect(page.locator(".studyPaths")).to_be_visible()
        expect(page.locator("#lessonIndex")).to_be_hidden()
        page.get_by_role("link", name="Beginner stories →").click()
        expect(page.locator("#readingLevels button[aria-pressed=true]")).to_have_count(2)
        assert page.locator("#results .item").count() > 0
        expect(page.locator("#lessonIndex")).to_be_hidden()
        page.locator("#results .item").first.click()
        expect(page.locator(".reading")).to_be_visible()
        expect(page.locator("#lessonIndex")).to_be_hidden()
        page.locator(".breadcrumbs a[href='#samples/beginner']").click()
        expect(page.locator("#readingLevels button[aria-pressed=true]")).to_have_count(2)
        page.get_by_text("Clear level filter").click()
        expect(page.locator("#readingLevels button[aria-pressed=true]")).to_have_count(1)
        page.goto(sys.argv[1] + "#lessons/1")
        expect(page.locator("#lessonIndex")).to_be_visible()
        page.goto(sys.argv[1] + "#read/s0")
        expect(page.locator(".reading")).to_be_visible()
        expect(page.locator("#lessonIndex")).to_be_hidden()
        page.goto(sys.argv[1] + "#samples/intermediate")
        expect(page.locator("#readingLevels button[aria-pressed=true]")).to_have_count(2)
        page.close()
    browser.close()
