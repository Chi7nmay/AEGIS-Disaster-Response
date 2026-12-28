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
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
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
    click('normal')
    tab('research')
    click('gen')
    print(page.inner_text('#genResult'))
    with page.expect_download() as output:
        click('csv')
    output.value.save_as("docs/benchmark.csv")
    assert len(Path('docs/benchmark.csv').read_text().splitlines())==251
    tab('terrain')
    assert '2.2 m' in page.inner_text('#terrainStats')
    page.set_input_files('#localMap','portland.json')
    page.wait_for_function("document.querySelector('#geoStatus').textContent.includes('5745')")
    tab('citizen')
    page.select_option('#lang','hi-IN')
    assert page.input_value('#people')=='5'
    click('confirm')
    assert 'School' in page.locator('#outbox textarea').input_value()
    tab('radio')
    click('cut')
    click('send')
    assert 'No delivery' in page.inner_text('#log')
    tab('pitch')
    click('next')
    assert 'Same calls' in page.inner_text('#slide')
    if os.getenv('VIDEO'):
        with page.expect_download(timeout=65000) as video:
            click('record')
        video.value.save_as(os.environ['VIDEO'])
    page.set_viewport_size({'width':390,'height':844})
    for name in ['sim','research','terrain','citizen','radio','pitch']:
        tab(name)
        print(name,page.evaluate('document.body.scrollWidth'))
    assert not errors, errors
