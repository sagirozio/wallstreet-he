"""Daily OHLC + volume of every stock on the site (plus the ETFs with a card), for our own price chart.

Yahoo (yfinance), 10 years, split-adjusted and not dividend-adjusted. One file per stock:
<T>.json = {"d":[dates],"o":[],"h":[],"l":[],"c":[],"v":[]}, pushed as a single commit to the `ohlc` branch
(orphan, force-pushed like `px`, so it never grows the main history). The page reads it from raw.githubusercontent.com.
A session that is still open is left out (the page draws today's candle from the live quote).
Hourly bars of the last 3 months go to h/<T>.json in the same branch: {"d":[date of each bar],"t":["HH:MM" New York],"o","h","l","c","v"}
(regular session only, 7 bars a day; no live bar, the hourly chart ends at the last finished session).
Fail-soft: the files of the previous run are kept for every stock that failed this time; nothing is pushed when nothing came back."""
import json, os, pathlib, subprocess, tempfile, time, datetime as dt
from zoneinfo import ZoneInfo
import yfinance as yf

root = pathlib.Path(__file__).resolve().parent.parent
REPO = os.environ.get("GITHUB_REPOSITORY", "sagirozio/wallstreet-he")
TOKEN = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN") or ""
URL = f"https://x-access-token:{TOKEN}@github.com/{REPO}.git" if TOKEN else f"https://github.com/{REPO}.git"

uni = sorted({s[0] for lst in json.loads((root / "stocks.json").read_text(encoding="utf-8"))["stocks"].values() for s in lst})
# besides the stocks: the ETFs that have a card on the site (thematic table, sector funds, index funds) 
EXTRA = ["XLK", "XLC", "XLY", "XLP", "XLE", "XLF", "XLV", "XLI", "XLRE", "XLB", "XLU", "SPY", "QQQ", "DIA", "IWM", "GLD"]
try:
    EXTRA += [r["t"] for r in json.loads((root / "data.json").read_text(encoding="utf-8")).get("etfs", {}).get("rows", [])]
    import re as _re
    EXTRA += _re.findall(r'\("([A-Z]{2,5})", "', (root / "scripts" / "etfs.py").read_text(encoding="utf-8").split("ETFS = [")[1].split("]")[0])
except Exception as e: print("extra list", type(e).__name__, e, flush=True)
try:   # S&P 500 members that are not in the site's universe (thin volume): only for the S5FI series (s5fi.py), which counts every member
    EXTRA += [t for l in ((json.loads((root / "data.json").read_text(encoding="utf-8")).get("sectors") or {}).get("mem") or {}).values() for t in l]
except Exception as e: print("members list", type(e).__name__, e, flush=True)
EXTRA = sorted(set(EXTRA) - set(uni))
ny = dt.datetime.now(ZoneInfo("America/New_York"))
open_today = ny.strftime("%Y-%m-%d") if ny.weekday() < 5 and ny.hour * 60 + ny.minute < 16 * 60 + 10 else None   # today's session is not finished yet

out = {}
def take(t, df, running=False):   # running: keep the last row even when it is today's (crypto, whose day is always still running)
    try:
        df = df.dropna(subset=["Open", "High", "Low", "Close"])
        if len(df) and open_today and not running and df.index[-1].strftime("%Y-%m-%d") == open_today: df = df.iloc[:-1]
        if len(df) < 2: return   # a new listing gets its chart from its second session (the page needs 2 bars; scripts that need history check length themselves)
        r = lambda c: [round(float(x), 2) for x in df[c]]
        out[t] = {"d": [d.strftime("%Y-%m-%d") for d in df.index], "o": r("Open"), "h": r("High"), "l": r("Low"), "c": r("Close"), "v": [int(x) for x in df["Volume"].fillna(0)]}
    except Exception as e:
        print(t, "skipped", type(e).__name__, flush=True)

