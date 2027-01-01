import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=b.new_page()
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(4000)
    t.goto(sys.argv[1].removesuffix('training.html') + 'training.html')
    t.wait_for_selector('#ops:enabled')
    t.wait_for_function('!!navigator.serviceWorker.controller')
    t.frame_locator("#nashik").locator('[data-a="assign:M1"]').wait_for()
    t.screenshot(path='/tmp/desk.png')
    for city in ['nashik','portland']:
        t.select_option('#city',city)
        desk=t.frame_locator('#'+city)
        for button in ['relay','plan','help']:
            t.click('#'+button)
            desk.locator('dialog[open]').wait_for()
            t.click('#ops')
        t.click('#lab')
        lab=t.frame_locator('#research')
        print(lab.locator('#geoStatus').inner_text(),errors,flush=True)
        assert city in lab.locator('#geoStatus').inner_text().lower()
        lab.locator('[data-id=citizen]').click()
        lab.locator('#place').fill('School')
        lab.locator('#people').fill('4')
        lab.locator('#toDesk').click()
        desk.locator('dialog[open]').wait_for()
        t.click('#ops')
        t.context.set_offline(True)
        t.reload()
        t.wait_for_selector('#ops:enabled')
        assert t.input_value('#city')==city
    t.set_viewport_size({'width':375,'height':800})
    t.select_option('#city','nashik')
    t.screenshot(path='/tmp/mobile.png')
    assert not errors,errors
    b.close()
