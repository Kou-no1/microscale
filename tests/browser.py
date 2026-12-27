"""Run against a local build in a fresh Playwright profile. No public origin."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

url = Path(__file__).resolve().parents[1].joinpath("index.html").as_uri()
viewports = [(320,568),(375,812),(390,844),(500,820),(768,1024),(844,390),(1366,768),(1440,900)]
artifacts = os.getenv("CHECK_SHOTS")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None, args=["--disable-gpu","--disable-dev-shm-usage"], timeout=120000)
    print("Chromium", b.version, flush=True)
    pg = b.new_page(viewport={"width":390, "height":844},has_touch=True,reduced_motion="reduce")
    pg.set_default_timeout(45000)
    errors = []
    pg.on("pageerror",lambda e:errors.append(str(e)))
    pg.on("request",lambda req:errors.append(req.url) if req.url.startswith(("http:","https:")) else None)
    pg.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    pg.context.set_offline(True)
    pg.goto(url)
    ev = pg.evaluate
    def shot(name):
        if artifacts:
            Path(artifacts).mkdir(parents=True, exist_ok=True)
            pg.screenshot(path=str(Path(artifacts)/(name+".png")),full_page=True)
    assert ev("current.id")=="hand"
    assert ev("document.querySelectorAll('[id]').length===new Set(Array.from(document.querySelectorAll('[id]'),e=>e.id)).size")
    shot("mobile")
    pg.locator("#plus").tap()
    assert ev("Math.abs(Scale.meters(s)-.018)<1e-9")
    pg.locator("#minus").tap()
    assert ev("current.id")=="hand"
    r=pg.locator("#lens").bounding_box()
    x,y=r["x"]+r["width"]/2,r["y"]+r["height"]/2
    client=pg.context.new_cdp_session(pg)
    def touch(kind,points):
        client.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[{"x":x+dx,"y":y,"id":i+1} for i,dx in enumerate(points)]})
    touch("touchStart",[-22,22])
    touch("touchMove",[-44,44])
    touch("touchEnd",[])
    pg.wait_for_timeout(100)
    v=ev("meters(s)")
    print("Pinch x2 (m)",v,flush=True)
    assert abs(v-.09)<.004
    pg.locator("#home").click()
    pg.locator("#range").focus()
    pg.keyboard.press("ArrowLeft")
    assert ev("Math.abs(s-Math.log10(.18)+.02)<1e-7")
    pg.keyboard.press("Home")
    assert ev("current.id==='atom'&&$('plus').disabled")
    pg.keyboard.press("End")
    assert ev("current.id==='human'&&$('minus').disabled")
    pg.locator("#home").click()
    pg.locator("#album").click()
    assert ev("document.querySelectorAll('#content .tile').length===20")
    pg.locator("[data-jump=rhino]").click()
    assert ev("current.id==='rhino'&&$('hint').innerText.includes('けんび')")
    pg.locator("#info").click()
    assert ev("$('compare').innerText.includes('167倍')")
    pg.keyboard.press("Escape")
    assert ev("!$('sheet').open && document.activeElement.id==='info'")
    pg.locator("#home").click()
    pg.locator("[data-do=try]").click()
    assert ev("phase==='guess'&&document.activeElement.id==='range' && getComputedStyle($('size')).visibility==='hidden'")
    pg.keyboard.press("PageDown")
    shot("guess")
    pg.locator("[data-do=check]").click()
    assert ev("current.id==='hair' && phase==='result'")
    pg.locator("[data-do=again]").click()
    pg.keyboard.press("PageDown")
    pg.keyboard.press("PageDown")
    pg.locator("[data-do=check]").click()
    assert ev("$('game').innerText.includes('近づいた')")
    shot("feedback")
    pg.locator("[data-do=next]").click()
    assert ev("phase==='guess' && tasks[taskNo]==='red'")
    pg.keyboard.press("Escape")
    assert ev("phase==='explore'")
    assert ev("""() => {
       const start=seen.size;
       for(let i=0;i<=100;i++){
         $('range').value=-i/10;
         $('range').dispatchEvent(new Event('input'));
       }
       const untouched=seen.size===start;
       $('range').dispatchEvent(new Event('change'));
       return untouched&&current.id==='atom';
    }""")
    pg.locator('#adults').click()
    assert ev("document.querySelectorAll('#content article').length===20")
    pg.keyboard.press("Escape")
    print("Interactions OK",flush=True)
    for w,h in viewports:
        pg.set_viewport_size({"width":w,"height":h})
        problems=ev("""() => {
          const errors=[];
          const check=part=>{
            if(document.documentElement.scrollWidth>innerWidth+1)errors.push(part+' overflow');
            if($('lens').getBoundingClientRect().top>=innerHeight)errors.push(part+' lens offscreen');
            for(const b of document.querySelectorAll('body>header button,main button, footer button')){
              const r=b.getBoundingClientRect();
              if(r.width<47.9||r.height<47.9)errors.push(part+' small '+b.id);
            }
          };
          for(const x of DATA){
            jump(x);
            if(current.id!==x.id || Math.abs(s-itemScale(x))>1e-9 || $('dimension').getAttribute('d').includes('NaN'))errors.push('jump '+x.id);
            check(x.id);
          }
          for(let i=0;i<tasks.length;i++){
            taskNo=i;game();
            document.querySelector('[data-do=try]').click();check('predict '+i);
            document.querySelector('[data-do=check]').click();check('check '+i);
            document.querySelector('[data-do=end]').click();
          }
          jump(byId('hand'));
          $('album').click();
          if($('sheet').scrollWidth>$('sheet').clientWidth+1)errors.push('album overflow');
          $('sheet').close();
          return [...new Set(errors)];
        }""")
        print(w,h,problems,flush=True)
        assert not problems
        if w in (1366,320,844,390):
            pg.evaluate("window.scrollTo(0,0)")
            shot("layout-"+str(w))
        if w==1366:
            pg.locator("#album").click()
            shot("album")
            pg.keyboard.press("Escape")
    ev("jump(byId('yogurt')); remember()")
    pg.reload()
    assert ev("current.id==='yogurt'&&seen.size===20")
    ev("localStorage.setItem(key,'bad-json')")
    pg.reload()
    assert ev("!saved && current.id==='hand'")
    ev("jump(byId('dna'));remember()")
    assert ev("localStorage.getItem(key)==='bad-json'")
    pg.emulate_media(reduced_motion="no-preference")
    ev("step(1);step(1);step(1);step(-1)")
    pg.wait_for_function("frame===0")
    # DNA at 2 nm → 0.2 nm → 0.1 nm (clamp) → 0.1 nm (clamp) → 1 nm.
    assert ev("Math.abs(s+9)<1e-8"), ev("s")
    ev("jump(byId('hand'))")
    pg.wait_for_function("frame===0")
    ev("step(1);step(1);step(1);step(-1)")
    pg.wait_for_function("frame===0")
    assert ev("Math.abs(s-(Math.log10(.18)-2))<1e-8")
    pg.goto(url+"#at=red")
    pg.reload()
    assert ev("current.id==='red'")
    assert not errors,errors
    print("PASS offline / layout / input / storage / normal motion / reduced motion",flush=True)
    b.close()
