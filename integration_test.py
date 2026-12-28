"""Test browser handoffs with two Chromium contexts and a simulated USB wire."""
import os
from playwright.sync_api import sync_playwright
url=os.getenv("URL","http://localhost:3030/")
serial="""let input;window.wire=[];
Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>({
 open:async()=>{},close:async()=>{},
 readable:new ReadableStream({start(c){input=c}}),
 writable:new WritableStream({write(bytes){wire.push(new TextDecoder().decode(bytes))}})
})}})
window.inject=line=>input.enqueue(new TextEncoder().encode(line))
"""
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
    errors=[]
    def open_desk():
        page=browser.new_page(viewport={'width':390,'height':850})
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script(serial)
        page.goto(url)
        page.wait_for_selector("#route h3")
        page.click('#relay')
        page.click('summary:has-text("ESP32")')
        return page
    def connect(page,k):
        page.fill('#room',k)
        page.click('#connectRadio')
        page.wait_for_selector('#linkStatus:has-text("USB connected")')
        page.click('#close')
    a=open_desk()
    a.click('#generateRoom')
    k=a.input_value('#room')
    connect(a,k)
    a.click('#flood')
    a.click('[data-stage="2"]')
    a.click('.lablink')
    lab=a.frame_locator('#labFrame')
    def tab(name):
        lab.locator('[data-id="'+name+'"]').click()
    tab('terrain')
    lab.locator('#deskMap').click()
    assert 'Operations stage 2' in lab.locator('#geoStatus').inner_text()
    tab('river')
    assert '420,000' in lab.locator('#prediction').inner_text()
    lab.locator('#past').select_option(index=3)
    assert 'False alarm' in lab.locator('#verdict').inner_text()
    a.route("https://api.weather.gov/**",lambda r:r.abort())
    lab.locator('#alerts').click()
    lab.locator('#bulletin:has-text("unknown")').wait_for()
    tab('citizen')
    lab.locator('#lang').select_option('es-ES')
    lab.locator('#toDesk').click()
    assert a.input_value('#name')=='School' and a.input_value('#people')=='5'
    a.click('#issue')
    a.click('#meshSend')
    a.wait_for_function('wire.length===1')
    packet=a.evaluate('wire[0]')
    assert 'School' not in packet and packet.startswith('DRILL1.')
    b=open_desk()
    connect(b,k)
    b.evaluate('s=>{inject(s);inject(s)}',packet)
    b.click('#relay')
    b.click('summary:has-text("ESP32")')
    b.wait_for_selector('#linkStatus:has-text("1 pending")')
    b.click('#inbox')
    b.wait_for_selector('#forward')
    assert 'School' in b.inner_text('#body')
    assert not errors,errors
    print("Shared route, river replay, unavailable NWS, Spanish draft, authenticated browser relay and duplicate checks passed.")
