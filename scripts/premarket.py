"""Pre-market (and after-hours) quotes for SPY, QQQ, DIA, IWM + Bitcoin, gold, oil -> data.json["premarket"].

Runs every 15 minutes before the US open (GitHub Actions, premarket.yml). Light: two Yahoo requests.
"""
import json, pathlib, datetime as dt
from zoneinfo import ZoneInfo
import yfinance as yf

root = pathlib.Path(__file__).resolve().parent.parent
p = root / "data.json"
data = json.loads(p.read_text(encoding="utf-8"))

rows, state = [], None
ny = dt.datetime.now(ZoneInfo("America/New_York")); hm = ny.hour * 60 + ny.minute
clock = None if ny.weekday() >= 5 else "PRE" if 240 <= hm < 570 else "POST" if 960 <= hm < 1200 else None

def from_chart(sym):
    """Yahoo's quote endpoint (.info) often answers "Unauthorized / Invalid Crumb" to GitHub's machines; the chart endpoint works.
    The last 5-minute bar of the extended session against the last regular close before today (pre-market) or today's close (after hours)."""
    h = yf.Ticker(sym).history(period="5d", interval="5m", prepost=True, auto_adjust=False)
    if h is None or not len(h): return None
    ix = h.index.tz_convert("America/New_York"); today = ny.date()
    reg = [(i, c) for i, c in zip(ix, h["Close"]) if 570 <= i.hour * 60 + i.minute < 960 and c == c]
    last_i, last_c = ix[-1], float(h["Close"].dropna().iloc[-1])
    if last_i.date() != today: return None                          # no extended-hours trade yet today
    base = [c for i, c in reg if (i.date() < today if clock == "PRE" else i.date() == today)]
    if not base: return None
    return last_c, (last_c / float(base[-1]) - 1) * 100

for sym, name in (("SPY", "S&P 500"), ("QQQ", "נאסד״ק 100"), ("DIA", "דאו"), ("IWM", "ראסל 2000")):
    try:
        i = yf.Ticker(sym).info or {}
    except Exception as e:
        print("fail", sym, e); i = {}
    if not i.get("marketState") and clock:                              # the quote endpoint failed: the chart instead
        try:
            r = from_chart(sym)
            if r: rows.append({"t": sym, "n": name, "p": round(r[0], 2), "c": round(r[1], 2), "kind": clock.lower()}); state = clock
            else: print("chart: no", clock, "bar yet", sym)
        except Exception as e:
            print("chart fail", sym, type(e).__name__, e)
        continue
    state = i.get("marketState") or state
    prev = i.get("regularMarketPreviousClose") or i.get("previousClose")
    pre, post = i.get("preMarketPrice"), i.get("postMarketPrice")
    if state in ("PRE", "PREPRE") and pre:
        px, ch = pre, i.get("preMarketChangePercent")
        if ch is None and prev: ch = (pre / prev - 1) * 100
        kind = "pre"
    elif state in ("POST", "POSTPOST") and post:
        reg = i.get("regularMarketPrice") or prev
        px, ch = post, i.get("postMarketChangePercent")
        if ch is None and reg: ch = (post / reg - 1) * 100
        kind = "post"
    else:
        continue
    rows.append({"t": sym, "n": name, "p": round(float(px), 2), "c": round(float(ch or 0), 2), "kind": kind})

# around-the-clock markets next to the pre-market / after-hours quotes: change vs the previous close
if rows:
    for sym, t, name in (("BTC-USD", "BTC", "ביטקוין"), ("GC=F", "GOLD", "זהב"), ("CL=F", "WTI", "נפט")):
        try:
            i = yf.Ticker(sym).info or {}
            px = i.get("regularMarketPrice"); prev = i.get("regularMarketPreviousClose") or i.get("previousClose")
            ch = i.get("regularMarketChangePercent")
            if ch is None and px and prev: ch = (px / prev - 1) * 100
            if px and ch is not None and abs(ch) < 40: rows.append({"t": t, "n": name, "p": round(float(px), 2), "c": round(float(ch), 2), "kind": "x"})
        except Exception as e:
            print("fail", sym, e)

now = dt.datetime.now(ZoneInfo("Asia/Jerusalem"))
data["premarket"] = {"state": state, "asOf": now.strftime("%d.%m.%Y · %H:%M"), "date": now.strftime("%Y-%m-%d"), "rows": rows}
try:   # Bitcoin / Ethereum performance for the crypto pages
    import crypto
    cx = crypto.calc()
    if cx: data["crypto"] = cx
except Exception as e:
    print("crypto fail", type(e).__name__, e)
p.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
print("premarket", state, rows)
