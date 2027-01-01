"""Exercise storage upgrades, conflicting tabs, tamper handling and narrow screens."""
import os
import subprocess
from playwright.sync_api import sync_playwright

url = os.getenv("APP_URL", "http://localhost:3031/")
legacy = subprocess.check_output(["node", "--input-type=module", "-e", """
import {generate} from './src/sign.mjs';
import {create,accept,acknowledge} from './src/handoff.mjs';
const pair=await generate();
const q=await create(pair,{site:'नगर भवन',item:'Water',qty:4,unit:'litres'});
const desk=await accept([],q,'desk');
const rows=await accept(desk,await acknowledge(pair,desk[0],'North'));
rows[0].request.site='wrong unsigned site';
console.log(JSON.stringify(rows));
"""], text=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_context(viewport={"width":320,"height":640}).new_page()
    page.context.set_default_timeout(10000)
    page.goto(url)
    page.wait_for_selector('#net:text("Offline ready")')
    page.evaluate("v=>localStorage.setItem('aegis.supply.v1',v)",legacy)
    page.reload()
    page.wait_for_selector('.record:has-text("नगर भवन")')
    assert "Acknowledged" in page.inner_text("#records")
    assert page.evaluate("localStorage.getItem('aegis.supply.v1')===null")
    assert page.evaluate("performance.getEntriesByType('resource').every(r=>!r.name.includes('jsQR'))")
    # Simulate an interrupted migration leaving both valid copies.
    page.evaluate("v=>localStorage.setItem('aegis.supply.v1',v)",legacy)
    page.reload()
    page.wait_for_selector('.record:has-text("नगर भवन")')
    assert page.evaluate("localStorage.getItem('aegis.supply.v1')===null")
    page.click('.record')
    assert page.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth")
    page.keyboard.press('Escape')
    page.click('#scan')
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.click('#write')
    other = page.context.new_page()
    other.goto(url)
    other.wait_for_selector(".record")
    for t, site in [(page,'First'),(other,'Second')]:
        t.fill('[name=site]',site)
        t.fill('[name=qty]','5')
        t.click('#new button')
        if t == page:
            t.wait_for_selector('dialog[open] a[download]')
        else:
            t.wait_for_selector('#toast:text("another tab")')
    other.reload()
    other.wait_for_selector('.record:has-text("First")')
    assert 'Second' not in other.inner_text('#records')
    assert page.evaluate("""()=>new Promise(resolve=>{
      const db=indexedDB.open('aegis-supply');
      db.onsuccess=()=>{
        const tx=db.result.transaction('log','readwrite');
        const store=tx.objectStore('log'), req=store.get('current');
        req.onsuccess=()=>{
          const record=req.result;
          if(record.key.extractable || record.key.algorithm.name!=='AES-GCM' || record.rows) return resolve(false);
          new Uint8Array(record.data)[0]^=1;
          store.put(record,'current');
        };
        tx.oncomplete=()=>resolve(true);
      };
    })""")
    page.reload()
    page.wait_for_selector('#storageError')
    assert page.evaluate("document.querySelector('#controls').inert")
    broken = browser.new_page()
    broken.goto(url)
    broken.evaluate("localStorage.setItem('aegis.supply.v1','broken')")
    broken.reload()
    broken.wait_for_selector('#storageError')
    assert broken.evaluate("localStorage.getItem('aegis.supply.v1')==='broken'")
    browser.close()
    print("Legacy migration, lazy scanner, 320px layout, concurrent tabs, encrypted log corruption and malformed legacy data passed")
