"""Feed a real encoded drill image into the Chromium camera pipeline as a synthetic video."""

import os, pathlib, tempfile
from PIL import Image
from playwright.sync_api import sync_playwright

with sync_playwright() as p, tempfile.TemporaryDirectory() as td:
    url = os.getenv("URL", "http://localhost:3031/nashik/")
    exe = os.getenv("CHROME", "/usr/bin/chromium")
    target = pathlib.Path(td)
    source = p.chromium.launch(executable_path=exe, args=["--no-sandbox"])
    page = source.new_page()
    page.goto(url)
    page.locator("[data-a=create]").first.click()
    page.fill("[name=note]", "Camera pipeline test")
    page.click("form button.blue")
    assert page.locator(".qr").bounding_box()["width"] <= 330
    page.locator(".qr").screenshot(path=target / "test.png")
    source.close()
    y = Image.new("L", (640, 480), 224)
    y.paste(Image.open(target / "test.png").convert("L"), (160, 80))
    frame = b"FRAME\n" + y.tobytes() + bytes([128]) * (640 * 480 // 2)
    with (target / "video.y4m").open("wb") as f:
        f.write(b"YUV4MPEG2 W640 H480 F10:1 Ip A1:1 C420jpeg\n")
        for _ in range(10):
            f.write(frame)
    browser = p.chromium.launch(
        executable_path=exe,
        args=[
            "--no-sandbox",
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
            "--use-file-for-fake-video-capture=" + str(target / "video.y4m"),
        ],
    )
    ctx = browser.new_context()
    page = ctx.new_page()
    page.goto(url)
    page.wait_for_function("!!navigator.serviceWorker.controller")
    ctx.set_offline(True)
    page.locator("[data-a=relay]").first.click()
    page.click("[data-a=camera]")
    page.wait_for_selector("[data-a=send]", timeout=12000)
    assert "Camera pipeline test" in page.inner_text("#detail")
    print("Offline video scan passed with simulated camera frames")
