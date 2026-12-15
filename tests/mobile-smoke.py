"""Exercise the web or offline edition in a fresh, isolated touch browser.

From the repository root, with Node 22+, Python Playwright and Chromium installed:
    python tests/mobile-smoke.py
    python tests/mobile-smoke.py --offline

Set CHROMIUM_BIN to test an existing Chromium executable. The test uses a
landscape touch viewport and manually advances the animation clock to make
game actions deterministic even on software WebGL. It does not measure FPS.
"""
import argparse
import json
import os
import subprocess
from collections import Counter
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

VIEWPORT = {"width": 812, "height": 375}

# Reach the observatory through a real generated map. Collect the pending
# ability choices so they do not interrupt the room when the save reopens.
OBSERVATORY = """
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {startChurch,visitRoom,clearRoom,saveSlot} from './journey.js';
import {graceOptions,prepareGraceLot,chooseGrace} from './growth.js';
import {secretChoices,selectSecret} from './secrets.js';

const state = JSON.parse(readFileSync(0, 'utf8'));
assert(startChurch(state, 'ephesus', () => 5 / 0x100000000));
for (const id of [7, 5, 1, 14, 13, 3, 9]) {
  assert(visitRoom(state, id));
  if (state.run.phase === 'combat') assert(clearRoom(state, state.run.maxHp));
  while (state.run.firstRoomGracePending || state.run.gracePending > 0) {
    prepareGraceLot(state.run);
    assert(chooseGrace(state, graceOptions(state)[0].id));
    if (state.run.awaitingSecret)
      assert(selectSecret(state.run, secretChoices(state.run.weapon)[0].id));
  }
}
const room = state.run.map.rooms.find(r => r.id === state.run.map.current);
assert.equal(room.kind, 'observatory');
assert(room.offeringAvailable);
const recorded = {};
globalThis.localStorage = {setItem: (key, value) => { recorded[key] = value; }};
assert(saveSlot(2, state));
process.stdout.write(JSON.stringify(recorded));
"""

