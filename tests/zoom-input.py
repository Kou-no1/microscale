"""Exercise interrupted and reversed zooms with an offline, isolated browser."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import os

from playwright.sync_api import sync_playwright

URL = Path(__file__).resolve().parents[1].joinpath("index.html").as_uri()


def check_inputs(browser, motion):
    page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion=motion)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.context.set_offline(True)
    # Freeze time between input events so even a slow test host interrupts the same frame.
    epoch = datetime(2026, 12, 27, tzinfo=timezone.utc)
    page.clock.install(time=epoch)
    page.clock.pause_at(epoch + timedelta(minutes=1))
    page.goto(URL)
    advance = page.clock.run_for
    ev = page.evaluate
    advance(32)
    animated = motion == "no-preference"
    assert ev("current.id === 'hand'")
    start = ev("s")

    # Both commands target adjacent objects, including when the first is still pending.
    ev("$('smaller').click()")
    assert ev("frame !== 0") == animated
    ev("$('bigger').click()")
    advance(2000)
    assert ev("frame === 0 && current.id === 'hand'")
    assert abs(ev("s") - start) < 1e-9
    if animated:
        assert ev("seen.size === 1"), "reversed before the first frame"

    ev("step(1)")
    advance(48)
    assert ev("frame !== 0") == animated
    if animated:
        assert start - 1 < ev("s") < start
    advance(2000)
    assert ev("frame === 0") and abs(ev("s") - (start - 1)) < 1e-9

    # Hold the scene during an active zoom, then start dragging a few pixels.
    ev("go(itemScale(byId('hand'))); step(1)")
    advance(112)
    box = page.locator("#lens").bounding_box()
    x, y = box["x"] + box["width"]/2, box["y"] + box["height"]/2
    page.mouse.move(x, y)
    page.mouse.down()
    held = ev("s")
    advance(530)
    assert ev("s") == held and ev("frame === 0")
    page.mouse.move(x+6, y)
    assert 0 < held - ev("s") < .06
    page.mouse.up()
    dropped = ev("s")
    advance(1500)
    assert ev("s") == dropped, "drag must not also trigger a click"

    # Take over a 10× zoom with a physical slider drag. Neither transient stop counts.
    ev("go(-2); step(1)")
    advance(48)
    assert ev("frame !== 0") == animated
    before = set(ev("[...seen]"))
    box = page.locator("#range").bounding_box()
    y = box["y"] + box["height"] / 2
    page.mouse.move(box["x"] + box["width"] * .60, y)
    page.mouse.down()
    page.mouse.move(box["x"] + box["width"] * .20, y, steps=5)
    advance(32)
    assert set(ev("[...seen]")) == before
    page.mouse.up()
    advance(48)
    drag_end = ev("s")
    assert drag_end < -6 and ev("frame === 0 && Math.abs(s-dest) < 1e-9")
    advance(2000)
    assert ev("s") == drag_end
    assert set(ev("[...seen]")) == before | {ev("current.id")}

    # Recreate a fresh extended sweep so crossing an already-seen endpoint cannot mask a bug.
    ev("go(-2)")
    before = set(ev("[...seen]"))
    ev("""() => {
        const track = $('range');
        for (let i = 1; i <= 100; i++) {
            track.value = -2 - i / 20;
            track.dispatchEvent(new Event('input', {bubbles:true}));
        }
    }""")
    assert ev("Math.abs(s+7)<1e-9") and set(ev("[...seen]")) == before
    assert ev("current.id") not in before, "sweep must end on an unseen object"
    ev("$('range').dispatchEvent(new Event('change', {bubbles:true}))")
    assert set(ev("[...seen]")) == before | {ev("current.id")}
    advance(500)

    # A modal freezes the current scene, not just the text inside the modal.
    ev("step(-1)")
    advance(48)
    assert ev("frame !== 0") == animated
    ev("$('info').click()")
    assert ev("$('sheet').open && frame === 0")
    frozen = ev("[s, current.id]")
    advance(2000)
    assert ev("[s, current.id]") == frozen
    ev("$('close').click()")

    before = set(ev("[...seen]"))
    ev("document.querySelector('[data-do=try]').click()")
    assert ev("phase==='guess' && $('lens').inert && document.activeElement.id==='range'")
    assert not page.locator("#lens").is_visible() and not page.locator("#size").is_visible()
    ev("$('range').value=-5; $('range').dispatchEvent(new Event('input'))")
    page.keyboard.press("Escape")
    advance(2000)
    assert ev("phase==='explore' && frame===0 && !$('lens').inert")
    assert ev("[s, current.id]") == frozen and set(ev("[...seen]")) == before
    assert ev("Math.abs(Number($('range').value)-s)<1e-9")

    # A second tab's valid update must survive both the debounce and page exit.
    other = '{"schemaVersion":1,"seen":["atom"],"s":-10}'
    ev("raw => localStorage.setItem(key, raw)", other)
    ev("go(-3)")
    advance(500)
    assert ev("localStorage.getItem(key)") == other
    page.reload()
    assert ev("current.id==='atom' && seen.size===1 && seen.has('atom')")
    assert not errors, errors
    page.context.close()
    print("PASS", motion, "reversal / drag / sweep / modal / prediction / storage")


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,
                                args=["--disable-gpu", "--disable-dev-shm-usage"], timeout=120000)
    for setting in ("no-preference", "reduce"):
        check_inputs(browser, setting)
    browser.close()
