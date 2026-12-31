"""Exercise the actual research page in Chromium with a local server."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.getenv('URL', 'http://localhost:3030/')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"), args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width":1300,"height":1040})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: (errors.append(str(e)),print(str(e))))
    page.set_default_timeout(30000)
    page.goto(url+'research/')
    def click(id):
        page.click('#'+id)
    def tab(name):
        page.click('[data-id="'+name+'"]')
    print(page.title(), errors)
    click('normal')
    assert '23 more' in page.inner_text('#narrative')
    page.evaluate('window.scrollTo(0,0)')
    page.screenshot(path='docs/comparison.png')
    click('reverse')
    assert '29 fewer' in page.inner_text('#narrative')
    for control in ('late','night','shuffle','back','play','play','normal','review','rerun'):
        click(control)
    click('gen')
    print(page.inner_text('#genResult'))
    with page.expect_download() as output:
        click('csv')
    output.value.save_as("docs/benchmark.csv")
    assert len(Path('docs/benchmark.csv').read_text().splitlines())==251
    tab('river')
    for i in range(4):
        page.select_option('#past',index=i)
        assert page.inner_text('#verdict')
    tab('terrain')
    def download(selector):
        with page.expect_download() as event:
            page.click(selector)
        assert event.value.path().stat().st_size>0
    download('#pack')
    for control in ('flat','bridgeCut','rise','rise','example'):
        click(control)
    page.set_input_files('#localMap',{'name':'broken.json','mimeType':'application/json','buffer':b'{}'})
    page.wait_for_selector('#geoStatus:has-text("Import failed")')
    assert '2.2 m' in page.inner_text('#terrainStats')
    page.set_input_files('#localMap','portland.json')
    page.wait_for_function("document.querySelector('#geoStatus').textContent.includes('5745')")
    tab('citizen')
    page.select_option('#lang','hi-IN')
    assert page.input_value('#people')=='5'
    click('confirm')
    assert 'School' in page.locator('#outbox textarea').input_value()
    click('confirm')
    assert 'already queued' in page.inner_text('#hint')
    download('#outbox button')
    click('family')
    page.select_option('#lang','es-ES')
    click('parse')
    assert page.input_value('#place')=='School'
    tab('radio')
    page.locator('#loss').fill('0')
    click('send')
    assert 'Receipt returned' in page.inner_text('#log')
    page.click('summary:has-text("Prototype wiring")')
    download('#ino')
    click('cut')
    click('send')
    assert 'No delivery' in page.inner_text('#log')
    tab('pitch')
    click('next')
    assert 'Same calls' in page.inner_text('#slide')
    for i in range(6):
        click('prev')
    click('print')
    download('#save')
    if os.getenv('VIDEO'):
        with page.expect_download(timeout=65000) as video:
            click('record')
        video.value.save_as(os.environ['VIDEO'])
    page.set_viewport_size({'width':390,'height':844})
    for name in ['sim','research','river','terrain','citizen','radio','pitch']:
        tab(name)
        assert page.evaluate('document.body.scrollWidth')<=390,name
        print(name,'mobile passed')
    assert not errors, errors
