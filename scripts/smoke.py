"""Browser test of the built site: every main page is opened on a computer, a phone, in the light theme and (with --webkit) in Safari's engine.
It fails when a page throws a script error, logs an error of its own, or comes up empty; on a phone a page wider than the screen is reported too.

  python3 scripts/smoke.py                 the built files in this folder (build first: SMOKE_CANDIDATE=1 python3 scripts/build.py)
  python3 scripts/smoke.py --webkit        + Safari's engine (GitHub; needs `playwright install webkit`)
  python3 scripts/smoke.py --live URL      the live site: the same pages, and that it serves one of the last builds of this checkout
  python3 scripts/smoke.py --only stock    only the pages whose name holds the word

Other test scripts reuse mk() and openc():  from smoke import serve, mk, openc
Where the shell reaches the web through a proxy (HTTPS_PROXY set), the site's own data files on raw.githubusercontent.com are fetched by Python and
other outside hosts are cut off, so a test does not hang on them; on GitHub everything goes out as it is."""
import argparse, functools, http.server, json, os, pathlib, re, sys, threading, time, urllib.request

root = pathlib.Path(__file__).resolve().parent.parent
PROXY = bool(os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy"))
RAW = "https://raw.githubusercontent.com/sagirozio/wallstreet-he/"
# console errors that are the network's, not the page's
NOISE = re.compile(r"Failed to load resource|blocked by CORS policy|net::ERR|ERR_|NetworkError|Failed to fetch|Load failed|favicon|clerk|tradingview|googletagmanager|fonts\.g|Content Security Policy|third-party cookie", re.I)

# name, address, a check in the page that returns '' when it is fine (after the generic checks)
PAGES = [
    ("home", "", ""),
    ("breadth", "#breadth", "document.querySelectorAll('#breadth table tr, #snapshot table tr').length>5?'':'no breadth rows'"),
    ("sectors", "#sectors", ""),
    ("macro", "#macro", ""),
    ("rotation", "#rotation", "document.querySelectorAll('#rmChart circle[data-rmk]').length>=8&&document.querySelectorAll('#rmTbl a.rmr').length>=8&&document.querySelectorAll('[data-rmw]').length?'':'rotation map has no points, table or tail buttons'"),
    ("upcoming", "#upcoming", ""),
    ("news", "#page/news", ""),
    ("spxEarn", "#spxEarn", "document.querySelector('#sxeChart svg')?'':'no earnings chart'"),
    ("stocksHub", "#stocksHub", ""),
    ("compare", "#compare", ""),
    ("reports", "#reports", ""),
    ("gaps", "#gaps", ""),
    ("mlead", "#mlead", ""),
    ("journal", "#journal", ""),
    ("funds", "#funds", ""),
    ("evidence", "#evidence", ""),
    ("watch", "#watch", ""),
    ("stock", "#stock/NVDA", ""),
    # the screener's "4%+ on volume" preset: live = 4%+ with the volume so far above the previous session's and above 100,000; no live session = the names of the last session
    ("scan4", "#page/stocks?f=x4", "(()=>{ if(!document.querySelector('#hubChips [data-hf=x4].on')) return 'the 4% preset is not on'; const L0=LIVE, M0=MMON; try{ const z=[1,1,1,1]; "
     "MMON={rows:[],refD:'2000-01-03',ref:{AAPL:[...z,1e6],MSFT:[...z,1e6],NVDA:[...z,5e4],AMZN:[...z,1e6],META:z},mv:{'2000-01-03':{u:[['TSLA',5]],d:[]}}}; "
     "LIVE={date:nyToday(),state:'REGULAR',q:{AAPL:[100,5],MSFT:[100,5],NVDA:[100,6],AMZN:[100,3.9],META:[100,9]},vol:{AAPL:[2e6,1e6],MSFT:[1e6,1e6],NVDA:[9e4,1e6],AMZN:[3e6,1e6],META:[3e6,1e6]}}; "
     "const a=hubRows().map(r=>r.t).join(); LIVE=null; const b=hubRows().map(r=>r.t).join(); return a==='AAPL'&&b==='TSLA'?'':'4% preset: live ['+a+'] closed ['+b+']'; } finally{ LIVE=L0; MMON=M0; } })()"),
]
GENERIC = """(()=>{ const m=document.querySelector('main')||document.body, r=[];
  if((m.innerText||'').trim().length<120) r.push('page is empty');
  if(document.documentElement.scrollWidth>innerWidth+2) r.push('WIDE:'+document.documentElement.scrollWidth+'>'+innerWidth);
  return r.join('; '); })()"""


def serve():
    """the repository folder on a free local port; returns the address"""
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(H, directory=str(root))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{srv.server_address[1]}/"


def _route(base):
    def f(route):
        u = route.request.url
        if "clerk" in u: return route.abort()      # the sign-in service would find no session and send the test to the landing page
        if u.startswith(base) or u.startswith("data:") or u.startswith("blob:"): return route.continue_()
        if not PROXY: return route.continue_()
        if u.startswith(RAW):
            try:
                with urllib.request.urlopen(u, timeout=30) as r: return route.fulfill(status=200, body=r.read(), headers={"access-control-allow-origin": "*", "content-type": "application/json"})
            except Exception: return route.fulfill(status=404, body="")
        return route.abort()
    return f


def mk(p, base, w=1400, mobile=False, light=False, engine="chromium", vh=900, at=None, signed=True):
    """a browser page ready for the site: returns (browser, page, errors). `at` = an ISO time the page's clock is set to"""
    b = getattr(p, engine).launch()
    kw = dict(viewport={"width": w, "height": vh}, locale="he-IL", timezone_id="Asia/Jerusalem")
    if mobile: kw.update(has_touch=True, device_scale_factor=2, **({"is_mobile": True} if engine != "firefox" else {}))
    c = b.new_context(**kw)
    if signed: c.add_init_script("try{localStorage.setItem('clkOn','1')}catch(e){}")      # the site is for signed-in visitors: this flag is what its gate reads
    if light: c.add_init_script("try{localStorage.setItem('theme','light')}catch(e){}")
    pg = c.new_page(); errs = []
    if at: pg.clock.install(time=at)
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))
    pg.on("console", lambda m: m.type == "error" and not NOISE.search(m.text) and errs.append("console: " + m.text[:300]))
    pg.route("**/*", _route(base))
    return b, pg, errs