chunks = [uni[i:i + 150] for i in range(0, len(uni), 150)] + [EXTRA]   # the extras in their own batch
for i, chunk in enumerate(chunks):
    if not chunk: continue
    for k in range(2):
        try:
            px = yf.download(chunk, period="10y", interval="1d", auto_adjust=False, group_by="ticker", threads=True, progress=False)
            got = set(px.columns.get_level_values(0))
            for t in chunk:
                if t in got: take(t, px[t])
            break
        except Exception as e:
            print("batch", i, "failed", type(e).__name__, str(e)[:120], flush=True); time.sleep(10)
# the index pages (#stock/SPX, #stock/NDX, #stock/DXY): Yahoo's index symbols, saved under the plain names
INDEX = {k: v for k, v in {"^GSPC": "SPX", "^NDX": "NDX", "DX-Y.NYB": "DXY", "^IXIC": "IXIC", "^DJI": "DJI", "^RUT": "RUT", "CL=F": "USOIL", "GC=F": "XAU"}.items() if v not in uni}
for sym, name in INDEX.items():
    try: take(name, yf.Ticker(sym).history(period="10y", interval="1d", auto_adjust=False))
    except Exception as e: print(sym, "failed", type(e).__name__, str(e)[:120], flush=True)
# the crypto pages (#stock/BTC-USD, #stock/ETH-USD): daily candles by UTC day, 7 days a week. The day still running is kept as it stands at
# the run (the nightly run is an hour before the UTC day ends, so "yesterday" would be missing all morning); the next run writes it in full
CRYPTO = ("BTC-USD", "ETH-USD")
for sym in CRYPTO:
    try: take(sym, yf.Ticker(sym).history(period="10y", interval="1d", auto_adjust=False), running=True)
    except Exception as e: print(sym, "failed", type(e).__name__, str(e)[:120], flush=True)
print("ohlc:", len(out), "of", len(uni), "stocks +", len(EXTRA), "ETFs", flush=True)
if not out: raise SystemExit("nothing downloaded, the ohlc branch stays as it is")

# hourly bars for the chart's 1H view. Fail-soft like the daily ones: a stock that failed keeps its file of the previous run
hout = {}
def take_h(t, df):
    try:
        df = df.dropna(subset=["Open", "High", "Low", "Close"])
        if not len(df): return
        ix = df.index.tz_convert("America/New_York") if df.index.tz is not None else df.index
        dd = [x.strftime("%Y-%m-%d") for x in ix]
        keep_ = [i for i, d in enumerate(dd) if d != open_today]     # a session that is still running is left out
        if len(keep_) < 14: return
        r = lambda c: [round(float(df[c].iloc[i]), 2) for i in keep_]
        hout[t] = {"d": [dd[i] for i in keep_], "t": [ix[i].strftime("%H:%M") for i in keep_], "o": r("Open"), "h": r("High"), "l": r("Low"), "c": r("Close"),
                   "v": [int(df["Volume"].fillna(0).iloc[i]) for i in keep_]}
    except Exception as e:
        print(t, "hourly skipped", type(e).__name__, flush=True)
try:
    for i, chunk in enumerate(chunks):
        if not chunk: continue
        for k in range(2):
            try:
                px = yf.download(chunk, period="3mo", interval="1h", auto_adjust=False, group_by="ticker", threads=True, progress=False)
                got = set(px.columns.get_level_values(0))
                for t in chunk:
                    if t in got: take_h(t, px[t])
                break
            except Exception as e:
                print("hourly batch", i, "failed", type(e).__name__, str(e)[:120], flush=True); time.sleep(10)
    for sym, name in INDEX.items():
        if not sym.startswith("^"): continue          # the dollar, oil and gold trade around the clock: no hourly view for them
        try: take_h(name, yf.Ticker(sym).history(period="3mo", interval="1h", auto_adjust=False))
        except Exception as e: print(sym, "hourly failed", type(e).__name__, str(e)[:120], flush=True)
    _x = hout.get("NVDA") or next(iter(hout.values()), None)
    print("hourly:", len(hout), "symbols", (len(_x["d"]), _x["d"][0], _x["t"][:8], _x["d"][-1], _x["t"][-1]) if _x else "", flush=True)
