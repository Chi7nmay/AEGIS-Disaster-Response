"""Serve public at APP_URL and exercise two isolated, offline device profiles."""

import os
from playwright.sync_api import sync_playwright

url = os.getenv("APP_URL", "http://localhost:3031/training.html")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium")
    errors = []

    def client():
        t = b.new_page(viewport={"width": 1350, "height": 910})
        t.on("pageerror", lambda e: errors.append(str(e)))
        t.set_default_timeout(12000)
        t.goto(url)
        t.wait_for_function("!!navigator.serviceWorker.controller")
        t.context.set_offline(True)
        t.reload()
        t.wait_for_selector("#ops:enabled")
        return t, t.frame_locator("#nashik")

    a, f = client()

    def act(frame, k):
        if frame.locator("dialog[open]").count():
            frame = frame.locator("dialog")
        frame.locator('[data-a="' + k + '"]:visible').first.click()

    def submit(frame):
        frame.locator("form button.blue").click()

    act(f, "insight:Replay")
    f.locator("#layer").select_option("terrain")
    assert "Persistence" in f.locator("dialog").inner_text()
    a.screenshot(path="/tmp/labshot.png")
    act(f, "insight:Exposure")
    assert "person-equivalents" in f.locator("dialog").inner_text()
    act(f, "insight:Dispatch")
    f.locator("#risk").check()
    f.locator("#M1").select_option(label="Off shift")
    act(f, "policy")
    act(f, "close")
    assert "No feasible" in f.locator("#detail").inner_text()
    act(f, "insight:Replay")
    f.locator("#day").select_option("0")
    assert "No prior" in f.locator("dialog").inner_text()
    act(f, "insight:Models")
    assert "HistGB" in f.locator("dialog").inner_text()
    act(f, "close")
    f.locator("#language").select_option(label="मराठी")
    f.locator('h1:text("प्रतिसाद कक्ष")').wait_for()
    f.locator("#language").select_option(label="English")
    d, g = client()

    def pairing(frame):
        act(frame, "relay")
        act(frame, "pair")
        return frame.locator("#publicKey").input_value()

    k1 = pairing(f)
    k2 = pairing(g)
    for frame, peer in [(f, k2), (g, k1)]:
        frame.locator("[name=peer]").fill(peer)
        frame.locator("[name=strict]").check()
        submit(frame)
        frame.locator("dialog").wait_for(state="hidden")
    act(f, "create")
    submit(f)
    msg = f.locator("#payload").input_value()
    assert "AEGIS-S1" in msg
    a.reload()
    a.wait_for_selector("#ops:enabled")
    act(f, "relay")
    act(f, "retry")
    assert f.locator("#payload").input_value() == msg

    def send():
        act(g, "relay")
        g.locator("#paste").fill(msg)
        act(g, "import")

    send()
    g.locator("dialog").wait_for(state="hidden")
    d.reload()
    d.wait_for_selector("#ops:enabled")
    send()
    g.locator("#error:visible").wait_for()
    assert "Duplicate" in g.locator("#error").inner_text()
    assert not errors, errors
    print(
        "Offline replay, exposure, constrained dispatch, Marathi, two paired profiles, outbox + replay rejection passed"
    )
    b.close()