def openc(pg, base, t, wait=1500):
    """the stock page of t with its chart tab open (#ownCd)"""
    pg.goto(base + "#stock/" + t); pg.wait_for_timeout(1200)
    pg.evaluate("spTab('ch')"); pg.wait_for_timeout(wait)


# The chart's movement (src/chart.js: ocKinV, ocKin). The page's clock and frames are replaced for the length of the check, so the result does not depend
# on the machine: a drag of 1px per ms is released and the glide must cover 1 / -ln(0.997) px less one bar (the rule the glide ends by); a drag that is
# purely sideways must leave the price scale automatic; the button "back to the last bar" is half way after 200ms and there after 400. Returns '' or what went wrong.
MOVE = """(()=>{ const box=document.querySelector('#ownCd'), svg=box&&box.querySelector('.ocS'); if(!svg||!box._g) return 'chart move: no chart';
  const P=performance, raf=window.requestAnimationFrame, caf=window.cancelAnimationFrame, keep=[box._n,box._off,box._y], Q=new Map(); let T=P.now(), id=1e9, out='';
  const tick=dt=>{ T+=dt; const q=[...Q.values()]; Q.clear(); q.forEach(cb=>cb(T)); };
  try{ P.now=()=>T; window.requestAnimationFrame=cb=>{ Q.set(++id,cb); return id; }; window.cancelAnimationFrame=i=>{ Q.delete(i); };
    let r=svg.getBoundingClientRect(), g=box._g; box._y=null; box._off=300; box._n=(g.W-g.pl-g.pr)*(r.width/g.W)/8; ocDraw(box); g=box._g; r=svg.getBoundingClientRect();
    const px=r.width/g.W*g.cw, y=r.top+r.height*.35; let x=r.left+r.width*.3;
    const ev=t=>{ const e=new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:t==='pointerup'?0:1,clientX:x,clientY:y}); Object.defineProperty(e,'timeStamp',{value:T}); svg.dispatchEvent(e); };
    ev('pointerdown'); for(let i=0;i<21;i++){ tick(8); x+=8; ev('pointermove'); } tick(8); ev('pointerup');
    const o=box._off; let n=0; while(box._kin&&n++<600) tick(16.667);
    const got=(box._off-o)*px, want=1/-Math.log(.997)-px;
    if(!(Math.abs(got-want)<=2)) out='chart move: a 1px/ms flick glided '+got.toFixed(1)+'px, expected '+want.toFixed(1)+'px';
    else if(box._y) out='chart move: a sideways drag made the price scale manual';
    if(!out){ box._off=300; ocDraw(box); const nb=box.querySelector('[data-ocnow]'); nb.click(); tick(200); const half=box._off; tick(250);   /* back to the last bar: 400ms at an even pace */
      if(!(Math.abs(half-150)<1)||box._off!==0||box._kin) out='chart move: back to the last bar is '+half.toFixed(1)+' bars away after 200ms (expected 150), '+box._off+' at the end'; }
  }catch(e){ out='chart move: '+e.message; }
  finally{ ocKinStop(box); delete P.now; window.requestAnimationFrame=raf; window.cancelAnimationFrame=caf; Q.forEach(cb=>raf.call(window,cb)); box._n=keep[0]; box._off=keep[1]; box._y=keep[2]; ocDraw(box); }
  return out; })()"""