except Exception as e: print("hourly step failed", type(e).__name__, str(e)[:160], flush=True)

# report dates with the time of day from SEC (the results 8-K), for the jumps-on-volume list: REPD.json next to the candles
try:
    import repdates
    _r = repdates.build(out, uni, REPO)
    if _r: out["REPD"] = _r
except Exception as e: print("REPD step failed", type(e).__name__, str(e)[:160], flush=True)
# S5FI (share of the S&P 500 members above their 50-day average), a file like any symbol's: the page #stock/S5FI draws it. Before the archives: their rows carry its 10 / 20-day state
try:
    import s5fi
    _s = s5fi.build(out)
    if _s: out["S5FI"] = _s; print("S5FI:", len(_s["d"]), "sessions, last", _s["d"][-1], _s["c"][-1], "of", _s["n"], "members", flush=True)
except Exception as e: print("S5FI step failed", type(e).__name__, str(e)[:160], flush=True)
# the market-leadership lists of the research page are built from the same candles (leaders.json, committed with the nightly data)
try:
    import leaders
    leaders.write(out)
    import paper     # the forward paper portfolio of the leaders list (paper.json), one step per new session
    paper.write(out)
    import gaparch   # the jumps archive of the #gaps page (gaps/<year>.json), from the same candles
    gaparch.write(out)
    import patarch   # the episodic-pivot archive of the same page (eps/)
    patarch.write(out)
except Exception as e: print("leaders step failed", type(e).__name__, str(e)[:160], flush=True)
# the market monitor of the breadth page (counts of 4% days and of 25% / 50% moves), MMON.json next to the candles
try:
    import mmon
    _m = mmon.build(out, uni)
    if _m: out["MMON"] = _m; print("MMON:", len(_m["rows"]), "sessions, last", _m["rows"][0], flush=True)
except Exception as e: print("MMON step failed", type(e).__name__, str(e)[:160], flush=True)

with tempfile.TemporaryDirectory() as d:
    tp = pathlib.Path(d) / "w"
    g = lambda *a, cwd=None, check=True: subprocess.run(["git", "-c", "user.name=wallstreet-bot", "-c", "user.email=bot@users.noreply.github.com", *a], cwd=cwd or tp, check=check, capture_output=True)
    old = subprocess.run(["git", "clone", "-q", "--depth", "1", "--branch", "ohlc", URL, str(tp)], capture_output=True)   # previous files (kept for stocks that failed now)
    if old.returncode != 0: tp.mkdir(parents=True, exist_ok=True)
    else: subprocess.run(["rm", "-rf", str(tp / ".git")])
    keep = set(uni) | set(EXTRA) | set(INDEX.values()) | set(CRYPTO) | {"_meta", "S5FI", "MMON", "REPD"}
    for f in tp.glob("*.json"):
        if f.stem not in keep: f.unlink()          # left the site
    for t, j in out.items(): (tp / f"{t}.json").write_text(json.dumps(j, separators=(",", ":")), encoding="utf-8")
    (tp / "h").mkdir(exist_ok=True)
    for f in (tp / "h").glob("*.json"):
        if f.stem not in keep: f.unlink()
    for t, j in hout.items(): (tp / "h" / f"{t}.json").write_text(json.dumps(j, separators=(",", ":")), encoding="utf-8")
    last = max((j["d"][-1] for t, j in out.items() if t in keep and isinstance(j.get("d"), list) and not t.endswith("-USD")), default="")   # crypto also has weekend rows
    (tp / "_meta.json").write_text(json.dumps({"asOf": last, "n": len(list(tp.glob('*.json')))}), encoding="utf-8")
    g("init", "-q"); g("checkout", "-q", "--orphan", "ohlc"); g("add", "-A"); g("commit", "-qm", "daily OHLC for the candlestick chart")
    g("push", "-fq", URL, "ohlc")
print("ohlc published, last session", last, flush=True)
