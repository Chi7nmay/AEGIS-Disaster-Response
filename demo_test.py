"""Exercise the unified, offline judge demo and legacy expired-release recovery."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv("APP_URL", "http://localhost:3031/training.html")
key = 'aegis.training.nashik.1'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME", "/usr/bin/chromium"))
    for width in (390, 1366):
        page = browser.new_page(viewport={"width":width,"height":900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(7500)
        page.goto(url)
        page.wait_for_function("!!navigator.serviceWorker.controller")
        page.context.set_offline(True)
        page.reload()
        page.wait_for_selector("#ops:enabled")
        desk = page.frame_locator("#nashik")
        original = page.evaluate("k=>localStorage[k]",key)
        desk.locator("#quick").click()
        desk.locator("#bridge").wait_for()
        assert "1.41 km" in desk.locator("#change").inner_text()
        assert desk.locator("body").evaluate("el=>el.scrollWidth <= el.clientWidth")
        before = desk.locator("#map canvas").evaluate("c=>c.toDataURL()")
        desk.locator("#bridge").click()
        assert "1.92 km" in desk.locator("#change").inner_text()
        assert "Medic 01" in desk.locator("#detail").inner_text()
        assert before != desk.locator("#map canvas").evaluate("c=>c.toDataURL()")
        desk.locator("#bridge").click()
        assert "1.41 km" in desk.locator("#change").inner_text()
        desk.locator("[data-a=exitDemo]").click()
        assert page.evaluate("k=>localStorage[k]",key) == original
        # Restore a record written by an older desk after the request had expired.
        page.evaluate("""key=>{
          const s=JSON.parse(localStorage[key]), t=s.items[0];
          t.created=Date.now()-3700000;
          t.until=t.created+3600000;
          t.event=[2,'Released','M1',Date.now()-5000];
          t.unit=null;
          localStorage[key]=JSON.stringify(s);
        }""",key)
        page.reload()
        page.wait_for_selector("#ops:enabled")
        assert not desk.locator("#warn").is_visible()
        desk.locator('#map [data-a=closures]').click()
        desk.locator('[name="1"]').check()
        desk.locator("form button.blue").click()
        saved=page.evaluate("k=>JSON.parse(localStorage[k])",key)
        assert saved["closed"]==[1] and saved["items"][0]["event"] is None
        assert not errors, errors
        print(width, "offline QR round trip, reroute, restoration and expired release passed")
        page.close()
    browser.close()