# The crosshair a finger leaves on the chart (src/chart.js: box._trk): after a long press it stays when the finger lifts, a drag somewhere else moves it by the
# finger's own movement while the chart stays, and a touch that does not move ends it. Real timers: the long press is 350ms. Returns '' or what went wrong.
TRACK = """(async()=>{ const box=document.querySelector('#ownCd'), svg=box&&box.querySelector('.ocS'); if(!svg||!box._g) return 'chart crosshair: no chart';
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)), r=svg.getBoundingClientRect(), x=r.left+r.width*.4, y=r.top+r.height*.35, x1=r.left+r.width*.2, y1=r.top+r.height*.6; let out='';
  const ev=(t,px,py)=>svg.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,button:0,buttons:t==='pointerup'?0:1,clientX:px,clientY:py}));
  const shown=()=>!!box._hv&&getComputedStyle(svg.querySelector('.ocC')).display!=='none';
  try{ ev('pointerdown',x,y); await sleep(450); ev('pointerup',x,y); await sleep(650);
    if(!shown()||!box._trk) out='chart crosshair: it did not stay after the finger lifted';
    else { const h={...box._hv}, g=box._g, o=box._off; ev('pointerdown',x1,y1); ev('pointermove',x1+6,y1); ev('pointermove',x1+36,y1-20); const dx=(box._hv.xx-h.xx)*r.width/g.W, dy=(box._hv.yy-h.yy)*r.height/g.H; ev('pointerup',x1+36,y1-20);
      if(Math.abs(dx-30)>1||Math.abs(dy+20)>1||box._off!==o) out='chart crosshair: a drag elsewhere moved it by '+dx.toFixed(1)+', '+dy.toFixed(1)+' (expected 30, -20)'+(box._off!==o?', and the chart moved':'');
      else { ev('pointerdown',x1,y1); ev('pointerup',x1,y1); if(shown()||box._trk) out='chart crosshair: a touch that did not move did not end it'; } }
  }catch(e){ out='chart crosshair: '+e.message; }
  finally{ if(box._trk&&typeof ocTrkOff==='function') ocTrkOff(box); }
  return out; })()"""


def run(p, base, name, only=None, pages=None, **kw):
    fails, warns = [], []
    b, pg, errs = mk(p, base, **kw)
    try:
        for pn, addr, check in pages or PAGES:
            if only and only not in pn: continue
            del errs[:]
            try:
                pg.goto(base + addr, wait_until="domcontentloaded"); pg.wait_for_timeout(1000)
                if pn == "home": pg.wait_for_timeout(1200)                         # the first load fetches the data files
                r = pg.evaluate(GENERIC)
                if pn == "stock" and not LOOSE:
                    pg.evaluate("spTab('ch')"); pg.wait_for_timeout(2500)
                    n = pg.evaluate("(s=>s?s.childElementCount:0)(document.querySelector('#ownCd .ocS'))")
                    if n < 20: r = (r + "; " if r else "") + "the chart did not draw"
                    else:
                        for tf in ("W", "M", "D"): pg.evaluate(f"(b=>b&&b.click())(document.querySelector('#ownCd [data-octf={tf}]'))"); pg.wait_for_timeout(250)
                        # the chart's movement: a scripted flick under a stopped clock glides exactly as far as the formula says, and the price scale stays automatic
                        m = pg.evaluate(MOVE)
                        if m: r = (r + "; " if r else "") + m
                        m = pg.evaluate(TRACK)
                        if m: r = (r + "; " if r else "") + m
                        # the "all tools" panel lists the tools, and a row presses the real button (the settings panel opens)
                        m = pg.evaluate("(()=>{ const b=document.querySelector('#ownCd .tvb [data-ocmo]'); if(!b) return 'no all-tools button'; b.click(); const p=document.querySelector('#ownCd .ocMoP'); if(p.hidden||p.querySelectorAll('.mor').length<15) return 'the all-tools panel is empty'; p.querySelector('[data-ocmoa=stp]').click(); return document.querySelector('#ownCd .ocStP').hidden?'a row of the all-tools panel did not open its tool':''; })()")
                        if m: r = (r + "; " if r else "") + m
                        # the quick-view window: header, figures strip and a chart that drew, with no frame of its own
                        pg.evaluate("qvOpen('NVDA',['AMD','NVDA','MSFT'])"); pg.wait_for_timeout(2200)
                        m = pg.evaluate("(()=>{ const q=document.getElementById('qv'); if(!q||!q.classList.contains('on')) return 'the quick-view window did not open'; const s=q.querySelector('.ocS'); if(!q.querySelector('.q2st').children.length) return 'quick view: no figures'; if(!s||s.childElementCount<20) return 'quick view: the chart did not draw'; if(s.getBoundingClientRect().bottom>q.querySelector('.q2f').getBoundingClientRect().top+1) return 'quick view: the chart runs under the footer'; q.querySelector('[data-ocbig]').click(); const h=q.querySelector('.q2px').getBoundingClientRect(), top=document.elementFromPoint(h.left+h.width/2,h.top+h.height/2), thru=!!top&&!!top.closest('.q2h'); q.querySelector('[data-ocbig]').click(); qvClose(); return thru?'quick view: the window shows through its full-screen chart':''; })()")
                        if m: r = (r + "; " if r else "") + m
                if check and not LOOSE and not r.replace("WIDE", ""):
                    c = pg.evaluate(check)
                    if c: r = (r + "; " if r else "") + c
            except Exception as e:
                r = "test error: " + str(e).split("\n")[0][:200]
            for part in filter(None, (x.strip() for x in r.split(";"))):
                (warns if part.startswith("WIDE") and not kw.get("mobile") else fails).append(f"{pn}: {part}")
            fails += [f"{pn}: {e}" for e in errs[:3]]
    finally:
        b.close()
    print(("FAIL " if fails else "ok   ") + name + (f"  ({len(fails)} problems)" if fails else ""), flush=True)
    for f in fails: print("     " + f)
    for w in warns: print("     note " + w)
    return [f"[{name}] {f}" for f in fails]


