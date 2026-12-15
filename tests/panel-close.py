"""Test the source panels in a touch browser, including the rotated phone viewport."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page, tone):
    button = page.locator("#panelBack")
    page.locator(f'#panel[data-tone="{tone}"]:visible').wait_for()
    assert page.get_by_role("button", name="닫기", exact=True).count() == 1, tone
    assert not page.locator("#panelActions button").filter(has_text="돌아가기").count(), tone
    assert button.evaluate("""e => {
      const r=e.getBoundingClientRect();
      if (Math.min(r.width,r.height)<44 || Math.max(r.width,r.height)<72) return false;
      for (const u of [.11,.5,.89]) for(const v of [.18,.5,.82]){
        const x=r.left+u*r.width,y=r.top+v*r.height;
        if (!e.contains(document.elementFromPoint(x,y))) return false;
      }
      return true
    }"""), tone
    overlap = page.locator("#panelActions button, #panelBody button, #panelTitle button, .first-guide button").evaluate_all("""nodes=>{
          const r=document.getElementById('panelBack').getBoundingClientRect();
          return nodes.filter(el=>{
            const t=el.getBoundingClientRect();
            return t.width>0 && t.height>0 && Math.min(t.right,r.right)-Math.max(t.left,r.left)>4 &&
              Math.min(t.bottom,r.bottom)-Math.max(t.top,r.top)>4;
          }).map(el=>el.outerHTML.slice(0,100))
        }""")
    assert not overlap, (tone,overlap)
    # An off-center ornament must never pan the entire frame on focus.
    assert page.locator(".panel-frame").evaluate("f=>{f.scrollLeft=90;return f.scrollLeft===0}"),tone
    before = button.bounding_box()
    page.locator(".panel-card").evaluate("e=>e.scrollTop=e.scrollHeight")
    assert button.bounding_box() == before, tone
    page.touchscreen.tap(before["x"] + before["width"]*.85, before["y"] + before["height"]*.79)


def main():
    root = Path(__file__).resolve().parents[1]
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(root)))
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"), args=[
            "--disable-gpu-compositing", "--disable-accelerated-2d-canvas", "--mute-audio",
            "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-angle=swiftshader",
        ])
        page = browser.new_page(device_scale_factor=.55, has_touch=True, is_mobile=True, reduced_motion="reduce")
        page.set_default_timeout(30000)
        page.add_init_script("window.requestAnimationFrame=()=>0;localStorage.setItem('wao-sound','off');localStorage.setItem('wao-music','off')")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/index.source.html",timeout=60000)
        for w,h in [(640,320),(812,375),(375,812),(1024,720)]:
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("() => dispatchEvent(new Event('resize'))")
            page.locator("#dailyBells").tap()
            for calling in ["sword", "greatsword", "wand", "scales", "bow"]:
                page.locator(f".bell-role[data-calling={calling}]").tap()
                assert page.locator("#panelActions .primary").get_attribute("data-weapon")==calling
            check(page, "bells")
            page.locator("#dailyBells").tap()
            page.locator('[data-course="sanctuaries"]').tap()
            for calling in ["sword", "greatsword", "wand", "scales", "bow"]:
                page.locator(f".bell-role[data-calling={calling}]").tap()
                options = page.locator(".rush-secret")
                assert options.count() == 3
                for option in options.all():
                    option.tap()
                    assert option.get_attribute("aria-pressed") == "true"
                    play = page.locator("#panelActions .primary")
                    assert play.get_attribute("data-weapon") == calling
                    assert play.get_attribute("data-secret") == option.get_attribute("data-secret")
            check(page, "bells")
            page.locator("#quickGallery").tap()
            assert page.locator(".lg-owner").count() == 0
            page.locator(".lg-input").fill("여명의 심판자")
            page.locator("[data-design=covenantL1]").tap()
            check(page, "legend-gallery")
            page.locator("#guide").tap()
            page.locator(".book-tab").filter(has_text="장비").tap()
            assert "네 번째 종" in page.locator(".book-page").inner_text()
            page.locator(".book-tab").filter(has_text="키보드").tap()
            assert page.locator(".book-keys dt").count() == 11
            check(page,"guide")
            page.locator("#newGame").evaluate("e=>e.click()")
            check(page,"slots")
            page.locator("#settings").evaluate("e=>e.click()")
            switch = page.get_by_role("switch", name="연계 안내")
            switch.tap()
            assert page.evaluate("localStorage.getItem('wao-gear-hints')") == "off"
            switch.tap()
            assert page.evaluate("localStorage.getItem('wao-gear-hints')") == "on"
            for label, tone in [("게임 방법","guide"),("전투 조작","combat-options"),("기록 삭제","slots")]:
                page.locator("#panelActions button").filter(has_text=label).evaluate("e=>e.click()")
                check(page,tone)
            check(page,"settings")
            page.locator("#quickLab").evaluate("e=>e.click()")
            page.locator('button.lab-tab[data-page=gear]').tap()
            assert page.locator('[data-gear] small').evaluate_all("""nodes=>
                nodes.length === 102 && nodes.every(n=>n.offsetHeight>0 &&
                  n.scrollHeight<=n.clientHeight+1 && n.scrollWidth<=n.clientWidth+1)"""), (w,h)
            page.locator('[data-gear-shelf="epic"]').tap()
            assert page.locator('[data-gear]').count()==46
            page.locator('[data-gear-shelf="all"]').tap()
            search = page.locator('.trial-search')
            search.fill('밀물 의종')
            assert page.locator('[data-gear]').count()==1
            assert page.locator('[data-gear="tideBell"]').count()==1
            search.fill('')
            page.locator('[data-gear-filter="weapon"]').tap()
            assert page.locator('[data-gear]').count()==27
            page.locator('[data-gear-filter="all"]').tap()
            page.locator('[data-trial-set="ruth"]').tap()
            assert page.locator('[data-trial-set="ruth"][aria-pressed=true]').count()==1
            page.locator('[data-trial-set="ruth"]').tap()
            page.locator('[data-gear="covenantL1"]').tap()
            assert page.locator('[data-gear="covenantL1"][aria-pressed=true]').count()==1
            page.locator('[data-gear="covenantL1"]').tap()
            for key in ['tideBell','beacon','kilnTooth','tideBell']:
                page.locator(f'[data-gear="{key}"]').tap()
            assert page.locator('[data-gear][aria-pressed=true]').count()==2
            page.locator('[data-gear="breakwater"]').tap()
            assert page.locator('[data-gear][aria-pressed=true]').count()==3
            page.locator('[data-gear-shelf="picked"]').tap()
            assert page.locator('[data-gear]').count()==3
            page.locator('button.lab-tab[data-page=secret]').tap()
            page.locator('.secret-card').last.tap()
            page.locator('button.lab-tab[data-page=gear]').tap()
            assert page.locator('[data-gear][aria-pressed=true]').count()==3
            page.locator('#panelActions button').filter(has_text="모두 초기화").tap()
            page.locator('button.lab-tab[data-page=gear]').tap()
            assert page.locator('[data-gear][aria-pressed=true]').count()==0
            page.locator(".meter-open").tap()
            assert page.locator(".score-target").count()==2
            check(page,"lab-score")
            check(page,"lab")
            page.locator("#title:visible").wait_for()
            print(f"Panel close passed at {w}×{h}", flush=True)
        assert not errors,errors
        browser.close()
    server.shutdown()


if __name__ == "__main__":
    main()