CLOCK = """
(() => {
  localStorage.setItem('wao-sound', 'off');
  localStorage.setItem('wao-music', 'off');
  const queue = new Map();
  let id = 0, t = performance.now();
  window.requestAnimationFrame = cb => { queue.set(++id, cb); return id; };
  window.cancelAnimationFrame = n => queue.delete(n);
  window.framesQA = n => {
    for (let i = 0; i < n; i++) {
      const batch = [...queue.values()];
      queue.clear();
      t += 54;
      for (const tick of batch) tick(t);
    }
  };
})();
"""


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def game_url(root, offline):
    if offline:
        yield (root / "WAO-Play.html").as_uri()
        return
    handler = partial(StaticFiles, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


def smoke(page, root, url, offline):
    errors, requests = [], []

    def response(reply):
        if reply.status >= 400:
            errors.append(f"{reply.status} {reply.url[:120]}")

    def failed(request):
        # Navigation cancels in-flight optional artwork.
        if request.failure != "net::ERR_ABORTED":
            errors.append(f"{request.failure} {request.url[:120]}")

    def record(request):
        if request.url.startswith(("http:", "https:")):
            requests.append((request.resource_type, urlsplit(request.url).path))

    page.on("pageerror", lambda error: errors.append(str(error)[:350]))
    page.on("response", response)
    page.on("requestfailed", failed)
    page.on("request", record)
    page.set_default_timeout(60_000)
    page.add_init_script(CLOCK)

    def title(reload=False):
        if reload:
            page.reload(wait_until="load", timeout=120_000)
        else:
            page.goto(url, wait_until="load", timeout=120_000)
        page.locator("#newGame").wait_for()
        # The offline bootloader writes a second document after unzipping.
        page.wait_for_function(
            "() => typeof document.getElementById('newGame')?.onclick === 'function'",
            polling=100,
        )
        assert page.evaluate("innerWidth > innerHeight")
        assert page.evaluate("""() => {
          const canvas = document.querySelector("#title .cover canvas");
          const c = canvas.getContext("2d");
          const pixel = (x,y) => c.getImageData(x,y,1,1).data;
          const dusk = pixel(2,2), sun = pixel(Math.round(canvas.width*.778),112);
          if (sun[0] < 240 || dusk[0] > 100 || !dusk[3]) return false;
          // Reduced motion still paints the entire scene, without ticking.
          const image = canvas.toDataURL();
          framesQA(5);
          return image === canvas.toDataURL() &&
            [...document.querySelectorAll("#title button:not([hidden])")].every(b => {
              const r = b.getBoundingClientRect();
              return b.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));
            });
        }"""), "Expected static pixel art and accessible title controls"


    def tap(selector):
        target = page.locator(selector)
        target.wait_for()
        box = target.bounding_box()
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        assert target.evaluate(
            "(el, xy) => el.contains(document.elementFromPoint(...xy))", [x, y]
        ), f"Tap target blocked or outside viewport: {selector} at {box}"
        page.touchscreen.tap(x, y)

    def slot():
        return page.evaluate("localStorage.getItem('wao.pilgrimage.slot.1')")

    def check_frame():
        page.evaluate("framesQA(1)")
        assert page.evaluate("""() => {
          const c = document.querySelector('#gameCanvas'), g = c.getContext('webgl');
          return c.width > 0 && c.height > 0 && g && !g.isContextLost() && !g.getError();
        }"""), "Expected a healthy WebGL canvas"
        assert not errors, errors

    def resume(n):
        title(reload=True)
        tap("#continueGame")
        selector = f'.record-card[data-number="{n}"][data-state="saved"]'
        assert page.locator(selector + " .record-name").inner_text() == "드림테스트"
        tap(selector)
        page.locator("#hud:visible").wait_for()
        check_frame()

    title()
    page.wait_for_load_state("networkidle")
    print("Title requests", dict(Counter(kind for kind, _ in requests)), flush=True)
    tap("#newGame")
    assert not page.locator(".title-footer").is_visible()
    assert page.locator(".record-card .pilgrim-scenery").count() == 3
    tap('.record-card[data-number="1"][data-state="empty"]')
    tap("#skip")
    tap(".figure-choice:nth-child(2)")
    page.evaluate("""() => {
      const input = document.getElementById('pilgrimName');
      input.value = '드림테스트';
      input.dispatchEvent(new Event('input', {bubbles:true}));
    }""")
    page.wait_for_function(
        "() => document.querySelector('.creation-preview img').naturalWidth > 0",
        polling=100,
    )
    tap("#panelActions .primary")
    page.locator("#hud:visible").wait_for()
    assert "순례자의 마을" in page.locator("#area").text_content()
    check_frame()
    saved = slot()
    state = json.loads(saved)
    assert state["pilgrim"]["name"] == "드림테스트"
    assert state["pilgrim"]["gender"] == "female"
    assert state["run"]["phase"] == "hub" and state["prologueRead"]
    resume(1)
    assert json.loads(slot())["pilgrim"] == state["pilgrim"]
    assert page.locator("#game").get_attribute("data-place") == "village"
    for key, tone in [("i", "inventory"), ("m", "atlas")]:
        page.keyboard.press(key)
        assert page.locator("#panel").is_visible() and page.locator("#panel").get_attribute("data-tone") == tone
        page.keyboard.press(key)
        assert page.locator("#hud").is_visible()
    print("Created and resumed the village save and toggled both shortcuts", flush=True)

    fixture = subprocess.run(
        ["node", "--input-type=module", "-e", OBSERVATORY],
        input=saved, encoding="utf-8", cwd=root, stdout=subprocess.PIPE, check=True,
    )
    page.evaluate(
        "data => Object.entries(data).forEach(([k,v]) => localStorage.setItem(k,v))",
        json.loads(fixture.stdout),
    )
    resume(2)
    assert "별을 읽는 첨성대" in page.locator("#area").text_content()
    page.keyboard.down("w")
    page.keyboard.down("d")
    try:
        assert page.evaluate("""() => {
          for (let i=0; i<20; i++) {
            framesQA(1);
            if (document.querySelector('#attackLabel').textContent === '별 맞추기') return true;
          }
          return false;
        }"""), "Could not approach the observatory"
    finally:
        page.keyboard.up("w")
        page.keyboard.up("d")
    tap("#attack")
    page.locator('#panel[data-tone="rare-chamber"]:visible').wait_for()
    assert "별을 읽는 첨성대" in page.locator("#panelTitle").inner_text()
    print("Opened the observatory puzzle", flush=True)

    title(reload=True)
    before = slot()
    tap("#quickLab")
    tap('#panelActions button:has-text("실험 시작")')
    page.evaluate("framesQA(8)")
    page.locator("#controls.in-combat:visible").wait_for()
    check_frame()
    dash = page.locator("#mobility")
    charges = int(dash.get_attribute("data-charges"))
    tap("#mobility")
    page.evaluate("framesQA(1)")
    assert int(dash.get_attribute("data-charges")) < charges
    page.evaluate("framesQA(6)")
    attack = page.locator("#attack")
    beat = attack.get_attribute("data-beat")
    tap("#attack")
    page.evaluate("framesQA(3)")
    assert attack.get_attribute("data-beat") != beat
    assert slot() == before, "Practice changed slot 1"
    tap("#pause")
    tap('#panelActions button:has-text("타이틀로")')
    # On a touchscreen the entire sword string should need only one press.
    tap("#quickLab")
    page.locator(".secret-card").filter(has_text="네 번째 종").tap()
    tap(".meter-open")
    tap('.score-target[data-targets="3"]')
    page.evaluate("framesQA(12)")
    assert "대기" in page.locator("#area").inner_text()
    box = attack.bounding_box()
    touch = page.context.new_cdp_session(page)
    touch.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [
        {"x": box["x"] + box["width"]/2, "y": box["y"] + box["height"]/2}
    ]})
    try:
        for frames in [50, 16]:
            page.evaluate("framesQA(" + str(frames) + ")")
            assert attack.get_attribute("data-beat") == "4"
            assert attack.get_attribute("data-charge-level") == "3"
            assert "놓기" in page.locator("#attackChargeHint").inner_text()
    finally:
        touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        touch.detach()
    page.evaluate("framesQA(6)")
    check_frame()
    assert attack.get_attribute("data-charge-level") == "0"
    assert attack.get_attribute("data-beat") == "1"
    assert "표적 3" in page.locator("#area").inner_text()
    tap("#pause")
    tap('#panelActions button:has-text("타이틀로")')
    assert slot() == before, "Damage meter changed slot 1"
    print("Touch hold, fourth bell release and practice save isolation passed", flush=True)
    tap("#dailyBells")
    tap('[data-calling="sword"]')
    tap("#panelActions .primary")
    page.evaluate("framesQA(10)")
    page.locator("#controls.in-combat:visible").wait_for()
    check_frame()
    assert page.locator("#potion").get_attribute("data-potion") == "bell"
    assert "시련 1/3" in page.locator("#area").inner_text()
    tap("#bag")
    assert "여명의 심판자" in page.locator(".worn-item").first.inner_text()
    tap("#panelBack")
    tap("#pause")
    tap('#panelActions button:has-text("타이틀로")')
    assert slot() == before, "Daily challenge changed slot 1"
    print("Entered and exited daily challenge with saved journey intact", flush=True)
    day = page.evaluate("localStorage.getItem('wao.bells.v1')")
    tap("#dailyBells")
    tap('[data-course="sanctuaries"]')
    tap('[data-calling="bow"]')
    tap('[data-secret="bow-twin-moons"]')
    tap("#panelActions .primary")
    page.evaluate("framesQA(12)")
    check_frame()
    assert "성소 1/7" in page.locator("#area").inner_text()
    assert "undefined" not in page.locator("#status").inner_text()
    page.keyboard.press("i")
    assert page.locator(".worn-item").count() == 1
    page.keyboard.press("i")
    tap("#pause")
    command = page.locator(".paused-secret").inner_text()
    assert "2m" in command
    tap('#panelActions button:has-text("연전 다시 시작")')
    tap('#panelActions button:has-text("다시 시작")')
    page.evaluate("framesQA(12)")
    check_frame()
    tap("#pause")
    assert page.locator(".paused-secret").inner_text() == command
    tap('#panelActions button:has-text("타이틀로")')
    assert slot() == before and day == page.evaluate("localStorage.getItem('wao.bells.v1')")
    assert page.evaluate("localStorage.getItem('wao.sanctuaries.v1')") is None
    print("Sanctuary retry kept the selected secret and left both other modes untouched", flush=True)
    assert not errors, errors
    if offline:
        assert not requests, requests
    print("Combat dash and attack passed. The save is intact.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    root = args.root.resolve()
    with game_url(root, args.offline) as url, sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_BIN"),
            args=[
                "--disable-gpu-compositing", "--disable-accelerated-2d-canvas",
                "--mute-audio", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader",
                "--use-gl=angle", "--use-angle=swiftshader",
            ],
        )
        try:
            page = browser.new_page(
                viewport=VIEWPORT, device_scale_factor=0.55, reduced_motion="reduce",
                is_mobile=True, has_touch=True, locale="ko-KR",
            )
            smoke(page, root, url, args.offline)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