LOOSE = False      # the live site while new code waits for its browser test: it still serves the code before it, so only the general checks apply (the page loads, no script error), not the checks written for the new code


def live_version(p, base):
    """the live page must serve one of the last builds of this checkout (assets/keep.json)"""
    keep = json.loads((root / "assets/keep.json").read_text(encoding="utf-8"))
    for i in range(8):
        try:
            html = urllib.request.urlopen(urllib.request.Request(base + "?smoke=" + str(int(time.time())), headers={"User-Agent": "wallstreeter smoke test"}), timeout=30).read().decode("utf-8", "replace")
            m = re.search(r'src="(assets/app\.[0-9a-f]+\.js)"', html)
            if m and m.group(1) in keep: print("live build", m.group(1), "(latest)" if m.group(1) == keep[-1] else "(one of the last builds)"); return []
            got = m.group(1) if m else "no script tag"
        except Exception as e: got = "fetch failed: " + str(e)[:120]
        time.sleep(25)
    return [f"[live] the live site does not serve a known build: {got}"]


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--live"); ap.add_argument("--webkit", action="store_true"); ap.add_argument("--only")
    a = ap.parse_args()
    from playwright.sync_api import sync_playwright
    base = (a.live.rstrip("/") + "/") if a.live else serve()
    if a.live:
        sys.path.insert(0, str(root / "scripts")); import src as _src
        LOOSE = _src.approved() != _src.code_hash()
        if LOOSE: print("new code is waiting for its browser test: general checks only")
    def once(p):
        bad = live_version(p, base) if a.live else []
        bad += run(p, base, "computer", a.only)
        bad += run(p, base, "phone", a.only, w=390, vh=844, mobile=True)
        bad += run(p, base, "landing page, phone", a.only, pages=[("join", "join" if a.live else "join.html", "")], w=390, vh=844, mobile=True, signed=False)
        return bad
    with sync_playwright() as p:
        bad = once(p)
        if bad and a.live:      # right after a deploy the page and its script can be out of step for a moment: only a problem that is still there a minute later counts
            print("\n".join(bad), "\nfirst pass failed, checking again in a minute", flush=True); time.sleep(60); bad = once(p)
        if not a.live: bad += run(p, base, "computer, light theme", a.only, light=True)
        if a.webkit:
            bad += run(p, base, "Safari engine, computer", a.only, engine="webkit")
            bad += run(p, base, "Safari engine, phone", a.only, engine="webkit", w=390, vh=844, mobile=True)
    if bad:
        print("\n" + "\n".join(bad)); pathlib.Path(os.environ.get("SMOKE_OUT", "/tmp/smoke.txt")).write_text("\n".join(bad), encoding="utf-8"); sys.exit(1)
    print("all pages passed")
