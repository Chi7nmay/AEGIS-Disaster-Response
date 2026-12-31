"""Run against a local static server, using independent browser caches and storage."""

import os
import tempfile
import pathlib
from playwright.sync_api import sync_playwright

url = os.getenv("URL", "http://localhost:3030/")
with sync_playwright() as p, tempfile.TemporaryDirectory() as td:
    browser = p.chromium.launch(
        executable_path=os.getenv("CHROME", "/usr/bin/chromium"), args=["--no-sandbox"]
    )
    errors = []

    def new(width):
        ctx = browser.new_context(viewport={"width": width, "height": 920})
        page = ctx.new_page()
        page.set_default_timeout(30000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        page.wait_for_selector("#route h3")
        page.wait_for_function("!!navigator.serviceWorker.controller")
        ctx.set_offline(True)
        page.reload()
        page.wait_for_selector("#route h3")
        return page

    a, b, c = [new(w) for w in (390, 780, 1440)]
    print("3 isolated sessions reloaded offline")

    def snap(page, name):
        page.screenshot(path=str(pathlib.Path(td) / name))

    def transfer(sender, receiver):
        assert sender.locator("#code").bounding_box()["width"] <= 320
        assert sender.locator("dialog").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        with sender.expect_download() as download:
            sender.click("#download")
        filepath = pathlib.Path(td) / download.value.suggested_filename
        download.value.save_as(filepath)
        sender.click("#close")
        receiver.click("#relay")
        receiver.set_input_files("#file", filepath)
        return filepath

    a.click(".lablink")
    lab = a.frame_locator("#labFrame")
    lab.locator("#play").wait_for()
    lab.locator('header a').click()
    a.wait_for_selector("#route h3")
    print("Offline lab navigation passed")
    a.click("#create")
    a.fill("#name", "Central Library")
    a.fill("#note", "Demo only. Two waiting.")
    a.fill("#people", "2")
    a.click("#issue")
    transfer(a, b)
    b.click("#forward")
    qr = transfer(b, c)
    c.click("#view")
    assert "Central Library" in c.inner_text(".chosen")
    assert "1.21 km" in c.inner_text("#route")
    c.click("#flood")
    c.click('[data-stage="1"]')
    assert "Steel Bridge" in c.inner_text("#route")
    c.click("#relay")
    c.set_input_files("#file", qr)
    c.wait_for_selector("#err:visible")
    assert "Duplicate" in c.inner_text("#err")
    c.click("#close")
    print("A → B → C, two QR hops, reroute, duplicate rejection passed")
    c.click("#dispatch")
    transfer(c, b)
    b.click("#returnQR")
    transfer(b, a)
    a.click("#finish")
    assert "Receipt" in a.inner_text("#route")
    a.reload()
    a.wait_for_selector("#details")
    assert "Receipt" in a.inner_text("#route")
    print("C → B → A acknowledgment and offline persistence passed")
    c.click("#flood")
    c.click('[data-stage="5"]')
    assert "No open" in c.inner_text("#route")
    c.click("#guide")
    c.click("#reset")
    c.click("#confirm")
    c.click("#allocation")
    c.click("#accept")
    assert "Assigned 3" in c.inner_text("#tabs")
    c.click("#dispatch")
    assert "Resolved 1" in c.inner_text("#tabs")
    assert not errors, errors
    print("Isolation, reset, allocation and pickup passed")
