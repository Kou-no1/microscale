"""Check actual SVG geometry in Chromium, including each change of focus."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = Path(__file__).resolve().parents[1].joinpath("index.html").as_uri()
SIZES = [(320,568),(375,812),(390,844),(500,820),(768,1024),(844,390),(1366,768),(1440,900)]

CHECK = """async () => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    const lens = $('scope'), art = [...$('specimens').children], tags = [...$('captions').children];
    const initialY = lens.getBoundingClientRect().top, railY = $('range').getBoundingClientRect().top;
    function check(ok,message){
        if (!ok) throw Error(innerWidth+'px '+current.id+' '+s+' '+message);
    }
    check(art.length === 20, 'number of specimens');
    function snapshot(z,focus,pair) {
        go(z,false,true);
        check(current === DATA[focus],'selection');
        const bounds = lens.getBoundingClientRect();
        check(Math.abs(bounds.top-initialY)<1 && Math.abs($('range').getBoundingClientRect().top-railY)<1,
            'viewport or slider shifted');
        const reference = $('reference').getTotalLength()-20;
        const measure = $('dimension').getTotalLength() - (['dna','light'].includes(current.id)?20:16);
        check(reference>0 && Math.abs(measure-reference*current.m/10**z)<.001,'dimension');
        const labels = tags.filter(t=>getComputedStyle(t).display!=='none')
            .map(t=>t.lastElementChild.getBoundingClientRect()).sort((a,b)=>a.left-b.left);
        labels.forEach((b,i)=>{
            check(b.width>0 && b.left>=bounds.left && b.right<=bounds.right &&
                b.bottom<=bounds.bottom && (!i || labels[i-1].right<=b.left), 'overlapping labels');
        });
        return pair.map(i=>{
            const el=art[i], id=DATA[i].id, matrix=el.getScreenCTM();
            check(el===$('specimens').children[i] && el.href.baseVal==='#art-'+id, id+' replaced');
            check(getComputedStyle(el).display!=='none' && el.getBBox().width>0, id+' hidden');
            check(getComputedStyle(tags[i]).display!=='none' &&
                tags[i].textContent===simple(DATA[i]),id+' caption');
            const d=100*matrix.a, x=matrix.e+d/2-bounds.x, y=matrix.f+d/2-bounds.y;
            check(Math.abs(matrix.d-matrix.a)<1e-6 && Math.abs(d-reference*DATA[i].m/10**z)<.001,
                id+' scale');
            check(x>=0 && x<=bounds.width && y-d/2>=0 && y+d/2<=bounds.height, id+' offscreen');
            const rect=el.getBoundingClientRect();
            check(rect.width>0 && rect.left>=bounds.left-.5 && rect.right<=bounds.right+.5,
                id+' clipped horizontally');
            return {d,x,y};
        });
    }
    for (let i=0;i<DATA.length;i++){
        const pair = i+1 < DATA.length ? [i,i+1] : [i];
        snapshot(Math.log10(DATA[i].m),i,pair);
        if (pair.length===1)break;
        const z=Math.log10(DATA[i].m/1.31), eps=1e-7;
        const before=snapshot(z+eps,i,pair), after=snapshot(z-eps,i+1,pair);
        for (const j of [0,1]){
            for(const key of ['x','y','d']){
                check(Math.abs(before[j][key]-after[j][key])<.01, key+' discontinuity');
            }
        }
        check(after[0].x>after[1].x && Math.abs(after[0].d/after[1].d-DATA[i].m/DATA[i+1].m)<.0001,
            'order or size ratio');
    }
}"""

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,
                                args=["--disable-gpu", "--disable-dev-shm-usage"], timeout=120000)
    page = browser.new_page(reduced_motion="reduce", has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.context.set_offline(True)
    page.goto(URL)
    for width, height in SIZES:
        page.set_viewport_size({"width":width,"height":height})
        page.evaluate(CHECK)
        print("PASS", width, height, "20 destinations / 19 transitions, both sides")
    page.set_viewport_size({"width":390,"height":844})
    page.evaluate("go(itemScale(byId('paper')))")
    # Touch the actual drawing and then the label of a different object.
    for selector, expected in [('#specimens [data-item=hair]', 'hair'),
                               ('#captions [data-for=paper] text', 'paper')]:
        box = page.locator(selector).bounding_box()
        page.touchscreen.tap(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
        assert page.evaluate("current.id") == expected
        assert page.evaluate("Math.abs(s-itemScale(current))<1e-9")
    assert not errors, errors
    print("PASS touch specimen / adjacent label")
    browser.close()
