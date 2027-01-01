"""Three separate storage contexts, real QR images, offline transport."""
import os,tempfile,pathlib
from playwright.sync_api import sync_playwright
url=os.getenv('APP_URL','http://localhost:3031/')
with sync_playwright() as p,tempfile.TemporaryDirectory() as td:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium')
    errors=[]
    def client(width):
        t=browser.new_page(viewport={'width':width,'height':900})
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.set_default_timeout(12000)
        t.goto(url)
        t.wait_for_selector('#net:text("Offline ready")')
        t.evaluate("() => navigator.serviceWorker.controller ? true : new Promise(r => navigator.serviceWorker.addEventListener('controllerchange',()=>r(true),{once:true}))")
        t.context.set_offline(True)
        t.reload()
        t.wait_for_selector('#net:text("Offline ready")')
        assert t.evaluate('document.documentElement.scrollWidth <= innerWidth')
        return t
    a,c,d=map(client,[390,768,1366])
    d.screenshot(path='/tmp/supply.png')
    a.screenshot(path='/tmp/mobile-supply.png')
    a.fill('[name=site]','Community Hall, Pune')
    a.fill('[name=qty]','24')
    a.click('#new button')
    def get(t,name):
        with t.expect_download() as dl:t.click('a[download]')
        f=pathlib.Path(td)/(name+'.png');dl.value.save_as(f)
        t.click('#close')
        return f
    def send(t,f,role='courier',duplicate=False):
        t.click('#scan')
        t.select_option('#role',role)
        t.set_input_files('#file',f)
        if duplicate:
            t.wait_for_selector('#toast:text("Already logged")')
            return
        t.click('#confirm')
    q=get(a,'origin')
    send(c,q)
    c.reload()
    c.click('.record')
    packet=get(c,'courier')
    send(d,packet,'desk')
    d.fill('[name=desk]','Depot A')
    d.click('#ack button')
    d.wait_for_selector('#heading:text("Acknowledged")')
    reply=get(d,'return')
    send(d,packet,'desk',True)
    send(c,reply)
    send(a,get(c,'back'))
    assert 'Receipt returned' in a.inner_text('#heading')
    a.on('dialog',lambda dialog: dialog.accept())
    a.click('#filled')
    a.reload()
    assert 'Delivery logged' in a.inner_text('#records')
    with a.expect_download() as dl:a.click('#export')
    assert 'Depot A' in dl.value.path().read_text()
    a.click('nav a')
    a.wait_for_selector('#ops:enabled')
    assert not errors,errors
    print("Offline request, courier reload, desk acknowledgement, duplicate rejection, receipt return, delivery, CSV and training passed")
    browser.close()
